import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'peak-grind',
  title: 'Peak Grind',
  category: 'action',
  difficulty: 'hard',
  icon: '🏔️',
  tags: ['climbing', 'rage game', 'physics', 'pickaxe', 'mountain', 'skill', 'hard'],
  short: 'Swing a pick on a pole, hook the rock and haul a round little mountaineer up six cliffs. One slip and down you go.',
  full: 'Peak Grind is a physics climbing game where all you control is a pick on a long pole. Move the pointer and the pick follows. When the pick bites into rock it holds, so the same move hauls your round little mountaineer up, sideways or into the air instead. Push down hard to vault, sweep to swing, then grab the next ledge before you drop. There are no checkpoints inside a stage, so a careless swing can send you back to the bottom. Six stages climb from gentle foothills through a narrow chimney to a needle summit. More skill games: [Rope Rush](game:rope-rush) and [Trap Trek](game:trap-trek), or more [quick games](hub:quick-games).',
  minutes: 15,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right: swing the pick around', 'Up and Down: lengthen or shorten the pole'],
    mouse: ['Hold the button and move: the pick follows the pointer'],
    touch: ['Hold and drag: the pick follows your finger'],
  },
  instructions: {
    objective: 'Reach the red flag at the top of all six stages.',
    howToPlay: [
      'The pick always reaches toward your pointer, up to the length of the pole.',
      'In the air, the pick swings freely and you fall.',
      'When the pick touches rock it grips. Now moving the pointer moves you instead.',
      'Pull the pointer down to haul yourself up. Push it away fast to throw yourself.',
      'Reach the flag at the top of the stage to move on.',
    ],
    scoring: 'Each stage gives 300 points, plus 1 point for every second under four minutes.',
    difficultyNotes: 'The pole is longest on Easy and shortest on Hard, so Hard needs bigger swings and cleaner grabs.',
    tips: [
      'Hook the far edge of a ledge, then pull down and toward you.',
      'Short, smooth moves beat wild ones.',
      'To get onto a ledge above you, vault off the ground with the pick straight down.',
      'If you fall, breathe. Every climber falls.',
    ],
    touchNotes: ['Keep your finger a little away from the climber so you can see the pick.'],
  },
  achievements: [
    ['first', 'First Summit', 'Clear your first stage.', 1, '🚩', 10],
    ['falls', 'Bounce Back', 'Fall 10 times in one run and keep going.', 10, '🪂', 15],
    ['all', 'Peak Bagger', 'Clear all six stages.', 1, '🏔️', 50],
    ['hard', 'Iron Grip', 'Clear all six stages on Hard.', 1, '👑', 90],
  ],
  load: () => import('./PeakGrindGame'),
});
