import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { RANK_LABEL } from '../_shared/cards/deck';
import { PlayingCard } from '../_shared/cards/PlayingCard';
import { Felt, Hand, useCardWidth } from '../_shared/cards/table';
import { Seats } from '../_shared/cards/Seats';
import { challenge, choosePlay, deal, play, settle, shouldCall } from './engine';
import type { CheatState, Claim } from './engine';

const NAMES = ['You', 'Lena', 'Omar', 'Yuki'];
const RANK_WORD: Record<number, string> = { 1: 'Aces', 11: 'Jacks', 12: 'Queens', 13: 'Kings' };
const rankWord = (r: number, n = 2) => (n === 1 ? ({ 1: 'Ace', 11: 'Jack', 12: 'Queen', 13: 'King' } as Record<number, string>)[r] ?? String(r) : RANK_WORD[r] ?? `${r}s`);

type Phase = 'play' | 'doubt' | 'ai-doubt' | 'reveal' | 'over';

interface Reveal {
  claim: Claim;
  caller: number;
  lie: boolean;
  loser: number;
}

export default function CheatGame() {
  const shell = useGameShell();
  const width = useCardWidth(10, 66, 34);
  const [s, setS] = useState<CheatState>(() => deal(4, Math.random));
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('play');
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const started = useRef(false);
  const stats = useRef({ caught: 0, lies: 0, pickups: 0 });

  const restart = useCallback(() => {
    setS(deal(4, Math.random));
    setPicked([]);
    setPhase('play');
    setReveal(null);
    setNote(null);
    started.current = false;
    stats.current = { caught: 0, lies: 0, pickups: 0 };
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const finish = useCallback(
    (st: CheatState) => {
      setPhase('over');
      const won = st.winner === 0;
      shell.play(won ? 'levelComplete' : 'gameOver');
      if (won) {
        void reportProgress('cheat-cards.win', 1);
        if (stats.current.pickups === 0) void reportProgress('cheat-cards.clean', 1);
        if (shell.difficulty === 'hard') void reportProgress('cheat-cards.hard', 1);
      }
      shell.endRound({
        won,
        lost: !won,
        score: won ? 600 + st.hands.reduce((n, h) => n + h.length, 0) * 5 : Math.max(0, 52 - st.hands[0].length) * 5,
        title: won ? 'Your hand is empty. You win! 🃏' : `${NAMES[st.winner]} got rid of every card`,
        details: [
          { label: 'Cards left in your hand', value: String(st.hands[0].length) },
          { label: 'Bluffs you caught', value: String(stats.current.caught) },
          { label: 'Times you took the pile', value: String(stats.current.pickups) },
        ],
      });
    },
    [shell],
  );

  /** After a play nobody doubted: check for a winner, else carry on. */
  const accept = useCallback(
    (st: CheatState) => {
      const done = settle(st);
      setS(done);
      if (done.winner >= 0) finish(done);
      else setPhase('play');
    },
    [finish],
  );

  const doCall = useCallback(
    (st: CheatState, caller: number) => {
      const claim = st.last!;
      const r = challenge(st, caller);
      setReveal({ claim, caller, lie: r.lie, loser: r.loser });
      // An honest last play still wins when it emptied the hand.
      setS(r.lie ? r.state : settle({ ...r.state, last: claim }));
      setPhase('reveal');
      shell.play(r.loser === 0 ? 'failure' : 'success');
      if (r.loser === 0) stats.current.pickups++;
      if (caller === 0 && r.lie) {
        stats.current.caught++;
        void reportProgress('cheat-cards.caught', stats.current.caught);
      }
    },
    [shell],
  );

  const afterPlay = useCallback(
    (st: CheatState) => {
      setS(st);
      setPicked([]);
      shell.play('card');
      const c = st.last!;
      setNote(`${NAMES[c.player]} ${c.player === 0 ? 'put' : 'puts'} down ${c.cards.length} ${rankWord(c.rank, c.cards.length)}.`);
      setPhase(c.player === 0 ? 'ai-doubt' : 'doubt');
    },
    [shell],
  );

  const humanPlay = () => {
    if (phase !== 'play' || s.turn !== 0 || !picked.length || shell.paused) return;
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    const next = play(s, 0, picked);
    const lie = next.last ? next.last.cards.some((c) => c.rank !== next.last!.rank) : false;
    if (lie) {
      stats.current.lies++;
      void reportProgress('cheat-cards.bluffs', stats.current.lies);
    }
    afterPlay(next);
  };

  // Computer turns.
  useComputerTurn(
    phase === 'play' && s.turn !== 0 && s.winner < 0 && !shell.paused,
    () => choosePlay(s.hands[s.turn], s.rank, shell.difficulty, Math.random),
    (ids) => afterPlay(play(s, s.turn, ids)),
    `${s.turn}-${s.rank}-${s.pile.length}`,
    900,
  );

  // The computers decide whether to doubt (after you pass, or after your own play).
  useComputerTurn(
    phase === 'ai-doubt' && !shell.paused,
    () => {
      const claimant = s.last!.player;
      for (let k = 1; k < 4; k++) {
        const p = (claimant + k) % 4;
        if (p !== 0 && shouldCall(s, p, shell.difficulty, Math.random)) return p;
      }
      return -1;
    },
    (caller) => (caller > 0 ? doCall(s, caller) : accept(s)),
    `${s.pile.length}-${s.last?.player}`,
    700,
  );

  // Show the uncovered cards for a moment, then play on.
  useEffect(() => {
    if (phase !== 'reveal' || shell.paused) return;
    const id = window.setTimeout(() => {
      setReveal(null);
      if (s.winner >= 0) finish(s);
      else setPhase('play');
    }, 2600);
    return () => window.clearTimeout(id);
  }, [finish, phase, s, shell.paused]);

  const toggle = (id: string) => {
    if (phase !== 'play' || s.turn !== 0 || shell.paused) return;
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length < 4 ? [...p, id] : p));
    shell.play('click');
  };

  const status =
    phase === 'over'
      ? 'Game over. Press Restart to play again.'
      : phase === 'reveal' && reveal
        ? `${NAMES[reveal.caller]} called Cheat! It was ${reveal.lie ? 'a lie' : 'the truth'}, so ${reveal.loser === 0 ? 'you take' : `${NAMES[reveal.loser]} takes`} the pile.`
        : phase === 'doubt'
          ? `${note} Do you believe it?`
          : phase === 'ai-doubt'
            ? `${note ?? ''} Anyone doubting?`
            : s.turn === 0
              ? `Your turn: put down 1 to 4 cards as ${rankWord(s.rank)}. You may bluff.`
              : `${NAMES[s.turn]} is choosing cards…`;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Your cards', value: s.hands[0].length },
          { label: 'Pile', value: s.pile.length },
          { label: 'Next rank', value: RANK_LABEL[s.rank] },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <Felt>
        <Seats names={NAMES.slice(1)} counts={s.hands.slice(1).map((h) => h.length)} turn={phase === 'play' && s.turn > 0 ? s.turn - 1 : null} />
        <div className="card-row" aria-label="The pile">
          {reveal ? (
            reveal.claim.cards.map((c) => <PlayingCard key={c.id} card={{ ...c, faceUp: true }} width={Math.min(width, 56)} />)
          ) : s.pile.length ? (
            <span className="chip-count">
              Pile: {s.pile.length} card{s.pile.length === 1 ? '' : 's'}
              {s.last ? ` · last: ${s.last.cards.length} × ${RANK_LABEL[s.last.rank]}` : ''}
            </span>
          ) : (
            <span className="muted-on-felt">The pile is empty</span>
          )}
        </div>
        <Hand cards={s.hands[0]} width={width} selected={(c) => picked.includes(c.id)} playable={() => phase === 'play' && s.turn === 0} onPick={(c) => toggle(c.id)} label="Your hand" />
      </Felt>
      {phase === 'play' && s.turn === 0 && (
        <button type="button" className="btn btn-primary" disabled={!picked.length || shell.paused} onClick={humanPlay}>
          {picked.length ? `Play ${picked.length} as ${rankWord(s.rank, picked.length)}` : `Pick cards to play as ${rankWord(s.rank)}`}
        </button>
      )}
      {phase === 'doubt' && (
        <div className="card-row">
          <button type="button" className="btn btn-primary" disabled={shell.paused} onClick={() => doCall(s, 0)}>
            Cheat!
          </button>
          <button type="button" className="btn" disabled={shell.paused} onClick={() => setPhase('ai-doubt')}>
            I believe it
          </button>
        </div>
      )}
    </BoardLayout>
  );
}
