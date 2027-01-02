// Five glasses of water, one after the other, without leaving the kitchen: the house comes loose. The kitchen grows to twice its
// length, the hall no longer ends, and at the end of it there is a cart, and a long way down to a cave. From there it ends in one
// of two ways (owner): you talk to whoever is sitting there, or you leave them be and go deeper, to what is in house/deep.js.
// The cat is far more than it says, and nothing in talking to it may give that away (owner).
// In both modes, and as often as you like (owner). Nothing of it is saved: it ends where it began, with a glass in your hand.
//
// It happens in two spaces of its own, `dream_house` (house/dream.js) and `dream_cave` (house/cave.js), and goes through the
// stages below, in order. The real house is never changed.
import * as THREE from 'three';
import { buildSpace } from '../house/space.js';
import { DREAM, HALL_END, MID, WIDER, slides } from '../house/dream.js';
import { ROCK_AT, ROCK_HIGH, buildCave } from '../house/cave.js';
import { DEEP, ISLAND, LIGHT_AT, TOON } from '../house/deep.js';
import { buildProp } from '../props/index.js';
import { LAST } from '../props/old.js';
import { edgesOf, growths } from '../ps1/fractal.js';
import { globals } from '../ps1/material.js';
import { rng } from '../ps1/paint.js';
import { SEAT_AT_SINK, wakeWithGlass } from './drink-water.js';
import { slide } from '../house/collide.js';
import { CART, CAT } from './fragments.js';

export const ENOUGH = 5;
const RISE = 4, WIDEN = 7, RIDE = 30, ON = 46; // seconds: the last two are the ride down to the cave, and the one from there to the bottom
const SWAY = 1.7, WAVES = 0.62; // metres to either side, radians a metre
const LIT = 3; // the cold light that falls on the rock
const FAR = 10.5, NEAR = 3.4; // from the cat: where it is still a cat, and where it has stopped being one
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** How far down the track the cart is, 0..1, after so much of the ride: it gathers speed, and comes to rest gently. */
export function along(t) { const a = 0.14, b = 0.24, full = 1 - a / 2 - b / 2, k = clamp(t); return (k < a ? (k * k) / (2 * a) : k < 1 - b ? k - a / 2 : full - ((1 - k) ** 2) / (2 * b)) / full; }

const inKitchen = (g) => g.spaceId === 'old' && g.space.roomAt(g.player.position.x, g.player.position.z)?.id === 'old_kitchen';

function buildHouse(g) {
  g._build('dream_house', buildSpace('dream_house', DREAM));
  const s = g.spaces.dream_house; s.targets = []; // nothing here can be used, and no door opens
  const head = s.rigs.dream_head.uniforms; head.uAmbient.value.setHex(0x38302e); head.uFogColor.value.setHex(0x08070a); head.uLevel.value = 0.4;
  const kitchen = s.roomGroups.old_kitchen, at = (o) => ({ o, x: o.position.x }), own = new Set(DREAM.props.filter(slides).map((p) => g.prop(p.id)));
  const shell = kitchen.children.filter((o) => !o.userData.prop).map(at), east = [...[...own].map(at), at(s.group.getObjectByName('garden'))];
  s.group.traverse((m) => { if (m.isMesh) m.frustumCulled = false; }); // the picture is bent after it has been decided what is in it
  s.group.updateMatrixWorld(true);
  const r = rng('edges'), still = DREAM.props.filter((p) => !slides(p) && !/rocks|torch|cart|bulb|pantry|_door$/.test(p.id)), here = still.filter((p) => p.pos[0] > 0), there = still.filter((p) => p.pos[0] <= 0);
  const few = (p, n) => edgesOf(g.prop(p.id), n, r), big = (list, size) => list.map((e) => ({ ...e, size }));
  const indoors = here.flatMap((p) => (p.prop === 'old_range' ? big(few(p, 30).filter((q) => q.at.x < 2.6), 0.22) : few(p, 3)));
  const hall = [...there.flatMap((p) => few(p, 1)), ...s.doors.filter((d) => d.def.pos[2] > 2.4 && d.def.pos[2] < HALL_END).flatMap((d) => big(edgesOf(d.object, 5, r), 0.5))];
  for (let z = 7.5; z < 38; z += 0.6) { const e = r() < 0.5 ? 1 : -1; hall.push({ at: new THREE.Vector3(MID + e * 1.05, r() < 0.6 ? 2.48 : 0.03, z), out: new THREE.Vector3(-e, 0, 0.9 * (r() - 0.5)).normalize(), size: 0.55 + 0.4 * r() }); } // along the edges of the hall itself
  const plants = [growths(s.rigs.old_kitchen, indoors), growths(s.rigs.old_hall, hall, { seed: 'hall' })]; kitchen.add(plants[0]); s.roomGroups.old_hall.add(plants[1]);
  // the last cupboards along both walls: every corner beyond their near edge is drawn out as far as the wall goes
  const drawn = [['dream_old_range', LAST.edge, -1, 1.575 + LAST.edge], ['dream_old_pantry', -0.35, 1, 0.7]].flatMap(([id, edge, way, wide]) => { const list = []; g.prop(id).traverse((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); list.push({ at: m.geometry.attributes.position, was: m.geometry.attributes.position.array.slice(), edge, way, wide }); }); return list; });
  const pull = (k) => 1 + (k * WIDER) / (1.575 + LAST.edge), doors = [['dream_high_door', LAST.high], ['dream_low_door', LAST.low]].map(([id, [from, to, y, , out]]) => { const o = g.prop(id); o.position.set(0, y, 3.88 - out); return { o, from, to, handle: o.userData.parts.handle, angle: 0, speed: 0, x: 0, z: 3.88 - out, w: 1, creak: 0 }; });
  const swing = (d) => { d.o.rotation.y = Math.PI - d.angle; d.o.updateMatrixWorld(true); };
  s.colliders.push({ minX: 3, maxX: 3.15 + WIDER, minZ: 3.58, maxZ: 4.18, id: 'drawn_range' }, { minX: 2.43, maxX: 3.15 + WIDER, minZ: 0, maxZ: 0.6, id: 'drawn_pantry' });
  const inside = []; for (let i = 0; i < 16; i++) inside.push({ at: new THREE.Vector3(3 + 2.9 * r(), i % 3 ? [1.45, 1.79, 2.13][i % 3] : 0.12, i % 3 ? 4.05 : 3.95), out: new THREE.Vector3(0, 0.3, -1).normalize(), size: i % 3 ? 0.34 : 0.26 });
  plants.push(growths(s.rigs.old_kitchen, inside, { seed: 'inside' })); kitchen.add(plants[2]);
  let wide = -1;
  const wall = { minX: 0, maxX: 3.15 + WIDER + 1, minZ: 0, maxZ: 4.18, id: 'wall_moving' }, { uAmbient, uFogColor } = s.rigs.old_hall.uniforms, light = ['old_kitchen', 'old_hall', 'old_cloakroom'].map((id) => { const u = s.rigs[id].uniforms; return { id, u, day: u.uAmbient.value.clone(), haze: u.uFogColor.value.clone(), was: new THREE.Color(), air: new THREE.Color(), level: 1 }; }), dark = new THREE.Color(0x4c4258), black = new THREE.Color(0x08070a);
  return {
    space: s, plants, doors, swing,
    /** The kitchen's east wall, from where it really is (0) to twice as far (1). */
    widen(k) {
      const f = (1 + k) / 2; for (const { o, x } of shell) { o.position.x = x * f; o.scale.x = f; o.updateMatrix(); } for (const { o, x } of east) { o.position.x = x - (own.has(o) ? WIDER * (1 - k) : -WIDER * k); o.updateMatrix(); }
      if (k !== wide) {
        // the tiles come a little off the wall, or it breathes through them
        wide = k; for (const { at, was, edge, way, wide: w } of drawn) { const more = 1 + (k * WIDER) / w; for (let i = 0; i < was.length; i += 3) { const over = (was[i] - edge) * way; if (over > 0) at.array[i] = edge + way * over * more; if (over > 0 && was[i + 2] < -0.29 && was[i + 1] > 0.88 && was[i + 1] < 1.5) at.array[i + 2] = was[i + 2] + 0.07 * k; } at.needsUpdate = true; }
        for (const d of doors) { const e = LAST.edge, p = pull(k), hinge = e + (d.from - e) * p; d.w = (d.to - d.from) * p; d.x = 1.575 - hinge; d.o.position.x = d.x; d.o.userData.set('width', d.w); swing(d); }
      }
      wall.minX = (3.15 + WIDER) * f; const i = s.colliders.indexOf(wall); if (k < 1 && i < 0) s.colliders.push(wall); else if (k >= 1 && i >= 0) s.colliders.splice(i, 1);
    },
    /** The hall gets darker the further you are down it. */
    dusk(k) { uAmbient.value.lerp(dark, k); uFogColor.value.lerp(black, k); },
    /** As light or as dark as the real rooms are now, with the same lamps lit. */
    match(real) {
      for (const l of light) { const u = real.rigs[l.id].uniforms; l.was.copy(u.uAmbient.value); l.air.copy(u.uFogColor.value); l.level = u.uLevel.value; }
      for (const p of DREAM.props) { const id = p.id.slice(6); if (!p.light || !g.props.has(id)) continue; const lit = g.isLit(id); g.switchState.set(p.id, lit); g.prop(p.id).userData.set('on', lit); g.lights.get(p.id).level = lit ? 1 : 0; }
    },
    /** Then it grows light by itself, lamps or no lamps. Before dusk(). */
    dawn(k) { for (const l of light) { l.u.uAmbient.value.copy(l.was).lerp(l.day, k); l.u.uFogColor.value.copy(l.air).lerp(l.haze, k); l.u.uLevel.value = lerp(l.level, 1, k); } },
  };
}

function buildBelow(g) {
  const s = g.spaces.dream_cave = buildCave(), cat = buildProp('spirit_cat', s.rig); cat.position.set(ROCK_AT[0], ROCK_HIGH, ROCK_AT[1]); cat.rotation.y = 0.08; s.group.add(cat); s.animated.push(cat);
  // what the wind carries past you on the way down
  const wind = new THREE.Group(), rush = Array.from({ length: 14 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.006, 0.9), new THREE.MeshBasicMaterial({ color: 0xc8b8a0, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = Math.PI / 2; m.userData.a = i * 2.4; m.userData.z = -i * 0.7; wind.add(m); return m; }); s.group.add(wind);
  const sound = (kind, id, reach, volume) => { const e = g.audio.addEmitter({ id: `dream_cave/${id}`, kind, space: 'dream_cave', position: [0, 0, 0], on: false, volume, reach }); return { on: (v) => e?.setOn(v), at: (p) => e?.setPosition(p), loud: (k, p) => e?.setPosition([p.x, p.y - reach * 0.9 * (1 - k), p.z]) }; };
  return { space: s, cat, wind, rush, air: sound('cave_wind', 'wind', 10, 1), wheels: sound('cart', 'cart', 10, 1), purr: sound('purr', 'cat', 13, 1), falls: s.deep.falls.map((p, i) => { const e = sound('falls', `falls_${i}`, 95, 1.6); e.at(p); return e; }) };
}

export const fiveGlasses = {
  id: 'five_glasses', explore: true, again: true,

  build(g) {
    for (const [id, kind, x, z, reach] of [['fridge', 'fridge', 2.08, 0.3, 7], ['clock', 'clock', 0, 2.38, 6]]) g.audio.addEmitter({ id: `dream_house/${id}`, kind, space: 'dream_house', position: [x, 1, z], on: true, volume: 0.6, reach });
    return { house: buildHouse(g), below: buildBelow(g) };
  },

  /** Asked every frame, so this is also where the count is lost when you leave the kitchen. */
  when(g) { if (!g.glasses) return false; if (!inKitchen(g)) { g.glasses = 0; return false; } return g.glasses >= ENOUGH; },

  start(g, { house, below }) {
    g.glasses = 0;
    const real = g.space, targets = real.targets, calm = g.ui.calm ? 0.3 : 1, { player, camera } = g, { cat, space: cave } = below, set = cat.userData.set, { rail, on, deep } = cave;
    const sway = globals.uSway.value, v = new THREE.Vector3();
    let stage = 'rise', t = 0, clock = 0, line = rail, lasts = RIDE, leave = null, morph = 0, said = 0, moved = 0, roll = 0, lastYaw = 0, over = false, busy = false;
    const shore = cave.colliders, { far } = camera;
    real.targets = []; // you have had too much to open anything

    const dream = (k) => { globals.uDream.value = k * calm; g.ps1.dream = k * (g.ui.calm ? 0.45 : 1); g.ps1.dreamTime = clock * calm; };
    const go = (next) => { stage = next; t = 0; };
    /** Somewhere else, without a seam: same place, same step, same look. */
    const shift = (id, pos, yaw, pitch) => { const { _vx, _vz } = player; g.enter(id, { pos, yaw }, 2, { during: true }); player.pitch = pitch; player._vx = _vx; player._vz = _vz; player._place(); };
    const target = (object, action, range) => { const box = new THREE.Box3().setFromObject(object); return { id: 'dream', object, action, box, center: box.getCenter(new THREE.Vector3()), range, priority: 0.5 }; };
    const fades = (body, tail, head) => { set('fade_body', body); set('fade_tail', tail); set('fade_head', head); };

    const board = target(g.prop('dream_cart'), { ...CART, run: async () => {
      if (busy) return; busy = true;
      player.enabled = false; house.space.targets = [];
      await g.ui.fade(1, 0.6, '#000'); if (over) return;
      line = rail; lasts = RIDE; moved = 0; cave.roll(0); const { t: way } = rail.at(0); lastYaw = Math.atan2(-way.x, -way.z);
      shift('dream_cave', [0, 0, 0], lastYaw, 0); player.enabled = false; dream(0.3); sway.x = 0;
      globals.uToon.value.set(TOON.from, TOON.over); below.air.on(true); below.wheels.on(true); go('ride'); ride(0); g.ui.fade(0, 1.2, '#000'); busy = false;
    } }, 2.4);

    function ride(dt) {
      const k = along(t / lasts), s = k * line.length, speed = dt ? (s - moved) / dt : 0, f = cave.roll(s, line), fast = clamp(speed / 8); moved = s;
      const yaw = Math.atan2(-f.t.x, -f.t.z), turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw)); lastYaw = yaw;
      if (dt) { player.yaw += turn - g.input.look.x; player.pitch = clamp(player.pitch + g.input.look.y, -1.2, 1.2); roll += ((g.ui.calm ? 0 : clamp((turn / dt) * 0.16, -0.16, 0.16)) - roll) * Math.min(1, dt * 3); }
      const facing = Math.cos(player.yaw - yaw), shake = g.ui.calm ? 0 : fast * 0.008;
      v.copy(f.p).addScaledVector(f.u, 1.32 + shake * Math.sin(clock * 31)).addScaledVector(f.r, shake * Math.sin(clock * 23)).addScaledVector(f.t, -0.22);
      player.position.copy(v); player.position.y -= player.eyeHeight; camera.position.copy(v); camera.rotation.set(player.pitch + Math.asin(f.t.y) * 0.85 * facing, player.yaw, roll * facing);
      below.air.loud(0.45 + 0.55 * fast, v); below.wheels.loud(0.25 + 0.75 * Math.sqrt(fast), v); if (t > lasts - 1.2) below.wheels.on(false);
      below.wind.position.copy(v); below.wind.quaternion.copy(cave.cart.quaternion); // +Z is the way you are going
      for (const m of below.rush) { m.userData.z -= dt * speed * 1.5; if (m.userData.z < -5) { m.userData.z += 11; m.userData.a += 2.1; } m.position.set(Math.sin(m.userData.a) * 1.1, 0.1 + Math.cos(m.userData.a) * 0.75, m.userData.z); m.material.opacity = 0.32 * fast * smooth(6, 3, m.userData.z); }
      if (fast > 0.5 && Math.floor(t / 1.7) !== Math.floor((t - dt) / 1.7)) g.input.rumble(0.18, 120);
      return fast;
    }

    // The absurd cupboard doors. You take hold, keep holding, and walk backwards; they are heavy, and come when they come.
    const grips = house.doors.map((d) => ({ ...target(d.handle, { verb: 'Open', label: 'the door', run: () => {} }, 2.3), id: d.o.name, dynamic: true, door: d, priority: 0.6 }));
    let hand = null;
    function haul(dt) {
      if (!g.input.gripping) hand = null; else if (!hand && g.target?.door) { hand = g.target.door; g.input.rumble(0.15, 80); }
      const p = player.position;
      for (const d of house.doors) {
        let want = 0;
        if (d === hand) { const gx = p.x - Math.sin(player.yaw) * 0.7, gz = p.z - Math.cos(player.yaw) * 0.7, to = clamp(Math.atan2(d.z - gz, d.x - gx), 0, 1.45); want = clamp((to - d.angle) * 1.3, -0.2, 0.2); }
        d.speed += (want - d.speed) * Math.min(1, dt * 1.5); d.angle = clamp(d.angle + d.speed * dt, 0, 1.45); house.swing(d);
        if (Math.abs(d.speed) > 0.05 && (d.creak -= dt) <= 0) { d.creak = 0.85; g.audio.play('drawer_out', { position: [d.x - Math.cos(d.angle) * d.w * 0.5, 1.5, d.z - Math.sin(d.angle) * d.w * 0.5], pitch: 0.5, volume: 1.2 }); }
      }
      if (hand) { // you can get no further from it than your arm is long
        const hx = hand.x - Math.cos(hand.angle) * hand.w, hz = hand.z - Math.sin(hand.angle) * hand.w, dx = hx - p.x, dz = hz - p.z, far = Math.hypot(dx, dz);
        if (far > 2.4) hand = null; else if (far > 1.05) { const q = slide(p, (dx / far) * (far - 1.05), (dz / far) * (far - 1.05), house.space.colliders, 0.28); p.x = q.x; p.z = q.z; player._place(); }
      }
      house.plants[2].userData.grow(Math.max(...house.doors.map((d) => smooth(0.1, 1.2, d.angle)))); house.plants[2].userData.tint(clock);
    }

    const speak = { ...CAT, run: () => {
      if (said < CAT.says.length) g.say(CAT.says[said++]);
      else { cave.targets = []; g.ui.caption(null); go('gone'); }
    } };

    const deeper = { ...CART, run: () => { cave.targets = []; player.enabled = false; g.ui.caption(null); below.step = { from: camera.position.clone(), yaw: player.yaw, pitch: player.pitch }; go('board'); } };
    /** It follows you with its eyes. */
    const watch = () => set('look', Math.atan2(camera.position.x - ROCK_AT[0], camera.position.z - ROCK_AT[1]) - cat.rotation.y);

    const stages = {
      rise() { // still the real kitchen, or the hall
        dream(0.6 * smooth(0, RISE, t));
        if (t < RISE) return;
        for (const d of house.doors) d.angle = d.speed = 0; house.widen(0); house.doors.forEach(house.swing); house.match(real); house.dawn(0); for (const p of house.plants) p.userData.grow(0);
        const { x, y, z } = player.position; shift('dream_house', [x, y, z], player.yaw, player.pitch); go('house');
      },
      house(dt) {
        const z = player.position.z, deep = smooth(14, HALL_END - 2, z), inHead = z > HALL_END;
        house.widen(smooth(0, WIDEN, t)); house.dawn(smooth(0, 10, t)); house.dusk(deep);
        house.plants[0].userData.grow(smooth(0.5, 24, t)); house.plants[1].userData.grow(Math.max(smooth(4, 40, t) * 0.5, smooth(4, 30, z))); for (const p of house.plants) p.userData.tint(clock);
        dream(lerp(0.6, 1, smooth(0, 8, t)) * (1 - 0.65 * smooth(HALL_END - 8, HALL_END + 1, z)));
        sway.set(SWAY * (g.ui.calm ? 0.15 : 1) * smooth(5.5, 15, z) * (1 - smooth(HALL_END - 9, HALL_END - 2, z)), WAVES, clock * 0.85, z);
        haul(dt); if (!busy) house.space.targets = inHead ? [board] : t > WIDEN ? grips : [];
      },
      board(dt) { // over the side and into it
        const { from, yaw, pitch } = below.step, k = smooth(0, 1.4, t), { p, t: way } = on.at(0), to = Math.atan2(-way.x, -way.z);
        camera.position.set(lerp(from.x, p.x, k), lerp(from.y, p.y + 1.32, k) + 0.3 * Math.sin(Math.PI * k), lerp(from.z, p.z + 0.22, k)); player.yaw = yaw + Math.atan2(Math.sin(to - yaw), Math.cos(to - yaw)) * k; player.pitch = pitch * (1 - k); camera.rotation.set(player.pitch, player.yaw, 0); live(dt, 0.25); // after the eyes have moved: what there is to see depends on where they are
        if (t < 1.4) return;
        line = on; lasts = ON; moved = 0; lastYaw = to; camera.far = 260; camera.updateProjectionMatrix(); below.wheels.on(true); go('ride');
      },
      ride(dt) {
        const fast = ride(dt), down = line === on; dream(down ? 0 : 0.3 * (1 - smooth(0, RIDE * 0.8, t))); live(dt, 0.25 + 0.75 * fast);
        if (down) { watch(); g.ps1.setFine(smooth(TOON.from - 1, TOON.from - TOON.over - 6, camera.position.y)); for (const e of below.falls) e.on(camera.position.y < -18); }
        if (t < lasts + 0.6) return;
        // and out, over the side
        const from = camera.position.clone(), yaw = player.yaw; const { p } = line.at(line.length); g.audio.play('cart_stop', { position: [p.x, p.y + 0.4, p.z] }); go('out');
        leave = down ? { pos: [DEEP[0] + 7.6, DEEP[1] + ISLAND, DEEP[2] + 2.4], then: 'deep' } : { pos: [1.25, 0, 7.9], then: 'cave' }; below.step = { from, yaw, pitch: camera.rotation.x };
      },
      out(dt) {
        const { from, yaw, pitch } = below.step, k = smooth(0, 1.6, t); roll = 0;
        camera.position.set(lerp(from.x, leave.pos[0], k), lerp(from.y, leave.pos[1] + 1.55, k) + 0.35 * Math.sin(Math.PI * k), lerp(from.z, leave.pos[2], k)); camera.rotation.set(pitch * (1 - k), yaw, 0); live(dt, 0.2);
        for (const m of below.rush) m.material.opacity = 0;
        if (t < 1.6) return;
        if (leave.then === 'deep') { cave.ground = leave.pos[1]; cave.colliders = deep.colliders; }
        player.teleport({ pos: leave.pos, yaw }); player.enabled = true; go(leave.then);
      },
      cave(dt) {
        live(dt, 0.2 + 0.12 * Math.sin(clock * 0.4)); dream(0);
        const { x, z } = player.position, d = Math.hypot(x - ROCK_AT[0], z - ROCK_AT[1]), goal = smooth(FAR, NEAR, d);
        morph = Math.max(morph, Math.min(goal, morph + dt * 0.17)); // only ever further, and never faster than you can doubt
        set('morph', morph); watch(); set('raise', lerp(-0.15, 0.1, morph));
        const strange = smooth(0.55, 1, morph); fades(strange * (0.24 + 0.2 * Math.sin(clock * 0.5)), strange * (0.45 + 0.4 * Math.sin(clock * 0.37 + 1)), 0);
        cave.shaft.intensity = LIT + 1.3 * morph; if (morph > 0.5) { below.purr.on(true); below.purr.at([ROCK_AT[0], 1, ROCK_AT[1]]); }
        if (!cave.targets.length) cave.targets = [target(cave.cart, deeper, 2.4)]; // nobody has to talk to it
        if (morph > 0.985 && cave.targets.length < 2) cave.targets.push(target(cat, speak, 3.6));
      },
      deep(dt) { // and here you may stay as long as you like
        live(dt, 0.2); g.ps1.setFine(1); const { x, z } = player.position;
        if (Math.hypot(x - DEEP[0] - LIGHT_AT[0], z - DEEP[2] - LIGHT_AT[1]) < 1.15 && !busy) { busy = true; g.ui.fade(1, 2.6, '#fffaf0').then(() => { if (!over) go('wake'); }); }
      },
      gone(dt) { // the eyes stay a while
        live(dt, 0.2); const k = t / 3.2; fades(0.44 + k, 0.5 + k * 1.5, smooth(0.35, 1, k) * 1.01); cave.shaft.intensity = (LIT + 1.3) * (1 - smooth(0, 3.5, t));
        set('eyes', 1 - smooth(6, 6.5, t)); if (t > 4.5) below.purr.on(false);
        if (t > 7.2 && !busy) { busy = true; g.ui.fade(1, 1.6, '#000').then(() => { if (!over) go('wake'); }); }
      },
      wake() { // the kitchen, as it always was
        sleepwalk(); const { pos, yaw, pitch } = SEAT_AT_SINK; shift('old', pos, yaw, pitch); player._vx = player._vz = 0; g.ps1.clearGhost();
        wakeWithGlass(g); g.ui.fade(0, 2.2); return true;
      },
    };
    const live = (dt, wind) => { if (stage !== 'ride') below.air.loud(0.35 + wind * 0.5, camera.position); cave.live(dt, clock, camera.position, wind, (x, y, z) => g.audio.play('drip', { position: [x, y, z] })); };
    /** Everything as it was before. */
    const sleepwalk = () => {
      dream(0); sway.set(0, WAVES, 0, 0); real.targets = targets; player.enabled = true; cave.ground = 0; cave.colliders = shore; camera.far = far; camera.updateProjectionMatrix(); globals.uToon.value.set(-1e6, TOON.over); g.ps1.setFine(0); house.space.targets = []; cave.targets = [];
      for (const s of [below.air, below.wheels, below.purr, ...below.falls]) s.on(false); for (const m of below.rush) m.material.opacity = 0;
      set('morph', 0); set('eyes', 1); set('look', 0); fades(0, 0, 0); cave.shaft.intensity = LIT;
    };

    return {
      update(dt) { t += dt; clock += dt; return stages[stage](dt) === true; },
      stop() { over = true; sleepwalk(); },
    };
  },
};
