import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'patang-fight',
  title: 'Patang Fight',
  category: 'action',
  difficulty: 'medium',
  icon: '🪁',
  tags: ['kite fighting', 'patang', 'basant', 'kites', 'timing', 'pecha', 'bo kata', 'vs computer'],
  short: 'Kite fighting over the rooftops. Cross strings with rival kites and saw at the right moment to cut them loose. Bo kata!',
  full: 'Patang Fight brings the rooftop kite battles of a spring festival to your screen. Fly your kite across the sky and cross your string with a rival kite to start a pecha, the string fight. A marker sweeps a bar: tap while it is in the green to saw their string, and tap dead centre for a perfect saw. Miss and the rival saws faster. Cut the set number of kites on each of ten rooftops, with more rivals in the air as you go. You have a few spare kites, so one lost fight is not the end. For another timing challenge try [Beat Tiles](game:beat-tiles), or play more [quick games](hub:quick-games).',
  minutes: 6,
  hasLevels: true,
  controls: {
    keyboard: ['Arrow keys or WASD: fly your kite', 'Space: saw during a pecha'],
    mouse: ['Hold the mouse in the sky to fly toward it', 'Click below the sky to saw'],
    touch: ['Drag in the sky to fly your kite', 'Tap Saw during a pecha'],
  },
  instructions: {
    objective: 'Cut the rival kites on all ten rooftops before you run out of kites.',
    howToPlay: [
      'Fly your kite so your string crosses a rival string. That starts a pecha.',
      'In a pecha a marker sweeps the bar. Tap while it is in the green to saw their string.',
      'The rival saws all the time. Tapping outside the green helps them.',
      'Fill your saw bar to cut their kite. If their bar fills first, your kite is cut and you use a spare.',
    ],
    scoring: 'Each cut kite is 100 points. Clearing a rooftop gives 150 points plus 20 for each spare kite left.',
    difficultyNotes: 'Easy has a wide green zone, a slow marker and four kites. Hard has a narrow zone, a fast marker, sharper rival string and two kites.',
    tips: [
      'Wait for the marker to reach the green before tapping; a calm tap beats a fast one.',
      'The bright middle of the green saws much more.',
      'Later rooftops send two or three rivals at once, so finish one pecha quickly.',
    ],
    touchNotes: ['Tap anywhere below the sky to saw if you prefer not to use the button.'],
  },
  achievements: [
    ['first', 'First Roof', 'Clear your first rooftop.', 1, '🪁', 10],
    ['cuts', 'Sharp String', 'Cut 25 kites in one run.', 25, '✂️', 25],
    ['all', 'King of the Sky', 'Clear all ten rooftops.', 1, '🏆', 40],
    ['hard', 'Basant Legend', 'Clear all ten rooftops on Hard.', 1, '👑', 80],
  ],
  load: () => import('./PatangFightGame'),
});
