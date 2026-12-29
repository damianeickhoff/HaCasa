// Full-page views opened from the t("Meer") menu. They use the same cards as the room pages,
// laid out in a grid with small uppercase section titles. `ha` = the real HA page (button top-right).
import { t, tn, locale, timeOpts } from "./i18n.js";
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { alarmStatusOnly } from "./alarm.js";
import { domain, num, isOn, unavailable, isDown, relTime } from "./util.js";

import { pressDir, label, cardCfg, camStream, ico, anyIco, energyOf } from "./cards.js";
import { spark } from "./extras3.js";
import { name, deviceName } from "./model.js";
import { pendingUpdates, installUpdate } from "./features.js";
import { pickNet, netCard, etaText } from "./extras3.js";
import { enCfg } from "./cards2.js";
import { labPages, labUrls, labPage } from "./lab.js";
import { MEDIA_PAGE } from "./integrations/medialib.js";
import { MUSIC_PAGE } from "./integrations/musiclib.js";
import { PHOTO_PAGE } from "./integrations/photolib.js";

export const PAGES = {
  ...labPages,
  automatiseringen: { label: t("Automatiseringen"), sub: t("aan, uit en fouten"), icon: "mdi:robot-outline", ha: "/config/automation/dashboard" },
  sensoren: { label: t("Sensoren"), sub: t("batterijen, updates, per ruimte"), icon: "mdi:radar", ha: "/config/entities" },
  energie: { label: t("Energie"), sub: t("verbruik en opwek"), icon: "mdi:lightning-bolt-outline", ha: "/energy" },
  beveiliging: { label: t("Beveiliging"), sub: t("alarm, camera's, deuren en sloten"), icon: "mdi:shield-home-outline", ha: null },
  systeem: { label: "Systeem", sub: "server, updates, netwerk", icon: "mdi:server-outline", ha: "/config/system" },
  muziek: { label: t("Muziek"), sub: t("je muziekbibliotheek via Music Assistant"), icon: "mdi:music-box-multiple-outline", ha: null },   // only listed with a Music Assistant player (LIB_PAGES)
  fotos: { label: t("Foto's"), sub: t("je foto's uit de mediabronnen van Home Assistant"), icon: "mdi:image-multiple-outline", ha: null },   // only listed when a media source has pictures (LIB_PAGES)
  mediatheek: { label: t("Mediatheek"), sub: t("films en series van je mediaserver"), icon: "mdi:movie-open-outline", ha: null },   // only listed when there is a media source (LIB_PAGES)
};

/** pages of their own from integrations (src/integrations/), drawn by the panel like a room: each says whether it has
 *  anything to show (ready), whether it sits in the room bar (inBar, else under More), its backdrop (bg) and its body
 *  (room: a title block and the cards for the strip). A function, so the list is read at render time */
export const LIB_PAGES = () => [MEDIA_PAGE, MUSIC_PAGE, PHOTO_PAGE];
/** the overview pages one can move into the room bar or switch off (Settings → Pages → Extra pages); default under More */
export const OVERVIEW_PAGES = ["sensoren", "energie", "beveiliging", "automatiseringen", "systeem"];
export const pageMode = (p, key) => OVERVIEW_PAGES.includes(key) ? p.config?.pageModes?.[key] || "more" : "more";
/** a library page that is not shown under More: nothing to show, or already in the room bar */
export const libHidden = (p, key) => { const lp = LIB_PAGES().find(x => x.key === key); return pageMode(p, key) !== "more" || (!!lp && (!lp.ready(p) || lp.inBar(p))); };

const sec = (title, cards, meta = "") => cards.length ? html`<section class="sec"><h3>${title}${meta ? html`<b>${meta}</b>` : nothing}</h3><div class="cgrid">${cards}</div></section>` : nothing;
/** a plain card: name, state, optional label and icon */
const card = (p, { n, s, lbl = "", icon, on = false, dim = false, tap = null, hold = null, cls = "" }) => html`
  <div class=${classMap({ card: true, [cls]: !!cls, on, unavailable: dim })} ${pressDir(p, { tap, hold })}>
    <div class="n">${n}</div><div class="s">${s}</div>${lbl ? html`<div class="lbl">${lbl}</div>` : nothing}
    ${icon ? html`<div class="i">${ico(icon)}</div>` : nothing}
  </div>`;

export function renderPage(p, key) {
  if (key in labPages) return labPage(p, key);
  const def = PAGES[key];
  const page = { automatiseringen: automations, sensoren: sensors, energie: energy, beveiliging: security, systeem: system }[key](p);
  return html`<section class="page">
    <header class="phead">
      <div><div class="peb">${t("Meer")}<i class="dt"></i>${page.sub}</div><h1>${t(def.label)}</h1>${page.head || nothing}</div>
      <div class="ptools">${page.tools || nothing}${def.ha ? html`<a class="pill hab" @click=${() => p.goPath(def.ha)}><ha-icon icon="mdi:open-in-new"></ha-icon><span>${t("Openen in Home Assistant")}</span></a>` : nothing}</div>
    </header>
    ${page.body}
  </section>`;
}

/* ---------- shared pieces for the overview pages: KPI tiles, blocks with rows, filter pills ---------- */
const kpi = ({ icon, svg, em = "", v, unit = "", n = "", on = false, bar = null, spark: sp = null, tap = null }) => html`<div class=${classMap({ kpi: true, on })} @click=${tap}>
  <div class="top">${ico(icon, svg)}${em ? html`<em>${em}</em>` : nothing}</div><div class="v">${v}${unit ? html`<small>${unit}</small>` : nothing}</div><div class="n">${n}</div>
  ${bar != null ? html`<div class="bar"><i style="--v:${Math.max(0, Math.min(100, bar))}%"></i></div>` : nothing}${sp && sp.length > 1 ? html`<div class="spk">${spark(sp, 70, 26)}</div>` : nothing}</div>`;
const srow = ({ icon, svg, raw = false, name: n, sub = "", tr = nothing, val = null, unit = "", pill = null, pickControl = null, toggle = null, on = false, dim = false, err = false, tap = null }) => html`<div class=${classMap({ srow: true, "sensor-pick-row": !!pickControl, on, dim, err })} @click=${tap}>
  ${raw ? anyIco(icon) : ico(icon, svg)}<div class="nm">${n}${sub ? html`<small>${sub}</small>` : nothing}</div>${tr}
  ${pickControl || (toggle ? html`<span class="tog" @click=${ev => { ev.stopPropagation(); toggle(); }}></span>` : pill != null ? html`<span class="st">${pill}</span>` : html`<div class=${classMap({ val: true, dim })}>${val}${unit ? html`<small>${unit}</small>` : nothing}</div>`)}</div>`;
const sblock = (title, rows, meta = "") => rows.length ? html`<div class="sblk"><h3>${title}${meta ? html`<b>${meta}</b>` : nothing}</h3>${rows}</div>` : nothing;
const pillbar = (list, cur, set) => html`<div class="ppills">${list.map(([k, l, icon, svg, n]) => html`<button class=${classMap({ on: cur === k })} @click=${() => set(k)}>${ico(icon, svg)}${n != null ? `${n} ${l}` : l}</button>`)}</div>`;
const hbars = (rows, max, cls = "") => html`<div class="hbars">${rows.map(r => html`<i class=${classMap({ now: r.t.getHours() === new Date().getHours(), [cls]: !!cls })} style="height:${Math.max(3, (r.v || 0) / (max || 1) * 100)}%" title="${r.t.getHours()}:00 · ${(r.v || 0).toFixed(2)}"></i>`)}</div>`;
const fmt = (v, d = 1) => v == null ? "–" : v.toLocaleString(locale(), { maximumFractionDigits: d });

/* ---------- automations: errors first, then a block per area with a toggle per row ---------- */
function automations(p) {
  const st = p.hass.states, filter = p.pageFilter?.automatiseringen || "all", group = p.pageGroup?.automatiseringen || "room";
  const all = Object.values(st).filter(s => domain(s.entity_id) === "automation").sort((a, b) => (a.attributes.friendly_name || "").localeCompare(b.attributes.friendly_name || "", locale()));
  const errors = all.filter(unavailable), on = all.filter(s => s.state === "on"), off = all.filter(s => s.state === "off" && !unavailable(s));
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const ran = all.filter(s => s.attributes.last_triggered && new Date(s.attributes.last_triggered) >= today);
  const last = [...all].filter(s => s.attributes.last_triggered).sort((a, b) => new Date(b.attributes.last_triggered) - new Date(a.attributes.last_triggered))[0];
  const areaOf = s => { const e = p.hass.entities?.[s.entity_id]; const a = e?.area_id || (e?.device_id && p.hass.devices?.[e.device_id]?.area_id); return a ? (p.rooms.find(r => r.id === a)?.name || p.hass.areas?.[a]?.name || a) : null; };
  const row = s => srow({ icon: s.attributes.icon || "mdi:robot-outline", svg: s.attributes.icon ? null : "robot", name: s.attributes.friendly_name || s.entity_id,
    sub: unavailable(s) ? t("fout · tik = details") : s.attributes.last_triggered ? t("laatst {t}", { t: relTime(s.attributes.last_triggered) }) + (new Date(s.attributes.last_triggered) >= today ? ` · ${t("vandaag")}` : "") : t("nog nooit gestart"),
    pill: unavailable(s) ? t("Fout") : null, toggle: unavailable(s) ? null : () => p.call("automation", "toggle", { entity_id: s.entity_id }), on: s.state === "on", err: unavailable(s), tap: () => p.moreInfo(s.entity_id) });
  const list = filter === "errors" ? errors : filter === "today" ? ran : filter === "off" ? off : all;
  const groups = new Map(); for (const s of list) { const k = group === "room" ? (areaOf(s) || t("Zonder ruimte")) : (s.attributes.friendly_name || "?").charAt(0).toUpperCase(); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(s); }
  const keys = [...groups.keys()].sort((a, b) => a === t("Zonder ruimte") ? 1 : b === t("Zonder ruimte") ? -1 : a.localeCompare(b, locale()));
  const kpis = [
    errors.length ? kpi({ icon: "mdi:alert-circle-outline", svg: "smoke", em: t("Fout"), v: errors[0].attributes.friendly_name || errors[0].entity_id, n: errors.length > 1 ? t("+{n} meer", { n: errors.length - 1 }) : t("tik voor details"), on: true, tap: () => p.moreInfo(errors[0].entity_id) }) : null,
    last ? kpi({ icon: "mdi:timer-outline", svg: "timer", em: t("Laatst"), v: relTime(last.attributes.last_triggered), n: last.attributes.friendly_name || last.entity_id, tap: () => p.moreInfo(last.entity_id) }) : null,
    kpi({ icon: "mdi:robot-outline", svg: "robot", em: t("Vandaag"), v: ran.length, unit: "×", n: ran[0] ? t("o.a. {n}", { n: ran[0].attributes.friendly_name || ran[0].entity_id }) : t("nog niets gestart"), tap: () => { p.pageFilter = { ...(p.pageFilter || {}), automatiseringen: "today" }; } }),
    kpi({ icon: "mdi:power", svg: "power_off", em: t("Uit"), v: off.length, n: off.slice(0, 2).map(s => s.attributes.friendly_name).join(", ") || t("alles staat aan"), tap: () => { p.pageFilter = { ...(p.pageFilter || {}), automatiseringen: "off" }; } }),
  ].filter(Boolean);
  return { sub: `${t("{n} automatiseringen · {on} aan", { n: all.length, on: on.length })}${errors.length ? ` · ${t("{n} met fouten", { n: errors.length })}` : ""}`,
    head: pillbar([["all", t("Alles"), "mdi:robot-outline", "robot", null], ["errors", t("met fout"), "mdi:alert-circle-outline", "smoke", errors.length], ["today", t("vandaag gestart"), "mdi:timer-outline", "timer", ran.length], ["off", t("uit"), "mdi:power", "power_off", off.length]], filter, k => { p.pageFilter = { ...(p.pageFilter || {}), automatiseringen: k }; }),
    tools: html`<div class="seg pseg"><button class=${group === "room" ? "on" : ""} @click=${() => { p.pageGroup = { ...(p.pageGroup || {}), automatiseringen: "room" }; }}>${t("Per ruimte")}</button><button class=${group === "az" ? "on" : ""} @click=${() => { p.pageGroup = { ...(p.pageGroup || {}), automatiseringen: "az" }; }}>A–Z</button></div>`,
    body: html`<div class="kpis">${kpis}</div><div class="sblks">${keys.map(k => sblock(k, groups.get(k).map(row), t("{n} automatiseringen", { n: groups.get(k).length })))}</div>` };
}

/* ---------- energy: tiles, an hourly chart of use and solar, consumers now and per device today ---------- */
function energy(p) {
  const en = p.home.energy, st = p.hass.states, price = num(p.config.home?.energy?.price);
  const val = s => s && num(s.state) != null ? num(s.state) : null;
  const eh = p.energyHist || {}; if (en.today && (!eh.at || Date.now() - eh.at > 10 * 60000)) p.loadEnergyToday();
  const use = eh.use || [], sun = eh.sun || [], max = Math.max(...use.map(r => r.v || 0), ...sun.map(r => r.v || 0), 0.001);
  // consumers only, as in the energy popup: not the house meter, the solar or the home battery set under Settings → Energy, nothing at or below 0 W
  const ecfg = enCfg(p), skip = new Set([en.power?.entity_id, ecfg.solar, ecfg.batteryPower].filter(Boolean));
  const watts = Object.values(st).filter(s => domain(s.entity_id) === "sensor" && s.attributes.unit_of_measurement === "W" && num(s.state) > 0 && !skip.has(s.entity_id) && !p.hass.entities?.[s.entity_id]?.hidden).sort((a, b) => num(b.state) - num(a.state));
  const nowH = p.netHist?.[en.power?.entity_id];
  const kpis = [
    kpi({ icon: "mdi:flash-outline", svg: "electric", em: t("Nu"), v: en.power ? fmt(val(en.power), 0) : "–", unit: "W", n: eh.peak ? t("piek vandaag {w} W om {t}", { w: fmt(eh.peak.v, 0), t: eh.peak.t.toLocaleTimeString(locale(), timeOpts()) }) : "", on: !!en.power, spark: nowH, tap: en.power ? () => p.moreInfo(en.power.entity_id) : null }),
    kpi({ icon: "mdi:home-import-outline", svg: "home", em: t("Verbruik"), v: fmt(val(en.today)), unit: "kWh", n: t("vandaag"), bar: eh.total ? Math.min(100, val(en.today) / Math.max(eh.total, 1) * 100) : null, tap: en.today ? () => p.moreInfo(en.today.entity_id) : null }),
    kpi({ icon: "mdi:solar-power-variant-outline", svg: "solar", em: t("Zon"), v: fmt(val(en.returned)), unit: "kWh", n: t("teruggeleverd"), tap: en.returned ? () => p.moreInfo(en.returned.entity_id) : null }),
    kpi({ icon: "mdi:fire", svg: "gas", em: t("Gas"), v: fmt(val(en.gas)), unit: "m³", n: t("vandaag"), tap: en.gas ? () => p.moreInfo(en.gas.entity_id) : null }),
    price && val(en.today) != null ? kpi({ icon: "mdi:counter", svg: "counter", em: t("Kosten"), v: "€ " + fmt(val(en.today) * price, 2), n: t("vandaag · € {p} / kWh", { p: fmt(price, 2) }) }) : null,
  ].filter(Boolean);
  const plugs = p.rooms.flatMap(r => r.ents.appliances.filter(a => a.power && !a.op)).map(a => { const h = p.plugHist?.[a.id]; if (!h || Date.now() - h.at > 5 * 60000) p.loadPlug(a.id, a.power.id, energyOf(p, a.device)?.entity_id); return { a, h }; }).filter(x => x.h?.today != null).sort((x, y) => y.h.today - x.h.today);
  return { sub: en.power ? t("{v} nu · {k} vandaag", { v: `${fmt(val(en.power), 0)} W`, k: `${fmt(val(en.today))} kWh` }) : t("Kies de energiesensoren bij HaCasa instellingen"),
    body: html`
      <div class="kpis">${kpis}</div>
      ${use.length ? html`<div class="chart"><h3>${t("Per uur")}<b>${t("verbruik en opwek")}</b></h3>
        <div class="hbwrap">${hbars(use, max)}${sun.length ? hbars(sun, max, "sun") : nothing}</div>
        <div class="bx"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
        <div class="legend"><span><i style="background:var(--hc-fill-7)"></i>${t("verbruik")}</span>${sun.length ? html`<span><i style="background:color-mix(in srgb, color-mix(in srgb, var(--hc-warn) 59%, white) 75%, transparent)"></i>${t("zon")}</span>` : nothing}<span><i style="background:var(--hc-ink)"></i>${t("nu")}</span></div></div>` : nothing}
      <div class="sblks">
        ${sblock(t("Grootverbruikers nu"), watts.slice(0, 10).map(s => srow({ icon: s.attributes.icon || "mdi:power-plug-outline", svg: s.attributes.icon ? null : "plug", name: s.attributes.friendly_name || s.entity_id, val: fmt(num(s.state), 0), unit: "W", on: num(s.state) > 100, tap: () => p.moreInfo(s.entity_id) })), `${watts.length}`)}
        ${sblock(t("Vandaag per apparaat"), plugs.map(({ a, h }) => srow({ icon: cardCfg(p, a.id).icon || "mdi:power-plug-outline", svg: cardCfg(p, a.id).icon ? null : "plug", raw: !!cardCfg(p, a.id).icon, name: cardCfg(p, a.id).name || deviceName(p.hass, a.device), sub: h.peak ? t("piek {w} W", { w: h.peak.v }) : "", tr: h.rows ? html`<div class="tr">${h.rows.filter((_, i) => i % 3 === 0).map(r => html`<i class=${classMap({ on: r.v > 0.01 })} style="height:${Math.max(10, r.v / (h.maxH || 1) * 100)}%"></i>`)}</div>` : nothing, val: fmt(h.today), unit: "kWh", tap: () => p.openPopup({ type: "appliance", a }) })), t("kWh"))}
      </div>` };
}

/** unreachable entities, one row per device (a TV's dozen sensors are one line), hideable for good (userConfig.offlineHidden,
 *  device or entity ids). Returns the rows and the counts the page headers show; used by the system and the sensors page */
function offlineRows(p, { skip = null, eye: withEye = true } = {}) {
  const hidden = new Set(p.userConfig?.offlineHidden || []), showHidden = !!p._offShowHidden, open = p._offOpen || (p._offOpen = new Set());
  const all = p.rooms.flatMap(r => r.ents.all.filter(e => isDown(e) && !e.reg.entity_category && !skip?.has(e.id)).map(e => ({ e, r })));
  const groups = new Map();
  for (const x of all) { const k = x.e.reg.device_id ? "device:" + x.e.reg.device_id : x.e.id; if (!groups.has(k)) groups.set(k, { k, r: x.r, ents: [] }); groups.get(k).ents.push(x.e); }
  const list = [...groups.values()].map(g => ({ ...g, hid: hidden.has(g.k), since: g.ents.map(e => e.state?.last_changed).filter(Boolean).sort()[0],
    name: g.k.startsWith("device:") && g.ents.length > 1 ? deviceName(p.hass, g.k.slice(7)) : name(p.hass, g.ents[0]) }))
    .sort((a, b) => a.r.name.localeCompare(b.r.name) || a.name.localeCompare(b.name));
  const vis = list.filter(g => !g.hid), hid = list.filter(g => g.hid);
  const setHidden = (k, on) => { const next = on ? [...hidden, k] : [...hidden].filter(x => x !== k); p.saveUser({ offlineHidden: next.length ? next : undefined }); };
  const eye = g => html`<button class="ohide" title=${g.hid ? t("Tonen") : t("Verbergen")} @click=${ev => { ev.stopPropagation(); setHidden(g.k, !g.hid); }}><ha-icon icon=${g.hid ? "mdi:eye-off-outline" : "mdi:eye-outline"}></ha-icon></button>`;   // the icon shows the state, as in HaCasa's other lists
  const row = g => { const many = g.ents.length > 1, isOpen = many && open.has(g.k);
    return html`${srow({ icon: "mdi:lan-disconnect", svg: "network_off", name: g.name, dim: true,
        sub: `${g.r.name} · ${many ? t("{n} entiteiten", { n: g.ents.length }) + " · " : ""}${t("sinds {t}", { t: relTime(g.since) })}`,
        tr: withEye ? eye(g) : nothing, pill: t("Offline"),
        tap: many ? () => { isOpen ? open.delete(g.k) : open.add(g.k); p.requestUpdate(); } : () => p.moreInfo(g.ents[0].id) })}
      ${isOpen ? g.ents.map(e => html`<div class="osub">${srow({ icon: "mdi:circle-small", name: name(p.hass, e), sub: e.id, val: "", dim: true, tap: () => p.moreInfo(e.id) })}</div>`) : nothing}`; };
  const rows = [...vis.map(row), ...(hid.length ? [html`<div class="srow dim otoggle" @click=${() => { p._offShowHidden = !showHidden; p.requestUpdate(); }}>${ico("mdi:eye-off-outline")}<div class="nm">${tn(hid.length, "{n} verborgen", "{n} verborgen")}<small>${showHidden ? t("tik om ze weer te verbergen") : t("tik om ze te tonen")}</small></div></div>`] : []),
    ...(showHidden ? hid.map(row) : [])];
  return { rows, count: vis.reduce((n, g) => n + g.ents.length, 0), devices: vis.length };
}

/* ---------- system: processor, memory, disk, network tiles; Home Assistant, host and offline blocks ---------- */
function system(p) {
  const st = p.hass.states, hc = p.hass.config || {}, more = id => () => p.moreInfo(id);
  const S = Object.values(st).filter(s => domain(s.entity_id) === "sensor" && !unavailable(s));
  const pick = re => S.filter(s => re.test(s.entity_id) || re.test(s.attributes.friendly_name || ""));
  const pct = s => s.attributes.unit_of_measurement === "%", val = s => `${num(s.state) != null ? fmt(num(s.state)) : s.state}${s.attributes.unit_of_measurement ? " " + s.attributes.unit_of_measurement : ""}`;   // rounded, in the panel's locale
  const cpu = pick(/processor_use|cpu_percent|processor|cpu/i).filter(pct), temp = pick(/processor_temp|cpu_temp/i), load = pick(/load_1m|load_5m/i);
  const mem = pick(/memory_use_percent|memory_percent/i).filter(pct), memU = pick(/memory_use$|memory_used/i).filter(s => !pct(s)), swap = pick(/swap_use_percent|swap_percent/i);
  const disk = pick(/disk_use_percent|disk_percent/i).filter(pct), diskU = pick(/disk_use$|disk_used/i).filter(s => !pct(s)), diskF = pick(/disk_free/i);
  const net = S.filter(s => num(s.state) != null && (s.attributes.device_class === "data_rate" || /throughput|network_in|network_out|download|upload|packets/i.test(s.entity_id)));   // numbers only: other integrations' "…_upload" sensors can hold text
  const { inS, outS } = pickNet(net); const ids = [inS, outS].filter(Boolean).map(s => s.entity_id); if (ids.length && (p._netKey !== ids.join() || Date.now() - (p._netAt || 0) > 60000)) p.loadNetHist(ids);
  const boot = [st["sensor.last_boot"], st["sensor.uptime"], ...S.filter(s => /last_boot|uptime/i.test(s.entity_id))].find(s => s && s.attributes.device_class === "timestamp" && !isNaN(new Date(s.state)));   // a point in time: a device's uptime in seconds gave "Invalid Date"
  const autos = Object.values(st).filter(s => domain(s.entity_id) === "automation");
  if (p.sysInfo === undefined) p.loadSystem();
  const info = p.sysInfo || {}, host = info.host?.hostname ? info.host : null, core = info.core?.version ? info.core : null;
  const updates = pendingUpdates(p.hass), off = offlineRows(p);
  const kpis = [
    cpu[0] ? kpi({ icon: "mdi:chip", svg: "chip", em: t("Processor"), v: Math.round(num(cpu[0].state)), unit: "%", n: [temp[0] && `${Math.round(num(temp[0].state))} °C`, load[0] && `load ${num(load[0].state)}`].filter(Boolean).join(" · "), on: num(cpu[0].state) > 85, bar: num(cpu[0].state), tap: more(cpu[0].entity_id) }) : null,
    mem[0] ? kpi({ icon: "mdi:memory", svg: "chip", em: t("Geheugen"), v: Math.round(num(mem[0].state)), unit: "%", n: [memU[0] && val(memU[0]), swap[0] && `swap ${Math.round(num(swap[0].state))}%`].filter(Boolean).join(" · "), on: num(mem[0].state) > 85, bar: num(mem[0].state), tap: more(mem[0].entity_id) }) : null,
    disk[0] ? kpi({ icon: "mdi:harddisk", svg: "harddisk", em: t("Schijf"), v: Math.round(num(disk[0].state)), unit: "%", n: [diskU[0] && val(diskU[0]), diskF[0] && `${t("vrij")} ${val(diskF[0])}`].filter(Boolean).join(" · "), on: num(disk[0].state) > 85, bar: num(disk[0].state), tap: more(disk[0].entity_id) }) : host?.disk_total ? kpi({ icon: "mdi:harddisk", svg: "harddisk", em: t("Schijf"), v: `${Math.round(host.disk_used)} / ${Math.round(host.disk_total)}`, unit: "GB", bar: host.disk_used / host.disk_total * 100, tap: () => p.goPath("/config/storage") }) : null,
    inS || outS ? kpi({ icon: "mdi:swap-vertical", svg: "swap", em: t("Netwerk"), v: val(inS || outS), n: [inS && `↓ ${val(inS)}`, outS && `↑ ${val(outS)}`].filter(Boolean).join(" · "), spark: p.netHist?.[(inS || outS).entity_id], tap: more((inS || outS).entity_id) }) : null,
  ].filter(Boolean);
  const ha = [
    srow({ icon: "mdi:home-assistant", svg: "home", name: `Home Assistant ${hc.version || core?.version || "?"}`, sub: core?.update_available ? t("Kernupdate beschikbaar") : (hc.location_name || ""), pill: core?.update_available ? t("Update") : "OK", on: !!core?.update_available, tap: () => p.goPath("/config/info") }),
    boot ? srow({ icon: "mdi:timer-outline", svg: "timer", name: t("Draait sinds"), sub: new Date(boot.state).toLocaleString(locale(), timeOpts({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })), val: relTime(boot.state), tap: more(boot.entity_id) }) : null,
    srow({ icon: "mdi:shape-outline", svg: "shapes", name: t("Entiteiten"), sub: `${Object.keys(p.hass.devices || {}).length} ${t("apparaten")} · ${Object.keys(p.hass.areas || {}).length} ${t("ruimtes")}`, val: fmt(Object.keys(st).length, 0), tap: () => p.goPath("/config/entities") }),
    srow({ icon: "mdi:robot-outline", svg: "robot", name: t("Automatiseringen"), sub: autos.filter(unavailable).length ? t("{n} met fouten", { n: autos.filter(unavailable).length }) : t("Aan"), val: `${autos.filter(a => a.state === "on").length} / ${autos.length}`, tap: () => p.goPath("__automatiseringen__") }),
  ].filter(Boolean);
  const hostRows = [
    host ? srow({ icon: "mdi:server", svg: "server", name: host.hostname || t("Host"), sub: [host.operating_system, host.kernel].filter(Boolean).join(" · "), pill: "OK", tap: () => p.goPath("/config/hardware") }) : null,
    ...updates.map(u => srow({ icon: u.kind === t("Firmware") ? "mdi:chip" : "mdi:update", svg: "update", name: u.title, sub: `${u.busy ? t("Bezig…") : `${u.from || "?"} → ${u.to || "?"}`}${u.canInstall ? " · " + t("tik = installeren") : ""}`, pill: t("Update"), on: true, tap: () => installUpdate(p, u) })),
  ].filter(Boolean);
  return { sub: tn(new Set([...cpu, ...mem, ...disk, ...net].map(s => s.entity_id)).size, "{n} sensor", "{n} sensoren") + " · " + tn(updates.length, "{n} update", "{n} updates"),
    body: html`
      <div class="kpis">${kpis}</div>
      ${!kpis.length ? html`<div class="hint" style="margin-top:20px;opacity:.75;font-size:13px">${t("Geen systeemsensoren gevonden. Voeg de integratie System Monitor toe voor processor, geheugen, schijf en netwerk.")}</div>` : nothing}
      ${!p.hass.user?.is_admin ? html`<div class="hint" style="margin-top:12px;opacity:.75;font-size:13px">${t("Host- en kerngegevens komen van de Supervisor en zijn alleen voor beheerders zichtbaar.")}</div>` : nothing}
      <div class="sblks">
        ${sblock("Home Assistant", ha, hc.version || "")}
        ${sblock(t("Host"), hostRows, `${updates.length} ${t("updates")}`)}
        ${sblock(t("Onbereikbaar"), off.rows, `${off.devices}`)}
      </div>` };
}

/* ---------- sensors: attention first, then one block per room (or per kind) with a row per sensor ---------- */
export const SENSOR_PAGE_SETTINGS = "__sensoren__";
export const SENSOR_PAGE_DOMAINS = ["sensor", "binary_sensor", "update"];
const SENSOR_DEVICE_KIND = {
  temperature: "temp", humidity: "hum",
  door: "openings", window: "openings", garage_door: "openings", opening: "openings",
  motion: "motion", occupancy: "motion", presence: "motion", battery: "battery",
  carbon_dioxide: "air", carbon_monoxide: "air", aqi: "air", pm1: "air", pm25: "air", pm10: "air",
  volatile_organic_compounds: "air", volatile_organic_compounds_parts: "air",
  power: "energy", energy: "energy", voltage: "energy", current: "energy",
  update: "updates", firmware: "updates", enum: "status",
};

function addedSensorKind(state) {
  const { device_class: deviceClass, unit_of_measurement: unit } = state.attributes;
  const type = domain(state.entity_id);
  if (type === "update") return "updates";
  const kind = Object.hasOwn(SENSOR_DEVICE_KIND, deviceClass) ? SENSOR_DEVICE_KIND[deviceClass] : null;
  if (kind) return kind;
  if (["°C", "°F", "K"].includes(unit)) return "temp";
  return type === "binary_sensor" ? "status" : "other";
}

const SENSOR_LISTS = ["temp", "hum", "doors", "windows", "motion", "other", "details", "battery"];
export const sensorPageDefaultIds = p => new Set(p.rooms.flatMap(r =>
  SENSOR_LISTS.flatMap(key => r.ents[key].map(e => e.id)).filter(id => SENSOR_PAGE_DOMAINS.includes(domain(id)))
));

function sensors(p) {
  const low = p.config.home?.lowBattery ?? 20, filter = p.sensFilter || "all", group = p.sensGroup || "room";
  const config = p.pageCfg(SENSOR_PAGE_SETTINGS), hidden = new Set(config.hidden || []);
  const canPick = !!p.hass.user?.is_admin, pick = canPick && !!p.pageFilter?.sensorPick;
  const saving = !!p.pageFilter?.sensorSaving;
  const setPicking = patch => { p.pageFilter = { ...p.pageFilter, ...patch }; };
  const rendered = new Set();
  const toggle = async id => {
    if (p.pageFilter?.sensorSaving || p.notLoaded()) return;
    setPicking({ sensorSaving: true });
    try { await p.setHidden(SENSOR_PAGE_SETTINGS, id, !hidden.has(id)); }
    catch { p.showToast(t("Opslaan mislukt")); }
    finally { setPicking({ sensorSaving: false }); }
  };
  const row = (id, opts) => {
    if (!pick) return srow(opts);
    rendered.add(id);
    const off = hidden.has(id), status = off ? t("Verborgen") : t("Zichtbaar");
    return srow({ ...opts, tr: nothing, tap: () => toggle(id), on: !off, dim: off,
      pickControl: html`<button type="button" class="st sensor-pick-eye" aria-label=${off ? t("Tonen") : t("Verbergen")}
        ?disabled=${saving} @click=${ev => { ev.stopPropagation(); toggle(id); }}>
        <ha-icon icon=${off ? "mdi:eye-off-outline" : "mdi:eye-outline"}></ha-icon>${status}
      </button>` });
  };
  const defaults = config.add?.length ? sensorPageDefaultIds(p) : new Set();
  const added = [...new Set(config.add || [])].filter(id => SENSOR_PAGE_DOMAINS.includes(domain(id)) && !defaults.has(id) && (pick || !hidden.has(id))).map(id => p.hass.states[id]).filter(Boolean);
  const rooms = !pick && hidden.size ? p.rooms.map(r => ({ ...r, ents: {
    ...r.ents, ...Object.fromEntries(SENSOR_LISTS.map(key => [key, r.ents[key].filter(e => !hidden.has(e.id))])),
  } })) : p.rooms;
  const batteries = rooms.flatMap(r => r.ents.battery.map(e => ({ e, r, v: num(e.state?.state) }))).filter(x => x.v != null).sort((a, b) => a.v - b.v);
  const offline = p.rooms.flatMap(r => r.ents.all.filter(e => isDown(e) && !e.reg.entity_category && (pick || !hidden.has(e.id))).map(e => ({ e, r })));
  const off = pick ? null : offlineRows(p, { skip: hidden, eye: false });   // one row per device (a TV's dozen sensors are one line)
  const updates = pendingUpdates(p.hass).filter(update => pick || !hidden.has(update.id));
  const battIds = batteries.map(b => b.e.id); if (battIds.length && p._battKey !== battIds.join()) p.loadBatteryEta(battIds);
  const eta = p.battEta || {}, more = id => () => p.moreInfo(id);
  const trend = e => { const h = p.lightHist?.[e.id]; p.loadLightHist(e.id); if (!h) return html`<div class="tr"></div>`; const g = Array.from({ length: 8 }, (_, i) => (h.bars[(new Date().getHours() + 1 + i * 3) % 24] + h.bars[(new Date().getHours() + 2 + i * 3) % 24] + h.bars[(new Date().getHours() + 3 + i * 3) % 24]) / 3); return html`<div class="tr">${g.map(v => html`<i class=${classMap({ on: v > 0 })} style="height:${Math.max(10, v * 100)}%"></i>`)}</div>`; };
  const R = {
    temp: (e, r, withRoom) => row(e.id, { icon: "mdi:thermometer", svg: "thermometer", name: label(p, e), sub: withRoom ? r.name : "", val: num(e.state?.state)?.toFixed(1) ?? "?", unit: "°", tap: more(e.id) }),
    hum: (e, r, withRoom) => row(e.id, { icon: "mdi:water-outline", svg: "water", name: label(p, e), sub: withRoom ? r.name : "", val: Math.round(num(e.state?.state) ?? 0), unit: "%", tap: more(e.id) }),
    door: (e, r, withRoom, kind) => row(e.id, { icon: kind === "window" ? "mdi:window-closed-variant" : "mdi:door", svg: kind === "window" ? "window" : "door", name: label(p, e), sub: `${withRoom ? r.name + " · " : ""}${isOn(e.state) ? t("open sinds {t}", { t: relTime(e.state?.last_changed) }) : t("dicht sinds {t}", { t: relTime(e.state?.last_changed) })}`, tr: pick ? nothing : trend(e), pill: unavailable(e.state) ? t("Offline") : isOn(e.state) ? t("Open") : t("Dicht"), on: isOn(e.state), dim: unavailable(e.state), tap: more(e.id) }),
    motion: (e, r, withRoom) => row(e.id, { icon: "mdi:motion-sensor", svg: "motion", name: label(p, e), sub: `${withRoom ? r.name + " · " : ""}${isOn(e.state) ? t("beweging nu") : t("laatst {t}", { t: relTime(e.state?.last_changed) })}${p.lightHist?.[e.id] ? ` · ${p.lightHist[e.id].count}× ${t("vandaag")}` : ""}`, tr: pick ? nothing : trend(e), pill: isOn(e.state) ? t("Nu") : t("Rustig"), on: isOn(e.state), dim: unavailable(e.state), tap: more(e.id) }),
    other: (e, r, withRoom) => row(e.id, { icon: "mdi:checkbox-blank-circle-outline", svg: "sensor", name: label(p, e), sub: `${withRoom ? r.name + " · " : ""}${e.state?.attributes?.device_class || ""}`, pill: isOn(e.state) ? t("Aan") : t("Uit"), on: isOn(e.state), dim: unavailable(e.state), tap: more(e.id) }),
    batt: (e, r, v, withRoom) => row(e.id, { icon: v <= low ? "mdi:battery-20" : v <= 50 ? "mdi:battery-50" : "mdi:battery", svg: "battery", name: name(p.hass, e).replace(/ batter(y|ij)/i, ""), sub: `${withRoom ? r.name + " · " : ""}${etaText(eta[e.id]) || t("Batterij")}`, val: v, unit: "%", dim: v <= low, tap: more(e.id) }),
  };
  const roomRows = (r, withRoom = false) => [...r.ents.temp.map(e => R.temp(e, r, withRoom)), ...r.ents.hum.map(e => R.hum(e, r, withRoom)), ...r.ents.doors.map(e => R.door(e, r, withRoom, "door")), ...r.ents.windows.map(e => R.door(e, r, withRoom, "window")), ...r.ents.motion.map(e => R.motion(e, r, withRoom)), ...[...r.ents.other, ...r.ents.details].map(e => R.other(e, r, withRoom)), ...r.ents.battery.filter(e => num(e.state?.state) != null).map(e => R.batt(e, r, num(e.state.state), withRoom))];
  const block = (title, rows, meta = "") => rows.length ? html`<div class="sblk"><h3>${title}${meta ? html`<b>${meta}</b>` : nothing}</h3>${rows}</div>` : nothing;
  const addedRow = (state, area, showArea = false) => {
    const id = state.entity_id, down = unavailable(state);
    const formatted = down ? t("Onbereikbaar") : p.hass.formatEntityState?.(state);
    return row(id, { icon: state.attributes.icon || "mdi:checkbox-blank-circle-outline", name: label(p, { id, state }),
      sub: showArea ? p.hass.areas?.[area]?.name || "" : "", val: formatted || state.state,
      unit: formatted ? "" : state.attributes.unit_of_measurement, dim: down, tap: more(id) });
  };
  const roomGroups = new Map(rooms.map(r => [r.id, { name: r.name, rows: roomRows(r) }]));
  const addedByKind = new Map(), unassigned = [];
  for (const state of added) {
    const entry = p.hass.entities?.[state.entity_id];
    const area = entry?.area_id || p.hass.devices?.[entry?.device_id]?.area_id;
    const areaName = p.hass.areas?.[area]?.name;
    if (group === "kind") {
      const kind = addedSensorKind(state);
      if (!addedByKind.has(kind)) addedByKind.set(kind, []);
      addedByKind.get(kind).push(addedRow(state, area, true));
    } else if (roomGroups.has(area) || areaName) {
      if (!roomGroups.has(area)) roomGroups.set(area, { name: areaName, rows: [] });
      roomGroups.get(area).rows.push(addedRow(state, area));
    } else unassigned.push(addedRow(state));
  }
  const total = [...roomGroups.values()].reduce((n, r) => n + r.rows.length, 0) + (group === "kind" ? added.length : unassigned.length);
  const lowB = batteries.filter(b => b.v <= low);
  const attention = [
    ...(filter === "all" || filter === "update" ? updates.map(u => row(u.id, { icon: u.kind === t("Firmware") ? "mdi:chip" : "mdi:update", svg: "update", name: u.title, sub: `${u.busy ? t("Bezig…") : `${u.from || "?"} → ${u.to || "?"}`}${u.canInstall ? " · " + t("tik = installeren") : ""}`, pill: t("Update"), on: true, tap: () => installUpdate(p, u) })) : []),
    ...(filter === "all" || filter === "battery" ? (filter === "battery" ? batteries : lowB).map(({ e, r, v }) => R.batt(e, r, v, true)) : []),
    ...(filter === "all" || filter === "offline" ? off ? off.rows : offline.map(({ e, r }) => row(e.id, { icon: "mdi:lan-disconnect", svg: "network_off", name: name(p.hass, e), sub: `${r.name} · ${t("sinds {t}", { t: relTime(e.state?.last_changed) })}`, pill: t("Offline"), dim: true, tap: more(e.id) })) : []),
  ];
  const kinds = [
    ["temp", t("Temperatuur"), r => r.ents.temp.map(e => R.temp(e, r, true))],
    ["hum", t("Luchtvochtigheid"), r => r.ents.hum.map(e => R.hum(e, r, true))],
    ["openings", t("Deuren & ramen"), r => [...r.ents.doors.map(e => R.door(e, r, true, "door")), ...r.ents.windows.map(e => R.door(e, r, true, "window"))]],
    ["motion", t("Beweging"), r => r.ents.motion.map(e => R.motion(e, r, true))],
    ["air", t("Luchtkwaliteit")],
    ["energy", t("Energie")],
    ["battery", t("Batterijen"), r => r.ents.battery.filter(e => num(e.state?.state) != null).map(e => R.batt(e, r, num(e.state.state), true))],
    ["updates", t("Updates")],
    ["status", t("Status")],
    ["other", t("Overig"), r => [...r.ents.other, ...r.ents.details].map(e => R.other(e, r, true))],
  ];
  const byRoom = group === "room" && filter === "all" ? [
    ...[...roomGroups.values()].map(({ name, rows }) => block(name, rows, tn(rows.length, "{n} sensor", "{n} sensoren"))),
    block(t("Zonder ruimte"), unassigned),
  ] : nothing;
  const byKind = group === "kind" && filter === "all" ? kinds.map(([key, title, rows]) =>
    block(title, [...(rows ? rooms.flatMap(rows) : []), ...(addedByKind.get(key) || [])])
  ) : nothing;
  const hiddenRows = pick && filter === "all" ? [...hidden].filter(id => !rendered.has(id)).map(id => row(id, {
    icon: "mdi:radar", svg: "radar", name: p.hass.states[id]?.attributes.friendly_name || id,
  })) : [];
  const pills = [["all", t("Alles"), "mdi:radar", "radar", null], ["battery", lowB.length === 1 ? t("batterij") : t("batterijen"), "mdi:battery", "battery", lowB.length], ["offline", t("onbereikbaar"), "mdi:lan-disconnect", "network_off", off ? off.devices : offline.length], ["update", updates.length === 1 ? t("update") : t("updates"), "mdi:update", "update", updates.length]];
  return { sub: [tn(total, "{n} sensor", "{n} sensoren") + (added.length ? "" : " " + tn(rooms.length, "in {n} ruimte", "in {n} ruimtes")), tn(lowB.length, "{n} batterij laag", "{n} batterijen laag"), t("{n} onbereikbaar", { n: off ? off.devices : offline.length }), updates.length ? tn(updates.length, "{n} update", "{n} updates") : ""].filter(Boolean).join(" · "),
    head: html`<div class="ppills">${pills.map(([k, l, icon, svg, n]) => html`<button class=${classMap({ on: filter === k })} @click=${() => { p.sensFilter = k; }}>${ico(icon, svg)}${n != null ? `${n} ${l}` : l}</button>`)}</div>`,
    tools: html`${canPick ? html`<div class="seg pseg sensor-pick-toggle"><button class=${pick ? "on" : ""} @click=${() => setPicking({ sensorPick: !pick })}>${pick ? t("Klaar") : t("Kiezen")}</button></div>` : nothing}<div class="seg pseg"><button class=${group === "room" ? "on" : ""} @click=${() => { p.sensGroup = "room"; }}>${t("Per ruimte")}</button><button class=${group === "kind" ? "on" : ""} @click=${() => { p.sensGroup = "kind"; }}>${t("Per soort")}</button></div>`,
    body: html`
      ${pick ? html`<div class="secpick"><ha-icon icon="mdi:eye-outline"></ha-icon><span>${t("Tik op een sensor om die te verbergen of weer te tonen.")}</span><b>${t("{n} verborgen", { n: hidden.size })}</b></div>` : nothing}
      <div class="sblks">
        ${block(t("Aandacht"), attention, `${attention.length}`)}
        ${filter === "all" ? (group === "room" ? byRoom : byKind) : nothing}
        ${block(t("Verborgen"), hiddenRows)}
      </div>` };
}

/* ---------- security: the alarm, cameras, doors & windows, locks and motion on one page (was the camera page, #179).
   "Kiezen" switches to picking: tap a camera or sensor to leave it off the page (config.security.hide) ---------- */
export const ALARM_MODES = () => [["alarm_disarm", "disarmed", t("Uit"), 0], ["alarm_arm_home", "armed_home", t("Thuis"), 1], ["alarm_arm_away", "armed_away", t("Weg"), 2], ["alarm_arm_night", "armed_night", t("Nacht"), 4]];
export const ALARM_STATE = () => ({ disarmed: t("Uit"), armed_home: t("Thuis"), armed_away: t("Weg"), armed_night: t("Nacht"), triggered: t("Alarm!"), arming: t("Inschakelen…"), pending: t("Inschakelen…") });
function security(p) {
  const h = p.home, hass = p.hass, alarm = h.alarm, pick = !!p.pageFilter?.secPick, hide = new Set(p.config.security?.hide || []);
  const toggleHide = id => { const next = hide.has(id) ? [...hide].filter(x => x !== id) : [...hide, id]; p.saveUser({ security: { ...(p.userConfig?.security || {}), hide: next.length ? next : undefined } }); };
  const shown = id => pick || !hide.has(id), tap = (id, go) => pick ? () => toggleHide(id) : go, off = id => pick && hide.has(id);
  const inRoom = id => p.rooms.find(r => r.ents.all.some(e => e.id === id));
  const cams = Object.values(hass.states).filter(s => domain(s.entity_id) === "camera" && shown(s.entity_id));
  const openings = [...h.doors.map(e => ({ e, kind: "door" })), ...h.windows.map(e => ({ e, kind: "window" }))].filter(x => shown(x.e.id)).sort((a, b) => isOn(b.e.state) - isOn(a.e.state));
  const locks = p.rooms.flatMap(r => r.ents.locks.map(e => ({ e, r }))).filter(x => shown(x.e.id)), motion = p.rooms.flatMap(r => r.ents.motion.map(e => ({ e, r }))).filter(x => shown(x.e.id));
  const live = x => !hide.has(x.e.id);
  const open = openings.filter(x => live(x) && isOn(x.e.state)), unlocked = locks.filter(x => live(x) && x.e.state?.state !== "locked"), moving = motion.filter(x => live(x) && isOn(x.e.state));
  // while choosing, every camera and row says plainly whether it is on the page (eye + Visible / Hidden); a tap flips it
  const eyeTxt = id => html`<ha-icon icon=${hide.has(id) ? "mdi:eye-off-outline" : "mdi:eye-outline"}></ha-icon>${hide.has(id) ? t("Verborgen") : t("Zichtbaar")}`;
  // how often it went on (opened, saw motion) in the last 24 hours: 12 bars of two hours, oldest left, and the total
  const hitBar = e => {
    const hh = p.lightHist?.[e.id]; p.loadLightHist(e.id); if (!hh?.hits) return html`<div class="sechits"></div>`;
    const g = Array.from({ length: 12 }, (_, i) => hh.hits[2 * i] + hh.hits[2 * i + 1]), mx = Math.max(1, ...g);
    return html`<div class="sechits" title=${t("{n}× in 24 uur", { n: hh.count })}><span>${g.map(v => html`<i class=${classMap({ on: v > 0 })} style="height:${v ? Math.max(25, v / mx * 100) : 10}%"></i>`)}</span><b>${hh.count}×</b></div>`;
  };

  // alarm: the modes it supports (supported_features: 1 home, 2 away, 4 night); a code opens the keypad in the security popup
  const needsCode = svc => !!alarm?.attributes.code_format && (svc === "alarm_disarm" || alarm.attributes.code_arm_required !== false);
  const arm = svc => needsCode(svc) ? p.openPopup({ type: "security", entity: alarm.entity_id, pending: svc, code: "" }) : p.call("alarm_control_panel", svc, { entity_id: alarm.entity_id });
  const feats = alarm?.attributes.supported_features ?? 7, modes = ALARM_MODES().filter(([, , , bit]) => !bit || feats & bit);
  const alarmTxt = alarm ? ALARM_STATE()[alarm.state] || alarm.state : "";
  const statusOnly = alarmStatusOnly(p, alarm?.entity_id);
  const armed = alarm && !["disarmed", "unavailable", "unknown"].includes(alarm.state);
  // HaCasa's own popups (with history, battery, lock buttons), the room passed along for the title
  const sensorPop = (e, r, kind) => () => p.openPopup({ type: "sensor", e, kind, room: r });

  // the alarm panel at the top: the state big, the modes as large buttons; without an alarm, the overall state
  const hero = html`<div class=${classMap({ sechero: true, armed, alert: alarm?.state === "triggered" })}>
    <div class="sechst" @click=${() => p.openPopup({ type: "security" })}>
      <em>${alarm ? t("Alarm") : t("Beveiliging")}</em>
      <b>${alarm ? alarmTxt : open.length ? t("{n} open", { n: open.length }) : t("Veilig")}</b>
      <small>${alarm ? (alarm.attributes.changed_by ? t("door {by}, {t}", { by: alarm.attributes.changed_by, t: relTime(alarm.last_changed) }) : relTime(alarm.last_changed)) : [open.length ? tn(open.length, "{n} deur of raam open", "{n} deuren of ramen open") : t("alles dicht"), unlocked.length ? tn(unlocked.length, "{n} slot open", "{n} sloten open") : null].filter(Boolean).join(" · ")}</small>
    </div>
    ${statusOnly ? html`<small>${t("Alleen status")}</small>` : alarm ? html`<div class="secmodes">${modes.map(([svc, st, l]) => html`<button class=${classMap({ on: alarm.state === st })} @click=${() => arm(svc)}>${l}</button>`)}</div>` : nothing}
  </div>`;

  const kpis = [
    openings.length ? kpi({ icon: "mdi:door", svg: "door", em: t("Deuren & ramen"), v: open.length, unit: ` / ${openings.filter(live).length}`, n: open.length ? `${name(hass, open[0].e)} ${t("open")}${open.length > 1 ? ` +${open.length - 1}` : ""}` : t("alles dicht"), on: open.length > 0, tap: () => p.openPopup({ type: "doors" }) }) : null,
    locks.length ? kpi({ icon: "mdi:lock", svg: unlocked.length ? "lock_open" : "lock", em: t("Sloten"), v: locks.filter(live).length - unlocked.length, unit: ` / ${locks.filter(live).length}`, n: unlocked.length ? `${label(p, unlocked[0].e)} ${t("niet op slot")}` : t("alles op slot"), on: unlocked.length > 0, tap: () => { const x = unlocked[0] || locks[0]; p.openPopup({ type: "lock", e: x.e, room: x.r }); } }) : null,
    motion.length ? kpi({ icon: "mdi:motion-sensor", svg: "motion", em: t("Beweging"), v: moving.length, unit: ` / ${motion.filter(live).length}`, n: moving.length ? [...new Set(moving.map(x => x.r.name))].join(", ") : t("nergens beweging"), tap: () => { const x = moving[0] || [...motion].sort((a, b) => new Date(b.e.state?.last_changed || 0) - new Date(a.e.state?.last_changed || 0))[0]; sensorPop(x.e, x.r, "motion")(); } }) : null,
  ].filter(Boolean);

  const camCard = s => {
    const pic = s.attributes.entity_picture || null; // <hcn-cam-snap> refreshes every 10 s without flicker
    const roomName = inRoom(s.entity_id)?.name || "";
    return html`<div class=${classMap({ card: true, cam: true, unavailable: unavailable(s), secoff: off(s.entity_id) })}
        ${pressDir(p, { tap: tap(s.entity_id, () => p.openPopup({ type: "camera", s })), hold: pick ? null : () => p.moreInfo(s.entity_id) })}>
      ${pic ? html`<hcn-cam-snap .src=${pic} .stream=${camStream(s)} .live=${!!cardCfg(p, s.entity_id).live} .paused=${!!p.idle}></hcn-cam-snap>` : nothing}
      <div class="n">${s.attributes.friendly_name || s.entity_id}</div>
      <div class="s">${unavailable(s) ? t("Onbereikbaar") : s.state === "recording" ? t("Neemt op") : s.state === "streaming" ? t("Live") : roomName || t("Inactief")}</div>
      ${!pic ? html`<div class="i">${ico("mdi:cctv")}</div>` : nothing}
      ${pick ? html`<span class=${classMap({ seceye: true, on: !hide.has(s.entity_id) })}>${eyeTxt(s.entity_id)}</span>` : nothing}
    </div>`;
  };
  const since = e => relTime(e.state?.last_changed);
  const rowOpen = ({ e, kind }) => srow({ icon: kind === "window" ? (isOn(e.state) ? "mdi:window-open-variant" : "mdi:window-closed-variant") : isOn(e.state) ? "mdi:door-open" : "mdi:door", svg: kind === "window" ? (isOn(e.state) ? "window_open" : "window") : "door", name: label(p, e), sub: `${e.room?.name || ""} · ${isOn(e.state) ? t("open sinds {t}", { t: since(e) }) : t("dicht sinds {t}", { t: since(e) })}`, tr: pick ? nothing : hitBar(e), pill: pick ? eyeTxt(e.id) : unavailable(e.state) ? t("Onbereikbaar") : isOn(e.state) ? t("Open") : t("Dicht"), on: pick ? !hide.has(e.id) : isOn(e.state), dim: unavailable(e.state) || off(e.id), tap: tap(e.id, sensorPop(e, e.room, kind)) });
  const rowLock = ({ e, r }) => { const locked = e.state?.state === "locked"; return srow({ icon: locked ? "mdi:lock" : "mdi:lock-open-variant", svg: locked ? "lock" : "lock_open", name: label(p, e), sub: `${r.name} · ${since(e)}`, pill: pick ? eyeTxt(e.id) : unavailable(e.state) ? t("Onbereikbaar") : locked ? t("Op slot") : t("Open"), on: pick ? !hide.has(e.id) : !locked, dim: unavailable(e.state) || off(e.id), tap: tap(e.id, () => p.openPopup({ type: "lock", e, room: r })) }); };
  const rowMotion = ({ e, r }) => srow({ icon: "mdi:motion-sensor", svg: "motion", name: label(p, e), sub: `${r.name} · ${isOn(e.state) ? t("beweging nu") : t("laatst {t}", { t: since(e) })}`, tr: pick ? nothing : hitBar(e), pill: pick ? eyeTxt(e.id) : isOn(e.state) ? t("Nu") : t("Rustig"), on: pick ? !hide.has(e.id) : isOn(e.state), dim: unavailable(e.state) || off(e.id), tap: tap(e.id, sensorPop(e, r, "motion")) });

  const nothingHere = !alarm && !cams.length && !openings.length && !locks.length && !motion.length;
  const sub = [alarm ? `${t("Alarm")} ${alarmTxt.toLowerCase()}` : null, open.length ? tn(open.length, "{n} deur of raam open", "{n} deuren of ramen open") : openings.length ? t("alles dicht") : null, unlocked.length ? tn(unlocked.length, "{n} slot open", "{n} sloten open") : null, cams.length ? tn(cams.length, "{n} camera", "{n} camera's") : null].filter(Boolean).join(" · ");
  return {
    sub: nothingHere ? t("Geen alarm, camera's of sensoren gevonden") : [sub, hide.size && !pick ? t("{n} verborgen", { n: hide.size }) : ""].filter(Boolean).join(" · "),
    tools: html`<div class="seg pseg"><button class=${pick ? "on" : ""} @click=${() => { p.pageFilter = { ...(p.pageFilter || {}), secPick: !pick }; }}>${pick ? t("Klaar") : t("Kiezen")}</button></div>`,
    body: html`
      ${pick ? html`<div class="secpick"><ha-icon icon="mdi:eye-outline"></ha-icon><span>${t("Tik op een camera of sensor om hem te verbergen of weer te tonen.")}</span><b>${t("{n} verborgen", { n: hide.size })}</b></div>` : nothing}
      <div class="secw">
        <div class="secmain">
          ${hero}
          ${kpis.length ? html`<div class="kpis">${kpis}</div>` : nothing}
          ${cams.length ? html`<section class="sec"><h3>${t("Camera's")}<b>${tn(cams.length, "{n} camera", "{n} camera's")}</b></h3><div class="cgrid seccams">${cams.map(camCard)}</div></section>` : nothing}
        </div>
        <div class="secside">
          ${sblock(t("Deuren & ramen"), openings.map(rowOpen), open.length ? t("{n} open", { n: open.length }) : t("alles dicht"))}
          ${sblock(t("Sloten"), locks.map(rowLock), unlocked.length ? tn(unlocked.length, "{n} slot open", "{n} sloten open") : t("alles op slot"))}
          ${sblock(t("Beweging"), motion.map(rowMotion), moving.length ? t("{n} nu", { n: moving.length }) : "")}
        </div>
      </div>` };
}
/** old name of the security page: links, bookmarks and phone shortcuts to it still work */
export const PAGE_ALIAS = { cameras: "beveiliging" };
/** built-in pages live under /<panel>/-/<name> (#147): a room's address is a slug, which never is "-", so a room called
    "Cameras" or "Energie" can't collide with a page any more. The names in the address are English; the Dutch keys
    (which the settings use) and the old addresses without "-" keep working, as long as no room has that name */
export const PAGE_URL = { ...labUrls, automatiseringen: "automations", sensoren: "sensors", energie: "energy", beveiliging: "security", systeem: "system", mediatheek: "media", muziek: "music", fotos: "photos", instellingen: "settings" };
const FROM_URL = Object.fromEntries(Object.entries(PAGE_URL).map(([k, v]) => [v, k]));
/** the page key for a name in an address: English, Dutch or an old alias; null when it is no page */
export const pageKey = name => { const k = FROM_URL[name] || PAGE_ALIAS[name] || name; return PAGES[k] || k === "instellingen" ? k : null; };

export const pageStyles = `
  .srow .ohide{width:32px;height:32px;justify-self:end;display:grid;place-items:center;border:0;border-radius:50%;background:var(--hc-fill-5);color:var(--hc-ink);cursor:pointer;--mdc-icon-size:18px}   /* as .plist .btns button */
  .osub .srow{padding-left:44px;border-top-color:rgba(var(--hc-ink-rgb),.04)}
  .osub .srow .nm small{font-family:ui-monospace,Menlo,monospace;font-size:11px}
  .srow.otoggle{cursor:pointer}
  .srow.err .st{background:color-mix(in srgb, var(--hc-alert) 60%, transparent);color:var(--hc-ink)}
  .srow .tog{width:38px;height:22px;border-radius:999px;background:var(--hc-fill-6);position:relative;justify-self:end;cursor:pointer;flex:none;transition:background .2s}
  .srow .tog::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--hc-ink);opacity:.6;transition:left .2s,opacity .2s}
  .srow.on .tog{background:var(--hc-accent)} .srow.on .tog::after{left:19px;opacity:1;background:var(--hc-ink-inverse)}
  /* KPI tiles above the blocks */
  .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-top:22px}
  .kpi{position:relative;height:124px;border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);box-shadow:var(--hc-highlight);padding:16px 18px;display:grid;grid-template-rows:max-content 1fr max-content;overflow:hidden;cursor:pointer;backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2)}
  .kpi.on{background:var(--hc-accent-soft);border-color:var(--line-on)}
  .kpi .top{display:flex;justify-content:space-between;align-items:center}
  .kpi .top img.ico,.kpi .top ha-icon{width:26px;height:26px;--mdc-icon-size:26px;margin-left:-2px}
  .kpi .top em{font-style:normal;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--fg-2)}
  .kpi .v{align-self:end;font-size:26px;font-weight:600;letter-spacing:-1.2px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .kpi .v small{font-size:13px;font-weight:600;letter-spacing:0;color:var(--fg-3);margin-left:4px}
  .kpi .n{font-size:13px;font-weight:600;color:var(--fg-2);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:76px}
  .kpi .spk{position:absolute;right:16px;bottom:14px;width:70px;height:26px;pointer-events:none}
  .kpi .spk svg{width:100%;height:100%}
  .kpi .bar{position:absolute;left:18px;right:18px;bottom:12px;height:4px;border-radius:2px;background:var(--hc-fill-5)}
  .kpi .bar i{display:block;height:100%;border-radius:2px;background:var(--hc-ink);width:var(--v)}
  .kpi:has(.bar) .n{padding-right:0;margin-bottom:10px}
  /* hourly chart (energy) */
  .chart{border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);padding:18px 20px;margin-top:22px;backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2)}
  .chart h3{font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);display:flex;justify-content:space-between}
  .chart h3 b{font-weight:600;letter-spacing:0;text-transform:none;color:var(--fg-3)}
  .hbwrap{position:relative;height:90px;margin-top:16px}
  .hbars{position:absolute;inset:0;display:flex;align-items:flex-end;gap:4px}
  .hbars i{flex:1;border-radius:3px 3px 0 0;background:var(--hc-fill-7);min-height:3px}
  .hbars i.now{background:var(--hc-ink)}
  .hbars i.sun{background:color-mix(in srgb, color-mix(in srgb, var(--hc-warn) 59%, white) 75%, transparent);min-height:0}
  .bx{display:flex;justify-content:space-between;font-size:10px;letter-spacing:1px;color:var(--fg-3);margin-top:6px}
  .legend{display:flex;gap:16px;margin-top:10px;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--fg-3)}
  .legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}
  .hab{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;flex:none;margin-top:4px}
  .hab ha-icon{--mdc-icon-size:17px}
  .sec{margin-top:26px}
  .sec h3{font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.8;margin:0 0 10px 2px;display:flex;justify-content:space-between}
  .sec h3 b{font-weight:600;letter-spacing:0;text-transform:none;opacity:.7}
  .cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:var(--card-gap)}
  .cgrid .card{width:auto;height:150px}
  .cgrid .card.kpi .s{font-size:calc(30px * var(--hc-value-k,1));font-weight:700;letter-spacing:-1px;opacity:1;margin-top:2px}
  .cgrid .card.cam{height:200px}
  .cgrid .card.secoff,.srow.secoff{opacity:.35}
  .secpick{display:flex;align-items:center;gap:12px;margin-top:18px;padding:12px 18px;border-radius:var(--r);background:var(--hc-accent);color:var(--hc-on-accent);font-size:14px;font-weight:600}
  .secpick ha-icon{--mdc-icon-size:20px;flex:none}
  .secpick span{flex:1;min-width:0}
  .secpick b{flex:none;font-weight:700}
  .cgrid .card.cam .seceye{position:absolute;top:12px;right:12px;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;background:rgba(var(--hc-pane-rgb),.6);color:var(--hc-ink);font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;z-index:1}
  .cgrid .card.cam .seceye.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .cgrid .card.cam .seceye ha-icon{--mdc-icon-size:16px}
  .cgrid .card.cam.secoff{filter:grayscale(1)}
  .srow .st ha-icon{--mdc-icon-size:14px;margin:-1px 5px 0 -2px}
  .sechits{display:flex;align-items:center;gap:8px;justify-self:end}
  .sechits span{display:flex;align-items:flex-end;gap:2px;height:calc(20 * var(--su, 1px));width:calc(66 * var(--su, 1px))}
  .sechits i{flex:1;border-radius:1px;background:var(--hc-fill-6)}
  .sechits i.on{background:var(--hc-ink)}
  .sechits b{min-width:calc(26 * var(--su, 1px));font-size:calc(12 * var(--su, 1px));font-weight:700;color:var(--fg-2);text-align:right}
  /* security page: the alarm, tiles and cameras on the left, the lists on the right; sizes follow the card scale (--u) */
  .secw{--su:var(--u,1px);display:grid;grid-template-columns:minmax(0,1fr) minmax(420px,.62fr);gap:calc(var(--card-gap) * 2);margin-top:22px;align-items:start}
  .secmain{display:flex;flex-direction:column;gap:var(--card-gap);min-width:0}
  .secmain .kpis{margin-top:0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  .secmain .kpi{height:calc(128 * var(--su));padding:calc(18 * var(--su)) calc(20 * var(--su))}
  .secmain .kpi .v{font-size:calc(32 * var(--su))}
  .secmain .kpi .n{font-size:calc(14 * var(--su));padding-right:0}
  .secmain .sec{margin-top:calc(14 * var(--su))}
  .sechero{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);box-shadow:var(--hc-highlight);padding:calc(24 * var(--su)) calc(28 * var(--su));backdrop-filter:blur(var(--hc-blur)) saturate(140%);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(140%)}
  .sechero.armed{background:var(--hc-fill-6);border-color:var(--line-on)}
  .sechero.alert{background:color-mix(in srgb, var(--hc-alert) 45%, transparent);border-color:color-mix(in srgb, var(--hc-alert) 80%, transparent)}
  .sechst{cursor:pointer;min-width:0}
  .sechst em{display:block;font-style:normal;font-size:calc(12 * var(--su));font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2)}
  .sechst b{display:block;font-size:calc(52 * var(--su));font-weight:600;letter-spacing:-2px;line-height:1.05;margin-top:calc(8 * var(--su))}
  .sechst small{display:block;font-size:calc(14 * var(--su));font-weight:600;color:var(--fg-2);margin-top:calc(6 * var(--su))}
  .secmodes{display:flex;gap:6px;flex-wrap:wrap}
  .secmodes button{height:calc(54 * var(--su));min-width:calc(100 * var(--su));padding:0 calc(22 * var(--su));border-radius:999px;border:1px solid var(--line);background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:calc(15 * var(--su));font-weight:700;cursor:pointer}
  .secmodes button:hover{background:var(--hc-fill-6)}
  .secmodes button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .cgrid.seccams{grid-template-columns:repeat(auto-fill,minmax(calc(300 * var(--su)),1fr))}
  .cgrid.seccams .card.cam{height:auto;aspect-ratio:16/9}
  .cgrid.seccams .card.cam .n{font-size:calc(17 * var(--su))}
  .secside{display:flex;flex-direction:column;gap:var(--card-gap)}
  .secside .sblk{margin:0}
  .secside .sblk h3{font-size:calc(12 * var(--su));padding:calc(14 * var(--su)) 22px calc(10 * var(--su))}
  .secside .srow{font-size:calc(15 * var(--su));padding:calc(13 * var(--su)) 22px;grid-template-columns:calc(26 * var(--su)) minmax(0,1fr) max-content max-content}
  .secside .srow img.ico,.secside .srow ha-icon{width:calc(24 * var(--su));height:calc(24 * var(--su));--mdc-icon-size:calc(24 * var(--su))}
  .secside .srow .nm small{font-size:calc(12 * var(--su))}
  .secside .srow .st{height:calc(26 * var(--su));padding:1px calc(11 * var(--su)) 0 calc(12 * var(--su));font-size:calc(11 * var(--su))}
  @media (max-width:1200px){ .secw{grid-template-columns:1fr} }
  @media (max-width:900px){
    .secw{--su:1px;margin-top:16px}
    .sechero{padding:18px 20px;gap:14px}
    .sechst b{font-size:38px}
    .secmodes{width:100%}
    .secmodes button{flex:1;min-width:0;height:46px;padding:0 8px}
    .secmain .kpis{grid-template-columns:1fr 1fr}
    .secmain .kpi{height:110px;padding:12px 14px}
    .secmain .kpi .v{font-size:22px}
    .cgrid.seccams{grid-template-columns:1fr}
    .secside .srow{padding:12px 16px;gap:10px}
    .sechits{gap:5px}
    .sechits span{width:34px;height:16px;gap:1px}
    .sechits b{min-width:0;font-size:11px}
  }
  .cgrid .card.cam hcn-cam-snap{z-index:-1}
  .cgrid .card.cam::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(20,20,20,.75),rgba(20,20,20,0) 60%);pointer-events:none}
  .cgrid .card.cam .n,.cgrid .card.cam .s,.cgrid .card.cam .i{position:relative}
  .popup .stream{display:block;width:100%;max-width:100%;border-radius:var(--r);margin-top:14px;background:rgba(var(--hc-shade-rgb),.3);min-height:200px}
  .popup .camlive{position:relative;overflow:hidden;aspect-ratio:16/9;min-height:0}
  @media (max-width:900px){
    /* the page scrolls in its own area starting just under the top bar, so nothing slides under its buttons */
    .page{position:static;flex:1;min-height:0;overflow:auto;margin-top:calc(76px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 18px);mask-image:linear-gradient(to bottom,transparent 0,#000 18px);padding:48px var(--pad) calc(60px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .phead{flex-direction:column;gap:10px;margin-bottom:0}
    .phead h1{font-size:34px;letter-spacing:-1.6px}
    .peb{font-size:11px;letter-spacing:1.4px}
    .ptools{margin-top:0}
    .sblks{columns:1;margin-top:18px}
    .kpis{grid-template-columns:1fr 1fr;margin-top:16px}
    .kpi{height:110px;padding:12px 14px}
    .kpi .v{font-size:22px}
    .chart{padding:14px}
    .srow{grid-template-columns:22px 1fr 50px max-content;gap:10px;padding:9px 14px;font-size:13px}
    .sblk h3{padding:10px 14px 6px}
    .hab{height:40px;padding:0 14px;font-size:11px;margin-top:2px}
    .sec{margin-top:20px}
    .cgrid{grid-template-columns:1fr 1fr;gap:6px}
    .cgrid .card{height:120px}
    .cgrid .card .n{font-size:calc(14px * var(--hc-title-k,1))}
    .cgrid .card .s{font-size:calc(12px * var(--hc-small-k,1))}
    .cgrid .card.kpi .s{font-size:calc(22px * var(--hc-value-k,1))}
    .cgrid .card.cam{grid-column:1/-1;height:180px}
  }
  .page{position:absolute;inset:calc(142px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) 0 0 0;overflow:auto;padding:16px var(--pad) 60px;scrollbar-width:thin;-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 16px);mask-image:linear-gradient(to bottom,transparent 0,#000 16px)}
  .phead{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;margin-bottom:6px}
  .phead h1{font-size:48px;font-weight:600;letter-spacing:-2.4px;line-height:1;margin-top:8px}
  .peb{font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);display:flex;align-items:center}
  .peb .dt{margin:0 7px}
  .ptools{display:flex;align-items:center;gap:8px;flex:none;margin-top:4px}
  .ptools:has(.sensor-pick-toggle){flex-wrap:wrap}
  .ppills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
  .ppills button{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:36px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--fg-2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .ppills button.on{background:var(--hc-fill-6);color:var(--hc-ink)}
  .ppills button img.ico,.ppills button ha-icon{width:17px;height:17px;--mdc-icon-size:17px}
  .seg.pseg{height:46px;padding:4px;border-radius:999px;background:var(--hc-fill-3);border:1px solid var(--line);display:inline-flex;flex-wrap:nowrap;gap:2px;width:max-content;max-width:100%}
  .seg.pseg button{height:100%;padding:0 14px;border:0;border-radius:999px;background:transparent;color:var(--fg-3);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  .seg.pseg button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .sblks{columns:400px;column-gap:6px;margin-top:26px}
  .sblk{border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);box-shadow:var(--hc-highlight);padding:6px 0;backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2);break-inside:avoid;margin-bottom:6px}
  .sblk h3{display:flex;justify-content:space-between;align-items:center;padding:12px 20px 8px;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2)}
  .sblk h3 b{font-weight:600;letter-spacing:0;text-transform:none;color:var(--fg-3)}
  .srow{display:grid;grid-template-columns:26px 1fr 70px max-content;gap:14px;align-items:center;padding:10px 20px;border-top:1px solid var(--hc-line-soft);font-size:14px;font-weight:600;cursor:pointer}
  .srow:hover{background:var(--hc-fill-1)}
  .srow img.ico,.srow ha-icon{width:22px;height:22px;--mdc-icon-size:22px}
  .srow .nm{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .srow .nm small{display:block;font-size:11px;font-weight:500;color:var(--fg-3);margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .srow .tr{display:flex;align-items:flex-end;gap:2px;height:18px}
  .srow .tr i{flex:1;background:var(--hc-track);border-radius:1px;min-height:2px}
  .srow .tr i.on{background:var(--hc-ink)}
  .srow .val{font-size:15px;font-weight:700;letter-spacing:-.3px;min-width:64px;text-align:right}
  .srow .val small{font-size:11px;font-weight:600;color:var(--fg-3);margin-left:3px}
  .srow .val.dim{color:var(--fg-3)}
  .srow .st{display:inline-flex;align-items:center;justify-content:center;height:22px;padding:1px 8px 0 10px;line-height:1;border-radius:999px;background:var(--hc-fill-4);font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--fg-2)}
  .srow.sensor-pick-row{grid-template-columns:26px minmax(0,1fr) max-content}
  .srow .sensor-pick-eye{border:0;justify-self:end;cursor:pointer;font-family:inherit;white-space:nowrap;--su:var(--u,1px)}
  .srow .sensor-pick-eye ha-icon{width:20px;height:20px;flex:none;--mdc-icon-size:20px;margin:0 6px 0 0}
  .srow.on .st{background:var(--hc-accent);color:var(--hc-on-accent)}
  .srow.dim{color:var(--fg-3)}
  .srow.err .st{background:color-mix(in srgb, var(--hc-alert) 60%, transparent);color:var(--hc-ink)}
  .srow .tog{width:38px;height:22px;border-radius:999px;background:var(--hc-fill-6);position:relative;justify-self:end;cursor:pointer;flex:none;transition:background .2s}
  .srow .tog::after{content:"";position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--hc-ink);opacity:.6;transition:left .2s,opacity .2s}
  .srow.on .tog{background:var(--hc-accent)} .srow.on .tog::after{left:19px;opacity:1;background:var(--hc-ink-inverse)}
  /* KPI tiles above the blocks */
  .kpis{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:6px;margin-top:22px}
  .kpi{position:relative;height:124px;border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);box-shadow:var(--hc-highlight);padding:16px 18px;display:grid;grid-template-rows:max-content 1fr max-content;overflow:hidden;cursor:pointer;backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2)}
  .kpi.on{background:var(--hc-accent-soft);border-color:var(--line-on)}
  .kpi .top{display:flex;justify-content:space-between;align-items:center}
  .kpi .top img.ico,.kpi .top ha-icon{width:26px;height:26px;--mdc-icon-size:26px;margin-left:-2px}
  .kpi .top em{font-style:normal;font-size:10px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--fg-2)}
  .kpi .v{align-self:end;font-size:26px;font-weight:600;letter-spacing:-1.2px;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .kpi .v small{font-size:13px;font-weight:600;letter-spacing:0;color:var(--fg-3);margin-left:4px}
  .kpi .n{font-size:13px;font-weight:600;color:var(--fg-2);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:76px}
  .kpi .spk{position:absolute;right:16px;bottom:14px;width:70px;height:26px;pointer-events:none}
  .kpi .spk svg{width:100%;height:100%}
  .kpi .bar{position:absolute;left:18px;right:18px;bottom:12px;height:4px;border-radius:2px;background:var(--hc-fill-5)}
  .kpi .bar i{display:block;height:100%;border-radius:2px;background:var(--hc-ink);width:var(--v)}
  .kpi:has(.bar) .n{padding-right:0;margin-bottom:10px}
  /* hourly chart (energy) */
  .chart{border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);padding:18px 20px;margin-top:22px;backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2)}
  .chart h3{font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);display:flex;justify-content:space-between}
  .chart h3 b{font-weight:600;letter-spacing:0;text-transform:none;color:var(--fg-3)}
  .hbwrap{position:relative;height:90px;margin-top:16px}
  .hbars{position:absolute;inset:0;display:flex;align-items:flex-end;gap:4px}
  .hbars i{flex:1;border-radius:3px 3px 0 0;background:var(--hc-fill-7);min-height:3px}
  .hbars i.now{background:var(--hc-ink)}
  .hbars i.sun{background:color-mix(in srgb, color-mix(in srgb, var(--hc-warn) 59%, white) 75%, transparent);min-height:0}
  .bx{display:flex;justify-content:space-between;font-size:10px;letter-spacing:1px;color:var(--fg-3);margin-top:6px}
  .legend{display:flex;gap:16px;margin-top:10px;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;color:var(--fg-3)}
  .legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:-1px}
  .hab{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px;font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;cursor:pointer;flex:none;margin-top:4px}
  .hab ha-icon{--mdc-icon-size:17px}
  .sec{margin-top:26px}
  .sec h3{font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.8;margin:0 0 10px 2px;display:flex;justify-content:space-between}
  .sec h3 b{font-weight:600;letter-spacing:0;text-transform:none;opacity:.7}
  .cgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:var(--card-gap)}
  .cgrid .card{width:auto;height:150px}
  .cgrid .card.kpi .s{font-size:calc(30px * var(--hc-value-k,1));font-weight:700;letter-spacing:-1px;opacity:1;margin-top:2px}
  .cgrid .card.cam{height:200px}
  .cgrid .card.secoff,.srow.secoff{opacity:.35}
  .secpick{display:flex;align-items:center;gap:12px;margin-top:18px;padding:12px 18px;border-radius:var(--r);background:var(--hc-accent);color:var(--hc-on-accent);font-size:14px;font-weight:600}
  .secpick ha-icon{--mdc-icon-size:20px;flex:none}
  .secpick span{flex:1;min-width:0}
  .secpick b{flex:none;font-weight:700}
  .cgrid .card.cam .seceye{position:absolute;top:12px;right:12px;display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px;border-radius:999px;background:rgba(var(--hc-pane-rgb),.6);color:var(--hc-ink);font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;z-index:1}
  .cgrid .card.cam .seceye.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .cgrid .card.cam .seceye ha-icon{--mdc-icon-size:16px}
  .cgrid .card.cam.secoff{filter:grayscale(1)}
  .srow .st ha-icon{--mdc-icon-size:14px;margin:-1px 5px 0 -2px}
  .sechits{display:flex;align-items:center;gap:8px;justify-self:end}
  .sechits span{display:flex;align-items:flex-end;gap:2px;height:calc(20 * var(--su, 1px));width:calc(66 * var(--su, 1px))}
  .sechits i{flex:1;border-radius:1px;background:var(--hc-fill-6)}
  .sechits i.on{background:var(--hc-ink)}
  .sechits b{min-width:calc(26 * var(--su, 1px));font-size:calc(12 * var(--su, 1px));font-weight:700;color:var(--fg-2);text-align:right}
  /* security page: the alarm, tiles and cameras on the left, the lists on the right; sizes follow the card scale (--u) */
  .secw{--su:var(--u,1px);display:grid;grid-template-columns:minmax(0,1fr) minmax(420px,.62fr);gap:calc(var(--card-gap) * 2);margin-top:22px;align-items:start}
  .secmain{display:flex;flex-direction:column;gap:var(--card-gap);min-width:0}
  .secmain .kpis{margin-top:0;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
  .secmain .kpi{height:calc(128 * var(--su));padding:calc(18 * var(--su)) calc(20 * var(--su))}
  .secmain .kpi .v{font-size:calc(32 * var(--su))}
  .secmain .kpi .n{font-size:calc(14 * var(--su));padding-right:0}
  .secmain .sec{margin-top:calc(14 * var(--su))}
  .sechero{display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap;border-radius:var(--r);background:var(--hc-fill-2);border:1px solid var(--line);box-shadow:var(--hc-highlight);padding:calc(24 * var(--su)) calc(28 * var(--su));backdrop-filter:blur(var(--hc-blur)) saturate(140%);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(140%)}
  .sechero.armed{background:var(--hc-fill-6);border-color:var(--line-on)}
  .sechero.alert{background:color-mix(in srgb, var(--hc-alert) 45%, transparent);border-color:color-mix(in srgb, var(--hc-alert) 80%, transparent)}
  .sechst{cursor:pointer;min-width:0}
  .sechst em{display:block;font-style:normal;font-size:calc(12 * var(--su));font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2)}
  .sechst b{display:block;font-size:calc(52 * var(--su));font-weight:600;letter-spacing:-2px;line-height:1.05;margin-top:calc(8 * var(--su))}
  .sechst small{display:block;font-size:calc(14 * var(--su));font-weight:600;color:var(--fg-2);margin-top:calc(6 * var(--su))}
  .secmodes{display:flex;gap:6px;flex-wrap:wrap}
  .secmodes button{height:calc(54 * var(--su));min-width:calc(100 * var(--su));padding:0 calc(22 * var(--su));border-radius:999px;border:1px solid var(--line);background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:calc(15 * var(--su));font-weight:700;cursor:pointer}
  .secmodes button:hover{background:var(--hc-fill-6)}
  .secmodes button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .cgrid.seccams{grid-template-columns:repeat(auto-fill,minmax(calc(300 * var(--su)),1fr))}
  .cgrid.seccams .card.cam{height:auto;aspect-ratio:16/9}
  .cgrid.seccams .card.cam .n{font-size:calc(17 * var(--su))}
  .secside{display:flex;flex-direction:column;gap:var(--card-gap)}
  .secside .sblk{margin:0}
  .secside .sblk h3{font-size:calc(12 * var(--su));padding:calc(14 * var(--su)) 22px calc(10 * var(--su))}
  .secside .srow{font-size:calc(15 * var(--su));padding:calc(13 * var(--su)) 22px;grid-template-columns:calc(26 * var(--su)) minmax(0,1fr) max-content max-content}
  .secside .srow img.ico,.secside .srow ha-icon{width:calc(24 * var(--su));height:calc(24 * var(--su));--mdc-icon-size:calc(24 * var(--su))}
  .secside .srow .nm small{font-size:calc(12 * var(--su))}
  .secside .srow .st,.srow .sensor-pick-eye{height:calc(26 * var(--su));padding:1px calc(11 * var(--su)) 0 calc(12 * var(--su));font-size:calc(11 * var(--su))}
  @media (max-width:1200px){ .secw{grid-template-columns:1fr} }
  @media (max-width:900px){
    .secw{--su:1px;margin-top:16px}
    .sechero{padding:18px 20px;gap:14px}
    .sechst b{font-size:38px}
    .secmodes{width:100%}
    .secmodes button{flex:1;min-width:0;height:46px;padding:0 8px}
    .secmain .kpis{grid-template-columns:1fr 1fr}
    .secmain .kpi{height:110px;padding:12px 14px}
    .secmain .kpi .v{font-size:22px}
    .cgrid.seccams{grid-template-columns:1fr}
    .secside .srow{padding:12px 16px;gap:10px}
    .sechits{gap:5px}
    .sechits span{width:34px;height:16px;gap:1px}
    .sechits b{min-width:0;font-size:11px}
  }
  .cgrid .card.cam hcn-cam-snap{z-index:-1}
  .cgrid .card.cam::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(20,20,20,.75),rgba(20,20,20,0) 60%);pointer-events:none}
  .cgrid .card.cam .n,.cgrid .card.cam .s,.cgrid .card.cam .i{position:relative}
  .popup .stream{display:block;width:100%;max-width:100%;border-radius:var(--r);margin-top:14px;background:rgba(var(--hc-shade-rgb),.3);min-height:200px}
  .popup .camlive{position:relative;overflow:hidden;aspect-ratio:16/9;min-height:0}
  @media (max-width:900px){
    /* the page scrolls in its own area starting just under the top bar, so nothing slides under its buttons */
    .page{position:static;flex:1;min-height:0;overflow:auto;margin-top:calc(76px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));-webkit-mask-image:linear-gradient(to bottom,transparent 0,#000 18px);mask-image:linear-gradient(to bottom,transparent 0,#000 18px);padding:48px var(--pad) calc(60px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .phead{flex-direction:column;gap:10px;margin-bottom:0}
    .phead h1{font-size:34px;letter-spacing:-1.6px}
    .peb{font-size:11px;letter-spacing:1.4px}
    .ptools{margin-top:0}
    .sblks{columns:1;margin-top:18px}
    .kpis{grid-template-columns:1fr 1fr;margin-top:16px}
    .kpi{height:110px;padding:12px 14px}
    .kpi .v{font-size:22px}
    .chart{padding:14px}
    .srow{grid-template-columns:22px 1fr 50px max-content;gap:10px;padding:9px 14px;font-size:13px}
    .sblk h3{padding:10px 14px 6px}
    .hab{height:40px;padding:0 14px;font-size:11px;margin-top:2px}
    .sec{margin-top:20px}
    .cgrid{grid-template-columns:1fr 1fr;gap:6px}
    .cgrid .card{height:120px}
    .cgrid .card .n{font-size:calc(14px * var(--hc-title-k,1))}
    .cgrid .card .s{font-size:calc(12px * var(--hc-small-k,1))}
    .cgrid .card.kpi .s{font-size:calc(22px * var(--hc-value-k,1))}
    .cgrid .card.cam{grid-column:1/-1;height:180px}
  }
`;
