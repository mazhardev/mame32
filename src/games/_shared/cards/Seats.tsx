import type { ReactNode } from 'react';
import './seats.css';

/**
 * Computer players around a card table: a name, a small fan of card backs
 * with the count, and an optional line of extra information. A seat can
 * be a button, e.g. to pick whom to ask in Go Fish.
 */
export function Seats({
  names,
  counts,
  turn,
  info,
  onPick,
  pickable,
  out,
}: {
  names: string[];
  counts: number[];
  turn?: number | null;
  info?: (seat: number) => ReactNode;
  onPick?: (seat: number) => void;
  pickable?: (seat: number) => boolean;
  out?: (seat: number) => boolean;
}) {
  return (
    <div className="seats" style={{ gridTemplateColumns: `repeat(${names.length}, minmax(0, 1fr))` }}>
      {names.map((n, i) => {
        const can = !!onPick && (pickable ? pickable(i) : true);
        const body = (
          <>
            <span className="seat-name">{n}</span>
            <span className="seat-backs" aria-hidden="true">
              {Array.from({ length: Math.min(counts[i], 8) }, (_, k) => (
                <i key={k} />
              ))}
            </span>
            <span className="seat-count">
              {counts[i]} card{counts[i] === 1 ? '' : 's'}
            </span>
            {info && <span className="seat-info">{info(i)}</span>}
          </>
        );
        const cls = `seat ${turn === i ? 'turn' : ''} ${can ? 'can' : ''} ${out?.(i) ? 'out' : ''}`;
        return onPick ? (
          <button key={n} type="button" className={cls} disabled={!can} onClick={() => onPick(i)} aria-label={`${n}, ${counts[i]} cards`}>
            {body}
          </button>
        ) : (
          <div key={n} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}
