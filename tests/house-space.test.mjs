import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DOOR, LAYOUT, doorSpawn, propFootprint } from '../game/js/house/layout.js';
import { buildSpace } from '../game/js/house/space.js';
import { slide } from '../game/js/house/collide.js';

const R = 0.28, IDS = Object.keys(LAYOUT);
const spaces = Object.fromEntries(IDS.map((id) => [id, buildSpace(id)]));
const near = (a, b, eps = 1e-6, msg = '') => assert.ok(Math.abs(a - b) < eps, `${msg} ${a} is not ${b}`);
const distance = (x, z, b) => Math.hypot(Math.max(b.minX - x, 0, x - b.maxX), Math.max(b.minZ - z, 0, z - b.maxZ));
const free = (s, x, z) => s.colliders.every((b) => distance(x, z, b) >= R - 1e-3);
function rng(seed) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const starts = (id) => [...spaces[id].doors.map((d) => ({ name: d.id, pos: d.spawn.pos })), ...Object.entries(LAYOUT[id].spawns).map(([name, s]) => ({ name, pos: s.pos }))];

/** Flood fill on a grid, moving only by slide(). Returns the set of reached cells. */
function flood(s, from, step = 0.1) {
  const key = (i, j) => `${i},${j}`, seen = new Map(), queue = [[0, 0]];
  const at = (i, j) => ({ x: from[0] + i * step, z: from[2] + j * step });
  seen.set(key(0, 0), at(0, 0));
  while (queue.length) {
    const [i, j] = queue.pop(), p = at(i, j);
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + di, j + dj); if (seen.has(k)) continue;
      const q = at(i + di, j + dj), r = slide(p, q.x - p.x, q.z - p.z, s.colliders, R);
      if (Math.hypot(r.x - q.x, r.z - q.z) < 1e-3) { seen.set(k, q); queue.push([i + di, j + dj]); }
    }
  }
  return [...seen.values()];
}
const reaches = (cells, [x, , z]) => cells.some((c) => Math.hypot(c.x - x, c.z - z) < 0.12);

test('every space has the contracted shape', () => {
  for (const id of IDS) {
    const s = spaces[id];
    assert.equal(s.id, id); assert.equal(s.layout, LAYOUT[id]);
    assert.ok(s.group instanceof THREE.Group);
    assert.deepEqual(s.rig.lights.map((l) => l.id), LAYOUT[id].lights.map((l) => l.id));
    assert.deepEqual(s.doors.map((d) => d.id), LAYOUT[id].doors.map((d) => d.id));
    for (const c of s.colliders) assert.ok(c.maxX > c.minX && c.maxZ > c.minZ && typeof c.id === 'string', JSON.stringify(c));
    for (const f of ['floorY', 'roomAt', 'cull']) assert.equal(typeof s[f], 'function', f);
  }
});

test('doors carry their definition, a raycastable object at the right place, and a spawn', () => {
  for (const id of IDS) for (const d of spaces[id].doors) {
    const def = LAYOUT[id].doors.find((x) => x.id === d.id);
    assert.equal(d.def, def);
    assert.ok(d.position instanceof THREE.Vector3);
    assert.deepEqual(d.position.toArray(), def.pos);
    const want = doorSpawn(id, d.id);
    d.spawn.pos.forEach((v, i) => near(v, want.pos[i])); near(d.spawn.yaw, want.yaw);
    spaces[id].group.updateMatrixWorld(true);
    const eye = new THREE.Vector3(want.pos[0], want.pos[1] + 1.2, want.pos[2]);
    const ray = new THREE.Raycaster(eye, new THREE.Vector3(Math.sin(want.yaw), 0, Math.cos(want.yaw)));
    assert.ok(ray.intersectObject(d.object, true).length > 0, `${id}/${d.id} not hit`);
  }
});

test('every solid prop has a collider matching its footprint', () => {
  for (const id of IDS) for (const p of LAYOUT[id].props) {
    const f = propFootprint(p), c = spaces[id].colliders.find((x) => x.id === p.id);
    if (!f) { assert.equal(c, undefined, p.id); continue; }
    [c.minX, c.maxX, c.minZ, c.maxZ].forEach((v, i) => near(v, f[i]));
  }
});

test('walls: walking straight at any wall from inside any room stops inside the room, except through archways', () => {
  for (const id of IDS) for (const r of LAYOUT[id].rooms) {
    const walls = spaces[id].colliders.filter((c) => c.id.startsWith('wall'));
    const [a, b, c, d] = r.bounds;
    for (let i = 0; i <= 60; i++) {
      const x = a + R + ((b - a - 2 * R) * i) / 60, z = c + R + ((d - c - 2 * R) * i) / 60, mx = (a + b) / 2, mz = (c + d) / 2;
      const inArch = (axis, v) => LAYOUT[id].arches.some((q) => !q.sill && q.between.includes(r.id) && q.axis === axis && Math.abs(v - q.center) < q.width / 2);
      for (const [px, pz, dx, dz, axis, v] of [[x, mz, 0, -50, 'z', x], [x, mz, 0, 50, 'z', x], [mx, z, -50, 0, 'x', z], [mx, z, 50, 0, 'x', z]]) {
        if (inArch(axis, v)) continue;
        const p = slide({ x: px, z: pz }, dx, dz, walls, R);
        assert.ok(p.x >= a + R - 1e-6 && p.x <= b - R + 1e-6 && p.z >= c + R - 1e-6 && p.z <= d - R + 1e-6, `${id}/${r.id} leaked to ${p.x},${p.z}`);
      }
    }
  }
});

test('every door and spawn point is standable and reachable from every other', () => {
  for (const id of IDS) {
    const all = starts(id);
    for (const s of all) assert.ok(free(spaces[id], s.pos[0], s.pos[2]), `${id}/${s.name} spawn is inside something`);
    for (const s of all) { const cells = flood(spaces[id], s.pos); for (const o of all) assert.ok(reaches(cells, o.pos), `${id}: ${o.name} unreachable from ${s.name}`); }
  }
});

test('no large area of any room is cut off', () => {
  for (const id of IDS) {
    const s = spaces[id], cells = flood(s, starts(id)[0].pos);
    for (const r of LAYOUT[id].rooms) {
      const [a, b, c, d] = r.bounds; let standable = 0, reached = 0;
      for (let x = a + R + 0.01; x < b - R; x += 0.1) for (let z = c + R + 0.01; z < d - R; z += 0.1) {
        if (!free(s, x, z)) continue;
        standable++; if (reaches(cells, [x, 0, z])) reached++;
      }
      assert.ok(reached / standable > 0.9, `${id}/${r.id}: only ${reached}/${standable} reachable`);
    }
  }
});

test('random walks with random step sizes never leave the rooms or enter a collider', () => {
  const rand = rng(3);
  for (const id of IDS) {
    const s = spaces[id];
    for (const start of starts(id)) {
      let p = { x: start.pos[0], z: start.pos[2] }, heading = 0;
      for (let i = 0; i < 4000; i++) {
        if (rand() < 0.1) heading = rand() * Math.PI * 2;
        const len = rand() < 0.03 ? rand() * 40 : rand() * 0.4;
        p = slide(p, Math.cos(heading) * len, Math.sin(heading) * len, s.colliders, R);
        assert.ok(s.roomAt(p.x, p.z), `${id}: outside every room at ${p.x},${p.z}`);
        for (const c of s.colliders) assert.ok(distance(p.x, p.z, c) >= R - 1e-6, `${id}: inside ${c.id}`);
      }
    }
  }
});

test('roomAt names the room, covers the archways, and is null outside', () => {
  const m = spaces.old;
  assert.equal(m.roomAt(1, 2).id, 'old_kitchen'); assert.equal(m.roomAt(-1, 5).id, 'old_hall'); assert.equal(m.roomAt(-3, 4).id, 'old_cloakroom');
  assert.equal(m.roomAt(-0.02, 2.98).id, 'old_kitchen'); assert.equal(m.roomAt(-0.13, 2.98).id, 'old_hall');
  assert.equal(m.roomAt(1, 6), null); assert.equal(m.roomAt(-0.07, 1), null);
  assert.equal(m.roomAt(1, 2).step, 'lino');
});

test('the floor is at the feet of whoever comes in, and flat everywhere but on the cellar stairs', () => {
  for (const id of IDS) for (const d of spaces[id].doors) near(spaces[id].floorY(d.spawn.pos[0], d.spawn.pos[2]), d.spawn.pos[1], 0.02, `${id}/${d.id}`);
  for (const id of IDS) if (id !== 'old_cellar') assert.equal(spaces[id].floorY(1, 1), 0);
});

test('cull hides rooms that cannot be seen, and never one that can', () => {
  const s = buildSpace('old'), rand = rng(5), eye = new THREE.Vector3(), dir = new THREE.Vector3(), seen = (id) => s.roomGroups[id].visible;
  s.group.updateMatrixWorld(true);
  s.cull(1, 0.5); assert.ok(seen('old_kitchen') && seen('old_hall') && !seen('old_cloakroom'), 'deep in the kitchen');
  s.cull(-1, 4); assert.ok(seen('old_kitchen') && seen('old_hall') && seen('old_cloakroom'), 'hall');
  for (let i = 0; i < 400; i++) {
    const r = LAYOUT.old.rooms[i % 3], [a, b, c, d] = r.bounds;
    eye.set(a + 0.1 + rand() * (b - a - 0.2), 1.55, c + 0.1 + rand() * (d - c - 0.2));
    s.cull(eye.x, eye.z); const visible = Object.fromEntries(Object.keys(s.roomGroups).map((k) => [k, seen(k)]));
    for (const g of Object.values(s.roomGroups)) g.visible = true;
    for (let j = 0; j < 40; j++) {
      const q = rand() * Math.PI * 2; dir.set(Math.cos(q), rand() * 0.5 - 0.3, Math.sin(q)).normalize();
      const h = new THREE.Raycaster(eye, dir).intersectObject(s.group, true)[0]; let o = h.object; if (o.parent.name === 'garden') continue; while (!s.roomGroups[o.name]) o = o.parent;
      assert.ok(visible[o.name], `${o.name} hidden but visible from ${eye.x.toFixed(2)},${eye.z.toFixed(2)}`);
    }
  }
  s.cull(-0.07, 2.98); assert.ok(Object.keys(s.roomGroups).every(seen), 'standing in an archway');
  const bath = buildSpace('old_bath'); bath.cull(-3, 6); assert.ok(bath.roomGroups.old_bath.visible);
});

// ---- the geometry itself

const hitList = [];
function firstHit(s, ray) { hitList.length = 0; ray.intersectObject(s.group, true, hitList); return hitList[0]; }

test('the shell is watertight and right side out: every sight line from inside meets a front face', () => {
  const rand = rng(11), dir = new THREE.Vector3(), eye = new THREE.Vector3();
  for (const id of IDS) {
    const s = buildSpace(id); s.group.updateMatrixWorld(true);
    s.group.traverse((o) => { if (o.isMesh) { o.userData.two = o.material.side === THREE.DoubleSide; o.material.side = THREE.DoubleSide; } });
    const cells = flood(s, s.doors[0].spawn.pos, 0.2);
    for (let i = 0; i < 1200; i++) {
      const c = cells[Math.floor(rand() * cells.length)];
      eye.set(c.x, s.floorY(c.x, c.z) + 1 + rand() * 0.6, c.z);
      dir.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize();
      const h = firstHit(s, new THREE.Raycaster(eye, dir));
      const where = `${id} from ${eye.toArray().map((v) => v.toFixed(2))} toward ${dir.toArray().map((v) => v.toFixed(3))}`;
      assert.ok(h, `sees out of the house: ${where}`);
      if (!h.object.userData.two) assert.ok(h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(dir) < 0, `sees the back of a face (${h.object.userData.tex}) at ${h.point.toArray().map((v) => v.toFixed(3))}: ${where}`);
    }
  }
});

test('no two surfaces share a plane where they overlap (z-fighting)', () => {
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
  const clip = (subject, by) => { // Sutherland-Hodgman, both counter-clockwise
    let out = subject;
    for (let i = 0; i < 3 && out.length; i++) {
      const [ax, ay] = by[i], [bx, by2] = by[(i + 1) % 3], side = (p) => (bx - ax) * (p[1] - ay) - (by2 - ay) * (p[0] - ax), next = [];
      for (let j = 0; j < out.length; j++) {
        const p = out[j], q = out[(j + 1) % out.length], sp = side(p), sq = side(q);
        if (sp >= 0) next.push(p);
        if ((sp > 0 && sq < 0) || (sp < 0 && sq > 0)) { const k = sp / (sp - sq); next.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
      }
      out = next;
    }
    return out;
  };
  for (const id of IDS) {
    const s = buildSpace(id); s.group.updateMatrixWorld(true);
    const planes = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    s.group.traverse((o) => {
      if (!o.isMesh || o.material.polygonOffset) return;
      const pos = o.geometry.attributes.position, idx = o.geometry.index;
      for (let i = 0; i < idx.count; i += 3) {
        a.fromBufferAttribute(pos, idx.getX(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(pos, idx.getX(i + 1)).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(pos, idx.getX(i + 2)).applyMatrix4(o.matrixWorld);
        n.subVectors(b, a).cross(c.clone().sub(a)); if (n.length() < 1e-9) continue; n.normalize();
        const ax = Math.abs(n.x) > 0.99 ? 'x' : Math.abs(n.y) > 0.99 ? 'y' : Math.abs(n.z) > 0.99 ? 'z' : null; if (!ax) continue;
        if (o.parent.name === 'garden' && Math.max(Math.abs(b[ax] - a[ax]), Math.abs(c[ax] - a[ax])) > 0.002) continue; // land slopes: only what is truly level can share a plane
        const [u, v] = ax === 'x' ? ['y', 'z'] : ax === 'y' ? ['x', 'z'] : ['x', 'y'];
        const tri = [[a[u], a[v]], [b[u], b[v]], [c[u], c[v]]]; if (area(tri) < 0) tri.reverse();
        const key = `${ax}${Math.sign(n[ax])}`; if (!planes.has(key)) planes.set(key, []);
        planes.get(key).push({ at: a[ax], tri, tex: o.userData.tex, lo: Math.min(...tri.map((p) => p[0])), hi: Math.max(...tri.map((p) => p[0])) });
      }
    });
    for (const [key, list] of planes) {
      list.sort((p, q) => p.at - q.at);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].at - list[i].at < 0.002; j++) {
        if (list[i].hi <= list[j].lo || list[j].hi <= list[i].lo) continue;
        const over = area(clip(list[i].tri, list[j].tri));
        assert.ok(over < 1.5e-3, // the 3 cm squares where two skirting boards meet in a corner are the same paint
           `${id}: ${list[i].tex} and ${list[j].tex} overlap by ${over.toFixed(4)} m2 on ${key} at ${list[i].at.toFixed(3)}, near ${list[i].tri[0]}`);
      }
    }
  }
});

test('cheap: few draw calls per room, few triangles, and separate meshes per room for culling', () => {
  for (const id of IDS) {
    let calls = 0, tris = 0; spaces[id].group.traverse((o) => { if (o.isMesh && o.parent.name !== 'garden') { // the garden has its own budget, in houses.test.mjs
      calls++; tris += o.geometry.index.count / 3; } });
    assert.ok(calls <= 14 * LAYOUT[id].rooms.length, `${id}: ${calls} draw calls`);
    assert.ok(tris < 4500 * LAYOUT[id].rooms.length, `${id}: ${tris} triangles`);
  }
  for (const m of spaces.old.group.children) { if (m.name === 'garden') continue; m.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(m), size = b.getSize(new THREE.Vector3()); assert.ok(size.x < 12 && size.z < 6, `${m.name} spans rooms: ${size.toArray()}`); }
});

test('the cellar: seven spaces behind their doors, the long passage level with the short one, and nothing in sight through a wall', () => {
  const s = spaces.old_cellar, to = (id) => LAYOUT[id].doors.filter((d) => d.to).map((d) => d.to.space).sort();
  assert.deepEqual(to('old_cellar'), ['old', 'old_boiler', 'old_garage', 'old_nook', 'old_storage', 'old_storage_b']); assert.deepEqual(to('old_garage'), ['old_cellar', 'old_laundry']);
  for (const [x, z] of [[2.5, 3.7], [2.5, 4.9], [2.1, 5.3], [3, 7.4], [0, 3]]) near(s.floorY(x, z), -2.4545);
  const seen = (x, z) => { s.cull(x, z); return Object.keys(s.roomGroups).filter((k) => s.roomGroups[k].visible); };
  assert.ok(!seen(0.3, 4.9).includes('old_long'), 'not from the top of the stair'); assert.ok(seen(2.5, 3).includes('old_long')); assert.ok(!seen(2.5, 7).includes('old_stairhead'));
});

test('under the stair: every step is overhead where it is on the way down, and one stands only where there is room', () => {
  const s = buildSpace('old_nook'), up = new THREE.Vector3(0, 1, 0), ceiling = (x, z) => new THREE.Raycaster(new THREE.Vector3(x, 0.02, z), up).intersectObject(s.group, true)[0].distance + 0.02; s.group.updateMatrixWorld(true);
  const stair = spaces.old_cellar; // from below: the tread of the step that is there, less its thickness
  for (const [x, z] of [[0.5, 4.9], [0.75, 5.1], [1.2, 5.25], [1.6, 5.2], [1.6, 4.6]]) assert.ok(Math.abs(ceiling(x, z) - (stair.floorY(x, z) + 2.4545)) < 0.22, `${x},${z}: ${ceiling(x, z)}`);
  for (const p of flood(s, s.doors[0].spawn.pos)) assert.ok(ceiling(p.x, p.z) > 1.7, `head through the stair at ${p.x},${p.z}`);
});

test('the laundry door stands by the shelves, hinged on the right and opening into the garage', () => {
  const garage = LAYOUT.old_garage.doors.find((d) => d.id === 'laundry'), back = LAYOUT.old_laundry.doors.find((d) => d.id === 'out');
  assert.equal(garage.pos[0], back.pos[0], 'one doorway, seen from both sides');
  assert.ok(garage.pos[0] < -3.2 && garage.pos[0] - DOOR.width / 2 - 0.08 > LAYOUT.old_garage.rooms[0].bounds[0], `near the west corner, not in it: ${garage.pos[0]}`);
  assert.equal(garage.hinge, 'right'); assert.equal(garage.pull, true);
  assert.ok(!back.hinge && !back.pull, 'from the laundry it is hinged on the left and pushed');
});
