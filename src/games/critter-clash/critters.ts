/** Critter Clash roster. Stats and skills are this game's own. */
export type Skill = 'none' | 'thorns' | 'sting' | 'snipe' | 'armor' | 'mend' | 'rally';

export interface Kind {
  id: string;
  name: string;
  icon: string;
  tier: 1 | 2 | 3;
  atk: number;
  hp: number;
  skill: Skill;
  about: string;
}

export const KINDS: Kind[] = [
  { id: 'ant', name: 'Ant', icon: '🐜', tier: 1, atk: 2, hp: 2, skill: 'none', about: 'Small but plucky.' },
  { id: 'snail', name: 'Snail', icon: '🐌', tier: 1, atk: 1, hp: 5, skill: 'none', about: 'Slow and tough.' },
  { id: 'bee', name: 'Bee', icon: '🐝', tier: 1, atk: 2, hp: 1, skill: 'sting', about: 'Stings the front foe for 2 when it falls.' },
  { id: 'frog', name: 'Frog', icon: '🐸', tier: 1, atk: 2, hp: 3, skill: 'snipe', about: 'At the start, hits the last foe for 2.' },
  { id: 'hedgehog', name: 'Hedgehog', icon: '🦔', tier: 2, atk: 2, hp: 4, skill: 'thorns', about: 'Hurts any attacker for 2.' },
  { id: 'turtle', name: 'Turtle', icon: '🐢', tier: 2, atk: 2, hp: 6, skill: 'armor', about: 'Takes 1 less from every hit.' },
  { id: 'owl', name: 'Owl', icon: '🦉', tier: 2, atk: 3, hp: 3, skill: 'mend', about: 'At the start, gives the critter in front +3 HP.' },
  { id: 'fox', name: 'Fox', icon: '🦊', tier: 2, atk: 4, hp: 3, skill: 'rally', about: 'At the start, gives every friend behind it +1 attack.' },
  { id: 'bear', name: 'Bear', icon: '🐻', tier: 3, atk: 6, hp: 7, skill: 'none', about: 'Big and strong.' },
  { id: 'croc', name: 'Croc', icon: '🐊', tier: 3, atk: 8, hp: 4, skill: 'armor', about: 'Hard skin: takes 1 less from every hit.' },
  { id: 'rhino', name: 'Rhino', icon: '🦏', tier: 3, atk: 5, hp: 10, skill: 'thorns', about: 'Hurts any attacker for 2.' },
];

export const kind = (id: string) => KINDS.find((k) => k.id === id) as Kind;
