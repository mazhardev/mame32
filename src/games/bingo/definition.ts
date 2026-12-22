import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'bingo',
  title: 'Bingo',
  category: 'casual',
  difficulty: 'easy',
  icon: '🎱',
  tags: ['bingo', 'tambola', 'housie', 'numbers', 'family', 'vs computer', 'classic', 'relaxing'],
  multiplayer: 'vs-ai',
  short: 'Classic 75-ball bingo against computer players. Mark the numbers as they are called and shout Bingo first: a line, four corners, then a full house.',
  full: 'Bingo is the number game played in halls, homes and community centres all over the world, also known as Tambola or Housie. Your card has 24 numbers under the letters B, I, N, G and O, with a free star in the middle. The caller draws a ball every few seconds; when its number is on your card, tap it to mark it. Complete the pattern and press BINGO before any of the computer players. A night has three rounds: any line (across, down or diagonal), the four corners, and finally a full house with every number marked. A false claim makes you wait two calls before you can claim again, and the rivals show how close they are. It is played with friendly computer players and no money at all. For more relaxed number fun, try [Spin the Wheel](game:spin-the-wheel), [Kids Counting](game:kids-counting) and the other [relaxing games](hub:relaxing-games).',
  minutes: 8,
  controls: {
    keyboard: ['Tab to a number and press Enter to mark it; Tab to BINGO'],
    mouse: ['Click called numbers to mark them, then click BINGO'],
    touch: ['Tap called numbers to mark them, then tap BINGO'],
  },
  instructions: {
    objective: 'Win at least two of the three rounds by completing the pattern first.',
    howToPlay: [
      'Press Start. A new ball is called every few seconds.',
      'When the called number is on your card, tap it to mark it. You can only mark numbers that have been called.',
      'Round 1: any full line. Round 2: the four corners. Round 3: every number on a card.',
      'When you have the pattern, press BINGO. The first good claim wins the round.',
      'A wrong claim means you wait two calls before claiming again.',
    ],
    scoring: 'A line is worth 200, four corners 300 and a full house 500, plus a bonus for winning in fewer calls.',
    difficultyNotes: 'Easy: one card, three rivals who are slow to claim and slow calls. Normal: two cards each and quicker calls. Hard: three cards to watch, rivals who claim at once and fast calls.',
    tips: [
      'Look at the letter first: it tells you which column to check.',
      'Watch the rivals: when one has 1 to go, be ready to press BINGO.',
      'With several cards, scan each column of every card for the number.',
    ],
    touchNotes: ['Tap a marked number again to unmark it if you made a mistake.'],
  },
  achievements: [
    ['first', 'Eyes Down', 'Win a round.', 1, '🎱', 10],
    ['win', 'Bingo Night', 'Win two of the three rounds.', 1, '🎉', 20],
    ['full', 'Full House', 'Win the full house round.', 1, '🏠', 25],
    ['sweep', 'Clean Sweep', 'Win all three rounds in one night.', 1, '🧹', 40],
    ['hard', 'Lightning Dabber', 'Win a bingo night on Hard.', 1, '⚡', 50],
  ],
  load: () => import('./BingoGame'),
});
