/**
 * Dice Domains: a territory war of dice on a hex map, in the style of the
 * classic dice-conquest web games. Every territory holds 1–8 dice. Attack a
 * neighbour by rolling your dice against theirs; the higher total wins. At the
 * end of a turn you get one new die for each territory in your largest
 * connected group.
 */
export type Level = 'easy' | 'normal' | 'hard';
export const MAX_DICE = 8;
export const MAX_STOCK = 64;

export interface Territory {
  id: number;
  cells: number[];
  /** Cell where the dice count is shown. */
  center: number;
  adj: number[];
}
export interface MapData {
  cols: number;
  rows: number;
  /** Territory id for each cell, or -1 for water. */
  cell: number[];
  territories: Territory[];
}
export interface DDState {
  owner: number[];
  dice: number[];
  stock: number[];
  players: number;
  turn: number;
}

export const SETUP: Record<Level, { players: number; territories: number; cols: number; rows: number }> = {
  easy: { players: 4, territories: 18, cols: 13, rows: 11 },
  normal: { players: 5, territories: 24, cols: 15, rows: 13 },
  hard: { players: 6, territories: 30, cols: 17, rows: 14 },
};

/** Neighbour offsets per hex edge (E, SE, SW, W, NW, NE) for even and odd rows (odd-r layout). */
const EDGE_DIRS = [
  [
    [1, 0],
    [0, 1],
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [0, -1],
  ],
  [
    [1, 0],
    [1, 1],
    [0, 1],
    [-1, 0],
    [0, -1],
    [1, -1],
  ],
];

/** The cell across edge `e` of cell `i`, or -1 off the map. */
export function across(cols: number, rows: number, i: number, e: number): number {
  const c = i % cols;
  const r = Math.floor(i / cols);
  const [dx, dy] = EDGE_DIRS[r & 1][e];
  const x = c + dx;
  const y = r + dy;
  return x < 0 || y < 0 || x >= cols || y >= rows ? -1 : y * cols + x;
}

export function hexCenter(cols: number, i: number, size: number) {
  const c = i % cols;
  const r = Math.floor(i / cols);
  return { x: size * Math.sqrt(3) * (c + 0.5 * (r & 1) + 0.5), y: size * (1 + 1.5 * r) };
}

export function generateMap(level: Level, rand: () => number): MapData {
  const { territories: count, cols, rows } = SETUP[level];
  const n = cols * rows;
  // An oval island, so the map is connected and looks like land.
  const land = Array.from({ length: n }, (_, i) => {
    const p = hexCenter(cols, i, 1);
    const w = Math.sqrt(3) * (cols + 0.5);
    const h = 1.5 * rows + 0.5;
    const dx = (p.x - w / 2) / (w / 2);
    const dy = (p.y - h / 2) / (h / 2);
    return dx * dx + dy * dy <= 1.08 + (rand() - 0.5) * 0.12;
  });
  // Keep only the largest connected piece of land.
  const seen = new Array(n).fill(-1);
  let best: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!land[i] || seen[i] >= 0) continue;
    const comp = [i];
    seen[i] = i;
    for (let k = 0; k < comp.length; k++)
      for (let e = 0; e < 6; e++) {
        const j = across(cols, rows, comp[k], e);
        if (j >= 0 && land[j] && seen[j] < 0) {
          seen[j] = i;
          comp.push(j);
        }
      }
    if (comp.length > best.length) best = comp;
  }
  const isLand = new Array(n).fill(false);
  best.forEach((i) => (isLand[i] = true));

  // Spread-out seeds, then grow the smallest territory one cell at a time.
  const cell = new Array<number>(n).fill(-1);
  const seeds: number[] = [];
  const dist = (a: number, b: number) => {
    const p = hexCenter(cols, a, 1);
    const q = hexCenter(cols, b, 1);
    return Math.hypot(p.x - q.x, p.y - q.y);
  };
  for (let tries = 0; seeds.length < count && tries < 5000; tries++) {
    const c = best[Math.floor(rand() * best.length)];
    const minGap = tries < 3000 ? 2.6 : 1.5;
    if (seeds.every((s) => dist(s, c) >= minGap)) seeds.push(c);
  }
  const groups = seeds.map((s, t) => {
    cell[s] = t;
    return [s];
  });
  for (;;) {
    const order = groups.map((_, t) => t).sort((a, b) => groups[a].length - groups[b].length || rand() - 0.5);
    let grew = false;
    for (const t of order) {
      const frontier: number[] = [];
      for (const c of groups[t])
        for (let e = 0; e < 6; e++) {
          const j = across(cols, rows, c, e);
          if (j >= 0 && isLand[j] && cell[j] < 0) frontier.push(j);
        }
      if (!frontier.length) continue;
      const pick = frontier[Math.floor(rand() * frontier.length)];
      cell[pick] = t;
      groups[t].push(pick);
      grew = true;
      break;
    }
    if (!grew) break;
  }

  const territories: Territory[] = groups.map((cells, id) => {
    const pts = cells.map((c) => hexCenter(cols, c, 1));
    const mx = pts.reduce((s, p) => s + p.x, 0) / pts.length;
    const my = pts.reduce((s, p) => s + p.y, 0) / pts.length;
    let center = cells[0];
    let bestD = Infinity;
    cells.forEach((c, k) => {
      const d = Math.hypot(pts[k].x - mx, pts[k].y - my);
      if (d < bestD) {
        bestD = d;
        center = c;
      }
    });
    const adj = new Set<number>();
    for (const c of cells)
      for (let e = 0; e < 6; e++) {
        const j = across(cols, rows, c, e);
        if (j >= 0 && cell[j] >= 0 && cell[j] !== id) adj.add(cell[j]);
      }
    return { id, cells, center, adj: [...adj].sort((a, b) => a - b) };
  });
  return { cols, rows, cell, territories };
}

export function newGame(map: MapData, players: number, rand: () => number): DDState {
  const t = map.territories.length;
  const ids = map.territories.map((x) => x.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  const owner = new Array<number>(t).fill(0);
  ids.forEach((id, k) => (owner[id] = k % players));
  const dice = new Array<number>(t).fill(1);
  const perPlayer = Math.ceil(t / players) * 3;
  for (let p = 0; p < players; p++) {
    const mine = owner.map((o, i) => (o === p ? i : -1)).filter((i) => i >= 0);
    let extra = perPlayer - mine.length;
    while (extra > 0) {
      const room = mine.filter((i) => dice[i] < MAX_DICE);
      if (!room.length) break;
      dice[room[Math.floor(rand() * room.length)]]++;
      extra--;
    }
  }
  return { owner, dice, stock: new Array(players).fill(0), players, turn: 0 };
}

/** Probability that `a` dice roll a strictly higher total than `b` dice. */
const SUMS: number[][] = (() => {
  const out: number[][] = [[1]];
  for (let k = 1; k <= MAX_DICE; k++) {
    const prev = out[k - 1];
    const next = new Array(6 * k + 1).fill(0);
    prev.forEach((p, s) => {
      for (let f = 1; f <= 6; f++) next[s + f] += p / 6;
    });
    out.push(next);
  }
  return out;
})();
export const WIN_P: number[][] = SUMS.map((da, a) =>
  SUMS.map((db, b) => {
    if (!a || !b) return 0;
    let p = 0;
    let below = 0;
    // `below` accumulates P(defender total < s).
    for (let s = 0; s < da.length; s++) {
      p += da[s] * below;
      below += db[s] ?? 0;
    }
    return p;
  }),
);

export const alive = (s: DDState, p: number) => s.owner.includes(p);
export const winnerOf = (s: DDState): number | null => (s.owner.every((o) => o === s.owner[0]) ? s.owner[0] : null);

export function canAttack(map: MapData, s: DDState, from: number, to: number): boolean {
  return s.owner[from] === s.turn && s.dice[from] > 1 && s.owner[to] !== s.turn && map.territories[from].adj.includes(to);
}

export interface Battle {
  from: number;
  to: number;
  attacker: number;
  defender: number;
  rollA: number[];
  rollB: number[];
  won: boolean;
}

export function attack(map: MapData, s: DDState, from: number, to: number, rand: () => number): { state: DDState; battle: Battle } {
  if (!canAttack(map, s, from, to)) throw new Error('illegal attack');
  const roll = (k: number) => Array.from({ length: k }, () => 1 + Math.floor(rand() * 6));
  const rollA = roll(s.dice[from]);
  const rollB = roll(s.dice[to]);
  const sum = (r: number[]) => r.reduce((a, b) => a + b, 0);
  const won = sum(rollA) > sum(rollB);
  const owner = s.owner.slice();
  const dice = s.dice.slice();
  const defender = owner[to];
  if (won) {
    owner[to] = s.turn;
    dice[to] = dice[from] - 1;
  }
  dice[from] = 1;
  return { state: { ...s, owner, dice }, battle: { from, to, attacker: s.turn, defender, rollA, rollB, won } };
}

/** Size of a player's largest group of connected territories. */
export function largestGroup(map: MapData, s: DDState, p: number): number {
  const seen = new Set<number>();
  let best = 0;
  for (let i = 0; i < s.owner.length; i++) {
    if (s.owner[i] !== p || seen.has(i)) continue;
    const q = [i];
    seen.add(i);
    for (let k = 0; k < q.length; k++)
      for (const j of map.territories[q[k]].adj)
        if (s.owner[j] === p && !seen.has(j)) {
          seen.add(j);
          q.push(j);
        }
    best = Math.max(best, q.length);
  }
  return best;
}

/** Ends the turn: hands out new dice, then passes to the next player still alive. */
export function endTurn(map: MapData, s: DDState, rand: () => number): { state: DDState; added: number } {
  const p = s.turn;
  const dice = s.dice.slice();
  const stock = s.stock.slice();
  let pool = largestGroup(map, s, p) + stock[p];
  let added = 0;
  while (pool > 0) {
    const room = s.owner.map((o, i) => (o === p && dice[i] < MAX_DICE ? i : -1)).filter((i) => i >= 0);
    if (!room.length) break;
    dice[room[Math.floor(rand() * room.length)]]++;
    pool--;
    added++;
  }
  stock[p] = Math.min(MAX_STOCK, pool);
  let turn = p;
  for (let k = 0; k < s.players; k++) {
    turn = (turn + 1) % s.players;
    if (s.owner.includes(turn)) break;
  }
  return { state: { ...s, dice, stock, turn }, added };
}

/** The computer's next attack for the player to move, or null to end the turn. */
export function chooseAttack(map: MapData, s: DDState, level: Level, rand: () => number): [number, number] | null {
  const p = s.turn;
  const counts = new Array(s.players).fill(0);
  s.owner.forEach((o) => counts[o]++);
  const leader = counts.indexOf(Math.max(...counts));
  const group = largestGroup(map, s, p);
  let best: [number, number] | null = null;
  let bestScore = -Infinity;
  for (let from = 0; from < s.owner.length; from++) {
    if (s.owner[from] !== p || s.dice[from] < 2) continue;
    for (const to of map.territories[from].adj) {
      if (s.owner[to] === p) continue;
      const a = s.dice[from];
      const b = s.dice[to];
      const prob = WIN_P[a][b];
      let score: number;
      if (level === 'easy') {
        if (a <= b) continue;
        score = prob + rand() * 0.6;
      } else if (level === 'normal') {
        if (prob < 0.58 && !(a === MAX_DICE && b === MAX_DICE)) continue;
        score = prob + rand() * 0.1;
      } else {
        if (prob < 0.5 && !(a === MAX_DICE && b === MAX_DICE)) continue;
        const owner = s.owner.slice();
        owner[to] = p;
        const gain = largestGroup(map, { ...s, owner }, p) - group;
        score = prob + 0.12 * gain + (s.owner[to] === leader && leader !== p ? 0.15 : 0) - (b >= a - 1 ? 0.05 : 0);
      }
      if (score > bestScore) {
        bestScore = score;
        best = [from, to];
      }
    }
  }
  // Easy players stop early now and then.
  if (best && level === 'easy' && rand() < 0.25) return null;
  return best;
}

/** Corner `k` of a pointy-top hex, for drawing. */
export function corner(cx: number, cy: number, size: number, k: number) {
  const a = (Math.PI / 180) * (60 * k - 30);
  return { x: cx + size * Math.cos(a), y: cy + size * Math.sin(a) };
}
