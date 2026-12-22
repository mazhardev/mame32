import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'pair-link',
  title: 'Pair Link',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🔗',
  tags: ['tile matching', 'connect', 'link', 'pairs', 'mahjong connect', 'timed', 'levels', 'relaxing'],
  hasLevels: true,
  short: 'Link matching tiles with a line that turns no more than twice. Clear the board before the clock runs out, across twelve levels.',
  full: 'Pair Link is a tile linking puzzle in the style of the connect games loved across Asia. The board is packed with picture tiles, two of each. Tap two that match, and if they can be joined by a line with no more than two turns that does not cross any other tile, they vanish. The line may run around the outside of the board, so the edges open up first. Every match buys a little speed bonus if you keep a combo going, and the clock is always ticking. From level three, the tiles slide down, left, up or right after every match, which reshapes the board. Stuck? Use one of your hints or shuffles, and if no move is left the board reshuffles itself. For more matching, try [Tile Solitaire](game:tile-solitaire) and [Trio Tiles](game:trio-tiles), or the other [relaxing games](hub:relaxing-games).',
  minutes: 10,
  controls: {
    keyboard: ['Space: hint', 'X or Shift: shuffle'],
    mouse: ['Click two matching tiles; click Hint or Shuffle at the top'],
    touch: ['Tap two matching tiles; tap Hint or Shuffle'],
  },
  instructions: {
    objective: 'Clear all twelve boards before the time runs out on any of them.',
    howToPlay: [
      'Tap a tile, then tap its twin.',
      'They are removed if a line with at most two turns can join them through empty space.',
      'The line may go around the outside edge of the board.',
      'From level three, the remaining tiles slide in one direction after every match.',
      'Hint lights up a pair; Shuffle mixes the tiles. You get three of each for the whole run.',
    ],
    scoring: '20 points per pair, up to 40 more for quick matches in a row, and a bonus at the end of each level for time and unused hints and shuffles.',
    difficultyNotes: 'Easy gives seven seconds per pair, Normal five and Hard a little over three and a half.',
    tips: [
      'Clear tiles on the edges first: they open paths for the middle.',
      'When the tiles slide, check which pairs will meet after the next move.',
      'Save shuffles for later boards, which are bigger.',
    ],
    touchNotes: ['A picked tile turns yellow; tap it again to let go.'],
  },
  achievements: [
    ['first', 'Linked Up', 'Clear your first board.', 1, '🔗', 10],
    ['combo', 'Chain Reaction', 'Make a combo of 10 quick matches.', 10, '⚡', 20],
    ['pairs', 'Pair Collector', 'Link 300 pairs in one run.', 300, '🀄', 30],
    ['all', 'Link Master', 'Clear all twelve boards.', 1, '🏆', 40],
    ['hard', 'Lightning Links', 'Clear all twelve boards on Hard.', 1, '👑', 80],
  ],
  load: () => import('./PairLinkGame'),
});
