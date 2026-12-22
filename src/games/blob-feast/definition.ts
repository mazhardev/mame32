import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'blob-feast',
  title: 'Blob Feast',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🫧',
  tags: ['io', 'grow', 'eat', 'blobs', 'bots', 'split', 'arena'],
  short: 'Eat dots to grow, swallow smaller blobs and dodge bigger ones in a petri dish full of computer blobs. Be the biggest when time runs out.',
  full: 'Blob Feast is an eat and grow arena game against computer blobs. Your blob drifts toward the mouse or your finger. Gobble the coloured dots to gain mass, then swallow any blob that is clearly smaller than you, while staying away from the ones that can swallow you. The bigger you get, the slower you move, so press Split to fire half of yourself forward and catch a fleeing blob, then wait for your pieces to merge again. Thorny bushes are safe hiding spots for small blobs but burst big ones into a spray of dots. Each round lasts three minutes and the leaderboard shows who is ahead; finish at the top to win. The other blobs here are computer players, so it all works offline. For more grow and survive games, try [Hungry Hole](game:hungry-hole), [Neon Serpents](game:neon-serpents) and [Turf Painter](game:turf-painter), or the other [games against the computer](hub:games-against-computer).',
  minutes: 3,
  controls: {
    keyboard: ['Arrow keys or WASD: move', 'Space: split'],
    mouse: ['Move the mouse to steer; the further from your blob, the faster', 'Space: split'],
    touch: ['Hold and slide your finger to steer', 'Split button: fire half of your mass forward'],
  },
  instructions: {
    objective: 'Be the biggest blob on the leaderboard when the three minutes are up, without getting swallowed.',
    howToPlay: [
      'Your blob moves toward the pointer or your finger.',
      'Eat small dots to gain mass.',
      'A blob a quarter bigger than another can swallow it by covering it.',
      'Split shoots half of each big cell forward; your pieces join up again after a few seconds.',
      'Big blobs that touch a thorny bush burst and lose a third of their mass.',
    ],
    scoring: 'Your score is the biggest mass you reached, plus 10 for every blob you swallow and 250 for finishing first.',
    difficultyNotes: 'Easy has fewer, slower thinking blobs. Normal blobs hunt more. Hard blobs react fast, start bigger and split to catch you.',
    tips: [
      'Hide next to a thorny bush while you are small: big blobs avoid it.',
      'Only split at prey that is less than half the size of your piece.',
      'After splitting you are easier to eat, so check the area first.',
    ],
    touchNotes: ['Keep your finger on the screen to steer; the blob drifts the same way when you lift it.'],
  },
  achievements: [
    ['mass', 'Growing Up', 'Reach a mass of 100.', 100, '🫧', 10],
    ['eat', 'Big Appetite', 'Swallow 5 blobs in one round.', 5, '😋', 20],
    ['big', 'Heavyweight', 'Reach a mass of 400.', 400, '🐋', 35],
    ['win', 'Top of the Dish', 'Finish a round in first place.', 1, '🏆', 30],
    ['hard', 'Apex Blob', 'Finish first on Hard.', 1, '👑', 60],
  ],
  load: () => import('./BlobFeastGame'),
});
