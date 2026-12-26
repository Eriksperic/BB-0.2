// The few sounds that were recorded instead of made. Each takes the place of the generated sample with the same key (see
// samples.js), which is still what you hear if the file does not arrive. Files are WAV, mono, 24 kHz, 16-bit, no metadata.
import { SR } from './dsp.js';

const file = (name) => new URL(`../../assets/sounds/${name}.wav`, import.meta.url);
export const RECORDINGS = {
  'hum:small_fridge': file('fridge'), // cut so that the end runs into the beginning
  'hit:quartz:0': file('clock-0'), 'hit:quartz:1': file('clock-1'), 'hit:quartz:2': file('clock-2'), 'hit:quartz:3': file('clock-3'), // four ticks in a row
  'shot:lamp_on:0': file('lamp-on'), 'shot:lamp_off:0': file('lamp-off'),
};

/** Read by hand and not with decodeAudioData, which may resample and move the ends of a loop. Throws on anything unexpected. */
export function parseWav(buffer) {
  const d = new DataView(buffer), tag = (at) => String.fromCharCode(d.getUint8(at), d.getUint8(at + 1), d.getUint8(at + 2), d.getUint8(at + 3));
  if (tag(0) !== 'RIFF' || tag(36) !== 'data' || d.getUint16(20, true) !== 1 || d.getUint16(22, true) !== 1 || d.getUint32(24, true) !== SR || d.getUint16(34, true) !== 16) throw new Error('not a plain 24 kHz mono 16-bit WAV');
  return Float32Array.from({ length: d.getUint32(40, true) / 2 }, (_, i) => d.getInt16(44 + i * 2, true) / 32768);
}

/** Calls keep(key, sample) for each one that arrives. Never rejects. */
export function loadRecordings(keep, fetcher = globalThis.fetch) {
  return Promise.all(Object.entries(RECORDINGS).map(async ([key, url]) => {
    try {
      const got = await fetcher(url);
      if (got.ok) keep(key, parseWav(await got.arrayBuffer()));
    } catch { /* the generated sound does instead */ }
  }));
}
