import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'big-head-kick',
  title: 'Big Head Kick',
  category: 'sports',
  difficulty: 'medium',
  icon: '⚽',
  tags: ['football', 'soccer', 'big head', '1v1', 'sports', 'kick', 'header', 'vs computer'],
  short: 'One on one football with giant heads. Jump, head and kick the ball past ten silly rivals in short, goal packed matches.',
  full: 'Big Head Kick is a fast one on one football game played with big bouncy heads. You and a computer rival share a small pitch with a goal at each end. Run, jump to head the ball and press kick to blast a shot, then hurry back before the rival fires one at your net. Matches last under a minute and a draw goes to golden goal. Beat ten rivals, from slow Pebble to The Wall, to win the league. Lose a match and it costs a heart, but you get a rematch. Want more sport against the computer? Try [Car Ball](game:car-ball) or browse [games against the computer](hub:games-against-computer).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right or A and D: move', 'Up or W: jump', 'Space or Down: kick'],
    touch: ['Left and right buttons move', 'Jump and Kick buttons'],
  },
  instructions: {
    objective: 'Win all ten matches against the computer rivals.',
    howToPlay: [
      'You attack the goal on the right and defend the one on the left.',
      'Touch the ball with your head to bounce it, or press kick when it is near your foot to shoot.',
      'Each match runs on a clock. Score more than the rival to win. A draw goes to golden goal.',
      'A lost match costs a heart and you replay it.',
    ],
    scoring: 'Every goal is 50 points and every match win is 200 points plus 40 for each goal of margin.',
    difficultyNotes: 'Easy rivals are slow to react. Normal rivals are quicker. Hard rivals are almost as fast as you and you only get two hearts.',
    tips: [
      'Jump into a high ball to head it forward over the rival.',
      'Kick a rolling ball for a low, hard shot.',
      'After a shot, get back between the ball and your goal.',
    ],
    touchNotes: ['Hold the left or right button to run.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first match.', 1, '⚽', 10],
    ['goals', 'Goal Machine', 'Score 30 goals in one league run.', 30, '🥅', 25],
    ['all', 'League Champion', 'Beat all ten rivals.', 1, '🏆', 40],
    ['hard', 'Legend', 'Win the league on Hard.', 1, '👑', 80],
  ],
  load: () => import('./BigHeadKickGame'),
});
