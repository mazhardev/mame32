import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'five-lines',
  title: 'Five Lines',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🟣',
  tags: ['balls', 'lines', 'colours', 'classic', 'strategy', 'endless', 'turn based'],
  short: 'Move one ball each turn to make lines of five of a colour. Every turn that clears nothing drops three new balls. How long can you keep the board from filling up?',
  full: 'Five Lines is a turn-based colour puzzle in the style of the famous lines game that ran on office computers all over the world in the nineties. Coloured balls sit on a 9 × 9 board. Each turn you move one ball to any empty square it can reach through empty squares. Line up five or more of the same colour across, down or diagonally and they vanish for points, and you get another move. A turn that does not clear a line brings three new balls, and you can see their colours in advance. When the board is full, the game is over. Your game is saved as you play, so you can come back to it. For more colour strategy try [Hexa Sort](game:hexa-sort) and [Match Three](game:match-three), or browse the [logic puzzles](hub:logic-puzzles).',
  minutes: 15,
  hasSaveState: true,
  controls: {
    keyboard: ['Arrow keys move between squares', 'Enter or Space selects a ball, then its new square'],
    mouse: ['Click a ball, then click an empty square'],
    touch: ['Tap a ball, then tap an empty square'],
  },
  instructions: {
    objective: 'Score as many points as you can before the board fills up.',
    howToPlay: [
      'Select a ball, then choose an empty square. The ball moves there only if a clear path of empty squares connects them (no diagonal steps).',
      'Five or more balls of one colour in a straight line, across, down or diagonal, disappear.',
      'If your move clears a line, you move again straight away.',
      'Otherwise three new balls drop onto the board. Their colours are shown next to the score.',
      'The game ends when there are no empty squares left.',
    ],
    scoring: 'Five balls in a line score 10, and each extra ball adds 5 more, so six score 15 and nine score 30.',
    difficultyNotes: 'Easy uses 5 colours, Normal 6 and Hard 7. More colours make lines much harder to build.',
    tips: [
      'Keep the middle of the board open: balls there can reach everywhere.',
      'Build lines along the edges where new balls are less likely to block them.',
      'Look at the next three colours before deciding where to build.',
    ],
  },
  achievements: [
    ['hundred', 'Lined Up', 'Score 100 points.', 100, '🟣', 15],
    ['five-hundred', 'Line Master', 'Score 500 points.', 500, '🏆', 50],
    ['long', 'Long Line', 'Clear 7 balls in one line.', 7, '📏', 30],
    ['balls', 'Ball Sweeper', 'Clear 150 balls in one game.', 150, '🧹', 30],
    ['hard', 'Rainbow Expert', 'Score 200 on Hard.', 200, '👑', 50],
  ],
  load: () => import('./FiveLinesGame'),
});
