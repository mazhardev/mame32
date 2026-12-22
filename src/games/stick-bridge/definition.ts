import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'stick-bridge',
  title: 'Stick Bridge',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🌉',
  tags: ['one button', 'timing', 'bridge', 'endless', 'hold and release', 'casual'],
  short: 'Hold to grow a stick, let go to drop it across the gap, and walk your cat from pillar to pillar. One wrong length and it falls.',
  full: 'Stick Bridge is a one button timing game. Your little orange cat stands on the edge of a pillar with a gap in front of it. Press and hold to grow a stick straight up, then let go and the stick tips over to make a bridge. Too short and the cat walks off the end; too long and it overshoots the next pillar. Land the stick right on the red mark in the middle of a pillar for a perfect drop and bonus points, and keep the perfect streak going for even more. Pillars get narrower and the stick grows faster the further you walk, and the sky slowly turns from day to night. For more one tap timing, try [Stack Tower](game:stack-tower) and [Perfect Timing](game:perfect-timing), or the other [reaction time games](hub:reaction-time-games).',
  minutes: 3,
  controls: {
    keyboard: ['Hold Space or Enter to grow the stick, release to drop it'],
    mouse: ['Hold the mouse button to grow the stick, release to drop it'],
    touch: ['Press and hold anywhere on the game, lift your finger to drop the stick'],
  },
  instructions: {
    objective: 'Cross as many gaps as you can without falling.',
    howToPlay: [
      'Press and hold to grow the stick upward from the edge of your pillar.',
      'Let go and the stick falls over towards the next pillar.',
      'If its tip lands on the next pillar, your cat walks across.',
      'If the stick is too short or too long, the cat falls and the run ends.',
    ],
    scoring: 'Each gap crossed is 1 point. A tip on the red mark is a perfect drop worth 1 more, and each perfect in a row adds 1 extra on top.',
    difficultyNotes: 'Easy has wide pillars and a slow stick. Normal narrows the pillars. Hard has the narrowest pillars and the fastest stick.',
    tips: [
      'Judge the distance to the middle of the next pillar, not its near edge.',
      'The stick speeds up a little every gap, so release a touch earlier as you go.',
      'A short gap needs only a tap.',
    ],
    touchNotes: ['Hold anywhere on the picture; you do not need to touch the stick itself.'],
  },
  achievements: [
    ['first', 'First Bridge', 'Cross your first gap.', 1, '🌉', 10],
    ['ten', 'Bridge Builder', 'Score 10 in one run.', 10, '🪵', 15],
    ['forty', 'Sky Walker', 'Score 40 in one run.', 40, '🐈', 35],
    ['perfect', 'Dead Centre', 'Land 5 perfect sticks in a row.', 5, '🎯', 30],
    ['hard', 'Steady Paws', 'Score 25 on Hard.', 25, '👑', 50],
  ],
  load: () => import('./StickBridgeGame'),
});
