// What is the player looking at? Forgiving, so it works with a thumb stick at 427x240.

/** Distance along the ray to an axis-aligned box, or Infinity. Inside the box counts as 0. */
export function rayBox(o, d, b) {
  let t0 = 0, t1 = Infinity;
  for (const k of ['x', 'y', 'z']) {
    if (Math.abs(d[k]) < 1e-8) { if (o[k] < b.min[k] || o[k] > b.max[k]) return Infinity; continue; }
    let a = (b.min[k] - o[k]) / d[k], c = (b.max[k] - o[k]) / d[k];
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
}

/** True if a wall (2D collider, full height) lies between two points. */
export function blocked(o, p, walls) {
  const dx = p.x - o.x, dz = p.z - o.z;
  for (const w of walls) {
    let t0 = 0, t1 = 1, hit = true;
    for (const [s, v, lo, hi] of [[o.x, dx, w.minX, w.maxX], [o.z, dz, w.minZ, w.maxZ]]) {
      if (Math.abs(v) < 1e-8) { if (s < lo || s > hi) { hit = false; break; } continue; }
      let a = (lo - s) / v, c = (hi - s) / v;
      if (a > c) [a, c] = [c, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
      if (t0 > t1) { hit = false; break; }
    }
    if (hit && t0 < 0.97) return true;
  }
  return false;
}

/** The point between `a` and `b` that a ray passes closest to, written to `out`: where to take hold of something that slides. */
export function nearestOnPath(o, d, a, b, out) {
  const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, wx = a.x - o.x, wy = a.y - o.y, wz = a.z - o.z;
  const uu = ux * ux + uy * uy + uz * uz, ud = ux * d.x + uy * d.y + uz * d.z, uw = ux * wx + uy * wy + uz * wz, dw = d.x * wx + d.y * wy + d.z * wz, det = uu - ud * ud;
  const t = det < 1e-9 ? 0 : Math.min(1, Math.max(0, (ud * dw - uw) / det));
  out.x = a.x + ux * t; out.y = a.y + uy * t; out.z = a.z + uz * t;
  return out;
}

/** Which of two places a ray passes closest to, written to `out`: something that is taken from one to the other can be used at both. */
export function nearestOfTwo(o, d, a, b, out) {
  const off = (p) => { const x = p.x - o.x, y = p.y - o.y, z = p.z - o.z; return (x * d.x + y * d.y + z * d.z) / (Math.hypot(x, y, z) || 1); }, p = off(a) > off(b) ? a : b;
  out.x = p.x; out.y = p.y; out.z = p.z;
  return out;
}

/**
 * @param targets [{ box: {min, max}, center, range?, priority? }]
 * Small things win over the big things they sit on: among everything the (padded) ray hits, take the one whose
 * centre is closest to the crosshair, with a bonus for higher priority.
 */
export function pickTarget(origin, dir, targets, { range = 1.9, pad = 0.07 } = {}) {
  let best = null, bestScore = Infinity;
  const box = { min: {}, max: {} };
  for (const t of targets) {
    if (t.enabled === false) continue;
    for (const k of ['x', 'y', 'z']) { box.min[k] = t.box.min[k] - pad; box.max[k] = t.box.max[k] + pad; }
    const dist = rayBox(origin, dir, box);
    if (dist > (t.range ?? range)) continue;
    const vx = t.center.x - origin.x, vy = t.center.y - origin.y, vz = t.center.z - origin.z, len = Math.hypot(vx, vy, vz) || 1;
    const angle = Math.acos(Math.min(1, Math.max(-1, (vx * dir.x + vy * dir.y + vz * dir.z) / len)));
    const score = angle - (t.priority ?? 0) * 0.6;
    if (score < bestScore) { best = t; bestScore = score; }
  }
  return best;
}
