import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameShell } from '@/components/game/GameShell';
import { game } from './definition';

vi.mock('@/services/audio', () => ({
  playSound: vi.fn(),
  unlockAudio: vi.fn(),
  vibrate: vi.fn(),
}));

afterEach(() => cleanup());

describe('Dots and Boxes board', () => {
  it('draws a played line in its player’s colour', async () => {
    render(
      <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <GameShell game={game} />
      </MemoryRouter>,
    );
    const line = await screen.findByRole('button', { name: 'Horizontal line 1' }, { timeout: 4000 });
    const ink = () => line.querySelector('line.ink') as SVGLineElement;
    // dots.css styles .ink, which beats a plain stroke attribute, so the colour must be inline.
    expect(ink().style.stroke).toBe('');
    await act(async () => {
      fireEvent.click(line);
    });
    await waitFor(() => expect(line).toHaveAccessibleName(/drawn by/));
    expect(ink().getAttribute('stroke')).toBeNull();
    expect(ink().style.stroke).not.toBe('');
  });
});
