import test from 'node:test';
import assert from 'node:assert/strict';
import v8 from 'node:v8';
import vm from 'node:vm';
import * as THREE from 'three';
import { LightRig } from '../game/js/ps1/material.js';
import { TEXTURE_METRES } from '../game/js/ps1/textures.js';
import { LAYOUT, propFootprint } from '../game/js/house/layout.js';
import { buildProp, PROP_NAMES } from '../game/js/props/index.js';

const rig = () => new LightRig();
const ALL = Object.entries(LAYOUT).flatMap(([space, s]) => s.props.map((p) => ({ ...p, space })));
const CEILING = new Set(['cellar_strip', 'ceiling_light', 'old_ball', 'home_spots', 'home_dandelion', 'home_iron_lamp']);
const RECESS = new Set(['blue_cactus', 'home_bath_sill', 'home_bay_sill', 'home_bay_radiator', 'home_glass_balls']);
const BEHIND = new Set(['white_closet', 'thin_closet']); // set into the wall
const WALL = new Set(['blue_curtains', 'blue_sill', 'blue_wall_lamp', 'cellar_bulb', 'cellar_gates', 'cellar_window', 'cellar_skis', 'home_porch_door', 'home_round_mirror', 'home_oval', 'home_hall_mirror', 'home_keypad', 'home_mirror_cabinet', 'home_hooks', 'home_drying_rack', 'home_plaque', 'home_globe_lamp', 'home_thermometer', 'home_sconce', 'home_poster', 'home_red_towel', 'home_door_clock', 'home_curtains', 'home_sill', 'home_uplight', 'home_gold_mirror', 'home_tall_mirror', 'home_closet_door', 'home_blind', 'home_meter', 'home_moon', 'home_jacket', 'wall_clock', 'photo', 'light_switch', 'thermostat', 'calendar', 'towel_rail', 'mirror_frame', 'height_marks', 'old_sill', 'old_valance', 'old_poster', 'old_board', 'old_clock', 'old_cat', 'old_towels', 'old_wainscot', 'old_frame', 'old_sconce', 'old_calendar']);
const SOFT = 0.03;

/** Bounds of what is actually drawn (setFromObject would count hidden meshes too). */
function bounds(g) {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  g.updateMatrixWorld(true);
  g.traverseVisible((o) => { if (!o.isMesh) return; const p = o.geometry.attributes.position; for (const i of o.geometry.index.array) box.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); });
  return box;
}
function cost(g) { let tris = 0, calls = 0; g.traverseVisible((o) => { if (o.isMesh) { calls++; tris += Math.min(o.geometry.index.count, o.geometry.drawRange.count) / 3; } }); return { tris, calls }; }
const run = (g, seconds, dt = 1 / 30, each = () => {}) => { for (let t = 0; t < seconds; t += dt) { g.userData.update?.(dt, t); each(t); } };
const placed = (p) => { const g = buildProp(p.prop, rig(), p.opts); g.position.set(...p.pos); g.rotation.y = p.yaw; g.updateMatrixWorld(true); return g; };

test('every prop in the layout exists', () => {
  for (const p of ALL) assert.ok(PROP_NAMES.includes(p.prop), p.prop);
  assert.throws(() => buildProp('waterbed', rig()), /Unknown prop/);
  assert.throws(() => buildProp('constructor', rig()), /Unknown prop/);
});

test('props build with their layout options into clean geometry with known textures', () => {
  for (const p of [...ALL, ...PROP_NAMES.map((n) => ({ id: `${n} without opts`, prop: n }))]) {
    const g = buildProp(p.prop, rig(), p.opts);
    assert.ok(g.isGroup, p.id);
    assert.equal(typeof g.userData.set, 'function', p.id); assert.equal(typeof g.userData.parts, 'object', p.id);
    g.traverse((o) => {
      if (!o.isMesh) return;
      if (o.userData.tex) assert.ok(o.userData.tex in TEXTURE_METRES, `${p.id}: ${o.userData.tex}`);
      for (const k of ['position', 'normal', 'uv', 'color']) for (const x of o.geometry.attributes[k].array) if (!Number.isFinite(x)) assert.fail(`${p.id}: ${k} is not finite`);
      const n = o.geometry.attributes.normal, idx = o.geometry.index.array;
      for (const i of idx) { const L = Math.hypot(n.getX(i), n.getY(i), n.getZ(i)); if (Math.abs(L - 1) > 0.01) assert.fail(`${p.id}: normal length ${L}`); }
    });
    const b = bounds(g); assert.ok(!b.isEmpty(), p.id);
  }
});

test('solid props fit their footprint and stand on the floor, also while they move', () => {
  for (const p of ALL.filter((q) => q.solid)) {
    const g = buildProp(p.prop, rig(), p.opts), [w, d] = p.solid;
    const check = (when) => {
      const b = bounds(g);
      assert.ok(b.max.x <= w / 2 + SOFT && -b.min.x <= w / 2 + SOFT && b.max.z <= d / 2 + SOFT && -b.min.z <= d / 2 + SOFT, `${p.id} ${when}: x ${b.min.x.toFixed(3)}..${b.max.x.toFixed(3)} of ${w}, z ${b.min.z.toFixed(3)}..${b.max.z.toFixed(3)} of ${d}`);
      assert.ok(Math.abs(b.min.y) < 0.006, `${p.id} ${when}: lowest point ${b.min.y}`);
    };
    check('at rest');
    if (g.userData.update) { let k = 0; run(g, 14, 1 / 20, (t) => { if (k++ % 10 === 0) check(`after ${t.toFixed(1)} s`); }); }
  }
});

test('wall props stick out of the wall, ceiling props hang from the ceiling', () => {
  for (const p of ALL) {
    const b = bounds(buildProp(p.prop, rig(), p.opts));
    if (WALL.has(p.prop)) { assert.ok(b.min.z >= -0.004 && b.min.z < 0.02, `${p.id} back at ${b.min.z}`); assert.ok(b.max.z > 0 && b.max.z < 0.16, `${p.id} sticks out ${b.max.z}`); }
    if (CEILING.has(p.prop)) { assert.ok(b.max.y <= 0.001 && b.max.y > -0.02, `${p.id} top at ${b.max.y}`); const over = ALL.some((q) => { const f = q.space === p.space && q.solid && propFootprint(q); return f && p.pos[0] > f[0] && p.pos[0] < f[1] && p.pos[2] > f[2] && p.pos[2] < f[3]; }); const floor = LAYOUT[p.space].winder && LAYOUT[p.space].rooms.some((r) => r.height < 0 && p.pos[0] >= r.bounds[0] && p.pos[0] <= r.bounds[1] && p.pos[2] >= r.bounds[2] && p.pos[2] <= r.bounds[3]) ? -2.4545 : 0; assert.ok(p.pos[1] + b.min.y - floor > (over ? 1.4 : 1.8), `${p.id} hangs to ${p.pos[1] + b.min.y}`); }
  }
});

test('what stands in a deep window stands inside its recess', () => {
  const on = ALL.filter((p) => RECESS.has(p.prop)); assert.equal(on.length, 5);
  for (const p of on) {
    const w = LAYOUT[p.space].windows.find((q) => q.deep || q.bay || q.recess), b = bounds(buildProp(p.prop, rig(), p.opts)), sill = w.pos[1] - w.size[1] / 2, y = p.pos[1]; assert.equal(p.pos[2], w.pos[2]);
    assert.ok(b.min.z > -(w.deep ?? w.bay?.depth ?? w.recess + 0.04) + 0.02 && b.max.z < 0.001 && b.min.x > -w.size[0] / 2 && b.max.x < w.size[0] / 2 && y + b.max.y < w.pos[1] + w.size[1] / 2, `${p.id}: ${JSON.stringify(b)}`);
    if (p.prop === 'home_bay_radiator') assert.ok(y + b.max.y < sill - 0.045 && b.min.z > -0.17, `${p.id} is under the stone, in its niche: ${JSON.stringify(b)}`);
    else if (p.prop === 'home_glass_balls') assert.ok(y + b.min.y > sill + 0.45, `${p.id} hangs clear of the lamps`);
    else assert.ok(y - sill >= 0 && y - sill < 0.02, `${p.id}: ${y - sill} above the sill`);
  }
});

test('nothing pokes through the walls of its room', () => {
  for (const p of ALL.filter((q) => !RECESS.has(q.prop) && !BEHIND.has(q.prop))) {
    const room = LAYOUT[p.space].rooms.find(({ bounds: [a, b, c, d] }) => p.pos[0] >= a - 0.02 && p.pos[0] <= b + 0.02 && p.pos[2] >= c - 0.02 && p.pos[2] <= d + 0.02), [a, b, c, d] = room.bounds, B = bounds(placed(p)), e = 0.012;
    assert.ok(B.min.x >= a - e && B.max.x <= b + e && B.min.z >= c - e && B.max.z <= d + e && B.max.y <= room.height + e, `${p.space}/${p.id}: ${JSON.stringify(B)} vs ${room.bounds}`);
  }
});

test('things that stand on furniture find a surface there', () => {
  const ray = new THREE.Raycaster();
  for (const p of ALL.filter((q) => q.pos[1] > 0.1 && !WALL.has(q.prop) && !RECESS.has(q.prop) && !CEILING.has(q.prop))) {
    const under = ALL.filter((q) => q.space === p.space && q.solid).find((q) => { const f = propFootprint(q); return p.pos[0] > f[0] && p.pos[0] < f[1] && p.pos[2] > f[2] && p.pos[2] < f[3]; });
    assert.ok(under, `${p.id} stands on nothing`);
    ray.set(new THREE.Vector3(p.pos[0], p.pos[1] + 0.04, p.pos[2]), new THREE.Vector3(0, -1, 0));
    const hit = ray.intersectObject(placed(under))[0];
    assert.ok(hit && Math.abs(hit.point.y - p.pos[1]) < 0.022, `${p.id} at ${p.pos[1]} on ${under.id} at ${hit?.point.y}`);
  }
});

const STATES = { faucet: ['on'], ceiling_light: ['on'], light_switch: ['on'], old_sideboard: ['drawer_0', 'drawer_1', 'drawer_2'] };
const VALUES = { on: [true, false, 1, 0] };
for (const i of [0, 1, 2]) VALUES[`drawer_${i}`] = [0, 0.5, 1, 2, -1];

test('every documented state is accepted, repeatedly and every frame', () => {
  for (const [name, states] of Object.entries(STATES)) for (const s of states) {
    const g = buildProp(name, rig());
    for (const v of VALUES[s]) { run(g, 1.5, 1 / 30, () => assert.equal(g.userData.set(s, v), true, `${name}.${s}`)); const b = bounds(g); assert.ok(Number.isFinite(b.min.x + b.max.y), `${name}.${s}=${v}`); }
  }
  for (const n of PROP_NAMES) assert.equal(buildProp(n, rig()).userData.set('nonsense', 1), false); // unknown states are harmless
});

test('states do what they say', () => {
  const lights = (name) => { const g = buildProp(name, rig(), { on: true }); assert.ok(g.userData.glow > 0.8, name); g.userData.set('on', false); run(g, 3); assert.ok(g.userData.glow < 0.02, `${name} goes dark`); g.userData.set('on', true); run(g, 3); assert.ok(g.userData.glow > 0.8, `${name} comes back`); };
  for (const n of ['ceiling_light', 'home_floor_lamp', 'home_moon']) lights(n);

  const tap = buildProp('faucet', rig(), { on: true }), { stream, handle } = tap.userData.parts, turned = handle.rotation.y;
  assert.ok(stream.visible); tap.userData.set('on', false); run(tap, 2); assert.equal(stream.visible, false); assert.ok(Math.abs(handle.rotation.y - turned) > 1);
});

test('water lands in a glass held under the tap, and the glass fills to where it says', () => {
  const tap = buildProp('faucet', rig(), { on: true, old: true }), { stream } = tap.userData.parts, foot = () => { run(tap, 0.5); return bounds(stream).min.y; }, sink = foot();
  tap.userData.set('catch', -0.05); assert.ok(Math.abs(foot() + 0.05) < 0.005, 'it ends in the glass'); tap.userData.set('catch', null); assert.ok(Math.abs(foot() - sink) < 0.005, 'and in the sink again');
  const g = buildProp('drinking_glass', rig()), { water } = g.userData.parts; assert.equal(water.visible, false);
  g.userData.set('fill', 0.5); assert.ok(water.visible && Math.abs(bounds(water).max.y - 0.058) < 0.004); g.userData.set('fill', 0); assert.equal(water.visible, false);
});

test('the drawers in the kitchen sideboard slide out one by one, are boxes you can look into, and go all the way back', () => {
  const g = buildProp('old_sideboard', rig()), { parts, set } = g.userData, drawers = [0, 1, 2].map((i) => parts[`drawer_${i}`]), shut = drawers.map((d) => bounds(d)), whole = bounds(g);
  drawers.forEach((d, i) => {
    set(`drawer_${i}`, 1); const out = bounds(d).max.z - shut[i].max.z;
    assert.ok(out > 0.2 && out < 0.3, `drawer ${i} comes out ${out}`); assert.ok(bounds(d).min.z < 0.15, 'and stays in its runners');
    for (const j of [0, 1, 2]) if (j !== i) assert.ok(bounds(drawers[j]).equals(shut[j]), `drawer ${j} stays where it is`);
    const b = bounds(d), c = b.getCenter(new THREE.Vector3()), ray = new THREE.Raycaster(new THREE.Vector3(c.x, 1.5, b.max.z - 0.1), new THREE.Vector3(0, -1, 0)), hit = ray.intersectObject(g)[0];
    assert.ok(hit && hit.point.y < b.min.y + 0.03, 'you look down at the bottom of it');
    set(`drawer_${i}`, 0); assert.ok(bounds(d).equals(shut[i]));
  });
  assert.ok(bounds(g).equals(whole));
});

test('a light that goes out while highlighted stays out when the highlight is removed', () => {
  // the same thing game.js does to whatever the player is looking at
  const highlight = (g, k) => g.traverse((m) => { const u = m.material?.uniforms?.uColor; if (u) u.value.copy(m.userData.baseColor ??= u.value.clone()).multiplyScalar(1 + k); });
  for (const [name, part, state] of [['ceiling_light', 'dome', 'on']]) {
    const g = buildProp(name, rig(), { on: true }), color = () => { let c = 0; g.userData.parts[part].traverse((m) => { if (m.isMesh) c = m.material.uniforms.uColor.value.r; }); return c; };
    run(g, 1); highlight(g, 0.3); g.userData.set(state, false); run(g, 4); const out = color(); highlight(g, 0); run(g, 0.5);
    assert.ok(Math.abs(color() - out) < 1e-6 && out < 0.8, `${name}: ${out} -> ${color()}`);
  }
});

test('props survive long frames and zero-length frames', () => {
  for (const n of PROP_NAMES) { const g = buildProp(n, rig(), { on: true }); for (const dt of [0, 5, 0.0001, 1, 0]) g.userData.update?.(dt, 100); const b = bounds(g); assert.ok(Number.isFinite(b.min.x + b.max.x + b.min.y + b.max.y), n); }
});

// old_range is a whole kitchen wall in one piece: sink, stove, cupboards and what is on them
// home_bay_sill is everything on two metres of window board: lamps with cats, plants, figures, leads
// home_meter is a box with 27 fuses, each of which can be taken out
// spirit_cat is two cats in one skin, and the only thing in its cave
// old_pantry is forty separate packets, jars and boxes on eight shelves; the room's own total below still has to hold
test('triangle and draw-call budgets hold', () => {
  for (const n of PROP_NAMES) { const g = buildProp(n, rig(), ALL.find((p) => p.prop === n)?.opts), c = cost(g); assert.ok(c.tris <= ({ old_range: 3600, old_sideboard: 1300, old_coats: 1500, old_pantry: 1350, home_low_shelf: 1100, home_bay_sill: 1650, home_meter: 2300, spirit_cat: 1900, hall_rocks: 1000, head_rocks: 1500 }[n] ?? 900), `${n}: ${c.tris} triangles`); assert.ok(c.calls <= ({ old_range: 12, home_meter: 30 }[n] ?? 9), `${n}: ${c.calls} draw calls`); }
  for (const [id, s] of Object.entries(LAYOUT)) {
    const sum = s.props.reduce((a, p) => { const c = cost(placed(p)); return { tris: a.tris + c.tris, calls: a.calls + c.calls }; }, { tris: 0, calls: 0 });
    console.log(`${id}: ${s.props.length} props, ${sum.tris} triangles, ${sum.calls} draw calls`);
    const [T, C] = { old: [17500, 155], old_living: [15000, 125] }[id] ?? [14000, 125]; // three rooms, and two: never all of them in sight at once
    assert.ok(sum.tris <= T, `${id}: ${sum.tris}`); assert.ok(sum.calls <= C, `${id}: ${sum.calls} draw calls`);
  }
});

test('update() does not allocate', () => {
  const TIMES = [null, ...Array.from({ length: 1024 }, (_, i) => i / 60)].slice(0); TIMES[0] = 0.5; // a mixed array keeps the numbers boxed, so passing one costs nothing
  v8.setFlagsFromString('--expose-gc'); const gc = vm.runInNewContext('gc');
  for (const n of PROP_NAMES) {
    const g = buildProp(n, rig(), { on: true }), up = g.userData.update; if (!up) continue;
    const N = 20000, frames = (k) => { for (let i = 0; i < k; i++) up(1 / 60, TIMES[i & 1023]); };
    frames(N * 4);
    // the engine may still be compiling during a batch, which is not the prop's doing: it is enough that one is quiet. What really allocates does so in all of them
    let per = Infinity; for (let r = 0; r < 12 && per >= 40; r++) { gc(); const before = process.memoryUsage().heapUsed; frames(N); per = Math.min(per, (process.memoryUsage().heapUsed - before) / N); }
    if (per > 8) console.log(`${n}: ${per.toFixed(1)} bytes per update`);
    assert.ok(per < 40, `${n} allocates ${per.toFixed(1)} bytes per update`);
  }
});

test('the whistle lies in the middle drawer and moves with it', () => {
  const g = buildProp('old_sideboard', rig()), { parts, set } = g.userData, at = () => parts.whistle.getWorldPosition(new THREE.Vector3()).z;
  assert.equal(parts.whistle.visible, false); assert.equal(set('whistle', true), true); assert.equal(parts.whistle.visible, true);
  g.updateMatrixWorld(true); const shut = at(); set('drawer_1', 1); g.updateMatrixWorld(true); assert.ok(at() - shut > 0.2);
  const w = bounds(parts.whistle), d = bounds(parts.drawer_1); assert.ok(w.min.x > d.min.x && w.max.x < d.max.x && w.max.y < d.max.y, 'inside the drawer');
  assert.ok(w.getSize(new THREE.Vector3()).length() < 0.09);
});

test('the wolf stands as high as the window, moves its parts, and goes out of sight', () => {
  const g = buildProp('wolf', rig(), { up: false }), { set, parts, update, reset } = g.userData, go = (s) => { for (let t = 0; t < s; t += 1 / 60) update(1 / 60, t); }, middle = () => bounds(g).getCenter(new THREE.Vector3()).x;
  assert.ok(bounds(g).isEmpty(), 'down to begin with'); set('up', true); go(0.2);
  const b = bounds(g); assert.ok(b.max.y > 1.6 && b.max.y < 2 && Math.abs(b.max.z - 0.38) < 0.06 && b.max.x - b.min.x < 0.75, JSON.stringify(b));
  const jaw = parts.jaw.rotation.x; set('bark', 1); go(0.08); assert.ok(Math.abs(parts.jaw.rotation.x - jaw) > 0.25); go(0.4); assert.ok(Math.abs(parts.jaw.rotation.x - jaw) < 0.02);
  const paw = () => bounds(parts.paw_l).max.z, rest = paw(); set('pound', -1); go(0.1); assert.ok(paw() < rest - 0.08, 'the paw draws back'); go(0.3); assert.ok(Math.abs(paw() - rest) < 0.02, 'and is on the glass again');
  const x = middle(); set('side', 0.68); go(0.3); const mid = middle() - x; assert.ok(mid > 0.2 && mid < 0.5, `slides, does not jump: ${mid}`); go(0.8); assert.ok(Math.abs(middle() - x - 0.68) < 0.05);
  assert.ok(Math.abs(bounds(parts.paw_l).max.z - 0.38) < 0.08, 'paws stay on the glass');
  set('up', false); go(0.5); assert.ok(bounds(g).isEmpty()); set('up', true); go(0.2); reset(); assert.ok(bounds(g).isEmpty());
});

test('closets fit their openings, do not run into each other through the wall, and open without going through anything', () => {
  const places = [];
  for (const p of ALL.filter((q) => BEHIND.has(q.prop))) {
    const c = LAYOUT[p.space].closets.find((q) => q.pos[2] === p.pos[2] && q.pos[0] === p.pos[0]), g = placed(p), { parts, set } = g.userData, east = p.yaw > 0; assert.ok(c, p.id);
    parts.door.visible = false; const b = bounds(g); parts.door.visible = true; places.push([p.id, b]);
    const deep = east ? p.pos[0] - b.min.x : b.max.x - p.pos[0]; assert.ok(Math.abs(deep - c.depth) < 0.02, `${p.id} is ${deep} deep`); assert.ok(b.max.z - b.min.z > c.width - 0.001, `${p.id} covers its opening`);
    const shut = bounds(parts.door); set('door', 1); g.updateMatrixWorld(true);
    const v = new THREE.Vector3(), near = ALL.filter((q) => q.space === p.space && q.solid).map((q) => [q, propFootprint(q), bounds(placed(q)).max.y]); let out = 0;
    parts.door.traverse((m) => { if (!m.isMesh) return; for (const i of m.geometry.index.array) { v.fromBufferAttribute(m.geometry.attributes.position, i).applyMatrix4(m.matrixWorld); out = Math.max(out, east ? v.x - p.pos[0] : p.pos[0] - v.x); for (const [q, f, top] of near) assert.ok(!(v.x > f[0] && v.x < f[1] && v.z > f[2] && v.z < f[3] && v.y < top), `${p.id} runs into ${q.id}`); } });
    assert.ok(out > 0.25, `${p.id} opens into the room`); set('door', 0); g.updateMatrixWorld(true); assert.ok(bounds(parts.door).equals(shut), 'and shuts');
  }
  assert.equal(places.length, 3); for (const [a, A] of places) for (const [b, B] of places) if (a < b) assert.ok(!A.clone().expandByScalar(-0.021).intersectsBox(B), `${a} runs into ${b}`);
});

test('each fuse comes out of the box, stands on the ledge clear of the others, and goes back exactly', () => {
  const g = buildProp('home_meter', rig()), { parts, set } = g.userData, names = Object.keys(parts).filter((n) => n.startsWith('fuse_')), whole = bounds(g), shut = names.map((n) => bounds(parts[n]));
  assert.equal(names.length, 27);
  for (const n of names) set(n, 1);
  const out = names.map((n) => bounds(parts[n]));
  out.forEach((b, i) => { assert.ok(Math.abs(b.min.y - out[0].min.y) < 0.002, `${names[i]} stands`); assert.ok(b.max.y < shut[26].min.y, 'below the lowest row'); for (let j = 0; j < i; j++) assert.ok(!b.intersectsBox(out[j]), `${names[i]} in ${names[j]}`); });
  for (const n of names) set(n, 0); names.forEach((n, i) => assert.ok(bounds(parts[n]).equals(shut[i]))); assert.ok(bounds(g).equals(whole));
});
