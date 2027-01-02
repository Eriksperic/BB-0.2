// The running game: which space you are in, what is switched on, and what the player can reach.
import * as THREE from 'three';
import { LAYOUT, SEAT } from './house/layout.js';
import { buildOutside } from './house/outside.js';
import { buildSpace } from './house/space.js';
import { Darkness } from './house/darkness.js';
import { FUSES, fuseKey, needsFuse, powered, hushed } from './house/fuses.js';
import { DoorTransition } from './house/transition.js';
import { Player } from './player.js';
import { buildProp } from './props/index.js';
import { plug, shining } from './props/shapes.js';
import { houseEmitters } from './audio/placement.js';
import { DustMotes } from './ps1/motes.js';
import { globals } from './ps1/material.js';
import { getPixels } from './ps1/textures.js';
import { GameState } from './story/state.js';
import { EVENTS, Events } from './story/events.js';
import { ITEMS } from './story/items.js';
import { offered } from './story/modes.js';
import { FRAGMENTS, LINES } from './story/fragments.js';
import { PROP_ACTIONS, WINDOW_ACTIONS, DOOR_LINES } from './story/interactions.js';
import { pickTarget, blocked, nearestOnPath } from './story/pick.js';

const MOODS = {
  outside: { tint: 0xf0f4ff, haze: 0.45, vignette: 0.4 },
  old: { tint: 0xfff6e8, haze: 0.4, vignette: 0.35 },
  old_living: { tint: 0xfff2e0, haze: 0.45, vignette: 0.35 },
  old_bath: { tint: 0xfcfcf0, haze: 0.4, vignette: 0.35 },
  old_bedroom: { tint: 0xffe8cc, haze: 0.45, vignette: 0.5 },
  old_small: { tint: 0xf8f4f4, haze: 0.4, vignette: 0.45 },
  old_cellar: { tint: 0xfff0d0, haze: 0.35, vignette: 0.55 },
  old_garage: { tint: 0xf8fafc, haze: 0.4, vignette: 0.45 },
  old_nook: { tint: 0xffecc8, haze: 0.35, vignette: 0.65 },
  old_laundry: { tint: 0xf4f8f4, haze: 0.4, vignette: 0.45 },
  old_boiler: { tint: 0xffe4c8, haze: 0.4, vignette: 0.6 },
  old_storage: { tint: 0xffecc8, haze: 0.35, vignette: 0.55 },
  old_storage_b: { tint: 0xf8ecd8, haze: 0.35, vignette: 0.55 },
};

const DOOR_LABELS = { white: 'the door', old: 'the door', pine: 'the front door', glass: 'the glass doors', cellar: 'the green door' };
const smooth = (t) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };

export class Game {
  constructor({ ps1, audio, input, ui, settings, state = new GameState(), play = 'explore' }) {
    Object.assign(this, { ps1, audio, input, ui, settings, state, play }); // play: which of MODES
    this.mode = 'title'; // title | play | door | scene | closer (see closer.js)
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(64, ps1.aspect, 0.04, 60);
    this.camera.rotation.order = 'YXZ';
    this.player = new Player(this.camera);
    this.player.onStep = (surface) => this.audio.play(`step_${surface}`, { volume: 0.7 });
    this.transition = new DoorTransition();
    this.spaces = {}; this.props = new Map(); this.switchState = new Map(); this.unswitched = new Set(); this.shining = new Map(); this.openState = new Map(); this.lights = new Map(); this.emitters = new Map();
    this.time = 0; this.timers = []; this.tweens = []; this.target = null;
    this._dir = new THREE.Vector3();
    for (const id in LAYOUT) this._build(id);
    this.darkness = new Darkness(this.spaces); this._levelOf = (id) => this.lights.get(id).level;
    this.outside = buildOutside();
    for (const e of houseEmitters()) this.emitters.set(e.id.split('/')[1], audio.addEmitter(e));
    this.events = new Events(offered(EVENTS, play), this); // last: they build things into a finished house
  }

  // ---- building ------------------------------------------------------------------------------------------------

  _build(id, space = buildSpace(id)) {
    const targets = [], { layout } = space;
    this.spaces[id] = space;
    space.targets = targets; space.animated = []; space.extras = [];
    for (const p of layout.props) {
      const room = this._roomOf(layout, p.pos), object = buildProp(p.prop, space.rigs[room] ?? space.rig, p.opts);
      object.position.set(...p.pos); object.rotation.y = p.yaw;
      (space.roomGroups[room] ?? space.group).add(object); // hidden along with its room
      object.updateMatrixWorld(true);
      const k = p.id;
      this.props.set(k, object); if (needsFuse(k)) this.shining.set(k, shining(object));
      this.switchState.set(k, p.opts?.on ?? false); if (p.opts?.on === undefined) this.unswitched.add(k);
      if (object.userData.update) space.animated.push(object);
      if (p.light) { const light = space.rig.light(p.light); this.lights.set(k, { light, base: light.intensity, level: 1 }); }
      const action = PROP_ACTIONS[p.id];
      if (action) {
        const t = this._target(k, object, action), b = layout.rooms.find((r) => r.id === room)?.bounds;
        if (b) { t.center.x = THREE.MathUtils.clamp(t.center.x, b[0], b[1]); t.center.z = THREE.MathUtils.clamp(t.center.z, b[2], b[3]); } // what stands in a recess is reached through the wall's face
        targets.push(t);
      }
      for (const [name, part] of Object.entries(object.userData.parts)) { // parts that can be used on their own, like drawers
        const own = PROP_ACTIONS[`${p.id}/${name}`];
        if (own) { const t = this._target(`${k}/${name}`, part, own, true); targets.push(!own.slides ? t : { ...t, home: part.getWorldPosition(new THREE.Vector3()), shut: t.box.clone(), now: new THREE.Vector3() }); }
      }
    }
    for (const d of space.doors) targets.push(this._target(`${id}/${d.id}`, d.object, { verb: 'Open', label: DOOR_LABELS[d.def.style], range: 1.7, run: (g) => g.goThrough(id, d.id) }));
    for (const w of layout.windows) {
      const action = WINDOW_ACTIONS[w.view];
      if (!action || w.door) continue;
      const alongX = Math.abs(Math.sin(w.yaw)) < 0.5, [x, y, z] = w.pos, [ww, wh] = w.size;
      const half = new THREE.Vector3(alongX ? ww / 2 : 0.1, wh / 2, alongX ? 0.1 : ww / 2), c = new THREE.Vector3(x, y, z);
      targets.push({ id: `${id}/window`, action, range: action.range, priority: -0.4, center: c, box: new THREE.Box3(c.clone().sub(half), c.clone().add(half)) });
    }
    for (const w of layout.windows) {
      if (w.view === 'frosted' || w.door) continue;
      const [x, , z] = w.pos, nx = Math.sin(w.yaw), nz = Math.cos(w.yaw), r = 1.1;
      const motes = new DustMotes({ rig: space.rigs[w.room], bounds: { min: [x + nx * r - r, 0.4, z + nz * r - r], max: [x + nx * r + r, 2.2, z + nz * r + r] }, count: 26 });
      space.group.add(motes.object); space.extras.push(motes);
    }
    // Walls only (not furniture) stop the player from reaching things in the next room.
    const solid = new Set(layout.props.map((p) => p.id));
    space.walls = space.colliders.filter((c) => !solid.has(c.id) && !c.low);
  }

  _roomOf(layout, [x, , z]) { return layout.rooms.find(({ bounds: [a, b, c, d] }) => x >= a - 0.05 && x <= b + 0.05 && z >= c - 0.05 && z <= d + 0.05)?.id; }

  _target(id, object, action, dynamic = false) {
    const box = new THREE.Box3().setFromObject(object);
    return { id, object, action, dynamic, box, center: box.getCenter(new THREE.Vector3()), range: action.range, priority: action.priority };
  }

  /** Draw every space and door once behind the loading screen, so nothing stutters the first time you see it. */
  warm(id) {
    const s = this.spaces[id], scene = new THREE.Scene(), { pos: [x, y, z], yaw } = s.doors[0].spawn;
    scene.add(s.group);
    const culled = [], hidden = []; // off-screen things too, and what is still waiting out of sight
    s.group.traverse((o) => { if (!o.visible) { o.visible = true; hidden.push(o); } });
    s.group.traverse((o) => { if (o.isMesh && o.frustumCulled) { o.frustumCulled = false; culled.push(o); } });
    this.camera.position.set(x, y + 1.5, z); this.camera.rotation.set(0, yaw, 0);
    this.ps1.render(scene, this.camera);
    for (const o of culled) o.frustumCulled = true;
    for (const o of hidden) o.visible = false;
    scene.remove(s.group);
  }

  warmDoors() { for (const style in DOOR_LABELS) { this.transition.start(style); this.transition.update(0.016); this.ps1.render(this.transition.scene, this.transition.camera); } }

  warmOutside() { this.outside.resize(this.ps1.aspect); this.outside.drift(0); this.ps1.render(this.outside.scene, this.outside.camera); }

  // ---- small services used by interactions.js ------------------------------------------------------------------

  prop(id) { return this.props.get(id); }
  isOn(id) { return this.switchState.get(id) ?? false; }
  /** Its switch is on, or it has none, and its fuse is in. */
  isLit(id) { return (this.unswitched.has(id) || this.isOn(id)) && powered(id, this.state.switches); }
  /** It has no sound, though it may still be on. */
  isSilent(id) { return !this.isLit(id) || hushed(id, this.state.switches); }
  isOpen(id) { return this.openState.get(id) ?? false; }
  worldPos(id) { const [prop, part] = id.split('/'), p = this.prop(prop), v = part ? p.userData.parts[part].getWorldPosition(new THREE.Vector3()) : p.position; return [v.x, v.y, v.z]; }
  flag(name) { this.state.flags[name] = true; this.state.save(); }

  /** Game-time delay: stops while the game is paused, and never resolves after a restart. */
  wait(seconds) { return new Promise((resolve) => this.timers.push({ at: this.time + seconds, resolve })); }

  tween(seconds, step) { return new Promise((resolve) => this.tweens.push({ t: 0, seconds, step, resolve })); }

  /** Hold something up to look at it. Whatever was being said stops. */
  examine(o) { this.ui.caption(null); return this.ui.examine(o); }

  say(text) { this.ui.caption(text, 2.2 + text.length * 0.055); }

  notice(id) {
    if (this.state.notice(id)) { this.audio.play('fragment', { volume: 0.8 }); this.ui.toast('Written down', 3.2, this.state.fragments.length < 4 ? 'journal' : null); this.input.rumble(0.15, 90); }
    this.say(FRAGMENTS[id].text);
  }

  /** Pick something up: it is kept before it is looked at, so that closing the tab does not lose it. */
  async take(id) {
    if (!this.state.take(id)) return;
    const { place, picture } = ITEMS[id];
    this.props.get(place.prop).userData.set(place.state, false);
    this.audio.play('paper', {});
    await this.examine({ pixels: getPixels(picture), title: '', back: null, down: 'Keep it' });
    this.ui.toast('Taken', 3.2, 'journal'); this.input.rumble(0.15, 90);
  }

  /** Is it still lying where it is found? Never, in a mode that does not have it. */
  lies(id) { return offered([ITEMS[id]], this.play).length > 0 && !this.state.carries(id); }

  /** Do what can be done with something you carry. */
  use(id) { if (this.state.carries(id)) ITEMS[id].use?.run(this); }

  setOn(id, on, { remember = true } = {}) {
    this.switchState.set(id, on);
    if (remember) this.state.setSwitch(id, on);
    this._power(id);
    this._syncSwitchPlates();
  }

  /** Let a prop show, and sound, whether it is on and has power. */
  _power(id) {
    const lit = this.isLit(id), { switches } = this.state;
    this.props.get(id)?.userData.set('on', lit);
    if (this.shining.has(id)) plug(this.shining.get(id), powered(id, switches));
    this.emitters.get(id)?.setOn(!this.isSilent(id));
  }

  /** Screw a fuse in or out. What it feeds dies at the first turn, and comes back with the last. */
  async setFuse(i, fitted) {
    const key = fuseKey(i), { feeds, hushes = [] } = FUSES[i];
    this.setOpen(key, !fitted, 0.9);
    if (fitted) { const turn = this._openTurn; await this.wait(0.8); if (this._openBy[key] !== turn) return; } // taken out again meanwhile
    this.state.setSwitch(key, fitted);
    for (const id of [...feeds, ...hushes]) this._power(id);
  }

  /** A wall switch drives every prop it is wired to, following the first one. */
  flip(id) {
    const on = !this.isOn(id);
    const plate = LAYOUT[this.spaceId].props.find((p) => p.switches?.includes(id));
    for (const t of plate?.switches ?? [id]) this.setOn(t, on);
  }

  _syncSwitchPlates() {
    for (const s of Object.values(LAYOUT)) for (const p of s.props) if (p.switches) this.props.get(p.id)?.userData.set?.('on', this.switchState.get(p.switches[0]));
  }

  /** id: 'prop/part', something in a prop that opens. */
  setOpen(id, open, seconds = 0.75) {
    const [prop, part] = id.split('/');
    const from = this._openLevel?.[id] ?? 0, to = open ? 1 : 0, turn = this._openTurn = (this._openTurn ?? 0) + 1;
    this._openLevel ??= {}; (this._openBy ??= {})[id] = turn; // only the latest push moves it
    this.openState.set(id, open);
    this.tween(seconds, (t) => { if (this._openBy[id] !== turn) return; const v = from + (to - from) * smooth(t); this._openLevel[id] = v; this.props.get(prop).userData.set(part, v); });
  }

  _openAtOnce(id) { const [prop, part] = id.split('/'); this.openState.set(id, true); (this._openLevel ??= {})[id] = 1; (this._openBy ??= {})[id] = 0; this.props.get(prop).userData.set(part, 1); }

  /** Every drawer that was left open is shut again, at once. */
  _shutParts() {
    for (const id of this.openState.keys()) {
      const [prop, part] = id.split('/');
      this.openState.set(id, false); this._openLevel[id] = 0; this._openBy[id] = 0; this.props.get(prop).userData.set(part, 0);
    }
  }

  // ---- entering and leaving ------------------------------------------------------------------------------------

  get space() { return this.spaces[this.spaceId]; }

  /** during: this is part of what is happening by itself, which therefore goes on. */
  enter(id, spawn, moodSeconds = 0, { during = false } = {}) {
    if (!during) this.events.stop();
    if (this.spaceId) this.scene.remove(this.space.group);
    this.spaceId = id;
    const s = this.space;
    this.scene.add(s.group);
    this.target = null;
    this.player.eyeHeight = s.layout.eyeHeight;
    this.player.teleport(spawn);
    this.audio.setSpace(id, s.layout.tone);
    this.ps1.setMood(MOODS[id] ?? s.layout.mood, moodSeconds);
    this.ps1.clearGhost();
  }

  async goThrough(spaceId, doorId) {
    if (this.mode !== 'play') return;
    const { to, style, locked, hinge, pull } = this.spaces[spaceId].doors.find((d) => d.id === doorId).def;
    if (locked) { this.say(locked); return; }
    this.events.stop();
    this.mode = 'door';
    this.ui.setPrompt(null);
    this.audio.play('door_open', {});
    await this.ui.fade(1, 0.35, '#000');
    this.transition.start(style, { hinge, pull });
    this.ps1.setMood({ tint: 0xffffff, haze: 0.4, vignette: 0.5 }, 0);
    this.ui.fade(0, 0.35, '#000');
    await new Promise((resolve) => { this._doorDark = resolve; });
    this.enter(to.space, this.spaces[to.space].doors.find((d) => d.id === to.door).spawn);
    this.ui.fade(1, 0, '#000');
    this.audio.play('door_close', { volume: 0.6 });
    this.mode = 'play';
    this.ui.fade(0, 0.7, '#000');
    await this.wait(0.7); // game time, so that nothing is said behind the journal
    const name = `${spaceId}/${doorId}`;
    if (DOOR_LINES[name] && !this.state.flags[name]) { this.flag(name); DOOR_LINES[name](this); }
  }

  /** Put the whole house into the state the save describes. */
  _restore() {
    this.events.reset();
    for (const s of Object.values(LAYOUT)) for (const p of s.props) {
      const on = this.state.switches[p.id] ?? p.opts?.on;
      if (on !== undefined) this.setOn(p.id, on, { remember: false });
    }
    for (const [id, { place }] of Object.entries(ITEMS)) this.props.get(place.prop).userData.set(place.state, this.lies(id));
    this._shutParts();
    FUSES.forEach((f, i) => { const key = fuseKey(i); if (this.state.switches[key] === false) this._openAtOnce(key); for (const id of [...f.feeds, ...(f.hushes ?? [])]) this._power(id); });
    this.darkness.reset();
  }

  /** On the way back to the title: the picture fades, and nothing in the house can be started or finished any more. */
  leave() {
    this.mode = 'scene'; this.pose = null; this._rouse = null; this.events.reset();
    this.timers = []; this.tweens = [];
  }

  _enterStart() { this.enter(SEAT.space, LAYOUT[SEAT.space].spawns.start); }

  /** The title screen: the garden at midnight. */
  showTitle() {
    this.mode = 'title'; this._rouse = null;
    this.timers = []; this.tweens = [];
    this.scene.children.slice().forEach((c) => this.scene.remove(c));
    this._restore();
    this._enterStart();
    this.ps1.setMood(MOODS.outside, 0); this.audio.setSpace(this.spaceId, 'night'); this.camera.position.set(0, 60, 0); // out of earshot of the clocks
    this.player.enabled = false;
  }

  /** room: id of a space to start in, instead of waking on the sofa (the ?room= link). */
  async begin(choice, room = null) {
    if (choice === 'new') { this.state.reset(); this.state.save(); }
    this.timers = []; this.tweens = [];
    await this.ui.fade(1, 0.6, '#000');
    this.scene.remove(this.space.group);
    this._restore();
    if (room) { this.enter(room, this.spaces[room].doors[0].spawn); this.player.enabled = true; this.mode = 'play'; this.ui.fade(0, 1.5, '#000'); return; }
    this._enterStart();
    this.mode = 'scene';
    await this._wake();
  }

  /** Seated on the sofa across from the fire. */
  async _wake() {
    const { position, yaw, pitch } = SEAT;
    this._pose(position, yaw, pitch);
    this.ui.fade(0, 4, '#000');
    // Anyone who has been here before may not want to lie through it: a press or a step, and you are up.
    let roused;
    const early = new Promise((resolve) => { roused = this._rouse = () => { this._rouse = null; resolve(true); }; });
    const lie = async () => { await this.wait(2.6); for (const line of LINES.wake) { if (this._rouse !== roused) return false; this.say(line); await this.wait(3.4); } return false; };
    if (await Promise.race([lie(), early])) { this.ui.fade(0, 0.5, '#000'); for (const line of LINES.wake) this.say(line); return this._getUp(); }
    this._rouse = null;
    await this._standUp();
  }

  _pose(position, yaw, pitch) { this.player.enabled = false; this.pose = { position: new THREE.Vector3(...position), yaw, pitch }; }

  async _standUp() {
    this.awaitingStand = true;
    await new Promise((resolve) => { this._stand = resolve; });
    await this._getUp();
  }

  async _getUp() {
    this.awaitingStand = false;
    const { position, yaw, pitch } = this.pose, a = position.clone(), { spawns, eyeHeight } = LAYOUT[SEAT.space], spawn = spawns.start;
    const b = new THREE.Vector3(spawn.pos[0], eyeHeight, spawn.pos[2]);
    await this.tween(1.1, (t) => { this.pose.position.lerpVectors(a, b, smooth(t)); });
    this.player.teleport({ pos: spawn.pos, yaw });
    this.player.pitch = pitch;
    this.pose = null; this.player.enabled = true; this.mode = 'play';
  }

  // ---- every frame ---------------------------------------------------------------------------------------------

  update(dt) {
    const unseen = this.ui.blocked && this.mode !== 'title'; // phone held upright: nothing happens until it is turned
    const paused = unseen || (this.ui.modal && this.mode === 'play');
    if (!paused) this.time += dt;
    this._runTimers(paused ? 0 : dt);
    globals.uTime.value = this.time % 3600;

    if (unseen) { /* wait */ } else if (this.mode === 'door') {
      if (this.input.pressed('interact') || this.input.pressed('back')) this._hurry = true;
      const steps = this._hurry ? 3 : 1;
      for (let i = 0; i < steps && this._doorDark; i++) if (this.transition.update(dt) !== 'running') { const f = this._doorDark; this._doorDark = null; this._hurry = false; f(); }
    } else if (this.mode === 'play' && !this.ui.modal) this._play(dt);
    else if (this.mode === 'scene') this._stage(dt);
    else if (this.mode === 'title') this.outside.drift(this.time);
    if (this.mode !== 'play' || this.ui.modal) this._setTarget(null);
    this.ui.setWalking(this.mode === 'play');

    this._animate(dt);
    const p = this.camera.position;
    this.audio.setListener([p.x, p.y, p.z], this.camera.rotation.y);
  }

  _runTimers(dt) {
    if (!dt) return;
    for (let i = this.timers.length - 1; i >= 0; i--) if (this.time >= this.timers[i].at) this.timers.splice(i, 1)[0].resolve();
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const w = this.tweens[i];
      w.t = Math.min(1, w.t + dt / w.seconds); w.step(w.t);
      if (w.t === 1) { this.tweens.splice(this.tweens.indexOf(w), 1); w.resolve(); }
    }
  }

  _play(dt) {
    this.player.update(dt, this.input, this.space);
    if (this.input.pressed('journal')) { this.ui.setPrompt(null); this.ui.caption(null); this.onJournal?.(); return; }
    this.events.update(dt);
    this._pick();
    if (this.target && this.input.pressed('interact')) { this.input.rumble(0.1, 40); Promise.resolve(this.target.action.run(this)).catch((e) => console.error(e)); }
  }

  _pick() {
    this.camera.getWorldDirection(this._dir);
    const o = this.camera.position;
    for (const t of this.space.targets) {
      if (t.action.when && !(t.enabled = t.action.when(this))) continue;
      if (!t.dynamic) continue;
      t.box.setFromObject(t.object);
      if (t.home) { t.box.union(t.shut); nearestOnPath(o, this._dir, t.home, t.object.getWorldPosition(t.now), t.center); } // anywhere along the way it slides, so a second press finds the same one
      else t.box.getCenter(t.center);
    }
    let t = pickTarget(o, this._dir, this.space.targets);
    if (t && blocked(o, t.center, this.space.walls)) t = null;
    this._setTarget(t);
  }

  _setTarget(t) {
    const val = (v) => (typeof v === 'function' ? v(this) : v);
    const verb = t && val(t.action.verb), label = t && val(t.action.label);
    if (t === this.target && verb === this._verb && label === this._label) return;
    if (this.target?.object && t !== this.target) this._glow(this.target.object, 0);
    this.target = t; this._verb = verb; this._label = label;
    this.ui.setPrompt(t ? { verb, label } : null);
  }

  _glow(object, amount) {
    object.traverse((m) => {
      const u = m.material?.uniforms?.uColor; if (!u) return;
      m.userData.baseColor ??= u.value.clone();
      u.value.copy(m.userData.baseColor).multiplyScalar(1 + amount);
    });
  }

  _stage() {
    if (!this.pose) return;
    this.camera.position.copy(this.pose.position);
    this.camera.position.y += Math.sin(this.time * 0.9) * 0.008; // breathing
    const { move } = this.input, stirs = Math.hypot(move.x, move.y) > 0.35 || this.input.pressed('interact') || this.input.pressed('back');
    if (this._rouse && stirs) this._rouse();
    if (this.awaitingStand) {
      this.pose.yaw -= this.input.look.x; this.pose.pitch = Math.max(-1, Math.min(1, this.pose.pitch + this.input.look.y));
      if (stirs) { this.awaitingStand = false; const f = this._stand; this._stand = null; f?.(); }
    }
    this.camera.rotation.set(this.pose.pitch, this.pose.yaw, 0);
  }

  _animate(dt) {
    const s = this.space, t = this.time;
    s.cull(this.camera.position.x, this.camera.position.z);
    for (const o of s.animated) o.userData.update(dt, t);
    for (const m of s.extras) m.update(dt, t);
    for (const [k, l] of this.lights) {
      const goal = this.isLit(k) ? 1 : 0;
      l.level += (goal - l.level) * Math.min(1, dt * 9); if (Math.abs(goal - l.level) < 0.002) l.level = goal;
      l.light.intensity = l.base * l.level;
    }
    const p = this.camera.position, here = s.roomAt(p.x, p.z)?.id ?? null;
    this.darkness.update(this.mode === 'title' ? 0 : dt, this.spaceId, here, this._levelOf);
    this.scene.background = (s.rigs[here] ?? s.rig).uniforms.uFogColor.value;
    s.rig.update();
    if (this.target?.object) this._glow(this.target.object, 0.14 + 0.1 * Math.sin(t * 4));
  }

  render() {
    if (this.mode === 'door' && this._doorDark && this.transition.active) this.ps1.render(this.transition.scene, this.transition.camera);
    else if (this.mode === 'title') this.ps1.render(this.outside.scene, this.outside.camera);
    else this.ps1.render(this.scene, this.camera);
  }

  resize() {
    this.ps1.resize();
    for (const c of [this.camera, this.transition.camera]) { c.aspect = this.ps1.aspect; c.updateProjectionMatrix(); }
    this.outside.resize(this.ps1.aspect);
  }
}
