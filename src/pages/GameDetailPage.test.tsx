import { Suspense } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import GameDetailPage from './GameDetailPage';
import { getFullGame } from '@/games/fullRegistry';

vi.mock('@/services/audio', () => ({ playSound: vi.fn(), unlockAudio: vi.fn(), vibrate: vi.fn() }));

function renderAt(path: string) {
  return render(
    <MemoryRouter
      initialEntries={[path]}
      future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
    >
      <Suspense fallback={<p>Loading page</p>}>
        <Routes>
          <Route path="/games/:gameId" element={<GameDetailPage />} />
        </Routes>
      </Suspense>
    </MemoryRouter>,
  );
}

// Let the page's storage reads and the game's lazy code settle before teardown.
afterEach(async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 300));
  });
  cleanup();
});

describe('GameDetailPage', () => {
  it('shows the game with its description, instructions and controls once they load', async () => {
    const chess = getFullGame('chess')!;
    renderAt('/games/chess/');
    expect(await screen.findByText(chess.instructions.objective)).toBeInTheDocument();
    expect(screen.getByText(chess.instructions.howToPlay[0])).toBeInTheDocument();
    expect(screen.getByText(chess.controls.touch![0])).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Chess' })).toBeInTheDocument();
    expect(screen.getByText('Is Chess free to play?')).toBeInTheDocument();
    // The game itself still loads and starts.
    expect(await screen.findByText('Your move', {}, { timeout: 4000 })).toBeInTheDocument();
  });

  it('says so for a game that does not exist', () => {
    renderAt('/games/no-such-game/');
    expect(screen.getByText('That game does not exist.')).toBeInTheDocument();
  });
});
