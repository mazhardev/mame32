import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'germ-buster',
  title: 'Germ Buster',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '💊',
  tags: ['falling blocks', 'capsules', 'colour matching', 'germs', 'retro', 'levels', 'four in a row'],
  short: 'Drop two-colour capsules into a bottle of germs. Line up four of one colour, across or down, to bust the germs and clean the whole bottle.',
  full: 'Germ Buster is a falling capsule puzzle in the style of the famous pill-dropping classic. Grinning red, yellow and blue germs fill the bottom of a bottle. Two-colour capsules fall from the top, and you can slide and turn them before they land. Line up four or more cells of the same colour in a row or a column, germs included, and they disappear. Loose capsule halves then fall and can set off combos. Bust every germ to clean the bottle and move to a fuller one; if the capsules pile up to the neck, the game is over. Busting several germs with one capsule doubles the points each time. For more falling puzzles try [Block Drop](game:block-drop) and [Sand Slide](game:sand-slide), or see the other [block games](hub:block-games).',
  minutes: 8,
  controls: {
    keyboard: ['Left and Right arrows move the capsule', 'Up or Space turns it clockwise, X turns it the other way', 'Hold Down to drop faster'],
    touch: ['Arrow pad moves and drops', '↻ and ↺ turn the capsule'],
  },
  instructions: {
    objective: 'Bust every germ in the bottle, level after level, before the capsules reach the top.',
    howToPlay: [
      'A capsule made of two coloured halves falls into the bottle.',
      'Slide it left or right and turn it before it lands.',
      'Four or more of one colour in a line, across or down, disappear. Germs count toward the four.',
      'Halves with nothing under them fall, which can make more lines.',
      'Clear all the germs to move on. If a new capsule has no room at the top, the game ends.',
    ],
    scoring: 'The first germ a capsule busts is worth 100, and each more germ from the same capsule doubles it, up to 3,200. Normal doubles every score and Hard triples it. A clean bottle adds 1,000 times the level.',
    difficultyNotes: 'Easy starts at level 1 with slow capsules. Normal starts at level 3 and Hard at level 5 with faster falling.',
    tips: [
      'Stack halves of one colour on a germ of that colour to set up a column.',
      'Avoid covering germs with the wrong colour: they get buried.',
      'Leave the middle columns clear. The capsules come in there.',
    ],
    touchNotes: ['Hold the down arrow to drop quickly.'],
  },
  achievements: [
    ['first', 'Clean Bottle', 'Clear your first bottle.', 1, '💊', 15],
    ['five', 'Head Doctor', 'Clear 5 bottles in one game.', 5, '🩺', 40],
    ['germs', 'Germ Exterminator', 'Bust 60 germs in one game.', 60, '🦠', 30],
    ['combo', 'Chain Reaction', 'Make a 3-step combo.', 3, '⚡', 30],
    ['hard', 'Lab Legend', 'Clear 3 bottles on Hard.', 3, '👑', 60],
  ],
  load: () => import('./GermBusterGame'),
});
