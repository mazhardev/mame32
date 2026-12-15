import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'trio-tiles',
  title: 'Trio Tiles',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🀄',
  tags: ['triple match', 'tiles', 'match 3', 'tray', 'stack', 'fruit', 'levels', 'relaxing'],
  short: 'Pick tiles off a stacked pile into a tray, where three of a kind disappear, before the tray fills up.',
  full: 'Trio Tiles is a triple match puzzle. Tiles with fruit and vegetables are piled in layers, and you can only pick a tile that nothing covers. Every tile you pick slides into the tray at the bottom, next to any match already there. Three of a kind in the tray disappear. Clear the whole pile to finish the level, but if the tray fills up with odd tiles, the run is over. You get one undo per level for a wrong pick. Fifteen levels grow taller piles and more kinds of tile. Enjoy matching? Try [Tile Solitaire](game:tile-solitaire) and [Match Three](game:match-three), or more [relaxing games](hub:relaxing-games).',
  minutes: 8,
  hasLevels: true,
  controls: {
    keyboard: ['X or Shift: undo'],
    mouse: ['Click a tile to pick it', 'Click Undo to put the last tile back'],
    touch: ['Tap a tile to pick it', 'Tap Undo to put the last tile back'],
  },
  instructions: {
    objective: 'Clear every tile in all fifteen levels.',
    howToPlay: [
      'Only tiles with nothing on top of them can be picked. Covered tiles look faded.',
      'A picked tile goes to the tray, next to its twins.',
      'Three of a kind in the tray vanish.',
      'If the tray fills up, the run ends.',
      'Undo puts your last tile back on the pile, once per level.',
    ],
    scoring: '30 points for each trio and 100 for each cleared level, plus a bonus for empty tray slots and an unused undo.',
    difficultyNotes: 'Easy has an eight slot tray, Normal seven and Hard six.',
    tips: [
      'Before you pick a new kind of tile, check that two more of it are free or close to free.',
      'Pick tiles that sit on top of several others to open the pile faster.',
      'Keep at least two tray slots empty whenever you can.',
    ],
    touchNotes: ['Tap a tile to pick it.'],
  },
  achievements: [
    ['first', 'First Trio', 'Clear your first level.', 1, '🀄', 10],
    ['trios', 'Trio Hunter', 'Match 150 trios in one run.', 150, '🍎', 25],
    ['perfect', 'No Second Thoughts', 'Clear 5 levels without using undo.', 5, '🎯', 30],
    ['levels', 'Pile Breaker', 'Clear 10 levels in one run.', 10, '🧱', 25],
    ['all', 'Tile Master', 'Clear all 15 levels.', 1, '🏆', 40],
    ['hard', 'Tight Tray', 'Clear all 15 levels on Hard.', 1, '👑', 80],
  ],
  load: () => import('./TrioTilesGame'),
});
