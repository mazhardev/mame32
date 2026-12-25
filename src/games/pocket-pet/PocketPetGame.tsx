import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { reportProgress } from '@/achievements/AchievementService';
import { ResumePrompt } from '../_shared/puzzle/PuzzleUI';
import { formatDuration } from '../_shared/idle/format';
import { useIdleLoop } from '../_shared/idle/useIdleLoop';
import { offlineSeconds, useIdleSave } from '../_shared/idle/useIdleSave';
import { PetArt } from './PetArt';
import { FOODS, MEDICINE_COST, NEEDS, STAGES, applyAway, bubbleReward, feed, isSick, medicine, newPet, playBall, tapEgg, thought, tick, toggleSleep, validPet, wash } from './engine';
import type { ActionResult, Need, Pet } from './engine';
import './pet.css';

const AWAY_CAP = { easy: 2 * 3600, normal: 4 * 3600, hard: 8 * 3600 } as const;
const NEED_LABEL: Record<Need, string> = { food: '🍗 Food', fun: '🎈 Fun', energy: '⚡ Energy', clean: '🫧 Clean', health: '❤️ Health' };
const NEED_NAME: Record<Need, string> = { food: 'Food', fun: 'Fun', energy: 'Energy', clean: 'Clean', health: 'Health' };
const BUBBLE_TIME = 15;
const REFUSED: Record<Exclude<ActionResult, 'ok'>, string> = {
  asleep: 'Shh, they are asleep. Wake them first.',
  coins: 'Not enough coins. Play Bubble Pop to earn more.',
  full: 'Too full to eat another bite!',
  tired: 'Too tired to play. Time for a nap?',
  healthy: 'Healthy already, no medicine needed.',
  egg: 'Hatch the egg first.',
};

interface Bubble {
  id: number;
  x: number;
  y: number;
  born: number;
}

export default function PocketPetGame() {
  const shell = useGameShell();
  const level = shell.difficulty;
  const pet = useRef<Pet>(newPet(Math.random));
  const started = useRef(false);
  const [pending, setPending] = useState<Pet | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [menu, setMenu] = useState<'none' | 'food'>('none');
  const [bounce, setBounce] = useState(false);
  const [, setBump] = useState(0);
  const [bubbles, setBubbles] = useState<Bubble[] | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const popped = useRef(0);
  const nextId = useRef(0);
  const refresh = () => setBump((b) => b + 1);

  const snapshot = useCallback(() => {
    if (!started.current) return null;
    const p = pet.current;
    p.savedAt = Date.now();
    return { state: { ...p }, meta: { label: `${p.name} · ${STAGES[p.stage]}`, percent: Math.min(100, Math.round((p.stage / 4) * 100)) } };
  }, []);
  const save = useIdleSave('pocket-pet', validPet, snapshot, 8);
  useEffect(() => {
    if (save.saved && !started.current) setPending(save.saved);
  }, [save.saved]);

  const begin = useCallback(() => {
    if (started.current) return;
    started.current = true;
    shell.startRound();
  }, [shell]);

  const restart = useCallback(() => {
    pet.current = newPet(Math.random);
    started.current = false;
    setPending(null);
    setBanner(null);
    setMenu('none');
    setBubbles(null);
    save.clear();
    refresh();
  }, [save]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);

  const resume = useCallback(() => {
    if (!pending) return;
    const p = { ...pending };
    const away = applyAway(p, offlineSeconds(pending.savedAt, Date.now(), Infinity), level, Math.random, AWAY_CAP[level]);
    pet.current = p;
    if (away > 120) setBanner(`${p.name} missed you! You were away for ${formatDuration(away)}.`);
    setPending(null);
    save.dismiss();
    begin();
    refresh();
  }, [begin, level, pending, save]);

  const checkGoals = useCallback(() => {
    const p = pet.current;
    if (NEEDS.every((n) => p[n] > 90)) void reportProgress('pocket-pet.happy', 1);
    void reportProgress('pocket-pet.meals', p.meals);
  }, []);

  const grewUp = useCallback(() => {
    const p = pet.current;
    shell.play(p.stage === 4 ? 'levelComplete' : 'powerup');
    setBanner(`${p.name} grew into a ${STAGES[p.stage].toLowerCase()}!`);
    if (p.stage === 4) {
      void reportProgress('pocket-pet.adult', 1);
      save.flush();
      shell.endRound({
        won: true,
        score: Math.max(100, Math.round(60000 / (p.age / 60 + 5))),
        title: `${p.name} is all grown up!`,
        details: [
          { label: 'Time to grow up', value: formatDuration(p.age) },
          { label: 'Meals served', value: String(p.meals) },
        ],
        next: { label: `Keep playing with ${p.name}`, action: () => undefined },
      });
    }
  }, [save, shell]);

  useIdleLoop(
    (dt) => {
      if (bubbles) return;
      if (tick(pet.current, dt, level, Math.random)) grewUp();
    },
    started.current && !shell.paused && !pending,
    4,
  );

  useEffect(() => {
    const id = window.setInterval(checkGoals, 5000);
    return () => window.clearInterval(id);
  }, [checkGoals]);

  const act = (fn: (p: Pet) => ActionResult, sound: Parameters<typeof shell.play>[0]) => {
    if (shell.paused || pending) return;
    begin();
    const r = fn(pet.current);
    if (r === 'ok') {
      shell.play(sound);
      setBanner(null);
      setBounce(true);
      window.setTimeout(() => setBounce(false), 450);
    } else {
      shell.play('failure');
      setBanner(REFUSED[r]);
    }
    checkGoals();
    refresh();
  };

  const onPet = () => {
    if (shell.paused || pending) return;
    begin();
    const p = pet.current;
    if (p.stage === 0) {
      const hatched = tapEgg(p);
      shell.play(hatched ? 'success' : 'tick');
      if (hatched) {
        void reportProgress('pocket-pet.hatch', 1);
        setBanner(`Meet ${p.name}! Keep their needs up and they will grow.`);
      }
    } else if (!p.asleep) {
      p.fun = Math.min(100, p.fun + 1);
      shell.play('pop');
      setBounce(true);
      window.setTimeout(() => setBounce(false), 450);
    }
    refresh();
  };

  // Bubble Pop mini-game: bubbles float up for 15 seconds; each pop is a coin.
  const startBubbles = () => {
    const p = pet.current;
    if (p.stage === 0) return act(() => 'egg', 'click');
    if (p.asleep) return act(() => 'asleep', 'click');
    if (p.energy < 10) return act(() => 'tired', 'click');
    begin();
    popped.current = 0;
    setBubbles([]);
    setTimeLeft(BUBBLE_TIME);
    setMenu('none');
    setBanner(null);
    shell.play('whoosh');
  };
  const bubbling = bubbles !== null;
  useEffect(() => {
    if (!bubbling || shell.paused) return;
    const startedAt = performance.now() - (BUBBLE_TIME - timeLeft) * 1000;
    let lastSpawn = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const left = BUBBLE_TIME - (now - startedAt) / 1000;
      if (left <= 0) {
        window.clearInterval(id);
        const n = popped.current;
        bubbleReward(pet.current, n);
        void reportProgress('pocket-pet.bubbles', n);
        setBubbles(null);
        setBanner(`Bubble Pop over: ${n} popped, +${n} coins!`);
        shell.play('coin');
        return;
      }
      setTimeLeft(Math.ceil(left));
      setBubbles((bs) => {
        const alive = (bs ?? []).filter((b) => now - b.born < 1700);
        if (now - lastSpawn > 520) {
          lastSpawn = now;
          alive.push({ id: nextId.current++, x: 8 + Math.random() * 78, y: 12 + Math.random() * 64, born: now });
        }
        return alive;
      });
    }, 100);
    return () => window.clearInterval(id);
    // timeLeft only seeds the clock when the game resumes from a pause.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubbling, shell.paused]);

  const pop = (id: number) => {
    popped.current++;
    shell.play('pop');
    setBubbles((bs) => (bs ? bs.filter((b) => b.id !== id) : bs));
  };

  const p = pet.current;
  const hatched = p.stage > 0;
  return (
    <div className="pp">
      {pending && <ResumePrompt label={`${pending.name} the ${STAGES[pending.stage].toLowerCase()}`} onContinue={resume} onNew={restart} />}
      <GameHud
        items={[
          { label: 'Pet', value: hatched ? `${p.name} · ${STAGES[p.stage]}` : 'Egg' },
          { label: 'Coins', value: `🪙 ${p.coins}` },
          { label: 'Age', value: formatDuration(p.age) },
        ]}
      />
      <div className="pp-stage">
        <div className="pp-bubble-say" aria-live="polite">
          {bubbling ? `Pop the bubbles! ${timeLeft}s` : (banner ?? thought(p))}
        </div>
        <button type="button" className="pp-scene-btn" onClick={onPet} aria-label={hatched ? `Pet ${p.name}` : 'Tap the egg'} disabled={bubbling}>
          <PetArt pet={p} bounce={bounce} />
        </button>
        {bubbling && (
          <div className="pp-bubbles">
            {bubbles.map((b) => (
              <button key={b.id} type="button" className="pp-bubble" style={{ left: `${b.x}%`, top: `${b.y}%` }} onClick={() => pop(b.id)} aria-label="Bubble" />
            ))}
          </div>
        )}
      </div>
      {hatched && (
        <div className="pp-needs">
          {NEEDS.map((n) => (
            <div key={n} className="pp-need">
              <span>{NEED_LABEL[n]}</span>
              <div className={`pp-bar${p[n] < 25 ? ' low' : p[n] < 50 ? ' mid' : ''}`} role="progressbar" aria-label={NEED_NAME[n]} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p[n])}>
                <div style={{ width: `${p[n]}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {menu === 'food' && hatched && (
        <div className="pp-menu" role="group" aria-label="Food">
          {FOODS.map((f) => (
            <button key={f.id} type="button" className="btn" onClick={() => act((pp) => feed(pp, f), 'pop')}>
              {f.icon} {f.label} · 🪙{f.cost}
            </button>
          ))}
          <button type="button" className="btn btn-ghost" onClick={() => setMenu('none')}>
            Close
          </button>
        </div>
      )}
      <div className="pp-actions">
        {!hatched ? (
          <button type="button" className="btn btn-primary" onClick={onPet}>
            🥚 Tap the egg
          </button>
        ) : (
          <>
            <button type="button" className="btn" disabled={bubbling} onClick={() => setMenu(menu === 'food' ? 'none' : 'food')} aria-expanded={menu === 'food'}>
              🍎 Feed
            </button>
            <button type="button" className="btn" disabled={bubbling} onClick={() => act(playBall, 'jump')}>
              ⚽ Play ball
            </button>
            <button type="button" className="btn" disabled={bubbling} onClick={startBubbles}>
              🫧 Bubble Pop
            </button>
            <button type="button" className="btn" disabled={bubbling} onClick={() => act(wash, 'whoosh')}>
              🧽 Wash
            </button>
            <button type="button" className="btn" disabled={bubbling} onClick={() => act(toggleSleep, 'click')}>
              {p.asleep ? '☀️ Wake up' : '💤 Sleep'}
            </button>
            {isSick(p) && (
              <button type="button" className="btn btn-primary" disabled={bubbling} onClick={() => act(medicine, 'powerup')}>
                💊 Medicine · 🪙{MEDICINE_COST}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
