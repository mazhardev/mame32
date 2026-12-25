import { reportProgress } from '@/achievements/AchievementService';
import type { ArcadeSpec } from '../_shared/arcade/kit';
import { render } from './draw';
import { H, W, create, metres, totalScore, update } from './engine';
import type { State } from './engine';

export const spec: ArcadeSpec<State> = {
  width: W,
  height: H,
  create,
  update,
  render,
  hud: (s) => [
    { label: 'Score', value: totalScore(s) },
    { label: 'Distance', value: `${metres(s)} m` },
    { label: 'Gates', value: s.gates },
    { label: 'Hearts', value: '♥'.repeat(Math.max(0, s.hearts)) || '–' },
  ],
  result: (s) => ({
    score: totalScore(s),
    title: s.caught ? 'The snow beast caught you!' : 'Wiped out!',
    details: [
      { label: 'Distance', value: `${metres(s)} m` },
      { label: 'Gates passed', value: `${s.gates} of ${s.gates + s.gatesMissed}` },
      { label: 'Jumps', value: String(s.jumps) },
      { label: 'Crashes', value: String(s.crashes) },
    ],
  }),
  onEnd: (s) => {
    void reportProgress('ski-dash.km', metres(s));
    void reportProgress('ski-dash.three-km', metres(s));
    void reportProgress('ski-dash.gates', s.gates);
    void reportProgress('ski-dash.jumps', s.jumps);
    if (s.difficulty === 'hard') void reportProgress('ski-dash.hard', metres(s));
  },
  touch: { pad: 'horizontal', buttons: [{ action: 'action', label: 'Hop' }] },
  startHint: 'Steer with the arrow keys, the mouse or your finger. Point downhill to go fast, dodge trees and rocks, and hop with Space. The snow beast is coming…',
};
