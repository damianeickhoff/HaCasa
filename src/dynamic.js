// The dynamic dashboard (Settings → Dynamic): every feature has its own switch and can be limited to some devices,
// so a wall tablet can follow motion while the computer upstairs stays put.
//   activeFirst  cards that are on first on their page          usual   cards you use at this time of day first (learnt per device)
//   temp         playing media and busy appliances on the home page for as long as they run
//   activeRooms  rooms with the most things on first            roomCount  how many things are on, next to the room's name
//   follow       go to the room where motion starts, back home when it is quiet
//   forgot       a line in the ticker when lights stay on in a room without motion
// config.dyn = { [feature]: { on, where: ["phone" | "tablet" | "computer" | <device id>], ...options } }; where empty = every device
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { vpPhone, isOn } from "./util.js";
import { stateActive } from "./active.js";

/* ---------- this device: a random id and a name, both in this browser's localStorage ---------- */
const DEV_KEY = "hacasa-nova:device";
let DEV = null;
export function thisDevice() {
  if (DEV) return DEV;
  try { DEV = JSON.parse(localStorage.getItem(DEV_KEY) || "null"); } catch { DEV = null; }
  if (!DEV?.id) { DEV = { id: "d" + Math.random().toString(36).slice(2, 10), name: "" }; try { localStorage.setItem(DEV_KEY, JSON.stringify(DEV)); } catch { /* private mode */ } }
  return DEV;
}
export function nameThisDevice(name) { DEV = { ...thisDevice(), name: name || "" }; try { localStorage.setItem(DEV_KEY, JSON.stringify(DEV)); } catch { /* private mode */ } }
/** phone = the phone layout (narrow screen), tablet = a wider touch screen, computer = mouse */
export const deviceKind = () => vpPhone() ? "phone" : matchMedia("(pointer: coarse)").matches ? "tablet" : "computer";
export const KINDS = () => [{ v: "phone", l: t("Telefoons") }, { v: "tablet", l: t("Tablets") }, { v: "computer", l: t("Computers") }];

/** the settings of a feature when it is on for this device, else null. In the studio preview the device picked above the
 *  preview (computer, tablet, phone) counts, so the preview shows what that kind of device would show */
export function dyn(p, key) {
  const c = p.config?.dyn?.[key];
  if (!c?.on) return null;
  return onDevice(p, c.where) ? c : null;
}
/** does a list of devices (kinds and device ids) include this one? Nothing chosen = every device */
export function onDevice(p, w) {
  const kind = p.preview ? p.preview.pvDev || "computer" : deviceKind();
  return !w?.length || w.includes(kind) || w.includes(thisDevice().id);
}
/** the features that can be turned off per page (pages[key].dyn[feature] = false); the room order and count are for the whole top bar */
export const PAGE_FEATURES = () => [
  ["activeFirst", t("Actieve kaarten eerst")], ["usual", t("Gewoontes")], ["temp", t("Tijdelijke kaarten")],
  ["forgot", t("Vergeten lampen")], ["follow", t("Beweging volgen"), "room"]];
/** a feature on for this device and this page (home or a room id), else null */
export function dynPage(p, key, page) {
  const c = dyn(p, key);
  return c && p.config?.pages?.[page]?.dyn?.[key] !== false ? c : null;
}

/* ---------- usual for now: taps per card, kept on this device ---------- */
const USE_KEY = "hacasa-nova:usage", DAY = 1440, KEEP_DAYS = 28, PER_CARD = 40;
let USE = null;
const useLog = () => { if (USE) return USE; try { USE = JSON.parse(localStorage.getItem(USE_KEY) || "{}") || {}; } catch { USE = {}; } return USE; };
const nowMin = () => Math.floor(Date.now() / 60000);
/** remember a tap on a card (minutes since 1970, local time of day is worked out when reading) */
export function logUse(page, key) {
  if (!page || !key) return;
  const log = useLog(), k = page + "|" + key, cut = nowMin() - KEEP_DAYS * DAY;
  if ((log[k] || []).at(-1) > nowMin() - 2) return;   // fiddling with one card (a dimmer, a few taps) is one use
  log[k] = [...(log[k] || []).filter(m => m > cut), nowMin()].slice(-PER_CARD);
  try { localStorage.setItem(USE_KEY, JSON.stringify(log)); } catch { /* full or private mode */ }
}
export function forgetUse() { USE = {}; try { localStorage.removeItem(USE_KEY); } catch { /* private mode */ } }
export const useCount = () => Object.values(useLog()).reduce((n, l) => n + l.length, 0);
/** taps on this card within an hour either side of the current time of day, over the last four weeks */
function usualScore(page, key) {
  const list = useLog()[page + "|" + key]; if (!list?.length) return 0;
  const off = -new Date().getTimezoneOffset(), tod = m => ((m + off) % DAY + DAY) % DAY, now = tod(nowMin()), cut = nowMin() - KEEP_DAYS * DAY;
  return list.filter(m => m > cut && Math.min(Math.abs(tod(m) - now), DAY - Math.abs(tod(m) - now)) <= 60).length;
}
/** cards used at least `min` times around this time first (most used first), the rest after in their own order */
export function usualOrder(list, page, min = 3) {
  const s = new Map(list.map(c => [c.key, usualScore(page, c.key)])), hot = list.filter(c => s.get(c.key) >= min).sort((a, b) => s.get(b.key) - s.get(a.key));
  return hot.length ? [...hot, ...list.filter(c => !hot.includes(c))] : list;
}

/* ---------- room count next to the room's name ---------- */
export function roomLabel(p, r) {
  const c = dyn(p, "roomCount"), n = r.active || 0;
  if (!c || !n) return r.name;
  return html`${r.name}<i class=${c.style === "dot" ? "rcnt dot" : "rcnt"} title=${t("{n} aan", { n })}>${c.style === "dot" ? nothing : n}</i>`;
}

/* ---------- follow motion ---------- */
const sensorsOf = (c, r) => r.ents.motion.filter(e => !c.sensors?.length || c.sensors.includes(e.id));
/** called on every state update and every few seconds: go to the room where motion starts while nobody is using the screen,
 *  and back to the home page when that room has been quiet for `back` minutes (0 = stay) */
export function followTick(p) {
  const c = dyn(p, "follow"), rooms = p.rooms;
  if (!c || !rooms) { p._motionPrev = null; p._followed = null; return; }
  const now = Date.now(), idleFor = now - (p._lastActivity || 0), quiet = idleFor > (c.idle ?? 30) * 1000;
  const busy = !!(p.popup || p.settings || p.edit || p.searchOpen || p.drawer);
  const on = new Map(rooms.map(r => [r.id, sensorsOf(c, r).some(e => isOn(e.state))]));
  const prev = p._motionPrev; p._motionPrev = on;
  if (p._followed && p.room?.id !== p._followed.id) p._followed = null;   // the user went somewhere else themselves
  if (!prev || busy || !quiet) return;
  // a room whose page settings leave follow motion off is never a place to go to
  const rising = rooms.find(r => on.get(r.id) && !prev.get(r.id) && sensorsOf(c, r).length && p.config.pages?.[r.id]?.dyn?.follow !== false);
  if (rising && p.room?.id !== rising.id && now - (p._followAt || 0) > 20000) {
    p._followAt = now; p._followed = { id: rising.id };
    setTimeout(() => p.go(rising), 0); return;
  }
  const back = c.back ?? 5;
  if (p._followed && back > 0 && p.room?.id === p._followed.id && !on.get(p.room.id)) {
    const r = rooms.find(x => x.id === p.room.id) || p.room, last = Math.max(0, ...sensorsOf(c, r).map(e => +new Date(e.state?.last_changed || 0)));
    if (now - last > back * 60000 && idleFor > back * 60000) { p._followed = null; setTimeout(() => p.go(null), 0); }
  }
}

/* ---------- forgotten lights ---------- */
/** ticker lines for rooms where lights (and plugs, if chosen) are on while their motion sensors saw nobody for `minutes` */
export function forgotItems(p, only = null) {
  const c = dynPage(p, "forgot", only ? only.id : "home"); if (!c) return [];
  const min = c.minutes ?? 30, now = Date.now(), out = [], skip = new Set(c.skipRooms || []);
  for (const r of only ? [only] : p.rooms || []) {
    if (skip.has(r.id)) continue;
    const mot = r.ents.motion.filter(e => e.state); if (!mot.length || mot.some(e => isOn(e.state))) continue;
    const things = [...r.ents.lights, ...(c.plugs ? [...r.ents.switches, ...r.ents.strips.flatMap(s => s.switches)] : [])].filter(e => stateActive(e.state));
    if (!things.length) continue;
    const since = Math.max(...[...mot, ...things].map(e => +new Date(e.state.last_changed || 0)));
    const mins = Math.floor((now - since) / 60000); if (mins < min) continue;
    const off = () => p.openPopup({ type: "confirm", title: t("Vergeten?"), big: r.name, sub: t("{n} aan, al {m} min geen beweging. Uitzetten?", { n: things.length, m: mins }), okLabel: t("Uitzetten"),
      ok: () => { for (const e of things) p.call(e.id.split(".")[0], "turn_off", { entity_id: e.id }); } });
    out.push({ k: "forgot", icon: "mdi:lightbulb-alert-outline", bid: `forgot:${r.id}:${since}`, title: only ? t("Vergeten?") : r.name, text: t("{n} aan, al {m} min geen beweging", { n: things.length, m: mins }), tap: off });
  }
  return out;
}

export const dynStyles = `
  /* Settings → Dynamic → room count: a small number (or dot) after the room's name in the top bar */
  .rcnt{font-style:normal;font-size:10px;font-weight:700;line-height:1;min-width:16px;height:16px;padding:0 4px;box-sizing:border-box;margin-left:6px;border-radius:999px;display:inline-grid;place-items:center;background:color-mix(in srgb,currentColor 18%,transparent);color:inherit}
  .rcnt.dot{min-width:6px;width:6px;height:6px;padding:0;background:currentColor;opacity:.7}
  .dd a .rcnt{margin-left:auto}
  .f.dis{opacity:.5}   /* page settings → Dynamic: a feature that is off for the whole panel */
`;
