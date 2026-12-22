import { describe, expect, it } from 'vitest';
import { createRng } from '@/utils/random';
import { cageLabel, cageValue, clashes, countSolutions, fromSave, generate, isSolved, latinSquare, validSave, wrongCages } from './engine';
import { game } from './definition';

describe('calcudoku', () => {
  it('builds Latin squares', () => {
    const random = createRng('l').next;
    for (const n of [4, 5, 6]) {
      const sq = latinSquare(n, random);
      for (let r = 0; r < n; r++) expect(new Set(sq.slice(r * n, r * n + n)).size).toBe(n);
      for (let c = 0; c < n; c++) expect(new Set(sq.filter((_, i) => i % n === c)).size).toBe(n);
    }
  });

  it('works out cage values', () => {
    expect(cageValue('+', [1, 2, 3])).toBe(6);
    expect(cageValue('×', [2, 3, 4])).toBe(24);
    expect(cageValue('−', [2, 5])).toBe(3);
    expect(cageValue('÷', [2, 6])).toBe(3);
    expect(cageValue('÷', [4, 6])).toBeNull();
  });

  it('generates puzzles with exactly one solution that its cages agree with', () => {
    const random = createRng('g').next;
    for (const n of [4, 5, 6]) {
      for (let k = 0; k < 3; k++) {
        const p = generate(n, random);
        expect(countSolutions(n, p.cages, 3)).toBe(1);
        expect(wrongCages(p, p.solution).size).toBe(0);
        expect(p.cages.flatMap((c) => c.cells).sort((a, b) => a - b)).toEqual(p.solution.map((_, i) => i));
        for (const c of p.cages) {
          if (c.op === '−' || c.op === '÷') expect(c.cells).toHaveLength(2);
          expect(cageLabel(c).length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('flags clashes, wrong cages and a solved grid', () => {
    const p = generate(4, createRng('c').next);
    const entries = p.solution.slice();
    expect(isSolved(p, entries)).toBe(true);
    entries[0] = entries[1];
    expect(clashes(4, entries).has(0)).toBe(true);
    expect(isSolved(p, entries)).toBe(false);
  });

  it('validates saves', () => {
    const p = generate(4, createRng('s').next);
    const save = { n: 4, solution: p.solution, cages: p.cages, entries: new Array(16).fill(0), ms: 1000 };
    expect(validSave(save)).toBe(true);
    expect(fromSave(save).cageOf).toEqual(p.cageOf);
    expect(validSave({ ...save, entries: [1, 2] })).toBe(false);
    expect(validSave({ ...save, cages: [{ cells: [0], op: '%', target: 1 }] })).toBe(false);
    expect(validSave(null)).toBe(false);
  });

  it('has a full definition', () => {
    expect(game.hasSaveState).toBe(true);
    expect(game.achievements?.length).toBeGreaterThanOrEqual(4);
  });
});
