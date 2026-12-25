import { EYE_COLORS, HAIR_COLORS, SHIRT_COLORS, SKIN_TONES } from './engine';
import type { Face } from './engine';

/** Draws one original cartoon face from its features. */
export function FaceArt({ face, title }: { face: Face; title?: string }) {
  const skin = SKIN_TONES[face.skin];
  const hair = HAIR_COLORS[face.hair];
  const curls = [24, 30, 37, 45, 55, 63, 70, 76];
  return (
    <svg viewBox="0 0 100 120" className="ff-face" role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <rect x="2" y="2" width="96" height="116" rx="12" className="ff-bg" />
      {face.style === 'long' && <path d="M22 52 Q18 102 30 104 L70 104 Q82 102 78 52 Z" fill={hair} />}
      {face.style === 'curly' && [0, 1, 2, 3].map((k) => <circle key={k} cx={k < 2 ? 24 - k * 2 : 76 + (k - 2) * 2} cy={58 + (k % 2) * 12} r="8" fill={hair} />)}
      <path d="M15 120 Q15 92 50 90 Q85 92 85 120 Z" fill={SHIRT_COLORS[face.shirt]} />
      <rect x="43" y="76" width="14" height="16" fill={skin} />
      <circle cx="25" cy="58" r="6" fill={skin} />
      <circle cx="75" cy="58" r="6" fill={skin} />
      {face.earrings && (
        <>
          <circle cx="24" cy="66" r="2.6" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
          <circle cx="76" cy="66" r="2.6" fill="#facc15" stroke="#a16207" strokeWidth="0.8" />
        </>
      )}
      <ellipse cx="50" cy="55" rx="25" ry="28" fill={skin} />
      {face.beard && <path d="M26 58 Q29 88 50 88 Q71 88 74 58 Q67 77 50 77 Q33 77 26 58 Z" fill={hair} />}
      {face.style === 'short' && <path d="M25 54 Q23 25 50 24 Q77 25 75 54 Q71 37 50 35 Q29 37 25 54 Z" fill={hair} />}
      {face.style === 'long' && <path d="M24 56 Q22 24 50 23 Q78 24 76 56 Q72 36 56 34 Q48 40 34 38 Q27 44 24 56 Z" fill={hair} />}
      {face.style === 'curly' && curls.map((x, k) => <circle key={k} cx={x} cy={k === 0 || k === 7 ? 44 : k === 1 || k === 6 ? 34 : 28} r="8" fill={hair} />)}
      {face.style === 'bald' && <ellipse cx="42" cy="36" rx="8" ry="4" fill="#fff" opacity="0.25" />}
      {face.hat && (
        <>
          <path d="M24 42 Q25 16 50 15 Q75 16 76 42 Z" fill="#334155" />
          <path d="M24 41 L88 43 Q88 48 80 48 L24 46 Z" fill="#1e293b" />
        </>
      )}
      <path d="M35 46 Q40 43 45 46" stroke={face.style === 'bald' ? '#3f3f46' : hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M55 46 Q60 43 65 46" stroke={face.style === 'bald' ? '#3f3f46' : hair} strokeWidth="2.2" fill="none" strokeLinecap="round" />
      {[40, 60].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="54" rx="5" ry="4" fill="#fff" />
          <circle cx={x} cy="54" r="2.7" fill={EYE_COLORS[face.eyes]} />
          <circle cx={x} cy="54" r="1.2" fill="#111" />
        </g>
      ))}
      {face.glasses && (
        <g fill="none" stroke="#111827" strokeWidth="1.8">
          <circle cx="40" cy="54" r="8" />
          <circle cx="60" cy="54" r="8" />
          <path d="M48 54 L52 54" />
        </g>
      )}
      <path d="M50 58 L47 65 L52 65" stroke="rgba(0,0,0,0.35)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      {face.freckles &&
        [
          [36, 63],
          [39, 66],
          [33, 66],
          [64, 63],
          [61, 66],
          [67, 66],
        ].map(([x, y], k) => <circle key={k} cx={x} cy={y} r="1" fill="#8b4513" opacity="0.7" />)}
      {face.smile ? (
        <path d="M40 69 Q50 80 60 69 Z" fill="#fff" stroke="#9f1239" strokeWidth="1.6" strokeLinejoin="round" />
      ) : (
        <path d="M42 71 Q50 74 58 71" stroke="#9f1239" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}
