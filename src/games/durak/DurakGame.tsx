import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { SUIT_SYMBOL } from '../_shared/cards/deck';
import type { Card } from '../_shared/cards/deck';
import { PlayingCard } from '../_shared/cards/PlayingCard';
import { Felt, Hand, useCardWidth } from '../_shared/cards/table';
import { Seats } from '../_shared/cards/Seats';
import { apply, attackOptions, canBeat, chooseMove, deal, defender, toAct } from './engine';
import type { DurakState, Move } from './engine';
import './durak.css';

export default function DurakGame() {
  const shell = useGameShell();
  const width = useCardWidth(8, 70, 40);
  const [s, setS] = useState<DurakState>(() => deal(Math.random));
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);
  const stats = useRef({ beaten: 0, taken: 0 });

  const restart = useCallback(() => {
    setS(deal(Math.random));
    setPicked(null);
    setNote(null);
    started.current = false;
    stats.current = { beaten: 0, taken: 0 };
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const run = useCallback(
    (m: Move, who: 0 | 1) => {
      const next = apply(s, m);
      if (next === s) return;
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      setPicked(null);
      const name = who === 0 ? 'You' : 'The computer';
      if (m.kind === 'take') {
        setNote(`${name} ${who === 0 ? 'take' : 'takes'} the cards.`);
        shell.play('failure');
      } else if (m.kind === 'end') {
        setNote(s.taking ? `${who === 0 ? 'The computer' : 'You'} picked up ${s.table.length * 2 - s.table.filter((p) => !p.defense).length} cards.` : 'Beaten off! The cards go to the discard pile.');
        shell.play(s.taking ? 'pop' : 'whoosh');
        if (!s.taking && defender(s) === 0) {
          stats.current.beaten++;
          void reportProgress('durak.defend', stats.current.beaten);
        }
        if (s.taking && defender(s) === 0) stats.current.taken++;
      } else {
        setNote(null);
        shell.play('card');
      }
      setS(next);
      if (next.winner < 0) return;
      const won = next.winner === 0;
      const draw = next.winner === 2;
      shell.play(won ? 'levelComplete' : draw ? 'success' : 'gameOver');
      if (won) {
        void reportProgress('durak.win', 1);
        if (stats.current.taken === 0) void reportProgress('durak.clean', 1);
        if (shell.difficulty === 'hard') void reportProgress('durak.hard', 1);
      }
      shell.endRound({
        won,
        lost: next.winner === 1,
        draw,
        score: won ? 500 + next.hands[1].length * 25 : draw ? 200 : 0,
        title: won ? 'You got rid of every card. The computer is the durak!' : draw ? 'A draw: both hands emptied at once' : 'You are left holding cards: you are the durak',
        details: [
          { label: 'Cards the computer holds', value: String(next.hands[1].length) },
          { label: 'Your cards left', value: String(next.hands[0].length) },
          { label: 'Attacks you beat off', value: String(stats.current.beaten) },
        ],
      });
    },
    [s, shell],
  );

  const actor = toAct(s);
  const aiTurn = s.winner < 0 && actor === 1;
  useComputerTurn(aiTurn && !shell.paused, () => chooseMove(s, shell.difficulty, Math.random), (m) => run(m, 1), `${s.table.map((p) => p.attack.id + (p.defense?.id ?? '')).join()}-${s.taking}-${s.attacker}-${s.stock.length}`, 750);

  const myTurn = s.winner < 0 && actor === 0 && !shell.paused;
  const attacking = myTurn && s.attacker === 0;
  const defending = myTurn && s.attacker === 1 && !s.taking;
  const legalAttack = new Set(attacking ? attackOptions(s).map((c) => c.id) : []);
  const open = s.table.map((p, i) => (p.defense ? -1 : i)).filter((i) => i >= 0);
  const canDefendWith = (c: Card) => open.some((i) => canBeat(s.table[i].attack, c, s.trump));

  const onCard = (c: Card) => {
    if (attacking) {
      if (legalAttack.has(c.id)) run({ kind: 'attack', id: c.id }, 0);
      return;
    }
    if (!defending || !canDefendWith(c)) return;
    const targets = open.filter((i) => canBeat(s.table[i].attack, c, s.trump));
    if (targets.length === 1) run({ kind: 'defend', pair: targets[0], id: c.id }, 0);
    else {
      setPicked(c.id === picked ? null : c.id);
      shell.play('click');
    }
  };

  const onPair = (i: number) => {
    if (!defending || !picked || s.table[i].defense) return;
    run({ kind: 'defend', pair: i, id: picked }, 0);
  };

  const pickedCard = s.hands[0].find((c) => c.id === picked);
  const status =
    s.winner >= 0
      ? 'Game over. Press Restart to play again.'
      : aiTurn
        ? s.attacker === 1
          ? 'The computer is attacking…'
          : 'The computer is defending…'
        : s.taking
          ? 'The computer is taking. Add more cards of the same ranks, or press Done.'
          : attacking
            ? s.table.length
              ? 'Add a card of a rank on the table, or press Done when you have finished.'
              : 'Your attack: play any card.'
            : pickedCard
              ? 'Now tap the card on the table you want to beat.'
              : 'Defend: beat each card with a higher card of its suit or a trump, or take them all.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Trump', value: `${SUIT_SYMBOL[s.trump]} ${s.trump}` },
          { label: 'Stock', value: s.stock.length },
          { label: 'You', value: s.attacker === 0 ? 'attack' : 'defend' },
        ]}
      />
      <StatusBar>{note ? `${note} ${status}` : status}</StatusBar>
      <Felt>
        <div className="durak-top">
          <Seats names={['Computer']} counts={[s.hands[1].length]} turn={aiTurn ? 0 : null} info={() => (s.attacker === 1 ? 'attacking' : 'defending')} />
          <div className="durak-stock" aria-label={`Stock: ${s.stock.length} cards, trump ${s.trump}`}>
            {s.stock.length > 0 ? (
              <>
                <span className="durak-trump">
                  <PlayingCard card={{ ...s.trumpCard, faceUp: true }} width={Math.min(width, 48)} />
                </span>
                {s.stock.length > 1 && (
                  <span className="durak-back">
                    <PlayingCard card={{ ...s.trumpCard, faceUp: false }} width={Math.min(width, 48)} />
                  </span>
                )}
                <b>{s.stock.length}</b>
              </>
            ) : (
              <span className="muted-on-felt">Stock empty · trump {SUIT_SYMBOL[s.trump]}</span>
            )}
          </div>
        </div>
        <div className="durak-table" aria-label="Cards on the table">
          {s.table.length === 0 && <span className="muted-on-felt">{s.attacker === 0 ? 'Lead any card to attack' : 'Waiting for the attack'}</span>}
          {s.table.map((p, i) => (
            <button
              key={p.attack.id}
              type="button"
              className={`durak-pair ${!p.defense && defending && pickedCard && canBeat(p.attack, pickedCard, s.trump) ? 'target' : ''}`}
              onClick={() => onPair(i)}
              disabled={!defending || !!p.defense || !pickedCard}
              aria-label={`Attack card ${p.attack.rank} of ${p.attack.suit}${p.defense ? `, beaten by ${p.defense.rank} of ${p.defense.suit}` : ', not beaten yet'}`}
            >
              <PlayingCard card={{ ...p.attack, faceUp: true }} width={Math.min(width, 56)} />
              {p.defense && (
                <span className="durak-def">
                  <PlayingCard card={{ ...p.defense, faceUp: true }} width={Math.min(width, 56)} />
                </span>
              )}
            </button>
          ))}
        </div>
        <Hand
          cards={s.hands[0]}
          width={width}
          selected={(c) => c.id === picked}
          playable={(c) => (attacking ? legalAttack.has(c.id) : defending ? canDefendWith(c) : false)}
          onPick={onCard}
          label="Your hand"
        />
      </Felt>
      <div className="card-row">
        {defending && (
          <button type="button" className="btn" onClick={() => run({ kind: 'take' }, 0)}>
            Take the cards
          </button>
        )}
        {attacking && s.table.length > 0 && (
          <button type="button" className="btn btn-primary" onClick={() => run({ kind: 'end' }, 0)}>
            {s.taking ? 'Done, they take' : 'Done, beaten off'}
          </button>
        )}
      </div>
    </BoardLayout>
  );
}
