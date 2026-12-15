import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'kabaddi-raid',
  title: 'Kabaddi Raid',
  category: 'sports',
  difficulty: 'medium',
  icon: '🤼',
  tags: ['kabaddi', 'raid', 'tag', 'sports', 'dodge', 'vs computer', 'south asia'],
  short: 'Be the raider in a kabaddi match. Dash into the other half, tag defenders and get back over the line before they tackle you or your breath runs out.',
  full: 'Kabaddi Raid puts you in the shoes of the raider in the classic South Asian contact sport. Cross the middle line, tag as many defenders as you dare and race back to your half before your breath runs out. Every defender you tag is a point and goes off the court, and reaching the bonus line against a full team earns one more. Watch for lunges: a defender who dives at you will tackle you unless you dodge at the right moment. Score enough points in a few raids to win each of ten matches. More sport against the computer is in [Big Head Kick](game:big-head-kick) and the [sports games](cat:sports) list.',
  minutes: 7,
  hasLevels: true,
  controls: {
    keyboard: ['Arrow keys or WASD: run', 'Space: dodge'],
    mouse: ['Hold the mouse to run toward it'],
    touch: ['Drag or use the arrow pad to run', 'Tap Dodge to slip a tackle'],
  },
  instructions: {
    objective: 'Win all ten matches by scoring the target points in the raids you have.',
    howToPlay: [
      'Run over the middle line to start a raid. Your breath starts running out.',
      'Touch defenders to tag them. Tagged defenders glow yellow.',
      'Get back over the middle line to score one point for each tag.',
      'A defender who lunges and catches you tackles you and the raid scores nothing.',
    ],
    scoring: 'Each point is 30 score. Winning a match gives 150 plus 40 for every raid you did not need.',
    difficultyNotes: 'Easy gives more breath, slower defenders and seven raids. Hard gives less breath and sharper defenders.',
    tips: [
      'Tag the defender standing alone, not the one in the middle of the chain.',
      'Dodge right as a defender dives at you. It has a short cool down.',
      'One safe point beats a greedy raid that ends in a tackle.',
    ],
    touchNotes: ['Drag your finger and the raider runs toward it.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first match.', 1, '🤼', 10],
    ['super', 'Super Raid', 'Tag three or more defenders in one safe raid.', 1, '⭐', 25],
    ['all', 'Raid Master', 'Win all ten matches.', 1, '🏆', 40],
    ['hard', 'Kabaddi King', 'Win all ten matches on Hard.', 1, '👑', 80],
  ],
  load: () => import('./KabaddiRaidGame'),
});
