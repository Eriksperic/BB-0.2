// Turns one space of the floor plan into something you can stand in: meshes, lights, colliders, doors.
import * as THREE from 'three';
import { LightRig } from '../ps1/material.js';
import { MeshBuilder } from '../ps1/kit.js';
import { LAYOUT, doorSpawn, propFootprint } from './layout.js';
import { buildShell, cuts, liner, moulding, runs, sideOf, wall, SKIRTING, TUCK } from './shell.js';
import { gardenView } from './outside.js';
import { archOpening, archway, doorFrame, doorLeaf, doorOpening, windowFrame, windowOpening, windowPane } from './parts.js';
import { buildCellar, cellarFloor, cellarWalls } from './cellar.js';
import { buildNook, nookWalls } from './nook.js';

const OUTER = 0.6; // thickness of an outside wall's collider
const TRIM = { old: 0xf0e6d0, old_living: 0xf2ece0, old_bath: 0xf0ece2, old_bedroom: 0xf0ebe0, old_small: 0xe8dfc8, old_cellar: 0x8c7c58, old_garage: 0x8c7c58, old_laundry: 0x8c7c58, old_boiler: 0x8c7c58, old_storage: 0x8c7c58, old_storage_b: 0x8c7c58, old_nook: 0x8c7c58 };
const LINER = 0x4a3c38, isOutdoors = (w) => ['garden', 'porch', 'road', 'steps'].includes(w.view);

/** An archway seen from one of its rooms: which wall it is in. */
function archSide(arch, room) {
  const [x0, x1, z0, z1] = room.bounds, near = (a, b) => Math.abs(a - b) < 0.01;
  if (arch.axis === 'z') return near(arch.from, z1) ? 'S' : near(arch.to, z0) ? 'N' : null;
  return near(arch.from, x1) ? 'E' : near(arch.to, x0) ? 'W' : null;
}

function wallColliders(layout) {
  if (layout.winder) return cellarWalls(layout);
  if (layout.nook) return nookWalls(layout);
  const out = [];
  for (const room of layout.rooms) {
    const [x0, x1, z0, z1] = room.bounds, lap = 0.1; // boxes overlap a little behind each corner
    for (const side of 'NSEW') {
      const arches = layout.arches.filter((a) => !a.sill && a.between.includes(room.id) && archSide(a, room) === side);
      const thick = arches.length ? arches[0].to - arches[0].from : OUTER, alongX = side === 'N' || side === 'S';
      const [u0, u1] = alongX ? [x0, x1] : [z0, z1], gaps = arches.map((a) => ({ u0: a.center - a.width / 2, u1: a.center + a.width / 2 }));
      for (const [a, b] of runs(u0 - lap, u1 + lap, gaps)) {
        const box = { N: [a, b, z0 - thick, z0], S: [a, b, z1, z1 + thick], W: [x0 - thick, x0, a, b], E: [x1, x1 + thick, a, b] }[side];
        out.push({ minX: box[0], maxX: box[1], minZ: box[2], maxZ: box[3], id: `wall_${room.id}_${side}` });
      }
    }
  }
  return out;
}

/** What a wall wears over its paper: panelling or tiles up to a height, and a strip of border running round. */
function clad(b, room, { xs, zs, shade }, openings) {
  const { dado, border, bounds: [x0, x1, z0, z1] } = room; if (!dado && !border) return;
  for (const side of 'NSEW') {
    const inward = side === 'N' || side === 'W' ? 1 : -1, at = { N: z0, S: z1, W: x0, E: x1 }[side], us = side === 'N' || side === 'S' ? xs : zs, on = openings.filter((o) => o.side === side);
    const strip = (depth, y0, y1, tex, uv = null) => {
      const ys = cuts(y0, y1, on.flatMap((o) => [o.y0, o.y1]).filter((y) => y > y0 && y < y1), 1.3).filter((y, i, a) => i === 0 || i === a.length - 1 || on.some((o) => Math.abs(o.y0 - y) < 1e-6 || Math.abs(o.y1 - y) < 1e-6));
      wall(b, { side, plane: at + inward * depth, us, ys, openings: on, tex, shade: shade.wall(side), fitY: uv });
    };
    if (dado) {
      strip(0.01, SKIRTING.height - TUCK, dado.height, dado.tex);
      for (const [a, c] of runs(us[0], us[us.length - 1], on.filter((o) => o.y0 < dado.height && o.y1 > dado.height))) moulding(b, side, at, a, c, dado.height - 0.01, dado.height + 0.025, 0.028, { faces: 'ZYy', color: dado.rail });
    }
    if (border) strip(border.over ? 0.018 : 0.006, border.y, border.y + border.height, border.tex, [border.y, border.height]);
  }
}

const cross = (ax, az, bx, bz) => ax * bz - az * bx;

/** Does any line from the point cross both openings? Each is [x, z, x, z]. */
function linesUp(x, z, a, b) {
  const lx = a[0] - x, lz = a[1] - z, rx = a[2] - x, rz = a[3] - z, px = b[0] - x, pz = b[1] - z, qx = b[2] - x, qz = b[3] - z;
  const s = Math.sign(cross(lx, lz, rx, rz)) || 1; // which way round the first opening is
  const beyondL = s * cross(lx, lz, px, pz) < 0 && s * cross(lx, lz, qx, qz) < 0, beyondR = s * cross(px, pz, rx, rz) < 0 && s * cross(qx, qz, rx, rz) < 0;
  return !beyondL && !beyondR;
}

/** Shows the rooms in sight of a point: the one it is in, those through its archways, and those through two archways in line. */
function sightlines(layout, groups) {
  const pad = 0.05, arches = layout.arches.map((a) => {
    const m = (a.from + a.to) / 2, l = a.center - a.width / 2 - pad, r = a.center + a.width / 2 + pad;
    return { rooms: a.between, across: a.axis === 'z' ? [l, m, r, m] : [m, l, m, r] };
  });
  const other = (arch, room) => (arch.rooms[0] === room ? arch.rooms[1] : arch.rooms[1] === room ? arch.rooms[0] : null);
  return (x, z, room) => {
    groups[room].visible = true;
    for (const a of arches) {
      const next = other(a, room); if (!next) continue;
      groups[next].visible = true;
      for (const b of arches) { const far = b === a ? null : other(b, next); if (far && linesUp(x, z, a.across, b.across)) groups[far].visible = true; }
    }
  };
}

/** @returns the space described in the plan's contract. Everything is at its place in the layout; add `group` to a scene. */
export function buildSpace(id, layout = LAYOUT[id]) {
  if (!layout) throw new Error(`Unknown space: ${id}`);
  const rig = new LightRig(layout.rig), color = TRIM[id] ?? TRIM.old, rigs = {}, frames = [], outdoors = [];
  for (const l of layout.lights) rig.addLight(l);
  for (const r of layout.rooms) rigs[r.id] = rig.room(); // the lights are the same, how dark it is is not
  const within = ([x0, x1, z0, z1], p) => p[0] >= x0 - 0.01 && p[0] <= x1 + 0.01 && p[2] >= z0 - 0.01 && p[2] <= z1 + 0.01, rigAt = (p) => rigs[layout.rooms.find((r) => within(r.bounds, p))?.id] ?? rig;
  const seenOutside = (material) => outdoors.push({ uniform: material.uniforms.uColor, base: material.uniforms.uColor.value.clone() });
  const group = new THREE.Group(); group.name = id;
  const floorY = layout.winder ? cellarFloor(layout.winder) : () => 0;
  const colliders = wallColliders(layout);
  for (const p of layout.props) { const f = propFootprint(p); if (f) colliders.push({ minX: f[0], maxX: f[1], minZ: f[2], maxZ: f[3], id: p.id }); }

  // Doors: the frames join their room's trim, the leaves are separate so they can be aimed at.
  const doors = layout.doors.map((def) => {
    const object = doorLeaf(rigAt(def.pos), def.style, { width: def.width, hinge: def.hinge });
    object.name = `door_${def.id}`; object.userData.door = def.id;
    object.position.set(...def.pos); object.rotation.y = def.yaw;
    return { id: def.id, def, object, position: new THREE.Vector3(...def.pos), spawn: doorSpawn(id, def.id, layout) };
  });

  for (const room of layout.rooms) {
    const b = new MeshBuilder(rigs[room.id]), openings = [], inside = (p) => within(room.bounds, p);
    const roomGroup = new THREE.Group(); roomGroup.name = room.id;
    for (const d of doors) {
      const { def } = d; if (!inside(def.pos)) continue;
      roomGroup.add(d.object);
      const side = sideOf(def.yaw);
      openings.push(doorOpening(side, side === 'N' || side === 'S' ? def.pos[0] : def.pos[2], def.pos[1], def.width));
      doorFrame(b, MeshBuilder.matrix(def.pos, [0, def.yaw, 0]), { color, y: def.pos[1], width: def.width });
    }
    if (layout.winder || layout.nook) {
      if (layout.winder) buildCellar(b, room, layout, openings); else buildNook(b, room, layout, openings);
      for (const mesh of [...b.build().children]) roomGroup.add(mesh);
      group.add(roomGroup); continue;
    }
    for (const arch of layout.arches) {
      if (!arch.between.includes(room.id)) continue;
      openings.push(archOpening(arch, archSide(arch, room)));
      if (arch.between[0] !== room.id) continue;
      const between = rig.room(), f = new MeshBuilder(between); // seen from both rooms, so it is as light as the lighter of them
      archway(f, arch, { color }); for (const mesh of [...f.build().children]) roomGroup.add(mesh);
      frames.push({ between: arch.between, rig: between });
    }
    for (const w of layout.windows) {
      if (w.room !== room.id) continue;
      const matrix = MeshBuilder.matrix(w.pos, [0, w.yaw, 0]), pane = isOutdoors(w) ? null : windowPane(rigs[room.id], w);
      openings.push(windowOpening(w, sideOf(w.yaw)));
      windowFrame(b, matrix, w, { color });
      if (pane) { roomGroup.add(pane); seenOutside(pane.material); }
    }
    const closets = (layout.closets ?? []).filter((c) => inside(c.pos)); // built by their own props; all the wall has to do is leave room
    for (const c of closets) { const side = sideOf(c.yaw), u = side === 'N' || side === 'S' ? c.pos[0] : c.pos[2]; openings.push({ side, u0: u - c.width / 2, u1: u + c.width / 2, y0: c.from, y1: c.to }); }
    const cut = buildShell(b, room, openings, { trim: color });
    const views = layout.windows.filter((w) => w.room === room.id && isOutdoors(w)).map((w) => sideOf(w.yaw)); // nothing may stand in front of the garden
    liner(b, room, [...layout.arches.filter((a) => a.between.includes(room.id)).map((a) => archSide(a, room)), ...views], LINER, 0.2 + Math.max(0, ...layout.windows.filter((w) => w.room === room.id).map((w) => w.recess ?? 0), ...closets.map((c) => c.depth)));
    clad(b, room, cut, openings);
    for (const mesh of [...b.build().children]) roomGroup.add(mesh);
    group.add(roomGroup);
  }

  // Nothing painted on those panes: it is really out there. Shown while a room with such a window is.
  const lookouts = [...new Set(layout.windows.filter(isOutdoors).map((w) => w.room))], garden = lookouts.length ? gardenView(lookouts.includes('old_kitchen') ? 'kitchen' : 'living') : null;
  if (garden) { group.add(garden); for (const material of new Set(garden.children.map((m) => m.material))) seenOutside(material); outdoors.push({ uniform: garden.userData.haze, base: garden.userData.haze.value.clone() }); }

  const rooms = layout.rooms, bounds = rooms.map((r) => r.bounds), roomGroups = Object.fromEntries(rooms.map((r, i) => [r.id, group.children[i]])), look = sightlines(layout, roomGroups);

  return {
    id, layout, rig, group, colliders, doors, floorY,

    /** Room id -> the rig for whatever stands in that room. */
    rigs,
    /** The frames of the archways: [{ between: two room ids, rig }]. */
    frames,
    /** The colours of all that is seen through the windows: [{ uniform, base }]. */
    outdoors,

    /** The room at a point. Inside an archway, the nearer of the two. Outside everything, null. */
    roomAt(x, z) {
      for (let i = 0; i < rooms.length; i++) { const b = bounds[i]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) return rooms[i]; }
      for (const a of layout.arches) {
        const along = a.axis === 'z' ? z : x, across = a.axis === 'z' ? x : z;
        if (along < a.from || along > a.to || Math.abs(across - a.center) > a.width / 2) continue;
        const nearer = along < (a.from + a.to) / 2 ? 'from' : 'to';
        for (const r of rooms) if (a.between.includes(r.id) && Math.abs((a.axis === 'z' ? (nearer === 'from' ? r.bounds[3] : r.bounds[2]) : nearer === 'from' ? r.bounds[1] : r.bounds[0]) - a[nearer]) < 0.01) return r;
      }
      return null;
    },

    /** One group per room. Props added to these are hidden along with their room by cull(). */
    roomGroups,

    /** Optional, once a frame: hides the rooms that cannot be seen from a point. */
    cull(x, z) {
      let here = null; // null outside, and in an archway, where everything stays in view
      for (let i = 0; i < rooms.length; i++) { const b = bounds[i]; if (x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]) here = rooms[i].id; }
      for (const id in roomGroups) roomGroups[id].visible = here === null;
      if (here !== null) look(x, z, here);
      if (garden) garden.visible = lookouts.some((id) => roomGroups[id].visible);
    },
  };
}
