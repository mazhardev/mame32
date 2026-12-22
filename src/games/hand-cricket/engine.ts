import type { DifficultySetting } from '@/types';

/**
 * Hand cricket, the playground game from South Asia. Both players show a
 * number of fingers (1 to 6, six is a thumbs up) at the same time. The
 * batter scores their number, but if both numbers match, the batter is out.
 */
export const OVERS = 3;
export const BALLS = OVERS * 6;
export const WICKETS = 3;

export interface Innings {
  /** 0 = you bat, 1 = the computer bats. */
  batter: 0 | 1;
  runs: number;
  wickets: number;
  balls: number;
  sixes: number;
}

export interface Match {
  innings: Innings[];
  /** Runs the second innings needs to win, once the first is over. */
  target: number | null;
  over: boolean;
  /** 0 you, 1 computer, 2 tie. */
  winner: number;
}

export function newMatch(firstBatter: 0 | 1): Match {
  return { innings: [{ batter: firstBatter, runs: 0, wickets: 0, balls: 0, sixes: 0 }], target: null, over: false, winner: -1 };
}

export const current = (m: Match) => m.innings[m.innings.length - 1];
export const inningsDone = (i: Innings, target: number | null) => i.wickets >= WICKETS || i.balls >= BALLS || (target !== null && i.runs >= target);

export interface BallResult {
  match: Match;
  out: boolean;
  runs: number;
  inningsEnded: boolean;
}

/** Plays one ball: `bat` and `bowl` are the two numbers shown. */
export function playBall(m: Match, bat: number, bowl: number): BallResult {
  if (m.over) return { match: m, out: false, runs: 0, inningsEnded: false };
  const innings = m.innings.map((i) => ({ ...i }));
  const cur = innings[innings.length - 1];
  const out = bat === bowl;
  cur.balls++;
  if (out) cur.wickets++;
  else {
    cur.runs += bat;
    if (bat === 6) cur.sixes++;
  }
  const next: Match = { ...m, innings };
  const ended = inningsDone(cur, m.target);
  if (ended) {
    if (innings.length === 1) {
      next.target = cur.runs + 1;
      innings.push({ batter: cur.batter === 0 ? 1 : 0, runs: 0, wickets: 0, balls: 0, sixes: 0 });
    } else {
      next.over = true;
      const chase = cur.runs;
      const need = m.target!;
      next.winner = chase >= need ? cur.batter : chase === need - 1 ? 2 : innings[0].batter;
    }
  }
  return { match: next, out, runs: out ? 0 : bat, inningsEnded: ended };
}

/** Learns what numbers the player likes, overall and after each number. */
export class Reader {
  counts = [0, 1, 1, 1, 1, 1, 1];
  after: number[][] = Array.from({ length: 7 }, () => [0, 1, 1, 1, 1, 1, 1]);
  last = 0;

  see(n: number) {
    this.counts[n]++;
    if (this.last) this.after[this.last][n]++;
    this.last = n;
  }

  /** Probability the player shows each number next. */
  predict(difficulty: DifficultySetting): number[] {
    const base = difficulty === 'hard' && this.last ? this.after[this.last].map((v, i) => v + this.counts[i] * 0.5) : this.counts;
    const total = base.slice(1).reduce((a, b) => a + b, 0);
    return base.map((v, i) => (i === 0 ? 0 : v / total));
  }
}

function weighted(p: number[], random: () => number): number {
  let r = random() * p.reduce((a, b) => a + b, 0);
  for (let i = 1; i < p.length; i++) {
    r -= p[i];
    if (r <= 0) return i;
  }
  return 6;
}

const READ: Record<DifficultySetting, number> = { easy: 0, normal: 0.55, hard: 0.8 };

/** The computer bowls: try to show the same number as the batter. */
export function cpuBowl(reader: Reader, difficulty: DifficultySetting, random: () => number): number {
  if (random() >= READ[difficulty]) return 1 + Math.floor(random() * 6);
  const p = reader.predict(difficulty);
  // Lean towards the most likely number.
  return weighted(p.map((v) => v * v * v), random);
}

/** The computer bats: big numbers score more, but avoid what the bowler likes. */
export function cpuBat(reader: Reader, difficulty: DifficultySetting, random: () => number, needed: number | null): number {
  if (random() >= READ[difficulty]) return 1 + Math.floor(random() * 6);
  const p = reader.predict(difficulty);
  const value = [0, 1, 2, 3, 4, 5, 6].map((n) => {
    if (!n) return 0;
    let v = n * (1 - p[n]) - p[n] * 8;
    if (needed !== null && n >= needed) v += 3;
    return Math.max(0.05, v);
  });
  return weighted(value.map((v) => v * v), random);
}

export const tossWinner = (callOdd: boolean, a: number, b: number) => ((a + b) % 2 === 1) === callOdd;
