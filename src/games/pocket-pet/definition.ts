import { defineGame } from '../_shared/defineGame';

export const game = defineGame({
  id: 'pocket-pet',
  title: 'Pocket Pet',
  category: 'casual',
  difficulty: 'easy',
  icon: '🐣',
  tags: ['virtual pet', 'tamagotchi style', 'pet care', 'cute', 'kids', 'idle', 'feed', 'grow'],
  hasSaveState: true,
  short: 'Hatch an egg and raise a cute little pet: feed it, play, give it baths and put it to bed. Good care makes it grow up, and it remembers you between visits.',
  full: 'Pocket Pet is a virtual pet in the spirit of the keychain pets that took over playgrounds around the world. Tap the egg until it hatches, then look after your new friend. Its food, fun, energy, cleanliness and health drop over time, so feed it apples, noodles or cake, play ball, wash it, clean up after it and turn out the lights when it gets sleepy. Earn coins in the Bubble Pop mini-game to buy food and medicine. Keep it happy and it grows from a baby into a child, a teen and finally an adult. Your pet is saved in your browser, and while you are away it only gets a little hungry; it never comes to harm. Like caring games? Try [Farm Simulator](game:farm-simulator), the [idle games](hub:idle-games) and [Character Dress-Up](game:character-dress-up).',
  minutes: 12,
  controls: {
    keyboard: ['Tab to the buttons and press Enter', 'Press Enter on the pet to pet it'],
    mouse: ['Click the egg to hatch it, then use the buttons to care for your pet', 'Click bubbles in Bubble Pop to earn coins'],
    touch: ['Tap the egg to hatch it, then use the buttons to care for your pet', 'Tap bubbles in Bubble Pop to earn coins'],
  },
  instructions: {
    objective: 'Raise your pet from an egg to an adult by keeping it happy and healthy.',
    howToPlay: [
      'Tap the egg a few times to hatch it.',
      'Watch the five bars. Feed your pet when food is low, play when fun is low, put it to sleep when it is tired, and wash it when it is dirty.',
      'Clean up messes quickly with Wash. Leaving them makes your pet ill.',
      'If your pet gets ill, give it medicine.',
      'Play Bubble Pop to earn coins for food and medicine. You also earn a coin every 30 seconds your pet is happy.',
      'Your pet grows while its overall mood is above half and it is healthy.',
    ],
    scoring: 'Your pet grows into an adult after 12 minutes of good care. The faster it grows up, the higher your score.',
    difficultyNotes: 'Needs drop more slowly on Easy and faster on Hard. Time away counts for less on Easy.',
    tips: [
      'Noodles fill your pet up the most; cake is a treat that cheers it up but is not healthy.',
      'A sleeping pet gets its energy back quickly and needs little else.',
      'Pet your pet by tapping it. It loves the attention.',
    ],
  },
  achievements: [
    ['hatch', 'It’s Alive!', 'Hatch your egg.', 1, '🥚', 10],
    ['adult', 'All Grown Up', 'Raise your pet to an adult.', 1, '🌟', 50],
    ['meals', 'Little Chef', 'Feed your pet 25 times.', 25, '🍎', 15],
    ['bubbles', 'Bubble Champ', 'Pop 20 bubbles in one round of Bubble Pop.', 20, '🫧', 20],
    ['happy', 'Best Friends', 'Get all five needs above 90 at once.', 1, '💖', 25],
  ],
  load: () => import('./PocketPetGame'),
});
