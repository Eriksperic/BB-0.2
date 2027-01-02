# Five glasses of water

Drink five glasses from the kitchen tap without leaving the kitchen, and the house comes loose. In both modes, and as often as you like. Nothing of it is saved.

## What happens (owner)

1. Leaving the kitchen before the fifth glass sets the count to 0. Each glass after the first goes quicker.
2. Fractals grow from the edges of things, and colours go round. The kitchen gets twice as long and no wider. The last furniture along both walls is drawn out with it. Its doors are absurdly wide: hold the button and walk backwards to open them, slowly.
3. The hall towards the bedrooms does not end, and sways like an S. It turns to rock. There is a mining cart: "Go deeper".
4. About 30 seconds down, by torchlight and in the wind, to an open cave with still water and echoing drops.
5. A cat sits there. As you come closer it slowly becomes something else: a great spirit cat. Friendly, wise, and aware of its power.
6. From the cave there are two ways on:
   - **The cat** ("Interact with the strange wise cat"). Optional. It is far more than it says, and talking to it must not reveal that.
   - **The cart** ("Go deeper"), to another dimension, where the picture itself changes without a seam into clean cel shading: still a cave, almost sacral, great and ancient and nearly unknown.

## Words still missing (owner)

What the cat says after its first line. Gaps are made with `GAP()` in `story/fragments.js`, and shown in brackets in the game.

## Filled in by Claude, to be confirmed

- After the cat's last line it fades, the eyes last, and you are at the sink with the empty glass.
- At the bottom there is an island with a gate of light. Stepping into it wakes you at the sink too.
- The cat only talks. It says the same every time.

## How it is made

- `story/five-glasses.js` is the event, as a row of stages. It runs in mode `play`, so the journal works all the way, and `stop()` puts everything back.
- `house/dream.js`: a copy of kitchen and hall from the floor plan. `house/cave.js`: both rides and the cave. `house/deep.js`: the bottom. The real house is never changed.
- `uToon` in `ps1/material.js` turns on by **height**: what lies lower is drawn clean, so you see it coming. `setFine()` in `renderer.js` raises the picture from 240 to 540 lines on the way, or 360 if the phone is slow.
- `uDream` and `uSway` bend the picture, not the walls you bump into; near you the hall is always straight.
- Nothing flashes, and with "reduce motion" all of it is much weaker.
