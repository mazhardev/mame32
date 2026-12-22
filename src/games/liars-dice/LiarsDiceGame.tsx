import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { Die } from '../_shared/board/Dice';
import { DiceTray } from '../_shared/dicegames/DiceTray';
import { FACES, START_DICE, decide, isRaise, minQuantity, nextActive, resolve, rollAll, totalDice } from './engine';
import type { Bid, LDState } from './engine';
import './liars.css';

const NAMES = ['You', 'Rosa', 'Bram', 'Kiko'];
const plural = (q: number, f: number) => `${q} × ${f}${q === 1 ? '' : 's'}`;

interface Reveal {
  caller: number;
  loser: number;
  actual: number;
  bid: Bid;
}

function newGame(): LDState {
  const counts = NAMES.map(() => START_DICE);
  return { dice: rollAll(counts, Math.random), counts, turn: 0, bid: null, bidder: -1 };
}

export default function LiarsDiceGame() {
  const shell = useGameShell();
  const [s, setS] = useState<LDState>(newGame);
  const [q, setQ] = useState(1);
  const [f, setF] = useState(3);
  const [log, setLog] = useState<string[]>([]);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const stats = useRef({ rightCalls: 0, rounds: 0 });

  const restart = useCallback(() => {
    setS(newGame());
    setQ(1);
    setF(3);
    setLog([]);
    setReveal(null);
    setOver(false);
    started.current = false;
    stats.current = { rightCalls: 0, rounds: 0 };
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const begin = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
  };

  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 4));

  const placeBid = useCallback(
    (who: number, bid: Bid) => {
      if (!isRaise(s.bid, bid, totalDice(s.counts))) return;
      say(`${NAMES[who]} ${who === 0 ? 'bid' : 'bids'} ${plural(bid.q, bid.f)}.`);
      setS({ ...s, bid, bidder: who, turn: nextActive(s.counts, who) });
      shell.play('click');
    },
    [s, shell],
  );

  const call = useCallback(
    (who: number) => {
      if (!s.bid) return;
      const r = resolve(s, who);
      setReveal({ caller: who, loser: r.loser, actual: r.actual, bid: s.bid });
      say(`${NAMES[who]} ${who === 0 ? 'call' : 'calls'} “Liar!”`);
      shell.play(r.loser === 0 ? 'failure' : 'success');
      stats.current.rounds++;
      if (who === 0 && r.loser !== 0) {
        stats.current.rightCalls++;
        void reportProgress('liars-dice.calls', stats.current.rightCalls);
      }
    },
    [s, shell],
  );

  const nextRound = () => {
    if (!reveal) return;
    const counts = s.counts.slice();
    counts[reveal.loser]--;
    const alive = counts.filter((c) => c > 0).length;
    if (counts[0] === 0 || alive === 1) {
      setOver(true);
      setS({ ...s, counts });
      setReveal(null);
      const won = counts[0] > 0;
      const out = counts.slice(1).filter((c) => c === 0).length;
      shell.play(won ? 'levelComplete' : 'gameOver');
      if (won) {
        void reportProgress('liars-dice.win', 1);
        if (counts[0] === START_DICE) void reportProgress('liars-dice.perfect', 1);
        if (shell.difficulty === 'hard') void reportProgress('liars-dice.hard', 1);
      }
      shell.endRound({
        won,
        lost: !won,
        score: out * 150 + (won ? 500 + counts[0] * 100 : 0),
        title: won ? 'Last one standing! 🎲' : 'You ran out of dice',
        details: [
          { label: 'Rounds played', value: String(stats.current.rounds) },
          { label: 'Right calls', value: String(stats.current.rightCalls) },
          { label: 'Rivals knocked out', value: String(out) },
        ],
      });
      return;
    }
    // The loser starts the next round, or the next player if they are out.
    const start = counts[reveal.loser] > 0 ? reveal.loser : nextActive(counts, reveal.loser);
    setS({ dice: rollAll(counts, Math.random), counts, turn: start, bid: null, bidder: -1 });
    setReveal(null);
    setQ(1);
    shell.play('pop');
  };

  const aiTurn = !over && !reveal && s.turn !== 0;
  useComputerTurn(
    aiTurn && !shell.paused,
    () => decide(s, s.turn, shell.difficulty, Math.random),
    (a) => {
      begin();
      if (a.kind === 'call') call(s.turn);
      else placeBid(s.turn, a.bid);
    },
    `${s.turn}-${s.bid?.q}-${s.bid?.f}-${s.counts.join('')}`,
    900,
  );

  // Keep the bid picker on a legal bid.
  const total = totalDice(s.counts);
  const minQ = minQuantity(s.bid, f);
  useEffect(() => {
    if (q < minQ) setQ(Math.min(minQ, total));
  }, [minQ, q, total]);

  const myTurn = !over && !reveal && s.turn === 0 && !shell.paused;
  const myBid = { q, f };
  const canBid = myTurn && isRaise(s.bid, myBid, total);

  const status = over
    ? 'Game over. Press Restart to play again.'
    : reveal
      ? `There ${reveal.actual === 1 ? 'was' : 'were'} ${reveal.actual} dice showing ${reveal.bid.f} or 1 (bid: ${plural(reveal.bid.q, reveal.bid.f)}). ${NAMES[reveal.loser]} ${reveal.loser === 0 ? 'lose' : 'loses'} a die.`
      : myTurn
        ? s.bid
          ? `Raise the bid or call “Liar!” Current bid: ${plural(s.bid.q, s.bid.f)} by ${NAMES[s.bidder]}.`
          : 'You start: make the first bid about all the dice on the table.'
        : `${NAMES[s.turn]} is thinking…`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Your dice', value: s.counts[0] },
          { label: 'Dice on table', value: total },
          { label: 'Bid', value: s.bid ? plural(s.bid.q, s.bid.f) : '—' },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <div className="liars-seats">
        {[1, 2, 3].map((p) => (
          <div key={p} className={`liars-seat ${s.turn === p && !reveal && !over ? 'turn' : ''} ${s.counts[p] === 0 ? 'out' : ''}`}>
            <strong>{NAMES[p]}</strong>
            {reveal ? (
              <div className="liars-reveal">
                {s.dice[p].map((d, k) => (
                  <span key={k} className={d === reveal.bid.f || d === 1 ? 'match' : ''}>
                    <Die value={d} />
                  </span>
                ))}
              </div>
            ) : (
              <span className="liars-cup" aria-label={`${s.counts[p]} hidden dice`}>
                {s.counts[p] ? `🥤 × ${s.counts[p]}` : 'out'}
              </span>
            )}
            {s.bidder === p && s.bid && !reveal && <span className="liars-bubble">{plural(s.bid.q, s.bid.f)}</span>}
          </div>
        ))}
      </div>
      <DiceTray values={s.dice[0]} marked={reveal ? s.dice[0].map((d) => d === reveal.bid.f || d === 1) : []} label="Your hidden dice" />
      {reveal ? (
        <button type="button" className="btn btn-primary" onClick={nextRound} disabled={shell.paused}>
          Next round
        </button>
      ) : (
        <div className="liars-panel" aria-label="Your bid">
          <div className="liars-row">
            <button type="button" className="btn" onClick={() => setQ(Math.max(minQ, q - 1))} disabled={!myTurn || q <= minQ} aria-label="Fewer dice">
              −
            </button>
            <strong className="liars-q" aria-live="polite">
              {q} ×
            </strong>
            <button type="button" className="btn" onClick={() => setQ(Math.min(total, q + 1))} disabled={!myTurn || q >= total} aria-label="More dice">
              +
            </button>
          </div>
          <div className="liars-row" role="radiogroup" aria-label="Face">
            {FACES.map((face) => (
              <button
                key={face}
                type="button"
                role="radio"
                aria-checked={f === face}
                aria-label={`Face ${face}`}
                className={`liars-face ${f === face ? 'on' : ''}`}
                onClick={() => setF(face)}
                disabled={!myTurn}
              >
                <Die value={face} />
              </button>
            ))}
          </div>
          <div className="liars-row">
            <button
              type="button"
              className="btn btn-primary"
              disabled={!canBid}
              onClick={() => {
                begin();
                placeBid(0, myBid);
              }}
            >
              Bid {plural(q, f)}
            </button>
            <button
              type="button"
              className="btn"
              disabled={!myTurn || !s.bid}
              onClick={() => {
                begin();
                call(0);
              }}
            >
              Liar!
            </button>
          </div>
        </div>
      )}
      <ul className="liars-log" aria-label="Recent moves">
        {log.map((l, i) => (
          <li key={`${i}-${l}`}>{l}</li>
        ))}
      </ul>
      <p className="dice-note">Ones are wild: they count as any face. A bid must raise the number of dice, or keep it and raise the face.</p>
    </BoardLayout>
  );
}
