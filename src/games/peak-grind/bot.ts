import { createRng } from '@/utils/random';
import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { step } from './physics';
import type { Climber } from './physics';
import { stageOf } from './engine';
import type { State } from './engine';

const DIRS: [number, number][] = [];
for (let a = 0; a < 12; a++) for (const l of [1, 0.5]) DIRS.push([Math.cos((a / 12) * Math.PI * 2) * l, Math.sin((a / 12) * Math.PI * 2) * l]);

const FAR = DIRS.filter((_, k) => k % 2 === 0);

/** A patient climber: tries every pair of short arm moves and keeps the one that gets closest to the next ledge. */
export function climberBot(seed = 'bot') {
  const R = createRng(seed).next;
  let plan: [number, number][] = [];
  let best = Infinity;
  let stuck = 0;
  let stage = -1;
  return (s: State): Input => {
    if (s.bannerT > 0 || s.flagT > 0) return emptyInput();
    if (stage !== s.levelIndex) {
      stage = s.levelIndex;
      best = Infinity;
      plan = [];
    }
    if (!plan.length) {
      const st = stageOf(s);
      const c = s.c;
      const ledges = st.rects.filter((r) => r.w < 200 && r.h < 40 && r.y < c.by + 8).sort((a, b) => b.y - a.y);
      const goal = ledges[0] ?? { x: st.flag.x - 20, y: st.flag.y, w: 40, h: 1 };
      const gx = goal.x + goal.w / 2;
      const gy = goal.y - 16;
      const sim = (cc: Climber, d: [number, number], frames: number) => {
        for (let f = 0; f < frames; f++) for (let k = 0; k < 2; k++) step(cc, st.rects, d[0] * s.reach, d[1] * s.reach, s.reach, 1 / 60);
      };
      let pick: [number, number][] = [DIRS[0], DIRS[0]];
      let score = -Infinity;
      if (stuck > 6) {
        pick = [DIRS[Math.floor(R() * DIRS.length)], DIRS[Math.floor(R() * DIRS.length)]];
        stuck = 0;
      } else {
        for (const a of DIRS) {
          for (const b of FAR) {
            const cc = { ...c };
            sim(cc, a, 5);
            sim(cc, b, 9);
            const sc = -Math.hypot(cc.bx - gx, cc.by - gy) + (cc.gripped || cc.onGround ? 8 : 0);
            if (sc > score) {
              score = sc;
              pick = [a, b];
            }
          }
        }
      }
      plan = [...Array(5).fill(pick[0]), ...Array(9).fill(pick[1])];
      if (c.by < best - 4) {
        best = c.by;
        stuck = 0;
      } else stuck++;
    }
    const d = plan.shift()!;
    s.wantX = d[0] * s.reach;
    s.wantY = d[1] * s.reach;
    return emptyInput();
  };
}
