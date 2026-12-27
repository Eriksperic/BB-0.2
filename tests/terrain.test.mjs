import test from 'node:test';
import assert from 'node:assert/strict';
import { groundY, TREES } from '../game/js/house/terrain.js';
import { buildOutside } from '../game/js/house/outside.js';

test('level round the house, so that nothing comes up through the floor', () => {
  for (let x = -14.4; x <= 4.6; x += 0.5) for (let z = -9.2; z <= 0.9; z += 0.5) assert.equal(Math.abs(groundY(x, z)), 0, `${x}, ${z}`);
});

test('the land rises behind the kitchen and falls towards the road, with no steps in it', () => {
  assert.ok(groundY(-4, 20) > 1, `${groundY(-4, 20)}`); assert.ok(groundY(-8, -40) < -1.5, `${groundY(-8, -40)}`);
  for (let x = -60; x < 50; x += 0.7) for (let z = -55; z < 45; z += 0.7) assert.ok(Math.abs(groundY(x + 0.25, z) - groundY(x, z)) < 0.4 && Math.abs(groundY(x, z + 0.25) - groundY(x, z)) < 0.4, `step at ${x}, ${z}`);
});

test('the grass lies on the land', () => {
  let n = 0;
  buildOutside().scene.traverse((m) => {
    if (!m.isMesh || !/^grass_/.test(m.userData.tex ?? '')) return;
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++, n++) assert.ok(Math.abs(p.getY(i) - groundY(p.getX(i), p.getZ(i))) < 1e-4, `${p.getX(i)}, ${p.getZ(i)}`);
  });
  assert.ok(n > 500);
});

test('the trees are all there, and none of them in the house', () => {
  assert.equal(TREES.length, 96);
  for (const [x, z, h, r, kind] of TREES) { assert.ok(h > 2 && h < 30 && r > 0.3 && r < 6 && (kind === 0 || kind === 1) && Math.abs(x + 7) < 80 && Math.abs(z + 4) < 80); assert.ok(!(x > -14.5 && x < 4.8 && z > -9.4 && z < 1), `${x}, ${z}`); }
});
