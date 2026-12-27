// What the player has noticed, what they carry, what has happened, and what they have left switched on. Survives closing the tab.
import { FRAGMENTS } from './fragments.js';
import { ITEMS } from './items.js';
import { MODES } from './modes.js';

const VERSION = 1;

const safeStorage = () => { try { return globalThis.localStorage ?? null; } catch { return null; } };

export class GameState {
  /** key: the name it is saved under, see MODES. */
  constructor(storage = safeStorage(), key = MODES.explore.save) { this.storage = storage; this.key = key; this.reset(); }

  reset() {
    this.fragments = []; // ids, in the order they were found
    this.items = []; // ids of what is carried, in the order it was found
    this.facts = {}; // what has happened, for good: anything that may matter later
    // Until you wake up again (nothing clears only these yet):
    this.switches = {}; // prop id -> bool, only what the player has changed
    this.flags = {}; // small one-off things, such as a line that has been said
  }

  /** There is something to come back to, whether or not it could be stored. */
  get begun() { return this.fragments.length > 0 || this.items.length > 0; }

  static hasSave(storage = safeStorage()) {
    const s = new GameState(storage);
    return s.load() && s.begun;
  }

  /** @returns {boolean} false (and a fresh state) if there is nothing usable to load */
  load() {
    this.reset();
    let d;
    try { d = JSON.parse(this.storage?.getItem(this.key) ?? 'null'); } catch { return false; }
    if (!d || typeof d !== 'object' || d.version !== VERSION) return false;
    if (Array.isArray(d.fragments)) this.fragments = [...new Set(d.fragments)].filter((id) => Object.hasOwn(FRAGMENTS, id));
    if (Array.isArray(d.items)) this.items = [...new Set(d.items)].filter((id) => Object.hasOwn(ITEMS, id));
    const plain = (o) => (o && typeof o === 'object' && !Array.isArray(o) ? o : {});
    for (const [k, v] of Object.entries(plain(d.switches))) this.switches[k] = v === true;
    for (const kind of ['facts', 'flags']) for (const [k, v] of Object.entries(plain(d[kind]))) if (v === true) this[kind][k] = true;
    return true;
  }

  save() {
    const { fragments, items, facts, switches, flags } = this;
    try { this.storage?.setItem(this.key, JSON.stringify({ version: VERSION, fragments, items, facts, switches, flags })); } catch { /* private mode or full: play on without saving */ }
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

  /** @returns {boolean} true the first time an item is taken */
  take(id) {
    if (!Object.hasOwn(ITEMS, id)) throw new Error(`Unknown item: ${id}`);
    if (this.carries(id)) return false;
    this.items.push(id);
    this.save();
    return true;
  }

  carries(id) { return this.items.includes(id); }

  remember(name) { this.facts[name] = true; this.save(); }
  knows(name) { return this.facts[name] === true; }

  setSwitch(id, on) { this.switches[id] = on; this.save(); }

  journal() { return this.fragments.map((id) => ({ title: FRAGMENTS[id].title, text: FRAGMENTS[id].text })); }

  things() { return this.items.map((id) => { const { title, text, picture, use } = ITEMS[id]; return { id, title, text, picture, action: use?.label ?? null }; }); }
}
