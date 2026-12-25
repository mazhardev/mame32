import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'brick-volley',
  title: 'Brick Volley',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🧱',
  tags: ['bricks', 'balls', 'aim', 'bounce', 'endless', 'one touch', 'numbers', 'casual'],
  short: 'Aim once and fire a stream of balls at numbered bricks. Each hit takes one off. Grab rings for more balls before the bricks reach the floor.',
  full: 'Brick Volley is an endless aim and bounce game in the style of the famous ball and brick hits. Every turn you aim once and launch your whole stream of balls. They ricochet off the walls and the numbered bricks, and every hit knocks one off a brick’s number until it breaks. After each volley the bricks move down a row and a new row appears with bigger numbers. Collect the green rings to add a ball to your stream for the next turn. The first ball to land picks where you shoot from next. If a brick reaches the floor row, the game ends. Long volleys speed up so you never wait. How high a level can you reach? For more bouncing, try [Peg Pop](game:peg-pop) and [Brick Breaker](game:brick-breaker), or see the other [block games](hub:block-games).',
  minutes: 6,
  controls: {
    keyboard: ['Left and Right arrows aim', 'Space or Enter launches the balls'],
    mouse: ['Move the mouse above the floor to aim', 'Click to launch'],
    touch: ['Drag your finger above the floor to aim', 'Lift your finger to launch'],
  },
  instructions: {
    objective: 'Survive as many levels as you can before a brick reaches the floor row.',
    howToPlay: [
      'Aim from your launcher on the floor. The dotted line shows the first bounce.',
      'Launch. All your balls fly out one after another along the same line.',
      'Each time a ball hits a brick, the brick’s number drops by one. At zero it breaks.',
      'Fly a ball through a green ring to add one ball for the next turn.',
      'When every ball has landed, the bricks move down and a new row appears. The first ball that landed sets your next launch spot.',
    ],
    scoring: 'Your score is the level you reach. A new level begins after every volley.',
    difficultyNotes: 'Easy adds 1 to 3 bricks a row. Normal adds 2 to 4, and some bricks are worth double. Hard adds up to 5 a row with many double bricks.',
    tips: [
      'Shoot at a shallow angle to send balls bouncing along behind a row of bricks.',
      'A ball that gets above the bricks bounces around up there and does a lot of damage.',
      'Grab rings early: more balls now means much bigger volleys later.',
      'Clear the lowest row first when bricks get close to the floor.',
    ],
    touchNotes: ['Lift your finger below the floor line to cancel a shot without firing.'],
  },
  achievements: [
    ['ten', 'Warmed Up', 'Reach level 10.', 10, '🧱', 10],
    ['fifty', 'Half Century', 'Reach level 50.', 50, '🏏', 30],
    ['hundred', 'Brick Centurion', 'Reach level 100.', 100, '💯', 60],
    ['balls', 'Ball Collector', 'Have 40 balls in one game.', 40, '⚪', 25],
    ['broken', 'Demolition', 'Break 300 bricks in one game.', 300, '💥', 30],
    ['hard', 'Hard Hitter', 'Reach level 40 on Hard.', 40, '👑', 50],
  ],
  load: () => import('./BrickVolleyGame'),
});
