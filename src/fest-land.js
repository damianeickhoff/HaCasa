// Holidays and seasons in the live landscapes (land.js calls this for each layer of a frame), and the same things loose over
// any other background (festLoose, drawn by fest.js). What day it is and what is switched on is decided in fest.js; here it
// arrives as { day, season, top }: the holiday, whether the season shows, and whether this is the day itself. The hour, the light,
// the moon and the weather are always the real ones: nothing here changes the sky but the look of the moon around Halloween (festMoon), and what needs snow, frost or the dark waits for it.
// p: the landscape's Picture. What stands still is painted once per light (ground, seasonTrees); what moves, every frame.
import { H, MID, clamp, smooth, lerp, mix, rnd, noise, edge } from "./land-kit.js";
import { css, ell } from "./land-life.js";
import * as T from "./fest-things.js";
import * as F from "./fest-figures.js";
import { drawPine, farPine } from "./land-art.js";
const { sin, cos, wrap, mul, W3, BULB, glow, screen, hang, pennant, bit } = T, plain = c => c;
const ORANGE = [[244, 130, 36], [250, 162, 74]], CREAM = [250, 250, 246];

/** things that fall or drift over the whole picture, near ones big and few. up: they rise. e: { x0, vw, m, sh, loose, still }, m: the light and the weather (moment in land.js) */
const AIRY = { petal: 1, leaf: 1, fluff: 1 };
function drift(g, t, { x0, vw, m, sh, loose, still }, kind, n, { v = 34, size = 5.5, up, y0 = 0 } = {}) {
  if (still) return;   // hanging in the air they would look like dirt on the screen
  const { wind, dir } = m; n = Math.round(n * clamp(vw / 1440, .35, 1.6) * (AIRY[kind] ? .45 + clamp(wind / 22, 0, 1.3) : 1) * (kind === "flake" ? 1 : 1 - .6 * m.heavy));   // more comes off the trees when it blows, and less hangs in the air when it rains
  for (let i = 0; i < n; i++) {
    const d = rnd(i, 1) ** 1.7, sp = v * (.5 + d * 1.1), h = H - y0 + 80, fall = wrap(rnd(i, 2) * h + t * sp, h), q = size * (.55 + d * 1.15) * (loose ? 1.45 : 1), w = vw + 160;
    const x = x0 - 80 + wrap(rnd(i, 3) * w + t * (6 + wind * .9) * dir * (.4 + d) + sin(t * (.5 + rnd(i, 4) * .5) + i * 2) * (16 + 26 * d), w), y = up ? H + 40 - fall : y0 - 40 + fall;
    g.globalAlpha = .55 + .45 * d; bit(g, kind, x, y, q, kind === "heart" ? sin(t + i) * .3 : sin(t * .8 + i) * 1.1 + i, i, sh, sin(t * (1 + rnd(i, 5)) + i * 3));
  }
  g.globalAlpha = 1;
}
/** a place on the foreground: u across (0 – 1), d from the far side to close by (0 – 1); k = how big things are there */
function spot(p, u, d) {
  const { x0, vw, o } = p, out = p.b.out, x = x0 + u * vw, w = clamp(vw / 900, .62, 1); if (o.page) d = .86 + d * .14;
  if (o.scene === "city") { const near = d > .55; return { x, y: near ? 896 : 813, k: (near ? 1.12 : .86) * w }; }
  if (o.scene === "lake") { const y = lerp(out.shore(x) + 16, 890, d); return { x, y, k: (.95 + (y - 780) / 260) * w }; }
  const q = out.ground(x, lerp(1050, 415, d ** .75)); return { x, y: Math.min(892, q.y), k: (q.k * .72 + .1) * w };
}
/** a place on the hill across, where the animals walk too. Behind a page that is the only ground you see: the rest is behind the cards.
 *  k = how big a figure is there, next to the trees around it */
function far(p, u) { const w = p.b.out.way; if (!w) return null; const c = clamp(p.vw / 1600, .5, 1), a = Math.max(w.x0, p.x0), b = Math.min(w.x1, p.x0 + p.vw), x = lerp(a, b, narrow(p) ? .13 + u * .74 : u); return { x, y: w.y(x), k: (w.k + .1) * (.7 + .3 * c) }; }
/** among the mountains it is a clearing in the trees, with room for less */
const narrow = p => p.b.out.way.x1 - p.b.out.way.x0 < 620;
/** somebody who crosses that hill, every so many seconds, at v units a second: draw(x, y, k, the way they went, flip) */
function crossing(p, t, every, v, draw) { const w = p.b.out.way; if (!w || p.still) return; const n = Math.floor(t / every), d = (t - n * every) * v, flip = n % 2 === 1, x = flip ? p.x0 + p.vw + 40 - d : p.x0 - 40 + d; if (d < p.vw + 80) draw(x, w.y(x), far(p, 0).k, d, flip); }
/** nothing falls and you can see around you */
const dry = m => !(m.heavy || m.hail || m.fog);
const grassy = p => p.o.scene === "mountains" || p.o.scene === "lake";
function patch(g, p, kinds, n, seed, size) {
  const L = [...Array(n)].map((_, i) => { const c = Math.floor(rnd(i, seed) * 7), u = .04 + rnd(c, seed + 1) * .92 + (rnd(i, seed + 2) - .5) * .13; return [spot(p, clamp(u, .01, .99), clamp(rnd(c, seed + 3) * .9 + (rnd(i, seed + 4) - .5) * .25, .02, 1)), kinds[(c + (i % 4 ? 0 : 1)) % kinds.length], i]; }).sort((a, b) => a[0].y - b[0].y);
  for (const [q, kind, i] of L) T.flower(g, p.m.shade, q.x, q.y, q.k * size * (.8 + rnd(i, 9) * .4), kind, (rnd(i, seed + 5) - .5) * 2.4);
}
/** how far a foreground tree leans at height u (0 – 1): the same sum as Picture.tree */
const bend = (p, t, tr, i) => { const { m } = p, w = m.wind, a = tr.buf.t * (.004 + w * .00055), b = a * (.55 * sin(t * (1 + w * .012) + i * 1.7) + .28 * sin(t * 2.7 + i) + .18 * sin(t * .37 + i * 3)) + a * .7 * m.dir * clamp(w / 40); return u => b * u * u * 2; };
const between = (p, f) => { const L = p.b.out.lamps || []; for (let i = 1; i < L.length; i++) f(L[i - 1], L[i], i); };

/* ---------- the seasons: 0 winter, 1 spring, 2 summer, 3 autumn. ground: painted once, near and air: every frame ---------- */
const SEASON = {
  1: { ground: (g, p) => { if (grassy(p)) patch(g, p, ["daffodil", "crocus", "daffodil"], 120, 31, 1.35); }, 
    far(g, t, p) { if (!grassy(p)) return; [[.3, 1], [.34, 0], [.66, 1], [.71, 0]].forEach(([u, f], i) => { const q = far(p, u); F.lamb(g, p.m.shade, t + i, q.x, q.y, q.k * .95, !!f, i); }); },
    near(g, t, p) { const { day } = p.o.fest; if (p.o.page || !grassy(p) || p.m.dark > .5 || day === "easter") return; const u = day === "king" ? .42 : .3, q = spot(p, u, .5), r = spot(p, u + .045, .42);   // Easter has its own, and the flag stands at .31
      F.rabbit(g, p.m.shade, t, q.x, q.y, 1.05 * q.k); F.rabbit(g, p.m.shade, t + 4, r.x, r.y, .8 * r.k, 0, true); },
    air: (g, t, e) => drift(g, t, e, "petal", 60, { v: 30, size: 5.4 }) },
  2: {
    ground: (g, p) => { if (grassy(p)) patch(g, p, ["poppy", "daisy", "sunflower", "poppy"], 120, 47, 1.35); },
    near(g, t, p) { const { m } = p, out = m.dark < .5 && dry(m); if (!p.o.page && p.o.scene !== "city" && out && m.cover < .8) { const q = spot(p, .27, .42); F.parasol(g, p.m.shade, t, q.x, q.y, 1.5 * q.k); F.ball(g, p.m.shade, t, q.x + 74 * q.k, q.y + 4, 1.1 * q.k); } if (grassy(p) && out && m.wind < 35) for (let i = 0; i < 9; i++) { const a = t * (.22 + rnd(i, 1) * .16) + i * 2.4; T.butterfly(g, p.m.shade, t, i, p.x0 + p.vw * (.12 + .76 * rnd(i, 2)) + sin(a) * 90 + sin(a * 2.7) * 24, (p.o.page ? 850 : 742) + rnd(i, 3) * 60 + sin(a * 1.9) * 26, 1.5 + rnd(i, 4) * .7); } },
    air: (g, t, e) => dry(e.m) && drift(g, t, e, "fluff", 26, { v: 12, size: 7, y0: 200 }),
  },
  3: {
    ground(g, p) {
      const sh = p.m.shade; for (let i = 0; i < 190; i++) { const c = i % 3 ? onLeft(p) ? .25 : .8 : rnd(i, 5), q = spot(p, clamp(c + (rnd(i, 6) - .5) * (i % 3 ? .26 : 1), 0, 1), rnd(i, 7)); g.save(); g.translate(q.x, q.y); g.scale(1, .5); bit(g, "leaf", 0, 0, 4.4 * q.k, rnd(i, 8) * 6, i, sh, 1); g.restore(); }
      if (grassy(p)) for (const [u, d, k] of [[.3, .55, 1.9], [.317, .5, 1.3], [.62, .86, 2.2], [.605, .8, 1.4], [.735, .4, 1.6]]) { const q = spot(p, u, d); T.mushroom(g, sh, q.x, q.y, q.k * k); }
    },
    near(g, t, p) { if (p.o.page || !grassy(p)) return; const q = spot(p, .27, .6), s = p.m.shade; for (const [dx, dy, r] of [[-24, 0, 15], [22, 1, 14], [0, 5, 19]]) T.pumpkin(g, s, q.x + dx * q.k, q.y + dy, r * q.k, 0, 0, t, dx, 0); const u = wrap(t / 70, 2.2); if (u < 1 && !p.still) { const x = p.x0 - 40 + u * (p.vw + 80), z = spot(p, (x - p.x0) / p.vw, .3); F.hedgehog(g, s, t, x, z.y, .85 * z.k, u * 900 * 1.2); } },
    air: (g, t, e) => drift(g, t, e, "leaf", 54, { v: 44, size: 6.4 }),
  },
  0: {
    ground(g, p) {   // only when it freezes: hoarfrost, and ice when it freezes hard
      const { x0, vw, m } = p; if (!grassy(p) || m.frost < .05) return; g.globalAlpha = m.frost; const hoar = mix(m.L.haze, W3, .55 + .3 * m.day);
      if (p.o.scene === "lake" && m.ice > .05) {   // ice along the shore
        const S = p.b.out.shore; g.fillStyle = css(mix(hoar, [190, 220, 240], .4), .72); g.beginPath(); for (let x = x0; x <= x0 + vw + 8; x += 8) g.lineTo(x, S(x) - 30 - 16 * noise(x / 46, 3) - 5 * noise(x / 13, 7)); for (let x = x0 + vw + 8; x >= x0; x -= 8) g.lineTo(x, S(x) + 2); g.fill();
        g.strokeStyle = css(W3, .55); g.lineWidth = 1.1; for (let i = 0; i < 16; i++) { const x = x0 + rnd(i, 3) * vw, y = S(x) - 8 - rnd(i, 4) * 12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 16 + rnd(i, 5) * 26, y - 5 + rnd(i, 6) * 8); g.stroke(); }
      }
      g.strokeStyle = css(hoar, .78); g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 900; i++) { const q = spot(p, rnd(i, 1), rnd(i, 2) ** .8), l = 4.5 * q.k; g.moveTo(q.x, q.y); g.lineTo(q.x - l * .5, q.y - l * 1.3); g.moveTo(q.x, q.y); g.lineTo(q.x + l * .4, q.y - l * 1.5); } g.stroke();
    },
    near(g, t, p) { if (!grassy(p)) return; if (!p.o.page && p.m.snow && p.o.fest.day !== "christmas") { const q = spot(p, ["valentine", "sint"].includes(p.o.fest.day) ? .48 : .3, .45); F.snowman(g, p.m.shade, t, q.x, q.y, 1.5 * q.k); } if (p.m.frost < .05 || p.m.rain) return; const lake = p.o.scene === "lake"; for (let i = 0; i < 60; i++) { const a = Math.max(0, sin(t * (.9 + rnd(i, 7)) + i * 3)) ** 9; if (a < .05) continue; g.fillStyle = css(W3, a * p.m.frost); T.star(g, p.x0 + rnd(i, 8) * p.vw, (lake ? 800 : 690) + rnd(i, 9) * (lake ? 90 : 190), 4.5, 4, .18); } },   // it glitters
  },
};
/** the decorated trees on the hill behind a page: [where, how high] */
const XMAS = p => narrow(p) ? [[.16, 46], [.33, 60], [.5, 74], [.68, 54], [.85, 44]] : [[.16, 46], [.285, 58], [.315, 40], [.52, 74], [.56, 44], [.69, 54], [.84, 48]];
/** what a holiday puts on that hill, and how many units beside it stay clear: a tree of the season doesn't stand in it or in front of it */
const BUSY = { christmas: [p => XMAS(p).map(x => x[0]), 58], halloween: [() => [.385], 96], king: [() => [.27, .5, .73], 64] };
const free = (p, x) => { const b = BUSY[p.o.fest.day]; return !b || b[0](p).every(u => Math.abs(far(p, u).x - x) > b[1]); };
/** the big tree of the season stands on the left: on the right it would hide the old house, or the little trees on the hill */
const onLeft = ({ o, vw }) => o.scene === "mountains" && vw > 900 && ["halloween", "christmas"].includes(o.fest.day);
/** the trees that show the season: one big one, or a row of small ones along the quay. All the same one: { at: [[x, y]], buf },
 *  buf like the pines' (land-art.js), so they stand and sway the same way */
export function seasonTrees(p) {
  const { o, vw, s, m } = p, season = m.season; if (!o.fest.season || o.scene === "dunes") return null;
  const tree = (h, robin) => { const W = h * 1.15; return { W, t: h, w: Math.round(W * s), h: Math.round(h * s), local: true, paint(g, m) { const L = T.broad(g, m.shade, h, season); if (robin && season === 0) { const b = L.filter(l => l[6] === 3)[3]; if (b) T.robin(g, m.shade, b[3], b[4] - 6, 1.15); } } }; };
  if (o.scene === "city") { const at = []; between(p, (a, b) => at.push([(a + b) / 2 + 12, 815])); return { at, buf: tree(92) }; }
  if (o.page) { const at = (p.b.out.way && narrow(p) ? [.02, .56, 1] : [.12, .235, .47, .6, .79, .9].slice(vw < 800 ? 2 : 0)).map(u => far(p, u)).filter(q => q && free(p, q.x)).map((q, i) => [q.x, q.y + 3 + i % 2 * 3]); return at.length ? { far: true, at, buf: tree(74 * clamp(vw / 1400, .7, 1)) } : null; }
  const x = onLeft(p) ? p.x0 + vw * .25 : Math.min(edge(1268, vw), p.x0 + vw * .72); return { at: [[x, o.scene === "lake" ? p.b.out.shore(x) + 16 : p.b.out.ground(x, 640).y]], buf: tree(285 * clamp(vw / 1200, .62, 1), true) };
}
/** what stands where the animals stop to graze: [x, how far on both sides]. They walk behind it, and look for a spot beside it */
export function standing(p, trees) {
  const { o } = p, { day, season } = o.fest, L = (trees?.at || []).map(([x]) => [x, o.page ? 16 : o.scene === "lake" ? 34 : 105 * clamp(p.vw / 1200, .62, 1)]), at = (u, d, w) => { const q = spot(p, u, d); L.push([q.x, w * q.k]); };
  if (o.page) { const b = p.b.out.way && BUSY[day]; if (b) for (const u of b[0](p)) L.push([far(p, u).x, day === "halloween" ? 60 : 20]); return L; }
  if (day === "christmas") at(o.scene === "dunes" ? .36 : .58, .2, 92); if (day === "king") at(.31, .1, 40);
  if (o.scene === "lake") for (const [u, d, w] of { sint: [[.34, .72, 70], [.42, .68, 90]], halloween: [[.365, .45, 70], [.62, .5, 40], [.69, .8, 80]], easter: [[.34, .55, 60], [.66, .66, 50]], valentine: [[.315, .5, 60]] }[day] || []) at(u, d, w);   // the shore is narrow: what lies there reaches up to the water
  return L;
}
/** the leaves or blossom under that tree */
function fallen(g, p, { at: [[x, y]], buf: { t: h } }) {
  const sh = p.m.shade; if (p.m.season === 3) for (let i = 0; i < 46; i++) { g.save(); g.translate(x + (rnd(i, 1) + rnd(i, 2) - 1) * h * .5, y + (rnd(i, 3) - .4) * h * .09); g.scale(1, .45); bit(g, "leaf", 0, 0, 4.6, rnd(i, 4) * 6, i, sh, 1); g.restore(); }
  if (p.m.season === 1) for (let i = 0; i < 40; i++) { g.fillStyle = css(sh([250, 206, 216], .8)); ell(g, x + (rnd(i, 1) + rnd(i, 2) - 1) * h * .46, y + (rnd(i, 3) - .4) * h * .08, 2.4, 1.2); }
}

/* ---------- the holidays. ground: painted once. sky: behind the land. far: in front of the mountains, so what flies there is near
 * and not a giant in the distance. water, near, front (over the trees), air (in front of everything; e.loose: over any other background) ---------- */
/** where the bats turn and the witch comes past: the real moon when it is there to see, else the middle of the sky */
const bats = (m, n) => Math.round(n * (.3 + .7 * clamp(m.dark * 2)));   // a few by day, all of them in the evening
function aloft({ x0, vw, m }) { const v = m.moonUp * m.dark * (1 - m.gk) * smooth(.05, .3, m.moon.lit); return [lerp(x0 + vw * .52, clamp(m.mp.x, x0 + vw * .12, x0 + vw * .88), v), lerp(m.hz - 250, clamp(m.mp.y, 130, m.hz - 170), v)]; }
/** a decorated tree: the same pine as the others in that landscape. Close by it has their two halves, their shadow and sways along; far away it is one flat shape */
function tree(g, t, p, x, y, h, D) {
  const { m } = p, b = bend(p, t, { buf: { t: h } }, x % 7)(1) * .5, k = clamp(m.L.sunK); g.globalAlpha = .2 + .2 * k; g.fillStyle = "rgb(8,14,14)"; ell(g, x - m.L.d[0] * 24 * k * h / 200, y - 2, h * .21, h * .037); g.globalAlpha = 1;   // literal: drawn scene
  g.save(); g.transform(1, 0, -b / h, 1, x, y); drawPine(g, m, h); g.restore(); T.baubles(g, m.shade, t, x, y - h * .06, h * .95, .27, 54, D, u => b * u); if (D > .15) screen(g, () => glow(g, x + b, y - h, h * .2, [255, 214, 120], .8 * D)); g.fillStyle = css(T.starCol(m.shade, D)); T.star(g, x + b, y - h * 1.01, h * .05);
}
function small(g, t, p, x, y, h, D) {
  const { m } = p; farPine(g, m, x, y, h, .1); for (let i = 0, n = Math.round(h / 3.6); i < n; i++) { const u = .1 + .78 * i / n, w = h * .15 * (1 - u * .9), X = x + (rnd(i, 3) * 2 - 1) * w, Y = y - h * u, c = BULB[i % 5]; if (D > .15) screen(g, () => glow(g, X, Y, 4.6, c, D * (.65 + .35 * sin(t * (1.2 + rnd(i, 4)) + i * 2)))); g.fillStyle = css(mix(mix(c, m.L.haze, .18 * (1 - D)), W3, .3 * D)); ell(g, X, Y, .95, .95); }
  if (D > .15) screen(g, () => glow(g, x, y - h, h * .3, [255, 214, 120], .7 * D)); g.fillStyle = css(T.starCol(m.shade, D)); T.star(g, x, y - h, 1.4 + h * .035);
}
const DAY = {
  halloween: {
    far(g, t, p) {
      const s = p.m.shade, lit = clamp(p.m.dark * 1.3), h = far(p, .385);
      if (h) {   // an old house on the hill, with its graves
        for (const [u, i] of [[.3, 0], [.325, 1], [.345, 2], [.43, 1], [.452, 0]]) { const q = far(p, u); F.grave(g, s, q.x, q.y + 2, q.k * .8, i); }
        F.haunted(g, s, t, h.x, h.y + 3, h.k * 2.05, lit); for (const [u, r, f] of [[.365, 4.6, 1], [.408, 5.6, 2], [.6, 6, 1], [.616, 4.4, 2], [.7, 5.6, 1], [.22, 5, 2]]) { const q = far(p, u); T.pumpkin(g, s, q.x, q.y + 3, r * (p.o.page ? 1.2 : 1), lit, f, t, u * 40); }
      }
      const [X, Y] = aloft(p), c = css(mix(p.m.zen, [20, 14, 28], .82)), w = Math.min(1, p.vw / 1100);
      for (let i = 0; i < bats(p.m, 13); i++) { const a = t * (.2 + rnd(i, 1) * .14) * (i % 2 ? -1 : 1) + i * 1.9; T.bat(g, X + cos(a) * (120 + rnd(i, 2) * 330) * w, Y + 34 + sin(a * 1.4) * (46 + rnd(i, 3) * 120), 10 + rnd(i, 4) * 11, sin(t * (9 + rnd(i, 5) * 3) + i * 2), c); }
      const u = wrap(t / 26, 1.7); if (u < 1 && p.m.dark > .25 && !p.still) F.witch(g, c, t, p.x0 - 90 + u * (p.vw + 180), Y + 60 - sin(u * Math.PI) * 74, .86);   // past the moon
    },
    near(g, t, p) { if (p.o.page) return; const sh = p.m.shade; for (const [u, d, i] of [[.14, .34, 0], [.185, .28, 1], [.84, .44, 2]]) { const q = spot(p, u, d); F.grave(g, sh, q.x, q.y, 1.15 * q.k, i); } const z = spot(p, .62, .5); F.cat(g, sh, t, z.x, z.y, .95 * z.k); const lit = clamp(p.m.dark * 1.2); for (const [u, d, r, face] of [[.49, .02, 9, 1], [.24, .1, 12, 1], [.6, .16, 13, 2], [.36, .42, 19, 1], [.385, .5, 13, 2], [.335, .5, 11, 0], [.69, .78, 27, 1], [.655, .84, 15, 0], [.735, .86, 18, 2]]) { const q = spot(p, u, d); T.pumpkin(g, p.m.shade, q.x, q.y, r * q.k * 1.15, face ? lit : 0, face, t, u * 40); } },
    front(g, t, p) { if (p.o.page) return; const u = wrap(t / 17, 1), a = smooth(.04, .2, u) * smooth(.75, .58, u) * clamp(p.m.dark * 1.5), q = spot(p, .2, .12); if (a > .01) T.ghost(g, t, q.x + 40 * smooth(0, .4, u), q.y - 6, .9, a); },
    air(g, t, e) {
      if (!e.loose) return; for (let i = 0; i < bats(e.m, 14); i++) { const k = rnd(i, 4), w = e.vw + 300; T.bat(g, e.x0 - 150 + wrap(rnd(i, 1) * w + t * (30 + k * 46) * (i % 3 ? 1 : -1), w), 90 + rnd(i, 2) * 420 + sin(t * .9 + i * 2) * 34, 12 + k * 22, sin(t * (8 + rnd(i, 5) * 3) + i), "rgb(20,16,28)"); }   // literal: drawn scene
      const u = wrap(t / 30, 2); if (u < 1 && e.m.dark > .25 && !e.still) F.witch(g, "rgb(20,16,28)", t, e.x0 - 120 + u * (e.vw + 240), 250 - sin(u * Math.PI) * 90, 1.2);   // literal: drawn scene
    },
  },
  christmas: {
    far(g, t, p) {
      const { x0, vw, m } = p, c = p.b.out.cabin, D = m.dark;
      if (p.o.page && far(p, 0)) for (const [u, h] of XMAS(p)) { const q = far(p, u); if (q) small(g, t + u * 9, p, q.x, q.y + 3, h * (q.k / .39), clamp(D * 1.4)); }
      else { const q = far(p, .33); if (q) for (const [dx, h] of [[0, 34], [26, 26], [-24, 24]]) small(g, t + dx, p, q.x + dx, q.y + 2, h, clamp(D * 1.4)); }
      if (c) { screen(g, () => { for (let i = 0; i < 11; i++) { const u = i / 10; glow(g, c.x - 4 + 36 * u, c.y + 1 - 14 * (1 - Math.abs(u - .5) * 2), 6, BULB[i % 5], D * (.7 + .3 * sin(t * 2 + i))); } }); small(g, t, p, c.x + 52, c.y + 15, 38, D); }
      const u = wrap(t / 34, 2.4); if (u > 1 || D < .3) return;   // the sleigh comes by in the dark, now and then
      const X = x0 - 260 + u * (vw + 560), Y = 250 - sin(u * Math.PI) * 110; T.sleigh(g, css(mix(m.zen, [12, 14, 28], .75)), t, X, Y, .82, -.13 * cos(u * Math.PI));
      screen(g, () => { for (let i = 0; i < 16; i++) { const v = wrap(t * .5 + i / 16, 1); glow(g, X - 50 - v * 190, Y + 4 + sin(i * 4) * 14 + v * 26, 7, [255, 224, 150], (1 - v) * .8); } });
    },
    near(g, t, p) {
      const { m, o } = p, sh = m.shade, D = clamp(m.dark * 1.3);
      if (o.scene === "city") {
        between(p, (a, b, i) => hang(g, [a, 728], [b, 728], 26, 15, (x, y, _, j) => { const k = BULB[(i + j) % 5]; if (D > .15) screen(g, () => glow(g, x, y + 4, 11, k, D)); g.fillStyle = css(mix(k, W3, .3)); ell(g, x, y + 3.6, 2.1, 2.8); }, css(sh([50, 54, 62])), t));
        const x = MID + p.vw * .13; tree(g, t, p, x, 818, 200, D); T.gifts(g, sh, x, 818, .9); return;
      }
      if (o.page) return; const dunes = o.scene === "dunes"; if (dunes && D > .15) screen(g, () => { for (const q of p.b.out.palms) for (let i = 0; i < 22; i++) { const u = i / 22; glow(g, q.x + sin(i * 1.5) * 4 + (q.i % 2 ? 1 : -1) * (12 + q.i * 5) * q.k * u * u, q.y - 132 * q.k * u, 8, BULB[i % 5], D); } });
      const q = spot(p, dunes ? .36 : .58, o.page ? .6 : .2); if (D > .15) screen(g, () => { g.save(); g.translate(q.x, q.y); g.scale(1, .28); glow(g, 0, 0, 210, [255, 190, 110], .4 * D); g.restore(); }); tree(g, t, p, q.x, q.y, (dunes ? 150 : 178) * q.k, D); T.gifts(g, sh, q.x, q.y, q.k); if (!dunes && m.snow) F.snowman(g, sh, t, q.x - 128 * q.k, q.y + 8, 1.35 * q.k);
    },
    front(g, t, p) {
      const D = clamp(p.m.dark * 1.3); (p.b.out.trees || []).forEach((tr, i) => { const b = bend(p, t, tr, i), h = tr.buf.t; T.baubles(g, p.m.shade, t, tr.x, tr.y - h * .06, h * .95, .27, 64, D, b); if (D > .15) screen(g, () => glow(g, tr.x + b(1), tr.y - h, 30, [255, 214, 120], D)); g.fillStyle = css(T.starCol(p.m.shade, D)); T.star(g, tr.x + b(1), tr.y - h, 8); });
    },
    air(g, t, e) {
      if (!e.loose) return; const u = wrap(t / 36, 2); if (u < 1 && e.m.dark > .3 && !e.still) { const X = e.x0 - 260 + u * (e.vw + 560), Y = 230 - sin(u * Math.PI) * 120; T.sleigh(g, "rgba(20,24,34,.9)", t, X, Y, .9, -.13 * cos(u * Math.PI)); screen(g, () => { for (let i = 0; i < 16; i++) { const v = wrap(t * .5 + i / 16, 1); glow(g, X - 55 - v * 190, Y + 4 + sin(i * 4) * 14 + v * 26, 8, [255, 224, 150], (1 - v) * .9); } }); }   // literal: drawn scene
    },
  },
  newyear: {   // the sky is full in the first two hours of the year; before and after, now and then one
    sky(g, t, p) { if (p.m.dark > .6 && !p.still) T.firework(g, t, p, party(p.m.at) ? 10 : 3, party(p.m.at) ? 135 : 92, 1); if (p.m.dark > .6) year(g, t, p, p.m.at, p.still); },
    far(g, t, p) {   // paper lanterns, let up from the hill
      if (p.m.dark < .4 || !dry(p.m) || p.m.wind > 30) return; const h = 640; for (let i = 0; i < 16; i++) { const u = wrap(rnd(i, 1) * h + t * (11 + rnd(i, 2) * 9), h), x = p.x0 + p.vw * (.05 + .9 * rnd(i, 3)) + sin(t * .3 + i) * 22, y = p.m.hz + 30 - u, k = .55 + rnd(i, 4) * .7, a = smooth(0, 70, u) * (1 - smooth(h - 160, h, u)); g.globalAlpha = a; screen(g, () => glow(g, x, y, 30 * k, [255, 170, 80], .75 * a)); g.fillStyle = css([252, 190, 104]); g.beginPath(); g.moveTo(x - 6 * k, y + 8 * k); g.quadraticCurveTo(x - 10 * k, y - 9 * k, x, y - 11 * k); g.quadraticCurveTo(x + 10 * k, y - 9 * k, x + 6 * k, y + 8 * k); g.fill(); g.fillStyle = css([255, 236, 176]); ell(g, x, y + 5 * k, 4 * k, 4.4 * k); } g.globalAlpha = 1;
    },
    air(g, t, e) { if (!e.loose) return; if (e.m.dark > .6 && !e.still) T.firework(g, t, e, party(e.m.at) ? 8 : 3, 150, 0); drift(g, t, e, "gold", 46, { v: 50, size: 4.6 }); },
  },
  valentine: {
    ground(g, p) { if (grassy(p)) for (let i = 0; i < 70; i++) { const q = spot(p, rnd(i, 1), rnd(i, 2)); g.fillStyle = css(p.m.shade([[214, 66, 88], [240, 140, 156]][i % 2], .7)); ell(g, q.x, q.y, 3 * q.k, 1.5 * q.k); } },
    far(g, t, p) { const { x0, vw, m } = p; T.heartBalloon(g, m.shade, t, x0 + wrap(vw * .2 + t * 4, vw + 200) - 60, 250, 1.2, m.dark); for (const [u, y, k, v] of [[.78, 330, .5, 2.6], [.44, 380, .34, 1.9], [.6, 190, .74, 3.2], [.02, 410, .28, 1.5]]) T.heartBalloon(g, m.shade, t + u * 9, x0 + wrap(vw * u + t * v, vw + 200) - 60, y, k, m.dark); const q = far(p, .5); if (q && grassy(p)) F.lovebirds(g, m.shade, t, q.x, q.y, q.k * .9); },
    near(g, t, p) { if (p.o.page || !grassy(p)) return; const q = spot(p, .3, .5); F.teddy(g, p.m.shade, t, q.x, q.y, 1.25 * q.k); F.letter(g, p.m.shade, q.x + 48 * q.k, q.y + 4, .9 * q.k, .1); },
    air(g, t, e) { drift(g, t, e, "rose", 30, { v: 30, size: 5.6 }); drift(g, t, e, "heart", 14, { v: 26, size: 8, up: 1 }); },
  },
  easter: {
    ground(g, p) {
      const sh = p.m.shade, green = grassy(p); if (green) patch(g, p, ["daffodil", "tulip", "daffodil"], 90, 63, 1.4); if (p.o.page) return;
      [[.52, .1, 5.6], [.62, .26, 6], [.6, .3, 7], [.86, .4, 8], [.2, .5, 8], [.247, .5, 8.6], [.225, .56, 7], [.73, .72, 13], [.42, .74, 12], [.447, .8, 10], [.705, .8, 10], [.4, .82, 9], [.757, .82, 11]].forEach(([u, d, r], i) => {
        const q = spot(p, u, d), R = r * q.k; g.globalAlpha = .2; g.fillStyle = "#14200f"; ell(g, q.x, q.y, R * 1.3, R * .24); g.globalAlpha = 1; T.egg(g, sh, q.x, q.y, R, i);   // literal: drawn scene
        if (green) { g.strokeStyle = css(sh([112, 150, 92], .5)); g.lineWidth = 1.6; g.beginPath(); for (let j = -3; j <= 3; j++) { const x = q.x + j * R * .36; g.moveTo(x, q.y + 2); g.lineTo(x + (j % 2 ? 3 : -2), q.y - R * (.5 + rnd(i * 7 + j + 3, 2) * .5)); } g.stroke(); }
      });
    },
    far(g, t, p) { const s = p.m.shade, big = p.o.page ? 1.25 : 1; if (!far(p, 0)) return; for (const [u, i] of [[.36, 0], [.39, 2], [.47, 4], [.585, 1], [.61, 3], [.74, 5], [.2, 2]]) { const q = far(p, u); T.egg(g, s, q.x, q.y + 3, 4.4 * big, i); } crossing(p, t, 34, 34, (x, y, k, d, flip) => { const u = wrap(d / 26, 1), h = u < .55 ? sin(u / .55 * Math.PI) : 0; F.rabbit(g, s, t, x, y, k * 1.05, h, flip); }); if (!p.o.fest.season && grassy(p)) SEASON[1].far(g, t, p); },
    near(g, t, p) { if (p.o.page) return; const s = p.m.shade, q = spot(p, .34, .55), r = spot(p, .66, .66), c = spot(p, .285, .7); F.basket(g, s, q.x, q.y, 1.3 * q.k); F.rabbit(g, s, t, r.x, r.y, 1.3 * r.k, 0, true); F.chick(g, s, t, c.x, c.y, c.k, 0); },
    air(g, t, e) { if (e.loose) drift(g, t, e, "petal", 44, { v: 28, size: 6 }); },
  },
  king: {
    ground(g, p) { if (grassy(p)) patch(g, p, ["tulip"], p.o.page ? 60 : 150, 77, p.o.page ? 1.1 : 1.5); },
    far(g, t, p) {
      const n = wrap(t / 38, 1.6), c = -.12; if (n < 1 && !p.still && p.m.dark < .4 && p.m.cover < .85 && dry(p.m)) { const X = p.x0 - 60 + n * (p.vw + 900), Y = p.m.hz - 250 - n * 60; [[0, [214, 54, 58]], [26, [250, 250, 250]], [52, [58, 92, 180]]].forEach(([dy, col], i) => { const x = X - Math.abs(i - 1) * 34, y = Y + dy, l = g.createLinearGradient(x - 760, 0, x, 0); l.addColorStop(0, css(col, 0)); l.addColorStop(.6, css(p.m.shade(col, .7), .6)); l.addColorStop(1, css(p.m.shade(col, .7), .9)); g.fillStyle = l; g.beginPath(); g.moveTo(x - 14, y); for (let d = 20; d <= 760; d += 40) g.lineTo(x - d, y - d * c * .5 - 2 - d * .016 - sin(d * .03 + i + t * .4) * d * .004); for (let d = 760; d >= 20; d -= 40) g.lineTo(x - d, y - d * c * .5 + 2 + d * .016); g.fill(); g.save(); g.translate(x, y); g.rotate(c * .5); g.fillStyle = css(p.m.shade([84, 92, 110])); g.beginPath(); g.moveTo(17, 0); g.lineTo(2, -2.4); g.lineTo(-9, -9); g.lineTo(-6, -2); g.lineTo(-15, -5); g.lineTo(-13, 0); g.lineTo(-15, 4); g.lineTo(-6, 2); g.lineTo(-5, 8); g.lineTo(3, 2); g.fill(); g.restore(); }); }   // three jets, red, white and blue
      if (p.o.page) { const q = far(p, .5); if (q) for (const u of [.27, .5, .73]) { const z = far(p, u); T.dutchFlag(g, p.m.shade, t + u * 8, z.x, z.y + 2, 62, .46, 1); } } crossing(p, t, 48, 20, (x, y, k, d, flip) => { if (!flip && p.m.dark < .7) F.parade(g, p.m.shade, t, x, y + 2, k * 1.02, d / k); });
      for (let i = 0; i < 12; i++) { const u = wrap(rnd(i, 1) * 820 + t * (16 + rnd(i, 2) * 12), 820); g.globalAlpha = smooth(0, 90, u); T.balloon(g, p.m.shade, p.x0 + p.vw * (.06 + .88 * rnd(i, 3)) + sin(t * .5 + i) * 18, p.m.hz + 20 - u, .8 + rnd(i, 4) * .7, i % 5 === 4 ? CREAM : ORANGE[0], t + i); } g.globalAlpha = 1; },
    water(g, t, p) { const city = p.o.scene === "city"; for (let i = 0; i < 3; i++) { const w = p.vw + 260, x = p.x0 - 130 + wrap(rnd(i, 6) * w + t * (9 + i * 3), w), y = city ? 742 + i * 13 : p.o.page ? 626 + i * 5 : 700 + i * 22, k = city ? 1 : p.o.page ? .45 : .9; g.save(); g.translate(x, y + sin(t * 1.3 + i) * .9); g.scale(k, k); T.partyBoat(g, p.m.shade, t, i); g.restore(); } },
    near(g, t, p) {
      const { m, o } = p, sh = m.shade; if (o.scene === "city") { (p.b.out.lamps || []).forEach((x, i) => T.dutchFlag(g, sh, t + i, x, 800, 84, .62, 1)); between(p, (a, b) => hang(g, [a, 758], [b, 758], 18, 12, (x, y, r, i) => pennant(g, x, y, r, 13, 16, css(sh(ORANGE[i % 2], .8))), css(sh([120, 100, 90])), t)); return; }
      if (o.page) return; const q = spot(p, .31, .1); T.dutchFlag(g, sh, t, q.x, q.y, 210 * q.k, 1.15 * q.k, 1);
    },
    front(g, t, p) { if (p.o.scene === "city" || p.o.page) return; const L = p.b.out.trees || [], sh = p.m.shade, l = L[2], r = L[4], A = l ? [l.x, l.y - l.buf.t * .8] : [p.x0 - 10, 620], B = r ? [r.x, r.y - r.buf.t * .8] : [p.x0 + p.vw + 10, 620]; hang(g, A, B, 46, Math.round((B[0] - A[0]) / 34), (x, y, a, i) => pennant(g, x, y, a, 21, 26, css(sh(i % 6 === 5 ? CREAM : ORANGE[i % 2], .8))), css(sh([120, 100, 90])), t); },
    air(g, t, e) { drift(g, t, e, "orange", 40, { v: 46, size: 4.8 }); },
  },
  sint: {
    far(g, t, p) { crossing(p, t + 20, 62, 26, (x, y, k, d, flip) => { if (!flip) F.saint(g, p.m.shade, t, x, y + 2, k * .92, d / (k * .92)); }); },   // over the hill on his horse
    ground(g, p) { if (p.o.page) return; const sh = p.m.shade, q = spot(p, .34, .72), r = spot(p, .395, .68); T.shoe(g, sh, q.x, q.y, 1.25 * q.k); T.sack(g, sh, r.x, r.y, q.k); for (let i = 0; i < 14; i++) { g.fillStyle = css(sh([156, 100, 58], .6)); ell(g, q.x + (rnd(i, 1) - .2) * 150 * q.k, q.y + 6 + rnd(i, 2) * 14, 3.4 * q.k, 2.6 * q.k); } },
    water(g, t, p) {
      const { m, o, vw, x0 } = p, sh = m.shade, city = o.scene === "city", k = o.page ? .48 : city ? .86 : 1.15, y = city ? 752 : o.page ? 632 : 716, w = vw + 360, x = x0 - 180 + wrap(180 + vw * .4 + t * 11, w); g.save(); g.translate(x, y + sin(t) * 1.2); g.scale(k, k);
      g.globalAlpha = .24; g.fillStyle = css(sh([44, 54, 78], .25)); g.fillRect(-110, 0, 220, 18); g.fillStyle = css(sh([246, 240, 226], .6)); g.fillRect(-62, 18, 112, 18); g.globalAlpha = 1; g.fillStyle = css(mix(m.hor, W3, .4), .4); ell(g, -150, 4, 70, 2.4); T.steamer(g, sh, t, m.dark); g.restore();
    },
  },
};
/** the new year written in sparks, over the fireworks */
const YEAR = new Map();
function year(g, t, p, at, still) {
  if (p.o.page || !party(at)) return; const y = String(at.getFullYear()); let L = YEAR.get(y); if (!L) { const c = document.createElement("canvas"), f = c.getContext("2d", { willReadFrequently: true }); c.width = 260; c.height = 90; f.font = "800 92px system-ui, sans-serif"; f.textAlign = "center"; f.textBaseline = "middle"; f.fillText(y, 130, 50); const d = f.getImageData(0, 0, 260, 90).data; L = []; for (let Y = 2; Y < 90; Y += 6) for (let X = 2; X < 260; X += 6) if (d[(Y * 260 + X) * 4 + 3] > 120) L.push([X - 130 + (rnd(X, Y) - .5) * 2.4, Y - 48 + (rnd(Y, X) - .5) * 2.4]); YEAR.set(y, L); }
  const u = still ? .4 : wrap(t / 16, 1); if (u > .62) return; const a = smooth(0, .05, u) * smooth(.62, .4, u), z = clamp(p.vw / 1100, .5, 1.25), X = p.x0 + p.vw * .5, Y = p.m.hz - 250 + smooth(.36, .62, u) * 30;
  screen(g, () => { glow(g, X, Y, 260 * z, [255, 190, 100], .16 * a); L.forEach(([x, y], i) => { const b = a * (.6 + .4 * sin(t * 7 + i * 2.3)) * (u < .05 + rnd(i, 3) * .05 ? 0 : 1); if (b > .03) glow(g, X + x * z * 1.5, Y + y * z * 1.5 + smooth(.4, .62, u) * rnd(i, 4) * 40, 7.4 * z, [255, 214, 130], b); }); });
}
const party = d => d.getMonth() === 0 && d.getHours() < 2;

/** one layer of a frame: "sky", "far", "water", "near" or "front" */
export function fest(step, g, t, p) {
  const { day, season } = p.o.fest, D = DAY[day], S = season ? SEASON[p.m.season] : null, put = f => { if (f) { g.save(); f(); g.restore(); } };
  put(S?.[step] && (() => S[step](g, t, p))); put(D?.[step] && (() => D[step](g, t, p)));
  if (step !== "front") return; const e = { x0: p.x0, vw: p.vw, m: p.m, sh: p.m.shade, still: p.still };
  put(S?.air && (() => S.air(g, t, e))); put(D?.air && (() => D.air(g, t, e)));
}
/** what stands still on the foreground, painted again when the light changes */
export function festGround(g, p, trees) {
  const { day, season } = p.o.fest, put = f => { g.save(); f(); g.restore(); };
  if (season) put(() => SEASON[p.m.season].ground?.(g, p)); if (trees && !trees.far && p.o.scene !== "city") put(() => fallen(g, p, trees)); put(() => DAY[day]?.ground?.(g, p));
}
/** how far the moon is a big orange one (0 – 1): around Halloween, in the dark. Only how it looks; where it stands and its phase are real */
export const festMoon = (m, { day }) => day === "halloween" ? smooth(.45, .8, m.dark) : 0;
/** loose, over a photo or any other background, vw units wide and 900 high. o: { day, season (0 – 3, or nothing), still },
 *  m: the light and the weather of now (moment in land.js). It only snows when it snows outside */
export function festLoose(g, t, vw, { day, season, still }, m) {
  const e = { x0: 0, vw, m, sh: plain, loose: true, still }; if (m.snow) drift(g, t, e, "flake", 110 * m.snow, { v: 30, size: 5 });
  for (const D of [SEASON[season], DAY[day]]) if (D?.air) { g.save(); D.air(g, t, e); g.restore(); }
}

/* ---------- on the page itself ---------- */
const flake = (g, x, y, r, c) => { g.strokeStyle = c; g.lineWidth = r * .17; g.lineCap = "round"; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, X = cos(a) * r, Y = sin(a) * r; g.moveTo(x, y); g.lineTo(x + X, y + Y); for (const d of [-.9, .9]) { g.moveTo(x + X * .55, y + Y * .55); g.lineTo(x + X * .55 + cos(a + d) * r * .34, y + Y * .55 + sin(a + d) * r * .34); } } g.stroke(); };
const flat = (g, c, f) => { g.fillStyle = css(c); f(); };
const STICKER = {
  halloween: (g, x, y, r, i, t, aura) => i % 2 ? T.bat(g, x, y, r * 1.25, .3, "rgb(46,38,62)") : T.pumpkin(g, plain, x, y + r * .8, r, 1, 1, t, i, aura),   // literal: drawn scene
  christmas(g, x, y, r, i, t, aura) { const c = BULB[i % 5]; if (aura) glow(g, x, y, r * 2.4, c, .6); flat(g, c, () => ell(g, x, y + r * .1, r * .62, r * .84)); flat(g, [60, 66, 62], () => g.fillRect(x - r * .26, y - r * 1.06, r * .52, r * .4)); g.globalAlpha = .65; flat(g, W3, () => ell(g, x - r * .2, y - r * .2, r * .13, r * .26)); },
  newyear: (g, x, y, r, i) => flat(g, [[244, 190, 74], [252, 226, 150]][i % 2], () => T.star(g, x, y, r)),
  valentine: (g, x, y, r, i) => flat(g, [[222, 76, 98], [244, 150, 164]][i % 2], () => T.heart(g, x, y, r * .86)),
  easter: (g, x, y, r, i) => T.egg(g, plain, x, y + r, r * .78, i + 1),
  king: (g, x, y, r, i) => pennant(g, x, y - r * .9, 0, r * 1.7, r * 2, css([ORANGE[0], [206, 56, 56], CREAM, [48, 78, 150]][i % 4])),
  sint: (g, x, y, r, i) => i % 2 ? T.gift(g, plain, x, y + r * .8, r * 1.5, r * 1.3, [64, 118, 168], [252, 240, 210]) : T.mitre(g, x, y, r * .9, "rgb(196,46,48)", "rgb(244,200,92)"),   // literal: drawn scene
  0: (g, x, y, r) => flake(g, x, y, r, "rgb(118,164,214)"),   // literal: drawn scene
  1(g, x, y, r) { flat(g, [248, 186, 202], () => { for (let j = 0; j < 5; j++) { const a = j * Math.PI * .4 - 1.57; ell(g, x + cos(a) * r * .5, y + sin(a) * r * .5, r * .42, r * .42); } }); flat(g, [246, 206, 110], () => ell(g, x, y, r * .24, r * .24)); },
  2(g, x, y, r) { flat(g, [246, 190, 62], () => T.star(g, x, y, r, 11, .68)); flat(g, [116, 74, 46], () => ell(g, x, y, r * .44, r * .44)); },
  3: (g, x, y, r, i) => bit(g, "leaf", x, y, r * .85, .9 + i, i, plain, 1),
};
/** one sticker of a holiday (its id) or a season (0 – 3), about 2r high; i: which of its colours, aura: with the glow around a light */
export function sticker(g, what, x, y, r, i = 0, t = 0, aura = 1) { g.save(); STICKER[what]?.(g, x, y, r, i, t, aura); g.restore(); }
/** a line of them along the top of something w wide */
export function garland(g, what, w, t) { const n = Math.max(2, Math.round(w / 118)), pad = 24; for (let s = 0; s < n; s++) hang(g, [pad + (w - pad * 2) * s / n, 1], [pad + (w - pad * 2) * (s + 1) / n, 1], 13, 4, (x, y, _, i) => sticker(g, what, x, y + 9.5, 8, s * 4 + i, t), "rgba(70,66,74,.65)", t); }   // literal: drawn scene
