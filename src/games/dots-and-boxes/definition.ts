import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'dots-and-boxes',
  title: 'Dots and Boxes',
  category: 'board',
  difficulty: 'easy',
  icon: '🔲',
  tags: ['pencil and paper', 'classic', 'two-player', 'strategy', 'vs computer', 'boxes', 'chains'],
  multiplayer: 'local-multiplayer',
  short: 'The classic pencil and paper game: take turns drawing lines between dots, close a box to claim it and move again. Play the computer or a friend.',
  full: 'Dots and Boxes is the pencil and paper game played in classrooms all over the world. Players take turns joining two neighbouring dots with a line. Whoever draws the fourth side of a box claims it and must draw another line straight away. When every line is drawn, the player with the most boxes wins. It starts simple, but the game is really about chains: near the end someone has to open a long row of boxes for the other player, and strong players count ahead so that it is not them. The computer grabs boxes and avoids giving them away on Easy, sacrifices as little as possible on Normal, and on Hard it also knows the double cross, handing back two boxes to keep control of the last long chains. Play against it or pass the device to a friend. For more classic two player games, try [Tic-Tac-Toe](game:tic-tac-toe) and [Connect Four](game:connect-four), or the [2 player games](hub:2-player-games) list.',
  minutes: 5,
  controls: {
    keyboard: ['Tab to a line, Enter or Space to draw it'],
    mouse: ['Click between two dots to draw a line'],
    touch: ['Tap between two dots to draw a line'],
  },
  instructions: {
    objective: 'Claim more boxes than your opponent.',
    howToPlay: [
      'On your turn draw one line between two dots that are next to each other.',
      'If your line closes a box, it is yours and you draw again.',
      'If it closes nothing, the turn passes.',
      'When all lines are drawn, the most boxes wins.',
    ],
    scoring: 'Against the computer you score 20 per box, 10 per box of winning margin and 100 for owning more than half the board.',
    difficultyNotes: 'Easy is a 3×3 board against a casual player. Normal is 4×4 against a careful one. Hard is 5×5 against a player who knows the chain rules.',
    tips: [
      'Never draw the third side of a box unless you have to.',
      'At the end, give away the shortest chain first.',
      'When you take a long chain, consider leaving the last two boxes so your opponent has to open the next chain.',
    ],
    touchNotes: ['Lines have a wide touch area, so tapping near the middle of the gap is enough.'],
  },
  achievements: [
    ['win', 'Boxed In', 'Beat the computer.', 1, '🔲', 10],
    ['chain', 'Chain Grab', 'Claim 6 boxes in one turn against the computer.', 6, '⛓️', 20],
    ['big', 'Big Board', 'Win on the 5×5 board.', 1, '📐', 30],
    ['shutout', 'Clean Sheet', 'Beat the computer without letting it take a box.', 1, '🧹', 35],
    ['hard', 'Chain Master', 'Beat the computer on Hard.', 1, '👑', 50],
  ],
  load: () => import('./DotsAndBoxesGame'),
});
