import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'bus-board',
  title: 'Bus Board',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🚌',
  tags: ['bus', 'passengers', 'colour', 'sort', 'traffic', 'crowd', 'levels', 'relaxing'],
  short: 'Send coloured passengers out of a crowded square onto the bus of their colour before the bench fills up.',
  full: 'Bus Board is a colour sorting puzzle at a busy bus stop. A crowd of passengers waits in the square, and buses of different colours pull in one at a time. Tap a passenger who has a clear path to the road and they walk out. If the bus at the stop is their colour they take a seat, and if not they sit on the bench to wait. Three passengers fill a bus and it drives off. Passengers on the bench board by themselves when their bus arrives, but a full bench ends the run. Fifteen levels add colours, rows and flower beds that block the way. More colour sorting: [Bolt Out](game:bolt-out) and [Ball Sort](game:ball-sort), or more [relaxing games](hub:relaxing-games).',
  minutes: 8,
  hasLevels: true,
  controls: {
    mouse: ['Click a passenger to send them out'],
    touch: ['Tap a passenger to send them out'],
  },
  instructions: {
    objective: 'Get every passenger onto a bus in all fifteen levels.',
    howToPlay: [
      'Only a passenger with a clear path to the road at the top can leave. Faded passengers are boxed in.',
      'A passenger who matches the bus at the stop takes a seat. Anyone else waits on the bench.',
      'Three seats fill a bus. It leaves and the next bus pulls in.',
      'When a bus arrives, waiting passengers of its colour board first.',
      'If the bench fills up, the run ends.',
    ],
    scoring: '10 points for each seated passenger, 30 for each full bus and 100 for a cleared level, plus a bonus for bench seats you never used.',
    difficultyNotes: 'Easy: a bench with seven seats. Normal: five. Hard: four.',
    tips: [
      'Look at the next buses in the top corner before you send someone to the bench.',
      'Freeing a passenger near the road often opens a path for a whole row behind.',
      'Flower beds never move, so plan your paths around them.',
    ],
    touchNotes: ['Tap a passenger to send them out.'],
  },
  achievements: [
    ['first', 'First Stop', 'Clear your first level.', 1, '🚏', 10],
    ['buses', 'Full House', 'Fill 40 buses in one run.', 40, '🚌', 20],
    ['calm', 'No Waiting', 'Clear 4 levels with at most one passenger ever on the bench.', 4, '🪑', 30],
    ['levels', 'Rush Hour', 'Clear 10 levels in one run.', 10, '🚦', 25],
    ['all', 'Route Master', 'Clear all 15 levels.', 1, '🏆', 40],
    ['hard', 'Tight Schedule', 'Clear all 15 levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./BusBoardGame'),
});
