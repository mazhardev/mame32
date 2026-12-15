import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'deep-hook',
  title: 'Deep Hook',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🎣',
  tags: ['fishing', 'upgrades', 'relaxing', 'one finger', 'casual'],
  multiplayer: 'single',
  short: 'A fishing game with upgrades. Dodge fish on the way down, catch them on the way up, then sell your haul for a longer line and a bigger hook.',
  full: 'Deep Hook is a simple and relaxing fishing game with a twist. Your hook sinks as you steer it left and right, and the trick is to dodge every fish on the way down, because the first one you touch starts the reel. Once the hook turns, steer into as many fish as it can hold on the way back up. Deeper water holds rarer fish worth far more coins. Spend your coins on a longer line, a bigger hook and bump guards, then take on ten spots from the Village Pond to the dark Abyss. For more calm one finger play, look at the [relaxing games](hub:relaxing-games) or try [Merge Legion](game:merge-legion).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right arrows: steer the hook', 'Space or Down: cast', '1, 2, 3: buy upgrades'],
    mouse: ['Hold the mouse to steer the hook toward it', 'Click the buttons to cast and buy'],
    touch: ['Hold a finger to the left or right of the hook to steer'],
  },
  instructions: {
    objective: 'Land enough fish at each spot before your casts run out.',
    howToPlay: [
      'Cast, then steer the hook as it sinks. Touching a fish turns the hook around.',
      'If you reach the end of your line, the hook turns around there.',
      'On the way up, steer into fish to catch them until the hook is full.',
      'Back in the boat your catch turns into coins. Buy upgrades, then cast again.',
    ],
    scoring: 'Every coin your fish sell for is a point. Clearing a spot adds a bonus for each cast you have left.',
    difficultyNotes: 'Easy gives six casts per spot and a smaller target. Normal gives five. Hard gives five casts, a bigger target and two hearts.',
    tips: [
      'A longer line matters most early on, since the best fish live deep.',
      'Bump guards let you brush past fish on the way down.',
      'Once the hook is full it reels up fast, so a bigger hook pays off.',
    ],
    touchNotes: ['Hold your finger where you want the hook to go.'],
  },
  achievements: [
    ['first', 'First Catch', 'Clear the Village Pond.', 1, '🎣', 10],
    ['fish', 'Full Bucket', 'Catch 150 fish in one run.', 150, '🐟', 25],
    ['all', 'Master of the Deep', 'Clear all ten spots.', 1, '🏆', 40],
    ['hard', 'Abyss Angler', 'Clear all ten on Hard.', 1, '👑', 80],
  ],
  load: () => import('./DeepHookGame'),
});
