# Towards horror: the dog whistle and the wolf

Status: **draft, not approved.** Nothing here is built. "Owner" marks what the owner has asked for; everything else is a proposal.

## Why

The owner's vision has moved from walking around to horror (27 December 2026). They want an inventory, being hurt shown without a bar, perhaps puzzles, and wolves at the windows. This document covers the first playable piece, and the groundwork that the rest needs.

## The first piece, as the player meets it

1. One of the three drawers in the kitchen sideboard holds a dog whistle (owner). You open the drawer, look at the whistle and take it. The drawer is then empty for good.
2. The whistle is in your inventory. There you can look at it, or blow it.
3. Blowing it makes no sound (owner). A line says something like "Nothing. Not that I can hear."
4. Nothing else happens, for as long as you stay away from the dining room windows.
5. When you stand as close to those windows as you can get, facing them, a wolf is suddenly there: growling, barking and pounding on the glass (owner). The window holds (owner).
6. After about four seconds it drops out of sight. The porch is empty and the room is silent.

It never hurts you. It is only a scare.

## Rules for the scare

- **It needs the whistle to have been blown.** This is a reading of the owner's words, to be confirmed. Before that, the windows are as they are today.
- **Where:** the double window to the porch. Furniture and the radiator stop you 40 cm from that wall, so "as close as possible" means within about 60 cm of it, in front of the window and looking roughly at it. If you come close with your back turned, it waits until you turn round.
- **Already standing there when you blow it:** nothing for four seconds, then the wolf.
- **Once per playthrough.** A repeated jump scare stops working. Blowing the whistle afterwards gives a different line.
- **You keep control.** You can back away while it happens. Leaving the room ends it.
- **Opening the journal** pauses the wolf and its sounds, like everything else.
- It is saved as having happened when the wolf appears, so reloading does not repeat it.

## The wolf

- Made by hand in code like everything else: low-poly, in stiff separate parts (body, head, jaw, front legs) that move against each other, as on a PlayStation 1.
- It stands on its hind legs on the porch with its paws on the glass. The porch is really there, so it needs no trick. The bottom of the window is about a metre above the porch floor.
- A thick post divides the window in two and would hide a wolf in the middle, so it appears in the half you are looking through. The porch chairs must not stand in its way.
- It is lit by the dining room, so that it is clearly visible even with the garden dark. Its eyes shine.
- The window has no glass in the game now. It gets a faint pane that shakes and fogs where the wolf breathes.
- **Sounds:** a growl, barks, paws hitting glass and the frame rattling, all from the direction of the window. The controller vibrates with each blow. They are generated in code to begin with. A generated bark may not be convincing; if so, a recording of a dog by the owner can take its place, as with the lamp button.
- The scare is sudden, but its loudness stays under the game's existing limit, because it is played with headphones.

## Inventory

- A second page in the journal, reached with left and right from a tab at the top. No new button, so controller, touch and keyboard all work.
- A short list of things with a hand-drawn picture, one line of text, and an action if there is one ("Blow").
- No limit, no combining, no dropping.
- Blowing the whistle closes the journal first, so that you are standing in the house when nothing happens.

## Groundwork

Only what this piece needs:

1. **New features get their own files.** Items, and things that happen by themselves, do not go into `game.js`. The first house's code stays where it is.
2. **Things that happen by themselves.** A small list of events, each with a condition, what it does, and whether it has happened. The wolf is the first. Events stop with the journal, on leaving a room and on returning to the title.
3. **The save remembers items.** The field is added without changing the save's version or name, so existing journals survive. Carrying something is enough for "Continue" to be offered.

"Continue" still wakes you on the sofa. That suits a horror game and needs no change now.

## Later, each with its own design

| Piece | What it needs |
| --- | --- |
| Darkness | Rooms are fully readable with every lamp off. They need a darker night, and the living room already uses all 8 of its lights. |
| A key puzzle | Doors that can be unlocked. The front door and the cellar door lead to rooms of the first house, which are not loaded, and going through gets the game stuck. |
| Being hurt | Slower steps, heavier breathing, darker edges, on a layer of its own so that changing rooms does not reset it. **First something has to be able to hurt you.** The window does not break, so the wolf cannot. |
| More wolves | Eyes at the tree line, the kitchen and living room windows. |

## Goals, non-goals, anti-goals

- **Goals:** the whistle feels like a mistake afterwards; the scare works on the owner's phone with a controller; nobody's journal is lost.
- **Not now:** a wolf that comes in, health, death, darkness, puzzles, changes to the first house.
- **It has failed if:** the wolf looks silly up close, the picture stutters when it appears, or the player is told what the whistle does.

## Approaches

How to run the scare:

1. **Recommended: an event with a real wolf on the porch.** The small event list above, and a wolf you can see from any angle through either window. Later wolves reuse both.
2. **Write it straight into `game.js`.** Quickest for one scare, but the next one starts from nothing and that file is already the hardest to change.
3. **A flat picture of a wolf on the window.** Least work, but you can walk sideways at that window and it would show.

Where to keep the inventory: a page in the journal (recommended), or a screen of its own, which needs a new button and one more thing on the touch screen.

## Rules that change

Once this is approved:

- The first design's "must not feel like a horror game", and its non-goals about enemies and jump scares, are replaced by this document. Those about death and key hunts stay until those pieces are designed.
- `README.md` says "Nothing chases you". That stays true for now, but the tone of the introduction changes.
- `fragments.js` says "Not a threat". Notes may be threatening from now on. The rule never to explain stays.
- Unchanged: no music, no background noise, and the game never explains who you are. Barks and blows are events, not background.

## Checking it

- Unit tests: taking an item, saving and loading it, old saves still loading, and every condition for the wolf, including that it comes only once.
- Playtest: drawer, whistle, blow, walk to the window, wolf, silence; again with the journal opened in the middle; again without the whistle, when nothing may happen.
- The wolf is drawn once behind the loading screen, so that it does not stutter when it appears.
- On the owner's phone: is it frightening, is it too loud, does it stutter?

## Left to the builder

Which drawer (the middle one, unless the owner says otherwise), exact wording, the wolf's proportions, timing within the four seconds.
