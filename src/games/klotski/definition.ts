import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'klotski',
  title: 'Klotski',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🟥',
  tags: ['sliding blocks', 'huarong dao', 'classic', 'levels', 'logic', 'brain teaser', 'traditional'],
  short: 'Slide wooden blocks around a small box to free the big red square through the gap at the bottom. The famous sliding block puzzle, with eighteen levels.',
  full: 'Klotski is the classic sliding block puzzle, known in China for centuries as Huarong Dao and played around the world. A box four squares wide and five tall is packed with blocks: one big red square, tall and wide planks and small cubes. There are only two empty squares, so every slide matters. Move the blocks until the big square reaches the gap at the bottom and slides out. Eighteen levels run from a few quick moves to the legendary layout known as Forget-me-not, which needs more than a hundred slides. Each level knows the fewest slides possible, so you can chase three stars. For more sliding puzzles try [Unblock Puzzle](game:unblock-puzzle) and [Sliding Puzzle](game:sliding-puzzle), or see all the [logic puzzles](hub:logic-puzzles).',
  minutes: 8,
  hasLevels: true,
  hasSaveState: true,
  scoreDirection: 'high',
  controls: {
    keyboard: ['Tab to a block (or click it) to select it', 'Arrow keys slide the selected block one square', 'Z undoes'],
    mouse: ['Drag a block to slide it; keep dragging to move it further'],
    touch: ['Drag a block with your finger'],
  },
  instructions: {
    objective: 'Move the big red block to the bottom middle of the box so it can leave through the gap.',
    howToPlay: [
      'Blocks slide one square at a time into empty space. They never turn or jump.',
      'Drag a block toward an empty square, or select it and use the arrow keys.',
      'Clear a path, then work the big red block down to the gap at the bottom.',
      'Undo takes back slides; Reset starts the level again.',
    ],
    scoring: 'Each square a block moves counts as one slide. Finish in the fewest slides for three stars and the top score.',
    difficultyNotes: 'Easy, Normal and Hard are three packs of six levels. Easy has extra room; Hard uses the full traditional set of ten blocks and ends with Forget-me-not.',
    tips: [
      'Get the two empty squares next to each other: that is when big blocks can move.',
      'The wide blue block is often the key. Find a way to get it out of the big block’s way.',
      'Many moves are just walking the empty spaces around. Plan where you want them.',
    ],
    touchNotes: ['Drag slowly: the block moves one square each time your finger passes half a square.'],
  },
  achievements: [
    ['first', 'Escape Artist', 'Solve your first level.', 1, '🟥', 10],
    ['ten', 'Block Shuffler', 'Solve 10 levels.', 10, '🔀', 30],
    ['par', 'Not a Slide Wasted', 'Solve a level in the fewest slides.', 1, '⭐', 25],
    ['pack', 'Pack Complete', 'Solve every level in one pack.', 1, '🏆', 40],
    ['hard', 'Hard Case', 'Solve a Hard level.', 1, '💪', 40],
    ['classic', 'Forget-me-not', 'Solve the traditional Forget-me-not layout.', 1, '👑', 80],
  ],
  load: () => import('./KlotskiGame'),
});
