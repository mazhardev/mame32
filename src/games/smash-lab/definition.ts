import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'smash-lab',
  title: 'Smash Lab',
  category: 'casual',
  difficulty: 'easy',
  icon: '💥',
  tags: ['destruction', 'physics', 'sandbox', 'explosions', 'bombs', 'smash', 'towers', 'satisfying'],
  short: 'A physics destruction playground: drop bombs and meteors on glass, wood and stone towers and watch them crash down.',
  full: 'Smash Lab is a physics destruction game. Each stage is a set of towers built from glass, wood and stone, with a few red boom crates tucked inside. Tap anywhere to drop a bomb there, or switch to a meteor and send it crashing down from the sky. Glass shatters, wood snaps, stone takes a real pounding, and boom crates explode and set off the ones next to them. Knock down enough of each stage to move on, and keep tools in hand for a bigger score. Like smashing things? Try [Slingshot Siege](game:slingshot-siege) and [Cannon Battle](game:cannon-battle), or more [quick games](hub:quick-games).',
  minutes: 5,
  hasLevels: true,
  controls: {
    mouse: ['Click to use the tool where you point'],
    keyboard: ['Arrow keys move the aim', 'Space or Enter uses the tool', 'X switches between bomb and meteor'],
    touch: ['Tap to use the tool there', 'Tap 🔁 to switch between bomb and meteor'],
  },
  instructions: {
    objective: 'Knock down enough of every stage, shown by the bar at the top, before your bombs and meteors run out.',
    howToPlay: [
      'Tap or click where you want a bomb to go off. The white ring shows how far its blast reaches.',
      'Switch to the meteor to drop a heavy rock straight down from the sky along the white line.',
      'A piece counts as knocked down when it breaks, falls a long way, tips over or leaves the stage.',
      'Red boom crates explode when they are hit hard, and can set off others nearby.',
      'When your tools are used up and everything stops moving, the stage is judged against the target on the bar.',
    ],
    scoring: 'Every broken or lost piece scores points: glass 50, wood 80, stone 120, boom crates 150. Clearing a stage gives 500, plus 300 for each tool you did not use and up to 1,000 for how much you knocked down.',
    difficultyNotes: 'Easy: knock down half of each stage, with an extra bomb. Normal: 65 percent. Hard: 75 percent.',
    tips: [
      'Bombs at the bottom of a tower bring the whole thing down.',
      'Look for boom crates first: one bomb near them can do the work of three.',
      'Meteors are best on tall towers of stone that bombs only shake.',
      'Wait for the pieces to settle before you use your next tool.',
    ],
    touchNotes: ['Tap anywhere on the stage to drop your tool there, and use 🔁 to switch tools.'],
  },
  achievements: [
    ['first', 'First Smash', 'Clear your first stage.', 1, '💣', 10],
    ['stages', 'Demolition Crew', 'Clear 6 stages in one run.', 6, '🏗️', 20],
    ['broken', 'Glass and Splinters', 'Break 150 pieces in one run.', 150, '🪵', 25],
    ['wipe', 'Total Wipeout', 'Knock down every piece of a stage.', 1, '🌋', 25],
    ['all', 'Lab Master', 'Clear all 12 stages.', 1, '🏆', 40],
    ['hard', 'Wrecking Legend', 'Clear all 12 stages on Hard.', 1, '👑', 80],
  ],
  load: () => import('./SmashLabGame'),
});
