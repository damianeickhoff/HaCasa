// The screensaver (Settings → Screensaver): what the screen shows when nobody uses it, and what wakes it again.
// config.saver = {
//   after (minutes without touch; was idleMinutes), where [kinds | device ids] (empty = everywhere), busy (not over a camera or slideshow),
//   modes [summary | clock | weather | landscape | photos | agenda | music | library], how one | rotate | time, mode (for one),
//   every (minutes, rotate), shuffle, schedule [{ from: "07:00", mode }] (time: the latest start before now wins),
//   summary { blocks, important, bg }, clock { style, info, drift, alarm }, weather { show, anim }, landscape { scene, weather, life ("off", "often") },
//   photos { order, caption, zoom } (folders, interval, stars and keyword stay in config.photos, shared with the photo card),
//   agenda { calendars, days, waste }, music { player, next }, overlay { clock, badge },
//   wake { motion, sensors, arrive, notif, after: where | home | room, sleep }, night { on, from, to, look: dim | clock | blank | off, dim, screen } }
// A mode that has nothing to show (no music playing, no photos, no library) hands over to the next one in the list.
import { html, nothing, svg } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, tn, locale, timeOpts, getLang, hourLabel } from "./i18n.js";
import { num, isOn, atHome, domain } from "./util.js";
import { condText, condIcon, wxDays } from "./cards.js";
import { sky, wxIcon, feelsLike, nightAt, nightCond, condNow } from "./sky.js";
import { thisDevice, deviceKind } from "./dynamic.js";
import { motionOn } from "./motion.js";
import { chosen, photoMeta, dateOf, metaLine } from "./integrations/photolib.js";
import { eventDay, eventTime } from "./extras2.js";
import { plexContinue, mediaSources } from "./integrations/medialib.js";
import { landScene, SCENES } from "./saver-land.js";
import { planesIn } from "./planes.js";
import { planesLayer } from "./planes-draw.js";
import { landTry } from "./land-settings.js";
import { vizOk } from "./visualizer.js";

export const SAVER_MODES = ["summary", "clock", "weather", "landscape", "photos", "agenda", "music", "library"];
export const MODE_INFO = () => ({
  summary: { l: t("Overzicht"), s: t("tijd, wie er thuis is, meldingen"), i: "mdi:view-dashboard-outline" },
  clock: { l: t("Klok"), s: t("groot en rustig, met wat je wilt weten"), i: "mdi:clock-outline" },
  weather: { l: t("Weer"), s: t("de bewegende lucht, schermvullend"), i: "mdi:weather-partly-cloudy" },
  landscape: { l: t("Landschap"), s: t("een landschap dat de zon volgt"), i: "mdi:image-filter-hdr" },
  photos: { l: t("Foto's"), s: t("je albums als diavoorstelling"), i: "mdi:image-multiple-outline" },
  agenda: { l: t("Agenda"), s: t("vandaag en morgen"), i: "mdi:calendar-month-outline" },
  music: { l: t("Muziek"), s: t("wat er speelt, alleen als er iets speelt"), i: "mdi:music-note-outline" },
  library: { l: t("Mediatheek"), s: t("verder kijken, nieuwe films"), i: "mdi:movie-open-outline" },
});
export { SCENES };
export const SUMMARY_BLOCKS = () => [["status", t("Status")], ["weather", t("Weer")], ["people", t("Wie er thuis is")], ["notifications", t("Meldingen")], ["agenda", t("Agenda")], ["media", t("Wat er speelt")]];

/** the screensaver settings with their defaults; the 3.1 settings (idleMinutes, photos on the idle screen) still count */
export function saverCfg(c = {}) {
  const s = c.saver || {}, modes = (s.modes || []).filter(m => SAVER_MODES.includes(m));
  const list = modes.length ? modes : c.photos?.idle ? ["photos"] : ["summary"];
  return { ...s, after: +(s.after ?? c.idleMinutes ?? 0) || 0, where: s.where || [], busy: s.busy !== false, modes: list,
    how: s.how || "one", mode: list.includes(s.mode) ? s.mode : list[0], every: Math.max(1, +s.every || 10),
    schedule: s.schedule || [{ from: "07:00", mode: "photos" }, { from: "18:00", mode: "landscape" }, { from: "23:00", mode: "clock" }],
    summary: { blocks: SUMMARY_BLOCKS().map(b => b[0]), bg: "photo", ...(s.summary || {}) },
    clock: { style: "big", info: true, drift: true, ...(s.clock || {}) },
    weather: { show: "hours", anim: true, ...(s.weather || {}) },
    landscape: { scene: "mountains", weather: true, ...(s.landscape || {}) },
    photos: { order: "shuffle", caption: true, zoom: true, ...(s.photos || {}) },
    agenda: { days: 2, waste: true, ...(s.agenda || {}) },
    music: { next: true, ...(s.music || {}) },
    overlay: { clock: "tr", badge: true, ...(s.overlay || {}) },
    wake: { motion: false, sensors: [], arrive: false, notif: true, after: "where", sleep: 1, ...(s.wake || {}) },
    night: { on: false, from: "23:00", to: "07:00", look: "dim", dim: 25, ...(s.night || {}) } };
}
const mins = v => { const m = /^(\d{1,2}):(\d{2})/.exec(v || ""); return m ? +m[1] * 60 + +m[2] : null; };
const nowMins = (d = new Date()) => d.getHours() * 60 + d.getMinutes();
export function isNight(c, d = new Date()) {
  if (!c.night.on) return false;
  const a = mins(c.night.from), b = mins(c.night.to), m = nowMins(d);
  if (a == null || b == null || a === b) return false;
  return a < b ? m >= a && m < b : m >= a || m < b;
}
/** on this device? (kinds or named devices, like the dynamic features); the studio preview always shows it */
const here = (p, c) => !c.where.length || c.where.includes(deviceKind()) || c.where.includes(thisDevice().id);

/* ---------- what plays, what the library has ---------- */
function playing(p, c) {
  const all = Object.values(p.hass.states).filter(x => domain(x.entity_id) === "media_player" && x.state === "playing" && x.attributes.media_title);
  const s = c.music.player ? p.hass.states[c.music.player] : all.find(x => x.attributes.media_content_type === "music") || all.find(x => x.attributes.media_artist) || all[0];
  return s && ["playing", "paused"].includes(s.state) && s.attributes.media_title ? s : null;
}
function libItems(p) {
  let cont = []; try { cont = plexContinue(p) || []; } catch { /* no Plex */ }
  let fresh = []; try { fresh = mediaSources(p).filter(g => !g.soon).flatMap(g => g.items.slice(0, 12)); } catch { /* no library */ }
  return { cont: cont.filter(x => x.poster || x.fanart), fresh: fresh.filter(x => x.poster || x.fanart) };
}
function available(p, c, m) {
  if (m === "photos") return chosen(p, 400).length > 0;
  if (m === "music") return !!playing(p, c);
  if (m === "library") { const l = libItems(p); return l.cont.length + l.fresh.length > 0; }
  if (m === "weather") return !!p.home?.weather;
  return true;
}
/** a well-mixed number for a string (star positions, the shuffle of the day) */
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
/** the mode on screen now; `strict` = the planned one even when it has nothing to show (the settings preview) */
export function saverMode(p, c = saverCfg(p.config), d = new Date(), strict = false) {
  let list;
  if (c.how === "time") {
    const sch = c.schedule.filter(x => mins(x.from) != null && SAVER_MODES.includes(x.mode)).sort((a, b) => mins(a.from) - mins(b.from)), m = nowMins(d);
    const cur = [...sch].reverse().find(x => mins(x.from) <= m) || sch[sch.length - 1];
    list = [cur?.mode, ...c.modes].filter(Boolean);
  } else if (c.how === "rotate") {
    const day = Math.floor(d / 864e5), order = c.shuffle ? [...c.modes].sort((a, b) => hash(a + day) - hash(b + day)) : c.modes;
    const k = Math.floor(d / (c.every * 60000)) % order.length;
    list = [...order.slice(k), ...order.slice(0, k)];
  } else list = [c.mode, ...c.modes];
  if (isNight(c, d) && c.night.look === "clock") return "clock";
  if (strict) return list[0] || "clock";
  return list.find(m => available(p, c, m)) || "clock";
}

/* ---------- going to sleep and waking up (panel.js calls these) ---------- */
const busyNow = (p, c) => c.busy && (p.popup?.type === "camera" || !!p._slides);
/** every few seconds: start the screensaver after the quiet time, back to sleep after a motion wake nobody used,
 *  and the screen off / on as the night starts and ends */
export function saverTick(p) {
  if (p.preview) return;
  const c = saverCfg(p.config), quiet = Date.now() - (p._lastActivity || 0);
  if (!p.idle) {
    if (p._wokeBy && p._lastActivity === p._wokeAt && quiet > Math.max(.25, +c.wake.sleep || 1) * 60000) return sleep(p, c);
    if (c.after > 0 && here(p, c) && quiet > c.after * 60000 && !busyNow(p, c)) sleep(p, c);
    return;
  }
  screen(p, c, !(isNight(c) && c.night.look === "off"));
}
function sleep(p, c) { p._wokeBy = null; p.idle = true; screen(p, c, !(isNight(c) && c.night.look === "off")); }
/** the tablet's own screen (a Fully Kiosk switch or light), only when the night look is "off" */
function screen(p, c, on) {
  const id = c.night.screen; if (!id || !p.hass.states[id]) return;
  if (on ? !p._screenOff : p._screenOff) return;
  p._screenOff = !on;
  p.hass.callService(domain(id) === "light" ? "light" : "homeassistant", on ? "turn_on" : "turn_off", { entity_id: id }).catch?.(() => {});
}
/** woken (touch, motion, someone home, a warning): the screen on, then where to go */
export function saverWoke(p, by, room) {
  const c = saverCfg(p.config);
  screen(p, c, true);
  p._wokeBy = by || null; p._wokeAt = p._lastActivity;
  if (!by) return;
  if (c.wake.after === "home") p.go(null);
  else if (c.wake.after === "room" && room) p.go(room);
}
const ALERT = new Set(["smoke", "gas", "moisture", "carbon_monoxide", "safety", "tamper"]);
/** on every state change while the screensaver shows: motion at the chosen sensors, someone coming home, a warning */
export function saverWatch(p) {
  if (p.preview) return;
  if (!p.idle) { p._svPrev = null; return; }
  const c = saverCfg(p.config), w = c.wake, st = p.hass.states, cur = {};
  if (w.motion) for (const id of w.sensors || []) cur[id] = isOn(st[id]);
  if (w.arrive) for (const s of Object.values(st)) if (domain(s.entity_id) === "person") cur[s.entity_id] = atHome(s);
  if (w.notif) for (const s of Object.values(st)) {
    const d = domain(s.entity_id);
    if (d === "alarm_control_panel") cur[s.entity_id] = s.state === "triggered";
    else if (d === "binary_sensor" && ALERT.has(s.attributes.device_class)) cur[s.entity_id] = s.state === "on";
  }
  const prev = p._svPrev; p._svPrev = cur;
  if (!prev) return;
  const fired = Object.keys(cur).find(id => cur[id] && prev[id] === false);
  if (!fired) return;
  const kind = (w.sensors || []).includes(fired) && domain(fired) === "binary_sensor" && !ALERT.has(st[fired]?.attributes.device_class) ? "motion" : domain(fired) === "person" ? "arrive" : "alert";
  const room = kind === "motion" ? p.rooms?.find(r => r.ents.all.some(e => e.id === fired)) : null;
  p.wake(kind, room);
}

/* ---------- words for the clock ---------- */
const NUMS = { en: ["twelve", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven"],
  nl: ["twaalf", "één", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf"],
  de: ["zwölf", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"] };
/** "ten past four" / "tien over vier" / "zehn nach vier", in steps of five minutes; [small part, big part] */
export function timeWords(d = new Date(), lang = getLang()) {
  const L = NUMS[lang] ? lang : "en", n = NUMS[L], m5 = Math.round(d.getMinutes() / 5) % 12, carry = Math.round(d.getMinutes() / 5) === 12 ? 1 : 0;
  const h = d.getHours() + carry, H = k => n[(h + k) % 12];
  if (L === "nl") return [["", "vijf over", "tien over", "kwart over", "tien voor half", "vijf voor half", "half", "vijf over half", "tien over half", "kwart voor", "tien voor", "vijf voor"][m5], m5 === 0 ? H(0) + " uur" : H(m5 >= 4 ? 1 : 0)];
  if (L === "de") return [["", "fünf nach", "zehn nach", "viertel nach", "zwanzig nach", "fünf vor halb", "halb", "fünf nach halb", "zwanzig vor", "viertel vor", "zehn vor", "fünf vor"][m5], m5 === 0 ? (H(0) === "eins" ? "ein" : H(0)) + " Uhr" : H(m5 >= 5 ? 1 : 0)];
  return [["", "five past", "ten past", "quarter past", "twenty past", "twenty-five past", "half past", "twenty-five to", "twenty to", "quarter to", "ten to", "five to"][m5], m5 === 0 ? H(0) + " o'clock" : H(m5 >= 7 ? 1 : 0)];
}

/* ---------- small pieces ---------- */
const hm = d => d.toLocaleTimeString(locale(), timeOpts());
/** the time big: am/pm small beside it, so 5:15 pm stays on one line */
const bigTime = d => { const parts = new Intl.DateTimeFormat(locale(), timeOpts()).formatToParts(d), ap = parts.find(x => x.type === "dayPeriod");
  return ap ? html`${parts.filter(x => x.type !== "dayPeriod").map(x => x.value).join("").trim()}<small class="svap">${ap.value}</small>` : hm(d); };
const dateLine = (d = new Date()) => d.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
const greet = (d = new Date()) => { const h = d.getHours(); return h < 6 ? t("Goedenacht") : h < 12 ? t("Goedemorgen") : h < 18 ? t("Goedemiddag") : t("Goedenavond"); };
const temp = v => v == null ? "–" : Math.round(v) + "°";
const initials = s => String(s || "?").trim().split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();
/** the next alarm: the chosen timestamp sensor, else a companion app's next_alarm sensor; only within a day */
function nextAlarm(p, c) {
  const st = p.hass.states, id = c.clock.alarm || Object.keys(st).find(k => k.startsWith("sensor.") && k.endsWith("next_alarm") && st[k].attributes.device_class === "timestamp");
  const d = id && new Date(st[id]?.state);
  return d && !isNaN(d) && d - Date.now() > 0 && d - Date.now() < 864e5 ? d : null;
}
function sunNext(p) {
  const a = p.home?.sun?.attributes; if (!a) return null;
  const r = new Date(a.next_rising), s = new Date(a.next_setting);
  return isNaN(r) || isNaN(s) ? null : r < s ? { up: true, d: r } : { up: false, d: s };
}
const upcoming = (p, c, n = 3) => (p.events || []).filter(ev => (!c.agenda.calendars?.length || c.agenda.calendars.includes(ev.cal)) && ev.end > new Date() && eventDay(ev) <= 1).slice(0, n);
const fact = (icon, main, sub) => html`<div class="svf"><ha-icon icon=${icon}></ha-icon><span><b>${main}</b>${sub ? html`<small>${sub}</small>` : nothing}</span></div>`;

/* ---------- the modes ---------- */
function summary(p, c) {
  const h = p.home || {}, b = new Set(c.summary.blocks), w = h.weather, a = w?.attributes || {}, { today } = wxDays(p), np = playing(p, c);
  const items = (h.attention || []).filter(x => !c.summary.important || x.kind !== "update").slice(0, 3);
  const chips = [h.temp != null && [h.temp.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + "° " + t("binnen"), "mdi:home-thermometer-outline"],
    [h.lightsOn?.length ? tn(h.lightsOn.length, "{n} lamp aan", "{n} lampen aan") : t("Alle lampen uit"), "mdi:lightbulb-outline"],
    [(h.doorsOpen?.length || 0) + (h.windowsOpen?.length || 0) ? tn(h.doorsOpen.length + h.windowsOpen.length, "{n} deur of raam open", "{n} deuren of ramen open") : t("Alles dicht"), "mdi:door"],
    h.alarm && [{ disarmed: t("Alarm uit"), armed_home: t("Alarm thuis"), armed_away: t("Alarm afwezig"), armed_night: t("Alarm nacht"), triggered: t("Alarm gaat af") }[h.alarm.state] || h.alarm.state, "mdi:shield-home-outline"],
    h.energy?.power && num(h.energy.power.state) != null && [Math.round(num(h.energy.power.state)) + " W", "mdi:flash-outline"]].filter(Boolean);
  const evs = upcoming(p, c, 3), waste = c.agenda.waste !== false ? (h.waste || []).find(x => x.days != null && x.days <= 1) : null;
  const ppl = h.persons || [], home = ppl.filter(atHome).length;
  return html`<div class="svsum">
    <div class="svl">
      <div class="sveb">${dateLine()}</div>
      <div class="svbig">${bigTime(new Date())}</div>
      <div class="svgreet">${greet()}${ppl.length ? html`<span> · ${home === ppl.length ? t("iedereen is thuis") : home ? tn(home, "{n} persoon thuis", "{n} mensen thuis") : t("niemand thuis")}</span>` : nothing}</div>
      ${b.has("status") ? html`<div class="svchips">${chips.map(([l, i]) => html`<span><ha-icon icon=${i}></ha-icon>${l}</span>`)}</div>` : nothing}
      ${b.has("agenda") && (evs.length || waste) ? html`<div class="svtile svag"><div class="svcap">${t("Agenda")}</div>
        ${evs.map(ev => html`<div class="svev"><b>${eventDay(ev) === 1 ? t("morgen") : eventTime(ev)}</b><span>${ev.summary}</span></div>`)}
        ${waste ? html`<div class="svev"><b>${waste.days === 0 ? t("vandaag") : t("morgen")}</b><span>${waste.label}</span></div>` : nothing}</div>` : nothing}
    </div>
    <div class="svr">
      ${b.has("weather") && w ? html`<div class="svtile svwx">${wxIcon(condNow(p, w), 64)}<div><b>${temp(num(a.temperature))}</b><span>${condText(condNow(p, w))}${today ? html` · ${temp(num(today.temperature))} / ${temp(num(today.templow))}` : nothing}</span></div>
        ${(p.wx?.hourly || []).length ? html`<div class="svhrs">${p.wx.hourly.slice(1, 6).map(f => { const d = new Date(f.datetime); return html`<div><small>${hourLabel(d, d.getHours() + ":00")}</small>${wxIcon(nightCond(f.condition, nightAt(p.hass, f.datetime, f.is_daytime)), 26)}<b>${temp(num(f.temperature))}</b></div>`; })}</div>` : nothing}</div>` : nothing}
      ${b.has("people") && ppl.length ? html`<div class="svtile"><div class="svcap">${t("Wie er thuis is")}</div><div class="svppl">${ppl.slice(0, 6).map(s => { const at = atHome(s), pic = s.attributes.entity_picture;
        return html`<div class=${at ? "on" : ""}>${pic ? html`<img src=${pic} alt="">` : html`<i>${initials(s.attributes.friendly_name)}</i>`}<span>${s.attributes.friendly_name?.split(" ")[0] || s.entity_id}</span><small>${at ? t("thuis") : s.state === "not_home" ? t("weg") : s.state}</small></div>`; })}</div></div>` : nothing}
      ${b.has("notifications") && items.length ? html`<div class="svtile"><div class="svcap">${tn(items.length, "{n} melding", "{n} meldingen")}</div>${items.map(x => html`<div class="svnote"><ha-icon icon=${x.icon || "mdi:bell-outline"}></ha-icon><span>${x.name}<small>${x.text}</small></span></div>`)}</div>` : nothing}
      ${b.has("media") && np ? html`<div class="svtile svnp">${np.attributes.entity_picture ? html`<img src=${np.attributes.entity_picture} alt="">` : html`<ha-icon icon="mdi:music-note"></ha-icon>`}<span><b>${np.attributes.media_title}</b><small>${[np.attributes.media_artist, np.attributes.friendly_name].filter(Boolean).join(" · ")}</small></span></div>` : nothing}
    </div></div>`;
}
function clockMode(p, c) {
  const d = new Date(), st = c.clock.style, w = p.home?.weather, a = w?.attributes || {}, { today } = wxDays(p), al = nextAlarm(p, c), sun = sunNext(p), ev = upcoming(p, c, 1)[0], h = p.home || {};
  const words = st === "words" ? timeWords(d) : null, ang = { h: (d.getHours() % 12) * 30 + d.getMinutes() / 2, m: d.getMinutes() * 6 };
  return html`<div class="svclock">
    ${st === "analogue" ? html`<svg class="svana" viewBox="0 0 200 200" role="img" aria-label=${hm(d)}><circle cx="100" cy="100" r="96" class="rim"></circle>
      ${[...Array(12).keys()].map(i => svg`<line x1="100" y1=${i % 3 ? 10 : 8} x2="100" y2=${i % 3 ? 16 : 22} transform=${`rotate(${i * 30} 100 100)`} class=${i % 3 ? "tk" : "tk q"}></line>`)}
      <line x1="100" y1="100" x2="100" y2="50" class="hh" transform=${`rotate(${ang.h} 100 100)`}></line><line x1="100" y1="100" x2="100" y2="26" class="mh" transform=${`rotate(${ang.m} 100 100)`}></line><circle cx="100" cy="100" r="5" class="pin"></circle></svg>`
    : words ? html`<div class="svwords">${words[0] ? html`<span>${words[0]}</span>` : nothing}<b>${words[1]}</b></div>`
    : html`<div class=${st === "thin" ? "svtime thin" : "svtime"}>${bigTime(d)}</div>`}
    <div class="svdate">${dateLine(d)}</div>
    ${c.clock.info !== false ? html`<div class="svfacts">
      ${w ? fact(condIcon(condNow(p, w)), `${temp(num(a.temperature))} ${condText(condNow(p, w)).toLowerCase()}`, today ? t("{hi} / {lo} vandaag", { hi: temp(num(today.temperature)), lo: temp(num(today.templow)) }) : "") : nothing}
      ${ev ? fact("mdi:calendar-clock", ev.summary, (eventDay(ev) === 1 ? t("morgen") + " " : "") + eventTime(ev)) : nothing}
      ${al ? fact("mdi:alarm", hm(al), t("wekker")) : nothing}
      ${h.temp != null ? fact("mdi:home-thermometer-outline", temp(h.temp), t("binnen")) : nothing}
      ${sun ? fact(sun.up ? "mdi:weather-sunset-up" : "mdi:weather-sunset-down", hm(sun.d), sun.up ? t("zon op") : t("zon onder")) : nothing}
    </div>` : nothing}</div>`;
}
function weatherMode(p, c) {
  const w = p.home?.weather; if (!w) return emptyMode(t("Geen weer ingesteld"));
  const a = w.attributes, feels = feelsLike(a), { today } = wxDays(p), hrs = (p.wx?.hourly || []).slice(1, 9), days = (p.wx?.daily || []).slice(0, 7);
  return html`<div class="svwxm">
    <div class="svsky">${sky(p, w.state, "saver", c.weather.anim === false || !!p.config.perfMode)}</div>
    <div class="svwxt"><div class="sveb">${t("Nu")} · ${hm(new Date())}</div>
      <div class="svwxn"><b>${temp(num(a.temperature))}</b>${feels != null ? html`<span>${t("Voelt als {v}", { v: temp(feels) })}</span>` : nothing}</div>
      <div class="svwxc">${condText(condNow(p, w))}</div>
      ${today ? html`<div class="svwxs">${t("{hi} / {lo} vandaag", { hi: temp(num(today.temperature)), lo: temp(num(today.templow)) })}${num(today.precipitation_probability) >= 20 ? html` · <em>${t("{n}% kans op regen", { n: Math.round(num(today.precipitation_probability)) })}</em>` : nothing}</div>` : nothing}</div>
    ${c.weather.show === "now" ? nothing : c.weather.show === "week" && days.length ? html`<div class="svrow">${days.map(f => { const d = new Date(f.datetime);
        return html`<div><span>${d.toLocaleDateString(locale(), { weekday: "short" })}</span>${wxIcon(f.condition, 40)}<b>${temp(num(f.temperature))}</b><small>${temp(num(f.templow))}</small></div>`; })}</div>`
      : hrs.length ? html`<div class="svrow">${hrs.map(f => { const d = new Date(f.datetime), pc = num(f.precipitation_probability);
        return html`<div><span>${hourLabel(d, String(d.getHours()).padStart(2, "0") + ":00")}</span>${wxIcon(nightCond(f.condition, nightAt(p.hass, f.datetime, f.is_daytime)), 40)}<b>${temp(num(f.temperature))}</b><small>${pc != null ? pc + "%" : ""}</small></div>`; })}</div>` : nothing}
  </div>`;
}

/* landscape: the drawn scene under the real sky (saver-land.js); in the settings preview at the time and weather being tried */
function landscape(p, c) {
  const { at, cond, show } = landTry(p, "saver"), l = c.landscape;
  const w = p.home?.weather, shown = cond || (w && condNow(p, w));
  return html`<div class="svlandw">${landScene(p, l.scene, { at, cond, weather: l.weather !== false, life: l.life, show, planes: planesIn(p, "saver") })}${planesLayer(p, "saver")}
    <div class="svlt"><b>${bigTime(at || new Date())}</b><span>${[dateLine(at || new Date()), shown ? (cond ? '' : temp(num(w.attributes.temperature)) + ' ') + condText(shown).toLowerCase() : ''].filter(Boolean).join(' · ')}</span></div></div>`;
}
function photosMode(p, c) {
  let list = chosen(p, 400); if (!list.length) return emptyMode(t("Geen foto's gevonden"), t("kies mappen bij Foto's, of open eerst de fotopagina"));
  const o = c.photos.order;
  if (o === "newest" || o === "day") {
    const at = x => dateOf(photoMeta(p, x)), now = new Date();
    const md = x => { const d = at(x); return d ? Math.abs((d.getMonth() - now.getMonth()) * 31 + d.getDate() - now.getDate()) : 999; };
    list = [...list].sort(o === "newest" ? (a, b) => (at(b) || 0) - (at(a) || 0) : (a, b) => md(a) - md(b));
  }
  return html`<hcn-slides class="svslides" .hass=${p.hass} .items=${list} .start=${o === "shuffle" ? Math.floor(Math.random() * list.length) : 0} .interval=${+(p.config.photos?.interval || 0) || 8}
    ?shuffle=${o === "shuffle"} passive ?still=${c.photos.zoom === false || !!p.config.perfMode || !!p.config.noMotion} .caption=${c.photos.caption !== false ? x => metaLine(photoMeta(p, x)) : null}></hcn-slides>`;
}
function agendaMode(p, c) {
  const n = Math.max(1, +c.agenda.days || 2), h = p.home || {}, now = new Date();
  const evs = (p.events || []).filter(ev => (!c.agenda.calendars?.length || c.agenda.calendars.includes(ev.cal)) && ev.end > now);
  const cols = [...Array(n).keys()].map(k => ({ k, list: evs.filter(ev => eventDay(ev) === k) })).filter((x, i) => i < 2 || x.list.length).slice(0, 3);
  const dayName = k => k === 0 ? t("Vandaag") : k === 1 ? t("Morgen") : new Date(now.getTime() + k * 864e5).toLocaleDateString(locale(), { weekday: "long" });
  const waste = c.agenda.waste !== false ? (h.waste || []).filter(x => x.days != null && x.days <= 2).slice(0, 2) : [];
  const bdays = (p.birthdayEvents || []).filter(ev => eventDay(ev) <= 7).slice(0, 2);
  return html`<div class="svagm">
    <div class="svagl"><div class="sveb">${now.toLocaleDateString(locale(), { weekday: "long" })}</div><div class="svday">${now.getDate()}</div><div class="svmon">${now.toLocaleDateString(locale(), { month: "long" })}</div><div class="svagt">${bigTime(now)}</div>
      <div class="svpills">${waste.map(x => html`<span><ha-icon icon="mdi:trash-can-outline"></ha-icon>${x.label} · ${x.days === 0 ? t("vandaag") : x.days === 1 ? t("morgen") : t("overmorgen")}</span>`)}
        ${bdays.map(ev => html`<span><ha-icon icon="mdi:cake-variant-outline"></ha-icon>${ev.summary} · ${eventDay(ev) === 0 ? t("vandaag") : new Date(ev.start).toLocaleDateString(locale(), { weekday: "long" })}</span>`)}</div></div>
    ${cols.map(col => html`<div class=${col.k ? "svagc later" : "svagc"}><div class="svcap">${dayName(col.k)}</div>
      ${col.list.length ? col.list.slice(0, 6).map(ev => html`<div class="svagi"><b>${eventTime(ev)}</b><span>${ev.summary}${ev.location ? html`<small>${ev.location}</small>` : nothing}</span></div>`) : html`<div class="svagi none">${t("Niets gepland")}</div>`}</div>`)}
  </div>`;
}
function musicMode(p, c) {
  const s = playing(p, c); if (!s) return emptyMode(t("Er speelt nu niets"), t("dan neemt de volgende modus het over"));
  const a = s.attributes, img = a.entity_picture, dur = +a.media_duration || 0, run = s.state === "playing" && a.media_position_updated_at ? (Date.now() - new Date(a.media_position_updated_at)) / 1000 : 0;
  const pos = Math.min(dur, (+a.media_position || 0) + run), members = (a.group_members || []).map(id => p.hass.states[id]?.attributes.friendly_name).filter(Boolean);
  return html`<div class="svmu">${img ? html`<div class="svmubg" style=${`background-image:url("${img}")`}></div>` : nothing}
    <div class="svart">${img ? html`<img src=${img} alt="" @error=${e => e.target.remove()}>` : html`<ha-icon icon="mdi:music-note"></ha-icon>`}</div>
    <div class="svmut"><div class="sveb">${s.state === "playing" ? t("Speelt in {where}", { where: members.length > 1 ? members.join(" + ") : a.friendly_name }) : t("Gepauzeerd")}</div>
      <div class="svmun">${a.media_title}</div><div class="svmua">${[a.media_artist, a.media_album_name].filter(Boolean).join(" · ")}</div>
      ${dur ? html`<div class="svbar"><i style=${`width:${pos / dur * 100}%`}></i></div>` : nothing}</div>
  </div>`;
}
function libraryMode(p, c) {
  const { cont, fresh } = libItems(p), all = [...cont, ...fresh]; if (!all.length) return emptyMode(t("Niets in de mediatheek"));
  const x = all[Math.floor(Date.now() / 60000) % Math.min(all.length, 6)], isCont = cont.includes(x), rest = (cont.length ? fresh : all).filter(y => y !== x).slice(0, 7);
  return html`<div class="svlib"><div class="svlibbg" style=${`background-image:url("${x.fanart || x.poster}")`}></div>
    <div class="svlibt"><div class="sveb">${isCont ? t("Verder kijken") : t("Nieuw in de mediatheek")}</div><div class="svlibn">${x.title}</div>
      <div class="svlibs">${[x.number, x.release, String(x.genres || "").split(/\s*[,/|]\s*/)[0], x.runtime ? t("{n} min", { n: Math.round(+x.runtime) }) : ""].filter(v => v && String(v).trim()).join(" · ")}</div></div>
    ${rest.length ? html`<div class="svposters"><div class="svcap">${cont.length ? t("Net toegevoegd") : t("Meer")}</div><div>${rest.map(y => html`<img src=${y.poster || y.fanart} alt=${y.title}>`)}</div></div>` : nothing}
  </div>`;
}
const emptyMode = (a, b) => html`<div class="svempty"><b>${a}</b>${b ? html`<span>${b}</span>` : nothing}</div>`;
const RENDER = { summary, clock: clockMode, weather: weatherMode, landscape, photos: photosMode, agenda: agendaMode, music: musicMode, library: libraryMode };

/** the Music Assistant player that plays now: with "With music: MilkDrop" on, its visuals take the saver's place */
const playingMA = p => Object.values(p.hass.states).find(s => s.entity_id.startsWith("media_player.") && s.state === "playing" && s.attributes.app_id === "music_assistant" && s.attributes.active_queue) || null;
function milkSaver(p) {
  const s = p.config.idleMilk && !p.preview && vizOk(p) ? playingMA(p) : null;
  if (!s) return null;
  const a = s.attributes;
  return html`<div class="saver sv-milk" @pointerdown=${() => p.wake()}>
    <hcn-milk class="saver-milk" .hass=${p.hass} .player=${a.active_queue}></hcn-milk>
    <div class="svmk"><b>${a.media_title || ""}</b><span>${[a.media_artist, a.friendly_name].filter(Boolean).join(" · ")}</span><i>${hm(new Date())}</i></div>
  </div>`;
}

/** the screensaver over the panel; any touch wakes it. In the studio preview it shows the mode being edited (p.preview._svPick) */
export function saverScreen(p) {
  const c = saverCfg(p.config), pick = p.preview?._svPick, d = new Date(), night = isNight(c, d) && !pick;
  const mode = pick || saverMode(p, c, d), look = night ? c.night.look : null;
  if (look === "blank" || look === "off") return html`<div class="saver blank" @pointerdown=${() => p.wake()}></div>`;
  const mk = !night && !pick && milkSaver(p); if (mk) return mk;
  const drift = (mode === "clock" || mode === "summary") && c.clock.drift !== false && motionOn() ? `--dx:${(d.getMinutes() % 7 - 3) * 4}px;--dy:${(d.getMinutes() % 5 - 2) * 4}px` : "";
  const bg = mode === "summary" && c.summary.bg !== "dark" ? p.bgUrl?.(null) : "";
  const badge = c.overlay.badge !== false && !["summary"].includes(mode) ? (p.home?.attention || []).filter(x => x.kind !== "update").length : 0;
  const small = c.overlay.clock !== "off" && ["photos", "music", "library", "weather"].includes(mode);
  return html`<div class=${classMap({ saver: true, ["sv-" + mode]: true })} style=${drift} @pointerdown=${() => p.wake()}>
    ${bg && p.bgOk?.(bg) ? html`<div class="svbg" style=${`background-image:url("${bg}")`}></div>` : nothing}
    <div class="svin">${RENDER[mode](p, c)}</div>
    ${small ? html`<div class=${c.overlay.clock === "bl" ? "svsmall bl" : "svsmall"}>${hm(d)}</div>` : nothing}
    ${badge ? html`<div class="svbadge"><b>${badge}</b>${tn(badge, "melding", "meldingen")}</div>` : nothing}
    ${look === "dim" ? html`<div class="svdim" style=${`opacity:${1 - Math.max(5, Math.min(100, +c.night.dim || 25)) / 100}`}></div>` : nothing}
  </div>`;
}

export const saverStyles = `
  .saver hcn-milk.saver-milk{position:absolute;inset:0;border-radius:0;opacity:0;transition:opacity 1.5s ease}
  .saver hcn-milk.saver-milk[live]{opacity:1}
  .saver hcn-milk.saver-milk canvas{filter:saturate(1.3) blur(.4px)}
  .svmk{position:absolute;left:0;right:0;bottom:6cqh;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;padding:0 10vw;text-shadow:0 2px 12px rgba(var(--svk),.6)}
  .svmk b{font-size:clamp(22px,3.2vw,40px);font-weight:700;letter-spacing:-.5px}
  .svmk span{font-size:clamp(14px,1.6vw,20px);opacity:.75}
  .svmk i{font-style:normal;font-weight:600;font-size:clamp(28px,4vw,48px);letter-spacing:-1px;opacity:.7;margin-top:8px}
  .svlandw{position:absolute;inset:0}
  .svlandw::after{content:"";position:absolute;left:0;bottom:0;width:min(680px,100%);height:min(380px,60%);pointer-events:none;background:radial-gradient(100% 100% at 0% 100%,rgba(var(--hc-shadow-rgb),.5),rgba(var(--hc-shadow-rgb),.3) 45%,transparent)}   /* the clock stays readable on snow and sand */
  .saver{--sv:255,255,255;--svk:0,0,0;position:absolute;inset:0;z-index:60;overflow:hidden;background:rgb(var(--svk));color:rgb(var(--sv));cursor:pointer;user-select:none;-webkit-user-select:none;animation:fadeIn 1.2s ease-out both;container-type:size}
  .saver.blank{animation:none}
  .saver .svin{position:absolute;inset:0;transform:translate(var(--dx,0),var(--dy,0));transition:transform 2s ease}
  .saver .svbg{position:absolute;inset:-30px;background:center/cover no-repeat;filter:blur(18px) brightness(.42) saturate(1.1)}
  .saver .svdim{position:absolute;inset:0;background:rgb(var(--svk));pointer-events:none}
  .saver .sveb,.saver .svcap{font-size:13px;font-weight:700;letter-spacing:1.8px;text-transform:uppercase;color:rgba(var(--sv),.62)}
  .saver .svcap{margin-bottom:12px}
  .saver .svsmall{position:absolute;right:48px;top:36px;font-size:36px;font-weight:600;letter-spacing:-1px;text-shadow:0 2px 14px rgba(var(--hc-shadow-rgb),.5);z-index:2}
  .saver .svsmall.bl{right:auto;top:auto;left:48px;bottom:36px}
  .saver .svbadge{position:absolute;left:44px;top:40px;display:flex;align-items:center;gap:8px;padding:6px 14px 6px 6px;border-radius:999px;background:rgba(var(--svk),.38);font-size:13px;font-weight:700;z-index:2}
  .saver .svbadge b{min-width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--hc-warn);color:rgb(var(--svk));font-size:12px}
  .saver .svtile{background:rgba(var(--sv),.09);border:1px solid rgba(var(--sv),.12);border-radius:var(--hc-radius-xl);padding:18px 20px;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .saver :is(.svbig,.svtime,.svlt b,.svagt){white-space:nowrap}
  .saver .svap{font-size:.3em;font-weight:600;letter-spacing:0;margin-left:.15em;opacity:.7}
  .saver .svempty{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:rgb(var(--svk));color:rgba(var(--sv),.6);font-size:15px}
  .saver .svempty b{font-size:22px;color:rgba(var(--sv),.85)}
  .svsum{position:absolute;inset:0;display:flex;gap:56px;padding:clamp(28px,8cqh,90px) clamp(28px,6cqw,90px);box-sizing:border-box}
  .svsum .svl{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}
  .svsum .svr{width:min(440px,38cqw);display:flex;flex-direction:column;gap:14px;justify-content:safe center;overflow:hidden}
  .svsum .svbig{font-size:clamp(90px,24cqh,210px);font-weight:600;letter-spacing:-.04em;line-height:.92;margin-left:-.04em}
  .svsum .svgreet{font-size:clamp(18px,3.4cqh,28px);font-weight:500;color:rgba(var(--sv),.88);margin-top:12px}
  .svsum .svgreet span{color:rgba(var(--sv),.62)}
  .svsum .svchips{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
  .svsum .svchips span{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:999px;background:rgba(var(--sv),.12);font-size:14px;font-weight:600}
  .svsum .svchips ha-icon{--mdc-icon-size:17px;opacity:.75}
  .svsum .svag{margin-top:auto;max-width:560px}
  .svsum .svev{display:grid;grid-template-columns:84px 1fr;gap:12px;font-size:17px;padding:5px 0}
  .svsum .svev b{font-weight:700}
  .svsum .svwx{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:6px 16px}
  .svsum .svwx>div>b{display:block;font-size:44px;font-weight:600;letter-spacing:-1.5px;line-height:1}
  .svsum .svwx>div>span{font-size:14px;color:rgba(var(--sv),.75)}
  .svsum .svhrs{grid-column:1/-1;display:flex;justify-content:space-between;margin-top:10px;padding-top:12px;border-top:1px solid rgba(var(--sv),.12)}
  .svsum .svhrs div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:14px}
  .svsum .svhrs small{font-size:12px;color:rgba(var(--sv),.6)}
  .svsum .svppl{display:flex;gap:10px;overflow:hidden}
  .svsum .svppl>div{flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;font-weight:600;width:58px;text-align:center;opacity:.55}
  .svsum .svppl>div.on{opacity:1}
  .svsum .svppl :is(img,i){width:52px;height:52px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:rgba(var(--sv),.18);font-style:normal;font-size:19px}
  .svsum .svppl .on :is(img,i){box-shadow:0 0 0 3px var(--hc-ok)}
  .svsum .svppl small{font-size:11px;font-weight:500;color:rgba(var(--sv),.65);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
  .svsum .svnote{display:flex;gap:12px;align-items:flex-start;font-size:15px;padding:5px 0}
  .svsum .svnote ha-icon{--mdc-icon-size:19px;color:var(--hc-warn);flex:none}
  .svsum .svnote small{display:block;font-size:13px;color:rgba(var(--sv),.6)}
  .svsum .svnp{display:flex;gap:14px;align-items:center}
  .svsum .svnp img{width:52px;height:52px;border-radius:var(--hc-radius-sm);object-fit:cover}
  .svsum .svnp b{display:block;font-size:15px}
  .svsum .svnp small{font-size:13px;color:rgba(var(--sv),.65)}
  .svclock{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
  .svclock .svtime{font-size:clamp(110px,36cqh,320px);font-weight:600;letter-spacing:-.045em;line-height:.9;color:rgba(var(--sv),.9)}
  .svclock .svtime.thin{font-weight:200}
  .svclock .svwords{display:flex;flex-direction:column;font-size:clamp(48px,12cqh,110px);line-height:1.04;font-weight:300;letter-spacing:-.02em;color:rgba(var(--sv),.42)}
  .svclock .svwords b{color:rgb(var(--sv));font-weight:600}
  .svclock .svana{width:min(48cqh,420px);height:min(48cqh,420px)}
  .svclock .svana .rim{fill:none;stroke:rgba(var(--sv),.16);stroke-width:1.5}
  .svclock .svana .tk{stroke:rgba(var(--sv),.3);stroke-width:1.5;stroke-linecap:round}
  .svclock .svana .tk.q{stroke:rgba(var(--sv),.7);stroke-width:2.5}
  .svclock .svana .hh{stroke:rgb(var(--sv));stroke-width:6;stroke-linecap:round}
  .svclock .svana .mh{stroke:rgb(var(--sv));stroke-width:3.5;stroke-linecap:round}
  .svclock .svana .pin{fill:var(--hc-warn)}
  .svclock .svdate{font-size:clamp(18px,3.2cqh,26px);font-weight:500;color:rgba(var(--sv),.6);margin-top:6px}
  .svfacts{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin-top:clamp(18px,5cqh,44px);max-width:92cqw}
  .svf{display:flex;align-items:center;gap:12px;padding:12px 18px 12px 14px;border-radius:var(--hc-radius-lg);background:rgba(var(--sv),.07);text-align:left}
  .svf ha-icon{--mdc-icon-size:24px;color:rgba(var(--sv),.7)}
  .svf b{display:block;font-size:17px;font-weight:600;max-width:260px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .svf small{display:block;font-size:12.5px;color:rgba(var(--sv),.55);margin-top:1px}
  .svwxm{position:absolute;inset:0;background:linear-gradient(180deg,rgba(var(--svk),.1),rgba(var(--svk),.5))}
  .svwxm .svsky{position:absolute;inset:0}
  .svwxm .svsky .sky{filter:blur(1.2px)}
  .svwxm .svwxt{position:absolute;left:clamp(28px,6cqw,84px);top:clamp(60px,26cqh,300px);text-shadow:0 2px 18px rgba(var(--hc-shadow-rgb),.35)}
  .svwxm .svwxn{display:flex;align-items:baseline;gap:18px}
  .svwxm .svwxn b{font-size:clamp(100px,24cqh,190px);font-weight:600;letter-spacing:-.045em;line-height:.85}
  .svwxm .svwxn span{font-size:20px;color:rgba(var(--sv),.85)}
  .svwxm .svwxc{font-size:clamp(24px,4.4cqh,36px);font-weight:600;margin-top:14px}
  .svwxm .svwxs{font-size:18px;margin-top:8px;color:rgba(var(--sv),.88)}
  .svwxm .svwxs em{font-style:normal;font-weight:700}
  .svwxm .svrow{position:absolute;left:clamp(20px,6cqw,84px);right:clamp(20px,6cqw,84px);bottom:clamp(20px,7cqh,56px);display:flex;justify-content:space-around;padding:20px 10px;border-radius:var(--hc-radius-xl);background:rgba(var(--sv),.12);border:1px solid rgba(var(--sv),.18);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .svwxm .svrow>div{display:flex;flex-direction:column;align-items:center;gap:8px;font-size:15px;font-weight:600}
  .svwxm .svrow b{font-size:20px}
  .svwxm .svrow small{font-size:12.5px;color:rgba(var(--sv),.65)}
  .svlandw .svlt{position:absolute;z-index:1;left:clamp(28px,5cqw,72px);bottom:clamp(28px,7cqh,60px);text-shadow:0 2px 20px rgba(var(--hc-shadow-rgb),.35)}
  .svlandw .svlt b{display:block;font-size:clamp(56px,11cqh,96px);font-weight:600;letter-spacing:-.035em;line-height:1}
  .svlandw .svlt span{display:block;font-size:17px;font-weight:500;margin-top:8px;color:rgba(var(--sv),.88)}
  .saver hcn-slides.svslides{position:absolute;inset:0;z-index:0}
  .svagm{position:absolute;inset:0;display:flex;gap:56px;padding:clamp(84px,13cqh,110px) clamp(28px,6cqw,80px) clamp(28px,9cqh,72px);box-sizing:border-box;background:linear-gradient(160deg,rgba(var(--sv),.06),rgba(var(--sv),0))}
  .svagm .svagl{width:300px;flex:none;display:flex;flex-direction:column}
  .svagm .svday{font-size:120px;font-weight:600;letter-spacing:-.04em;line-height:.9}
  .svagm .svmon{font-size:24px;font-weight:500;color:rgba(var(--sv),.7);margin-top:6px}
  .svagm .svagt{font-size:60px;font-weight:600;letter-spacing:-2px;margin-top:40px}
  .svagm .svpills{margin-top:auto;display:flex;flex-direction:column;gap:10px}
  .svagm .svpills span{display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:var(--hc-radius-lg);background:rgba(var(--sv),.08);font-size:15px;font-weight:600}
  .svagm .svpills ha-icon{--mdc-icon-size:19px;color:var(--hc-warn)}
  .svagm .svagc{flex:1;min-width:0}
  .svagm .svagc.later{opacity:.78}
  .svagm .svagi{display:grid;grid-template-columns:96px 1fr;gap:14px;padding:15px 0;border-top:1px solid rgba(var(--sv),.1);font-size:19px;font-weight:600}
  .svagm .svagi small{display:block;font-size:14px;font-weight:500;color:rgba(var(--sv),.55);margin-top:3px}
  .svagm .svagi.none{display:block;color:rgba(var(--sv),.5);font-weight:500}
  .svmu{position:absolute;inset:0;display:flex;align-items:center;gap:clamp(28px,6cqw,72px);padding:0 clamp(28px,7cqw,96px);box-sizing:border-box}
  .svmu .svmubg{position:absolute;inset:-80px;background:center/cover no-repeat;filter:blur(60px) saturate(1.4) brightness(.55)}
  .svmu .svart{position:relative;width:min(56cqh,460px);aspect-ratio:1;flex:none;border-radius:var(--hc-radius-xl);overflow:hidden;box-shadow:0 40px 80px rgba(var(--hc-shadow-rgb),.45);display:grid;place-items:center;background:rgba(var(--sv),.1)}
  .svmu .svart img{width:100%;height:100%;object-fit:cover}
  .svmu .svart ha-icon{--mdc-icon-size:120px;opacity:.4}
  .svmu .svmut{position:relative;flex:1;min-width:0}
  .svmu .svmun{font-size:clamp(34px,7cqh,58px);font-weight:700;letter-spacing:-.02em;line-height:1.04;margin-top:16px}
  .svmu .svmua{font-size:clamp(17px,3cqh,24px);color:rgba(var(--sv),.8);margin-top:10px}
  .svmu .svbar{margin-top:30px;height:5px;border-radius:3px;background:rgba(var(--sv),.2);overflow:hidden}
  .svmu .svbar i{display:block;height:100%;background:rgb(var(--sv))}
  .svlib{position:absolute;inset:0}
  .svlib .svlibbg{position:absolute;inset:0;background:center/cover no-repeat}
  .svlib .svlibbg::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgb(var(--svk)) 0%,rgba(var(--svk),.75) 30%,rgba(var(--svk),0) 70%),linear-gradient(0deg,rgb(var(--svk)) 18%,rgba(var(--svk),.6) 42%,rgba(var(--svk),0) 70%)}
  .svlib .svlibt{position:absolute;left:clamp(28px,6cqw,72px);top:clamp(60px,14cqh,120px);width:min(560px,50cqw)}
  .svlib .svlibn{font-size:clamp(40px,8cqh,62px);font-weight:700;letter-spacing:-.025em;line-height:1.02;margin-top:12px}
  .svlib .svlibs{font-size:16px;color:rgba(var(--sv),.75);margin-top:12px}
  .svlib .svposters{position:absolute;left:clamp(28px,6cqw,72px);right:0;bottom:clamp(24px,7cqh,64px)}
  .svlib .svposters>div{display:flex;gap:16px;overflow:hidden}
  .svlib .svposters img{height:min(25cqh,200px);aspect-ratio:2/3;object-fit:cover;border-radius:var(--hc-radius-md);box-shadow:0 10px 24px rgba(var(--hc-shadow-rgb),.4)}
  @container (max-height:860px){
    .svsum .svr>.svnp{display:none}

    .svsum .svppl :is(img,i){width:44px;height:44px}
  }
  @container (max-width:700px){
    .svsum{flex-direction:column;gap:20px}
    .svsum .svr{width:auto}
    .svsum .svr>.svtile:not(.svwx){display:none}
    .svagm{flex-direction:column;gap:20px}
    .svagm .svagl{width:auto}
    .svagm .svagc.later,.svagm .svpills,.svagm .svagt{display:none}
    .svmu{flex-direction:column;justify-content:center;text-align:center}
    .svwxm .svrow>div:nth-child(n+6){display:none}
  }
`;
