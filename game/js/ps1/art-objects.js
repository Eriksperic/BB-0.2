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

export function book_spines() {
  const r = rng('books'), p = new Px(128, 48, 0x2a1d16);
  const cloth = [0x7c4038, 0x4e5e52, 0x3f4c68, 0x9a7c48, 0x6a4a5a, 0x8c8470, 0x5c4030, 0xa3654a, 0x71807c, 0xb5a27c, 0x39302c];
  let x = 1;
  while (x < 126) {
    if (r() < 0.05 && x < 110) { // a leaner
      const c = r.pick(cloth), h = 36; p.poly([[x + 6, 48 - h], [x + 11, 48 - h + 2], [x + 6, 48], [x, 48]], c); p.line(x + 7, 50 - h, x + 1, 47, scale(c, 1.25)); x += 12; continue;
    }
    if (r() < 0.12 && x < 112) { // tapes
      for (let k = 0; k < r.int(2, 3) && x < 122; k++, x += 5) { p.rect(x, 16, 4, 32, 0x231f1e).rect(x, 16, 4, 1, 0x4a4442).rect(x + 1, 20, 2, 22, 0xd8ceb6).rect(x + 1, 23, 1, r.int(6, 14), 0x5a6a94, 0.8); } continue;
    }
    const w = Math.min(r.int(3, 9), 127 - x), h = r.int(27, 43), y = 48 - h, c = scale(r.pick(cloth), r.range(0.88, 1.12)), band = r.pick([0xd9c28a, 0xe0d6c0, 0x2e241c]);
    p.rect(x, y, w, h, c).rect(x, y, 1, h, scale(c, 1.22)).rect(x + w - 1, y, 1, h, scale(c, 0.65)).rect(x, y, w, 1, scale(c, 1.35));
    if (w > 4) {
      const k = r.int(0, 3);
      if (k !== 1) p.rect(x, y + 4, w, 1, band, 0.85).rect(x, y + 6, w, 1, band, 0.6).rect(x, 42, w, 1, band, 0.8);
      if (k === 1) p.rect(x + 1, y + 6, w - 2, 9, band, 0.9);
      const m = x + (w >> 1); for (let j = y + 9; j < y + 9 + h * 0.42; j++) if (r() < 0.75) p.rect(m - (r() < 0.5 ? 1 : 0), j, r() < 0.5 ? 2 : 1, 1, k === 1 && j < y + 15 ? scale(c, 0.8) : band, 0.8); // titles, sideways
    } else p.rect(x + 1, y + 7, Math.max(1, w - 2), h * 0.4, band, 0.55);
    x += w + (r() < 0.12 ? 1 : 0);
  }
  p.rect(0, 0, 128, 48, (X, Y) => (Y < 14 ? rgb(0x120b08) : null), 0.3).rect(0, 47, 128, 1, 0x1a110c, 0.8);
  return p.out({ colors: 28, dither: 0.3 });
}

// ---------------------------------------------------------------- fur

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
