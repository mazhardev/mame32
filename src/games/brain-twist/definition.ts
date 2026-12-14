import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'brain-twist',
  title: 'Brain Twist',
  category: 'brain',
  difficulty: 'medium',
  icon: '🧠',
  tags: ['brain teaser', 'tricky', 'riddle', 'think outside the box', 'puzzle', 'funny', 'levels'],
  short: 'Twenty tricky puzzles where the answer is never where you expect. Tap, drag and think sideways.',
  full: 'Brain Twist is a set of twenty trick puzzles that reward thinking outside the box. Some answers are riddles, some need you to move things around the screen, and some hide in the words of the question itself. Drag a rock to find a key, plug in a lamp, help a puppy out of a hole or catch a button that keeps running away. Wrong answers count as mistakes, and hints help when you are stuck. Want more? Try [Brain Training](game:brain-training) or browse more [logic puzzles](hub:logic-puzzles).',
  minutes: 10,
  hasLevels: true,
  controls: {
    mouse: ['Click to tap things', 'Click and drag to move things'],
    keyboard: ['H shows a hint'],
    touch: ['Tap things', 'Drag things around'],
  },
  instructions: {
    objective: 'Solve all twenty trick puzzles before you run out of mistakes.',
    howToPlay: [
      'Read the question at the top, then solve it on screen.',
      'You can tap things, and many things can be dragged. The words of the question can be tapped and sometimes moved too.',
      'A wrong answer shakes the screen and counts as a mistake.',
      'Stuck? Press Hint for a clue.',
    ],
    scoring: 'Each puzzle is worth 100 points, minus 20 for each mistake on it (at least 20), plus 20 if you solved it without a hint.',
    difficultyNotes: 'Easy: unlimited mistakes and hints. Normal: 15 mistakes and 5 hints for the whole run. Hard: 6 mistakes and 2 hints.',
    tips: [
      'Read every word of the question. Then read it again.',
      'If something looks stuck, try dragging it.',
      'The obvious answer is usually a trap.',
      'Unlocked puzzles can be chosen from "Start at" above the game.',
    ],
    touchNotes: ['Tap and drag with your finger. Full screen gives the biggest view.'],
  },
  achievements: [
    ['first', 'Lightbulb Moment', 'Solve your first puzzle.', 1, '💡', 10],
    ['firsttry', 'Sharp Mind', 'Solve 10 puzzles first try in one run.', 10, '🎯', 25],
    ['solved', 'Halfway Twisted', 'Solve 10 puzzles in one run.', 10, '🧩', 20],
    ['all', 'Big Brain', 'Solve all 20 puzzles.', 1, '🧠', 50],
    ['nohints', 'No Help Needed', 'Solve all 20 puzzles without a hint.', 1, '👑', 80],
  ],
  load: () => import('./BrainTwistGame'),
});
