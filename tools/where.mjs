// Everything there is about one thing in the house, so that nobody has to search for it.
//   node tools/where.mjs old_tv        an id, or part of one, or of a prop's or a room's name
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { LAYOUT } = await import('../game/js/house/layout.js'), { FUSES } = await import('../game/js/house/fuses.js');
const word = process.argv[2]; if (!word) { console.log('node tools/where.mjs <id or part of it>'); process.exit(1); }
const files = readdirSync('game/js', { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => [`game/js/${f}`, readFileSync(`game/js/${f}`, 'utf8').split('\n')]);
const line = (re, only = /./) => files.filter(([f]) => only.test(f)).flatMap(([f, l]) => l.flatMap((t, i) => (re.test(t) ? [`${f}:${i + 1}`] : [])));
const hits = Object.entries(LAYOUT).flatMap(([space, s]) => s.props.filter((p) => p.id.includes(word) || p.prop.includes(word)).map((p) => ({ space, s, p })));
for (const { space, s, p } of hits.slice(0, 12)) {
  const room = s.rooms.find(({ bounds: [a, b, c, d] }) => p.pos[0] >= a - 0.05 && p.pos[0] <= b + 0.05 && p.pos[2] >= c - 0.05 && p.pos[2] <= d + 0.05)?.id, fuse = FUSES.findIndex((f) => f.feeds.includes(p.id)), light = s.lights.find((l) => l.id === p.light), by = s.props.find((q) => q.switches?.includes(p.id));
  console.log(`${p.id}: ${space}${room && room !== space ? `/${room}` : ''} at ${p.pos.join(', ')}  ${line(new RegExp(`id: '${p.id}', prop:`), /layout/)}`);
  console.log(`  made in ${line(new RegExp(`export function ${p.prop}\\(`), /props/)} (${p.prop})${p.opts ? ` with ${JSON.stringify(p.opts)}` : ''}`);
  const use = line(new RegExp(`^\\s+'?${p.id}[/':]`), /interactions/); if (use.length) console.log(`  used in ${use.join(', ')}`);
  if (light) console.log(`  light ${light.id}, strength ${light.intensity}, reach ${light.radius} m${by ? `, switch ${by.id}` : ', no switch'}`); if (fuse >= 0) console.log(`  fuse ${fuse} (${FUSES[fuse].says})`);
}
if (hits.length > 12) console.log(`and ${hits.length - 12} more: ${hits.slice(12).map((h) => h.p.id).join(' ')}`);
for (const [space, s] of Object.entries(LAYOUT)) for (const r of s.rooms) if (r.id.includes(word)) console.log(`room ${r.id} in ${space}: x ${r.bounds[0]} to ${r.bounds[1]}, z ${r.bounds[2]} to ${r.bounds[3]}, ${s.props.length} props  ${line(new RegExp(`\\{ id: '${r.id}', bounds`), /layout/)}`);
if (!hits.length) console.log(line(new RegExp(word.replace(/[^\w]/g, '.'))).slice(0, 15).join('\n') || 'nothing');
