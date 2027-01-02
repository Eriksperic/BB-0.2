// The way down and what is at the bottom: a track through rock, lit by torches, and an open cave with still water in it.
// A space like those of the house (see space.js), but made by itself: nothing in it is square. The cave's floor is y = 0, its
// middle the origin; the track comes in from the south, stops at z = 9, and goes on past the rock and out to the north, further
// down, to what is in deep.js.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { DustMotes } from '../ps1/motes.js';
import { Shaper, lerp, rand, smooth, dim, PI, TAU } from '../props/shapes.js';
import { buildProp } from '../props/index.js';
import { lump } from '../props/mine.js';
import { ARRIVAL, DEEP, buildDeep } from './deep.js';

const WAY = [[-40, 40, 42], [-35, 39, 52], [-20, 36, 56], [-8, 33, 45], [-6, 30, 31], [-12, 27, 19], [-23, 23, 15], [-32, 19, 24], [-31, 15, 37], [-21, 11, 45], [-10, 6.5, 42], [-2.5, 2.8, 33], [0, 0.5, 22], [0, 0, 15], [0, 0, 9]];
const ON = [[0, 0, 9], [0.15, 0, 5.5], [1.2, 0, 1], [2, 0, -4], [2.5, 0, -9], [3.3, -0.15, -14.6], [4.6, -1.8, -20.5], [10, -5.5, -28], [20, -10, -32], [28, -15, -40], [27, -19.5, -51], [17, -23, -59], [7, -26, -66]]; // and then ARRIVAL, see deep.js
const EXIT = 12; // which cell of the wall it leaves by
const RADIUS = 15, HEIGHT = 9, CELLS = 28, MOUTH = 3.3;
export const ROCK_AT = [-0.6, -7.5], ROCK_HIGH = 0.5; // the flat rock somebody is sitting on
/** Pools: x, z, and how far they reach along x and z. */
const POOLS = [[7.4, 0.5, 3.5, 4.6], [-7.4, -2.5, 2.7, 3.6]];
const POOL_Y = 0.02, LAMPS = 4, TORCH_REACH = 9.5;

/** The track: point(s), and the frame there, s in metres from the top. */
export function railway(way = WAY) {
  const curve = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); curve.arcLengthDivisions = 600;
  const length = curve.getLength(), Y = new THREE.Vector3(0, 1, 0);
  return { length, at(s, out = {}) { const u = Math.min(1, Math.max(0, s / length)); out.p = curve.getPointAt(u, out.p ?? new THREE.Vector3()); out.t = curve.getTangentAt(u, out.t ?? new THREE.Vector3()); out.r = (out.r ?? new THREE.Vector3()).crossVectors(out.t, Y).normalize(); out.u = (out.u ?? new THREE.Vector3()).crossVectors(out.r, out.t); return out; } };
}

const bump = (a, s) => 0.16 * Math.sin(a * 3 + s * 0.9) + 0.13 * Math.sin(a * 5 - s * 1.7) + 0.1 * Math.sin(a * 2 + s * 2.9);

const PIECE = 12;
/** Rock round the track, from `start` to `end` metres along it. */
function tunnel(rig, rail, group, start, end) {
  const n = Math.ceil((end - start) / PIECE), SIDES = 10, f = {};
  for (let k = 0; k < n; k++) {
    const b = new Shaper(rig), s0 = lerp(start, end, k / n), s1 = lerp(start, end, (k + 1) / n);
    b.surf(SIDES, 9, (u, v) => { const s = lerp(s0, s1, v), a = u * TAU, { p, r, u: up } = rail.at(s, f), q = 1 + bump(a, s) * 0.7, x = Math.cos(a) * 1.95 * q, y = Math.max(-0.02, 1.25 + Math.sin(a) * 1.75 * q); return [p.x + r.x * x + up.x * y, p.y + r.y * x + up.y * y, p.z + r.z * x + up.z * y]; }, { tex: 'cave_rock', w: 11, h: PIECE, color: (u, v) => dim(0x94847c, 0.8 + 0.35 * rand(Math.round(u * SIDES) % SIDES + Math.round(v * 9) * 7 + k * 3)) });
    group.add(still(b.done({ name: 'tunnel' })));
  }
}

/** Rails and sleepers. */
function lay(rig, rail, group, start = 0, stop = rail.length) {
  const f = {};
  for (let s = start; s < stop - 0.01; s += PIECE) {
    const b = new Shaper(rig), to = Math.min(stop, s + PIECE), pts = [-1, 1].map((e) => Array.from({ length: 9 }, (_, i) => { const { p, r, u } = rail.at(lerp(s, to, i / 8), f); return [p.x + r.x * e * 0.34 + u.x * 0.09, p.y + r.y * e * 0.34 + u.y * 0.09, p.z + r.z * e * 0.34 + u.z * 0.09]; }));
    for (const p of pts) b.tube(p, 0.035, { sides: 4, caps: false, color: 0xa09890 });
    for (let q = s + 0.4; q < to; q += 0.95) { const { p, t } = rail.at(q, f); b.box({ size: [1.1, 0.06, 0.17], at: [p.x, p.y, p.z], rot: [0, Math.atan2(t.x, t.z), 0], faces: 'xXYzZ', tex: 'pine_boards', color: dim(0x80604a, 0.8 + rand(q) * 0.3) }); }
    group.add(still(b.done({ name: 'track' })));
  }
}

const still = (g) => { g.matrixAutoUpdate = false; g.updateMatrix(); return g; };
const wallAt = (u, e) => { const a = u * TAU + PI / CELLS, i = Math.round(u * CELLS) % CELLS, j = Math.round(e * 20), k = 1 + 0.13 * (rand(i * 7 + j * 31) - 0.5) + 0.06 * Math.sin(a * 5), r = RADIUS * Math.cos(e) ** 0.55 * k; return [Math.sin(a) * r, HEIGHT * Math.sin(e) * (1 + 0.1 * (rand(i * 3 + j * 17) - 0.5) * (e < 1.5 ? 1 : 0)), Math.cos(a) * r]; };

/** Hanging and standing stone. Returns the tips that are over water. */
function teeth(b, colliders, clear) {
  const tips = [];
  for (let i = 0; i < 46; i++) {
    const a = rand(i * 3) * TAU, d = RADIUS * 0.9 * Math.sqrt(rand(i * 3 + 1)), pool = i < 10 ? POOLS[i % 2] : null, x = pool ? pool[0] + Math.sin(a) * pool[2] * 0.6 * rand(i + 77) : Math.sin(a) * d, z = pool ? pool[1] + Math.cos(a) * pool[3] * 0.6 * rand(i + 99) : Math.cos(a) * d;
    const top = HEIGHT * Math.sqrt(Math.max(0.05, 1 - (Math.hypot(x, z) / RADIUS) ** 2.6)) + 0.5, h = 1.2 + 2.6 * rand(i + 200), r = 0.16 + h * 0.1, tone = dim(0x8c8890, 0.8 + 0.4 * rand(i + 5));
    b.lathe([[0, top - h], [r * 0.25, top - h * 0.7], [r * 0.6, top - h * 0.3], [r * 1.5, top]], { sides: 6, at: [x, 0, z], phase: i, tex: 'cave_rock', color: tone });
    if (pool) tips.push([x, top - h, z]);
    else if (i % 2 && Math.hypot(x, z) > 7 && clear(x, z) && POOLS.every(([px, pz, rx, rz]) => ((x - px) / rx) ** 2 + ((z - pz) / rz) ** 2 > 1.2)) { const q = h * 0.45; b.lathe([[r * 1.7, -0.05], [r * 1.1, q * 0.3], [r * 0.5, q * 0.75], [0, q]], { sides: 6, at: [x, 0, z], phase: i, tex: 'cave_rock', color: tone }); colliders.push({ minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, id: `tooth_${i}` }); }
  }
  return tips;
}

export function buildCave() {
  const rig = new LightRig({ ambient: 0x3c4250, fogColor: 0x0a0c14, fogNear: 9, fogFar: 42 }), group = new THREE.Group(), rail = railway(), colliders = [], animated = []; group.name = 'dream_cave';
  const lamps = Array.from({ length: LAMPS }, (_, i) => rig.addLight({ id: `torch_${i}`, position: [0, -99, 0], color: 0xff9848, intensity: 0, radius: TORCH_REACH }));
  const shaft = rig.addLight({ id: 'shaft', position: [ROCK_AT[0] + 1.3, 4.6, ROCK_AT[1] + 3.2], color: 0xb4d0f0, intensity: 3, radius: 10 }), water = rig.addLight({ id: 'water', position: [6, 1, 0], color: 0x48a8c0, intensity: 0.9, radius: 8 });
  const on = railway([...ON, ...ARRIVAL.map(([x, y, z]) => [x + DEEP[0], y + DEEP[1], z + DEEP[2]])]), f = {}, where = (rail, test) => { let s = 0; while (s < rail.length && !test(rail.at(s, f).p)) s += 0.25; return s; };
  const out = where(on, (p) => p.z < -13.8), end = where(on, (p) => p.z < DEEP[2] + ARRIVAL[0][2] - 3);
  const upper = new THREE.Group(), lower = new THREE.Group(); group.add(upper, lower); // the way down and the cave; the way further down
  tunnel(rig, rail, upper, 0, rail.length - 5.2); lay(rig, rail, upper); tunnel(rig, on, lower, out, end); lay(rig, on, lower, 0, end);
  const deep = buildDeep(on, end); group.add(deep.group); lay(deep.rig, on, lower, end);
  const sky = rig.addLight({ id: 'sky', position: deep.rig.light('high').position.toArray(), color: 0xfff0d0, intensity: 0, radius: 230 }); // for the cart, once it is out in the open

  const b = new Shaper(rig), low = Math.asin(MOUTH / HEIGHT), stone = (u, v) => dim(0x7c7880, 0.8 + 0.35 * rand(Math.round(u * 91) + Math.round(v * 13) * 5));
  // the side you come in by is open, up to a little over the tunnel
  for (let i = 0; i < CELLS - 1; i++) if (i !== EXIT) b.surf(1, 2, (u, v) => wallAt((i + 1 - u) / CELLS, v * low), { tex: 'cave_rock', w: 3.4, h: MOUTH, color: stone(i / CELLS, 0.1) });
  b.surf(CELLS, 6, (u, v) => wallAt(1 - u, lerp(low, PI / 2, v)), { tex: 'cave_rock', w: 50, h: 18, color: stone });
  b.surf(22, 10, (u, v) => { const a = u * TAU, r = (RADIUS + 1.2) * (1 - v); return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, { tex: 'cave_rock', w: 40, h: 16, color: (u, v) => dim(0x847c7c, 0.75 + 0.4 * rand(Math.round(u * 22) % 22 + Math.round(v * 10) * 23)) });
  for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; lump(b, [Math.cos(a) * 2.1, 0.2 + Math.sin(a) * 2.9, RADIUS - 0.9], 0.75, i * 11 + 3, 0x80746c); lump(b, [3.2 + Math.cos(a) * 2.1, 0.2 + Math.sin(a) * 2.9, -14.2], 0.75, i * 13 + 5, 0x807880); }
  for (const [x, z, rx, rz] of POOLS) for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; lump(b, [x + Math.sin(a) * rx, 0, z + Math.cos(a) * rz], 0.24 + rand(i + x) * 0.24, i * 5 + 1, 0x68666c, 0.5); }
  lump(b, [ROCK_AT[0], ROCK_HIGH - 0.62, ROCK_AT[1]], 1.25, 5, 0x8c8890, 0.45); b.lathe([[1.05, -0.05], [0.98, ROCK_HIGH - 0.06], [0.85, ROCK_HIGH], [0, ROCK_HIGH]], { sides: 9, phase: PI, at: [ROCK_AT[0], 0, ROCK_AT[1]], tex: 'cave_rock', color: 0x8c8890 });
  const line = Array.from({ length: 30 }, (_, i) => on.at(i, {}).p), tips = teeth(b, colliders, (x, z) => !(Math.abs(x) < 3 && z > 0) && line.every((p) => Math.hypot(p.x - x, p.z - z) > 2)); upper.add(still(b.done({ name: 'cave' })));

  const w = new Shaper(rig);
  for (const [x, z, rx, rz] of POOLS) w.surf(18, 3, (u, v) => [x + Math.sin(u * TAU) * rx * (1 - v), POOL_Y, z + Math.cos(u * TAU) * rz * (1 - v)], { color: 0x2c6478, emissive: 0.16, opacity: 0.85, transparent: true, tex: 'water', w: 6, h: 3, scroll: [0.012, 0.008] });
  group.add(still(w.build()));

  // colliders: the rock all round, as boxes, with the tunnel shut behind you
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU, x = Math.sin(a) * (RADIUS - 0.3), z = Math.cos(a) * (RADIUS - 0.3); colliders.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z - 1.3, maxZ: z + 1.3, id: 'wall_cave' }); }
  colliders.push({ minX: -0.75, maxX: 0.75, minZ: 8.2, maxZ: 14, id: 'cart' }, { minX: ROCK_AT[0] - 1, maxX: ROCK_AT[0] + 1, minZ: ROCK_AT[1] - 1, maxZ: ROCK_AT[1] + 1, id: 'rock' });
  for (const [x, z, rx, rz] of POOLS) colliders.push({ minX: x - rx * 0.75, maxX: x + rx * 0.75, minZ: z - rz * 0.72, maxZ: z + rz * 0.72, id: 'pool' });

  // torches: along the way down, and a few in the cave. Four lamps do for all of them; they are wherever you are.
  const torches = [], hang = (at, yaw) => { const t = buildProp('mine_torch', rig); t.position.copy(at); t.rotation.y = yaw; group.add(t); animated.push(t); torches.push({ prop: t, lit: new THREE.Vector3(Math.sin(yaw) * 0.45, 0.55, Math.cos(yaw) * 0.45).add(at) }); };
  for (const [line, from, to] of [[rail, 5, rail.length - 7], [on, out + 4, end - 2]]) for (let s = from, i = 0; s < to; s += 9.5, i++) { const { p, r, u } = line.at(s, f), e = i % 2 ? 1 : -1; hang(p.clone().addScaledVector(r, e * 1.62).addScaledVector(u, 1.5), Math.atan2(-e * r.x, -e * r.z)); }
  hang(new THREE.Vector3(-2.3, 1.7, 13), PI * 0.75); hang(new THREE.Vector3(11.6, 1.8, -5.6), -PI * 0.35); hang(new THREE.Vector3(-10.6, 1.8, 6), PI * 0.6);

  const cart = buildProp('mine_cart', rig); group.add(cart);
  const basis = new THREE.Matrix4(), X = new THREE.Vector3(), g = {};
  const motes = new DustMotes({ rig, bounds: { min: [-9, 0.3, -11], max: [9, 5, 11] }, count: 90 }); group.add(motes.object);

  // drops
  const d = new Shaper(rig); d.lathe([[0, -0.03], [0.014, 0], [0, 0.06]], { sides: 4, color: 0xc8e4f4, emissive: 0.9 }); const drop = d.build(); drop.visible = false; group.add(drop);
  const rings = [0, 1, 2].map(() => { const q = new Shaper(rig); q.surf(16, 1, (u, v) => [Math.sin(u * TAU) * (1 - 0.1 * v), 0, Math.cos(u * TAU) * (1 - 0.1 * v)], { color: 0xa8d0e0, emissive: 0.9, opacity: 0.5, transparent: true }); const m = q.build(); m.visible = false; group.add(m); return { m, age: 9 }; });
  const fall = { wait: 1, tip: null, v: 0, next: 0, n: 0 };

  const near = torches.map((t) => ({ t, d: 0 }));
  const space = {
    id: 'dream_cave', rig, rigs: {}, frames: [], outdoors: [], roomGroups: {}, group, colliders, walls: [], targets: [], animated, extras: [motes], floorY: () => space.ground, ground: 0, rail, on, deep, cart, shaft,
    layout: { rooms: [], props: [], lights: [], arches: [], windows: [], doors: [], eyeHeight: 1.55, tone: 'cave', mood: { tint: 0xe8f0ff, haze: 0.5, vignette: 0.7 } },
    doors: [{ id: 'cart', spawn: { pos: [1.2, 0, 8.8], yaw: 0.1 } }],
    roomAt: () => ({ id: 'dream_cave', step: 'tile' }), cull() {},

    /** Put the cart s metres down the track. */
    roll(s, line = rail) { const { p, t, r, u } = line.at(s, g); cart.position.copy(p); basis.makeBasis(X.copy(r).negate(), u, t); cart.quaternion.setFromRotationMatrix(basis); return g; },

    /** Once a frame: the lamps go to the torches nearest to `eye`, flames lie in the wind, drops fall. onDrip(x, y, z) when one lands. */
    live(dt, time, eye, wind, onDrip) {
      upper.visible = eye.y > -26; lower.visible = eye.z < 12 && eye.y < 12; deep.group.visible = eye.y < -4; if (deep.group.visible) deep.live(dt, time, eye); sky.intensity = 1.9 * smooth(0, 8, -24 - eye.y); 
      for (const n of near) n.d = n.t.lit.distanceTo(eye);
      near.sort((a, c) => a.d - c.d); const edge = near[LAMPS].d;
      lamps.forEach((l, i) => { const { t, d: far } = near[i]; l.position.copy(t.lit); l.intensity = 2.5 * smooth(0, 5, edge - far) * (0.9 + 0.1 * Math.sin(time * 9 + t.lit.x) + 0.06 * Math.sin(time * 23 + t.lit.z)); });
      water.intensity = 0.95 + 0.2 * Math.sin(time * 0.8);
      for (const t of torches) { t.prop.visible = t.lit.distanceTo(eye) < 34; t.prop.userData.set('wind', wind); }
      if (fall.tip) {
        fall.v += 9.8 * dt; drop.position.y -= fall.v * dt;
        if (drop.position.y <= POOL_Y && upper.visible) { const [x, , z] = fall.tip, o = rings[fall.n = (fall.n + 1) % rings.length]; o.age = 0; o.m.position.set(x, POOL_Y + 0.01, z); drop.visible = false; fall.tip = null; fall.wait = 0.5 + 2.6 * rand(Math.floor(time * 13)); onDrip?.(x, POOL_Y, z); }
      } else if ((fall.wait -= dt) <= 0) { fall.tip = tips[Math.floor(rand(Math.floor(time * 17) + 3) * tips.length)]; fall.v = 0; drop.position.set(...fall.tip); drop.visible = true; }
      for (const o of rings) { o.age += dt; o.m.visible = o.age < 2.2; if (o.m.visible) { o.m.scale.setScalar(0.05 + o.age * 0.42); for (const c of o.m.children) c.material.uniforms.uOpacity.value = 0.55 * (1 - o.age / 2.2); } }
    },
  };
  space.roll(rail.length);
  return space;
}
