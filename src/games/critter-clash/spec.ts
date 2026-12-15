import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'critter-clash',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Battle',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Hearts', value: String(Math.max(0, s.hearts)) },
    { label: 'Gold', value: String(s.gold) },
  ],
  winTitle: 'Critter champions! 🏆',
  winMessage: 'Your little army won all ten battles.',
  details: (s) => [{ label: 'Highest critter level', value: String(s.topLevel) }],
  progress: (s) => ({ level: s.topLevel }),
  customKeys: ['1', '2', '3', '4', '5', 'r', 's'],
  startHint: 'Buy critters with your 10 gold, line them up and press Fight. Battles play out on their own: the two front critters trade hits until one side is gone.',
});
