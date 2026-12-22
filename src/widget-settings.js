// Page settings → Widget: which widgets a page has and in what order, whether the right one comes forward by itself (and on
// which devices), and the options of each. In the studio the page next to it shows the widget you tapped, and the slider
// shows what would be in front at another time of the day (widgets.js: p._wd, p._wdTry).
import { html, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { num } from "./util.js";
import { field, check, pills, select, ofDomains } from "./settings.js";
import { iconInput } from "./iconpicker.js";
import { dragRows } from "./drag.js";
import { KINDS, thisDevice } from "./dynamic.js";
import { triggerCandidates } from "./features.js";
import { numericIds, options } from "./lists.js";
import { cardCfg } from "./cards.js";
import { iconStyle } from "./sky.js";
import { WIDGETS, listOf, idOf, inFront, widgetReady, widgetTime, showWidget, leaveWays } from "./widgets.js";

const MAX = 6;
const row = (label, control, sub) => html`<div class="f"><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</div>`;
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
const toggleIn = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];
const chips = (items, on, tap) => html`<div class="chips">${items.map(([v, l]) => html`<button class=${on(v) ? "on" : ""} aria-pressed=${on(v) ? "true" : "false"} @click=${() => tap(v)}>${l}</button>`)}</div>`;
const number = (v, on, ph = "") => html`<input type="number" inputmode="decimal" .value=${v ?? ""} placeholder=${ph} @change=${e => on(num(e.target.value) ?? undefined)}>`;
const time = (v, on) => html`<input type="time" .value=${v || ""} @change=${e => on(e.target.value || undefined)}>`;
const words = (v, on, ph = "") => html`<input type="text" .value=${v || ""} placeholder=${ph} @change=${e => on(e.target.value.trim() || undefined)}>`;
const entity = (list, v, on, ph) => html`<input type="text" list=${list} .value=${v || ""} placeholder=${ph} @change=${e => on(e.target.value.trim() || undefined)}>`;

/** the options of one widget: w is what is stored, put(patch) changes it */
const OPTS = {
  weather: (p, w, put) => html`
    ${field(t("Weericonen"), pills([["real", t("realistisch")], ["simple", t("eenvoudig")], ["drawn", t("getekend")]].map(([v, l]) => ({ v, l })), w.icons, iconStyle(), v => put({ icons: v })), t("zonder eigen keuze dezelfde als op de weerkaart"))}
  ${field(t("Verwachting"), check(w.hours !== false, v => put({ hours: v ? undefined : false })), t("de balk met de komende uren en morgen onder het weer"))}
    ${row(t("Weerbron"), html`<button @click=${() => p.openCardForm("weather")}>${t("Weerkaart instellen")}</button>`, t("dezelfde bron als de weerkaart"))}`,
  today: (p, w, put) => calendars(p, w, put),
  countdown: (p, w, put) => html`
    ${(w.dates || []).map((x, i) => { const set = patch => put({ dates: w.dates.map((y, j) => j === i ? clean({ ...y, ...patch }) : y) });
      return html`<div class="wstdate">${words(x.n, v => set({ n: v }), t("Wat is er dan?"))}<div><input type="date" aria-label=${t("Datum")} .value=${x.d || ""} @change=${e => set({ d: e.target.value || undefined })}>
        <label><input type="checkbox" .checked=${!!x.y} @change=${e => set({ y: e.target.checked || undefined })}>${t("elk jaar")}</label></div>${iconInput(p, x.icon, v => set({ icon: v || undefined }), "mdi:star-outline")}<button title=${t("Verwijderen")} aria-label=${t("Verwijderen")} @click=${() => put({ dates: w.dates.length > 1 ? w.dates.filter((_, j) => j !== i) : undefined })}><ha-icon icon="mdi:close"></ha-icon></button></div>`; })}
    <button class="addline" @click=${() => put({ dates: [...(w.dates || []), {}] })}>${t("+ datum")}</button>
    ${field(t("Feestdagen"), check(w.holidays !== false, v => put({ holidays: v ? undefined : false })), t("de dagen die aanstaan bij Feestdagen en seizoenen"))}
    ${field(t("Verjaardagen"), check(w.birthdays !== false, v => put({ birthdays: v ? undefined : false })), t("uit je verjaardagskalender"))}`,
  leave: (p, w, put) => html`
    ${row(t("Waarheen"), pills([{ v: "time", l: t("vaste tijd") }, { v: "agenda", l: t("volgende afspraak") }], w.from, "time", v => put({ from: v })), w.from === "agenda" ? t("de volgende afspraak in je agenda waar een plaats bij staat") : null)}
    ${w.from === "agenda" ? calendars(p, w, put) : html`
      ${field(t("Naam"), words(w.to, v => put({ to: v }), t("school, werk, sport")))}
      ${field(t("Daar zijn om"), time(w.at, v => put({ at: v })))}
      ${row(t("Dagen"), chips([1, 2, 3, 4, 5, 6, 0].map(n => [n, new Date(2026, 2, 1 + n).toLocaleDateString(locale(), { weekday: "short" }).replace(".", "")]), v => (w.days || []).includes(v), v => { const l = toggleIn(w.days || [], v); put({ days: l.length && l.length < 7 ? l.sort() : undefined }); }), t("niets gekozen = elke dag"))}`}
    ${leaveWays().map(([k, l]) => { const v = w.ways?.[k], set = x => { const n = clean({ ...(w.ways || {}), [k]: x }); put({ ways: Object.keys(n).length ? n : undefined }); };
      return row(l, html`<div class="wsttwo"><input type="number" min="1" inputmode="numeric" aria-label=${t("{n}: minuten", { n: l })} placeholder=${t("minuten")} .value=${typeof v === "number" ? v : ""} @change=${e => set(num(e.target.value) || undefined)}>
        <input type="text" list="wst-num" aria-label=${t("{n}: reistijdsensor", { n: l })} placeholder=${t("of een sensor")} .value=${typeof v === "string" ? v : ""} @change=${e => set(e.target.value.trim() || undefined)}></div>`); })}
    ${Object.keys(w.ways || {}).length > 1 ? row(t("Meestal met"), chips(leaveWays().filter(([k]) => w.ways[k] != null).map(([k, l]) => [k, l]), v => v === (w.ways[w.by] != null ? w.by : leaveWays().find(([k]) => w.ways[k] != null)?.[0]), v => put({ by: v }))) : nothing}
    ${field(t("Extra tijd"), number(w.extra, v => put({ extra: v || undefined }), "0"), t("minuten om jassen en schoenen aan te doen"))}`,
  climate: (p, w, put) => { const all = p.rooms.filter(r => r.temp != null), cur = w.rooms || [];
    return row(t("Kamers"), chips(all.map(r => [r.id, r.name]), v => cur.includes(v), v => { const l = toggleIn(cur, v).slice(-4); put({ rooms: l.length ? l : undefined }); }), t("hoogstens vier; niets gekozen = de eerste vier")); },
  air: (p, w, put) => field(t("Kamer"), html`<select @change=${e => put({ room: e.target.value || undefined })}><option value="" ?selected=${!w.room}>${t("automatisch (deze kamer, anders waar het benauwd is)")}</option>${p.rooms.filter(r => r.ents.air.length).map(r => html`<option value=${r.id} ?selected=${r.id === w.room}>${r.name}</option>`)}</select>`),
  shut: (p, w, put) => field(t("Vanaf"), time(w.at || "22:00", v => put({ at: v && v !== "22:00" ? v : undefined })), t("vanaf dan komt hij naar voren als er nog iets aan of open staat")),
  list: (p, w, put) => field(t("Lijst"), select(p.hass, "todo", w.entity, v => put({ entity: v || undefined }))),
  media: (p, w, put) => field(t("Speler"), select(p.hass, "media_player", w.entity, v => put({ entity: v || undefined }), { empty: t("wat er speelt") })),
  camera: (p, w, put) => html`
    ${field(t("Camera"), select(p.hass, "camera", w.entity, v => put({ entity: v || undefined })))}
    ${field(t("Deurbel"), html`<select @change=${e => put({ bell: e.target.value || undefined })}><option value="" ?selected=${!w.bell}>${t("de deurbel uit Verbindingen")}</option>${triggerCandidates(p.hass).map(s => html`<option value=${s.entity_id} ?selected=${s.entity_id === w.bell}>${s.attributes.friendly_name || s.entity_id}</option>`)}</select>`, t("gaat die, dan komt de camera twee minuten naar voren"))}
    ${field(t("Live beeld"), check(!!w.live, v => put({ live: v || undefined })), t("uit = elke paar seconden een nieuwe foto, dat is lichter"))}`,
  sensor: (p, w, put) => html`
    ${field(t("Sensor"), entity("wst-num", w.entity, v => put({ entity: v }), "sensor.…"))}
    ${field(t("Naam"), words(w.name, v => put({ name: v }), p.hass.states[w.entity]?.attributes.friendly_name || ""))}
    ${row(t("Icoon"), iconInput(p, w.icon, v => put({ icon: v || undefined }), t("automatisch")))}
    ${row(t("Verloop"), pills([{ v: 12, l: t("12 uur") }, { v: 24, l: t("24 uur") }, { v: 168, l: t("een week") }], w.hours, 24, v => put({ hours: v })))}
    ${row(t("Grens"), html`<div class="wsttwo"><input type="number" step="any" aria-label=${t("Boven")} placeholder=${t("Boven")} .value=${w.above ?? ""} @change=${e => put({ above: num(e.target.value) ?? undefined })}><input type="number" step="any" aria-label=${t("Onder")} placeholder=${t("Onder")} .value=${w.below ?? ""} @change=${e => put({ below: num(e.target.value) ?? undefined })}></div>`, t("voorbij die grens komt hij naar voren en kleurt het getal"))}`,
};
function calendars(p, w, put) {
  const all = ofDomains(p.hass, "calendar");
  return all.length ? row(t("Agenda's"), chips(all.map(s => [s.entity_id, cardCfg(p, s.entity_id).name || s.attributes.friendly_name || s.entity_id]), v => (w.cals || []).includes(v), v => { const l = toggleIn(w.cals || [], v); put({ cals: l.length ? l : undefined }); }), t("niets gekozen = de agenda's uit Verbindingen")) : nothing;
}

/** the Widget tab of the page settings (popups.js): d is the page's draft, upd(patch) changes it */
export function widgetTab(p, key, d, upd, side) {
  const cfg = d.widgets || {}, isHome = key === "home", r = isHome ? null : p.rooms.find(x => x.id === key), stored = listOf(cfg, key), ui = p._wdUi?.key === key ? p._wdUi : {};
  const list = ui.order ? ui.order.map(id => stored.find(w => idOf(w) === id)).filter(Boolean) : stored;   // while dragging: the order so far, saved once at the end
  const set = patch => { const n = clean({ ...cfg, ...patch }); upd({ widgets: Object.keys(n).length ? n : undefined }); };
  // after adding one, or when the grid to choose from opens or closes: bring that part of the panel into view
  const reveal = sel => p.updateComplete.then(() => requestAnimationFrame(() => p.shadowRoot?.querySelector(sel)?.scrollIntoView({ block: "start", behavior: "auto" })));
  const look = patch => { p._wdUi = { ...ui, ...patch, key }; p.requestUpdate(); if ("add" in patch) reveal(".wst"); };
  const put = l => set({ list: l }), see = id => { if (side) showWidget(p, key, id, "set"); };
  const change = (w, patch) => put(list.map(x => x === w ? clean({ ...x, ...patch }) : x));
  const move = (i, n) => { const l = [...list]; [l[i], l[i + n]] = [l[i + n], l[i]]; put(l); };
  const add = k => { const w = list.some(x => idOf(x) === k) ? { k, id: `${k}-${Math.random().toString(36).slice(2, 7)}` } : { k }; put([...list, w]); p._wdUi = { key, open: WIDGETS[k].need && !widgetReady(p, w, r) || k === "countdown" ? idOf(w) : null }; see(idOf(w)); reveal(".wst .plist li:last-of-type"); };
  const sort = order => order.map(id => list.find(w => idOf(w) === id)).filter(Boolean);
  const where = cfg.where || [], me = thisDevice(), named = Object.entries(p.config.devices || {}).filter(([, n]) => n);
  if (ui.add) return html`<div class="ptab wst"><button class="wstback" @click=${() => look({ add: false })}><ha-icon icon="mdi:arrow-left"></ha-icon>${t("Terug")}</button>
    <div class="wstgrid">${Object.entries(WIDGETS).filter(([k, x]) => x.many || !list.some(w => w.k === k)).map(([k, x]) => html`<button @click=${() => add(k)}><ha-icon icon=${x.icon}></ha-icon><span><b>${x.name()}</b><small>${x.sub()}</small></span></button>`)}</div></div>`;
  const able = list.filter(w => widgetReady(p, w, r)), now = widgetTime(p, key), front = able.length ? inFront(p, key, able, r, now) : null, nm = w => w.k === "sensor" && (w.name || p.hass.states[w.entity]?.attributes.friendly_name) || WIDGETS[w.k].name();
  const says = (w, i) => !widgetReady(p, w, r) ? WIDGETS[w.k].need?.() || t("nog niets te tonen") : i === 0 ? t("als er niets bijzonders is") : cfg.auto && w.auto !== false && WIDGETS[w.k].when ? WIDGETS[w.k].when(p, w) : t("alleen door te vegen");
  const tr = p._wdTry?.page === key ? p._wdTry.time : null, tm = tr ?? new Date().getHours() * 60 + new Date().getMinutes(), tryAt = v => { p._wdTry = v == null ? null : { page: key, time: v }; showWidget(p, key, null); };
  return html`<div class="ptab wst">
    <datalist id="wst-num">${options(numericIds(p.hass))}</datalist>
    <div class="prow"><span>${t("Op deze pagina")}</span><b>${t("de eerste staat er normaal")}</b></div>
    <ul class="plist" data-drag>${list.map((w, i) => { const id = idOf(w), open = ui.open === id, opt = OPTS[w.k], moment = cfg.auto && WIDGETS[w.k].moment, can = opt || moment, ok = widgetReady(p, w, r);
      return html`<li data-k=${id} class=${[side && front?.w === w ? "now" : "", ui.drag === id ? "drag" : "", open ? "open" : ""].join(" ")}><span class="grip" title=${t("Sleep om te verplaatsen")} @pointerdown=${ev => dragRows(ev, id, o => { p._wdUi = { ...ui, key, drag: id, order: o }; p.requestUpdate(); }, o => { p._wdUi = { ...ui, key, drag: undefined, order: undefined }; if (o.join() !== stored.map(idOf).join()) put(sort(o)); else p.requestUpdate(); })}><ha-icon icon="mdi:drag"></ha-icon></span>
        <button class="wstnm" @click=${() => { see(id); if (can) look({ open: open ? null : id }); }} aria-expanded=${can ? open ? "true" : "false" : nothing}><ha-icon icon=${w.icon || WIDGETS[w.k].icon}></ha-icon><span>${nm(w)}<small class=${ok ? "" : "warn"}>${says(w, i)}</small></span></button>
        <span class="btns"><button title=${t("Omhoog")} aria-label=${t("{n} omhoog", { n: nm(w) })} ?disabled=${i === 0} @click=${() => move(i, -1)}>↑</button><button title=${t("Omlaag")} aria-label=${t("{n} omlaag", { n: nm(w) })} ?disabled=${i === list.length - 1} @click=${() => move(i, 1)}>↓</button><button title=${t("Verwijderen")} aria-label=${t("{n} verwijderen", { n: nm(w) })} @click=${() => put(list.filter(x => x !== w))}><ha-icon icon="mdi:close"></ha-icon></button></span>
        ${open && can ? html`<div class="form wstopt">${opt ? opt(p, w, patch => { change(w, patch); see(id); }) : nothing}${moment ? field(t("Vanzelf naar voren"), check(w.auto !== false, v => change(w, { auto: v ? undefined : false })), WIDGETS[w.k].when(p, w)) : nothing}</div>` : nothing}</li>`; })}
      ${!list.length ? html`<li class="pempty"><div>${t("Nog geen widget op deze pagina")}</div></li>` : nothing}</ul>
    ${list.length < MAX ? html`<button class="addbtn" @click=${() => look({ add: true })}>${t("Widget toevoegen")}</button>` : html`<p class="wstwhy">${t("Zes is het maximum: haal er een weg om een andere toe te voegen.")}</p>`}
    <div class="form" style="margin-top:14px">
      ${list.length > 1 ? html`${field(t("Vanzelf de juiste"), check(!!cfg.auto, v => { showWidget(p, key, null); set({ auto: v || undefined }); }), t("op een logisch moment komt een widget naar voren; vegen kan altijd en wint tien minuten"))}
        ${cfg.auto ? html`${side ? row(t("Probeer een tijd"), html`<div class="svtry"><div class="svtryt"><input type="range" min="0" max="1435" step="5" aria-label=${t("Tijd")} .value=${String(tm)} @input=${e => tryAt(+e.target.value)}><b>${new Date(2026, 0, 1, 0, tm).toLocaleTimeString(locale(), timeOpts())}</b></div>
            <small class="wstwhy">${!front ? "" : front.hand ? t("{n} heb je zelf gekozen.", { n: nm(front.w) }) : front.why ? t("{n} komt naar voren: {w}.", { n: nm(front.w), w: front.why }) : t("Niets bijzonders, dus de eerste: {n}.", { n: nm(front.w) })}</small>
            ${tr != null ? html`<button class="svlive" @click=${() => tryAt(null)}>${t("Terug naar nu")}</button>` : nothing}</div>`, t("alleen in het voorbeeld; je apparaten en sensoren staan zoals nu")) : nothing}
          ${row(t("Vanzelf op"), html`<div class="chips"><button class=${!where.length ? "on" : ""} @click=${() => set({ where: undefined })}>${t("Overal")}</button>${KINDS().map(k => html`<button class=${where.includes(k.v) ? "on" : ""} @click=${() => { const l = toggleIn(where, k.v); set({ where: l.length ? l : undefined }); }}>${k.l}</button>`)}
            ${named.map(([id, n]) => html`<button class=${where.includes(id) ? "on" : ""} @click=${() => { const l = toggleIn(where, id); set({ where: l.length ? l : undefined }); }}>${n}${id === me.id ? html`<small style="opacity:.6"> · ${t("dit apparaat")}</small>` : nothing}</button>`)}</div>`, t("op andere apparaten veeg je zelf"))}` : nothing}` : nothing}
      ${list.length ? field(t("Ook op telefoons"), check(isHome ? !!d.wxMobile : cfg.phone !== false, v => isHome ? upd({ wxMobile: v || undefined }) : set({ phone: v ? undefined : false })), t("een compacte regel onder de knoppen")) : nothing}
    </div></div>`;
}

export const widgetSettingsStyles = `
  /* ===== page settings → Widget (widget-settings.js) ===== */
  :host .popup .wst .plist li.now{border-color:var(--hc-ui-accent)}
  :host .popup .wst .wstnm{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:12px;min-width:0;min-height:40px;cursor:pointer;font-size:14px;font-weight:600;line-height:18px}
  :host .settings.side .popup .wst .plist li{grid-template-columns:22px minmax(0,1fr) max-content;padding-left:10px}
  :host .settings.side .popup .wst .f:has(>input[type=checkbox]){grid-template-columns:minmax(0,1fr) auto}
  .wst .wstnm:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px;border-radius:var(--r-sm)}
  .wst .wstnm>ha-icon{--mdc-icon-size:22px;flex:none;color:var(--hc-ink)}
  .wst .wstnm>span{min-width:0}
  .wst .wstnm small{display:block;font-size:12px;font-weight:500;line-height:16px;color:var(--hc-ink-3)}
  .wst .wstnm small.warn{color:color-mix(in srgb,var(--hc-alert) 60%,var(--hc-ink))}
  .wst,.wst .plist li{scroll-margin-top:12px}
  .popup .wst .plist li .wstopt{grid-column:1 / -1;margin:10px 0 2px;min-width:0}
  .wsttwo{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%;min-width:0}
  .wsttwo input{width:100%;min-width:0;box-sizing:border-box}
  .wstdate{position:relative;display:grid;gap:8px;padding:10px 0;border-bottom:1px solid var(--hc-line)}
  .wstdate>div{display:grid;grid-template-columns:minmax(0,1fr) max-content;gap:12px;min-width:0}
  .wstdate>input:first-child{width:calc(100% - 44px) !important}
  .wstdate input:not([type=checkbox]){width:100%;min-width:0;box-sizing:border-box}
  .wstdate label{display:flex;align-items:center;gap:8px;font-size:13px}
  .wstdate>button{position:absolute;top:10px;right:0;width:36px;height:36px;padding:0;display:grid;place-items:center}
  .wstdate>button ha-icon{--mdc-icon-size:18px}
  :host .popup .wst .wstback{all:unset;display:inline-flex;align-items:center;gap:8px;height:40px;font-size:14px;font-weight:600;cursor:pointer}
  .wst .wstback ha-icon{--mdc-icon-size:20px}
  .wstgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:8px;margin-top:6px}
  :host .popup .wst .wstgrid button{all:unset;box-sizing:border-box;display:flex;gap:12px;min-height:84px;padding:12px 14px;border-radius:var(--r-sm);background:var(--hc-fill-2);border:1px solid var(--hc-line);cursor:pointer}
  .wst .wstgrid button:hover{background:var(--hc-fill-4)}
  .wst :is(.wstgrid button,.wstback):focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  .wstgrid ha-icon{--mdc-icon-size:22px;flex:none}
  .wstgrid b{display:block;font-size:14px;font-weight:600;line-height:22px}
  .wstgrid small{display:block;font-size:12px;line-height:16px;color:var(--hc-ink-3)}
  .wstwhy{font-size:12px;line-height:17px;color:var(--hc-ink-2)}
`;
