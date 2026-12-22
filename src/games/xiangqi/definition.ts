import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'xiangqi',
  title: 'Xiangqi',
  category: 'board',
  difficulty: 'hard',
  icon: '🀄',
  tags: ['chinese chess', 'chess', 'strategy', 'classic', 'two-player', 'vs computer', 'river', 'cannon'],
  multiplayer: 'local-multiplayer',
  short: 'Chinese chess: cannons that jump, elephants that guard the river and generals that may never face each other. Play the computer or a friend.',
  full: 'Xiangqi, or Chinese chess, is one of the most played board games on Earth, enjoyed in parks and homes across China, Vietnam and beyond. The pieces stand on the points of a nine by ten board split by a river. Each side has a general who must stay in the palace, two advisors who guard him, elephants that cannot cross the river, horses that can be blocked, chariots that move like rooks, cannons that capture by jumping exactly one piece, and soldiers that march forward and may also step sideways once they cross the river. The two generals may never face each other on an open line. Win by checkmating the enemy general, or by leaving your opponent with no legal move. Play against a computer that searches ahead, or a friend on the same device. For more strategy, try [Chess](game:chess), [Checkers](game:checkers) and the [chess and checkers games](hub:chess-and-checkers-games).',
  minutes: 20,
  controls: {
    keyboard: ['Tab to a piece and press Enter, then Tab to a highlighted point and press Enter'],
    mouse: ['Click a piece, then a highlighted point'],
    touch: ['Tap a piece, then a highlighted point'],
  },
  instructions: {
    objective: 'Checkmate the enemy general, or leave your opponent with no legal move.',
    howToPlay: [
      'Red (you) moves first. Tap a piece to see where it can go, then tap a point.',
      'General: one step along a line, inside the palace. Advisor: one step diagonally, inside the palace.',
      'Elephant: two steps diagonally, never across the river, and blocked if the point between is taken.',
      'Horse: one step along a line then one diagonally outward; blocked if the first point is taken.',
      'Chariot: any distance along a line. Cannon: moves like a chariot but captures only by jumping over exactly one piece.',
      'Soldier: one step forward; after crossing the river it may also step sideways.',
      'The generals may never face each other on a file with nothing between them.',
    ],
    scoring: 'A win is worth 1,000 on Easy, 2,000 on Normal and 3,000 on Hard, plus 10 for each of your pieces left. A draw is worth 300.',
    difficultyNotes: 'Easy looks one move ahead and sometimes blunders. Normal searches a few moves ahead. Hard searches deeper and longer.',
    tips: [
      'Get your chariots out early: they are your strongest pieces.',
      'A cannon needs a screen to capture, and is strongest early when the board is full.',
      'Keep your advisors and elephants near your general.',
    ],
    touchNotes: ['Highlighted points show every legal move for the piece you picked.'],
  },
  achievements: [
    ['win', 'Across the River', 'Beat the computer.', 1, '🀄', 20],
    ['normal', 'Palace Guard', 'Beat the computer on Normal or Hard.', 1, '🏯', 35],
    ['hard', 'Grandmaster of the River', 'Beat the computer on Hard.', 1, '👑', 80],
    ['quick', 'Swift General', 'Beat the computer within 40 of your moves.', 1, '⚡', 30],
  ],
  load: () => import('./XiangqiGame'),
});
