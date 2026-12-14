import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'hue-hide',
  title: 'Hue Hide',
  category: 'casual',
  difficulty: 'easy',
  icon: '🎨',
  tags: ['hide and seek', 'colour', 'color', 'stealth', 'camouflage', 'sneak', 'levels', 'chameleon'],
  short: 'Colour hide and seek: take on the colour of the floor and stay hidden from the seekers until the clock runs out.',
  full: 'Hue Hide is a colour hide and seek game. You are a little blob in a room of red, yellow, green and blue tiles. Press one button and you take on the colour of the floor under you, so you melt into it. Seekers walk the room with torches. If one sees a blob that does not match its floor, it gets suspicious and comes to catch it. Every few seconds a patch of floor flashes and repaints itself, so you have to keep moving and keep blending. Hide behind the furniture, keep your colour right and survive twelve rooms. More sneaky fun: [Maze Muncher](game:maze-muncher) and [Color Switch](game:color-switch), or more [games for kids](hub:games-for-kids).',
  minutes: 6,
  hasLevels: true,
  controls: {
    keyboard: ['Arrow keys or WASD move', 'Space or Enter takes the floor colour'],
    mouse: ['Hold the mouse button to walk toward it', 'Press Space to blend'],
    touch: ['Use the arrows to move, or hold and drag', 'Tap 🎨 to take the floor colour'],
  },
  instructions: {
    objective: 'Stay hidden until the clock in each room runs out, through all twelve rooms.',
    howToPlay: [
      'Stand on a tile and press Space or 🎨: your blob takes that colour.',
      'A seeker can only see inside its torch light, and walls block it.',
      'If a seeker sees you on a floor of another colour, a ? and then a ! appear over you. When it fills up, you are found.',
      'Walking makes you a little easier to spot, even on the right colour. Standing still on a matching tile hides you completely.',
      'A patch of floor flashes before it repaints. Move or blend again after it changes.',
      'Never let a seeker bump into you, colour or not.',
    ],
    scoring: 'You get 10 points a second, 200 for each room, 100 for each other hider still free at the end, and 150 more if no seeker got close to finding you.',
    difficultyNotes: 'Easy: five lives, slower seekers with short torches and a floor that repaints less often. Normal: three lives. Hard: an extra seeker, longer torches and a floor that repaints often.',
    tips: [
      'Big patches of one colour are the safest places to wait.',
      'If the floor flashes under you, step onto the next patch before it changes.',
      'The other hiders are a handy distraction: seekers chase whoever stands out.',
      'Corners behind furniture are out of most torch light.',
    ],
    touchNotes: ['Hold your finger on the room and your blob walks toward it. Tap 🎨 to blend.'],
  },
  achievements: [
    ['first', 'Now You See Me', 'Clear your first room.', 1, '🙈', 10],
    ['rooms', 'Room Hopper', 'Clear 6 rooms in one run.', 6, '🚪', 20],
    ['blends', 'Quick Change', 'Change colour 50 times in one run.', 50, '🎨', 15],
    ['ghost', 'Invisible', 'Clear 5 rooms in one run without a close call.', 5, '👻', 30],
    ['all', 'Master of Hiding', 'Clear all 12 rooms.', 1, '🏆', 40],
    ['hard', 'Chameleon', 'Clear all 12 rooms on Hard.', 1, '🦎', 80],
  ],
  load: () => import('./HueHideGame'),
});
