// The widget next to the greeting (the spot that used to be only the weather). Every page has its own list
// (pages[key].widgets.list, settings: widget-settings.js): one widget just stands there, with more of them you swipe or
// tap the dots. With `auto` on, a widget comes forward by itself at a logical moment: who leaves in ten minutes sees how
// long they have, at night you see what is still on. What you swipe to yourself wins for ten minutes.
//   pages[key].widgets = { list: [{ k, id?, …options }], auto, where: ["phone" | "tablet" | "computer" | <device id>], phone }
// No list: the home page shows the weather, as it always did, and a room nothing.
//
// A widget is { icon, name, sub, when, ready, moment?, view, … }: `view` gives the parts and block() draws them all alike:
// a big figure with a line icon, a sentence, a line in capitals and one glass bar, the same as the weather block.
import { noteError } from "./errlog.js";
import { html, svg, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, tn, locale, timeOpts, hourLabel } from "./i18n.js";
import { num, domain, unavailable, isOn, vpPhone, relTime, atHome, localDate } from "./util.js";
import { name, deviceName } from "./model.js";
import { anyIco, inkIco, cardCfg, applianceIcon, mediaView, label, isHidden, wxExpect, APPLIANCE_ACTIVE, camStream } from "./cards.js";
import { tw } from "./motion.js";
import { applianceState, eventDay, eventTime, isWasteCalendar } from "./extras2.js";
import { AIR } from "./air-quality.js";
import { airReadings, airAdvice, personRoute, personWhere, todoEntity, todoItems, todoSet, timerList, timerLeft, hms, energyNow, energyReady, power, enCfg, liveTick } from "./cards2.js";
import { stillOn, allOff } from "./situation.js";
import { loadGraph, fmtVal } from "./graph.js";
import { onDevice } from "./dynamic.js";
import { HOLIDAYS, holidayName, holidayNext, holidayOn } from "./fest.js";
import { pollenSources, pollenCards } from "./pollen.js";
import { pickupNear, WASTE_EVENING, wasteEntries, wasteStatus } from "./waste-status.js";

const MIN = 60000, DAY = 864e5, HOLD = 10 * MIN, CALM = MIN;
const clock = d => d.toLocaleTimeString(locale(), timeOpts());
/** a time as the big figure: 8:21, or 8:21 with a small AM */
const clockFig = d => { const m = clock(d).match(/^([\d:.]+)\s*(.*)$/); return m ? [m[1].replace(/^0(\d[:.])/, "$1"), m[2]] : [clock(d), ""]; };
/** minutes as the big figure: 45 min, 1:12 h */
const minFig = m => m < 60 ? [String(Math.max(0, Math.round(m))), t("min")] : [`${Math.floor(Math.round(m) / 60)}:${String(Math.round(m) % 60).padStart(2, "0")}`, t("u")];
const inMin = m => m < 1 ? t("nu") : m < 60 ? t("over {t}", { t: t("{m} min", { m: Math.round(m) }) }) : t("over {t}", { t: minFig(m).join(" ") });
const n1 = (v, d = 1) => v == null ? "–" : v.toLocaleString(locale(), { maximumFractionDigits: d });
const sameDay = (a, b) => a.toDateString() === b.toDateString();
const dayOf = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const dt = () => html`<i class="dt"></i>`;
const join = list => list.filter(Boolean).map((x, i) => html`${i ? dt() : nothing}${x}`);
const cap1 = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
const st = (p, id) => id ? p.hass.states[id] || null : null;
const pname = s => s.attributes.friendly_name || s.entity_id;
const cell = (top, mid, low, cls = "") => html`<div class=${"wdx " + cls}><span>${top}</span>${mid}<b>${low}</b></div>`;

/* ---------- history lines ---------- */
/** the history of a sensor over the last hours, fetched once per five minutes (graph.js) */
function hist(p, id, hours) {
  const h = p.graphHist?.[`wd:${id}:${hours}`];
  if (!h || Date.now() - h.at > 5 * MIN) loadGraph(p, { id: "wd:" + id, entity: id, hours });
  return h || null;
}
const W = 320, H = 64;
function line(pts, limit = null) {
  if (!pts || pts.length < 2) return svg`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"></svg>`;
  const lo = Math.min(...pts, ...(limit != null ? [limit] : [])), hi = Math.max(...pts, ...(limit != null ? [limit] : [])), span = hi - lo || 1, y = v => H - 18 - (v - lo) / span * (H - 24);
  const xy = pts.map((v, i) => [i / (pts.length - 1) * W, y(v)]);
  let d = `M${xy[0][0].toFixed(1)},${xy[0][1].toFixed(1)}`;
  for (let i = 1; i < xy.length; i++) { const [x0, y0] = xy[i - 1], [x1, y1] = xy[i], cx = ((x0 + x1) / 2).toFixed(1); d += ` C${cx},${y0.toFixed(1)} ${cx},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`; }
  return svg`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${limit != null ? svg`<path class="lim" d="M0 ${y(limit).toFixed(1)}H${W}" vector-effect="non-scaling-stroke"/>` : nothing}<path d=${d} vector-effect="non-scaling-stroke"/></svg>`;
}
const lastHours = h => h === 24 ? t("Afgelopen 24 uur") : h % 24 === 0 ? t("Afgelopen {n} dagen", { n: h / 24 }) : t("Afgelopen {n} uur", { n: h });

/* ---------- what each widget reads ---------- */
/** the calendars of a Today widget: its own, else the default ones without the waste calendars (a pickup has its own words) */
const todayCals = (p, c) => c.cals?.length ? c.cals.filter(id => p.hass.states[id]) : (p.home.calendars || []).filter(id => !isWasteCalendar(p.hass, id));
const eventsOf = (p, c) => { const on = new Set(todayCals(p, c)); return (p.cardEvents?.length ? p.cardEvents : p.events || []).filter(ev => on.has(ev.cal)); };
/** "Bio vanavond buiten": the next pickup when it is today or tomorrow */
function wasteLine(p, now) {
  const w = wasteEntries(p, p.home.waste || []).find(x => pickupNear(x) && wasteStatus(p, x) !== "in"); if (!w) return "";
  return w.days === 0 ? t("{n} wordt vandaag opgehaald", { n: w.label }) : wasteStatus(p, w) === "out" ? t("{n} staat buiten", { n: w.label }) : now.getHours() >= WASTE_EVENING ? t("{n} moet naar buiten", { n: w.label }) : t("{n} vanavond buiten", { n: w.label });
}
const WAYS = () => [["bike", t("Fietsen"), "bike", "mdi:bike"], ["walk", t("Lopen"), null, "mdi:walk"], ["car", t("Rijden"), "car", "mdi:car"], ["bus", t("OV"), null, "mdi:bus"]];
export const leaveWays = WAYS;
/** the minutes a way takes: typed in, or from a travel time sensor (Waze, Google, HERE: minutes; hours and seconds are turned into them) */
function wayMin(p, v) {
  if (typeof v === "number") return v > 0 ? v : null;
  const s = st(p, v), n = num(s?.state); if (n == null) return null;
  const u = s.attributes.unit_of_measurement; return u === "h" ? n * 60 : u === "s" ? n / 60 : n;
}
/** where to, when to be there, and when to go: { to, at, go, ways: [[key, label, svg, mdi, min]] } */
function leaving(p, c, now) {
  const ways = WAYS().map(w => [...w, wayMin(p, c.ways?.[w[0]])]).filter(w => w[4] != null); if (!ways.length) return null;
  const by = ways.find(w => w[0] === c.by) || ways[0], need = (by[4] + (num(c.extra) || 0)) * MIN;
  let to = c.to || "", at = null;
  if (c.from === "agenda") { const ev = eventsOf(p, c).find(x => !x.allDay && x.location && +x.start - need > +now - 5 * MIN && x.start - now < 18 * 36e5); if (!ev) return null; to = ev.summary; at = ev.start; }
  else {
    const m = /^(\d{1,2}):(\d{2})/.exec(c.at || ""); if (!m) return null;
    for (let i = 0; i < 8 && !at; i++) { const d = dayOf(now); d.setDate(d.getDate() + i); if (c.days?.length && !c.days.includes(d.getDay())) continue; d.setHours(+m[1], +m[2]); if (+d - need > +now - 5 * MIN) at = d; }
    if (!at) return null;
  }
  return { to, at, go: new Date(+at - need), by, ways: [by, ...ways.filter(w => w !== by)].slice(0, 3) };
}
/** appliances and timers that are busy or just finished, the first one done first: { icon, n, left (min), pct, st, label, tap } */
function running(p, r) {
  const own = r?.ents.appliances.length ? r.ents.appliances : p.rooms.flatMap(x => x.ents.appliances), out = [];
  for (const a of own) {
    if (isHidden(p, a.id) || a.plain) continue;
    const cfg = cardCfg(p, a.id), s = applianceState(p.hass, a, cfg.threshold ?? 5), n = cfg.name || deviceName(p.hass, a.device);
    if (!APPLIANCE_ACTIVE.includes(s.st)) continue;
    out.push({ icon: cfg.icon || applianceIcon(n), n, st: s.st, left: s.end ? Math.max(0, (s.end - Date.now()) / MIN) : null, pct: s.st === "done" ? 100 : s.progress ?? null, label: s.label, doneAt: s.doneAt, tap: () => p.openPopup({ type: "appliance", a }) });
  }
  for (const s of timerList(p).filter(x => x.state === "active")) {
    const sec = timerLeft(s), all = hms(s.attributes.duration); if (sec == null) continue;
    out.push({ icon: "mdi:timer-outline", n: pname(s), st: "running", timer: true, left: sec / 60, pct: all ? Math.min(100, (1 - sec / all) * 100) : null, label: "", tap: () => p.openPopup({ type: "timers" }) });
  }
  const rank = x => x.st === "alert" ? -2 : x.st === "done" ? -1 : x.left ?? 1e6;
  return out.sort((a, b) => rank(a) - rank(b));
}
/** the dates of a countdown, soonest first: the own ones, the holidays and the birthdays: { n, d, icon } */
function dates(p, c, now) {
  const out = [], today = dayOf(now);
  for (const x of c.dates || []) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(x.d || ""); if (!m || !x.n) continue;
    let d = new Date(+m[1], m[2] - 1, +m[3]); if (x.y && d < today) { d = new Date(now.getFullYear(), m[2] - 1, +m[3]); if (d < today) d = new Date(now.getFullYear() + 1, m[2] - 1, +m[3]); }
    if (d >= today) out.push({ n: x.n, d, icon: x.icon || "mdi:star-outline", svg: x.icon ? null : "star" });
  }
  if (c.holidays !== false) for (const k of HOLIDAYS) if (holidayOn(p, p.config.fest, k)) out.push({ n: holidayName(k), d: holidayNext(k, now), icon: "mdi:creation", svg: "sparkles" });
  if (c.birthdays !== false) for (const ev of p.birthdayEvents || []) { const d = dayOf(ev.start); if (d >= today && !out.some(x => x.n === ev.summary && +x.d === +d)) out.push({ n: ev.summary, d, icon: "mdi:heart-outline", svg: "heart" }); }
  return out.map(x => ({ ...x, days: Math.round((x.d - today) / DAY) })).sort((a, b) => a.days - b.days);
}
const inDays = n => n === 0 ? t("vandaag") : n === 1 ? t("morgen") : t("{n} dagen", { n });
const rateOf = (p, r) => { const rd = airReadings(p, r); return { r, rd, rate: Math.max(0, ...rd.map(x => x.rate)), main: rd.find(x => x.dc === "carbon_dioxide") || rd.find(x => x.dc !== "humidity") || rd[0] }; };
const airRooms = p => p.rooms.filter(r => r.ents.air.some(e => !unavailable(e.state)));
/** the room an air widget is about: the chosen one, this page's, else the stuffiest */
function airOf(p, c, r) {
  const all = airRooms(p), own = all.find(x => x.id === (c.room || r?.id)); if (own) return rateOf(p, own);
  return all.map(x => rateOf(p, x)).sort((a, b) => b.rate - a.rate || (b.main?.v || 0) - (a.main?.v || 0))[0] || null;
}
const POLLEN = () => [t("geen"), t("laag"), t("matig"), t("hoog")];
function pollen(p) { try { const c = pollenCards(pollenSources(p.hass.states, p.hass.entities, p.config.outPollenNative)), v = c.map(x => x.today).filter(x => x != null); return v.length ? t("Pollen {n}", { n: POLLEN()[Math.max(...v)] }) : ""; } catch { return ""; } }
const players = (p, r) => { const own = r?.ents.media.length ? r.ents.media : p.rooms.flatMap(x => x.ents.media), seen = new Set(); return own.filter(e => st(p, e.id) && !seen.has(e.id) && seen.add(e.id)); };
/** the player to show: the chosen one, else the one that plays, else a paused one */
function playing(p, c, r) {
  const list = c.entity && st(p, c.entity) ? [p.rooms.flatMap(x => x.ents.media).find(e => e.id === c.entity) || { id: c.entity, state: st(p, c.entity), reg: p.hass.entities?.[c.entity] || {}, linked: [] }] : players(p, r);
  const all = list.map(e => ({ e, v: mediaView(p, e) })); return all.find(x => x.v.playing) || all.find(x => x.v.paused) || all[0] || null;
}
const bellOf = (p, c) => { const b = p.config.home?.doorbell; return c.bell ? [c.bell] : b?.camera === c.entity || !c.entity ? b?.triggers || [] : []; };
const camOf = (p, c, r) => st(p, c.entity) || r?.ents.cameras[0]?.state || st(p, p.config.home?.doorbell?.camera) || p.rooms.flatMap(x => x.ents.cameras)[0]?.state || Object.values(p.hass.states).find(s => domain(s.entity_id) === "camera") || null;
const rooms4 = (p, c) => { const w = p.rooms.filter(r => r.temp != null), own = c.rooms?.length ? c.rooms.map(id => w.find(r => r.id === id)).filter(Boolean) : w; return own.slice(0, 4); };
const heats = r => r.ents.climate.some(e => ["heating", "preheating"].includes(e.state?.attributes?.hvac_action));
const todoOf = (p, c) => st(p, c.entity) ? c.entity : todoEntity(p);
const isPast = (c, v) => v != null && (c.above != null && v > c.above || c.below != null && v < c.below);
/** is it this late (c.at, "22:00") or still night? */
const lateNow = (c, now) => { const m = /^(\d{1,2}):(\d{2})/.exec(c.at || "22:00"), n = now.getHours() * 60 + now.getMinutes(), a = m ? +m[1] * 60 + +m[2] : 1320; return a > 300 ? n >= a || n < 300 : n >= a && n < 300; };

/* ---------- the widgets ----------
   ready(p, c, r)         has it what it needs? If not, the page leaves it out (the settings say what is missing: need)
   moment(p, c, r, now)   { w: how much it matters, why } when it should come forward, else null
   view(p, c, r, now)     { ic, big, unit, text (a word instead of a figure), line, cap, bar, tap, cls }
   many                   a page can have more than one (another camera, another sensor) */
export const WIDGETS = {
  weather: {
    icon: "mdi:weather-partly-cloudy", name: () => t("Weer"), sub: () => t("nu, de komende uren en morgen"), when: () => t("aan het begin van de dag"), need: () => t("geen weer gevonden in Home Assistant"),
    ready: p => !!p.home.weather,
    moment: (p, c, r, now) => now.getHours() >= 5 && now.getHours() < 9 ? { w: 10, why: t("Begin van de dag") } : null,
  },
  today: {
    icon: "mdi:calendar-blank-outline", name: () => t("Vandaag"), sub: () => t("de volgende afspraak en de dag eromheen"), when: () => t("een uur voor een afspraak"), need: () => t("er is nog geen agenda gekozen"),
    ready: (p, c) => todayCals(p, c).length > 0,
    moment: (p, c, r, now) => { const ev = eventsOf(p, c).find(x => !x.allDay && x.start > now); return ev && ev.start - now <= 60 * MIN ? { w: 60, why: t("Afspraak komt eraan") } : null; },
    view: (p, c, r, now) => {
      const all = eventsOf(p, c), d0 = dayOf(now), d1 = new Date(+d0); d1.setDate(d1.getDate() + 1);
      const day = all.filter(x => x.start < d1 && x.end > d0), timed = day.filter(x => !x.allDay), ev = timed.find(x => x.end > now && x.start >= d0), whole = day.find(x => x.allDay), later = ev ? null : all.find(x => x.start >= d1);
      const [big, unit] = ev ? clockFig(ev.start) : ["", ""];
      return { ic: ["mdi:calendar-blank-outline", "calendar"], big, unit, text: ev ? "" : t("Niets meer vandaag"), tap: () => p.openPopup({ type: "agenda" }),
        line: ev ? join([ev.summary, ev.start > now ? inMin((ev.start - now) / MIN) : t("nu bezig")]) : later ? join([later.summary, [eventDay(later) === 1 ? t("morgen") : later.start.toLocaleDateString(locale(), { weekday: "long" }), later.allDay ? "" : eventTime(later)].filter(Boolean).join(" ")]) : t("Niets gepland"),
        cap: join([whole ? whole.summary : day.length ? t("{n} vandaag", { n: day.length }) : "", wasteLine(p, now)]), bar: dayLine(timed, now) };
    },
  },
  countdown: {
    icon: "mdi:star-outline", name: () => t("Aftellen"), sub: () => t("nachtjes tot iets leuks"), many: true, need: () => t("voeg hieronder een datum toe"),
    ready: (p, c) => dates(p, c, new Date()).length > 0,
    view: (p, c, r, now) => {
      const [x, ...rest] = dates(p, c, now);
      return { ic: [x.icon, x.svg], big: x.days ? String(x.days) : "", unit: x.days === 1 ? t("dag") : t("dagen"), text: x.days ? "" : t("Vandaag"), line: x.days ? t("tot {n}", { n: x.n }) : x.n, tap: () => p.openPopup({ type: "agenda" }),
        cap: x.d.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" }), bar: rest.length ? html`${rest.slice(0, 3).map(y => cell(y.n, inkIco(y.icon, y.svg), inDays(y.days), "sep"))}` : nothing };
    },
  },
  leave: {
    icon: "mdi:bike", name: () => t("Op tijd weg"), sub: () => t("wanneer je weg moet, en hoe"), when: () => t("een half uur voor je weg moet"), many: true, need: () => t("vul hieronder in waar je heen gaat, hoe laat en hoe lang het duurt"),
    ready: (p, c) => !!leaving(p, c, new Date()),
    moment: (p, c, r, now) => { const l = leaving(p, c, now); return l && l.go - now <= 30 * MIN ? { w: 90, why: t("Bijna tijd om te gaan") } : null; },
    view: (p, c, r, now) => {
      const l = leaving(p, c, now), m = (l.go - now) / MIN, soon = m <= 90, [big, unit] = soon ? minFig(m) : clockFig(l.go), f = (p.wx?.hourly || []).find(x => +new Date(x.datetime) > +l.go - 60 * MIN);
      const days = Math.round((dayOf(l.go) - dayOf(now)) / DAY), day = days === 0 ? "" : days === 1 ? t("morgen") : l.go.toLocaleDateString(locale(), { weekday: "long" });
      return { ic: [l.by[3], l.by[2]], big: m < 1 ? "" : big, unit, text: m < 1 ? t("Nu gaan") : "", cls: m <= 5 ? "hot" : "", tap: () => p.openPopup({ type: "agenda" }),
        line: m < 1 ? l.to : soon ? l.to ? t("tot je weg moet naar {n}", { n: l.to }) : t("tot je weg moet") : cap1([day, l.to ? t("weg naar {n}", { n: l.to }) : t("weg van huis")].filter(Boolean).join(" ")),
        cap: join([t("daar om {t}", { t: clock(l.at) }), l.go - now < 180 * MIN && wxExpect(p, true) || (f && num(f.temperature) != null ? `${Math.round(num(f.temperature))}°` : "")]),
        bar: html`${l.ways.map(([, n, s, i, min]) => cell(html`${n}${dt()}${t("{m} min", { m: Math.round(min) })}`, inkIco(i, s), t("weg {t}", { t: clock(new Date(+l.at - (min + (num(c.extra) || 0)) * MIN)) }), "sep"))}` };
    },
  },
  energy: {
    icon: "mdi:lightning-bolt-outline", name: () => t("Energie"), sub: () => t("verbruiken of terugleveren, per uur"), when: () => t("als je stroom over hebt"), need: () => t("kies eerst je meter in Instellingen → Verbindingen → Energie"),
    ready: p => energyReady(p),
    moment: p => { const e = energyNow(p); return e.over && e.w >= 300 ? { w: 20, why: t("Je hebt stroom over") } : null; },
    view: (p, c, r, now) => {
      const e = energyNow(p), [big, unit] = e.w == null ? ["–", "W"] : power(Math.max(0, e.w)), eh = p.energyHist || {}, en = enCfg(p);
      if ((p.home.energy.today || en.solarToday) && (!eh.at || Date.now() - eh.at > 10 * MIN)) p.loadEnergyToday();
      const by = rows => { const o = Array(24).fill(0); for (const x of rows || []) o[x.t.getHours()] += Math.max(0, x.v || 0); return o; }, use = by(eh.use), sun = by(eh.sol), top = Math.max(...use.map((v, i) => v + sun[i]), .001), hr = now.getHours(), any = (eh.use || []).length || (eh.sol || []).length;
      return { ic: e.over ? ["mdi:solar-power-variant-outline", "solar"] : ["mdi:flash-outline", "electric"], big, unit, line: e.what, tap: () => p.openPopup({ type: "energy" }),
        cap: join([e.today != null ? t("Verbruikt {n} kWh", { n: n1(e.today) }) : "", e.sunToday != null ? t("Zon {n} kWh", { n: n1(e.sunToday) }) : ""]),
        bar: any ? html`<div class="wdh24"><div class="hrs">${use.map((v, i) => html`<i class=${i > hr ? "ahead" : ""} style="height:${i > hr ? 8 : Math.max(6, (v + sun[i]) / top * 100)}%">${sun[i] > 0 && i <= hr ? html`<u style="height:${sun[i] / (v + sun[i]) * 100}%"></u>` : nothing}</i>`)}</div>
          <div class="ax">${[0, 6, 12, 18, 24].map(h => html`<span>${hourLabel(new Date(2026, 0, 1, h), h + ":00")}</span>`)}</div></div>` : nothing };
    },
  },
  climate: {
    icon: "mdi:thermometer", name: () => t("Klimaat"), sub: () => t("elke kamer in één oogopslag"), need: () => t("geen kamers met een temperatuur"),
    ready: p => p.rooms.some(r => r.temp != null),
    view: (p, c, r) => {
      const own = r?.temp != null ? r : null, v = own ? own.temp : p.home.temp, hum = own ? own.hum : p.home.hum, list = rooms4(p, c), warm = [...p.rooms].filter(x => x.temp != null).sort((a, b) => b.temp - a.temp)[0], hot = p.rooms.filter(heats), any = p.rooms.some(x => x.ents.climate.length);
      const th = own?.ents.climate[0]?.state, goal = num(th?.attributes?.temperature), out = num(p.home.weather?.attributes?.temperature), main = th || p.home.climate;
      return { ic: ["mdi:thermometer", "thermometer"], big: n1(v ?? warm?.temp), unit: "°", tap: () => main ? p.openPopup({ type: "climate", s: main }) : warm && p.go(warm),
        line: join([own ? goal != null ? t("ingesteld op {n}°", { n: n1(goal) }) : "" : warm ? t("{n} is het warmst", { n: warm.name }) : "", hum != null ? `${Math.round(hum)}%` : ""]),
        cap: hot.length ? hot.length === 1 ? t("Verwarming aan: {n}", { n: hot[0].name }) : t("Verwarming aan in {n} kamers", { n: hot.length }) : any ? t("Verwarming staat stil") : "",
        bar: html`${list.map(x => cell(x.name, html`<span class=${heats(x) ? "hot" : ""}>${anyIco(p.hass.areas?.[x.id]?.icon || "mdi:home-outline")}</span>`, n1(x.temp) + "°"))}${out != null ? cell(t("Buiten"), inkIco("mdi:tree-outline", "tree"), n1(out, 0) + "°", "sep end") : nothing}` };
    },
  },
  air: {
    icon: "mdi:weather-windy", name: () => t("Lucht"), sub: () => t("CO₂, luchtvochtigheid en pollen"), when: () => t("als het benauwd wordt"), many: true, need: () => t("geen kamer met een luchtsensor"),
    ready: p => airRooms(p).length > 0,
    moment: (p, c, r) => { const a = airOf(p, c, r); return a?.rate === 2 ? { w: 45, why: t("{n}: het is benauwd", { n: a.r.name }) } : null; },
    view: (p, c, r) => {
      const a = airOf(p, c, r), m = a.main, rule = AIR[m.dc], h = hist(p, m.e.id, 12), hum = a.rd.find(x => x.dc === "humidity");
      return { ic: ["mdi:weather-windy", "wind"], big: n1(m.v, m.v != null && m.v < 10 ? 1 : 0), unit: m.unit || m.l, line: join([r && a.r.id === r.id ? "" : a.r.name, airAdvice(a.rd)]), tap: () => p.openPopup({ type: "air", roomId: a.r.id }),
        cap: join([m.l, hum && hum !== m ? t("Vocht {n}%", { n: Math.round(hum.v) }) : "", pollen(p)]),
        bar: html`<div class="wdln">${line(h?.pts, rule?.mid)}${rule ? html`<small class="a">${t("te hoog vanaf {n}", { n: rule.mid })}</small>` : nothing}<small class="b">${lastHours(12)}</small></div>` };
    },
  },
  people: {
    icon: "mdi:account-group-outline", name: () => t("Huishouden"), sub: () => t("wie er thuis is en wie onderweg"), when: () => t("als iemand onderweg naar huis is"), need: () => t("geen personen in Home Assistant"),
    ready: p => p.home.persons.length > 0,
    moment: p => { const s = p.home.persons.find(x => !atHome(x) && personRoute(p, x)); return s ? { w: 40, why: t("{n} is onderweg", { n: pname(s) }) } : null; },
    view: p => {
      const all = p.home.persons, home = all.filter(atHome), away = all.filter(s => !atHome(s)), road = away.map(s => ({ s, r: personRoute(p, s) })).find(x => x.r), eta = r => r?.min != null ? clock(new Date(Date.now() + r.min * MIN)) : "";
      const where = s => { const r = personRoute(p, s); return atHome(s) ? t("Thuis") : r ? eta(r) || t("onderweg") : personWhere(s); }, rest = away.filter(s => s !== road?.s);
      return { ic: ["mdi:account-group-outline", "people"], big: String(home.length), unit: t("van {n} thuis", { n: all.length }), dim: true, tap: () => p.openPopup({ type: "people" }),
        line: road ? road.r.min != null ? t("{n} is onderweg, thuis om {t}", { n: pname(road.s), t: eta(road.r) }) : join([pname(road.s), ...road.r.text.split(" · ")]) : away.length ? join(away.slice(0, 2).map(s => `${pname(s)}: ${personWhere(s)}`)) : t("Iedereen is thuis"),
        cap: road ? rest.slice(0, 2).map(s => `${pname(s)}: ${personWhere(s)}`).join(", ") : away.length ? t("sinds {t}", { t: relTime(away.map(s => s.last_changed).sort().at(-1)) }) : "",
        bar: html`${[...home, ...away].slice(0, 6).map(s => html`<div class="wdx face"><span class=${atHome(s) ? "av" : "av away"}>${s.attributes.entity_picture ? html`<img src=${s.attributes.entity_picture} alt="">` : pname(s).trim().charAt(0).toUpperCase()}</span><span>${where(s)}</span></div>`)}` };
    },
  },
  shut: {
    icon: "mdi:lock-open-variant-outline", name: () => t("Alles dicht?"), sub: () => t("wat er nog aan of open staat"), when: (p, c) => t("vanaf {t}", { t: c?.at || "22:00" }),
    ready: () => true,
    moment: (p, c, r, now) => lateNow(c, now) && Object.values(stillOn(p)).some(x => x.length) ? { w: 70, why: t("Er staat nog iets aan") } : null,
    view: p => {
      const s = stillOn(p), nm = e => label(p, e), dev = a => deviceName(p.hass, a.device) || nm({ id: a.key }), off = s.lights.length + s.media.length;
      const list = [...s.open.map(e => ["mdi:door-open", "door", nm(e), t("open"), true]), ...s.lights.map(e => ["mdi:lightbulb-outline", "bulb", nm(e), t("aan")]), ...s.media.map(e => ["mdi:music-note-outline", "music", nm(e), t("speelt")]), ...s.covers.map(e => ["mdi:window-shutter-open", "blinds", nm(e), t("open")]), ...s.appliances.map(a => [applianceIcon(dev(a)), null, dev(a), t("draait")])];
      const n = list.length, al = p.home.alarm, arm = al && !unavailable(al) ? al.state === "disarmed" ? t("Alarm staat uit") : al.state.startsWith("armed") ? t("Alarm staat aan") : "" : "", tap = () => p.openPopup({ type: "leaving" });
      const words = [s.open.length ? tn(s.open.length, "{n} open", "{n} open") : "", s.lights.length ? tn(s.lights.length, "{n} lamp aan", "{n} lampen aan") : "", s.media.length ? t("muziek of tv aan") : "", s.covers.length ? tn(s.covers.length, "{n} rolluik open", "{n} rolluiken open") : "", s.appliances.length ? tn(s.appliances.length, "{n} apparaat draait", "{n} apparaten draaien") : ""].filter(Boolean);
      return { ic: n ? ["mdi:lock-open-variant-outline", "lock_open"] : ["mdi:lock-outline", "lock"], big: n ? String(n) : "", unit: t("nog aan of open"), text: n ? "" : t("Alles dicht"), dim: true, line: n ? join(words.slice(0, 3)) : t("Geen lampen aan, niets open, niets speelt"), cap: arm, tap,
        bar: n ? html`<div class="wdrows">${list.slice(0, n > 2 ? 1 : 2).map(([i, svgN, l, v, warn]) => html`<span>${inkIco(i, svgN)}<b>${l}</b><small class=${warn ? "warn" : ""}>${v}</small></span>`)}${n > 2 ? html`<span class="more">${t("en nog {n}", { n: n - 1 })}</span>` : nothing}</div>${off ? html`<button class="wdbtn" @click=${ev => { ev.stopPropagation(); allOff(p, s); }}>${t("Alles uit")}</button>` : nothing}` : nothing };
    },
  },
  running: {
    icon: "mdi:washing-machine", name: () => t("Nu bezig"), sub: () => t("apparaten en timers"), when: () => t("als iets bijna klaar is, of net klaar"), need: () => t("geen apparaten of timers gevonden"),
    ready: p => p.rooms.some(r => r.ents.appliances.some(a => !a.plain)) || timerList(p).length > 0,
    moment: (p, c, r) => { const x = running(p, r).find(y => y.st === "alert" || y.st === "done" && Date.now() - +(y.doneAt || 0) < 15 * MIN || y.left != null && y.left <= (y.timer ? 5 : 10)); return x ? { w: 50, why: x.st === "alert" ? `${x.n}: ${x.label}` : x.st === "done" ? t("{n} is klaar", { n: x.n }) : t("{n} is bijna klaar", { n: x.n }) } : null; },
    view: (p, c, r) => {
      const all = running(p, r), x = all[0];
      if (!x) return { ic: ["mdi:washing-machine", "washing_machine"], text: t("Niets bezig"), line: t("Alle apparaten staan stil") };
      const [big, unit] = x.st === "running" && x.left != null ? minFig(Math.ceil(x.left)) : ["", ""];
      return { ic: [x.icon], big, unit, text: big ? "" : x.st === "done" ? t("Klaar") : x.st === "alert" || x.st === "waiting" ? x.label : t("Bezig"), line: big ? t("tot {n} klaar is", { n: x.n }) : x.n, tap: x.tap,
        cap: all.length > 1 ? t("nog {n} bezig", { n: all.length - 1 }) : x.label, bar: html`${all.slice(0, 3).map(y => html`<div class="wdx sep run" @click=${ev => { ev.stopPropagation(); y.tap(); }}><span>${inkIco(y.icon)}<em>${y.n}</em></span><i class="trk"><u style="width:${Math.round(y.pct ?? 0)}%"></u></i><b>${y.st === "done" ? t("Klaar") : y.left != null ? minFig(Math.ceil(y.left)).join(" ") : y.pct != null ? Math.round(y.pct) + "%" : t("Bezig")}</b></div>`)}` };
    },
  },
  list: {
    icon: "mdi:format-list-checks", name: () => t("Lijst"), sub: () => t("boodschappen of een andere lijst"), many: true, need: () => t("geen lijst in Home Assistant"),
    ready: (p, c) => !!todoOf(p, c),
    view: (p, c) => {
      const id = todoOf(p, c), items = todoItems(p, id), open = (items || []).filter(x => x.status !== "completed"), done = (items || []).length - open.length, due = open.filter(x => x.due).sort((a, b) => a.due.localeCompare(b.due))[0];
      return { ic: ["mdi:checkbox-marked-outline", "check"], big: !items || open.length ? String(items ? open.length : num(st(p, id).state) ?? "–") : "", unit: t("open"), text: items && !open.length ? t("Alles gedaan") : "", line: cardCfg(p, id).name || pname(st(p, id)), tap: () => p.openPopup({ type: "todo", id }),
        cap: due ? `${due.summary}: ${localDate(due.due).toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" })}` : done ? tn(done, "{n} afgerond", "{n} afgerond") : "",
        bar: open.length ? html`<div class="wdchk">${open.slice(0, 4).map(x => html`<button @click=${ev => { ev.stopPropagation(); const b = ev.currentTarget; b.classList.add("done"); Promise.resolve(todoSet(p, id, x, true)).catch(() => b.classList.remove("done")); }}><i></i><span>${x.summary}</span></button>`)}</div>` : nothing };
    },
  },
  media: {
    icon: "mdi:music-note-outline", name: () => t("Speelt nu"), sub: () => t("muziek en films, met knoppen"), when: () => t("zolang er iets speelt"), need: () => t("geen speakers of tv's gevonden"),
    ready: (p, c, r) => !!playing(p, c, r),
    moment: (p, c, r) => { const x = playing(p, c, r); return x?.v.playing ? { w: 30, why: t("Speelt in {n}", { n: p.rooms.find(y => y.ents.media.some(e => e.id === x.e.id))?.name || label(p, x.e) }) } : null; },
    view: (p, c, r, now, on) => {
      const { e, v } = playing(p, c, r), live = v.playing || v.paused, a = v.info?.attributes || {}, vol = num(a.volume_level ?? v.main?.attributes?.volume_level), dur = num(a.media_duration), pos = num(a.media_position), tap = () => p.openPopup({ type: "media", e });
      if (!live) return { ic: ["mdi:music-note-outline", "music"], text: t("Er speelt niets"), line: label(p, e), tap };
      const at = dur && pos != null ? Math.min(dur, Math.max(0, pos + (v.playing && a.media_position_updated_at ? (Date.now() - new Date(a.media_position_updated_at)) / 1000 : 0))) : null, ms = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
      liveTick(p, "widget", on && v.playing && at != null && !p.config.perfMode);
      const act = svc => ev => { ev.stopPropagation(); p.call("media_player", svc, { entity_id: v.ctl }); }, title = v.title || v.app?.name || label(p, e);
      return { cls: "med", tap, top: html`<div class="wdm"><div><b>${title}</b><div class="wdl">${v.artist || (v.title ? v.app?.name : "") || ""}</div></div>${v.art ? html`<img src=${v.art} alt="">` : html`<span class="noart">${inkIco("mdi:music-note-outline", "music")}</span>`}</div>`,
        cap: join([label(p, e), vol != null ? t("volume {n}%", { n: Math.round(vol * 100) }) : ""]),
        bar: html`<div class="wdplay"><div><button title=${t("Vorige")} aria-label=${t("Vorige")} @click=${act("media_previous_track")}><ha-icon icon="mdi:skip-previous"></ha-icon></button><button class="main" title=${t("Afspelen/pauze")} aria-label=${t("Afspelen/pauze")} @click=${act("media_play_pause")}><ha-icon icon=${v.playing ? "mdi:pause" : "mdi:play"}></ha-icon></button><button title=${t("Volgende")} aria-label=${t("Volgende")} @click=${act("media_next_track")}><ha-icon icon="mdi:skip-next"></ha-icon></button></div>
          ${at != null ? html`<div class="pos"><span>${ms(at)}</span><i class="trk"><u style="width:${(at / dur * 100).toFixed(1)}%"></u></i><span>${ms(dur)}</span></div>` : nothing}</div>` };
    },
  },
  camera: {
    icon: "mdi:cctv", name: () => t("Camera"), sub: () => t("een live beeld"), when: () => t("als er wordt aangebeld"), many: true, need: () => t("geen camera's gevonden"),
    ready: (p, c, r) => !!camOf(p, c, r),
    moment: (p, c, r) => { const s = bellOf(p, { ...c, entity: c.entity || camOf(p, c, r)?.entity_id }).map(id => st(p, id)).find(x => x && !unavailable(x) && (domain(x.entity_id) === "event" ? Date.now() - new Date(x.state) < 2 * MIN : isOn(x) || Date.now() - new Date(x.last_changed) < 2 * MIN)); return s ? { w: 100, why: t("Er is aangebeld") } : null; },
    view: (p, c, r, now, on) => {
      const s = camOf(p, c, r), e = p.rooms.flatMap(x => x.ents.cameras.map(y => ({ ...y, room: x }))).find(y => y.id === s.entity_id), mot = e?.room.motion, un = unavailable(s);
      return { cls: "cam", tap: () => p.openPopup({ type: "camera", s }), top: html`<div class="wdl">${join([label(p, e || { id: s.entity_id, state: s }), un ? t("Onbereikbaar") : mot ? isOn(mot) ? t("nu beweging") : t("beweging {t}", { t: relTime(mot.last_changed) }) : ""])}</div>
        <div class="wdcam">${s.attributes.entity_picture && !un ? html`<hcn-cam-snap .src=${s.attributes.entity_picture} .stream=${camStream(s)} .live=${!!c.live && on} .paused=${!!p.idle}></hcn-cam-snap>` : html`<span class="noart">${inkIco("mdi:cctv", "camera")}</span>`}${c.live && on && !un ? html`<em>${t("Live")}</em>` : nothing}</div>` };
    },
  },
  sensor: {
    icon: "mdi:chart-line", name: () => t("Eigen sensor"), sub: () => t("een sensor naar keuze, groot, met het verloop"), when: () => t("als hij voorbij je grens gaat"), many: true, need: () => t("kies hieronder een sensor"),
    ready: (p, c) => !!st(p, c.entity),
    moment: (p, c) => { const s = st(p, c.entity); return isPast(c, num(s?.state)) ? { w: 80, why: t("{n} is voorbij je grens", { n: c.name || pname(s) }) } : null; },
    view: (p, c) => {
      const s = st(p, c.entity), v = num(s.state), unit = s.attributes.unit_of_measurement || "", hours = +c.hours || 24, h = v != null ? hist(p, c.entity, hours) : null, first = h?.pts?.[0], d = first != null ? v - first : null, limit = c.above ?? c.below ?? null;
      const flat = d == null || Math.abs(d) < Math.max(Math.abs(v) * .005, .05), ago = hours % 24 ? t("{n} uur geleden", { n: hours }) : hours === 24 ? t("gisteren") : t("{n} dagen geleden", { n: hours / 24 });
      return { ic: [c.icon || s.attributes.icon || SENSOR_ICON[s.attributes.device_class] || "mdi:chart-line", c.icon || s.attributes.icon || SENSOR_ICON[s.attributes.device_class] ? null : "chart"], big: v != null ? Math.abs(v) >= 1000 ? Math.round(v).toLocaleString(locale()) : n1(v, Math.abs(v) >= 100 ? 0 : 1) : "", unit: unit === "°C" || unit === "°F" ? "°" : unit, text: v == null ? unavailable(s) ? t("Onbereikbaar") : p.hass.formatEntityState?.(s) ?? s.state : "",
        line: c.name || pname(s), cls: isPast(c, v) ? "hot" : "", tap: () => p.moreInfo(c.entity), cap: v == null || d == null ? "" : flat ? t("gelijk aan {t}", { t: ago }) : d > 0 ? t("{n} hoger dan {t}", { n: fmtVal(d, unit), t: ago }) : t("{n} lager dan {t}", { n: fmtVal(-d, unit), t: ago }),
        bar: v != null ? html`<div class="wdln">${line(h?.pts, limit)}${limit != null ? html`<small class="a">${t("grens {n}", { n: fmtVal(limit, unit) })}</small>` : nothing}<small class="b">${lastHours(hours)}</small></div>` : nothing };
    },
  },
};
const SENSOR_ICON = { temperature: "mdi:thermometer", humidity: "mdi:water-percent", moisture: "mdi:water-percent", power: "mdi:flash-outline", energy: "mdi:flash-outline", battery: "mdi:battery", carbon_dioxide: "mdi:molecule-co2", pressure: "mdi:gauge", illuminance: "mdi:brightness-6", wind_speed: "mdi:weather-windy", volume_storage: "mdi:water-outline", water: "mdi:water-outline", monetary: "mdi:cash", distance: "mdi:map-marker-distance" };

/** the day as a line from 8 to 20 (wider when something falls outside), the appointments as blocks on it and where it is now */
function dayLine(timed, now) {
  const d0 = dayOf(now), hr = d => Math.min(24, Math.max(0, (d - d0) / 36e5)), from = Math.min(8, ...timed.map(x => Math.floor(hr(x.start)))), to = Math.max(20, ...timed.map(x => Math.ceil(hr(x.end)))), at = h => (h - from) / (to - from) * 100, n = hr(now);
  const b = timed.map(x => ({ x, l: at(hr(x.start)), w: Math.max(2.5, at(hr(x.end)) - at(hr(x.start))), on: x.start <= now && x.end > now, past: x.end <= now })), next = b.find(x => !x.past), seen = [];
  // a name over each block that has the room for it; the next appointment first, so its name is never the one that gives way
  for (const x of [next, ...b].filter(Boolean)) { const c = x.l + x.w / 2; if (seen.some(y => y.x === x.x)) continue; const near = Math.min(100, ...seen.map(y => Math.abs(y.c - c))); if (near >= 26) seen.push({ x: x.x, c }); }
  const room = s => { const o = seen.filter(y => y !== s).map(y => Math.abs(y.c - s.c) - 15).concat(2 * Math.min(s.c, 100 - s.c)); return Math.max(20, Math.min(60, ...o)); };
  return html`<div class="wdday">${seen.map(s => { const w = room(s), l = Math.min(100 - w, Math.max(0, s.c - w / 2)); return html`<span class=${s.x === next?.x ? "nm nx" : "nm"} style=${`left:${l}%;width:${w}%;text-align:${s.c - w / 2 < 0 ? "left" : s.c + w / 2 > 100 ? "right" : "center"}`}>${s.x.summary}</span>`; })}
    ${b.map(x => html`<i class=${x === next ? "nx" : x.past ? "past" : ""} style="left:${x.l}%;width:${x.w}%"></i>`)}<s></s>${n >= from && n <= to ? html`<u style="left:${at(n)}%"></u>` : nothing}
    ${[0, 1, 2, 3].map(i => { const h = from + (to - from) * i / 3, d = new Date(+d0 + Math.round(h) * 36e5); return html`<small style="left:${i * 100 / 3}%">${hourLabel(d, `${Math.round(h) % 24}:00`)}</small>`; })}</div>`;
}

/* ---------- which widgets a page has, and which one is in front ---------- */
const DEFAULT = [{ k: "weather" }];
export const widgetsOf = (p, key) => p.config.pages?.[key]?.widgets || {};
export const listOf = (cfg, key) => (cfg?.list || (key === "home" ? DEFAULT : [])).filter(w => WIDGETS[w.k]);
export const idOf = w => w.id || w.k;
const main = p => p.preview || p;   // the settings' preview asks the panel that made it
/** the time that counts: now, or the one tried in the settings of this page */
export function widgetTime(p, key) { const s = main(p), o = s._wdTry; if (!o || o.page !== key || !s.settings || s.spage?.key !== key) return new Date(); const d = new Date(); d.setHours(0, o.time, 0, 0); return d; }
/** changes when the preview has to be drawn again (studio.js) */
export const widgetKey = p => [p._wdTry?.page, p._wdTry?.time, p._wdRev].join("|");
/** show this widget now; by: "set" for a tap in the settings, which is forgotten when they close */
export function showWidget(p, key, id, by) { const s = main(p); (s._wd ||= {})[key] = id ? { id, at: Date.now(), by } : null; s._wdRev = (s._wdRev || 0) + 1; s.requestUpdate(); if (s !== p) p.requestUpdate(); }

const ready = (p, w, r) => { try { return !!WIDGETS[w.k].ready(p, w, r); } catch (e) { console.warn("[hacasa-nova] widget " + w.k, e); noteError("widget " + w.k, e); return false; } };
export const widgetReady = ready;
export function momentOf(p, w, r, now) { if (w.auto === false) return null; try { return WIDGETS[w.k].moment?.(p, w, r, now) || null; } catch { return null; } }
/** { w: the widget in front, why: the reason it came by itself, hand: swiped to, auto: is it on here } */
export function inFront(p, key, list, r, now = widgetTime(p, key)) {
  const cfg = widgetsOf(p, key), s = main(p), auto = !!cfg.auto && onDevice(p, cfg.where), o = s._wd?.[key], trying = !!s._wdTry && s.settings;
  const hand = o && !(o.by === "set" && !s.settings) && (!auto || Date.now() - o.at < HOLD) ? list.find(w => idOf(w) === o.id) : null;
  if (hand) return { w: hand, hand: true, auto };
  if (auto) {
    let best = null; for (const w of list) { const m = momentOf(p, w, r, now); if (m && (!best || m.w > best.m.w)) best = { w, m }; }
    // a moment that just passed stays for a minute, so a value around a limit doesn't make the spot flip back and forth
    const held = (p._wdHeld ||= {})[key], h = held && !trying && Date.now() - held.at < CALM && (!best || best.m.w <= held.m.w) && list.find(w => idOf(w) === held.id);
    if (h && (!best || idOf(best.w) !== held.id)) return { w: h, why: held.m.why, auto };
    if (best) { if (!trying) p._wdHeld[key] = { id: idOf(best.w), m: best.m, at: Date.now() }; return { w: best.w, why: best.m.why, auto }; }
  }
  return { w: list[0], auto };
}

/* ---------- drawing ---------- */
/** one widget as the page shows it. on: it is the one in front (a camera streams and a track counts only then) */
function block(p, w, r, now, on) {
  const def = WIDGETS[w.k];
  if (w.k === "weather") return p.renderWx(p.home.weather, true, w.hours !== false, w.icons);
  let v; try { v = def.view(p, w, r, now, on); } catch (e) { console.warn("[hacasa-nova] widget " + w.k, e); noteError("widget " + w.k, e); return nothing; }
  const open = v.tap ? ev => { ev.stopPropagation(); v.tap(); } : null;
  return html`<div class=${`wdw wd-${w.k} ${v.cls || ""}`} role=${v.tap ? "button" : "group"} tabindex=${v.tap && on ? "0" : "-1"} aria-label=${def.name()} @click=${open || nothing} @keydown=${ev => { if (open && ev.target === ev.currentTarget && (ev.key === "Enter" || ev.key === " ")) { ev.preventDefault(); open(ev); } }}>
    ${v.top || html`<div class="wdf">${v.ic[0]?.startsWith?.("hacasa:") ? anyIco(v.ic[0]) : inkIco(v.ic[0], v.ic[1])}${v.text ? html`<b class="txt">${v.text}</b>` : html`<b>${tw(v.big)}${v.unit === "°" ? html`<sup>°</sup>` : v.unit ? html`<small class=${v.dim ? "dim" : ""}>${v.unit}</small>` : nothing}</b>`}</div><div class="wdl">${v.line}</div>`}
    ${v.cap && (!Array.isArray(v.cap) || v.cap.length) ? html`<div class="wdc">${v.cap}</div>` : nothing}
    ${v.bar && v.bar !== nothing ? html`<div class="wdb">${v.bar}</div>` : nothing}</div>`;
}
/** a widget that can't show anything yet, while the page is being edited: what it still needs */
const hint = (p, key, w) => html`<div class="wdw todo" @click=${ev => { ev.stopPropagation(); p.openPopup({ type: "page", key, tab: "widget" }); }}><div class="wdl">${WIDGETS[w.k].name()}</div><div class="wdc">${WIDGETS[w.k].need?.() || t("nog niets te tonen")}</div></div>`;

/** follow the finger or the mouse; past a third of the width (or a quick flick) the next one comes */
function swipe(p, key, list, i, ev) {
  if (ev.button) return;
  const box = ev.currentTarget, track = box.firstElementChild, x0 = ev.clientX, y0 = ev.clientY, t0 = Date.now(), scale = box.getBoundingClientRect().width / box.offsetWidth || 1; let dx = 0, live = false;
  const move = e => {
    if (e.pointerId !== ev.pointerId) return;
    dx = (e.clientX - x0) / scale; if (!live) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - y0)) return; live = true; box.classList.add("drag"); try { box.setPointerCapture(ev.pointerId); } catch { /* the pointer is gone already */ } }
    const edge = i === 0 && dx > 0 || i === list.length - 1 && dx < 0; track.style.setProperty("--dx", `${edge ? dx / 4 : dx}px`);
  };
  const up = e => {
    if (e.pointerId !== ev.pointerId) return;
    for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]]) removeEventListener(n, f);
    if (!live) return;
    box.classList.remove("drag"); track.style.removeProperty("--dx"); box.__swiped = Date.now();
    const far = Math.abs(dx) > box.offsetWidth / 3 || Math.abs(dx) > 40 && Date.now() - t0 < 350, to = i + (dx < 0 ? 1 : -1);
    if (e.type === "pointerup" && far && list[to]) showWidget(p, key, idOf(list[to]));
  };
  for (const [n, f] of [["pointermove", move], ["pointerup", up], ["pointercancel", up]]) addEventListener(n, f);
}

/** the spot next to the title of a page: nothing, one widget, or a row of them to swipe through */
export function widgetSpot(p, key, r = null) {
  const cfg = widgetsOf(p, key), all = listOf(cfg, key), edit = p.editing(key), list = edit ? all : all.filter(w => ready(p, w, r)), phone = vpPhone(), onPhone = key === "home" ? !!p.config.home?.wxMobile : cfg.phone !== false;
  if (phone && !onPhone) return nothing;
  if (!list.length) return edit ? html`<div class="wdg"><button class="wdadd" @click=${ev => { ev.stopPropagation(); p.openPopup({ type: "page", key, tab: "widget" }); }}><ha-icon icon="mdi:plus"></ha-icon>${t("Widget toevoegen")}</button></div>` : nothing;
  const now = widgetTime(p, key), draw = (w, on) => ready(p, w, r) ? block(p, w, r, now, on) : hint(p, key, w);
  if (list.length === 1 && list[0].k === "weather" && ready(p, list[0], r)) return p.renderWx(p.home.weather, onPhone, list[0].hours !== false, list[0].icons);   // only the weather: the block as it always was
  if (list.length === 1) return html`<div class="wdg">${draw(list[0], true)}</div>`;
  const f = inFront(p, key, list, r, now), i = list.indexOf(f.w);
  return html`<div class="wdg many" role="group" aria-roledescription="carousel" aria-label=${t("Widgets")}>
    <div class="wdv" @pointerdown=${ev => swipe(p, key, list, i, ev)} @click=${{ capture: true, handleEvent: ev => { if (Date.now() - (ev.currentTarget.__swiped || 0) < 400) { ev.stopPropagation(); ev.preventDefault(); } } }}><div class="wdt" style="--i:${i}">${list.map((w, n) => html`<div class="wds" ?inert=${n !== i} aria-hidden=${n === i ? "false" : "true"}>${draw(w, n === i)}</div>`)}</div></div>
    <div class="wdn"><div class="why">${f.hand && f.auto ? html`<button @click=${ev => { ev.stopPropagation(); showWidget(p, key, null); }}><ha-icon icon="mdi:auto-fix"></ha-icon>${t("Terug naar automatisch")}</button>` : f.why ? html`<span><ha-icon icon="mdi:auto-fix"></ha-icon>${f.why}</span>` : nothing}</div>
      <div class="dots">${list.map((w, n) => html`<button class=${classMap({ on: n === i })} title=${WIDGETS[w.k].name()} aria-label=${WIDGETS[w.k].name()} aria-current=${n === i ? "true" : "false"} @click=${ev => { ev.stopPropagation(); showWidget(p, key, idOf(w)); }}><i></i></button>`)}</div></div></div>`;
}

export const widgetStyles = `
  /* ===== the widget next to the title (widgets.js): the same block for all of them, like the weather (.wx) ===== */
  .wdg{position:relative;width:372px;max-width:100%;justify-self:end;text-align:right}
  .wdg .wx,.wdg .wdw{animation:none}
  .wdg:not(.many){width:max-content;max-width:372px}
  .wdg:not(.many) .wdw{width:360px;max-width:100%}
  .wdg .wdv{overflow:hidden;margin-right:-12px;padding-right:12px;touch-action:pan-y;cursor:grab;user-select:none;-webkit-user-select:none}
  .wdg .wdv.drag{cursor:grabbing}
  .wdg .wdt{display:flex;align-items:flex-end;gap:40px;transform:translateX(calc(var(--i) * (-100% - 40px) + var(--dx,0px)));transition:transform .45s var(--ease)}
  .wdg .wdv.drag .wdt{transition:none}
  :host(.still) .wdg .wdt{transition:none}
  .wdg .wds{flex:0 0 100%;min-width:0;display:flex;justify-content:flex-end}
  .wdw{box-sizing:border-box;width:360px;max-width:100%;padding-bottom:6px;display:flex;flex-direction:column;align-items:flex-end;cursor:pointer;color:var(--hc-ink);-webkit-tap-highlight-color:transparent}
  .wdw[role=group]{cursor:inherit}
  .wdw:focus-visible{outline:2px solid currentColor;outline-offset:6px;border-radius:var(--r)}
  .wdf{display:flex;align-items:center;justify-content:flex-end;gap:12px;min-height:72px;max-width:100%}
  .wdf>ha-icon{--mdc-icon-size:44px;flex:none;opacity:.9}
  .wdf>b{font-size:72px;font-weight:500;letter-spacing:-3px;line-height:1;white-space:nowrap}
  .wdf>b.txt{font-size:40px;font-weight:600;letter-spacing:-1.2px;line-height:1.1;white-space:normal;text-wrap:balance}
  .wdf>b small{font-size:28px;font-weight:600;letter-spacing:-.5px;line-height:0;margin-left:8px}
  .wdf>b small.dim{color:var(--hc-ink-3)}
  .wdf>b sup{font-size:28px;font-weight:600;vertical-align:top;margin-left:2px;line-height:1.6;letter-spacing:0}
  .wdw.hot .wdf>b{color:color-mix(in srgb,var(--hc-alert) 55%,var(--hc-ink))}
  .wdl{font-size:15px;font-weight:600;line-height:20px;color:var(--hc-ink-2);margin-top:2px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdc{font-size:13px;font-weight:600;letter-spacing:1.4px;line-height:18px;text-transform:uppercase;color:var(--hc-ink-3);margin-top:4px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdb{box-sizing:border-box;width:100%;height:90px;margin-top:16px;padding:10px 8px;border-radius:var(--r);background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));border:1px solid var(--hc-line);display:flex;align-items:center;text-align:center;font-size:12px;font-weight:600;color:var(--hc-ink-2)}
  /* cells: a name, an icon, a value */
  .wdx{flex:1 1 0;min-width:0;padding:0 4px;display:flex;flex-direction:column;align-items:center;gap:5px;line-height:16px}
  .wdx>span,.wdx>b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdx ha-icon{--mdc-icon-size:24px;flex:none;display:block}
  .wdx b{font-size:14px;font-weight:700;line-height:18px;color:var(--hc-ink)}
  .wdx .dt{margin:0 5px}
  .wdx .hot{color:color-mix(in srgb,var(--hc-heat) 70%,var(--hc-ink))}
  .wdx+.wdx.sep{border-left:1px solid var(--hc-line)}
  .wdx.end{flex:0 0 74px}
  .wdx.run>span{display:flex;align-items:center;gap:7px}
  .wdx.run>span ha-icon{--mdc-icon-size:20px}
  .wdx.run em{font-style:normal;overflow:hidden;text-overflow:ellipsis}
  .wdb .trk{display:block;width:78px;max-width:100%;height:4px;border-radius:4px;background:var(--hc-track);overflow:hidden}
  .wdb .trk u{display:block;height:100%;border-radius:4px;background:var(--hc-accent);text-decoration:none}
  /* who is home */
  .wdx .av{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-size:14px;font-weight:700;background:var(--hc-accent);color:var(--hc-on-accent);overflow:hidden}
  .wdx .av.away{background:var(--hc-fill-6);color:var(--hc-ink)}
  .wdx .av img{width:100%;height:100%;object-fit:cover;filter:none}
  .wdx .av.away img{filter:grayscale(1);opacity:.6}
  .wdx.face{gap:7px}
  /* today: the day as a line */
  .wdday{position:relative;width:100%;height:64px;margin:0 9px}
  .wdday>*{position:absolute}
  .wdday .nm{top:0;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdday .nm.nx{color:var(--hc-ink)}
  .wdday i{top:23px;height:12px;border-radius:4px;background:var(--hc-fill-8)}
  .wdday i.past{opacity:.6}
  .wdday i.nx{background:var(--hc-accent)}
  .wdday s{left:0;right:0;top:39px;height:1px;background:var(--hc-track)}
  .wdday u{top:19px;width:2px;height:24px;margin-left:-1px;border-radius:2px;background:var(--hc-warn)}
  .wdday small{bottom:0;font-size:12px;font-weight:500;line-height:16px;color:var(--hc-ink-3);transform:translateX(-50%);white-space:nowrap}
  .wdday small:first-of-type{transform:none}
  .wdday small:last-of-type{transform:translateX(-100%)}
  /* energy per hour */
  .wdh24{width:100%;margin:0 9px}
  .wdh24 .hrs{height:46px;display:flex;align-items:flex-end;gap:4px}
  .wdh24 .hrs i{flex:1 1 0;min-width:0;border-radius:2px;background:var(--hc-fill-8);display:flex;flex-direction:column;justify-content:flex-end;overflow:hidden}
  .wdh24 .hrs i.ahead{background:var(--hc-fill-6)}
  .wdh24 .hrs u{display:block;background:var(--hc-warn)}
  .wdh24 .ax{display:flex;justify-content:space-between;margin-top:4px;line-height:16px;font-weight:500;color:var(--hc-ink-3)}
  /* a line over the last hours */
  .wdln{position:relative;width:100%;height:64px;margin:0 8px}
  .wdln svg{display:block;width:100%;height:100%;overflow:visible}
  .wdln path{fill:none;stroke:var(--hc-ink);stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .wdln path.lim{stroke:var(--hc-warn);stroke-width:1.5;stroke-dasharray:3 5}
  .wdln small{position:absolute;font-size:12px;font-weight:500;line-height:16px;color:var(--hc-ink-3)}
  .wdln .a{left:0;bottom:-3px;color:var(--hc-ink-2)}
  .wdln .b{right:0;bottom:-3px}
  /* still on or open */
  .wdrows{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px;padding-left:8px;text-align:left;font-size:14px;line-height:20px}
  .wdrows span{display:flex;align-items:center;gap:9px;min-width:0}
  .wdrows ha-icon{--mdc-icon-size:20px;flex:none;color:var(--hc-ink)}
  .wdrows b{font-weight:600;color:var(--hc-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdrows small{flex:none;font-size:12px}
  .wdrows small.warn{color:color-mix(in srgb,var(--hc-alert) 70%,var(--hc-ink))}
  .wdrows .more{font-size:13px}
  .wdbtn{flex:none;height:44px;margin:0 6px 0 10px;padding:0 18px;border:0;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font:inherit;font-size:13px;font-weight:700;cursor:pointer}
  /* a list to tick off */
  .wdchk{width:100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px}
  .wdchk button{display:flex;align-items:center;gap:10px;height:34px;padding:0 6px;border:0;background:none;font:inherit;font-size:14px;font-weight:600;color:var(--hc-ink);text-align:left;cursor:pointer}
  .wdchk i{flex:none;width:16px;height:16px;border-radius:50%;border:1.5px solid var(--hc-ink-2)}
  .wdchk span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wdchk .done i{background:var(--hc-accent);border-color:transparent}
  .wdchk .done span{opacity:.6;text-decoration:line-through}
  /* what plays */
  .wdm{display:flex;align-items:center;justify-content:flex-end;gap:16px;max-width:100%;min-height:84px;margin-bottom:6px}
  .wdm>div{min-width:0}
  .wdm b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:30px;font-weight:600;letter-spacing:-.8px;line-height:34px;overflow-wrap:anywhere}
  .wdm img,.wdm .noart{flex:none;width:84px;height:84px;border-radius:var(--r);object-fit:cover}
  .noart{display:grid;place-items:center;background:var(--hc-fill-4)}
  .wdplay{width:100%;padding:0 6px;display:flex;flex-direction:column;gap:4px}
  .wdplay>div{display:flex;align-items:center;justify-content:center;gap:14px}
  .wdplay button{width:44px;height:44px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:none;color:var(--hc-ink);cursor:pointer}
  .wdplay button ha-icon{--mdc-icon-size:26px}
  .wdplay button.main{background:var(--hc-accent);color:var(--hc-on-accent)}
  .wdplay .pos{gap:8px;line-height:14px}
  .wdplay .pos .trk{flex:1;width:auto}
  /* a camera: the picture takes the place of the figure and the bar */
  .wdcam{position:relative;width:100%;height:197px;margin-top:10px;border-radius:var(--r);overflow:hidden;border:1px solid var(--hc-line)}
  .wdcam .noart{width:100%;height:100%}
  .wdcam .noart ha-icon{--mdc-icon-size:44px;opacity:.6}
  .wdcam em{position:absolute;left:12px;bottom:12px;padding:5px 10px;border-radius:999px;background:rgba(0,0,0,.6);color:white;font-style:normal;font-size:12px;font-weight:700;line-height:16px}   /* literal: a label on a picture */
  /* below the block: why it came forward, and the dots */
  .wdn{position:absolute;top:100%;left:12px;right:0;height:36px;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px;font-weight:600;color:var(--hc-ink-2)}
  .wdn .why{min-width:0}
  .wdn .why>*{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;overflow:hidden;white-space:nowrap}
  .wdn .why button{height:36px;padding:0;border:0;background:none;font:inherit;color:var(--hc-ink);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
  .wdn ha-icon{--mdc-icon-size:16px;flex:none}
  .wdn .dots{flex:none;display:flex;margin-right:-5px}
  .wdn .dots button{height:36px;min-width:24px;padding:0 4px;border:0;background:none;display:grid;place-items:center;cursor:pointer}
  .wdn .dots i{display:block;width:6px;height:6px;border-radius:999px;background:var(--hc-ink);opacity:.45;transition:width .3s var(--ease),opacity .3s}
  .wdn .dots .on i{width:20px;opacity:.95}
  .wdg :is(.wdn,.wdchk,.wdplay,.wdbtn) button:focus-visible,.wdbtn:focus-visible{outline:2px solid currentColor;outline-offset:-2px}
  /* while editing: an empty spot, or a widget that still needs something */
  .wdadd{display:inline-flex;align-items:center;justify-content:center;gap:8px;width:300px;max-width:100%;height:110px;border:1px dashed var(--hc-line-on);border-radius:var(--r);background:var(--hc-fill-1);color:var(--hc-ink-2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .wdadd ha-icon{--mdc-icon-size:18px}
  .wdw.todo{padding:20px;border:1px dashed var(--hc-line-on);border-radius:var(--r)}
  .wdw.todo .wdc{white-space:normal;text-transform:none;letter-spacing:0}
  :host(.night) .wdg{opacity:.7;transition:opacity 1.5s ease}
  :host(.night) .wdg .wx{opacity:1}
  @media (max-width:1100px){ .wdg,.wdg:not(.many) .wdw{width:300px} .wdb{display:none} .wdcam{height:164px} .wdm b{font-size:24px;line-height:28px} }
  /* a phone: one compact row under the pills, the figure left and two lines next to it */
  @media (max-width:900px){
    .wdg,.wdg:not(.many){width:100%;max-width:none;margin-top:16px;text-align:left}
    .wdg .wx{width:100%;margin-top:0}
    .wdg .wds{align-items:center;justify-content:flex-start}
    .wdg .wdt{align-items:center}
    .wdg .wdw,.wdg:not(.many) .wdw{width:100%;min-height:44px;padding:0;display:grid;grid-template-columns:max-content minmax(0,1fr);align-items:center;column-gap:14px}
    .wdf{grid-row:1 / span 2;justify-content:flex-start;gap:8px;min-height:40px}
    .wdf>ha-icon{--mdc-icon-size:32px}
    .wdf>b{font-size:40px;letter-spacing:-2px}
    .wdf>b.txt{font-size:20px;letter-spacing:-.4px;max-width:40vw}
    .wdf>b small{font-size:16px;margin-left:5px}
    .wdf>b sup{font-size:16px;line-height:1.4}
    .wdl{margin:0}
    .wdf+.wdl:last-child{grid-row:1 / span 2}
    .wdc{margin-top:2px;font-size:11px;line-height:16px}
    .wdg .wdw.cam{display:block}
    .wdg .wdw.med{grid-template-columns:minmax(0,1fr)}
    .wdm{justify-content:flex-start;flex-direction:row-reverse;min-height:48px;margin:0;gap:12px}
    .wdm>div{flex:1}
    .wdm b{font-size:17px;letter-spacing:-.3px;line-height:22px;-webkit-line-clamp:1}
    .wdm img,.wdm .noart{width:48px;height:48px}
    .wdw.med .wdc{display:none}
    .wd-shut .wdf .dim{display:none}
    .wdcam{height:auto;aspect-ratio:16/9}
    .wdn{position:static;height:28px}
    .wdn .dots button{height:28px}
    .wdn .why button{height:28px}
    .wdadd{width:100%;height:56px}
  }
`;
