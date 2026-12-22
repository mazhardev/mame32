import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'liars-dice',
  title: "Liar's Dice",
  category: 'board',
  difficulty: 'medium',
  icon: '🎲',
  tags: ['dice', 'bluff', 'bidding', 'probability', 'vs computer', 'classic', 'party'],
  multiplayer: 'vs-ai',
  short: 'Everyone hides five dice. Bid how many of a face are on the whole table, raise the bid, or call your rival a liar. Last player with dice wins.',
  full: "Liar's Dice is the classic bluffing game played with cups and dice from South America to the Caribbean. You and three computer players each roll five dice in secret. Taking turns, each player makes a bid about all the dice on the table, such as four 5s, meaning at least four dice show a five. Ones are wild and count as any face. The next player must either raise the bid, with more dice or the same number of a higher face, or call it a lie. Then every cup is lifted: if the bid was true, the caller loses a die; if not, the bidder does. Lose all your dice and you are out. Your own dice are your clues, and the rivals bluff, so think about the odds. More dice games: [Farkle](game:farkle) and [Yacht Dice](game:yacht-dice), and for more bluffing try [Poker vs Computer](game:poker-vs-computer) or the [card games vs computer](hub:card-games-vs-computer).",
  minutes: 10,
  controls: {
    keyboard: ['Tab to the bid buttons, Enter or Space to choose'],
    mouse: ['Set the number with − and +, pick a face, then Bid or Liar!'],
    touch: ['Set the number with − and +, tap a face, then Bid or Liar!'],
  },
  instructions: {
    objective: 'Be the last player with dice left.',
    howToPlay: [
      'Everyone rolls their dice in secret. You can see only your own.',
      'A bid says how many dice on the whole table show a face from 2 to 6. Ones are wild and count for every face.',
      'The next bid must be higher: more dice, or the same number of a higher face.',
      'Instead of raising, call “Liar!” Then all dice are shown.',
      'If there are at least as many as the bid, the caller loses a die. Otherwise the bidder loses one.',
      'The player who lost a die starts the next round.',
    ],
    scoring: '150 points for every rival knocked out. Winning adds 500 plus 100 for each die you still have.',
    difficultyNotes: 'Easy rivals call and bluff almost at random. Normal rivals work out the odds. Hard rivals also read what each bid says about the bidder’s dice.',
    tips: [
      'On average a third of the other dice match any face, because ones are wild.',
      'Bid faces you hold: your own dice make the bid more likely.',
      'Late in the game with few dice on the table, even small bids are risky.',
    ],
    touchNotes: ['Your dice stay on screen; the rivals’ cups only open when someone calls.'],
  },
  achievements: [
    ['win', 'Last Cup Standing', 'Win a game.', 1, '🎲', 15],
    ['calls', 'Lie Detector', 'Catch 5 bluffs in one game.', 5, '🕵️', 25],
    ['perfect', 'Untouchable', 'Win without losing a single die.', 1, '🛡️', 50],
    ['hard', 'Master Bluffer', 'Win on Hard.', 1, '👑', 50],
  ],
  load: () => import('./LiarsDiceGame'),
});
