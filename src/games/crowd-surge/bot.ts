import { emptyInput } from '../_shared/arcade/kit';
import { SPEED, TRACK, applyOp, crowdRadius, sawX, update } from './engine';
import type { Saw, State } from './engine';

/**
 * A test player: steer to the better side of the next gate, and away from
 * saws that will reach the crowd soon.
 */
export function botTarget(s: State): number {
  const next = s.level.things.find((t) => t.z > s.dist && (t.kind !== 'saw' || !t.hit) && (t.kind !== 'rival' || t.count > 0));
  if (!next) return TRACK / 2;
  if (next.kind === 'gate') {
    const l = applyOp(s.count, next.left);
    const r = applyOp(s.count, next.right);
    return l >= r ? TRACK * 0.25 : TRACK * 0.75;
  }
  if (next.kind === 'saw') {
    const eta = (next.z - s.dist) / SPEED;
    const fake = { ...s, time: s.time + eta } as State;
    const x = sawX(fake, next as Saw);
    const r = crowdRadius(s.count);
    return x > TRACK / 2 ? r : TRACK - r;
  }
  return TRACK / 2;
}

export function botPlay(s: State, seconds: number, untilLevel = Infinity) {
  const dt = 1 / 60;
  const input = emptyInput();
  for (let t = 0; t < seconds && !s.over && s.levelIndex < untilLevel; t += dt) {
    input.pointer.down = true;
    input.pointer.x = 60 + botTarget(s);
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}
