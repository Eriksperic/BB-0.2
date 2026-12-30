import test from 'node:test';
import assert from 'node:assert/strict';
import { Events } from '../game/js/story/events.js';
import { GameState } from '../game/js/story/state.js';

const memory = () => ({ d: {}, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } });
const world = (store = memory()) => { const state = new GameState(store); state.load(); return { time: 0, state, log: [] }; };
/** An event that is over after `lasts` seconds and logs what is done to it. */
const event = (id, { ready = () => true, lasts = 1, ...more } = {}) => ({ id, when: ready, start(g) { let t = 0; g.log.push(`${id} start`); return { update: (dt) => (t += dt) >= lasts - 1e-9, stop: () => g.log.push(`${id} stop`) }; }, ...more });
const run = (e, g, seconds) => { for (let i = 0; i < Math.round(seconds * 10); i++) { g.time += 0.1; e.update(0.1); } };

test('an event starts when it is ready, once, and is remembered from the start', () => {
  const store = memory(), g = world(store); let ready = false; const list = [event('a', { ready: () => ready })], e = new Events(list, g);
  run(e, g, 2); assert.deepEqual([g.log, e.running], [[], null]);
  ready = true; run(e, g, 0.1); assert.deepEqual([g.log, e.running, g.state.knows('event/a')], [['a start'], 'a', true]);
  run(e, g, 3); assert.deepEqual([g.log, e.running], [['a start', 'a stop'], null]);
  const later = world(store), again = new Events(list, later); run(again, later, 2); assert.deepEqual(later.log, []);
});

test('one at a time, in order', () => {
  const g = world(), e = new Events([event('a'), event('b')], g);
  run(e, g, 5); assert.deepEqual(g.log, ['a start', 'a stop', 'b start', 'b stop']);
});

test('hold waits in game time', () => {
  const g = world(), e = new Events([event('a')], g); e.hold('a', 4);
  run(e, g, 3.9); assert.deepEqual(g.log, []); run(e, g, 0.3); assert.deepEqual(g.log, ['a start']);
});

test('reset forgets holds, and ends what is running', () => {
  const g = world(), e = new Events([event('a')], g); e.hold('a', 60); e.reset(); run(e, g, 0.2); assert.equal(e.running, 'a');
  e.reset(); assert.deepEqual([e.running, g.log], [null, ['a start', 'a stop']]);
});

test('stop ends it at once and it does not come back', () => {
  const g = world(), e = new Events([event('a')], g); run(e, g, 0.3); e.stop(); e.stop();
  assert.deepEqual([g.log, e.running], [['a start', 'a stop'], null]); run(e, g, 3); assert.equal(g.log.length, 2);
});

test('build is called once for each event, and its result reaches when and start', () => {
  const seen = [], g = world(), actor = { name: 'wolf' };
  const e = new Events([{ id: 'a', build: (x) => { seen.push(x === g ? 'build' : 'wrong game'); return actor; }, when: (x, a) => { seen.push(a === actor); return true; }, start: (x, a) => { seen.push(a === actor); return { update: () => true, stop() {} }; } }], g);
  assert.deepEqual(seen, ['build']); run(e, g, 1); assert.deepEqual(seen, ['build', true, true]);
});

test('an event that throws ends and leaves the others alone', (t) => {
  const errors = t.mock.method(console, 'error', () => {});
  for (const where of ['when', 'start', 'update']) {
    errors.mock.resetCalls(); const boom = () => { throw new Error(where); }, g = world(), bad = event('a');
    if (where === 'update') bad.start = () => ({ update: boom, stop: () => g.log.push('a stop') }); else bad[where] = boom;
    const e = new Events([bad, event('b')], g); run(e, g, 3);
    assert.deepEqual(g.log, [...(where === 'update' ? ['a stop'] : []), 'b start', 'b stop'], where); assert.equal(errors.mock.callCount(), 1, where);
  }
});

test('an event that cannot tidy up after itself does not stop you from leaving the room', (t) => {
  const errors = t.mock.method(console, 'error', () => {}), g = world(), bad = event('a', { lasts: 60 }), start = bad.start;
  bad.start = (x) => ({ ...start(x), stop() { throw new Error('stuck'); } });
  const e = new Events([bad, event('b')], g); run(e, g, 0.5); assert.equal(e.running, 'a');
  e.stop(); assert.equal(e.running, null); assert.equal(errors.mock.callCount(), 1); run(e, g, 2); assert.ok(g.log.includes('b stop'), 'and others still happen');
});
