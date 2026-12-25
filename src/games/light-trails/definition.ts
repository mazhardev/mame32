import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'light-trails',
  title: 'Light Trails',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🏍️',
  tags: ['light bikes', 'neon', 'trails', 'two-player', 'versus', 'vs computer', 'reflex', 'retro'],
  short: 'Ride a neon light bike that leaves a wall behind it. Trap your rivals and make them crash first. Play the computer or a friend on one device.',
  full: 'Light Trails is a neon arena duel in the style of the famous light cycle games. Every bike leaves a solid wall of light behind it as it races across the grid. You can only turn left or right, never stop, and any wall or trail you touch ends your ride. Cut in front of your rivals, box them into a corner and keep the most open space for yourself. Play against one, two or three computer riders that read the board and fight for room, or challenge a friend on the same keyboard or screen. The first to win three rounds takes the match. For more two player fun try [Tank Battle](game:tank-battle) and [Air Hockey](game:air-hockey), or see all the [games against the computer](hub:games-against-computer).',
  minutes: 4,
  multiplayer: 'local-multiplayer',
  controls: {
    keyboard: ['Arrow keys or WASD steer (vs computer)', 'Two players: Player 1 uses WASD, Player 2 the arrow keys', 'Press 1 or 2 on the menu to choose a mode'],
    mouse: ['Click a mode on the menu'],
    touch: ['Use the arrow pad to steer', 'Two players: tap your half of the screen, top to turn left and bottom to turn right'],
  },
  instructions: {
    objective: 'Be the last bike riding. Win three rounds to take the match.',
    howToPlay: [
      'Choose vs Computer or 2 Players.',
      'Your bike always moves forward and leaves a trail of light.',
      'Turn left or right to steer. You cannot turn straight back.',
      'Hitting the arena wall or any trail, your own included, knocks you out of the round.',
      'Against the computer, you win a round by outlasting every computer rider. If you crash first, the computer gets the point.',
      'Two bikes meeting head on both crash.',
    ],
    scoring: 'Against the computer, each round you win scores 100 plus half the cells you rode. Winning the match adds 300.',
    difficultyNotes: 'Easy has one careless rider. Normal has two riders that look for open space. Hard has three quicker riders that try to cut you off.',
    tips: [
      'Do not ride along your own trail into a dead end. Keep an exit open.',
      'Use the countdown to set your first turn.',
      'Riding parallel to a rival and then turning in front of them is the classic trap.',
    ],
    touchNotes: ['The pad buttons turn your bike to face that direction.'],
  },
  achievements: [
    ['round', 'First Light', 'Win a round against the computer.', 1, '🏍️', 10],
    ['match', 'Grid Champion', 'Win a match against the computer.', 1, '🏆', 30],
    ['flawless', 'Flawless', 'Win a match without losing a round.', 1, '✨', 40],
    ['distance', 'Long Ride', 'Ride 600 cells in one match.', 600, '🛣️', 25],
    ['hard', 'Neon Legend', 'Win a match on Hard.', 1, '👑', 60],
  ],
  load: () => import('./LightTrailsGame'),
});
