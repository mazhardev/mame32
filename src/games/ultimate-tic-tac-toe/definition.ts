import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'ultimate-tic-tac-toe',
  title: 'Ultimate Tic-Tac-Toe',
  category: 'board',
  difficulty: 'medium',
  icon: '#️⃣',
  tags: ['tic-tac-toe', 'noughts and crosses', 'strategy', 'two-player', 'vs computer', 'classic', 'nine boards'],
  multiplayer: 'local-multiplayer',
  short: 'Tic-tac-toe on nine boards at once. Where you play decides where your opponent must play next. Win three small boards in a row.',
  full: 'Ultimate Tic-Tac-Toe turns the simplest game in the world into a real strategy battle. The big board is made of nine small tic-tac-toe boards. Win a small board with three in a row, and win the game with three small boards in a row. The twist: the square you pick inside a small board sends your opponent to the matching board for their next move. Play in the top right square and they must answer in the top right board. If that board is already decided, they may play anywhere. So every move is a choice between what you want and where you send your rival. The computer uses a search that plays out thousands of games in its head on Hard, or play a friend on the same device. For the original, try [Tic-Tac-Toe](game:tic-tac-toe), and for more line games try [Gomoku](game:gomoku) or the [2 player games](hub:2-player-games) list.',
  minutes: 8,
  controls: {
    keyboard: ['Tab to a square, Enter or Space to play it'],
    mouse: ['Click a square in a highlighted board'],
    touch: ['Tap a square in a highlighted board'],
  },
  instructions: {
    objective: 'Win three small boards in a row: across, down or diagonally.',
    howToPlay: [
      'You are ✕ and move first. Play in any square of any board.',
      'The square you choose sends your opponent to the board in the same position.',
      'The board you must play in is highlighted in yellow.',
      'Three in a row inside a small board wins it. A full small board with no line counts for nobody.',
      'If you are sent to a board that is already decided, play in any open board.',
    ],
    scoring: 'A win is worth 500, a draw 150, and every small board you take adds 30.',
    difficultyNotes: 'Easy sometimes plays a random square. Normal thinks for a moment. Hard plays out thousands of games before every move.',
    tips: [
      'Before you take a square, look at the board it sends your opponent to.',
      'Avoid sending your opponent to a board where they can win at once.',
      'Sending them to a finished board gives them a free choice, so do it rarely.',
    ],
    touchNotes: ['Only squares in the highlighted boards respond to a tap.'],
  },
  achievements: [
    ['win', 'Nine Boards', 'Beat the computer.', 1, '#️⃣', 10],
    ['normal', 'Getting Ultimate', 'Beat the computer on Normal or Hard.', 1, '✕', 25],
    ['boards', 'Board Collector', 'Win 5 small boards in one game against the computer.', 5, '🧩', 25],
    ['quick', 'Swift Victory', 'Beat the computer within 35 moves.', 1, '⚡', 30],
    ['hard', 'Ultimate Champion', 'Beat the computer on Hard.', 1, '👑', 60],
  ],
  load: () => import('./UltimateTicTacToeGame'),
});
