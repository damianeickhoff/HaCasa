// A look per kind of device: a phone can have another theme, colour mode, performance mode or background than the computer,
// without changing the computer. Which devices a change is for is picked above the studio's preview (All devices, Computer,
// Tablet, Phone: p._lookFor); on a screen without that bar a switch in the settings does it ("Only on phones").
// Only the look and the backgrounds can differ per device; cards, pages and everything else are the same on all of them.
// config.looks = { phone | tablet | computer: { key: value, pages: { [page]: { background keys } } } } holds only what differs;
// null there = switched off on that kind of device (undefined can't be stored). Looks are part of a person's settings, so
// the person picked above the preview has their own.
// The panel's config is read through withLook() (panel.js: the config accessor), so everything that reads p.config sees the
// look of this device; the settings draft and what is saved stay the settings for all devices plus config.looks.
// The kind is the screen's, not the window's: a narrow window on a computer is still a computer.
import { BG_KEYS } from "./pagebg.js";

/** what a device can have of its own besides page backgrounds: the Appearance group and the default background */
export const LOOK_KEYS = ["theme", "themeMode", "themeCss", "themeKeep", "font", "reflect", "noReflect", "pageWeather", "cardRows", "sideMargin", "noMotion", "perfMode", "roomImage", "pageBg"];
export const LOOK_KINDS = ["phone", "tablet", "computer"];

/** phone: a small screen; tablet: a larger touch screen; computer: the rest */
export const lookKind = () => {
  const s = Math.min(screen?.width || innerWidth, screen?.height || innerHeight);
  return s < 600 ? "phone" : matchMedia("(pointer: coarse)").matches ? "tablet" : "computer";
};

/** a device kind's own settings, or null */
export const lookOf = (c, kind) => { const o = kind && c?.looks?.[kind]; return o && Object.keys(o).length ? o : null; };
/** how many settings a kind has of its own (a page's background counts once) */
export const lookCount = (c, kind) => { const o = lookOf(c, kind); return o ? Object.keys(o).filter(k => k !== "pages").length + Object.keys(o.pages || {}).length : 0; };

const MEMO = new WeakMap();
/** the config as a device of this kind sees it (the same object when that kind has nothing of its own, and the same copy every
 *  time for the same config, so nothing redraws for it) */
export function withLook(c, kind) {
  const o = lookOf(c, kind); if (!o) return c;
  let m = MEMO.get(c); if (!m) MEMO.set(c, m = {});
  if (m[kind]) return m[kind];
  const r = { ...c };
  for (const [k, v] of Object.entries(o)) if (LOOK_KEYS.includes(k)) { if (v === null) delete r[k]; else r[k] = v; }
  if (o.pages) {
    r.pages = { ...(c.pages || {}) };
    for (const [key, bg] of Object.entries(o.pages)) {
      const pc = { ...(r.pages[key] || {}) };
      for (const k of BG_KEYS) if (k in bg) { if (bg[k] === null) delete pc[k]; else pc[k] = bg[k]; }
      r.pages[key] = pc;
      if (key === "home") delete r.homeImage;   // the photo from the setup wizard counts as the home page's own: this device has its own
    }
  }
  return (m[kind] = r);
}

const store = v => v === undefined ? null : v;
/** a patch of settings (key: value, undefined = off) written into one kind's own look instead of into the settings for all devices */
export function lookPatch(d, kind, patch) {
  const own = { ...(d.looks?.[kind] || {}) };
  for (const [k, v] of Object.entries(patch)) if (LOOK_KEYS.includes(k)) own[k] = store(v);
  return { looks: { ...(d.looks || {}), [kind]: own } };
}
/** a page's whole background (bg: its background keys) as one kind's own */
export function lookPagePatch(d, kind, key, bg) {
  const own = { ...(d.looks?.[kind] || {}) };
  own.pages = { ...(own.pages || {}), [key]: Object.fromEntries(BG_KEYS.map(k => [k, store(bg[k])])) };
  return { looks: { ...(d.looks || {}), [kind]: own } };
}
/** keys (or a page's background: "pages:<key>") of one kind back to what all devices have; no keys = the whole kind */
export function lookReset(d, kind, keys) {
  const looks = { ...(d.looks || {}) };
  if (keys) {
    const own = { ...(looks[kind] || {}) };
    for (const k of keys) { if (k.startsWith("pages:")) { const pg = { ...(own.pages || {}) }; delete pg[k.slice(6)]; if (Object.keys(pg).length) own.pages = pg; else delete own.pages; } else delete own[k]; }
    if (Object.keys(own).length) looks[kind] = own; else delete looks[kind];
  } else delete looks[kind];
  return { looks: Object.keys(looks).length ? looks : undefined };
}
/** does this kind have these keys (or "pages:<key>") of its own? */
export const hasOwn = (d, kind, keys) => { const o = lookOf(d, kind); return !!o && keys.some(k => k.startsWith("pages:") ? !!o.pages?.[k.slice(6)] : k in o); };
