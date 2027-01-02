// Things that happen by themselves: when they may begin, one at a time, and what is left when they are over (nothing).
//
// An event: { id, build?(g), when(g, actor), start(g, actor), explore?, again? }   Only in the story, unless `explore` is true.
//   build  makes whatever it needs, once, while the game loads; what it returns is the `actor` handed to the others
//   when   true when it should begin. Asked every frame until it has happened, so keep it cheap
//   start  returns { update(dt), stop() }: update returns true when it is over; stop is always called, once, and tidies up
// Each happens once in a playthrough, unless `again` is true, and counts as having happened from the moment it begins: the fact `event/<id>`.
// Time here is game time. Nothing moves while the journal is open.

import { fiveGlasses } from './five-glasses.js';
import { wolfAtWindow } from './wolf-at-window.js';

/** In order: when two are ready at once, the first one goes first. */
export const EVENTS = [wolfAtWindow, fiveGlasses];

export class Events {
  constructor(list, g) {
    this.g = g; this.now = null; this.held = {}; this.broken = new Set();
    this.list = list.map((event) => ({ event, actor: event.build?.(g) }));
  }

  /** The id of what is happening, or null. */
  get running() { return this.now?.id ?? null; }

  /** Not before this many seconds have passed. */
  hold(id, seconds) { this.held[id] = this.g.time + seconds; }

  update(dt) {
    if (this.now) { this._try(this.now.id, () => { if (this.now.run.update(dt)) this.stop(); }); return; }
    const { state, time } = this.g;
    for (const { event, actor } of this.list) {
      const { id } = event;
      if (this.broken.has(id) || (!event.again && state.knows(`event/${id}`)) || time < (this.held[id] ?? 0)) continue;
      this._try(id, () => {
        if (!event.when(this.g, actor)) return;
        state.remember(`event/${id}`);
        this.now = { id, run: event.start(this.g, actor) };
      });
      if (this.now) return;
    }
  }

  /** End what is happening, at once. */
  stop() {
    const { now } = this;
    if (!now) return;
    this.now = null; // first, so that it is never stopped twice
    try { now.run.stop(); } catch (e) { this._broke(now.id, e); } // you may be on your way through a door: that has to go on
  }

  reset() { this.stop(); this.held = {}; }

  /** One bad event must not take the game with it. */
  _try(id, f) { try { f(); } catch (e) { this._broke(id, e); this.stop(); } }
  _broke(id, e) { console.error(`Event ${id}:`, e); this.broken.add(id); }
}
