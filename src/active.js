// What counts as "on" for the dynamic order: cards that are on move to the front of their page (config.activeFirst),
// rooms with the most things on move to the front of the navigation (config.activeRooms).
// Only things you switch on and forget count: lights, plugs, fans, playing media, a thermostat that is heating or cooling,
// a vacuum at work, a running appliance. Open shutters, doors and motion are left out: they are "on" most of the day.
import { domain, unavailable } from "./util.js";
import { applianceState } from "./extras2.js";

const HVAC = ["heating", "cooling", "drying"];
/** one entity state (or model entity) on, in the sense above */
export function stateActive(s) {
  if (!s || unavailable(s)) return false;
  switch (domain(s.entity_id)) {
    case "light": case "switch": case "input_boolean": case "fan": case "humidifier": return s.state === "on";
    case "media_player": return s.state === "playing";
    case "climate": return HVAC.includes(s.attributes?.hvac_action);
    case "vacuum": case "lawn_mower": return s.state === "cleaning" || s.state === "mowing";
    default: return false;
  }
}
const appOn = (hass, a) => { try { return applianceState(hass, a).st === "running"; } catch { return false; } };

/** how many things are on in a room (model room ents); a power strip counts per socket */
export function activeCount(hass, e) {
  const on = x => stateActive(x.state);
  return [e.lights, e.switches, e.fans, e.humidifiers, e.media, e.climate, e.vacuums].reduce((n, l) => n + l.filter(on).length, 0)
    + e.strips.reduce((n, st) => n + st.switches.filter(on).length, 0)
    + e.appliances.filter(a => appOn(hass, a)).length;
}

/** a page card ({ key }) on: an entity card, a power strip or appliance (device:<id>), or a group with a member on */
export function cardActive(p, key, room = null) {
  const hass = p.hass;
  if (key.startsWith("group:")) { const g = (p.config.groups || []).find(x => "group:" + x.id === key); return !!g?.members?.some(id => stateActive(hass.states[id])); }
  if (key.startsWith("device:")) {
    const rooms = room ? [room] : p.rooms || [];
    for (const r of rooms) {
      const st = r.ents.strips.find(x => x.id === key); if (st) return st.switches.some(s => stateActive(s.state));
      const a = r.ents.appliances.find(x => x.id === key || x.key === key); if (a) return appOn(hass, a);
    }
    return false;
  }
  return key.includes(".") ? stateActive(hass.states[key]) : false;
}

/** the cards that are on first, the rest after; each part keeps its own order */
export function activeFirst(p, list, room = null) {
  const on = new Set(list.filter(c => cardActive(p, c.key, room)).map(c => c.key));
  return [...list.filter(c => on.has(c.key)), ...list.filter(c => !on.has(c.key))];
}

/** rooms with the most things on first; the same number (also none) goes alphabetically */
export function sortRoomsActive(rooms, locale) {
  return [...rooms].sort((a, b) => (b.active || 0) - (a.active || 0) || a.name.localeCompare(b.name, locale));
}
