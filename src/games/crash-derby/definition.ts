import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'crash-derby',
  title: 'Crash Derby',
  category: 'racing',
  difficulty: 'medium',
  icon: '💥',
  tags: ['demolition derby', 'cars', 'smash', 'arena', 'vs computer', 'ai'],
  multiplayer: 'vs-ai',
  short: 'A top down demolition derby. Ram rival cars in the side, keep your armoured bumper facing danger, and be the last car still running.',
  full: 'Crash Derby is a messy top down car brawl. Drop into an arena full of computer drivers and start smashing. Your front bumper is armoured, so a hit nose first into a rival’s door does big damage while you barely feel it, but a hit in your own side hurts. Tap the ram button for a burst of speed, grab wrenches to repair, and let the rivals wreck each other while you pick off the weakest. Win ten arenas, from the County Fair to the Grand Final, with more cars and more obstacles each time. For more car action try [Car Ball](game:car-ball), or see all [games against the computer](hub:games-against-computer).',
  minutes: 7,
  hasLevels: true,
  controls: {
    keyboard: ['Arrows or WASD: drive and steer', 'Down: brake and reverse', 'Space: ram'],
    mouse: ['Hold the mouse to drive toward it'],
    touch: ['Use the pad to drive, or hold a finger where you want to go', 'Tap Ram for a burst of speed'],
  },
  instructions: {
    objective: 'Be the last car running in each arena.',
    howToPlay: [
      'Drive into rival cars to damage them. Their health shows above each car.',
      'Your front bumper is armoured: hitting nose first hurts them more than you.',
      'Getting hit in the side or the back hurts you more.',
      'Ram gives a burst of speed, then needs a moment to charge.',
      'A wrench appears now and then and repairs whoever grabs it.',
      'If the clock runs out, the car with the most health left wins.',
    ],
    scoring: 'Every rival you finish off is 50 points. Winning an arena adds 100 plus your health left.',
    difficultyNotes: 'On Easy rivals mostly fight each other. On Hard they come after you more often and drive faster, and you get two hearts.',
    tips: [
      'Turn to face any car charging at you, so it hits your bumper and not your door.',
      'Let the rivals crash into each other, then finish off the weakest.',
      'Pillars are great for blocking a car that is chasing you.',
    ],
    touchNotes: ['Hold your finger ahead of the car to drive toward it.'],
  },
  achievements: [
    ['first', 'Survivor', 'Win your first arena.', 1, '💥', 10],
    ['knockouts', 'Wrecking Crew', 'Finish off 20 rivals in one run.', 20, '🔧', 25],
    ['all', 'Derby King', 'Win all ten arenas.', 1, '🏆', 40],
    ['hard', 'Iron Bumper', 'Win all ten on Hard.', 1, '👑', 80],
  ],
  load: () => import('./CrashDerbyGame'),
});
