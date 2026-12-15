import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'hand-rush',
  title: 'Hand Rush',
  category: 'card',
  difficulty: 'medium',
  icon: '🃏',
  tags: ['poker hands', 'roguelike', 'deckbuilder', 'cards', 'charms', 'strategy', 'score'],
  short: 'Play poker hands for chips and mult, collect power charms, and beat twelve tables with growing targets.',
  full: 'Hand Rush is a poker hand roguelike. Each table sets a target score. You hold eight cards and choose up to five to play as a poker hand: a pair, a flush, a full house and so on. Every hand has base chips and a multiplier, the cards you score add more chips, and the total is chips times mult. You only get a few hands and discards per table, so throw away weak cards to chase a big hand. After each table you pick one of three charms that bend the rules in your favour, such as extra mult for pairs or bonus chips for diamonds. Build a combo that keeps up with twelve rising targets. New to poker hands? Learn them in [Poker vs Computer](game:poker-vs-computer), or play more [card games](cat:card).',
  minutes: 15,
  hasLevels: true,
  controls: {
    keyboard: ['Left and right arrows: choose a card', 'Up or down arrow: pick or drop the card', 'Space or Enter: play the hand', 'X or Shift: discard the picked cards'],
    mouse: ['Click cards to pick them', 'Click Play hand or Discard'],
    touch: ['Tap cards to pick them', 'Tap Play hand or Discard'],
  },
  instructions: {
    objective: 'Reach the target score at all twelve tables before your hands run out.',
    howToPlay: [
      'Pick one to five cards from your hand of eight.',
      'Play hand scores them as the best poker hand they make. Discard swaps them for new cards without scoring.',
      'Score = chips × mult. The hand type gives base chips and mult, and each scoring card adds its value in chips.',
      'Reach the table target to move on, and pick one of three charms.',
      'You can hold five charms. A sixth swaps out your oldest one.',
      'If you run out of hands below the target, the run ends.',
    ],
    scoring: 'Your score is every hand you play added up, plus 50 for each hand you had left when you beat a table.',
    difficultyNotes: 'Easy gives five hands and lower targets. Normal gives four hands and three discards. Hard gives four hands, two discards and higher targets.',
    tips: [
      'Mult grows faster than chips. Charms that add mult are strong early.',
      'Hold four cards of one suit and discard the rest to chase a flush.',
      'Pairs show up all the time, so charms that reward pairs pay off often.',
      'The preview above your hand shows exactly what a play will score.',
    ],
    touchNotes: ['Tap a card to raise it, tap again to lower it.'],
  },
  achievements: [
    ['first', 'Ante Up', 'Beat your first table.', 1, '🃏', 10],
    ['big', 'Big Hand', 'Score 2,000 with one hand.', 2000, '💥', 20],
    ['kinds', 'Full Repertoire', 'Play 7 different hand types in one run.', 7, '📚', 25],
    ['levels', 'High Roller', 'Beat 8 tables in one run.', 8, '🎰', 30],
    ['all', 'House Breaker', 'Beat all 12 tables.', 1, '🏆', 50],
    ['hard', 'Card Shark', 'Beat all 12 tables on Hard.', 1, '👑', 100],
  ],
  load: () => import('./HandRushGame'),
});
