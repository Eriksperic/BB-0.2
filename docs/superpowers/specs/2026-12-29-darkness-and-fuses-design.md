# Darkness and the fuses

Status: **approved** by the owner on 29 December 2026, with the changes marked "owner" below. Plan: `docs/superpowers/plans/2026-12-29-darkness-and-fuses.md`.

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
- The ceiling lamp in the larger bedroom lit up but gave the room no light, because its strength was 0. Mended on its own, 29 December.

## As the player meets it

1. You wake on the sofa. All lamps are as they are today, and the house looks exactly as it does now.
2. Turning lamps off now matters. With the last one out, the room sinks over about a second into blue-grey dark, with the windows standing out.
3. In the cellar you look closer at the box (see the end), and choose one of its 27 fuses.
4. You unscrew it. A small scrape, a clunk, and that part of the house is dead. The fuse stands on the ledge under the box, and its hole is empty. Either place can be aimed at to screw it back in.
5. Upstairs the kitchen is dark and the fridge is silent. The switch clicks, and nothing happens.
6. Screw the fuse back in, and whatever was switched on comes back, including what you switched while the power was out.

Nothing is explained, and nothing frightening happens because of it.

## Rules

- **A lamp is lit when its switch is on and its fuse is in.** The two are kept apart. The switch plate shows the switch, never the fuse.
- **How dark a room is follows the lamps lit in it.** With the lamps that are on at the start, it is exactly as today.
- **Each room has a darkness of its own**, also where rooms share one set of lights.
- **Eyes get used to it** (owner). In a dark room you see little at first, and more after a few seconds. In a lit room your eyes are used to the light, so a dark room seen from there is darker than it is once you stand in it (owner).
- **Light falls through an open doorway** into a darker room (owner, 30 December). Without it a dark room looked like a black wall. Between two lit rooms nothing is added, so they look as before.
- **The night outside sinks too** (owner), or the garden seems to glow behind a dark room. Only as your eyes get used to the dark: from a lit room it is as before.
- **Never quite black once you are used to it.** Doors and the fuse box can always be found, also at the lowest Brightness setting.
- **Not on any fuse:** the fire, the clocks, the meter's own faint hum, the laptop (battery), the moonlight in the windows.
- **The boiler** falls silent without its fuse. The glow in it stays.
- Pulled fuses are remembered like lamps and drawers: until you wake up again, not for good.
- Both modes are equally dark (owner).
- The wolf still works in the dark. It is lit by the dining room's lamps, so without them it is mostly eyes, breath and noise.

## The fuses

From the owner's photographs: three rows of nine, porcelain, written on by hand. In the game the writing is only strokes; the prompt says what it means, in English. Fuses for things that take three phases come in threes, one under the other.

| | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Top | Kitchen fan, worktop light | Laundry, lights | Water pump | Stove | Heat pump | Hall, toilet, and something worn away | Stair, lights | Immersion heater, fan | Immersion heater |
| Middle | Kitchen and corner room, lights | Garage | Water pump | Stove | Heat pump | Bedrooms, lights | Boiler room, lights | Immersion heater | Immersion heater |
| Bottom | Nothing written | Laundry, sockets | Water pump | Stove | Heat pump | Circulation pump | Sauna | Immersion heater | Crossed out |

Guessed:

- **The corner room** is the dining room, which shares a wall with the kitchen.
- **The worn-away word** by the hall and the toilet is the living room, which is on no other fuse. It also has the cloakroom.
- **The stair** has the whole passage down there, the room under the stair and the two storage rooms.
- What has a plug goes with the lamps of its room, apart from the laundry's. The coffee machine goes with the worktop.
- **The circulation pump** is what is heard from the boiler.

The rest (stove, pumps, heaters, sauna, the one with nothing written) can be unscrewed, and nothing is seen to happen.

## The two modes

The fuses and the darkness are house, not story, so they are in both, and equally dark (owner).

## Approaches

**Darkness**

1. Turn down the base light and the haze, following the room you are in. A dark room seen from a lit one looks too bright, which the owner did not want.
2. **Chosen: a base light for each room**, and eyes that get used to the dark. Every object already belongs to a room, so each room simply hands its own base light to what is in it, and nothing more has to be worked out while drawing.
3. Darken the finished picture. Easiest, but windows and lit lamps go dark with it, and those are what should stand out.

**Fuses**

1. **Chosen: aim at each fuse in the box**, as with the drawers. No new screen or button. They are small, so they are made about a third larger and set further apart.
2. A close-up of the box, chosen with left and right. Easier to hit, but a new screen for one object. Kept for later (owner), if aiming is awkward on the phone.
3. One main switch. Simple, but the whole house at once, and the owner asked for fuses that can be removed.

## Groundwork

- Which fuse feeds what is a list in `layout.js`; the rules get a file of their own, with tests that need no browser. `game.js` only asks "is this lit?".
- Everything that glows or hums asks that question: lamps, fridges, the boiler, screens, the coffee machine's light, and the reflection in the smaller bedroom's window.
- The five loose lights each follow a room or a lamp.
- **The limit of eight lights is gone** (owner). It was a choice from the first version: every corner of every shape worked out all eight, lit or not. Now only those that are lit cost anything, and there may be sixteen.
- The save needs no new field and no new version: a fuse is one more switch.
- `isOn` goes on meaning the switch. The wolf has to ask about the lamp instead.

## Goals, non-goals, anti-goals

- **Goals:** a dark room you hesitate to walk into; pulling a fuse and going up to see what it did.
- **Not now:** a flashlight, fuses that blow by themselves, carrying fuses, a power cut as a scare, anything that comes because it is dark. All of them become easy or possible after this.
- **It has failed if:** you get lost and cannot find a door, the house looks different with its lamps on, or it only looks like a phone with the brightness down.

## Checking it

- Unit tests: switch and fuse in all four combinations, every lamp and machine on at most one fuse or on the list of exceptions, saving and loading, old saves.
- Pictures of every room with the lamps on, before and after, are the same .
- Playtest in both modes: pull a fuse, go up, try the switch, go back down in the dark, put it back. In Story Mode also the wolf with the dining room dead.
- On the owner's phone: is it too dark in daylight, and can each fuse be hit with the controller and with touch?

## Left to the builder

Exact levels and colour of the dark, the sounds of a fuse (generated, until there is a recording), wording, and how the fuses look.

## Looking closer at the box

Asked for by the owner on 31 December 2026, because aiming at one fuse at a time felt like looking through a keyhole. It replaces aiming at each fuse.

- One prompt at the box. The view glides up to it, and all 27 labels are seen at once. It is the real box, and the world goes on: the fuse is seen to turn and land on the ledge, and the light to go.
- With a finger you tap the fuse or its words. With a controller or keys a ring goes from fuse to fuse. Back returns you to where you stood.
- The words are written straight on the metal, in the game's clear font, not in handwriting and not over scribbles (owner). The picture is too coarse to draw them in it, so they are laid over it, one word on each line. From a distance there are faint lines in their place, never both.
- In the dark the words sink to a dim grey, but can still be read. The label of a fuse that is out fades.
- The box is a little wider than before, to make room for the words.
