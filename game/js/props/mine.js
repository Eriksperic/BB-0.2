// What belongs to the mine behind the endless hall: the cart, the torches, the track, and the rock that comes through the wallpaper.
import { Shaper, finish, lerp, rand, dim, PI, TAU } from './shapes.js';
import { HALL_END, HEAD_END } from '../house/dream.js';

const ROCK = { tex: 'cave_rock' }, WOOD = 'pine_boards', IRON = 0x4a4644;

/** A lump of rock half sunk in whatever is behind it. */
export function lump(b, at, r, seed, color = 0x8c8078, squash = 1) {
  return b.surf(6, 4, (u, v) => { const a = u * TAU + PI, e = (v - 0.5) * PI, k = r * (0.78 + 0.44 * rand(seed + (Math.round(u * 6) % 6) * 7 + Math.round(v * 4) * (v > 0.01 && v < 0.99 ? 13 : 0))); return [at[0] + Math.sin(a) * Math.cos(e) * k, at[1] + Math.sin(e) * k * squash, at[2] + Math.cos(a) * Math.cos(e) * k]; }, { ...ROCK, color, w: r * 5, h: r * 3, flat: false });
}

/** Rails and sleepers along +Z from z0 to z1. */
function track(b, z0, z1) {
  for (const s of [-1, 1]) b.box({ size: [0.05, 0.07, z1 - z0], at: [s * 0.34, 0.05, (z0 + z1) / 2], faces: 'xXY', color: 0x8c8480 });
  for (let z = z0 + 0.3, i = 0; z < z1; z += 0.7, i++) b.box({ size: [1.05 + rand(i) * 0.1, 0.06, 0.16], at: [0, 0, z], rot: [0, (rand(i + 9) - 0.5) * 0.08, 0], faces: 'xXYzZ', tex: WOOD, color: dim(0x8c6c50, 0.8 + rand(i) * 0.3) });
}

/** The rock breaking through the walls of the hall, thicker the further you get. x = 0 is the middle of the hall, z as in the house. */
export function hall_rocks(rig) {
  const b = new Shaper(rig);
  for (let i = 0; i < 20; i++) { const k = i / 19, z = lerp(25, HALL_END - 0.4, k ** 0.75), s = i % 2 ? 1 : -1, y = [0, 2.5, 1.2][i % 3] + rand(i) * 0.3; lump(b, [s * (1.16 + rand(i + 3) * 0.05), y, z], lerp(0.13, 0.42, k), i * 31, dim(0x9c9088, 0.9 + rand(i) * 0.2), 1.5); }
  return finish(b.done({ name: 'hall_rocks' }));
}

/** The head of the mine: a rough room, timber, and a track that goes into the dark. z = 0 is the end of the hall. */
export function head_rocks(rig) {
  const b = new Shaper(rig), len = HEAD_END - HALL_END, far = len - 0.05;
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) lump(b, [s * (2.65 + rand(i * 3 + s) * 0.15), [0.1, 2.9, 1.6][i % 3], 0.6 + i * 1.15], 0.45 + rand(i + s * 5) * 0.3, i * 17 + s, 0x80746c, 1.2);
  b.quad({ size: [2.1, 2.3], at: [0, 1.15, far - 0.02], rot: [0, PI, 0], color: 0x050406, emissive: 1 }); // where the track goes
  for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; lump(b, [Math.cos(a) * 1.3, 0.3 + Math.sin(a) * 2.1, far], 0.42, i * 11 + 3, 0x70645c); }
  for (const z of [3.2, 8.6]) { for (const s of [-1, 1]) b.box({ size: [0.18, 2.7, 0.18], at: [s * 1.55, 0, z], faces: 'xXzZ', tex: WOOD, color: 0x7c5c40 }); b.box({ size: [3.5, 0.2, 0.2], at: [0, 2.65, z], tex: WOOD, color: 0x74543c, faces: 'xXyzZ' }); }
  track(b, 4.6, far);
  return finish(b.done({ name: 'head_rocks' }));
}

/** An iron tub on four wheels, deep enough to sit in. y = 0 is the ground under the sleepers; its front is +Z. */
export function mine_cart(rig) {
  const b = new Shaper(rig), y = 0.38, h = 0.5, rust = 0x8c5840;
  const side = (x0, x1, z0, z1, out) => b.face([[x0 * 0.82, y, z0 * 0.86], [x1 * 0.82, y, z1 * 0.86], [x1, y + h, z1], [x0, y + h, z0]], { w: 1, h, seg: [3, 2], tex: 'cave_rock', color: out ? rust : dim(rust, 0.55) });
  const X = 0.5, Z = 0.75;
  for (const k of [[-X, X, Z, Z], [X, X, Z, -Z], [X, -X, -Z, -Z], [-X, -X, -Z, Z]]) { side(...k, true); side(k[1], k[0], k[3], k[2], false); }
  b.box({ size: [0.8, 0.02, 1.25], at: [0, y, 0], faces: 'Yy', tex: WOOD, color: 0x5c4434 });
  for (const s of [-1, 1]) {
    b.box({ size: [0.05, 0.05, Z * 2 + 0.08], at: [s * X, y + h - 0.02, 0], color: IRON }); b.box({ size: [X * 2, 0.05, 0.05], at: [0, y + h - 0.02, s * Z], color: IRON });
    b.box({ size: [0.03, h, 0.06], at: [s * 0.47, y, 0], rot: [0, 0, -s * 0.18], color: IRON });
    for (const z of [-0.42, 0.42]) { b.cylinder({ r: 0.16, h: 0.06, sides: 9, at: [s * 0.34 - 0.03, 0.27, z], rot: [0, 0, -PI / 2], caps: 'tb', color: 0x3c3836 }); b.cylinder({ r: 0.04, h: 0.03, sides: 5, at: [s * 0.34 + s * 0.03, 0.27, z], rot: [0, 0, -s * PI / 2], color: 0x7c746c }); }
  }
  b.box({ size: [0.1, 0.1, 1.5], at: [0, 0.28, 0], color: IRON });
  return finish(b.done({ name: 'mine_cart' }));
}

/** A torch in an iron ring on a wall, its front away from the wall. The flame moves by itself; `wind` 0..1 lays it over. */
export function mine_torch(rig) {
  const b = new Shaper(rig);
  b.tube([[0, -0.28, 0.06], [0, 0.18, 0.2]], (t) => lerp(0.022, 0.036, t), { sides: 5, tex: WOOD, color: 0x6c4c34 }); b.box({ size: [0.1, 0.14, 0.03], at: [0, -0.12, 0.015], color: IRON }); b.lathe([[0.04, 0], [0.055, 0.07], [0.03, 0.09]], { sides: 6, at: [0, 0.14, 0.19], color: 0x2c2420 });
  const g = b.done({ name: 'mine_torch' }), f = new Shaper(rig);
  f.lathe([[0.03, 0], [0.065, 0.07, 0xff8c28], [0.04, 0.18, 0xffb840], [0, 0.34, 0xff7020]], { sides: 6, color: 0xff6c18, emissive: 1, fog: 0.5 }); f.lathe([[0.02, 0.02], [0.034, 0.08], [0, 0.2]], { sides: 5, color: 0xfff0b0, emissive: 1, fog: 0.5, at: [0, 0, 0.045] });
  const flame = f.build(), odd = rand(g.id) * 20; flame.position.set(0, 0.2, 0.2); g.add(flame);
  let wind = 0;
  return finish(g, { parts: { flame }, states: { wind: (v) => { wind = v; } }, update(dt, t) { const k = t + odd; flame.scale.set(1 + 0.12 * Math.sin(k * 11), 1 + 0.2 * Math.sin(k * 7.3) + 0.12 * Math.sin(k * 17), 1); flame.rotation.set(wind * 0.5 + 0.06 * Math.sin(k * 5), 0, 0.1 * Math.sin(k * 6.1) + wind * 0.9 + wind * 0.15 * Math.sin(k * 13)); } });
}

