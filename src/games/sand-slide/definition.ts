import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'sand-slide',
  title: 'Sand Slide',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '⏳',
  tags: ['falling sand', 'blocks', 'colour', 'lines', 'physics', 'tetromino', 'levels'],
  short: 'Drop coloured blocks that crumble into sand, and join one colour from wall to wall to clear it.',
  full: 'Sand Slide is a falling block puzzle with a twist: the moment a block lands it crumbles into coloured sand that slides down and spreads out. Build a path of one colour that touches both the left and the right wall and the whole patch flashes away. Turn blocks, swap the falling block with the next one once, and keep the sand below the red line. Twelve levels add colours and speed. Like dropping blocks? Try [Block Drop](game:block-drop) or browse more [logic puzzles](hub:logic-puzzles).',
  minutes: 10,
  hasLevels: true,
  controls: {
    keyboard: ['Left and right arrows: move', 'Up arrow: turn', 'Down arrow: fall faster', 'Space: drop', 'X or Shift: swap with the next block'],
    mouse: ['Drag to move the block, let go to drop it'],
    touch: ['Drag to move, lift your finger to drop', 'Turn, Swap and Drop buttons'],
  },
  instructions: {
    objective: 'Clear the number of lines each level asks for, in all twelve levels.',
    howToPlay: [
      'A block falls from the top. Move it and turn it before it lands.',
      'When it lands it turns into sand of its colour, which slides into the gaps.',
      'Sand of one colour that touches both side walls clears away. That is one line.',
      'You may swap the falling block with the next one, once per block.',
      'If the sand piles up past the red line, the run ends.',
    ],
    scoring: 'Each block is worth 4 points. A line is worth 100 plus one point for each grain cleared. Each level adds 150.',
    difficultyNotes: 'Easy blocks fall slowly. Hard blocks fall fast. Later levels add a third and then a fourth colour.',
    tips: [
      'Spread each colour sideways. A wide flat layer joins the walls far sooner than a tall pile.',
      'Use the swap when the falling colour would cover a layer you are building.',
      'Sand keeps sliding after it lands, so give it a moment before you judge a gap.',
    ],
    touchNotes: ['Your finger sets where the block falls. Lift it to drop.'],
  },
  achievements: [
    ['first', 'First Grains', 'Clear your first level.', 1, '⏳', 10],
    ['lines', 'Sand Sweeper', 'Clear 20 lines in one run.', 20, '🧹', 20],
    ['levels', 'Dune Walker', 'Clear 8 levels in one run.', 8, '🏜️', 25],
    ['all', 'Sand Master', 'Clear all 12 levels.', 1, '🏆', 40],
    ['hard', 'Sandstorm', 'Clear all 12 levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./SandSlideGame'),
});
