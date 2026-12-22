// What the live landscapes are made of: an illustration. Flat shapes in a few quiet colours, stacked from far to near,
// each a little less hazy than the one behind it: calm behind cards and text.
// The sky, the light and the weather come from land.js, the animals from land-life.js.
// A scene gives its layers (far, near), its trees, the water and the ground to walk on. A layer is painted:
// { w, h, top, paint(g, m) } draws in the light of the moment m, in the scene's own units.
import { H, MID, clamp, smooth, lerp, mix, rnd, noise, shoreY, edge, pine, cover, bank, ridge } from "./land-kit.js";
import { css, ell } from "./land-life.js";

const SNOW = [238, 242, 250], mul = (a, k) => a.map(v => v * k);
/** a flat colour in the light of the moment. dep: 0 close by – 1 at the horizon */
function ink(m, c, dep = 0, up = .45, side = 0) { return mix(m.shade(c, up, side), m.L.haze, 1 - Math.exp(-dep * 1.25 * m.L.hazeK)); }
/** what snow lies on it now: a share of the winter's and of what is falling */
const white = (m, winter = 0) => clamp(Math.max(m.season === 0 ? winter : 0, m.L.snow * 1.2));   // literal: drawn scene
const layer = (vw, s, y0, y1, paint) => ({ w: Math.round(vw * s), h: Math.round((y1 - y0) * s), top: Math.round(y0 * s), paint });
const fade = (g, y0, y1, a, b) => { const l = g.createLinearGradient(0, y0, 0, y1); l.addColorStop(0, css(a)); l.addColorStop(1, css(b)); return l; };
/** everything under a line */
function under(g, x0, x1, f, y1) { g.beginPath(); g.moveTo(x0, y1); for (let x = x0; x <= x1 + 7; x += 7) g.lineTo(x, f(x)); g.lineTo(x1 + 7, y1); g.fill(); }
/** a soft rolling line: y, how much it rises, how wide its waves are */
const roll = (y, a, w, seed) => x => y - a * (noise(x / w + seed, seed * 3.1) + .35 * noise(x / w * 2.3 + seed * 5, seed) - .6);

/** a row of trees along a line, now and then a round one */
function row(g, m, x0, x1, f, { n, t0, t1, seed, dep, col, leaf, low = 0, open }) {
  const dark = ink(m, mix(col, SNOW, white(m) * .7), dep), lite = ink(m, mix(leaf, SNOW, white(m) * .7), dep), L = x1 - x0, round = [];   // literal: drawn scene
  g.fillStyle = css(dark); g.beginPath();
  for (let i = 0; i < n; i++) { const x = x0 + (i + rnd(i, seed)) / n * L, f0 = noise(x / 150 + seed, 9), t = lerp(t0, t1, rnd(i, seed + 1) ** 1.6) * (.55 + f0 * .8), y = f(x) + rnd(i, seed + 2) * low + 2; if (f0 < .3 || open?.(x, t)) continue; if (rnd(i, seed + 3) < .13 && m.season) round.push([x, y, t]); else pine(g, x, y, t); }
  g.fill(); g.fillStyle = css(lite); g.beginPath(); for (const [x, y, t] of round) { g.moveTo(x + t * .22, y - t * .4); g.ellipse(x, y - t * .4, t * .22, t * .28, 0, 0, 7); g.rect(x - t * .02, y - t * .2, t * .04, t * .22); } g.fill();
}

/** a mountain of two faces (the second lies over the whole shape, so no seam shows between them), one toward the light, and its snow: drawn inside each face, so it always ends at the rock's edge.
 *  p: [x, y (the top), half its width, foot, depth, seed]; line: below this y there is no snow */
function mountain(g, m, [x, y, w, foot, dep, seed], rock, line) {
  const R = k => rnd(seed, k) - .5, side = (d, n = 7) => [...Array(n + 1)].map((_, i) => { const u = i / n; return [x + d * w * (u * .78 + u * u * .22) + (i && i < n ? R(i + d * 9 + 20) * w * .075 : 0), lerp(y, foot, u) + (i && i < n ? R(i + d * 9 + 50) * (foot - y) * .05 : 0)]; });
  const a = side(-1), b = side(1), rib = [...Array(8)].map((_, i) => { const u = i / 7; return [x + w * (u * .13 + (i ? (i % 2 ? .05 : -.035) * (.5 + u) + R(i + 80) * .04 : 0)), lerp(y, foot, u)]; });
  const face = pts => { g.beginPath(); pts.forEach(([px, py], i) => i ? g.lineTo(px, py) : g.moveTo(px, py)); g.closePath(); };
  const fresh = white(m, 0), snowY = line + fresh * 150, alp = m.L.alp || 0, pink = c => mix(c, [255, 158, 138], alp * .55 * (1 - dep * .4));   // literal: drawn scene
  for (const [pts, d, k] of [[a, -1, 1], [b, 1, .93]]) {
    const poly = d < 0 ? [...a, ...[...b].reverse()] : [...b, ...[...rib].reverse()], c = ink(m, mul(rock, k), dep, .3, d * .85), c2 = mix(c, m.L.haze, .32);
    face(poly); g.fillStyle = fade(g, y, foot, pink(c), c2); g.fill();
    if (snowY > y + 6) {
      g.save(); face(poly); g.clip(); const s = ink(m, mul(SNOW, d * m.L.d[0] < 0 ? .9 : 1), dep * .75, .55, d * .42), st = w * .105, teeth = [];
      for (let i = -12; i <= 12; i++) teeth.push([x + i * st + R(i + 100) * st * .5, snowY + (i % 2 ? 1 : -1) * (10 + (snowY - y) * .13) + R(i + 130) * 16 + Math.abs(i) * 1.5]);
      g.beginPath(); g.moveTo(x - w * 1.5, y - 20); for (const [px, py] of teeth) g.lineTo(px, py); g.lineTo(x + w * 1.5, y - 20); g.closePath(); g.fillStyle = fade(g, y, snowY + 30, pink(s), pink(mix(s, m.L.haze, .18))); g.fill(); g.restore();
    }
  }
}

/** a big pine close by, in two halves: the side of the light and the other. Its own little canvas, its foot at 0,0 */
function bigPine(s, t) {
  const W = t * .62; return { W, t, w: Math.round(W * s), h: Math.round(t * s), local: true, paint: (g, m) => drawPine(g, m, t) };
}
/** that pine, its foot at 0,0 and t high: the decorated trees of Christmas are the same ones (fest-land.js) */
export function drawPine(g, m, t) {
    const W = t * .62, lit = m.L.d[0] >= 0 ? 1 : -1, sn = white(m), tiers = [[.08, .36, 1], [.25, .36, .84], [.43, .33, .66], [.62, .35, .45]], w = W * .46;   // literal: drawn scene
    g.fillStyle = css(ink(m, [94, 74, 60], 0, .2)); g.fillRect(-t * .02, -t * .12, t * .04, t * .13);
    for (const [b, h, q] of tiers) for (const d of [-1, 1]) {
      const on = d === lit, c = ink(m, mul([62, 94, 82], 1 + b * .3), .02, on ? .5 : .28, d * .5), top = -t * Math.min(.995, b + h), y = -t * b; g.fillStyle = css(on ? c : mul(c, .82)); g.beginPath(); g.moveTo(0, top); g.lineTo(d * w * q, y); g.quadraticCurveTo(d * w * q * .5, y + t * .022, 0, y + t * .012); g.fill();
      if (sn > .1) { g.fillStyle = css(ink(m, mul(SNOW, on ? 1 : .86), .02, .5, d * .4)); g.globalAlpha = Math.min(1, sn * 1.5); g.beginPath(); g.moveTo(0, top); g.lineTo(d * w * q * .72, lerp(top, y, .72)); g.lineTo(d * w * q * .42, lerp(top, y, .6)); g.lineTo(d * w * q * .26, lerp(top, y, .78)); g.lineTo(0, lerp(top, y, .58)); g.fill(); g.globalAlpha = 1; }
    }
}
/** a small one far away, as they stand in the rows of trees. Its foot at x,y, t high */
export function farPine(g, m, x, y, t, dep) { g.fillStyle = css(ink(m, mix(PINE, SNOW, white(m) * .7), dep)); g.beginPath(); pine(g, x, y, t); g.fill(); }
const GRASS = [[158, 162, 138], [132, 164, 112], [122, 154, 102], [176, 152, 100]], PINE = [66, 100, 88], LEAF = [[130, 124, 110], [130, 168, 104], [112, 150, 96], [206, 142, 82]], ROCK = [124, 136, 158];
/** tufts and some flowers, sparse */
function tufts(g, m, vw, f, n, seed) {
  const x0 = MID - vw / 2, sn = white(m); g.lineCap = "round"; for (const k of [0, 1]) { g.strokeStyle = css(ink(m, mix(mul(GRASS[m.season], k ? .78 : 1.14), SNOW, sn * .6), .03, .45), .75); g.beginPath(); for (let i = k; i < n * vw / 1600; i += 2) { const d = rnd(i, seed) ** .7, x = x0 + rnd(i, seed + 1) * vw, y = f(x, d), l = 3 + d * 9; g.moveTo(x, y); g.lineTo(x, y - l); g.moveTo(x - l * .12, y); g.lineTo(x - l * .5, y - l * .72); g.moveTo(x + l * .12, y); g.lineTo(x + l * .5, y - l * .72); } g.lineWidth = 1.5; g.stroke(); }   // literal: drawn scene
  if ((m.season === 1 || m.season === 2) && sn < .2) for (const [k, c] of [[248, 244, 236], [246, 206, 112], [232, 152, 140]].entries()) { g.fillStyle = css(ink(m, c, .02, .5)); for (let i = k; i < n * .42 * vw / 1600; i += 3) { const d = rnd(i, seed + 5) ** .8; const x = x0 + rnd(i, seed + 6) * vw, y = f(x, d); ell(g, x, y - 2 - d * 4, 1.1 + d * 1.5, 1.1 + d * 1.5); } }
}

/* ---------- dunes ---------- */
/** the tops of a row of dunes: [x, y, length of the steep side, y of the valley] */
const tops = (vw, { y, a, w, seed }) => { const x0 = MID - vw / 2 - w, n = Math.ceil((vw + w * 2) / w) + 1; return [...Array(n + 1)].map((_, i) => { const k = i - Math.round((MID - x0) / w); return [MID + k * w + (rnd(k, seed) - .5) * w * .34, y - a * (.5 + rnd(k, seed + 1) * .8), w * (.36 + rnd(k, seed + 2) * .14), y + a * .18 * rnd(k, seed + 3)]; }); };
/** their skyline: y at x */
function skylineOf(vw, d) {
  const P = tops(vw, d), L = [], b = (p, q, r, t, u) => { const v = 1 - u; return v * v * v * p + 3 * v * v * u * q + 3 * v * u * u * r + u * u * u * t; }; let x = MID - vw / 2 - d.w, y = d.y;
  for (const [px, py, l, vy] of P) { for (let i = 0; i < 24; i++) L.push([b(x, px - d.w * .34, px - d.w * .2, px, i / 24), b(y, vy, py + 1, py, i / 24)]); for (let i = 0; i < 24; i++) L.push([b(px, px + l * .34, px + l * .6, px + l, i / 24), b(py, py + (vy - py) * .5, vy, vy, i / 24)]); x = px + l; y = vy; }
  return X => { let i = L.findIndex(p => p[0] > X); if (i < 1) i = i ? L.length - 1 : 1; const [p, q] = [L[i - 1], L[i]]; return lerp(p[1], q[1], clamp((X - p[0]) / (q[0] - p[0] || 1))); };
}
/** a row of dunes as one path per face: the long slope, and the steep side behind the crest's S-curve */
function dunes(g, m, vw, { y, a, w, seed, dep, bot, col }) {
  const x0 = MID - vw / 2 - w, n = Math.ceil((vw + w * 2) / w) + 1, P = tops(vw, { y, a, w, seed });
  const sand = c => mix(c, SNOW, m.L.snow * .7), back = ink(m, sand(col), dep, .62, -.32), slip = ink(m, sand(mul(col, .9)), dep, .34, .85), low = c => mix(c, m.L.haze, .2);
  g.fillStyle = fade(g, y - a, bot, back, low(back)); g.beginPath(); g.moveTo(x0, bot); g.lineTo(x0, y);
  for (const [px, py, d, vy] of P) { g.bezierCurveTo(px - w * .34, vy, px - w * .2, py + 1, px, py); g.bezierCurveTo(px + d * .34, py + (vy - py) * .5, px + d * .6, vy, px + d, vy); } g.lineTo(x0 + (n + 2) * w, bot); g.fill();
  for (const [px, py, d, vy] of P) { const h = vy - py; g.fillStyle = fade(g, py, vy + h * 1.6, slip, mix(slip, low(back), .9)); g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + d * .34, py + h * .5, px + d * .6, vy, px + d * 1.1, vy + 1); g.bezierCurveTo(px + d * .7, vy + h * .5, px + d * .3, vy + h, px - d * .34, vy + h * 1.6); g.bezierCurveTo(px + d * .1, vy + h * .5, px - d * .34, py + h * .62, px, py); g.fill(); }
}

/* ---------- city ---------- */
function towers(vw, { seed, lo, hi, w0, w1, gap, mid }) {
  const x0 = MID - vw / 2, out = []; for (let x = x0 - 20; x < x0 + vw + 10;) { const n = Math.round(x / 30), w = lerp(w0, w1, rnd(n, seed + 1)), c = Math.exp(-(((x - 900) / 400) ** 2)), t = lerp(lo, hi, rnd(n, seed + 2) ** 1.5) * (mid ? .6 + .62 * c : .92); out.push({ x, w, t, n, top: t > 150 ? Math.floor(rnd(n, seed + 4) * 4) : 0 }); x += w + gap * rnd(n, seed + 3); } return out;
}
function skyline(g, m, list, base, { seed, dep, col, win }) {
  const lit = m.L.win;
  for (const { x, w, t, n, top } of list) {
    const c = ink(m, mul(col, .92 + rnd(n, seed) * .16), dep, .3, .1), y = base - t, d = m.L.d[0] >= 0 ? 1 : -1; g.fillStyle = fade(g, y, base, c, mix(c, m.L.haze, .22)); g.beginPath();
    if (top === 1) { g.rect(x, y + t * .14, w, t); g.rect(x + w * .16, y, w * .68, t); } else if (top === 2) { g.moveTo(x, base); g.lineTo(x, y + w * .3); g.lineTo(x + w, y); g.lineTo(x + w, base); } else if (top === 3) g.roundRect(x, y, w, t + 20, [w * .3, w * .3, 0, 0]); else g.rect(x, y, w, t); g.fill();
    g.save(); g.clip(); g.fillStyle = css(mix(c, d > 0 ? m.shade([255, 246, 232], .5) : m.L.haze, .12)); g.fillRect(d > 0 ? x + w * .72 : x, y, w * .28, t); g.restore();
    if (win) { const cw = 9.5, ch = 12, cols = Math.floor((w - 8) / cw), px = x + (w - cols * cw) / 2 + 2, y1 = y + (top === 1 ? t * .16 : top ? w * .34 : 0) + 7, off = css(mix(c, m.L.haze, .2)), on = css(mix([255, 216, 148], c, .12)), on2 = css(mix([255, 190, 120], c, .25)); for (let j = 0; y1 + j * ch < base - 8; j++) for (let i = 0; i < cols; i++) { const r = rnd(i * 131 + j + n * 977, seed + 7); g.fillStyle = r < lit ? r < lit * .7 ? on : on2 : off; g.fillRect(px + i * cw, y1 + j * ch, 5.2, 6.2); } }
  }
}

/** the scenes: (vw, s, season) => steps that fill out, one at a time so a slow tablet stays responsive */
export const ART = {
  mountains: (vw, s, season) => {
    const x0 = MID - vw / 2, x1 = MID + vw / 2, line = [600, 455, 392, 425][season];
    const far = [[-420, 396, 340, 600, .62, 3], [60, 372, 330, 600, .6, 5], [420, 404, 300, 600, .62, 7], [840, 382, 330, 600, .62, 9], [1330, 398, 320, 600, .6, 11], [1690, 372, 340, 600, .62, 13], [2100, 390, 350, 600, .62, 15]];
    const main = [[-180, 350, 360, 620, .4, 21], [230, 330, 350, 620, .38, 23], [1480, 338, 360, 620, .4, 25], [1930, 350, 380, 620, .4, 27], [620, 300, 330, 620, .34, 29], [1085, 236, 440, 620, .3, 31]], cx = 1085;
    const h1 = roll(560, 62, 340, 2), h2 = roll(604, 48, 300, 6), h3 = roll(636, 26, 380, 9), f0 = x => 654 - 20 * noise(x / 420 + 3, 2);
    // a clearing between the last two rows of trees: only a few small ones stand in front of it
    const oc = MID + Math.min(297, 40 + Math.max(0, vw - 416) * .3), ow = Math.min(193, vw * .34);   // its middle and half its width: on a phone near the middle
    const open = (x, t) => Math.abs(x - oc) < ow && (t > 30 || noise(x / 37, 5) < .62), last = { n: Math.round(130 * vw / 1600), t0: 30, t1: 78, seed: 53, low: 5, open }, plain = { season, shade: () => [0, 0, 0], L: { haze: [0, 0, 0], hazeK: 0, snow: 0 } };   // literal: mask
    return [out => {
      const X0 = oc - ow - 32, X1 = oc + ow + 32, mid = x => lerp(h2(x), h3(x), .5 + .2 * Math.sin(x / 58)) + 2;
      out.way = { x0: X0, x1: X1, y: x => lerp(h3(x) + 30, mid(x), smooth(0, .24, (x - X0) / (X1 - X0)) * smooth(1, .76, (x - X0) / (X1 - X0))), k: .29, haze: .1, on: "far" };   // up from behind the hill, across, and down again
      out.front = cover(vw, s, 540, 740, g => { under(g, x0, x1, h3, 740); row(g, plain, x0 - 20, x1 + 20, h3, { ...last, dep: 0, col: PINE, leaf: PINE }); });
      out.far = layer(vw, s, 200, 740, (g, m) => {
        for (const p of far) mountain(g, m, p, ROCK, line + 10); for (const p of main) mountain(g, m, p, ROCK, line + (p[0] === cx ? 0 : 6));
        const gr = GRASS[m.season], sn = white(m), soft = c => mix(c, SNOW, sn * .8);   // literal: drawn scene
        for (const [h, dep, n, t0, t1, c, seed, front] of [[h1, .24, 230, 12, 30, mix(gr, PINE, .55), 41], [h2, .15, 190, 20, 50, mix(gr, PINE, .72), 47], [h3, .085, 130, 30, 78, mix(gr, PINE, .84), 53, true]]) {
          row(g, m, x0 - 20, x1 + 20, h, { n: Math.round(n * vw / 1600), t0, t1, seed, dep: dep * 1.05, col: mul(PINE, .98), leaf: LEAF[m.season], low: 5, open: front && open }); const a = ink(m, soft(c), dep); g.fillStyle = fade(g, h(MID) - 40, h(MID) + 110, a, mix(a, m.L.haze, .34)); under(g, x0, x1, h, 740);
        }
      });
      out.ground = (x, z) => ({ y: 560 + 150 * 900 / z + (f0(x) - 644) * .7, k: 900 / z });
      out.near = layer(vw, s, 600, H, (g, m) => {
        const c = mix(GRASS[m.season], SNOW, white(m) * .9), a = ink(m, c, .05), b = ink(m, mul(c, .86), 0, .4); g.fillStyle = fade(g, 640, 900, a, b); under(g, x0, x1, f0, H);   // literal: drawn scene
        for (const [y, k, q] of [[712, 1.05, 4], [778, .95, 7], [842, 1.03, 12]]) { const l = roll(y, 34, 520, q), v = ink(m, mul(c, k), .03); g.fillStyle = fade(g, y - 30, y + 90, v, mix(v, b, .8)); under(g, x0, x1, l, H); }
        tufts(g, m, vw, (x, d) => lerp(f0(x) + 12, 890, d), 420, 61);
      });
      out.trees = [[52, 1.5, 480], [-6, 1.12, 560], [132, 1.16, 620], [206, .76, 700], [1400, .82, 720], [1470, 1.22, 600], [1552, 1.62, 470], [1616, 1.1, 560]].map(([x, k, z]) => { const X = edge(x, vw); return { x: X, y: out.ground(X, z).y, buf: bigPine(s, 150 * k) }; });
    }];
  },
  lake: (vw, s, season) => {
    const x0 = MID - vw / 2, x1 = MID + vw / 2, line = [640, 480, 432, 455][season], U = x => (x - MID) / (vw / 2), cab = MID + Math.min(285, vw * .3) - 14;
    const peaks = [[-330, 430, 340, 620, .62, 2], [150, 414, 330, 620, .6, 4], [540, 436, 290, 620, .62, 6], [1290, 420, 320, 620, .6, 8], [1720, 404, 360, 620, .62, 10], [2120, 430, 340, 620, .62, 12], [330, 392, 320, 620, .42, 14], [1480, 386, 360, 620, .42, 16], [-70, 404, 330, 620, .44, 18], [960, 318, 400, 620, .34, 20]];
    const h1 = roll(566, 44, 360, 3), h2 = roll(590, 26, 300, 8), sh = x => 597 - 5 * noise(x / 120, 4), bk = bank(vw);
    return [out => {
      out.water = 603; out.cabin = { x: cab, y: 587 }; out.way = bk.way; out.front = bk.front(s); out.shore = x => shoreY(U(x));
      out.far = layer(vw, s, 260, 610, (g, m) => {
        for (const p of peaks) mountain(g, m, p, ROCK, line + (p[4] > .5 ? 14 : 0));
        const gr = GRASS[m.season], soft = c => mix(c, SNOW, white(m) * .8); for (const [h, dep, c] of [[h1, .25, mix(gr, PINE, .5)], [h2, .17, mix(gr, PINE, .66)]]) { const a = ink(m, soft(c), dep); g.fillStyle = fade(g, h(MID) - 30, 606, a, mix(a, m.L.haze, .3)); under(g, x0, x1, h, 612); }   // literal: drawn scene
        row(g, m, x0 - 10, x1 + 10, sh, { n: Math.round(230 * vw / 1600), t0: 14, t1: 46, seed: 71, dep: .11, col: PINE, leaf: LEAF[m.season], low: 4, open: x => Math.abs(x - bk.x) < bk.w });
        const a = ink(m, soft(mix(gr, PINE, .5)), .1); g.fillStyle = css(a); under(g, x0, x1, sh, 602);
        g.fillStyle = css(ink(m, soft(mix(gr, PINE, .12)), .1)); under(g, bk.x - bk.w - 46, bk.x + bk.w + 39, bk.line, 602); g.fillStyle = css(ink(m, mix(PINE, SNOW, white(m) * .7), .1)); g.beginPath(); for (const [px, t] of bk.pines) pine(g, px, 602, t); g.fill();   // an open bank between the trees
        g.fillStyle = css(ink(m, [186, 170, 142], .1)); under(g, x0, x1, x => 601.5 + noise(x / 40, 2) * 1.6, 612);
        g.fillStyle = css(ink(m, [160, 98, 74], .06, .35)); g.fillRect(cab, 587, 28, 15); g.fillStyle = css(ink(m, mix([94, 78, 76], SNOW, white(m)), .06, .6)); g.beginPath(); g.moveTo(cab - 4, 588); g.lineTo(cab + 14, 574); g.lineTo(cab + 32, 588); g.fill(); g.fillStyle = css(ink(m, [124, 112, 108], .06)); g.fillRect(cab + 20, 571, 4, 9); if (m.dark < .25) { g.fillStyle = css(ink(m, [84, 70, 66], .06)); g.fillRect(cab + 5, 592, 4, 4.6); g.fillRect(cab + 12, 592, 4, 4.6); }   // literal: drawn scene
      });
      out.near = layer(vw, s, 720, H, (g, m) => {
        const c = mix(GRASS[m.season], SNOW, white(m) * .9), f = out.shore; g.fillStyle = css(ink(m, mix([204, 186, 152], SNOW, white(m)), .02)); under(g, x0, x1, x => f(x) - 1, H); const a = ink(m, c, .03), b = ink(m, mul(c, .86), 0, .4); g.fillStyle = fade(g, 770, 900, a, b); under(g, x0, x1, x => f(x) + 6 + 5 * noise(x / 70, 3), H);   // literal: drawn scene
        const v = ink(m, mul(c, .93), .02); g.fillStyle = css(v); under(g, x0, x1, x => f(x) + 34 + 16 * noise(x / 260, 5), H); tufts(g, m, vw, (x, d) => lerp(f(x) + 18, 896, d), 260, 81);
      });
      out.trees = [[30, 1.7, 26], [112, 1.16, 14], [-30, 1.3, 10], [180, .78, 8], [1452, .96, 10], [1522, 1.5, 24], [1598, 1.9, 34], [1396, .66, 6]].map(([x, q, dy]) => { const X = edge(x, vw); return { x: X, y: out.shore(X) + dy, buf: bigPine(s, 152 * q) }; });
    }];
  },
  dunes: (vw, s) => {
    const x0 = MID - vw / 2, x1 = MID + vw / 2, S = [224, 178, 130], f0 = x => 668 - 34 * noise(x / 460 + 1.7, 4), last = { y: 634, a: 58, w: 610, seed: 14, dep: .12, bot: 760 };
    return [out => {
      out.ground = (x, z) => ({ y: 545 + 165 * 900 / z + (f0(x) - 650) * .6, k: 900 / z });
      out.way = ridge(vw, skylineOf(vw, last), { k: .21, haze: .12, on: "far" });
      const X = MID + Math.min(435, vw * .27); out.oasis = { x: X, y: out.ground(X, 900).y }; out.palms = [[-52, 1.02, 0], [-18, 1.32, 1], [24, .9, 2], [68, 1.12, 3]].map(([dx, k, i]) => ({ x: X + dx, y: out.ground(X + dx, 900).y + 2, k, i }));
      out.far = layer(vw, s, 420, 760, (g, m) => {
        for (const [x, w, t, dep] of [[180, 150, 62, .62], [330, 90, 40, .7], [1290, 190, 54, .66], [1500, 100, 78, .58], [880, 110, 30, .72], [-240, 180, 60, .6], [1900, 200, 66, .6], [2300, 170, 50, .6], [-600, 170, 70, .6]]) { const c = ink(m, [196, 124, 98], dep, .3), y = 560 - t; g.fillStyle = fade(g, y, 572, c, mix(c, m.L.haze, .5)); g.beginPath(); g.moveTo(x - w * .64, 575); g.lineTo(x - w * .5, y + t * .3); g.lineTo(x - w * .46, y); g.lineTo(x + w * .4, y + 2); g.lineTo(x + w * .47, y + t * .42); g.lineTo(x + w * .66, 575); g.fill(); }
        for (const d of [{ y: 574, a: 22, w: 300, seed: 3, dep: .36, bot: 700 }, { y: 596, a: 40, w: 430, seed: 8, dep: .22, bot: 730 }, last]) dunes(g, m, vw, { ...d, col: S });
      });
      out.near = layer(vw, s, 600, H, (g, m) => {
        const c = mix(S, SNOW, m.L.snow * .7), a = ink(m, c, .05, .6), b = ink(m, mul(c, .9), 0, .5); g.fillStyle = fade(g, 640, 900, a, b); under(g, x0, x1, f0, H);
        const gr = ink(m, [134, 150, 92], .03); g.fillStyle = css(gr, .8); ell(g, out.oasis.x + 8, out.oasis.y + 1, 96, 6); for (let i = 0; i < 26; i++) { const x = out.oasis.x + (rnd(i, 5) - .5) * 180, l = 7 + rnd(i, 6) * 10, y = out.oasis.y + 3; g.beginPath(); g.moveTo(x - 3, y); g.quadraticCurveTo(x - 4, y - l * .6, x - 6, y - l); g.lineTo(x, y - l * .5); g.lineTo(x + 5, y - l * .9); g.quadraticCurveTo(x + 3, y - l * .5, x + 3, y); g.fill(); }
        dunes(g, m, vw, { y: 800, a: 40, w: 880, seed: 23, dep: .03, bot: 1000, col: mul(S, .97) });
        g.strokeStyle = css(ink(m, mul(c, .84), .02, .4), .38); g.lineWidth = 1.6; g.lineCap = "round"; for (let i = 0; i < 26 * vw / 1600; i++) { const x = x0 + rnd(i, 1) * vw, y = 720 + rnd(i, 2) * 168, l = 26 + rnd(i, 3) * 60; g.beginPath(); g.moveTo(x - l, y); g.quadraticCurveTo(x - l * .4, y - 5, x, y); g.quadraticCurveTo(x + l * .4, y + 5, x + l, y); g.stroke(); }
      });
    }];
  },
  city: (vw, s) => {
    const base = 640, x0 = MID - vw / 2, x1 = MID + vw / 2, A = towers(vw, { seed: 4, lo: 110, hi: 300, w0: 40, w1: 84, gap: 8, mid: true }), B = towers(vw, { seed: 9, lo: 90, hi: 400, w0: 46, w1: 92, gap: 34, mid: true }), C = towers(vw, { seed: 17, lo: 50, hi: 150, w0: 50, w1: 104, gap: 22 });
    return [out => {
      out.water = 648; out.tips = [...B].sort((a, b) => b.t - a.t).slice(0, 5).map((b, i) => ({ x: b.x + b.w / 2, y: base - b.t - 34, i, t: b.t }));
      out.far = layer(vw, s, 170, 656, (g, m) => {
        skyline(g, m, A, base, { seed: 4, dep: .5, col: [120, 134, 158] }); g.strokeStyle = css(ink(m, [104, 116, 138], .24)); g.lineWidth = 2; g.beginPath(); for (const p of out.tips) { g.moveTo(p.x, base - p.t + 14); g.lineTo(p.x, p.y + 2); } g.stroke();
        skyline(g, m, B, base, { seed: 9, dep: .25, col: [104, 118, 144], win: true }); skyline(g, m, C, base, { seed: 17, dep: .11, col: [92, 104, 128], win: true });
        const tree = ink(m, mix([96, 132, 104], SNOW, white(m)), .07); g.fillStyle = css(tree); for (let i = 0; i < 70 * vw / 1600; i++) { const x = x0 + rnd(i, 1) * vw; if (noise(x / 90, 2) < .42) continue; const r = 6 + rnd(i, 2) * 6; ell(g, x, 636 - r * .6, r, r * 1.1); }   // literal: drawn scene
        g.fillStyle = css(ink(m, [172, 164, 156], .07, .6)); g.fillRect(x0, 638, vw, 6); g.fillStyle = css(ink(m, [124, 122, 126], .07, .1)); g.fillRect(x0, 643, vw, 14);
      });
      out.near = layer(vw, s, 785, H, (g, m) => {
        const sn = m.L.snow, q = (c, y, h, up = .6) => { g.fillStyle = css(ink(m, c, 0, up)); g.fillRect(x0, y, vw, h); }; q(mix([186, 178, 168], SNOW, sn * .7), 799, 19); q([128, 124, 126], 816, 5, .2); q([84, 90, 104], 820, 64, .5); q(mix([168, 162, 156], SNOW, sn * .7), 884, 16);
        g.fillStyle = css(ink(m, [226, 222, 210], 0, .6), .8); for (let x = x0 + 10; x < x1; x += 64) { g.beginPath(); g.roundRect(x, 850.6, 30, 2.6, 1.3); g.fill(); }
        g.strokeStyle = css(ink(m, [78, 86, 102], 0, .4)); g.lineCap = "round"; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, 794); g.lineTo(x1, 794); for (let x = x0; x < x1; x += 26) { g.moveTo(x, 807); g.lineTo(x, 794); } g.stroke();
      });
      out.lamps = []; for (let x = MID - Math.ceil(vw / 420) * 210 + 105; x < x1 + 20; x += 210) out.lamps.push(x);
    }];
  },
};

/* ---------- clouds ---------- */
// five clouds of round puffs on a flat foot: [x, y, r] in a 380 × 163 picture
const PUFFS = [[[92, 112, 30], [146, 84, 46], [206, 68, 56], [264, 94, 40], [304, 116, 26]], [[80, 118, 24], [124, 100, 36], [180, 90, 44], [240, 76, 52], [298, 110, 32]], [[110, 108, 34], [170, 78, 54], [232, 102, 40], [272, 120, 22]], [[66, 120, 22], [110, 104, 34], [164, 92, 42], [222, 100, 38], [272, 88, 40], [318, 118, 24]], [[120, 114, 28], [166, 92, 44], [214, 88, 44], [258, 112, 30]]];
export const artCloud = i => ({ W: 380, H: 163, paint(g, top, base) { const P = PUFFS[i % 5], l = fade(g, 24, 142, top, mix(top, base, .72)), foot = 142, a = P[0], b = P[P.length - 1]; g.beginPath(); for (const [x, y, r] of P) { g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.roundRect(a[0] - a[2] * 1.5, foot - 34, b[0] - a[0] + (a[2] + b[2]) * 1.5, 34, 17); g.fillStyle = l; g.fill();
  g.save(); g.clip(); g.fillStyle = css(mix(top, base, .9), .5); g.beginPath(); for (const [x, y, r] of P) { const q = y + r * .62; g.moveTo(x + r, q); g.arc(x, q, r * .8, 0, 7); } g.rect(0, foot - 22, 380, 30); g.fill(); g.restore(); } });   // its shaded belly, with the same puffs
/** thin high bars, repeating sideways */
export const artLayer = () => ({ W: 512, H: 160, paint(g, top) { for (let i = 0; i < 9; i++) { const x = rnd(i, 1) * 512, y = 16 + rnd(i, 2) * 128, w = 60 + rnd(i, 3) * 130; g.fillStyle = css(top, .3 + rnd(i, 4) * .3); for (const d of [-512, 0, 512]) { g.beginPath(); g.roundRect(x + d - w / 2, y, w, 5, 2.5); g.fill(); } } } });
