import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'beach-volley',
  title: 'Beach Volley',
  category: 'sports',
  difficulty: 'easy',
  icon: '🏐',
  tags: ['volleyball', 'beach volleyball', 'spike', 'sports', 'vs computer', '1v1', 'summer'],
  short: 'One on one volleyball on a sunny beach. Bump the ball over the net, place it long or short and jump to spike past ten rivals.',
  full: 'Beach Volley is an easy to learn volleyball game for one player against the computer. Run under the ball and it bounces off you toward the net. Hold forward for a long pass to the back of the sand or back for a short one that drops just over the net. When the ball hangs high near the net, jump and hold spike to hammer it down. Each side gets three touches, and the ball landing on your sand gives the point away. Win ten matches on the beach. For another net game try [Shuttle Smash](game:shuttle-smash), or find more [games against the computer](hub:games-against-computer).',
  minutes: 10,
  hasLevels: true,
  controls: {
    keyboard: ['Left and Right or A and D: move', 'Hold Right or Left while bumping: long or short pass', 'Up or W: jump', 'Hold Space: spike'],
    touch: ['Left and right buttons move', 'Jump and Spike buttons'],
  },
  instructions: {
    objective: 'Win all ten matches against the computer.',
    howToPlay: [
      'The ball bounces off your body. Stand a little behind it to send it toward the net.',
      'Hold toward the net when it touches you for a long pass, or away for a short one.',
      'Jump near the net with spike held to smash a high ball down.',
      'You get three touches per side. If the ball lands on your sand, the rival scores.',
    ],
    scoring: 'Each point you win is 25 score. A match win adds 200 plus 20 for each point of margin.',
    difficultyNotes: 'Easy matches go to 5 points. Normal goes to 6. Hard goes to 7 with quick rivals who spike more, and only two hearts.',
    tips: [
      'Send the ball long when the rival stands near the net, and short when they stand deep.',
      'A rival who has to run far often misjudges the ball.',
      'Spikes are the fastest way to win a point.',
    ],
    touchNotes: ['Hold Spike while you jump near the net.'],
  },
  achievements: [
    ['first', 'First Win', 'Win your first match.', 1, '🏐', 10],
    ['spike', 'Spike Master', 'Land 15 spikes in one run.', 15, '💥', 25],
    ['all', 'Beach Champion', 'Beat all ten rivals.', 1, '🏆', 40],
    ['hard', 'Sand Legend', 'Beat all ten rivals on Hard.', 1, '👑', 80],
  ],
  load: () => import('./BeachVolleyGame'),
});
