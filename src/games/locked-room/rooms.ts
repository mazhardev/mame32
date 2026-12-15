/** Locked Room: the rooms. Every clue and code is our own. */
export type ObjKind = 'box' | 'clue' | 'code' | 'door';

export interface RoomObj {
  id: string;
  kind: ObjKind;
  x: number;
  y: number;
  w: number;
  h: number;
  icon: string;
  openIcon?: string;
  label: string;
  /** Item needed to open a box or door. */
  needs?: string;
  /** Digits that open a code lock or a coded door. */
  code?: string;
  /** Items found inside. */
  gives?: { id: string; icon: string; name: string }[];
  /** Hidden objects that appear once this is opened. */
  reveals?: string[];
  hidden?: boolean;
  /** What you read when you look at a clue (or an opened box with writing). */
  note?: string;
}

export interface Room {
  name: string;
  wall: string;
  floor: string;
  objects: RoomObj[];
}

export const ROOMS: Room[] = [
  {
    name: 'The study',
    wall: '#d6c7a1',
    floor: '#8b5e34',
    objects: [
      { id: 'drawer', kind: 'box', x: 40, y: 300, w: 110, h: 70, icon: '🗄️', openIcon: '📂', label: 'Desk drawer', gives: [{ id: 'brass', icon: '🔑', name: 'brass key' }] },
      { id: 'plant', kind: 'clue', x: 200, y: 300, w: 70, h: 90, icon: '🪴', label: 'Plant', note: 'Just a plant. It looks thirsty.' },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Door', needs: 'brass' },
      { id: 'lamp', kind: 'clue', x: 40, y: 140, w: 70, h: 80, icon: '💡', label: 'Lamp', note: 'The light is warm. Nothing hidden here.' },
    ],
  },
  {
    name: 'The gallery',
    wall: '#c7d2fe',
    floor: '#6b7280',
    objects: [
      { id: 'painting', kind: 'clue', x: 30, y: 100, w: 120, h: 90, icon: '🖼️', label: 'Painting', note: 'A small boat at sea. In the corner the artist signed it: 1987.' },
      { id: 'safe', kind: 'code', x: 40, y: 300, w: 100, h: 80, icon: '🔒', openIcon: '🔓', label: 'Wall safe', code: '1987', gives: [{ id: 'silver', icon: '🗝️', name: 'silver key' }] },
      { id: 'vase', kind: 'clue', x: 170, y: 310, w: 60, h: 80, icon: '🏺', label: 'Vase', note: 'Empty, apart from dust.' },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Door', needs: 'silver' },
    ],
  },
  {
    name: 'The clock room',
    wall: '#fde68a',
    floor: '#78350f',
    objects: [
      { id: 'clock', kind: 'clue', x: 30, y: 90, w: 90, h: 90, icon: '🕰️', label: 'Clock', note: 'The clock stopped at a quarter past four. The hands point at 4 and 15.' },
      { id: 'box', kind: 'code', x: 140, y: 110, w: 90, h: 70, icon: '📦', openIcon: '📭', label: 'Small box', code: '415', gives: [{ id: 'driver', icon: '🪛', name: 'screwdriver' }] },
      { id: 'vent', kind: 'box', x: 40, y: 320, w: 110, h: 60, icon: '🔩', openIcon: '🕳️', label: 'Air vent', needs: 'driver', gives: [{ id: 'gold', icon: '🔑', name: 'gold key' }] },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Door', needs: 'gold' },
    ],
  },
  {
    name: 'The library',
    wall: '#bbf7d0',
    floor: '#57534e',
    objects: [
      { id: 'shelf', kind: 'clue', x: 20, y: 90, w: 120, h: 120, icon: '📚', label: 'Bookshelf', note: 'Top shelf: 3 red books. Middle shelf: 1 blue book. Bottom shelf: 4 green books.' },
      { id: 'rug', kind: 'box', x: 30, y: 350, w: 150, h: 50, icon: '🟫', openIcon: '🧺', label: 'Rug', reveals: ['paper'] },
      { id: 'paper', kind: 'clue', x: 200, y: 340, w: 60, h: 60, icon: '📜', label: 'Old paper', hidden: true, note: 'Count the books from top to bottom.' },
      { id: 'chest', kind: 'code', x: 160, y: 220, w: 90, h: 70, icon: '🧰', openIcon: '🗃️', label: 'Chest', code: '314', gives: [{ id: 'iron', icon: '🗝️', name: 'iron key' }] },
      { id: 'door', kind: 'door', x: 265, y: 110, w: 80, h: 160, icon: '🚪', label: 'Door', needs: 'iron' },
    ],
  },
  {
    name: 'The kitchen',
    wall: '#fecaca',
    floor: '#a8a29e',
    objects: [
      { id: 'teapot', kind: 'box', x: 30, y: 130, w: 70, h: 70, icon: '🫖', openIcon: '🫗', label: 'Teapot', gives: [{ id: 'tiny', icon: '🔑', name: 'tiny key' }] },
      { id: 'cupboard', kind: 'box', x: 120, y: 110, w: 100, h: 100, icon: '🚪', openIcon: '🍽️', label: 'Cupboard', needs: 'tiny', reveals: ['recipe'] },
      { id: 'recipe', kind: 'clue', x: 130, y: 230, w: 80, h: 60, icon: '📃', label: 'Recipe', hidden: true, note: 'Cake: oven at 180, timer at 25. Scribbled below: the door code is the oven heat minus the timer.' },
      { id: 'fridge', kind: 'clue', x: 30, y: 300, w: 80, h: 100, icon: '🧊', label: 'Fridge', note: 'Milk, eggs and a lemon. Nothing useful.' },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Door', code: '155' },
    ],
  },
  {
    name: 'The garden shed',
    wall: '#d9f99d',
    floor: '#65a30d',
    objects: [
      { id: 'pots', kind: 'clue', x: 20, y: 330, w: 140, h: 70, icon: '🌱', label: 'Flower pots', note: 'Three pots, left to right. The first has 2 seeds, the second 7, the third 5.' },
      { id: 'toolbox', kind: 'code', x: 30, y: 120, w: 100, h: 70, icon: '🧰', openIcon: '🛠️', label: 'Toolbox', code: '275', gives: [{ id: 'bar', icon: '🔧', name: 'wrench' }] },
      { id: 'crate', kind: 'box', x: 160, y: 320, w: 90, h: 80, icon: '📦', openIcon: '🪵', label: 'Bolted crate', needs: 'bar', gives: [{ id: 'shed', icon: '🔑', name: 'shed key' }] },
      { id: 'lantern', kind: 'clue', x: 150, y: 120, w: 60, h: 70, icon: '🏮', label: 'Lantern', note: 'Out of oil.' },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Door', needs: 'shed' },
    ],
  },
  {
    name: 'The observatory',
    wall: '#312e81',
    floor: '#1e1b4b',
    objects: [
      { id: 'scope', kind: 'clue', x: 20, y: 100, w: 100, h: 100, icon: '🔭', label: 'Telescope', note: 'Through the lens you count 3 stars, then 8 stars, then 1 star.' },
      { id: 'map', kind: 'clue', x: 140, y: 90, w: 90, h: 70, icon: '🗺️', label: 'Star map', note: 'Written in the margin: read the stars backwards.' },
      { id: 'desk', kind: 'code', x: 30, y: 300, w: 110, h: 80, icon: '🗄️', openIcon: '📂', label: 'Desk', code: '183', gives: [{ id: 'battery', icon: '🔋', name: 'battery' }] },
      { id: 'robot', kind: 'box', x: 160, y: 290, w: 80, h: 100, icon: '🤖', openIcon: '🤖', label: 'Robot', needs: 'battery', gives: [{ id: 'card', icon: '💳', name: 'key card' }], note: 'The robot beeps and hands you a card.' },
      { id: 'door', kind: 'door', x: 255, y: 110, w: 85, h: 160, icon: '🚪', label: 'Door', needs: 'card' },
    ],
  },
  {
    name: 'The vault',
    wall: '#cbd5e1',
    floor: '#334155',
    objects: [
      { id: 'drawer', kind: 'box', x: 30, y: 320, w: 100, h: 70, icon: '🗄️', openIcon: '📂', label: 'Drawer', gives: [{ id: 'gem', icon: '💎', name: 'blue gem' }] },
      { id: 'statue', kind: 'box', x: 150, y: 280, w: 80, h: 110, icon: '🗿', openIcon: '🗿', label: 'Statue', needs: 'gem', reveals: ['slip'], note: 'The gem fits the statue\'s eye. A stone slides open.' },
      { id: 'slip', kind: 'clue', x: 150, y: 210, w: 80, h: 50, icon: '📝', label: 'Stone slip', hidden: true, note: 'The vault code is the year on the plaque plus one.' },
      { id: 'plaque', kind: 'clue', x: 20, y: 110, w: 120, h: 70, icon: '🪧', label: 'Plaque', note: 'Built by the town guild in 2024.' },
      { id: 'door', kind: 'door', x: 250, y: 110, w: 90, h: 160, icon: '🚪', label: 'Vault door', code: '2025' },
    ],
  },
];
