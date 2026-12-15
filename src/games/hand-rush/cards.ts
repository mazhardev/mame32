/** Cards, poker hands and the power cards (charms) of Hand Rush. */
export interface Card {
  rank: number; // 2..14 (14 = ace)
  suit: number; // 0 ♠ 1 ♥ 2 ♦ 3 ♣
  id: number;
}

export const SUITS = ['♠', '♥', '♦', '♣'];
export const SUIT_COLORS = ['#0f172a', '#dc2626', '#dc2626', '#0f172a'];
export const rankLabel = (r: number) => (r <= 10 ? String(r) : ['J', 'Q', 'K', 'A'][r - 11]);
export const cardChips = (r: number) => (r === 14 ? 11 : Math.min(r, 10));

export type HandKind = 'High card' | 'Pair' | 'Two pair' | 'Three of a kind' | 'Straight' | 'Flush' | 'Full house' | 'Four of a kind' | 'Straight flush';

export const HANDS: Record<HandKind, { chips: number; mult: number }> = {
  'High card': { chips: 5, mult: 1 },
  Pair: { chips: 10, mult: 2 },
  'Two pair': { chips: 20, mult: 2 },
  'Three of a kind': { chips: 30, mult: 3 },
  Straight: { chips: 30, mult: 4 },
  Flush: { chips: 35, mult: 4 },
  'Full house': { chips: 40, mult: 4 },
  'Four of a kind': { chips: 60, mult: 7 },
  'Straight flush': { chips: 100, mult: 8 },
};

/** Works out the best poker hand in up to five cards and which cards count. */
export function readHand(cards: Card[]): { kind: HandKind; scoring: Card[] } {
  const byRank = new Map<number, Card[]>();
  for (const c of cards) byRank.set(c.rank, [...(byRank.get(c.rank) ?? []), c]);
  const groups = [...byRank.values()].sort((a, b) => b.length - a.length || b[0].rank - a[0].rank);
  const flush = cards.length === 5 && cards.every((c) => c.suit === cards[0].suit);
  const ranks = cards.map((c) => c.rank).sort((a, b) => a - b);
  const wheel = ranks.join() === '2,3,4,5,14';
  const straight = cards.length === 5 && byRank.size === 5 && (ranks[4] - ranks[0] === 4 || wheel);
  if (straight && flush) return { kind: 'Straight flush', scoring: cards };
  if (groups[0]?.length === 4) return { kind: 'Four of a kind', scoring: groups[0] };
  if (groups[0]?.length === 3 && groups[1]?.length >= 2) return { kind: 'Full house', scoring: [...groups[0], ...groups[1]] };
  if (flush) return { kind: 'Flush', scoring: cards };
  if (straight) return { kind: 'Straight', scoring: cards };
  if (groups[0]?.length === 3) return { kind: 'Three of a kind', scoring: groups[0] };
  if (groups[0]?.length === 2 && groups[1]?.length === 2) return { kind: 'Two pair', scoring: [...groups[0], ...groups[1]] };
  if (groups[0]?.length === 2) return { kind: 'Pair', scoring: groups[0] };
  const high = [...cards].sort((a, b) => b.rank - a.rank)[0];
  return { kind: 'High card', scoring: high ? [high] : [] };
}

export interface Charm {
  id: string;
  name: string;
  icon: string;
  text: string;
}

export const CHARMS: Charm[] = [
  { id: 'spark', name: 'Spark', icon: '⚡', text: '+4 mult on every hand' },
  { id: 'stack', name: 'Chip Stack', icon: '🪙', text: '+40 chips on every hand' },
  { id: 'twins', name: 'Twins', icon: '👯', text: '+8 mult if the hand holds a pair' },
  { id: 'trio', name: 'Trio Bell', icon: '🔔', text: '+14 mult with three of a kind or better' },
  { id: 'tide', name: 'Tide', icon: '🌊', text: '+60 chips on a flush' },
  { id: 'ladder', name: 'Ladder', icon: '🪜', text: '+12 mult on a straight' },
  { id: 'crown', name: 'Crown', icon: '👑', text: 'Kings and queens add +3 mult each' },
  { id: 'rose', name: 'Rose', icon: '🌹', text: 'Each scoring heart adds +4 mult' },
  { id: 'gem', name: 'Gem', icon: '💎', text: 'Each scoring diamond adds +25 chips' },
  { id: 'clover', name: 'Clover', icon: '🍀', text: 'Each scoring club adds +4 mult' },
  { id: 'spade', name: 'Night Spade', icon: '🗡️', text: 'Each scoring spade adds +25 chips' },
  { id: 'small', name: 'Small Wonder', icon: '🐭', text: 'Cards 2 to 5 add +3 mult each' },
  { id: 'echo', name: 'Echo', icon: '🔁', text: 'x1.5 mult on your last hand of a table' },
  { id: 'saver', name: 'Saver', icon: '🧺', text: '+3 mult for each discard you have left' },
  { id: 'big', name: 'Big Top', icon: '🎪', text: 'x2 mult on a full house or four of a kind' },
  { id: 'five', name: 'High Five', icon: '🖐️', text: 'x1.5 mult when you play five cards' },
];

export interface ScoreContext {
  lastHand: boolean;
  discardsLeft: number;
}

/** Chips × mult for a played set of cards with the charms in hand. */
export function scoreHand(cards: Card[], charms: string[], ctx: ScoreContext) {
  const { kind, scoring } = readHand(cards);
  let chips = HANDS[kind].chips + scoring.reduce((t, c) => t + cardChips(c.rank), 0);
  let mult = HANDS[kind].mult;
  let times = 1;
  const rankOrder = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];
  const level = rankOrder.indexOf(kind);
  const hasPair = level >= 1 && kind !== 'Straight' && kind !== 'Flush';
  for (const id of charms) {
    if (id === 'spark') mult += 4;
    if (id === 'stack') chips += 40;
    if (id === 'twins' && hasPair) mult += 8;
    if (id === 'trio' && (kind === 'Three of a kind' || kind === 'Full house' || kind === 'Four of a kind')) mult += 14;
    if (id === 'tide' && (kind === 'Flush' || kind === 'Straight flush')) chips += 60;
    if (id === 'ladder' && (kind === 'Straight' || kind === 'Straight flush')) mult += 12;
    for (const c of scoring) {
      if (id === 'crown' && (c.rank === 12 || c.rank === 13)) mult += 3;
      if (id === 'rose' && c.suit === 1) mult += 4;
      if (id === 'gem' && c.suit === 2) chips += 25;
      if (id === 'clover' && c.suit === 3) mult += 4;
      if (id === 'spade' && c.suit === 0) chips += 25;
      if (id === 'small' && c.rank <= 5) mult += 3;
    }
    if (id === 'saver') mult += 3 * ctx.discardsLeft;
    if (id === 'echo' && ctx.lastHand) times *= 1.5;
    if (id === 'big' && (kind === 'Full house' || kind === 'Four of a kind')) times *= 2;
    if (id === 'five' && cards.length === 5) times *= 1.5;
  }
  mult *= times;
  return { kind, scoring, chips, mult, total: Math.round(chips * mult) };
}

export function newDeck(random: () => number): Card[] {
  const deck: Card[] = [];
  let id = 0;
  for (let suit = 0; suit < 4; suit++) for (let rank = 2; rank <= 14; rank++) deck.push({ rank, suit, id: id++ });
  for (let k = deck.length - 1; k > 0; k--) {
    const j = Math.floor(random() * (k + 1));
    [deck[k], deck[j]] = [deck[j], deck[k]];
  }
  return deck;
}

/** Every choice of 1 to 5 cards from the hand, as index lists. */
export function subsets(n: number): number[][] {
  const out: number[][] = [];
  const pick = (start: number, cur: number[]) => {
    if (cur.length) out.push(cur.slice());
    if (cur.length === 5) return;
    for (let i = start; i < n; i++) {
      cur.push(i);
      pick(i + 1, cur);
      cur.pop();
    }
  };
  pick(0, []);
  return out;
}
