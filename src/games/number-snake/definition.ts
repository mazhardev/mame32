import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'number-snake',
  title: 'Number Snake',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🐍',
  tags: ['snake', 'numbers', 'blocks', 'endless', 'steering', 'one finger', 'casual'],
  short: 'Steer a snake of balls into numbered blocks. Each point on a block costs one ball. Grab yellow balls to grow and pick the weakest block to smash through.',
  full: 'Number Snake is an endless steering game in the style of the famous snake and block hits. Your snake is a line of glowing balls, and the number over its head is how many it has. Walls of numbered blocks roll toward you. Hit a block and the snake pushes into it, losing one ball for every point on the block until it breaks. Choose wisely: green blocks are easy, red ones are bigger than your whole snake. Every full wall has at least one block you can get through. Collect yellow balls to grow, slide through the gaps, and do not get trapped behind the white fences. How many points can you smash? For more snakes, try [Snake](game:snake) and [Neon Serpents](game:neon-serpents), or play more [runner games](hub:runner-games).',
  minutes: 4,
  controls: {
    keyboard: ['Left and Right arrows (or A and D) steer'],
    mouse: ['Move the mouse left and right to steer'],
    touch: ['Drag your finger left and right, or use the arrow buttons'],
  },
  instructions: {
    objective: 'Smash as many block points as you can before your snake runs out of balls.',
    howToPlay: [
      'The road rolls toward you. Steer left and right.',
      'Hitting a block stops you while the snake pushes in: every point off the block costs one ball.',
      'If the block’s number is bigger than your snake, you will run out before it breaks.',
      'Yellow balls add to your length. White fences block sideways moves.',
      'You can slide sideways while pushing into a block to switch to a weaker one.',
    ],
    scoring: 'Every point you knock off a block is worth 1.',
    difficultyNotes: 'Easy is slower with smaller numbers and more balls to collect. Normal and Hard roll faster with bigger blocks and fewer balls.',
    tips: [
      'Green blocks are less than half your length, yellow less than your length, orange and red are risky.',
      'Grab balls before a full wall, then smash the weakest block.',
      'Watch for fences: they can trap you in a lane with a big block.',
    ],
    touchNotes: ['Your finger does not need to be on the snake: drag anywhere on the game.'],
  },
  achievements: [
    ['fifty', 'Block Buster', 'Score 50 in one run.', 50, '🐍', 10],
    ['three-hundred', 'Serpent Smasher', 'Score 300 in one run.', 300, '💥', 40],
    ['long', 'Long Boy', 'Grow your snake to 40 balls.', 40, '📏', 30],
    ['big', 'Heavy Hitter', 'Break a block worth 25 or more.', 25, '🧱', 25],
    ['hard', 'Iron Snake', 'Score 150 on Hard.', 150, '👑', 50],
  ],
  load: () => import('./NumberSnakeGame'),
});
