// A glass of water from the kitchen tap: the glass goes under the tap, is filled and drunk, and is put back where it stood.
//
// It is moved as a whole, in metres in the space `old`. The player stands still and only looks, so nothing can be opened or
// left halfway (see `mode` in game.js), and the glass is always back where its target expects it.
import * as THREE from 'three';
import { GLASS } from '../props/kitchen.js';
import { LINES } from './fragments.js';

const drunk = (g) => { g.glasses = (g.glasses ?? 0) + 1; }; // lost when you leave the kitchen

const smooth = (t) => t * t * (3 - 2 * t), clamp01 = (t) => Math.min(1, Math.max(0, t));
const FULL = 0.85; // of its height
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Where the glass is, seen from the tap: in front of the spout, never through it; and how it is held to the mouth, seen from the eyes. */
const UNDER = [0, -0.1, 0.168], FRONT = [0, -0.05, 0.26], OVER = [0.13, 0.1, 0.24];
const MOUTH = [0, -0.05, -0.15], TIPPED = [0.25, 1.3]; // the rim, and how far it is tipped, from the first mouthful to the last
const LEAN = 0.38; // metres towards the sink, to see it fill
const GULPS = [0.25, 0.85, 1.45], DRINK = 2.1; // seconds

const tip = new THREE.Quaternion(), yawed = new THREE.Quaternion(), UP = V(0, 1, 0), RIGHT = V(1, 0, 0);
/** Hold the glass with its rim at the mouth, tipped by `angle`. Written to `p` and `q`. */
function held(camera, angle, p, q) {
  yawed.setFromAxisAngle(UP, camera.rotation.y); q.copy(yawed).multiply(tip.setFromAxisAngle(RIGHT, angle));
  return p.set(...MOUTH).applyEuler(camera.rotation).add(camera.position).sub(V(0, GLASS.height, 0).applyQuaternion(q));
}

/** In front of the sink, looking down at it. */
export const SEAT_AT_SINK = { pos: [2.2, 0, 3.2], yaw: Math.PI, pitch: -0.5 };

/** You find yourself there with the glass in your hand, empty, and put it back where it belongs. */
export async function wakeWithGlass(g) {
  const glass = g.prop('old_glass'), home = glass.position.clone(), turned = glass.quaternion.clone(), { camera } = g;
  g.mode = 'scene'; glass.userData.set('fill', 0); held(camera, 0.5, glass.position, glass.quaternion);
  const from = glass.position.clone(), leant = glass.quaternion.clone();
  await g.wait(2.6);
  const path = new THREE.CatmullRomCurve3([from, home.clone().add(V(0, 0.16, -0.12)), home]);
  await g.tween(1.5, (t) => { const k = smooth(t); path.getPoint(k, glass.position); glass.quaternion.slerpQuaternions(leant, turned, clamp01(k * 1.6)); });
  glass.position.copy(home); glass.quaternion.copy(turned); g.audio.play('glass_down', { position: [home.x, home.y, home.z] });
  g.mode = 'play';
}

export async function drinkWater(g) {
  const glass = g.prop('old_glass'), tap = g.prop('old_tap'), { camera } = g, { set } = glass.userData;
  const home = glass.position.clone(), turned = glass.quaternion.clone(), at = (p) => tap.localToWorld(V(...p));
  const under = at(UNDER), front = at(FRONT), over = at(OVER), lifted = home.clone().add(V(0, 0.1, -0.05));
  const stand = { x: camera.rotation.x, y: camera.rotation.y };

  const eyes = camera.position.clone(), see = under.clone().sub(eyes), close = see.clone().setLength(LEAN).add(eyes); see.copy(under).sub(close);
  /** Turn the eyes, and move them to `to`, over `seconds`, without waiting for it. Somebody who wants less movement keeps looking where they looked. */
  const gaze = (x, y, to, seconds) => {
    if (g.ui.calm) return;
    const a = { x: camera.rotation.x, y: camera.rotation.y }, from = camera.position.clone(), turn = Math.atan2(Math.sin(y - a.y), Math.cos(y - a.y));
    g.tween(seconds * again, (t) => { const k = smooth(t); camera.rotation.set(a.x + (x - a.x) * k, a.y + turn * k, 0); camera.position.lerpVectors(from, to, k); });
  };
  const move = (points, seconds) => { const path = new THREE.CatmullRomCurve3(points); return g.tween(seconds * again, (t) => path.getPoint(smooth(t), glass.position)); };
  const water = (level) => { set('fill', level); };
  const sound = (name, where = glass.position, pitch = 1) => g.audio.play(name, { position: [where.x, where.y, where.z], pitch });

  const again = g.glasses > 0 ? 0.62 : 1, quick = { tween: (s, f) => g.tween(s * again, f), wait: (s) => g.wait(s * again) }; // you know the way by now
  g.mode = 'scene'; g.ui.caption(null);

  // over the sink, and under the spout
  gaze(Math.atan2(see.y + 0.05, Math.hypot(see.x, see.z)), Math.atan2(-see.x, -see.z), close, 1.2);
  sound('glass_lift');
  await move([home, lifted, over, front, under], 1.3);

  // filled; a tap that was running already is left running
  const running = g.isOn('old_tap'), turn = (on) => { sound('faucet_squeak', tap.position); g.setOn('old_tap', on, { remember: false }); };
  const surface = (level) => tap.userData.set('catch', UNDER[1] + GLASS.floor + level * GLASS.height);
  surface(0);
  if (!running) { turn(true); await quick.wait(0.15); }
  sound('glass_fill', glass.position, again < 1 ? 1.35 : 1);
  await quick.tween(1.9, (t) => { water(t * FULL); surface(t * FULL); });
  if (!running) { turn(false); await quick.wait(0.45); }

  // up to the mouth, and empty in three mouthfuls
  const start = glass.position.clone(), rest = V(0, 0, 0), q = new THREE.Quaternion();
  gaze(-0.05, camera.rotation.y, eyes, 1.1);
  const path = new THREE.CatmullRomCurve3([start, front, front.clone().add(V(0, 0.14, 0)), rest]);
  let freed = false;
  await quick.tween(1.2, (t) => {
    const k = smooth(t); held(camera, TIPPED[0], rest, q); path.updateArcLengths();
    path.getPoint(k, glass.position); glass.quaternion.slerpQuaternions(turned, q, clamp01(k * 2 - 1));
    if (!freed && k > 0.15) { freed = true; tap.userData.set('catch', null); }
  });
  let swallowed = 0;
  await quick.tween(DRINK, (t) => {
    const s = t * DRINK; // of the first, whatever this one takes
    if (swallowed < GULPS.length && s >= GULPS[swallowed]) { swallowed++; g.audio.play('gulp', {}); }
    let gone = 0; for (const at of GULPS) gone += smooth(clamp01((s - at) / 0.45)) / GULPS.length;
    water(FULL * (1 - gone)); held(camera, TIPPED[0] + (TIPPED[1] - TIPPED[0]) * smooth(clamp01(t * 1.15)), glass.position, glass.quaternion);
  });

  // and back where it stood
  const away = glass.position.clone(), leant = glass.quaternion.clone(), back = new THREE.CatmullRomCurve3([away, over.clone().add(V(0, 0.1, 0)), lifted, home]);
  gaze(stand.x, stand.y, eyes, 1.2);
  await quick.tween(1.3, (t) => { const k = smooth(t); back.getPoint(k, glass.position); glass.quaternion.slerpQuaternions(leant, turned, clamp01(k * 1.8)); });
  glass.position.copy(home); glass.quaternion.copy(turned); water(0);
  sound('glass_down');
  g.mode = 'play'; drunk(g); // five of them do something: see five-glasses.js
  g.say(LINES.water);
}
