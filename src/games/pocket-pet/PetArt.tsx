import { BODY_COLORS, HATCH_TAPS, isSick, mood } from './engine';
import type { Pet } from './engine';

const SCALE = [0, 0.62, 0.76, 0.88, 1];

/** The room and the creature, drawn from the pet's state. */
export function PetArt({ pet, bounce }: { pet: Pet; bounce: boolean }) {
  const night = pet.asleep;
  const m = mood(pet);
  const sick = isSick(pet);
  const s = SCALE[pet.stage];
  const body = BODY_COLORS[pet.color];
  const poopX = [52, 238, 82];
  return (
    <svg viewBox="0 0 300 210" className={`pp-scene${night ? ' night' : ''}`} aria-hidden="true">
      <rect width="300" height="210" className="pp-wall" />
      <rect y="160" width="300" height="50" className="pp-floor" />
      <rect x="208" y="26" width="56" height="44" rx="6" className="pp-window" />
      {night ? <circle cx="250" cy="40" r="9" fill="#fef9c3" /> : <circle cx="222" cy="40" r="9" fill="#fde047" />}
      {Array.from({ length: pet.poops }, (_, k) => (
        <g key={k} transform={`translate(${poopX[k]} 168)`}>
          <ellipse cx="0" cy="8" rx="13" ry="6" fill="#7c4a1e" />
          <ellipse cx="0" cy="1" rx="9" ry="5" fill="#8b5a2b" />
          <ellipse cx="0" cy="-5" rx="5" ry="4" fill="#9a6633" />
        </g>
      ))}
      {pet.stage === 0 ? (
        <g className="pp-egg" transform="translate(150 118)">
          <ellipse cx="0" cy="0" rx="34" ry="44" fill="#fdf4dc" stroke="#d6c4a0" strokeWidth="3" />
          <circle cx="-12" cy="-14" r="6" fill={body} />
          <circle cx="14" cy="6" r="8" fill={body} />
          <circle cx="-8" cy="22" r="5" fill={body} />
          {pet.hatchTaps > 0 && (
            <path
              d={['M-20 -6 L-10 2 L-2 -8', 'M-20 -6 L-10 2 L-2 -8 L8 2 L18 -6', 'M-26 -4 L-10 2 L-2 -8 L8 2 L24 -8 L30 -2', 'M-30 -4 L-14 4 L-2 -10 L10 4 L24 -10 L32 0'][Math.min(3, Math.floor(((pet.hatchTaps - 1) / (HATCH_TAPS - 1)) * 4))]}
              stroke="#8b7355"
              strokeWidth="2.5"
              fill="none"
              strokeLinejoin="round"
            />
          )}
        </g>
      ) : (
        <g className={`pp-pet${bounce ? ' bounce' : ''}`} transform={`translate(150 ${168 - 62 * s}) scale(${s})`}>
          <ellipse cx="0" cy="62" rx="44" ry="7" fill="rgba(0,0,0,0.15)" />
          <ellipse cx="-22" cy="54" rx="13" ry="8" fill={body} stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
          <ellipse cx="22" cy="54" rx="13" ry="8" fill={body} stroke="rgba(0,0,0,0.25)" strokeWidth="2" />
          {pet.stage >= 3 && (
            <g stroke="rgba(0,0,0,0.35)" strokeWidth="3" fill={body}>
              <path d="M-16 -50 Q-22 -72 -30 -76" fill="none" />
              <path d="M16 -50 Q22 -72 30 -76" fill="none" />
              <circle cx="-30" cy="-77" r="6" />
              <circle cx="30" cy="-77" r="6" />
            </g>
          )}
          <path d="M-50 10 Q-52 -58 0 -60 Q52 -58 50 10 Q50 58 0 58 Q-50 58 -50 10 Z" fill={body} stroke="rgba(0,0,0,0.25)" strokeWidth="3" />
          {pet.stage >= 2 && <path d="M-26 -50 Q-34 -66 -18 -60 Z M26 -50 Q34 -66 18 -60 Z" fill={body} stroke="rgba(0,0,0,0.25)" strokeWidth="2" />}
          <ellipse cx="0" cy="22" rx="28" ry="24" fill="#fff" opacity="0.35" />
          {pet.clean < 40 &&
            [
              [-30, 20],
              [24, -20],
              [30, 30],
              [-14, -34],
            ]
              .slice(0, pet.clean < 20 ? 4 : 2)
              .map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx="6" ry="4" fill="#8b6b3d" opacity="0.6" />)}
          {night ? (
            <g stroke="#1f2937" strokeWidth="3.5" fill="none" strokeLinecap="round">
              <path d="M-26 -12 Q-18 -6 -10 -12" />
              <path d="M10 -12 Q18 -6 26 -12" />
            </g>
          ) : (
            <g>
              <ellipse cx="-18" cy="-14" rx="9" ry="11" fill="#fff" />
              <ellipse cx="18" cy="-14" rx="9" ry="11" fill="#fff" />
              <circle cx="-16" cy="-12" r="5.5" fill="#1f2937" />
              <circle cx="20" cy="-12" r="5.5" fill="#1f2937" />
              <circle cx="-14" cy="-15" r="2" fill="#fff" />
              <circle cx="22" cy="-15" r="2" fill="#fff" />
              {m < 35 && (
                <g stroke="#1f2937" strokeWidth="3" strokeLinecap="round">
                  <path d="M-28 -30 L-10 -26" />
                  <path d="M28 -30 L10 -26" />
                </g>
              )}
            </g>
          )}
          <ellipse cx="-30" cy="4" rx="7" ry="4" fill={sick ? '#86efac' : '#fb7185'} opacity="0.55" />
          <ellipse cx="30" cy="4" rx="7" ry="4" fill={sick ? '#86efac' : '#fb7185'} opacity="0.55" />
          {night ? (
            <ellipse cx="0" cy="10" rx="5" ry="3" fill="#7f1d1d" opacity="0.6" />
          ) : m >= 65 ? (
            <path d="M-14 4 Q0 22 14 4 Z" fill="#7f1d1d" stroke="#1f2937" strokeWidth="2.5" strokeLinejoin="round" />
          ) : m >= 35 ? (
            <path d="M-10 8 Q0 12 10 8" stroke="#1f2937" strokeWidth="3" fill="none" strokeLinecap="round" />
          ) : (
            <path d="M-12 14 Q0 2 12 14" stroke="#1f2937" strokeWidth="3" fill="none" strokeLinecap="round" />
          )}
          {sick && !night && (
            <g transform="translate(34 -40) rotate(30)">
              <rect x="-3" y="-14" width="6" height="24" rx="3" fill="#fff" stroke="#64748b" strokeWidth="1.5" />
              <circle cx="0" cy="12" r="5" fill="#ef4444" />
            </g>
          )}
        </g>
      )}
      {night && pet.stage > 0 && (
        <g className="pp-zzz">
          <text x="196" y="96">
            z
          </text>
          <text x="210" y="80">
            z
          </text>
          <text x="226" y="62">
            Z
          </text>
        </g>
      )}
    </svg>
  );
}
