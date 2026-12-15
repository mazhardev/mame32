import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'rope-tug',
  title: 'Rope Tug',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🪢',
  tags: ['tug of war', 'button mash', 'two-player', 'party', 'tapping', 'vs computer', 'same device'],
  multiplayer: 'local-multiplayer',
  short: 'A tapping tug of war. Mash your button to pull the rope and hit the HEAVE call for a huge yank. Play the computer or a friend on one device.',
  full: 'Rope Tug is a fast tapping party game. Your team pulls every time you tap, so tap as fast as you can to drag the flag toward your side. Every few seconds the crowd shouts HEAVE!, and one well timed tap in that moment pulls far harder than any amount of mashing. Pull the flag past your white line to win the round, and win two rounds to take the match. Beat ten teams from the Sleepy Sloths to the Unbreakables, or pick two players and challenge a friend on the same phone or keyboard. If you like quick head to head games, try [Sumo Shove](game:sumo-shove) or the whole [2 player games](hub:2-player-games) list.',
  minutes: 4,
  hasLevels: true,
  controls: {
    keyboard: ['A or Space: Blue pulls', 'L or Enter: Red pulls', '1 or 2 to pick a mode'],
    mouse: ['Click as fast as you can to pull'],
    touch: ['Tap to pull; in two player mode Blue taps the left side and Red the right'],
  },
  instructions: {
    objective: 'Pull the flag past your white line. Win two rounds to win a match.',
    howToPlay: [
      'Each tap pulls the rope toward your side.',
      'When HEAVE! flashes, tap once straight away for a much bigger pull.',
      'If the round clock runs out, the side the flag is on wins.',
    ],
    scoring: 'Each round you win is 60 points. Each match you win adds 150 plus 20 for each heart left.',
    difficultyNotes: 'Easy teams tap slowly and often miss the HEAVE call. Hard teams tap fast, catch most calls, and you get two hearts.',
    tips: [
      'A steady fast rhythm beats wild bursts. Taps that come too close together do not count.',
      'Watch the top of the screen for HEAVE! and be ready to tap.',
      'On a phone, tap with two fingers in turn.',
    ],
    touchNotes: ['In two player mode each player taps their own half of the screen.'],
  },
  achievements: [
    ['first', 'First Pull', 'Win your first match.', 1, '🪢', 10],
    ['heaves', 'Heave Ho', 'Catch 20 HEAVE calls in one run.', 20, '💪', 25],
    ['all', 'Tug Champions', 'Beat all ten teams.', 1, '🏆', 40],
    ['hard', 'Iron Arms', 'Beat all ten on Hard.', 1, '👑', 80],
  ],
  load: () => import('./RopeTugGame'),
});
