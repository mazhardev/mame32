import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress, incrementProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { FaceArt } from './FaceArt';
import { BOARD, QUESTIONS, SHORT, chooseMove, makeBoard, narrow, splitOf } from './engine';
import type { Face } from './engine';
import './facefinder.css';

const all = () => Array.from({ length: BOARD }, (_, i) => i);

interface Round {
  faces: Face[];
  /** The computer's secret, which you are hunting. */
  target: number;
  /** Your secret, which the computer is hunting. */
  mine: number;
}

function newRound(): Round {
  const faces = makeBoard(Math.random);
  const target = Math.floor(Math.random() * BOARD);
  let mine = Math.floor(Math.random() * BOARD);
  if (mine === target) mine = (mine + 1 + Math.floor(Math.random() * (BOARD - 1))) % BOARD;
  return { faces, target, mine };
}

export default function FaceFinderGame() {
  const shell = useGameShell();
  const [r, setR] = useState<Round>(newRound);
  /** Faces still up on your board. */
  const [up, setUp] = useState<number[]>(all);
  const [aiLeft, setAiLeft] = useState<number[]>(all);
  const [asked, setAsked] = useState<Set<string>>(new Set());
  const [aiAsked, setAiAsked] = useState<Set<string>>(new Set());
  const [turn, setTurn] = useState<'you' | 'ai'>('you');
  const [sel, setSel] = useState<number | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const started = useRef(false);
  const questions = useRef(0);

  const restart = useCallback(() => {
    setR(newRound());
    setUp(all());
    setAiLeft(all());
    setAsked(new Set());
    setAiAsked(new Set());
    setTurn('you');
    setSel(null);
    setLog([]);
    setOver(false);
    started.current = false;
    questions.current = 0;
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const begin = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
  };
  const say = (line: string) => setLog((l) => [line, ...l].slice(0, 6));

  const finish = useCallback(
    (won: boolean, line: string) => {
      setOver(true);
      setLog((l) => [line, ...l].slice(0, 6));
      void incrementProgress('face-finder.regular', 1);
      shell.play(won ? 'levelComplete' : 'gameOver');
      if (won) {
        void reportProgress('face-finder.win', 1);
        if (questions.current <= 4) void reportProgress('face-finder.sharp', 1);
        if (shell.difficulty === 'hard') void reportProgress('face-finder.hard', 1);
      }
      shell.endRound({
        won,
        lost: !won,
        score: won ? Math.max(100, 300 - questions.current * 20) : 0,
        title: won ? `You found ${r.faces[r.target].name}!` : `The computer found ${r.faces[r.mine].name} first`,
        details: [
          { label: 'Questions you asked', value: String(questions.current) },
          { label: 'Their secret face', value: r.faces[r.target].name },
        ],
      });
    },
    [r, shell],
  );

  const ask = (qid: string) => {
    if (turn !== 'you' || over || shell.paused) return;
    begin();
    const q = QUESTIONS.find((x) => x.id === qid);
    if (!q) return;
    const yes = q.test(r.faces[r.target]);
    const next = narrow(r.faces, up, q, yes);
    questions.current++;
    setAsked(new Set(asked).add(qid));
    setUp(next);
    setSel(null);
    shell.play(yes ? 'success' : 'blip');
    say(`You asked: ${SHORT[qid]}? ${yes ? 'Yes' : 'No'}. ${next.length} ${next.length === 1 ? 'face' : 'faces'} left.`);
    setTurn('ai');
  };

  const guess = (id: number) => {
    if (turn !== 'you' || over || shell.paused) return;
    begin();
    const name = r.faces[id].name;
    if (id === r.target) {
      if (up.length >= 5) void reportProgress('face-finder.lucky', 1);
      finish(true, `You guessed ${name}. Correct!`);
      return;
    }
    shell.play('failure');
    setUp(up.filter((x) => x !== id));
    setSel(null);
    say(`You guessed ${name}. Wrong!`);
    setTurn('ai');
  };

  const toggleFlip = (id: number) => {
    setUp(up.includes(id) ? up.filter((x) => x !== id) : [...up, id].sort((a, b) => a - b));
    setSel(null);
    shell.play('tick');
  };

  // The computer's turn runs after a short pause so you can read your answer.
  const aiActive = turn === 'ai' && !over && !shell.paused;
  useComputerTurn(
    aiActive,
    () => chooseMove(r.faces, aiLeft, aiAsked, shell.difficulty, Math.random),
    (move) => {
      if (move.kind === 'guess') {
        const name = r.faces[move.id].name;
        if (move.id === r.mine) {
          finish(false, `The computer guessed ${name}. That is your person!`);
          return;
        }
        setAiLeft(aiLeft.filter((x) => x !== move.id));
        say(`The computer guessed ${name}. Wrong!`);
      } else {
        const yes = move.question.test(r.faces[r.mine]);
        const next = narrow(r.faces, aiLeft, move.question, yes);
        setAiLeft(next);
        setAiAsked(new Set(aiAsked).add(move.question.id));
        say(`The computer asked: ${SHORT[move.question.id]}? You: ${yes ? 'Yes' : 'No'}. It has ${next.length} left.`);
      }
      shell.play('click');
      setTurn('you');
    },
    `${turn}-${aiLeft.length}-${up.length}`,
    1100,
  );

  const easy = shell.difficulty === 'easy';
  const open = useMemo(() => QUESTIONS.filter((q) => !asked.has(q.id)), [asked]);
  const status = over
    ? 'Game over. Press Restart for new faces.'
    : turn === 'ai'
      ? 'The computer is thinking of a question…'
      : sel !== null
        ? `${r.faces[sel].name} selected. Guess them, or flip their card.`
        : 'Your turn: ask a question below, or tap a face to guess it.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Your board', value: `${up.length} up` },
          { label: 'Computer has', value: `${aiLeft.length} left` },
          { label: 'Questions', value: questions.current },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <div className="ff-top">
        <div className="ff-mine">
          <FaceArt face={r.faces[r.mine]} title={`Your secret person: ${r.faces[r.mine].name}`} />
          <span>
            Your person
            <br />
            <strong>{r.faces[r.mine].name}</strong>
          </span>
        </div>
        <ol className="ff-log" aria-live="polite">
          {log.length ? log.slice(0, 3).map((l, i) => <li key={`${log.length}-${i}`}>{l}</li>) : <li>Find the computer’s secret person before it finds yours.</li>}
        </ol>
      </div>
      <div className="ff-board" role="group" aria-label="Faces">
        {r.faces.map((f) => {
          const isUp = up.includes(f.id);
          const reveal = over && f.id === r.target;
          return (
            <button
              key={f.id}
              type="button"
              className={`ff-card${isUp ? '' : ' down'}${sel === f.id ? ' sel' : ''}${reveal ? ' reveal' : ''}`}
              aria-pressed={sel === f.id}
              aria-label={`${f.name}${isUp ? '' : ', flipped down'}`}
              disabled={over}
              onClick={() => setSel(sel === f.id ? null : f.id)}
            >
              <FaceArt face={f} />
              <span className="ff-name">{f.name}</span>
            </button>
          );
        })}
      </div>
      {sel !== null && !over && (
        <div className="ff-actions">
          <button type="button" className="btn btn-primary" disabled={turn !== 'you' || shell.paused} onClick={() => guess(sel)}>
            Guess {r.faces[sel].name}
          </button>
          <button type="button" className="btn" onClick={() => toggleFlip(sel)}>
            {up.includes(sel) ? 'Flip down' : 'Flip up'}
          </button>
        </div>
      )}
      <div className="ff-questions" role="group" aria-label="Questions">
        {open.map((q) => {
          const yes = splitOf(r.faces, up, q);
          return (
            <button key={q.id} type="button" className="ff-q" disabled={turn !== 'you' || over || shell.paused} onClick={() => ask(q.id)} aria-label={q.text}>
              {SHORT[q.id]}
              {easy && <small> {yes}/{up.length - yes}</small>}
            </button>
          );
        })}
      </div>
    </BoardLayout>
  );
}
