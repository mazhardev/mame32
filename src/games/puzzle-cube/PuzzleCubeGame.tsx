import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { formatClock } from '@/utils/format';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { useStopwatch } from '../_shared/puzzle/useStopwatch';
import { COLORS, SCRAMBLE, SIZES, applyTurn, dragTurn, faceAxes, faceTurn, inverse, isSolved, scoreFor, scramble, solvedCube, viewRotate } from './engine';
import type { Cube, Sticker, Turn, Vec, View } from './engine';
import './cube.css';

const FACES = ['U', 'D', 'L', 'R', 'F', 'B'] as const;
const DEFAULT_VIEW: View = { yaw: -0.62, pitch: 0.48 };
const ANIM = 0.16;

/** Rotates a vector about a positive axis by an angle in radians. */
function spin(v: Vec, axis: number, angle: number): Vec {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const [x, y, z] = v;
  if (axis === 0) return [x, y * c - z * s, y * s + z * c];
  if (axis === 1) return [x * c + z * s, y, -x * s + z * c];
  return [x * c - y * s, x * s + y * c, z];
}

interface Quad {
  sticker: Sticker;
  pts: [number, number][];
  depth: number;
}

export default function PuzzleCubeGame() {
  const shell = useGameShell();
  const n = SIZES[shell.difficulty];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const cubeRef = useRef<Cube>(solvedCube(n));
  const viewRef = useRef<View>({ ...DEFAULT_VIEW });
  const animRef = useRef<{ turn: Turn; t: number; count: boolean } | null>(null);
  const queueRef = useRef<{ turn: Turn; count: boolean }[]>([]);
  const quadsRef = useRef<Quad[]>([]);
  const dragRef = useRef<{ x: number; y: number; sticker: Sticker | null; used: boolean } | null>(null);
  const sizeRef = useRef(360);
  const historyRef = useRef<Turn[]>([]);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'solved'>('ready');
  const [moves, setMoves] = useState(0);
  const [reverse, setReverse] = useState(false);
  const { elapsed, read, reset } = useStopwatch(phase === 'playing' && !shell.paused);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;

  /* ---------------------------------------------------------------- draw */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const size = sizeRef.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const cube = cubeRef.current;
    const view = viewRef.current;
    const anim = animRef.current;
    const scale = size / 2 / (cube.n * 0.98);
    const half = size / 2;
    const quads: Quad[] = [];
    for (const s of cube.stickers) {
      let normal = s.normal as Vec;
      let centre: Vec = [(s.pos[0] + s.normal[0]) / 2, (s.pos[1] + s.normal[1]) / 2, (s.pos[2] + s.normal[2]) / 2];
      const [u0, v0] = faceAxes(s.normal);
      let u = u0;
      let v = v0;
      if (anim && s.pos[anim.turn.axis] === anim.turn.layer) {
        const angle = (Math.PI / 2) * anim.turn.dir * Math.min(1, anim.t / ANIM);
        normal = spin(normal, anim.turn.axis, angle);
        centre = spin(centre, anim.turn.axis, angle);
        u = spin(u, anim.turn.axis, angle);
        v = spin(v, anim.turn.axis, angle);
      }
      const nz = viewRotate(normal, view)[2];
      if (nz <= 0.01) continue;
      const corner = (a: number, b: number): [number, number] => {
        const p = viewRotate([centre[0] + u[0] * a + v[0] * b, centre[1] + u[1] * a + v[1] * b, centre[2] + u[2] * a + v[2] * b], view);
        return [half + p[0] * scale, half - p[1] * scale];
      };
      const k = 0.5;
      const pts: [number, number][] = [corner(-k, -k), corner(k, -k), corner(k, k), corner(-k, k)];
      quads.push({ sticker: s, pts, depth: viewRotate(centre, view)[2] });
    }
    quads.sort((a, b) => a.depth - b.depth);
    for (const q of quads) {
      ctx.beginPath();
      q.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.closePath();
      ctx.fillStyle = '#111827';
      ctx.fill();
      // Sticker, inset inside the black plastic.
      const cx = q.pts.reduce((a, p) => a + p[0], 0) / 4;
      const cy = q.pts.reduce((a, p) => a + p[1], 0) / 4;
      ctx.beginPath();
      q.pts.forEach(([x, y], i) => {
        const ix = cx + (x - cx) * 0.84;
        const iy = cy + (y - cy) * 0.84;
        if (i) ctx.lineTo(ix, iy);
        else ctx.moveTo(ix, iy);
      });
      ctx.closePath();
      ctx.fillStyle = COLORS[q.sticker.color];
      ctx.fill();
    }
    quadsRef.current = quads;
  }, []);

  /* ------------------------------------------------------------ size it */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const fit = () => {
      const stage = document.querySelector<HTMLElement>('.game-stage');
      const avail = Math.min((stage?.clientWidth || window.innerWidth) - 24, 460, Math.max(260, window.innerHeight * 0.58));
      const size = Math.max(220, Math.floor(avail));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      sizeRef.current = size;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      canvas.width = Math.round(size * dpr);
      canvas.height = Math.round(size * dpr);
      draw();
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [draw, shell.isFullscreen]);

  /* ------------------------------------------------------------ turning */
  const finishTurn = useCallback(
    (turn: Turn, count: boolean) => {
      cubeRef.current = applyTurn(cubeRef.current, turn);
      if (!count || phaseRef.current !== 'playing') return;
      if (isSolved(cubeRef.current)) {
        setPhase('solved');
        const ms = read();
        const total = historyRef.current.length;
        shell.play('levelComplete');
        if (n === 2) void reportProgress('puzzle-cube.pocket', 1);
        if (n === 3) void reportProgress('puzzle-cube.classic', 1);
        if (n === 3 && ms < 180_000) void reportProgress('puzzle-cube.fast', 1);
        if (n === 4) void reportProgress('puzzle-cube.hard', 1);
        shell.endRound({
          won: true,
          score: scoreFor(n, total, ms),
          timeMs: ms,
          title: `Solved the ${n}×${n}! 🧊`,
          details: [
            { label: 'Moves', value: String(total) },
            { label: 'Time', value: formatClock(ms) },
          ],
        });
      }
    },
    [n, read, shell],
  );

  const tick = useCallback(() => {
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const a = animRef.current;
      if (!a) {
        const next = queueRef.current.shift();
        if (!next) {
          draw();
          return;
        }
        animRef.current = { turn: next.turn, t: 0, count: next.count };
      } else {
        a.t += dt;
        if (a.t >= ANIM) {
          animRef.current = null;
          finishTurn(a.turn, a.count);
        }
      }
      draw();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [draw, finishTurn]);

  const turn = useCallback(
    (t: Turn, count = true) => {
      if (phaseRef.current !== 'playing' || shell.paused) return;
      if (count) {
        historyRef.current.push(t);
        setMoves(historyRef.current.length);
      }
      const idle = !animRef.current && !queueRef.current.length;
      queueRef.current.push({ turn: t, count });
      shell.play('click');
      if (idle) tick();
    },
    [shell, tick],
  );

  const undo = () => {
    const t = historyRef.current.pop();
    if (!t || phaseRef.current !== 'playing') return;
    setMoves(historyRef.current.length);
    const idle = !animRef.current && !queueRef.current.length;
    queueRef.current.push({ turn: inverse(t), count: false });
    if (idle) tick();
  };

  const start = () => {
    let c = solvedCube(n);
    for (const t of scramble(n, SCRAMBLE[shell.difficulty], Math.random)) c = applyTurn(c, t);
    if (isSolved(c)) c = applyTurn(c, faceTurn('R', n));
    cubeRef.current = c;
    historyRef.current = [];
    setMoves(0);
    reset(0);
    setPhase('playing');
    shell.startRound();
    shell.play('whoosh');
    draw();
  };

  const restart = useCallback(() => {
    cubeRef.current = solvedCube(n);
    viewRef.current = { ...DEFAULT_VIEW };
    animRef.current = null;
    queueRef.current = [];
    historyRef.current = [];
    setMoves(0);
    setPhase('ready');
    reset(0);
    draw();
  }, [draw, n, reset]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  const spinView = (dyaw: number, dpitch: number) => {
    const v = viewRef.current;
    v.yaw += dyaw;
    v.pitch = Math.max(-1.3, Math.min(1.3, v.pitch + dpitch));
    draw();
  };

  /* -------------------------------------------------------------- input */
  const local = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * sizeRef.current, ((e.clientY - r.top) / r.height) * sizeRef.current];
  };
  const hit = (x: number, y: number): Sticker | null => {
    const quads = quadsRef.current;
    for (let i = quads.length - 1; i >= 0; i--) {
      const p = quads[i].pts;
      let inside = false;
      for (let a = 0, b = p.length - 1; a < p.length; b = a++) {
        if (p[a][1] > y !== p[b][1] > y && x < ((p[b][0] - p[a][0]) * (y - p[a][1])) / (p[b][1] - p[a][1]) + p[a][0]) inside = !inside;
      }
      if (inside) return quads[i].sticker;
    }
    return null;
  };
  const onDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const [x, y] = local(e);
    dragRef.current = { x, y, sticker: phase === 'playing' ? hit(x, y) : null, used: false };
  };
  const onMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d || d.used) return;
    const [x, y] = local(e);
    const dx = x - d.x;
    const dy = y - d.y;
    if (!d.sticker) {
      spinView(dx * 0.012, dy * 0.012);
      d.x = x;
      d.y = y;
      return;
    }
    if (Math.hypot(dx, dy) < 14) return;
    const scale = sizeRef.current / 2 / (n * 0.98);
    const t = dragTurn(d.sticker, [dx, dy], (dir) => {
      const p = viewRotate(dir, viewRef.current);
      return [p[0] * scale, -p[1] * scale];
    });
    d.used = true;
    turn(t);
  };
  const onUp = () => {
    dragRef.current = null;
  };

  // Keyboard: face letters turn faces, arrows spin the cube.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const k = e.key.toUpperCase();
      if ((FACES as readonly string[]).includes(k)) {
        e.preventDefault();
        turn(faceTurn(k as (typeof FACES)[number], n, e.shiftKey));
      } else if (k === 'Z') undo();
      else if (e.key === 'ArrowLeft') spinView(-0.25, 0);
      else if (e.key === 'ArrowRight') spinView(0.25, 0);
      else if (e.key === 'ArrowUp') spinView(0, -0.2);
      else if (e.key === 'ArrowDown') spinView(0, 0.2);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Cube', value: `${n}×${n}` },
          { label: 'Moves', value: moves },
          { label: 'Time', value: formatClock(elapsed) },
        ]}
      />
      <StatusBar>
        {phase === 'ready'
          ? 'Spin the cube to look at it, then press Scramble and start.'
          : phase === 'solved'
            ? 'Every face is one colour. Well done!'
            : 'Drag a sticker to turn a layer; drag the background to look around.'}
      </StatusBar>
      <canvas
        ref={canvasRef}
        className="cube-canvas"
        role="img"
        aria-label={`${n} by ${n} puzzle cube${phase === 'solved' ? ', solved' : ''}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      />
      {phase === 'ready' ? (
        <button type="button" className="btn btn-primary" onClick={start} disabled={shell.paused}>
          Scramble and start
        </button>
      ) : (
        <>
          <div className="cube-faces" role="group" aria-label="Face turns">
            {FACES.map((f) => (
              <button key={f} type="button" className="cube-btn" onClick={() => turn(faceTurn(f, n, reverse))} disabled={phase !== 'playing'} aria-label={`Turn ${f} face ${reverse ? 'anticlockwise' : 'clockwise'}`}>
                {f}
                {reverse ? '′' : ''}
              </button>
            ))}
            <button type="button" className={`cube-btn ${reverse ? 'on' : ''}`} aria-pressed={reverse} onClick={() => setReverse(!reverse)}>
              ↺ Reverse
            </button>
          </div>
          <div className="cube-faces">
            <button type="button" className="cube-btn" onClick={() => spinView(-Math.PI / 4, 0)} aria-label="Spin left">
              ⟲
            </button>
            <button type="button" className="cube-btn" onClick={() => spinView(Math.PI / 4, 0)} aria-label="Spin right">
              ⟳
            </button>
            <button type="button" className="cube-btn" onClick={() => spinView(0, -0.5)} aria-label="Tilt up">
              ⤒
            </button>
            <button type="button" className="cube-btn" onClick={() => spinView(0, 0.5)} aria-label="Tilt down">
              ⤓
            </button>
            <button type="button" className="cube-btn" onClick={undo} disabled={phase !== 'playing' || !moves}>
              Undo
            </button>
          </div>
        </>
      )}
    </BoardLayout>
  );
}
