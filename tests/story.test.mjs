import test from 'node:test';
import assert from 'node:assert/strict';
import { GameState } from '../game/js/story/state.js';
import { ITEMS } from '../game/js/story/items.js';
import { PROP_ACTIONS } from '../game/js/story/interactions.js';
import { LAYOUT } from '../game/js/house/layout.js';
import { buildProp } from '../game/js/props/index.js';
import { LightRig } from '../game/js/ps1/material.js';
import { TEXTURE_METRES } from '../game/js/ps1/textures.js';
import { pickTarget, blocked, nearestOnPath } from '../game/js/story/pick.js';

const memory = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } });
const KEY = 'the-house/home';

test('fragments are noticed once and survive a reload', () => {
  const store = memory(), s = new GameState(store);
  assert.equal(s.notice('old_fire'), true);
  assert.equal(s.notice('old_fire'), false);
  const again = new GameState(store);
  assert.equal(again.load(), true);
  assert.deepEqual(again.fragments, ['old_fire']);
  assert.equal(GameState.hasSave(store), true);
});

test('there is something to continue even if it could not be stored', () => {
  const angry = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } }, s = new GameState(angry);
  s.load(); assert.equal(s.begun, false);
  s.notice('forest'); assert.equal(s.begun, true);
  s.reset(); assert.equal(s.begun, false);
});

test('corrupt, foreign or unavailable saves start a new game', () => {
  for (const bad of ['{', 'null', '[]', '7', '{"version":99}', '{"version":1,"fragments":"x","switches":[1],"visit":-3}']) {
    const s = new GameState(memory({ [KEY]: bad })); s.load();
    assert.deepEqual([s.fragments, s.switches, s.flags], [[], {}, {}], bad);
  }
  const s = new GameState(memory({ [KEY]: '{"version":1,"fragments":["old_fire","gone","old_fire","constructor"],"visit":2}' })); s.load();
  assert.deepEqual(s.fragments, ['old_fire']);
  const angry = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
  const a = new GameState(angry); assert.equal(a.load(), false); a.notice('forest'); assert.equal(a.has('forest'), true);
  assert.equal(new GameState(null).load(), false);
});

const target = (id, min, max, extra = {}) => ({ id, box: { min: { x: min[0], y: min[1], z: min[2] }, max: { x: max[0], y: max[1], z: max[2] } }, center: { x: (min[0] + max[0]) / 2, y: (min[1] + max[1]) / 2, z: (min[2] + max[2]) / 2 }, ...extra });

test('picks the small thing on top of the big thing, only within reach', () => {
  const counter = target('counter', [-1.5, 0, -2], [1.5, 0.9, -1.4]), tap = target('tap', [-0.1, 0.9, -1.9], [0.1, 1.2, -1.6]);
  const o = { x: 0, y: 1.5, z: 0 }, len = Math.hypot(0.5, 1.7), d = { x: 0, y: -0.5 / len, z: -1.7 / len };
  assert.equal(pickTarget(o, d, [counter, tap], { range: 2.2 }).id, 'tap');
  assert.equal(pickTarget(o, d, [counter, tap], { range: 0.5 }), null);
  assert.equal(pickTarget(o, { x: 0, y: 0, z: 1 }, [counter, tap]), null);
});

test('walls block reach', () => {
  const wall = [{ minX: -1, maxX: 1, minZ: -1.1, maxZ: -1 }];
  assert.equal(blocked({ x: 0, z: 0 }, { x: 0, z: -2 }, wall), true);
  assert.equal(blocked({ x: 0, z: 0 }, { x: 0, z: -0.5 }, wall), false);
  assert.equal(blocked({ x: 3, z: 0 }, { x: 3, z: -2 }, wall), false);
});

test('a drawer that has slid out is still found by looking where it was, where it is, and in between', () => {
  const o = { x: 1.2, y: 1.5, z: 0.4 }, home = { x: 0, y: 0.8, z: 0 }, now = { x: 0.25, y: 0.8, z: 0 }, out = {};
  const angle = (p, q) => { const a = [p.x - o.x, p.y - o.y, p.z - o.z], b = [q.x - o.x, q.y - o.y, q.z - o.z]; return Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / Math.hypot(...a) / Math.hypot(...b))); };
  for (const k of [0, 0.4, 1]) {
    const aim = { x: home.x + (now.x - home.x) * k, y: 0.8, z: 0 }, d = { x: aim.x - o.x, y: aim.y - o.y, z: aim.z - o.z }, L = Math.hypot(d.x, d.y, d.z); for (const a of 'xyz') d[a] /= L;
    nearestOnPath(o, d, home, now, out); assert.ok(angle(out, aim) < 1e-6, `${k}: ${JSON.stringify(out)}`);
  }
  nearestOnPath(o, { x: 0, y: 0, z: 1 }, home, home, out); assert.deepEqual(out, home); // shut: there is only one place
});

test('what is carried and what has happened survive a reload, and starting over forgets them', () => {
  const store = memory(), s = new GameState(store);
  assert.equal(s.take('dog_whistle'), true); assert.equal(s.take('dog_whistle'), false); s.remember('whistle_blown');
  const again = new GameState(store); assert.equal(again.load(), true);
  assert.deepEqual([again.items, again.carries('dog_whistle'), again.knows('whistle_blown'), again.knows('other')], [['dog_whistle'], true, true, false]);
  assert.equal(again.things()[0].title, 'A whistle');
  again.reset(); assert.deepEqual([again.items, again.facts, again.begun], [[], {}, false]);
  assert.throws(() => s.take('sword'), /Unknown item/);
});

test('carrying something is enough to continue', () => { const s = new GameState(memory()); s.take('dog_whistle'); assert.equal(s.begun, true); });

test('a save from before there were items still opens', () => {
  const s = new GameState(memory({ [KEY]: '{"version":1,"fragments":["old_fire"],"switches":{"old_bulb":false},"flags":{"old/cellar":true},"visit":1}' }));
  assert.equal(s.load(), true); assert.deepEqual([s.fragments, s.switches, s.flags, s.items, s.facts], [['old_fire'], { old_bulb: false }, { 'old/cellar': true }, [], {}]);
});

test('unknown or broken items do not cost the journal', () => {
  for (const [items, kept] of [['["gone","dog_whistle","dog_whistle","constructor",7]', ['dog_whistle']], ['"x"', []], ['{"a":1}', []]]) {
    const s = new GameState(memory({ [KEY]: `{"version":1,"fragments":["old_fire"],"items":${items},"facts":[1]}` }));
    assert.equal(s.load(), true); assert.deepEqual([s.fragments, s.items, s.facts], [['old_fire'], kept, {}]);
  }
});

test('every item has words, a picture, a place that exists, and a way to take it', () => {
  for (const [id, i] of Object.entries(ITEMS)) {
    assert.ok(i.title && i.text && i.picture in TEXTURE_METRES, id);
    const p = Object.values(LAYOUT).flatMap((s) => s.props).find((x) => x.id === i.place.prop); assert.ok(p, id);
    assert.ok(buildProp(p.prop, new LightRig(), p.opts).userData.states.includes(i.place.state), id);
    assert.ok(PROP_ACTIONS[`${i.place.prop}/${i.place.state}`], id);
  }
});

test('blowing the whistle is silent, is remembered, and is answered differently after the wolf', () => {
  const state = new GameState(memory()), said = [], g = { state, say: (t) => said.push(t), audio: { play: () => assert.fail('it makes no sound') }, input: { rumble: () => assert.fail('nor does it shake') }, events: { hold() {} } };
  ITEMS.dog_whistle.use.run(g); assert.equal(state.knows('whistle_blown'), true);
  state.remember('event/wolf_at_window'); ITEMS.dog_whistle.use.run(g);
  assert.equal(said.length, 2); assert.notEqual(said[0], said[1]); for (const s of said) assert.doesNotMatch(s, /wolf|dog|window/i);
});

test('the drawer with the whistle in it offers the whistle first, and only then to be shut', async () => {
  const state = new GameState(memory()), taken = [], open = new Set(), a = PROP_ACTIONS['old_sideboard/drawer_1'], val = (v, g) => (typeof v === 'function' ? v(g) : v);
  const g = { state, lies: (id) => !state.carries(id), isOpen: (id) => open.has(id), setOpen: (id, on) => (on ? open.add(id) : open.delete(id)), take: (id) => { taken.push(id); state.take(id); }, audio: { play() {} }, worldPos: () => [0, 0, 0] }, says = () => `${val(a.verb, g)} ${val(a.label, g)}`;
  assert.equal(says(), 'Open the drawer'); await a.run(g); assert.equal(says(), 'Take the whistle'); await a.run(g); assert.deepEqual([taken, open.size], [['dog_whistle'], 1]);
  assert.equal(says(), 'Close the drawer'); await a.run(g); assert.equal(open.size, 0); assert.equal(says(), 'Open the drawer');
  const other = PROP_ACTIONS['old_sideboard/drawer_0']; open.add('old_sideboard/drawer_0'); assert.equal(val(other.verb, g), 'Close');
});

test('blowing it while something is happening is not answered as if nothing were', () => {
  const state = new GameState(memory()), said = [], g = { state, say: (t) => said.push(t), events: { hold() {}, running: 'wolf_at_window' } }; state.remember('event/wolf_at_window');
  ITEMS.dog_whistle.use.run(g); assert.equal(said.length, 1); assert.doesNotMatch(said[0], /^Nothing/);
});

test('nobody says that a lamp is lit, or that something hums, when it does not', async () => {
  const { PROP_ACTIONS } = await import('../game/js/story/interactions.js');
  for (const id of ['old_fridge', 'old_hall_mirror', 'old_tv', 'old_low_shelf', 'old_short_fridge', 'old_washer', 'old_furnace']) {
    const say = (lit) => { let said = null; PROP_ACTIONS[id].run({ isLit: () => lit, isSilent: () => !lit, say: (t) => { said = t; } }); return said; };
    assert.ok(say(true) && say(false) && say(true) !== say(false), id);
  }
});
