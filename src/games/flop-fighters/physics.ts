import { Box, Circle, Edge, RevoluteJoint, World } from 'planck';
import type { Body, Contact } from 'planck';

/**
 * Flop Fighters physics on top of planck.js. Each fighter is a ragdoll of
 * ten bodies held together by limited hinges. A hidden "spine" force keeps
 * the hips at standing height and the chest upright while a foot is near the
 * floor, which gives the wobbly, floppy stance. Metres, y pointing up.
 */

export const STEP = 1 / 60;
export const ARENA_W = 12;
export const ARENA_H = 8;
export const HIP_HEIGHT = 1.12;

export type Part = 'head' | 'torso' | 'upperL' | 'lowerL' | 'upperR' | 'lowerR' | 'thighL' | 'shinL' | 'thighR' | 'shinR';

export interface PartData {
  fighter: number;
  part: Part;
}

export interface Ragdoll {
  index: number;
  bodies: Record<Part, Body>;
  /** Which way the fighter faces: 1 right, -1 left. */
  facing: 1 | -1;
}

export interface Hit {
  /** Who was hit, who hit, and how hard (approach speed in m/s). */
  victim: number;
  attacker: number;
  part: Part;
  by: Part;
  speed: number;
  x: number;
  y: number;
}

const ATTACK: Part[] = ['lowerL', 'lowerR', 'shinL', 'shinR'];
const TARGET: Part[] = ['head', 'torso'];

/** Shape sizes: half width and half height of each box (or radius for the head). */
const SIZE: Record<Exclude<Part, 'head'>, [number, number]> = {
  torso: [0.2, 0.42],
  upperL: [0.07, 0.24],
  lowerL: [0.065, 0.24],
  upperR: [0.07, 0.24],
  lowerR: [0.065, 0.24],
  thighL: [0.09, 0.27],
  shinL: [0.08, 0.27],
  thighR: [0.09, 0.27],
  shinR: [0.08, 0.27],
};
export const HEAD_R = 0.24;

export function partSize(p: Part): [number, number] {
  return p === 'head' ? [HEAD_R, HEAD_R] : SIZE[p];
}

export function makeWorld(): { world: World; hits: Hit[] } {
  const world = new World({ gravity: { x: 0, y: -10 } });
  const ground = world.createBody();
  ground.createFixture({ shape: new Edge({ x: -1, y: 0 }, { x: ARENA_W + 1, y: 0 }), friction: 0.9 });
  ground.createFixture({ shape: new Edge({ x: 0, y: 0 }, { x: 0, y: ARENA_H * 2 }) });
  ground.createFixture({ shape: new Edge({ x: ARENA_W, y: 0 }, { x: ARENA_W, y: ARENA_H * 2 }) });
  const hits: Hit[] = [];
  world.on('begin-contact', (c: Contact) => {
    const a = c.getFixtureA().getBody();
    const b = c.getFixtureB().getBody();
    const da = a.getUserData() as PartData | null;
    const db = b.getUserData() as PartData | null;
    if (!da || !db || da.fighter === db.fighter) return;
    const pairs: [Body, PartData, Body, PartData][] = [
      [a, da, b, db],
      [b, db, a, da],
    ];
    const wm = c.getWorldManifold(null);
    const pt = wm && wm.pointCount > 0 ? wm.points[0] : a.getPosition();
    for (const [atkBody, atk, vicBody, vic] of pairs) {
      if (!ATTACK.includes(atk.part) || !TARGET.includes(vic.part)) continue;
      const va = atkBody.getLinearVelocityFromWorldPoint(pt);
      const vb = vicBody.getLinearVelocityFromWorldPoint(pt);
      const speed = Math.hypot(va.x - vb.x, va.y - vb.y);
      hits.push({ victim: vic.fighter, attacker: atk.fighter, part: vic.part, by: atk.part, speed, x: pt.x, y: pt.y });
    }
  });
  return { world, hits };
}

export function makeRagdoll(world: World, index: number, x: number, facing: 1 | -1): Ragdoll {
  const group = -(index + 1);
  const hip = HIP_HEIGHT;
  const make = (part: Part, px: number, py: number, density: number): Body => {
    const body = world.createBody({ type: 'dynamic', position: { x: px, y: py }, angularDamping: 2, linearDamping: 0.1 });
    const shape = part === 'head' ? new Circle(HEAD_R) : new Box(SIZE[part][0], SIZE[part][1]);
    body.createFixture({ shape, density, friction: 0.7, restitution: 0.05, filterGroupIndex: group });
    body.setUserData({ fighter: index, part } satisfies PartData);
    return body;
  };
  const tH = SIZE.torso[1];
  const torsoY = hip + tH;
  const shoulderY = torsoY + tH - 0.08;
  const b: Record<Part, Body> = {
    torso: make('torso', x, torsoY, 1.4),
    head: make('head', x, torsoY + tH + HEAD_R + 0.02, 0.9),
    upperL: make('upperL', x - 0.05, shoulderY - 0.24, 0.8),
    lowerL: make('lowerL', x - 0.05, shoulderY - 0.72, 0.8),
    upperR: make('upperR', x + 0.05, shoulderY - 0.24, 0.8),
    lowerR: make('lowerR', x + 0.05, shoulderY - 0.72, 0.8),
    thighL: make('thighL', x - 0.08, hip - 0.27, 1),
    shinL: make('shinL', x - 0.08, hip - 0.81, 1),
    thighR: make('thighR', x + 0.08, hip - 0.27, 1),
    shinR: make('shinR', x + 0.08, hip - 0.81, 1),
  };
  const hinge = (a: Body, c: Body, ax: number, ay: number, lo: number, hi: number) =>
    world.createJoint(new RevoluteJoint({ enableLimit: true, lowerAngle: lo, upperAngle: hi }, a, c, { x: ax, y: ay }));
  hinge(b.torso, b.head, x, torsoY + tH, -0.5, 0.5);
  hinge(b.torso, b.upperL, x - 0.05, shoulderY, -3, 3);
  hinge(b.upperL, b.lowerL, x - 0.05, shoulderY - 0.48, -2.6, 0.1);
  hinge(b.torso, b.upperR, x + 0.05, shoulderY, -3, 3);
  hinge(b.upperR, b.lowerR, x + 0.05, shoulderY - 0.48, -2.6, 0.1);
  hinge(b.torso, b.thighL, x - 0.08, hip, -1.6, 1.6);
  hinge(b.thighL, b.shinL, x - 0.08, hip - 0.54, -0.1, 2.2);
  hinge(b.torso, b.thighR, x + 0.08, hip, -1.6, 1.6);
  hinge(b.thighR, b.shinR, x + 0.08, hip - 0.54, -0.1, 2.2);
  return { index, bodies: b, facing };
}

/** The lowest point of either foot. */
export function footHeight(r: Ragdoll): number {
  const end = (shin: Body) => {
    const p = shin.getWorldPoint({ x: 0, y: -SIZE.shinL[1] });
    return p.y;
  };
  return Math.min(end(r.bodies.shinL), end(r.bodies.shinR));
}

export const grounded = (r: Ragdoll) => footHeight(r) < 0.18;

/**
 * Keeps a fighter on its feet: lifts the hips toward standing height and
 * turns the chest upright, unless it is knocked silly (`stun` > 0).
 */
export function balance(r: Ragdoll, stun: number) {
  const t = r.bodies.torso;
  const mass = Object.values(r.bodies).reduce((m, bd) => m + bd.getMass(), 0);
  const strength = stun > 0 ? 0.15 : 1;
  // Upright torque (a damped spring on the chest's angle).
  const ang = t.getAngle();
  t.applyTorque((-ang * 30 - t.getAngularVelocity() * 4) * strength, true);
  r.bodies.head.applyTorque((-r.bodies.head.getAngle() * 0.6 - r.bodies.head.getAngularVelocity() * 0.05) * strength, true);
  if (footHeight(r) < 0.5) {
    const hipY = t.getPosition().y - SIZE.torso[1];
    const lift = (HIP_HEIGHT - hipY) * mass * 40 - t.getLinearVelocity().y * mass * 6;
    t.applyForceToCenter({ x: 0, y: Math.max(0, mass * 10 * 0.92 + lift) * strength }, true);
  }
  // Legs swing back under the hips.
  for (const leg of ['thighL', 'thighR', 'shinL', 'shinR'] as const) {
    const lb = r.bodies[leg];
    lb.applyTorque((-lb.getAngle() * 1.2 - lb.getAngularVelocity() * 0.08) * strength, true);
  }
  for (const arm of ['upperL', 'upperR'] as const) {
    const ab = r.bodies[arm];
    // Arms hang forward, ready to swing.
    const rest = 0.5 * r.facing;
    ab.applyTorque(((rest - ab.getAngle()) * 0.3 - ab.getAngularVelocity() * 0.03) * strength, true);
  }
}

export function walk(r: Ragdoll, dir: number) {
  const t = r.bodies.torso;
  const v = t.getLinearVelocity();
  const target = dir * 3.2;
  t.applyForceToCenter({ x: (target - v.x) * 14, y: 0 }, true);
}

export function jump(r: Ragdoll) {
  for (const bd of Object.values(r.bodies)) bd.setLinearVelocity({ x: bd.getLinearVelocity().x, y: 6.2 });
}

/** Swings the front arm's fist at a point. */
export function punch(r: Ragdoll, tx: number, ty: number, power = 1) {
  const fist = r.facing > 0 ? r.bodies.lowerR : r.bodies.lowerL;
  const up = r.facing > 0 ? r.bodies.upperR : r.bodies.upperL;
  const p = fist.getPosition();
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const k = 0.55 * power;
  fist.applyLinearImpulse({ x: (dx / d) * k, y: (dy / d) * k + 0.1 }, fist.getWorldCenter(), true);
  up.applyLinearImpulse({ x: (dx / d) * k * 0.5, y: (dy / d) * k * 0.5 }, up.getWorldCenter(), true);
}

/** Swings the front leg out at a point. */
export function kick(r: Ragdoll, tx: number, ty: number, power = 1) {
  const shin = r.facing > 0 ? r.bodies.shinR : r.bodies.shinL;
  const thigh = r.facing > 0 ? r.bodies.thighR : r.bodies.thighL;
  const p = shin.getPosition();
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy) || 1;
  const k = 0.9 * power;
  shin.applyLinearImpulse({ x: (dx / d) * k, y: (dy / d) * k + 0.3 }, shin.getWorldCenter(), true);
  thigh.applyLinearImpulse({ x: (dx / d) * k * 0.5, y: 0.15 }, thigh.getWorldCenter(), true);
}

export function removeRagdoll(world: World, r: Ragdoll) {
  for (const bd of Object.values(r.bodies)) world.destroyBody(bd);
}
