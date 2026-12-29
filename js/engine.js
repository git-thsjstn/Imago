/* Imago: the renderer. Raw WebGL2, additive HDR strands, long-exposure buffer, glow pyramid, final grade. */
'use strict';
window.IM = window.IM || {};

IM.QUALITY = {
  low:    { name: 'Light',  px: .8e6,  strands: 850,  seg: 44, beads: 5, dust: 500 },
  medium: { name: 'Medium', px: 1.5e6, strands: 1700, seg: 60, beads: 9, dust: 900 },
  high:   { name: 'High',   px: 2.6e6, strands: 3400, seg: 80, beads: 13, dust: 1600 },
  ultra:  { name: 'Ultra',  px: 5.2e6, strands: 6800, seg: 104, beads: 16, dust: 2600 },
};
const REF_STRANDS = 3400;
const HIST = 256, BINS = 64;

IM.Engine = class {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('no-webgl2');
    this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    gl.getExtension('OES_texture_float_linear');
    this.par = gl.getExtension('KHR_parallel_shader_compile');
    this.progs = {}; this.hist = new Float32Array(BINS * HIST); this.imp = new Float32Array(BINS * HIST * 2); this.head = 0;
    this.vao = gl.createVertexArray(); this.palCache = new WeakMap();
    this.init();
  }
  init() {
    const gl = this.gl;
    for (const t in IM.PATHS) this.progs[t] = this.program(IM.strandVS(IM.PATHS[t]), IM.strandFS);
    this.pDust = this.program(IM.dustVS, IM.dustFS); this.pWord = this.program(IM.wordVS, IM.dustFS);
    this.pMem = this.program(IM.quadVS, IM.memFS); this.pDown = this.program(IM.quadVS, IM.downFS);
    this.pUp = this.program(IM.quadVS, IM.upFS); this.pFin = this.program(IM.quadVS, IM.finFS);
    this.tHist = this.dataTex(BINS, HIST, gl.R16F, gl.RED, this.hist, gl.CLAMP_TO_EDGE, gl.REPEAT);
    this.tImp = this.dataTex(BINS, HIST, gl.RG16F, gl.RG, this.imp, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    this.shapes = new Float32Array(128 * 16);
    IM.SHAPES.forEach(([, fn], r) => { for (let i = 0; i < 128; i++) this.shapes[r * 128 + i] = Math.max(0, fn(i / 127)); });
    this.tProf = this.dataTex(128, 16, gl.R16F, gl.RED, this.shapes, gl.CLAMP_TO_EDGE, gl.CLAMP_TO_EDGE);
    this.drawnKey = null; this.words = { key: '', n: 0, buf: gl.createBuffer(), vao: gl.createVertexArray() };
    gl.bindVertexArray(this.words.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.words.buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    const mk = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); return s; };
    const a = mk(gl.VERTEX_SHADER, vs), b = mk(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p);
    return { p, a, b, u: null };
  }
  /* Uniform locations are read on first use, so all programs can compile side by side. */
  use(q) {
    const gl = this.gl;
    if (!q.u) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error('shader: ' + (gl.getShaderInfoLog(q.a) || '') + (gl.getShaderInfoLog(q.b) || '') + (gl.getProgramInfoLog(q.p) || ''));
      q.u = {}; const n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(q.p, i).name.replace('[0]', ''); q.u[nm] = gl.getUniformLocation(q.p, nm); }
    }
    gl.useProgram(q.p); return q.u;
  }
  ready() { if (!this.par) return true; return [...Object.values(this.progs), this.pDust, this.pFin].every(q => q.u || this.gl.getProgramParameter(q.p, this.par.COMPLETION_STATUS_KHR)); }
  dataTex(w, h, inf, fmt, data, ws, wt) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, inf, w, h, 0, fmt, gl.FLOAT, data);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, ws); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wt); return t;
  }
  target(w, h) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    if (this.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  /* A full set of buffers for one output size (screen, thumbnail or poster). */
  buffers(w, h) {
    w = Math.max(8, w | 0); h = Math.max(8, h | 0);
    const b = { w, h, now: this.target(w, h), mem: [this.target(w, h), this.target(w, h)], i: 0, dn: [], up: [] };
    let x = w, y = h;
    for (let i = 0; i < 7 && Math.min(x, y) > 12; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); b.dn.push(this.target(x, y)); b.up.push(this.target(x, y)); }
    return b;
  }
  free(b) { if (!b) return; const gl = this.gl; for (const t of [b.now, ...b.mem, ...b.dn, ...b.up, ...(b.out ? [b.out] : [])]) { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); } }
  pushSpectrum(row) {
    const gl = this.gl; this.head = (this.head + 1) % HIST; this.hist.set(row, this.head * BINS);
    gl.bindTexture(gl.TEXTURE_2D, this.tHist); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, this.head, BINS, 1, gl.RED, gl.FLOAT, row);
  }
  setMoment(col, row, lived = 1) {
    const gl = this.gl, a = this.imp.subarray(col * BINS * 2, (col + 1) * BINS * 2);
    for (let i = 0; i < BINS; i++) { a[i * 2] = row[i]; a[i * 2 + 1] = lived; }
    gl.bindTexture(gl.TEXTURE_2D, this.tImp); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, col, BINS, 1, gl.RG, gl.FLOAT, a);
  }
  setImprint(data) { const gl = this.gl; this.imp.set(data); gl.bindTexture(gl.TEXTURE_2D, this.tImp); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, BINS, HIST, gl.RG, gl.FLOAT, this.imp); }
  clearImprint() { this.setImprint(new Float32Array(BINS * HIST * 2)); }
  setDrawn(arr) {
    const key = arr ? arr.join() : ''; if (key === this.drawnKey) return; this.drawnKey = key; const src = arr || IM.DRAWN_DEFAULT, gl = this.gl;
    for (let i = 0; i < 128; i++) { const x = i / 127 * 47, a = Math.floor(x), t = x - a, g = j => src[Math.max(0, Math.min(47, j))]; const p0 = g(a - 1), p1 = g(a), p2 = g(a + 1), p3 = g(a + 2);
      const v = Math.max(0, .5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t * t * t)); this.shapes[14 * 128 + i] = v; this.shapes[15 * 128 + i] = v; }
    gl.bindTexture(gl.TEXTURE_2D, this.tProf); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 14, 128, 2, gl.RED, gl.FLOAT, this.shapes.subarray(14 * 128));
  }
  palette(doc, hue) {
    const gl = this.gl; let c = this.palCache.get(doc); const key = doc.pal.join() + '|' + Math.round(hue);
    if (c && c.key === key) return c.t;
    const px = IM.paletteBytes(doc.pal, hue);
    if (!c) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); c = { t }; this.palCache.set(doc, c); }
    gl.bindTexture(gl.TEXTURE_2D, c.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, px); c.key = key; return c.t;
  }
  dropPalette(doc) { const c = this.palCache.get(doc); if (c) { this.gl.deleteTexture(c.t); this.palCache.delete(doc); } }
  setWords(w) {
    const key = [w.text, w.track].join('|'); if (key === this.words.key) return; this.words.key = key;
    const gl = this.gl, pts = []; const txt = (w.text || '').trim();
    if (txt) {
      const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), fs = 150, font = `${fs}px Italiana, "Marcellus", Georgia, serif`;
      x.font = font; let tot = 0; const ws = [...txt].map(ch => { const m = x.measureText(ch).width; tot += m + w.track * fs; return m; }); tot -= w.track * fs;
      c.width = Math.min(4000, Math.ceil(tot) + 40); c.height = 230; x.font = font; x.fillStyle = '#fff'; x.textBaseline = 'middle';
      const k = Math.min(1, (c.width - 40) / tot); x.scale(k, k); let px = 20; [...txt].forEach((ch, i) => { x.fillText(ch, px, 115 / k); px += ws[i] + w.track * fs; });
      const d = x.getImageData(0, 0, c.width, c.height).data, on = []; for (let i = 0; i < c.width * c.height; i++) if (d[i * 4 + 3] > 120) on.push(i);
      const N = Math.min(7000, Math.max(900, txt.length * 420)); let s = 7;
      for (let i = 0; i < N && on.length; i++) { s = (s * 16807) % 2147483647; const o = on[s % on.length]; pts.push(((o % c.width) + (s % 97) / 97 - c.width / 2) / c.width * 2, -(((o / c.width) | 0) - 115) / c.width * 2); }
    }
    this.words.n = pts.length / 2; gl.bindVertexArray(this.words.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.words.buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pts), gl.DYNAMIC_DRAW); gl.bindVertexArray(null);
  }
  tex(unit, t, loc) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); if (loc) gl.uniform1i(loc, unit); }

  /* Draw one look into the current framebuffer. `s` is the per-frame state from main.js. */
  look(doc, D, parts, s, b, alpha) {
    const gl = this.gl, W = b.w, H = b.h, q = s.q, S = s.view.unit, copies = Math.max(1, Math.round(D.folds)) * (doc.mirror ? 2 : 1);
    const pal = this.palette(doc, D.hue), share = parts.reduce((a, p) => a + (p.on ? p.n : 0), 0) || 1;
    const total = q.strands * D.density * (s.share || 1), px = S / 420, rad = Math.PI / 180;
    const yaw = D.yaw * rad + s.yaw + s.auto, sway = D.yaw * rad + s.yaw + Math.sin(s.auto * 1.3) * .2, tilt = D.tilt * rad + s.tilt, roll = D.roll * rad;
    const zoom = D.zoom * s.zoom * (1 + s.f.beat * D.punch * .09 * s.calm);
    const vx = S * 2 / W * zoom, vy = S * 2 / H * zoom, ox = s.view.ox + D.posX * S * 2 / W * s.zoom, oy = s.view.oy + D.posY * S * 2 / H * s.zoom;
    const f = s.f, comp = Math.pow(REF_STRANDS / Math.max(100, total), .7) * .042, shift = D.shift + s.cycle * D.cycle + D.cpitch * (f.note - .5) * .9;
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindVertexArray(this.vao);
    for (const p of parts) {
      if (!p.on || p.n <= 0) continue;
      const T = IM.TYPES[p.t], u = this.use(this.progs[p.t]);
      this.tex(0, this.tHist, u.uHist); this.tex(1, this.tImp, u.uImp); this.tex(2, this.tProf, u.uProf); this.tex(3, pal, u.uPal);
      const cnt = Math.max(copies * 2, Math.round(total * p.n / share / copies) * copies), seg = Math.round(q.seg * (T.closed || p.t === 'strata' ? 1.35 : 1));
      const area = Math.pow(Math.min(1.2, Math.max(.02, Math.min(p.t === 'ray' ? p.h * .6 : p.w, Math.abs(p.h) * .6 || 1))) / .3, .62);
      const drive = Math.min(1.6, (f.b[p.dr] || 0) * p.re * D.react), up = p.t === 'vessel' && p.y > doc.anchor + .02 ? 1 : 0;
      gl.uniform4f(u.uView, vx, vy, ox, oy); const ya = T.flat || Math.abs(p.x) > .02 ? sway : yaw; gl.uniform4f(u.uRot, Math.cos(ya), Math.sin(ya), Math.cos(tilt), Math.sin(tilt));
      gl.uniform4f(u.uClock, s.t % 3600, 0, (this.head + .5 - 1 + s.headFrac) / HIST, s.comet);
      gl.uniform4f(u.uGrow, s.form, doc.anchor, 0, D.imprint); gl.uniform4f(u.uNoise, D.turb * .5 + s.scatter, s.flow, D.tscale, D.ripple * p.rp);
      gl.uniform4f(u.uFold, Math.max(1, Math.round(D.folds)), doc.mirror ? 1 : 0, roll, D.persp);
      gl.uniform4f(u.uPx, W / 2, H / 2, px, comp * Math.pow(copies > 2 ? 2 / copies : 1, .15)); gl.uniform4f(u.uLook, D.weight * .95, D.lines * 2.1 * (p.t === 'nest' ? .62 : 1) * p.ln, D.depth, D.stray * p.st);
      gl.uniform4f(u.uCol, shift, D.cvar, alpha, D.imprint); gl.uniform4f(u.uBeat, 0, f.beatAge, f.beatStr * D.pulse * s.calm, f.b.high);
      gl.uniform4f(u.uTouch, s.touchR, s.beadPos, D.beadSize * .72 * p.bz, D.cometSize * .62);
      gl.uniform4fv(u.uPtr, s.ptr); gl.uniform4fv(u.uShock, s.shock);
      gl.uniform4f(u.uA, p.x, p.y, p.w, p.h); gl.uniform4f(u.uB, p.d, p.sh, p.t === 'knot' ? Math.round(p.tw) : p.tw, p.t === 'petal' ? Math.sin(s.spin * .8 + p.sd) * p.sp * .9 : (p.sp * s.spin) % 6283.18530718);
      gl.uniform4f(u.uC, p.be, p.sr, p.ga, drive); gl.uniform4f(u.uD, cnt, p.sd, p.dl, p.lv);
      gl.uniform4f(u.uE, p.br * area * (1 + drive * .55), p.ca, p.cb, p.we); gl.uniform4f(u.uG, p.pt, p.ar, 0, 0); gl.uniform4f(u.uI, up, p.bd * D.beads * (p.t === 'nest' ? .5 : .85) / Math.sqrt(area), D.pulse * s.calm, D.twinkle);
      gl.uniform1i(u.uSeg, seg);
      if (D.lines * p.ln > 0) { gl.uniform1i(u.uMode, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2, cnt); }
      if (D.beads * p.bd > 0) { const bs = Math.max(2, Math.round(q.beads)); gl.uniform1i(u.uSeg, bs); gl.uniform1i(u.uMode, 1); gl.drawArraysInstanced(gl.POINTS, 0, bs, cnt); }
      const nc = Math.round((D.comets * p.n / share * (copies > 2 ? copies / 5 : 1) + (p.sd % 7) / 9) * p.cm) * (doc.mirror ? 2 : 1);
      if (nc > 0 && D.comets > 0) { gl.uniform1i(u.uMode, 2); gl.drawArraysInstanced(gl.POINTS, 0, 14, Math.max(copies, nc)); }
    }
    if (D.dust > 0 || D.bokeh > 0) {
      const u = this.use(this.pDust); this.tex(3, pal, u.uPal);
      gl.uniform4f(u.uView, S * 2 / W, S * 2 / H, s.view.ox, s.view.oy); gl.uniform4f(u.uRot, 1, Math.sin(yaw), 1, Math.sin(tilt)); gl.uniform4f(u.uClock, s.t % 3600, 0, 0, 0); gl.uniform4f(u.uPx, W / 2, H / 2, px, 1);
      gl.uniform4f(u.uBeat, 0, 0, 0, f.b.high); gl.uniform4f(u.uDust, D.dust, D.bokeh, s.dust, alpha); gl.uniform4f(u.uDust2, Math.max(1.2, W / S / 2 * 1.15), Math.max(1.2, H / S / 2 * 1.15), D.bokehSize, 0); gl.uniform4fv(u.uShock, s.shock);
      gl.drawArrays(gl.POINTS, 0, q.dust);
    }
    const w = doc.words;
    if (w.on && this.words.n) {
      const u = this.use(this.pWord); this.tex(3, pal, u.uPal); gl.bindVertexArray(this.words.vao);
      gl.uniform4f(u.uView, S * 2 / W, S * 2 / H, s.view.ox, s.view.oy); gl.uniform4f(u.uClock, s.t % 3600, 0, 0, 0); gl.uniform4f(u.uPx, W / 2, H / 2, px, 1); gl.uniform4f(u.uBeat, f.beat * s.calm, 0, 0, f.b.high);
      gl.uniform4f(u.uWord, w.x, w.y, w.size, 1); gl.uniform4f(u.uWord2, Math.min(1, s.form * 2.2), 1, w.colour, w.glow * 1.6 * alpha); gl.uniform4fv(u.uShock, s.shock);
      gl.drawArrays(gl.POINTS, 0, this.words.n); gl.bindVertexArray(this.vao);
    }
    gl.disable(gl.BLEND);
  }
  /* layers: [{doc, D, parts, form, alpha, scatter}], graded with the dials of `L`. */
  frame(b, layers, L, bg, s, out, dt) {
    const gl = this.gl; gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, b.now.f); gl.viewport(0, 0, b.w, b.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    for (const l of layers) { s.form = l.form; s.scatter = l.scatter; s.share = l.share; if (l.alpha > .002) this.look(l.doc, l.D, l.parts, s, b, l.alpha); }
    gl.bindVertexArray(this.vao);
    const quad = () => gl.drawArrays(gl.TRIANGLES, 0, 3), to = t => { gl.bindFramebuffer(gl.FRAMEBUFFER, t.f); gl.viewport(0, 0, t.w, t.h); };
    // long exposure
    const k = L.memory <= 0 || b.wipe ? 0 : Math.pow(L.memory, dt * 60 * .55), A = b.mem[b.i], B = b.mem[b.i = 1 - b.i]; b.wipe = false;
    let u = this.use(this.pMem); to(B); this.tex(0, b.now.t, u.uNow); this.tex(1, A.t, u.uPrev);
    gl.uniform4f(u.uM, k, 1 - k * .86, L.tzoom * .035 * dt * 60, L.tspin * .02 * dt * 60); gl.uniform4f(u.uN, .5 + s.view.ox / 2, .5 + s.view.oy / 2, b.w / b.h, 0); quad();
    // glow pyramid
    u = this.use(this.pDown); let src = B;
    b.dn.forEach((d, i) => { to(d); this.tex(0, src.t, u.uT); gl.uniform4f(u.uP, .75 / src.w, .75 / src.h, i === 0 ? 1 : 0, 0); quad(); src = d; });
    u = this.use(this.pUp); const n = b.dn.length, rad = L.radius; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    let prev = null;
    for (let i = n - 1; i >= 0; i--) {
      const t = b.up[i]; gl.disable(gl.BLEND); to(t); this.tex(0, b.dn[i].t, u.uT); gl.uniform4f(u.uP, .5 / b.dn[i].w, .5 / b.dn[i].h, .32 * Math.exp(-i * (1.35 - rad * 1.35)), 0); quad();
      if (prev) { gl.enable(gl.BLEND); this.tex(0, prev.t, u.uT); gl.uniform4f(u.uP, .75 / prev.w, .75 / prev.h, 1, 0); quad(); }
      prev = t;
    }
    gl.disable(gl.BLEND);
    // grade
    u = this.use(this.pFin); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null); gl.viewport(0, 0, out ? out.w : gl.drawingBufferWidth, out ? out.h : gl.drawingBufferHeight);
    this.tex(0, B.t, u.uT); this.tex(1, b.up[0].t, u.uBl);
    const S = s.view.unit * s.zoom, yf = .5 + s.view.oy / 2 + L.floorY * S / b.h, loud = s.f.b.loud, hc = IM.hueTurn(IM.paletteAt(L.pal, .3), L.hue);
    gl.uniform4f(u.uL1, L.exposure * 1.5 / (1 + loud * .35) * (s.fade ?? 1), L.bloom, L.contrast, L.sat); gl.uniform4f(u.uL2, L.fringe, L.grain, L.vignette, 1); gl.uniform4f(u.uL3, L.hazeSize, L.temp, L.floorWave, 0);
    gl.uniform4f(u.uFl, L.floor, yf, 3.4, s.t % 600); gl.uniform3f(u.uBg, ...bg); const hz = L.haze * (.012 + .03 * loud), hg = (hc[0] + hc[1] + hc[2]) / 3; for (let i = 0; i < 3; i++) hc[i] += (hg - hc[i]) * .65; gl.uniform3f(u.uHz, hc[0] * hz + hz * .1, hc[1] * hz + hz * .07, hc[2] * hz + hz * .06); quad();
  }
};

IM.hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
IM.rgbHex = c => '#' + c.map(v => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');
IM.hueTurn = (c, deg) => { if (!deg) return c; const a = deg * Math.PI / 180, k = Math.cos(a), s = Math.sin(a), [r, g, b] = c, t = (1 - k) / 3, q = Math.sqrt(1 / 3) * s;
  return [r * (k + t) + g * (t - q) + b * (t + q), r * (t + q) + g * (k + t) + b * (t - q), r * (t - q) + g * (t + q) + b * (k + t)].map(v => Math.min(1, Math.max(0, v))); };
IM.paletteAt = (pal, t) => { let i = 0; while (i < pal.length - 2 && t > pal[i + 1][0]) i++; const a = pal[i], b = pal[i + 1], k = Math.min(1, Math.max(0, (t - a[0]) / Math.max(1e-4, b[0] - a[0]))), x = IM.hexRgb(a[1]), y = IM.hexRgb(b[1]); return x.map((v, j) => v + (y[j] - v) * k); };
IM.paletteBytes = (pal, hue) => { const p = pal.slice().sort((a, b) => a[0] - b[0]), o = new Uint8Array(1024); for (let i = 0; i < 256; i++) { const c = IM.hueTurn(IM.paletteAt(p, i / 255), hue); o[i * 4] = c[0] * 255; o[i * 4 + 1] = c[1] * 255; o[i * 4 + 2] = c[2] * 255; o[i * 4 + 3] = 255; } return o; };
IM.paletteCss = pal => 'linear-gradient(90deg,' + pal.map(s => s[1] + ' ' + Math.round(s[0] * 100) + '%').join(',') + ')';
