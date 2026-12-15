import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'card-crawl',
  title: 'Card Crawl',
  category: 'card',
  difficulty: 'hard',
  icon: '🗡️',
  tags: ['deckbuilder', 'roguelike', 'dungeon', 'strategy', 'turn based', 'cards', 'rpg'],
  short: 'Build a deck of attack and defence cards as you fight down ten dungeon floors to the Warden. A turn based deckbuilder in quick sessions.',
  full: 'Card Crawl is a turn based deckbuilder. You start with a small deck of Slash and Brace cards and fight your way down ten floors, from a cave rat to the Dungeon Warden. Each turn you draw five cards and get three energy to spend. The foe shows what it will do next, so you can block an attack before it lands or go all in while it guards. Win a fight and pick one of three new cards: heavy swings, poison darts, flurries, walls and battle cries. Your health carries over between floors, so every choice counts. More card games: [Poker vs Computer](game:poker-vs-computer) and [Hand Rush](game:hand-rush), or browse more [card games](cat:card).',
  minutes: 20,
  hasLevels: true,
  controls: {
    keyboard: ['1 to 8: play a card', 'E or Space: end the turn', 'On the reward screen: 1 to 3 to pick, 0 to skip'],
    mouse: ['Click a card to play it', 'Click End turn'],
    touch: ['Tap a card to play it', 'Tap End turn'],
  },
  instructions: {
    objective: 'Defeat the foe on all ten floors, ending with the Dungeon Warden.',
    howToPlay: [
      'Each turn you get 3 energy and draw 5 cards. The number in the corner of a card is its cost.',
      'Red cards attack, blue cards protect or help, purple cards make you stronger for the fight.',
      'The bubble above the foe shows its next move. Block soaks up its hits this turn.',
      'After a win, add one of three cards to your deck, or skip. You heal a little between floors.',
    ],
    scoring: 'Your result shows the floors cleared, the damage you took and your biggest single hit.',
    difficultyNotes: 'Easy gives you more health and healing and weaker foes. Normal is the standard climb. Hard gives less health and tougher foes.',
    tips: [
      'Block only as much as you need. Extra block is lost at the end of your turn.',
      'Poison keeps hurting the foe every turn and ignores its block.',
      'A lean deck draws its best cards more often. Skipping a weak reward is fine.',
    ],
    touchNotes: ['Cards you cannot afford look grey.'],
  },
  achievements: [
    ['first', 'First Floor', 'Win your first fight.', 1, '🗡️', 10],
    ['big', 'Heavy Hitter', 'Deal 25 damage with one hit.', 25, '💥', 25],
    ['all', 'Warden Slayer', 'Defeat the Dungeon Warden.', 1, '👑', 40],
    ['hard', 'Deep Delver', 'Defeat the Warden on Hard.', 1, '🏆', 80],
  ],
  load: () => import('./CardCrawlGame'),
});
