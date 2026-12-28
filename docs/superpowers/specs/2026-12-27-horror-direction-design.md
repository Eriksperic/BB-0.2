# Towards horror: the dog whistle and the wolf

Status: **approved** by the owner on 27 December 2026. Plan: `docs/superpowers/plans/2026-12-27-whistle-and-wolf.md`. The first house is gone, and the first piece, with points 1 to 5 of the groundwork, is built (27 December 2026). "Owner" marks what the owner has asked for; everything else was proposed and approved.

## Why

The owner's vision has moved from walking around to horror (27 December 2026). They want an inventory, being hurt shown without a bar, perhaps puzzles, and wolves at the windows. What the player does along the way, such as blowing the whistle or not, changes what happens later, but the ending is the same. There will be many more scares and creatures, and surreal parts, like a dream. This document covers the first playable piece, and the groundwork that the rest needs.

## The first piece, as the player meets it

1. One of the three drawers in the kitchen sideboard holds a dog whistle (owner). You open the drawer, look at the whistle and take it. The drawer is then empty for good.
2. The whistle is in your inventory. There you can look at it, or blow it.
3. Blowing it makes no sound (owner). A line says something like "Nothing. Not that I can hear."
4. Nothing else happens, for as long as you stay away from the dining room windows.
5. When you stand as close to those windows as you can get, facing them, a wolf is suddenly there: growling, barking and pounding on the glass (owner). The window holds (owner).
6. After about four seconds it drops out of sight. The porch is empty and the room is silent.

It never hurts you. It is only a scare.

## Rules for the scare

- **It needs the whistle to have been blown** (owner). If you never blow it, you never see this wolf, and the windows are as they are today.
- **Where:** the double window to the porch. Furniture and the radiator stop you 40 cm from that wall, so "as close as possible" means within about 60 cm of it, in front of the window and looking roughly at it. If you come close with your back turned, it waits until you turn round.
- **Already standing there when you blow it:** nothing for four seconds, then the wolf.
- **Once per playthrough.** A repeated jump scare stops working. Blowing the whistle afterwards gives a different line.
- **You keep control.** You can back away while it happens. Leaving the room ends it.
- **Opening the journal** pauses the wolf and its sounds, like everything else.
- It is saved as having happened when the wolf appears, so reloading does not repeat it.

## The wolf

- Made by hand in code like everything else: low-poly, in stiff separate parts (body, head, jaw, front legs) that move against each other, as on a PlayStation 1.
- It stands on its hind legs on the porch with its paws on the glass. The porch is really there, so it needs no trick. The bottom of the window is about a metre above the porch floor.
- A thick post divides the window in two and would hide a wolf in the middle, so it appears in the half you are looking through.
- If you move to the other half, it follows (owner): it shoves itself sideways past the post, paws dragging along the glass, and goes on there. It never jumps from one half to the other. Following does not make the scare longer.
- The porch chairs must not stand in its way.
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

The rule: make room for what is likely, build only what the whistle and the wolf use. Each of these is small now and expensive to add afterwards.

1. **New features get their own files.** Items, events and later health do not go into `game.js`, which only calls them. Their rules can be tested without a browser.
2. **The save is the truth.** Everything that lasts is in the save, and the house is set up from it in one place. Each feature brings its own "set up from the save", used alike by starting, continuing, waking up again and, later, blacking out. Fields are added without changing the save's version or name, so existing journals survive.
3. **Two kinds of memory.** "For good" (items, notes, and every choice that may matter later, such as having blown the whistle) and "until you wake up again" (lamps, drawers). Today there is one kind for everything.
4. **Things that happen by themselves.** One list of events, each with a condition, what it does, and which kind of memory it uses. Only one big event at a time. They run on game time, so the journal pauses them, and they clean up after themselves when you leave the room or the game returns to the title.
5. **A creature is separate from its scare.** The wolf knows how to stand, bark, pound and move aside; the event decides when and where. Another event can use the same wolf elsewhere.
6. **How the world looks is separate from what it is.** Tint, dark edges, bending walls, a mirrored or upside-down picture are layers over a room, never changes to the room itself. Taking the layer away gives the ordinary room back, exactly. Being hurt is such a layer too.
7. **Your body is a set of numbers in one place:** eye height, width, speed, length of step, reach. Today some are fixed in the code. Being hurt, small as a mouse, or heavy in a dream is another set.
8. **Anything can take you anywhere.** Today only a door moves you to another part of the house. A mirror, a dream or a blackout must be able to do the same, and to bring you back to where you were.

The whistle and the wolf need 1 to 5, and those are built now. 6 to 8 are rules that nothing built now may break; each is built with the first feature that uses it.

Carrying something is enough for "Continue" to be offered. "Continue" still wakes you on the sofa.

### What was considered, and what it changes

| Possible feature | What it asks of the groundwork | Now or later |
| --- | --- | --- |
| Blacking out, several nights, a house that changes, several endings | 2 and 3 | Now |
| More scares, scares that build on each other | 4 | Now |
| More animals or people | 5 | Now |
| Using items on things, unlocking doors | Items and what has been unlocked are in the save (2). An action can ask what you carry. | Room now, built with the first puzzle |
| Being hurt, fear, tiredness | 6 and 7 | Rule now, built later |
| Choices that matter later, one ending | 3 and 4: an event can ask what you have done | Now |
| Continuing where you left off | Your place in the house is one more field in the save (2) | Later, cheap |
| Darkness, a power cut, a flashlight | "The switch is on" must become separate from "the lamp is lit" | Later, only touches the lights |
| Noises from another room | Today you hear only the part of the house you are in; doors cut everything off | Later, only touches the sound |
| Running, crouching, hiding | New buttons on controller, touch and keyboard | Later, only touches the controls |
| **Something that hunts you indoors** | Finding its way round furniture, and existing in parts of the house you are not in. Every door is a loading scene. | Later, **expensive whatever we do now** |
| **Walking in the garden** | The garden is only scenery: nothing to bump into, and lit for the view from the windows | Later, **expensive whatever we do now** |

### The surreal parts

The owner's examples (27 December 2026) are directions, not features to build. Three were tried in a throwaway copy, to see what the game can already do.

| Idea | What was found | Size |
| --- | --- | --- |
| Walls that bend or breathe | **Tried, works.** Everything in the house is drawn by the same few lines of code, so one change bends it all, and the walls held together. What you bump into stays straight, which is fine for gentle bending. | Small |
| A corridor that keeps stretching | The first house had one, and it can be brought back from commit `0afd1c7`. | Small to medium |
| A mirrored house | Turn the finished picture around, and left and right in the controls and the ears with it. The rooms need no change. Not tried yet. | Small |
| An upside-down house, seen | **Tried, works.** | Small |
| An upside-down house, walked on the ceiling | What you bump into is made for the floor: the furniture would block you though it hangs above, and the doors start high up. | Medium |
| Small as a mouse | **Tried, looks right** from seven centimetres up. But a table blocks you as one solid box, so you could not run between its legs. Needs its own map of what is in the way, at that size. | Medium |
| Chased by a mouse | Hard in the whole house, for the reason above. Much easier in one closed place made for it, with routes laid out by hand and no loading doors. | Medium to large |

So the dream parts are best made as **places of their own, or as a layer over a room we have**, and not as special cases inside the ordinary house. Bending and turning pictures can make people feel sick, so each needs a gentler version when the phone asks for less motion.

### The first house

Removed on 27 December 2026, with the owner's yes. The last version with it is commit `0afd1c7`. The shapes, textures, lights and sounds of the current house were compared before and after, and are the same.

## Later, each with its own design

| Piece | What it needs |
| --- | --- |
| Darkness | Rooms are fully readable with every lamp off. They need a darker night, and the living room already uses all 8 of its lights. |
| A key puzzle | Doors that can be unlocked. The front door and the cellar door lead nowhere yet, so there has to be something behind them. |
| Being hurt | Slower steps, heavier breathing, darker edges, on a layer of its own so that changing rooms does not reset it. **First something has to be able to hurt you.** The window does not break, so the wolf cannot. |
| More wolves | Eyes at the tree line, the kitchen and living room windows. |

## Goals, non-goals, anti-goals

- **Goals:** the whistle feels like a mistake afterwards; the scare works on the owner's phone with a controller; nobody's journal is lost.
- **Not now:** a wolf that comes in, health, death, darkness, puzzles.
- **It has failed if:** the wolf looks silly up close, the picture stutters when it appears, or the player is told what the whistle does.
- **Kept healthy by:** no feature without its tests, no special case for one feature inside another, and nothing built for a feature that has not been chosen.

## Approaches

How to run the scare:

1. **Recommended: an event with a real wolf on the porch.** The small event list above, and a wolf you can see from any angle through either window. Later wolves reuse both.
2. **Write it straight into `game.js`.** Quickest for one scare, but the next one starts from nothing and that file should only run the game.
3. **A flat picture of a wolf on the window.** Least work, but you can walk sideways at that window and it would show.

Where to keep the inventory: a page in the journal (recommended), or a screen of its own, which needs a new button and one more thing on the touch screen.

## Rules that change

Once this is approved:

- The first design's "must not feel like a horror game", and its non-goals about enemies and jump scares, are replaced by this document. Those about death and key hunts stay until those pieces are designed.
- `README.md` says "Nothing chases you". That stays true for now, but the tone of the introduction changes.
- `fragments.js` says "Not a threat". Notes may be threatening from now on. The rule never to explain stays.
- Unchanged: no music, no background noise, and the game never explains who you are. Barks and blows are events, not background.

## Checking it

- Unit tests: taking an item, saving and loading it, old saves still loading, and every condition for the wolf, including that it comes only once and follows to the other half.
- Playtest: drawer, whistle, blow, walk to the window, wolf, silence; again with the journal opened in the middle; again without the whistle, when nothing may happen.
- The wolf is drawn once behind the loading screen, so that it does not stutter when it appears.
- On the owner's phone: is it frightening, is it too loud, does it stutter?

## Two modes

Asked for by the owner after the first piece was built (27 December 2026). One game, two ways to play it:

- **Exploration Mode**, the plain link: just the house, without horror, puzzles or story. The notes you find and the short thoughts stay (owner). The default, and what the public sees.
- **Story Mode**, with the keyword in the link (`?story`): everything in this document. Its journal is its own.
- **A puzzle, in the owner's words, is only what moves the story forward or is tied in any way to game progress.** Other things to handle belong in Exploration Mode too, for example removable fuses for the fuse box in the cellar. If such a thing later matters to the story, the thing stays in both and only the story part is left out of exploring.
- In the code, whatever is added is left out of exploring until it is marked for it, so that nothing frightening slips in by mistake. Marking the harmless things is part of adding them.
- Later the title screen offers both, and the keyword goes.
- The keyword hides, it does not protect: the repository is public.

Two copies of the game were considered and dropped: every repair to the house would have to be made twice.

## Decided while building

- **The wolf is taller than a wolf:** its eyes meet yours in the window.
- **The button to blow** stands beside the picture of the whistle, so that it fits on a small phone, and A works from the tab too.
- **No words across its face:** the prompt "Look outside" is gone while something happens.
- **Its breath stays on the glass** for three seconds after it has gone.
- **When you pick the whistle up,** the button that puts pictures down says "Keep it".
- **Only one kind of memory can be cleared so far:** everything, by starting over. "Until you wake up again" is kept apart in the save, but nothing wakes you up again yet.

## Left to the builder

Which drawer (the middle one, unless the owner says otherwise), exact wording, the wolf's proportions, timing within the four seconds.
