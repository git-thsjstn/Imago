/* Imago: dials, palettes, silhouettes, part types and the fourteen scenes. All plain data. */
'use strict';
window.IM = window.IM || {};

/* Every global dial: [group, label, min, max, step, default, format] */
IM.DIALS = {
  // pose
  zoom:     ['pose', 'Zoom', .3, 3, .01, 1],
  tilt:     ['pose', 'Tilt', -90, 90, .5, 0, '°'],
  yaw:      ['pose', 'Turn', -180, 180, .5, 0, '°'],
  roll:     ['pose', 'Roll', -180, 180, .5, 0, '°'],
  spin:     ['pose', 'Slow spin', -1, 1, .01, .06],
  persp:    ['pose', 'Perspective', 0, 1, .01, .35],
  posX:     ['pose', 'Shift sideways', -1, 1, .005, 0],
  posY:     ['pose', 'Shift up', -1, 1, .005, 0],
  folds:    ['sym', 'Folds', 1, 12, 1, 1, 'n'],
  // strands
  density:  ['strand', 'Strand count', .1, 2, .01, 1],
  lines:    ['strand', 'Strand light', 0, 3, .01, 1],
  weight:   ['strand', 'Strand weight', .3, 5, .01, 1],
  depth:    ['strand', 'Fade far side', 0, 1, .01, .35],
  beads:    ['bead', 'Bead light', 0, 3, .01, 1],
  beadSize: ['bead', 'Bead size', .3, 4, .01, 1],
  beadFlow: ['bead', 'Bead travel', -2, 2, .01, .35],
  twinkle:  ['bead', 'Twinkle', 0, 2, .01, .7],
  comets:   ['bead', 'Comets', 0, 24, 1, 5, 'n'],
  cometSize:['bead', 'Comet size', .3, 4, .01, 1],
  cometRate:['bead', 'Comet speed', 0, 2, .01, .5],
  turb:     ['weave', 'Drift', 0, 1.5, .01, .1],
  flow:     ['weave', 'Drift speed', 0, 3, .01, .5],
  tscale:   ['weave', 'Drift scale', .3, 8, .01, 1.6],
  stray:    ['weave', 'Stray strands', 0, 2, .01, .5],
  ripple:   ['weave', 'Spectrum ripple', 0, 2, .01, .6],
  imprint:  ['weave', 'Track memory', 0, 1, .01, 0],
  // light
  exposure: ['glow', 'Exposure', .1, 4, .01, 1],
  bloom:    ['glow', 'Glow', 0, 3, .01, .8],
  radius:   ['glow', 'Glow reach', 0, 1, .01, .55],
  memory:   ['glow', 'Long exposure', 0, .97, .01, .55],
  tzoom:    ['glow', 'Trail zoom', -1, 1, .01, 0],
  tspin:    ['glow', 'Trail twist', -1, 1, .01, 0],
  fringe:   ['lens', 'Colour fringe', 0, 2, .01, .15],
  grain:    ['lens', 'Grain', 0, 1, .01, .22],
  vignette: ['lens', 'Vignette', 0, 1, .01, .5],
  contrast: ['lens', 'Contrast', .7, 1.6, .01, 1.06],
  sat:      ['lens', 'Saturation', 0, 2, .01, 1.05],
  temp:     ['lens', 'Warmth', -1, 1, .01, 0],
  // colour
  hue:      ['colour', 'Hue shift', -180, 180, 1, 0, '°'],
  shift:    ['colour', 'Palette slide', -1, 1, .005, 0],
  cycle:    ['colour', 'Palette drift', 0, 1, .01, 0],
  cvar:     ['colour', 'Colour spread', 0, 1, .01, .22],
  cpitch:   ['colour', 'Follow the note', 0, 1, .01, 0],
  // world
  dust:     ['world', 'Dust', 0, 1, .01, .1],
  bokeh:    ['world', 'Soft lights', 0, 1, .01, 0],
  bokehSize:['world', 'Soft light size', .2, 3, .01, 1],
  drift:    ['world', 'Dust drift', -1, 1, .01, .12],
  floor:    ['world', 'Mirror floor', 0, 1, .01, 0],
  floorY:   ['world', 'Floor height', -1.3, .2, .005, -1],
  floorWave:['world', 'Water ripples', 0, 3, .01, 1],
  haze:     ['world', 'Horizon haze', 0, 1, .01, 0],
  hazeSize: ['world', 'Haze height', .1, 3, .01, 1],
  // growth
  grow:     ['grow', 'Growth by hand', 0, 1, .005, 1],
  rise:     ['grow', 'Time to unfold', .3, 30, .1, 7, 's'],
  fall:     ['grow', 'Time to fade', .3, 30, .1, 9, 's'],
  punch:    ['beat', 'Swell on beat', 0, 1, .01, .3],
  pulse:    ['beat', 'Light wave on beat', 0, 2, .01, .8],
  react:    ['beat', 'Overall reaction', 0, 2.5, .01, 1],
};

IM.BANDS = [['sub', 'Sub'], ['bass', 'Bass'], ['low', 'Low mids'], ['mid', 'Mids'], ['high', 'Highs'], ['air', 'Air'], ['loud', 'Loudness'], ['beat', 'Beat']];
IM.MODS = [...IM.BANDS, ['build', 'Slow build'], ['bright', 'Brightness of sound'], ['note', 'Note'], ['lfo1', 'Slow wave'], ['lfo2', 'Tempo wave'], ['step', 'Random per beat'], ['px', 'Pointer left–right'], ['py', 'Pointer up–down']];

/* ---------- palettes: stops [position, colour] from shadow to highlight ---------- */
IM.PALETTES = [
  ['ivory',    'Ivory',        [[0, '#8d6a4a'], [.3, '#cfae86'], [.62, '#f0dfc4'], [1, '#fffaf2']]],
  ['copper',   'Copper',       [[0, '#5e2a1c'], [.32, '#b2603f'], [.66, '#e6ae88'], [1, '#fff0e0']]],
  ['frost',    'Rose frost',   [[0, '#28497a'], [.33, '#7ba0cb'], [.58, '#e4e8f2'], [.78, '#e0a0b0'], [1, '#a07a4c']]],
  ['gilt',     'Gilt',         [[0, '#6a3d12'], [.35, '#cc8a34'], [.7, '#f8cf8e'], [1, '#fbf6ec']]],
  ['pearl',    'Abyssal pearl',[[0, '#0e4a5c'], [.35, '#3fa7b5'], [.68, '#c8efe9'], [1, '#f7e9f1']]],
  ['orchid',   'Orchid',       [[0, '#5b2a58'], [.32, '#b8628f'], [.64, '#f0b2b4'], [1, '#fff0e2']]],
  ['cobalt',   'Cobalt',       [[0, '#142a7a'], [.36, '#3f6fe0'], [.7, '#b9d2ff'], [1, '#fff6e4']]],
  ['cinder',   'Cinder',       [[0, '#4d0f12'], [.34, '#c22d22'], [.66, '#ff9a5c'], [1, '#fff0d8']]],
  ['moss',     'Lichen',       [[0, '#24401f'], [.35, '#7a9a4a'], [.68, '#dbe3ab'], [1, '#fffbe8']]],
  ['silver',   'Silver',       [[0, '#3f4650'], [.35, '#8e98a6'], [.7, '#dfe5ec'], [1, '#ffffff']]],
  ['opal',     'Opal',         [[0, '#2b5f8c'], [.25, '#74c7c4'], [.5, '#f6efd9'], [.75, '#f0a9a0'], [1, '#8a6bc4']]],
  ['regal',    'Regal',        [[0, '#80591c'], [.34, '#e2b24c'], [.6, '#f7ecd6'], [.82, '#b4cbee'], [1, '#48699f']]],
  ['dusk',     'Dusk',         [[0, '#2c2350'], [.35, '#7f6bc0'], [.68, '#e2c4dc'], [1, '#ffe9cf']]],
  ['blush',    'Blush',        [[0, '#7c3d45'], [.34, '#cf8683'], [.68, '#f5cfc0'], [1, '#fff7ee']]],
  ['aurora',   'Aurora',       [[0, '#10406b'], [.3, '#25a98c'], [.6, '#c9f5b5'], [1, '#e8a6ff']]],
];

/* ---------- silhouettes: half-width (0..1) from top (v=0) to bottom (v=1) ---------- */
(() => {
  const S = Math.sin, P = Math.PI, pw = Math.pow, mx = Math.max, sm = (a, b, x) => { x = Math.min(1, mx(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  IM.SHAPES = [
    ['Spindle',   v => pw(S(P * pw(v, .8)), 1.15)],
    ['Orb',       v => Math.sqrt(mx(0, 1 - pw(2 * v - 1, 2)))],
    ['Teardrop',  v => pw(S(P * pw(v, 1.7)), .85)],
    ['Bell',      v => Math.sqrt(mx(0, 1 - pw(1 - Math.min(1, v * 1.35), 2))) * (1 + .22 * sm(.7, 1, v))/1.22],
    ['Hourglass', v => .16 + .84 * pw(Math.abs(Math.cos(P * v)), 1.1)],
    ['Amphora',   v => .16 + .84 * pw(S(P * mx(0, (v - .12) / .88)), .9) * sm(.08, .3, v) + .25 * (1 - sm(0, .09, v))],
    ['Lantern',   v => 1 - Math.abs(2 * v - 1)],
    ['Column',    v => (.55 + .45 * S(P * (v * .8 + .1))) * sm(0, .1, v) * (1 - pw(mx(0, (v - .55) / .45), 1.6))],
    ['Two lobes', v => mx(.62 * S(P * Math.min(1, v / .42)) * (v < .42 ? 1 : 0), v > .32 ? S(P * (v - .32) / .68) : 0) + .05],
    ['Three lobes', v => .1 + .9 * Math.abs(S(P * 3 * v)) * (.55 + .45 * S(P * v))],
    ['Vesica',    v => S(P * v)],
    ['Drape',     v => .12 + .88 * pw(v, .75) * (1 - .35 * pw(mx(0, v - .7) / .3, 2))],
    ['Spire',     v => pw(v, 1.5)],
    ['Heart',     v => pw(mx(0, S(P * pw(v, .55))), .8)],
  ];
  IM.SHAPE_DRAWN = 14;
  const K = [[0, .02], [.05, .27], [.1, .33], [.155, .24], [.2, .085], [.245, .13], [.3, .55], [.37, .78], [.45, .62], [.53, .3], [.6, .34], [.69, .66], [.78, .74], [.88, .46], [1, .01]];
  IM.DRAWN_DEFAULT = Array.from({ length: 48 }, (_, i) => { const v = i / 47; let j = 0; while (j < K.length - 2 && v > K[j + 1][0]) j++; const t = (v - K[j][0]) / (K[j + 1][0] - K[j][0]), e = t * t * (3 - 2 * t); return +(K[j][1] + (K[j + 1][1] - K[j][1]) * e).toFixed(3); });
})();

/* ---------- part types: label, hint, which dials apply and how they are named ---------- */
const F = { x: ['Sideways', -1.2, 1.2, .005], y: ['Height', -1.3, 1.3, .005], w: ['Width', .01, 1.6, .005], h: ['Length', -2, 2, .005], d: ['Roundness', 0, 1.5, .01] };
IM.TYPES = {
  vessel: { name: 'Vessel', shape: 1, f: { ...F, tw: ['Twist', -2, 2, .01], ga: ['Gather into ribs', 0, 1, .01], pt: ['Ribs', 1, 12, 1], sr: ['Fill inside', 0, 1, .01], be: ['Lean', -1, 1, .01], lv: ['Broken strands', 0, 1, .01] } },
  nest: { name: 'Nest', closed: 1, f: { ...F, sr: ['Tangle', 0, 1, .01], be: ['Wobble', 0, 2, .01], tw: ['Tip', -2, 2, .01], lv: ['Broken strands', 0, 1, .01] } },
  plume: { name: 'Plume', flat: 1, f: { ...F, be: ['Flare', .15, 4, .01], sr: ['Fan', 0, 2, .01], ar: ['Fall over', 0, 1.5, .01], tw: ['Curl', -2, 2, .01], lv: ['Uneven ends', 0, 1, .01] } },
  halo: { name: 'Halo', flat: 1, closed: 1, f: { ...F, pt: ['Rings (0 = growth rings)', 0, 12, 1], sr: ['Ring spacing', 0, 1, .01], ga: ['Ribbon width', 0, 1, .01], be: ['Tip over', 0, 1, .01], tw: ['Stack', -2, 2, .01], lv: ['Broken arcs', 0, 1, .01] } },
  petal: { name: 'Petals', flat: 1, shape: 1, f: { ...F, pt: ['Petals', 1, 24, 1], ar: ['Direction', -.5, .5, .005], sr: ['Fan', 0, 1, .005], be: ['Curl', -2.5, 2.5, .01], ga: ['Cup', -1, 1, .01], tw: ['Swirl', -3, 3, .01], lv: ['Uneven ends', 0, 1, .01] } },
  web: { name: 'Web', flat: 1, f: { ...F, tw: ['Pattern', 1.5, 9, .01], be: ['Pull inward', -.6, .9, .01], ga: ['Slack', 0, 2, .01], sr: ['Front–back', -1, 1, .01] } },
  strata: { name: 'Ridges', flat: 1, f: { x: F.x, y: F.y, w: F.w, h: ['Depth', .1, 3, .01], be: ['Peak height', 0, 1.5, .01], ga: ['Rolling hills', 0, 3, .01], sr: ['Widen', -1, 1, .01] } },
  helix: { name: 'Helix', shape: 1, f: { ...F, pt: ['Strands', 1, 8, 1], tw: ['Turns', -5, 5, .01], sr: ['Thickness', 0, 1, .01], be: ['Ply', -1, 1, .01], lv: ['Broken strands', 0, 1, .01] } },
  knot: { name: 'Knot', closed: 1, f: { ...F, pt: ['Loops around', 1, 9, 1], tw: ['Loops through', 1, 12, 1], sr: ['Thickness', 0, 1, .01], be: ['Ply', -1, 1, .01], lv: ['Broken strands', 0, 1, .01] } },
  tendril: { name: 'Tendrils', f: { ...F, h: ['Length', 0, 2.4, .005], be: ['Sway', 0, 3, .01], sr: ['Fill inside', 0, 1, .01], tw: ['Draw together', -1, 1.2, .01], lv: ['Uneven ends', 0, 1, .01] } },
  ray: { name: 'Rays', f: { ...F, w: ['Inner radius', 0, 1, .005], h: ['Length', 0, 2, .005], sr: ['All round (0 = flat)', 0, 1, 1], be: ['Curve', -2, 2, .01], tw: ['Swirl', -2, 2, .01], lv: ['Uneven ends', 0, 1, .01] } },
};
IM.PART_COMMON = {
  n: ['Share of strands', .05, 4, .01], br: ['Light', 0, 4, .01], we: ['Weight', .3, 4, .01], bd: ['Beads', 0, 4, .01],
  ln: ['Line light', 0, 3, .01], bz: ['Bead size', .2, 4, .01], cm: ['Comets', 0, 6, .01], st: ['Stray strands', 0, 3, .01], rp: ['Spectrum ripple', 0, 3, .01],
  ca: ['Colour at start', 0, 1, .005], cb: ['Colour at end', 0, 1, .005],
  sp: ['Spin', -2, 2, .01], re: ['Reaction', 0, 3, .01], dl: ['Unfolds', 0, 1, .01],
};
const PART0 = { t: 'vessel', name: '', on: true, n: 1, x: 0, y: 0, w: .3, h: .6, d: 1, sh: 0, tw: 0, sp: .1, be: 0, sr: 0, ga: 0, pt: 3, ar: 0, br: 1, ca: .3, cb: .7, we: 1, bd: 1, ln: 1, bz: 1, cm: 1, st: 1, rp: 1, dl: .2, sd: 1, dr: 'bass', re: 1, lv: .3 };
let seed = 1;
const O = (t, name, o = {}) => ({ ...PART0, t, name, sd: seed++, ...(t === 'plume' ? { be: 1, sr: 1 } : {}), ...o });
IM.newPart = (t, name) => ({ ...O(t, name), sd: 1 + Math.floor(Math.random() * 9000), dl: 0, ...({ nest: { w: .2, h: .3, sr: .5 }, halo: { w: .5, h: 1, sr: .4 }, petal: { sh: 10, w: .25, h: .7, sr: .5, pt: 5 }, web: { w: .5, h: 1, tw: 2 }, strata: { w: .8, h: 1.4, be: .3 }, helix: { pt: 2, w: .25, h: 1.6, tw: 1.5, sr: .3 }, knot: { pt: 2, tw: 3, w: .4, h: .7, sr: .3 }, tendril: { h: 1, w: .25, be: 1 }, ray: { w: .15, h: .6, sr: 1 }, plume: { w: .4, h: .7 } }[t] || {}) });

/* ---------- scenes ---------- */
const scene = (id, name, note, fit, pal, d, parts, grow = 'music', mods = {}) => {
  const dials = {}; for (const k in IM.DIALS) dials[k] = IM.DIALS[k][5];
  return { v: 1, id, name, note, fit, pal: IM.PALETTES.find(p => p[0] === pal)[2].map(s => s.slice()), bg: '#000000', mirror: true, grow, anchor: 0, d: { ...dials, ...d }, parts, mods, drawn: null, words: { on: false, text: '', size: .5, y: -1.12, x: 0, track: .12, glow: 1, colour: .7 } };
};
IM.SCENES = [
  scene('chrysalis', 'Chrysalis', 'A sheathed body spun from the core outward', .52, 'ivory',
    { ripple: .5, comets: 6, memory: .6, stray: .7, posY: .02, dust: .04 }, [
      O('nest', 'Core', { y: .56, w: .165, h: .31, sr: .5, be: .5, n: 1.2, br: 1.7, ca: .42, cb: .85, dl: 0, bd: 1.5, sp: .5, dr: 'bass', re: .9 }),
      O('vessel', 'Crown', { y: .89, w: .125, h: .2, sh: 1, n: .5, br: .85, ca: .12, cb: .5, dl: .08, bd: 1.7, tw: .12, dr: 'high', sp: .2, re: .8 }),
      O('plume', 'Collar', { y: .78, w: .2, h: -.24, be: 1.7, sr: .9, n: .16, br: .55, ca: .8, cb: .4, dl: .2, bd: 1.5, lv: .4, dr: 'mid' }),
      O('vessel', 'Spire', { y: .52, w: .095, h: .48, sh: 12, n: .6, br: 2.2, ca: .7, cb: 1, dl: .1, bd: .4, sr: .5, dr: 'bass', lv: .1, re: .6 }),
      O('vessel', 'Column', { y: -.24, w: .165, h: 1.56, sh: 7, n: 2.6, br: 1.25, ca: .5, cb: .8, ga: .6, pt: 5, tw: .1, dl: .16, bd: .9, sp: .06, dr: 'low', re: .4, lv: .35 }),
      O('vessel', 'Upper wings', { y: .03, w: .41, h: 1.22, sh: 0, n: 1.1, br: .75, ca: .35, cb: .6, dl: .55, ga: .82, pt: 2, d: .5, tw: .1, sp: .04, dr: 'mid', re: .35, bd: .6, lv: .4 }),
      O('vessel', 'Lower wings', { y: -.44, w: .355, h: 1.13, sh: 0, n: 1.7, br: .9, ca: .4, cb: .68, dl: .5, ga: .6, pt: 3, d: .7, tw: -.14, sp: -.05, dr: 'bass', re: .35, bd: .75, lv: .3 }),
      O('halo', 'Girdle', { y: -.54, w: .135, h: .27, pt: 2, sr: .25, be: .9, n: .05, br: 1.2, ca: .8, cb: 1, dl: .7, bd: .8, lv: .1, dr: 'high' }),
      O('tendril', 'Halo threads', { y: .5, w: .45, h: 1.3, be: .8, tw: .1, n: .07, br: .42, ca: .5, cb: .5, dl: .8, bd: .2, dr: 'air', lv: .7 }),
    ]),
  scene('idol', 'Idol', 'A stacked totem that glows from the middle', .56, 'copper',
    { ripple: .5, comets: 6, memory: .62, stray: .9, dust: .05, posY: 0 }, [
      O('nest', 'Heart', { y: .2, w: .165, h: .28, sr: .7, n: 1.1, br: 1.7, ca: .72, cb: 1, dl: 0, bd: 1.6, sp: .6, re: 1 }),
      O('vessel', 'Dome', { y: .62, w: .295, h: .8, sh: 2, n: 2, br: 1, ca: .12, cb: .5, dl: .14, ga: .4, pt: 3, tw: .12, bd: 1.1, dr: 'low', re: .45, lv: .35 }),
      O('vessel', 'Cap', { y: .6, w: .24, h: .58, sh: 12, n: .7, br: .95, ca: .75, cb: .25, dl: .4, ga: .8, pt: 2, bd: .9, dr: 'mid', lv: .5, re: .5 }),
      O('petal', 'Horns', { x: .29, y: .5, w: .16, h: .54, sh: 10, pt: 1, ar: .1, sr: 0, be: -.6, sp: .05, n: .5, br: .85, ca: .5, cb: .88, dl: .4, bd: 1.4, dr: 'high', d: .8, re: .5 }),
      O('vessel', 'Lantern', { y: .05, w: .225, h: .48, sh: 6, n: 1.4, br: 1.35, ca: .55, cb: .95, dl: .12, ga: .9, pt: 2, d: .8, bd: 1.1, dr: 'bass', re: .5 }),
      O('vessel', 'Belly', { y: -.59, w: .325, h: .84, sh: 0, n: 2.2, br: .95, ca: .6, cb: .2, dl: .5, ga: .5, pt: 4, tw: -.12, bd: 1, dr: 'sub', re: .45, lv: .3 }),
      O('plume', 'Stem', { y: -.18, w: .26, h: -.9, be: 1.7, sr: .8, n: .3, br: .6, ca: .7, cb: .2, dl: .3, bd: .9, dr: 'low', lv: .5 }),
      O('vessel', 'Side pods', { x: .37, y: -.5, w: .07, h: .82, sh: 8, n: .5, br: .75, ca: .15, cb: .6, dl: .62, bd: 1.3, tw: .4, dr: 'mid', lv: .4 }),
      O('petal', 'Lower curls', { x: .1, y: -.52, w: .2, h: .62, sh: 0, pt: 1, ar: -.42, be: -1, n: .3, br: .6, ca: .8, cb: .4, dl: .72, bd: 1.2, dr: 'high', lv: .6 }),
      O('halo', 'Aura', { y: .1, w: .42, h: 1.5, pt: 3, sr: .3, n: .12, br: .35, ca: .5, cb: .8, dl: .76, bd: .4, dr: 'air', lv: .9 }),
    ]),
  scene('mask', 'Mask', 'A face implied by rings, floating over black water', .68, 'frost',
    { density: .5, ripple: .35, turb: .04, comets: 9, memory: .45, dust: .6, bokeh: .5, bokehSize: .5, floor: .8, floorY: -.62, floorWave: .2, haze: .35, hazeSize: .22, posY: .3, zoom: .86, stray: .4, vignette: .5, cvar: .16, beadSize: .8, exposure: 1.1, radius: .45 }, [
      O('halo', 'Outer rings', { y: .1, w: .545, h: 1.2, pt: 2, sr: .3, ga: .15, n: .12, br: .36, ln: .6, ca: .28, cb: .56, dl: .3, bd: 3.8, bz: 1.15, sp: .1, st: 0, rp: 0, lv: .1, dr: 'loud', re: .2 }),
      O('halo', 'Inner rings', { y: .07, w: .452, h: 1.07, pt: 2, sr: .3, ga: .15, n: .12, br: .36, ln: .6, ca: .28, cb: .56, dl: .36, bd: 3.8, bz: 1.15, sp: -.08, st: 0, rp: 0, lv: .1, dr: 'loud', re: .2 }),
      O('nest', 'Brow', { y: .262, w: .11, h: .17, sr: .75, n: .8, br: .55, ln: .3, ca: .55, cb: .82, dl: 0, bd: 3.2, bz: .8, sp: .5, cm: .3, dr: 'mid', re: .6 }),
      O('nest', 'Brow frost', { y: .25, w: .16, h: .2, sr: .55, n: .45, br: .4, ln: .2, ca: .15, cb: .45, dl: .04, bd: 3.2, bz: .7, sp: -.3, cm: .3, dr: 'high', re: .5 }),
      O('vessel', 'Tent', { y: .7, w: .29, h: .58, sh: 12, n: .22, br: .6, ca: .22, cb: .38, dl: .5, ga: .55, pt: 1, sp: 0, tw: .06, bd: 1.6, bz: .9, dr: 'high', lv: .3, re: .4 }),
      O('vessel', 'Veil', { y: .46, w: .27, h: .56, sh: 13, n: .22, br: .5, ca: .1, cb: .38, dl: .34, ga: .4, pt: 1, sp: 0, tw: .1, bd: 1.6, bz: .8, st: 1.5, dr: 'mid', lv: .5, re: .4 }),
      O('petal', 'Ears', { y: .36, w: .1, h: .66, sh: 10, pt: 1, ar: .04, be: .27, n: .06, br: .36, ca: .95, cb: 1, dl: .2, bd: .3, lv: .15, dr: 'mid', re: .3 }),
      O('plume', 'Ear wires', { x: .1, y: .5, w: .4, h: .66, be: .6, sr: .3, ar: 1.5, n: .05, br: .26, ca: .95, cb: 1, dl: .62, bd: .3, lv: .15, dr: 'mid', re: .3 }),
      O('petal', 'Jaw', { y: -.5, w: .15, h: .65, sh: 0, pt: 1, ar: .11, be: -.45, n: .7, br: .5, ln: .8, ca: .55, cb: .8, dl: .24, bd: 2.6, bz: .9, sp: .02, tw: 0, st: 1.2, rp: 1.6, dr: 'bass', re: .2, lv: .8 }),
      O('nest', 'Cheeks', { x: .2, y: -.12, w: .05, h: .17, sr: .9, be: 1.6, n: .26, br: .55, ln: .5, ca: .5, cb: .8, dl: .28, bd: 3.4, bz: 1.1, cm: .3, dr: 'bass', re: .8 }),
      O('plume', 'Whiskers', { x: .14, y: -.1, w: .1, h: -.38, be: .9, sr: 1, n: .06, br: .7, ca: .55, cb: .78, dl: .5, bd: 1.4, cm: 3, dr: 'beat', re: .2, lv: .6 }),
      O('vessel', 'Chin', { y: -.34, w: .14, h: .36, sh: 13, n: .35, br: .45, ln: .7, ca: .8, cb: .45, dl: .42, ga: .6, pt: 2, tw: .2, st: .6, bd: 2.4, bz: .8, dr: 'low', re: .4, lv: .9 }),
      O('petal', 'Pendant', { y: -.947, w: .05, h: 1, sh: 0, pt: 1, ar: .125, be: -.3, n: .06, br: .45, ca: .92, cb: 1, dl: .66, bd: 1.6, dr: 'sub', re: .2, lv: .3 }),
    ]),
  scene('scarab', 'Scarab', 'A fountain-crowned shell pouring its light into one bright bulb', .56, 'ivory',
    { ripple: .5, comets: 9, memory: .6, stray: .8, posY: 0, dust: .04 }, [
      O('nest', 'Heart', { y: -.14, w: .2, h: .18, sr: .6, n: 1, br: 1.7, ca: .5, cb: .95, dl: 0, bd: 1.6, sp: .5, dr: 'bass', re: 1.1 }),
      O('vessel', 'Bulb', { y: -.6, w: .205, h: .8, sh: 2, n: 2.2, br: 1.9, ca: .85, cb: 1, dl: .1, ga: .3, pt: 4, sr: .3, bd: .8, dr: 'bass', re: .5, lv: .2 }),
      O('vessel', 'Shell', { y: .39, w: .29, h: 1.02, sh: 10, n: 2, br: 1, ca: .3, cb: .7, dl: .3, ga: .7, pt: 3, tw: .22, bd: 1, dr: 'low', re: .45, lv: .3 }),
      O('vessel', 'Inner shell', { y: .42, w: .17, h: .92, sh: 5, n: .8, br: .85, ca: .6, cb: .9, dl: .42, ga: .8, pt: 2, tw: -.2, bd: 1, dr: 'mid', re: .5, lv: .4 }),
      O('petal', 'Fountain', { y: .9, w: .3, h: .56, sh: 0, pt: 3, sr: .1, ar: .02, be: 2.5, n: .5, br: .9, ca: .7, cb: .9, dl: .5, bd: 2, dr: 'high', re: .8, lv: .5 }),
      O('halo', 'Hoop', { y: .66, w: .17, h: .34, pt: 2, sr: .2, be: .72, n: .05, br: 1.1, ca: .7, cb: .9, dl: .66, bd: 1, dr: 'high' }),
      O('vessel', 'Wing cases', { y: .06, w: .465, h: .95, sh: 1, n: .8, br: .34, ca: .15, cb: .4, dl: .56, ga: .5, pt: 2, d: .5, sr: .3, bd: .35, dr: 'mid', re: .3, lv: .3 }),
      O('vessel', 'Lower case', { y: -.72, w: .225, h: .56, sh: 1, n: .35, br: .8, ca: .7, cb: .9, dl: .6, bd: 1.8, dr: 'low', re: .4 }),
      O('halo', 'Girdle', { y: -.82, w: .135, h: .27, pt: 2, sr: .25, be: .92, n: .05, br: 1.2, ca: .9, cb: 1, dl: .7, bd: .8, dr: 'high' }),
      O('petal', 'Fins', { x: .12, y: -.72, w: .34, h: .32, sh: 1, pt: 1, ar: -.2, be: -.2, n: .1, br: .5, ca: .4, cb: .6, dl: .78, bd: .1, dr: 'air', lv: .1 }),
    ]),
  scene('regalia', 'Regalia', 'An empty hood, a gold throat and a necklace of sparks over dark water', .68, 'regal',
    { density: .5, ripple: .35, turb: .06, comets: 8, memory: .45, dust: .8, bokeh: .5, bokehSize: .5, floor: .85, floorY: -.62, floorWave: .2, haze: .35, hazeSize: .22, posY: .3, zoom: .86, stray: .4, vignette: .5, twinkle: 1, beadSize: .8, exposure: 1.1, radius: .45 }, [
      O('vessel', 'Throat', { y: -.5, w: .09, h: .5, sh: 13, n: .3, br: .35, ln: .04, ca: .24, cb: .58, dl: .08, sr: 1, bd: 3.2, bz: 1, cm: .3, dr: 'bass', re: .6, lv: 1 }),
      O('vessel', 'Throat dust', { y: -.56, w: .2, h: .66, sh: 4, n: .32, br: .24, ln: 0, ca: .2, cb: .55, dl: .2, sr: 1, bd: 2.8, bz: .7, cm: 0, dr: 'low', re: .5, lv: 1 }),
      O('plume', 'Upper sheaves', { x: .436, y: .02, w: .08, h: .32, be: .55, sr: 2, n: .07, br: .9, ca: .62, cb: .88, dl: .22, bd: .5, st: .3, dr: 'mid', re: .2, lv: .5 }),
      O('plume', 'Lower sheaves', { x: .436, y: .02, w: .13, h: -.54, be: .6, sr: 2, n: .09, br: .9, ca: .56, cb: .3, dl: .28, bd: .8, st: .3, dr: 'low', re: .15, lv: .55 }),
      O('nest', 'Nodes', { x: .436, y: .02, w: .012, h: .02, sr: 1, n: .16, br: 2.4, ca: .45, cb: .6, dl: .2, bd: 2.5, bz: 1.1, cm: 0, dr: 'beat', re: 1.2, st: 0 }),
      O('halo', 'Hood', { y: .1, w: .53, h: 1.14, pt: 3, sr: .3, ga: .9, n: .24, br: .3, ln: 0, ca: .5, cb: .8, dl: .4, bd: 2.6, bz: .75, sp: .06, st: 3, cm: .3, dr: 'loud', re: .2, lv: 1 }),
      O('petal', 'Brow', { y: .352, w: .05, h: .29, sh: 7, pt: 1, ar: .25, be: .42, n: .26, br: .6, ln: .06, ca: .58, cb: .85, dl: .12, bd: 3.4, bz: .85, st: 0, cm: 0, dr: 'mid', re: .5, lv: .3, x: -.05 }),
      O('petal', 'Crown wires', { x: .12, y: .33, w: .13, h: .42, sh: 0, pt: 1, ar: .04, be: -.4, n: .05, br: .5, ln: .8, ca: .8, cb: .9, dl: .5, bd: .7, dr: 'high', lv: .9, re: .3 }),
      O('petal', 'Temple wires', { x: .18, y: .26, w: .03, h: .42, sh: 0, pt: 1, ar: .12, be: -.5, n: .04, br: .5, ln: .8, ca: .8, cb: .9, dl: .5, bd: .7, dr: 'high', lv: .9, re: .3 }),
      O('petal', 'Chains', { x: .125, y: -.435, w: .006, h: .29, sh: 0, pt: 1, ar: .155, be: -.1, n: .05, br: .45, ca: .35, cb: .3, dl: .5, bd: .5, cm: 0, dr: 'low', re: .2, lv: .1 }),
      O('petal', 'Collar', { y: -.27, w: .06, h: .36, sh: 7, pt: 1, ar: .25, be: -.62, n: .1, br: .22, ln: .05, ca: .3, cb: .4, dl: .3, bd: 2.6, bz: .7, cm: 0, dr: 'low', re: .3, lv: .5 }),
      O('petal', 'Necklace', { y: -.795, w: .006, h: .41, sh: 7, pt: 1, ar: .25, be: -.07, n: .05, br: .9, ca: .5, cb: .34, dl: .55, bd: .4, cm: .5, dr: 'sub', re: .1, lv: 0, st: 0 }),
      O('nest', 'Stones', { x: .395, y: -.745, w: .022, h: .08, sr: 1, n: .07, br: .5, ln: 0, ca: .3, cb: .5, dl: .6, bd: 2.6, bz: .8, cm: 0, dr: 'beat', re: .8, st: 0 }),
      O('nest', 'Clasp', { y: -.795, w: .014, h: .018, sr: 1, n: .12, br: 2.2, ca: .4, cb: .55, dl: .5, bd: 2.5, bz: 1.1, cm: 0, dr: 'beat', re: 1.2, st: 0 }),
      O('petal', 'Shoulders', { y: -.545, w: .02, h: .36, sh: 7, pt: 1, ar: .25, be: .6, n: .05, br: .1, ca: .34, cb: .3, dl: .66, bd: 1, cm: 0, dr: 'low', re: .15, lv: .1, x: .1 }),
      O('tendril', 'Gaze', { y: .22, w: .15, h: .34, be: 0, sr: .5, n: .1, br: .7, ln: 0, bd: 0, cm: 4, ca: .4, cb: .75, dl: .2, dr: 'high', re: .2, lv: 0 }),
    ]),
  scene('medusa', 'Medusa', 'A bell that breathes with the kick and trails long tendrils', .62, 'pearl',
    { ripple: .7, turb: .22, flow: .7, comets: 7, memory: .66, dust: .4, bokeh: .35, drift: -.1, posY: .02, spin: .1, tilt: 8, pulse: 1 }, [
      O('nest', 'Lantern', { y: .5, w: .15, h: .24, sr: .8, n: .6, br: 1.1, ca: .75, cb: 1, dl: 0, bd: 1.8, sp: .4, dr: 'mid', re: 1.3 }),
      O('vessel', 'Bell', { y: .58, w: .44, h: .74, sh: 3, n: 1.6, br: .85, ca: .55, cb: .3, dl: .14, ga: .5, pt: 8, bd: 1.1, dr: 'bass', re: 1.8, lv: .3 }),
      O('vessel', 'Inner bell', { y: .56, w: .27, h: .54, sh: 3, n: .7, br: .7, ca: .85, cb: .5, dl: .24, tw: .3, bd: 1.2, dr: 'low', re: 1.5 }),
      O('halo', 'Hem', { y: .22, w: .44, h: .88, pt: 3, sr: .1, be: .88, n: .16, br: .8, ca: .6, cb: .9, dl: .36, bd: 1.4, dr: 'bass', re: 1.8, lv: .3, sp: .2 }),
      O('tendril', 'Long tendrils', { y: .24, w: .38, h: 1.42, be: 1.25, tw: .55, sr: .4, n: .75, br: .8, ca: .5, cb: .15, dl: .4, bd: 1.4, dr: 'low', lv: .6 }),
      O('tendril', 'Oral arms', { y: .42, w: .13, h: 1.05, be: 1.7, tw: -.4, sr: 1, n: .9, br: .85, ca: .9, cb: .5, dl: .3, bd: 1, dr: 'mid', lv: .5 }),
    ]),
  scene('loom', 'Loom', 'String art that retunes itself: every strand is a chord across the ring', .70, 'orchid',
    { ripple: .9, comets: 8, memory: .5, turb: .03, spin: .03, stray: .15, persp: .6, dust: .06, beads: .8, depth: .1 }, [
      O('web', 'First weave', { w: .62, h: 1.24, tw: 2, n: 1.5, br: .62, ca: .15, cb: .75, dl: .1, bd: .7, sp: .05, dr: 'low', re: 1, d: .5 }),
      O('web', 'Second weave', { w: .48, h: .96, tw: 5, be: .06, n: 1, br: .6, ca: .55, cb: .95, dl: .42, bd: .8, sp: -.08, dr: 'mid', re: 1, d: 1 }),
      O('web', 'Eye', { w: .22, h: .44, tw: 3, n: .5, br: .7, ca: .85, cb: 1, dl: .2, bd: 1.2, sp: .2, dr: 'high', re: 1, d: 1 }),
      O('nest', 'Pupil', { w: .085, h: .16, sr: 1, n: .35, br: 1.2, ca: .8, cb: 1, dl: 0, bd: 1.5, dr: 'bass', re: 2, sp: .8 }),
      O('halo', 'Rim', { w: .65, h: 1.3, pt: 2, sr: .08, n: .22, br: .9, ca: .4, cb: .7, dl: .55, bd: 1.4, dr: 'loud', lv: .4, sp: .1 }),
      O('petal', 'Finials', { y: .62, w: .16, h: .4, sh: 0, pt: 3, sr: .24, n: .3, br: .6, ca: .7, cb: .3, dl: .7, bd: 1.1, dr: 'air' }),
      O('petal', 'Pendants', { y: -.62, w: .16, h: .46, sh: 0, pt: 3, ar: .5, sr: .24, n: .3, br: .6, ca: .7, cb: .3, dl: .74, bd: 1.1, dr: 'sub' }),
    ]),
  scene('ridge', 'Ridge', 'The last few seconds of sound as a mountain range under a small sun', 1.0, 'gilt',
    { ripple: 1.1, tilt: 21, spin: 0, persp: .75, comets: 6, memory: .35, dust: .45, bokeh: .4, floor: .8, floorY: -.42, haze: .5, posY: .12, turb: .02, stray: .1, depth: 0, zoom: 1.05, twinkle: 1 }, [
      O('strata', 'Range', { y: -.24, w: .95, h: 1.7, be: .52, ga: 1, sr: .2, n: 2.6, br: .75, ca: .05, cb: .85, dl: .06, bd: .55, dr: 'bass', re: .8, we: 1.05 }),
      O('nest', 'Sun', { y: .62, w: .13, h: .26, sr: 1, n: .8, br: 1.2, ca: .7, cb: 1, dl: 0, bd: 1.6, sp: .4, dr: 'bass', re: 1.6 }),
      O('halo', 'Corona', { y: .62, w: .3, h: .6, pt: 5, sr: .9, n: .3, br: .7, ca: .35, cb: .7, dl: .4, bd: 1.2, dr: 'loud', lv: .6, sp: .15 }),
      O('ray', 'Sunbeams', { y: .62, w: .16, h: .5, sr: 0, d: .2, n: .3, br: .5, ca: .8, cb: .2, dl: .55, bd: .7, dr: 'high', re: 1.3, lv: .8 }),
    ]),
  scene('helix', 'Helix', 'Two braided cords wound around a lit stair', .50, 'cobalt',
    { ripple: .7, spin: .3, comets: 8, memory: .58, turb: .06, persp: .5, dust: .16, depth: .7, stray: .5, beadFlow: .5 }, [
      O('helix', 'Cords', { w: .3, h: 2.05, sh: 10, pt: 2, tw: 1.75, sr: .32, be: .4, n: 1.9, br: 1, ca: .2, cb: .8, dl: .12, bd: 1.1, sp: .15, dr: 'bass', re: 1, lv: .4 }),
      O('helix', 'Counter cords', { w: .2, h: 1.7, sh: 10, pt: 3, tw: -2.4, sr: .16, n: .8, br: .7, ca: .75, cb: .95, dl: .42, bd: 1.3, sp: -.2, dr: 'mid', re: 1.2, lv: .5 }),
      O('vessel', 'Spine', { w: .035, h: 2.1, sh: 10, n: .4, br: 1.1, ca: .9, cb: 1, dl: 0, bd: 1.2, sr: .6, dr: 'beat', re: 2 }),
      O('nest', 'Node', { w: .12, h: .22, sr: .5, n: .5, br: 1, ca: .7, cb: 1, dl: 0, bd: 2, dr: 'bass', re: 2, sp: .7 }),
      O('halo', 'Upper hoop', { y: .5, w: .26, h: .5, pt: 2, sr: .15, be: .88, n: .12, br: .9, ca: .5, cb: .8, dl: .6, bd: 1.6, dr: 'high', sp: .4 }),
      O('halo', 'Lower hoop', { y: -.5, w: .26, h: .5, pt: 2, sr: .15, be: .88, n: .12, br: .9, ca: .5, cb: .8, dl: .6, bd: 1.6, dr: 'high', sp: -.4 }),
      O('vessel', 'Sheath', { w: .42, h: 2.0, sh: 0, n: .35, br: .4, ca: .1, cb: .3, dl: .75, ga: .5, pt: 3, bd: .7, tw: .3, dr: 'loud', lv: .6 }),
    ]),
  scene('lotus', 'Lotus', 'Petals open ring by ring in sixfold symmetry', .9, 'orchid',
    { ripple: .8, folds: 6, comets: 12, memory: .55, spin: .0, turb: .04, stray: .4, beads: .9, dust: .08, tilt: 0, bloom: .9, cvar: .3 }, [
      O('nest', 'Seed', { w: .11, h: .22, sr: 1, n: .4, br: .8, ca: .85, cb: 1, dl: 0, bd: 1.4, dr: 'bass', re: 1.8, sp: .5 }),
      O('petal', 'Inner ring', { w: .2, h: .36, sh: 10, pt: 1, n: .8, br: .6, ca: 1, cb: .6, dl: .14, bd: 1, dr: 'mid', re: 1.2, lv: .1 }),
      O('petal', 'Middle ring', { w: .34, h: .56, sh: 10, pt: 1, ar: .0833, n: 1.3, br: 1.15, ca: .85, cb: .4, dl: .34, bd: .9, dr: 'low', re: 1.2, lv: .1 }),
      O('petal', 'Outer ring', { w: .42, h: .78, sh: 10, pt: 1, n: 1.7, br: 1.35, ca: .6, cb: .2, dl: .55, bd: .9, dr: 'bass', re: 1, lv: .1 }),
      O('plume', 'Stamens', { w: .07, h: .62, be: 1.6, sr: 1, n: .25, br: .7, ca: 1, cb: .7, dl: .5, bd: 2, dr: 'high', lv: .6 }),
      O('halo', 'Ripples', { w: .86, h: 1.72, pt: 3, sr: .18, n: .3, br: .5, ca: .2, cb: .45, dl: .74, bd: 1, dr: 'loud', re: .8, lv: .6, sp: .05 }),
    ]),
  scene('seraph', 'Seraph', 'Six wings around a watching eye', .98, 'ivory',
    { ripple: .7, comets: 8, memory: .62, turb: .08, stray: 1.1, spin: 0, persp: .5, dust: .14, haze: 0, twinkle: 1 }, [
      O('nest', 'Iris', { w: .12, h: .24, sr: .1, tw: 1, n: .6, br: 1, ca: .5, cb: .9, dl: 0, bd: 1.8, sp: .5, dr: 'bass', re: 1.5 }),
      O('halo', 'Eye', { w: .2, h: .24, pt: 2, sr: .3, n: .25, br: 1.2, ca: .75, cb: 1, dl: .1, bd: 1.4, dr: 'bass', re: 1.6, lv: .2 }),
      O('ray', 'Lashes', { w: .17, h: .28, sr: 0, d: .2, n: .3, br: .7, ca: .9, cb: .4, dl: .2, bd: 1, dr: 'high', re: 1.6 }),
      O('petal', 'Upper wings', { x: .05, y: .06, w: .17, h: 1.0, sh: 0, pt: 5, ar: -.085, sr: .17, be: -.5, n: 1.4, br: 1.15, ca: .9, cb: .3, dl: .3, bd: .9, dr: 'mid', re: 1.3, lv: .6 }),
      O('petal', 'Middle wings', { x: .07, w: .14, h: .84, sh: 0, pt: 4, ar: -.25, sr: .1, be: -.45, n: 1.1, br: 1.1, ca: .85, cb: .3, dl: .42, bd: .9, dr: 'low', re: 1.4, lv: .6 }),
      O('petal', 'Lower wings', { x: .05, y: -.06, w: .15, h: 1.12, sh: 0, pt: 5, ar: -.4, sr: .13, be: -.5, n: 1.4, br: 1.15, ca: .9, cb: .25, dl: .54, bd: .9, dr: 'bass', re: 1.1, lv: .6 }),
      O('halo', 'Nimbus', { w: .5, h: 1, pt: 3, sr: .25, n: .22, br: .6, ca: .4, cb: .6, dl: .7, bd: 1.2, dr: 'loud', lv: .6, sp: .1 }),
    ]),
  scene('pulsar', 'Pulsar', 'A burning knot that throws rays and polar jets on every hit', .80, 'cinder',
    { ripple: .9, spin: .22, tilt: 18, comets: 12, memory: .68, tzoom: .22, turb: .08, dust: .5, bokeh: .2, punch: .5, pulse: 1.4, persp: .6 }, [
      O('nest', 'Star', { w: .15, h: .3, sr: 1, n: .8, br: 1.3, ca: .75, cb: 1, dl: 0, bd: 1.6, sp: .9, dr: 'bass', re: 2 }),
      O('knot', 'Magnetic knot', { w: .44, h: .84, pt: 2, tw: 5, sr: .22, be: .3, n: 1.5, br: .8, ca: .25, cb: .7, dl: .2, bd: 1.2, sp: .3, dr: 'low', re: 1.2, lv: .6 }),
      O('ray', 'Discharge', { w: .16, h: .85, sr: 1, n: 1.1, br: .55, ca: .9, cb: .15, dl: .34, bd: .9, dr: 'bass', re: 1.7, lv: 1, be: .25, sp: .1 }),
      O('plume', 'North jet', { y: .12, w: .1, h: 1.0, be: 2.2, sr: 1, n: .5, br: .9, ca: 1, cb: .3, dl: .46, bd: 1.2, dr: 'beat', re: 1, lv: .6 }),
      O('plume', 'South jet', { y: -.12, w: .1, h: -1.0, be: 2.2, sr: 1, n: .5, br: .9, ca: 1, cb: .3, dl: .46, bd: 1.2, dr: 'beat', re: 1, lv: .6 }),
      O('halo', 'Disc', { w: .72, h: 1.44, pt: 6, sr: .8, be: .9, n: .7, br: .7, ca: .55, cb: .2, dl: .6, bd: 1.2, dr: 'mid', re: 1.2, lv: .7, sp: .35 }),
    ]),
  scene('relic', 'Relic', 'One strand for every moment played. The finished form belongs to that track alone', .74, 'opal',
    { ripple: 1.5, imprint: 1, comets: 5, memory: .4, turb: .02, spin: 0, stray: .1, dust: .06, density: 1.1, beads: .8, depth: 0, fringe: .1, cvar: .1 }, [
      O('halo', 'Growth rings', { y: .32, w: .56, h: 1.12, pt: 0, sr: .85, n: 1.4, br: .7, ca: .1, cb: .9, dl: 0, bd: .8, sp: .02, lv: .1, dr: 'loud', re: .3 }),
      O('nest', 'First note', { y: .32, w: .08, h: .16, sr: 1, n: .3, br: 1, ca: .5, cb: .6, dl: 0, bd: 1.5, dr: 'bass', re: 2, sp: .6 }),
      O('vessel', 'Record', { y: -.62, w: .34, h: .98, sh: 0, n: 1.2, br: .8, ca: .1, cb: .9, dl: 0, bd: 1, ga: .3, pt: 4, dr: 'low', re: .4, lv: .15 }),
      O('petal', 'Upper record', { y: .8, w: .14, h: .36, sh: 0, pt: 5, sr: .3, n: .4, br: .7, ca: .2, cb: .9, dl: 0, bd: 1, dr: 'mid', re: .5 }),
      O('tendril', 'Loose ends', { y: -.2, w: .5, h: .95, be: .8, tw: .2, n: .14, br: .6, ca: .2, cb: .8, dl: 0, bd: 1, dr: 'air', lv: .7 }),
    ], 'track'),
  scene('forge', 'Yours', 'Draw half an outline; it is spun into a body of light', .56, 'silver',
    { ripple: .6, comets: 7, memory: .58, dust: .12, stray: .6, spin: .12 }, [
      O('vessel', 'Body', { w: .5, h: 1.9, sh: 14, n: 2, br: .95, ca: .35, cb: .8, dl: .12, ga: .45, pt: 5, tw: .12, bd: 1.2, dr: 'bass', re: .9, lv: .35 }),
      O('vessel', 'Inner body', { w: .3, h: 1.7, sh: 14, n: 1, br: .9, ca: .7, cb: 1, dl: .3, tw: -.3, bd: 1, dr: 'low', re: .9, sp: -.12, lv: .4 }),
      O('nest', 'Heart', { y: .18, w: .15, h: .26, sr: .6, n: .7, br: 1.1, ca: .75, cb: 1, dl: 0, bd: 1.8, dr: 'bass', re: 1.6, sp: .6 }),
      O('halo', 'Waist ring', { y: -.3, w: .3, h: .6, pt: 2, sr: .2, be: .9, n: .1, br: 1, ca: .7, cb: .9, dl: .6, bd: 1.5, dr: 'high', sp: .3 }),
      O('tendril', 'Threads', { y: .4, w: .5, h: 1.2, be: 1, tw: .3, n: .1, br: .5, ca: .5, cb: .4, dl: .78, bd: .8, dr: 'air', lv: .7 }),
    ]),
];
{ const A = { chrysalis: .5, idol: .22, mask: .28, medusa: .5, ridge: .62, relic: .28, forge: .18, scarab: -.14, regalia: -.26 }; for (const s of IM.SCENES) s.anchor = A[s.id] || 0; IM.SCENES.find(s => s.id === 'forge').drawn = IM.DRAWN_DEFAULT.slice(); }
IM.clone = o => JSON.parse(JSON.stringify(o));
/* Bring any saved or pasted look up to a complete, in-range one. */
IM.sanitize = raw => {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.parts)) return null;
  const base = IM.clone(IM.SCENES.find(s => s.id === raw.id) || IM.SCENES[0]);
  const num = (v, a, b, d) => { v = +v; return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
  const hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c) ? c : d;
  const out = { ...base, name: String(raw.name || base.name).slice(0, 40), fit: num(raw.fit, .2, 1.6, base.fit), anchor: num(raw.anchor, -1.2, 1.2, base.anchor), mirror: raw.mirror !== false, bg: hex(raw.bg, '#000000'), grow: ['music', 'track', 'full', 'hand'].includes(raw.grow) ? raw.grow : 'music' };
  for (const k in IM.DIALS) out.d[k] = num(raw.d && raw.d[k], IM.DIALS[k][2], IM.DIALS[k][3], base.d[k]);
  if (Array.isArray(raw.pal)) { const p = raw.pal.filter(Array.isArray).map(s => [num(s[0], 0, 1, 0), hex(s[1], '#ffffff')]).slice(0, 8).sort((a, b) => a[0] - b[0]); if (p.length > 1) out.pal = p; }
  out.parts = raw.parts.slice(0, 24).map(q => {
    const r = { ...PART0 }; q = q || {}; r.t = IM.TYPES[q.t] ? q.t : 'vessel'; r.name = String(q.name || IM.TYPES[r.t].name).slice(0, 30); r.on = q.on !== false;
    r.dr = IM.BANDS.some(b => b[0] === q.dr) ? q.dr : 'bass'; r.sh = Math.round(num(q.sh, 0, 14, 0)); r.sd = Math.round(num(q.sd, 0, 99999, 1));
    const f = { ...IM.TYPES[r.t].f, ...IM.PART_COMMON }; for (const k in f) r[k] = num(q[k], f[k][1], f[k][2], r[k]);
    return r;
  });
  out.mods = {};
  if (raw.mods) for (const k of Object.keys(raw.mods).slice(0, 40)) { const m = raw.mods[k]; if (m && /^(d\.\w+|p\.\d+\.\w+)$/.test(k) && IM.MODS.some(x => x[0] === m.s)) out.mods[k] = { s: m.s, a: num(m.a, -1, 1, .3) }; }
  if (Array.isArray(raw.drawn) && raw.drawn.length === 48) out.drawn = raw.drawn.map(v => num(v, 0, 1, 0));
  const w = raw.words || {}; out.words = { on: !!w.on, text: String(w.text || '').slice(0, 60), size: num(w.size, .1, 1.5, .5), y: num(w.y, -1.3, 1.3, -1.12), x: num(w.x, -1, 1, 0), track: num(w.track, 0, .6, .12), glow: num(w.glow, 0, 4, 1), colour: num(w.colour, 0, 1, .7) };
  return out;
};
