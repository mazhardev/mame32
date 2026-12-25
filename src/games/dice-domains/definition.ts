import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'dice-domains',
  title: 'Dice Domains',
  category: 'strategy',
  difficulty: 'medium',
  icon: '🗺️',
  tags: ['dice', 'territory', 'conquest', 'war', 'risk', 'hex map', 'vs computer', 'ai', 'strategy'],
  multiplayer: 'vs-ai',
  short: 'Conquer a hex map with stacks of dice. Roll your dice against a neighbour’s, take their land on a higher total, and grow one big empire for more dice each turn.',
  full: 'Dice Domains is a quick game of conquest with dice, in the style of the dice-war games that spread across the web. A new island map is drawn every game and split among you and three to five computer rivals. Every territory holds one to eight dice. Pick one of yours and attack a neighbour: both sides roll all their dice, and the higher total wins. Win, and your dice march in, leaving one behind. Lose, and your attackers fall back to a single die. When you end your turn, you get one new die for each territory in your largest connected group, so keeping your land joined up matters as much as winning fights. Take every territory to win. Like conquest games? Try [Army Strategy](game:army-strategy) and [Mini Civilization](game:mini-civilization), or roll more dice in [Yacht Dice](game:yacht-dice). More in the [dice games](hub:dice-games).',
  minutes: 10,
  controls: {
    keyboard: ['Tab to a territory, Enter to select it, then Tab to an enemy neighbour and press Enter to attack'],
    mouse: ['Click your territory, then click an enemy neighbour to attack', 'Click End turn to collect new dice'],
    touch: ['Tap your territory, then tap an enemy neighbour to attack', 'Tap End turn to collect new dice'],
  },
  instructions: {
    objective: 'Take every territory on the map.',
    howToPlay: [
      'Your territories are blue. The number on each territory is how many dice it holds.',
      'Select one of your territories with at least 2 dice, then an enemy territory next to it.',
      'Both sides roll all their dice. If your total is higher, you take the territory and move all but one die into it. A tie or a lower total means your attack fails and only one die stays behind.',
      'Attack as many times as you like, then press End turn.',
      'At the end of your turn you get one die for each territory in your largest connected group. Dice that do not fit (8 is the most per territory) are saved for later.',
    ],
    scoring: '10 points for each territory you take, plus 500 for conquering the whole map.',
    difficultyNotes: 'Easy: 3 rivals on 18 territories who attack carelessly. Normal: 4 rivals on 24 territories. Hard: 5 rivals on 30 territories who join up their land and gang up on the leader.',
    tips: [
      'Join your territories into one group. New dice depend on your largest group only.',
      'Attack with more dice than the defender. Eight against eight still favours the defender.',
      'Do not empty your border. A territory left with 1 die is an open door.',
    ],
  },
  achievements: [
    ['win', 'Island Ruler', 'Conquer the whole map.', 1, '🗺️', 40],
    ['conquer', 'Land Grabber', 'Take 100 territories.', 100, '🚩', 30],
    ['blitz', 'Blitz', 'Take 6 territories in one turn.', 1, '⚡', 20],
    ['underdog', 'Against the Odds', 'Win an attack with fewer dice than the defender.', 1, '🍀', 15],
    ['hard', 'Grand Strategist', 'Win on Hard.', 1, '👑', 60],
  ],
  load: () => import('./DiceDomainsGame'),
});
