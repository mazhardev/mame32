import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'critter-clash',
  title: 'Critter Clash',
  category: 'strategy',
  difficulty: 'medium',
  icon: '🦔',
  tags: ['auto battler', 'team builder', 'animals', 'strategy', 'shop', 'merge', 'turn based'],
  short: 'Buy a team of little critters, level them up and line them up, then watch them battle on their own. Win ten battles in this cute auto battler.',
  full: 'Critter Clash is a cosy auto battler. Each round you get 10 gold to spend in the shop on ants, snails, bees, frogs and, later, hedgehogs, turtles, owls, foxes, bears, crocs and rhinos. Buy a critter you already have and it levels up. Put the tough ones in front, then press Fight and the battle plays itself: the two front critters trade hits until one side is gone. Skills turn fights around: bees sting when they fall, frogs snipe the back row, hedgehogs hurt attackers, foxes rally the team. Lose a battle and you lose a heart, but keep your team and try again. For more planning fun try [Merge Legion](game:merge-legion), or more [strategy games](cat:strategy).',
  minutes: 15,
  hasLevels: true,
  controls: {
    keyboard: ['1 to 5: buy from the shop', 'R: reroll the shop', 'S: sell the selected critter', 'Space: fight'],
    mouse: ['Click a shop critter to buy it', 'Click two of your critters to swap them'],
    touch: ['Tap a shop critter to buy it', 'Tap two of your critters to swap them'],
  },
  instructions: {
    objective: 'Win all ten battles before your hearts run out.',
    howToPlay: [
      'Each round you get 10 gold. Critters cost 3, a reroll costs 1.',
      'Buy a critter you already own to level it up: +1 attack and +2 health.',
      'Your leftmost critter is the front. Tap two critters to swap them, select one and tap Sell to sell it.',
      'Press Fight. Front critters hit each other at the same time until one team is gone.',
    ],
    scoring: 'Each battle won gives 100 points and 20 more for every heart you still have.',
    difficultyNotes: 'Easy gives 5 hearts and weaker foes. Normal gives 4 hearts. Hard gives 3 hearts and much stronger foe teams.',
    tips: [
      'Turtles and snails in front soak up hits while strong biters stay safe behind.',
      'A fox at the front boosts everyone behind it.',
      'Levelling one critter up is often better than buying a new weak one.',
    ],
    touchNotes: ['Tap a critter in your team to read what it does.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first battle.', 1, '🐜', 10],
    ['level', 'Big Critter', 'Level a critter up to level 4.', 4, '⬆️', 25],
    ['all', 'Critter Champion', 'Win all ten battles.', 1, '🏆', 40],
    ['hard', 'Pack Leader', 'Win all ten battles on Hard.', 1, '👑', 80],
  ],
  load: () => import('./CritterClashGame'),
});
