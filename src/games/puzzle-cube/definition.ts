import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'puzzle-cube',
  title: 'Puzzle Cube',
  category: 'puzzle',
  difficulty: 'hard',
  icon: '🧊',
  tags: ['cube', 'twisty puzzle', '3d', 'speedcubing', 'colours', 'logic', 'classic'],
  difficultyPicker: 'toolbar',
  short: 'Twist a 3D colour cube until every face is one colour again. Drag the layers, spin the cube, and race the clock on 2×2, 3×3 or 4×4.',
  full: 'Puzzle Cube is the famous colour twisting cube, right in your browser. The cube is scrambled with random turns; your job is to make every face a single colour again. Drag a sticker sideways or up and down to turn its layer, drag the background to spin the whole cube and look around it, or use the face buttons: U, D, L, R, F and B turn the up, down, left, right, front and back faces clockwise, and the Reverse switch turns them the other way. Easy is a 2×2 pocket cube, Normal the classic 3×3 and Hard a 4×4 with movable centres. The clock and move counter keep score, so you can practise your method and chase a personal best. For more classic logic toys, try [Sliding Puzzle](game:sliding-puzzle) and [Tower of Hanoi](game:tower-of-hanoi), or the other [logic puzzles](hub:logic-puzzles).',
  minutes: 15,
  controls: {
    keyboard: ['U, D, L, R, F, B turn a face clockwise; hold Shift to turn it the other way', 'Arrow keys spin the cube', 'Z undoes the last turn'],
    mouse: ['Drag a sticker to turn its layer', 'Drag the background to spin the cube', 'Face buttons below the cube'],
    touch: ['Swipe a sticker to turn its layer', 'Swipe the background to spin the cube', 'Face buttons below the cube'],
  },
  instructions: {
    objective: 'Make each of the six faces a single colour.',
    howToPlay: [
      'Press Scramble and start. The clock starts at once.',
      'Drag a sticker sideways or up and down to turn the row or column it belongs to.',
      'Drag outside the cube to turn the whole cube and see the other faces.',
      'The face buttons turn the outer faces: U up, D down, L left, R right, F front, B back. Turn on Reverse for anticlockwise.',
      'Undo takes back your last turn.',
    ],
    scoring: 'Solving scores 600 on 2×2, 2,000 on 3×3 and 4,000 on 4×4, less a little for every move and every second, but at least 100.',
    difficultyNotes: 'Easy is a 2×2 cube, Normal a 3×3 and Hard a 4×4. Bigger cubes also get longer scrambles.',
    tips: [
      'Most people solve layer by layer: first a cross on one face, then that whole layer, then the middle, then the last face.',
      'On a 3×3 the centre stickers never move relative to each other, so they tell you each face’s colour.',
      'Short sequences such as R U R′ U′ move a few pieces and put the rest back.',
    ],
    touchNotes: ['Start a swipe on a sticker to turn a layer; start it beside the cube to spin the view.'],
  },
  achievements: [
    ['pocket', 'Pocket Solver', 'Solve the 2×2 cube.', 1, '🧊', 15],
    ['classic', 'Cube Solver', 'Solve the 3×3 cube.', 1, '🟩', 50],
    ['fast', 'Speed Twister', 'Solve the 3×3 in under 3 minutes.', 1, '⏱️', 60],
    ['hard', 'Master of the Big Cube', 'Solve the 4×4 cube.', 1, '👑', 100],
  ],
  load: () => import('./PuzzleCubeGame'),
});
