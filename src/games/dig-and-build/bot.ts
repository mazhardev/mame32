import { emptyInput, inputWith } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { AIR, STONE, T, TOP, at, cellAt } from './engine';
import type { State } from './engine';

const tap = (c: number, r: number): Input => inputWith([], [], { x: c * T + T / 2, y: TOP + r * T + T / 2, down: true, pressed: true, active: true });

/** Digs a shaft into the stone, then seals the top with stone. */
export function shelterBot() {
  let wait = 0;
  return (s: State): Input => {
    if (s.bannerT > 0) return emptyInput();
    if (wait > 0) {
      wait--;
      return emptyInput();
    }
    const p = s.player;
    const { c } = cellAt(p.x + p.w / 2, 0);
    const head = Math.floor((p.y - TOP) / T);
    const feet = Math.floor((p.y + p.h - 1 - TOP) / T);
    if (!p.ground) return emptyInput();
    // Centre on the column.
    const off = p.x + p.w / 2 - (c * T + T / 2);
    if (Math.abs(off) > 1.5) return inputWith([off > 0 ? 'left' : 'right']);
    if (feet < s.stoneTop + 3) {
      wait = 3;
      return tap(c, feet + 1);
    }
    if (at(s, c, head - 1) === AIR && s.stone > 0) {
      s.block = STONE;
      wait = 3;
      return tap(c, head - 1);
    }
    return emptyInput();
  };
}
