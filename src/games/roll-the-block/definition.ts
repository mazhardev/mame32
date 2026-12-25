import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'roll-the-block',
  title: 'Roll the Block',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🟧',
  tags: ['rolling block', 'tiles', 'levels', 'logic', 'switches', 'bridges', 'brain teaser'],
  short: 'Roll a tall block over a floating floor and drop it upright into the hole. It tips end over end, so every move changes its shape.',
  full: 'Roll the Block is a rolling block puzzle in the style of the famous flash-era block-rolling hit. A red block, one square wide and two squares tall, sits on a floor of tiles floating in space. Roll it in any direction and it tips over: standing up it lies down across two tiles, lying down it stands back up or rolls along its side. Your job is to stand it upright on the dark hole so it drops through. Do not roll off the edge, do not stand on the cracked orange tiles, and press the green switches to move wooden bridges into place. Sixteen levels across three packs run from a gentle warm-up to long, winding routes. For more moving-piece puzzles try [Sokoban](game:sokoban) and [Klotski](game:klotski), or browse the [logic puzzles](hub:logic-puzzles).',
  minutes: 6,
  hasLevels: true,
  hasSaveState: true,
  difficultyPicker: 'toolbar',
  scoreDirection: 'high',
  controls: {
    keyboard: ['Arrow keys or WASD roll the block'],
    touch: ['Swipe on the board, or use the arrow pad'],
  },
  instructions: {
    objective: 'Roll the block onto the hole so that it stands upright on it and drops through.',
    howToPlay: [
      'Each roll tips the block over one way. A standing block lies down across the next two tiles; a lying block stands up or rolls sideways.',
      'If any part of the block ends up over empty space, it falls and the level starts again.',
      'Orange tiles are fragile: the block can lie across them, but standing up on one breaks it.',
      'Green switches move the wooden bridges that match them, the moment any part of the block touches them.',
      'Finish in the fewest rolls for three stars.',
    ],
    scoring: 'You earn more for fewer rolls compared with the best possible, and lose a little for each fall.',
    difficultyNotes: 'The Easy, Normal and Hard packs each hold their own levels. Normal and Hard add fragile tiles, switches and bridges in longer, twistier routes.',
    tips: [
      'Think about whether you need the block standing or lying when you reach a narrow path.',
      'Rolling a lying block along its side keeps it lying down.',
      'A switch toggles every time you touch it, so check the bridge before you cross.',
    ],
    touchNotes: ['A short swipe anywhere on the board rolls the block that way.'],
  },
  achievements: [
    ['first', 'First Drop', 'Solve your first level.', 1, '🟧', 10],
    ['ten', 'Rolling Along', 'Solve 10 levels.', 10, '🔁', 30],
    ['par', 'Perfect Route', 'Solve a level in the fewest rolls.', 1, '⭐', 20],
    ['steady', 'Steady Hands', 'Solve a level without falling once.', 1, '🧘', 15],
    ['pack', 'Pack Complete', 'Solve every level in one pack.', 1, '🏆', 40],
    ['hard', 'Block Master', 'Solve a Hard level.', 1, '👑', 40],
  ],
  load: () => import('./RollTheBlockGame'),
});
