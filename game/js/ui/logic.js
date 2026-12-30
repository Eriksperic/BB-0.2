// UI logic without a DOM.

/**
 * CSS px per UI pixel. The UI is drawn on the same coarse grid as the game picture (about 240 lines), and one UI pixel
 * is always a whole number of real screen pixels, so that pixel type stays sharp.
 */
export function unitFor(width, height, dpr) {
  const d = dpr > 0 ? dpr : 1, short = Math.min(width, height);
  return Math.max(1, Math.round((short * d) / 236)) / d;
}

/** Text that appears letter by letter, resting at punctuation. */
export class Typewriter {
  constructor(text, perSecond = 34) { this.text = text ?? ''; this.rate = perSecond; this.shown = 0; this.wait = 0; }
  get done() { return this.shown >= this.text.length; }
  finish() { this.shown = this.text.length; }
  update(dt) {
    this.wait -= Math.min(dt, 0.1);
    while (this.wait <= 0 && !this.done) {
      const c = this.text[this.shown++], next = this.text[this.shown];
      this.wait += (/[.!?…]/.test(c) && /\s/.test(next ?? '') ? 9 : /[,;:—]/.test(c) ? 4 : 1) / this.rate;
    }
    return this.shown;
  }
}

/** How long a caption stays after it has been typed, unless the game says otherwise. */
export const captionSeconds = (text, given) => (given > 0 ? given : 2 + text.length * 0.045);

/**
 * Focus in the journal: a list of `n` things to read above a row of `foot` buttons, and with `tabs` a pair of tabs above the
 * list, where left and right change page. `f.last` remembers what is being read.
 */
export function moveJournalFocus(f, dir, n, foot, tabs = false) {
  const last = f.area === 'list' ? f.index : f.last ?? n - 1, sideways = dir === 'left' || dir === 'right';
  const toTabs = { area: 'tabs', index: 0, last }, toFoot = { area: 'foot', index: 0, last }; // the screen knows which tab is open
  if (f.area === 'list') {
    if (dir === 'up') return f.index > 0 ? { area: 'list', index: f.index - 1 } : tabs ? toTabs : toFoot;
    if (dir === 'down') return f.index < n - 1 ? { area: 'list', index: f.index + 1 } : toFoot;
    return f; // left and right scroll the text
  }
  if (f.area === 'tabs') {
    if (sideways) { const index = dir === 'right' ? 1 : 0; return index === f.index ? f : { area: 'tabs', index }; } // the other page starts at its newest; the same one stays where you were
    return dir === 'down' && n ? { area: 'list', index: 0 } : toFoot;
  }
  if (sideways) return { ...f, index: Math.min(foot - 1, Math.max(0, f.index + (dir === 'right' ? 1 : -1))) };
  if (dir === 'down' && tabs) return toTabs;
  if (!n) return tabs ? toTabs : f;
  return dir === 'up' ? { area: 'list', index: Math.max(0, last) } : { area: 'list', index: 0 };
}
