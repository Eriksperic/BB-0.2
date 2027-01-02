// One-shots: small things under your hands and feet. Each recipe draws a short mono sound into an array (24 kHz, peak 1).
// `peak` is how loud it is meant to be, `takes` how many different versions are made.
import { SR, seconds, finish, mode, puff, creak, bubble, pink, sweepBand, level, between } from './dsp.js';

const TAU = Math.PI * 2;
const smooth = (u) => { u = Math.min(1, Math.max(0, u)); return u * u * (3 - 2 * u); };
/** Add noise shaped by amp(t) and coloured by a moving band. */
function swish(out, r, at, dur, { band, q = 0.8, amp, colour = pink }) {
  const x = sweepBand(level(colour(Math.floor(dur * SR), r), 0.3), band, q), start = Math.floor(at * SR);
  for (let i = 0; i < x.length && start + i < out.length; i++) out[start + i] += x[i] * amp(i / SR);
}
/** A slow bell shape from 0 to 1 and back over `dur`. */
const hill = (dur, k = 1) => (t) => Math.sin(Math.PI * Math.min(1, t / dur)) ** k;

const HINGE = [[310, 0.02, 0.8], [540, 0.014, 0.6], [905, 0.009, 0.4], [1480, 0.005, 0.18]];
const WOOD = [[128, 0.035, 0.5], [242, 0.035, 1], [395, 0.022, 0.6], [660, 0.011, 0.3]];
const latch = (x, r, at, amp) => { mode(x, at, between(r, 1500, 1700), 0.008, 0.35 * amp); mode(x, at, between(r, 830, 900), 0.013, 0.5 * amp); mode(x, at + 0.012, 430, 0.018, 0.5 * amp); puff(x, r, at, { decay: 0.003, lo: 400, hi: 3000, amp: 0.5 * amp }); };
/** Wood sliding on wood for `dur` seconds, fastest in the middle; `ends` adds what is heard when it stops. */
function rub(r, dur, ends) {
  const x = seconds(dur + 0.3), speed = hill(dur, 0.8), low = between(r, 300, 360);
  swish(x, r, 0, dur, { band: (t) => low + 170 * speed(t), q: 0.9, amp: (t) => 0.75 * speed(t) });
  for (let t = 0.03; t < dur - 0.04; t += between(r, 0.006, 0.022) / (0.35 + speed(t))) puff(x, r, t, { attack: 0.002, decay: between(r, 0.003, 0.008), lo: 180, hi: between(r, 700, 1300), amp: 0.3 * speed(t) * between(r, 0.2, 1) }); // grain
  creak(x, r, 0.08, dur - 0.16, { rate: (u) => 38 + 40 * Math.sin(Math.PI * u), modes: [[230, 0.014, 0.7], [410, 0.009, 0.5]], amp: 0.1 });
  ends(x, dur * 0.97);
  return finish(x, { hi: 1900 });
}
const knock = (x, r, at, modes, amp, attack = 0.002) => { for (const [f, d, g] of modes) mode(x, at, f * between(r, 0.96, 1.04), d, g * amp, { attack }); };

const CHINA = [[1240, 0.012, 0.6], [2150, 0.008, 0.5], [3300, 0.005, 0.25]];
const TUMBLER = [[1720, 0.05, 0.6], [2890, 0.03, 0.4], [4100, 0.014, 0.2]];
/** Porcelain turned in a dry thread, a wrist at a time. */
function turns(x, r, at, dur) {
  for (let k = 0; k < 3; k++) {
    const t = at + (k * dur) / 3, d = dur / 3 - 0.02;
    swish(x, r, t, d, { band: () => between(r, 1300, 1700), q: 1.1, amp: (u) => 0.4 * hill(d)(u) });
    for (let u = 0.005; u < d; u += between(r, 0.006, 0.014)) puff(x, r, t + u, { attack: 0.0008, decay: between(r, 0.001, 0.003), lo: 700, hi: 3600, amp: 0.3 * hill(d)(u) * between(r, 0.3, 1) });
  }
}

/**
 * A throat: loose folds slapping shut again and again, never twice alike, each slap ringing the mouth in front of them.
 * pitch(u), open(u) (how far the mouth is open, 0..1) and loud(u), with u from 0 to 1; rough: how uneven the slaps are.
 */
function throat(x, r, at, dur, { pitch, open, loud, rough, breath }) {
  let odd = 1;
  for (let t = 0; t < dur;) {
    const u = t / dur, o = open(u), a = loud(u) * between(r, 1 - rough, 1) * (odd ? 1 : 1 - rough * 0.7); odd ^= 1; // every other one is weaker: that is the rasp in it
    for (const [f, d, g] of [[170 + 110 * o, 0.009, 0.7], [420 + 330 * o, 0.0055, 1], [980 + 420 * o, 0.0032, 0.35 + 0.5 * o], [2150 + 350 * o, 0.0016, 0.1 + 0.3 * o]]) mode(x, at + t, f * between(r, 0.95, 1.05), d, a * g, { attack: 0.0005 });
    if (breath) puff(x, r, at + t, { attack: 0.0006, decay: 0.0022, lo: 500, hi: 3600, amp: breath * a });
    t += between(r, 1 - rough * 0.4, 1 + rough * 0.4) / pitch(u);
  }
}

export const SHOTS = {
  wolf_growl: { peak: 0.2, takes: 4, make(r) {
    const dur = between(r, 0.68, 0.8), base = between(r, 30, 38), swell = between(r, 0.35, 0.65), x = seconds(dur + 0.06);
    throat(x, r, 0.005, dur, { pitch: (u) => base + 9 * Math.sin(Math.PI * u) , open: (u) => 0.12 + 0.2 * u, loud: (u) => smooth(u * 5) * smooth((1 - u) * 4) * (0.65 + 0.35 * Math.sin(Math.PI * Math.min(1, u / swell / 2))), rough: 0.6, breath: 0.9 });
    return finish(x, { lo: 90, hi: 2600, drive: 1.8 });
  } },
  wolf_bark: { peak: 0.38, takes: 5, make(r) {
    const dur = between(r, 0.17, 0.23), top = between(r, 430, 520), x = seconds(dur + 0.12);
    throat(x, r, 0.012, dur, { pitch: (u) => (top - 210 * u) * (0.82 + 0.18 * smooth(u * 7)), open: (u) => Math.sin(Math.PI * Math.min(1, 0.15 + u)) ** 0.6, loud: (u) => smooth(u * 14) * (1 - u) ** 0.8, rough: 0.55, breath: 0.45 });
    puff(x, r, 0.004, { attack: 0.006, hold: 0.03, decay: 0.03, lo: 300, hi: 3800, amp: 0.8 }); // the air behind it
    mode(x, 0.012, between(r, 135, 160), 0.03, 1.6, { attack: 0.006 }); // the chest
    return finish(x, { lo: 100, hi: 4600, drive: 2 });
  } },
  glass_thud: { peak: 0.36, takes: 4, make(r) { // two paws and all of its weight, then the panes and the catches
    const x = seconds(0.48);
    knock(x, r, 0.003, [[96, 0.03, 0.5], [205, 0.04, 0.9], [335, 0.03, 0.9], [520, 0.014, 0.6]], 1, 0.004); puff(x, r, 0, { attack: 0.003, decay: 0.016, lo: 120, hi: 1300, amp: 0.9 });
    for (let t = 0.012, a = 0.95; t < 0.3; t += between(r, 0.018, 0.045), a *= 0.74) { mode(x, t, between(r, 840, 1020), 0.012, 0.35 * a); mode(x, t, between(r, 1700, 2300), 0.007, 0.3 * a); puff(x, r, t, { decay: 0.003, lo: 700, hi: 4200, amp: 0.4 * a }); }
    return finish(x, { hi: 4200, drive: 1.6 });
  } },
  step_lino: { peak: 0.08, takes: 5, make(r) {
    const x = seconds(0.3);
    puff(x, r, 0, { attack: 0.004, decay: 0.016, lo: 120, hi: 900, amp: 1 }); mode(x, 0.003, between(r, 180, 215), 0.026, 0.55, { attack: 0.003 }); mode(x, 0.003, between(r, 410, 460), 0.012, 0.3);
    puff(x, r, between(r, 0.08, 0.1), { attack: 0.007, decay: 0.016, lo: 200, hi: 1500, amp: 0.45 });
    puff(x, r, 0.13, { attack: 0.03, decay: 0.012, lo: 1000, hi: 2600, amp: 0.1 }); // the sole letting go
    return finish(x, { hi: 3000 });
  } },
  step_tile: { peak: 0.08, takes: 5, make(r) {
    const x = seconds(0.28);
    puff(x, r, 0, { attack: 0.002, decay: 0.009, lo: 200, hi: 2200, amp: 1 }); mode(x, 0.001, between(r, 300, 350), 0.02, 0.6, { attack: 0.002 }); mode(x, 0.001, between(r, 1050, 1250), 0.007, 0.3);
    puff(x, r, between(r, 0.07, 0.09), { attack: 0.004, decay: 0.01, lo: 300, hi: 2400, amp: 0.5 });
    return finish(x, { hi: 3800 });
  } },
  switch: { peak: 0.2, takes: 4, make(r) {
    const x = seconds(0.2), gap = between(r, 0.011, 0.017);
    for (const [t, a] of [[0.002, 0.45], [0.002 + gap, 1]]) { puff(x, r, t, { decay: 0.0022, lo: 500, hi: 4500, amp: 0.7 * a }); mode(x, t, between(r, 1750, 1950), 0.006, 0.4 * a); mode(x, t, between(r, 920, 1020), 0.011, 0.6 * a); mode(x, t, 380, 0.02, 0.6 * a); }
    return finish(x, { hi: 5000 });
  } },
  lamp_on: { peak: 0.3, takes: 1, make: (r) => SHOTS.switch.make(r) }, // these two are recorded; see recordings.js
  lamp_off: { peak: 0.3, takes: 1, make: (r) => SHOTS.switch.make(r) },
  faucet_squeak: { peak: 0.1, takes: 4, make(r) { // a dry washer: the note slips about, never settles
    const x = seconds(0.55), base = between(r, 560, 680), wob = r() * TAU, dur = between(r, 0.3, 0.42);
    let ph = 0;
    for (let i = 0; i < dur * SR; i++) {
      const t = i / SR, u = t / dur, f = base * (1 + 0.22 * u + 0.05 * Math.sin(TAU * 9 * t + wob) + 0.03 * Math.sin(TAU * 23 * t));
      ph += (TAU * f) / SR;
      const grip = 0.35 + 0.65 * smooth(0.5 + Math.sin(TAU * 13 * t + wob * 2) * 0.9);
      x[i] += (Math.sin(ph) + 0.35 * Math.sin(2 * ph) + 0.12 * Math.sin(3 * ph)) * Math.sin(Math.PI * u) ** 0.7 * grip * 0.6;
    }
    swish(x, r, 0, dur, { band: () => 1500, amp: (t) => 0.7 * hill(dur)(t) });
    knock(x, r, dur * 0.95, [[420, 0.016, 0.5], [890, 0.009, 0.4]], 0.5);
    return finish(x, { hi: 3600 });
  } },
  // A thin glass: lifted off steel, set down on it, filled until the note runs out at the top, and a mouthful going down.
  glass_lift: { peak: 0.06, takes: 3, make(r) { const x = seconds(0.3); knock(x, r, 0.004, TUMBLER, 0.5, 0.001); knock(x, r, between(r, 0.03, 0.05), TUMBLER, 0.25, 0.001); return finish(x, { hi: 5000 }); } },
  glass_down: { peak: 0.13, takes: 3, make(r) { const x = seconds(0.45); knock(x, r, 0.004, [[190, 0.03, 0.6], [410, 0.02, 0.5]], 0.8); knock(x, r, 0.004, TUMBLER, 0.7, 0.001); knock(x, r, between(r, 0.045, 0.065), TUMBLER, 0.3, 0.001); return finish(x, { hi: 5000 }); } },
  glass_fill: { peak: 0.12, takes: 2, make(r) {
    const dur = 1.9, x = seconds(dur + 0.15), note = (t) => 520 + 1100 * (t / dur) ** 1.8; // the air left in it gets shorter
    swish(x, r, 0, dur, { band: note, q: 5, amp: (t) => 0.5 * smooth(t / 0.12) * smooth((dur - t) / 0.15) });
    for (let t = 0.03; t < dur - 0.08; t += between(r, 0.006, 0.02)) bubble(x, t, note(t) * between(r, 0.8, 1.7), 0.22 * between(r, 0.3, 1), { rise: between(r, 1, 7) });
    return finish(x, { lo: 250, hi: 4200 });
  } },
  gulp: { peak: 0.12, takes: 4, make(r) {
    const x = seconds(0.42), f = between(r, 210, 260);
    puff(x, r, 0.01, { attack: 0.006, decay: 0.012, lo: 300, hi: 1500, amp: 0.3 }); mode(x, 0.03, f, 0.035, 0.9, { attack: 0.008, rise: 5 }); mode(x, between(r, 0.12, 0.15), f * 0.72, 0.045, 0.8, { attack: 0.01, rise: 3 });
    puff(x, r, 0.13, { attack: 0.01, decay: 0.03, lo: 120, hi: 700, amp: 0.35 });
    return finish(x, { hi: 2000 });
  } },
  // One drop from high up into still water. The cave does the rest.
  drip: { peak: 0.3, takes: 6, make(r) { const x = seconds(0.35), f = between(r, 520, 1150); puff(x, r, 0.002, { decay: 0.003, lo: 600, hi: 3200, amp: 0.2 }); bubble(x, 0.012, f, 0.9, { rise: between(r, 5, 12) }); bubble(x, between(r, 0.05, 0.08), f * 1.4, 0.25, { rise: 8 }); return finish(x, { lo: 200, hi: 4200 }); } },
  cart_stop: { peak: 0.24, takes: 2, make(r) { const x = seconds(0.9); creak(x, r, 0.01, 0.5, { rate: (u) => 90 - 60 * u, modes: [[640, 0.02, 0.5], [1130, 0.012, 0.35]], amp: 0.3 }); knock(x, r, 0.52, [[92, 0.07, 1], [210, 0.05, 0.8], [480, 0.03, 0.5]], 0.9, 0.003); return finish(x, { hi: 2800 }); } },
  // Old wood in old wood, no rails: a dry, low rub that follows the hand, with the grain in it. Kept quiet.
  drawer_out: { peak: 0.075, takes: 4, make: (r) => rub(r, between(r, 0.78, 0.86), (x, end) => { knock(x, r, 0.004, WOOD, 0.16, 0.005); knock(x, r, end, WOOD, 0.3, 0.006); }) },
  drawer_in: { peak: 0.085, takes: 4, make: (r) => rub(r, between(r, 0.76, 0.82), (x, end) => { knock(x, r, end, WOOD, 0.5, 0.004); knock(x, r, end, [[96, 0.04, 0.5]], 0.4, 0.005); puff(x, r, end, { attack: 0.004, decay: 0.014, lo: 120, hi: 900, amp: 0.4 }); }) },
  // A porcelain fuse in a thread of brass: the clunk of what it fed going quiet, a few dry turns, and set down. And the other way.
  fuse_out: { peak: 0.17, takes: 4, make(r) { const x = seconds(1.05); knock(x, r, 0.004, [[118, 0.045, 0.7], [235, 0.03, 0.6]], 0.8, 0.003); turns(x, r, 0.05, 0.4); knock(x, r, between(r, 0.84, 0.88), CHINA, 0.55, 0.001); return finish(x, { hi: 4600 }); } },
  fuse_in: { peak: 0.17, takes: 4, make(r) { const x = seconds(1.05); knock(x, r, 0.01, CHINA, 0.3, 0.001); turns(x, r, 0.42, 0.4); knock(x, r, 0.84, [[118, 0.045, 0.7], [235, 0.03, 0.6]], 0.9, 0.003); knock(x, r, 0.84, CHINA, 0.3, 0.001); return finish(x, { hi: 4600 }); } },
  // A thin cupboard door: the magnet letting go, or taking hold when the door is home.
  magnet_open: { peak: 0.09, takes: 4, make(r) { const x = seconds(0.3); knock(x, r, 0.006, [[610, 0.007, 0.6], [1350, 0.004, 0.4]], 0.8, 0.001); knock(x, r, 0.012, [[165, 0.03, 0.5], [290, 0.02, 0.6]], 0.6); swish(x, r, 0.03, 0.22, { band: () => 700, amp: (t) => 0.1 * hill(0.22)(t) }); return finish(x, { hi: 3000 }); } },
  magnet_shut: { peak: 0.11, takes: 4, make(r) { const x = seconds(0.75), at = between(r, 0.44, 0.47); swish(x, r, 0.05, 0.38, { band: () => 600, amp: (t) => 0.08 * hill(0.38)(t) }); knock(x, r, at, [[150, 0.035, 0.7], [270, 0.022, 0.8]], 0.8); knock(x, r, at + 0.011, [[640, 0.007, 0.6], [1400, 0.004, 0.4]], 0.7, 0.001); return finish(x, { hi: 3000 }); } },
  door_open: { peak: 0.17, takes: 3, make(r) {
    const x = seconds(1.9), base = between(r, 24, 30);
    latch(x, r, 0.01, 0.8);
    creak(x, r, 0.22, 1.35, { rate: (u) => base + 26 * Math.sin(Math.PI * u * 1.15) + 6 * Math.sin(u * 17), modes: HINGE, amp: 0.4, shape: (u) => Math.sin(Math.PI * u) ** 0.8 * (0.6 + 0.4 * Math.sin(u * 11 + base)) });
    swish(x, r, 0.15, 1.5, { band: (t) => 260 + 120 * t, amp: (t) => 0.3 * hill(1.5)(t) });
    return finish(x, { hi: 3000 });
  } },
  door_close: { peak: 0.24, takes: 3, make(r) {
    const x = seconds(0.9);
    swish(x, r, 0, 0.2, { band: () => 320, amp: (t) => 0.35 * smooth(t / 0.18) });
    knock(x, r, 0.19, WOOD, 0.9, 0.004); mode(x, 0.19, 88, 0.05, 0.4, { attack: 0.005 });
    puff(x, r, 0.19, { attack: 0.004, decay: 0.03, lo: 90, hi: 700, amp: 0.7 });
    latch(x, r, between(r, 0.225, 0.245), 0.55);
    return finish(x, { hi: 3400 });
  } },
  door_rattle: { peak: 0.17, takes: 3, make(r) { // locked, or only stuck
    const x = seconds(0.9);
    let t = 0.01;
    for (const a of [0.9, 0.6, 1, 0.45]) { latch(x, r, t, 0.6 * a); knock(x, r, t + 0.008, WOOD, 0.4 * a, 0.004); t += between(r, 0.075, 0.19); }
    return finish(x, { hi: 3200 });
  } },
  paper: { peak: 0.13, takes: 4, make(r) {
    const x = seconds(0.6);
    for (let i = 0; i < 46; i++) { const t = (r() ** 0.8) * 0.42; puff(x, r, t, { attack: 0.001, decay: between(r, 0.001, 0.005), lo: between(r, 500, 1100), hi: between(r, 1500, 3200), amp: between(r, 0.1, 1) * Math.sin(Math.PI * (0.1 + (0.85 * t) / 0.42)) }); }
    swish(x, r, 0, 0.5, { band: (t) => 900 + 900 * Math.sin(t * 9), q: 0.6, amp: (t) => 0.3 * hill(0.5)(t) });
    return finish(x, { lo: 220, hi: 3000 });
  } },
  photo_flip: { peak: 0.14, takes: 4, make(r) { // stiff card, a flick, set in the hand again
    const x = seconds(0.45);
    swish(x, r, 0, 0.17, { band: (t) => 700 + 6500 * t, q: 0.7, amp: (t) => 0.5 * hill(0.17)(t) });
    const at = between(r, 0.15, 0.18);
    mode(x, at, between(r, 340, 390), 0.018, 0.6, { attack: 0.001 }); mode(x, at, between(r, 760, 850), 0.01, 0.4);
    puff(x, r, at, { decay: 0.006, lo: 400, hi: 3200, amp: 0.7 }); puff(x, r, at + 0.09, { attack: 0.01, decay: 0.015, lo: 300, hi: 1800, amp: 0.2 });
    return finish(x, { hi: 4600 });
  } },
  ui_move: { peak: 0.08, takes: 3, make(r) {
    const x = seconds(0.09);
    mode(x, 0.001, 520, 0.008, 0.8, { attack: 0.002 }); mode(x, 0.001, 1130, 0.004, 0.3); puff(x, r, 0, { decay: 0.002, lo: 400, hi: 2500, amp: 0.4 });
    return finish(x, { hi: 3000 });
  } },
  ui_select: { peak: 0.1, takes: 3, make(r) {
    const x = seconds(0.24);
    mode(x, 0.002, 236, 0.035, 0.9, { attack: 0.004 }); mode(x, 0.002, 415, 0.018, 0.5, { attack: 0.003 }); puff(x, r, 0, { attack: 0.002, decay: 0.008, lo: 200, hi: 1800, amp: 0.6 });
    return finish(x, { hi: 2600 });
  } },
  fragment: { peak: 0.16, takes: 3, make(r) { // a room breathing in, and slowly out. Air only: no note to hold on to.
    const x = seconds(3.4), dur = 3.3, env = (t) => (t < 1.15 ? smooth(t / 1.15) ** 1.4 : (1 - smooth((t - 1.15) / (dur - 1.15))) ** 1.3);
    const top = between(r, 780, 980);
    swish(x, r, 0, dur, { band: (t) => 260 + top * env(t), q: 0.55, amp: (t) => env(t) });
    swish(x, r, 0, dur, { band: (t) => 190 + 180 * env(t), q: 0.7, amp: (t) => 0.8 * env(t) ** 0.7 });
    swish(x, r, 0.35, dur - 0.35, { band: (t) => 1700 + 500 * Math.sin(t * 2.1), q: 0.8, amp: (t) => 0.16 * env(t + 0.35) ** 2 });
    return finish(x, { hi: 3200, drive: 0.6 });
  } },
};
