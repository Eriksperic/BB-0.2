# The House: notes for a new session

A first-person browser game in the style of a PlayStation 1 game. README.md has the controls, the commands and the main files. The reasons behind the design are in `docs/superpowers/specs/2026-12-13-ps1-house-design.md`, above all its last section, "Decided while building". The plan next to it is history: where it and the code disagree, the code is right.

## Status

- Live, playable and still being developed. No work is half done (27 December 2026). Suggest things freely, but build a new feature only when the owner has said yes.
- **The game is turning towards horror** (27 December 2026). Read `docs/superpowers/specs/2026-12-27-horror-direction-design.md` before anything else: it replaces much of the first design's tone.
- **There are two modes** (`game/js/story/modes.js`). The plain link is Exploration Mode: the house, lamps, drawers and notes, with no horror, no puzzles and no story. The notes you find and the short thoughts stay in it (owner). `?story` in the link is Story Mode, with everything else and a journal of its own. **A puzzle is only what moves the story forward or is tied in any way to game progress** (owner). Everything else that can be handled belongs in both modes, for example removable fuses for the fuse box in the cellar: give such items and events `explore: true`. They are left out of exploring unless they say so, so ask the owner when it is unclear which kind something is. Where a harmless thing later gets a part in the story, the thing stays in both modes and only that part is for the story. Later the title screen will offer both. `README.md` describes only the first, on purpose. Try both before pushing.
- **What there is of it, in Story Mode:** a dog whistle in the middle kitchen drawer, a page of things in the journal, and, once you have blown the whistle, a wolf at the dining room window. Once. The design's table "Later" says what comes next; being hurt needs something that can hurt you first.
- **There is no ending yet.** You wake on the sofa and explore. There will be one ending, the same whatever the player does on the way.
- **The first house has been removed.** The game began with another house, with a hallway that stretched, a mirror with a faceless figure, an evening and an ending in a bed. The last version with it is commit `0afd1c7`; look there for how those were done. Much of the first design document describes that house.
- **The ground outside is real** (`house/terrain.js`): heights and trees from laser scanning, turned into the coordinates of `outside.js`. It is the one thing not shaped by hand (owner). Never add to it where it is from: no address, place name, coordinates or map. The credit in README.md must stay. Level ground is kept round the house; flat and growing things are laid on the land (`settle`), buildings stand upright on it (`standing`).
- The front door, the porch door and the green cellar door are locked. What they are for is undecided.
- `game/js/story/fragments.js` holds the journal, with the rules for writing more at the top.
- The repository was renamed to `BB-0.2` (December 2026). The game is at https://eriksperic.github.io/BB-0.2/ and its title is still "The House". See "Renaming" below.
- GitHub Pages serves the default branch, `main` (renamed from `claude/friendly-cannon-qi47zz`, 27 December 2026), so **a push there goes live**. The other `claude/house-*` branches are old and already merged.
- The owner develops from an Android phone and plays with a Bluetooth controller. They judge feel on the phone, so explain changes in plain words and say what to look at.

## Next step and what is still to come

**Next step, suggested on 29 December 2026 and not yet approved:** darkness and the fuses together. With every lamp off the rooms are still fully readable, so a darker night would make everything after it more frightening, and pulling a fuse would put part of the house out. The fuses belong in both modes (see "A puzzle" above); what darkness does in Exploration Mode is for the owner to say. Start with a short design and get the owner's yes. The design document's table "Later" says what darkness needs (the living room already uses all 8 of its lights), and fuses need "the switch is on" to be separate from "the lamp is lit".

**Built** of what the owner asked for: the inventory, choices saved for good, a list of events for scares, creatures apart from their scares, two modes, and the first piece (whistle and wolf).

**Planned only, no code yet:** being hurt (something has to be able to hurt you first), walls that bend or breathe, the mirrored house, the upside-down house, the endless corridor, mouse-sized and chased, puzzles (using items on things, doors that unlock), more wolves, the one ending, choosing the mode on the title screen, and anything but a door moving you somewhere (mirrors, dreams, blackouts). Sizes and what was tried are in the design document's "The surreal parts". Something that hunts you indoors, and walking in the garden, are expensive whenever they are done.

## This repository is public

The house (`?room=old…` in the code) is modelled on private reference material. Never commit:

- scans, photos, or textures or screenshots made from them
- addresses, place names, or map images
- faces, readable papers, or brand names seen in the reference material
- links to or names of private files and documents

Two exceptions the owner has agreed to. The terrain and trees in `game/js/house/terrain.js` are real data: the owner was told that the house could in principle be found from them, and chose to publish (27 December 2026). That covers those heights and trees and nothing more. The other is sound: the owner has agreed to publish the recordings in `game/assets/sounds/` (a fridge, a clock and a lamp button). Ask before adding others, and never commit an original recording or its metadata.

Every shape and texture in the game is made by hand in code, and stays that way. The pictures in the frames are deliberately anonymous. The same rules cover commit messages, comments and pull requests.

A second, private game set in the same house is made elsewhere. Its material does not belong here.

## Decided by the owner

- No background noise: a room where nothing is running is silent. Hiss in a hum makes it sound like a radio.
- Sounds fade evenly with distance, not steeply as in reality. The small fridge in the dining room is meant to be heard all through the living room.
- No music, only things that hum. Hums must not sound like synth tones, and not every room should hum.
- The game never explains who you are.
- You start in the living room.
- Two modes, Exploration and Story, in one game and not in two copies of it.
- What the player does (blowing the whistle or not) may change what happens later. The ending is the same.
- Vertex jitter stays at 1 by default and can be changed in the settings.
- It must work with a controller in Android Chrome, with touch as the fallback.

## Ideas suggested, none chosen or built

The owner has since chosen horror; see the design document named under Status. These are older ideas, from before that:

1. A light in one window on the title screen, in a different room each time you come back
2. The locked front door as the goal: finding the key, or deciding not to leave
3. The cellar changes the house: one small thing is different each time you come back up
4. An ending in the big bed: you lie down, and wake on the sofa again
5. Going out into the moonlit garden, much of which already exists
6. Night sounds: wind in the trees, the house creaking, the fire ticking
7. Vertex jitter that grows when something is wrong

## Renaming

- **The game's title, "The House",** is in `index.html`, `game/index.html`, `game/manifest.webmanifest`, `game/js/ui/screens.js` (twice) and `README.md`. The title screen has its own pixel font, so check that a new title fits on a phone.
- **The repository's name** can only be changed by the owner, in GitHub under Settings, General. Pages then moves to a new address and the old one stops working. Afterwards update the Play link in `README.md`, the name in `package.json` and `package-lock.json`, and this file. Keep the name discreet: it must not point to where the real house is.
- **Leave the save names alone** (`the-house/home`, `the-house/story`, `the-house.settings`; `the-house/save` belonged to the first house and must not be used for anything else). Players never see them, and changing them erases journals and settings. They belong to the web address before the first slash, so they survive a new repository name.

## Before pushing

Run `npm test`, `node tools/playtest.mjs` and `node tools/ui-check.mjs`. Run `node tools/audio-check.mjs` too if sound changed. The browser checks need Playwright and take several minutes. After pushing, open the live page and check that it has the change.

One unit test, "update() does not allocate", counts memory and now and then fails on a single prop without any change to the code (2 of the last 8 runs or so). Run it again: a real problem fails every time.

## Where things are

- `game/js/house/layout.js` is the source of truth for every position: metres, +X east, +Z south, +Y up. "North" is north on the plan, not on a compass.
- The ids in the house start with `old`, because it began as "the other kitchen". Its rooms are `old`, `old_living`, `old_bath`, `old_bedroom`, `old_small` and `old_cellar`.
- Its objects are in `game/js/props/old.js` and `home.js`, their surfaces in `game/js/ps1/art-old.js` and `art-home.js`. The garden is in `game/js/house/outside.js` and `outbuildings.js`.
- Sounds are made in code, in `game/js/audio/`, except the recorded ones listed in `recordings.js`. A recording replaces the generated sample with the same key, which is the fallback if the file is missing. The recorded lamp button is on the wall switches in the current house except the bathroom's and the smaller bedroom's; the floor lamp and bedside lamps keep the generated click.
- **Adding things:** an item is an entry in `story/items.js` (words, picture, the prop that shows it) and an action `prop/part` made with `takeable()`. Something that happens by itself is an event in the list in `story/events.js`, with a file of its own like `wolf-at-window.js`. A creature is a prop in `props/creatures.js`, and knows nothing about when it is used. `game.js` should not need to change for any of them.
- **The save has two kinds of memory** (`story/state.js`): `items` and `facts` are for good, and anything that may matter later belongs there; `switches` and `flags` are until you wake up again. New fields may be added, but never change `VERSION` or the names in `modes.js`.
- The three drawers in the kitchen sideboard open and close one by one. In Story Mode the whistle lies in the middle one; the others are empty. The owner plans to record their sound (`drawer_out` and `drawer_in`); until then it is generated. A part of a prop can be used on its own: give it a name in the prop's `parts`, a state of the same name, and an action called `prop/part` in `interactions.js`.
- `game/dev/*.html` shows one prop, room, texture, screen or sound at a time.

## Easy to get wrong

- Vertex jitter moves every corner a little. Flat things lying on the floor need the rug treatment (a polygon offset) or the floor shows through them, and walls must run behind the trim by `TUCK` or gaps open. Look at new geometry with jitter at 4 as well.
- The lamps of a room stop at its walls. What stands outside a window needs a light of its own, as the wolf has.
- Seen from outside, the house is a separate model from the rooms. A changed window or door has to be changed in both.

## Known leftovers

- Fix before the next scare: an event whose `stop()` throws is caught only when the event ends by itself, not when `game.js` ends it (leaving the room or returning to the title).
- Small things from the last review, left as they are: moving left on the journal's Notes tab may jump to the newest note (not confirmed), the wolf scare makes a few small objects every frame, and two tests repeat the code's numbers instead of testing what they do.
- The bathroom door has a round knob; it should be a brass lever. All the older doors share one handle.
- The tall floor lamp in the dining room is made up: a thin black stem and a pale shade. The owner meant to send a picture of the real one, but it never arrived.
- Nothing has been measured on the owner's phone. The living room, dining room and title screen draw the most, so ask about those if something stutters.
- The smaller bedroom is invented, and its far end reaches further than the outside of the house does.
- The dining room and the larger bedroom come from photos only, so sizes there are estimates. The owner plans to scan the whole house again, which will settle them.
