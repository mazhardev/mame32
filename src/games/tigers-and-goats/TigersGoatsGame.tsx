import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { EMPTY, GOAT, GOATS, SIZE, TIGER, TO_WIN, apply, boardLines, chooseMove, initial, key, legalMoves, winner } from './engine';
import type { BCState, Move, Side } from './engine';
import './bagh.css';

type Mode = 'goats' | 'tigers' | 'local';
const GAP = 80;
const PAD = 40;
const MAX_PLIES = 200;
const LINES = boardLines();
const at = (i: number) => ({ x: PAD + (i % SIZE) * GAP, y: PAD + Math.floor(i / SIZE) * GAP });

export default function TigersGoatsGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<Mode>('goats');
  const [s, setS] = useState<BCState>(initial);
  const [sel, setSel] = useState<number | null>(null);
  const [over, setOver] = useState<Side | 'draw' | null>(null);
  const [last, setLast] = useState<Move | null>(null);
  const [note, setNote] = useState('');
  const started = useRef(false);
  const seen = useRef(new Map<string, number>());
  const plies = useRef(0);

  const human: Side | null = mode === 'goats' ? 'G' : mode === 'tigers' ? 'T' : null;

  const restart = useCallback(() => {
    setS(initial());
    setSel(null);
    setOver(null);
    setLast(null);
    setNote('');
    started.current = false;
    seen.current = new Map();
    plies.current = 0;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const finish = useCallback(
    (result: Side | 'draw', st: BCState) => {
      setOver(result);
      const youWon = human !== null && result === human;
      const youLost = human !== null && result !== 'draw' && result !== human;
      shell.play(youLost ? 'gameOver' : 'levelComplete');
      if (youWon) {
        void reportProgress(`tigers-and-goats.${human === 'G' ? 'goats' : 'tigers'}`, 1);
        if (shell.difficulty === 'hard') void reportProgress('tigers-and-goats.hard', 1);
        if (human === 'G' && st.captured === 0) void reportProgress('tigers-and-goats.perfect', 1);
      }
      if (human === 'T') void reportProgress('tigers-and-goats.feast', st.captured);
      const label = result === 'draw' ? 'A draw' : result === 'G' ? 'The goats trap every tiger!' : 'The tigers catch five goats!';
      shell.endRound({
        won: human ? youWon : undefined,
        lost: human ? youLost : undefined,
        draw: result === 'draw',
        score: human ? (youWon ? (human === 'G' ? 600 - st.captured * 80 : 400 + (GOATS - st.placed) * 10) : st.captured * (human === 'T' ? 40 : 0)) : undefined,
        title: label,
        details: [
          { label: 'Goats placed', value: `${st.placed} of ${GOATS}` },
          { label: 'Goats captured', value: `${st.captured} of ${TO_WIN}` },
        ],
      });
    },
    [human, shell],
  );

  const play = useCallback(
    (m: Move) => {
      if (over) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const next = apply(s, m);
      setS(next);
      setLast(m);
      setSel(null);
      shell.play(m.over !== undefined ? 'hit' : m.from === null ? 'click' : 'select');
      setNote(m.over !== undefined ? `A tiger jumps and captures a goat! (${next.captured} of ${TO_WIN})` : '');
      if (next.placed >= GOATS) plies.current++;
      const k = key(next);
      const count = (seen.current.get(k) ?? 0) + 1;
      seen.current.set(k, count);
      const w = winner(next);
      if (w) finish(w, next);
      else if (count >= 3 || plies.current >= MAX_PLIES) {
        setNote(count >= 3 ? 'The same position came up three times.' : 'Two hundred moves without a result.');
        finish('draw', next);
      }
    },
    [finish, over, s, shell],
  );

  const aiTurn = human !== null && s.turn !== human && !over;
  useComputerTurn(aiTurn && !shell.paused, () => chooseMove(s, shell.difficulty, Math.random), play, key(s), 500);

  const moves = useMemo(() => (over || aiTurn ? [] : legalMoves(s)), [aiTurn, over, s]);
  const placing = s.turn === 'G' && s.placed < GOATS;
  const targets = new Set(moves.filter((m) => (placing ? true : m.from === sel)).map((m) => m.to));
  const movable = new Set(moves.map((m) => m.from).filter((f): f is number => f !== null));

  const onPoint = (i: number) => {
    if (over || aiTurn || shell.paused) return;
    if (placing) {
      const m = moves.find((x) => x.to === i);
      if (m) play(m);
      return;
    }
    if (movable.has(i)) {
      setSel(sel === i ? null : i);
      shell.play('tick');
      return;
    }
    if (sel !== null) {
      const m = moves.find((x) => x.from === sel && x.to === i);
      if (m) play(m);
    }
  };

  const sideName = (side: Side) => (side === 'G' ? 'Goats' : 'Tigers');
  const status = over
    ? over === 'draw'
      ? `${note} It is a draw.`
      : `${sideName(over)} win! Press Restart to play again.`
    : aiTurn
      ? `${note ? note + ' ' : ''}The computer's ${sideName(s.turn).toLowerCase()} are thinking…`
      : `${note ? note + ' ' : ''}${sideName(s.turn)} to move. ${placing ? 'Tap an empty point to place a goat.' : sel === null ? `Tap a ${s.turn === 'G' ? 'goat' : 'tiger'} to move.` : 'Tap a highlighted point.'}`;
  const size = PAD * 2 + GAP * (SIZE - 1);

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Goats to place', value: GOATS - s.placed },
          { label: 'Captured', value: `${s.captured}/${TO_WIN}` },
          { label: 'Turn', value: sideName(s.turn) },
        ]}
      />
      <div className="seg" role="radiogroup" aria-label="Play as">
        {(
          [
            ['goats', 'Play goats'],
            ['tigers', 'Play tigers'],
            ['local', '2 players'],
          ] as const
        ).map(([m, label]) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} disabled={started.current && !over} onClick={() => setMode(m)}>
            {label}
          </button>
        ))}
      </div>
      <StatusBar>{status}</StatusBar>
      <svg className="bc-board" viewBox={`0 0 ${size} ${size}`} role="group" aria-label="Tigers and Goats board">
        <rect x={PAD - 24} y={PAD - 24} width={GAP * 4 + 48} height={GAP * 4 + 48} rx={18} className="bc-mat" />
        {LINES.map(([a, b]) => {
          const p = at(a);
          const q = at(b);
          return <line key={`${a}-${b}`} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className="bc-line" />;
        })}
        {last && last.from !== null && (
          <line x1={at(last.from).x} y1={at(last.from).y} x2={at(last.to).x} y2={at(last.to).y} className="bc-last" />
        )}
        {s.board.map((v, i) => {
          const p = at(i);
          const target = targets.has(i);
          const can = movable.has(i) && !placing;
          const label = v === TIGER ? 'Tiger' : v === GOAT ? 'Goat' : 'Empty point';
          return (
            <g
              key={i}
              className={`bc-point${target ? ' target' : ''}${can ? ' can' : ''}${sel === i ? ' sel' : ''}`}
              role="button"
              tabIndex={target || can ? 0 : -1}
              aria-label={`${label} at row ${Math.floor(i / SIZE) + 1}, column ${(i % SIZE) + 1}${target ? ', you can move here' : ''}`}
              onClick={() => onPoint(i)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onPoint(i);
                }
              }}
            >
              <circle cx={p.x} cy={p.y} r={30} className="bc-hit" />
              {v === EMPTY && <circle cx={p.x} cy={p.y} r={target ? 12 : 6} className="bc-dot" />}
              {v !== EMPTY && (
                <>
                  <circle cx={p.x} cy={p.y} r={26} className={v === TIGER ? 'bc-tiger' : 'bc-goat'} />
                  <text x={p.x} y={p.y + 10} textAnchor="middle" className="bc-emoji">
                    {v === TIGER ? '🐯' : '🐐'}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    </BoardLayout>
  );
}
