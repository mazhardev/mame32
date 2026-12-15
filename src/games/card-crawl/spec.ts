import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'card-crawl',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Floor',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'HP', value: `${Math.max(0, s.hp)}/${s.maxHp}` },
    { label: 'Deck', value: String(s.deckList.length) },
  ],
  winTitle: 'The Warden falls! 👑',
  winMessage: 'You cleared all ten floors of the dungeon.',
  details: (s) => [
    { label: 'Damage taken', value: String(s.hurt) },
    { label: 'Biggest hit', value: String(s.biggestHit) },
  ],
  progress: (s) => ({ big: s.biggestHit }),
  customKeys: ['1', '2', '3', '4', '5', '6', '7', '8', '0', 'e'],
  startHint: 'Tap a card to play it. Each turn you get 3 energy. Block what the foe is about to hit you with, then attack. Win a fight to add a new card to your deck.',
});
