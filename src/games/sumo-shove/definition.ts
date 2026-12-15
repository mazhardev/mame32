import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'sumo-shove',
  title: 'Sumo Shove',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🍙',
  tags: ['sumo', 'one button', 'two-player', 'party', 'push', 'vs computer', 'same device'],
  multiplayer: 'local-multiplayer',
  short: 'A one button sumo party game. Time your shove as you turn and push the other wrestler out of the ring. Play the computer or a friend on one device.',
  full: 'Sumo Shove is a silly one button party game. Each wrestler slowly turns on the spot, and pressing your button sends them charging the way their arrow points. Time it right to slam into your rival and send them out of the ring; time it wrong and you might run yourself out. Late in each round the ring starts to shrink, so nobody can hide. Fight your way through ten computer wrestlers, or pick two players and battle a friend on the same phone or keyboard. More quick head to head fun is in [Rope Tug](game:rope-tug) and the [2 player games](hub:2-player-games) list.',
  minutes: 5,
  hasLevels: true,
  controls: {
    keyboard: ['A or Space: Blue shoves', 'L or Enter: Red shoves', '1 or 2 to pick a mode'],
    mouse: ['Click to shove'],
    touch: ['Tap to shove; in two player mode Blue taps the left side and Red the right'],
  },
  instructions: {
    objective: 'Push the other wrestler out of the ring. Win two rounds to win a bout.',
    howToPlay: [
      'Your wrestler turns on the spot all the time.',
      'Press your button to charge the way the arrow points. Each shove flips the way you turn.',
      'Crash into the rival to push them back. The first one out of the ring loses the round.',
      'After a few seconds the ring starts to shrink.',
    ],
    scoring: 'Each round you win is 60 points. Each bout you win adds 150 plus 20 for each heart left.',
    difficultyNotes: 'Easy rivals are light and slow to react. Normal rivals shove sooner. Hard rivals aim well, react fast and you get two hearts.',
    tips: [
      'Wait until the arrow is right on your rival before you shove.',
      'Near the edge, turn to face the middle and shove back in.',
      'A rival who has just shoved needs a moment before the next one.',
    ],
    touchNotes: ['In two player mode each player taps their own half of the screen.'],
  },
  achievements: [
    ['first', 'First Bout', 'Win your first bout.', 1, '🍙', 10],
    ['rounds', 'Ring Ruler', 'Win 15 rounds in one run.', 15, '💪', 25],
    ['all', 'Grand Champion', 'Beat all ten computer wrestlers.', 1, '🏆', 40],
    ['hard', 'Yokozuna Spirit', 'Beat all ten on Hard.', 1, '👑', 80],
  ],
  load: () => import('./SumoShoveGame'),
});
