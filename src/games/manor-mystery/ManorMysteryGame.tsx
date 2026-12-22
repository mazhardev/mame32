import { useCallback, useEffect, useRef, useState } from 'react';
import { useGameShell } from '@/game-engine/context';
import { GameHud } from '@/components/game/GameHud';
import { incrementProgress, reportProgress } from '@/achievements/AchievementService';
import { BoardLayout, StatusBar, useComputerTurn } from '../_shared/board/BoardUI';
import { CARD_ICONS, CARD_NAMES, SETTINGS, Table, cardsIn, scoreFor } from './engine';
import type { BotAction, Category, LogEntry, Triple } from './engine';
import './manor.css';

const NAMES = ['You', 'Ada', 'Bram', 'Cleo'];
const GROUPS: { cat: Category; label: string }[] = [
  { cat: 0, label: 'Suspect' },
  { cat: 1, label: 'Room' },
  { cat: 2, label: 'Hiding place' },
];
/** Notebook marks the player sets by tapping: none, crossed off, maybe. */
type Mark = 0 | 1 | 2;

const name = (c: number) => CARD_NAMES[c];
const tripleText = (t: Triple) => t.map(name).join(', ');
/** "Bram", "Bram and you", "Ada, Bram and you": capitalised at the start. */
function list(ps: number[]): string {
  const words = ps.map((p) => (p === 0 ? 'you' : NAMES[p]));
  const text = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0];
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function describe(e: LogEntry): string {
  const who = NAMES[e.asker];
  const head = `${who} asked about ${tripleText(e.ask)}.`;
  const passed = e.passers.length ? ` ${list(e.passers)} had none.` : '';
  if (e.refuter === null) return `${head}${passed} Nobody could show a card.`;
  if (e.asker === 0) return `${head}${passed} ${NAMES[e.refuter]} showed you ${name(e.shown!)}.`;
  if (e.refuter === 0) return `${head}${passed} You showed ${who} ${name(e.shown!)}.`;
  return `${head}${passed} ${NAMES[e.refuter]} showed ${who} a card.`;
}

export default function ManorMysteryGame() {
  const shell = useGameShell();
  const setting = SETTINGS[shell.difficulty];
  const tableRef = useRef<Table | null>(null);
  const [, setVersion] = useState(0);
  const bump = () => setVersion((v) => v + 1);
  const [picks, setPicks] = useState<Triple>([0, 6, 15]);
  const [asked, setAsked] = useState(false);
  const [accusing, setAccusing] = useState(false);
  const [marks, setMarks] = useState<Mark[]>(() => Array<Mark>(CARD_NAMES.length).fill(0));
  const [questions, setQuestions] = useState(0);
  const [over, setOver] = useState(false);
  const started = useRef(false);

  const restart = useCallback(() => {
    const t = new Table([null, ...Array.from({ length: setting.bots }, () => setting.level)], Math.random);
    tableRef.current = t;
    const hand = t.deal.hands[0];
    const first = (cat: Category) => cardsIn(cat).find((c) => !hand.includes(c)) ?? cardsIn(cat)[0];
    setPicks([first(0), first(1), first(2)]);
    setAsked(false);
    setAccusing(false);
    setMarks(Array<Mark>(CARD_NAMES.length).fill(0));
    setQuestions(0);
    setOver(false);
    started.current = false;
    bump();
  }, [setting.bots, setting.level]);
  useEffect(() => shell.registerRestart(restart), [shell, restart]);
  useEffect(() => restart(), [restart]);

  const t = tableRef.current;

  const begin = () => {
    if (!started.current) {
      started.current = true;
      shell.startRound();
    }
  };

  const finish = (winner: number | null) => {
    if (!t) return;
    setOver(true);
    const answer = tripleText(t.deal.solution);
    if (winner === 0) {
      shell.play('levelComplete');
      void reportProgress('manor-mystery.solve', 1);
      if (questions <= 6) void reportProgress('manor-mystery.sharp', 1);
      void incrementProgress('manor-mystery.three');
      if (shell.difficulty === 'hard') void reportProgress('manor-mystery.hard', 1);
      shell.endRound({
        won: true,
        score: scoreFor(questions, shell.difficulty),
        title: 'Case solved! 🕵️',
        details: [
          { label: 'Answer', value: answer },
          { label: 'Questions asked', value: String(questions) },
        ],
      });
    } else {
      shell.play('gameOver');
      shell.endRound({
        lost: true,
        score: 0,
        title: winner === null ? 'Wrong accusation' : `${NAMES[winner]} solved the case`,
        details: [{ label: 'The answer was', value: answer }],
      });
    }
  };

  /* ------------------------------------------------- computer turns */
  const botTurn = !!t && !over && t.turn !== 0 && !t.pending && !shell.paused;
  useComputerTurn<BotAction>(
    botTurn,
    () => (tableRef.current ? tableRef.current.botAction() : null),
    (act) => {
      const table = tableRef.current;
      if (!table || table.turn === 0) return;
      if (act.type === 'accuse') {
        const right = table.accuse(table.turn, act.triple);
        if (right) {
          bump();
          finish(table.winner);
          return;
        }
        table.nextTurn();
        bump();
        return;
      }
      const res = table.ask(table.turn, act.triple);
      if (res === 'choose') shell.play('select');
      else {
        shell.play(res.refuter === 0 ? 'card' : 'tick');
        table.nextTurn();
      }
      bump();
    },
    `${t?.log.length}-${t?.turn}-${over}`,
    1000,
  );

  if (!t) return null;
  const hand = t.deal.hands[0];
  const seenBy = new Map<number, number>();
  for (const e of t.log) if (e.asker === 0 && e.refuter !== null && e.shown !== null) seenBy.set(e.shown, e.refuter);
  const myTurn = !over && t.turn === 0 && !t.pending;
  const last = t.log[t.log.length - 1];

  const ask = () => {
    if (!myTurn || asked) return;
    begin();
    t.ask(0, picks);
    setQuestions((q) => q + 1);
    setAsked(true);
    shell.play('select');
    bump();
  };
  const endTurn = () => {
    if (!myTurn) return;
    t.nextTurn();
    setAsked(false);
    setAccusing(false);
    bump();
  };
  const accuse = () => {
    if (!myTurn) return;
    begin();
    const right = t.accuse(0, picks);
    bump();
    finish(right ? 0 : null);
  };
  const show = (card: number) => {
    t.show(card);
    shell.play('card');
    t.nextTurn();
    bump();
  };
  const cycle = (c: number) =>
    setMarks((m) => {
      const next = m.slice();
      next[c] = ((m[c] + 1) % 3) as Mark;
      return next;
    });

  const status = over
    ? t.winner === 0
      ? `Solved: ${tripleText(t.deal.solution)}.`
      : `The answer was ${tripleText(t.deal.solution)}.`
    : t.pending
      ? `${NAMES[t.pending.asker]} asks about ${tripleText(t.pending.ask)}. You hold more than one. Which card will you show?`
      : t.turn !== 0
        ? `${NAMES[t.turn]} is thinking…`
        : asked && last?.asker === 0
          ? last.refuter === null
            ? 'Nobody could show a card. Any card you did not hold yourself is secret!'
            : `${NAMES[last.refuter]} showed you ${name(last.shown!)}. Accuse now, or end your turn.`
          : 'Your turn: pick a suspect, a room and a hiding place, then Ask.';

  return (
    <BoardLayout>
      <GameHud
        items={[
          { label: 'Questions', value: questions },
          { label: 'Cards known', value: `${new Set([...hand, ...seenBy.keys()]).size}/18` },
        ]}
      />
      <div className="mm-seats" style={{ gridTemplateColumns: `repeat(${t.players}, minmax(0, 1fr))` }}>
        {NAMES.slice(0, t.players).map((n, p) => (
          <div key={n} className={`mm-seat ${t.turn === p && !over ? 'turn' : ''} ${t.out[p] ? 'out' : ''}`}>
            <span className="mm-seat-name">{p === 0 ? '🕵️ You' : `🎩 ${n}`}</span>
            <span className="mm-seat-cards">{t.deal.hands[p].length} cards</span>
          </div>
        ))}
      </div>
      <StatusBar>{status}</StatusBar>

      {t.pending && (
        <div className="mm-choose" role="group" aria-label="Choose a card to show">
          {t.pending.matches.map((c) => (
            <button key={c} type="button" className="btn btn-primary" onClick={() => show(c)}>
              {CARD_ICONS[c]} Show {name(c)}
            </button>
          ))}
        </div>
      )}

      {!over && (
        <div className="mm-ask">
          {GROUPS.map(({ cat, label }) => (
            <label key={cat} className="mm-pick">
              <span>{label}</span>
              <select
                value={picks[cat]}
                disabled={!myTurn || (asked && !accusing)}
                onChange={(e) => {
                  const next = picks.slice() as Triple;
                  next[cat] = Number(e.target.value);
                  setPicks(next);
                }}
              >
                {cardsIn(cat).map((c) => (
                  <option key={c} value={c}>
                    {CARD_ICONS[c]} {name(c)}
                    {hand.includes(c) ? ' (yours)' : seenBy.has(c) ? ` (${NAMES[seenBy.get(c)!]} has it)` : ''}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <div className="mm-actions">
            {accusing ? (
              <>
                <button type="button" className="btn btn-primary" onClick={accuse} disabled={!myTurn}>
                  Accuse: {tripleText(picks)}
                </button>
                <button type="button" className="btn" onClick={() => setAccusing(false)}>
                  Not yet
                </button>
              </>
            ) : (
              <>
                <button type="button" className="btn btn-primary" onClick={ask} disabled={!myTurn || asked}>
                  Ask
                </button>
                <button type="button" className="btn" onClick={() => setAccusing(true)} disabled={!myTurn}>
                  Accuse…
                </button>
                <button type="button" className="btn" onClick={endTurn} disabled={!myTurn || !asked}>
                  End turn
                </button>
              </>
            )}
          </div>
          {accusing && <p className="mm-warn">Pick the three cards above. A wrong accusation ends the case for you.</p>}
        </div>
      )}

      {t.log.length > 0 && (
        <ol className="mm-log" aria-label="Questions so far" reversed>
          {t.log
            .slice(-8)
            .reverse()
            .map((e, i) => (
              <li key={t.log.length - i} className={e.asker === 0 ? 'mine' : ''}>
                {describe(e)}
              </li>
            ))}
        </ol>
      )}

      <section className="mm-notes" aria-label="Notebook">
        <h3>Notebook</h3>
        <p className="mm-hint">Your cards and cards shown to you are filled in. Tap any other card to cross it off or mark it maybe.</p>
        {GROUPS.map(({ cat, label }) => (
          <div key={cat} className="mm-group">
            <h4>{label}s</h4>
            <div className="mm-grid">
              {cardsIn(cat).map((c) => {
                const auto = hand.includes(c) ? 'Yours' : seenBy.has(c) ? NAMES[seenBy.get(c)!] : null;
                const mark = auto ? 1 : marks[c];
                return (
                  <button
                    key={c}
                    type="button"
                    className={`mm-card m${mark} ${auto ? 'auto' : ''} ${over && t.deal.solution.includes(c) ? 'answer' : ''}`}
                    disabled={!!auto}
                    onClick={() => cycle(c)}
                    aria-label={`${name(c)}: ${auto ? `held by ${auto === 'Yours' ? 'you' : auto}` : mark === 1 ? 'crossed off' : mark === 2 ? 'maybe' : 'unknown'}`}
                  >
                    <span className="mm-icon" aria-hidden="true">
                      {CARD_ICONS[c]}
                    </span>
                    <span className="mm-name">{name(c)}</span>
                    <span className="mm-tag">{auto ?? (mark === 2 ? 'Maybe' : mark === 1 ? 'Ruled out' : '')}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </BoardLayout>
  );
}
