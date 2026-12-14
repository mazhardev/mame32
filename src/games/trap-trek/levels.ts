/**
 * Trap Trek levels. Every room is 24 × 14 tiles: a solid ceiling, solid side
 * walls and a two-tile floor, then a handful of fills on top. The room looks
 * friendly; the traps only show themselves when you walk into their trigger.
 *
 * Cell characters:
 *   #  solid           .  empty           ^  spikes (deadly)
 *   f  fake floor: drawn like ground but you fall straight through
 *   h  hidden block: invisible until you bump it from below, then solid
 *   a–e  trap cells; what they do is set by the level's `traps`
 */
export const COLS = 24;
export const ROWS = 14;
export const T = 20;
/** Height of the banner above the room that shows the level's hint. */
export const BANNER = 30;
export const VIEW_W = COLS * T;
export const VIEW_H = ROWS * T + BANNER;

export type TrapKind =
  /** Solid until triggered, then falls away. */
  | 'drop'
  /** Hidden until triggered, then spikes for `up` seconds (forever when 0). */
  | 'spikes'
  /** A ceiling block that drops when triggered and stays where it lands. */
  | 'crusher';

export interface TrapSpec {
  id: string;
  kind: TrapKind;
  /** Fires when the centre of the player is between these columns (fractional). */
  from: number;
  to: number;
  /** Spikes: seconds they stay up before sinking for good (0 = forever). */
  up?: number;
}

export interface DoorSpot {
  c: number;
  /** Row of the door's lower half (it is two tiles tall). */
  r: number;
}

export interface DoorMove {
  /** The door jumps to the next spot when the player's centre is between these columns. */
  from: number;
  to: number;
}

export interface LevelSpec {
  name: string;
  hint: string;
  rows: string[];
  start: number;
  doors: DoorSpot[];
  /** One entry per door spot after the first. */
  moves?: DoorMove[];
  traps?: TrapSpec[];
  /** A door you must not touch. */
  fakeDoor?: DoorSpot;
  /** Left and right are swapped. */
  mirror?: boolean;
}

type Fill = [c0: number, c1: number, r0: number, r1: number, ch: string];

function room(fills: Fill[]): string[] {
  const g: string[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const line: string[] = [];
    for (let c = 0; c < COLS; c++) line.push(r === 0 || r >= 12 || c === 0 || c === COLS - 1 ? '#' : '.');
    g.push(line);
  }
  for (const [c0, c1, r0, r1, ch] of fills) for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r][c] = ch;
  return g.map((l) => l.join(''));
}

export const LEVELS: LevelSpec[] = [
  {
    name: 'First Steps',
    hint: 'Just walk to the door. Easy!',
    rows: room([[10, 11, 12, 13, 'a']]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    traps: [{ id: 'a', kind: 'drop', from: 9.4, to: 10.6 }],
  },
  {
    name: 'Solid Ground',
    hint: 'The floor looks fine. Doesn’t it?',
    rows: room([
      [7, 10, 12, 13, 'f'],
      [5, 12, 9, 9, '#'],
    ]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
  },
  {
    name: 'Shy Door',
    hint: 'The door is right there.',
    rows: room([
      [10, 12, 9, 9, '#'],
      [1, 7, 6, 6, '#'],
    ]),
    start: 1,
    doors: [
      { c: 22, r: 11 },
      { c: 2, r: 5 },
    ],
    moves: [{ from: 18, to: 23 }],
  },
  {
    name: 'Heads Up',
    hint: 'Nothing to worry about up there.',
    rows: room([[11, 12, 1, 3, 'c']]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    traps: [{ id: 'c', kind: 'crusher', from: 9.8, to: 13 }],
  },
  {
    name: 'The Wall',
    hint: 'Too high? There is always a way up.',
    rows: room([
      [13, 14, 6, 11, '#'],
      [10, 10, 9, 9, 'h'],
    ]),
    start: 1,
    doors: [{ c: 21, r: 11 }],
  },
  {
    name: 'Backwards Day',
    hint: 'Left is right. Right is left.',
    rows: room([
      [11, 12, 12, 13, '.'],
      [11, 12, 13, 13, '^'],
    ]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    mirror: true,
  },
  {
    name: 'Prickly',
    hint: 'Keep walking. What could go wrong?',
    rows: room([[12, 15, 11, 11, 'b']]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    traps: [{ id: 'b', kind: 'spikes', from: 10.6, to: 11.7, up: 1.5 }],
  },
  {
    name: 'Scenic Route',
    hint: 'Shortcuts are for cheaters.',
    rows: room([
      [10, 10, 10, 11, '#'],
      [13, 20, 8, 8, '#'],
      [14, 20, 12, 13, 'f'],
    ]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
  },
  {
    name: 'Two Doors',
    hint: 'Pick a door, any door.',
    rows: room([
      [10, 12, 9, 9, '#'],
      [1, 7, 6, 6, '#'],
    ]),
    start: 1,
    doors: [{ c: 2, r: 5 }],
    fakeDoor: { c: 22, r: 11 },
  },
  {
    name: 'Falling Skies',
    hint: 'Mind your head. Three times.',
    rows: room([
      [6, 7, 1, 3, 'c'],
      [12, 13, 1, 3, 'd'],
      [18, 19, 1, 3, 'e'],
    ]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    traps: [
      { id: 'c', kind: 'crusher', from: 4.8, to: 8 },
      { id: 'd', kind: 'crusher', from: 10.8, to: 14 },
      { id: 'e', kind: 'crusher', from: 16.8, to: 20 },
    ],
  },
  {
    name: 'Mirror Trap',
    hint: 'Still backwards. Still friendly.',
    rows: room([
      [9, 10, 12, 13, 'a'],
      [16, 17, 1, 3, 'c'],
    ]),
    start: 1,
    doors: [{ c: 22, r: 11 }],
    mirror: true,
    traps: [
      { id: 'a', kind: 'drop', from: 8.4, to: 9.6 },
      { id: 'c', kind: 'crusher', from: 14.8, to: 18 },
    ],
  },
  {
    name: 'Exit, Pursued',
    hint: 'Last door. Promise.',
    rows: room([
      [15, 16, 12, 13, 'a'],
      [6, 7, 10, 11, '#'],
      [10, 14, 7, 7, '#'],
    ]),
    start: 1,
    doors: [
      { c: 22, r: 11 },
      { c: 2, r: 11 },
      { c: 12, r: 6 },
    ],
    moves: [
      { from: 19, to: 23 },
      { from: 0, to: 5 },
    ],
    traps: [{ id: 'a', kind: 'drop', from: 14.4, to: 15.6 }],
  },
];

export const LEVEL_COUNT = LEVELS.length;
export const PER_WORLD = 4;
export const WORLD_NAMES = ['Meadow', 'Cellar', 'Tower'];
