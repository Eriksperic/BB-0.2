# Recorded sounds

**Why:** the owner recorded a few things in the real house and wants them heard in the game. They have agreed to these recordings being public.

**What:** seven short files in `game/assets/sounds/`, cut from three recordings.

| Recording | Used for |
| --- | --- |
| Fridge hum, a seamless loop | the small fridge in the dining room and, a little lower, the big fridges |
| Four ticks of a clock | the clock over the bathroom door, silent until now |
| A lamp button, pressed on and pressed off | the wall switches in the current house, except the bathroom and the smaller bedroom; not the floor lamp or bedside lamps |

**Goals:** recordings behave like every other sound (distance, corners, echo, volume), and the game works without them. **Not goals:** music, voices, replacing the other made-up sounds, changing the first house.

**Approaches:** (1) *Chosen:* a recording replaces the generated sample of the same name. Nothing downstream knows the difference, and if a file does not arrive the generated sample is used. (2) A separate player for audio files: a second path for distance and echo to keep in step. (3) Play the m4a files directly: not every browser decodes them, and compressed loops gain a gap at the join.

**Files:** WAV, mono, 24 kHz, 16-bit, the rate the game runs at. They are read by a few lines of our own code, so the join in a loop stays exact. The low 50 Hz of the fridge is filtered down, because a phone cannot play it and it would only use up loudness. All metadata is removed. The original recordings are not in the repository.
