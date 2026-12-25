import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'royal-game-of-ur',
  title: 'Royal Game of Ur',
  category: 'board',
  difficulty: 'medium',
  icon: '🏺',
  tags: ['ancient', 'race game', 'dice', 'classic', 'two-player', 'vs computer', 'mesopotamia', 'history'],
  multiplayer: 'local-multiplayer',
  short: 'The 4,500-year-old race game from ancient Mesopotamia. Roll four dice, race seven pieces round the board, land on rosettes for extra turns and knock rival pieces back to the start.',
  full: 'The Royal Game of Ur is one of the oldest board games in the world, found in the royal tombs of the ancient city of Ur and played from around 2600 BC. These are the rules reconstructed from a Babylonian clay tablet. Each player races seven pieces along their own lane, through the busy shared middle row and off the far end of the board. Four two-sided dice decide how far you move each turn, so most rolls are 2. Land on a flower-patterned rosette and you roll again; the middle rosette is also a safe square. Land on a rival piece in the middle row and it goes all the way back to the start. The first to bear off all seven pieces wins. Play the computer at three levels or a friend on the same device. For more race games try [Ludo](game:ludo) and [Backgammon](game:backgammon), or roll on with more [dice games](hub:dice-games).',
  minutes: 12,
  controls: {
    keyboard: ['Tab to Roll and press Enter, then Tab to a glowing piece and press Enter'],
    mouse: ['Click Roll, then click a glowing piece (or the waiting pile to bring one on)'],
    touch: ['Tap Roll, then tap a glowing piece'],
  },
  instructions: {
    objective: 'Be the first to move all seven of your pieces along the route and off the board.',
    howToPlay: [
      'Roll the four dice. Each one is either marked or blank, so you move 0 to 4 squares: the number of marked tips.',
      'Bring a new piece onto your lane or move one already on the board by exactly that many squares.',
      'Your route runs along your own lane, then the middle row, then back along your lane to the end. A dashed ring shows where a piece would land.',
      'You cannot land on your own piece. Landing on a rival piece in the middle row sends it back to start, except on the middle rosette, which is safe.',
      'Landing on any rosette ✿ gives you another roll.',
      'A piece leaves the board with an exact roll. Rolling 0, or having no legal move, passes the turn.',
    ],
    scoring: 'Winning against the computer scores 500, plus 60 for each computer piece still on the board and 25 for each capture.',
    difficultyNotes: 'Easy moves at random. Normal weighs captures, rosettes and safety. Hard also looks ahead to your next roll.',
    tips: [
      'Sit on the middle rosette: it is safe and blocks your rival from using it.',
      'Avoid stopping one to four squares in front of a rival piece in the middle row: those are the rolls that can hit you.',
      'A roll of 2 is the most common, so squares two ahead of a rival are the most dangerous.',
    ],
  },
  achievements: [
    ['win', 'Royal Victory', 'Beat the computer.', 1, '🏺', 20],
    ['captures', 'Back You Go', 'Capture 4 pieces in one game.', 4, '⚔️', 25],
    ['untouched', 'Untouchable', 'Win without losing a piece to a capture.', 1, '🛡️', 35],
    ['shutout', 'Clean Sweep', 'Win before the computer bears off a piece.', 1, '🧹', 40],
    ['hard', 'Scribe of Ur', 'Beat the computer on Hard.', 1, '👑', 50],
  ],
  load: () => import('./UrGame'),
});
