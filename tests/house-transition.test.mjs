import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { DoorTransition } from '../game/js/house/transition.js';

const play = (t, dt) => { const log = []; let time = 0; for (let i = 0; i < 5000; i++) { const r = t.update(dt); time += dt; log.push({ r, time }); if (r === 'done') break; } return log; };

test('runs, goes dark exactly once, then is done, in about 2.6 seconds', () => {
  const t = new DoorTransition();
  assert.ok(t.scene instanceof THREE.Scene); assert.ok(t.camera instanceof THREE.PerspectiveCamera); assert.equal(t.active, false);
  for (const style of ['white', 'old', 'pine', 'glass', 'cellar']) for (const dt of [1 / 144, 1 / 60, 1 / 15]) {
    t.start(style); assert.equal(t.active, true);
    const log = play(t, dt), dark = log.filter((l) => l.r === 'dark');
    assert.equal(dark.length, 1); assert.equal(log.at(-1).r, 'done'); assert.equal(t.active, false);
    assert.ok(log.at(-1).time > 2.3 && log.at(-1).time < 2.9, `${log.at(-1).time}`);
    assert.ok(dark[0].time > 1.8 && dark[0].time < log.at(-1).time);
    assert.ok(log.every((l) => ['running', 'dark', 'done'].includes(l.r)));
  }
});

test('dark still comes first when a frame takes forever', () => {
  const t = new DoorTransition(); t.start('white');
  assert.equal(t.update(60), 'dark'); assert.equal(t.update(60), 'done'); assert.equal(t.update(1), 'done');
});

test('skip hurries to dark, still exactly once, and never repeats it', () => {
  const t = new DoorTransition(); t.start('white'); t.update(0.3); t.skip();
  const log = play(t, 1 / 60).map((l) => l.r); assert.equal(log[0], 'dark'); assert.equal(log.filter((r) => r === 'dark').length, 1); assert.ok(log.length < 30);
  t.start('white'); while (t.update(1 / 60) !== 'dark'); t.skip();
  assert.ok(!play(t, 1 / 60).some((l) => l.r === 'dark'));
  t.skip(); assert.equal(t.active, false, 'skipping nothing does nothing');
});

test('start can be reused, and knows its doors', () => {
  const t = new DoorTransition();
  for (let i = 0; i < 3; i++) { t.start('pine'); assert.equal(play(t, 0.05).filter((l) => l.r === 'dark').length, 1); }
  assert.throws(() => t.start('garage'));
});

test('at dark nothing is left to see but black', () => {
  const t = new DoorTransition();
  t.start('white'); while (t.update(1 / 60) !== 'dark');
  let seen = 0; t.scene.traverseVisible((o) => { if (o.isMesh) seen++; }); assert.equal(seen, 0, 'a mesh is still visible');
  assert.equal(t.scene.background.getHex(), 0);
});

test('the camera only ever drifts forward, and passes through the open door without touching it', () => {
  const t = new DoorTransition();
  for (const style of ['white', 'old', 'pine', 'glass', 'cellar']) {
    t.start(style); let z = t.camera.position.z, passed = false; const p = new THREE.Vector3();
    while (t.update(1 / 60) !== 'dark') {
      assert.ok(t.camera.position.z <= z + 1e-9, 'moves backwards'); assert.ok(z - t.camera.position.z < 0.08, 'lurches'); z = t.camera.position.z;
      if (z < 0.1) passed = true;
      const leaves = []; t.scene.traverseVisible((o) => { if (o.name === 'leaf') leaves.push(o); });
      assert.equal(leaves.length, style === 'glass' ? 2 : 1);
      for (const leaf of leaves) {
        leaf.updateWorldMatrix(true, true); let gap = Infinity;
        leaf.traverse((o) => { if (o.isMesh && o.userData.tex !== 'brass') { o.geometry.computeBoundingBox(); gap = Math.min(gap, o.geometry.boundingBox.distanceToPoint(o.worldToLocal(p.copy(t.camera.position)))); } });
        assert.ok(gap > 0.12, `${style}: camera ${gap.toFixed(3)} m from the door`);
      }
    }
    assert.ok(passed, `${style} never went through: ${z}`);
  }
});

test('the camera takes the shape of whatever it is drawn to', () => {
  const t = new DoorTransition(); t.start('white');
  t.scene.onBeforeRender(null, t.scene, t.camera, { width: 520, height: 240 });
  assert.ok(Math.abs(t.camera.aspect - 520 / 240) < 1e-9);
});

test('a door hinged on the right and pulled opens towards you, clear of the camera', () => {
  const t = new DoorTransition(), p = new THREE.Vector3();
  t.start('cellar', { hinge: 'right', pull: true });
  let widest = 0;
  while (t.update(1 / 60) !== 'dark') {
    const leaves = []; t.scene.traverseVisible((o) => { if (o.name === 'leaf') leaves.push(o); });
    assert.equal(leaves.length, 1); const [leaf] = leaves;
    assert.ok(leaf.position.x > 0, 'hinged on the right');
    widest = Math.max(widest, leaf.rotation.y * leaf.userData.swing);
    leaf.updateWorldMatrix(true, true); let gap = Infinity;
    leaf.traverse((o) => { if (o.isMesh && o.userData.tex !== 'brass') { o.geometry.computeBoundingBox(); gap = Math.min(gap, o.geometry.boundingBox.distanceToPoint(o.worldToLocal(p.copy(t.camera.position)))); } });
    assert.ok(gap > 0.12, `camera ${gap.toFixed(3)} m from the door`);
    if (widest > 0.5) assert.ok(new THREE.Box3().setFromObject(leaf).max.z > 0.3, 'it comes out on our side');
  }
  assert.ok(widest > 1.5, 'and it opens');
});

test('the lever goes down before the door moves, and is up again before you are through; no door has a round knob', () => {
  const t = new DoorTransition(), box = new THREE.Box3();
  for (const [style, how] of [['white'], ['old'], ['pine'], ['cellar'], ['cellar', { hinge: 'right', pull: true }]]) {
    t.start(style, how); let lowest = 0, atMove = null, last = 0;
    const leaf = () => { let l; t.scene.traverseVisible((o) => { if (o.name === 'leaf') l = o; }); return l; }, { levers } = leaf().userData;
    assert.equal(levers.length, 2, `${style}: one on each side`);
    const tip = () => { leaf().updateWorldMatrix(true, true); return box.setFromObject(levers[0]).min.y; }, rest = tip();
    while (t.update(1 / 60) !== 'dark') { const down = rest - tip(); if (atMove === null && Math.abs(leaf().rotation.y) > 0.02) atMove = down; lowest = Math.max(lowest, down); last = down; }
    assert.ok(lowest > 0.03 && lowest < 0.12, `${style}: the tip sinks ${lowest}`); assert.ok(atMove > lowest * 0.9, `${style}: down before the door opens (${atMove})`); assert.ok(last < 0.001, `${style}: and up again`);
  }
});
