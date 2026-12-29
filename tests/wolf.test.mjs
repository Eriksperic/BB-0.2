import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { atWindow, paneSeen, wolfAtWindow, SCHEDULE, DROP, OVER } from '../game/js/story/wolf-at-window.js';
import { Events, EVENTS } from '../game/js/story/events.js';
import { GameState } from '../game/js/story/state.js';
import { ITEMS } from '../game/js/story/items.js';

const N = { x: 1.6, z: -3.2, yaw: 0, pitch: 0 };

test('close to the window and facing it, however often you have turned round', () => {
  assert.ok(atWindow(N));
  for (const turns of [-3, -1, 1, 5]) { assert.ok(atWindow({ ...N, yaw: turns * 2 * Math.PI + 0.3 })); assert.ok(!atWindow({ ...N, yaw: turns * 2 * Math.PI + Math.PI })); }
  for (const p of [{ z: -2.9 }, { x: 0.5 }, { x: 2.5 }, { yaw: 1.2 }, { yaw: -1.2 }, { pitch: -1 }]) assert.ok(!atWindow({ ...N, ...p }), JSON.stringify(p));
});

test('the half you look through, without wavering at the post', () => {
  assert.equal(paneSeen({ ...N, x: 1.2 }), -1); assert.equal(paneSeen({ ...N, x: 2 }), 1);
  assert.equal(paneSeen({ ...N, x: 1.7, yaw: 0.6 }), -1, 'looking left across the post');
  assert.equal(paneSeen({ ...N, x: 1.65 }, -1), -1); assert.equal(paneSeen({ ...N, x: 1.7 }, -1), 1);
});

/** A game with nobody drawing it. go(seconds) plays on; heard and shaken are what came out of it. */
function play({ lit = true } = {}) {
  const store = { getItem: () => null, setItem() {} }, dining = new THREE.Group(), g = {
    time: 0, spaceId: 'old_living', state: new GameState(store), heard: [], shaken: [], room: 'old_dining', lit,
    player: { position: new THREE.Vector3(1.2, 0, -3.2), yaw: 0, pitch: 0 }, space: { roomAt: () => ({ id: g.room }) }, spaces: { old_living: { roomGroups: { old_dining: dining }, animated: [] } },
    isLit: () => g.lit, audio: { play: (name, { position }) => g.heard.push({ name, position, at: g.time }) }, input: { rumble: (k) => g.shaken.push(k) }, say() {},
  };
  g.events = new Events([wolfAtWindow], g); g.state.take('dog_whistle');
  g.blow = () => ITEMS.dog_whistle.use.run(g);
  g.go = (s) => { for (let i = 0; i < Math.round(s * 60); i++) { g.time += 1 / 60; g.events.update(1 / 60); for (const o of g.spaces.old_living.animated) o.userData.update(1 / 60, g.time); } };
  g.wolf = dining.getObjectByName('wolf');
  g.seen = () => { let n = 0; g.wolf.traverseVisible((o) => { if (o.isMesh) n++; }); return n > 0; };
  g.x = () => { g.wolf.updateMatrixWorld(true); return g.wolf.userData.parts.head.getWorldPosition(new THREE.Vector3()).x; };
  return g;
}

test('it is one of the things that happen in the game', () => { assert.ok(EVENTS.includes(wolfAtWindow)); assert.equal(wolfAtWindow.id, 'wolf_at_window'); });

test('it needs the whistle, and then a moment', () => {
  const g = play(); g.go(10); assert.deepEqual([g.events.running, g.heard.length, g.seen()], [null, 0, false]);
  g.blow(); g.go(3.9); assert.equal(g.events.running, null); g.go(0.3); assert.equal(g.events.running, 'wolf_at_window'); assert.ok(g.seen());
  assert.equal(g.heard[0].name, 'wolf_bark'); assert.equal(g.shaken[0], 1);
});

test('it is over after four seconds, and never comes again', () => {
  const g = play(); g.blow(); g.go(4.02); assert.equal(g.events.running, 'wolf_at_window'); g.go(OVER - 0.1); assert.ok(g.events.running); g.go(0.2);
  assert.deepEqual([g.events.running, g.seen()], [null, false]);
  const n = (name) => g.heard.filter((h) => h.name === name).length; assert.deepEqual([n('wolf_bark'), n('glass_thud'), n('wolf_growl')], [6, 6, 3]);
  assert.ok(g.heard.every((h) => h.position[2] === -3.7 && Math.abs(h.position[0] - 1.26) < 0.05), 'all of it from the window');
  g.blow(); g.go(60); assert.equal(g.heard.length, 15); assert.equal(g.seen(), false);
});

test('it follows to the other half, sliding, and does not last longer for it', () => {
  const g = play(); g.blow(); g.go(5); assert.ok(Math.abs(g.x() - 1.26) < 0.06, `${g.x()}`);
  g.player.position.x = 2; g.go(0.3); const on = g.x(); assert.ok(on > 1.4 && on < 1.8, `on its way: ${on}`); g.go(0.7); assert.ok(Math.abs(g.x() - 1.94) < 0.06, `${g.x()}`);
  assert.ok(g.events.running); g.go(2.2); assert.equal(g.events.running, null);
});

test('leaving the room ends it early', () => {
  const g = play(); g.blow(); g.go(5); g.room = 'old_living'; const n = g.heard.length; g.go(0.6); assert.deepEqual([g.events.running, g.seen(), g.heard.length], [null, false, n]);
});

test('turning round or backing away does not', () => {
  const g = play(); g.blow(); g.go(5); g.player.yaw = Math.PI; g.player.position.z = -1; g.go(2); assert.equal(g.events.running, 'wolf_at_window');
});

test('stopped in the middle, nothing is left', () => {
  const g = play(); g.blow(); g.go(5); g.events.stop(); const n = g.heard.length; assert.equal(g.seen(), false); g.go(10); assert.deepEqual([g.seen(), g.heard.length], [false, n]);
});

test('with every lamp out it can still be seen', () => {
  const g = play({ lit: false }); g.blow(); g.go(5); let eyes = 0, ambient = null;
  g.wolf.traverseVisible((o) => { if (!o.isMesh) return; const u = o.material.uniforms; ambient = u.uAmbient.value; if (u.uEmissive.value === 1) eyes++; });
  assert.ok(Math.min(ambient.r, ambient.g, ambient.b) >= 0.25, JSON.stringify(ambient)); assert.ok(eyes > 0);
  const dark = ambient.r; g.lit = true; g.go(0.5); assert.ok(ambient.r > dark, 'brighter when a lamp is lit');
});

test('its breath stays on the glass for a while, then goes', () => {
  const g = play(), breath = () => Math.max(...g.spaces.old_living.roomGroups.old_dining.getObjectByName('window_glass').userData.breath); assert.equal(breath(), 0);
  g.blow(); g.go(7); assert.ok(breath() > 0.6); g.go(2); const fading = breath(); assert.ok(fading > 0 && fading < 0.8); g.go(3); assert.equal(breath(), 0);
});

test('the schedule is in order and ends before it drops', () => { for (let i = 1; i < SCHEDULE.length; i++) assert.ok(SCHEDULE[i][0] >= SCHEDULE[i - 1][0]); assert.ok(SCHEDULE.at(-1)[0] < DROP && DROP < OVER); });
