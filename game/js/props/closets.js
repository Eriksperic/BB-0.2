// Closets set into a wall, with doors that swing open where you stand. Origin on the floor, in the wall's face, front toward +Z: everything
// behind the doors has z below 0, where layout.js leaves an opening for it (`closets`).
import * as THREE from 'three';
import { Shaper, finish, PI } from './shapes.js';
import { DOOR } from '../house/layout.js';
import { doorFrame, doorHandle } from '../house/parts.js';

const WHITE = 0xeceae2, TOP = 2.3, box = (b, w, h, d, x, y, z, color, o = {}) => b.box({ size: [w, h, d], at: [x, y, z], faces: 'xXYyZz', color, ...o });

/** Walls, floor and ceiling of what is behind the opening, seen from inside. */
function inside(b, { w, floor, depth, wall, boards }) {
  const x = w / 2, h = TOP - floor, o = { tex: wall, uv: 'tile' }, dark = (p) => 0.78 + 0.22 * Math.min(1, 1 + p.z / depth);
  b.face([[-x, floor, -depth], [x, floor, -depth], [x, TOP, -depth], [-x, TOP, -depth]], { w, h, seg: [2, 5], shade: dark, ...o });
  b.face([[-x, floor, 0], [-x, floor, -depth], [-x, TOP, -depth], [-x, TOP, 0]], { w: depth, h, seg: [2, 5], shade: dark, ...o }); b.face([[x, floor, -depth], [x, floor, 0], [x, TOP, 0], [x, TOP, -depth]], { w: depth, h, seg: [2, 5], shade: dark, ...o });
  b.face([[-x, floor, 0], [x, floor, 0], [x, floor, -depth], [-x, floor, -depth]], { w, h: depth, seg: [2, 2], shade: dark, ...boards }); b.face([[-x, TOP, -depth], [x, TOP, -depth], [x, TOP, 0], [-x, TOP, 0]], { w, h: depth, seg: [2, 2], shade: () => 0.7, ...o });
}
/** A board from side to side on two battens. */
const shelf = (b, w, y, depth, deep, T, color = 0xf0d8ac) => { box(b, w - 0.004, T, deep, 0, y, -depth + deep / 2 + 0.002, color, { tex: 'pine_boards' }); for (const s of [-1, 1]) box(b, 0.02, 0.04, deep - 0.03, s * (w / 2 - 0.0105), y - 0.04, -depth + deep / 2, 0xdcc094, { tex: 'pine_boards' }); };

/** Hangs `leaves` ([group, how far it turns]) in one part called `door`, whose middle is the middle of the opening. */
function hung(g, rig, leaves) {
  const door = new THREE.Group(); door.name = 'door'; door.position.y = 1; g.add(door); for (const [leaf] of leaves) { leaf.position.y -= 1; door.add(leaf); }
  return finish(g, { parts: { door }, states: { door: (v) => { v = Math.min(1, Math.max(0, +v || 0)); for (const [leaf, turn] of leaves) leaf.rotation.y = v * turn; } } });
}

/** The closet of the smaller bedroom: a proper door, hinged on the right, and one thick board above your head. The table stops the door. */
export function white_closet(rig, { width = 0.75, inner = 0.82, depth = 0.38, turn = 0.5 } = {}) {
  const b = new Shaper(rig), T = 0.036, w = width - 0.008, h = DOOR.height - 0.012; doorFrame(b, null, { color: 0xe8dfc8, width }); inside(b, { w: inner, floor: 0, depth, wall: 'wallpaper_plain', boards: { tex: 'pine_floor', uv: 'tile' } }); shelf(b, inner, 1.86, depth, depth - 0.09, 0.028);
  const l = new Shaper(rig), m = Shaper.matrix([-w / 2, 0.012, 0], [0, 0, 0]), back = Shaper.matrix([-w / 2, 0.012, -T], [0, PI, 0]); for (const matrix of [m, back]) l.quad({ size: [w, h], at: [0, h / 2, 0], seg: [3, 6], tex: 'door_old', matrix });
  l.box({ size: [w, h, T], at: [0, 0, -T / 2], faces: 'xXYy', color: 0xe4dccc, matrix: m }); doorHandle(l, 'closet', { matrix: m, z: 0, side: -1, width: w }); doorHandle(l, 'closet', { matrix: back, z: 0, side: 1, width: w });
  const leaf = l.done({ name: 'leaf' }); leaf.position.set(w / 2, 0, -0.012); return hung(b.done({ name: 'white_closet' }), rig, [[leaf, turn]]);
}

/**
 * A closet of the bigger bedroom: one thin door that a magnet keeps shut. It closes against a smooth white baseboard, and what is inside
 * stands on a floor as high as that. `hinge`: 'left' or 'right', seen from the room. `rail`: something to hang clothes on. `shelves`: heights.
 */
export function thin_closet(rig, { width = 0.62, inner = 0.74, depth = 0.78, base = 0.16, hinge = 'left', rail = false, shelves = [1.86], turn = 1.5 } = {}) {
  const b = new Shaper(rig), h1 = 2.1, x = width / 2, C = 0xe8cc98, s = hinge === 'right' ? 1 : -1;
  inside(b, { w: inner, floor: base - 0.012, depth, wall: 'wallpaper_plain', boards: { color: 0xd8d0c0 } }); for (const y of shelves) shelf(b, inner, y, depth, depth - (shelves.length > 1 ? 0.06 : 0.12), 0.02, 0xf0e4cc);
  if (rail) { b.tube([[-inner / 2, 1.72, -depth / 2], [inner / 2, 1.72, -depth / 2]], 0.013, { sides: 6, caps: false, color: 0xb4b4b0 }); for (const [X, r] of [[-0.18, 0.1], [-0.1, -0.15], [0.21, 0.3]]) { const m = Shaper.matrix([X, 1.72, -depth / 2], [0, PI / 2 + r, 0]); b.tube([[0, 0.02, 0], [0.022, 0.0, 0], [0, -0.04, 0]], 0.004, { sides: 3, color: 0xa0a0a0, matrix: m }); b.tube([[-0.19, -0.13, 0], [0, -0.045, 0], [0.19, -0.13, 0], [-0.19, -0.13, 0]], 0.007, { sides: 4, color: 0xb08050, matrix: m }); } }
  // the baseboard, the rest of the frame, and the magnet under the top of it
  box(b, inner + 0.03, base, 0.018, 0, 0, 0.0095, WHITE, { faces: 'xXYZ', seg: 0.2 }); for (const s of [-1, 1]) box(b, 0.042, h1 - base + 0.04, 0.04, s * (x + 0.02), base, -0.002, WHITE); box(b, width, 0.042, 0.04, 0, h1 - 0.002, -0.002, WHITE);
  box(b, 0.05, 0.016, 0.03, -s * (x - 0.05), h1 - 0.018, -0.022, 0x2c2c30);
  const l = new Shaper(rig), w = width - 0.006, H = h1 - base + 0.01, m = Shaper.matrix([(-s * width) / 2, base - 0.012, 0]); box(l, w, H, 0.016, 0, 0, 0.008, C, { matrix: m, seg: 0.35 });
  for (const [y, k] of [[0.09, 0.72], [0.93, 0.93]]) { const W = w - 0.17, wide = 0.013; // a raised moulding round each panel: a dark line and a light one side by side, so that nothing lies on top of anything
    for (const t of [0, 1]) for (const [q, color] of [[0, 0xa8844c], [1, 0xf4dcac]]) { const o = { color, matrix: m }; l.quad({ size: [W, wide], at: [0, y + t * k + (q - 0.5) * wide, 0.024], ...o }); l.quad({ size: [wide, k - wide * 2], at: [(t - 0.5) * W + (q - 0.5) * wide, y + k / 2, 0.024], ...o }); } }
  const X = -s * (w / 2 - 0.045), grip = (y) => [X, y, 0.044]; l.tube([[X, 0.806, 0.018], grip(0.812), grip(0.872), grip(0.932), [X, 0.938, 0.018]], 0.0095, { sides: 5, color: 0xb87858, matrix: m }); // a loop of pinkish wood
  box(l, 0.02, 0.03, 0.003, -s * (w / 2 - 0.05), H - 0.045, -0.002, 0xb8bcc0, { matrix: m }); // and the plate the magnet holds
  const leaf = l.done({ name: 'leaf' }); leaf.position.set(s * x, 0, 0.02);
  return hung(b.done({ name: 'thin_closet' }), rig, [[leaf, s * turn]]);
}
