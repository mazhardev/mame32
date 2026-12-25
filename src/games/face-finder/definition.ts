import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'face-finder',
  title: 'Face Finder',
  category: 'brain',
  difficulty: 'easy',
  icon: '👀',
  tags: ['guess who style', 'deduction', 'faces', 'yes or no', 'questions', 'logic', 'vs computer', 'ai', 'kids'],
  multiplayer: 'vs-ai',
  short: 'Who is it? Ask yes-or-no questions about hair, glasses, hats and smiles to find the computer’s secret person before it finds yours.',
  full: 'Face Finder is a who-is-it guessing game in the style of the flip-up face boards found in family game cupboards everywhere. You and the computer share a board of 24 cartoon faces, freshly drawn every game, and each of you has one secret person. Take turns asking yes-or-no questions such as "Does your person wear glasses?" or "Do they have red hair?". Every answer knocks faces off your board, so the best questions split the faces that are left in half. Think you know? Tap a face and guess it. The first to find the other’s person wins. For more deduction, try [Code Breaker](game:code-breaker) and [Logic Deduction](game:logic-deduction), or train your eyes on [Spot the Difference](game:spot-the-difference). More in the [memory games](hub:memory-games).',
  minutes: 5,
  controls: {
    keyboard: ['Tab to a question and press Enter to ask it', 'Tab to a face and press Enter to select it, then choose Guess'],
    mouse: ['Click a question to ask it', 'Click a face, then Guess or Flip'],
    touch: ['Tap a question to ask it', 'Tap a face, then Guess or Flip'],
  },
  instructions: {
    objective: 'Find the computer’s secret person before it finds yours.',
    howToPlay: [
      'Your own secret person is shown at the top. The computer asks about them, and the answers are given for you.',
      'On your turn, tap a question. Faces that do not fit the answer flip down on their own.',
      'Or tap a face and press Guess. A right guess wins; a wrong one flips that face down and ends your turn.',
      'You can flip any face up or down by hand, too.',
    ],
    scoring: 'Winning scores 300, minus 20 for each question you asked (never below 100).',
    difficultyNotes: 'Easy shows how many faces each question would keep, and the computer asks narrow questions. Normal picks good questions. Hard always picks the question that halves its faces and guesses between the last two.',
    tips: [
      'Ask questions that about half the faces on your board would answer yes to.',
      'Shirt colour and eye colour are as good as any other clue.',
      'Guess as soon as you are sure. Each question gives the computer another turn.',
    ],
  },
  achievements: [
    ['win', 'Face Detective', 'Find the computer’s person.', 1, '🕵️', 20],
    ['sharp', 'Sharp Eyes', 'Win after asking 4 questions or fewer.', 1, '👀', 40],
    ['lucky', 'Lucky Hunch', 'Guess right with 5 or more faces still up.', 1, '🍀', 25],
    ['regular', 'Regular Sleuth', 'Play 10 games.', 10, '🔎', 15],
    ['hard', 'Master Detective', 'Win on Hard.', 1, '👑', 50],
  ],
  load: () => import('./FaceFinderGame'),
});
