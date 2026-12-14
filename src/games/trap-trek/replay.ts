import { emptyInput } from '../_shared/arcade/kit';
import type { Action } from '../_shared/arcade/kit';
import { create, update } from './game';
import type { State } from './game';

/**
 * Replays a written-down way through a room, for tests. A script is a list
 * of steps separated by spaces: R / L / W hold right, left or nothing for the
 * given seconds, and a J in front presses jump at the start of the step
 * (R0.4, JR0.5, JW0.3). Keys are the raw keys, so on a mirrored level R
 * walks left.
 */
export function replay(levelIndex: number, script: string, step = 1 / 60): { state: State; cleared: boolean; died: boolean; trace: string[] } {
  const s = create('normal', Math.random, levelIndex);
  const trace: string[] = [];
  let died = false;
  const input = emptyInput();
  for (const tok of script.trim().split(/\s+/)) {
    const m = /^(J?)([RLW])([\d.]+)$/.exec(tok);
    if (!m) throw new Error(`bad step ${tok}`);
    const held: Action | null = m[2] === 'R' ? 'right' : m[2] === 'L' ? 'left' : null;
    input.held.clear();
    if (held) input.held.add(held);
    if (m[1]) input.pressed.add('action');
    for (let t = 0; t < Number(m[3]) - 1e-9; t += step) {
      s.time += step;
      update(s, step, input);
      input.pressed.clear();
      if (s.phase === 'dead') died = true;
      if (s.levelIndex !== levelIndex || s.over) break;
    }
    trace.push(`${tok}: x=${(s.p.x / 20).toFixed(2)} y=${(s.p.y / 20).toFixed(2)} ${s.phase} door=${s.door}`);
    if (s.levelIndex !== levelIndex || s.over) break;
  }
  // Let a clear finish.
  for (let t = 0; t < 1 && s.levelIndex === levelIndex && !s.over; t += step) update(s, step, emptyInput());
  return { state: s, cleared: s.levelIndex !== levelIndex || s.won, died, trace };
}
