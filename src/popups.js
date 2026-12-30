// Popup renderers. `pop` is the panel's open popup descriptor {type, ...}; `p` the panel.
import { cameraEventSources, cameraEventFilterCounts } from "./camera-events.js";
import { setupPopup } from "./setup.js";
import { airflowControls } from "./climate-airflow.js";
import { t, locale, timeOpts } from "./i18n.js";
import { TICKER_KINDS } from "./bell.js";
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { icon, isOn, unavailable, num, relTime, shortDate, domain, atHome, labelClick, localDate } from "./util.js";
import { name, deviceName } from "./model.js";
import { mlibHelp } from "./integrations/medialib.js";
import { muSpeakers, muPlaylists } from "./integrations/musiclib.js";
import { PAGES, SENSOR_PAGE_SETTINGS, SENSOR_PAGE_DOMAINS, sensorPageDefaultIds, libHidden } from "./pages.js";
import { bgEditor, bgLookFields, bgMoveField, washFields, liveEditor } from "./livephoto.js";
import { BG_KEYS, pageBg, pageMode, toKind, defaultBg, defaultList } from "./pagebg.js";
import { isAbstract } from "./abstract.js";
import { isLand } from "./saver-land.js";
import { planesPopup } from "./planes-pop.js";
import { bgTile, photoPicker } from "./photopick.js";
import { updatePopup } from "./updatepop.js";
import { leavingPopup, coversPopup, nightDefault } from "./situation.js";
import { keypad, bars } from "./extras.js";
import { eventDate, eventWhen, timeline, applianceState } from "./extras2.js";
import { wasteWhen, condText, condIcon, condSvg, label, camStream, attFilter, ATT_FILTERS, mediaView , lightCaps, batteryOf, groupMembers, groupKind, groupCaps, cardType, anyIco, cardCfg, guardSwitch, groupCard } from "./cards.js";
import { roomPresets, snapshot, applyPreset, presetMatches, installUpdate, pendingUpdates } from "./features.js";
import { modeList, toggleMode } from "./extras3.js";
import { field, text, select, check, condFields, lookFor, lookScope, kindName } from "./settings.js";
import { withLook, lookPagePatch, lookReset, hasOwn } from "./looks.js";
import { dynPageTab } from "./dyn-settings.js";
import { widgetTab } from "./widget-settings.js";
import { pillEditor, pillList, pillMatches } from "./pills.js";
import { headerSensorFields } from "./header-settings.js";
import { globalKeyOf, globalCardFields } from "./card-globals.js";
import { dragRows } from "./drag.js";
import { isAgenda } from "./agenda-card.js";
import { defaultsForm, DEFAULT_TYPES } from "./defaults.js";
import { LANGUAGES } from "./i18n.js";
import { fetchHistory } from "./extras2.js";
import { washDataButtons, washDataRows } from "./integrations/washdata.js";
import { actionCardEditor, addPopup, hiddenPopup, canEdit, isBuiltin, TPL_ASK, groupCandidates, hoursLabel, addKey } from "./edit.js";
import { wasteList } from "./waste.js";
import { binColor } from "./waste-art.js";
import { wasteOutItems } from "./waste-card.js";
import { homeCards, templateOf, pressDir, lightState, addedCard, climateCard, climateModeLabel, coverText } from "./cards.js";
import { GRAPH_HOURS, graphCard } from "./graph.js";
import { topbarPopup } from "./topbar.js";
import { iconInput } from "./iconpicker.js";
import { inSide, placeRow, commitAdd, isLoose, resetCard } from "./addpanel.js";
import { options, entityIds, numericIds, serviceNames } from "./lists.js";
import { lightsPopup, weatherPopup, energyPopup, mediaPopup, agendaPopup } from "./popups2.js";
import { securityPopup, todoPopup, airPopup, evPopup, timersPopup, gardenPopup, panelCardFields, personTravel, evReady, energyReady, gardenReady } from "./cards2.js";

const cameraEventLabel = type => {
  const labels = {
  motion: t("Beweging"), person: t("Persoon"), animal: t("Dier"), vehicle: t("Voertuig"),
  license_plate: t("Kenteken"), face: t("Gezicht"), package: t("Pakket"),
  sound: t("Geluidsdetectie"), presence: t("Aanwezigheid"), doorbell: t("Deurbel"),
  fingerprint: t("Vingerafdruk"), nfc: "NFC",
  };
  return Object.hasOwn(labels, type) ? labels[type] : type.replace(/_/g, " ");
};

const WHITE_SWATCH = "#fff";   // literal: the "white" swatch of a light is the colour white
const hueSwatch = h => `background:hsl(${h} 90% 55%)`;   // literal: a hue swatch is that colour
const COLOR_EXAMPLE = "#ffb46e, #f27a5c, #7fb6ff, #9fcf8a";   // literal: example colours in a placeholder
export const entityOf = pop => pop.type === "cardcfg" ? pop.key : pop.e?.id || pop.s?.entity_id || pop.st?.id || pop.a?.id || (pop.type === "weather" ? CUR?.p?.home?.weather?.entity_id : null) || null;
/** the page card a popup belongs to: groups and light scenes by their key, the panel's own cards (agenda, waste, …) by type */
const PANEL_POPUPS = ["agenda", "attention", "waste", "energy", "weather", "climate", "security", "people", "timers", "ev", "garden", "air", "planes"];
/** the helpers the 3.2 popups (popups2.js, cards2.js) draw with */
const UI = () => ({ wrap, li, modes, range });
const cardKeyOf = (p, pop) => {
  if (pop.type === "group" && pop.g) return "group:" + pop.g.id;
  if (pop.type === "presets") return "presets";
  if (pop.type === "agenda" && pop.key) return pop.key;   // which of the calendar cards it was opened from
  if (pop.type === "planes") return "planes";   // also opened from the landscape, on a page without the card
  const keys = p.pageCards(p.room?.id || "home").map(c => c.key), id = entityOf(pop);
  return id && keys.includes(id) ? id : PANEL_POPUPS.includes(pop.type) && keys.includes(pop.type) ? pop.type : null;
};
/** popups that get the ⋯ menu: an entity, or a card on the page */
const hasMenu = (p, pop) => pop.type !== "cardcfg" && !pop.adding && !!(entityOf(pop) || cardKeyOf(p, pop));
/** header buttons: ⋯ (card options) when the popup belongs to an entity or a card, and close */
const hbtns = (p, pop) => html`<span class="hb">${hasMenu(p, pop) ? html`<button class=${pop.menu ? "on" : ""} title=${t("Opties")} @click=${ev => { ev.stopPropagation(); p.openPopup({ ...pop, menu: !pop.menu, form: false }); }}><ha-icon icon="mdi:dots-horizontal"></ha-icon></button>` : nothing}<button data-close title=${t("Sluiten")}><ha-icon icon="mdi:close" data-close></ha-icon></button></span>`;
/** the ••• menu: a dropdown under the button (desktop) or a sheet at the bottom (phone), outside .popup so its scroll box can't clip it */
function optionsMenu(p, pop) {
  const id = entityOf(pop), ck = cardKeyOf(p, pop), dev = !id ? null : id.startsWith("device:") ? id.slice(7) : p.hass.entities?.[id]?.device_id;
  const pageKey = p.room?.id || "home", card = ck && p.pageCards(pageKey).find(c => c.key === ck), onPage = !!card;
  const settings = () => p.openCardForm(pop.type === "weather" ? "weather" : id ? pop : ck);   // panel cards: the card settings by key (a group also edits its members there)
  const item = (mdi, lbl, sub, go) => html`<a @click=${ev => { ev.stopPropagation(); go(); }}><ha-icon icon=${mdi}></ha-icon><span>${lbl}${sub ? html`<small>${sub}</small>` : nothing}</span></a>`;
  return html`<div class="pscrim"></div><div class="pmenu" @click=${ev => { ev.stopPropagation(); if (ev.target === ev.currentTarget) p.openPopup({ ...pop, menu: false }); }}>
    <div class="who">${anyIco(cardCfg(p, id || "").icon || pop.e?.state?.attributes?.icon || pop.g?.icon || "mdi:tune-variant")}<div><b>${id ? label(p, pop.e || { id, state: p.hass.states[id] }) : card?.label || pop.g?.name || ck}</b><small>${p.room?.name || t("Thuis")} · ${id || ck}</small></div></div>
    ${item("mdi:tune", t("Kaart instellen"), id ? t("naam, weergave, gedrag, knoppen") : ck?.startsWith("group:") ? t("naam, onderdelen, voorwaarde") : t("voorwaarde"), settings)}
    ${id ? item("mdi:open-in-new", t("Openen in Home Assistant"), id.startsWith("device:") ? t("apparaatpagina") : id, () => { p.popup = null; id.startsWith("device:") ? p.goPath(`/config/devices/device/${dev}`) : p.moreInfo(id); }) : nothing}
    ${dev && !id.startsWith("device:") ? item("mdi:chip", t("Apparaat openen"), deviceName(p.hass, dev), () => { p.popup = null; p.goPath(`/config/devices/device/${dev}`); }) : nothing}
    ${onPage ? html`<div class="sep"></div>${item("mdi:eye-off-outline", t("Verbergen op deze pagina"), t("terug te halen via Verborgen kaarten in de bewerkmodus"), () => { const pc = p.pageCfg(pageKey); p.savePage(pageKey, { ...pc, hidden: [...new Set([...(pc.hidden || []), ck])] }); p.popup = null; })}` : nothing}
    <button class="cancel" @click=${() => p.openPopup({ ...pop, menu: false })}>${t("Annuleren")}</button>
  </div>`;
}
const li = (mdi, label, value, { on = false, sub = "", onclick = null, svg = null, img = null } = {}) =>
  html`<li class="${on ? "on" : ""} ${onclick ? "tap" : ""}" @click=${onclick || nothing}>${img ? html`<img class="avatar" src=${img} alt="">` : svg ? html`<img class="ico" src=${icon(svg)} alt="">` : anyIco(mdi)}<div>${label}${sub ? html`<small>${sub}</small>` : nothing}</div><span class="st">${value}</span></li>`;
const range = (label, v, oninput, { min = 0, max = 100, unit = "%" } = {}) =>
  html`<div class="prow"><span>${label}</span><b>${v}${unit}</b><input type="range" min=${min} max=${max} .value=${String(v)} @change=${e => oninput(+e.target.value)}></div>`;
const modes = (items, cls = "") => html`<div class="modes ${cls}">${items.map(m => html`<button class=${m.on ? "on" : ""} @click=${m.go}>${m.label}</button>`)}</div>`;
let CUR = null; // current {p, pop} while rendering, so wrap() can draw the header buttons
const wrap = (title, big, sub, body, cls = "") => {
  const { p, pop } = CUR;
  const form = !!(pop.form && entityOf(pop));                // popups without an entity (presets) render their own form
  if (form) { body = cardForm(p, pop); title = html`<span>${t("Kaart instellen")}<span class="rm"> · ${title}</span></span>`; sub = t("Zo ziet de kaart eruit met deze instellingen"); }
  if (form && pop.adding) { const a = pop.adding, pg = a.page === "home" ? t("Startpagina") : (p.rooms.find(r => r.id === a.page)?.name || a.page); title = html`<span>${t("Kaart toevoegen")}<span class="rm"> · ${pg}</span></span>`; big = a.label || big; sub = t("Stel de kaart in zoals je wilt; hij komt op de pagina zodra je op Toevoegen tikt"); }
  // .pw: the popup plus its ••• menu; a click anywhere in it (outside the menu) closes the menu
  if (pop.back && !form) title = html`<span class="bk"><button class="back" title=${t("Terug")} @click=${ev => { ev.stopPropagation(); p.openPopup(pop.back); }}><ha-icon icon="mdi:arrow-left"></ha-icon></button>${title}</span>`;   // opened from another popup (a light from its group): arrow back
  return html`<div class="pw" @click=${() => { if (pop.menu) p.openPopup({ ...pop, menu: false }); }}><div class=${form ? "popup wide cardf" : "popup " + cls}><h2>${title} ${hbtns(p, pop)}</h2><div class="big">${big}</div><div class="sub">${sub}</div>${body}</div>${pop.menu && hasMenu(p, pop) ? optionsMenu(p, pop) : nothing}</div>`;
};
/** a switch whose device also has a power sensor or an operation-state sensor can be shown as an appliance (bezig / klaar) */
const applianceCapable = (p, id) => { const dev = p.hass.entities?.[id]?.device_id; return !!dev && Object.values(p.hass.entities).some(e => e.device_id === dev && e.entity_id !== id && (p.hass.states[e.entity_id]?.attributes.device_class === "power" || p.hass.states[e.entity_id]?.attributes.unit_of_measurement === "W" || e.translation_key === "operation_state" || /_operation_state$/.test(e.entity_id))); };
/** the sensors of a room that can show up in its ticker (#202): doors, windows, motion, batteries and players */
const tickerSensors = r => { const e = r?.ents; if (!e) return []; const seen = new Set(); return [...e.doors, ...e.windows, ...e.motion, ...e.battery, ...e.media].filter(x => x?.id && !seen.has(x.id) && seen.add(x.id)); };
/** the draft's state / subtitle / bottom templates for the card form's preview, each rendered once by Home Assistant;
    a field without a template is null (the card's own text), one still rendering or in error is left out (the saved result shows) */
export function previewTemplates(p, id, draft) {
  if (p._pvTplFor !== id) { p._pvTplFor = id; p._pvTpl = new Map(); }
  const out = {}, conn = p.hass?.connection;
  for (const [field, key] of [["state", "tplState"], ["label", "tplSub"], ["foot", "tplFoot"]]) {
    const src = draft[key];
    if (!src) { out[field] = null; continue; }
    const hit = p._pvTpl.get(src);
    if (hit) { if ("v" in hit) out[field] = hit.v; continue; }
    if (!conn?.subscribeMessage) continue;
    const entry = {}; p._pvTpl.set(src, entry);
    let u = null, done = false;
    const stop = () => { done = true; u?.then?.(f => f(), () => {}); };
    try {
      u = conn.subscribeMessage(msg => { if (done || (msg.error && msg.level === "WARNING")) return; stop(); if (!msg.error) { entry.v = msg.result; p.requestUpdate(); } }, { type: "render_template", template: src, report_errors: true });
      u?.catch?.(() => {});   // refused for non-admin users: the preview keeps the saved text
      if (done) u?.then?.(f => f(), () => {});
    } catch { /* no preview of this template */ }
  }
  return out;
}
/** the form of a card being added or changed, for the studio's side panel (addpanel.js): without a preview, the page next to it has the card */
export const addForm = (p, pop) => cardForm(p, pop);
function cardForm(p, pop) {
  const id = entityOf(pop), cur = (p.config.cards || {})[id] || {}, draft = pop.draft || { ...cur };
  const upd = patch => p.openPopup({ ...pop, draft: { ...draft, ...patch } });
  const dom = id.split(".")[0], defs = (p.config.cardDefaults || {})[cardType(p, id)] || {}, st = p.hass.states[id];
  // a group or graph: its definition is edited right here (pop.gd) and saved with the card settings
  const adding = pop.adding || null, made = adding?.made;   // adding a card: nothing is stored until Add
  const grp = id.startsWith("group:") ? (p.config.groups || []).find(g => g.id === id.slice(6)) || (made === "groups" ? { id: id.slice(6) } : null) : null;
  const grf = id.startsWith("graph:") ? (p.config.graphs || []).find(g => g.id === id.slice(6)) || (made === "graphs" ? { id: id.slice(6) } : null) : null;
  const gd = pop.gd || (grp ? { ...grp } : grf ? { ...grf } : null), gupd = patch => p.openPopup({ ...pop, gd: { ...gd, ...patch } });
  const saveMade = async () => { if (gd && !made) await p.saveUser({ [grp ? "groups" : "graphs"]: (p.userConfig?.[grp ? "groups" : "graphs"] || p.config[grp ? "groups" : "graphs"] || []).map(x => x.id === gd.id ? gd : x) }); };
  const gkind = grp ? groupKind(gd) : null, gm = grp ? groupMembers(p, gd) : [];                              // a light group gets the light card's bottom lane
  const appliance = pop.type === "appliance", canToggle = ["light", "switch", "input_boolean", "fan", "lock"].includes(dom) || (appliance && !!pop.a.switch) || !!grp;
  // what the card itself honours (cards.js): tap / hold, the template texts, and custom action buttons on the bottom line.
  // Media, climate, cover and appliance cards have their own button row, so they get no custom actions
  const hasPress = ["light", "switch", "fan", "binary_sensor", "lock", "cover", "climate", "media_player", "sensor"].includes(dom) || appliance || !!grp;
  const hasTpl = ["light", "switch", "fan", "binary_sensor", "lock", "sensor"].includes(dom) || appliance;
  const hasActs = ["light", "switch", "fan", "binary_sensor", "lock", "sensor"].includes(dom) || !!grp;
  const builtin = isBuiltin(id), inst = id.startsWith("tpl:"), once = id.startsWith("tpl:once:"), tc = once ? cur.once : inst ? templateOf(p, id) : null;   // a panel card / a template instance: settings only
  const askList = once ? ["state", "label", "visible"] : (tc?.ask || []);                                   // a one-time template edits all its texts here
  // live preview: the real card, rendered with the draft (cardCfg reads p._preview while it renders; a group or graph card reads the definition draft gd too)
  const pageKey = p.room?.id || "home";
  let preview = null;
  const editing = !adding && pop.editing, side = !!(adding || editing) && inSide(p), loose = side && isLoose(p, pop);   // editing: what you change is in the draft at once (addpanel.js)
  if (!side || loose) {
  p._preview = { id, draft, gd, tpl: previewTemplates(p, id, draft) };
  const home = p.home, gh = draft._g?.home, sts = p.hass.states; if (id === "waste" && gh) p.home = { ...home, waste: wasteList(p.hass, { ...p.config.home, ...gh }) };   // the sensors as chosen here, not saved yet
  if (id === "energy" && gh?.energy) { const en = gh.energy; p._preview.energy = en; p.home = { ...home, energy: { power: sts[en.power], today: sts[en.today], returned: sts[en.returned], gas: sts[en.gas] } }; }
  // the card on this page, else in any room, else wherever it lives (the home page, or an entity card built on the spot)
  try { preview = (p.pageCards(pageKey).find(c => c.key === id) || p.rooms.flatMap(r => p.roomCards(r, true)).find(c => c.key === id) || addedCard(p, id, pageKey) || homeCards(p, p.home, true).find(c => c.key === id))?.tpl || null; } catch (e) { preview = null; } finally { p._preview = null; p.home = home; }
  if (adding && gd) { p._preview = { id, draft, gd, tpl: {} }; try { preview = (grp ? groupCard(p, gd) : graphCard(p, gd)) || null; } catch (e) { preview = null; } finally { p._preview = null; } }   // not stored yet, so not on any page
  }
  const changed = Object.keys(draft).filter(k => draft[k] !== undefined && k !== "noAppliance" && k !== "_g").length;
  const gkey = globalKeyOf(p, id, pop);   // the panel-wide settings only this card uses (weather sources, scenes …)
  const sh = (lbl, cnt) => html`<div class="sh">${lbl}${cnt ? html`<span class="cnt">${cnt}</span>` : nothing}</div>`;
  const row = (lbl, ctrl, sub) => html`<div class="f"><span>${lbl}${sub ? html`<small>${sub}</small>` : nothing}</span>${ctrl}</div>`;
  /** pill choice; `def` is what applies when nothing is chosen (built in, or Card defaults) and picking it stores nothing */
  const seg = (key, opts, def) => html`<div class="seg">${opts.map(o => html`<button class=${(draft[key] ?? def) === o.v ? "on" : ""} @click=${() => upd({ [key]: o.v === def ? undefined : o.v })}>${o.icon ? html`<ha-icon icon=${o.icon}></ha-icon>` : nothing}${o.l}${o.v === def ? html`<sup>${t("std")}</sup>` : nothing}</button>`)}</div>`;
  const opt = (key, lbl, sub) => row(lbl, html`<input type="checkbox" .checked=${!draft[key]} @change=${e => upd({ [key]: e.target.checked ? undefined : true })}>`, sub);
  // template fields update the preview while you type (after a short pause, reading the field's text at that moment so
  // nothing typed in between is lost); other fields when you leave them
  const live = (key, el) => { clearTimeout(p._tplTyping); p._tplTyping = setTimeout(() => { if (el.isConnected && (el.value || undefined) !== draft[key]) upd({ [key]: el.value || undefined }); }, 450); };
  const inp = (key, ph) => html`<input type="text" .value=${draft[key] || ""} placeholder=${ph} @input=${key.startsWith("tpl") ? e => live(key, e.target) : null} @change=${e => { clearTimeout(p._tplTyping); upd({ [key]: e.target.value || undefined }); }}>`;
  const PRESS = { toggle: t("schakelen"), popup: t("details openen"), more: t("Home Assistant-dialoog"), none: t("niets") };
  const tapDef = grp ? "popup" : defs.tap || (canToggle && !(appliance && pop.a.op) ? "toggle" : "popup"), holdDef = defs.hold || "popup";   // a group's tap opens its list unless told to toggle all
  const caps = dom === "light" ? lightCaps(st) : gkind === "light" ? groupCaps(gm) : null;
  // bottom line: "" is the automatic choice where the card has one (climate, plug); lights fall back to steps when dimmable
  const bottomOpts = dom === "light" ? [{ v: "none", l: t("niets") }, ...(caps.dim ? [{ v: "steps", l: t("helderheid-stappen") }] : []), ...(caps.rgb || caps.ct ? [{ v: "colors", l: t("kleuren") }] : []), { v: "today", l: t("vandaag aan (uren)") }]
    : gkind === "light" && (caps.dim || caps.rgb || caps.ct) ? [{ v: "none", l: t("niets") }, ...(caps.dim ? [{ v: "steps", l: t("helderheid-stappen") }] : []), ...(caps.rgb || caps.ct ? [{ v: "colors", l: t("kleuren") }] : [])]
    : dom === "binary_sensor" ? [{ v: "", l: t("niets") }, { v: "today", l: t("vandaag (uren)") }, { v: "graph", l: t("grafiek (aan/uit-lijn)") }]
    : dom === "climate" ? [{ v: "", l: t("automatisch (vocht of preset)") }, { v: "heating", l: t("vandaag verwarmd") }, { v: "outside", l: t("buitentemperatuur") }, { v: "none", l: t("niets") }]
    : appliance && pop.a.power && !pop.a.op ? [{ v: "", l: t("vermogenslijn") }, { v: "timer", l: t("timer (15 / 30 / 60 min)") }, { v: "cost", l: t("kosten") }, { v: "bars", l: t("verbruik per uur") }, { v: "none", l: t("niets") }] : null;
  const bottomDef = dom === "light" ? (defs.bottom || (caps.dim ? "steps" : "none")) : gkind === "light" ? "none" : (defs.bottom || "");
  const bottom = draft.bottom ?? bottomDef;
  // action buttons: one row each, the row being edited (pop.act) opens
  const acts = draft.actions || [], setActs = list => upd({ actions: list.length ? list : undefined });
  const setA = (i, patch) => setActs(acts.map((a, k) => k === i ? { ...a, ...patch } : a));
  const jsonOk = s => { if (!s) return true; try { JSON.parse(s); return true; } catch { return false; } };
  const tplCount = ["tplState", "tplSub", "tplFoot", "tplVisible", "visEntity"].filter(k => draft[k]).length, visMode = pop.visMode || (draft.tplVisible ? "tpl" : "simple");
  const battery = batteryOf(p, pop.e || { id, reg: p.hass.entities?.[id] });
  // adding: where the card goes (an entity from another room, or moving it in Home Assistant), and what Add still needs
  const placeGrp = () => {
    const a = adding, home = a.page === "home", where = home ? t("Startpagina") : (p.rooms.find(r => r.id === a.page)?.name || a.page), otherName = a.other ? (p.rooms.find(r => r.id === a.other)?.name || a.other) : null;
    const set = patch => p.openPopup({ ...pop, adding: { ...a, ...patch } }), canHa = !home && canEdit(p) && !a.same && !builtin && !inst && !!p.hass.entities?.[id];   // only an entity has a room in Home Assistant, and only one with a registry entry (a YAML template sensor can do without)
    if (!canHa && !a.other) return nothing;
    return html`<div class="grp">${side ? nothing : sh(t("Plaatsen"))}
      ${canHa ? row(t("Waar"), html`<div class="seg">${[["hacasa", t("Alleen in HaCasa")], ["ha", t("Ruimte in Home Assistant wijzigen")]].map(([v, l]) => html`<button class=${a.place === v ? "on" : ""} @click=${() => set({ place: v })}>${l}</button>`)}</div>`,
        a.place === "ha" ? t("Verplaatst de entiteit naar {room} — ook in andere dashboards, automatiseringen en spraakassistenten.", { room: where }) : otherName ? t("De kaart komt in {room}. In Home Assistant blijft de entiteit in {other}.", { room: where, other: otherName }) : t("De kaart komt in {room}; in Home Assistant verandert niets.", { room: where })) : nothing}
      ${a.other && a.place !== "ha" ? row(t("Verbergen in {room}", { room: otherName }), html`<input type="checkbox" .checked=${!!a.hideOther} @change=${e => set({ hideOther: e.target.checked || undefined })}>`, t("anders staat hij in beide")) : nothing}
    </div>`;
  };
  const needsEnt = inst && !once && /\$entity(?!\w)/.test([tc?.state, tc?.label, tc?.visible, tc?.data, tc?.path].join(" "));
  /** a panel card that would stay away from the page without its sensors */
  const needsSensor = () => { const g = draft._g?.home, en = g?.energy, has = x => !!p.hass.states[x];
    return id === "energy" ? !(en ? has(en.power) || has(en.solar) : energyReady(p))
      : id === "waste" ? !(g ? wasteList(p.hass, { ...p.config.home, ...g }) : p.home.waste).length : id === "ev" ? !evReady(p) && !draft.battery : id === "garden" ? !gardenReady(p) && !draft.zones?.length : false; };
  const addWhy = !adding ? "" : grp && !(gd.name && gd.members?.length) ? t("Geef de groep een naam en kies de onderdelen") : grf && !gd.entity ? t("Kies een sensor") : needsEnt && !draft.fields?.entity ? t("Kies een entiteit") : needsSensor() ? (id === "garden" ? t("Kies een entiteit") : t("Kies een sensor")) : "";
  const addNow = async () => {
    if (addWhy || p.notLoaded()) return;
    if (side) return commitAdd(p, { id, draft, gd, adding });
    const a = acts.filter(x => x && x.label && x.service), { _g, ...rest } = draft, cfg = { ...rest, actions: a.length ? a : undefined }, has = Object.values(cfg).some(v => v !== undefined);
    if (_g) await p.saveGlobal(_g);
    if (adding.unhide) { await p.setHidden(adding.page, id, false); if (has) await p.saveCardSettings(id, cfg); }
    else if (made) { await p.saveUser({ [made]: [...(p.userConfig?.[made] || p.config[made] || []), { ...gd, room: adding.page }] }); if (has) await p.saveCardSettings(id, cfg); }
    else await addKey(p, adding.page, id, { cardCfg: has ? cfg : null, haArea: adding.place === "ha" && adding.page !== "home", hideIn: adding.hideOther && adding.place !== "ha" ? adding.other : null, configure: false });
    p.popup = null; p.showToast(t("Kaart toegevoegd"), 2500, "ok");
  };
  // the less used ones: in the side panel they sit under "More options"
  const rShow = builtin || inst ? nothing : row(t("Tonen"), html`<div class="chips">${[["hideName", t("Naam")], ...(dom === "climate" ? [] : [["hideSub", t("Ondertitel")]]), ["hideState", t("Staat in de hoek")]].map(([k, l]) => html`<button class=${!draft[k] ? "on" : ""} @click=${() => upd({ [k]: draft[k] ? undefined : true })}>${l}</button>`)}${battery ? html`<button class=${draft.showBattery ? "on" : ""} @click=${() => upd({ showBattery: draft.showBattery ? undefined : true })}>${t("Batterij")}</button>` : nothing}</div>`);
  const rShowOn = row(t("Tonen op"), seg("showOn", [{ v: "all", l: t("overal"), icon: "mdi:devices" }, { v: "phone", l: t("telefoon"), icon: "mdi:cellphone" }, { v: "desktop", l: t("tablet en computer"), icon: "mdi:monitor" }], "all"), t("telefoon = de telefoonweergave, tot 900 pixels breed"));
  const rColor = dom === "light" ? opt("noColor", t("Kleur tonen"), t("kaart kleurt mee met de lamp")) : nothing;
  const rNight = p.config.situations && p.config.nightDim !== false ? row(t("’s Nachts"), seg("night", [{ v: "show", l: t("tonen"), icon: "mdi:weather-night" }, { v: "hide", l: t("verbergen"), icon: "mdi:eye-off-outline" }], nightDefault(id) ? "show" : "hide"), t("op de startpagina, als die ’s nachts gedimd is")) : nothing;
  // "More options" folds the less used ones. Changing a card: open when one of them is set, or when there is nothing else
  const extra = ["hideName", "hideSub", "hideState", "showBattery", "showOn", "night", "noColor", "tap", "hold", "confirm", "measureOnly", "tplState", "tplSub", "tplFoot", "tplVisible", "visEntity"].some(k => draft[k]) || acts.length > 0;
  const noteOnly = builtin && !gd && !gkey && !["ev", "garden", "todo", "people"].includes(id) && !isAgenda(id), more = pop.more ?? (!!editing && (extra || noteOnly || !!p._cfgMore));
  if (side) p._addBtn = { ok: !addWhy, go: addNow, why: addWhy, none: !!adding && needsSensor() };   // none: no card to see yet
  return html`<div class=${side ? "popup pinline sadd" : "fwrap"}>
    ${side && !loose ? nothing : html`<div class=${loose ? "pv loose" : "pv"}>
      <div class="ey">${t("Voorbeeld")}<span>${t("live")}</span></div>
      <div class="pvc">${preview || html`<div class="sub">${t("Geen voorbeeld voor deze kaart")}</div>`}</div>
      ${hasPress ? html`<div class="tip">${t("Tikken")}: <b>${PRESS[draft.tap || tapDef]}</b> · ${t("Vasthouden")}: <b>${PRESS[draft.hold || holdDef]}</b></div>` : nothing}
      ${loose ? nothing : html`<div class="prow"><span>${t("Afwijkend van Kaartstandaarden")}</span><b>${changed}</b></div>`}
    </div>`}
    <div class="form">
      ${adding && !gd && !inst && !side ? placeGrp() : nothing}
      <div class="grp">${side ? nothing : sh(t("Weergave"))}
        ${noteOnly ? row(t("Kaart van het paneel"), html`<span class="note">${t("Naam en inhoud volgen de instellingen van het paneel; hieronder kun je de kaart op voorwaarde verbergen.")}</span>`) : nothing}
        ${builtin ? panelCardFields(p, id, draft, upd, row) : nothing}
        ${gkey ? globalCardFields(p, gkey, draft, upd, row) : nothing}
        ${grp ? html`${row(t("Naam"), html`<div class="two"><input type="text" .value=${gd.name || ""} @change=${e => gupd({ name: e.target.value || undefined })}>${iconInput(p, gd.icon, v => gupd({ icon: v }), "mdi:shape-outline")}</div>`)}
          ${row(t("Soort"), html`<div class="seg">${[["light", t("Lampen")], ["plug", t("Stekkers & schakelaars")]].map(([v, l]) => html`<button class=${gkind === v ? "on" : ""} @click=${() => gupd({ kind: v, members: (gd.members || []).filter(x => x.startsWith("light.") === (v === "light")) })}>${l}</button>`)}</div>`, gkind === "light" ? t("helderheid-stappen of kleuren onderaan, zoals op een lampkaart") : t("schakelaars, stekkers en ventilatoren"))}
          ${row(t("Stijl"), html`<div class="seg">${[["tiles", t("tegels (tikken schakelt)")], ["list", t("lijst")], ["count", t("teller")]].map(([v, l]) => html`<button class=${(gd.style || "tiles") === v ? "on" : ""} @click=${() => gupd({ style: v })}>${l}</button>`)}</div>`)}
          ${(gd.style || "tiles") === "tiles" ? row(t("Tegelgrootte"), html`<div class="seg">${[["s", "S"], ["m", "M"], ["l", "L"]].map(([v, l]) => html`<button class=${(gd.size || "s") === v ? "on" : ""} @click=${() => gupd({ size: v === "s" ? undefined : v })}>${l}</button>`)}</div>`, t("S: vijf naast elkaar, M: drie, L: twee; meer schuift opzij")) : nothing}
          ${row(t("Onderdelen"), html`<div class="chips">${groupCandidates(p, gkind).map(c => html`<button class=${(gd.members || []).includes(c.id) ? "on" : ""} @click=${() => gupd({ members: (gd.members || []).includes(c.id) ? gd.members.filter(x => x !== c.id) : [...(gd.members || []), c.id] })}>${c.name}</button>`)}</div>`, t("{n} gekozen", { n: (gd.members || []).length }))}` : nothing}
        ${grf ? html`${row(t("Sensor"), html`<input type="text" list="hcn-numeric" .value=${gd.entity || ""} placeholder="sensor.x" @change=${e => gupd({ entity: e.target.value || undefined })}><datalist id="hcn-numeric">${options(numericIds(p.hass))}</datalist>`)}
          ${row(t("Naam"), html`<input type="text" .value=${gd.name || ""} placeholder=${p.hass.states[gd.entity]?.attributes.friendly_name || ""} @change=${e => gupd({ name: e.target.value || undefined })}>`, t("leeg = naam van de sensor"))}
          ${row(t("Periode"), html`<div class="seg">${GRAPH_HOURS.map(n => html`<button class=${(+gd.hours || 24) === n ? "on" : ""} @click=${() => gupd({ hours: n })}>${hoursLabel(n)}</button>`)}</div>`)}` : nothing}
        ${!builtin || isAgenda(id) || ["ev", "garden", "todo", "planes"].includes(id) ? row(t("Naam"), html`<div class="two">${inp("name", inst ? (tc?.name || "") : st?.attributes.friendly_name || (id.startsWith("device:") ? deviceName(p.hass, id.slice(7)) : ""))}${iconInput(p, draft.icon, v => upd({ icon: v }), inst ? (tc?.icon || "mdi:code-braces") : (st?.attributes.icon || "mdi:lightbulb-outline"))}</div>`, inst ? t("leeg = zoals in de template") : t("leeg = naam en icoon uit Home Assistant")) : nothing}
        ${inst ? html`${row(t("Entiteit"), html`<input type="text" list="hcn-entities" .value=${draft.fields?.entity || ""} placeholder="sensor.x" @change=${e => upd({ fields: { ...(draft.fields || {}), entity: e.target.value || undefined } })}>`, t("voor $entity in de templates, details (vasthouden) en schakelen"))}
          ${TPL_ASK.filter(([k]) => askList.includes(k)).map(([k, l]) => row(t(l), html`<input type="text" .value=${draft.fields?.[k] || ""} placeholder=${tc?.[k] || ""} @change=${e => upd({ fields: { ...(draft.fields || {}), [k]: e.target.value || undefined } })}>`, once ? t("Jinja, live gerenderd") : t("door de template gevraagd")))}` : nothing}
        ${dom === "binary_sensor" ? row(t("Soort"), seg("kind", [{ v: "door", l: t("Deur"), icon: "mdi:door" }, { v: "window", l: t("Raam"), icon: "mdi:window-closed-variant" }, { v: "motion", l: t("Beweging"), icon: "mdi:motion-sensor" }, { v: "binary", l: t("Algemeen"), icon: "mdi:checkbox-blank-circle-outline" }], pop.kind || "binary"), side ? "" : t("bepaalt icoon en teksten; zichtbaar na opslaan")) : nothing}
        ${side ? nothing : rShow}
        ${side ? nothing : rShowOn}
        ${bottomOpts ? row(t("Onderaan"), seg("bottom", bottomOpts, bottomDef), dom === "climate" ? t("naast de doeltemperatuur; op telefoons alleen dit") : t("wat de kaart onderaan toont")) : nothing}
        ${(dom === "light" || dom === "binary_sensor") && bottom === "today" ? row(t("Weergave"), seg("todayStyle", [{ v: "", l: t("balkjes per uur") }, { v: "text", l: t("tekst") }], "")) : nothing}
        ${(dom === "light" || gkind === "light") && bottom === "colors" && caps.rgb ? row(t("Kleuren"), html`<input type="text" .value=${(draft.colors || []).join(", ")} placeholder=${COLOR_EXAMPLE} @change=${e => { const l = e.target.value.split(",").map(x => x.trim()).filter(x => /^#[0-9a-f]{6}$/i.test(x)); upd({ colors: l.length ? l : undefined }); }}>`, t("hex-kleuren, gescheiden door komma's")) : nothing}
        ${side ? nothing : rColor}
        ${side ? nothing : rNight}
        ${dom === "cover" && (p.hass.states[id]?.attributes?.supported_features & 4) ? row(t("Bediening"), seg("coverCtl", [{ v: "", l: t("Beide") }, { v: "buttons", l: t("Knoppen") }, { v: "slider", l: t("Schuifregelaar") }], ""), t("knoppen: omhoog, stop en omlaag onderaan; schuifregelaar: de positie aan de rand")) : nothing}
        ${dom === "media_player" ? opt("noArt", t("Albumhoes tonen"), t("als achtergrond tijdens afspelen")) : nothing}
        ${dom === "media_player" ? row(t("Gekoppelde speler"), select(p.hass, "media_player", draft.link, v => upd({ link: v || undefined }), { empty: t("automatisch"), filter: s => s.entity_id !== id }), t("titel en hoes van deze speler, bijv. de Chromecast van dezelfde tv")) : nothing}
        ${dom === "media_player" ? opt("noIdleArt", t("Achtergrond bij stilstand"), t("de animatie uit HaCasa instellingen")) : nothing}
        ${dom === "media_player" ? row(t("Bronknop"), seg("sourceBtn", [{ v: "auto", l: t("automatisch") }, { v: "on", l: t("aan") }, { v: "off", l: t("uit") }], "auto"), t("kies een bron vanaf de kaart; automatisch = bij spelers zonder aan/uit, zoals Sonos")) : nothing}
        ${dom === "climate" ? html`
          ${opt("noMode", t("Modus-knoppen"), t("modi op de basiskaart"))}
          ${st?.attributes.hvac_modes?.length ? row(t("Zichtbare modi"), html`<div class="seg climate-mode-settings">
            ${st.attributes.hvac_modes.map(mode => {
              const hidden = draft.hiddenClimateModes || [];
              const visible = !hidden.includes(mode);
              return html`<button class=${visible ? "on" : ""} aria-pressed=${visible} @click=${() => {
                const next = visible ? [...hidden, mode] : hidden.filter(value => value !== mode);
                upd({ hiddenClimateModes: next.length ? next : undefined });
              }}>${climateModeLabel(mode)}</button>`;
            })}
          </div>`, t("tik op een modus om die op de basiskaart te tonen of te verbergen")) : nothing}
          ${row(t("Ruimtetemperatuur"), select(p.hass, "sensor", draft.roomTemperatureSensor, v => upd({ roomTemperatureSensor: v || undefined }), {
            empty: t("Temperatuur van de airco"),
            filter: s => s.entity_id === draft.roomTemperatureSensor || s.attributes.device_class === "temperature" || ["°C", "°F"].includes(s.attributes.unit_of_measurement),
          }), t("meetwaarde op de kaart en in de popup"))}
        ` : nothing}
        ${dom === "camera" ? row(t("Live beeld"), html`<input type="checkbox" .checked=${!!draft.live} @change=${e => upd({ live: e.target.checked || undefined })}>`, t("stream op de kaart i.p.v. een foto elke 10 s")) : nothing}
        ${dom === "switch" ? row(t("Vermogenssensor"), select(p.hass, "sensor", draft.power, v => upd({ power: v || undefined }), { empty: t("automatisch (zelfde apparaat)"), filter: s => s.attributes.unit_of_measurement === "W" }), t("maakt er een stekkerkaart van (watt, verbruik, timer)")) : nothing}
        ${!adding && dom === "switch" && (applianceCapable(p, id) || draft.power) ? row(t("Apparaatfuncties"), html`<input type="checkbox" .checked=${!cur.noAppliance} @change=${e => p.setApplianceMode(id, e.target.checked)}>`, t("bezig / klaar op basis van het vermogen")) : nothing}
        ${appliance && !adding ? row(t("Apparaatfuncties"), html`<input type="checkbox" .checked=${!pop.a.plain} @change=${e => p.setApplianceMode(pop.a.key, e.target.checked)}>`, pop.a.op ? t("bezig / klaar volgens het apparaat zelf") : t("bezig / klaar op basis van het vermogen")) : nothing}
        ${appliance && pop.a.power ? row(t("Drempel (W)"), html`<input type="number" .value=${String(draft.threshold ?? 5)} @change=${e => upd({ threshold: e.target.value === "" || +e.target.value === 5 ? undefined : +e.target.value })}>`, t("boven = bezig")) : nothing}
      </div>
      ${side ? html`${adding ? html`<div class="grp">${placeRow(p, pop, row)}</div>${!gd && !inst ? placeGrp() : nothing}` : nothing}
        <button class="morebtn" aria-expanded=${more ? "true" : "false"} @click=${() => { if (editing) p._cfgMore = !more; p.openPopup({ ...pop, more: !more }); }}><span>${t("Meer opties")}<small>${hasPress ? t("wat een tik doet, actieknoppen, wanneer hij zichtbaar is") : t("wanneer hij zichtbaar is")}</small></span><ha-icon icon=${more ? "mdi:chevron-up" : "mdi:chevron-down"}></ha-icon></button>` : nothing}
      ${side && !more ? nothing : html`
      ${side ? html`<div class="grp">${rShow}${rShowOn}${rColor}${rNight}</div>` : nothing}
      ${hasPress ? html`<div class="grp">${sh(t("Gedrag"))}
        ${row(t("Tikken"), seg("tap", [...(canToggle ? [{ v: "toggle", l: t("schakelen") }] : []), { v: "popup", l: t("details openen") }, { v: "more", l: t("Home Assistant-dialoog") }, { v: "none", l: t("niets") }], tapDef))}
        ${dom === "switch" || (appliance && pop.a.switch) ? row(t("Alleen meten"), html`<input type="checkbox" .checked=${!!draft.measureOnly} @change=${e => upd({ measureOnly: e.target.checked || undefined })}>`, t("geen schakelknop en de kaart schakelt nooit, voor bijv. een koelkast")) : nothing}
        ${canToggle ? row(t("Eerst bevestigen"), html`<input type="checkbox" .checked=${!!draft.confirm} @change=${e => upd({ confirm: e.target.checked || undefined })}>`, t("vraagt het na voordat de kaart schakelt")) : nothing}
        ${canToggle && draft.confirm ? row(t("Vraag"), inp("confirmText", t("Weet je het zeker?")), t("optioneel, je eigen tekst in de bevestiging")) : nothing}
        ${row(t("Vasthouden"), seg("hold", [{ v: "popup", l: t("details openen") }, { v: "more", l: t("Home Assistant-dialoog") }, { v: "none", l: t("niets") }], holdDef))}
      </div>` : nothing}
      ${hasActs ? html`<div class="grp">${sh(t("Actieknoppen"), t("{n} van 3", { n: acts.length }))}
        ${acts.map((a, i) => pop.act === i ? html`<div class="act open"><div class="ed">
            <label>${t("Label")}<input type="text" .value=${a.label || ""} placeholder=${t("label")} @change=${e => setA(i, { label: e.target.value || undefined })}></label>
            <label>${t("Icoon")}${iconInput(p, a.icon, v => setA(i, { icon: v }), "mdi:gesture-tap-button")}</label>
            <label class="full">${t("Actie")}<input type="text" list="hcn-services" .value=${a.service || ""} placeholder="light.turn_on" @change=${e => setA(i, { service: e.target.value || undefined })}></label>
            <label class="full">${t("Gegevens (JSON)")}<i class=${jsonOk(a.data) ? "" : "bad"}>${a.data ? (jsonOk(a.data) ? t("geldig") : t("ongeldig")) : t("entity_id = deze kaart als je niets invult")}</i><input type="text" .value=${a.data || ""} placeholder='{"brightness_pct": 50}' @change=${e => setA(i, { data: e.target.value || undefined })}></label>
            <div class="modes n2 full"><button class="on" @click=${() => p.openPopup({ ...pop, act: null })}>${t("Klaar")}</button><button @click=${() => p.openPopup({ ...pop, act: null, draft: { ...draft, actions: acts.filter((_, k) => k !== i).length ? acts.filter((_, k) => k !== i) : undefined } })}>${t("Verwijderen")}</button></div>
          </div></div>`
        : html`<div class="act"><span class="bx">${a.icon ? anyIco(a.icon) : nothing}</span><div>${a.label || t("label")}<small>${a.service || "…"}${a.data ? ` · ${a.data}` : ""}</small></div><span class="ab"><button title=${t("Bewerken")} @click=${() => p.openPopup({ ...pop, act: i })}><ha-icon icon="mdi:pencil-outline"></ha-icon></button><button title=${t("Verwijderen")} @click=${() => setActs(acts.filter((_, k) => k !== i))}><ha-icon icon="mdi:trash-can-outline"></ha-icon></button></span></div>`)}
        ${acts.length < 3 ? html`<button class="addbtn" @click=${() => p.openPopup({ ...pop, draft: { ...draft, actions: [...acts, {}] }, act: acts.length })}>+ ${t("Actie toevoegen")}</button>` : nothing}
        <datalist id="hcn-services">${options(serviceNames(p.hass))}</datalist>
      </div>` : nothing}
      <div class="grp">${sh(t("Geavanceerd"))}
        <div class=${pop.adv ? "coll open" : "coll"} @click=${() => p.openPopup({ ...pop, adv: !pop.adv })}><ha-icon icon="mdi:code-braces"></ha-icon><div>${t("Templates (Jinja)")}<small>${hasTpl ? t("staat · ondertitel · onderaan · zichtbaar") : t("zichtbaar")} — ${tplCount ? t("{n} ingesteld", { n: tplCount }) : t("niets ingesteld")}</small></div><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></div>
        ${pop.adv ? html`
          ${hasTpl ? row(t("Staat (template)"), inp("tplState", "{{ states('sensor.x') }} W"), t("tekst in de hoek")) : nothing}
          ${hasTpl ? row(t("Ondertitel (template)"), inp("tplSub", "{{ relative_time(states.light.x.last_changed) }}")) : nothing}
          ${hasTpl ? row(t("Onderaan (template)"), inp("tplFoot", ""), t("vervangt de keuze hierboven")) : nothing}
          <div class="sh" style="margin-top:14px">${t("Zichtbaar")}</div>
          ${condFields(draft, upd, visMode, (v, ch) => p.openPopup({ ...pop, visMode: v, draft: { ...draft, ...ch } }), row, t("een verborgen kaart vind je terug in de bewerkmodus"))}` : nothing}
      </div>`}
      ${editing && side && Object.keys(cur).some(k => cur[k] !== undefined && !["once", "fields", "noAppliance"].includes(k)) ? html`<div class="pgreset"><button @click=${() => resetCard(p, pop, cur)}><ha-icon icon="mdi:restore"></ha-icon>${t("Deze kaart herstellen")}</button></div>` : nothing}
      <datalist id="hcn-entities">${options(entityIds(p.hass))}</datalist>
    </div>
  </div>
  ${side ? nothing : html`<div class="foot"><div class="modes n2">
    ${adding ? html`<button class="on" ?disabled=${!!addWhy} @click=${addNow}>${t("Toevoegen")}</button><button @click=${() => p.openPopup(adding.back)}>${t("Terug")}</button>` : html`
    <button class="on" @click=${async () => { const a = acts.filter(x => x && x.label && x.service), { _g, ...rest } = draft; await saveMade(); if (_g) await p.saveGlobal(_g); p.saveCardSettings(id, { ...rest, actions: a.length ? a : undefined }); }}>${p._studioLive ? t("Klaar") : t("Opslaan")}</button>
    <button @click=${() => { if (confirm(t("Weet je het zeker?"))) p.saveCardSettings(id, null); }}>${t("Herstel")}</button>`}
  </div>${addWhy ? html`<div class="fnote">${addWhy}</div>` : nothing}</div>`}`;
}

/** Home Assistant's <ha-camera-stream>, true once it is there. HA loads it with its picture cards, so ask for one and render again when it arrives. */
let camAsk = null;
function haCamPlayer(p) {
  if (customElements.get("ha-camera-stream")) return true;
  if (!camAsk && window.loadCardHelpers) camAsk = window.loadCardHelpers().then(h => { h.createCardElement({ type: "picture-entity", entity: "camera.hacasa", camera_view: "live" }); return Promise.race([customElements.whenDefined("ha-camera-stream"), new Promise((_, no) => setTimeout(no, 8000))]); }).then(() => p.requestUpdate()).catch(() => {});
  return false;
}

/** what the More menu offers: edit this page, the overview pages, the user's own links, Home Assistant and settings (popup and phone drawer) */
export const moreItems = p => [
  ...(canEdit(p) && p.page === "sensoren" ? [{ label: t("Sensoren bewerken"), sub: t("sensoren toevoegen of verbergen"), icon: "mdi:pencil-outline", wide: true, action: () => p.openPopup({ type: "sensorPageSettings" }) }] : []),
  ...(canEdit(p) && !p.page && !p.settings ? [{ label: p.room ? t("Kamer bewerken") : t("Startpagina bewerken"), sub: t("kaarten toevoegen, verbergen en ordenen"), icon: "mdi:pencil-outline", wide: true, action: () => p.startEdit(p.room?.id || "home") }] : []), ...Object.entries(PAGES).filter(([k]) => !libHidden(p, k)).map(([k, v]) => ({ key: k, label: t(v.label), sub: t(v.sub), icon: v.icon, path: "__" + k + "__" })), ...(p.config.more || []), { label: t("Home Assistant"), sub: t("Instellingen"), icon: "mdi:cog-outline", path: "/config" }, { label: t("Profiel"), sub: t("gebruiker en thema"), icon: "mdi:account-circle-outline", path: "/profile" }, { key: "settings", label: t("HaCasa instellingen"), sub: t("kamers, kaarten, foto's"), icon: "mdi:tune", path: "__settings__" }];

const ONE_ENTITY = ["switch", "fan", "lock", "vacuum", "humidifier", "cover", "climate", "sensor"];
export function renderPopup(p, pop) {
  CUR = { p, pop };
  const hass = p.hass, home = p.home, roomName = pop.room?.name || p.room?.name || t("Thuis");   // pop.room: opened from a page outside the room (security page)
  // these read the entity's state straight away: when it is gone from Home Assistant (device removed, integration reloading) the popup
  // says so instead of throwing, which closed it with no explanation; the card form (⋯) still opens, to hide or reset the card
  const gone = ONE_ENTITY.includes(pop.type) && !pop.form && (id => id && !hass.states[id])(pop.type === "climate" ? pop.s?.entity_id : pop.e?.id);
  if (gone) return wrap(roomName, pop.e ? label(p, pop.e) : pop.s?.attributes?.friendly_name || pop.s?.entity_id, t("Onbereikbaar"), nothing);
  switch (pop.type) {
    case "light": {
      const s = hass.states[pop.e.id] || pop.e.state, on = isOn(s), un = unavailable(s);
      const pct = on ? Math.round((s.attributes.brightness || 255) / 2.55) : 0;
      const kelvin = s.attributes.color_temp_kelvin, kmin = s.attributes.min_color_temp_kelvin || 2000, kmax = s.attributes.max_color_temp_kelvin || 6500;
      const modesList = s.attributes.supported_color_modes || [];
      const dim = modesList.some(m => m !== "onoff"), ct = modesList.includes("color_temp"), color = modesList.some(m => ["hs", "rgb", "xy", "rgbw", "rgbww"].includes(m));
      const set = data => p.call("light", "turn_on", { entity_id: pop.e.id, ...data });
      const hs = s.attributes.hs_color || [0, 0], inColor = ["hs", "rgb", "xy", "rgbw", "rgbww"].includes(s.attributes.color_mode);
      const SW = [[t("Rood"), 0], [t("Oranje"), 30], [t("Geel"), 55], [t("Groen"), 120], [t("Blauw"), 225], [t("Paars"), 280], [t("Roze"), 330]];
      return wrap(roomName, label(p, pop.e), un ? t("Onbereikbaar") : on ? (dim ? `${t("Aan")} · ${pct}%` : t("Aan")) : t("Uit"), html`
        ${modes([{ label: on ? t("Uitschakelen") : t("Inschakelen"), on, go: () => p.call("light", "toggle", { entity_id: pop.e.id }) }], "n2")}
        ${dim ? range(t("Helderheid"), pct, v => set({ brightness_pct: v })) : nothing}
        ${color ? html`<div class="prow"><span>${t("Kleur")}</span><b>${inColor ? `${Math.round(hs[0])}°` : "–"}</b><input type="range" class="hue" min="0" max="360" .value=${String(Math.round(hs[0]))} @change=${e => set({ hs_color: [+e.target.value, Math.max(hs[1] || 0, 60)] })}></div>
          <div class="swatches">${SW.map(([n, h]) => html`<button title=${n} class=${inColor && Math.abs(hs[0] - h) < 12 ? "on" : ""} style=${hueSwatch(h)} @click=${() => set({ hs_color: [h, 100] })}></button>`)}<button title=${t("Wit")} class=${!inColor ? "on" : ""} style=${"background:" + WHITE_SWATCH} @click=${() => ct ? set({ color_temp_kelvin: 4000 }) : set({ hs_color: [0, 0] })}></button></div>
          ${range(t("Verzadiging"), Math.round(hs[1] || 0), v => set({ hs_color: [hs[0], v] }))}` : nothing}
        ${ct ? html`<div class="prow"><span>${t("Kleurtemperatuur")}</span><b>${kelvin ? kelvin + " K" : "–"}</b><input type="range" class="ct" min=${kmin} max=${kmax} .value=${String(kelvin || kmin)} @change=${e => set({ color_temp_kelvin: +e.target.value })}></div>` : nothing}
        ${ct ? modes([{ label: t("Warm"), on: !inColor && kelvin && kelvin < 3200, go: () => set({ color_temp_kelvin: Math.max(kmin, 2700) }) }, { label: t("Neutraal"), on: !inColor && kelvin >= 3200 && kelvin < 4800, go: () => set({ color_temp_kelvin: 4000 }) }, { label: t("Koel"), on: !inColor && kelvin >= 4800, go: () => set({ color_temp_kelvin: Math.min(kmax, 5500) }) }], "n3") : nothing}
        <ul>${li("mdi:history", on ? t("Aan sinds") : t("Uit sinds"), relTime(s.last_changed))}${s.attributes.brightness ? li("mdi:brightness-6", t("Helderheid"), `${pct}%`) : nothing}</ul>`);
    }
    case "strip": {
      const st = pop.st;
      return wrap(roomName, (p.config.cards || {})[st.id]?.name || (hass.devices?.[st.device]?.name_by_user || hass.devices?.[st.device]?.name || t("Stekkerdoos")), t("{n} van {m} aan", { n: st.switches.filter(e => isOn(hass.states[e.id])).length, m: st.switches.length }), html`
        ${modes([{ label: t("Alles aan"), go: () => p.call("switch", "turn_on", { entity_id: st.switches.map(e => e.id) }) }, { label: t("Alles uit"), go: () => p.call("switch", "turn_off", { entity_id: st.switches.map(e => e.id) }) }], "n2")}
        <ul>${st.switches.map(e => { const s = hass.states[e.id]; return li((p.config.cards || {})[e.id]?.icon || "mdi:power-socket-eu", label(p, e), isOn(s) ? t("Aan") : unavailable(s) ? t("Onbereikbaar") : t("Uit"), { on: isOn(s), sub: s?.attributes?.current_power_w ? `${s.attributes.current_power_w} W` : relTime(s?.last_changed), onclick: () => p.call("switch", "toggle", { entity_id: e.id }) }); })}</ul>`);
    }
    case "switch": {
      const s = hass.states[pop.e.id], on = isOn(s), d = pop.e.id.split(".")[0];
      return wrap(roomName, label(p, pop.e), on ? t("Aan") : t("Uit"), html`
        ${(go => go ? modes([{ label: on ? t("Uitschakelen") : t("Inschakelen"), on, go }], "n2") : nothing)(guardSwitch(p, [pop.e.id], label(p, pop.e), () => p.call(d === "input_boolean" ? "input_boolean" : d === "fan" ? "fan" : "switch", "toggle", { entity_id: pop.e.id })))}
        <ul>${li("mdi:history", on ? t("Aan sinds") : t("Uit sinds"), relTime(s.last_changed))}${s.attributes.current_power_w ? li("mdi:flash-outline", t("Verbruik"), `${s.attributes.current_power_w} W`) : nothing}</ul>`);
    }
    case "fan": {
      const s = hass.states[pop.e.id], on = isOn(s), pct = num(s.attributes.percentage), presets = s.attributes.preset_modes || [];
      const call = (svc, data = {}) => p.call("fan", svc, { entity_id: pop.e.id, ...data });
      return wrap(roomName, label(p, pop.e), on ? `${t("Aan")}${pct != null ? " · " + pct + "%" : ""}` : t("Uit"), html`
        ${modes([{ label: on ? t("Uitschakelen") : t("Inschakelen"), on, go: () => call("toggle") }], "n2")}
        ${pct != null ? range(t("Snelheid"), pct, v => call("set_percentage", { percentage: v })) : nothing}
        ${presets.length ? modes(presets.slice(0, 4).map(m => ({ label: m, on: s.attributes.preset_mode === m, go: () => call("set_preset_mode", { preset_mode: m }) })), presets.length < 4 ? "n" + presets.length : "") : nothing}
        <ul>${li("mdi:history", on ? t("Aan sinds") : t("Uit sinds"), relTime(s.last_changed))}${s.attributes.oscillating != null ? li("mdi:arrow-oscillating", t("Oscilleren"), s.attributes.oscillating ? t("Aan") : t("Uit"), { on: s.attributes.oscillating, onclick: () => call("oscillate", { oscillating: !s.attributes.oscillating }) }) : nothing}</ul>`);
    }
    case "lock": {
      const s = hass.states[pop.e.id], locked = s.state === "locked";
      const call = svc => p.call("lock", svc, { entity_id: pop.e.id });
      return wrap(roomName, label(p, pop.e), locked ? t("Vergrendeld") : s.state === "unlocked" ? t("Ontgrendeld") : s.state, html`
        ${modes([{ label: t("Vergrendelen"), on: locked, go: () => call("lock") }, { label: t("Ontgrendelen"), on: s.state === "unlocked", go: () => call("unlock") }], "n2")}
        <ul>${li("mdi:history", t("Laatst gewijzigd"), relTime(s.last_changed))}${s.attributes.changed_by ? li("mdi:account-outline", t("Door"), s.attributes.changed_by) : nothing}</ul>`);
    }
    case "vacuum": {
      const s = hass.states[pop.e.id], batt = num(s.attributes.battery_level), cleaning = s.state === "cleaning";
      const call = svc => p.call("vacuum", svc, { entity_id: pop.e.id });
      return wrap(roomName, label(p, pop.e), { cleaning: t("Aan het stofzuigen"), docked: t("In het dock"), idle: t("Klaar"), paused: t("Gepauzeerd"), returning: t("Keert terug"), error: t("Fout") }[s.state] || s.state, html`
        ${modes([{ label: cleaning ? t("Pauze") : t("Start"), on: cleaning, go: () => call(cleaning ? "pause" : "start") }, { label: t("Stop"), go: () => call("stop") }, { label: t("Dock"), go: () => call("return_to_base") }, { label: t("Zoek"), go: () => call("locate") }])}
        <ul>${batt != null ? li(batt < 20 ? "mdi:battery-20" : "mdi:battery", t("Batterij"), `${batt}%`) : nothing}${s.attributes.fan_speed ? li("mdi:fan", t("Zuigkracht"), s.attributes.fan_speed) : nothing}${li("mdi:history", t("Laatst gewijzigd"), relTime(s.last_changed))}</ul>`);
    }
    case "humidifier": {
      const s = hass.states[pop.e.id], on = isOn(s), target = num(s.attributes.humidity), cur = num(s.attributes.current_humidity), ms = s.attributes.available_modes || [];
      const call = (svc, data = {}) => p.call("humidifier", svc, { entity_id: pop.e.id, ...data });
      return wrap(roomName, label(p, pop.e), on ? t("Doel {n}%", { n: target ?? "?" }) : t("Uit"), t("Nu {v}", { v: (cur ?? "?") + "%" }), html`
        ${modes([{ label: on ? t("Uitschakelen") : t("Inschakelen"), on, go: () => call("toggle") }], "n2")}
        ${target != null ? range(t("Doelvochtigheid"), target, v => call("set_humidity", { humidity: v }), { min: s.attributes.min_humidity || 0, max: s.attributes.max_humidity || 100 }) : nothing}
        ${ms.length ? modes(ms.slice(0, 4).map(m => ({ label: m, on: s.attributes.mode === m, go: () => call("set_mode", { mode: m }) })), ms.length < 4 ? "n" + ms.length : "") : nothing}`);
    }
    case "media": return mediaPopup(p, pop, UI());
    case "cover": {
      const s = hass.states[pop.e.id], pos = num(s.attributes.current_position);
      const call = (svc, data = {}) => p.call("cover", svc, { entity_id: pop.e.id, ...data });
      return wrap(roomName, label(p, pop.e), coverText(s), html`
        ${modes([{ label: t("Open"), go: () => call("open_cover") }, { label: t("Stop"), go: () => call("stop_cover") }, { label: t("Dicht"), go: () => call("close_cover") }, { label: t("Half"), go: () => call("set_cover_position", { position: 50 }) }])}
        ${pos != null ? range(t("Positie"), pos, v => call("set_cover_position", { position: v })) : nothing}
        <ul>${li("mdi:history", t("Laatst bewogen"), relTime(s.last_changed))}</ul>`);
    }
    case "climate": {
      const s = hass.states[pop.s.entity_id];
      const title = cardCfg(p, pop.s.entity_id).name || s?.attributes.friendly_name || pop.s.attributes.friendly_name || t("Verwarming");
      if (unavailable(s)) return wrap(title, t("Onbereikbaar"), "", nothing);
      const call = (svc, data) => p.call("climate", svc, { entity_id: s.entity_id, ...data });
      const presets = s.attributes.preset_modes || [], rooms = p.rooms.filter(r => r.temp != null);   // every room's temperature, as before #271
      return wrap(title, "", "", html`
        ${climateCard(p, s, title, true)}
        ${airflowControls(p, s)}
        ${presets.length ? html`<div class="climate-options">
          <label>${t("Voorinstelling")}
            <select aria-label=${t("Voorinstelling")} @change=${e => call("set_preset_mode", { preset_mode: e.target.value })}>
              <option value="" disabled .selected=${!presets.includes(s.attributes.preset_mode)}>—</option>
              ${presets.map(m => html`<option value=${m} .selected=${s.attributes.preset_mode === m}>${m}</option>`)}
            </select></label>
        </div>` : nothing}
        ${rooms.length ? html`<ul>${rooms.map(r => li("mdi:thermometer", r.name, `${r.temp.toFixed(1)}°`, { svg: "heating", onclick: () => p.go(r) }))}</ul>` : nothing}`, "climate-popup");
    }
    case "sensor": {
      const s = hass.states[pop.e.id], on = isOn(s);
      const batt = (pop.room || p.room)?.ents.battery.find(b => b.reg.device_id && b.reg.device_id === pop.e.reg.device_id);
      if (pop.history === undefined) p.loadHistory(pop);
      return wrap(roomName, label(p, pop.e), pop.kind === "motion" ? (on ? t("Beweging") : t("Geen beweging")) : on ? t("Open") : t("Dicht"), html`
        <ul>${li("mdi:history", t("Laatst gewijzigd"), relTime(s.last_changed))}${batt ? li("mdi:battery", t("Batterij"), `${batt.state.state}%`) : nothing}</ul>
        <div class="prow" style="margin-top:18px"><span>${t("Laatste 24 uur")}</span><b>${pop.history?.filter?.(r => r.s === "on").length ?? "…"}×</b></div>
        ${pop.history === undefined || pop.history === null && !pop.loaded ? html`<div class="skel" aria-label=${t("Laden…")}><i class="tl"></i></div>` : timeline(pop.history, pop.kind)}`);
    }
    case "agenda": return agendaPopup(p, pop, UI());
    case "leaving": return leavingPopup(p, pop, UI());
    case "coversall": return coversPopup(p, pop, UI());
    case "mupl": return wrap(t("Muziek"), t("Aan playlist"), pop.item ? `${pop.item.name}${pop.item.artist ? " · " + pop.item.artist : ""}` : "", muPlaylists(p, pop.item));
    case "muspk": return wrap(t("Muziek"), t("Speakers"), t("tik op een speaker om daar af te spelen; met de schakel koppel je speakers aan elkaar"), muSpeakers(p));
    case "mlhelp": return wrap(t("Mediatheek"), t("Bronnen en integraties"), t("wat herkend wordt en wat je ervoor nodig hebt; een vinkje: nu gevonden"), mlibHelp(p), "wide");
    case "birthdays": return wrap(t("Verjaardagen"), (p.birthdayEvents || []).find(ev => ev.end > new Date())?.summary || t("Niets gepland"), "", html`
      <ul>${(p.birthdayEvents || []).filter(ev => ev.end > new Date()).map(ev => li("mdi:cake-variant-outline", ev.summary, eventDate(ev)))}</ul>`);
    case "appliance": {
      const a = pop.a, cfg = (p.config.cards || {})[a.id] || {}, thr = cfg.threshold ?? 5;
      const st = applianceState(hass, a, thr), sw = a.switch ? hass.states[a.switch.id] : null, title = cfg.name || (hass.devices?.[a.device]?.name_by_user || hass.devices?.[a.device]?.name || t("Apparaat"));
      if (a.op) {
        const left = end => { const m = Math.max(0, Math.round((end - Date.now()) / 60000)); return m >= 60 ? t("nog {h} u {m} min", { h: Math.floor(m / 60), m: m % 60 }) : t("nog {m} min", { m }); };
        const fmt = e => { const s = e && hass.states[e.id]; if (!s || unavailable(s)) return null; const v = hass.formatEntityState?.(s) ?? s.state;
          return v === s.state && /_program_/.test(v) ? v.split("_program_").pop().replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase()) : v; };   // untranslated "dishcare_dishwasher_program_auto_2" → "Auto 2"
        const prog = fmt(a.program), door = a.door ? hass.states[a.door.id]?.state : null, canStop = a.stop && ["running", "waiting"].includes(st.st) && hass.states[a.stop.id] && hass.states[a.stop.id].state !== "unavailable";   // a button's normal state is "unknown"
        const swGo = sw ? guardSwitch(p, [a.id, a.switch.id], title, () => p.call("switch", "toggle", { entity_id: a.switch.id })) : null;
        const btns = a.wd ? washDataButtons(p, a, st, title) : [...(swGo ? [{ label: sw.state === "on" ? t("Uitzetten") : t("Aanzetten"), on: sw.state === "on", go: swGo }] : []), ...(canStop ? [{ label: t("Programma stoppen"), go: () => p.call("button", "press", { entity_id: a.stop.id }) }] : [])];
        return wrap(roomName, title, st.label, html`
          ${btns.length ? modes(btns, "n2") : nothing}
          ${st.progress != null && ["running", "waiting"].includes(st.st) ? html`<div class="pbar" style="margin-top:14px;height:6px;border-radius:3px;background:var(--hc-fill-4);overflow:hidden"><i style="display:block;height:100%;width:${Math.max(0, Math.min(100, st.progress))}%;background:var(--hc-ink)"></i></div>` : nothing}
          <ul>${prog ? li("mdi:playlist-play", t("Programma"), prog, { onclick: () => p.moreInfo(a.program.id) }) : nothing}${st.progress != null && st.st !== "off" ? li("mdi:progress-clock", t("Voortgang"), `${Math.round(st.progress)}%`, { onclick: () => p.moreInfo(a.progress.id) }) : nothing}${st.end ? li("mdi:clock-end", t("Klaar om"), st.end.toLocaleTimeString(locale(), timeOpts()), { sub: left(st.end), onclick: () => p.moreInfo((a.finish || a.remain).id) }) : nothing}${st.doneAt ? li("mdi:check", t("Klaar sinds"), relTime(st.doneAt.toISOString())) : nothing}${door ? li("mdi:door", t("Deur"), door === "open" ? t("Open") : door === "locked" ? t("Vergrendeld") : t("Dicht"), { on: door === "open", onclick: () => p.moreInfo(a.door.id) }) : nothing}${(a.extra || []).map(x => { const s = hass.states[x.id]; return li("mdi:toggle-switch-outline", (s?.attributes.friendly_name || x.id).replace(title, "").trim() || x.id, isOn(s) ? t("Aan") : t("Uit"), { on: isOn(s), onclick: () => p.call("switch", "toggle", { entity_id: x.id }) }); })}${(a.flags || []).map(x => { const s = hass.states[x.id]; return li("mdi:information-variant", (s?.attributes.friendly_name || x.id).replace(title, "").trim() || x.id, unavailable(s) ? "–" : isOn(s) ? t("Aan") : t("Uit"), { on: isOn(s), onclick: () => p.moreInfo(x.id) }); })}${a.wd ? washDataRows(p, a, st, li) : nothing}${li("mdi:information-outline", t("Status"), fmt(a.op) || "–", { sub: relTime(hass.states[a.op.id]?.last_changed), onclick: () => p.moreInfo(a.op.id) })}</ul>`);
      }
      const ps = hass.states[a.power.id];
      return wrap(roomName, cfg.name || (hass.devices?.[a.device]?.name_by_user || hass.devices?.[a.device]?.name || t("Apparaat")), st.label, html`
        ${(go => go ? modes([{ label: sw.state === "on" ? t("Stekker uit") : t("Stekker aan"), on: sw.state === "on", go }], "n2") : nothing)(sw ? guardSwitch(p, [a.id, a.switch.id], cfg.name || (hass.devices?.[a.device]?.name_by_user || hass.devices?.[a.device]?.name || t("Apparaat")), () => p.call("switch", "toggle", { entity_id: a.switch.id })) : null)}
        <ul>${li("mdi:flash-outline", t("Vermogen nu"), st.power != null ? `${Math.round(st.power)} W` : "–", { onclick: () => p.moreInfo(a.power.id) })}${li("mdi:tune", t("Drempel"), `${thr} W`, { sub: t("aanpassen via ⋯") })}${st.doneAt ? li("mdi:check", t("Klaar sinds"), relTime(st.doneAt.toISOString())) : nothing}${ps ? li("mdi:history", t("Laatste meting"), relTime(ps.last_updated)) : nothing}</ul>
        <div class="sub" style="margin-top:12px">${t("Bezig zolang het vermogen boven de drempel ligt; daarna \"Klaar\" tot het apparaat weer start.")}</div>`);
    }
    case "alarm": {
      const s = home.alarm; if (!s) return nothing;
      const lbl = { disarmed: t("Uitgeschakeld"), armed_home: t("Thuis"), armed_away: t("Weg"), armed_night: t("Nacht"), armed_vacation: t("Vakantie"), arming: t("Inschakelen…"), pending: t("Wachten…"), triggered: t("ALARM") };
      const needsCode = svc => !!s.attributes.code_format && (svc === "alarm_disarm" || s.attributes.code_arm_required !== false);
      const call = svc => needsCode(svc) ? p.openPopup({ ...pop, pending: svc, code: "" }) : p.call("alarm_control_panel", svc, { entity_id: s.entity_id });
      const blockers = [...home.doorsOpen, ...home.windowsOpen];
      return wrap(t("Alarm"), lbl[s.state] || s.state, s.attributes.changed_by ? t("Laatst gewijzigd door {by}, {t}", { by: s.attributes.changed_by, t: relTime(s.last_changed) }) : relTime(s.last_changed), pop.pending ? keypad(p, pop) : html`
        ${modes([{ label: t("Uit"), on: s.state === "disarmed", go: () => call("alarm_disarm") }, { label: t("Thuis"), on: s.state === "armed_home", go: () => call("alarm_arm_home") }, { label: t("Weg"), on: s.state === "armed_away", go: () => call("alarm_arm_away") }, { label: t("Nacht"), on: s.state === "armed_night", go: () => call("alarm_arm_night") }])}
        ${blockers.length ? html`<ul>${blockers.map(e => li("mdi:door-open", name(hass, e), t("Open"), { sub: e.room?.name, svg: "door" }))}</ul>` : nothing}`);
    }
    case "attention":
      { const items = attFilter(p, home.attention);
      return wrap(t("Aandacht"), `${items.length} ${items.length === 1 ? t("melding") : t("meldingen")}`, t("Apparaten, batterijen en automatiseringen"), html`
        <div class="modes att">${ATT_FILTERS.map(([k, l]) => { const n = attFilter({ attFilter: k }, home.attention).length; return html`<button class=${(p.attFilter || "all") === k ? "on" : ""} @click=${() => { p.attFilter = k; }}>${t(l)}${n ? html`<b class="cnt">${n}</b>` : nothing}</button>`; })}</div>
        <ul>${items.map(a => li(a.icon, a.name, a.kind === "battery" ? `${a.value}%` : a.kind === "unavailable" ? t("Offline") : a.kind === "notification" ? t("Sluiten") : a.kind === "update" ? t("Installeren") : t("Fout"), { sub: a.kind === "notification" ? `${a.text} · ${relTime(a.since)}` : a.kind === "update" ? a.text : `${a.room ? a.room.name + " · " : ""}${a.since ? relTime(a.since) : a.text}`, onclick: a.kind === "notification" ? () => p.call("persistent_notification", "dismiss", { notification_id: a.id }) : a.kind === "update" ? () => { const u = pendingUpdates(hass).find(x => x.id === a.id); if (u) installUpdate(p, u); } : a.room ? () => p.go(a.room) : null }))}</ul>`);
      }
    case "doors": case "windows": {
      const list = pop.type === "doors" ? [...home.doors, ...home.windows] : home.windows, open = list.filter(e => isOn(e.state)), isDoor = e => home.doors.includes(e);
      return wrap(pop.type === "doors" ? (home.windows.length && home.doors.length ? t("Deuren & ramen") : home.doors.length ? t("Deuren") : t("Ramen")) : t("Ramen"), open.length ? t("{n} open", { n: open.length }) : t("Alles dicht"), t("{n} met sensor", { n: list.length }), html`
        <ul>${list.map(e => li(isDoor(e) ? "mdi:door" : "mdi:window-closed-variant", name(hass, e), isOn(e.state) ? t("Open") : t("Dicht"), { on: isOn(e.state), sub: `${e.room.name} · ${relTime(e.state?.last_changed)}`, svg: isDoor(e) ? "door" : "window", onclick: () => p.go(e.room) }))}</ul>`);
    }
    case "lights": return lightsPopup(p, UI());
    case "pilllist": {   // a status pill with tap "Lijst": its entities, each opening its own popup, and an optional button for all
      const x = pillList(p, pop.key).find(y => y.id === pop.pill) || {}, m = pillMatches(p, x);
      const POP = { light: "light", switch: "switch", input_boolean: "switch", cover: "cover", climate: "climate", fan: "fan", humidifier: "humidifier", lock: "lock", vacuum: "vacuum", media_player: "media", sensor: "sensor" };
      const areaOf = id => { const r = hass.entities?.[id] || {}; return hass.areas?.[r.area_id || hass.devices?.[r.device_id]?.area_id]?.name || ""; };
      const open = s => { const d = s.entity_id.split(".")[0]; if (POP[d]) p.openPopup({ type: POP[d], e: { id: s.entity_id, state: s }, back: pop }); else p.moreInfo(s.entity_id); };
      const [sd, sv] = String(x.listService || "").split(".");
      const title = x.listTitle || (x.text && !/\{[{%]/.test(x.text) ? x.text : t("Lijst"));
      return wrap(title, m.length ? t("{n} entiteiten", { n: m.length }) : t("Niets gevonden"), [x.listDomain, x.listState, x.listArea && hass.areas?.[x.listArea]?.name].filter(Boolean).join(" · "), html`
        ${sd && sv && m.length ? modes([{ label: x.listButton || t("Voor alle"), go: () => p.call(sd, sv, { entity_id: m.map(s => s.entity_id) }) }], "n2") : nothing}
        <ul>${m.map(s => li(s.attributes.icon || "mdi:" + ({ light: "lightbulb-outline", switch: "toggle-switch-outline", cover: "window-shutter", media_player: "speaker", binary_sensor: "radiobox-marked", lock: "lock-outline", climate: "thermostat", fan: "fan" }[s.entity_id.split(".")[0]] || "circle-outline"),
          s.attributes.friendly_name || s.entity_id, String(hass.formatEntityState?.(s) ?? s.state), { on: isOn(s), sub: areaOf(s.entity_id), onclick: () => open(s) }))}</ul>`);
    }
    case "waste":
      return wrap(t("Afval"), home.waste[0] ? `${home.waste[0].label} ${wasteWhen(home.waste[0])}` : t("Geen data"), t("Ophaaldagen"), html`
        ${wasteOutItems(p, home.waste) ? modes(wasteOutItems(p, home.waste), "n2") : nothing}
        <ul>${home.waste.map((w, i) => li("mdi:trash-can-outline", html`<i class="dot" style="background:${binColor(w)}"></i>${w.label}`, wasteWhen(w), { on: i === 0, sub: w.days > 7 && w.date ? localDate(w.date).toLocaleDateString(locale(), { weekday: "long" }) : "" }))}</ul>`);
    case "people":
      return wrap(t("Wie is thuis"), t("{n} van {m}", { n: home.home, m: home.persons.length }), home.persons.filter(atHome).map(s => s.attributes.friendly_name).join(", ") || t("Niemand thuis"), html`
        <ul>${home.persons.map(s => li("mdi:account-outline", s.attributes.friendly_name, atHome(s) ? t("Thuis") : s.state === "not_home" ? t("Weg") : s.state, { on: atHome(s), sub: personTravel(p, s) || relTime(s.last_changed), img: s.attributes.entity_picture || null }))}</ul>`);
    case "weather": return weatherPopup(p, pop, UI());
    case "defaults": {
      const def = DEFAULT_TYPES.find(x => x.type === pop.ctype); if (!def) return nothing;
      return html`<div class="popup wide cardf"><h2><span>${t("Kaartstandaard")}<span class="rm"> · ${t(def.label)}</span></span> ${hbtns(p, pop)}</h2><div class="big">${t(def.label)}</div><div class="sub">${t("Zo zien deze kaarten eruit; bewaren met Opslaan bovenaan de instellingen")}</div>${defaultsForm(p, pop)}</div>`;
    }
    case "pilledit": {   // the status pills of one page, edited from the page itself (hold a pill, or tap it in edit mode), with that pill open
      const key = pop.key, own = p.userConfig?.pages?.[key] || {}, cur = p.pageCfg(key);
      const d = pop.draft || { pills: cur.pills ? cur.pills.map(x => ({ ...x })) : undefined };
      const upd = patch => p.openPopup({ ...pop, draft: { ...d, ...patch } });
      const where = key === "home" ? t("Startpagina") : p.rooms.find(r => r.id === key)?.name || key;
      return html`<div class="popup wide"><h2>${t("Statuspillen")} ${hbtns(p, pop)}</h2><div class="big">${where}</div>
        ${pillEditor(p, pop, key, d, upd)}
        <div class="foot"><div class="modes n2">
          <button class="on" @click=${() => p.savePage(key, { ...own, pills: d.pills })}>${t("Opslaan")}</button>
          <button data-close>${t("Annuleren")}</button></div></div></div>`;
    }
    case "sensorPageSettings": {
      if (!canEdit(p)) return nothing;
      const config = p.pageCfg(SENSOR_PAGE_SETTINGS);
      const draft = pop.draft || { add: config.add || [], hidden: config.hidden || [] };
      const update = patch => p.openPopup({ ...pop, draft: { ...draft, ...patch } });
      const defaults = sensorPageDefaultIds(p), added = new Set(draft.add), hidden = new Set(draft.hidden);
      const query = (pop.query || "").trim().toLocaleLowerCase(locale());
      const rows = [...new Set([...defaults, ...added, ...hidden])].map(id => ({
        id, title: hass.states[id]?.attributes.friendly_name || id,
      })).filter(({ id, title }) => `${title} ${id}`.toLocaleLowerCase(locale()).includes(query))
        .sort((a, b) => a.title.localeCompare(b.title, locale()));
      return html`<div class="popup sensor-page-settings">
        <h2>${t("Sensoren")} · ${t("Pagina instellen")} ${hbtns(p, pop)}</h2>
        <div class="form"><div class="grp">
          ${field(t("Sensoren zoeken"), html`<input type="search" aria-label=${t("Sensoren zoeken")} .value=${pop.query || ""}
            @input=${ev => p.openPopup({ ...pop, query: ev.target.value })}>`)}
          ${field(t("Sensor toevoegen"), select(hass, SENSOR_PAGE_DOMAINS, null, id => {
            if (id) update({ add: [...added, id], hidden: draft.hidden.filter(value => value !== id) });
          }, { empty: t("kies"), resetOnChange: true, filter: state => !defaults.has(state.entity_id) && !added.has(state.entity_id)
            && `${state.attributes.friendly_name || ""} ${state.entity_id}`.toLocaleLowerCase(locale()).includes(query) }))}
        </div></div>
        <p class="hint">${t("Vink een sensor aan om die op deze pagina te tonen.")}</p>
        <ul class="sensor-page-selection">${rows.map(({ id, title }) => html`<li>
          <label><input type="checkbox" .checked=${!hidden.has(id)} @change=${ev => {
            if (ev.target.checked) hidden.delete(id); else hidden.add(id);
            update({ hidden: [...hidden] });
          }}><span>${title}<small>${id}</small></span></label>
          ${added.has(id) && !defaults.has(id) ? html`<button type="button" class="ohide" aria-label=${t("Verwijder {n}", { n: title })}
            @click=${() => update({ add: draft.add.filter(value => value !== id), hidden: draft.hidden.filter(value => value !== id) })}>
            <ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
        </li>`)}</ul>
        ${rows.length ? nothing : html`<p class="hint">${t("Geen sensoren gevonden")}</p>`}
        <div class="modes n2"><button class="on" @click=${() => p.savePage(SENSOR_PAGE_SETTINGS, { ...config, ...draft })}>${t("Opslaan")}</button><button data-close>${t("Annuleren")}</button></div>
      </div>`;
    }
    case "page": return pagePanel(p, pop);
    case "wizard": return setupPopup(p, pop);
    case "confirm":
      return html`<div class="popup"><h2>${pop.title || t("Bevestigen")} ${hbtns(p, pop)}</h2><div class="big">${pop.big}</div><div class="sub confirm-text">${pop.sub || ""}</div>
        <div class="modes n2"><button class="on" @click=${async () => { p.popup = null; try { await pop.ok(); } catch {} }}>${pop.okLabel || t("Ja")}</button><button data-close>${t("Annuleren")}</button></div></div>`;
    case "presets": {
      const r = p.rooms.find(x => x.id === pop.roomId); if (!r) return nothing;
      const list = roomPresets(p, r), d = pop.draft || {}, editing = pop.edit ? list.find(x => x.id === pop.edit) : null;
      const upd = patch => p.openPopup({ ...pop, draft: { ...d, ...patch } });
      const body = pop.form ? html`<div class="form">
          <label class="f" @click=${labelClick}><span>${t("Naam")}</span><input type="text" .value=${d.name ?? editing?.name ?? ""} placeholder=${t("bv. Film, Lezen, Gezellig")} @change=${e => upd({ name: e.target.value })}></label>
          <label class="f" @click=${labelClick}><span>${t("Icoon")}</span>${iconInput(p, d.icon ?? editing?.icon, v => upd({ icon: v || "" }), "mdi:movie-open-outline")}</label>
          <div class="sub" style="margin-top:12px">${editing ? t("Bewaart de opgeslagen lampstanden; alleen naam en icoon wijzigen.") : t("Slaat de huidige stand van {n} lampen op: aan/uit, helderheid en kleur.", { n: r.ents.lights.length })}</div>
          <div class="modes n2" style="margin-top:14px">
            <button class="on" @click=${() => p.savePreset(r, { id: editing?.id || Date.now().toString(36), name: (d.name ?? editing?.name) || t("Scène"), icon: (d.icon ?? editing?.icon) || undefined, states: editing ? editing.states : snapshot(p, r) })}>${t("Opslaan")}</button>
            <button @click=${() => p.openPopup({ type: "presets", roomId: r.id, manage: pop.manage })}>${t("Annuleren")}</button></div></div>`
        : html`${list.length ? html`<ul>${list.map(pr => li(pr.icon || "mdi:lightbulb-group-outline", pr.name, pop.manage ? t("Bewerken") : t("Activeren"), { on: !pop.manage && presetMatches(p, pr), sub: t("{n} van {m} lampen aan", { n: Object.values(pr.states).filter(v => v.on).length, m: Object.keys(pr.states).length }), onclick: () => pop.manage ? p.openPopup({ ...pop, form: true, edit: pr.id }) : applyPreset(p, pr) }))}</ul>` : html`<div class="sub" style="margin-top:14px">${t("Nog geen lichtscènes voor deze kamer. Zet de lampen zoals je ze wilt en sla die stand op.")}</div>`}
          <div class="modes ${list.length ? "n3" : "n2"}"><button class="on" @click=${() => p.openPopup({ ...pop, form: true, edit: null, draft: null })}>${t("+ Huidige stand")}</button>${list.length ? html`<button class=${pop.manage ? "on" : ""} @click=${() => p.openPopup({ ...pop, manage: !pop.manage })}>${pop.manage ? t("Klaar") : t("Bewerken")}</button>` : nothing}${list.length ? html`<button data-close>${t("Sluiten")}</button>` : html`<button data-close>${t("Sluiten")}</button>`}</div>
          ${pop.manage && list.length ? html`<ul>${list.map(pr => li("mdi:content-save-outline", pr.name, t("Overschrijven"), { sub: t("met de huidige lampstand"), onclick: () => p.savePreset(r, { ...pr, states: snapshot(p, r) }) }))}${list.map(pr => li("mdi:delete-outline", pr.name, t("Verwijderen"), { onclick: () => p.deletePreset(r, pr.id) }))}</ul>` : nothing}`;
      return wrap(r.name, t("Lichtscènes"), list.length ? t("{n} opgeslagen · tik = activeren", { n: list.length }) : t("Opgeslagen lampstanden voor deze kamer"), body);
    }
    case "energy": return energyPopup(p, pop, UI());
    case "camera": {
      const s = hass.states[pop.s.entity_id] || pop.s;
      // the MJPEG stream through <hcn-cam-snap>, as on the cards: it renews the stream every minute (Home Assistant ends it after
      // 5 and a picture does not notice) and closes it when the popup goes, also in WebKit, where an <img> never lets go of it.
      // The box takes the camera's proportions from its first frame.
      const live = camStream(s);
      // a camera that streams (HLS/WebRTC) plays in Home Assistant's own player, like its details dialog: some have no usable MJPEG stream (#189)
      const haPlayer = ((s.attributes.supported_features & 2) || pop.imgErr) && !unavailable(s) && haCamPlayer(p);
      const camRoom = p.rooms.find(r => r.ents.cameras.some(c => c.id === s.entity_id)), bell = p.config.home?.doorbell;
      const sources = cameraEventSources(hass, s.entity_id, camRoom, bell);
      if (sources.length && pop.events === undefined && !pop.menu && !pop.form) p.loadCamEvents(pop, sources);
      const filters = cameraEventFilterCounts(pop.events || []);
      const selected = pop.cameraEventTypes;
      const visible = (pop.events || []).filter(event => !selected || event.types.some(type => selected.includes(type)));
      const limit = pop.cameraEventLimit || 50;
      const toggleType = type => {
        const next = selected?.includes(type) ? selected.filter(value => value !== type) : [...(selected || []), type];
        p.openPopup({ ...p.popup, cameraEventTypes: next.length ? next : undefined, cameraEventLimit: 50 });
      };
      const body = pop.menu ? html`<ul class="menu-list">
          ${li("mdi:tune", t("Kaart instellen"), "", { sub: t("naam, live beeld, verbergen"), onclick: () => p.openCardForm(pop) })}
          ${li("mdi:open-in-new", t("Openen in Home Assistant"), "", { sub: s.entity_id, onclick: () => { p.popup = null; p.moreInfo(s.entity_id); } })}</ul>`
        : pop.form ? cardForm(p, pop)
        : html`${haPlayer ? html`<ha-camera-stream class="stream" .hass=${hass} .stateObj=${s} controls muted></ha-camera-stream>` : live ? html`<div class="stream camlive"><hcn-cam-snap .live=${true} .stream=${live} @hcn-frame=${e => { const { w, h } = e.detail; if (w && h) e.currentTarget.parentElement.style.aspectRatio = `${w} / ${h}`; }} @hcn-stream-error=${() => { if (!pop.imgErr && p.popup === pop) p.popup = { ...pop, imgErr: true }; }}></hcn-cam-snap></div>` : html`<div class="sub">${t("Geen beeld beschikbaar")}</div>`}
          <div class="sub" style="margin-top:10px">${s.state === "recording" ? t("Neemt op") : s.state === "streaming" ? t("Live") : t("Inactief")} · ${relTime(s.last_changed)}${pop.by ? " · " + t("geopend door {by}", { by: pop.by }) : ""}</div>
          ${sources.length ? html`<div class="prow camera-event-heading" style="margin-top:18px"><span>${t("Detecties laatste 24 uur")}</span><div class="camera-event-actions">
              ${filters.length ? html`<button class="camera-filter-toggle ${selected || pop.cameraFiltersOpen ? "on" : ""}" aria-expanded=${String(!!pop.cameraFiltersOpen)} @click=${() => p.openPopup({ ...p.popup, cameraFiltersOpen: !pop.cameraFiltersOpen })}><ha-icon icon="mdi:filter-variant"></ha-icon>${t("Filter")}${selected ? " (" + selected.length + ")" : ""}</button>` : nothing}
              <b>${pop.cameraEventsLoaded ? pop.events ? visible.length + "×" : "—" : "…"}</b>
            </div></div>
            ${pop.cameraFiltersOpen && filters.length ? html`<div class="chips camera-event-filters" role="group" aria-label=${t("Detecties filteren")}>
              <button class=${!selected ? "on" : ""} aria-pressed=${String(!selected)} @click=${() => p.openPopup({ ...p.popup, cameraEventTypes: undefined, cameraEventLimit: 50 })}>${t("Alles")}</button>
              ${filters.map(([type, count]) => html`<button class=${selected?.includes(type) ? "on" : ""} aria-pressed=${String(!!selected?.includes(type))} @click=${() => toggleType(type)}>${cameraEventLabel(type)} <small>${count}</small></button>`)}
            </div>` : nothing}
            ${pop.cameraEventsLoaded ? timeline(pop.events ? visible.slice(0, limit).map(event => ({ ...event, label: cameraEventLabel(event.type) + (event.plate ? " · " + (event.type === "license_plate" ? "" : t("Kenteken") + " ") + event.plate : "") + (event.detail ? " · " + event.detail.replace(/_/g, " ") : "") })) : null, "motion", limit) : nothing}
            ${visible.length > limit ? html`<button class="addbtn" @click=${() => p.openPopup({ ...p.popup, cameraEventLimit: limit + 50 })}>${t("Meer tonen")}</button>` : nothing}` : nothing}`;
      return html`<div class="popup wide"><h2>${label(p, { id: s.entity_id, state: s })} ${hbtns(p, pop)}</h2>${body}</div>`;
    }
    case "tpl": {
      const list = p.draft?.templates || [], tp = list[pop.index]; if (!tp) return nothing;
      const upd = patch => { p.draft = { ...p.draft, templates: list.map((x, j) => j === pop.index ? { ...x, ...patch } : x) }; };
      const f = (lbl, ctrl, sub) => html`<label class="f" @click=${labelClick}><span>${lbl}${sub ? html`<small>${sub}</small>` : nothing}</span>${ctrl}</label>`;
      const txt = (k, ph) => html`<input type="text" .value=${tp[k] || ""} placeholder=${ph} @change=${e => upd({ [k]: e.target.value || undefined })}>`;
      return html`<div class="popup wide"><h2>${t("Templatekaart")} ${hbtns(p, pop)}</h2><div class="big">${tp.name || t("Nieuwe kaart")}</div><div class="sub">${t("Een sjabloon in je bibliotheek: plaats het via Bewerken → Kaart toevoegen → Template, zo vaak je wilt. Tekst en label zijn Jinja-templates; Home Assistant rendert ze live. Opslaan gebeurt met de knop op de instellingenpagina.")}</div>
        <div class="form">
          ${f(t("Naam"), txt("name", "bv. Buiten"))}
          ${f(t("Icoon"), iconInput(p, tp.icon, v => upd({ icon: v }), "mdi:thermometer"))}
          ${f(t("Bij het plaatsen invullen"), html`<div class="chips">${TPL_ASK.map(([k, l]) => html`<button class=${(tp.ask || []).includes(k) ? "on" : ""} @click=${() => upd({ ask: (tp.ask || []).includes(k) ? (tp.ask || []).filter(x => x !== k) : [...(tp.ask || []), k] })}>${t(l)}</button>`)}</div>`, t("deze velden vraagt de kaart als je hem op een pagina zet; wat je hier invult is dan het voorbeeld"))}
          ${f(t("Tekst"), txt("state", "{{ states('sensor.buiten_temperatuur') }} °C"), t("template voor de staat"))}
          ${f(t("Label"), txt("label", "{{ relative_time(states.sensor.x.last_changed) }} geleden"), "optioneel, kleine regel onderin")}
          ${f(t("Zichtbaar (voorwaarde)"), txt("visible", "{{ states('$entity') | int < 10 }}"), t("Jinja; onwaar is false, 0, no, off, none of leeg, alles anders is waar"))}
          ${f(t("Tonen als"), html`<div class="seg two">${[[false, t("waar")], [true, t("onwaar")]].map(([v, l]) => html`<button class=${!!tp.visibleInvert === v ? "on" : ""} @click=${() => upd({ visibleInvert: v || undefined })}>${l}</button>`)}</div>`, t("de kaart staat er als de voorwaarde dit oplevert"))}
          ${f(t("Entiteit"), html`<span class="note">${t("Wordt gekozen als je de kaart op een pagina zet. In de templates en de actie-data schrijf je $entity.")}</span>`)}
          ${f(t("Tikken"), html`<select @change=${e => upd({ tap: e.target.value || undefined })}><option value="" ?selected=${!tp.tap}>${t("details van de entiteit")}</option><option value="toggle" ?selected=${tp.tap === "toggle"}>${t("entiteit schakelen")}</option><option value="service" ?selected=${tp.tap === "service"}>${t("actie uitvoeren")}</option><option value="navigate" ?selected=${tp.tap === "navigate"}>${t("naar pad gaan")}</option></select>`)}
          ${tp.tap === "service" ? f(t("Actie"), txt("service", "light.turn_on"), "domein.service") : nothing}
          ${tp.tap === "service" ? f(t("Data"), txt("data", '{"entity_id": "light.x", "brightness_pct": 50}'), "JSON") : nothing}
          ${tp.tap === "navigate" ? f(t("Pad"), txt("path", "/energy")) : nothing}
          ${tp.tap === "toggle" || tp.tap === "service" ? f(t("Eerst bevestigen"), html`<input type="checkbox" .checked=${!!tp.confirm} @change=${e => upd({ confirm: e.target.checked || undefined })}>`, t("vraagt het na voordat de actie loopt")) : nothing}
          ${(tp.tap === "toggle" || tp.tap === "service") && tp.confirm ? f(t("Vraag"), txt("confirmText", t("Weet je het zeker?")), t("optioneel, je eigen tekst in de bevestiging")) : nothing}
          <div class="modes n2" style="margin-top:16px"><button class="on" @click=${() => { p.popup = null; }}>${t("Klaar")}</button><button @click=${() => { p.draft = { ...p.draft, templates: list.filter((_, j) => j !== pop.index) }; p.popup = null; }}>${t("Verwijderen")}</button></div>
        </div></div>`;
    }
    case "group": {
      const g = pop.g, m = groupMembers(p, g), on = m.filter(x => x.on).length, light = groupKind(g) === "light";
      const svc = id => id.split(".")[0] === "input_boolean" ? "input_boolean" : id.split(".")[0] === "light" ? "light" : id.split(".")[0] === "fan" ? "fan" : "switch";
      const dimIds = light ? m.filter(x => lightCaps(x.s).dim).map(x => x.id) : [];
      const tunable = light ? m.filter(x => !unavailable(x.s) && lightCaps(x.s).ct).map(x => ({
        id: x.id,
        min: x.s.attributes.min_color_temp_kelvin || (x.s.attributes.max_mireds ? Math.round(1e6 / x.s.attributes.max_mireds) : 2000),
        max: x.s.attributes.max_color_temp_kelvin || (x.s.attributes.min_mireds ? Math.round(1e6 / x.s.attributes.min_mireds) : 6500),
        kelvin: x.s.attributes.color_temp_kelvin || (x.s.attributes.color_temp ? Math.round(1e6 / x.s.attributes.color_temp) : null),
        on: x.on,
      })) : [];
      const temperatures = new Map(tunable.map(x => [x.id, x]));
      const temp = tunable.length > 0 && pop.lightControl === "temperature", each = pop.sliders === "each";
      const lit = m.filter(x => x.on && dimIds.includes(x.id));
      const avg = lit.length ? Math.round(lit.reduce((a, x) => a + lightState(x.s).pct, 0) / lit.length) : 0;
      const clampKelvin = (value, { min, max }) => Math.min(max, Math.max(min, value));
      const temperatureSlider = (range, name, set) => html`<input type="range" class="ct" aria-label=${name}
        min=${range.min} max=${range.max} .value=${String(clampKelvin(range.kelvin ?? range.min, range))}
        @pointerdown=${e => e.stopPropagation()} @click=${e => e.stopPropagation()} @change=${e => set(e.target.valueAsNumber)}>`;
      const setTemperature = (lights, kelvin) => {
        const targets = new Map();
        for (const lamp of lights) {
          const value = clampKelvin(kelvin, lamp);
          if (!targets.has(value)) targets.set(value, []);
          targets.get(value).push(lamp.id);
        }
        for (const [value, ids] of targets) p.call("light", "turn_on", { entity_id: ids, color_temp_kelvin: value });
      };
      const temperatureGroup = () => {
        const commonMin = Math.max(...tunable.map(x => x.min)), commonMax = Math.min(...tunable.map(x => x.max));
        const active = tunable.filter(x => x.on && x.kelvin != null);
        const kelvin = active.length ? Math.round(active.reduce((sum, x) => sum + x.kelvin, 0) / active.length) : null;
        // With no shared adjustable range, use the full span and clamp each light to its limits.
        const range = commonMin < commonMax ? { min: commonMin, max: commonMax, kelvin }
          : { min: Math.min(...tunable.map(x => x.min)), max: Math.max(...tunable.map(x => x.max)), kelvin };
        return html`<span>${t("Kleurtemperatuur")}</span><b>${kelvin == null ? "–" : clampKelvin(kelvin, range) + " K"}</b>
          ${temperatureSlider(range, t("Kleurtemperatuur"), value => setTemperature(tunable, value))}`;
      };
      // hold on a member: its own popup (light, fan or switch), with an arrow back to the group
      const ent = x => p.rooms.flatMap(r => r.ents.all).find(e => e.id === x.id) || { id: x.id, state: x.s };
      const open = x => p.openPopup({ type: x.id.startsWith("light.") ? "light" : x.id.startsWith("fan.") ? "fan" : "switch", e: ent(x), back: pop });
      const row = x => {
        const lamp = temperatures.get(x.id);
        const hasSlider = each && (temp ? !!lamp : dimIds.includes(x.id));
        let status = x.on ? t("Aan") : t("Uit");
        if (x.on && temp && lamp?.kelvin) status = lamp.kelvin + " K";
        if (x.on && !temp && dimIds.includes(x.id)) status = lightState(x.s).pct + "%";
        return html`<li class=${classMap({ on: x.on, tap: true, dim: hasSlider })} ${pressDir(p, { tap: () => p.call(svc(x.id), "toggle", { entity_id: x.id }), hold: () => open(x) })}>
        ${cardCfg(p, x.id).icon ? anyIco(cardCfg(p, x.id).icon) : html`<img class="ico" src=${icon(x.id.startsWith("light.") ? "lamp" : x.id.startsWith("fan.") ? "fan" : "plug")} alt="">`}<div>${x.name}</div><span class="st">${status}</span>
        ${hasSlider ? html`<div class="slider">${temp ? temperatureSlider(lamp, `${t("Kleurtemperatuur")} · ${x.name}`, value => setTemperature([lamp], value)) : html`<input type="range" min="1" max="100" .value=${String(lightState(x.s).pct)} @change=${e => p.call("light", "turn_on", { entity_id: x.id, brightness_pct: +e.target.value })}>`}</div>` : nothing}</li>`;
      };
      return wrap(g.name, on ? t("{n} van {m} aan", { n: on, m: m.length }) : t("Alles uit"), t("tik op een onderdeel om te schakelen, houd vast voor details"), html`
        <div class="modes n2"><button @click=${() => m.forEach(x => p.call(svc(x.id), "turn_on", { entity_id: x.id }))}>${t("Alles aan")}</button><button @click=${() => m.forEach(x => p.call(svc(x.id), "turn_off", { entity_id: x.id }))}>${t("Alles uit")}</button></div>
        ${dimIds.length ? html`<div class="prow light-group-controls">
          ${tunable.length ? html`<div class="seg light-group-icons" role="group" aria-label=${g.name}>
            ${[["brightness", t("Helderheid"), "mdi:brightness-6"], ["temperature", t("Kleurtemperatuur"), "mdi:thermometer"]].map(([v, label, icon]) => {
              const selected = (v === "temperature") === temp;
              return html`<button class=${selected ? "on" : ""} title=${label} aria-label=${label} aria-pressed=${String(selected)} @click=${() => p.openPopup({ ...pop, lightControl: v })}><ha-icon icon=${icon}></ha-icon></button>`;
            })}
          </div>` : html`<span>${t("Helderheid")}</span>`}
          <div class="seg">${[["all", t("samen")], ["each", t("per lamp")]].map(([v, l]) => html`<button class=${(pop.sliders || "all") === v ? "on" : ""} @click=${() => p.openPopup({ ...pop, sliders: v })}>${l}</button>`)}</div>
          ${each ? nothing : temp ? temperatureGroup() : html`<span>${lit.length ? t("{n} lampen aan", { n: lit.length }) : t("Alles uit")}</span><b>${avg}%</b><input type="range" min="1" max="100" .value=${String(avg)} @change=${e => p.call("light", "turn_on", { entity_id: dimIds, brightness_pct: +e.target.value })}>`}</div>` : nothing}
        <ul>${m.map(row)}</ul>`);
    }
    case "add": return addPopup(p, pop);
    case "actionCard": return actionCardEditor(p, pop);
    case "hidden": return hiddenPopup(p, pop);
    case "topbar": return topbarPopup(p, pop);
    case "photopick": return photoPicker(p, pop);
    case "update": return updatePopup(p, pop);
    case "cardcfg": return wrap(roomName, p.pageCards(p.room?.id || "home").find(c => c.key === pop.key)?.label || ({ ev: t("Auto"), garden: t("Tuin"), todo: t("Lijst") })[pop.key] || pop.key, "", nothing);
    case "value": {
      const s = hass.states[pop.e.id] || pop.e.state, v = num(s?.state), unit = s?.attributes?.unit_of_measurement || "";
      return wrap(roomName, label(p, pop.e), unavailable(s) ? t("Onbereikbaar") : v != null ? `${s.state} ${unit}`.trim() : (s?.state || ""), html`
        <ul>${li("mdi:history", t("Laatst gewijzigd"), relTime(s?.last_changed))}${s?.attributes?.device_class ? li("mdi:tag-outline", t("Soort"), s.attributes.device_class.replace(/_/g, " ")) : nothing}</ul>`);
    }
    case "more":
      return wrap(t("Meer"), t("Overzichten"), t("Pagina's die niet bij een kamer horen"), html`
        ${modeList(p).length ? html`<div class="prow" style="margin-top:14px"><span>${t("Modi")}</span><b>${modeList(p).filter(m => m.on).map(m => m.label).join(", ") || ""}</b></div><ul style="margin-top:8px">${modeList(p).map(m => li(m.icon || "mdi:account-switch-outline", m.label, m.on ? t("Actief") : t("Uit"), { on: m.on, sub: m.s.attributes.friendly_name, onclick: () => toggleMode(p, m) }))}</ul>` : nothing}
        <div class="pages">${moreItems(p).map(m => html`<a class=${m.wide ? "wide" : ""} @click=${() => m.action ? m.action() : p.goPath(m.path)}>${anyIco(m.icon)}<div>${m.label}<small>${m.sub || ""}</small></div></a>`)}</div>`);
    case "security": return securityPopup(p, pop, wrap, li, modes);
    case "todo": return todoPopup(p, pop, wrap, li, modes);
    case "air": return airPopup(p, pop, wrap, li);
    case "ev": return evPopup(p, wrap, li, modes);
    case "timers": return timersPopup(p, wrap, li, modes);
    case "garden": return gardenPopup(p, wrap, li, modes);
    case "planes": return planesPopup(p, pop, wrap);
    default: return nothing;
  }
}

/** the settings of one page: a popup with four tabs, or (side) four folded groups in the studio's side panel, where each
 *  change goes straight into the studio's draft (see openPopup in panel.js) */
export function pagePanel(p, pop, side = false) {
  const hass = p.hass;
  const key = pop.key, isHome = key === "home", r = isHome ? null : p.rooms.find(x => x.id === key); if (!isHome && !r) return nothing;
  // the background can be for some devices only (picked above the preview, looks.js): it then reads and writes what that kind has;
  // the rest of the page is the same on every device. Another choice there starts the draft again
  const lk = lookFor(p), raw = p.rawConfig || p.config, view = lk ? withLook(raw, lk) : raw;
  if ((pop.lk || "") !== lk) pop = { ...pop, lk, draft: undefined };
  const cur = isHome ? { ...pageBg(view, key), temperature: p.userConfig?.home?.temperature, humidity: p.userConfig?.home?.humidity, headerSensors: p.config.home?.headerSensors, wxMobile: p.config.home?.wxMobile } : view.pages?.[key] || {}, d = pop.draft || { ...cur, hidden: [...(cur.hidden || [])], order: [...(cur.order || [])], ticker: { ...(cur.ticker || {}) }, tickerSkip: [...(cur.tickerSkip || [])], lines: (cur.lines || []).map(l => ({ ...l })), pills: cur.pills ? cur.pills.map(x => ({ ...x })) : undefined };
  const upd = patch => p.openPopup({ ...pop, draft: { ...d, ...patch } });
  const all = p.orderCards(p.pageCards(key, !!d.showDown), d.order), hid = new Set(d.hidden);
  const move = (i, dir) => { const keys = all.map(c => c.key), j = i + dir; if (j < 0 || j >= keys.length) return; [keys[i], keys[j]] = [keys[j], keys[i]]; upd({ order: keys }); };
  const drag = (ev, k) => dragRows(ev, k, order => p.openPopup({ ...pop, draft: { ...d, order }, drag: k }), order => p.openPopup({ ...pop, draft: { ...d, order }, drag: undefined }));
  const kinds = TICKER_KINDS()[isHome ? "home" : "room"];
  // one page, five tabs; the options of a tab show only there, the buttons stay at the bottom
  const tab = pop.tab || "head", tabs = [["head", t("Kop")], ["widget", t("Widget")], ["bg", t("Achtergrond")], ["cards", t("Kaarten")], ["ticker", t("Meldingenregel")], ["dyn", t("Dynamisch")]];
  const opt = (k, list) => html`<div class="seg">${list.map(([v, l]) => html`<button class=${(d[k] ?? "") === v ? "on" : ""} @click=${() => upd({ [k]: v || undefined })}>${l}</button>`)}</div>`;
  const body = {
    head: () => html`<div class="ptab">
        <div class="form">
          <label class="f" @click=${labelClick}><span>${t("Titel")}</span><input type="text" .value=${d.title || ""} placeholder=${isHome ? (p.config.home?.greeting || t("automatisch (Goedemorgen …)")) : (p.hass.areas?.[key]?.name || r.name)} @change=${e => upd({ title: e.target.value || undefined })}></label>
          ${html`
          ${field(t("Temperatuur"), select(hass, "sensor", d.temperature, v => upd({ temperature: v || undefined }), { none: true, empty: isHome ? t("gemiddelde van de kamers") : t("automatisch (sensoren in de kamer)"), filter: s => s.attributes.device_class === "temperature" }))}
          ${field(t("Luchtvochtigheid"), select(hass, "sensor", d.humidity, v => upd({ humidity: v || undefined }), { none: true, empty: isHome ? t("gemiddelde van de kamers") : t("automatisch (sensoren in de kamer)"), filter: s => s.attributes.device_class === "humidity" }))}`}
          ${headerSensorFields(p, d.headerSensors, sensors => upd({ headerSensors: sensors }))}
        </div>
        <div class="prow" style="margin-top:18px"><span>${t("Eigen regels")}</span><b>Jinja</b></div>
        <div class="form lines">${(d.lines || []).map((l, i) => html`<div class="lrow">${iconInput(p, l.icon, v => upd({ lines: d.lines.map((x, j) => j === i ? { ...x, icon: v } : x) }), "mdi:text")}<input type="text" .value=${l.text || ""} placeholder=${t("template, bv. {{ states('sensor.x') }} °C")} @change=${e => upd({ lines: d.lines.map((x, j) => j === i ? { ...x, text: e.target.value } : x) })}><button @click=${() => upd({ lines: d.lines.filter((_, j) => j !== i) })}>×</button></div>`)}
          <button class="addline" @click=${() => upd({ lines: [...(d.lines || []), { icon: "mdi:text", text: "" }] })}>${t("+ eigen regel")}</button></div>
        ${pillEditor(p, pop, key, d, upd)}
        </div>`,
    bg: () => { const mode = pageMode(d), def = p.pickBg(r?.pic ? [r.pic] : defaultList(p, r)), base = d.image || def.raw, tl = (d.times || []).filter(x => x.image);
      // a colour field from HaCasa has nothing to dim, blur or crop; a live landscape can be dimmed and blurred
      const imgs = mode === "time" ? (tl.length ? tl.map(x => x.image) : [base]) : mode === "daynight" ? [base, d.imageNight || base] : [base];
      const own = imgs.every(x => isAbstract(x) && !isLand(x));   // only HaCasa's colour fields on this page
      // back to the default: what was picked is put aside, so choosing another kind brings it back (until the panel is closed)
      const aside = p._bgAside || (p._bgAside = {}), off = Object.fromEntries(BG_KEYS.map(k => [k, undefined]));
      const toDefault = () => { aside[key] = Object.fromEntries(BG_KEYS.map(k => [k, d[k]])); return { ...off, applyAll: undefined }; };
      const mem = p._bgKind || (p._bgKind = {}), from = mode === "default" ? aside[key] || {} : {};   // and a landscape and a photo each come back with their own kind
      const setMode = k => upd(k === "default" ? toDefault() : { ...from, ...toKind(mem[key] || (mem[key] = {}), mode === "default" ? from : d, k) });
      const follows = mode === "default" && !r?.pic ? defaultBg(view) : null, land = imgs.every(isLand), live = side ? key : undefined;
      const lookBase = defaultBg(view);   // brightness, blur and overlay: the default's until this page sets its own (pagebg.js lookOf)
      const pick = (c, fn) => p.openPopup({ type: "photopick", cur: c, back: { ...pop, draft: d }, pick: id => p.openPopup({ ...pop, draft: { ...d, ...fn(id) } }) });
      const ownHere = lk && hasOwn(raw, lk, ["pages:" + key]), backToAll = async () => { await p.saveUser(lookReset(p.rawConfig || p.config, lk, ["pages:" + key])); p.openPopup({ ...pop, draft: undefined }); };
      return html`<div class="ptab">
        ${lk || innerWidth <= 900 ? html`<div class="form">${lookScope(p)}${lk ? html`<div class="f"><span>${t("Op {kind}", { kind: kindName(lk) })}<small>${t("wat je hieronder kiest, geldt alleen op {kind}", { kind: kindName(lk) })}</small></span>${ownHere ? html`<button @click=${backToAll}>${t("Zoals alle apparaten")}</button>` : html`<span class="sval">${t("zoals alle apparaten")}</span>`}</div>` : nothing}</div>` : nothing}
        ${bgEditor(p, { d, upd, pick, mode, modes: ["default", "one", "land", "daynight", "time", "live"], setMode, none: t("Nog geen foto"), placeholder: t("tot je er een kiest blijft de standaardachtergrond staan"), clear: { image: undefined, bgMode: undefined },
          def: bgTile(p, def, r?.pic ? t("de foto van deze ruimte in Home Assistant") : t("standaardachtergrond")), live: () => liveEditor(p, pop, d, upd, p.bgUrl(r)), abs: isAbstract(base), tryAt: side ? "page:" + key : undefined })}
        <div class="form" style="margin-top:8px">
          ${imgs.some(isAbstract) ? bgMoveField(p, d, upd, follows?.bgMove, imgs.some(isLand)) : nothing}
          ${own ? nothing : bgLookFields(p, d, upd, { base: lookBase, cropBase: follows, crop: !imgs.every(isAbstract), live })}
          ${washFields(p, d, upd, { base: lookBase, live })}
          ${land ? nothing : field(t("Weer op de pagina"), opt("weather", [["", t("zoals ingesteld")], ["on", t("aan")], ["off", t("uit")]]), t("regen, sneeuw en mist over de foto; de standaard staat in Instellingen → Weergave"))}
          ${mode === "default" || (mode === "one" && !d.image) ? nothing : field(t("Voor alle pagina's gebruiken"), check(!!d.applyAll, v => upd({ applyAll: v || undefined })), d.applyAll ? t("bij opslaan krijgen de startpagina en alle kamers deze achtergrond") : t("deze achtergrond bij opslaan ook op de startpagina en alle kamers zetten"))}
        </div>
        </div>`; },
    cards: () => html`<div class="ptab">
        <div class="form">${field(t("Rijen kaarten"), opt("cardRows", [["", t("zoals ingesteld")], ["1", t("1 rij")], ["2", t("2 rijen")]]), t("op een groot scherm; anders de keuze in Instellingen → Weergave"))}
          ${isHome ? nothing : field(t("Onbereikbare apparaten verbergen"), check(!d.showDown, v => upd({ showDown: v ? undefined : true })), t("uit = ze blijven gedimd op de pagina staan; kaarten die je zelf toevoegde blijven altijd staan"))}</div>
        <div class="prow" style="margin-top:18px"><span>${t("Kaarten")}</span><b>${t("{a} van {b} zichtbaar", { a: all.length - hid.size, b: all.length })}</b></div>
        <ul class="plist" data-drag>${all.map((c, i) => html`<li data-k=${c.key} class=${[hid.has(c.key) ? "off" : "", pop.drag === c.key ? "drag" : ""].join(" ")}><span class="grip" title=${t("Sleep om te verplaatsen")} @pointerdown=${ev => drag(ev, c.key)}><ha-icon icon="mdi:drag"></ha-icon></span><div>${c.label}<small>${c.key.includes(".") || c.key.startsWith("device:") ? c.key : ""}</small></div>
          <span class="btns"><button title=${hid.has(c.key) ? t("Tonen") : t("Verbergen")} @click=${() => upd({ hidden: hid.has(c.key) ? d.hidden.filter(k => k !== c.key) : [...d.hidden, c.key] })}><ha-icon icon=${hid.has(c.key) ? "mdi:eye-outline" : "mdi:eye-off-outline"}></ha-icon></button><button title=${t("Omhoog")} ?disabled=${i === 0} @click=${() => move(i, -1)}>↑</button><button title=${t("Omlaag")} ?disabled=${i === all.length - 1} @click=${() => move(i, 1)}>↓</button></span></li>`)}
          ${!all.length ? html`<li class="pempty"><div>${t("Geen kaarten op deze pagina")}</div></li>` : nothing}</ul>
        </div>`,
    widget: () => widgetTab(p, key, d, upd, side),
    dyn: () => dynPageTab(p, key, d, upd),
    ticker: () => html`<div class="ptab">
        <div class="prow" style="margin-top:18px"><span>${t("Meldingenregel")}</span><b>${t("tik om uit/aan te zetten")}</b></div>
        ${isHome ? html`<div class="hint">${t("Op een telefoon staan deze in de bel bovenaan, niet onder de begroeting.")}</div>` : nothing}
        <div class="chips">${Object.entries(kinds).map(([k, l]) => html`<button class=${d.ticker[k] === false ? "" : "on"} @click=${() => upd({ ticker: { ...d.ticker, [k]: d.ticker[k] === false ? undefined : false } })}>${l}</button>`)}</div>
        <div class="form">${field(t("Wanneer"), html`<div class="seg">${[["", t("altijd")], ["home", t("als er iemand thuis is")], ["away", t("als niemand thuis is")]].map(([v, l]) => html`<button class=${(d.tickerWhen || "") === v ? "on" : ""} @click=${() => upd({ tickerWhen: v || undefined })}>${l}</button>`)}</div>`)}</div>
        ${!isHome && tickerSensors(r).length ? html`<div class="prow" style="margin-top:12px"><span>${t("Sensoren in de regel")}</span><b>${t("tik om er een weg te laten")}</b></div>
          <div class="chips">${tickerSensors(r).map(x => html`<button class=${d.tickerSkip.includes(x.id) ? "" : "on"} title=${x.id} @click=${() => upd({ tickerSkip: d.tickerSkip.includes(x.id) ? d.tickerSkip.filter(y => y !== x.id) : [...d.tickerSkip, x.id] })}>${name(hass, x)}</button>`)}</div>` : nothing}
        </div>`,
  };
  if (side) {
    const fold = (k, l) => { const id = "page|" + k, open = p.sgrpOpen === id;
      return html`<section class=${open ? "sgrp fold open" : "sgrp fold"} data-g=${l}><h3><button aria-expanded=${open ? "true" : "false"} @click=${() => { p.sgrpOpen = open ? null : id; p.requestUpdate(); }}><span>${l}</span><ha-icon icon="mdi:chevron-down"></ha-icon></button></h3>${open ? html`<div class="popup pinline pagep">${body[k]()}</div>` : nothing}</section>`; };
    return html`${tabs.map(([k, l]) => fold(k, l))}
      <div class="pgreset"><button @click=${() => p.savePage(key, null).then(() => { p.spage = { type: "page", key }; })}><ha-icon icon="mdi:restore"></ha-icon>${t("Deze pagina herstellen")}</button></div>`;
  }
  return html`<div class="popup wide pagep"><h2>${t("Pagina instellen")} ${hbtns(p, pop)}</h2><div class="big">${isHome ? t("Startpagina") : r.name}</div><div class="sub">${t("Titel, foto, kaarten en de meldingenregel van deze pagina")}</div>
    <div class="seg ptabs" role="tablist">${tabs.map(([k, l]) => html`<button role="tab" aria-selected=${k === tab ? "true" : "false"} class=${k === tab ? "on" : ""} @click=${() => p.openPopup({ ...pop, draft: d, tab: k })}>${l}</button>`)}</div>
    ${body[tab]()}
    <div class="foot"><div class="modes n3">
      <button class="on" @click=${() => commitPage(p, key, d)}>${t("Opslaan")}</button>
      <button @click=${() => p.savePage(key, null)}>${t("Herstel")}</button>
      <button data-close>${t("Annuleren")}</button></div></div></div>`;
}
/** a page's draft into the user settings: Save in the popup, every change in the studio's side panel */
export async function commitPage(p, key, d) {
  const isHome = key === "home", lk = lookFor(p), baseBg = () => { const c = p.rawConfig || p.config; return isHome ? pageBg(c, "home") : c.pages?.[key] || {}; };
  if (isHome) { const hm = { ...(p.userConfig?.home || {}), temperature: d.temperature, humidity: d.humidity, headerSensors: d.headerSensors }; if (hm.temperature !== p.userConfig?.home?.temperature || hm.humidity !== p.userConfig?.home?.humidity || JSON.stringify(hm.headerSensors) !== JSON.stringify(p.userConfig?.home?.headerSensors) || !!d.wxMobile !== !!p.config.home?.wxMobile) await p.saveGlobal({ home: { temperature: d.temperature, humidity: d.humidity, headerSensors: d.headerSensors, wxMobile: d.wxMobile || undefined } }); }
  const page = { title: d.title, image: d.image, dim: d.dim, bgBlur: d.bgBlur, bgPos: d.bgPos, bgMove: d.bgMove, wash: d.wash, washColor: d.washColor, washA: d.washA, weather: d.weather, cardRows: d.cardRows, showDown: d.showDown, bgMode: d.bgMode, times: (d.times || []).filter(x => x.from && x.image).length ? d.times.filter(x => x.from && x.image) : undefined, imageNight: d.imageNight, nightBy: d.nightBy, imageLit: d.imageLit, fx: (d.fx || []).filter(f => f.entity && f.at).length ? d.fx.filter(f => f.entity && f.at) : undefined, temperature: isHome ? undefined : d.temperature, humidity: isHome ? undefined : d.humidity, headerSensors: isHome ? undefined : d.headerSensors, lines: (d.lines || []).filter(l => l.text).length ? d.lines.filter(l => l.text) : undefined, hidden: d.hidden.length ? d.hidden : undefined, order: d.order.length ? d.order : undefined, ticker: Object.values(d.ticker).some(v => v === false) ? Object.fromEntries(Object.entries(d.ticker).filter(([, v]) => v === false)) : undefined, tickerSkip: d.tickerSkip.length ? d.tickerSkip : undefined, tickerWhen: d.tickerWhen, add: d.add, keep: d.keep, pills: d.pills, dyn: d.dyn && Object.keys(d.dyn).length ? d.dyn : undefined, widgets: d.widgets };
  // for some devices only: the page keeps the background all devices have, and this kind gets its own (none when it is the same)
  if (lk) { const b = baseBg(); for (const k of BG_KEYS) page[k] = b[k]; }
  await p.savePage(key, page, true);
  if (lk) { const b = baseBg(), c = p.rawConfig || p.config, same = BG_KEYS.every(k => JSON.stringify(d[k] ?? null) === JSON.stringify(b[k] ?? null)); await p.saveUser(same ? lookReset(c, lk, ["pages:" + key]) : lookPagePatch(c, lk, key, d)); }
  // "for all pages": the background of this page onto the home page and every room (photos, look; not the lights-on
  // photo and effects, they belong to one photo)
  if (d.applyAll) {
    const bg = { image: d.image, imageNight: d.imageNight, nightBy: d.nightBy, dim: d.dim, bgBlur: d.bgBlur, bgPos: d.bgPos, bgMove: d.bgMove, wash: d.wash, washColor: d.washColor, washA: d.washA, bgMode: d.bgMode === "live" ? undefined : d.bgMode, times: d.bgMode === "time" ? (d.times || []).filter(x => x.from && x.image) : undefined };
    if (lk) { let c = p.rawConfig || p.config; for (const k of ["home", ...p.rooms.map(x => x.id)]) if (k !== key) c = { ...c, ...lookPagePatch(c, lk, k, bg) }; await p.saveUser({ looks: c.looks }); return; }
    const pages = { ...(p.userConfig?.pages || {}) };
    for (const k of ["home", ...p.rooms.map(x => x.id)]) if (k !== key) { const n = { ...(pages[k] || {}), ...bg }; if (bg.bgMode !== "live" && n.bgMode === undefined) { delete n.imageLit; delete n.fx; } pages[k] = n; }
    await p.saveUser({ pages }); if (p.draft) p.draft = { ...p.draft, pages: p.rawConfig.pages };
  }
}
