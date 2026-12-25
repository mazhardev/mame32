import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress, incrementProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { Card } from '../_shared/cards/deck';
import { Felt, Hand, useCardWidth } from '../_shared/cards/table';
import { TrickTable } from '../_shared/cards/TrickTable';
import type { Play } from '../_shared/cards/tricks';
import { MAX_BID, ROUNDS, chooseCard, computerBid, legal, newRound, playCard, roundPoints, showPoints, suggestBid, turnOf } from './engine';
import type { CBState } from './engine';
import './callbreak.css';

const NAMES = ['You', 'West', 'North', 'East'];
type Phase = 'bid' | 'play' | 'trick' | 'roundEnd' | 'over';

export default function CallBreakGame() {
  const shell = useGameShell();
  const width = useCardWidth(9, 70, 40);
  const [round, setRound] = useState(1);
  const [s, setS] = useState<CBState>(() => newRound(1));
  const [phase, setPhase] = useState<Phase>('bid');
  const [bid, setBid] = useState(3);
  const [shown, setShown] = useState<Play[]>([]);
  /** Points per round in tenths, one row per round. */
  const [history, setHistory] = useState<number[][]>([]);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);
  const generation = useRef(0);
  const madeAll = useRef(true);

  const totals = [0, 1, 2, 3].map((p) => history.reduce((sum, row) => sum + row[p], 0));

  const beginRound = useCallback((n: number) => {
    const h = newRound(n % 4);
    setS(h);
    setBid(suggestBid(h.hands[0]));
    setPhase('bid');
    setShown([]);
    setNote(null);
  }, []);

  const restart = useCallback(() => {
    setRound(1);
    setHistory([]);
    started.current = false;
    generation.current++;
    madeAll.current = true;
    beginRound(1);
  }, [beginRound]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  const placeBid = () => {
    if (phase !== 'bid') return;
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    const bids = s.hands.map((h, i) => (i === 0 ? bid : computerBid(h, shell.difficulty, Math.random)));
    setS({ ...s, bids });
    setPhase('play');
    setNote(`Calls: you ${bids[0]}, West ${bids[1]}, North ${bids[2]}, East ${bids[3]}.`);
    shell.play('click');
  };

  const endRound = (st: CBState) => {
    const bids = st.bids as number[];
    const row = bids.map((b, p) => roundPoints(b, st.tricksWon[p]));
    const nextHistory = [...history, row];
    setHistory(nextHistory);
    const made = st.tricksWon[0] >= bids[0];
    if (!made) madeAll.current = false;
    if (made && st.tricksWon[0] === bids[0]) void incrementProgress('call-break.exact', 1);
    if (made && bids[0] >= 7) void reportProgress('call-break.big', 1);
    const text = `You called ${bids[0]} and took ${st.tricksWon[0]}: ${made ? 'made it' : 'broken'} (${row[0] >= 0 ? '+' : ''}${showPoints(row[0])}).`;
    if (nextHistory.length < ROUNDS) {
      setNote(text);
      setPhase('roundEnd');
      shell.play(made ? 'success' : 'failure');
      return;
    }
    const final = [0, 1, 2, 3].map((p) => nextHistory.reduce((sum, r) => sum + r[p], 0));
    const top = Math.max(...final);
    const leaders = final.filter((v) => v === top).length;
    const won = final[0] === top && leaders === 1;
    const draw = final[0] === top && leaders > 1;
    setPhase('over');
    setNote(`${text} That was the last round.`);
    shell.play(won ? 'levelComplete' : 'gameOver');
    if (won) {
      void reportProgress('call-break.win', 1);
      if (shell.difficulty === 'hard') void reportProgress('call-break.hard', 1);
    }
    if (madeAll.current) void reportProgress('call-break.clean', 1);
    const place = 1 + final.filter((v) => v > final[0]).length;
    shell.endRound({
      won,
      lost: !won && !draw,
      draw,
      score: Math.max(0, final[0]) + (won ? 300 : 0),
      title: won ? 'You win the table!' : draw ? 'Tied for first place' : `You finish ${['', 'first', 'second', 'third', 'fourth'][place]}`,
      details: NAMES.map((name, p) => ({ label: name, value: showPoints(final[p]) })),
    });
  };

  const play = useCallback(
    (card: Card) => {
      const seat = turnOf(s);
      const r = playCard(s, card);
      shell.play(card.suit === 'spades' && s.trick.length && s.trick[0].card.suit !== 'spades' ? 'hit' : 'card');
      if (r.winner === null) {
        setS(r.state);
        return;
      }
      setShown([...s.trick, { seat, card }]);
      setS(r.state);
      setPhase('trick');
      setNote(`${NAMES[r.winner]} ${r.winner === 0 ? 'win' : 'wins'} the trick.`);
      const gen = generation.current;
      window.setTimeout(() => {
        if (gen !== generation.current) return;
        setShown([]);
        if (r.state.tricks === 13) endRound(r.state);
        else setPhase('play');
      }, 1000);
    },
    // endRound reads the running history from this render's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, shell],
  );

  useComputerTurn(phase === 'play' && turnOf(s) !== 0 && !shell.paused, () => chooseCard(s, shell.difficulty), play, `${s.tricks}-${s.trick.length}-${phase}`, 500);

  const myTurn = phase === 'play' && turnOf(s) === 0;
  const legalIds = myTurn ? new Set(legal(s, 0).map((c) => c.id)) : new Set<string>();
  const status =
    phase === 'bid'
      ? `Round ${round} of ${ROUNDS}. How many tricks will you take?${shell.difficulty === 'easy' ? ` Suggested: ${suggestBid(s.hands[0])}.` : ''}`
      : phase === 'play'
        ? `${note ? note + ' ' : ''}${myTurn ? 'Your turn. You must follow suit and beat the trick if you can; out of the suit, you must trump.' : `${NAMES[turnOf(s)]} is playing…`}`
        : (note ?? '');

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Round', value: `${Math.min(round, ROUNDS)}/${ROUNDS}` },
          { label: 'Your score', value: showPoints(totals[0]) },
          { label: 'Tricks', value: s.bids[0] === null ? '—' : `${s.tricksWon[0]}/${s.bids[0]}` },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <Felt>
        <TrickTable
          names={NAMES}
          counts={s.hands.map((h) => h.length)}
          trick={shown.length ? shown : s.trick}
          width={Math.min(width, 58)}
          turn={phase === 'play' ? turnOf(s) : null}
          info={(seat) => (s.bids[seat] === null ? '' : `call ${s.bids[seat]} · won ${s.tricksWon[seat]}`)}
        />
        <Hand cards={s.hands[0]} width={width} playable={phase === 'bid' ? () => true : (c) => legalIds.has(c.id)} onPick={(c) => myTurn && legalIds.has(c.id) && !shell.paused && play(c)} label="Your hand" />
      </Felt>
      {phase === 'bid' && (
        <div className="cb-bid">
          <span id="cb-bid-label">Your call</span>
          <button type="button" className="btn" onClick={() => setBid(Math.max(1, bid - 1))} aria-label="Lower call">
            −
          </button>
          <strong aria-labelledby="cb-bid-label" aria-live="polite">
            {bid}
          </strong>
          <button type="button" className="btn" onClick={() => setBid(Math.min(MAX_BID, bid + 1))} aria-label="Raise call">
            +
          </button>
          <button type="button" className="btn btn-primary" onClick={placeBid}>
            Call {bid}
          </button>
        </div>
      )}
      {(phase === 'roundEnd' || phase === 'over') && history.length > 0 && (
        <table className="cb-scores">
          <caption>Scores</caption>
          <thead>
            <tr>
              <th scope="col">Round</th>
              {NAMES.map((n) => (
                <th key={n} scope="col">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {history.map((row, r) => (
              <tr key={r}>
                <th scope="row">{r + 1}</th>
                {row.map((v, p) => (
                  <td key={p} className={v < 0 ? 'neg' : ''}>
                    {showPoints(v)}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="total">
              <th scope="row">Total</th>
              {totals.map((v, p) => (
                <td key={p}>{showPoints(v)}</td>
              ))}
            </tr>
          </tbody>
        </table>
      )}
      {phase === 'roundEnd' && (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const n = round + 1;
            setRound(n);
            beginRound(n);
          }}
        >
          Next round
        </button>
      )}
    </BoardLayout>
  );
}
