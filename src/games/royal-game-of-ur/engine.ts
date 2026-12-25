/**
 * The Royal Game of Ur, played with the rules reconstructed from a Babylonian
 * tablet: seven pieces each, four two-sided dice, a race of fourteen squares.
 *
 * Positions along a player's route: 0 = waiting to enter, 1–4 their own
 * starting lane, 5–12 the shared middle row (where captures happen), 13–14
 * their own home lane, 15 = borne off. Rosettes at 4, 8 and 14 give another
 * roll, and the middle rosette (8) is safe from capture.
 */
export const PIECES = 7;
export const OFF = 15;
export const ROSETTES = new Set([4, 8, 14]);
export const SAFE = 8;
export const shared = (p: number) => p >= 5 && p <= 12;

export type Player = 0 | 1;

export interface UrState {
  pos: number[][];
  turn: Player;
  winner: Player | null;
}

export function initial(first: Player = 0): UrState {
  return { pos: [new Array(PIECES).fill(0), new Array(PIECES).fill(0)], turn: first, winner: null };
}

/** Four dice, each showing a marked tip (1) or not (0). */
export function rollDice(random: () => number): { dice: number[]; total: number } {
  const dice: number[] = Array.from({ length: 4 }, () => (random() < 0.5 ? 1 : 0));
  return { dice, total: dice.reduce((a, b) => a + b, 0) };
}

/** Chance of each total 0–4 with four two-sided dice. */
export const ROLL_ODDS = [1 / 16, 4 / 16, 6 / 16, 4 / 16, 1 / 16];

/**
 * Pieces that can move with this roll. Pieces still waiting are all alike,
 * so only one of them is offered.
 */
export function legalMoves(s: UrState, roll: number): number[] {
  if (roll === 0 || s.winner !== null) return [];
  const me = s.turn;
  const opp = (1 - me) as Player;
  const out: number[] = [];
  let waitingOffered = false;
  s.pos[me].forEach((p, i) => {
    if (p === OFF) return;
    if (p === 0) {
      if (waitingOffered) return;
    }
    const to = p + roll;
    if (to > OFF) return;
    if (to !== OFF && s.pos[me].some((q) => q === to)) return;
    if (to === SAFE && s.pos[opp].some((q) => q === SAFE)) return;
    if (p === 0) waitingOffered = true;
    out.push(i);
  });
  return out;
}

export interface MoveResult {
  state: UrState;
  captured: boolean;
  rosette: boolean;
  off: boolean;
  from: number;
  to: number;
}

/** Moves one piece. Landing on a rosette keeps the turn; otherwise it passes. */
export function applyMove(s: UrState, piece: number, roll: number): MoveResult {
  const me = s.turn;
  const opp = (1 - me) as Player;
  const from = s.pos[me][piece];
  const to = from + roll;
  const pos = [s.pos[0].slice(), s.pos[1].slice()];
  pos[me][piece] = to;
  let captured = false;
  if (shared(to) && to !== SAFE) {
    const hit = pos[opp].indexOf(to);
    if (hit >= 0) {
      pos[opp][hit] = 0;
      captured = true;
    }
  }
  const rosette = ROSETTES.has(to);
  const off = to === OFF;
  const won = pos[me].every((p) => p === OFF);
  return {
    state: { pos, turn: won || rosette ? me : opp, winner: won ? me : null },
    captured,
    rosette,
    off,
    from,
    to,
  };
}

/** Passes the turn when a roll gives no move. */
export const pass = (s: UrState): UrState => ({ ...s, turn: (1 - s.turn) as Player });

/** How good a position is for `me`: progress, safety and danger. */
export function evaluate(s: UrState, me: Player): number {
  if (s.winner === me) return 10000;
  if (s.winner !== null) return -10000;
  const opp = (1 - me) as Player;
  const side = (who: Player) => {
    const foe = (1 - who) as Player;
    let v = 0;
    for (const p of s.pos[who]) {
      if (p === OFF) {
        v += 20;
        continue;
      }
      v += p;
      if (p === SAFE) v += 4;
      if (shared(p) && p !== SAFE) {
        // Chance a rival piece behind can land here next roll.
        let risk = 0;
        for (const q of s.pos[foe]) {
          const d = p - q;
          if (q < p && d >= 1 && d <= 4 && (q === 0 ? p <= 4 : q >= 1)) risk = Math.max(risk, ROLL_ODDS[d] ?? 0);
        }
        v -= risk * p * 1.2;
      }
    }
    return v;
  };
  return side(me) - side(opp);
}

export type Level = 'easy' | 'normal' | 'hard';

/** Picks a piece for the side to move. */
export function chooseMove(s: UrState, roll: number, level: Level, random: () => number): number | null {
  const moves = legalMoves(s, roll);
  if (!moves.length) return null;
  if (level === 'easy') return moves[Math.floor(random() * moves.length)];
  const me = s.turn;
  let best = moves[0];
  let bestV = -Infinity;
  for (const m of moves) {
    const r = applyMove(s, m, roll);
    let v: number;
    if (level === 'normal') {
      v = evaluate(r.state, me) + (r.captured ? 6 : 0) + (r.rosette ? 5 : 0);
    } else {
      // Look one roll ahead: average over the next roll of the side to move.
      v = 0;
      for (let next = 0; next <= 4; next++) {
        const st = r.state;
        if (st.winner !== null) {
          v += ROLL_ODDS[next] * evaluate(st, me);
          continue;
        }
        const replies = legalMoves(st, next);
        if (!replies.length) {
          v += ROLL_ODDS[next] * evaluate(st.turn === me ? st : pass(st), me);
          continue;
        }
        const scores = replies.map((q) => evaluate(applyMove(st, q, next).state, me));
        v += ROLL_ODDS[next] * (st.turn === me ? Math.max(...scores) : Math.min(...scores));
      }
    }
    v += random() * 0.01;
    if (v > bestV) {
      bestV = v;
      best = m;
    }
  }
  return best;
}

/** Board square of a route position, as [row, column] on the 3 × 8 board; null when off the board. */
export function square(player: Player, p: number): [number, number] | null {
  if (p <= 0 || p >= OFF) return null;
  const lane = player === 0 ? 2 : 0;
  if (p <= 4) return [lane, 4 - p];
  if (p <= 12) return [1, p - 5];
  return [lane, 20 - p];
}

export const borneOff = (s: UrState, who: Player) => s.pos[who].filter((p) => p === OFF).length;
export const waiting = (s: UrState, who: Player) => s.pos[who].filter((p) => p === 0).length;
