// Unsaved settings: what "3 changes" actually are, each with its own revert, and a draft that survives a reload.
// The list compares the draft with the saved settings leaf by leaf (a list counts as one value, like the counter in
// settings.js). The draft is kept in localStorage per user while it differs from what is saved; after a reload the
// panel offers it back instead of applying it, and Cancel, Done/Save or leaving the settings forget it.
import { html, nothing } from "lit";
import { t, locale } from "./i18n.js";
import { PAGES } from "./pages.js";
import { CATEGORIES } from "./settings.js";
import { relTime } from "./util.js";
import { loadedPersonal, leaves, onto } from "./profiles.js";
import { jhAccounts } from "./integrations/medialib.js";

const isObj = x => x && typeof x === "object" && !Array.isArray(x);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** every changed setting as { path: [keys], from, to }; lists and values are leaves */
export function diffList(a, b, path = [], out = []) {
  if (isObj(a) && isObj(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) diffList(a[k], b[k], [...path, k], out); return out; }
  if (isObj(a) !== isObj(b) && (a === undefined || b === undefined) && (isObj(a) || isObj(b))) {   // a whole block added or taken away: its leaves
    const o = isObj(a) ? a : b; for (const k of Object.keys(o)) diffList(isObj(a) ? a[k] : undefined, isObj(b) ? b[k] : undefined, [...path, k], out); return out;
  }
  if (!same(a, b)) out.push({ path, to: a, from: b });
  return out;
}

/* ---------- labels: the settings' own words where there is one, else the key in words ("lowBattery" → "low battery") ---------- */
const LABELS = () => ({
  theme: t("Thema"), themeCss: t("Eigen thema"), themeKeep: t("Bewaard thema"), themeMode: t("Kleurmodus"), language: t("Taal"), font: t("Lettertype"), title: t("Titel"), rooms: t("Kamers"),
  pages: t("Pagina's"), cards: t("Kaarten"), home: t("Startpagina"), topbar: t("Bovenbalk"), wxStyle: t("Weerstijl"), wxBack: t("Weerachtergrond"), wxSky: t("Weerlucht"), wxIcon: t("Weericonen"), timeFormat: t("Tijdnotatie"),
  modes: t("Modi"), photos: t("Foto's"), music: t("Muziek"), media: t("Media"), jellyfin: t("Jellyfin-account"), planes: t("Vliegtuigen"), perfMode: t("Prestatiemodus"), looks: t("Uiterlijk per apparaat"), tablet: t("Tablets"), computer: t("Computers"), dyn: t("Dynamisch"),
  fest: t("Feestdagen en seizoenen"), groups: t("Groepen"), graphs: t("Grafieken"), attention: t("Aandacht"), roomImage: t("Standaardachtergrond"), pageBg: t("Standaardachtergrond"), homeImage: t("Foto startpagina"), imageNight: t("Nachtfoto"), nightBy: t("Wisselen bij"), times: t("Per tijdstip"), bgMode: t("Soort achtergrond"), bgBlur: t("Foto vervagen"), noMotion: t("Beweging"),
  devices: t("Apparaten"), pills: t("Statuspillen"), more: t("Meer-menu"), pageModes: t("Extra pagina's"), navMode: t("Navigatie"), phoneNav: t("Telefoon"),
  image: t("Achtergrond"), greeting: t("Begroeting"), lowBattery: t("Batterij bijna leeg"), weather: t("Weer"), situations: t("Situaties"), reflect: t("Reflectie"), cardRows: t("Kaartrijen"), sideMargin: t("Zijmarges"),
  templates: t("Templatekaarten"), idleMinutes: t("Schermbeveiliging"), saver: t("Schermbeveiliging"), after: t("Starten na"), wake: t("Wakker worden"), night: t("Nacht"), overlay: t("Over elke modus"), schedule: t("Schema"), hidden: t("Verborgen kaarten"), order: t("Volgorde"), dim: t("Helderheid"),
  bgPos: t("Uitsnede"), bgMove: t("Bewegende achtergrond"), wash: t("Overlay"), washColor: t("Kleur van de overlay"), washA: t("Dekking van de overlay"), lines: t("Eigen regels"), add: t("Toegevoegde kaarten"), keep: t("Toegevoegde kaarten"), ticker: t("Meldingenregel"),
  widgets: t("Widget"), mediaViz: t("Muziek visualiseren"), idleMilk: t("Bij muziek: MilkDrop"), wxMobile: t("Widget op telefoon"), list: t("Op deze pagina"), auto: t("Vanzelf de juiste"), where: t("Vanzelf op"), phone: t("Ook op telefoons"),
  hideWarn: t("Weerwaarschuwing"), hideUv: t("UV-index"), hideAqi: t("Luchtkwaliteit buiten"),
  energy: t("Energie"), calendars: t("Agenda's"), waste: t("Afval"), quick: t("Snelle acties"), doorbell: t("Deurbel / camera-popup"),
});
const words = k => { const s = String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
const label = k => LABELS()[k] || words(k);
const pageLabel = (p, k) => k === "home" ? t("Startpagina") : (PAGES[k] && t(PAGES[k].label)) || p.hass?.areas?.[k]?.name || p.rooms?.find(r => r.id === k)?.name || k;
const entName = (p, id) => p.hass?.states?.[id]?.attributes?.friendly_name || id;

/** where a setting lives in Settings: its section (tab), the group in it (to open and flash) and, for a page, the page */
const LOOK = { theme: "Uiterlijk", themeCss: "Uiterlijk", themeKeep: "Uiterlijk", themeMode: "Uiterlijk", font: "Uiterlijk", reflect: "Uiterlijk", perfMode: "Uiterlijk", noMotion: "Uiterlijk", looks: "Uiterlijk", pageWeather: "Uiterlijk", cardRows: "Uiterlijk", sideMargin: "Uiterlijk", title: "Uiterlijk",
  language: "Taal en tijd", timeFormat: "Taal en tijd", topbar: "Bovenbalk", navMode: "Bovenbalk", navExpand: "Bovenbalk", maxRooms: "Bovenbalk", rooms: "Bovenbalk",
  phoneNav: "Op telefoon", bottomTabs: "Op telefoon" };
const SAVER = { after: "Wanneer", where: "Wanneer", busy: "Wanneer", modes: "Wat er te zien is", how: "Wat er te zien is", mode: "Wat er te zien is", every: "Wat er te zien is", shuffle: "Wat er te zien is", schedule: "Wat er te zien is", overlay: "Over elke modus", wake: "Wakker worden", night: "Nacht" };
const HOME = { attention: "Aandacht", lowBattery: "Aandacht", quick: "Snelle acties", tickerCalendars: "Regel onder de begroeting", energy: ["conn", "Energie"], calendars: ["conn", "Agenda's"], waste: ["conn", "Afval"],
  doorbell: ["dev", "Deurbel / camera-popup"], bannerSensors: ["dev", "Bewegingsbalk"], nowPlaying: ["look", "Zwevende mediaspeler"] };
function whereOf(path) {
  const [a, b] = path;
  if (a === "pages") return { tab: "rooms", page: b };
  if (a === "idleMinutes") return { tab: "saver", grp: "Wanneer" };
  if (a === "saver") return { tab: "saver", grp: SAVER[b] };
  if (a === "fest") return { tab: "fest" };
  if (a in LOOK) return { tab: "look", grp: LOOK[a] };
  if (a === "more") return { tab: "rooms", grp: "Meer-menu" };
  if (a === "pageModes" || a === "media" && b === "off") return { tab: "rooms", grp: "Extra pagina's" };
  if (a === "roomImage" || a === "pageBg") return { tab: "rooms", grp: "Standaardachtergrond" };
  if (a === "homeImage") return { tab: "rooms", page: "home" };
  if (["situations", "situationEntity", "nightDim", "leavingArm", "leavingDoor"].includes(a)) return { tab: "home", grp: "Situatie" };
  if (a === "home") { const h = HOME[b]; return Array.isArray(h) ? { tab: h[0], grp: h[1] } : { tab: "home", grp: h || "Kop, titel en foto" }; }
  if (a === "dyn" || a === "devices") return { tab: "dyn" };
  if (a === "modes") return { tab: "dev", grp: "Modi" };
  if (a === "noPresets" || a === "defaults") return { tab: "dev", grp: "Kaartstandaarden" };
  if (a === "mediaIdleImage") return { tab: "dev", grp: "Mediakaarten" };
  if (a === "jellyfin") return { tab: "rooms", grp: "Jellyfin-account" };
  if (a === "media") return { tab: "conn", grp: "Mediatheek" };
  if (a === "music") return { tab: "conn", grp: "Muziek" };
  if (a === "photos") return { tab: "conn", grp: "Foto's" };
  if (a === "cards") return { tab: "cards", grp: "Gewijzigde kaarten" };
  if (a === "wxStyle" || a === "wxBack" || a === "wxSky" || a === "wxIcon") return { tab: "cards", grp: "Kaarten van het paneel" };
  if (a === "templates") return { tab: "cards", grp: "Templatekaarten" };
  if (a === "groups" || a === "graphs") return { tab: "cards" };
  return { tab: "look" };
}
/** the name of the changed setting inside its group: "Title", "Kitchen lamp › Icon" */
function whatOf(p, path) {
  const rest = path[0] === "pages" ? path.slice(2) : path[0] === "home" && path.length > 1 ? path.slice(1) : path;
  return rest.map((k, i) => (rest[i - 1] === "cards" || rest[i - 1] === "attention" || path[0] === "cards" && i === 1) ? entName(p, k) : label(k)).join(" › ") || label(path[path.length - 1]);
}
/** a value in a few words: on/off, the text, entity names, "3 items", "default" for nothing */
function shown(p, v) {
  if (v === undefined || v === null || v === "") return t("standaard");
  if (v === true || v === "on") return t("aan");
  if (v === false || v === "off") return t("uit");
  if (typeof v === "number") return v.toLocaleString(locale());
  const short = s => s.length > 34 ? s.slice(0, 32) + "…" : s;
  if (typeof v === "string" && /^\s*\/\*\s*HaCasa theme/i.test(v)) return short(v.match(/^\s*name:\s*(.+?)\s*$/im)?.[1] || t("Mijn thema"));   // a theme file: its name
  const acc = typeof v === "string" && jhAccounts(p).find(a => a.id === v); if (acc) return short(acc.name);
  if (typeof v === "string") { if (p.hass?.states?.[v]) return short(entName(p, v)); if (v.startsWith("hacasa:")) return short(v.slice(7)); return short(v.startsWith("media-source://") || v.startsWith("/") ? decodeURIComponent(v.split("/").pop()) : v); }
  if (Array.isArray(v)) { if (!v.length) return t("leeg"); const s = v.every(x => typeof x === "string") ? v.map(x => p.hass?.states?.[x] ? entName(p, x) : x).join(", ") : ""; return s && s.length <= 34 ? s : t("{n} items", { n: v.length }); }
  return t("{n} instellingen", { n: Object.keys(v).length });
}
/** the draft with one setting set back to what is saved (a copy along the path; a key that wasn't saved goes) */
function revertAt(d, path, from) {
  const [k, ...rest] = path, o = { ...(isObj(d) ? d : {}) };
  if (!rest.length) { if (from === undefined) delete o[k]; else o[k] = structuredClone(from); return o; }
  o[k] = revertAt(o[k], rest, from);
  return o;
}
/** the changes grouped by where they live: [{ id, icon, title, sub, go(), items }] in the order of the Settings sections */
function grouped(p, list) {
  const cats = CATEGORIES(), out = new Map();
  for (const c of list) {
    const w = whereOf(c.path), cat = cats.find(x => x.id === w.tab) || cats[0];
    const id = w.page ? "page:" + w.page : w.tab + "|" + (w.grp || "");
    if (!out.has(id)) out.set(id, { id, order: (cat.in ? cats.findIndex(x => x.id === cat.in) + .5 : cats.indexOf(cat)) + (w.page ? .5 : 0), icon: w.page ? "mdi:file-document-outline" : cat.icon,
      title: w.page ? pageLabel(p, w.page) : cat.label, sub: w.page ? t("Pagina-instellingen") : w.grp ? t(w.grp) : "", w, items: [] });
    out.get(id).items.push(c);
  }
  return [...out.values()].sort((a, b) => a.order - b.order);
}
/** open the place in Settings where a change was made */
function goTo(p, w) {
  p.chgOpen = false; p.sq = ""; p.sopen = true; p.sadd = null;
  if (w.tab === "fest") p._festFrom = null;
  if (w.page) { p.spage = { type: "page", key: w.page }; }
  else { p.spage = null; p.stab = w.tab; if (w.grp) p._sflash = t(w.grp); }
  p.requestUpdate();
}

/** the "n changes" button (same size as the other buttons in the bar) and, open, the list of changes grouped by where they are */
export function changeButton(p, d, base, n) {
  const open = !!p.chgOpen, toggle = () => { p.chgOpen = !open; p.requestUpdate(); };
  return html`<button class=${open ? "chgb on" : "chgb"} aria-expanded=${open} title=${t("Bekijk wat er veranderd is")} @click=${toggle}><i class="cdot"></i>${n === 1 ? t("1 wijziging") : t("{n} wijzigingen", { n })}<ha-icon class="car" icon=${open ? "mdi:chevron-down" : "mdi:chevron-up"}></ha-icon></button>
    ${open ? html`<div class="chgcatch" @click=${toggle}></div>${changePanel(p, d, base)}` : nothing}`;
}
function changePanel(p, d, base) {
  const list = diffList(d, base);
  const undoOne = c => { p.sundo = [...(p.sundo || []), d].slice(-60); p.draft = revertAt(d, c.path, c.from); if (p.spage) p.spage = { ...p.spage, draft: undefined }; if (list.length <= 1) p.chgOpen = false; };
  return html`<div class="chgpop" role="dialog" aria-label=${t("Niet opgeslagen wijzigingen")}>
    <header><b>${t("Niet opgeslagen wijzigingen")}</b><small>${t("Klaar slaat ze op. Een wijziging terugzetten kan per regel.")}</small></header>
    <div class="chgl">${grouped(p, list.slice(0, 80)).map(g => html`<section>
      <button class="chgh" title=${t("Ga naar deze instellingen")} @click=${() => goTo(p, g.w)}><ha-icon icon=${g.icon}></ha-icon><span><b>${g.title}</b>${g.sub ? html`<small>${g.sub}</small>` : nothing}</span><ha-icon class="go" icon="mdi:arrow-right"></ha-icon></button>
      ${g.items.map(c => html`<div class="chgr"><span class="cw"><b>${whatOf(p, c.path)}</b>
          <span class="cv"><span class="was">${shown(p, c.from)}</span><ha-icon icon="mdi:arrow-right"></ha-icon><span class="now">${shown(p, c.to)}</span></span></span>
        <button class="cu" title=${t("Terugzetten")} aria-label=${t("Terugzetten")} @click=${() => undoOne(c)}><ha-icon icon="mdi:undo-variant"></ha-icon></button></div>`)}
    </section>`)}</div>
  </div>`;
}

/* ---------- the draft across a reload ---------- */
const keyOf = p => `hcn:sdraft:${p.hass?.user?.id || "user"}`;
const read = p => { try { return JSON.parse(localStorage.getItem(keyOf(p)) || "null"); } catch { return null; } };
export const forgetDraft = p => { try { localStorage.removeItem(keyOf(p)); } catch { /* private mode */ } p._keptDraft = null; };
const savedUser = p => p._studioLive ? p._saved?.user : p.userConfig;   // the studio runs the panel on the draft: what is saved sits aside
/** a kept draft on top of what is saved now: only what was changed in it (against what was saved then), so going on with it
 *  doesn't undo what was saved elsewhere in the meantime. A draft from before this was kept can't be told apart: it goes
 *  when anything was saved after it */
function onSaved(k, saved) {
  if (!k?.user) return null;
  if (k.base === undefined) return Object.values(loadedPersonal()?._at || {}).some(ts => ts > k.at) ? null : k;
  return { ...k, user: onto(saved, k.base || {}, k.user) };
}
/** called after every render: keeps the draft while it differs from what is saved (only once the offer of an old one is answered) */
export function keepDraft(p, userOf) {
  if (p.userConfig === undefined || !p.hass) return;
  const saved = savedUser(p);
  if (!p._draftChecked) { p._draftChecked = true; const was = read(p), k = onSaved(was, saved); if (k && leaves(k.user, saved || {}).length) { p.draftOffer = k; p.requestUpdate(); } else if (was) forgetDraft(p); }
  if (p.draftOffer || !p.settings || !p.draft || p._keptDraft === p.draft) return;
  p._keptDraft = p.draft;
  const user = userOf(p.draft);
  if (same(user, saved)) { try { localStorage.removeItem(keyOf(p)); } catch { /* private mode */ } return; }
  try { localStorage.setItem(keyOf(p), JSON.stringify({ at: Date.now(), user, base: userOf(p.baseConfig), stab: p.stab || null })); } catch { /* full or private */ }
}
/** the question after a reload, as a dialog in the middle of the screen: what is waiting, then go on or throw it away */
export function draftOffer(p) {
  const k = p.draftOffer; if (!k) return nothing;
  const drop = () => { forgetDraft(p); p.draftOffer = null; };
  const go = () => { p.draftOffer = null; p.resumeDraft(k); };
  const saved = savedUser(p) || {}, list = diffList(k.user, saved), groups = grouped(p, list), n = leaves(k.user, saved).length;
  return html`<div class="dofr-bg"></div><div class="dofr" role="alertdialog" aria-modal="true" aria-labelledby="dofr-t">
    <div class="dofr-i"><ha-icon icon="mdi:content-save-alert-outline"></ha-icon></div>
    <h2 id="dofr-t">${t("Je hebt niet opgeslagen wijzigingen")}</h2>
    <p>${Date.now() - k.at > 120000 ? t("Je was de instellingen aan het aanpassen toen de pagina opnieuw laadde ({when}). Er is nog niets van toegepast.", { when: relTime(new Date(k.at).toISOString()) }) : t("Je was de instellingen aan het aanpassen toen de pagina opnieuw laadde. Er is nog niets van toegepast.")}</p>
    ${list.length ? html`<ul>${groups.slice(0, 4).map(g => html`<li><ha-icon icon=${g.icon}></ha-icon><span><b>${g.title}${g.sub ? html`<em> · ${g.sub}</em>` : nothing}</b><small>${g.items.slice(0, 3).map(c => whatOf(p, c.path)).join(", ")}${g.items.length > 3 ? " " + t("en {n} meer", { n: g.items.length - 3 }) : ""}</small></span></li>`)}
      ${groups.length > 4 ? html`<li class="more">${t("en {n} meer", { n: groups.slice(4).reduce((s, g) => s + g.items.length, 0) })}</li>` : nothing}</ul>` : nothing}
    <div class="dob"><button @click=${drop}>${t("Weggooien")}</button><button class="primary" @click=${go}>${n === 1 ? t("Verder met 1 wijziging") : t("Verder met {n} wijzigingen", { n })}</button></div>
  </div>`;
}

export const unsavedStyles = `
  .settings .sbar,.settings .actions{position:relative}
  /* the button looks like the others in the bar (studio.js / settings.js size it); the dot says "not saved" */
  .settings button.chgb{display:inline-flex;align-items:center;gap:8px;white-space:nowrap}
  .settings button.chgb .cdot{width:8px;height:8px;border-radius:50%;background:var(--hc-warn);flex:none}
  .settings button.chgb .car{--mdc-icon-size:16px;margin-right:-4px;opacity:.7}
  .settings .actions button.chgb{height:auto}
  .chgcatch{position:fixed;inset:0;z-index:19}
  .chgpop{position:absolute;left:0;right:0;bottom:calc(100% + 8px);z-index:20;max-height:min(480px,62vh);display:flex;flex-direction:column;border-radius:var(--hc-radius-2xl);background:var(--hc-pane-solid);color:var(--hc-ink);border:1px solid var(--hc-line);box-shadow:var(--hc-shadow-modal);overflow:hidden;animation:fadeIn .18s ease-out both;text-transform:none;letter-spacing:0;font-weight:400}
  .settings .actions .chgpop{bottom:auto;top:calc(100% + 8px);left:auto;width:min(440px,90vw)}
  .chgpop header{padding:16px 18px 10px;display:flex;flex-direction:column;gap:3px}
  .chgpop header b{font-size:15.5px}
  .chgpop header small{font-size:12.5px;color:var(--hc-ink-3)}
  .chgl{overflow:auto;overscroll-behavior:contain;padding:0 10px 10px;display:flex;flex-direction:column;gap:8px}
  .chgl section{flex:none;border-radius:var(--hc-radius-xl);background:var(--hc-fill-1);overflow:hidden}
  .chgl .chgh{all:unset;box-sizing:border-box;width:100%;display:flex;align-items:center;gap:10px;padding:10px 12px;cursor:pointer;border-bottom:1px solid var(--hc-line-soft)}
  .chgl .chgh:hover{background:var(--hc-fill-3)}
  .chgl .chgh>ha-icon{--mdc-icon-size:18px;flex:none;color:var(--hc-ink-2)}
  .chgl .chgh span{flex:1;min-width:0;display:flex;flex-direction:column}
  .chgl .chgh b{font-size:13px;font-weight:700}
  .chgl .chgh small{font-size:11.5px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chgl .chgh .go{--mdc-icon-size:16px;color:var(--hc-ink-3)}
  .chgl .chgh:hover .go{color:var(--hc-ink)}
  .chgr{display:flex;align-items:center;gap:8px;padding:9px 6px 9px 40px}
  .chgr+.chgr{border-top:1px solid var(--hc-line-soft)}
  .chgr .cw{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
  .chgr .cw b{font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chgr .cv{display:flex;align-items:center;gap:6px;font-size:12.5px;min-width:0}
  .chgr .cv .was{color:var(--hc-ink-3);text-decoration:line-through;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:45%}
  .chgr .cv .now{font-weight:600;padding:1px 7px;border-radius:999px;background:color-mix(in srgb, var(--hc-warn) 18%, transparent);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .chgr .cv ha-icon{--mdc-icon-size:14px;flex:none;color:var(--hc-ink-3)}
  .chgr .cu{flex:none;width:34px;height:34px!important;padding:0!important;border:0;border-radius:50%;background:none;color:var(--hc-ink-2);display:grid;place-items:center;cursor:pointer}
  .chgr .cu:hover{background:var(--hc-fill-4);color:var(--hc-ink)}
  .chgr .cu ha-icon{--mdc-icon-size:18px}
  /* after a reload: a dialog in the middle over a scrim, so it can't be missed */
  .dofr-bg{position:fixed;inset:0;z-index:89;background:var(--hc-scrim);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));animation:fadeIn .25s ease-out both}
  .dofr{position:fixed;z-index:90;left:50%;top:50%;transform:translate(-50%,-50%);width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 48px);overflow:auto;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:28px 24px 22px;border-radius:var(--hc-radius-2xl);background:var(--hc-pane-solid);color:var(--hc-ink);border:1px solid var(--hc-line);box-shadow:var(--hc-shadow-modal);animation:fadeIn .3s ease-out both}
  .dofr-i{width:56px;height:56px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb, var(--hc-warn) 18%, transparent);color:var(--hc-warn)}
  .dofr-i ha-icon{--mdc-icon-size:28px}
  .dofr h2{margin:6px 0 0;font-size:19px;font-weight:700;letter-spacing:-.2px}
  .dofr p{margin:0;font-size:13.5px;line-height:1.45;color:var(--hc-ink-2)}
  .dofr ul{list-style:none;margin:8px 0 4px;padding:6px;width:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:2px;border-radius:var(--hc-radius-xl);background:var(--hc-fill-1);text-align:left}
  .dofr li{display:flex;align-items:center;gap:10px;padding:7px 8px}
  .dofr li ha-icon{--mdc-icon-size:18px;flex:none;color:var(--hc-ink-2)}
  .dofr li span{min-width:0;display:flex;flex-direction:column}
  .dofr li b{font-size:13px}
  .dofr li b em{font-style:normal;font-weight:500;color:var(--hc-ink-3)}
  .dofr li small{font-size:12px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dofr li.more{font-size:12px;color:var(--hc-ink-3);padding:2px 8px 6px 36px}
  .dofr .dob{display:flex;gap:8px;width:100%;margin-top:8px}
  .dofr .dob button{flex:1;height:44px;padding:0 16px;border-radius:999px;border:1px solid var(--hc-line);background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;cursor:pointer}
  .dofr .dob button.primary{flex:1.4;background:var(--hc-ink);color:var(--hc-ink-inverse);border-color:transparent}
  :host(.classic) .chgpop,:host(.classic) .dofr{background:var(--k-card);color:var(--k-ink);border-color:transparent;box-shadow:var(--k-sh),var(--hc-shadow-modal)}
  :host(.classic) .dofr .dob button{background:var(--k-card2);color:var(--k-ink);border:0}
  :host(.classic) .dofr .dob button.primary{background:var(--k-ink);color:var(--k-card)}
  :host(.classic) .chgl section,:host(.classic) .dofr ul{background:var(--k-card2)}
`;
