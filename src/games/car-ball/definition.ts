import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'car-ball',
  title: 'Car Ball',
  category: 'sports',
  difficulty: 'medium',
  icon: '🚗',
  tags: ['car football', 'car soccer', 'cars', 'boost', 'sports', '1v1', 'vs computer', 'top down'],
  short: 'Football with cars, seen from above. Steer, boost and bump a giant ball into the goal against ten computer drivers.',
  full: 'Car Ball is football played with little cars on a striped pitch seen from above. Drive into the big ball to push it, line up behind it to shoot, and hit the boost for a harder smash. Yellow pads on the pitch refill your boost. Each match runs on a short clock, and a draw goes to golden goal. Beat ten rival drivers, from wobbly Rusty to Gold Wheel, to win the cup. If you like ball games on foot instead, play [Big Head Kick](game:big-head-kick), or find more [games against the computer](hub:games-against-computer).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['Up or W: drive', 'Down or S: brake and reverse', 'Left and Right or A and D: steer', 'Space: boost'],
    touch: ['Left and right buttons steer', 'Hold Drive to go, Boost to speed up'],
  },
  instructions: {
    objective: 'Win all ten matches against the computer drivers.',
    howToPlay: [
      'You attack the goal on the right and defend the goal on the left.',
      'Drive into the ball to push it. The faster you hit it, the harder it flies.',
      'Boost makes you much faster. Drive over a yellow pad to fill the meter.',
      'A lost match costs a heart and you play it again.',
    ],
    scoring: 'Every goal is 50 points and every match win is 200 points plus 40 for each goal of margin.',
    difficultyNotes: 'Easy drivers are slow. Normal drivers are quicker. Hard drivers are close to your speed and you get two hearts.',
    tips: [
      'Get behind the ball before you hit it, so it goes toward the goal.',
      'If the ball gets past you, drive around it, not through it.',
      'Save boost for a clear shot.',
    ],
    touchNotes: ['Hold the Drive button and steer with the left and right buttons.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first match.', 1, '🚗', 10],
    ['boost', 'Boost Striker', 'Score 10 goals with a boosted hit.', 10, '⚡', 25],
    ['all', 'Cup Winner', 'Beat all ten drivers.', 1, '🏆', 40],
    ['hard', 'Gold Wheel', 'Win the cup on Hard.', 1, '👑', 80],
  ],
  load: () => import('./CarBallGame'),
});
