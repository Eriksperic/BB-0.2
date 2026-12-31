// The fuse box in the cellar: what each fuse feeds. Three rows of nine, top left first, as they are in the box.
// A lamp is lit when its switch is on and its fuse is in; the two are kept apart. A fuse is saved as one more switch, true while it is in.
// What has a plug goes with the lamps of its room. The fire, the clocks and the laptop need no fuse, and the box hums by itself.

const PUMP = 'water pump', STOVE = 'stove', HEAT = 'heat pump', IMMERSION = 'immersion heater';
const fuse = (says, feeds = [], more = {}) => ({ says, feeds, ...more });

/** says: what is written by it (worn: hardly to be seen, struck: crossed out); feeds: ids of props that are dead without it; hushes: ids of props that only fall silent. */
export const FUSES = [
  fuse('kitchen fan, worktop light', ['old_range']), fuse('laundry, lights', ['old_laundry_lamp']), fuse(PUMP), fuse(STOVE), fuse(HEAT),
  fuse('hall, toilet, (worn away)', ['old_hall_bulb', 'old_hall_mirror', 'old_cloak_bulb', 'old_keypad', 'old_bath_bulb', 'old_living_lamp', 'old_uplight_a', 'old_uplight_b', 'old_lamp_table', 'old_living_sill', 'old_tv'], { worn: true }),
  fuse('stair, lights', ['old_stair_lamp', 'old_moon_lamp', 'old_long_lamp', 'old_nook_lamp', 'old_storage_lamp', 'old_storage_b_lamp']), fuse('immersion heater, fan'), fuse(IMMERSION),

  fuse('kitchen, corner room, lights', ['old_bulb', 'old_fridge', 'old_cupboard', 'old_dining_lamp', 'old_floor_lamp', 'old_short_fridge']), fuse('garage', ['old_garage_strip_n', 'old_garage_strip_s']), fuse(PUMP), fuse(STOVE), fuse(HEAT),
  fuse('bedrooms, lights', ['old_bedside_a', 'old_bedside_b', 'old_ceiling_spots', 'old_small_lamp', 'old_arm', 'old_speaker_l', 'old_drawing', 'old_keys', 'old_second_desk']),
  fuse('boiler room, lights', ['old_boiler_lamp']), fuse(IMMERSION), fuse(IMMERSION),

  fuse(''), fuse('laundry, sockets', ['old_washer', 'old_freezer']), fuse(PUMP), fuse(STOVE), fuse(HEAT), fuse('circulation pump', [], { hushes: ['old_furnace'] }), fuse('sauna'), fuse(IMMERSION), fuse(IMMERSION, [], { struck: true }),
];

/** The name of a fuse in the save, and of its part of the box: 'prop/part'. */
export const fuseKey = (i) => `old_meter/fuse_${i}`;

const by = (list) => new Map(FUSES.flatMap((f, i) => (f[list] ?? []).map((id) => [id, fuseKey(i)])));
const FEEDS = by('feeds'), HUSHES = by('hushes');

export const needsFuse = (id) => FEEDS.has(id);
/** Does this prop have power? What is on no fuse always has. `switches`: as in the save. */
export const powered = (id, switches) => !FEEDS.has(id) || switches[FEEDS.get(id)] !== false;
/** Is this prop silent for want of a fuse, whatever else it does? */
export const hushed = (id, switches) => HUSHES.has(id) && switches[HUSHES.get(id)] === false;
