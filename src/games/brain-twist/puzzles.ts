/**
 * Brain Twist puzzles. Every puzzle is original: a question, the things on
 * screen, and what counts as solving it. Words of the question can be tapped
 * too (as "w:word"), which some puzzles need.
 */

export interface Obj {
  id: string;
  /** An emoji or a short label. */
  text: string;
  x: number;
  y: number;
  size: number;
  /** Shown as a button with a background. */
  box?: boolean;
  w?: number;
  h?: number;
  color?: string;
  bg?: string;
  drag?: boolean;
}

export type Result = 'win' | 'wrong' | void;

export interface Scene {
  objs: Obj[];
  /** The puzzle's own notes, for puzzles that keep score of something. */
  marks: Record<string, number>;
}

export interface Puzzle {
  q: string;
  hint: string;
  objs: () => Obj[];
  onTap?: (id: string, sc: Scene) => Result;
  onDrop?: (id: string, sc: Scene) => Result;
  /** The question is one block that can be dragged out of the way. */
  dragQuestion?: boolean;
}

export const find = (sc: Scene, id: string) => sc.objs.find((o) => o.id === id)!;
export const near = (a: Obj, b: Obj, d = 50) => Math.hypot(a.x - b.x, a.y - b.y) < d;

const btn = (id: string, text: string, x: number, y: number, w = 150, h = 56, extra: Partial<Obj> = {}): Obj => ({
  id,
  text,
  x,
  y,
  size: 22,
  box: true,
  w,
  h,
  ...extra,
});

/** Four answer buttons in a 2 x 2 grid; the one with `right` wins. */
function choice(labels: string[], right: string, top = 300): Pick<Puzzle, 'objs' | 'onTap'> {
  return {
    objs: () => labels.map((l, i) => btn(`a:${l}`, l, 120 + (i % 2) * 180, top + Math.floor(i / 2) * 90)),
    onTap: (id) => (id === `a:${right}` ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  };
}

export const PUZZLES: Puzzle[] = [
  {
    q: 'Tap the smallest number.',
    hint: 'Numbers can go below zero.',
    ...choice(['3', '1', '8', '-4'], '-4'),
  },
  {
    q: 'How many holes does this shirt have?',
    hint: 'Count every way in and out: neck, body and arms.',
    objs: () => [{ id: 'shirt', text: '👕', x: 210, y: 220, size: 90 }, ...choice(['1', '2', '3', '4'], '4', 360).objs()],
    onTap: (id) => (id === 'a:4' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'Find the key to open the door.',
    hint: 'Rocks can be moved.',
    objs: () => [
      { id: 'door', text: '🚪', x: 320, y: 260, size: 90 },
      { id: 'key', text: '🔑', x: 110, y: 400, size: 40, drag: true },
      { id: 'rock', text: '🪨', x: 110, y: 400, size: 90, drag: true },
    ],
    onDrop: (id, sc) => (id === 'key' && near(find(sc, 'key'), find(sc, 'door'), 70) ? 'win' : undefined),
  },
  {
    q: 'Turn on the lamp.',
    hint: 'Look at the bottom corner. Lamps need power.',
    objs: () => [
      { id: 'lamp', text: '🛋️', x: 140, y: 250, size: 40 },
      { id: 'bulb', text: '💡', x: 210, y: 250, size: 80, color: '#94a3b8' },
      { id: 'plug', text: '🔌', x: 370, y: 540, size: 44, drag: true },
    ],
    onDrop: (id, sc) => (id === 'plug' && near(find(sc, 'plug'), find(sc, 'bulb'), 80) ? 'win' : undefined),
    onTap: (id) => (id === 'bulb' ? 'wrong' : undefined),
  },
  {
    q: 'What is 1 + 1 × 0?',
    hint: 'Multiply before you add.',
    ...choice(['0', '1', '2', '3'], '1'),
  },
  {
    q: 'Tap the RED button.',
    hint: 'Do not read the words. Look at the colours.',
    objs: () => [
      btn('a:red', 'RED', 120, 300, 150, 56, { bg: '#2563eb' }),
      btn('a:blue', 'BLUE', 300, 300, 150, 56, { bg: '#dc2626' }),
      btn('a:green', 'GREEN', 120, 390, 150, 56, { bg: '#eab308' }),
      btn('a:yellow', 'YELLOW', 300, 390, 150, 56, { bg: '#16a34a' }),
    ],
    onTap: (id) => (id === 'a:blue' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'Which is heavier: a kilo of feathers or a kilo of stones?',
    hint: 'A kilo is a kilo.',
    objs: () => [btn('a:f', '🪶 Feathers', 120, 330), btn('a:s', '🪨 Stones', 300, 330), btn('a:same', 'Same', 210, 420)],
    onTap: (id) => (id === 'a:same' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'Help the cat get the fish.',
    hint: 'You can move the fish yourself.',
    objs: () => [
      { id: 'cat', text: '🐱', x: 90, y: 330, size: 70 },
      { id: 'wall', text: '🧱', x: 210, y: 330, size: 80 },
      { id: 'fish', text: '🐟', x: 330, y: 330, size: 50, drag: true },
    ],
    onDrop: (id, sc) => (id === 'fish' && near(find(sc, 'fish'), find(sc, 'cat'), 60) ? 'win' : undefined),
  },
  {
    q: 'How many months have 28 days?',
    hint: 'Every month has at least 28 days.',
    ...choice(['1', '2', '6', '12'], '12'),
  },
  {
    q: 'Make it night time.',
    hint: 'Where does the sun go at night?',
    objs: () => [
      { id: 'house', text: '🏠', x: 210, y: 420, size: 90 },
      { id: 'sun', text: '☀️', x: 300, y: 220, size: 70, drag: true },
    ],
    onDrop: (id, sc) => (id === 'sun' && find(sc, 'sun').y > 470 ? 'win' : undefined),
  },
  {
    q: 'Which word is always spelled incorrectly?',
    hint: 'Read the question again, word by word.',
    ...choice(['apple', 'river', 'incorrectly', 'garden'], 'incorrectly'),
  },
  {
    q: 'Get the puppy out of the hole.',
    hint: 'Things that float rise to the top.',
    objs: () => [
      { id: 'hole', text: '🕳️', x: 210, y: 380, size: 110 },
      { id: 'dog', text: '🐶', x: 210, y: 395, size: 40 },
      { id: 'water', text: '💧', x: 340, y: 220, size: 50, drag: true },
      { id: 'rope', text: '🧶', x: 80, y: 220, size: 50, drag: true },
    ],
    onDrop: (id, sc) => {
      if (id === 'water' && near(find(sc, 'water'), find(sc, 'hole'), 70)) return 'win';
      if (id === 'rope' && near(find(sc, 'rope'), find(sc, 'hole'), 70)) return 'wrong';
    },
  },
  {
    q: 'What has keys but cannot open a lock?',
    hint: 'Think of music.',
    objs: () => [btn('a:key', '🔑', 120, 300), btn('a:piano', '🎹', 300, 300), btn('a:door', '🚪', 120, 390), btn('a:lock', '🔒', 300, 390)],
    onTap: (id) => (id === 'a:piano' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'How many fish are in the pond?',
    hint: 'Something might be hiding behind the weeds.',
    objs: () => [
      { id: 'f1', text: '🐟', x: 90, y: 230, size: 40 },
      { id: 'f2', text: '🐟', x: 180, y: 270, size: 40 },
      { id: 'f3', text: '🐠', x: 280, y: 230, size: 40 },
      { id: 'f4', text: '🐟', x: 330, y: 300, size: 40 },
      { id: 'f5', text: '🐡', x: 130, y: 330, size: 40 },
      { id: 'f6', text: '🐟', x: 250, y: 330, size: 34 },
      { id: 'weed', text: '🌿', x: 250, y: 330, size: 80, drag: true },
      btn('a:5', '5', 90, 470, 90),
      btn('a:6', '6', 210, 470, 90),
      btn('a:7', '7', 330, 470, 90),
    ],
    onTap: (id) => (id === 'a:6' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'Which line is longer?',
    hint: 'Ignore the arrow tips and measure.',
    objs: () => [
      { id: 'l1', text: '>————<', x: 210, y: 220, size: 30 },
      { id: 'l2', text: '<————>', x: 210, y: 280, size: 30 },
      btn('a:top', 'Top', 90, 420, 110),
      btn('a:bottom', 'Bottom', 210, 420, 110),
      btn('a:same', 'Same', 330, 420, 110),
    ],
    onTap: (id) => (id === 'a:same' ? 'win' : id.startsWith('a:') ? 'wrong' : undefined),
  },
  {
    q: 'Stop the boy from crying.',
    hint: 'What makes eyes water in the kitchen?',
    objs: () => [
      { id: 'boy', text: '😭', x: 210, y: 300, size: 90 },
      { id: 'onion', text: '🧅', x: 280, y: 360, size: 50, drag: true },
      { id: 'candy', text: '🍬', x: 90, y: 480, size: 40, drag: true },
    ],
    onDrop: (id, sc) => {
      const o = find(sc, 'onion');
      if (id === 'onion' && Math.hypot(o.x - 210, o.y - 300) > 170) return 'win';
      if (id === 'candy' && near(find(sc, 'candy'), find(sc, 'boy'), 70)) return 'wrong';
    },
  },
  {
    q: 'Find the answer.',
    hint: 'The question is in the way.',
    dragQuestion: true,
    objs: () => [{ id: 'tick', text: '✅', x: 210, y: 70, size: 30 }],
    onTap: (id) => (id === 'tick' ? 'win' : undefined),
  },
  {
    q: 'Which number is bigger than 9 but smaller than 10?',
    hint: 'Not every number is a whole number.',
    ...choice(['9', '10', '9.5', '11'], '9.5'),
  },
  {
    q: 'Put the elephant in the fridge.',
    hint: 'First open the fridge.',
    objs: () => [
      { id: 'fridge', text: '🧊', x: 300, y: 330, size: 110 },
      { id: 'door', text: '🚪', x: 300, y: 330, size: 110, drag: true },
      { id: 'elephant', text: '🐘', x: 100, y: 330, size: 70, drag: true },
    ],
    onDrop: (id, sc) => {
      if (id !== 'elephant') return;
      const el = find(sc, 'elephant');
      if (!near(el, find(sc, 'fridge'), 70)) return;
      return near(find(sc, 'door'), find(sc, 'fridge'), 60) ? 'wrong' : 'win';
    },
  },
  {
    q: 'Press the button to win.',
    hint: 'The button is shy. The question has the word you need.',
    objs: () => [btn('go', 'PRESS', 210, 360, 160, 60, { bg: '#16a34a' })],
    onTap: (id, sc) => {
      if (id === 'w:win') return 'win';
      if (id !== 'go') return;
      // The button hops away every time.
      const b = find(sc, 'go');
      sc.marks.hops = (sc.marks.hops ?? 0) + 1;
      const spots = [
        [100, 250],
        [320, 480],
        [110, 520],
        [310, 240],
      ];
      [b.x, b.y] = spots[sc.marks.hops % spots.length];
    },
  },
];
