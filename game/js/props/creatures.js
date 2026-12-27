// What does not belong in the house. Made of stiff separate parts that move against each other, never of one bending skin.
// A creature is a prop: it knows how to stand and move, and nothing about when or why. That is for the story to say.
import * as THREE from 'three';
import { Shaper, finish, clamp, lerp, rand, dim, PI, TAU } from './shapes.js';

const FUR = 'wolf_fur', DARK = 0x4c4e58, COAT = 0x7c7e88, PALE = 0xb4b4b8;

/** Rings joined into a skin. `at(ring, angle)` places a point; each ring is an array of numbers, blended with the next. */
function loft(s, rings, sides, at, o) {
  const n = rings.length - 1, ring = [];
  return s.surf(sides, n, (u, v) => {
    const f = v * n, j = Math.min(n - 1, Math.floor(f)), t = f - j;
    for (let i = 0; i < rings[0].length; i++) ring[i] = lerp(rings[j][i], rings[j + 1][i], t);
    return at(ring, u * TAU);
  }, { tex: FUR, w: 0.6, h: 0.8, ...o });
}
/** A tuft: a thin cone standing out from the skin. */
const tuft = (s, at, rot, h, r, color) => s.cylinder({ r, rTop: 0, h, sides: 3, at, rot, caps: '', tex: FUR, color });

function wolf_body(rig) {
  const s = new Shaper(rig), back = (a, b) => (u) => (Math.cos(u * TAU) > 0.45 ? b : a); // paler down the front
  loft(s, [[0.5, -0.16, 0.09, 0.09], [0.62, -0.14, 0.15, 0.15], [0.8, -0.1, 0.13, 0.12], [1.02, -0.03, 0.18, 0.17], [1.22, 0.03, 0.215, 0.17], [1.36, 0.05, 0.165, 0.15], [1.52, 0.05, 0.11, 0.11]], 9, ([y, z, w, d], a) => [Math.sin(a) * w, y, z + Math.cos(a) * d], { color: back(DARK, PALE) });
  for (const e of [-1, 1]) { // hind legs
    s.tube([[e * 0.09, 0.62, -0.13], [e * 0.135, 0.38, 0.03], [e * 0.13, 0.17, -0.12], [e * 0.13, 0.03, -0.03]], (t) => lerp(0.085, 0.032, Math.min(1, t * 1.5)), { sides: 5, tex: FUR, color: DARK });
    s.box({ size: [0.075, 0.04, 0.15], at: [e * 0.13, 0, 0.0], taper: 0.8, tex: FUR, color: dim(DARK, 0.8) });
    for (let i = 0; i < 4; i++) tuft(s, [e * (0.15 + 0.012 * i), 1.3 - i * 0.075, -0.02 - 0.012 * i], [-0.3, 0, -e * (2.3 + 0.1 * i)], 0.12, 0.055, i % 2 ? DARK : COAT); // hackles on the shoulders
    for (let i = 0; i < 3; i++) tuft(s, [e * 0.085, 1.44 - i * 0.07, 0.1 + i * 0.012], [2.75, 0, e * 0.35], 0.11, 0.045, PALE); // the ruff under the throat
  }
  for (let i = 0; i < 6; i++) tuft(s, [(rand(i) - 0.5) * 0.09, 1.5 - i * 0.085, -0.06 - 0.02 * i], [-2.5, 0, (rand(i + 5) - 0.5) * 0.7], 0.13, 0.06, i % 2 ? DARK : dim(DARK, 0.75)); // and along the spine
  s.tube([[0, 0.58, -0.24], [0.03, 0.42, -0.36], [0.06, 0.2, -0.4]], (t) => 0.02 + 0.05 * Math.sin(PI * clamp(t * 0.85 + 0.12)), { sides: 5, tex: FUR, color: DARK });
  return s.done({ name: 'body' });
}

/** Origin where the skull meets the neck. Only the upper jaw; the lower one is a part of its own. */
function wolf_head(rig) {
  const s = new Shaper(rig), ring = ([z, w, y, h], a) => [-Math.sin(a) * w, y + Math.cos(a) * h, z];
  loft(s, [[-0.12, 0.07, 0.0, 0.08], [-0.03, 0.112, 0.03, 0.1], [0.04, 0.104, 0.04, 0.084], [0.085, 0.06, 0.018, 0.056], [0.17, 0.045, 0.0, 0.042], [0.238, 0.036, -0.006, 0.032], [0.246, 0.004, -0.006, 0.004]], 9, ring, { color: (u) => (Math.abs(u - 0.5) < 0.24 ? PALE : Math.abs(u - 0.5) > 0.4 ? DARK : COAT) });
  s.box({ size: [0.042, 0.03, 0.026], at: [0, 0.004, 0.236], taper: 0.8, tex: FUR, color: 0x18141a }); // nose
  for (let i = 0; i < 3; i++) s.box({ size: [0.075 - i * 0.004, 0.007, 0.009], at: [0, 0.052 - i * 0.008, 0.1 + i * 0.03], rot: [0.35, 0, 0], tex: FUR, color: dim(DARK, 0.6) }); // the skin of the nose, wrinkled up
  s.box({ size: [0.074, 0.02, 0.15], at: [0, -0.046, 0.158], taper: 0.92, tex: FUR, color: 0x5c1c22 }); // gums
  for (const e of [-1, 1]) {
    s.cylinder({ r: 0.043, rTop: 0, h: 0.15, sides: 4, at: [e * 0.07, 0.1, -0.05], rot: [-0.75, 0, -e * 0.55], caps: '', tex: FUR, color: DARK }); // ears, laid back
    s.box({ size: [0.075, 0.022, 0.05], at: [e * 0.052, 0.066, 0.064], rot: [0.25, 0, e * 0.55], tex: FUR, color: dim(DARK, 0.5) }); // brow, drawn down to the middle
    s.quad({ size: [0.036, 0.015], at: [e * 0.053, 0.05, 0.0905], rot: [-0.2, e * 0.42, e * 0.42], color: 0xf4b428, emissive: 1 }); // eye
    s.quad({ size: [0.008, 0.012], at: [e * 0.0505, 0.0495, 0.0935], rot: [-0.2, e * 0.42, e * 0.1], color: 0x140c06, emissive: 1 });
    const tooth = (z, x, h, r) => s.cylinder({ r, rTop: 0, h, sides: 4, at: [e * x, -0.036, z], rot: [PI, 0, 0], caps: '', tex: FUR, color: 0xfff4d8 });
    tooth(0.212, 0.027, 0.052, 0.0095); for (let i = 0; i < 4; i++) tooth(0.182 - i * 0.026, 0.034 + i * 0.002, 0.024 + 0.006 * (i & 1), 0.0085); tooth(0.232, 0.011, 0.02, 0.006); // fang, cheek teeth, front teeth
    for (let i = 0; i < 3; i++) tuft(s, [e * 0.09, 0.03 - i * 0.045, -0.02 - i * 0.012], [-0.9, 0, -e * (2.0 + i * 0.3)], 0.11, 0.055, i ? PALE : COAT); // cheeks
  }
  return s.done({ name: 'head' });
}

/** Origin at the hinge. */
function wolf_jaw(rig) {
  const s = new Shaper(rig);
  loft(s, [[-0.02, 0.05, -0.012, 0.03], [0.07, 0.044, -0.014, 0.026], [0.15, 0.032, -0.01, 0.02], [0.166, 0.004, -0.008, 0.004]], 7, ([z, w, y, h], a) => [-Math.sin(a) * w, y + Math.cos(a) * h, z], { color: (u) => (Math.abs(u - 0.5) < 0.3 ? COAT : 0x481418) });
  s.box({ size: [0.036, 0.01, 0.12], at: [0, 0.008, 0.075], rot: [0.06, 0, 0], tex: FUR, color: 0x90343c }); // tongue
  for (const e of [-1, 1]) { const tooth = (z, x, h, r) => s.cylinder({ r, rTop: 0, h, sides: 4, at: [e * x, 0.002, z], caps: '', tex: FUR, color: 0xf4e8c8 }); tooth(0.145, 0.02, 0.042, 0.008); for (let i = 0; i < 4; i++) tooth(0.118 - i * 0.025, 0.029 + i * 0.002, 0.018, 0.007); }
  return s.done({ name: 'jaw' });
}

/** A foreleg from the shoulder, its pads flat against the glass. */
function wolf_paw(rig, e) {
  const s = new Shaper(rig);
  s.tube([[0, 0, 0], [e * 0.05, -0.06, 0.09], [e * 0.045, 0.1, 0.2], [e * 0.03, 0.15, 0.235]], (t) => lerp(0.07, 0.034, Math.min(1, t * 1.4)), { sides: 5, tex: FUR, color: COAT });
  s.box({ size: [0.092, 0.1, 0.04], at: [e * 0.03, 0.12, 0.236], taper: 0.85, tex: FUR, color: DARK }); s.box({ size: [0.04, 0.035, 0.01], at: [e * 0.03, 0.135, 0.258], tex: FUR, color: 0x2c2428 }); // pad
  for (let i = 0; i < 4; i++) { const x = e * 0.03 + (i - 1.5) * 0.024; s.box({ size: [0.021, 0.034, 0.034], at: [x, 0.205 + (i % 3 ? 0.008 : 0), 0.238], taper: 0.8, tex: FUR, color: DARK }); s.cylinder({ r: 0.0065, rTop: 0, h: 0.034, sides: 3, at: [x, 0.232, 0.246], rot: [0.5, 0, 0], caps: '', tex: FUR, color: 0x1c181c }); } // toes and claws
  return s.done({ name: 'paw' });
}

const RISE = 1 / 0.12, DROP = 1 / 0.35, BARK = 0.22, POUND = 0.25, WALK = 1.1; // per second, seconds, metres per second
const AJAR = 0.2; // it never quite shuts its mouth

/**
 * A wolf on its hind legs, its paws and its breath against a window in front of it at z = 0.38. The origin is on the floor
 * between its hind feet. States: up (true rises, false drops out of sight), bark (once), pound (-1 | 1: once, with that paw),
 * side (where along x it wants to be). userData.reset() puts it away at once.
 */
export function wolf(rig, { up = true } = {}) {
  const g = new THREE.Group(), root = new THREE.Group(), neck = new THREE.Group(), body = wolf_body(rig), head = wolf_head(rig), jaw = wolf_jaw(rig), paws = [wolf_paw(rig, -1), wolf_paw(rig, 1)];
  g.name = 'wolf'; g.add(root); root.add(body, neck, ...paws); root.scale.set(1.08, 1.1, 1); neck.add(head); head.add(jaw); head.scale.setScalar(1.24);
  neck.position.set(0, 1.5, 0.06); jaw.position.set(0, -0.05, 0.05);
  const st = { up: up ? 1 : 0, want: up ? 1 : 0, bark: 9.5, left: 9.5, right: 9.5, x: 0.5, goal: 0, lean: 0.5, t: 0.5 }; st.x = st.lean = 0;
  const strike = (paw, since, side) => { // back in the first half, and down on the glass
    const k = since < POUND ? Math.sin(PI * Math.pow(since / POUND, 0.75)) : 0;
    paw.rotation.x = -1.15 * k; paw.position.set(side * 0.16 - st.lean * 0.05, 1.2 + 0.05 * k, 0.12 - 0.04 * k);
  };
  const pose = () => {
    const shake = Math.sin(st.t * 61) * 0.006, b = st.bark < BARK ? Math.sin(PI * Math.pow(st.bark / BARK, 0.6)) : 0;
    root.visible = st.up > 0;
    root.position.set(st.x, -2.05 * (1 - st.up) * (2 - st.up) * 0.5, 0);
    body.rotation.z = -0.13 * st.lean; body.position.x = -0.06 * st.lean;
    neck.position.z = 0.06 + 0.03 * b; neck.rotation.set(0.1 - 0.2 * b + shake, 0.05 * Math.sin(st.t * 2.3), -0.16 * st.lean + shake);
    jaw.rotation.x = AJAR + 0.5 * b + shake;
    strike(paws[0], st.left, -1); strike(paws[1], st.right, 1);
  };
  const update = (dt) => {
    st.t = (st.t + dt) % 1000; st.bark += dt; st.left += dt; st.right += dt;
    if (st.up < st.want) st.up = Math.min(1, st.up + dt * RISE); else if (st.up > st.want) st.up = Math.max(0, st.up - dt * DROP);
    const way = st.goal - st.x, step = Math.min(Math.abs(way), WALK * dt), dir = Math.sign(way);
    st.x += dir * step; st.lean += ((step > 1e-6 ? dir : 0) - st.lean) * Math.min(1, dt * 12);
    pose();
  };
  finish(g, { update, parts: { body, head, jaw, paw_l: paws[0], paw_r: paws[1] }, states: {
    up: (v) => { st.want = v ? 1 : 0; },
    bark: (v) => { if (v) st.bark = 0; },
    pound: (v) => { if (v < 0) st.left = 0; else st.right = 0; },
    side: (v) => { st.goal = +v || 0; },
  } });
  g.userData.at = () => st.x; // where along x it is now
  g.userData.reset = () => { st.up = st.want = st.x = st.goal = st.lean = 0; st.bark = st.left = st.right = 9.5; pose(); };
  pose();
  return g;
}
