// Growths that branch, and whose branches branch, out of the edges of things. Each figure is flat ribbons, in the order they
// grow in, so that growing is only drawing more of them.
import * as THREE from 'three';
import { ps1Material } from './material.js';
import { rng } from './paint.js';

const DEPTH = 6, SHRINK = 0.7;

/** Places on the corners of an object's own shape to grow from: [{ at, out }], in world space. Its matrices must be up to date. */
export function edgesOf(object, count, r) {
  const meshes = [], list = [], at = new THREE.Vector3(), out = new THREE.Vector3(), nm = new THREE.Matrix3();
  object.traverse((m) => { if (m.isMesh && m.geometry.attributes.normal) meshes.push(m); });
  for (let i = 0; i < count * 3 && list.length < count && meshes.length; i++) {
    const m = meshes[Math.floor(r() * meshes.length)], { position: p, normal: n } = m.geometry.attributes, k = Math.floor(r() * p.count);
    at.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld); out.fromBufferAttribute(n, k).applyMatrix3(nm.getNormalMatrix(m.matrixWorld));
    if (out.y < -0.5 || at.y < 0.05) continue; // not out of the underside, into the floor
    list.push({ at: at.clone(), out: out.clone().normalize() });
  }
  return list;
}

const hue = (h, l) => new THREE.Color().setHSL(((h % 1) + 1) % 1, 0.85, l);

/** roots: see edgesOf, with an optional size in metres. userData.grow(k): how far they have come, 0..1. userData.tint(t): their colours go round. */
export function growths(rig, roots, { size = 0.16, seed = 'growth' } = {}) {
  const r = rng(seed), ribbons = [], X = new THREE.Vector3(), d = new THREE.Vector3(), up = new THREE.Vector3();
  roots.forEach(({ at, out, size: own }, n) => {
    const delay = (n / roots.length) * 5 + r() * 2, h0 = r(), big = (own ?? size) * (0.7 + r() * 0.7), turn = 0.45 + r() * 0.5;
    up.set(0, 1, 0).addScaledVector(out, 0.6 + r()).normalize(); X.crossVectors(out, up); if (X.lengthSq() < 0.01) X.set(r() - 0.5, 0, r() - 0.5); X.normalize(); // it stands in the plane of these two
    const ax = X.clone(), ay = up.clone();
    const branch = (p, a, len, depth) => {
      if (!depth) return;
      d.copy(ay).multiplyScalar(Math.cos(a)).addScaledVector(ax, Math.sin(a));
      const end = p.clone().addScaledVector(d, len).addScaledVector(out, len * 0.12), w = len * 0.055 + 0.0016, side = ax.clone().multiplyScalar(Math.cos(a)).addScaledVector(ay, -Math.sin(a)), age = DEPTH - depth;
      ribbons.push({ born: delay + age + r() * 0.5, p, end, side, w, color: hue(h0 + age * 0.09, 0.42 + age * 0.05) });
      branch(end, a + turn, len * SHRINK, depth - 1); branch(end, a - turn * 0.8, len * SHRINK * 0.94, depth - 1);
    };
    branch(at.clone(), (r() - 0.5) * 0.6, big * 0.5, DEPTH);
  });
  ribbons.sort((a, b) => a.born - b.born);
  const pos = [], nor = [], uv = [], col = [], idx = [];
  ribbons.forEach(({ p, end, side, w, color }, i) => {
    for (const [q, s, k] of [[p, -1, 1], [p, 1, 1], [end, 1, 0.7], [end, -1, 0.7]]) { pos.push(q.x + side.x * w * s * k, q.y + side.y * w * s * k, q.z + side.z * w * s * k); nor.push(0, 1, 0); uv.push(0, 0); col.push(color.r, color.g, color.b); }
    idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  for (const [name, a, n] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, n));
  g.setIndex(idx);
  const mesh = new THREE.Mesh(g, ps1Material({ rig, vertexColors: true, emissive: 1, doubleSide: true, fog: 0.6 })), c = mesh.material.uniforms.uColor.value;
  mesh.frustumCulled = false; mesh.name = 'growths';
  mesh.userData.grow = (k) => { const n = Math.floor(Math.min(1, Math.max(0, k)) * ribbons.length); g.setDrawRange(0, n * 6); mesh.visible = n > 0; };
  mesh.userData.tint = (t) => { c.setRGB(0.75 + 0.35 * Math.sin(t * 0.31), 0.75 + 0.35 * Math.sin(t * 0.37 + 2.1), 0.8 + 0.35 * Math.sin(t * 0.29 + 4.2)); };
  mesh.userData.grow(0);
  return mesh;
}
