import type { DifficultySetting } from '@/types';

/**
 * Land Baron: a property dice game in the tradition of the early
 * 1900s "landlord" board games. Players race round a 24-square board,
 * buy streets, collect rent, build houses on full colour sets and try
 * to be the richest (or the last one solvent).
 */

export type SquareKind = 'start' | 'street' | 'transport' | 'fortune' | 'toll' | 'rest' | 'fair' | 'jam';

export interface Square {
  kind: SquareKind;
  name: string;
  short: string;
  price?: number;
  /** Colour set index for streets. */
  set?: number;
  icon: string;
}

export const SET_COLORS = ['#8b5a2b', '#14b8a6', '#ec4899', '#f97316', '#ef4444', '#eab308', '#1e3a8a'];
export const SET_NAMES = ['Brown', 'Teal', 'Pink', 'Orange', 'Red', 'Gold', 'Navy'];

const street = (name: string, short: string, price: number, set: number): Square => ({ kind: 'street', name, short, price, set, icon: '🏠' });

export const BOARD: Square[] = [
  { kind: 'start', name: 'Start', short: 'Start', icon: '🏁' },
  street('Mill Lane', 'Mill', 60, 0),
  { kind: 'fortune', name: 'Fortune', short: 'Fortune', icon: '🎴' },
  street('Willow Row', 'Willow', 60, 0),
  { kind: 'toll', name: 'Toll Road', short: 'Toll', icon: '🚧' },
  { kind: 'transport', name: 'Harbour Ferry', short: 'Ferry', price: 150, icon: '⛴️' },
  { kind: 'rest', name: 'Rest Stop', short: 'Rest', icon: '☕' },
  street('Orchard Way', 'Orchard', 100, 1),
  { kind: 'fortune', name: 'Fortune', short: 'Fortune', icon: '🎴' },
  street('Meadow Street', 'Meadow', 120, 1),
  street('Lantern Square', 'Lantern', 140, 2),
  street('Kite Hill', 'Kite Hill', 160, 2),
  { kind: 'fair', name: 'Village Fair', short: 'Fair', icon: '🎡' },
  street('Bakers Row', 'Bakers', 180, 3),
  street('Clocktower Road', 'Clock', 200, 3),
  { kind: 'transport', name: 'Mountain Railway', short: 'Railway', price: 150, icon: '🚂' },
  street('Harbour Front', 'Harbour', 220, 4),
  street('Lighthouse Walk', 'Lighthouse', 240, 4),
  { kind: 'jam', name: 'Traffic Jam', short: 'Jam', icon: '🚦' },
  street('Palace Gardens', 'Palace', 280, 5),
  street('Royal Crescent', 'Royal', 300, 5),
  { kind: 'fortune', name: 'Fortune', short: 'Fortune', icon: '🎴' },
  street('Summit Avenue', 'Summit', 350, 6),
  street('Starlight Boulevard', 'Starlight', 400, 6),
];

export const START_CASH = 1500;
export const PASS_START = 200;
export const TOLL = 100;
export const FAIR = 100;
export const MAX_HOUSES = 3;
export const MAX_ROUNDS = 20;
const HOUSE_MULT = [1, 4, 10, 22];
const TRANSPORT_RENT = [0, 25, 60];

export const FORTUNE = [
  'Bake sale! Collect 50.',
  'A broken window. Pay 40.',
  'Advance to Start and collect 200.',
  'Take the nearest transport.',
  'Repairs: pay 25 for each house you own.',
  'It is your birthday: collect 20 from every player.',
  'Go back 3 squares.',
  'Stuck in traffic: miss your next turn.',
  'You won the kite contest! Collect 100.',
  'School fees. Pay 80.',
  'Advance to Kite Hill.',
  'Tax refund. Collect 150.',
];

export type BotLevel = 'easy' | 'normal' | 'hard';
export const SETTINGS: Record<DifficultySetting, { bots: number; level: BotLevel }> = {
  easy: { bots: 2, level: 'easy' },
  normal: { bots: 3, level: 'normal' },
  hard: { bots: 3, level: 'hard' },
};

export interface Player {
  name: string;
  cash: number;
  pos: number;
  out: boolean;
  skip: boolean;
  bot: boolean;
}

export type Phase = 'roll' | 'buy' | 'build' | 'over';

export interface LBState {
  players: Player[];
  owner: (number | null)[];
  houses: number[];
  turn: number;
  round: number;
  deck: number[];
  dice: [number, number];
  phase: Phase;
  winner: number | null;
  log: string[];
}

export function newGame(names: string[], bots: boolean[], random: () => number): LBState {
  const deck = FORTUNE.map((_, i) => i);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return {
    players: names.map((name, i) => ({ name, cash: START_CASH, pos: 0, out: false, skip: false, bot: bots[i] })),
    owner: BOARD.map(() => null),
    houses: BOARD.map(() => 0),
    turn: 0,
    round: 1,
    deck,
    dice: [1, 1],
    phase: 'roll',
    winner: null,
    log: [],
  };
}

const clone = (s: LBState): LBState => ({
  ...s,
  players: s.players.map((p) => ({ ...p })),
  owner: s.owner.slice(),
  houses: s.houses.slice(),
  deck: s.deck.slice(),
  log: s.log.slice(),
});

function say(s: LBState, msg: string): void {
  s.log.push(msg);
  if (s.log.length > 40) s.log.shift();
}

export const setSquares = (set: number) => BOARD.flatMap((sq, i) => (sq.set === set ? [i] : []));
export const houseCost = (sq: number) => Math.round((BOARD[sq].price ?? 0) / 20) * 10;

export function ownsSet(s: LBState, player: number, set: number): boolean {
  return setSquares(set).every((i) => s.owner[i] === player);
}

/** Rent due on landing at `sq` (0 for unowned squares). */
export function rentFor(s: LBState, sq: number): number {
  const owner = s.owner[sq];
  const b = BOARD[sq];
  if (owner === null) return 0;
  if (b.kind === 'transport') {
    const count = BOARD.filter((x, i) => x.kind === 'transport' && s.owner[i] === owner).length;
    return TRANSPORT_RENT[count];
  }
  const base = Math.round((b.price ?? 0) / 10);
  const h = s.houses[sq];
  if (h > 0) return base * HOUSE_MULT[h];
  return ownsSet(s, owner, b.set!) ? base * 2 : base;
}

export function netWorth(s: LBState, p: number): number {
  if (s.players[p].out) return 0;
  let total = s.players[p].cash;
  s.owner.forEach((o, i) => {
    if (o === p) total += (BOARD[i].price ?? 0) + s.houses[i] * houseCost(i);
  });
  return total;
}

/**
 * Takes money from a player, selling houses and then streets back to the
 * bank at half price if needed. Returns false (and puts the player out)
 * when even that is not enough; their remaining cash goes to the creditor
 * and their property returns to the bank.
 */
function charge(s: LBState, from: number, to: number | null, amount: number): boolean {
  const p = s.players[from];
  while (p.cash < amount) {
    // Sell the most expensive house first, then the cheapest property.
    const withHouse = s.houses.map((h, i) => (h > 0 && s.owner[i] === from ? i : -1)).filter((i) => i >= 0);
    if (withHouse.length) {
      const sq = withHouse.sort((a, b) => houseCost(b) - houseCost(a))[0];
      s.houses[sq]--;
      p.cash += houseCost(sq) / 2;
      continue;
    }
    const owned = s.owner.map((o, i) => (o === from ? i : -1)).filter((i) => i >= 0);
    if (!owned.length) break;
    const sq = owned.sort((a, b) => (BOARD[a].price ?? 0) - (BOARD[b].price ?? 0))[0];
    s.owner[sq] = null;
    p.cash += (BOARD[sq].price ?? 0) / 2;
    say(s, `${p.name} sold ${BOARD[sq].name} to the bank.`);
  }
  if (p.cash >= amount) {
    p.cash -= amount;
    if (to !== null) s.players[to].cash += amount;
    return true;
  }
  if (to !== null) s.players[to].cash += p.cash;
  p.cash = 0;
  p.out = true;
  s.owner = s.owner.map((o) => (o === from ? null : o));
  s.houses = s.houses.map((h, i) => (s.owner[i] === null ? 0 : h));
  say(s, `${p.name} is bankrupt!`);
  checkEnd(s);
  return false;
}

function checkEnd(s: LBState): void {
  const alive = s.players.flatMap((p, i) => (p.out ? [] : [i]));
  const humanOut = s.players.some((p) => !p.bot && p.out);
  if (alive.length <= 1 || humanOut) {
    s.phase = 'over';
    s.winner = alive.length === 1 ? alive[0] : richest(s);
  }
}

function richest(s: LBState): number {
  let best = -1;
  let bestWorth = -1;
  s.players.forEach((p, i) => {
    const w = netWorth(s, i);
    if (!p.out && w > bestWorth) {
      best = i;
      bestWorth = w;
    }
  });
  return best;
}

function moveTo(s: LBState, p: number, target: number, passStart: boolean): void {
  const pl = s.players[p];
  if (passStart && target <= pl.pos) {
    pl.cash += PASS_START;
    say(s, `${pl.name} passed Start: +${PASS_START}.`);
  }
  pl.pos = target;
}

/** Resolves the square the current player landed on and sets the next phase. */
function land(s: LBState, depth = 0): void {
  const p = s.turn;
  const pl = s.players[p];
  const sq = BOARD[pl.pos];
  s.phase = 'build';
  switch (sq.kind) {
    case 'street':
    case 'transport': {
      const owner = s.owner[pl.pos];
      if (owner === null) {
        if (pl.cash >= sq.price!) s.phase = 'buy';
        else say(s, `${pl.name} cannot afford ${sq.name}.`);
      } else if (owner !== p) {
        const rent = rentFor(s, pl.pos);
        if (charge(s, p, owner, rent)) say(s, `${pl.name} paid ${rent} rent to ${s.players[owner].name}.`);
      }
      break;
    }
    case 'toll':
      if (charge(s, p, null, TOLL)) say(s, `${pl.name} paid the ${TOLL} toll.`);
      break;
    case 'fair':
      pl.cash += FAIR;
      say(s, `${pl.name} won ${FAIR} at the Village Fair.`);
      break;
    case 'jam':
      pl.skip = true;
      say(s, `${pl.name} is stuck in a traffic jam and misses the next turn.`);
      break;
    case 'fortune':
      if (depth < 2) fortune(s, depth);
      break;
    default:
      break;
  }
}

function fortune(s: LBState, depth: number): void {
  const p = s.turn;
  const pl = s.players[p];
  const card = s.deck.shift()!;
  s.deck.push(card);
  say(s, `${pl.name} drew Fortune: ${FORTUNE[card]}`);
  switch (card) {
    case 0:
      pl.cash += 50;
      break;
    case 1:
      charge(s, p, null, 40);
      break;
    case 2:
      moveTo(s, p, 0, true);
      break;
    case 3: {
      const next = [5, 15].find((t) => t > pl.pos) ?? 5;
      moveTo(s, p, next, true);
      land(s, depth + 1);
      return;
    }
    case 4: {
      const houses = s.houses.reduce((a, h, i) => a + (s.owner[i] === p ? h : 0), 0);
      if (houses) charge(s, p, null, houses * 25);
      break;
    }
    case 5:
      s.players.forEach((o, i) => {
        if (i !== p && !o.out && s.phase !== 'over') charge(s, i, p, 20);
      });
      break;
    case 6:
      pl.pos = (pl.pos + BOARD.length - 3) % BOARD.length;
      land(s, depth + 1);
      return;
    case 7:
      pl.skip = true;
      break;
    case 8:
      pl.cash += 100;
      break;
    case 9:
      charge(s, p, null, 80);
      break;
    case 10:
      moveTo(s, p, 11, true);
      land(s, depth + 1);
      return;
    case 11:
      pl.cash += 150;
      break;
  }
}

/** Rolls the dice for the current player, moves and resolves the landing square. */
export function roll(state: LBState, d1: number, d2: number): LBState {
  if (state.phase !== 'roll') return state;
  const s = clone(state);
  s.dice = [d1, d2];
  const p = s.players[s.turn];
  const target = (p.pos + d1 + d2) % BOARD.length;
  say(s, `${p.name} rolled ${d1} + ${d2} and moved to ${BOARD[target].name}.`);
  moveTo(s, s.turn, target, true);
  land(s);
  if (s.phase !== 'over' && s.players[s.turn].out) endTurnInPlace(s);
  return s;
}

export function buy(state: LBState): LBState {
  if (state.phase !== 'buy') return state;
  const s = clone(state);
  const p = s.players[s.turn];
  const price = BOARD[p.pos].price!;
  p.cash -= price;
  s.owner[p.pos] = s.turn;
  say(s, `${p.name} bought ${BOARD[p.pos].name} for ${price}.`);
  s.phase = 'build';
  return s;
}

export function skipBuy(state: LBState): LBState {
  if (state.phase !== 'buy') return state;
  return { ...state, phase: 'build' };
}

/** Streets where `player` may build a house now: full set, even building, cash. */
export function buildable(s: LBState, player: number): number[] {
  return BOARD.flatMap((sq, i) => {
    if (sq.kind !== 'street' || s.owner[i] !== player || s.houses[i] >= MAX_HOUSES) return [];
    if (!ownsSet(s, player, sq.set!)) return [];
    const lowest = Math.min(...setSquares(sq.set!).map((j) => s.houses[j]));
    if (s.houses[i] > lowest) return [];
    return s.players[player].cash >= houseCost(i) ? [i] : [];
  });
}

export function build(state: LBState, sq: number): LBState {
  if (state.phase !== 'build' || !buildable(state, state.turn).includes(sq)) return state;
  const s = clone(state);
  s.houses[sq]++;
  s.players[s.turn].cash -= houseCost(sq);
  say(s, `${s.players[s.turn].name} built a house on ${BOARD[sq].name}.`);
  return s;
}

function endTurnInPlace(s: LBState): void {
  for (let guard = 0; guard < s.players.length * 2; guard++) {
    const next = (s.turn + 1) % s.players.length;
    if (next <= s.turn) s.round++;
    s.turn = next;
    if (s.round > MAX_ROUNDS) {
      s.phase = 'over';
      s.winner = richest(s);
      say(s, `Time is up after ${MAX_ROUNDS} rounds.`);
      return;
    }
    const pl = s.players[next];
    if (pl.out) continue;
    if (pl.skip) {
      pl.skip = false;
      say(s, `${pl.name} misses this turn.`);
      continue;
    }
    s.phase = 'roll';
    return;
  }
}

export function endTurn(state: LBState): LBState {
  if (state.phase === 'over' || state.phase === 'roll') return state;
  const s = clone(state);
  endTurnInPlace(s);
  return s;
}

/* ------------------------------------------------------------ bots */

const RESERVE: Record<BotLevel, number> = { easy: 250, normal: 150, hard: 100 };

export function botWantsToBuy(s: LBState, level: BotLevel, random: () => number): boolean {
  const p = s.players[s.turn];
  const sq = BOARD[p.pos];
  const price = sq.price!;
  if (p.cash < price) return false;
  const after = p.cash - price;
  if (sq.kind === 'street' && level !== 'easy') {
    const others = setSquares(sq.set!).filter((i) => i !== p.pos);
    // Completing our set, or blocking someone else's, is worth more.
    if (others.every((i) => s.owner[i] === s.turn)) return after >= 0;
    if (level === 'hard' && others.some((i) => s.owner[i] !== null && s.owner[i] !== s.turn)) return after >= 60;
  }
  if (level === 'easy') return after >= RESERVE.easy && random() < 0.75;
  return after >= RESERVE[level];
}

/** The next house a computer builds, or null to stop. */
export function botBuildChoice(s: LBState, level: BotLevel): number | null {
  const options = buildable(s, s.turn);
  if (!options.length) return null;
  const reserve = level === 'easy' ? 500 : level === 'normal' ? 300 : 180;
  const best = options.sort((a, b) => rentFor({ ...s, houses: bump(s.houses, b) }, b) - rentFor({ ...s, houses: bump(s.houses, a) }, a))[0];
  return s.players[s.turn].cash - houseCost(best) >= reserve ? best : null;
}

const bump = (h: number[], i: number) => h.map((v, j) => (j === i ? v + 1 : v));

export function scoreFor(s: LBState, player: number): number {
  return Math.max(0, Math.round(netWorth(s, player)));
}
