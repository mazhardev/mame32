/** Line Logic levels: where the ball hangs, where the cup sits, walls, spikes and a known good drawing. */
export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface LogicLevel {
  name: string;
  ball: { x: number; y: number };
  cup: { x: number; y: number; w: number; h: number };
  walls: Seg[];
  spikes: Seg[];
  /** A drawing that works: one polyline per stroke. */
  solution: [number, number][][];
}

const seg = (x1: number, y1: number, x2: number, y2: number): Seg => ({ x1, y1, x2, y2 });
const box = (x: number, y: number, w: number, h: number): Seg[] => [seg(x, y, x + w, y), seg(x + w, y, x + w, y + h), seg(x + w, y + h, x, y + h), seg(x, y + h, x, y)];
const floorSpikes = (from: number, to: number, y = 590): Seg[] => [seg(from, y, to, y)];

export const LEVELS: LogicLevel[] = [
  { name: 'First ramp', ball: { x: 70, y: 110 }, cup: { x: 280, y: 470, w: 76, h: 52 }, walls: [], spikes: [], solution: [[[40, 160], [250, 380]]] },
  { name: 'Other way', ball: { x: 290, y: 110 }, cup: { x: 4, y: 470, w: 76, h: 52 }, walls: [], spikes: [], solution: [[[320, 160], [110, 380]]] },
  { name: 'Over the wall', ball: { x: 60, y: 100 }, cup: { x: 280, y: 480, w: 76, h: 52 }, walls: [seg(190, 300, 190, 600)], spikes: [], solution: [[[30, 150], [215, 280]]] },
  { name: 'Zigzag', ball: { x: 80, y: 90 }, cup: { x: 24, y: 470, w: 76, h: 52 }, walls: [], spikes: [], solution: [[[50, 130], [250, 230]], [[335, 255], [130, 400]]] },
  { name: 'On a pillar', ball: { x: 60, y: 90 }, cup: { x: 250, y: 330, w: 76, h: 52 }, walls: box(262, 382, 52, 218), spikes: floorSpikes(0, 360, 585), solution: [[[30, 140], [262, 300]]] },
  { name: 'Mind the gap', ball: { x: 40, y: 150 }, cup: { x: 268, y: 250, w: 76, h: 52 }, walls: [seg(0, 175, 120, 205), ...box(258, 302, 102, 20)], spikes: floorSpikes(0, 360, 585), solution: [[[118, 208], [282, 236]]] },
  { name: 'Long way round', ball: { x: 300, y: 90 }, cup: { x: 280, y: 500, w: 76, h: 52 }, walls: [seg(200, 200, 360, 200)], spikes: [], solution: [[[335, 130], [150, 190]], [[10, 290], [290, 440]]] },
  { name: 'Block in the way', ball: { x: 300, y: 80 }, cup: { x: 40, y: 480, w: 76, h: 52 }, walls: box(120, 230, 110, 80), spikes: [], solution: [[[330, 120], [100, 215]], [[60, 320], [100, 420]]] },
  { name: 'Spiky shelf', ball: { x: 180, y: 70 }, cup: { x: 260, y: 470, w: 76, h: 52 }, walls: [], spikes: [seg(120, 300, 240, 300)], solution: [[[120, 110], [330, 250]]] },
  { name: 'Narrow door', ball: { x: 50, y: 180 }, cup: { x: 280, y: 480, w: 76, h: 52 }, walls: [seg(170, 0, 170, 300), seg(170, 390, 170, 600)], spikes: floorSpikes(0, 270, 585), solution: [[[20, 240], [230, 372]]] },
  { name: 'Switchbacks', ball: { x: 60, y: 70 }, cup: { x: 270, y: 500, w: 76, h: 52 }, walls: [], spikes: floorSpikes(0, 260, 588), solution: [[[30, 110], [270, 180]], [[330, 200], [90, 290]], [[30, 320], [280, 430]]] },
  { name: 'Last drop', ball: { x: 320, y: 70 }, cup: { x: 280, y: 500, w: 76, h: 52 }, walls: [seg(40, 250, 360, 250)], spikes: [...floorSpikes(0, 280, 588), seg(0, 400, 90, 400)], solution: [[[350, 110], [60, 235]], [[20, 300], [265, 430]]] },
];
