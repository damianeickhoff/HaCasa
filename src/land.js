// The live landscape: <hcn-land>, a canvas with mountains, a lake, dunes or a city under a sky that is worked out, not picked.
// The sun and moon stand where they really are for the home's location (astro.js), the moon in its real phase; the sky's
// colours follow the sun's height (night, blue hour, glow on the sun's side, day) and the land is lit by that light. The
// weather lies over it: clouds that drift with the wind, rain with splashes and rings on the water, snow that settles on
// what can hold it, fog between the hills, lightning. land-art.js draws the land, land-life.js the animals.
// The screensaver uses it (saver-land.js) and any page can have it as its background ("hacasa:art-lake", abstract.js).
// Everything that moves follows from the clock, so two copies (a page and the one fading out over it, the editor's preview)
// always show the same moment. Everything it needs is in the attribute "cfg" (JSON), so a cloned element works too.
// What it costs: the land is baked once per size (in steps, kept for the next time), lit again when the light changes (about
// once a minute), and a frame only puts those pictures together, 30 times a second and not while the tab is hidden. A screen
// that can't keep up gets fewer drops and frames by itself.
import { quiet, onRest } from "./rest.js";
import { sunAt, moonAt } from "./astro.js";
import { H, MID, clamp, smooth, lerp, mix, rnd, canvas, noise, fogShape, tintFog, freezing } from "./land-kit.js";
import { ART, artCloud, artLayer } from "./land-art.js";
import { fest, festGround, festMoon, seasonTrees, standing } from "./fest-land.js";
import { visitor, drawVisitor, onWater, inFront, css, ell, limb } from "./land-life.js";
import { SUFFIX } from "./util.js";

const TAU = Math.PI * 2, sin = Math.sin, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mul = (a, f) => a.map((v, i) => v * (Array.isArray(f) ? f[i] : f)), wrap = (v, n) => ((v % n) + n) % n;

/* ---------- the light of the moment ---------- */
// the clear sky by the sun's height: [altitude, zenith, halfway, horizon]
const SKY = [   // literal: drawn scene, the sky's colours through the day
  [-18, "#070b1b", "#0c142a", "#16203c"], [-12, "#090f22", "#111b38", "#1f2c50"], [-7, "#101b3e", "#25305c", "#5a4a70"], [-3.5, "#1d2f62", "#4c4f86", "#c27a78"],   // literal: drawn scene
  [0, "#2b4a88", "#8a80aa", "#f79a66"], [4, "#37639f", "#8fa9c4", "#f6c48c"], [10, "#3c74b8", "#86b1d6", "#ecd9b8"], [20, "#3577bf", "#78b0de", "#c6deee"], [50, "#2869b8", "#63a4dc", "#b4d6ee"],   // literal: drawn scene
].map(([a, ...c]) => [a, ...c.map(rgb)]);   // literal: drawn scene
function clearSky(alt) {
  const i = SKY.findIndex(s => s[0] >= alt); if (i <= 0) return SKY[i < 0 ? SKY.length - 1 : 0].slice(1);
  const k = (alt - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]); return [1, 2, 3].map(j => mix(SKY[i - 1][j], SKY[i][j], k));
}
/** the same for the big moon of Halloween: [x, y, r] */
const CRATERS = [[-.36, -.3, .24], [.2, -.46, .15], [.34, .1, .27], [-.22, .34, .2], [-.6, .12, .1], [.06, .62, .12]];
/** the moon's dark seas, as parts of its radius: [x, y, rx, ry, turn] */
const MARIA = [[-.3, -.32, .26, .17, -20], [-.05, -.42, .12, .08, 10], [.2, -.34, .16, .11, 30], [.32, .02, .14, .26, -10], [.08, .18, .12, .09, 40], [-.12, .32, .16, .1, -25], [-.48, .06, .09, .13, 15], [-.3, -.06, .08, .06, 0]];
const COVER = { sunny: .05, "clear-night": .05, partlycloudy: .42, cloudy: .88, fog: .7, rainy: .92, pouring: 1, lightning: .9, "lightning-rainy": .97, snowy: .9, "snowy-rainy": .95, hail: .95, windy: .3, "windy-variant": .6, exceptional: .6 };
const SNOW = { snowy: 1, "snowy-rainy": .5, hail: .3 }, RAIN = { rainy: .55, pouring: 1, "lightning-rainy": .85, "snowy-rainy": .4, hail: .25 };
/** where the horizon is, per scene. A dev build can add scenes of its own (dev/private): ART (land-art.js), HZ and saver-land.js MORE */
export const HZ = { mountains: 560, lake: 596, dunes: 545, city: 640 };
/** a body on screen: looking south (north on the southern half of the earth), east on the left; 0° on the horizon, higher up
 *  squeezed toward the top, so a low winter sun clears the hills and a summer noon sun stays in the picture */
export function place(b, lat, hz, vw) { const facing = lat >= 0 ? 180 : 0, dx = ((b.az - facing + 540) % 360) - 180; return { x: MID + (lat >= 0 ? dx : -dx) * 6.5 * clamp(vw / 1600, .42, 1.15), y: b.alt > 0 ? hz - (hz - 80) * (1 - Math.exp(-b.alt / 18)) : hz - b.alt * 9 }; }

/** what else flies there: sky(g, t, picture) draws in front of the far mountains and behind the rest, where "cfg" asks for planes (planes-draw.js) */
export const extra = { sky: null };

/** everything the light and the weather do at a moment */
export function moment(o, vw, now) {
  const at = o.at ? new Date(o.at) : new Date(now), [lat, lng] = o.loc, sun = sunAt(at, lat, lng), moon = moonAt(at, lat, lng), alt = sun.alt, w = o.wx || {}, c = w.cond || "", hz = HZ[o.scene];
  const cover = clamp(w.cover != null ? w.cover * .88 + (/rain|pour|snow|hail|lightning/.test(c) ? .12 : 0) : COVER[c] ?? .3), rain = RAIN[c] || 0, snow = SNOW[c] || 0, hail = c === "hail" ? 1 : 0, fog = c === "fog" ? 1 : 0, bolt = /lightning/.test(c), heavy = Math.max(rain, snow, bolt ? .7 : 0);
  const wind = (w.wind ?? 12) + (/windy/.test(c) ? 25 : 0), dir = w.dir || 1, mo = (at.getMonth() + (lat < 0 ? 6 : 0)) % 12, season = [0, 0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 0][mo];
  const day = smooth(-7, 12, alt), dark = 1 - day, golden = clamp(1 - Math.abs(alt - 1.5) / 9) * (1 - cover * .85) * (fog ? .1 : 1 - .9 * smooth(.5, .86, cover)), sp = place(sun, lat, hz, vw), mp = place(moon, lat, hz, vw);
  let [zen, mid, hor] = clearSky(alt); const grey = mul(mix([.84, .97, 1.34], [.98, 1.02, 1.08], day), 13 + 17 * (1 - day) + (178 - 62 * heavy) * day * (1 - cover * .2)), gk = fog ? .95 : smooth(.35, 1, cover);
  zen = mix(zen, mul(grey, .86), gk * .9); mid = mix(mid, grey, gk * .88); hor = mix(hor, mul(grey, 1.12), Math.max(gk, smooth(.4, .76, cover)) * .93);
  const mist = mix([30, 36, 52], [206, 212, 221], day);   // literal: drawn scene, fog by night and by day
  if (snow) { const k = snow * .35 * day; zen = mix(zen, [196, 204, 216], k); mid = mix(mid, [208, 214, 224], k); hor = mix(hor, [220, 225, 233], k); }
  if (fog) { const v = mist; zen = mix(zen, v, .55); mid = mix(mid, v, .7); hor = mix(hor, v, .8); }
  if (bolt) { zen = mix(zen, mul([44, 42, 70], .3 + day), .45); mid = mix(mid, mul([72, 72, 104], .3 + day), .35); }
  const glowCol = mix([255, 132, 74], [255, 226, 178], smooth(1, 16, alt)), glow = smooth(-12, -1, alt) * (1 - smooth(12, 34, alt) * .72) * (1 - gk * .98) * (1 - .55 * smooth(.42, .74, cover)) * (1 - .7 * fog), sunCol = mix([255, 150, 82], [255, 250, 236], smooth(0, 18, alt));
  // the light on the land: the sun (or the moon), and what the sky gives
  const sunI = smooth(-3.6, 7, alt) * (1 - gk * .86), moonUp = smooth(-1, 4, moon.alt), moonI = moonUp * moon.lit * smooth(-4, -10, alt) * (1 - gk * .85), bySun = sunI > .001 || moonI < .02, b = bySun ? sun : moon, bp = bySun ? sp : mp;
  const el = Math.max(b.alt, bySun ? -1 : 4) * Math.PI / 180, sx = clamp((bp.x - MID) / 620, -1, 1); let d = [sx * Math.cos(el) * .95, Math.sin(el) * .9 + .13, .46 - .2 * Math.abs(sx)]; const l = Math.hypot(...d); d = d.map(v => v / l);
  const col = bySun ? mul(mix(mix([1.25, .5, .3], [.7, .66, .64], smooth(.4, .76, cover) * .92), [1.04, 1, .92], smooth(-2, 15, alt)), sunI * (.9 + .08 * smooth(0, 20, alt))) : mul([.27, .335, .46], moonI);   // through a closed sky the light of a low sun is grey
  let amb = mul(mix(mid, hor, .35), 1 / 255); const lum = (amb[0] + amb[1] + amb[2]) / 3; amb = amb.map(v => lerp(v, lum, .5)); const ak = lerp(.43 + .4 * gk, .85, dark * .4); amb = amb.map((v, i) => v * ak + [.085, .11, .165][i] * (1 + moonI * .7) * dark + [.02, .028, .042][i] * gk * dark + .05 * day + snow * .24 * day);
  const haze = mix(mix(hor, mid, snow ? .75 : .3), fog ? mist : hor, fog * .8), h = at.getHours();
  const win = smooth(.08, .55, dark + gk * .16 * day) * (h >= 17 && h < 23 ? .46 : h >= 23 || h < 1 ? .3 : h < 6 ? .08 : .3) + day * gk * .08;
  const misty = alt > -7 && alt < 10 && cover < .75 && !rain ? (1 - Math.abs(alt - 1) / 9) * .6 : 0;
  const L = { d, col, amb, haze, glowCol, glow: glow * .8, sunX: sp.x, hazeK: 1.05 + cover * .35 + rain * .9 + snow * .75 + fog * 6, mist: clamp(misty + fog * .85 + rain * .22 + snow * .1), snow: snow > .9 ? .7 : snow ? .4 * snow + .16 : 0, wet: rain, alp: bySun && alt < 2.5 && !fog ? clamp((2.5 - alt) / 6.5) * smooth(-9, -4, alt) * (1 - smooth(.3, .75, cover)) : 0, win, sunK: sunI, pale: .55 * smooth(.6, 1, dark) };
  return { at, sun, moon, alt, cover, rain, snow, hail, fog, frost: freezing(w), ice: w.temp == null ? 0 : smooth(-1, -4, w.temp), bolt, wind, dir, season, day, dark, golden, sp, mp, zen, mid, hor, glow, glowCol, sunCol, gk, heavy, L, moonUp, hz, cond: c, stars: smooth(-5, -13, alt) * (1 - gk) * (1 - cover * .5), bow: c === "rainy" && alt > 3 && alt < 40 ? smooth(3, 8, alt) * .34 * smooth(.3, .55, Math.abs(sp.x - MID) / vw * 2) * (1 - smooth(.64, .8, cover)) : 0, fair: cover < .6 && !heavy && !fog };
}
/** bright things keep their shapes: near white the steps get smaller */
const soft = c => c.map(v => v > 178 ? 255 - 77 * Math.exp((178 - v) / 77) : v);
/** a colour on something that isn't in a buffer (an animal, a boat), in the same light */
const shader = L => (c, up = .5, side = 0) => { const n = Math.max(0, side * L.d[0] + up * L.d[1] + .55 * L.d[2]) * 1.2, a = .66 + .34 * up; return c.map((v, i) => v * (L.amb[i] * a + L.col[i] * n)); };

/* ---------- baking, shared by every copy ---------- */
let TEX = null;
const BAKED = new Map(), KEEP = 6;
const texSteps = () => TEX ? [] : [() => { TEX = { clouds: [0, 1, 2, 3, 4].map(artCloud), veil: artLayer(), fog: fogShape() }; }];
function baked(scene, vw, s, season, wait) {
  const key = [scene, Math.round(vw), s.toFixed(4), scene === "dunes" || scene === "city" ? 0 : season].join("|"); let b = BAKED.get(key);
  if (b) { BAKED.delete(key); BAKED.set(key, b); } else {
    b = { key, out: {}, steps: [...texSteps(), ...ART[scene](vw, s, season)], done: false, subs: new Set() }; BAKED.set(key, b);
    for (const [k, x] of BAKED) if (BAKED.size > KEEP && x.done && x !== b) BAKED.delete(k);
  }
  const step = () => { const f = b.steps.shift(); if (f) f(b.out); if (b.steps.length) return false; b.done = true; return true; };
  if (wait) while (!b.done) step();
  else if (!b.done && !b.busy) { b.busy = true; const next = () => { if (step()) { for (const f of b.subs) f(); b.subs.clear(); } else setTimeout(next, 12); }; setTimeout(next, 0); }
  return b;
}

/* ---------- a picture: the baked land in one light, and the frames ---------- */
class Picture {
  constructor(o, vw, s, wait) { this.o = o; this.vw = vw; this.s = s; this.wait = wait; this.x0 = MID - vw / 2; this.xb = MID + vw / 2; this.q = 1; }
  /** works the light out again when it changed; false while the land is still being baked */
  light(now, ready) {
    const { o, vw, s } = this, m = moment(o, vw, now); for (const [k, q] of [["zen", .2], ["mid", .16], ["hor", .08]]) { const c = m[k], l = (c[0] + c[1] + c[2]) / 3; m[k] = mix(c, [l * 1.06 + 8 * m.day, l * 1.04 + 8 * m.day, l + 8 * m.day], q); }   // the illustration's sky: the same colours, a little quieter
    if (m.gk > .01 && !m.fog) { const up = mix([82, 92, 122], mul([204, 210, 222], 1 - .3 * m.heavy), smooth(-9, 7, m.alt)); m.hor = mix(m.hor, up, m.gk * .72); m.mid = mix(m.mid, mul(up, .85), m.gk * .45); m.L.haze = mix(m.L.haze, up, m.gk * .36); }   // under a closed sky the horizon is the lightest part, at night too   // literal: drawn scene
    if (m.dark > 0) { const n = v => v.map((x, i) => x + [9, 14, 30][i] * m.dark); for (const k of ["zen", "mid", "hor"]) m[k] = n(m[k]); m.L.haze = n(m.L.haze); }   // and a night you can still see the land in
    const key = [Math.round(m.alt * 6), Math.round(m.sp.x / 3), Math.round(m.mp.x / 6), m.cond, Math.round(m.cover * 25), m.at.getHours(), Math.round(m.wind), m.dir, JSON.stringify(o.fest), o.fest?.season ? m.frost.toFixed(1) + m.ice.toFixed(1) : ""].join("|"), b = baked(o.scene, vw, s, m.season, this.wait);
    if (!b.done) { if (ready) b.subs.add(ready); this.m ||= m; return false; }
    this.m = m; const f = shader(m.L), pale = c => { const l = c[0] * .3 + c[1] * .5 + c[2] * .2; return mix(c, [l * .9, l * .99, l * 1.14], .42 * m.dark); };   // in the dark the eye sees little colour
    const k = 1 + m.day * (.3 * m.snow + .1 * m.gk) + .42 * m.dark; m.shade = (c, up = .5, side = 0) => soft(mul(f(pale(c), .3 + up * .34, side * .7), k));   // an illustration has less light and dark within a thing
    if (this.key === key && this.b === b) return true; this.key = key; this.b = b;
    const C = this.c ||= {}, draw = (name, buf, L = m.L) => {
      let c = C[name]; if (!c || c.width !== buf.w || c.height !== buf.h) c = C[name] = canvas(buf.w, buf.h); const g = c.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, buf.w, buf.h); g.setTransform(s, 0, 0, s, buf.local ? buf.w / 2 : -this.x0 * s, buf.local ? buf.h : -buf.top); buf.paint(g, L === m.L ? m : { ...m, L, shade: shader(L) });
    };
    for (const k of ["far", "near"]) if (b.out[k]) draw(k, b.out[k]);
    if (o.page && b.out.front) { const { c, top } = b.out.front, k = C.front ||= canvas(c.width, c.height), g = k.getContext("2d"); if (k.width !== c.width || k.height !== c.height) { k.width = c.width; k.height = c.height; } g.globalCompositeOperation = "copy"; g.drawImage(c, 0, 0); g.globalCompositeOperation = "source-in"; g.drawImage(C.far, 0, b.out.far.top - top); }   // what stands in front of the animals behind a page
    (b.out.trees || []).forEach((t, i) => draw("tree" + i, t.buf));
    this.deco = o.fest ? seasonTrees(this) : null; this.busy = o.fest && o.scene !== "city" ? standing(this, this.deco) : null; if (this.deco) draw("deco", this.deco.buf);   // holidays and seasons: what stands still, once per light
    if (o.fest) { const c = C.fest ||= canvas(vw * s, H * s), g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(s, 0, 0, s, -this.x0 * s, 0); festGround(g, this, this.deco); } else C.fest = null;
    if (m.bolt) { const F = { ...m.L, d: [0, .8, .6], col: [.5, .56, .78], amb: m.L.amb.map((v, i) => v + [.12, .14, .2][i]), haze: mix(m.L.haze, [150, 158, 205], .6), hazeK: m.L.hazeK * .6, alp: 0 }; for (const k of ["far", "near"]) draw(k + "F", b.out[k], F); }   // the land in the light of a flash
    this.sky(m); this.tint(m); return true;
  }
  /** the still part of the sky: colours, the glow of the sun and the fainter stars */
  sky(m) {
    const W = Math.round(this.vw * this.s / 2), Hh = Math.round((m.hz + 60) * this.s / 2), c = this.c.sky && this.c.sky.width === W && this.c.sky.height === Hh ? this.c.sky : this.c.sky = canvas(W, Hh), g = c.getContext("2d"), k = this.s / 2;
    g.setTransform(k, 0, 0, k, -this.x0 * k, 0); const l = g.createLinearGradient(0, 0, 0, m.hz + 30); l.addColorStop(0, css(m.zen)); l.addColorStop(.36, css(mix(m.zen, m.mid, .62))); l.addColorStop(.68, css(mix(m.mid, m.hor, .28))); l.addColorStop(1, css(m.hor)); g.fillStyle = l; g.fillRect(this.x0, 0, this.vw, m.hz + 60);
    if (m.stars > .02) {
      g.fillStyle = "#fff";   // literal: stars
      for (let i = 0; i < 420; i++) { const x = this.x0 + rnd(i, 1) * this.vw, y = rnd(i, 2) ** 1.15 * (m.hz - 60), r = .35 + rnd(i, 3) ** 4 * .9; g.globalAlpha = m.stars * (.25 + rnd(i, 4) * .6) * smooth(m.hz, m.hz - 190, y); g.fillRect(x - r, y - r, r * 2, r * 2); }
      g.globalAlpha = 1;
    }
    if (m.glow > .01) { const y = Math.min(m.sp.y, m.hz + 6), low = 1 - smooth(6, 26, m.alt), glow = (rx, ry, a, col) => { g.save(); g.translate(m.sp.x, y); g.scale(1, ry / rx); const r = g.createRadialGradient(0, 0, 0, 0, 0, rx); r.addColorStop(0, css(col, a)); r.addColorStop(.22, css(col, a * .62)); r.addColorStop(.55, css(col, a * .2)); r.addColorStop(1, css(col, 0)); g.fillStyle = r; g.fillRect(-rx, -rx, rx * 2, rx * 2); g.restore(); }; glow(1250, 300, m.glow * .85 * low, m.glowCol); glow(460, 400, m.glow * .62, mix(m.glowCol, [255, 246, 222], .4)); }
  }
  /** the clouds and fog in the colours of the moment, the moon, the light of the sun */
  tint(m) {
    const { L } = m, C = this.c, put = (name, sh, top, base) => { const k = clamp(this.s * 1.6, 1.6, 2.6), c = C[name] ||= canvas(sh.W * k, sh.H * k), g = c.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, sh.W, sh.H); sh.paint(g, top, base); }, lit = smooth(-9, 7, m.alt), moonlit = m.moonUp * m.moon.lit, night = mix(m.mid, [146, 158, 198], .34 + .2 * moonlit);
    let top = mix(night, mix([250, 251, 254], mul([206, 211, 222], 1 - .28 * m.heavy), m.gk), lit), base = mix(mul(night, .7), mix([176, 190, 212], mul([122, 131, 150], 1 - .3 * m.heavy), m.gk), lit); top = mix(top, [255, 196, 150], m.golden * .62); base = mix(base, [196, 116, 128], m.golden * .62);
    TEX.clouds.forEach((s, i) => put("cloud" + i, s, top, base)); this.tone = [top, base]; put("veil", TEX.veil, mix(mix(night, [255, 255, 255], lit), [255, 170, 138], clamp(m.golden * 1.1)), top);
    const fg = mix(L.haze, mix([38, 45, 63], [226, 231, 238], m.day), .45); tintFog(TEX.fog, fg, (C.fog ||= canvas(TEX.fog.W, TEX.fog.H)).getContext("2d"));
    C.sun = this.bloom(m.sunCol, C.sun); this.moon(m);
  }
  /** an illustrated sun is a flat disc with two faint rings */
  bloom(col, c = canvas(256 * Math.max(1, Math.ceil(this.s * 1.2)), 256 * Math.max(1, Math.ceil(this.s * 1.2)))) {
    const g = c.getContext("2d"), w = mix(col, [255, 255, 255], .3), q = c.width / 256; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 256, 256); for (const [r, a] of [[112, .06], [74, .11], [40, 1]]) { g.fillStyle = css(w, a); ell(g, 128, 128, r, r); } return c;
  }
  /** w: how far it is the big orange moon of Halloween (festMoon), which it only is in the dark. Its place and phase stay the real ones */
  moon(m) {
    const R = 100, w = this.o.fest ? festMoon(m, this.o.fest) : 0, q = w ? 2 : 1, c = this.c.moon?.width === 300 * q ? this.c.moon : this.c.moon = canvas(300 * q, 300 * q), g = c.getContext("2d"), lit = m.moon.lit, k = 2 * lit - 1; this.moonW = w; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, 300, 300); g.translate(150, 150);
    const t = this.moonT?.width === 300 * q ? this.moonT : this.moonT = canvas(300 * q, 300 * q), h = t.getContext("2d"), paint = (a, b) => css(mix(a, b, w)); h.setTransform(q, 0, 0, q, 0, 0); h.globalCompositeOperation = "source-over"; h.filter = "none"; h.clearRect(0, 0, 300, 300); h.translate(150, 150);
    // its lit part (the bright edge faces the sun) with a soft edge, then the face inside it
    h.save(); h.rotate(Math.atan2(m.sp.y - m.mp.y, m.sp.x - m.mp.x)); h.filter = "blur(3px)"; h.fillStyle = "#fff"; h.beginPath(); h.arc(0, 0, R - 2, -Math.PI / 2, Math.PI / 2); h.ellipse(0, 0, Math.abs(k) * (R - 2), R - 2, 0, Math.PI / 2, -Math.PI / 2, k < 0); h.fill(); h.restore();   // literal: mask
    h.globalCompositeOperation = "source-in"; h.filter = "none"; const f = h.createRadialGradient(-20, -25, 10, 0, 0, R); f.addColorStop(0, paint([252, 252, 255], [255, 218, 150])); f.addColorStop(.75, paint([232, 236, 245], [250, 206, 138])); f.addColorStop(1, paint([190, 198, 214], [240, 184, 112])); h.fillStyle = f; h.fillRect(-150, -150, 300, 300);   // literal: drawn scene
    h.globalCompositeOperation = "source-atop"; if (w) { h.fillStyle = css(mix([146, 156, 180], [222, 172, 106], w), .8); for (const [x, y, r] of CRATERS) ell(h, x * R, y * R, r * R, r * R * .9); } else { h.filter = "blur(4px)"; h.fillStyle = "rgba(146,156,180,.62)"; for (const [x, y, a, b, r] of MARIA) ell(h, x * R, y * R, a * R, b * R, r * Math.PI / 180); h.filter = "none"; }   // literal: drawn scene
    if (m.dark > .4) { const y = clamp(m.mp.y / m.hz); g.fillStyle = css(mix(y < .5 ? mix(m.zen, m.mid, y * 2) : mix(m.mid, m.hor, y * 2 - 1), [214, 222, 240], .1), (1 - lit) * m.dark); ell(g, 0, 0, R - 2, R - 2); } g.drawImage(t, -150, -150, 300, 300);
  }

  /** one frame. t: seconds, life: with animals, still: nothing moves */
  frame(g, t, { still } = {}) {
    const { m, c: C, s, vw, x0, xb, o } = this, out = this.b.out, L = m.L, rain = m.rain, q = this.q, img = (c, top) => g.drawImage(c, x0, top, vw, c.height / s);
    g.setTransform(s, 0, 0, s, -x0 * s, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.imageSmoothingEnabled = true;
    const e = this.e = { t, scene: o.scene, page: !!o.page, planes: !!o.planes, out, xa: x0, xb, alt: m.alt, season: m.season, fair: m.fair, wet: Math.max(rain, m.bolt ? 1 : 0, m.hail, m.snow * .3), wind: m.wind, dir: m.dir, shade: m.shade, L, busy: this.busy }, flash = m.bolt && !still ? this.strike(t) : null, f = flash?.k || 0;
    const opt = { often: o.life === "often", show: o.show }, ground = o.life === "off" || still ? null : visitor("ground", e, opt), air = o.life === "off" || still ? null : visitor("sky", e, opt);

    // the sky
    g.drawImage(C.sky, x0, 0, vw, m.hz + 60);
    if (m.stars > .05) { g.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const x = x0 + rnd(i, 21) * vw, y = rnd(i, 22) * (m.hz - 150), r = .9 + rnd(i, 23) * .9, a = m.stars * (.55 + .45 * sin(t * (.7 + rnd(i, 24) * 1.6) + i)); g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (r > 1.6) { g.globalAlpha = a * .35; g.fillRect(x - r * 4, y - .3, r * 8, .6); g.fillRect(x - .3, y - r * 4, .6, r * 8); } } g.globalAlpha = 1; }   // literal: stars
    if (m.stars > .5 && !still) this.meteor(g, t);
    if (m.moonUp > .02) { const v = m.moonUp * (.4 + .6 * m.dark) * (1 - m.gk) * lerp(smooth(.05, .35, m.moon.lit), 1, m.dark); g.globalAlpha = v; { const z = lerp(48, 138, this.moonW || 0); g.drawImage(C.moon, m.mp.x - z, m.mp.y - z, z * 2, z * 2); } if (m.dark > .3) { const W = this.moonW || 0, z = lerp(190, 380, W), c = mix([206, 218, 245], [255, 150, 70], W), r = g.createRadialGradient(m.mp.x, m.mp.y, lerp(20, 60, W), m.mp.x, m.mp.y, z); r.addColorStop(0, css(c, lerp(.3, .42, W) * m.moon.lit * m.dark)); r.addColorStop(1, css(c, 0)); g.fillStyle = r; g.fillRect(m.mp.x - z, m.mp.y - z, z * 2, z * 2); } g.globalAlpha = 1; }   // literal: drawn scene
    const sunV = m.alt > -3 ? (1 - smooth(.5, .92, m.cover)) * (m.fog ? .25 : 1) : 0; if (sunV > .01) { const b = 300 + 14 * sin(t * .4); g.globalAlpha = sunV; g.drawImage(C.sun, m.sp.x - b / 2, m.sp.y - b / 2, b, b); g.globalAlpha = 1; }
    if (out.clouds) out.clouds(g, t, this, f); else this.clouds(g, t, f);   // a scene can bring clouds in its own style
    if (m.bow > .01) { g.save(); g.lineWidth = 7; const cy = m.hz + 250 + m.alt * 7, cx = clamp(2 * MID - m.sp.x, x0 + vw * .15, xb - vw * .15); ["255,90,90", "255,160,80", "255,225,110", "120,215,130", "90,170,245", "120,130,240", "175,140,240"].forEach((k, i) => { g.strokeStyle = `rgba(${k},${m.bow})`; g.beginPath(); g.arc(cx, cy, 620 - i * 6, Math.PI, TAU); g.stroke(); g.strokeStyle = `rgba(${k},${m.bow * .28})`; g.beginPath(); g.arc(cx, cy, 742 + i * 6, Math.PI, TAU); g.stroke(); }); g.restore(); }   // literal: drawn scene
    if (flash) this.bolt(g, flash);
    if (air && !inFront(air)) (out.air || drawVisitor)(g, e, air);

    // the land, with fog between its layers
    const add = o.fest ? k => fest(k, g, t, this) : () => {}; this.still = still; add("sky");
    const lay = k => { img(C[k], out[k].top / s); if (f > .02 && C[k + "F"]) { g.globalAlpha = f; img(C[k + "F"], out[k].top / s); g.globalAlpha = 1; } };
    const way = o.page && ground && !onWater(ground) ? out.way : null, trek = on => { if (way?.on !== on) return; drawVisitor(g, e, ground); if (on === "far" && C.front) img(C.front, out.front.top / s); };
    const deco = () => this.deco?.at.forEach(([x, y], i) => this.tree(g, t, { x, y, buf: this.deco.buf }, C.deco, i + 20));   // the season's trees
    if (C.far) lay("far"); trek("far"); this.lights(g, t); if (this.deco?.far) deco(); add("far"); if (o.fest && C.front) img(C.front, out.front.top / s); if (o.planes && !still) extra.sky?.(g, t, this); if (air && inFront(air) === "far") (out.air || drawVisitor)(g, e, air);
    if (m.L.mist > .12) this.fog(g, t, m.hz - 78, 130, clamp(m.L.mist * (m.fog ? 1 : .62)), .5);
    if (out.water) { this.water(g, t, f); if (ground && onWater(ground)) drawVisitor(g, e, ground); this.boats(g, t); add("water"); }
    if (m.fog) this.fog(g, t, m.hz - 10, 210, .72, 1.1);
    if (C.near) lay("near"); const walker = ground && !way && !onWater(ground); if (walker && this.busy) drawVisitor(g, e, ground);   // behind the decorations
    if (C.fest) img(C.fest, 0); trek("near");
    if (o.scene === "dunes") { this.camp(g, t); if (m.wind > 18 && !rain) this.sand(g, t); }
    if (!this.deco?.far) deco(); add("near");
    if (o.scene === "city") this.street(g, t);
    if (air && inFront(air) === "near") (out.air || drawVisitor)(g, e, air);
    if (walker && !this.busy) drawVisitor(g, e, ground);
    (out.trees || []).forEach((tr, i) => this.tree(g, t, tr, C["tree" + i], i)); out.live?.(g, t, this, still); add("front");   // live: what such a scene moves itself
    if (o.scene === "mountains" || o.scene === "lake") { if (m.alt < -3 && m.alt > -30 && m.season > 0 && m.season < 3 && !rain && m.wind < 25 && !still) this.fireflies(g, t); }

    // the weather in front of it all
    if (f > .01) { g.globalCompositeOperation = "screen"; g.globalAlpha = f * .1; g.fillStyle = "rgb(176,188,255)"; g.fillRect(x0, 0, vw, H); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }   // literal: drawn scene
    if (m.fog) this.fog(g, t, 640, 330, .5, 1.9);
    if (rain || m.snow || m.hail) { const v = g.createLinearGradient(0, 0, 0, H); v.addColorStop(0, css(L.haze, 0)); v.addColorStop(.6, css(L.haze, .1 + .12 * Math.max(rain, m.snow))); v.addColorStop(1, css(L.haze, .05)); g.fillStyle = v; g.fillRect(x0, 0, vw, H); }
    if (rain) (out.rain ? out.rain(g, t, this, rain * q) : this.rain(g, t, rain * q)); if (m.snow) (out.snow ? out.snow(g, t, this, m.snow * q) : this.snow(g, t, m.snow * q)); if (m.hail) this.hail(g, t, q);   // a scene can bring its own rain and snow
    if (m.wind > 34 && !m.snow && o.scene !== "city" && o.scene !== "dunes" && !still) this.leaves(g, t);
  }

  clouds(g, t, flash) {
    const { m, c: C, x0, vw } = this, v = (2.2 + m.wind * .22) * m.dir, veil = (1 - smooth(.5, .8, m.cover)) * (.2 + m.cover * .9);
    const tile = (c, x, y, w, h, a) => { g.globalAlpha = a; for (let k = x0 + wrap(x - x0, w) - w; k < x0 + vw; k += w) g.drawImage(c, k, y, w + .5, h); };
    if (veil > .05 && !m.fog) { tile(C.veil, t * v * .25, 40, 1500, 250, veil * .55); tile(C.veil, 700 + t * v * .18, 190, 1000, 130, veil * .4); }
    const dk = smooth(.5, .9, m.cover); if (dk > .02 && !m.fog) this.lids(g, t * v, dk);   // the closed layers lie behind the loose clouds
    const n = Math.round(clamp(m.cover * 1.5, 0, 1) * 9 * clamp(vw / 1600, .6, 1.4)), span = vw + 760;
    if (m.cover > .1 && !m.fog) for (const i of [...Array(n).keys()].sort((a, b) => rnd(a, 31) - rnd(b, 31))) {   // far ones first: small and low over the horizon, big and high overhead
      const d = rnd(i, 31), y = lerp(m.hz - 190, 58, d ** .8) + (rnd(i, 32) - .5) * 46, w = lerp(130, 560, d ** 1.25) * (.8 + rnd(i, 33) * .45), x = x0 - 380 + wrap(rnd(i, 34) * span + t * v * lerp(.35, 1.5, d), span), grow = 1 + .03 * sin(t * .03 + i);
      g.globalAlpha = 1; const c = C["cloud" + i % 5], h = w * .43 * grow; if (i % 3 === 0) { g.save(); g.translate(x, 0); g.scale(-1, 1); g.drawImage(c, -w / 2, y - h / 2, w, h); g.restore(); } else g.drawImage(c, x - w / 2, y - h / 2, w, h);
    }
    if (flash > .01) { const r = g.createRadialGradient(this.hit.x, 120, 0, this.hit.x, 120, 520); r.addColorStop(0, `rgba(214,220,255,${flash * .85})`); r.addColorStop(1, "rgba(190,200,255,0)"); g.globalCompositeOperation = "screen"; g.globalAlpha = 1; g.fillStyle = r; g.fillRect(x0, 0, vw, m.hz); g.globalCompositeOperation = "source-over"; }   // literal: drawn scene
    g.globalAlpha = 1;
  }
  /** an illustrated grey sky: lids of round cloud behind each other, the darkest one overhead */
  lids(g, go, a) {
    const { m, x0, vw } = this, [top, base] = this.tone; g.globalAlpha = a;
    for (const [y, r, sp, k, z] of [[m.hz - 250, 44, .5, .3, 1], [m.hz - 350, 62, .9, .62, 2], [m.hz - 452, 84, 1.5, .95, 3]]) {
      const w = r * 1.5, span = Math.ceil((vw + r * 6) / w) * w, c = mul(mix(top, base, k), 1 + m.dark * [.12, -.08, -.26][z - 1]), l = g.createLinearGradient(0, y - 200, 0, y + r); l.addColorStop(0, css(mix(c, m.zen, .4))); l.addColorStop(1, css(c)); g.fillStyle = l; g.beginPath(); g.rect(x0, -5, vw, y + 5);
      for (let i = 0; i < span / w; i++) { const x = x0 - r * 3 + wrap(i * w + go * sp, span), q = r * (.62 + rnd(i, z) * .6), yy = y - r * .3 + (noise(i * .6, z * 3) - .5) * r * .9; g.moveTo(x + q * 1.25, yy); g.ellipse(x, yy, q * 1.25, q * .8, 0, 0, TAU); } g.fill();
    }
    g.globalAlpha = 1;
  }
  fog(g, t, y, h, a, v) { const { c: C, x0, vw, m } = this, w = 1100 + h * 2, sp = (3 + m.wind * .2) * v * m.dir; for (const [dy, k, dx] of [[0, 1, 0], [h * .22, .8, 517]]) { g.globalAlpha = a * k; for (let x = x0 + wrap(dx + t * sp * k, w) - w; x < x0 + vw; x += w) g.drawImage(C.fog, x, y + dy + sin(t * .07 + dx) * 5, w + .5, h); } g.globalAlpha = 1; }

  /** the water mirrors what stands above it, in strips that slide with the waves */
  water(g, t, flash) {
    const { m, c: C, s, vw, x0, o } = this, wl = this.b.out.water, depth = (o.scene === "city" ? 800 : H) - wl, up = Math.min(wl, depth * 1.35), ps = s / 2, W = Math.round(vw * ps), Rh = Math.round(up * ps), r = C.refl && C.refl.width === W && C.refl.height === Rh ? C.refl : C.refl = canvas(W, Rh), rg = r.getContext("2d");
    // under a closed sky the clouds are as light as the snow, and with the little contrast of the water the tops of the mountains would
    // disappear into them: the land comes back a little darker there
    const all = () => rg.drawImage(g.canvas, 0, (wl - up) * s, vw * s, up * s, 0, 0, W, Rh), land = C.far, shut = smooth(.4, .75, m.cover); rg.globalCompositeOperation = "copy";
    if (shut < .01) all(); else { rg.drawImage(land, 0, this.b.out.far.top * ps / s - (wl - up) * ps, W, land.height * ps / s); rg.globalCompositeOperation = "source-in"; all(); rg.globalCompositeOperation = "source-atop"; rg.fillStyle = css(mul(m.zen, .35), .3 * shut); rg.fillRect(0, 0, W, Rh); rg.globalCompositeOperation = "destination-over"; all(); }
    rg.globalCompositeOperation = "source-over";
    const rough = (.5 + m.wind / 26 + m.rain * 1.4) * .45; g.fillStyle = css(mix(mul(m.mid, .6), m.L.haze, m.gk)); g.fillRect(x0, wl, vw, depth);
    for (let y = 0; y < depth;) { const p = y / depth, dy = 1.4 + p * 4.2, a = rough * (.5 + p * 8), off = sin(y * 1.9 / (.35 + p * 2.2) - t * 1.7) * a + sin(y * .7 / (.3 + p) + t * 1.1) * a * .6, src = up - (y + dy) * up / depth + sin(y * .9 - t * 2.1) * rough * p * 3; g.drawImage(r, 0, clamp(src, 0, up - 1) * ps, W, Math.max(1, dy * up / depth * ps), x0 - 14 + off, wl + y, vw + 28, dy + .6); y += dy; }
    const d = g.createLinearGradient(0, wl, 0, wl + depth), deep = mix(mul(m.zen, .5), [20, 44, 58], .35 * m.day); d.addColorStop(0, css(mix(m.hor, deep, .4), .12 + m.rain * .25)); d.addColorStop(.25, css(deep, .26)); d.addColorStop(1, css(deep, .92)); g.fillStyle = d; g.fillRect(x0, wl, vw, depth);
    // short bright ripples, and a glittering road of light under a low sun or the moon
    const day = mix(m.hor, [255, 255, 255], .45); g.fillStyle = css(day); for (let i = 0; i < 90; i++) { const p = rnd(i, 51) ** .8, y = wl + 4 + p * (depth - 8), w = (8 + p * 62) * (.5 + rnd(i, 52)), x = x0 - 80 + wrap(rnd(i, 53) * (vw + 160) + t * (1 + p * 5) * m.dir, vw + 160), a = sin(t * (.5 + rnd(i, 54) * .8) + i * 7); if (a < 0) continue; g.globalAlpha = a * (.1 + .16 * m.day) * (1 - m.gk * .4); ell(g, x, y, w / 2, .5 + p * .9); }
    const road = (p, col, k) => { if (k < .03) return; g.fillStyle = css(col); for (let i = 0; i < 130; i++) { const u = rnd(i, 61), y = wl + 2 + u ** 1.25 * (depth - 6), sp = 12 + u * 74, x = p.x + (rnd(i, 62) + rnd(i, 63) - 1) * sp * 1.6, a = sin(t * (1.6 + rnd(i, 64) * 2.4) + i * 3.7); if (a < .1) continue; g.globalAlpha = a * k * (1 - u * .45); ell(g, x, y, 2 + u * 13 * rnd(i, 65) + 1, .6 + u * 1.1); } };
    g.globalCompositeOperation = "screen"; if (m.alt > -1) road(m.sp, m.sunCol, (1 - m.gk) * (1 - smooth(24, 50, m.alt) * .55) * .95); if (m.dark > .4 && m.moonUp) road(m.mp, [214, 224, 246], m.moonUp * m.moon.lit * (1 - m.gk) * .85 * m.dark); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (m.rain) { g.strokeStyle = css(mix(m.hor, [255, 255, 255], .55)); for (let i = 0; i < 80 * m.rain * this.q; i++) { const T = .9, n = Math.floor(t / T + rnd(i, 71)), u = wrap(t / T + rnd(i, 71), 1), p = rnd(i, n) ** .75, y = wl + 6 + p * (depth - 14), r = (2 + p * 13) * u; g.globalAlpha = (1 - u) * .42; g.lineWidth = .5 + p * .7; g.beginPath(); g.ellipse(x0 + rnd(n, i) * vw, y, r, r * .28, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1; }
    else if (o.scene === "lake") { const n = Math.floor(t / 13), u = t / 13 - n, x = MID + (rnd(n, 81) - .5) * vw * .7, y = wl + 50 + rnd(n, 82) * 110, k = .5 + (y - wl) / 190; if (u < .3) { g.strokeStyle = css(day); for (const dl of [0, .05, .1]) { const v = clamp((u - dl) / .2); if (v > 0 && v < 1) { g.globalAlpha = (1 - v) * .45; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 46 * v * k, 12 * v * k, 0, 0, TAU); g.stroke(); } } g.globalAlpha = 1; if (u < .055 && rnd(n, 83) < .4) { const v = u / .055; g.save(); g.translate(x + (v - .5) * 26 * k, y - sin(v * Math.PI) * 19 * k); g.rotate((v - .5) * 2.2); g.fillStyle = css(m.shade([176, 190, 198], .7)); ell(g, 0, 0, 7 * k, 2 * k); g.beginPath(); g.moveTo(-6 * k, 0); g.lineTo(-10 * k, -3 * k); g.lineTo(-10 * k, 3 * k); g.fill(); g.restore(); } } }
  }
  boats(g, t) {
    const { m, x0, vw, o } = this, sh = m.shade, span = vw + 300; if (m.rain > .9 || m.bolt || m.wind > 55) return;
    if (o.scene === "city") {   // a ferry, lit up at night
      const n = Math.floor(t / 190), u = t / 190 - n, r = n % 2 ? 1 : -1, x = r > 0 ? x0 - 150 + u * span : x0 + vw + 150 - u * span, y = 716 + sin(t * .8) * .7; g.save(); g.translate(x, y); g.scale(r, 1);
      g.globalAlpha = .3; g.fillStyle = css(mix(m.hor, [255, 255, 255], .4)); ell(g, -58, 3, 62, 2.2); g.globalAlpha = 1; g.fillStyle = css(sh([38, 62, 92], .2)); g.beginPath(); g.moveTo(-56, -9); g.lineTo(62, -9); g.lineTo(52, 3); g.lineTo(-52, 3); g.fill(); g.fillStyle = css(sh([236, 236, 232], .4)); g.fillRect(-48, -20, 84, 11); g.fillRect(-34, -29, 52, 9); g.fillStyle = css(sh([190, 60, 50], .4)); g.fillRect(-14, -38, 9, 9);
      const w = css(m.dark > .25 ? mix(sh([90, 110, 130]), [255, 214, 140], m.dark) : sh([70, 92, 112], .4)); g.fillStyle = w; for (let i = 0; i < 9; i++) g.fillRect(-44 + i * 8.6, -17, 5.4, 4.6); for (let i = 0; i < 5; i++) g.fillRect(-30 + i * 9.4, -26.5, 6, 4); if (m.dark > .3) { g.globalAlpha = m.dark * .35; for (let i = 0; i < 9; i++) g.fillRect(-44 + i * 8.6 + sin(t * 3 + i) * 1.5, 5, 4, 15); g.globalAlpha = 1; } g.restore(); return;
    }
    if (m.day < .35 || m.rain > .3 || m.snow > .6 || m.fog) return;   // a sailing boat, on fine days
    const T = clamp(5200 / (m.wind + 10), 120, 320), n = Math.floor(t / T), u = t / T - n, r = m.dir, x = r > 0 ? x0 - 150 + u * span : x0 + vw + 150 - u * span, y = 655 + rnd(n, 91) * 14, heel = clamp(m.wind / 260, .02, .13) * r + sin(t * .9) * .018;
    const boat = () => { g.fillStyle = css(sh([120, 74, 48], .3)); g.beginPath(); g.moveTo(-29, -5); g.quadraticCurveTo(4, -1.5, 33, -7); g.quadraticCurveTo(22, 3, 4, 3); g.lineTo(-25, 3); g.fill(); g.fillStyle = css(sh([232, 226, 212], .5)); g.fillRect(-28, -6, 56, 1.6); g.strokeStyle = css(sh([90, 70, 54], .4)); g.lineWidth = 1.3; g.beginPath(); g.moveTo(2, -4); g.lineTo(2, -67); g.stroke(); g.fillStyle = css(sh([250, 247, 238], .45, -.5)); g.beginPath(); g.moveTo(0, -65); g.quadraticCurveTo(-13, -34, -27, -10); g.lineTo(0, -9); g.fill(); g.fillStyle = css(sh([238, 232, 220], .4, .5)); g.beginPath(); g.moveTo(4, -60); g.quadraticCurveTo(19, -34, 29, -9); g.lineTo(4, -11); g.fill(); g.fillStyle = css(sh([204, 64, 52], .5)); g.beginPath(); g.moveTo(2, -67); g.lineTo(-7, -65); g.lineTo(2, -63); g.fill(); };
    g.save(); g.translate(x, y + sin(t * 1.2) * .8); g.scale(r * .86, .86); g.save(); g.globalAlpha = .3; g.scale(1, -.75); g.rotate(-heel * r + sin(t * 2) * .02); boat(); g.restore(); g.globalAlpha = .4; g.fillStyle = css(mix(m.hor, [255, 255, 255], .5)); ell(g, -44, 3, 30, 1.1); g.globalAlpha = 1; g.rotate(heel * r); boat(); g.restore();
  }
  /** a tree bends from its foot: drawn in slices, each a little further along with the wind */
  tree(g, t, tr, c, i) {
    const { W, t: h } = tr.buf, { m, s } = this, n = 9, w = m.wind, a = h * (.004 + w * .00055), b = a * (.55 * sin(t * (1 + w * .012) + i * 1.7) + .28 * sin(t * 2.7 + i) + .18 * sin(t * .37 + i * 3)) + a * .7 * m.dir * clamp(w / 40), sh = c.height / n;
    const k = clamp(m.L.sunK); g.globalAlpha = .2 + .2 * k; g.fillStyle = "rgb(8,14,14)"; ell(g, tr.x - m.L.d[0] * 24 * k, tr.y - 2, W * .34, W * .06); g.globalAlpha = 1;   // literal: drawn scene
    for (let j = 0; j < n; j++) { const u = 1 - (j + .5) / n; g.drawImage(c, 0, j * sh, c.width, sh, tr.x - W / 2 + b * u * u * 2, tr.y - h + j * h / n, W, h / n + 1 / s); }
  }
  /** what shines in the land: the cabin on the far shore and its chimney, red lights on the towers */
  lights(g, t) {
    const { m, o } = this, out = this.b.out;
    if (out.cabin) { const { x, y } = out.cabin; if (m.dark > .25) { const a = m.dark * (.85 + .1 * sin(t * 5) * sin(t * 1.7)), r = g.createRadialGradient(x + 9, y + 8, 0, x + 9, y + 8, 34); r.addColorStop(0, `rgba(255,190,100,${.5 * a})`); r.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = r; g.fillRect(x - 26, y - 26, 70, 60); g.fillStyle = `rgba(255,214,140,${a})`; g.fillRect(x + 5, y + 5, 4, 4.6); g.fillRect(x + 12, y + 5, 4, 4.6); }   // literal: drawn scene
      if (m.season !== 2 || m.dark > .4) { g.fillStyle = css(mix(m.L.haze, mul([235, 238, 244], .25 + .75 * m.day), .5)); for (let i = 0; i < 12; i++) { const u = wrap(t * .07 + i / 12, 1); g.globalAlpha = (1 - u) * smooth(0, .1, u) * .3; ell(g, x + 22 + m.dir * u * u * (12 + m.wind) + sin(u * 8 + i) * 2.5, y - 16 - u * 52, 1.6 + u * 8, 1.4 + u * 5); } g.globalAlpha = 1; } }
    if (o.scene === "city" && out.tips) for (const p of out.tips) { const on = smooth(.2, .9, sin(t * 2.1 + p.i * 1.3)) * (.35 + .65 * m.dark); g.globalAlpha = on; g.fillStyle = "rgb(255,70,60)"; ell(g, p.x, p.y, 1.9, 1.9); g.globalAlpha = on * .25; ell(g, p.x, p.y, 6, 6); g.globalAlpha = 1; }   // literal: drawn scene
  }
  /** the palms, and after dark a tent with a fire next to them */
  camp(g, t) {
    const { m } = this, out = this.b.out, { x, y } = out.oasis, sh = m.shade, fl = .8 + .12 * sin(t * 9) + .08 * sin(t * 23), night = smooth(.35, .75, m.dark) * (m.rain > .5 ? 0 : 1), fx = x - 104;
    if (night > .02) { const gy = out.ground(fx, 880).y, r = g.createRadialGradient(fx, gy - 8, 0, fx, gy - 8, 190); r.addColorStop(0, `rgba(255,150,60,${.5 * night * fl})`); r.addColorStop(.3, `rgba(255,130,50,${.17 * night * fl})`); r.addColorStop(1, "rgba(255,120,40,0)"); g.fillStyle = r; g.save(); g.translate(0, gy * .62); g.scale(1, .38); g.translate(0, 0); g.fillRect(fx - 190, gy - 200, 380, 390); g.restore(); }   // literal: drawn scene
    for (const p of out.palms) this.palm(g, t, p, night * fl);
    if (night > .02) {
      const tx = fx - 92, ty = out.ground(tx, 880).y + 2, gy = out.ground(fx, 880).y + 2, warm = v => css(mix(sh(v, .3), [255, 170, 90], .34 * fl * night)); g.globalAlpha = night;
      g.fillStyle = warm([170, 140, 104]); g.beginPath(); g.moveTo(tx - 44, ty); g.quadraticCurveTo(tx - 14, ty - 24, tx - 6, ty - 46); g.quadraticCurveTo(tx + 10, ty - 24, tx + 44, ty); g.fill(); g.fillStyle = `rgba(255,176,90,${.75 * fl})`; g.beginPath(); g.moveTo(tx + 6, ty); g.quadraticCurveTo(tx + 4, ty - 20, tx - 4, ty - 40); g.quadraticCurveTo(tx + 14, ty - 18, tx + 24, ty); g.fill(); g.fillStyle = css(sh([84, 60, 42])); for (const q of [-.35, .35]) { g.save(); g.translate(fx, gy); g.rotate(q); g.fillRect(-8, -2, 16, 2.6); g.restore(); }   // literal: drawn scene
      g.globalCompositeOperation = "screen"; for (let i = 0; i < 5; i++) { const h = (17 + 8 * sin(t * (7 + i) + i * 2)) * (1 - Math.abs(i - 2) * .18), bx = fx + (i - 2) * 2.8, lx = sin(t * 5 + i * 2) * 3; g.fillStyle = ["rgba(255,120,40,.75)", "rgba(255,170,70,.75)", "rgba(255,225,140,.8)"][i % 3]; g.beginPath(); g.moveTo(bx - 4, gy - 2); g.quadraticCurveTo(bx - 5, gy - h * .5, bx + lx, gy - h); g.quadraticCurveTo(bx + 5, gy - h * .5, bx + 4, gy - 2); g.fill(); }   // literal: drawn scene
      for (let i = 0; i < 9; i++) { const u = wrap(t * .45 + i / 9, 1); g.globalAlpha = night * (1 - u); g.fillStyle = "rgb(255,180,90)"; g.fillRect(fx + sin(t * 2 + i * 4) * 8 * u + m.dir * u * 16, gy - 16 - u * 74, 1.5, 1.5); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";   // literal: drawn scene
    }
  }
  palm(g, t, p, fire) {
    const { m } = this, sh = m.shade, w = m.wind, lit = v => mix(v, [255, 150, 70], fire * .16), b = (sin(t * .9 + p.i * 2) * .5 + .5 * m.dir) * (1 + w * .12), h = 138 * p.k, lean = (p.i % 2 ? 1 : -1) * (12 + p.i * 5) * p.k, tx = p.x + lean + b, ty = p.y - h;
    g.globalAlpha = .28; g.fillStyle = "rgb(60,34,20)"; ell(g, p.x - m.L.d[0] * 34 * clamp(m.L.sunK), p.y, 34 * p.k, 4 * p.k); g.globalAlpha = 1;   // literal: drawn scene
    const P = u => [p.x + (lean + b * u) * u * u, p.y - h * u]; for (let i = 0; i < 16; i++) { const [x1, y1] = P(i / 16), [x2, y2] = P((i + 1) / 16), r = lerp(5, 2.9, i / 16) * p.k; g.fillStyle = css(lit(sh(mul([138, 106, 76], i % 2 ? 1 : .84), .25, -.2))); limb(g, x1, y1, r, x2, y2, r * 1.06); }
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * .62, len = (60 + rnd(i, p.i) * 12) * p.k, sw = sin(t * (1.2 + w * .012) + i + p.i) * (1.2 + w * .08) + m.dir * w * .1, ex = tx + Math.cos(a) * len + sw, ey = ty + sin(a) * len * .45 + 24 * p.k, cx = tx + Math.cos(a) * len * .6, cy = ty + sin(a) * len * .8 - 14 * p.k; g.fillStyle = css(lit(sh(mix(mul([112, 146, 92], i % 2 ? 1 : .84), [238, 242, 250], m.L.snow * .6), .5 - sin(a) * .2, Math.cos(a) * .5))); g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy - 7 * p.k, ex, ey); g.quadraticCurveTo(cx, cy + 9 * p.k, tx, ty); g.fill(); }   // plain leaves
  }
  /** sand that blows off the crests */
  sand(g, t) { const { m, x0, vw } = this, k = clamp((m.wind - 16) / 30), col = m.shade([238, 196, 140], .6); for (let i = 0; i < 34; i++) { const l = 70 + rnd(i, 1) * 190, T = (vw + 600) / (130 + m.wind * 6) * (1 + rnd(i, 2)), u = wrap(t / T + rnd(i, 3), 1), x = m.dir > 0 ? x0 - 300 + u * (vw + 600) : x0 + vw + 300 - u * (vw + 600), y = 600 + rnd(i, 4) ** 1.3 * 250 + sin(u * 14 + i) * 7, g2 = g.createLinearGradient(x - l, 0, x + l, 0), a = k * (.1 + rnd(i, 5) * .22); g2.addColorStop(0, css(col, 0)); g2.addColorStop(.5, css(col, a)); g2.addColorStop(1, css(col, 0)); g.fillStyle = g2; ell(g, x, y, l, 1.5 + rnd(i, 6) * 4.5); } }
  /** the quay: lamps, cars both ways */
  street(g, t) {
    const { m, x0, vw } = this, out = this.b.out, sh = m.shade, on = smooth(.3, .62, m.dark + m.gk * .12), h = m.at.getHours(), rush = h >= 7 && h <= 9 || h >= 16 && h <= 19 ? 1 : h < 6 ? .3 : .65, n = Math.round((3 + 10 * rush) * clamp(vw / 1600, .5, 1.4));
    const COL = [[184, 67, 58], [47, 61, 82], [230, 232, 236], [125, 133, 143], [47, 111, 166], [217, 177, 59], [38, 40, 46], [246, 246, 244]], sheen = on * (.2 + m.rain * .5);
    for (const x of out.lamps) { g.fillStyle = css(sh([60, 66, 76], .2, .2)); limb(g, x, 815, 2, x, 722, 1.3); g.strokeStyle = g.fillStyle; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 723); g.quadraticCurveTo(x + 2, 712, x + 17, 713); g.stroke(); g.fillRect(x + 13, 711.5, 14, 3); }
    for (let i = 0; i < n; i++) {
      const r = i % 2 ? -1 : 1, v = 88 + rnd(i, 1) * 34, span = vw + 400, x = r > 0 ? x0 - 200 + wrap(rnd(i, 2) * span + t * v, span) : x0 + vw + 200 - wrap(rnd(i, 2) * span + t * v, span), y = r > 0 ? 845 : 872, bus = rnd(i, 4) < .08, L = bus ? 108 : 62, c = COL[Math.floor(rnd(i, 3) * 8)], k = r > 0 ? .9 : 1.04; g.save(); g.translate(x, y + sin(t * 9 + i) * .25); g.scale(k * r, k);
      g.fillStyle = "rgba(0,0,0,.35)"; ell(g, 0, 0, L * .52, 3); const b = g.createLinearGradient(0, -24, 0, -2); b.addColorStop(0, css(sh(c, .9))); b.addColorStop(.5, css(sh(c, .3))); b.addColorStop(1, css(sh(mul(c, .55), 0))); g.fillStyle = b; g.beginPath();   // literal: drawn scene
      if (bus) g.roundRect(-54, -35, 108, 31, 5); else { g.moveTo(-31, -4); g.quadraticCurveTo(-32, -14, -26, -15.5); g.lineTo(-18, -16.5); g.quadraticCurveTo(-11, -25.5, -2, -25.5); g.quadraticCurveTo(9, -25.5, 15, -16.5); g.quadraticCurveTo(29, -15, 31, -10); g.lineTo(31, -4); } g.fill();
      g.fillStyle = css(mix(sh([52, 68, 84], .8), [255, 220, 160], bus ? on * .75 : 0)); if (bus) for (let j = 0; j < 6; j++) g.fillRect(-49 + j * 16.4, -31, 14, 11); else { g.beginPath(); g.moveTo(-15, -16.5); g.quadraticCurveTo(-10, -23.5, -3, -23.6); g.lineTo(-3, -16.5); g.fill(); g.beginPath(); g.moveTo(-.8, -16.5); g.lineTo(-.8, -23.6); g.quadraticCurveTo(7, -23.4, 11.6, -16.5); g.fill(); }
      for (const wx of bus ? [-35, 34] : [-19, 19]) { g.fillStyle = css(sh([26, 27, 30], .2)); ell(g, wx, -3.6, 5.6, 5.6); g.fillStyle = css(sh([150, 154, 162], .5)); ell(g, wx, -3.6, 2.8, 2.8); }
      const f = L / 2 - 1, la = .35 + .65 * Math.max(on, m.rain * .6); g.globalAlpha = la; g.fillStyle = "rgb(255,244,208)"; ell(g, f - 1, -10, 1.9, 2.1); g.fillStyle = "rgb(255,62,50)"; ell(g, -f + .8, -11, 1.5, 2.3);   // literal: drawn scene
      if (on > .05) { g.globalCompositeOperation = "screen"; g.globalAlpha = on; let z = g.createLinearGradient(f, 0, f + 130, 0); z.addColorStop(0, "rgba(255,240,200,.42)"); z.addColorStop(1, "rgba(255,240,200,0)"); g.fillStyle = z; g.beginPath(); g.moveTo(f, -10); g.lineTo(f + 130, -15); g.lineTo(f + 130, 4); g.lineTo(f, -7); g.fill(); g.globalAlpha = sheen; g.fillStyle = "rgba(255,60,48,.6)"; ell(g, -f - 5, 1, 14, 2); g.globalCompositeOperation = "source-over"; } g.globalAlpha = 1; g.restore();   // literal: drawn scene
    }
    if (on > .02) { g.globalCompositeOperation = "screen"; for (const x of out.lamps) { const a = on * (.94 + .05 * sin(t * 13 + x)), px = x + 20; let r = g.createRadialGradient(px, 716, 0, px, 716, 60); r.addColorStop(0, `rgba(255,226,170,${.85 * a})`); r.addColorStop(.12, `rgba(255,206,130,${.36 * a})`); r.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = r; g.fillRect(px - 60, 656, 120, 120); g.save(); g.translate(px, 834); g.scale(1, .26); r = g.createRadialGradient(0, 0, 0, 0, 0, 110); r.addColorStop(0, `rgba(255,206,130,${.42 * a})`); r.addColorStop(1, "rgba(255,190,110,0)"); g.fillStyle = r; g.fillRect(-110, -110, 220, 220); g.restore(); } g.globalCompositeOperation = "source-over"; }   // literal: drawn scene
  }

  meteor(g, t) { const T = 23, n = Math.floor(t / T), u = (t - n * T) / .9; if (u > 1 || rnd(n, 1) > .6) return; const x = this.x0 + this.vw * (.2 + rnd(n, 2) * .7) - u * 330, y = 50 + rnd(n, 3) * 170 + u * 120, r = g.createLinearGradient(x, y, x + 120, y - 44), a = sin(u * Math.PI) * this.m.stars; r.addColorStop(0, `rgba(255,255,255,${a})`); r.addColorStop(1, "rgba(200,220,255,0)"); g.strokeStyle = r; g.lineWidth = 1.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 120, y - 44); g.stroke(); }   // literal: drawn scene
  fireflies(g, t) { const { x0, vw } = this; g.globalCompositeOperation = "screen"; for (let i = 0; i < 26; i++) { const a = Math.max(0, sin(t * (.5 + rnd(i, 1) * .5) + i * 2.4)) ** 3, x = x0 + rnd(i, 2) * vw + sin(t * .21 + i) * 46, y = 770 + rnd(i, 3) * 105 + sin(t * .34 + i * 2) * 20; if (a < .03) continue; g.globalAlpha = a * .4; g.fillStyle = "rgb(190,240,110)"; ell(g, x, y, 6, 6); g.globalAlpha = a; g.fillStyle = "rgb(238,255,180)"; ell(g, x, y, 1.5, 1.5); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }   // literal: drawn scene

  /** rain at three distances: far as a fine veil, close by in long streaks, with gusts; drops that burst on the ground */
  rain(g, t, k) {
    const { m, x0, vw } = this, slant = -clamp((m.wind + 8 * sin(t * .23)) / 85, .03, .6) * m.dir, W = vw / 1600, col = mix(m.hor, [226, 236, 250], .5 + .25 * m.dark);
    g.lineCap = "round"; for (const [n, len, v, lw, a, z] of [[170, 13, 560, 1.5, .46, 1], [90, 24, 800, 2.3, .5, 2], [26, 40, 1080, 3.2, .36, 3]]) { g.strokeStyle = css(col, a * (.55 + .45 * m.day + .2 * m.dark)); g.lineWidth = lw; g.beginPath(); for (let i = 0; i < n * k * W; i++) { const h = H + len + 60, p = t * v * (.88 + rnd(i, z) * .24) + rnd(i, z + 4) * h * 9, y = wrap(p, h) - len, c = Math.floor(p / h), x = x0 - 300 + rnd(i, z + 8 + c * 31) * (vw + 600) - slant * y; g.moveTo(x, y); g.lineTo(x - slant * len, y + len); } g.stroke(); }
    if (this.b.out.splash === false) return;   // a scene that splashes its own drops
    const water = this.b.out.water && this.o.scene === "lake", top = this.o.scene === "city" ? 822 : water ? 0 : 690; g.strokeStyle = css(mix(col, [255, 255, 255], .3), .5); g.lineWidth = .9; g.beginPath();
    for (let i = 0; i < 90 * k * W; i++) { const T = .34, p = t / T + rnd(i, 41), n = Math.floor(p), u = p - n, x = x0 + rnd(n, i) * vw, y0 = water ? this.b.out.shore(x) + 8 : top, y = y0 + rnd(i, n) * (H - y0), q = .5 + (y - 640) / 260, r = (2 + 5 * u) * q, h = sin(u * Math.PI) * 6 * q; g.moveTo(x - r, y - h); g.lineTo(x - r * .8, y - h + 1.6); g.moveTo(x + r, y - h); g.lineTo(x + r * .8, y - h + 1.6); g.moveTo(x + r * .2, y - h * 1.5); g.lineTo(x + r * .2, y - h * 1.5 + 1.6); } g.stroke();
  }
  /** snow at four distances: small and slow far away, big soft flakes close by, each with its own sway */
  snow(g, t, k) {
    const { m, x0, vw } = this, W = vw / 1600, f = this.flake ||= (() => { const c = canvas(32, 32), x = c.getContext("2d"), r = x.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(.9, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = r; x.fillRect(0, 0, 32, 32); return c; })(), gust = t * (6 + m.wind * 1.1) * m.dir + 26 * sin(t * .19);   // literal: drawn scene
    for (const [n, r, v, a, z] of [[460, 1.9, 34, .6, 1], [280, 3.1, 52, .75, 2], [110, 5.4, 78, .8, 3], [18, 14, 122, .3, 4]]) { g.globalAlpha = a * (.45 + .55 * m.day); for (let i = 0; i < n * k * W; i++) { const sp = v * (.8 + rnd(i, z) * .4), h = H + 60, y = wrap(t * sp + rnd(i, z + 10) * h, h) - 30, x = x0 - 60 + wrap(rnd(i, z + 20) * (vw + 120) + gust * z * .42 + sin(t * (.5 + rnd(i, z + 30) * .7) + i * 2) * (7 + z * 5), vw + 120), q = r * (.7 + rnd(i, z + 40) * .6); g.drawImage(f, x - q, y - q, q * 2, q * 2); } } g.globalAlpha = 1;
  }
  hail(g, t, k) { const { x0, vw, m } = this; g.fillStyle = css(mix(m.hor, [255, 255, 255], .7), .85); for (let i = 0; i < 130 * k * vw / 1600; i++) { const T = .75, p = t / T + rnd(i, 1), n = Math.floor(p), u = p - n, x = x0 + rnd(n, i) * vw, g0 = 700 + rnd(i, n) * 190, q = .7 + (g0 - 700) / 190, y = u < .7 ? lerp(-20, g0, u / .7) : g0 - sin((u - .7) / .3 * Math.PI) * 24 * q; ell(g, x + (u > .7 ? (u - .7) * 60 * (rnd(i, 3) - .5) : 0), y, 1.6 * q, (u < .7 ? 2.6 : 1.6) * q); } }
  leaves(g, t) { const { m, x0, vw } = this, C = [[176, 112, 50], [150, 140, 60], [196, 84, 46], [112, 124, 58]]; for (let i = 0; i < 20; i++) { const v = (90 + m.wind * 5) * (.6 + rnd(i, 1) * .8), w = vw + 200, p = wrap(rnd(i, 2) * w + t * v, w), x = m.dir > 0 ? x0 - 100 + p : x0 + vw + 100 - p, y = 560 + rnd(i, 3) * 290 + sin(t * 1.4 + i * 3) * 42 + sin(t * 3.1 + i) * 12, q = 2.4 + rnd(i, 4) * 3; g.save(); g.translate(x, y); g.rotate(t * (2 + rnd(i, 5) * 3) + i); g.scale(1, .35 + .65 * Math.abs(sin(t * 4 + i))); g.fillStyle = css(m.shade(C[i % 4], .5)); g.beginPath(); g.moveTo(-q * 1.4, 0); g.quadraticCurveTo(0, -q, q * 1.4, 0); g.quadraticCurveTo(0, q, -q * 1.4, 0); g.fill(); g.restore(); } }

  /** lightning: now and then, double flickers; half of it stays inside the clouds */
  strike(t) {
    const T = 6.5, n = Math.floor(t / T), at = rnd(n, 1) * 4, u = t - n * T - at; if (u < 0 || u > 1 || rnd(n, 2) > .78) { this.hit = null; return null; }
    const pulse = d => u < d ? 0 : Math.exp(-(u - d) * 11), k = clamp(Math.max(pulse(0), pulse(.13) * .75, rnd(n, 3) > .5 ? pulse(.34) * .9 : 0)), x = this.x0 + this.vw * (.12 + rnd(n, 4) * .76); this.hit = { x, n, k, ground: rnd(n, 5) < .62 }; return this.hit;
  }
  bolt(g, h) {
    if (!h.ground || h.k < .06) return; const { m } = this;
    if (this.boltN !== h.n) { this.boltN = h.n; const path = (x, y, x2, y2, d, seed) => { let p = [[x, y], [x2, y2]]; for (let k = 0; k < 6; k++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i], w = (rnd(seed + k * 97 + i, h.n) - .5) * d; q.push([(a[0] + b[0]) / 2 + w, (a[1] + b[1]) / 2 + w * .22], b); } p = q; d *= .54; } return p; }; const end = h.x + (rnd(h.n, 7) - .5) * 190, main = path(h.x, 90, end, m.hz - 34, 150, 1); this.paths = [[main, 1]]; for (let i = 0; i < 5; i++) { const s = main[Math.floor(8 + rnd(i, h.n) * 40)], l = 60 + rnd(i, h.n + 1) * 130, d = rnd(i, h.n + 2) < .5 ? -1 : 1; this.paths.push([path(s[0], s[1], s[0] + d * l * .8, s[1] + l, l * .55, 40 + i * 9), .42]); } }
    g.globalCompositeOperation = "screen"; g.lineCap = "round"; g.lineJoin = "round"; for (const [w, c, a] of [[15, "128,140,255", .12], [6, "160,176,255", .3], [2.1, "240,244,255", 1]]) for (const [p, q] of this.paths) { g.strokeStyle = `rgba(${c},${a * h.k * (q < 1 ? .7 : 1)})`; g.lineWidth = w * (q < 1 ? .5 : 1); g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); } g.globalCompositeOperation = "source-over";
  }
}

/* ---------- the element ---------- */
/* it is drawn as sharp as the screen (on a phone twice its size: more you can't see). A device that can't keep up gets a smaller drawing,
 * stretched: in every copy, and for a day, so it doesn't stutter again after each reload */
const ALL = new Set(), EASY = "hacasa-land-easy"; let easy = false; try { easy = Date.now() - +(localStorage.getItem(EASY) || 0) < 864e5; } catch { /* no storage */ }
const high = { full: (w, h) => Math.min(h * Math.min(devicePixelRatio || 1, 2), Math.sqrt(84e5 / (w / h))), easy: (w, h) => Math.min(h * Math.min(devicePixelRatio || 1, 1.5), 1350, 2025 / (w / h)) };
function ease() { easy = true; STATS.eased = Date.now(); try { localStorage.setItem(EASY, Date.now()); } catch { /* no storage */ } for (const e of ALL) e.size(); }
/* what the landscapes on this screen really did, for the diagnostics (diag.js): frames drawn, by the screen or by the timer, the draw time and the longest wait */
const STATS = { frames: 0, timer: 0, ms: 0, gap: 0, since: Date.now(), eased: 0 };
export const landStats = () => ({ ...STATS, easy, on: [...ALL].filter(e => e.p && !e.p.o.small && e.isConnected).length });
/* a frame is asked from the screen (requestAnimationFrame). Some browsers (seen on iPhones) stop sending them while nobody touches
 * the screen: the landscape then stood still until a tap. When none comes in WAIT ms a timer draws the frame instead */
const WAIT = 160;
const PARSE = new Map();
class Land extends HTMLElement {
  static observedAttributes = ["cfg"];
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = "<style>:host{position:absolute;inset:0;display:block;overflow:hidden;pointer-events:none}canvas{position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity .9s}canvas.on{opacity:1}canvas.now{transition:none}</style><canvas></canvas>";
    this.k = this.shadowRoot.querySelector("canvas"); this.g = this.k.getContext("2d", { alpha: false });
    this.ro = new ResizeObserver(() => this.size()); this.ro.observe(this); this.vis = () => { if (!quiet()) this.go(); }; document.addEventListener("visibilitychange", this.vis); this.offRest = onRest(r => { if (!r && !document.hidden) this.go(); }); ALL.add(this); this.size();
  }
  disconnectedCallback() { ALL.delete(this); cancelAnimationFrame(this.raf); clearTimeout(this.tm); clearTimeout(this.wd); this.raf = 0; this.ro?.disconnect(); document.removeEventListener("visibilitychange", this.vis); this.offRest?.(); this.p = null; }
  attributeChangedCallback() { if (this.k) this.set(); }
  get o() { const v = this.getAttribute("cfg") || "{}"; if (!PARSE.has(v)) { if (PARSE.size > 40) PARSE.clear(); const o = JSON.parse(v); PARSE.set(v, { ...o, scene: ART[o.scene] ? o.scene : "mountains", loc: o.loc || [52.1, 5.2] }); } return PARSE.get(v); }
  size() {
    const w = this.clientWidth, h = this.clientHeight; if (!w || !h) return;
    const top = high.full(w, h), low = high.easy(w, h), s = (easy ? Math.min(low, top) : top) / H, vw = clamp(w / h, .4, 4) * H, W = Math.round(vw * s), Hh = Math.round(H * s); if (this.k.width === W && this.k.height === Hh && this.p) return;
    const was = this.lit ? canvas(this.k.width, this.k.height) : null; if (was) was.getContext("2d").drawImage(this.k, 0, 0);   // setting a size empties a canvas: what it showed stays, stretched, until the land is baked for the new size
    this.over = !easy && top > low * 1.05; this.pace = null; this.k.width = W; this.k.height = Hh; if (was) this.g.drawImage(was, 0, 0, W, Hh); this.dim = { s, vw }; this.p = null; this.set();
  }
  set() {
    if (!this.dim) return; const o = this.o, was = this.p?.o;
    if (!this.p || was.scene !== o.scene) { this.p = new Picture(o, this.dim.vw, this.dim.s, !!o.small); this.p.host = this; }
    else { if (!o.at && was.wx?.cond !== o.wx?.cond && this.p.b && !o.still) { const c = canvas(this.k.width, this.k.height); c.getContext("2d").drawImage(this.k, 0, 0); this.from = { c, at: performance.now() }; } this.p.o = o; }   // the weather turned: the old picture fades into the new one
    this.go();
  }
  go() { cancelAnimationFrame(this.raf); clearTimeout(this.tm); clearTimeout(this.wd); this.last = 0; this.litAt = 0; this.tick(performance.now()); }
  /** the next frame: from the screen, or from the timer when the screen doesn't send one in time */
  next() {
    cancelAnimationFrame(this.raf); clearTimeout(this.wd);
    this.raf = requestAnimationFrame(x => { clearTimeout(this.wd); this.tick(x); });
    this.wd = setTimeout(() => { if (quiet() || !this.isConnected) return; cancelAnimationFrame(this.raf); this.byTimer = true; this.tick(performance.now()); }, WAIT);
  }
  tick(now) {
    const p = this.p; if (!p || !this.isConnected) return; const o = p.o, still = !!o.still;
    if (!still && now - this.last < (p.slow ? 48 : 31)) { this.byTimer = false; return this.next(); }
    const gap = this.last ? now - this.last : 0, timer = this.byTimer; this.last = now; this.byTimer = false;
    if (!p.b || !this.litAt || now - this.litAt > 15e3) { const first = !p.b; if (!p.light(Date.now(), () => this.go())) return; this.litAt = now; if (first && !this.k.classList.contains("on")) { if (p.b.seen || o.small) this.k.classList.add("now"); p.b.seen = true; this.k.classList.add("on"); } }
    const t0 = performance.now(); this.lit = true; p.frame(this.g, Date.now() / 1000 % 1e7, { still });
    if (this.from) { const a = 1 - (now - this.from.at) / 1600; if (a <= 0 || still) this.from = null; else { this.g.setTransform(1, 0, 0, 1, 0, 0); this.g.globalAlpha = a; this.g.drawImage(this.from.c, 0, 0); this.g.globalAlpha = 1; } }
    if (still) { if (!o.at) this.tm = setTimeout(() => this.go(), 6e4); return; }
    const ms = performance.now() - t0; p.ms = p.ms ? p.ms * .95 + ms * .05 : ms;
    if (!o.small) { STATS.frames++; if (timer) STATS.timer++; STATS.ms = STATS.ms ? STATS.ms * .95 + ms * .05 : ms; STATS.gap = Math.max(STATS.gap, gap); }
    if (this.over && !timer) { if (this.late(gap, ms)) return ease(); } else if (!p.slow && p.ms > 20 && (p.n = (p.n || 0) + 1) > 90) { p.slow = true; p.q = .5; }   // can't keep up: fewer drops, 20 frames
    if (quiet()) return; this.next();
  }
  /** too sharp for this device? The time between the frames tells (a slow graphics chip doesn't show in ms): most of them late, for a second and a half, three times in a row.
   *  A wait longer than the timer allows is the browser holding frames back, not a slow device: that doesn't count */
  late(gap, ms) {
    if (!gap || gap > WAIT + 40) return false; const c = this.pace ||= { n: 0, bad: 0, row: 0, time: 0 }; c.n++; c.time += gap; if (gap > 45 || ms > 16) c.bad++; if (c.time < 1500) return false;
    c.row = c.bad > c.n * .6 ? c.row + 1 : 0; c.n = c.bad = c.time = 0; return c.row > 2;
  }
}
/** the dev build has its own tag: next to the HACS install on the same page, it runs its own landscape code */
export const LAND_TAG = "hcn-land" + SUFFIX;
if (!customElements.get(LAND_TAG)) customElements.define(LAND_TAG, Land);

/** a small still picture of a scene as a data: address. Without now, one to keep: a fine afternoon (the city after dark).
 *  now: { w, h, loc, wx, at } for how it looks at that moment */
const THUMBS = new Map();
export function landThumb(scene, now) {
  if (!now && THUMBS.has(scene)) return THUMBS.get(scene);
  const { w = 240, h = 150, loc = [52.1, 5.2], wx = { cond: "partlycloudy", cover: .3, wind: 10, dir: 1 } } = now || {}; let at = now?.at; if (!at) { const d = new Date(2026, 5, 14); d.setHours(scene === "city" ? 21 : 16, 30, 0, 0); at = +d; }
  let url = ""; try { const s = h / H, k = canvas(w, h), p = new Picture({ scene, loc, at, wx }, w / s, s, true); p.light(at); p.frame(k.getContext("2d"), 1000, { still: true }); url = k.toDataURL("image/jpeg", .86); } catch { /* no canvas: no picture */ }
  if (!now) THUMBS.set(scene, url); return url;
}
