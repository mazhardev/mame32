import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'farkle',
  title: 'Farkle',
  category: 'board',
  difficulty: 'easy',
  icon: '🎲',
  tags: ['dice', 'push your luck', 'six dice', 'classic', 'vs computer', 'two-player', 'risk'],
  multiplayer: 'local-multiplayer',
  short: 'Roll six dice, set aside the ones that score and decide: bank your points or push your luck. Roll nothing that scores and you Farkle!',
  full: 'Farkle is a classic push your luck dice game played around kitchen tables everywhere. Roll six dice, set aside at least one scoring die, then choose: bank the points from this turn, or roll the dice that are left for more. Ones and fives score on their own, three or more of a kind score big, and a straight or three pairs with six dice is worth 1,500. But if a roll has nothing that scores, that is a Farkle and every point from the turn is lost. Use all six dice and you get hot dice: roll all six again and keep building. The first player to reach 5,000 triggers the last turn; the other player gets one chance to beat it. Play the computer or a friend. More dice and luck games: [Yacht Dice](game:yacht-dice), [Liar\'s Dice](game:liars-dice) and [Higher or Lower](game:higher-or-lower), or the [family board games](hub:family-board-games).',
  minutes: 10,
  controls: {
    keyboard: ['Tab to the dice and buttons, Enter or Space to choose'],
    mouse: ['Click scoring dice to select them, then Keep and roll or Bank'],
    touch: ['Tap scoring dice to select them, then Keep and roll or Bank'],
  },
  instructions: {
    objective: 'Be the first to bank 5,000 points, and stay ahead after the last turn.',
    howToPlay: [
      'Roll all six dice.',
      'Tap the dice you want to score. Every selected die must be part of a score.',
      'Keep and roll sets them aside and rolls the rest; Bank adds the turn to your total.',
      'A roll with nothing that scores is a Farkle: the turn ends and its points are lost.',
      'Score with all six dice and you have hot dice: all six roll again.',
      'When someone reaches 5,000, the other player gets one last turn.',
    ],
    scoring: 'One: 100. Five: 50. Three of a kind: 100 × the face (three ones: 1,000). Four, five or six of a kind: 1,000, 2,000 or 3,000. Straight 1 to 6 or three pairs: 1,500. Two triplets: 2,500. Four of a kind plus a pair: 1,500. A win against the computer adds 1,000 to your score.',
    difficultyNotes: 'Easy banks at random moments. Normal banks at sensible totals. Hard weighs the risk of every roll and takes chances when it is behind.',
    tips: [
      'With one or two dice left, banking is usually wise.',
      'Setting aside only one 1 or 5 keeps more dice for the next roll.',
      'Hot dice are worth chasing when three or fewer dice are left and they all score.',
    ],
    touchNotes: ['Selected dice lift up with a yellow border; faded dice were set aside earlier this turn.'],
  },
  achievements: [
    ['win', 'Bank On It', 'Beat the computer.', 1, '🎲', 10],
    ['hot', 'Hot Dice', 'Score with all six dice and roll them again.', 1, '🔥', 15],
    ['turn', 'Big Turn', 'Bank 1,500 points in one turn against the computer.', 1500, '💰', 25],
    ['clean', 'No Farkles', 'Beat the computer without a single Farkle.', 1, '🍀', 35],
    ['hard', 'Risk Master', 'Beat the computer on Hard.', 1, '👑', 45],
  ],
  load: () => import('./FarkleGame'),
});
