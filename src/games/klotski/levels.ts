/**
 * Level packs. Layouts are 4 × 5; see engine.ts for the letters. `par` is the
 * fewest one-square slides, checked by the solver in the tests. The last Hard
 * level is the traditional Huarong Dao opening known in English as
 * "Forget-me-not".
 */
export interface LevelDef {
  name: string;
  rows: string[];
  par: number;
}

export const LEVEL_PACKS: Record<'easy' | 'normal' | 'hard', LevelDef[]> = {
  easy: [
    { name: 'First Steps', rows: ['HHSS', '.BBV', 'VBBV', 'VV.V', '.VSV'], par: 9 },
    { name: 'Side Door', rows: ['HH.S', 'VBBV', 'VBBV', '.VSV', '.VSV'], par: 14 },
    { name: 'Low Shelf', rows: ['VSHH', 'V.BB', 'SSBB', '.VVV', '.VVV'], par: 15 },
    { name: 'Corner Room', rows: ['HH.S', 'VBB.', 'VBBS', 'VSSV', 'VS.V'], par: 16 },
    { name: 'Stair Well', rows: ['..HH', '.VBB', 'SVBB', 'VSVV', 'VSVV'], par: 17 },
    { name: 'Long Walk', rows: ['HH..', 'BBVS', 'BBVS', 'SVV.', 'SVVS'], par: 22 },
  ],
  normal: [
    { name: 'Tight Fit', rows: ['BBHH', 'BBVS', '.SVV', 'VV.V', 'VVSS'], par: 38 },
    { name: 'Pillars', rows: ['BBHH', 'BBVV', '.SVV', 'SSVV', 'S.VV'], par: 45 },
    { name: 'Gatehouse', rows: ['.VHH', 'SVBB', '.VBB', 'VVVS', 'VSVS'], par: 47 },
    { name: 'Guards', rows: ['VSHH', 'VBBV', 'VBBV', 'VSVS', '..VS'], par: 49 },
    { name: 'Crowded Hall', rows: ['S.BB', '.SBB', 'VSVV', 'VVVV', 'SVHH'], par: 64 },
    { name: 'Back Corner', rows: ['BB.V', 'BBSV', 'VSSV', 'VVSV', '.VHH'], par: 65 },
  ],
  hard: [
    { name: 'Watchtower', rows: ['BBS.', 'BBS.', 'VSVV', 'VVVV', 'SVHH'], par: 77 },
    { name: 'Bricked In', rows: ['VSBB', 'VSBB', '..HH', 'SVHH', 'SVHH'], par: 81 },
    { name: 'Maze of Posts', rows: ['BBVS', 'BBVS', 'SV.V', '.VVV', 'HHVS'], par: 97 },
    { name: 'Deep Vault', rows: ['BBVV', 'BBVV', 'VSS.', 'VHHV', 'S.SV'], par: 102 },
    { name: 'Wall of Planks', rows: ['BBSV', 'BBSV', 'V.S.', 'VSHH', 'HHHH'], par: 113 },
    { name: 'Forget-me-not', rows: ['VBBV', 'VBBV', 'VHHV', 'VSSV', 'S..S'], par: 116 },
  ],
};
