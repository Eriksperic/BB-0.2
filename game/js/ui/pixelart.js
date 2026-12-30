// All drawn UI art, as plain pixel arrays (they also work under node, where the icons are made).

export const COLORS = { ink: [23, 21, 43], dusk: [61, 58, 99], lilac: [176, 168, 200], haze: [230, 205, 180], paper: [246, 236, 218], lamp: [255, 192, 106] };

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** Ordered dither threshold 0..1 for a pixel. */
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

export class Pixels {
  constructor(width, height) { this.width = width; this.height = height; this.data = new Uint8ClampedArray(width * height * 4); }
  set(x, y, [r, g, b], a = 255) { if (x < 0 || y < 0 || x >= this.width || y >= this.height) return; const i = (y * this.width + x) * 4; this.data[i] = r; this.data[i + 1] = g; this.data[i + 2] = b; this.data[i + 3] = a; }
  rect(x, y, w, h, c, a) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c, a); return this; }
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** 15-bit colour with ordered dithering, like the game picture. */
const crush = (c, x, y) => { const d = bayer(x, y) - 0.5; return c.map((v) => Math.round(Math.min(31, Math.max(0, Math.floor((v / 255) * 31 + 0.5 + d))) * (255 / 31))); };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---- the icon

/** Icon, 32 x 32 art pixels. `safe` keeps everything important inside the circle a launcher may cut out. */
export function paintIcon({ safe = false } = {}) {
  const px = new Pixels(32, 32), ground = 25;
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) px.set(x, y, crush(y < ground ? mix([52, 48, 84], [222, 176, 156], smooth(0, ground, y)) : mix([112, 88, 116], [48, 42, 72], (y - ground) / 6), x, y));
  const s = safe ? 1 : 0, wall = [112, 94, 122], dark = [58, 50, 82], roof = [66, 56, 90];
  const L = 6 + s, R = 25 - s, top = 14;
  px.rect(L + 1, top, R - L - 1, ground - top + 1, wall);
  for (let j = 0; j < 9 - s; j++) { const half = j * 1.35 + 0.6; for (let x = 0; x < 32; x++) if (Math.abs(x - 15.5) <= half) px.set(x, top - 8 + s + j, j < 2 || Math.abs(x - 15.5) > half - 2.2 ? roof : wall); }
  px.rect(20, 6 + s, 2, 5, roof);
  px.rect(9, 20, 4, ground - 19, dark);
  px.rect(17, 16, 7 - s, 7, dark); // window frame
  px.rect(18, 17, 5 - s, 5, COLORS.lamp).rect(18, 19, 5 - s, 3, [255, 218, 150]);
  px.rect(20, 17, 1, 5, [176, 112, 84]).rect(18, 19, 5 - s, 1, [176, 112, 84]);
  for (const [x, y] of [[16, 18], [24 - s, 18], [16, 20], [24 - s, 20], [19, 15], [21, 15], [19, 23], [21, 23], [18, 26], [20, 26], [22, 26], [19, 27], [21, 27]]) px.set(x, y, mix(y > ground ? dark : wall, COLORS.lamp, 0.4));
  return px;
}

// ---- small drawn things

const P = { '#': COLORS.paper, o: COLORS.ink, l: COLORS.lamp, d: COLORS.lilac };
const ART = {
  hand: ['......oo........', '.....o##o.......', '.....o##o.......', '.....o##o.......', '.....o##ooo.....', '.....o##o##ooo..', '.ooo.o##o##o##o.', '.o##oo########o.', '.o###o########o.', '..o###########o.', '...o##########o.', '...o#########o..', '....o########o..', '....o########o..', '....oddddddddo..', '....oooooooooo..'],
  book: ['................', '..oooooooooooo..', '.o###########do.', '.o#o########do..', '.o###########do.', '.o#o##dddd###do.', '.o###########do.', '.o#o##ddddd##do.', '.o###########do.', '.o#o##ddd####do.', '.o###########do.', '.o#o#########do.', '.o###########do.', '.oddddddddddddo.', '..oooooooooooo..', '................'],
  arrow: ['oo.....', 'olo....', 'ollo...', 'olllo..', 'ollllo.', 'olllo..', 'ollo...', 'olo....', 'oo.....'],
  phone: ['.oooooooooo.', 'o##########o', 'o####oo####o', 'o##########o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#ooollooo#o', 'o#ooollooo#o', 'o#ooollooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o#oooooooo#o', 'o##########o', 'o####dd####o', 'o##########o', '.oooooooooo.'],
};

const disc = (rim, wide, alpha) => {
  const n = 34, px = new Pixels(n, n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 16.5, y - 16.5), edge = d > 16.9 - wide; if (d < 16.9) px.set(x, y, edge ? rim : COLORS.ink, edge ? alpha : 160); }
  return px;
};

const drawn = {
  /** The dark see-through panel: a 24 x 24 tile for border-image, its outer 8 px dithered away. */
  panel() {
    const n = 24, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = Math.min(x, n - 1 - x), dy = Math.min(y, n - 1 - y), rx = Math.max(0, 7.5 - dx), ry = Math.max(0, 7.5 - dy);
      if (1 - Math.hypot(rx, ry) / 8 > bayer(x, y) * 0.95) px.set(x, y, COLORS.ink, 216);
    }
    return px;
  },
  ring() {
    const n = 64, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - 31.5, y - 31.5);
      if (d > 30.6 && d < 31.8) px.set(x, y, COLORS.paper, 200); else if (d <= 30.6 && d > 29.4) px.set(x, y, COLORS.ink, 150); else if (d <= 29.4 && bayer(x, y) < 0.34) px.set(x, y, COLORS.ink, 130);
    }
    return px;
  },
  nub() {
    const n = 26, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 12.5, y - 12.5); if (d < 12.8) px.set(x, y, d > 11.6 ? COLORS.ink : d > 10.4 || (y < 9 && bayer(x, y) < 0.5) ? COLORS.paper : COLORS.haze, d > 11.6 ? 190 : 225); }
    return px;
  },
  /** Round button, up. */
  disc: () => disc(COLORS.paper, 1.2, 200),
  /** The same while there is something to use it on. */
  disc_lit: () => disc(COLORS.lamp, 2.2, 255),
  /** Round the dot in the middle, while it is on something that can be used. */
  aim() {
    const n = 15, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 7, y - 7); if (d > 5.5 && d < 6.5) px.set(x, y, COLORS.lamp); else if (d >= 6.5 && d < 7.6) px.set(x, y, COLORS.ink, 150); }
    return px;
  },
  /** Face button behind a letter. */
  pad() {
    const n = 17, px = new Pixels(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x - 8, y - 8); if (d < 8.6) px.set(x, y, d > 7.3 ? COLORS.paper : COLORS.ink, d > 7.3 ? 255 : 230); }
    return px;
  },
  /** Key cap behind a letter: 12 x 17 tile for border-image. */
  key() {
    const px = new Pixels(12, 17);
    for (let y = 0; y < 17; y++) for (let x = 0; x < 12; x++) { const ex = x === 0 || x === 11, ey = y === 0 || y === 16; if (ex && ey) continue; px.set(x, y, ex || ey ? COLORS.paper : y >= 14 ? COLORS.lilac : COLORS.ink, ex || ey || y >= 14 ? 255 : 230); }
    return px;
  },
};

export function pixels(name) {
  if (drawn[name]) return drawn[name]();
  const rows = ART[name], px = new Pixels(rows[0].length, rows.length);
  rows.forEach((row, y) => [...row].forEach((c, x) => { if (P[c]) px.set(x, y, P[c]); }));
  return px;
}

/** Copies {width, height, data} (RGBA, row 0 on top) into a canvas. */
export function toCanvas(px, canvas = document.createElement('canvas')) {
  canvas.width = px.width; canvas.height = px.height;
  const g = canvas.getContext('2d'), img = g.createImageData(px.width, px.height);
  img.data.set(px.data); g.putImageData(img, 0, 0);
  return canvas;
}

const urls = new Map();
/** @returns {string} a CSS url() of a drawn sprite */
export function sprite(name) {
  if (!urls.has(name)) urls.set(name, `url(${toCanvas(pixels(name)).toDataURL()})`);
  return urls.get(name);
}
