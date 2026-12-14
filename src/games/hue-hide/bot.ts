import { emptyInput, inputWith } from '../_shared/arcade/kit';
import type { Action, Input } from '../_shared/arcade/kit';
import { HIDER_R, SEEKER_R, WALL, tileAt } from './engine';
import type { State } from './engine';

/**
 * A simple player for tests and balance checks: keeps its colour matched to
 * the floor, sidesteps a seeker that comes close, and steps off a patch that
 * is about to be repainted.
 */
export function botPlay(s: State): Input {
  const p = s.player;
  if (s.bannerT > 0) return emptyInput();
  const pressed: Action[] = [];
  const held: Action[] = [];
  let ax = 0;
  let ay = 0;
  for (const k of s.seekers) {
    const d = Math.hypot(p.x - k.x, p.y - k.y);
    if (d < SEEKER_R + HIDER_R + 40) {
      ax += (p.x - k.x) / d;
      ay += (p.y - k.y) / d;
    }
  }
  if (ax || ay) {
    // Step aside, choosing a way that is not a wall.
    const options: [number, number, Action][] = [
      [1, 0, 'right'],
      [-1, 0, 'left'],
      [0, 1, 'down'],
      [0, -1, 'up'],
    ];
    let best: Action | null = null;
    let score = -Infinity;
    for (const [dx, dy, a] of options) {
      if (tileAt(s.tiles, p.x + dx * (HIDER_R + 8), p.y + dy * (HIDER_R + 8)) === WALL) continue;
      const v = dx * ax + dy * ay;
      if (v > score) {
        score = v;
        best = a;
      }
    }
    if (best) held.push(best);
  }
  if (tileAt(s.tiles, p.x, p.y) !== p.color) pressed.push('action');
  return inputWith(held, pressed);
}
