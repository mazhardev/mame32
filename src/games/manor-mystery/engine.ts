import type { DifficultySetting as Difficulty } from '@/types';
import { shuffleWith } from '@/utils/random';

/**
 * Manor Mystery: a deduction game in the classic "who, where and with what"
 * style. A jewel has been hidden somewhere in the manor; three secret
 * cards (one suspect, one room, one hiding place) describe how. Every
 * other card is dealt out, and players ask about combinations so others
 * have to show one matching card.
 *
 * Cards are numbers 0..20: 6 suspects, then 9 rooms, then 6 hiding places.
 */
export const SUSPECTS = ['Captain Reed', 'Lady Ashford', 'Doctor Vale', 'Chef Moreau', 'Miss Linden', 'Mr. Graves'];
export const ROOMS = ['Greenhouse', 'Observatory', 'Wine Cellar', 'Gallery', 'Music Room', 'Map Room', 'Attic', 'Boathouse', 'Clock Tower'];
export const ITEMS = ['Umbrella', 'Teapot', 'Hatbox', 'Birdcage', 'Violin Case', 'Picnic Basket'];
export const CARD_NAMES = [...SUSPECTS, ...ROOMS, ...ITEMS];
export const CARD_ICONS = ['⚓', '👒', '🩺', '🍳', '📚', '🎩', '🌿', '🔭', '🍷', '🖼️', '🎹', '🗺️', '🕯️', '⛵', '🕰️', '☂️', '🫖', '🎁', '🦜', '🎻', '🧺'];
export const CATEGORY_START = [0, 6, 15] as const;
export const CATEGORY_SIZE = [6, 9, 6] as const;
export const CARD_COUNT = 21;

export type Category = 0 | 1 | 2;
export type Triple = [number, number, number];

export function categoryOf(card: number): Category {
  return card < 6 ? 0 : card < 15 ? 1 : 2;
}

export function cardsIn(cat: Category): number[] {
  return Array.from({ length: CATEGORY_SIZE[cat] }, (_, i) => CATEGORY_START[cat] + i);
}

export type BotLevel = 'easy' | 'normal' | 'hard';

export const SETTINGS: Record<Difficulty, { bots: number; level: BotLevel }> = {
  easy: { bots: 2, level: 'easy' },
  normal: { bots: 3, level: 'normal' },
  hard: { bots: 3, level: 'hard' },
};

export interface Deal {
  solution: Triple;
  hands: number[][];
}

/** Picks the secret triple and deals the other 18 cards round-robin from player 0. */
export function deal(players: number, random: () => number): Deal {
  const pick = (cat: Category) => CATEGORY_START[cat] + Math.floor(random() * CATEGORY_SIZE[cat]);
  const solution: Triple = [pick(0), pick(1), pick(2)];
  const rest = shuffleWith(
    Array.from({ length: CARD_COUNT }, (_, c) => c).filter((c) => !solution.includes(c)),
    random,
  );
  const hands: number[][] = Array.from({ length: players }, () => []);
  rest.forEach((c, i) => hands[i % players].push(c));
  hands.forEach((h) => h.sort((a, b) => a - b));
  return { solution, hands };
}

/** The first player after `asker` who holds one of the asked cards, with their matching cards. */
export function findRefuter(hands: number[][], asker: number, ask: Triple): { player: number; matches: number[] } | null {
  for (let k = 1; k < hands.length; k++) {
    const p = (asker + k) % hands.length;
    const matches = hands[p].filter((c) => ask.includes(c));
    if (matches.length) return { player: p, matches };
  }
  return null;
}

/** Players asked in order who could not show a card before the refuter (or everyone). */
export function passersBefore(players: number, asker: number, refuter: number | null): number[] {
  const out: number[] = [];
  for (let k = 1; k < players; k++) {
    const p = (asker + k) % players;
    if (p === refuter) break;
    out.push(p);
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Deduction notes kept by each computer detective.                    */
/* ------------------------------------------------------------------ */

const UNKNOWN = -1;

/**
 * What one detective knows: for every owner (each player, plus the secret
 * envelope as the last owner) and card, 1 = holds it, 0 = does not,
 * -1 = unknown. "At least one of these" facts (a player showed somebody
 * else a card from a question) are kept as clauses. Easy detectives only
 * note cards they see; Normal ones also note who could not answer; Hard
 * ones use every rule below.
 */
export class Notes {
  readonly owners: number;
  readonly has: number[][];
  clauses: { player: number; cards: number[] }[] = [];

  constructor(
    readonly me: number,
    readonly handSizes: number[],
    hand: number[],
    readonly level: BotLevel,
  ) {
    this.owners = handSizes.length + 1;
    this.has = Array.from({ length: this.owners }, () => Array<number>(CARD_COUNT).fill(UNKNOWN));
    for (let c = 0; c < CARD_COUNT; c++) this.has[me][c] = hand.includes(c) ? 1 : 0;
    for (const c of hand) this.set(c, me);
    this.propagate();
  }

  get envelope(): number {
    return this.owners - 1;
  }

  /** Marks `owner` as holding `card` and nobody else. */
  private set(card: number, owner: number): boolean {
    let changed = false;
    for (let o = 0; o < this.owners; o++) {
      const v = o === owner ? 1 : 0;
      if (this.has[o][card] !== v) {
        this.has[o][card] = v;
        changed = true;
      }
    }
    return changed;
  }

  private not(card: number, owner: number): boolean {
    if (this.has[owner][card] === UNKNOWN) {
      this.has[owner][card] = 0;
      return true;
    }
    return false;
  }

  /** Somebody showed this detective a card. */
  sawCard(player: number, card: number): void {
    this.set(card, player);
    this.propagate();
  }

  /** A card is known to be in the secret envelope. */
  inEnvelope(card: number): void {
    this.set(card, this.envelope);
    this.propagate();
  }

  /** A player could not show any of these cards. */
  passed(player: number, ask: Triple): void {
    if (this.level === 'easy' || player === this.me) return;
    for (const c of ask) this.not(c, player);
    this.propagate();
  }

  /** A player showed someone else one of these cards (we don't know which). */
  showedOther(player: number, ask: Triple): void {
    if (this.level !== 'hard' || player === this.me) return;
    this.clauses.push({ player, cards: [...ask] });
    this.propagate();
  }

  /** Runs the deduction rules until nothing new follows. */
  propagate(): void {
    let changed = true;
    let guard = 0;
    while (changed && guard++ < 200) {
      changed = false;
      const env = this.envelope;
      // A card has exactly one owner.
      for (let c = 0; c < CARD_COUNT; c++) {
        const col = this.has.map((row) => row[c]);
        if (col.includes(1)) {
          for (let o = 0; o < this.owners; o++) if (col[o] === UNKNOWN) changed = this.not(c, o) || changed;
        } else {
          const open = col.flatMap((v, o) => (v !== 0 ? [o] : []));
          if (open.length === 1) changed = this.set(c, open[0]) || changed;
        }
      }
      // The envelope holds exactly one card of each kind.
      for (const cat of [0, 1, 2] as const) {
        const cards = cardsIn(cat);
        const yes = cards.filter((c) => this.has[env][c] === 1);
        if (yes.length) {
          for (const c of cards) if (c !== yes[0]) changed = this.not(c, env) || changed;
        } else {
          const open = cards.filter((c) => this.has[env][c] !== 0);
          if (open.length === 1) changed = this.set(open[0], env) || changed;
        }
      }
      if (this.level === 'easy') continue;
      // Hand sizes: a full hand rules out the rest; a hand with just
      // enough open cards must hold all of them.
      for (let p = 0; p < this.handSizes.length; p++) {
        const row = this.has[p];
        const known = row.filter((v) => v === 1).length;
        const open = row.flatMap((v, c) => (v === UNKNOWN ? [c] : []));
        if (!open.length) continue;
        if (known === this.handSizes[p]) {
          for (const c of open) changed = this.not(c, p) || changed;
        } else if (known + open.length === this.handSizes[p]) {
          for (const c of open) changed = this.set(c, p) || changed;
        }
      }
      if (this.level !== 'hard') continue;
      // "Holds at least one of these" clauses.
      const keep: { player: number; cards: number[] }[] = [];
      for (const cl of this.clauses) {
        if (cl.cards.some((c) => this.has[cl.player][c] === 1)) continue;
        const left = cl.cards.filter((c) => this.has[cl.player][c] !== 0);
        if (left.length === 1) {
          changed = this.set(left[0], cl.player) || changed;
          continue;
        }
        keep.push({ player: cl.player, cards: left });
      }
      this.clauses = keep;
    }
  }

  /** Cards that may still be the secret one in a category. */
  candidates(cat: Category): number[] {
    return cardsIn(cat).filter((c) => this.has[this.envelope][c] !== 0);
  }

  /** The full secret triple once every category is down to one card. */
  solved(): Triple | null {
    const picks = ([0, 1, 2] as const).map((cat) => this.candidates(cat));
    return picks.every((p) => p.length === 1) ? [picks[0][0], picks[1][0], picks[2][0]] : null;
  }

  /** How many secret triples are still possible, a rough progress measure. */
  remaining(): number {
    return ([0, 1, 2] as const).reduce<number>((n, cat) => n * this.candidates(cat).length, 1);
  }
}

/** A computer detective's question: open candidates where it can learn something. */
export function chooseAsk(notes: Notes, hand: number[], random: () => number): Triple {
  const pickFrom = (cat: Category): number => {
    const open = notes.candidates(cat);
    if (open.length > 1) {
      // Prefer cards nobody is known to hold, so an answer narrows it down.
      const unclaimed = open.filter((c) => notes.has.every((row, o) => o === notes.envelope || row[c] !== 1));
      const pool = unclaimed.length ? unclaimed : open;
      return pool[Math.floor(random() * pool.length)];
    }
    // Category solved: ask with a card of our own (or the answer) so the
    // reply can only be about the other two.
    const own = hand.filter((c) => categoryOf(c) === cat);
    if (notes.level !== 'easy' && own.length && random() < 0.7) return own[Math.floor(random() * own.length)];
    return open[0];
  };
  return [pickFrom(0), pickFrom(1), pickFrom(2)];
}

/** Which matching card a computer shows: one the asker has already seen if possible. */
export function chooseShow(matches: number[], shownTo: Set<number>, level: BotLevel, random: () => number): number {
  if (level !== 'easy') {
    const again = matches.filter((c) => shownTo.has(c));
    if (again.length) return again[0];
  }
  return matches[Math.floor(random() * matches.length)];
}

export interface LogEntry {
  asker: number;
  ask: Triple;
  /** Players who had none of the three cards, in the order they were asked. */
  passers: number[];
  refuter: number | null;
  /** The card that was shown; only the asker and the refuter may see it. */
  shown: number | null;
}

export interface Pending {
  asker: number;
  ask: Triple;
  matches: number[];
}

export type BotAction = { type: 'accuse'; triple: Triple } | { type: 'ask'; triple: Triple };

/**
 * One case at the table. Player 0 may be a person (level null); every
 * other seat is a computer detective with its own notes. The object is
 * mutable; the component re-renders after each call.
 */
export class Table {
  readonly players: number;
  readonly deal: Deal;
  readonly notes: (Notes | null)[];
  /** shown[refuter][asker] = cards the refuter has already shown that asker. */
  readonly shown: Set<number>[][];
  readonly out: boolean[];
  log: LogEntry[] = [];
  turn = 0;
  winner: number | null = null;
  pending: Pending | null = null;

  constructor(
    readonly levels: (BotLevel | null)[],
    private readonly random: () => number,
  ) {
    this.players = levels.length;
    this.deal = deal(this.players, random);
    const sizes = this.deal.hands.map((h) => h.length);
    this.notes = levels.map((lv, p) => (lv ? new Notes(p, sizes, this.deal.hands[p], lv) : null));
    this.shown = levels.map(() => levels.map(() => new Set<number>()));
    this.out = levels.map(() => false);
  }

  get over(): boolean {
    // The case ends when someone solves it, when the person accused wrongly,
    // or when everybody is out.
    return this.winner !== null || this.out.every(Boolean) || this.levels.some((lv, p) => lv === null && this.out[p]);
  }

  /**
   * Asks the other players about a triple. Returns 'choose' when the
   * person at seat 0 must pick which of several matching cards to show.
   */
  ask(asker: number, triple: Triple): 'choose' | LogEntry {
    const found = findRefuter(this.deal.hands, asker, triple);
    if (found && this.levels[found.player] === null && asker !== found.player && found.matches.length > 1) {
      this.pending = { asker, ask: triple, matches: found.matches };
      return 'choose';
    }
    let card: number | null = null;
    if (found) {
      const lv = this.levels[found.player];
      card = lv ? chooseShow(found.matches, this.shown[found.player][asker], lv, this.random) : found.matches[0];
    }
    return this.resolve(asker, triple, found?.player ?? null, card);
  }

  /** The person picked which card to show for the pending question. */
  show(card: number): LogEntry {
    const p = this.pending;
    if (!p || !p.matches.includes(card)) throw new Error('No such card to show');
    this.pending = null;
    const refuter = findRefuter(this.deal.hands, p.asker, p.ask)!.player;
    return this.resolve(p.asker, p.ask, refuter, card);
  }

  private resolve(asker: number, triple: Triple, refuter: number | null, card: number | null): LogEntry {
    const passers = passersBefore(this.players, asker, refuter);
    const entry: LogEntry = { asker, ask: triple, passers, refuter, shown: card };
    this.log.push(entry);
    if (refuter !== null && card !== null) this.shown[refuter][asker].add(card);
    this.notes.forEach((n, b) => {
      if (!n) return;
      for (const p of passers) n.passed(p, triple);
      if (refuter === null) {
        // Nobody could answer: every asked card the asker lacks is secret.
        if (b === asker) for (const c of triple) if (!this.deal.hands[b].includes(c)) n.inEnvelope(c);
      } else if (b === asker && card !== null) n.sawCard(refuter, card);
      else if (b !== refuter) n.showedOther(refuter, triple);
    });
    return entry;
  }

  /** Makes an accusation; a wrong one puts the player out of the case. */
  accuse(player: number, triple: Triple): boolean {
    const right = sameTriple(triple, this.deal.solution);
    if (right) this.winner = player;
    else this.out[player] = true;
    return right;
  }

  /** Passes the turn to the next player still in the case. */
  nextTurn(): void {
    for (let k = 1; k <= this.players; k++) {
      const p = (this.turn + k) % this.players;
      if (!this.out[p]) {
        this.turn = p;
        return;
      }
    }
  }

  /** What the computer detective in the current seat does. */
  botAction(): BotAction {
    const n = this.notes[this.turn];
    if (!n) throw new Error('Seat is not a computer');
    const sure = n.solved();
    if (sure) return { type: 'accuse', triple: sure };
    return { type: 'ask', triple: chooseAsk(n, this.deal.hands[this.turn], this.random) };
  }
}

export function sameTriple(a: Triple, b: Triple): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

export function scoreFor(asked: number, difficulty: Difficulty): number {
  const mult = difficulty === 'easy' ? 0.6 : difficulty === 'hard' ? 1.5 : 1;
  return Math.round(Math.max(150, 1500 - asked * 100) * mult);
}
