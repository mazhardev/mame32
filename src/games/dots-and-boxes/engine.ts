import type { DifficultySetting } from '@/types';

/**
 * Dots and Boxes on a board of R × C boxes. Lines are numbered horizontals
 * first (row by row, R + 1 rows of C), then verticals (R rows of C + 1).
 * A line holds 0 while undrawn, else the player (1 or 2) who drew it.
 */
export type Player = 1 | 2;

export interface DBState {
  rows: number;
  cols: number;
  lines: number[];
  boxes: number[];
  turn: Player;
}

export const SIZES: Record<DifficultySetting, number> = { easy: 3, normal: 4, hard: 5 };

export const hCount = (s: Pick<DBState, 'rows' | 'cols'>) => (s.rows + 1) * s.cols;
export const lineCount = (s: Pick<DBState, 'rows' | 'cols'>) => hCount(s) + s.rows * (s.cols + 1);

export function initial(rows: number, cols = rows): DBState {
  const s = { rows, cols, lines: [] as number[], boxes: new Array(rows * cols).fill(0), turn: 1 as Player };
  s.lines = new Array(lineCount(s)).fill(0);
  return s;
}

export function isHorizontal(s: DBState, line: number) {
  return line < hCount(s);
}

/** Row and column of a line's starting dot. */
export function lineAt(s: DBState, line: number): { r: number; c: number; horizontal: boolean } {
  const h = hCount(s);
  if (line < h) return { r: Math.floor(line / s.cols), c: line % s.cols, horizontal: true };
  const k = line - h;
  return { r: Math.floor(k / (s.cols + 1)), c: k % (s.cols + 1), horizontal: false };
}

export function boxLines(s: DBState, box: number): [number, number, number, number] {
  const r = Math.floor(box / s.cols);
  const c = box % s.cols;
  const left = hCount(s) + r * (s.cols + 1) + c;
  return [r * s.cols + c, (r + 1) * s.cols + c, left, left + 1];
}

export function lineBoxes(s: DBState, line: number): number[] {
  const { r, c, horizontal } = lineAt(s, line);
  const out: number[] = [];
  if (horizontal) {
    if (r > 0) out.push((r - 1) * s.cols + c);
    if (r < s.rows) out.push(r * s.cols + c);
  } else {
    if (c > 0) out.push(r * s.cols + c - 1);
    if (c < s.cols) out.push(r * s.cols + c);
  }
  return out;
}

export const sides = (s: DBState, box: number) => boxLines(s, box).filter((l) => s.lines[l]).length;
export const open = (s: DBState) => s.lines.flatMap((v, i) => (v ? [] : [i]));
export const isOver = (s: DBState) => s.lines.every(Boolean);
export const score = (s: DBState, p: Player) => s.boxes.filter((b) => b === p).length;

/** Draws a line; completing a box scores it and keeps the turn. */
export function play(s: DBState, line: number): { state: DBState; completed: number[] } {
  if (s.lines[line]) return { state: s, completed: [] };
  const lines = s.lines.slice();
  const boxes = s.boxes.slice();
  lines[line] = s.turn;
  const next = { ...s, lines, boxes };
  const completed = lineBoxes(s, line).filter((b) => !boxes[b] && boxLines(s, b).every((l) => lines[l]));
  for (const b of completed) boxes[b] = s.turn;
  next.turn = completed.length ? s.turn : ((3 - s.turn) as Player);
  return { state: next, completed };
}

/** Lines that close a box right now. */
export function captures(s: DBState): number[] {
  return open(s).filter((l) => lineBoxes(s, l).some((b) => sides(s, b) === 3));
}

/** Lines that do not hand the opponent a box. */
export function safeLines(s: DBState): number[] {
  return open(s).filter((l) => lineBoxes(s, l).every((b) => sides(s, b) < 2));
}

/** Plays every capture available to the side to move; returns the boxes won. */
export function greedyTake(s0: DBState): { state: DBState; taken: number } {
  let s = s0;
  let taken = 0;
  for (;;) {
    const c = captures(s);
    if (!c.length || isOver(s)) return { state: s, taken };
    const r = play(s, c[0]);
    taken += r.completed.length;
    s = r.state;
  }
}

/** Boxes the opponent can grab after we draw `line` (they take everything greedily). */
export function giveaway(s: DBState, line: number): number {
  const r = play(s, line);
  if (r.completed.length) return 0;
  return greedyTake(r.state).taken;
}

/** Sizes of the chains and loops left once no safe line remains. */
export function components(s: DBState): { size: number; loop: boolean }[] {
  const seen = new Set<number>();
  const out: { size: number; loop: boolean }[] = [];
  for (let b = 0; b < s.boxes.length; b++) {
    if (s.boxes[b] || seen.has(b)) continue;
    const stack = [b];
    seen.add(b);
    let size = 0;
    let ends = 0;
    while (stack.length) {
      const x = stack.pop()!;
      size++;
      for (const l of boxLines(s, x)) {
        if (s.lines[l]) continue;
        const other = lineBoxes(s, l).find((o) => o !== x);
        if (other === undefined || s.boxes[other]) {
          ends++;
          continue;
        }
        if (!seen.has(other)) {
          seen.add(other);
          stack.push(other);
        }
      }
    }
    out.push({ size, loop: ends === 0 });
  }
  return out;
}

function pickRandom<T>(items: T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

/**
 * The computer's line. Easy grabs boxes and mostly avoids giving any away.
 * Normal never gives a box while a safe line exists and sacrifices the
 * smallest chain when it must. Hard also keeps control at the end by
 * declining the last two boxes of a chain when more long chains remain.
 */
export function chooseLine(s: DBState, difficulty: DifficultySetting, random: () => number = Math.random): number {
  const all = open(s);
  const caps = captures(s);
  const safe = safeLines(s);
  if (difficulty === 'easy') {
    if (caps.length && random() < 0.9) return pickRandom(caps, random);
    if (safe.length && random() < 0.75) return pickRandom(safe, random);
    return pickRandom(all, random);
  }
  if (caps.length) {
    if (difficulty === 'hard' && !safe.length) {
      const deal = doubleDeal(s);
      if (deal !== null) return deal;
    }
    return caps[0];
  }
  if (safe.length) return pickRandom(safe, random);
  // Endgame: hand over as few boxes as possible.
  let best = all[0];
  let bestGive = Infinity;
  for (const l of all) {
    let g = giveaway(s, l);
    // A line through the middle of a two-box chain stops the double-cross.
    if (difficulty === 'hard' && g === 2 && lineBoxes(s, l).length === 2) g -= 0.5;
    if (g < bestGive || (g === bestGive && random() < 0.3)) {
      bestGive = g;
      best = l;
    }
  }
  return best;
}

/**
 * When capturing a chain at the end, leaving its last two boxes to the
 * opponent keeps the right to take the next, longer chain. Returns the line
 * that does that (and gives the two boxes away), or null to keep capturing.
 */
export function doubleDeal(s: DBState): number | null {
  const caps = captures(s);
  if (!caps.length) return null;
  // How many boxes are left to take in this run of captures?
  const run = greedyTake(s);
  if (run.taken !== 2) return null;
  // Exactly two boxes left in this chain: are there long chains after it?
  const after = components(run.state);
  const long = after.filter((c) => !c.loop && c.size >= 3).reduce((n, c) => n + c.size, 0);
  const loops = after.filter((c) => c.loop).length;
  if (long < 4 + loops * 2) return null;
  // The two remaining boxes share a line; drawing the far end line instead
  // of the capture leaves a domino for the opponent.
  const capBox = caps.flatMap((l) => lineBoxes(s, l)).find((b) => sides(s, b) === 3);
  if (capBox === undefined) return null;
  const shared = boxLines(s, capBox).find((l) => !s.lines[l]);
  if (shared === undefined) return null;
  const partner = lineBoxes(s, shared).find((b) => b !== capBox);
  if (partner === undefined || sides(s, partner) !== 2) return null;
  const far = boxLines(s, partner).find((l) => !s.lines[l] && l !== shared);
  return far ?? null;
}

export function scoreFor(mine: number, theirs: number, total: number): number {
  return mine * 20 + Math.max(0, mine - theirs) * 10 + (mine > total / 2 ? 100 : 0);
}
