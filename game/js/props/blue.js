// The smaller bedroom as it was some years ago, and its closet. Placed and measured from one photograph; what the photograph does not
// show is made up. Like every other prop: facing +Z, back at -Z. Every export here is a prop. No brand names and nothing to read on any of it.
import { Shaper, finish, dim, lerp, smooth, rand, rounded, PI, TAU } from './shapes.js';
import { lamp } from './fixtures.js';

const BLACK = 0x1c1c20, WHITE = 0xece8de, BLUE = 0x2c78ac, PINE = 'pine_orange', FLAT = [-PI / 2, 0, 0], OUT = [PI / 2, 0, 0];
const end = (b, name, ground = 0.15) => finish(b.done({ ground, name }));
const box = (b, w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], faces: 'xXYyZ', color, ...o });
const dot = (b, x, y, z, s, color) => b.quad({ size: [s, s], at: [x, y, z], rot: FLAT, color, emissive: 1 }); // a small lamp, seen from above
const cable = (b, pts, color = BLACK, r = 0.004) => b.tube(pts, r, { sides: 3, caps: false, color });

/** Blue kitchen table with its legs well in from the ends, and a red and white striped cloth under the keys. */
export function blue_table(rig) {
  const b = new Shaper(rig), w = 1.48, d = 0.66, y = 0.72, lx = 0.37, c = { color: BLUE };
  b.box({ size: [w, 0.028, d], at: [0, y - 0.028, 0], faces: 'xXyYzZ', seg: 0.4, ...c });
  for (const s of [-1, 1]) { box(b, lx * 2 + 0.05, 0.11, 0.022, 0, y - 0.138, s * (d / 2 - 0.045), 0x286c9c, { faces: 'zZy' }); box(b, 0.022, 0.11, d - 0.1, s * lx, y - 0.138, 0, 0x286c9c, { faces: 'xXy' }); for (const t of [-1, 1]) b.box({ size: [0.05, y - 0.028, 0.05], at: [s * lx, 0, t * (d / 2 - 0.05)], ...c }); }
  // the cloth lies along the front edge and hangs a hand's breadth over it
  const x0 = -0.46, x1 = 0.47, z0 = -0.04, z1 = d / 2 + 0.003, bands = [[0, 0.1, 0xb83440], [0.1, 0.14, WHITE], [0.14, 0.2, 0xb83440], [0.2, 0.24, WHITE], [0.24, 0.28, 0x5c3438], [0.28, 0.34, WHITE], [0.34, 0.5, 0xb83440], [0.5, 0.58, WHITE], [0.58, 0.64, 0xb83440], [0.64, 0.76, WHITE], [0.76, 1, 0xb83440]];
  for (const [a, e, color] of bands) { const p = lerp(z1, z0, a), q = lerp(z1, z0, e); b.face([[x0, y + 0.004, p], [x1, y + 0.004, p], [x1, y + 0.004, q], [x0, y + 0.004, q]], { w: 1, h: 0.1, seg: [4, 1], color }); }
  for (const [y0, y1, color] of [[0, 0.012, WHITE], [0.012, 0.024, 0xb83440], [0.024, 0.034, WHITE], [0.034, 0.052, 0xb83440], [0.052, 0.062, WHITE]]) b.face([[x0, y - y1, z1], [x1, y - y1, z1], [x1, y + 0.004 - y0, z1], [x0, y + 0.004 - y0, z1]], { w: 1, h: 0.02, seg: [4, 1], color });
  for (const [k, z] of [[0, -0.24], [1, -0.27], [2, -0.21]]) cable(b, Array.from({ length: 7 }, (_, i) => [lerp(-0.42, 0.46, i / 6), y + 0.006, z + 0.03 * Math.sin(i * 1.9 + k * 2)]), k === 1 ? 0xd8d4cc : BLACK);
  box(b, 0.34, 0.035, 0.05, 0.36, y, -0.28, 0xe8e4d8); for (let i = 0; i < 5; i++) b.quad({ size: [0.028, 0.028], at: [0.24 + i * 0.06, y + 0.036, -0.28], rot: FLAT, color: 0x8c887c }); // a row of sockets
  for (let i = 0; i < 4; i++) cable(b, [[0.2 + i * 0.05, y - 0.05, -0.31], [0.22 + i * 0.06, 0.42 - i * 0.05, -0.27], [0.3 + i * 0.03, 0.3 + i * 0.04, -0.3]]);
  cable(b, [[-0.2, 0.02, -0.28], [0.0, 0.008, -0.1], [0.3, 0.008, 0.04], [0.5, 0.008, -0.12], [0.72, 0.008, 0.02]]);
  return end(b, 'blue_table', 0.2);
}

/** A black loudspeaker with a pale cone. `top`: 'box' for a small grey one with a socket in it, 'paper' for a sheet with a drawing. */
export function blue_speaker(rig, { top = null } = {}) {
  const b = new Shaper(rig), w = 0.235, h = 0.375, d = 0.27, f = d / 2;
  b.extrude(rounded(w, h, 0.012, { base: true }), d, { front: 1, color: BLACK, cap: { color: 0x202024 } });
  b.lathe([[0.082, 0, 0x2c2c30], [0.078, 0.006, 0xc8c8c4], [0.066, 0.002, 0xdcdcd8], [0.03, 0.0025, 0xe8e8e4], [0.028, 0.008, 0xd0d0cc], [0, 0.018]], { sides: 14, at: [0, 0.135, f + 0.001], rot: OUT, color: 0xe4e4e0 });
  b.lathe([[0.05, 0, 0x2c2c30], [0.03, 0.002, 0x141418], [0.014, 0.004, 0x3c3c40], [0, 0.009]], { sides: 12, at: [0, 0.285, f + 0.001], rot: OUT, color: 0x3c3c40 }); b.quad({ size: [0.012, 0.012], at: [0.08, 0.035, f + 0.003], color: 0xd8f0ff, emissive: 1 });
  if (top === 'box') { const m = Shaper.matrix([0.015, h, 0.02], [0, -0.22, 0]); b.box({ size: [0.19, 0.045, 0.14], at: [0, 0, 0], matrix: m, faces: 'xXYzZ', color: 0xa8a8a8, per: { Z: { color: 0x2c2c30 } } }); for (const x of [-0.06, -0.02]) b.cylinder({ r: 0.012, h: 0.008, sides: 7, at: [x, 0.022, 0.071], rot: OUT, matrix: m, color: 0xb8b8b4 }); for (const x of [0.03, 0.065]) b.cylinder({ r: 0.009, h: 0.012, sides: 6, at: [x, 0.022, 0.071], rot: OUT, matrix: m, color: 0x54545c }); b.quad({ size: [0.009, 0.009], at: [0.005, 0.03, 0.0725], matrix: m, color: 0xf0f8ff, emissive: 1 }); cable(b, [[-0.035, h + 0.02, 0.1], [-0.02, h - 0.05, 0.16], [0.01, 0.2, 0.158], [0.02, 0.005, 0.15]], 0x8c9ca0); }
  if (top === 'paper') { const m = Shaper.matrix([0, h + 0.003, 0.01], [0, 0.12, 0]), at = (x, z) => [x, 0.0015, z]; b.quad({ size: [0.25, 0.2], rot: FLAT, matrix: m, color: 0xe8e6e0 }); // a house, and then trees
    b.poly([at(-0.03, 0.05), at(0.02, 0.05), at(0.02, 0.01), at(-0.03, 0.01)], { matrix: m, color: 0xb87c70 }).poly([at(-0.038, 0.01), at(0.028, 0.01), at(-0.005, -0.025)], { matrix: m, color: 0x7c5450 }); for (let i = 0; i < 7; i++) { const x = [-0.105, -0.08, -0.055, 0.045, 0.068, 0.09, 0.11][i], t = 0.05 + 0.02 * rand(i); b.poly([at(x - 0.012, 0.05), at(x + 0.012, 0.05), at(x, 0.05 - t)], { matrix: m, color: 0x6c8c74 }); } }
  return end(b, 'blue_speaker', 0);
}

/** Black laptop, red keys, a list of songs on the screen. */
export function blue_laptop(rig) {
  const b = new Shaper(rig), w = 0.38, d = 0.26, t = -0.3; box(b, w, 0.022, d, 0, 0, 0, 0x242428); b.quad({ size: [0.335, 0.115], at: [0, 0.023, -0.045], rot: FLAT, color: 0x5c1420 }); b.quad({ size: [0.1, 0.06], at: [-0.02, 0.0228, 0.08], rot: FLAT, color: 0x18181c });
  for (let j = 0; j < 4; j++) b.quad({ size: [0.33, 0.025], at: [0, 0.031, -0.09 + j * 0.0285], rot: FLAT, color: 0xe82844, emissive: 0.8 });
  const m = Shaper.matrix([0, 0.02, -d / 2], [t, 0, 0]); b.box({ size: [w, 0.245, 0.012], at: [0, 0, 0], matrix: m, faces: 'xXYzZ', color: 0x1c1c20 }); b.quad({ size: [0.35, 0.2], at: [0, 0.13, 0.0075], seg: [2, 2], matrix: m, tex: 'laptop_screen', emissive: 1 });
  return end(b, 'blue_laptop', 0);
}

/** The long keyboard with a box of lit squares to the left of it, and one with red lights to the right. */
export function blue_keys(rig) {
  const b = new Shaper(rig), w = 0.8, d = 0.24; box(b, w, 0.06, d, 0, 0, 0, 0x242428); b.quad({ size: [w - 0.04, 0.135], at: [0, 0.0615, 0.05], rot: FLAT, seg: [6, 1], color: 0xf0eeea }); for (let i = 0; i < 27; i++) if (![2, 6].includes(i % 7)) b.quad({ size: [0.0155, 0.078], at: [(i - 13) * 0.0272, 0.0665, 0.022], rot: FLAT, color: 0x101014 }); b.quad({ size: [w - 0.05, 0.014], at: [0, 0.054, d / 2 + 0.0015], color: 0xc8c4bc });
  for (let i = 0; i < 8; i++) b.cylinder({ r: 0.008, h: 0.014, sides: 5, at: [-0.18 + i * 0.035, 0.06, -0.075], color: 0x3c3c44 }); for (const [x, z, c] of [[-0.08, -0.045, 0xf04038], [0.0, -0.05, 0xf04038], [0.05, -0.09, 0xf07838], [0.14, -0.08, 0xf04038]]) dot(b, x, 0.0622, z, 0.012, c); b.quad({ size: [0.1, 0.03], at: [0.28, 0.0612, -0.08], rot: FLAT, color: 0xb4b4b0 });
  const p = Shaper.matrix([-0.53, 0, 0.0], [0, 0.04, 0]); b.box({ size: [0.21, 0.05, 0.3], at: [0, 0, 0], matrix: p, color: 0x28282c }); // sixteen squares: turquoise, white, one orange
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const c = (i * 7 + j * 5) % 11; b.quad({ size: [0.039, 0.039], at: [-0.069 + i * 0.046, 0.0512, 0.02 + j * 0.046], rot: FLAT, matrix: p, color: c === 4 ? 0xf0a040 : c % 3 === 0 ? 0xe8f4f4 : 0x38c8d0, emissive: 1 }); } for (let i = 0; i < 5; i++) b.quad({ size: [0.016, 0.012], at: [-0.05 + i * 0.026, 0.0512, -0.09 + (i % 2) * 0.02], rot: FLAT, matrix: p, color: 0xf07030, emissive: 1 });
  const q = Shaper.matrix([0.55, 0, 0.03], [0, -0.05, 0]); b.box({ size: [0.2, 0.055, 0.24], at: [0, 0, 0], matrix: q, color: 0x18181c }); for (const [x, z, c] of [[-0.06, -0.06, 0xf03030], [-0.02, -0.09, 0xf03030], [-0.07, 0.0, 0x40a058]]) b.quad({ size: [0.014, 0.014], at: [x, 0.0565, z], rot: FLAT, matrix: q, color: c, emissive: 1 }); cable(b, [[0.44, 0.03, 0.02], [0.4, 0.07, -0.08], [0.46, 0.075, -0.16], [0.52, 0.012, -0.19]], 0xe0dcd0);
  return end(b, 'blue_keys', 0);
}

/** A microphone on a boom, reaching in over the keys. */
export function blue_mic(rig) {
  const b = new Shaper(rig), K = 0x18181c; for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5, s = Math.sin(a), c = Math.cos(a); b.tube([[0, 0.14, 0], [s * 0.24, 0.012, c * 0.24]], 0.009, { sides: 4, color: K }); b.cylinder({ r: 0.014, h: 0.02, sides: 5, at: [s * 0.24, 0, c * 0.24], color: 0x0c0c10 }); }
  b.tube([[0, 0.1, 0], [0, 0.55, 0]], 0.012, { sides: 5, color: K }); b.tube([[0, 0.5, 0], [0, 0.93, 0]], 0.008, { sides: 5, color: 0x2c2c30 }); b.cylinder({ r: 0.02, h: 0.05, sides: 6, at: [0, 0.52, 0], color: 0x0c0c10 }); b.cylinder({ r: 0.022, h: 0.04, sides: 6, at: [0, 0.91, 0], color: 0x0c0c10 }); b.tube([[0.02, 0.93, 0], [0.05, 0.92, 0.02]], 0.007, { sides: 4, color: 0xa0a0a0 });
  b.tube([[-0.13, 0.89, 0.1], [0.17, 0.965, -0.14]], 0.006, { sides: 4, color: 0x2c2c30 }); b.tube([[0.15, 0.96, -0.125], [0.27, 0.94, -0.21]], (t) => lerp(0.011, 0.02, t), { sides: 6, color: 0x54545c }); b.lathe([[0.02, 0], [0.026, 0.02], [0.02, 0.045], [0, 0.052]], { sides: 7, at: [0.265, 0.941, -0.206], rot: [0, 0.96 - PI / 2, -PI / 2 - 0.2], color: 0x8c8c90 });
  cable(b, [[0.15, 0.955, -0.12], [0.06, 0.8, -0.05], [0.02, 0.4, 0.02], [0.06, 0.012, 0.1], [0.14, 0.008, 0.03]]); return end(b, 'blue_mic');
}

/** Wicker, square, with a bag in it that folds out over the rim. */
export function blue_bin(rig) {
  const b = new Shaper(rig), s = 0.26, h = 0.28; b.box({ size: [s, h, s], taper: 1.12, faces: 'xXzZ', tex: 'wicker', color: 0xb87c50 }); const r = s * 0.56 + 0.006, bag = { color: 0xdcdcdc, doubleSide: true };
  for (let k = 0; k < 4; k++) b.surf(5, 1, (u, v) => { const x = (u - 0.5) * 2 * r, y = lerp(h - 0.075 - 0.02 * Math.sin(u * 7 + k * 2), h + 0.012 + 0.008 * Math.sin(u * 9 + k), v), z = r + lerp(0.006, -0.004, v); return k === 0 ? [x, y, z] : k === 1 ? [z, y, -x] : k === 2 ? [-x, y, -z] : [-z, y, x]; }, { w: 0.3, h: 0.08, ...bag });
  b.face([[-r, h + 0.005, r], [r, h + 0.005, r], [r * 0.7, 0.13, r * 0.7], [-r * 0.7, 0.13, r * 0.7]], { w: 0.2, h: 0.2, ...bag, shade: () => 0.75 }); b.face([[r, h + 0.005, -r], [-r, h + 0.005, -r], [-r * 0.7, 0.13, -r * 0.7], [r * 0.7, 0.13, -r * 0.7]], { w: 0.2, h: 0.2, ...bag, shade: () => 0.7 }); for (const k of [-1, 1]) b.face([[k * r, h + 0.005, k * r], [k * r, h + 0.005, -k * r], [k * r * 0.7, 0.13, -k * r * 0.7], [k * r * 0.7, 0.13, k * r * 0.7]], { w: 0.2, h: 0.2, ...bag, shade: () => 0.8 });
  b.quad({ size: [r * 1.4, r * 1.4], at: [0, 0.132, 0], rot: FLAT, color: 0xa8a8a8 }); for (const [x, z, t] of [[-0.03, 0.02, 0.4], [0.04, -0.03, -0.7]]) b.box({ size: [0.12, 0.05, 0.08], at: [x, 0.14, z], rot: [0.5, t, 0.3], taper: 0.6, color: 0xf0ece4 }); return end(b, 'blue_bin');
}

/** White chest of drawers: two small drawers at the top and wide ones below them. */
export function blue_chest(rig) {
  const b = new Shaper(rig), w = 0.94, d = 0.44, h = 0.85, f = d / 2 - 0.025, W = 0xe8e4da; b.box({ size: [w - 0.05, h - 0.03, d - 0.05], at: [0, 0, 0], faces: 'xXZ', color: 0xd4d0c4, tex: 'plastic_white' });
  b.extrude(rounded(w, d, 0.05, { steps: 2 }), 0.035, { at: [0, h - 0.0175, 0], rot: FLAT, color: 0xf0ece4, tex: 'plastic_white', cap: { color: 0xf4f0e8 } }); b.quad({ size: [w - 0.02, d - 0.02], at: [0, h - 0.0352, 0], rot: OUT, color: 0x8c8878 });
  const front = (x, y, fw, fh) => { b.box({ size: [fw, fh, 0.016], at: [x, y, f + 0.007], faces: 'xXYyZ', color: W, tex: 'plastic_white' }); for (const s of fw > 0.5 ? [-0.26, 0.26] : [0]) b.lathe([[0.009, 0], [0.008, 0.008], [0.016, 0.013], [0.013, 0.021], [0, 0.023]], { sides: 7, at: [x + s, y + fh / 2, f + 0.014], rot: OUT, color: 0xf4f0e8 }); };
  for (const s of [-1, 1]) front(s * 0.215, 0.665, 0.41, 0.125); for (let i = 0; i < 3; i++) front(0, 0.075 + i * 0.196, 0.84, 0.184); return end(b, 'blue_chest', 0.2);
}
/** What lies on it: a red cloth with vines, a painting against the wall, and the contents of somebody's pockets. */
export function blue_chest_things(rig) {
  const b = new Shaper(rig), y = 0.004; b.quad({ size: [0.84, 0.36], at: [0, y - 0.001, 0.015], rot: FLAT, seg: [4, 2], tex: 'cloth_vines' });
  const m = Shaper.matrix([-0.06, 0, -0.105], [-0.2, 0, 0]); b.box({ size: [0.46, 0.44, 0.02], at: [0, 0, -0.01], matrix: m, faces: 'xXYz', color: 0xe4e0d4 }); b.quad({ size: [0.46, 0.44], at: [0, 0.22, 0], seg: [3, 3], matrix: m, tex: 'picture_owl' });
  b.lathe([[0.024, 0], [0.026, 0.004], [0.026, 0.105, 0x141c34], [0.022, 0.11, 0x141c34], [0.023, 0.15, 0x141c34], [0.012, 0.16], [0, 0.161]], { sides: 9, at: [0.06, 0, -0.03], color: 0x1c2c5c }); for (let i = 0; i < 3; i++) b.quad({ size: [0.026, 0.009], at: [0.06, 0.035 + i * 0.022, -0.0025], rot: [0, 0, 0.45], color: 0xc0c4cc });
  b.lathe([[0, 0], [0.02, 0.005], [0.028, 0.026], [0.02, 0.047], [0, 0.053]], { sides: 9, at: [0.14, 0, 0.03], color: 0xe4b09c }); // a wooden ball
  b.box({ size: [0.07, 0.055, 0.07], at: [-0.12, 0, 0.0], rot: [0, 0.3, 0], color: 0x1c1c20 }); b.lathe([[0.024, 0, 0xc0c4c8], [0.018, 0.003, 0x24282c], [0, 0.0035]], { sides: 11, at: [-0.12, 0.0555, 0.0], color: 0xb8bcc0 }); // a watch in its box
  b.lathe([[0.029, 0], [0.032, 0.01], [0.032, 0.13], [0.014, 0.155, 0xd8e4ec], [0.013, 0.185, 0x9cbcd0], [0, 0.188, 0x9cbcd0]], { sides: 9, at: [-0.3, 0, 0.0], color: 0xb0bccc });
  const q = Shaper.matrix([-0.33, 0.002, 0.1], [0, 0.5, 0]); b.box({ size: [0.1, 0.012, 0.016], at: [0, 0, 0], matrix: q, color: 0x202024 }); for (const [t, z] of [[0.3, 0.02], [-0.12, -0.012]]) b.box({ size: [0.11, 0.013, 0.012], at: [0.035, 0.004, z], rot: [0, t, 0], matrix: q, color: 0xb0b0b4 }); return end(b, 'blue_chest_things', 0);
}

/** Thin black curtains either side of the window, gathered at the left, a white rail, and a strip of the same cloth across the top. y = 0 is the rail. */
export function blue_curtains(rig, { width = 1.62 } = {}) {
  const b = new Shaper(rig), R = width / 2, K = 0x201c20; box(b, width, 0.035, 0.03, 0, -0.012, 0.075, 0xe8e8e4, { faces: 'xXyYZ' }); for (const s of [-1, 1]) box(b, 0.02, 0.03, 0.06, s * (R - 0.06), -0.01, 0.03, 0xc8c8c4, { faces: 'xXyY' });
  b.tube([[-R + 0.15, -0.045, 0.07], [R - 0.12, -0.045, 0.07]], 0.021, { sides: 6, color: 0x54504c }); b.surf(12, 2, (u, v) => [lerp(-R + 0.14, R - 0.1, u), lerp(-0.225, -0.05, v), 0.062 + 0.006 * Math.sin(u * 40)], { color: 0x5c524c, w: 1.4, h: 0.2, doubleSide: true, opacity: 0.86, transparent: true, shade: (p, u) => 0.9 + 0.12 * Math.sin(u * 31) });
  const hang = (x0, x1, low, tie) => b.surf(16, 7, (u, v) => { const y = lerp(-low, -0.004, v), k = tie ? 1 - 0.62 * Math.exp(-(((y + 0.99) / 0.28) ** 2)) - (y < -0.99 ? 0.25 : 0) : 1, X = tie ? lerp(x0, x0 + (x1 - x0) * k, u) : lerp(x0, x1, u); return [X, y, 0.09 + Math.sin(u * TAU * 5) * 0.022 * k]; }, { color: K, w: 0.4, h: low, doubleSide: true, shade: (p, u) => 1 + 0.75 * Math.max(0, Math.sin(u * TAU * 5 + 0.7)) });
  hang(-R, -R + 0.31, 1.72, true); hang(R - 0.16, R, 1.34, false);
  for (const s of [0, 1]) b.box({ size: [0.008, 1.15, 0.004], at: [R - 0.172 - s * 0.018, -1.22, 0.075], color: s ? 0x4c4640 : 0x6c645c }); // its fringe
  cable(b, [[-R - 0.0, -0.98, 0.02], [-R + 0.04, -1.01, 0.122], [-R + 0.13, -1.02, 0.122], [-R + 0.17, -1.0, 0.02]], 0xd8d4cc, 0.005); b.lathe([[0.016, 0], [0.02, 0.012], [0, 0.02]], { sides: 7, at: [-R, -0.98, 0.0], rot: OUT, color: 0xd8b878 }); return end(b, 'blue_curtains', 0);
}

/** Pale boards under the window, down to the floor. */
export function blue_sill(rig, { width = 1.5, high = 0.812 } = {}) {
  const b = new Shaper(rig), P = 0xe8dcc0; b.quad({ size: [width - 0.14, high], at: [0, high / 2, 0.022], seg: [4, 3], color: 0xd8ccb0 }); for (const s of [-1, 1]) box(b, 0.08, high, 0.026, s * (width / 2 - 0.04), 0, 0.0135, P, { faces: 'xXZ' }); return end(b, 'blue_sill', 0.2);
}
/** What stands in the window: a cactus, taller than its pot deserves, a white jug, a card. y = 0 is the board. */
export function blue_cactus(rig) {
  const b = new Shaper(rig);
  const x = 0.55, z = -0.075; b.lathe([[0.034, 0], [0.046, 0.06], [0.051, 0.06], [0.052, 0.078], [0.044, 0.078], [0, 0.07, 0x4c3424]], { sides: 9, at: [x, 0, z], color: 0xb85c30 });
  b.lathe([[0.034, 0.068], [0.037, 0.13], [0.032, 0.22], [0.024, 0.3], [0.019, 0.33], [0.022, 0.345], [0.016, 0.372], [0, 0.382]], { sides: 11, at: [x, 0, z], color: 0xa0704c, shade: (p, u) => 0.78 + 0.3 * Math.abs(Math.sin(u * TAU * 5.5)) }); for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 0.09 + (i / 26) * 0.26, r = lerp(0.038, 0.022, i / 26); b.quad({ size: [0.007, 0.007], at: [x + Math.sin(a) * r, y, z + Math.cos(a) * r], rot: [0, a, 0], color: 0xe0c498 }); }
  b.lathe([[0.034, 0], [0.04, 0.03], [0.026, 0.075], [0.03, 0.095], [0.02, 0.1], [0, 0.09]], { sides: 8, sz: 0.8, at: [0.42, 0, z], color: 0xe8e4dc }); b.tube([[0.385, 0.07, z], [0.365, 0.05, z], [0.385, 0.025, z]], 0.005, { sides: 3, color: 0xe0dcd4 }); // a little white jug
  b.box({ size: [0.1, 0.09, 0.004], at: [-0.17, 0, z], rot: [-0.2, 0.5, 0], color: 0xd4c4b0 }); return end(b, 'blue_cactus', 0);
}

/** Double bed with a frame of grey tubes, a dark blanket with flowers on it. */
export function blue_bed(rig) {
  const b = new Shaper(rig), w = 1.4, L = 2.02, z = L / 2 - 0.03, G = 0x9ca0a4, S = { sides: 5, color: G };
  const hoop = (Z, h, rails, r = 0.02) => { const x = w / 2 - 0.025, c = 0.13; b.tube([[-x, 0, Z], [-x, h - c, Z], [-x + c * 0.3, h - c * 0.3, Z], [-x + c, h, Z], [x - c, h, Z], [x - c * 0.3, h - c * 0.3, Z], [x, h - c, Z], [x, 0, Z]], r, S); for (const y of rails) b.tube([[-x, y, Z], [x, y, Z]], 0.008, { sides: 4, color: 0xb0b4b8, caps: false }); };
  hoop(-z, 1.17, [1.06, 0.96, 0.87, 0.77, 0.66]); hoop(z, 0.72, [0.61, 0.5]); for (const s of [-1, 1]) b.tube([[s * (w / 2 - 0.03), 0.3, -z], [s * (w / 2 - 0.03), 0.3, z]], 0.018, { ...S, caps: false }); b.box({ size: [w - 0.09, 0.2, L - 0.12], at: [0, 0.3, 0], taper: 0.985, tex: 'sheet', color: 0xdcdce0 });
  b.surf(12, 9, (u, v) => { const q = Math.min(u, 1 - u) * 12, side = u < 0.5 ? -1 : 1, Z = lerp(z - 0.05, -0.38, v); return [side * (w / 2 - 0.006) * (1 - Math.max(0, q - 1) / 5), lerp(0.24 + 0.03 * Math.sin(v * 9), 0.545 + 0.018 * Math.sin(u * 9 + v * 13) + 0.014 * Math.sin(v * 21), Math.min(1, q)), Z]; }, { tex: 'blanket_flowers', w: 1.5, h: 1.4 });
  b.surf(8, 2, (u, v) => [(u - 0.5) * (w - 0.08), 0.548 + 0.025 * Math.sin(v * PI) + 0.012 * Math.sin(u * 11), lerp(-0.33, -0.52, v)], { color: 0xc8b8bc, w: 1.3, h: 0.2 }); for (const s of [-1, 1]) b.lathe([[0, -0.07], [0.27, -0.045], [0.31, 0], [0.27, 0.045], [0, 0.07]], { sides: 10, pow: 5, sz: 0.68, at: [s * 0.32, 0.61, -z + 0.27], rot: [0.32, s * 0.06, 0], tex: s < 0 ? 'blanket_flowers' : 'pillow', color: s < 0 ? 0xffffff : 0xdcdce4 }); return end(b, 'blue_bed', 0.2);
}

/** The other desk, in the corner behind the door: dark, a black screen, papers, and whatever was put down on it. */
export function blue_corner_desk(rig) {
  const b = new Shaper(rig), w = 1.06, d = 0.48, y = 0.73, K = 0x3c3430; box(b, w, 0.028, d, 0, y - 0.028, 0, 0x4c423c, { faces: 'xXyYzZ', tex: 'wood_dark' }); for (const s of [-1, 1]) b.box({ size: [0.028, y - 0.028, d - 0.04], at: [s * (w / 2 - 0.03), 0, 0], color: K }); box(b, w - 0.08, 0.3, 0.018, 0, 0.36, -d / 2 + 0.05, K, { faces: 'yzZ' });
  const m = Shaper.matrix([-0.14, y, -0.1], [0, 0.12, 0]); box(b, 0.22, 0.012, 0.15, 0, 0, 0, BLACK, { matrix: m }); box(b, 0.05, 0.12, 0.03, 0, 0, -0.03, BLACK, { matrix: m, faces: 'xXzZ' }); b.box({ size: [0.5, 0.31, 0.03], at: [0, 0.1, 0], matrix: m, faces: 'xXyYzZ', color: 0x18181c }); b.quad({ size: [0.47, 0.275], at: [0, 0.257, 0.0165], matrix: m, color: 0x242c38, shade: (p, u, v) => 0.8 + 0.6 * Math.max(0, 1 - Math.abs(u + v - 1.1) * 3) });
  box(b, 0.4, 0.018, 0.13, -0.14, y, 0.09, 0x24242a); for (let j = 0; j < 3; j++) b.quad({ size: [0.37, 0.024], at: [-0.14, y + 0.019, 0.052 + j * 0.036], rot: FLAT, color: 0x3c3c44 }); b.lathe([[0.02, 0], [0.028, 0.012], [0, 0.028]], { sides: 7, sz: 1.5, at: [-0.41, y, 0.1], color: 0x202026 });
  for (const [x, z, t, h] of [[0.32, 0.08, 0.25, 0.006], [0.38, 0.06, -0.1, 0.012], [0.33, -0.06, 0.5, 0.004]]) b.box({ size: [0.21, h, 0.27], at: [x, y, z], rot: [0, t, 0], color: 0xe8e6e0 }); b.lathe([[0.036, 0], [0.038, 0.09], [0.032, 0.09], [0, 0.07, 0x2c2018]], { sides: 8, at: [0.46, y, -0.18], color: 0x34404c }); box(b, 0.16, 0.1, 0.13, 0.26, y + 0.006, -0.15, 0x202024); box(b, 0.12, 0.05, 0.1, 0.25, y + 0.106, -0.15, 0x34343a);
  cable(b, [[-0.12, y + 0.03, -0.2], [-0.2, 0.6, -0.225], [-0.26, 0.3, -0.2], [-0.24, 0.01, -0.1]]); box(b, 0.17, 0.4, 0.38, -0.38, 0.0, -0.02, 0x202024, { faces: 'xXYzZ' }); b.quad({ size: [0.008, 0.008], at: [-0.34, 0.34, 0.1715], color: 0x60a0f0, emissive: 1 }); return end(b, 'blue_corner_desk', 0.2);
}

/** A black office chair with a high back, rounded at the top. */
export function blue_office_chair(rig) {
  const b = new Shaper(rig), K = 0x202024, H = 0.46; for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, s = Math.sin(a), c = Math.cos(a); b.tube([[0, 0.1, 0], [s * 0.24, 0.065, c * 0.24]], (t) => lerp(0.022, 0.014, t), { sides: 4, color: 0x2c2c30 }); b.cylinder({ r: 0.022, h: 0.06, sides: 6, at: [s * 0.235, 0, c * 0.235], color: 0x101014 }); } b.cylinder({ r: 0.022, h: H - 0.12, sides: 6, at: [0, 0.09, 0], color: 0x54545c });
  b.lathe([[0.2, 0], [0.25, 0.025], [0.24, 0.075], [0, 0.09]], { sides: 12, pow: 4, sz: 0.94, at: [0, H - 0.04, 0.015], color: K });
  const back = [[-0.17, 0], [0.17, 0], [0.215, 0.14], [0.21, 0.42], [0.18, 0.62], [0.12, 0.7], [0, 0.73], [-0.12, 0.7], [-0.18, 0.62], [-0.21, 0.42], [-0.215, 0.14]]; b.extrude(back, 0.075, { at: [0, H + 0.07, -0.2], rot: [-0.08, 0, 0], front: 0.94, back: 0.92, caps: 'fb', color: K, cap: { color: 0x28282c } }); for (const y of [0.2, 0.38, 0.54]) b.quad({ size: [0.33, 0.008], at: [0, H + 0.07 + y, -0.158 - y * 0.08], rot: [-0.08, 0, 0], color: 0x141418 });
  box(b, 0.07, 0.16, 0.025, 0, H - 0.03, -0.215, 0x2c2c30, { faces: 'xXzZ' }); for (const s of [-1, 1]) { b.tube([[s * 0.2, H, 0.02], [s * 0.25, H + 0.05, 0], [s * 0.25, H + 0.2, -0.02]], 0.014, { sides: 4, color: 0x2c2c30 }); box(b, 0.05, 0.028, 0.24, s * 0.245, H + 0.2, 0.0, 0x18181c, { faces: 'xXyYzZ' }); } return end(b, 'blue_office_chair', 0.2);
}

/** A white lamp on a jointed arm, screwed to the wall, its flex in loops below it. */
export function blue_wall_lamp(rig, { on = false } = {}) {
  const b = new Shaper(rig), W = 0xe8e8e4; box(b, 0.055, 0.11, 0.02, 0, -0.055, 0.0105, W); b.tube([[0, 0.02, 0.02], [0.012, 0.13, 0.045], [0.03, 0.25, 0.06]], (t) => lerp(0.02, 0.011, t), { sides: 5, color: W }); b.tube([[0.006, 0.04, 0.05], [0.026, 0.23, 0.075]], 0.004, { sides: 3, color: 0xa8a8a4 }); b.lathe([[0.018, 0], [0.018, 0.02], [0, 0.026]], { sides: 7, at: [0.03, 0.245, 0.06], rot: [0.3, 0, 0], color: 0xc8c8c4 });
  b.lathe([[0.05, 0], [0.043, 0.04], [0.022, 0.07], [0, 0.076]], { sides: 11, at: [0.062, 0.215, 0.085], rot: [0.35, 0, -0.55], color: W, doubleSide: true }); cable(b, Array.from({ length: 15 }, (_, i) => { const t = i / 14, a = t * TAU * 1.25; return [0.05 + 0.035 * Math.cos(a) * (0.4 + t), lerp(0.24, -0.27, t) + 0.07 * Math.sin(a), 0.016 + 0.008 * Math.sin(a * 2)]; }), 0xdcdcd4, 0.006); cable(b, [[0.05, -0.27, 0.012], [-0.01, -0.36, 0.01], [-0.05, -0.62, 0.01]], 0xdcdcd4, 0.006);
  const g = b.done({ name: 'blue_wall_lamp' }), l = new Shaper(rig); l.lathe([[0, 0.004], [0.03, 0.012], [0.02, 0.035], [0, 0.04]], { sides: 8, at: [0.062, 0.215, 0.085], rot: [0.35, 0, -0.55], color: 0xfff4dc, emissive: 1 }); const m = l.build().children[0]; g.add(m); const q = lamp(g, [m], { on }); return finish(g, { states: { on: q.set }, update: q.update });
}

// ---- the closet: nobody has said yet what was in it --------------------------------------------------------------------

/** The far end of it: a shelf right across with cases on it, a rail of clothes under that, shoes and a box on the floor. */
export function blue_closet_end(rig) {
  const b = new Shaper(rig), w = 0.66, d = 0.62, back = -d / 2; box(b, w, 0.025, 0.42, 0, 1.68, back + 0.21, 0xf0c890, { faces: 'yYZ', tex: PINE }); for (const s of [-1, 1]) box(b, 0.02, 0.05, 0.4, s * (w / 2 - 0.01), 1.63, back + 0.2, 0xd8a870, { faces: 'xXyZ', tex: PINE }); b.tube([[-w / 2, 1.58, -0.04], [w / 2, 1.58, -0.04]], 0.013, { sides: 6, color: 0xb0b0ac, caps: false });
  const C = [0x34486c, 0x7c3034, 0xc8c0a8, 0x3c4c3c, 0x2c2c34, 0x8c7050, 0x5470a0]; C.forEach((c, i) => { const x = -0.265 + i * 0.088, len = [0.86, 0.62, 0.7, 1.0, 0.66, 0.92, 0.6][i], t = (rand(i + 2) - 0.5) * 0.25; b.surf(2, 4, (u, v) => { const k = lerp(0.98, 0.52, smooth(0.72, 1, v)); return [x + (u - 0.5) * 0.06 + 0.008 * Math.sin(v * 5 + i), lerp(1.55 - len, 1.55, v), -0.04 + 0.2 * k + 0.02 * Math.sin(u * PI) + (u - 0.5) * t * 0.1]; }, { color: c, w: 0.1, h: len, doubleSide: true }); for (const s of [-1, 1]) b.surf(2, 4, (u, v) => { const k = lerp(0.98, 0.52, smooth(0.72, 1, v)); return [x + s * (0.026 + 0.016 * Math.sin(v * 3)) + 0.008 * Math.sin(v * 5 + i), lerp(1.55 - len, 1.55, v), -0.04 + (u - 0.5) * 0.4 * k]; }, { color: dim(c, 0.88), w: 0.4, h: len, doubleSide: true }); b.tube([[x, 1.545, -0.04], [x, 1.575, -0.028], [x, 1.598, -0.04]], 0.004, { sides: 3, color: 0x8c8c8c }); });
  box(b, 0.5, 0.17, 0.32, -0.05, 1.705, back + 0.2, 0x6c4030, { tex: 'wood_dark' }); for (const x of [-0.2, 0.1]) box(b, 0.03, 0.174, 0.326, x, 1.704, back + 0.2, 0x4c2c20); b.tube([[-0.1, 1.79, back + 0.365], [-0.08, 1.81, back + 0.385], [-0.02, 1.81, back + 0.385], [0, 1.79, back + 0.365]], 0.008, { sides: 4, color: 0x3c2418 }); box(b, 0.36, 0.14, 0.28, -0.08, 1.876, back + 0.19, 0xc09868); b.quad({ size: [0.36, 0.03], at: [-0.08, 1.95, back + 0.3315], color: 0xd8c8a0 }); // a suitcase, and a box on it
  box(b, 0.34, 0.24, 0.3, -0.14, 0, back + 0.17, 0xb88c58); b.quad({ size: [0.05, 0.24], at: [-0.14, 0.12, back + 0.3215], color: 0xd0b484 }); for (const [x, c] of [[0.1, 0xd8d4cc], [0.21, 0xd8d4cc]]) { b.box({ size: [0.08, 0.075, 0.12], at: [x, 0, -0.06], color: c }); b.box({ size: [0.078, 0.05, 0.13], at: [x, 0, 0.06], taper: 0.86, color: dim(c, 1.05) }); } return end(b, 'blue_closet_end', 0.25);
}

/** The rest of the roll: what was left over of the blue paper and of the border, standing in the corner with a paste brush. */
export function blue_paper_rolls(rig) {
  const b = new Shaper(rig); for (const [x, z, h, r, c, t] of [[-0.05, -0.03, 0.53, 0.04, 0x3c5cb0, 0.03], [0.045, -0.04, 0.53, 0.032, 0x4464b8, -0.05], [0.0, 0.045, 0.17, 0.036, 0x44444a, 0]]) { b.lathe([[r, 0], [r, h], [r * 0.45, h, 0xe4e0d4], [r * 0.4, h - 0.02, 0x3c3428], [0, h - 0.02, 0x3c3428]], { sides: 9, at: [x, 0, z], rot: [0, 0, t], color: c, ...(h > 0.3 ? { tex: 'wallpaper_blue', color: 0xe8ecf8 } : {}) }); if (h < 0.3) for (const y of [0.012, 0.15]) b.lathe([[r + 0.001, y], [r + 0.001, y + 0.008]], { sides: 9, at: [x, 0, z], color: 0xe0dccc }); } return end(b, 'blue_paper_rolls');
}
