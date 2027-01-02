// A cat that is not one. At morph 0 an ordinary house cat, sitting; at 1 a wildcat of the steppes, broad and low-eared, and far
// too large. Both are the same corners in different places, so there is never a moment at which it changes.
// Parts of it can go (states `fade_body`, `fade_tail`, `fade_head`, `eyes`), and its eyes need nothing else of it to be there.
import * as THREE from 'three';
import { Shaper, finish, clamp, lerp, rand, smooth, PI, TAU } from './shapes.js';

const FUR = { tex: 'wolf_fur' };
const mixHex = (a, b, t) => { let c = 0; for (const s of [16, 8, 0]) c |= Math.round(lerp((a >> s) & 255, (b >> s) & 255, t)) << s; return c; };

/** One half-way house. Everything is m(house cat, spirit). */
function shapes(rig, k) {
  const m = (a, b) => lerp(a, b, k), c = (a, b) => mixHex(a, b, k);
  const GREY = c(0x8c7c68, 0xa4a8b4), BACK = c(0x746452, 0xb08468), PALE = c(0xb8a890, 0xe4dcc8), DARK = c(0x54483c, 0x2c2c34), PAW = c(0x9c8c78, 0xb89880);
  const blob = (b, [x, y, z], [rx, ry, rz], color, nu = 8, nv = 5, rot = 0) => b.surf(nu, nv, (u, v) => { const a = u * TAU + PI, e = (v - 0.5) * PI; return [x + Math.sin(a) * Math.cos(e) * rx, y + Math.sin(e) * ry, z + Math.cos(a) * Math.cos(e) * rz + rot * Math.sin(e) * ry]; }, { ...FUR, color, w: 0.25, h: 0.2 });
  const tuft = (b, at, rot, h, r, color) => b.cylinder({ r, rTop: 0.0004, h, sides: 3, at, rot, caps: '', ...FUR, color });

  const body = new Shaper(rig);
  const rings = [[0, -0.06, m(0.082, 0.135), m(0.11, 0.165)], [0.06, -0.06, m(0.094, 0.152), m(0.122, 0.18)], [0.14, m(-0.035, -0.045), m(0.082, 0.14), m(0.1, 0.155)], [0.22, 0, m(0.062, 0.12), m(0.072, 0.12)], [0.28, 0.02, m(0.048, 0.104), m(0.052, 0.095)], [0.33, 0.03, m(0.038, 0.085), m(0.04, 0.075)]];
  body.surf(12, rings.length - 1, (u, v) => { const j = Math.min(v * (rings.length - 1), rings.length - 1.0001), q = Math.floor(j), [y, z, w, d] = rings[q].map((x, n) => lerp(x, rings[q + 1][n], j - q)), a = u * TAU + PI; return [Math.sin(a) * w, y, z + Math.cos(a) * d]; }, { ...FUR, w: 0.5, h: 0.35, color: (u, v) => (Math.cos(u * TAU) < -0.6 ? PALE : Math.round(u * 12 + v * 5) % 3 ? BACK : GREY) });
  for (const s of [-1, 1]) {
    blob(body, [s * m(0.07, 0.12), 0.06, m(-0.01, -0.01)], [m(0.042, 0.066), m(0.07, 0.085), m(0.08, 0.1)], BACK); // haunches
    blob(body, [s * m(0.085, 0.13), 0.016, m(0.06, 0.085)], [m(0.02, 0.036), m(0.016, 0.026), m(0.04, 0.05)], PAW, 6, 4);
    body.tube([[s * m(0.034, 0.062), 0.2, 0.045], [s * m(0.036, 0.066), 0.09, m(0.068, 0.095)], [s * m(0.034, 0.062), 0.012, m(0.075, 0.1)]], () => m(0.018, 0.038), { sides: 6, caps: false, ...FUR, color: c(0x8c7c68, 0xb89c88) });
    blob(body, [s * m(0.034, 0.062), 0.016, m(0.09, 0.122)], [m(0.02, 0.04), m(0.015, 0.027), m(0.028, 0.045)], PAW, 6, 4);
  }
  for (let i = 0; i < 34; i++) { const a = rand(i) * TAU, y = 0.05 + 0.24 * rand(i + 40), j = clamp(y / 0.33 * 5, 0, 4.99), q = Math.floor(j), t = j - q, R = (n) => lerp(rings[q][n], rings[q + 1][n], t); tuft(body, [Math.sin(a) * R(2) * 0.94, y, R(1) + Math.cos(a) * R(3) * 0.94], [2.4 * Math.cos(a), 0, -2.4 * Math.sin(a)], m(0.006, 0.042), m(0.006, 0.016), Math.cos(a) > 0.55 ? PALE : i % 4 ? BACK : GREY); }

  const tail = new Shaper(rig); // round the side and across the feet, in bands
  for (let i = 0; i < 13; i++) { const t = i / 12, a = lerp(PI * 0.93, PI * 0.02, t), R = m(0.15, 0.225), r = m(lerp(0.017, 0.011, t), lerp(0.046, 0.04, t)); blob(tail, [Math.sin(a) * R, r, -0.03 + Math.cos(a) * R * 0.98], [r * 1.35, r, r * 1.35], i > 10 ? DARK : i % 3 === 2 ? c(0x746452, 0x50505c) : c(0x746452, 0xa49c98), 6, 4); }

  const head = new Shaper(rig), W = m(0.05, 0.106), H = m(0.045, 0.063), D = m(0.05, 0.07); // origin at its middle, looking along +Z
  blob(head, [0, 0, 0], [W, H, D], GREY, 10, 7);
  blob(head, [0, m(-0.016, -0.02), D * 0.78], [m(0.021, 0.034), m(0.015, 0.022), m(0.022, 0.024)], PALE, 8, 4); blob(head, [0, m(-0.03, -0.044), D * 0.55], [m(0.014, 0.05), m(0.01, 0.022), m(0.016, 0.03)], PALE, 8, 4); // muzzle and chin
  const f = D * 0.78 + m(0.02, 0.0235);
  head.box({ size: [m(0.009, 0.017), m(0.006, 0.011), 0.008], at: [0, m(-0.013, -0.013), f - 0.003], taper: 1.25, ...FUR, color: c(0x8c5c58, 0xb87468) });
  head.box({ size: [0.0022, m(0.005, 0.009), 0.003], at: [0, m(-0.019, -0.023), f - 0.002], ...FUR, color: 0x3c2c2c });
  for (const s of [-1, 1]) {
    head.box({ size: [m(0.01, 0.022), 0.0026, 0.003], at: [s * m(0.005, 0.0105), m(-0.0205, -0.026), f - m(0.003, 0.005)], rot: [0, s * 0.3, s * m(0.25, -0.28)], ...FUR, color: 0x3c2c2c }); // a mouth that gives nothing away
    head.cylinder({ r: m(0.019, 0.027), rTop: m(0.002, 0.015), h: m(0.046, 0.024), sides: 6, at: [s * m(0.03, 0.078), m(0.03, 0.034), m(-0.006, -0.012)], rot: [m(-0.05, -0.15), 0, -s * m(0.25, 0.75)], caps: 't', ...FUR, color: c(0x7c6c58, 0x8c8c94) }); // ears
    for (let i = 0; i < 6; i++) tuft(head, [s * W * (0.84 - i * 0.05), m(0.006, 0.016) - i * m(0.006, 0.013), m(0.0, 0.012) - i * 0.002], [0.25, 0, -s * lerp(1.7, 2.7, i / 5)], m(0.006, 0.055), m(0.007, 0.024), i % 2 ? GREY : PALE); // cheeks
    for (let i = 0; i < 2; i++) head.box({ size: [m(0.001, 0.036), m(0.001, 0.0055), 0.003], at: [s * (W * 0.66), m(-0.002, 0.0) - i * m(0.008, 0.017), D * (0.76 - i * 0.02)], rot: [0, s * 0.85, -s * 0.5], ...FUR, color: DARK }); // dark lines down from the eyes
    head.box({ size: [m(0.012, 0.036), m(0.001, 0.006), 0.004], at: [s * m(0.02, 0.036), m(0.0, 0.0), D * m(0.9, 0.915)], rot: [0, s * m(0.3, 0.38), s * m(0.1, 0.12)], ...FUR, color: c(0xa89880, 0xf0ece0) }); // pale under them
    head.box({ size: [m(0.014, 0.046), m(0.002, 0.014), m(0.007, 0.014)], at: [s * m(0.02, 0.037), m(0.0175, 0.0185), D * m(0.9, 0.9)], rot: [0.2, s * m(0.3, 0.4), s * m(0.0, 0.17)], ...FUR, color: c(0x6c5c4c, 0x5c5c68) }); // the brow
    for (let i = 0; i < 4; i++) head.box({ size: [m(0.045, 0.085), 0.0011, 0.0011], at: [s * m(0.034, 0.066), m(-0.018, -0.02) - i * 0.005, f - 0.016 - i * 0.002], rot: [0, s * 0.35, -s * (0.05 + i * 0.13)], faces: 'yYzZ', ...FUR, color: 0xfffcf4 });
  }
  for (let i = 0; i < 12; i++) { const x = (rand(i * 3) - 0.5) * 0.07, y = 0.03 + rand(i * 3 + 1) * 0.022, z = Math.sqrt(Math.max(0, 1 - (x / 0.106) ** 2 - (y / 0.063) ** 2)) * D + 0.001; head.box({ size: [m(0.0008, 0.0075), m(0.0008, 0.0065), 0.003], at: [x * m(0.6, 1), y * m(0.72, 1), z * m(0.96, 1) - 0.002], rot: [-0.8, 0, 0], ...FUR, color: c(0x8c7c68, 0x302c30) }); } // the spots on its forehead
  return { body: body.done(), tail: tail.done(), head: head.done() };
}

function eye(rig, k) {
  const m = (a, b) => lerp(a, b, k), b = new Shaper(rig), o = { emissive: 1, fog: 0.3 }, disc = (r, q, z, color) => b.surf(10, 1, (u, v) => [Math.sin(u * TAU) * r * v, Math.cos(u * TAU) * q * v, z - v * 0.0012], { ...o, color, doubleSide: true });
  disc(m(0.0112, 0.0165), m(0.0104, 0.0132), 0, 0x14100c); disc(m(0.0094, 0.014), m(0.0092, 0.0118), 0.0016, mixHex(0x8c9440, 0xb4c070, k)); disc(m(0.0026, 0.0048), m(0.008, 0.0048), 0.0032, 0x0c0c08);
  b.quad({ size: [0.0028, 0.0028], at: [0.004, 0.0045, 0.0045], color: 0xffffff, ...o });
  return b.build();
}

const meshes = (g) => { const l = []; g.traverse((m) => { if (m.isMesh) l.push(m); }); return l; };
const SCALE = [1.25, 3.7]; // times 40 cm

export function spirit_cat(rig, { morph = 0 } = {}) {
  const from = shapes(rig, 0), to = shapes(rig, 1), g = new THREE.Group(), pairs = [], parts = {};
  const pair = (a, b) => meshes(a).forEach((mesh, i) => {
    const other = meshes(b)[i]; mesh.geometry.setIndex(other.geometry.index); mesh.frustumCulled = false;
    pairs.push({ mesh, a: {}, b: {} }); const p = pairs.at(-1);
    for (const n of ['position', 'normal', 'color']) { p.a[n] = mesh.geometry.attributes[n].array.slice(); p.b[n] = other.geometry.attributes[n].array; }
  });
  for (const n of ['body', 'tail', 'head']) { pair(from[n], to[n]); parts[n] = from[n]; }
  const neck = new THREE.Group(), eyes = new THREE.Group(), lids = []; g.name = 'spirit_cat'; neck.add(parts.head, eyes); g.add(parts.body, parts.tail, neck); parts.eyes = eyes;
  for (const s of [-1, 1]) { const a = eye(rig, 0); pair(a, eye(rig, 1)); a.userData.s = s; lids.push(a); eyes.add(a); }

  const st = { k: -1, open: 1, blink: 3, look: 0, tilt: 0, goal: 0, up: 0 };
  const shape = (k) => {
    if (Math.abs(k - st.k) < 1e-4) return; st.k = k;
    for (const { mesh, a, b } of pairs) for (const n in a) { const at = mesh.geometry.attributes[n], out = at.array, x = a[n], y = b[n]; for (let i = 0; i < out.length; i++) out[i] = x[i] + (y[i] - x[i]) * k; at.needsUpdate = true; }
    g.scale.setScalar(lerp(SCALE[0], SCALE[1], k)); neck.position.set(0, lerp(0.365, 0.365, k), lerp(0.045, 0.07, k));
    for (const e of lids) { const s = e.userData.s; e.position.set(s * lerp(0.0195, 0.0365, k), lerp(0.008, 0.0125, k), lerp(0.0462, 0.0685, k)); e.rotation.set(0, s * lerp(0.35, 0.38, k), 0); }
  };
  shape(morph);
  const fade = (part, v) => { for (const m of meshes(parts[part])) { m.material.uniforms.uFade.value = v; m.visible = v < 1; } };
  finish(g, {
    parts,
    states: {
      morph: (v) => shape(smooth(0, 1, v)), eyes: (v) => { st.open = clamp(v); }, look: (v) => { st.goal = clamp(v, -0.9, 0.9); }, raise: (v) => { st.up = clamp(v, -0.4, 0.4); },
      fade_body: (v) => fade('body', v), fade_tail: (v) => fade('tail', v), fade_head: (v) => fade('head', v),
    },
    update(dt, t) {
      st.look += (st.goal - st.look) * (1 - Math.exp(-dt * 1.6)); st.tilt += (st.up - st.tilt) * (1 - Math.exp(-dt * 1.6));
      neck.rotation.set(-st.tilt + 0.02 * Math.sin(t * 0.7), st.look, 0.03 * Math.sin(t * 0.43));
      st.blink -= dt; if (st.blink < -0.5) st.blink = 4 + rand(Math.floor(t * 7)) * 5; // slowly: it means well
      const shut = st.blink < 0 ? Math.sin((-st.blink / 0.5) * PI) : 0, open = Math.max(0, st.open * (1 - shut)); for (const e of lids) { e.scale.y = Math.max(0.02, open); e.visible = open > 0.03; }
      parts.body.scale.set(1 + 0.008 * Math.sin(t * 1.5), 1, 1 + 0.01 * Math.sin(t * 1.5));
    },
  });
  return g;
}
