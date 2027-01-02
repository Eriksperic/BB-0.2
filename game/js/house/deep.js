// What lies below the cave: a hollow so large that it has a sea in it, a tree, and a light nobody has put there. It is drawn
// another way than everything above it, in clean flat colours with a hard edge between light and shadow (see `uToon` in
// material.js). That begins at a depth, not at a moment: you see it coming towards you down the track, and then you are in it.
//
// Everything here is measured from DEEP, a point on the surface of the sea, in the middle of the island you come to.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { Shaper, clamp, lerp, rand, smooth, PI, TAU } from '../props/shapes.js';

export const DEEP = [0, -62, -150];
/** The track from where it leaves the rock. It ends on the island. */
export const ARRIVAL = [[1, 33, 70], [-4, 31.6, 62], [-20, 28, 54], [-29, 24.4, 42], [-22, 20.8, 30], [-4, 17, 26], [15, 13.2, 29], [29, 9.6, 23], [32, 6.2, 10], [25, 3.4, 2], [16, 2, 0.6], [10, 1.75, 0.6]];
export const TOON = { from: -9, over: 11 }; // the height at which it begins, and how many metres later there is nothing else
export const ISLAND = 1.7; // how high it is
const SHRINE = [0, -8.6], SHORE = 13, R = 84;
export const LIGHT_AT = [SHRINE[0], SHRINE[1] + 0.4]; // step into it and you wake
const STONE = 0xe0d4b4, PALE = 0xf4ecd8, GOLD = 0xf0bc3c, GRASS = 0x70c450, LEAF = [0x48c8a8, 0x68d8a0, 0x38b0b0, 0xf0a0b8];
const GLOW = { emissive: 1, fog: 0 };
const mix = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t).getHex();
const still = (g) => { g.matrixAutoUpdate = false; g.updateMatrix(); return g; };

/** Round and smooth: a boulder, a cloud, a crown of leaves. */
const ball = (b, [x, y, z], [rx, ry, rz], color, n = 10, o = {}) => b.surf(n, Math.max(4, Math.round(n * 0.6)), (u, v) => { const a = u * TAU + PI, e = (v - 0.5) * PI; return [x + Math.sin(a) * Math.cos(e) * rx, y + Math.sin(e) * ry, z + Math.cos(a) * Math.cos(e) * rz]; }, { color, ...o });
/** A flat ribbon that winds up into a curl at its end, like drawn wind. */
const curl = (b, at, size, side, color, o) => b.surf(34, 1, (u, v) => { const t = Math.max(0, u - 0.45) / 0.55, a = t * 8.5, r = size * 0.34 * (1 - t * 0.86), x = u < 0.45 ? lerp(-1.6, 0, u / 0.45) * size : Math.sin(a) * r, y = u < 0.45 ? 0.06 * size * Math.sin(u * 9) : r - size * 0.34 + (size * 0.34 - Math.cos(a) * r) - (r - size * 0.34) * 0.5, w = size * 0.045 * Math.sin(PI * clamp(u * 1.02, 0.02, 0.98)) ** 0.6; return [at[0] + side * x, at[1] + y + (v - 0.5) * w, at[2]]; }, { color, doubleSide: true, ...o });

function shell(rig) { // painted, not lit: dark above, and light where the sea ends
  const b = new Shaper(rig), sky = (u, v) => { const back = 0.5 + 0.5 * Math.cos((u - 0.5) * TAU), low = (1 - v) ** 2.2; return mix(mix(mix(0x16224c, 0x244c84, 1 - v), 0x58c8cc, low * 0.85), 0xfce8b0, back ** 5 * (0.25 + 0.6 * low)); };
  b.surf(40, 14, (u, v) => { const a = (1 - u) * TAU, e = lerp(-0.06, PI / 2, v), k = 1 + 0.05 * Math.sin(a * 7) * Math.cos(e * 5); return [Math.sin(a) * R * Math.cos(e) * k, R * 0.86 * Math.sin(e), Math.cos(a) * R * Math.cos(e) * k]; }, { color: sky, ...GLOW });
  for (let i = 0; i < 90; i++) { const a = rand(i) * TAU, e = 0.35 + rand(i + 200) * 1.05, r = R * 0.95, s = 0.16 + 0.34 * rand(i + 50) ** 3; b.quad({ size: [s, s], at: [Math.sin(a) * Math.cos(e) * r, Math.sin(e) * r * 0.86, Math.cos(a) * Math.cos(e) * r], rot: [0, a + PI, PI / 4], color: i % 5 ? 0xa8f0e0 : 0xfff0b8, ...GLOW }); } // what glows up there
  return b.build();
}

/** Stone that has hung and stood here since before anyone: rounded towers out of the sea and down from the dark. */
function pillars(b) {
  for (let i = 0; i < 15; i++) {
    const a = 0.35 + (i / 15) * (TAU - 0.7) + PI + 0.12 * (rand(i) - 0.5), d = 50 + 20 * rand(i + 9), x = Math.sin(a) * d, z = Math.cos(a) * d, r = 2.6 + 3.4 * rand(i + 20), h = 14 + 34 * rand(i + 31), c = mix(0x6c78b8, 0x88a0c8, rand(i + 2));
    b.lathe([[r * 1.5, -1], [r * 1.1, h * 0.1], [r * 0.8, h * 0.45], [r * 0.95, h * 0.62], [r * 0.7, h * 0.86], [r * 0.3, h * 0.97], [0, h]], { sides: 12, at: [x, 0, z], color: c });
    if (i % 2) b.lathe([[0, 70 - h * 0.9], [r * 0.4, 72 - h * 0.7], [r * 0.9, 74 - h * 0.35], [r * 1.9, 76]], { sides: 12, at: [x * 0.8, -8, z * 0.8], color: mix(c, 0x404c88, 0.4) });
    b.lathe([[r * 1.9, 0.06], [r * 1.45, 0.1]], { sides: 16, at: [x, 0, z], color: 0xf0fffc, ...GLOW }); // foam
  }
  // columns somebody made, in two rows, all the way to the tree. Nobody could have needed them so large
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
    const x = s * (15 + i * 1.6), z = -12 - i * 11, h = i === 2 && s > 0 ? 9 : 25 + i * 1.5, y = -1;
    b.lathe([[2.6, y], [2.6, 1.4], [2.1, 1.8], [1.65, 2.4], [1.5, h * 0.5], [1.4, h - 1.6]], { sides: 12, at: [x, 0, z], color: STONE }); b.lathe([[1.58, h * 0.5 - 0.5], [1.66, h * 0.5], [1.54, h * 0.5 + 0.5]], { sides: 12, at: [x, 0, z], color: GOLD });
    if (h > 12) b.lathe([[1.4, h - 1.6], [2.3, h - 0.4], [2.4, h + 0.5], [0, h + 0.5]], { sides: 12, at: [x, 0, z], color: PALE }); else b.lathe([[1.42, h - 1.7], [1.1, h - 0.6], [0, h - 1]], { sides: 7, at: [x, 0, z], color: PALE });
    b.lathe([[3.5, 0.06], [2.7, 0.1]], { sides: 16, at: [x, 0, z], color: 0xf0fffc, ...GLOW });
  }
}

function tree(b) { // on an island of its own, and as old as the sea
  const Z = -58, T = (pts, r0, r1, sides = 9) => b.surf(sides, pts.length * 2 - 2, (u, v) => { const f = v * (pts.length - 1), j = Math.min(pts.length - 2, Math.floor(f)), t = f - j, e = (i) => lerp(pts[j][i], pts[j + 1][i], t * t * (3 - 2 * t)), a = u * TAU, r = lerp(r0, r1, v ** 0.6) * (1 + 0.12 * Math.sin(a * 4 + v * 3)); return [e(0) + Math.cos(a) * r, e(1), e(2) - Math.sin(a) * r]; }, { color: (u, v) => mix(0x8c6858, 0xb89478, v) });
  ball(b, [0, -2.5, Z], [20, 5, 17], GRASS, 18); b.lathe([[22, 0.06], [20, 0.1]], { sides: 30, at: [0, 0, Z], color: 0xf0fffc, ...GLOW });
  T([[0, 1, Z], [1.5, 10, Z + 0.5], [-0.8, 19, Z], [0.5, 27, Z]], 6.2, 2.4, 14);
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, c = Math.cos(a), s = Math.sin(a); T([[c * 2.5, 3.6, Z + s * 2.5], [c * 7, 3.3, Z + s * 6], [c * 12 + s * 2, 0.6, Z + s * 10]], 1.9, 0.5, 7); } // roots
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3, c = Math.cos(a), s = Math.sin(a) * 0.7; T([[0, 19 + i, Z], [c * 7, 25 + i * 0.7, Z + s * 7], [c * 15, 30 + 3 * rand(i), Z + s * 14]], 1.7, 0.5, 7); }
  for (let i = 0; i < 24; i++) { const a = i * 2.4, d = 17 * Math.sqrt((i + 0.5) / 24), r = 5.2 + 2.6 * rand(i + 4); ball(b, [Math.cos(a) * d * 1.1, 33 + 6 * (1 - (d / 17) ** 2) + 2 * rand(i), Z + Math.sin(a) * d * 0.8], [r, r * 0.72, r], LEAF[i % 7 === 3 ? 3 : i % 3], 10); }
}

/** The island, and the gate with the light in it. */
function island(b) {
  const edge = (a) => SHORE * (1 + 0.05 * Math.sin(a * 3 + 1) + 0.035 * Math.sin(a * 7));
  b.surf(36, 7, (u, v) => { const a = (1 - u) * TAU, k = [1.1, 1.05, 1.0, 0.95, 0.9, 0.6, 0.3, 0][Math.round(v * 7)] ?? 0, y = [-1.5, 0.3, 1.0, 1.45, ISLAND, ISLAND, ISLAND, ISLAND][Math.round(v * 7)]; return [-Math.sin(a) * edge(a) * k, y, Math.cos(a) * edge(a) * k]; }, { flat: true, color: GRASS });
  b.lathe([[14.4, -1], [14.2, 0.35], [12.6, 0.9]], { sides: 36, color: 0xf0dca0 }); // sand
  b.lathe([[3.4, ISLAND + 0.01], [3.3, ISLAND + 0.06], [0, ISLAND + 0.06]], { sides: 24, color: STONE }); b.lathe([[2.5, ISLAND + 0.07], [2.1, ISLAND + 0.075]], { sides: 24, color: GOLD }); b.lathe([[1, ISLAND + 0.07], [0.7, ISLAND + 0.075]], { sides: 16, color: GOLD }); // a floor, with rings in it
  for (let i = 0; i < 6; i++) b.lathe([[0.62 - 0.05 * (i % 2), ISLAND + 0.01], [0.55, ISLAND + 0.05], [0, ISLAND + 0.05]], { sides: 9, at: [0.25 * Math.sin(i * 2), 0, -3.5 - i * 0.62], color: PALE }); // stepping stones
  const [x, z] = SHRINE, y = ISLAND;
  for (let i = 0; i < 2; i++) b.lathe([[3.1 - i * 0.55, y + i * 0.09], [3.05 - i * 0.55, y + 0.09 + i * 0.09], [0, y + 0.09 + i * 0.09]], { sides: 20, at: [x, 0, z], color: i ? PALE : STONE });
  for (const s of [-1, 1]) { b.lathe([[0.55, y], [0.5, y + 0.5], [0.36, y + 0.7], [0.33, y + 3.1], [0.5, y + 3.4], [0, y + 3.4]], { sides: 12, at: [x + s * 1.75, 0, z], color: STONE }); b.lathe([[0.38, y + 2.3], [0.42, y + 2.45], [0.38, y + 2.6]], { sides: 12, at: [x + s * 1.75, 0, z], color: GOLD }); }
  const ring = (r, w, d, c, dz = 0) => b.surf(30, 4, (u, v) => { const a = PI * 1.04 - u * PI * 1.08, q = v * 4, k = [r, r, r + w, r + w, r][Math.round(q)], e = [-d, d, d, -d, -d][Math.round(q)]; return [x + Math.cos(a) * k, y + 3.3 + Math.sin(a) * k, z + dz + e]; }, { flat: true, color: c, doubleSide: true });
  ring(1.5, 0.55, 0.3, PALE); ring(1.72, 0.12, 0.34, GOLD);
  for (let i = 0; i < 26; i++) { const a = rand(i) * TAU, d = 4.4 + 6.6 * rand(i + 60), px = Math.cos(a) * d, pz = Math.sin(a) * d; if (Math.abs(px) < 1.4 && pz < 0) continue; if (px > 4 && Math.abs(pz - 0.6) < 2) continue; for (let k = 0; k < 5; k++) b.cylinder({ r: 0.06, rTop: 0.005, h: 0.3 + 0.25 * rand(i + k), sides: 3, at: [px + 0.13 * Math.cos(k * 1.3), y - 0.02, pz + 0.13 * Math.sin(k * 1.3)], rot: [0.35 * Math.sin(k * 1.3), 0, -0.35 * Math.cos(k * 1.3)], caps: '', color: k % 2 ? 0x8cdc5c : 0x58b048 }); if (i % 3 === 0) ball(b, [px + 0.3, y + 0.34, pz], [0.1, 0.08, 0.1], [0xfff4f0, 0xf890b0, 0xfce070][(i / 3) % 3 | 0], 6); }
  for (const [px, pz, r] of [[-8, 4, 1.3], [-9.4, 2.6, 0.8], [7.2, -6.6, 1.1], [5, 8.6, 1]]) ball(b, [px, y + r * 0.25, pz], [r, r * 0.8, r * 0.9], 0x9cacc8, 10);
}

/** What carries the track: a narrow road of stone on legs that go all the way down. */
function viaduct(b, rail, from) {
  const f = {}, [X, Y, Z] = DEEP, P = (s, x, y) => { const { p, r, u } = rail.at(s, f); return [p.x - X + r.x * x + u.x * y, p.y - Y + r.y * x + u.y * y, p.z - Z + r.z * x + u.z * y]; }, side = [[0.95, -0.02], [-0.95, -0.02], [-0.8, -0.75], [0.8, -0.75], [0.95, -0.02]], n = Math.ceil((rail.length - from) / 2.2);
  b.surf(4, n, (u, v) => P(lerp(from, rail.length, v), ...side[Math.round(u * 4)]), { flat: true, color: STONE });
  for (const s of [-1, 1]) b.surf(3, n, (u, v) => { const q = [[0.8, -0.02], [0.8, 0.14], [1, 0.14], [1, -0.3]][Math.round(u * 3)]; return P(lerp(from, rail.length, v), s * q[0], q[1]); }, { flat: true, doubleSide: true, color: PALE });
  for (let s = from + 6; s < rail.length - 12; s += 11) { const [x, y, z] = P(s, 0, -0.7); b.lathe([[1.5, -2], [1.2, 1.5], [0.75, 3], [0.62, y - 2.2], [0.9, y - 0.8], [1.25, y]], { sides: 10, at: [x, 0, z], color: STONE }); b.lathe([[0.72, y - 2.6], [0.8, y - 2.4], [0.72, y - 2.2]], { sides: 10, at: [x, 0, z], color: GOLD }); b.lathe([[2.2, 0.06], [1.6, 0.1]], { sides: 14, at: [x, 0, z], color: 0xf0fffc, ...GLOW }); }
}

export function buildDeep(rail, from) {
  const rig = new LightRig({ ambient: 0x4c5468, fogColor: 0x58b4c8, fogNear: 45, fogFar: 190 }), group = new THREE.Group(), [X, Y, Z] = DEEP; group.name = 'deep'; group.position.set(X, Y, Z);
  rig.addLight({ id: 'high', position: [X + 45, Y + 62, Z + 48], color: 0xfff0d0, intensity: 1.9, radius: 230 }); rig.addLight({ id: 'gate', position: [X + SHRINE[0], Y + 4, Z + SHRINE[1] + 1.5], color: 0xfff4c0, intensity: 0.8, radius: 9 });
  const add = (g) => { group.add(still(g)); return g; }, part = (make) => { const b = new Shaper(rig); make(b); return add(b.build()); };
  add(shell(rig)); part(pillars); part(tree); part(island); part((b) => viaduct(b, rail, from));
  part((b) => { // where the track comes out of the wall
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; ball(b, [ARRIVAL[0][0] + Math.cos(a) * 3.6, ARRIVAL[0][1] + 1.2 + Math.sin(a) * 3.4, ARRIVAL[0][2] - 2.5], [1.9, 1.7, 2.4], mix(0x6c78b8, 0x88a0c8, rand(i)), 9); }
  });
  part((b) => { b.surf(40, 8, (u, v) => { const a = u * TAU, r = (R + 1) * (1 - v); return [Math.sin(a) * r, 0, Math.cos(a) * r]; }, { w: 1, h: 1, color: 0x1c80ac, ...GLOW }); });
  const sea = [0, 1].map((i) => { const b = new Shaper(rig), N = 12, S = R * 1.3; for (let p = 0; p < N; p++) for (let q = 0; q < N; q++) { const x = (p / N - 0.5) * S, z = (q / N - 0.5) * S, d = S / N; if (Math.hypot(x + d / 2, z + d / 2) > R * 0.72) continue; b.face([[x, 0.02 + i * 0.03, z + d], [x + d, 0.02 + i * 0.03, z + d], [x + d, 0.02 + i * 0.03, z], [x, 0.02 + i * 0.03, z]], { w: d, h: d, uvRect: [x / 9 * (1 + i * 0.37), -(z + d) / 9 * (1 + i * 0.37), (x + d) / 9 * (1 + i * 0.37), -z / 9 * (1 + i * 0.37)], tex: 'toon_sea', ...GLOW, opacity: i ? 0.35 : 0.75, transparent: true, scroll: i ? [-0.011, 0.016] : [0.012, 0.007] }); } return add(b.build()); });
  const foam = part((b) => b.lathe([[15.4, 0.1], [14.6, 0.14]], { sides: 40, color: 0xf4fffc, ...GLOW })); foam.matrixAutoUpdate = true;

  // the light behind the tree, and what it throws
  const sun = [0, 47, -76], halo = (r, color, opacity) => { const b = new Shaper(rig); b.surf(40, 1, (u, v) => [Math.sin(u * TAU) * r * v, Math.cos(u * TAU) * r * v, 0], { color, opacity, transparent: true, doubleSide: true, ...GLOW }); const g = b.build(); g.position.set(...sun); g.rotation.x = 0.35; for (const m of g.children) { m.material.blending = THREE.AdditiveBlending; m.renderOrder = -1; } group.add(g); return g; };
  const halos = [halo(22, 0x3c3420, 1), halo(15, 0x50452c, 1), halo(9, 0xfff4d0, 0.9)];
  const rays = Array.from({ length: 7 }, (_, i) => { const b = new Shaper(rig), a = -0.9 + i * 0.3; b.surf(1, 6, (u, v) => [(u - 0.5) * (2.5 + v * 11), -v * 74, v * 30], { color: (u, v) => mix(0x8c8058, 0x000000, v ** 0.8), opacity: 1, transparent: true, doubleSide: true, ...GLOW }); const g = b.build(); g.position.set(...sun); g.rotation.z = a; for (const m of g.children) { m.material.blending = THREE.AdditiveBlending; m.renderOrder = 3; } group.add(g); return g; });
  const gate = (() => { const b = new Shaper(rig), y = ISLAND + 0.2; b.surf(24, 1, (u, v) => { const a = u * TAU, x = Math.sin(a) * 1.5, h = Math.cos(a); return [x * v, y + 1.6 + (h > 0 ? 1.5 + h * 1.5 : 1.5 + h * 3.1) * v + (1 - v) * 0.6, 0]; }, { color: (u, v) => mix(0xffffff, 0xffe8a0, v), opacity: 0.85, transparent: true, doubleSide: true, ...GLOW }); const g = b.build(); g.position.set(SHRINE[0], 0, SHRINE[1]); group.add(g); return g; })();

  const falls = [[-2.35, 40], [2.2, 46], [-1.25, 52]].map(([a, h]) => { const b = new Shaper(rig), d = 70; b.surf(5, 8, (u, v) => { const w = (u - 0.5) * 9, q = d - 5 * Math.sin(Math.min(1, (1 - v) * 3) * PI / 2) + Math.abs(u - 0.5) * 2; return [Math.sin(a) * q + Math.cos(a) * w, v * h, Math.cos(a) * q - Math.sin(a) * w]; }, { tex: 'toon_fall', w: 9, h, ...GLOW, opacity: 0.95, transparent: true, scroll: [0, 0.5], doubleSide: true }); for (let i = 0; i < 7; i++) ball(b, [Math.sin(a) * 63 + Math.cos(a) * (i - 3) * 1.7, 0.4, Math.cos(a) * 63 - Math.sin(a) * (i - 3) * 1.7], [1.9, 1.3 + rand(i), 1.9], 0xffffff, 8, GLOW); add(b.build()); return [Math.sin(a) * 63 + X, Y + 3, Math.cos(a) * 63 + Z]; });

  // clouds that have curled up under the roof, and wind that draws itself
  const clouds = Array.from({ length: 9 }, (_, i) => { const b = new Shaper(rig), c = { emissive: 0.55, fog: 0.5 }; for (let k = 0; k < 6; k++) ball(b, [(k - 2.5) * 2.6, Math.sin(k * 1.9) * 0.9, rand(k + i) * 1.5], [2.5 + rand(k + i * 3) * 1.4, 1.7 + rand(k) * 0.9, 2], 0xfcf8f8, 9, c); curl(b, [7, 0.4, 2.6], 4, 1, 0xb8d8e8, { ...GLOW }); const g = b.build(); g.userData = { a: (i / 9) * TAU + rand(i), d: 42 + 22 * rand(i + 3), y: 17 + 26 * rand(i + 8), v: 0.006 + 0.006 * rand(i) }; group.add(g); return g; });
  const winds = Array.from({ length: 7 }, (_, i) => { const b = new Shaper(rig); curl(b, [0, 0, 0], 2.6 + rand(i) * 2, i % 2 ? 1 : -1, 0xffffff, { ...GLOW, opacity: 0.7, transparent: true }); const g = b.build(), m = g.children[0]; m.frustumCulled = false; g.userData = { age: -i * 1.3, n: i, m, all: m.geometry.index.count / 6 }; g.visible = false; group.add(g); return g; });
  const orbs = Array.from({ length: 34 }, (_, i) => { const b = new Shaper(rig); b.lathe([[0, -0.09], [0.05, 0], [0, 0.09]], { sides: 4, color: i % 3 ? 0xfff8c8 : 0xa8fff0, ...GLOW }); const g = b.build(); g.userData = { a: rand(i) * TAU, d: 1.5 + 12 * rand(i + 70), h: rand(i + 30) * 7, v: 0.16 + 0.22 * rand(i + 11) }; group.add(g); return g; });

  const colliders = [];
  for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU, d = SHORE + 0.3; colliders.push({ minX: X + Math.sin(a) * d - 1, maxX: X + Math.sin(a) * d + 1, minZ: Z + Math.cos(a) * d - 1, maxZ: Z + Math.cos(a) * d + 1, id: 'wall_shore' }); }
  for (const s of [-1, 1]) colliders.push({ minX: X + SHRINE[0] + s * 1.75 - 0.4, maxX: X + SHRINE[0] + s * 1.75 + 0.4, minZ: Z + SHRINE[1] - 0.4, maxZ: Z + SHRINE[1] + 0.4, id: 'post' });
  for (const [x, z, r] of [[-8, 4, 1.1], [-9.4, 2.6, 0.7], [7.2, -6.6, 0.9], [5, 8.6, 0.8]]) colliders.push({ minX: X + x - r, maxX: X + x + r, minZ: Z + z - r, maxZ: Z + z + r, id: 'boulder' });
  colliders.push({ minX: X + 8.8, maxX: X + 20, minZ: Z - 0.2, maxZ: Z + 1.4, id: 'track' });

  return {
    group, rig, colliders, falls, sea,
    live(dt, t, eye) {
      rig.update(); foam.scale.setScalar(1 + 0.012 * Math.sin(t * 0.9)); foam.scale.y = 1;
      halos.forEach((h, i) => h.scale.setScalar(1 + 0.03 * Math.sin(t * 0.5 + i))); rays.forEach((r, i) => { r.rotation.z = -0.9 + i * 0.3 + 0.03 * Math.sin(t * 0.13 + i * 2); for (const m of r.children) m.material.uniforms.uColor.value.setScalar(0.5 + 0.35 * Math.sin(t * 0.27 + i * 1.9)); });
      for (const m of gate.children) m.material.uniforms.uOpacity.value = 0.8 + 0.12 * Math.sin(t * 1.3);
      for (const c of clouds) { const u = c.userData, a = u.a + t * u.v; c.position.set(Math.sin(a) * u.d, u.y + Math.sin(t * 0.2 + u.a) * 0.6, Math.cos(a) * u.d); c.rotation.y = a + PI; }
      for (const g of winds) { const u = g.userData; u.age += dt; if (u.age > 3.4) { u.age = -rand(Math.floor(t * 3) + u.n) * 2.5; } if (u.age < 0) { g.visible = false; u.set = false; continue; } if (!u.set) { u.set = true; const a = rand(Math.floor(t * 7) + u.n * 5) * TAU, d = 7 + 9 * rand(Math.floor(t * 5) + u.n); g.position.set(eye.x - X + Math.sin(a) * d, Math.max(3, eye.y - Y + 4 * (rand(Math.floor(t * 9) + u.n) - 0.35)), eye.z - Z + Math.cos(a) * d); g.rotation.y = Math.atan2(eye.x - X - g.position.x, eye.z - Z - g.position.z); }
        g.visible = true; const head = Math.floor(smooth(0, 1.9, u.age) * u.all), tail = Math.floor(smooth(1, 3.4, u.age) * u.all); u.m.geometry.setDrawRange(tail * 6, Math.max(0, head - tail) * 6); }
      for (const o of orbs) { const u = o.userData, h = (u.h + t * u.v) % 7; o.position.set(Math.sin(u.a + t * 0.05) * u.d, ISLAND + 0.2 + h, Math.cos(u.a + t * 0.05) * u.d); o.scale.setScalar(Math.sin((h / 7) * PI) * (0.8 + 0.4 * Math.sin(t * 3 + u.a * 9))); o.rotation.y = t + u.a; }
    },
  };
}
