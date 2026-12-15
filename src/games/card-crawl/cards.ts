/** Card Crawl cards and foes. All names and numbers are this game's own. */
export type Kind = 'attack' | 'skill' | 'power';

export interface CardDef {
  id: string;
  name: string;
  cost: number;
  kind: Kind;
  /** Damage per hit and number of hits. */
  dmg?: number;
  hits?: number;
  block?: number;
  draw?: number;
  energy?: number;
  heal?: number;
  poison?: number;
  weak?: number;
  strength?: number;
  /** Removed for the rest of the fight once played. */
  exhaust?: boolean;
  lines: [string, string?];
}

export const CARDS: Record<string, CardDef> = {
  slash: { id: 'slash', name: 'Slash', cost: 1, kind: 'attack', dmg: 6, lines: ['Deal 6'] },
  brace: { id: 'brace', name: 'Brace', cost: 1, kind: 'skill', block: 5, lines: ['Block 5'] },
  heavy: { id: 'heavy', name: 'Heavy Swing', cost: 2, kind: 'attack', dmg: 14, lines: ['Deal 14'] },
  twin: { id: 'twin', name: 'Twin Cut', cost: 1, kind: 'attack', dmg: 4, hits: 2, lines: ['Deal 4', 'twice'] },
  bash: { id: 'bash', name: 'Shield Bash', cost: 1, kind: 'attack', dmg: 4, block: 4, lines: ['Deal 4', 'Block 4'] },
  venom: { id: 'venom', name: 'Venom Dart', cost: 1, kind: 'skill', poison: 5, lines: ['Poison 5'] },
  study: { id: 'study', name: 'Quick Study', cost: 0, kind: 'skill', draw: 2, lines: ['Draw 2'] },
  wind: { id: 'wind', name: 'Second Wind', cost: 0, kind: 'skill', energy: 1, draw: 1, exhaust: true, lines: ['+1 energy', 'Draw 1. Once'] },
  wall: { id: 'wall', name: 'Stone Wall', cost: 2, kind: 'skill', block: 13, lines: ['Block 13'] },
  hamstring: { id: 'hamstring', name: 'Hamstring', cost: 1, kind: 'skill', weak: 2, dmg: 3, lines: ['Deal 3. Foe', 'hits softer 2t'] },
  leech: { id: 'leech', name: 'Leech Blade', cost: 2, kind: 'attack', dmg: 9, heal: 4, lines: ['Deal 9', 'Heal 4'] },
  flurry: { id: 'flurry', name: 'Flurry', cost: 2, kind: 'attack', dmg: 3, hits: 4, lines: ['Deal 3', 'four times'] },
  cry: { id: 'cry', name: 'Battle Cry', cost: 1, kind: 'power', strength: 2, exhaust: true, lines: ['Hits +2', 'this fight'] },
  crush: { id: 'crush', name: 'Crushing Blow', cost: 3, kind: 'attack', dmg: 25, lines: ['Deal 25'] },
  ward: { id: 'ward', name: 'Ward', cost: 1, kind: 'skill', block: 8, exhaust: true, draw: 1, lines: ['Block 8', 'Draw 1. Once'] },
};

export const START_DECK = ['slash', 'slash', 'slash', 'slash', 'slash', 'brace', 'brace', 'brace', 'brace', 'bash'];
export const REWARD_POOL = ['heavy', 'twin', 'bash', 'venom', 'study', 'wind', 'wall', 'hamstring', 'leech', 'flurry', 'cry', 'crush', 'ward'];

export type Intent = { atk?: number; times?: number; block?: number; str?: number };

export interface FoeDef {
  name: string;
  icon: string;
  hp: number;
  moves: Intent[];
}

export const FOES: FoeDef[] = [
  { name: 'Cave Rat', icon: '🐀', hp: 22, moves: [{ atk: 6 }, { atk: 5 }, { block: 4, atk: 3 }] },
  { name: 'Moss Slime', icon: '🟢', hp: 30, moves: [{ atk: 8 }, { block: 6 }, { atk: 5, times: 2 }] },
  { name: 'Bone Archer', icon: '🏹', hp: 34, moves: [{ atk: 4, times: 2 }, { atk: 10 }, { block: 5, atk: 4 }] },
  { name: 'Fungus Brute', icon: '🍄', hp: 46, moves: [{ atk: 11 }, { str: 2, block: 6 }, { atk: 7 }] },
  { name: 'Gloom Bat', icon: '🦇', hp: 40, moves: [{ atk: 3, times: 3 }, { block: 6 }, { atk: 9 }] },
  { name: 'Iron Beetle', icon: '🪲', hp: 58, moves: [{ block: 12 }, { atk: 13 }, { atk: 8 }] },
  { name: 'Ember Wisp', icon: '🔥', hp: 52, moves: [{ atk: 10 }, { str: 3 }, { atk: 6, times: 2 }] },
  { name: 'Stone Golem', icon: '🗿', hp: 80, moves: [{ atk: 16 }, { block: 14 }, { atk: 10 }] },
  { name: 'Twin Serpent', icon: '🐍', hp: 66, moves: [{ atk: 5, times: 3 }, { atk: 11 }, { block: 10, str: 1 }] },
  { name: 'Dungeon Warden', icon: '👹', hp: 110, moves: [{ atk: 11 }, { atk: 5, times: 3 }, { str: 1, block: 12 }, { atk: 17 }] },
];
