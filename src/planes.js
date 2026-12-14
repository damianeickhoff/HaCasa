// The planes overhead, from the Flightradar24 integration (HACS: AlexandrErohin/home-assistant-flightradar24). Its sensor
// "Current in area" holds every flight in a circle around the home, renewed every 10 to 60 seconds. Here those become
// planes that keep flying between two updates (from their speed and heading), in kilometres east and north of home.
// The live landscape draws them (planes-draw.js), the card (planes-card.js) and the overview (planes-pop.js) list them.
//
// Settings: home.planes (the sensor; empty: found by itself), planes { sky, saver, pages: false = off, label: number |
// plane (default: number and route), range: km (default 60) } and cards.planes.show: "list" (default: the route).
import { t, locale } from "./i18n.js";
import { unavailable } from "./util.js";
import { homeAt } from "./astro.js";
import { motionOn } from "./motion.js";
import { isMil, milKind } from "./planes-mil.js";

const RAD = Math.PI / 180, KM = 111.2, LINGER = 45e3, STALE = 18e4;   // km in a degree; ms a plane flies on when an update leaves it out, and when its position stays the same
export const RANGES = [20, 40, 60], LABELS = ["route", "number", "plane"];
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), fin = v => { const n = v == null || v === "" ? NaN : +v; return Number.isFinite(n) ? n : null; };
const txt = v => { const s = v == null ? "" : String(v).trim(); return /^(n\/a|none|null)$/i.test(s) ? "" : s; };

export function planesCfg(p) {
  const c = p.config?.planes || {};
  return { saver: c.saver !== false, pages: c.pages !== false, label: LABELS.includes(c.label) ? c.label : "route", range: RANGES.includes(+c.range) ? +c.range : 60 };
}

/* ---------- the sensor ---------- */
const isFlights = s => Array.isArray(s?.attributes?.flights);
const FOUND = new WeakMap();
/** the sensors this can use: "in area" of every place set up in the integration (its entity id follows Home Assistant's language) */
export const planesSensors = hass => {
  const reg = hass.entities || {}; let ids = FOUND.get(reg);
  if (!ids) { ids = Object.keys(reg).filter(id => id.startsWith("sensor.") && reg[id].platform === "flightradar24" && reg[id].translation_key === "in_area"); FOUND.set(reg, ids); }
  return ids.map(id => hass.states[id]).filter(Boolean);
};
/** the sensor in use, undefined without one */
export function planesSensor(p) { const own = p.config?.home?.planes, s = own && p.hass.states[own]; return s || planesSensors(p.hass)[0] || (p.hass.states["sensor.flightradar24_current_in_area"] ?? undefined); }
export const planesReady = p => !!planesSensor(p);
/** are they drawn in this landscape? where: "saver" or "page". Not in one that stands still: they would hang there */
export const planesIn = (p, where) => planesReady(p) && motionOn() && !p.config?.perfMode && planesCfg(p)[where === "saver" ? "saver" : "pages"];

/** the circle the integration watches: its middle and how far it reaches in km; null when it doesn't say */
function area(s) {
  const b = String(s?.attributes?.bounds || "").split(",").map(Number); if (b.length !== 4 || b.some(v => !Number.isFinite(v))) return null;
  const [n, so, w, e] = b; return n === so ? null : { at: [(n + so) / 2, (w + e) / 2], km: Math.abs(n - so) / 2 * KM };
}
/** how far the integration looks, in whole km; null when it doesn't say */
export const planesReach = p => { const a = area(planesSensor(p)); return a ? Math.max(1, Math.round(a.km)) : null; };

/* ---------- the flights ---------- */
const port = (f, k) => { const code = txt(f[`airport_${k}_code_iata`]) || txt(f[`airport_${k}_code_icao`]), city = txt(f[`airport_${k}_city`]) || txt(f[`airport_${k}_name`]), lat = fin(f[`airport_${k}_latitude`]), lng = fin(f[`airport_${k}_longitude`]); return code || city ? { code: code || city.slice(0, 3).toUpperCase(), city: city || code, at: lat != null && lng != null ? [lat, lng] : null } : null; };
function read(f, home, now) {
  const lat = fin(f.latitude), lng = fin(f.longitude); if (lat == null || lng == null || +f.on_ground === 1 || f.on_ground === true) return null;
  const reg = txt(f.aircraft_registration), call = txt(f.callsign), no = txt(f.flight_number) || (reg && call === reg.replace(/-/g, "") ? reg : call) || reg, east = (((lng - home[1]) + 540) % 360) - 180;
  const code = txt(f.aircraft_code).toUpperCase(), mil = isMil(txt(f.aircraft_icao_24bit), call, code);
  return {
    id: txt(f.id) || no || `${lat},${lng}`, no: no || t("Onbekend"), lat, lng, e0: east * KM * Math.cos(home[0] * RAD), n0: (lat - home[0]) * KM, at: now, r: null, gone: 0,
    alt: Math.max(0, (fin(f.altitude) || 0) * .3048 / 1000), kmh: Math.max(0, (fin(f.ground_speed) || 0) * 1.852), climb: clamp((fin(f.vertical_speed) || 0) * .3048 / 6e4, -.03, .03), trk: fin(f.heading) || 0,
    airline: txt(f.airline_short) || txt(f.airline) || (mil ? t("Militair") : ""), mil, icao: txt(f.airline_icao), type: txt(f.aircraft_model) || txt(f.aircraft_code), code, reg,
    kind: milKind(code) || (/helicopter/i.test(f.aircraft_category || "") ? "heli" : /^(AT[4-7]|DH8|C1[578]\d|C20\d|C21\d|P28|PA|SR2|DA4|DA2|DR4|PC21|TEX2|TUCA)/.test(code) || (!txt(f.airline) && !mil && (fin(f.ground_speed) || 0) < 180) ? "prop" : "jet"), from: port(f, "origin"), to: port(f, "destination"), eta: fin(f.time_estimated_arrival) || fin(f.time_scheduled_arrival)
  };
}
/* ---------- how they move ----------
 * Positions come in every 10 to 60 seconds, some seconds old (each plane another few), and now and then a plane is missing
 * from one update. So between two updates it flies on from its last position, speed, heading and climb; what a new update
 * says otherwise is a difference (f.r) that dies out like a damped spring: where it is and how fast it goes never jump. */
const turn = d => ((d + 540) % 360) - 180;
/** where the last update says it is at a moment, in km and km/s */
function heard(f, T) {
  const s = clamp((T - f.at) / 1000, 0, 180), v = f.kmh / 3600, ve = Math.sin(f.trk * RAD) * v, vn = Math.cos(f.trk * RAD) * v;
  return { e: f.e0 + ve * s, n: f.n0 + vn * s, u: Math.max(0, f.alt + f.climb * Math.min(s, 60)), ve, vn, vu: s < 60 ? f.climb : 0 };
}
/** where it is drawn at a moment (ms): km east and north of home, u = height in km, trk = the way its nose points */
export function where(f, T = Date.now()) {
  const q = heard(f, T), r = f.r; q.trk = f.trk; if (!r) return q;
  const s = Math.max(0, (T - r.t) / 1000), k = Math.exp(-r.w * s);
  for (const x of ["e", "n", "u"]) { const c = r["v" + x] + r.w * r[x]; q[x] += (r[x] + c * s) * k; q["v" + x] += (r["v" + x] - r.w * c * s) * k; }
  q.u = Math.max(0, q.u); q.trk += r.trk * Math.exp(-s / 5); return q;
}
/** from where it is drawn now to what a new update says: gently enough that it never stops or flies backwards */
function steer(f, o, now) {
  const a = where(o, now), b = heard(f, now), d = Math.hypot(a.e - b.e, a.n - b.n); if (d > 25) return;   // far off (this screen slept): it starts anew there
  f.r = { t: now, w: clamp(.9 * Math.max(.05, f.kmh / 3600) / Math.max(d, .01), .07, .3), trk: turn(a.trk - f.trk) };
  for (const x of ["e", "n", "u", "ve", "vn", "vu"]) f.r[x] = a[x] - b[x];
}
/** how much of it there is to see, 0 to 1: it fades in, and out when nothing was heard of it for a while */
export const presence = (f, T = Date.now()) => Math.min(clamp((T - f.born) / 2500), f.gone ? clamp(1 - (T - f.gone - LINGER) / 6000) : 1, clamp((STALE - (T - f.at)) / 1e4));

const M = new Map();   // sensor -> { state, upd, home, list }
/** every plane in the air, as it was last heard of. Cheap to call for every frame: it only reads a state that is new */
export function flights(p) {
  const s = planesSensor(p); if (!s) return [];
  const was = M.get(s.entity_id); if (was?.state === s) return was.list;
  const now = Date.now(), ok = !unavailable(s) && isFlights(s), upd = s.last_updated, home = (ok && area(s)?.at) || was?.home || homeAt(p), old = new Map((was?.list || []).map(f => [f.id, f])), list = [], down = new Set();
  const at = was && was.upd !== upd ? now : clamp(Date.parse(upd) || now, now - 6e4, now);   // a new update came in just now; the first one is as old as it says (the clocks may differ)
  for (const raw of ok ? s.attributes.flights : []) {
    const f = read(raw || {}, home, at); if (!f) { if (raw?.id) down.add(String(raw.id)); continue; }
    const o = old.get(f.id); f.born = now; old.delete(f.id);
    if (o) { f.born = now - 2500 * presence(o, now); f.kind = o.kind; f.mil ||= o.mil; if (o.lat === f.lat && o.lng === f.lng && f.kmh > 20) for (const k of ["e0", "n0", "at", "alt", "kmh", "climb", "trk", "r"]) f[k] = o[k]; else steer(f, o, now); }   // the same position again: no news, it flew on since
    list.push(f);
  }
  for (const f of old.values()) if (!down.has(f.id) && presence(f, now) > 0) { f.gone ||= now; list.push(f); }   // left out of an update: it mostly comes back in the next one, so it flies on for a while
  M.set(s.entity_id, { state: s, upd, home, list }); return list;
}
const homeOf = p => M.get(planesSensor(p)?.entity_id)?.home || homeAt(p);

/* ---------- what the screens show ---------- */
const miles = p => p.hass.config?.unit_system?.length === "mi";
export const distText = (p, km) => miles(p) ? `${Math.max(1, Math.round(km * .621371))} mi` : `${Math.max(1, Math.round(km))} km`;
const altText = (p, km) => miles(p) ? `${(Math.round(km * 32.8084) * 100).toLocaleString(locale())} ft` : `${(Math.round(km * 20) * 50).toLocaleString(locale())} m`;
const speedText = (p, kmh) => miles(p) ? `${Math.round(kmh * .621371)} mph` : `${Math.round(kmh)} km/h`;
const SHORT = () => [t("N"), t("NO"), t("O"), t("ZO"), t("Z"), t("ZW"), t("W"), t("NW")];
const WORD = () => [t("noorden"), t("noordoosten"), t("oosten"), t("zuidoosten"), t("zuiden"), t("zuidwesten"), t("westen"), t("noordwesten")];
const high = a => a > 55 ? t("bijna recht omhoog") : a > 32 ? t("halverwege de hemel") : a > 15 ? t("ruim boven de horizon") : t("laag boven de horizon");
const durText = min => { const m = Math.max(1, Math.round(min)); return m < 60 ? t("{m} min", { m }) : t("{h} u {m} min", { h: Math.floor(m / 60), m: m % 60 }); };
/** km between two places, along the earth */
function apart(a, b) { const x = Math.sin((b[0] - a[0]) * RAD / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); }

function shown(p, f, T, home) {
  const q = where(f, T), km = Math.hypot(q.e, q.n), az = (Math.atan2(q.e, q.n) / RAD + 360) % 360, w = Math.round(az / 45) % 8, up = Math.atan2(q.u, km) / RAD;
  const here = [home[0] + q.n / KM, home[1] + q.e / (KM * Math.cos(home[0] * RAD))], left = f.to?.at ? apart(here, f.to.at) : null, done = f.from?.at ? apart(f.from.at, here) : null;
  const min = f.eta && f.eta * 1000 > T ? (f.eta * 1000 - T) / 6e4 : left != null && f.kmh > 50 ? left / f.kmh * 60 + 7 : null, dir = WORD()[w];
  return { f, id: f.id, no: f.no, airline: f.airline, type: f.type, reg: f.reg, from: f.from, to: f.to, e: q.e, n: q.n, trk: q.trk, km,
    route: f.from && f.to ? `${f.from.city} → ${f.to.city}` : f.to ? t("Naar {city}", { city: f.to.city }) : f.from ? t("Uit {city}", { city: f.from.city }) : f.type || t("Route onbekend"),
    codes: f.from && f.to ? `${f.from.code} → ${f.to.code}` : f.to ? `→ ${f.to.code}` : f.from ? `${f.from.code} →` : f.code || f.type,
    dist: distText(p, km), dir, short: SHORT()[w], alt: altText(p, f.alt), speed: speedText(p, f.kmh),
    look: t("Kijk naar het {dir}, {high}", { dir, high: high(up) }),
    pct: done != null && left != null && done + left > 0 ? clamp(done / (done + left)) : null, lands: f.to && min != null && min < 1500 ? durText(min) : "" };
}
/** the planes within range, the nearest first */
export function planesList(p, range = planesCfg(p).range, T = Date.now()) {
  const all = flights(p), home = homeOf(p), l = all.filter(f => T - f.at < STALE && (!f.gone || T - f.gone < LINGER)).map(f => shown(p, f, T, home)).filter(x => x.km <= range).sort((a, b) => a.km - b.km);
  if (l[0] && range >= planesCfg(p).range && l[0].km <= planesCfg(p).range) remember(l[0]);
  return l;
}

/* ---------- the last one, for when there is nothing overhead ---------- */
const KEY = "hacasa-plane-last"; let last;
function remember(x) {
  const was = last, now = Date.now(); last = { no: x.no, to: x.to?.city || "", at: now };
  if (was?.no !== x.no || now - (remember.saved || 0) > 6e4) { remember.saved = now; try { localStorage.setItem(KEY, JSON.stringify(last)); } catch { /* private mode: only while this page is open */ } }
}
/** { no, to, at } of the last plane that was near, null without one today */
export function lastPlane() {
  if (last === undefined) { try { last = JSON.parse(localStorage.getItem(KEY) || "null"); } catch { last = null; } }
  return last?.no && Date.now() - last.at < 864e5 ? last : null;
}
/* Not seen by this screen (it just started, or the planes are new here): then at least when there was one, from the recorder.
 * Only the number of planes is stored there, not which ones. */
const PAST = new Map();
/** ms when there was last a plane, 0 = none in the last 24 hours, null = not known (yet) */
export function lastSeen(p) {
  const id = planesSensor(p)?.entity_id, now = Date.now(); if (!id) return null;
  const c = PAST.get(id); if (c && now - c.t < 6e5) return c.at;
  const n = { t: now, at: c?.at ?? null }; PAST.set(id, n);
  (async () => {
    try {
      const r = (await p.hass.callWS({ type: "history/history_during_period", start_time: new Date(now - 864e5).toISOString(), entity_ids: [id], minimal_response: true, no_attributes: true }))?.[id];
      if (!r?.length) return; const i = r.findLastIndex(x => +x.s > 0); n.at = i < 0 ? 0 : i === r.length - 1 ? now : Math.round((r[i + 1].lu ?? r[i + 1].lc) * 1000); p.requestUpdate();
    } catch { /* no recorder: not known */ }
  })();
  return n.at;
}
