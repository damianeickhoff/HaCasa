// Plants. One card for every plant.* of the HACS "Plant" integration, the thirstiest first: its soil moisture as a dot
// on a scale with the ideal range. A tap on a plant opens its moisture, nutrients, light and temperature. The card
// warns about the soil, and takes turns in its corner with nutrients or temperature outside the ideal range. Light only when asked for:
// indoors it is below the ideal for most of the year, a warning that is always on says nothing.
import { html, nothing, svg } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { live } from "lit/directives/live.js";
import { t, locale, timeOpts } from "./i18n.js";
import { domain, num, unavailable } from "./util.js";
import { pressDir, uico, anyIco, cardCfg, infoCls, ovr } from "./cards.js";
import { loadGraph } from "./graph.js";

/* The entity ids follow the language Home Assistant had when the plant was made (_soil_moisture, _bodenfeuchtigkeit), so a
   reading is found by device class. The limits are number entities on the same device; some say "moisture threshold" there. */
const KINDS = ["moisture", "conductivity", "illuminance", "temperature", "dli"];
const SOIL_TEMP = /soil_temp|boden_?temp|bodemtemp/;   // also a temperature, but not the one the plant's limits are about

// the entities per device, kept until the registry changes: a home has thousands, the card draws on every state change
const BY_DEVICE = new WeakMap();
function deviceEntities(hass, dev) {
  let m = BY_DEVICE.get(hass.entities);
  if (!m) {
    BY_DEVICE.set(hass.entities, m = new Map());
    for (const [id, e] of Object.entries(hass.entities)) { const d = domain(id); if (e.device_id && (d === "sensor" || d === "number")) { if (!m.has(e.device_id)) m.set(e.device_id, []); m.get(e.device_id).push(id); } }
  }
  return m.get(dev) || [];
}

/** a plant with its readings: { id, name, pic, species, moisture, conductivity, illuminance, temperature, dli }, a reading being { id, v, unit, min, max, side } (side: -1 below the ideal range, 1 above, 0 in it) */
function readPlant(hass, s) {
  const out = { id: s.entity_id, name: s.attributes.friendly_name || s.entity_id, pic: s.attributes.entity_picture || null, species: s.attributes.species || "" };
  for (const k of KINDS) out[k] = { id: null, v: null, unit: "", min: null, max: null, side: 0 };
  for (const id of deviceEntities(hass, hass.entities[s.entity_id].device_id)) {
    const e = hass.states[id], k = String(e?.attributes.device_class || "").replace(/ threshold$/, "") || (/_dli$/.test(id) ? "dli" : "");
    if (!KINDS.includes(k) || SOIL_TEMP.test(id)) continue;
    // light per day: the running total says nothing before the evening, so it is yesterday's, as the integration itself judges it
    if (k === "dli" && domain(id) === "sensor") { if (/_dli$/.test(id)) Object.assign(out.dli, { id, v: num(e.attributes.last_period), unit: e.attributes.unit_of_measurement || "" }); else if (/_dli_24h$/.test(id)) out.dli.hist = id; continue; }
    if (domain(id) === "sensor") Object.assign(out[k], { id, v: unavailable(e) ? null : num(e.state), unit: e.attributes.unit_of_measurement || "" });
    else { const lim = id.match(/_(min|max)(_|$)/)?.[1]; if (lim) out[k][lim] = num(e.state); }
  }
  for (const k of KINDS) { const r = out[k]; if (r.v != null) r.side = r.min != null && r.v < r.min ? -1 : r.max != null && r.v > r.max ? 1 : 0; }
  return out;
}
/** how far the soil is above "too dry", on the plant's own scale: 0 at the minimum, 1 at the maximum */
const thirst = ({ moisture: m }) => m.v == null ? Infinity : (m.v - (m.min ?? 0)) / (((m.max ?? 100) - (m.min ?? 0)) || 1);

const isPlant = (hass, s) => domain(s.entity_id) === "plant" && !!hass.entities?.[s.entity_id]?.device_id && !hass.entities[s.entity_id].hidden;
export const plantsReady = p => Object.values(p.hass.states).some(s => isPlant(p.hass, s));
const allPlants = p => Object.values(p.hass.states).filter(s => isPlant(p.hass, s)).sort((a, b) => (a.attributes.friendly_name || "").localeCompare(b.attributes.friendly_name || "", locale()));

/* Every page has its own card with its own choice of plants: "plants" on the home view, "plants:<room id>" in a room. Without
   a choice (cards[key].plants) the home view shows every plant and a room the ones that stand in it. */
export const isPlantsKey = key => key === "plants" || String(key).startsWith("plants:");
export const plantsKey = room => room ? `plants:${room}` : "plants";
const autoPlants = (p, key) => { const room = key.slice(7), ar = id => { const e = p.hass.entities[id]; return e.area_id || p.hass.devices?.[e.device_id]?.area_id; };
  return allPlants(p).map(s => s.entity_id).filter(id => !room || ar(id) === room); };
const chosen = (p, key, cfg = cardCfg(p, key)) => cfg.plants || autoPlants(p, key);
/** the plants of a card, the thirstiest first; without a reading at the end */
export function plantList(p, key = "plants") {
  const ids = chosen(p, key), list = allPlants(p).filter(s => ids.includes(s.entity_id)).map(s => readPlant(p.hass, s));
  return list.sort((a, b) => { const x = thirst(a), y = thirst(b); return x === y ? a.name.localeCompare(b.name, locale()) : x - y; });
}

const fmt = (r, d = 0) => r.v == null ? t("Offline") : `${r.v.toLocaleString(locale(), { maximumFractionDigits: d })}${r.unit ? `\u00a0${r.unit}` : ""}`;
/** a reading on the card: the unit small, so the numbers line up and a long unit fits */
const amount = (r, d) => { const [v, ...u] = fmt(r, d).split("\u00a0"); return html`${v}${u.length ? html`<small>\u00a0${u.join(" ")}</small>` : nothing}`; };
const pct = x => `${Math.max(0, Math.min(100, x * 100)).toFixed(1)}%`;
/** the bar: the scale with the ideal range as a band, the reading as a dot on it; `at` puts a value on 0–1 */
const good = r => r.side === 0 && (r.min != null || r.max != null) ? " good" : "";
const bar = (r, at) => { const from = r.min != null ? at(r.min) : 0, to = r.max != null ? at(r.max) : 1;
  return html`<span class="plbar">${r.min != null || r.max != null ? html`<i class="ideal" style=${`left:${pct(from)};right:${pct(1 - to)}`}></i>` : nothing}${r.v != null ? html`<i class=${"now" + good(r)} style=${`left:${pct(at(r.v))}`}></i>` : nothing}</span>`; };
const percent = v => v / 100;

const SUN = "mdi:white-balance-sunny";   // literal: the name of an icon

/* what the corner of the card can say. Moisture always; cards[key].hints chooses the others, nutrients and temperature without a choice */
const HINTS = () => [
  { k: "conductivity", label: t("Voedingsstoffen"), low: [n => t("{n} bemesten", { n }), t("bemesten")], high: [n => t("{n} overbemest", { n }), t("overbemest")] },
  { k: "temperature", label: t("Temperatuur"), low: [n => t("{n} te koud", { n }), t("Te koud")], high: [n => t("{n} te warm", { n }), t("Te warm")] },
  { k: "light", label: t("Licht"), low: [n => t("{n} te donker", { n }), t("Te donker")], high: [n => t("{n} te licht", { n }), t("Te veel licht")] }
];
const HINTS_DEF = ["conductivity", "temperature"];
/** the messages of the corner, the soil first: [{ text, k: the reading, ids: the plants it is about, who: the name when it is one plant, what: the words behind that name }] */
function messages(list, on) {
  const soil = { k: "moisture", low: [n => t("{n} te droog", { n }), t("Te droog")], high: [n => t("{n} te nat", { n }), t("Te nat")] };
  return [soil, ...HINTS().filter(h => on.includes(h.k))].flatMap(h => [[-1, h.low], [1, h.high]].map(([side, [say, what]]) => {
    const hit = list.filter(x => x[h.k === "light" ? "dli" : h.k].side === side);
    return hit.length ? { text: say(hit.length), k: h.k === "light" ? "dli" : h.k, ids: hit.map(x => x.id), who: hit.length === 1 && hit[0].name, what } : null; })).filter(Boolean);
}

/* Several messages take turns, on the beat of the title ticker (panel.js nextTickerLine moves "show", so live() compares with the page: a message that comes or goes between two beats leaves one line). A row carries the numbers
   of the messages it belongs to (m1, m2 …): the names the corner is talking about stand out. The icon says what the card is, so the corner has the whole line: one plant is called
   by its name there (by its number where the card is narrow), and a title shows only when someone gave the card one.
   A card with a single plant has room for all its readings: its name is the title and every row is a reading. With two, each
   shows its soil and the reading that needs attention most. From three on a bar is the soil moisture, marked with a drop; three have room to say
   under the name what is wrong; more than four stand in two columns, eight at most, with the
   too wet ones right after the too dry. */
export function plantsCard(p, key = "plants") {
  const list = plantList(p, key), cfg = cardCfg(p, key), hints = cfg.hints || HINTS_DEF, msgs = messages(list, hints), now = msgs.length ? p.tick % msgs.length : 0;
  const one = list.length === 1 ? list[0] : null, title = cfg.name || one?.name, open = (id, k) => p.openPopup({ type: "plants", key, id, ...(k ? { open: k } : {}) });
  const say = m => one ? m.what : m.who ? html`<i class="plwho">${m.who}</i><i class="plwhat">${m.what}</i><i class="plnr">${m.text}</i>` : m.text;
  const n = list.length, rows = n > 4 ? [...list].sort((a, b) => !a.moisture.side - !b.moisture.side) : list, shown = n > 8 ? 7 : 8, few = n === 3, more = (k, cls) => html`<button class="plmore ${cls}" @click=${() => open(rows[k].id)}>${t("en {n} meer", { n: n - k })}</button>`;
  const wrong = x => html`<small class="plsub">${msgs.filter(m => m.ids.includes(x.id)).map(m => m.what).join(" · ") || t("Alles goed")}</small>`;
  const line = (name, v, b, warn, hit, go) => html`<button class=${[warn ? "dry" : "", v.v == null ? "off" : "", ...msgs.map((m, k) => hit(m) ? `m${k + 1}` : "")].filter(Boolean).join(" ")} title=${name} @click=${go}><span class="pln">${name}</span>${b}</button>`;
  return html`<div class=${classMap({ card: true, plants: true, titled: !!title, one: !!one, two: n === 2, few, four: n === 4, many: n > 4, ...infoCls(cfg) })} ${pressDir(p, { tap: () => open(list[0]?.id) })}>
    <div class="i">${uico(cfg.icon, "mdi:flower-outline", "plant")}</div>
    <div class="c">${ovr(p, key, "state") ?? (msgs.length ? html`<div class="plturn">${msgs.map((m, k) => html`<span class=${live(k === now ? "show" : "")}>${say(m)}</span>`)}</div>` : list.length ? t("Alles goed") : "")}</div>
    <div class="n">${title || t("Planten")}</div>
    <div class="plrows" style=${n > 4 ? `--pl-rows:${Math.ceil(Math.min(n, 8) / 2)}` : nothing}>${!list.length ? html`<span class="plnone">${t("Nog geen planten gekozen")}</span>`
      : one ? readings(one, hints).map(w => line(w.label, w.r, html`${bar(w.r, w.at(w.r))}<b>${amount(w.r, w.d)}</b>`, w.warn, m => m.k === w.k, () => open(one.id, w.k)))
      : n === 2 ? list.map(x => { const [soil, ...rest] = readings(x, hints);
        return line(x.name, x.moisture, [soil, rest.find(w => w.warn) || rest[0]].filter(Boolean).map(w => html`<span class=${w.warn ? "pll dry" : "pll"}>${w.label}${bar(w.r, w.at(w.r))}<b>${amount(w.r, w.d)}</b></span>`), false, m => m.ids.includes(x.id), () => open(x.id)); })
      : rows.slice(0, shown).map(x => line(x.name, x.moisture, html`${few ? wrong(x) : nothing}${bar(x.moisture, percent)}<b>${fmt(x.moisture)}</b>`, x.moisture.side, m => m.ids.includes(x.id), () => open(x.id)))}${n > 8 ? more(7, "wide") : nothing}${n > 4 ? more(3, "slim") : nothing}</div>
  </div>`;
}

/** the four readings of a plant. `at` is the scale of the bar; `calm`: outside the range is said, not coloured as a warning */
const ROWS = () => [
  { k: "moisture", icon: "mdi:water-percent", label: t("Bodemvocht"), low: t("Te droog"), high: t("Te nat"), at: () => percent },
  { k: "conductivity", icon: "mdi:sprout-outline", label: t("Voedingsstoffen"), low: t("Te weinig"), high: t("Te veel"), at: r => v => v / ((r.max ?? Math.max(r.v || 0, 1)) * 1.25) },
  // light runs from a hundred lux in a living room to tens of thousands in the sun: a logarithmic scale, as the eye sees it
  { k: "illuminance", icon: SUN, label: t("Licht"), low: t("Weinig licht"), high: t("Te veel licht"), calm: true, at: r => v => Math.log10(v + 1) / Math.log10((r.max ?? Math.max(r.v || 0, 10000)) * 2 + 1) },
  // what a plant lives on is the light of a whole day; with it the passing lux value steps back (readings below)
  { k: "dli", icon: SUN, label: t("Daglicht"), low: t("Te donker"), high: t("Te veel licht"), calm: true, d: 1, at: r => v => v / ((r.max ?? Math.max(r.v || 0, 1)) * 1.25) },
  { k: "temperature", icon: "mdi:thermometer", label: t("Temperatuur"), low: t("Te koud"), high: t("Te warm"), d: 1, at: r => { const lo = (r.min ?? 10) - 10, hi = (r.max ?? 30) + 10; return v => (v - lo) / (hi - lo); } }
];
/** the readings a plant has, each with r: its value, and warn: whether it is one to worry about (light only when the card points it out) */
const readings = (x, hints) => ROWS().filter(w => x[w.k].id && !(w.k === "illuminance" && x.dli.v != null) && !(w.k === "dli" && x.dli.v == null))
  .map(w => ({ ...w, r: x[w.k], warn: x[w.k].side !== 0 && (!w.calm || (w.k === "dli" && hints.includes("light"))) }));
const ideal = r => { const n = v => v.toLocaleString(locale(), { maximumFractionDigits: 1 }), u = r.unit ? `\u00a0${r.unit}` : "";
  return r.min != null && r.max != null ? t("ideaal {range}", { range: `${n(r.min)}–${n(r.max)}${u}` }) : r.min != null ? t("ideaal {range}", { range: `≥ ${n(r.min)}${u}` }) : r.max != null ? t("ideaal {range}", { range: `≤ ${n(r.max)}${u}` }) : ""; };

/** a cut-out (PNG / WebP with see-through corners) is shown whole and without a frame; a photo fills its square. An image from another site cannot be read: a photo */
function isCutout(img) {
  try {
    const n = 16, c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d"); g.drawImage(img, 0, 0, n, n);
    const px = g.getImageData(0, 0, n, n).data, a = (x, y) => px[(y * n + x) * 4 + 3];
    return [a(0, 0), a(n - 1, 0), a(0, n - 1), a(n - 1, n - 1)].filter(v => v < 40).length >= 2;
  } catch { return false; }
}

export function plantsPopup(p, pop, wrap, modes) {
  const list = plantList(p, pop.key), x = list.find(y => y.id === pop.id) || list[0];
  if (!x) return wrap(t("Planten"), t("Geen planten gevonden"), "", nothing);
  const m = x.moisture, state = m.v == null ? t("Geen meting van de bodem") : m.side < 0 ? t("Heeft water nodig") : m.side > 0 ? t("De grond is te nat") : t("Heeft genoeg water");
  const rows = readings(x, cardCfg(p, pop.key || "plants").hints || HINTS_DEF), open = pop.open ?? rows[0]?.k;   // the soil is open to begin with
  return wrap(t("Planten"), x.name, x.species ? html`${state}<em class="plsp">${x.species}</em>` : state, html`
    ${x.pic ? html`<img class="plpic" src=${x.pic} alt="" @error=${ev => { ev.target.hidden = true; }} @load=${ev => { ev.target.hidden = false; ev.target.classList.toggle("cut", isCutout(ev.target)); }}>` : nothing}
    ${list.length > 1 ? html`<div class="plpick">${modes(list.map(y => ({ label: y.name, on: y.id === x.id, go: () => p.openPopup({ ...pop, id: y.id }) })), "n2")}</div>` : nothing}
    <div class="plmeters">${rows.map(w => { const { r, warn } = w, on = open === w.k;
      return html`<div class=${classMap({ plm: true, warn, off: r.v == null })}>
        <button class="plh" aria-expanded=${on ? "true" : "false"} @click=${() => { p.popup = { ...p.popup, open: on ? "" : w.k }; }}>${anyIco(w.icon)}<span class="pll">${w.label}<small>${[r.v == null ? "" : r.side < 0 ? w.low : r.side > 0 ? w.high : t("Goed"), ideal(r)].filter(Boolean).join(" · ")}</small></span><b>${fmt(r, w.d)}</b>${on ? nothing : bar(r, w.at(r))}</button>
        ${on ? history(p, pop, w, r, w.k === "dli" ? x.illuminance : null) : nothing}</div>`; })}</div>`);
}

/** one reading over the last day or week: the ideal range as a band, the line through it, and the lowest, mean and highest value */
function history(p, pop, w, r, lux) {
  const hours = pop.hours || 24, entity = r.hist || r.id, gid = "plant:" + entity, h = p.graphHist?.[gid + ":" + hours];
  if (!h || Date.now() - h.at > 5 * 60000) loadGraph(p, { id: gid, entity, hours });
  const pts = h?.pts || [], f = w.at(r), v = n => fmt({ v: n, unit: w.k === "dli" ? "" : r.unit }, w.k === "dli" ? 2 : w.d), ys = [...pts, r.min, r.max].filter(n => n != null).map(f);
  const lo = Math.min(...ys), span = (Math.max(...ys) - lo) || 1, y = n => 8 + (1 - (f(n) - lo) / span) * 84;   // 0–100 from the top, a little air above and below
  const X = i => i / (pts.length - 1) * 100, d = pts.map((n, i) => `${i ? "L" : "M"}${X(i).toFixed(2)},${y(n).toFixed(2)}`).join(" ");
  const top = r.max != null ? y(r.max) : 0, end = r.min != null ? y(r.min) : 100, limit = n => html`<span style=${`top:${y(n)}%`}>${n.toLocaleString(locale())}</span>`;
  const at = [0, .25, .5, .75, 1].map(q => { const dt = new Date(Date.now() - (1 - q) * hours * 3600000); return hours > 24 ? dt.toLocaleDateString(locale(), { weekday: "short" }) : dt.toLocaleTimeString(locale(), timeOpts()); });
  return html`<div class="plhist">
    ${h && pts.length < 2 ? html`<p>${t("Geen geschiedenis beschikbaar")}</p>` : html`
      <div class="plg">${r.min != null || r.max != null ? html`<i class="ideal" style=${`top:${top}%;bottom:${100 - end}%`}></i>` : nothing}
        ${pts.length > 1 ? html`${svg`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d=${d} fill="none" style="stroke:var(--hc-ink)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}<i class=${"end" + good(r)} style=${`top:${y(pts[pts.length - 1])}%`}></i>` : nothing}
        ${r.max != null ? limit(r.max) : nothing}${r.min != null ? limit(r.min) : nothing}</div>
      <div class="plx">${at.map(a => html`<span>${a}</span>`)}</div>
      <div class="plst">${[["min", t("Minimum")], ["avg", t("Gemiddeld")], ["max", t("Maximum")]].map(([k, l]) => html`<span><b>${h ? v(h[k]) : "…"}</b>${l}</span>`)}</div>`}
    <div class="plact">${[[24, t("24 uur")], [168, t("{n} dagen", { n: 7 })]].map(([n, l]) => html`<button class=${hours === n ? "on" : ""} @click=${() => { p.popup = { ...p.popup, hours: n }; }}>${l}</button>`)}
      ${lux?.id ? html`<button class="more" @click=${() => p.moreInfo(lux.id)}>${t("Nu {v}", { v: fmt(lux) })}</button>` : html`<button class="more" @click=${() => p.moreInfo(r.id)}>${t("details")}</button>`}</div>
  </div>`;
}

/** card settings: which plants this card shows, as chips. The choice that equals the automatic one stores nothing, so a new plant shows up by itself */
export function plantsFields(p, key, draft, upd, row) {
  const auto = autoPlants(p, key), cur = chosen(p, key, draft), all = allPlants(p), same = l => l.length === auto.length && l.every(id => auto.includes(id));
  const flip = id => { const next = cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id]; if (next.length || !auto.length) upd({ plants: same(next) ? undefined : next }); };
  const on = draft.hints || HINTS_DEF, tip = k => { const next = HINTS().map(h => h.k).filter(x => (x === k) !== on.includes(x)); upd({ hints: next.join() === HINTS_DEF.join() ? undefined : next }); };
  return html`${row(t("Planten"), html`<div class="chips">${all.map(s => html`<button class=${cur.includes(s.entity_id) ? "on" : ""} title=${s.entity_id} @click=${() => flip(s.entity_id)}>${s.attributes.friendly_name || s.entity_id}</button>`)}</div>`,
    key === "plants" ? t("standaard alle planten; minstens één") : t("standaard de planten in deze ruimte; je kunt er ook andere kiezen"))}
    ${row(t("Ook melden"), html`<div class="chips">${HINTS().map(h => html`<button class=${on.includes(h.k) ? "on" : ""} @click=${() => tip(h.k)}>${h.label}</button>`)}</div>`, t("wisselt rechtsboven af met het bodemvocht als dit buiten het ideale bereik ligt"))}`;
}

export const plantsStyles = `
  /* the dot carries the colour: soft green in the ideal range, soft orange outside it, white when there is nothing to judge;
     the range is a hint of the same green. Names, values and icons stay ink. Fixed colours, because a theme may darken --hc-warn and --hc-ok so they
     read as text on a light card, and a dot turns brown */
  .card.plants,.popup{--pl-good:#a5d196;--pl-dot:#f5b96b;--pl-ideal:color-mix(in srgb,var(--pl-good) 30%,transparent)}   /* literal: see above */
  /* ===== plants: name, moisture bar and value per row; the title sits next to the icon to leave the rows the height ===== */
  .card.plants{grid-template-columns:max-content minmax(0,1fr);grid-template-areas:"i n" "r r";grid-template-rows:max-content minmax(0,1fr);column-gap:10px}
  .card.plants .n{align-self:center;margin-right:118px;white-space:nowrap;display:block;text-overflow:ellipsis}
  .card.plants.nostate .n{margin-right:0}
  .card.plants:not(.titled,.nostate) .n{display:none}
  .card.plants:not(.titled) .c{left:calc(var(--cp) + 46px);max-width:none;justify-content:flex-end}
  .card.plants .plrows{grid-area:r;display:flex;flex-direction:column;justify-content:space-evenly;min-width:0;min-height:0;margin:6px -8px -8px}
  .card.plants .plrows button{flex:0 1 30px;display:grid;grid-template-columns:minmax(0,1fr) 28% 42px;align-items:center;gap:10px;min-width:0;min-height:0;padding:0 8px;border:0;border-radius:var(--r-sm);background:none;font:inherit;font-size:13px;font-weight:600;color:var(--fg-2);text-align:left;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .card.plants .plrows button:active{background:var(--hc-fill-3)}
  @media (hover:hover){ .card.plants .plrows button:hover{background:var(--hc-fill-2)} }
  .card.plants{--pl-drop:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 11'%3E%3Cpath d='M4 0C5.4 2.4 8 4.6 8 7a4 4 0 0 1-8 0C0 4.6 2.6 2.4 4 0z'/%3E%3C/svg%3E")}
  .card.plants.one .n{margin-right:88px}
  .card.plants.one .plrows button{grid-template-columns:minmax(0,1fr) 28% 74px}
  .card.plants.two .plrows{justify-content:space-between}
  .card.plants.two .plrows button{flex-basis:49px;grid-template-columns:minmax(0,1fr);align-content:start;gap:2px;line-height:17px}
  .card.plants .plrows .pll{display:grid;grid-template-columns:minmax(0,1fr) 28% 74px;align-items:center;gap:10px;font-size:11.5px;line-height:13px;color:var(--fg-2)}
  .card.plants:is(.few,.many,.four) .plbar{margin-left:18px}
  .card.plants:is(.few,.many,.four) .plbar::before{content:"";position:absolute;right:calc(100% + 8px);top:50%;width:8px;height:11px;margin-top:-6px;background:var(--fg-2);mask:var(--pl-drop) center/contain no-repeat;-webkit-mask:var(--pl-drop) center/contain no-repeat}
  .card.plants.few .plrows button{flex-basis:44px;row-gap:1px;align-content:center}
  .card.plants.few .plrows .plbar{grid-area:1/2/3}
  .card.plants.few .plrows b{grid-area:1/3/3}
  .card.plants .plrows .plsub{grid-area:2/1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;font-weight:500}
  .card.plants.many .plrows{display:grid;grid-template:repeat(var(--pl-rows),minmax(0,1fr))/repeat(2,minmax(0,1fr));grid-auto-flow:column;column-gap:10px}
  .card.plants.many .plrows button{grid-template-columns:minmax(0,1fr) max-content;align-content:center;gap:3px 8px;font-size:12px;line-height:13px}
  .card.plants.many .plbar{grid-area:2/1/3/-1;height:5px}
  .card.plants.many .plbar .now{--d:9px}
  .card.plants .plrows .plmore{font-weight:600;color:var(--fg-2)}
  .card.plants .plmore.slim{display:none}
  .card.plants .plrows small{font-size:10px;font-weight:600;color:var(--fg-2)}
  .card.plants .plnone{font-size:13px;font-weight:500;color:var(--fg-3);padding:0 8px}
  .card.plants .plturn{display:grid;grid-template-columns:minmax(0,max-content);justify-content:end;justify-items:end;min-width:0;overflow:hidden}
  .card.plants .plturn span{grid-area:1/1;display:flex;gap:.6em;max-width:100%;opacity:0;transform:translateY(100%);transition:opacity .45s var(--ease),transform .45s var(--ease)}
  .card.plants .plturn :is(.show,:only-child){opacity:1;transform:none}
  .card.plants .plturn i{font-style:normal}
  .card.plants .plwho{min-width:0;overflow:hidden;text-overflow:ellipsis;color:var(--hc-ink)}
  .card.plants .plwhat{flex:none}
  .card.plants .plnr,.card.plants.titled :is(.plwho,.plwhat){display:none}
  .card.plants.titled .plnr{display:block}
  .card.plants .pln{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .card.plants .plrows b{text-align:right;font-weight:700;color:var(--hc-ink);font-variant-numeric:tabular-nums;white-space:nowrap}
  ${[1, 2, 3, 4, 5, 6, 7, 8].map(k => `.card.plants:has(.plturn span:nth-child(${k}):is(.show,:only-child)) .m${k} .pln`).join(",")}{color:var(--hc-ink);font-weight:700}
  .card.plants .plrows .off :is(.pln,b){color:var(--fg-3);font-weight:500}
  .plbar{position:relative;display:block;height:8px;border-radius:4px;background:var(--hc-fill-4)}
  .plbar .ideal{position:absolute;top:0;bottom:0;background:var(--pl-ideal)}
  .plbar .now{--d:12px;position:absolute;top:50%;width:var(--d);height:var(--d);margin:calc(var(--d) / -2) 0 0 calc(var(--d) / -2);border-radius:50%;background:white;box-shadow:0 0 0 1px rgba(var(--hc-shadow-rgb),.22),0 1px 4px rgba(var(--hc-shadow-rgb),.4);transition:left .4s var(--ease)}   /* literal: a white knob in light and dark, like a slider */
  .plbar .now.good,.popup .plg .end.good{background:var(--pl-good)}
  :is(.card.plants .dry,.popup .plm.warn) .plbar .now{background:var(--pl-dot)}
  .popup .plpic{float:right;width:80px;height:80px;margin:-88px 0 8px;object-fit:cover;border-radius:var(--r-sm);border:1px solid var(--line)}   /* the plant's own picture, next to its name */
  .popup .plpic.cut{object-fit:contain;border-color:transparent;border-radius:0}
  .popup .plpic[hidden]{display:none}
  .popup:has(.plpic:not([hidden]))>:is(.big,.sub){margin-right:96px}
  :host(.nlight) .popup .plpic{filter:none}   /* Nova light darkens SVG icons; this is a picture */
  .popup :is(.plpick,.plmeters){clear:both}
  .popup .plpick .modes{margin-top:14px}
  .popup .plmeters{display:flex;flex-direction:column;gap:6px;margin-top:14px}
  .popup .plsp{display:block;font-size:13px;color:var(--fg-3);margin-top:2px}
  .popup .plm{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--hc-fill-2)}
  .popup .plh{display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;align-items:center;gap:4px 12px;width:100%;padding:12px 14px 14px;border:0;background:none;font:inherit;font-size:14px;font-weight:600;color:var(--hc-ink);text-align:left;cursor:pointer}
  .popup .plhist{padding:0 14px 14px}
  .popup .plhist p{font-size:13px;color:var(--fg-2)}
  .popup .plg{position:relative;height:110px;border-radius:var(--r-sm);background:var(--hc-fill-2);overflow:hidden}
  .popup .plg .ideal{position:absolute;left:0;right:0;background:var(--pl-ideal);opacity:.6}
  .popup .plg svg{position:absolute;inset:0 8px 0 0;width:calc(100% - 8px);height:100%;filter:none}
  .popup .plg .end{--d:10px;position:absolute;right:8px;width:var(--d);height:var(--d);margin:calc(var(--d) / -2) calc(var(--d) / -2) 0 0;border-radius:50%;background:white;box-shadow:0 0 0 1px rgba(var(--hc-shadow-rgb),.22),0 1px 4px rgba(var(--hc-shadow-rgb),.4)}   /* literal: the same knob as on the bar */
  .popup .plm.warn .plg .end{background:var(--pl-dot)}
  .popup .plg span{position:absolute;left:8px;transform:translateY(-50%);font-size:11px;font-weight:600;color:var(--fg-2)}
  .popup .plx{display:flex;justify-content:space-between;margin-top:5px;font-size:11px;color:var(--fg-3);font-variant-numeric:tabular-nums}
  .popup .plst{display:grid;grid-template-columns:repeat(3,1fr);margin-top:10px;font-size:11px;color:var(--fg-2);text-align:center}
  .popup .plst b{display:block;font-size:15px!important;color:var(--hc-ink)!important}
  .popup .plact{display:flex;gap:6px;margin-top:12px}
  .popup .plact button{border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:600;padding:8px 14px;cursor:pointer}
  .popup .plact button.on{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .popup .plact .more{margin-left:auto}
  .popup .plm ha-icon{--mdc-icon-size:22px;opacity:.8}
  .popup .plm small{display:block;font-size:12px;font-weight:500;color:var(--fg-2);margin-top:2px}
  .popup .plm b{font-size:18px;font-weight:700;letter-spacing:-.3px;font-variant-numeric:tabular-nums}
  .popup .plm .plbar{grid-column:1/-1;margin-top:6px}
  .popup .plm.off b{color:var(--fg-3);font-size:14px}
  @media (max-width:900px){   /* the small phone card: the rows say what it is, so the title makes room for the state */
    .card.plants :is(.plwho,.plwhat){display:none}
    .card.plants .plnr{display:block}
    .card.plants .n{display:none}
    .card.plants.one:not(.noname) .n{display:block;margin:0;font-size:13px}   /* one plant: the rows are readings, so its name stays and the coloured dots say what is wrong */
    .card.plants.one:not(.noname) .c{display:none}
    .card.plants:is(.one,.few) .plrows button{grid-template-columns:minmax(0,1fr) max-content}
    .card.plants.few .plrows .plbar{grid-area:2/1/3/-1}
    .card.plants.few .plrows b{grid-area:1/2/2}
    .card.plants.few .plsub{display:none}
    .card.plants.few .plrows button{flex-basis:24px;row-gap:3px}
    .card.plants.two .plrows button{flex-basis:37px;grid-template-columns:minmax(0,1fr);gap:1px;line-height:13px}
    .card.plants.two .plrows .plbar{grid-area:auto;background:none}   /* no room for a scale: its dot says enough */
    .card.plants.two .plbar .ideal{display:none}
    .card.plants.two .plbar .now{left:50%!important}
    .card.plants .plrows .pll{grid-template-columns:minmax(0,1fr) 8px 54px;gap:5px;font-size:9px;line-height:11px}
    .card.plants:is(.few,.many,.four) .plbar{margin-left:14px}
    .card.plants:is(.few,.many,.four) .plbar::before{right:calc(100% + 6px);width:6px;height:8px;margin-top:-4px}
    .card.plants.many .plrows{display:flex}   /* too narrow for two columns: the three thirstiest, the others behind the last row */
    .card.plants.many .plrows button{gap:2px 8px;font-size:11px;line-height:12px}
    .card.plants.many .plbar .now{--d:8px}
    .card.plants.many .plrows button:not(.plmore):nth-child(n+4),.card.plants .plmore.wide{display:none}
    .card.plants .plmore.slim{display:grid}
    .card.plants .plrows small{font-size:8px}
    .card.plants .plrows{margin:0 -6px -4px}
    .popup .plpic{width:62px;height:62px;margin:-68px 0 6px}
    .popup:has(.plpic:not([hidden]))>:is(.big,.sub){margin-right:76px}
    .card.plants .plrows button{flex-basis:20px;grid-template-columns:minmax(0,1fr) max-content;align-content:center;gap:2px 8px;padding:0 6px;font-size:11px;line-height:12px}
    .card.plants .plrows .plbar{grid-area:2/1/3/-1}   /* no room next to the name: the bar goes under it */
    .card.plants .plbar{height:5px}
    .card.plants .plbar .now{--d:8px}
  }
`;
