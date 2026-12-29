import { t } from "./i18n.js";
import { isAdmin, profilesOn } from "./profiles.js";
import { USER_DATA_KEY } from "./settings.js";
import { daysUntil } from "./util.js";

export const WASTE_EVENING = 16;
export const pickupNear = w => !!w?.date && (w.days === 0 || w.days === 1);
const key = () => USER_DATA_KEY + "_waste";
const streamKey = w => key() + "_" + encodeURIComponent(w.stream);
const statuses = ["pending", "out", "in"];
const panels = new WeakMap();
const statusOf = entry => Array.isArray(entry) ? entry[0] : entry;

function cache(p) {
  if (!panels.has(p)) panels.set(p, { notes: new Map(), writes: new Map(), helpers: new Map() });
  return panels.get(p);
}

function storeEntry(p, id) {
  const { notes } = cache(p);
  if (!notes.has(id)) notes.set(id, { readAt: 0 });
  return notes.get(id);
}

function readStore(p, id) {
  const entry = storeEntry(p, id);
  if (Date.now() - entry.readAt < 55e3 || !p.hass.callWS) return;
  entry.readAt = Date.now();
  const version = entry.version;
  const get = scope => p.hass.callWS({ type: "frontend/get_" + scope + "_data", key: id })
    .then(r => r?.value ?? null, () => undefined);
  Promise.all([get("user"), profilesOn() ? get("system") : null]).then(([user, system]) => {
    if (entry.version !== version) return;
    if (user !== undefined) entry.user = user;
    if (system !== undefined) entry.system = system;
    p.requestUpdate();
  });
}

function helperValues(p, id) {
  const state = p.hass.states[id]?.state;
  const saved = cache(p).helpers.get(id);
  if (saved && state === saved.previous && Date.now() < saved.until) return saved.values;
  cache(p).helpers.delete(id);
  if (state == null || state === "unavailable") return null;
  if (state === "" || state === "unknown") return {};
  try {
    const values = JSON.parse(state);
    return values && !Array.isArray(values) && typeof values === "object"
      && Object.entries(values).every(([date, status]) => /^\d{4}-\d{2}-\d{2}$/.test(date) && statuses.includes(statusOf(status)))
      ? values : null;
  } catch {
    return null;
  }
}

function streamNotes(p, w) {
  const entry = storeEntry(p, streamKey(w));
  const result = { ...entry.system };
  for (const [date, note] of Object.entries(entry.user || {})) {
    if (!result[date] || note.at > result[date].at) result[date] = note;
  }
  return result;
}

export function wasteStatus(p, w) {
  if (!w?.date) return "pending";
  if (w.statusHelper) return statusOf(helperValues(p, w.statusHelper)?.[w.date]) || "pending";
  const note = streamNotes(p, w)[w.date];
  if (statuses.includes(note?.status)) return note.status;
  const { user, system } = storeEntry(p, key());
  const legacy = [system, user].filter(x => x?.date === w.date).sort((a, b) => b.at - a.at)[0];
  return legacy?.out ? "out" : "pending";
}

export const wasteBusy = (p, w) => cache(p).writes.has(w.statusHelper || streamKey(w));

/** Keep an already marked pickup visible even if its sensor rolls over before the bin comes back in. */
export function wasteEntries(p, list = []) {
  const entries = list.filter(w => w.days == null || w.days >= 0);
  const streams = new Map(list.map(w => [w.stream, w]));
  for (const w of streams.values()) {
    if (!w.statusHelper) readStore(p, streamKey(w));
    const notes = w.statusHelper ? helperValues(p, w.statusHelper) || {} : streamNotes(p, w);
    for (const date of Object.keys(notes)) {
      const days = daysUntil(date);
      if ((days === 0 || days === 1) && !entries.some(x => x.stream === w.stream && x.date === date)) {
        entries.push({ ...w, date, days });
      }
    }
  }
  if (list.some(pickupNear)) readStore(p, key());
  return entries.sort((a, b) => (a.days ?? 99) - (b.days ?? 99));
}

function currentDates(values) {
  return Object.fromEntries(Object.entries(values || {}).filter(([date]) => {
    const days = daysUntil(date);
    return days === 0 || days === 1;
  }));
}

export async function setWasteStatus(p, w, status) {
  if (!pickupNear(w) || !statuses.includes(status) || (status === "in" && w.days !== 0) || wasteBusy(p, w)) return;
  const id = w.statusHelper || streamKey(w), { writes, helpers } = cache(p);
  writes.set(id, true);
  p.requestUpdate();
  try {
    if (w.statusHelper) {
      const previous = p.hass.states[id]?.state;
      const dates = helperValues(p, id);
      if (dates === null) throw new Error("Waste status helper is unavailable or has an invalid value");
      const values = { ...currentDates(dates), [w.date]: [status, Math.floor(Date.now() / 1000), p.hass.user?.id || null, "user"] };
      const max = Number(p.hass.states[id]?.attributes?.max || 255);
      // Older helpers can still be used. Keep the latest actor first when a legacy length limit is reached.
      if (JSON.stringify(values).length > max) for (const date of Object.keys(values)) {
        if (date !== w.date) values[date] = statusOf(values[date]);
      }
      if (JSON.stringify(values).length > max) values[w.date] = status;
      await p.hass.callService("input_text", "set_value", { entity_id: id, value: JSON.stringify(values) });
      helpers.set(id, { previous, values, until: Date.now() + 5000 });
    } else {
      const scope = isAdmin() && profilesOn() ? "system" : "user";
      const entry = storeEntry(p, id);
      const stored = await p.hass.callWS({ type: "frontend/get_" + scope + "_data", key: id });
      const value = { ...currentDates(stored?.value), [w.date]: { status, at: Date.now(), user: p.hass.user?.id || null } };
      await p.hass.callWS({ type: "frontend/set_" + scope + "_data", key: id, value });
      entry.version = (entry.version || 0) + 1;
      entry[scope] = value;
    }
  } catch (e) {
    console.warn("[hacasa-nova] waste: not saved", e);
    p.showToast?.(t("Opslaan mislukt"));
  } finally {
    writes.delete(id);
    p.requestUpdate();
  }
}
