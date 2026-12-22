// What lives in the live landscapes: deer that cross the meadow and stop to graze, a fox, a hare, swans and ducks on the lake,
// a camel caravan in the dunes, geese in formation, an eagle, starlings at dusk, bats, a balloon. Every one is a visitor:
// time is cut in slots, and what comes by in a slot (often nothing) follows from its number, the scene, the hour, the season
// and the weather. Nothing is kept in memory, so the same animal walks at the same spot on every screen, and a page switch
// doesn't send it back to the edge.
// e (the moment): { t seconds, scene, out (the baked scene), xa–xb (what is in view), alt (sun), season, fair, wet, wind, dir, shade(rgb, up, side), water }
import { clamp, smooth, lerp, mix, rnd } from "./land-kit.js";

const TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const css = (c, a = 1) => `rgba(${c.map(v => Math.round(clamp(v, 0, 255))).join(",")},${a})`;
const wrap = (v, n) => ((v % n) + n) % n;

/* ---------- walking animals: facing right, y up, the feet on 0 ---------- */
/** a tapered piece from one joint to the next */
function limb(c, x1, y1, w1, x2, y2, w2) {
  const a = Math.atan2(y2 - y1, x2 - x1), s = sin(a), k = cos(a); c.beginPath();
  c.moveTo(x1 - s * w1, y1 + k * w1); c.lineTo(x2 - s * w2, y2 + k * w2); c.arc(x2, y2, w2, a + Math.PI / 2, a - Math.PI / 2, true); c.lineTo(x1 + s * w1, y1 - k * w1); c.arc(x1, y1, w1, a - Math.PI / 2, a + Math.PI / 2, true); c.fill();
}
/** one leg: the foot stands still on the ground while the body passes over it, then swings forward. bend: which way the joint goes */
function leg(c, hx, hy, l1, l2, w, ph, stride, lift, go, bend, duty = .64) {
  const p = wrap(ph, 1), st = p < duty, q = st ? p / duty : (p - duty) / (1 - duty);
  const fx = hx + (st ? .5 - q : -.5 + smooth(0, 1, q)) * stride * go + bend * -1.5, fy = 4 + (st ? 0 : sin(q * Math.PI) * lift * go);
  const dx = fx - hx, dy = fy - hy, d = Math.min(Math.hypot(dx, dy), l1 + l2 - .2), a = Math.atan2(dy, dx), b = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)) * bend;
  const kx = hx + cos(a + b) * l1, ky = hy + sin(a + b) * l1;
  limb(c, hx, hy, w * 2.1, kx, ky, w * .85); limb(c, kx, ky, w * .85, fx, fy, w * .62); limb(c, fx, fy, w * .7, fx + 2.4 * w / 1.9, fy - 3.4, w * .8);
}
function ell(c, x, y, rx, ry, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, TAU); c.fill(); }
function shadow(c, e, w) { const k = clamp(e.L.sunK * 1.2); c.fillStyle = `rgba(10,14,20,${.16 + .22 * k})`; ell(c, e.L.d[0] * -w * .35 * k, 0, w * (1 + .35 * k), w * .13); }   // literal: drawn scene

/** deer: go 0–1 (walking), d the distance walked, graze 0–1, look (head turn), stag: with antlers, fawn: with spots */
function deer(c, e, { d, go, graze, look = 0, stag, fawn, seed }) {
  const wint = e.season === 0 || e.season === 3, coat = fawn ? [152, 108, 72] : stag ? [116, 88, 64] : wint ? [122, 98, 76] : [142, 102, 70];
  const near = css(e.shade(coat, .25)), dark = css(e.shade(coat.map(v => v * .62), 0)), lite = css(e.shade(mix(coat, [225, 205, 178], .55), .1)), top = css(e.shade(coat, .52));
  const ph = d / 62, br = sin(e.t * 1.6 + seed) * .4, bob = sin(ph * TAU * 2) * .9 * go;
  shadow(c, e, 34); c.save(); c.translate(0, bob);
  c.fillStyle = dark; leg(c, -23, 50, 25, 25, 1.9, ph + .5, 40, 9, go, 1); leg(c, 21, 47, 23, 23, 1.8, ph + .25, 40, 9, go, -1);
  // neck and head: up, or down in the grass
  const hx = lerp(45, 53, graze) + look * 2, hy = lerp(91, 12, graze) + (graze > .6 ? sin(e.t * 3 + seed) * 1.1 : 0) + br, ha = lerp(-.32, -1.12, graze) + look * .12;
  const body = () => { c.beginPath(); c.moveTo(-36, 57); c.bezierCurveTo(-36, 66, -26, 68, -14, 66); c.bezierCurveTo(-2, 64.5, 10, 66, 20, 69); c.bezierCurveTo(28, 69, 34, 60, 31, 52); c.bezierCurveTo(29, 44, 20, 41.5, 10, 42.5 - br); c.bezierCurveTo(0, 42 - br, -10, 46, -17, 47); c.bezierCurveTo(-24, 40, -34, 44, -36, 57); c.fill(); };
  const g = c.createLinearGradient(0, 96, 0, 38); g.addColorStop(0, near); g.addColorStop(.42, top); g.addColorStop(.62, near); g.addColorStop(1, css(e.shade(coat.map(v => v * .74), .1)));
  c.fillStyle = g; body();
  const mx = lerp(34, 40, graze), my = lerp(74, 39, graze); limb(c, 20, 56.5, 12, mx, my, 7.4); limb(c, mx, my, 7.4, hx - 1.5, hy - 1.5, 4.9);
  c.fillStyle = lite; ell(c, -35, 57, 3.2, 6, .2); c.fillStyle = near; limb(c, -36, 62, 1.7, -39.5, 55 + sin(e.t * 2.3 + seed) * go, 1);   // the pale rump and the tail
  if (fawn) { c.fillStyle = css(e.shade([235, 222, 200], .4), .8); for (let i = 0; i < 12; i++) ell(c, -26 + i * 4.2, 60 - (i % 3) * 4.4, 1.1, .9); }
  c.fillStyle = near; leg(c, -25, 50, 25, 25, 2.1, ph, 40, 9, go, 1); leg(c, 23, 47, 23, 23, 2, ph + .75, 40, 9, go, -1);
  c.fillStyle = near; ell(c, -25, 52, 9.5, 11.5, -.25);   // the thigh
  c.save(); c.translate(hx, hy); c.rotate(ha);
  if (stag) { c.strokeStyle = css(e.shade([150, 124, 92], .5)); c.lineCap = "round"; for (const q of [.82, 1]) { c.lineWidth = 1.9 * q; c.beginPath(); c.moveTo(-2, 4); c.bezierCurveTo(-10 * q, 14, -14 * q, 26, -3 * q, 39 * q); for (const [k, l, a] of [[.12, 10, .5], [.36, 10, .75], [.62, 9, 1], [.85, 7, 1.9]]) { const u = 1 - k, bx = u * u * u * -2 + 3 * u * u * k * -10 * q + 3 * u * k * k * -14 * q + k * k * k * -3 * q, by = u * u * u * 4 + 3 * u * u * k * 14 + 3 * u * k * k * 26 + k * k * k * 39 * q; c.moveTo(bx, by); c.quadraticCurveTo(bx + cos(a) * l * .6, by + sin(a) * l * .3, bx + cos(a) * l, by + sin(a) * l); } c.stroke(); } }
  const tw = sin(e.t * 1.3 + seed * 5) > .93 ? .5 : 0;
  c.fillStyle = dark; ell(c, -5.5, 5.5, 5.4, 2, 2.35 + tw); c.fillStyle = near; ell(c, 0, 0, 6.4, 4.9); limb(c, 2, -.4, 4.1, 12.5, -2.4, 2.3); c.fillStyle = lite; ell(c, 9, -4, 4.4, 1.3, -.2);
  c.fillStyle = near; ell(c, -7, 3.6, 6, 2.3, 2.75 - tw); c.fillStyle = "rgba(18,14,12,.9)"; ell(c, 14, -2, 1.3, 1.5); ell(c, 2.6, 1.4, 1, 1);   // literal: drawn scene
  c.restore(); c.restore();
}
/** a fox at a trot: long and low, its tail straight out behind it */
function fox(c, e, { d, go, graze, seed }) {
  const snow = e.scene === "dunes", coat = snow ? [214, 176, 124] : [190, 96, 44], near = css(e.shade(coat, .3)), dark = css(e.shade([58, 44, 40], .1)), far = css(e.shade(coat.map(v => v * .6), 0)), lite = css(e.shade([236, 226, 212], .3)), ph = d / 40, w = sin(ph * TAU * 2);
  shadow(c, e, 24); c.save(); c.translate(0, w * .8 * go);
  c.fillStyle = dark; leg(c, -15, 22, 11.5, 12, 1.25, ph + .5, 26, 6, go, 1, .5); leg(c, 13, 21, 11, 11, 1.2, ph, 26, 6, go, -1, .5);
  const g = c.createLinearGradient(0, 33, 0, 17); g.addColorStop(0, near); g.addColorStop(.6, near); g.addColorStop(1, far); c.fillStyle = g;
  c.beginPath(); c.moveTo(-19, 26); c.bezierCurveTo(-18, 33, -6, 31, 4, 31); c.bezierCurveTo(14, 33, 21, 31, 20, 24); c.bezierCurveTo(18, 17, 8, 18, 0, 20); c.bezierCurveTo(-8, 22, -20, 16, -19, 26); c.fill();
  const ty = 23 + sin(ph * TAU - 1) * 1.6 * go - (1 - go) * 8; c.beginPath(); c.moveTo(-17, 28); c.bezierCurveTo(-27, 31, -37, ty + 7, -46, ty + 1); c.bezierCurveTo(-37, ty - 6, -27, 21, -17, 23); c.fill(); c.fillStyle = lite; ell(c, -43, ty + 1, 4.4, 2.5, .3);
  c.fillStyle = dark; leg(c, -16, 22, 11.5, 12, 1.35, ph, 26, 6, go, 1, .5); leg(c, 14, 21, 11, 11, 1.3, ph + .5, 26, 6, go, -1, .5); c.fillStyle = near; ell(c, -15, 24, 5, 6); ell(c, 14, 25, 4.6, 6);
  const hx = 27, hy = lerp(36, 15, graze); limb(c, 16, 28, 5, hx - 2, hy - 1, 3.6);
  c.translate(hx, hy); c.rotate(-.12 - graze * .5); ell(c, 0, 0, 5.2, 4.2); limb(c, 2, -.8, 3, 11, -2.6, 1.1); c.fillStyle = lite; ell(c, 5, -2.8, 5, 1.3, -.2); c.fillStyle = dark;
  const ear = snow ? 12 : 8; for (const x of [-3.6, .4]) { c.beginPath(); c.moveTo(x - 1.8, 2); c.lineTo(x - .8, 2 + ear); c.lineTo(x + 2.6, 2.6); c.fill(); } ell(c, 11.6, -2.6, 1, 1); ell(c, 3.2, .8, .8, .8);
  c.restore();
}
/** a hare: hop, hop, sit up and look around */
function hare(c, e, { d, go, seed }) {
  const coat = e.season === 0 && e.scene === "mountains" ? [222, 220, 214] : [146, 116, 84], near = css(e.shade(coat, .4)), dark = css(e.shade(coat.map(v => v * .65), 0)), p = wrap(d / 46, 1), air = sin(p * Math.PI) * go, up = 1 - go;
  shadow(c, e, 10 - air * 2); c.save(); c.translate(0, air * 10); c.rotate((.5 - p) * .7 * go + up * .32);
  c.fillStyle = dark; limb(c, -6, 4, 2.6, -10 - air * 6, 0, 1.2); limb(c, 5, 5, 1.6, 7 + air * 5, 0, 1); c.fillStyle = near; ell(c, -1, 7, 10 + air * 2, 5.8 + up); ell(c, -7, 6.5, 5, 5.2);
  c.rotate(-up * .32); ell(c, 10, 12 + up * 3, 4.3, 3.6); for (const q of [0, .28]) { c.save(); c.translate(9, 14.5 + up * 3); c.rotate(1.9 + q - up * .3 + air * .7 + sin(e.t * 2 + seed) * .06); ell(c, 5.5, 0, 6, 1.4); c.restore(); } c.fillStyle = css(e.shade([240, 238, 232], .4)); ell(c, -12.5, 7, 2.3, 2.3); c.fillStyle = "rgba(18,14,12,.9)"; ell(c, 11.4, 12.8 + up * 3, .8, .8);   // literal: drawn scene
  c.restore();
}
/** a camel with a blanket; they walk with both legs of one side together */
function camel(c, e, { d, seed }) {
  const coat = [186, 140, 92], near = css(e.shade(coat, .3)), dark = css(e.shade(coat.map(v => v * .6), 0)), ph = d / 92 + seed * .31, bob = sin(ph * TAU * 2) * 1.6; shadow(c, e, 44); c.save(); c.translate(0, bob);
  c.fillStyle = dark; leg(c, -27, 66, 33, 34, 2.6, ph + .5, 58, 12, 1, 1); leg(c, 25, 64, 32, 33, 2.5, ph + .72, 58, 12, 1, -1);
  const g = c.createLinearGradient(0, 112, 0, 56); g.addColorStop(0, css(e.shade(coat, .5))); g.addColorStop(.5, near); g.addColorStop(1, dark); c.fillStyle = g;
  c.beginPath(); c.moveTo(-41, 70); c.bezierCurveTo(-40, 88, -28, 88, -18, 92); c.bezierCurveTo(-8, 114, 4, 114, 12, 92); c.bezierCurveTo(22, 88, 34, 86, 36, 76); c.bezierCurveTo(34, 62, 20, 56, 4, 58); c.bezierCurveTo(-14, 58, -40, 54, -41, 70); c.fill();
  const hy = 112 + sin(ph * TAU * 2 + 1) * 2.2; c.beginPath(); c.moveTo(24, 88); c.bezierCurveTo(44, 76, 50, 88, 54, hy - 2); c.lineTo(62, hy - 6); c.bezierCurveTo(62, 72, 48, 58, 28, 66); c.fill(); ell(c, 61, hy, 7.4, 5.2, -.1); limb(c, 63, hy - 1, 4.4, 73, hy - 4, 3); ell(c, 56, hy + 5, 2.6, 1.4, 2);
  c.strokeStyle = dark; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-41, 74); c.quadraticCurveTo(-46, 66, -44, 54); c.stroke();
  const b = [[168, 52, 44], [42, 98, 120], [204, 148, 54], [116, 62, 104]][seed % 4]; c.fillStyle = css(e.shade(b, .5)); c.beginPath(); c.moveTo(-19, 93); c.bezierCurveTo(-8, 115, 4, 115, 13, 93); c.lineTo(15, 69); c.lineTo(-20, 69); c.fill(); c.fillStyle = css(e.shade([236, 206, 140], .5)); c.fillRect(-20, 72, 35, 2); c.fillRect(-19.5, 78, 34, 1.2); if (seed % 2) { c.fillStyle = css(e.shade([150, 112, 76], .5)); ell(c, -6, 100, 13, 7); }
  c.fillStyle = near; leg(c, -29, 66, 33, 34, 2.8, ph, 58, 12, 1, 1); leg(c, 27, 64, 32, 33, 2.7, ph + .22, 58, 12, 1, -1); ell(c, -29, 70, 10, 12); c.restore();
}
/** the one who leads them, in a long robe */
function guide(c, e, { d }) {
  const ph = d / 46, s = sin(ph * TAU) * 6; shadow(c, e, 14); c.fillStyle = css(e.shade([70, 52, 40], .1)); limb(c, 0, 30, 3, s, 2, 2); limb(c, 0, 30, 3, -s, 2, 2);
  c.fillStyle = css(e.shade([232, 224, 206], .4)); c.beginPath(); c.moveTo(-7, 62); c.lineTo(7, 62); c.quadraticCurveTo(9, 30, 9 + Math.abs(s) * .5, 10); c.lineTo(-9 - Math.abs(s) * .5, 10); c.quadraticCurveTo(-10, 34, -7, 62); c.fill(); limb(c, 4, 58, 3, 10 + s * .4, 38, 2); c.fillStyle = css(e.shade([52, 84, 118], .5)); ell(c, 0, 70, 6, 6.6); limb(c, -3, 68, 3, -8, 58, 1.6); c.fillStyle = css(e.shade([150, 104, 76], .3)); ell(c, 3, 69, 3, 3.6);
}

/* ---------- birds: y down ---------- */
/** how a kind of bird is built: arm and hand (the wing to the wrist, from there to the tip), chord, neck, tail */
const KIND = { small: { arm: 7.5, hand: 11, ch: 6, neck: 0, tail: 5, fat: 1.9 }, goose: { arm: 11, hand: 14, ch: 7.4, neck: 8, tail: 3.4, fat: 3 }, gull: { arm: 11, hand: 15, ch: 4.6, neck: 1, tail: 4.5, fat: 2 }, bat: { arm: 7, hand: 9, ch: 8, neck: -5, tail: 0, fat: 1.7 } };
/** a flying bird, seen a little from below. yaw: where it heads (0 right, π left, between: toward or away from you), climb: its slope,
 *  bank: how it leans into a turn, ph: the beat, amp: 1 flapping … 0 gliding. The hand lags the arm, and the wing folds on its way up */
function fly(c, x, y, k, { kind = "small", yaw = 0, climb = 0, bank = 0, ph = 0, amp = 1, col, far = col, tip }) {
  const B = KIND[kind], cy = cos(yaw), sy = sin(yaw), cb = cos(bank), sb = sin(bank), up = -sin(ph) * amp * .9;
  const P = (X, Y, Z) => { const v = Y * cb - Z * sb + X * climb, z = Y * sb + Z * cb; return [x + (X * cy + z * sy) * k, y - (v * .92 + (z * cy - X * sy) * .4 + up) * k]; };
  const a = .16 + amp * .72 * sin(ph), b = a * .55 - .06 + amp * .78 * sin(ph - 1.05), fold = 1 - .34 * amp * Math.max(0, cos(ph - .2));
  const wing = s => {
    const wy = sin(a) * B.arm, wz = 1 + cos(a) * B.arm * (.8 + .2 * fold), ty = wy + sin(b) * B.hand * fold, tz = wz + cos(b) * B.hand * fold, back = (1 - fold) * 10;
    const s1 = P(4.4, .6, s), w1 = P(5.6, wy, s * wz), m1 = P(3.6 - back * .4, (wy * .45 + ty * .55) + .5, s * (wz * .4 + tz * .6)), t1 = P(-2 - back, ty, s * tz), w2 = P(5 - B.ch * 1.35, wy * .9, s * wz * .94), m2 = P(-1.2 - back * .5, (wy + ty) / 2, s * (wz + tz) / 2), s2 = P(3.4 - B.ch * 1.5, .3, s);
    c.beginPath(); c.moveTo(s1[0], s1[1]); c.lineTo(w1[0], w1[1]); c.quadraticCurveTo(m1[0], m1[1], t1[0], t1[1]); c.quadraticCurveTo(m2[0], m2[1], w2[0], w2[1]); c.lineTo(s2[0], s2[1]); c.fill();
    if (tip) { const q = .62, u = (A, D) => [lerp(A[0], D[0], q), lerp(A[1], D[1], q)], i = u(w1, t1), j = u(w2, t1), o = c.fillStyle; c.fillStyle = tip; c.beginPath(); c.moveTo(i[0], i[1]); c.lineTo(t1[0], t1[1]); c.lineTo(j[0], j[1]); c.fill(); c.fillStyle = o; }
  };
  const near = cy >= 0 ? 1 : -1, h = P(8.5 + B.neck, .5, 0), n = P(5, .2, 0), r = P(-7, 0, 0), bill = P(11.5 + B.neck, .1, 0), w = B.fat * k;
  c.fillStyle = far; wing(-near); c.fillStyle = col;
  if (B.tail) { const t1 = P(-8 - B.tail, 0, 2.6), t2 = P(-8 - B.tail, 0, -2.6); c.beginPath(); c.moveTo(r[0], r[1] - w * .5); c.lineTo(t1[0], t1[1]); c.lineTo(t2[0], t2[1]); c.lineTo(r[0], r[1] + w * .5); c.fill(); }
  limb(c, r[0], r[1], w * .42, (n[0] + r[0]) / 2, (n[1] + r[1]) / 2 + w * .12, w); limb(c, (n[0] + r[0]) / 2, (n[1] + r[1]) / 2 + w * .12, w, n[0], n[1], w * .72); limb(c, n[0], n[1], w * .7, h[0], h[1], w * (B.neck > 4 ? .34 : .62)); if (B.neck > 4) ell(c, h[0], h[1], w * .62, w * .5); limb(c, h[0], h[1], w * .5, bill[0], bill[1], w * .12);
  wing(near);
}
/** a big bird that soars: wide wings with fingers, hardly a beat; turn: where it is in its circle */
function soar(c, x, y, k, turn, f, col) {
  const w = .35 + .65 * Math.abs(cos(turn)); c.save(); c.translate(x, y); c.rotate(sin(turn) * .28); c.scale(k, k); c.fillStyle = col;
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -1.6); c.quadraticCurveTo(s * 12 * w, -6 - f * 5, s * 25 * w, -4 - f * 9); for (let i = 0; i < 4; i++) { c.lineTo(s * (31 - i * 1.4) * w, -4.5 + i * 1.7 - f * 10); c.lineTo(s * (25 - i * 1.5) * w, -2.2 + i * 1.5 - f * 8); } c.quadraticCurveTo(s * 10 * w, 4 - f * 2, 0, 2.6); c.fill(); }
  ell(c, 0, 0, 2.6, 6); c.beginPath(); c.moveTo(-1.6, 4); c.lineTo(-4.4, 11); c.lineTo(4.4, 11); c.lineTo(1.6, 4); c.fill(); c.restore();
}
/** flapping (1) or gliding (0): for a while the one, then the other */
const flap = (t, rest, seed) => smooth(rest - .16, rest + .16, .5 + .34 * sin(t * .62 + seed) + .16 * sin(t * 1.37 + seed * 2));
/** a flight path: from edge to edge at v, in slow swells. Birds of a flock fly the same path one after the other, so a turn runs through them */
const route = (e, s, pad, v0, y0, sw) => { const v = Math.max(v0, (e.xb - e.xa + pad * 2 + 200) / ALL[s.kind].dur), r = s.r < .5 ? 1 : -1, a = s.q * 9, w = e.page ? .6 : 1; return { v, r, at: t => [r > 0 ? e.xa - pad + t * v : e.xb + pad - t * v, y0 + w * sw * (sin(t * .23 + a) + .45 * sin(t * .51 + a * 2))], turn: t => .5 * sin(t * .19 + a * 3) }; };
const heading = (r, yaw) => r > 0 ? yaw : Math.PI - yaw;

/* ---------- on the water: y down, the water line on 0 ---------- */
function swan(c, e, k, seed, young) {
  const w = css(e.shade(young ? [176, 170, 162] : [246, 246, 244], .5)), sh = css(e.shade(young ? [120, 114, 108] : [190, 196, 208], .1)); c.save(); c.scale(k, k);
  c.fillStyle = sh; c.beginPath(); c.moveTo(-17, -6); c.quadraticCurveTo(-13, 1.5, 0, 1.5); c.quadraticCurveTo(13, 1.5, 14, -5); c.fill(); c.fillStyle = w; c.beginPath(); c.moveTo(-20, -11); c.bezierCurveTo(-12, -15, 2, -17, 12, -8); c.quadraticCurveTo(10, -1, -2, -1.5); c.quadraticCurveTo(-14, -2, -20, -11); c.fill();
  c.strokeStyle = w; c.lineWidth = 3; c.lineCap = "round"; const b = sin(e.t * .9 + seed) * .8; c.beginPath(); c.moveTo(10, -6); c.bezierCurveTo(20, -12, 8, -20, 14, -28 + b); c.stroke(); c.fillStyle = w; ell(c, 15.4, -28.6 + b, 3.2, 2.2, .25); c.fillStyle = css(e.shade(young ? [90, 88, 88] : [226, 118, 44], .4)); c.beginPath(); c.moveTo(17.6, -29.6 + b); c.lineTo(22, -26.6 + b); c.lineTo(17.4, -27 + b); c.fill(); c.restore();
}
function duck(c, e, k, seed, hen) {
  const col = hen ? [142, 112, 82] : [168, 166, 162]; c.save(); c.scale(k, k); c.rotate(sin(e.t * 1.7 + seed) * .03); c.fillStyle = css(e.shade(col, .4)); c.beginPath(); c.moveTo(-12, -7); c.quadraticCurveTo(-4, -8, 4, -6.5); c.quadraticCurveTo(10, -5, 8, 0); c.lineTo(-7, 0); c.quadraticCurveTo(-10, -2, -12, -7); c.fill();
  c.fillStyle = css(e.shade(hen ? [120, 92, 66] : [92, 60, 44], .2)); ell(c, 6, -5, 3.6, 3.4); c.fillStyle = css(e.shade(hen ? [134, 106, 78] : [32, 92, 62], .4)); limb(c, 7, -5, 2.2, 8, -10, 1.9); ell(c, 8.8, -11, 3, 2.5); c.fillStyle = css(e.shade([214, 176, 60], .4)); ell(c, 12.6, -10.4, 2.2, .9, .1); c.restore();
}
/** the V of small waves behind something that swims */
function wake(c, e, dir, w, a) { c.strokeStyle = css(mix(e.L.haze, [255, 255, 255], .5), a); c.lineWidth = 1; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(dir * w * .1, 1); c.quadraticCurveTo(-dir * w * .6, 1 + (s > 0 ? w * .09 : -w * .02), -dir * w * 1.7, 1 + (s > 0 ? w * .16 : -w * .05)); } c.stroke(); }

function balloon(c, e, x, y, k, seed) {
  const P = [[[206, 62, 54], [240, 206, 120]], [[44, 106, 150], [238, 236, 226]], [[226, 138, 48], [130, 54, 76]], [[70, 128, 96], [240, 220, 150]]][seed % 4], R = 34 * k, fire = e.alt < 8 && sin(e.t * .7 + seed) > .55 ? .5 : 0; c.save(); c.translate(x, y); c.rotate(sin(e.t * .25 + seed) * .03);
  for (let i = 0; i < 7; i++) { const a0 = -1 + i * 2 / 7, a1 = a0 + 2 / 7 + .02, f = v => sin(v * Math.PI / 2) * R; c.fillStyle = css(mix(e.shade(P[i % 2], .3, (a0 + a1) * .75), [255, 190, 110], fire * .6)); c.beginPath(); c.moveTo(f(a0) * .1, -R); c.bezierCurveTo(f(a0) * 1.25, -R * .92, f(a0) * 1.12, R * .35, f(a0) * .2, R * 1.12); c.lineTo(f(a1) * .2, R * 1.12); c.bezierCurveTo(f(a1) * 1.12, R * .35, f(a1) * 1.25, -R * .92, f(a1) * .1, -R); c.fill(); }
  c.strokeStyle = css(e.shade([80, 64, 50], .2)); c.lineWidth = .6; c.beginPath(); for (const q of [-.18, .18]) { c.moveTo(R * q, R * 1.12); c.lineTo(R * q * .75, R * 1.42); } c.stroke(); c.fillStyle = css(e.shade([124, 88, 56], .3)); c.fillRect(-R * .15, R * 1.42, R * .3, R * .22); if (fire) { c.fillStyle = "rgba(255,200,110,.9)"; ell(c, 0, R * 1.22, R * .05, R * .13); } c.restore();   // literal: drawn scene
}

/* ---------- who comes by ---------- */
/** a walk: steps of [walk this far (0–1 of the way), then stand so many seconds]; gives the distance, how much it walks and stands */
function walk(tau, way, v, stops) {
  let at = 0, t = 0; for (const [to, rest] of [...stops, [1, 0]]) { const len = (to - at) * way, dur = len / v + 1.2; if (tau < t + dur) { const u = (tau - t) / dur, a = 1.2 / dur, q = u < a ? u * u / (2 * a) : u > 1 - a ? 1 - a - (1 - u) ** 2 / (2 * a) : u - a / 2; return { d: at * way + q / (1 - a) * len, go: clamp(Math.min(u, 1 - u) / a), rest: 0, i: 0 }; } t += dur; at = to; if (tau < t + rest) { const r = tau - t; return { d: at * way, go: 0, rest: smooth(0, 1.6, r) * smooth(0, 1.6, rest - r), r }; } t += rest; } return null;
}
/** the line ground animals walk on: screen y and size at x */
const path = { mountains: (e, x, z) => e.out.ground(x, z), lake: (e, x, z) => ({ y: e.out.shore(x) + 10 + (1000 - z) * .05, k: 900 / z }), dunes: (e, x, z) => e.out.ground(x, z) };
/** holidays and seasons (e.busy: [x, how far on both sides] of what stands there): stop to graze where there is room, not behind a tree or a flag.
 *  X(d): where you are after d */
function pause(e, stops, list, way, gap, X) {
  if (!e.busy?.length) return stops; const room = f => Math.min(40, ...list.flatMap(([, off]) => e.busy.map(([x, w]) => Math.abs(X(f * way - off * gap) - x) - w)));
  let last = 0; return stops.map(([f, rest]) => { f = Math.max(f, last + .05); let best = f, most = room(f); for (let i = 1; i < 13 && most < 40; i++) { const g = f + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .024, r = room(g); if (g > last + .04 && g < .94 && r > most + 4) { most = r; best = g; } } last = best; return [best, rest]; });
}
/** walkers side by side or behind each other; list: [draw, offset, depth, scale, options] */
function herd(c, e, s, list, o) { if (e.page && e.out.way) return trek(c, e, s, list, o); const { way = e.xb - e.xa + 260 + Math.max(...list.map(x => x[1])), size } = o, r = s.r < .5 ? 1 : -1;
  const z = e.busy ? Math.max(o.z, e.scene === "lake" ? 1010 : 1130) : o.z;   // with decorations on the meadow they walk behind those, along the far side of it
  const w = walk(s.tau, way, Math.max(o.v * o.z / z, way / 84), pause(e, o.stops, list, way, 1, d => r > 0 ? e.xa - 130 + d : e.xb + 130 - d)); if (!w) return;
  for (const [draw, off, dz, k, o = {}] of [...list].sort((a, b) => b[2] - a[2])) {
    const lag = Math.max(0, w.d - off), x = r > 0 ? e.xa - 130 + lag : e.xb + 130 - lag; if (x < e.xa - 160 || x > e.xb + 160) continue;
    const g = path[e.scene](e, x, z + dz), q = g.k * size * k; c.save(); c.translate(x, g.y); c.scale(q * r, -q);
    const up = o.alert && w.rest ? 0 : w.rest * (o.graze ?? 1) * (sin(w.r * .5 + off) > -.75 ? 1 : .15); draw(c, e, { d: lag / q, go: w.go, graze: up, look: w.rest ? sin(w.r * .7 + off) * .8 : 0, seed: s.n + off, ...o }); c.restore();
  }
}
/** the same walkers behind a page, where cards cover the foreground: on the scene's way further back, at the size that fits there.
 *  They go up and down with the land, and what stands in front of them hides them (land.js lays it over) */
function trek(c, e, s, list, { v, stops, size, z }) {
  const W = e.out.way, near = size * 900 / z, f = W.k / near, small = list[0][0] === fox ? 1.45 : 1, gap = f * (list[1]?.[0] === camel ? 1.05 : 1.6), len = W.x1 - W.x0, way = len + Math.max(...list.map(x => x[1])) * gap, rest = stops.reduce((n, x) => n + x[1], 0), r = s.r < .5 ? 1 : -1, up0 = e.busy && e.scene !== "dunes" ? 4 : 0;   // up0: a little higher on the hill than what stands there
  const w = walk(s.tau, way, Math.max(v * f * 1.15, way / (104 - rest)), pause(e, stops, list, way, gap, d => r > 0 ? W.x0 + d : W.x1 - d)); if (!w) return;
  const far = { ...e, shade: (a, up, side) => mix(e.shade(a, up, side), e.L.haze, W.haze) };
  for (const [draw, off, dz, k, o = {}] of [...list].sort((a, b) => b[2] - a[2])) {
    const d = w.d - off * gap; if (d <= 0 || d >= len) continue; const x = r > 0 ? W.x0 + d : W.x1 - d, y = W.y(x) - dz * .035 - up0 * smooth(0, 40, d) * smooth(0, 40, len - d), q = W.k * k * small, up = o.alert && w.rest ? 0 : w.rest * (o.graze ?? 1) * (sin(w.r * .5 + off) > -.75 ? 1 : .15);
    c.save(); if (W.fade) c.globalAlpha = smooth(0, 30, d) * smooth(0, 30, len - d); c.translate(x, y); c.scale(q * r, -q); c.rotate(-Math.atan((W.y(x + 5) - W.y(x - 5)) / 10 * r) * .55);
    draw(c, far, { d: d / q, go: w.go, graze: up, look: w.rest ? sin(w.r * .7 + off) * .8 : 0, seed: s.n + off, ...o }); c.restore();
  }
}
const GROUND = {
  deer: { dur: 95, draw: (c, e, s) => herd(c, e, s, [[deer, 0, 0, 1, { stag: s.q > .45, alert: s.q > .45 }], [deer, 92, -40, .86], ...(e.season === 1 || e.season === 2 ? [[deer, 150, -80, .52, { fawn: true }]] : []), ...(s.q > .6 ? [[deer, 205, 40, .84, { graze: .9 }]] : [])], { v: 34, stops: [[.3 + s.q * .12, 11], [.62, 8]], size: .92, z: 860 }) },
  stag: { dur: 80, draw: (c, e, s) => herd(c, e, s, [[deer, 0, 0, 1.06, { stag: true, graze: .9 }]], { v: 36, stops: [[.35 + s.q * .3, 12]], size: .95, z: 880 }) },
  fox: { dur: 45, draw: (c, e, s) => herd(c, e, s, [[fox, 0, 0, 1]], { v: 74, stops: [[.3 + s.q * .4, 4]], size: .88, z: 830 }) },
  hare: { dur: 50, draw: (c, e, s) => herd(c, e, s, [[hare, 0, 0, 1]], { v: 70, stops: [[.2, 3.5], [.45 + s.q * .1, 5], [.8, 2.5]], size: .95, z: 760 }) },
  caravan: { dur: 110, draw: (c, e, s) => herd(c, e, s, [[guide, 0, 0, .82], ...[0, 1, 2, 3].map(i => [camel, 92 + i * 104, 0, i === 3 ? .72 : 1, { seed: i + (s.n & 3) }])], { v: 30, stops: [], size: .5, z: 1010 }) },
  swans: { dur: 100, water: true, draw: (c, e, s) => swim(c, e, s, [[swan, 0, 0, 1], [swan, 62, 12, .95], ...(e.season > 0 && e.season < 3 ? [[swan, 104, 4, .42, true], [swan, 126, 9, .4, true], [swan, 148, 3, .42, true]] : [])], 20, 690) },
  ducks: { dur: 90, water: true, draw: (c, e, s) => swim(c, e, s, [0, 1, 2, 3, 4].slice(0, 3 + Math.round(s.q * 2)).map(i => [duck, i * 34 + rnd(i, s.n) * 10, (i % 2) * 9, .9, i % 2]), 24, 716) },
};
function swim(c, e, s, list, v, y0) {
  if (e.page) {   // far out on the water, small, above the cards
    const r = s.r < .5 ? 1 : -1, x0 = lerp(e.xa + 60, Math.max(e.xa + 60, e.xb - 760), s.q), a = smooth(0, 5, s.tau) * smooth(0, 5, 100 - s.tau); if (a <= 0) return;
    for (const [draw, off, dy, k, o] of list) { const d = s.tau * 6.5 - off * .34, x = r > 0 ? x0 + d : x0 + 700 - d, y = 620 + dy * .3 + sin(x / 60 + s.n) * 1.5; c.save(); c.globalAlpha = a; c.translate(x, y + sin(e.t * 1.4 + off) * .2); wake(c, e, r, 15 * k, .3); c.scale(r, 1); c.save(); c.globalAlpha = a * .28; c.scale(1, -.8); draw(c, e, k * .42, s.n + off, o); c.restore(); draw(c, e, k * .42, s.n + off, o); c.restore(); } return;
  }
  const r = s.r < .5 ? 1 : -1, d = s.tau * v * ((e.xb - e.xa + 260) / (90 * v));
  for (const [draw, off, dy, k, o] of list) {
    const x = r > 0 ? e.xa - 60 + d - off : e.xb + 60 - d + off; if (x < e.xa - 60 || x > e.xb + 60) continue; const y = y0 + dy + sin(x / 130 + s.n) * 7, q = k * (1 + dy * .006), b = sin(e.t * 1.4 + off) * .5;
    c.save(); c.translate(x, y + b); wake(c, e, r, 40 * q, .34); c.scale(r, 1); c.save(); c.globalAlpha = .28; c.scale(1, -.8); draw(c, e, q, s.n + off, o); c.restore(); draw(c, e, q, s.n + off, o); c.restore();
  }
}
const line = (e, s, v, pad = 200) => { const d = s.tau * v - pad; return s.r < .5 ? [e.xa + d, 1] : [e.xb - d, -1]; };
const SKY = {
  flock: { dur: 40, draw: (c, e, s) => {
    const R = route(e, s, 90, 82, 190 + s.q * 130, 30), n = 9 + Math.floor(s.q * 4), k0 = .72, [col, far] = plumage(e);
    for (let i = 0; i < n; i++) {   // a loose, long group: wide in the middle, a straggler at the end
      const u = (i + .6 * rnd(i, s.n)) / n, lag = (u + (i === n - 1 ? .22 : 0)) * n * .26, side = (wrap(i * .618 + s.q, 1) * 2 - 1) * (22 + 46 * sin(Math.PI * Math.min(u * 1.15, 1)) ** .8), T = s.tau - lag, [x, y] = R.at(T), [, y2] = R.at(T + .25), yaw = R.turn(T) + .28;
      fly(c, x + side * .35 * R.r + sin(T * .37 + i * 2.4) * 5, y + side * .62 + sin(T * .53 + i * 1.9) * 4, k0 + rnd(i, 3) * .1 + side * .0012, { yaw: heading(R.r, yaw), climb: -(y2 - y) / (R.v * .25), bank: cos(T * .19 + s.q * 27) * .16 - .1, ph: e.t * TAU * (3.5 + rnd(i, 4) * .5) + i * 2.1, amp: .1 + .85 * flap(T, .28, s.q * 9), col, far });
    }
  } },
  geese: { dur: 48, draw: (c, e, s) => {
    const R = route(e, s, 120, 62, 165 + s.q * 130, 16), n = 9 + 2 * Math.floor(s.q * 3), long = 2 + Math.floor(s.q * 3), [col, far] = plumage(e, [92, 84, 76]), k0 = .84;
    for (let i = n - 1; i >= 0; i--) {   // a V with one arm longer than the other; a swell runs down both
      const arm = i ? (i <= (n - 1 - long) / 2 * 2 ? (i % 2 ? 1 : -1) : 1) : 0, j = i <= (n - 1 - long) / 2 * 2 ? Math.ceil(i / 2) : i - (n - 1 - long) / 2, back = j * 25 + (rnd(i, s.n) - .5) * 7, T = s.tau - back / R.v, [x0] = R.at(s.tau), [, y] = R.at(T), [, y2] = R.at(T + .3);
      fly(c, x0 - R.r * (back - arm * j * 2) + sin(e.t * .31 + i * 2) * 2.5, y + arm * j * 10.5 + sin(e.t * .43 + i * 1.7) * 2, k0 + arm * j * .006, { kind: "goose", bank: -.06, yaw: heading(R.r, .46), climb: -(y2 - y) / (R.v * .3), ph: e.t * TAU * 1.75 - j * .75 + rnd(i, 7) * 1.1, amp: .72 + .14 * sin(e.t * .5 + i), col, far });
    }
  } },
  eagle: { dur: 60, draw: (c, e, s) => { const a = s.tau * .42, [x0, r] = line(e, s, (e.xb - e.xa) / 62, 60), x = x0 + cos(a) * 92, y = 215 + s.q * 70 + sin(a) * 24, f = sin(s.tau * .9) > .86 ? sin(s.tau * 9) * .8 : 0; soar(c, x, y, .95 + sin(a) * .16, a * r, f, birdCol(e, [84, 64, 46])); } },
  starlings: { dur: 72, draw: (c, e, s) => {   // a ribbon of birds that follows its own path, thins and thickens, and turns over
    const n = 76, r = s.r < .5 ? 1 : -1, mid = lerp(e.xa, e.xb, .3 + s.q * .4), from = r > 0 ? e.xa - 420 : e.xb + 420, to = r > 0 ? e.xb + 420 : e.xa - 420, w = e.page ? .6 : 1, o = s.q * 9, wide = Math.min(1, (e.xb - e.xa) / 1100);
    const at = t => [mid + (from - mid) * (1 - smooth(-2, 15, t)) + (to - mid) * smooth(56, 73, t) + wide * 215 * sin(t * .29 + o), (e.page ? 205 : 265) + w * (64 * sin(t * .58 + o * 2 + .5) + 14 * sin(t * .41))];   // a lying eight: it never stops or folds back on itself
    const stretch = 2 + .55 * sin(s.tau * .21 + o), C = [], [tone, pale] = plumage(e, [48, 46, 54]);
    for (let i = 0; i <= 32; i++) C.push(at(s.tau - (i / 16) * stretch));   // the path, once; the birds look it up
    for (let i = 0; i < n; i++) {
      const even = wrap(i * .7549 + .5, 1), p = clamp(.5 + Math.asin(even * 2 - 1) / Math.PI * .98 + .015 * sin(s.tau * .7 + i), 0, 1), u = p * 32, j = Math.min(31, Math.floor(u)), q = p * 2 - 1, half = 104 * Math.sqrt(Math.max(.02, 1 - q * q)) * (.85 + .4 * sin(q * 2.4 + s.tau * .6));
      const v = wrap(i * .5698 + .5, 1) * 2 - 1, z = (rnd(i, 5) - .5) * .5, tw = q * 1.5 + s.tau * .32, up = v * cos(tw) - z * sin(tw), out = v * sin(tw) + z * cos(tw);
      const x = lerp(C[j][0], C[j + 1][0], u - j) + out * half * 1.15 + sin(s.tau * 1.1 + i * 2.3) * 2.5, y = lerp(C[j][1], C[j + 1][1], u - j) + up * half * .66 + sin(s.tau * 1.3 + i * 1.7) * 2.5;
      const dx = C[j][0] - C[j + 1][0], yaw = Math.acos(clamp(dx / Math.max(Math.abs(dx), 2.2 + 4.5 * stretch), -1, 1)); fly(c, x, y, .33 + rnd(i, 6) * .07, { yaw: yaw * .86 + .22, climb: clamp((C[j + 1][1] - C[j][1]) / 16, -.35, .35), bank: -.1, ph: e.t * TAU * (3.6 + rnd(i, 7) * .6) + i * 1.9, amp: .9, col: tone, far: pale });
    }
  } },
  bats: { dur: 34, draw: (c, e, s) => { const [col, far] = plumage(e, [26, 24, 30]), way = e.xb - e.xa + 200; for (let i = 0; i < 4; i++) { const T = s.tau * (.9 + i * .06) + i * 9, at = t => [(s.r < .5 ? e.xa - 60 : e.xb + 60) + (s.r < .5 ? 1 : -1) * (s.tau / 34 * way - i * 34) + sin(t * 1.7) * 74 + sin(t * 2.9) * 22, 330 + i * 30 + sin(t * 2.3) * 40 + sin(t * 3.7) * 14], [x, y] = at(T), [x2, y2] = at(T + .05); fly(c, x, y, .5, { kind: "bat", yaw: x2 + (s.r < .5 ? 2 : -2) > x ? .4 : Math.PI - .4, climb: clamp((y - y2) * .08, -.5, .5), ph: e.t * 44 + i, col, far }); } } },
  gulls: { dur: 46, draw: (c, e, s) => {   // each in its own wide curves, mostly gliding
    const R = route(e, s, 120, 58, 455 + s.q * 80, 16), white = [232, 236, 240], col = css(e.shade(white, .35)), far = css(e.shade(white.map(v => v * .84), .1)), tip = css(e.shade([74, 78, 88], .2)), n = 5;   // literal: drawn scene
    for (let i = 0; i < n; i++) {
      const T = s.tau - i * 1.15 - rnd(i, s.n) * .8, w = (.3 + rnd(i, 5) * .16) * (i % 2 ? 1 : -1), q = 62 + rnd(i, 6) * 50, th = T * w + i * 2.1, [x, y] = R.at(T), vx = R.r * R.v - q * w * sin(th), vz = q * w * cos(th), A = flap(T * 1.2, .62, i * 3.7);
      fly(c, x + q * cos(th), y + (rnd(i, s.n + 2) - .5) * 130 - q * sin(th) * .4 + sin(T * .8 + i) * 8, .8 + rnd(i, 8) * .22 - sin(th) * .08, { kind: "gull", yaw: Math.atan2(-vz, vx), bank: clamp(w * 1.5, -.6, .6) * (1 - A * .5), ph: e.t * TAU * (1.9 + rnd(i, 9) * .3) + i * 2, amp: .06 + .8 * A, col, far, tip });
    }
  } },
  balloon: { dur: 150, draw: (c, e, s) => { const n = s.q > .55 ? 3 : 1; for (let i = 0; i < n; i++) balloon(c, e, lerp(e.xa - 60, e.xb + 60, wrap((s.r < .5 ? s.tau : 150 - s.tau) / 150, 1)) + i * 130 - (n - 1) * 60, 300 - i * 62 + s.q * 40 - sin(s.tau / 150 * Math.PI) * 60 + sin(e.t * .12 + i) * 6, (.95 - i * .27), s.n + i); } },
  plane: { dur: 60, draw: (c, e, s) => { const [x, r] = line(e, s, 42, 20), y = 120 + s.q * 90 - s.tau * .5, len = Math.min(340, s.tau * 42); const g = c.createLinearGradient(x, 0, x - r * len, 0), w = e.shade([250, 250, 252], .6); g.addColorStop(0, css(w, 0)); g.addColorStop(.05, css(w, .55)); g.addColorStop(1, css(w, 0)); c.strokeStyle = g; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x - r * 8, y); c.lineTo(x - r * len, y + len * .012); c.stroke(); c.fillStyle = css(e.shade([232, 236, 242], .6)); ell(c, x, y, 6, 1.1); c.beginPath(); c.moveTo(x + r, y); c.lineTo(x - r * 4, y - 3.2); c.lineTo(x - r * 2.4, y); c.fill(); if (e.alt < -4 && wrap(e.t, 1.3) < .12) { c.fillStyle = "rgb(255,90,80)"; ell(c, x, y + 1, 1.8, 1.8); } } },   // literal: drawn scene
};
/** [the near side, the wing behind it]: two flat tones */
const plumage = (e, c = [58, 58, 64]) => { const n = mix(e.shade(c, .1), e.L.haze, .12); return [css(n), css(mix(n, e.L.haze, .34))]; };   // literal: drawn scene
const birdCol = (e, c = [58, 58, 64]) => css(mix(e.shade(c, .1), e.L.haze, .16));
/** the chance each visitor gets now: a list of [kind, weight]; none: what is left of 1 stays empty */
function choose(track, e) {
  const { scene, alt, fair, wet, season, wind } = e, day = alt > 1, dusk = alt > -7 && alt < 9, night = alt < -8, warm = season === 1 || season === 2;
  if (track === "ground") return scene === "mountains" ? (wet > .8 ? [] : [["deer", night ? .6 : dusk ? 3.4 : 2.4], ["stag", night ? .4 : 1.3], ["fox", night ? 1.6 : .9], ["hare", e.page ? 0 : .9]])
    : scene === "lake" ? (wet > .8 ? [["ducks", 1]] : [["deer", night ? .5 : dusk ? 2.8 : 1.8], ["stag", .7], ["fox", night ? 1.4 : .6], ["swans", day || dusk ? 1.8 : .3], ["ducks", day || dusk ? 1.5 : .2]])
    : scene === "dunes" ? (wind > 45 ? [] : [["caravan", night ? 0 : 2.2], ["fox", night ? 1.8 : .9]]) : [];
  if (wet > .5 || wind > 60) return scene === "city" && day ? [["gulls", .6]] : [];
  if (night) return warm && scene !== "dunes" ? [["bats", 1], ["plane", .6]] : [["plane", .8]];
  return [["flock", day ? 1.6 : .6], ["geese", season === 3 || season === 1 ? 1.8 : .8], ["eagle", day && scene !== "city" ? 1.5 : 0], ["plane", fair ? .7 : 0], ["starlings", dusk && alt < 6 && scene !== "dunes" ? 2.4 : 0], ["gulls", scene === "city" ? 2.6 : scene === "lake" && day ? .5 : 0], ["balloon", fair && day && alt < 24 && wind < 22 ? (scene === "city" ? .4 : 1.1) : 0]];
}
/** tracks: how long a slot is (s), and how often one stays empty */
const TRACK = { ground: { slot: 112, none: .36, seed: 11 }, sky: { slot: 74, none: .3, seed: 23 } };
const ALL = { ...GROUND, ...SKY };
export const VISITORS = { mountains: ["deer", "stag", "fox", "hare", "eagle", "geese", "flock", "starlings", "balloon"], lake: ["deer", "stag", "fox", "swans", "ducks", "eagle", "geese", "flock", "starlings", "balloon"], dunes: ["caravan", "fox", "eagle", "flock", "geese", "balloon"], city: ["gulls", "geese", "flock", "starlings", "balloon", "plane"] };
/** who is there now on a track: { kind, tau (seconds since it came), n, r, q (its dice) } or null.
 *  often: less empty slots; no made-up plane where the real ones fly (e.planes). show: { kind, at } brings one in right now (the settings' try-out) */
export function visitor(track, e, { often, show } = {}) {
  if (show?.kind && (track === "ground") === !!GROUND[show.kind]) { const tau = e.t - show.at; if (tau >= 0 && tau < ALL[show.kind].dur + 60) { const n = Math.floor(show.at); return { kind: show.kind, tau: tau + 2.5, n, r: rnd(n, 1), q: rnd(n, 2) }; } }
  const T = TRACK[track], n = Math.floor(e.t / T.slot), tau = e.t - n * T.slot, dice = k => rnd(n, T.seed + k); if (dice(0) < T.none * (often ? .3 : 1)) return null;
  const list = choose(track, e), sum = list.reduce((a, x) => a + x[1], 0); if (!sum) return null;
  let v = dice(1) * sum; const kind = list.find(x => (v -= x[1]) < 0)?.[0]; return kind && !(e.planes && kind === "plane") ? { kind, tau, n, r: dice(2), q: dice(3) } : null;
}
export const drawVisitor = (c, e, s) => ALL[s.kind].draw(c, e, s);
/** no bird flies behind the land. "near": gulls and bats, over the water and the meadow. "far": the others, in front of the peaks and the towers,
 *  and mirrored in the lake. Only a balloon and a plane ("") are so far away that they pass behind them */
export const inFront = s => ["gulls", "bats"].includes(s.kind) ? "near" : ["balloon", "plane"].includes(s.kind) ? "" : "far";
export const onWater = s => !!ALL[s.kind].water;
export { css, ell, limb };

