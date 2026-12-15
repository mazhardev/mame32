import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'charge-climb',
  title: 'Charge Climb',
  category: 'action',
  difficulty: 'hard',
  icon: '🧊',
  tags: ['jump', 'charge jump', 'tower', 'climbing', 'rage game', 'platformer', 'skill'],
  short: 'Charge every leap, let go and pray. Bounce a jelly cube up six towers where one bad jump can drop you floors.',
  full: 'Charge Climb is a charged jump platformer. Your jelly cube cannot walk or steer in the air. Hold to charge, pick left, right or straight up, and let go. A short tap hops, a full charge launches you high. Land on the next ledge and you climb. Miss and you bounce off the wall and tumble down, maybe a whole floor or more. Every tower is three to five screens tall with a crown at the top. Easy saves your progress on every floor, Normal every second floor, and Hard never does. More skill climbing: [Peak Grind](game:peak-grind) and [Rope Rush](game:rope-rush), or more [quick games](hub:quick-games).',
  minutes: 12,
  hasLevels: true,
  controls: {
    keyboard: ['Hold Space or Up to charge', 'Hold Left or Right while charging to aim', 'Let go to jump'],
    mouse: ['Hold the button to charge', 'Hold to the left or right of the cube to aim, or above it to go straight up', 'Release to jump'],
    touch: ['Hold to charge, left or right of the cube to aim', 'Lift your finger to jump'],
  },
  instructions: {
    objective: 'Reach the crown at the top of all six towers.',
    howToPlay: [
      'Hold to charge. The bar at the bottom fills, and a longer hold means a bigger jump.',
      'Aim left, right or straight up while you charge.',
      'Let go to jump. You cannot steer in the air.',
      'Hitting a wall bounces you back. Hitting a ledge from below stops you dead.',
      'Land on the gold ledge with the crown to finish the tower.',
    ],
    scoring: 'Each tower gives 250 points plus a bonus for using fewer jumps.',
    difficultyNotes: 'Easy saves a checkpoint on every floor, Normal on every second floor and Hard never, so a fall on Hard can cost you the whole tower.',
    tips: [
      'Learn the jump: the same charge always goes the same distance.',
      'Sideways jumps travel the same width every time. Only the height changes.',
      'Use the walls to bounce back onto a ledge.',
      'When you fall, look at where you landed before jumping again.',
    ],
    touchNotes: ['The Charge button works too. Hold it, use the arrows to aim, then let go.'],
  },
  achievements: [
    ['first', 'Crowned', 'Reach your first crown.', 1, '👑', 10],
    ['falls', 'Bounce Back', 'Fall 10 times in one run and keep climbing.', 10, '🪂', 15],
    ['all', 'Tower Master', 'Climb all six towers.', 1, '🏆', 50],
    ['hard', 'No Safety Net', 'Climb all six towers on Hard.', 1, '💎', 90],
  ],
  load: () => import('./ChargeClimbGame'),
});
