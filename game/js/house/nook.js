// The room under the cellar stair: a short way in, then left, in under the steps. Its ceiling is the stair itself seen from below,
// so it is worked out from the same numbers. Its floor is at 0 here; in the house it is level with the rest of the cellar.
import { cellarPlan } from './cellar.js';
import { cuts, liner, plane, SINK } from './shell.js';

const DARK = 0x4a3c30, THICK = 0.04, HALF = Math.PI / 2, WOOD = { w: 1, h: 1, tex: 'pine_boards' };
const fall = (d, k, reach) => { const t = Math.min(1, Math.max(0, 1 - d / reach)); return 1 - k * t * t; };

export function nookWalls({ rooms, headroom }) {
  const [[ex0, ex1, ez0], [x0, x1, z0, z1]] = rooms.map((r) => r.bounds), T = 0.6, box = (id, minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ, id });
  return [
    box('wall_W', x0 - T, x0, ez0 - T, z1 + T), box('wall_S', x0 - T, x1 + T, z1, z1 + T), box('wall_E', x1, x1 + T, z0 - T, z1 + T),
    box('wall_N', ex0 - T, ex1 + T, ez0 - T, ez0), box('wall_in', ex1, x1 + T, ez0 - T, z0),
    { ...box('low', headroom, x1, z0, z1), low: true }, // too low to walk in under, but not too low to reach
  ];
}

export function buildNook(b, room, layout, openings) {
  const { cx, cz, drop, first, turn, up, a, from } = cellarPlan(layout.nook), [x0, x1, z0, z1] = room.bounds, h = room.height, tex = room.wall, m = 1.2, way = layout.rooms.indexOf(room) === 0;
  const other = layout.rooms[way ? 1 : 0], shade = (q) => fall(q.y, 0.3, 0.5) * fall(h - q.y, 0.25, 0.6);
  const upright = (ax, az, bx, bz, y0, y1, hole = null) => { // left to right as seen from inside
    const L = Math.hypot(bx - ax, bz - az), us = cuts(0, L, hole ? [hole.u0, hole.u1] : []), ys = cuts(y0, y1, hole ? [hole.y1] : []), P = (u, y) => [ax + ((bx - ax) * u) / L, y, az + ((bz - az) * u) / L];
    for (let i = 0; i + 1 < us.length; i++) for (let j = 0; j + 1 < ys.length; j++) {
      const u = (us[i] + us[i + 1]) / 2; if (hole && u > hole.u0 && u < hole.u1 && ys[j] < hole.y1 - 1e-6) continue;
      b.face([P(us[i], ys[j]), P(us[i + 1], ys[j]), P(us[i + 1], ys[j + 1]), P(us[i], ys[j + 1])], { w: 1, h: 1, tex, shade, uvRect: [us[i] / m, ys[j] / m, us[i + 1] / m, ys[j + 1] / m] });
    }
  };
  const joint = cuts(layout.rooms[0].bounds[0], layout.rooms[0].bounds[1]), xs = way ? joint : cuts(x0, x1, joint), zs = cuts(z0, z1), dim = (q) => 0.62 + 0.38 * fall(Math.min(q.x - x0, x1 - q.x), 0.6, 0.4);
  liner(b, room, [way ? 'S' : 'N'], DARK); // wall, steps and floor all have joints of their own: what shows through a crack is this
  plane(b, { xs, zs, y: 0, up: true, tex: room.floor, shade: dim });
  if (way) {
    const door = openings.find((o) => o.side === 'N');
    upright(x0, z0, x1, z0, -SINK, h, { u0: door.u0 - x0, u1: door.u1 - x0, y1: door.y1 }); upright(x1, z0, x1, z1, -SINK, h); upright(x0, z1, x0, z0, -SINK, h);
    plane(b, { xs, zs, y: h, up: false, tex: room.ceiling, shade: () => 0.8 });
    return;
  }
  const ex1 = other.bounds[1], back = z0 - 0.02;
  b.face([[ex1 + 0.02, -0.2, back], [x1 + 0.2, -0.2, back], [x1 + 0.2, h + 0.2, back], [ex1 + 0.02, h + 0.2, back]], { w: 1, h: 1, tex: 'baseboard', color: DARK, uvRect: [0, 0.4, 1, 0.6] });
  upright(x0, z1, x0, z0, -SINK, h); upright(x1, z1, x0, z1, -SINK, h); upright(x1, z0, x1, z1, -SINK, h); upright(ex1, z0, x1, z0, -SINK, h);
  upright(x0, z0, ex1, z0, other.height, h); // over the way in
  // the landing, then each step from below: the underside of its tread, and the back of the riser in front of it
  const under = (n) => drop - up * n - THICK, tread = (n, pts) => { const y = under(n), p = pts.map(([x, z]) => [x, y, z]); b.face(p.length === 3 ? [p[0], p[1], p[2], p[0]] : p, { ...WOOD, color: 0xc88c54, uvRect: [0, 0, 0.6, 0.8], shade: () => 0.75 }); };
  const riser = (n, p, q) => b.face([[p[0], under(n + 1), p[1]], [q[0], under(n + 1), q[1]], [q[0], under(n), q[1]], [p[0], under(n), p[1]]], { ...WOOD, color: 0xe0a060, uvRect: [0.2, 0, 0.45, 0.8], shade: (p2, s, t) => 0.7 + 0.25 * t });
  plane(b, { xs: cuts(x0, from), zs, y: h, up: false, tex: room.ceiling, shade: () => 0.8 });
  b.face([[from, under(1), z0], [from, under(1), z1], [from, h, z1], [from, h, z0]], { ...WOOD, color: 0xb07c48, uvRect: [0.2, 0, 0.45, 0.8] });
  for (let i = 1; i < first; i++) { const l = from + a * (i - 1), r = from + a * i; tread(i, [[l, z0], [r, z0], [r, z1], [l, z1]]); riser(i, [r, z0], [r, z1]); }
  const X = x1 - cx, Z = z1 - cz, corner = Math.atan2(X, Z), rim = (t) => { const s = Math.sin(t), k = Math.cos(t), r = Math.min(s > 1e-9 ? X / s : 1e9, k > 1e-9 ? Z / k : 1e9); return [cx + s * r, cz + k * r]; };
  for (let i = 0; i < turn; i++) {
    const t0 = (i / turn) * HALF, t1 = ((i + 1) / turn) * HALF, P = rim(t0), Q = rim(t1), over = t0 < corner - 1e-6 && t1 > corner + 1e-6;
    tread(first + i, over ? [[cx, cz], Q, [x1, z1], P] : [[cx, cz], Q, P]); if (i + 1 < turn) riser(first + i, [cx, cz], Q);
  }
}
