// Holidays and seasons: the figures that stand on the cards, walk over them or wear the house mark, and the branches and webs in
// the corners of the screen (fest-cards.js places them; some are in the live landscapes too, fest-land.js).
// Each one is drawn around its own foot at x,y. k = 1 is about 50 high. sh: the light, (colour, up) => colour; t: seconds.
import { clamp, smooth, lerp, mix, rnd } from "./land-kit.js";
import { css, ell } from "./land-life.js";
import * as T from "./fest-things.js";
const { sin, cos, wrap, mul, W3, TAU, glow, screen } = T;
export const plain = c => c;

const PATHS = new Map(), path = d => { let p = PATHS.get(d); if (!p) PATHS.set(d, p = new Path2D(d)); return p; };
/** draws f around x,y at size k (flip: facing left). f gets: F fills a path, L strokes one, E an ellipse, each in the light */
function fig(g, sh, x, y, k, f, flip) {
  g.save(); g.translate(x, y); g.scale(flip ? -k : k, k); g.lineCap = g.lineJoin = "round"; const C = (c, u = .6) => css(sh(c, u));
  f({ C, F(c, d, u) { g.fillStyle = C(c, u); g.fill(path(d)); }, L(c, w, d, u) { g.strokeStyle = C(c, u); g.lineWidth = w; g.stroke(path(d)); }, E(c, x, y, a, b = a, r = 0, u) { g.fillStyle = C(c, u); ell(g, x, y, a, b, r); } });
  g.restore();
}
const shade = (g, w) => { g.fillStyle = "rgba(10,12,20,.22)"; ell(g, 0, 0, w, w * .13); };   // literal: drawn scene
/** legs that walk: [where on the body, its phase]; p: the step */
function legs(g, c, L, top, w, p, stride, lift = 4) {
  g.strokeStyle = c; g.lineWidth = w;
  for (const [x, q] of L) { const a = (p + q) * TAU, f = x + cos(a) * stride, u = -Math.max(0, sin(a)) * lift; g.beginPath(); g.moveTo(x, top); g.quadraticCurveTo(x + cos(a) * stride * .3 + 1.5, top * .5, f, u - w / 2); g.stroke(); }
}

/* ---------- Halloween ---------- */
const FUR = [42, 36, 56], FUR2 = [74, 64, 94], EYE = [210, 230, 90];
export function cat(g, sh, t, x, y, k, flip) {
  fig(g, sh, x, y, k, ({ F, E, C }) => {
    shade(g, 17); const w = sin(t * 1.1) * 5; g.strokeStyle = C(FUR2); g.lineWidth = 4.6; g.beginPath(); g.moveTo(9, -3); g.bezierCurveTo(24, -2, 24 + w * .4, -16, 19 + w, -25 + Math.abs(w) * .3); g.stroke();
    F(FUR2, "M-10 0C-14 -15 -8 -25 -3 -30L7 -30C14 -20 15 -7 12 0Z"); F(FUR, "M-10 0C-14 -15 -8 -25 -3 -30L3 -30C8 -20 8 -7 7 0Z");
    F(FUR, "M-9 -38L-8.4 -51L-1 -44.5ZM3 -44.5L9.8 -51L10.6 -38Z"); E(FUR, .8, -37, 10, 8.6); E([226, 132, 150], -6.2, -45.6, 1, 2.2, -.2); E([226, 132, 150], 7.8, -45.6, 1, 2.2, .2);
    const b = wrap(t, 4.6) < .16 ? .12 : 1, look = clamp(sin(t * .45) * 3, -1, 1) * 1.1; screen(g, () => { glow(g, -3.4, -37.5, 8, EYE, .7); glow(g, 5.2, -37.5, 8, EYE, .7); });
    for (const X of [-3.4, 5.2]) { E([214, 232, 98], X, -37.5, 2.6, 2.9 * b); E([24, 20, 32], X + look, -37.5, .9, 2.3 * b); } E([226, 132, 150], .9, -33.4, 1.1, .8);
  }, flip);
}
export function candle(g, sh, t, x, y, k, h = 22, i = 0) {
  const f = .86 + .1 * sin(t * 9 + i * 3) + .06 * sin(t * 21 + i); screen(g, () => glow(g, x, y - (h + 8) * k, 26 * k, [255, 176, 80], .75 * f));
  fig(g, sh, x, y, k, ({ E, C }) => { shade(g, 7); E([120, 96, 70], 0, -.6, 7, 2); g.fillStyle = C([246, 236, 214]); g.beginPath(); g.roundRect(-4.2, -h, 8.4, h, 1.6); g.fill(); g.fillStyle = C([255, 250, 236], .8); g.beginPath(); g.roundRect(-4.2, -h, 2.6, h * .5, 1.3); g.roundRect(1.4, -h, 2.8, h * .34, 1.3); g.fill(); g.translate(sin(t * 5 + i) * .5, -h); g.scale(1, f); E([255, 170, 60], 0, -6, 2.9, 6); E([255, 240, 180], 0, -4.6, 1.6, 3.6); });
}
/** hanging from a thread, l long */
export function spider(g, t, x, y0, l, k) {
  const y = y0 + l, X = x + sin(t * .9) * l * .03, K = [34, 28, 44]; g.strokeStyle = "rgba(236,238,248,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y0); g.lineTo(X, y); g.stroke();   // literal: drawn scene
  fig(g, plain, X, y, k, ({ C, E }) => {
    g.strokeStyle = C(K); g.lineWidth = 1.5; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const a = -.9 + i * .52, w = sin(t * 5 + i * 1.7 + d) * .8; g.beginPath(); g.moveTo(0, 6); g.lineTo(d * 10, 6 + sin(a) * 9 - 5 + w); g.lineTo(d * 14, 8 + sin(a) * 15 + w); g.stroke(); }
    E(K, 0, 9, 6.4, 7.4); E(K, 0, 1.6, 3.8, 3.6); E([150, 92, 190], 0, 10, 2.2, 3.4); E(W3, -1.5, 1.2, 1.1); E(W3, 1.5, 1.2, 1.1);
  });
}
/** a web in the corner at 0,0, r big, into +x, +y */
export function web(g, r, t) {
  const A = [0, .3, .6, .95, 1.25, 1.57], R = [.95, .86, 1, .82, .92, 1], P = (i, q) => { const a = A[i] + sin(t * .7 + i) * .008 * q; return [cos(a) * r * R[i] * q, sin(a) * r * R[i] * q]; };
  g.strokeStyle = "rgba(232,236,250,.5)"; g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(0, 0); g.lineTo(...P(i, 1.06)); }   // literal: drawn scene
  for (const q of [.2, .36, .52, .68, .84, .98]) for (let i = 0; i < 5; i++) { const a = P(i, q), b = P(i + 1, q), c = P(i, q * .84), d = P(i + 1, q * .84); g.moveTo(...a); g.quadraticCurveTo((c[0] + d[0]) / 2, (c[1] + d[1]) / 2, ...b); } g.stroke();
}
/** seen from afar against the sky: a witch on her broom */
export function witch(g, c, t, x, y, k, flip) {
  g.save(); g.translate(x, y + sin(t * 1.6) * 5); g.scale(flip ? -k : k, k); g.rotate(-.08); g.fillStyle = g.strokeStyle = c; g.lineCap = "round"; g.lineWidth = 2; g.beginPath(); g.moveTo(-34, 6); g.lineTo(34, 2); g.stroke(); g.fill(path("M-30 6L-56 -2L-60 6L-56 14Z")); g.fill(path("M-12 5C-12 -10 -6 -20 4 -20C10 -18 12 -8 16 2L22 12L17 13L9 5Z"));
  g.beginPath(); g.moveTo(-8, -16); g.quadraticCurveTo(-26, -14 + sin(t * 6) * 3, -38, -8 + sin(t * 6 + 1) * 4); g.quadraticCurveTo(-22, -2, -8, 4); g.fill(); ell(g, 7, -25, 5, 5.4); g.fill(path("M-5 -27L18 -29L10 -31L4 -47L0 -30Z")); g.beginPath(); g.moveTo(8, -12); g.lineTo(20, 2); g.stroke(); g.restore();
}
/** the house on the hill, 100 high */
export function haunted(g, sh, t, x, y, k, lit) {
  const on = i => css(mix(sh([70, 60, 90], .4), [255, 190, 86], lit * (sin(t * 1.7 + i * 2.2) > -.88 ? 1 : .2))); if (lit > .2) screen(g, () => glow(g, x, y - 44 * k, 90 * k, [255, 150, 60], .22 * lit));
  fig(g, sh, x, y, k, ({ F, L }) => {
    const W = [62, 52, 80], R = [40, 34, 56]; F(W, "M-34 0L-34 -44L16 -44L16 0ZM12 0L14 -72L36 -72L36 0Z", .4); F(R, "M-41 -42L-30 -68L10 -68L20 -42ZM8 -70L25 -104L42 -70Z", .5); F(W, "M-20 -60L-20 -78L-12 -84L-4 -78L-4 -60Z", .4); F(R, "M-24 -76L-12 -92L0 -76ZM-34 -66L-34 -80L-28 -80L-28 -66Z", .5); L(R, 1.6, "M25 -104L25 -114M20 -110L30 -110", .5); F(R, "M-8 0L-8 -18C-8 -25 4 -25 4 -18L4 0Z", .3);
    [[-25, -32, 9, 14], [7, -34, 7, 12], [20, -58, 9, 14], [20, -30, 9, 14], [-15, -76, 6, 10]].forEach(([a, b, w, h], i) => { g.fillStyle = on(i); g.beginPath(); g.roundRect(a, b, w, h, [w / 2, w / 2, 0, 0]); g.fill(); }); L(W, 1.5, "M-60 0L-60 -13M-52 0L-52 -15M-44 0L-44 -13M-62 -9L-40 -9M44 0L44 -13M52 0L52 -14M60 0L60 -12M42 -9L62 -9", .4);
  });
}
export function grave(g, sh, x, y, k, i) {
  fig(g, sh, x, y, k, ({ F, L }) => { shade(g, 13); g.rotate((i % 3 - 1) * .07); if (i % 2) F([120, 124, 138], "M-4 0L-4 -18L-12 -18L-12 -25L-4 -25L-4 -34L4 -34L4 -25L12 -25L12 -18L4 -18L4 0Z"); else { F([124, 128, 142], "M-11 0L-11 -20C-11 -33 11 -33 11 -20L11 0Z"); F([98, 102, 118], "M6 0L6 -28C12 -24 11 -20 11 0Z"); L([92, 96, 112], 1.6, "M0 -25L0 -13M-4 -21L4 -21"); } });
}

/* ---------- winter and Christmas ---------- */
export function snowman(g, sh, t, x, y, k) {
  const K = [40, 38, 46], RED = [206, 58, 60];
  fig(g, sh, x, y, k, ({ E, F, L }) => {
    shade(g, 17); L([118, 88, 66], 1.8, "M-12 -22L-24 -31L-27 -37M-24 -31L-30 -31M12 -22L24 -29"); E([206, 218, 236], 0, -12, 16, 13); E([246, 249, 254], -1.4, -12.6, 14, 11.6); g.save(); g.translate(0, -23); g.rotate(sin(t * 1.3) * .03); E([206, 218, 236], 0, -9, 11, 10.4); E([248, 250, 255], -1, -9.4, 9.6, 9.2);
    F(RED, "M-10.5 -2.6C-4 1.4 5 1.4 10.5 -2.6L10 2C4 5 -5 5 -10 2Z"); F([178, 44, 50], "M5 1L11 .6L13 12L7.6 13Z"); E(K, -3.4, -11.6, 1.2, 1.4); E(K, 3.6, -11.6, 1.2, 1.4); F([244, 138, 54], "M0 -9.6L9.4 -7.4L0 -6.6Z"); F([44, 42, 54], "M-11 -17.4L11 -17.4L11 -15L-11 -15ZM-6.6 -30L6.6 -30L7 -17L-7 -17Z"); F(RED, "M-6.9 -21L6.9 -21L7 -17.4L-7 -17.4Z"); g.restore(); E(K, 0, -18, 1.3); E(K, 0, -12, 1.3);
  });
}
/** a small bird; c: its back, b: its breast */
export function bird(g, sh, t, x, y, k, c, b, flip, i = 0) {
  fig(g, sh, x, y, k, ({ F, E, L }) => {
    const peck = smooth(.86, 1, sin(t * .7 + i * 2)) * .5, tl = sin(t * 2.2 + i) > .8 ? -2 : 0; L([120, 90, 70], 1.1, "M-1 -4L-1.6 0M2 -4L2.4 0"); F(mul(c, .8), `M-6 -9L-17 ${-6 + tl}L-15 ${-3 + tl}L-5 -5Z`); E(c, 0, -9, 8, 6.4, -.25); E(b, 2.6, -7.4, 5.4, 5); F(mul(c, .76), "M-6 -11C0 -14 4 -9 0 -5C-4 -4 -7 -6 -6 -11Z");
    g.translate(5, -15); g.rotate(peck); E(c, 0, 0, 5, 4.8); E(mix(b, W3, .3), 1.8, 1.4, 2.8, 2.4); F([236, 168, 70], "M4.2 -.8L8.6 .8L4.2 2Z"); E([28, 24, 28], 2, -.8, .9);
  }, flip);
}

/* ---------- New Year ---------- */
export function flute(g, sh, t, x, y, k, tilt = 0, i = 0) {
  fig(g, sh, x, y, k, ({ F, E, L }) => {
    g.rotate(tilt); F([226, 234, 244], "M-7 0C-4 -2.4 -1 -2 -1 -5L-1 -18L1 -18L1 -5C1 -2 4 -2.4 7 0Z"); g.globalAlpha = .5; F([232, 240, 250], "M-6.4 -46C-7.4 -30 -6 -20 0 -18C6 -20 7.4 -30 6.4 -46Z"); g.globalAlpha = 1; F([250, 206, 98], "M-6.6 -39C-7 -28 -5 -20.4 0 -19.4C5 -20.4 7 -28 6.6 -39Z"); E([255, 244, 206], 0, -39, 6.5, 1.5);
    for (let j = 0; j < 6; j++) { const u = wrap(t * .7 + j / 6 + i * .3, 1); E([255, 250, 226], sin(j * 2.4) * 3 * (.4 + u), -22 - u * 16, .8); } L(W3, 1.1, "M4.6 -42C5 -34 4.6 -29 3.6 -25");
  });
}
export function bottle(g, sh, t, x, y, k) {
  fig(g, sh, x, y, k, ({ F, E, C }) => {
    const u = wrap(t / 9, 1); shade(g, 12); g.rotate(.16); F([46, 92, 68], "M-9 0L-9 -26C-9 -34 -4 -36 -3.6 -42L-3.6 -52L3.6 -52L3.6 -42C4 -36 9 -34 9 -26L9 0Z"); F([34, 72, 54], "M4 0L4 -28C4 -36 1 -38 1 -44L3.6 -44C4 -36 9 -34 9 -26L9 0Z"); F([244, 200, 92], "M-4 -54L4 -54L4.4 -40L-4.4 -40Z"); F([250, 242, 222], "M-9 -22L9 -22L9 -9L-9 -9Z"); g.fillStyle = C([226, 168, 60]); T.star(g, 0, -15.5, 4.4);
    if (u < .16) { const v = u / .16; E([214, 178, 130], 2 + v * 40, -56 - v * 46 + v * v * 40, 3, 3.6, v * 9); }   // the cork
    if (u < .5) for (let i = 0; i < 16; i++) { const v = wrap(u * 7 + i / 16, 1), a = -1.57 + (rnd(i, 3) - .5) * 1.1; g.globalAlpha = (1 - v) * (1 - u * 2); E([255, 248, 224], cos(a) * v * 34, -54 + sin(a) * v * 30 + v * v * 26, 2.4 - v); } g.globalAlpha = 1;
  });
}
/** it shows the real time */
export function clock(g, sh, d, x, y, k) {
  const INK = [60, 54, 66], G = [214, 160, 66], TOP = [206, 58, 60];
  fig(g, sh, x, y, k, ({ E, L, C }) => {
    shade(g, 16); L([170, 120, 50], 3.4, "M-11 -4L-15 0M11 -4L15 0"); E(G, -12, -43, 5.4); E(G, 12, -43, 5.4); E([234, 184, 84], 0, -25, 22); E([252, 248, 238], 0, -25, 18.4); g.translate(0, -25); g.strokeStyle = C([90, 80, 84]);
    for (let i = 0; i < 12; i++) { g.lineWidth = i % 3 ? 1 : 2; g.beginPath(); const a = i * TAU / 12; g.moveTo(cos(a) * 16.4, sin(a) * 16.4); g.lineTo(cos(a) * 14, sin(a) * 14); g.stroke(); }
    const m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() + m / 60, hand = (a, l, w, c) => { g.strokeStyle = C(c); g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.lineTo(sin(a) * l, -cos(a) * l); g.stroke(); }; hand(h * TAU / 12, 8.4, 3, INK); hand(m * TAU / 60, 13, 2.2, INK); hand(d.getSeconds() * TAU / 60, 13.6, .9, TOP); E(TOP, 0, 0, 1.8);
  });
}
export function partyHat(g, sh, x, y, k, i = 0, tilt = 0) {
  fig(g, sh, x, y, k, ({ E, C }) => {
    g.rotate(tilt); g.save(); g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(0, 5, 13, 0); g.lineTo(0, -36); g.closePath(); g.fillStyle = C([[92, 120, 206], [226, 92, 124], [70, 160, 136]][i % 3]); g.fill(); g.clip(); g.strokeStyle = C([252, 222, 130]); g.lineWidth = 4; for (let j = 0; j < 5; j++) { g.beginPath(); g.moveTo(-16, -2 - j * 10); g.lineTo(16, -11 - j * 10); g.stroke(); }
    g.globalAlpha = .16; T.poly(g, "#141020", [4, 4], [13, 0], [0, -36]); g.restore(); E([255, 246, 214], 0, -36, 4.6); E([252, 222, 130], -1.4, -37, 1.8);   // literal: drawn scene
  });
}

/* ---------- Valentine's Day ---------- */
export function teddy(g, sh, t, x, y, k) {
  const B = [186, 132, 88], D = [160, 108, 70], M = [232, 196, 156], K = [50, 38, 36];
  fig(g, sh, x, y, k, ({ E, C }) => {
    shade(g, 17); E(D, -11, -4, 7, 5.4); E(D, 11, -4, 7, 5.4); E(M, -12.4, -4, 3.6, 3.2); E(M, 12.4, -4, 3.6, 3.2); E(B, 0, -14, 12.6, 13); E(D, -8.6, -42, 4.8); E(D, 8.6, -42, 4.8); E(M, -8.6, -41.4, 2.6); E(M, 8.6, -41.4, 2.6); E(B, 0, -33, 12, 10.8); E(M, 0, -29.6, 5.6, 4.4); E(K, 0, -31.4, 2, 1.5); E(K, -5, -35, 1.4); E(K, 5, -35, 1.4);
    const b = 1 + .05 * Math.max(0, sin(t * 3.4)); g.save(); g.translate(0, -14); g.scale(b, b); g.fillStyle = C([222, 66, 92]); T.heart(g, 0, 0, 10); E([246, 140, 158], -4.4, -4, 2, 2.8, .4); g.restore(); E(D, -10.6, -15, 4.6, 6.4, -.7); E(D, 10.6, -15, 4.6, 6.4, .7);
  });
}
export function lovebirds(g, sh, t, x, y, k) {
  const a = Math.max(0, sin(t * .8)) * 3; bird(g, sh, 0, x - (15 - a) * k, y, k * 1.15, [232, 120, 142], [252, 214, 214]); bird(g, sh, 0, x + (15 - a) * k, y, k * 1.15, [112, 158, 206], [236, 240, 246], true);
  for (let i = 0; i < 3; i++) { const u = wrap(t / 4 + i / 3, 1); g.globalAlpha = smooth(0, .2, u) * (1 - u); g.fillStyle = css(sh([238, 92, 116])); T.heart(g, x + sin(u * 6 + i * 2) * 5 * k, y - (24 + u * 34) * k, (2.4 + u * 3) * k); } g.globalAlpha = 1;
}
export function letter(g, sh, x, y, k, tilt = -.12) {
  fig(g, sh, x, y, k, ({ F, L, C }) => { g.rotate(tilt); F([252, 244, 236], "M-17 0L-17 -23L17 -23L17 0Z"); F([236, 220, 212], "M-17 0L0 -13L17 0Z"); F([246, 232, 224], "M-17 -23L0 -9L17 -23Z"); L([214, 190, 184], .9, "M-17 -23L0 -9L17 -23"); g.fillStyle = C([222, 66, 92]); T.heart(g, 0, -10.6, 5.4); });
}
/** balloons tied to what they stand on, hearts or round ones: [dx, how high, size, colour] */
export function tied(g, sh, t, x, y, k, L, heart) {
  L.forEach(([dx, h, s, c], i) => {
    const X = x + (dx + sin(t * .9 + i * 1.9) * 2.6) * k, Y = y - (h + sin(t * 1.3 + i) * 1.4) * k; g.strokeStyle = css(sh([240, 234, 230], .7), .7); g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * .2 * k, y - h * .4 * k, X, Y + s * k); g.stroke(); g.fillStyle = css(sh(c, .7));
    if (heart) T.heart(g, X, Y, s * k); else { ell(g, X, Y, s * .86 * k, s * k); T.poly(g, css(sh(c, .7)), [X - 2 * k, Y + (s + 2.4) * k], [X, Y + (s - 1) * k], [X + 2 * k, Y + (s + 2.4) * k]); } g.fillStyle = css(sh(mix(c, W3, .55), .9), .75); ell(g, X - s * .36 * k, Y - s * .34 * k, s * .15 * k, s * .28 * k, .4);
  });
}

/* ---------- Easter and spring ---------- */
/** a rabbit facing right. up: how high it is in its hop (0 – 1), then it stretches */
export function rabbit(g, sh, t, x, y, k, up = 0, flip, c = [204, 172, 142]) {
  const D = mul(c, .84), L = mix(c, W3, .6), tw = sin(t * 1.9) > .9 ? .14 : 0, e = up * .5;
  fig(g, sh, x, y, k, ({ E }) => {
    shade(g, 15 * (1 - up * .4)); g.translate(0, -up * 15); g.rotate(-.19 * sin(up * Math.PI)); E(L, -15.5, -9, 4.6, 4.6); E(D, 9, -3 + up * 2, 5 + up * 4, 2.6, -up * .4); E(c, -3, -12, 13.6, 10.8 - up * 1.6, -.14); E(D, -7, -8.4, 8, 7.6); E(D, -6 - up * 8, -2 + up * 2, 8, 2.7, up * .5);
    g.save(); g.translate(10, -24); E(D, -5 - e * 5, -13 + e * 4, 3, 10.4, -.42 - e - tw); E(c, -.6 - e * 5, -14 + e * 3, 3.2, 11, -.1 - e); E([238, 178, 176], -.4 - e * 5, -13.4 + e * 3, 1.5, 7.6, -.1 - e); E(c, 1, -1, 8.4, 7.4); E(L, 5, 1.6, 4, 3.4); E([48, 38, 40], 4, -2.4, 1.4, 1.7); E([232, 132, 140], 9, .2, 1.2, .9); g.restore(); E(L, 4, -9, 4.6, 6, .3);
  }, flip);
}
/** a chick in its egg; i: the colour of the shell */
export function chick(g, sh, t, x, y, k, i = 0) {
  const A = [[168, 206, 226], [240, 178, 190], [186, 214, 162]][i % 3], K = [40, 34, 34], u = smooth(-.5, .1, sin(t * .9 + i * 2)) * (1 - .06 * Math.abs(sin(t * 7)));
  fig(g, sh, x, y, k, ({ E, F }) => {
    shade(g, 12); g.save(); g.translate(0, (1 - u) * 13); E([250, 212, 96], 0, -20, 9.4, 9); E([252, 226, 130], -1.4, -22, 6.6, 5.6); E(K, -3.2, -22.4, 1.2, 1.5); E(K, 3.6, -22.4, 1.2, 1.5); F([240, 140, 54], "M-2.2 -19.6L.2 -17L2.6 -19.6Z"); F(A, "M-8 -27L-4.6 -24L-1.6 -27.4L1.6 -24L5 -27.4L8 -26C8 -35 4 -39 0 -39C-4 -39 -8 -35 -8 -27Z"); g.restore();
    F(A, "M-11 -13L-7.4 -17L-3.6 -13L0 -17L3.6 -13L7.4 -17L11 -13C12 -4 7 0 0 0C-7 0 -12 -4 -11 -13Z"); g.globalAlpha = .12; F([30, 24, 50], "M4 -13.4L7.4 -17L11 -13C12 -4 7 0 0 0C5 -3 6 -8 4 -13.4Z"); g.globalAlpha = 1; for (const [a, b] of [[-5, -8], [0, -5], [4, -9]]) E([255, 252, 244], a, b, 1.3);
  });
}
export function basket(g, sh, x, y, k) {
  fig(g, sh, x, y, k, ({ L, F }) => { shade(g, 21); L([146, 100, 62], 2.6, "M-17 -14C-16 -46 16 -46 17 -14"); [[-10, 3], [10, 1], [0, 0], [-4, 5], [5, 2]].forEach(([dx, i], j) => T.egg(g, sh, dx, -10 + (j > 2 ? 3 : 0), 6.4, i)); F([186, 134, 84], "M-20 -16L20 -16L15 0L-15 0Z"); F([156, 108, 66], "M-21 -18L21 -18L20.4 -13.6L-20.4 -13.6Z"); L([156, 108, 66], 1.2, "M-12 -13L-9.6 0M-4 -13L-3.4 0M4 -13L3.4 0M12 -13L9.6 0M-18 -7L18 -7"); });
}
export function lamb(g, sh, t, x, y, k, flip, i = 0) {
  const W = [248, 246, 240], D = [78, 68, 72], gr = smooth(-.2, .4, sin(t * .35 + i * 2)), j = Math.max(0, sin(t * .5 + i * 3) - .93) * 60 * Math.abs(sin(t * 5));
  fig(g, sh, x, y, k, ({ E, L }) => { shade(g, 18); g.translate(0, -j); L(D, 2.8, "M-9 -10L-9.6 0M-4 -10L-4 0M6 -10L6.4 0M11 -10L11.6 0"); for (const [a, b, r] of [[-11, -17, 7], [-4, -21, 8], [5, -21, 8], [11, -17, 7], [0, -14, 9]]) E(W, a, b, r, r * .9); g.translate(16, lerp(-24, -9, gr)); g.rotate(gr * .5); E(D, -5, -2, 4.4, 1.9, -.5); E(D, 1, 0, 5.4, 4.4, .25); E(W, -2.4, -4, 4, 3); E(W3, 2, -1, 1); }, flip);
}

/* ---------- King's Day and Sinterklaas ---------- */
export function crown(g, sh, x, y, k, tilt = 0, c = [246, 178, 52]) {
  const G = [250, 226, 140], B = [62, 108, 180];
  fig(g, sh, x, y, k, ({ F, E }) => { g.rotate(tilt); F(c, "M-17 0L-20 -20L-10.4 -11.4L0 -27L10.4 -11.4L20 -20L17 0Z"); F(mul(c, .84), "M6 0L10.4 -11.4L20 -20L17 0Z"); F(mul(c, .78), "M-17 0L17 0L17.8 -5.6L-17.8 -5.6Z"); E(G, 0, -28, 2.8); E(G, -20, -21.4, 2.4); E(G, 20, -21.4, 2.4); E([206, 56, 58], 0, -9.6, 2.8, 3.4); E(B, -9.4, -8, 1.9, 2.3); E(B, 9.4, -8, 1.9, 2.3); });
}
/** the orange one, with a flag */
export function tompouce(g, sh, t, x, y, k) {
  const P = [222, 168, 100]; fig(g, sh, x, y, k, ({ F, L }) => { shade(g, 25); F(P, "M-23 0L23 0L23 -4.4L-23 -4.4Z"); F([252, 240, 200], "M-22 -4L22 -4L22 -17L-22 -17Z"); F([236, 220, 172], "M-22 -4L22 -4L22 -7L-22 -7Z"); F(P, "M-23 -16.6L23 -16.6L23 -20.6L-23 -20.6Z"); F([246, 136, 42], "M-23 -20L-23 -25C-23 -27 -21 -27.4 -19 -27.4L19 -27.4C21 -27.4 23 -27 23 -25L23 -20C21 -17.6 19 -20 16 -20C13 -20 12 -16.6 9 -18C6 -20 4 -20 0 -20C-4 -20 -6 -17 -9 -18.4C-12 -20 -14 -20 -17 -20C-20 -20 -21 -18 -23 -20Z"); L([255, 206, 150], 1.4, "M-18 -25L10 -25"); });
  T.dutchFlag(g, sh, t, x, y - 27 * k, 26 * k, .34 * k);
}
/** people in orange on their way; p: how far they walked */
export function parade(g, sh, t, x, y, k, p) {
  const SKIN = [[238, 204, 176], [178, 128, 96], [222, 182, 150], [120, 84, 66]], O = [[244, 130, 36], [250, 158, 70], [232, 106, 30]];
  for (let i = 0; i < 6; i++) fig(g, sh, x - i * 25 * k, y, k * [1, .84, 1.04, .66, 1, .92][i], ({ E, F, C }) => {
    const q = p / 26 + i * .37, b = -Math.abs(sin(q * TAU)) * 1.6, c = O[i % 3]; shade(g, 8); legs(g, C([60, 78, 118]), [[-2, 0], [2, .5]], -17, 4.2, q, 6, 3); g.translate(0, b);
    F(c, "M-6.4 -15L-5.4 -33C-4 -36 4 -36 5.4 -33L6.4 -15Z"); E(SKIN[i % 4], 0, -40, 5, 5.4); if (i % 2) F(O[(i + 1) % 3], "M-6 -42C-6 -50 6 -50 6 -42L9 -41L-6 -41Z"); else crown(g, sh, 0, -43.6, .34);
    if (i === 2) { E([206, 60, 62], 8, -22, 9, 9); E([250, 244, 232], 8, -22, 6.6, 7.4); }   // the drum
    g.strokeStyle = C(mul(c, .86)); g.lineWidth = 3.4; g.beginPath(); if (i === 0 || i === 4) { g.moveTo(3, -31); g.lineTo(10, -36); g.stroke(); T.dutchFlag(g, sh, t + i, 10, -30, 28, .42); } else { g.moveTo(0, -30); g.lineTo(i === 2 ? 8 : cos(q * TAU) * 6, (i === 2 ? -27 : -19) + (i === 2 ? sin(t * 14) * 2 : 0)); g.stroke(); }
  });
}
/** Sinterklaas on his white horse, going right; p: how far they went */
export function saint(g, sh, t, x, y, k, p) {
  const H1 = [244, 243, 246], H2 = [206, 208, 220], R = [196, 40, 46], R2 = [160, 30, 40], G = [240, 194, 86], A = [250, 248, 242];
  fig(g, sh, x, y, k, ({ F, E, L, C }) => {
    const q = p / 46, b = -Math.abs(sin(q * TAU)) * 1.4; shade(g, 34); legs(g, C(H2), [[-17, .5], [15, .25]], -25, 4.6, q, 9, 6); g.save(); g.translate(0, b); g.strokeStyle = C([226, 226, 234]); g.lineWidth = 5; g.beginPath(); g.moveTo(-25, -33); g.bezierCurveTo(-37, -32, -33 + sin(t * 2) * 2, -18, -38 + sin(t * 2) * 3, -10); g.stroke(); g.restore(); legs(g, C(H1), [[-21, 0], [19, .75]], -25, 5.2, q, 9, 6); g.translate(0, b);
    F(H1, "M-27 -31C-27 -41 -14 -41 0 -38C10 -37 15 -42 19 -51L24 -61C27 -66 33 -65 36 -60L44 -50C46 -46 42 -43 38 -45L32 -48C31 -38 29 -29 21 -25C10 -21 -12 -22 -21 -23C-27 -24 -27 -27 -27 -31Z"); F(H2, "M-21 -23C-12 -22 10 -21 21 -25C18 -22 8 -19 -2 -19C-10 -19 -16 -20 -21 -23Z"); F(H1, "M26 -62L25 -70L31 -64Z"); F([222, 222, 232], "M27 -66C18 -62 16 -50 10 -40C16 -42 22 -50 25 -58Z"); E([44, 40, 52], 33, -56, 1.5, 1.7); E([196, 180, 186], 43, -48, 1.1); L([150, 60, 50], 1.5, "M36 -60L33 -49M34 -51L8 -44"); F([206, 160, 70], "M-13 -39C-6 -36 4 -36 9 -38L10 -27C2 -25 -8 -25 -14 -27Z"); F(R, "M-13 -39C-6 -36 4 -36 9 -38L9.6 -30C2 -28 -8 -28 -13.6 -30Z");
    F(R2, "M-5 -67C-17 -60 -24 -42 -30 -27C-20 -22 -10 -26 -4 -32Z"); F(A, "M-5 -38L-3 -64L5 -64L9 -38L8 -18L2 -18L0 -36Z"); F(R, "M-4 -67C-13 -58 -15 -44 -17 -30C-9 -28 -4 -32 -2 -40L0 -64Z"); L(G, 1.3, "M0 -64L-2 -40C-4 -32 -9 -28 -17 -30"); F([54, 46, 56], "M2 -19L8 -19L12 -14L3 -14Z"); L(A, 5, "M3 -57L13 -50"); E(W3, 14.6, -49.4, 2.8); L(G, 2, "M16 -24L16 -84C16 -93 27 -92 26 -85C25 -80 19 -82 21 -86");
    E([240, 206, 180], 2, -71, 5.6, 6); F([252, 252, 254], "M-4 -72C-5 -58 2 -51 5 -51C9 -56 9 -66 7.6 -70C4 -67 0 -67 -4 -72Z"); E([50, 42, 48], 4.6, -73, .9); T.mitre(g, 1.4, -86, 9, C(R), C(G));
  });
}
/** a letter of chocolate */
export function choc(g, sh, x, y, k, ch) {
  fig(g, sh, x, y, k, ({ C }) => { shade(g, 14); g.font = "900 44px 'Hanken Grotesk','Arial Black',sans-serif"; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineWidth = 5; g.strokeStyle = C([84, 50, 34]); g.strokeText(ch, 1.6, -1.6); g.fillStyle = C([122, 74, 48]); g.fillText(ch, 0, -2.6); g.strokeStyle = C([160, 108, 74]); g.lineWidth = 1; g.strokeText(ch, -.6, -3.2); });
}

/* ---------- summer and autumn ---------- */
export function parasol(g, sh, t, x, y, k) {
  const A = [[238, 92, 82], [252, 244, 228]], X = i => -cos(i / 6 * Math.PI) * 34;
  fig(g, sh, x, y, k, ({ L, E, C }) => { shade(g, 24); g.rotate(.1 + sin(t * .8) * .012); L([236, 226, 206], 2.6, "M0 0L0 -54"); for (let i = 0; i < 6; i++) { const a = X(i), b = X(i + 1); g.fillStyle = C(A[i % 2]); g.beginPath(); g.moveTo(0, -62); g.quadraticCurveTo(a * .82, -60, a, -38); g.quadraticCurveTo((a + b) / 2, -34, b, -38); g.quadraticCurveTo(b * .82, -60, 0, -62); g.fill(); } E([236, 226, 206], 0, -63, 2.2); });
}
export function ball(g, sh, t, x, y, k) {
  fig(g, sh, x, y, k, ({ E, C }) => { shade(g, 10); g.translate(0, -11); g.rotate(sin(t * .7) * .3); [[250, 246, 236], [238, 92, 82], [250, 246, 236], [64, 146, 196], [250, 246, 236], [250, 196, 72]].forEach((c, i) => { g.fillStyle = C(c); g.beginPath(); g.moveTo(-2, -3); g.arc(0, 0, 11, i * TAU / 6, (i + 1) * TAU / 6); g.fill(); }); E(W3, -2, -3, 2.2); });
}
export function hedgehog(g, sh, t, x, y, k, p, flip) {
  const D = [112, 84, 66], K = [36, 30, 32];
  fig(g, sh, x, y, k, ({ E, C, F }) => {
    shade(g, 18); legs(g, C(D), [[-8, 0], [8, .5], [-4, .5], [11, 0]], -5, 3, p / 9, 3, 1.6); F([206, 172, 138], "M4 -2C4 -14 14 -16 18 -11L27 -5C26 -1 12 -1 4 -2Z"); g.fillStyle = C([104, 82, 70]); g.beginPath(); for (let i = 0; i <= 26; i++) { const a = -Math.PI * (i / 26), r = i % 2 ? 1.2 : .98; g.lineTo(-3 + cos(a) * 17 * r, -3 + sin(a) * 18 * r); } g.lineTo(-19, -2); g.fill();
    g.strokeStyle = C([150, 124, 104]); g.lineWidth = 1.1; g.beginPath(); for (let i = 0; i < 26; i++) { const a = -Math.PI * (.08 + .84 * rnd(i, 2)), r = .25 + .65 * rnd(i, 3), X = -3 + cos(a) * 16 * r, Y = -3 + sin(a) * 17 * r; g.moveTo(X, Y); g.lineTo(X + cos(a) * 4.4 - 1, Y + sin(a) * 4.4); } g.stroke(); E(D, 9, -12, 2.8, 3.2); E(K, 17.6, -8.6, 1.3); E(K, 27, -5.4, 1.9, 1.7); T.bit(g, "leaf", -8, -21, 4.6, .5, 1, sh, 1);
  }, flip);
}
