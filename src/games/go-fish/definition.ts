import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'go-fish',
  title: 'Go Fish',
  category: 'card',
  difficulty: 'easy',
  icon: '🐟',
  tags: ['cards', 'kids', 'family', 'books', 'memory', 'vs computer', 'classic'],
  multiplayer: 'vs-ai',
  short: 'Ask the other players for cards to collect books of four. If they have none, go fish! The player with the most books wins.',
  full: 'Go Fish is the card game most of us learned first. You and three computer players get five cards each, and the rest of the deck is the pond. On your turn, pick a rank you hold and ask another player for it. If they have any, they must hand them all over and you ask again. If not, they say go fish and you draw from the pond; draw the card you asked for and you go again. Collect all four cards of a rank to lay down a book. When all thirteen books are made, whoever has the most wins. The computer players listen to every question, so pay attention to what they ask for too. More friendly card games: [Crazy Eights](game:crazy-eights), [War](game:war-card) and the [card games vs computer](hub:card-games-vs-computer).',
  minutes: 6,
  controls: {
    keyboard: ['Tab to a card and press Enter, then choose whom to ask'],
    mouse: ['Click a card to choose its rank, then click a player to ask'],
    touch: ['Tap a card to choose its rank, then tap a player to ask'],
  },
  instructions: {
    objective: 'Collect the most books. A book is all four cards of one rank.',
    howToPlay: [
      'On your turn, tap a card to choose its rank. You may only ask for ranks you hold.',
      'Tap a player to ask them for that rank.',
      'If they have it, they give you every card of that rank and you go again.',
      'If not, you go fish: draw a card. If it is the rank you asked for, go again; if not, the turn passes.',
      'Four of a kind is laid down as a book at once.',
      'If your hand runs out, you draw a card from the pond.',
    ],
    scoring: '50 points for each book you make, plus 300 for winning.',
    difficultyNotes: 'Easy players forget what others asked for. Normal players remember some. Hard players remember everything and ask the player with the most cards.',
    tips: [
      'When someone asks for a rank, they hold it. Ask them for it later.',
      'Asking for a rank you hold three of gives the best chance of a book.',
      'Cards you were given are known to everyone, so expect to be asked for them.',
    ],
    touchNotes: ['After choosing a rank, tap a player or one of the Ask buttons.'],
  },
  achievements: [
    ['win', 'Big Catch', 'Win a game.', 1, '🐟', 10],
    ['books', 'Bookworm', 'Make 5 books in one game.', 5, '📚', 15],
    ['streak', 'On a Roll', 'Get cards 4 times in a row in one turn.', 4, '🎣', 20],
    ['seven', 'Majority', 'Win with 7 or more books.', 1, '🏆', 30],
    ['hard', 'Card Shark', 'Win on Hard.', 1, '🦈', 45],
  ],
  load: () => import('./GoFishGame'),
});
