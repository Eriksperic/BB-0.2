// Looking closer at something: the eyes glide up to it, everything on it that can be used is chosen from directly, and back again.
// The world goes on meanwhile, so that what you do is seen to happen. The thing itself says how it wants to be seen, in its
// `userData.closer`: { eye: [x, y], tall, wide, face, spots: [{ at: [x, y], front }] }, in metres from its origin, its front along +Z.
//   tall, wide: how much of it has to fit; face: how far out its surface is; front: how far out a spot is while nothing has moved.
import * as THREE from 'three';
import { CloserScreen } from './ui/screens.js';

const GLIDE = 0.7; // seconds
const smooth = (t) => t * t * (3 - 2 * t), clamp01 = (t) => Math.min(1, Math.max(0, t));
const INK = [20, 15, 10], GREY = [128, 130, 144]; // what is written, in the light and in the dark

/**
 * id: the prop. labels: one for each spot, { text, worn, struck }. isOut(i): it has been moved. verb(i), act(i): what can be done.
 * near(on): called when what is written should be the words (true) or only look like writing (false).
 */
export async function lookCloser(g, id, { labels, isOut, verb, act, near }) {
  const prop = g.prop(id), { eye, tall, wide, face, spots } = prop.userData.closer, { camera } = g, turn = prop.rotation.y;
  const from = camera.position.clone(), look = { x: camera.rotation.x, y: camera.rotation.y }, to = new THREE.Vector3(), v = new THREE.Vector3();
  const yaw = look.y + Math.atan2(Math.sin(turn - look.y), Math.cos(turn - look.y)); // the short way round
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const place = () => prop.localToWorld(to.set(eye[0], eye[1], face + Math.max(tall, wide / camera.aspect) / 2 / half));
  const pose = (t) => { const k = smooth(t); camera.position.lerpVectors(from, place(), k); camera.rotation.set(look.x * (1 - k), look.y + (yaw - look.y) * k, 0); };
  const glide = (a, b) => (g.ui.calm ? pose(b) : g.tween(GLIDE, (t) => pose(a + (b - a) * t)));
  /** Where a point on the thing is on the screen, in CSS pixels. */
  const onScreen = (x, y, z) => { prop.localToWorld(v.set(x, y, z)).project(camera); return [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight]; };

  g.mode = 'closer';
  await glide(0, 1);
  near(true);
  await g.ui.open(new CloserScreen(g.ui, {
    labels, isOut, verb, act, across: spots.filter((s) => s.at[1] === spots[0].at[1]).length,
    /** Every spot: the middle of its label's top edge, and the middle of the ring round it. metre: pixels for one on the surface. */
    where: () => {
      pose(1); camera.updateMatrixWorld(true);
      const metre = innerHeight / (2 * half * (camera.position.distanceTo(prop.localToWorld(v.set(eye[0], eye[1], face)))));
      return { metre, spots: spots.map(({ at: [x, y], front }, i) => ({ ring: onScreen(x, y, isOut(i) ? face : front), hole: onScreen(x, y, face) })) };
    },
    /** The colour of the writing now: it sinks with the light, and never quite goes. */
    ink: () => { const level = g.space.rigs[g.space.roomAt(camera.position.x, camera.position.z)?.id]?.uniforms.uLevel.value ?? 1, k = clamp01((level - 0.15) / 0.45); return `rgb(${INK.map((c, i) => Math.round(GREY[i] + (c - GREY[i]) * k)).join(' ')})`; },
  }));
  near(false);
  await glide(1, 0);
  g.mode = 'play';
}
