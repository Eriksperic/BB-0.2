// Once the whistle has been blown, and you come right up to the dining room window: a wolf, furious, on the other side of it.
// It cannot get in. It is there for four seconds, and never again.
//
// All positions are in the space `old_living`. The window is in the wall z = -3.6, from x 0.98 to 2.22, with a post in the
// middle that would hide a wolf; so it stands behind the half you are looking through, and moves over if you do.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { Shaper, TAU } from '../props/shapes.js';
import { buildProp } from '../props/index.js';

const WALL = -3.6, POST = 1.6, HALF = 0.34, GLASS = -3.7; // HALF: from the post to the middle of either half
const FEET = [-0.11, -4.1]; // height and z of the porch floor under it
const FACING = (50 * Math.PI) / 180;

/** As close as the furniture lets you come, and looking out. */
export function atWindow({ x, z, yaw, pitch }) {
  const off = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw))); // yaw counts every turn you have ever made
  return x > 0.88 && x < 2.32 && z < -3 && off < FACING && Math.abs(pitch) < 0.7;
}

/** -1 or 1: the half of the window the middle of the picture is in. Close to the post it stays with `current`. */
export function paneSeen({ x, z, yaw }, current = 0) {
  const ahead = Math.cos(yaw) > 0.2 ? Math.tan(yaw) * (z - WALL) : 0, off = x - ahead - POST; // turned away: whichever half you stand at
  if (current && Math.abs(off) < 0.08) return current;
  return off < 0 ? -1 : 1;
}

/** Seconds after it appears, and what it does. */
export const SCHEDULE = [
  [0, 'bark'], [0.06, 'thud'], [0.25, 'growl'], [0.55, 'bark'], [0.7, 'thud'], [1, 'bark'], [1.25, 'thud'], [1.4, 'growl'],
  [1.75, 'bark'], [1.9, 'thud'], [2.35, 'bark'], [2.5, 'thud'], [2.7, 'growl'], [3, 'bark'], [3.1, 'thud'],
];
export const DROP = 3.6, OVER = 4;

/** Two faint panes, that shake when they are struck, and mist over where something breathes on them. Moves by game time `t`. */
function windowGlass(rig) {
  const g = new THREE.Group(), breath = [0, 0], fogs = []; let last = 0, struck = -9;
  g.name = 'window_glass';
  for (const side of [-1, 1]) {
    const s = new Shaper(rig); s.quad({ size: [0.56, 1.0], at: [side * HALF, 0, 0], color: 0xc8d8f0, emissive: 1, opacity: 0.045, fog: 0 }); g.add(...s.build().children);
    const f = new Shaper(rig); // light added to the picture: pale in the middle, nothing at the edge
    f.surf(10, 2, (u, v) => [side * HALF + Math.sin(u * TAU) * 0.2 * (1 - v), 0.03 + Math.cos(u * TAU) * 0.17 * (1 - v), 0.004], { color: 0x7c8890, emissive: 1, opacity: 1, transparent: true, fog: 0, doubleSide: true, w: 1, h: 1, shade: (p, u, v) => v * v });
    const mesh = f.build().children[0]; mesh.material.blending = THREE.AdditiveBlending; mesh.renderOrder = 1; mesh.visible = false; fogs.push(mesh); g.add(mesh);
  }
  /** Which half is being breathed on now (-1, 1, or 0 for neither). */
  g.userData.breathing = 0; g.userData.breath = breath;
  g.userData.strike = (t) => { struck = t; };
  g.userData.update = (dt, t) => {
    const by = Math.min(0.1, Math.max(0, t - last)), since = t - struck; last = t;
    for (let i = 0; i < 2; i++) {
      breath[i] = Math.min(1, Math.max(0, breath[i] + (g.userData.breathing === i * 2 - 1 ? by / 1.5 : -by / 3)));
      fogs[i].visible = breath[i] > 0; fogs[i].material.uniforms.uOpacity.value = breath[i];
    }
    g.position.z = GLASS + (since >= 0 && since < 0.15 ? 0.004 * Math.sin(since * 190) * (1 - since / 0.15) : 0);
  };
  return g;
}

export const wolfAtWindow = {
  id: 'wolf_at_window',

  build(g) {
    // Lamps of its own: those in the dining room stop at the wall.
    const rig = new LightRig({ ambient: 0x4c5468, fogColor: 0, fogNear: 90, fogFar: 99 }), lamp = rig.addLight({ id: 'indoors', position: [1.7, 1.6, -3], color: 0xffd8a0, radius: 3 });
    const wolf = buildProp('wolf', rig, { up: false }), glass = windowGlass(rig), { roomGroups, animated } = g.spaces.old_living;
    wolf.position.set(POST, FEET[0], FEET[1]); glass.position.set(POST, 1.46, GLASS);
    roomGroups.old_dining.add(wolf, glass); animated.push(glass);
    return { wolf: wolf.userData, place: wolf.position, glass: glass.userData, rig, lamp };
  },

  when: (g) => g.spaceId === 'old_living' && g.state.knows('whistle_blown') && atWindow(whereabouts(g)),

  start(g, { wolf, place, glass, rig, lamp }) {
    const home = paneSeen(whereabouts(g)); let half = home, t = 0, next = 0;
    const from = (y) => [place.x + wolf.at(), y, GLASS];
    const act = {
      bark: () => { wolf.set('bark', 1); g.audio.play('wolf_bark', { position: from(1.5) }); },
      growl: () => g.audio.play('wolf_growl', { position: from(1.5) }),
      thud: () => { wolf.set('pound', next % 4 === 1 ? -1 : 1); glass.strike(g.time); g.audio.play('glass_thud', { position: from(1.25) }); if (t < 0.5) g.input.rumble(1, 250); else g.input.rumble(0.6, 120); },
    };
    const light = () => {
      const k = g.isLit('old_dining_lamp') ? 1 : g.isLit('old_floor_lamp') ? 0.45 : 0;
      lamp.intensity = k; rig.uniforms.uAmbient.value.setHex(k ? 0x6c6458 : 0x404a60); rig.update();
    };
    wolf.reset(); place.x = POST + home * HALF; wolf.set('up', true); light();
    return {
      update(dt) {
        if (t < DROP && g.space.roomAt(g.player.position.x, g.player.position.z)?.id !== 'old_dining') t = DROP;
        for (; next < SCHEDULE.length && t < DROP && SCHEDULE[next][0] <= t; next++) act[SCHEDULE[next][1]]();
        t += dt;
        half = paneSeen(whereabouts(g), half);
        wolf.set('side', (half - home) * HALF); if (t >= DROP) wolf.set('up', false);
        glass.breathing = t < DROP ? (place.x + wolf.at() < POST ? -1 : 1) : 0;
        light(); wolf.update(dt);
        return t >= OVER;
      },
      stop() { wolf.reset(); glass.breathing = 0; },
    };
  },
};

const here = { x: 0, z: 0, yaw: 0, pitch: 0 }; // one for all, since it is asked every frame
function whereabouts({ player }) { here.x = player.position.x; here.z = player.position.z; here.yaw = player.yaw; here.pitch = player.pitch; return here; }
