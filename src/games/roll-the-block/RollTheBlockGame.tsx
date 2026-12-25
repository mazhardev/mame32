import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Direction } from '@/game-engine/InputManager';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { DPad } from '@/components/game/TouchControls';
import { useIsCoarsePointer } from '@/hooks/usePlatform';
import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { PuzzleActions } from '../_shared/puzzle/PuzzleUI';
import { LevelPicker } from '../_shared/puzzle/LevelPicker';
import { solvedInPack, usePackLevels } from '../_shared/puzzle/levels';
import { swipeDirection, useDirectionKeys } from '../_shared/puzzle/useDirectionKeys';
import { bridgeGroup, parseLevel, solidAt, starsFor, step, tileAt } from './engine';
import type { Pos } from './engine';
import { LEVEL_PACKS } from './levels';
import './roll.css';

const ID = 'roll-the-block';
const PACK_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

interface Snapshot {
  pos: Pos;
  moves: number;
}

function validSnapshot(v: unknown): v is Snapshot {
  if (typeof v !== 'object' || v === null) return false;
  const s = v as Record<string, unknown>;
  const pos = s.pos as Record<string, unknown> | undefined;
  const b = pos?.block as Record<string, unknown> | undefined;
  return (
    !!b &&
    Number.isInteger(b.x) &&
    Number.isInteger(b.y) &&
    (b.o === 'up' || b.o === 'h' || b.o === 'v') &&
    Number.isInteger(pos?.bridges) &&
    Number.isInteger(s.moves)
  );
}

type Anim = 'none' | 'fall' | 'win';

export default function RollTheBlockGame() {
  const shell = useGameShell();
  const coarse = useIsCoarsePointer();
  const pack = shell.difficulty;
  const list = LEVEL_PACKS[pack];
  const levels = usePackLevels(ID, pack, list.length, validSnapshot, shell.requestRestart, { packNames: PACK_NAMES });
  const [parsed, setParsed] = useState(() => parseLevel(list[0].rows));
  const [snap, setSnap] = useState<Snapshot>({ pos: parsed.pos, moves: 0 });
  const [anim, setAnim] = useState<Anim>('none');
  const [falls, setFalls] = useState(0);
  const [note, setNote] = useState('');
  const snapRef = useRef(snap);
  snapRef.current = snap;
  const startedRef = useRef(false);
  const timer = useRef(0);
  const swipe = useRef<{ x: number; y: number; id: number } | null>(null);
  const { level } = parsed;
  const par = list[levels.index]?.par ?? 0;

  const load = useCallback(
    (index: number, resume: boolean) => {
      const p = parseLevel(list[index].rows);
      const saved = resume ? levels.savedFor(index) : null;
      const start: Snapshot = saved ?? { pos: p.pos, moves: 0 };
      window.clearTimeout(timer.current);
      setParsed(p);
      setSnap(start);
      snapRef.current = start;
      setAnim('none');
      setFalls(0);
      setNote('');
      startedRef.current = false;
    },
    [levels, list],
  );

  useEffect(() => {
    if (levels.ready) load(levels.indexRef.current, true);
    // Load once progress is available, or when the pack changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levels.ready, pack]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const restart = useCallback(() => {
    levels.clearCurrent();
    load(levels.indexRef.current, false);
  }, [levels, load]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const win = useCallback(
    (moves: number) => {
      const index = levels.indexRef.current;
      const key = levels.key;
      levels.recordSolve(key, moves);
      const stars = starsFor(moves, par);
      shell.play('levelComplete');
      void reportProgress('roll-the-block.first', 1);
      void incrementProgress('roll-the-block.ten');
      if (stars === 3) void reportProgress('roll-the-block.par', 1);
      if (falls === 0) void reportProgress('roll-the-block.steady', 1);
      if (pack === 'hard') void reportProgress('roll-the-block.hard', 1);
      if (solvedInPack({ ...levels.progress.solved, [key]: moves }, pack) === list.length) void reportProgress('roll-the-block.pack', 1);
      shell.endRound({
        won: true,
        score: Math.max(50, par * 40 + 200 - Math.max(0, moves - par) * 15 - falls * 25),
        title: `Dropped in! ${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}`,
        details: [
          { label: 'Level', value: `${PACK_NAMES[pack]} ${index + 1}` },
          { label: 'Rolls', value: `${moves} (fewest ${par})` },
          { label: 'Falls', value: String(falls) },
        ],
        next: index < list.length - 1 ? { label: 'Next level →', action: () => levels.select(index + 1) } : undefined,
      });
    },
    [falls, levels, list.length, pack, par, shell],
  );

  const locked = shell.paused || anim !== 'none' || !levels.ready;

  const move = useCallback(
    (dir: Direction) => {
      if (locked) return;
      if (!startedRef.current) {
        startedRef.current = true;
        shell.startRound();
      }
      const cur = snapRef.current;
      const r = step(level, cur.pos, dir);
      const next: Snapshot = { pos: r.pos, moves: cur.moves + 1 };
      snapRef.current = next;
      setSnap(next);
      if (r.toggled.length) {
        shell.play('powerup');
        setNote('A switch clicked: a bridge moved!');
      } else shell.play('click');
      if (r.outcome === 'fall' || r.outcome === 'break') {
        setAnim('fall');
        setNote(r.outcome === 'break' ? 'The orange tile cracked under the upright block!' : 'Off the edge! Back to the start.');
        shell.play('failure');
        shell.vibrate(60);
        setFalls((f) => f + 1);
        timer.current = window.setTimeout(() => {
          const reset: Snapshot = { pos: parsed.pos, moves: next.moves };
          snapRef.current = reset;
          setSnap(reset);
          setAnim('none');
          levels.saveCurrent(levels.key, reset);
        }, 650);
        return;
      }
      if (r.outcome === 'win') {
        setAnim('win');
        timer.current = window.setTimeout(() => win(next.moves), 550);
        return;
      }
      levels.saveCurrent(levels.key, next);
    },
    [level, levels, locked, parsed.pos, shell, win],
  );

  useDirectionKeys((dir) => move(dir), !locked);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    swipe.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s || s.id !== e.pointerId) return;
    const dir = swipeDirection(e.clientX - s.x, e.clientY - s.y, 24);
    if (dir) move(dir);
  };

  const { pos } = snap;
  const tiles = useMemo(() => {
    const out: { x: number; y: number; cls: string }[] = [];
    for (let y = 0; y < level.h; y++)
      for (let x = 0; x < level.w; x++) {
        const ch = tileAt(level, x, y);
        if (ch === ' ') continue;
        const g = bridgeGroup(ch);
        let cls = 'rb-tile';
        if (ch === 'G') cls += ' goal';
        else if (ch === 'f') cls += ' fragile';
        else if (ch >= 'a' && ch <= 'd') cls += ' switch soft';
        else if (ch >= 'A' && ch <= 'D') cls += ' switch heavy';
        else if (g >= 0) cls += solidAt(level, pos.bridges, x, y) ? ' bridge on' : ' bridge off';
        if (ch === 'S') cls += ' start';
        out.push({ x, y, cls });
      }
    return out;
  }, [level, pos.bridges]);

  const b = pos.block;
  const index = levels.index;
  const blockStyle = {
    ['--bx' as string]: b.x,
    ['--by' as string]: b.y,
    ['--bw' as string]: b.o === 'h' ? 2 : 1,
    ['--bh' as string]: b.o === 'v' ? 2 : 1,
  };

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Level', value: `${index + 1}/${list.length}` },
          { label: 'Rolls', value: snap.moves },
          { label: 'Fewest', value: par },
          { label: 'Falls', value: falls },
        ]}
      />
      <LevelPicker
        pack={pack}
        count={list.length}
        index={index}
        solved={levels.progress.solved}
        onPick={levels.select}
        formatBest={(m) => `${m} rolls`}
        disabled={shell.paused || !levels.ready}
      />
      <StatusBar>{note || 'Roll the block and drop it upright into the dark hole.'}</StatusBar>
      <div
        className="rb-board"
        style={{ ['--w' as string]: level.w, ['--h' as string]: level.h }}
        role="application"
        aria-label={`Roll the Block level ${index + 1}. The block is ${b.o === 'up' ? 'standing' : 'lying down'}. Arrow keys roll it.`}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
      >
        {tiles.map((t) => (
          <div key={`${t.x},${t.y}`} className={t.cls} style={{ gridColumn: t.x + 1, gridRow: t.y + 1 }} />
        ))}
        <div className={`rb-block ${b.o === 'up' ? 'standing' : 'lying'} ${anim}`} style={blockStyle} />
      </div>
      {coarse && <DPad onPress={(d) => move(d)} />}
      <PuzzleActions>
        <button type="button" className="btn btn-sm" onClick={restart} disabled={shell.paused || !levels.ready}>
          ↺ Reset level
        </button>
      </PuzzleActions>
    </BoardLayout>
  );
}
