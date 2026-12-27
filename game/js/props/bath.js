// The toilet.
import { Shaper, finish, rounded, lerp, PI, TAU } from './shapes.js';

export function toilet(rig) {
  const b = new Shaper(rig), P = 'porcelain', zb = -0.33;
  // foot and bowl
  const ov = (sx, sz, y, cz) => (u) => { const a = u * TAU; return [Math.sin(a) * sx, y, cz + Math.cos(a) * sz * (Math.cos(a) < 0 ? 0.85 : 1)]; };
  const rs = [ov(0.115, 0.2, 0, -0.02), ov(0.105, 0.17, 0.08, -0.02), ov(0.11, 0.16, 0.2, 0.02), ov(0.175, 0.235, 0.35, 0.07), ov(0.19, 0.25, 0.39, 0.08)];
  b.surf(14, 4, (u, v) => { const f = v * 4, j = Math.min(3, Math.floor(f)), t = f - j, p = rs[j](u), q = rs[j + 1](u); return p.map((x, i) => lerp(x, q[i], t)); }, { w: 1, h: 0.45, tex: P, shade: (p, u, v) => 0.8 + 0.2 * v });
  // seat down; lid up against the tank, in a shaggy cover
  b.surf(14, 1, (u, v) => ov(0.2, 0.26, 0.392 + v * 0.026, 0.078)(u), { w: 1, h: 0.03, color: 0xe8e0d0 });
  const N = 14; for (let i = 0; i < N; i++) { const a = ov(0.198, 0.258, 0.418, 0.078), c = ov(0.115, 0.165, 0.416, 0.085); b.face([a(i / N), a((i + 1) / N), c((i + 1) / N), c(i / N)], { w: 0.1, h: 0.1, color: 0xf4ecdc }); }
  b.surf(N, 1, (u, v) => ov(0.115 - v * 0.03, 0.165 - v * 0.05, 0.416 - v * 0.1, 0.085)(u), { w: 1, h: 0.1, color: 0xd0d8d4, shade: (p, u, v) => 1 - v * 0.35 });
  b.poly(Array.from({ length: N }, (_, i) => ov(0.085, 0.115, 0.317, 0.085)(i / N)), { color: 0x9cb8bc });
  const lid = Array.from({ length: 10 }, (_, i) => { const a = (i / 9) * PI; return [Math.cos(a) * 0.19, 0.2 + Math.sin(a) * 0.19]; });
  b.extrude([[-0.15, 0], [0.15, 0], ...lid], 0.045, { at: [0, 0.425, -0.135], rot: [-0.1, 0, 0], tex: 'towel', color: 0xc88890, caps: 'fb', side: { color: 0xb07880 } });
  // tank, lid, flush lever, a box of tissues
  b.box({ size: [0.4, 0.33, 0.17], at: [0, 0.4, zb + 0.09], tex: P, color: 0xf4eee6, faces: 'xXzZy' });
  b.extrude(rounded(0.42, 0.19, 0.03), 0.035, { at: [0, 0.747, zb + 0.095], rot: [-PI / 2, 0, 0], tex: P, caps: 'fb', color: 0xfffaf4 });
  b.box({ size: [0.075, 0.018, 0.016], at: [-0.125, 0.665, zb + 0.187], rot: [0, 0, -0.12], color: 0xc8ccc8 });
  b.box({ size: [0.16, 0.08, 0.11], at: [0.06, 0.765, zb + 0.095], rot: [0, 0.12, 0], color: 0x8cb0a8 }); b.lathe([[0.03, 0], [0.035, 0.035], [0.0, 0.065]], { sides: 5, at: [0.06, 0.845, zb + 0.095], rot: [0.1, 0.4, 0.2], color: 0xf4f0e8, round: false });
  b.box({ size: [0.2, 0.36, 0.14], at: [0, 0.03, zb + 0.09], tex: P, color: 0xd8d0c8, faces: 'xXz' });
  return finish(b.done({ ground: 0.2, name: 'toilet' }));
}

