import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'peg-pop',
  title: 'Peg Pop',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🔵',
  tags: ['pegs', 'physics', 'aim', 'bounce', 'levels', 'pinball', 'casual'],
  short: 'Aim the cannon, fire a ball and watch it bounce down through a field of pegs. Light up every orange peg before your balls run out.',
  full: 'Peg Pop is a bouncy aim and shoot puzzle in the style of the famous peg-clearing hits. A cannon at the top fires one silver ball at a time into a field of glowing pegs. Every peg the ball touches lights up and disappears when the ball leaves the screen. Clear all the orange pegs to finish the level. The more orange pegs you clear, the higher your score multiplier climbs, up to ×10. Green pegs give you an extra ball, the purple peg is worth a big bonus and moves every shot, and a ball that drops into the sliding bucket comes straight back. Twelve hand made layouts take you from simple rows to spirals, arches and starbursts. For more bouncing, try [Nebula Pinball](game:nebula-pinball) and [Brick Breaker](game:brick-breaker), or browse more [arcade classics](cat:arcade).',
  minutes: 8,
  controls: {
    keyboard: ['Left and Right arrows aim the cannon', 'Space or Enter fires'],
    mouse: ['Move the mouse to aim', 'Click to fire'],
    touch: ['Drag your finger to aim', 'Lift your finger to fire'],
  },
  instructions: {
    objective: 'Clear every orange peg on all twelve levels before you run out of balls.',
    howToPlay: [
      'Aim the cannon at the top of the screen. The dotted line shows where the ball goes first.',
      'Fire. The ball bounces off pegs and walls, and every peg it touches lights up.',
      'Lit pegs disappear when the ball falls out of the bottom.',
      'Clear all the orange pegs to win the level. You get a new set of balls on the next one.',
      'If the ball gets stuck on pegs, the lit ones are cleared after a moment so it can fall.',
    ],
    scoring: 'Blue pegs are 10, orange 100, green 10 and the purple bonus peg 500, all times the multiplier. The multiplier rises to ×2, ×3, ×5 and ×10 as you clear more of the orange pegs. A shot that lights 10 pegs earns 2,000, and every ball left at the end of a level is worth 1,000.',
    difficultyNotes: 'Easy gives 12 balls, 15 orange pegs, three green pegs, a wide bucket and a long aim guide. Normal has 10 balls and 20 orange pegs. Hard has 10 balls, 24 orange pegs, a short guide and a small, fast bucket.',
    tips: [
      'Aim for orange pegs near the top: the ball can light more on its way down.',
      'Skim the side of a peg to send the ball sideways into a cluster.',
      'Watch the bucket. A ball that lands in it costs you nothing.',
      'Save green pegs for when you are low on balls.',
    ],
    touchNotes: ['Your finger can rest anywhere on the game while you aim; the ball fires when you lift it.'],
  },
  achievements: [
    ['first', 'Peg Popper', 'Clear your first level.', 1, '🔵', 15],
    ['five', 'Halfway There', 'Clear 6 levels in one game.', 6, '🟠', 30],
    ['all', 'Field Cleared', 'Clear all 12 levels.', 1, '🏆', 80],
    ['shot', 'Big Bounce', 'Score 10,000 points with one ball.', 10000, '💥', 30],
    ['bucket', 'Bucket Hero', 'Land 3 balls in the bucket in one game.', 3, '🪣', 20],
    ['hard', 'Peg Master', 'Clear 4 levels on Hard.', 4, '👑', 60],
  ],
  load: () => import('./PegPopGame'),
});
