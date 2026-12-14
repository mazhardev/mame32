import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'rope-rush',
  title: 'Rope Rush',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🪢',
  tags: ['rope', 'swing', 'one-button', 'endless', 'physics', 'timing', 'distance'],
  short: 'Hold to grab a hook, swing, let go to fly. How far can you go before the river gets you?',
  full: 'Rope Rush is a one-button swinging game. Hold to shoot your rope at the nearest hook, swing low and fast, then let go at the right moment to fly to the next one. The rope reels in as it catches, so every good swing makes you faster. Grab stars on the way and never touch the river below. Easy to learn and hard to stop playing. More one-button fun: [Sky Hopper](game:sky-hopper) and [Jetpack Runner](game:jetpack-runner), or browse [quick games](hub:quick-games).',
  minutes: 3,
  controls: {
    keyboard: ['Hold Space or ↑ to grab a hook, let go to fly'],
    mouse: ['Hold the mouse button to grab a hook, let go to fly'],
    touch: ['Hold the screen to grab a hook, let go to fly'],
  },
  instructions: {
    objective: 'Swing from hook to hook as far as you can without falling into the river.',
    howToPlay: [
      'Hold to shoot your rope at the nearest hook within reach. A green ring shows which hook you would catch.',
      'While you hold, you swing. The rope pulls in a little when it catches, which speeds you up.',
      'Let go to fly. Let go while you are swinging up and forward to fly furthest.',
      'Grab the next hook before you fall. If you touch the river, the run is over.',
    ],
    scoring: '1 point for every 10 pixels of distance (half a metre) and 25 points per star.',
    difficultyNotes: 'Easy: long rope and close hooks. Normal: shorter rope and wider gaps. Hard: the shortest rope, the widest gaps and hooks that bob up and down.',
    tips: [
      'Let go just after the bottom of the swing, while you are rising.',
      'If the next hook is out of reach, keep swinging and try on the next pass.',
      'Gaps get wider the further you go, so build speed early.',
    ],
    touchNotes: ['Hold anywhere on the game to swing and lift your finger to let go.'],
  },
  achievements: [
    ['hundred', 'Swinging Start', 'Swing 100 metres in one run.', 1, '🪢', 10],
    ['distance', 'Jungle Express', 'Swing 500 metres in one run.', 500, '🌴', 30],
    ['stars', 'Star Catcher', 'Catch 30 stars in one run.', 30, '⭐', 20],
    ['flight', 'Long Hauler', 'Fly 15 metres without a rope.', 15, '🕊️', 20],
    ['hard', 'Hard Rope', 'Swing 300 metres on Hard.', 300, '👑', 50],
  ],
  load: () => import('./RopeRushGame'),
});
