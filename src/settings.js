import { birthdayDays, tickerCalendars } from "./extras2.js";
import { situationOf, SITUATION_LABEL } from "./situation.js";
// Settings page: edits a draft of the config and stores it per user with Home Assistant's
// frontend user-data storage (frontend/set_user_data). config.json stays the base; user data overrides it.
// The page is split into seven categories (left) so each topic stays small.
import { t, locale, LANGUAGES } from "./i18n.js";
import { attentionSettings } from "./attention-settings.js";
import { html, nothing } from "lit";
import { domain, slug, roomSlug, SUFFIX, VERSION, labelClick } from "./util.js";
import { QUICK_TYPES, QUICK_DOMAINS, triggerCandidates, selfUpdate } from "./features.js";
import { headerSensorFields } from "./header-settings.js";
import { PAGES } from "./pages.js";
import { mediaCandidates } from "./integrations/medialib.js";
import { muPlayers } from "./integrations/musiclib.js";
import { phoReady, phoFolders, phoKeywords } from "./integrations/photolib.js";
import { defaultsGrid } from "./defaults.js";
import { dragRows } from "./drag.js";
import { iconInput } from "./iconpicker.js";
import { solarSettings } from "./cards2.js";
import { timerScriptId, installTimerScript } from "./plugtimer.js";

export const USER_DATA_KEY = "hacasa_nova" + (SUFFIX ? "_dev" : "");

// carried over once when the key is empty: pre-release names, or (dev build) a copy of the real settings
const OLD_USER_DATA_KEYS = SUFFIX ? ["hacasa_nova"] : ["kamer_panel", "homio_panel"];
/** null = nothing stored yet. Throws when Home Assistant could not be asked (connection lost, HA starting):
 *  that must never look like an empty store, or the wizard opens and saving it wipes the real settings (#172) */
export async function loadUserConfig(hass) {
  const r = await hass.callWS({ type: "frontend/get_user_data", key: USER_DATA_KEY });
  if (r?.value) return r.value;
  for (const key of OLD_USER_DATA_KEYS) {
    const o = await hass.callWS({ type: "frontend/get_user_data", key });
    if (o?.value) { await hass.callWS({ type: "frontend/set_user_data", key: USER_DATA_KEY, value: o.value }); console.info(`[hacasa-nova] settings migrated from ${key}`); return o.value; }
  }
  return null;
}
export const saveUserConfig = (hass, value) => hass.callWS({ type: "frontend/set_user_data", key: USER_DATA_KEY, value });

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

/* ---------- small form helpers ---------- */
/** while the settings search builds every category: the rows it meets ({ cat, grp, label, sub }), else null */
let INDEX = null, CUR_CAT = null, CUR_GRP = null;
export const field = (label, control, sub) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label, sub }); return html`<label class="f" @click=${labelClick}><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</label>`; };
/** a row like field() whose control is a button or holds several controls (a label would pass its clicks on to the first one) */
const fdiv = (label, control, sub) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label, sub }); return html`<div class="f"><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</div>`; };
export const text = (v, on, ph = "") => html`<input type="text" .value=${v ?? ""} placeholder=${ph} @change=${e => on(e.target.value || null)}>`;
const number = (v, on) => html`<input type="number" .value=${v ?? ""} @change=${e => on(e.target.value === "" ? null : +e.target.value)}>`;
export const check = (v, on) => html`<input type="checkbox" .checked=${!!v} @change=${e => on(e.target.checked)}>`;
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

/** the seven categories of the settings page (a list on the left, a list you tap into on phones). Only what counts for
 *  the whole panel, or what several cards share, lives here: what one card uses is in that card's settings
 *  (card-globals.js), what one page uses in its page settings */
export const CATEGORIES = () => [
  { id: "look", label: t("Weergave"), sub: t("taal, uiterlijk, bovenbalk, telefoon, slaapstand"), icon: "mdi:palette-outline" },
  { id: "rooms", label: t("Kamers en pagina's"), sub: t("kamers, pagina's, Meer-menu"), icon: "mdi:floor-plan" },
  { id: "home", label: t("Startpagina"), sub: t("meldingen, aandacht, situatie, snelle acties"), icon: "mdi:home-outline", note: t("Wat de startpagina doet, naast de kaarten zelf.") },
  { id: "dev", label: t("Apparaten en gedrag"), sub: t("tikken, lampen, beweging, deurbel, modi"), icon: "mdi:gesture-tap" },
  { id: "conn", label: t("Verbindingen"), sub: t("energie, agenda's, afval, media"), icon: "mdi:connection", note: t("Gegevens die meerdere kaarten en pagina's gebruiken. Eén keer instellen, elke kaart neemt ze over.") },
  { id: "cards", label: t("Kaarten"), sub: t("instellingen per kaart, templatekaarten"), icon: "mdi:cards-outline", note: t("Wat maar één kaart gebruikt, stel je in op die kaart: ⋯ → Kaart instellen, of tik erop in de bewerkmodus.") },
  { id: "about", label: t("Back-up en info"), sub: t("bestand, versie, opnieuw beginnen"), icon: "mdi:information-outline" },
];
/** on a phone the list and a category share the screen: start each at the top */
const toTop = p => requestAnimationFrame(() => { const c = p.shadowRoot?.querySelector(".settings .scontent"); if (c) c.scrollTop = 0; });
/** the tab ids before 3.2, should anything still set one */
const OLD_TABS = { algemeen: "look", paginas: "rooms", kamers: "rooms", meer: "rooms", startpagina: "home", acties: "home", standaard: "dev", meldingen: "dev", modi: "dev", media: "conn", agenda: "conn", energie: "conn", templates: "cards", kaarten: "cards" };

export function renderSettings(p) {
  const hass = p.hass, d = p.draft, cats = CATEGORIES();
  const tab = cats.some(x => x.id === p.stab) ? p.stab : OLD_TABS[p.stab] || "look", cat = cats.find(c => c.id === tab);
  const set = (k, v) => { p.draft = { ...d, [k]: v }; };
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

  const waste = d.home?.waste || [], setWaste = (i, k, v) => setHome("waste", waste.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const modes = d.modes || [], setMode = (i, k, v) => set("modes", modes.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const more = d.more || [], setMore = (i, k, v) => set("more", more.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const quick = d.home?.quick || [], setQuick = (i, k, v) => setHome("quick", quick.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const calendars = ofDomains(hass, "calendar");
  const motion = p.rooms.flatMap(r => r.ents.motion.map(e => ({ ...e.state, entity_id: e.id, room: r })));

  const dirty = stripped(d) !== stripped(p.config);
  /** a group: a small heading over one rounded list of rows. The body is a function so the search can tell which group a row is in */
  const grp = (title, body, { meta = "", foot = "", bare = false, wide = false } = {}) => {
    if (INDEX) { CUR_GRP = title; INDEX.push({ cat: CUR_CAT, grp: title, label: title }); }
    const b = body();
    return html`<section class=${wide ? "sgrp wide" : "sgrp"} data-g=${title}><h3>${title}${meta ? html`<small>${meta}</small>` : nothing}</h3>${bare ? b : html`<div class="list">${b}</div>`}${foot ? html`<p class="sfoot">${foot}</p>` : nothing}</section>`;
  };
  const go = (label, onclick) => html`<button @click=${onclick}>${label}</button>`;
  const pageName = key => key === "home" ? t("Startpagina") : (p.rooms.find(r => r.id === key)?.name || key);
  const cardSummary = c => [c.name && t("naam: {n}", { n: c.name }), c.icon && t("icoon: {n}", { n: c.icon }), c.tap === "popup" && t("tikken opent details"), c.confirm && t("Eerst bevestigen").toLowerCase(), c.measureOnly && t("Alleen meten").toLowerCase(), c.hidden && t("verborgen"), c.showOn === "phone" && t("alleen op telefoon"), c.showOn === "desktop" && t("alleen op tablet en computer"), c.noColor && t("kleur uit"), c.noArt && t("albumhoes uit"), c.noMode && t("modusknoppen uit"), c.noPreset && t("thuis/weg uit"), c.live && t("live beeld"), c.noAppliance && t("apparaatfuncties uit"), c.threshold != null && t("drempel {n} W", { n: c.threshold })].filter(Boolean).join(" · ");
  const ename = id => id && hass.states[id] ? hass.states[id].attributes.friendly_name || id : null;
  const phOn = phoReady(p) || d.photos?.off === true, muOn = muPlayers(p).length > 0 || !!d.music;
  const su = selfUpdate(p);
  const tbc = d.topbar || {}, setTb = (k, v) => set("topbar", { ...tbc, [k]: v }), everyone = ofDomains(hass, "person");

  const content = {
    look: () => html`
      ${grp(t("Taal en tijd"), () => html`
        ${field(t("Taal"), html`<select @change=${e => set("language", e.target.value || undefined)}><option value="" ?selected=${!d.language}>${t("automatisch (taal van Home Assistant)")}</option>${Object.entries(LANGUAGES).map(([k, l]) => html`<option value=${k} ?selected=${d.language === k}>${l}</option>`)}</select>`, t("direct zichtbaar na opslaan"))}
        ${field(t("Tijdnotatie"), html`<select @change=${e => set("timeFormat", e.target.value || undefined)}><option value="" ?selected=${!d.timeFormat}>${t("automatisch (zoals Home Assistant)")}</option><option value="12" ?selected=${d.timeFormat === "12"}>${t("12-uurs (2:30 PM)")}</option><option value="24" ?selected=${d.timeFormat === "24"}>${t("24-uurs (14:30)")}</option></select>`, t("automatisch volgt de tijdnotatie in je Home Assistant-profiel"))}`)}
      ${grp(t("Uiterlijk"), () => html`
        ${field(t("Titel"), text(d.title, v => set("title", v), t("Thuis") + "."), t("linksboven in de navigatie"))}
        ${field(t("Lettertype"), html`<select @change=${e => set("font", e.target.value || undefined)}><option value="" ?selected=${!d.font}>${t("Hanken Grotesk (meegeleverd)")}</option><option value="system" ?selected=${d.font === "system"}>${t("systeemlettertype")}</option></select>`, t("Hanken Grotesk zit in HaCasa Nova zelf, er wordt niets van internet geladen"))}
        ${field(t("Rijen kaarten"), pills([{ v: "", l: t("1 rij") }, { v: "2", l: t("2 rijen") }], d.cardRows === 2 ? "2" : "", "", v => set("cardRows", v ? 2 : undefined)), t("op een groot scherm; de kaarten worden kleiner om te passen, op een laag scherm blijft het één rij"))}
        ${field(t("Animaties"), check(!d.noMotion, v => set("noMotion", v ? undefined : true)), t("overgangen en kleine bewegingen; uit = alles direct, handig op een trage wandtablet"))}
        ${field(t("Prestatiemodus"), check(!!d.perfMode, v => set("perfMode", v ? true : undefined)), t("voor een trage wandtablet: geen live vervaging achter de kaarten, de foto staat stil"))}`)}
      ${grp(t("Bovenbalk"), () => html`
        ${field(t("Wie is thuis"), check(tbc.people !== false, v => setTb("people", v ? undefined : false)), t("hoeveel mensen thuis zijn; tik voor wie waar is"))}
        ${tbc.people !== false && everyone.length ? fdiv(t("Wie telt mee"), html`${chips(everyone, tbc.persons || null, everyone.map(s => s.entity_id), l => setTb("persons", l.length === everyone.length ? undefined : l))}`, t("standaard iedereen")) : nothing}
        ${field(t("Alarm"), check(tbc.alarm !== false, v => setTb("alarm", v ? undefined : false)), t("de stand van het alarm; tik voor de bediening"))}
        ${tbc.alarm !== false ? field(t("Welk alarm"), select(hass, "alarm_control_panel", tbc.alarmEntity, v => setTb("alarmEntity", v || undefined), { empty: t("zoals de beveiligingskaart") })) : nothing}
        ${field(t("Meldingen"), check(!!tbc.notifications, v => setTb("notifications", v || undefined)), t("de meldingen van Home Assistant, in een lijstje onder de knop; wissen kan daar ook"))}
        ${field(t("Assist"), check(!!tbc.assist, v => setTb("assist", v || undefined)), t("praat met de assistent van Home Assistant, zoals in zijn eigen Assist-venster"))}
        ${tbc.assist ? (() => { if (!p._pipes && hass.callWS) { p._pipes = []; hass.callWS({ type: "assist_pipeline/pipeline/list" }).then(r => { p._pipes = r.pipelines || []; p.requestUpdate(); }).catch(() => {}); }
          return field(t("Assistent"), html`<select @change=${e => setTb("pipeline", e.target.value || undefined)}><option value="" ?selected=${!tbc.pipeline}>${t("de voorkeursassistent van Home Assistant")}</option>${(p._pipes || []).map(x => html`<option value=${x.id} ?selected=${tbc.pipeline === x.id}>${x.name}</option>`)}</select>`, t("ingesteld bij Instellingen › Spraakassistenten in Home Assistant")); })() : nothing}`, { foot: t("de knoppen rechtsboven, naast de klok") })}
      ${grp(t("Op telefoon"), () => html`
        ${field(t("Balk op telefoon"), pills([{ v: "", l: t("onderaan") }, { v: "top", l: t("bovenaan") }], d.phoneNav, "", v => set("phoneNav", v)), t("onderaan: thuis, kamers, twee sneltoetsen en meer; bovenaan: menu- en zoekknop in de bovenbalk zoals in 3.0"))}
        ${d.phoneNav !== "top" ? [0, 1].map(i => field(t("Sneltoets {n}", { n: i + 1 }), html`<select @change=${e => { const cur = d.bottomTabs || ["sensoren", "energie"]; const next = [...cur]; next[i] = e.target.value; set("bottomTabs", next); }}><option value="" ?selected=${(d.bottomTabs || ["sensoren", "energie"])[i] === ""}>${t("geen")}</option>${Object.entries(PAGES).map(([k, v]) => html`<option value=${k} ?selected=${(d.bottomTabs || ["sensoren", "energie"])[i] === k}>${t(v.label)}</option>`)}</select>`, i === 0 ? t("pagina's in de balk onderaan, naast de kamers") : "")) : nothing}
        ${d.navMode === "floors" ? field(t("Menu op telefoon"), html`<select @change=${e => set("navExpand", e.target.value ? true : undefined)}><option value="" ?selected=${!d.navExpand}>${t("verdieping uitklappen met tikken")}</option><option value="1" ?selected=${!!d.navExpand}>${t("alle verdiepingen uitgeklapt")}</option></select>`, t("hoe de kamers in het menu op telefoon en tablet staan")) : nothing}`)}
      ${grp(t("Zwevende mediaspeler"), () => html`
        ${field(t("Tonen"), check(!!d.home?.nowPlaying?.on, v => setNp("on", v || undefined)))}
        ${field(t("Speler"), select(hass, "media_player", d.home?.nowPlaying?.player, v => setNp("player", v || undefined), { empty: t("de speler die nu speelt") }))}
        ${field(t("Laatste nummer laten staan"), check(!!d.home?.nowPlaying?.keep, v => setNp("keep", v || undefined)), t("anders verdwijnt de balk als er niets speelt"))}`, { foot: t("op telefoons een nu-speelt-balk boven de navigatie; tik erop voor de bediening") })}
      ${grp(t("Slaapstand"), () => html`
        ${fdiv(t("Slaapstand na"), html`<div class="two">${number(d.idleMinutes ?? 0, v => set("idleMinutes", v))}<button @click=${() => p.showIdle()}>${t("Nu tonen")}</button></div>`, t("minuten zonder aanraking; 0 = uit"))}
        ${phOn ? field(t("Foto's in de slaapstand"), check(!!d.photos?.idle, v => set("photos", { ...(d.photos || {}), idle: v || undefined })), (d.idleMinutes ?? 0) > 0 ? t("de diavoorstelling vult het slaapscherm, met een kleine klok; tik om te stoppen") : t("zet eerst ‘Slaapstand na’ op een aantal minuten")) : nothing}`)}`,

    rooms: () => html`
      ${grp(t("Kamers"), () => html`
        ${field(t("Navigatie"), html`<select @change=${e => set("navMode", e.target.value || undefined)}><option value="" ?selected=${d.navMode !== "floors"}>${t("per kamer")}</option><option value="floors" ?selected=${d.navMode === "floors"}>${t("per verdieping, kamers in een uitklapmenu")}</option></select>`, Object.keys(hass.floors || {}).length ? t("verdiepingen komen uit Home Assistant (Instellingen › Ruimtes)") : t("nog geen verdiepingen in Home Assistant: maak ze aan bij Instellingen › Ruimtes"))}
        ${!Array.isArray(d.rooms) ? field(t("Maximum"), number(d.maxRooms, v => set("maxRooms", v || undefined)), t("alleen in de automatische stand: leeg = alle ruimtes met apparaten (3.0 stopte stil bij 9)")) : nothing}
        <ul class="rooms" data-drag>
        ${selected.map((a, i) => html`<li class=${p.roomDrag === a.id ? "on drag" : "on"} data-k=${a.id}><span class="grip" title=${t("Sleep om te verplaatsen")} @pointerdown=${ev => dragRows(ev, a.id, order => { p.roomDrag = a.id; setRooms(order.map(id => selected.find(x => x.id === id))); }, order => { p.roomDrag = null; setRooms(order.map(id => selected.find(x => x.id === id))); })}><ha-icon icon="mdi:drag"></ha-icon></span><span>${a.name}</span>
          <button title=${t("Omhoog")} @click=${() => move(i, -1)}>↑</button><button title=${t("Omlaag")} @click=${() => move(i, 1)}>↓</button>
          <button title=${t("Verbergen")} @click=${() => setRooms(selected.filter(x => x.id !== a.id))}>×</button></li>`)}
        ${rest.map(a => html`<li><span>${a.name}</span><button title=${t("Tonen")} @click=${() => setRooms([...selected, a])}>+</button></li>`)}
        </ul>`, { meta: t("{n} zichtbaar · volgorde = navigatie", { n: selected.length }) })}
      ${grp(t("Pagina's"), () => html`
        ${field(t("Kamerfoto"), text(d.roomImage, v => set("roomImage", v), "/local/images/rooms/{slug}.jpg"), t("{slug} wordt de ruimtenaam · per kamer aanpasbaar bij Pagina's", { slug: "{slug}" }))}
        ${field(t("Foto startpagina"), text(d.homeImage, v => set("homeImage", v), "/local/images/rooms/home.jpg"))}
        <ul class="rooms">${["home", ...p.rooms.map(r => r.id)].map(key => { const pc = d.pages?.[key] || {}; const n = (pc.hidden || []).length, o = (pc.order || []).length, tk = Object.values(pc.ticker || {}).filter(v => v === false).length;
          return html`<li class="on"><span>${pageName(key)}<small>${[pc.title && t("titel: {t}", { t: pc.title }), pc.image && t("eigen foto"), n && t("{n} verborgen", { n }), o && t("eigen volgorde"), tk && t("{n} meldingen uit", { n: tk }), (pc.lines || []).length && t("{n} eigen regels", { n: pc.lines.length })].filter(Boolean).join(" · ") || t("standaard")}</small></span>
            <button @click=${() => p.openPopup({ type: "page", key })}>${t("Instellen")}</button>${Object.keys(pc).length ? html`<button title=${t("Herstel")} @click=${() => { const pages = { ...d.pages }; delete pages[key]; set("pages", pages); }}>×</button>` : nothing}</li>`; })}
          <li class="on"><span>${t("Sensoren")}</span><button @click=${() => p.openPopup({ type: "sensorPageSettings" })}>${t("Instellen")}</button></li></ul>`,
        { foot: t("per pagina: titel, foto, kop, kaarten en de meldingenregel. Sneller: houd de titel van een pagina ingedrukt.") })}
      ${grp(t("Extra pagina's"), () => [["media", t("Mediatheek"), t("films en series van je mediaserver"), true], ["music", t("Muziek"), t("je bibliotheek uit Music Assistant"), muOn], ["photos", t("Foto's"), t("uit de mediabronnen van Home Assistant"), phOn]].filter(x => x[3]).map(([k, l, sub]) => { const c = d[k] || {}, cur = c.off === true ? "off" : c.room === false ? "more" : "bar";
          return field(l, pills([{ v: "bar", l: t("in de kamerbalk") }, { v: "more", l: t("onder Meer") }, { v: "off", l: t("uit") }], cur, "bar", v => set(k, { ...c, off: v === "off" ? true : undefined, room: v === "more" ? false : undefined })), sub); }),
        { foot: t("in de kamerbalk: als laatste kamer; onder Meer: via het Meer-menu; uit: ook geen kaart op de startpagina") })}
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
        ${field(t("Vermogen nu"), select(hass, "sensor", d.home?.energy?.power, v => setEnergy("power", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "W" }))}
        ${field(t("Verbruik vandaag"), select(hass, "sensor", d.home?.energy?.today, v => setEnergy("today", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "kWh" }))}
        ${field(t("Teruggeleverd"), select(hass, "sensor", d.home?.energy?.returned, v => setEnergy("returned", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "kWh" }))}
        ${field(t("Prijs per kWh"), html`<input type="number" step="0.01" min="0" .value=${d.home?.energy?.price ?? ""} placeholder="0.30" @change=${e => setEnergy("price", e.target.value === "" ? undefined : +e.target.value)}>`, t("voor de kostenregel op stekkerkaarten"))}
        ${field(t("Gas"), select(hass, "sensor", d.home?.energy?.gas, v => setEnergy("gas", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "m³" }))}
        ${solarSettings(p, d, setEnergy, field)}`, { foot: t("de energiekaart verschijnt zodra Vermogen nu is gekozen") })}
      ${grp(t("Agenda's"), () => calendars.length ? chips(calendars, d.home?.calendars || null, calendars.map(c => c.entity_id), l => setHome("calendars", l)) : html`<div class="hint">${t("Geen agenda's gevonden")}</div>`, { foot: t("voor de agendakaart en de regel onder de begroeting") })}
      ${grp(t("Afval"), () => html`
        ${waste.map((w, i) => html`<div class="row">${select(hass, "sensor", w.entity, v => setWaste(i, "entity", v), { empty: t("kies sensor") })}${text(w.label, v => setWaste(i, "label", v), "label")}<button @click=${() => setHome("waste", waste.filter((_, j) => j !== i))}>×</button></div>`)}
        <button class="add" @click=${() => setHome("waste", [...waste, { entity: null, label: "" }])}>${t("+ afvalstroom")}</button>`, { foot: t("Afvalbeheer-sensoren") })}
      ${(() => { const cands = mediaCandidates(p).map(g => ({ entity_id: g.id, attributes: { friendly_name: g.name } })), md = d.media || {}, setMd = (k, v) => set("media", { ...md, [k]: v });
        return grp(t("Mediatheek"), () => html`
          ${cands.length ? field(t("Bronnen"), chips(cands, md.sensors, cands.map(s => s.entity_id), l => setMd("sensors", l.length === cands.length ? undefined : l)), t("sensoren in het formaat van de Upcoming Media Card (Emby, mediarr …), JellyHA voor Jellyfin en de Plex-integratie; standaard alle"))
            : field(t("Bronnen"), html`<span class="mlnone">${t("geen gevonden")}</span>`, t("welke integraties je nodig hebt: zie Uitleg hieronder"))}
          ${fdiv(t("Welke bronnen?"), go(t("Uitleg"), () => p.openPopup({ type: "mlhelp" })), t("wat herkend wordt en welke integraties je nodig hebt"))}
          ${field(t("Titels per bron"), html`<input type="number" min="1" max="30" .value=${String(md.max || 12)} @change=${e => setMd("max", +e.target.value && +e.target.value !== 12 ? +e.target.value : undefined)}>`)}`); })()}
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
          ["weather", t("Weer"), [ename(p.home?.weather?.entity_id) || t("automatisch"), d.outWarn && t("eigen waarschuwingsbron")]],
          ["climate", t("Thermostaat"), [ename(d.home?.climate) || ename(p.home?.climate?.entity_id) || t("automatisch")]],
          ["security", t("Beveiliging"), [ename(d.home?.alarm) || ename(p.home?.alarm?.entity_id) || t("automatisch")]],
          ["scenes", t("Scènes"), [d.home?.scenes ? t("{n} gekozen", { n: d.home.scenes.length }) : t("de eerste vier")]],
          ["birthdays", t("Verjaardagen"), [t("{n} agenda's", { n: (d.home?.birthdays?.calendars || []).length }), t("{n} dagen vooruit", { n: birthdayDays(d.home?.birthdays?.days) })]],
          ...(phOn ? [["photolib", t("Foto's"), [t("elke {n} s", { n: d.photos?.interval || 8 }), d.photos?.stars && "★".repeat(d.photos.stars), d.photos?.keyword]]] : []),
        ].map(([key, l, sum]) => { if (INDEX) INDEX.push({ cat: CUR_CAT, grp: CUR_GRP, label: l, sub: sum.filter(Boolean).join(" · ") });
          return html`<li class="on"><span>${l}<small>${sum.filter(Boolean).join(" · ")}</small></span><button @click=${() => p.openCardForm(key)}>${t("Instellen")}</button></li>`; })}</ul>`,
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
      ${grp(t("Over HaCasa Nova"), () => html`
        ${fdiv(t("Versie"), html`<span class="sval">${VERSION}${su ? html` · <a class="upd" @click=${su.open}>${t("{v} beschikbaar", { v: String(su.to).replace(/^v/, "") })}</a>` : nothing}</span>`)}
        ${field(t("Controleren op updates"), check(!d.noUpdateCheck, v => set("noUpdateCheck", v ? undefined : true)), t("melding op de startpagina als er een nieuwe HaCasa Nova is (alleen voor beheerders)"))}
        ${fdiv(t("Installatiehulp"), go(t("Opnieuw starten"), () => p.openPopup({ type: "wizard", step: 0 })), t("opnieuw doorlopen; wijzigt alleen wat je invult"))}
        ${p.hashMode ? nothing : fdiv(t("Startpagina van HA"), p.isSystemDefault ? html`<button class="on" disabled>${t("Startpagina voor iedereen (ingesteld door een beheerder)")}</button>` : html`<button class=${p.isDefault ? "on" : ""} @click=${() => p.setDefault(!p.isDefault)}>${p.isDefault ? t("HaCasa Nova is de startpagina") : t("Maak HaCasa Nova de startpagina")}</button>`, t("Home Assistant opent dan met dit panel (per gebruiker)"))}`)}
      ${grp(t("Opnieuw beginnen"), () => fdiv(t("Alles herstellen"), html`<button class="danger" @click=${() => { if (confirm(t("Alle HaCasa-instellingen van deze gebruiker wissen en terug naar de standaard?"))) p.resetSettings(); }}>${t("Herstellen")}</button>`, t("wist alle HaCasa-instellingen van deze gebruiker")))}`,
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
      ...found.filter(x => hit(x.label) || hit(x.sub)).map(x => ({ label: x.label, path: name(x.cat) + (x.grp && x.grp !== x.label ? " › " + x.grp : ""), go: () => { p.sq = ""; p.stab = x.cat; p.sopen = true; p._sflash = x.grp; } })),
      ...moved.filter(([l]) => hit(l)).map(([l, key]) => ({ label: l, path: where[key], tag: t("op de kaart"), go: () => { p.sq = ""; p.openCardForm(key); } })),
      ...[t("Temperatuur"), t("Luchtvochtigheid"), t("Extra kopwaarden")].filter(hit).map(l => ({ label: l, path: t("Startpagina › Pagina-instellingen › Kop"), tag: t("op de pagina"), go: () => { p.sq = ""; home(); } })),
    ].filter(r => { const k = r.label + "|" + r.path; return !seen.has(k) && seen.add(k); }).slice(0, 40);
  }
  if (p._sflash) { const g = p._sflash; p._sflash = null; requestAnimationFrame(() => { const el = [...(p.shadowRoot?.querySelectorAll(".sgrp") || [])].find(s => s.dataset.g === g); if (el) { el.scrollIntoView({ block: "start", behavior: "smooth" }); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1700); } }); }

  return html`<section class=${p.sopen ? "settings page open" : "settings page"}>
    <header class="phead"><div><div class="peb">HaCasa Nova<i class="dt"></i>${VERSION}</div><h1>${t("HaCasa instellingen")}</h1></div>
      <div class="actions">
        ${p.saved ? html`<span class="ok"><ha-icon icon="mdi:check-circle-outline"></ha-icon>${t("Opgeslagen")}</span>` : dirty ? html`<span class="dirty"><ha-icon icon="mdi:circle-medium"></ha-icon>${t("Niet opgeslagen")}</span>` : nothing}
        <button class=${dirty ? "primary pulse" : "primary"} @click=${() => p.saveSettings()}>${t("Opslaan")}</button>
        <button @click=${() => { if (!dirty || confirm(t("Wijzigingen niet opgeslagen. Toch sluiten?"))) p.go(null); }}>${t("Sluiten")}</button>
      </div></header>
    <div class="sbody">
      <nav class="tabs">
        <label class="ssearch"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" .value=${p.sq || ""} placeholder=${t("Zoek in instellingen")} aria-label=${t("Zoek in instellingen")} @input=${e => { p.sq = e.target.value; }}></label>
        ${results ? (results.length ? html`<div class="sres">${results.map(r => html`<button @click=${r.go}><b>${r.label}</b><small>${r.path}</small>${r.tag ? html`<i>${r.tag}</i>` : nothing}</button>`)}</div>`
          : html`<div class="snone">${t("Niets gevonden voor “{q}”", { q: p.sq.trim() })}</div>`)
        : cats.map(c => html`<button class=${c.id === tab ? "on" : ""} @click=${() => { p.stab = c.id; p.sopen = true; toTop(p); }}><ha-icon icon=${c.icon}></ha-icon><span>${c.label}<small>${c.sub}</small></span></button>`)}
        ${results ? nothing : html`<p class="snote">${t("Opgeslagen per gebruiker in Home Assistant. Leeg laten = automatisch of de waarde uit config.json.")}</p>`}
      </nav>
      <div class="scontent">
        <button class="sback" @click=${() => { p.sopen = false; toTop(p); }}><ha-icon icon="mdi:chevron-left"></ha-icon>${t("Instellingen")}</button>
        <div class="shead"><ha-icon icon=${cat.icon}></ha-icon><div><h2>${cat.label}</h2><p>${cat.note || cat.sub}</p></div></div>
        <div class="scols">${content[tab]()}</div>
      </div>
    </div>
  </section>`;
}

export const settingsStyles = `
  .settings{--spt:16px;--acc:#f2694b;--pane:rgba(20,22,26,.42);--pline:rgba(255,255,255,.08);--lst:rgba(255,255,255,.06);--sep:rgba(255,255,255,.07)}
  .settings.page{display:flex;flex-direction:column;overflow:hidden;padding-bottom:28px}
  .settings .phead{flex:none;align-items:center;margin-bottom:22px}
  .settings .sbody{flex:1;min-height:0;display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:20px}
  .settings .tabs{display:flex;flex-direction:column;gap:2px;align-self:start;max-height:100%;overflow:auto;scrollbar-width:thin;padding:12px;border-radius:14px;background:var(--pane);border:1px solid var(--pline);backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3)}
  .settings .tabs>button{display:flex;align-items:center;gap:14px;text-align:left;padding:9px 12px;min-height:54px;border-radius:10px;background:none;font-size:15px;font-weight:600;line-height:1.25;color:var(--fg-2);transition:background .15s,color .15s}
  .settings .tabs>button>ha-icon{flex:none;--mdc-icon-size:22px;opacity:.85}
  .settings .tabs>button:hover{background:rgba(255,255,255,.06);color:#fff}
  .settings .tabs>button.on{background:rgba(255,255,255,.12);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#fff}
  .settings .tabs>button.on>ha-icon{opacity:1}
  .settings .tabs>button>span:last-child{display:block;min-width:0}
  .settings .tabs small{display:block;font-size:12.5px;font-weight:500;color:var(--fg-3);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .settings .snote{font-size:12px;color:var(--fg-3);line-height:1.45;margin:10px 12px 4px}
  .settings .ssearch{display:flex;align-items:center;gap:8px;padding:0 12px;margin-bottom:8px;border-radius:10px;background:rgba(255,255,255,.07);border:1px solid var(--pline)}
  .settings .ssearch:focus-within{border-color:rgba(255,255,255,.3)}
  .settings .ssearch ha-icon{--mdc-icon-size:20px;opacity:.7;flex:none}
  .settings .ssearch input{background:none;border:0;padding:11px 0;border-radius:0}
  .settings .sres{display:flex;flex-direction:column;gap:2px;max-height:65vh;overflow:auto}
  .settings .sres button{display:block;width:100%;text-align:left;background:none;padding:9px 12px;line-height:1.3;border-radius:10px}
  .settings .sres button:hover{background:rgba(255,255,255,.08)}
  .settings .sres b{display:block;font-size:14px}
  .settings .sres small{display:block;font-size:12px;font-weight:500;color:var(--fg-3);margin-top:2px}
  .settings .sres i{display:inline-block;margin-top:4px;padding:1px 8px;border-radius:999px;background:rgba(242,105,75,.3);font-style:normal;font-size:11px;font-weight:700}
  .settings .snone{padding:10px 12px;font-size:13px;color:var(--fg-2)}
  .settings .scontent{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.22) transparent;border-radius:14px;background:var(--pane);border:1px solid var(--pline);backdrop-filter:blur(22px) saturate(1.3);-webkit-backdrop-filter:blur(22px) saturate(1.3);padding:26px 28px 12px}
  .settings .sback{display:none}
  .settings .shead{display:flex;gap:16px;align-items:center;margin-bottom:22px}
  .settings .shead>ha-icon{flex:none;--mdc-icon-size:34px}
  .settings .shead h2{font-size:28px;font-weight:600;letter-spacing:-.6px;line-height:1.1;margin:0}
  .settings .shead p{font-size:13.5px;color:var(--fg-2);margin-top:4px;line-height:1.4}
  .settings .scols{columns:2 400px;column-gap:22px}
  .settings .scols>*{break-inside:avoid}
  .settings .scols>.sbanner,.settings .scols>.sgrp.wide{column-span:all}
  .settings .sbanner{display:flex;flex-wrap:wrap;align-items:center;gap:10px 12px;padding:12px 14px;margin-bottom:22px;border-radius:12px;background:rgba(242,105,75,.16);border:1px solid rgba(242,105,75,.28);font-size:13.5px;line-height:1.45}
  .settings .sbanner>ha-icon{--mdc-icon-size:24px;color:#ff8f74;flex:none}
  .settings .sbanner>div{flex:1 1 260px}
  .settings .sbanner>button{background:var(--acc);border-radius:999px}
  .settings .sgrp{margin-bottom:22px;scroll-margin-top:12px}
  .settings .sgrp h3{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13.5px;font-weight:600;color:var(--fg-2);margin:0 0 8px 4px}
  .settings .sgrp h3 small{font-size:12px;font-weight:500;text-align:right;color:var(--fg-3)}
  .settings .sfoot{font-size:12.5px;color:var(--fg-3);margin:8px 4px 0;line-height:1.45}
  .settings .list{border-radius:12px;background:var(--lst);overflow:hidden}
  .settings .list>*+*{border-top:1px solid var(--sep)}
  .settings .sgrp.flash .list,.settings .sgrp.flash .dsec{animation:sflash 1.7s ease}
  @keyframes sflash{0%,45%{background:rgba(242,105,75,.22)}100%{background:var(--lst)}}
  .settings .f{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:14px;align-items:center;padding:12px 16px;min-height:56px;font-size:14.5px;font-weight:600;line-height:1.3}
  .settings .f small{display:block;font-size:12.5px;font-weight:500;color:var(--fg-3);margin-top:3px;line-height:1.4}
  .settings .f>button,.settings .f>.ok,.settings .f>.sval{justify-self:end}
  .settings .f>input[type=checkbox],.settings .f .two>input[type=checkbox]{justify-self:end;appearance:none;-webkit-appearance:none;width:48px;height:28px;padding:0;border-radius:999px;cursor:pointer;background:radial-gradient(circle 11px at 14px 50%,#fff 96%,transparent) no-repeat,rgba(255,255,255,.2);transition:background .18s}
  .settings .f>input[type=checkbox]:checked,.settings .f .two>input[type=checkbox]:checked{background:radial-gradient(circle 11px at 34px 50%,#fff 96%,transparent) no-repeat,var(--acc)}
  .settings .f>input[type=checkbox]:focus-visible{outline:2px solid #fff;outline-offset:2px}
  .settings .f .two{display:flex;align-items:center;gap:8px;justify-content:flex-end}
  .settings .f .two>input[type=number]{max-width:110px}
  .settings .f .two small{opacity:.8}
  .settings .f .chips+.add{margin-top:6px}
  .settings .sval{font-size:13px;font-weight:600;opacity:.9;text-align:right}
  .settings .mlnone{font-size:13px;font-weight:500;opacity:.75}
  .settings .list>.row{padding:9px 16px;margin:0}
  .settings .list>.chips{padding:13px 16px}
  .settings .list>.hint{padding:13px 16px;margin:0}
  .settings .list>.add{margin:9px 16px 11px;border-top:0}
  .settings .list>.rooms{margin:0}
  .settings .dsec{margin-top:0}
  .settings .dsec+.dsec{margin-top:14px}
  .settings .dgrid{display:grid;grid-template-columns:repeat(auto-fill,calc(var(--card-w) * .62 + 22px));gap:12px}
  .settings .dtile{display:flex;flex-direction:column;gap:10px;padding:10px;border-radius:12px;background:var(--lst);border:0;text-align:left;font-weight:600;cursor:pointer;transition:background .15s}
  .settings .dtile:hover{background:rgba(255,255,255,.12);border-color:var(--line-on)}
  .settings .dpv{position:relative;width:calc(var(--card-w) * .62);height:calc(var(--card-h) * .62);max-width:100%;overflow:hidden;border-radius:6px;pointer-events:none}
  .settings .dsc{position:absolute;top:0;left:0;width:var(--card-w);height:var(--card-h);transform:scale(.62);transform-origin:0 0}
  .settings .dsc .card{animation:none;width:var(--card-w);height:var(--card-h);margin:0}
  .settings .dnone{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px dashed var(--line);border-radius:6px;color:var(--fg-3);text-align:center}
  .settings .dnone ha-icon{--mdc-icon-size:26px}
  .settings .dnone small{font-size:11px;font-weight:500}
  .settings .dl{padding:0 2px 2px}
  .settings .dl b{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:700}
  .settings .dl b i{font-style:normal;min-width:18px;height:18px;padding:0 5px;border-radius:999px;background:rgba(255,255,255,.9);color:#1d1d1f;font-size:10px;display:inline-grid;place-items:center}
  .settings .dl small{display:block;font-size:11px;font-weight:500;color:var(--fg-3);margin-top:3px;line-height:1.35}
  .settings .dsec h4 .link{margin-left:auto;border:0;background:none;color:var(--fg-3);font:inherit;font-size:11px;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  .settings .dsec h4{display:flex;align-items:center;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);margin:0 0 8px 2px}
  .settings .chk3{display:flex;gap:14px;font-weight:600}
  .settings .chk3 label{display:inline-flex;align-items:center;gap:6px}
  .settings select[multiple]{height:auto;padding:6px}
  .settings .hint{font-size:13px;opacity:.85;margin-top:12px;line-height:1.5}
  .settings input,.settings select{width:100%;border:0;border-radius:10px;padding:10px 12px;background:rgba(0,0,0,.22);color:#fff;font:inherit;font-size:14px;outline:none;min-width:0}
  .settings select{color-scheme:dark}
  .settings select option{color:#fff;background:#2b2b2b}
  .settings .rooms{list-style:none}
  .settings .rooms li{display:flex;align-items:center;gap:6px;padding:11px 16px;min-height:54px;font-size:14.5px;font-weight:600;opacity:.6;line-height:1.3}
  .settings .rooms li+li{border-top:1px solid var(--sep)}
  .settings .rooms li.on{opacity:1}
  .settings .rooms li span{flex:1;min-width:0}
  .settings .rooms li span.grip{flex:none;display:grid;place-items:center;width:26px;margin:-6px 2px -6px -6px;padding:6px 0;cursor:grab;touch-action:none;opacity:.6}
  .settings .rooms li span.grip ha-icon{--mdc-icon-size:20px}
  .settings .rooms li.drag{background:rgba(255,255,255,.3);box-shadow:0 8px 24px rgba(0,0,0,.25)}
  .settings .rooms li small{display:block;font-size:12px;font-weight:500;opacity:.8;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .settings button{border:0;border-radius:10px;background:rgba(255,255,255,.12);color:#fff;font:inherit;font-size:13px;font-weight:700;padding:9px 13px;cursor:pointer}
  .settings button.on,.settings button.primary{background:rgba(255,255,255,.4)}
  .settings .chips button,.settings .f .chips button{height:auto;min-height:34px;border:0;border-radius:999px;padding:7px 13px;background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18);color:var(--fg-2);font-size:13px;font-weight:600;letter-spacing:0;text-transform:none}
  .settings .chips button.on,.settings .f .chips button.on{background:rgba(242,105,75,.3);box-shadow:inset 0 0 0 1px rgba(242,105,75,.55);color:#fff}
  .settings .seg{display:inline-flex;flex-wrap:wrap;justify-self:end;gap:2px;padding:3px;border-radius:12px;background:rgba(255,255,255,.07)}
  .settings .seg button{background:none;border-radius:9px;padding:7px 12px;color:var(--fg-2)}
  .settings .seg button.on{background:rgba(255,255,255,.9);color:#1d1d1f}
  .settings .seg sup{font-size:9px;opacity:.6;margin-left:3px}
  .settings .rooms li>button{min-width:36px}
  .settings button.danger{color:#ff9b8a}
  .settings .chips{display:flex;flex-wrap:wrap;gap:6px}
  .settings .row{display:grid;grid-template-columns:1fr 1fr max-content;gap:6px;margin-bottom:4px}
  .settings .row.r4{grid-template-columns:1fr 1fr 1fr max-content}
  .settings .add{margin-top:4px}
  .settings .actions{display:flex;gap:8px;align-items:center;flex:none;flex-wrap:wrap;justify-content:flex-end}
  .settings .actions button{height:44px;padding:0 18px;letter-spacing:1px;text-transform:uppercase;font-size:12px;background:rgba(255,255,255,.12);backdrop-filter:blur(16px);border-radius:999px}
  .settings .actions button.primary{background:rgba(255,255,255,.4)}
  .settings .ok{font-size:13px;opacity:.8}
  .settings .dirty{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#f2b63a}
  .settings .dirty ha-icon{--mdc-icon-size:20px}
  .settings .actions button.pulse{animation:pulse 1.6s ease-in-out infinite}
  @keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(255,255,255,.35)}50%{box-shadow:0 0 0 8px rgba(255,255,255,0)}}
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
    .settings .sback{color:#ff8f74}
    .settings .f{grid-template-columns:minmax(0,1fr)}
    .settings .f:has(>input[type=checkbox]),.settings .f:has(>button),.settings .f:has(>.sval){grid-template-columns:minmax(0,1fr) auto}
    .settings .dgrid{grid-template-columns:1fr 1fr;gap:8px}
    .settings .dtile{padding:8px;gap:8px}
    .settings .dpv{width:calc(var(--card-w) * .55);height:calc(var(--card-h) * .55)}
    .settings .dsc{transform:scale(.55)}
    .settings .row,.settings .row.r4{grid-template-columns:1fr}
    .settings .actions button{height:38px;padding:0 14px;font-size:11px}
  }
`;
