import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'calcudoku',
  title: 'Calcudoku',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '➗',
  tags: ['number puzzle', 'latin square', 'cages', 'arithmetic', 'logic', 'sudoku', 'daily'],
  hasSaveState: true,
  short: 'A number grid where every row and column uses each number once, and every outlined cage must make its target with +, −, × or ÷.',
  full: 'Calcudoku is the arithmetic grid puzzle that took newspaper puzzle pages around the world by storm. Fill a square grid so that every row and every column holds each number from 1 to the grid size exactly once. The grid is split into outlined cages, and the numbers in each cage must make the target in its corner using the operation shown: 12+ means the cage adds up to 12, 3− means two numbers that differ by 3, and so on. A single square cage is simply given. Every puzzle is generated fresh and checked to have exactly one solution, so it can always be solved by logic alone. Your progress is saved if you leave. For more number grids, try [Sudoku](game:sudoku) and [Kakuro](game:kakuro), or the other [number puzzles](hub:number-puzzles).',
  minutes: 10,
  controls: {
    keyboard: ['Arrow keys move', 'Number keys fill a square', '0, Backspace or Delete clears it'],
    mouse: ['Click a square, then a number'],
    touch: ['Tap a square, then a number'],
  },
  instructions: {
    objective: 'Fill the grid so every row, column and cage is correct.',
    howToPlay: [
      'Each row and each column must contain every number from 1 to the grid size once.',
      'The numbers in a cage must make its target with its sign: + adds, × multiplies, − is the difference of two numbers and ÷ is how many times one goes into the other.',
      'A cage with only a number is a square that must hold that number.',
      'Numbers that repeat in a row or column turn red, and so does a full cage that misses its target.',
      'Check shows which numbers are wrong for a moment.',
    ],
    scoring: 'Solving scores 300 on 4×4, 550 on 5×5 and 900 on 6×6, less 1 for each second and 25 for each check, but at least 100.',
    difficultyNotes: 'Easy is a 4×4 grid, Normal 5×5 and Hard 6×6.',
    tips: [
      'Start with single squares and with cages whose target allows only one set of numbers, such as 3+ in two squares.',
      'A − or ÷ cage always has two squares.',
      'Once a row has all but one number, the last one is forced.',
    ],
    touchNotes: ['The number buttons below the grid fill the selected square.'],
  },
  achievements: [
    ['first', 'Cage Breaker', 'Solve a Calcudoku.', 1, '➗', 10],
    ['fast', 'Quick Sums', 'Solve a 4×4 in 90 seconds or less.', 1, '⚡', 20],
    ['clean', 'No Peeking', 'Solve a 5×5 or 6×6 without Check.', 1, '🧠', 30],
    ['six', 'Big Grid', 'Solve a 6×6.', 1, '🔢', 35],
    ['ten', 'Calculator', 'Solve 10 Calcudokus.', 10, '🏆', 40],
  ],
  load: () => import('./CalcudokuGame'),
});
