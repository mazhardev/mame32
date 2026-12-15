import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'beat-tiles',
  title: 'Beat Tiles',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🎹',
  tags: ['music', 'rhythm', 'tap', 'piano', 'songs', 'reflex', 'notes'],
  short: 'Tap the glowing tiles as they slide down to play the melody note by note. Eight songs, from Twinkle Star to a fast finale.',
  full: 'Beat Tiles is a tap to the music rhythm game. Glowing tiles slide down four neon lanes, and every tile you tap plays the next note of the song, so a clean run plays the whole tune. Tap each tile as it reaches the white line. Tapping an empty lane or letting a tile slip past costs a heart. There are eight songs: six well known traditional tunes such as Twinkle Star, Ode to Joy and Brother John, and two new tracks written for this game. Each song is faster than the last. On a computer use D, F, J and K. Want more music and memory fun? Try [Simon Memory](game:simon-memory) or more [quick games](hub:quick-games).',
  minutes: 5,
  hasLevels: true,
  controls: {
    keyboard: ['D F J K: tap the four lanes', 'Arrow keys also tap the lanes'],
    mouse: ['Click a tile'],
    touch: ['Tap the tiles, with as many fingers as you like'],
  },
  instructions: {
    objective: 'Play all eight songs without running out of hearts.',
    howToPlay: [
      'Tiles slide down four lanes. Each one is a note of the song.',
      'Tap a tile before it slides off the bottom. Taps right on the white line count as Perfect.',
      'Taller tiles are longer notes. One tap plays them.',
      'Tapping a lane with no tile, or missing a tile, costs a heart.',
    ],
    scoring: 'Each tile gives 10 points, 15 for a Perfect tap, multiplied by one more for every 10 in your combo. A song with no slips gives 200 more.',
    difficultyNotes: 'Easy plays songs a little slower and gives 5 hearts. Normal is the written tempo with 3 hearts. Hard plays faster with 2 hearts.',
    tips: [
      'Watch the tile just above the line, not the top of the screen.',
      'Use two thumbs on a phone, one for each side.',
      'The lanes follow the tune: a higher note moves right, a lower note moves left.',
    ],
    touchNotes: ['Several fingers can tap at the same time.'],
  },
  achievements: [
    ['first', 'First Tune', 'Finish your first song.', 1, '🎵', 10],
    ['combo', 'On the Beat', 'Reach a 40 tile combo.', 40, '🔥', 25],
    ['all', 'Full Album', 'Play all eight songs.', 1, '💿', 40],
    ['hard', 'Virtuoso', 'Play all eight songs on Hard.', 1, '👑', 80],
  ],
  load: () => import('./BeatTilesGame'),
});
