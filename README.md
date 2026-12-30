# The House

A first-person walk through a house you may or may not remember, in the style of PlayStation 1 graphics. Enjoy your stay. 

**Play:** https://eriksperic.github.io/BB-0.2/ (Android Chrome in landscape, best with a controller and headphones)

| | Controller | Touch | Keyboard |
|---|---|---|---|
| Walk | Left stick | Left thumb | WASD |
| Look | Right stick | Drag on the right | Arrows or mouse drag |
| Use | A | Hand button | E |
| Back | B | On-screen button | Esc |
| Journal and settings | Start | Notebook button | J |

In Chrome, "Add to Home screen" gives you a full-screen version.

## Working on it

Plain ES modules, no build step. three.js is vendored in `game/vendor`.

```
npm run serve                 # http://127.0.0.1:8080/game/  (add ?debug for window.game, ?room=old to start in that room, ?fps for speed)
npm run check                 # everything that has to pass: unit tests, the whole game, every screen, sound if it changed
npm run look -- living        # pictures of rooms on one sheet (--dark, --phone, --compare main)
npm run where -- old_tv       # where one thing is, in the house and in the code
npm run live                  # is the live page what is on main
```

- `game/js/house/layout.js`: the floor plan, furniture, lights and doors
- `game/js/story/fragments.js`: every line of text, and the rules for writing more
- `game/js/story/interactions.js`: what happens when you touch things
- `game/js/story/items.js` and `events.js`: what can be carried, and what happens by itself
- `game/js/story/modes.js`: the two ways to play
- `game/js/audio/placement.js`: how loud everything is
- `game/dev/`: pages for looking at one prop, room, texture, screen or sound at a time
- `CLAUDE.md`: status, decisions and pitfalls, for picking the work up again
- `docs/superpowers/`: design and plan

Terrain and tree data: © Lantmäteriet, CC BY 4.0, processed. Third-party: three.js (MIT), DotGothic16 and a face derived from Nanum Pen Script (OFL). Licences sit next to the files.
