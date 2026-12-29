// What several props share: lamps, a light switch, a mug.
import { Shaper, finish, rounded, glow, lerp, dim, PI } from './shapes.js';

// ---- lights -------------------------------------------------------------------------------------------------------
/** Eased on/off level shared by every lamp. flicker(st) may set st.want from st.since, to shape the first moments after switching on. */
export function lamp(g, mats, { on, warm = 0.12, cool = 0.25, off = 0.5, bright = 1, flicker = null }) {
  const st = { lit: !!on, level: on ? 1 : 0, shown: 0, want: 0.5, since: 9.5 }; // numbers stay in here: returning them from functions would allocate
  const show = () => { const k = st.shown = st.level; for (const m of mats) glow(m, k * (m.userData.max ?? 1), lerp(m.userData.off ?? off, bright, k)); g.userData.glow = k; };
  show();
  return {
    set: (v) => { if (!!v === st.lit) return; st.lit = !!v; st.since = 0; },
    update(dt) {
      st.since += dt;
      st.want = st.lit ? 1 : 0; if (flicker && st.lit) flicker(st);
      const target = st.want;
      if (st.level === target && st.since > 2 && !flicker) return;
      st.level += (target - st.level) * (1 - Math.exp(-dt / (target > st.level ? warm : cool))); if (Math.abs(target - st.level) < 0.004) st.level = target;
      if (st.level !== target && Math.abs(st.level - st.shown) < 0.008) return; // too small a change to see: not worth touching the material
      show();
    },
  };
}

export function ceiling_light(rig, { on = false } = {}) {
  const b = new Shaper(rig);
  b.lathe([[0.15, -0.035], [0.175, -0.03], [0.175, 0]], { sides: 12, color: 0xb0935a });
  b.lathe([[0, -0.142], [0.02, -0.135], [0.012, -0.12]], { sides: 6, color: 0xb0935a });
  const g = b.done({ name: 'ceiling_light' }), s = new Shaper(rig);
  s.lathe([[0, -0.128, 0xfff4d8], [0.07, -0.117, 0xffeecb], [0.13, -0.08, 0xffe0ae], [0.155, -0.03, 0xf0c890]], { sides: 12, emissive: 1 });
  // what is left of a few summers of moths
  for (const [x, z, r] of [[0.03, 0.02, 0.008], [-0.045, 0.03, 0.006], [0.01, -0.05, 0.007], [-0.02, -0.02, 0.005]]) s.quad({ size: [r * 2, r * 1.4], at: [x, -0.127 + Math.hypot(x, z) * 0.12, z], rot: [PI / 2, 0, x * 40], color: 0xa88858, emissive: 1 });
  const dome = s.build().children[0]; dome.userData.off = 0.6; g.add(dome);
  const l = lamp(g, [dome], { on });
  return finish(g, { states: { on: l.set }, update: l.update, parts: { dome } });
}

export function light_switch(rig, { on = false, round = false } = {}) {
  const b = new Shaper(rig);
  if (round) b.lathe([[0.043, 0], [0.041, 0.006], [0.034, 0.0092], [0, 0.0093]], { sides: 14, rot: [PI / 2, 0, 0], color: 0xf0ece0 });
  else b.extrude(rounded(0.092, 0.142, 0.012), 0.009, { at: [0, 0, 0.0045], front: 0.9, color: 0xe6dcc4, cap: { color: 0xf2e8d0 } });
  b.quad({ size: [0.022, 0.044], at: [0, 0, 0.0095], color: 0x8c8068 });
  if (!round) for (const y of [-1, 1]) b.quad({ size: [0.011, 0.011], at: [0, y * 0.05, 0.0098], rot: [0, 0, 0.5 + y], color: 0x9c9078 });
  const g = b.done({ name: 'light_switch' }), l = new Shaper(rig);
  l.box({ size: [0.017, 0.032, 0.02], at: [0, 0, 0], rot: [PI / 2, 0, 0], taper: 0.8, color: 0xfff6e0, faces: 'xXYzZ' });
  const lever = l.done(); lever.position.z = 0.005; g.add(lever);
  const st = { state: !!on, a: on ? -0.55 : 0.55 };
  lever.rotation.x = st.a;
  return finish(g, {
    states: { on: (v) => { st.state = !!v; } },
    update(dt) { const to = st.state ? -0.55 : 0.55; if (st.a === to) return; st.a += (to - st.a) * (1 - Math.exp(-dt / 0.03)); if (Math.abs(to - st.a) < 0.01) st.a = to; lever.rotation.x = st.a; },
    parts: { lever },
  });
}

// ---- walls --------------------------------------------------------------------------------------------------------

// ---- crockery
/** Shared crockery. */
export function mug(b, [x, y, z], color, a = 0) {
  b.lathe([[0.03, 0], [0.036, 0.085]], { sides: 7, at: [x, y, z], color });
  b.lathe([[0, 0.055, 0x3a2416], [0.034, 0.055, 0x3a2416], [0.036, 0.085]], { sides: 7, at: [x, y, z], color: dim(color, 0.6), inside: true });
  const s = Math.sin(a), c = Math.cos(a);
  b.tube([[0.032, 0.07], [0.062, 0.062], [0.062, 0.03], [0.03, 0.018]].map(([r, h]) => [x + s * r, y + h, z + c * r]), 0.007, { sides: 3, color, caps: false });
}
