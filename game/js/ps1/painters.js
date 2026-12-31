// Every texture's painter by name. No three.js and no DOM: the page and the workers that paint for it both read this.
import * as surfaces from './art-surfaces.js';
import * as scenes from './art-scenes.js';
import * as objects from './art-objects.js';
import * as old from './art-old.js';
import * as home from './art-home.js';
import * as blue from './art-blue.js';
import * as outside from './art-outside.js';

export const PAINTERS = { ...surfaces, ...scenes, ...objects, ...old, ...home, ...blue, ...outside };
