// What stands in the cellar: the garage, the laundry room, the boiler room, two storage rooms and the room under the stair.
// Like every other prop: facing +Z, back at -Z. Every export here is a prop. No brand names and nothing to read on any of it.
import { Shaper, finish, dim, lerp, rand, PI, TAU } from './shapes.js';
import { lamp } from './fixtures.js';

const FLAT = [-PI / 2, 0, 0], OUT = [PI / 2, 0, 0], STEEL = 0x8c9094, GREEN = 0x5c6c54, ORANGE = 0xd86820, BLACK = 0x1c1c20, PINE = 'pine_orange';
const end = (b, name, ground = 0.15) => finish(b.done({ ground, name }));
const box = (b, w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], faces: 'xXYyZ', color, ...o });
/** A ring lying on its side, like a tyre: r to the middle of the rubber, t half as thick as it. */
const ring = (b, r, t, y, color, o = {}) => { const s = 12; b.lathe([[r - t, y], [r + t * 0.9, y], [r + t, y + t * 0.6], [r + t, y + t * 1.6], [r + t * 0.9, y + t * 2.2], [r - t, y + t * 2.2]], { sides: s, color, ...o }); b.lathe([[r - t, y], [r - t, y + t * 2.2]], { sides: s, color: dim(color, 0.6), inside: true, ...o }); };
const flush = (g) => { g.traverse((o) => { if (o.isMesh) Object.assign(o.material, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); }); return g; };
const lit = (g, meshes, on, o) => { const l = lamp(g, meshes, { on, ...o }); return finish(g, { states: { on: l.set }, update: l.update }); };

// ---- lamps

/** Two fluorescent tubes end to end under the ceiling, across the room. */
export function cellar_strip(rig, { on = true } = {}) {
  const b = new Shaper(rig), l = new Shaper(rig);
  for (const s of [-1, 1]) { b.box({ size: [1.2, 0.05, 0.11], at: [s * 0.63, -0.05, 0], faces: 'xXyzZ', color: 0xd8d8d4 }); l.box({ size: [1.14, 0.034, 0.04], at: [s * 0.63, -0.09, 0], faces: 'xXyzZ', emissive: 1, color: 0xf4f8ff }); }
  b.box({ size: [0.06, 0.03, 0.06], at: [0, -0.03, 0], faces: 'xXyzZ', color: 0x9c988c });
  const g = b.done({ name: 'cellar_strip' }), tube = l.build().children[0]; tube.userData.off = 0.45; g.add(tube);
  return lit(g, [tube], on, { warm: 0.05, cool: 0.08 });
}
/** A bare bulb in a black holder, on the wall. */
export function cellar_bulb(rig, { on = true } = {}) {
  const b = new Shaper(rig), l = new Shaper(rig); box(b, 0.07, 0.09, 0.04, 0, -0.045, 0.02, BLACK); b.cylinder({ r: 0.022, h: 0.05, sides: 6, at: [0, 0, 0.04], rot: OUT, color: BLACK });
  l.lathe([[0.012, 0.08], [0.035, 0.115], [0.03, 0.14], [0, 0.152]], { sides: 8, rot: OUT, emissive: 1, color: 0xffecc0 });
  const g = b.done({ name: 'cellar_bulb' }), bulb = l.build().children[0]; g.add(bulb); return lit(g, [bulb], on);
}

// ---- walls and floor

/** Green double doors of upright boards, a small dim pane high up in each. */
export function cellar_gates(rig) {
  const b = new Shaper(rig), h = 2.03;
  for (const s of [-1, 1]) {
    const x = s * 0.565; box(b, 1.11, h, 0.035, x, 0, 0.0175, GREEN, { seg: 0.7 }); for (let i = 1; i < 9; i++) b.quad({ size: [0.008, h - 0.62], at: [x - 0.555 + i * 0.123, (h - 0.62) / 2, 0.037], color: 0x44503c });
    for (const y of [0.1, 1.42]) box(b, 1.0, 0.1, 0.015, x, y, 0.042, 0x66785c); box(b, 0.8, 0.34, 0.012, x, 1.58, 0.042, 0x6c7c60); b.quad({ size: [0.7, 0.25], at: [x, 1.75, 0.05], color: 0x283448, emissive: 0.4, shade: (p, u, v) => 0.7 + 0.4 * v });
    for (const y of [0.25, 1.5]) box(b, 0.3, 0.035, 0.008, x + s * 0.4, y, 0.052, 0x34342c);
  }
  box(b, 0.05, 0.16, 0.02, 0.06, 0.95, 0.045, STEEL); box(b, 0.1, 0.02, 0.02, 0.1, 1.03, 0.075, STEEL); box(b, 0.34, 0.045, 0.02, 0, 1.2, 0.056, 0x4c4840); // a bar across
  for (const s of [-1, 1]) box(b, 0.08, h + 0.05, 0.05, s * 1.165, 0, 0.025, 0x8c7c58); box(b, 2.41, 0.06, 0.05, 0, h, 0.025, 0x8c7c58);
  return end(b, 'cellar_gates', 0.25);
}
/** A low window up under the ceiling: ribbed glass, with the night behind it. */
export function cellar_window(rig) {
  const b = new Shaper(rig), w = 0.7, h = 0.46; b.quad({ size: [w - 0.08, h - 0.08], at: [0, 0, 0.012], tex: 'window_frosted', color: 0x5c6c94, emissive: 0.7 });
  for (const s of [-1, 1]) { box(b, 0.05, h, 0.035, s * (w / 2 - 0.025), -h / 2, 0.0175, 0xb8b09c); box(b, w - 0.1, 0.05, 0.035, 0, s > 0 ? h / 2 - 0.05 : -h / 2, 0.0175, 0xb8b09c); }
  return end(b, 'cellar_window', 0);
}
/** An iron grating over the drain, worn into the floor. */
export function cellar_drain(rig) {
  const b = new Shaper(rig); b.lathe([[0.19, 0.004], [0.13, 0.008], [0, 0.008]], { sides: 12, color: 0x7c705c }); for (let i = -2; i <= 2; i++) for (const r of [0, PI / 2]) { const l = 2 * Math.sqrt(0.0144 - (i * 0.04) ** 2); b.quad({ size: [l, 0.014], at: r ? [i * 0.04, 0.012, 0] : [0, 0.012, i * 0.04], rot: [-PI / 2, 0, r], color: 0x2c2824 }); }
  return flush(end(b, 'cellar_drain', 0));
}

// ---- shelves

const CARD = 0xb08c60, TINTS = [CARD, 0xc8a478, CARD, 0xd8b830, 0x5c7ca0, 0xd8d8d0, 0x9c3c30, 0x3c444c];
/** Open shelves, never quite full. kind: 'boxes' | 'cans' | 'jars'. */
export function cellar_rack(rig, { width: w = 1.6, depth: d = 0.44, height: h = 1.92, seed = 1, kind = 'boxes', wood = false } = {}) {
  const b = new Shaper(rig), n = kind === 'boxes' ? 4 : 5, frame = wood ? 0xc09868 : STEEL, o = wood ? { tex: PINE } : {}, gap = (h - 0.12) / n; let k = seed * 17;
  for (const x of [-1, 1]) for (const z of wood ? [0] : [-1, 1]) box(b, 0.035, h, wood ? d : 0.035, x * (w / 2 - 0.018), 0, z * (d / 2 - 0.018), frame, { faces: 'xXZ', ...o });
  for (let i = 0; i <= n; i++) {
    const y = 0.08 + i * gap; box(b, w - 0.07, 0.025, d, 0, y, 0, frame, o); if (i === n && kind !== 'boxes') continue;
    let x = -w / 2 + 0.07;
    while (x < w / 2 - 0.16) {
      const r = rand(k++), q = rand(k++), top = y + 0.025;
      if (kind === 'boxes') { const bw = 0.16 + r * 0.26, bh = Math.min(i === n ? 0.16 : gap - 0.07, 0.1 + q * 0.26); if (x + bw > w / 2 - 0.05) break; if (r + q > 0.35) { const c = TINTS[(rand(k++) * TINTS.length) | 0]; box(b, bw, bh, d * (0.6 + 0.3 * q), x + bw / 2, top, 0, c, { faces: 'xXYZ', rot: [0, (q - 0.5) * 0.12, 0] }); if (c === CARD) b.quad({ size: [0.07, 0.022], at: [x + bw / 2, top + bh * 0.7, d * (0.6 + 0.3 * q) / 2 + 0.012], color: 0x2c2018 }); } x += bw + 0.03 + q * 0.06; } else if (kind === 'cans') { const R = 0.035 + r * 0.045, H = 0.1 + q * 0.13; if (x + R * 2 > w / 2 - 0.05) break; if (r > 0.12) { const c = [0xd8d4c8, 0x3c5c8c, 0xb03828, 0xd8d4c8, 0x44704c, 0xd0a030][(rand(k++) * 6) | 0]; b.lathe(q > 0.5 ? [[R * 0.6, 0], [R * 0.6, H], [R * 0.25, H * 1.25], [0, H * 1.3, BLACK]] : [[R, 0], [R, H], [0, H, 0xb0b0ac]], { sides: 6, at: [x + R, top, (q - 0.5) * (d - 0.16)], color: c }); } x += R * 2 + 0.02 + q * 0.05; } else { const R = 0.045 + r * 0.012, H = 0.13 + q * 0.05; if (x + R * 2 > w / 2 - 0.05) break; if (q > 0.12) { const c = [0x6c1c24, 0x8c3c1c, 0xc88c28, 0x5c6c2c, 0x3c1c34][(rand(k++) * 5) | 0]; b.lathe([[R, 0], [R, H * 0.8], [R * 0.8, H * 0.9, 0xb0b4a8], [R * 0.85, H, 0xc8b060], [0, H, 0xc8b060]], { sides: 6, at: [x + R, top, (r - 0.5) * 0.08], color: c }); } x += R * 2 + 0.02; }
    }
  }
  return end(b, 'cellar_rack', 0.1);
}
/** A tall narrow steel cupboard, bright orange, with a cardboard box on top. */
export function cellar_locker(rig) {
  const b = new Shaper(rig); box(b, 0.4, 1.75, 0.47, 0, 0, -0.01, ORANGE, { faces: 'xXYZ', seg: 0.6 }); box(b, 0.36, 1.66, 0.012, 0, 0.05, 0.231, 0xe07428); for (const y of [0, 1, 2]) b.quad({ size: [0.12, 0.012], at: [0, 1.5 + y * 0.035, 0.239], color: 0x6c3010 });
  box(b, 0.02, 0.07, 0.014, 0.13, 0.85, 0.24, 0x3c3834); box(b, 0.34, 0.2, 0.36, 0, 1.75, 0, CARD); b.quad({ size: [0.08, 0.025], at: [0, 1.89, 0.182], color: 0x2c2018 }); return end(b, 'cellar_locker');
}
/** Working clothes on a rail: orange with grey bands, yellow, black. Helmets on the shelf above, boots under it. */
export function cellar_rail(rig) {
  const b = new Shaper(rig), w = 1.36; box(b, w, 0.03, 0.34, 0, 1.66, -0.04, 0xa89880); b.tube([[-w / 2, 1.58, 0], [w / 2, 1.58, 0]], 0.012, { sides: 4, color: STEEL }); for (const s of [-1, 1]) box(b, 0.03, 1.66, 0.03, s * (w / 2 - 0.02), 0, -0.19, STEEL, { faces: 'xXZ' });
  [[-0.5, ORANGE, 0.98, 1], [-0.28, ORANGE, 1.05, 1], [-0.05, 0xd0b028, 0.85, 0], [0.18, 0xc87838, 0.9, 0], [0.4, 0x24242c, 1.12, 0], [0.55, 0x34343c, 1.0, 0]].forEach(([x, c, L, band], i) => {
    b.surf(6, 5, (u, v) => { const a = PI * u, k = lerp(1, 0.45, Math.max(0, (v - 0.82) / 0.18)); return [x - Math.cos(a) * 0.105 * k, lerp(1.54 - L, 1.55, v), Math.sin(a) * 0.15 * k - 0.03]; }, { color: (u, v) => (band && ((v > 0.28 && v < 0.42) || (v > 0.55 && v < 0.65)) ? 0xc8ccc8 : c), w: 0.4, h: L, doubleSide: true, shade: (p, u) => 0.78 + 0.22 * Math.sin(u * 13 + i) });
  });
  [[-0.45, 0xe06020], [-0.18, 0xe06020], [0.12, 0x24242c], [0.45, 0xd8d4c8]].forEach(([x, c]) => b.lathe([[0.14, 0], [0.115, 0.012], [0.1, 0.09], [0.05, 0.13], [0, 0.135]], { sides: 8, at: [x, 1.69, -0.03], color: c }));
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const x = -0.42 + i * 0.36 + s * 0.055; box(b, 0.085, 0.24, 0.1, x, 0, -0.05, [0x2c3428, BLACK, 0x4c3424][i], { faces: 'xXYZ' }); box(b, 0.085, 0.07, 0.14, x, 0, 0.06, [0x2c3428, BLACK, 0x4c3424][i], { faces: 'xXYZ' }); }
  return end(b, 'cellar_rail');
}

// ---- the garage

/** A desk that became a workbench: a round-cornered top nobody has seen for years, drawers, and a blue welder underneath. */
export function cellar_workbench(rig) {
  const b = new Shaper(rig), h = 0.82, D = 'pine_orange'; box(b, 1.78, 0.045, 0.7, 0, h - 0.045, 0, 0xd8b888, { tex: D, seg: 0.6 }); box(b, 1.76, 0.03, 0.02, 0, h - 0.075, 0.33, 0xd8d4c8);
  for (const [x, w] of [[-0.68, 0.36], [0.64, 0.44]]) box(b, w, h - 0.045, 0.6, x, 0, -0.03, 0xb88858, { tex: D, faces: 'xXZ' }); for (const [y, H] of [[0.1, 0.3], [0.42, 0.14], [0.58, 0.14]]) { box(b, 0.4, H, 0.014, 0.64, y, 0.277, 0xc89868, { tex: D }); box(b, 0.12, 0.012, 0.02, 0.64, y + H * 0.7, 0.29, 0x3c3834); }
  box(b, 0.34, 0.5, 0.42, -0.2, 0.06, 0.02, 0x3c5c94); b.quad({ size: [0.28, 0.14], at: [-0.2, 0.44, 0.235], color: 0xc8ccd0 }); b.cylinder({ r: 0.025, h: 0.02, sides: 8, at: [-0.13, 0.45, 0.236], rot: OUT, color: BLACK }); for (const s of [-1, 1]) b.cylinder({ r: 0.06, h: 0.04, sides: 8, at: [-0.2 + s * 0.17, 0.06, 0.18], rot: [0, 0, PI / 2], caps: 'tb', color: BLACK });
  for (let i = 0; i < 26; i++) { // everything that was only going to lie here until tomorrow
    const x = -0.8 + 1.6 * rand(i * 3), z = -0.28 + 0.52 * rand(i * 3 + 1), r = rand(i * 3 + 2), c = [0xb03828, 0xd8b030, 0x3c5c8c, 0xe0dcd0, 0x2c2c30, 0x8c9094, 0x3c7c4c][i % 7];
    if (i % 3 === 0) b.lathe([[0.03 + r * 0.02, 0], [0.035 + r * 0.02, 0.06 + r * 0.05], [0, 0.05 + r * 0.05, dim(c, 0.6)]], { sides: 6, at: [x, h, z], color: c }); else if (i % 3 === 1) box(b, 0.16 + r * 0.08, 0.018, 0.022, x * 0.93, h, z, c, { rot: [0, r * 6, 0], faces: 'xXYZz' }); else box(b, 0.09 + r * 0.07, 0.04 + r * 0.05, 0.07, x * 0.95, h, z, c, { rot: [0, r * 3, 0], faces: 'xXYZz' });
  }
  box(b, 0.09, 0.1, 0.16, 0.7, h, 0.18, 0x34506c, { rot: [0, 0.2, 0] }); box(b, 0.12, 0.05, 0.05, 0.7, h + 0.1, 0.22, 0x34506c); // a vice
  return end(b, 'cellar_workbench');
}
/** Three tyres and a red shopping basket that never went back to the shop. */
export function cellar_tyres(rig) {
  const b = new Shaper(rig); for (let i = 0; i < 3; i++) ring(b, 0.25, 0.09, i * 0.2, i % 2 ? 0x2c2c2e : 0x343436, { at: [i === 1 ? 0.015 : 0, 0, i === 2 ? 0.012 : 0] });
  const y = 0.6, c = 0xb41c30; box(b, 0.42, 0.02, 0.28, 0, y, 0, c); for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) box(b, 0.022, 0.17, 0.012, -0.2 + i * 0.05, y + 0.02, s * 0.145, c, { faces: 'xXzZ' }); for (let i = 0; i < 5; i++) box(b, 0.012, 0.17, 0.022, s * 0.21, y + 0.02, -0.11 + i * 0.055, c, { faces: 'xXzZ' }); box(b, 0.45, 0.03, 0.018, 0, y + 0.19, s * 0.15, c, { faces: 'xXYyzZ' }); box(b, 0.018, 0.03, 0.31, s * 0.215, y + 0.19, 0, c, { faces: 'xXYyzZ' }); }
  box(b, 0.3, 0.12, 0.2, -0.02, y + 0.02, 0, 0x2c2c34); b.tube([[-0.1, y + 0.14, 0], [-0.02, y + 0.26, 0.04], [0.12, y + 0.2, 0.06], [0.2, y + 0.24, 0.02]], 0.02, { sides: 5, color: 0x34343a }); return end(b, 'cellar_tyres');
}
/** Yellow, and ready for the winter since the last one. The mouth of it is at the front. */
export function cellar_snow_thrower(rig) {
  const b = new Shaper(rig), Y = 0xd8a020, K = 0x2c2c2e; box(b, 0.66, 0.42, 0.3, 0, 0.02, 0.4, Y, { faces: 'xXYz' }); box(b, 0.6, 0.36, 0.02, 0, 0.05, 0.28, 0x4c3c14, { faces: 'Z' }); b.cylinder({ r: 0.09, h: 0.58, sides: 7, at: [-0.29, 0.2, 0.42], rot: [0, 0, -PI / 2], color: 0x7c3420 }); box(b, 0.66, 0.03, 0.02, 0, 0, 0.545, 0x5c5c5c);
  b.cylinder({ r: 0.09, rTop: 0.07, h: 0.34, sides: 7, at: [0.02, 0.44, 0.34], rot: [-0.2, 0, 0], color: K }); b.box({ size: [0.17, 0.2, 0.08], at: [0.02, 0.74, 0.29], rot: [0.5, 0.3, 0], color: K }); box(b, 0.36, 0.26, 0.34, 0, 0.3, 0.02, Y); box(b, 0.3, 0.15, 0.3, 0, 0.56, 0.02, K); b.cylinder({ r: 0.05, h: 0.03, sides: 8, at: [0.05, 0.71, 0.02], color: 0x9c9c98 });
  for (const s of [-1, 1]) { b.cylinder({ r: 0.2, h: 0.12, sides: 10, at: [s * 0.29 - 0.06, 0.2, 0], rot: [0, 0, -PI / 2], caps: 'tb', color: 0x242426 }); b.cylinder({ r: 0.08, h: 0.13, sides: 8, at: [s * 0.29 - 0.065, 0.2, 0], rot: [0, 0, -PI / 2], caps: 'tb', color: Y }); b.tube([[s * 0.17, 0.4, -0.1], [s * 0.24, 0.92, -0.46], [s * 0.24, 0.95, -0.55]], 0.014, { sides: 4, color: K }); }
  b.tube([[-0.24, 0.86, -0.42], [0.24, 0.86, -0.42]], 0.012, { sides: 4, color: K }); box(b, 0.24, 0.05, 0.08, 0, 0.84, -0.42, K); return end(b, 'cellar_snow_thrower');
}
/** A board on two trestles. */
export function cellar_trestle(rig) {
  const b = new Shaper(rig), w = 0.8, h = 0.76; box(b, w, 0.02, 0.62, 0, h, 0, 0x7c4c40, { faces: 'xXYyzZ', seg: 0.4 });
  for (const s of [-1, 1]) { for (const z of [-1, 1]) { b.tube([[s * 0.3, 0, z * 0.28], [s * 0.3, h, z * 0.12]], 0.02, { sides: 4, color: 0xc89058 }); } for (const y of [0.18, 0.5]) box(b, 0.03, 0.04, 0.5 - y * 0.35, s * 0.3, y, 0, 0xc89058, { faces: 'xXYyzZ' }); box(b, 0.04, 0.05, 0.3, s * 0.3, h - 0.05, 0, 0xc89058); }
  box(b, 0.3, 0.16, 0.2, 0.05, h + 0.02, -0.12, 0x34404c); box(b, 0.31, 0.04, 0.21, 0.05, h + 0.18, -0.12, 0xd8a020); box(b, 0.16, 0.03, 0.04, 0.05, h + 0.24, -0.12, BLACK); for (const s of [-1, 1]) box(b, 0.02, 0.03, 0.03, 0.05 + s * 0.07, h + 0.215, -0.12, BLACK); box(b, 0.26, 0.015, 0.03, -0.2, h + 0.02, 0.16, STEEL, { rot: [0, 0.4, 0] }); return end(b, 'cellar_trestle');
}
export function cellar_stepladder(rig) {
  const b = new Shaper(rig), c = 0xb0b4b8, h = 1.05; for (const s of [-1, 1]) { b.tube([[s * 0.2, 0, 0.07], [s * 0.15, h, 0.0]], 0.015, { sides: 4, color: c }); b.tube([[s * 0.19, 0, -0.07], [s * 0.15, h, -0.04]], 0.012, { sides: 4, color: 0x8c9094 }); }
  for (let i = 1; i < 5; i++) box(b, 0.38 - i * 0.02, 0.02, 0.07, 0, i * 0.21, 0.07 - i * 0.015, c); box(b, 0.34, 0.025, 0.13, 0, h, -0.01, c); return end(b, 'cellar_stepladder');
}
/** A green hose on its reel, and a broom. */
export function cellar_hose(rig) {
  const b = new Shaper(rig); for (const z of [-0.07, 0.07]) b.lathe([[0.1, 0], [0.11, 0.008], [0.1, 0.016], [0.02, 0.016]], { sides: 10, at: [0, 0.112, z], rot: OUT, color: STEEL }); for (let i = 0; i < 3; i++) ring(b, 0.07 + i * 0.004, 0.016, 0, 0x2c8468, { at: [0, 0.112, -0.05 + i * 0.036], rot: OUT });
  b.tube([[0, 0.18, 0], [0.03, 0.5, -0.05], [-0.02, 0.95, -0.08], [0.05, 1.05, -0.09], [0.07, 0.6, -0.08], [0.05, 0.2, -0.02]], 0.013, { sides: 5, color: 0x2c8468 }); b.tube([[-0.08, 0.06, 0.02], [-0.07, 1.42, -0.09]], 0.012, { sides: 4, color: 0x2c4ca0 }); box(b, 0.09, 0.07, 0.2, -0.075, 0, 0.01, 0x243c80); return end(b, 'cellar_hose', 0);
}
export function cellar_buckets(rig) {
  const b = new Shaper(rig), W = 0xe0dcd0, pail = (x, z, r, h, c, fill) => { b.lathe([[r * 0.82, 0], [r, h], [r * 1.06, h - 0.01], [r * 1.06, h], [r * 0.94, h]], { sides: 9, at: [x, 0, z], color: c }); b.lathe([[0, h - 0.05], [r * 0.93, h - 0.05]], { sides: 9, at: [x, 0, z], color: fill, inside: true }); b.lathe([[r * 0.9, h - 0.06], [r * 0.94, h]], { sides: 9, at: [x, 0, z], color: dim(c, 0.8), inside: true }); };
  pail(-0.18, 0, 0.145, 0.3, W, 0x1c1c22); b.lathe([[0.12, 0], [0.13, 0.05], [0.07, 0.1], [0, 0.11]], { sides: 7, at: [-0.18, 0.25, 0], color: 0x1c1c22 }); pail(0.14, -0.03, 0.13, 0.36, W, 0x9c948c); pail(0.05, 0.12, 0.05, 0.09, 0xd8c030, 0x5c5448); return end(b, 'cellar_buckets', 0.1);
}

// ---- the laundry room

export function cellar_washer(rig) {
  const b = new Shaper(rig), W = 0xe4e4e0; box(b, 0.6, 0.12, 0.56, 0, 0, 0, 0x9c948c, { faces: 'xXYZ' }); box(b, 0.58, 0.82, 0.54, 0, 0.12, 0, W, { faces: 'xXYZ', seg: 0.4 }); b.quad({ size: [0.54, 0.12], at: [0, 0.86, 0.272], color: 0xc8c8c4 }); box(b, 0.17, 0.09, 0.012, -0.17, 0.815, 0.276, W); for (const x of [0.02, 0.18]) b.cylinder({ r: 0.026, h: 0.02, sides: 8, at: [x, 0.86, 0.272], rot: OUT, color: 0x5c6064 });
  b.lathe([[0.2, 0], [0.19, 0.02], [0.145, 0.022]], { sides: 14, at: [0, 0.5, 0.272], rot: OUT, color: 0xb8bcc0 }); b.lathe([[0.145, 0.022], [0.09, 0.008], [0, 0.002]], { sides: 14, at: [0, 0.5, 0.272], rot: OUT, color: 0x20262c }); box(b, 0.36, 0.13, 0.26, 0.04, 0.94, -0.02, 0x4c7ca8); box(b, 0.3, 0.06, 0.2, 0.04, 1.05, -0.02, 0xe8e4dc); return end(b, 'cellar_washer');
}
export function cellar_sink(rig) {
  const b = new Shaper(rig), W = 0xe0e0d8; b.basin({ outer: [0.78, 0.5], inner: [0.68, 0.38], offset: [0, 0.02], at: [0, 0.86, 0], rings: [[1, 0], [0.96, -0.12], [0.86, -0.24]], color: W }); box(b, 0.78, 0.27, 0.5, 0, 0.59, 0, W, { faces: 'xXyZ' }); for (const s of [-1, 1]) box(b, 0.06, 0.59, 0.4, s * 0.32, 0, 0, 0xa8a498, { faces: 'xXzZ' });
  b.tube([[0, 1.02, -0.24], [0, 1.08, -0.18], [0, 1.08, -0.06], [0, 1.02, -0.04]], 0.013, { sides: 5, color: 0xb0b4b8 }); for (const s of [-1, 1]) { b.cylinder({ r: 0.022, h: 0.03, sides: 6, at: [s * 0.08, 1.02, -0.23], rot: OUT, color: 0xb0b4b8 }); } b.tube([[0, 0.6, 0], [0, 0.3, 0], [0, 0.26, -0.12], [0, 0, -0.14]], 0.025, { sides: 5, color: 0x9c9c98 }); box(b, 0.09, 0.03, 0.06, 0.32, 0.862, 0.1, 0xc8b070); return end(b, 'cellar_sink');
}
/** A chest freezer, with things on the lid that must be moved each time. */
export function cellar_freezer(rig) {
  const b = new Shaper(rig), W = 0xdcdcd8; box(b, 1.26, 0.78, 0.64, 0, 0.03, 0, W, { faces: 'xXZ', seg: 0.6 }); box(b, 1.2, 0.03, 0.58, 0, 0, 0, 0x3c3c3c, { faces: 'xXZ' }); box(b, 1.28, 0.07, 0.67, 0, 0.82, 0, 0xe8e8e4, { faces: 'xXYyZ' }); box(b, 0.2, 0.03, 0.02, 0, 0.83, 0.342, 0x8c9094); b.quad({ size: [0.03, 0.012], at: [0.5, 0.12, 0.322], color: 0x40c050, emissive: 1 });
  box(b, 0.4, 0.24, 0.32, -0.32, 0.89, -0.05, CARD); b.lathe([[0.12, 0], [0.19, 0.1], [0.17, 0.1], [0, 0.03]], { sides: 10, at: [0.24, 0.89, 0.02], color: 0x5c7ca0 }); return end(b, 'cellar_freezer');
}
/** Sheets on two lines between two posts. They hang quite still. */
export function cellar_washing(rig) {
  const b = new Shaper(rig), H = 1.92; for (const s of [-1, 1]) { box(b, 0.04, H + 0.03, 0.04, s * 1.27, 0, 0, 0x9c8058, { faces: 'xXzZY' }); box(b, 0.04, 0.04, 0.64, s * 1.27, H - 0.02, 0, 0x9c8058, { faces: 'xXzZYy' }); }
  [[-0.28, [[-0.75, 0.85, 1.15, 0xe4e0d4], [0.42, 0.7, 0.95, 0xc8d0dc]]], [0.28, [[-0.35, 0.7, 0.75, 0xd8c8a8], [0.55, 0.55, 1.1, 0xe4e0d4]]]].forEach(([z, cloths], j) => {
    b.tube([[-1.27, H + 0.02, z], [0, H, z], [1.27, H + 0.02, z]], 0.004, { sides: 3, color: 0x9c988c });
    cloths.forEach(([x, w, L, c], i) => { b.surf(12, 4, (u, v) => [x + (u - 0.5) * w, H - L * (1 - v), z + Math.sin(u * TAU * 2.5 + i + j) * 0.03 * (1.2 - v)], { color: c, w, h: L, doubleSide: true, shade: (p, u, v) => 0.8 + 0.2 * Math.sin(u * TAU * 2.5 + i + j + 0.6) }); for (const s of [-1, 1]) box(b, 0.014, 0.06, 0.02, x + s * w * 0.42, H - 0.04, z, 0xc89858, { faces: 'xXYyzZ' }); });
  });
  return end(b, 'cellar_washing');
}

// ---- the boiler room

/** An old iron boiler with a fire behind the little window. */
export function cellar_boiler(rig, { on = true } = {}) {
  const b = new Shaper(rig), l = new Shaper(rig), C = 0x7c3c28, K = 0x2c2826; box(b, 0.7, 0.08, 0.84, 0, 0, 0, 0x8c8478, { faces: 'xXYZ' }); box(b, 0.66, 1.12, 0.78, 0, 0.08, -0.03, C, { faces: 'xXYZ', seg: 0.4 }); box(b, 0.7, 0.04, 0.82, 0, 1.2, -0.02, K);
  box(b, 0.4, 0.32, 0.03, 0, 0.28, 0.372, K); box(b, 0.4, 0.18, 0.025, 0, 0.7, 0.37, K); box(b, 0.12, 0.02, 0.03, 0.1, 0.78, 0.4, 0xb0a890); for (const y of [0.33, 0.52]) box(b, 0.06, 0.04, 0.02, -0.2, y, 0.395, 0x4c4844); box(b, 0.03, 0.12, 0.025, 0.16, 0.38, 0.4, 0xb0a890);
  for (const [x, c] of [[-0.14, 0xe4e0d4], [0.06, 0xe4e0d4]]) { b.cylinder({ r: 0.05, h: 0.02, sides: 10, at: [x, 1.05, 0.36], rot: OUT, color: 0x9c8c60 }); b.quad({ size: [0.066, 0.066], at: [x, 1.05, 0.383], color: c }); b.quad({ size: [0.006, 0.034], at: [x + 0.006, 1.055, 0.385], rot: [0, 0, -0.6], color: 0x9c1c18 }); }
  b.cylinder({ r: 0.09, h: 0.86, sides: 8, at: [0, 1.24, -0.2], color: 0x3c3834 }); for (const [x, c] of [[-0.24, 0x9c5434], [0.24, 0x8c4c30]]) b.tube([[x, 1.24, 0.1], [x, 2.02, 0.1], [x, 2.05, -0.36]], 0.022, { sides: 5, color: c });
  const g = b.done({ ground: 0.15, name: 'cellar_boiler' }); l.quad({ size: [0.16, 0.09], at: [-0.03, 0.44, 0.405], seg: [4, 2], emissive: 1, color: 0xff8c30, shade: (p, u, v) => 0.65 + 0.45 * (1 - v) * Math.sin(PI * u) }); const fire = l.build().children[0]; fire.userData.off = 0.15; g.add(fire);
  return lit(g, [fire], on);
}
/** Hot water, in a jacket somebody sewed for it. */
export function cellar_tank(rig) {
  const b = new Shaper(rig); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; box(b, 0.05, 0.16, 0.05, Math.sin(a) * 0.24, 0, Math.cos(a) * 0.24, 0x3c3834, { faces: 'xXzZ' }); }
  b.lathe([[0, 0.14], [0.3, 0.16], [0.33, 0.24], [0.33, 1.45], [0.26, 1.58], [0, 1.64]], { sides: 12, color: 0xa8b0a4, shade: (p) => 0.9 + 0.1 * Math.sin(p.y * 30) }); for (const y of [0.45, 0.85, 1.25]) b.lathe([[0.335, y], [0.342, y + 0.02], [0.335, y + 0.04]], { sides: 12, color: 0x5c5c54 });
  b.tube([[0, 1.6, 0], [0, 2.04, 0], [0, 2.05, -0.34]], 0.022, { sides: 5, color: 0x9c5434 }); b.tube([[0.2, 0.3, 0.26], [0.2, 0.3, 0.34], [0.2, 0.1, 0.34], [0.2, 0.02, 0.1]], 0.016, { sides: 5, color: 0x9c5434 }); b.cylinder({ r: 0.05, h: 0.02, sides: 10, at: [0, 1.1, 0.325], rot: OUT, color: 0x9c8c60 }); b.quad({ size: [0.066, 0.066], at: [0, 1.1, 0.348], color: 0xe4e0d4 }); return end(b, 'cellar_tank');
}
/** Split birch, stacked as high as an arm can reach. */
export function cellar_woodpile(rig) {
  const b = new Shaper(rig), w = 1.94, h = 1.25; box(b, w, h, 0.38, 0, 0, -0.02, 0xd8b088, { faces: 'xXY', color: 0x8c6c4c }); b.quad({ size: [w, h], at: [0, h / 2, 0.17], seg: [3, 2], tex: 'firewood', uv: 'tile' });
  for (let i = 0; i < 7; i++) b.cylinder({ r: 0.05, h: 0.36, sides: 5, at: [-0.82 + i * 0.27, h + 0.035, -0.19], rot: [PI / 2, 0, 0], caps: 't', color: i % 2 ? 0xc8a47c : 0xe0d8c8 }); for (const s of [-1, 1]) box(b, 0.05, h + 0.2, 0.05, s * 0.97, 0, 0.18, 0x7c5c40); return end(b, 'cellar_woodpile');
}

// ---- storage, and under the stair

/** A slatted bin of potatoes, half empty. */
export function cellar_bin(rig) {
  const b = new Shaper(rig), c = 0xa08058; for (let i = 0; i < 4; i++) { const y = 0.03 + i * 0.13; box(b, 0.98, 0.1, 0.02, 0, y, 0.23, c, { faces: 'xXYyzZ' }); box(b, 0.98, 0.1, 0.02, 0, y, -0.23, c, { faces: 'YZ' }); for (const s of [-1, 1]) box(b, 0.02, 0.1, 0.44, s * 0.48, y, 0, c, { faces: 'xXYy' }); } for (const s of [-1, 1]) box(b, 0.04, 0.54, 0.04, s * 0.46, 0, 0.2, dim(c, 0.8), { faces: 'xXYzZ' });
  box(b, 0.94, 0.22, 0.44, 0, 0, 0, 0x4c3c2c, { faces: 'Y' }); for (let i = 0; i < 26; i++) { const r = 0.034 + rand(i) * 0.016; b.lathe([[0, -r], [r, -r * 0.3], [r, r * 0.4], [0, r]], { sides: 5, sx: 1.3, at: [-0.4 + 0.8 * rand(i + 40), 0.23 + rand(i + 90) * 0.05, -0.16 + 0.32 * rand(i + 70)], color: i % 3 ? 0xa88860 : 0x8c6c48 }); } return end(b, 'cellar_bin');
}
/** Two pairs of wooden skis and a sledge, leaning. */
export function cellar_skis(rig) {
  const b = new Shaper(rig); [-0.34, -0.25, -0.1, -0.01].forEach((x, i) => { const c = i < 2 ? 0x8c4c2c : 0xb08850; b.tube([[x, 0, 0.09], [x, 1.62, 0.03], [x + 0.005, 1.8, 0.05], [x + 0.005, 1.86, 0.09]], 0.022, { sides: 4, color: c }); box(b, 0.05, 0.1, 0.03, x, 0.78, 0.085, 0x2c2420); });
  for (const s of [-1, 1]) { b.tube([[0.35 + s * 0.15, 0, 0.05], [0.35 + s * 0.15, 0.85, 0.02], [0.35 + s * 0.15, 0.98, 0.07], [0.35 + s * 0.13, 1.0, 0.12]], 0.013, { sides: 4, color: 0x9c2c24 }); } for (let i = 0; i < 5; i++) box(b, 0.34, 0.09, 0.016, 0.35, 0.08 + i * 0.15, 0.09, 0xc89860, { faces: 'xXYyZ' }); return end(b, 'cellar_skis', 0.1);
}
/** Inner tubes, and a cover folded up among them. */
export function cellar_inner_tubes(rig) {
  const b = new Shaper(rig); b.lathe([[0.2, 0], [0.24, 0.08], [0.17, 0.2], [0, 0.24]], { sides: 9, at: [0.02, 0, -0.03], color: 0xa8acb0, shade: (p) => 0.75 + 0.25 * Math.sin(p.x * 40 + p.z * 23) }); ring(b, 0.23, 0.035, 0.2, 0x24262c, { at: [0, 0, 0], rot: [0.12, 0, 0.05] }); ring(b, 0.21, 0.03, 0.02, 0x2c2e34, { at: [0.03, 0, 0.01] }); return end(b, 'cellar_inner_tubes', 0.1);
}
/** Two white canisters, a roll of canvas, a pipe, and something wrapped in a cloth. */
export function cellar_canisters(rig) {
  const b = new Shaper(rig), W = 0xd8d4c4; for (const [x, h, c] of [[-0.24, 0.34, 0xd0a820], [0.02, 0.3, 0x9c2c24]]) { b.box({ size: [0.2, h, 0.2], at: [x, 0, 0], taper: 0.88, color: W }); b.cylinder({ r: 0.03, h: 0.03, sides: 8, at: [x - 0.04, h, 0.04], color: c }); b.tube([[x + 0.06, h, -0.06], [x + 0.03, h + 0.05, -0.04], [x - 0.03, h + 0.05, 0], [x - 0.05, h, 0.01]], 0.011, { sides: 4, color: W }); }
  b.lathe([[0.075, 0], [0.09, 0.3], [0.07, 0.62], [0, 0.66]], { sides: 7, at: [0.24, 0, -0.03], color: 0x5c6054, shade: (p) => 0.8 + 0.2 * Math.sin(p.y * 26) }); b.tube([[0.36, 0, 0.04], [0.34, 1.25, -0.1]], 0.014, { sides: 5, color: 0xd8d8d4 }); return end(b, 'cellar_canisters', 0.1);
}
