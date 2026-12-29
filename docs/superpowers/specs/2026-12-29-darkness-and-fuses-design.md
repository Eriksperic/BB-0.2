# Darkness and the fuses

Status: **draft, not approved** (29 December 2026). "Owner" marks what the owner has asked for; everything else is proposed. Nothing is built.

## Why

With every lamp off the rooms are still fully readable, so the night outside never comes in. A house that can go dark makes everything after it more frightening, and the fuses let you make it dark yourself, one part at a time.

They belong together. Several lamps have no switch: the ones in the living room window, the cloakroom, the cellar stair. Only a fuse can put those out.

## What was found

Tried in the running game without changing the code, in four rooms, with the fire out too and, in the last two columns, the lights that belong to no lamp. The number is the average brightness of the picture, 0 to 255.

| Room | Lamps on | All off, today | A third of today's base light | A seventh |
| --- | --- | --- | --- | --- |
| Living room | 105 | 71 | 23 | 11 |
| Kitchen | 140 | 93 | 28 | 12 |
| Smaller bedroom | 77 | 40 | 14 | 7 |
| Cellar passage | 88 | 53 | 16 | 7 |

- At **a third**, furniture and doors can still be made out, and the windows become the brightest thing in the room. At **a seventh** you see the windows and little else.
- **No new light is needed.** The living room uses all 8 of its lights, but what keeps rooms readable is the even base light under the lamps. That can be turned down.
- The distance haze is pale in the bright rooms. It has to darken too, or far walls glow.
- Five lights belong to no lamp and never go out: the kitchen's strip, two spills into the hall, the hall light in the larger bedroom and the stair shaft in the cellar. (Two more, the bathroom window and the laptop's screen, are right to stay.)
- **A fault that is there today:** the ceiling lamp in the larger bedroom lights up but gives the room no light, because its strength is 0. It needs a real value before that room can go dark properly.

## As the player meets it

1. You wake on the sofa. All lamps are as they are today, and the house looks exactly as it does now.
2. Turning lamps off now matters. With the last one out, the room sinks over about a second into blue-grey dark, with the windows standing out.
3. In the cellar, each of the ten fuses in the box can be aimed at. The prompt says what it is for: "Unscrew: the kitchen".
4. You unscrew it. A small scrape, a clunk, and that part of the house is dead. The fuse lies on top of the box, and its hole is empty.
5. Upstairs the kitchen is dark and the fridge is silent. The switch clicks, and nothing happens.
6. Screw the fuse back in, and whatever was switched on comes back, including what you switched while the power was out.

Nothing is explained, and nothing frightening happens because of it.

## Rules

- **A lamp is lit when its switch is on and its fuse is in.** The two are kept apart. The switch plate shows the switch, never the fuse.
- **How dark a room is follows the lamps lit in it.** With the lamps that are on at the start, it is exactly as today.
- **It follows the room you are in**, and drifts as you walk, like eyes getting used to it. The kitchen and the hall, or the living room and the dining room, share one set of lights, so this keeps one of them dark while the other is lit.
- **Never quite black.** Doors and the fuse box can always be found, also at the lowest Brightness setting.
- **Not on any fuse:** the fire, the clocks, the meter's own faint hum, the laptop (battery), the moonlight in the windows.
- **The boiler** falls silent without its fuse. The glow in it stays.
- Pulled fuses are remembered like lamps and drawers: until you wake up again, not for good.
- The wolf still works in the dark. It is lit by the dining room's lamps, so without them it is mostly eyes, breath and noise.

## The ten fuses

The box already shows ten, and the line about it says "Ten fuses. One of them has my room written on it." The split is a guess:

| | | |
| --- | --- | --- |
| 1 Living room | 5 Bathroom | 8 Cellar stair, passage and under the stair |
| 2 Dining room | 6 Larger bedroom | 9 Garage and laundry room |
| 3 Kitchen | 7 "My room" (the smaller bedroom) | 10 Boiler room and both storage rooms |
| 4 Hall and cloakroom | | |

Number 8 puts out the light you are standing in. That is meant.

## The two modes

The fuses and the darkness are house, not story, so both are in both modes, marked `explore: true` where that applies. Only how dark it gets differs: **a third** in Exploration Mode, so that the house can still be looked at, and **a seventh** in Story Mode.

## Approaches

**Darkness**

1. **Recommended: turn down the base light and the haze, following the room you are in.** Costs nothing to draw. A dark room seen from a lit one looks a little too bright until you step into it.
2. A base light for each room. Correct from everywhere, but every surface in the game has to work it out, on a phone nobody has measured.
3. Darken the finished picture. Easiest, but windows and lit lamps go dark with it, and those are what should stand out.

**Fuses**

1. **Recommended: aim at each fuse in the box**, as with the drawers. No new screen or button. They are small, so they are made about a third larger and set further apart.
2. A close-up of the box, chosen with left and right. Easier to hit, but a new screen for one object. The fallback if aiming is awkward on the phone.
3. One main switch. Simple, but the whole house at once, and the owner asked for fuses that can be removed.

## Groundwork

- Which fuse feeds what is a list in `layout.js`; the rules get a file of their own, with tests that need no browser. `game.js` only asks "is this lit?".
- Everything that glows or hums asks that question: lamps, fridges, the boiler, screens, the coffee machine's light, and the reflection in the smaller bedroom's window.
- The five loose lights each follow a lamp.
- The save needs no new field and no new version: a fuse is one more switch.
- `isOn` goes on meaning the switch. The wolf has to ask about the lamp instead.

## Goals, non-goals, anti-goals

- **Goals:** a dark room you hesitate to walk into; pulling a fuse and going up to see what it did.
- **Not now:** a flashlight, fuses that blow by themselves, carrying fuses, a power cut as a scare, anything that comes because it is dark. All of them become easy or possible after this.
- **It has failed if:** you get lost and cannot find a door, the house looks different with its lamps on, or it only looks like a phone with the brightness down.

## Checking it

- Unit tests: switch and fuse in all four combinations, every lamp and machine on exactly one fuse or on the list of exceptions, saving and loading, old saves.
- Pictures of every room with the lamps on, before and after, are the same (the larger bedroom's ceiling lamp excepted).
- Playtest in both modes: pull a fuse, go up, try the switch, go back down in the dark, put it back. In Story Mode also the wolf with the dining room dead.
- On the owner's phone: is it too dark in daylight, and can each fuse be hit with the controller and with touch?

## For the owner to decide

1. **How dark in Exploration Mode?** Proposed: a third. The other choices are as dark as in Story Mode, or as bright as today.
2. **Is the split of the ten fuses right**, or is the real box different?

## Left to the builder

Exact levels and colour of the dark, the sounds of a fuse (generated, until there is a recording), wording, and how the fuses look.
