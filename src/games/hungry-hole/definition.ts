import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'hungry-hole',
  title: 'Hungry Hole',
  category: 'arcade',
  difficulty: 'easy',
  icon: '🕳️',
  tags: ['hole', 'eat and grow', 'io', 'vs computer', 'city', 'arcade'],
  short: 'Steer a hole around town, swallow everything that fits and grow bigger than the rival holes.',
  full: 'An eat-and-grow arcade game played offline against computer rivals. You are a hole in the ground in a small town. Glide under cones, walkers and benches and they tip in; every bite makes your hole wider, so soon cars, trees, buses, houses and finally the towers in the middle of town fit too. Rival holes are growing at the same time, and a hole that is clearly bigger than another can swallow it whole, so keep away from bigger holes and go after smaller ones. Whoever is biggest when the two-minute clock runs out wins. For another game where you grow by eating, try [Neon Serpents](game:neon-serpents) or [Snake](game:snake), or see all [games against the computer](hub:games-against-computer).',
  minutes: 3,
  multiplayer: 'vs-ai',
  controls: {
    keyboard: ['Arrow keys or WASD to move', 'P to pause, R to restart'],
    mouse: ['Point where you want the hole to go'],
    touch: ['Hold your finger on the map where you want to go'],
  },
  instructions: {
    objective: 'Be the biggest hole in town when the clock runs out.',
    howToPlay: [
      'Your hole moves towards your finger, the mouse pointer or the arrow keys.',
      'Anything clearly smaller than your hole falls in when it is mostly over the hole. Bigger things just sit on top.',
      'Every bite makes your hole wider, so bigger and bigger things start to fit.',
      'A hole a fifth bigger than another can swallow it. A swallowed hole comes back small a few seconds later.',
      'The round lasts two minutes. The leaderboard in the corner shows everyone’s size.',
    ],
    scoring: 'Points for everything you eat (a cone is 1, a tower 120), 50 extra for each hole you swallow, and 300, 150 or 50 for finishing first, second or third.',
    difficultyNotes:
      'Easy: two slower rivals that never come after you. Normal: three rivals that sometimes hunt smaller holes. Hard: four full-speed rivals that hunt often.',
    tips: [
      'Eat lots of small things first; size comes quickly early on.',
      'Walkers run away from a hole that can eat them, so corner them against a building.',
      'The towers in the middle of town are worth the most. Head there once you are big enough.',
      'Check the leaderboard before you get close to another hole.',
    ],
    touchNotes: ['Keep your finger down where you want to go; lift it to stop.'],
  },
  achievements: [
    ['eat', 'Bottomless', 'Eat 150 things in one round.', 150, '🕳️', 20],
    ['tower', 'Skyline Snack', 'Swallow a tower.', 1, '🏢', 30],
    ['swallow', 'Hole in One', 'Swallow a rival hole.', 1, '🌀', 20],
    ['win', 'Biggest in Town', 'Finish first on any difficulty.', 1, '🏆', 30],
    ['hard', 'Black Hole', 'Finish first on Hard.', 1, '⚫', 50],
  ],
  load: () => import('./HungryHoleGame'),
});
