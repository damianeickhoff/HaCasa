// Edit mode (administrators): the strip of the home view or a room shows the cards of that page with a hide (or remove,
// for cards added by hand) button and a grip to drag it into place. Hidden cards leave the strip; a toolbar above it has
// "Verborgen kaarten" (a popup to bring them back) and "Kaart toevoegen". Cards hidden by a condition stay, dimmed. Also the "Kaart toevoegen" popup: an entity, one of the panel's own
// cards (or a new group / graph, configured right there), or a template card from the library with its fields filled in.
import { ACTION_CARD_PREFIX, ACTION_CARD_ICON, actionCall, defaultActionService } from "./action-card.js";
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, locale } from "./i18n.js";
import { isAdmin, profilesOn } from "./profiles.js";
import { domain, num, unavailable, icon, labelClick } from "./util.js";
import { cardFor, homeCards, findCard, anyIco, cardCfg, actionCard, showsByItself } from "./cards.js";
import { GRAPH_HOURS } from "./graph.js";
import { newAgendaKey, allCalendars } from "./agenda-card.js";
import { iconInput } from "./iconpicker.js";
import { plantsKey } from "./plants.js";
import { options, entityIds, numericIds, serviceNames } from "./lists.js";
import { inSide, peek, commitAdd } from "./addpanel.js";

export const canEdit = p => !!p.hass?.user?.is_admin;
/** entity domains that have a card */
export const ADD_DOMAINS = ["light", "switch", "input_boolean", "fan", "lock", "cover", "climate", "media_player", "vacuum", "humidifier", "camera", "binary_sensor", "sensor"];
const DOM_ICON = { light: "mdi:lightbulb-outline", switch: "mdi:power-socket-eu", input_boolean: "mdi:toggle-switch-outline", media_player: "mdi:speaker", cover: "mdi:window-shutter", climate: "mdi:thermostat", fan: "mdi:fan", lock: "mdi:lock-outline", vacuum: "mdi:robot-vacuum", humidifier: "mdi:air-humidifier", camera: "mdi:cctv", binary_sensor: "mdi:radiobox-marked", sensor: "mdi:gauge" };
/** keys of cards the panel makes itself (not an entity, device or template instance) */
export const isBuiltin = key => !key.includes(".") && !key.startsWith("device:") && !key.startsWith("tpl:");
/** template fields a template can ask for when it is placed */
export const TPL_ASK = [["state", "Tekst"], ["label", "Label"], ["visible", "Zichtbaar (voorwaarde)"]];
/** what a group can contain: lights, switches, fans and the switch of an appliance, across all rooms */
export const groupCandidates = (p, kind = "plug") => p.rooms.flatMap(r => (kind === "light" ? r.ents.lights : [...r.ents.switches, ...r.ents.fans, ...r.ents.appliances.filter(a => a.switch).map(a => a.switch)]).map(e => ({ id: e.id, name: `${r.name} · ${e.state?.attributes?.friendly_name || e.id}` })));
export const graphCandidates = p => numericIds(p.hass);
export const hoursLabel = n => n % 24 ? t("{n} uur", { n }) : n === 24 ? t("24 uur") : t("{n} dagen", { n: n / 24 });

/* ---------- the strip in edit mode ---------- */
/** pointer on a card: a short press opens its settings, a drag (mouse: move; touch: hold 300 ms first) reorders */
function editDown(p, key, ev) {
  if (ev.button) return;
  ev.stopPropagation();                                                  // not the strip's own drag-to-scroll
  // the grip in the badge drags straight away, also on touch; the card itself (the shield) needs a long press there
  const shield = ev.currentTarget, grip = shield.classList.contains("grip"), touch = ev.pointerType !== "mouse" && !grip, x0 = ev.clientX, y0 = ev.clientY;
  const keysNow = () => [...(shield.closest(".strip")?.querySelectorAll(".ecard:not(.etemp)") || [])].map(c => c.dataset.key);
  let dragging = false, moved = false, from = [], timer = null, ghost = null, ox = 0, oy = 0, z = 1;
  // the card itself turns into a dashed slot; a copy of it follows the pointer (slightly lifted and tilted)
  const start = () => {
    dragging = true; from = keysNow(); p.editDrag = key; try { shield.setPointerCapture(ev.pointerId); } catch {}
    const card = shield.closest(".ecard")?.querySelector(":scope > .card");
    if (!card) return;                                                   // a card that renders nothing (its entity is gone): the slot still moves, just without a lifted copy
    const r = card.getBoundingClientRect();
    ox = x0 - r.left; oy = y0 - r.top;
    z = parseFloat(getComputedStyle(card).zoom) || 1;
    ghost = card.cloneNode(true); ghost.classList.add("dragghost"); ghost.style.zoom = z; ghost.style.width = r.width / z + "px"; ghost.style.height = r.height / z + "px";
    ghost.style.transform = `translate(${r.left / z}px,${r.top / z}px)`; shield.getRootNode().appendChild(ghost);
    requestAnimationFrame(() => ghost && ghost.classList.add("up"));
  };
  if (touch) timer = setTimeout(() => { if (!moved) start(); }, 300);
  const move = e => {
    if (!dragging) { if (Math.abs(e.clientX - x0) > (grip ? 2 : 6) || Math.abs(e.clientY - y0) > (grip ? 2 : 6)) { moved = true; clearTimeout(timer); if (!touch) start(); } if (!dragging) return; }
    e.preventDefault();
    if (ghost) ghost.style.transform = `translate(${(e.clientX - ox) / z}px,${(e.clientY - oy) / z}px)`;
    const strip = shield.closest(".strip"); if (!strip) return;
    const cards = [...strip.querySelectorAll(".ecard:not(.etemp)")], keys = cards.map(c => c.dataset.key);
    // drop slot: the card nearest to the pointer (a row on desktop, a grid on phones), after it when the pointer is past its centre
    let near = -1, best = Infinity, rects = cards.map(c => c.getBoundingClientRect());
    rects.forEach((r, i) => { const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)); if (d < best) { best = d; near = i; } });
    if (near < 0) return;
    let idx = near + (e.clientX > rects[near].left + rects[near].width / 2 ? 1 : 0);
    const cur = keys.indexOf(key); if (cur >= 0 && cur < idx) idx -= 1;   // the dragged card itself sits before the slot
    const rest = keys.filter(k => k !== key), next = [...rest.slice(0, idx), key, ...rest.slice(idx)];
    if (next.join("\n") !== keys.join("\n")) p.editOrder = next;
    const sr = strip.getBoundingClientRect();
    if (e.clientX > sr.right - 70) strip.scrollLeft += 14; else if (e.clientX < sr.left + 70) strip.scrollLeft -= 14;
    if (e.clientY > sr.bottom - 70) strip.scrollTop += 14; else if (e.clientY < sr.top + 70) strip.scrollTop -= 14;
  };
  const up = () => { clearTimeout(timer); removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up);
    if (ghost) { ghost.remove(); ghost = null; }
    if (dragging) { p.editDrag = null; if (p.editOrder && p.editOrder.join("\n") !== from.join("\n")) p.saveOrder(key, from); } else if (!moved && !grip) p.openCardForm(key); };
  addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up);
}

/** cards on the page that keep it from being shown (a hidden card stays in the page's "hidden" list) */
const ownCard = (p, key, ck) => [...(p.pageCfg(key).add || []), ...(p.pageCfg(key).keep || [])].includes(ck) || (ck.startsWith("group:") && (p.config.groups || []).some(g => "group:" + g.id === ck && (g.room || "home") === key)) || (ck.startsWith("graph:") && (p.config.graphs || []).some(g => "graph:" + g.id === ck && (g.room || "home") === key));
export const hiddenCards = (p, key) => { const hid = new Set(p.pageCfg(key).hidden || []); return p.orderCards(p.pageCards(key), p.pageCfg(key).order).filter(c => hid.has(c.key)); };

const roomOf = (p, key) => key === "home" ? null : p.rooms?.find(r => r.id === key) || null;
/** the cards that stand further forward right now (Dynamic, the situation) than in your own order: they pass a card that comes first there */
function lifted(now, own) {
  const at = new Map(own.map((k, i) => [k, i])), out = new Set(); let min = Infinity;
  for (let i = now.length - 1; i >= 0; i--) { const n = at.get(now[i]); if (n === undefined) continue; if (n > min) out.add(now[i]); else min = n; }
  return out;
}
/** your own order after card `k` moved in the strip, from the order `from` to what is on screen now (p.editOrder). Only k moves, and
    only past the cards it passed on screen, so cards that are first just for now don't end up first for good.
    first: the labels of the cards that make the page look different from the strip around k right now */
export function movedOrder(p, key, k, from) {
  const pc = p.pageCfg(key), hid = new Set(pc.hidden || []), list = p.pageCards(key), shown = p.editOrder;
  const own = [...new Set([...(pc.order || []), ...p.orderCards(list, pc.order).map(c => c.key)])];   // cards that are away for now (no appointment, say) keep their place
  const i = from.indexOf(k), j = shown.indexOf(k), passed = new Set(j > i ? from.slice(i + 1, j + 1) : from.slice(j, i));
  const rest = own.filter(x => x !== k), was = own.indexOf(k), at = rest.map((x, n) => passed.has(x) ? n : -1).filter(n => n >= 0);
  const to = !at.length ? was : j > i ? Math.max(was, at.at(-1) + 1) : Math.min(was, at[0]);
  const order = [...rest.slice(0, to), k, ...rest.slice(to)];
  const now = p.nowOrder(key, p.orderCards(list, order).filter(c => !hid.has(c.key)), roomOf(p, key), false).map(c => c.key), n = now.indexOf(k);
  const name = x => list.find(c => c.key === x)?.label;
  const ahead = now.slice(0, n).filter(x => shown.indexOf(x) > j), kFirst = now.slice(n + 1).some(x => shown.includes(x) && shown.indexOf(x) < j);
  return { order, first: (kFirst ? [k] : ahead).map(name).filter(Boolean) };
}

export function editStrip(p, key) {
  // the page as it is right now: the same order as outside edit mode, until you move a card yourself (then it stays where you put it)
  const pc = p.pageCfg(key), hid = new Set(pc.hidden || []), room = roomOf(p, key);
  const own = p.orderCards(p.pageCards(key), pc.order).filter(c => !hid.has(c.key)), isOwn = new Set(own.map(c => c.key));
  // cards Dynamic adds while something runs (a playing speaker, a busy washer or plug) are shown too, but marked and not
  // movable: they come and go by themselves (Settings → Dynamic → Temporary cards)
  const now = p.nowOrder(key, key === "home" || room ? p.tempCards(own, room) : own, room), mine = now.filter(c => isOwn.has(c.key));
  const all = p.editOrder ? p.orderCards(mine, p.editOrder) : mine, keys = all.map(c => c.key), up = lifted(mine.map(c => c.key), own.map(c => c.key));
  /** one place earlier (-1) or later (+1): for touch screens, keyboards and anyone who'd rather not drag (#195) */
  const shift = (k, d) => { const i = keys.indexOf(k), j = i + d; if (j < 0 || j >= keys.length) return; const next = [...keys]; [next[i], next[j]] = [next[j], next[i]]; p.editOrder = next; p.saveOrder(k, keys); };
  // while a card is being added in the studio (addpanel.js): the new card, marked, or the place it goes
  const mk = p._mark?.page === key ? p._mark : null, mkKey = !mk ? null : isOwn.has(mk.key) ? mk.key : mk.ghost && mk.have ? keys.find(k => !mk.have.has(k)) : null;
  const slot = mk && !mkKey && (mk.ghost || mk.have) ? html`<div class="ecard etemp eslot"><div class="card"><ha-icon icon="mdi:plus"></ha-icon><span>${t("Je kaart komt hier")}</span></div></div>` : null;
  const tmp = c => html`<div class="ecard etemp" title=${t("Tijdelijke kaart: Dynamisch zet hem hier zolang het apparaat bezig is")}>${c.tpl}<div class="shield"></div>
    <div class="hban"><ha-icon icon="mdi:auto-fix"></ha-icon>${t("Tijdelijk")}</div></div>`;
  const card = (c, i) => { const cond = p.condHiddenCard(c.key), isNew = c.key === mkKey, ghost = isNew && !!mk.ghost;
    return html`<div class=${classMap({ ecard: true, enew: ghost || (isNew && !!mk.sel), hid: cond, lift: p.editDrag === c.key })} data-key=${c.key}>
      ${c.tpl}
      <div class="shield" @pointerdown=${ev => editDown(p, c.key, ev)} @contextmenu=${ev => ev.preventDefault()}></div>${isNew && mk.tag ? html`<span class="etag">${mk.tag}</span>` : nothing}
      ${ghost && mk.peek ? nothing : html`<div class="ebadge">${up.has(c.key) && !cond ? html`<span class="upnow" title=${t("Positie bepaald door een dynamische optie")}><ha-icon icon="mdi:auto-fix"></ha-icon></span>` : nothing}${cond ? nothing : html`<span class="grip" title=${t("Sleep om te verplaatsen")} @pointerdown=${ev => editDown(p, c.key, ev)}><ha-icon icon="mdi:drag"></ha-icon></span>`}${i > 0 ? html`<button class="mv l" title=${t("Naar voren")} @click=${() => shift(c.key, -1)}><ha-icon icon="mdi:chevron-left"></ha-icon></button>` : nothing}
      ${i < keys.length - 1 ? html`<button class="mv r" title=${t("Naar achteren")} @click=${() => shift(c.key, 1)}><ha-icon icon="mdi:chevron-right"></ha-icon></button>` : nothing}
      ${ghost ? nothing : cond ? html`<button class="x" title=${t("Kaart instellen")} @click=${() => p.openCardForm(c.key)}><ha-icon icon="mdi:tune"></ha-icon></button>`
        : ownCard(p, key, c.key) ? html`<button class="x" title=${t("Verwijderen")} @click=${() => p.removeAdded(key, c.key)}><ha-icon icon="mdi:trash-can-outline"></ha-icon></button>`
        : html`<button class="x" title=${t("Verbergen")} @click=${() => p.setHidden(key, c.key, true)}><ha-icon icon="mdi:eye-off-outline"></ha-icon></button>`}</div>`}
      ${cond ? html`<div class="hban"><ha-icon icon="mdi:code-braces"></ha-icon>${t("Verborgen door voorwaarde")}</div>` : nothing}
    </div>`; };
  let n = 0; const out = now.map(c => isOwn.has(c.key) ? card(all[n], n++) : tmp(c)); return slot ? [...out, slot] : out;
}
/** buttons above the strip while editing: the hidden cards of this page and add a card */
export function editTools(p, key) {
  const n = hiddenCards(p, key).length;
  return html`<div class="etools">
    <button class=${n ? "" : "none"} @click=${() => p.openPopup({ type: "hidden", key })}><ha-icon icon="mdi:eye-off-outline"></ha-icon><span>${t("Verborgen kaarten")}</span><i>${n}</i></button>
    <button class="on" @click=${() => p.openPopup({ type: "add", key })}><ha-icon icon="mdi:plus"></ha-icon><span>${t("Kaart toevoegen")}</span></button>
    ${p.preview?._phEdit ? html`<button class="pgset" title=${t("Pagina instellen")} aria-label=${t("Pagina instellen")} @click=${() => p.openPopup({ type: "page", key })}><ha-icon icon="mdi:tune"></ha-icon></button>` : nothing}
  </div>`;
}
/** popup: the cards hidden on this page, each with a small preview and a button to show it again */
export function hiddenPopup(p, pop) {
  const key = pop.key, list = hiddenCards(p, key), where = key === "home" ? t("Startpagina") : (p.rooms.find(r => r.id === key)?.name || key);
  const restore = async ck => { const left = list.length - 1; await p.setHidden(key, ck, false); if (left) p.openPopup({ type: "hidden", key }); };
  return html`<div class="popup wide hidp"><h2>${t("Verborgen kaarten")} <span class="hb"><button data-close title=${t("Sluiten")}><ha-icon icon="mdi:close" data-close></ha-icon></button></span></h2><div class="big">${where}</div>
    <div class="sub">${list.length ? t("Tik op Tonen om een kaart terug op de pagina te zetten.") : t("Er zijn geen verborgen kaarten op deze pagina.")}</div>
    ${list.length ? html`<div class="hgrid">${list.map(c => html`<div class="htile"><div class="hpv"><div class="hsc">${c.tpl}</div></div>
      <div class="hl"><b>${c.label}</b><button @click=${() => restore(c.key)}><ha-icon icon="mdi:eye-outline"></ha-icon>${t("Tonen")}</button></div></div>`)}</div>` : nothing}
    <div class="foot"><div class="modes n2">${list.length > 1 ? html`<button class="on" @click=${async () => { const pc = p.pageCfg(key); await p.savePage(key, { ...pc, hidden: undefined }); }}>${t("Alles tonen")}</button>` : nothing}<button data-close>${t("Sluiten")}</button></div></div>
  </div>`;
}

/** the bar at the bottom while editing (desktop; phones put it in the bottom nav) */
export const editBar = (p, key) => html`<div class="banner ebar show">
  <ha-icon icon="mdi:pencil-outline"></ha-icon><span>${key === "home" ? t("Startpagina bewerken") : t("Kamer bewerken")}</span><small>${t("sleep om te ordenen · oog verbergt · tik opent de kaartinstellingen")}</small>
  <button class="pgs" @click=${() => p.openPopup({ type: "page", key })}>${t("Pagina instellen")}</button><button class="done" @click=${() => p.stopEdit()}>${t("Klaar")}</button>
</div>`;

/* ---------- "Kaart toevoegen" popup ---------- */
/** where an entity lives now: its area (directly or through its device), or null */
const areaOf = (p, id) => { const e = p.hass.entities?.[id]; return e?.area_id || (e?.device_id && p.hass.devices?.[e.device_id]?.area_id) || null; };
const stateText = s => unavailable(s) ? t("Onbereikbaar") : s.state === "on" ? t("Aan") : s.state === "off" ? t("Uit") : num(s.state) != null ? `${s.state}${s.attributes.unit_of_measurement ? " " + s.attributes.unit_of_measurement : ""}` : s.state.length <= 14 ? s.state : "";
/** add `key` to the page, then open its card settings */
export async function addKey(p, pageKey, key, { cardCfg = null, hideIn = null, haArea = false, configure = true } = {}) {
  if (haArea) await p.hass.callWS({ type: "config/entity_registry/update", entity_id: key, area_id: pageKey });
  if (haArea && showsByItself(p, key)) { /* in the area is enough */ }
  else if (cardCfg) {
    // the page entry and the card's settings in one save: a template instance saved without its fields renders `$entity` once and errors (#167)
    const pc = p.pageCfg(pageKey);
    await p.saveUser({ pages: { ...(p.userConfig?.pages || {}), [pageKey]: { ...pc, add: [...new Set([...(pc.add || []), key])] } }, cards: { ...(p.userConfig?.cards || {}), [key]: cardCfg } });
    cardCfg = null;
  } else { const pc = p.pageCfg(pageKey); await p.savePage(pageKey, { ...pc, add: [...new Set([...(pc.add || []), key])] }); }
  if (hideIn) { const pc = p.pageCfg(hideIn); await p.savePage(hideIn, { ...pc, hidden: [...new Set([...(pc.hidden || []), key])] }); }
  if (cardCfg) await p.saveCardSettings(key, cardCfg);
  if (configure) setTimeout(() => p.openCardForm(key), haArea ? 800 : 50);              // a registry change arrives through hass first
}
/** a new group or graph for this page: straight into the config, then its card settings */
async function addMade(p, pageKey, kind, item) {
  const id = (kind === "groups" ? "grp" : "gr") + Date.now().toString(36);
  await p.saveUser({ [kind]: [...(p.userConfig?.[kind] || p.config[kind] || []), { ...item, id, room: pageKey }] });
  p.popup = null; setTimeout(() => p.openCardForm((kind === "groups" ? "group:" : "graph:") + id), 50);
}
/** a new group or graph: straight into the full card editor; nothing is stored until Add, so closing it leaves no half-made card */
const newMade = (p, pageKey, made, gd, label, back) => { const id = (made === "groups" ? "grp" : "gr") + Date.now().toString(36);
  p.openPopup({ type: "cardcfg", key: (made === "groups" ? "group:" : "graph:") + id, form: true, gd: { ...gd, id }, adding: { page: pageKey, made, label, back } }); };
/** an entity: its own full card editor, with where the card goes at the top */
const addEntity = (p, pageKey, x, back) => { p.formFor(x.id); if (p.popup) p.openPopup({ ...p.popup, menu: false, adding: { page: pageKey, label: x.name, place: "hacasa", other: x.other, same: x.same, back } }); };
/* ---------- card types, like Home Assistant's card picker: pick a type, then configure it ---------- */
const DOOR_DC = ["door", "garage_door", "opening", "garage"], MOTION_DC = ["motion", "occupancy", "presence"];
const dcOf = s => s.attributes?.device_class;
/** group "dev": an entity of these domains (and device classes); "panel": one of the panel's own cards (key); "own": group / graph / template */
export const CARD_TYPES = [
  { id: "light", group: "dev", label: "Lamp", sub: "aan/uit, helderheid, kleur", icon: "mdi:lightbulb-outline", match: s => domain(s.entity_id) === "light" },
  { id: "switch", group: "dev", label: "Schakelaar of stekker", sub: "ook met vermogensmeter", icon: "mdi:power-socket-eu", match: s => ["switch", "input_boolean"].includes(domain(s.entity_id)) },
  { id: "door", group: "dev", label: "Deur of raam", sub: "open / dicht, sinds wanneer", icon: "mdi:door", match: s => domain(s.entity_id) === "binary_sensor" && [...DOOR_DC, "window"].includes(dcOf(s)) },
  { id: "motion", group: "dev", label: "Beweging", sub: "laatste beweging", icon: "mdi:motion-sensor", match: s => domain(s.entity_id) === "binary_sensor" && MOTION_DC.includes(dcOf(s)) },
  { id: "binary", group: "dev", label: "Sensor aan/uit", sub: "rook, lek, contact …", icon: "mdi:radiobox-marked", match: s => domain(s.entity_id) === "binary_sensor" && ![...DOOR_DC, "window", ...MOTION_DC].includes(dcOf(s)) },
  { id: "value", group: "dev", label: "Waarde", sub: "temperatuur, vermogen, tekst", icon: "mdi:gauge", match: s => domain(s.entity_id) === "sensor" },
  { id: "media", group: "dev", label: "Media", sub: "speler met hoes en bediening", icon: "mdi:speaker", match: s => domain(s.entity_id) === "media_player" },
  { id: "climate", group: "dev", label: "Thermostaat", sub: "temperatuur en modus", icon: "mdi:thermostat", match: s => domain(s.entity_id) === "climate" },
  { id: "cover", group: "dev", label: "Rolluik of gordijn", sub: "open, dicht, stand", icon: "mdi:window-shutter", match: s => domain(s.entity_id) === "cover" },
  { id: "fan", group: "dev", label: "Ventilator", sub: "aan/uit en snelheid", icon: "mdi:fan", match: s => domain(s.entity_id) === "fan" },
  { id: "lock", group: "dev", label: "Slot", sub: "open / op slot", icon: "mdi:lock-outline", match: s => domain(s.entity_id) === "lock" },
  { id: "camera", group: "dev", label: "Camera", sub: "beeld op de kaart", icon: "mdi:cctv", match: s => domain(s.entity_id) === "camera" },
  { id: "other", group: "dev", label: "Overig", sub: "stofzuiger, luchtbevochtiger", icon: "mdi:robot-vacuum", match: s => ["vacuum", "humidifier"].includes(domain(s.entity_id)) },
  { id: "weather", group: "panel", label: "Weer", sub: "nu en de komende dagen", icon: "mdi:weather-partly-cloudy", key: "weather" },
  { id: "agenda", group: "panel", label: "Agenda", sub: "volgende afspraken", icon: "mdi:calendar-blank-outline", key: "agenda" },
  { id: "waste", group: "panel", label: "Afval", sub: "volgende ophaaldag", icon: "mdi:trash-can-outline", key: "waste" },
  { id: "energy", group: "panel", label: "Energie", sub: "verbruik, zon, accu en het net", icon: "mdi:flash-outline", key: "energy" },
  { id: "attention", group: "panel", label: "Aandacht", sub: "onbereikbaar, batterij, updates", icon: "mdi:alert-circle-outline", key: "attention" },
  { id: "homeclimate", group: "panel", label: "Thermostaat (thuis)", sub: "de hoofdthermostaat", icon: "mdi:home-thermometer-outline", key: "climate" },
  { id: "security", group: "panel", label: "Beveiliging", sub: "alarm, deuren, sloten, camera's", icon: "mdi:shield-home-outline", key: "security" },
  { id: "people", group: "panel", label: "Huishouden", sub: "wie thuis is", icon: "mdi:account-group-outline", key: "people" },
  { id: "todo", group: "panel", label: "Lijst", sub: "boodschappen of to-do", icon: "mdi:checkbox-marked-outline", key: "todo" },
  { id: "timers", group: "panel", label: "Timers", sub: "timer-helpers met aftelling", icon: "mdi:timer-outline", key: "timers" },
  { id: "ev", group: "panel", label: "Auto", sub: "accu, bereik, laden", icon: "mdi:car-electric-outline", key: "ev" },
  { id: "planes", group: "panel", label: "Vliegtuigen", sub: "wat er nu overvliegt, met de route", icon: "mdi:airplane", key: "planes" },
  { id: "coversall", group: "panel", label: "Alle rolluiken", sub: "alle omhoog, stop of omlaag", icon: "mdi:window-shutter", key: "covers" },
  { id: "lightsall", group: "panel", label: "Lampen", sub: "hoeveel aan, alle uit", icon: "mdi:lightbulb-group-outline", key: "lightsall" },
  { id: "leaving", group: "panel", label: "Alles dicht?", sub: "lampen, ramen, media en apparaten die nog aan zijn", icon: "mdi:home-lock", key: "leaving" },
  { id: "medialib", group: "panel", label: "Nieuw in de mediatheek", sub: "recent toegevoegde films en series", icon: "mdi:movie-open-outline", key: "medialib" },
  { id: "musiclib", group: "panel", label: "Nieuw in de muziek", sub: "nieuwste albums uit Music Assistant", icon: "mdi:music-box-multiple-outline", key: "musiclib" },
  { id: "photolib", group: "panel", label: "Foto's", sub: "een foto uit je verzameling, wisselt vanzelf", icon: "mdi:image-multiple-outline", key: "photolib" },
  { id: "garden", group: "panel", label: "Tuin", sub: "sproeizones", icon: "mdi:sprinkler-variant", key: "garden" },
  { id: "plants", group: "panel", label: "Planten", sub: "bodemvocht, de dorstigste bovenaan", icon: "mdi:flower-outline", key: "plants" },
  { id: "air", group: "panel", label: "Luchtkwaliteit", sub: "CO₂, fijnstof, vocht van een ruimte", icon: "mdi:air-filter", roomKey: "air" },
  { id: "scenes", group: "panel", label: "Scènes", sub: "scèneknoppen van een ruimte", icon: "mdi:palette-outline", roomKey: "scenes" },
  { id: "presets", group: "panel", label: "Lichtscènes", sub: "opgeslagen lichtstanden van een ruimte", icon: "mdi:lightbulb-group-outline", roomKey: "presets" },
  { id: "group", group: "panel", label: "Groep", sub: "meerdere lampen of stekkers als één kaart", icon: "mdi:shape-outline" },
  { id: "actions", group: "panel", label: "Actiekaart", sub: "knoppen voor apparaten, scripts en automatiseringen", icon: ACTION_CARD_ICON },
  { id: "graph", group: "panel", label: "Grafiek", sub: "verloop van een sensor", icon: "mdi:chart-line" },
  { id: "tpl", group: "own", label: "Template", sub: "uit je eigen bibliotheek", icon: "mdi:code-braces" },
];
const GROUPS = [["dev", "Apparaten"], ["panel", "Kaarten van HaCasa"], ["own", "Eigen kaarten"]];   // shipped with the panel vs. made by the user

export function addPopup(p, pop) {
  const key = pop.key, isHome = key === "home", room = isHome ? null : p.rooms.find(r => r.id === key), where = isHome ? t("Startpagina") : (room?.name || key);
  const upd = patch => p.openPopup({ ...pop, ...patch });
  const type = CARD_TYPES.find(x => x.id === pop.kind) || null, step = pop.step || 1;
  const stepLabels = [t("Soort"), t("Kiezen"), type?.id === "tpl" || type?.group === "own" ? t("Invullen") : t("Instellen")];
  const steps = html`<div class="steps">${stepLabels.map((l, i) => html`${i ? html`<i class="ln"></i>` : nothing}<span class=${i + 1 === step ? "on" : i + 1 < step ? "done" : ""}><i>${i + 1 < step ? "✓" : i + 1}</i>${l}</span>`)}</div>`;
  const side = inSide(p);   // in the studio the side panel has its own title, steps and buttons around this (addpanel.js)
  const head = (big, sub) => side ? nothing : html`<h2>${where}<span class="hb"><button data-close title=${t("Sluiten")}><ha-icon icon="mdi:close"></ha-icon></button></span></h2><div class="big">${big}</div><div class="sub">${sub}</div>${steps}`;
  /** the row of buttons stays in view (the lists above it can be long) */
  const foot = (...btns) => side ? nothing : html`<div class="foot"><div class=${`modes n${btns.length}`}>${btns}</div></div>`;
  const cls = side ? "popup pinline sadd" : "popup addp";
  const backBtn = to => html`<button @click=${() => upd({ step: to, gd: undefined })}>${t("Terug")}</button>`;
  const f = (lbl, ctrl, sub) => html`<label class="f" @click=${labelClick}><span>${lbl}${sub ? html`<small>${sub}</small>` : nothing}</span>${ctrl}</label>`;
  const have = new Set(p.pageCards(key).map(c => c.key));
  const roomName = a => p.rooms.find(r => r.id === a)?.name || p.hass.areas?.[a]?.name || a;
  // an entity whose device has one card for all of it (a power strip, an appliance with its meter) is on the page with that card
  const devCards = new Set(p.rooms.flatMap(r => [...r.ents.strips.filter(x => have.has(x.id)).flatMap(x => x.switches), ...r.ents.appliances.filter(x => have.has(x.id)).flatMap(x => [x.switch, x.power, x.op])]).map(e => e?.id).filter(Boolean));
  const entInfo = s => { const a = areaOf(p, s.entity_id); return { s, id: s.entity_id, name: s.attributes.friendly_name || s.entity_id, area: a, areaName: a ? roomName(a) : "", here: have.has(s.entity_id) || devCards.has(s.entity_id) || (isHome && a === key), same: a === key, other: a && a !== key && p.rooms.some(r => r.id === a) ? a : null }; };
  const over = (x, on) => ev => { if (side && !x.here && ev.pointerType === "mouse") peek(p, on ? x.id : null); };
  const entRow = (x, ty) => html`<li class=${classMap({ tap: !x.here, dim: x.here })} @pointerenter=${over(x, true)} @pointerleave=${over(x, false)} @click=${() => { if (!x.here) addEntity(p, key, x, { ...pop }); }}>
      <ha-icon icon=${x.s.attributes.icon || ty.icon}></ha-icon><div>${x.name}${x.area && x.area !== key ? html`<span class="tag">${x.areaName}</span>` : nothing}<small>${x.id}${x.here ? " · " + t("staat al op deze pagina") : ""}</small></div><span class="val">${stateText(x.s)}</span></li>`;

  /** a panel card by key: unhide it when it is hidden here, add it when it exists elsewhere, else say what is missing */
  const addPanel = async (k, label) => {
    const pc = p.pageCfg(key), unhide = (pc.hidden || []).includes(k), edit = () => p.openPopup({ type: "cardcfg", key: k, form: true, adding: { page: key, label, unhide, back: { ...pop } } });
    if (unhide) { edit(); return; }   // hidden here: Add shows it again
    // calendar cards each have their own calendars: the home page's first one is "agenda", every other one gets a key of its own
    if (k === "agenda" && !allCalendars(p.hass).length) { p.showToast(t("Geen agenda's gevonden")); return; }
    if (k === "agenda" && (!isHome || have.has(k) || !p.home.calendars.length)) { k = newAgendaKey(); edit(); return; }
    if (have.has(k)) { p.showToast(t("Deze kaart staat al op deze pagina")); return; }
    const exists = isHome ? homeCards(p, p.home, true).some(c => c.key === k) : (p.roomCards(room, true).some(c => c.key === k) || !!findCard(p, k, key));
    if (!exists && ["waste", "energy"].includes(k) && !isAdmin() && profilesOn()) { p.showToast(t("Deze kaart is nog niet ingesteld; dat kan alleen een beheerder")); return; }   // its sensors are the whole home's
    if (!exists && ["ev", "garden", "waste", "planes", "energy"].includes(k)) { edit(); return; }   // set up right here; the card appears once its entities are chosen
    if (!exists && ["medialib", "musiclib", "photolib"].includes(k)) { p.showToast(t("Deze kaart is nog niet ingesteld: zie Instellingen → Verbindingen")); return; }   // no media source found yet
    if (!exists) { p.showToast(t("Home Assistant heeft nog geen entiteiten voor deze kaart")); return; }
    edit();
  };

  if (step === 1) {
    const q = (pop.q || "").toLowerCase().trim(), hit = x => !q || t(x.label).toLowerCase().includes(q) || t(x.sub).toLowerCase().includes(q);
    const pick = x => x.key ? addPanel(x.key === "plants" ? plantsKey(room?.id) : x.key, t(x.label)) : x.id === "actions" ? p.openPopup({ type: "actionCard", pageKey: key, back: { ...pop } }) : x.id === "group" ? newMade(p, key, "groups", { kind: "light", style: "tiles", members: [] }, t("Nieuwe groep"), { ...pop }) : x.id === "graph" ? newMade(p, key, "graphs", { hours: 24 }, t("Nieuwe grafiek"), { ...pop }) : upd({ step: 2, kind: x.id, q: "" });
    const ents = q.length < 2 ? [] : Object.values(p.hass.states).map(s => ({ s, ty: CARD_TYPES.find(x => x.match?.(s)) }))
      .filter(x => x.ty && !p.hass.entities?.[x.s.entity_id]?.hidden && ((x.s.attributes.friendly_name || "").toLowerCase().includes(q) || x.s.entity_id.includes(q)))
      .sort((a, b) => (a.s.attributes.friendly_name || "").localeCompare(b.s.attributes.friendly_name || "", locale())).slice(0, 8);
    // the studio, in a room: what belongs to it but has no card yet, first
    const devOf = id => p.hass.entities?.[id]?.device_id, devs = new Set([...have].map(k => k.startsWith("device:") ? k.slice(7) : devOf(k)).filter(Boolean)), rank = ty => CARD_TYPES.indexOf(ty);
    const left = !side || isHome || q ? [] : Object.values(p.hass.states).filter(s => areaOf(p, s.entity_id) === key && !have.has(s.entity_id) && !devCards.has(s.entity_id) && !p.hass.entities?.[s.entity_id]?.hidden && !p.hass.entities?.[s.entity_id]?.entity_category && !unavailable(s) && dcOf(s) !== "battery")
      .map(s => ({ s, ty: CARD_TYPES.find(x => x.match?.(s)) })).filter(x => x.ty && !(["value", "binary"].includes(x.ty.id) && devs.has(devOf(x.s.entity_id)))).sort((a, b) => rank(a.ty) - rank(b.ty)).slice(0, 4);
    const types = GROUPS.map(([g, lbl]) => [lbl, CARD_TYPES.filter(x => x.group === g && hit(x))]).filter(([, l]) => l.length);
    const entList = () => html`<div class="glbl">${t("Apparaten en entiteiten")}<b>${ents.length}</b></div><ul class="ents">${ents.map(x => entRow(entInfo(x.s), x.ty))}</ul>`;
    return html`<div class=${side ? cls : "popup addp nofoot"}>${head(t("Kaart toevoegen"), t("Welk soort kaart?"))}
      <div class="sinput"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" .value=${pop.q || ""} placeholder=${t("Zoek een kaart of apparaat")} aria-label=${t("Zoek een kaart of apparaat")} autofocus @input=${ev => upd({ q: ev.target.value })}></div>
      ${left.length ? html`<div class="glbl">${t("In deze ruimte, nog zonder kaart")}</div><ul class="ents">${left.map(x => entRow(entInfo(x.s), x.ty))}</ul>` : nothing}
      ${side && ents.length ? entList() : nothing}
      ${types.map(([lbl, list]) => html`<div class="glbl">${t(lbl)}</div><div class="pages types">${list.map(x => side ? html`<button title=${t(x.sub)} @click=${() => pick(x)}><ha-icon icon=${x.icon}></ha-icon>${t(x.label)}</button>` : html`
        <a @click=${() => pick(x)}><ha-icon icon=${x.icon}></ha-icon><div>${t(x.label)}<small>${t(x.sub)}</small></div></a>`)}</div>`)}
      ${!side && ents.length ? entList() : nothing}
      ${q && !types.length && !ents.length ? html`<div class="sub" style="margin-top:16px">${t("Niets gevonden")}</div>` : nothing}
    </div>`;
  }
  if (type?.roomKey && step === 2) {
    // scenes / light scenes belong to a room: pick whose
    const opts = [...(type.roomKey === "scenes" ? [{ k: "scenes", label: t("Startpagina"), ok: homeCards(p, p.home, true).some(c => c.key === "scenes") }] : []), ...p.rooms.map(r => ({ k: r.id === key ? type.roomKey : `room:${r.id}:${type.roomKey}`, label: r.name, ok: p.roomCards(r, true).some(c => c.key === type.roomKey) }))]
      .map(o => ({ ...o, here: have.has(o.k) }));
    return html`<div class=${cls}>${head(t(type.label), t("Van welke ruimte?"))}
      <ul class="ents">${opts.map(o => html`<li class=${classMap({ tap: o.ok && !o.here, dim: !o.ok || o.here })} @click=${() => { if (o.ok && !o.here) addPanel(o.k, t(type.label) + " · " + o.label); }}><ha-icon icon=${type.icon}></ha-icon><div>${o.label}<small>${o.here ? t("staat al op deze pagina") : o.ok ? "" : t("niets beschikbaar")}</small></div><ha-icon icon="mdi:plus"></ha-icon></li>`)}</ul>
      ${foot(backBtn(1))}</div>`;
  }
  if (type?.id === "tpl" && step === 2) {
    const list = p.config.templates || [];
    return html`<div class=${cls}>${head(t("Kaart toevoegen"), t("Een nieuwe templatekaart, of een uit je bibliotheek"))}
      <ul class="ents"><li class="tap" @click=${() => upd({ step: 3, pick: "new", nt: { icon: "mdi:code-braces", keep: false } })}><ha-icon icon="mdi:plus-box-outline"></ha-icon><div>${t("Nieuwe templatekaart")}<small>${t("eenmalig voor deze pagina, of bewaren in je bibliotheek")}</small></div><ha-icon icon="mdi:chevron-right"></ha-icon></li></ul>
      ${list.length ? html`<div class="glbl">${t("Bibliotheek")}<b>${list.length}</b></div><ul class="ents">${list.map(tc => html`<li class="tap" @click=${() => p.openPopup({ type: "cardcfg", key: `tpl:${tc.id}:${Date.now().toString(36)}`, form: true, draft: { fields: {} }, adding: { page: key, label: tc.name || t("Template"), back: { ...pop } } })}>${anyIco(tc.icon || "mdi:code-braces")}<div>${tc.name || t("Naamloos")}<small>${tc.state || ""}</small></div><ha-icon icon="mdi:chevron-right"></ha-icon></li>`)}</ul>` : nothing}
      ${foot(backBtn(1))}</div>`;
  }
  if (type?.id === "tpl" && step === 3 && pop.pick === "new") {
    // a template written right here: placed once (its definition travels with the card) or kept in the library as well
    const nt = pop.nt || {}, n = patch => upd({ nt: { ...nt, ...patch } }), ok = !!(nt.name && nt.state);
    const txt = (k, ph, sub) => f(t(k === "state" ? "Tekst" : k === "label" ? "Label" : k === "visible" ? "Zichtbaar (voorwaarde)" : k === "name" ? "Naam" : k === "icon" ? "Icoon" : k), html`<input type="text" .value=${nt[k] || ""} placeholder=${ph} @change=${e => n({ [k]: e.target.value || undefined })}>`, sub);
    const place = async () => {
      if (side) {   // one save: the library entry, the card and its place
        const id = "tpl" + Date.now().toString(36), { keep, entity, ...def } = nt, own = `tpl:${keep ? id : "once"}:${Date.now().toString(36)}`;
        return commitAdd(p, { id: own, draft: { once: keep ? undefined : def, fields: { entity } }, adding: { page: key, at: pop.at }, more: keep ? { templates: [...(p.userConfig?.templates || p.config.templates || []), { ...def, id, room: "none" }] } : null });
      }
      const def = { name: nt.name, icon: nt.icon, state: nt.state, label: nt.label, visible: nt.visible, visibleInvert: nt.visibleInvert, tap: nt.tap, service: nt.service, data: nt.data, path: nt.path };
      if (nt.keep) { const id = "tpl" + Date.now().toString(36); await p.saveUser({ templates: [...(p.userConfig?.templates || p.config.templates || []), { ...def, id, room: "none" }] }); await addKey(p, key, `tpl:${id}:${Date.now().toString(36)}`, { cardCfg: { fields: { entity: nt.entity } }, configure: false }); }
      else await addKey(p, key, `tpl:once:${Date.now().toString(36)}`, { cardCfg: { once: def, fields: { entity: nt.entity } }, configure: false });
      p.popup = null; p.showToast(t("Kaart toegevoegd"), 2500, "ok");
    };
    if (side) p._addBtn = { ok, go: () => ok && place(), why: ok ? "" : t("Geef de kaart een naam en een tekst") };
    return html`<div class=${cls}>${head(t("Nieuwe templatekaart"), t("Tekst en label zijn Jinja-templates; Home Assistant rendert ze live"))}
      <div class="form">
        ${txt("name", t("bv. Filter vervangen"))}${f(t("Icoon"), iconInput(p, nt.icon, v => n({ icon: v }), "mdi:wrench"))}
        ${f(t("Entiteit"), html`<input type="text" list="hcn-entities" .value=${nt.entity || ""} placeholder="sensor.x" @change=${e => n({ entity: e.target.value || undefined })}><datalist id="hcn-entities">${options(entityIds(p.hass))}</datalist>`, t("voor $entity in de templates, details (vasthouden) en schakelen"))}
        ${txt("state", "{{ states('$entity') }} dagen", t("template voor de staat"))}${txt("label", "{{ relative_time(states['$entity'].last_changed) }}", t("optioneel, kleine regel onderin"))}
        ${f(t("Zichtbaar (voorwaarde)"), html`<input type="text" .value=${nt.visible || ""} placeholder="{{ states('$entity') | int < 10 }}" @change=${e => n({ visible: e.target.value || undefined })}>`, t("Jinja; onwaar is false, 0, no, off, none of leeg, alles anders is waar"))}
        ${f(t("Tonen als"), html`<div class="seg two">${[[false, t("waar")], [true, t("onwaar")]].map(([v, l]) => html`<button class=${!!nt.visibleInvert === v ? "on" : ""} @click=${() => n({ visibleInvert: v || undefined })}>${l}</button>`)}</div>`, t("de kaart staat er als de voorwaarde dit oplevert"))}
        ${f(t("Tikken"), html`<div class="seg">${[["", t("details van de entiteit")], ["toggle", t("entiteit schakelen")], ["service", t("actie uitvoeren")], ["navigate", t("naar pad gaan")]].map(([v, l]) => html`<button class=${(nt.tap || "") === v ? "on" : ""} @click=${() => n({ tap: v || undefined })}>${l}</button>`)}</div>`)}
        ${nt.tap === "service" ? html`${f(t("Actie"), html`<input type="text" list="hcn-services" .value=${nt.service || ""} placeholder="light.turn_on" @change=${e => n({ service: e.target.value || undefined })}><datalist id="hcn-services">${options(serviceNames(p.hass))}</datalist>`)}${f(t("Data"), html`<input type="text" .value=${nt.data || ""} placeholder='{"entity_id": "$entity"}' @change=${e => n({ data: e.target.value || undefined })}>`, "JSON")}` : nothing}
        ${nt.tap === "navigate" ? f(t("Pad"), html`<input type="text" .value=${nt.path || ""} placeholder="/energy" @change=${e => n({ path: e.target.value || undefined })}>`) : nothing}
        ${f(t("Bewaren"), html`<div class="seg">${[[false, t("eenmalig, alleen hier")], [true, t("ook in mijn bibliotheek")]].map(([v, l]) => html`<button class=${!!nt.keep === v ? "on" : ""} @click=${() => n({ keep: v })}>${l}</button>`)}</div>`, t("een bewaarde template plaats je later opnieuw via Eigen kaarten"))}
      </div>
      ${foot(html`<button class="on" ?disabled=${!ok} @click=${() => ok && place()}>${t("Toevoegen")}</button>`, backBtn(2))}</div>`;
  }
  if (type?.match && step === 2) {
    const q = (pop.q || "").toLowerCase().trim();
    const all = Object.values(p.hass.states).filter(s => type.match(s) && !p.hass.entities?.[s.entity_id]?.hidden).map(entInfo)
      .filter(x => !q || x.name.toLowerCase().includes(q) || x.id.includes(q) || x.areaName.toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, locale()));
    const here = [isHome ? t("Al op de startpagina") : t("In deze ruimte"), all.filter(x => x.area === key || (x.here && !x.area))], rest = [[t("Zonder ruimte"), all.filter(x => !x.area && !x.here)], [t("In een andere ruimte"), all.filter(x => x.area && x.area !== key)]];
    const groups = (isHome ? [...rest, here] : [here, ...rest]).filter(g => g[1].length);   // a room lists its own entities first
    return html`<div class=${cls}>${head(t(type.label), t("Kies een apparaat of entiteit"))}
      <div class="sinput"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" .value=${pop.q || ""} placeholder=${t("Zoek op naam, id of ruimte")} autofocus @input=${ev => upd({ q: ev.target.value })}></div>
      ${groups.map(([lbl, list]) => html`<div class="glbl">${lbl}<b>${list.length}</b></div><ul class="ents">${list.slice(0, 40).map(x => entRow(x, type))}</ul>`)}
      ${!all.length ? html`<div class="sub" style="margin-top:16px">${t("Niets gevonden")}</div>` : nothing}
      ${foot(backBtn(1))}</div>`;
  }
  return nothing;
}

export function actionCardEditor(p, pop) {
  const existing = pop.key ? cardCfg(p, pop.key) : null;
  const buttons = pop.buttons || existing?.buttons || [{}];
  const set = next => p.openPopup({ ...pop, buttons: next });
  const update = (index, patch) => set(buttons.map((button, i) => i === index ? { ...button, ...patch } : button));
  const valid = buttons.length > 0 && buttons.every(actionCall);
  const save = async () => {
    if (!valid || pop.saving || p.notLoaded()) return;
    const newKey = pop.newKey || ACTION_CARD_PREFIX + Date.now().toString(36);
    p.openPopup({ ...pop, buttons, newKey, saving: true });
    try {
      if (pop.key) await p.saveCardSettings(pop.key, { ...existing, buttons });
      else await addKey(p, pop.pageKey, newKey, { cardCfg: { buttons }, configure: false });
      if (p.popup?.type === "actionCard" && p.popup.saving) { p.popup = null; if (!pop.key) p.sadd = null; if (!pop.key) p.showToast(t("Kaart toegevoegd"), 2500, "ok"); }
    } catch {
      if (p.popup?.type === "actionCard" && p.popup.saving) p.openPopup({ ...pop, buttons, newKey });
      p.showToast(t("Opslaan mislukt"));
    }
  };
  return html`<div class="popup addp wide action-card-editor">
    <h2>${t("Actiekaart")}<span class="hb"><button data-close title=${t("Sluiten")}><ha-icon icon="mdi:close"></ha-icon></button></span></h2>
    <datalist id="action-card-entities">${options(entityIds(p.hass))}</datalist>
    <datalist id="action-card-services">${options(serviceNames(p.hass))}</datalist>
    <p class="sub">${t("Geef elke knop een naam en kies een icoon en entiteit. Tik na het opslaan op de knop om de actie uit te voeren.")}</p>
    <div class="fwrap">
    <div class="pv">
      <div class="ey">${t("Voorbeeld")}</div>
      <div class="pvc">${actionCard(p, buttons, true)}</div>
      <p class="action-preview-note">${t("Knoppen in het voorbeeld voeren geen acties uit.")}</p>
    </div>
    <fieldset class="form action-card-fields" ?disabled=${!!pop.saving}>
      <p class="note">${t("Laat Actie leeg voor de standaardactie: een lamp of schakelaar schakelen, een script starten of een automatisering uitvoeren.")}</p>
      ${buttons.map((button, i) => html`<div class="action-card-fields-row">
        <label class="f" @click=${labelClick}><span>${t("Naam")}</span><input .value=${button.label || ""} @input=${ev => update(i, { label: ev.target.value })}></label>
        <div class="f"><span>${t("Icoon")}</span>${iconInput(p, button.icon, icon => update(i, { icon }), ACTION_CARD_ICON)}</div>
        <label class="f" @click=${labelClick}><span>${t("Entiteit")}</span><input list="action-card-entities" .value=${button.entity || ""} @input=${ev => update(i, { entity: ev.target.value })}></label>
        <label class="f" @click=${labelClick}><span>${t("Actie")}</span><input list="action-card-services" .value=${button.service || ""} placeholder=${defaultActionService(button.entity) || "domain.service"} @input=${ev => update(i, { service: ev.target.value })}></label>
        ${button.service?.trim() === "media_player.select_source" ? html`
          <label class="f" @click=${labelClick}><span>${t("Bron")}</span><input list=${"action-source-" + i} .value=${button.source || ""} @input=${ev => update(i, { source: ev.target.value })}></label>
          <datalist id=${"action-source-" + i}>${options(p.hass.states[button.entity]?.attributes.source_list || [])}</datalist>` : nothing}
        <label class="f" @click=${labelClick}><span>${t("Data")} (JSON)</span><input .value=${button.data || ""} placeholder="{}" @input=${ev => update(i, { data: ev.target.value })}></label>
        <button type="button" class="addbtn" @click=${() => set(buttons.filter((_, n) => n !== i))}>${t("Verwijderen")}</button>
      </div>`)}
      <button type="button" class="addbtn" @click=${() => set([...buttons, {}])}>+ ${t("Actie toevoegen")}</button>
    </fieldset>
    </div>
    <div class="foot">${pop.key ? html`<div class="modes n1"><button class="on" ?disabled=${!valid || !!pop.saving} @click=${save}>${t("Opslaan")}</button></div>`
      : html`<div class="modes n2"><button class="on" ?disabled=${!valid || !!pop.saving} @click=${save}>${t("Toevoegen")}</button><button @click=${() => p.openPopup(pop.back || { type: "add", key: pop.pageKey })}>${t("Terug")}</button></div>`}</div>
  </div>`;
}
