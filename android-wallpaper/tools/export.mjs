// Writes assets/imago.json from the web app's own js files, so the wallpaper always draws the same scenes with the same shaders.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), web = path.join(here, '../../js'), ctx = vm.createContext({ console, Math, JSON, Float32Array });
ctx.window = ctx;
for (const f of ['shaders.js', 'scenes.js']) vm.runInContext(fs.readFileSync(path.join(web, f), 'utf8'), ctx, { filename: f });
const IM = ctx.IM, out = { vs: {}, fs: IM.strandFS, dustVS: IM.dustVS, dustFS: IM.dustFS, quadVS: IM.quadVS, memFS: IM.memFS, downFS: IM.downFS, upFS: IM.upFS, finFS: IM.finFS, types: {}, dials: {}, common: {}, shapes: [], scenes: [] };
for (const t in IM.PATHS) { out.vs[t] = IM.strandVS(IM.PATHS[t]); const y = IM.TYPES[t], f = {}; for (const k in y.f) f[k] = [y.f[k][1], y.f[k][2]]; out.types[t] = { flat: !!y.flat, closed: !!y.closed, f }; }
for (const k in IM.DIALS) out.dials[k] = [IM.DIALS[k][2], IM.DIALS[k][3], IM.DIALS[k][5]];
for (const k in IM.PART_COMMON) out.common[k] = [IM.PART_COMMON[k][1], IM.PART_COMMON[k][2]];
for (let r = 0; r < 16; r++) for (let i = 0; i < 128; i++) { const s = IM.SHAPES[r]; out.shapes.push(s ? +Math.max(0, s[1](i / 127)).toFixed(5) : 0); }
out.drawn = IM.DRAWN_DEFAULT;
for (const s of IM.SCENES) { const { words, bg, v, ...d } = s; out.scenes.push(d); if (Object.keys(s.mods || {}).length) console.log('note: ' + s.id + ' has routed dials, which the wallpaper leaves still'); }
fs.writeFileSync(path.join(here, '../assets/imago.json'), JSON.stringify(out));
console.log(out.scenes.length + ' scenes, ' + Object.keys(out.vs).length + ' strand types, ' + fs.statSync(path.join(here, '../assets/imago.json')).size + ' bytes');
