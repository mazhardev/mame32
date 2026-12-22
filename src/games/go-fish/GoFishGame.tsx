import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { RANK_LABEL } from '../_shared/cards/deck';
import { Felt, Hand, useCardWidth } from '../_shared/cards/table';
import { Seats } from '../_shared/cards/Seats';
import { ask, chooseAsk, deal, isOver, ranksIn, winners } from './engine';
import type { GFState } from './engine';

const NAMES = ['You', 'Ola', 'Tariq', 'Mei'];
const RANK_WORD: Record<number, string> = { 1: 'Aces', 11: 'Jacks', 12: 'Queens', 13: 'Kings' };
const rankWord = (r: number) => RANK_WORD[r] ?? `${r}s`;

export default function GoFishGame() {
  const shell = useGameShell();
  const width = useCardWidth(9, 70, 40);
  const [s, setS] = useState<GFState>(() => deal(4, Math.random));
  const [rank, setRank] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const streak = useRef(0);

  const restart = useCallback(() => {
    setS(deal(4, Math.random));
    setRank(null);
    setLog([]);
    setOver(false);
    started.current = false;
    streak.current = 0;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const doAsk = useCallback(
    (asker: number, target: number, r: number) => {
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const res = ask(s, asker, target, r);
      const who = NAMES[asker];
      const lines: string[] = [];
      lines.push(`${who} asked ${target === 0 ? 'you' : NAMES[target]} for ${rankWord(r)}.`);
      if (res.got) lines.push(`${target === 0 ? 'You' : NAMES[target]} handed over ${res.got}.`);
      else lines.push(res.drew ? (asker === 0 ? `Go fish! You drew ${RANK_LABEL[res.drew.rank]}.` : `Go fish! ${who} drew a card.`) : 'Go fish, but the pond is empty.');
      if (res.lucky) lines.push(`${who} drew the card ${asker === 0 ? 'you' : 'they'} wanted!`);
      for (const b of res.books) lines.push(`${who} made a book of ${rankWord(b)}!`);
      setLog((l) => [...lines.reverse(), ...l].slice(0, 6));
      setS(res.state);
      setRank(null);
      shell.play(res.books.length ? 'success' : res.got ? 'coin' : 'card');
      if (asker === 0) {
        streak.current = res.again ? streak.current + 1 : 0;
        void reportProgress('go-fish.streak', streak.current);
        if (res.books.length) void reportProgress('go-fish.books', res.state.books[0].length);
      }
      if (!isOver(res.state)) return;
      setOver(true);
      const best = winners(res.state);
      const mine = res.state.books[0].length;
      const won = best.includes(0) && best.length === 1;
      const tied = best.includes(0) && best.length > 1;
      shell.play(won ? 'levelComplete' : tied ? 'success' : 'gameOver');
      if (won) {
        void reportProgress('go-fish.win', 1);
        if (mine >= 7) void reportProgress('go-fish.seven', 1);
        if (shell.difficulty === 'hard') void reportProgress('go-fish.hard', 1);
      }
      shell.endRound({
        won,
        lost: !won && !tied,
        draw: tied,
        score: mine * 50 + (won ? 300 : 0),
        title: won ? `You win with ${mine} books!` : tied ? `A tie on ${mine} books` : `${best.map((p) => NAMES[p]).join(' and ')} ${best.length > 1 ? 'win' : 'wins'}`,
        details: NAMES.map((n, p) => ({ label: n, value: `${res.state.books[p].length} books` })),
      });
    },
    [s, shell],
  );

  const aiTurn = !over && s.turn !== 0;
  useComputerTurn(
    aiTurn && !shell.paused,
    () => chooseAsk(s, s.turn, shell.difficulty, Math.random),
    (q) => doAsk(s.turn, q.target, q.rank),
    `${s.turn}-${s.pond.length}-${s.hands.map((h) => h.length).join()}`,
    1000,
  );

  const myTurn = !over && s.turn === 0 && !shell.paused;
  const myRanks = ranksIn(s.hands[0]);
  const status = over
    ? 'Game over. Press Restart to play again.'
    : myTurn
      ? rank
        ? `Who do you ask for ${rankWord(rank)}? Tap a player.`
        : 'Tap a card in your hand to choose a rank to ask for.'
      : `${NAMES[s.turn]} is asking…`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Your books', value: s.books[0].length },
          { label: 'Pond', value: s.pond.length },
          { label: 'Books left', value: 13 - s.books.reduce((n, b) => n + b.length, 0) },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <Felt>
        <Seats
          names={NAMES.slice(1)}
          counts={s.hands.slice(1).map((h) => h.length)}
          turn={s.turn > 0 ? s.turn - 1 : null}
          info={(i) => `${s.books[i + 1].length} book${s.books[i + 1].length === 1 ? '' : 's'}${s.books[i + 1].length ? `: ${s.books[i + 1].map((r) => RANK_LABEL[r]).join(' ')}` : ''}`}
          onPick={(i) => myTurn && rank && doAsk(0, i + 1, rank)}
          pickable={(i) => myTurn && !!rank && s.hands[i + 1].length > 0}
        />
        <div className="muted-on-felt">
          Your books: {s.books[0].length ? s.books[0].map((r) => RANK_LABEL[r]).join(' ') : 'none yet'}
        </div>
        <Hand
          cards={s.hands[0]}
          width={width}
          selected={(c) => c.rank === rank}
          playable={() => myTurn}
          onPick={(c) => {
            if (!myTurn) return;
            setRank(c.rank === rank ? null : c.rank);
            shell.play('click');
          }}
          label="Your hand"
        />
        {myTurn && myRanks.length > 0 && rank && (
          <div className="card-row">
            {[1, 2, 3].filter((p) => s.hands[p].length).map((p) => (
              <button key={p} type="button" className="btn btn-primary" onClick={() => doAsk(0, p, rank)}>
                Ask {NAMES[p]}
              </button>
            ))}
          </div>
        )}
      </Felt>
      <ul className="dice-note" style={{ listStyle: 'none', padding: 0, margin: 0 }} aria-label="What happened">
        {log.map((l, i) => (
          <li key={`${i}-${l}`}>{l}</li>
        ))}
      </ul>
    </BoardLayout>
  );
}
