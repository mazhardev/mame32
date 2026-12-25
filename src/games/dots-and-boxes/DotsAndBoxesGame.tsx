import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { SIZES, chooseLine, initial, isOver, lineAt, play, score, scoreFor } from './engine';
import type { DBState, Player } from './engine';
import './dots.css';

const GAP = 60;
const PAD = 18;
const COLORS: Record<Player, string> = { 1: '#2563eb', 2: '#e11d48' };

export default function DotsAndBoxesGame() {
  const shell = useGameShell();
  const n = SIZES[shell.difficulty];
  const [mode, setMode] = useState<PlayMode>('ai');
  const [s, setS] = useState<DBState>(() => initial(n));
  const [last, setLast] = useState(-1);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const chainBest = useRef(0);
  const run = useRef(0);

  const restart = useCallback(() => {
    setS(initial(n));
    setLast(-1);
    setOver(false);
    started.current = false;
    chainBest.current = 0;
    run.current = 0;
  }, [n]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((p: Player) => (mode === 'ai' ? (p === 1 ? 'You' : 'Computer') : `Player ${p}`), [mode]);

  const apply = useCallback(
    (line: number) => {
      if (over || s.lines[line]) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const mover = s.turn;
      const r = play(s, line);
      setS(r.state);
      setLast(line);
      if (r.completed.length) {
        shell.play('coin');
        if (mover === 1) {
          run.current += r.completed.length;
          chainBest.current = Math.max(chainBest.current, run.current);
        }
      } else {
        shell.play('click');
        if (mover === 1) run.current = 0;
      }
      if (!isOver(r.state)) return;
      setOver(true);
      const a = score(r.state, 1);
      const b = score(r.state, 2);
      const total = r.state.boxes.length;
      const winner = a === b ? 0 : a > b ? 1 : 2;
      const youWon = mode === 'ai' && winner === 1;
      shell.play(mode === 'ai' && winner === 2 ? 'gameOver' : 'levelComplete');
      if (youWon) {
        void reportProgress('dots-and-boxes.win', 1);
        if (n >= 5) void reportProgress('dots-and-boxes.big', 1);
        if (shell.difficulty === 'hard') void reportProgress('dots-and-boxes.hard', 1);
        if (b === 0) void reportProgress('dots-and-boxes.shutout', 1);
      }
      if (mode === 'ai') void reportProgress('dots-and-boxes.chain', chainBest.current);
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? winner === 2 : undefined,
        draw: winner === 0,
        score: mode === 'ai' ? scoreFor(a, b, total) : Math.max(a, b) * 20,
        title: winner === 0 ? `A draw, ${a} boxes each` : `${name(winner)} ${winner === 1 && mode === 'ai' ? 'win' : 'wins'} ${Math.max(a, b)} to ${Math.min(a, b)}`,
        details: [
          { label: name(1), value: `${a} boxes` },
          { label: name(2), value: `${b} boxes` },
          { label: 'Board', value: `${n}×${n}` },
        ],
      });
    },
    [mode, n, name, over, s, shell],
  );

  const aiTurn = mode === 'ai' && s.turn === 2 && !over;
  useComputerTurn(aiTurn && !shell.paused, () => chooseLine(s, shell.difficulty), apply, s.lines.join(''), 420);

  const size = n * GAP + PAD * 2;
  const segments = useMemo(
    () =>
      s.lines.map((_, i) => {
        const { r, c, horizontal } = lineAt(s, i);
        const x1 = PAD + c * GAP;
        const y1 = PAD + r * GAP;
        return { i, x1, y1, x2: horizontal ? x1 + GAP : x1, y2: horizontal ? y1 : y1 + GAP, horizontal };
      }),
    [s],
  );
  const canPlay = !over && !shell.paused && !aiTurn;
  const status = over
    ? 'Game over. Press Restart to play again.'
    : aiTurn
      ? 'Computer is thinking…'
      : `${name(s.turn)}${mode === 'ai' ? ', your' : ':'} turn. Draw a line between two dots.`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: name(1), value: score(s, 1) },
          { label: name(2), value: score(s, 2) },
          { label: 'Boxes left', value: s.boxes.filter((b) => !b).length },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && !over} />
      <StatusBar>{status}</StatusBar>
      <svg className="dots-board" viewBox={`0 0 ${size} ${size}`} role="group" aria-label={`Dots and Boxes, ${n} by ${n} boxes`}>
        {s.boxes.map((owner, b) => {
          const r = Math.floor(b / s.cols);
          const c = b % s.cols;
          if (!owner) return null;
          return (
            <g key={`b${b}`} className="dots-box">
              <rect x={PAD + c * GAP + 3} y={PAD + r * GAP + 3} width={GAP - 6} height={GAP - 6} rx={6} fill={COLORS[owner as Player]} opacity={0.22} />
              <text x={PAD + c * GAP + GAP / 2} y={PAD + r * GAP + GAP / 2 + 7} textAnchor="middle" fill={COLORS[owner as Player]}>
                {mode === 'ai' ? (owner === 1 ? 'You' : 'CPU') : owner === 1 ? 'P1' : 'P2'}
              </text>
            </g>
          );
        })}
        {segments.map(({ i, x1, y1, x2, y2, horizontal }) => {
          const owner = s.lines[i] as Player | 0;
          const label = `${horizontal ? 'Horizontal' : 'Vertical'} line ${i + 1}${owner ? `, drawn by ${name(owner)}` : ''}`;
          return (
            <g
              key={`l${i}`}
              className={`dots-line ${owner ? 'drawn' : canPlay ? 'free' : ''} ${i === last ? 'last' : ''}`}
              role="button"
              tabIndex={!owner && canPlay ? 0 : -1}
              aria-label={label}
              aria-disabled={!!owner || !canPlay}
              onClick={() => canPlay && !owner && apply(i)}
              onKeyDown={(e) => {
                if ((e.key === 'Enter' || e.key === ' ') && canPlay && !owner) {
                  e.preventDefault();
                  apply(i);
                }
              }}
            >
              <line x1={x1} y1={y1} x2={x2} y2={y2} className="hit" />
              {/* Inline style, not the stroke attribute: dots.css sets .ink's stroke, and CSS beats SVG attributes. */}
              <line x1={x1} y1={y1} x2={x2} y2={y2} className="ink" style={owner ? { stroke: COLORS[owner] } : undefined} />
            </g>
          );
        })}
        {Array.from({ length: (n + 1) * (n + 1) }, (_, k) => (
          <circle key={`d${k}`} cx={PAD + (k % (n + 1)) * GAP} cy={PAD + Math.floor(k / (n + 1)) * GAP} r={5} className="dots-dot" />
        ))}
      </svg>
    </BoardLayout>
  );
}
