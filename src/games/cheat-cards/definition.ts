import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'cheat-cards',
  title: 'Cheat',
  category: 'card',
  difficulty: 'easy',
  icon: '🤥',
  tags: ['cards', 'bluff', 'i doubt it', 'party', 'vs computer', 'classic', 'shedding'],
  multiplayer: 'vs-ai',
  short: 'Put cards face down and claim they are the next rank. Tell the truth or bluff, and call “Cheat!” when you think a rival is lying.',
  full: 'Cheat, also known as Bluff or I Doubt It, is the party card game of bold faces and sharp ears. The whole deck is dealt between you and three computer players. Players take turns putting one to four cards face down on the pile and announcing them as the next rank in order: Aces, then 2s, then 3s, all the way to Kings and round again. You must claim the right rank, but nobody can see what you really put down. After every play anyone can call “Cheat!” If the cards were not what was claimed, the liar picks up the whole pile; if they were honest, the caller does. The first to get rid of every card wins. More bluffing: [Liar\'s Dice](game:liars-dice) and [Poker vs Computer](game:poker-vs-computer), or the other [card games vs computer](hub:card-games-vs-computer).',
  minutes: 8,
  controls: {
    keyboard: ['Tab to cards and press Enter to pick them, then press Play'],
    mouse: ['Click 1 to 4 cards, then Play; click Cheat! or I believe it after a rival plays'],
    touch: ['Tap 1 to 4 cards, then Play; tap Cheat! or I believe it after a rival plays'],
  },
  instructions: {
    objective: 'Be the first player with no cards left.',
    howToPlay: [
      'The rank to play goes up by one each turn, from Aces to Kings and then back to Aces.',
      'On your turn, pick one to four cards and play them face down as that rank.',
      'You may play other cards and pretend. That is the bluff.',
      'After each play, players may call “Cheat!” The cards are turned over.',
      'If any card was not the claimed rank, the player who put them down takes the pile. If all were honest, the caller takes it.',
    ],
    scoring: 'Winning is worth 600 plus 5 for every card your rivals still hold. Otherwise you score 5 for every card you got rid of.',
    difficultyNotes: 'Easy rivals call at random. Normal rivals count the cards they hold. Hard rivals call more often and sometimes slip an extra card in with honest plays.',
    tips: [
      'If you hold three of a rank and someone claims two, they are lying.',
      'Bluff with cards whose rank will not come round for a while.',
      'Calling is risky when the pile is big: if you are wrong, it is yours.',
    ],
    touchNotes: ['Picked cards lift up; tap a card again to put it back.'],
  },
  achievements: [
    ['win', 'Poker Face', 'Win a game.', 1, '🤥', 10],
    ['caught', 'Lie Detector', 'Catch 3 bluffs in one game.', 3, '🔍', 20],
    ['bluffs', 'Smooth Talker', 'Bluff 8 times in one game.', 8, '😇', 20],
    ['clean', 'Never Caught', 'Win without ever taking the pile.', 1, '🧼', 40],
    ['hard', 'Master of Lies', 'Win on Hard.', 1, '👑', 45],
  ],
  load: () => import('./CheatGame'),
});
