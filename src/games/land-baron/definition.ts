import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'land-baron',
  title: 'Land Baron',
  category: 'strategy',
  difficulty: 'medium',
  icon: '🏘️',
  tags: ['property', 'board game', 'dice', 'trading', 'money', 'family', 'vs computer', 'landlord'],
  difficultyPicker: 'toolbar',
  short: 'Roll the dice, buy streets, collect rent and build houses. Outlast or out-earn the computer landlords in this classic property board game.',
  full: 'Land Baron is a property board game in the tradition of the classic landlord games from the early 1900s. Roll two dice and move round a 24-square town. Land on an empty street or transport line and you may buy it; land on someone else’s and you pay them rent. Own both streets of a colour and the rent doubles, and you can build up to three houses on each for much bigger rents. Fortune cards bring surprise gifts and bills, the Toll Road costs 100, the Village Fair pays 100 and a Traffic Jam makes you miss a turn. Run out of money and your houses and streets are sold to the bank; if that is not enough, you are bankrupt. The last landlord standing wins, or the richest after 20 rounds. For more family board games try [Ludo](game:ludo) and [Snakes and Ladders](game:snakes-and-ladders), or browse the [business and tycoon games](hub:tycoon-games).',
  minutes: 15,
  controls: {
    keyboard: ['Tab and Enter to press Roll, Buy, Build and End turn'],
    mouse: ['Click Roll, then Buy or Skip, build houses, and End turn', 'Click a square to see its details'],
    touch: ['Tap Roll, then Buy or Skip, build houses, and End turn', 'Tap a square to see its details'],
  },
  instructions: {
    objective: 'Be the last player not bankrupt, or have the highest net worth (cash, streets and houses) after 20 rounds.',
    howToPlay: [
      'Press Roll to throw two dice and move round the board.',
      'On an empty street or transport line you may buy it for its price, or skip it.',
      'On someone else’s property you pay rent automatically.',
      'Own both streets of a colour to double their rent and to build houses (up to 3 each, built evenly).',
      'Passing Start pays 200. Fortune squares draw a card, the Toll Road costs 100, the Village Fair pays 100 and the Traffic Jam skips your next turn.',
      'If you cannot pay, houses and then streets are sold to the bank at half price. If that is still not enough, you are bankrupt.',
    ],
    scoring: 'Your score is your final net worth: cash plus the price of your streets and houses.',
    difficultyNotes: 'Easy has two careful landlords who often pass on deals. Normal has three. Hard landlords also buy to block your colour sets and build sooner.',
    tips: [
      'Transport lines pay rent whether or not they are a set, so they are a steady earner.',
      'The cheap streets near Start are landed on often. A full set with houses there pays back quickly.',
      'Keep some cash for rent. Being forced to sell to the bank only gets you half price.',
    ],
  },
  achievements: [
    ['first', 'First Deed', 'Win a game of Land Baron.', 1, '🏘️', 25],
    ['set', 'Full Set', 'Own both streets of a colour.', 1, '🎨', 15],
    ['three', 'Busy Builder', 'Build three houses on one street.', 1, '🏗️', 30],
    ['tycoon', 'Tycoon', 'Finish with a net worth of 4,000 or more.', 1, '💰', 60],
    ['hard', 'Property Mogul', 'Win on Hard.', 1, '👑', 80],
  ],
  load: () => import('./LandBaronGame'),
});
