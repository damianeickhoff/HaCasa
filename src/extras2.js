// Agenda, appliances, history timeline and weather animation.
import { noteError } from "./errlog.js";
import { t, locale, timeOpts } from "./i18n.js";
import { html, nothing } from "lit";
import { num, relTime, isOn, unavailable } from "./util.js";
import { washDataState } from "./integrations/washdata.js";

/* ---------- agenda (calendar.get_events with response) ---------- */
/** the events of these calendars. One call for all of them; Home Assistant answers with nothing when a single one fails (a
 *  calendar that is still syncing after a restart), so then each is asked by itself. The ones that didn't answer are in .failed,
 *  also an unavailable one: Home Assistant leaves that out of the answer without an error */
export async function fetchEvents(hass, calendars, days = 2, from = null) {
  if (!calendars?.length) return [];
  const start = from || new Date(); if (!from) start.setHours(0, 0, 0, 0);
  const end = new Date(start); end.setDate(end.getDate() + days);
  const ask = ids => hass.callWS({ type: "call_service", domain: "calendar", service: "get_events", service_data: { start_date_time: start.toISOString(), end_date_time: end.toISOString() }, target: { entity_id: ids }, return_response: true });
  const failed = [], fail = (id, e) => { failed.push(id); console.warn(`[hacasa-nova] calendar.get_events failed for ${id}`, e); noteError("reading calendars", e); };
  try {
    const r = await ask(calendars).catch(async e => {
      if (calendars.length < 2) { fail(calendars[0], e); return null; }
      const all = await Promise.all(calendars.map(id => ask([id]).catch(err => { fail(id, err); return null; })));
      return { response: Object.assign({}, ...all.map(x => x?.response)) };
    });
    for (const id of calendars) if (!r?.response?.[id] && !failed.includes(id)) failed.push(id);
    const out = [];
    // an all-day event comes as a date (no time); its end is the day after, which in local time means midnight
    const parse = v => v.includes("T") ? new Date(v) : new Date(+v.slice(0, 4), +v.slice(5, 7) - 1, +v.slice(8, 10));
    for (const [cal, v] of Object.entries(r?.response || {})) for (const ev of v.events || []) out.push({ ...ev, cal, start: parse(ev.start), end: parse(ev.end), allDay: !ev.start.includes("T") });
    return Object.assign(out.sort((a, b) => a.start - b.start), { failed });
  } catch (e) { console.warn("[hacasa-nova] calendar.get_events failed", e); noteError("reading calendars", e); return Object.assign([], { failed: [...calendars] }); }
}
export const birthdayDays = value => value == null ? 30 : Math.max(0, Math.min(365, Math.trunc(Number(value)) || 0));

/** calendar days from today to the event: 0 today, 1 tomorrow. An event that started earlier and is still running counts as today.
    Counted in calendar days (not 24 h steps), so a DST change doesn't shift it. */
export const eventDay = ev => {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (ev.start < today && ev.end > today) return 0;
  const d = new Date(ev.start.getFullYear(), ev.start.getMonth(), ev.start.getDate());
  return Math.round((d - today) / 86400000);
};
/** the time to show next to the day: the start, or "until …" for an event that began before today */
export const eventTime = ev => {
  const now = new Date(), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (ev.allDay) return t("hele dag");
  if (ev.start >= today) return ev.start.toLocaleTimeString(locale(), timeOpts());
  const endsToday = ev.end < new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  return t("tot {t}", { t: endsToday ? ev.end.toLocaleTimeString(locale(), timeOpts()) : ev.end.toLocaleDateString(locale(), { weekday: "short" }).replace(".", "") });
};
export const eventWhen = (ev, compact = false) => {
  const days = eventDay(ev);
  const time = eventTime(ev);
  if (compact && days <= 0) return time;
  const day = days === 0 ? t("Vandaag") : days === 1 ? t("Morgen")
    : days < 7 ? ev.start.toLocaleDateString(locale(), { weekday: compact ? "short" : "long" })
    : ev.start.toLocaleDateString(locale(), { day: "numeric", month: "short" });
  return compact ? `${day.replace(/\.$/, "")} ${time}` : `${day} · ${time}`;
};
export const eventDate = (ev, compact = false) => {
  const days = eventDay(ev);
  if (days === 0) return t("Vandaag");
  if (days === 1) return t("Morgen");
  return ev.start.toLocaleDateString(locale(), days < 7
    ? { weekday: compact ? "short" : "long" }
    : { day: "numeric", month: "short" }).replace(/\.$/, "");
};
/** a waste pickup calendar (Waste Collection Schedule, Afvalwijzer …, or named like one): its pickups have their own line
    in the notifications ("Afval"), so the agenda line leaves them out unless chosen */
export const WASTE_PLATFORMS = new Set(["waste_collection_schedule", "garbage_collection", "twentemilieu", "recollect_waste", "ridwell", "omrin", "afvalinfo", "afvalwijzer", "afvalbeheer", "mijnafvalwijzer", "abfallplus", "abfall_io", "rova", "recycleapp"]);
export const isWasteCalendar = (hass, id) => WASTE_PLATFORMS.has(hass.entities?.[id]?.platform)
  || /abfall|afval|waste|m(ü|ue)ll|garbage|recycl|refuse|poubelle|odpady|bin ?(collection|day)/i.test(`${id} ${hass.states[id]?.attributes?.friendly_name || ""}`);
/** the calendars whose events may show in the notification line: the chosen ones (home.tickerCalendars), else every
    agenda calendar but the waste ones */
export const tickerCalendars = (hass, home, cals) => home?.tickerCalendars ? cals.filter(c => home.tickerCalendars.includes(c)) : cals.filter(c => !isWasteCalendar(hass, c));
export const nextEvent = events => events.find(ev => ev.end > new Date()) || null;

/* ---------- appliances ----------
   a plug with a power sensor: "running" while power > threshold; "done" after a run until the plug is used again or `doneMinutes` pass.
   a device with an operation-state sensor (Home Connect …): the state comes straight from the appliance. */
const memo = new Map(); // power sensor id -> { running: bool, doneAt: Date|null }
const hm = d => d.toLocaleTimeString(locale(), timeOpts());
/** `a` is a model appliance ({ power, switch, op, progress, finish }); `thr` the power threshold in W */
export function applianceState(hass, a, thr = 5) {
  return a.op ? opState(hass, a) : powerState(hass, { power: a.power.id, entity: a.switch?.id, threshold: thr });
}
function powerState(hass, a) {
  const pw = num(hass.states[a.power]?.state), thr = a.threshold ?? 5, sw = a.entity ? hass.states[a.entity] : null;
  if (pw == null) return { st: "unknown", label: t("Geen meting"), power: null };
  const m = memo.get(a.power) || { running: false, doneAt: null };
  const on = pw > thr;
  if (on) { m.running = true; m.doneAt = null; }
  else if (m.running) { m.running = false; m.doneAt = new Date(); }
  memo.set(a.power, m);
  if (sw && sw.state === "off") return { st: "off", label: t("Uit"), power: pw };
  if (on) return { st: "running", label: t("Bezig · {w} W", { w: Math.round(pw) }), power: pw };
  if (m.doneAt && (Date.now() - m.doneAt) < (a.doneMinutes ?? 120) * 60000) return { st: "done", label: t("Klaar · {t}", { t: relTime(m.doneAt.toISOString()) }), power: pw, doneAt: m.doneAt };
  return { st: "idle", label: t("Standby"), power: pw };
}
/* Home Connect operation states: inactive, ready, delayedstart, run, pause, actionrequired, finished, error, aborting
   (older versions report "BSH.Common.EnumType.OperationState.Run") */
function opState(hass, a) {
  const os = hass.states[a.op.id], sw = a.switch ? hass.states[a.switch.id] : null, power = a.power ? num(hass.states[a.power.id]?.state) : null;
  const op = String(os?.state ?? "").split(".").pop().toLowerCase();
  const pct = a.progress ? num(hass.states[a.progress.id]?.state) : null;
  const fin = a.finish && !unavailable(hass.states[a.finish.id]) ? new Date(hass.states[a.finish.id].state) : null, end = fin && !isNaN(fin) && fin > Date.now() ? fin : null;
  const base = { power, progress: pct, end };
  if (a.wd) return washDataState(hass, a, os, op, base);
  if (sw?.state === "off" || op === "inactive" || op === "off") return { ...base, st: "off", label: t("Uit") };
  switch (op) {
    case "run": return { ...base, st: "running", label: pct != null ? t("Bezig · {n}%", { n: Math.round(pct) }) : t("Bezig…") };
    case "aborting": return { ...base, st: "running", label: t("Wordt gestopt…") };
    case "delayedstart": return { ...base, st: "waiting", label: t("Start uitgesteld") };
    case "pause": return { ...base, st: "waiting", label: t("Gepauzeerd") };
    case "actionrequired": return { ...base, st: "alert", label: t("Actie nodig") };
    case "error": return { ...base, st: "alert", label: t("Storing") };
    case "finished": return { ...base, st: "done", label: t("Klaar · {t}", { t: relTime(os.last_changed) }), doneAt: new Date(os.last_changed) };
    case "ready": return { ...base, st: "idle", label: t("Aan") };
  }
  return unavailable(os) ? { ...base, st: "unknown", label: t("Offline") } : { ...base, st: "idle", label: hass.formatEntityState?.(os) ?? os.state };
}
/** "klaar om 19:47" while a program runs, for the card's bottom line */
export const applianceEnd = st => st.end ? t("klaar om {t}", { t: hm(st.end) }) : "";

/* ---------- history timeline for a binary sensor ---------- */
export async function fetchHistory(hass, entityId, hours = 24) {
  const start = new Date(Date.now() - hours * 3600000);
  try {
    const r = await hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), entity_ids: [entityId], minimal_response: true, no_attributes: true });
    return (r?.[entityId] || []).map(x => ({ s: x.s, t: new Date((x.lu || x.lc) * 1000) })).reverse();
  } catch (e) { console.warn("[hacasa-nova] history failed", e); noteError("reading history", e); return null; }
}
export const timeline = (rows, kind) => {
  if (rows == null) return html`<div class="sub">${t("Geen geschiedenis beschikbaar")}</div>`;
  const ons = rows.filter(r => r.s === "on").slice(0, 20);
  if (!ons.length) return html`<div class="sub">${t("Niets gebeurd in de laatste 24 uur")}</div>`;
  const word = kind === "motion" ? t("Beweging") : t("Open");
  return html`<ul class="tl">${ons.map(r => html`<li><span>${r.t.toLocaleTimeString(locale(), timeOpts())}</span><b>${word}</b><small>${relTime(r.t.toISOString())}</small></li>`)}</ul>`;
};

export const extra2Styles = `
  ul.tl{list-style:none;margin-top:16px;display:flex;flex-direction:column;gap:3px;max-height:40vh;overflow:auto;scrollbar-width:none}
  ul.tl li{display:grid;grid-template-columns:52px 1fr max-content;gap:10px;align-items:center;padding:9px 12px;border-radius:var(--r-sm);background:var(--hc-fill-1);font-size:13px}
  ul.tl li span{font-weight:700}
  ul.tl li small{opacity:.6;font-size:11px}
`;
