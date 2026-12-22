import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { DiceTray } from '../_shared/dicegames/DiceTray';
import { TARGET, decide, isFarkle, rollFree, scoreSet } from './engine';

interface Turn {
  dice: number[];
  /** Dice still in play this turn (not set aside earlier). */
  free: boolean[];
  picked: boolean[];
  total: number;
  rolled: boolean;
  farkled: boolean;
}

const ALL = [true, true, true, true, true, true];
const NONE = [false, false, false, false, false, false];
const freshTurn = (): Turn => ({ dice: [1, 2, 3, 4, 5, 6], free: ALL, picked: NONE, total: 0, rolled: false, farkled: false });

export default function FarkleGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<PlayMode>('ai');
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [who, setWho] = useState<0 | 1>(0);
  const [t, setT] = useState<Turn>(freshTurn);
  const [rolling, setRolling] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [lastTurn, setLastTurn] = useState(false);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const generation = useRef(0);
  const stats = useRef({ farkles: 0, bestTurn: 0, hotDice: 0 });

  const restart = useCallback(() => {
    setScores([0, 0]);
    setWho(0);
    setT(freshTurn());
    setNote(null);
    setLastTurn(false);
    setOver(false);
    started.current = false;
    generation.current++;
    stats.current = { farkles: 0, bestTurn: 0, hotDice: 0 };
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((p: number) => (mode === 'ai' ? (p === 0 ? 'You' : 'Computer') : `Player ${p + 1}`), [mode]);
  const aiTurn = mode === 'ai' && who === 1 && !over;
  const selection = t.dice.filter((_, i) => t.picked[i]);
  const selPoints = scoreSet(selection);
  const selValid = selection.length > 0 && selPoints > 0;

  const finish = useCallback(
    (final: [number, number]) => {
      setOver(true);
      const [a, b] = final;
      const winner = a === b ? -1 : a > b ? 0 : 1;
      const youWon = mode === 'ai' && winner === 0;
      shell.play(mode === 'ai' && winner === 1 ? 'gameOver' : 'levelComplete');
      if (youWon) {
        void reportProgress('farkle.win', 1);
        if (shell.difficulty === 'hard') void reportProgress('farkle.hard', 1);
        if (stats.current.farkles === 0) void reportProgress('farkle.clean', 1);
      }
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? winner === 1 : undefined,
        draw: winner === -1,
        score: mode === 'ai' ? a + (youWon ? 1000 : 0) : Math.max(a, b),
        title: winner === -1 ? `A tie at ${a}!` : `${name(winner)} ${winner === 0 && mode === 'ai' ? 'win' : 'wins'} with ${Math.max(a, b)}`,
        details: [
          { label: name(0), value: String(a) },
          { label: name(1), value: String(b) },
          { label: 'Your best turn', value: String(stats.current.bestTurn) },
        ],
      });
    },
    [mode, name, shell],
  );

  const passTurn = useCallback(
    (final: [number, number], reachedNow: boolean) => {
      // Reaching the target gives the other player one last turn, unless they already had theirs.
      if (lastTurn || (reachedNow && who === 1)) {
        finish(final);
        return;
      }
      if (reachedNow) setLastTurn(true);
      setWho(who === 0 ? 1 : 0);
      setT(freshTurn());
    },
    [finish, lastTurn, who],
  );

  const doRoll = useCallback(
    (cur: Turn) => {
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const dice = rollFree(cur.dice, cur.free, Math.random);
      const farkled = isFarkle(dice, cur.free);
      setT({ ...cur, dice, picked: NONE, rolled: true, farkled });
      setRolling(true);
      window.setTimeout(() => setRolling(false), 450);
      shell.play(farkled ? 'failure' : 'pop');
      if (farkled) {
        setNote(`Farkle! ${name(who)} ${who === 0 && mode === 'ai' ? 'lose' : 'loses'} ${cur.total} points from this turn.`);
        if (who === 0) stats.current.farkles++;
      } else setNote(null);
    },
    [mode, name, shell, who],
  );

  /** Sets the picked dice aside, then rolls on or banks. */
  const keep = useCallback(
    (picked: boolean[], bank: boolean) => {
      const points = scoreSet(t.dice.filter((_, i) => picked[i]));
      if (!points) return;
      const total = t.total + points;
      let free = t.free.map((f, i) => f && !picked[i]);
      const hot = !free.some(Boolean);
      if (hot) {
        free = ALL;
        if (who === 0) {
          stats.current.hotDice++;
          void reportProgress('farkle.hot', 1);
        }
      }
      if (bank) {
        const next: [number, number] = who === 0 ? [scores[0] + total, scores[1]] : [scores[0], scores[1] + total];
        setScores(next);
        setNote(`${name(who)} banked ${total}.`);
        shell.play('coin');
        if (who === 0 && mode === 'ai') {
          stats.current.bestTurn = Math.max(stats.current.bestTurn, total);
          void reportProgress('farkle.turn', total);
        }
        passTurn(next, next[who] >= TARGET && scores[who] < TARGET);
        return;
      }
      const cur = { ...t, free, picked: NONE, total };
      if (hot) setNote('Hot dice! All six dice roll again.');
      shell.play(hot ? 'powerup' : 'click');
      doRoll(cur);
    },
    [doRoll, mode, name, passTurn, scores, shell, t, who],
  );

  // After a Farkle the turn passes on its own.
  useEffect(() => {
    if (!t.farkled || over) return;
    const id = window.setTimeout(() => passTurn(scores, false), 1400);
    return () => window.clearTimeout(id);
  }, [t.farkled, over, passTurn, scores]);

  useComputerTurn(
    aiTurn && !shell.paused && !rolling && !t.farkled,
    () => {
      if (!t.rolled) return { roll: true as const };
      return { roll: false as const, d: decide(t.dice, t.free, t.total, scores[1], scores[0], shell.difficulty, Math.random) };
    },
    (step) => {
      if (step.roll) doRoll(t);
      else {
        setT((cur) => ({ ...cur, picked: step.d.pick }));
        const gen = generation.current;
        window.setTimeout(() => gen === generation.current && keep(step.d.pick, step.d.bank), 450);
      }
    },
    `${who}-${t.rolled}-${t.dice.join('')}-${t.total}-${rolling}`,
    750,
  );

  const toggle = (i: number) => {
    if (aiTurn || !t.rolled || t.farkled || !t.free[i] || over || shell.paused) return;
    setT({ ...t, picked: t.picked.map((p, k) => (k === i ? !p : p)) });
    shell.play('click');
  };

  const leftAfter = t.free.filter((f, i) => f && !t.picked[i]).length || 6;
  const busy = aiTurn || over || rolling || shell.paused || t.farkled;
  const status = over
    ? 'Game over. Press Restart to play again.'
    : note && (aiTurn || t.farkled || !t.rolled)
      ? `${note}${!aiTurn && !t.farkled ? ` ${name(who)}: roll the dice.` : ''}`
      : aiTurn
        ? 'Computer is rolling…'
        : !t.rolled
          ? `${name(who)}: roll the dice.${lastTurn ? ' Last turn: beat the leader!' : ''}`
          : selection.length
            ? selValid
              ? `Selected dice score ${selPoints}. Roll on or bank.`
              : 'Every selected die must score.'
            : 'Tap the scoring dice you want to set aside.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: name(0), value: scores[0] },
          { label: name(1), value: scores[1] },
          { label: 'This turn', value: t.total + (selValid ? selPoints : 0) },
          { label: 'Goal', value: TARGET },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && !over} />
      <StatusBar>{status}</StatusBar>
      <DiceTray
        values={t.dice}
        marked={t.picked}
        dimmed={t.free.map((f) => !f)}
        rolling={rolling}
        onToggle={toggle}
        label="Dice"
        markLabel="selected"
      />
      <div className="dice-actions">
        {!t.rolled ? (
          <button type="button" className="btn btn-primary" disabled={busy} onClick={() => doRoll(t)}>
            Roll 6 dice
          </button>
        ) : (
          <>
            <button type="button" className="btn btn-primary" disabled={busy || !selValid} onClick={() => keep(t.picked, false)}>
              Keep and roll {leftAfter}
            </button>
            <button type="button" className="btn" disabled={busy || !selValid} onClick={() => keep(t.picked, true)}>
              Bank {t.total + (selValid ? selPoints : 0)}
            </button>
          </>
        )}
      </div>
      <p className="dice-note">1 = 100 · 5 = 50 · three of a kind = face × 100 (three 1s = 1,000) · four, five, six of a kind = 1,000, 2,000, 3,000 · straight or three pairs = 1,500 · two triplets = 2,500</p>
    </BoardLayout>
  );
}
