import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'manor-mystery',
  title: 'Manor Mystery',
  category: 'strategy',
  difficulty: 'medium',
  icon: '🕵️',
  tags: ['deduction', 'detective', 'mystery', 'whodunit', 'board game', 'vs computer', 'logic', 'family'],
  difficultyPicker: 'toolbar',
  short: 'A jewel has vanished from the manor. Ask the other detectives about suspects, rooms and hiding places, and be the first to name who hid it, where and in what.',
  full: 'Manor Mystery is a classic whodunit deduction game against computer detectives. The Duchess’s jewel is missing. Three secret cards describe the case: the suspect who hid it, the room it was hidden in and what it was hidden inside. All the other cards are dealt out, so every card you hold, and every card you are shown, cannot be part of the answer. On your turn, name one suspect, one room and one hiding place. Going round the table, the first detective holding any of them must secretly show you one card. Watch the questions the others ask too: who could not answer, and who showed a card, are clues as well. When you are sure, make your accusation. A right accusation solves the case; a wrong one ends it for you. Your notebook keeps track of what you have learned. For more brain-teasing detective work, try [Logic Grid](game:logic-grid) and [Code Breaker](game:code-breaker), or other [logic puzzles](hub:logic-puzzles).',
  minutes: 12,
  controls: {
    keyboard: ['Tab and Enter to pick cards and press buttons'],
    mouse: ['Pick a suspect, a room and a hiding place, then press Ask', 'Tap notebook cards to mark them'],
    touch: ['Tap a suspect, a room and a hiding place, then Ask', 'Tap notebook cards to mark them'],
  },
  instructions: {
    objective: 'Work out the three secret cards (suspect, room and hiding place) before any computer detective does.',
    howToPlay: [
      'You start with a few cards. None of them is part of the secret.',
      'On your turn, pick one suspect, one room and one hiding place, and press Ask.',
      'Going round the table, the first detective who holds any of the three must show you one of them. Only you see it.',
      'When another detective asks and you hold a matching card, you show one too. If you hold more than one, you choose which.',
      'When you are sure, press Accuse and name all three. Right wins the case; wrong puts you out.',
    ],
    scoring: 'Solving the case scores 1,500 less 100 for every question you asked, at least 150, times 0.6 on Easy and 1.5 on Hard.',
    difficultyNotes: 'Easy has two slower detectives who only learn from the cards they are shown. Normal adds a third detective who also notes who could not answer. Hard detectives use every clue on the table.',
    tips: [
      'Ask about cards you hold yourself to test the other two. If nobody shows anything, those two are the answer.',
      'When a detective cannot answer a question, cross all three cards off for that detective in your head.',
      'Accuse only when you are certain. One wrong guess ends your case.',
    ],
  },
  achievements: [
    ['solve', 'Case Closed', 'Solve your first case.', 1, '🕵️', 20],
    ['sharp', 'Sharp Eyes', 'Solve a case asking 6 questions or fewer.', 1, '🔍', 50],
    ['three', 'Seasoned Detective', 'Solve 3 cases.', 3, '📒', 40],
    ['hard', 'Chief Inspector', 'Solve a case on Hard.', 1, '🏅', 80],
  ],
  load: () => import('./ManorMysteryGame'),
});
