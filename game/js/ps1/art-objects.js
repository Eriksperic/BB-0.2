// One-off pictures mapped 0..1 on a single quad: a door, frosted glass, a dial, book spines.
import { Px, rng, noise, ramp, rgb, scale, smooth } from './paint.js';
import { add } from './art-surfaces.js';

// ---------------------------------------------------------------- doors (one whole door per image)

/** Raised panel, light from the upper left. */
function panel(p, x, y, w, h, D, L) {
  p.rect(x, y, w, 1, D, 0.7).rect(x, y, 1, h, D, 0.6).rect(x, y + h - 1, w, 1, L, 0.8).rect(x + w - 1, y, 1, h, L, 0.6);
  p.rect(x + 1, y + 1, w - 2, 1, D, 0.35).rect(x + 1, y + 1, 1, h - 2, D, 0.3);
  p.rect(x + 3, y + 3, w - 6, 1, L, 0.7).rect(x + 3, y + 3, 1, h - 6, L, 0.5).rect(x + 3, y + h - 4, w - 6, 1, D, 0.45).rect(x + w - 4, y + 3, 1, h - 6, D, 0.4);
}
export function door_white() {
  const r = rng('door'), p = new Px(64, 128, 0xd6ccb7), n = noise(r, 3, 6), brush = noise(r, 40, 6);
  p.each((c, x, y) => add(c, n(x / 64, y / 128) * 3 + brush(x / 64, y / 128) * 3 + (r() - 0.5) * 2.5));
  const D = 0x94876f, L = 0xf4ecda;
  for (const [y, h] of [[8, 20], [35, 44], [86, 34]]) for (const x of [9, 35]) panel(p, x, y, 20, h, D, L);
  p.rect(0, 0, 64, 1, L, 0.6).rect(0, 127, 64, 1, 0x7a6d58, 0.8).rect(0, 0, 1, 128, L, 0.5).rect(63, 0, 1, 128, D, 0.7);
  for (const x of [5, 58]) p.glow(x, 66, 7, 13, 0xa08a62, 0.32, 1); // years of hands (either side, so it can be hung both ways)
  p.rect(0, 118, 64, 9, 0x9c8e76, 0.14); for (let i = 0; i < 8; i++) p.rect(r.int(2, 56), r.int(116, 126), r.int(2, 6), 1, 0x8d7f69, 0.45);
  return p.out({ colors: 16, dither: 0.6 });
}

// ---------------------------------------------------------------- glass

export function window_frosted() {
  // fluted glass: the outdoors smeared into vertical ribs
  const r = rng('frost'), p = new Px(64, 64, 0), blob = noise(r, 3, 4), rib = 6.4;
  p.each((c, x, y) => {
    const f = (x % rib) / rib, u = (Math.floor(x / rib) + (1 - f) * 1.6) * rib / 64; // each rib shows the scene flipped and widened
    const v = y / 64 + blob(u, y / 64) * 0.16, k = ramp([0xdfe6dc, 0xe9ead6, 0xc3cfb4, 0x9db399], v), s = 0.88 + Math.sin(f * Math.PI) * 0.17;
    c[0] = k[0] * s; c[1] = k[1] * s; c[2] = k[2] * s + 4; add(c, (r() - 0.5) * 7);
    if (f < 0.14) add(c, -16); else if (f > 0.3 && f < 0.45) add(c, 12);
  });
  return p.out({ colors: 16, dither: 0.8 });
}

// ---------------------------------------------------------------- dials and spines

export function clock_face() {
  // No hands painted: they are geometry.
  const r = rng('clock'), p = new Px(64, 64, 0x5a3b28), n = noise(r, 4);
  p.ellipse(32, 32, 31, 31, 0x7d5638).ellipse(32, 32, 29, 29, 0x3c271b).ellipse(32, 32, 28, 28, 0xe6dbbf);
  p.each((c, x, y) => { const q = Math.hypot(x - 31.5, y - 31.5); if (q < 28) add(c, n(x / 64, y / 64) * 5 - smooth(20, 28, q) * 16 - (x + y - 64) * 0.12, 1, 1, 0.9); });
  for (let k = 0; k < 60; k++) { const a = (k / 60) * Math.PI * 2, R = 26, big = k % 5 === 0; p.px(31.5 + Math.sin(a) * R, 31.5 - Math.cos(a) * R, big ? 0x3a2c22 : 0x9c8d74); if (big) p.px(31.5 + Math.sin(a) * (R - 1), 31.5 - Math.cos(a) * (R - 1), 0x3a2c22); }
  for (let k = 1; k <= 12; k++) { const a = (k / 12) * Math.PI * 2, s = String(k), w = s.length * 4 - 1; p.text(Math.round(32 + Math.sin(a) * 20.5 - w / 2), Math.round(32 - Math.cos(a) * 20.5 - 2.5), s, 0x3a2c22); }
  p.rect(26, 40, 12, 1, 0xa89878, 0.7).rect(28, 42, 8, 1, 0xa89878, 0.5); p.rect(31, 31, 2, 2, 0x3a2c22); // maker's name, worn off
  return p.out({ colors: 16, dither: 0.4 });
}

// ---------------------------------------------------------------- fur

export function cave_rock() { // old stone, cracked, and wet in the hollows. Undyed: what is made of it tints it
  const r = rng('cave'), p = new Px(64, 64, 0x9c968c, { wrap: true }), n = noise(r, 4), m = noise(r, 11);
  p.each((c, x, y) => { const v = n(x / 64, y / 64), w = m(x / 64, y / 64); add(c, v * 30 + w * 16 + (r() - 0.5) * 10); if (v + w * 0.5 < -0.45) { c[0] -= 26; c[1] -= 22; c[2] -= 14; } });
  for (let i = 0; i < 9; i++) { let x = r() * 64, y = r() * 64, a = r() * 6.3; for (let k = 0; k < 7; k++) { const u = x + Math.cos(a) * 5, v = y + Math.sin(a) * 5; p.line(x, y, u, v, 0x3c3834, 0.6); p.line(x, y + 1, u, v + 1, 0xc8c0b0, 0.25); x = u; y = v; a += (r() - 0.5) * 1.7; } }
  return p.out({ colors: 16, dither: 0.5 });
}
/** The water of the sea at the bottom: one clean colour, and thin white lines that close on themselves. */
export function toon_sea() {
  const r = rng('sea'), N = 128, p = new Px(N, N, 0x2088b4, { wrap: true }), dots = Array.from({ length: 13 }, () => [r() * N, r() * N]);
  const gap = (x, y) => { const d = dots.map(([a, b]) => { const u = Math.abs(x - a), v = Math.abs(y - b); return Math.hypot(Math.min(u, N - u), Math.min(v, N - v)); }).sort((a, b) => a - b); return d[1] - d[0]; };
  p.each((c, x, y) => { const g = gap(x + 4 * Math.sin((y / N) * 12.566), y + 4 * Math.sin((x / N) * 12.566)), k = g < 1.5 ? 1 : g < 2.6 ? 0.45 : g > 13 ? -0.1 : 0; for (let i = 0; i < 3; i++) c[i] += k > 0 ? ([236, 252, 250][i] - c[i]) * k : c[i] * k; });
  return p.out({ colors: 32, dither: 0 });
}
export function toon_fall() { // falling water: long white strokes
  const r = rng('fall'), p = new Px(64, 128, 0x58bcd8, { wrap: true }); for (let i = 0; i < 26; i++) { const x = r() * 64, y = r() * 128, h = 24 + r() * 60, w = 1 + r() * 2.4; for (let k = -1; k < 1; k++) p.ellipse(x, y + k * 128 + h / 2, w, h / 2, i % 3 ? 0xf4fffc : 0x98e0ec, 1); }
  p.each((c, x) => add(c, 10 * Math.sin((x / 64) * 12.566)));
  return p.out({ colors: 16, dither: 0 });
}
export function wolf_fur() { // coarse hair hanging down, undyed: the props tint it
  const r = rng('wolf'), p = new Px(32, 32, 0xb4b0a8, { wrap: true }), n = noise(r, 4, 3);
  for (let i = 0; i < 150; i++) { const x = r() * 32, y = r() * 32, h = 4 + r() * 8, c = r.pick([0x8c8880, 0x9c988e, 0xccc8c0, 0xdcd8d0, 0x787470]); p.line(x, y, x + (r() - 0.5) * 2.4, y + h, c, 0.55); }
  p.each((c, x, y) => add(c, n(x / 32, y / 32) * 12));
  return p.out({ colors: 12, dither: 0.4 });
}

// ---------------------------------------------------------------- things to carry, as you hold them up

export function item_whistle() { // steel, somebody's teeth have been at the thin end
  const r = rng('whistle'), p = new Px(64, 48, 0x1c1a2c, { ss: 3 }), n = noise(r, 5);
  p.each((c, x, y) => add(c, n(x / 192, y / 144) * 9)); p.glow(33, 27, 30, 17, 0x4a4058, 0.7, 0.8);
  p.limb(14, 36, 5.6, 53, 20, 4, 0x0c0b14, 0.55); // shadow
  p.limb(14, 32, 5.4, 34, 23.4, 5.4, 0x8c94a0).limb(34, 23.4, 3.8, 49, 17, 3.8, 0x7c838f);
  p.limb(14, 30.4, 3.3, 34, 21.8, 3.3, 0xb4bcc4).limb(35, 22, 2.2, 49, 15.9, 2.2, 0xa4acb6);
  p.line(13, 28.6, 33, 20, 0xf0f4f4, 0.9).line(36, 20.6, 48, 15.4, 0xe0e6e8, 0.8);
  p.poly([[23, 25.4], [27, 23.7], [28.6, 27.6], [24.6, 29.3]], 0x0c0c12); p.line(23.4, 25.2, 27, 23.6, 0xdce2e4, 0.7); // the slot
  p.line(33.6, 18.4, 36.6, 26.6, 0x4c525e, 0.9); // where the two tubes meet
  for (const [x, y] of [[41, 18.6], [43.4, 21], [45.2, 17], [47, 19.6]]) p.ellipse(x, y, 0.9, 0.6, 0x3c414c, 0.9, 0.6); // tooth marks
  p.ellipse(55, 14.4, 4.6, 4.6, 0x8c94a0).ellipse(55, 14.4, 3.1, 3.1, 0x2a2638); p.ellipse(53.6, 12, 1.6, 0.6, 0xe0e6e8, 0.7, -0.6);
  return p.out({ colors: 24, dither: 0.4 });
}
