// Plays the real game headlessly, reading and steering it through ?debug (window.game). Exits 1 on any failure.
//   node tools/playtest.mjs [--shots] [--only name]
import { mkdir } from 'node:fs/promises';
import { launch } from './browser.mjs';
import { serve } from './serve.mjs';

const shots = process.argv.includes('--shots'), only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
if (shots) await mkdir('.shots/play', { recursive: true });
const { server, url } = await serve();
const browser = await launch();
let failed = 0;
const check = (ok, what) => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}`); if (!ok) failed++; };

/** story: with the keyword in the link. Without it, the game as everybody else sees it. */
async function open({ story = false, save = null, w = 640, h = 288, phone = false, storage = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone });
  if (phone) await ctx.addInitScript(() => { delete Element.prototype.requestFullscreen; }); // a full-screen window cannot be turned
  if (!storage) await ctx.addInitScript(() => { Storage.prototype.getItem = Storage.prototype.setItem = () => { throw new Error('denied'); }; });
  if (save) await ctx.addInitScript(([s, key]) => { if (!sessionStorage.seeded) { localStorage.setItem(key, s); sessionStorage.seeded = '1'; } }, [JSON.stringify(save), story ? 'the-house/story' : 'the-house/home']);
  const page = await ctx.newPage(); page.errors = [];
  page.on('console', (m) => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(m.text()))) page.errors.push(m.text()); });
  page.on('pageerror', (e) => page.errors.push(e.stack ?? String(e)));
  await page.goto(`${url}/game/?debug${story ? '&story' : ''}`);
  await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 });
  await page.waitForTimeout(800);
  page.shot = async (name) => { if (shots) await page.screenshot({ path: `.shots/play/${name}.png` }); };
  /** Wait in game time, so a slow machine sees the same story. Falls back to the clock while a screen is open. */
  page.sleep = async (ms) => { const t = await page.evaluate(() => game.time), w = Date.now(); while (Date.now() - w < ms * 5) { await page.waitForTimeout(80); if (await page.evaluate(([t, ms]) => game.time - t >= ms / 1000, [t, ms])) return; if (Date.now() - w > ms && await page.evaluate(() => game.ui.modal)) return; } };
  page.mode = (m, t = 60000) => page.waitForFunction((x) => window.game.mode === x && !window.game.ui.modal, m, { timeout: t });
  page.tap = async (k, hold = 90) => { await page.keyboard.down(k); await page.waitForTimeout(hold); await page.keyboard.up(k); await page.waitForTimeout(120); };
  /** From the title to standing in the living room. */
  page.start = async () => { for (let i = 0; i < 40 && await page.evaluate(() => game.mode === 'title'); i++) { await page.tap('Enter'); await page.waitForTimeout(700); } await page.waitForFunction(() => game.awaitingStand, null, { timeout: 60000 }); await page.shot('wake'); await page.tap('KeyW', 200); await page.mode('play'); };
  /** Stand in front of a target and look at it. Uses the real player, walls and target picking. */
  page.face = (id, dist = 1.0) => page.evaluate(async ([id, dist]) => {
    const g = window.game, t = g.space.targets.find((x) => x.id === id); if (!t) return { err: `no target ${id} in ${g.spaceId}` };
    const { slide } = await import('/game/js/house/collide.js');
    let best = null;
    const radii = []; for (let r = dist; r < 1.9; r += 0.12) radii.push(r); for (let r = dist - 0.12; r > 0.4; r -= 0.12) radii.push(r); // closer than comfortable only where there is no room to step back
    for (const r of radii) for (let a = 0; a < 6.28; a += 0.26) {
      const x = t.center.x + Math.sin(a) * r, z = t.center.z + Math.cos(a) * r; if (!g.space.roomAt(x, z)) continue;
      const s = slide({ x, z }, 0, 0, g.space.colliders, 0.28); if (Math.hypot(s.x - x, s.z - z) > 0.02) continue;
      const y = g.space.floorY(x, z), eye = y + g.player.eyeHeight, yaw = Math.atan2(x - t.center.x, z - t.center.z), pitch = Math.atan2(t.center.y - eye, Math.hypot(x - t.center.x, z - t.center.z));
      if (Math.abs(pitch) > 1.3) continue;
      g.player.teleport({ pos: [x, y, z], yaw }); g.player.pitch = pitch; g.player.update(0, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } }, g.space); g.camera.updateMatrixWorld(true);
      g._pick(); if (g.target?.id === id) return { ok: true }; best ??= g.target?.id ?? 'nothing';
    }
    return { err: `${id}: got ${best}` };
  }, [id, dist]);
  page.use = async (id) => { const r = await page.face(id); if (r.err) { check(false, `reach ${r.err}`); return false; } await page.waitForTimeout(150); await page.tap('KeyE'); return true; };
  /** Open a closet, see that it can be shut from the same place, and shut it. */
  page.closet = async (id) => { if (!await page.use(id)) return; await page.sleep(1100); const open = await page.evaluate((k) => game._openLevel?.[k] === 1 && game.target?.id === k && game._verb === 'Close', id); await page.shot(id.split('/')[0]); await page.tap('KeyE'); await page.sleep(900); check(open && await page.evaluate((k) => game._openLevel[k] === 0, id), `${id} opens, and shuts from where you stand`); };
  /** Blow the whistle, with the keys: journal, up to the tabs or down past the foot, the page of things, A. */
  page.blow = async () => { await page.tap('KeyJ'); await page.waitForTimeout(500); if (await page.evaluate(() => game.ui.stack[0].open === 0)) for (const k of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown']) await page.tap(k); await page.shot('things'); await page.tap('KeyE'); await page.waitForTimeout(300); };
  /** Walk there with W held down, looking where you go; at the end look along `yaw`. */
  page.walk = async (points, yaw) => {
    await page.keyboard.down('KeyW');
    for (const [x, z] of points) await page.waitForFunction(([x, z]) => { const p = game.player, dx = x - p.position.x, dz = z - p.position.z; p.yaw = Math.atan2(-dx, -dz); p.pitch = 0; return Math.hypot(dx, dz) < 0.12; }, [x, z], { timeout: 40000 });
    await page.keyboard.up('KeyW'); if (yaw !== undefined) await page.evaluate((y) => { game.player.yaw = y; }, yaw);
  };
  /** From the doorway of the living room to the dining room window, on foot. */
  page.toWindow = async (x = 1.2) => { await page.evaluate(() => game.enter('old_living', game.spaces.old_living.doors.find((d) => d.id === 'glass').spawn)); await page.walk([[-0.9, -0.65], [0.55, -0.65], [0.5, -2.9], [x, -3.17]], 0); };
  /** The wolf, as the player would see it. */
  page.wolf = () => page.evaluate(() => { const w = game.events.list.find((e) => e.event.id === 'wolf_at_window').actor.wolf, g = game.spaces.old_living.group.getObjectByName('wolf'); let n = 0; g.traverseVisible((o) => { if (o.isMesh) n++; }); return { seen: n > 0, x: g.position.x + w.at(), jaw: w.parts.jaw.rotation.x, running: game.events.running, sounds: window.heard?.length ?? 0 }; });
  page.listen = () => page.evaluate(() => { window.heard = []; const play = game.audio.play.bind(game.audio); game.audio.play = (n, o) => { if (/wolf|thud/.test(n)) heard.push(n); return play(n, o); }; });
  /** From the journal to the title. Returns while the picture is still fading. */
  page.leave = async () => { await page.tap('KeyJ'); await page.sleep(400); await page.evaluate(() => game.ui.stack[0]._leave()); await page.waitForTimeout(400); await page.tap('ArrowRight'); await page.keyboard.press('Enter'); await page.waitForFunction(() => !game.ui.modal); };
  page.title = () => page.waitForFunction(() => game.mode === 'title' && game.ui.stack.length === 1, null, { timeout: 60000 });
  page.door = async (id, to) => { if (!await page.use(id)) return; await page.waitForFunction((s) => game.spaceId === s && game.mode === 'play', to, { timeout: 60000 }).catch(() => {}); check(await page.evaluate(() => game.spaceId) === to, `${id} leads to ${to}`); await page.waitForTimeout(900); };
  return page;
}
const noErrors = (page) => check(page.errors.length === 0, `no console errors${page.errors.length ? `: ${page.errors.slice(0, 3).join(' | ')}` : ''}`);
const has = (page, id) => page.evaluate((x) => game.state.has(x), id);

const scenarios = {
  /** The game as it opens: midnight in the garden, then the sofa. */
  async opening() {
    let page = await open(); await page.shot('home_title');
    check(await page.evaluate(() => game.mode === 'title' && Object.keys(game.spaces).join() === 'old,old_living,old_bath,old_bedroom,old_small,old_cellar,old_garage,old_nook,old_laundry,old_boiler,old_storage,old_storage_b,dream_house,dream_cave'), 'the title screen, and every part of the house');
    check(!await page.evaluate(() => game.ui.stack[0].hasSave), 'nothing to continue yet');
    await page.start(); await page.shot('home_start'); check(await page.evaluate(() => game.spaceId === 'old_living' && game.space.roomAt(game.player.position.x, game.player.position.z) != null), 'standing in the living room');
    const z = await page.evaluate(() => game.player.position.z); await page.keyboard.down('KeyW'); await page.sleep(900); await page.keyboard.up('KeyW'); check(await page.evaluate((z) => game.player.position.z - z > 0.3, z), 'walking works');
    for (const s of await page.evaluate(() => Object.keys(game.spaces))) {
      const ids = await page.evaluate((s) => { const g = game, d = g.spaces[s].doors[0]; g.enter(s, d.spawn); return g.space.targets.filter((t) => !t.action.when || t.action.when(g)).map((t) => t.id); }, s), bad = [];
      for (const id of ids) { const r = await page.face(id); if (r.err) bad.push(r.err); } check(bad.length === 0, `${s}: all ${ids.length} targets reachable ${bad.join('; ')}`);
    }
    for (const [space, door] of [['old', 'out']]) { await page.evaluate((s) => game.enter(s, game.spaces[s].doors[0].spawn), space); await page.use(`${space}/${door}`); await page.sleep(500); check(await page.evaluate((s) => game.spaceId === s && game.mode === 'play' && /Locked/.test(game.ui._caption?.text ?? document.body.innerText), space), `${space}/${door} is locked`); }
    await page.evaluate(() => game.enter('old_living', game.spaces.old_living.doors[0].spawn)); await page.use('old_fire'); await page.sleep(700); check(await has(page, 'old_fire'), 'the fire is written down');
    await page.leave(); await page.title(); check(await page.evaluate(() => game.ui.stack[0].hasSave), 'the title offers Continue'); await page.waitForTimeout(1200); await page.shot('home_title_continue');
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(800); await page.start(); check(await has(page, 'old_fire') && await page.evaluate(() => game.spaceId === 'old_living'), 'and it is all still there after closing the tab');
    await page.evaluate(() => game.enter('old_living', game.spaces.old_living.doors[1].spawn)); await page.use('old_porch_door'); await page.sleep(400); check(await page.evaluate(() => game.spaceId === 'old_living' && game.mode === 'play'), 'the porch door stays shut');
    check(await page.evaluate(() => ['old', 'old_living'].every((s) => !!game.spaces[s].group.getObjectByName('garden'))), 'the garden is outside the kitchen, the dining room and the living room');
    noErrors(page); await page.context().close();
  },
  /** What you leave switched on or off, and what you have written down, is there when you come back. */
  async things() {
    const page = await open(); await page.start();
    await page.use('old_dining_switch'); await page.sleep(600); check(await page.evaluate(() => !game.isOn('old_dining_lamp')), 'the lamp goes out'); await page.shot('dining_dark');
    await page.use('old_fire'); await page.sleep(700); check(await has(page, 'old_fire'), 'the fire is written down');
    await page.tap('KeyJ'); await page.sleep(900); await page.shot('journal'); check(await page.evaluate(() => game.ui.modal), 'journal opens'); await page.tap('Escape'); await page.mode('play'); check(true, 'journal closes');
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(1200);
    await page.start(); check(await has(page, 'old_fire') && !await page.evaluate(() => game.isOn('old_dining_lamp')), 'save restores journal and switches');
    noErrors(page); await page.context().close();
  },
  /** The kitchen from the scan. */
  async old() {
    const page = await open(); await page.start(); await page.door('old_living/kitchen', 'old');
    await page.use('old_coats'); await page.sleep(1500); check(await has(page, 'old_coats'), 'coats');
    await page.use('old_table'); await page.sleep(1500); check(await has(page, 'old_kitchen'), 'the other kitchen'); await page.sleep(3000); await page.shot('old_table');
    for (const id of ['old_fridge', 'old_clock', 'old_cat', 'old_poster', 'old_sideboard', 'old_chair_b', 'old_portrait_b', 'old_dresser', 'old_ball']) { await page.use(id); await page.sleep(400); check(await page.evaluate(() => !!game.ui._caption), id); }
    for (const i of [0, 1, 2]) { // the drawers under the screen: out, all the way, and in again
      const id = `old_sideboard/drawer_${i}`, at = () => page.evaluate((d) => ({ level: game._openLevel?.[d] ?? 0, verb: game._verb, target: game.target?.id, others: Object.entries(game._openLevel ?? {}).filter(([k, v]) => k !== d && v > 0).length }), id);
      await page.use(id); await page.sleep(350); const part = (await at()).level; await page.sleep(1000); const out = await at(); if (i === 1) await page.shot('old_drawer');
      check(part > 0 && part < 1 && out.level === 1 && out.others === 0, `drawer ${i} slides out (${part.toFixed(2)} on the way)`); check(out.target === id && out.verb === 'Close', `drawer ${i} can be closed from where you stand (${out.target}, ${out.verb})`);
      await page.tap('KeyE'); await page.sleep(1300); check((await at()).level === 0, `drawer ${i} slides in`);
    }
    const lost = await page.evaluate(() => { // from everywhere one can stand: whichever drawer E would open, the same look closes it again
      const g = game, bad = []; let tried = 0; const doors = {};
      for (let x = 0.75; x < 1.6; x += 0.2) for (let z = 0.7; z < 2.4; z += 0.2) for (let yaw = 0.7; yaw < 2.5; yaw += 0.12) for (let pitch = -1; pitch < -0.2; pitch += 0.1) {
        g.camera.position.set(x, 1.55, z); g.camera.rotation.set(pitch, yaw, 0); g.camera.updateMatrixWorld(true); g._pick(); const id = g.target?.id; if (!id?.includes('/drawer_')) continue;
        const part = id.split('/')[1]; tried++; doors[part] = (doors[part] ?? 0) + 1; for (const k of [0.3, 1]) { g.props.get('old_sideboard').userData.set(part, k); g._pick(); if (g.target?.id !== id) bad.push(`${id} at ${k} -> ${g.target?.id}`); } g.props.get('old_sideboard').userData.set(part, 0);
      }
      return { tried, doors, bad: bad.length, some: bad.slice(0, 3) };
    });
    check(lost.tried > 100 && Object.keys(lost.doors).length === 3 && lost.bad === 0, `the same look opens and closes a drawer, from ${lost.tried} places ${JSON.stringify(lost.doors)} ${lost.bad ? `${lost.bad} lost: ${lost.some.join('; ')}` : ''}`);
    await page.use('old_sideboard/drawer_1'); await page.sleep(300); await page.tap('KeyE'); await page.sleep(1300); check(await page.evaluate(() => game._openLevel['old_sideboard/drawer_1'] === 0), 'a drawer pushed back before it is all the way out');
    await page.use('old_tap'); await page.sleep(900); check(await page.evaluate(() => game.isOn('old_tap')), 'the tap runs'); await page.shot('old_tap'); await page.use('old_tap'); await page.sleep(2500);
    for (const running of [false, true]) { // a glass of water, with the tap off and with it running
      const before = await page.evaluate((on) => { game.setOn('old_tap', on); const { x, y, z } = game.prop('old_glass').position; return [x, y, z]; }, running), view = () => page.evaluate(() => [game.camera.rotation.x, game.camera.rotation.y]);
      if (!await page.use('old_glass')) break; const looked = await page.evaluate(() => [game.player.pitch, game.player.yaw]);
      await page.waitForFunction(() => game.prop('old_glass').userData.parts.water.scale.y > 0.5 && game.prop('old_glass').userData.parts.water.visible, null, { timeout: 60000 }); check(await page.evaluate(() => game.isOn('old_tap')), 'the glass fills from a running tap'); await page.shot('water_filling');
      await page.waitForFunction(() => game.prop('old_glass').rotation.x ** 2 > 0.5, null, { timeout: 60000 }).catch(() => {}); await page.shot('water_drinking'); await page.mode('play');
      const end = await page.evaluate(() => { const { x, y, z } = game.prop('old_glass').position; return { at: [x, y, z], on: game.isOn('old_tap'), said: !!game.ui._caption, full: game.prop('old_glass').userData.parts.water.visible }; }), eyes = await view();
      check(end.said && !end.full && end.on === running && end.at.every((v, i) => Math.abs(v - before[i]) < 1e-6) && eyes.every((v, i) => Math.abs(Math.sin((v - looked[i]) / 2)) < 0.02), `a glass of water, drunk and put back, and the tap left as it was (${running ? 'on' : 'off'})`); await page.shot('water_said');
    }
    await page.evaluate(() => game.setOn('old_tap', false));
    await page.use('old_switch'); await page.sleep(1200); check(await page.evaluate(() => !game.isOn('old_bulb')), 'the light goes out'); await page.shot('old_dark');
    noErrors(page); await page.context().close();
  },
  /** Five glasses of water, and all that comes of it, played with the real controls; and leaving in the middle of it. */
  async five_glasses() {
    const page = await open(); await page.start(); await page.door('old_living/kitchen', 'old');
    await page.use('old_glass'); await page.waitForFunction(() => game.glasses === 1, null, { timeout: 60000 }); await page.mode('play'); check(true, 'one glass');
    await page.evaluate(() => { game.glasses = 4; game.player.teleport({ pos: [-1.2, 0, 4], yaw: 0 }); }); await page.sleep(200); check(await page.evaluate(() => game.glasses === 0), 'outside the kitchen the count is lost');
    const drink = async () => { await page.evaluate(() => { game.player.teleport({ pos: [1.5, 0, 3.0], yaw: 0 }); game.glasses = 4; }); await page.use('old_glass'); await page.waitForFunction(() => game.events.running === 'five_glasses', null, { timeout: 60000 }); };
    await drink(); await page.waitForFunction(() => game.spaceId === 'dream_house', null, { timeout: 60000 }); check(await page.evaluate(() => !game.target && game.ps1.dream > 0.5), 'the fifth lets the house go'); await page.sleep(8000); await page.shot('dream_kitchen');
    await page.evaluate(() => { const c = game.prop('dream_high_door').userData.parts.handle.getWorldPosition(game.player.position.clone()), x = c.x + 0.75, z = 2.75; game.player.teleport({ pos: [x, 0, z], yaw: Math.atan2(x - c.x, z - c.z) }); game.player.pitch = 0.1; }); await page.sleep(300); check(await page.evaluate(() => game._label === 'the door'), 'the absurd cupboard door can be reached'); const swung = () => page.evaluate(() => Math.PI - game.prop('dream_high_door').rotation.y);
    await page.tap('KeyE'); await page.sleep(1500); const let_go = await swung(); await page.keyboard.down('KeyE'); await page.sleep(300); await page.keyboard.down('KeyS'); await page.sleep(1500); const soon = await swung(); await page.sleep(5000); const later = await swung(); await page.shot('dream_door'); await page.keyboard.up('KeyS'); await page.keyboard.up('KeyE');
    check(let_go < 0.1 && soon < 0.45 && later > 0.5, `it opens slowly, and only while you hold it and walk backwards (${let_go.toFixed(2)}, ${soon.toFixed(2)}, ${later.toFixed(2)})`);
    await page.leave(); await page.title(); check(await page.evaluate(() => game.ps1.dream === 0 && game.events.running === null && game.spaces.old.targets.length > 20), 'leaving in the middle of it leaves nothing behind');
    await page.start(); await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn)); await drink(); await page.waitForFunction(() => game.spaceId === 'dream_house', null, { timeout: 60000 });
    await page.evaluate(() => game.player.teleport({ pos: [-1.2, 0, 36], yaw: Math.PI })); await page.walk([[-1.2, 47.5]], Math.PI); await page.evaluate(() => { game.player.pitch = -0.35; }); await page.sleep(400); await page.shot('dream_cart');
    await page.tap('KeyE'); await page.waitForFunction(() => game.spaceId === 'dream_cave', null, { timeout: 60000 }); await page.sleep(6000); await page.shot('dream_ride');
    await page.waitForFunction(() => game.player.enabled, null, { timeout: 120000 }); check(await page.evaluate(() => Math.abs(game.player.position.y) < 0.01), 'the cart stops at the bottom, and you get out'); await page.shot('dream_cave');
    await page.walk([[0.2, 2], [-0.5, -4]], 0); const ok = await page.waitForFunction(() => game._label === 'the strange wise cat', null, { timeout: 60000 }).then(() => true, () => false); check(ok, 'somebody is there'); await page.shot('dream_cat');
    for (let i = 0; i < 3; i++) { await page.tap('KeyE'); await page.sleep(600); if (i === 0) check(await page.evaluate(() => /so long to find me/.test(document.querySelector('.caption')?.textContent ?? '')), 'it speaks'); }
    await page.waitForFunction(() => game.spaceId === 'old' && game.mode === 'play', null, { timeout: 60000 }); check(await page.evaluate(() => game.events.running === null && game.ps1.dream === 0 && game.prop('old_glass').position.y === 0.9 && game.space.targets.length > 20), 'and you are in the kitchen, as it always was'); await page.shot('dream_over');
    noErrors(page); await page.context().close();
  },
  /** The other way out of it: past the cat, and down to where the world is drawn another way. */
  async go_deeper() {
    const page = await open(); await page.start(); await page.evaluate(() => { game.enter('old', game.spaces.old.doors[0].spawn); game.player.teleport({ pos: [1.5, 0, 3], yaw: 0 }); game.glasses = 5; });
    await page.waitForFunction(() => game.spaceId === 'dream_house', null, { timeout: 60000 }); await page.evaluate(() => { game.player.teleport({ pos: [-1.2, 0, 48], yaw: Math.PI }); game.player.pitch = -0.35; }); await page.sleep(400); check(await page.evaluate(() => game._verb === 'Go deeper'), 'the cart at the end of the hall'); await page.tap('KeyE');
    await page.waitForFunction(() => game.spaceId === 'dream_cave' && game.player.enabled, null, { timeout: 120000 }); await page.evaluate(() => { game.player.teleport({ pos: [1.3, 0, 8.9], yaw: 1.57 }); game.player.pitch = -0.7; }); await page.sleep(400); check(await page.evaluate(() => game._verb === 'Go deeper'), 'and at the bottom of the first ride, whatever the cat may say'); await page.tap('KeyE');
    await page.waitForFunction(() => game.camera.position.y < -30, null, { timeout: 120000 }); await page.shot('deep_ride'); check(await page.evaluate(() => game.ps1.fine === 1 && game.ps1.height === game.ps1.finest), 'down there the picture is clean');
    await page.waitForFunction(() => game.player.enabled, null, { timeout: 120000 }); await page.sleep(500); await page.shot('deep_island'); await page.walk([[3, -146.5], [0.4, -151], [0, -157.6]], 0);
    await page.waitForFunction(() => game.spaceId === 'old' && game.mode === 'play', null, { timeout: 60000 }); check(await page.evaluate(() => game.ps1.fine === 0 && game.ps1.height === 240 && game.camera.far === 60 && game.events.running === null && game.space.targets.length > 20), 'through the gate, and awake, in the old picture'); await page.shot('deep_over');
    noErrors(page); await page.context().close();
  },
  /** The whistle in the middle drawer: found, kept, blown. */
  async whistle() {
    const page = await open({ story: true }), id = 'old_sideboard/whistle', kitchen = () => page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn)); await page.start(); await kitchen();
    check((await page.face(id)).err !== undefined, 'a whistle in a shut drawer cannot be taken');
    await page.use('old_sideboard/drawer_1'); await page.sleep(1300); await page.shot('whistle_drawer'); await page.evaluate(async () => { (await import('/game/js/ps1/material.js')).globals.uWobble.value = 4; }); await page.waitForTimeout(200); await page.shot('whistle_drawer_jitter');
    const missed = await page.evaluate(() => { // from everywhere one can stand: the look that opened the drawer finds the whistle
      const g = game, prop = g.prop('old_sideboard').userData, bad = []; let tried = 0;
      for (let x = 0.75; x < 1.6; x += 0.2) for (let z = 0.7; z < 2.4; z += 0.2) for (let yaw = 0.7; yaw < 2.5; yaw += 0.12) for (let pitch = -1; pitch < -0.2; pitch += 0.1) {
        g.openState.set('old_sideboard/drawer_1', false); prop.set('drawer_1', 0); g.camera.position.set(x, 1.55, z); g.camera.rotation.set(pitch, yaw, 0); g.camera.updateMatrixWorld(true); g._pick(); if (g.target?.id !== 'old_sideboard/drawer_1') continue;
        g.openState.set('old_sideboard/drawer_1', true); prop.set('drawer_1', 1); g._pick(); tried++; if (g._verb !== 'Take') bad.push(`${g._verb} ${g._label}`);
      }
      g.openState.set('old_sideboard/drawer_1', true); prop.set('drawer_1', 1); // as it was
      return { tried, bad: bad.length, some: bad.slice(0, 3) };
    });
    check(missed.tried > 100 && missed.bad === 0, `whoever opens the drawer is offered the whistle, from ${missed.tried} places ${missed.bad ? JSON.stringify(missed) : ''}`);
    await page.use(id); await page.waitForTimeout(700); await page.shot('whistle_held');
    check(await page.evaluate(() => game.ui.modal && JSON.parse(localStorage['the-house/story']).items.join() === 'dog_whistle'), 'held up to look at, and already kept');
    await page.reload(); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); await page.waitForTimeout(800); await page.start(); await kitchen();
    check(await page.evaluate(() => game.state.carries('dog_whistle')), 'closing the tab while looking at it does not lose it');
    await page.use('old_sideboard/drawer_1'); await page.sleep(1300); check(await page.evaluate(() => !game.prop('old_sideboard').userData.parts.whistle.visible) && (await page.face(id)).err !== undefined, 'the drawer is empty now'); await page.shot('whistle_gone');
    await page.blow(); check(await page.evaluate(() => !game.ui.modal && /^Nothing/.test(game.ui._caption?.type.text ?? '') && game.state.knows('whistle_blown')), 'blown from the journal, and nothing is heard'); await page.shot('whistle_blown');
    noErrors(page); await page.context().close();
  },
  /** From the drawer to the window, with the keys all the way. */
  async wolf() {
    const page = await open({ story: true }); await page.start(); await page.listen(); await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn));
    await page.use('old_sideboard/drawer_1'); await page.sleep(1300); await page.use('old_sideboard/whistle'); await page.waitForTimeout(600); await page.tap('Escape'); await page.mode('play');
    await page.blow(); await page.door('old/glass', 'old_living'); check((await page.wolf()).seen === false, 'nothing yet');
    const gpu = () => page.evaluate(() => { const { programs, memory } = game.ps1.renderer.info; return [programs.length, memory.textures, memory.geometries].join(); }), before = await gpu();
    await page.evaluate(() => { window.longest = 0; let last = performance.now(); const f = (t) => { longest = Math.max(longest, t - last); last = t; requestAnimationFrame(f); }; requestAnimationFrame(f); });
    await page.toWindow(1.2); await page.waitForFunction(() => game.events.running, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(150); await page.shot('wolf_1'); const w = await page.wolf();
    check(w.seen && w.running === 'wolf_at_window' && Math.abs(w.x - 1.26) < 0.1, `the wolf is there (${JSON.stringify(w)})`); check(await gpu() === before, `nothing had to be made ready for it (${before} -> ${await gpu()})`); console.log(`       longest frame on the way and as it appears: ${await page.evaluate(() => Math.round(longest))} ms`);
    check(await page.evaluate(() => !document.querySelector('.hud').classList.contains('has-prompt')), 'no words across its face');
    await page.keyboard.down('KeyD'); await page.waitForFunction(() => game.player.position.x > 1.9, null, { timeout: 8000 }).catch(() => {}); await page.keyboard.up('KeyD'); await page.sleep(900); await page.shot('wolf_2'); check(Math.abs((await page.wolf()).x - 1.94) < 0.1, `it follows (${(await page.wolf()).x.toFixed(2)})`);
    await page.waitForFunction(() => !game.events.running, null, { timeout: 30000 }); await page.waitForTimeout(200); await page.shot('wolf_gone'); const n = (await page.wolf()).sounds; check(!(await page.wolf()).seen && n > 10, `and is gone (${n} sounds)`);
    await page.sleep(10000); check(!(await page.wolf()).seen && (await page.wolf()).sounds === n, 'for good'); await page.blow(); check(/longer/.test(await page.evaluate(() => game.ui._caption?.type.text ?? '')), 'the whistle is answered differently');
    noErrors(page); await page.context().close();
  },
  /** Interrupted by the journal, by a door, and by leaving. */
  async wolf_paused() {
    const save = { version: 1, fragments: ['old_fire'], items: ['dog_whistle'], facts: { whistle_blown: true }, switches: {}, flags: {} };
    let page = await open({ story: true, save }); await page.start(); await page.listen(); await page.toWindow(); await page.waitForFunction(() => game.events.running); await page.sleep(700);
    await page.tap('KeyJ'); await page.waitForTimeout(300); const a = await page.wolf(); await page.waitForTimeout(2000); const b = await page.wolf(); check(a.seen && JSON.stringify(a) === JSON.stringify(b), `it stands still behind the journal (${JSON.stringify([a, b])})`);
    await page.tap('Escape'); await page.mode('play'); await page.sleep(700); check((await page.wolf()).sounds > a.sounds, 'and goes on afterwards');
    await page.leave(); await page.title(); await page.start(); check(!(await page.wolf()).seen, 'left for the title in the middle: gone'); await page.toWindow(); await page.sleep(6000); check(!(await page.wolf()).seen, 'and it does not come back'); noErrors(page); await page.context().close();
  },
  async wolf_door() {
    const save = { version: 1, fragments: ['old_fire'], items: ['dog_whistle'], facts: { whistle_blown: true }, switches: { old_dining_lamp: false, old_floor_lamp: false }, flags: {} };
    const page = await open({ story: true, save }); await page.start(); await page.toWindow(1.95); await page.waitForFunction(() => game.events.running); await page.sleep(300); await page.shot('wolf_dark');
    await page.evaluate(() => { game.goThrough('old_living', 'kitchen'); }); await page.waitForFunction(() => game.spaceId === 'old' && game.mode === 'play', null, { timeout: 60000 }); check(!(await page.wolf()).seen, 'through a door in the middle: gone');
    await page.toWindow(); await page.sleep(5000); check(!(await page.wolf()).seen, 'and it does not come back'); noErrors(page); await page.context().close();
  },
  async no_whistle() {
    const page = await open({ story: true }); await page.start(); await page.toWindow(); await page.sleep(9000); check(!(await page.wolf()).seen, 'without the whistle nobody comes'); await page.shot('window_quiet');
    await page.evaluate(() => { game.state.take('dog_whistle'); }); await page.sleep(9000); check(!(await page.wolf()).seen, 'nor while it has not been blown'); noErrors(page); await page.context().close();
  },
  /** The plain link: no whistle, no wolf, whatever is in the save; and the keyword finds its way through the front page. */
  async explore() {
    const page = await open({ save: { version: 1, fragments: ['old_fire'], items: [], facts: { whistle_blown: true }, switches: {}, flags: {} } }); await page.start();
    check(await page.evaluate(() => game.play === 'explore' && game.events.list.map((e) => e.event.id).join() === 'five_glasses' && !game.spaces.old_living.group.getObjectByName('wolf')), 'nothing frightening is even built');
    await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn)); await page.use('old_sideboard/drawer_1'); await page.sleep(1300); check((await page.face('old_sideboard/whistle')).err !== undefined && !await page.evaluate(() => game.prop('old_sideboard').userData.parts.whistle.visible), 'the middle drawer is empty'); await page.shot('explore_drawer');
    await page.tap('KeyJ'); await page.sleep(500); check(await page.evaluate(() => document.querySelectorAll('.journal-tab').length) === 0, 'the journal has notes only'); await page.tap('Escape'); await page.mode('play');
    await page.toWindow(); await page.sleep(8000); check(await page.evaluate(() => game.mode === 'play' && game.target?.id === 'old_living/window'), 'eight seconds at the window, and only the garden');
    check(await page.evaluate(() => document.querySelector('link[rel=manifest]').href.endsWith('/manifest.webmanifest')), 'its icon opens the same');
    await page.evaluate(() => localStorage.removeItem('the-house/story')); await page.goto(`${url}/?Story&debug`); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 });
    check(await page.evaluate(() => game.play === 'story' && !game.state.begun && game.events.list.length > 0 && document.querySelector('link[rel=manifest]').href.endsWith('/story.webmanifest')), 'the short link with the keyword opens the story, with a journal of its own');
    await page.goto(`${url}/?debug`); await page.waitForFunction(() => window.game?.mode === 'title', null, { timeout: 60000 }); check(await page.evaluate(() => game.play === 'explore' && game.state.has('old_fire')), 'and the plain one explores again, journal and all');
    noErrors(page); await page.context().close();
  },
  /** The rest of that house: every room of it, down to the cellar. */
  async rooms() {
    const page = await open(); await page.start(); await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn));
    await page.use('old/window'); await page.sleep(900); check(await has(page, 'forest'), 'the forest');
    // come in anywhere, turn round, and the way out is in front of you
    const stuck = await page.evaluate(() => { const g = game, bad = []; for (const id of Object.keys(g.spaces).filter((k) => !k.startsWith('dream_'))) for (const d of g.spaces[id].doors) { g.enter(id, d.spawn); g.player.yaw += Math.PI; g.player.pitch = 0; g.player.update(0, { move: { x: 0, y: 0 }, look: { x: 0, y: 0 } }, g.space); g.camera.updateMatrixWorld(true); g._pick(); if (g.target?.id !== `${id}/${d.id}`) bad.push(`${id}/${d.id}: ${g.target?.id}`); } g.enter('old', g.spaces.old.doors[0].spawn); return bad; });
    check(stuck.length === 0, `turning round finds the door ${stuck.join('; ')}`);
    await page.door('old/glass', 'old_living'); await page.shot('living'); await page.use('old_fire'); await page.sleep(900); check(await has(page, 'old_fire'), 'the fire');
    // on foot, through the doorway beside the fire
    await page.evaluate(() => game.player.teleport({ pos: [-0.9, 0, -0.65], yaw: -Math.PI / 2 })); await page.keyboard.down('KeyW'); await page.waitForFunction(() => game.player.position.x > 0.6, null, { timeout: 20000 }).catch(() => {}); await page.keyboard.up('KeyW');
    check(await page.evaluate(() => game.player.position.x > 0.6), 'walked into the dining room'); await page.use('old_dining_table'); await page.sleep(900); check(await has(page, 'old_dining'), 'two plates'); await page.shot('dining');
    await page.door('old_living/kitchen', 'old'); await page.door('old/bath', 'old_bath'); await page.shot('bath'); await page.use('old_tub'); await page.sleep(400); check(await page.evaluate(() => !!game.ui._caption), 'the bath'); await page.door('old_bath/out', 'old');
    await page.door('old/bedroom', 'old_bedroom'); for (const i of [1, 2]) await page.closet(`old_closet_${i}/door`); await page.use('old_double_bed'); await page.sleep(900); check(await has(page, 'old_bed'), 'the big bed'); await page.use('old_bedside_a'); await page.sleep(900); check(await page.evaluate(() => !game.isOn('old_bedside_a')), 'a lamp goes out'); await page.shot('bedroom'); await page.door('old_bedroom/out', 'old');
    await page.door('old/small', 'old_small'); await page.use('old_drawing'); await page.sleep(900); check(await has(page, 'old_small'), 'the drawing'); await page.shot('small'); await page.closet('old_white_closet/door'); await page.door('old_small/out', 'old');
    noErrors(page); await page.context().close();
  },
  /** Down the stair on foot, and every room there. */
  async cellar() {
    const page = await open(); await page.start(); await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn));
    await page.door('old/cellar', 'old_cellar'); await page.shot('stairhead'); await page.keyboard.down('KeyW');
    await page.waitForFunction(() => { const p = game.player; p.yaw = p.position.x < 1.2 ? -Math.PI / 2 : 0; p.pitch = -0.4; return p.position.y < -2.45 && p.position.z < 3.3; }, null, { timeout: 40000 }).catch(() => {}); await page.keyboard.up('KeyW');
    check(await page.evaluate(() => game.player.position.y < -2.44), 'walked down to the cellar'); await page.shot('cellar'); await page.use('old_meter'); await page.sleep(1500); check(await page.evaluate(() => game.mode === 'closer'), 'the fuses'); await page.tap('Escape'); await page.sleep(1200);
    // every room down there, by its door and back
    await page.door('old_cellar/deep', 'old_boiler'); await page.shot('boiler'); await page.use('old_boiler_switch'); await page.sleep(900); check(await page.evaluate(() => !game.isOn('old_boiler_lamp')), 'the boiler room goes dark'); await page.shot('boiler_dark'); await page.door('old_boiler/out', 'old_cellar');
    await page.door('old_cellar/garage', 'old_garage'); await page.shot('garage'); await page.use('old_garage_switch'); await page.sleep(900); check(await page.evaluate(() => !game.isOn('old_garage_strip_n') && !game.isOn('old_garage_strip_s')), 'one switch, both lamps'); await page.use('old_garage_doors'); await page.sleep(400); check(await page.evaluate(() => game.spaceId === 'old_garage' && !!game.ui._caption), 'the way out is barred');
    await page.door('old_garage/laundry', 'old_laundry'); await page.shot('laundry'); await page.door('old_laundry/out', 'old_garage'); await page.door('old_garage/out', 'old_cellar'); await page.door('old_cellar/nook', 'old_nook'); await page.shot('nook'); await page.door('old_nook/out', 'old_cellar');
    await page.evaluate(() => game.player.teleport({ pos: [2.4, -2.4545, 3.1], yaw: Math.PI })); await page.walk([[2.4, 5], [2.4, 6.6]], Math.PI); await page.shot('long'); check(await page.evaluate(() => Math.abs(game.player.position.y + 2.4545) < 0.01), 'level all along the long passage');
    await page.door('old_cellar/storage', 'old_storage'); await page.shot('storage'); await page.door('old_storage/out', 'old_cellar'); await page.door('old_cellar/storage_b', 'old_storage_b'); await page.shot('storage_b'); await page.door('old_storage_b/out', 'old_cellar');
    noErrors(page); await page.context().close();
  },
  /** The fuse box: every fuse can be aimed at, out and in, and the house does as it should. In the mode everybody sees. */
  async fuses() {
    const page = await open(); await page.start();
    const out = (i) => page.evaluate((i) => game.state.switches[`old_meter/fuse_${i}`] === false, i), lit = (id) => page.evaluate((id) => game.isLit(id), id);
    const box = () => page.evaluate(() => { game.enter('old_cellar', game.spaces.old_cellar.doors[0].spawn); game.player.teleport({ pos: [-0.1, -2.4545, 3.1], yaw: 0 }); });
    let stood; const say = () => page.evaluate(() => document.querySelector('.closer .spot-use')?.textContent.replace(/^AE/, '') ?? null), closer = async () => { await page.use('old_meter'); stood = await page.evaluate(() => { const { x, y, z } = game.player.position; return [x, y + game.player.eyeHeight, z]; }); await page.waitForFunction(() => game.mode === 'closer' && game.ui.stack.length === 1, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(400); };
    const away = async () => { await page.tap('Escape'); await page.waitForFunction(() => game.mode === 'play', null, { timeout: 20000 }).catch(() => {}); };
    /** Move the ring there, one press at a time, and use the fuse. */
    const press = async (i) => { for (let n = 0; n < 12; n++) { const at = await page.evaluate(() => game.ui.stack[0].index); if (at === i) break; await page.tap(at % 9 !== i % 9 ? (at % 9 < i % 9 ? 'ArrowRight' : 'ArrowLeft') : at < i ? 'ArrowDown' : 'ArrowUp'); } await page.tap('KeyE'); await page.sleep(1500); };
    await box(); await page.sleep(300); await page.shot('fuses'); await closer(); await page.shot('fuses_closer');
    const shown = await page.evaluate(() => { const s = game.ui.stack[0], b = s.spots.map((e) => e.firstChild.getBoundingClientRect()); return { n: s.spots.length, off: b.filter((r) => r.width && (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight)).length, touching: b.flatMap((r, i) => b.slice(i + 1).filter((q) => r.width && q.width && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom)).length, writing: game.prop('old_meter').userData.parts.writing.visible }; });
    check(shown.n === 27 && !shown.off && !shown.touching && !shown.writing, `all the words are on the screen, none on another, and only once ${JSON.stringify(shown)}`);
    check(await say() === 'Unscrew', 'a fuse can be unscrewed');
    await press(9); check(await out(9) && !await lit('old_bulb') && !await lit('old_dining_lamp') && await lit('old_living_lamp'), 'the kitchen and the dining room are dead, the living room is not'); check(await say() === 'Screw in', 'and it can be put back');
    await press(6); check(!await lit('old_moon_lamp'), 'and so is the light you stand in'); await page.sleep(6000); await page.shot('fuses_dark');
    await away(); check(await page.evaluate((p) => game.camera.position.toArray().every((v, i) => Math.abs(v - p[i]) < 0.03) && game.prop('old_meter').userData.parts.writing.visible && !game.ui.modal, stood), 'back where you stood');
    // upstairs
    await page.evaluate(() => game.enter('old', game.spaces.old.doors.find((d) => d.id === 'north').spawn)); await page.sleep(500); const hum = () => page.evaluate(() => game.shining.get('old_fridge').some((m) => m.material.uniforms.uEmissive.value > 0));
    check(!await hum(), 'the fridge is dead'); await page.shot('kitchen_dead'); await page.use('old_switch'); await page.sleep(500); check(await page.evaluate(() => !game.isOn('old_bulb') && !game.isLit('old_bulb')), 'the switch only clicks'); await page.use('old_switch'); await page.sleep(300);
    // the tab is closed, and opened again
    await page.evaluate(() => { game.leave(); game.showTitle(); }); await page.evaluate(() => game.state.load() && game.begin('continue', 'old_cellar')); await page.sleep(1500);
    check(await out(9) && await page.evaluate(() => game.isOpen('old_meter/fuse_9') && !game.isLit('old_bulb')), 'they are still out when you come back');
    await box(); await closer(); await press(6); await press(9); check(!await out(6) && !await out(9) && await lit('old_bulb') && await lit('old_moon_lamp'), 'screwed in again, everything returns');
    // out, in and out again before it has stopped moving
    await press(14); for (let i = 0; i < 2; i++) await page.tap('KeyE', 40); await page.sleep(2500);
    check(await page.evaluate(() => game.isOpen('old_meter/fuse_14') === (game.state.switches['old_meter/fuse_14'] === false)), 'in a hurry, what you see is still what it is');
    noErrors(page); await page.context().close();
  },
  /** The same box with a finger, on screens of several shapes. */
  async fuses_touch() {
    const page = await open({ phone: true, w: 800, h: 360 }); await page.start();
    await page.touchscreen.tap(400, 100); await page.waitForTimeout(300); await page.evaluate(() => { game.enter('old_cellar', game.spaces.old_cellar.doors[0].spawn); game.player.teleport({ pos: [-0.1, -2.4545, 3.1], yaw: 0 }); game.space.targets.find((t) => t.id === 'old_meter').action.run(game); });
    await page.waitForFunction(() => game.ui.stack.length === 1, null, { timeout: 20000 }); await page.waitForTimeout(600);
    const ring = () => page.evaluate(() => getComputedStyle(document.querySelector('.spot-ring')).display !== 'none');
    /** Is every fuse, and what is written by it, inside its own button; and is any word on another? */
    const fits = () => page.evaluate(() => { const s = game.ui.stack[0], b = s.spots.map((e) => e.firstChild.getBoundingClientRect()); return b.every((r) => !r.width || (r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight)) && !b.some((r, i) => b.some((q, k) => k > i && r.width && q.width && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom)); });
    check(!await ring(), 'no ring before anything has been touched');
    const finger = async (i, low) => { const [x, y] = await page.evaluate(([i, low]) => { const r = game.ui.stack[0].spots[i][low ? 'firstChild' : 'parentNode'], s = low ? r.getBoundingClientRect() : game.ui.stack[0].spots[i].getBoundingClientRect(); return [s.left + s.width / 2, low ? s.top + s.height / 2 : s.top + 14]; }, [i, low]); await page.touchscreen.tap(x, y); await page.sleep(1500); };
    const outs = () => page.evaluate(() => Object.entries(game.state.switches).filter(([k, v]) => k.startsWith('old_meter/') && !v).map(([k]) => +k.split('_').pop()));
    await finger(6, false); check(`${await outs()}` === '6' && await ring(), `a tap on the fuse unscrews it (${await outs()})`); await finger(6, true); check(!(await outs()).length, 'and one on its words puts it back');
    for (const [width, height] of [[780, 320], [640, 360], [915, 412], [900, 300]]) { await page.setViewportSize({ width, height }); await page.waitForTimeout(500); check(await fits(), `the words fit at ${width} x ${height}`); await page.shot(`fuses_${width}`); }
    await finger(26, false); check(`${await outs()}` === '26', 'the last one can still be hit');
    await page.locator('.closer .foot .hint:last-child').tap(); await page.waitForFunction(() => game.mode === 'play', null, { timeout: 20000 }).catch(() => {}); check(await page.evaluate(() => game.mode === 'play' && game.input.touchVisible), 'Back lets you walk again');
    noErrors(page); await page.context().close();
  },
  /** The wolf, with the dining room dead. */
  async wolf_dark() {
    const page = await open({ story: true, save: { version: 1, fragments: [], items: ['dog_whistle'], facts: { whistle_blown: true }, switches: { 'old_meter/fuse_9': false }, flags: {} } }); await page.start();
    await page.toWindow(); await page.waitForFunction(() => game.events.running === 'wolf_at_window', null, { timeout: 60000 }).catch(() => {}); check(await page.evaluate(() => game.events.running === 'wolf_at_window'), 'it comes in the dark too'); await page.sleep(700); await page.shot('wolf_dark');
    noErrors(page); await page.context().close();
  },
  /** Two things at once: leaving, turning the phone or closing the tab in the middle of something. */
  async interrupted() {
    let page = await open(); await page.start();
    await page.leave(); await page.evaluate(() => { game.goThrough('old_living', 'kitchen'); }); await page.title(); await page.waitForTimeout(1500);
    check(await page.evaluate(() => game.mode === 'title' && !game._doorDark && game.ps1.mood.tint.getHex() === 0xf0f4ff), 'a door used while leaving goes nowhere');
    await page.start(); await page.evaluate(() => { game.enter('old', game.spaces.old.doors[0].spawn); game.goThrough('old', 'cellar'); }); await page.waitForFunction(() => game.mode === 'play' && game.spaceId === 'old_cellar', null, { timeout: 60000 }); await page.tap('KeyJ', 40); await page.waitForTimeout(1500);
    check(await page.evaluate(() => game.ui.modal && !game.ui._caption && !game.state.flags['old/cellar']), 'nothing is said behind the journal'); await page.tap('Escape'); await page.mode('play'); await page.sleep(1200); check(await page.evaluate(() => !!game.ui._caption && game.state.flags['old/cellar']), 'it is said afterwards');
    await page.evaluate(() => game.enter('old', game.spaces.old.doors[0].spawn)); await page.use('old_tap'); await page.sleep(4000); await page.tap('KeyE'); await page.tap('KeyE'); await page.sleep(1800); check(await page.evaluate(() => game.isOn('old_tap') && !game.ui._caption), 'a tap turned off and straight on again is not said to have stopped');
    const jumps = await page.evaluate(async () => { // open, close, open again before the drawer has settled
      const id = 'old_sideboard/drawer_0', wait = (s) => game.wait(s); let worst = 0, last = 0; const watch = setInterval(() => { const v = game._openLevel[id]; worst = Math.max(worst, last - v); last = v; }, 5);
      game.setOpen(id, true); await wait(0.25); game.setOpen(id, false); await wait(0.1); game.setOpen(id, true); last = game._openLevel[id]; worst = 0; await wait(1.2); clearInterval(watch); return worst;
    });
    check(jumps < 0.02, `a drawer opened, closed and opened again does not jump (${jumps.toFixed(2)} back)`);
    noErrors(page); await page.context().close();
  },
  async unstored() {
    const page = await open({ storage: false }); await page.start(); await page.use('old_fire'); await page.sleep(300); await page.leave(); await page.title();
    check(await page.evaluate(() => game.ui.stack[0].hasSave), 'the title offers Continue even where nothing can be stored'); noErrors(page); await page.context().close();
  },
  /** Every texture is painted before the title; and the waking can be cut short, or left to run. */
  async waking() {
    const page = await open();
    const painted = await page.evaluate(async () => (await import('/game/js/ps1/textures.js')).paintTextures.length >= 0 && performance.getEntriesByType('resource').some((e) => e.name.endsWith('paint-worker.js')));
    check(painted, 'the textures are painted by workers');
    await page.tap('Enter'); await page.waitForFunction(() => game.mode === 'scene' && game.pose, null, { timeout: 30000 }); await page.sleep(900); const t = await page.evaluate(() => game.time);
    await page.tap('KeyE'); await page.mode('play'); const took = (await page.evaluate(() => game.time)) - t;
    check(took < 3, `a press gets you up (${took.toFixed(1)} s)`); check(await page.evaluate(() => !!game.ui._caption && game.player.enabled), 'and the first line is still said');
    await page.sleep(8000); check(await page.evaluate(() => game.mode === 'play' && !game.pose && !game.awaitingStand), 'and nothing of the waking comes after it');
    noErrors(page); await page.context().close();
  },
  async upright() {
    const page = await open({ phone: true }); for (let i = 0; i < 40 && await page.evaluate(() => game.mode === 'title'); i++) { await page.tap('Enter'); await page.waitForTimeout(700); }
    await page.setViewportSize({ width: 288, height: 640 }); await page.waitForTimeout(300); const t = await page.evaluate(() => game.time); await page.waitForTimeout(1500);
    check(await page.evaluate((t) => game.ui.blocked && !game.awaitingStand && game.time === t, t), 'waking up waits while the phone is held upright');
    await page.setViewportSize({ width: 640, height: 288 }); await page.waitForFunction(() => game.awaitingStand, null, { timeout: 60000 }); check(true, 'and goes on afterwards'); noErrors(page); await page.context().close();
  },
};
for (const [name, run] of Object.entries(scenarios)) { if (only && !only.split(',').includes(name)) continue; console.log(name); try { await run(); } catch (e) { check(false, `${name} crashed: ${e.message.split('\n')[0]}`); } }
await browser.close(); server.close();
console.log(failed ? `${failed} FAILED` : 'all passed'); process.exitCode = failed ? 1 : 0;
