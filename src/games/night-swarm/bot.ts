import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { ENEMIES, update } from './engine';
import type { State, UpgradeId } from './engine';

const PREFER: UpgradeId[] = ['blades', 'bolt', 'nova', 'might', 'heart', 'haste', 'speed', 'magnet'];

/**
 * A simple survivor for the tests: walk away from the crowd, toward the
 * nearest gem when it is safe, and take weapons before anything else.
 */
export function botInput(s: State, input: Input) {
  input.held.clear();
  input.pressed.clear();
  if (s.choices.length) {
    let best = 0;
    s.choices.forEach((c, i) => {
      if (PREFER.indexOf(c) < PREFER.indexOf(s.choices[best])) best = i;
    });
    input.pressed.add((['action', 'action2', 'action3'] as const)[best]);
    return;
  }
  let fx = 0;
  let fy = 0;
  for (const e of s.enemies) {
    const dx = s.x - e.x;
    const dy = s.y - e.y;
    const d2 = dx * dx + dy * dy + 1;
    if (d2 > 200 * 200) continue;
    const w = (ENEMIES[e.kind].r + 10) / d2;
    fx += dx * w;
    fy += dy * w;
  }
  // A gentle pull back toward the start keeps the bot from wandering off.
  fx -= s.x * 0.00002;
  fy -= s.y * 0.00002;
  const g = s.gems[0];
  if (g && Math.hypot(fx, fy) < 0.02) {
    fx += (g.x - s.x) * 0.0002;
    fy += (g.y - s.y) * 0.0002;
  }
  if (Math.abs(fx) > 0.002) input.held.add(fx > 0 ? 'right' : 'left');
  if (Math.abs(fy) > 0.002) input.held.add(fy > 0 ? 'down' : 'up');
}

export function botPlay(s: State, seconds: number) {
  const dt = 1 / 30;
  const input = emptyInput();
  for (let t = 0; t < seconds && !s.over; t += dt) {
    botInput(s, input);
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}
