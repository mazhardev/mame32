import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { formatClock } from '@/utils/format';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { useStopwatch } from '../_shared/puzzle/useStopwatch';
import { OPS, PUZZLES, apply, frac, is24, makePuzzle, pointsFor, show, solutions } from './engine';
import type { Frac, Op } from './engine';
import './make24.css';

interface Tile {
  id: number;
  v: Frac;
}

const tilesFor = (nums: number[]): Tile[] => nums.map((n, i) => ({ id: i, v: frac(n) }));

export default function Make24Game() {
  const shell = useGameShell();
  const [index, setIndex] = useState(0);
  const [nums, setNums] = useState<number[]>(() => makePuzzle(shell.difficulty, Math.random));
  const [tiles, setTiles] = useState<Tile[]>(() => tilesFor(nums));
  const [history, setHistory] = useState<Tile[][]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [note, setNote] = useState('Combine all four numbers to make 24.');
  const [solved, setSolved] = useState(0);
  const [points, setPoints] = useState(0);
  const [skips, setSkips] = useState(0);
  const [waiting, setWaiting] = useState(false);
  const [done, setDone] = useState(false);
  const [started, setStarted] = useState(false);
  const nextId = useRef(10);
  const fastest = useRef(Infinity);
  const timer = useRef<number | undefined>();
  const { elapsed, read, reset } = useStopwatch(started && !done && !waiting && !shell.paused);

  const load = useCallback(
    (n: number[]) => {
      setNums(n);
      setTiles(tilesFor(n));
      setHistory([]);
      setSel(null);
      setOp(null);
      reset(0);
    },
    [reset],
  );

  const restart = useCallback(() => {
    window.clearTimeout(timer.current);
    setIndex(0);
    setSolved(0);
    setPoints(0);
    setSkips(0);
    setWaiting(false);
    setDone(false);
    setStarted(false);
    setNote('Combine all four numbers to make 24.');
    fastest.current = Infinity;
    load(makePuzzle(shell.difficulty, Math.random));
  }, [load, shell.difficulty]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const advance = useCallback(
    (gotIt: boolean, gained: number) => {
      const nextSolved = solved + (gotIt ? 1 : 0);
      const nextPoints = points + gained;
      if (index + 1 >= PUZZLES) {
        setDone(true);
        shell.play('levelComplete');
        void reportProgress('make-24.round', nextSolved);
        if (nextSolved === PUZZLES) void reportProgress('make-24.perfect', 1);
        if (nextSolved === PUZZLES && shell.difficulty === 'hard') void reportProgress('make-24.hard', 1);
        shell.endRound({
          won: nextSolved >= 7,
          score: nextPoints,
          title: nextSolved === PUZZLES ? 'All ten solved! 🧮' : `You solved ${nextSolved} of ${PUZZLES}`,
          details: [
            { label: 'Solved', value: `${nextSolved} of ${PUZZLES}` },
            { label: 'Skipped', value: String(skips + (gotIt ? 0 : 1)) },
            { label: 'Fastest solve', value: Number.isFinite(fastest.current) ? `${fastest.current.toFixed(1)} s` : '—' },
          ],
        });
        return;
      }
      setIndex(index + 1);
      load(makePuzzle(shell.difficulty, Math.random));
      setNote('New numbers. Make 24!');
    },
    [index, load, points, shell, skips, solved],
  );

  const pick = (t: Tile) => {
    if (waiting || done || shell.paused) return;
    if (!started) {
      setStarted(true);
      shell.startRound();
    }
    if (sel === null || op === null || sel === t.id) {
      setSel(sel === t.id ? null : t.id);
      setOp(null);
      shell.play('click');
      return;
    }
    const a = tiles.find((x) => x.id === sel)!;
    const v = apply(a.v, op, t.v);
    if (!v) {
      setNote('You cannot divide by zero.');
      shell.play('blip');
      return;
    }
    const merged: Tile = { id: nextId.current++, v };
    const next = tiles.filter((x) => x.id !== a.id).map((x) => (x.id === t.id ? merged : x));
    setHistory([...history, tiles]);
    setTiles(next);
    setSel(next.length > 1 ? merged.id : null);
    setOp(null);
    shell.play('pop');
    if (next.length === 1) {
      if (is24(v)) {
        const secs = read() / 1000;
        fastest.current = Math.min(fastest.current, secs);
        void reportProgress('make-24.first', 1);
        if (secs <= 10) void reportProgress('make-24.fast', 1);
        const gained = pointsFor(secs, shell.difficulty);
        setSolved(solved + 1);
        setPoints(points + gained);
        setNote(`24! Solved in ${secs.toFixed(1)} seconds (+${gained}).`);
        shell.play('success');
        setWaiting(true);
        timer.current = window.setTimeout(() => {
          setWaiting(false);
          advance(true, gained);
        }, 1100);
      } else {
        setNote(`That makes ${show(v)}, not 24. Undo or reset and try again.`);
        shell.play('failure');
      }
    }
  };

  const undo = () => {
    if (!history.length || waiting) return;
    setTiles(history[history.length - 1]);
    setHistory(history.slice(0, -1));
    setSel(null);
    setOp(null);
  };

  const resetTiles = () => {
    if (waiting) return;
    setTiles(tilesFor(nums));
    setHistory([]);
    setSel(null);
    setOp(null);
  };

  const skip = () => {
    if (waiting || done || shell.paused) return;
    if (!started) {
      setStarted(true);
      shell.startRound();
    }
    const way = solutions(nums, false, 1)[0];
    setSkips(skips + 1);
    setNote(`One way: ${way} = 24`);
    shell.play('whoosh');
    setWaiting(true);
    timer.current = window.setTimeout(() => {
      setWaiting(false);
      advance(false, 0);
    }, 2600);
  };

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Puzzle', value: `${Math.min(index + 1, PUZZLES)}/${PUZZLES}` },
          { label: 'Solved', value: solved },
          { label: 'Score', value: points },
          { label: 'Time', value: formatClock(elapsed) },
        ]}
      />
      <StatusBar>{note}</StatusBar>
      <div className="m24-tiles" role="group" aria-label="Numbers">
        {tiles.map((t) => (
          <button key={t.id} type="button" className={`m24-tile ${sel === t.id ? 'on' : ''} ${tiles.length === 1 && is24(t.v) ? 'win' : ''}`} onClick={() => pick(t)} disabled={waiting || done} aria-pressed={sel === t.id} aria-label={`Number ${show(t.v)}`}>
            {show(t.v)}
          </button>
        ))}
      </div>
      <div className="m24-ops" role="group" aria-label="Operations">
        {OPS.map((o) => (
          <button key={o} type="button" className={`m24-op ${op === o ? 'on' : ''}`} disabled={sel === null || waiting || done} onClick={() => setOp(op === o ? null : o)} aria-pressed={op === o} aria-label={{ '+': 'Add', '−': 'Subtract', '×': 'Multiply', '÷': 'Divide' }[o]}>
            {o}
          </button>
        ))}
      </div>
      <div className="card-row">
        <button type="button" className="btn" onClick={undo} disabled={!history.length || waiting || done}>
          Undo
        </button>
        <button type="button" className="btn" onClick={resetTiles} disabled={!history.length || waiting || done}>
          Reset
        </button>
        <button type="button" className="btn" onClick={skip} disabled={waiting || done}>
          Skip and show
        </button>
      </div>
      <p className="dice-note">Tap a number, then an operation, then another number. The result replaces the second number. Use every number once.</p>
    </BoardLayout>
  );
}
