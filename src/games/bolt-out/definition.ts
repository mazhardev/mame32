import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'bolt-out',
  title: 'Bolt Out',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🔩',
  tags: ['screw puzzle', 'bolts', 'sort', 'colour', 'unscrew', 'planks', 'levels', 'relaxing'],
  short: 'Unscrew coloured bolts into matching boxes so the planks drop away, without filling the spare tray.',
  full: 'Bolt Out is a screw puzzle. Wooden planks are bolted to a board in layers, and every bolt has a colour. Tap a bolt that no plank covers and it flies into the open box of the same colour. If no box matches, it waits in the spare tray. Three bolts close a box and a new one arrives, and a plank with no bolts left drops away to free the ones underneath. Plan which bolt to take next, because a full tray ends the run. Fifteen levels from a calm start to busy boards. More sorting puzzles: [Ball Sort](game:ball-sort) and [Water Sort](game:water-sort), or more [logic puzzles](hub:logic-puzzles).',
  minutes: 8,
  hasLevels: true,
  controls: {
    mouse: ['Click a bolt to unscrew it'],
    touch: ['Tap a bolt to unscrew it'],
  },
  instructions: {
    objective: 'Take every bolt off the board in each of the fifteen levels.',
    howToPlay: [
      'Only a bolt with no plank over it can be unscrewed. Planks on top hide the bolts below.',
      'An unscrewed bolt flies into the open box of its colour at the top.',
      'If neither open box matches, the bolt waits in the spare tray. When a box of its colour opens, it jumps in by itself.',
      'Three bolts fill a box. It closes and the next box arrives.',
      'A plank with no bolts left falls away.',
      'If the spare tray fills up, the run ends.',
    ],
    scoring: '10 points for each bolt in a box, 30 for a full box, 20 for each plank that drops and 100 for a cleared level, plus a bonus for spare tray slots you never used.',
    difficultyNotes: 'Easy: seven tray slots. Normal: five. Hard: four.',
    tips: [
      'Look at both open boxes before you tap. Matching bolts are always the safe choice.',
      'Free the last bolt on a plank to uncover what is underneath.',
      'The count under the boxes shows how many boxes are still to come.',
    ],
    touchNotes: ['Tap a bolt to unscrew it.'],
  },
  achievements: [
    ['first', 'First Turn', 'Clear your first level.', 1, '🔩', 10],
    ['levels', 'Handy', 'Clear 8 levels in one run.', 8, '🧰', 20],
    ['bolts', 'Bolt Collector', 'Unscrew 300 bolts in one run.', 300, '🪛', 25],
    ['tidy', 'Neat Worker', 'Clear 5 levels without more than two bolts in the tray.', 5, '✨', 30],
    ['all', 'Master Mechanic', 'Clear all 15 levels.', 1, '🏆', 40],
    ['hard', 'Tight Fit', 'Clear all 15 levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./BoltOutGame'),
});
