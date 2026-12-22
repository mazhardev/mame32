import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { formatClock } from '@/utils/format';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { PuzzleActions, ResumePrompt } from '../_shared/puzzle/PuzzleUI';
import { useSavedGame } from '../_shared/puzzle/useSavedGame';
import { useStopwatch } from '../_shared/puzzle/useStopwatch';
import { useDirectionKeys } from '../_shared/puzzle/useDirectionKeys';
import { SIZES, cageLabel, clashes, fromSave, generate, isSolved, scoreFor, validSave, wrongCages } from './engine';
import type { Puzzle } from './engine';
import './calcudoku.css';

const ID = 'calcudoku';

export default function CalcudokuGame() {
  const shell = useGameShell();
  const n = SIZES[shell.difficulty];
  const save = useSavedGame(ID, validSave);
  const [p, setP] = useState<Puzzle>(() => generate(n, Math.random));
  const [entries, setEntries] = useState<number[]>(() => new Array(n * n).fill(0));
  const [selected, setSelected] = useState(0);
  const [started, setStarted] = useState(false);
  const [done, setDone] = useState(false);
  const [checks, setChecks] = useState(0);
  const [wrong, setWrong] = useState<Set<number>>(new Set());
  const { elapsed, read, reset } = useStopwatch(started && !done && !shell.paused);
  const cellRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const wrongTimer = useRef<number | undefined>();

  const pending = save.saved && save.saved.n === n ? save.saved : null;
  const locked = shell.paused || done || !!pending || save.loading;

  const restart = useCallback(() => {
    const next = generate(n, Math.random);
    setP(next);
    setEntries(new Array(n * n).fill(0));
    setSelected(0);
    setStarted(false);
    setDone(false);
    setChecks(0);
    setWrong(new Set());
    reset(0);
    save.clear();
  }, [n, reset, save]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => () => window.clearTimeout(wrongTimer.current), []);

  const clash = useMemo(() => clashes(p.n, entries), [p.n, entries]);
  const badCages = useMemo(() => wrongCages(p, entries), [p, entries]);

  const setDigit = useCallback(
    (v: number) => {
      if (locked || v > p.n) return;
      if (entries[selected] === v) return;
      if (!started) {
        setStarted(true);
        shell.startRound();
      }
      const next = entries.slice();
      next[selected] = v;
      setEntries(next);
      setWrong(new Set());
      if (isSolved(p, next)) {
        setDone(true);
        const ms = read();
        save.clear();
        shell.play('levelComplete');
        void reportProgress('calcudoku.first', 1);
        void incrementProgress('calcudoku.ten');
        if (p.n >= 6) void reportProgress('calcudoku.six', 1);
        if (p.n >= 5 && checks === 0) void reportProgress('calcudoku.clean', 1);
        if (p.n === 4 && ms <= 90_000) void reportProgress('calcudoku.fast', 1);
        shell.endRound({
          won: true,
          score: scoreFor(p.n, ms) - checks * 25,
          timeMs: ms,
          title: 'Every cage adds up!',
          details: [
            { label: 'Grid', value: `${p.n}×${p.n}` },
            { label: 'Checks used', value: String(checks) },
          ],
        });
        return;
      }
      shell.play(v ? 'click' : 'pop');
      const filled = next.filter(Boolean).length;
      const percent = Math.round((filled / next.length) * 100);
      save.persist({ n: p.n, solution: p.solution, cages: p.cages, entries: next, ms: read() }, { percent, label: `${p.n}×${p.n} · ${percent}% complete` });
    },
    [checks, entries, locked, p, read, save, selected, shell, started],
  );

  useDirectionKeys(
    (dir) => {
      const r = Math.floor(selected / p.n) + (dir === 'up' ? -1 : dir === 'down' ? 1 : 0);
      const c = (selected % p.n) + (dir === 'left' ? -1 : dir === 'right' ? 1 : 0);
      if (r < 0 || c < 0 || r >= p.n || c >= p.n) return;
      const i = r * p.n + c;
      setSelected(i);
      cellRefs.current[i]?.focus();
    },
    !locked,
    Object.fromEntries([
      ...Array.from({ length: p.n }, (_, k) => [String(k + 1), () => setDigit(k + 1)]),
      ['0', () => setDigit(0)],
      ['Backspace', () => setDigit(0)],
      ['Delete', () => setDigit(0)],
    ]),
  );

  const check = () => {
    if (locked) return;
    const bad = new Set<number>();
    entries.forEach((v, i) => v && v !== p.solution[i] && bad.add(i));
    setChecks(checks + 1);
    setWrong(bad);
    shell.play(bad.size ? 'failure' : 'success');
    window.clearTimeout(wrongTimer.current);
    wrongTimer.current = window.setTimeout(() => setWrong(new Set()), 2500);
  };

  const resume = () => {
    if (!pending) return;
    setP(fromSave(pending));
    setEntries(pending.entries.slice());
    setSelected(0);
    setChecks(0);
    reset(pending.ms);
    save.dismiss();
  };

  // Thick borders between cages.
  const edge = (i: number, j: number) => j < 0 || j >= p.n * p.n || p.cageOf[i] !== p.cageOf[j];
  const labelCell = useMemo(() => new Set(p.cages.map((c) => c.cells[0])), [p]);

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Time', value: formatClock(elapsed) },
          { label: 'Grid', value: `${p.n}×${p.n}` },
          { label: 'Checks', value: checks },
        ]}
      />
      {pending && <ResumePrompt label={`${pending.n}×${pending.n} · ${formatClock(pending.ms)}`} onContinue={resume} onNew={restart} />}
      <StatusBar>
        {done
          ? 'Solved: every row, column and cage is right!'
          : wrong.size
            ? `${wrong.size} number${wrong.size === 1 ? ' is' : 's are'} wrong (in red).`
            : `Use 1 to ${p.n} once in every row and column. Each cage must make its number.`}
      </StatusBar>
      <div className={`cd-grid${done ? ' pz-win' : ''}`} style={{ ['--n' as string]: p.n }} role="grid" aria-label={`Calcudoku ${p.n} by ${p.n}`}>
        {entries.map((v, i) => {
          const r = Math.floor(i / p.n);
          const c = i % p.n;
          const cage = p.cages[p.cageOf[i]];
          const style = {
            borderTopWidth: edge(i, r > 0 ? i - p.n : -1) ? 3 : 1,
            borderLeftWidth: edge(i, c > 0 ? i - 1 : -1) ? 3 : 1,
            borderRightWidth: c === p.n - 1 ? 3 : 0,
            borderBottomWidth: r === p.n - 1 ? 3 : 0,
          };
          return (
            <button
              key={i}
              type="button"
              ref={(el) => (cellRefs.current[i] = el)}
              className={`cd-cell${selected === i ? ' sel' : ''}${clash.has(i) || wrong.has(i) ? ' err' : ''}${badCages.has(p.cageOf[i]) ? ' cage-bad' : ''}`}
              style={style}
              onClick={() => !locked && setSelected(i)}
              tabIndex={selected === i ? 0 : -1}
              disabled={locked && !done}
              aria-label={`Row ${r + 1}, column ${c + 1}: ${v || 'empty'}. Cage ${cageLabel(cage)} over ${cage.cells.length} square${cage.cells.length === 1 ? '' : 's'}.`}
            >
              {labelCell.has(i) && <span className="cd-label">{cageLabel(cage)}</span>}
              <span className="cd-val">{v || ''}</span>
            </button>
          );
        })}
      </div>
      <div className="cd-pad" role="group" aria-label="Numbers">
        {Array.from({ length: p.n }, (_, k) => (
          <button key={k} type="button" className="cd-key" onClick={() => setDigit(k + 1)} disabled={locked}>
            {k + 1}
          </button>
        ))}
        <button type="button" className="cd-key" onClick={() => setDigit(0)} disabled={locked} aria-label="Erase">
          ⌫
        </button>
      </div>
      <PuzzleActions>
        <button type="button" className="btn btn-sm" onClick={check} disabled={locked}>
          🔍 Check
        </button>
        <button type="button" className="btn btn-sm" onClick={restart} disabled={shell.paused}>
          🔀 New puzzle
        </button>
      </PuzzleActions>
    </BoardLayout>
  );
}
