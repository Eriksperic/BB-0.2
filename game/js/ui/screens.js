// The screens that take the player's attention. Each has .el, .update(dt, input) and closes itself with ui.close(this, value).
import { choice, el, focusOn, glyph, scrollCue } from './dom.js';
import { moveJournalFocus } from './logic.js';
import { toCanvas } from './pixelart.js';
import { SETTINGS, notches, saveSettings, step } from './settings.js';

const DIRS = ['up', 'down', 'left', 'right'];
const direction = (input) => { for (const d of DIRS) if (input.pressed(d)) return d; return null; };

/** A button-with-its-glyph along the bottom of a screen; also works as a tap target. */
const hint = (action, label, onTap) => choice('hint', onTap, glyph(action), el('span.hint-label', {}, label));

// ---- title

export class TitleScreen {
  constructor(ui, { hasSave = false }) {
    this.ui = ui; this.hasSave = hasSave; this.index = 0;
    this.options = hasSave ? ['Continue', 'Start over'].map((label, i) => choice('menu-item', () => { this.index = i; this._choose(); }, label)) : [];
    const ask = el('p.title-ask', {}, el('span.for-gamepad', {}, 'Press ', glyph('interact')), el('span.for-keyboard', {}, 'Press Enter'), el('span.for-touch', {}, 'Tap'));
    this.el = el('section.screen.title', { 'aria-label': 'The House' },
      el('h1.title-name', {}, 'The House'), hasSave ? el('div.title-menu', {}, ...this.options) : ask);
    if (!hasSave) this.el.addEventListener('click', () => this.ui.canTap(this) && this._choose());
    this.slow = true; // fades in and out slowly
    focusOn(this.options, 0);
  }

  update(dt, input) {
    const d = direction(input);
    if (d && this.hasSave) { const i = d === 'left' || d === 'up' ? 0 : 1; if (i !== this.index) { this.index = i; focusOn(this.options, i); this.ui.sound('ui_move'); } }
    if (input.pressed('interact') || (!this.hasSave && input.pressed('journal'))) this._choose();
  }

  _choose() {
    focusOn(this.options, this.index);
    if (!this.hasSave) { this.ui.sound('ui_select'); return this.ui.close(this, 'new'); }
    if (this.index === 0) { this.ui.sound('ui_select'); return this.ui.close(this, 'continue'); }
    this.ui.ask('Start over? What you found will be gone.', 'Keep it', 'Start over').then((yes) => { if (yes) this.ui.close(this, 'new'); });
  }
}

// ---- a question with two answers; the first is the safe one

export class AskScreen {
  constructor(ui, text, no, yes) {
    this.ui = ui; this.index = 0; this.overlay = true;
    this.options = [no, yes].map((label, i) => choice('menu-item', () => this._choose(i === 1), label));
    this.el = el('section.screen.ask', { role: 'alertdialog', 'aria-label': text }, el('div.panel.ask-box', {}, el('p', {}, text), el('div.ask-row', {}, ...this.options)));
    focusOn(this.options, 0);
  }
  update(dt, input) {
    const d = direction(input);
    if (d) { const i = d === 'left' || d === 'up' ? 0 : 1; if (i !== this.index) { this.index = i; focusOn(this.options, i); this.ui.sound('ui_move'); } }
    if (input.pressed('back')) this._choose(false);
    else if (input.pressed('interact')) this._choose(this.index === 1);
  }
  _choose(yes) { this.ui.sound('ui_select'); this.ui.close(this, yes); }
}

// ---- something held close to the eyes

const TURN = 0.6, TURN_STEPS = 12;

export class ExamineScreen {
  constructor(ui, { pixels, title = '', back = '', frame = back ? 'photo' : 'none', down = 'Put down' }) {
    this.ui = ui; this.pixels = pixels; this.k = 0; this.to = 0; this.seen = false; this.canTurn = !!back;
    this.canvas = toCanvas(pixels, el('canvas', { role: 'img', 'aria-label': title || 'A picture' }));
    this.front = el(`div.card-side.card-front.is-${frame}`, {}, this.canvas);
    this.back = el('div.card-side.card-back', {}, el('p', {}, back));
    this.card = choice('card', () => (this.canTurn ? this._turn() : this._down()), this.front, this.canTurn ? this.back : null);
    this.el = el('section.screen.examine', { role: 'dialog', 'aria-label': title || 'Looking closely' },
      el('div.card-place', {}, this.card),
      el('div.foot', {}, el('span.foot-title', {}, title), this.canTurn ? hint('interact', 'Turn over', () => this._turn()) : null, hint('back', down, () => this._down())));
    this.resize(); this._pose();
  }

  /** The largest size at which every picture pixel is a whole number of screen pixels. */
  resize() {
    const { unit, lines, columns, dpr } = this.ui, { width, height } = this.pixels;
    const px = unit * dpr, room = Math.min((lines - 62) * px / height, (columns - 90) * px / width), k = Math.max(1, Math.floor(room)) / dpr;
    this.canvas.style.width = `${width * k}px`; this.canvas.style.height = `${height * k}px`;
  }

  update(dt, input) {
    if (this.k !== this.to) {
      const d = dt / TURN;
      this.k = this.to > this.k ? Math.min(this.to, this.k + d) : Math.max(this.to, this.k - d);
      this._pose();
    }
    if (input.pressed('back')) this._down();
    else if (input.pressed('interact')) { if (this.canTurn) this._turn(); else this._down(); }
  }

  _turn() { this.to = this.to ? 0 : 1; this.seen = true; if (this.ui.calm) { this.k = this.to; this._pose(); } this.ui.sound('photo_flip'); }
  _down() { this.ui.sound('paper'); this.ui.close(this, { flipped: this.seen }); }

  /** Turns in coarse steps, like something animated at 20 frames per second. */
  _pose() {
    const e = this.k * this.k * (3 - 2 * this.k), a = (Math.round(e * TURN_STEPS) / TURN_STEPS) * 180;
    this.card.style.transform = a ? `rotateY(${a}deg)` : '';
    this.card.classList.toggle('is-back', a > 90);
  }
}

// ---- journal

export class JournalScreen {
  constructor(ui, entries, things = []) {
    this.ui = ui; this.pages = [entries, things];
    this.list = el('div.journal-list', { role: 'list' });
    this.text = el('p.hand', { 'aria-live': 'polite' }); this.picture = el('div.journal-picture'); this.action = el('div.journal-action');
    this.page = el('div.journal-page', {}, el('div.journal-held', {}, this.picture, this.action), this.text);
    this.left = el('div.panel.journal-left', {}, this.list); this.right = el('div.journal-right', {}, this.page);
    this.nothing = el('div.journal-empty', {}, el('p.hand', {}, 'Nothing yet.'), el('p', {}, 'What you find in the house is kept here.'));
    this.cues = [scrollCue(this.left, this.list), scrollCue(this.right, this.page)];
    this.tabs = things.length ? ['Notes', 'Things'].map((label, i) => choice('menu-item.journal-tab', () => this._go({ area: 'tabs', index: i }), label)) : [];
    this.feet = [choice('menu-item', () => this._settings(), 'Settings'), choice('menu-item', () => this._leave(), 'Return to title'), hint('back', 'Close', () => this._close())];
    this.feet[2].classList.add('menu-item');
    this.el = el(`section.screen.journal${this.tabs.length ? '.has-tabs' : ''}`, { role: 'dialog', 'aria-label': 'Journal' },
      this.tabs.length ? el('div.journal-tabs', {}, ...this.tabs) : null, this.left, this.right, this.nothing, el('div.foot', {}, ...this.feet));
    this._turnTo(things.length && !entries.length ? 1 : 0);
    const n = this.entries.length;
    this.focus = n ? { area: 'list', index: n - 1 } : { area: 'foot', index: 2 };
    this._show();
  }

  /** Lay out one of the two pages. */
  _turnTo(open) {
    this.open = open; this.entries = this.pages[open]; this.shown = -1; this.fresh = true;
    this.items = this.entries.map((e, i) => choice('menu-item.hand', () => this._go({ area: 'list', index: i }), e.title));
    this.list.replaceChildren(...this.items); this.list.scrollTop = 0;
    this.tabs.forEach((e, i) => e.classList.toggle('is-open', i === open));
    for (const e of [this.left, this.right]) e.hidden = !this.entries.length;
    this.nothing.hidden = !!this.entries.length;
  }

  update(dt, input) {
    if (this.fresh) { this.fresh = false; if (this.focus.area === 'list') this.items[this.focus.index].scrollIntoView({ block: 'nearest' }); for (const mark of this.cues) mark(); }
    if (input.pressed('back') || input.pressed('journal')) return this._close();
    if (input.pressed('interact')) {
      if (this.focus.area === 'foot') [() => this._settings(), () => this._leave(), () => this._close()][this.focus.index]();
      else this._use();
      return;
    }
    const d = direction(input);
    if (!d) return;
    if (this.focus.area === 'list' && (d === 'left' || d === 'right')) { this.page.scrollTop += (d === 'right' ? 3 : -3) * 20 * this.ui.unit; return; }
    const f = moveJournalFocus(this.focus, d, this.entries.length, this.feet.length, this.tabs.length > 0);
    this._go(f.area === 'tabs' && this.focus.area !== 'tabs' ? { ...f, index: this.open } : f);
  }

  _go(f) {
    if (f.area === 'tabs' && f.index === this.open && f.last === undefined) f = { ...f, last: this.shown }; // a tap on the page that is already open
    if (f.area !== this.focus.area || f.index !== this.focus.index) this.ui.sound('ui_move');
    this.focus = f;
    if (f.area === 'tabs' && f.index !== this.open) this._turnTo(f.index);
    this._show();
    if (f.area === 'list') this.items[f.index].scrollIntoView({ block: 'nearest' });
  }

  _show() {
    const f = this.focus, reading = f.area === 'list' ? f.index : f.last ?? this.entries.length - 1;
    focusOn(this.items, f.area === 'list' ? f.index : -1); focusOn(this.feet, f.area === 'foot' ? f.index : -1); focusOn(this.tabs, f.area === 'tabs' ? f.index : -1);
    this.items.forEach((e, i) => e.classList.toggle('is-open', i === reading));
    if (reading === this.shown || reading < 0) return;
    const { text, pixels, action } = this.entries[reading];
    this.shown = reading; this.text.textContent = text; this.page.scrollTop = 0; this.fresh = true; // look again next frame, once laid out
    this.picture.replaceChildren(...(pixels ? [toCanvas(pixels, el('canvas', { 'aria-hidden': 'true' }))] : []));
    this.action.replaceChildren(...(action ? [hint('interact', action, () => this._use())] : []));
    this.text.classList.remove('is-new'); void this.text.offsetWidth; this.text.classList.add('is-new');
  }

  /** Whatever can be done with the thing being looked at. Notes can only be read. */
  _use() { const e = this.entries[this.shown]; if (!e?.action) return; this.ui.sound('ui_select'); this.ui.close(this, { use: e.id }); }

  _settings() { this._go({ area: 'foot', index: 0, last: this.shown }); this.ui.sound('ui_select'); this.ui.open(new SettingsScreen(this.ui)); }
  _leave() { this._go({ area: 'foot', index: 1, last: this.shown }); this.ui.ask('Return to the title screen?', 'Stay', 'Return').then((yes) => { if (yes) this.ui.close(this, 'title'); }); }
  _close() { this.ui.sound('paper'); this.ui.close(this, 'close'); }
}

// ---- settings: a narrow panel, so that the picture behind shows every change

export class SettingsScreen {
  constructor(ui) {
    this.ui = ui; this.index = 0;
    this.rows = Object.entries(SETTINGS).map(([key, d]) => {
      const bool = d.type === 'bool', value = el(bool ? 'span.word' : 'span.bar');
      if (!bool) value.append(...Array.from({ length: notches(key, d.min)[1] }, () => el('i')));
      const change = (dir) => (e) => { e.stopPropagation(); this._at(row.i); this._change(row, dir); };
      const parts = bool ? [value] : [choice('notch', change(-1), el('span.minus')), value, choice('notch', change(1), el('span.plus'))];
      const row = { key, value, bool, el: el('div.menu-item.row', {}, el('span.row-label', {}, d.label), el('span.row-value', {}, ...parts)) };
      if (!bool) { parts[0].setAttribute('aria-label', `Less: ${d.label}`); parts[2].setAttribute('aria-label', `More: ${d.label}`); }
      return row;
    });
    if (ui.immersive.canFullscreen) { const value = el('span.word'); this.rows.push({ value, screen: true, el: el('div.menu-item.row', {}, el('span.row-label', {}, 'Full screen'), el('span.row-value', {}, value)) }); }
    this.rows.forEach((r, i) => { r.i = i; r.el.addEventListener('click', () => { this._at(i); this._change(r, 0); }); });
    this.list = el('div.settings-list', {}, ...this.rows.map((r) => r.el));
    const box = el('div.panel.settings-box', {}, this.list);
    this.cue = scrollCue(box, this.list);
    this.el = el('section.screen.settings', { role: 'dialog', 'aria-label': 'Settings' }, box, el('div.foot', {}, hint('back', 'Back', () => this._close())));
    this.rows.forEach((r) => this._draw(r)); focusOn(this.rows.map((r) => r.el), 0);
  }

  update(dt, input) {
    if (this.cue) { this.cue(); this.cue = null; }
    const full = this.ui.immersive.isFullscreen;
    if (full !== this.full) { this.full = full; const r = this.rows.find((x) => x.screen); if (r) this._draw(r); }
    if (input.pressed('back') || input.pressed('journal')) return this._close();
    if (input.pressed('interact')) return this._change(this.rows[this.index], 0);
    const d = direction(input);
    if (d === 'up' || d === 'down') { this._at((this.index + (d === 'down' ? 1 : this.rows.length - 1)) % this.rows.length); this.ui.sound('ui_move'); }
    else if (d) this._change(this.rows[this.index], d === 'right' ? 1 : -1);
  }

  _at(i) { this.index = i; focusOn(this.rows.map((r) => r.el), i); this.rows[i].el.scrollIntoView({ block: 'nearest' }); }

  _change(row, dir) {
    if (row.screen) { if (dir === 0 || (dir > 0) !== this.ui.immersive.isFullscreen) this.ui.immersive.toggleFullscreen(); return; }
    const s = this.ui.settings, next = step(row.key, s[row.key], dir);
    if (next === s[row.key]) return;
    s[row.key] = next; saveSettings(s); this._draw(row); this.ui.sound('ui_move');
    if (row.key === 'rumble') this.ui.input.rumble(1, 120);
    this.ui.onSettings?.(row.key, next);
  }

  _draw(row) {
    if (row.screen) { row.value.textContent = this.ui.immersive.isFullscreen ? 'On' : 'Off'; return; }
    const v = this.ui.settings[row.key];
    if (row.bool) row.value.textContent = SETTINGS[row.key].words[+v];
    else { const [n] = notches(row.key, v); [...row.value.children].forEach((e, i) => e.classList.toggle('is-on', i < n)); }
  }

  _close() { this.ui.sound('ui_select'); this.ui.close(this); }
}

// ---- something seen from close by: the picture is the screen, with what is written on it

const RING = 0.029, TEXT_TOP = 0.034, CELL = 0.095; // metres: the ring's radius, from a spot down to its words, from one spot to the next

export class CloserScreen {
  /** See closer.js. */
  constructor(ui, { labels, isOut, verb, act, across, where, ink }) {
    Object.assign(this, { ui, labels, isOut, verb, act, across, where, ink });
    this.index = Math.floor(labels.length / 2);
    this.spots = labels.map(({ text, worn, struck }, i) => choice(`spot${worn ? '.is-worn' : ''}${struck ? '.is-struck' : ''}`, () => { this._at(i); this._use(); }, el('span', {}, text)));
    this.ring = el('i.spot-ring', { 'aria-hidden': 'true' });
    this.does = el('span.hint-label');
    const use = choice('hint', () => this._use(), glyph('interact'), this.does); use.classList.add('spot-use'); // with a finger you press the thing itself
    this.el = el('section.screen.closer', { role: 'dialog', 'aria-label': 'Looking closer' }, ...this.spots, this.ring, el('div.foot', {}, use, hint('back', 'Back', () => this.ui.close(this))));
    this._at(this.index);
  }

  resize() { this.stale = true; }

  update(dt, input) {
    const aspect = innerWidth / innerHeight; // the picture takes its new shape after the page does
    if (this.stale || this.aspect !== aspect) { this.aspect = aspect; this.stale = false; this.again = 2; this._lay(); } else if (this.again > 0) { this.again--; this._lay(); }
    const ink = this.ink(); if (ink !== this.now) this.el.style.setProperty('--ink-now', this.now = ink);
    if (input.pressed('back')) { this.ui.close(this); return; }
    if (input.pressed('interact')) { this._use(); return; }
    const d = direction(input); if (!d) return;
    const n = this.labels.length, w = this.across, col = this.index % w;
    const to = d === 'left' ? (col ? this.index - 1 : this.index) : d === 'right' ? (col < w - 1 ? this.index + 1 : this.index) : this.index + (d === 'up' ? -w : w);
    if (to !== this.index && to >= 0 && to < n) { this._at(to); this.ui.sound('ui_move'); }
  }

  _use() { this.act(this.index); this._at(this.index); this._lay(); }

  _at(i) {
    if (i !== this.index) this.el.classList.add('is-chosen'); // with a finger there is no ring until something has been pressed
    this.index = i; focusOn(this.spots, i);
    this.does.textContent = this.verb(i); if (this.laid) this._lay();
    this.spots.forEach((e, k) => { e.classList.toggle('is-out', this.isOut(k)); e.setAttribute('aria-label', `${this.verb(k)}: ${this.labels[k].text || 'nothing written'}`); });
  }

  _lay() {
    const { metre, spots } = this.where(), { dpr } = this.ui, cell = CELL * metre, k = (cell * dpr) / 76, whole = Math.floor(k); // 76: nine letters and a little air
    this.laid = true;
    this.el.style.setProperty('--write', `${(16 * (whole / k > 0.85 ? whole : k)) / dpr}px`); // whole screen pixels for each of the letters' own, if there is room
    spots.forEach(({ hole: [x, y] }, i) => { const s = this.spots[i].style; s.left = `${x - cell / 2}px`; s.top = `${y - TEXT_TOP * metre}px`; s.width = `${cell}px`; s.paddingTop = `${2 * TEXT_TOP * metre}px`; });
    const [x, y] = spots[this.index].ring, r = RING * metre, s = this.ring.style; s.left = `${x - r}px`; s.top = `${y - r}px`; s.width = s.height = `${2 * r}px`;
  }
}
