import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'hand-cricket',
  title: 'Hand Cricket',
  category: 'sports',
  difficulty: 'easy',
  icon: '🏏',
  tags: ['cricket', 'odd or even', 'fingers', 'playground', 'pakistan', 'india', 'vs computer', 'quick'],
  multiplayer: 'vs-ai',
  short: 'The playground finger cricket game: show a number from 1 to 6 with the computer. Score your number, but match the bowler and you are out!',
  full: 'Hand Cricket is the cricket game children across Pakistan, India and Bangladesh play with nothing but their fingers. Call odd or even and show a number to win the toss, then choose to bat or bowl. On every ball you and the computer show a number from 1 to 6 at the same time (six is a thumbs up). When you bat, you score the number you show, but if the bowler shows the same number, you are out. When you bowl, try to guess the batter’s number. Each side bats for three overs or three wickets, and the second side chases the target. The computer watches the numbers you like to pick, so keep it guessing. For real bat and ball action, try [Cricket Batting](game:cricket-batting) and [Cricket Super Over](game:cricket-super-over), or all the [cricket games](hub:cricket-games).',
  minutes: 4,
  controls: {
    keyboard: ['Tab to a number and press Enter'],
    mouse: ['Click a number from 1 to 6'],
    touch: ['Tap a number from 1 to 6'],
  },
  instructions: {
    objective: 'Score more runs than the computer.',
    howToPlay: [
      'Call odd or even, then show a number. If the total matches your call, you choose to bat or bowl.',
      'On each ball, both players show a number from 1 to 6 at the same moment.',
      'The batter scores the number they show, unless both numbers are the same: then the batter is out.',
      'Each innings lasts three overs (18 balls) or three wickets.',
      'The second side wins by passing the first side’s score.',
    ],
    scoring: '5 points per run you score, 20 per wicket you take and 300 for winning.',
    difficultyNotes: 'On Easy the computer picks at random. On Normal it learns which numbers you show most. On Hard it also learns what you tend to show after each number.',
    tips: [
      'Mix up your numbers: patterns get caught.',
      'Big numbers score more but are what bowlers expect.',
      'When chasing a small total, safe singles and twos are enough.',
    ],
    touchNotes: ['The big number buttons work the same for the toss, batting and bowling.'],
  },
  achievements: [
    ['win', 'Gully Champion', 'Win a match.', 1, '🏏', 10],
    ['sixes', 'Six Machine', 'Hit 4 sixes in one innings.', 4, '6️⃣', 20],
    ['fifty', 'Half Century', 'Score 50 runs in one innings.', 50, '🎯', 30],
    ['wickets', 'Bowled Them Out', 'Take all 3 wickets in an innings.', 3, '🎳', 20],
    ['hard', 'Mind Reader', 'Win a match on Hard.', 1, '👑', 45],
  ],
  load: () => import('./HandCricketGame'),
});
