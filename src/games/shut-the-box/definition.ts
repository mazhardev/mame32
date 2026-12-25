import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'shut-the-box',
  title: 'Shut the Box',
  category: 'casual',
  difficulty: 'easy',
  icon: '🎲',
  tags: ['dice', 'pub game', 'traditional', 'tiles', 'math', 'luck', 'two-player', 'vs computer', 'solo'],
  multiplayer: 'local-multiplayer',
  short: 'The old pub dice game: roll two dice and flip down tiles that add up to the roll. Shut all nine tiles to win. Play solo, against the computer or with a friend.',
  full: 'Shut the Box is a dice game sailors and pub regulars have played for centuries. A wooden box holds tiles numbered 1 to 9. Roll two dice, then shut any open tiles that add up to the roll: an 8 can close the 8, or 5 and 3, or 1, 3 and 4. Keep rolling until no open tiles fit the dice. The open tiles that are left count against you, and closing every tile is called shutting the box. Play solo for your best score, against the computer, or pass the device to a friend; the lowest total left wins. Hard mode uses a twelve-tile box. If you like quick dice games, try [Yacht Dice](game:yacht-dice) and [Farkle](game:farkle), and see all the [dice games](hub:dice-games).',
  minutes: 3,
  controls: {
    keyboard: ['Space or Enter: roll two dice', 'Number keys 1 to 9: pick a tile'],
    mouse: ['Click Roll, then click tiles that add up to the roll'],
    touch: ['Tap Roll, then tap tiles that add up to the roll'],
  },
  instructions: {
    objective: 'Shut as many tiles as you can. Shut them all to shut the box.',
    howToPlay: [
      'Roll two dice.',
      'Tap open tiles that add up exactly to the roll. They flip down once the sum matches.',
      'Once every tile from 7 up is shut, you may roll a single die instead.',
      'The round ends when no set of open tiles adds up to the roll.',
      'Against the computer or a friend, each player plays a full box in turn, and the lowest total left open wins.',
    ],
    scoring: 'Solo, you score the total of the tiles you shut, plus 50 for shutting the box.',
    difficultyNotes: 'Easy and Normal use tiles 1 to 9; Hard uses a box of 12 tiles. The computer picks tiles at random on Easy, by rule of thumb on Normal and with perfect odds on Hard.',
    tips: [
      'Shut the high tiles early. Big numbers are hard to roll later, and one die can never reach them.',
      'Use few tiles per roll when you can: 9 alone is better than 4 and 5.',
      'When only small tiles are left, roll one die.',
    ],
  },
  achievements: [
    ['shut', 'Shut the Box', 'Close every tile in one round.', 1, '📦', 40],
    ['close', 'Close Call', 'Finish a round with 5 or fewer left open.', 1, '🤏', 15],
    ['win', 'Beat the House', 'Beat the computer.', 1, '🏆', 20],
    ['rounds', 'Box Regular', 'Play 10 rounds.', 10, '🎲', 15],
    ['twelve', 'Twelve Down', 'Shut the box with 12 tiles on Hard.', 1, '👑', 60],
  ],
  load: () => import('./ShutTheBoxGame'),
});
