import { emptyInput } from '../_shared/arcade/kit';
import { pickHook, update } from './engine';
import type { State } from './engine';

/**
 * A simple swinger for the tests: grab the next hook while falling, let go
 * when the swing is heading up and forward past the hook.
 */
export function botHold(s: State): boolean {
  if (!s.started) return true;
  if (s.rope >= 0) {
    const h = s.hooks[s.rope];
    const next = s.hooks[s.rope + 1];
    if (s.x > h.x + 30 && s.vy < -40 && s.vx > 150) return false;
    // Keep swinging if the next hook is not reachable yet.
    return !next || s.x < h.x + 30 || s.vy >= -40;
  }
  const i = pickHook(s);
  return i >= 0 && s.vy > -60 && s.hooks[i].x > s.x + 20;
}

export function botPlay(s: State, seconds: number) {
  const dt = 1 / 60;
  const input = emptyInput();
  for (let t = 0; t < seconds && !s.over; t += dt) {
    input.held.clear();
    if (botHold(s)) input.held.add('action');
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}
