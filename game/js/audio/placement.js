// Which layout props make a sound, and how strongly. The caller may ignore this and place emitters by hand.
import { LAYOUT } from '../house/layout.js';

// Bulbs make no sound. A hum means something when you walk out of a quiet room towards it.
// rise: metres from the prop's origin to where the sound comes out.
const PROP_SOUND = {
  old_fridge: { kind: 'fridge', volume: 0.7, reach: 7, rise: 0.5 },
  home_short_fridge: { kind: 'small_fridge', volume: 0.5, reach: 10, rise: 0.4 }, // heard all through the living room too
  home_meter: { kind: 'fluorescent', volume: 0.4, reach: 2.6, rise: 0 }, // the one thing awake down there
  cellar_boiler: { kind: 'fridge', volume: 0.6, reach: 7, rise: 0.6 }, // a big slow machine that starts and stops by itself
  old_clock: { kind: 'clock', volume: 0.8, reach: 5, rise: 0 },
  home_door_clock: { kind: 'quartz_clock', volume: 0.8, reach: 3, rise: 0 },
  faucet: { kind: 'faucet', volume: 1, reach: 8, rise: 0 },
};
const BY_ID = { old_tap: { reach: 5 } };
/** Ready-made arguments for addEmitter, one per sounding prop; ids are `space/propId`. */
export function houseEmitters(layout = LAYOUT) {
  const list = [];
  for (const [space, { props }] of Object.entries(layout)) {
    for (const p of props) {
      const s = PROP_SOUND[p.prop];
      if (!s) continue;
      const { kind, volume, reach } = { ...s, ...BY_ID[p.id] };
      list.push({ id: `${space}/${p.id}`, kind, space, position: [p.pos[0], p.pos[1] + s.rise, p.pos[2]], on: p.opts?.on ?? true, volume, reach });
    }
  }
  return list;
}
