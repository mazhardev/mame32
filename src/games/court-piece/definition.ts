import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'court-piece',
  title: 'Court Piece',
  category: 'card',
  difficulty: 'medium',
  icon: '♠️',
  tags: ['cards', 'rang', 'rung', 'trick-taking', 'trumps', 'partners', 'pakistan', 'india', 'vs computer'],
  multiplayer: 'vs-ai',
  short: 'The trump card game loved across Pakistan and India. Team up with your partner, name trumps from five cards and win seven tricks first.',
  full: 'Court Piece, also called Rang or Rung, is the favourite card game of homes, hostels and offices across Pakistan and India. Four players sit in two teams, and you partner the computer player sitting opposite you. Each hand, the caller looks at their first five cards and names the trump suit before the rest are dealt. Everyone must follow the suit that was led if they can; the highest trump wins the trick, or if no trump was played, the highest card of the suit led. The first team to win seven tricks wins the hand. Win the first seven in a row and you can play on for a Court: all thirteen tricks for three points. Beating the callers earns two points. First team to five points wins. More trick-taking games: [Spades](game:spades) and [Hearts](game:hearts), or the other [card games vs computer](hub:card-games-vs-computer).',
  minutes: 12,
  controls: {
    keyboard: ['Tab to a card and press Enter to play it'],
    mouse: ['Click a suit to name trumps; click a card to play it'],
    touch: ['Tap a suit to name trumps; tap a card to play it'],
  },
  instructions: {
    objective: 'Your team (you and North) must reach five points before West and East.',
    howToPlay: [
      'The caller gets five cards first and names the trump suit. The caller changes every hand.',
      'Then everyone gets the rest of their cards: thirteen each.',
      'The caller leads the first trick. Follow the suit led if you can; if not, play any card, a trump to win.',
      'The highest trump wins the trick, otherwise the highest card of the suit led. The winner leads next.',
      'The first team to seven tricks wins the hand, unless they won all seven so far: then play goes on for a Court.',
    ],
    scoring: 'A hand is worth 1 point, 2 if the team that did not call wins it, and 3 for a Court (all 13 tricks). Your score is 100 per point, 200 per Court and 400 for winning the game.',
    difficultyNotes: 'Easy partners and rivals often play a random legal card. Normal players win tricks cheaply and help their partner. Hard players also pull out trumps when they hold the best one.',
    tips: [
      'Name the suit you hold most of; high cards in it are a bonus.',
      'If your partner is already winning the trick, play your lowest card.',
      'Count the trumps that have gone: once they are out, your aces are safe.',
    ],
    touchNotes: ['Cards you cannot play are dimmed.'],
  },
  achievements: [
    ['hand', 'First Hand', 'Win a hand with your partner.', 1, '♠️', 10],
    ['win', 'Team Victory', 'Win a game to five points.', 1, '🤝', 20],
    ['steal', 'Stolen Hand', 'Win a hand when the other team called trumps.', 1, '🦊', 20],
    ['court', 'Court!', 'Win all thirteen tricks in a hand.', 1, '👑', 60],
    ['hard', 'Rang Master', 'Win a game on Hard.', 1, '🏆', 50],
  ],
  load: () => import('./CourtPieceGame'),
});
