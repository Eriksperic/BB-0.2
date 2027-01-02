// Every object in the house by name. buildProp('home_sofa', rig, opts) -> THREE.Group, front toward +Z.
// userData: set(state, value) → was it known, parts, states (names), and on some: update(dt, t), glow (0..1, how much light it gives now).
import { ceiling_light, light_switch } from './fixtures.js';
import { faucet, drinking_glass } from './kitchen.js';
import { toilet } from './bath.js';
import * as old from './old.js';
import * as home from './home.js';
import * as cellar from './cellar.js';
import * as blue from './blue.js';
import * as closets from './closets.js';
import * as creatures from './creatures.js';
import { spirit_cat } from './spirit-cat.js';
import { hall_rocks, head_rocks, mine_cart, mine_torch } from './mine.js';

const PROPS = {
  ceiling_light, light_switch, faucet, drinking_glass, toilet, spirit_cat, hall_rocks, head_rocks, mine_cart, mine_torch,
  ...Object.fromEntries(Object.entries(old).filter(([, f]) => typeof f === 'function')), ...home, ...cellar, ...blue, ...closets, ...creatures, // every export there is a prop
};

export const PROP_NAMES = Object.keys(PROPS);

export function buildProp(name, rig, opts = {}) {
  if (!Object.hasOwn(PROPS, name)) throw new Error(`Unknown prop: ${name}`);
  const g = PROPS[name](rig, opts);
  g.name = name; g.userData.prop = name;
  return g;
}
