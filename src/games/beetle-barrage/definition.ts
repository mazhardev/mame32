import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'beetle-barrage',
  title: 'Beetle Barrage',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🐛',
  tags: ['shooter', 'bugs', 'garden', 'retro', 'waves', 'mushrooms', 'classic arcade'],
  short: 'A long beetle chain winds down through a mushroom garden. Shoot it to pieces before it reaches you, and watch out for the jumping spider.',
  full: 'Beetle Barrage is a retro garden shooter in the style of the famous early-eighties bug blasting arcade classic. A chain of beetle segments marches across the screen and drops a row every time it bumps into a mushroom or the edge. Each segment you hit turns into a new mushroom and splits the chain, so the pieces start to wander on their own. You can move freely in the bottom of the garden, but so does a jumping spider that eats mushrooms and is worth big points if you hit it up close. Fleas drop in to plant new mushrooms when your patch gets too clear. Clear the whole chain for a bonus and a faster, longer one. For more retro shooting try [Alien Defender](game:alien-defender) and [Space Shooter](game:space-shooter), or browse more [space shooter games](hub:space-shooter-games).',
  minutes: 6,
  controls: {
    keyboard: ['Arrow keys or WASD move', 'Hold Space to fire'],
    mouse: ['Move the mouse to steer the shooter', 'Hold the button to fire'],
    touch: ['Drag anywhere to move; the shooter fires while your finger is down'],
  },
  instructions: {
    objective: 'Survive as many beetle waves as you can and score high.',
    howToPlay: [
      'The beetle chain walks sideways and drops a row each time it hits a mushroom or the edge.',
      'Shoot segments to break the chain. Each one you hit becomes a mushroom.',
      'Mushrooms take three shots to clear.',
      'Your shooter moves only in the bottom part of the garden, and mushrooms block it.',
      'Touching a beetle, the spider or a flea costs a life. Damaged mushrooms grow back after.',
    ],
    scoring: 'Heads are worth 100 and body segments 10. The spider is worth 300, 600 or 900 the closer it is when hit. Fleas are 200, cleared mushrooms 1, and every finished wave 500. An extra life comes every 12,000 points.',
    difficultyNotes: 'Easy has a short, slow chain and fewer mushrooms. Normal and Hard bring longer, faster chains through a denser garden.',
    tips: [
      'Clear a lane through the mushrooms above you so your shots reach the chain sooner.',
      'Hit the head: the rest of the chain is worth less but it is the head that steers.',
      'Wait for the spider to come close before you shoot it for 900 points.',
    ],
    touchNotes: ['Your finger can be anywhere: the shooter copies how your finger moves.'],
  },
  achievements: [
    ['wave', 'Pest Control', 'Clear the first wave.', 1, '🐛', 10],
    ['five', 'Garden Guardian', 'Clear 5 waves in one game.', 5, '🍄', 35],
    ['score', 'Bug Blaster', 'Score 10,000 points.', 10000, '💥', 30],
    ['spiders', 'Spider Catcher', 'Hit 5 spiders in one game.', 5, '🕷️', 25],
    ['hard', 'Iron Gnome', 'Clear 3 waves on Hard.', 3, '👑', 50],
  ],
  load: () => import('./BeetleBarrageGame'),
});
