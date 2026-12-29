// Between two spaces: a single door in the dark, opening as you drift through it. The old loading door.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { MeshBuilder } from '../ps1/kit.js';
import { standingFrame, swingingDoor } from './parts.js';

const DARK = 2.3, DONE = 2.6; // seconds
const START_Z = 3.15, TRAVEL = 3.5; // far enough back to see the whole door, and out the other side
const BLACK = 0x000000;
const STYLES = { white: { frame: 0xf0e8dc }, old: { frame: 0xf0e8dc }, pine: { frame: 0xd8b888 }, cellar: { frame: 0x8c7448 }, glass: { frame: 0xf0e8dc } };

const smooth = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

export class DoorTransition {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BLACK);
    this.camera = new THREE.PerspectiveCamera(50, 16 / 9, 0.04, 20);
    this.active = false;
    this.rig = new LightRig({ ambient: 0, fogColor: BLACK, fogNear: 5, fogFar: 10 });
    this._key = this.rig.addLight({ id: 'key', position: [0.7, 2.3, 2.4], color: 0xffdcb4, radius: 6.5 });
    this._t = 0; this._dark = false; this._sets = new Map();
    for (const style in STYLES) this._set(style); // now, not in the middle of the first door
    // Draw at the right shape whatever the screen is, without anyone having to remember to say so.
    this.scene.onBeforeRender = (renderer, scene, camera, target) => {
      const w = target?.width ?? renderer.domElement.width, h = target?.height ?? renderer.domElement.height;
      if (Math.abs(camera.aspect - w / h) > 1e-4) { camera.aspect = w / h; camera.updateProjectionMatrix(); }
    };
  }

  _set(style, { hinge = 'left', pull = false } = {}) {
    if (!STYLES[style]) throw new Error(`Unknown door style: ${style}`);
    const key = `${style}/${hinge}/${pull}`;
    if (!this._sets.has(key)) {
      const root = new THREE.Group(), b = new MeshBuilder(this.rig), leaves = swingingDoor(this.rig, style, { hinge, pull });
      standingFrame(b, { color: STYLES[style].frame });
      for (const leaf of leaves) leaf.position.z = -0.06;
      root.add(b.build(), ...leaves);
      root.visible = false; this.scene.add(root);
      this._sets.set(key, { root, leaves });
    }
    return this._sets.get(key);
  }

  /** style: a key of STYLES. `how`: a door's `hinge` and `pull`, as in the layout */
  start(style, how) {
    const set = this._set(style, how);
    for (const s of this._sets.values()) s.root.visible = s === set;
    this._current = set; this._t = 0; this._dark = false; this.active = true;
    this._pose();
  }

  /** Go straight to the dark. The next update reports it. */
  skip() { if (this.active) this._t = Math.max(this._t, this._dark ? DONE : DARK); }

  /** @returns {'running'|'dark'|'done'} 'dark' exactly once, when the old space can be swapped for the new one */
  update(dt) {
    if (!this.active) return 'done';
    this._t += Math.max(0, dt || 0);
    if (!this._dark && this._t >= DARK) {
      this._t = DARK; this._dark = true; this._pose();
      this._current.root.visible = false;
      return 'dark';
    }
    if (this._t >= DONE) { this.active = false; return 'done'; }
    if (!this._dark) this._pose();
    return 'running';
  }

  _pose() {
    const t = this._t, k = t / DARK, { leaves } = this._current, c = this.camera;
    // A slow approach that gathers a little as the way opens.
    c.position.set(0.1 * (1 - k) + 0.08 * smooth(0.5, 1.6, t), 1.16 + 0.24 * k + 0.012 * Math.sin(t * 2.4), START_Z - TRAVEL * (0.3 * k + 0.7 * k * k));
    c.rotation.set(0.01 - 0.03 * k, 0.05 * (1 - k), 0.006 * Math.sin(t * 1.3), 'YXZ');
    const swing = smooth(0.62, 1.97, t), up = smooth(0, 0.35, t), press = smooth(0.32, 0.6, t) - smooth(0.9, 1.25, t), u = this.rig.uniforms;
    for (const leaf of leaves) {
      leaf.rotation.y = leaf.userData.swing * swing * 1.75; // away from us, unless it is pulled
      for (const lever of leaf.userData.levers) lever.rotation.z = lever.userData.down * press; // down, and up again once the door is on its way
    }
    this._key.intensity = 1.5 * up;
    u.uAmbient.value.setHex(0x383440).multiplyScalar(up);
    // At the end the dark closes over everything.
    const close = smooth(1.75, DARK - 0.02, t);
    u.uFogRange.value.set(5 * (1 - close) - 0.1, 10 * (1 - close) + 0.01);
    this.rig.update();
  }
}
