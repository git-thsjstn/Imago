// Writes assets/imago.json (scenes and shaders for the wallpaper) and assets/web (the whole visualizer) from the web app, so the phone always has the same ones.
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

const web2 = path.join(here, '../assets/web'), site = path.join(here, '../..');
fs.rmSync(web2, { recursive: true, force: true }); for (const d of ['js', 'css', 'fonts']) fs.mkdirSync(path.join(web2, d), { recursive: true });
for (const d of ['js', 'css']) for (const f of fs.readdirSync(path.join(site, d))) fs.copyFileSync(path.join(site, d, f), path.join(web2, d, f));
for (const f of fs.readdirSync(path.join(here, '../fonts'))) fs.copyFileSync(path.join(here, '../fonts', f), path.join(web2, 'fonts', f));
const face = (name, weight, file, range) => `@font-face{font-family:'${name}';font-weight:${weight};font-display:swap;src:url(fonts/${file}) format('woff2');unicode-range:${range}}\n`, LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
fs.writeFileSync(path.join(web2, 'fonts.css'), face('Instrument Sans', '400 600', 'instrument-sans-ext.woff2', 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C4,U+2113') + face('Instrument Sans', '400 600', 'instrument-sans.woff2', LATIN) + face('Italiana', '400', 'italiana.woff2', LATIN));
let page = fs.readFileSync(path.join(site, 'index.html'), 'utf8');
page = page.split('\n').filter(l => !/rel="(preconnect|icon|alternate icon|apple-touch-icon|manifest)"|property="og:|name="(twitter|claude|apple-mobile)/.test(l)).join('\n').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/, '<link rel="stylesheet" href="fonts.css">').replace('<claude-share></claude-share>', '');
if (/https?:\/\//.test(page)) throw new Error('the page still points to the internet: ' + page.match(/https?:\/\/[^"']*/)[0]);
fs.writeFileSync(path.join(web2, 'index.html'), page);
console.log('the visualizer: ' + fs.readdirSync(web2).join(', '));
