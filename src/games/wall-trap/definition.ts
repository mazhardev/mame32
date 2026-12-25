import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'wall-trap',
  title: 'Wall Trap',
  category: 'arcade',
  difficulty: 'medium',
  icon: '🧊',
  tags: ['walls', 'bouncing balls', 'territory', 'retro', 'levels', 'timing', 'classic'],
  short: 'Build walls to trap bouncing balls into smaller and smaller spaces. Box in three quarters of the field to clear the level, but do not let a ball hit a wall while it grows.',
  full: 'Wall Trap is a retro territory game in the style of the classic ball-trapping game from the early days of Windows. Red balls bounce around an open field. Click a spot and a wall grows out from it in both directions until it reaches the edges. When it is finished, any area with no ball inside is filled in and becomes yours. Close in 75% of the field to finish the level. The catch: if a ball touches a wall while it is still growing, that half breaks and you lose a life. Each level adds another ball and another life. Switch between up-down and left-right walls with X, the button, or simply swipe in the direction you want. For more retro arcade action try [Light Trails](game:light-trails) and [Brick Breaker](game:brick-breaker), or see more [classic games](hub:classic-games).',
  minutes: 6,
  controls: {
    keyboard: ['Arrow keys move the build cursor', 'Space builds a wall', 'X switches between up-down and left-right'],
    mouse: ['Click an empty spot to build', 'Drag a little up-down or left-right while clicking to choose the direction'],
    touch: ['Tap an empty spot to build', 'Swipe up-down or left-right from a spot to build that way', 'The ↔ ↕ button switches direction'],
  },
  instructions: {
    objective: 'Fill in 75% of the field on each level without losing all your lives.',
    howToPlay: [
      'Pick an empty spot. A wall grows from it in both directions: red one way, blue the other.',
      'When a half reaches a wall or the edge it turns solid.',
      'Any closed-off area without a ball in it is filled in for you.',
      'If a ball touches a half while it is still growing, that half breaks and you lose a life.',
      'Reach 75% filled to clear the level. The next level has one more ball and one more life.',
    ],
    scoring: 'Every cell you fill is worth points times the level number. Clearing a level adds a bonus for the extra area over 75%, the lives you have left and how quickly you finished.',
    difficultyNotes: 'Easy has slow balls and fast-growing walls. Normal and Hard speed up the balls and slow down the walls.',
    tips: [
      'Build close to the edges first: short walls finish before a ball can reach them.',
      'Wait until the balls are heading away from the line you want.',
      'Trap a single ball in a small box and the rest of the field fills in faster.',
    ],
    touchNotes: ['A quick swipe chooses the direction and builds in one move.'],
  },
  achievements: [
    ['first', 'Boxed In', 'Clear your first level.', 1, '🧊', 10],
    ['five', 'Wall Builder', 'Clear 5 levels in one game.', 5, '🧱', 30],
    ['ten', 'Master Mason', 'Clear 10 levels in one game.', 10, '🏰', 60],
    ['area', 'Land Grab', 'Fill in 90% of a field.', 90, '📐', 30],
    ['hard', 'Steel Walls', 'Clear 3 levels on Hard.', 3, '👑', 50],
  ],
  load: () => import('./WallTrapGame'),
});
