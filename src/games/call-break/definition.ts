import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'call-break',
  title: 'Call Break',
  category: 'card',
  difficulty: 'medium',
  icon: '♠️',
  tags: ['cards', 'trick taking', 'spades', 'nepal', 'india', 'bangladesh', 'traditional', 'vs computer', 'ai', 'bidding'],
  multiplayer: 'vs-ai',
  short: 'The trick-taking card game of Nepal and South Asia. Call how many tricks you will win, then make it against three computer players. Spades always trump.',
  full: 'Call Break is the trick-taking card game played everywhere in Nepal, India and Bangladesh, from tea stalls to family gatherings and festival nights. Four players each get 13 cards and play for themselves. Before every round, each player calls how many tricks they will take. Spades are always trumps, and the rules are strict: you must follow the suit led and beat the best card if you can, and when you are out of that suit you must play a spade. Make your call and you score it, plus a tenth of a point for each extra trick. Fall short and you lose your call. After five rounds the highest total wins. If you like it, try the partnership game [Spades](game:spades), the trump game [Court Piece](game:court-piece) and [Hearts](game:hearts), or browse more [card games against the computer](hub:card-games-vs-computer).',
  minutes: 15,
  controls: {
    keyboard: ['Tab to a card and press Enter to play it', 'Use the − and + buttons to set your call'],
    mouse: ['Click a highlighted card to play it'],
    touch: ['Tap a highlighted card to play it'],
  },
  instructions: {
    objective: 'Have the highest score after five rounds.',
    howToPlay: [
      'Look at your 13 cards and call how many tricks you expect to take, from 1 to 8.',
      'The leader plays any card. Everyone else must follow the suit led and play a higher card than the best one so far if they can.',
      'If you have no card of the suit led, you must play a spade. If a spade has already been played, you must play a higher spade if you have one.',
      'The highest spade wins the trick, or the highest card of the suit led if no spade was played. The winner leads next.',
      'Only cards you are allowed to play are highlighted.',
    ],
    scoring: 'Make your call and score its value, plus 0.1 for each extra trick: call 3 and take 5 for 3.2. Miss it and lose the value of your call.',
    difficultyNotes: 'Easy players call loosely and play at random. Normal players play their winners and trump smartly. Hard players also draw trumps and save big cards once their call is made.',
    tips: [
      'Call low rather than high. Missing by one trick costs your whole call.',
      'Aces and the top spades are your surest tricks.',
      'Empty a short side suit early, so you can trump when it is led again.',
    ],
  },
  achievements: [
    ['win', 'Table Champion', 'Have the top score after five rounds.', 1, '🏆', 30],
    ['exact', 'Spot On', 'Take exactly your call 3 times.', 3, '🎯', 20],
    ['big', 'Big Caller', 'Make a call of 7 or more.', 1, '📣', 30],
    ['clean', 'Never Broken', 'Make your call in all five rounds of a game.', 1, '🛡️', 40],
    ['hard', 'Call Break Master', 'Win on Hard.', 1, '👑', 50],
  ],
  load: () => import('./CallBreakGame'),
});
