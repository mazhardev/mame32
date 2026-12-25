import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { PuzzleActions } from '../_shared/puzzle/PuzzleUI';
import { TUNING, bestColor, done, flood, generate, moveLimit, region, scoreFor, usefulColors } from './engine';
import type { Board } from './engine';
import './flood.css';

export const PALETTE = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899'];
const NAMES = ['Red', 'Amber', 'Green', 'Blue', 'Purple', 'Pink'];

function newGame(d: 'easy' | 'normal' | 'hard') {
  const t = TUNING[d];
  const board = generate(t.n, t.colors, Math.random);
  return { board, limit: moveLimit(board, d) };
}

export default function ColorFloodGame() {
  const shell = useGameShell();
  const [game, setGame] = useState(() => newGame(shell.difficulty));
  const [board, setBoard] = useState<Board>(game.board);
  const [moves, setMoves] = useState(0);
  const [over, setOver] = useState(false);
  const [hint, setHint] = useState<number | null>(null);
  const [hints, setHints] = useState(0);
  const started = useRef(false);

  const restart = useCallback(() => {
    const g = newGame(shell.difficulty);
    setGame(g);
    setBoard(g.board);
    setMoves(0);
    setOver(false);
    setHint(null);
    setHints(0);
    started.current = false;
  }, [shell.difficulty]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  const flooded = useMemo(() => region(board), [board]);
  const useful = useMemo(() => usefulColors(board), [board]);
  const left = game.limit - moves;

  const pick = useCallback(
    (color: number) => {
      if (over || shell.paused || color === board.cells[0]) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const next = flood(board, color);
      const used = moves + 1;
      setBoard(next);
      setMoves(used);
      setHint(null);
      shell.play(useful.has(color) ? 'pop' : 'tick');
      if (done(next)) {
        setOver(true);
        const spare = game.limit - used;
        shell.play('levelComplete');
        void reportProgress('color-flood.first', 1);
        void incrementProgress('color-flood.ten');
        void reportProgress('color-flood.spare', spare);
        if (shell.difficulty === 'hard') void reportProgress('color-flood.hard', 1);
        if (hints === 0 && shell.difficulty !== 'easy') void reportProgress('color-flood.nohint', 1);
        shell.endRound({
          won: true,
          score: scoreFor(spare, board.n),
          title: spare > 0 ? `Flooded with ${spare} move${spare === 1 ? '' : 's'} to spare!` : 'Flooded on the very last move!',
          details: [
            { label: 'Moves', value: `${used} of ${game.limit}` },
            { label: 'Board', value: `${board.n}×${board.n}, ${board.colors} colours` },
            { label: 'Hints used', value: String(hints) },
          ],
        });
      } else if (used >= game.limit) {
        setOver(true);
        shell.play('gameOver');
        const share = Math.round((region(next).size / next.cells.length) * 100);
        shell.endRound({
          lost: true,
          score: share * 3,
          title: 'Out of moves',
          message: `You flooded ${share}% of the board.`,
          details: [{ label: 'Moves', value: `${used} of ${game.limit}` }],
        });
      }
    },
    [board, game.limit, hints, moves, over, shell, useful],
  );

  // Number keys 1–6 pick a colour.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const n = Number(e.key);
      if (n >= 1 && n <= board.colors) {
        e.preventDefault();
        pick(n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [board.colors, pick]);

  const showHint = () => {
    if (over) return;
    setHint(bestColor(board));
    setHints((h) => h + 1);
  };

  const status = over
    ? done(board)
      ? 'The whole board is one colour!'
      : 'Out of moves. Press Restart for a new board.'
    : `Pick a colour to grow the flood from the top-left corner. ${flooded.size} of ${board.cells.length} cells flooded.`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Moves', value: `${moves}/${game.limit}` },
          { label: 'Left', value: Math.max(0, left) },
          { label: 'Flooded', value: `${Math.round((flooded.size / board.cells.length) * 100)}%` },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <div className="cf-board" style={{ ['--n' as string]: board.n }} role="img" aria-label={`Color Flood board, ${board.n} by ${board.n}. ${flooded.size} cells flooded.`}>
        {board.cells.map((c, i) => (
          <div key={i} className={`cf-cell${flooded.has(i) ? ' in' : ''}`} style={{ background: PALETTE[c] }} />
        ))}
      </div>
      <div className="cf-palette" role="group" aria-label="Colours">
        {Array.from({ length: board.colors }, (_, c) => (
          <button
            key={c}
            type="button"
            className={`cf-swatch${c === board.cells[0] ? ' current' : ''}${hint === c ? ' hint' : ''}${useful.has(c) ? '' : ' dim'}`}
            style={{ background: PALETTE[c] }}
            onClick={() => pick(c)}
            disabled={over || shell.paused || c === board.cells[0]}
            aria-label={`${NAMES[c]} (key ${c + 1})`}
          >
            <span>{c + 1}</span>
          </button>
        ))}
      </div>
      <PuzzleActions>
        <button type="button" className="btn btn-sm" onClick={showHint} disabled={over || shell.paused}>
          💡 Hint
        </button>
      </PuzzleActions>
    </BoardLayout>
  );
}
