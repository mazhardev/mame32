import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'dig-and-build',
  title: 'Dig and Build',
  category: 'action',
  difficulty: 'medium',
  icon: '⛏️',
  tags: ['dig', 'build', 'survival', 'sandbox', 'night', 'shelter', 'mining'],
  short: 'Dig for stone and gold by day, then build a shelter strong enough to last the night against creeping glooms.',
  full: 'Dig and Build is a 2D survival sandbox. Every day you have a short time to dig into the ground, collect dirt, stone and gold, and get ready. When the sun goes down, shadowy glooms creep in from both sides of the world and hunt you in the dark. Build walls, dig a bunker, seal the roof and keep them out until dawn. Later nights bring more glooms, higher jumpers and burrowers that chew through dirt, so the best shelters are made of stone. Survive seven nights to win. More action: [Night Swarm](game:night-swarm) and [Smash Lab](game:smash-lab), or browse more [quick games](hub:quick-games).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right or A and D: walk', 'Up, W or Space: jump', 'X or Shift: switch between dirt and stone'],
    mouse: ['Click a block near you to dig it', 'Click an empty spot near you to build'],
    touch: ['Use the arrows to walk and Jump to jump', 'Tap a block near you to dig it, or an empty spot to build', 'Block switches between dirt and stone'],
  },
  instructions: {
    objective: 'Survive seven nights without losing all your lives.',
    howToPlay: [
      'Walk and jump around the world. You can reach blocks about five squares away.',
      'Tap a block to dig it. Dirt and stone go to your bag, gold adds to your score.',
      'Tap an empty spot to build with the block shown at the top. Switch between dirt and stone any time.',
      'When the timer runs out, night falls and glooms crawl in from both edges.',
      'A gloom that touches you takes a life. Walls, roofs and holes keep them away.',
      'At dawn the glooms melt and you get one life back.',
    ],
    scoring: 'Each night survived gives 150 points and each piece of gold gives 25.',
    difficultyNotes: 'Easy gives 4 lives, long days and slow glooms. Normal gives 3 lives. Hard has short days, long nights and fast glooms.',
    tips: [
      'A deep hole with a stone lid is a safe bed for the night.',
      'From night 3, some glooms dig through dirt but never through stone.',
      'From night 5, glooms jump two blocks high, so build taller walls.',
      'Dig into the stone layer early. You will need it.',
    ],
    touchNotes: ['Tap the blocks themselves to dig and build. The arrows and Jump sit under the game.'],
  },
  achievements: [
    ['first', 'First Dawn', 'Survive your first night.', 1, '🌅', 10],
    ['ore', 'Gold Digger', 'Find 15 pieces of gold in one run.', 15, '🪙', 20],
    ['built', 'Builder', 'Place 60 blocks in one run.', 60, '🧱', 20],
    ['safe', 'Untouched', 'Survive 5 nights in one run without a gloom touching you.', 5, '🛡️', 25],
    ['all', 'Seven Nights', 'Survive all seven nights.', 1, '🏆', 40],
    ['hard', 'Night Owl', 'Survive all seven nights on Hard.', 1, '👑', 80],
  ],
  load: () => import('./DigAndBuildGame'),
});
