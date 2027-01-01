// The tap, and the glass that stands beside it.
import { Shaper, finish, rounded, lerp, smooth, rand, PI } from './shapes.js';

const SINK = { x0: -0.3, x1: 0.3, z0: -0.12, z1: 0.22, depth: 0.17 };

export function faucet(rig, { on = false, small = false, old = false } = {}) {
  const reach = small ? 0.135 : old ? 0.17 : 0.225, rise = small ? 0.1 : old ? 0.16 : 0.24, drop = small ? 0.115 : SINK.depth - 0.002, chrome = old ? 0x8c8c86 : 0xc8ccc8, tapX = small ? 0.075 : old ? 0.085 : 0.11, top = old ? 0.115 : 0.058;
  const b = new Shaper(rig);
  b.extrude(rounded(tapX * 2 + 0.07, 0.055, 0.02), 0.022 + (small ? 0.02 : 0), { at: [0, 0.011 + (small ? 0.01 : 0), 0], rot: [-PI / 2, 0, 0], color: chrome, cap: { color: old ? 0x74746e : 0xe4e6e0 } });
  // spout: a swan neck in the kitchen, a stubby curve in the bathroom
  const pts = [], n = small ? 4 : 7;
  pts.push([0, 0.01, 0]);
  for (let i = 0; i <= n; i++) { const a = PI - (i / n) * PI * (small ? 0.72 : 0.94); pts.push([0, rise - reach / 2 + (Math.sin(a) * reach) / 2 * (small ? 0.75 : 1), reach / 2 + (Math.cos(a) * reach) / 2]); }
  b.tube(pts, (t) => (small ? 0.014 : 0.0135) * lerp(1.15, 0.92, t), { sides: 6, color: chrome, shade: (p) => 0.72 + 0.4 * Math.abs(Math.sin(p.y * 40 + p.z * 25)) });
  const tip = pts.at(-1);
  b.lathe([[0.015, -0.022], [0.015, 0.004]], { sides: 6, at: tip, color: 0xa4a8a4 });
  const tap = (c, at) => { // four-armed cross with a coloured button
    c.lathe([[0.017, 0], [0.012, 0.02], [0.012, 0.04]], { sides: 6, at, color: chrome });
  };
  if (old) { // two posts, a bar between them, and levers gone dull with other people's hands
    for (const s of [-1, 1]) b.lathe([[0.02, 0], [0.013, 0.015], [0.013, 0.05], [0.021, 0.062], [0.021, 0.095], [0.013, 0.112]], { sides: 7, at: [s * tapX, 0.02, 0], color: chrome });
    b.tube([[-tapX, 0.08, 0], [0, 0.074, 0.004], [tapX, 0.08, 0]], 0.014, { sides: 6, color: 0x787872 });
  } else { tap(b, [-tapX, 0.02, 0]); tap(b, [tapX, 0.02, 0]); }
  const cross = (c, at, dot) => { for (const a of [0, PI / 2]) c.box({ size: [0.076 * (small ? 0.85 : 1), 0.013, 0.017], at, rot: [0, a, 0], color: 0xdcded8, faces: 'xXYyzZ' }); c.lathe([[0.014, 0.0], [0.013, 0.017], [0, 0.019, dot]], { sides: 7, at, color: 0xe4e6e0 }); };
  const lever = (c, at, dot, s) => { c.lathe([[0.017, 0], [0.019, 0.014], [0, 0.02, dot]], { sides: 7, at, color: 0x4c4c4a }); c.tube([[at[0], at[1] + 0.01, at[2]], [at[0] + s * 0.03, at[1] + 0.02, at[2] + 0.012], [at[0] + s * 0.062, at[1] + 0.042, at[2] + 0.02]], (t) => lerp(0.008, 0.011, t), { sides: 5, color: 0x3c3c3c }); };
  const grip = old ? lever : cross;
  grip(b, [-tapX, top, 0], old ? 0x7c3830 : 0xb85040, -1);
  const g = b.done({ name: 'faucet' });
  const h = new Shaper(rig); grip(h, [0, 0, 0], old ? 0x3c5478 : 0x4c70a8, 1);
  const handle = h.done(); handle.position.set(tapX, top, 0); g.add(handle);

  const y1 = tip[1] - 0.02, len = y1 + drop, z = tip[2];
  const w = new Shaper(rig);
  w.lathe([[0.008, -len], [0.0085, -len * 0.5], [0.0125, 0]].map(([r, y]) => [r * lerp(1, 0.8, small ? 1 : 0), y]), { sides: 5, tex: 'water', emissive: 0.45, opacity: 0.72, color: 0xe4f4ff, scroll: [0, 3.2] });
  const stream = w.build(); stream.position.set(0, y1, z); g.add(stream);
  const s = new Shaper(rig); // where it lands
  s.lathe([[0.012, 0.01], [0.055, 0.002], [0.075, 0.0]].reverse(), { sides: 9, color: 0xdcecf0, emissive: 0.45, opacity: 0.4 });
  const splash = s.build(); splash.position.set(0, -drop + 0.004, z); g.add(splash);
  const q = new Shaper(rig);
  q.lathe([[0, -0.014], [0.0085, -0.003], [0.005, 0.008], [0, 0.017]], { sides: 5, emissive: 0.5, color: 0xdceef8 });
  const bead = q.build(); g.add(bead);

  const st = { running: !!on, flow: on ? 1 : 0, turn: on ? 1 : 0, drip: Infinity, falling: -1, ring: 9, end: -drop };
  const su = stream.children[0].material.uniforms, pu = splash.children[0].material.uniforms;
  const pose = (t) => {
    handle.rotation.y = -st.turn * 2.3; handle.position.y = top + st.turn * 0.006;
    stream.visible = st.flow > 0.01;
    if (stream.visible) { const a = Math.sin(t * 7.3) * 0.6 + Math.sin(t * 12.1) * 0.4; stream.scale.set(lerp(0.25, 1, st.flow) * (1 + a * 0.06), (y1 - st.end) / len, lerp(0.25, 1, st.flow) * (1 - a * 0.06)); stream.rotation.x = -0.012 - a * 0.006; stream.rotation.z = Math.sin(t * 5.1) * 0.006; su.uOpacity.value = 0.72 * smooth(0, 0.3, st.flow); }
    splash.position.y = st.end + 0.004;
    const r = st.ring < 0.5 ? st.ring / 0.5 : -1;
    splash.visible = st.flow > 0.05 || r >= 0;
    if (st.flow > 0.05) { const p = (1 + 0.16 * Math.sin(t * 17) + 0.1 * Math.sin(t * 29)) * (st.end > -drop ? 0.3 : 1); splash.scale.set(p * st.flow, 1 + p * 0.5, p * st.flow); pu.uOpacity.value = 0.4; } else if (r >= 0) { splash.scale.set(0.15 + r * 0.6, 0.3, 0.15 + r * 0.6); pu.uOpacity.value = 0.5 * (1 - r); }
    if (st.falling >= 0) { bead.visible = true; bead.position.set(0, y1 - 0.02 - 4.9 * st.falling * st.falling, z); bead.scale.setScalar(1); } else { const swell = st.drip < 1.6 ? 1 - st.drip / 1.6 : 0; bead.visible = !st.running && swell > 0.02; bead.position.set(0, y1 - 0.004 - swell * 0.014, z); bead.scale.setScalar(0.3 + swell * 0.7); }
  };
  pose(0);
  return finish(g, {
    states: {
      on: (v) => { if (!!v === st.running) return; st.running = !!v; st.drip = st.running ? Infinity : 1.4; st.falling = -1; },
      catch: (y) => { st.end = y ?? -drop; }, // the water lands this high (metres from the origin), in something held under it; null: in the sink
    },
    parts: { handle, stream },
    update(dt, t) {
      const to = st.running ? 1 : 0;
      st.turn += (to - st.turn) * (1 - Math.exp(-dt / 0.16)); if (Math.abs(to - st.turn) < 0.002) st.turn = to;
      st.flow += (to - st.flow) * (1 - Math.exp(-dt / (st.running ? 0.1 : 0.22))); if (Math.abs(to - st.flow) < 0.01) st.flow = to;
      st.ring += dt;
      if (st.falling >= 0) { st.falling += dt; if (4.9 * st.falling * st.falling > y1 - st.end - 0.03) { st.falling = -1; st.ring = 0; st.drip = 2.6 + rand(Math.floor(t * 10)) * 1.3; } } else if (st.drip < 1e6 && !st.running) { st.drip -= dt; if (st.drip <= 0) { st.falling = 0; } }
      pose(t);
    },
  });
}

export const GLASS = { height: 0.1, floor: 0.008 };

/** A plain drinking glass, standing on y = 0. fill: 0 to 1, how much of its height is water. */
export function drinking_glass(rig) {
  const b = new Shaper(rig), h = GLASS.height, clear = { opacity: 0.34, transparent: true, emissive: 0.2, color: 0xccdce0 };
  b.lathe([[0.029, 0.002], [0.032, h * 0.5], [0.035, h]], { sides: 10, doubleSide: true, ...clear });
  b.lathe([[0, 0.002], [0.029, 0.002], [0.029, GLASS.floor], [0, GLASS.floor]], { sides: 10, ...clear, opacity: 0.5 }); // the thick bottom
  b.lathe([[0.0345, h - 0.003], [0.036, h - 0.001], [0.0345, h + 0.001]], { sides: 10, ...clear, opacity: 0.75, color: 0xf0f8f8 }); // and the rim, which catches the light
  const g = b.done({ name: 'drinking_glass' });
  const w = new Shaper(rig); w.lathe([[0.0275, 0], [0.0275, h], [0, h, 0xe8f8ff]], { sides: 10, opacity: 0.55, transparent: true, emissive: 0.25, color: 0xa8ccd8 });
  const water = w.build(); water.position.y = GLASS.floor; water.visible = false; g.add(water);
  for (const o of g.children) o.traverse((m) => { if (m.isMesh) m.renderOrder = 2; }); water.traverse((m) => { if (m.isMesh) m.renderOrder = 1; }); // what is in it first, then the glass round it
  return finish(g, { states: { fill: (v) => { water.visible = v > 0.005; water.scale.y = Math.max(0.01, v); } }, parts: { water } });
}
