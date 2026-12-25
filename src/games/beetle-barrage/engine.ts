import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const COLS = 20;
export const ROWS = 26;
export const CELL = 18;
export const W = COLS * CELL;
export const H = ROWS * CELL;
/** The player may roam the bottom rows only. */
export const ZONE = ROWS - 6;
const PLAYER_R = 7;
const PLAYER_SPEED = 210;
const BULLET_SPEED = 950;
const MUSHROOM_HP = 3;

export interface Segment {
  col: number;
  row: number;
  /** Where it came from, for smooth drawing. */
  pcol: number;
  prow: number;
  dir: number;
  /** +1 heading down the field, -1 heading back up inside the player zone. */
  vdir: number;
  head: boolean;
}

export interface Spider {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface Flea {
  x: number;
  y: number;
  hp: number;
}

interface Tuning {
  speed: number;
  length: number;
  mushrooms: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { speed: 7, length: 9, mushrooms: 30 },
  normal: { speed: 9, length: 11, mushrooms: 40 },
  hard: { speed: 11, length: 12, mushrooms: 50 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  /** Mushroom hit points per cell, 0 for none. */
  mush: Uint8Array;
  segments: Segment[];
  /** 0..1 progress of the current chain step. */
  stepT: number;
  px: number;
  py: number;
  bullet: { x: number; y: number } | null;
  spider: Spider | null;
  spiderT: number;
  flea: Flea | null;
  lives: number;
  wave: number;
  dead: number;
  nextLife: number;
  kills: number;
  spiders: number;
  sparks: Spark[];
  banner: string;
  bannerT: number;
  dragFrom: { x: number; y: number; px: number; py: number } | null;
  /** Tests and demos: plays by itself. */
  autoPlay?: boolean;
}

export const at = (c: number, r: number) => r * COLS + c;
export const blocked = (s: State, c: number, r: number) => c < 0 || c >= COLS || (r >= 0 && r < ROWS && s.mush[at(c, r)] > 0);

function newChain(s: State) {
  const n = TUNING[s.difficulty].length + Math.min(4, s.wave);
  const startCol = Math.floor(s.random() * (COLS - n));
  s.segments = Array.from({ length: n }, (_, i) => {
    const col = startCol + n - 1 - i;
    return { col, row: 0, pcol: col, prow: 0, dir: 1, vdir: 1, head: i === 0 };
  });
  s.stepT = 0;
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    mush: new Uint8Array(COLS * ROWS),
    segments: [],
    stepT: 0,
    px: W / 2,
    py: H - CELL,
    bullet: null,
    spider: null,
    spiderT: 6,
    flea: null,
    lives: 3,
    wave: 0,
    dead: 0,
    nextLife: 12000,
    kills: 0,
    spiders: 0,
    sparks: [],
    banner: '',
    bannerT: 0,
    dragFrom: null,
  };
  const t = TUNING[difficulty];
  for (let k = 0; k < t.mushrooms; k++) {
    const c = Math.floor(random() * COLS);
    const r = 1 + Math.floor(random() * (ROWS - 4));
    s.mush[at(c, r)] = MUSHROOM_HP;
  }
  newChain(s);
  return s;
}

/** Moves one segment by one cell following the classic rules. */
export function stepSegment(s: State, g: Segment) {
  g.pcol = g.col;
  g.prow = g.row;
  const next = g.col + g.dir;
  if (!blocked(s, next, g.row)) {
    g.col = next;
    return;
  }
  // Blocked: drop (or rise inside the player zone) a row and turn around.
  if (g.row >= ROWS - 1) g.vdir = -1;
  else if (g.vdir < 0 && g.row <= ZONE) g.vdir = 1;
  g.row += g.vdir;
  g.dir = -g.dir;
  // A mushroom where it lands is eaten through, so it can never get stuck.
  if (s.mush[at(g.col, g.row)]) s.mush[at(g.col, g.row)] = 0;
}

function restoreMushrooms(s: State) {
  for (let i = 0; i < s.mush.length; i++) {
    if (s.mush[i] > 0 && s.mush[i] < MUSHROOM_HP) {
      s.mush[i] = MUSHROOM_HP;
      s.score += 5;
    }
  }
}

function addScore(s: State, n: number) {
  s.score += n;
  if (s.score >= s.nextLife) {
    s.nextLife += 12000;
    s.lives++;
    s.banner = 'Extra life!';
    s.bannerT = 1.2;
    s.events.push('powerup');
  }
}

function die(s: State) {
  s.lives--;
  s.dead = 1.8;
  burst(s.sparks, s.px, s.py, '#f87171', 24, 160, s.random);
  s.events.push('explosion');
  s.bullet = null;
  s.spider = null;
  s.flea = null;
  if (s.lives <= 0) {
    s.over = true;
    s.events.push('gameOver');
  }
}

function playerHitsMushroom(s: State, x: number, y: number) {
  const c0 = Math.floor((x - PLAYER_R) / CELL);
  const c1 = Math.floor((x + PLAYER_R) / CELL);
  const r0 = Math.floor((y - PLAYER_R) / CELL);
  const r1 = Math.floor((y + PLAYER_R) / CELL);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (c >= 0 && c < COLS && r >= 0 && r < ROWS && s.mush[at(c, r)]) return true;
  return false;
}

function movePlayer(s: State, dx: number, dy: number) {
  const nx = clamp(s.px + dx, PLAYER_R, W - PLAYER_R);
  if (!playerHitsMushroom(s, nx, s.py)) s.px = nx;
  const ny = clamp(s.py + dy, ZONE * CELL + PLAYER_R, H - PLAYER_R);
  if (!playerHitsMushroom(s, s.px, ny)) s.py = ny;
}

export const segmentXY = (s: State, g: Segment) => {
  const t = Math.min(1, s.stepT);
  return { x: (g.pcol + (g.col - g.pcol) * t) * CELL + CELL / 2, y: (g.prow + (g.row - g.prow) * t) * CELL + CELL / 2 };
};

function autoInput(s: State): { dx: number; dy: number; fire: boolean } {
  let target = s.px;
  if (s.segments.length) {
    const low = s.segments.reduce((a, b) => (b.row > a.row ? b : a));
    target = segmentXY(s, low).x;
  }
  let dy = 0;
  if (s.spider) {
    const d = Math.hypot(s.spider.x - s.px, s.spider.y - s.py);
    if (d < 70) {
      target = s.px + (s.spider.x > s.px ? -60 : 60);
      dy = s.spider.y > s.py ? -1 : 1;
    }
  }
  const threat = s.segments.some((g) => g.row >= ZONE && Math.abs(segmentXY(s, g).x - s.px) < 30 && segmentXY(s, g).y < s.py && s.py - segmentXY(s, g).y < 40);
  if (threat) target = s.px + (s.px < W / 2 ? 50 : -50);
  return { dx: Math.sign(target - s.px) * (Math.abs(target - s.px) > 3 ? 1 : 0), dy, fire: true };
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 150);
  if (s.bannerT > 0) s.bannerT -= dt;
  if (s.dead > 0) {
    s.dead -= dt;
    if (s.dead <= 0 && !s.over) {
      restoreMushrooms(s);
      newChain(s);
      s.px = W / 2;
      s.py = H - CELL;
    }
    return;
  }

  // Player.
  let dx = 0;
  let dy = 0;
  let fire = false;
  if (s.autoPlay) {
    const a = autoInput(s);
    dx = a.dx * PLAYER_SPEED * dt;
    dy = a.dy * PLAYER_SPEED * dt;
    fire = a.fire;
  } else {
    if (input.held.has('left')) dx -= PLAYER_SPEED * dt;
    if (input.held.has('right')) dx += PLAYER_SPEED * dt;
    if (input.held.has('up')) dy -= PLAYER_SPEED * dt;
    if (input.held.has('down')) dy += PLAYER_SPEED * dt;
    fire = input.held.has('action');
    const p = input.pointer;
    if (p.pressed) s.dragFrom = { x: p.x, y: p.y, px: s.px, py: s.py };
    if (p.down && s.dragFrom) {
      // Drag anywhere: the shooter follows your finger's movement, and fires while you touch.
      const tx = s.dragFrom.px + (p.x - s.dragFrom.x) * 1.3;
      const ty = s.dragFrom.py + (p.y - s.dragFrom.y) * 1.3;
      dx += clamp(tx - s.px, -PLAYER_SPEED * 2 * dt, PLAYER_SPEED * 2 * dt);
      dy += clamp(ty - s.py, -PLAYER_SPEED * 2 * dt, PLAYER_SPEED * 2 * dt);
      fire = true;
    } else if (p.active && p.type === 'mouse' && !p.down) {
      dx += clamp(p.x - s.px, -PLAYER_SPEED * dt, PLAYER_SPEED * dt);
      dy += clamp(clamp(p.y, ZONE * CELL, H) - s.py, -PLAYER_SPEED * dt, PLAYER_SPEED * dt);
    }
    if (p.type === 'mouse' && p.down) fire = true;
    if (!p.down) s.dragFrom = null;
  }
  movePlayer(s, dx, dy);
  if (fire && !s.bullet) {
    s.bullet = { x: s.px, y: s.py - PLAYER_R };
    s.events.push('shoot');
  }

  // Bullet.
  if (s.bullet) {
    const b = s.bullet;
    const steps = Math.ceil((BULLET_SPEED * dt) / (CELL / 2));
    for (let k = 0; k < steps && s.bullet; k++) {
      b.y -= (BULLET_SPEED * dt) / steps;
      if (b.y < 0) {
        s.bullet = null;
        break;
      }
      const c = Math.floor(b.x / CELL);
      const r = Math.floor(b.y / CELL);
      // Beetle segments.
      const hit = s.segments.find((g) => {
        const p = segmentXY(s, g);
        return Math.abs(p.x - b.x) < CELL / 2 && Math.abs(p.y - b.y) < CELL / 2;
      });
      if (hit) {
        const i = s.segments.indexOf(hit);
        addScore(s, hit.head ? 100 : 10);
        s.kills++;
        s.mush[at(hit.col, clamp(hit.row, 0, ROWS - 1))] = MUSHROOM_HP;
        if (s.segments[i + 1]) s.segments[i + 1].head = true;
        s.segments.splice(i, 1);
        burst(s.sparks, b.x, b.y, '#a3e635', 10, 120, s.random);
        s.events.push('pop');
        s.bullet = null;
        break;
      }
      if (s.spider && Math.abs(s.spider.x - b.x) < 12 && Math.abs(s.spider.y - b.y) < 10) {
        const dist = Math.abs(s.spider.y - s.py);
        const pts = dist < 40 ? 900 : dist < 80 ? 600 : 300;
        addScore(s, pts);
        s.spiders++;
        s.banner = `+${pts}`;
        s.bannerT = 0.8;
        burst(s.sparks, s.spider.x, s.spider.y, '#e879f9', 16, 140, s.random);
        s.events.push('success');
        s.spider = null;
        s.bullet = null;
        break;
      }
      if (s.flea && Math.abs(s.flea.x - b.x) < 9 && Math.abs(s.flea.y - b.y) < 9) {
        s.flea.hp--;
        if (s.flea.hp <= 0) {
          addScore(s, 200);
          s.flea = null;
          s.events.push('pop');
        }
        s.bullet = null;
        break;
      }
      if (r >= 0 && r < ROWS && s.mush[at(c, r)]) {
        s.mush[at(c, r)]--;
        if (!s.mush[at(c, r)]) addScore(s, 1);
        s.events.push('tick');
        s.bullet = null;
        break;
      }
    }
  }

  // The beetle chain steps cell by cell.
  const speed = TUNING[s.difficulty].speed + s.wave * 0.6;
  s.stepT += dt * speed;
  while (s.stepT >= 1) {
    s.stepT -= 1;
    for (const g of s.segments) stepSegment(s, g);
  }

  // Spider: zigzags through the player zone, munching mushrooms.
  s.spiderT -= dt;
  if (!s.spider && s.spiderT <= 0) {
    const left = s.random() < 0.5;
    s.spider = { x: left ? -10 : W + 10, y: ZONE * CELL + 20 + s.random() * 60, vx: (left ? 1 : -1) * (70 + s.wave * 8), vy: 120 };
  }
  if (s.spider) {
    const sp = s.spider;
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    if (sp.y < ZONE * CELL - 10 || sp.y > H - 10) sp.vy = -sp.vy;
    if (s.random() < dt * 0.8) sp.vy = -sp.vy;
    const c = Math.floor(sp.x / CELL);
    const r = Math.floor(sp.y / CELL);
    if (c >= 0 && c < COLS && r >= 0 && r < ROWS && s.mush[at(c, r)] && s.random() < 0.3) s.mush[at(c, r)] = 0;
    if (sp.x < -20 || sp.x > W + 20) {
      s.spider = null;
      s.spiderT = 4 + s.random() * 5;
    } else if (Math.hypot(sp.x - s.px, sp.y - s.py) < PLAYER_R + 9) {
      die(s);
      return;
    }
  }

  // Flea: drops straight down, leaving mushrooms, when the player zone is bare.
  if (!s.flea && s.wave >= 1) {
    let n = 0;
    for (let r = ZONE; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (s.mush[at(c, r)]) n++;
    if (n < 5 && s.random() < dt * 0.5) s.flea = { x: Math.floor(s.random() * COLS) * CELL + CELL / 2, y: -10, hp: 2 };
  }
  if (s.flea) {
    const f = s.flea;
    f.y += 240 * dt;
    const c = Math.floor(f.x / CELL);
    const r = Math.floor(f.y / CELL);
    if (r >= 1 && r < ROWS - 1 && !s.mush[at(c, r)] && s.random() < dt * 3) s.mush[at(c, r)] = MUSHROOM_HP;
    if (f.y > H + 10) s.flea = null;
    else if (Math.hypot(f.x - s.px, f.y - s.py) < PLAYER_R + 7) {
      die(s);
      return;
    }
  }

  // A segment touching the shooter.
  for (const g of s.segments) {
    const p = segmentXY(s, g);
    if (Math.hypot(p.x - s.px, p.y - s.py) < PLAYER_R + CELL / 2 - 2) {
      die(s);
      return;
    }
  }

  if (!s.segments.length) {
    s.wave++;
    addScore(s, 500);
    s.banner = `Wave ${s.wave + 1}`;
    s.bannerT = 1.5;
    s.events.push('levelComplete');
    newChain(s);
  }
}
