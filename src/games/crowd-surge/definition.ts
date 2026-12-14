import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'crowd-surge',
  title: 'Crowd Surge',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🏃',
  tags: ['crowd', 'runner', 'math', 'gates', 'army', 'count', 'levels', 'satisfying'],
  short: 'Steer a running crowd through math gates to grow it, beat rival crowds and storm the fort.',
  full: 'Crowd Surge is a crowd runner with a bit of maths. Your crowd runs forward on its own; you steer left and right. Every pair of gates adds, takes away, multiplies or divides your crowd, so pick the better side. Spinning saws cut through anyone in their way, rival red crowds fight you one for one, and the fort at the end has defenders of its own. Bring a bigger crowd than the fort to win the level. Fifteen levels. Like quick maths? Try [Math Racing](game:math-racing) or more [math games](hub:math-games) and [runner games](hub:runner-games).',
  minutes: 6,
  hasLevels: true,
  controls: {
    keyboard: ['← → or A D steer'],
    mouse: ['Hold the mouse button and move it to steer'],
    touch: ['Hold and drag left or right to steer', 'Or use the ◀ ▶ buttons'],
  },
  instructions: {
    objective: 'Arrive at the fort at the end of each level with more runners than it has defenders.',
    howToPlay: [
      'Your crowd runs forward by itself. Steer left or right.',
      'Each pair of gates changes your crowd: + adds, − takes away, × multiplies and ÷ divides. The side your crowd is on when it passes is the one that counts.',
      'Spinning saws swing across the track. The more of your crowd they cut through, the more runners you lose.',
      'Red rival crowds block the track. Your crowd fights them one for one.',
      'At the fort, your crowd fights its defenders. Win with runners to spare and you move on to the next level.',
    ],
    scoring: '500 points for each fort plus 10 points for every runner still standing when it falls.',
    difficultyNotes: 'Easy: small rival crowds and forts, slow saws. Normal: bigger ones. Hard: the biggest rivals and forts, and faster saws.',
    tips: [
      '× gates are worth most once your crowd is big. Early on, a big + can be better.',
      'A small crowd slips past saws more easily than a big one.',
      'Watch the number above each red crowd before you charge.',
      'Unlocked levels can be chosen from "Start at" above the game.',
    ],
    touchNotes: ['Hold your finger on the game and slide it to steer.'],
  },
  achievements: [
    ['first', 'Charge!', 'Take your first fort.', 1, '🏰', 10],
    ['crowd', 'Massive', 'Lead a crowd of 300 runners.', 300, '👥', 20],
    ['perfect', 'Clean Run', 'Clear 3 levels in one run without a bad gate or a saw hit.', 3, '✨', 25],
    ['forts', 'Fort Breaker', 'Take 8 forts in one run.', 8, '🛡️', 25],
    ['champion', 'Surge Master', 'Clear all 15 levels.', 1, '🏆', 60],
    ['hard', 'Unstoppable', 'Clear all 15 levels on Hard.', 1, '👑', 100],
  ],
  load: () => import('./CrowdSurgeGame'),
});
