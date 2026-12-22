// Holidays on the page itself, where you always see them: figures standing on the cards and something along the top of each card, all of it still. A season never stands on the cards (they would always have something on them): it and the
// holidays have the corners of the screen. fest-row.js measures the cards and calls capPic, fest.js the corners.
import { clamp } from "./land-kit.js";
import { css, ell } from "./land-life.js";
import * as T from "./fest-things.js";
import * as F from "./fest-figures.js";
import { edgeOf, snowcap, grass, litter, bough, fir, bauble } from "./fest-edges.js";
import { sticker } from "./fest-land.js";
const { sin, BULB, glow, screen, hang, pennant } = T, S = F.plain;
const ORANGE = [[244, 130, 36], [250, 162, 74], [250, 250, 246]], RED = [206, 46, 54], PINK = [[226, 84, 106], [244, 150, 164], [200, 50, 80]];

/** what lies along the top of a card: [draw(g, the card's edge, which), how deep a figure stands in it] */
const EDGE = {
  christmas: [(g, e, i) => snowcap(g, e, i + 1), 7], easter: [(g, e, i) => grass(g, e, i + 3, ["daffodil", "tulip", "daffodil"]), 0], halloween: [(g, e, i) => litter(g, e, i, "leaf"), 0], newyear: [(g, e, i) => litter(g, e, i, "gold", 1.6), 0], valentine: [(g, e, i) => litter(g, e, i, "rose", 1.2), 0], king: [(g, e, i) => litter(g, e, i, "orange", 1.5), 0], sint: [(g, e, i) => litter(g, e, i, "nut", 1.3), 0],
};

const ghostUp = (g, t, x, y, k) => T.ghost(g, t, x, y, .86 * k, .94);
/** per holiday, what stands on a card: one set per card, round and round. at(u): x across the card, y: the ground, k: the size */
const SET = {
  halloween: [
    (g, t, at, y, k) => { T.pumpkin(g, S, at(.86), y, 17 * k, 1, 1, t, 3, .7); T.pumpkin(g, S, at(.73), y, 11 * k, 1, 2, t, 8, .7); F.candle(g, S, t, at(.95), y, k, 18, 1); },
    (g, t, at, y, k) => { F.cat(g, S, t, at(.2), y, k); F.candle(g, S, t, at(.86), y, k, 24, 2); F.candle(g, S, t, at(.91), y, k, 15, 3); },
    (g, t, at, y, k) => { ghostUp(g, t, at(.3), y, k); T.pumpkin(g, S, at(.7), y, 14 * k, 1, 2, t, 5, .7); F.grave(g, S, at(.84), y, k, 0); },
    (g, t, at, y, k) => { F.grave(g, S, at(.16), y, k, 1); T.pumpkin(g, S, at(.28), y, 13 * k, 1, 1, t, 6, .7); ghostUp(g, t, at(.76), y, k); },
  ],
  christmas: [
    (g, t, at, y, k) => { T.xtree(g, S, t, at(.87), y + 4, 64 * k, 1); T.gifts(g, S, at(.87), y, .62 * k); },
    (g, t, at, y, k) => { F.snowman(g, S, t, at(.17), y + 2, 1.02 * k); T.gift(g, S, at(.84), y + 3, 24 * k, 20 * k, [198, 60, 62], [252, 240, 214]); T.gift(g, S, at(.92), y + 3, 17 * k, 27 * k, [78, 130, 108], [252, 240, 214]); },
    (g, t, at, y, k) => { F.candle(g, S, t, at(.1), y + 3, k, 22, 1); F.bird(g, S, t, at(.66), y, 1.15 * k, [128, 108, 92], [222, 98, 52], true, 1); F.teddy(g, S, t, at(.88), y + 2, .92 * k); },
    (g, t, at, y, k) => { T.xtree(g, S, t, at(.14), y + 4, 56 * k, 1); T.xtree(g, S, t + 2, at(.24), y + 4, 40 * k, 1); F.candle(g, S, t, at(.9), y + 3, k, 16, 2); },
  ],
  newyear: [
    (g, t, at, y, k, e) => { F.clock(g, S, e.now, at(.88), y, 1.08 * k); F.partyHat(g, S, at(.73), y, .9 * k, 0, -.08); },
    (g, t, at, y, k) => { F.bottle(g, S, t, at(.16), y, 1.06 * k); const c = .1 + .05 * Math.max(0, sin(t * .9)) ** 4; F.flute(g, S, t, at(.82), y, k, c); F.flute(g, S, t, at(.82) + 20 * k, y, k, -c, 1); },
    (g, t, at, y, k) => { F.tied(g, S, t, at(.86), y, k, [[-14, 46, 11, [244, 198, 92]], [12, 54, 12, [250, 240, 214]], [0, 34, 10, [92, 120, 206]]]); F.partyHat(g, S, at(.2), y, 1.05 * k, 1, .1); },
    (g, t, at, y, k) => { F.flute(g, S, t, at(.14), y, k, 0, 2); F.partyHat(g, S, at(.86), y, k, 2, -.1); },
  ],
  valentine: [
    (g, t, at, y, k) => { F.teddy(g, S, t, at(.87), y, 1.08 * k); F.letter(g, S, at(.71), y, .95 * k); },
    (g, t, at, y, k) => F.lovebirds(g, S, t, at(.24), y, k),
    (g, t, at, y, k) => F.tied(g, S, t, at(.86), y, k, [[-14, 42, 11, PINK[0]], [12, 53, 12, PINK[1]], [0, 31, 9, PINK[2]]], true),
    (g, t, at, y, k) => { F.letter(g, S, at(.14), y, k, .1); F.lovebirds(g, S, t + 3, at(.8), y, .95 * k); },
  ],
  easter: [
    (g, t, at, y, k) => { F.rabbit(g, S, t, at(.84), y, 1.08 * k, 0, true); T.egg(g, S, at(.68), y, 7.6 * k, 0); T.egg(g, S, at(.72), y, 6.6 * k, 4); },
    (g, t, at, y, k) => { F.chick(g, S, t, at(.14), y, 1.08 * k, 0); F.basket(g, S, at(.86), y, 1.04 * k); },
    (g, t, at, y, k) => { F.lamb(g, S, t, at(.22), y, 1.3 * k); F.chick(g, S, t + 2, at(.88), y, k, 1); },
    (g, t, at, y, k) => { for (const [u, r, i] of [[.1, 7.6, 1], [.145, 9, 2], [.19, 7, 5]]) T.egg(g, S, at(u), y, r * k, i); F.rabbit(g, S, t + 1, at(.86), y, k, 0, true, [240, 236, 230]); },
  ],
  king: [
    (g, t, at, y, k) => { F.crown(g, S, at(.87), y, 1.2 * k); T.dutchFlag(g, S, t, at(.68), y, 58 * k, .62 * k, 1); },
    (g, t, at, y, k) => { F.tompouce(g, S, t, at(.19), y, 1.05 * k); F.tied(g, S, t, at(.89), y, k, [[-13, 42, 10, ORANGE[0]], [11, 52, 11, ORANGE[2]], [0, 32, 9, ORANGE[1]]]); },
    (g, t, at, y, k) => { T.dutchFlag(g, S, t + 2, at(.08), y, 58 * k, .62 * k, 1); F.partyHat(g, S, at(.88), y, 1.05 * k, 1, .08); },
    (g, t, at, y, k) => { F.tied(g, S, t, at(.14), y, k, [[-12, 44, 11, ORANGE[1]], [12, 50, 11, ORANGE[0]]]); F.tompouce(g, S, t + 1, at(.84), y, k); },
  ],
  sint: [
    (g, t, at, y, k) => { T.shoe(g, S, at(.86), y, 1.02 * k); F.choc(g, S, at(.7), y, .9 * k, "S"); },
    (g, t, at, y, k) => { T.sack(g, S, at(.13), y, .9 * k); for (let i = 0; i < 3; i++) { g.fillStyle = css([240, 140, 44]); ell(g, at(.86) + i * 12 * k, y - 6 * k, 6.4 * k, 6 * k); g.fillStyle = css([92, 140, 80]); ell(g, at(.86) + (i * 12 + 1) * k, y - 12 * k, 2.6 * k, 1.2 * k, -.4); } },
    (g, t, at, y, k) => { F.candle(g, S, t, at(.1), y, k, 24, 1); F.candle(g, S, t, at(.15), y, k, 15, 2); T.shoe(g, S, at(.84), y, k); },
    (g, t, at, y, k) => { F.choc(g, S, at(.12), y, .9 * k, "N"); T.gift(g, S, at(.82), y, 26 * k, 20 * k, [64, 112, 164], [252, 240, 210]); T.gift(g, S, at(.9), y, 17 * k, 28 * k, [198, 60, 62], [252, 240, 210]); },
  ],
};
/** everything on one card, its top left corner at 0,0. w: its width, l and r: how round its corners are, k: the size, i: which card, now: the time on the clock.
 *  It stands still: a picture (fest-row.js), so t is a moment at which the flames, the lights and the figures look their best */
export function capPic(g, day, { w, l, r, k, i, now }) {
  const E = EDGE[day], sets = SET[day]; if (!E) return; const z = clamp(k, .7, 1.25), e = edgeOf(w / z, l / z, r / z), lie = () => { g.save(); g.scale(z, z); E[0](g, e, i % 4); g.restore(); };
  // snow lies over the feet of what stands in it; grass and leaves are behind the figures, else they hide the small ones
  const deep = E[1], q = w < 170 ? k * .86 : k, x0 = l * .85 + 4, x1 = w - r * .85 - 4, small = w < 200 * k; if (!deep) lie();
  sets[i % sets.length](g, .9, u => clamp(w * (small ? .1 + u * .8 : u), x0, x1), deep ? -deep * z : 0, q, { now }); if (deep) lie();
  if (day === "christmas") { const f = edgeOf(w, l, r), a = Math.max(6, l * .5), b = w - Math.max(6, r * .5); hang(g, [a, f.y(a) + 1], [b, f.y(b) + 1], 4, Math.max(4, Math.round(w / 26)), (x, y, _, j) => { const c = BULB[(j + i) % 5]; screen(g, () => glow(g, x, y + 3.4, 13, c, .75)); g.fillStyle = css(T.mul(c, .95)); ell(g, x, y + 3.2, 2.3, 3.1); }, "rgba(40,60,52,.8)"); }   // small lights over the snow. literal: drawn scene
}

/* ---------- the corners of the screen ---------- */
const strings = (g, t, what, L, q = 1) => L.forEach(([x, l, n], s) => { const a = sin(t * .8 + s * 1.7) * .03; g.save(); g.translate(x, -4); g.rotate(a); g.strokeStyle = "rgba(240,234,224,.55)"; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l); g.stroke(); for (let i = 0; i < n; i++) sticker(g, what, 0, l - i * (l - 22) / n, (i ? 8.6 : 11) * q, s + i * 2, t + i, 0); g.restore(); });   // literal: drawn scene
const branch = n => (g, t) => { g.rotate(sin(t * .55) * .012); g.drawImage(...boughPic(n)); };
const BOUGH = new Map();
/** snow on every edge that looks up: the same shape in white, less what lies under it */
function rime(c, g) {
  const w = document.createElement("canvas"); w.width = c.width; w.height = c.height; const s = w.getContext("2d"); s.drawImage(c, 0, 0); s.globalCompositeOperation = "source-in"; s.fillStyle = css([244, 249, 255]); s.fillRect(0, 0, w.width, w.height); s.globalCompositeOperation = "destination-out"; s.drawImage(c, 1, 5); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = .9; g.drawImage(w, 0, -2);
}
/** a branch is many leaves: drawn once, then only swayed */
function boughPic(n) {
  let c = BOUGH.get(n); if (!c) { c = document.createElement("canvas"); c.width = 620; c.height = 460; const g = c.getContext("2d"); g.scale(2, 2); g.translate(12, 12); n === "fir" || n === 0 ? fir(g) : bough(g, n, n); if (n === 0) rime(c, g); BOUGH.set(n, c); } return [c, -12, -12, 310, 230];
}
/** each draws the corner at 0,0 into +x, +y; side 0 left, 1 right (mirrored) */
const CORNER = {
  halloween(g, t, side, season) { if (side && season != null) branch(3)(g, t); F.web(g, side ? 96 : 138, t); F.spider(g, t, side ? 46 : 74, side ? 66 : 92, 46 + 40 * (.5 + .5 * sin(t * .35 + side * 2)), side ? .95 : .72); },
  christmas(g, t, side) { branch("fir")(g, t); bauble(g, t, side ? 58 : 26, 36, side ? 46 : 84, side ? 9 : 11, side ? [240, 190, 84] : RED, 1); bauble(g, t, side ? 24 : 62, 40, side ? 92 : 40, side ? 12 : 8, side ? RED : [92, 146, 186], 2); },
  newyear: (g, t) => strings(g, t, "newyear", [[18, 168, 5], [46, 112, 3], [74, 70, 2]]),
  valentine: (g, t) => strings(g, t, "valentine", [[18, 176, 5], [46, 122, 4], [74, 72, 2]]),
  sint: (g, t) => strings(g, t, "sint", [[20, 168, 4], [50, 108, 3]], 1.1),
  easter(g, t) { branch(1)(g, t); for (const [x, y, l, i] of [[34, 60, 46, 0], [66, 34, 40, 2], [16, 110, 52, 4]]) { const a = sin(t * .9 + i) * .05; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = css([250, 244, 236], .8); g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, l); g.stroke(); T.egg(g, S, 0, l + 22, 8.6, i); g.restore(); } },
  king: (g, t) => F.tied(g, S, t, 34, 232, 1, [[-14, 92, 15, ORANGE[0]], [16, 108, 16, ORANGE[1]], [2, 70, 14, ORANGE[2]], [2, 134, 14, ORANGE[0]]]),
  0: (g, t, side, season, frost) => branch(frost ? 0 : "fir")(g, t), 1: branch(1), 2: branch(2), 3: branch(3),
};
/** along the whole top of the screen */
const TOP = {
  christmas(g, t, w) { for (const [r, y0, sag, n] of [[0, -12, 34, 15], [1, -22, 22, 12]]) for (let s = 0; s < 3; s++) hang(g, [w * (s / 3 - r * .12), y0], [w * ((s + 1) / 3 + r * .05), y0], sag, n, (x, y, _, i) => { const k = BULB[(i + s) % 5]; screen(g, () => glow(g, x, y + 7, 24, k, .7 + .3 * sin(t * 1.5 + i * 2 + s))); g.fillStyle = css(k); ell(g, x, y + 7, 3.9, 5.4); g.fillStyle = css([44, 54, 48]); g.fillRect(x - 2, y - 1, 4, 4); }, css([30, 40, 34], .8), t); },
  king(g, t, w) { for (let s = 0; s < 3; s++) hang(g, [w * s / 3, -8], [w * (s + 1) / 3, -8], 18, 15, (x, y, a, i) => pennant(g, x, y, a, 21, 25, css(i % 5 === 4 ? ORANGE[2] : ORANGE[i % 2])), css([60, 50, 46], .7), t); },
};
/** frost: there is snow on the winter branch. q: the size; phone: the corners are full there, so only what hangs along the top and a small branch or web */
export function festCorners(g, t, w, { day, season, frost }, q, phone) {
  const what = day || season; g.save(); g.scale(q, q); TOP[day]?.(g, t, w / q); g.restore(); const f = CORNER[what]; if (!f || phone && ["newyear", "valentine", "sint", "king"].includes(what)) return;
  for (const side of [1, 0]) { const z = q * (day === "halloween" && season == null || ["christmas", "newyear", "valentine", "sint", "king"].includes(day) ? 1 : side ? .68 : day ? .9 : .78); g.save(); if (side) { g.translate(w, 0); g.scale(-z, z); } else g.scale(z, z); f(g, t, side, season, frost); g.restore(); }
}
