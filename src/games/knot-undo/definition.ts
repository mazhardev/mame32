import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'knot-undo',
  title: 'Knot Undo',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🪢',
  tags: ['untangle', 'ropes', 'knots', 'relaxing', 'logic', 'drag', 'levels'],
  short: 'Drag the pins to untangle a web of ropes until no two ropes cross. Twelve knots, from easy loops to a real mess.',
  full: 'Knot Undo is a calm untangle puzzle. Coloured ropes run between wooden pins and right now they cross all over the board. Drag the pins anywhere you like. When no two ropes cross, the knot is undone and every rope glows green. Every knot can be fully untangled, and there is no single right answer, so move pins around until it clicks. Twelve knots grow from six pins to twenty. Easy and Normal show crossing ropes in red, Hard hides them and adds a clock. More calm puzzles: [Water Sort](game:water-sort) and [Ball Sort](game:ball-sort), or more [relaxing games](hub:relaxing-games).',
  minutes: 10,
  hasLevels: true,
  controls: {
    mouse: ['Drag a pin to move it'],
    touch: ['Drag a pin with your finger'],
  },
  instructions: {
    objective: 'Untangle all twelve knots so that no two ropes cross.',
    howToPlay: [
      'Each rope joins two pins. Ropes that share a pin never count as crossing.',
      'Drag any pin to a new spot. The ropes stretch with it.',
      'The counter at the top shows how many crossings are left.',
      'When it reaches zero the knot is undone.',
    ],
    scoring: 'Each knot gives 100 points, 2 points for every move under 60, and on Hard the seconds left.',
    difficultyNotes: 'Easy shows crossing ropes in red and gives 3 hints per knot. Normal shows crossings and gives 1 hint. Hard hides them, gives no hints and puts a clock on each knot.',
    tips: [
      'Start with pins that have only two ropes. They are easy to tuck away.',
      'Build a clean outline first, then pull the rest inside it.',
      'Look for triangles. Most finished knots are made of them.',
    ],
    touchNotes: ['You can grab a pin a little outside its edge.'],
  },
  achievements: [
    ['first', 'Loose Ends', 'Undo your first knot.', 1, '🪢', 10],
    ['fast', 'Quick Fingers', 'Undo 6 knots in under 30 seconds each in one run.', 6, '⚡', 25],
    ['all', 'Knot Master', 'Undo all twelve knots.', 1, '🏆', 40],
    ['hard', 'Blind Untangler', 'Undo all twelve knots on Hard.', 1, '👑', 80],
  ],
  load: () => import('./KnotUndoGame'),
});
