import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'ski-dash',
  title: 'Ski Dash',
  category: 'sports',
  difficulty: 'medium',
  icon: '⛷️',
  tags: ['skiing', 'snow', 'winter', 'downhill', 'slalom', 'endless', 'retro', 'dodge'],
  short: 'Ski down an endless snowy mountain. Dodge trees and rocks, fly off ramps, pass the slalom gates, and stay ahead of the snow beast.',
  full: 'Ski Dash is a retro downhill skiing game in the style of the famous old desktop skiing classic. Point your skis straight down the mountain to pick up speed, or turn across the slope to slow down and dodge. Trees, rocks and stumps knock you over and cost a heart; moguls slow you down; yellow ramps launch you into the air over everything. Pass between the red and blue flags for slalom points and grab hot cocoa to warm up. Go far enough and the snow beast wakes up and chases you down the hill. It is fast, so keep your speed up and do not crash. For more winter fun try [Snow Rollers](game:snow-rollers), or race on in [Hill Racer](game:hill-racer) and the other [driving games](hub:driving-games).',
  minutes: 4,
  controls: {
    keyboard: ['Left and Right arrows turn your skis', 'Down arrow points straight downhill', 'Space or Up arrow hops'],
    mouse: ['Move the mouse left or right of the skier to steer toward it'],
    touch: ['Drag left and right, or use the arrow buttons', 'Tap Hop to jump small obstacles'],
  },
  instructions: {
    objective: 'Ski as far as you can before you lose all three hearts or the snow beast catches you.',
    howToPlay: [
      'Your skis point in one of seven directions. Straight down is fastest; across the slope is slow.',
      'Trees, rocks and stumps knock you over: you lose a heart and all your speed.',
      'Moguls slow you down. Hop (Space) over stumps and moguls.',
      'Ramps launch you into the air, over any obstacle.',
      'Pass between a red and a blue flag for slalom points. Hot cocoa gives back a heart.',
      'Further down, the snow beast wakes up and chases you. Keep your speed up or it will catch you.',
    ],
    scoring: 'You score 1 point per metre, 50 per slalom gate and 100 per ramp jump.',
    difficultyNotes: 'Easy has fewer obstacles and the snow beast wakes up at 1,800 m. Normal wakes it at 1,100 m. Hard has a busier slope, a faster beast, and it wakes at 600 m.',
    tips: [
      'Turn early. Your skier carves a little before changing direction.',
      'When the beast is close, hit a ramp: you land at full speed.',
      'Hot cocoa also pushes the beast back.',
    ],
    touchNotes: ['Drag anywhere: the skier turns toward your finger.'],
  },
  achievements: [
    ['km', 'First Kilometre', 'Ski 1,000 m in one run.', 1000, '⛷️', 15],
    ['three-km', 'Mountain Legend', 'Ski 3,000 m in one run.', 3000, '🏔️', 50],
    ['gates', 'Slalom Star', 'Pass 15 gates in one run.', 15, '🚩', 30],
    ['jumps', 'Big Air', 'Hit 8 ramps in one run.', 8, '🪂', 25],
    ['hard', 'Beast Escaper', 'Ski 1,500 m on Hard.', 1500, '👑', 60],
  ],
  load: () => import('./SkiDashGame'),
});
