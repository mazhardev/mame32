import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { BOARD, NAMES, QUESTIONS, SHORT, chooseMove, makeBoard, narrow } from './engine';
import type { Level } from './engine';
import { game } from './definition';

const rng = (seed: string) => createRng(seed).next;

describe('face finder', () => {
  it('draws 24 faces that can all be told apart by the questions', () => {
    for (let g = 0; g < 10; g++) {
      const faces = makeBoard(rng(`b${g}`));
      expect(faces.length).toBe(BOARD);
      const sigs = new Set(faces.map((f) => QUESTIONS.map((q) => (q.test(f) ? 1 : 0)).join('')));
      expect(sigs.size).toBe(BOARD);
      expect(new Set(faces.map((f) => f.name)).size).toBe(BOARD);
      faces.forEach((f, i) => expect(f.id).toBe(i));
    }
    expect(NAMES.length).toBe(BOARD);
    for (const q of QUESTIONS) expect(SHORT[q.id]).toBeTruthy();
  });

  it('narrows the board by each answer', () => {
    const faces = makeBoard(rng('narrow'));
    const all = faces.map((f) => f.id);
    const q = QUESTIONS.find((x) => x.id === 'glasses')!;
    const yes = narrow(faces, all, q, true);
    const no = narrow(faces, all, q, false);
    expect(yes.length + no.length).toBe(BOARD);
    expect(yes.every((id) => faces[id].glasses)).toBe(true);
  });

  it.each(['easy', 'normal', 'hard'] as Level[])('the %s computer always finds the face', (level) => {
    let totalTurns = 0;
    for (let g = 0; g < 40; g++) {
      const r = rng(`${level}${g}`);
      const faces = makeBoard(r);
      const secret = Math.floor(r() * BOARD);
      let left = faces.map((f) => f.id);
      const asked = new Set<string>();
      let turns = 0;
      for (;;) {
        turns++;
        expect(turns).toBeLessThan(30);
        const m = chooseMove(faces, left, asked, level, r);
        if (m.kind === 'guess') {
          expect(left).toContain(m.id);
          if (m.id === secret) break;
          left = left.filter((x) => x !== m.id);
        } else {
          asked.add(m.question.id);
          const before = left.length;
          left = narrow(faces, left, m.question, m.question.test(faces[secret]));
          expect(left.length).toBeLessThan(before);
          expect(left).toContain(secret);
        }
      }
      totalTurns += turns;
    }
    if (level === 'hard') expect(totalTurns / 40).toBeLessThan(7);
  });

  it('defines five achievements', () => {
    expect(game.achievements?.length).toBe(5);
  });
});
