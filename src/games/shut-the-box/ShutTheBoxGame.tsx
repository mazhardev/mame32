import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress, incrementProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { DiceTray } from '../_shared/dicegames/DiceTray';
import { TILES, canMove, canRollOne, chooseTiles, openSum, preferOneDie, rollDice, roundScore, shut, total } from './engine';
import './shut.css';

type Mode = 'solo' | 'ai' | 'local';
type Step = { kind: 'roll'; count: 1 | 2 } | { kind: 'pick'; tiles: number[] | null };

export default function ShutTheBoxGame() {
  const shell = useGameShell();
  const n = TILES[shell.difficulty];
  const fresh = useCallback(() => new Array<boolean>(n).fill(true), [n]);
  const [mode, setMode] = useState<Mode>('solo');
  const [open, setOpen] = useState<boolean[]>(fresh);
  const [dice, setDice] = useState<number[]>([1, 1]);
  const [rolled, setRolled] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [who, setWho] = useState<0 | 1>(0);
  const [results, setResults] = useState<(number | null)[]>([null, null]);
  const [rolling, setRolling] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const generation = useRef(0);

  const restart = useCallback(() => {
    setOpen(fresh());
    setDice([1, 1]);
    setRolled(false);
    setPicked([]);
    setWho(0);
    setResults([null, null]);
    setStuck(false);
    setOver(false);
    started.current = false;
    generation.current++;
  }, [fresh]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((p: number) => (mode === 'local' ? `Player ${p + 1}` : p === 0 ? 'You' : 'Computer'), [mode]);
  const roll = dice.reduce((a, b) => a + b, 0);
  const aiTurn = mode === 'ai' && who === 1 && !over;

  const finishGame = useCallback(
    (res: (number | null)[], lastOpen: boolean[]) => {
      setOver(true);
      void incrementProgress('shut-the-box.rounds', 1);
      if (mode === 'solo') {
        const left = res[0] ?? 0;
        const score = roundScore(lastOpen);
        if (left === 0) {
          void reportProgress('shut-the-box.shut', 1);
          if (n === 12) void reportProgress('shut-the-box.twelve', 1);
        }
        if (left <= 5) void reportProgress('shut-the-box.close', 1);
        shell.play(left === 0 ? 'levelComplete' : 'gameOver');
        shell.endRound({
          won: left === 0,
          score,
          title: left === 0 ? 'You shut the box!' : `${left} left open`,
          details: [
            { label: 'Tiles left', value: String(left) },
            { label: 'Score', value: String(score) },
          ],
        });
        return;
      }
      const [a, b] = res as number[];
      const winner = a === b ? -1 : a < b ? 0 : 1;
      const youWon = mode === 'ai' && winner === 0;
      if (a === 0) {
        void reportProgress('shut-the-box.shut', 1);
        if (n === 12) void reportProgress('shut-the-box.twelve', 1);
      }
      if (a <= 5) void reportProgress('shut-the-box.close', 1);
      if (youWon) void reportProgress('shut-the-box.win', 1);
      shell.play(mode === 'ai' && winner === 1 ? 'gameOver' : 'levelComplete');
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? winner === 1 : undefined,
        draw: winner === -1,
        score: mode === 'ai' ? total(n) - a + (a === 0 ? 50 : 0) + (youWon ? 25 : 0) : undefined,
        title: winner === -1 ? `A tie with ${a} left each` : `${name(winner)} ${winner === 0 && mode === 'ai' ? 'win' : 'wins'}, lowest total left`,
        details: [
          { label: name(0), value: `${a} left` },
          { label: name(1), value: `${b} left` },
        ],
      });
    },
    [mode, n, name, shell],
  );

  const endTurn = useCallback(
    (finalOpen: boolean[]) => {
      const left = openSum(finalOpen);
      const res = results.slice();
      res[who] = left;
      setResults(res);
      if (mode === 'solo' || who === 1) {
        finishGame(res, finalOpen);
        return;
      }
      const gen = generation.current;
      window.setTimeout(() => {
        if (gen !== generation.current) return;
        setWho(1);
        setOpen(fresh());
        setRolled(false);
        setPicked([]);
        setStuck(false);
      }, 1500);
    },
    [finishGame, fresh, mode, results, who],
  );

  const doRoll = useCallback(
    (count: 1 | 2) => {
      if (over || rolled || results[who] !== null) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const d = rollDice(count, Math.random);
      const sum = d.reduce((a, b) => a + b, 0);
      setDice(d);
      setRolled(true);
      setPicked([]);
      setRolling(true);
      window.setTimeout(() => setRolling(false), 400);
      shell.play('pop');
      if (!canMove(open, sum)) {
        setStuck(true);
        shell.play('failure');
        const gen = generation.current;
        window.setTimeout(() => gen === generation.current && endTurn(open), 1300);
      }
    },
    [endTurn, open, over, results, rolled, shell, who],
  );

  const closeTiles = useCallback(
    (tiles: number[]) => {
      const next = shut(open, tiles);
      setOpen(next);
      setPicked([]);
      setRolled(false);
      shell.play(openSum(next) === 0 ? 'success' : 'click');
      if (openSum(next) === 0) endTurn(next);
    },
    [endTurn, open, shell],
  );

  const toggle = (tile: number) => {
    if (!rolled || stuck || aiTurn || over || shell.paused || !open[tile - 1]) return;
    const next = picked.includes(tile) ? picked.filter((t) => t !== tile) : [...picked, tile];
    const sum = next.reduce((a, b) => a + b, 0);
    if (sum > roll) {
      shell.play('failure');
      return;
    }
    shell.play('tick');
    if (sum === roll) closeTiles(next);
    else setPicked(next);
  };

  useComputerTurn(
    aiTurn && !shell.paused && !rolling && !stuck,
    (): Step => (rolled ? { kind: 'pick', tiles: chooseTiles(open, roll, shell.difficulty, Math.random) } : { kind: 'roll', count: preferOneDie(open) ? 1 : 2 }),
    (step) => {
      if (step.kind === 'roll') doRoll(step.count);
      else if (step.tiles) {
        setPicked(step.tiles);
        const tiles = step.tiles;
        const gen = generation.current;
        window.setTimeout(() => gen === generation.current && closeTiles(tiles), 500);
      }
    },
    `${who}-${rolled}-${dice.join('')}-${open.map(Number).join('')}`,
    700,
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input,textarea,select')) return;
      if (!rolled && (e.key === ' ' || e.key === 'Enter')) {
        if (e.target instanceof HTMLButtonElement) return;
        e.preventDefault();
        doRoll(2);
      } else if (/^[1-9]$/.test(e.key)) toggle(Number(e.key));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const busy = aiTurn || over || shell.paused || rolling || results[who] !== null;
  const pickedSum = picked.reduce((a, b) => a + b, 0);
  const status = over
    ? 'Round over. Press Restart to play again.'
    : stuck
      ? `No open tiles add up to ${roll}. ${name(who)} ${who === 0 && mode !== 'local' ? 'finish' : 'finishes'} with ${openSum(open)} left.`
      : aiTurn
        ? 'The computer is playing its box…'
        : !rolled
          ? `${mode === 'solo' ? '' : `${name(who)}: `}roll the dice.${canRollOne(open) ? ' Tiles 7 and up are shut, so you may roll one die.' : ''}`
          : `Rolled ${roll}. Tap open tiles that add up to ${roll}${pickedSum ? ` (${pickedSum} so far)` : ''}.`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Open total', value: openSum(open) },
          ...(mode === 'solo'
            ? []
            : [
                { label: name(0), value: results[0] === null ? '–' : `${results[0]} left` },
                { label: name(1), value: results[1] === null ? '–' : `${results[1]} left` },
              ]),
        ]}
      />
      <div className="seg" role="radiogroup" aria-label="Game mode">
        {(
          [
            ['solo', 'Solo'],
            ['ai', 'Vs computer'],
            ['local', '2 players'],
          ] as const
        ).map(([m, label]) => (
          <button key={m} type="button" role="radio" aria-checked={mode === m} className={mode === m ? 'on' : ''} disabled={started.current && !over} onClick={() => setMode(m)}>
            {label}
          </button>
        ))}
      </div>
      <StatusBar>{status}</StatusBar>
      <div className={`stb-box tiles-${n}`} role="group" aria-label="Tiles">
        {open.map((o, i) => {
          const tile = i + 1;
          const on = picked.includes(tile);
          return (
            <button
              key={tile}
              type="button"
              className={`stb-tile${o ? '' : ' shut'}${on ? ' on' : ''}`}
              disabled={!o || busy || !rolled || stuck}
              aria-pressed={on}
              aria-label={`Tile ${tile}${o ? '' : ', shut'}`}
              onClick={() => toggle(tile)}
            >
              {o ? tile : ''}
            </button>
          );
        })}
      </div>
      <DiceTray values={dice} rolling={rolling} label="Dice" />
      <div className="stb-actions">
        <button type="button" className="btn btn-primary" disabled={busy || rolled} onClick={() => doRoll(2)}>
          Roll 2 dice
        </button>
        {canRollOne(open) && (
          <button type="button" className="btn" disabled={busy || rolled} onClick={() => doRoll(1)}>
            Roll 1 die
          </button>
        )}
        {picked.length > 0 && !busy && (
          <button type="button" className="btn" onClick={() => setPicked([])}>
            Clear
          </button>
        )}
      </div>
    </BoardLayout>
  );
}
