import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { FREE, LETTERS, ROUNDS, SETTINGS, autoMarks, callOrder, complete, letterFor, makeCard, toGo, validClaim } from './engine';
import './bingo.css';

const RIVALS = ['Gran Edna', 'Raj', 'Lucía', 'Kofi', 'Hana'];
type Phase = 'ready' | 'calling' | 'roundEnd' | 'over';

interface Rival {
  name: string;
  cards: number[][];
  doneAt: (number | null)[];
}

function deal(yourCards: number, rivals: number, rivalCards: number) {
  const r = Math.random;
  return {
    mine: Array.from({ length: yourCards }, () => makeCard(r)),
    rivals: RIVALS.slice(0, rivals).map((name) => ({ name, cards: Array.from({ length: rivalCards }, () => makeCard(r)), doneAt: new Array(rivalCards).fill(null) })),
    order: callOrder(r),
  };
}

export default function BingoGame() {
  const shell = useGameShell();
  const set = SETTINGS[shell.difficulty];
  const [round, setRound] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [table, setTable] = useState(() => deal(set.yourCards, set.rivals, set.rivalCards));
  const [marks, setMarks] = useState<boolean[][]>(() => table.mine.map(() => new Array(25).fill(false)));
  const [rivals, setRivals] = useState<Rival[]>(table.rivals);
  const [calls, setCalls] = useState(0);
  const [lockUntil, setLockUntil] = useState(0);
  const [note, setNote] = useState('Press Start to begin the first round.');
  const [won, setWon] = useState<number[]>([]);
  const [points, setPoints] = useState(0);
  const started = useRef(false);

  const newRound = useCallback(() => {
    const t = deal(set.yourCards, set.rivals, set.rivalCards);
    setTable(t);
    setMarks(t.mine.map(() => new Array(25).fill(false)));
    setRivals(t.rivals);
    setCalls(0);
    setLockUntil(0);
  }, [set.rivalCards, set.rivals, set.yourCards]);

  const restart = useCallback(() => {
    newRound();
    setRound(0);
    setPhase('ready');
    setNote('Press Start to begin the first round.');
    setWon([]);
    setPoints(0);
    started.current = false;
  }, [newRound]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  const called = useMemo(() => new Set(table.order.slice(0, calls)), [table.order, calls]);
  const pattern = ROUNDS[round].pattern;

  const endRound = useCallback(
    (youWon: boolean, who: string) => {
      const nextWon = youWon ? [...won, round] : won;
      const nextPoints = points + (youWon ? ROUNDS[round].points + Math.max(0, 40 - calls) * 5 : 0);
      setWon(nextWon);
      setPoints(nextPoints);
      if (youWon) {
        void reportProgress('bingo.first', 1);
        if (pattern === 'full') void reportProgress('bingo.full', 1);
      }
      setNote(youWon ? `BINGO! You won the ${ROUNDS[round].name} round.` : `${who} called Bingo and won the ${ROUNDS[round].name} round.`);
      shell.play(youWon ? 'success' : 'failure');
      if (round === ROUNDS.length - 1) {
        setPhase('over');
        if (nextWon.length === 3) void reportProgress('bingo.sweep', 1);
        if (nextWon.length >= 2) {
          void reportProgress('bingo.win', 1);
          if (shell.difficulty === 'hard') void reportProgress('bingo.hard', 1);
        }
        shell.endRound({
          won: nextWon.length >= 2,
          lost: nextWon.length < 2,
          score: nextPoints,
          title: nextWon.length === 3 ? 'A clean sweep: all three rounds! 🎉' : nextWon.length >= 2 ? 'You won the bingo night!' : `You won ${nextWon.length} of 3 rounds`,
          details: ROUNDS.map((r, i) => ({ label: r.name, value: nextWon.includes(i) ? 'won' : 'lost' })),
        });
      } else setPhase('roundEnd');
    },
    [calls, pattern, points, round, shell, won],
  );

  // The caller: one ball every few seconds while a round is on.
  useEffect(() => {
    if (phase !== 'calling' || shell.paused) return;
    const id = window.setInterval(() => setCalls((c) => Math.min(75, c + 1)), set.interval);
    return () => window.clearInterval(id);
  }, [phase, shell.paused, set.interval]);

  // After every call the computer players check their cards.
  useEffect(() => {
    if (phase !== 'calling' || calls === 0) return;
    shell.play('tick');
    let winner: string | null = null;
    const next = rivals.map((r) => {
      const doneAt = r.cards.map((card, k) => r.doneAt[k] ?? (complete(autoMarks(card, called), pattern) ? calls : null));
      if (!winner && doneAt.some((d) => d !== null && calls >= d + set.delay)) winner = r.name;
      return { ...r, doneAt };
    });
    setRivals(next);
    if (winner) endRound(false, winner);
    // Only a new call should trigger the check.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calls]);

  const start = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    if (phase === 'roundEnd') {
      setRound(round + 1);
      newRound();
    }
    setPhase('calling');
    setNote(`Round ${round + (phase === 'roundEnd' ? 2 : 1)}: ${ROUNDS[round + (phase === 'roundEnd' ? 1 : 0)].name}. Mark the numbers as they are called.`);
    shell.play('select');
  };

  const mark = (c: number, i: number) => {
    if (phase !== 'calling' || shell.paused || i === FREE) return;
    const n = table.mine[c][i];
    if (!called.has(n)) {
      setNote(`${letterFor(n)} ${n} has not been called yet.`);
      shell.play('blip');
      return;
    }
    setMarks((m) => m.map((card, k) => (k === c ? card.map((v, j) => (j === i ? !v : v)) : card)));
    shell.play('pop');
  };

  const claim = () => {
    if (phase !== 'calling' || shell.paused) return;
    if (calls < lockUntil) {
      setNote(`Wait ${lockUntil - calls} more call${lockUntil - calls === 1 ? '' : 's'} before claiming again.`);
      return;
    }
    const good = table.mine.some((card, c) => validClaim(card, marks[c], called, pattern));
    if (good) endRound(true, 'You');
    else {
      setLockUntil(calls + 2);
      setNote('Not a bingo yet! You must wait two calls before claiming again.');
      shell.play('failure');
    }
  };

  const last = table.order.slice(Math.max(0, calls - 6), calls).reverse();
  const current = last[0];

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Round', value: `${round + 1}/3` },
          { label: 'Pattern', value: ROUNDS[round].name },
          { label: 'Calls', value: calls },
          { label: 'Rounds won', value: won.length },
        ]}
      />
      <StatusBar>{note}</StatusBar>
      <div className="bingo-caller" aria-live="polite">
        <div className="bingo-ball" aria-label={current ? `Called ${letterFor(current)} ${current}` : 'No ball yet'}>
          {current ? (
            <>
              <small>{letterFor(current)}</small>
              {current}
            </>
          ) : (
            '–'
          )}
        </div>
        <div className="bingo-recent" aria-label="Recent calls">
          {last.slice(1).map((n) => (
            <span key={n}>
              {letterFor(n)}
              {n}
            </span>
          ))}
        </div>
      </div>
      <div className="bingo-rivals">
        {rivals.map((r) => {
          const need = Math.min(...r.cards.map((card) => toGo(autoMarks(card, called), pattern)));
          return (
            <span key={r.name} className={need <= 1 ? 'close' : ''}>
              {r.name}: {need === 0 ? 'BINGO!' : `${need} to go`}
            </span>
          );
        })}
      </div>
      <div className="bingo-cards">
        {table.mine.map((card, c) => (
          <div key={c} className="bingo-card" role="grid" aria-label={`Your card ${c + 1}`}>
            {LETTERS.map((l) => (
              <span key={l} className="bingo-head" aria-hidden="true">
                {l}
              </span>
            ))}
            {card.map((n, i) => (
              <button
                key={i}
                type="button"
                role="gridcell"
                className={`bingo-cell ${i === FREE ? 'free' : ''} ${marks[c][i] ? 'on' : ''}`}
                onClick={() => mark(c, i)}
                disabled={phase !== 'calling' || i === FREE}
                aria-pressed={i === FREE || marks[c][i]}
                aria-label={i === FREE ? 'Free space' : `${letterFor(n)} ${n}${marks[c][i] ? ', marked' : ''}`}
              >
                {i === FREE ? '★' : n}
              </button>
            ))}
          </div>
        ))}
      </div>
      <div className="card-row">
        {phase === 'calling' ? (
          <button type="button" className="btn btn-primary bingo-claim" onClick={claim} disabled={shell.paused}>
            BINGO!
          </button>
        ) : phase !== 'over' ? (
          <button type="button" className="btn btn-primary" onClick={start} disabled={shell.paused}>
            {phase === 'ready' ? 'Start round 1' : `Start round ${round + 2}`}
          </button>
        ) : null}
      </div>
    </BoardLayout>
  );
}
