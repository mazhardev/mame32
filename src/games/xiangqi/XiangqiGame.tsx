import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { BLACK_GLYPH, K, LETTER, PIECE_NAMES, RED_GLYPH, chooseMove, findGeneral, inCheck, initial, legalMoves, play, result } from './engine';
import type { Move, XState } from './engine';
import './xiangqi.css';

const pos = (i: number) => ({ left: `${(((i % 9) + 0.5) / 9) * 100}%`, top: `${((Math.floor(i / 9) + 0.5) / 10) * 100}%` });
const square = (i: number) => `${'abcdefghi'[i % 9]}${10 - Math.floor(i / 9)}`;

function BoardLines() {
  const v = (c: number, r1: number, r2: number) => <line key={`v${c}-${r1}`} x1={c + 0.5} y1={r1 + 0.5} x2={c + 0.5} y2={r2 + 0.5} />;
  return (
    <svg className="xq-lines" viewBox="0 0 9 10" aria-hidden="true">
      <g>
        {Array.from({ length: 10 }, (_, r) => (
          <line key={`h${r}`} x1={0.5} y1={r + 0.5} x2={8.5} y2={r + 0.5} />
        ))}
        {Array.from({ length: 9 }, (_, c) => (c === 0 || c === 8 ? v(c, 0, 9) : [v(c, 0, 4), v(c, 5, 9)]))}
        <line x1={3.5} y1={0.5} x2={5.5} y2={2.5} />
        <line x1={5.5} y1={0.5} x2={3.5} y2={2.5} />
        <line x1={3.5} y1={7.5} x2={5.5} y2={9.5} />
        <line x1={5.5} y1={7.5} x2={3.5} y2={9.5} />
      </g>
      <text x={2.5} y={5.12} textAnchor="middle">
        楚 河
      </text>
      <text x={6.5} y={5.12} textAnchor="middle">
        漢 界
      </text>
    </svg>
  );
}

export default function XiangqiGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<PlayMode>('ai');
  const [s, setS] = useState<XState>(initial);
  const [sel, setSel] = useState(-1);
  const [last, setLast] = useState<Move | null>(null);
  const [letters, setLetters] = useState(false);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);

  const restart = useCallback(() => {
    setS(initial());
    setSel(-1);
    setLast(null);
    setOver(false);
    setNote(null);
    started.current = false;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((side: number) => (mode === 'ai' ? (side === 1 ? 'You' : 'Computer') : side === 1 ? 'Red' : 'Black'), [mode]);
  const moves = useMemo(() => (over ? [] : legalMoves({ ...s, board: s.board.slice() })), [s, over]);

  const apply = useCallback(
    (m: Move) => {
      if (over) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const captured = s.board[m.to];
      const next = play(s, m);
      setS(next);
      setSel(-1);
      setLast(m);
      const check = inCheck(next.board.slice(), next.turn);
      shell.play(captured ? 'hit' : 'click');
      setNote(captured ? `${name(s.turn)} took a ${PIECE_NAMES[Math.abs(captured)].toLowerCase()}.${check ? ' Check!' : ''}` : check ? 'Check!' : null);
      const r = result(next);
      if (!r.over) return;
      setOver(true);
      const youWon = mode === 'ai' && r.winner === 1;
      shell.play(mode === 'ai' && r.winner === -1 ? 'gameOver' : 'levelComplete');
      const pieces = next.board.filter((p) => p > 0).length;
      if (youWon) {
        void reportProgress('xiangqi.win', 1);
        if (shell.difficulty !== 'easy') void reportProgress('xiangqi.normal', 1);
        if (shell.difficulty === 'hard') void reportProgress('xiangqi.hard', 1);
        if (next.ply <= 80) void reportProgress('xiangqi.quick', 1);
      }
      const base = shell.difficulty === 'hard' ? 3000 : shell.difficulty === 'normal' ? 2000 : 1000;
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? r.winner === -1 : undefined,
        draw: r.winner === 0,
        score: mode === 'ai' ? (youWon ? base + pieces * 10 : r.winner === 0 ? 300 : 0) : 0,
        title: r.winner === 0 ? `A draw by ${r.reason}` : `${name(r.winner)} ${r.winner === 1 && mode === 'ai' ? 'win' : 'wins'} by ${r.reason}!`,
        details: [
          { label: 'Moves', value: String(Math.ceil(next.ply / 2)) },
          { label: 'Your pieces left', value: String(pieces) },
        ],
      });
    },
    [mode, name, over, s, shell],
  );

  const aiTurn = mode === 'ai' && s.turn === -1 && !over;
  useComputerTurn(aiTurn && !shell.paused, () => chooseMove({ ...s, board: s.board.slice() }, shell.difficulty), (m) => m && apply(m), s.ply, 300);

  const canMove = !over && !shell.paused && !aiTurn;
  const targets = new Set(moves.filter((m) => m.from === sel).map((m) => m.to));
  const movable = new Set(moves.map((m) => m.from));
  const checked = !over && inCheck(s.board.slice(), s.turn) ? findGeneral(s.board, s.turn) : -1;

  const tap = (i: number) => {
    if (!canMove) return;
    if (targets.has(i)) {
      apply({ from: sel, to: i });
      return;
    }
    if (s.board[i] * s.turn > 0 && movable.has(i)) {
      setSel(i === sel ? -1 : i);
      shell.play('select');
    } else setSel(-1);
  };

  const status = over
    ? 'Game over. Press Restart to play again.'
    : aiTurn
      ? 'Computer is thinking…'
      : `${note ? `${note} ` : ''}${name(s.turn)}${mode === 'ai' ? ', your' : ' to'} move${mode === 'ai' ? '' : ''}.`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Turn', value: s.turn === 1 ? 'Red' : 'Black' },
          { label: 'Move', value: Math.floor(s.ply / 2) + 1 },
          { label: 'Red pieces', value: s.board.filter((p) => p > 0).length },
          { label: 'Black pieces', value: s.board.filter((p) => p < 0).length },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && !over} />
      <StatusBar>{status}</StatusBar>
      <div className="xq-board" role="grid" aria-label="Xiangqi board">
        <BoardLines />
        {s.board.map((p, i) => {
          const hit = targets.has(i);
          if (!p && !hit) return null;
          if (!p)
            return (
              <button key={i} type="button" className="xq-dot" style={pos(i)} onClick={() => tap(i)} aria-label={`Move to ${square(i)}`}>
                <span />
              </button>
            );
          const red = p > 0;
          const kind = Math.abs(p);
          return (
            <button
              key={i}
              type="button"
              className={`xq-piece ${red ? 'red' : 'black'} ${sel === i ? 'sel' : ''} ${hit ? 'hit' : ''} ${last && (last.to === i || last.from === i) ? 'last' : ''} ${checked === i ? 'check' : ''}`}
              style={pos(i)}
              onClick={() => tap(i)}
              disabled={!canMove || (!hit && !(p * s.turn > 0 && movable.has(i)))}
              aria-label={`${red ? 'Red' : 'Black'} ${PIECE_NAMES[kind].toLowerCase()} on ${square(i)}${hit ? ', can be captured' : ''}`}
            >
              {letters ? LETTER[kind] : red ? RED_GLYPH[kind] : BLACK_GLYPH[kind]}
              {kind === K && checked === i && <span className="xq-check">!</span>}
            </button>
          );
        })}
        {last && <span className="xq-from" style={pos(last.from)} aria-hidden="true" />}
      </div>
      <button type="button" className="btn btn-sm" onClick={() => setLetters(!letters)}>
        {letters ? 'Show Chinese characters' : 'Show letters (G A E H R C S)'}
      </button>
    </BoardLayout>
  );
}
