import { phSheet, closeSheet } from "./studio.js";
import { birthdayDays, tickerCalendars } from "./extras2.js";
import { wasteFields } from "./waste-fields.js";
import { dynSettings } from "./dyn-settings.js";
import { saverSettings, saverSettingsStyles } from "./saver-settings.js";
import { festSettings } from "./fest-settings.js";
import { situationOf, SITUATION_LABEL } from "./situation.js";
// Settings page: edits a draft of the config and stores it per user with Home Assistant's
// frontend user-data storage (frontend/set_user_data). config.json stays the base; user data overrides it.
// The page is split into eight categories (left) so each topic stays small.
import { t, locale, LANGUAGES, timeOpts } from "./i18n.js";
import { attentionSettings } from "./attention-settings.js";
import { selectedDetectionTypes, detectionType } from "./detections.js";
import { detectionTypeFields, detectionSensorFields } from "./detection-settings.js";
import { html, nothing } from "lit";
import { labLook } from "./lab.js";
import { LOOK_KINDS, lookKind, withLook, lookPatch, lookReset, hasOwn } from "./looks.js";
import { domain, slug, roomSlug, SUFFIX, VERSION, labelClick } from "./util.js";
import { topbarFields } from "./topbar.js";
import { pagePanel } from "./popups.js";
import { addOpen, addSide, addButton } from "./addpanel.js";
import { bgEditor, bgLookFields, bgMoveField, washFields } from "./livephoto.js";
import { isAbstract } from "./abstract.js";
import { isLand } from "./saver-land.js";
import { planesReady, planesCfg, distText } from "./planes.js";
import { ROOM_PHOTO, HOME_PHOTO, homeOwn, pageBg, pageMode, toKind, landPages } from "./pagebg.js";
import { QUICK_TYPES, QUICK_DOMAINS, triggerCandidates, selfUpdate } from "./features.js";
import { headerSensorFields } from "./header-settings.js";
import { PAGES, OVERVIEW_PAGES } from "./pages.js";
import { mediaCandidates, jhAccounts, jhChoice } from "./integrations/medialib.js";
import { tmdbTest } from "./integrations/tmdb.js";
import { muPlayers } from "./integrations/musiclib.js";
import { phoReady, phoFolders, phoKeywords } from "./integrations/photolib.js";
import { defaultsGrid } from "./defaults.js";
import { dragRows } from "./drag.js";
import { changeButton, diffList, forgetDraft } from "./unsaved.js";
import { diagRows, diagStyles } from "./diag.js";
import { loadProfile, saveProfile, storing, watchProfile, viewing, profilesOn, isAdmin, people, HOUSE_GROUPS, HOUSE_TABS } from "./profiles.js";
import { iconInput } from "./iconpicker.js";
import { energyFields } from "./energy-fields.js";
import { timerScriptId, installTimerScript } from "./plugtimer.js";
import { themeEditor, parseTheme, themeChoice, builtIn, putBack, openThemes } from "./themes.js";

import { wxStyleOf } from "./sky.js";

export const USER_DATA_KEY = "hacasa_nova" + (SUFFIX ? "_dev" : "");

// carried over once when the key is empty: pre-release names, or (dev build) a copy of the real settings
const OLD_USER_DATA_KEYS = SUFFIX ? ["hacasa_nova"] : ["kamer_panel", "homio_panel"];
/** null = nothing stored yet. Throws when Home Assistant could not be asked (connection lost, HA starting):
 *  that must never look like an empty store, or the wizard opens and saving it wipes the real settings (#172) */
async function readOwn(hass) {
  const r = await hass.callWS({ type: "frontend/get_user_data", key: USER_DATA_KEY });
  if (r?.value) return r.value;
  for (const key of OLD_USER_DATA_KEYS) {
    const o = await hass.callWS({ type: "frontend/get_user_data", key });
    if (o?.value) { await hass.callWS({ type: "frontend/set_user_data", key: USER_DATA_KEY, value: o.value }); console.info(`[hacasa-nova] settings migrated from ${key}`); return o.value; }
  }
  return null;
}
/** the settings of whoever is shown (yours, or as an admin someone else's): the house's and the personal ones together (profiles.js) */
export async function loadUserConfig(hass) {
  const v = await loadProfile(hass, USER_DATA_KEY, () => readOwn(hass));
  if (!viewing()) LAST = v ?? null;
  return v;
}
/** save the settings; what was stored before goes into the history first, so a change that broke something can be undone.
 *  why: "restore", "import" or "reset" always gets its own entry (that is what makes those undoable too).
 *  was: the settings before this change, made the same way as value (see saveProfile) */
export const saveUserConfig = (hass, value, why, was) => storing(() => storeUserConfig(hass, value, why, was));
async function storeUserConfig(hass, value, why, was) {
  if (!viewing()) try { await remember(hass, value, why); } catch (e) { console.warn("[hacasa-nova] settings history not kept", e); }   // never in the way of saving
  const r = await saveProfile(hass, USER_DATA_KEY, value, v => hass.callWS({ type: "frontend/set_user_data", key: USER_DATA_KEY, value: v }), () => readOwn(hass), !!why, was);
  if (!viewing()) LAST = value;
  return r;
}

/** settings changed on another screen show up here without a reload (profiles.js) */
export const watchUserConfig = (hass, panel) => watchProfile(hass, USER_DATA_KEY, { ready: panel.ready, apply: u => { LAST = u; panel.apply(u); } });

/* ---------- earlier settings: the last versions, kept per user next to the settings (Settings → Backup and info) ---------- */
const HISTORY_KEY = USER_DATA_KEY + "_history", KEEP = 15, GAP = 10 * 60e3, MAX_SIZE = 1.5e6;
let LAST, HIST;   // the stored settings as last read or written; the history once read
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
async function readHistory(hass) {
  if (!HIST) { const r = await hass.callWS({ type: "frontend/get_user_data", key: HISTORY_KEY }); HIST = Array.isArray(r?.value) ? r.value : []; }
  return HIST;
}
async function remember(hass, next, why) {
  let prev = LAST;
  if (prev === undefined) prev = null;
  if (!prev || same(prev, next)) return;
  const list = [...await readHistory(hass)], what = Object.keys({ ...prev, ...(next || {}) }).filter(k => !same(prev[k], next?.[k])), head = list[0];
  // changes in a row (one card after another) share one entry: the settings from before the first of them
  if (head && !why && !head.why && Date.now() - head.last < GAP) list[0] = { ...head, last: Date.now(), what: [...new Set([...head.what, ...what])] };
  else list.unshift({ at: Date.now(), last: Date.now(), v: VERSION, why, what, value: prev });
  while (list.length > KEEP || (list.length > 1 && JSON.stringify(list).length > MAX_SIZE)) list.pop();
  await hass.callWS({ type: "frontend/set_user_data", key: HISTORY_KEY, value: list });
  HIST = list;
}
/** the history for the settings page: null while it is read (the page redraws then) */
export function settingsHistory(p) {
  if (HIST) return HIST;
  if (!settingsHistory.busy && p.hass) { settingsHistory.busy = true; readHistory(p.hass).catch(() => { HIST = []; }).finally(() => { settingsHistory.busy = false; p.requestUpdate(); }); }
  return null;
}
/** which part of the settings a stored key belongs to, as the settings page names it */
const AREAS = [
  [["theme", "themeMode", "themeCss", "themeKeep", "font", "reflect", "noReflect", "pageWeather", "cardRows", "sideMargin", "noMotion", "perfMode", "looks"], "Uiterlijk"],
  [["language", "timeFormat"], "Taal en tijd"],
  [["pages", "roomImage", "homeImage", "pageBg", "more"], "Pagina's"],
  [["rooms", "maxRooms", "title", "nav", "topbar"], "Bovenbalk"],
  [["fest"], "Feestdagen en seizoenen"],
  [["dyn", "devices"], "Dynamisch"],
  [["cards", "groups", "graphs", "templates", "wxStyle", "wxBack", "wxSky", "wxIcon"], "Kaarten"],
  [["home"], "Startpagina"],
];
const areaOf = k => AREAS.find(([keys]) => keys.includes(k))?.[1] || "overige";
function historyRows(p) {
  const list = settingsHistory(p);
  if (!list) return html`<div class="sval">${t("Laden…")}</div>`;
  if (!list.length) return html`<div class="sval">${t("Nog niets bewaard. Na je volgende wijziging kun je hier terug naar hoe het was.")}</div>`;
  const when = at => { const d = new Date(at), today = new Date().toDateString() === d.toDateString();
    return (today ? t("vandaag") : d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" })) + " · " + d.toLocaleTimeString(locale(), timeOpts()); };
  const why = { restore: t("vóór het terugzetten"), import: t("vóór het importeren"), reset: t("vóór het wissen") };
  return html`<ul class="rooms">${list.map(h => { const areas = [...new Set((h.what || []).map(areaOf))].map(a => a === "overige" ? t("overige instellingen") : t(a));
    return html`<li class="on"><span>${when(h.at)}<small>${h.why ? why[h.why] : t("daarna gewijzigd: {what}", { what: areas.join(", ") || "–" })}${h.v && h.v !== VERSION ? " · " + h.v : ""}</small></span>
      <button class="ib" title=${t("Terugzetten")} aria-label=${t("Terugzetten")} @click=${() => { if (confirm(t("De instellingen terugzetten naar {when}? Wat er nu staat, blijft in deze lijst bewaard.", { when: when(h.at) }))) p.restoreSettings(h.value); }}><ha-icon icon="mdi:restore"></ha-icon></button></li>`; })}</ul>`;
}

/** what `value` sets on top of `base`, at the depths mergeConfig merges: mergeConfig(base, diffConfig(value, base))
 *  gives the same config as mergeConfig(base, value). Saving only this keeps the card's YAML config and later
 *  default changes in effect for everything the user did not change (#198, item 4) */
export function diffConfig(value, base = {}) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const sub = (v, b, nested) => { const o = {}; for (const [k, x] of Object.entries(v)) {
    if (x === undefined) continue;
    if (nested?.[k] && x && typeof x === "object" && !Array.isArray(x) && b?.[k] && typeof b[k] === "object") { const d = sub(x, b[k], nested[k] === true ? null : nested[k]); if (Object.keys(d).length) o[k] = d; }
    else if (!same(x, b?.[k])) o[k] = x; }
    return o; };
  return sub(value || {}, base || {}, { home: { energy: true }, cards: true, pages: true });
}
/** deep-ish merge: home + home.energy, cards and pages are merged per key, everything else is replaced */
export function mergeConfig(...layers) {
  const out = {};
  for (const l of layers) { if (!l) continue; for (const [k, v] of Object.entries(l)) {
    if (k === "home" && v && typeof v === "object") out.home = { ...(out.home || {}), ...v, energy: { ...(out.home?.energy || {}), ...(v.energy || {}) } };
    else if ((k === "cards" || k === "pages") && v && typeof v === "object") out[k] = { ...(out[k] || {}), ...v };
    else out[k] = v; } }
  return out;
}

/* ---------- the look of some devices only (looks.js) ---------- */
export const kindName = k => ({ phone: t("telefoons"), tablet: t("tablets"), computer: t("computers") })[k];
/** the kind of device the look and background settings are for now, "" = all devices */
export const lookFor = p => LOOK_KINDS.includes(p._lookFor) ? p._lookFor : "";
/** where the bar above the preview isn't there (a phone, a small tablet): a switch for this kind of device */
export function lookScope(p) {
  if (innerWidth > 900) return nothing; const here = lookKind();
  return field(t("Alleen op {kind}", { kind: kindName(here) }), check(lookFor(p) === here, v => { p._lookFor = v ? here : null; p.requestUpdate(); }), t("aan: wat je hier verandert aan uiterlijk en achtergrond, geldt alleen op {kind}; de rest blijft op alle apparaten", { kind: kindName(here) }));
}

/* ---------- small form helpers ---------- */
/** while the settings search builds every category: the rows it meets ({ cat, grp, label, sub }), else null */
let INDEX = null, CUR_CAT = null, CUR_GRP = null;
/** with settings per person: can this user change what belongs to the whole house? */
export const houseEditable = () => isAdmin() || !profilesOn();
const HOUSE_NOTE = () => t("Geldt voor iedereen in huis; alleen een beheerder kan dit wijzigen");
/** the mark next to a setting of the whole house (nothing without settings per person) */
const houseMark = () => profilesOn() ? html`<em class="shouse" title=${HOUSE_NOTE()}><ha-icon icon="mdi:home-account"></ha-icon>${t("Hele huis")}</em>` : nothing;
/** the controls of a setting of the whole house: shown to everyone, but only an admin can use them (saving drops them otherwise) */
export const houseLock = (controls, note = false) => houseEditable() ? controls : html`${note ? html`<p class="hlnote"><ha-icon icon="mdi:home-account"></ha-icon><span>${HOUSE_NOTE()}</span></p>` : nothing}<fieldset class="hlock" disabled title=${HOUSE_NOTE()}>${controls}</fieldset>`;
export const field = (label, control, sub, mark = nothing) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label, sub }); return html`<label class="f" @click=${labelClick}><span>${label}${mark}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</label>`; };
/** a row like field() whose control is a button or holds several controls (a label would pass its clicks on to the first one) */
const fdiv = (label, control, sub) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label, sub }); return html`<div class="f"><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</div>`; };
export const text = (v, on, ph = "") => html`<input type="text" .value=${v ?? ""} placeholder=${ph} @change=${e => on(e.target.value || null)}>`;
const number = (v, on) => html`<input type="number" .value=${v ?? ""} @change=${e => on(e.target.value === "" ? null : +e.target.value)}>`;
export const check = (v, on, off = false) => html`<input type="checkbox" .checked=${!!v} ?disabled=${off} @change=${e => on(e.target.checked)}>`;
const sortByName = list => list.sort((a, b) => (a.attributes.friendly_name || a.entity_id).localeCompare(b.attributes.friendly_name || b.entity_id, locale()));
/** entities of one or more domains, sorted by name; built once per hass.states object (and language) instead of a
 *  filter + sort over every entity for each select on every render (#198, P3). Callers get a copy-free shared array */
const _byDomain = new WeakMap();
export const ofDomains = (hass, doms) => {
  let c = _byDomain.get(hass.states);
  if (!c || c.loc !== locale()) {
    const by = new Map();
    for (const s of Object.values(hass.states)) { const d = domain(s.entity_id); if (!by.has(d)) by.set(d, []); by.get(d).push(s); }
    c = { loc: locale(), by, lists: new Map() }; _byDomain.set(hass.states, c);
  }
  const key = Array.isArray(doms) ? doms.join() : doms;
  let list = c.lists.get(key);
  if (!list) { list = sortByName(String(key).split(",").flatMap(d => c.by.get(d) || [])); c.lists.set(key, list); }
  return list;
};
/** the draft and the config are replaced on every change, never edited in place, so each is serialised once for the
 *  "not saved" check instead of twice per render */
const _stripped = new WeakMap();
/** how many settings differ between two configs, counted per value (a list counts as one) */
const stripped = o => { if (!o || typeof o !== "object") return JSON.stringify(o); let v = _stripped.get(o); if (v === undefined) { v = JSON.stringify(o, (k, x) => x === undefined ? undefined : x); _stripped.set(o, v); } return v; };
export const select = (hass, dom, v, on, { empty = t("automatisch"), filter = null, none = false, resetOnChange = false } = {}) => {
  const all = ofDomains(hass, dom), opts = filter ? all.filter(filter) : all;
  return html`<select @change=${e => {
    const value = e.currentTarget.value || null;
    if (resetOnChange) e.currentTarget.value = "";
    on(value);
  }}><option value="" ?selected=${!v}>${empty}</option>${none ? html`<option value="none" ?selected=${v === "none"}>${t("Geen")}</option>` : nothing}${opts.map(s => html`<option value=${s.entity_id} ?selected=${s.entity_id === v}>${s.attributes.friendly_name || s.entity_id}</option>`)}</select>`;
};
export const selectDoms = (hass, doms, v, on, empty = t("kies")) => {
  const opts = ofDomains(hass, doms);
  return html`<select @change=${e => on(e.target.value || null)}><option value="">${empty}</option>${opts.map(s => html`<option value=${s.entity_id} ?selected=${s.entity_id === v}>${s.attributes.friendly_name || s.entity_id}</option>`)}</select>`;
};
/** pill choice; `def` is what applies when nothing is chosen and picking it stores nothing (marked "std") */
export const pills = (opts, cur, def, on) => html`<div class="seg">${opts.map(o => html`<button class=${(cur ?? def) === o.v ? "on" : ""} @click=${() => on(o.v === def ? undefined : o.v)}>${o.l}${o.v === def ? html`<sup>${t("std")}</sup>` : nothing}</button>`)}</div>`;
/** visibility condition (cards, status pills): a comparison on an entity state ("simple") or a Jinja template ("tpl"), plus
    "show when true / false". setMode(mode, patch) switches the mode and clears the other mode's fields; row(label, control, sub) lays out a line */
export const condFields = (draft, upd, mode, setMode, row, hint, listId = "hcn-entities") => html`
  ${row(t("Voorwaarde"), html`<div class="seg">${[["simple", t("Eenvoudig")], ["tpl", t("Template")]].map(([v, l]) => html`<button class=${mode === v ? "on" : ""} @click=${() => setMode(v, v === "simple" ? { tplVisible: undefined } : { visEntity: undefined, visOp: undefined, visValue: undefined })}>${l}</button>`)}</div>`, hint)}
  ${mode === "simple" ? html`
    ${row(t("Entiteit"), html`<input type="text" list=${listId} .value=${draft.visEntity || ""} placeholder="sensor.x" @change=${e => upd({ visEntity: e.target.value || undefined })}>`)}
    ${row(t("Vergelijking"), html`<div class="seg">${[["", t("is")], ["ne", t("is niet")], ["gt", t("groter dan")], ["lt", t("kleiner dan")]].map(([v, l]) => html`<button class=${(draft.visOp || "") === v ? "on" : ""} @click=${() => upd({ visOp: v || undefined })}>${l}</button>`)}</div>`)}
    ${row(t("Waarde"), html`<input type="text" .value=${draft.visValue ?? ""} placeholder="on" @change=${e => upd({ visValue: e.target.value === "" ? undefined : e.target.value })}>`, t("de staat van de entiteit, bv. on, off, 21.5"))}`
  : row(t("Template"), html`<input type="text" .value=${draft.tplVisible || ""} placeholder="{{ states('sensor.x') | int < 30 }}" @change=${e => upd({ tplVisible: e.target.value || undefined })}>`, t("Jinja; onwaar is false, 0, no, off, none of leeg, alles anders is waar"))}
  ${row(t("Tonen als"), html`<div class="seg two">${[[false, t("waar")], [true, t("onwaar")]].map(([v, l]) => html`<button class=${!!draft.tplVisibleInvert === v ? "on" : ""} @click=${() => upd({ tplVisibleInvert: v || undefined })}>${l}</button>`)}</div>`, t("zichtbaar als de voorwaarde dit oplevert"))}`;
/** chip list that toggles entity ids in/out of a list (null list = "all") */
const chips = (states, cur, allIds, setList, extra = () => nothing) => html`<div class="chips">${states.map(s => { const all = !cur; const on = all || cur.includes(s.entity_id);
  return html`<button class=${on ? "on" : ""} title=${s.entity_id} @click=${() => { const c = cur || allIds; setList(on ? c.filter(x => x !== s.entity_id) : [...c, s.entity_id]); }}>${s.attributes.friendly_name || s.entity_id}${extra(s)}</button>`; })}</div>`;

/** Holidays and seasons is a page of its own, opened from Appearance and from the options of a landscape: back goes to where you came from */
export function openFest(p) {
  const from = p.settings ? { stab: p.stab || "look", spage: p.spage || null, sgrpOpen: p.sgrpOpen } : null;
  if (!from && p.popup?.draft && !confirm(t("Wijzigingen niet opgeslagen. Toch sluiten?"))) return;
  p._festFrom = from; p.spage = null; p.sq = ""; p.stab = "fest"; p.sopen = true; p._festTry = p._festTime = null;
  if (!from) { p.popup = null; p.nav(p.pagePath("instellingen")); } p.requestUpdate(); toTop(p);
}
function leaveFest(p) { const f = p._festFrom; p._festFrom = p._festTry = p._festTime = null; p.stab = f?.stab || "look"; p.spage = f?.spage || null; if (f) p.sgrpOpen = f.sgrpOpen; p.requestUpdate(); toTop(p); }
/** the eight categories of the settings page (a list on the left, a list you tap into on phones). Only what counts for
 *  the whole panel, or what several cards share, lives here: what one card uses is in that card's settings
 *  (card-globals.js), what one page uses in its page settings. in: a page inside another category, not in the list itself */
export const CATEGORIES = () => [
  { id: "look", label: t("Weergave"), sub: t("taal, uiterlijk, bovenbalk en kamers, telefoon"), icon: "mdi:palette-outline" },
  { id: "saver", label: t("Schermbeveiliging"), sub: t("wat het scherm toont als niemand het gebruikt, wakker worden, nacht"), icon: "mdi:monitor-shimmer", note: t("Tik op een modus om hem links te zien; het vinkje zet hem aan.") },
  { id: "fest", label: t("Feestdagen en seizoenen"), sub: t("versiering op bijzondere dagen, en wat er bij het seizoen past"), icon: "mdi:party-popper", in: "look" },
  { id: "rooms", label: t("Pagina's"), sub: t("per pagina, extra pagina's, Meer-menu"), icon: "mdi:file-document-multiple-outline" },
  { id: "home", label: t("Startpagina"), sub: t("meldingen, aandacht, situatie, snelle acties"), icon: "mdi:home-outline", note: t("Wat de startpagina doet, naast de kaarten zelf.") },
  { id: "dyn", label: t("Dynamisch"), sub: t("wat vooraan staat, beweging volgen, per apparaat"), icon: "mdi:auto-fix", note: t("Het dashboard past zich aan aan wat er in huis gebeurt. Elke functie apart aan te zetten, en te beperken tot bepaalde apparaten.") },
  { id: "dev", label: t("Apparaten en gedrag"), sub: t("tikken, lampen, beweging, deurbel, modi"), icon: "mdi:gesture-tap" },
  { id: "conn", label: t("Verbindingen"), sub: t("energie, agenda's, afval, media"), icon: "mdi:connection", note: t("Gegevens die meerdere kaarten en pagina's gebruiken. Eén keer instellen, elke kaart neemt ze over.") },
  { id: "cards", label: t("Kaarten"), sub: t("instellingen per kaart, templatekaarten"), icon: "mdi:cards-outline", note: t("Wat maar één kaart gebruikt, stel je in op die kaart: ⋯ → Kaart instellen, of tik erop in de bewerkmodus.") },
  { id: "about", label: t("Back-up en info"), sub: t("bestand, versie, opnieuw beginnen"), icon: "mdi:information-outline" },
];
/** on a phone the list and a category share the screen: start each at the top */
const toTop = p => requestAnimationFrame(() => { const c = p.shadowRoot?.querySelector(".settings.side .scols") || p.shadowRoot?.querySelector(".settings .scontent"); if (c) c.scrollTop = 0; });
/** the tab ids before 3.2, should anything still set one */
const OLD_TABS = { algemeen: "look", paginas: "rooms", kamers: "rooms", meer: "rooms", startpagina: "home", acties: "home", standaard: "dev", meldingen: "dev", modi: "dev", media: "conn", agenda: "conn", energie: "conn", templates: "cards", kaarten: "cards" };

export function renderSettings(p) {
  // with settings per person, someone who isn't an admin doesn't see what belongs to the whole house (profiles.js);
  // an admin sees it marked, because it changes the dashboard of everyone
  const split = profilesOn(), admin = isAdmin(), houseG = new Set([...HOUSE_GROUPS].map(x => t(x)));
  const hass = p.hass, d = p.draft, cats = CATEGORIES().filter(c => admin || !split || !HOUSE_TABS.has(c.id));
  const tab = cats.some(x => x.id === p.stab) ? p.stab : OLD_TABS[p.stab] || "look", cat = cats.find(c => c.id === tab);
  const setAll = patch => { p.sundo = [...(p.sundo || []), d].slice(-60); p.draft = { ...d, ...patch }; };   // several settings, one undo step
  const set = (k, v) => { p.sundo = [...(p.sundo || []), d].slice(-60); p.draft = { ...d, [k]: v }; };   // each change is one undo step
  const setHome = (k, v) => set("home", { ...(d.home || {}), [k]: v });
  const setEnergy = (k, v) => setHome("energy", { ...(d.home?.energy || {}), [k]: v });
  const setBell = (k, v) => setHome("doorbell", { ...(d.home?.doorbell || {}), [k]: v });
  const setNp = (k, v) => setHome("nowPlaying", { ...(d.home?.nowPlaying || {}), [k]: v });

  // rooms: ordered list of selected areas + the rest
  const areas = Object.values(hass.areas || {}).map(a => ({ id: a.area_id, name: a.name, slug: roomSlug(a.name, a.area_id) }));
  const selected = Array.isArray(d.rooms) ? d.rooms.map(k => areas.find(a => a.id === k || a.slug === k || a.name === k)).filter(Boolean) : p.rooms.map(r => areas.find(a => a.id === r.id)).filter(Boolean);
  const rest = areas.filter(a => !selected.some(s => s.id === a.id)).sort((a, b) => a.name.localeCompare(b.name, locale()));
  const setRooms = list => set("rooms", list.map(a => a.id));
  const move = (i, dir) => { const l = [...selected]; const j = i + dir; if (j < 0 || j >= l.length) return; [l[i], l[j]] = [l[j], l[i]]; setRooms(l); };

  const modes = d.modes || [], setMode = (i, k, v) => set("modes", modes.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const more = d.more || [], setMore = (i, k, v) => set("more", more.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const quick = d.home?.quick || [], setQuick = (i, k, v) => setHome("quick", quick.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const calendars = ofDomains(hass, "calendar");
  const motion = p.rooms.flatMap(r => {
    const extra = selectedDetectionTypes(d, r.id) !== null ? r.ents.all.filter(e => detectionType(e, d)) : [];
    return [...new Map([...r.ents.motion, ...extra].map(e => [e.id, e])).values()].map(e => ({ ...e.state, attributes: e.state?.attributes || {}, entity_id: e.id, room: r }));
  });

  const base = p.baseConfig || p.config, dirty = stripped(d) !== stripped(base), side = !!p.studio, nChg = dirty ? Math.max(1, diffList(d, base).length) : 0;
  /** a group: a small heading over one rounded list of rows. The body is a function so the search can tell which group a row is in */
  const grp = (title, body, { meta = "", foot = "", bare = false, wide = false } = {}) => {
    if (split && houseG.has(title)) { if (!admin) return nothing; meta = html`${houseMark()}${meta ? html` ${meta}` : nothing}`; }
    if (INDEX) { CUR_GRP = title; INDEX.push({ cat: CUR_CAT, grp: title, label: title }); }
    // the studio's side panel folds every group: one open at a time, the rest closed (the search still sees them all)
    const fold = side && !INDEX, id = tab + "|" + title, open = !fold || p.sgrpOpen === id, b = open ? body() : nothing;
    const m = meta ? html`<small>${meta}</small>` : nothing;
    if (fold) return html`<section class=${open ? "sgrp fold open" : "sgrp fold"} data-g=${title}><h3><button aria-expanded=${open ? "true" : "false"} @click=${() => { p.sgrpOpen = open ? null : id; p.requestUpdate(); }}><span>${title}</span>${m}<ha-icon icon="mdi:chevron-down"></ha-icon></button></h3>${open ? html`${bare ? b : html`<div class="list">${b}</div>`}${foot ? html`<p class="sfoot">${foot}</p>` : nothing}` : nothing}</section>`;
    return html`<section class=${wide ? "sgrp wide" : "sgrp"} data-g=${title}><h3>${title}${m}</h3>${bare ? b : html`<div class="list">${b}</div>`}${foot ? html`<p class="sfoot">${foot}</p>` : nothing}</section>`;
  };
  /** between the groups: one that opens a page of its own */
  const goRow = (title, state, onclick, sub) => INDEX ? nothing : side ? html`<section class="sgrp fold" data-g=${title}><h3><button @click=${onclick}><span>${title}</span><small>${state}</small><ha-icon icon="mdi:chevron-right"></ha-icon></button></h3></section>`
    : html`<section class="sgrp" data-g=${title}><h3>${title}</h3><div class="list">${fdiv(title, html`<button @click=${onclick}>${t("Instellen")}</button>`, sub)}</div></section>`;
  const go = (label, onclick) => html`<button @click=${onclick}>${label}</button>`;
  const pageName = key => key === "home" ? t("Startpagina") : (p.rooms.find(r => r.id === key)?.name || key);
  const cardSummary = c => [c.hideWarn && t("waarschuwing uit"), c.hideUv && t("UV uit"), c.hideAqi && t("luchtkwaliteit uit"), c.name && t("naam: {n}", { n: c.name }), c.icon && t("icoon: {n}", { n: c.icon }), c.tap === "popup" && t("tikken opent details"), c.confirm && t("Eerst bevestigen").toLowerCase(), c.measureOnly && t("Alleen meten").toLowerCase(), c.hidden && t("verborgen"), c.showOn === "phone" && t("alleen op telefoon"), c.showOn === "desktop" && t("alleen op tablet en computer"), c.noColor && t("kleur uit"), c.noArt && t("albumhoes uit"), c.noMode && t("modusknoppen uit"), c.noPreset && t("thuis/weg uit"), c.live && t("live beeld"), c.noAppliance && t("apparaatfuncties uit"), c.threshold != null && t("drempel {n} W", { n: c.threshold })].filter(Boolean).join(" · ");
  const ename = id => id && hass.states[id] ? hass.states[id].attributes.friendly_name || id : null;
  const phOn = phoReady(p) || d.photos?.off === true, muOn = muPlayers(p).length > 0 || !!d.music;
  const su = selfUpdate(p);
  const tbc = d.topbar || {}, setTb = (k, v) => set("topbar", { ...tbc, [k]: v });

  // the background of every page without one of its own: its photo in roomImage, the rest (kind, night, times, look) in pageBg
  const defBg = (dd = d, sa = setAll) => {   // dd, sa: the settings and setter of one kind of device (its own look, looks.js)
    const d = dd, setAll = sa;
    const b = { ...(d.pageBg || {}), image: !d.roomImage || d.roomImage === ROOM_PHOTO ? undefined : d.roomImage }, mode = b.bgMode && b.bgMode !== "one" ? b.bgMode : isLand(b.image) ? "land" : "one";
    const upd = patch => { const { image, ...rest } = { ...b, ...patch }, keep = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== undefined)); setAll({ roomImage: image || ROOM_PHOTO, pageBg: Object.keys(keep).length ? keep : undefined }); };
    const tl = (b.times || []).filter(x => x.image), imgs = mode === "time" && tl.length ? tl.map(x => x.image) : mode === "daynight" ? [b.image, b.imageNight || b.image] : [b.image];
    return html`<div class="popup pinline bgdef"><div class="ptab">
      ${bgEditor(p, { d: b, upd, mode, modes: ["one", "land", "daynight", "time"], tryAt: "page:", setMode: k => { const n = toKind(p._bgKindDef || (p._bgKindDef = {}), b, k); upd({ ...n, bgMode: n.bgMode === "one" ? undefined : n.bgMode }); }, none: t("Foto per kamer"), placeholder: ROOM_PHOTO,
        pick: (cur, fn) => p.openPopup({ type: "photopick", cur, pick: id => { upd(fn(id)); p.popup = null; } }) })}
      ${imgs.some(isAbstract) ? html`<div class="form">${bgMoveField(p, b, upd, undefined, imgs.some(isLand))}</div>` : nothing}
      ${imgs.every(x => isAbstract(x) && !isLand(x)) ? nothing : html`<div class="form">${bgLookFields(p, b, upd, { crop: !imgs.every(isAbstract), live: "" })}</div>`}
      <div class="form">${washFields(p, b, upd, { live: "" })}</div>
    </div></div>`;
  };

  // the look and the backgrounds for some devices only (looks.js): lk = "" (all devices) or the kind picked above the preview
  // (p._lookFor), or on a screen without that bar the switch below; ld = what that kind shows, lset / lsetAll write into its own look
  const lk = lookFor(p), ld = lk ? withLook(d, lk) : d;
  const lset = lk ? (k, v) => setAll(lookPatch(d, lk, { [k]: v })) : set, lsetAll = lk ? patch => setAll(lookPatch(d, lk, patch)) : setAll;
  const scopeRow = () => lookScope(p);
  /** next to a setting this kind has of its own: back to what all devices have */
  const lmark = keys => lk && hasOwn(d, lk, keys) ? html`<button class="lkown" title=${t("Eigen op {kind}: terug naar alle apparaten", { kind: kindName(lk) })} aria-label=${t("Eigen op {kind}: terug naar alle apparaten", { kind: kindName(lk) })} @click=${e => { e.preventDefault(); e.stopPropagation(); setAll(lookReset(d, lk, keys)); }}><ha-icon icon="mdi:restore"></ha-icon></button>` : nothing;
  const LMARK = { [t("Thema")]: ["theme", "themeCss", "themeKeep"], [t("Kleurmodus")]: ["themeMode"], [t("Weerspiegeling")]: ["reflect", "noReflect"], [t("Lettertype")]: ["font"], [t("Weer op de pagina")]: ["pageWeather"], [t("Rijen kaarten")]: ["cardRows"], [t("Zijmarges")]: ["sideMargin"], [t("Animaties")]: ["noMotion"], [t("Prestatiemodus")]: ["perfMode"] };
  const lf = (label, control, sub) => field(label, control, sub, LMARK[label] ? lmark(LMARK[label]) : nothing);

  const content = {
    look: () => html`
      ${grp(t("Taal en tijd"), () => html`
        ${field(t("Taal"), html`<select @change=${e => set("language", e.target.value || undefined)}><option value="" ?selected=${!d.language}>${t("automatisch (taal van Home Assistant)")}</option>${Object.entries(LANGUAGES).map(([k, l]) => html`<option value=${k} ?selected=${d.language === k}>${l}</option>`)}</select>`, t("direct zichtbaar na opslaan"))}
        ${field(t("Tijdnotatie"), html`<select @change=${e => set("timeFormat", e.target.value || undefined)}><option value="" ?selected=${!d.timeFormat}>${t("automatisch (zoals Home Assistant)")}</option><option value="12" ?selected=${d.timeFormat === "12"}>${t("12-uurs (2:30 PM)")}</option><option value="24" ?selected=${d.timeFormat === "24"}>${t("24-uurs (14:30)")}</option></select>`, t("automatisch volgt de tijdnotatie in je Home Assistant-profiel"))}`)}
      ${grp(t("Uiterlijk"), () => html`
        ${scopeRow()}
        ${labLook({ ld, lset, field, mark: lmark })}
        ${lf(t("Thema"), pills([{ v: "", l: "Nova" }, { v: "classic", l: "Classic" }, ...(lk ? [] : [{ v: "community", l: t("Community") }])], themeChoice(ld), "", v => { if (v === "community") { openThemes(p, "gallery"); toTop(p); } else lsetAll(builtIn(ld, v)); }), t("Nova: glas over de foto; Classic: effen kaarten, de foto blijft de achtergrond; Community: thema's die anderen hebben gemaakt"))}
        ${lk ? nothing : field(t("Eigen thema"), html`<span class="hct-own">${!ld.themeCss && ld.themeKeep ? html`<button class="hct-open" @click=${() => lsetAll(putBack(ld))}><ha-icon icon="mdi:backup-restore"></ha-icon>${t("{name} terugzetten", { name: parseTheme(ld.themeKeep).meta.name || t("Mijn thema") })}</button>` : nothing}<button class=${themeChoice(ld) === "own" ? "hct-open on" : "hct-open"} @click=${() => { openThemes(p); toTop(p); }}><ha-icon icon="mdi:palette-outline"></ha-icon>${ld.themeCss ? parseTheme(ld.themeCss).meta.name || t("Mijn thema") : t("Thema aanpassen")}<ha-icon icon="mdi:chevron-right"></ha-icon></button></span>`, t("maak je eigen thema of pas er een aan: kleuren, vormen en eigen CSS, met het voorbeeld ernaast"))}
        ${ld.theme === "classic" ? lf(t("Kleurmodus"), pills([{ v: "", l: t("automatisch") }, { v: "light", l: t("licht") }, { v: "dark", l: t("donker") }, { v: "sun", l: t("met de zon") }], ld.themeMode === "auto" ? "" : ld.themeMode || "", "", v => lset("themeMode", v)), t("automatisch volgt de donkere modus van Home Assistant; met de zon is licht overdag en donker na zonsondergang"))
          : lf(t("Kleurmodus"), pills([{ v: "", l: t("donker") }, { v: "light", l: t("licht") }, { v: "auto", l: t("automatisch") }, { v: "sun", l: t("met de zon") }], ld.themeMode === "dark" ? "" : ld.themeMode || "", "", v => lset("themeMode", v || undefined)), t("licht: heldere glazen kaarten met donkere tekst; automatisch volgt de donkere modus van Home Assistant; met de zon is licht overdag en donker na zonsondergang"))}
        ${lf(t("Weerspiegeling"), check(ld.reflect ?? (ld.theme === "classic" && !ld.noReflect), v => lset("reflect", v)), CSS.supports("font", "-apple-system-body") ? t("niet in Safari en op de iPad: die tekenen kaarten met een spiegeling niet goed") : t("een zachte, wazige spiegeling van de kaarten eronder, zoals op een tafelblad; op een groot scherm"))}
        ${lf(t("Lettertype"), html`<select @change=${e => lset("font", e.target.value || undefined)}><option value="" ?selected=${!ld.font}>${t("Hanken Grotesk (meegeleverd)")}</option><option value="system" ?selected=${ld.font === "system"}>${t("systeemlettertype")}</option></select>`, t("Hanken Grotesk zit in HaCasa Nova zelf, er wordt niets van internet geladen"))}
        ${(land => lf(t("Weer op de pagina"), check(!!ld.pageWeather && land !== "all", v => lset("pageWeather", v || undefined), land === "all"), land === "all" ? t("staat uit: je pagina's hebben een levend landschap, en dat heeft zijn eigen weer") : t("regen, sneeuw, mist en druppels op het raam over de foto, achter de kaarten; per pagina aan of uit te zetten") + (land ? " · " + t("niet op pagina's met een levend landschap, dat heeft zijn eigen weer") : "")))(landPages(p, ld))}
        ${lf(t("Rijen kaarten"), pills([{ v: "", l: t("1 rij") }, { v: "2", l: t("2 rijen") }], ld.cardRows === 2 ? "2" : "", "", v => lset("cardRows", v ? 2 : undefined)), t("op een groot scherm; de kaarten worden kleiner om te passen, op een laag scherm blijft het één rij"))}
        ${lf(t("Zijmarges"), pills([{ v: "narrow", l: t("smal") }, { v: "", l: t("normaal") }, { v: "wide", l: t("breed") }], ld.sideMargin || "", "", v => lset("sideMargin", v || undefined)), t("de ruimte links en rechts van de pagina, op een groot scherm; de kaarten houden hun grootte"))}
        ${lf(t("Animaties"), check(!ld.noMotion, v => lset("noMotion", v ? undefined : true)), t("overgangen en kleine bewegingen; uit = alles direct, handig op een trage wandtablet"))}
        ${lf(t("Prestatiemodus"), check(!!ld.perfMode, v => lset("perfMode", v ? true : undefined)), t("voor een trage wandtablet: geen live vervaging achter de kaarten, de foto staat stil"))}`)}
      ${goRow(t("Feestdagen en seizoenen"), d.fest?.days || d.fest?.seasons ? t("aan") : t("uit"), () => openFest(p), t("versiering op bijzondere dagen, en wat er bij het seizoen past"))}
      ${grp(t("Bovenbalk"), () => html`
        ${split && !admin ? nothing : field(t("Titel"), text(d.title, v => set("title", v), t("Thuis") + "."), t("linksboven in de navigatie"))}
        ${field(t("Navigatie"), html`<select @change=${e => set("navMode", e.target.value || undefined)}><option value="" ?selected=${d.navMode !== "floors"}>${t("per kamer")}</option><option value="floors" ?selected=${d.navMode === "floors"}>${t("per verdieping, kamers in een uitklapmenu")}</option></select>`, Object.keys(hass.floors || {}).length ? t("verdiepingen komen uit Home Assistant (Instellingen › Ruimtes)") : t("nog geen verdiepingen in Home Assistant: maak ze aan bij Instellingen › Ruimtes"))}
        ${!Array.isArray(d.rooms) ? field(t("Maximum"), number(d.maxRooms, v => set("maxRooms", v || undefined)), t("alleen in de automatische stand: leeg = alle ruimtes met apparaten (3.0 stopte stil bij 9)")) : nothing}
        ${fdiv(t("Kamers in de navigatie"), html`<span class="sval">${d.dyn?.activeRooms?.on ? t("{n} zichtbaar · volgorde volgt wat er aan staat", { n: selected.length }) : t("{n} zichtbaar · volgorde = navigatie", { n: selected.length })}</span>`, t("welke kamers in het midden staan en in welke volgorde; ook de kamerpagina's"))}
        <ul class="rooms" data-drag>
        ${selected.map((a, i) => html`<li class=${p.roomDrag === a.id ? "on drag" : "on"} data-k=${a.id}><span class="grip" title=${t("Sleep om te verplaatsen")} @pointerdown=${ev => dragRows(ev, a.id, order => { p.roomDrag = a.id; setRooms(order.map(id => selected.find(x => x.id === id))); }, order => { p.roomDrag = null; setRooms(order.map(id => selected.find(x => x.id === id))); })}><ha-icon icon="mdi:drag"></ha-icon></span><span>${a.name}</span>
          <button title=${t("Omhoog")} @click=${() => move(i, -1)}>↑</button><button title=${t("Omlaag")} @click=${() => move(i, 1)}>↓</button>
          <button title=${t("Verbergen")} @click=${() => setRooms(selected.filter(x => x.id !== a.id))}>×</button></li>`)}
        ${rest.map(a => html`<li><span>${a.name}</span><button title=${t("Tonen")} @click=${() => setRooms([...selected, a])}>+</button></li>`)}
        </ul>
        ${topbarFields(p, tbc, setTb, field)}`, { foot: t("de naam linksboven, de kamers in het midden en de knoppen rechtsboven, naast de klok") })}
      ${grp(t("Op telefoon"), () => html`
        ${field(t("Balk op telefoon"), pills([{ v: "", l: t("onderaan") }, { v: "top", l: t("bovenaan") }], d.phoneNav, "", v => set("phoneNav", v)), t("onderaan: thuis, kamers, twee sneltoetsen en meer; bovenaan: menu- en zoekknop in de bovenbalk zoals in 3.0"))}
        ${d.phoneNav !== "top" ? [0, 1].map(i => field(t("Sneltoets {n}", { n: i + 1 }), html`<select @change=${e => { const cur = d.bottomTabs || ["sensoren", "energie"]; const next = [...cur]; next[i] = e.target.value; set("bottomTabs", next); }}><option value="" ?selected=${(d.bottomTabs || ["sensoren", "energie"])[i] === ""}>${t("geen")}</option>${Object.entries(PAGES).map(([k, v]) => html`<option value=${k} ?selected=${(d.bottomTabs || ["sensoren", "energie"])[i] === k}>${t(v.label)}</option>`)}</select>`, i === 0 ? t("pagina's in de balk onderaan, naast de kamers") : "")) : nothing}
        ${d.navMode === "floors" ? field(t("Menu op telefoon"), html`<select @change=${e => set("navExpand", e.target.value ? true : undefined)}><option value="" ?selected=${!d.navExpand}>${t("verdieping uitklappen met tikken")}</option><option value="1" ?selected=${!!d.navExpand}>${t("alle verdiepingen uitgeklapt")}</option></select>`, t("hoe de kamers in het menu op telefoon en tablet staan")) : nothing}`)}
      ${grp(t("Zwevende mediaspeler"), () => html`
        ${field(t("Tonen"), check(!!d.home?.nowPlaying?.on, v => setNp("on", v || undefined)))}
        ${field(t("Speler"), select(hass, "media_player", d.home?.nowPlaying?.player, v => setNp("player", v || undefined), { empty: t("de speler die nu speelt") }))}
        ${field(t("Laatste nummer laten staan"), check(!!d.home?.nowPlaying?.keep, v => setNp("keep", v || undefined)), t("anders verdwijnt de balk als er niets speelt"))}`, { foot: t("op telefoons een nu-speelt-balk boven de navigatie; tik erop voor de bediening") })}
    `,
    rooms: () => html`
      ${grp(t("Standaardachtergrond"), () => html`${innerWidth <= 900 || lk ? html`<div class="list">${scopeRow()}${lk ? fdiv(t("Op {kind}", { kind: kindName(lk) }), hasOwn(d, lk, ["roomImage", "pageBg"]) ? html`<span class="sval">${t("eigen achtergrond")}</span>${lmark(["roomImage", "pageBg"])}` : html`<span class="sval">${t("zoals alle apparaten")}</span>`, t("wat je hieronder kiest, geldt alleen op {kind}", { kind: kindName(lk) })) : nothing}</div>` : nothing}${defBg(ld, lsetAll)}`, { bare: true, foot: t("voor de startpagina en elke kamer zonder eigen achtergrond; een eigen achtergrond kies je per pagina met het tandwiel. In een pad wordt {slug} de naam van de kamer.", { slug: "{slug}" }) })}
      ${grp(t("Pagina's"), () => html`
        <ul class="rooms">${["home", ...p.rooms.map(r => r.id)].map(key => { const pc = d.pages?.[key] || {}; const n = (pc.hidden || []).length, o = (pc.order || []).length, tk = Object.values(pc.ticker || {}).filter(v => v === false).length;
          return html`<li class="on"><span>${pageName(key)}<small>${[pc.title && t("titel: {t}", { t: pc.title }), pageMode(pageBg(d, key)) !== "default" && t("eigen achtergrond"), n && t("{n} verborgen", { n }), o && t("eigen volgorde"), tk && t("{n} meldingen uit", { n: tk }), (pc.lines || []).length && t("{n} eigen regels", { n: pc.lines.length })].filter(Boolean).join(" · ") || t("standaard")}</small></span>
            ${Object.keys(pc).length || (key === "home" && homeOwn(d)) ? html`<button class="ib" title=${t("Herstel")} aria-label=${t("Herstel")} @click=${() => { const pages = { ...d.pages }; delete pages[key]; setAll({ pages, ...(key === "home" && homeOwn(d) ? { homeImage: HOME_PHOTO } : {}) }); }}><ha-icon icon="mdi:restore"></ha-icon></button>` : nothing}<button class="ib" title=${t("Instellingen")} aria-label=${t("Instellingen")} @click=${() => p.openPopup({ type: "page", key })}><ha-icon icon="mdi:cog-outline"></ha-icon></button></li>`; })}
          <li class="on"><span>${t("Sensoren")}</span><button class="ib" title=${t("Instellingen")} aria-label=${t("Instellingen")} @click=${() => p.openPopup({ type: "sensorPageSettings" })}><ha-icon icon="mdi:cog-outline"></ha-icon></button></li></ul>`,
        { foot: t("per pagina: titel, foto, kop, kaarten en de meldingenregel. Sneller: houd de titel van een pagina ingedrukt.") })}
      ${grp(t("Extra pagina's"), () => [["media", t("Mediatheek"), t("films en series van je mediaserver"), true], ["music", t("Muziek"), t("je bibliotheek uit Music Assistant"), muOn], ["photos", t("Foto's"), t("uit de mediabronnen van Home Assistant"), phOn]].filter(x => x[3]).map(([k, l, sub]) => { const c = d[k] || {}, cur = c.off === true ? "off" : c.room === false ? "more" : "bar";
          return field(l, houseLock(pills([{ v: "bar", l: t("in de kamerbalk") }, { v: "more", l: t("onder Meer") }, { v: "off", l: t("uit") }], cur, "bar", v => set(k, { ...c, off: v === "off" ? true : undefined, room: v === "more" ? false : undefined }))),
            houseEditable() ? sub : `${sub} · ${t("alleen een beheerder kan dit wijzigen")}`, houseMark()); }).concat(
          // the overview pages: under More unless moved into the room bar or switched off
          OVERVIEW_PAGES.map(k => { const pm = d.pageModes || {}, cur = pm[k] || "more";
            return field(t(PAGES[k].label), pills([{ v: "bar", l: t("in de kamerbalk") }, { v: "more", l: t("onder Meer") }, { v: "off", l: t("uit") }], cur, "more", v => { const next = { ...pm, [k]: v === "more" ? undefined : v }; set("pageModes", Object.values(next).some(Boolean) ? next : undefined); }), t(PAGES[k].sub)); })),
        { foot: t("in de kamerbalk: als laatste kamer; onder Meer: via het Meer-menu; uit: ook geen kaart op de startpagina") })}
      ${(accs => { if (accs.length < 2 || d.media?.off === true) return nothing;   // personal: everyone picks their own, also who isn't an admin
        const who = viewing() || hass.user?.id, has = jhChoice(p, d), cur = accs.some(a => a.id === has) ? has : "", name = viewing() ? p._people?.find(x => x.id === who)?.name : hass.user?.name;
        return grp(t("Jellyfin-account"), () => field(name || t("Jellyfin-account"), html`<select @change=${e => set("jellyfin", e.target.value || (jhChoice(p, { media: d.media }) ? "" : undefined))}><option value="" ?selected=${!cur}>${t("standaard (de eerste)")}</option>${accs.map(a => html`<option value=${a.id} ?selected=${a.id === cur}>${a.name}</option>`)}</select>`,
          t("Verder kijken, Volgende aflevering, gezien en favorieten komen van dit account"))); })(jhAccounts(p))}
      ${grp(t("Meer-menu"), () => html`
        ${more.map((m, i) => html`<div class="row r4">${text(m.label, v => setMore(i, "label", v), "label")}${iconInput(p, m.icon, v => setMore(i, "icon", v), "mdi:link")}${text(m.path, v => setMore(i, "path", v), "/pad")}<button @click=${() => set("more", more.filter((_, j) => j !== i))}>×</button></div>`)}
        <button class="add" @click=${() => set("more", [...more, { label: "", icon: "mdi:link", path: "/" }])}>${t("+ pagina")}</button>`, { foot: t("eigen links naast de ingebouwde pagina's") })}`,

    home: () => html`
      <div class="sbanner"><ha-icon icon="mdi:arrow-decision-outline"></ha-icon><div><b>${t("Kaartinstellingen staan nu op de kaart.")}</b> ${t("Weer, thermostaat, alarm, scènes, verjaardagen en foto's stel je in op de kaart zelf; de kop van de startpagina in de pagina-instellingen.")}</div><button @click=${() => { p.stab = "cards"; }}>${t("Naar de kaarten")}</button></div>
      ${grp(t("Regel onder de begroeting"), () => html`
        ${calendars.length ? (() => { const sel = calendars.filter(c => !d.home?.calendars || d.home.calendars.includes(c.entity_id)), ids = sel.map(c => c.entity_id);
          return field(t("Agenda's"), html`${chips(sel, tickerCalendars(hass, d.home, ids), ids, l => setHome("tickerCalendars", l))}${d.home?.tickerCalendars ? html`<button class="add" @click=${() => setHome("tickerCalendars", undefined)}>${t("standaard")}</button>` : nothing}`, t("standaard alle behalve afvalkalenders, want ophaaldagen hebben hun eigen regel")); })() : nothing}
        ${fdiv(t("Weerbronnen"), go(t("Weerkaart"), () => p.openCardForm("weather")), t("waarschuwingen, UV, luchtkwaliteit en pollen stel je in op de weerkaart"))}
        ${fdiv(t("Wat de regel toont"), go(t("Instellen"), () => p.openPopup({ type: "page", key: "home" })), t("per soort melding aan of uit, in de pagina-instellingen"))}`)}
      ${grp(t("Kop, titel en foto"), () => fdiv(t("Pagina-instellingen"), go(t("Instellen"), () => p.openPopup({ type: "page", key: "home" })), t("temperatuur, luchtvochtigheid en extra waarden in de kop, net als bij elke andere pagina")))}
      ${grp(t("Aandacht"), () => attentionSettings(p, d.home, rules => setHome("attention", rules), value => setHome("lowBattery", value)))}
      ${grp(t("Situatie"), () => html`
        ${field(t("Startpagina volgt de situatie"), html`<div class="two">${check(!!d.situations, v => set("situations", v || undefined))}${d.situations ? html`<small>${t("nu: {s}", { s: SITUATION_LABEL()[situationOf({ config: d, hass, home: p.home })] })}</small>` : nothing}</div>`, t("ochtend: weer, agenda en afval eerst; avond: scènes, klimaat en ‘Alles dicht?’; nacht: ‘Alles dicht?’ en beveiliging; niemand thuis: beveiliging en energie; de rest houdt zijn volgorde"))}
        ${d.situations ? field(t("Nachts dimmen"), check(d.nightDim !== false, v => set("nightDim", v ? undefined : false)), t("’s nachts een gedimde foto en alleen ‘Alles dicht?’, beveiliging, klimaat en camera's; andere kaarten via ‘’s Nachts’ in hun kaartinstellingen; bij beweging of een deur die opengaat licht de beveiliging op")) : nothing}
        ${d.situations ? field(t("Voordeur"), select(hass, "binary_sensor", d.leavingDoor, v => set("leavingDoor", v || undefined), { empty: t("elke deur"), filter: s => ["door", "garage_door", "opening"].includes(s.attributes.device_class) }), t("gaat die open terwijl er nog iets aan is, dan komt ‘Alles dicht?’ voor een paar minuten vooraan, met de knop ‘Ik ga weg’")) : nothing}
        ${d.situations && p.home?.alarm ? field(t("‘Ik ga weg’ zet het alarm aan"), check(!!d.leavingArm, v => set("leavingArm", v || undefined)), t("schakelt ook het alarm in op afwezig; vraagt het alarm een code, dan via de beveiliging")) : nothing}
        ${d.situations ? field(t("Situatie uit helper"), select(hass, "input_select", d.situationEntity, v => set("situationEntity", v || undefined), { empty: t("automatisch (klok en aanwezigheid)") }), t("een input_select met de opties morning, day, evening, night, away; leeg = automatisch")) : nothing}`)}
      ${grp(t("Snelle acties"), () => html`
        ${quick.map((q, i) => html`<div class="row quick">${text(q.label, v => setQuick(i, "label", v), "label")}${iconInput(p, q.icon, v => setQuick(i, "icon", v), "mdi:flash-outline")}
          <select @change=${e => setQuick(i, "type", e.target.value)}>${Object.entries(QUICK_TYPES()).map(([k, l]) => html`<option value=${k} ?selected=${(q.type || "scene") === k}>${l}</option>`)}</select>
          ${q.type === "lights_off" || q.type === "media_off" ? html`<span></span>` : selectDoms(hass, q.type === "script" ? ["script"] : q.type === "entity" ? QUICK_DOMAINS : ["scene"], q.entity, v => setQuick(i, "entity", v))}
          <label title=${t("Eerst bevestigen")}>${check(q.confirm, v => setQuick(i, "confirm", v || undefined))}${t("bevestig")}</label><button @click=${() => setHome("quick", quick.filter((_, j) => j !== i))}>×</button></div>`)}
        ${!quick.length ? html`<div class="hint">${t("Nog geen acties. Bijvoorbeeld: Welterusten (script), Alles uit (alle lampen uit, met bevestiging) of Film (scène).")}</div>` : nothing}
        <button class="add" @click=${() => setHome("quick", [...quick, { label: "", type: "scene" }])}>${t("+ snelle actie")}</button>`, { foot: t("knoppen onder de begroeting op de startpagina") })}`,

    dyn: () => dynSettings(p, d, { grp, fdiv, number, set }),
    saver: () => saverSettings(p, d, { grp, fdiv, number, set }),
    fest: () => festSettings(p, d, { grp, set }),

    dev: () => html`
      ${grp(t("Kaartstandaarden"), () => defaultsGrid(p, d), { bare: true, wide: true, foot: t("tik op een kaart om de standaard voor die soort in te stellen; per kaart aan te passen via ⋯ in de popup") })}
      ${grp(t("Mediakaarten"), () => field(t("Media-achtergrond"), text(d.mediaIdleImage, v => set("mediaIdleImage", v), "/local/images/music/idle-media.gif"), t("op mediakaarten als er niets speelt; leeg = geen")))}
      ${grp(t("Lampen en stekkers"), () => html`
        ${field(t("Lichtscènes"), check(!d.noPresets, v => set("noPresets", v ? undefined : true)), t("kaart in elke kamer met lampen: sla lampstanden op en roep ze terug"))}
        ${hass.user?.is_admin ? fdiv(t("Plug-timers"), hass.states[timerScriptId]
          ? html`<span class="ok">${t("lopen in Home Assistant")}</span>`
          : html`<button @click=${async () => { try { await installTimerScript(p); p.showToast(t("Script toegevoegd: plug-timers lopen nu in Home Assistant"), 4000, "ok"); } catch (e) { p.showToast(e?.body?.message || e?.message || t("Opslaan mislukt")); } }}>${t("Laat ze in Home Assistant lopen")}</button>`,
          t("zonder dit loopt een timer in de browser en stopt hij als je het paneel sluit. Plugs met een eigen countdown gebruiken die altijd")) : nothing}`)}
      ${grp(t("Bewegingsbalk"), () => motion.length ? chips(motion, d.home?.bannerSensors || null, motion.map(m => m.entity_id), l => setHome("bannerSensors", l), s => html`<small style="opacity:.6"> · ${s.room.name}</small>`) : html`<div class="hint">${t("Geen bewegingssensoren in de kamers")}</div>`, { foot: t("welke sensoren de balk onderaan tonen") })}
      ${grp(t("Detectietypes"), () => html`${detectionTypeFields(d.home?.detectionTypes, undefined, types => setHome("detectionTypes", types))}${detectionSensorFields(p, d, kinds => setHome("detectionKinds", kinds))}`)}
      ${grp(t("Deurbel / camera-popup"), () => html`
        ${field(t("Camera"), select(hass, "camera", d.home?.doorbell?.camera, v => setBell("camera", v), { empty: t("uit") }))}
        ${field(t("Seconden"), number(d.home?.doorbell?.seconds ?? 30, v => setBell("seconds", v)), t("daarna sluit de popup vanzelf"))}
        <div class="chips">${triggerCandidates(hass).map(s => { const cur = d.home?.doorbell?.triggers || [], on = cur.includes(s.entity_id); return html`<button class=${on ? "on" : ""} title=${s.entity_id} @click=${() => setBell("triggers", on ? cur.filter(x => x !== s.entity_id) : [...cur, s.entity_id])}>${s.attributes.friendly_name || s.entity_id}</button>`; })}${!triggerCandidates(hass).length ? html`<small>${t("Geen geschikte sensoren gevonden")}</small>` : nothing}</div>`, { foot: t("opent de camera als een sensor afgaat") })}
      ${grp(t("Modi"), () => html`
        ${modes.map((m, i) => html`<div class="row r4">${text(m.label, v => setMode(i, "label", v), t("label"))}${iconInput(p, m.icon, v => setMode(i, "icon", v), "mdi:account-switch-outline")}${selectDoms(hass, ["input_boolean", "switch"], m.entity, v => setMode(i, "entity", v))}<button @click=${() => set("modes", modes.filter((_, j) => j !== i))}>×</button></div>`)}
        ${!modes.length ? html`<div class="hint">${t("Nog geen modi. Bijvoorbeeld Gast of Vakantie, gekoppeld aan een input_boolean.")}</div>` : nothing}
        <button class="add" @click=${() => set("modes", [...modes, { label: "", icon: "mdi:account-switch-outline" }])}>${t("+ modus")}</button>`,
        { foot: t("een schakelaar of input_boolean per modus; automatiseringen in Home Assistant doen de rest. De modi staan in het Meer-menu; een actieve modus verschijnt in de meldingenregel van de startpagina.") })}`,

    conn: () => html`
      ${grp(t("Energie"), () => html`
        ${energyFields(p, d.home?.energy || {}, setEnergy, field)}`, { foot: t("de energiekaart verschijnt zodra Vermogen nu of Zonvermogen nu is gekozen") })}
      ${grp(t("Agenda's"), () => calendars.length ? chips(calendars, d.home?.calendars || null, calendars.map(c => c.entity_id), l => setHome("calendars", l)) : html`<div class="hint">${t("Geen agenda's gevonden")}</div>`, { foot: t("wat standaard aan staat op elke agendakaart en in de regel onder de begroeting; per kaart kun je hiervan afwijken, bij de instellingen van die kaart") })}
      ${grp(t("Afval"), () => wasteFields(p, d.home?.waste, v => setHome("waste", v)), { foot: t("een sensor per soort afval; zonder keuze zoekt HaCasa ze zelf") })}
      ${(() => { const cands = mediaCandidates(p).map(g => ({ entity_id: g.id, attributes: { friendly_name: g.name } })), md = d.media || {}, setMd = (k, v) => set("media", { ...md, [k]: v });
        return grp(t("Mediatheek"), () => html`
          ${cands.length ? field(t("Bronnen"), chips(cands, md.sensors, cands.map(s => s.entity_id), l => setMd("sensors", l.length === cands.length ? undefined : l)), t("sensoren in het formaat van de Upcoming Media Card (Emby, mediarr …), JellyHA voor Jellyfin, de Plex-integratie en de agenda's van Radarr en Sonarr; standaard alle"))
            : field(t("Bronnen"), html`<span class="mlnone">${t("geen gevonden")}</span>`, t("welke integraties je nodig hebt: zie Uitleg hieronder"))}
          ${fdiv(t("Welke bronnen?"), go(t("Uitleg"), () => p.openPopup({ type: "mlhelp" })), t("wat herkend wordt en welke integraties je nodig hebt"))}
          ${(accs => accs.length ? field(t("Jellyfin-accounts"), html`<span class="mlnone">${accs.map(a => a.name).join(", ")}</span>`,
            t("voeg JellyHA in Home Assistant één keer per Jellyfin-gebruiker toe; ieder kiest het eigen account onder Pagina's → Jellyfin-account")) : nothing)(jhAccounts(p))}
          ${Object.values(hass.entities || {}).some(e => e.platform === "plex") ? field(t("Plex-account"), html`<span class="mlnone">${t("het account van de Plex-integratie")}</span>`,
            t("Verder kijken van Plex is van het account waarmee de Plex-integratie in Home Assistant is gekoppeld. Die integratie kan niet per persoon van gebruiker wisselen (ook niet met Plex Home), dus iedereen ziet die lijst.")) : nothing}
          ${field(t("Titels per bron"), html`<input type="number" min="1" max="30" .value=${String(md.max || 12)} @change=${e => setMd("max", +e.target.value && +e.target.value !== 12 ? +e.target.value : undefined)}>`)}
          ${field(t("TMDB-sleutel"), html`<div class="row"><input type="password" autocomplete="off" spellcheck="false" placeholder=${t("optioneel")} .value=${md.tmdb || ""} @change=${e => setMd("tmdb", e.target.value.trim() || undefined)}>
            ${md.tmdb ? html`<button @click=${ev => { const b = ev.currentTarget; b.disabled = true; tmdbTest(md.tmdb).then(ok => p.showToast(ok ? t("TMDB-sleutel werkt") : t("TMDB weigert deze sleutel"), 3000, ok ? "ok" : undefined)).finally(() => { b.disabled = false; }); }}>${t("Test")}</button>` : nothing}</div>`,
            t("vult beschrijving, genres, cast, regie en trailer aan waar de bron die niet meestuurt (Plex, Emby; bij JellyHA vooral cast en regie); een gratis API-sleutel of leestoken via themoviedb.org → Instellingen → API. Opgezochte gegevens blijven 30 dagen in deze browser."))}`); })()}
      ${muOn ? (() => { const mu = d.music || {}, setMu = (k, v) => set("music", { ...mu, [k]: v });
        return grp(t("Muziek"), () => html`
          ${field(t("Hoezen"), html`<span class="mlnone">${t("rechtstreeks van Music Assistant en de diensten")}</span>`, t("hoezen die Music Assistant zelf levert, komen via de Music Assistant-app in Home Assistant, zoals in het Music Assistant-paneel (alleen voor beheerders); voor anderen alleen als Music Assistant een https-adres heeft (Webserver → Basis-URL)"))}
          ${field(t("Music Assistant-ID"), html`<input type="text" placeholder=${t("automatisch")} .value=${mu.entry || ""} @change=${e => setMu("entry", e.target.value.trim() || undefined)}>`, t("alleen nodig als de bibliotheek leeg blijft: de ID uit het adres van de integratie in Home Assistant"))}`); })() : nothing}
      ${phOn ? (() => { const ph = d.photos || {}, setPh = (k, v) => set("photos", { ...ph, [k]: v }), dirs = phoFolders(p);
        return grp(t("Foto's"), () => html`
          ${(() => { const sel = ph.folders?.length ? ph.folders : ph.folder ? [ph.folder] : [], tog = id => { const l = sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]; set("photos", { ...ph, folder: undefined, folders: l.length ? l : undefined }); };
            return field(t("Mappen"), dirs.length ? html`<div class="chips">${dirs.map(f => html`<button class=${sel.includes(f.id) ? "on" : ""} @click=${() => tog(f.id)}>${f.name}</button>`)}</div>` : html`<span class="mlnone">${t("open eerst de fotopagina")}</span>`,
              t("waar de kaart en de slaapstand hun foto's vandaan halen, inclusief submappen; niets gekozen = alle bronnen")); })()}
          ${field(t("Fotogegevens lezen"), check(ph.meta !== false, v => setPh("meta", v ? undefined : false)), t("datum, camera, plaats, trefwoorden en sterren uit EXIF, XMP en IPTC, om op te filteren; leest het begin van elke foto (128 KB) en onthoudt het in deze browser"))}`,
          { foot: t("sterren, trefwoord en wisseltijd stel je in op de fotokaart") }); })() : nothing}`,

    cards: () => html`
      ${grp(t("Kaarten van het paneel"), () => html`<ul class="rooms">${[
          ["weather", t("Weer"), [ename(p.home?.weather?.entity_id) || t("automatisch"), `${t("Weerachtergrond")}: ${{ plain: t("effen"), real: t("realistisch"), simple: t("eenvoudig"), drawn: t("getekend") }[wxStyleOf(d).back]}`, d.outWarn && t("eigen waarschuwingsbron")]],
          ["climate", t("Thermostaat"), [ename(d.home?.climate) || ename(p.home?.climate?.entity_id) || t("automatisch")]],
          ["security", t("Beveiliging"), [ename(d.home?.alarm) || ename(p.home?.alarm?.entity_id) || t("automatisch")]],
          ["scenes", t("Scènes"), [d.home?.scenes ? t("{n} gekozen", { n: d.home.scenes.length }) : t("de eerste vier")]],
          ["birthdays", t("Verjaardagen"), [t("{n} agenda's", { n: (d.home?.birthdays?.calendars || []).length }), t("{n} dagen vooruit", { n: birthdayDays(d.home?.birthdays?.days) })]],
          ...(phOn ? [["photolib", t("Foto's"), [t("elke {n} s", { n: d.photos?.interval || 8 }), d.photos?.stars && "★".repeat(d.photos.stars), d.photos?.keyword]]] : []),
          ["planes", t("Vliegtuigen"), planesReady(p) ? [t("Binnen {d}", { d: distText(p, planesCfg(p).range) }), d.cards?.planes?.show === "list" ? t("Lijst") : t("Route")] : [t("geen gevonden")]],
        ].map(([key, l, sum]) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label: l, sub: sum.filter(Boolean).join(" · ") });
          return html`<li class="on"><span>${l}<small>${sum.filter(Boolean).join(" · ")}</small></span><button class="ib" title=${t("Instellingen")} aria-label=${t("Instellingen")} @click=${() => p.openCardForm(key)}><ha-icon icon="mdi:cog-outline"></ha-icon></button></li>`; })}</ul>`,
        { foot: t("wat alleen deze kaarten gebruiken, zoals de weerbronnen of de scènes op de scèneskaart") })}
      ${grp(t("Gewijzigde kaarten"), () => html`<ul class="rooms">
        ${Object.entries(d.cards || {}).map(([id, c]) => html`<li class="on"><span>${c.name || hass.states[id]?.attributes.friendly_name || id}<small>${cardSummary(c) || t("geen wijzigingen")}</small></span><button title=${t("Herstel")} @click=${() => { const cards = { ...d.cards }; delete cards[id]; set("cards", cards); }}>×</button></li>`)}
        ${!Object.keys(d.cards || {}).length ? html`<li><span>${t("Nog geen kaarten gewijzigd")}</span></li>` : nothing}</ul>`, { foot: t("aanpassen via ⋯ in de popup van een kaart") })}
      ${grp(t("Templatekaarten"), () => html`<ul class="rooms">
        ${(d.templates || []).map((tp, i) => html`<li class="on"><span>${tp.name || t("Naamloos")}<small>${tp.ask?.length ? t("{n} invulvelden", { n: tp.ask.length }) + " · " : ""}${tp.state || t("geen template")}</small></span><button title=${t("Bewerken")} @click=${() => p.openPopup({ type: "tpl", index: i })}>✎</button><button title=${t("Verwijderen")} @click=${() => set("templates", (d.templates || []).filter((_, j) => j !== i))}>×</button></li>`)}
        ${!(d.templates || []).length ? html`<li><span>${t("Nog geen templatekaarten")}</span></li>` : nothing}</ul>
        <button class="add" @click=${() => { const list = [...(d.templates || []), { id: "tpl" + Date.now().toString(36), name: "", icon: "mdi:code-braces", state: "", room: "none" }]; set("templates", list); p.openPopup({ type: "tpl", index: list.length - 1 }); }}>${t("+ templatekaart")}</button>`,
        { foot: t("sjablonen met Jinja; plaatsen doe je per pagina via Bewerken → Kaart toevoegen") + (hass.user?.is_admin ? "" : " · " + t("templates rendert Home Assistant alleen voor beheerders")) })}`,

    about: () => html`
      ${grp(t("Instellingenbestand"), () => html`
        ${fdiv(t("Exporteren"), go(t("Download"), () => p.exportSettings()), t("download alle instellingen als JSON"))}
        ${fdiv(t("Importeren"), html`<input type="file" accept="application/json,.json" @change=${e => { if (e.target.files[0]) p.importSettings(e.target.files[0]); e.target.value = ""; }}>`, t("een export of een oude config.json; wordt samengevoegd met wat er al staat"))}`,
        { foot: t("de instellingen staan per gebruiker in Home Assistant; een bestand maakt ze overdraagbaar") })}
      ${grp(t("Eerdere instellingen"), () => historyRows(p), { foot: t("HaCasa bewaart de laatste {n} versies. Wijzigingen kort na elkaar tellen als één.", { n: KEEP }) })}
      ${grp(t("Over HaCasa Nova"), () => html`
        ${fdiv(t("Versie"), html`<span class="sval">${VERSION}${su ? html` · <a class="upd" @click=${su.open}>${t("{v} beschikbaar", { v: String(su.to).replace(/^v/, "") })}</a>` : nothing}</span>`)}
        ${field(t("Controleren op updates"), check(!d.noUpdateCheck, v => set("noUpdateCheck", v ? undefined : true)), t("melding op de startpagina als er een nieuwe HaCasa Nova is (alleen voor beheerders)"))}
        ${fdiv(t("Installatiehulp"), go(t("Opnieuw starten"), () => { if (dirty && !confirm(t("Wijzigingen niet opgeslagen. Toch sluiten?"))) return; forgetDraft(p); p.chgOpen = false; p.leaveSettings(); p.go(null); p.openPopup({ type: "wizard", step: 0 }); }), t("opnieuw doorlopen; wijzigt alleen wat je invult"))}
        ${p.hashMode ? nothing : fdiv(t("Startpagina van HA"), p.isSystemDefault ? html`<button class="on" disabled>${t("Startpagina voor iedereen (ingesteld door een beheerder)")}</button>` : html`<button class=${p.isDefault ? "on" : ""} @click=${() => p.setDefault(!p.isDefault)}>${p.isDefault ? t("HaCasa Nova is de startpagina") : t("Maak HaCasa Nova de startpagina")}</button>`, t("Home Assistant opent dan met dit panel (per gebruiker)"))}`)}
      ${grp(t("Hulp bij een probleem"), () => diagRows(p, fdiv))}
      ${grp(t("Opnieuw beginnen"), () => fdiv(t("Alles herstellen"), html`<button class="danger" @click=${() => { if (confirm(viewing() ? t("Het dashboard van deze persoon wissen en terug naar de standaard? De instellingen van het huis blijven staan.") : split ? t("Je dashboard wissen en terug naar de standaard? De instellingen van het huis (energie, agenda's, modi, templatekaarten) gaan ook weg, voor iedereen.") : t("Alle HaCasa-instellingen van deze gebruiker wissen en terug naar de standaard?"))) p.resetSettings(); }}>${t("Herstellen")}</button>`, viewing() ? t("wist het dashboard van deze persoon, niet de instellingen van het huis") : split ? t("wist je dashboard en de instellingen van het huis") : t("wist alle HaCasa-instellingen van deze gebruiker")))}`,
  };

  // search: build every category once, collecting the rows it meets; plus what moved to a card or a page in 3.2
  const q = (p.sq || "").trim().toLowerCase();
  let results = null;
  if (q) {
    INDEX = [];
    for (const c of cats) { CUR_CAT = c.id; CUR_GRP = null; try { content[c.id](); } catch (e) { /* a category that can't build now is left out of the search */ } }
    const found = INDEX; INDEX = CUR_CAT = CUR_GRP = null;
    const hit = x => typeof x === "string" && x.toLowerCase().includes(q), name = id => cats.find(c => c.id === id)?.label || "";
    const home = () => p.openPopup({ type: "page", key: "home" });
    const moved = [[t("Weer"), "weather"], [t("Weer op telefoon"), "weather"], [t("Weerwaarschuwingen"), "weather"], [t("UV-index"), "weather"], [t("Luchtkwaliteit buiten"), "weather"], [t("Pollen"), "weather"],
      [t("Thermostaat"), "climate"], [t("Alarm"), "security"], [t("Scènes"), "scenes"], [t("Verjaardagen"), "birthdays"], [t("Dagen vooruit"), "birthdays"],
      ...(phOn ? [[t("Alleen met sterren"), "photolib"], [t("Alleen met trefwoord"), "photolib"], [t("Wisseltijd"), "photolib"]] : [])];
    const where = { weather: t("Weerkaart"), climate: t("Thermostaatkaart"), security: t("Beveiligingskaart"), scenes: t("Scèneskaart"), birthdays: t("Verjaardagenkaart"), photolib: t("Fotokaart") };
    const seen = new Set();
    results = [
      ...found.filter(x => hit(x.label) || hit(x.sub)).map(x => ({ label: x.label, path: name(x.cat) + (x.grp && x.grp !== x.label ? " › " + x.grp : ""), go: () => { p.sq = ""; p.spage = null; p.stab = x.cat; p._festFrom = null; p.sopen = true; p._sflash = x.grp; } })),
      ...moved.filter(([l]) => hit(l)).map(([l, key]) => ({ label: l, path: where[key], tag: t("op de kaart"), go: () => { p.sq = ""; p.openCardForm(key); } })),
      ...[t("Temperatuur"), t("Luchtvochtigheid"), t("Extra kopwaarden")].filter(hit).map(l => ({ label: l, path: t("Startpagina › Pagina-instellingen › Kop"), tag: t("op de pagina"), go: () => { p.sq = ""; home(); } })),
    ].filter(r => { const k = r.label + "|" + r.path; return !seen.has(k) && seen.add(k); }).slice(0, 40);
  }
  if (p._sflash) { const g = p._sflash; p._sflash = null; if (side) p.sgrpOpen = tab + "|" + g; requestAnimationFrame(() => { const el = [...(p.shadowRoot?.querySelectorAll(".sgrp") || [])].find(s => s.dataset.g === g); if (el) { el.scrollIntoView({ block: "start", behavior: "smooth" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); } }); }

  const sp = side && p.spage && !results ? p.spage : null, ad = sp && addOpen(p) ? addSide(p, cat.label) : null;
  const leave = () => { if (!dirty || confirm(t("Wijzigingen niet opgeslagen. Toch sluiten?"))) { forgetDraft(p); p.chgOpen = false; p.leaveSettings(); } };
  const done = async all => { p.doneMenu = false; if (!dirty || await p.saveSettings(all === true)) { p.chgOpen = false; p.leaveSettings(); } };
  // an admin with settings per person: the arrow next to Done also saves this session's changes for everyone (profiles.js)
  if (split && admin && !p._people) { p._people = []; people(hass).then(l => { p._people = l; p.requestUpdate(); }); }
  const forAll = split && admin && dirty && (p._people?.length || 0) > 1;
  const undo = () => { const u = [...(p.sundo || [])], prev = u.pop(); if (prev) { p.sundo = u; p.draft = prev; if (p._pv) p._pv.editOrder = null; if (p.spage) p.spage = { ...p.spage, draft: undefined }; } };
  return html`<section class=${`settings page${p.sopen ? " open" : ""}${side ? " side" : ""}`}>
    ${side ? html`<header class="phead"><div><div class="peb">${t("Bewerken")}<i class="dt"></i>${pageName(p.studioKey())}</div><h1>${t("Instellingen")}</h1></div></header>` : html`<header class="phead"><div><div class="peb">HaCasa Nova<i class="dt"></i>${VERSION}</div><h1>${t("HaCasa instellingen")}</h1></div>
      <div class="actions">
        ${p.saved ? html`<span class="ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${t("Opgeslagen")}</span>` : dirty ? changeButton(p, d, base, nChg) : nothing}
        <button class=${dirty ? "primary pulse" : "primary"} @click=${() => p.saveSettings()}>${t("Opslaan")}</button>
        <button @click=${() => { if (!dirty || confirm(t("Wijzigingen niet opgeslagen. Toch sluiten?"))) { forgetDraft(p); p.chgOpen = false; p.go(null); } }}>${t("Sluiten")}</button>
      </div></header>`}
    ${side && phSheet(p) ? html`<button class="shx" title=${t("Sluiten")} aria-label=${t("Sluiten")} @click=${() => closeSheet(p)}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
    <div class="sbody">
      <nav class="tabs">
        <label class="ssearch"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" class="sq" .value=${p.sq || ""} placeholder=${t("Zoek in instellingen")} aria-label=${t("Zoek in instellingen")} @input=${e => { p.sq = e.target.value; }}></label>
        ${results ? (results.length ? html`<div class="sres">${results.map(r => html`<button @click=${r.go}><b>${r.label}</b><small>${r.path}</small>${r.tag ? html`<i>${r.tag}</i>` : nothing}</button>`)}</div>`
          : html`<div class="snone">${t("Niets gevonden voor “{q}”", { q: p.sq.trim() })}</div>`)
        : cats.filter(c => !c.in).map(c => html`<button class=${c.id === tab || c.id === cat.in ? "on" : ""} @click=${() => { p.stab = c.id; p._festFrom = null; p.spage = null; p.thEd = null; p.sopen = true; toTop(p); }}><ha-icon icon=${c.icon}></ha-icon><span>${c.label}<small>${c.sub}</small></span></button>`)}
        ${results ? nothing : html`<p class="snote">${split ? (admin ? t("Je dashboard is van jou: andere gebruikers hebben hun eigen. Wat met Hele huis gemarkeerd is, geldt voor iedereen.") : t("Je dashboard is van jou: andere gebruikers hebben hun eigen. Verbindingen en andere instellingen voor het hele huis regelt een beheerder.")) : t("Opgeslagen per gebruiker in Home Assistant. Leeg laten = automatisch of de waarde uit config.json.")}</p>`}
      </nav>
      <div class="scontent">
        ${ad ? ad.body : nothing}
        ${sp || p._phEdit || cat.in || (p.thEd && tab === "look") ? nothing : html`<button class="sback" @click=${() => { p.sopen = false; toTop(p); }}><ha-icon icon="mdi:chevron-left"></ha-icon>${t("Instellingen")}</button>`}
        ${ad ? nothing : p.thEd && tab === "look" && !results ? html`<button class="sback pgback" @click=${() => { p.thEd = null; toTop(p); }}><ha-icon icon="mdi:chevron-left"></ha-icon>${cat.label}</button>
        <div class="shead"><ha-icon icon="mdi:palette-outline"></ha-icon><div><h2>${t("Eigen thema")}</h2><p>${t("Eén CSS-bestand dat HaCasa restylet. Wat je kiest zie je meteen in het voorbeeld.")}</p></div></div>
        <div class="scols one">${themeEditor(p)}</div>` : sp ? html`${p._phEdit ? nothing : html`<button class="sback pgback" @click=${() => { p.spage = null; p.sgrpOpen = null; toTop(p); }}><ha-icon icon="mdi:chevron-left"></ha-icon>${cat.label}</button>`}
        <div class="shead"><ha-icon icon=${sp.key === "home" ? "mdi:home-outline" : hass.areas?.[sp.key]?.icon || "mdi:door-open"}></ha-icon><div><h2>${pageName(sp.key)}</h2><p>${t("Instellingen van deze pagina: kop, achtergrond, kaarten en de meldingenregel")}</p></div></div>
        <div class="scols">${p._phEdit ? nothing : addButton(p, sp.key)}${pagePanel(p, sp, true)}</div>` : html`${cat.in && !ad ? html`<button class="sback pgback" @click=${() => leaveFest(p)}><ha-icon icon="mdi:chevron-left"></ha-icon>${p._festFrom?.spage ? pageName(p._festFrom.spage.key) : cats.find(c => c.id === (p._festFrom?.stab || cat.in))?.label}</button>` : nothing}<div class="shead"><ha-icon icon=${cat.icon}></ha-icon><div><h2>${cat.label}</h2><p>${cat.note || cat.sub}${split && HOUSE_TABS.has(cat.id) ? html` <b class="shouse-n">${t("Deze instellingen gelden voor iedereen in huis.")}</b>` : nothing}</p></div></div>
        <div class="scols">${content[tab]()}</div>`}
      </div>
    </div>
    ${ad?.foot ? html`<footer class="sbar">${ad.foot}</footer>` : side ? html`<footer class="sbar">
      <button class="und" title=${t("Ongedaan maken")} aria-label=${t("Ongedaan maken")} ?disabled=${!p.sundo?.length} @click=${undo}><ha-icon icon="mdi:undo"></ha-icon></button>
      ${p.saved ? html`<span class="ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${t("Opgeslagen")}</span>` : dirty && !phSheet(p) ? changeButton(p, d, base, nChg) : nothing}
      <span class="sp"></span>
      ${phSheet(p) ? nothing : html`<button @click=${leave}>${t("Annuleren")}</button>`}
      ${phSheet(p) ? html`<button class="primary" @click=${() => closeSheet(p)}>${t("Klaar")}</button>` : forAll ? html`<span class="dsplit">
        <button class="primary pulse" @click=${() => done(false)}>${t("Klaar")}</button><button class="primary dmore" title=${t("Meer manieren om op te slaan")} aria-label=${t("Meer manieren om op te slaan")} aria-haspopup="menu" aria-expanded=${p.doneMenu ? "true" : "false"} @click=${() => { p.doneMenu = !p.doneMenu; p.requestUpdate(); }}><ha-icon icon="mdi:chevron-up"></ha-icon></button>
        ${p.doneMenu ? html`<div class="chgcatch" @click=${() => { p.doneMenu = false; p.requestUpdate(); }}></div><div class="dmenu" role="menu">${p.doneMenu === "confirm" ? html`<div class="dconf"><b>${nChg === 1 ? t("1 wijziging voor iedereen opslaan?") : t("{n} wijzigingen voor iedereen opslaan?", { n: nChg })}</b><small>${t("Dit verandert het dashboard van alle gebruikers. Wat je niet gewijzigd hebt, blijft bij ieder zoals het is.")}</small>
          <div class="dcb"><button @click=${() => { p.doneMenu = true; p.requestUpdate(); }}>${t("Annuleren")}</button><button class="go" @click=${() => done(true)}>${t("Bevestigen")}</button></div></div>`
        : html`<button role="menuitem" @click=${() => { p.doneMenu = "confirm"; p.requestUpdate(); }}><ha-icon icon="mdi:account-multiple-check-outline"></ha-icon><span>${t("Opslaan voor iedereen")}<small>${t("alleen wat je nu gewijzigd hebt; de rest van ieders dashboard blijft zoals het is")}</small></span></button>`}</div>` : nothing}
      </span>` : html`<button class=${dirty ? "primary pulse" : "primary"} @click=${() => done(false)}>${t("Klaar")}</button>`}
    </footer>` : nothing}
  </section>`;
}

export const settingsStyles = `
  :host .settings .popup.pinline :is(.plist .btns button,.lrow>button,.ltrow>button,.lfxrow>button:last-child,.phf .phx,.hb button){padding:0;display:inline-grid;place-items:center}
  :host .settings .popup.pinline :is(.plist .btns button,.lrow>button,.ltrow>button,.lfxrow>button:last-child,.phf .phx,.hb button) ha-icon{display:block}
  :host .settings .popup.pinline .ptab>.addbtn{width:calc(100% - 32px);display:block}
  :host .settings .popup.pinline{position:static;inset:auto;width:auto;min-width:0;max-width:none;max-height:none;margin:0!important;padding:0 0 14px;border:0;border-top:1px solid var(--sep);border-radius:0 0 var(--hc-radius-lg) var(--hc-radius-lg);background:var(--lst);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;animation:none;overflow:visible;transform:none}
  .settings .popup.pinline .ptab>*{margin-left:16px;margin-right:16px}
  .settings .popup.pinline .ptab>.form{margin:0}
  .settings .popup.pinline .ptab>.form:not(:first-child){border-top:1px solid var(--sep)}
  .settings .popup.pinline .form .f{grid-template-columns:minmax(0,1fr);gap:10px;margin:0;padding:13px 16px;background:none;border:0;border-radius:0;font-size:14.5px}
  .settings .popup.pinline .form .f>span small{font-size:12.5px;font-weight:500;color:var(--fg-3);margin-top:3px}
  .settings .popup.pinline .form .f+.f{border-top:1px solid var(--sep)}
  .settings .popup.pinline .form .f .seg{justify-self:start}
  .settings .popup.pinline .form>:not(.f){margin-left:16px;margin-right:16px}
  .settings .popup.pinline .ptab>.prow{margin-top:16px!important}
  .settings .pgback{display:inline-flex!important;align-items:center;gap:2px;background:none;padding:4px 6px 4px 0;margin-bottom:10px;color:var(--hc-ui-accent-ink)}
  .settings .pgback ha-icon{--mdc-icon-size:22px}
  .settings .pgreset{display:flex;justify-content:center;margin:4px 0 18px}
  .settings .pgreset button{display:inline-flex;align-items:center;gap:6px;background:none;color:var(--fg-3);font-size:13px}
  .settings .pgreset ha-icon{--mdc-icon-size:17px}
  .settings{--spt:16px;--acc:var(--hc-ui-accent);--pane:var(--hc-pane);--pline:var(--hc-line-soft);--lst:var(--hc-fill-1);--sep:var(--hc-line-soft)}
  .settings.page{display:flex;flex-direction:column;overflow:hidden;padding-bottom:28px}
  .settings .phead{flex:none;align-items:center;margin-bottom:22px}
  .settings .sbody{flex:1;min-height:0;display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:20px}
  .settings .tabs{display:flex;flex-direction:column;gap:2px;align-self:start;max-height:100%;overflow:auto;scrollbar-width:thin;padding:12px;border-radius:var(--hc-radius-xl);background:var(--pane);border:1px solid var(--pline);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3)}
  .settings .tabs>button{display:flex;align-items:center;gap:14px;text-align:left;padding:9px 12px;min-height:54px;border-radius:var(--hc-radius-md);background:none;font-size:15px;font-weight:600;line-height:1.25;color:var(--fg-2);transition:background .15s,color .15s}
  .settings .tabs>button>ha-icon{flex:none;--mdc-icon-size:22px;opacity:.85}
  .settings .tabs>button:hover{background:var(--hc-fill-1);color:var(--hc-ink)}
  .settings .tabs>button.on{background:var(--hc-fill-4);box-shadow:inset 0 0 0 1px var(--hc-fill-5);color:var(--hc-ink)}
  .settings .tabs>button.on>ha-icon{opacity:1}
  .settings.side .tabs>button{color:var(--hc-ink)}   /* the side panel's list: every category as clear as the picked one */
  .settings.side .tabs>button>ha-icon{opacity:1}
  .settings .tabs>button>span:last-child{display:block;min-width:0}
  .settings .tabs small{display:block;font-size:12.5px;font-weight:500;color:var(--fg-3);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .settings .snote{font-size:12px;color:var(--fg-3);line-height:1.45;margin:10px 12px 4px}
  .settings .ssearch{display:flex;align-items:center;gap:8px;padding:0 12px;margin-bottom:8px;border-radius:var(--hc-radius-md);background:var(--hc-fill-4);cursor:text;transition:background .15s}
  .settings .ssearch:focus-within{background:var(--hc-fill-6)}
  .settings .ssearch ha-icon{--mdc-icon-size:20px;opacity:.7;flex:none}
  .settings .ssearch input{flex:1;background:none;border:0;padding:11px 0;border-radius:0;box-shadow:none;outline:none;-webkit-appearance:none;appearance:none}
  .settings .sres{display:flex;flex-direction:column;gap:2px;max-height:65vh;overflow:auto}
  .settings .sres button{display:block;width:100%;text-align:left;background:none;padding:9px 12px;line-height:1.3;border-radius:var(--hc-radius-md)}
  .settings .sres button:hover{background:var(--hc-fill-2)}
  .settings .sres b{display:block;font-size:14px}
  .settings .sres small{display:block;font-size:12px;font-weight:500;color:var(--fg-3);margin-top:2px}
  .settings .sres i{display:inline-block;margin-top:4px;padding:1px 8px;border-radius:999px;background:color-mix(in srgb, var(--hc-ui-accent) 30%, transparent);font-style:normal;font-size:11px;font-weight:700}
  .settings .snone{padding:10px 12px;font-size:13px;color:var(--fg-2)}
  .settings .scontent{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(var(--hc-ink-rgb),.22) transparent;border-radius:var(--hc-radius-xl);background:var(--pane);border:1px solid var(--pline);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);padding:26px 28px 12px}
  .settings .sback{display:none}
  .settings .shead{display:flex;gap:16px;align-items:center;margin-bottom:22px}
  .settings .shead>ha-icon{flex:none;--mdc-icon-size:34px}
  .settings .shead h2{font-size:28px;font-weight:600;letter-spacing:-.6px;line-height:1.1;margin:0}
  .settings .shead p{font-size:13.5px;color:var(--fg-2);margin-top:4px;line-height:1.4}
  .settings .scols{columns:2 400px;column-gap:22px}
  .settings .scols.one{columns:auto}   /* the theme editor: one column, scrolling like the other sections next to the page */
  .settings .scols>*{break-inside:avoid}
  .settings .scols>.sbanner,.settings .scols>.sgrp.wide{column-span:all}
  .settings .sbanner{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:12px 14px;margin-bottom:22px;border-radius:var(--hc-radius-lg);background:color-mix(in srgb, var(--hc-ui-accent) 16%, transparent);border:1px solid color-mix(in srgb, var(--hc-ui-accent) 28%, transparent);font-size:13.5px;line-height:1.45}
  .settings .sbanner>ha-icon{--mdc-icon-size:24px;color:var(--hc-ui-accent-ink);flex:none}
  .settings .sbanner>div{flex:1 1 260px}
  .settings .sbanner>button{background:var(--acc);border-radius:999px}
  .settings .sgrp{margin-bottom:22px;scroll-margin-top:12px}
  .settings .sgrp h3{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13.5px;font-weight:600;color:var(--fg-2);margin:0 0 8px 4px}
  .settings .sgrp :is(h3,.f) .shouse{display:inline-flex;align-items:center;gap:4px;padding:2px 8px 2px 6px;border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink-2);font-style:normal;font-size:11px;font-weight:600;white-space:nowrap}
  .hlock{border:0;padding:0;margin:0;min-width:0;opacity:.75}
  .hlock :is(button,input,select),.hlock :is(button,input,select):disabled{cursor:default;pointer-events:none;opacity:1 !important}
  .hlnote{display:flex;align-items:flex-start;gap:8px;margin:8px 0 4px;font-size:13px;line-height:1.45;font-weight:500;color:var(--hc-ink-2)}
  .hlnote ha-icon{--mdc-icon-size:17px;flex:none;margin-top:1px}
  .settings .hlnote{margin:0;padding:13px 16px 2px}
  .settings .sgrp .f .shouse{margin-left:8px;vertical-align:middle}
  .settings .sgrp :is(h3,.f) .shouse ha-icon{--mdc-icon-size:13px}
  .settings .sgrp h3 small{font-size:12px;font-weight:500;text-align:right;color:var(--fg-3)}
  .settings .sfoot{font-size:12.5px;color:var(--fg-3);margin:8px 4px 0;line-height:1.45}
  .settings .list{border-radius:var(--hc-radius-lg);background:var(--lst);overflow:hidden}
  .settings .list>*+*{border-top:1px solid var(--sep)}
  .settings .sgrp.flash .list,.settings .sgrp.flash .dsec{animation:sflash 1.7s ease}
  @keyframes sflash{0%,45%{background:color-mix(in srgb, var(--hc-ui-accent) 22%, transparent)}100%{background:var(--lst)}}
  .settings .f{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:center;padding:12px 16px;min-height:56px;font-size:14.5px;font-weight:600;line-height:1.3}
  .settings .f small{display:block;font-size:12.5px;font-weight:500;color:var(--fg-3);margin-top:3px;line-height:1.4}
  .settings .f>button,.settings .f>.ok,.settings .f>.sval{justify-self:end}
  .settings .f>input[type=checkbox],.settings .f .two>input[type=checkbox]{justify-self:end;appearance:none;-webkit-appearance:none;width:48px;height:28px;padding:0;border-radius:999px;cursor:pointer;background:radial-gradient(circle 11px at 14px 50%,var(--hc-ink) 96%,transparent) no-repeat,var(--hc-fill-6);transition:background .18s}
  .settings .f>input[type=checkbox]:disabled{opacity:.4;cursor:default}
  .settings .f>input[type=checkbox]:checked,.settings .f .two>input[type=checkbox]:checked{background:radial-gradient(circle 11px at 34px 50%,var(--hc-ink) 96%,transparent) no-repeat,var(--acc)}
  .settings .f>input[type=checkbox]:focus-visible{outline:2px solid var(--hc-ink);outline-offset:2px}
  .settings .f .two{display:flex;align-items:center;gap:8px;justify-content:flex-end}
  .settings .f .two>input[type=number]{max-width:110px}
  .settings .f .two small{opacity:.8}
  .settings .f .chips+.add{margin-top:6px}
  .settings .sval{font-size:13px;font-weight:600;opacity:.9;text-align:right}
  .settings .mlnone{font-size:13px;font-weight:500;opacity:.75}
  .settings .list>.row{padding:9px 16px;margin:0}
  .settings .list>.chips{padding:13px 16px}
  .settings .list>.hint{padding:13px 16px;margin:0}
  .settings .detection-mapping summary.f{display:grid;grid-template-columns:minmax(0,1fr) auto;list-style:none;cursor:pointer}
  .settings .detection-mapping summary::-webkit-details-marker{display:none}
  .settings .detection-mapping summary>ha-icon{color:var(--fg-2);--mdc-icon-size:18px}
  .settings .detection-mapping details[open]>summary>ha-icon,.settings .detection-mapping[open]>summary>ha-icon{transform:rotate(180deg)}
  .settings .detection-map-rows{border-top:1px solid var(--sep)}
  .settings .detection-map-rows>*+*{border-top:1px solid var(--sep)}
  .settings .detection-map-rows label.f{grid-template-columns:minmax(0,1fr) minmax(0,42%);gap:10px;min-height:0}
  .settings .detection-map-rows label.f>span{min-width:0;overflow-wrap:anywhere}
  .settings .detection-map-rows label.f>select{width:100%;min-width:0}
  .settings .detection-map-rows .hint{padding:12px 16px;margin:0}
  .settings .detection-manual label.f{grid-template-columns:minmax(0,1fr);border-top:1px solid var(--sep)}

  .settings .list>.add{margin:9px 16px 11px;border-top:0}
  .settings .list>.rooms{margin:0}
  .settings .dsec{margin-top:0}
  .settings .dsec+.dsec{margin-top:14px}
  .settings .dgrid{display:grid;grid-template-columns:repeat(auto-fill,calc(var(--card-w) * .62 + 22px));gap:12px}
  .settings .dtile{display:flex;flex-direction:column;gap:10px;padding:10px;border-radius:var(--hc-radius-lg);background:var(--lst);border:0;text-align:left;font-weight:600;cursor:pointer;transition:background .15s}
  .settings .dtile:hover{background:var(--hc-fill-4);border-color:var(--line-on)}
  .settings .dpv{position:relative;width:calc(var(--card-w) * .62);height:calc(var(--card-h) * .62);max-width:100%;overflow:hidden;border-radius:var(--hc-radius-sm);pointer-events:none}
  .settings .dsc{position:absolute;top:0;left:0;width:var(--card-w);height:var(--card-h);transform:scale(.62);transform-origin:0 0}
  .settings .dsc .card{animation:none;width:var(--card-w);height:var(--card-h);margin:0}
  .settings .dnone{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px dashed var(--line);border-radius:var(--hc-radius-sm);color:var(--fg-3);text-align:center}
  .settings .dnone ha-icon{--mdc-icon-size:26px}
  .settings .dnone small{font-size:11px;font-weight:500}
  .settings .dl{padding:0 2px 2px}
  .settings .dl b{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700}
  .settings .dl b i{font-style:normal;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font-size:10px;display:inline-grid;place-items:center}
  .settings .dl small{display:block;font-size:11px;font-weight:500;color:var(--fg-3);margin-top:3px;line-height:1.35}
  .settings .dsec h4 .link{margin-left:auto;border:0;background:none;color:var(--fg-3);font:inherit;font-size:11px;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  .settings .dsec h4{display:flex;align-items:center;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);margin:0 0 8px 2px}
  .settings .chk3{display:flex;gap:14px;font-weight:600}
  .settings .chk3 label{display:inline-flex;align-items:center;gap:6px}
  .settings select[multiple]{height:auto;padding:6px}
  .settings .hint{font-size:13px;opacity:.85;margin-top:12px;line-height:1.5}
  .settings input,.settings select{width:100%;border:0;border-radius:var(--hc-radius-md);padding:10px 12px;background:rgba(var(--hc-shade-rgb),.22);color:var(--hc-ink);font:inherit;font-size:14px;outline:none;min-width:0}
  .settings select{color-scheme:dark}
  /* fields: no outline, a fill a step stronger than the rows they sit on (--lst = fill-1), stronger still while typing.
     The search bar is one field: its wrapper carries the fill, the input inside (.sq) stays clear */
  .settings :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea):not(.sq){background:var(--hc-fill-4);box-shadow:none}
  .settings :is(input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea):not(.sq):focus{background:var(--hc-fill-6)}
  .settings input::placeholder,.settings textarea::placeholder{color:var(--fg-3)}
  .settings select option{color:var(--hc-ink);background:#2b2b2b}
  .settings .rooms{list-style:none}
  .settings .rooms li{display:flex;align-items:center;gap:6px;padding:11px 16px;min-height:54px;font-size:14.5px;font-weight:600;opacity:.6;line-height:1.3}
  .settings .rooms li+li{border-top:1px solid var(--sep)}
  .settings .rooms li.on{opacity:1}
  .settings .rooms li span{flex:1;min-width:0}
  .settings .rooms li span.grip{flex:none;display:grid;place-items:center;width:26px;margin:-6px 2px -6px -6px;padding:6px 0;cursor:grab;touch-action:none;opacity:.6}
  .settings .rooms li span.grip ha-icon{--mdc-icon-size:20px}
  .settings .rooms li.drag{background:var(--hc-fill-7);box-shadow:0 8px 24px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .settings .rooms li small{display:block;font-size:12px;font-weight:500;opacity:.8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .settings button{border:0;border-radius:var(--hc-radius-md);background:var(--hc-fill-4);color:var(--hc-ink);font:inherit;font-size:13px;font-weight:700;padding:9px 13px;cursor:pointer}
  .settings button.on,.settings button.primary{background:var(--hc-fill-8)}
  .settings .chips button,.settings .f .chips button{height:auto;min-height:34px;border:0;border-radius:999px;padding:7px 13px;background:none;box-shadow:inset 0 0 0 1px rgba(var(--hc-ink-rgb),.18);color:var(--fg-2);font-size:13px;font-weight:600;letter-spacing:0;text-transform:none}
  .settings .chips button.on,.settings .f .chips button.on{background:color-mix(in srgb, var(--hc-ui-accent) 30%, transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb, var(--hc-ui-accent) 55%, transparent);color:var(--hc-ink)}
  .settings .seg{display:flex;flex-wrap:wrap;justify-self:end;gap:6px;padding:0;background:none}
  .settings .seg button{height:34px;padding:0 13px;border:1px solid rgba(127,127,127,.24);border-radius:999px;background:rgba(127,127,127,.12);color:inherit;font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  .settings.side .seg{justify-self:start}   /* the side panel stacks label over control: everything starts on the left */
  .settings .seg button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  :is(.settings,.popup) .seg button:disabled{opacity:.35;cursor:not-allowed}
  .settings .seg sup{font-size:9px;opacity:.6;margin-left:3px}
  .settings .rooms li>button{min-width:36px}
  .settings button.ib{display:grid;place-items:center;width:36px;height:36px;padding:0;flex:none}
  .settings button.ib ha-icon{--mdc-icon-size:19px}
  .settings button.danger{color:color-mix(in srgb, var(--hc-ui-accent) 62%, var(--hc-ink))}
  .settings .chips{display:flex;flex-wrap:wrap;gap:6px}
  .settings .row{display:grid;grid-template-columns:1fr 1fr max-content;gap:6px;margin-bottom:4px}
  .settings .row.r4{grid-template-columns:1fr 1fr 1fr max-content}
  .settings .add{margin-top:4px}
  ${diagStyles}
  .settings .actions{display:flex;gap:8px;align-items:center;flex:none;flex-wrap:wrap;justify-content:flex-end}
  .settings .actions button{height:44px;padding:0 18px;letter-spacing:1px;text-transform:uppercase;font-size:12px;background:var(--hc-fill-4);backdrop-filter:blur(var(--hc-blur));border-radius:999px}
  .settings .actions button.primary{background:var(--hc-fill-8)}
  .settings .ok{font-size:13px;opacity:.8}
  .settings .dirty{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--hc-warn)}
  .settings .dirty ha-icon{--mdc-icon-size:20px}
  .settings .actions button.pulse{animation:pulse 1.6s ease-in-out infinite}
  @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(var(--hc-ink-rgb),.35)}50%{box-shadow:0 0 0 8px rgba(var(--hc-ink-rgb),0)}}
  @media (max-width:900px){
    .settings{--spt:24px}
    .settings.page{padding-top:var(--spt);padding-bottom:calc(96px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .settings .phead{margin-bottom:14px}
    .settings .phead{flex-direction:row;align-items:flex-start;gap:10px}
    .settings .phead .peb{display:none}
    .settings .phead h1{font-size:26px;letter-spacing:-1px;margin-top:4px}
    .settings .sbody{grid-template-columns:minmax(0,1fr)}
    .settings .tabs{position:static}
    .settings .scols{columns:1}
    .settings .tabs>button.on{background:none}
    .settings.open .tabs,.settings:not(.open) .scontent{display:none}
    .settings .sback{display:inline-flex;align-items:center;gap:2px;background:none;padding:4px 6px 4px 0;margin-bottom:10px}
    .settings .sback ha-icon{--mdc-icon-size:22px}
    .settings .scontent{padding:16px 14px 6px}
    .settings .sback{color:var(--hc-ui-accent-ink)}
    .settings .f{grid-template-columns:minmax(0,1fr)}
    .settings .f:has(>input[type=checkbox]),.settings .f:has(>button),.settings .f:has(>.sval){grid-template-columns:minmax(0,1fr) auto}
    .settings .dgrid{grid-template-columns:1fr 1fr;gap:8px}
    .settings .dtile{padding:8px;gap:8px}
    .settings .dpv{width:calc(var(--card-w) * .55);height:calc(var(--card-h) * .55)}
    .settings .dsc{transform:scale(.55)}
    .settings .row,.settings .row.r4{grid-template-columns:1fr}
    .settings .actions button{height:38px;padding:0 14px;font-size:11px}
  }
  /* the studio's side panel (studio.js) is as narrow as a phone */
    .settings.side{--spt:24px}
    .settings.side.page{padding-top:var(--spt);padding-bottom:calc(96px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .settings.side .phead{margin-bottom:14px}
    .settings.side .phead{flex-direction:row;align-items:flex-start;gap:10px}
    .settings.side .phead .peb{display:none}
    .settings.side .phead h1{font-size:26px;letter-spacing:-1px;margin-top:4px}
    .settings.side .sbody{grid-template-columns:minmax(0,1fr)}
    .settings.side .tabs{position:static}
    .settings.side .scols{columns:1}
    .settings.side .tabs>button.on{background:none}
    .settings.side.open .tabs,.settings.side:not(.open) .scontent{display:none}
    .settings.side .sback{display:inline-flex;align-items:center;gap:2px;background:none;padding:4px 6px 4px 0;margin-bottom:10px}
    .settings.side .sback ha-icon{--mdc-icon-size:22px}
    .settings.side .scontent{padding:16px 14px 6px}
    .settings.side .sback{color:var(--hc-ui-accent-ink)}
    .settings.side .f{grid-template-columns:minmax(0,1fr)}
    .settings.side .f:has(>input[type=checkbox]),.settings.side .f:has(>button),.settings.side .f:has(>.sval){grid-template-columns:minmax(0,1fr) auto}
    .settings.side .dgrid{grid-template-columns:1fr 1fr;gap:8px}
    .settings.side .dtile{padding:8px;gap:8px}
    .settings.side .dpv{width:calc(var(--card-w) * .55);height:calc(var(--card-h) * .55)}
    .settings.side .dsc{transform:scale(.55)}
    .settings.side .row,.settings.side .row.r4{grid-template-columns:1fr}
    .settings.side .actions button{height:38px;padding:0 14px;font-size:11px}
`;
