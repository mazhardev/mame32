import { emptyInput } from '../_shared/arcade/kit';
import type { Input } from '../_shared/arcade/kit';
import { jump, landing, solveTower } from './engine';
import type { Body, State } from './engine';

/** Plans the route once, jumps it hop by hop, and plans again only if a landing surprises it. */
export function towerBot() {
  let plan: { charge: number; dir: number }[] = [];
  let expect: Body | null = null;
  let level = -1;
  let wait = 0;
  return (s: State): Input => {
    if (s.bannerT > 0 || s.topT > 0 || !s.p.ground) return emptyInput();
    if (wait > 0) {
      wait--;
      return emptyInput();
    }
    const here = { ...s.p, vx: 0, vy: 0 };
    const off = !expect || Math.abs(expect.x - here.x) > 0.5 || Math.abs(expect.y - here.y) > 0.5;
    if (level !== s.levelIndex || !plan.length || off) {
      level = s.levelIndex;
      plan = solveTower(s.tower, here) ?? [];
    }
    const next = plan.shift();
    if (next) {
      expect = landing(here, s.tower.plats, next.charge, next.dir);
      jump(s, next.charge, next.dir);
      wait = 2;
    }
    return emptyInput();
  };
}
