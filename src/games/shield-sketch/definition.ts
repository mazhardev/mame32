import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'shield-sketch',
  title: 'Shield Sketch',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🐶',
  tags: ['draw to save', 'drawing puzzle', 'bees', 'dog', 'physics', 'one line', 'levels'],
  short: 'Draw one line to shield a puppy from an angry swarm of bees, then hold on until the timer runs out.',
  full: 'Shield Sketch is a draw to save puzzle. A puppy sits in the open and beehives hang overhead. You get one line of ink. Draw a wall, a dome or a roof around the puppy, lift your finger, and the bees pour out and hunt for a way in. If one gap is left, the puppy gets stung. Survive until the clock hits zero to clear the level. Ten handmade levels add walls, ledges, pillars and more hives, and every level has a little less ink to spare. More drawing and physics fun: [Pin Drop Rescue](game:pin-drop-rescue) and [Smash Lab](game:smash-lab), or more [logic puzzles](hub:logic-puzzles).',
  minutes: 6,
  hasLevels: true,
  controls: {
    mouse: ['Hold the button and drag to draw', 'Release to let the bees out'],
    touch: ['Drag a finger to draw', 'Lift your finger to let the bees out'],
  },
  instructions: {
    objective: 'Keep the puppy safe from the bees in all ten levels.',
    howToPlay: [
      'Press and drag to draw one line. The bar at the top shows how much ink is left.',
      'You cannot draw over the puppy or a hive.',
      'Lift your finger to finish. The line freezes in place and the bees fly out.',
      'Bees bounce off your line, walls and the ground, and they always look for a gap.',
      'Hold out until the timer reaches zero to clear the level.',
    ],
    scoring: 'Each safe level gives 100 points plus 1 point for every 2 pixels of ink you did not use.',
    difficultyNotes: 'Easy sends 6 bees from each hive for 8 seconds. Normal sends 8 faster bees for 10 seconds. Hard sends 11 of the fastest bees for 12 seconds.',
    tips: [
      'Bring both ends of your line down to the ground or a wall. Bees find the smallest gap.',
      'A dome over the puppy works almost everywhere.',
      'Use walls and ledges that are already there to save ink.',
    ],
    touchNotes: ['Start drawing away from the puppy so your finger does not hide it.'],
  },
  achievements: [
    ['first', 'Good Dog', 'Clear your first level.', 1, '🐶', 10],
    ['bounces', 'Bee Bouncer', 'Make bees bounce off walls 2000 times in one run.', 2000, '🐝', 20],
    ['thrifty', 'Ink Saver', 'Clear 3 levels using less than 60 percent of the ink.', 3, '🖊️', 25],
    ['all', 'Shield Master', 'Clear all ten levels.', 1, '🏆', 40],
    ['hard', 'Not One Sting', 'Clear all ten levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./ShieldSketchGame'),
});
