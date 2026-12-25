import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'split-pop',
  title: 'Split Pop',
  category: 'action',
  difficulty: 'medium',
  icon: '🎈',
  tags: ['bubbles', 'shooting', 'splitting', 'levels', 'dodge', 'retro', 'power-ups'],
  short: 'Fire a climbing rope at bouncing bubbles. Big ones split into two smaller ones until they pop. Clear every bubble without getting hit.',
  full: 'Split Pop is a bubble-popping action game in the style of the famous arcade and flash hits where bouncing balls split in two. Run along the floor and fire a rope straight up. When it touches a bubble, the bubble splits into two smaller ones that bounce away; the smallest ones pop for good. Clear the whole screen before the timer runs out, and never let a bubble touch you. Popped bubbles sometimes drop power-ups: a double rope, a sticky rope that hangs from the ceiling, a freeze, a shield or extra time. Twelve levels add more bubbles and ledges to bounce off. For more popping try [Bubble Shooter](game:bubble-shooter) and [Cannon Shooter](game:cannon-shooter), or see more [action games](cat:action).',
  minutes: 7,
  controls: {
    keyboard: ['Left and Right arrows (or A and D) move', 'Space, Enter or Up fires the rope'],
    touch: ['Arrow buttons move', 'Fire shoots the rope'],
  },
  instructions: {
    objective: 'Pop every bubble on all twelve levels without losing all your lives.',
    howToPlay: [
      'Move along the floor and fire a rope straight up.',
      'A bubble the rope touches splits into two smaller bubbles. The smallest size pops completely.',
      'Only one rope can be out at a time, unless you have the double rope.',
      'If a bubble touches you or the timer runs out, you lose a life and the level restarts.',
      'Collect power-ups: 2× double rope, ⚓ sticky rope, ❄ freeze, 🛡 shield and ⏱ extra time.',
    ],
    scoring: 'Big bubbles are worth 50, then 80 and 120, and the smallest 200. Power-ups are 50, and each level gives 10 points for every second left on the clock.',
    difficultyNotes: 'Easy gives 5 lives and slower bubbles. Normal has 4 lives. Hard has 3 lives, faster bubbles and fewer power-ups.',
    tips: [
      'Split big bubbles near a wall so the pieces bounce away from you.',
      'Stand still under a falling bubble and fire just before it lands.',
      'Save the freeze for when small bubbles are everywhere.',
    ],
    touchNotes: ['Hold an arrow button to keep running.'],
  },
  achievements: [
    ['first', 'First Split', 'Clear level 1.', 1, '🎈', 10],
    ['six', 'Bubble Buster', 'Clear 6 levels in one game.', 6, '💥', 30],
    ['all', 'Pop Champion', 'Clear all 12 levels.', 1, '🏆', 70],
    ['popped', 'Popping Spree', 'Hit 100 bubbles in one game.', 100, '🫧', 25],
    ['hard', 'Sharp Shooter', 'Clear 4 levels on Hard.', 4, '👑', 50],
  ],
  load: () => import('./SplitPopGame'),
});
