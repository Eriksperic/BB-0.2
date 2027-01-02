// Every generated sound in the game, by name, as plain arrays. Runs in node, on the page, and in a worker,
// so that drawing them never costs a frame.
import { SR, rng, hash, white, pink, brown, loopable, level, driftCurve, water, impulse, ROOMS, machine, seconds, finish, mode, puff, bubble, between } from './dsp.js';
import { SHOTS } from './shots.js';
import { loadRecordings } from './recordings.js';

export const HIT_TAKES = 4;
const CONTROL_RATE = 8000; // drift curves steer other things and are never heard themselves

// Tiny struck sounds used inside voices. Several takes of each, so no two in a row are the same.
const HITS = {
  tick: (r) => { const x = seconds(0.09); mode(x, 0.001, between(r, 1750, 1950), 0.005, 0.6); mode(x, 0.001, between(r, 1080, 1150), 0.009, 0.7); mode(x, 0.001, 540, 0.014, 0.6); puff(x, r, 0, { decay: 0.0015, lo: 600, hi: 3500, amp: 0.7 }); return finish(x, { hi: 4200 }); },
  tock: (r) => { const x = seconds(0.1); mode(x, 0.001, between(r, 1420, 1560), 0.006, 0.5); mode(x, 0.001, between(r, 860, 930), 0.011, 0.8); mode(x, 0.001, 430, 0.018, 0.7); puff(x, r, 0, { decay: 0.0015, lo: 500, hi: 3000, amp: 0.6 }); return finish(x, { hi: 3800 }); },
  quartz: (r) => HITS.tick(r), // recorded; see recordings.js
  relay: (r) => { const x = seconds(0.12); mode(x, 0.002, 1300, 0.005, 0.5); mode(x, 0.004, 610, 0.012, 0.8); mode(x, 0.002, 270, 0.02, 0.7); puff(x, r, 0.001, { decay: 0.003, lo: 300, hi: 2600, amp: 0.8 }); return finish(x, { hi: 3000 }); },
  thunk: (r) => { const x = seconds(0.5); mode(x, 0.004, between(r, 88, 100), 0.07, 0.8); mode(x, 0.004, between(r, 212, 236), 0.05, 0.8); mode(x, 0.004, between(r, 350, 380), 0.03, 0.5); mode(x, 0.005, 640, 0.012, 0.2); puff(x, r, 0, { attack: 0.004, decay: 0.02, lo: 100, hi: 900, amp: 0.8 }); return finish(x, { hi: 1800 }); },
  tink: (r) => { const x = seconds(0.16); const f = between(r, 1150, 1450); mode(x, 0.001, f, 0.018, 0.5); mode(x, 0.001, f * 1.62, 0.009, 0.25); mode(x, 0.001, 520, 0.012, 0.5); puff(x, r, 0, { decay: 0.001, lo: 700, hi: 4000, amp: 0.4 }); return finish(x, { hi: 4000 }); },
  plip: (r) => { const x = seconds(0.4), f = between(r, 620, 1050); puff(x, r, 0, { decay: 0.003, lo: 500, hi: 3000, amp: 0.35 }); mode(x, 0.008, f, 0.035, 0.8, { attack: 0.002, rise: between(r, 6, 13) }); bubble(x, between(r, 0.05, 0.09), f * between(r, 1.3, 1.7), 0.3, { rise: 10 }); return finish(x, { hi: 4500 }); },
};
// Things that hum. Different lengths, so two of them never repeat together.
const HUMS = {
  purr: [8.3, { rate: 23, strokes: [1, 0.6], late: 0.04, uneven: 0.3, wander: 2, rattle: 0.35, air: 0.35, top: 900, body: [[62, 1.2, 0.8], [118, 1.6, 1], [205, 1.4, 0.7], [390, 1.2, 0.3]] }],
  cart: [6.1, { rate: 19, strokes: [1, 0.7, 0.9], late: 0.2, uneven: 0.6, wander: 2, rattle: 1, air: 0.5, top: 2400, body: [[88, 1.4, 1], [170, 1.6, 0.9], [420, 1.4, 0.5], [980, 2, 0.3]] }],
  small_fridge: [9.1, { rate: 50, strokes: [1, 0.55], late: 0.02, uneven: 0.18, wander: 1.6, rattle: 0.45, air: 0.1, top: 1500, body: [[96, 1.6, 0.7], [178, 2.2, 0.9], [262, 1.8, 1], [415, 2.4, 0.8], [690, 2, 0.5], [1150, 1.5, 0.22]] }], // both fridges; recorded, see recordings.js
  electrics: [6.7, { rate: 120, late: 0.022, uneven: 0.28, wander: 0.5, rattle: 0.5, air: 0.2, top: 1400, body: [[240, 1, 0.6], [430, 1.4, 1], [760, 1.6, 0.6]] }],
  tube: [7.3, { rate: 120, strokes: [1, 0.8], late: 0.018, uneven: 0.25, wander: 0.5, rattle: 0.5, air: 0.12, top: 2600, body: [[250, 0.9, 0.35], [640, 1.3, 0.8], [1250, 1.2, 0.8], [2100, 1.4, 0.35]] }],
};

const NOISE = { white: [white, 5.3], pink: [pink, 8.9], brown: [brown, 11.7] }; // different lengths, so layered loops never line up

const MAKERS = {
  noise: (r, type) => {
    if (type === 'water') return water(6, r);
    const [make, length] = NOISE[type];
    return level(loopable((n) => make(n, r), Math.floor(length * SR), 6000), 0.2);
  },
  hum: (r, name) => machine(HUMS[name][0], r, HUMS[name][1]),
  drift: (r) => driftCurve(4096, r),
  hit: (r, name) => HITS[name](r),
  shot: (r, name) => SHOTS[name].make(r),
  room: (r, tone, rate) => impulse(tone, +rate),
};

/** key is 'kind:name:take', e.g. 'noise:pink', 'hit:tick:2', 'shot:paper:0', 'room:tile:24000'. */
export function makeSample(key) {
  const [kind, name, extra] = key.split(':');
  return MAKERS[kind](rng(hash(key)), name, extra);
}

export const rateOf = (key) => (key === 'drift' ? CONTROL_RATE : key.startsWith('room') ? +key.split(':')[2] : SR);

const takes = (kind, name, n) => Array.from({ length: n }, (_, i) => `${kind}:${name}:${i}`);
/** Everything worth making ahead of time, most urgent first. */
export const ALL_SAMPLES = [
  'drift', ...Object.keys(HUMS).map((n) => `hum:${n}`), ...['pink', 'white', 'brown', 'water'].map((n) => `noise:${n}`),
  ...Object.keys(ROOMS).map((n) => `room:${n}:${SR}`),
  ...Object.keys(HITS).flatMap((n) => takes('hit', n, HIT_TAKES)),
  ...Object.keys(SHOTS).flatMap((n) => takes('shot', n, SHOTS[n].takes)),
];

/** Hands out samples: recordings if there is one, else from the worker when they are ready and made on the spot when they are not. */
export class Samples {
  constructor() {
    this.ready = new Map(); this.taken = new Set(); this.recorded = new Map();
    this.loaded = loadRecordings((key, sample) => this.recorded.set(key, sample));
    try {
      this.worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => {
        if (data.done) this.stop();
        else if (!this.taken.has(data.key)) this.ready.set(data.key, data.sample);
      };
      this.worker.onerror = (e) => { e.preventDefault?.(); this.stop(); };
    } catch { this.worker = null; } // no workers here: everything is made on first use instead
  }

  stop() { this.worker?.terminate(); this.worker = null; }

  take(key) {
    const x = this.recorded.get(key) ?? this.ready.get(key) ?? makeSample(key);
    this.ready.delete(key); this.taken.add(key);
    return x;
  }
}
