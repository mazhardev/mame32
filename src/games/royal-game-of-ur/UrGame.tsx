import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, ModePicker, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import type { PlayMode } from '../_shared/board/BoardUI';
import { OFF, PIECES, applyMove, borneOff, chooseMove, initial, legalMoves, pass, rollDice, square, waiting } from './engine';
import type { Player, UrState } from './engine';
import './ur.css';

type Phase = 'roll' | 'move' | 'over';

/** Squares that exist on the board: the two lanes have a gap at columns 4 and 5. */
const exists = (r: number, c: number) => r === 1 || c <= 3 || c >= 6;
const ROSETTE_SQUARES = new Set(['0,0', '2,0', '1,3', '0,6', '2,6']);

export default function UrGame() {
  const shell = useGameShell();
  const [mode, setMode] = useState<PlayMode>('ai');
  const [s, setS] = useState<UrState>(() => initial(0));
  const [phase, setPhase] = useState<Phase>('roll');
  const [dice, setDice] = useState<number[]>([0, 0, 0, 0]);
  const [roll, setRoll] = useState(0);
  const [rolling, setRolling] = useState(false);
  const [note, setNote] = useState('');
  const [last, setLast] = useState<string | null>(null);
  const started = useRef(false);
  const stats = useRef({ captures: 0, lost: 0 });
  const timer = useRef(0);

  const restart = useCallback(() => {
    window.clearTimeout(timer.current);
    setS(initial(0));
    setPhase('roll');
    setDice([0, 0, 0, 0]);
    setRoll(0);
    setNote('');
    setLast(null);
    started.current = false;
    stats.current = { captures: 0, lost: 0 };
  }, []);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart, mode]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const name = useCallback((p: Player) => (mode === 'ai' ? (p === 0 ? 'You' : 'Computer') : p === 0 ? 'Light' : 'Dark'), [mode]);
  const isAi = (p: Player) => mode === 'ai' && p === 1;

  const finish = useCallback(
    (st: UrState) => {
      setPhase('over');
      const w = st.winner as Player;
      const youWon = mode === 'ai' && w === 0;
      shell.play(mode === 'ai' && w === 1 ? 'gameOver' : 'levelComplete');
      if (youWon) {
        void reportProgress('royal-game-of-ur.win', 1);
        if (stats.current.lost === 0) void reportProgress('royal-game-of-ur.untouched', 1);
        if (borneOff(st, 1) === 0) void reportProgress('royal-game-of-ur.shutout', 1);
        if (shell.difficulty === 'hard') void reportProgress('royal-game-of-ur.hard', 1);
      }
      if (mode === 'ai') void reportProgress('royal-game-of-ur.captures', stats.current.captures);
      shell.endRound({
        won: mode === 'ai' ? youWon : undefined,
        lost: mode === 'ai' ? !youWon : undefined,
        score: mode === 'ai' ? (youWon ? 500 + (PIECES - borneOff(st, 1)) * 60 + stats.current.captures * 25 : borneOff(st, 0) * 40) : undefined,
        title: `${name(w)} ${mode === 'ai' && w === 0 ? 'win' : 'wins'} the race!`,
        details: [
          { label: `${name(0)} borne off`, value: `${borneOff(st, 0)} of ${PIECES}` },
          { label: `${name(1)} borne off`, value: `${borneOff(st, 1)} of ${PIECES}` },
          ...(mode === 'ai' ? [{ label: 'Your captures', value: String(stats.current.captures) }] : []),
        ],
      });
    },
    [mode, name, shell],
  );

  const doRoll = useCallback(() => {
    if (phase !== 'roll' || shell.paused) return;
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    const r = rollDice(Math.random);
    setDice(r.dice);
    setRoll(r.total);
    setRolling(true);
    window.setTimeout(() => setRolling(false), 350);
    shell.play('blip');
    const moves = legalMoves(s, r.total);
    if (!moves.length) {
      setNote(`${name(s.turn)} rolled ${r.total}${r.total ? ' but no piece can move' : ''}. Turn passes.`);
      setPhase('move');
      timer.current = window.setTimeout(() => {
        setS(pass(s));
        setPhase('roll');
      }, 1100);
      return;
    }
    setNote(`${name(s.turn)} rolled ${r.total}.${mode === 'ai' && s.turn === 1 ? '' : ' Choose a piece to move.'}`);
    setPhase('move');
  }, [mode, name, phase, s, shell]);

  const doMove = useCallback(
    (piece: number) => {
      if (phase !== 'move' || shell.paused || !legalMoves(s, roll).includes(piece)) return;
      const mover = s.turn;
      const r = applyMove(s, piece, roll);
      setS(r.state);
      setLast(`${mover}:${r.to}`);
      if (r.captured) {
        shell.play('hit');
        if (mode === 'ai') {
          if (mover === 0) stats.current.captures++;
          else stats.current.lost++;
        }
      } else if (r.off) shell.play('coin');
      else if (r.rosette) shell.play('powerup');
      else shell.play('click');
      const bits = [r.captured ? `${name(mover)} captured a piece!` : '', r.off ? `${name(mover)} bore a piece off.` : '', r.rosette && !r.off ? `Rosette: ${name(mover)} ${mode === 'ai' && mover === 0 ? 'roll' : 'rolls'} again.` : ''];
      setNote(bits.filter(Boolean).join(' '));
      if (r.state.winner !== null) finish(r.state);
      else setPhase('roll');
    },
    [finish, mode, name, phase, roll, s, shell],
  );

  const aiActive = mode === 'ai' && s.turn === 1 && !shell.paused;
  useComputerTurn(aiActive && phase === 'roll', () => true, () => doRoll(), `roll-${s.pos.join('|')}-${s.turn}`, 650);
  useComputerTurn(
    aiActive && phase === 'move' && legalMoves(s, roll).length > 0,
    () => chooseMove(s, roll, shell.difficulty, Math.random),
    (m) => doMove(m),
    `move-${s.pos.join('|')}-${roll}`,
    700,
  );

  const legal = phase === 'move' && !isAi(s.turn) ? legalMoves(s, roll) : [];
  const legalSet = new Set(legal.map((i) => `${s.turn}:${s.pos[s.turn][i]}`));
  const targets = new Set(legal.map((i) => s.pos[s.turn][i] + roll).filter((t) => t < OFF).map((t) => square(s.turn, t)!.join(',')));

  const pieceAt = (r: number, c: number): { who: Player; idx: number } | null => {
    for (const who of [0, 1] as Player[])
      for (let i = 0; i < PIECES; i++) {
        const sq = square(who, s.pos[who][i]);
        if (sq && sq[0] === r && sq[1] === c) return { who, idx: i };
      }
    return null;
  };

  const pool = (who: Player) => {
    const wait = waiting(s, who);
    const home = borneOff(s, who);
    const canEnter = legal.some((i) => s.turn === who && s.pos[who][i] === 0);
    const enterIdx = legal.find((i) => s.turn === who && s.pos[who][i] === 0);
    const canBearOff = legal.find((i) => s.turn === who && s.pos[who][i] + roll === OFF);
    return (
      <div className={`ur-pool ${who === 0 ? 'light' : 'dark'}`}>
        <button
          type="button"
          className={`ur-wait${canEnter ? ' can' : ''}`}
          disabled={!canEnter}
          onClick={() => enterIdx !== undefined && doMove(enterIdx)}
          aria-label={`${name(who)}: ${wait} pieces waiting${canEnter ? ', tap to bring one on' : ''}`}
        >
          {Array.from({ length: wait }, (_, k) => (
            <i key={k} />
          ))}
          {!wait && <span className="ur-empty">none waiting</span>}
        </button>
        <span className="ur-label">{name(who)}</span>
        <button
          type="button"
          className={`ur-home${canBearOff !== undefined ? ' can' : ''}`}
          disabled={canBearOff === undefined}
          onClick={() => canBearOff !== undefined && doMove(canBearOff)}
          aria-label={`${name(who)}: ${home} of ${PIECES} borne off${canBearOff !== undefined ? ', tap to bear one off' : ''}`}
        >
          {Array.from({ length: home }, (_, k) => (
            <i key={k} />
          ))}
          <span className="ur-count">
            {home}/{PIECES}
          </span>
        </button>
      </div>
    );
  };

  const status =
    phase === 'over'
      ? 'Game over. Press Restart to play again.'
      : phase === 'roll'
        ? `${note ? note + ' ' : ''}${isAi(s.turn) ? 'Computer is rolling…' : `${name(s.turn)}${mode === 'ai' ? ', your' : ':'} turn. Roll the dice.`}`
        : note;

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: `${name(0)} off`, value: `${borneOff(s, 0)}/7` },
          { label: `${name(1)} off`, value: `${borneOff(s, 1)}/7` },
          { label: 'Roll', value: phase === 'roll' ? '–' : roll },
        ]}
      />
      <ModePicker mode={mode} onChange={setMode} disabled={started.current && phase !== 'over'} />
      <StatusBar>{status}</StatusBar>
      {pool(1)}
      <div className="ur-board" role="group" aria-label="Royal Game of Ur board">
        {Array.from({ length: 3 }, (_, r) =>
          Array.from({ length: 8 }, (_, c) => {
            if (!exists(r, c)) return <div key={`${r},${c}`} className="ur-gap" />;
            const p = pieceAt(r, c);
            const can = p && legalSet.has(`${p.who}:${s.pos[p.who][p.idx]}`) && p.who === s.turn;
            const k = `${r},${c}`;
            return (
              <button
                key={k}
                type="button"
                className={`ur-sq${ROSETTE_SQUARES.has(k) ? ' rosette' : ''}${targets.has(k) ? ' target' : ''}${can ? ' can' : ''}${p && last === `${p.who}:${s.pos[p.who][p.idx]}` ? ' last' : ''}`}
                disabled={!can}
                onClick={() => p && can && doMove(p.idx)}
                aria-label={`${ROSETTE_SQUARES.has(k) ? 'Rosette square' : 'Square'}${p ? `, ${name(p.who)} piece${can ? ', can move' : ''}` : ''}`}
              >
                {p && <span className={`ur-piece ${p.who === 0 ? 'light' : 'dark'}`} />}
              </button>
            );
          }),
        )}
      </div>
      {pool(0)}
      <div className="ur-dice-row">
        <div className={`ur-dice${rolling ? ' rolling' : ''}`} aria-label={`Dice: ${roll}`}>
          {dice.map((d, k) => (
            <span key={k} className={`ur-die${d ? ' up' : ''}`} />
          ))}
        </div>
        <button type="button" className="btn btn-primary" onClick={doRoll} disabled={phase !== 'roll' || isAi(s.turn) || shell.paused}>
          🎲 Roll
        </button>
      </div>
      <p className="ur-help small muted">Rosettes ✿ give another roll. The middle rosette is safe. Exact rolls bear pieces off.</p>
    </BoardLayout>
  );
}
