import test from 'node:test';
import assert from 'node:assert/strict';
import { MODES, modeOf, offered } from '../game/js/story/modes.js';
import { GameState } from '../game/js/story/state.js';
import { ITEMS } from '../game/js/story/items.js';
import { EVENTS } from '../game/js/story/events.js';
import { PROP_ACTIONS } from '../game/js/story/interactions.js';

test('the plain link explores; the keyword opens the story, however a phone spells it', () => {
  for (const q of ['', '?', '?room=old', '?debug', '?storybook', '?room=story']) assert.equal(modeOf(q), 'explore', q);
  for (const q of ['?story', '?Story', '?STORY=', '?story=1', '?debug&story', '?story&room=old']) assert.equal(modeOf(q), 'story', q);
});

test('whatever is not marked for exploring stays out of it', () => {
  const list = [{ id: 'a' }, { id: 'b', explore: true }, { id: 'c', explore: false }];
  assert.deepEqual(offered(list, 'explore').map((x) => x.id), ['b']); assert.deepEqual(offered(list, 'story'), list);
});

test('exploring has no horror in it: nothing to carry, and no events but the five glasses of water', () => {
  assert.deepEqual(offered(EVENTS, 'explore').map((e) => e.id), ['five_glasses']); assert.deepEqual(offered(Object.values(ITEMS), 'explore'), []);
  assert.ok(offered(EVENTS, 'story').length > 0 && offered(Object.values(ITEMS), 'story').length > 0);
});

test('the modes keep separate journals, and the one players already have belongs to exploring', () => {
  const m = new Map(), store = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(MODES.explore.save, 'the-house/home'); assert.notEqual(MODES.story.save, MODES.explore.save); assert.notEqual(MODES.story.save, 'the-house/save');
  const a = new GameState(store, MODES.explore.save), b = new GameState(store, MODES.story.save); a.notice('old_fire'); b.take('dog_whistle');
  const c = new GameState(store, MODES.explore.save), d = new GameState(store, MODES.story.save); c.load(); d.load();
  assert.deepEqual([c.fragments, c.items, d.fragments, d.items], [['old_fire'], [], [], ['dog_whistle']]);
});

test('where nothing lies in it, the middle drawer is a drawer like the others', () => {
  const g = { isOpen: () => true, lies: () => false }, a = PROP_ACTIONS['old_sideboard/drawer_1'];
  assert.deepEqual([a.verb(g), a.label(g), PROP_ACTIONS['old_sideboard/whistle'].when(g)], ['Close', 'the drawer', false]);
});
