import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'shuttle-smash',
  title: 'Shuttle Smash',
  category: 'sports',
  difficulty: 'medium',
  icon: '🏸',
  tags: ['badminton', 'shuttlecock', 'smash', 'racket', 'sports', 'vs computer', '1v1'],
  short: 'Play badminton against the computer. Clear deep, drop it short and jump for big smashes to beat ten rivals.',
  full: 'Shuttle Smash is a quick badminton game against computer rivals. Move along your side of the court and press hit as the shuttle comes to your racket. A normal hit is a high clear to the back of the court, holding forward plays a soft drop shot just over the net, and jumping into a high shuttle lets you smash it down hard. Rivals make more mistakes when you move them around, so mix your shots. Win ten matches to become champion. Like net games? Try [Beach Volley](game:beach-volley), or see more [sports games](cat:sports).',
  minutes: 10,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right or A and D: move', 'Up or W: jump', 'Space or Down: hit', 'Hold Right while hitting: drop shot'],
    touch: ['Left and right buttons move', 'Jump and Hit buttons'],
  },
  instructions: {
    objective: 'Win all ten badminton matches against the computer.',
    howToPlay: [
      'Press hit to serve, then rally over the net.',
      'Press hit as the shuttle reaches your racket. An early press still counts.',
      'A plain hit is a deep clear. Hold toward the net for a short drop. Jump into a high shuttle to smash.',
      'A shuttle that lands on a side scores for the other player. Hitting into the net or out gives the point away.',
    ],
    scoring: 'Each point you win is 20 plus 2 for every shot in the rally. A match win adds 200.',
    difficultyNotes: 'Easy matches go to 5 points with slow rivals. Normal goes to 7. Hard goes to 9 with quick, steady rivals and two hearts.',
    tips: [
      'Drop shots beat a rival standing deep; clears beat one near the net.',
      'Smashes are the hardest shots to return.',
      'Get back to the middle after every hit.',
    ],
    touchNotes: ['Press Hit a little early: the swing waits for the shuttle for a moment.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first match.', 1, '🏸', 10],
    ['smash', 'Smash Hit', 'Hit 20 smashes in one run.', 20, '💥', 25],
    ['all', 'Champion', 'Beat all ten rivals.', 1, '🏆', 40],
    ['hard', 'Court Legend', 'Beat all ten rivals on Hard.', 1, '👑', 80],
  ],
  load: () => import('./ShuttleSmashGame'),
});
