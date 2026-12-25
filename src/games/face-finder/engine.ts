/**
 * Face Finder: a who-is-it guessing game against the computer, in the style of
 * the classic flip-up face boards. Both sides hold a secret face from the same
 * board of 24 and take turns asking yes/no questions about features.
 */
export type Level = 'easy' | 'normal' | 'hard';
export const HAIR = ['black', 'brown', 'blonde', 'red', 'grey'] as const;
export const STYLES = ['short', 'long', 'curly', 'bald'] as const;
export const EYES = ['brown', 'blue', 'green'] as const;
export const SHIRTS = ['red', 'blue', 'green', 'yellow', 'purple'] as const;
export const SKINS = 5;
export const BOARD = 24;
export const NAMES = [
  'Ava', 'Ben', 'Cara', 'Dev', 'Eli', 'Fay', 'Gus', 'Hana', 'Ivo', 'Jada', 'Kai', 'Lena',
  'Milo', 'Nia', 'Omar', 'Pia', 'Quin', 'Rosa', 'Sami', 'Tara', 'Uma', 'Vik', 'Wren', 'Yara',
];

export interface Face {
  id: number;
  name: string;
  skin: number;
  hair: (typeof HAIR)[number];
  style: (typeof STYLES)[number];
  eyes: (typeof EYES)[number];
  shirt: (typeof SHIRTS)[number];
  glasses: boolean;
  hat: boolean;
  beard: boolean;
  earrings: boolean;
  freckles: boolean;
  smile: boolean;
}

export interface Question {
  id: string;
  text: string;
  test: (f: Face) => boolean;
}

const hairQ = (c: (typeof HAIR)[number]): Question => ({ id: `hair-${c}`, text: `Does your person have ${c} hair?`, test: (f) => f.style !== 'bald' && f.hair === c });
export const QUESTIONS: Question[] = [
  ...HAIR.map(hairQ),
  { id: 'bald', text: 'Is your person bald?', test: (f) => f.style === 'bald' },
  { id: 'long', text: 'Does your person have long hair?', test: (f) => f.style === 'long' },
  { id: 'curly', text: 'Does your person have curly hair?', test: (f) => f.style === 'curly' },
  { id: 'glasses', text: 'Does your person wear glasses?', test: (f) => f.glasses },
  { id: 'hat', text: 'Does your person wear a hat?', test: (f) => f.hat },
  { id: 'beard', text: 'Does your person have a beard?', test: (f) => f.beard },
  { id: 'earrings', text: 'Does your person wear earrings?', test: (f) => f.earrings },
  { id: 'freckles', text: 'Does your person have freckles?', test: (f) => f.freckles },
  { id: 'smile', text: 'Is your person smiling with teeth?', test: (f) => f.smile },
  ...EYES.map((e): Question => ({ id: `eyes-${e}`, text: `Does your person have ${e} eyes?`, test: (f) => f.eyes === e })),
  ...SHIRTS.map((c): Question => ({ id: `shirt-${c}`, text: `Is your person wearing a ${c} top?`, test: (f) => f.shirt === c })),
];

/** Short labels for the question buttons. */
export const SHORT: Record<string, string> = {
  'hair-black': 'Black hair', 'hair-brown': 'Brown hair', 'hair-blonde': 'Blonde hair', 'hair-red': 'Red hair', 'hair-grey': 'Grey hair',
  bald: 'Bald', long: 'Long hair', curly: 'Curly hair', glasses: 'Glasses', hat: 'Hat', beard: 'Beard', earrings: 'Earrings',
  freckles: 'Freckles', smile: 'Big smile', 'eyes-brown': 'Brown eyes', 'eyes-blue': 'Blue eyes', 'eyes-green': 'Green eyes',
  'shirt-red': 'Red top', 'shirt-blue': 'Blue top', 'shirt-green': 'Green top', 'shirt-yellow': 'Yellow top', 'shirt-purple': 'Purple top',
};

const signature = (f: Face) => QUESTIONS.map((q) => (q.test(f) ? 1 : 0)).join('');

export function makeBoard(rand: () => number): Face[] {
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];
  const faces: Face[] = [];
  const seen = new Set<string>();
  const names = NAMES.slice();
  for (let i = names.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [names[i], names[j]] = [names[j], names[i]];
  }
  while (faces.length < BOARD) {
    const style = rand() < 0.14 ? 'bald' : pick(STYLES.slice(0, 3));
    const f: Face = {
      id: faces.length,
      name: names[faces.length],
      skin: Math.floor(rand() * SKINS),
      hair: pick(HAIR),
      style,
      eyes: pick(EYES),
      shirt: pick(SHIRTS),
      glasses: rand() < 0.35,
      hat: rand() < 0.25,
      beard: rand() < 0.25,
      earrings: rand() < 0.3,
      freckles: rand() < 0.25,
      smile: rand() < 0.5,
    };
    const sig = signature(f);
    if (seen.has(sig)) continue;
    seen.add(sig);
    faces.push(f);
  }
  return faces;
}

/** Faces still possible after hearing `yes` to question `q`. */
export const narrow = (faces: Face[], candidates: number[], q: Question, yes: boolean) => candidates.filter((id) => q.test(faces[id]) === yes);

export const splitOf = (faces: Face[], candidates: number[], q: Question) => candidates.filter((id) => q.test(faces[id])).length;

export type AiMove = { kind: 'ask'; question: Question } | { kind: 'guess'; id: number };

export function chooseMove(faces: Face[], candidates: number[], asked: Set<string>, level: Level, rand: () => number): AiMove {
  if (candidates.length === 1) return { kind: 'guess', id: candidates[0] };
  if (candidates.length === 2 && level === 'hard') return { kind: 'guess', id: candidates[Math.floor(rand() * 2)] };
  const useful = QUESTIONS.filter((q) => !asked.has(q.id)).map((q) => ({ q, yes: splitOf(faces, candidates, q) })).filter((x) => x.yes > 0 && x.yes < candidates.length);
  if (!useful.length) return { kind: 'guess', id: candidates[Math.floor(rand() * candidates.length)] };
  const half = candidates.length / 2;
  const ranked = useful.sort((a, b) => Math.abs(a.yes - half) - Math.abs(b.yes - half));
  if (level === 'easy') {
    // Easy prefers narrow questions, as a hasty player would.
    const narrowFirst = useful.slice().sort((a, b) => Math.min(a.yes, candidates.length - a.yes) - Math.min(b.yes, candidates.length - b.yes));
    return { kind: 'ask', question: narrowFirst[Math.floor(rand() * Math.min(5, narrowFirst.length))].q };
  }
  if (level === 'normal') return { kind: 'ask', question: ranked[Math.floor(rand() * Math.min(3, ranked.length))].q };
  return { kind: 'ask', question: ranked[0].q };
}

export const SKIN_TONES = ['#f8d7b8', '#eebb92', '#c98e62', '#9a6340', '#6b4028'];
export const HAIR_COLORS: Record<(typeof HAIR)[number], string> = { black: '#1f1f24', brown: '#6b3f1d', blonde: '#e8c766', red: '#c2461f', grey: '#a8a8b0' };
export const EYE_COLORS: Record<(typeof EYES)[number], string> = { brown: '#5a3414', blue: '#2f7ed8', green: '#2f9e57' };
export const SHIRT_COLORS: Record<(typeof SHIRTS)[number], string> = { red: '#e0483e', blue: '#3b82f6', green: '#22a55a', yellow: '#eab308', purple: '#9b5de5' };
