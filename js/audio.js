/* Imago: sound in. Sources (three built-in pieces, files, microphone, tab audio), a playable harp,
   and the analysis that every dial can listen to. */
'use strict';
window.IM = window.IM || {};
{
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const BINS = 64, SLICES = 256;

/* Built-in pieces. Each letter in `form` is a four-bar section; its layers are listed in `sections`. */
IM.PIECES = [
  { id: 'vesper', name: 'Vesper', note: 'Slow choir and felt piano, 72 bpm', bpm: 72, scale: [62, 65, 67, 69, 72, 74, 77, 79, 81, 84],
    chords: [[38, 57, 62, 65, 69], [34, 58, 62, 65, 70], [41, 57, 60, 65, 72], [36, 55, 60, 64, 67]],
    form: 'ABCDEFDG', sections: { A: 'piano', B: 'piano choir', C: 'piano choir sub shaker', D: 'piano choir sub kickslow shaker bell', E: 'choir bell sub', F: 'piano choir sub riser', G: 'piano bell' },
    arp: [1, 3, 2, 4, 3, 2, 4, 3, 1, 3, 2, 4, 3, 4, 2, 3], arpStep: 2, arpOct: 12 },
  { id: 'procession', name: 'Ember procession', note: 'Hand drums and drone, 104 bpm', bpm: 104, scale: [64, 67, 69, 71, 74, 76, 79, 81, 83, 86],
    chords: [[40, 52, 59, 64, 67], [40, 52, 60, 64, 69], [36, 55, 60, 64, 67], [38, 54, 57, 62, 69]],
    form: 'ABCDEFCD', sections: { A: 'drone tom', B: 'drone tom shaker pluck', C: 'drone tom kick bass shaker pluck', D: 'drone tom kick bass shaker pluck choir clap', E: 'drone choir bell', F: 'drone choir tom riser' },
    arp: [4, 0, 3, 0, 4, 3, 0, 2, 4, 0, 3, 2, 0, 4, 3, 2], arpStep: 1, arpOct: 0 },
  { id: 'meridian', name: 'Glass meridian', note: 'Melodic techno, 122 bpm', bpm: 122, scale: [60, 63, 65, 67, 70, 72, 75, 77, 79, 82],
    chords: [[36, 55, 60, 63, 67], [44, 56, 60, 63, 68], [39, 55, 58, 63, 70], [46, 53, 58, 62, 65]],
    form: 'ABCDEFGD', sections: { A: 'kick hat pluck', B: 'kick hat bass pluck', C: 'kick hat bass pluck choir clap', D: 'kick hat bass pluck choir clap bell', E: 'choir pluck', F: 'choir pluck riser bell', G: 'kick hat bass pluck choir clap bell' },
    arp: [1, 2, 3, 4, 2, 3, 4, 3, 1, 3, 4, 2, 3, 4, 3, 2], arpStep: 1, arpOct: 12 },
];

class Player {
  constructor(ctx, out) {
    this.ctx = ctx; this.playing = false; this.step = 0; this.next = 0; this.timer = 0;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -15; comp.ratio.value = 3; comp.attack.value = .005; comp.release.value = .2;
    this.bus = ctx.createGain(); this.bus.gain.value = .8; this.bus.connect(comp); comp.connect(out);
    this.verb = ctx.createConvolver(); { const sr = ctx.sampleRate, n = Math.floor(sr * 3.6), b = ctx.createBuffer(2, n, sr); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.9 - .72 * k); d[i] = lp * Math.pow(1 - k, 2.4); } } this.verb.buffer = b; }
    this.send = ctx.createGain(); this.send.gain.value = .5; this.send.connect(this.verb); this.verb.connect(this.bus);
    this.echo = ctx.createDelay(2); this.echoIn = ctx.createGain(); this.echoIn.gain.value = .3; const fb = ctx.createGain(); fb.gain.value = .42; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    this.echoIn.connect(this.echo); this.echo.connect(lp); lp.connect(fb); fb.connect(this.echo); lp.connect(this.bus); lp.connect(this.send);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); { const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    this.load(IM.PIECES[0]);
  }
  load(p) { this.p = p; this.sd = 60 / p.bpm / 4; this.total = p.form.length * 64; this.dur = this.total * this.sd; this.step = 0; this.echo.delayTime.value = this.sd * 3; }
  start() { if (this.playing) return; this.playing = true; this.bus.gain.cancelScheduledValues(0); this.bus.gain.setTargetAtTime(.8, this.ctx.currentTime, .02); this.next = this.ctx.currentTime + .06; this.timer = setInterval(() => this.tick(), 25); this.tick(); }
  stop() { if (!this.playing) return; this.playing = false; clearInterval(this.timer); this.bus.gain.setTargetAtTime(0, this.ctx.currentTime, .06); }
  tick() { const now = this.ctx.currentTime; if (this.next < now - .3) this.next = now + .05; while (this.next < now + .28) { this.play(this.step, this.next); this.next += this.sd; this.step++; if (this.step >= this.total) { this.step = 0; this.onEnd && this.onEnd(); } } }
  pos() { return clamp(this.step * this.sd - Math.max(0, this.next - this.ctx.currentTime), 0, this.dur); }
  seek(f) { this.step = Math.floor(clamp(f, 0, .999) * this.total / 4) * 4; this.next = this.ctx.currentTime + .04; }
  env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); }
  osc(type, f, t, dur, dest, det = 0) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + dur); return o; }
  nz(t, dur, type, f, q, dest) { const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(); s.buffer = this.noise; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; s.connect(b); b.connect(dest); s.start(t, Math.random() * .8); s.stop(t + dur); return b; }
  g(...to) { const g = this.ctx.createGain(); g.gain.value = 0; for (const d of to) g.connect(d); return g; }
  play(step, t) {
    const p = this.p, sec = Math.floor(step / 64), L = new Set(p.sections[p.form[sec]].split(' ')), bar = Math.floor(step / 16), s = step % 16, ch = p.chords[bar % 4], sd = this.sd, bs = bar % 4;
    if (L.has('kick') && s % 4 === 0) this.kick(t, 1);
    if (L.has('kickslow') && (s === 0 || s === 10)) this.kick(t, .75);
    if (L.has('clap') && (s === 4 || s === 12)) { const g = this.g(this.bus, this.send); this.nz(t, .3, 'bandpass', 1500, .9, g); this.env(g, t, .003, .34, .2); }
    if (L.has('hat')) { if (s % 4 === 2) this.hat(t, .17, s === 14 && bs === 3 ? .3 : .06); if (s % 2 === 1) this.hat(t, .05, .03); }
    if (L.has('shaker') && s % 2 === 0) { const g = this.g(this.bus, this.send); this.nz(t, .12, 'highpass', 5200, .6, g); this.env(g, t, .02, s % 4 === 2 ? .075 : .035, .07); }
    if (L.has('tom')) { const T = [1, 0, 0, .5, 0, 0, .8, 0, 0, .45, 1, 0, .6, 0, .5, bs === 3 ? .7 : 0][s]; if (T) { const f = [92, 0, 0, 138, 0, 0, 110, 0, 0, 138, 92, 0, 124, 0, 155, 185][s], g = this.g(this.bus, this.send), o = this.osc('sine', f * 1.7, t, .5, g); o.frequency.exponentialRampToValueAtTime(f, t + .05); this.env(g, t, .004, .5 * T, .34); const n = this.g(this.bus); this.nz(t, .05, 'bandpass', 900, 1, n); this.env(n, t, .002, .16 * T, .03); } }
    if (L.has('sub') && s === 0) { const g = this.g(this.bus); this.osc('sine', mtof(ch[0]), t, sd * 16 + .5, g); this.osc('triangle', mtof(ch[0]), t, sd * 16 + .5, g, 3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.24, t + .5); g.gain.setTargetAtTime(0, t + sd * 14, .25); }
    if (L.has('drone') && s === 0) for (const d of [-7, 6]) { const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 5; const g = this.g(this.bus, this.send); f.connect(g); f.frequency.setValueAtTime(180, t); f.frequency.linearRampToValueAtTime(bs % 2 ? 700 : 420, t + sd * 8); f.frequency.linearRampToValueAtTime(180, t + sd * 16); this.osc('sawtooth', mtof(ch[0]), t, sd * 17, f, d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.11, t + .3); g.gain.setTargetAtTime(0, t + sd * 15.4, .1); }
    if (L.has('bass')) { const B = p.id === 'procession' ? { 0: 0, 3: 0, 6: 12, 10: 0, 13: 7 } : { 2: 0, 3: 12, 6: 0, 10: 0, 11: 12, 14: 7 }; if (B[s] !== undefined) { const f = this.ctx.createBiquadFilter(), g = this.g(this.bus); f.type = 'lowpass'; f.Q.value = 7; f.connect(g); f.frequency.setValueAtTime(160, t); f.frequency.exponentialRampToValueAtTime(1100, t + .03); f.frequency.exponentialRampToValueAtTime(200, t + sd * 1.8); const m = mtof(ch[0] + B[s]); this.osc('sawtooth', m, t, sd * 2.4, f); this.osc('sine', m / 2 < 32 ? m : m / 2, t, sd * 2.4, g); this.env(g, t, .008, .26, sd * 1.9); } }
    if (L.has('choir') && s === 0) this.choir(t, ch.slice(1), sd * 16);
    if ((L.has('piano') || L.has('pluck')) && s % p.arpStep === 0) { const i = p.arp[Math.floor(s / p.arpStep) % 16]; if (i) { const m = ch[i] + p.arpOct, v = s % 4 === 0 ? 1 : .62; L.has('piano') ? this.felt(t, m, v) : this.pluck(t, m, v); } if (L.has('piano') && s === 0) this.felt(t, ch[1], .8); }
    if (L.has('bell') && [0, 6, 11][bar % 3] === s) this.bell(t, p.scale[(bar * 3 + s) % p.scale.length] + 12, .1);
    if (L.has('riser') && step % 64 === 32) { const g = this.g(this.bus, this.send), f = this.nz(t, sd * 32, 'bandpass', 260, 2.4, g); f.frequency.exponentialRampToValueAtTime(6500, t + sd * 32); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2, t + sd * 31.5); g.gain.linearRampToValueAtTime(0, t + sd * 32); }
  }
  kick(t, v) { const g = this.g(this.bus), o = this.osc('sine', 150, t, .5, g); o.frequency.exponentialRampToValueAtTime(45, t + .11); this.env(g, t, .004, .92 * v, .38); const n = this.g(this.bus); this.nz(t, .03, 'highpass', 2600, .7, n); this.env(n, t, .001, .1 * v, .018); }
  hat(t, v, d) { const g = this.g(this.bus); this.nz(t, d + .05, 'highpass', 7600, .7, g); this.env(g, t, .001, v, d); }
  choir(t, notes, dur) { const mix = this.g(this.bus, this.send); mix.gain.setValueAtTime(0, t); mix.gain.linearRampToValueAtTime(.32, t + Math.min(1.1, dur * .4)); mix.gain.setTargetAtTime(0, t + dur - .2, .45);
    const fs = [[520, 5, 1], [1050, 7, .5], [2600, 8, .18]].map(([f, q, a]) => { const b = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q * .5; g.gain.value = a; b.connect(g); g.connect(mix); return b; });
    const inp = this.ctx.createGain(); inp.gain.value = .5; fs.forEach(f => inp.connect(f)); for (const m of notes) for (const d of [-11, 9]) this.osc('sawtooth', mtof(m), t, dur + 2.4, inp, d + Math.random() * 3); }
  felt(t, m, v, dest) { const f = mtof(m), g = this.g(dest || this.bus, this.send, this.echoIn); this.osc('sine', f, t, 2.4, g); const g2 = this.g(g), g3 = this.g(g); this.osc('triangle', f * 2, t, 1, g2, 2); this.osc('sine', f * 3.01, t, .5, g3); this.env(g, t, .008, .3 * v, 2); this.env(g2, t, .004, .28, .7); this.env(g3, t, .003, .14, .25); }
  pluck(t, m, v, dest) { const f = mtof(m), lp = this.ctx.createBiquadFilter(), g = this.g(dest || this.bus, this.echoIn, this.send); lp.type = 'lowpass'; lp.Q.value = 3; lp.connect(g); lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(f * 1.3, t + .26); this.osc('sawtooth', f, t, .6, lp, -5); this.osc('square', f, t, .6, lp, 5); this.env(g, t, .003, .11 * v, .34); }
  bell(t, m, v, dest) { const f = mtof(m), g = this.g(dest || this.bus, this.send, this.echoIn); [[1, 1, 2.6], [2.76, .5, 1.5], [5.4, .24, .7], [8.93, .1, .35]].forEach(([r, a, d]) => { const h = this.g(g); this.osc('sine', f * r, t, d + .1, h); this.env(h, t, .002, a, d); }); g.gain.setValueAtTime(v, t); }
}
IM.HARPS = [['felt', 'Felt piano'], ['bell', 'Bells'], ['pluck', 'Plucked wire']];

const emptyF = () => ({ b: { sub: 0, bass: 0, low: 0, mid: 0, high: 0, air: 0, loud: 0, beat: 0 }, beat: 0, beatAge: 9, beatStr: 0, build: 0, bright: .4, note: .5, noteName: '', bpm: 0, hit: false, drop: false, onset: 0, step: .5, lfo1: .5, lfo2: .5, live: 0 });

IM.Audio = class {
  constructor(opt) {
    this.o = opt; this.ctx = null; this.source = 'piece'; this.piece = 0; this.list = []; this.idx = -1; this.F = emptyF();
    this.spec = new Float32Array(BINS); this.row = new Float32Array(BINS); this.peak = .4; this.flux = []; this.beats = []; this.lastBeat = -9; this.fluxRing = new Float32Array(512); this.fluxI = 0; this.fluxT = 0; this.bandPk = {}; this.long = 0; this.short = 0;
    this.outline = null; this.on = {}; this.t = 0;
  }
  emit(n, ...a) { this.on[n] && this.on[n](...a); }
  ensure() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    this.an = C.createAnalyser(); this.an.fftSize = 4096; this.an.smoothingTimeConstant = .35; this.an.minDecibels = -100; this.an.maxDecibels = -10;
    this.ear = C.createGain(); this.ear.connect(this.an);
    this.music = C.createGain(); this.music.connect(this.ear);
    this.vol = C.createGain(); this.vol.gain.value = this.o.muted ? 0 : this.o.volume ** 2; this.music.connect(this.vol); this.vol.connect(C.destination);
    this.el = new Audio(); this.el.preload = 'auto'; this.elN = C.createMediaElementSource(this.el); this.elN.connect(this.music);
    for (const e of ['play', 'pause', 'loadedmetadata']) this.el.addEventListener(e, () => this.emit('state'));
    this.el.addEventListener('ended', () => { this.emit('end'); }); this.el.addEventListener('error', () => { if (this.source === 'file' && this.el.src) this.emit('error', "That file wouldn't play. MP3, WAV, M4A, OGG and FLAC usually work."); });
    this.synth = new Player(C, this.music); this.synth.load(IM.PIECES[this.piece]); this.synth.onEnd = () => this.emit('end');
    this.harpOut = C.createGain(); this.harpOut.gain.value = this.o.harpVol; this.harpOut.connect(this.music);
    this.harp = new Player(C, this.harpOut); this.harp.bus.gain.value = .9;
    this.fd = new Float32Array(this.an.frequencyBinCount); this.td = new Float32Array(2048); this.hz = C.sampleRate / this.an.fftSize; this.prev = new Float32Array(BINS);
    this.map = Array.from({ length: BINS }, (_, i) => { const f = k => 28 * Math.pow(15500 / 28, k / BINS); return [f(i) / this.hz, f(i + 1) / this.hz]; });
  }
  get playing() { if (!this.ctx) return false; return this.source === 'piece' ? this.synth.playing : this.source === 'file' ? !!this.el.src && !this.el.paused && !this.el.ended : !!this.stream; }
  get dur() { return this.source === 'piece' ? (this.ctx ? this.synth.dur : IM.PIECES[this.piece].form.length * 64 * 15 / IM.PIECES[this.piece].bpm) : this.source === 'file' && this.ctx && isFinite(this.el.duration) ? this.el.duration : 0; }
  get pos() { return !this.ctx ? 0 : this.source === 'piece' ? this.synth.pos() : this.source === 'file' ? this.el.currentTime : this.liveT || 0; }
  get title() { return this.source === 'piece' ? IM.PIECES[this.piece].name : this.source === 'file' ? (this.list[this.idx] ? this.list[this.idx].name : 'No file yet') : this.source === 'tab' ? 'Tab audio' : 'Microphone'; }
  setVol() { if (this.vol) this.vol.gain.setTargetAtTime(this.o.muted ? 0 : this.o.volume ** 2, this.ctx.currentTime, .03); if (this.harpOut) this.harpOut.gain.setTargetAtTime(this.o.harpVol, this.ctx.currentTime, .03); }
  halt() { this.F.bpm = 0; this.fluxI = 0; this.tempoT = 0; if (!this.ctx) return; this.synth.stop(); this.el.pause(); this.dropStream(); }
  dropStream() { if (this.stream) { this.stream.getTracks().forEach(t => t.stop()); this.stream = null; } if (this.liveN) { this.liveN.disconnect(); this.liveN = null; } }
  async play() { this.ensure(); try { await this.ctx.resume(); } catch (e) {} if (this.source === 'piece') this.synth.start(); else if (this.source === 'file' && this.el.src) { try { await this.el.play(); } catch (e) { if (e.name !== 'AbortError') this.emit('error', 'The browser blocked playback. Press play again.'); } } this.emit('state'); }
  pause() { if (!this.ctx) return; if (this.source === 'piece') this.synth.stop(); else if (this.source === 'file') this.el.pause(); else this.dropStream(); this.emit('state'); }
  async toggle() { if (this.playing) return this.pause(); if (this.source === 'mic' || this.source === 'tab') return this.live(this.source); return this.play(); }
  async pickPiece(i) { this.ensure(); this.halt(); this.source = 'piece'; this.piece = (i + IM.PIECES.length) % IM.PIECES.length; this.synth.load(IM.PIECES[this.piece]); this.outline = null; this.emit('track'); await this.play(); }
  async addFiles(files) { const ok = [...files].filter(f => /^audio\//.test(f.type) || /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|webm|mp4)$/i.test(f.name)); if (!ok.length) return 0; const first = this.list.length; for (const f of ok) this.list.push({ name: f.name.replace(/\.[^.]+$/, ''), url: URL.createObjectURL(f), file: f }); await this.pickFile(first); return ok.length; }
  async pickFile(i) { if (!this.list.length) return; this.ensure(); this.halt(); this.source = 'file'; this.idx = (i + this.list.length) % this.list.length; const it = this.list[this.idx]; this.el.src = it.url; this.outline = it.outline || null; this.emit('track'); this.scan(it); await this.play(); }
  removeFile(i) { const it = this.list[i]; if (!it) return; URL.revokeObjectURL(it.url); this.list.splice(i, 1); if (i < this.idx) this.idx--; else if (i === this.idx) { this.el.pause(); this.el.removeAttribute('src'); if (this.list.length) this.pickFile(Math.min(i, this.list.length - 1)); else { this.idx = -1; this.source = 'piece'; this.emit('track'); this.emit('state'); } } }
  next(d) { return this.source === 'file' && this.list.length ? this.pickFile(this.idx + d) : this.pickPiece(this.piece + (this.source === 'piece' ? d : 0)); }
  seek(f) { if (!this.ctx) return; if (this.source === 'piece') this.synth.seek(f); else if (this.source === 'file' && this.dur) this.el.currentTime = f * this.dur; }
  async live(kind) {
    this.ensure(); let st;
    try {
      if (kind === 'tab') { st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); st.getVideoTracks().forEach(t => t.enabled = false); if (!st.getAudioTracks().length) { st.getTracks().forEach(t => t.stop()); throw Object.assign(new Error(), { name: 'NoAudio' }); } }
      else st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch (e) { const m = { NotAllowedError: kind === 'tab' ? 'Tab sharing was declined.' : 'The microphone is not available here. If you just allowed it, press Mic again. Files and the built-in pieces always work.', NotFoundError: 'No microphone was found on this device.', NoAudio: 'That tab was shared without sound. Tick "Also share tab audio" and try again.' }[e.name] || (kind === 'tab' ? 'Tab audio is not available here.' : 'The microphone is not available here. Your own files and the built-in pieces still work.'); this.emit('error', m); this.emit('state'); return false; }
    this.halt(); this.source = kind; this.stream = st; this.liveN = this.ctx.createMediaStreamSource(st); this.liveN.connect(this.ear); this.liveT = 0; this.outline = null; st.getTracks().forEach(t => t.addEventListener('ended', () => { if (this.stream === st) { this.dropStream(); this.emit('state'); } }));
    this.emit('track'); this.emit('state'); return true;
  }
  /* Read a whole file at low resolution, for the seek bar outline and the complete track imprint. */
  async scan(it) {
    if (it.scanned || it.file.size > 160e6) return; it.scanned = true;
    try {
      const sr = 11025, oc = new OfflineAudioContext(1, 1, sr), buf = await oc.decodeAudioData(await it.file.arrayBuffer()), d = buf.getChannelData(0), n = d.length, N = 512, imp = new Float32Array(BINS * SLICES * 2), out = [];
      const re = new Float32Array(N), im = new Float32Array(N), win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N)); let top = 1e-6;
      for (let c = 0; c < SLICES; c++) {
        const s0 = Math.floor(c / SLICES * n), len = Math.floor(n / SLICES); let e = 0, pk = 0; for (let i = 0; i < len; i += 7) { const v = d[s0 + i] || 0; e += v * v; pk = Math.max(pk, Math.abs(v)); } out.push(Math.sqrt(e / (len / 7)) * .75 + pk * .15);
        for (let r = 0; r < 4; r++) { const o = s0 + Math.floor(len * r / 4); for (let i = 0; i < N; i++) { re[i] = (d[o + i] || 0) * win[i]; im[i] = 0; } fft(re, im); for (let b = 0; b < BINS; b++) { const f = 28 * Math.pow(15500 / 28, (b + .5) / BINS), k = Math.min(N / 2 - 1, Math.max(1, f / sr * N)), a = Math.floor(k), x = Math.hypot(re[a], im[a]); imp[(c * BINS + b) * 2] += clamp((20 * Math.log10(x / N * 4 + 1e-7) + 78 + b * .35) / 66) / 4; } }
        if (c % 24 === 0) await new Promise(r => setTimeout(r)); top = Math.max(top, out[c]);
      }
      let mx = .01; for (let i = 0; i < imp.length; i += 2) mx = Math.max(mx, imp[i]); for (let i = 0; i < imp.length; i += 2) { imp[i] = Math.pow(imp[i] / mx, 1.5); imp[i + 1] = 1; }
      it.outline = out.map(v => v / top); it.imprint = imp; if (this.list[this.idx] === it) { this.outline = it.outline; this.emit('scan'); }
    } catch (e) { it.scanned = false; }
  }
  touchNote(y, v = .8) { this.ensure(); this.harpT = this.t; const p = IM.PIECES[this.piece], sc = p.scale, i = clamp(Math.floor(y * sc.length), 0, sc.length - 1), t = this.ctx.currentTime + .004, m = sc[i] + (this.o.harpOct || 0) * 12; const k = this.o.harp; this.harp[k](t, m, k === 'bell' ? .22 * v : k === 'pluck' ? 1.3 * v : v, this.harp.bus); return i; }

  /* Called once a frame. Fills F with everything the picture can listen to. */
  read(dt) {
    const F = this.F, o = this.o; this.t += dt; F.hit = false; F.drop = false; F.beatAge += dt; F.lfo1 = .5 + .5 * Math.sin(this.t * .5); const live = this.playing || (this.ctx && this.t - (this.harpT || -9) < 4);
    if (live && (this.source === 'mic' || this.source === 'tab')) this.liveT += dt;
    if (!live || !this.ctx) { this.idle(dt); return F; }
    F.live = Math.min(1, F.live + dt * 2); this.an.getFloatFrequencyData(this.fd); let mx = 0, flux = 0, low = 0, num = 0, den = 0;
    for (let i = 0; i < BINS; i++) {
      const [a, b] = this.map[i]; let v = -120; if (b - a < 1.2) { const c = (a + b) / 2, k = Math.floor(c), f = c - k; v = this.fd[k] * (1 - f) + this.fd[k + 1] * f; } else { let s = 0, n = 0; for (let k = Math.max(1, Math.floor(a)); k <= Math.min(this.fd.length - 1, Math.ceil(b)); k++) { s += Math.pow(10, this.fd[k] / 10); n++; } v = 10 * Math.log10(s / n + 1e-12); }
      if (!isFinite(v)) v = -120; v = clamp((v + 92 + i * .42) / 72); this.row[i] = v; mx = Math.max(mx, v);
      const d = v - this.prev[i]; if (d > 0) { flux += d * (i < 14 ? 1.7 : .75); if (i < 14) low += d; } this.prev[i] = v; const p = v ** 4; num += p * i / BINS; den += p;
    }
    this.peak = o.auto ? Math.max(.28, mx > this.peak ? this.peak + (mx - this.peak) * Math.min(1, dt * 6) : this.peak - dt * .025) : .8;
    const G = o.gain, up = 1 - Math.exp(-dt / Math.max(.004, o.attack)), dn = 1 - Math.exp(-dt / Math.max(.01, o.release)), gate = o.gate;
    for (let i = 0; i < BINS; i++) { let v = clamp((this.row[i] / this.peak * G - gate) / (1 - gate), 0, 1.25); v = Math.pow(v, o.curve); this.spec[i] += (v - this.spec[i]) * (v > this.spec[i] ? up : dn); }
    const avg = (a, b) => { let s = 0; for (let i = a; i < b; i++) s += this.spec[i]; return s / (b - a); };
    const raw = { sub: avg(0, 7), bass: avg(6, 18), low: avg(18, 29), mid: avg(29, 43), high: avg(43, 54), air: avg(54, 64) };
    let L = 0; for (const k in raw) { const v = clamp(raw[k] * o.eq[k], 0, 1.4); F.b[k] += (v - F.b[k]) * (v > F.b[k] ? up : dn); L += v; } L = clamp(L / 5); F.b.loud += (L - F.b.loud) * Math.min(1, dt * 7);
    F.bright += (clamp((den > 0 ? num / den : .4) * 1.5) - F.bright) * Math.min(1, dt * 4);
    // onsets, against a one-second moving threshold
    this.flux.push([this.t, flux]); while (this.flux.length && this.flux[0][0] < this.t - 1.1) this.flux.shift(); let m = 0; for (const x of this.flux) m += x[1]; m /= this.flux.length; let sd = 0; for (const x of this.flux) sd += (x[1] - m) ** 2; sd = Math.sqrt(sd / this.flux.length);
    const gap = F.bpm ? Math.max(.2, 30 / F.bpm * .85) : .24; if (flux > m + sd * (2.3 - o.beatSense * 1.5) && flux > .5 && this.t - this.lastBeat > gap && low > .1) { this.lastBeat = this.t; F.hit = true; F.beat = 1; F.beatStr = clamp(.45 + (flux - m) / (sd * 6 + .01) * .4); F.beatAge = 0; F.step = Math.random(); }
    F.beat *= Math.exp(-dt * 6.5); F.b.beat = F.beat; F.onset = flux; if (F.beatAge > 1.6) F.beatStr *= .9;
    // tempo: autocorrelate the onset curve every second
    this.fluxT += dt; while (this.fluxT > 1 / 60) { this.fluxT -= 1 / 60; this.fluxRing[this.fluxI++ % 512] = flux; } this.tempoT = (this.tempoT || 0) + dt; if (this.tempoT > 1.1 && (this.fluxI > 270 || this.source === 'piece')) { this.tempoT = 0; this.tempo(); }
    F.lfo2 = F.bpm ? .5 + .5 * Math.sin(2 * Math.PI * this.t * F.bpm / 60 / 4) : F.lfo1;
    this.short += (L - this.short) * Math.min(1, dt * 1.4); this.long += (L - this.long) * Math.min(1, dt * .16); if (this.short > this.long * 1.32 + .05 && this.t - (this.dropT || -20) > 12 && this.t > 6) { this.dropT = this.t; F.drop = true; }
    F.build += (clamp(this.short * 1.25) - F.build) * Math.min(1, dt * .3);
    this.pitchT = (this.pitchT || 0) + dt; if (this.pitchT > .09) { this.pitchT = 0; this.pitch(); }
    return F;
  }
  idle(dt) { const F = this.F, t = this.t; F.live = Math.max(0, F.live - dt * 1.5); const w = (a, b) => .5 + .5 * Math.sin(t * a + b); const T = { sub: .22 * w(.7, 0), bass: .3 * w(.9, 1), low: .3 * w(.6, 2), mid: .28 * w(.8, 3), high: .25 * w(1.1, 4), air: .2 * w(1.3, 5), loud: .3, beat: 0 }; for (const k in T) F.b[k] += (T[k] - F.b[k]) * Math.min(1, dt * 2.5); F.beat *= Math.exp(-dt * 5); F.beatStr *= Math.exp(-dt); F.build += (.4 - F.build) * dt * .3; F.lfo2 = F.lfo1; for (let i = 0; i < BINS; i++) { const x = i / 63, v = .3 * Math.exp(-x * 1.6) * (.5 + .5 * Math.sin(x * 13 - t * 1.4 + Math.sin(t * .37 + x * 5))) + .06; this.spec[i] += (v - this.spec[i]) * Math.min(1, dt * 3); } }
  tempo() { if (this.source === 'piece') { this.F.bpm = this.synth.p.bpm; return; } const N = Math.min(420, this.fluxI), x = new Float32Array(N); let m = 0; for (let i = 0; i < N; i++) { x[i] = this.fluxRing[(this.fluxI - N + i) % 512]; m += x[i]; } m /= N; for (let i = 0; i < N; i++) x[i] = Math.max(0, x[i] - m); const ac = l => { let s = 0; for (let i = l; i < N; i++) s += x[i] * x[i - l]; return s / (N - l); }; let best = 0, bl = 0; for (let l = 19; l <= 60; l++) { const bpm = 3600 / l, v = (ac(l) + .5 * ac(Math.min(N - 40, l * 2)) + .25 * ac(Math.min(N - 40, l * 4))) * Math.exp(-Math.pow(Math.log2(bpm / 118) * .9, 2)); if (v > best) { best = v; bl = l; } } if (!bl || best < 1e-5) return; const a = ac(bl - 1), b = ac(bl), c = ac(bl + 1), off = clamp((a - c) / (2 * (a - 2 * b + c) || 1), -.5, .5), bpm = 3600 / (bl + off); this.F.bpm = !this.F.bpm || Math.abs(bpm - this.F.bpm) > 7 ? bpm : this.F.bpm * .75 + bpm * .25; }
  pitch() { const N = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'], c = new Float32Array(12), a = Math.ceil(110 / this.hz), b = Math.floor(1400 / this.hz); for (let k = a; k < b; k++) { const v = this.fd[k]; if (v > this.fd[k - 1] && v > this.fd[k + 1] && v > -75) { const p = Math.round(12 * Math.log2(k * this.hz / 440) + 69) % 12; c[(p + 12) % 12] += Math.pow(10, v / 20); } } let i = 0; for (let k = 1; k < 12; k++) if (c[k] > c[i]) i = k; if (c[i] > 0) { this.F.noteName = N[i]; const x = (i * 7 % 12) / 11; this.F.note += (x - this.F.note) * .12; } }
  recordStream() { const d = this.ctx.createMediaStreamDestination(); this.music.connect(d); if (this.liveN) this.liveN.connect(d); return { stream: d.stream, end: () => { try { this.music.disconnect(d); } catch (e) {} try { this.liveN && this.liveN.disconnect(d); } catch (e) {} } }; }
};
function fft(re, im) { const n = re.length; for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } } for (let L = 2; L <= n; L <<= 1) { const a = -2 * Math.PI / L, wr = Math.cos(a), wi = Math.sin(a); for (let i = 0; i < n; i += L) { let cr = 1, ci = 0; for (let k = 0; k < L / 2; k++) { const p = i + k, q = p + L / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr; re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const x = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = x; } } } }
}
