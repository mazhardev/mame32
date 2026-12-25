import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from 'react';
import type { Direction } from '@/game-engine/InputManager';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { PuzzleActions } from '../_shared/puzzle/PuzzleUI';
import { LevelPicker } from '../_shared/puzzle/LevelPicker';
import { solvedInPack, usePackLevels } from '../_shared/puzzle/levels';
import { COLS, ROWS, canMove, move, parseLayout, solved, starsFor } from './engine';
import type { Piece } from './engine';
import { LEVEL_PACKS } from './levels';
import './klotski.css';

const ID = 'klotski';
const PACK_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
const KEY_DIR: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

interface Snapshot {
  pieces: Piece[];
  steps: number;
}

function validSnapshot(v: unknown): v is Snapshot {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  return (
    Number.isInteger(s.steps) &&
    Array.isArray(s.pieces) &&
    s.pieces.length <= 12 &&
    s.pieces.every((p: unknown) => {
      const q = p as Record<string, unknown>;
      return typeof q === 'object' && q !== null && ['B', 'V', 'H', 'S'].includes(q.kind as string) && [q.id, q.x, q.y, q.w, q.h].every(Number.isInteger);
    })
  );
}

export default function KlotskiGame() {
  const shell = useGameShell();
  const pack = shell.difficulty;
  const list = LEVEL_PACKS[pack];
  const levels = usePackLevels(ID, pack, list.length, validSnapshot, shell.requestRestart, { packNames: PACK_NAMES });
  const [snap, setSnap] = useState<Snapshot>(() => ({ pieces: parseLayout(list[0].rows), steps: 0 }));
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const startedRef = useRef(false);
  const boardRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; x: number; y: number; pointer: number; moved: boolean } | null>(null);
  const def = list[levels.index] ?? list[0];

  const load = useCallback(
    (index: number, resume: boolean) => {
      const saved = resume ? levels.savedFor(index) : null;
      const start: Snapshot = saved ?? { pieces: parseLayout(list[index].rows), steps: 0 };
      setSnap(start);
      snapRef.current = start;
      setHistory([]);
      setSelected(null);
      setDone(false);
      startedRef.current = false;
    },
    [levels, list],
  );

  useEffect(() => {
    if (levels.ready) load(levels.indexRef.current, true);
    // Load once progress is available, or when the pack changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels.ready, pack]);

  const restart = useCallback(() => {
    levels.clearCurrent();
    load(levels.indexRef.current, false);
  }, [levels, load]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const finish = useCallback(
    (final: Snapshot) => {
      setDone(true);
      const index = levels.indexRef.current;
      const key = levels.key;
      levels.recordSolve(key, final.steps);
      const stars = starsFor(final.steps, def.par);
      shell.play('levelComplete');
      void reportProgress('klotski.first', 1);
      void incrementProgress('klotski.ten');
      if (stars === 3) void reportProgress('klotski.par', 1);
      if (pack === 'hard') void reportProgress('klotski.hard', 1);
      if (def.name === 'Forget-me-not') void reportProgress('klotski.classic', 1);
      if (solvedInPack({ ...levels.progress.solved, [key]: final.steps }, pack) === list.length) void reportProgress('klotski.pack', 1);
      shell.endRound({
        won: true,
        score: Math.max(50, def.par * 15 + 200 - Math.max(0, final.steps - def.par) * 5),
        title: `The big block is free! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
        details: [
          { label: 'Level', value: `${PACK_NAMES[pack]} ${index + 1}: ${def.name}` },
          { label: 'Slides', value: `${final.steps} (fewest ${def.par})` },
        ],
        next: index < list.length - 1 ? { label: 'Next level →', action: () => levels.select(index + 1) } : undefined,
      });
    },
    [def, levels, list.length, pack, shell],
  );

  const locked = shell.paused || done || !levels.ready;

  const slide = useCallback(
    (id: number, dir: Direction): boolean => {
      if (locked) return false;
      const cur = snapRef.current;
      if (!canMove(cur.pieces, id, dir)) return false;
      if (!startedRef.current) {
        startedRef.current = true;
        shell.startRound();
      }
      const next: Snapshot = { pieces: move(cur.pieces, id, dir), steps: cur.steps + 1 };
      snapRef.current = next;
      setSnap(next);
      setHistory((h) => [...h.slice(-999), cur]);
      shell.play('tick');
      if (solved(next.pieces)) finish(next);
      else levels.saveCurrent(levels.key, next);
      return true;
    },
    [finish, levels, locked, shell],
  );

  const undo = () => {
    if (locked || !history.length) return;
    const prev = history[history.length - 1];
    snapRef.current = prev;
    setSnap(prev);
    setHistory(history.slice(0, -1));
    levels.saveCurrent(levels.key, prev);
  };

  // Keyboard: arrows move the selected block; Z undoes.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === 'z' || e.key === 'Z') && !e.repeat) {
        undo();
        return;
      }
      const dir = KEY_DIR[e.key];
      if (!dir || selected === null) return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      e.preventDefault();
      slide(selected, dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const cellSize = () => (boardRef.current ? boardRef.current.getBoundingClientRect().width / COLS : 60);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, id: number) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { id, x: e.clientX, y: e.clientY, pointer: e.pointerId, moved: false };
    setSelected(id);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const size = cellSize() * 0.55;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < size) return;
    const dir: Direction = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    if (slide(d.id, dir)) {
      const step = cellSize();
      if (dir === 'left') d.x -= step;
      if (dir === 'right') d.x += step;
      if (dir === 'up') d.y -= step;
      if (dir === 'down') d.y += step;
      d.moved = true;
    }
  };
  const onPointerUp = () => {
    drag.current = null;
  };
  const onPieceKey = (e: ReactKeyboardEvent<HTMLButtonElement>, id: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setSelected(id);
    }
  };

  const index = levels.index;
  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Level', value: `${index + 1}/${list.length}` },
          { label: 'Slides', value: snap.steps },
          { label: 'Fewest', value: def.par },
        ]}
      />
      <LevelPicker
        pack={pack}
        count={list.length}
        index={index}
        solved={levels.progress.solved}
        onPick={levels.select}
        formatBest={(m) => `${m} slides`}
        disabled={shell.paused || !levels.ready}
      />
      <StatusBar>{done ? `${def.name} solved!` : `${def.name}: slide the big red block out through the gap at the bottom.`}</StatusBar>
      <div className={`kl-frame${done ? ' won' : ''}`}>
        <div className="kl-board" ref={boardRef} role="group" aria-label={`Klotski board, ${def.name}. Select a block, then use the arrow keys.`}>
          {snap.pieces.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`kl-piece kl-${p.kind}${selected === p.id ? ' sel' : ''}`}
              style={{
                left: `${(p.x / COLS) * 100}%`,
                top: `${(p.y / ROWS) * 100}%`,
                width: `${(p.w / COLS) * 100}%`,
                height: `${(p.h / ROWS) * 100}%`,
              }}
              aria-label={`${p.kind === 'B' ? 'Big block' : p.kind === 'V' ? 'Tall block' : p.kind === 'H' ? 'Wide block' : 'Small block'} at column ${p.x + 1}, row ${p.y + 1}`}
              aria-pressed={selected === p.id}
              disabled={locked}
              onPointerDown={(e) => onPointerDown(e, p.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onFocus={() => setSelected(p.id)}
              onKeyDown={(e) => onPieceKey(e, p.id)}
            >
              <span />
            </button>
          ))}
        </div>
        <div className="kl-exit" aria-hidden="true" />
      </div>
      <PuzzleActions>
        <button type="button" className="btn btn-sm" onClick={undo} disabled={locked || !history.length}>
          ↶ Undo
        </button>
        <button type="button" className="btn btn-sm" onClick={restart} disabled={shell.paused || !levels.ready}>
          ↺ Reset level
        </button>
      </PuzzleActions>
    </BoardLayout>
  );
}
