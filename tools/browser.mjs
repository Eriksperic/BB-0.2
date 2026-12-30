// The browser every check uses, and the way into the game that most of them need.
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = require(`${process.env.NODE_PATH?.split(':')[0] || '/opt/node22/lib/node_modules'}/playwright`); }

const NOISE = /GPU stall|GL Driver/;
/** strict: sound waits for a tap, as on a phone. */
export const launch = ({ strict = false } = {}) => pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', `--autoplay-policy=${strict ? 'document-user-activation-required' : 'no-user-gesture-required'}`] });

/** Collects what goes wrong on a page. */
export function watch(page) {
  const errors = [];
  page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !NOISE.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
  return errors;
}

/** The game with `window.game`, waiting on its title screen. */
export async function openGame(browser, url, { query = '', ...context } = {}) {
  const page = await (await browser.newContext({ viewport: { width: 640, height: 288 }, ...context })).newPage(), errors = watch(page);
  await page.goto(`${url}/game/?debug${query}`);
  await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 90000 });
  return { page, errors };
}

/** --name value and --name from the command line, and what is left over. */
export function options(argv = process.argv.slice(2), flags = []) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) { const k = argv[i].startsWith('--') ? argv[i].slice(2) : null; if (k === null) o._.push(argv[i]); else o[k] = flags.includes(k) ? true : argv[++i]; }
  return o;
}
