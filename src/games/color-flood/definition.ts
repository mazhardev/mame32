import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'color-flood',
  title: 'Color Flood',
  category: 'puzzle',
  difficulty: 'easy',
  icon: '🌈',
  tags: ['colours', 'flood fill', 'moves', 'quick', 'logic', 'relaxing', 'one tap'],
  short: 'Flood the whole board with one colour. Each tap repaints your growing area from the top-left corner, but you only have so many moves.',
  full: 'Color Flood is a quick colour puzzle in the style of the famous flood-it game. The board is a patchwork of coloured squares. Your flood starts in the top-left corner: pick a colour and the whole flooded area turns that colour, swallowing every touching square that already matched. Keep choosing colours to grow the flood until the board is one solid colour, before you run out of moves. Every board is fresh, and the move limit is set from how a sharp player would solve that exact board, so it is always possible. Stuck? A hint shows the colour a strong player would pick. For more quick puzzles try [Lights Out](game:lights-out) and [Hexa Sort](game:hexa-sort), or browse the [relaxing games](hub:relaxing-games).',
  minutes: 3,
  controls: {
    keyboard: ['Number keys 1 to 6 pick a colour'],
    mouse: ['Click a colour button'],
    touch: ['Tap a colour button'],
  },
  instructions: {
    objective: 'Make every square on the board the same colour within the move limit.',
    howToPlay: [
      'Your flood is the area joined to the top-left square.',
      'Pick a colour: the flood turns that colour and takes in every touching square of it.',
      'Keep going until the whole board is one colour.',
      'Faded buttons would not grow the flood right now.',
      'If the moves run out first, the round is over.',
    ],
    scoring: 'You score more on bigger boards, plus 100 for every move left over.',
    difficultyNotes: 'Easy is 10 × 10 with 5 colours and 5 spare moves. Normal is 14 × 14 with 6 colours and 3 spare. Hard is 18 × 18 with only 1 spare move.',
    tips: [
      'Head for the middle of the board first; corners take care of themselves.',
      'Finishing off a colour everywhere means you never need it again.',
      'Look two moves ahead: a small step now can open a big patch next turn.',
    ],
  },
  achievements: [
    ['first', 'First Flood', 'Fill a board.', 1, '🌈', 10],
    ['ten', 'Flood Warden', 'Fill 10 boards.', 10, '🌊', 30],
    ['spare', 'Moves to Spare', 'Fill a board with 5 moves left.', 5, '⏳', 25],
    ['nohint', 'No Help Needed', 'Fill a Normal or Hard board without a hint.', 1, '🧠', 20],
    ['hard', 'Tidal Master', 'Fill a Hard board.', 1, '👑', 40],
  ],
  load: () => import('./ColorFloodGame'),
});
