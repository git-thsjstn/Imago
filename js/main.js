/* Imago: state, the frame loop, touch, transitions, autopilot, poster and film. */
'use strict';
{
const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, ease = x => x * x * (3 - 2 * x);
const calmOS = matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = matchMedia('(pointer: coarse)').matches, KEY = 'imago.v1';
const store = { works() { try { localStorage.setItem(KEY + '.t', '1'); localStorage.removeItem(KEY + '.t'); return true; } catch (e) { return false; } }, get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch (e) { return false; } } };
const saved = store.get();

/* ---------- app state ---------- */
const G = Object.assign({
  volume: .8, muted: false, auto: true, gain: 1, gate: .06, curve: 1.35, attack: .02, release: .22, beatSense: .55, eq: { sub: 1, bass: 1, low: 1, mid: 1, high: 1, air: 1 },
  harp: 'felt', harpVol: .8, harpOct: 0, tool: 'turn', reach: .3, force: 1, hover: true, quality: coarse ? 'medium' : 'high', adapt: true, calm: calmOS, hideIdle: true, trans: 2.2, whole: false,
  pilot: { on: false, bars: 16, shuffle: true, drops: true, mutate: false }, mutate: .35, locks: { form: false, strand: false, colour: false, light: false, motion: false }, pad: { x: 'd.bloom', y: 'd.turb' },
  frame: 'free', poster: 'tall', caption: true, scene: 'chrysalis', tab: 'body',
}, saved.g || {});
G.eq = { sub: 1, bass: 1, low: 1, mid: 1, high: 1, air: 1, ...(G.eq || {}) }; if (!IM.QUALITY[G.quality]) G.quality = 'high'; if (!IM.SCENES.some(s => s.id === G.scene)) G.scene = 'chrysalis';
const linked = () => { let h = ''; try { h = decodeURIComponent(location.hash.slice(1)).toLowerCase(); } catch (e) {} return IM.SCENES.some(s => s.id === h) ? h : ''; }; if (linked()) G.scene = linked();   // …/Imago/#mask opens on Mask
const stores = store.works();
const base = id => IM.clone(IM.SCENES.find(s => s.id === id));
const docs = {}; for (const id in saved.docs || {}) { const d = IM.sanitize(saved.docs[id]); if (d && IM.SCENES.some(s => s.id === id)) docs[id] = d; }
const A = IM.app = { G, stores, docs, base, doc: null, undo: [], redo: [], snap: '', looks: (saved.looks || []).map(l => ({ ...l, doc: IM.sanitize(l.doc) })).filter(l => l.doc), solo: -1, form: .9, on: {}, inFrame: (() => { try { return self !== top; } catch (e) { return true; } })() };
A.audio = new IM.Audio(G);
let saveT = 0; A.save = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (!store.set({ g: G, docs, looks: A.looks }) && !A.toldStore) { A.toldStore = true; if (store.works()) A.toast('This browser is out of storage, so recent changes will not be remembered.'); } }, 300); };
A.isEdited = id => !!docs[id];

const LOCKS = { strand: ['strand', 'bead', 'weave'], colour: ['colour'], light: ['glow', 'lens', 'world'], motion: ['grow', 'beat'] };
A.adopt = doc => { const o = A.doc; if (!o) return doc; for (const k in LOCKS) if (G.locks[k]) for (const d in IM.DIALS) if (LOCKS[k].includes(IM.DIALS[d][0])) doc.d[d] = o.d[d]; if (G.locks.colour) { doc.pal = IM.clone(o.pal); doc.bg = o.bg; } if (G.locks.motion) doc.grow = o.grow; if (G.locks.form) { doc.parts = IM.clone(o.parts); doc.mirror = o.mirror; doc.anchor = o.anchor; doc.fit = o.fit; doc.drawn = o.drawn; doc.d.folds = o.d.folds; } return doc; };
let prev = null, transT = 1;
A.show = (doc, quick) => { if (A.doc && !quick && G.trans > .05) { if (prev) E.dropPalette(prev.doc); prev = { doc: A.doc, form: A.form }; transT = 0; } else { if (prev) E.dropPalette(prev.doc); prev = null; transT = 1; }
  A.doc = doc; A.solo = -1; G.scene = doc.id; A.snap = JSON.stringify(doc); E.setDrawn(doc.drawn); A.save(); A.on.doc && A.on.doc(); };
A.go = (id, quick) => { A.lastGo = A.clock; A.show(A.adopt(IM.clone(docs[id] || base(id))), quick); if (A.doc.d.imprint > .5 && !A.toldRelic) { A.toldRelic = true; A.toast('Each strand is one moment of the track. Let it play and the form completes itself.'); } };
A.step = d => { const i = IM.SCENES.findIndex(s => s.id === A.doc.id); A.go(IM.SCENES[(i + d + IM.SCENES.length) % IM.SCENES.length].id); };
A.commit = () => { const n = JSON.stringify(A.doc); if (n === A.snap) return; A.undo.push(A.snap); if (A.undo.length > 80) A.undo.shift(); A.redo = []; A.snap = n; docs[A.doc.id] = A.doc; A.save(); A.on.edit && A.on.edit(); };
const travel = (from, to) => { if (!from.length) return; to.push(A.snap); const d = JSON.parse(from.pop()); docs[d.id] = d; A.show(d, true); A.on.edit && A.on.edit(); };
A.back = () => travel(A.undo, A.redo); A.fwd = () => travel(A.redo, A.undo);
A.reset = () => { A.undo.push(A.snap); A.redo = []; const id = A.doc.id; delete docs[id]; A.show(base(id), true); A.on.edit && A.on.edit(); };
/* Paths such as "d.bloom" and "p.2.w" name any dial of the current look. */
A.spec = path => { const [k, a, b] = path.split('.'); if (k === 'd') { const d = IM.DIALS[a]; return d && { label: d[1], min: d[2], max: d[3], step: d[4], def: base(A.doc.id).d[a] }; } const p = A.doc.parts[+a]; if (!p) return null; const f = IM.TYPES[p.t].f[b] || IM.PART_COMMON[b]; return f && { label: p.name + ', ' + f[0].toLowerCase(), min: f[1], max: f[2], step: f[3], def: (base(A.doc.id).parts[+a] || p)[b] ?? p[b] }; };
A.get = path => { const [k, a, b] = path.split('.'); return k === 'd' ? A.doc.d[a] : A.doc.parts[+a]?.[b]; };
A.set = (path, v) => { const [k, a, b] = path.split('.'); if (k === 'd') A.doc.d[a] = v; else if (A.doc.parts[+a]) A.doc.parts[+a][b] = v; };
A.dropPart = i => { A.doc.parts.splice(i, 1); const m = {}; for (const k in A.doc.mods) { const x = k.split('.'); if (x[0] === 'p') { if (+x[1] === i) continue; if (+x[1] > i) x[1] = +x[1] - 1; } m[x.join('.')] = A.doc.mods[k]; } A.doc.mods = m; A.solo = -1; };
A.mutate = (amt, passing) => {
  const n = () => (Math.random() + Math.random() + Math.random()) / 1.5 - 1, L = G.locks, d = A.doc, skip = ['zoom', 'tilt', 'yaw', 'roll', 'posX', 'posY', 'persp', 'density', 'grow', 'rise', 'fall', 'exposure', 'contrast', 'floorY', 'hue', 'imprint', 'depth', 'lines', 'temp', 'sat', 'folds', 'memory'];
  for (const k in IM.DIALS) { const [g, , a, b] = IM.DIALS[k]; if (skip.includes(k) || Object.keys(LOCKS).some(q => L[q] && LOCKS[q].includes(g)) || Math.random() > .5) continue; const o = base(d.id).d[k], v = d.d[k] + n() * amt * (b - a) * .3; d.d[k] = clamp(lerp(v, o, .25), a, b); }
  if (!L.form) for (const p of d.parts) { const f = IM.TYPES[p.t].f; for (const k of ['w', 'h', 'tw', 'be', 'sr', 'ga', 'lv', 'sp', 'n', 'ca', 'cb']) { const r = f[k] || IM.PART_COMMON[k]; if (!r || Math.random() > .55 || (p.t === 'knot' && k === 'tw')) continue; p[k] = clamp(k === 'w' || k === 'h' || k === 'n' ? p[k] * (1 + n() * amt * .7) : p[k] + n() * amt * (r[2] - r[1]) * .22, r[1], r[2]); } if (IM.TYPES[p.t].shape && Math.random() < amt * .5 && p.sh < 14) p.sh = Math.floor(Math.random() * 14); if (f.pt && Math.random() < amt * .5) p.pt = clamp(Math.round(p.pt + n() * 3), Math.max(1, f.pt[1]), f.pt[2]); }
  if (!L.colour) { if (Math.random() < amt) d.pal = IM.clone(IM.PALETTES[Math.floor(Math.random() * IM.PALETTES.length)][2]); d.d.hue = clamp(d.d.hue + n() * amt * 70, -180, 180); }
  if (passing) A.snap = JSON.stringify(d); else A.commit(); A.on.doc && A.on.doc();
};

/* ---------- renderer ---------- */
const canvas = $('#gl'), ctx3 = { E: null }; let E;
const fatal = e => { console.error(e); $('#fatal').hidden = false; };
try { E = A.E = new IM.Engine(canvas); } catch (e) { fatal(e); throw e; }
const T = A.T = { t: 0, flow: 0, comet: 0, bead: 0, spin: 0, auto: 0, dust: 0, cycle: 0 };
let buf = null, scale = 1, q = null, frames = 0, slow = 0, fast = 0, ms = 16;
const setQ = () => { const o = IM.QUALITY[G.quality]; const k = clamp(scale * 1.25, .35, 1); q = { ...o, strands: o.strands * k, seg: Math.max(32, Math.round(o.seg * Math.sqrt(k))) }; };
const FR = { free: 0, tall: 9 / 16, four: 4 / 5, square: 1, wide: 16 / 9 };
let box = { x: 0, y: 0, w: innerWidth, h: innerHeight };
A.resize = () => {
  const W = innerWidth, H = innerHeight, r = FR[G.frame] || 0; let w = W, h = H; if (r) { h = Math.min(H, W / r); w = h * r; }
  box = { x: (W - w) / 2, y: (H - h) / 2, w, h }; Object.assign(canvas.style, { left: box.x + 'px', top: box.y + 'px', width: w + 'px', height: h + 'px', right: 'auto', bottom: 'auto' }); canvas.classList.toggle('framed', !!r);
  const dpr = Math.min(devicePixelRatio || 1, Math.sqrt(IM.QUALITY[G.quality].px / (w * h)), 3) * scale, cw = Math.max(64, Math.round(w * dpr)), ch = Math.max(64, Math.round(h * dpr));
  if (!buf || buf.w !== cw || buf.h !== ch) { canvas.width = cw; canvas.height = ch; E.free(buf); buf = E.buffers(cw, ch); } setQ(); inset(true);
};
/* Keep the form centred in whatever the controls leave free. */
const view = { ox: 0, oy: 0, uh: 1, uw: 1, tx: 0, ty: 0, th: 1, tw: 1 };
const inset = now => {
  let l = 0, r = 0, t = 0, b = 0; const hid = document.body.classList.contains('idle') || document.body.classList.contains('bare');
  if (!hid && G.frame === 'free') { const wide = innerWidth > 1080, open = !$('#panel').classList.contains('shut'); t = wide ? 30 : 52; if (wide) { b = 146; l = 214; r = open ? 372 : 0; if (!open) l = Math.min(l, 0); if (open) l = 214; } else b = open ? Math.min(innerHeight * .56, 560) - 8 : innerHeight > 520 ? 232 : 90; }
  const fw = Math.max(80, box.w - l - r), fh = Math.max(80, box.h - t - b); view.tx = (l - r) / box.w; view.ty = (b - t) / box.h; view.tw = fw / box.w; view.th = fh / box.h; if (now === true && !frames) Object.assign(view, { ox: view.tx, oy: view.ty, uw: view.tw, uh: view.th });
}; A.inset = inset;

/* ---------- memory of the track (the imprint) ---------- */
const COL = 256, acc = new Float32Array(64); let accN = 0, col = -1;
const memCol = p => Math.min(COL - 1, Math.floor(COL * Math.pow(clamp(p), .65)));
const dream = () => { const d = new Float32Array(64 * COL * 2); for (let c = 0; c < COL; c++) for (let i = 0; i < 64; i++) { const x = i / 63, y = c / COL, v = .75 * Math.exp(-x * 1.5) * (.45 + .55 * Math.sin(x * 11 + y * 19 + 2 * Math.sin(y * 7))) * (.35 + .65 * Math.pow(Math.sin(y * 9.4), 2)); d[(c * 64 + i) * 2] = Math.max(0, v); d[(c * 64 + i) * 2 + 1] = 1; } return d; };
A.newTrack = () => { col = -1; accN = 0; acc.fill(0); E.clearImprint(); if (A.audio.playing || A.audio.ctx) A.form = Math.min(A.form, .1); A.whole(); };
A.whole = () => { const it = A.audio.source === 'file' && A.audio.list[A.audio.idx]; if (G.whole && it && it.imprint) { E.setImprint(it.imprint); col = COL; } };
const remember = () => {
  const a = A.audio; if (!a.playing || col >= COL) return; const live = a.source === 'mic' || a.source === 'tab', p = live ? (a.liveT % 180) / 180 : a.dur ? a.pos / a.dur : 0, c = memCol(p); for (let i = 0; i < 64; i++) acc[i] += a.spec[i]; accN++;
  if (live && c < col - 4) { col = -1; E.clearImprint(); } if (c === col && accN < 8) return; const it = a.source === 'file' && a.list[a.idx], row = new Float32Array(64);
  for (let k = Math.max(0, Math.min(col, c)); k <= c; k++) { if (it && it.imprint && k < c) { const s = Math.min(255, Math.floor(Math.pow(k / COL, 1 / .65) * 256)); for (let i = 0; i < 64; i++) row[i] = it.imprint[(s * 64 + i) * 2]; } else for (let i = 0; i < 64; i++) row[i] = acc[i] / accN; if (k >= col || (it && it.imprint)) E.setMoment(k, row); } if (c !== col) { col = c; accN = 0; acc.fill(0); }
};

/* ---------- touch ---------- */
const ptr = new Map(), shocks = [], ptrU = new Float32Array(16), shockU = new Float32Array(12), cam = { yaw: 0, tilt: 0, vy: 0, vt: 0, zoom: 1, z: 1 }, mouse = { x: 0, y: 0, in: false, k: 0, px: .5, py: .5 };
A.recentre = () => { cam.yaw = cam.tilt = cam.vy = cam.vt = 0; cam.z = 1; };
const unit = () => Math.min(box.h * view.uh / 2 / 1.17, box.w * view.uw / 2 / (A.doc.fit * 1.03));
const toForm = (x, y) => { const u = unit() * A.doc.d.zoom * cam.zoom, cx = box.x + box.w * (.5 + view.ox / 2), cy = box.y + box.h * (.5 - view.oy / 2); return [(x - cx) / u - A.doc.d.posX / A.doc.d.zoom, (cy - y) / u - A.doc.d.posY / A.doc.d.zoom]; };
A.burst = (x = 0, y = A.doc.anchor, s = 1) => { shocks.unshift({ x, y, r: 0, s }); shocks.length = Math.min(3, shocks.length); };
const KIND = { pull: 1, push: 2, swirl: 3, pluck: 4 };
let tap = { t: 0, x: 0, y: 0 }, pinch = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture?.(e.pointerId); wake(); ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, k: 0, down: true, n: -1, sx: e.clientX, sy: e.clientY }); cam.vy = cam.vt = 0; const now = performance.now(); if (now - tap.t < 320 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 30 && ptr.size === 1) { A.burst(...toForm(e.clientX, e.clientY), 1.15); tap.t = 0; } else tap = { t: now, x: e.clientX, y: e.clientY }; if (G.tool === 'pluck') pluck(ptr.get(e.pointerId), true); });
canvas.addEventListener('pointermove', e => {
  mouse.px = clamp(e.clientX / innerWidth); mouse.py = 1 - clamp(e.clientY / innerHeight); if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; } wake();
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (ptr.size >= 2 && G.tool === 'turn') { const [a, b] = [...ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) cam.z = clamp(cam.z * d / pinch, .25, 6); pinch = d; return; }
  if (G.tool === 'turn') { cam.yaw += dx * .008; cam.tilt = clamp(cam.tilt - dy * .006, -1.5, 1.5); cam.vy = dx * .008; cam.vt = -dy * .006; } else if (G.tool === 'pluck') pluck(p);
});
const lift = e => { const p = ptr.get(e.pointerId); if (p) { p.down = false; if (G.tool === 'turn' || G.tool === 'pluck') ptr.delete(e.pointerId); } pinch = 0; };
canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('pointerleave', () => { mouse.in = false; });
canvas.addEventListener('wheel', e => { e.preventDefault(); cam.z = clamp(cam.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0012)), .25, 6); wake(); }, { passive: false });
const pluck = (p, first) => { const [x, y] = toForm(p.x, p.y), i = Math.floor(clamp((y + 1.1) / 2.2, 0, .999) * 10), d = Math.hypot(p.x - p.sx, p.y - p.sy); if (first || i !== p.n || d > 70) { p.n = i; p.sx = p.x; p.sy = p.y; p.k = 1; A.audio.touchNote((y + 1.1) / 2.2, .8); A.burst(x, y, .42); } };
A.harpKey = i => { const y = -1 + i * .2; A.audio.touchNote((i + .5) / 10, .85); A.burst(0, y, .5); };
const fillPtr = dt => {
  ptrU.fill(0); let n = 0; const put = (x, y, k, kind) => { const F = Math.round(A.doc.d.folds); if (F > 1) { const r = Math.hypot(x, y), st = Math.PI * 2 / F; let a = Math.atan2(x, y); a -= Math.round(a / st) * st; x = Math.sin(a) * r; y = Math.cos(a) * r; } for (const s of A.doc.mirror ? [1, -1] : [1]) if (n < 4) ptrU.set([x * s, y, k * G.force, kind], 4 * n++); };
  for (const [id, p] of ptr) { p.k += ((p.down ? 1 : 0) - p.k) * Math.min(1, dt * (p.down ? 7 : 4)); if (!p.down && p.k < .02) { ptr.delete(id); continue; } if (G.tool !== 'turn') put(...toForm(p.x, p.y), p.k, KIND[G.tool]); }
  const hv = G.hover && mouse.in && !ptr.size && G.tool !== 'turn' && !document.body.classList.contains('idle') ? 1 : 0; mouse.k += (hv - mouse.k) * Math.min(1, dt * 5); if (mouse.k > .02 && n < 3 && G.tool !== 'turn') put(...toForm(mouse.x, mouse.y), mouse.k * .38, KIND[G.tool]);
};

/* ---------- live routing: any dial can follow any part of the sound ---------- */
const src = (k, F) => k in F.b ? F.b[k] : k === 'px' ? mouse.px : k === 'py' ? mouse.py : F[k] ?? 0;
A.source = k => clamp(src(k, A.audio.F));
const live = (doc, F) => { const D = { ...doc.d }, parts = doc.parts.map((p, i) => (A.solo >= 0 && doc === A.doc && i !== A.solo ? { ...p, on: false } : { ...p })); for (const k in doc.mods) { const m = doc.mods[k], [a, b, c] = k.split('.'), r = a === 'd' ? IM.DIALS[b] : null, p = a === 'p' && parts[+b], f = p && (IM.TYPES[p.t].f[c] || IM.PART_COMMON[c]); if (r) D[b] = clamp(D[b] + m.a * clamp(src(m.s, F)) * (r[3] - r[2]), r[2], r[3]); else if (f) p[c] = clamp(p[c] + m.a * clamp(src(m.s, F)) * (f[2] - f[1]), f[1], f[2]); } return { D, parts }; };

/* ---------- one frame ---------- */
const rowT = { v: 0 }; let last = 0, bgc = [0, 0, 0];
const state = (F, vw, sc) => ({ q, t: T.t, f: F, view: vw, yaw: cam.yaw, tilt: cam.tilt, auto: T.auto, zoom: cam.zoom, calm: G.calm ? .25 : 1, cycle: T.cycle, headFrac: rowT.v, comet: T.comet, flow: T.flow, touchR: G.reach, beadPos: T.bead, spin: T.spin, dust: T.dust, ptr: ptrU, shock: shockU, ...sc });
const layersNow = F => {
  const cur = live(A.doc, F), out = []; let L = { ...cur.D, pal: A.doc.pal }, bg = IM.hexRgb(A.doc.bg);
  if (prev && transT < 1) { const e = ease(transT), o = live(prev.doc, F); out.push({ doc: prev.doc, ...o, form: prev.form * (1 - e * .8), alpha: Math.pow(1 - transT, 1.6), scatter: e * .55, share: .6 }); for (const k in IM.DIALS) L[k] = lerp(o.D[k], cur.D[k], e); const pb = IM.hexRgb(prev.doc.bg); bg = bg.map((v, i) => lerp(pb[i], v, e)); out.push({ doc: A.doc, ...cur, form: A.form * ease(clamp(transT * 1.15)), alpha: ease(clamp(transT * 1.4)), scatter: (1 - e) ** 2 * .4, share: .6 }); }
  else out.push({ doc: A.doc, ...cur, form: A.form, alpha: 1, scatter: 0, share: 1 });
  return { out, L, bg, D: cur.D };
};
const advance = (dt, F, D) => { T.t += dt; const e = 1 + F.b.loud * .9 * F.live; T.flow += dt * D.flow * e; T.comet += dt * D.cometRate * (.6 + F.b.loud); T.bead += dt * D.beadFlow * .22 * (.6 + F.b.mid * 1.4); T.spin += dt * (.35 + F.b.loud * .9 * D.react); T.auto += dt * D.spin * .8; T.dust += dt * D.drift * .12; T.cycle += dt * .12; };
const grow = (dt, F, D) => {
  const a = A.audio, m = A.doc.grow, on = a.playing; let to = .94, up = 1.6, dn = D.fall;
  if (m === 'full') to = 1; else if (m === 'hand') { to = D.grow; up = dn = .5; } else if (m === 'track') { if (D.imprint > .4) to = 1; else if (on && a.dur) to = .12 + .88 * ease(clamp(a.pos / a.dur / .75)); up = dn = 1.2; } else if (on) { to = clamp((a.short - .07) / .24); up = D.rise; }
  A.form = clamp(A.form + clamp(to - A.form, -dt / dn, dt / up));
};
const tick = now => {
  requestAnimationFrame(tick); if (A.busy) { last = now; return; } const dt = clamp((now - last) / 1000, .001, .05), real = now - last; last = now; frames++;
  const at = clamp(real / 1000, .001, .4), F = A.audio.read(at); rowT.v += at * 30; while (rowT.v >= 1) { rowT.v -= 1; E.pushSpectrum(A.audio.spec); } remember();
  cam.zoom += (cam.z - cam.zoom) * Math.min(1, dt * 9); if (![...ptr.values()].some(p => p.down)) { cam.yaw += cam.vy; cam.tilt = clamp(cam.tilt + cam.vt, -1.5, 1.5); const k = Math.exp(-dt * 3.2); cam.vy *= k; cam.vt *= k; }
  const g = Math.min(1, dt * 3.4); view.ox += (view.tx - view.ox) * g; view.oy += (view.ty - view.oy) * g; view.uw += (view.tw - view.uw) * g; view.uh += (view.th - view.uh) * g;
  shockU.fill(0); for (let i = shocks.length - 1; i >= 0; i--) { const s = shocks[i]; s.r += dt * 1.35; s.s *= Math.exp(-dt * 1.5); if (s.s < .02) shocks.splice(i, 1); } shocks.forEach((s, i) => shockU.set([s.x, s.y, s.r, s.s * (G.calm ? .5 : 1)], i * 4)); fillPtr(dt);
  if (transT < 1) { transT = Math.min(1, transT + at / G.trans); if (transT >= 1 && prev) { E.dropPalette(prev.doc); prev = null; } }
  const { out, L, bg, D } = layersNow(F); advance(dt, F, D); grow(at, F, D); E.setWords(A.doc.words);
  const vw = { unit: unit() * buf.w / box.w, ox: view.ox, oy: view.oy }; E.frame(buf, out, L, bg, state(F, vw), null, dt);
  A.clock += at; pilot(F); if (frames > 20 && G.adapt && !A.rec && document.visibilityState === 'visible' && real < 400) pace(real, dt); if (frames > 12 && frames % 4 === 0) thumbNext(); A.on.frame && A.on.frame(F, dt, frames);
};
const pace = (r, dt) => { ms += (r - ms) * .06; if (ms > 25) { slow += dt; fast = 0; } else if (ms < 14.5) { fast += dt; slow = Math.max(0, slow - dt); } else { slow = Math.max(0, slow - dt); fast = 0; } if (slow > 1.6 && scale > .42) { scale = Math.max(.42, scale * .84); slow = 0; ms = 18; A.resize(); } else if (fast > 14 && scale < 1) { scale = Math.min(1, scale * 1.1); fast = 0; A.resize(); } };
A.fps = () => 1000 / ms; A.scale = () => scale; A.setQuality = k => { G.quality = k; scale = 1; A.save(); A.resize(); };

/* ---------- autopilot ---------- */
A.lastGo = 0; A.clock = 0;
const pilot = F => { const p = G.pilot; if (!p.on || !A.audio.playing) return; const len = p.bars * (F.bpm ? 240 / F.bpm : 2), t = A.clock - A.lastGo; if ((t > len && (F.hit || t > len + 2)) || (p.drops && F.drop && t > 8)) { const i = IM.SCENES.findIndex(s => s.id === A.doc.id); let n = i + 1; if (p.shuffle) do n = Math.floor(Math.random() * IM.SCENES.length); while (n === i); A.go(IM.SCENES[n % IM.SCENES.length].id); if (p.mutate) A.mutate(G.mutate * .6, true); } };

/* ---------- small pictures of each scene ---------- */
const TH = { w: 150, h: 200 }; let tb = null; const queue = []; A.thumb = (doc, cb) => { queue.push([doc, cb]); };
const outTex = (w, h) => { const gl = E.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
const grab = (b, c) => { const gl = E.gl, { w, h } = b.out, px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, b.out.f); gl.pixelStorei(gl.PACK_ALIGNMENT, 1); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); c.width = w; c.height = h; const im = new ImageData(w, h); for (let y = 0; y < h; y++) im.data.set(px.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; c.getContext('2d').putImageData(im, 0, 0); };
const still = { b: { sub: .3, bass: .35, low: .32, mid: .32, high: .3, air: .25, loud: .35, beat: .2 }, beat: 0, beatAge: 9, beatStr: 0, note: .5, live: 1, build: .5, bright: .5, step: .5, lfo1: .5, lfo2: .5 };
const portrait = (doc, b, fit, opt) => { const { D, parts } = live(doc, opt.f), s = state(opt.f, { unit: Math.min(b.h / 2 / 1.17, b.w / 2 / (doc.fit * fit)), ox: 0, oy: opt.oy || 0 }, { q: opt.q, yaw: opt.yaw || 0, tilt: opt.tilt || 0, zoom: opt.zoom || 1, auto: opt.auto || 0, ptr: new Float32Array(16), shock: new Float32Array(12) });
  b.wipe = true; for (let i = 0; i < opt.n; i++) { s.t += opt.dt; s.comet += opt.dt * .4; s.flow += opt.dt * D.flow; s.beadPos += opt.dt * D.beadFlow * .22; s.spin += opt.dt * .6; E.frame(b, [{ doc, D, parts, form: opt.form ?? 1, alpha: 1, scatter: 0, share: 1 }], { ...D, pal: doc.pal, exposure: D.exposure * (opt.lift || 1) }, IM.hexRgb(doc.bg), s, b.out, opt.dt); } };
const thumbNext = () => { if (!queue.length) return; const [doc, cb] = queue.shift(); if (!tb) { tb = E.buffers(TH.w, TH.h); tb.out = outTex(TH.w, TH.h); } E.setDrawn(doc.drawn); portrait(doc, tb, 1.02, { f: still, q: { strands: 900, seg: 40, beads: 4, dust: 0 }, n: 3, dt: 1 / 30, lift: 1.25 }); const c = document.createElement('canvas'); grab(tb, c); E.setDrawn(A.doc.drawn); if (!A.thumbs) A.thumbs = new Set(); E.dropPalette(doc); cb(c); };

/* ---------- poster ---------- */
A.POSTERS = { tall: ['Phone wallpaper', 1440, 2560], four: ['Portrait 4:5', 1920, 2400], square: ['Square', 2048, 2048], wide: ['Widescreen', 2880, 1620] };
A.poster = async () => {
  A.busy = true; let b = null; try {
    let [, w, h] = A.POSTERS[G.poster]; if (coarse && G.quality !== 'ultra') { w = Math.round(w * .82); h = Math.round(h * .82); } const cap = G.caption; b = E.buffers(w, h); b.out = outTex(w, h);
    portrait(A.doc, b, 1.08, { f: JSON.parse(JSON.stringify(A.audio.F)), q: { ...IM.QUALITY.high, strands: Math.max(3400, IM.QUALITY[G.quality].strands * 1.2), seg: 96, beads: 10 }, n: 12, dt: 1 / 60, form: A.form, yaw: cam.yaw, tilt: cam.tilt, zoom: cam.zoom, auto: T.auto, oy: cap ? .05 : 0 });
    const c = document.createElement('canvas'); grab(b, c); if (cap) { const x = c.getContext('2d'), u = Math.min(w, h) / 1000, a = A.audio; x.textAlign = 'center'; x.fillStyle = 'rgba(246,239,226,.92)'; x.font = `${Math.round(40 * u)}px Italiana, Georgia, serif`; x.fillText(a.title, w / 2, h - 90 * u, w * .84); x.fillStyle = 'rgba(246,239,226,.6)'; x.font = `${Math.round(23 * u)}px "Instrument Sans", sans-serif`; x.fillText([A.doc.name, a.dur && a.pos > 1 ? fmt(a.pos) + ' of ' + fmt(a.dur) : ''].filter(Boolean).join(', '), w / 2, h - 50 * u, w * .84); }
    return await new Promise((ok, no) => c.toBlob(v => v ? ok(v) : no(new Error('empty')), 'image/png'));
  } finally { E.free(b); A.busy = false; last = performance.now(); }
};
const fmt = A.fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
A.fileName = ext => ('Imago ' + A.audio.title + ' ' + A.doc.name).replace(/[^\p{L}\p{N} -]+/gu, '').replace(/\s+/g, '-').slice(0, 80) + '.' + ext;
/* Saving goes through the claude.ai download bridge when hosted there, or a plain download on its own site. */
const phone = A.phone = window.ImagoApp || null;   // set only inside the Android app
let bridge = null; A.canSave = () => !!phone || !!bridge || !A.inFrame; if (window.claude?.use) window.claude.use('downloads').then(d => { bridge = d; A.on.save && A.on.save(); }).catch(() => {});
const toPhone = async (name, blob) => {
  if (!phone.saveStart(name, blob.type)) return 'failed'; const step = 393216;   // a multiple of 3, so the pieces join
  for (let i = 0; i < blob.size; i += step) { const b = new Uint8Array(await blob.slice(i, i + step).arrayBuffer()); let s = ''; for (let k = 0; k < b.length; k += 8192) s += String.fromCharCode.apply(null, b.subarray(k, k + 8192)); if (!phone.savePart(btoa(s))) return 'failed'; }
  return phone.saveEnd() ? 'saved' : 'failed';
};
A.saveFile = async (name, blob) => { if (phone) return toPhone(name, blob); if (bridge) { try { await bridge.save({ filename: name, data: blob }); return 'saved'; } catch (e) { return e.code === 'declined' ? 'declined' : 'failed'; } } if (A.inFrame) return 'failed'; const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); return 'saved'; };

/* ---------- film ---------- */
A.canFilm = !!(canvas.captureStream && window.MediaRecorder);
A.film = () => {
  if (A.rec) { A.rec.r.stop(); return; } A.audio.ensure(); const m = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)); if (!m) { A.toast('This browser cannot record video.'); return; }
  const v = canvas.captureStream(60), au = A.audio.recordStream(), st = new MediaStream([...v.getVideoTracks(), ...au.stream.getAudioTracks()]), parts = []; let r; try { r = new MediaRecorder(st, { mimeType: m, videoBitsPerSecond: 16e6 }); } catch (e) { au.end(); A.toast('This browser cannot record video.'); return; }
  r.ondataavailable = e => e.data.size && parts.push(e.data); r.onstop = () => { au.end(); v.getTracks().forEach(t => t.stop()); const t0 = A.rec.t0; A.rec = null; A.on.film && A.on.film(false); const b = new Blob(parts, { type: m.split(';')[0] }); if (b.size) A.on.kept && A.on.kept('film', b, m.includes('mp4') ? 'mp4' : 'webm', (performance.now() - t0) / 1000); }; r.start(500); A.rec = { r, t0: performance.now() }; A.on.film && A.on.film(true); if (!A.audio.playing) A.audio.play();
};

/* ---------- hide the controls while nobody is touching them ---------- */
let idleT = 0; const wake = A.wake = () => { if (document.body.classList.contains('idle')) { document.body.classList.remove('idle'); inset(); } clearTimeout(idleT); idleT = setTimeout(() => { if (!G.hideIdle || !A.audio.playing || !$('#panel').classList.contains('shut') || document.querySelector('dialog[open]') || document.activeElement?.matches?.('input,select,textarea') || [...ptr.values()].some(p => p.down)) return wake(); document.body.classList.add('idle'); inset(); }, 4200); };
A.bare = on => { document.body.classList.toggle('bare', on); inset(); if (on) A.toast(coarse ? 'Controls hidden. Tap the picture with two fingers to bring them back.' : 'Controls hidden. Press H to bring them back.'); };
for (const e of ['pointermove', 'pointerdown', 'keydown', 'focusin']) addEventListener(e, wake, { passive: true });
canvas.addEventListener('pointerdown', () => { if (document.body.classList.contains('bare') && ptr.size >= 2) A.bare(false); });
let toastT = 0; A.toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), Math.max(2600, m.length * 62)); };

/* ---------- start ---------- */
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); A.busy = true; A.toast('The graphics driver paused. Reloading the picture.'); setTimeout(() => location.reload(), 1200); });
addEventListener('resize', () => A.resize()); addEventListener('hashchange', () => { if (linked() && A.doc && linked() !== A.doc.id) A.go(linked()); }); document.addEventListener('visibilitychange', () => { last = performance.now(); });
const boot = () => { try { E.setImprint(dream()); A.doc = IM.clone(docs[G.scene] || base(G.scene)); A.snap = JSON.stringify(A.doc); E.setDrawn(A.doc.drawn); IM.UI(A); A.resize(); last = performance.now(); requestAnimationFrame(function first(n) { try { tick(n); wake(); } catch (e) { fatal(e); } }); } catch (e) { fatal(e); } };
A.audio.on.track = () => { A.newTrack(); A.on.track && A.on.track(); }; A.audio.on.state = () => { wake(); A.on.state && A.on.state(); }; A.audio.on.error = m => A.toast(m); A.audio.on.scan = () => { A.whole(); A.on.track && A.on.track(true); };
A.audio.on.end = () => { if (A.audio.source === 'file' && A.audio.list.length > 1) A.audio.next(1); else if (A.audio.source === 'file') { A.toast('The track is over. This is what it left behind.'); A.on.state && A.on.state(); } };
(document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('30px Italiana'), document.fonts.load('14px "Instrument Sans"')]), new Promise(r => setTimeout(r, 900))]) : Promise.resolve()).catch(() => {}).then(boot);
}
