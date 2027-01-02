// How much each tone echoes.
import { ROOMS } from './dsp.js';

// wet: how much of the room's echo is mixed in. A room makes no sound of its own: where nothing is running, it is silent.
export const TONES = { day: { wet: 0.2 }, tile: { wet: 0.42 }, stairwell: { wet: 0.6 }, cave: { wet: 0.95 }, night: { wet: 0.26 } };
export const toneOf = (tone) => (tone in ROOMS ? tone : 'day');
