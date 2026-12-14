import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'pixel-pour',
  title: 'Pixel Pour',
  category: 'puzzle',
  difficulty: 'medium',
  icon: '🎨',
  tags: ['color', 'pixel', 'paint', 'conveyor', 'sort', 'puzzle', 'satisfying', 'levels'],
  short: 'Send paint cups around a belt and fill a pixel picture, colour by colour, before the tray overflows.',
  full: 'Pixel Pour is a calm but clever colour puzzle. A pixel picture waits in the middle of a conveyor belt. Tap a lane to send a paint cup onto the belt: as it rides around, it paints the first pixel it faces in every row and column, but only if that pixel is its colour. A cup that finishes a lap with paint left waits in the tray, and if the tray overflows the run is over. Paint ten pictures, from a heart to a rocket. Like colour puzzles? Try [Paint by Number](game:paint-by-number) and [Pixel Art](game:pixel-art), or browse more [logic puzzles](hub:logic-puzzles).',
  minutes: 10,
  hasLevels: true,
  controls: {
    mouse: ['Click a lane to send its front cup onto the belt', 'Click a cup in the tray to send it round again'],
    keyboard: ['1, 2, 3, 4 send the front cup of that lane'],
    touch: ['Tap a lane to send its front cup', 'Tap a tray cup to send it again'],
  },
  instructions: {
    objective: 'Paint every pixel of all ten pictures without letting the tray overflow.',
    howToPlay: [
      'Each picture starts pale. The pale colour shows which paint each pixel needs.',
      'Tap a lane to send its front cup onto the belt. The number on a cup is how much paint it holds.',
      'As a cup rides around, it looks along each row and column it passes and paints the first unpainted pixel, if that pixel is its colour.',
      'An empty cup disappears. A cup that finishes a lap with paint left goes to the tray. Tap it later to send it round again.',
      'If a cup comes back and the tray is full, the run is over. The belt also has room for only a few cups at a time.',
    ],
    scoring: '10 points per pixel, 500 per finished picture and 50 more for each tray slot that was never needed.',
    difficultyNotes: 'Easy: 6 tray slots, slower belt, bigger cups. Normal: 5 slots. Hard: 4 slots, 4 lanes of small cups and a faster belt.',
    tips: [
      'Start with the colour around the edges: it is the paint that can reach the most pixels.',
      'Do not send a colour that cannot reach anything yet. It will just go to the tray.',
      'Look at the cups behind the front one before you choose a lane.',
      'Unlocked pictures can be chosen from "Start at" above the game.',
    ],
    touchNotes: ['Tap lanes and tray cups directly. Full screen gives the biggest view.'],
  },
  achievements: [
    ['first', 'First Coat', 'Paint your first picture.', 1, '🖌️', 10],
    ['pictures', 'Busy Brush', 'Paint 5 pictures in one run.', 5, '🖼️', 20],
    ['tidy', 'Tidy Tray', 'Paint 3 pictures in one run without ever filling more than half the tray.', 3, '🧺', 25],
    ['gallery', 'Gallery Opening', 'Paint all ten pictures.', 1, '🏆', 60],
    ['hard', 'Master Painter', 'Paint all ten pictures on Hard.', 1, '👑', 100],
  ],
  load: () => import('./PixelPourGame'),
});
