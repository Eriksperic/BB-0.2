// How much each tone echoes, and the hum inside your own head.
import { ROOMS } from './dsp.js';

// wet: how much of the room's echo is mixed in. A room makes no sound of its own: where nothing is running, it is silent.
export const TONES = { day: { wet: 0.2 }, tile: { wet: 0.42 }, stairwell: { wet: 0.6 }, night: { wet: 0.26 }, empty: { wet: 0.55 } };
export const toneOf = (tone) => (tone in ROOMS ? tone : 'day');

/** A hum with no direction and no machine behind it: air caught in something hollow, near the pitch of a person's own. */
export function head(v) {
  const soft = v.filter('lowpass', 780, 0.3, v.out), sum = v.gain(0.5, soft), breath = v.hum('head', 1, sum);
  v.drift(breath.playbackRate, 0.012, 53); v.drift(sum.gain, 0.12, 37);
  v.noise('pink', 0.7, v.filter('bandpass', 393, 1.2, v.gain(0.07, soft))); // blood moving
}
