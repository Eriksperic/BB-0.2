// What the player has noticed and what they have left switched on. Survives closing the tab.
import { FRAGMENTS } from './fragments.js';

const KEY = 'the-house/home'; // players have journals under this name, so it never changes
const VERSION = 1;

const safeStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export class GameState {
  constructor(storage = safeStorage()) { this.storage = storage; this.reset(); }

  reset() {
    this.fragments = []; // ids, in the order they were found
    this.switches = {}; // prop id -> bool, only what the player has changed
    this.flags = {}; // one-off things that have happened
  }

  /** There is something to come back to, whether or not it could be stored. */
  get begun() { return this.fragments.length > 0; }

  static hasSave(storage = safeStorage()) {
    const s = new GameState(storage);
    return s.load() && s.begun;
  }

  /** @returns {boolean} false (and a fresh state) if there is nothing usable to load */
  load() {
    this.reset();
    let d;
    try { d = JSON.parse(this.storage?.getItem(KEY) ?? 'null'); } catch { return false; }
    if (!d || typeof d !== 'object' || d.version !== VERSION) return false;
    if (Array.isArray(d.fragments)) this.fragments = [...new Set(d.fragments)].filter((id) => Object.hasOwn(FRAGMENTS, id));
    const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
    for (const [k, v] of Object.entries(plain(d.switches))) this.switches[k] = v === true;
    for (const [k, v] of Object.entries(plain(d.flags))) if (v === true) this.flags[k] = true;
    return true;
  }

  save() {
    const { fragments, switches, flags } = this;
    try { this.storage?.setItem(KEY, JSON.stringify({ version: VERSION, fragments, switches, flags })); } catch { /* private mode or full: play on without saving */ }
  }

  has(id) { return this.fragments.includes(id); }

  /** @returns {boolean} true the first time a fragment is noticed */
  notice(id) {
    if (!Object.hasOwn(FRAGMENTS, id)) throw new Error(`Unknown fragment: ${id}`);
    if (this.has(id)) return false;
    this.fragments.push(id);
    this.save();
    return true;
  }

  setSwitch(id, on) { this.switches[id] = on; this.save(); }

  journal() { return this.fragments.map((id) => ({ title: FRAGMENTS[id].title, text: FRAGMENTS[id].text })); }
}
