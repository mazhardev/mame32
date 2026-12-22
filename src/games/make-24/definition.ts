import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'make-24',
  title: 'Make 24',
  category: 'brain',
  difficulty: 'medium',
  icon: '🧮',
  tags: ['24 game', 'maths', 'arithmetic', 'numbers', 'mental math', 'puzzle', 'classroom'],
  short: 'Four numbers, four operations, one target. Add, subtract, multiply and divide to make exactly 24 using every number once.',
  full: 'Make 24 is the famous maths card game used in classrooms around the world. You get four numbers and must combine them with adding, subtracting, multiplying and dividing to make exactly 24, using each number once. Tap a number, an operation and another number, and the two are replaced by the answer, until one number is left. With 4, 6, 1 and 1 you might do 4 × 6 = 24 and then 1 × 1 and multiply again; harder hands like 3, 3, 8 and 8 need a fraction on the way. A round is ten hands and quicker solves score more. If you are stuck, skip to see one answer. For more number puzzles, try [Math Puzzle](game:math-puzzle) and [Equation Guess](game:equation-guess), or the other [math games](hub:math-games).',
  minutes: 5,
  controls: {
    keyboard: ['Tab to a number or operation and press Enter'],
    mouse: ['Click a number, an operation, then another number'],
    touch: ['Tap a number, an operation, then another number'],
  },
  instructions: {
    objective: 'Make exactly 24 from the four numbers in each of the ten hands.',
    howToPlay: [
      'Tap a number, then +, −, × or ÷, then another number.',
      'The two numbers are replaced by the result. Results can be fractions.',
      'Keep going until one number is left. If it is 24, the hand is solved.',
      'Undo goes back one step, Reset starts the hand again, Skip shows an answer and moves on.',
    ],
    scoring: 'Each solved hand scores up to 250 on Easy, 300 on Normal and 400 on Hard, less 8 for every second you take, but never below 50.',
    difficultyNotes: 'Easy uses numbers up to 9 with many solutions. Normal uses numbers up to 10. Hard uses numbers up to 13 and often needs fractions.',
    tips: [
      'Look for pairs that make 24 directly: 3 × 8, 4 × 6, 2 × 12.',
      'A spare 1 can be multiplied in without changing anything.',
      'When nothing works, try dividing to make a fraction, then multiplying it back up.',
    ],
    touchNotes: ['The picked number lifts up; tap it again to unselect it.'],
  },
  achievements: [
    ['first', 'Twenty-Four', 'Solve your first hand.', 1, '🧮', 10],
    ['fast', 'Quick Thinker', 'Solve a hand in 10 seconds or less.', 1, '⚡', 20],
    ['round', 'Number Cruncher', 'Solve 8 hands in one round.', 8, '🔢', 25],
    ['perfect', 'Perfect Ten', 'Solve all ten hands in a round.', 1, '💯', 40],
    ['hard', 'Fraction Master', 'Solve all ten on Hard.', 1, '👑', 60],
  ],
  load: () => import('./Make24Game'),
});
