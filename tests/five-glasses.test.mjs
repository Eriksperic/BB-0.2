import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { along, fiveGlasses, ENOUGH } from '../game/js/story/five-glasses.js';
import { DREAM, HALL_END, WIDER } from '../game/js/house/dream.js';
import { buildCave, ROCK_AT } from '../game/js/house/cave.js';
import { LAYOUT } from '../game/js/house/layout.js';
import { buildSpace } from '../game/js/house/space.js';
import { buildProp } from '../game/js/props/index.js';
import { growths } from '../game/js/ps1/fractal.js';
import { LightRig } from '../game/js/ps1/material.js';
import { slide } from '../game/js/house/collide.js';
import { CAT } from '../game/js/story/fragments.js';

const walk = (space, from, to) => { let p = { ...from }; for (let i = 0; i < 4000; i++) { const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz); if (d < 0.1) return true; p = slide(p, (dx / d) * 0.05, (dz / d) * 0.05, space.colliders, 0.28); } return false; };

test('five glasses in the kitchen, and the count is lost when you leave it', () => {
  let room = 'old_kitchen'; const g = { glasses: 0, spaceId: 'old', player: { position: { x: 1, z: 1 } }, space: { roomAt: () => ({ id: room }) } };
  for (let i = 1; i < ENOUGH; i++) { g.glasses++; assert.equal(fiveGlasses.when(g), false); } assert.equal(g.glasses, 4);
  room = 'old_hall'; assert.equal(fiveGlasses.when(g), false); assert.equal(g.glasses, 0);
  room = 'old_kitchen'; g.glasses = 5; assert.equal(fiveGlasses.when(g), true);
  g.spaceId = 'old_living'; assert.equal(fiveGlasses.when(g), false); assert.equal(g.glasses, 0);
});

test('the kitchen of the dream is twice as long, its table and stove are not, and the floor plan itself is untouched', () => {
  const size = (l, id) => { const b = l.rooms.find((r) => r.id === id).bounds; return b[1] - b[0]; };
  assert.equal(size(DREAM, 'old_kitchen'), 2 * size(LAYOUT.old, 'old_kitchen')); assert.equal(size(LAYOUT.old, 'old_kitchen'), 3.15); assert.equal(WIDER, 3.15);
  const range = (l, id) => l.props.find((p) => p.id === id); assert.deepEqual(range(DREAM, 'dream_old_range').solid, range(LAYOUT.old, 'old_range').solid);
  for (const p of DREAM.props) assert.ok(p.id.startsWith('dream_'), p.id); assert.equal(DREAM.doors.some((d) => d.to), false);
  assert.ok(DREAM.lights.length <= 16);
});

test('you can walk from the kitchen down the whole hall to the cart, and from the cart to the cat', () => {
  const s = buildSpace('dream_house', DREAM);
  assert.ok(walk(s, { x: 0.6, z: 2.98 }, { x: -1.2, z: 2.98 })); assert.ok(walk(s, { x: -1.2, z: 2.98 }, { x: -1.2, z: HALL_END + 4 }));
  const c = buildCave(); assert.ok(walk(c, { x: 1.25, z: 7.9 }, { x: ROCK_AT[0] + 0.3, z: ROCK_AT[1] + 3 })); assert.equal(walk(c, { x: 1.25, z: 7.9 }, { x: 0, z: 20 }), false);
  let tris = 0; c.group.traverse((m) => { if (m.isMesh) tris += m.geometry.index.count / 3; }); assert.ok(tris < 60000, `${tris}`);
});

test('the ride: always down, no jolts, gentle at both ends, and no stretch of track too steep to believe', () => {
  const { rail, on } = buildCave(); let was = 0, v0 = 0;
  for (const line of [rail, on]) { let last = line.at(0).p.y; for (let s = 1; s < line.length; s++) { const { p, t } = line.at(s); assert.ok(p.y <= last + 0.04, `up at ${s}`); last = p.y; assert.ok(t.y > -0.75, `${s}: ${t.y}`); } }
  assert.ok(rail.at(rail.length).p.distanceTo(on.at(0).p) < 0.01, 'one line');
  assert.deepEqual([along(0), along(1)], [0, 1]);
  for (let i = 1; i <= 300; i++) { const k = along(i / 300), v = (k - was) * rail.length * 10; assert.ok(v >= 0 && Math.abs(v - v0) < 0.4, `${i}: ${v0} to ${v}`); was = k; v0 = v; } assert.ok(v0 < 0.3);
});

test('the cat: an ordinary one that grows into the other without a step, goes piece by piece, and can be put back', () => {
  const cat = buildProp('spirit_cat', new LightRig()), box = () => { cat.updateMatrixWorld(true); return new THREE.Box3().setFromObject(cat).getSize(new THREE.Vector3()); }, { set, parts, update } = cat.userData;
  const small = box(); assert.ok(small.y > 0.4 && small.y < 0.7, `${small.y}`); let was = small.y;
  for (let k = 0.02; k <= 1.001; k += 0.02) { set('morph', k); const { y } = box(); assert.ok(y >= was - 0.01 && y - was < 0.07, `${k}: ${was} to ${y}`); was = y; } assert.ok(was > 1.4);
  const seen = (p) => { let n = 0; parts[p].traverse((m) => { if (m.isMesh && m.visible) n++; }); return n; };
  for (const p of ['body', 'tail', 'head']) set(`fade_${p}`, 1); assert.deepEqual(['body', 'tail', 'head'].map(seen), [0, 0, 0]); assert.ok(seen('eyes') > 0);
  set('eyes', 0); update(0.1, 1); assert.ok(parts.eyes.children.every((e) => !e.visible));
  for (const p of ['body', 'tail', 'head']) set(`fade_${p}`, 0); set('eyes', 1); set('morph', 0); assert.ok(Math.abs(box().y - small.y) < 0.02); assert.ok(seen('body') > 0);
});

test('growths come out a ribbon at a time', () => {
  const m = growths(new LightRig(), [{ at: new THREE.Vector3(0, 1, 0), out: new THREE.Vector3(1, 0, 0) }]), n = () => m.geometry.drawRange.count; let was = 0; assert.equal(m.visible, false);
  for (let k = 0.1; k <= 1; k += 0.1) { m.userData.grow(k); assert.ok(n() >= was); was = n(); } m.userData.grow(1); assert.equal(n(), m.geometry.index.count); for (const v of m.geometry.attributes.position.array) assert.ok(Number.isFinite(v));
});

test('what the cat says first is what the owner wrote', () => { assert.equal(CAT.says[0], "So.. what's been taking you so long to find me?"); assert.equal(`${CAT.verb} ${CAT.label}`, 'Interact with the strange wise cat'); });
