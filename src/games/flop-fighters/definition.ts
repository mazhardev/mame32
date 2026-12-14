import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'flop-fighters',
  title: 'Flop Fighters',
  category: 'action',
  difficulty: 'easy',
  icon: '🤸',
  tags: ['ragdoll', 'fighting', 'physics', 'brawl', 'funny', 'versus', 'bot', 'boxing'],
  short: 'A wobbly ragdoll brawl: punch and kick a floppy computer fighter until it drops. Best of three rounds.',
  full: 'Flop Fighters is a physics fighting game where both fighters are floppy ragdolls. Arms swing, legs wobble and every punch lands a little differently. Walk in, throw punches and kicks, and knock the health bar of the computer fighter down to zero. Hits to the head do more damage, and a big hit leaves the other fighter dizzy for a moment. Win two rounds to take the match. Want more fights? Try [Boxing](game:boxing) and [Dojo Duel](game:dojo-duel), or more [games against the computer](hub:games-against-computer).',
  minutes: 3,
  controls: {
    keyboard: ['← → or A D walk', '↑ or W jump', 'Space, Z or J punch', 'X or K kick'],
    touch: ['Left and right buttons walk', '👊 punches, 🦵 kicks, ⤒ jumps'],
  },
  instructions: {
    objective: 'Knock the computer fighter out, or have more health when the clock runs out, in two rounds before it does the same to you.',
    howToPlay: [
      'Walk toward the other fighter. Your fighter always turns to face it.',
      'Punch aims at the head and kick aims at the body. Each has a short wait before you can throw it again.',
      'Only a fast swing hurts. Just bumping into each other does nothing.',
      'A big hit makes a fighter dizzy for a moment, so it cannot attack or walk.',
      'Each round lasts 60 seconds. The first to win two rounds wins the match.',
    ],
    scoring: 'You get 10 points for each point of damage you deal, 500 for each round you win and 5 more for each point of health you have left at the end of that round.',
    difficultyNotes: 'Easy: the bot thinks slowly, hits softly and takes extra damage. Normal: a fair fight. Hard: the bot attacks often and takes a little less damage.',
    tips: [
      'Kicks reach farther than punches. Kick when the bot is just out of punching range.',
      'Step back after a swing so the bot hits the air.',
      'Head hits do more damage, so punch when you are close.',
      'Jump to get out of a corner.',
    ],
    touchNotes: ['Use the arrows at the bottom left to walk and the buttons at the bottom right to jump, punch and kick.'],
  },
  achievements: [
    ['round', 'First Flop', 'Win a round.', 1, '🥊', 10],
    ['match', 'Match Winner', 'Win a match.', 1, '🏆', 20],
    ['big', 'Haymaker', 'Land a hit worth 15 damage or more.', 15, '💥', 20],
    ['heads', 'Head Hunter', 'Land 10 head hits in one match.', 10, '🎯', 25],
    ['perfect', 'Not a Scratch', 'Win a round without losing any health.', 1, '✨', 40],
    ['hard', 'Floppy Legend', 'Win a match on Hard.', 1, '👑', 60],
  ],
  load: () => import('./FlopFightersGame'),
});
