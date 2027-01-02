# The House: notes for a new session

A first-person browser game in the style of a PlayStation 1 game, with a house modelled on a real one. It is live and playable, and turning towards horror. README.md has the controls. "(owner)" marks what the owner has decided: do not change it without asking. Suggest things freely, but build a new feature only when the owner has said yes.

## Working with the owner

- They develop from an Android phone, play with a Bluetooth controller, and judge feel on the phone. Explain in plain words, and say what to look at.
- Whenever something is live or ready to try, give **both links** (owner):
  - Exploration Mode: https://eriksperic.github.io/BB-0.2/
  - Story Mode: https://eriksperic.github.io/BB-0.2/?story
- `main` is served by GitHub Pages: **a push there goes live**. The owner is the only one working on this.
- **Cosmetic and smaller changes**, which change nothing in the architecture: straight to `main`, with a short, clear message, and push without asking (owner).
- **Larger features, refactorings and experiments:** on a branch named after what is built, such as `claude/cellar-rooms`, instead of the automatic name. They may be created and pushed without asking. Ask before merging into `main` (owner). When it is unclear which a change is, ask.

## Working quickly, and with few tokens

Many source lines are very long, and whole files are large. Search with a tool below, or `grep … | cut -c1-200`, and read parts of files.

| Need | Command |
| --- | --- |
| Where is a thing: place, code, action, lamp, fuse | `node tools/where.mjs old_tv` |
| See rooms, all on one sheet (about 6 s) | `node tools/look.mjs living dining --dark` (`--off`, `--fuse`, `--after`, `--jitter 4`, `--phone`, `--use old_meter`) |
| Did the look change by accident | `node tools/look.mjs all --compare main` |
| Check while working | `node tools/check.mjs unit`, or with parts of the playtest: `node tools/check.mjs fuses wolf` |
| **Before a push: everything** (about 4 min, installs what it needs) | `node tools/check.mjs` |
| After a push to `main`: is it live | `node tools/live.mjs` |
| Let the owner try a branch on the phone | `https://rawcdn.githack.com/Eriksperic/BB-0.2/<full commit id>/game/index.html` (works, and has saves of its own) |

- Do not write a new script for pictures: add a view or an option to `look.mjs`.
- For a small change this file is enough. Read a design in `docs/superpowers/specs/` only when working on what it is about. The files in `docs/superpowers/plans/` are history: never needed.
- For a feature: one message with a short design and the questions that matter. The owner's yes to it is a yes to build it, so do not stop a second time for a plan. Keep the design as one short document, and put what was decided in it.
- `?debug` gives `window.game`, `?room=old_cellar` starts in that room, `?fps` shows how the phone keeps up. `game/dev/*.html` shows one prop, texture, screen or sound at a time.

## What there is

- **Two modes, one game** (`story/modes.js`, owner). The plain link is Exploration Mode: the house, lamps, drawers, fuses, notes and short thoughts. No horror, no puzzles, no story. `?story` is Story Mode, with everything, and a journal of its own. README.md describes only the first, on purpose. Later the title screen will offer both.
- **A puzzle is only what moves the story forward or is tied in any way to game progress** (owner). Everything else that can be handled belongs in both modes: give such items and events `explore: true`, or they are left out of exploring. If a harmless thing later gets a part in the story, only that part is for the story. Ask when it is unclear.
- **Story so far:** a dog whistle in the middle kitchen drawer, and, once you have blown it, a wolf at the dining room window. Once. The horror design (`2026-12-27-horror-direction-design.md`) says what comes next, under "Later" and "The surreal parts".
- **Five glasses of water** (`2027-01-02-five-glasses-design.md`, owner), in both modes: the house comes loose, a cart goes down to a cave with a cat in it, and on to a place that is cel-shaded. What the cat says after its first line is for the owner to write.
- **Darkness and fuses** (`2026-12-29-…`, owner), equally dark in both modes. Each room's base light follows its lamps (`house/darkness.js`), eyes get used to the dark slowly, light falls through open doorways, and the garden sinks with it. The cellar's box has 27 fuses, as in the owner's photographs; `house/fuses.js` says what each feeds and what is written by it, some of it guessed. The owner will check them. You look closer at the box and choose a fuse there, with every label in sight (owner).
- **The cellar** (`2026-12-28-cellar-design.md`): what is known and what is guessed. The owner means to send measurements, and photographs of the boiler room.
- **The smaller bedroom** is as it was some years ago, from one photograph. Guessed: its depth (2.7 m). On purpose not like it: the painting, the chest 40 cm further from the window, no brands. Its white closet holds only a thick board above your head (owner), and its door opens a third of the way, because of the table.
- **The larger bedroom's two closets:** thin birch doors with magnets, handles towards each other, over a smooth white baseboard at least 15 cm high (owner). Their shelves and rail are made up. The southern one shares its depth with the closet behind it.
- **The ground outside is real** (`house/terrain.js`), from laser scanning. The one thing not shaped by hand (owner). Level ground is kept round the house; growing things are laid on the land (`settle`), buildings stand upright on it (`standing`). The credit in README.md must stay.
- The front door, the porch door and the garage's double doors are locked. What they are for is undecided. There is no ending yet.
- The first house, with a stretching hallway, a mirror and an ending in a bed, was removed. Its last version is commit `0afd1c7`. Much of the first design (`2026-12-13-…`) describes it.

**Planned, no code yet:** being hurt (something must be able to hurt you first), walls that bend or breathe and the endless corridor as part of the story (both exist in the five glasses), the mirrored and the upside-down house, mouse-sized and chased, puzzles and doors that unlock, more wolves, the one ending, the mode on the title screen, and anything but a door moving you somewhere. Something that hunts you indoors, and walking in the garden, are expensive whenever they are done. Cheap now: a flashlight, a power cut, things that only come in the dark.

**Older ideas, none chosen:** a lit window on the title screen; the cellar changes one thing upstairs each time; an ending in the big bed; night sounds; jitter that grows when something is wrong.

## Decided by the owner

- No background noise: a room where nothing is running is silent. No music, only things that hum, and not every room. Hums must not sound like synth tones.
- Sounds fade evenly with distance. The small fridge in the dining room is heard all through the living room.
- **The owner writes the words in the game.** Do not suggest descriptions, or what anybody says (such as the cat). Ask for the words where they are needed, and leave a plainly marked gap until they come.
- The game never explains who you are. You start in the living room.
- What the player does may change what happens later. There is one ending, the same whatever they do.
- Vertex jitter is 1 by default, with a setting.
- It must work with a controller in Android Chrome, with touch as the fallback.
- With touch, what can be done is written beside the hand button and never in the middle, where a hand was taken for a pointer. Where you aim there is a dot, and a ring round it on what can be used, on every device.
- With the lamps that are on at the start, every room looks as painted.

## This repository is public

The house is modelled on private reference material. Never commit:

- scans, photos, or textures or screenshots made from them
- addresses, place names, coordinates or map images
- faces, readable papers, or brand names seen in the reference material
- links to or names of private files and documents

The owner has agreed to two exceptions, and nothing beyond them: the heights and trees in `terrain.js` (told that the house could in principle be found from them, 27 December 2026), and the recordings in `game/assets/sounds/` (a fridge, a clock, a lamp button). Ask before adding others, and never commit an original recording or its metadata.

Every shape and texture is made by hand in code, and stays that way. The pictures in the frames are deliberately anonymous. The same rules cover commit messages, comments and pull requests. A second, private game set in the same house is made elsewhere; its material does not belong here.

## Where things are

- `game/js/house/layout.js`: the source of truth for every position, in metres, +X east, +Z south, +Y up. "North" is north on the plan.
- Ids start with `old`. Spaces: `old` (kitchen, hall, cloakroom), `old_living` (with the dining room), `old_bath`, `old_bedroom`, `old_small`, `old_cellar`; below ground also `old_garage`, `old_laundry`, `old_boiler`, `old_storage`, `old_storage_b`, `old_nook`.
- Objects: `props/old.js`, `home.js`, `blue.js` (smaller bedroom), `closets.js`, `cellar.js`. Surfaces: `ps1/art-*.js`. The garden: `house/outside.js`, `outbuildings.js`.
- Words: `story/interactions.js` (thoughts), `story/fragments.js` (the journal, with the rules for writing at the top).
- Sounds are made in code (`audio/shots.js`, `voices.js`). A recording listed in `recordings.js` replaces the generated one with the same key. The owner plans to record `drawer_out` and `drawer_in`.
- **An item** is an entry in `story/items.js` and an action `prop/part` made with `takeable()`. **Something that happens by itself** is an event in `story/events.js`, in a file of its own like `wolf-at-window.js`. **A creature** is a prop in `props/creatures.js` and knows nothing about when it is used. **A part that can be used on its own** has a name in the prop's `parts`, a state of the same name, and an action `prop/part`. **Something you do that takes a while** is a file of its own like `drink-water.js`: it sets `g.mode = 'scene'`, moves the camera and the prop itself, and puts everything back (both modes, asked for by the owner: a glass of water). **Something with many small things on it** can be looked at closely (`closer.js`): the prop says how in `userData.closer`, the action calls `lookCloser()`. `game.js` should not need to change for any of them.
- **The save** (`story/state.js`): `items` and `facts` are for good, and anything that may matter later belongs there; `switches` and `flags` are until you wake up again. Add fields, but never change `VERSION` or the save names (`the-house/home`, `the-house/story`, `the-house.settings`): that erases journals. `the-house/save` belonged to the first house and must not be used.

## Easy to get wrong

- `isOn` is the switch, `isLit` is light or power (the fuse is in too). A lamp, or anything with a plug, belongs on a fuse. What somebody says about a lamp or a hum needs another line for when it is out (`remarkBy`).
- Build what stands in a room with `space.rigs[roomId]`, not `space.rig`, or it stays bright in the dark. `emissive` below 1 follows the room (mirrors, panes); exactly 1 shines by itself.
- On the owner's phone (31 December 2026, `?fps`) the living room and the kitchen keep 60 pictures a second, with about 1 ms of 17 spent on the game's own work: there is room for more. A space may have 16 lights; only lit ones cost anything. A room's lamps stop at its walls, so what stands outside a window needs a light of its own, as the wolf has.
- Vertex jitter moves every corner: things flat on the floor need the rug treatment (a polygon offset), and walls run behind the trim by `TUCK`. Look at new geometry with `--jitter 4`.
- A door can have a `hinge` and a `pull` (it opens towards you).
- Seen from outside, the house is a separate model. A changed window or door has to be changed in both.

## Known leftovers

- The garage's double doors are missing on the outside of the house. That gable cannot be seen yet; it needs them before the garden can be walked in.
- The glass double doors have small round pulls; the other older doors have a brass lever.
- The tall floor lamp in the dining room is made up. The owner meant to send a picture.
- Sizes in the dining room and the larger bedroom are estimates from photos, and both bedrooms end half a metre further south than on the owner's plan. The owner will scan the house again.
- What the smaller bedroom's window reflects is a painting of the opposite wall (`window_blue_room`). Move furniture there, and it has to be painted again.

## Renaming

- **The title, "The House"**, is in `index.html`, `game/index.html`, `game/manifest.webmanifest`, `game/story.webmanifest`, `game/js/ui/screens.js` (twice) and `README.md`. Check that a new one fits on a phone.
- **The repository** can only be renamed by the owner, and Pages then moves. Update the links here, in `README.md` and in `tools/live.mjs`, and the name in `package.json` and `package-lock.json`. Keep the name discreet: it must not point to where the real house is.
