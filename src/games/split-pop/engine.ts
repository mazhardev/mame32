import type { DifficultySetting } from '@/types';
import { baseState, clamp } from '../_shared/arcade/kit';
import type { BaseState, Input } from '../_shared/arcade/kit';
import { burst, updateSparks } from '../_shared/arcade/draw';
import type { Spark } from '../_shared/arcade/draw';

export const W = 480;
export const H = 320;
export const FLOOR = 300;
export const RADII = [8, 14, 22, 32];
/** How high each size bounces above the floor. */
const BOUNCE = [75, 120, 170, 215];
export const POINTS = [200, 120, 80, 50];
const GRAVITY = 420;
const PLAYER_W = 22;
const PLAYER_H = 30;
const PLAYER_SPEED = 175;
const ROPE_SPEED = 560;

export interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
}

export interface Rope {
  x: number;
  tip: number;
  /** Seconds a sticky rope stays stuck to the ceiling. */
  stuck: number;
}

export interface Block {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type PowerKind = 'double' | 'sticky' | 'freeze' | 'shield' | 'time';

export interface Power {
  kind: PowerKind;
  x: number;
  y: number;
  vy: number;
  life: number;
}

interface LevelDef {
  bubbles: [size: number, x: number, dir: number][];
  blocks?: Block[];
}

export const LEVELS: LevelDef[] = [
  { bubbles: [[3, 120, 1]] },
  { bubbles: [[3, 110, 1], [2, 370, -1]] },
  { bubbles: [[2, 70, 1], [2, 190, -1], [2, 290, 1], [2, 410, -1]] },
  { bubbles: [[3, 90, 1], [3, 390, -1]], blocks: [{ x: 200, y: 150, w: 80, h: 14 }] },
  { bubbles: [[1, 40, 1], [1, 100, -1], [1, 160, 1], [1, 220, -1], [1, 260, 1], [1, 320, -1], [1, 380, 1], [1, 440, -1]] },
  { bubbles: [[3, 240, 1], [2, 60, 1]], blocks: [{ x: 60, y: 130, w: 90, h: 14 }, { x: 330, y: 130, w: 90, h: 14 }] },
  { bubbles: [[3, 90, 1], [2, 240, -1], [3, 390, -1]] },
  { bubbles: [[2, 60, 1], [2, 140, 1], [2, 220, 1], [2, 300, -1], [2, 380, -1], [2, 440, -1]], blocks: [{ x: 150, y: 120, w: 180, h: 12 }] },
  { bubbles: [[3, 60, 1], [3, 240, -1], [3, 420, -1]], blocks: [{ x: 130, y: 170, w: 60, h: 14 }, { x: 290, y: 170, w: 60, h: 14 }] },
  { bubbles: [[3, 100, 1], [3, 380, -1], [1, 240, 1], [1, 260, -1]] },
  { bubbles: [[3, 70, 1], [3, 190, 1], [3, 300, -1], [3, 410, -1]], blocks: [{ x: 210, y: 110, w: 60, h: 60 }] },
  { bubbles: [[3, 60, 1], [3, 180, -1], [3, 300, 1], [3, 420, -1], [2, 240, 1]], blocks: [{ x: 40, y: 150, w: 70, h: 12 }, { x: 370, y: 150, w: 70, h: 12 }] },
];

interface Tuning {
  lives: number;
  speed: number;
  drop: number;
}

export const TUNING: Record<DifficultySetting, Tuning> = {
  easy: { lives: 5, speed: 0.85, drop: 0.16 },
  normal: { lives: 4, speed: 1, drop: 0.12 },
  hard: { lives: 3, speed: 1.15, drop: 0.09 },
};

export interface State extends BaseState {
  difficulty: DifficultySetting;
  random: () => number;
  level: number;
  px: number;
  facing: number;
  bubbles: Bubble[];
  blocks: Block[];
  ropes: Rope[];
  powers: Power[];
  lives: number;
  timeLeft: number;
  double: number;
  sticky: number;
  freeze: number;
  shield: boolean;
  invuln: number;
  /** Pause after losing a life or clearing a level. */
  wait: number;
  waitKind: 'start' | 'died' | 'clear' | null;
  cleared: number;
  popped: number;
  won: boolean;
  banner: string;
  sparks: Spark[];
  /** Tests and demos: plays by itself. */
  autoPlay?: boolean;
}

const tune = (s: Pick<State, 'difficulty'>) => TUNING[s.difficulty];
export const bounceSpeed = (size: number, k: number) => Math.sqrt(2 * GRAVITY * k * k * BOUNCE[size]);

function loadLevel(s: State) {
  const def = LEVELS[s.level];
  const k = tune(s).speed;
  s.bubbles = def.bubbles.map(([size, x, dir]) => ({ x, y: 90 + (3 - size) * 10, vx: dir * 75 * k, vy: 0, size }));
  s.blocks = def.blocks ? def.blocks.map((b) => ({ ...b })) : [];
  s.ropes = [];
  s.powers = [];
  s.px = W / 2;
  s.timeLeft = 60 + s.level * 8;
  s.freeze = 0;
  s.sticky = 0;
  s.double = 0;
  s.invuln = 0;
  s.wait = 1.4;
  s.waitKind = 'start';
  s.banner = `Level ${s.level + 1}`;
}

export function create(difficulty: DifficultySetting, random: () => number): State {
  const s: State = {
    ...baseState(),
    difficulty,
    random,
    level: 0,
    px: W / 2,
    facing: 1,
    bubbles: [],
    blocks: [],
    ropes: [],
    powers: [],
    lives: TUNING[difficulty].lives,
    timeLeft: 60,
    double: 0,
    sticky: 0,
    freeze: 0,
    shield: false,
    invuln: 0,
    wait: 0,
    waitKind: null,
    cleared: 0,
    popped: 0,
    won: false,
    banner: '',
    sparks: [],
  };
  loadLevel(s);
  return s;
}

export function playerBox(s: State) {
  return { x: s.px - PLAYER_W / 2 + 3, y: FLOOR - PLAYER_H + 4, w: PLAYER_W - 6, h: PLAYER_H - 4 };
}

function fire(s: State) {
  const max = s.double > 0 ? 2 : 1;
  if (s.ropes.length >= max) return;
  s.ropes.push({ x: s.px, tip: FLOOR - PLAYER_H, stuck: 0 });
  s.events.push('shoot');
}

/** Splits a bubble the rope touched: two smaller ones, or a pop for the smallest. */
export function split(s: State, b: Bubble) {
  s.bubbles.splice(s.bubbles.indexOf(b), 1);
  s.score += POINTS[b.size];
  s.popped++;
  burst(s.sparks, b.x, b.y, ['#fde047', '#4ade80', '#38bdf8', '#f472b6'][b.size], 8 + b.size * 3, 110, s.random);
  s.events.push(b.size === 0 ? 'pop' : 'hit');
  if (b.size > 0) {
    const k = tune(s).speed;
    const vy = -Math.min(bounceSpeed(b.size - 1, k), 260);
    s.bubbles.push({ x: b.x - 4, y: b.y, vx: -75 * k, vy, size: b.size - 1 });
    s.bubbles.push({ x: b.x + 4, y: b.y, vx: 75 * k, vy, size: b.size - 1 });
  }
  if (s.random() < tune(s).drop) {
    const kinds: PowerKind[] = ['double', 'sticky', 'freeze', 'shield', 'time'];
    s.powers.push({ kind: kinds[Math.floor(s.random() * kinds.length)], x: b.x, y: b.y, vy: 0, life: 6 });
  }
}

function moveBubble(s: State, b: Bubble, dt: number) {
  const r = RADII[b.size];
  const k = tune(s).speed;
  b.vy += GRAVITY * k * k * dt;
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  if (b.x < r) {
    b.x = r;
    b.vx = Math.abs(b.vx);
  } else if (b.x > W - r) {
    b.x = W - r;
    b.vx = -Math.abs(b.vx);
  }
  if (b.y > FLOOR - r) {
    b.y = FLOOR - r;
    b.vy = -bounceSpeed(b.size, k);
  }
  if (b.y < r) {
    b.y = r;
    b.vy = Math.abs(b.vy);
  }
  for (const bl of s.blocks) {
    const nx = clamp(b.x, bl.x, bl.x + bl.w);
    const ny = clamp(b.y, bl.y, bl.y + bl.h);
    const dx = b.x - nx;
    const dy = b.y - ny;
    if (dx * dx + dy * dy > r * r) continue;
    if (Math.abs(dx) > Math.abs(dy)) {
      b.vx = Math.sign(dx || -b.vx) * Math.abs(b.vx);
      b.x = nx + Math.sign(dx || -b.vx) * r;
    } else if (dy < 0 || (dy === 0 && b.vy > 0)) {
      b.y = bl.y - r;
      b.vy = -bounceSpeed(b.size, k);
    } else {
      b.y = bl.y + bl.h + r;
      b.vy = Math.abs(b.vy);
    }
  }
}

function loseLife(s: State, reason: string) {
  s.lives--;
  s.events.push('explosion');
  burst(s.sparks, s.px, FLOOR - 15, '#f87171', 20, 150, s.random);
  if (s.lives <= 0) {
    s.over = true;
    s.banner = reason;
    s.events.push('gameOver');
    return;
  }
  s.wait = 1.6;
  s.waitKind = 'died';
  s.banner = reason;
}

/** Autopilot: stand under the nearest bubble while it is high, dodge when one comes low. */
function autoInput(s: State): { move: number; fire: boolean } {
  if (!s.bubbles.length) return { move: 0, fire: false };
  let threat: Bubble | null = null;
  for (const b of s.bubbles) {
    const near = Math.abs(b.x - s.px) < RADII[b.size] + 40 && b.y > FLOOR - 110 - RADII[b.size];
    if (near && (!threat || b.y > threat.y)) threat = b;
  }
  if (threat && s.invuln <= 0 && !s.shield) {
    const away = threat.x > s.px ? -1 : 1;
    const room = away < 0 ? s.px > 30 : s.px < W - 30;
    return { move: room ? away : -away, fire: s.ropes.length === 0 };
  }
  const target = s.bubbles.reduce((a, b) => (Math.abs(b.x - s.px) < Math.abs(a.x - s.px) ? b : a));
  const lead = target.x + target.vx * 0.25;
  const move = Math.abs(lead - s.px) > 6 ? Math.sign(lead - s.px) : 0;
  return { move, fire: Math.abs(lead - s.px) < RADII[target.size] + 6 };
}

export function update(s: State, dt: number, input: Input) {
  updateSparks(s.sparks, dt, 200);
  if (s.wait > 0) {
    s.wait -= dt;
    if (s.wait <= 0) {
      if (s.waitKind === 'died') loadLevel(s);
      else if (s.waitKind === 'clear') {
        s.level++;
        loadLevel(s);
      } else s.banner = '';
      if (s.waitKind === 'start') s.waitKind = null;
    }
    return;
  }
  if (s.invuln > 0) s.invuln -= dt;
  if (s.double > 0) s.double -= dt;
  if (s.sticky > 0) s.sticky -= dt;
  s.timeLeft -= dt;
  if (s.timeLeft <= 0) {
    s.timeLeft = 0;
    loseLife(s, 'Out of time!');
    return;
  }

  // Player.
  let move = 0;
  let shoot = false;
  if (s.autoPlay) {
    const a = autoInput(s);
    move = a.move;
    shoot = a.fire;
  } else {
    if (input.held.has('left')) move -= 1;
    if (input.held.has('right')) move += 1;
    shoot = input.pressed.has('action') || input.pressed.has('up');
  }
  if (move) s.facing = move;
  s.px = clamp(s.px + move * PLAYER_SPEED * dt, PLAYER_W / 2, W - PLAYER_W / 2);
  if (shoot) fire(s);

  // Ropes climb until they reach the ceiling or a block.
  for (let i = s.ropes.length - 1; i >= 0; i--) {
    const r = s.ropes[i];
    if (r.stuck > 0) {
      r.stuck -= dt;
      if (r.stuck <= 0) s.ropes.splice(i, 1);
      continue;
    }
    r.tip -= ROPE_SPEED * dt;
    let top = 0;
    for (const bl of s.blocks) if (r.x >= bl.x && r.x <= bl.x + bl.w && bl.y + bl.h <= FLOOR && bl.y + bl.h > top && bl.y + bl.h < FLOOR - PLAYER_H) top = Math.max(top, bl.y + bl.h);
    if (r.tip <= top) {
      r.tip = top;
      if (s.sticky > 0) r.stuck = 2.5;
      else s.ropes.splice(i, 1);
    }
  }

  // Bubbles.
  if (s.freeze > 0) s.freeze -= dt;
  else for (const b of s.bubbles) moveBubble(s, b, dt);

  // Rope hits.
  for (let i = s.ropes.length - 1; i >= 0; i--) {
    const r = s.ropes[i];
    const hit = s.bubbles.find((b) => Math.abs(b.x - r.x) < RADII[b.size] && b.y + RADII[b.size] > r.tip);
    if (hit) {
      s.ropes.splice(i, 1);
      split(s, hit);
    }
  }

  // Power-ups fall to the floor and wait a moment.
  for (let i = s.powers.length - 1; i >= 0; i--) {
    const p = s.powers[i];
    p.vy += 300 * dt;
    p.y = Math.min(FLOOR - 9, p.y + p.vy * dt);
    if (p.y >= FLOOR - 9) p.life -= dt;
    if (p.life <= 0) {
      s.powers.splice(i, 1);
      continue;
    }
    if (Math.abs(p.x - s.px) < 18 && p.y > FLOOR - PLAYER_H - 10) {
      s.powers.splice(i, 1);
      s.events.push('powerup');
      if (p.kind === 'double') s.double = 12;
      else if (p.kind === 'sticky') s.sticky = 12;
      else if (p.kind === 'freeze') s.freeze = 4;
      else if (p.kind === 'shield') s.shield = true;
      else s.timeLeft += 15;
      s.score += 50;
    }
  }

  // Getting hit.
  const box = playerBox(s);
  if (s.invuln <= 0) {
    for (const b of s.bubbles) {
      const r = RADII[b.size] - 2;
      const nx = clamp(b.x, box.x, box.x + box.w);
      const ny = clamp(b.y, box.y, box.y + box.h);
      if ((b.x - nx) ** 2 + (b.y - ny) ** 2 > r * r) continue;
      if (s.shield) {
        s.shield = false;
        s.invuln = 1.5;
        s.events.push('hit');
      } else loseLife(s, 'Popped!');
      return;
    }
  }

  if (!s.bubbles.length) {
    const bonus = Math.round(s.timeLeft) * 10;
    s.score += bonus;
    s.cleared++;
    s.events.push('levelComplete');
    if (s.level >= LEVELS.length - 1) {
      s.won = true;
      s.over = true;
      s.banner = 'All levels cleared!';
      return;
    }
    s.wait = 1.8;
    s.waitKind = 'clear';
    s.banner = `Level clear! Time bonus +${bonus}`;
  }
}
