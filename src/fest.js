// Holidays and seasons: what day it is, what is switched on (config.fest), and the decorations over a page. The drawings are in
// fest-land.js (and fest-things.js). The live landscapes get what festOf() says as part of their settings (saver-land.js), any
// other background gets a layer on top (festLayer), and the home page a garland, a sticker and a greeting.
// config.fest: { seasons: true, days: true, day: { king: false, … } (only what differs from the default), land, bg, cards, corners, bar, home: false }
import { quiet, onRest } from "./rest.js";
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { homeAt } from "./astro.js";
import { motionOn } from "./motion.js";
import { clamp, freezing } from "./land-kit.js";
import { moment } from "./land.js";
import { weatherOf } from "./outside.js";
import { festLoose, garland, sticker } from "./fest-land.js";
import { festCorners } from "./fest-cards.js";
import "./fest-row.js";
import { hat } from "./fest-edges.js";

const mid = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
/** days from a to b, by the calendar (a change of the clock doesn't matter) */
const gap = (a, b) => Math.round((mid(b) - mid(a)) / 864e5);
/** Easter Sunday (the western one) */
export function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114;
  return new Date(y, Math.floor(n / 31) - 1, n % 31 + 1);
}
/** King's Day: 27 April, the day before when that is a Sunday */
const kings = y => new Date(y, 3, 27).getDay() === 0 ? 26 : 27;
/** the holidays in the order of the year from autumn on. in(md, d): does it show then (md: month * 100 + day)? top: is it the day itself?
 *  at: the day to show in the settings. nl: only on by itself in the Netherlands */
const DAYS = {
  halloween: { in: n => n >= 1024 && n <= 1031, top: n => n === 1031, at: y => new Date(y, 9, 31) },
  sint: { in: n => n >= 1115 && n <= 1205, top: n => n === 1205, at: y => new Date(y, 11, 5), nl: true },
  christmas: { in: n => n >= 1206 && n <= 1226, top: n => n >= 1224 && n <= 1226, at: y => new Date(y, 11, 25) },
  newyear: { in: n => n === 1231 || n === 101, top: n => n === 101, at: y => new Date(y, 0, 1) },
  valentine: { in: n => n === 214, top: () => true, at: y => new Date(y, 1, 14) },
  easter: { in: (n, d) => { const k = gap(easter(d.getFullYear()), d); return k >= -2 && k <= 1; }, top: (n, d) => gap(easter(d.getFullYear()), d) >= 0, at: easter },
  king: { in: (n, d) => n === 400 + kings(d.getFullYear()), top: () => true, at: y => new Date(y, 3, kings(y)), nl: true },
};
export const HOLIDAYS = Object.keys(DAYS);
export const holidayName = k => ({ halloween: t("Halloween"), sint: t("Sinterklaas"), christmas: t("Kerst"), newyear: t("Oud en nieuw"), valentine: t("Valentijnsdag"), easter: t("Pasen"), king: t("Koningsdag") })[k];
/** the next time this holiday comes round, from `now` (today counts) */
export const holidayNext = (k, now = new Date()) => { const y = now.getFullYear(), d = mid(DAYS[k].at(y)); return d >= mid(now) ? d : mid(DAYS[k].at(y + 1)); };
export const holidayWhen = k => ({ halloween: t("24 – 31 oktober"), sint: t("15 november – 5 december"), christmas: t("6 – 26 december"), newyear: t("31 december en 1 januari"), valentine: t("14 februari"), easter: t("Goede Vrijdag – tweede paasdag"), king: t("27 april") })[k];
export const seasonName = s => [t("Winter"), t("Lente"), t("Zomer"), t("Herfst")][s];
const wish = k => ({ halloween: t("Fijne Halloween"), sint: t("Fijne Sinterklaas"), christmas: t("Fijne kerst"), newyear: t("Gelukkig nieuwjaar"), valentine: t("Fijne Valentijnsdag"), easter: t("Vrolijk Pasen"), king: t("Fijne Koningsdag") })[k];

/** is this holiday switched on? Sinterklaas and King's Day only by themselves when Home Assistant is set to the Netherlands */
export const holidayOn = (p, f, k) => f?.day?.[k] ?? (!DAYS[k].nl || p.hass?.config?.country === "NL");
const seasonOf = (d, lat) => Math.floor(((d.getMonth() + (lat < 0 ? 7 : 1)) % 12) / 3);

/* ---------- trying one out, in Settings → Appearance → Holidays and seasons: never saved, only in the preview and while that page is open ---------- */
const trying = p => { const s = p.preview; return s?._festTry && s.settings && s.stab === "fest" ? s._festTry : null; };
/** changes when the preview has to be drawn again (studio.js) */
export const festTryKey = p => p.stab === "fest" ? "fest" + (p._festTry ?? "") + "|" + (p._festTime ?? "") : "";
/** the date of what is tried, at the time it is now (or the one that is tried too: p._festTime, in minutes), else null */
export function festAt(p) {
  const w = trying(p); if (!w) return null; const n = new Date(), y = n.getFullYear(), d = DAYS[w] ? DAYS[w].at(y) : new Date(y, [0, 3, 6, 9][w.slice(1)] + (homeAt(p)[0] < 0 ? 6 : 0), 18);
  d.setHours(0, p.preview._festTime ?? n.getHours() * 60 + n.getMinutes(), 0, 0); return d;
}

/** what to show now in one place ("land", "bg", "cards", "corners", "bar" or "home"): { day, season (0 – 3), top } or null. top: it is the day itself */
export function festOf(p, where) {
  const f = p.config?.fest, w = trying(p), lat = homeAt(p)[0]; if (!w && (!f || f[where] === false)) return null; if (w && f?.[where] === false) return null;
  const d = festAt(p) || new Date(), n = (d.getMonth() + 1) * 100 + d.getDate();
  const day = w ? (DAYS[w] ? w : undefined) : f.days ? HOLIDAYS.find(k => holidayOn(p, f, k) && DAYS[k].in(n, d)) : undefined, season = (w ? !DAYS[w] || f?.seasons : f.seasons) ? seasonOf(d, lat) : undefined;
  return day || season != null ? { day, season, top: day ? DAYS[day].top(n, d) : undefined } : null;
}
/** the same for a landscape's settings (saver-land.js) */
export const festLand = p => { const o = festOf(p, "land"); return o ? { day: o.day, season: o.season != null ? 1 : undefined, top: o.top || undefined } : undefined; };

/* ---------- the drawings on a page: <hcn-fest kind cfg>. kind: "bg" (over a background), "top" (the corners of the screen), "garland", "hat" (on the house mark) or "mark" (one sticker). What stands on the cards is fest-row.js ---------- */
class Fest extends HTMLElement {
  static observedAttributes = ["cfg"];
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = "<style>:host{display:block;pointer-events:none}canvas{width:100%;height:100%;display:block}</style><canvas></canvas>";
    this.k = this.shadowRoot.querySelector("canvas"); this.g = this.k.getContext("2d"); this.kind = this.getAttribute("kind"); this.read();
    this.ro = new ResizeObserver(() => this.go()); this.ro.observe(this);
    this.vis = () => { if (!quiet()) this.go(); }; document.addEventListener("visibilitychange", this.vis); this.offRest = onRest(r => { if (!r && !document.hidden) this.go(); }); this.go();
  }
  disconnectedCallback() { cancelAnimationFrame(this.raf); this.ro?.disconnect(); document.removeEventListener("visibilitychange", this.vis); this.offRest?.(); }
  attributeChangedCallback() { if (this.k) { this.read(); this.go(); } }
  read() { this.o = JSON.parse(this.getAttribute("cfg") || "{}"); this.m = null; }
  /** the light and the weather outside, worked out again twice a minute */
  moment(vw) { const n = performance.now(); if (!this.m || n - this.mAt > 3e4) { this.mAt = n; this.m = moment({ scene: "mountains", ...this.o }, vw, Date.now()); } return this.m; }
  go() { cancelAnimationFrame(this.raf); this.last = 0; this.tick(performance.now()); }
  tick(now) {
    if (!this.isConnected) return; const { kind, o, g } = this, still = o.still || kind === "mark", big = kind === "bg" || kind === "top";
    if (still || now - this.last > (big ? this.slow ? 48 : 31 : 80)) {
      this.last = now; const w = this.clientWidth, h = this.clientHeight, q = kind === "bg" ? Math.min(1.25, devicePixelRatio || 1) : big ? Math.min(2, devicePixelRatio || 1) : Math.max(2, devicePixelRatio || 1), W = Math.round(w * q), Hh = Math.round(h * q), T = still ? 0 : Date.now() / 1000 % 1e7; if (!W || !Hh) return;
      if (this.k.width !== W || this.k.height !== Hh) { this.k.width = W; this.k.height = Hh; } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, Hh);
      const t0 = performance.now(), what = o.day || o.season; if (kind === "hat") g.setTransform(q, 0, 0, q, 34 * q, 42 * q); if (kind === "bg") { g.setTransform(Hh / 900, 0, 0, Hh / 900, 0, 0); festLoose(g, T, w / h * 900, o, this.moment(w / h * 900)); } else { if (kind !== "hat") g.setTransform(q, 0, 0, q, 0, 0); if (kind === "top") festCorners(g, T, w, o, clamp(w / 1280, .56, 1.3), w < 600); else if (kind === "hat") hat(g, o.day, T, this.parentNode.clientWidth || 46, innerWidth < 600); else if (kind === "garland") garland(g, what, w, T); else sticker(g, what, w / 2, h / 2, w * .4, 0, 0, 0); }
      const ms = performance.now() - t0; this.ms = this.ms ? this.ms * .95 + ms * .05 : ms; if (this.ms > 14 && (this.n = (this.n || 0) + 1) > 90) this.slow = true;   // can't keep up: 20 frames
    }
    if (!still && !quiet()) this.raf = requestAnimationFrame(x => this.tick(x));
  }
}
if (!customElements.get("hcn-fest")) customElements.define("hcn-fest", Fest);

const loc = p => homeAt(p).map(v => Math.round(v * 100) / 100), still = p => !motionOn() || !!p.config?.perfMode || undefined;
const tag = (cls, kind, o) => html`<hcn-fest class=${cls} kind=${kind} cfg=${JSON.stringify(o)} aria-hidden="true"></hcn-fest>`;
/** over any background that isn't a live landscape. moves false: that page's background stands still */
export const festLayer = (p, moves = true) => { const o = festOf(p, "bg"), at = festAt(p); return o ? tag("festbg", "bg", { ...o, loc: loc(p), wx: weatherOf(p), at: at ? +at : undefined, still: still(p) || !moves || undefined }) : nothing; };
/** on the cards, on a holiday: goes in the row of cards, after them (fest-row.js) */
export const festRow = p => { if (p.idle || p.edit && !(p.preview?.settings && p.preview.stab === "fest")) return nothing; const o = festOf(p, "cards"), at = festAt(p); return o?.day ? html`<hcn-festrow class="festrow" cfg=${JSON.stringify({ day: o.day, at: at ? +at : undefined })} aria-hidden="true"></hcn-festrow>` : nothing; };
/** in the corners of the screen, over any background */
export const festTop = p => { const o = festOf(p, "corners"); return o ? tag("festtop", "top", { ...o, frost: o.season === 0 && freezing(weatherOf(p)) > .5 || undefined, still: still(p) }) : nothing; };
/** under the top bar, on a holiday */
export const festGarland = p => { const o = festOf(p, "bar"); return o?.day ? tag("festgar", "garland", { day: o.day, still: still(p) }) : nothing; };
/** on the house mark, on a holiday */
export const festHat = p => { const o = festOf(p, "home"); return o?.day ? tag("festhat", "hat", { day: o.day, still: still(p) }) : nothing; };
/** in the date line of the home page: the name of the holiday, on the day itself, or of the season */
export const festDate = p => { const o = festOf(p, "home"); if (!o) return nothing; const name = o.day ? o.top ? holidayName(o.day) : "" : seasonName(o.season); return name ? html`<i class="dt"></i><span>${name}</span>` : nothing; };
/** the greeting on the day itself, else "" */
export const festWish = p => { const o = festOf(p, "home"); return o?.day && o.top ? wish(o.day) : ""; };
/** one sticker, for the settings */
export const festMark = k => tag("festmk", "mark", typeof k === "number" ? { season: String(k) } : { day: k });

export const festStyles = `
  .festbg{position:absolute;inset:0;z-index:0;animation:fadeIn .8s ease-out both}
  .links>.festgar{position:absolute;left:0;right:0;top:100%;height:42px;z-index:-1}   /* under the menus that open from the bar */
  .logo .mark{position:relative}
  .festhat{position:absolute;left:-34px;top:-42px;width:104px;height:80px}
  .strip>.festrow{position:absolute;z-index:3;pointer-events:none}   /* over the cards, under the buttons of a card in edit mode (.ebadge) */
  @media(min-width:901px){.strip:has(>.festrow){padding-top:126px;margin-top:-100px}}   /* the row cuts off what sticks out: room for the figures. The cards stay where they are */
  @media(max-width:900px){.strip:has(>.festrow){position:relative;inset:auto;padding-top:46px}}
  .festtop{position:absolute;inset:0 0 auto;height:min(300px,44%);z-index:0;animation:fadeIn .8s ease-out both}
  :host(.night) :is(.strip>.festrow,.festtop){opacity:.4}
  .festl{position:relative}
  .settings .festl .f{padding-left:54px;border-top:1px solid var(--sep)}
  .festmk{position:absolute;left:16px;top:50%;width:26px;height:26px;margin-top:-13px}
`;
