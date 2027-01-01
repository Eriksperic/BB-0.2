// What happens when you touch things. Each entry: { verb, label, run, range?, priority?, when?, slides? }.
// `when(g)`: false while it cannot be used at all. `slides`: it can be aimed at anywhere along the way it moves.
// `verb`/`label` may be functions of the game, so the prompt always says what will really happen.
import { FUSES, fuseKey } from '../house/fuses.js';
import { lookCloser } from '../closer.js';
import { drinkWater } from './drink-water.js';
import { LINES } from './fragments.js';

const onOff = (id) => (g) => (g.isOn(id) ? 'Turn off' : 'Turn on');
const look = (label, fragment, extra = {}) => ({ verb: 'Look at', label, run: (g) => g.notice(fragment), ...extra });

/** A thought that is not worth writing down. */
const remark = (label, line, extra = {}) => ({ verb: 'Look at', label, priority: -0.1, run: (g) => g.say(line), ...extra });

/** The same, with another thought for when none of `ids` is lit, or it has no power. */
const remarkBy = (ids, label, line, dark, extra) => ({ ...remark(label, line, extra), run: (g) => g.say(ids.some((id) => g.isLit(id)) ? line : dark) });

/** Something with its own on/off control. `after(g, on)` may add a line. */
const appliance = (id, label, sounds, after) => ({
  verb: onOff(id), label,
  run: async (g) => {
    const on = !g.isOn(id);
    g.audio.play(typeof sounds === 'string' ? sounds : on ? sounds[0] : sounds[1], { position: g.worldPos(id) });
    g.setOn(id, on);
    await after?.(g, on);
  },
});

const tap = (id) => appliance(id, 'the tap', 'faucet_squeak', async (g, on) => {
  if (on) return;
  g.audio.duck(0.95, 3.2); // for a moment, so does everything else
  await g.wait(1.4);
  if (g.isOn(id)) return; // turned on again meanwhile
  g.say(LINES.faucetOff);
});

const LAMP = ['lamp_on', 'lamp_off']; // the recorded button: the wall switches for the ceiling lamps, but not in the bathroom or the smaller bedroom

/**
 * One drawer of a piece of furniture, by 'prop/part'. The slide takes as long as its sound. `item` and `name`: something
 * lying in it, which is offered before the drawer can be shut again, because it is easily overlooked from where you stand.
 */
const drawer = (id, item = null, name = '') => {
  const holds = (g) => item && g.isOpen(id) && g.lies(item);
  return {
    verb: (g) => (holds(g) ? 'Take' : g.isOpen(id) ? 'Close' : 'Open'), label: (g) => (holds(g) ? name : 'the drawer'), priority: 0.1, slides: true,
    run: (g) => { if (holds(g)) return g.take(item); const open = !g.isOpen(id); g.audio.play(open ? 'drawer_out' : 'drawer_in', { position: g.worldPos(id) }); g.setOpen(id, open, 0.85); },
  };
};

/** The door of a closet, by 'prop/part'. Most of them are held shut by a magnet. */
const closetDoor = (id, [out, shut] = ['magnet_open', 'magnet_shut']) => ({
  verb: (g) => (g.isOpen(id) ? 'Close' : 'Open'), label: 'the closet', priority: 0.05, slides: true,
  run: (g) => { const open = !g.isOpen(id); g.audio.play(open ? out : shut, { position: g.worldPos(id), volume: 0.7 }); g.setOpen(id, open, open ? 0.8 : 0.5); },
});

/** Something lying in an open drawer, or anywhere else, that can be carried. */
const takeable = (id, label, within) => ({ verb: 'Take', label, priority: 0.3, when: (g) => g.lies(id) && g.isOpen(within), run: (g) => g.take(id) });

const lightSwitch = (label, id, [on, off] = ['switch', 'switch']) => ({
  verb: (g) => (g.isOn(id) ? 'Switch off' : 'Switch on'), label, priority: 0.5,
  run: (g) => { g.audio.play(g.isOn(id) ? off : on, { position: g.worldPos(id) }); g.flip(id); },
});

/** The fuse box, from close by: any fuse out of its hole and onto the ledge, and back. */
const fuseBox = (g) => {
  const isOut = (i) => g.isOpen(fuseKey(i));
  return lookCloser(g, 'old_meter', {
    labels: FUSES.map(({ says, worn, struck }) => ({ text: says, worn, struck })), isOut, verb: (i) => (isOut(i) ? 'Screw in' : 'Unscrew'),
    act: (i) => { const out = !isOut(i); g.audio.play(out ? 'fuse_out' : 'fuse_in', { position: g.worldPos(fuseKey(i)) }); g.input.rumble(0.2, 60); g.setFuse(i, !out); },
    near: (on) => g.prop('old_meter').userData.set('writing', !on),
  });
};

/** Keyed by the prop ids in layout.js. */
export const PROP_ACTIONS = {
  old_table: look('the table', 'old_kitchen'),
  old_coats: look('the coats', 'old_coats'),
  old_tap: { ...tap('old_tap'), priority: 0.5, range: 2.1 },
  old_glass: { verb: 'Drink', label: 'a glass of water', priority: 0.5, range: 2.1, run: drinkWater },
  old_switch: lightSwitch('the light', 'old_bulb', LAMP),
  old_fridge: remarkBy(['old_fridge'], 'the fridge', 'It hums a note I know.', 'Quiet. I still know the note.'),
  old_clock: remark('the clock', 'Thirteen to four. It has been that for a while.', { priority: 0.4 }),
  old_cat: remark('the cat', 'I think it was facing the other way.', { priority: 0.5 }),
  old_poster: remark('the poster', 'I was never there. I remember how loud it was.'),
  old_sideboard: remark('the screen', 'It is off. It is still warm.'),
  'old_sideboard/drawer_0': drawer('old_sideboard/drawer_0'), 'old_sideboard/drawer_1': drawer('old_sideboard/drawer_1', 'dog_whistle', 'the whistle'), 'old_sideboard/drawer_2': drawer('old_sideboard/drawer_2'),
  'old_sideboard/whistle': takeable('dog_whistle', 'the whistle', 'old_sideboard/drawer_1'),
  old_pantry: remark('the shelves', 'Enough for a long winter.'),
  old_chair_b: remark('the jacket', 'Somebody will be back for it.'),
  old_portrait_b: remark('the portraits', 'Three portraits. Nobody has sat down for them yet.'),
  old_dark_chair: remark('the chair', 'This one is older than the house.', { priority: -0.2 }),
  old_dresser: remark('the dresser', 'Eleven drawers. I open the one with the keys in it, first try.'),
  old_round_mirror: remark('the mirror', 'The hall is in it, all the way down. It takes a moment to notice me.', { priority: 0.3 }),
  old_oval: remark('the small picture', 'Too dark to see who it is. They are looking this way.', { priority: 0.4 }),
  old_hall_mirror: remarkBy(['old_hall_mirror'], 'the mirror', 'Somebody has left both lamps on, for whoever comes home last.', 'Both lamps are out. Then everybody is home.', { priority: 0.2 }),
  old_extinguisher: remark('the extinguisher', 'Checked every year. The last tag is from next year.', { priority: 0.2 }),
  old_keypad: remark('the alarm', 'Four numbers. My fingers know them. I do not.', { priority: 0.4 }),
  old_baskets: remark('the baskets', 'One inside the other inside the other.'),
  old_hall_switch: lightSwitch('the light', 'old_hall_bulb', LAMP),

  old_fire: { ...look('the fire', 'old_fire'), range: 2.3 },
  old_sofa: remark('the sofa', 'Five cushions and a roll. Room for everyone, if everyone was here.'),
  old_armchair: remark('the armchair', 'It is still turning a little.'),
  old_tv: remarkBy(['old_living_lamp', 'old_uplight_a', 'old_lamp_table', 'old_living_sill'], 'the screen', 'Off. The whole room is in the glass, and the lamps are lit in there too.', 'Off. The whole room is in the glass, and it is darker in there.'),
  old_corner_desk: remark('the boxes', 'One orange, one blue. Put down here for now, some time ago.', { priority: 0.1 }),
  old_coffee_table: remark('the table', 'A lantern with a candle in it. The candle has never been any shorter.', { priority: -0.2 }),
  old_logs: remark('the firewood', 'Birch. Somebody split it, and stacked it, and meant to stay.', { priority: 0.2 }),
  old_plaque_b: remark('the candle', 'It has never been lit. It smells as if it has.', { priority: 0.3 }),
  old_picture: remark('the picture', 'A small picture, and a lot of white around it. Whoever hung it wanted the white.', { priority: 0.3 }),
  old_inner_sill: remark('the little window', 'A window from one room into another. Someone in there could see if you were asleep.', { priority: 0.3 }),
  old_living_switch: lightSwitch('the light', 'old_living_lamp', LAMP),
  old_porch_door: remark('the porch door', 'Locked. The glass is cold.'),
  old_low_shelf: remarkBy(['old_dining_lamp', 'old_floor_lamp'], 'the photographs', 'Frames, side by side. The lamp is in all of them, just where the faces are.', 'Frames, side by side. It is too dark to see who is missing.', { priority: 0.1 }),
  old_short_fridge: remarkBy(['old_short_fridge'], 'the radio', 'It is off. The fridge under it has kept it a little warm.', 'It is off. So is the fridge under it. I turn the knob anyway.', { priority: 0.1 }),
  old_dining_table: look('the table', 'old_dining'),
  old_floor_lamp: appliance('old_floor_lamp', 'the lamp', 'switch'),
  old_dining_switch: lightSwitch('the light', 'old_dining_lamp', LAMP),

  old_tub: remark('the bath', 'Pale blue, and dry. There is a warm patch where you would lean your back.'),
  old_bath_mirror: remark('the cabinet', 'The mirror shows the door behind me. It shows it open.', { priority: 0.3 }),
  old_bath_sill: remark('the flowers', 'Cloth and plastic. The earth in the pot is damp.', { priority: -0.35, range: 1.9 }),
  old_bath_switch: lightSwitch('the light', 'old_bath_bulb'),

  old_double_bed: look('the bed', 'old_bed'),
  old_blind_s: remark('the blind', 'Yellow stars on dark blue. I used to know how many.', { range: 2.4 }),
  old_blind_e: remark('the blind', 'It is always the middle of the night in here.', { priority: 0.1 }),
  old_chest_white: remark('the red horse', 'The paint is worn off its back, where a small hand would hold it.'),
  old_clothes: remark('the clothes', 'Everything here has been worn by somebody my size.'),
  old_brown_door: remark('the brown door', 'They put the wardrobe in front of it. It opens inwards.', { priority: 0.2 }),
  old_demijohn: remark('the flowers', 'Magnolias. They have been about to open for as long as I have been here.'),
  old_bedside_a: appliance('old_bedside_a', 'the lamp', 'switch'),
  old_bedside_b: appliance('old_bedside_b', 'the lamp', 'switch'),
  old_bedroom_switch: lightSwitch('the light', 'old_ceiling_spots', LAMP),

  old_drawing: look('the drawing', 'old_small', { priority: 0.2 }),
  old_laptop: remark('the laptop', 'The list goes on for a long way. Nothing is playing. It thinks something is.', { priority: 0.2 }),
  old_keys: remark('the keys', 'One of them is worn more than the others. I can hear which one.', { priority: 0.1 }),
  old_mic: remark('the microphone', 'It is on. It has been listening to an empty chair.'),
  old_cactus: remark('the cactus', 'It has grown toward the room, not toward the window.'),
  old_chest_drawers: remark('the drawers', 'The two small ones at the top were for things that mattered.'),
  old_owl: remark('the painting', 'An owl, woken too early. Whoever painted it knew how that feels.', { priority: 0.1 }),
  old_steel_bed: remark('the bed', 'Lie on your back, and the men on the moon go round and round the room.'),
  old_second_desk: remark('the other desk', 'The screen is off. In it there is a room with somebody standing in it.'),
  old_arm: appliance('old_arm', 'the lamp', 'switch'),
  'old_white_closet/door': closetDoor('old_white_closet/door', ['door_open', 'door_close']),
  'old_closet_1/door': closetDoor('old_closet_1/door'), 'old_closet_2/door': closetDoor('old_closet_2/door'),
  old_small_switch: lightSwitch('the light', 'old_small_lamp'),

  old_meter: { verb: 'Look closer at', label: 'the fuses', range: 2.2, run: fuseBox },
  old_shoe_shelf: remark('the shoes', 'All sizes. They get bigger towards the top.'),
  old_bottles: remark('the bottles', 'Blackcurrant, it says. The year has been rubbed out.'),
  old_boots: remark('the boots', 'Wet. It has not rained.'),
  old_buckets: remark('the buckets', 'One of them is for the drip. I have never found the drip.'),
  old_long_switch: lightSwitch('the light', 'old_long_lamp', LAMP),

  old_garage_switch: lightSwitch('the light', 'old_garage_strip_n', LAMP),
  old_garage_doors: remark('the garage doors', 'Barred. The air that comes in under them is from outside.'),
  old_garage_window: remark('the window', 'Ribbed glass, level with the grass.', { range: 2.4 }),
  old_workbench: remark('the workbench', 'Everything on it was put down for a minute.', { range: 2.1 }),
  old_garage_shelves: remark('the shelves', 'Boxes. What it says on them is not what is in them.'),
  old_garage_rack: remark('the shelves', 'The same box, four times. Only one of them is taped shut.'),
  old_paint: remark('the tins', 'Every colour the rooms upstairs have ever been.'),
  old_workwear: remark('the working clothes', 'Six coats. The one on the end is still warm at the collar.'),
  old_locker_a: remark('the locker', 'It is not locked. It is only heavy.'),
  old_locker_b: remark('the locker', 'The same as the other one. Something in it leans on the door.'),
  old_tyres: remark('the tyres', 'Three winter tyres. The basket is from a shop that closed.'),
  old_snow_thrower: remark('the snow thrower', 'Full tank. It has been a long time since there was that much snow.'),
  old_trestle: remark('the toolbox', 'All of it in its place, apart from the hammer.'),
  old_hose: remark('the hose', 'It has been rolled up by somebody who cared how.'),

  old_washer: remarkBy(['old_washer'], 'the washing machine', 'Finished. The drum is still turning, if you do not look straight at it.', 'No light on it. The drum is still turning, if you do not look straight at it.'),
  old_laundry_sink: remark('the sink', 'A bar of soap, worn to the shape of a hand.', { priority: 0.1 }),
  old_freezer: remark('the freezer', 'Berries, bread, and a birthday cake with one slice gone.'),
  old_washing: remark('the sheets', 'Dry a long time ago. Nobody has come down for them.', { priority: 0.1 }),
  old_laundry_shelf: remark('the shelves', 'One basket for everybody. One more than I can count.'),
  old_laundry_switch: lightSwitch('the light', 'old_laundry_lamp', LAMP),

  old_furnace: { ...remark('the boiler'), run: (g) => g.say(g.isSilent('old_furnace') ? 'It has stopped thinking. The fire has not noticed.' : 'It ticks when it is thinking of stopping.') },
  old_tank: remark('the tank', 'Warm, like the side of a large animal.'),
  old_boiler_wood: remark('the firewood', 'Enough for the winter. The pile upstairs came from here.'),
  old_boiler_switch: lightSwitch('the light', 'old_boiler_lamp', LAMP),

  old_jars: remark('the jars', 'Plums, beetroot, something golden. The years on the lids go on past this one.'),
  old_potatoes: remark('the potatoes', 'They have started to grow towards the door.'),
  old_storage_switch: lightSwitch('the light', 'old_storage_lamp', LAMP),
  old_boxes: remark('the boxes', 'Christmas. All of these are Christmas.'),
  old_skis: remark('the skis', 'Two pairs and a sledge. The small tracks always came home first.'),
  old_crates: remark('the crates', 'They are only here because they were here.'),
  old_storage_b_switch: lightSwitch('the light', 'old_storage_b_lamp', LAMP),

  old_nook_lamp: appliance('old_nook_lamp', 'the lamp', 'switch'),
  old_inner_tubes: remark('the inner tubes', 'For bicycles nobody has now.'),
  old_canisters: remark('the canisters', 'Empty. Someone has written nothing on both of them.'),

  old_ball: remark('the silver ball', 'The whole kitchen is in it. I am not.', { priority: 0.3 }),
};

export const WINDOW_ACTIONS = {
  garden: { verb: 'Look', label: 'outside', range: 1.7, run: (g) => g.notice('forest') },
  porch: { verb: 'Look', label: 'outside', range: 1.7, when: (g) => !g.events.running, run: (g) => g.say('Three chairs. The apple tree. Nobody has swept.') },
  road: { verb: 'Look', label: 'outside', range: 1.7, run: (g) => g.say('The road. Nobody drives on it at this hour.') },
  steps: { verb: 'Look', label: 'outside', range: 1.9, run: (g) => g.say('The front steps, from above. Nobody is standing on them.') },
  forest: { verb: 'Look', label: 'outside', range: 1.7, run: (g) => g.notice('forest') },
};

/** Lines said on the way through particular doors, the first time. */
export const DOOR_LINES = {
  'old/cellar': (g) => g.say('It smells of stone, and apples.'),
};
