// The planes overhead (planes.js) in the live landscape: the nearest few, small, each crossing the sky from side to side in
// front of the far mountains, with a contrail when it flies high and lights after dark. <hcn-planes> lies over the landscape
// and keeps a label beside each of them: the nearest says who it is and where it goes, the others their number. A tap opens the overview.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { extra } from "./land.js";
import { clamp, mix, MID } from "./land-kit.js";
import { css } from "./land-life.js";
import { flights, where, presence, planesCfg, planesIn, planesList } from "./planes.js";
import { homeAt } from "./astro.js";

const RAD = Math.PI / 180;
// the colour of the tail of some airlines, by ICAO code; any other gets a colour of its own from its code
const TAIL = { KLM: [30, 150, 210], TRA: [20, 160, 80], TFL: [230, 120, 40], DLH: [20, 36, 84], EWG: [150, 30, 80], BAW: [40, 70, 140], EZY: [236, 100, 20], EJU: [236, 100, 20], RYR: [24, 54, 130], WZZ: [198, 22, 130], AFR: [32, 50, 110], AUA: [214, 40, 48], SWR: [214, 34, 40], UAE: [200, 50, 46], THY: [200, 32, 40], QTR: [106, 26, 62], ETD: [186, 148, 84], SAS: [24, 40, 110], FIN: [28, 60, 140], IBE: [214, 60, 40], VLG: [240, 196, 40], TAP: [30, 140, 80], LOT: [26, 56, 120], DAL: [190, 36, 52], AAL: [60, 110, 170], UAL: [24, 70, 150], FDX: [84, 40, 130], UPS: [92, 60, 30], CCA: [206, 44, 48], SIA: [210, 160, 60], ICE: [24, 50, 110], AIC: [190, 36, 44] };
const tail = f => TAIL[f.icao] || (() => { const s = f.icao || f.airline || f.no; let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return Math.round(255 * (.46 - .28 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }); })();

/* ---------- the planes ----------
 * Small and quiet: the landscape is the picture, a plane is a detail in it. Side views, nose to the right, 1 = their length. */
function brush(g, tone) {
  return {
    poly(col, ...q) { g.fillStyle = tone(col); g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); },
    line(col, w, ...q) { g.strokeStyle = tone(col); g.lineWidth = w; g.lineCap = g.lineJoin = "round"; g.beginPath(); q.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); },
    oval(col, x, y, w, h) { g.fillStyle = tone(col); g.beginPath(); g.ellipse(x, y, w, h, 0, 0, 7); g.fill(); }
  };
}
const BODY = [244, 246, 250], UNDER = [186, 194, 208], FAR = [206, 212, 222], WING = [160, 168, 184], DARK = [120, 128, 146];
function jet(g, d, tone, col) {
  d.poly(FAR, [.08, -.03], [-.07, -.13], [-.12, -.13], [-.06, -.03]);
  d.poly(col, [-.32, -.03], [-.47, -.2], [-.53, -.2], [-.46, 0]);
  g.fillStyle = tone(BODY); g.beginPath(); g.moveTo(.5, .012); g.bezierCurveTo(.47, -.05, .4, -.056, .32, -.056); g.lineTo(-.3, -.056); g.lineTo(-.52, -.022); g.lineTo(-.5, -.004); g.bezierCurveTo(-.36, .05, -.26, .056, -.16, .056); g.lineTo(.34, .056); g.bezierCurveTo(.44, .056, .49, .04, .5, .012); g.fill();
  g.fillStyle = tone(UNDER); g.beginPath(); g.moveTo(-.44, .016); g.bezierCurveTo(-.36, .05, -.26, .056, -.16, .056); g.lineTo(.34, .056); g.bezierCurveTo(.42, .056, .46, .046, .485, .03); g.fill();
  d.poly(WING, [.12, .03], [-.15, .21], [-.22, .21], [-.1, .03]); d.oval(DARK, 0, .1, .065, .028); d.poly(FAR, [-.38, 0], [-.52, .06], [-.56, .06], [-.48, 0]);
}
function prop(g, d, tone, col) {
  d.poly(col, [-.34, -.02], [-.45, -.2], [-.53, -.2], [-.5, .01]);
  g.fillStyle = tone(BODY); g.beginPath(); g.moveTo(.42, .02); g.bezierCurveTo(.42, -.05, .3, -.05, .22, -.06); g.lineTo(.12, -.13); g.lineTo(-.1, -.13); g.lineTo(-.24, -.04); g.lineTo(-.52, -.015); g.lineTo(-.5, .02); g.bezierCurveTo(-.2, .09, 0, .1, .2, .09); g.bezierCurveTo(.34, .09, .42, .07, .42, .02); g.fill();
  d.poly(DARK, [.17, -.06], [.1, -.11], [-.06, -.11], [-.06, -.06]); d.line(WING, .045, [.16, -.14], [-.14, -.14]); d.line(FAR, .035, [-.38, 0], [-.52, 0]);
  d.line(DARK, .02, [.1, .09], [.07, .17]); d.oval(DARK, .07, .18, .035, .035); d.line(DARK, .018, [.45, -.13], [.45, .15]);
}
function heli(g, d, tone, col, t) {
  d.line(DARK, .022, [-.12, .2], [.28, .2]); d.line(DARK, .018, [-.04, .1], [-.06, .2]); d.line(DARK, .018, [.16, .1], [.18, .2]);
  d.poly(col, [-.02, -.07], [-.5, -.035], [-.56, -.15], [-.61, -.15], [-.57, .015], [-.02, .06]); d.oval(col, .08, 0, .2, .115);
  g.fillStyle = tone(FAR); g.beginPath(); g.ellipse(.1, -.005, .165, .085, 0, -1.35, .25); g.lineTo(.12, .02); g.fill();
  const w = .18 + .32 * Math.abs(Math.cos(t * 9)); d.line(DARK, .03, [.06, -.11], [.06, -.17]); d.line(DARK, .02, [.06 - w, -.17], [.06 + w, -.17]);
}
/* Military ones have shapes of their own, in grey (helicopters in green) */
function fighter(g, d, tone, col) {
  d.poly(FAR, [.02, -.03], [-.16, -.1], [-.24, -.1], [-.22, -.03]); d.poly(col, [-.2, -.04], [-.38, -.25], [-.48, -.25], [-.45, -.03]); d.poly(DARK, [-.44, -.04], [-.54, -.028], [-.54, .026], [-.44, .035]);
  g.fillStyle = tone(BODY); g.beginPath(); g.moveTo(.54, .012); g.bezierCurveTo(.42, -.03, .32, -.05, .22, -.056); g.lineTo(-.46, -.045); g.lineTo(-.46, .04); g.lineTo(.08, .062); g.bezierCurveTo(.28, .05, .42, .035, .54, .012); g.fill();
  d.oval(DARK, .17, -.052, .1, .036); d.poly(WING, [.12, .02], [-.2, .17], [-.3, .17], [-.3, .02]); d.poly(UNDER, [-.34, .01], [-.48, .09], [-.56, .09], [-.48, .01]);
}
function cargo(g, d, tone, col, t, fans) {
  d.poly(col, [-.3, -.06], [-.44, -.29], [-.55, -.29], [-.52, -.05]); if (fans) d.line(WING, .035, [-.42, -.29], [-.6, -.29]); else d.poly(FAR, [-.42, -.05], [-.54, -.02], [-.6, -.02], [-.54, -.06]);
  d.poly(FAR, [.1, -.08], [-.04, -.17], [-.1, -.17], [-.08, -.08]);
  g.fillStyle = tone(BODY); g.beginPath(); g.moveTo(.5, .03); g.bezierCurveTo(.47, -.04, .4, -.095, .3, -.095); g.lineTo(-.3, -.095); g.lineTo(-.56, -.06); g.lineTo(-.55, -.03); g.lineTo(-.22, .095); g.lineTo(.36, .095); g.bezierCurveTo(.46, .095, .5, .07, .5, .03); g.fill();
  d.poly(DARK, [.4, -.055], [.33, -.06], [.33, -.02], [.45, -.015]); d.poly(WING, [.12, -.09], [-.12, .22], [-.2, .22], [-.1, -.09]);
  for (const [x, y] of [[.11, -.02], [.0, .1]]) { d.oval(DARK, x - .02, y, fans ? .07 : .08, fans ? .036 : .026); if (!fans) d.line(DARK, .018, [x + .07, y - .085], [x + .07, y + .085]); }
}
function tandem(g, d, tone, col, t) {
  const w = .12 + .26 * Math.abs(Math.cos(t * 9)), v = .12 + .26 * Math.abs(Math.sin(t * 9));
  d.poly(col, [-.16, -.06], [-.34, -.2], [-.44, -.2], [-.46, .0]); d.poly(col, [.36, -.06], [.32, -.14], [.22, -.14], [.18, -.06]);
  g.fillStyle = tone(col); g.beginPath(); g.moveTo(.46, .03); g.bezierCurveTo(.44, -.06, .38, -.085, .3, -.085); g.lineTo(-.4, -.085); g.lineTo(-.47, -.03); g.lineTo(-.3, .085); g.lineTo(.36, .085); g.bezierCurveTo(.43, .085, .46, .06, .46, .03); g.fill();
  d.poly(DARK, [.4, -.045], [.33, -.05], [.33, 0], [.44, 0]); d.line(DARK, .02, [.27 - w, -.17], [.27 + w, -.17]); d.line(DARK, .02, [-.39 - v, -.23], [-.39 + v, -.23]); d.line(DARK, .03, [.22, .09], [.22, .13]); d.line(DARK, .03, [-.2, .09], [-.2, .13]);
}
const SHAPE = { jet, prop, heli, fighter, cargo, tandem, lifter: (g, d, tone, col, t) => cargo(g, d, tone, col, t, true) }, ROTOR = { heli: 1, tandem: 1 }, SIZE = { jet: 1, cargo: 1, lifter: 1.1, fighter: .92, tandem: 1 };

/* ---------- which ones, and their way through the sky ----------
 * Near a big airport there are thirty at once. Only a few are drawn, and each has its turn: it crosses the picture once, from
 * one side to the other along a level line that bends a little, at its own pace. Seen as they really fly, half of them would
 * come down on the trees or climb straight up. What is real: who they are, how fast they go, whether they fly to the east or
 * the west, that they are in the middle when they are nearest to home, and that one that passes high overhead flies higher in
 * the picture than one low in the distance. Where they are exactly is in the overview. */
const MANY = 3, SMALL = 2, BEND = .05, AGAIN = 6e5;   // on a wide screen, on a phone; how much the line bends; ms before the same one gets another turn
const span = vw => ({ half: vw / 2, wide: Math.max(vw / 2, 450) });
const yAt = (me, x, half) => me.lane + BEND * x * x / half;
function choose(mem, p, vw, hz, T, now) {
  const { range } = planesCfg(p), { half, wide } = span(vw), px = wide / Math.min(38, range * .7), east = homeAt(p)[0] < 0 ? 1 : -1, n = vw < 700 ? SMALL : MANY, all = new Map(flights(p).map(f => [f.id, f]));
  for (const [id, me] of mem) { const f = all.get(id); if (f) me.f = f; else me.on = false; if (!me.on && me.a <= 0 && (!f || now > me.again)) mem.delete(id); }
  const here = [...mem.values()].filter(me => me.on); for (const me of here) { const q = where(me.f, T); me.km = Math.hypot(q.e, q.n); }
  const good = [];
  for (const f of all.values()) {
    if (mem.has(f.id) || f.gone) continue; const q = where(f, T), km = Math.hypot(q.e, q.n); if (km > range) continue;
    const s = Math.sin(f.trk * RAD), c = Math.cos(f.trk * RAD), dir = s * east < 0 ? -1 : 1, along = q.e * s + q.n * c, aside = Math.abs(q.e * c - q.n * s), done = (along * px / half + 1) / 2;   // along: km to go (-) or gone (+) since it was nearest to home
    if (done < -.08 || done > .8) continue;
    good.push({ f, km, dir, px, x: dir * along * px, up: Math.atan2(q.u, aside) / RAD, size: clamp(26 * 25 / Math.hypot(aside, q.u), 16, 28) * (SIZE[f.kind] || .88), rank: km < 12 ? km - 100 : km / 2 + 50 * done - (f.mil ? 60 : 0) });
  }
  good.sort((a, b) => a.rank - b.rank);   // overhead first, then a military one (there are few), then the ones that just come in
  const top = 115, low = hz * .6, put = c => {   // a line of its own, as near as can be to how high it is in the sky
    const y = low - (low - top) * (1 - Math.exp(-c.up / 25)), lane = [...Array(110)].map((_, i) => y + Math.ceil(i / 2) * (i % 2 ? -5 : 5)).find(v => v >= top && v <= low && here.every(o => Math.abs(o.lane - v) > 90)); if (lane === undefined) return;
    const me = { ...c, lane, on: true, a: 0, again: 0 }; mem.set(c.f.id, me); here.push(me);
  };
  for (const c of good) { if (here.length >= n) break; put(c); }
  const near = good[0], last = here.reduce((a, b) => a && a.km > b.km ? a : b, null);   // one right overhead doesn't wait for its turn
  if (near && near.km < 12 && !mem.has(near.f.id) && last?.km > 25 && now - (mem.swap || 0) > 2e4) { mem.swap = now; last.on = false; last.again = now + AGAIN; here.splice(here.indexOf(last), 1); put(near); }
}

/** the layer with the labels that belongs to this landscape: both stand in the same panel */
function layerOf(pic) {
  const h = pic.host, w = pic.o.page ? "page" : "saver"; if (!h?.isConnected) return null;
  if (!pic.tags?.isConnected || pic.tags.where !== w) pic.tags = h.getRootNode().querySelector(`hcn-planes[where="${w}"]`);
  return pic.tags;
}
/** in every frame of the landscape: the planes, and where they are for the labels */
function draw(g, t, pic) {
  const layer = layerOf(pic), p = layer?.panel; if (!p) return;
  const { m, vw, x0 } = pic, T = Date.now(), now = performance.now(), gap = (now - (layer.drawn || now)) / 1000, dt = Math.min(.2, gap), mem = layer.mem ||= new Map(), { half } = span(vw), out = []; layer.drawn = now;
  if (!layer.chose || now - layer.chose > 500) { layer.chose = now; choose(mem, p, vw, m.hz, T, now); }
  for (const me of [...mem.values()].sort((a, b) => b.km - a.km)) {
    if (!me.on && me.a <= 0) continue;
    const { f, dir, size } = me; me.x += dir * me.px * (.08 + .65 * f.kmh / 3600) * gap; me.a = clamp(me.a + (me.on ? dt / 2.5 : -dt / 4));
    if (me.x * dir > half + size * 7) { me.on = false; me.a = 0; me.again = now + AGAIN; continue; }
    const x = MID + me.x, y = yAt(me, me.x, half), fade = me.a * presence(f, T), fans = /^(jet|fighter|lifter)$/.test(f.kind), trail = fans ? clamp((f.alt - 7.6) / .8) : 0; if (fade <= 0) continue;
    if (trail > 0) {   // the contrail: where it just was
      const n = 20, at = i => { const v = me.x - dir * size * (.5 + 6 * i / n); return [MID + v, yAt(me, v, half)]; }; g.lineCap = "round"; let o = at(0);
      for (let i = 1; i <= n; i++) { const v = at(i), w = 1 - i / n; g.strokeStyle = css(m.shade([255, 255, 255], .95), .55 * w * w * fade * trail * (m.dark > .6 ? .35 : 1)); g.lineWidth = size * (.05 + .11 * (1 - w)); g.beginPath(); g.moveTo(...o); g.lineTo(...v); g.stroke(); o = v; }
    }
    // after dark it would be a black thing in a black sky: then it keeps a pale blue colour of its own
    const tone = c => { const col = f.mil && !ROTOR[f.kind] ? c.map((v, i) => v * [.58, .61, .64][i]) : c, k = f.mil ? ROTOR[f.kind] ? 1.7 : 1.35 : 1; return css(mix(m.shade(col, .7), [col[0] * .52 * k, col[1] * .58 * k, col[2] * .72 * k], m.dark * .85)); }, d = brush(g, tone);
    g.save(); g.globalAlpha = fade; g.translate(x, y); g.scale(dir, 1); g.rotate(Math.atan(2 * BEND * me.x / half) * dir); g.scale(size, size);
    const fin = f.mil ? ROTOR[f.kind] ? [104, 114, 88] : [184, 192, 202] : tail(f); if (!pic.b?.out?.plane?.(g, f.kind, fin, t, m)) SHAPE[f.kind](g, d, tone, fin, t);   // a scene can draw them in its own style
    if (m.dark > .35) {   // after dark: small lights on the wing and the nose, and now and then a flash
      const u = ((T / 1000 + f.lat * 99) % 1.3 + 1.3) % 1.3, night = clamp((m.dark - .35) / .3), L = clamp(size * .08, 1.5, 2.4) / size;
      const dot = (X, Y, col, r) => { const h = g.createRadialGradient(X, Y, 0, X, Y, r); h.addColorStop(0, css(col, night)); h.addColorStop(.3, css(col, .7 * night)); h.addColorStop(1, css(col, 0)); g.fillStyle = h; g.fillRect(X - r, Y - r, r * 2, r * 2); };
      if (!ROTOR[f.kind] && f.kind !== "prop") dot(f.kind === "cargo" || f.kind === "lifter" ? -.07 : -.2, f.kind === "jet" ? .2 : .15, dir > 0 ? [90, 255, 150] : [255, 84, 74], L); dot(ROTOR[f.kind] ? .26 : .42, .02, [255, 246, 220], L);
      if (u < .08) dot(-.5, -.02, [255, 255, 255], L * 2); if (u > .6 && u < .74) dot(0, .08, [255, 70, 60], L * 1.7);
    }
    g.restore();
    if (me.on && (!f.gone || T - f.gone < 3e4)) out.push({ id: f.id, x: x - x0, y, size, km: me.km });
  }
  layer.put(out.sort((a, b) => a.km - b.km), vw);
}
extra.sky = draw;

/* ---------- the labels ---------- */
/** what a label stays clear of */
const AVOID = { page: ".nav>*, .strip .card, .title .pills, .wx, .wdg, .empty, .bnav, .banner.show", saver: ".svbadge, .svsmall" }, TEXT = { page: ".title h1, .title .temp, .title .sub, .title .ticker", saver: ".svlt>*" };
/** where something is on the screen; of a text only its words, not the empty rest of its line */
const boxOf = (e, text) => { if (!text) return e.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
class Planes extends HTMLElement {
  static observedAttributes = ["where"];
  get where() { return this.getAttribute("where"); }
  connectedCallback() { this.tags = new Map(); this.replaceChildren(); }
  disconnectedCallback() { this.replaceChildren(); this.tags = new Map(); this.full = null; }
  /** a tap: the overview with this plane. Over the screensaver the first touch already wakes the panel and takes this layer
   *  away, so there it opens as soon as the finger is up (and the click that comes with it has gone by) */
  open(id) { const p = this.panel; p.openPopup({ type: "planes", sel: id }); }
  tag(q) {
    const b = el("button", "hcp-tag"); b.type = "button"; b.append(el("span")); this.append(b);
    if (this.where === "saver") b.addEventListener("pointerdown", () => { const go = () => { removeEventListener("pointerup", go); removeEventListener("pointercancel", go); setTimeout(() => this.open(q.id), 80); }; addEventListener("pointerup", go); addEventListener("pointercancel", go); });
    else b.addEventListener("click", e => { e.stopPropagation(); this.open(q.id); });
    return { b, kind: "", text: "", side: 0, since: 0, on: false, ox: null, oy: 0, w: 0, h: 0 };
  }
  /** what a label says; measured once for each text */
  say(g, kind, x) {
    const text = kind === "full" ? [x.no, x.airline, x.route].join("|") : x.no; if (g.kind === kind && g.text === text) return;
    g.kind = kind; g.text = text; const s = g.b.firstChild; s.className = "hcp-" + kind + (g.on ? " on" : ""); s.replaceChildren();
    if (kind === "full") { const top = el("b", "", x.no); if (x.airline) top.append(el("em", "", x.airline)); s.append(top, el("small", "", x.route)); } else s.textContent = x.no;
    g.b.setAttribute("aria-label", t("Vlucht {no}", { no: x.no }) + (x.route ? ", " + x.route : "")); g.w = s.offsetWidth; g.h = s.offsetHeight;
  }
  /** Every plane that is drawn can be tapped and has a label. A label keeps its place (above or below) and its text for a
   *  few seconds at least, and slides to a new place: the planes move, the labels should not dance around them. */
  put(list, vw) {
    const W = this.clientWidth, H = this.clientHeight, p = this.panel, now = performance.now(), dt = Math.min(.2, (now - (this.then || now)) / 1000); this.then = now; if (!W || !p || !this.tags) return;   // the landscape draws its first frame before this layer is there
    if (!this.at || now - this.at > 500) {   // twice a second: what the labels say, and what else is on the screen
      this.at = now; this.info = new Map(planesList(p, 999).map(x => [x.id, x]));
      const r = this.getBoundingClientRect(), k = r.width / W || 1; const all = (s, text) => [...this.getRootNode().querySelectorAll(s)].map(e => boxOf(e, text));
      this.rects = [...all(AVOID[this.where]), ...all(TEXT[this.where], true)].filter(q => q.width).map(q => [(q.left - r.left) / k - 8, (q.top - r.top) / k - 8, (q.right - r.left) / k + 8, (q.bottom - r.top) / k + 8]);
    }
    const { label } = planesCfg(p), f = H / 900, seen = new Set(), taken = [];
    const hit = ([x1, y1, x2, y2], s = 0) => this.rects.some(q => x1 + s < q[2] && x2 - s > q[0] && y1 + s < q[3] && y2 - s > q[1]);
    const here = list.map(q => ({ ...q, x: q.x * W / vw, y: q.y * f, info: this.info.get(q.id) })).filter(q => q.info && q.x > -10 && q.x < W + 10 && !hit([q.x, q.y, q.x, q.y]));
    // who gets the route, and who a number: the nearest, but not swapped for a few metres
    const first = here.find(q => q.id === this.full), near = here[0]; if (near && (!first || near.km < first.km * .8)) this.full = near.id; else if (!near) this.full = null;
    for (const q of here.sort((a, b) => (b.id === this.full) - (a.id === this.full))) {
      let g = this.tags.get(q.id); if (!g) this.tags.set(q.id, g = this.tag(q)); seen.add(q.id);
      const gap = q.size * f * .42 + 8, rest = now - g.since > 2500, want = label === "route" && q.id === this.full ? ["full", "number"] : ["number"];
      const spot = (side, s = 0) => { const cx = clamp(q.x, g.w / 2 + 8, W - g.w / 2 - 8), cy = q.y + side * (gap + g.h / 2), box = [cx - g.w / 2, cy - g.h / 2, cx + g.w / 2, cy + g.h / 2]; return box[1] < 4 - s || box[3] > H - 4 + s || hit(box, s) || here.some(o => o !== q && box[0] + s < o.x + o.size * f * .5 && box[2] - s > o.x - o.size * f * .5 && box[1] + s < o.y + o.size * f * .25 && box[3] - s > o.y - o.size * f * .25) || taken.some(o => box[0] + s < o[2] + 6 && box[2] - s > o[0] - 6 && box[1] + s < o[3] + 6 && box[3] - s > o[1] - 6) ? null : { cx, cy, box, side }; };
      let place = null;
      if (label !== "plane") {
        if (g.on && (!rest || g.kind === want[0])) place = spot(g.side, 7);   // as it is, while that more or less fits
        if (!place && (rest || !g.on && !g.since)) for (const kind of want) { this.say(g, kind, q.info); for (const side of q.y > H * .3 ? [-1, 1] : [1, -1]) if ((place = spot(side))) break; if (place) break; }
      }
      const on = !!place; if (on) { if (!g.on || g.side !== place.side) g.since = now; g.side = place.side; taken.push(place.box); } else if (g.on) g.since = now;
      if (!g.kind) this.say(g, "number", q.info);
      if (on) { const ox = place.cx - q.x, oy = place.cy - q.y, e = g.ox == null || !g.on ? 1 : 1 - Math.exp(-dt * 5); g.ox = (g.ox ?? ox) + (ox - (g.ox ?? ox)) * e; g.oy += (oy - g.oy) * e; g.b.firstChild.style.transform = `translate(-50%,-50%) translate(${g.ox.toFixed(1)}px,${g.oy.toFixed(1)}px)`; }
      if (on !== g.on) { g.on = on; g.b.firstChild.classList.toggle("on", on); }
      g.b.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`; g.b.classList.add("on");
    }
    for (const [id, g] of this.tags) if (!seen.has(id)) { if (g.on) { g.on = false; g.since = now; g.b.firstChild.classList.remove("on"); } g.b.classList.remove("on"); if (!this.info.has(id)) { g.b.remove(); this.tags.delete(id); } }
  }
}
if (!customElements.get("hcn-planes")) customElements.define("hcn-planes", Planes);

/** over a live landscape: the labels of its planes. where: "page" or "saver" */
export const planesLayer = (p, where) => planesIn(p, where) ? html`<hcn-planes where=${where} .panel=${p}></hcn-planes>` : nothing;

export const planesDrawStyles = `
  hcn-planes{position:absolute;inset:0;z-index:2;overflow:hidden;pointer-events:none;animation:fadeIn .8s ease-out both}
  .hcp-tag{position:absolute;left:0;top:0;width:0;height:0;padding:0;border:0;background:none;visibility:hidden;pointer-events:none;cursor:pointer;will-change:transform;-webkit-tap-highlight-color:transparent}
  .hcp-tag.on{visibility:visible;pointer-events:auto}
  .hcp-tag::before{content:"";position:absolute;left:-24px;top:-24px;width:48px;height:48px;border-radius:50%}
  .hcp-tag>span{position:absolute;left:0;top:0;width:max-content;white-space:nowrap;text-align:left;color:#fff;background:rgba(20,22,28,.56);border:1px solid rgba(255,255,255,.16);opacity:0;visibility:hidden;transition:opacity .5s,visibility .5s}   /* literal: a dark label over the drawn sky, in every theme */
  .hcp-tag.on>span.on{opacity:1;visibility:visible}
  .hcp-tag>.hcp-full{padding:9px 14px 10px;border-radius:var(--hc-radius-md)}
  .hcp-tag>.hcp-number{padding:5px 11px;border-radius:999px;font-size:12px;font-weight:700}
  .hcp-tag b{display:flex;align-items:baseline;gap:9px;font-size:16px;font-weight:700;letter-spacing:-.2px}
  .hcp-tag em{font-style:normal;font-size:12px;font-weight:600;letter-spacing:0;opacity:.88}
  .hcp-tag small{display:block;margin-top:2px;font-size:14px;font-weight:600}
  .hcp-tag:focus-visible{outline:none}
  .hcp-tag:focus-visible::before,.hcp-tag:focus-visible>span{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  @media (hover:hover){.hcp-tag:hover>span{background:rgba(20,22,28,.74)}}   /* literal: the same label, darker */
`;
