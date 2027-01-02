// The house as it is after five glasses of water: the real kitchen and hall, copied from the floor plan, with the kitchen twice
// as long and the hall without an end, until it turns to rock. The last piece of furniture along each wall goes with it, and
// ends up with doors as wide as the room is (owner). A copy, so that nothing in the real one can be left changed.
// Same coordinates as the space `old`, so that you can be moved from one to the other in the middle of a step.
import { DOOR, FACE, LAYOUT } from './layout.js';
import { LAST } from '../props/old.js';

export const WIDER = 3.15; // how much further away the kitchen's east wall ends up
export const HALL_END = 44, HEAD_END = 54.5; // along z: where the hall stops, and the head of the mine behind it
export const MID = -1.215; // along x: the middle of the hall
const EAST = 3; // what stands beyond this goes with the wall
const own = (id) => `dream_${id}`, real = LAYOUT.old;

const room = (id, more) => ({ ...real.rooms.find((r) => r.id === id), ...more });
const SIDE = [10.2, 14.6, 17.4, 21.8, 24.1, 28.9, 32.4, 36.2].map((z, i) => ({ id: `side_${i}`, pos: [i % 2 ? -2.28 : -0.15, 0, z], yaw: i % 2 ? FACE.E : FACE.W, style: i % 3 ? 'old' : 'white' }));
const BULBS = [12.3, 19.3, 26.3];

export const DREAM = {
  rig: { ...real.rig }, eyeHeight: real.eyeHeight, tone: 'stairwell', mood: { tint: 0xf4ecff, haze: 0.7, vignette: 0.45 },
  rooms: [
    room('old_kitchen', { bounds: [0, 3.15 + WIDER, 0, 4.18] }), room('old_hall', { bounds: [-2.28, -0.15, 2.46, HALL_END] }), room('old_cloakroom'),
    { id: 'dream_head', bounds: [-3.9, 1.5, HALL_END + 0.15, HEAD_END], height: 3.3, wall: 'cave_rock', floor: 'cave_rock', ceiling: 'cave_rock', step: 'tile' },
  ],
  arches: [...real.arches, { between: ['old_hall', 'dream_head'], axis: 'z', from: HALL_END, to: HALL_END + 0.15, center: MID, width: 1.5, height: 2.2 }],
  windows: real.windows.map((w) => ({ ...w, pos: [w.pos[0] + WIDER, w.pos[1], w.pos[2]] })),
  doors: [
    ...real.doors.filter((d) => d.id !== 'small').map(({ to, locked, ...d }) => (d.id === 'north' ? { ...d, pos: [1.04, 0, 0], width: DOOR.width * 2 } : d)), // it starts at half its width, which is the real one
    ...SIDE,
  ],
  spawns: {},
  lights: [
    ...real.lights.map((l) => { const [a, b, c, d] = l.bounds; return { ...l, from: undefined, bounds: [a, b === 3.15 ? b + WIDER : b, c, d === 6.95 ? HALL_END : d] }; }),
    { id: 'dream_far', position: [4.7, 2.1, 2], color: 0xffd8f0, intensity: 0.5, radius: 4.5, bounds: [0, 3.15 + WIDER, 0, 4.18] },
    ...BULBS.map((z, i) => ({ id: `dream_hall_${i}`, position: [-1.2, 2.1, z], color: [0xffd8a8, 0xe8c8d8, 0xc8b8f0][i], intensity: 0.75 - i * 0.14, radius: 4.8, bounds: [-2.28, -0.1, 2.46, HALL_END] })),
    { id: 'dream_torch_a', position: [-3.5, 1.95, 47.6], color: 0xff9c48, intensity: 1.9, radius: 8.5, bounds: [-3.9, 1.5, HALL_END - 7, HEAD_END] },
    { id: 'dream_torch_b', position: [1.1, 1.95, 51.4], color: 0xff9040, intensity: 1.7, radius: 7.5, bounds: [-3.9, 1.5, HALL_END, HEAD_END] },
  ],
  props: [
    ...real.props.filter((p) => p.pos[2] < 6.9).map(({ switches, ...p }) => ({ ...p, id: own(p.id), ...(p.id === 'old_range' ? { opts: { ...p.opts, hollowed: true } } : {}), pos: p.pos[0] > EAST ? [p.pos[0] + WIDER, p.pos[1], p.pos[2]] : p.pos })),
    ...BULBS.map((z, i) => ({ id: `dream_bulb_${i}`, prop: 'ceiling_light', pos: [-1.2, 2.5, z], yaw: 0, opts: { on: true }, light: `dream_hall_${i}` })),
    ...[9, 13, 16, 20, 23, 27, 30, 34, 38].map((z, i) => ({ id: `dream_frame_${i}`, prop: 'old_frame', pos: [i % 2 ? -0.152 : -2.278, 1.5 + 0.12 * (i % 3), z - 0.6], yaw: i % 2 ? FACE.W : FACE.E })),
    { id: 'dream_high_door', prop: 'dream_door', pos: [0, 0, 0], yaw: Math.PI, opts: { height: LAST.high[3] - LAST.high[2] } }, // hung by five-glasses.js
    { id: 'dream_low_door', prop: 'dream_door', pos: [0, 0, 0], yaw: Math.PI, opts: { height: LAST.low[3] - LAST.low[2], low: true } },
    { id: 'dream_rocks', prop: 'hall_rocks', pos: [MID, 0, 0], yaw: 0 },
    { id: 'dream_head_rocks', prop: 'head_rocks', pos: [MID, 0, HALL_END], yaw: 0 },
    { id: 'dream_torch_a', prop: 'mine_torch', pos: [-3.8, 1.5, 47.6], yaw: FACE.E },
    { id: 'dream_torch_b', prop: 'mine_torch', pos: [1.4, 1.5, 51.4], yaw: FACE.W },
    { id: 'dream_cart', prop: 'mine_cart', pos: [MID, 0, 50.4], yaw: 0, solid: [1.0, 1.5] },
  ],
};

/** Which of its props slide out with the east wall. */
export const slides = (p) => p.pos[0] > EAST + WIDER;
