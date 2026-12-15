import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'shelf-sort',
  title: 'Shelf Sort',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🛒',
  tags: ['goods sort', 'shelves', 'match 3', 'shop', 'timer', 'sorting', 'levels'],
  short: 'Move snacks between shop shelves until three of a kind sit together and clear, before the clock runs out.',
  full: 'Shelf Sort is a shop sorting puzzle against the clock. Each shelf holds three items at the front, with more stock waiting behind. Tap an item and then a shelf with a gap to move it there. When three matching items share a shelf front, they clear away, and once a shelf front is empty the row behind slides forward. Clear every item before time runs out, and chain clears quickly for a combo bonus. If every shelf is full with nothing left to match, the run ends. Fifteen levels add shelves and deeper stock. More sorting fun: [Trio Tiles](game:trio-tiles) and [Water Sort](game:water-sort), or browse [logic puzzles](hub:logic-puzzles).',
  minutes: 10,
  hasLevels: true,
  controls: {
    mouse: ['Click an item, then click a shelf to move it'],
    touch: ['Tap an item, then tap a shelf to move it'],
  },
  instructions: {
    objective: 'Clear every item from the shelves in all fifteen levels.',
    howToPlay: [
      'Tap an item on a shelf front to pick it up.',
      'Tap a shelf with an empty spot to put it there.',
      'Three matching items on one shelf front clear away.',
      'When a shelf front is empty, the row behind moves forward. Faded items show what is waiting.',
      'The level fails if time runs out or every shelf front is full with no match.',
    ],
    scoring: 'Each set of three earns 30 points or more when you chain sets quickly. A cleared level adds 100 plus 2 points for each second left.',
    difficultyNotes: 'Easy gives the most time. Hard gives the least.',
    tips: [
      'Empty a whole shelf front to see what comes next.',
      'Look at the faded row behind before you fill a gap.',
      'Clear sets within four seconds of each other to build a combo.',
    ],
    touchNotes: ['Tap the same item again to put it down.'],
  },
  achievements: [
    ['first', 'Open for Business', 'Clear your first level.', 1, '🛒', 10],
    ['sets', 'Stock Taker', 'Clear 150 sets in one run.', 150, '📦', 25],
    ['combo', 'Shelf Streak', 'Reach a combo of 4.', 4, '🔥', 20],
    ['fast', 'Speedy Clerk', 'Clear 5 levels with more than half the time left.', 5, '⏱️', 30],
    ['all', 'Store Manager', 'Clear all 15 levels.', 1, '🏆', 40],
    ['hard', 'Closing Time', 'Clear all 15 levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./ShelfSortGame'),
});
