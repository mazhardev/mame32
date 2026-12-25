/**
 * Level packs. `par` is the fewest rolls that solve the level, checked by
 * the breadth-first solver in the tests. See engine.ts for the map key.
 */
export interface LevelDef {
  rows: string[];
  par: number;
}

export const LEVEL_PACKS: Record<'easy' | 'normal' | 'hard', LevelDef[]> = {
  easy: [
    { rows: ['oooooo', 'oSoooooo', 'oooooooG'], par: 5 },
    { rows: ['ooooooo', 'oSoooooo', 'ooo  ooo', '     oGo', '     ooo'], par: 9 },
    { rows: ['    ooo', '    ooo', '  ooooo', 'GSoooo', '    o'], par: 12 },
    { rows: ['oooo', 'oooo', 'oo G', 'oo o', 'oSo', 'ooo'], par: 13 },
    { rows: ['    foo', 'oofooff', 'o   ooo', 'o  Go o', 'S  oo', '   fo'], par: 14 },
    { rows: ['     oo1', ' Gooooo1', ' o     1', 'oS     o', ' ooaoooo', ' ooooooo'], par: 15 },
  ],
  normal: [
    { rows: ['ofoooo', 'oooS fo', 'ooo1 ao', ' oo11fo', '    ooG'], par: 15 },
    { rows: ['      oooG', '      f of', ' oS   foof', '  oof o111', '  ofooff', 'ofo', 'ooa'], par: 16 },
    { rows: ['ofo', 'ooo', 'ofoS', 'o f', '  o', ' oof     ff', ' oof  Gfoff', ' oooofoofoo'], par: 19 },
    { rows: [' ooo fooof', ' Sffoofo111', 'fo        f', ' oao      o', 'ooff    ooo', '       Goo'], par: 19 },
    { rows: ['oofSo', 'o        ofo', 'f       oooo', 'o ooo o ooGf', 'ffoooooooooo', 'fof     oof'], par: 20 },
  ],
  hard: [
    { rows: ['ffooo', 'ooSfo', '  afo', 'of  o', 'ofooo', 'o1oo', 'fooo', 'o1oG'], par: 21 },
    { rows: ['  oooofo', 'oooafofooffo', 'ooS  f     o', '  oofo    ff', '  ofoo   ffo', '         fooo', '         Goff', '         11', '         o1'], par: 23 },
    { rows: ['     fa', '     offo', '     oooof', '      o oG', '     ff  o', 'Soooffo oo', '  o  ooo1oo', '      f 11o'], par: 30 },
    { rows: ['    oooooofoo', 'oofoao      o', 'oooS        o', 'fof      oooo', 'ooo      o', '    oooof1of', '    f  f 1ff', '    o    1f', ' Gffo'], par: 30 },
    { rows: ['oof', 'fo        G', 'oof       o', ' ooo  ooooo', ' a Sooofofofo', ' o o11o   ooo', ' fooo1', ' fooo'], par: 32 },
  ],
};
