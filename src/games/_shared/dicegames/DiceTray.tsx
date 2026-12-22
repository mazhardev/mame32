import { Die } from '../board/Dice';
import './dicegames.css';

/**
 * A row of dice for dice games. Tapping a die toggles it (to hold it in
 * Yacht, or to set it aside in Farkle); `marked` dice are lifted and outlined.
 */
export function DiceTray({
  values,
  marked = [],
  dimmed = [],
  rolling = false,
  onToggle,
  label = 'Dice',
  markLabel = 'held',
}: {
  values: number[];
  marked?: boolean[];
  dimmed?: boolean[];
  rolling?: boolean;
  onToggle?: (index: number) => void;
  label?: string;
  markLabel?: string;
}) {
  return (
    <div className="dice-tray" role="group" aria-label={label}>
      {values.map((v, i) => {
        const on = !!marked[i];
        const content = <Die value={v} rolling={rolling && !on && !dimmed[i]} />;
        return onToggle ? (
          <button
            key={i}
            type="button"
            className={`dice-slot ${on ? 'on' : ''} ${dimmed[i] ? 'dim' : ''}`}
            onClick={() => onToggle(i)}
            aria-pressed={on}
            aria-label={`Die ${i + 1}: ${v}${on ? `, ${markLabel}` : ''}`}
          >
            {content}
          </button>
        ) : (
          <span key={i} className={`dice-slot ${on ? 'on' : ''} ${dimmed[i] ? 'dim' : ''}`}>
            {content}
          </span>
        );
      })}
    </div>
  );
}
