// Settings as one mode (studio): every setting in one panel, the real page next to it. The page is a second
// <hacasa-nova> in preview mode, laid out at the panel's real size and scaled to fit, so what it shows is exactly
// the layout you get. It reads the unsaved settings (the draft) and shows its page in edit mode (or, with Preview, exactly as the screen would show it); what it would
// save or open goes to this panel instead.
import { dynPage } from "./dynamic.js";
import { landTryKey } from "./land-settings.js";
import { widgetKey } from "./widgets.js";
import { festTryKey } from "./fest.js";
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { lookOf, lookCount, lookReset } from "./looks.js";
import { TAG } from "./util.js";
import { renderSettings } from "./settings.js";
import { addTrial, markOf, learnKey, savePageFrom, fullPop, closeAdd, leaveCard } from "./addpanel.js";
import { isAdmin, profilesOn, viewing, people, hasProfile } from "./profiles.js";

/** whose dashboard the editor shows and changes (an admin only, with settings per person): you, or someone else */
function whoPicker(p) {
  if (!isAdmin() || !profilesOn()) return nothing;
  if (!p._people) { p._people = []; people(p.hass).then(l => { p._people = l; p.requestUpdate(); }); }
  const list = p._people, me = p.hass.user?.id, cur = viewing() || me, curP = list.find(x => x.id === cur);
  if (list.length < 2) return nothing;   // nobody else to look at
  const toggle = on => { p.whoMenu = on; p.requestUpdate(); };
  return html`<div class="stpage stwho"><button class=${p.whoMenu ? "stpbtn on" : viewing() ? "stpbtn other" : "stpbtn"} aria-haspopup="listbox" aria-expanded=${p.whoMenu ? "true" : "false"} title=${t("Van wie is dit dashboard? Als beheerder kun je dat van iemand anders bekijken en aanpassen")} @click=${() => toggle(!p.whoMenu)}>
      <ha-icon icon=${viewing() ? "mdi:account-eye-outline" : "mdi:account-circle-outline"}></ha-icon><span>${cur === me ? t("Jouw dashboard") : curP?.name || "…"}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></button>
    ${p.whoMenu ? html`<div class="stcatch" @click=${() => toggle(false)}></div><div class="stmenu" role="listbox" aria-label=${t("Dashboard van")}>${list.map(x => html`<button role="option" aria-selected=${x.id === cur ? "true" : "false"} class=${x.id === cur ? "on" : ""} @click=${() => { toggle(false); if (x.id !== cur) p.viewAs(x.id === me ? null : x.id); }}><ha-icon icon=${x.admin ? "mdi:account-key-outline" : "mdi:account-outline"}></ha-icon><span>${x.id === me ? t("Jij ({name})", { name: x.name }) : x.name}${x.id !== me && !hasProfile(x.id) ? html`<small>${t("nog niet ingericht")}</small>` : nothing}</span></button>`)}</div>` : nothing}
  </div>`;
}
/** a translated sentence with its values in bold: the values go in as markers, so the words around them stay the language's own */
function bold(key, vals) {
  const names = Object.keys(vals), parts = t(key, Object.fromEntries(names.map((k, i) => [k, `\u0001${i}\u0001`]))).split(/\u0001(\d+)\u0001/);
  return parts.map((x, i) => i % 2 ? html`<b>${vals[names[+x]]}</b>` : x);
}
/** one line under the top bar: whose dashboard you change (someone else's) and for which devices (looks.js), each with its way back */
function scopeBanner(p) {
  const who = viewing(), k = p._lookFor && p.draft ? p._lookFor : null; if (!who && !k) return nothing;
  const name = who ? p._people?.find(x => x.id === who)?.name || "" : "", kind = k ? { phone: t("telefoons"), tablet: t("tablets"), computer: t("computers") }[k] : "", n = k ? lookCount(p.draft, k) : 0;
  const text = who && k ? bold("Dashboard van {name}, uiterlijk en achtergronden alleen voor {kind}", { name, kind })
    : who ? bold("Je past het dashboard van {name} aan. Instellingen met Hele huis gelden voor iedereen.", { name })
    : bold("Uiterlijk en achtergronden alleen voor {kind} · kaarten en pagina's blijven overal hetzelfde", { kind });
  const more = [k && t("Kaarten en pagina's blijven op alle apparaten hetzelfde."), who && k && t("Instellingen met Hele huis gelden voor iedereen.")].filter(Boolean).join(" ");
  return html`<div class="stwhob"><ha-icon icon=${who ? "mdi:account-eye-outline" : "mdi:devices"}></ha-icon><span title=${more}>${text}</span>
    ${n ? html`<button title=${n === 1 ? t("1 eigen instelling.") : t("{n} eigen instellingen.", { n })} @click=${() => { if (confirm(t("Alles wat {kind} anders hebben weghalen? Ze volgen dan weer alle apparaten.", { kind }))) { p.sundo = [...(p.sundo || []), p.draft].slice(-60); p.draft = { ...p.draft, ...lookReset(p.draft, k) }; } }}>${t("Zelfde als alle apparaten")}</button>` : nothing}
    ${k ? html`<button @click=${() => { p._lookFor = null; p.pvDev = ""; p.requestUpdate(); }}>${who ? t("Alle apparaten") : t("Terug naar alle apparaten")}</button>` : nothing}
    ${who && !hasProfile(who) ? html`<button @click=${() => p.copyMineTo(who)}>${t("Begin met mijn dashboard")}</button>` : nothing}
    ${who ? html`<button @click=${() => p.viewAs(null)}>${t("Terug naar het mijne")}</button>` : nothing}</div>`;
}

/** a setting (field label or group title) → the part of the page it changes, lit up while the pointer is on it */
const HL = () => ({
  [t("Bovenbalk")]: ".nav", [t("Titel")]: ".nav .logo", [t("Kamers in de navigatie")]: ".nav .links", [t("Kamers")]: ".nav .links", [t("Rijen kaarten")]: ".strip", [t("Zijmarges")]: ".strip", [t("Kop, titel en foto")]: ".title",
  [t("Regel onder de begroeting")]: ".title", [t("Snelle acties")]: ".quick", [t("Bewegingsbalk")]: ".banner",
  [t("Zwevende mediaspeler")]: ".np,.npbar", [t("Op telefoon")]: ".bnav",
});

/** the sizes the preview can show; desktop is this screen itself */
const DEVICES = { tablet: { w: 1180, h: 820 }, phone: { w: 390, h: 844 } };
const device = p => innerWidth <= 900 ? null : DEVICES[p.pvDev] || null;

/** Nova's styles as another device sees them: the media queries on width and height decided for its size, vw and vh
 *  in its pixels. Built once per size; the preview uses it instead of the real stylesheet */
const SHEETS = new Map();
function evalCond(c, W, H) {
  if (c.includes(",")) return null;
  let size = 0, ok = true;
  for (const part of c.replace(/^\s*(only\s+)?(screen|all)\s+and\s+/i, "").split(/\s+and\s+/i).map(x => x.trim())) {
    const m = /^\(\s*(min|max)-(width|height)\s*:\s*([\d.]+)px\s*\)$/i.exec(part), o = /^\(\s*orientation\s*:\s*(portrait|landscape)\s*\)$/i.exec(part);
    if (m) { size++; const v = m[2].toLowerCase() === "width" ? W : H, n = +m[3]; if (m[1].toLowerCase() === "min" ? v < n : v > n) ok = false; }
    else if (o) { size++; if ((o[1].toLowerCase() === "portrait") !== (H >= W)) ok = false; }
    else return null;   // hover, pointer, motion …: left to the real device
  }
  return size ? ok : null;
}
function sheetFor(pv, W, H) {
  const k = W + "x" + H;
  if (SHEETS.has(k)) return SHEETS.get(k);
  const base = pv.constructor.elementStyles.map(x => x.cssText).join("\n")
    .replace(/(^|[^\w.-])(-?\d*\.?\d+)(vw|vh)(?![\w-])/g, (m, a, n, u) => a + +(n * (u === "vw" ? W : H) / 100).toFixed(3) + "px");
  const src = new CSSStyleSheet(); src.replaceSync(base);
  const walk = rules => [...rules].map(x => {
    if (x instanceof CSSMediaRule) { const m = evalCond(x.conditionText, W, H); return m === true ? walk(x.cssRules) : m === false ? "" : x.cssText; }
    if (x instanceof CSSSupportsRule) return `@supports ${x.conditionText}{${walk(x.cssRules)}}`;
    return x.cssText;
  }).join("\n");
  const sh = new CSSStyleSheet(); sh.replaceSync(walk(src.cssRules));
  SHEETS.set(k, sh); return sh;
}

/** the page shown next to the settings: the one the settings were opened from, or the one picked above it */
/** can this page change its order by itself (Dynamic, or the situation on the home page)? Then the cards are in the order of right now */
const dynOrdered = (p, key) => { const pv = p._pv; return !!pv && ((key === "home" && !!(p.draft || p.config).situations) || ["activeFirst", "usual", "temp"].some(f => dynPage(pv, f, key))); };
export const studioKey = p => { const k = p.pvPage || p._backKey || "home"; return k === "home" || p.rooms?.some(r => r.id === k) ? k : "home"; };
export const studioOn = p => !p.hashMode;
/** editing a page on a phone: the page itself with the bar (undo, changes, Cancel, Done) under it. Its settings, and whatever
 *  a tap on the page opens, come as a popup over it; closing that popup leads back to the page */
export const phSheet = p => !!p._phEdit && !!p.sopen;
export function closeSheet(p) { p.sopen = false; p.spage = null; p.stab = null; p.thEd = null; p.sq = ""; p.sgrpOpen = null; p.chgOpen = false; p._festTry = p._festFrom = null; p.requestUpdate(); }

/** the page shown in the preview: a pill that opens a list of the home page and the rooms */
function pagePicker(p, key, sel) {
  const pages = [["home", t("Startpagina"), "mdi:home-outline"], ...(p.rooms || []).map(r => [r.id, r.name, p.hass?.areas?.[r.id]?.icon || "mdi:door-open"])];
  const cur = pages.find(x => x[0] === key) || pages[0], toggle = on => { p.pvMenu = on; p.requestUpdate(); };
  return html`<button class=${p.pvMenu ? "stpbtn on" : "stpbtn"} aria-haspopup="listbox" aria-expanded=${p.pvMenu ? "true" : "false"} @click=${() => toggle(!p.pvMenu)}><ha-icon icon=${cur[2]}></ha-icon><span>${cur[1]}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></button>
    ${p.pvMenu ? html`<div class="stcatch" @click=${() => toggle(false)}></div><div class="stmenu" role="listbox" aria-label=${t("Pagina")}>${pages.map(([k, n, i]) => html`<button role="option" aria-selected=${k === key ? "true" : "false"} class=${k === key ? "on" : ""} @click=${() => { toggle(false); sel(k); }}><ha-icon icon=${i}></ha-icon><span>${n}</span>${k === key ? html`<ha-icon class="ck" icon="mdi:check"></ha-icon>` : nothing}</button>`)}</div>` : nothing}`;
}

export function renderStudio(p) {
  const key = studioKey(p), sel = k => { p.pvPage = k; p.shl = null; if (p.sadd && !p.sadd.editing) { p.openPopup({ type: "add", key: k }); return; } if (p.sadd) closeAdd(p); if (p.spage) p.spage = { type: "page", key: k }; };
  return html`<div class=${"studio" + (p._phEdit ? " phed" : "") + (phSheet(p) ? " sheet" : "")}>
    <div class="stage">
      <div class="sttop">
        <div class="stpage">${pagePicker(p, key, sel)}</div>
        <div class="stdev" title=${t("Bewerken: de pagina zoals die nu is, om kaarten te schikken. Voorbeeld: precies wat het scherm nu toont, zonder knoppen")}>${[["", t("Bewerken"), "mdi:pencil-outline"], ["live", t("Voorbeeld"), "mdi:eye-outline"]].map(([k, l, i]) => html`<button class=${(p.pvLive ? "live" : "") === k ? "on" : ""} @click=${() => { p.pvLive = !!k; p.shl = null; p.requestUpdate(); }}><ha-icon icon=${i}></ha-icon>${l}</button>`)}</div>
        ${whoPicker(p)}
        <div class="stdev" title=${t("Voor welke apparaten je het uiterlijk en de achtergronden aanpast, en hoe het voorbeeld eruitziet. Kaarten en pagina's zijn op alle apparaten hetzelfde")}>${[["", t("Alle apparaten"), "mdi:devices"], ["computer", t("Computer"), "mdi:monitor"], ["tablet", t("Tablet"), "mdi:tablet"], ["phone", t("Telefoon"), "mdi:cellphone"]].map(([k, l, i]) => html`<button class=${(p._lookFor || "") === k ? "on" : ""} @click=${() => { p._lookFor = k || null; p.pvDev = k === "tablet" || k === "phone" ? k : ""; p.shl = null; p.requestUpdate(); }}><ha-icon icon=${i}></ha-icon>${l}${k && lookOf(p.draft, k) ? html`<i class="lkdot" title=${t("heeft een eigen uiterlijk")}></i>` : nothing}</button>`)}</div>
        ${scopeBanner(p)}
      </div>
      <div class="sframe"></div>
      <span class="stinfo">${t("{w} × {h}, verkleind tot {n}%", { w: p._pvSize?.w || p.clientWidth, h: p._pvSize?.h || p.clientHeight, n: Math.round((p._pvScale || 1) * 100) })}${!p.pvLive && dynOrdered(p, key) ? " · " + t("in de volgorde van nu") : ""}</span>
      ${p.bgChip ? html`<button class="stbg" style=${`left:${p.bgChip.x}px;top:${p.bgChip.y}px`} @pointerenter=${() => { p._chipIn = true; }} @pointerleave=${() => { p._chipIn = false; p.shl = null; p.bgChip = false; }}
        @click=${() => { p._chipIn = false; p.shl = null; p.bgChip = false; pageGrp(p, "bg"); }}><ha-icon icon="mdi:image-edit-outline"></ha-icon>${t("Achtergrond")}</button>` : nothing}
      ${p.shl ? html`<div class=${p.shl.zone ? "shl zone" : "shl"} style=${`left:${p.shl.x}px;top:${p.shl.y}px;width:${p.shl.w}px;height:${p.shl.h}px`}><i>${p.shl.label}</i></div>` : nothing}
    </div>
    ${phSheet(p) ? html`<div class="shsc" @click=${() => closeSheet(p)}></div>` : nothing}
    <div class="spanel" @pointerover=${e => hover(p, e)} @pointerleave=${() => { p.shl = null; }}>${renderSettings(p)}</div>
  </div>`;
}

/** pointer over a setting: light up what it changes on the page */
function hover(p, e) {
  const path = e.composedPath(), f = path.find(x => x.classList?.contains("f")), g = path.find(x => x.classList?.contains("sgrp"));
  const lab = [...(f?.querySelector(":scope>span")?.childNodes || [])].find(n => n.nodeType === 3 && n.textContent.trim())?.textContent.trim(), map = HL();   // Lit puts a comment marker before the text
  const label = lab && map[lab] ? lab : g?.dataset.g && map[g.dataset.g] ? g.dataset.g : null;
  if (!label) { if (p.shl) p.shl = null; return; }
  if (p.shl?.label === label) return;
  const el = p._pv?.shadowRoot?.querySelector(map[label]), st = p.renderRoot.querySelector(".studio .stage");
  if (!el || !st) { p.shl = null; return; }
  const e0 = el.getBoundingClientRect(), s = st.getBoundingClientRect(), fr = st.querySelector(".sframe").getBoundingClientRect();
  const l = Math.max(e0.left, fr.left), tp = Math.max(e0.top, fr.top), rt = Math.min(e0.right, fr.right), bt = Math.min(e0.bottom, fr.bottom);   // only the part inside the preview
  if (rt - l < 2 || bt - tp < 2) { p.shl = null; return; }
  p.shl = { label, x: l - s.left - 5, y: tp - s.top - 5, w: rt - l + 10, h: bt - tp + 10 };
}

/** where a tap on this spot of the preview goes in the settings: null for the cards and tools (they work as on the page) */
function zoneOf(p, e) {
  const path = e.composedPath(), has = c => path.some(x => x.classList?.contains(c)), el = c => path.find(x => x.classList?.contains(c));
  if (p.sadd && !p.sadd.editing) return null;   // adding a card: a stray tap on the page must not throw it away
  if (["ecard", "etools", "overlay", "ipick", "pills", "strip", "ebar", "popup"].some(has) || has("bottom") || has("bnav")) return null;
  if (has("nav")) return { el: el("nav"), label: t("Bovenbalk") + " → " + t("Weergave"), go: () => jumpTo(p, "look", t("Bovenbalk")) };
  if (has("wdg") || has("wx")) return { el: el("wdg") || el("wx"), label: t("Widget"), go: () => pageGrp(p, "widget") };
  if (has("title")) return { el: el("title"), label: t("Kop en titel") + " → " + t("Pagina-instellingen"), go: () => pageGrp(p, "head") };
  return { el: null, label: t("Pagina-instellingen"), go: () => pageGrp(p, null) };
}
const jumpTo = (p, tab, g) => { p.sq = ""; p.spage = null; p.stab = tab; p.sopen = true; p._sflash = g; p.requestUpdate(); };
const pageGrp = (p, g) => { p.sgrpOpen = g ? "page|" + g : null; p.openPopup({ type: "page", key: studioKey(p), ...(g ? { tab: g } : {}) }); };
/** the pointer over the preview (Edit): the part a tap would open lights up, named after where it goes; over an empty spot
 *  the whole page does, with a button in the middle straight to its background */
function zoneHover(p, e) {
  if (p.pvLive || innerWidth <= 900) { if (p.shl || p.bgChip) { p.shl = null; p.bgChip = false; } return; }
  const z = zoneOf(p, e);
  if (!z) { if (p.shl?.zone || p.bgChip) { p.shl = null; p.bgChip = false; } return; }
  const st = p.renderRoot.querySelector(".studio .stage"), fr = st?.querySelector(".sframe"); if (!fr) return;
  const s = st.getBoundingClientRect(), f = fr.getBoundingClientRect(), r = z.el ? z.el.getBoundingClientRect() : f;
  const l = Math.max(r.left, f.left), tp = Math.max(r.top, f.top), rt = Math.min(r.right, f.right), bt = Math.min(r.bottom, f.bottom);
  const inset = z.el ? 5 : -4;   // the whole page: inside the frame's edge
  if (p.shl?.label !== z.label || p.shl?.y !== tp - s.top - inset) p.shl = { zone: true, label: z.label, x: l - s.left - inset, y: tp - s.top - inset, w: rt - l + inset * 2, h: bt - tp + inset * 2 };
  const chip = !z.el ? { x: f.left - s.left + f.width / 2, y: f.top - s.top + f.height / 2 } : false;
  if (!!chip !== !!p.bgChip || (chip && (chip.x !== p.bgChip.x || chip.y !== p.bgChip.y))) p.bgChip = chip;
}

/** a tap on the page in the preview: cards, pills and the edit tools keep working (through this panel), the top bar and the
 *  title open their settings, everything else does nothing */
function pick(p, e) {
  const has = c => e.composedPath().some(x => x.classList?.contains(c));
  if (["ecard", "etools", "overlay", "ipick", "pills"].some(has)) return;   // cards, Add card / hidden cards, the pills and the + pill: their own popups
  e.stopPropagation(); e.preventDefault();
  if (p.pvLive && (has("strip") || has("ticker"))) return;   // Preview only shows: a tap there must not switch a real light
  if (e.type !== "click") return;
  const z = zoneOf(p, e); if (z) { p.shl = null; p.bgChip = false; z.go(); }   // the top bar, the title, or an empty spot: the page settings
}

/** the preview: made once, kept in step with this panel after every render */
export function syncPreview(p) {
  const frame = p.renderRoot.querySelector(".studio .sframe"), stage = frame?.parentElement;
  if (!frame) return;
  let pv = p._pv;
  if (!pv) {
    pv = p._pv = document.createElement(TAG); pv.preview = p;
    for (const m of ["saveUser", "savePage", "saveCardSettings", "saveGlobal", "openPopup", "openCardForm", "pickIcon", "showToast"]) pv[m] = (...a) => p[m](...a);
    pv.savePage = (...a) => savePageFrom(p, ...a);
    { const { setHidden, removeAdded } = pv;   // a card that goes while its settings are open takes them along
      pv.setHidden = (page, k, on) => { if (on) leaveCard(p, page, k); return setHidden.call(pv, page, k, on); };
      pv.removeAdded = (page, k) => { leaveCard(p, page, k); return removeAdded.call(pv, page, k); }; }
    pv.go = pv.goPath = pv.nav = () => {};
    pv.addEventListener("click", e => pick(p, e), true);
    pv.addEventListener("pointermove", e => zoneHover(p, e));
    pv.addEventListener("pointerleave", () => setTimeout(() => { if (!p._chipIn && (p.shl?.zone || p.bgChip)) { p.shl = null; p.bgChip = false; } }, 60));
    // popups belong to this panel but show inside the preview (scaled with it, only the page behind them blurred). The ones
    // that need the room, and the icon picker, stay on this panel, over everything; on a phone, where the preview is behind
    // the settings sheet, they all do
    Object.defineProperty(pv, "popup", { configurable: true, get: () => innerWidth > 900 && !fullPop(p.popup) ? p.popup : null, set: v => { p.popup = v; } });
    Object.defineProperty(pv, "iconPick", { configurable: true, get: () => null, set: v => { p.iconPick = v; } });
  }
  { const k = [p.stab, p._svPick, landTryKey(p), festTryKey(p), widgetKey(p)].join("|"); if (pv._svKey !== k) { pv._svKey = k; pv.requestUpdate(); } }   // the screensaver tab shows the screensaver (saver.js), and a landscape the time and weather being tried
  if (pv._fwPop !== pv.popup || pv._fwIcon !== pv.iconPick) { const was = pv._fwPop; pv._fwPop = pv.popup; pv._fwIcon = pv.iconPick; pv.requestUpdate("popup", was); }
  // the scale sits on a wrapper: the preview resets its own transform when it switches views (panel.js updated())
  let box = frame.firstElementChild; if (!box) { box = document.createElement("div"); frame.appendChild(box); }
  if (pv.parentNode !== box) box.appendChild(pv);
  const dev = device(p), W = dev ? dev.w : p.clientWidth, H = dev ? dev.h : p.clientHeight, phone = innerWidth <= 900;
  if (pv.shadowRoot && pv._vpKey !== (dev ? W + "x" + H : "")) {   // another device: its own stylesheet and window size
    pv._ownSheets ||= [...pv.shadowRoot.adoptedStyleSheets];
    pv.shadowRoot.adoptedStyleSheets = dev ? [sheetFor(pv, W, H)] : pv._ownSheets;
    pv._vpKey = dev ? W + "x" + H : ""; pv._vp = dev; pv.requestUpdate();
  }
  if (p._pvSize?.w !== W || p._pvSize?.h !== H) { p._pvSize = { w: W, h: H }; p.requestUpdate(); }
  frame.classList.toggle("phone", dev === DEVICES.phone);
  const s = phone ? 1 : Math.min(1, (stage.clientWidth - 48) / W, (stage.clientHeight - 32 - 2 * 14 - (stage.querySelector(".sttop")?.offsetHeight || 38) - 18) / H);
  if (Math.abs(s - (p._pvScale || 0)) > .001) { p._pvScale = s; p.requestUpdate(); }
  const fs = `width:${Math.round(W * s)}px;height:${Math.round(H * s)}px`, bs = `width:${W}px;height:${H}px;transform:scale(${s})`;
  if (frame.getAttribute("style") !== fs) frame.setAttribute("style", fs);
  if (box.getAttribute("style") !== bs) box.setAttribute("style", bs);
  if (pv.style.width !== W + "px") pv.style.width = W + "px";   // one by one: the panel keeps values of its own in this style (the card size, the clouds of sky.js)
  if (pv.style.height !== H + "px") pv.style.height = H + "px";
  const key = studioKey(p), room = key === "home" ? null : p.rooms.find(r => r.id === key);
  if (p._pvRouteKey !== key + "|" + (p.route?.prefix || "")) { p._pvRouteKey = key + "|" + (p.route?.prefix || ""); p._pvRoute = { prefix: p.route?.prefix || "", path: room ? "/" + encodeURIComponent(room.slug) : "/" }; }
  if (pv.editOrder && (pv.editKey !== key || pv.edit === !!p.pvLive)) pv.editOrder = null;   // another page, or Preview and back: the order of right now again
  // a card being added stands on the page already: the preview runs on the settings as they would be with it (addpanel.js)
  const tr = addTrial(p), mark = markOf(p, tr), mk = mark ? [mark.page, mark.key, mark.tag, mark.ghost, mark.sel, p.sadd?.adding?.at, p.pvDev].join("|") : "";
  if (tr?.config && pv.config !== tr.config && !pv.editDrag) pv.editOrder = null;
  Object.assign(pv, { hass: p.hass, panel: p.panel, narrow: p.narrow, route: p._pvRoute, config: tr?.config || p.draft || p.rawConfig,   // the preview puts the look of the device picked above it on top (panel.js: config)
    userConfig: p.userConfig, now: p.now,
    notifications: p.notifications, events: p.events, cardEvents: p.cardEvents, birthdayEvents: p.birthdayEvents, wx: p.wx, templates: tr?.templates || p.templates, edit: !p.pvLive, editKey: key });
  pv.classList.toggle("phed", !!p._phEdit);
  pv._mark = mark; pv.classList.toggle("marked", phone && !!mark);   // on a phone the sheet covers the cards: the title makes room, so the card shows above it
  if (pv._markKey !== mk) { pv._markKey = mk; pv.requestUpdate(); if (tr || mark?.sel) pv.updateComplete.then(() => { const low = () => phone ? p.renderRoot.querySelector(".studio .spanel")?.getBoundingClientRect().top ?? innerHeight : 0; learnKey(p, pv, tr); showMark(pv, s, low()); setTimeout(() => showMark(pv, s, low()), 600); }); }   // again when the row has settled: a card that just came or went stops a scroll halfway
}
/** scroll the preview to the card being added, or the place it goes: the row sideways, the page itself on a phone; s = the preview's scale, low = where the sheet over a phone's page starts */
function showMark(pv, s, low) {
  const el = pv.shadowRoot?.querySelector(".ecard.enew,.ecard.eslot"); if (!el) return;
  const a = el.getBoundingClientRect(), can = (n, ax) => /auto|scroll/.test(getComputedStyle(n)["overflow" + ax]), off = (lo, hi, LO, HI, pad) => hi > HI - pad ? hi - HI + pad : lo < LO + pad ? lo - LO - pad : 0;
  let x = 0, y = 0;
  for (let n = el.parentElement; n && !(x && y); n = n.parentElement) {
    const b = n.getBoundingClientRect(), by = {};
    if (!x && n.scrollWidth > n.clientWidth + 2 && can(n, "X")) { x = 1; by.left = off(a.left, a.right, b.left, b.right, 40 * s) / s; }
    if (!y && n.scrollHeight > n.clientHeight + 2 && can(n, "Y")) { y = 1; by.top = low ? a.top - b.top - Math.max(22, (low - b.top - a.height) / 2) : off(a.top, a.bottom, b.top, b.bottom, 110 * s) / s; }   // 110: clear of the bar at the bottom
    if (Math.abs(by.left || 0) > 2 || Math.abs(by.top || 0) > 2) n.scrollBy({ ...by, behavior: "smooth" });
  }
}
export function dropPreview(p) { if (p._pv) { p._pv.remove(); p._pv = null; } p.shl = null; }

export const studioStyles = `
  :host(.pv){background:#222}
  :host(.pv) .ebar{display:none!important}
  :host(.pv.phed) :is(.bnav,.banner,.npbar){display:none}   /* editing on a phone: the bar with Cancel and Done is there */
  :host(.pv.marked) :is(.nav,.title,.etools){display:none}
  :host(.pv.marked) .strip{padding-top:22px;padding-bottom:70vh}
  .studio{position:absolute;inset:0;z-index:2;display:flex;background:#141518}
  .studio .stage{flex:1;min-width:0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px 24px}
  .studio .sttop{flex:none;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 10px;max-width:100%}
  .studio .stpage{position:relative;display:inline-flex;align-items:center}
  .studio .stpbtn.other{background:var(--hc-accent);color:var(--hc-on-accent)}
  .studio .stmenu button small{display:block;font-size:11.5px;font-weight:500;opacity:.6}
  .studio .stwhob{flex:1 0 100%;display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 10px;padding:7px 8px 7px 14px;border-radius:var(--hc-radius-lg);background:#fbe9c4;color:#3b2a0c;font-size:12.5px;font-weight:500}   /* literal: a fixed amber note, readable on the dark and the light studio */
  .studio .stwhob>ha-icon{--mdc-icon-size:17px;color:#a86a00}   /* literal: amber note */
  .studio .stwhob span{flex:0 1 auto}
  .studio .stwhob b{font-weight:700}
  .studio .stwhob button{border:0;border-radius:999px;padding:5px 12px;background:rgba(59,42,12,.1);color:inherit;font:inherit;font-size:12px;font-weight:600;cursor:pointer}   /* literal: amber note */
  .studio .stwhob button:last-child{background:#3b2a0c;color:#fbe9c4}   /* literal: amber note */
  .studio .stpbtn{display:inline-flex;align-items:center;gap:8px;height:38px;border:0;border-radius:999px;padding:0 12px 0 14px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
  .studio .stpbtn ha-icon{--mdc-icon-size:18px;opacity:.85}
  .studio .stpbtn .chev{opacity:.7;transition:transform .2s}
  .studio .stpbtn.on .chev{transform:rotate(180deg)}
  .studio .stcatch{position:fixed;inset:0;z-index:4}
  .studio .stmenu{position:absolute;left:0;top:calc(100% + 8px);z-index:5;min-width:240px;max-height:min(420px,70vh);overflow:auto;scrollbar-width:thin;padding:6px;border-radius:16px;background:#26282d;box-shadow:0 18px 50px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.06);animation:stmenu .16s ease}
  @keyframes stmenu{from{opacity:0;transform:translateY(-4px)}}
  .studio .stmenu button{display:flex;align-items:center;gap:12px;width:100%;padding:9px 12px;border:0;border-radius:10px;background:none;color:rgba(255,255,255,.85);font:inherit;font-size:14px;font-weight:500;text-align:left;cursor:pointer}
  .studio .stmenu button>span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .studio .stmenu button ha-icon{flex:none;--mdc-icon-size:19px;opacity:.7}
  .studio .stmenu button:hover{background:rgba(255,255,255,.07)}
  .studio .stmenu button.on{color:#fff;font-weight:600}
  .studio .stmenu button .ck{opacity:1;color:#ff8f74}
  /* selects in the side panel and in popups: as wide as their value, the chevron right after it */
  :is(.studio .settings.side, .popup :is(.form, .f)) select:not([multiple]){appearance:none;-webkit-appearance:none;field-sizing:content;width:auto;max-width:100%;justify-self:start;padding-right:36px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23ffffffb3' d='M7.41 8.58 12 13.17l4.59-4.59L18 10l-6 6-6-6z'/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 10px center!important;background-size:18px!important;cursor:pointer}
  :host(.classic:not(.cdark)) :is(.studio .settings.side, .popup :is(.form, .f)) select:not([multiple]){background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%2300000099' d='M7.41 8.58 12 13.17l4.59-4.59L18 10l-6 6-6-6z'/%3E%3C/svg%3E")!important}
  .studio .stdev{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:rgba(255,255,255,.08)}
  .studio .stdev button{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:6px 12px;background:none;color:rgba(255,255,255,.7);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
  .studio .stdev button ha-icon{--mdc-icon-size:17px}
  .studio .stdev button.on{background:rgba(255,255,255,.9);color:#1d1d1f}
  :host(.classic) .studio .stdev{background:var(--k-card);box-shadow:var(--k-sh)}
  :host(.classic) .studio .stdev button{color:rgba(var(--k-rgb),.65)}
  :host(.classic) .studio .stdev button.on{background:var(--k-ink);color:var(--k-card)}
  .studio .sframe.phone{border-radius:26px}
  .studio .stinfo{flex:none;max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;overflow:hidden;text-overflow:ellipsis;min-width:0;font-size:12px;font-weight:500;color:rgba(255,255,255,.55)}
  .studio .sframe{position:relative;flex:none;overflow:hidden;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.45)}
  .studio .sframe>*{position:absolute;left:0;top:0;transform-origin:0 0}
  .studio .shl{position:absolute;z-index:3;pointer-events:none;border-radius:14px;box-shadow:0 0 0 3px #2f6fe4;background:rgba(47,111,228,.12)}
  .studio .shl.zone{border-radius:var(--hc-radius-lg);box-shadow:0 0 0 2px #2f6fe4;background:rgba(47,111,228,.06)}   /* literal: the studio's own highlight blue, as .shl */
  .studio .shl.zone>i{top:10px;left:10px}
  .studio .stbg{position:absolute;z-index:4;transform:translate(-50%,-50%);display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 13px;border:0;border-radius:999px;background:#2f6fe4;color:white;font:inherit;font-size:13px;font-weight:600;box-shadow:var(--hc-shadow-modal);cursor:pointer}   /* literal: the studio's own highlight blue, as .shl */
  .studio .stbg ha-icon{--mdc-icon-size:18px}
  .studio .stbg:hover{filter:brightness(1.1)}
  .studio .shl i{position:absolute;left:0;top:calc(100% + 6px);white-space:nowrap;padding:3px 9px;border-radius:999px;background:#2f6fe4;color:#fff;font-style:normal;font-size:11px;font-weight:700}
  .studio .spanel{flex:none;width:clamp(440px,34vw,520px);height:100%;min-height:0;display:flex}
  .studio .settings.side.page{position:relative;inset:auto;top:0;margin:0;flex:1;min-width:0;height:100%;padding:20px 18px 0;background:#1c1e22;border-left:1px solid rgba(255,255,255,.08);animation:none}
  .studio .settings.side .phead{margin-bottom:12px}
  .studio .settings.side .phead .peb{display:block}
  .studio .settings.side .phead h1{font-size:24px;letter-spacing:-.6px;margin-top:2px}
  .studio .settings.side .sbody{display:block;flex:1;min-height:0}
  .studio .settings.side .tabs,.studio .settings.side .scontent{height:100%;max-height:100%;overflow:auto}
  /* a category: its back button, title and note stay put, the groups scroll under them */
  .studio .settings.side.open .scontent{display:flex;flex-direction:column;overflow:hidden;padding-bottom:0}
  .studio .settings.side .scontent>.sback,.studio .settings.side .scontent>.shead{flex:none}
  .studio .settings.side .scontent>.shead{margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid var(--sep)}
  .studio .settings.side .scols{columns:auto;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;margin:0 -14px;padding:0 14px 14px}
  /* folded groups: one row each, tap to open; the open one shows its list under it */
  .studio .settings.side .sgrp.fold{margin-bottom:8px;scroll-margin-top:0}
  .studio .settings.side .sgrp.fold>h3{margin:0}
  .studio .settings.side .sgrp.fold>h3>button{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;padding:0 14px;border-radius:12px;background:var(--lst);font:inherit;font-size:14.5px;font-weight:600;color:var(--fg-1, inherit);text-align:left;cursor:pointer}
  .studio .settings.side .sgrp.fold>h3>button>span{flex:1;min-width:0}
  .studio .settings.side .sgrp.fold>h3>button small{font-size:12px;font-weight:500;color:var(--fg-3)}
  .studio .settings.side .sgrp.fold>h3>button ha-icon{flex:none;--mdc-icon-size:20px;opacity:.6;transition:transform .2s}
  .studio .settings.side .sgrp.fold.open>h3>button{border-radius:12px 12px 0 0}
  .studio .settings.side .sgrp.fold.open>h3>button>ha-icon{transform:rotate(180deg)}   /* only the chevron, not the Whole house mark */
  .studio .settings.side .sgrp.fold.open{margin-bottom:14px}
  .studio .settings.side .sgrp.fold.open>.list{border-radius:0 0 12px 12px;border-top:1px solid var(--sep)}
  .studio .settings.side .sgrp.fold.open>:not(h3):not(.list){margin-top:10px}
  .studio .settings.side .sbar{flex:none;display:flex;align-items:center;gap:8px;padding:12px 0 calc(14px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));margin-top:4px}
  .studio .settings.side .sbar .sp{flex:1}
  .studio .settings.side .sbar>button{height:40px;padding:0 16px;border-radius:999px;letter-spacing:1px;text-transform:uppercase;font-size:12px}
  .studio .settings.side .sbar>button.und{width:40px;padding:0;display:grid;place-items:center}
  .studio .settings.side .sbar>button.und ha-icon{--mdc-icon-size:20px}
  .studio .settings.side .sbar>button:disabled{opacity:.35;cursor:default}
  /* Done with an arrow: the arrow opens "save for everyone" (settings.js) */
  .studio .settings.side .sbar .dsplit{position:relative;display:inline-flex}
  .studio .settings.side .sbar .dsplit>button{height:40px;padding:0 14px 0 16px;border-radius:999px 0 0 999px;letter-spacing:1px;text-transform:uppercase;font-size:12px}
  .studio .settings.side .sbar .dsplit>button.dmore{width:34px;padding:0 4px 0 0;border-radius:0 999px 999px 0;display:grid;place-items:center;box-shadow:inset 1px 0 0 color-mix(in srgb,currentColor 28%,transparent)}
  .studio .settings.side .sbar .dsplit>button.dmore ha-icon{--mdc-icon-size:18px;transition:transform .2s}
  .studio .settings.side .sbar .dsplit>button.dmore[aria-expanded="true"] ha-icon{transform:rotate(180deg)}
  .studio .settings.side .sbar .dmenu{position:absolute;right:0;bottom:calc(100% + 8px);z-index:20;width:260px;padding:6px;border-radius:var(--hc-radius-2xl);background:var(--hc-pane-solid);box-shadow:var(--hc-shadow-modal),0 0 0 1px var(--hc-line)}
  .studio .settings.side .sbar .dmenu button{display:flex;align-items:flex-start;gap:12px;width:100%;padding:10px 12px;border:0;border-radius:var(--hc-radius-lg);background:none;color:var(--hc-ink);font:inherit;font-size:13.5px;font-weight:600;text-align:left;cursor:pointer;letter-spacing:0;text-transform:none;height:auto}
  .studio .settings.side .sbar .dmenu button:hover{background:var(--hc-fill-2)}
  .studio .settings.side .sbar .dmenu ha-icon{--mdc-icon-size:20px;flex:none;margin-top:1px}
  .studio .settings.side .sbar .dconf{padding:10px 10px 6px;color:var(--hc-ink);font-size:13.5px}
  .studio .settings.side .sbar .dconf b{display:block;font-weight:700}
  .studio .settings.side .sbar .dconf small{display:block;margin:4px 0 12px;font-size:12px;color:var(--hc-ink-3);line-height:1.4}
  .studio .settings.side .sbar .dconf .dcb{display:flex;gap:6px;justify-content:flex-end}
  .studio .settings.side .sbar .dconf .dcb button{display:inline-flex;align-items:center;justify-content:center;width:auto;height:34px;padding:0 14px;border-radius:999px;background:var(--hc-fill-3);font-size:12px;letter-spacing:.5px;text-transform:uppercase}
  .studio .settings.side .sbar .dconf .dcb button.go{background:var(--hc-ink);color:var(--hc-ink-inverse)}
  .studio .settings.side .sbar .dconf .dcb button.go:hover{background:var(--hc-ink)}
  .studio .settings.side .sbar .dmenu small{display:block;margin-top:3px;font-size:12px;font-weight:500;color:var(--hc-ink-3);line-height:1.35}
  .studio .settings.side .sbar .dirty,.studio .settings.side .sbar .ok{white-space:nowrap}
  /* a phone: undo, the changes, Cancel and Done with its arrow on one line; the list of changes gives way first */
  @media (max-width:600px){
    .studio .settings.side .sbar{gap:6px}
    .studio .settings.side .sbar>button,.studio .settings.side .sbar .dsplit>button:not(.dmore){padding:0 12px;letter-spacing:.4px;flex:none}
    .studio .settings.side .sbar>button.und{padding:0}
    .studio .settings.side .sbar>button.chgb{flex:0 1 auto;min-width:0;overflow:hidden}
    .studio .settings.side .sbar .sp{flex:1 0 0}
    .studio .settings.side .sbar .dsplit{flex:none}
  }
  @media (max-width:380px){ .studio .settings.side .sbar{gap:4px} .studio .settings.side .sbar>button,.studio .settings.side .sbar .dsplit>button:not(.dmore){padding:0 10px;font-size:11px;letter-spacing:0} .settings button.chgb .car{display:none} }
  :host(.classic) .studio{background:var(--k-card2)}
  :host(.classic) .studio .settings.side.page{background:color-mix(in srgb,var(--k-card2) 70%,var(--k-card));border-left-color:rgba(var(--k-rgb),.08)}
  :host(.classic) .studio .stpbtn{background:var(--k-card);color:var(--k-ink);box-shadow:var(--k-sh)}
  :host(.classic) .studio .stmenu{background:var(--k-card);box-shadow:0 18px 50px rgba(0,0,0,.18),0 0 0 1px rgba(var(--k-rgb),.06)}
  :host(.classic) .studio .stmenu button{color:rgba(var(--k-rgb),.8)}
  :host(.classic) .studio .stmenu button:hover{background:rgba(var(--k-rgb),.05)}
  :host(.classic) .studio .stmenu button.on{color:var(--k-ink)}
  /* the "save for everyone" menu above Done: a Classic card, like the other menus here */
  :host(.classic) .studio .settings.side .sbar .dmenu{background:var(--k-card);box-shadow:0 18px 50px rgba(var(--hc-shadow-rgb),calc(.18 * var(--hc-shadow-k))),0 0 0 1px rgba(var(--k-rgb),.06)}
  :host(.classic) .studio .settings.side .sbar .dmenu button,:host(.classic) .studio .settings.side .sbar .dconf{color:var(--k-ink)}
  :host(.classic) .studio .settings.side .sbar .dmenu button:hover{background:rgba(var(--k-rgb),.05)}
  :host(.classic) .studio .settings.side .sbar .dmenu small{color:rgba(var(--k-rgb),.6)}
  :host(.classic) .studio .settings.side .sbar .dconf .dcb button{background:rgba(var(--k-rgb),.07);color:var(--k-ink)}
  :host(.classic) .studio .settings.side .sbar .dconf .dcb button.go,:host(.classic) .studio .settings.side .sbar .dconf .dcb button.go:hover{background:var(--k-ink);color:var(--k-card)}
  :host(.classic) .studio .settings.side .sbar .dsplit>button.dmore{box-shadow:inset 1px 0 0 color-mix(in srgb,var(--k-card) 30%,transparent)}
  :host(.classic) .studio .settings.side:not(.open) .tabs>button.on{background:none;color:var(--k-ink)}
  :host(.classic) .studio .settings.side .tabs>button{color:var(--k-ink)}   /* the list: nothing is picked yet */
  :host(.classic) .studio .settings.side .phead{color:var(--k-ink)}
  :host(.classic) .studio .settings.side .phead .peb{color:rgba(var(--k-rgb),.6)}
  :host(.classic) .studio .settings.side .sbar>button{background:var(--k-card);color:var(--k-ink);box-shadow:var(--k-shs);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .studio .settings.side .sbar>button.primary,:host(.classic) .studio .settings.side .sbar .dsplit>button.primary{background:var(--k-ink);color:var(--k-card)}
  :host(.classic:not(.cdark)) .studio .settings.side .sbar .dirty{color:#b0640f}
  :host(.classic) .studio .stinfo{color:var(--k-ink)}
  @media (max-width:900px){
    .studio{display:block}
    .studio .stage{position:absolute;inset:0;display:block;padding:0}
    .studio .sttop,.studio .stinfo{display:none}
    .studio .sframe{border-radius:0;box-shadow:none}
    .studio .spanel{position:absolute;left:0;right:0;bottom:0;width:auto;height:58%;z-index:3}
    .studio .settings.side.page{padding:16px 14px 0;border-left:0;border-radius:22px 22px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.45)}
    .studio .settings.side .phead{display:none}
    .studio.phed .spanel{height:auto}
    .studio.phed .settings.side.page{-webkit-mask-image:none;mask-image:none;height:auto;overflow:visible;padding-top:0;border-radius:var(--hc-radius-2xl) var(--hc-radius-2xl) 0 0;box-shadow:var(--hc-shadow-modal)}
    .studio.phed:not(.sheet) .settings.side .sbody{display:none}
    .studio.phed .settings.side .sbar{margin-top:0;padding-bottom:calc(6px + var(--sb))}
    .studio .shsc{position:absolute;inset:0;z-index:4;background:rgba(var(--hc-pane-rgb),.55);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));animation:fadeIn .26s ease-out both}
    .studio.sheet .spanel{left:16px;right:16px;top:calc(44px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));bottom:calc(16px + var(--sb));z-index:5;animation:popIn .26s var(--ease) backwards}
    .studio.sheet .settings.side.page{height:100%;box-sizing:border-box;overflow:hidden;padding-top:18px;border-radius:var(--hc-radius-2xl)}
    .studio.sheet .settings.side .sbar{padding:12px 0 14px}
    .studio.sheet .settings.side .scontent{padding:4px 4px 0;border:0;border-radius:0;background:none;box-shadow:none}   /* one surface: the popup itself */
    :host(.classic) .studio.sheet .settings.side.page{background:var(--k-card)}
    .studio .settings.side .shx{position:absolute;top:16px;right:16px;z-index:2;width:36px;height:36px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:var(--hc-fill-3);color:var(--hc-ink);cursor:pointer}
    :host(.classic) .studio .settings.side .shx{background:rgba(var(--k-rgb),.06);color:var(--k-ink)}
    .studio .settings.side .shx ha-icon{--mdc-icon-size:19px}
    .studio.sheet .settings.side .shead{padding-right:46px}
  }
`;
