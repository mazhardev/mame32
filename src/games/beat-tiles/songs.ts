/**
 * Beat Tiles songs. Notes index a C major scale from C4 (0) to B5 (13). Each entry is a note,
 * or [note, beats] for a longer one. The first six are traditional tunes in the public domain;
 * the last two were written for this game.
 */
export type Note = number | [number, number];

export interface Song {
  title: string;
  bpm: number;
  notes: Note[];
}

const up = (notes: Note[], by: number): Note[] => notes.map((n) => (Array.isArray(n) ? [n[0] + by, n[1]] : n + by));

export const SONGS: Song[] = [
  {
    title: 'Twinkle Star',
    bpm: 92,
    notes: up([0, 0, 4, 4, 5, 5, [4, 2], 3, 3, 2, 2, 1, 1, [0, 2], 4, 4, 3, 3, 2, 2, [1, 2], 4, 4, 3, 3, 2, 2, [1, 2], 0, 0, 4, 4, 5, 5, [4, 2], 3, 3, 2, 2, 1, 1, [0, 2]], 3),
  },
  {
    title: "Mary's Lamb",
    bpm: 104,
    notes: up([2, 1, 0, 1, 2, 2, [2, 2], 1, 1, [1, 2], 2, 4, [4, 2], 2, 1, 0, 1, 2, 2, 2, 2, 1, 1, 2, 1, [0, 2]], 4),
  },
  {
    title: 'Ode to Joy',
    bpm: 112,
    notes: up([2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, [2, 1.5], [1, 0.5], [1, 2], 2, 2, 3, 4, 4, 3, 2, 1, 0, 0, 1, 2, [1, 1.5], [0, 0.5], [0, 2]], 4),
  },
  {
    title: 'Brother John',
    bpm: 118,
    notes: [7, 8, 9, 7, 7, 8, 9, 7, 9, 10, [11, 2], 9, 10, [11, 2], [11, 0.5], [12, 0.5], [11, 0.5], [10, 0.5], 9, 7, [11, 0.5], [12, 0.5], [11, 0.5], [10, 0.5], 9, 7, 7, 4, [7, 2], 7, 4, [7, 2]],
  },
  {
    title: 'Lightly Row',
    bpm: 126,
    notes: up([4, 2, [2, 2], 3, 1, [1, 2], 0, 1, 2, 3, 4, 4, [4, 2], 4, 2, [2, 2], 3, 1, [1, 2], 0, 2, 4, 4, [0, 4]], 3),
  },
  {
    title: 'Sleigh Bells',
    bpm: 134,
    notes: [9, 9, [9, 2], 9, 9, [9, 2], 9, 11, 7, 8, [9, 4], 10, 10, 10, 10, 10, 9, 9, 9, 9, 8, 8, 9, [8, 2], [11, 2]],
  },
  {
    title: 'Neon Drift',
    bpm: 142,
    notes: [7, 9, 11, 9, 12, 11, 9, 7, 8, 9, 10, 9, 8, 7, [6, 2], 7, 9, 11, 12, 13, 12, 11, 9, 10, 9, 8, 6, [7, 2], 4, 7, 9, 7, 11, 9, 7, 4, 5, 7, 9, 12, [11, 2], [7, 2]],
  },
  {
    title: 'Last Light',
    bpm: 150,
    notes: [4, 6, 7, 9, 7, 6, 4, 2, 4, 6, 7, 9, 11, 9, [7, 2], 9, 11, 12, 11, 9, 7, 6, 4, 6, 7, 9, 7, 6, 4, [2, 2], 7, 7, 9, 11, 12, 12, 11, 9, 7, 9, 11, 13, 12, 11, 9, [7, 4]],
  },
];
