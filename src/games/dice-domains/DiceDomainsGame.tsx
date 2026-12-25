import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress, incrementProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { SETUP, across, attack, canAttack, chooseAttack, corner, endTurn, generateMap, hexCenter, largestGroup, newGame, winnerOf } from './engine';
import type { Battle, DDState, MapData } from './engine';
import './domains.css';

const SIZE = 20;
const PLAYERS = [
  { name: 'You', color: '#3b82f6' },
  { name: 'Red', color: '#ef4444' },
  { name: 'Green', color: '#22c55e' },
  { name: 'Amber', color: '#f59e0b' },
  { name: 'Purple', color: '#a855f7' },
  { name: 'Pink', color: '#ec4899' },
];
const FACES = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function useMapShapes(map: MapData) {
  return useMemo(() => {
    const fills = map.territories.map((t) =>
      t.cells
        .map((c) => {
          const p = hexCenter(map.cols, c, SIZE);
          const pts = [0, 1, 2, 3, 4, 5].map((k) => corner(p.x, p.y, SIZE, k));
          return `M${pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join('L')}Z`;
        })
        .join(''),
    );
    let border = '';
    map.cell.forEach((t, i) => {
      if (t < 0) return;
      const p = hexCenter(map.cols, i, SIZE);
      for (let e = 0; e < 6; e++) {
        const j = across(map.cols, map.rows, i, e);
        const other = j < 0 ? -1 : map.cell[j];
        if (other === t || (other >= 0 && j < i)) continue;
        const a = corner(p.x, p.y, SIZE, e);
        const b = corner(p.x, p.y, SIZE, (e + 1) % 6);
        border += `M${a.x.toFixed(1)} ${a.y.toFixed(1)}L${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
      }
    });
    const labels = map.territories.map((t) => hexCenter(map.cols, t.center, SIZE));
    const width = Math.sqrt(3) * SIZE * (map.cols + 0.5);
    const height = SIZE * (1.5 * map.rows + 0.5);
    return { fills, border, labels, width, height };
  }, [map]);
}

export default function DiceDomainsGame() {
  const shell = useGameShell();
  const level = shell.difficulty;
  const setup = SETUP[level];
  const build = useCallback(() => {
    const map = generateMap(level, Math.random);
    return { map, state: newGame(map, setup.players, Math.random) };
  }, [level, setup.players]);
  const [{ map, state: initialState }, setGame] = useState(build);
  const [s, setS] = useState<DDState>(initialState);
  const [sel, setSel] = useState<number | null>(null);
  const [battle, setBattle] = useState<Battle | null>(null);
  const [note, setNote] = useState('');
  const [over, setOver] = useState(false);
  const [fast, setFast] = useState(false);
  const started = useRef(false);
  const stats = useRef({ conquests: 0, turnConquests: 0 });
  const shapes = useMapShapes(map);

  const restart = useCallback(() => {
    const g = build();
    setGame(g);
    setS(g.state);
    setSel(null);
    setBattle(null);
    setNote('');
    setOver(false);
    started.current = false;
    stats.current = { conquests: 0, turnConquests: 0 };
  }, [build]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const finish = useCallback(
    (st: DDState, won: boolean) => {
      setOver(true);
      shell.play(won ? 'levelComplete' : 'gameOver');
      if (won) {
        void reportProgress('dice-domains.win', 1);
        if (level === 'hard') void reportProgress('dice-domains.hard', 1);
      }
      const owned = st.owner.filter((o) => o === 0).length;
      shell.endRound({
        won,
        lost: !won,
        score: stats.current.conquests * 10 + (won ? 500 : 0),
        title: won ? 'You rule every territory!' : 'Your last territory has fallen',
        details: [
          { label: 'Territories taken', value: String(stats.current.conquests) },
          { label: 'Territories held', value: `${owned} of ${st.owner.length}` },
        ],
      });
    },
    [level, shell],
  );

  const check = useCallback(
    (st: DDState) => {
      const w = winnerOf(st);
      if (!st.owner.includes(0)) finish(st, false);
      else if (w === 0) finish(st, true);
      else return false;
      return true;
    },
    [finish],
  );

  const doAttack = useCallback(
    (from: number, to: number) => {
      if (!started.current) {
        started.current = true;
        shell.startRound();
      }
      const { state, battle: b } = attack(map, s, from, to, Math.random);
      setS(state);
      setBattle(b);
      setSel(null);
      shell.play(b.won ? 'hit' : 'failure');
      if (b.attacker === 0 && b.won) {
        stats.current.conquests++;
        stats.current.turnConquests++;
        void incrementProgress('dice-domains.conquer', 1);
        if (stats.current.turnConquests >= 6) void reportProgress('dice-domains.blitz', 1);
        if (b.rollA.length < b.rollB.length) void reportProgress('dice-domains.underdog', 1);
      }
      check(state);
    },
    [check, map, s, shell],
  );

  const finishTurn = useCallback(() => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
    const who = s.turn;
    const { state, added } = endTurn(map, s, Math.random);
    setS(state);
    setSel(null);
    setNote(`${PLAYERS[who].name} ${who === 0 ? 'get' : 'gets'} ${added} new ${added === 1 ? 'die' : 'dice'}.`);
    if (who === 0) stats.current.turnConquests = 0;
    shell.play('coin');
  }, [map, s, shell]);

  const aiTurn = s.turn !== 0 && !over;
  useComputerTurn(
    aiTurn && !shell.paused,
    () => chooseAttack(map, s, level, Math.random),
    (move) => (move ? doAttack(move[0], move[1]) : finishTurn()),
    `${s.turn}-${s.owner.join(',')}-${s.dice.join('')}`,
    fast ? 160 : 520,
  );

  const onTerritory = (t: number) => {
    if (over || aiTurn || shell.paused) return;
    if (s.owner[t] === 0) {
      if (s.dice[t] > 1) {
        setSel(sel === t ? null : t);
        shell.play('tick');
      }
      return;
    }
    if (sel !== null && canAttack(map, s, sel, t)) doAttack(sel, t);
  };

  const targets = new Set(sel === null ? [] : map.territories[sel].adj.filter((t) => s.owner[t] !== 0));
  const counts = PLAYERS.slice(0, s.players).map((_, p) => s.owner.filter((o) => o === p).length);
  const sum = (r: number[]) => r.reduce((a, b) => a + b, 0);
  const battleText = battle
    ? `${PLAYERS[battle.attacker].name} ${battle.rollA.map((d) => FACES[d]).join('')} ${sum(battle.rollA)} vs ${sum(battle.rollB)} ${battle.rollB.map((d) => FACES[d]).join('')} ${PLAYERS[battle.defender].name}: ${battle.won ? 'captured!' : 'held.'}`
    : '';
  const status = over
    ? 'Game over. Press Restart for a new map.'
    : aiTurn
      ? `${PLAYERS[s.turn].name} is attacking…`
      : sel === null
        ? `${note ? note + ' ' : ''}Your turn: pick one of your territories with 2 or more dice.`
        : 'Now pick a neighbouring enemy territory to attack, or tap yours again to cancel.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Territories', value: `${counts[0]}/${s.owner.length}` },
          { label: 'Next dice', value: largestGroup(map, s, 0) + s.stock[0] },
          { label: 'Turn', value: PLAYERS[s.turn].name },
        ]}
      />
      <StatusBar>{status}</StatusBar>
      <div className="dd-battle" aria-live="polite">
        {battleText || 'Higher total wins. Ties go to the defender.'}
      </div>
      <svg className="dd-map" viewBox={`-4 -4 ${shapes.width + 8} ${shapes.height + 8}`} role="group" aria-label="Map of territories">
        {map.territories.map((t) => {
          const o = s.owner[t.id];
          const mine = o === 0;
          const can = !aiTurn && !over && mine && s.dice[t.id] > 1;
          const target = targets.has(t.id);
          return (
            <g
              key={t.id}
              className={`dd-terr${sel === t.id ? ' sel' : ''}${target ? ' target' : ''}${can ? ' can' : ''}`}
              role="button"
              tabIndex={can || target ? 0 : -1}
              aria-label={`${PLAYERS[o].name === 'You' ? 'Your' : PLAYERS[o].name} territory with ${s.dice[t.id]} dice${target ? ', can be attacked' : ''}`}
              onClick={() => onTerritory(t.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onTerritory(t.id);
                }
              }}
            >
              <path d={shapes.fills[t.id]} fill={PLAYERS[o].color} stroke={PLAYERS[o].color} strokeWidth={1} className="dd-fill" />
            </g>
          );
        })}
        <path d={shapes.border} className="dd-border" />
        {sel !== null && <path d={shapes.fills[sel]} className="dd-sel-outline" />}
        {[...targets].map((t) => (
          <path key={t} d={shapes.fills[t]} className="dd-target-outline" />
        ))}
        {map.territories.map((t) => {
          const p = shapes.labels[t.id];
          return (
            <g key={t.id} className="dd-label" aria-hidden="true">
              <rect x={p.x - 11} y={p.y - 10} width={22} height={20} rx={5} />
              <text x={p.x} y={p.y + 6}>
                {s.dice[t.id]}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="dd-players">
        {counts.map((c, p) => (
          <span key={p} className={`dd-chip${s.turn === p ? ' turn' : ''}${c === 0 ? ' out' : ''}`} style={{ borderColor: PLAYERS[p].color }}>
            <i style={{ background: PLAYERS[p].color }} />
            {PLAYERS[p].name} {c}
          </span>
        ))}
      </div>
      <div className="dd-actions">
        <button type="button" className="btn btn-primary" disabled={aiTurn || over || shell.paused} onClick={finishTurn}>
          End turn
        </button>
        <button type="button" className={`btn${fast ? ' on' : ''}`} aria-pressed={fast} onClick={() => setFast(!fast)}>
          {fast ? 'Fast computer: on' : 'Fast computer: off'}
        </button>
      </div>
    </BoardLayout>
  );
}
