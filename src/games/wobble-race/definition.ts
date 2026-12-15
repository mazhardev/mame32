import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'wobble-race',
  title: 'Wobble Race',
  category: 'racing',
  difficulty: 'medium',
  icon: '🏃',
  tags: ['race', 'obstacle course', 'knockout', 'party', 'bots', 'dash', 'funny'],
  short: 'Wobble through a knockout obstacle course against seven computer racers. Dodge spinning bars and holes, finish in the top spots and win the final.',
  full: 'Wobble Race is a knockout obstacle race against seven computer racers. Each round is a new course full of spinning bars, sliding blocks, bouncy bumpers, narrow gates and holes in the floor. Fall in a hole and you go back to the last checkpoint. Finish high enough to go through: top six in round one, then fewer each round, until only the winner of the final counts. Dash for a short burst of speed, use the rails to slip past the bars and pick the clear gap. For more quick races try [Rope Rush](game:rope-rush), or find more [games against the computer](hub:games-against-computer).',
  minutes: 6,
  hasLevels: true,
  controls: {
    keyboard: ['Arrows or WASD: run', 'Space: dash'],
    mouse: ['Hold the mouse button to run toward the pointer'],
    touch: ['Use the pad to run', 'Tap Dash for a burst of speed'],
  },
  instructions: {
    objective: 'Go through all six rounds and win the final race.',
    howToPlay: [
      'Run up the course to the checkered finish line.',
      'Spinning bars and sliding blocks knock you off course. Bumpers bounce you back.',
      'Holes drop you back to the last green checkpoint line.',
      'Finish in the top places shown at the top to go through. The final needs first place.',
    ],
    scoring: 'Each round you go through gives 150 points, 40 for every racer behind you and 2 for each second under 100.',
    difficultyNotes: 'Easy has slow rivals and quick respawns. Normal is a fair race. Hard has fast rivals that rarely slip up and a longer wait after a fall.',
    tips: [
      'A big spinning bar cannot reach the very edge of the track. Hug the rail to slip past.',
      'Between two small bars there is a safe lane down the middle.',
      'Save your dash for open track, not for gaps.',
    ],
    touchNotes: ['You can also hold a finger on the track and your racer runs toward it.'],
  },
  achievements: [
    ['first', 'Through!', 'Go through your first round.', 1, '✅', 10],
    ['wins', 'Front Runner', 'Win 3 rounds in one run.', 3, '🥇', 25],
    ['all', 'Wobble Champion', 'Win the final.', 1, '🏅', 40],
    ['hard', 'Unshakeable', 'Win the final on Hard.', 1, '👑', 80],
  ],
  load: () => import('./WobbleRaceGame'),
});
