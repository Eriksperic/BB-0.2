// The voice of each appliance.
//
// build(v, mem, fresh) wires up nodes in the Scope `v` and returns { wind(t), pump(until)? }.
//   mem    survives while the emitter is out of earshot, so the fridge's cycle carries on behind your back
//   fresh  true when it was just switched on: start in character instead of already running
//   wind   switch off in character; returns how many seconds that takes
//   pump   schedule everything that happens before `until` (called a few times a second, never after wind)
import { between } from './dsp.js';
import { HIT_TAKES } from './samples.js';

const to = (param, value, t, tau) => param.setTargetAtTime(value, t, tau);

function fridge(v, mem, fresh) {
  const { r, now } = v, body = v.gain(1, v.out);
  const running = () => between(r, 140, 260), resting = () => between(r, 55, 115);
  if (mem.next === undefined || fresh) { mem.on = true; mem.next = now + between(r, 80, 150); }
  while (mem.next < now) { mem.on = !mem.on; mem.next += mem.on ? running() : resting(); }

  // The real hum of the recorded fridge, a bigger machine and so a little lower. No noise anywhere in it: hiss turns it into a radio.
  // Two of them, not quite in step, so that the loop is not heard going round. The second never stops: it is what you hear at rest.
  const RATE = 0.94, REST = 0.13, UNDER = 0.35; // resting, it still hums if you lean in
  const comp = v.gain(mem.on && !fresh ? 1 : 0, body), shake = v.gain(1, comp);
  const warm = v.filter('lowpass', 700, 0.5, shake), motor = v.hum('small_fridge', RATE, warm);
  const idle = v.gain(fresh ? 0 : mem.on ? UNDER : REST, body);
  v.hum('small_fridge', RATE * 0.9988, v.filter('lowpass', 700, 0.5, idle));
  v.drift(shake.gain, 0.07, 31);

  const lurch = (t, n, depth, gap) => { // the whole box shivers, slower and weaker each time
    for (let i = 0; i < n; i++) {
      const fade = 1 - i / n;
      to(shake.gain, 1 + depth * fade, t, 0.018); to(shake.gain, 1 - depth * fade * 0.8, t + gap * 0.45, 0.03);
      t += gap * between(r, 0.9, 1.1); gap *= 1.16;
    }
    to(shake.gain, 1, t, 0.1);
    return t;
  };
  const go = (t) => {
    v.hit('relay', t, 0.16);
    motor.playbackRate.setValueAtTime(RATE / 2, t); to(motor.playbackRate, RATE, t + 0.02, 0.16);
    to(comp.gain, 1, t + 0.03, 0.22); to(idle.gain, UNDER, t + 0.03, 0.22);
    lurch(t + 0.1, 4, 0.35, 0.1);
  };
  const halt = (t) => {
    v.hit('relay', t, 0.12);
    to(motor.playbackRate, RATE / 2, t + 0.05, 0.55);
    const end = lurch(t + 0.08, 8, 0.8, 0.1);
    to(comp.gain, 0, t + 0.35, 0.2); to(idle.gain, REST, t + 0.35, 0.3);
    v.hit('thunk', end - 0.12, 0.3);
    v.hit('tink', end + between(r, 1, 2.2), 0.035); // metal cooling
    v.hit('tink', end + between(r, 3, 6), 0.02);
  };
  if (fresh) go(now + 0.05);
  return {
    pump(until) {
      while (mem.next < until) {
        const t = Math.max(mem.next, v.ctx.currentTime + 0.01);
        mem.on = !mem.on;
        if (mem.on) go(t); else halt(t);
        mem.next = t + (mem.on ? running() : resting());
      }
    },
    wind(t) {
      if (mem.on) halt(t);
      to(body.gain, 0, t + 2.2, 0.4);
      mem.next = undefined;
      return 6;
    },
  };
}

function faucet(v, mem, fresh) {
  const { r, now } = v, stream = v.gain(fresh ? 0 : 1, v.out);
  const top = v.filter('lowpass', 3400, 0.3, stream);
  const basin = v.filter('peaking', 520, 1.1, top); basin.gain.value = 4; // steel sink underneath
  const splash = v.gain(0.6, basin);
  v.noise('water', 1, splash); v.noise('water', 0.79, v.gain(0.75, splash));
  v.drift(splash.gain, 0.13, 9);
  const rush = v.gain(0.42, basin), jet = v.filter('bandpass', 1400, 0.5, rush);
  v.noise('pink', 1, jet); v.drift(jet.frequency, 220, 12);
  if (fresh) { to(stream.gain, 1, now, 0.16); top.frequency.setValueAtTime(900, now); to(top.frequency, 3400, now, 0.3); }
  return {
    wind(t) { // it thins to a thread, then lets go of a few last drops
      to(rush.gain, 0, t, 0.12); to(splash.gain, 0.25, t, 0.18); to(top.frequency, 1500, t, 0.2); to(stream.gain, 0, t + 0.35, 0.14);
      let at = t + 0.95, gap = 0.34;
      for (let i = 0; i < 6; i++) { v.hit('plip', at, 0.2 * 0.82 ** i, between(r, 0.88, 1.15)); at += gap * between(r, 0.8, 1.25); gap *= 1.65; }
      return at - t + 0.3;
    },
  };
}

function fluorescent(v, mem, fresh) {
  const { r, now } = v, body = v.gain(fresh ? 0 : 1, v.out), soft = v.filter('lowpass', 1500, 0.3, body);
  const buzz = v.gain(0.6, soft);
  v.hum('tube', 1, buzz);
  v.drift(buzz.gain, 0.09, 37); v.drift(soft.frequency, 260, 21);
  const gas = v.gain(0.12, soft);
  v.noise('pink', 1, v.filter('bandpass', 1100, 0.7, gas));
  let dip = now + between(r, 9, 40);
  if (fresh) { // the starter tries a couple of times
    let t = now + 0.08;
    for (let i = 0; i < 2; i++) { v.hit('tink', t, 0.16, between(r, 0.9, 1.1)); to(body.gain, 0.6, t, 0.012); to(body.gain, 0.02, t + between(r, 0.05, 0.11), 0.02); t += between(r, 0.24, 0.42); }
    v.hit('tink', t, 0.12); to(body.gain, 1, t, 0.05);
  }
  return {
    pump(until) { // now and then the tube hesitates
      while (dip < until) {
        const t = Math.max(dip, v.ctx.currentTime);
        to(buzz.gain, between(r, 0.3, 0.45), t, 0.02); to(buzz.gain, 0.6, t + between(r, 0.06, 0.2), 0.05);
        dip = t + between(r, 14, 70);
      }
    },
    wind(t) { to(body.gain, 0, t, 0.025); v.hit('tink', t + 0.01, 0.1, 0.8); v.hit('tink', t + between(r, 0.9, 1.6), 0.04, 1.1); return 2.2; },
  };
}

function clock(v, mem) {
  const { r, now } = v;
  let next = mem.next > now ? mem.next : now + between(r, 0.1, 0.9), beat = mem.beat ?? 0, lean = 0;
  const tick = (t, amp) => { v.hit(beat % 2 ? 'tock' : 'tick', t, amp * between(r, 0.8, 1), between(r, 0.985, 1.015)); beat = (beat + 1) % 2; };
  return {
    pump(until) {
      while (next < until) {
        if (next > v.ctx.currentTime) tick(next, 0.5);
        lean += (r() - 0.5) * 0.02 - lean * 0.2; // wanders, but keeps rough time
        next += 1 + (beat ? 0.035 : -0.035) + lean + (r() - 0.5) * 0.02;
        mem.next = next; mem.beat = beat;
      }
    },
    wind(t) { let at = Math.max(next, t + 0.05); tick(at, 0.36); tick(at += 1.2, 0.2); tick(at += 1.6, 0.08); mem.next = undefined; return at - t + 0.3; },
  };
}

/** The recorded clock: four real ticks, always in the order they came, a second apart. */
function quartz_clock(v, mem) {
  const { r, now } = v;
  let next = mem.next > now ? mem.next : now + between(r, 0.1, 0.9), beat = mem.beat ?? 0;
  return {
    pump(until) {
      while (next < until) {
        if (next > v.ctx.currentTime) v.hit('quartz', next, 0.5 * between(r, 0.9, 1), 1, v.out, beat);
        next += 1; beat = (beat + 1) % HIT_TAKES;
        mem.next = next; mem.beat = beat;
      }
    },
    wind() { mem.next = undefined; return 0.3; },
  };
}

/** The recorded fridge. It runs for a few minutes and rests for one or two, like the made-up ones. */
function small_fridge(v, mem, fresh) {
  const { r, now } = v, running = () => between(r, 140, 260), resting = () => between(r, 55, 115);
  if (mem.next === undefined || fresh) { mem.on = true; mem.next = now + between(r, 80, 150); }
  while (mem.next < now) { mem.on = !mem.on; mem.next += mem.on ? running() : resting(); }
  const body = v.gain(mem.on && !fresh ? 1 : 0, v.out), shake = v.gain(1, body);
  v.hum('small_fridge', 1, shake);
  v.drift(shake.gain, 0.08, 43); // so the loop is not heard going round
  const go = (t) => { v.hit('relay', t, 0.05); to(body.gain, 1, t + 0.03, 0.2); };
  const halt = (t) => { v.hit('relay', t, 0.05); to(body.gain, 0, t + 0.03, 0.15); };
  if (fresh) go(now + 0.05);
  return {
    pump(until) {
      while (mem.next < until) {
        const t = Math.max(mem.next, v.ctx.currentTime + 0.01);
        mem.on = !mem.on; mem.next = t + (mem.on ? running() : resting());
        (mem.on ? go : halt)(t);
      }
    },
    wind(t) { if (mem.on) halt(t); return 1.2; },
  };
}

/** Air moving through rock a long way off: it swells, and never quite whistles. */
function cave_wind(v) {
  const body = v.gain(0.75, v.out), low = v.filter('bandpass', 210, 0.7, body), high = v.gain(0.3, body), throat = v.filter('bandpass', 560, 2.2, high);
  v.noise('brown', 1, low); v.noise('pink', 0.8, throat);
  v.drift(body.gain, 0.35, 47); v.drift(low.frequency, 90, 31); v.drift(throat.frequency, 190, 23); v.drift(high.gain, 0.2, 29);
  return { wind(t) { to(body.gain, 0, t, 0.6); return 3; } };
}

/** Water coming down from very high, a long way off. */
function falls(v) {
  const body = v.gain(1, v.out), top = v.filter('lowpass', 1500, 0.4, body); v.noise('water', 0.55, top); v.noise('brown', 1, v.gain(0.7, top)); v.noise('pink', 0.7, v.gain(0.25, top)); v.drift(body.gain, 0.12, 21); v.drift(top.frequency, 300, 33);
  return { wind(t) { to(body.gain, 0, t, 0.6); return 3; } };
}

/** Iron wheels on iron rails. */
function cart(v) {
  const body = v.gain(1, v.out), shake = v.gain(1, body); v.hum('cart', 1, shake); v.hum('cart', 0.83, v.gain(0.5, shake)); v.drift(shake.gain, 0.25, 17);
  let next = v.now + 0.2;
  return {
    pump(until) { while (next < until) { const t = Math.max(next, v.ctx.currentTime); v.hit('thunk', t, 0.3); v.hit('thunk', t + 0.13, 0.22, 1.1); next = t + between(v.r, 0.75, 0.95); } }, // the joints
    wind(t) { to(body.gain, 0, t, 0.25); return 1.5; },
  };
}

/** Something very large, and content: in and out, a little lower on the way in. */
function purr(v) {
  const body = v.gain(1, v.out), breath = v.gain(0.72, body), h = v.hum('purr', 1, v.filter('lowpass', 800, 0.5, breath));
  v.lfo(breath.gain, 0.24, 0.31); v.lfo(h.playbackRate, 0.035, 0.31);
  return { wind(t) { to(body.gain, 0, t, 0.5); return 3; } };
}

// trim: brings each voice to its intended loudness at one metre (see tools/audio-check.mjs).
export const VOICES = {
  fridge: { build: fridge, trim: 0.46 },
  faucet: { build: faucet, trim: 0.285 },
  fluorescent: { build: fluorescent, trim: 0.17 },
  clock: { build: clock, trim: 0.18 },
  quartz_clock: { build: quartz_clock, trim: 0.095 },
  small_fridge: { build: small_fridge, trim: 0.47 },
  cave_wind: { build: cave_wind, trim: 0.3 },
  falls: { build: falls, trim: 0.22 },
  cart: { build: cart, trim: 0.4 },
  purr: { build: purr, trim: 0.5 },
};
