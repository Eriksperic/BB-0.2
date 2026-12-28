// The floor plan. Pure data, no three.js: the single source of truth for where everything is.
// A door has `to`, or `locked`: the line it says instead of opening.
// On a prop: `light` is the rig light that follows its on/off state, `switches` is what a wall switch controls. Sound levels live in audio/placement.js.
// Metres. +X east, +Z south, +Y up. An object's yaw is rotation.y and its front is +Z at yaw 0.
// A camera at yaw 0 looks toward -Z.
const PI = Math.PI;
export const FACE = { S: 0, N: PI, E: PI / 2, W: -PI / 2 }; // yaw that makes an object's front point that way
export const DOOR = { width: 0.86, height: 2.05 };

const CELLAR = -2.4545; // the cellar's floor, against the one upstairs
/** The cellar stair: straight, round a corner, straight. See cellar.js. */
const STAIR = { from: 0.4, corner: [0.85, 4.45], to: 3.6, drop: -CELLAR, steps: 14, first: 4, turn: 5 };

/** Room shell: bounds [minX, maxX, minZ, maxZ], textures per surface. */
export const LAYOUT = {
  // The kitchen, the hall and the cloakroom, measured from a 3D scan (one scan unit = 2.35 m). It is evening there and somebody has just left.
  old: {
    rig: { ambient: 0xb0a898, fogColor: 0xa89880, fogNear: 3, fogFar: 14 }, eyeHeight: 1.55, tone: 'day',
    rooms: [
      { id: 'old_kitchen', bounds: [0, 3.15, 0, 4.18], height: 2.5, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino' },
      { id: 'old_hall', bounds: [-2.28, -0.15, 2.46, 6.95], height: 2.5, wall: 'wallpaper_old_hall', floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino', border: { tex: 'border_scroll', y: 2.24, height: 0.2 } },
      { id: 'old_cloakroom', bounds: [-4.2, -2.43, 3.12, 4.84], height: 2.5, wall: 'wallpaper_old', floor: 'floor_tile_brown', ceiling: 'ceiling', step: 'tile', dado: { tex: 'pine_boards', height: 1.15, rail: 0xc89860 }, border: { tex: 'wall_border', y: 1.3, height: 0.12 } },
    ],
    arches: [{ between: ['old_kitchen', 'old_hall'], axis: 'x', from: -0.15, to: 0, center: 2.98, width: 0.86, height: 2.05 }, { between: ['old_hall', 'old_cloakroom'], axis: 'x', from: -2.43, to: -2.28, center: 3.9, width: 1.02, height: 2.05 }],
    windows: [{ room: 'old_kitchen', pos: [3.15, 1.45, 2.65], yaw: FACE.W, size: [1.36, 1.12], view: 'garden', panes: [2, 1], post: 0.12 }],
    doors: [
      { id: 'out', pos: [-4.2, 0, 3.87], yaw: FACE.E, style: 'pine', locked: 'Locked. It is late, anyway.' },
      { id: 'north', pos: [0.52, 0, 0], yaw: FACE.S, style: 'old', to: { space: 'old_living', door: 'kitchen' } },
      { id: 'glass', pos: [-1.42, 0, 2.46], yaw: FACE.S, style: 'glass', width: 1.4, to: { space: 'old_living', door: 'glass' } },
      { id: 'cellar', pos: [-0.15, 0, 4.86], yaw: FACE.W, style: 'white', to: { space: 'old_cellar', door: 'up' } },
      { id: 'bedroom', pos: [-0.15, 0, 6.38], yaw: FACE.W, style: 'old', to: { space: 'old_bedroom', door: 'out' } },
      { id: 'small', pos: [-1.55, 0, 6.95], yaw: FACE.N, style: 'old', to: { space: 'old_small', door: 'out' } },
      { id: 'bath', pos: [-2.28, 0, 6.2], yaw: FACE.E, style: 'white', to: { space: 'old_bath', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'old_ceiling', position: [1.5, 2.15, 2.0], color: 0xffecd4, intensity: 0.95, radius: 6.4, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_mirror_lamps', position: [-0.5, 1.5, 3.87], color: 0xffd8a0, intensity: 0.5, radius: 2.2, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_strip', position: [1.9, 1.3, 3.65], color: 0xfff0d0, intensity: 0.45, radius: 1.9, bounds: [0, 3.15, 0, 4.18] },
      { id: 'old_hall', position: [-1.2, 2.1, 5.3], color: 0xffd8a8, intensity: 0.75, radius: 4.6, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_cloak', position: [-3.3, 2.15, 3.8], color: 0xfff4e0, intensity: 1.2, radius: 3.4, bounds: [-4.2, -2.28, 3.12, 4.84] },
      { id: 'old_spill', position: [-2.0, 1.2, 3.9], color: 0xffecd0, intensity: 0.45, radius: 1.7, bounds: [-2.28, -0.1, 2.46, 6.95] },
      { id: 'old_spill_2', position: [-0.1, 1.3, 2.95], color: 0xffe4c0, intensity: 0.7, radius: 1.8, bounds: [-2.28, -0.1, 2.46, 6.95] }, // from the kitchen and the cloakroom, across the mat
    ],
    props: [
      { id: 'old_range', prop: 'old_range', pos: [1.575, 0, 3.88], yaw: FACE.N, solid: [3.15, 0.6] },
      { id: 'old_tap', prop: 'faucet', pos: [2.39, 0.9, 4.11], yaw: FACE.N, opts: { on: false, old: true } },
      { id: 'old_cupboard', prop: 'old_cupboard', pos: [1.4, 0, 0.3], yaw: FACE.S, solid: [0.7, 0.6] },
      { id: 'old_fridge', prop: 'old_fridge', pos: [2.08, 0, 0.3], yaw: FACE.S, solid: [0.64, 0.6] },
      { id: 'old_pantry', prop: 'old_pantry', pos: [2.78, 0, 0.3], yaw: FACE.S, solid: [0.7, 0.6] },
      { id: 'old_sideboard', prop: 'old_sideboard', pos: [0.205, 0, 1.53], yaw: FACE.E, solid: [0.92, 0.4] },
      { id: 'old_table', prop: 'old_table', pos: [2.25, 0, 1.98], yaw: 0, solid: [1.04, 1.04] },
      { id: 'old_chair_a', prop: 'old_chair', pos: [2.3, 0, 1.2], yaw: 0.12, solid: [0.42, 0.44] },
      { id: 'old_chair_b', prop: 'old_chair', pos: [2.55, 0, 2.86], yaw: PI - 0.3, solid: [0.54, 0.56], opts: { jacket: true } },
      { id: 'old_rug', prop: 'old_rug', pos: [1.35, 0, 3.22], yaw: FACE.N },
      { id: 'old_stool', prop: 'old_stool', pos: [0.2, 0, 2.27], yaw: FACE.E, solid: [0.42, 0.36] },
      { id: 'old_radiator', prop: 'old_radiator', pos: [3.09, 0, 2.62], yaw: FACE.W, solid: [1.3, 0.12] },
      { id: 'old_sill', prop: 'old_sill', pos: [3.15, 0.87, 2.65], yaw: FACE.W },
      { id: 'old_valance', prop: 'old_valance', pos: [3.15, 2.2, 2.65], yaw: FACE.W },
      { id: 'old_poster', prop: 'old_poster', pos: [3.148, 1.42, 1.3], yaw: FACE.W },
      { id: 'old_board', prop: 'old_board', pos: [3.148, 1.92, 3.7], yaw: FACE.W },
      { id: 'old_clock', prop: 'old_clock', pos: [0.002, 1.76, 2.38], yaw: FACE.E },
      { id: 'old_cat', prop: 'old_cat', pos: [0.002, 1.76, 2.09], yaw: FACE.E },
      { id: 'old_towels', prop: 'old_towels', pos: [0.002, 1.4, 2.28], yaw: FACE.E },
      { id: 'old_calendar', prop: 'old_calendar', pos: [0.002, 1.7, 3.74], yaw: FACE.E },
      { id: 'old_bulb', prop: 'ceiling_light', pos: [1.5, 2.5, 2.0], yaw: 0, opts: { on: true }, light: 'old_ceiling' },
      { id: 'old_switch', prop: 'light_switch', pos: [0.002, 1.2, 3.53], yaw: FACE.E, opts: { on: true }, switches: ['old_bulb'] },
      // the dark little hall
      { id: 'old_wainscot_w', prop: 'old_wainscot', pos: [-2.278, 0, 2.885], yaw: FACE.E, opts: { width: 0.83 } },
      { id: 'old_portrait_a', prop: 'old_frame', pos: [-2.278, 1.53, 3.18], yaw: FACE.E },
      { id: 'old_portrait_b', prop: 'old_frame', pos: [-2.278, 1.62, 2.92], yaw: FACE.E },
      { id: 'old_portrait_c', prop: 'old_frame', pos: [-2.278, 1.69, 2.67], yaw: FACE.E },
      { id: 'old_warm_corner', prop: 'old_warm_corner', pos: [-2.17, 0, 2.93], yaw: FACE.E, solid: [0.6, 0.14] },
      { id: 'old_dark_chair', prop: 'old_dark_chair', pos: [-1.93, 0, 3.02], yaw: FACE.E, solid: [0.42, 0.42] },
      { id: 'old_doormat', prop: 'old_doormat', pos: [-1.92, 0, 3.87], yaw: FACE.E },
      { id: 'old_dresser', prop: 'home_dresser', pos: [-2.065, 0, 5.18], yaw: FACE.E, solid: [1.0, 0.43] },
      { id: 'old_round_mirror', prop: 'home_round_mirror', pos: [-2.278, 1.52, 5.18], yaw: FACE.E },
      { id: 'old_runner', prop: 'home_runner', pos: [-1.3, 0, 5.45], yaw: 0, opts: { size: [2.3, 0.72] } },
      { id: 'old_cellar_mat', prop: 'home_mat', pos: [-0.4, 0, 4.86], yaw: FACE.E },
      { id: 'old_oval', prop: 'home_oval', pos: [-0.62, 1.6, 6.948], yaw: FACE.N },
      { id: 'old_hall_mirror', prop: 'home_hall_mirror', pos: [-0.152, 1.45, 3.87], yaw: FACE.W, opts: { on: true }, light: 'old_mirror_lamps' },
      { id: 'old_vase', prop: 'home_vase', pos: [-0.36, 0.48, 3.72], yaw: 0 },
      { id: 'old_hall_switch', prop: 'light_switch', pos: [-2.278, 1.15, 5.68], yaw: FACE.E, opts: { on: true }, switches: ['old_hall_bulb', 'old_hall_mirror'] },
      { id: 'old_extinguisher', prop: 'old_extinguisher', pos: [-2.17, 0, 4.58], yaw: FACE.E, solid: [0.16, 0.18] },
      { id: 'old_chest', prop: 'old_cabinet', pos: [-0.36, 0, 3.87], yaw: FACE.W, solid: [0.62, 0.38], opts: { size: [0.62, 0.48, 0.38], chest: true } },
      { id: 'old_coats', prop: 'old_coats', pos: [-3.48, 0, 4.6], yaw: FACE.N, solid: [1.42, 0.42] },
      { id: 'old_cloak_bulb', prop: 'ceiling_light', pos: [-3.3, 2.5, 3.8], yaw: 0, opts: { on: true }, light: 'old_cloak' },
      { id: 'old_ball', prop: 'old_ball', pos: [0.09, 2.5, 2.97], yaw: FACE.E },
      { id: 'old_door_picture', prop: 'old_frame', pos: [0.72, 2.28, 0.002], yaw: FACE.S, opts: { size: [0.18, 0.14], tint: 0xffffff, picture: 'photo_blank_3' } },
      { id: 'old_hall_bulb', prop: 'ceiling_light', pos: [-1.2, 2.5, 5.3], yaw: 0, opts: { on: true }, light: 'old_hall' },
      // the entrance
      { id: 'old_cupboards', prop: 'home_tall_cupboard', pos: [-3.32, 0, 3.146], yaw: FACE.S, solid: [1.7, 0.16], opts: { width: 1.7 } }, // built in: only the doors stand proud of the wall
      { id: 'old_baskets', prop: 'home_baskets', pos: [-2.6, 0, 4.66], yaw: 0, solid: [0.34, 0.34], opts: { size: 0.63 } },
      { id: 'old_mat_a', prop: 'home_mat', pos: [-4.0, 0, 3.87], yaw: FACE.E, opts: { size: [0.74, 0.34], color: 0x30343a } },
      { id: 'old_mat_b', prop: 'home_mat', pos: [-3.12, 0, 3.86], yaw: 0, opts: { size: [1.36, 1.0], color: 0xa08c7c } },
      { id: 'old_keypad', prop: 'home_keypad', pos: [-4.198, 1.55, 4.5], yaw: FACE.E },
    ],
  },
  // ---- through the glass doors: the living room, and the dining room behind the fire
  old_living: {
    rig: { ambient: 0x988878, fogColor: 0x948070, fogNear: 3.5, fogFar: 15 }, eyeHeight: 1.55, tone: 'day',
    rooms: [
      { id: 'old_living', bounds: [-4.07, -0.15, -3.26, 2.31], height: 2.5, wall: 'plaster_pink', floor: 'parquet', ceiling: 'ceiling', step: 'lino' },
      { id: 'old_dining', bounds: [0, 3.15, -3.6, -0.15], height: 2.5, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'ceiling', step: 'lino' },
    ],
    arches: [
      { between: ['old_living', 'old_dining'], axis: 'x', from: -0.15, to: 0, center: -0.65, width: 0.84, height: 2.05 },
      { between: ['old_living', 'old_dining'], axis: 'x', from: -0.15, to: 0, center: -2.25, width: 0.8, height: 1.75, sill: 1.2 }, // a window from one room into the other
    ],
    windows: [
      { room: 'old_living', pos: [-4.07, 1.522, -0.5], yaw: FACE.E, size: [1.96, 1.294], view: 'road', bay: { depth: 0.6, front: 1.26 } }, // stands out from the wall, with a deep stone board in it
      { room: 'old_dining', pos: [1.6, 1.46, -3.6], yaw: FACE.S, size: [1.24, 1.12], view: 'porch', panes: [2, 1], post: 0.12 },
      { room: 'old_dining', pos: [0.47, 1.47, -3.6], yaw: FACE.S, size: [0.5, 0.84], view: 'porch', panes: [1, 1], door: true }, // the glass in the porch door
    ],
    doors: [
      { id: 'glass', pos: [-1.42, 0, 2.31], yaw: FACE.N, style: 'glass', width: 1.4, to: { space: 'old', door: 'glass' } },
      { id: 'kitchen', pos: [0.6, 0, -0.15], yaw: FACE.N, style: 'old', to: { space: 'old', door: 'north' } },
    ],
    spawns: { start: { pos: [-1.95, 0, -1.2], yaw: PI + 0.45 } }, // round the table from the sofa, facing the fire
    lights: [
      { id: 'old_living_ceiling', position: [-2.1, 2.0, -0.5], color: 0xffdcb0, intensity: 0.7, radius: 5.5, bounds: [-4.8, -0.1, -3.26, 2.31] },
      { id: 'old_fire', position: [-1.35, 0.6, 0.85], color: 0xff8840, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_uplight_a', position: [-2.75, 2.1, 1.9], color: 0xfff0d0, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_uplight_b', position: [-3.45, 2.1, 1.9], color: 0xfff0d0, intensity: 0.5, radius: 2.4, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_sill_lamp', position: [-4.25, 1.35, -0.5], color: 0xffe8a0, intensity: 0.7, radius: 1.7, bounds: [-4.8, -0.1, -3.26, 2.31] },
      { id: 'old_corner_lamp', position: [-3.72, 1.12, -2.86], color: 0xe4f088, intensity: 0.6, radius: 1.9, bounds: [-4.07, -0.1, -3.26, 2.31] },
      { id: 'old_dining_ceiling', position: [1.7, 1.75, -1.95], color: 0xffd8a0, intensity: 0.9, radius: 4.4, bounds: [-0.05, 3.15, -3.6, -0.15] },
      { id: 'old_floor_lamp', position: [2.75, 1.5, -3.15], color: 0xffd890, intensity: 0.6, radius: 2.6, bounds: [-0.05, 3.15, -3.6, -0.15] },
    ],
    props: [
      { id: 'old_fire', prop: 'home_fireplace', pos: [-0.54, 0, 0.845], yaw: FACE.W, solid: [1.12, 0.77], opts: { on: true }, light: 'old_fire' },
      { id: 'old_wall_step', prop: 'home_wall_step', pos: [-0.44, 0, 1.853], yaw: 0, solid: [0.58, 0.91], opts: { size: [0.58, 0.91] } }, // the wall stands out into the room from here to the glass doors
      { id: 'old_logs', prop: 'home_logs', pos: [-0.31, 0, 0.13], yaw: FACE.W, solid: [0.3, 0.3] },
      { id: 'old_log_basket', prop: 'home_log_basket', pos: [-0.7, 0, 0.08], yaw: FACE.W + 0.2, solid: [0.4, 0.42] },
      { id: 'old_irons', prop: 'home_fire_irons', pos: [-0.85, 0, 1.56], yaw: FACE.W, solid: [0.2, 0.16] },
      { id: 'old_plaque_a', prop: 'home_plaque', pos: [-0.732, 1.6, 1.68], yaw: FACE.W, opts: { dance: true } },
      { id: 'old_globe_lamp', prop: 'home_globe_lamp', pos: [-0.152, 1.5, 0.02], yaw: FACE.W },
      { id: 'old_plaque_b', prop: 'home_plaque', pos: [-0.152, 1.52, -1.5], yaw: FACE.W },
      { id: 'old_round_stool', prop: 'home_round_stool', pos: [-0.38, 0, -1.12], yaw: 0, solid: [0.34, 0.34] },
      { id: 'old_sofa', prop: 'home_sofa', pos: [-1.61, 0, -2.78], yaw: FACE.S, solid: [2.9, 0.95] },
      { id: 'old_sofa_end', prop: 'home_sofa', pos: [-0.63, 0, -1.8], yaw: FACE.S, solid: [0.92, 1.0], opts: { width: 0.92, depth: 1.0, turn: true } },
      { id: 'old_picture', prop: 'home_poster', pos: [-1.75, 1.66, -3.258], yaw: FACE.S },
      { id: 'old_coffee_table', prop: 'home_coffee_table', pos: [-1.69, 0, -1.94], yaw: 0, solid: [1.12, 0.64] },
      { id: 'old_shag', prop: 'home_rug', pos: [-2.0, 0, -1.63], yaw: 0, opts: { size: [1.83, 1.38] } },
      { id: 'old_flower_rug', prop: 'home_rug', pos: [-2.7, 0, 0.38], yaw: -0.39, opts: { size: [1.54, 0.98], tex: 'rug_flowers' } },
      { id: 'old_armchair', prop: 'home_armchair', pos: [-3.4, 0, -1.95], yaw: 0.8, solid: [0.84, 0.78] },
      { id: 'old_footstool', prop: 'home_footstool', pos: [-3.2, 0, -1.0], yaw: 0.12, solid: [0.62, 0.58] },
      { id: 'old_living_curtains', prop: 'home_curtains', pos: [-4.068, 2.27, -0.5], yaw: FACE.E, opts: { width: 1.69, wide: 0.7, drop: 2.2, tex: 'curtain_flowers' } },
      { id: 'old_glass_balls', prop: 'home_glass_balls', pos: [-4.07, 2.167, -0.5], yaw: FACE.E },
      { id: 'old_living_radiator', prop: 'home_bay_radiator', pos: [-4.07, 0, -0.5], yaw: FACE.E },
      { id: 'old_living_sill', prop: 'home_bay_sill', pos: [-4.07, 0.876, -0.5], yaw: FACE.E, opts: { on: true }, light: 'old_sill_lamp' },
      { id: 'old_tv', prop: 'home_tv', pos: [-3.0, 0, 1.12], yaw: 2.72, solid: [1.16, 0.4] }, // out on the floor, turned to the sofa
      { id: 'old_corner_desk', prop: 'home_corner_desk', pos: [-3.59, 0, 1.87], yaw: FACE.N, solid: [0.95, 0.87] },
      { id: 'old_visitor_chair', prop: 'home_dining_chair', pos: [-2.66, 0, 1.98], yaw: FACE.N + 0.08, solid: [0.52, 0.56] },
      { id: 'old_lamp_table', prop: 'home_lamp_table', pos: [-3.76, 0, -2.94], yaw: 0.7, solid: [0.5, 0.5], opts: { on: true }, light: 'old_corner_lamp' },
      { id: 'old_magazines', prop: 'home_magazines', pos: [-3.28, 0, -3.05], yaw: 1.3 },
      { id: 'old_uplight_a', prop: 'home_uplight', pos: [-2.75, 1.86, 2.308], yaw: FACE.N, opts: { on: true }, light: 'old_uplight_a' },
      { id: 'old_uplight_b', prop: 'home_uplight', pos: [-3.45, 1.7, 2.308], yaw: FACE.N, opts: { on: true }, light: 'old_uplight_b' },
      { id: 'old_stick_chair', prop: 'home_spindle_chair', pos: [-2.2, 0, 2.0], yaw: FACE.N - 0.15, solid: [0.42, 0.44] },
      { id: 'old_dustpan', prop: 'home_dustpan', pos: [-1.86, 0, 2.19], yaw: FACE.N },
      { id: 'old_thermometer', prop: 'home_thermometer', pos: [-2.2, 1.55, 2.308], yaw: FACE.N },
      { id: 'old_living_lamp', prop: 'home_dandelion', pos: [-2.1, 2.5, -0.5], yaw: 0, opts: { on: true }, light: 'old_living_ceiling' },
      { id: 'old_living_switch', prop: 'light_switch', pos: [-2.3, 1.15, 2.308], yaw: FACE.N, opts: { on: true }, switches: ['old_living_lamp', 'old_uplight_a', 'old_uplight_b', 'old_lamp_table'] },
      // the dining room: the shelf and the small fridge are from a scan, the window, the porch door, the table, its chairs and the lamp from photographs; what the lamp in the corner looks like is a guess
      { id: 'old_inner_sill', prop: 'home_sill', pos: [0.002, 1.1, -2.25], yaw: FACE.E, opts: { width: 0.86, depth: 0.13, kind: 'flag' } },
      { id: 'old_low_shelf', prop: 'home_low_shelf', pos: [1.89, 0, -0.32], yaw: FACE.N, solid: [1.5, 0.33] },
      { id: 'old_short_fridge', prop: 'home_short_fridge', pos: [2.9, 0, -0.42], yaw: FACE.N, solid: [0.48, 0.5] },
      { id: 'old_dining_rug', prop: 'home_rug', pos: [1.85, 0, -1.9], yaw: 0, opts: { size: [2.3, 1.6], tex: 'rug_vines' } },
      { id: 'old_dining_table', prop: 'home_dining_table', pos: [1.85, 0, -2.04], yaw: 0, solid: [1.6, 0.8] },
      { id: 'old_dining_chair_a', prop: 'home_dining_seat', pos: [1.32, 0, -1.45], yaw: FACE.N + 0.06, solid: [0.48, 0.52], opts: { cloth: true } },
      { id: 'old_dining_chair_b', prop: 'home_dining_seat', pos: [1.86, 0, -1.45], yaw: FACE.N, solid: [0.46, 0.5] },
      { id: 'old_dining_chair_c', prop: 'home_dining_seat', pos: [2.4, 0, -1.45], yaw: FACE.N - 0.05, solid: [0.48, 0.52] },
      { id: 'old_sconce', prop: 'home_sconce', pos: [3.148, 1.62, -1.95], yaw: FACE.W },
      { id: 'old_collage', prop: 'home_poster', pos: [3.148, 1.55, -1.3], yaw: FACE.W, opts: { size: [0.5, 0.62], kind: 'collage' } },
      { id: 'old_dining_chair_d', prop: 'home_dining_seat', pos: [1.5, 0, -2.6], yaw: FACE.S - 0.04, solid: [0.48, 0.5] },
      { id: 'old_dining_chair_e', prop: 'home_dining_seat', pos: [2.2, 0, -2.6], yaw: FACE.S + 0.05, solid: [0.48, 0.5] },
      { id: 'old_floor_lamp', prop: 'home_floor_lamp', pos: [2.9, 0, -3.35], yaw: FACE.S, solid: [0.38, 0.38], opts: { on: true }, light: 'old_floor_lamp' },
      { id: 'old_dining_radiator', prop: 'old_radiator', pos: [1.6, 0, -3.54], yaw: FACE.S, solid: [1.1, 0.12], opts: { width: 1.1 } },
      { id: 'old_dining_sill', prop: 'home_sill', pos: [1.62, 0.86, -3.599], yaw: FACE.S, opts: { width: 1.28 } },
      { id: 'old_porch_door', prop: 'home_porch_door', pos: [0.47, 0, -3.598], yaw: FACE.S },
      { id: 'old_dining_lamp', prop: 'home_iron_lamp', pos: [1.85, 2.5, -2.04], yaw: 0, opts: { on: true }, light: 'old_dining_ceiling' },
      { id: 'old_dining_switch', prop: 'light_switch', pos: [0.12, 1.15, -0.152], yaw: FACE.N, opts: { on: true }, switches: ['old_dining_lamp'] },
    ],
  },
  old_bath: {
    rig: { ambient: 0x8c8c84, fogColor: 0xb8b4a8, fogNear: 2, fogFar: 9 }, eyeHeight: 1.55, tone: 'tile',
    rooms: [{ id: 'old_bath', bounds: [-4.2, -2.42, 5.03, 6.85], height: 2.4, wall: 'wallpaper_plain', floor: 'floor_chequer', ceiling: 'ceiling', step: 'tile', dado: { tex: 'tile_white', height: 1.35, rail: 0xece8dc }, border: { tex: 'tile_brown_row', y: 1.05, height: 0.15, over: true } }],
    arches: [],
    windows: [{ room: 'old_bath', pos: [-4.2, 1.88, 5.75], yaw: FACE.E, size: [0.56, 0.58], view: 'steps', deep: 0.26 }],
    doors: [{ id: 'out', pos: [-2.42, 0, 6.2], yaw: FACE.W, style: 'white', out: 0.3, to: { space: 'old', door: 'bath' } }],
    spawns: {},
    lights: [{ id: 'old_bath_ceiling', position: [-3.2, 2.0, 5.9], color: 0xfff0d8, intensity: 0.85, radius: 3.6 }, { id: 'old_bath_window', position: [-3.8, 1.8, 5.75], color: 0xb0c0e0, intensity: 0.3, radius: 1.6 }],
    props: [
      { id: 'old_tub', prop: 'home_bath', pos: [-3.84, 0, 6.03], yaw: FACE.E, solid: [1.6, 0.72] },
      { id: 'old_toilet', prop: 'toilet', pos: [-2.95, 0, 5.38], yaw: FACE.S, solid: [0.42, 0.68] },
      { id: 'old_basin', prop: 'home_basin', pos: [-3.3, 0, 6.64], yaw: FACE.N, solid: [0.52, 0.42] },
      { id: 'old_mixer', prop: 'home_mixer', pos: [-3.47, 0, 6.835], yaw: FACE.N },
      { id: 'old_step_stool', prop: 'home_step_stool', pos: [-2.7, 0, 6.72], yaw: FACE.N },
      { id: 'old_floor_drain', prop: 'home_floor_drain', pos: [-3.32, 0, 6.5], yaw: 0 },
      { id: 'old_roll_stand', prop: 'home_roll_stand', pos: [-2.53, 0, 5.13], yaw: FACE.W },
      { id: 'old_toilet_brush', prop: 'home_toilet_brush', pos: [-3.28, 0, 5.12], yaw: 0 },
      { id: 'old_red_towel', prop: 'home_red_towel', pos: [-2.422, 1.62, 5.49], yaw: FACE.W },
      { id: 'old_door_clock', prop: 'home_door_clock', pos: [-2.422, 2.24, 6.2], yaw: FACE.W },
      { id: 'old_bath_mirror', prop: 'home_mirror_cabinet', pos: [-3.2, 1.6, 6.835], yaw: FACE.N },
      { id: 'old_bath_sill', prop: 'home_bath_sill', pos: [-4.198, 1.592, 5.75], yaw: FACE.E },
      { id: 'old_bath_radiator', prop: 'old_radiator', pos: [-2.48, 0, 5.4], yaw: FACE.W, solid: [0.5, 0.12], opts: { width: 0.5 } },
      { id: 'old_hooks', prop: 'home_hooks', pos: [-2.6, 1.72, 6.835], yaw: FACE.N },
      { id: 'old_drying_rack', prop: 'home_drying_rack', pos: [-4.198, 1.95, 6.3], yaw: FACE.E },
      { id: 'old_bath_mat', prop: 'home_mat', pos: [-3.1, 0, 5.98], yaw: FACE.E, opts: { size: [0.74, 0.5], color: 0x202024 } },
      { id: 'old_bath_bulb', prop: 'ceiling_light', pos: [-3.2, 2.4, 5.9], yaw: 0, opts: { on: true }, light: 'old_bath_ceiling' },
      { id: 'old_bath_switch', prop: 'light_switch', pos: [-2.432, 1.35, 5.62], yaw: FACE.W, opts: { on: true }, switches: ['old_bath_bulb'] },
    ],
  },
  old_bedroom: {
    rig: { ambient: 0x645a50, fogColor: 0x443c34, fogNear: 2.5, fogFar: 11 }, eyeHeight: 1.55, tone: 'day',
    rooms: [{ id: 'old_bedroom', bounds: [0, 3.15, 5.49, 9.3], height: 2.5, wall: 'wallpaper_plain', walls: { N: 'wallpaper_leaf', S: 'wallpaper_leaf' }, floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino' }],
    arches: [],
    windows: [
      { room: 'old_bedroom', pos: [3.15, 1.5, 6.95], yaw: FACE.W, size: [1.0, 1.2], view: 'frosted', panes: [2, 1] },
      { room: 'old_bedroom', pos: [1.55, 1.6, 9.3], yaw: FACE.N, size: [1.5, 1.05], view: 'frosted', panes: [2, 1] },
    ],
    doors: [{ id: 'out', pos: [0, 0, 6.42], yaw: FACE.E, style: 'old', to: { space: 'old', door: 'bedroom' } }],
    spawns: {},
    lights: [
      { id: 'old_bedside_w', position: [0.42, 1.05, 8.85], color: 0xffd8a0, intensity: 0.9, radius: 2.9 }, { id: 'old_bedside_e', position: [2.72, 1.05, 8.85], color: 0xffd8a0, intensity: 0.9, radius: 2.9 },
      { id: 'old_spots', position: [1.6, 2.2, 7.1], color: 0xffecd0, intensity: 0, radius: 5.5 }, { id: 'old_from_hall', position: [0.35, 1.4, 6.5], color: 0xffd8a8, intensity: 0.45, radius: 2.8 },
    ],
    props: [
      { id: 'old_chest_white', prop: 'home_chest', pos: [0.72, 0, 5.71], yaw: FACE.S, solid: [0.8, 0.43] },
      { id: 'old_gold_mirror', prop: 'home_gold_mirror', pos: [0.74, 1.62, 5.492], yaw: FACE.S },
      { id: 'old_clothes', prop: 'home_clothes_rail', pos: [1.6, 0, 5.72], yaw: FACE.S, solid: [0.86, 0.42] },
      { id: 'old_wardrobe', prop: 'home_wardrobe', pos: [2.34, 0, 5.78], yaw: FACE.S, solid: [0.6, 0.55] },
      { id: 'old_brown_door', prop: 'home_closet_door', pos: [2.7, 0, 5.492], yaw: FACE.S },
      { id: 'old_green_chair', prop: 'home_spindle_chair', pos: [2.84, 0, 6.12], yaw: FACE.W + 0.5, solid: [0.48, 0.48], opts: { color: 0x202c28, seat: null, clothes: true } },
      { id: 'old_blind_e', prop: 'home_blind', pos: [3.12, 1.47, 6.95], yaw: FACE.W, opts: { size: [0.94, 1.2] } },
      { id: 'old_white_curtains', prop: 'home_curtains', pos: [3.148, 2.27, 6.95], yaw: FACE.W, opts: { width: 1.05, wide: 0.4, drop: 2.15, color: 0xece8dc, loops: true } },
      { id: 'old_bedroom_radiator', prop: 'old_radiator', pos: [3.09, 0, 6.95], yaw: FACE.W, solid: [0.9, 0.12], opts: { width: 0.9 } },
      { id: 'old_demijohn', prop: 'home_demijohn', pos: [2.97, 0, 7.98], yaw: 0.4, solid: [0.32, 0.34] },
      { id: 'old_blind_s', prop: 'home_blind', pos: [1.55, 1.62, 9.27], yaw: FACE.N, opts: { size: [1.55, 1.0], ruffle: true } },
      { id: 'old_double_bed', prop: 'home_double_bed', pos: [1.44, 0, 8.26], yaw: FACE.N, solid: [1.56, 2.05] },
      { id: 'old_bedside_a', prop: 'home_bedside', pos: [0.42, 0, 9.1], yaw: FACE.N, solid: [0.4, 0.38], opts: { on: true, kind: 0 }, light: 'old_bedside_w' },
      { id: 'old_bedside_b', prop: 'home_bedside', pos: [2.66, 0, 9.1], yaw: FACE.N, solid: [0.4, 0.38], opts: { on: true, kind: 1 }, light: 'old_bedside_e' },
      { id: 'old_tall_mirror', prop: 'home_tall_mirror', pos: [0.002, 0.45, 7.18], yaw: FACE.E },
      { id: 'old_birch', prop: 'home_birch_doors', pos: [0.002, 0, 8.4], yaw: FACE.E },
      { id: 'old_low_bench_a', prop: 'home_low_bench', pos: [1.15, 0, 7.06], yaw: 0.06, solid: [0.48, 0.3] },
      { id: 'old_low_bench_b', prop: 'home_low_bench', pos: [1.74, 0, 7.06], yaw: -0.05, solid: [0.48, 0.3], opts: { clothes: 0x181c28 } },
      { id: 'old_rag_rug', prop: 'home_rug', pos: [1.55, 0, 6.42], yaw: 0, opts: { size: [2.2, 0.72], tex: 'rug_rag', edge: 0xb8b4a4 } },
      { id: 'old_ceiling_spots', prop: 'home_spots', pos: [1.6, 2.5, 7.2], yaw: 0.5, opts: { on: false }, light: 'old_spots' },
      { id: 'old_bedroom_switch', prop: 'light_switch', pos: [0.002, 1.15, 6.94], yaw: FACE.E, opts: { on: false }, switches: ['old_ceiling_spots'] },
    ],
  },
  old_small: { // the smaller bedroom as it was some years ago, measured from one photograph and what the window reflected in it
    rig: { ambient: 0x787470, fogColor: 0x2c3454, fogNear: 3, fogFar: 10 }, eyeHeight: 1.55, tone: 'day',
    rooms: [{ id: 'old_small', bounds: [-4.1, -0.85, 7.1, 9.8], height: 2.6, wall: 'wallpaper_blue', floor: 'pine_floor', ceiling: 'ceiling', step: 'lino', border: { tex: 'border_space', y: 1.19, height: 0.16 } }],
    arches: [],
    windows: [{ room: 'old_small', pos: [-1.88, 1.5, 9.8], yaw: FACE.N, size: [1.36, 1.2], view: 'forest', panes: [2, 1], post: 0.12, recess: 0.15, reflects: { tex: 'window_blue_room', light: 'old_small_ceiling', level: 0.8 } }],
    doors: [
      { id: 'out', pos: [-1.55, 0, 7.1], yaw: FACE.S, style: 'old', out: 0.42, to: { space: 'old', door: 'small' } },
      { id: 'closet', pos: [-0.85, 0, 9.14], yaw: FACE.W, style: 'closet', width: 0.75, hinge: 'right', pull: true, stand: [-1.82, 8.55], to: { space: 'old_closet', door: 'out' } }, // the table is in front of it: you come out beside that
    ],
    spawns: {},
    lights: [
      { id: 'old_small_ceiling', position: [-2.3, 2.1, 8.3], color: 0xfff0dc, intensity: 1.35, radius: 4.8 }, { id: 'old_screen', position: [-2.0, 1.05, 9.15], color: 0x90b4ff, intensity: 0.5, radius: 1.5 },
      { id: 'old_arm_lamp', position: [-3.15, 1.6, 7.4], color: 0xffe4b0, intensity: 0.8, radius: 2.4 },
    ],
    props: [
      // under the window: the blue table, and everything on it
      { id: 'old_blue_table', prop: 'blue_table', pos: [-1.9, 0, 9.33], yaw: FACE.N, solid: [1.48, 0.66] },
      { id: 'old_speaker_l', prop: 'blue_speaker', pos: [-1.3, 0.72, 9.49], yaw: FACE.N - 0.3, opts: { top: 'box' } },
      { id: 'old_drawing', prop: 'blue_speaker', pos: [-2.48, 0.72, 9.49], yaw: FACE.N + 0.12, opts: { top: 'paper' } },
      { id: 'old_laptop', prop: 'blue_laptop', pos: [-1.99, 0.72, 9.48], yaw: FACE.N },
      { id: 'old_keys', prop: 'blue_keys', pos: [-1.98, 0.724, 9.18], yaw: FACE.N },
      { id: 'old_mic', prop: 'blue_mic', pos: [-1.52, 0, 8.9], yaw: FACE.N },
      { id: 'old_bin', prop: 'blue_bin', pos: [-2.15, 0, 9.27], yaw: 0.3 },
      { id: 'old_small_radiator', prop: 'old_radiator', pos: [-1.82, 0, 9.73], yaw: FACE.N, solid: [1.1, 0.12], opts: { width: 1.1 } },
      { id: 'old_cactus', prop: 'blue_cactus', pos: [-1.88, 0.902, 9.8], yaw: FACE.N },
      { id: 'old_under_window', prop: 'blue_sill', pos: [-1.88, 0, 9.8], yaw: FACE.N },
      { id: 'old_black_curtains', prop: 'blue_curtains', pos: [-1.93, 2.18, 9.8], yaw: FACE.N },
      // along the wall with the closet, moved up so that its door is free
      { id: 'old_chest_drawers', prop: 'blue_chest', pos: [-1.075, 0, 8.28], yaw: FACE.W, solid: [0.94, 0.44] },
      { id: 'old_owl', prop: 'blue_chest_things', pos: [-1.075, 0.85, 8.28], yaw: FACE.W },
      // what the window showed of the rest
      { id: 'old_steel_bed', prop: 'blue_bed', pos: [-3.39, 0, 8.65], yaw: FACE.N, solid: [1.4, 2.02] },
      { id: 'old_second_desk', prop: 'blue_corner_desk', pos: [-3.56, 0, 7.35], yaw: FACE.S, solid: [1.06, 0.48] },
      { id: 'old_office_chair', prop: 'blue_office_chair', pos: [-2.7, 0, 7.38], yaw: FACE.W + 0.2, solid: [0.54, 0.54] },
      { id: 'old_arm', prop: 'blue_wall_lamp', pos: [-3.27, 1.47, 7.1], yaw: FACE.S, opts: { on: false }, light: 'old_arm_lamp' },
      { id: 'old_small_lamp', prop: 'ceiling_light', pos: [-2.3, 2.6, 8.3], yaw: 0, opts: { on: true }, light: 'old_small_ceiling' },
      { id: 'old_small_switch', prop: 'light_switch', pos: [-2.2, 1.46, 7.102], yaw: FACE.S, opts: { on: true, round: true }, switches: ['old_small_lamp'] },
    ],
  },
  old_closet: { // between the two bedrooms. What is in it is made up.
    rig: { ambient: 0x746c60, fogColor: 0x241c18, fogNear: 2.5, fogFar: 7 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_closet', bounds: [-0.73, -0.05, 7.1, 9.8], height: 2.3, wall: 'wallpaper_old', floor: 'pine_floor', ceiling: 'pine_ceiling', step: 'lino' }],
    arches: [], windows: [],
    doors: [{ id: 'out', pos: [-0.73, 0, 9.14], yaw: FACE.E, style: 'closet', width: 0.75, out: 0.34, to: { space: 'old_small', door: 'closet' } }],
    spawns: {},
    lights: [{ id: 'old_closet_bulb', position: [-0.39, 1.9, 8.75], color: 0xffdca0, intensity: 1.0, radius: 3 }],
    props: [
      { id: 'old_closet_lamp', prop: 'cellar_bulb', pos: [-0.052, 1.9, 8.75], yaw: FACE.W, opts: { on: true }, light: 'old_closet_bulb' },
      { id: 'old_closet_switch', prop: 'light_switch', pos: [-0.728, 1.15, 8.56], yaw: FACE.E, opts: { on: true }, switches: ['old_closet_lamp'] },
      { id: 'old_closet_end', prop: 'blue_closet_end', pos: [-0.39, 0, 7.41], yaw: FACE.S, solid: [0.66, 0.62] },
      { id: 'old_paper_rolls', prop: 'blue_paper_rolls', pos: [-0.16, 0, 9.69], yaw: FACE.N },
    ],
  },
  // The cellar, two and a half metres down, agreed with the owner room by room. The stair and the room under it come from scans; the rest is
  // estimated from photographs or guessed until somebody measures it. Whatever has a door is a space of its own, and has its floor at 0.
  old_cellar: {
    rig: { ambient: 0x7c7464, fogColor: 0x3c3224, fogNear: 3.5, fogFar: 12 }, eyeHeight: 1.55, tone: 'stairwell',
    winder: { ...STAIR, slope: [1.15, -0.32], beside: 1.85 },
    rooms: [
      { id: 'old_stairhead', bounds: [0, 1.75, 4.45, 5.34], height: 2.4, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'lino' },
      { id: 'old_shaft', bounds: [0.85, 1.75, 3.6, 4.45], height: 1.15, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'lino' },
      { id: 'old_cellar', bounds: [-0.5, 3.15, 2.3, 3.6], height: -0.32, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' },
      { id: 'old_long', bounds: [1.9, 3.15, 3.6, 7.5], height: -0.32, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' },
    ],
    arches: [
      { between: ['old_shaft', 'old_stairhead'], axis: 'z', from: 4.45, to: 4.45, center: 1.3, width: 0.9, height: 2 }, { between: ['old_cellar', 'old_shaft'], axis: 'z', from: 3.6, to: 3.6, center: 1.3, width: 0.9, height: 2 },
      { between: ['old_cellar', 'old_long'], axis: 'z', from: 3.6, to: 3.6, center: 2.525, width: 1.25, height: 2 },
    ],
    windows: [],
    doors: [
      { id: 'up', pos: [0, 0, 4.9], yaw: FACE.E, style: 'white', out: 0.3, drop: -0.058, to: { space: 'old', door: 'cellar' } },
      { id: 'deep', pos: [1.15, CELLAR, 2.3], yaw: FACE.S, style: 'cellar', to: { space: 'old_boiler', door: 'out' } },
      { id: 'nook', pos: [-0.02, CELLAR, 3.6], yaw: FACE.N, style: 'cellar', width: 0.66, to: { space: 'old_nook', door: 'out' } },
      { id: 'garage', pos: [-0.5, CELLAR, 2.92], yaw: FACE.E, style: 'cellar', to: { space: 'old_garage', door: 'out' } },
      { id: 'storage', pos: [1.9, CELLAR, 6.1], yaw: FACE.E, style: 'cellar', to: { space: 'old_storage', door: 'out' } },
      { id: 'storage_b', pos: [2.525, CELLAR, 7.5], yaw: FACE.N, style: 'cellar', to: { space: 'old_storage_b', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'old_stair_bulb', position: [0.7, 1.7, 4.9], color: 0xffecc8, intensity: 0.95, radius: 3.2, bounds: [-0.1, 1.85, 3.5, 5.4] }, { id: 'old_moon', position: [0.66, -0.95, 3.35], color: 0xffecc8, intensity: 1.1, radius: 3.6, bounds: [-0.56, 3.2, 2.2, 7.6] }, { id: 'old_shaft', position: [1.3, -0.6, 4.1], color: 0xffe8c4, intensity: 0.7, radius: 2.2, bounds: [-0.56, 1.85, 2.2, 5.4] },
      { id: 'old_long_bulb', position: [2.5, -0.65, 5.9], color: 0xffdca0, intensity: 0.75, radius: 3, bounds: [1.86, 3.2, 2.2, 7.6] },
    ],
    props: [
      { id: 'old_moon_lamp', prop: 'home_moon', pos: [0.67, -0.85, 3.598], yaw: FACE.N, opts: { on: true }, light: 'old_moon' },
      { id: 'old_stair_lamp', prop: 'ceiling_light', pos: [0.62, 2.4, 4.9], yaw: 0, opts: { on: true }, light: 'old_stair_bulb' },
      { id: 'old_meter', prop: 'home_meter', pos: [0.1, -1.05, 2.302], yaw: FACE.S },
      { id: 'old_shoe_shelf', prop: 'home_shoe_shelf', pos: [2.97, CELLAR, 2.72], yaw: FACE.W, solid: [0.76, 0.36] },
      { id: 'old_boots', prop: 'home_shoes', pos: [0.64, CELLAR, 3.44], yaw: FACE.N, opts: { pairs: 2 } },
      { id: 'old_jacket', prop: 'home_jacket', pos: [0.42, 1.62, 4.452], yaw: FACE.S },
      // the long passage
      { id: 'old_bottles', prop: 'home_bottles', pos: [2.97, CELLAR, 4.0], yaw: FACE.W, solid: [0.6, 0.34] },
      { id: 'old_buckets', prop: 'cellar_buckets', pos: [2.96, CELLAR, 4.72], yaw: FACE.W, solid: [0.7, 0.36] },
      { id: 'old_long_lamp', prop: 'ceiling_light', pos: [2.525, -0.32, 5.9], yaw: 0, opts: { on: true }, light: 'old_long_bulb' },
      { id: 'old_long_switch', prop: 'light_switch', pos: [1.902, -1.3, 5.3], yaw: FACE.E, opts: { on: true }, switches: ['old_long_lamp'] },
    ],
  },
  old_garage: {
    rig: { ambient: 0x74746c, fogColor: 0x34322c, fogNear: 4, fogFar: 13 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_garage', bounds: [-4.1, -0.65, 2.3, 9.3], height: 2.13, wall: 'plaster_rough', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' }],
    arches: [], windows: [],
    doors: [
      { id: 'out', pos: [-0.65, 0, 2.92], yaw: FACE.W, style: 'cellar', to: { space: 'old_cellar', door: 'garage' } },
      { id: 'laundry', pos: [-3.35, 0, 2.3], yaw: FACE.S, style: 'cellar', hinge: 'right', pull: true, to: { space: 'old_laundry', door: 'out' } },
    ],
    spawns: {},
    lights: [
      { id: 'old_strip_n', position: [-2.4, 1.9, 4.1], color: 0xe8f0ff, intensity: 0.95, radius: 5 }, { id: 'old_strip_s', position: [-2.4, 1.9, 7.5], color: 0xe8f0ff, intensity: 0.95, radius: 5 },
    ],
    props: [
      // the garage: the long wall towards the road, then the other one, then what stands about on the floor
      { id: 'old_garage_shelves', prop: 'cellar_rack', pos: [-3.87, 0, 3.95], yaw: FACE.E, solid: [1.9, 0.44], opts: { width: 1.9, seed: 1 } },
      { id: 'old_garage_window', prop: 'cellar_window', pos: [-4.098, 1.62, 5.3], yaw: FACE.E },
      { id: 'old_workbench', prop: 'cellar_workbench', pos: [-3.73, 0, 6.4], yaw: FACE.E, solid: [1.8, 0.72] },
      { id: 'old_garage_rack', prop: 'cellar_rack', pos: [-3.87, 0, 8.25], yaw: FACE.E, solid: [1.4, 0.44], opts: { width: 1.4, seed: 4 } },
      { id: 'old_locker_a', prop: 'cellar_locker', pos: [-0.91, 0, 4.0], yaw: FACE.W, solid: [0.42, 0.5] },
      { id: 'old_workwear', prop: 'cellar_rail', pos: [-0.88, 0, 4.98], yaw: FACE.W, solid: [1.4, 0.44] },
      { id: 'old_locker_b', prop: 'cellar_locker', pos: [-0.91, 0, 5.95], yaw: FACE.W, solid: [0.42, 0.5] },
      { id: 'old_paint', prop: 'cellar_rack', pos: [-0.83, 0, 7.3], yaw: FACE.W, solid: [1.9, 0.34], opts: { width: 1.9, depth: 0.34, seed: 7, kind: 'cans', wood: true } },
      { id: 'old_tyres', prop: 'cellar_tyres', pos: [-3.28, 0, 5.1], yaw: 0, solid: [0.72, 0.72] },
      { id: 'old_snow_thrower', prop: 'cellar_snow_thrower', pos: [-1.8, 0, 4.75], yaw: FACE.N, solid: [0.72, 1.16] },
      { id: 'old_trestle', prop: 'cellar_trestle', pos: [-3.0, 0, 8.75], yaw: 0.08, solid: [0.84, 0.7] },
      { id: 'old_stepladder', prop: 'cellar_stepladder', pos: [-1.6, 0, 2.42], yaw: FACE.S, solid: [0.46, 0.2] },
      { id: 'old_hose', prop: 'cellar_hose', pos: [-1.98, 0, 2.44], yaw: FACE.S, solid: [0.24, 0.24] },
      { id: 'old_garage_mat', prop: 'home_mat', pos: [-1.2, 0, 2.95], yaw: FACE.W, opts: { size: [0.62, 0.95], color: 0x7c7464 } },
      { id: 'old_drain', prop: 'cellar_drain', pos: [-2.55, 0, 3.75], yaw: 0 },
      { id: 'old_garage_doors', prop: 'cellar_gates', pos: [-2.4, 0, 9.298], yaw: FACE.N },
      { id: 'old_garage_strip_n', prop: 'cellar_strip', pos: [-2.4, 2.13, 4.1], yaw: 0, opts: { on: true }, light: 'old_strip_n' },
      { id: 'old_garage_strip_s', prop: 'cellar_strip', pos: [-2.4, 2.13, 7.5], yaw: 0, opts: { on: true }, light: 'old_strip_s' },
      { id: 'old_garage_switch', prop: 'light_switch', pos: [-0.652, 1.15, 3.56], yaw: FACE.W, opts: { on: true }, switches: ['old_garage_strip_n', 'old_garage_strip_s'] },
    ],
  },
  old_nook: { // under the stair: its ceiling is the steps
    rig: { ambient: 0x746c5c, fogColor: 0x241c14, fogNear: 2, fogFar: 6 }, eyeHeight: 1.55, tone: 'stairwell',
    nook: STAIR, headroom: 1.0,
    rooms: [
      { id: 'old_nook_way', bounds: [-0.4, 0.36, 3.6, 4.45], height: 2.13, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'tile' },
      { id: 'old_nook', bounds: [-0.4, 1.75, 4.45, 5.34], height: 2.35, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'cellar_wall', step: 'tile' },
    ],
    arches: [{ between: ['old_nook_way', 'old_nook'], axis: 'z', from: 4.45, to: 4.45, center: -0.02, width: 0.76, height: 2.13 }],
    windows: [],
    doors: [{ id: 'out', pos: [-0.02, 0, 3.6], yaw: FACE.S, style: 'cellar', width: 0.6, to: { space: 'old_cellar', door: 'nook' } }],
    spawns: {},
    lights: [{ id: 'old_nook_bulb', position: [-0.2, 1.95, 4.3], color: 0xffdca0, intensity: 1.0, radius: 3 }],
    props: [
      { id: 'old_nook_lamp', prop: 'cellar_bulb', pos: [-0.398, 1.85, 4.25], yaw: FACE.E, opts: { on: true }, light: 'old_nook_bulb' },
      { id: 'old_inner_tubes', prop: 'cellar_inner_tubes', pos: [1.12, 0, 4.98], yaw: FACE.W, solid: [0.66, 0.6] },
      { id: 'old_canisters', prop: 'cellar_canisters', pos: [0.1, 0, 5.2], yaw: FACE.N, solid: [0.8, 0.26] },
    ],
  },
  old_laundry: { // one glimpse through its door: the rest is made up
    rig: { ambient: 0x74746c, fogColor: 0x2c3030, fogNear: 3, fogFar: 10 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_laundry', bounds: [-4.1, -0.65, -3.3, 2.15], height: 2.13, wall: 'plaster_rough', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' }],
    arches: [], windows: [],
    doors: [{ id: 'out', pos: [-3.35, 0, 2.15], yaw: FACE.N, style: 'cellar', to: { space: 'old_garage', door: 'laundry' } }],
    spawns: {},
    lights: [{ id: 'old_laundry_strip', position: [-2.4, 1.9, -0.6], color: 0xe8f0ff, intensity: 1.05, radius: 5.5 }],
    props: [
      { id: 'old_laundry_lamp', prop: 'cellar_strip', pos: [-2.4, 2.13, -0.6], yaw: 0, opts: { on: true }, light: 'old_laundry_strip' },
      { id: 'old_laundry_switch', prop: 'light_switch', pos: [-2.7, 1.15, 2.148], yaw: FACE.N, opts: { on: true }, switches: ['old_laundry_lamp'] },
      { id: 'old_washer', prop: 'cellar_washer', pos: [-3.79, 0, 0.4], yaw: FACE.E, solid: [0.62, 0.6] },
      { id: 'old_laundry_sink', prop: 'cellar_sink', pos: [-3.82, 0, -0.5], yaw: FACE.E, solid: [0.8, 0.54] },
      { id: 'old_freezer', prop: 'cellar_freezer', pos: [-3.74, 0, -1.75], yaw: FACE.E, solid: [1.3, 0.7] },
      { id: 'old_washing', prop: 'cellar_washing', pos: [-1.98, 0, -2.94], yaw: 0, solid: [2.6, 0.66] },
      { id: 'old_laundry_shelf', prop: 'cellar_rack', pos: [-0.88, 0, -0.2], yaw: FACE.W, solid: [1.4, 0.44], opts: { width: 1.4, seed: 11 } },
      { id: 'old_laundry_bucket', prop: 'cellar_buckets', pos: [-0.84, 0, 1.55], yaw: FACE.W, solid: [0.7, 0.36] },
      { id: 'old_laundry_drain', prop: 'cellar_drain', pos: [-2.6, 0, -0.2], yaw: 0 },
    ],
  },
  old_boiler: { // made up, until there are photographs. It lies under the chimney.
    rig: { ambient: 0x685c50, fogColor: 0x241a14, fogNear: 2.5, fogFar: 9 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_boiler', bounds: [-0.5, 3.15, -3.3, 2.15], height: 2.13, wall: 'plaster_rough', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' }],
    arches: [], windows: [],
    doors: [{ id: 'out', pos: [1.15, 0, 2.15], yaw: FACE.N, style: 'cellar', to: { space: 'old_cellar', door: 'deep' } }],
    spawns: {},
    lights: [
      { id: 'old_boiler_bulb', position: [1.5, 1.85, 0.4], color: 0xffd8a0, intensity: 1.0, radius: 4.2 }, { id: 'old_boiler_fire', position: [0.75, 0.45, -0.7], color: 0xff7c30, intensity: 0.9, radius: 1.8 },
    ],
    props: [
      { id: 'old_boiler_lamp', prop: 'ceiling_light', pos: [1.5, 2.13, 0.4], yaw: 0, opts: { on: true }, light: 'old_boiler_bulb' },
      { id: 'old_boiler_switch', prop: 'light_switch', pos: [1.8, 1.15, 2.148], yaw: FACE.N, opts: { on: true }, switches: ['old_boiler_lamp'] },
      { id: 'old_furnace', prop: 'cellar_boiler', pos: [-0.02, 0, -0.7], yaw: FACE.E, solid: [0.74, 0.9], opts: { on: true }, light: 'old_boiler_fire' },
      { id: 'old_tank', prop: 'cellar_tank', pos: [-0.1, 0, -2.0], yaw: FACE.E, solid: [0.72, 0.72] },
      { id: 'old_boiler_wood', prop: 'cellar_woodpile', pos: [2.9, 0, -0.9], yaw: FACE.W, solid: [2.0, 0.44] },
      { id: 'old_boiler_tools', prop: 'cellar_buckets', pos: [2.4, 0, -3.1], yaw: FACE.S, solid: [0.7, 0.36] },
    ],
  },
  old_storage: { // made up: preserves
    rig: { ambient: 0x68604c, fogColor: 0x241e14, fogNear: 2, fogFar: 7 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_storage', bounds: [-0.5, 1.75, 5.5, 7.5], height: 2.13, wall: 'cellar_wall', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' }],
    arches: [], windows: [],
    doors: [{ id: 'out', pos: [1.75, 0, 6.1], yaw: FACE.W, style: 'cellar', to: { space: 'old_cellar', door: 'storage' } }],
    spawns: {},
    lights: [{ id: 'old_storage_bulb', position: [0.6, 1.85, 6.4], color: 0xffd490, intensity: 0.95, radius: 3 }],
    props: [
      { id: 'old_storage_lamp', prop: 'ceiling_light', pos: [0.6, 2.13, 6.4], yaw: 0, opts: { on: true }, light: 'old_storage_bulb' },
      { id: 'old_storage_switch', prop: 'light_switch', pos: [1.748, 1.15, 6.75], yaw: FACE.W, opts: { on: true }, switches: ['old_storage_lamp'] },
      { id: 'old_jars', prop: 'cellar_rack', pos: [-0.32, 0, 6.5], yaw: FACE.E, solid: [1.8, 0.34], opts: { width: 1.8, depth: 0.34, seed: 21, kind: 'jars', wood: true } },
      { id: 'old_potatoes', prop: 'cellar_bin', pos: [0.75, 0, 7.24], yaw: FACE.N, solid: [1.0, 0.5] },
    ],
  },
  old_storage_b: { // made up: what is brought up once a year
    rig: { ambient: 0x605c54, fogColor: 0x201c18, fogNear: 2.5, fogFar: 8 }, eyeHeight: 1.55, tone: 'stairwell',
    rooms: [{ id: 'old_storage_b', bounds: [-0.5, 3.15, 7.65, 9.3], height: 2.13, wall: 'plaster_rough', floor: 'cellar_floor', ceiling: 'concrete_boards', step: 'tile' }],
    arches: [], windows: [],
    doors: [{ id: 'out', pos: [2.525, 0, 7.65], yaw: FACE.S, style: 'cellar', to: { space: 'old_cellar', door: 'storage_b' } }],
    spawns: {},
    lights: [{ id: 'old_storage_b_bulb', position: [1.4, 1.85, 8.4], color: 0xffd490, intensity: 0.9, radius: 3.6 }],
    props: [
      { id: 'old_storage_b_lamp', prop: 'ceiling_light', pos: [1.4, 2.13, 8.4], yaw: 0, opts: { on: true }, light: 'old_storage_b_bulb' },
      { id: 'old_storage_b_switch', prop: 'light_switch', pos: [1.95, 1.15, 7.652], yaw: FACE.S, opts: { on: true }, switches: ['old_storage_b_lamp'] },
      { id: 'old_boxes', prop: 'cellar_rack', pos: [0.6, 0, 9.07], yaw: FACE.N, solid: [1.9, 0.44], opts: { width: 1.9, seed: 31 } },
      { id: 'old_skis', prop: 'cellar_skis', pos: [1.95, 0, 9.298], yaw: FACE.N },
      { id: 'old_crates', prop: 'home_crates', pos: [-0.1, 0, 7.92], yaw: FACE.S, solid: [0.68, 0.44] },
    ],
  },
};

/** Where you wake up: on the sofa across from the fire. The first push of the stick stands you up. */
export const SEAT = { space: 'old_living', position: [-1.75, 1.02, -2.5], yaw: PI + 0.3, pitch: -0.08 };

/** Where you stand, and which way you look, after coming in through a door. */
export function doorSpawn(spaceId, doorId) {
  const d = LAYOUT[spaceId].doors.find((x) => x.id === doorId);
  if (!d) throw new Error(`No door ${spaceId}/${doorId}`);
  const [x, y, z] = d.pos, out = d.out ?? 0.75; // out: how far into the room, where there is less of it
  if (d.stand) return { pos: [d.stand[0], y, d.stand[1]], yaw: Math.atan2(x - d.stand[0], z - d.stand[1]) }; // beside whatever stands right in front of the door, with your back to it
  return { pos: [x + Math.sin(d.yaw) * out, y + (d.drop ?? 0), z + Math.cos(d.yaw) * out], yaw: d.yaw + PI };
}

/** World-space [minX, maxX, minZ, maxZ] of a prop's `solid` footprint, or null. */
export function propFootprint(p) {
  if (!p.solid) return null;
  const [w, d] = p.solid, c = Math.abs(Math.cos(p.yaw)), s = Math.abs(Math.sin(p.yaw));
  const hx = (w * c + d * s) / 2, hz = (w * s + d * c) / 2;
  return [p.pos[0] - hx, p.pos[0] + hx, p.pos[2] - hz, p.pos[2] + hz];
}
