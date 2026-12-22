import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { DiceTray } from '../_shared/dicegames/DiceTray';
import { CATEGORIES, UPPER_BONUS, UPPER_BONUS_AT, bestFill, cardFull, chooseHolds, emptyCard, fill, roll, scoreFor, scoreForRun, total, upperTotal } from './engine';
import type { Card, CategoryId } from './engine';
import './yacht.css';

interface Turn {
  dice: number[];
  held: boolean[];
  rollsLeft: number;
}

const freshTurn = (): Turn => ({ dice: [1, 2, 3, 4, 5], held: [false, false, false, false, false], rollsLeft: 3 });

export default function YachtDiceGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<PlayMode>('ai');
  const [cards, setCards] = useState<[Card, Card]>(() => [emptyCard(), emptyCard()]);
  const [who, setWho] = useState<0 | 1>(0);
  const [t, setT] = useState<Turn>(freshTurn);
  const [rolling, setRolling] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [over, setOver] = useState(false);
  const started = useRef(false);

  const restart = useCallback(() => {
    setCards([emptyCard(), emptyCard()]);
    setWho(0);
    setT(freshTurn());
    setNote(null);
    setOver(false);
    started.current = false;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);

  const name = useCallback((p: number) => (mode === 'ai' ? (p === 0 ? 'You' : 'Computer') : `Player ${p + 1}`), [mode]);
  const aiTurn = mode === 'ai' && who === 1 && !over;
  const rolled = t.rollsLeft < 3;

  const doRoll = useCallback(
    (held: boolean[]) => {
      if (t.rollsLeft <= 0) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const dice = roll(t.dice, rolled ? held : held.map(() => false), Math.random);
      setT({ dice, held: rolled ? held : held.map(() => false), rollsLeft: t.rollsLeft - 1 });
      setRolling(true);
      window.setTimeout(() => setRolling(false), 450);
      shell.play('pop');
    },
    [rolled, shell, t],
  );

  const score = useCallback(
    (cat: CategoryId) => {
      const card = cards[who];
      if (!rolled || card[cat] !== null || over) return;
      const gained = scoreFor(cat, t.dice);
      const next = fill(card, cat, t.dice);
      const extra = next.extra - card.extra;
      const all: [Card, Card] = who === 0 ? [next, cards[1]] : [cards[0], next];
      setCards(all);
      const label = CATEGORIES.find((k) => k.id === cat)!.name;
      setNote(`${name(who)} scored ${gained + extra} in ${label}${extra ? ' with a Yacht bonus' : ''}.`);
      shell.play(gained >= 25 || extra ? 'success' : gained ? 'coin' : 'blip');
      if (who === 0 && mode === 'ai' && Math.max(...t.dice) === Math.min(...t.dice)) void reportProgress('yacht-dice.yacht', 1);
      const finished = cardFull(all[0]) && cardFull(all[1]);
      if (finished) {
        setOver(true);
        const a = total(all[0]);
        const b = total(all[1]);
        const winner = a === b ? -1 : a > b ? 0 : 1;
        const youWon = mode === 'ai' && winner === 0;
        shell.play(mode === 'ai' && winner === 1 ? 'gameOver' : 'levelComplete');
        if (mode === 'ai') {
          void reportProgress('yacht-dice.score', a);
          void reportProgress('yacht-dice.big', a);
          if (youWon) void reportProgress('yacht-dice.win', 1);
          if (youWon && shell.difficulty === 'hard') void reportProgress('yacht-dice.hard', 1);
          if (upperTotal(all[0]) >= UPPER_BONUS_AT) void reportProgress('yacht-dice.bonus', 1);
        }
        shell.endRound({
          won: mode === 'ai' ? youWon : undefined,
          lost: mode === 'ai' ? winner === 1 : undefined,
          draw: winner === -1,
          score: mode === 'ai' ? scoreForRun(a, b) : Math.max(a, b),
          title: winner === -1 ? `A tie at ${a}!` : `${name(winner)} ${winner === 0 && mode === 'ai' ? 'win' : 'wins'} ${Math.max(a, b)} to ${Math.min(a, b)}`,
          details: [
            { label: name(0), value: String(a) },
            { label: name(1), value: String(b) },
          ],
        });
        return;
      }
      setWho(who === 0 ? 1 : 0);
      setT(freshTurn());
    },
    [cards, mode, name, over, rolled, shell, t, who],
  );

  // The computer: roll, decide what to keep, roll again or score.
  useComputerTurn(
    aiTurn && !shell.paused && !rolling,
    () => {
      if (!rolled) return { kind: 'roll' as const, held: t.held };
      if (t.rollsLeft > 0) {
        const held = chooseHolds(cards[1], t.dice, t.rollsLeft, shell.difficulty, Math.random);
        if (!held.every(Boolean)) return { kind: 'roll' as const, held };
      }
      return { kind: 'score' as const, cat: bestFill(cards[1], t.dice) };
    },
    (step) => {
      if (step.kind === 'roll') {
        doRoll(step.held);
      } else score(step.cat);
    },
    `${who}-${t.rollsLeft}-${t.dice.join('')}-${rolling}`,
    700,
  );

  const toggle = (i: number) => {
    if (aiTurn || !rolled || t.rollsLeft === 0 || over || shell.paused) return;
    setT({ ...t, held: t.held.map((h, k) => (k === i ? !h : h)) });
    shell.play('click');
  };

  const cell = (p: 0 | 1, cat: CategoryId) => {
    const v = cards[p][cat];
    if (v !== null) return <span className="yacht-filled">{v}</span>;
    const mine = p === who && rolled && !aiTurn && !over;
    if (!mine) return <span className="yacht-empty">·</span>;
    const preview = scoreFor(cat, t.dice);
    return (
      <button type="button" className={`yacht-pick ${preview ? '' : 'zero'}`} onClick={() => score(cat)} disabled={shell.paused} aria-label={`Score ${preview} in ${CATEGORIES.find((k) => k.id === cat)!.name}`}>
        {preview}
      </button>
    );
  };

  const status = over
    ? 'Game over. Press Restart to play again.'
    : aiTurn
      ? 'Computer is rolling…'
      : note && !rolled
        ? `${note} ${name(who)}: roll the dice.`
        : !rolled
          ? `${name(who)}: roll the dice.`
          : t.rollsLeft > 0
            ? `Tap dice to keep them, roll again (${t.rollsLeft} left), or pick a box to score.`
            : 'Pick a box on the score card.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: name(0), value: total(cards[0]) },
          { label: name(1), value: total(cards[1]) },
          { label: 'Rolls left', value: t.rollsLeft },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && !over} />
      <StatusBar>{status}</StatusBar>
      <DiceTray values={t.dice} marked={rolled ? t.held : []} rolling={rolling} onToggle={toggle} label="Your dice" />
      <div className="dice-actions">
        <button type="button" className="btn btn-primary" onClick={() => doRoll(t.held)} disabled={aiTurn || over || t.rollsLeft === 0 || rolling || shell.paused}>
          {rolled ? `Roll again (${t.rollsLeft})` : 'Roll dice'}
        </button>
      </div>
      <table className="yacht-card">
        <thead>
          <tr>
            <th scope="col">Box</th>
            <th scope="col" className={who === 0 && !over ? 'turn' : ''}>
              {name(0)}
            </th>
            <th scope="col" className={who === 1 && !over ? 'turn' : ''}>
              {name(1)}
            </th>
          </tr>
        </thead>
        <tbody>
          {CATEGORIES.map((k, i) => (
            <Fragment key={k.id}>
              {i === 6 && (
                <tr className="yacht-sub">
                  <th scope="row">
                    Bonus <small>(63+ above gives {UPPER_BONUS})</small>
                  </th>
                  {[0, 1].map((p) => {
                    const up = upperTotal(cards[p]);
                    return <td key={p}>{up >= UPPER_BONUS_AT ? `+${UPPER_BONUS}` : `${up}/63`}</td>;
                  })}
                </tr>
              )}
              <tr>
                <th scope="row">
                  {k.name}
                  <small>{k.hint}</small>
                </th>
                <td>{cell(0, k.id)}</td>
                <td>{cell(1, k.id)}</td>
              </tr>
            </Fragment>
          ))}
          <tr className="yacht-sub">
            <th scope="row">Yacht bonus</th>
            <td>{cards[0].extra}</td>
            <td>{cards[1].extra}</td>
          </tr>
          <tr className="yacht-total">
            <th scope="row">Total</th>
            <td>{total(cards[0])}</td>
            <td>{total(cards[1])}</td>
          </tr>
        </tbody>
      </table>
    </BoardLayout>
  );
}
