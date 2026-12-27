# The Dog Whistle and the Wolf: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The player finds a dog whistle in a kitchen drawer, can blow it from a new page in the journal, and is later startled by a wolf at the dining room window, on groundwork that further items, events and creatures can reuse.

**Architecture:** What lasts goes in the save (`GameState`), and `Game._restore()` sets the house up from it. Items and events are data in `game/js/story/`. A small runner calls events from `Game._play()`, which does not run while the journal is open. The wolf is an ordinary prop with states; the event decides when and where it is used.

**Tech Stack:** Plain ES modules without a build step, three.js (vendored), Web Audio, `node:test`, Playwright for the browser checks.

**Spec:** `docs/superpowers/specs/2026-12-27-horror-direction-design.md`

## Global Constraints

- The repository is public: no reference photos, scans, place names or names of private files, also not in commit messages.
- Every shape, texture and sound is made in code. No recordings without asking the owner.
- Save key `the-house/home` and `version: 1` never change. Old saves must load with journal and switches intact.
- New features do not go into `game/js/game.js`, which only calls them.
- No music, no background noise. The game never explains, and never tells the player what the whistle does.
- Must work with a controller in Android Chrome, with touch as fallback, and on a keyboard. No new button.
- No one-shot has a `peak` of 0.4 or more (`audio-check` enforces this).
- `update()` of a prop does not allocate. Nothing is built or first painted during play.
- Work on branch `claude/focused-davinci-cbu46h`. A push to `main` goes live and needs the owner's yes.
- Run `npm ci` first. `node_modules/` is ignored by git.
- Slow checks run side by side, at most three browsers at once: `node tools/playtest.mjs --only a,b`.

## Review Focus

1. **The player has turned round many times** (`player.yaw` grows without limit): the wolf still knows which way they face. Test in Task 7.
2. **The tab is closed while the whistle is held up to look at**: the whistle is kept. Test in Task 2.
3. **Leaving through a door or to the title while the wolf is there**: no wolf is left standing on the porch, and none returns. Tests in Tasks 4 and 7.
4. **A save with unknown or broken items**: it loads, and the rest of the journal survives. Test in Task 1.
5. **All dining room lamps are off**: the wolf can still be seen. Test in Task 7.

## Files

| File | Responsibility |
| --- | --- |
| `game/js/story/state.js` (modify) | The save: adds `items` and `facts` |
| `game/js/story/items.js` (create) | What can be carried: words, picture, where it lies, what using it does |
| `game/js/story/events.js` (create) | The runner for things that happen by themselves |
| `game/js/story/wolf-at-window.js` (create) | This one scare: its condition, its timing, its glass |
| `game/js/props/creatures.js` (create) | The wolf's body and movements |
| `game/js/audio/shots.js` (modify) | Growl, bark, blow on glass |
| `game/js/ui/screens.js`, `logic.js`, `ui.js`, `game/style.css` (modify) | The page of things in the journal |
| `game/js/game.js`, `main.js` (modify) | Calls into the above |

---

### Task 1: The save remembers things for good

**Files:** Modify `game/js/story/state.js`. Create `game/js/story/items.js`. Test `tests/story.test.mjs`.

**Interfaces:**
- Produces `ITEMS: { [id]: { title: string, text: string, picture: string } }`, with `dog_whistle`. Later tasks add `place` and `use`.
- Produces on `GameState`:
  - `items: string[]`, `facts: { [name]: true }`
  - `take(id): boolean`: true the first time; throws `Unknown item: <id>`; saves
  - `carries(id): boolean`
  - `remember(name): void`: saves
  - `knows(name): boolean`
  - `things(): { id, title, text, picture, action: string | null }[]`, in the order found; `action` is `ITEMS[id].use?.label ?? null`

`facts` are for good; `switches` and `flags` hold until you wake up again. Say so in the comments in `reset()`. Nothing clears only the second kind yet: that comes with the first blackout.

Item copy: title `A whistle`, text `Small, and made of steel. There are tooth marks on it, and they are not from a person.`, picture `item_whistle`.

- [ ] **Step 1: Write the failing tests**

```js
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
  for (const items of ['["gone","dog_whistle","dog_whistle","constructor",7]', '"x"', '{"a":1}']) {
    const s = new GameState(memory({ [KEY]: `{"version":1,"fragments":["old_fire"],"items":${items},"facts":[1]}` }));
    assert.equal(s.load(), true); assert.deepEqual([s.fragments, s.facts], [['old_fire'], {}]); assert.deepEqual(s.items, items[1] === '"' && items[0] === '[' ? ['dog_whistle'] : []);
  }
});
```

- [ ] **Step 2:** Run `node --test tests/story.test.mjs`. Expected: the four new tests FAIL (`s.take is not a function`).
- [ ] **Step 3:** Implement the interface above.
- [ ] **Step 4:** Run `npm test`. Expected: no failures.
- [ ] **Step 5:** Commit: `Let the save remember items and what has happened for good`

---

### Task 2: A whistle in the drawer

**Files:** Modify `game/js/props/old.js`, `game/js/props/index.js` (only if needed), `game/js/ps1/art-objects.js`, `game/js/ps1/textures.js`, `game/js/story/items.js`, `game/js/story/interactions.js`, `game/js/game.js`. Test `tests/props.test.mjs`, `tests/story.test.mjs`, `tools/playtest.mjs`.

**Interfaces:**
- Consumes `state.take`, `state.carries`, `ITEMS`.
- Produces:
  - `ITEMS[id].place = { prop: 'old_sideboard', state: 'whistle' }`: a prop state that is true while the thing still lies there
  - prop `old_sideboard`: part `whistle`, state `whistle` (boolean, default false = hidden)
  - texture `item_whistle` (64 x 48, opaque, dark background, for `examine()`)
  - `takeable(id, label): action` in `interactions.js`
  - two optional fields on an action: `when(g): boolean`, false makes it no target at all; `slides: true`, the target may be aimed at anywhere along its path (what `home`/`shut` in `_build` do today)
  - `Game.take(id): Promise<void>`

Decisions:
- The whistle lies in the middle drawer: a child of `drawer_1`, so that it moves with it, near the front and to the right of its middle, so that the existing ray at the middle of the drawer still meets the bottom. At most 100 triangles and one draw call; the sideboard then has 8 of 9 draw calls and at most 1135 of 1300 triangles.
- `drawer()` gets `slides: true`; `_build` adds `home`, `shut` and `now` only for those. `_pick` sets `t.enabled = t.action.when?.(this) ?? true` before `pickTarget`, which already skips `enabled === false`.
- Action `old_sideboard/whistle`: verb `Take`, label `the whistle`, priority 0.3, `when` the drawer is open and it is not carried.
- `Game.take(id)`, in this order: `state.take`, hide it through `place`, play `paper`, `await examine({ pixels, title, back: null })`, toast `Taken` with the `journal` glyph, rumble 0.15 for 90 ms. It is saved before it is shown.
- `_restore()` sets the `place` state of every item to `!state.carries(id)`.

- [ ] **Step 1: Write the failing tests.** In `props.test.mjs`, rename "are empty boxes" to "are boxes you can look into", and add:

```js
test('the whistle lies in the middle drawer and moves with it', () => {
  const g = buildProp('old_sideboard', rig()), { parts, set } = g.userData, at = () => parts.whistle.getWorldPosition(new THREE.Vector3()).z;
  assert.equal(parts.whistle.visible, false); assert.equal(set('whistle', true), true); assert.equal(parts.whistle.visible, true);
  g.updateMatrixWorld(true); const shut = at(); set('drawer_1', 1); g.updateMatrixWorld(true); assert.ok(at() - shut > 0.2);
  const w = bounds(parts.whistle), d = bounds(parts.drawer_1); assert.ok(w.min.x > d.min.x && w.max.x < d.max.x && w.max.y < d.max.y, 'inside the drawer');
  assert.ok(w.getSize(new THREE.Vector3()).length() < 0.09);
});
```

In `story.test.mjs`:

```js
test('every item has words, a picture, a place that exists, and a way to take it', () => {
  for (const [id, i] of Object.entries(ITEMS)) {
    assert.ok(i.title && i.text && i.picture in TEXTURE_METRES, id);
    const p = Object.values(LAYOUT).flatMap((s) => s.props).find((x) => x.id === i.place.prop); assert.ok(p, id);
    assert.ok(buildProp(p.prop, new LightRig(), p.opts).userData.states.includes(i.place.state), id);
    assert.ok(PROP_ACTIONS[`${i.place.prop}/${i.place.state}`], id);
  }
});
```

- [ ] **Step 2:** Run `node --test tests/props.test.mjs tests/story.test.mjs`. Expected: both new tests FAIL.
- [ ] **Step 3:** Build the part, the texture and the action, then the changes in `game.js`.
- [ ] **Step 4:** Run `npm test`. Expected: no failures, triangle budget included.
- [ ] **Step 5: Add the playtest scenario `whistle`:** no target `old_sideboard/whistle` can be picked while the drawer is shut; open `drawer_1`; take the whistle; the picture is up and the item is already in `localStorage`; **reload without closing the picture**; the item is still carried, `old_sideboard`'s whistle is hidden with the drawer open, and it cannot be picked. The existing drawer sweep in `old` must still pass: move the sweep after taking the whistle.
- [ ] **Step 6:** Run `node tools/playtest.mjs --shots --only whistle,old`. Expected: `all passed`. Look at the screenshots: the whistle can be seen in the open drawer from standing height, also with vertex jitter at 4.
- [ ] **Step 7:** Commit: `Put a whistle in the middle kitchen drawer`

---

### Task 3: The page of things, and blowing the whistle

**Files:** Modify `game/js/ui/logic.js`, `game/js/ui/screens.js`, `game/js/ui/ui.js`, `game/style.css`, `game/js/main.js`, `game/js/game.js`, `game/js/story/items.js`, `game/dev/ui.html`. Test `tests/ui-logic.test.mjs`, `tests/story.test.mjs`, `tools/ui-check.mjs`, `tools/playtest.mjs`.

**Interfaces:**
- Consumes `state.things()`.
- Produces:
  - `moveJournalFocus(f, dir, n, foot, tabs = false)`: with `tabs`, a third area `{ area: 'tabs', index: 0 | 1 }` above the list
  - `UI.journal(entries, things = []): Promise<'close' | 'title' | { use: string }>`
  - `ITEMS[id].use = { label: string, run(g): void }`
  - `Game.use(id): void`: runs it if the item is carried

Decisions:
- The tabs `Notes` and `Things` are shown only once you carry something. Without things, the journal is as it is now.
- Moving: up from the first row goes to the tabs; left and right there change page at once; down goes to the first row, or to the foot if the list is empty; up from the tabs goes to the foot; down from the foot goes to the tabs.
- It opens on Notes, or on Things if there are no notes.
- Things: the title in the list; to the right the picture, the text, and a button with the A glyph and the action. A on the list row, or a tap on the button, closes the journal with `{ use: id }`.
- `main.js` calls `game.use(result.use)` after closing, so that you stand in the house when nothing happens.
- Blowing: `g.state.remember('whistle_blown')`, no sound, no vibration. Line: `Nothing. Not that I can hear.` Once the fact `event/wolf_at_window` is known: `Nothing. I listen for longer this time.`

- [ ] **Step 1: Write the failing tests**

```js
test('journal focus with two pages: everything is reachable, and the tabs change page', () => {
  for (const n of [0, 1, 3]) {
    const seen = new Set(), todo = [n ? { area: 'list', index: n - 1 } : { area: 'foot', index: 0 }];
    while (todo.length) { const f = todo.pop(), k = f.area + f.index; if (seen.has(k)) continue; seen.add(k); for (const d of ['up', 'down', 'left', 'right']) todo.push(moveJournalFocus(f, d, n, 3, true)); }
    assert.equal(seen.size, n + 3 + 2, `${n} entries`);
  }
  assert.deepEqual(moveJournalFocus({ area: 'list', index: 0 }, 'up', 3, 3, true).area, 'tabs');
  assert.equal(moveJournalFocus({ area: 'tabs', index: 0 }, 'right', 3, 3, true).index, 1);
  assert.equal(moveJournalFocus({ area: 'tabs', index: 1 }, 'right', 3, 3, true).index, 1);
  assert.equal(moveJournalFocus({ area: 'tabs', index: 1 }, 'down', 0, 3, true).area, 'foot');
});
```

```js
test('blowing the whistle is silent, is remembered, and is answered differently after the wolf', () => {
  const state = new GameState(memory()), said = [], g = { state, say: (t) => said.push(t), audio: { play: () => assert.fail('it makes no sound') }, input: { rumble: () => assert.fail('nor does it shake') }, events: { hold() {} } };
  ITEMS.dog_whistle.use.run(g); assert.equal(state.knows('whistle_blown'), true);
  state.remember('event/wolf_at_window'); ITEMS.dog_whistle.use.run(g);
  assert.equal(said.length, 2); assert.notEqual(said[0], said[1]); for (const s of said) assert.doesNotMatch(s, /wolf|dog|window/i);
});
```

- [ ] **Step 2:** Run `node --test tests/ui-logic.test.mjs tests/story.test.mjs`. Expected: both FAIL.
- [ ] **Step 3:** Implement. `things` on the dev page: one made-up thing when the query has `things`.
- [ ] **Step 4:** Run `npm test`. Expected: no failures.
- [ ] **Step 5: Extend `ui-check.mjs`:** for controller, touch and keyboard, with one thing: open the journal, change to Things, read the text, use it; the promise resolves `{ use: 'dog_whistle' }` and the game sees none of the presses. Without things there are no tabs. At 740 x 330 and pixel ratio 2.625, tabs, picture, text and button are all inside the screen.
- [ ] **Step 6: Extend playtest `whistle`:** blow it from the journal with real key presses; the caption is up and `whistle_blown` is known.
- [ ] **Step 7:** Run `node tools/ui-check.mjs --shots` and `node tools/playtest.mjs --only whistle,things`. Expected: `0 failed`, `all passed`. Look at the pictures of the page.
- [ ] **Step 8:** Commit: `Add a page for what you carry, and let the whistle be blown`

---

### Task 4: Things that happen by themselves

**Files:** Create `game/js/story/events.js`, `tests/events.test.mjs`. Modify `game/js/game.js`.

**Interfaces:**
- Consumes `state.remember`, `state.knows`.
- Produces:

```js
/** An event: { id, build?(g): actor, when(g, actor): boolean, start(g, actor): Run }   Run: { update(dt): boolean /* true = over */, stop(): void } */
export class Events {
  constructor(list, g)   // calls build once for each
  hold(id, seconds)      // not before this much game time has passed
  update(dt)             // continue the running one, else start the first that is ready
  stop()                 // end the running one at once and clean up
  reset()                // stop, and forget every hold
  get running()          // id or null
}
export const EVENTS = [];
```

Decisions:
- An event happens once per playthrough. It is remembered as the fact `event/<id>` **when it starts**. The kind that returns when you wake up again is added with the first event that needs it.
- One at a time, in list order. `update` checks `when` only for events that have not happened and are not held.
- `stop()` on a run is always called, also when it ends by itself, and exactly once.
- An error in `when`, `start` or `update` is logged once, ends that event and does not stop the game.
- In `game.js`: created last in the constructor; `update(dt)` in `_play` after the player has moved; `stop()` in `goThrough` when the door opens, and in `enter`; `reset()` in `leave`, `_restore` and `begin`.
- `warm(id)` also draws what is hidden (`visible === false`) and hides it again, so that a creature costs nothing when it appears.

- [ ] **Step 1: Write the failing tests** with a fake game `{ time, state: new GameState(memory()) }` and events that log their calls:

```js
test('an event starts when it is ready, once, and is remembered from the start', ...)
  // when false -> nothing; true -> start called, state.knows('event/a') before the first update; over -> stop called once; ready again -> not started; a new Events on the same save -> not started
test('one at a time, in order', ...)            // a and b ready together: b starts only after a is over
test('hold waits in game time', ...)            // hold('a', 4): not at time 3.9, started at 4.1
test('stop ends it at once and it does not come back', ...) // running 'a', stop() -> its stop called once, running === null, next update starts nothing
test('reset forgets holds', ...)
test('build is called once for each event, and its result reaches when and start', ...)
test('an event that throws ends and leaves the others alone', ...) // throws in update -> stop called, running null, 'b' can start
```

Write each with explicit assertions on the logged calls named in its comment.

- [ ] **Step 2:** Run `node --test tests/events.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement `Events` and the calls in `game.js`.
- [ ] **Step 4:** Run `npm test` and `node tools/playtest.mjs --only interrupted,rooms`. Expected: no failures.
- [ ] **Step 5:** Commit: `Add a runner for things that happen by themselves`

---

### Task 5: The wolf

**Files:** Create `game/js/props/creatures.js`. Modify `game/js/props/index.js`, `game/js/ps1/art-objects.js`, `game/js/ps1/textures.js`. Test `tests/props.test.mjs`, `tests/render.test.mjs`.

**Interfaces:**
- Produces prop `wolf(rig)`, front toward +Z, origin on the floor between its hind feet, standing on its hind legs. Parts: `body`, `head`, `jaw`, `paw_l`, `paw_r`. States:
  - `up` (boolean): rises in 0.12 s, drops out of sight in 0.35 s; invisible when fully down
  - `bark` (any truthy): jaw opens and the head jerks forward, 0.22 s
  - `pound` (-1 | 1): that paw draws back and strikes, 0.25 s
  - `side` (number): where it wants to stand along local x; walks there at 1.1 m/s, body leaning that way, paws staying against the glass
- `userData.update(dt, t)` moves it. `userData.reset()` puts it down at once, at `side` 0.
- Texture `wolf_fur` (32 x 32, tiling, grey-brown; add it to `TILING` in `render.test.mjs`).

Decisions: standing, the muzzle is 1.62 m and the paws 1.40 m above its floor, the paws and muzzle reach z = 0.38, and it is 0.55 m wide. At most 900 triangles and 9 draw calls. Yellow eyes with `emissive: 1`, so that they show in the dark. Lips drawn back over pale teeth. Stiff separate parts, no smooth skin.

- [ ] **Step 1: Write the failing test**

```js
test('the wolf stands as high as the window, moves its parts, and goes out of sight', () => {
  const g = buildProp('wolf', rig()), { set, parts, update, reset } = g.userData, go = (s) => { for (let t = 0; t < s; t += 1 / 60) update(1 / 60, t); };
  assert.equal(g.children.some((c) => c.visible), false, 'down to begin with'); set('up', true); go(0.2);
  const b = bounds(g); assert.ok(b.max.y > 1.6 && b.max.y < 2 && Math.abs(b.max.z - 0.38) < 0.06 && b.max.x - b.min.x < 0.75, JSON.stringify(b));
  const jaw = parts.jaw.rotation.x; set('bark', 1); go(0.08); assert.ok(Math.abs(parts.jaw.rotation.x - jaw) > 0.25); go(0.4); assert.ok(Math.abs(parts.jaw.rotation.x - jaw) < 0.02);
  const x = bounds(g).getCenter(new THREE.Vector3()).x; set('side', 0.68); go(0.3); const mid = bounds(g).getCenter(new THREE.Vector3()).x - x; assert.ok(mid > 0.2 && mid < 0.5, `slides, does not jump: ${mid}`); go(0.6); assert.ok(Math.abs(bounds(g).getCenter(new THREE.Vector3()).x - x - 0.68) < 0.05);
  assert.ok(Math.abs(bounds(parts.paw_l).max.z - 0.38) < 0.08, 'paws stay on the glass');
  set('up', false); go(0.5); assert.ok(bounds(g).isEmpty()); set('up', true); go(0.2); reset(); assert.ok(bounds(g).isEmpty());
});
```

- [ ] **Step 2:** Run `node --test tests/props.test.mjs`. Expected: FAIL, `Unknown prop: wolf`.
- [ ] **Step 3:** Build it.
- [ ] **Step 4:** Run `npm test`. Expected: no failures, "does not allocate" and the budgets included.
- [ ] **Step 5: Look at it:** `node tools/shot.mjs "game/dev/props.html?prop=wolf&up=true&t=0.3&cam=0,1.6,1.1&look=0,0" .shots/wolf.png`, again with `then=bark:1,0.08`, from the side, and with vertex jitter at 4. It must read at once as a furious wolf at 240 lines, not as a dog or a bear. Change it until it does; the spec counts "looks silly up close" as failure.
- [ ] **Step 6:** Commit: `Add the wolf`

---

### Task 6: What it sounds like

**Files:** Modify `game/js/audio/shots.js`, `tests/audio.test.mjs`.

**Interfaces:** Produces one-shots `wolf_growl` (peak 0.2, 4 takes, 0.7 to 0.9 s), `wolf_bark` (peak 0.38, 5 takes, 0.25 to 0.4 s) and `glass_thud` (peak 0.36, 4 takes, 0.3 to 0.5 s).

Decisions: no growl is longer than 0.9 s, because a one-shot that has begun plays on when the journal opens. Growl: irregular low pulses, about 28 to 45 a second, through two throat resonances. Bark: a rough burst falling from about 500 to 250 Hz with breath in it. Thud: a dull blow with the frame rattling after it, built on `door_rattle`. None may sound like a synth: vary every pulse.

- [ ] **Step 1:** Add the three names to the list in "every sound the plan names exists", and assert the lengths above for every take with `makeSample('shot:<name>:<take>').length / SR`.
- [ ] **Step 2:** Run `node --test tests/audio.test.mjs`. Expected: FAIL on `wolf_growl`.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`, then `node tools/audio-check.mjs --only wolf_growl,wolf_bark,glass_thud --png .shots/audio`. Expected: no failures, `all checks passed`. In the spectrograms: energy in uneven bands, no steady lines.
- [ ] **Step 5:** Commit: `Give the wolf its voice, and the window its blows`

---

### Task 7: The wolf at the window

**Files:** Create `game/js/story/wolf-at-window.js`, `tests/wolf.test.mjs`. Modify `game/js/story/events.js`, `game/js/story/items.js`, `tools/playtest.mjs`.

**Interfaces:**
- Consumes `Events`, prop `wolf`, the three one-shots, `state.knows('whistle_blown')`.
- Produces:
  - `atWindow({ x, z, yaw, pitch }): boolean`
  - `paneSeen({ x, z, yaw }, current = 0): -1 | 1`: the half looked through, west or east
  - `SCHEDULE: [seconds, 'bark' | 'growl' | 'thud'][]`, `DROP = 3.6`, `OVER = 4`
  - `wolfAtWindow`, an event with id `wolf_at_window`, in `EVENTS`
- `ITEMS.dog_whistle.use.run` also calls `g.events.hold('wolf_at_window', 4)`.

Numbers, in the coordinates of `old_living`: the window is centred on x 1.60, from 0.98 to 2.22, in the wall z = -3.6; its middle post is at x 1.60; the player can come as near as z = -3.20. The porch floor is at y = -0.11 and starts at z = -3.95.

Decisions:
- `atWindow`: x from 0.88 to 2.32, z below -3.0, yaw within 50 degrees of north whatever number of turns it has made, pitch within 0.7. `when` adds: `spaceId` is `old_living`, and `whistle_blown` is known.
- `paneSeen`: where the line of sight crosses z = -3.6, `x - tan(yaw) * (z + 3.6)`, west or east of 1.60. It changes side only when 0.08 m past the middle.
- The wolf stands at y -0.11, z -4.10, x 1.26 or 1.94, in the group of the room `old_dining`. It starts in the half looked through, and follows through `side`.
- Its light is a rig of its own, because the dining room's lights stop at the wall: ambient 0x6c6458 and one light at [1.7, 1.6, -3.0], which is off when `old_dining_lamp` is off, and then ambient 0x4c5468. No fog.
- The glass: two faint panes at z = -3.70, always there, with a patch of breath on each that grows while the wolf is behind it and fades in 3 s afterwards. A thud shakes both panes by 4 mm for 0.15 s. The fading is run by the panes' own update, and stops with the journal.
- Barks and growls come from [wolf x, 1.5, -3.7], thuds from [wolf x, 1.25, -3.7]. Each thud vibrates: the first 1 for 250 ms, the others 0.6 for 120 ms.
- `SCHEDULE`: bark at 0, 0.55, 1.0, 1.75, 2.35, 3.0; thud at 0.06, 0.7, 1.25, 1.9, 2.5, 3.1; growl at 0.25, 1.4, 2.7. Following does not make it longer.
- If the player leaves the room `old_dining` (`space.roomAt`), it skips to `DROP`. Backing away or turning round inside it changes nothing.
- `stop()` puts the wolf away at once.

- [ ] **Step 1: Write the failing tests**

```js
const N = { x: 1.6, z: -3.2, yaw: 0, pitch: 0 };
test('close to the window and facing it, however often you have turned round', () => {
  assert.ok(atWindow(N)); for (const turns of [-3, -1, 1, 5]) { assert.ok(atWindow({ ...N, yaw: turns * 2 * Math.PI + 0.3 })); assert.ok(!atWindow({ ...N, yaw: turns * 2 * Math.PI + Math.PI })); }
  for (const p of [{ z: -2.9 }, { x: 0.5 }, { x: 2.5 }, { yaw: 1.2 }, { yaw: -1.2 }, { pitch: -1 }]) assert.ok(!atWindow({ ...N, ...p }), JSON.stringify(p));
});
test('the half you look through, without wavering at the post', () => {
  assert.equal(paneSeen({ ...N, x: 1.2 }), -1); assert.equal(paneSeen({ ...N, x: 2 }), 1);
  assert.equal(paneSeen({ ...N, x: 1.7, yaw: 0.6 }), -1, 'looking left across the post');
  assert.equal(paneSeen({ ...N, x: 1.65 }, -1), -1); assert.equal(paneSeen({ ...N, x: 1.7 }, -1), 1);
});
test('it needs the whistle', ...)            // Events with [wolfAtWindow] and a fake game standing at N: 10 s of updates start nothing; after use.run nothing for 3.9 s, then running === 'wolf_at_window'
test('it is over after four seconds, and never comes again', ...) // no longer running at 4.1 s, wolf invisible, sounds played: 6 barks, 6 thuds, 3 growls; another 60 s at N: nothing
test('it follows to the other half and does not last longer for it', ...) // move to x 2 at 1 s: wolf x within 0.05 of 1.94 at 2 s; over at 4.1 s
test('leaving the room ends it early', ...)  // roomAt returns old_living at 1 s: over and invisible by 1.6 s
test('stopped in the middle, nothing is left', ...) // Events.stop() at 1 s: wolf invisible, no more sounds
test('with every lamp out it can still be seen', ...) // isOn false: rig ambient is at least 0.25 in every channel, and the eyes are emissive
```

The fake game is `{ time, spaceId, state, player: { position, yaw, pitch }, space: { roomAt }, spaces: { old_living: { roomGroups: { old_dining: new THREE.Group() } } }, isOn, audio: { play }, input: { rumble }, say }`. Write each of the last six with explicit assertions for what its comment says.

- [ ] **Step 2:** Run `node --test tests/wolf.test.mjs`. Expected: FAIL, module not found.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `npm test`. Expected: no failures.
- [ ] **Step 5: Add three playtest scenarios.**
  - `wolf`: take the whistle and blow it, both with real presses; go through the glass doors; walk on foot to the window with W; the wolf is there; step to the other half, it follows; four seconds later the porch is empty; stand there 10 s more, nothing. Screenshots `wolf_1`, `wolf_2`, `wolf_gone`.
  - `wolf_paused`: open the journal one second in; its body does not move and no new one-shot starts for 2 s; close it, and it goes on. Then, in a new game, go through a door in the middle: no wolf is visible, and it does not return. Then leave to the title in the middle, continue, and it is not there.
  - `no_whistle`: 15 s at the window without the whistle: nothing. Take it but do not blow it: nothing.
- [ ] **Step 6:** Run `node tools/playtest.mjs --shots --only wolf & node tools/playtest.mjs --shots --only wolf_paused & node tools/playtest.mjs --only no_whistle & wait`. Expected: `all passed` three times. Look at the pictures: the post does not hide it, no chair stands in front of it, no part of it comes through the wall, and it is frightening.
- [ ] **Step 7: Check that it does not stutter:** in the playtest, `renderer.info.programs.length` and `renderer.info.memory.textures` must not grow when it appears: nothing is compiled or uploaded then. Print the longest frame in the half second before and after, but do not fail on it; a headless browser is too uneven.
- [ ] **Step 8:** Commit: `Let the wolf come to the dining room window`

---

### Task 8: Words, notes and the last check

**Files:** Modify `README.md`, `CLAUDE.md`, `game/js/story/fragments.js` (comment only), `docs/superpowers/specs/2026-12-13-ps1-house-design.md`, `docs/superpowers/specs/2026-12-27-horror-direction-design.md`.

- [ ] **Step 1:** Make these changes:
  - `README.md`: a new introduction in the tone of a horror game that does not mention whistle or wolf; the new files under "Working on it".
  - `CLAUDE.md`: status; the middle drawer no longer empty; how to add an item, an event and a creature, in three lines; the two kinds of memory.
  - `fragments.js`: "Not a threat" becomes "Threatening is allowed. Explaining is not."
  - First design: one line at the top saying which of its rules the new design replaces.
  - Horror design: status `built`, and anything decided while building.
- [ ] **Step 2: Run everything, side by side:** `npm test`; `node tools/ui-check.mjs`; `node tools/playtest.mjs` split over three processes; then `node tools/audio-check.mjs`. Expected: no failures. "update() does not allocate" may be run once more if it fails on a single prop.
- [ ] **Step 3:** Search the diff for place names, private file names and brand names. Expected: none.
- [ ] **Step 4:** Commit: `Describe the whistle, the wolf and how to add more`, and push the branch.
- [ ] **Step 5:** Ask the owner whether to put it on `main`. Pages only serves `main`, so that is also how they can try it on the phone. Tell them what to look for: is it frightening, is it too loud in headphones, does the picture stutter when the wolf appears, does the bark sound real.
