import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { boardsWon, chooseMove, initial, legalMoves, play } from './engine';
import type { Player, UState } from './engine';
import './ultimate.css';

const MARK: Record<number, string> = { 1: '✕', 2: '◯' };

export default function UltimateTicTacToeGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<PlayMode>('ai');
  const [s, setS] = useState<UState>(initial);
  const [last, setLast] = useState(-1);
  const started = useRef(false);

  const restart = useCallback(() => {
    setS(initial());
    setLast(-1);
    started.current = false;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((p: number) => (mode === 'ai' ? (p === 1 ? 'You' : 'Computer') : `Player ${p} (${MARK[p]})`), [mode]);

  const apply = useCallback(
    (move: number) => {
      if (s.winner || !legalMoves(s).includes(move)) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const next = play(s, move);
      setS(next);
      setLast(move);
      const b = Math.floor(move / 9);
      shell.play(next.small[b] && !s.small[b] ? (next.small[b] === 3 ? 'blip' : 'success') : 'click');
      if (!next.winner) return;
      const winner = next.winner;
      const youWon = mode === 'ai' && winner === 1;
      shell.play(mode === 'ai' && winner === 2 ? 'gameOver' : 'levelComplete');
      if (mode === 'ai') {
        if (youWon) {
          void reportProgress('ultimate-tic-tac-toe.win', 1);
          if (shell.difficulty !== 'easy') void reportProgress('ultimate-tic-tac-toe.normal', 1);
          if (shell.difficulty === 'hard') void reportProgress('ultimate-tic-tac-toe.hard', 1);
          if (next.moves <= 35) void reportProgress('ultimate-tic-tac-toe.quick', 1);
        }
        void reportProgress('ultimate-tic-tac-toe.boards', boardsWon(next, 1));
      }
      const mine = boardsWon(next, 1);
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? winner === 2 : undefined,
        draw: winner === 3,
        score: mode === 'ai' ? (youWon ? 500 : winner === 3 ? 150 : 0) + mine * 30 : 0,
        title: winner === 3 ? 'A draw: no three boards in a row' : `${name(winner)} ${winner === 1 && mode === 'ai' ? 'win' : 'wins'} the big board!`,
        details: [
          { label: `${name(1)} boards`, value: String(mine) },
          { label: `${name(2)} boards`, value: String(boardsWon(next, 2)) },
          { label: 'Moves', value: String(next.moves) },
        ],
      });
    },
    [mode, name, s, shell],
  );

  const aiTurn = mode === 'ai' && s.turn === 2 && !s.winner;
  useComputerTurn(aiTurn && !shell.paused, () => chooseMove(s, shell.difficulty), apply, s.moves, 350);

  const moves = new Set(legalMoves(s));
  const canPlay = !shell.paused && !aiTurn && !s.winner;
  const where = s.next < 0 ? 'any open board' : `the ${['top left', 'top', 'top right', 'left', 'middle', 'right', 'bottom left', 'bottom', 'bottom right'][s.next]} board`;
  const status = s.winner
    ? 'Game over. Press Restart to play again.'
    : aiTurn
      ? 'Computer is thinking…'
      : `${name(s.turn)}: play in ${where}.`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: name(1), value: boardsWon(s, 1) },
          { label: name(2), value: boardsWon(s, 2) },
          { label: 'Turn', value: MARK[s.turn] },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && !s.winner} />
      <StatusBar>{status}</StatusBar>
      <div className="uttt" role="grid" aria-label="Ultimate Tic-Tac-Toe board">
        {Array.from({ length: 9 }, (_, b) => {
          const result = s.small[b];
          const active = canPlay && !result && (s.next < 0 || s.next === b);
          return (
            <div key={b} className={`uttt-board ${active ? 'active' : ''} ${result ? `done p${result}` : ''}`} role="row">
              {Array.from({ length: 9 }, (_, q) => {
                const i = b * 9 + q;
                const v = s.cells[i];
                const ok = canPlay && moves.has(i);
                return (
                  <button
                    key={q}
                    type="button"
                    role="gridcell"
                    className={`uttt-cell ${v ? `p${v}` : ''} ${i === last ? 'last' : ''}`}
                    disabled={!ok}
                    onClick={() => apply(i)}
                    aria-label={`Board ${b + 1}, square ${q + 1}${v ? `, ${MARK[v]}` : ok ? ', empty' : ''}`}
                  >
                    {v ? MARK[v] : ''}
                  </button>
                );
              })}
              {result > 0 && (
                <span className="uttt-big" aria-hidden="true">
                  {result === 3 ? '–' : MARK[result as Player]}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </BoardLayout>
  );
}
