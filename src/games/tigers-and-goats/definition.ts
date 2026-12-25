import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'tigers-and-goats',
  title: 'Tigers and Goats',
  category: 'board',
  difficulty: 'medium',
  icon: '🐯',
  tags: ['bagh-chal', 'hunt game', 'nepal', 'traditional', 'strategy', 'two-player', 'vs computer', 'asymmetric'],
  multiplayer: 'local-multiplayer',
  short: 'Bagh-Chal, the hunt game of Nepal: four tigers against twenty goats. Tigers jump to capture; goats work together to trap every tiger. Play either side.',
  full: 'Tigers and Goats is Bagh-Chal, the traditional board game of Nepal, played for centuries on boards scratched into stone in villages and temple courtyards. It is a hunt game, so the two sides play differently. Four tigers start in the corners of a 5 × 5 board of lines. The goats come onto the board one at a time, and only when all twenty are placed can they start to move. Tigers step along the lines or leap over a goat to the empty point beyond, capturing it. Five captures win the game for the tigers. The goats win by crowding the tigers until none of them can move. Play as the goats or the tigers against the computer, or share the screen with a friend. For more classic strategy try [Nine Men’s Morris](game:nine-mens-morris) and [Checkers](game:checkers), or see the [family board games](hub:family-board-games).',
  minutes: 12,
  controls: {
    keyboard: ['Tab to a highlighted point and press Enter: once to pick a piece, again on its destination'],
    mouse: ['Click an empty point to place a goat', 'Click a piece, then click where it should go'],
    touch: ['Tap an empty point to place a goat', 'Tap a piece, then tap where it should go'],
  },
  instructions: {
    objective: 'Tigers: capture five goats. Goats: leave the tigers with no move.',
    howToPlay: [
      'Goats go first. On each goat turn, place a new goat on any empty point until all twenty are on the board.',
      'Once every goat is placed, goats move one step along a line to an empty neighbouring point.',
      'Tigers move one step along a line, or jump straight over a single goat to the empty point right behind it. The jumped goat is captured.',
      'Diagonal moves are only possible along the drawn diagonal lines.',
      'A position repeated three times, or 200 moves after the last goat is placed, is a draw.',
    ],
    scoring: 'Winning as the goats scores 600, minus 80 for each goat lost. Winning as the tigers scores 400 plus 10 for each goat still unplaced.',
    difficultyNotes: 'Easy looks one move ahead and sometimes plays at random. Normal looks three moves ahead and Hard four.',
    tips: [
      'Goats: fill the edges and corners first and keep goats in solid groups, so no goat stands alone in front of an empty point.',
      'Goats: never leave a gap directly behind a goat that a tiger is next to.',
      'Tigers: spread out and keep your tigers apart, so the goats cannot trap them together.',
    ],
  },
  achievements: [
    ['goats', 'Shepherd', 'Win as the goats.', 1, '🐐', 25],
    ['tigers', 'Hungry Tiger', 'Win as the tigers.', 1, '🐯', 20],
    ['perfect', 'Not One Lost', 'Win as the goats without losing a goat.', 1, '🛡️', 50],
    ['feast', 'Tiger Feast', 'Capture 5 goats as the tigers.', 5, '🍖', 20],
    ['hard', 'Himalayan Master', 'Win on Hard.', 1, '👑', 50],
  ],
  load: () => import('./TigersGoatsGame'),
});
