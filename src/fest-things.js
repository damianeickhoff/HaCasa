// Holidays and seasons: the small and bigger things themselves, each drawn around its own foot or middle (fest-land.js places them).
// sh = the light of the moment, (colour, up, side) => colour, so everything sits in the same light as the landscape.
import { clamp, smooth, lerp, mix, rnd, canvas } from "./land-kit.js";
import { css, ell, limb } from "./land-life.js";
export const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, wrap = (v, n) => ((v % n) + n) % n, mul = (c, k) => c.map(v => v * k), W3 = [255, 255, 255];
export const BULB = [[255, 96, 78], [255, 196, 84], [108, 206, 120], [96, 168, 255], [255, 140, 200]], WARM = [255, 206, 128];

const SPR = new Map();
export function glow(g, x, y, r, c, a = 1) {
  const k = c.join(); let s = SPR.get(k);
  if (!s) { s = canvas(64, 64); const q = s.getContext("2d"), l = q.createRadialGradient(32, 32, 0, 32, 32, 32); l.addColorStop(0, css(mix(c, W3, .7))); l.addColorStop(.12, css(c, .95)); l.addColorStop(.3, css(c, .34)); l.addColorStop(.62, css(c, .09)); l.addColorStop(1, css(c, 0)); q.fillStyle = l; q.fillRect(0, 0, 64, 64); SPR.set(k, s); }
  const o = g.globalAlpha; g.globalAlpha = clamp(o * a); g.drawImage(s, x - r, y - r, r * 2, r * 2); g.globalAlpha = o;
}
export const screen = (g, f) => { g.globalCompositeOperation = "screen"; f(); g.globalCompositeOperation = "source-over"; };
export const poly = (g, c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
export function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r * .95); g.bezierCurveTo(x - r * 1.5, y - r * .05, x - r * .9, y - r * 1.15, x, y - r * .38); g.bezierCurveTo(x + r * .9, y - r * 1.15, x + r * 1.5, y - r * .05, x, y + r * .95); g.fill(); }
export function star(g, x, y, r, n = 5, q = .45) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const b = -Math.PI / 2 + i * Math.PI / n, k = i % 2 ? r * q : r; g.lineTo(x + cos(b) * k, y + sin(b) * k); } g.closePath(); g.fill(); }
/** face: 0 none, 1 grinning, 2 surprised; lit: how bright the candle is */
export function pumpkin(g, sh, x, y, r, lit, face = 1, t = 0, seed = 0, aura = 1) {
  const h = r * .8, cy = y - h * .95, fl = .86 + .09 * sin(t * 8 + seed * 3) + .05 * sin(t * 19 + seed), hot = v => mix(sh(v, .5), [255, 132, 34], lit * .42 * fl);
  if (lit > .1) aura && screen(g, () => { g.save(); g.translate(x, y); g.scale(1, .3); glow(g, 0, 0, r * 5.2, [255, 140, 44], .5 * lit * fl); g.restore(); glow(g, x, cy, r * 3.4, [255, 130, 40], .3 * lit * fl); });
  else { g.globalAlpha = .22; g.fillStyle = "#10140f"; ell(g, x, y, r * 1.1, r * .16); g.globalAlpha = 1; }   // literal: drawn scene
  for (const [dx, w, k] of [[-.62, .5, .78], [.62, .5, .74], [-.34, .56, .92], [.34, .56, .88], [0, .52, 1.04]]) { g.fillStyle = css(mul(hot([226, 118, 40]), k)); ell(g, x + dx * r, cy, w * r, h * (1 - Math.abs(dx) * .16)); }
  g.strokeStyle = css(sh([104, 118, 62], .4)); g.lineWidth = r * .2; g.lineCap = "round"; g.beginPath(); g.moveTo(x, cy - h * .92); g.quadraticCurveTo(x + r * .02, cy - h * 1.3, x + r * .24, cy - h * 1.42); g.stroke();
  if (!face) return; const c = lit > .1 ? css(mix([255, 190, 70], [255, 236, 150], clamp(fl - .6))) : css(mul(hot([120, 54, 24]), .8)), p = (...q) => poly(g, c, ...q.map(([a, b]) => [x + a * r, cy + b * h]));
  if (face === 2) { g.fillStyle = c; ell(g, x - .36 * r, cy - .24 * h, r * .13, h * .2); ell(g, x + .36 * r, cy - .24 * h, r * .13, h * .2); ell(g, x, cy + .34 * h, r * .2, h * .22); }
  else { p([-.54, -.06], [-.3, -.48], [-.14, -.06]); p([.54, -.06], [.3, -.48], [.14, -.06]); p([-.08, .14], [0, -.02], [.08, .14]); p([-.66, .2], [-.4, .34], [-.28, .22], [-.14, .4], [0, .28], [.14, .4], [.28, .22], [.4, .34], [.66, .2], [.4, .62], [.2, .56], [.1, .7], [-.1, .7], [-.2, .56], [-.4, .62]); }
}
/** f: -1 (wings down) … 1 (up) */
export function bat(g, x, y, r, f, c) {
  const u = -f * r * .55; g.fillStyle = c;
  for (const d of [1, -1]) { g.beginPath(); g.moveTo(x, y - r * .16); g.quadraticCurveTo(x + d * r * .45, y + u * .9 - r * .3, x + d * r * 1.15, y + u); g.quadraticCurveTo(x + d * r * .92, y + u * .6 + r * .1, x + d * r * .82, y + u * .55 + r * .28); g.quadraticCurveTo(x + d * r * .62, y + u * .3 + r * .06, x + d * r * .46, y + u * .2 + r * .32); g.quadraticCurveTo(x + d * r * .3, y + r * .1, x, y + r * .3); g.closePath(); g.fill(); }
  ell(g, x, y, r * .15, r * .28); poly(g, c, [x - r * .14, y - r * .18], [x - r * .12, y - r * .42], [x, y - r * .22], [x + r * .12, y - r * .42], [x + r * .14, y - r * .18]);
}
export function egg(g, sh, x, y, r, i) {
  const A = [[240, 178, 190], [168, 206, 226], [250, 222, 136], [186, 214, 162], [208, 184, 226], [246, 190, 146]], a = A[i % 6], b = i % 3 ? [255, 252, 244] : A[(i + 2) % 6], S = (c, up) => css(sh(c, up));
  g.save(); g.translate(x, y); g.rotate((rnd(i, 3) - .5) * .7); g.fillStyle = S(a, .75); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 1.15, 0, -r * .95, -r * 2.5, 0, -r * 2.6); g.bezierCurveTo(r * .95, -r * 2.5, r * 1.15, 0, 0, 0); g.fill(); g.clip(); g.strokeStyle = g.fillStyle = S(b, .9); g.lineWidth = r * .22;
  if (i % 3 === 0) for (const k of [.7, 1.35, 2]) { g.beginPath(); for (let j = -4; j <= 4; j++) g.lineTo(j * r * .28, -r * k + (j % 2 ? r * .16 : -r * .12)); g.stroke(); }
  else if (i % 3 === 1) for (let j = 0; j < 12; j++) ell(g, (j % 4 - 1.5) * r * .52 + (Math.floor(j / 4) % 2) * r * .26, -r * (.5 + Math.floor(j / 4) * .72), r * .13, r * .13);
  else for (const k of [.8, 1.3, 1.8]) { g.beginPath(); g.moveTo(-r * 1.2, -r * k); g.lineTo(r * 1.2, -r * k); g.stroke(); }
  g.globalAlpha = .12; g.fillStyle = "#2a2438"; ell(g, r * .75, -r * .9, r * .6, r * 1.7); g.restore();   // literal: drawn scene
}
export function gift(g, sh, x, y, w, h, c, b) {
  const S = (v, u) => css(sh(v, u)); g.fillStyle = S(c, .4); g.fillRect(x - w / 2, y - h, w, h); g.fillStyle = S(mul(c, .84), .3); g.fillRect(x + w * .22, y - h, w * .28, h); g.fillStyle = S(c, .9); g.fillRect(x - w * .54, y - h * 1.02, w * 1.08, h * .2); g.fillStyle = S(b, .8); g.fillRect(x - w * .08, y - h * 1.02, w * .16, h * 1.02);
  for (const d of [-1, 1]) { g.save(); g.translate(x + d * w * .15, y - h * 1.12); g.rotate(d * -.5); ell(g, 0, 0, w * .17, w * .09); g.restore(); }
}
const PRESENT = [[198, 60, 62], [78, 130, 108], [64, 112, 164], [234, 182, 84]];
export const gifts = (g, sh, x, y, k) => [[-58, 28, 22], [-30, 20, 30], [32, 32, 20], [62, 22, 26]].forEach(([dx, w, h], i) => gift(g, sh, x + dx * k, y + 5, w * k, h * k, PRESENT[i], [252, 240, 214]));
export function flower(g, sh, x, y, k, kind, sway) {
  const S = (v, u = .6) => css(sh(v, u)), h = { tulip: 15, daffodil: 14, crocus: 7, poppy: 15, sunflower: 34, daisy: 11 }[kind] * k, X = x + sway * h * .12, Y = y - h;
  g.strokeStyle = S([104, 142, 82], .5); g.lineWidth = Math.max(.8, 1.2 * k); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x, y - h * .6, X, Y); g.stroke();
  if (kind === "sunflower") { g.fillStyle = S([112, 150, 84]); ell(g, x + 5 * k, y - h * .4, 6 * k, 2.4 * k); ell(g, x - 5 * k, y - h * .55, 6 * k, 2.4 * k); g.fillStyle = S([246, 194, 62], .8); star(g, X, Y, 8.4 * k, 11, .62); g.fillStyle = S([112, 72, 44]); ell(g, X, Y, 4 * k, 4 * k); return; }
  if (kind === "daffodil") { g.fillStyle = S([250, 228, 120], .9); star(g, X, Y, 5 * k, 6, .55); g.fillStyle = S([242, 164, 58], .8); ell(g, X, Y, 1.9 * k, 1.9 * k); return; }
  if (kind === "daisy") { g.fillStyle = S([252, 250, 244], .9); star(g, X, Y, 4 * k, 8, .6); g.fillStyle = S([244, 198, 84], .8); ell(g, X, Y, 1.4 * k, 1.4 * k); return; }
  g.fillStyle = S(kind === "poppy" ? [222, 78, 58] : kind === "crocus" ? [158, 122, 200] : [242, 124, 40], .75); g.beginPath(); g.moveTo(X, Y + 5 * k); g.bezierCurveTo(X - 5.4 * k, Y + 4 * k, X - 4.6 * k, Y - 3 * k, X - 3.4 * k, Y - 5 * k); g.lineTo(X - 1.5 * k, Y - 2.4 * k); g.lineTo(X, Y - 5.6 * k); g.lineTo(X + 1.5 * k, Y - 2.4 * k); g.lineTo(X + 3.4 * k, Y - 5 * k); g.bezierCurveTo(X + 4.6 * k, Y - 3 * k, X + 5.4 * k, Y + 4 * k, X, Y + 5 * k); g.fill();
}
export function mushroom(g, sh, x, y, k) { g.fillStyle = css(sh([238, 228, 208], .6)); g.beginPath(); g.roundRect(x - 2.4 * k, y - 9 * k, 4.8 * k, 9.6 * k, 2 * k); g.fill(); g.fillStyle = css(sh([200, 66, 48], .75)); g.beginPath(); g.ellipse(x, y - 8 * k, 8 * k, 7.4 * k, 0, Math.PI, TAU); g.fill(); g.fillStyle = css(sh([250, 244, 234], .9)); for (const [a, b] of [[-4, -10.5], [.6, -13], [4.4, -10]]) ell(g, x + a * k, y + b * k, 1.2 * k, 1.1 * k); }

/** one falling thing, q big */
export function bit(g, kind, x, y, q, a, i, sh, turn) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(1, kind === "flake" ? 1 : .5 + .5 * Math.abs(turn)); const S = c => css(sh(c, .7));
  if (kind === "petal" || kind === "rose") { g.fillStyle = S((kind === "rose" ? [[214, 66, 88], [232, 104, 122], [190, 48, 72]] : [[248, 190, 204], [240, 164, 184], [255, 226, 232]])[i % 3]); g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(-q * .2, -q * .95, q, -q * .16); g.quadraticCurveTo(q * .72, 0, q, q * .16); g.quadraticCurveTo(-q * .2, q * .95, -q, 0); g.fill(); }
  else if (kind === "leaf") { const c = [[214, 112, 48], [226, 162, 62], [184, 74, 44], [160, 128, 62]][i % 4]; g.fillStyle = S(c); g.beginPath(); g.moveTo(-q * 1.3, 0); g.quadraticCurveTo(-q * .2, -q * .95, q * 1.2, 0); g.quadraticCurveTo(-q * .2, q * .95, -q * 1.3, 0); g.fill(); g.strokeStyle = S(mul(c, .72)); g.lineWidth = q * .12; g.beginPath(); g.moveTo(-q * 1.7, 0); g.lineTo(q * .9, 0); g.stroke(); }
  else if (kind === "heart") { g.fillStyle = S([[226, 84, 106], [240, 140, 156], [250, 190, 198]][i % 3]); heart(g, 0, 0, q); }
  else if (kind === "orange" || kind === "gold") { const C = kind === "gold" ? [[250, 208, 106], [255, 236, 180], [222, 168, 70]] : [[244, 130, 36], [250, 160, 64], [244, 130, 36], [206, 60, 56], [250, 250, 248], [60, 92, 164]]; g.fillStyle = S(C[i % C.length]); g.fillRect(-q * .9, -q * .5, q * 1.8, q); }
  else if (kind === "fluff") { g.strokeStyle = css(sh([255, 255, 250], .9), .9); g.lineWidth = q * .12; g.beginPath(); for (let j = 0; j < 7; j++) { const b = -Math.PI * (.1 + j * .133); g.moveTo(0, 0); g.lineTo(cos(b) * q, sin(b) * q); } g.moveTo(0, 0); g.lineTo(0, q * 1.1); g.stroke(); }
  else { g.fillStyle = css(sh([252, 253, 255], .95), .9); ell(g, 0, 0, q * .6, q * .6); }
  g.restore();
}
/** a line from a to b that hangs by sag, with n things on it: draw(x, y, angle, i) */
export function hang(g, a, b, sag, n, draw, col, t = 0) {
  const P = u => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + sag * 4 * u * (1 - u) + sin(t * 1.3 + u * 7) * sag * .04]; g.strokeStyle = col; g.lineWidth = 1.3; g.lineCap = "round"; g.beginPath(); for (let i = 0; i <= 24; i++) g.lineTo(...P(i / 24)); g.stroke();
  for (let i = 0; i < n; i++) { const u = (i + .5) / n, [x, y] = P(u), [x2, y2] = P(u + .01); draw(x, y, Math.atan2(y2 - y, x2 - x), i); }
}
export const pennant = (g, x, y, a, w, h, c) => { g.save(); g.translate(x, y); g.rotate(a); poly(g, c, [-w / 2, 0], [w / 2, 0], [0, h]); g.restore(); };

/** a pole at x,y, h high, with the Dutch flag and an orange streamer */
export function dutchFlag(g, sh, t, x, y, h, k, wimpel) {
  const S = (c, u = .5) => css(sh(c, u)), w = 62 * k, f = 12 * k, top = y - h; g.strokeStyle = S([226, 224, 218]); g.lineWidth = 3.2 * k; g.lineCap = "round"; g.beginPath(); g.moveTo(x, y); g.lineTo(x, top); g.stroke(); g.fillStyle = S([236, 190, 84], .9); ell(g, x, top - 2 * k, 3.2 * k, 3.2 * k);
  [[192, 52, 54], [248, 248, 246], [44, 74, 146]].forEach((c, j) => { g.fillStyle = S(c, .6); g.beginPath(); const Y = u => sin(u * 5 - t * 3.4) * 3.4 * k * u + u * 5 * k; for (let i = 0; i <= 14; i++) g.lineTo(x + w * i / 14, top + 10 * k + j * f + Y(i / 14)); for (let i = 14; i >= 0; i--) g.lineTo(x + w * i / 14, top + 10 * k + (j + 1) * f + .6 + Y(i / 14)); g.fill(); });
  if (wimpel) { g.fillStyle = S([244, 128, 34], .8); g.beginPath(); const Y = u => sin(u * 8 - t * 4) * 5 * k * u + u * 10 * k; for (let i = 0; i <= 18; i++) g.lineTo(x + w * 1.75 * i / 18, top + k + Y(i / 18)); for (let i = 18; i >= 0; i--) g.lineTo(x + w * 1.75 * i / 18, top + lerp(8, 2, i / 18) * k + Y(i / 18)); g.fill(); }
}
/** lights spiralling up a conifer (x, y, h high, w wide); bend(u): how far it leans at height u */
export function baubles(g, sh, t, x, y, h, w, n, dark, bend = () => 0) {
  for (let i = 0; i < n; i++) { const u = .12 + .8 * (i / n), a = i * 2.39, c = cos(a); if (c < -.35) continue; const X = x + bend(u) + sin(a) * h * w * (1 - u) * .92, Y = y - h * u + c * h * .02, k = BULB[i % 5], tw = .65 + .35 * sin(t * (1.2 + rnd(i, 4)) + i * 2.1); if (dark > .15) screen(g, () => glow(g, X, Y, h * .05 + 3, k, dark * tw)); g.fillStyle = css(mix(k, W3, .35 * dark)); ell(g, X, Y, h * .0058 + .7, h * .0058 + .7); }
}
/** the star on top, lit from within in the dark */
export const starCol = (sh, dark) => mix(sh([250, 208, 98], .9), [255, 228, 146], clamp(dark));
/** a decorated tree on a card, the shape of the pines in the landscapes */
export function xtree(g, sh, t, x, y, h, dark) {
  const S = (c, u = .5) => css(sh(c, u)); g.fillStyle = S([98, 76, 60]); g.fillRect(x - h * .035, y - h * .1, h * .07, h * .1);
  for (const [b, q, w] of [[.08, .36, .285], [.25, .36, .24], [.43, .33, .188], [.62, .35, .128]]) for (const d of [-1, 1]) { g.fillStyle = S(mul([62, 104, 86], (d > 0 ? .84 : 1.04) * (1 + b * .3)), .5); g.beginPath(); g.moveTo(x, y - h * Math.min(1, b + q)); g.lineTo(x + d * h * w, y - h * b); g.quadraticCurveTo(x + d * h * w * .5, y - h * b + h * .03, x, y - h * b + h * .016); g.fill(); }
  baubles(g, sh, t, x, y, h, .28, 40, dark); screen(g, () => glow(g, x, y - h * 1.02, h * .22, [255, 214, 120], .8 * dark)); g.fillStyle = css(starCol(sh, dark)); star(g, x, y - h * 1.02, h * .055);
}
/** the branches of the tree that shows the season: [x, y, r, x2, y2, r2, depth] */
const BRANCH = new Map();
function branches(h) {
  const key = Math.round(h); if (BRANCH.has(key)) return BRANCH.get(key); const L = [];
  const grow = (px, py, a, len, r, d) => { a = clamp(a, -Math.PI / 2 - 1.2, -Math.PI / 2 + 1.2); const nx = px + cos(a) * len, ny = py + sin(a) * len, n = L.length; L.push([px, py, r, nx, ny, r * .66, d]); if (d < 5) for (const [j, q] of [[-1, .46 + .25 * rnd(d * 7 + n, 2)], [1, .4 + .3 * rnd(d * 5 + n, 3)], ...(d < 2 ? [[0, .06]] : [])]) grow(nx, ny, a + (j || 1) * q * (j ? 1 : .5), len * (.7 + .1 * rnd(n, 4)), r * .66, d + 1); };
  grow(0, 0, -Math.PI / 2, h * .25, h * .026, 0); BRANCH.set(key, L); return L;
}
/** that tree, its foot at 0,0, h high (season: 0 winter … 3 autumn); returns its branches */
export function broad(g, sh, h, season) {
  const S = (c, u = .5, s = 0) => css(sh(c, u, s)), L = branches(h);
  g.fillStyle = S([112, 88, 72], .4);
  for (const [x1, y1, r1, x2, y2, r2, d] of L) if (season === 0 || d < 4) limb(g, x1, y1, Math.max(.5, r1), x2, y2, Math.max(.4, r2));
  if (season) {
    const C = [null, [246, 190, 206], [112, 156, 92], [222, 132, 58]][season], tips = L.filter(l => l[6] >= 2 && l[6] <= 4); g.fillStyle = S(mul(C, .84), .45, -.2); ell(g, 0, -h * .56, h * .25, h * .17); ell(g, 0, -h * .68, h * .2, h * .15);
    for (const [pass, k, r, dy] of [[0, .8, .078, .03], [1, .98, .066, 0], [2, 1.12, .042, -.035]]) tips.forEach((l, i) => {
      if (pass === 2 && i % 2) return; const c = season === 3 ? mix(C, [[232, 176, 70], [196, 84, 50]][i % 2], rnd(i, 5) * .7) : season === 1 ? mix(C, [255, 232, 236], rnd(i, 6) * .6) : C;
      g.fillStyle = S(mul(c, k), .5 + pass * .15, -.2); ell(g, l[3], l[4] + dy * h, h * r * (.8 + rnd(i, 7) * .5), h * r * (.72 + rnd(i, 8) * .4)); });
  }
  return L;
}
export function robin(g, sh, x, y, k) {
  const S = c => css(sh(c, .6)), body = S([128, 108, 92]); g.fillStyle = body; ell(g, x, y, 6 * k, 5 * k); ell(g, x + 4 * k, y - 4.4 * k, 3.5 * k, 3.4 * k); poly(g, body, [x - 4 * k, y - k], [x - 12 * k, y + 2 * k], [x - 4 * k, y + 2.4 * k]); g.fillStyle = S([222, 98, 52]); ell(g, x + 4 * k, y - k, 3.6 * k, 4 * k);
  g.fillStyle = "#1d1a18"; ell(g, x + 5 * k, y - 5.2 * k, .7 * k, .7 * k); poly(g, "#3a3028", [x + 7 * k, y - 5 * k], [x + 10 * k, y - 4.2 * k], [x + 7 * k, y - 3.6 * k]);   // literal: drawn scene
}
export function butterfly(g, sh, t, i, x, y, k) { const f = Math.abs(sin(t * 8 + i * 2)); g.fillStyle = css(sh([[250, 250, 244], [246, 180, 70], [138, 176, 226]][i % 3], .9)); for (const d of [-1, 1]) { g.beginPath(); g.ellipse(x + d * 2.6 * k * f, y - 1.6 * k, 2.9 * k * f + .3, 3.2 * k, d * .5, 0, TAU); g.ellipse(x + d * 2 * k * f, y + 2 * k, 2 * k * f + .3, 2.2 * k, 0, 0, TAU); g.fill(); } g.fillStyle = "#3a332c"; ell(g, x, y, .6 * k, 2.8 * k); }   // literal: drawn scene
export function ghost(g, t, x, y, k, a) {
  g.save(); g.globalAlpha = a * .86; g.translate(x, y + sin(t * 1.1) * 4); g.scale(k, k); screen(g, () => glow(g, 0, -34, 80, [170, 190, 240], .4)); g.fillStyle = "rgb(226,230,246)"; g.beginPath(); g.moveTo(-20, 0); g.bezierCurveTo(-22, -30, -20, -62, 0, -62); g.bezierCurveTo(20, -62, 22, -30, 20, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo(20 - i * 10 - 5, -9 + sin(t * 3 + i) * 2, 20 - (i + 1) * 10, 0); g.fill();   // literal: drawn scene
  g.fillStyle = "rgb(44,44,72)"; ell(g, -6, -42, 2.8, 4.2); ell(g, 7, -42, 2.8, 4.2); ell(g, .6, -31, 3, 3.8); g.restore();   // literal: drawn scene
}
export function firework(g, t, { x0, vw }, n, big, light) {
  let flash = 0; g.globalCompositeOperation = "screen"; const COL = [[255, 206, 110], [255, 120, 100], [130, 190, 255], [170, 240, 160], [240, 150, 235], [255, 240, 220]];
  for (let i = 0; i < n; i++) {
    const T = 3.1 + rnd(i, 1) * 1.5, q = t / T + rnd(i, 2), m = Math.floor(q), u = q - m, x = x0 + vw * (.08 + .84 * rnd(m * 13 + i, 3)), y = 110 + rnd(m * 7 + i, 4) * 230, R = big * (.7 + rnd(m + i, 5) * .7), c = COL[Math.floor(rnd(m * 3 + i, 6) * 6)];
    if (u < .26) { const k = u / .26, e = 1 - (1 - k) ** 2; for (let j = 0; j < 7; j++) glow(g, x + sin(j) * 1.5, lerp(600, y, e) + j * 9, 5 - j * .5, [255, 214, 150], (1 - j / 7) * .8); continue; }
    const v = (u - .26) / .74, o = .14 + .86 * (1 - (1 - v) ** 3), a = (1 - v) ** .85 * smooth(0, .06, v); flash = Math.max(flash, (1 - v) ** 6); glow(g, x, y, R * 1.6, c, .2 * (1 - v) ** 4);
    for (let ring = 0; ring < 2 + (m + i) % 2; ring++) for (let j = 0; j < 26; j++) { const b = j / 26 * TAU + ring * .12, r = R * o * (1 - ring * .3), X = x + cos(b) * r, Y = y + sin(b) * r + 46 * v * v, tw = v > .5 ? .5 + .5 * sin(t * 22 + j * 5) : 1; g.strokeStyle = css(c, a * .9); g.lineWidth = 2.3; g.beginPath(); g.moveTo(x + cos(b) * r * .82, y + sin(b) * r * .82 + 38 * v * v); g.lineTo(X, Y); g.stroke(); glow(g, X, Y, 8, ring % 2 ? [255, 244, 214] : c, a * tw); }
  }
  if (light && flash > .05) { g.globalAlpha = flash * .1; g.fillStyle = "rgb(255,220,180)"; g.fillRect(x0, 0, vw, 900); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over";   // literal: drawn scene
}
export function heartBalloon(g, sh, t, x, y, k, lit) {
  const S = (c, u = .6) => css(sh(c, u)); g.save(); g.translate(x, y + sin(t * .5) * 5); g.scale(k, k); if (lit > .2) screen(g, () => glow(g, 0, 0, 120, [255, 120, 120], lit * .5));
  g.fillStyle = S(mix([222, 76, 98], [255, 140, 120], lit * .5)); heart(g, 0, 0, 50); g.save(); g.beginPath(); g.moveTo(0, 47.5); g.bezierCurveTo(-75, -2.5, -45, -57.5, 0, -19); g.bezierCurveTo(45, -57.5, 75, -2.5, 0, 47.5); g.clip(); g.fillStyle = S(mix([246, 168, 176], [255, 200, 180], lit * .5), .8); ell(g, -26, -6, 11, 46); g.fillStyle = S([190, 54, 80], .3); ell(g, 44, 4, 18, 50); g.restore();
  g.strokeStyle = S([96, 76, 66]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-5, 43); g.lineTo(-6, 66); g.moveTo(5, 43); g.lineTo(6, 66); g.stroke(); g.fillStyle = S([158, 112, 74]); g.beginPath(); g.roundRect(-8, 65, 16, 12, 2.5); g.fill(); g.restore();
}
export function balloon(g, sh, x, y, k, c, t) {
  g.strokeStyle = css(sh([120, 110, 100], .5), .7); g.lineWidth = .9; g.beginPath(); g.moveTo(x, y + 13 * k); g.quadraticCurveTo(x + sin(t * 2) * 5, y + 26 * k, x, y + 42 * k); g.stroke(); const s = css(sh(c, .7)); g.fillStyle = s; ell(g, x, y, 10 * k, 12.5 * k); poly(g, s, [x - 2.4 * k, y + 14.6 * k], [x, y + 11 * k], [x + 2.4 * k, y + 14.6 * k]); g.fillStyle = css(sh(mix(c, W3, .5), .9), .7); ell(g, x - 3.6 * k, y - 4.6 * k, 2.1 * k, 3.6 * k);
}
/** the steamboat of Sinterklaas, 250 long, its water line at 0 */
export function steamer(g, sh, t, dark) {
  const S = (c, u = .5, s = 0) => css(sh(c, u, s)), win = dark > .2 ? css(mix(sh([90, 110, 130]), [255, 214, 140], dark)) : S([70, 92, 112]), red = S([190, 44, 46], .6);
  for (let i = 0; i < 13; i++) { const u = wrap(t * .075 + i / 13, 1); g.globalAlpha = (1 - u) * smooth(0, .08, u) * .55; g.fillStyle = S([232, 232, 236], .9); ell(g, 4 - u * u * 120 + sin(u * 9 + i) * 4, -96 - u * 76, 6 + u * 20, 5 + u * 14); } g.globalAlpha = 1;
  g.fillStyle = S([196, 62, 54]); g.fillRect(-6, -92, 20, 40); g.fillStyle = S([250, 248, 244], .7); g.fillRect(-6, -84, 20, 8); g.fillStyle = S([52, 48, 54]); g.fillRect(-8, -97, 24, 8);
  g.fillStyle = S([246, 240, 226], .6); g.fillRect(-62, -52, 112, 28); g.fillRect(-40, -70, 44, 20); g.fillStyle = S([178, 60, 52], .8); g.fillRect(-67, -56, 122, 5); g.fillRect(-45, -74, 54, 5); g.fillStyle = win; for (let i = 0; i < 6; i++) { g.beginPath(); g.roundRect(-55 + i * 17.5, -45, 10, 11, 2); g.fill(); } for (let i = 0; i < 3; i++) g.fillRect(-35 + i * 13, -65, 8, 9);
  [[60, 16, 15, 0], [74, 13, 20, 0], [88, 18, 13, 0], [66, 12, 12, -15], [86, 14, 12, -14]].forEach(([x, w, h, dy], i) => gift(g, sh, x, -22 + dy, w, h, [...PRESENT, [150, 96, 168]][i], [252, 240, 210]));
  g.fillStyle = S([44, 54, 78], .25); g.beginPath(); g.moveTo(-124, -30); g.quadraticCurveTo(-60, -22, 60, -22); g.quadraticCurveTo(104, -24, 130, -38); g.quadraticCurveTo(120, -8, 96, 3); g.lineTo(-98, 3); g.quadraticCurveTo(-118, -8, -124, -30); g.fill(); g.fillStyle = S([196, 62, 54], .3); g.beginPath(); g.moveTo(-117, -8); g.lineTo(112, -8); g.quadraticCurveTo(106, 0, 96, 3); g.lineTo(-98, 3); g.quadraticCurveTo(-111, -2, -117, -8); g.fill();
  g.strokeStyle = S([240, 206, 120], .8); g.lineWidth = 2.2; g.beginPath(); g.moveTo(-122, -27); g.quadraticCurveTo(-60, -19, 60, -19); g.quadraticCurveTo(102, -21, 127, -35); g.stroke(); g.fillStyle = win; for (let i = 0; i < 8; i++) ell(g, -84 + i * 22, -12.5, 2.9, 2.9);
  // the good saint on the foredeck, with his staff
  const x = 112, y = -30; g.fillStyle = S([248, 244, 238], .8); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x - 5, y - 24); g.lineTo(x + 5, y - 24); g.lineTo(x + 8, y); g.fill(); g.fillStyle = red; for (const d of [-1, 1]) { g.beginPath(); g.moveTo(x + d * 12, y); g.quadraticCurveTo(x + d * 10, y - 22, x + d * 3, y - 27); g.lineTo(x + d * 2.4, y); g.fill(); }
  g.fillStyle = S([240, 208, 182], .7); ell(g, x, y - 31, 4.4, 4.8); g.fillStyle = S([252, 252, 252], .9); g.beginPath(); g.moveTo(x - 5, y - 31); g.quadraticCurveTo(x, y - 12, x + 5, y - 31); g.quadraticCurveTo(x, y - 27, x - 5, y - 31); g.fill(); mitre(g, x, y - 43, 7.6, red, S([240, 196, 90], .9));
  g.strokeStyle = S([240, 196, 90], .9); g.lineWidth = 1.7; g.beginPath(); g.moveTo(x + 13, y + 2); g.lineTo(x + 13, y - 46); g.bezierCurveTo(x + 13, y - 58, x + 25, y - 56, x + 22, y - 48); g.bezierCurveTo(x + 20, y - 44, x + 16, y - 47, x + 18, y - 50); g.stroke();
  g.strokeStyle = S([110, 86, 66]); g.lineWidth = 2; g.beginPath(); g.moveTo(-104, -28); g.lineTo(-104, -94); g.stroke(); hang(g, [-104, -92], [-6, -92], 12, 8, (X, Y, a, i) => pennant(g, X, Y, a, 9, 10, S([[206, 62, 58], [246, 200, 90], [64, 118, 168]][i % 3], .8)), S([110, 100, 90]), t);
  [[192, 52, 54], [248, 248, 246], [44, 74, 146]].forEach((c, j) => { const Y = i => sin(i * .8 - t * 4) * i * .4; g.fillStyle = S(c, .6); g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(-104 - i * 4.5, -92 + j * 6 + Y(i)); for (let i = 6; i >= 0; i--) g.lineTo(-104 - i * 4.5, -85.8 + j * 6 + Y(i)); g.fill(); });
}
export function mitre(g, x, y, r, red, gold) { g.fillStyle = red; g.beginPath(); g.moveTo(x - r * .72, y + r); g.quadraticCurveTo(x - r * 1.1, y - r * .1, x, y - r * 1.15); g.quadraticCurveTo(x + r * 1.1, y - r * .1, x + r * .72, y + r); g.fill(); g.fillStyle = gold; g.fillRect(x - r * .76, y + r * .68, r * 1.52, r * .3); g.fillRect(x - r * .11, y - r * .9, r * .22, r * 1.6); }
/** a shoe with a carrot for the horse */
export function shoe(g, sh, x, y, k) {
  const S = (c, u = .5) => css(sh(c, u)); g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = S([112, 152, 84]); g.lineWidth = 2; g.lineCap = "round"; g.beginPath(); for (const d of [-5, 0, 5]) { g.moveTo(-12, -30); g.quadraticCurveTo(-13 + d, -42, -16 + d * 1.6, -48); } g.stroke(); poly(g, S([238, 126, 46], .7), [-17, -32], [-7, -32], [-8, -10], [-12, -8]);
  g.fillStyle = S([232, 178, 74], .7); g.beginPath(); g.moveTo(-24, -20); g.quadraticCurveTo(-14, -14, -2, -19); g.quadraticCurveTo(10, -17, 22, -14); g.quadraticCurveTo(32, -14, 34, -22); g.quadraticCurveTo(40, -8, 26, -1); g.lineTo(-20, 0); g.quadraticCurveTo(-28, -6, -24, -20); g.fill(); g.fillStyle = S([206, 66, 52], .6); ell(g, 17, -8, 3.4, 3.4); g.fillStyle = S([250, 240, 216], .7); ell(g, 17, -8, 1.4, 1.4); g.restore();
}
export function sack(g, sh, x, y, k) { g.fillStyle = css(sh([160, 122, 84], .5)); g.beginPath(); g.moveTo(x - 26 * k, y); g.bezierCurveTo(x - 40 * k, y - 40 * k, x - 14 * k, y - 46 * k, x - 8 * k, y - 58 * k); g.lineTo(x + 8 * k, y - 58 * k); g.bezierCurveTo(x + 14 * k, y - 46 * k, x + 40 * k, y - 40 * k, x + 26 * k, y); g.fill(); g.strokeStyle = css(sh([206, 62, 58], .7)); g.lineWidth = 3 * k; g.beginPath(); g.moveTo(x - 10 * k, y - 50 * k); g.lineTo(x + 10 * k, y - 50 * k); g.stroke(); PRESENT.forEach((c, i) => gift(g, sh, x + (46 + i * 26) * k, y + (i % 2) * 5, (21 + i % 3 * 5) * k, (17 + (i * 7) % 12) * k, c, [252, 240, 210])); }
export function sleigh(g, c, t, x, y, k, up) {
  g.save(); g.translate(x, y); g.rotate(up); g.scale(k, k); g.fillStyle = g.strokeStyle = c; g.lineCap = "round";
  const deer = (dx, i) => { const r = sin(t * 7 + i) * 5; g.save(); g.translate(dx, sin(t * 3 + i) * 2); ell(g, 0, 0, 12, 5); limb(g, 9, -2, 3, 15, -11, 2); ell(g, 18, -13, 4.4, 2.6); g.lineWidth = 1.3; g.beginPath(); g.moveTo(15, -15); g.lineTo(12, -23); g.moveTo(13.4, -19); g.lineTo(17, -23); g.moveTo(15, -15); g.lineTo(18, -22); g.stroke(); g.lineWidth = 1.9; g.beginPath(); g.moveTo(8, 3); g.lineTo(14 + r, 12); g.moveTo(5, 3); g.lineTo(8 - r, 13); g.moveTo(-8, 3); g.lineTo(-13 + r, 12); g.moveTo(-6, 3); g.lineTo(-9 - r, 13); g.stroke(); g.restore(); };
  for (let i = 0; i < 4; i++) deer(40 + i * 34, i * 1.7); g.lineWidth = .9; g.beginPath(); g.moveTo(-18, -8); g.quadraticCurveTo(60, -2, 150, -3); g.stroke(); g.beginPath(); g.moveTo(-52, -16); g.quadraticCurveTo(-46, 6, -22, 6); g.lineTo(0, 6); g.quadraticCurveTo(10, 4, 8, -8); g.lineTo(0, -4); g.lineTo(-30, -4); g.quadraticCurveTo(-42, -6, -44, -20); g.fill(); g.lineWidth = 2; g.beginPath(); g.moveTo(-50, 13); g.lineTo(8, 13); g.quadraticCurveTo(18, 12, 16, 4); g.stroke(); ell(g, -16, -12, 8, 10); ell(g, -13, -24, 5, 5); poly(g, c, [-18, -26], [-9, -27], [-20, -37]); ell(g, -36, -14, 11, 12); g.restore();
}
/** a little boat full of people in orange */
export function partyBoat(g, sh, t, i) {
  const one = () => { g.fillStyle = css(sh([70, 88, 120], .3)); g.beginPath(); g.moveTo(-44, -12); g.lineTo(48, -13); g.quadraticCurveTo(38, 3, 26, 3); g.lineTo(-36, 3); g.quadraticCurveTo(-44, -2, -44, -12); g.fill(); g.fillStyle = css(sh([244, 130, 36], .7)); g.fillRect(-44, -14.5, 92, 4); for (let j = 0; j < 6; j++) { const a = -30 + j * 12; g.fillStyle = css(sh([[244, 130, 36], [250, 158, 70]][j % 2], .6)); g.beginPath(); g.roundRect(a - 4.2, -27, 8.4, 14, 3); g.fill(); g.fillStyle = css(sh([[238, 204, 176], [178, 128, 96], [222, 182, 150]][(i + j) % 3], .7)); ell(g, a, -31, 3.6, 3.9); if (j % 2) { g.fillStyle = css(sh([244, 130, 36], .9)); g.beginPath(); g.ellipse(a, -33, 4.4, 2.9, 0, Math.PI, TAU); g.fill(); } } };
  g.save(); g.globalAlpha = .26; g.scale(1, -.7); one(); g.restore(); one(); dutchFlag(g, sh, t + i, -42, -12, 44, .42, 1);
}
