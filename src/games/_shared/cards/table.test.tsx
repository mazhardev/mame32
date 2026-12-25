import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Hand, handStep } from './table';
import type { Card } from './deck';

const hand = (n: number): Card[] =>
  Array.from({ length: n }, (_, i) => ({ id: `c${i}`, rank: ((i % 13) + 1) as Card['rank'], suit: 'spades', faceUp: true }) as Card);

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('handStep', () => {
  it('fits a full thirteen-card hand in the space given', () => {
    const step = handStep(66, 13, 704);
    expect(66 + step * 12).toBeLessThanOrEqual(704);
  });

  it('spreads a short hand out, but only by a small gap', () => {
    expect(handStep(66, 5, 704)).toBe(72);
  });

  it('never hides a card’s corner, however crowded', () => {
    expect(handStep(40, 30, 300)).toBeCloseTo(40 * 0.42);
  });
});

describe('Hand', () => {
  it('sizes itself to the felt it sits in, not to the whole game stage', () => {
    // The felt's content box is 704px wide; the game stage around it is wider.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('card-hand-fit') ? 704 : 1200;
    });
    const { container } = render(<Hand cards={hand(13)} width={66} label="Your hand" />);
    const row = container.querySelector<HTMLElement>('.card-hand')!;
    expect(parseFloat(row.style.width)).toBeLessThanOrEqual(704);
    const slots = container.querySelectorAll<HTMLElement>('.card-hand-slot');
    expect(parseFloat(slots[slots.length - 1].style.left) + 66).toBeLessThanOrEqual(704);
  });
});
