import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { Die } from '../_shared/board/Dice';
import {
  BOARD,
  MAX_ROUNDS,
  SETTINGS,
  SET_COLORS,
  SET_NAMES,
  botBuildChoice,
  botWantsToBuy,
  build,
  buildable,
  buy,
  endTurn,
  houseCost,
  netWorth,
  newGame,
  ownsSet,
  rentFor,
  roll,
  scoreFor,
  skipBuy,
} from './engine';
import type { LBState } from './engine';
import './land.css';

const NAMES = ['You', 'Rosa', 'Bram', 'Kiko'];
const TOKENS = ['#2563eb', '#dc2626', '#16a34a', '#a855f7'];

/** Grid row and column (0..6) of a square on the 7×7 ring, Start bottom right. */
function cellPos(i: number): [number, number] {
  if (i <= 6) return [6, 6 - i];
  if (i <= 12) return [6 - (i - 6), 0];
  if (i <= 18) return [0, i - 12];
  return [i - 18, 6];
}

type BotStep = { kind: 'roll'; d: [number, number] } | { kind: 'buy'; yes: boolean } | { kind: 'build' };

export default function LandBaronGame() {
  const shell = useGameShell();
  const setting = SETTINGS[shell.difficulty];
  const fresh = useCallback(
    () =>
      newGame(
        NAMES.slice(0, setting.bots + 1),
        NAMES.slice(0, setting.bots + 1).map((_, i) => i > 0),
        Math.random,
      ),
    [setting.bots],
  );
  const [s, setS] = useState<LBState>(fresh);
  const [selected, setSelected] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const started = useRef(false);
  const ended = useRef(false);

  const restart = useCallback(() => {
    setS(fresh());
    setSelected(null);
    started.current = false;
    ended.current = false;
  }, [fresh]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  // Achievements that can happen mid-game, and the end of the game.
  useEffect(() => {
    if ([0, 1, 2, 3, 4, 5, 6].some((set) => ownsSet(s, 0, set))) void reportProgress('land-baron.set', 1);
    if (s.houses.some((h, i) => h === 3 && s.owner[i] === 0)) void reportProgress('land-baron.three', 1);
    if (s.phase !== 'over' || ended.current) return;
    ended.current = true;
    const worth = netWorth(s, 0);
    const won = s.winner === 0;
    if (worth >= 4000) void reportProgress('land-baron.tycoon', 1);
    if (won) {
      void reportProgress('land-baron.first', 1);
      if (shell.difficulty === 'hard') void reportProgress('land-baron.hard', 1);
    }
    shell.play(won ? 'levelComplete' : 'gameOver');
    shell.endRound({
      won,
      lost: !won,
      score: scoreFor(s, 0),
      title: won ? 'You are the Land Baron! 🏘️' : s.players[0].out ? 'Bankrupt!' : `${s.players[s.winner ?? 1].name} wins`,
      details: [
        { label: 'Your net worth', value: worth.toLocaleString() },
        { label: 'Rounds', value: String(Math.min(s.round, MAX_ROUNDS)) },
      ],
    });
  }, [s, shell]);

  const current = s.players[s.turn];
  const botActive = s.phase !== 'over' && current.bot && !shell.paused;

  const throwDice = (): [number, number] => [1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)];
  const flash = () => {
    setRolling(true);
    window.setTimeout(() => setRolling(false), 350);
  };

  useComputerTurn<BotStep>(
    botActive,
    () => {
      if (s.phase === 'roll') return { kind: 'roll', d: throwDice() };
      if (s.phase === 'buy') return { kind: 'buy', yes: botWantsToBuy(s, setting.level, Math.random) };
      if (s.phase === 'build') return { kind: 'build' };
      return null;
    },
    (step) => {
      setS((prev) => {
        if (!prev.players[prev.turn].bot) return prev;
        if (step.kind === 'roll' && prev.phase === 'roll') return roll(prev, step.d[0], step.d[1]);
        if (step.kind === 'buy' && prev.phase === 'buy') return step.yes ? buy(prev) : skipBuy(prev);
        if (step.kind === 'build' && prev.phase === 'build') {
          let next = prev;
          let choice = botBuildChoice(next, setting.level);
          while (choice !== null) {
            next = build(next, choice);
            choice = botBuildChoice(next, setting.level);
          }
          return endTurn(next);
        }
        return prev;
      });
      if (step.kind === 'roll') {
        flash();
        shell.play('blip');
      } else if (step.kind === 'buy' && step.yes) shell.play('coin');
    },
    `${s.turn}-${s.phase}-${s.log.length}`,
    750,
  );

  const myTurn = s.phase !== 'over' && s.turn === 0;
  const onRoll = () => {
    if (!myTurn || s.phase !== 'roll') return;
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    const d = throwDice();
    flash();
    shell.play('blip');
    setS((prev) => roll(prev, d[0], d[1]));
  };
  const onBuy = () => {
    shell.play('coin');
    setS((prev) => buy(prev));
  };
  const onBuild = (sq: number) => {
    shell.play('coin');
    setS((prev) => build(prev, sq));
  };

  const here = BOARD[s.players[0].pos];
  const canBuild = myTurn && s.phase === 'build' ? buildable(s, 0) : [];
  const info = selected !== null ? BOARD[selected] : null;
  const last = s.log.slice(-3).reverse();

  const status =
    s.phase === 'over'
      ? s.winner === 0
        ? 'You win!'
        : `${s.players[s.winner ?? 1].name} wins.`
      : !myTurn
        ? `${current.name} is playing…`
        : s.phase === 'roll'
          ? 'Your turn: roll the dice.'
          : s.phase === 'buy'
            ? `${here.name} is for sale for ${here.price}. Buy it?`
            : canBuild.length
              ? 'You can build houses on your full sets, or end your turn.'
              : 'End your turn when you are ready.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Cash', value: s.players[0].cash.toLocaleString() },
          { label: 'Worth', value: netWorth(s, 0).toLocaleString() },
          { label: 'Round', value: `${Math.min(s.round, MAX_ROUNDS)}/${MAX_ROUNDS}` },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <div className="lb-board" role="group" aria-label="Land Baron board">
        {BOARD.map((sq, i) => {
          const [r, c] = cellPos(i);
          const owner = s.owner[i];
          const tokens = s.players.flatMap((p, k) => (!p.out && p.pos === i ? [k] : []));
          return (
            <button
              key={i}
              type="button"
              className={`lb-cell ${sq.kind} ${selected === i ? 'sel' : ''}`}
              style={{ gridRow: r + 1, gridColumn: c + 1, borderBottomColor: owner !== null ? TOKENS[owner] : undefined }}
              onClick={() => setSelected(selected === i ? null : i)}
              aria-label={`${sq.name}${sq.price ? `, price ${sq.price}` : ''}${owner !== null ? `, owned by ${s.players[owner].name}` : ''}${s.houses[i] ? `, ${s.houses[i]} houses` : ''}`}
            >
              {sq.set !== undefined && <span className="lb-band" style={{ background: SET_COLORS[sq.set] }} />}
              <span className="lb-icon" aria-hidden="true">
                {sq.kind === 'street' ? '' : sq.icon}
              </span>
              <span className="lb-name">{sq.short}</span>
              {sq.price && owner === null && <span className="lb-price">{sq.price}</span>}
              {s.houses[i] > 0 && <span className="lb-houses">{'⌂'.repeat(s.houses[i])}</span>}
              {tokens.length > 0 && (
                <span className="lb-tokens">
                  {tokens.map((k) => (
                    <i key={k} style={{ background: TOKENS[k] }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
        <div className="lb-center">
          <div className="lb-dice">
            <Die value={s.dice[0]} rolling={rolling} />
            <Die value={s.dice[1]} rolling={rolling} />
          </div>
          <div className="lb-turn" style={{ color: TOKENS[s.turn] }}>
            {s.phase === 'over' ? 'Game over' : `${current.name}${current.name === 'You' ? 'r' : '’s'} turn`}
          </div>
          <ul className="lb-feed" aria-live="polite">
            {last.map((m, k) => (
              <li key={`${s.log.length}-${k}`}>{m}</li>
            ))}
          </ul>
        </div>
      </div>

      {myTurn && (
        <div className="lb-actions">
          {s.phase === 'roll' && (
            <button type="button" className="btn btn-primary" onClick={onRoll}>
              🎲 Roll
            </button>
          )}
          {s.phase === 'buy' && (
            <>
              <button type="button" className="btn btn-primary" onClick={onBuy}>
                Buy {here.name} for {here.price}
              </button>
              <button type="button" className="btn" onClick={() => setS((prev) => skipBuy(prev))}>
                Skip
              </button>
            </>
          )}
          {s.phase === 'build' && (
            <>
              {canBuild.map((sq) => (
                <button key={sq} type="button" className="btn btn-sm" onClick={() => onBuild(sq)}>
                  ⌂ Build on {BOARD[sq].name} ({houseCost(sq)})
                </button>
              ))}
              <button type="button" className="btn btn-primary" onClick={() => setS((prev) => endTurn(prev))}>
                End turn
              </button>
            </>
          )}
        </div>
      )}

      {info && selected !== null && (
        <div className="lb-info">
          <strong>
            {info.icon} {info.name}
          </strong>
          {info.set !== undefined && <span> · {SET_NAMES[info.set]} set</span>}
          {info.price && (
            <span>
              {' '}
              · Price {info.price}
              {s.owner[selected] !== null ? ` · Owned by ${s.players[s.owner[selected]!].name} · Rent now ${rentFor(s, selected)}` : ''}
              {info.kind === 'street' ? ` · House ${houseCost(selected)}` : ''}
            </span>
          )}
        </div>
      )}

      <ul className="lb-players">
        {s.players.map((p, i) => (
          <li key={p.name} className={`${s.turn === i && s.phase !== 'over' ? 'turn' : ''} ${p.out ? 'out' : ''}`}>
            <i style={{ background: TOKENS[i] }} />
            <span className="lb-pname">{p.name}</span>
            <span>{p.out ? 'Bankrupt' : `${p.cash.toLocaleString()} cash`}</span>
            <span className="lb-pworth">worth {netWorth(s, i).toLocaleString()}</span>
            {p.skip && <span className="lb-skip">misses a turn</span>}
          </li>
        ))}
      </ul>
    </BoardLayout>
  );
}
