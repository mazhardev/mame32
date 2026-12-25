import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { ResumePrompt } from '../_shared/puzzle/PuzzleUI';
import { useSavedGame } from '../_shared/puzzle/useSavedGame';
import { useGridCursor } from '../_shared/puzzle/useGridCursor';
import { N, create, freeCells, move, validState } from './engine';
import type { State } from './engine';
import './lines.css';

const ID = 'five-lines';
export const BALL = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#06b6d4', '#ec4899'];
const NAMES = ['red', 'amber', 'green', 'blue', 'purple', 'teal', 'pink'];

const clone = (s: State): State => ({ ...s, cells: s.cells.slice(), next: s.next.slice() });

export default function FiveLinesGame() {
  const shell = useGameShell();
  const save = useSavedGame(ID, validState);
  const [s, setS] = useState<State>(() => create(shell.difficulty, Math.random));
  const [sel, setSel] = useState<number | null>(null);
  const [flash, setFlash] = useState<Set<number>>(new Set());
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  const [note, setNote] = useState('');
  const started = useRef(false);
  const { cellProps } = useGridCursor(N, N, 40);

  const restart = useCallback(() => {
    setS(create(shell.difficulty, Math.random));
    setSel(null);
    setFlash(new Set());
    setFresh(new Set());
    setNote('');
    started.current = false;
    save.clear();
  }, [save, shell.difficulty]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const finish = useCallback(
    (st: State) => {
      save.clear();
      shell.play('gameOver');
      void reportProgress('five-lines.hundred', st.score);
      void reportProgress('five-lines.five-hundred', st.score);
      void reportProgress('five-lines.long', st.bestLine);
      void reportProgress('five-lines.balls', st.cleared);
      if (shell.difficulty === 'hard') void reportProgress('five-lines.hard', st.score);
      shell.endRound({
        score: st.score,
        title: 'The board is full',
        details: [
          { label: 'Turns', value: String(st.turns) },
          { label: 'Balls cleared', value: String(st.cleared) },
          { label: 'Longest line', value: String(st.bestLine) },
        ],
      });
    },
    [save, shell],
  );

  const tap = (i: number) => {
    if (s.over || shell.paused || save.saved) return;
    if (s.cells[i] >= 0) {
      setSel(sel === i ? null : i);
      shell.play('select');
      return;
    }
    if (sel === null) return;
    const next = clone(s);
    const r = move(next, sel, i, Math.random);
    if (!r) {
      setNote('No clear path there. Balls can only move through empty squares.');
      shell.play('failure');
      return;
    }
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    setS(next);
    setSel(null);
    setNote('');
    setFresh(new Set(r.spawned));
    if (r.cleared.length) {
      setFlash(new Set(r.cleared));
      window.setTimeout(() => setFlash(new Set()), 350);
      shell.play(r.cleared.length > 5 ? 'success' : 'pop');
    } else shell.play('click');
    if (next.over) finish(next);
    else save.persist(next, { label: `Score ${next.score}, ${freeCells(next)} free squares`, percent: Math.round((1 - freeCells(next) / (N * N)) * 100) });
  };

  const free = freeCells(s);
  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Score', value: s.score },
          { label: 'Free', value: free },
          { label: 'Turns', value: s.turns },
        ]}
        extra={
          <span className="fl-next" aria-label={`Next balls: ${s.next.map((c) => NAMES[c]).join(', ')}`}>
            Next
            {s.next.map((c, k) => (
              <i key={k} style={{ background: BALL[c] }} />
            ))}
          </span>
        }
      />
      {save.saved && (
        <ResumePrompt
          label={`Score ${save.saved.score}, ${freeCells(save.saved)} free squares`}
          onContinue={() => {
            setS(clone(save.saved!));
            started.current = true;
            shell.startRound();
            save.dismiss();
          }}
          onNew={restart}
        />
      )}
      <StatusBar>{note || (sel === null ? 'Pick a ball, then an empty square it can reach. Make lines of five.' : 'Now pick an empty square to move it to.')}</StatusBar>
      <div className="fl-board" role="grid" aria-label="Five Lines board, 9 by 9">
        {s.cells.map((c, i) => (
          <button
            key={i}
            type="button"
            className={`fl-cell${sel === i ? ' sel' : ''}${flash.has(i) ? ' flash' : ''}`}
            onClick={() => tap(i)}
            aria-label={`Row ${Math.floor(i / N) + 1}, column ${(i % N) + 1}: ${c >= 0 ? `${NAMES[c]} ball${sel === i ? ', selected' : ''}` : 'empty'}`}
            {...cellProps(i)}
          >
            {c >= 0 && <span className={`fl-ball${fresh.has(i) ? ' fresh' : ''}`} style={{ ['--ball' as string]: BALL[c] }} />}
          </button>
        ))}
      </div>
    </BoardLayout>
  );
}
