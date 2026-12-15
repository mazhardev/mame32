import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'pin-drop-rescue',
  title: 'Pin Drop Rescue',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '📌',
  tags: ['pull the pin', 'physics', 'lava', 'water', 'gold', 'treasure', 'logic', 'levels'],
  short: 'Pull pins in the right order so gold pours down to the explorer while water cools the lava into stone.',
  full: 'Pin Drop Rescue is a pull the pin physics puzzle. An explorer waits at the bottom of an old tower full of chambers. Metal pins hold back gold, water and glowing lava. Tap a pin to slide it out and everything above it pours down. Gold should reach the explorer, but lava burns anyone it touches and melts gold too. Water turns lava into harmless stone, so the order you pull the pins is everything. Ten handmade levels, from a single pin to towers with five. More brain teasers: [Brain Twist](game:brain-twist) and [Smash Lab](game:smash-lab), or more [logic puzzles](hub:logic-puzzles).',
  minutes: 8,
  hasLevels: true,
  controls: {
    mouse: ['Click a pin to pull it'],
    touch: ['Tap a pin to pull it'],
  },
  instructions: {
    objective: 'Bring enough gold down to the explorer in all ten levels without letting lava touch them.',
    howToPlay: [
      'Tap a pin to pull it out. Whatever it held falls down.',
      'Gold has to land in the explorer\'s room at the bottom. The bar at the top shows how much is home.',
      'Lava that reaches the explorer ends the run. Lava also melts gold it touches.',
      'Water that meets lava turns it into stone, which is safe.',
      'Think before you pull. A pin can\'t go back in.',
    ],
    scoring: 'Each level gives 100 points, 2 points for every grain of gold that reaches the explorer and 30 for each pin you never needed to pull.',
    difficultyNotes: 'Easy needs 40 percent of the gold, Normal 50 percent and Hard 60 percent.',
    tips: [
      'Follow each pin\'s path: where will the stuff above it end up?',
      'Release water first whenever lava lies between the gold and the explorer.',
      'Some pins are traps. You do not have to pull every pin.',
    ],
    touchNotes: ['Tap anywhere on a pin to pull it.'],
  },
  achievements: [
    ['first', 'First Rescue', 'Clear your first level.', 1, '📌', 10],
    ['gold', 'Gold Rush', 'Bring 600 grains of gold home in one run.', 600, '💰', 20],
    ['cooled', 'Cool Head', 'Turn 300 lava cells into stone in one run.', 300, '🧊', 25],
    ['all', 'Master Rescuer', 'Clear all ten levels.', 1, '🏆', 40],
    ['hard', 'Every Last Grain', 'Clear all ten levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./PinDropRescueGame'),
});
