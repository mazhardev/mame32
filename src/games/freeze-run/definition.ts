import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'freeze-run',
  title: 'Freeze Run',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🦉',
  tags: ['red light green light', 'reflex', 'stop and go', 'one button', 'mouse', 'owl', 'kids'],
  short: 'A stop and go dash: run your mouse to the cheese while the owl sleeps, and freeze the moment it turns around. Ten fields, one button.',
  full: 'Freeze Run is a one button stop and go game. A little mouse wants the cheese at the far end of a moonlit garden, but a grumpy owl watches from its branch. Hold to run while the owl dozes. When its head starts to turn and the warning shows, let go and freeze. If you are still moving when its yellow eyes open, you are caught. Other mice race beside you and not all of them stop in time. Ten fields get longer, the owl gets quicker and on Hard it sometimes fakes a turn. Like quick reflex games? Try [Night Swarm](game:night-swarm) and [Rope Rush](game:rope-rush), or more [quick games](hub:quick-games).',
  minutes: 5,
  hasLevels: true,
  controls: {
    keyboard: ['Hold Space or Up to run', 'Hold X to tiptoe'],
    mouse: ['Hold the mouse button to run'],
    touch: ['Hold anywhere to run', 'Hold Tiptoe to creep slowly'],
  },
  instructions: {
    objective: 'Reach the cheese on all ten fields without being seen.',
    howToPlay: [
      'Hold to run. Let go to stop. You slide for a moment after letting go.',
      'When the owl starts to turn, an exclamation mark shows. Freeze.',
      'While its eyes are open, any running gets you caught. Tiptoeing is slow but safe.',
      'Reach the dotted line before the timer runs out.',
    ],
    scoring: 'Each field gives 100 points plus 5 for every second left on the clock.',
    difficultyNotes: 'Easy gives a long warning and 3 hearts. Normal gives a shorter warning, 2 hearts and the odd fake turn. Hard gives a split second warning, 1 heart and more fake turns.',
    tips: [
      'Stop at the very first sign of a turn. Your mouse needs a moment to slow down.',
      'Tiptoe while the owl looks if the clock is tight.',
      'A fake turn ends with the owl looking away again. Wait for it.',
    ],
    touchNotes: ['Hold the Tiptoe button to creep while the owl watches.'],
  },
  achievements: [
    ['first', 'First Bite', 'Reach the cheese once.', 1, '🧀', 10],
    ['brave', 'Last Mouse Standing', 'Finish 3 fields where two other mice got caught.', 3, '🐭', 25],
    ['all', 'Night Runner', 'Clear all ten fields.', 1, '🦉', 40],
    ['hard', 'Statue', 'Clear all ten fields on Hard.', 1, '👑', 80],
  ],
  load: () => import('./FreezeRunGame'),
});
