// Screenshot a page headlessly and report console errors.
//   node tools/shot.mjs <path-with-query> <out.png> [--w 960] [--h 432] [--wait 1500] [--eval "js"] [--touch]
// Example: node tools/shot.mjs "game/dev/props.html?prop=home_sofa" .shots/sofa.png
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';


const [page, out, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(`--${k}`); return i < 0 ? d : rest[i + 1]; };
const { server, url } = await serve();
const browser = await launch();
const ctx = await browser.newContext({ viewport: { width: +opt('w', 960), height: +opt('h', 432) }, hasTouch: rest.includes('--touch'), isMobile: rest.includes('--touch') });
const tab = await ctx.newPage();
const errors = [];
tab.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
tab.on('pageerror', (e) => errors.push(`pageerror: ${e.stack ?? e}`));
tab.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
await tab.goto(`${url}/${page}`);
await tab.waitForTimeout(+opt('wait', 1500));
if (opt('eval')) { console.log('eval:', JSON.stringify(await tab.evaluate(opt('eval')))); await tab.waitForTimeout(400); }
await mkdir(path.dirname(path.resolve(out)), { recursive: true });
await tab.screenshot({ path: out });
await browser.close(); server.close();
const noise = /GPU stall|GL Driver Message/;
const real = errors.filter((e) => !noise.test(e));
console.log(real.length ? real.join('\n') : 'no console errors');
process.exitCode = real.some((e) => !e.startsWith('warning')) ? 1 : 0;
