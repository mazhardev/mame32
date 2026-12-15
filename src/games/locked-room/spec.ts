import { campaign } from '../_shared/arcade/campaign';
import { render } from './draw';
import { H, LEVEL_COUNT, W, create, update } from './engine';

export const { makeSpec, starts, describe } = campaign({
  id: 'locked-room',
  width: W,
  height: H,
  levels: LEVEL_COUNT,
  unit: 'Room',
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Items', value: String(s.inventory.length) },
    { label: 'Score', value: s.score.toLocaleString() },
  ],
  winTitle: 'You escaped every room! 🗝️',
  details: (s) => [
    { label: 'Rooms with no hint', value: String(s.noHintRooms) },
    { label: 'Wrong codes', value: String(s.wrongCodes) },
  ],
  progress: (s) => ({ clean: s.noHintRooms }),
  startHint: 'Tap objects to search the room. Read every clue, collect items and crack the codes to open the door.',
});
