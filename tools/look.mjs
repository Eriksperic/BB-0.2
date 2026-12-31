// Pictures of the real game, all on one sheet, to look at once.
//   node tools/look.mjs living dining                      by name (see VIEWS), or  space:x,y,z,yaw[,pitch]
//   node tools/look.mjs living --dark                      every lamp out, and eyes used to it
//   node tools/look.mjs dining --off old_dining_lamp,old_floor_lamp --after 0.5    these out, half a second after coming in
//   node tools/look.mjs all --compare main                 only says which views differ from another branch or commit
//   node tools/look.mjs fuses --use old_meter            after using something, with what is on the screen
//   more: --fuse 9,6 (out)  --jitter 4  --phone (with the buttons, two pixels for one)  --story  --out file.png
// Without a view: all of them. The sheet is .shots/look.png, in the order printed.
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { launch, openGame, options } from './browser.mjs';
import { serve } from './serve.mjs';

const VIEWS = {
  living: 'old_living:-1.2,1.55,-2.2,2.5', hatch: 'old_living:-2.3,1.55,-1.6,-1.95', dining: 'old_living:0.5,1.55,-0.8,-0.5', shelf: 'old_living:1.6,1.55,-3,2.4',
  kitchen: 'old:2.6,1.55,3.4,0.6', sink: 'old:1.2,1.55,1.4,3.3', hall: 'old:-1.2,1.55,6.3,0', cloakroom: 'old:-2.6,1.55,4.2,1.7', bath: 'old_bath:-2.7,1.55,6.2,1.5',
  bedroom: 'old_bedroom:2.6,1.55,6,2.6', closets: 'old_bedroom:2.4,1.55,8.3,1.5', small: 'old_small:-1.4,1.55,7.5,2.6', smalldoor: 'old_small:-2.6,1.55,9,-0.4',
  stair: 'old_cellar:0.4,1.5,4.9,-1.57', fuses: 'old_cellar:-0.1,-0.9,3.2,0', passage: 'old_cellar:2.5,-0.9,6.5,0', garage: 'old_garage:-1.2,1.55,3.2,2.6', laundry: 'old_laundry:-3,1.55,1.6,0.3',
  boiler: 'old_boiler:1.4,1.55,1.6,0.6', storage: 'old_storage:1.3,1.55,6.1,1.2', storage_b: 'old_storage_b:2.4,1.55,8,1.2', nook: 'old_nook:-0.1,1.55,3.8,3.1',
};

const o = options(undefined, ['dark', 'phone', 'story']), names = o._.length && !o._.includes('all') ? o._ : Object.keys(VIEWS), off = o.off?.split(',') ?? [], pulled = o.fuse?.split(',') ?? [];
const views = names.map((n) => { const [space, at] = (VIEWS[n] ?? n).split(':'); if (!at) throw new Error(`no view "${n}". There are: ${Object.keys(VIEWS).join(' ')}`); return { name: n, space, at: at.split(',').map(Number) }; });
const browser = await launch(), out = path.resolve(o.out ?? '.shots/look.png');

/** Every view as a picture, and how bright it is on average (0..255). */
async function pictures(root) {
  const { server, url } = await serve(0, root);
  const { page, errors } = await openGame(browser, url, { query: o.story ? '&story' : '', ...(o.phone ? { viewport: { width: 892, height: 412 }, deviceScaleFactor: 2.625, hasTouch: true, isMobile: true } : {}) });
  await page.evaluate(async ([phone, jitter, use]) => {
    if (!phone && !use) for (const id of ['ui', 'touch']) document.getElementById(id).style.display = 'none';
    game.ps1.settings.ghost = 0; if (jitter !== undefined) (await import('/game/js/ps1/material.js')).globals.uWobble.value = +jitter;
    if (phone || use) { game.ui.close(game.ui.stack[0], 'new'); game.begin = async () => {}; game.input.setTouchVisible(true); game.ui._fade.now = 0; game.ui.fade(0, 0); }
  }, [!!o.phone, o.jitter, !!o.use]);
  const shots = [];
  for (const { space, at: [x, y, z, yaw, pitch = -0.12] } of views) {
    await page.evaluate(async ([space, x, y, z, yaw, pitch, dark, off, pulled, after, phone, use]) => {
      const g = game; g.mode = 'look'; delete g._animate; delete g.update;
      for (const i of pulled) { g.state.switches[`old_meter/fuse_${i}`] = false; g._openAtOnce?.(`old_meter/fuse_${i}`); }
      for (const s of Object.values(g.spaces)) for (const p of s.layout.props) if (p.light || p.opts?.on !== undefined) g.setOn(p.id, dark && p.light ? false : !off.includes(p.id) && !!p.opts?.on, { remember: false });
      g.darkness?.reset(); g.enter(space, g.spaces[space].doors[0].spawn, 0); g.player.teleport({ pos: [x, y - 1.55, z], yaw }); g.player.pitch = pitch;
      g.camera.position.set(x, y, z); g.camera.rotation.set(pitch, yaw, 0);
      for (let t = 0; t < after; t += 1 / 30) g._animate(1 / 30);
      if (use) { g.mode = 'play'; g.space.targets.find((t) => t.id === use).action.run(g); for (let i = 0; i < 90; i++) { g.ui.update(1 / 30); g.update(1 / 30); await null; await null; } }
      g.time = 60; g._animate = () => {}; g.scene.updateMatrixWorld(true); if (use) g.update = () => {}; else if (phone) { g._pick(); g.ui.setWalking(true); g.update = () => {}; } // still from now on, so that two pictures of it are the same
    }, [space, x, y, z, yaw, pitch, !!o.dark, off, pulled, +(o.after ?? 15), !!o.phone, o.use ?? null]);
    await page.waitForTimeout(o.phone || o.use ? 700 : 150); shots.push((await page.screenshot()).toString('base64'));
  }
  server.close(); if (errors.length) console.log(`errors on the page:\n${errors.slice(0, 5).join('\n')}`);
  return shots;
}

/** Runs on a blank page, which can read pictures: brightness, differences, and the sheet. */
const paint = async (shots, others) => {
  const load = (b) => new Promise((f) => { const i = new Image(); i.onload = () => f(i); i.src = `data:image/png;base64,${b}`; }), pics = await Promise.all(shots.map(load)), was = await Promise.all((others ?? []).map(load));
  const read = (i) => { const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height).data; }, grey = (d, i) => d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
  const light = pics.map((i) => { const d = read(i); let s = 0; for (let k = 0; k < d.length; k += 4) s += grey(d, k); return (s * 4) / d.length; });
  const apart = was.map((w, n) => { const a = read(w), b = read(pics[n]); let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) k++; return (k * 400) / a.length; });
  const show = was.length ? pics.flatMap((p, n) => (apart[n] > 0.1 ? [was[n], p] : [])) : pics; if (!show.length) return { light, apart, sheet: null };
  const cols = was.length ? 2 : Math.min(3, Math.ceil(Math.sqrt(show.length))), k = Math.min(1, 1920 / (show[0].width * cols)), w = Math.round(show[0].width * k), h = Math.round(show[0].height * k);
  const c = document.createElement('canvas'); c.width = w * cols; c.height = h * Math.ceil(show.length / cols); const g = c.getContext('2d'); show.forEach((p, n) => g.drawImage(p, (n % cols) * w, Math.floor(n / cols) * h, w, h));
  return { light, apart, sheet: c.toDataURL('image/png').split(',')[1] };
};

let before = null, copy = null; const here = process.cwd();
if (o.compare) { copy = path.join(await mkdtemp(path.join(tmpdir(), 'look-')), 'copy'); execFileSync('git', ['worktree', 'add', '-q', '--detach', copy, o.compare]); }
try {
  const now = await pictures(); if (copy) before = await pictures(copy);
  const blank = await browser.newPage(), { light, apart, sheet } = await blank.evaluate(`(${paint})(${JSON.stringify(now)}, ${JSON.stringify(before)})`);
  if (sheet) { await mkdir(path.dirname(out), { recursive: true }); await writeFile(out, Buffer.from(sheet, 'base64')); }
  if (before) { const d = views.map((v, n) => [v.name, apart[n]]).filter(([, a]) => a > 0.1); console.log(d.length ? `differ, in % of the picture: ${d.map(([n, a]) => `${n} ${a.toFixed(1)}`).join(', ')}\n${path.relative(here, out)}: before and after, side by side` : `all ${views.length} views are the same as in ${o.compare}`); }
  else console.log(`${path.relative(here, out)}: ${views.map((v, n) => `${v.name} (${Math.round(light[n])})`).join(', ')}`);
} finally { if (copy) execFileSync('git', ['worktree', 'remove', '--force', copy]); await browser.close(); }
