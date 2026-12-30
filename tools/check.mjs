// Everything that has to pass before a push, several at a time, saying only what went wrong.
//   node tools/check.mjs                 all of it (sound only if sound was changed since main; --audio always)
//   node tools/check.mjs fuses wolf      the unit tests and these parts of the playtest, while working
//   node tools/check.mjs unit            only the unit tests
// The whole output of each is in .shots/checks/<name>.log.
import { spawn, execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const args = process.argv.slice(2), named = args.filter((a) => !a.startsWith('--')), LOGS = '.shots/checks', start = Date.now();
const seconds = (t) => `${Math.round((Date.now() - t) / 1000)} s`;
mkdirSync(LOGS, { recursive: true });
if (!existsSync('node_modules/three')) { console.log('installing three.js for the tests'); execFileSync('npm', ['ci', '--silent'], { stdio: 'inherit' }); }

const git = (...a) => { try { return execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); } catch { return []; } };
const changed = [...git('diff', '--name-only', 'origin/main'), ...git('ls-files', '--others', '--exclude-standard')];
const sound = args.includes('--audio') || changed.some((f) => /^game\/(js\/audio|assets\/sounds)\/|audio-check/.test(f));

let failed = 0;
const run = (name, command, wrong) => new Promise((done) => {
  const t = Date.now(), child = spawn('node', command); let out = '';
  child.stdout.on('data', (d) => { out += d; }); child.stderr.on('data', (d) => { out += d; });
  child.on('close', (code) => {
    writeFileSync(`${LOGS}/${name}.log`, out);
    if (code) { failed++; const lines = out.split('\n').filter((l) => wrong.test(l)); console.log(`FAILED ${name} (${seconds(t)})\n${(lines.length ? lines : out.trim().split('\n').slice(-8)).slice(0, 12).map((l) => `  ${l.trim().slice(0, 400)}`).join('\n')}`); }
    else console.log(`ok     ${name} (${seconds(t)})`);
    done();
  });
});

// first and alone: one of them counts memory
await run('unit', ['--test', 'tests/*.test.mjs'], /^not ok|^\s+error: |AssertionError/);
const scenarios = [...readFileSync('tools/playtest.mjs', 'utf8').matchAll(/^ {2}async (\w+)\(\) \{/gm)].map((m) => m[1]), unknown = named.filter((n) => n !== 'unit' && !scenarios.includes(n));
if (unknown.length) { console.log(`no such part: ${unknown.join(', ')}. There are: ${scenarios.join(', ')}`); process.exit(1); }
const jobs = (named.length ? named.filter((n) => n !== 'unit') : scenarios).map((n) => [n, ['tools/playtest.mjs', '--only', n], /FAIL|crashed/]);
if (!named.length) { jobs.unshift(['ui', ['tools/ui-check.mjs'], /^FAIL/]); if (sound) jobs.unshift(['audio', ['tools/audio-check.mjs'], /FAIL|✗|error/i]); }
const worker = async () => { while (jobs.length) await run(...jobs.shift()); };
await Promise.all(Array.from({ length: Math.min(4, Math.max(2, availableParallelism())) }, worker));
if (!named.length && !sound) console.log('sound was not changed, so it was not measured (--audio)');
console.log(`${failed ? `${failed} FAILED` : 'all passed'} in ${seconds(start)}`); process.exitCode = failed ? 1 : 0;
