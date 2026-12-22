import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { SUITS, SUIT_SYMBOL } from '../_shared/cards/deck';
import type { Card, Suit } from '../_shared/cards/deck';
import { Felt, Hand, useCardWidth } from '../_shared/cards/table';
import { TrickTable } from '../_shared/cards/TrickTable';
import type { Play } from '../_shared/cards/tricks';
import { TARGET, chooseCard, chooseTrump, handOver, legal, nameTrump, newHand, playCard, scoreHand, teamOf, teamTricks, turnOf } from './engine';
import type { CPState } from './engine';

const NAMES = ['You', 'West', 'North (partner)', 'East'];
type Phase = 'trump' | 'play' | 'trick' | 'handEnd' | 'over';

export default function CourtPieceGame() {
  const shell = useGameShell();
  const width = useCardWidth(9, 70, 40);
  const [handNo, setHandNo] = useState(0);
  const [s, setS] = useState<CPState>(() => newHand(0));
  const [phase, setPhase] = useState<Phase>('trump');
  const [shown, setShown] = useState<Play[]>([]);
  const [points, setPoints] = useState<[number, number]>([0, 0]);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);
  const generation = useRef(0);
  const courts = useRef(0);

  const beginHand = useCallback((n: number) => {
    // The caller moves round the table each hand.
    setS(newHand(n % 4));
    setPhase('trump');
    setShown([]);
    setNote(null);
  }, []);

  const restart = useCallback(() => {
    setHandNo(0);
    setPoints([0, 0]);
    started.current = false;
    generation.current++;
    courts.current = 0;
    beginHand(0);
  }, [beginHand]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const begin = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
  };

  const pickTrump = useCallback(
    (suit: Suit) => {
      begin();
      setS(nameTrump(s, suit));
      setPhase('play');
      setNote(`${NAMES[s.caller]} named ${SUIT_SYMBOL[suit]} ${suit} as trumps.`);
      shell.play('select');
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, shell],
  );

  const endHand = (st: CPState) => {
    const r = scoreHand(st);
    const next: [number, number] = [...points] as [number, number];
    next[r.team] += r.points;
    setPoints(next);
    const ours = r.team === 0;
    if (ours) {
      void reportProgress('court-piece.hand', 1);
      if (r.court) {
        courts.current++;
        void reportProgress('court-piece.court', 1);
      }
      if (teamOf(st.caller) !== 0) void reportProgress('court-piece.steal', 1);
    }
    const text = `${ours ? 'Your team' : 'West and East'} ${r.court ? 'took every trick: a Court!' : 'won the hand'} (+${r.points}).`;
    shell.play(ours ? 'success' : 'failure');
    if (next[r.team] >= TARGET) {
      setPhase('over');
      const won = r.team === 0;
      shell.play(won ? 'levelComplete' : 'gameOver');
      if (won) {
        void reportProgress('court-piece.win', 1);
        if (shell.difficulty === 'hard') void reportProgress('court-piece.hard', 1);
      }
      setNote(`${text} Game over.`);
      shell.endRound({
        won,
        lost: !won,
        score: next[0] * 100 + (won ? 400 : 0) + courts.current * 200,
        title: won ? 'Your team wins the game!' : 'West and East win the game.',
        details: [
          { label: 'Your team', value: `${next[0]} points` },
          { label: 'Opponents', value: `${next[1]} points` },
          { label: 'Hands played', value: String(handNo + 1) },
        ],
      });
      return;
    }
    setNote(text);
    setPhase('handEnd');
  };

  const play = useCallback(
    (card: Card) => {
      begin();
      const seat = turnOf(s);
      const r = playCard(s, card);
      if (r.state === s) return;
      shell.play(card.suit === s.trump && s.trick.length && s.trick[0].card.suit !== s.trump ? 'hit' : 'card');
      if (r.winner === null) {
        setS(r.state);
        return;
      }
      setShown([...s.trick, { seat, card }]);
      setS(r.state);
      setPhase('trick');
      setNote(`${NAMES[r.winner]} ${r.winner === 0 ? 'win' : 'wins'} the trick.`);
      const gen = generation.current;
      window.setTimeout(() => {
        if (gen !== generation.current) return;
        setShown([]);
        if (handOver(r.state)) endHand(r.state);
        else setPhase('play');
      }, 1000);
    },
    // endHand reads the running totals from this render's closure.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [s, shell],
  );

  useComputerTurn(phase === 'trump' && s.caller !== 0 && !shell.paused, () => chooseTrump(s.hands[s.caller]), pickTrump, `${handNo}-${s.caller}`, 900);
  useComputerTurn(phase === 'play' && turnOf(s) !== 0 && !shell.paused, () => chooseCard(s, shell.difficulty), play, `${s.tricks}-${s.trick.length}-${phase}`, 550);

  const myTurn = phase === 'play' && turnOf(s) === 0;
  const legalIds = myTurn ? new Set(legal(s, 0).map((c) => c.id)) : new Set<string>();
  const us = teamTricks(s, 0);
  const them = teamTricks(s, 1);

  const status =
    phase === 'trump'
      ? s.caller === 0
        ? 'You are the caller. Look at your five cards and name trumps.'
        : `${NAMES[s.caller]} is choosing trumps…`
      : phase === 'play'
        ? `${note ? `${note} ` : ''}${myTurn ? 'Your turn: follow suit if you can.' : `${NAMES[turnOf(s)]} is playing…`}`
        : (note ?? '');

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Points us', value: `${points[0]}/${TARGET}` },
          { label: 'Points them', value: `${points[1]}/${TARGET}` },
          { label: 'Tricks', value: `${us} – ${them}` },
          { label: 'Trumps', value: s.trump ? SUIT_SYMBOL[s.trump] : '?' },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <Felt>
        <TrickTable
          names={NAMES}
          counts={s.hands.map((h, i) => h.length + s.rest[i].length)}
          trick={shown.length ? shown : s.trick}
          width={Math.min(width, 58)}
          turn={phase === 'play' ? turnOf(s) : phase === 'trump' ? s.caller : null}
          info={(seat) => `${seat === s.caller ? 'caller · ' : ''}won ${s.tricksWon[seat]}`}
        />
        <Hand cards={s.hands[0]} width={width} playable={phase === 'trump' ? () => true : (c) => legalIds.has(c.id)} onPick={(c) => myTurn && legalIds.has(c.id) && !shell.paused && play(c)} label="Your hand" />
      </Felt>
      {phase === 'trump' && s.caller === 0 && (
        <div className="card-row" role="group" aria-label="Name trumps">
          {SUITS.map((suit) => (
            <button key={suit} type="button" className="btn" onClick={() => pickTrump(suit)} disabled={shell.paused} aria-label={`Trumps: ${suit}`}>
              <span style={{ color: suit === 'hearts' || suit === 'diamonds' ? '#d63b47' : undefined, fontSize: '1.3rem' }}>{SUIT_SYMBOL[suit]}</span> {suit}
            </button>
          ))}
        </div>
      )}
      {phase === 'handEnd' && (
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            const n = handNo + 1;
            setHandNo(n);
            beginHand(n);
          }}
        >
          Next hand
        </button>
      )}
    </BoardLayout>
  );
}
