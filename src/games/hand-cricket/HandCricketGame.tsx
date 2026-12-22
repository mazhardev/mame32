import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar } from '../_shared/board/BoardUI';
import { BALLS, Reader, WICKETS, cpuBat, cpuBowl, current, newMatch, playBall, tossWinner } from './engine';
import type { Match } from './engine';
import './hand-cricket.css';

const HANDS = ['', '☝️', '✌️', '🤟', '🖖', '🖐️', '👍'];
type Phase = 'call' | 'toss' | 'choose' | 'play' | 'over';

export default function HandCricketGame() {
  const shell = useGameShell();
  const [phase, setPhase] = useState<Phase>('call');
  const [callOdd, setCallOdd] = useState(true);
  const [match, setMatch] = useState<Match>(() => newMatch(0));
  const [shown, setShown] = useState<[number, number] | null>(null);
  const [line, setLine] = useState('Call odd or even for the toss.');
  const [busy, setBusy] = useState(false);
  const reader = useRef(new Reader());
  const started = useRef(false);
  const timer = useRef<number | undefined>();

  const restart = useCallback(() => {
    window.clearTimeout(timer.current);
    setPhase('call');
    setMatch(newMatch(0));
    setShown(null);
    setLine('Call odd or even for the toss.');
    setBusy(false);
    reader.current = new Reader();
    started.current = false;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const begin = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
  };

  const toss = (n: number) => {
    begin();
    const cpu = 1 + Math.floor(Math.random() * 6);
    setShown([n, cpu]);
    const won = tossWinner(callOdd, n, cpu);
    const sum = n + cpu;
    shell.play('click');
    if (won) {
      setLine(`${n} + ${cpu} = ${sum}, ${sum % 2 ? 'odd' : 'even'}. You won the toss! Bat or bowl?`);
      setPhase('choose');
    } else {
      const first: 0 | 1 = Math.random() < 0.6 ? 1 : 0;
      setLine(`${n} + ${cpu} = ${sum}, ${sum % 2 ? 'odd' : 'even'}. The computer won the toss and chose to ${first === 1 ? 'bat' : 'bowl'}.`);
      setMatch(newMatch(first));
      setPhase('play');
    }
  };

  const choose = (bat: boolean) => {
    setMatch(newMatch(bat ? 0 : 1));
    setLine(bat ? 'You bat first. Pick a number for each ball.' : 'You bowl first. Try to show the same number as the batter.');
    setShown(null);
    setPhase('play');
  };

  const finish = (m: Match) => {
    setPhase('over');
    const mine = m.innings.find((i) => i.batter === 0)!;
    const theirs = m.innings.find((i) => i.batter === 1)!;
    const won = m.winner === 0;
    shell.play(won ? 'levelComplete' : m.winner === 2 ? 'success' : 'gameOver');
    void reportProgress('hand-cricket.fifty', mine.runs);
    void reportProgress('hand-cricket.sixes', mine.sixes);
    void reportProgress('hand-cricket.wickets', theirs.wickets);
    if (won) {
      void reportProgress('hand-cricket.win', 1);
      if (shell.difficulty === 'hard') void reportProgress('hand-cricket.hard', 1);
    }
    const margin = won
      ? mine === m.innings[1]
        ? `by ${WICKETS - mine.wickets} wicket${WICKETS - mine.wickets === 1 ? '' : 's'}`
        : `by ${mine.runs - theirs.runs} run${mine.runs - theirs.runs === 1 ? '' : 's'}`
      : '';
    shell.endRound({
      won,
      lost: m.winner === 1,
      draw: m.winner === 2,
      score: mine.runs * 5 + theirs.wickets * 20 + (won ? 300 : 0),
      title: won ? `You won ${margin}! 🏏` : m.winner === 2 ? 'A tie! Scores level.' : 'The computer won the match',
      details: [
        { label: 'You', value: `${mine.runs}/${mine.wickets} (${mine.balls} balls)` },
        { label: 'Computer', value: `${theirs.runs}/${theirs.wickets} (${theirs.balls} balls)` },
        { label: 'Your sixes', value: String(mine.sixes) },
      ],
    });
  };

  const ball = (n: number) => {
    if (phase !== 'play' || busy || shell.paused) return;
    begin();
    const inn = current(match);
    const youBat = inn.batter === 0;
    const needed = match.target !== null ? match.target - inn.runs : null;
    const cpu = youBat ? cpuBowl(reader.current, shell.difficulty, Math.random) : cpuBat(reader.current, shell.difficulty, Math.random, needed);
    reader.current.see(n);
    const r = playBall(match, youBat ? n : cpu, youBat ? cpu : n);
    setShown([n, cpu]);
    setBusy(true);
    if (r.out) {
      setLine(youBat ? `Same number! You are out. ${inn.wickets + 1 < WICKETS ? 'Next batter in.' : ''}` : `Same number! Wicket! The computer is out.`);
      shell.play(youBat ? 'failure' : 'success');
    } else {
      setLine(youBat ? (r.runs === 6 ? 'SIX! What a shot!' : r.runs === 4 ? 'FOUR runs!' : `You scored ${r.runs}.`) : `The computer scored ${r.runs}.`);
      shell.play(youBat ? (r.runs >= 4 ? 'coin' : 'click') : r.runs >= 4 ? 'blip' : 'tick');
    }
    setMatch(r.match);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      if (r.match.over) finish(r.match);
      else if (r.inningsEnded) {
        setLine(`Innings over. ${r.match.innings[1].batter === 0 ? 'You need' : 'The computer needs'} ${r.match.target} to win from ${BALLS} balls.`);
        setShown(null);
      }
    }, 900);
  };

  const inn = current(match);
  const youBat = inn.batter === 0;
  const first = match.innings[0];
  const ballsLeft = BALLS - inn.balls;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: youBat ? 'You (batting)' : 'Computer (batting)', value: `${inn.runs}/${inn.wickets}` },
          { label: 'Balls left', value: ballsLeft },
          { label: match.target ? 'Target' : 'Overs', value: match.target ?? `${Math.floor(inn.balls / 6)}.${inn.balls % 6}` },
        ]}
      />
      <StatusBar>{line}</StatusBar>
      <div className="hc-arena" aria-live="polite">
        <div className="hc-hand">
          <span className="hc-who">You</span>
          <span className="hc-show" aria-label={shown ? `You showed ${shown[0]}` : 'Waiting'}>
            {shown ? HANDS[shown[0]] : '✊'}
          </span>
          <b>{shown ? shown[0] : ''}</b>
        </div>
        <span className="hc-vs">vs</span>
        <div className="hc-hand">
          <span className="hc-who">Computer</span>
          <span className="hc-show" aria-label={shown ? `Computer showed ${shown[1]}` : 'Waiting'}>
            {shown ? HANDS[shown[1]] : '✊'}
          </span>
          <b>{shown ? shown[1] : ''}</b>
        </div>
      </div>
      {phase === 'call' && (
        <div className="card-row">
          <button type="button" className="btn btn-primary" onClick={() => { setCallOdd(true); setPhase('toss'); setLine('You called odd. Now show a number.'); }}>
            Odd
          </button>
          <button type="button" className="btn btn-primary" onClick={() => { setCallOdd(false); setPhase('toss'); setLine('You called even. Now show a number.'); }}>
            Even
          </button>
        </div>
      )}
      {phase === 'choose' && (
        <div className="card-row">
          <button type="button" className="btn btn-primary" onClick={() => choose(true)}>
            Bat first
          </button>
          <button type="button" className="btn" onClick={() => choose(false)}>
            Bowl first
          </button>
        </div>
      )}
      {(phase === 'toss' || phase === 'play') && (
        <div className="hc-pad" role="group" aria-label="Show a number">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <button key={n} type="button" className="hc-num" disabled={busy || shell.paused} onClick={() => (phase === 'toss' ? toss(n) : ball(n))} aria-label={`Show ${n}`}>
              <span aria-hidden="true">{HANDS[n]}</span>
              <b>{n}</b>
            </button>
          ))}
        </div>
      )}
      {match.innings.length > 1 && (
        <p className="dice-note">
          First innings: {first.batter === 0 ? 'You' : 'Computer'} {first.runs}/{first.wickets}
        </p>
      )}
    </BoardLayout>
  );
}
