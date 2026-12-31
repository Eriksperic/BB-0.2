import test from 'node:test';
import assert from 'node:assert/strict';
import { LAYOUT } from '../game/js/house/layout.js';
import { buildSpace } from '../game/js/house/space.js';
import { Darkness } from '../game/js/house/darkness.js';
import { FUSES, fuseKey, powered, hushed } from '../game/js/house/fuses.js';
import { LightRig, MAX_LIGHTS } from '../game/js/ps1/material.js';
import { GameState } from '../game/js/story/state.js';
import { houseEmitters } from '../game/js/audio/placement.js';

const spaces = Object.fromEntries(Object.keys(LAYOUT).map((id) => [id, buildSpace(id)]));
const props = Object.values(LAYOUT).flatMap((s) => s.props), START = (id) => (props.find((p) => p.id === id).opts?.on ? 1 : 0);
const bright = (id, room) => { const c = spaces[id].rigs[room].uniforms.uAmbient.value; return c.r * 0.3 + c.g * 0.59 + c.b * 0.11; };
const settle = (d, id, room, level, seconds = 20) => { for (let i = 0; i < seconds * 30; i++) d.update(1 / 30, id, room, level); };

test('only lit lights are worked out, and there is room for more than eight', () => {
  const rig = new LightRig(); assert.ok(MAX_LIGHTS >= 16);
  for (let i = 0; i < 10; i++) rig.addLight({ id: `l${i}`, position: [i, 1, 0], intensity: i % 2, bounds: i === 9 ? [1, 2, 3, 4] : null });
  assert.equal(rig.uniforms.uLightCount.value, 5); assert.equal(rig.uniforms.uLightPos.value[0].x, 1);
  assert.deepEqual(rig.uniforms.uLightBounds.value[4].toArray(), [1, 2, 3, 4]);
  rig.light('l9').intensity = 0; rig.light('l0').intensity = 1; rig.update();
  assert.deepEqual(rig.uniforms.uLightBounds.value[4].toArray(), [-1000, 1000, -1000, 1000], 'no bounds left over from the one that had the place before');
});

test('a room shares the lights and has a base light of its own', () => {
  const { rig, rigs } = spaces.old;
  assert.equal(rigs.old_hall.uniforms.uLightPos, rig.uniforms.uLightPos); assert.notEqual(rigs.old_hall.uniforms.uAmbient, rigs.old_kitchen.uniforms.uAmbient);
  rigs.old_hall.uniforms.uAmbient.value.setHex(0); assert.equal(rigs.old_kitchen.uniforms.uAmbient.value.getHex(), LAYOUT.old.rig.ambient); assert.equal(rig.uniforms.uAmbient.value.getHex(), LAYOUT.old.rig.ambient);
});

test('with the lamps that are on when you wake, every room is exactly as it was painted', () => {
  const d = new Darkness(spaces);
  for (const [id, s] of Object.entries(spaces)) for (const r of s.layout.rooms) {
    settle(d, id, r.id, START, 3); const u = s.rigs[r.id].uniforms;
    assert.equal(u.uAmbient.value.getHex(), s.layout.rig.ambient, r.id); assert.equal(u.uFogColor.value.getHex(), s.layout.rig.fogColor, r.id); assert.ok(Math.abs(u.uLevel.value - 1) < 1e-6);
    for (const l of s.layout.lights) if (l.from || l.outdoors) assert.ok(Math.abs(s.rig.light(l.id).intensity - l.intensity) < 1e-6, l.id);
  }
});

test('with every lamp out every room is dark, but not black once you are used to it', () => {
  const d = new Darkness(spaces);
  for (const [id, s] of Object.entries(spaces)) for (const r of s.layout.rooms) {
    settle(d, id, r.id, START); const day = bright(id, r.id); settle(d, id, r.id, () => 0);
    const k = bright(id, r.id) / day; assert.ok(k > 0.1 && k < 0.25, `${r.id}: ${k}`);
  }
});

test('eyes: a dark room is darker from a lit one, and opens up slowly when you stand in it', () => {
  const d = new Darkness(spaces), level = (id) => (id === 'old_dining_lamp' || id === 'old_floor_lamp' ? 0 : START(id));
  settle(d, 'old_living', 'old_living', level); const from = bright('old_living', 'old_dining'), lit = bright('old_living', 'old_living');
  assert.ok(from < lit * 0.16, 'very dark through the doorway');
  settle(d, 'old_living', 'old_dining', level, 1); const soon = bright('old_living', 'old_dining'); settle(d, 'old_living', 'old_dining', level, 12); const later = bright('old_living', 'old_dining');
  assert.ok(soon < later * 0.8 && later > from * 2, `${from} ${soon} ${later}`);
  settle(d, 'old_living', 'old_living', level, 1.5); assert.ok(bright('old_living', 'old_dining') < later * 0.6, 'and it is lost again quickly in the light');
  assert.equal(bright('old_living', 'old_living'), lit, 'the lit room has not changed');
});

test('light falls through an open doorway into the dark room, and only into that', () => {
  const d = new Darkness(spaces), out = new Set(['old_dining_lamp', 'old_floor_lamp']), { rig } = spaces.old_living, through = (a, b) => rig.lights.filter((l) => l.id.startsWith(`through_${a}_${b}`)).map((l) => l.intensity), dark = (id) => (out.has(id) ? 0 : START(id));
  settle(d, 'old_living', 'old_living', START); assert.ok([...through('old_living', 'old_dining'), ...through('old_dining', 'old_living')].every((i) => i === 0), 'nothing between two lit rooms');
  settle(d, 'old_living', 'old_living', dark); const [door, hatch] = through('old_living', 'old_dining'); assert.ok(door > 0.5 && hatch > 0.05 && hatch < door, `${door} ${hatch}`); assert.ok(through('old_dining', 'old_living').every((i) => i === 0));
  for (const lamps of [dark, (id) => (out.has(id) ? 1 : 0)]) { settle(d, 'old_living', 'old_living', lamps); const lit = Math.max(bright('old_living', 'old_living'), bright('old_living', 'old_dining')); for (const f of spaces.old_living.frames) { const c = f.rig.uniforms.uAmbient.value; assert.ok(Math.abs(c.r * 0.3 + c.g * 0.59 + c.b * 0.11 - lit) < 1e-6, 'the frame is as light as the lighter room'); } }
  settle(d, 'old_living', 'old_dining', () => 0); assert.ok(through('old_living', 'old_dining').every((i) => i === 0), 'no light from a dark room');
  for (const s of Object.values(spaces)) for (const l of s.rig.lights) assert.ok([l.position.x, l.position.y, l.position.z, l.intensity].every(Number.isFinite), l.id);
});

test('the garden sinks as you get used to the dark, and comes back', () => {
  const d = new Darkness(spaces), s = spaces.old_living, k = () => s.outdoors[0].uniform.value.r / s.outdoors[0].base.r;
  settle(d, 'old_living', 'old_living', START); assert.ok(Math.abs(k() - 1) < 1e-6);
  settle(d, 'old_living', 'old_living', () => 0); assert.ok(k() > 0.2 && k() < 0.6, `${k()}`);
  d.reset(); d.update(0, 'old_living', 'old_living', START); assert.ok(Math.abs(k() - 1) < 1e-6);
});

test('a drop of light helps a little: the fire alone, or one lamp of several', () => {
  const d = new Darkness(spaces), only = (...ids) => (id) => (ids.includes(id) ? 1 : 0), at = (level) => { settle(d, 'old_living', 'old_living', level); return bright('old_living', 'old_living'); };
  const none = at(() => 0), fire = at(only('old_fire')), ceiling = at(only('old_fire', 'old_living_lamp')), all = at(START);
  assert.ok(none < fire && fire < ceiling && ceiling < all); assert.ok(fire < all * 0.4, 'the fire does not light the room');
});

test('27 fuses, and nothing is on two of them', () => {
  assert.equal(FUSES.length, 27); const fed = FUSES.flatMap((f) => f.feeds);
  assert.equal(new Set(fed).size, fed.length); for (const id of [...fed, ...FUSES.flatMap((f) => f.hushes ?? [])]) assert.ok(props.some((p) => p.id === id), id);
  assert.equal(FUSES.filter((f) => !f.says).length, 1, 'one has nothing written by it'); for (const f of FUSES) for (const word of f.says.split(' ')) assert.ok(word.length <= 11, `${word} is too long for the box`);
  const FIRE = ['old_fire', 'old_furnace'];
  for (const p of props) if (p.light) assert.equal(fed.includes(p.id), !FIRE.includes(p.id), `${p.id} ${FIRE.includes(p.id) ? 'burns' : 'needs a fuse'}`);
  const own = ['old_meter', 'old_clock', 'old_door_clock', 'old_tap'];
  for (const e of houseEmitters()) { const id = e.id.split('/')[1]; assert.ok(fed.includes(id) || own.includes(id) || FUSES.some((f) => f.hushes?.includes(id)), `${id} hums without power`); }
});

test('a fuse is a switch like any other in the save', () => {
  const store = { v: null, getItem() { return this.v; }, setItem(k, v) { this.v = v; } }, s = new GameState(store), n = FUSES.findIndex((f) => f.feeds.includes('old_bulb'));
  assert.ok(powered('old_bulb', s.switches)); s.setSwitch(fuseKey(n), false); assert.ok(!powered('old_bulb', s.switches)); assert.ok(powered('old_bedside_a', s.switches)); assert.ok(powered('old_fire', s.switches));
  const again = new GameState(store); again.load(); assert.ok(!powered('old_bulb', again.switches)); again.setSwitch(fuseKey(n), true); assert.ok(powered('old_bulb', again.switches));
  const pump = FUSES.findIndex((f) => f.hushes?.includes('old_furnace')); assert.ok(!hushed('old_furnace', s.switches)); s.setSwitch(fuseKey(pump), false); assert.ok(hushed('old_furnace', s.switches)); assert.ok(powered('old_furnace', s.switches));
});
