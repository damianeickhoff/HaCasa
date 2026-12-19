// Holidays and seasons: what lies along the top of a card, the branches in the corners of the screen, and what the house mark wears
// (fest-cards.js places the first two, fest.js the third). The colours stand as they are: this is on the page, not in a landscape.
import { clamp, lerp, mix, rnd } from "./land-kit.js";
import { css, ell } from "./land-life.js";
import * as T from "./fest-things.js";
import { plain, partyHat, crown } from "./fest-figures.js";
const { sin, cos, wrap, mul, W3, TAU } = T;

/* ---------- along the top of a card, 0 – w wide, the flat part of its edge at y = 0 ---------- */
/** the top edge of a card whose corners are l and r round. y(x): how far down it is at x, a(x): its slope there, w, l, r */
export function edgeOf(w, l, r) {
  const at = x => x < l ? [l, l - x, -1] : x > w - r ? [r, x - w + r, 1] : null;
  return { w, l, r, y: x => { const c = at(x); return c ? c[0] - Math.sqrt(Math.max(0, c[0] ** 2 - c[1] ** 2)) : 0; }, a: x => { const c = at(x); return c ? c[2] * Math.asin(clamp(c[1] / c[0])) : 0; } };
}
/** snow: a layer along that edge, round the corners and thinner there, with drips over the card */
export function snowcap(g, { w, l, r }, seed) {
  const A = 1.08, P = [], arc = (R, x, side) => { const n = Math.ceil(R / 2.5) + 2, L = []; for (let j = 0; j < n; j++) { const a = A * (1 - j / n); L.push([x - side * R * sin(a), R - R * cos(a), -side * sin(a), -cos(a)]); } return L; };
  P.push(...arc(l, l, 1)); for (let x = l; x < w - r; x += 3) P.push([x, 0, 0, -1]); P.push(...arc(r, w - r, -1).reverse());
  let s = 0; const S = P.map((p, i) => s += i ? Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), cell = s / Math.max(4, Math.round(s / 24));
  const O = P.map((p, i) => { const u = S[i], e = Math.sqrt(clamp(Math.min(u, s - u) / 26)); return [p, (8.6 + 2.6 * sin(u * .05 + seed * 2) + 1.6 * sin(u * .13 + seed)) * e, (1.6 + (3 + 7 * rnd(Math.floor(u / cell), seed)) * sin(wrap(u / cell, 1) * Math.PI) ** .8) * Math.min(e, p[3] ** 2)]; });
  const shape = () => { g.beginPath(); for (const [p, t] of O) g.lineTo(p[0] + p[2] * t, p[1] + p[3] * t); for (const [p, , d] of O.toReversed()) g.lineTo(p[0] - p[2] * d, p[1] - p[3] * d); g.closePath(); };
  g.save(); g.shadowColor = "rgba(20,30,60,.3)"; g.shadowBlur = 5; g.shadowOffsetY = 2; g.fillStyle = "rgb(214,226,244)"; shape(); g.fill(); g.restore();   // literal: drawn scene
  g.save(); shape(); g.clip(); g.translate(0, -3); g.fillStyle = "rgb(252,253,255)"; shape(); g.fill(); g.restore();   // literal: drawn scene
}
/** small things lying on it: leaves, confetti, petals, spiced nuts */
export function litter(g, e, seed, kind, n = 1) {
  const a = Math.max(5, e.l * .34), b = e.w - Math.max(5, e.r * .34); for (let i = 0, m = Math.round(e.w / 15 * n); i < m; i++) {
    const x = a + rnd(i, seed) * (b - a); g.save(); g.translate(x, e.y(x) + 1 - rnd(i, seed + 1) * 2.4); g.rotate(e.a(x)); if (kind === "nut") { g.fillStyle = css([[156, 100, 58], [178, 120, 72]][i % 2]); ell(g, 0, -1, 3.4, 2.6); } else T.bit(g, kind, 0, 0, 3.6 + rnd(i, seed + 2) * 1.4, (rnd(i, seed + 3) - .5) * 1.6, i, plain, .7); g.restore();
  }
}
export function grass(g, e, seed, kinds) {
  const { w } = e, n = Math.round(w / 2.6), a = Math.max(3, e.l * .2), b = w - Math.max(3, e.r * .2); g.lineCap = "round"; g.lineWidth = 1.7;
  for (const [c, q, o] of [[[70, 118, 70], 1, 0], [[104, 156, 84], .86, 1], [[146, 188, 102], .62, 2]]) { g.strokeStyle = css(c); g.beginPath(); for (let i = o; i < n; i += 2) { const x = a + rnd(i, seed) * (b - a), y = e.y(x) + 1.4, v = e.a(x), h = (5 + rnd(i, seed + 1) * 9) * q * (.6 + .8 * Math.abs(sin(x * .021 + seed))), d = (rnd(i, seed + 2) - .5) * 9; g.moveTo(x, y); g.quadraticCurveTo(x + sin(v) * h * .5, y - h * .6, x + d + sin(v) * h * .8, y - h * (.5 + .5 * cos(v))); } g.stroke(); }
  for (let i = 0, m = Math.round(w / 34); i < m; i++) { const x = clamp(10 + (Math.floor(rnd(i, seed + 4) * 4) / 4 + rnd(i, seed + 5) * .2) * (w - 20), e.l * .7, w - e.r * .7); T.flower(g, plain, x, e.y(x) + 1, 1.15 + rnd(i, seed + 6) * .5, kinds[i % kinds.length], (rnd(i, seed + 7) - .5) * 2.2); }
}

/* ---------- the corners of the screen: from the corner at 0,0 along the top (+x) and down the side (+y) ---------- */
const LEAVES = { 2: [[104, 160, 84], [134, 184, 98], [78, 134, 76]], 3: [[220, 116, 48], [232, 168, 64], [192, 78, 46], [172, 132, 62]] };
const ARMS = [[[-10, -14], [120, 2], [268, 22]], [[-14, -10], [4, 80], [34, 196]], [[-12, -12], [56, 40], [108, 62]]];
const onArm = ([a, b, c], u) => [0, 1].map(i => (1 - u) ** 2 * a[i] + 2 * u * (1 - u) * b[i] + u * u * c[i]);
/** a branch of the season: blossom, green, autumn leaves, or bare with berries and snow */
export function bough(g, season, seed = 0) {
  const tw = []; g.lineCap = "round"; ARMS.forEach((A, n) => {
    g.strokeStyle = css(season === 0 ? [112, 100, 104] : [104, 78, 62]); for (let i = 0; i < 16; i++) { g.lineWidth = lerp(n === 2 ? 5 : 8, 1.6, i / 16); g.beginPath(); g.moveTo(...onArm(A, i / 16)); g.lineTo(...onArm(A, (i + 1) / 16)); g.stroke(); }
    const m = [13, 10, 6][n]; g.lineWidth = 1.8; for (let i = 2; i <= m; i++) { const u = i / m, [x, y] = onArm(A, u), [X, Y] = onArm(A, Math.min(1.02, u + .02)), j = i + n * 20, a = Math.atan2(Y - y, X - x) + (i % 2 ? 1 : -1) * (.5 + rnd(j, seed) * .5), l = 13 + rnd(j, seed + 1) * 17, mx = x + cos(a) * l * .5, my = y + sin(a) * l * .5; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(mx, my - 2, x + cos(a) * l, y + sin(a) * l); g.stroke(); tw.push([x + cos(a) * l, y + sin(a) * l, a, j], [mx, my, a, j + 50], [x, y, a, j + 80]); }
  });
  if (season === 0) { g.strokeStyle = css([246, 250, 255]); for (const [n, A] of ARMS.entries()) for (let i = 0; i < 40; i++) { if (rnd(i + n * 50, seed + 9) < .22) continue; const p = onArm(A, i / 40), q = onArm(A, (i + 1) / 40), h = lerp(n === 2 ? 2 : 3.4, .6, i / 40); g.lineWidth = lerp(n === 2 ? 3.4 : 4.8, 1.8, i / 40); g.beginPath(); g.moveTo(p[0], p[1] - h); g.lineTo(q[0], q[1] - h); g.stroke(); } g.lineWidth = 1.5; for (const [x, y, a, i] of tw) if (i % 50 < 14 && i < 50 || i > 50 && i % 2) { g.beginPath(); g.moveTo(x, y - 1.4); g.lineTo(x - cos(a) * 8, y - sin(a) * 8 - 1.6); g.stroke(); } }   // snow on the wood
  for (const [x, y, a, i] of tw) {
    if (season === 1) {
      if (i % 5 === 4) { T.bit(g, "leaf", x, y, 5, a, 0, () => [140, 178, 104], 1); continue; } const r = 4 + rnd(i, seed + 3) * 2.6;
      for (const [dx, dy, q] of [[0, 0, 1], [rnd(i, 4) * 16 - 8, rnd(i, 5) * 12 - 6, .8]]) { g.fillStyle = css(mix([246, 178, 200], [255, 232, 238], rnd(i, seed + 4))); for (let j = 0; j < 5; j++) { const b = j * TAU / 5 + i; ell(g, x + dx + cos(b) * r * q * .7, y + dy + sin(b) * r * q * .7, r * q * .62, r * q * .62); } g.fillStyle = css([232, 106, 136]); ell(g, x + dx, y + dy, r * q * .3, r * q * .3); }
    } else if (season === 0) {
      if (i % 4 === 0) for (const [dx, dy] of [[0, 5], [4, 8], [-4, 8]]) { g.strokeStyle = css([112, 100, 104]); g.lineWidth = .9; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke(); g.fillStyle = css([214, 62, 62]); ell(g, x + dx, y + dy + 1, 2.9, 2.9); g.fillStyle = css([250, 252, 255]); ell(g, x + dx, y + dy - 1.2, 2.2, 1.2); }
    } else for (let j = 0; j < 2; j++) {
      const C = LEAVES[season], b = a + (j ? 1 : -.6) + (rnd(i, j + 6) - .5), q = 7 + rnd(i, j + 8) * 3.4, c = C[(i + j) % C.length]; g.save(); g.translate(x + cos(b) * 6, y + sin(b) * 6); g.rotate(b); g.fillStyle = css(c); g.beginPath(); g.moveTo(-q, 0); g.quadraticCurveTo(0, -q * .8, q * 1.1, 0); g.quadraticCurveTo(0, q * .8, -q, 0); g.fill(); g.strokeStyle = css(mul(c, .76)); g.lineWidth = .9; g.beginPath(); g.moveTo(-q, 0); g.lineTo(q * .8, 0); g.stroke(); g.restore();
    }
  }
}
const HOLLY = "M0 0C4 -9 8 -5 10 -10C13 -6 17 -9 20 -11C20 -6 26 -5 30 0C26 5 20 6 20 11C17 9 13 6 10 10C8 5 4 9 0 0Z";
/** fir branches, with holly */
export function fir(g) {
  const spray = (a, l, k) => {
    g.save(); g.translate(-12, -12); g.rotate(a); g.strokeStyle = css([92, 72, 58]); g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5, -4, l, 3); g.stroke(); g.lineWidth = 2;
    for (const [c, d] of [[[38, 82, 66], .9], [[62, 116, 86], .62]]) { g.strokeStyle = css(mul(c, k)); g.beginPath(); for (let i = 0; i < l / 3; i++) { const u = i * 3 / l, X = u * l, Y = 3 * u - 6 * u * (1 - u), q = (1 - u * .55) * 14; g.moveTo(X, Y); g.lineTo(X + q * .72, Y + (i % 2 ? d : -d) * q); } g.stroke(); } g.restore();
  };
  for (const [a, l, k] of [[.02, 190, .86], [.2, 132, 1], [1.5, 150, .86], [1.3, 108, 1], [.5, 104, 1.1], [.98, 100, 1.1], [.74, 78, 1.2]]) spray(a, l, k);
  for (const a of [.5, 1.3, -.3]) { g.save(); g.translate(34, 32); g.rotate(a); g.fillStyle = css([54, 124, 78]); g.fill(new Path2D(HOLLY)); g.strokeStyle = css([110, 170, 116]); g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(27, 0); g.stroke(); g.restore(); }
  for (const [x, y] of [[30, 30], [39, 33], [32, 39]]) { g.fillStyle = css([210, 46, 54]); ell(g, x, y, 5, 5); g.fillStyle = css([255, 190, 180], .9); ell(g, x - 1.6, y - 1.8, 1.4, 1.4); }
}
export function bauble(g, t, x, y0, l, r, c, i) {
  const y = l + r * 1.2; g.save(); g.translate(x, y0); g.rotate(sin(t * .9 + i * 1.8) * .05); g.strokeStyle = css([240, 230, 200], .6); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l); g.stroke(); g.fillStyle = css([236, 196, 106]); g.fillRect(-r * .26, l - 1, r * .52, r * .34); g.fillStyle = css(c); ell(g, 0, y, r, r);
  g.save(); g.beginPath(); g.arc(0, y, r, 0, TAU); g.clip(); g.fillStyle = css(mul(c, .76)); ell(g, r * .7, y + r * .4, r * .8, r * 1.1, .5); g.strokeStyle = css(mix(c, W3, .6), .9); g.lineWidth = r * .16; g.beginPath(); for (let j = -4; j <= 4; j++) g.lineTo(j * r * .3, y + (j % 2 ? r * .16 : -r * .16)); g.stroke(); g.restore(); g.fillStyle = css(W3, .75); ell(g, -r * .4, y - r * .44, r * .16, r * .3, .6); g.restore();
}

/* ---------- what the house mark wears. s: the mark's size, its top left corner at 0,0 ---------- */
/** around the rounded corner of the mark, leaning over it */
function corner(g, s, a, f) { g.save(); g.translate(s * .17, s * .17); g.rotate(a); g.scale(s / 46, s / 46); g.lineCap = g.lineJoin = "round"; f((c, d) => { g.fillStyle = css(c); g.fill(new Path2D(d)); }, (c, x, y, a, b = a, r = 0) => { g.fillStyle = css(c); ell(g, x, y, a, b, r); }); g.restore(); }
const HAT = {
  christmas: (g, t, s) => corner(g, s, -.62, (F, E) => {
    const w = sin(t * 1.2); F([206, 40, 48], "M-17 -4C-15 -22 -6 -31 6 -32C-4 -34 -20 -32 -27 -17L-22 -14C-18 -20 -13 -23 -9 -22C0 -22 12 -16 17 -4Z"); F([206, 40, 48], "M-17 -4C-17 -20 -8 -33 4 -32C15 -30 18 -16 17 -4Z"); F([172, 28, 40], "M4 -32C15 -30 18 -16 17 -4L9 -4C10 -16 6 -25 -4 -29C-1 -31.4 2 -32.2 4 -32Z"); F([236, 84, 84], "M-12 -8C-11 -18 -8 -23 -3 -26C-5 -20 -6 -14 -6 -8Z");
    E([216, 224, 238], -25 + w * .4, -12 + w * .5, 6); E(W3, -26 + w * .4, -13 + w * .5, 4.9); g.fillStyle = css([216, 224, 238]); g.beginPath(); g.roundRect(-21, -7, 42, 11, 5.5); g.fill(); for (let i = 0; i < 7; i++) E(W3, -16.6 + i * 5.6, -2.8 + (i % 2) * .8, 4.4, 4);
  }),
  halloween: (g, t, s) => corner(g, s, -.56, (F, E) => { E([52, 40, 74], 0, 0, 25, 5.4); F([72, 56, 104], "M-14 -1C-11 -14 -8 -24 -4 -30C-8 -33 -14 -34 -18 -31C-14 -40 2 -42 5 -32C8 -22 11 -12 14 -1C6 3 -6 3 -14 -1Z"); F([50, 38, 74], "M5 -32C8 -22 11 -12 14 -1C10 1 6 1.6 3 1.8C4 -10 2 -24 -2 -36C2 -36 4 -35 5 -32Z"); F([244, 130, 36], "M-14 -1L-11.6 -9C-4 -6 5 -6 12 -9L14 -1C6 3 -6 3 -14 -1Z"); g.strokeStyle = css([252, 214, 110]); g.lineWidth = 2; g.strokeRect(-4.4, -6, 7.6, 6.4); }),
  newyear: (g, t, s) => corner(g, s, -.6, () => partyHat(g, plain, 0, 2, 1, 1)),
  sint: (g, t, s) => corner(g, s, -.56, F => { F([238, 190, 80], "M-16 2C-21 -14 -14 -26 0 -37C14 -26 21 -14 16 2C6 5 -6 5 -16 2Z"); F([204, 44, 48], "M-13.6 -5C-17 -15 -11 -24 0 -33C11 -24 17 -15 13.6 -5C5 -2.4 -5 -2.4 -13.6 -5Z"); F([172, 32, 40], "M3 -30.6C12 -23 17 -15 13.6 -5C10 -4 7 -3.4 3 -3.2Z"); F([252, 214, 110], "M-2 -27L2 -27L2 -20L8 -20L8 -16L2 -16L2 -6L-2 -6L-2 -16L-8 -16L-8 -20L-2 -20Z"); }),
  valentine: (g, t, s) => corner(g, s, -.3, (F, E) => { const b = 1 + .09 * Math.max(0, sin(t * 3.4)) ** 2; g.scale(b, b); g.fillStyle = css([178, 36, 66]); T.heart(g, .8, -5.4, 15.4); g.fillStyle = css([230, 62, 92]); T.heart(g, 0, -6.6, 14.6); E([252, 170, 184], -6.6, -12, 2.6, 4.4, .6); }),
  easter(g, t, s) { [[.3, -.2], [.68, .24]].forEach(([x, a], i) => { g.save(); g.translate(x * s, 1); g.scale(s / 46, s / 46); g.beginPath(); g.rect(-30, -60, 60, 60); g.clip(); g.rotate(a + sin(t * 1.1 + i) * .04 + (sin(t * .8) > .93 ? (i ? .2 : -.1) : 0)); g.fillStyle = css([226, 208, 194]); ell(g, 0, -13, 7.6, 18); g.fillStyle = css([252, 246, 240]); ell(g, -.8, -13.4, 6.4, 17); g.fillStyle = css([246, 172, 184]); ell(g, -.2, -11, 3.2, 12.4); g.restore(); }); },
  king: (g, t, s) => corner(g, s, -.56, () => crown(g, plain, 0, 2, 1, 0, [246, 140, 40])),
};
/** on a phone the mark is close to the edge of the screen: a smaller one, a little to the right */
export function hat(g, day, t, s, small) { g.save(); if (small) { g.translate(3, 2); g.scale(.78, .78); } HAT[day]?.(g, t, s); g.restore(); }
