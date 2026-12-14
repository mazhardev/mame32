import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'night-swarm',
  title: 'Night Swarm',
  category: 'action',
  difficulty: 'medium',
  icon: '🌙',
  tags: ['survivor', 'roguelite', 'auto-fire', 'upgrades', 'horde', 'swarm', 'shooter', 'level-up'],
  short: 'Survive a night of swarming creatures: your weapons fire on their own, you level up and pick upgrades.',
  full: 'Night Swarm is a survivor-style action game. Bats, slimes, wisps and brutes pour out of the dark, more every minute. You only steer: your Star Bolt fires on its own at the nearest creature. Collect the gems they drop to level up, then pick one of three upgrades: Moon Blades that circle you, a Sun Nova that blasts everything close, faster boots, a bigger heart and more. Last until dawn, and beat the Night Lord if you can. More action: [Survival Arena](game:survival-arena) and [Zombie Survival](game:zombie-survival), or more [games against the computer](hub:games-against-computer).',
  minutes: 5,
  controls: {
    keyboard: ['Arrow keys or WASD move', '1, 2, 3 pick an upgrade'],
    mouse: ['Hold the mouse button and point where to walk', 'Click an upgrade to pick it'],
    touch: ['Hold and drag where to walk', 'Tap an upgrade to pick it'],
  },
  instructions: {
    objective: 'Stay alive until dawn, four minutes away, while the swarm grows.',
    howToPlay: [
      'Move to stay away from the creatures. Your weapons attack on their own.',
      'Beaten creatures drop gems. Walk near them to pull them in and fill the blue bar at the top.',
      'Each time the bar fills you level up and pick one of three upgrades. New weapons and stronger versions of old ones are both on offer.',
      'Creatures get tougher as the night goes on, and the Night Lord comes out for the last 40 seconds.',
      'Survive until the clock reaches dawn to win.',
    ],
    scoring: 'Every creature gives 10 points per gem it drops, the Night Lord gives 2,000, and surviving gives 5 points per health left.',
    difficultyNotes: 'Easy: more health, fewer and weaker creatures. Normal: the standard night. Hard: less health, about a third more creatures and tougher ones.',
    tips: [
      'Keep moving in wide circles rather than running in a straight line.',
      'Moon Blades protect you up close, Star Bolts thin the crowd from afar.',
      'Big Heart heals you as well as raising your health.',
      'Brutes are slow. Walk around them, not through them.',
    ],
    touchNotes: ['Hold your finger on the game: the hero walks toward it. Lift to stop.'],
  },
  achievements: [
    ['minute', 'First Minute', 'Survive for 60 seconds.', 60, '⏱️', 10],
    ['level', 'Growing Strong', 'Reach level 10 in one run.', 10, '📈', 20],
    ['kills', 'Swarm Sweeper', 'Beat 500 creatures in one run.', 500, '🦇', 25],
    ['dawn', 'Sunrise', 'Survive until dawn.', 1, '☀️', 40],
    ['boss', 'Lord of the Night', 'Beat the Night Lord.', 1, '👹', 40],
    ['hard', 'Endless Night', 'Survive until dawn on Hard.', 1, '👑', 80],
  ],
  load: () => import('./NightSwarmGame'),
});
