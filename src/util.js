import { t, locale, timeOpts } from "./i18n.js";
// Small helpers shared by the panel.
import ICONS from "hcn:icons";                                 // icons/*.svg as data: URLs (inlined by build.mjs)
export const BASE = new URL("./", import.meta.url);           // dist/ folder URL at runtime
export const SELF = import.meta.url;                          // this file itself (fresh.js)
export const icon = name => ICONS[name] || ICONS.sparkles;
export const ICON_NAMES = Object.keys(ICONS);
// "" for the release build, "-dev" for `npm run build:dev`, so a dev copy can run next to the HACS install
export const SUFFIX = typeof __SUFFIX__ === "string" ? __SUFFIX__ : "";
export const TAG = "hacasa-nova" + SUFFIX;                    // custom element name of the panel
export const VERSION = typeof __VERSION__ === "string" ? __VERSION__ : "dev";

export const slug = s => (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** a room's address: its name as a slug, or its area id when the name has no Latin letters or digits (客厅, Спальня) (#196) */
export const roomSlug = (name, id) => slug(name) || slug(id) || id || "";

export const domain = id => id.split(".")[0];
export const num = v => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };
export const isOn = s => !!s && ["on", "open", "playing", "heating", "cooling", "home"].includes(s.state);
/** a person at home: "home", or "Home" when they are in a zone of their own named Home (#180) */
export const atHome = s => !!s && String(s.state).trim().toLowerCase() === "home";
export const unavailable = s => !s || s.state === "unavailable" || s.state === "unknown";

export const comfort = v => v == null ? "" : v < 16 ? t("Erg koud") : v < 18 ? t("Fris") : v < 21 ? t("Comfortabel") : t("Warm");
export const humidityText = h => h == null ? "" : h < 30 ? t("Luchtvochtigheid is erg droog, {h}%", { h: Math.round(h) })
  : h <= 60 ? t("Luchtvochtigheid is goed, {h}%", { h: Math.round(h) }) : t("Luchtvochtigheid is hoog, {h}%", { h: Math.round(h) });

export const greeting = (h = new Date().getHours()) => h < 6 ? t("Goedenacht") : h < 12 ? t("Goedemorgen") : h < 18 ? t("Goedemiddag") : t("Goedenavond");

const DAY = 86400000;
export function relTime(iso) {
  if (!iso) return "";
  const d = new Date(iso), now = new Date(), diff = now - d;
  const hm = d.toLocaleTimeString(locale(), timeOpts());
  if (diff < 60000) return t("nu");
  if (diff < 3600000) return t("{n} min geleden", { n: Math.round(diff / 60000) });
  if (d.toDateString() === now.toDateString()) return hm;
  const days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / DAY);   // calendar days: 40 hours ago can be the day before yesterday
  if (days === 1) return t("gisteren {t}", { t: hm });
  if (days < 7) return t("{n} dagen geleden", { n: days });
  return d.toLocaleDateString(locale(), { day: "numeric", month: "short" });
}
/** a time in the future: "now" / "in 12 min" / "14:30" (later today) / "tomorrow 06:00" / "Sat 06:00". relTime() is for the past */
export function untilText(iso) {
  if (!iso) return "";
  const d = new Date(iso), now = new Date(), ahead = d - now;
  if (isNaN(d)) return "";
  if (ahead < 60000) return t("nu");
  if (ahead < 3600000) return t("over {t}", { t: t("{m} min", { m: Math.round(ahead / 60000) }) });
  const hm = d.toLocaleTimeString(locale(), timeOpts());
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / DAY);
  if (days === 0) return hm;
  if (days === 1) return `${t("morgen")} ${hm}`;
  return `${d.toLocaleDateString(locale(), { weekday: "short" }).replace(".", "")} ${hm}`;
}
export function shortDate(iso) {
  const d = iso instanceof Date ? iso : new Date(iso);
  if (isNaN(d)) return "";
  return d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" });
}
/** a date from Home Assistant. A bare "YYYY-MM-DD" (a pickup, a to-do's due date) parses as UTC midnight, which is the evening
 *  before west of UTC: read it as a local date. Anything with a time is read as it is */
export const localDate = v => { const m = String(v).match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : new Date(v); };
export function daysUntil(iso) {
  const d = localDate(iso); if (isNaN(d)) return null;
  const a = new Date(); a.setHours(0, 0, 0, 0); d.setHours(0, 0, 0, 0);
  return Math.round((d - a) / DAY);
}
/** "zojuist" / "12 min geleden" / "sinds 14:02" / "sinds gisteren 14:02" */
export function sinceText(iso) {
  if (!iso) return "";
  const d = new Date(iso), diff = Date.now() - d;
  if (diff < 60000) return t("zojuist");
  if (diff < 3600000) return t("{n} min geleden", { n: Math.round(diff / 60000) });
  return t("sinds {t}", { t: relTime(iso) });
}
export const clock = () => new Date().toLocaleTimeString(locale(), timeOpts());

// Navigate inside Home Assistant without a full reload.
export function navigate(path) {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
}
/** does this entity support a feature (a bit of supported_features)? */
export const can = (s, bit) => !!((s?.attributes?.supported_features || 0) & bit);
export const MEDIA = { pause: 1, off: 256, stop: 4096 }, COVER = { open: 1, close: 2, stop: 8 };
/** silence a player with what it can do: pause, else stop, else off */
export const quiet = (p, s) => p.call("media_player", can(s, MEDIA.pause) ? "media_pause" : can(s, MEDIA.stop) ? "media_stop" : can(s, MEDIA.off) ? "turn_off" : "media_pause", { entity_id: s.entity_id });
// buttons, scenes and events are "unknown" until first used: only a real "unavailable" counts as offline for them
const STATELESS = ["button", "input_button", "scene", "event", "notify"];
export const isDown = e => STATELESS.includes(domain(e.id)) ? e.state?.state === "unavailable" : unavailable(e.state);

/** click on a settings row (<label class="f">): a label passes its clicks on to the first control inside it, which for a
 *  row of pills (buttons) silently picks the first pill. Only an input, select or textarea gets the click passed on */
export const labelClick = e => { if (e.target.closest("button, input, select, textarea, a")) return; const c = e.currentTarget.control; if (!c || c.tagName === "BUTTON") e.preventDefault(); };

/* ---------- viewport: the real window, or the device a studio preview shows (studio.js) ---------- */
let VP = null;
/** set by each panel before it renders: null = the real window */
export const setViewport = v => { VP = v || null; };
export const vpW = () => VP ? VP.w : innerWidth;
export const vpH = () => VP ? VP.h : innerHeight;
/** a phone, not a small tablet that has the phone layout too: there the card settings are a popup (addpanel.js). By the screen, so turning it or the keyboard makes no difference */
export const isPhone = () => innerWidth < 600 || (innerWidth <= 900 && Math.min(screen.width, screen.height) < 600);
/** the same, or a studio preview of one */
export const vpSmall = () => VP ? Math.min(VP.w, VP.h) < 600 : isPhone();
/** the phone layout (max-width:900px) */
export const vpPhone = () => VP ? VP.w <= 900 : matchMedia("(max-width:900px)").matches;

/* Safari (seen up to 26.3) gives the place and size of a zoomed element in the element's own zoomed px, other browsers in px of the
   page. The cards on a tablet or computer are zoomed (--cz), so there everything measured on a card came out too small and
   too far to the top left. Measured once, so a Safari that follows the standard needs no change here */
let ownPx;
const zoomedRects = () => {
  if (ownPx == null && document.body) {
    const e = document.createElement("div"), k = e.cloneNode(); e.style.cssText = "position:fixed;left:0;top:0;width:10px;height:0;visibility:hidden;pointer-events:none"; k.style.cssText = "zoom:2;width:10px;height:0"; e.append(k); document.body.append(e);
    ownPx = k.getBoundingClientRect().width < e.getBoundingClientRect().width * 1.5; e.remove();
  }
  return !!ownPx;
};
/** getBoundingClientRect() in px of the page, also for a zoomed card and what is in it */
export function rectOf(el) {
  const r = el.getBoundingClientRect(); if (!zoomedRects()) return r;
  let z = 1; for (let e = el; e; e = e.parentElement) z *= parseFloat(getComputedStyle(e).zoom) || 1;
  return z === 1 ? r : new DOMRect(r.x * z, r.y * z, r.width * z, r.height * z);
}
