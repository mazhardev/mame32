import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'line-logic',
  title: 'Line Logic',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '✏️',
  tags: ['draw', 'physics', 'ball', 'ramps', 'brain', 'levels', 'puzzle'],
  short: 'Draw ramps on graph paper, drop the ball and let gravity roll it into the cup. Twelve physics puzzles with limited ink.',
  full: 'Line Logic is a draw and drop physics puzzle. A ball hangs at the top of a sheet of graph paper and a cup waits below. Draw lines with your finger or mouse, then press Drop. The ball falls, rolls along everything you drew and bounces off walls. Land it in the cup to clear the level. Watch out for red spikes, walls in the way and gaps between ledges. Ink is limited, so short smart lines score more. There are twelve levels, from a single ramp to three switchbacks. Like drawing your way out of trouble? Try [Shield Sketch](game:shield-sketch) and [Pin Drop Rescue](game:pin-drop-rescue), or browse more [logic puzzles](hub:logic-puzzles).',
  minutes: 10,
  hasLevels: true,
  controls: {
    keyboard: ['Space: drop the ball', 'X: clear your lines'],
    mouse: ['Drag to draw a line', 'Click Drop to let the ball go'],
    touch: ['Drag a finger to draw', 'Tap Drop to let the ball go'],
  },
  instructions: {
    objective: 'Get the ball into the cup on all twelve levels.',
    howToPlay: [
      'Drag to draw a line. You can draw several lines, until the ink bar runs out.',
      'Press Drop. The ball falls and rolls on your lines.',
      'If it misses, your lines stay. Change them or press Clear and try again.',
      'Red spikes pop the ball. Falling off the bottom also counts as a miss.',
    ],
    scoring: 'Each level gives 100 points, up to 60 more for ink left over and 40 for landing it on the first try.',
    difficultyNotes: 'Easy gives the most ink, unlimited tries and shows a dotted hint after a miss. Normal gives 5 tries per level, Hard gives 3 and the least ink.',
    tips: [
      'A ball leaving a steep ramp flies far. End your ramp close to the cup.',
      'Walls and the screen edges bounce the ball. Use them to turn it around.',
      'Two short ramps often beat one long one.',
    ],
    touchNotes: ['Lines cannot start on the ball or inside the cup.'],
  },
  achievements: [
    ['first', 'First Drop', 'Land the ball in the cup once.', 1, '🏀', 10],
    ['first_try', 'Sharp Pencil', 'Solve 8 levels on the first try in one run.', 8, '✏️', 25],
    ['all', 'Gravity Graduate', 'Clear all twelve levels.', 1, '🏆', 40],
    ['hard', 'Ink Miser', 'Clear all twelve levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./LineLogicGame'),
});
