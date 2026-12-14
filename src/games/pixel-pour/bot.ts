import { emptyInput } from '../_shared/arcade/kit';
import { canLaunch, choices, reachable, sendLane, sendTray, update } from './engine';
import type { State } from './engine';

/**
 * A simple player used by the tests to check every picture can be finished:
 * whenever there is room on the belt, send the cup that can paint the most
 * pixels right now, tray cups first on a tie.
 */
export function botStep(s: State) {
  if (s.phase !== 'play' || !canLaunch(s)) return;
  let best: ReturnType<typeof choices>[number] | null = null;
  let bestScore = 0;
  for (const ch of choices(s)) {
    const onBelt = s.belt.filter((c) => c.paint === ch.cup.paint).length;
    const score = Math.min(reachable(s, ch.cup.paint) / (onBelt + 1), ch.cup.amount) + (ch.kind === 'tray' ? 0.5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = ch;
    }
  }
  if (!best) return;
  if (best.kind === 'lane') sendLane(s, best.index);
  else sendTray(s, best.index);
}

/** Plays with the bot until the run ends or the time runs out. */
export function botPlay(s: State, seconds: number, untilLevel = Infinity) {
  const dt = 1 / 30;
  const input = emptyInput();
  for (let t = 0; t < seconds && !s.over && s.levelIndex < untilLevel; t += dt) {
    botStep(s);
    s.time += dt;
    update(s, dt, input);
    s.events.length = 0;
  }
}
