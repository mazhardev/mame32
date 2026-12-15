import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'merge-legion',
  title: 'Merge Legion',
  category: 'strategy',
  difficulty: 'medium',
  icon: '⚔️',
  tags: ['merge', 'army', 'auto battle', 'soldiers', 'archers', 'strategy', 'waves'],
  short: 'Recruit soldiers, merge matching pairs into stronger ones and send your legion against fifteen enemy waves.',
  full: 'Merge Legion is a merge and fight strategy game. Spend coins to recruit swordsmen and archers onto a small battle grid. Two soldiers of the same kind and level merge into one of the next level, twice as tough and twice as deadly. When your army looks ready, press Fight and watch both sides clash on their own. Swords charge the nearest enemy, archers shoot from behind. Every win pays more coins, and every wave brings a bigger enemy army, so plan your space, merge smartly and sell the weak to make room. Fifteen waves stand between you and victory. More strategy: [Smash Lab](game:smash-lab) and [Hand Rush](game:hand-rush), or more [games against the computer](hub:games-against-computer).',
  minutes: 12,
  hasLevels: true,
  controls: {
    keyboard: ['Space or Enter: Fight'],
    mouse: ['Click Sword or Archer to recruit', 'Click a soldier, then a matching one to merge', 'Click a soldier, then an empty spot to move it'],
    touch: ['Tap Sword or Archer to recruit', 'Tap two matching soldiers to merge', 'Tap a soldier, then Sell, to free a spot'],
  },
  instructions: {
    objective: 'Beat all fifteen enemy waves before you run out of lives.',
    howToPlay: [
      'Recruit swordsmen and archers for 3 coins each. They appear on your half of the field.',
      'Tap a soldier and then another of the same kind and level to merge them into one of the next level.',
      'Tap a soldier and then an empty spot to move it, or press Sell to turn it back into coins.',
      'When the grid is full, a new recruit joins a level 1 soldier of the same kind.',
      'Press Fight. Swordsmen rush the nearest enemy and archers shoot from range. The last side standing wins.',
      'Win to earn coins and face the next wave. Lose and you spend a life and try the same wave again with a few extra coins.',
    ],
    scoring: 'Each wave won gives 100 points plus 20 for every wave number.',
    difficultyNotes: 'Easy gives 3 lives, smaller enemy armies and extra coins. Normal gives 3 lives. Hard gives 2 lives against bigger armies.',
    tips: [
      'Merging beats spreading out. One level 5 soldier is worth more than sixteen level 1s in a crowded grid.',
      'Swords in the front row protect archers in the back.',
      'Look at the enemy army before you fight. Lots of archers? Bring more swords to reach them fast.',
    ],
    touchNotes: ['A picked soldier has a yellow frame. Tap it again or tap empty grass to drop the pick.'],
  },
  achievements: [
    ['first', 'First Victory', 'Win your first wave.', 1, '⚔️', 10],
    ['merges', 'Master Smith', 'Merge 60 times in one run.', 60, '🔨', 20],
    ['top', 'Champion', 'Raise a level 7 soldier.', 7, '🛡️', 25],
    ['all', 'Warlord', 'Beat all fifteen waves.', 1, '🏆', 40],
    ['hard', 'Iron Legion', 'Beat all fifteen waves on Hard.', 1, '👑', 80],
  ],
  load: () => import('./MergeLegionGame'),
});
