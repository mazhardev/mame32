import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { isDown, toScreen } from './engine';
import type { State } from './engine';

/**
 * A test player: waits for things to settle, then aims at the bottom of
 * the tallest piece still standing, with meteors first on tall towers.
 */
export function botPlay(s: State): Input {
  const input = emptyInput();
  if (s.phase !== 'play' || s.bannerT > 0 || s.calm < 0.6) return input;
  const standing = s.pieces.filter((p) => !isDown(p));
  if (!standing.length) return input;
  const top = standing.reduce((a, b) => (b.body.getPosition().y > a.body.getPosition().y ? b : a));
  const x = top.body.getPosition().x;
  if (s.meteorsLeft > 0 && s.tool !== 'meteor') {
    input.pressed.add('action2');
    return input;
  }
  if (s.meteorsLeft <= 0 && s.tool !== 'bomb') {
    input.pressed.add('action2');
    return input;
  }
  const y = s.tool === 'meteor' ? 5 : 0.6;
  const p = toScreen(x, y);
  input.pointer.x = p.x;
  input.pointer.y = p.y;
  input.pointer.pressed = true;
  return input;
}
