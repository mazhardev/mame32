import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'trap-trek',
  title: 'Trap Trek',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🪤',
  tags: ['platformer', 'troll', 'trap', 'tricky', 'funny', 'rage', 'levels', 'jump'],
  short: 'A tricky platformer where every room is a trap: floors drop, doors run away and spikes pop up.',
  full: 'Every room in Trap Trek looks easy: walk to the door and you are done. It never is. Floors fall away, ceilings drop, spikes pop out of nowhere, doors run off when you get close and one room even swaps left and right. Twelve short rooms across three worlds (Meadow, Cellar and Tower). You will die a lot, laugh a lot and remember every trick next time. Easy mode gives endless lives. For a calmer jump-and-run, try [Pip Quest](game:pip-quest) or more [games against the computer](hub:games-against-computer).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['← → or A D move', 'Space, ↑, W or Z jump'],
    touch: ['◀ ▶ move', '⤒ jump'],
  },
  instructions: {
    objective: 'Reach the real door in each of the 12 rooms without running out of lives.',
    howToPlay: [
      'Walk and jump to the door to clear the room.',
      'Every room hides a trick: a floor that drops, spikes that pop up, a block that falls from the ceiling, a door that runs away or a door that is fake.',
      'When you die the room resets exactly as it was, so you can learn the trick and try again.',
      'Some blocks are invisible until you bump them from below. They can help or hurt.',
      'The hint at the top of each room is not always honest.',
    ],
    scoring: 'Each room is worth 200 points plus up to 100 bonus points, minus 20 for every death in that room.',
    difficultyNotes: 'Easy: endless lives. Normal: 25 lives. Hard: 10 lives for all 12 rooms.',
    tips: [
      'Walk slowly at first and watch what changes.',
      'If a room looks too simple, it is a trap.',
      'Once a trap has fired it stays fired, so you can sometimes set it off and step back.',
      'Unlocked worlds can be chosen from "Start at" above the game.',
    ],
    touchNotes: ['Use ◀ ▶ to move and ⤒ to jump. Full screen gives the biggest view.'],
  },
  achievements: [
    ['first', 'Not So Fast', 'Clear your first room.', 1, '🚪', 10],
    ['deaths', 'Learning the Hard Way', 'Die 50 times in total.', 50, '💀', 15],
    ['firsttry', 'Trap Spotter', 'Clear 5 rooms in one run without dying in them.', 5, '👀', 25],
    ['cellar', 'Into the Cellar', 'Reach the second world.', 1, '🕯️', 15],
    ['champion', 'Trap Master', 'Clear all 12 rooms.', 1, '🏆', 60],
    ['hard', 'Unbreakable', 'Clear all 12 rooms on Hard.', 1, '👑', 100],
  ],
  load: () => import('./TrapTrekGame'),
});
