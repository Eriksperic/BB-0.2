import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TEXTURE_METRES, getPixels, getTexture, warmTextures } from '../game/js/ps1/textures.js';
import * as surfaces from '../game/js/ps1/art-surfaces.js';
import * as scenes from '../game/js/ps1/art-scenes.js';
import { Px, noise, rng } from '../game/js/ps1/paint.js';
import { LightRig } from '../game/js/ps1/material.js';
import { DustMotes } from '../game/js/ps1/motes.js';

const NAMES = Object.keys(TEXTURE_METRES);
const ALPHA = ['leaf_spray', 'spray_gold', 'tree_line'];
const TILING = ['ceiling', 'wolf_fur', 'wood_dark', 'fabric_couch', 'sheet', 'towel',
  'metal_fridge', 'plastic_white', 'counter', 'glass', 'brass', 'porcelain', 'glass', 'water', 'pine_floor', 'pine_boards', 'pine_orange', 'tile_green', 'wallpaper_old', 'gingham', 'pine_ceiling', 'seat_cloth', 'wall_border', 'wallpaper_old_hall', 
  'floor_tile_brown', 'floor_chequer', 'tile_white', 'parquet', 'plaster_pink', 'wallpaper_leaf', 'wallpaper_plain', 'wallpaper_blue', 'border_space', 'curtain_flowers', 'blind_stars', 'rug_shag', 'cushion_lines', 'stone_sill', 'towel_check', 'cellar_floor', 'cellar_wall', 'brick_fire', 'blanket_grey', 'wicker', 'brick_wall', 'roof_tile', 'roof_corrugated', 'timber_red', 'grass_lawn', 'grass_field', 'leaf_mass', 'leaf_gold'];

test('every texture paints: sane size, right length, a small 15-bit palette', () => {
  for (const name of NAMES) {
    const { width: w, height: h, data } = getPixels(name);
    assert.ok(w >= 16 && w <= 128 && h >= 16 && h <= 128 && w % 4 === 0 && h % 4 === 0, `${name} ${w}x${h}`);
    assert.ok(data instanceof Uint8Array && data.length === w * h * 4, name);
    const colours = new Set();
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      colours.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      for (let k = 0; k < 3; k++) assert.equal(data[i + k], ((data[i + k] >> 3) << 3) | (data[i + k] >> 5), `${name} is not 15-bit`);
    }
    assert.ok(colours.size <= 48 && (colours.size >= 4 || ALPHA.includes(name)), `${name}: ${colours.size} colours`);
  }
});

test('photos share one shape', () => {
  for (const n of ['photo_blank_0', 'photo_blank_1', 'photo_blank_2', 'photo_blank_3']) { const { width, height } = getPixels(n); assert.deepEqual([width, height], [128, 96], n); }
});

test('painting is deterministic', () => {
  for (const [mod, name] of [[surfaces, 'ceiling'], [surfaces, 'counter'], [scenes, 'photo_blank_0']]) assert.deepEqual(mod[name]().data, mod[name]().data, name);
});

test('unknown names throw, including names inherited from Object', () => {
  assert.throws(() => getPixels('nope'), /Unknown texture/); assert.throws(() => getPixels('toString'), /Unknown texture/);
});

test('only the cut-outs have transparency, and they really have it', () => {
  for (const name of NAMES) {
    const { data } = getPixels(name); let clear = 0, solid = 0;
    for (let i = 3; i < data.length; i += 4) { if (data[i] === 0) clear++; else solid++; if (!ALPHA.includes(name)) assert.equal(data[i], 255, name); }
    if (ALPHA.includes(name)) assert.ok(clear > data.length / 4 * 0.15 && solid > 40, `${name}: ${clear} clear, ${solid} solid`);
    const t = getTexture(name); assert.equal(t.magFilter, name.startsWith('toon_') ? THREE.LinearFilter : THREE.NearestFilter); // only the bottom of the mine is smooth
    assert.equal(t.generateMipmaps, !ALPHA.includes(name), name);
  }
});

test('tiling textures have no seam: the wrap is no rougher than the roughest place inside', () => {
  for (const name of TILING) {
    const { width: w, height: h, data } = getPixels(name), at = (x, y, k) => data[(y * w + x) * 4 + k];
    const step = (n, len, get) => { let s = 0; for (let i = 0; i < len; i++) for (let k = 0; k < 3; k++) s += Math.abs(get(n, i, k)); return s / len / 3; };
    const cols = Array.from({ length: w }, (_, x) => step(x, h, (a, i, k) => at(a, i, k) - at((a + 1) % w, i, k)));
    const rows = Array.from({ length: h }, (_, y) => step(y, w, (a, i, k) => at(i, a, k) - at(i, (a + 1) % h, k)));
    for (const [axis, d] of [['x', cols], ['y', rows]]) { const seam = d.pop(), worst = Math.max(...d); assert.ok(seam <= worst * 1.1 + 1, `${name} ${axis}: seam ${seam.toFixed(1)}, worst inside ${worst.toFixed(1)}`); }
  }
});

test('ceilings stay low in contrast', () => {
  for (const name of ['ceiling']) {
    const { data } = getPixels(name), l = []; for (let i = 0; i < data.length; i += 4) l.push(data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11);
    const m = l.reduce((a, b) => a + b) / l.length, sd = Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); assert.ok(sd < 15, `${name} sd ${sd.toFixed(1)}`);
  }
});

test('getTexture is cached and stores rows bottom-up', () => {
  const t = getTexture('clock_face'), { width: w, height: h, data } = getPixels('clock_face');
  assert.equal(t, getTexture('clock_face')); assert.deepEqual(t.image.data.slice(0, w * 4), data.slice((h - 1) * w * 4));
});

test('warmTextures finishes', async () => { await warmTextures(['glass', 'brass'], 0); });

test('paint: noise wraps, drawing clips or wraps', () => {
  const n = noise(rng('t'), 5, 3); assert.ok(Math.abs(n(0, 0.4) - n(1, 0.4)) < 1e-6); assert.ok(Math.abs(n(0.3, 0) - n(0.3, 1)) < 1e-6);
  const clip = new Px(8, 8, 0).rect(6, 6, 5, 5, 0xffffff), wrap = new Px(8, 8, 0, { wrap: true }).rect(6, 6, 5, 5, 0xffffff);
  assert.equal(clip.d[0], 0); assert.equal(wrap.d[0], 255);
});

test('motes build without a GPU', () => {
  const rig = new LightRig(); rig.addLight({ id: 'a', position: [1, 2, 1] });
  const m = new DustMotes({ rig, bounds: [0, 6, 0, 5], count: 50 }); m.update(0.016, 1);
  assert.deepEqual(m.uniforms.uSpan.value.toArray().map((v) => +v.toFixed(2)), [6, 2.35, 5]); assert.equal(m.object.geometry.attributes.position.count, 50);
  assert.deepEqual(new DustMotes({ rig, bounds: { min: [1, 0.5, 2], max: [2, 2, 4] }, count: 5 }).uniforms.uSpan.value.toArray(), [1, 1.5, 2]);
});

test('no two art files paint a texture of the same name', async () => {
  const seen = new Map(), { readdirSync } = await import('node:fs'), dir = new URL('../game/js/ps1/', import.meta.url);
  for (const f of readdirSync(dir).filter((n) => /^art-.*\.js$/.test(n))) for (const [name, v] of Object.entries(await import(new URL(f, dir)))) if (typeof v === 'function') { assert.ok(!seen.has(name), `${name} is in both ${seen.get(name)} and ${f}`); seen.set(name, f); }
});

test('the workers have a painter for every texture', async () => {
  const { PAINTERS } = await import('../game/js/ps1/painters.js');
  for (const name of NAMES) assert.equal(typeof PAINTERS[name], 'function', name);
});
