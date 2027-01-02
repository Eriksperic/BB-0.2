// Procedural textures as plain RGBA pixel arrays (no canvas), so they also work under node.
// The painters live in art-*.js, one exported function per texture name.
import * as THREE from 'three';
import { PAINTERS } from './painters.js';

/** name -> metres covered by one repeat. Every name used in the game must be listed here. */
export const TEXTURE_METRES = {
  ceiling: 1.2, baseboard: 1, wood_dark: 0.8, door_white: 1,
  wolf_fur: 0.3, cave_rock: 1.9, toon_sea: 9, toon_fall: 5, fabric_couch: 0.6, sheet: 0.8, pillow: 0.5, towel: 0.4,
  metal_fridge: 1, plastic_white: 0.5, counter: 0.6, brass: 0.3, porcelain: 0.6, glass: 1,
  window_frosted: 1,
  item_whistle: 1,
  clock_face: 1,
  water: 0.4,
  pine_floor: 0.9, pine_boards: 0.8, pine_orange: 0.6, cabinet_yellow: 0.6, tile_green: 0.52, wallpaper_old: 0.8, wallpaper_old_hall: 0.8, gingham: 0.14, pine_ceiling: 0.9, door_old: 1, door_pine: 1, wall_border: 0.44, portrait_empty: 1, seat_cloth: 0.3, rag_rug: 1,
  floor_tile_brown: 0.9, floor_chequer: 0.8, tile_white: 0.6, tile_brown_row: 0.3, border_scroll: 0.5, parquet: 1.2, plaster_pink: 0.9, wallpaper_leaf: 0.6, wallpaper_plain: 0.8,
  curtain_flowers: 1.05, cushion_lines: 0.42, stone_sill: 1, towel_hearts: 0.27, towel_check: 0.4, cloth_stripes: 0.45, rug_vines: 1, picture_collage: 0.4, blind_stars: 0.5, rug_runner: 1, rug_rag: 1, rug_flowers: 1, rug_shag: 0.6, window_forest: 1, cellar_floor: 1.2, cellar_wall: 1.2, plaster_rough: 1.2, concrete_boards: 1.2, door_cellar: 1, door_glass: 1, firewood: 1, wicker: 0.2, brick_fire: 0.3, blanket_grey: 0.5,
  wallpaper_blue: 0.9, border_space: 0.62, cloth_vines: 1, picture_owl: 1, blanket_flowers: 0.6, laptop_screen: 1, window_blue_room: 1, // the smaller bedroom
  spice_rack: 1, pantry_shelves: 1, poster_moto: 1, clock_green: 1,
  brick_wall: 0.8, roof_tile: 1.1, roof_corrugated: 1.2, timber_red: 1.4, grass_lawn: 2.2, grass_field: 3, leaf_mass: 1.4, leaf_gold: 1.4, leaf_spray: 1, spray_gold: 1, tree_line: 1, // outside
  photo_blank_0: 1, photo_blank_1: 1, photo_blank_2: 1, photo_blank_3: 1, // snapshots with nobody in them
};

const cache = new Map();

const pixels = new Map();

/** @returns {{width:number,height:number,data:Uint8Array}} RGBA, row 0 at the TOP of the image. Cached: do not write to `data`. */
export function getPixels(name) {
  if (!Object.hasOwn(TEXTURE_METRES, name)) throw new Error(`Unknown texture: ${name}`);
  if (!pixels.has(name)) { const { width, height, data } = PAINTERS[name](); pixels.set(name, { width, height, data }); }
  return pixels.get(name);
}

/**
 * @returns {THREE.DataTexture} cached, repeating, nearest-filtered. Opaque textures also get mipmaps: up close they are pure
 * PS1, but a hallway floor eight metres away would otherwise boil. Cut-outs go without: mips would eat them.
 */
export function getTexture(name) {
  if (cache.has(name)) return cache.get(name);
  const { width, height, data } = getPixels(name);
  const flipped = new Uint8Array(data.length); // GL wants row 0 at the bottom
  for (let y = 0; y < height; y++) flipped.set(data.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  const t = new THREE.DataTexture(flipped, width, height);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  let mips = true;
  for (let i = 3; mips && i < data.length; i += 4) mips = data[i] === 255;
  const smooth = name.startsWith('toon_');
  t.magFilter = smooth ? THREE.LinearFilter : THREE.NearestFilter;
  t.minFilter = smooth ? THREE.LinearMipmapLinearFilter : mips ? THREE.NearestMipmapLinearFilter : THREE.NearestFilter;
  t.generateMipmaps = mips;
  t.needsUpdate = true;
  cache.set(name, t);
  return t;
}

/**
 * Paint textures ahead of time in small slices, so nothing hitches later (all of them take about a second of CPU on a
 * laptop, several on a phone). Fire and forget from the title screen; anything asked for meanwhile is simply painted on demand.
 * @param {string[]} names default: everything  @param {number} budgetMs work per slice
 */
/**
 * Paint textures ahead of time on as many cores as there are to spare, so that loading takes a quarter as long.
 * Whatever does not get done (no workers, or one that fails) is left for warmTextures() or first use.
 * progress(n): how many are done so far.
 */
export async function paintTextures(names = Object.keys(TEXTURE_METRES), progress = () => {}) {
  const todo = names.filter((n) => !pixels.has(n)), count = Math.min(6, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1);
  if (typeof Worker !== 'function' || count < 2) return;
  let next = 0, done = 0;
  const paint = () => new Promise((resolve) => {
    let worker;
    try { worker = new Worker(new URL('./paint-worker.js', import.meta.url), { type: 'module' }); } catch { resolve(); return; }
    const give = () => { if (next < todo.length) worker.postMessage(todo[next++]); else { worker.terminate(); resolve(); } };
    worker.onmessage = ({ data: { name, width, height, data } }) => { pixels.set(name, { width, height, data }); progress(++done); give(); };
    worker.onerror = (e) => { e.preventDefault?.(); worker.terminate(); resolve(); };
    give();
  });
  await Promise.all(Array.from({ length: count }, paint));
}

export async function warmTextures(names = Object.keys(TEXTURE_METRES), budgetMs = 6) {
  let start = performance.now();
  for (const name of names) {
    getPixels(name);
    if (performance.now() - start > budgetMs) { await new Promise((r) => setTimeout(r, 0)); start = performance.now(); }
  }
}
