import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'locked-room',
  title: 'Locked Room',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🗝️',
  tags: ['escape room', 'clues', 'codes', 'point and click', 'mystery', 'logic', 'levels'],
  short: 'Search eight locked rooms, read the clues, find the keys and crack the codes to escape.',
  full: 'Locked Room is a point and click escape room game in eight rooms. Each room hides keys in drawers, notes under rugs and numbers in paintings, clocks and bookshelves. Tap anything to look closer, pick up what you find and use it on the right lock. Code locks need the right digits, and every code comes from a clue somewhere in the room, so read carefully and think it through. Rooms run from a simple study to a guarded vault, and Hard puts a clock on every door. More brain teasers: [Brain Twist](game:brain-twist), [Pin Drop Rescue](game:pin-drop-rescue) and more [logic puzzles](hub:logic-puzzles).',
  minutes: 15,
  hasLevels: true,
  controls: {
    mouse: ['Click objects to search, open and read them', 'Click the top or bottom of a code wheel to change it'],
    touch: ['Tap objects to search, open and read them', 'Tap the top or bottom of a code wheel to change it'],
  },
  instructions: {
    objective: 'Open the door of all eight rooms.',
    howToPlay: [
      'Tap an object to look at it. Clues open as a note you can read.',
      'Drawers, boxes and crates may hold items. Found items go to the bar at the bottom.',
      'A locked object opens by itself once you carry the right item.',
      'Code locks show number wheels. Tap the top of a wheel to count up and the bottom to count down, then press Open.',
      'Every code comes from a clue in the same room.',
      'Open the door to move to the next room.',
    ],
    scoring: 'Each room gives 100 points, plus the seconds left on the clock (or 60 on Easy) and 20 for each unused hint.',
    difficultyNotes: 'Easy has 3 hints per room and no clock. Normal has 1 hint and 5 minutes per room. Hard has no hints and 3 minutes per room.',
    tips: [
      'Look at everything first. Some notes only make sense together.',
      'Things can be hidden under other things.',
      'When a note does math, do it on paper.',
    ],
    touchNotes: ['Tap anywhere on a note to close it.'],
  },
  achievements: [
    ['first', 'Out of the Study', 'Escape your first room.', 1, '🗝️', 10],
    ['clean', 'Sharp Mind', 'Escape 5 rooms in one run without a hint.', 5, '🧠', 25],
    ['all', 'Escape Artist', 'Escape all eight rooms.', 1, '🏆', 40],
    ['hard', 'Against the Clock', 'Escape all eight rooms on Hard.', 1, '👑', 80],
  ],
  load: () => import('./LockedRoomGame'),
});
