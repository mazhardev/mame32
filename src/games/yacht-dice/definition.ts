import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'yacht-dice',
  title: 'Yacht Dice',
  category: 'board',
  difficulty: 'easy',
  icon: '🎲',
  tags: ['dice', 'five dice', 'score card', 'full house', 'straight', 'classic', 'vs computer', 'two-player'],
  multiplayer: 'local-multiplayer',
  short: 'The classic five dice score card game. Roll up to three times, keep the dice you like and fill thirteen boxes, from Ones to a Yacht.',
  full: 'Yacht Dice is the classic five dice game behind many famous family dice games. Each turn you roll five dice up to three times, keeping any dice you like between rolls, and then write the result in one of thirteen boxes on your score card. The top half counts ones to sixes, and 63 or more there earns a 35 point bonus. The bottom half wants patterns: three or four of a kind, a full house, small and large straights, Chance, and the Yacht itself, all five dice the same, for 50 points. Every box can be used only once, so sometimes you have to write a zero. Play against a computer that weighs every way to keep its dice, or pass the device around for two players. For more dice games, try [Ludo](game:ludo) and [Backgammon](game:backgammon), or the other [family board games](hub:family-board-games).',
  minutes: 10,
  controls: {
    keyboard: ['Tab to the dice and boxes, Enter or Space to choose'],
    mouse: ['Click Roll, click dice to keep them, click a box to score'],
    touch: ['Tap Roll, tap dice to keep them, tap a box to score'],
  },
  instructions: {
    objective: 'Finish your score card with a higher total than your opponent.',
    howToPlay: [
      'Press Roll. You may roll up to three times in a turn.',
      'Between rolls, tap dice to keep them. Kept dice lift up and are not rolled.',
      'Tap an empty box on your score card to score the dice there. Each box takes one turn.',
      'The game ends when both score cards are full.',
    ],
    scoring:
      'Ones to Sixes: add up that face. 63 or more in those six boxes adds 35. Three or four of a kind and Chance: the sum of all dice. Full house 25, small straight (four in a row) 30, large straight (five in a row) 40, Yacht (five of a kind) 50, and every extra Yacht after a scored 50 adds 100. Against the computer a win adds 100 to your score.',
    difficultyNotes: 'The computer keeps dice better as the difficulty goes up. On Hard it weighs every way of keeping its dice before each roll.',
    tips: [
      'Try for three of each face in the top half: that is exactly 63.',
      'Chance is a safety box for a bad last roll.',
      'Late in the game, put a bad roll in a box you were unlikely to fill, such as Yacht or Ones.',
    ],
    touchNotes: ['The score card shows what each empty box would score before you tap it.'],
  },
  achievements: [
    ['win', 'Fair Winds', 'Beat the computer.', 1, '🎲', 10],
    ['yacht', 'Yacht!', 'Roll five of a kind and score it against the computer.', 1, '⛵', 20],
    ['bonus', 'Top Half Hero', 'Earn the 35 point bonus against the computer.', 1, '➕', 20],
    ['score', 'Two Hundred Club', 'Score 200 in a game against the computer.', 200, '💯', 25],
    ['big', 'High Roller', 'Score 300 in a game against the computer.', 300, '🌟', 50],
    ['hard', 'Captain', 'Beat the computer on Hard.', 1, '👑', 40],
  ],
  load: () => import('./YachtDiceGame'),
});
