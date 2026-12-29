// The smaller bedroom as it was some years ago: blue paper with a border from space, and what stood about in it. Painted by hand.
import { Px, rng, noise, mix } from './paint.js';

const add = (c, v, r = 1, g = 1, b = 1) => { c[0] += v * r; c[1] += v * g; c[2] += v * b; };
const TAU = Math.PI * 2;

/** Sponged blue: two sizes of cloud, no pattern. */
export function wallpaper_blue() {
  const r = rng('bluepaper'), p = new Px(64, 64, 0x4268c4, { wrap: true }), a = noise(r, 4), b = noise(r, 11), c2 = noise(r, 26);
  p.each((c, x, y) => { const u = x / 64, v = y / 64; add(c, a(u, v) * 9 + b(u, v) * 10 + c2(u, v) * 7, 0.9, 1, 1.05); });
  return p.out({ colors: 14, dither: 0.6 });
}

/** A strip of film from the moon: a row of holes above and below, a shuttle, a lander, somebody in a white suit, and the ground. */
export function border_space() {
  const W = 128, H = 32, r = rng('spaceborder'), p = new Px(W, H, 0x34343a, { ss: 3 }), n = noise(r, 22, 6);
  const PALE = 0xd8d4c4, GREY = 0x9c9a94, MID = 0x74747a, DARK = 0x24242a, CREAM = 0xe8d8a8;
  for (let i = 0; i < 26; i++) p.ellipse(r.range(0, W), r.range(5, 24), 0.4, 0.4, 0xb8b8b0, r.range(0.4, 1));
  // the ground: pale hills with a shadow side
  for (const [x, y, rx, ry] of [[14, 31, 24, 6.5], [14 + W, 31, 24, 6.5], [58, 32, 26, 5], [102, 31, 24, 7], [102 - W, 31, 24, 7]]) { p.ellipse(x, y, rx, ry, PALE); p.ellipse(x + rx * 0.35, y + 1.5, rx * 0.6, ry * 0.7, 0xc0bcae); }
  for (const [x, y] of [[8, 28], [24, 28.5], [55, 29.5], [96, 27.5], [112, 28.5]]) p.ellipse(x, y, 2.6, 0.9, GREY).ellipse(x + 0.4, y + 0.3, 1.8, 0.5, MID);
  // the shuttle, climbing to the right
  const at = (x, y, t) => (q) => [x + q[0] * Math.cos(t) + q[1] * Math.sin(t), y + q[0] * Math.sin(t) - q[1] * Math.cos(t)], S = at(33, 13, -0.38);
  p.poly([[-16, -2.4], [9, -3], [15, -0.6], [16.5, 0.6], [12, 2.6], [-15, 3.4]].map(S), PALE).poly([[-15, -2.4], [3, -3], [-14, -9]].map(S), GREY).poly([[-15, 3], [-8, 3], [-16, 8.5]].map(S), 0xc4c0b4).poly([[-16, -2.4], [9, -3], [15, -0.6], [-16, -0.4]].map(S), GREY).poly([[10, 1], [13.4, 0.8], [11.6, 2.3], [9.6, 2.4]].map(S), DARK).poly([[-19, -1.6], [-16, -2], [-16, 2.4], [-19, 1.8]].map(S), DARK);
  // the lander on its legs, a yellow light behind it
  p.ellipse(78, 10, 8.5, 5.5, CREAM).ellipse(72.5, 11, 3.5, 3, CREAM); p.poly([[70, 12], [74, 8.5], [83, 9], [87, 13], [85, 19], [72, 19]], PALE).poly([[79, 9.5], [83, 9], [87, 13], [85, 19], [80, 19]], GREY).rect(73.5, 11.5, 4, 3.5, MID).poly([[69, 19], [88, 19], [86, 22], [71, 22]], 0xb8b4a4);
  for (const [a, b] of [[71, 66], [86, 91], [77, 75], [81, 83]]) p.limb(a, 21, 0.7, b, 27, 0.6, PALE).ellipse(b, 27, 1.6, 0.7, PALE);
  // the astronaut, one arm up
  p.ellipse(111, 8.5, 3.7, 3.7, PALE).ellipse(112, 8.8, 2.5, 2.1, 0x54607c).ellipse(111.3, 8, 0.8, 0.6, 0xc8d4e4); p.poly([[107, 12], [115, 12], [116, 20], [107, 20]], PALE).rect(105, 12, 3, 7, GREY).rect(109.5, 14, 3.4, 2.4, MID);
  p.limb(115, 13.5, 1.6, 121, 9, 1.3, PALE).limb(107.5, 14, 1.6, 103, 18, 1.3, PALE).limb(109, 20, 1.8, 107, 26, 1.7, PALE).limb(114, 20, 1.8, 117, 25.5, 1.7, 0xc4c0b4);
  p.ellipse(56, 9, 3.4, 3.4, CREAM).ellipse(57.2, 8.4, 2.8, 2.8, 0x34343a); // a planet, most of it dark
  p.each((c, x, y) => add(c, n(x / W, y / H) * 9));
  for (const y of [0, H - 3]) { p.rect(0, y, W, 3, 0x2c2c30); for (let x = 1; x < W; x += 4) p.rect(x, y + 0.7, 2, 1.6, 0xe0dccc); }
  return p.out({ colors: 16, dither: 0.35 });
}

/** The cloth on the chest of drawers: a red edge, a pale band with vines going round, red in the middle with four flowers in a row. */
export function cloth_vines() {
  const W = 128, H = 64, p = new Px(W, H, 0x8c2430, { ss: 2 }), PALE = 0xe4d8bc, RED = 0x942c38, BROWN = 0x4c2c2c, r = rng('vines');
  p.rect(9, 7, W - 18, H - 14, PALE).rect(27, 23, W - 54, H - 46, 0x8c2430);
  const curl = (x, y, a, s) => { let q = [x, y]; for (let i = 1; i <= 12; i++) { const t = a + i * 0.42 * s, k = 5.6 * (1 - i / 17), n = [x + Math.cos(t) * k, y + Math.sin(t) * k]; if (i > 1) p.limb(...q, 0.5, ...n, 0.45, BROWN); q = n; } p.ellipse(...q, 1.1, 1.1, RED); };
  const round = []; for (let x = 18; x <= W - 18; x += 11.5) round.push([x, 15, 0], [x, H - 15, Math.PI]); for (let y = 26; y < H - 20; y += 11.5) round.push([18, y, 1.5], [W - 18, y, -1.5]);
  round.forEach(([x, y, a], i) => { curl(x, y, a + (i % 2 ? 0.6 : -0.6), i % 2 ? 1 : -1); p.ellipse(x + 5.7, y + (i % 2 ? 3 : -3), 1.5, 1, RED, 1, 0.6); });
  for (let i = 0; i < 4; i++) { const x = 40 + i * 16, y = H / 2; for (let k = 0; k < 6; k++) p.ellipse(x + Math.cos((k / 6) * TAU) * 2.4, y + Math.sin((k / 6) * TAU) * 2.4, 1.3, 1.3, PALE); p.ellipse(x, y, 1.1, 1.1, 0xb86c50); }
  p.each((c) => add(c, (r() - 0.5) * 5)); return p.out({ colors: 12, dither: 0.35 });
}

/** Somebody's painting, in colours straight from the tube: a yellow owl that has only just been woken. An animal of our own. */
export function picture_owl() {
  const p = new Px(64, 64, 0x3ca4b0, { ss: 2 }), Y = 0xf0c010, K = 0x18181c;
  p.poly([[0, 0], [30, 0], [18, 16], [0, 26]], 0x2c2c30).poly([[40, 0], [64, 0], [64, 22], [50, 14]], 0xd83c74).poly([[0, 44], [14, 40], [20, 64], [0, 64]], 0x4c9c78).poly([[46, 52], [64, 40], [64, 64], [40, 64]], 0x2c2c30).poly([[54, 24], [64, 20], [64, 44], [56, 40]], 0xf08c5c);
  p.ellipse(32, 38, 22, 25, Y).poly([[12, 24], [11, 4], [28, 15]], Y).poly([[52, 24], [53, 4], [36, 15]], Y).poly([[14, 16], [13, 8], [20, 13]], 0xd83c74).poly([[50, 16], [51, 8], [44, 13]], 0xd83c74);
  for (const [x, lid] of [[22, 27], [42, 24]]) { p.ellipse(x, 28, 8, 8, 0xe07c1c).ellipse(x, 28, 6.4, 6.4, 0xf4ecd8).ellipse(x + 1, 29.5, 2.6, 2.6, K).rect(x - 8, 19, 16, lid - 19, 0xd8a008); p.limb(x - 7, lid, 0.7, x + 7, lid, 0.7, K); }
  p.poly([[29, 34], [35, 34], [32, 42]], 0xe05c1c); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - (j % 2); i++) { const x = 23 + i * 6 + (j % 2) * 3, y = 47 + j * 5; p.limb(x - 2, y, 0.6, x, y + 2, 0.6, 0xa87808).limb(x, y + 2, 0.6, x + 2, y, 0.6, 0xa87808); }
  return p.out({ colors: 16, dither: 0.2 });
}

/** A dark blanket with pink and white flowers. */
export function blanket_flowers() {
  const r = rng('bedflowers'), p = new Px(64, 64, 0x2c2a34, { wrap: true, ss: 2 });
  for (let i = 0; i < 10; i++) p.limb(r.range(0, 64), r.range(0, 64), 0.6, r.range(0, 64), r.range(0, 64), 0.4, 0x4c5c4c, 0.7);
  [[12, 12, 7], [42, 8, 6], [28, 32, 8], [56, 34, 6], [10, 50, 6], [44, 54, 7]].forEach(([x, y, s], i) => { const C = i % 2 ? 0xe0c8c4 : 0xd89c9c; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU + i; p.ellipse(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.48, s * 0.4, mix(C, 0xffffff, k * 0.05), 1, a); } p.ellipse(x, y, s * 0.24, s * 0.24, 0xb45c5c); p.ellipse(x + s, y + s * 0.7, 2.4, 1.2, 0x5c7058, 1, 0.7); });
  return p.out({ colors: 14, dither: 0.35 });
}

/** A list of songs, too small to read, and somebody's round picture in the corner. */
export function laptop_screen() {
  const r = rng('laptop'), p = new Px(64, 40, 0x1c3450); p.rect(0, 0, 11, 40, 0x142840).rect(53, 0, 11, 40, 0x182c48).rect(0, 36, 64, 4, 0x0c1828);
  for (let y = 9; y < 34; y += 4) { p.rect(14, y, r.int(6, 12), 2, 0xb0c8dc).rect(29, y, r.int(4, 8), 2, 0x6c8cac).rect(41, y, r.int(4, 9), 2, 0x6c8cac).rect(2, y, r.int(4, 7), 2, 0x5c7c9c); }
  p.rect(14, 3, 16, 3, 0xe0e8f0).rect(33, 4, 6, 1, 0x7c9cb8).ellipse(5.5, 31, 3.4, 3.4, 0xe0d0c4).ellipse(5.5, 31, 1.6, 1.6, 0xb06050); for (let y = 4; y < 34; y += 5) p.rect(55, y, 3, 3, 0xc8b4a8).rect(59, y + 1, 4, 1, 0x8ca4bc);
  for (let x = 2; x < 20; x += 3) p.rect(x, 37, 2, 2, r.pick([0xe0e8f0, 0x4c8cc8, 0xd0a040])); return p.out({ colors: 16, dither: 0.1 });
}

/** The far side of the room as the window shows it at night: 4.6 m across, dim, the lamp and the light things clearest. */
export function window_blue_room() {
  const W = 128, p = new Px(W, W, 0x0c1018, { ss: 2 }), r = rng('reflected'), n = noise(r, 9), k = W / 4.6, X = (x) => 64 + (x - 1.03) * k, Y = (y) => (1 - 0.38 - (y - 1.45) / 4.6) * W; // x from the wall with the closet, y from the floor, in metres
  const R = (x0, x1, y0, y1, c, a = 1) => p.rect(X(x0), Y(y1), (x1 - x0) * k, (y1 - y0) * k, c, a);
  R(-2, 5, 2.6, 4, 0x3c3834); R(-2, 5, -1, 0, 0x2c2018); R(0, 3.25, 0, 2.6, 0x24407c); R(-2, 0, 0, 2.6, 0x182c58); R(3.25, 5, 0, 2.6, 0x1c3468);
  R(-2, 5, 1.19, 1.35, 0x3c3c40); for (let i = -4; i < 11; i++) { const x = i * 0.6 + 0.1; p.ellipse(X(x), Y(1.22), 5, 1.2, 0x9c988c).poly([[X(x + 0.1), Y(1.25)], [X(x + 0.3), Y(1.33)], [X(x + 0.34), Y(1.29)]], 0xa8a498).rect(X(x + 0.45), Y(1.32), 2.4, 2.6, 0xb0a888); }
  R(-0.75, -0.02, 0, 2.05, 0x4c4a48); // the closet door, edge on
  R(0.19, 1.21, 0, 2.13, 0x847c70); R(0.27, 1.13, 0, 2.05, 0x74706a); p.frame(X(0.38), Y(1.92), 0.64 * k, 1.05 * k, 0x5c5852).frame(X(0.38), Y(0.74), 0.64 * k, 0.56 * k, 0x5c5852); R(0.33, 0.41, 1.0, 1.04, 0xa88848);
  p.ellipse(X(1.35), Y(1.46), 1.5, 1.5, 0xc4c0b4); R(2.17, 3.23, 0, 0.73, 0x1c1614); R(2.17, 3.23, 0.7, 0.74, 0x302824); R(2.6, 3.1, 0.83, 1.15, 0x0c0e14); R(2.26, 2.55, 0.73, 0.77, 0xc0bcb4); R(2.32, 2.5, 0.77, 0.9, 0x14141a);
  p.limb(X(2.42), Y(1.44), 1.3, X(2.38), Y(1.7), 0.9, 0xc8c8c0).ellipse(X(2.35), Y(1.71), 1.8, 1.3, 0xe0dcd0).path([[X(2.38), Y(1.68)], [X(2.33), Y(1.4)], [X(2.4), Y(1.2)], [X(2.47), Y(1.3)], [X(2.41), Y(1.12)]], 0x8c94a0, 0.7);
  p.limb(X(1.86), Y(0.62), 5.4, X(1.86), Y(1.06), 4.6, 0x0c0c10); R(1.6, 2.12, 0.42, 0.52, 0x101014); R(1.84, 1.88, 0.08, 0.42, 0x24242a);
  for (const y of [0.72, 0.61, 0.5]) R(1.84, 3.24, y - 0.012, y + 0.012, 0x585c64); R(1.84, 1.875, 0, 0.72, 0x585c64); R(1.86, 3.2, 0.2, 0.52, 0x16141c);
  p.each((c, x, y) => add(c, n(x / W, y / W) * 7)); p.blur(0.35); return p.out({ colors: 32, dither: 0.5 });
}
