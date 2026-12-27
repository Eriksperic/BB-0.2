// Tiling surfaces: wallpaper, carpet, lino, wood, cloth, metal. Each painter returns { width, height, data }.
// Rule of thumb here: big surfaces stay within a narrow value range, or they boil when nearest-sampled at 240 lines.
import { Px, rng, noise, mix, ramp, rgb, smooth, clamp, lerp } from './paint.js';

const TAU = Math.PI * 2;
const add = (c, v, kr = 1, kg = 1, kb = 1) => { c[0] += v * kr; c[1] += v * kg; c[2] += v * kb; };

// ---------------------------------------------------------------- wallpaper

// ---------------------------------------------------------------- floors

export function ceiling() {
  // popcorn: raised crumbs, each with a lit side and a shadow
  const r = rng('ceiling'), p = new Px(64, 64, 0xd3c8b2, { wrap: true }), n = noise(r, 4);
  p.each((c, x, y) => add(c, n(x / 64, y / 64) * 3, 1, 1, 0.8));
  for (let i = 0; i < 430; i++) {
    const x = r.int(0, 63), y = r.int(0, 63), big = r() < 0.35;
    p.rect(x, y + 1, big ? 2 : 1, 1, 0xb9ad95, 0.75);
    p.rect(x, y, big ? 2 : 1, 1, 0xe3dac6, 0.8);
    if (big) p.rect(x + 1, y, 1, 1, 0xeee6d4, 0.8);
  }
  return p.out({ colors: 8, dither: 0.4 });
}

// ---------------------------------------------------------------- wood, paint

/** Flat-sawn veneer, grain along x. `rings` whole grain lines per repeat keeps it seamless. */
function wood(seed, stops, { rings = 7, wander = 1.3, pores = 70, size = 64, contrast = 1 } = {}) {
  const r = rng(seed), p = new Px(size, size, 0, { wrap: true });
  const bend = noise(r, 2, 1), wob = noise(r, 4, 7), fine = noise(r, 5, size), hue = noise(r, 2, 5), heart = r();
  p.each((c, x, y) => {
    const u = x / size, v = y / size, a = v * rings + bend(u, 0) * wander * 0.4 + wob(u, v) * 0.2 + Math.cos((u - heart) * TAU) * wander * 0.42 * Math.exp(-(((v - 0.5) / 0.26) ** 2)); // the arches of a flat-sawn board
    const f = a - Math.floor(a), late = f ** 2.2 * (f > 0.93 ? (1 - f) / 0.07 : 1); // slow darkening through the season, then a sharp edge
    const t = clamp(0.62 - late * 0.55 * contrast + fine(u, v) * 0.16 + hue(u, v) * 0.14);
    const k = ramp(stops, t); c[0] = k[0]; c[1] = k[1]; c[2] = k[2];
  });
  for (let i = 0; i < pores; i++) p.rect(r.int(0, size), r.int(0, size), r.int(2, 6), 1, stops[0], 0.35);
  return p;
}
const DARK = [0x33211a, 0x4a3024, 0x5e3f2e, 0x74513a], OAK = [0x8a5f35, 0xa97a48, 0xc09158, 0xd1a86e];
export const wood_dark = () => wood('dark', DARK, { rings: 8, wander: 0.8, contrast: 0.7 }).out({ colors: 12, dither: 0.6 });

export function baseboard() {
  // Works stretched over the board or as a one-metre tile (where only the bottom rows show).
  const r = rng('base'), p = new Px(64, 32, 0xd2c8b4, { wrap: true });
  const prof = [0x8e8472, 0xf0e8d6, 0xe6ddc9, 0xb7ab95, 0xe0d7c3, 0xd9cfba, 0xc2b7a1, 0xdcd3bf];
  prof.forEach((c, y) => p.rect(0, y, 64, 1, c));
  p.rect(0, 8, 64, 17, 0xd8cfbb).rect(0, 25, 64, 1, 0xc4baa5).rect(0, 26, 64, 1, 0xe8dfcc).rect(0, 27, 64, 3, 0xd4cab5).rect(0, 30, 64, 1, 0xbcb09a).rect(0, 31, 64, 1, 0x7d7161);
  const n = noise(r, 7, 3); p.each((c, x, y) => { if (y < 30) add(c, n(x / 64, y / 32) * 4 + (r() - 0.5) * 3); });
  for (let i = 0; i < 9; i++) p.rect(r.int(0, 60), r.int(18, 29), r.int(1, 5), 1, 0x9d917d, 0.5); // shoes, vacuum cleaner
  return p.out({ colors: 12, dither: 0.5 });
}

// ---------------------------------------------------------------- cloth

export function fabric_couch() {
  // woven plaid: brown, moss and a thin rust line. Everyone's basement had it.
  const r = rng('couch'), p = new Px(64, 64, 0x9c8163, { wrap: true });
  const band = (t) => { t = ((t % 32) + 32) % 32; return t < 9 ? 0x745844 : t < 11 ? 0xb79a73 : t < 20 ? 0x7f7a58 : t < 21 ? 0xa0583f : t < 24 ? 0xb39670 : t < 25 ? 0xa0583f : 0x9c8163; };
  p.each((c, x, y) => {
    const over = (x + y) % 4 < 2, a = rgb(band(x)), b = rgb(band(y + 4)), k = mix(a, b, over ? 0.72 : 0.28), s = over ? 1.03 : 0.95;
    c[0] = k[0] * s; c[1] = k[1] * s; c[2] = k[2] * s; add(c, (r() - 0.5) * 7);
  });
  return p.out({ colors: 20, dither: 0.35 });
}

export function fabric_blanket_b() {
  // heavy wool, oxblood and navy, a pale line, gone fuzzy
  const r = rng('wool'), p = new Px(64, 64, 0x7a4a45, { wrap: true }), fuzz = noise(r, 24), slow = noise(r, 3);
  const band = (t) => (t < 20 ? 0x7a4a45 : t < 22 ? 0xb8a482 : t < 32 ? 0x474c60 : t < 34 ? 0xb8a482 : t < 46 ? 0x7a4a45 : t < 52 ? 0x5e424a : 0x87564e);
  p.each((c, x, y) => {
    const k = mix(band(x), band(y), (x + y) % 2 ? 0.62 : 0.38), v = fuzz(x / 64, y / 64) * 7 + slow(x / 64, y / 64) * 5 + (r() - 0.5) * 8;
    c[0] = k[0] + v; c[1] = k[1] + v; c[2] = k[2] + v;
  });
  return p.out({ colors: 18, dither: 0.4 });
}

export function sheet() {
  const r = rng('sheet'), p = new Px(64, 64, 0xd7d2c6, { wrap: true }), a = noise(r, 3, 5), b = noise(r, 6, 4);
  for (let x = 0; x < 64; x += 8) p.rect(x, 0, 1, 64, 0xb6bfc6, 0.7).rect(x + 2, 0, 1, 64, 0xc4b6b2, 0.45); // washed-out stripe
  const fold = (u, v, k) => { const t = ((u + v * k + a(u, v) * 0.12) * 3 % 1 + 1) % 1; return (t < 0.08 ? t / 0.08 : 1 - (t - 0.08) / 0.92) ** 2; }; // sharp on one side, slack on the other
  p.each((c, x, y) => { const u = x / 64, v = y / 64; add(c, fold(u, v, 1) * 9 * clamp(0.5 + b(u, v)) - fold(v, u, -1) * 9 * clamp(0.5 - b(u, v)) + a(v, u) * 4, 1, 1, 0.94); });
  return p.out({ colors: 10, dither: 0.7 });
}

export function pillow() {
  // one pillowcase seen whole; still wraps
  const r = rng('pillow'), p = new Px(64, 64, 0xdcd6c8, { wrap: true }), n = noise(r, 4);
  for (let x = 2; x < 64; x += 6) p.rect(x, 0, 1, 64, 0xb9c0c6, 0.65);
  p.each((c, x, y) => { const u = (x - 31.5) / 32, v = (y - 31.5) / 32, e = Math.max(Math.abs(u), Math.abs(v)); add(c, 6 - smooth(0.55, 1, e) * 34 + n(x / 64, y / 64) * 6, 1, 1, 0.92); });
  p.glow(32, 35, 18, 13, 0xa59c90, 0.3, 1).glow(30, 31, 10, 6, 0xa59c90, 0.18, 1); // where a head was
  return p.out({ colors: 10, dither: 0.7 });
}

export function towel() { // undyed, because props tint it
  const r = rng('towel'), p = new Px(32, 32, 0xd4ccbc, { wrap: true });
  p.each((c, x, y) => add(c, ((x + (y % 2)) % 2 ? 5 : -5) + (r() - 0.5) * 9)); // loops
  for (const [y, h, c] of [[20, 1, 0xa89d8c], [21, 4, 0xe6dfd0], [25, 1, 0xa89d8c]]) p.rect(0, y, 32, h, c);
  for (let x = 0; x < 32; x += 4) p.rect(x, 22, 2, 1, 0xbcb09c).rect(x + 1, 23, 2, 1, 0xbcb09c);
  return p.out({ colors: 10, dither: 0.4 });
}

// ---------------------------------------------------------------- hard surfaces

function speckle(seed, w, base, { slow = 3, grain = 3, cells = 4, colors = 8 } = {}) {
  const r = rng(seed), p = new Px(w, w, base, { wrap: true }), n = noise(r, cells), m = noise(r, w / 2);
  p.each((c, x, y) => add(c, n(x / w, y / w) * slow + m(x / w, y / w) * grain + (r() - 0.5) * grain, 1, 0.99, 0.96));
  return { p, r, out: () => p.out({ colors, dither: 0.6 }) };
}
export const FRIDGE = 0xd4cbb2;
export function metal_fridge() { // almond enamel, orange-peel, a soft vertical sheen
  const { p, r } = speckle('fridge', 64, FRIDGE, { slow: 4, grain: 6 });
  p.each((c, x) => add(c, Math.cos(((x - 18) / 64) * TAU) * 5, 1, 1, 0.95));
  for (let i = 0; i < 7; i++) p.rect(r.int(0, 60), r.int(0, 63), r.int(1, 4), 1, 0xb9ad92, 0.5);
  return p.out({ colors: 9, dither: 0.6 });
}
export function plastic_white() { return speckle('pw', 32, 0xd8d1bd, { slow: 5, grain: 3 }).out(); } // on its way to yellow
export function porcelain() {
  const { p, out } = speckle('porc', 32, 0xdcdcd0, { slow: 5, grain: 1.5, colors: 9 });
  p.each((c, x) => add(c, Math.sin((x / 32) * TAU) * 4, 0.9, 1, 1.05));
  return out();
}

export function counter() {
  // laminate: tan, with the boomerang ghosts of an older pattern
  const { p, r } = speckle('counter', 64, 0xb9a68c, { slow: 4, grain: 5, cells: 5 });
  for (let i = 0; i < 260; i++) p.rect(r.int(0, 63), r.int(0, 63), r() < 0.3 ? 2 : 1, 1, r.pick([0x8c765e, 0xd6c8b0, 0xa08a70, 0x9a6e58]), 0.55);
  for (let i = 0; i < 9; i++) { const x = r.int(0, 63), y = r.int(0, 63), s = r() < 0.5 ? 1 : -1; for (let k = 0; k < 6; k++) p.rect(x + k, y + s * Math.round(((k - 2.5) ** 2) / 3), 1, 1, 0xcdbba0, 0.8); }
  return p.out({ colors: 14, dither: 0.5 });
}

function bands(seed, w, stops, jitter) {
  const r = rng(seed), p = new Px(w, w, 0, { wrap: true }), n = noise(r, 3, 6);
  p.each((c, x, y) => { const v = y / w, k = stops[Math.floor((((v + n(x / w, v) * jitter) % 1) + 1) % 1 * stops.length)]; [c[0], c[1], c[2]] = rgb(k); });
  return p;
}
export const brass = () => bands('brass', 32, [0xf3dfa0, 0xffeeb8, 0xdcbb6c, 0xb28c44, 0x7f5e2b, 0x5b411f, 0x6f5128, 0x96733a, 0xb9944e, 0xd3b265, 0xa9863f, 0xc4a052], 0.05).out({ colors: 12, dither: 0.4 });

export function glass() {
  const r = rng('glass'), p = new Px(64, 64, 0xb9cbc9, { wrap: true });
  p.each((c, x, y) => { const t = (((x + y) % 64) + 64) % 64; add(c, t > 8 && t < 18 ? 24 : t > 21 && t < 24 ? 18 : t > 40 && t < 43 ? 9 : 0); add(c, (r() - 0.5) * 3); });
  return p.out({ colors: 7, dither: 0.5 });
}

export function water() {
  // falling: bright threads that never quite join. Scrolled vertically.
  const r = rng('water'), p = new Px(32, 32, 0x9fb9c0, { wrap: true }), n = noise(r, 9, 2), m = noise(r, 16, 4);
  p.each((c, x, y) => { const v = n(x / 32, y / 32) + m(x / 32, y / 32) * 0.7; add(c, v * 34, 1, 1, 0.95); if (v > 0.85) { c[0] = 238; c[1] = 246; c[2] = 244; } });
  return p.out({ colors: 8, dither: 0.6 });
}
export { TAU, add, wood, OAK, DARK, lerp };
