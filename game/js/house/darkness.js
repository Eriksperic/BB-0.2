// How dark each room is. The lamps light what is near them (material.js); under that lies an even base light, which is what
// makes a room readable from corner to corner. Here it follows the lamps of the room, together with the haze and what is seen through the windows.
//
// Light falls through an open doorway into a darker room next to it: a lamp in the opening, and a little everywhere (owner).
// It is only what the other room lacks, so between two lit rooms there is none.
//
// Eyes get used to the dark: slowly in it, quickly out of it. Until they are, a dark room is nearly black, so it is darker seen
// from a lit room than when you have stood in it for a while.
import * as THREE from 'three';

const UNUSED = 0.045, USED = 0.2; // what is left of the base light with every lamp out, before and after your eyes are used to it
const GARDEN = 0.27; // what is left of the garden once they are, or it would seem to glow
const NIGHT = [0.8, 0.95, 1.35]; // the colour of the dark, times the grey of the room
const HAZE = [0.016, 0.02, 0.034];
const SPILL = 1.1, REACH = 4.6, LEAK = 0.075; // through a whole doorway: strength, metres, and the share of the base light
const DOORWAY = 0.86 * 2.05; // square metres
const INTO_DARK = 3, INTO_LIGHT = 0.4; // seconds

const grey = (c) => (c.r + c.g + c.b) / 3;

export class Darkness {
  /** spaces: { id: buildSpace(id) } */
  constructor(spaces) {
    this.used = 0; // how used to the dark your eyes are, 0..1
    this.spaces = {};
    for (const [id, s] of Object.entries(spaces)) {
      const { layout } = s, rooms = {}, inside = (p, [a, b, c, d]) => p[0] >= a - 0.05 && p[0] <= b + 0.05 && p[2] >= c - 0.05 && p[2] <= d + 0.05;
      for (const r of layout.rooms) {
        const day = new THREE.Color(layout.rig.ambient), haze = new THREE.Color(layout.rig.fogColor), k = grey(day), u = s.rigs[r.id].uniforms;
        rooms[r.id] = { lamps: [], glow: new THREE.Color(0, 0, 0), leak: 0, full: 0, share: 1, day, haze, night: new THREE.Color(k * NIGHT[0], k * NIGHT[1], k * NIGHT[2]), u, near: null };
      }
      for (const p of layout.props) {
        if (!p.light) continue;
        const l = layout.lights.find((x) => x.id === p.light), room = rooms[layout.rooms.find((r) => inside(p.pos, r.bounds))?.id];
        if (!room) continue;
        const weight = l.intensity * l.radius * l.radius; // how much of the room it reaches
        room.lamps.push({ id: p.id, weight }); if (p.opts?.on) { room.full += weight; room.glow.add(new THREE.Color(l.color).multiplyScalar(weight)); }
      }
      for (const r of layout.rooms) if (!rooms[r.id].full) rooms[r.id].near = layout.arches.filter((a) => a.between.includes(r.id)).map((a) => rooms[a.between.find((x) => x !== r.id)]).filter((x) => x.full); // no lamp of its own: as light as the lightest next to it
      for (const r of Object.values(rooms)) if (r.full) r.glow.multiplyScalar(1 / r.full);
      const spills = layout.arches.flatMap((a) => [[0, 1], [1, 0]].map(([i, j]) => {
        const from = rooms[a.between[i]], into = rooms[a.between[j]], b = layout.rooms.find((r) => r.id === a.between[j]).bounds, back = (i ? a.to + 0.25 : a.from - 0.25); // a step inside the lit room, so that the frame is lit too
        const [x, z] = a.axis === 'z' ? [a.center, back] : [back, a.center], sill = a.sill ?? 0, size = Math.min(1, (a.width * (a.height - sill)) / DOORWAY), id = `through_${a.between[i]}_${a.between[j]}_${a.center}`;
        const bounds = a.axis === 'z' ? [b[0], b[1], Math.min(b[2], a.from), Math.max(b[3], a.to)] : [Math.min(b[0], a.from), Math.max(b[1], a.to), b[2], b[3]];
        const glow = from.full ? from.glow : from.near[0]?.glow ?? from.day;
        const light = s.rig.light(id) ?? s.rig.addLight({ id, position: [x, s.floorY(x, z) + (sill + a.height) * 0.6, z], color: glow.getHex(), intensity: 0, radius: REACH, bounds });
        return { light, from, into, size };
      }));
      const loose = layout.lights.filter((l) => l.from || l.outdoors).map((l) => ({ light: s.rig.light(l.id), base: l.intensity, room: rooms[l.from] ?? null }));
      this.spaces[id] = { rooms, list: Object.values(rooms), frames: s.frames.map(({ between: [a, b], rig }) => ({ a: rooms[a], b: rooms[b], u: rig.uniforms })), loose, spills, outdoors: s.outdoors };
    }
  }

  /** As if you had come in from the light. */
  reset() { this.used = 0; }

  /** Once a frame. room: where you stand, or null; levelOf(id): how lit a lamp is, 0..1. */
  update(dt, space, room, levelOf) {
    const s = this.spaces[space]; if (!s) return; // not a place in the house
    for (const r of s.list) {
      if (!r.full) continue;
      let sum = 0; for (const l of r.lamps) sum += l.weight * levelOf(l.id);
      r.share = Math.min(1, sum / r.full); if (r.share > 0.9999) r.share = 1;
    }
    for (const r of s.list) if (r.near) { r.share = 0; for (const n of r.near) r.share = Math.max(r.share, n.share); }
    for (const r of s.list) r.leak = 0;
    for (const p of s.spills) { const k = p.from.share * (1 - p.into.share) * p.size; p.light.intensity = SPILL * k; p.into.leak = Math.max(p.into.leak, LEAK * k); }
    if (room && s.rooms[room]) {
      const goal = 1 - s.rooms[room].share;
      this.used += (goal - this.used) * (1 - Math.exp(-dt / (goal > this.used ? INTO_DARK : INTO_LIGHT))); if (Math.abs(goal - this.used) < 0.001) this.used = goal;
    }
    const left = UNUSED + (USED - UNUSED) * this.used, out = 1 - (1 - GARDEN) * this.used;
    for (const r of s.list) {
      const { share: k, leak, day, night, haze, u } = r, level = left + (1 - left) * k + leak, d = (level - leak) * k + leak, n = (level - leak) * (1 - k);
      u.uLevel.value = level * Math.sqrt(level); // a mirror has only a dark room to show
      u.uAmbient.value.setRGB(day.r * d + night.r * n, day.g * d + night.g * n, day.b * d + night.b * n);
      u.uFogColor.value.setRGB(haze.r * k + HAZE[0] * (1 - k), haze.g * k + HAZE[1] * (1 - k), haze.b * k + HAZE[2] * (1 - k));
    }
    for (const f of s.frames) {
      const { u } = f.a.share >= f.b.share ? f.a : f.b;
      f.u.uLevel.value = u.uLevel.value; f.u.uAmbient.value.copy(u.uAmbient.value); f.u.uFogColor.value.copy(u.uFogColor.value);
    }
    for (const l of s.loose) l.light.intensity = l.base * (l.room ? l.room.share : out);
    for (const o of s.outdoors) o.uniform.value.copy(o.base).multiplyScalar(out);
  }
}
