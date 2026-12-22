import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'durak',
  title: 'Durak',
  category: 'card',
  difficulty: 'medium',
  icon: '🃏',
  tags: ['cards', 'attack and defend', 'trumps', 'russian', 'vs computer', 'classic', '36 cards'],
  multiplayer: 'vs-ai',
  short: 'The famous Russian card game of attack and defence. Beat every card thrown at you or take them all, and do not be the last one holding cards.',
  full: 'Durak is the most popular card game in Russia and much of Eastern Europe, and its name means “fool”: the last player still holding cards at the end is the durak. It uses 36 cards, six to ace, and the card under the stock sets the trump suit. The attacker leads a card and the defender must beat it with a higher card of the same suit or any trump. The attacker can keep adding cards of ranks already on the table, up to six, and the defender must beat each one. Beat them all and the cards are thrown away and you attack next; give up and you must take every card on the table. Everyone draws back up to six while the stock lasts. Play head to head against the computer. More card battles: [War](game:war-card), [Crazy Eights](game:crazy-eights) and the other [card games vs computer](hub:card-games-vs-computer).',
  minutes: 8,
  controls: {
    keyboard: ['Tab to a card and press Enter to play it; Tab to Take or Done'],
    mouse: ['Click a card to attack or defend; click Take or Done'],
    touch: ['Tap a card to attack or defend; tap Take or Done'],
  },
  instructions: {
    objective: 'Get rid of all your cards once the stock is empty, so the computer is left as the durak.',
    howToPlay: [
      'The player with the lowest trump attacks first by playing any card.',
      'The defender beats it with a higher card of the same suit, or with any trump if it is not a trump.',
      'The attacker may add more cards of ranks already on the table, up to six in a bout.',
      'If the defender beats everything, the cards are discarded and the defender attacks next.',
      'If the defender takes, they pick up every card on the table and the same player attacks again.',
      'After each bout both players draw back up to six cards, attacker first.',
    ],
    scoring: 'A win is worth 500 plus 25 for each card the computer still holds. A draw is worth 200.',
    difficultyNotes: 'Easy plays and defends almost at random. Normal attacks with low cards and saves trumps. Hard also adds trumps late and keeps big trumps for when they matter.',
    tips: [
      'Lead your lowest non-trump cards early.',
      'Do not waste a big trump on a small card while the stock is still full; sometimes taking is cheaper.',
      'Once the stock is empty, count the trumps that are left.',
    ],
    touchNotes: ['When a card can beat more than one card on the table, tap it and then tap the card to beat.'],
  },
  achievements: [
    ['win', 'Not the Fool', 'Beat the computer.', 1, '🃏', 15],
    ['defend', 'Solid Defence', 'Beat off 5 attacks in one game.', 5, '🛡️', 20],
    ['clean', 'Untouched', 'Win without ever taking the cards.', 1, '🧤', 40],
    ['hard', 'Grandmaster of Durak', 'Win on Hard.', 1, '👑', 50],
  ],
  load: () => import('./DurakGame'),
});
