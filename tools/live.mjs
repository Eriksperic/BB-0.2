// After a push to main: is the live page what is on main? (Not what is in this folder, if that is another branch.)
// Waits up to --wait minutes (5), then says why not.
//   node tools/live.mjs [--wait 5]
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';
import { options } from './browser.mjs';

const LIVE = 'https://eriksperic.github.io/BB-0.2', o = options(), until = Date.now() + (o.wait ?? 5) * 60000;
const curl = async (url) => { try { return (await promisify(execFile)('curl', ['-s', '-m', '20', url], { encoding: 'buffer', maxBuffer: 1e8 })).stdout; } catch { return Buffer.alloc(0); } };
const git = (...a) => execFileSync('git', a, { maxBuffer: 1e8 }); git('fetch', '-q', 'origin', 'main');
const files = git('ls-tree', '-r', '--name-only', 'origin/main', 'index.html', 'game').toString().split('\n').filter((f) => /\.(html|js|css|webmanifest|wav)$/.test(f) && !/vendor|dev\//.test(f));
/** The files that are not the same there. */
const old = async (list) => { const wrong = [], todo = [...list]; await Promise.all(Array.from({ length: 12 }, async () => { while (todo.length) { const f = todo.shift(); if (!(await curl(`${LIVE}/${f}?x=${Date.now()}`)).equals(git('show', `origin/main:${f}`))) wrong.push(f); } })); return wrong; };

let left = await old(files);
while (left.length && Date.now() < until) { await new Promise((f) => setTimeout(f, 10000)); left = await old(left); if (!left.length) left = await old(files); }
if (!left.length) console.log(`live: all ${files.length} files are the ones on main`);
else {
  console.log(`NOT live: ${left.length} of ${files.length} files are older there, such as ${left.slice(0, 3).join(', ')}`); process.exitCode = 1;
  try { const s = JSON.parse(await curl('https://www.githubstatus.com/api/v2/summary.json')); console.log(`GitHub says: ${s.status.description}${s.incidents.map((i) => `; ${i.name} (${i.status})`).join('')}`); } catch { /* no answer there either */ }
}
