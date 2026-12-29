# Darkness and the fuses: implementation plan

**Goal:** rooms that go dark when their lamps do, and 27 fuses that put out parts of the house.

**Architecture:** each room gets a rig of its own that shares the space's lights but has its own base light and haze. `darkness.js` sets those from the lamps that are lit and from how used to the dark your eyes are. `fuses.js` says what each fuse feeds; `game.js` only asks `isLit(id)`.

**Spec:** `docs/superpowers/specs/2026-12-29-darkness-and-fuses-design.md`. Built in one session, on the branch `claude/darkness-and-fuses`; merging needs the owner's yes.

## Constraints

- With the lamps that are on at the start, every room looks as before.
- No new button, no new save field or version. `update()` does not allocate. Nothing from the photographs in the repository: no brand, no readable writing.

## Review focus

1. A fuse is unscrewed and screwed in again quickly: what is seen and what is powered agree.
2. Reloading with fuses out: they stand on the ledge and their rooms are dead.
3. A lamp is switched while its fuse is out: it is right when the power returns.
4. A fuse puts out the light you stand in: every fuse can still be aimed at.
5. Old saves load.

## Tasks

- [x] **1. Lights and rooms** (`ps1/material.js`, `ps1/motes.js`, `house/space.js`): `MAX_LIGHTS` 16, only lit lights sent, `uLightCount`; `rig.room()` returns a rig with its own `uAmbient`, `uFogColor`, `uLevel`; `space.rigs[roomId]`; `space.outdoors`, what is seen through the windows.
- [x] **2. Darkness** (`house/darkness.js`): `new Darkness(spaces)`, `.update(dt, spaceId, roomId, levelOf)`, `.reset()`. Test: lamps on is exactly as before; dark seen from light is darker than dark you are used to; the garden sinks.
- [x] **3. Fuses** (`house/fuses.js`): `FUSES[i] = { says, feeds, hushes? }`, `fuseKey(i)`, `powered(id, switches)`. Test: every lamp is on exactly one fuse, nothing is on two.
- [x] **4. The box** (`props/home.js`): 27 parts `fuse_0`..`fuse_26`, state 0 (in) to 1 (on the ledge).
- [x] **5. In the game** (`game.js`, `interactions.js`, `pick.js`, `audio/shots.js`, `wolf-at-window.js`): `isLit`, `setFuse`, restoring, sounds.
- [x] **6. Playtest** in both modes, pictures before and after, `CLAUDE.md`, `README.md`.
