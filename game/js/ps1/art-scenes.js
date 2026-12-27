// The snapshots in the frames, with nobody in them.
// Drawn at 3x and shrunk, the way the real ones were scanned and crushed down to a texture page.
import { Px, rng, noise, mix, ramp, rgb, scale, smooth, clamp } from './paint.js';

const S = 3;

/**
 * This house, seen from the street. Drawn into a 100 x 58 box at (x, y), scaled by s. `pal` = { wall, shade, roof, roofD, trim, door, glass, curtain, dark }.
 */
export function house(p, x, y, s, pal, { lit = false, lamp = false, garage = true } = {}) {
  const T = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]), R = (a, b, w, h, c, k = 1) => p.poly(T([[a, b], [a + w, b], [a + w, b + h], [a, b + h]]), c, k);
  // chimney
  R(46, 0, 6, 14, pal.brick); R(45, 0, 8, 1.5, pal.shade);
  if (garage) {
    R(62, 33, 38, 25, pal.wall); p.poly(T([[59, 34], [66, 21], [97, 21], [104, 34]]), pal.roof); R(60, 33, 43, 1.6, pal.trim);
    R(68, 40, 26, 18, pal.trim); for (let i = 0; i < 4; i++) { R(68, 40 + i * 4.5, 26, 0.6, pal.shade); for (let k = 0; k < 4; k++) R(69.5 + k * 6.3, 41.4 + i * 4.5, 4.6, 2, pal.garage ?? pal.wall, 0.6); }
  }
  // main body, siding, roof
  R(0, 26, 64, 32, pal.wall); for (let i = 0; i < 9; i++) R(0, 28.5 + i * 3.3, 64, 0.5, pal.shade, 0.45);
  p.poly(T([[-4, 27], [10, 6], [54, 6], [68, 27]]), pal.roof);
  for (let i = 1; i < 6; i++) p.poly(T([[-4 + i * 2.4, 27 - i * 3.6], [68 - i * 2.4, 27 - i * 3.6], [68 - i * 2.4, 27.5 - i * 3.6], [-4 + i * 2.4, 27.5 - i * 3.6]]), pal.roofD, 0.5);
  R(-4, 26, 72, 1.8, pal.trim); R(0, 27.8, 64, 2.2, pal.shade, 0.6);
  // the upstairs window, in its own little gable
  p.poly(T([[22, 12], [32, 3], [42, 12]]), pal.roofD); R(24, 11, 16, 13, pal.wall); p.poly(T([[24, 11.5], [32, 4.5], [40, 11.5]]), pal.wall);
  const win = (a, b, w, h, on) => {
    R(a - 1, b - 1, w + 2, h + 2, pal.trim); R(a, b, w, h, on ? pal.lamp : pal.glass);
    if (!on) p.poly(T([[a, b + h], [a, b + h * 0.4], [a + w * 0.7, b], [a + w, b], [a + w, b + h * 0.2]]), pal.sheen, 0.45);
    R(a, b, w * 0.2, h, on ? pal.lampD : pal.curtain, 0.8); R(a + w * 0.8, b, w * 0.2, h, on ? pal.lampD : pal.curtain, 0.8);
    R(a + w / 2 - 0.4, b, 0.8, h, pal.trim); R(a, b + h / 2 - 0.4, w, 0.8, pal.trim);
  };
  win(28, 13, 8, 8.5, lit); win(6, 35, 17, 11, lamp); win(45, 35, 12, 10, false);
  // front door, step, porch lamp
  R(29.5, 35.5, 10, 22.5, pal.trim); R(30.5, 36.5, 8, 21.5, pal.door); R(32, 38.5, 5, 4, pal.glass); R(37, 47.5, 0.9, 1.2, pal.lamp); R(28, 56.5, 13, 2.5, pal.shade);
  R(42, 40, 1.6, 2.4, pal.dark);
}

function tree(p, r, x, y, w, h, cols, n = 26) {
  p.limb(x, y, w * 0.05, x, y - h * 0.6, w * 0.03, cols[0]);
  for (let i = 0; i < n; i++) { const a = r() * 6.28, q = Math.sqrt(r()), cx = x + Math.cos(a) * q * w * 0.4, cy = y - h * 0.66 + Math.sin(a) * q * h * 0.28; p.ellipse(cx, cy, w * r.range(0.1, 0.2), h * r.range(0.06, 0.12), cols[1 + Math.min(cols.length - 2, Math.floor(clamp((y - h * 0.4 - cy) / (h * 0.55)) * (cols.length - 1)))], 0.85); }
}

// ---------------------------------------------------------------- snapshots

const PW = 128, PH = 96, EDGE = 5; // print size, white border
const snapshot = (fill) => new Px(PW, PH, fill, { ss: S });

/** Print the negative: faded blacks, colour drift, vignette, grain, scratches, border. */
function develop(p, r, { warm = [1.05, 0.98, 0.86], fade = 0.16, leak = null, colors = 40 } = {}) {
  p.blur(0.34);
  p = p.down();
  const g = noise(r, 40, 30), slow = noise(r, 3), grain = r;
  p.each((c, x, y) => {
    const u = (x - PW / 2) / (PW / 2), v = (y - PH / 2) / (PH / 2), vig = 1 - smooth(0.55, 1.9, u * u + v * v) * 0.42, k = g(x / PW, y / PH) * 5 + (grain() - 0.5) * 7 + slow(x / PW, y / PH) * 5;
    const lum = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11, lift = [0x7a, 0x55, 0x52];
    for (let i = 0; i < 3; i++) { let q = (c[i] + (lum - c[i]) * 0.2) * vig * warm[i] + k; q = q + (lift[i] - q) * fade * (1 - clamp(q / 255)) * 1.6 + fade * 26; c[i] = q; }
  });
  if (leak) p.glow(...leak);
  // white border, thumbed corners
  p.rect(0, 0, PW, EDGE - 1, 0xe9dfcb).rect(0, PH - EDGE + 1, PW, EDGE - 1, 0xe9dfcb).rect(0, 0, EDGE - 1, PH, 0xe9dfcb).rect(PW - EDGE + 1, 0, EDGE - 1, PH, 0xe9dfcb);
  p.frame(EDGE - 1, EDGE - 1, PW - 2 * EDGE + 2, PH - 2 * EDGE + 2, 0xb8a68e, 0.5); p.frame(0, 0, PW, PH, 0xc0ae92, 0.7);
  const L = r() < 0.5, T = r() < 0.5, k = r.int(7, 14), X = (v) => (L ? v : PW - 1 - v), Y = (v) => (T ? v : PH - 1 - v);
  p.glow(X(3), Y(2), r.range(9, 15), r.range(8, 12), 0xb39468, 0.4, 1); p.glow(PW - 1 - X(3), PH - 1 - Y(r.range(5, 60)), 7, 12, 0xb39468, 0.3, 1);
  p.line(X(k), Y(0), X(0), Y(k - 2), 0xfaf3e4, 0.75).line(X(k + 1), Y(0), X(0), Y(k - 1), 0x9c8568, 0.5); // a corner that was bent once
  return p.out({ colors, dither: 0.42 });
}

// Printed without the people. A little more faded than the rest.
const BLANK = { warm: [1.0, 0.99, 0.92], fade: 0.24 };

/** A birthday, indoors, on the flash. Seven candles. One plate has nobody behind it. */
function birthday() {
  const r = rng('photo0'), p = snapshot(0xcdbb90);
  for (let x = 0; x < PW; x += 6) p.rect(x, 0, 1, 62, 0xb8a87e, 0.7); // the kitchen paper
  for (let x = 6; x < PW; x += 18) for (let y = 3; y < 60; y += 5) p.ellipse(x + Math.sin(y * 0.4) * 1.6 + (y % 2 ? 1.6 : -1.6), y, 1.3, 0.9, 0x8f9a6c, 0.8);
  p.rect(84, 6, 30, 32, 0xe8dcc0).rect(86, 8, 26, 28, 0x46506e).rect(86, 8, 26, 28, (x, y) => (y < 14 + Math.sin(x) ? rgb(0xc7a56a) : null)).rect(98.4, 8, 1, 28, 0xe8dcc0); // window, already dark
  p.glow(103, 20, 5, 6, 0xffffff, 0.75, 1.4); // the flash, caught in it
  for (const [x, y, c] of [[14, 15, 0xc25a4c], [23, 10, 0xd9b04c], [31, 17, 0x6d8fa8]]) { for (let t = 0; t < 20; t++) p.rect(x + (20 - x) * (t / 20) * 0.8, y + 7 + t * 1.8, 0.4, 1.8, 0xe8e0d0, 0.8); p.ellipse(x, y, 5.6, 7, c); p.ellipse(x + 1.4, y + 1.5, 3.8, 5, scale(c, 0.8), 0.6); p.ellipse(x - 2, y - 3, 1.2, 1.7, 0xfff4e0, 0.85); }
  for (const [x, y] of [[89, 25]]) p.glow(x + 5, y + 14, 15, 22, 0x4a3a2c, 0.5, 0.7); // hard shadows on the wall
  for (const x of [25, 52]) { p.rect(x, 34, 2.4, 30, 0x7d5836).rect(x + 19, 34, 2.4, 30, 0x7d5836).rect(x, 34, 21, 4, 0x8f6840).rect(x, 43, 21, 3, 0x8f6840); for (let k = 0; k < 4; k++) p.rect(x + 4.5 + k * 4, 38, 1.4, 24, 0x7d5836); }
  // the empty chair
  p.rect(82, 34, 2.4, 30, 0x7d5836).rect(101, 34, 2.4, 30, 0x7d5836).rect(82, 34, 21, 4, 0x8f6840).rect(82, 43, 21, 3, 0x8f6840); for (let k = 0; k < 4; k++) p.rect(86.5 + k * 4, 38, 1.4, 24, 0x7d5836);
  // table
  p.poly([[8, 62], [116, 60], [140, 98], [-14, 98]], 0xe5dcc8); p.poly([[8, 62], [116, 60], [118, 62.6], [6, 64.6]], 0xfff8e6, 0.7);
  for (let k = -6; k < 15; k++) p.poly([[14 + k * 8, 62], [17 + k * 8, 62], [8 + (k * 13), 98], [3 + (k * 13), 98]], 0xc97a70, 0.4);
  for (const [y, h] of [[66, 1.6], [73, 2.2], [82, 3]]) p.rect(0, y, PW, h, 0xc97a70, 0.4);
  const plate = (x, y, k) => { p.ellipse(x + 0.8, y + 0.9, 8.4 * k, 3 * k, 0x5a4a3c, 0.35); p.ellipse(x, y, 8.4 * k, 2.9 * k, 0xf4efe2); p.ellipse(x, y, 5.6 * k, 1.8 * k, 0xddd6c6); };
  plate(30, 70, 0.95); plate(94, 69, 0.95); plate(18, 84, 1.25); plate(104, 84, 1.25);
  p.poly([[26, 69.5], [32, 67], [34, 70], [28, 71]], 0x8a5638); // one slice gone already
  for (const [x, y, c] of [[43, 65, 0xc25a4c], [85, 64, 0xd9b04c], [116, 74, 0x6d8fa8]]) { p.poly([[x - 2.6, y - 3], [x + 2.6, y - 3], [x + 2, y + 4], [x - 2, y + 4]], c); p.ellipse(x, y - 3, 2.6, 0.9, scale(c, 1.25)); }
  // cake
  p.ellipse(63, 80.5, 19, 5.6, 0x6a5444, 0.4); p.ellipse(62, 79, 18, 5.2, 0xf1eadb); p.rect(48, 68, 28, 9.5, 0xd8a88e).rect(67, 68, 9, 9.5, 0xb9846e, 0.5); p.ellipse(62, 77.5, 14, 4, 0xd8a88e); p.rect(48, 72, 28, 1.4, 0xb8655c); p.ellipse(62, 68, 14, 4, 0xfbf3e4);
  for (let k = 0; k <= 14; k++) p.ellipse(48 + k * 2, 68 + Math.sqrt(Math.max(0, 1 - ((k - 7) / 7) ** 2)) * 4, 1.3, 1.2, 0xd68f84);
  for (const [x, y, c] of [[52, 67, 0x9fc0c8], [55.4, 65.2, 0xd68f84], [59, 68.8, 0xd6b45c], [62, 64.8, 0x9fc0c8], [65, 68.8, 0xd68f84], [68.6, 65.2, 0xd6b45c], [72, 67, 0x9fc0c8]]) { p.rect(x - 0.5, y - 6, 1, 6, c); p.glow(x, y - 8, 3, 4, 0xffc860, 0.55, 1.3); p.ellipse(x, y - 7.6, 0.8, 1.7, 0xfff6cc); }
  p.glow(62, 58, 60, 42, 0xfff2d0, 0.16, 1);
  return develop(p, r, BLANK);
}
export const photo_blank_0 = () => birthday();

/** Out front. */
function frontYard(r) {
  const p = snapshot(0xbfc9cc), n = noise(r, 6, 4);
  p.each((c, x, y) => { const k = ramp([0xa9bcc6, 0xccd2cc, 0xe9dcc0], y / 46 + n(x / PW, y / PH) * 0.1); [c[0], c[1], c[2]] = k; });
  tree(p, r, 6, 60, 40, 56, [0x6a5a44, 0x66744c, 0x7f8a58, 0x9aa068, 0xb3b27c], 34); tree(p, r, 124, 58, 30, 40, [0x6a5a44, 0x66744c, 0x7f8a58, 0x9aa068], 24);
  p.rect(0, 57, PW, 39, (x, y) => mix(0xa9ac6e, 0x7d8a50, clamp((y - 57) / 34)));
  house(p, 15, 4, 0.96, { wall: 0xdcc8a4, shade: 0xa88f74, roof: 0x7c5f56, roofD: 0x6a504a, trim: 0xf2e8d2, door: 0x84443e, glass: 0x5f6d76, sheen: 0xdbe2da, curtain: 0xd8c294, brick: 0xa46c56, lamp: 0xffe6a0, lampD: 0xeabf74, dark: 0x4c4038 });
  p.poly([[44, 60], [51, 60], [58, 96], [28, 96]], 0xcabda4); p.poly([[80, 60], [106, 60], [132, 78], [100, 78]], 0xc2b6a0);
  for (const [x, w] of [[16, 6], [24, 5], [31, 5], [60, 5], [68, 5], [75, 4]]) { p.ellipse(x, 58, w, 4.4, 0x5f6c44); p.ellipse(x - 1, 56.6, w * 0.7, 2.6, 0x7f8a56); }
  for (let i = 0; i < 260; i++) { const y = 60 + r() ** 1.4 * 36; p.rect(r() * PW, y, 0.5 + (y - 58) * 0.03, 1 + (y - 58) * 0.05, r() < 0.5 ? 0x8f9a5a : 0x6b7844, 0.45); }
  const box = (x, y, w, h) => { p.poly([[x, y - h], [x + w, y - h], [x + w, y], [x, y]], 0xb48a5a); p.poly([[x + w, y - h], [x + w + 3, y - h - 2.4], [x + w + 3, y - 2.4], [x + w, y]], 0x8a6640); p.poly([[x, y - h], [x + 3, y - h - 2.4], [x + w + 3, y - h - 2.4], [x + w, y - h]], 0xcfa878); p.rect(x + w / 2 - 0.8, y - h, 1.6, h * 0.4, 0xdcc49c); };
  box(88, 72, 9, 7); box(98.5, 74, 7.5, 6); box(89.5, 63.6, 7, 5); // still to be carried in
  return p;
}
export function photo_blank() {
  const r = rng('photo1'), p = frontYard(r);
  return develop(p, r, { ...BLANK, leak: [128, 40, 30, 60, 0xf0a060, 0.45, 1] });
}

export const photo_blank_1 = photo_blank;

/** The couch, evening. Somebody asleep on it, small enough to leave half of it over, or just curled up. */
function asleep() {
  const r = rng('photo2'), p = snapshot(0xc09c84);
  for (let x = 0; x < PW; x += 14) p.rect(x, 0, 7, 60, 0xa67f70).rect(x + 7, 0, 0.7, 60, 0x8e6c58);
  p.rect(88, 8, 26, 20, 0x6a4a30).rect(90, 10, 22, 16, 0xb9b08c).rect(90, 19, 22, 7, 0x7d8a5c).poly([[92, 20], [98, 14], [104, 20]], 0x8f7a72); // a picture of somewhere
  p.rect(0, 74, PW, 22, 0xa08a6c); for (let i = 0; i < 300; i++) p.rect(r() * PW, 74 + r() * 22, 1.2, 0.8, r() < 0.5 ? 0xb29c7c : 0x8c7658, 0.4);
  const plaid = (x, y) => { const f = (t) => { t = ((t % 13) + 13) % 13; return t < 4 ? 0x7c6450 : t < 5 ? 0xd4b88c : t < 8.6 ? 0x8a8a64 : t < 9.4 ? 0xb0644a : 0xae946e; }; return mix(f(x), f(y), 0.5); };
  p.glow(66, 44, 52, 34, 0x3a2a22, 0.4, 0.6);
  p.poly([[14, 34], [20, 29], [110, 29], [116, 34], [116, 60], [14, 60]], plaid); p.rect(64.5, 30, 1, 28, 0x3e2e24, 0.6); // back
  p.poly([[18, 56], [112, 56], [116, 70], [14, 70]], plaid); p.rect(16, 56, 98, 1.5, 0xe6cfa2, 0.3); p.rect(14, 69, 102, 11, plaid).rect(14, 69, 102, 11, 0x4a382c, 0.45).rect(14, 69, 102, 1.4, 0x3e2e24, 0.6); p.rect(64.5, 57, 1, 13, 0x3e2e24, 0.6);
  for (const x of [4, 108]) { p.poly([[x, 46], [x + 4, 42], [x + 14, 42], [x + 17, 46], [x + 17, 80], [x, 80]], plaid); p.rect(x + 13, 46, 4, 34, 0x2e221c, 0.3); }
  p.rect(8, 80, 5, 4, 0x3e2a1c).rect(114, 80, 5, 4, 0x3e2a1c); p.rect(4, 82, 120, 3, 0x3c2e22, 0.35);
  p.rect(18, 51, 94, 5, 0x3e2e24, 0.22).rect(18, 54, 94, 2, 0x3e2e24, 0.3).rect(17, 56, 96, 4, 0xf0dcb4, 0.16);
  // cushion at the end, a head's worth of dent in it
  p.glow(32, 57, 15, 5, 0x3a2a20, 0.45, 0.8); p.poly([[20, 46], [25, 42], [42, 45], [45, 55], [39, 60], [21, 59]], 0x8fa3b0); p.poly([[20, 46], [25, 42], [42, 45], [38, 48], [24, 48]], 0xb2c2c8, 0.7);
  const wool = (x, y) => mix(((x + y * 0.3) % 9) < 1.4 ? 0xe0d2ae : ((x + y * 0.3) % 9) < 5 ? 0x6f7f9c : 0x7f8fa6, y > 57 ? 0x3e465c : 0xc4ccd0, y > 57 ? 0.25 : clamp((52 - y) / 22));
  p.poly([[80, 40], [92, 38.6], [96, 56], [94, 66], [82, 66]], wool); p.poly([[88, 39], [92, 38.6], [96, 56], [94, 66], [89, 66]], 0x3e465c, 0.25); // folded over the back
  for (const [x, y] of [[62, 86], [69, 86.6]]) { p.ellipse(x + 1, y + 1.4, 4, 1.4, 0x2e2018, 0.5); p.ellipse(x, y, 3.4, 1.7, 0x5c4234); p.ellipse(x - 0.8, y - 0.6, 1.7, 0.8, 0x2c1f18); } // shoes, put side by side
  p.glow(120, 26, 60, 60, 0xffdca0, 0.5, 1); p.glow(0, 56, 52, 60, 0x90a8d0, 0.42, 1); // lamp one side, television the other
  return develop(p, r, BLANK);
}
export const photo_blank_2 = () => asleep();

/** The garden. Beans, sunflowers, a blue bucket. A sheet on the line, and somebody behind it. */
function garden() {
  const r = rng('photo3'), p = snapshot(0xc8d0cc), n = noise(r, 5, 4);
  p.each((c, x, y) => { [c[0], c[1], c[2]] = ramp([0xb4c4c8, 0xd6d8c6, 0xefe0b8], y / 34 + n(x / PW, y / PH) * 0.1); });
  tree(p, r, 108, 48, 56, 64, [0x5e4c38, 0x5c6c42, 0x75824c, 0x93995c, 0xb0ae70], 46); tree(p, r, 2, 46, 34, 40, [0x5e4c38, 0x66744a, 0x828e58, 0xa2a66c], 24);
  for (let x = -1; x < PW; x += 5) p.poly([[x, 28], [x + 2.2, 26], [x + 4.4, 28], [x + 4.4, 52], [x, 52]], mix(0x9c8468, 0x84705a, r())); p.rect(0, 33, PW, 1.4, 0x6e5a48, 0.6).rect(0, 46, PW, 1.4, 0x6e5a48, 0.6);
  p.rect(0, 50, PW, 46, (x, y) => mix(0xa6ab68, 0x76864a, clamp((y - 50) / 40)));
  for (let i = 0; i < 320; i++) { const y = 51 + r() ** 1.4 * 45; p.rect(r() * PW, y, 0.5 + (y - 50) * 0.03, 1 + (y - 50) * 0.05, r() < 0.5 ? 0x929e58 : 0x64743e, 0.45); }
  // legs under the washing, then the washing
  p.glow(84, 71, 24, 3, 0x3c4426, 0.25, 0.8);
  p.rect(53, 14, 1.8, 54, 0x8a8078).rect(49, 15, 10, 1.4, 0x8a8078); for (let x = 54; x < PW; x += 0.34) p.rect(x, 17 + Math.sin(((x - 54) / 74) * 3.1) * 3, 0.4, 0.5, 0xe8e4d8);
  const sheetOn = (x0, x1, y1, c) => { p.poly([[x0, 18.6], [(x0 + x1) / 2, 20.4], [x1, 19.6], [x1 + 1, y1 - 1], [(x0 * 2 + x1) / 3, y1 + 1.5], [x0 - 1, y1]], c); for (let k = 1; k < 6; k++) p.poly([[x0 + ((x1 - x0) * k) / 6, 20], [x0 + ((x1 - x0) * k) / 6 + 1.4, 20], [x0 + ((x1 - x0) * k) / 6 + 2.4, y1], [x0 + ((x1 - x0) * k) / 6 - 0.5, y1]], k % 2 ? 0x9aa0a0 : 0xfffaea, 0.3); };
  sheetOn(63, 97, 60, 0xe4dfd0);
  // sunflowers along the fence, heads turned to the light; bean rows up their canes
  for (const [x, y, k] of [[6, 25, 1], [15, 19, 1.15], [23, 29, 0.85]]) {
    p.limb(x + 1, 74, 0.7, x, y, 0.6, 0x5c7040); for (const [o, s] of [[16, 1], [25, -1], [34, 1]]) p.ellipse(x + s * 3.4, y + o, 3.6, 1.7, o % 2 ? 0x748a4c : 0x65793f, 1, s * -0.5);
    for (let a = 0; a < 6.28; a += 0.45) p.limb(x + Math.cos(a) * 2 * k, y + Math.sin(a) * 2 * k, 1.1 * k, x + Math.cos(a) * 5 * k, y + Math.sin(a) * 4.8 * k, 0.5, a > 2.6 && a < 5.4 ? 0xf2cc58 : 0xdca63c); p.ellipse(x, y, 2.6 * k, 2.5 * k, 0x5e4028);
  }
  p.glow(113, 86, 18, 4, 0x34381e, 0.45, 0.8);
  for (const [x0, x1] of [[100, 111], [108, 113], [118, 113.6], [126, 115]]) { p.limb(x0, 86, 0.6, x1, 42, 0.5, 0xa58a60); for (let t = 0.02; t < 0.9; t += 0.045) { const x = x0 + (x1 - x0) * t, y = 86 - 44 * t; p.ellipse(x + r.range(-2.4, 2.4), y, r.range(1.2, 2.2), r.range(0.9, 1.5), r.pick([0x5f7a40, 0x6f8c4a, 0x86a058, 0x4f6636])); if (r() < 0.3) p.rect(x + r.range(-2, 2), y, 0.7, 3.4, 0x9ab05c); } }
  // flower bed and the one kneeling
  p.ellipse(24, 78, 34, 9, 0x6a5038); p.ellipse(22, 76.6, 32, 7.4, 0x7c6046);
  for (let i = 0; i < 46; i++) { const x = r.range(-6, 54), y = r.range(69, 83); p.rect(x, y - 3, 0.7, 4, 0x5e7040); p.ellipse(x, y - 3.4, r.range(1, 1.9), r.range(0.9, 1.6), r.pick([0xc8685c, 0xe0b45c, 0xe6d6cc, 0xb27a9c, 0x73844c])); }
  p.ellipse(55, 85.4, 7, 2.2, 0x34381e, 0.5); p.poly([[48.6, 74], [59.4, 74], [57.6, 85], [50.4, 85]], 0x4a7db4); p.poly([[55, 74], [59.4, 74], [57.6, 85], [54.4, 85]], 0x35608f, 0.8); p.ellipse(54, 74, 5.4, 1.6, 0x78a4cc); p.ellipse(54, 74.2, 4.4, 1.1, 0x2c4c70); p.path([[49, 73], [50, 69], [54, 67], [58, 69], [59, 73]], 0xc8ccc4, 0.8); // the bucket
  p.glow(20, 6, 74, 44, 0xfff0c0, 0.42, 1);
  return develop(p, r, { ...BLANK, leak: [0, 10, 40, 34, 0xffd890, 0.35, 1] });
}
export const photo_blank_3 = () => garden();

