// Themes: one plain .css file that restyles HaCasa Nova (Settings → Weergave → Thema aanpassen).
//
//   /* HaCasa theme
//      name:    Warm evening
//      author:  Damian
//      version: 1
//      base:    nova            (nova, nova-light, classic or classic-dark: the look underneath)
//   */
//   :host {
//     --hc-accent-color: #f2b63a;    the theme inputs (docs/development.md → Themes)
//   }
//   [part~="card"][part~="on"] { … }   optional custom CSS on the part names (parts.js) and the tokens
//
// No JavaScript and nothing from the internet: @import, external url() and script-like values are refused and the theme
// is not applied (themeCheck). The browser parses the file (CSSStyleSheet), every selector is given the weight of an id
// (:host(:not(#hc-theme))), so a theme always beats Nova's own rules without !important, and the sheet goes last in the
// panel's adopted stylesheets. The settings draft carries the file (config.themeCss), so the studio previews it live.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { INK } from "./tokens.js";
import { PARTS } from "./parts.js";
import { field } from "./settings.js";
import { lookCss, LOOK_INPUTS } from "./theme-look.js";
import { washImage, flatWash, WASH, WASH_A, WASHES } from "./livephoto.js";

/* ---------- the file ---------- */
const HEAD = /^\s*\/\*\s*HaCasa theme\b([\s\S]*?)\*\/\s*/i;
/** { meta: { name, author, version, base }, tokens: { "--hc-x": "value" }, custom: "the CSS after the :host block" } */
export function parseTheme(text = "") {
  const meta = {}, tokens = {};
  let rest = text || "";
  const h = rest.match(HEAD);
  if (h) { for (const m of h[1].matchAll(/^\s*([a-z]+)\s*:\s*(.+?)\s*$/gim)) meta[m[1].toLowerCase()] = m[2]; rest = rest.slice(h[0].length); }
  const m = rest.match(/^\s*:host\s*\{/);
  if (m) {
    let i = m[0].length, depth = 1;
    for (; i < rest.length && depth; i++) { if (rest[i] === "{") depth++; else if (rest[i] === "}") depth--; }
    const body = rest.slice(m[0].length, i - 1);
    for (const d of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+?)\s*(?:;|$)/g)) tokens[d[1]] = d[2];
    rest = rest.slice(i);
  }
  return { meta, tokens, custom: rest.replace(/^\s*\n/, "").trimEnd() };
}
/** only the tokens, remembered for the last file: the panel asks on every render */
let TOK = { text: "", tokens: {} };
export function themeTokens(text = "") { if (text !== TOK.text) TOK = { text, tokens: parseTheme(text).tokens }; return TOK.tokens; }
export function serializeTheme({ meta = {}, tokens = {}, custom = "" }) {
  const head = ["name", "author", "version", "base"].filter(k => meta[k]).map(k => `   ${(k + ":").padEnd(8)} ${meta[k]}`).join("\n");
  const toks = Object.entries(tokens).filter(([, v]) => v != null && v !== "").map(([k, v]) => `  ${k}: ${v};`).join("\n");
  return `/* HaCasa theme\n${head}\n*/\n:host {\n${toks}\n}\n` + (custom.trim() ? "\n" + custom.trim() + "\n" : "");
}

/** the look underneath a theme, and the two settings that make it */
export const BASES = { "nova": {}, "nova-light": { themeMode: "light" }, "classic": { theme: "classic", themeMode: "light" }, "classic-dark": { theme: "classic", themeMode: "dark" } };
export const baseOf = d => d.theme === "classic" ? (d.themeMode === "dark" ? "classic-dark" : "classic") : d.themeMode === "light" ? "nova-light" : "nova";
export const baseFields = b => ({ theme: undefined, themeMode: undefined, ...(BASES[b] || {}) });

/** the inputs a theme sets; everything in INK (tokens.js) is computed from them on every surface */
export const INPUTS = ["--hc-ink-rgb", "--hc-ink-inverse-rgb", "--hc-accent-color", "--hc-on-accent-color", "--hc-accent-soft-color", "--hc-lit-color", "--hc-lit-ink-rgb", "--hc-lit-icof",
  "--hc-surface", "--hc-lit", "--hc-lit-tinted", "--hc-lit-follow", "--hc-radius", "--hc-radius-sm", "--hc-blur", "--hc-gap", "--hc-shadow-rgb", "--hc-shadow-k",
  "--hc-card-shadow-color", "--hc-card-shadow-y", "--hc-card-shadow-blur", "--hc-shadow", "--hc-shade-rgb", "--hc-neutral-rgb", "--hc-pane-rgb", "--hc-pane-2-rgb", "--hc-page", "--hc-font", "--hc-wash",
  "--hc-warn", "--hc-alert", "--hc-ok", "--hc-open", "--hc-heat", ...LOOK_INPUTS];
const DERIVED = new Set([...INK.matchAll(/(--hc-[\w-]+)\s*:/g)].map(m => m[1]));

/* ---------- the check ---------- */
/** { errors, warns }: an error keeps the theme from being applied, a warning only shows in the editor */
export function themeCheck(text = "") {
  const errors = [], warns = [], css = text.replace(/\/\*[\s\S]*?\*\//g, "");
  if (/@import/i.test(css)) errors.push(t("@import is niet toegestaan: een thema laadt geen andere bestanden."));
  if (/url\(\s*(?!['"]?\s*data:)/i.test(css)) errors.push(t("Een thema laadt geen bestanden: url() mag alleen een afbeelding als data: zijn."));
  if (/javascript:|expression\s*\(|<\/?script|<\/style|-moz-binding|behavior\s*:/i.test(css)) errors.push(t("Scripts zijn niet toegestaan in een thema."));
  const { tokens, custom } = parseTheme(text);
  const derived = Object.keys(tokens).filter(k => DERIVED.has(k));
  if (derived.length) warns.push(t("{x} wordt berekend uit de inkt; zet --hc-ink-rgb of een van de thema-invoeren.", { x: derived.join(", ") }));
  const sel = custom.replace(/\{[^{}]*\}/g, "{}").replace(/\[[^\]]*\]/g, "");
  if (/(^|[\s,>+~(}])\.[a-z][\w-]*/i.test(sel)) warns.push(t("Interne klassenamen (.card, .strip…) kunnen bij elke update veranderen. Gebruik [part~=\"…\"]."));
  return { errors, warns };
}

/* ---------- applying ---------- */
const BOOST = ":not(#hc-theme)";
/** split a selector list on its top-level commas */
const splitSel = s => { const out = []; let d = 0, cur = ""; for (const c of s) { if (c === "(" || c === "[") d++; else if (c === ")" || c === "]") d--; if (c === "," && !d) { out.push(cur); cur = ""; } else cur += c; } out.push(cur); return out.map(x => x.trim()).filter(Boolean); };
const boost = sel => splitSel(sel).map(s => {
  const m = s.match(/^:host(\(((?:[^()]|\([^()]*\))*)\))?/);
  if (m) return `:host(${m[2] ? m[2] + BOOST : BOOST})` + s.slice(m[0].length);
  return `:host(${BOOST}) ${s}`;
}).join(", ");
function boostRules(rules) {
  for (const r of rules) {
    if (r instanceof CSSStyleRule) { try { r.selectorText = boost(r.selectorText); } catch { /* a selector the browser keeps as is */ } }
    else if (r.cssRules && !(r instanceof CSSKeyframesRule)) boostRules(r.cssRules);
  }
}
const sheets = new Map();
/** the theme as a stylesheet, or null (nothing to apply, a refused theme, or no constructable stylesheets) */
export function themeSheet(text) {
  if (!text || !text.trim()) return null;
  if (sheets.has(text)) return sheets.get(text);
  let sheet = null;
  if (!themeCheck(text).errors.length && typeof CSSStyleSheet === "function" && "replaceSync" in CSSStyleSheet.prototype) {
    try { sheet = new CSSStyleSheet(); sheet.replaceSync(lookCss(parseTheme(text).tokens) + "\n" + text.replace(HEAD, "")); boostRules(sheet.cssRules); sheet.hcTheme = true; }
    catch (e) { console.warn("[hacasa-nova] theme not applied", e); sheet = null; }
  }
  if (sheets.size > 20) sheets.clear();
  sheets.set(text, sheet);
  return sheet;
}
/** after every render: the panel's theme sheet last in its adopted stylesheets (the studio swaps them for a device) */
export function applyTheme(el, text) {
  const root = el.renderRoot; if (!root || !("adoptedStyleSheets" in root)) return;
  const sheet = themeSheet(text), cur = root.adoptedStyleSheets, others = cur.filter(s => !s.hcTheme);
  const want = sheet ? [...others, sheet] : others;
  if (want.length !== cur.length || want.some((s, i) => s !== cur[i])) root.adoptedStyleSheets = want;
}

/* ---------- colour helpers (the editor's readability check) ---------- */
const hexRgb = h => { h = String(h).replace("#", ""); if (h.length === 3) h = [...h].map(c => c + c).join(""); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0); };
const lum = rgb => rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const over = (fg, a, bg) => fg.map((v, i) => Math.round(v * a + bg[i] * (1 - a)));
const rgbaOf = v => { const m = String(v || "").match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+))?/); return m ? { rgb: [+m[1], +m[2], +m[3]], a: m[4] == null ? 1 : +m[4] } : /^#[0-9a-f]{3,6}$/i.test(v || "") ? { rgb: hexRgb(v), a: 1 } : null; };
const darkOn = hex => ratio([255, 255, 255], hexRgb(hex)) < 3;   // white text would not read on it
const HEX = /^#?[0-9a-f]{6}$/i;
const glassAt = (smoke, a) => `rgba(${smoke ? SMOKE : GLASS},${a})`;   // literal: the surface the editor writes into a theme
// what the editor offers and writes into a theme: theme content, not Nova's own styling
const ACCENTS = ["#f2b63a", "#f2694b", "#7aa7ff", "#8fbf7a", "#c56bff"];   // literal: accent choices
const SURFS = ["#ffffff", "#f4ece0", "#dfe6ea", "#2a2d33", "#0e121e"];   // literal: surface choices
const SHADOW = "#000000", SHADOWS = ["#000000", "#959da5", "#2b2440", "#4a2c17", "#7aa7ff", "#f2b63a"];   // literal: shadow choices
const STATES = { "--hc-open": ["#6f8fd6", "#7db8ff", "#4fa08a"], "--hc-heat": ["#c8502e", "#e2553b", "#e8892a"], "--hc-cool": ["#4f9fd0", "#3f86b5", "#6cc3d5"], "--hc-warn": ["#f2b63a", "#f0a03a", "#e0c04a"], "--hc-alert": ["#f27a5c", "#e2553b", "#d6336c"], "--hc-ok": ["#8fd16a", "#5fae7a", "#4fb3a5"] };   // literal: state colour choices
const LITS = ["#f0a03a", "#ddae7b", "#3d6fd9", "#e8592a", "#8fbf7a"];   // literal: lit card choices
const SMOKE = "14,16,20", GLASS = "255,255,255", INK_DARK = "29,29,31", PICK0 = "#f2b63a", ON_DARK = "#1d1d1f", ON_LIGHT = "#ffffff", ACCENT0 = "rgba(255,255,255,.9)", DARKEN = "brightness(.1)";   // literal: values the editor writes

/* ---------- presets ---------- */
const FONTS = () => ({
  "": t("HaCasa (Hanken Grotesk)"),
  "system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif": t("Systeem"),
  "ui-rounded,\"SF Pro Rounded\",\"Nunito\",system-ui,sans-serif": t("Rond"),
  "ui-serif,Georgia,\"Times New Roman\",serif": t("Schreef"),
  "ui-monospace,\"SF Mono\",Menlo,Consolas,monospace": t("Mono")
});
export const PRESETS = () => [
  { id: "nova", name: "Nova", base: "nova", tokens: {} },
  { id: "nova-light", name: "Nova " + t("licht"), base: "nova-light", tokens: {} },
  { id: "classic", name: "Classic", base: "classic", tokens: {} },
  { id: "classic-dark", name: "Classic " + t("donker"), base: "classic-dark", tokens: {} },
  { id: "midnight", name: "Midnight", base: "nova", tokens: { "--hc-surface": "rgba(14,18,30,.5)", "--hc-accent-color": "#7aa7ff", "--hc-on-accent-color": "#0d1530", "--hc-accent-soft-color": "color-mix(in srgb, #7aa7ff 38%, transparent)", "--hc-lit-color": "#3d6fd9", "--hc-lit-tinted": "#3d6fd9", "--hc-lit-ink-rgb": "255,255,255", "--hc-radius": "16px", "--hc-radius-sm": "12px", "--hc-blur": "24px", "--hc-gap": "10px", "--hc-shadow-k": "1.6" } },   // literal: preset theme values
  { id: "sand", name: "Sand", base: "nova", tokens: { "--hc-surface": "rgba(255,244,228,.16)", "--hc-accent-color": "#ddae7b", "--hc-on-accent-color": "#1d1d1f", "--hc-accent-soft-color": "color-mix(in srgb, #ddae7b 38%, transparent)", "--hc-lit-color": "#ddae7b", "--hc-lit-tinted": "#ddae7b", "--hc-lit-ink-rgb": "29,29,31", "--hc-lit-icof": "brightness(.1)", "--hc-radius": "20px", "--hc-radius-sm": "15px", "--hc-blur": "20px", "--hc-gap": "12px", "--hc-shadow-k": "0" } },   // literal: preset theme values
  { id: "gold", name: "Classic Gold", base: "classic", tokens: { "--hc-accent-color": "#c9964f", "--hc-on-accent-color": "#ffffff", "--hc-lit-color": "#ddae7b", "--hc-lit-ink-rgb": "29,29,31", "--hc-lit-icof": "brightness(.1)" } }   // literal: preset theme values
];
const PRESET_LOOK = { nova: ["rgba(255,255,255,.22)", "rgba(255,255,255,.55)", "linear-gradient(160deg,#6b5a48,#2e2924)"], "nova-light": ["rgba(255,255,255,.7)", "#fff", "linear-gradient(160deg,#c9d6c2,#97a98c)"],   // literal: preset theme values
  classic: ["#fff", "#dd8a4c", "linear-gradient(160deg,#6b5a48,#2e2924)"], "classic-dark": ["#1b1b1d", "#c26f31", "linear-gradient(160deg,#6b5a48,#2e2924)"] };   // literal: preset theme values

/* ---------- gallery ---------- */
export const GALLERY_REPO = "damianeickhoff/HaCasa-themes";
let GAL = null;   // { at, list, error } for this session: only loaded when the Gallery tab opens
async function loadGallery(p) {
  GAL = { loading: true, list: [] }; p.requestUpdate();
  try {
    const r = await fetch(`https://api.github.com/repos/${GALLERY_REPO}/contents/themes`, { headers: { Accept: "application/vnd.github+json" } });
    if (r.status === 404) { GAL = { error: "soon", list: [] }; p.requestUpdate(); return; }
    if (!r.ok) throw new Error(r.status);
    const files = (await r.json()).filter(f => f.type === "file" && f.name.endsWith(".css")).slice(0, 60);
    const list = await Promise.all(files.map(async f => { try { const text = await (await fetch(f.download_url)).text(); if (text.length > 200000) return null; const th = parseTheme(text); return { file: f.name, text, ...th, url: f.html_url }; } catch { return null; } }));
    GAL = { list: list.filter(Boolean), at: Date.now() };
  } catch (e) { GAL = { error: String(e?.message || e), list: [] }; }
  p.requestUpdate();
}

/* ---------- the Theme row in Settings → Weergave: a built-in look, a community theme or your own ---------- */
/** which one is in use: "" (Nova), "classic", "community" (a theme with someone's name on it) or "own" */
export const themeChoice = d => !d.themeCss ? d.theme || "" : parseTheme(d.themeCss).meta.author ? "community" : "own";
/** a theme you made steps aside when you pick another look: kept in the settings, one tap puts it back */
const keepOwn = d => themeChoice(d) === "own" ? { themeKeep: d.themeCss } : {};
/** the fields of the draft for a built-in look; a theme in use (and the light or dark that came with it) goes */
export const builtIn = (d, v) => ({ theme: v, ...(d.themeCss ? { themeMode: undefined, themeCss: undefined, ...keepOwn(d) } : {}) });
export const putBack = d => { const b = parseTheme(d.themeKeep).meta.base; return { themeCss: d.themeKeep, themeKeep: undefined, ...baseFields(BASES[b] ? b : "nova") }; };
/** open the editor on a tab; the gallery loads when it is first looked at (or failed the last time) */
export function openThemes(p, tab = "style") { p.thEd = { tab }; if (tab === "gallery" && (!GAL || GAL.error)) loadGallery(p); }

/* ---------- the editor (Settings → Weergave → Thema aanpassen), in the studio next to the preview ---------- */
export function themeEditor(p) {
  const d = p.draft, text = d.themeCss || "", th = parseTheme(text), tok = th.tokens, base = baseOf(d), ed = p.thEd || { tab: "style" };
  const setEd = patch => { p.thEd = { ...ed, ...patch }; };
  const commit = (patch, quiet = false) => { if (!quiet) p.sundo = [...(p.sundo || []), p.draft].slice(-60); p.draft = { ...p.draft, ...patch }; };
  const write = (next, extra = {}, quiet = false) => {
    const empty = !Object.keys(next.tokens).length && !next.custom.trim();
    commit({ themeCss: empty ? undefined : serializeTheme({ ...next, meta: { name: next.meta.name || t("Mijn thema"), version: next.meta.version || "1", ...next.meta, base: next.meta.base || base } }), ...extra }, quiet);
  };
  const setTok = (patch, extra) => { const tokens = { ...tok }; for (const [k, v] of Object.entries(patch)) { if (v == null || v === "") delete tokens[k]; else tokens[k] = v; } write({ ...th, tokens }, extra); };
  const tab = ed.tab || "style";
  const tabs = [["style", t("Stijl")], ["css", "CSS"], ["share", t("Delen")], ["gallery", t("Galerij")]];
  const { errors, warns } = themeCheck(text);
  return html`<div class="hct">
    <div class="hct-tabs">${tabs.map(([id, l]) => html`<button class=${tab === id ? "on" : ""} @click=${() => { setEd({ tab: id }); if (id === "gallery" && !GAL) loadGallery(p); }}>${l}</button>`)}</div>
    ${errors.length && tab !== "css" ? html`<div class="hct-lint bad">${errors.map(e => html`<p>${e}</p>`)}<p><b>${t("Het thema wordt niet toegepast tot dit is opgelost.")}</b></p></div>` : nothing}
    ${tab === "style" ? styleTab(p, d, th, tok, base, setTok, write)
      : tab === "css" ? cssTab(p, th, write, errors, warns)
      : tab === "share" ? shareTab(p, d, text, th, commit)
      : galleryTab(p, d, ed, setEd, commit)}
  </div>`;
}

export function swatches(cur, list, def, on, label) {
  const custom = cur && !list.includes(cur.toLowerCase());
  return html`<div class="hct-sw">
    ${def ? html`<button class=${!cur ? "on def" : "def"} title=${def} @click=${() => on(null)}><i></i></button>` : nothing}
    ${list.map(c => html`<button class=${cur && cur.toLowerCase() === c ? "on" : ""} title=${c} style=${"--c:" + c} @click=${() => on(c)}><i></i></button>`)}
    <label class=${custom ? "pick on" : "pick"} title=${t("Eigen kleur")} style=${custom ? "--c:" + cur : ""}><i></i><input type="color" .value=${HEX.test(cur || "") ? cur : PICK0} @change=${e => on(e.target.value)} aria-label=${label}></label>
    <input class="hex" type="text" maxlength="7" .value=${cur || ""} placeholder=${def ? def : PICK0.toUpperCase()} aria-label=${label + " (hex)"}
      @change=${e => { const v = e.target.value.trim(); if (!v) on(null); else if (HEX.test(v)) on("#" + v.replace("#", "").toLowerCase()); else e.target.value = cur || ""; }}>
  </div>`;
}
const grp = (title, body, foot) => html`<section class="sgrp"><h3>${title}</h3><div class="list">${body}</div>${foot ? html`<p class="sfoot">${foot}</p>` : nothing}</section>`;
/** a group that folds like the ones in Settings (one open at a time): the finer settings, with how many of them this theme sets */
const more = (p, id, title, keys, tok, setTok, body, foot) => { const n = keys.filter(k => tok[k] != null && !k.endsWith("-ink-rgb")).length, open = p.thEd?.open === id;
  return html`<section class=${open ? "sgrp fold open" : "sgrp fold"}><h3><button aria-expanded=${open ? "true" : "false"} @click=${() => { p.thEd = { ...p.thEd, open: open ? null : id }; }}><span>${title}</span>${n ? html`<em class="hct-n">${n}</em>` : nothing}<ha-icon icon="mdi:chevron-down"></ha-icon></button></h3>
    ${open ? html`<div class="list">${body()}</div>${n ? html`<div class="hct-btns"><button @click=${() => setTok(Object.fromEntries(keys.map(k => [k, null])))}><ha-icon icon="mdi:backup-restore"></ha-icon>${t("Terug naar standaard")}</button></div>` : nothing}${foot ? html`<p class="sfoot">${foot}</p>` : nothing}` : nothing}</section>`; };
const range = (v, min, max, step, unit, on) => html`<span class="hct-rng"><input type="range" min=${min} max=${max} step=${step} .value=${String(v)} @input=${e => on(+e.target.value, true)} @change=${e => on(+e.target.value)}><b>${v}${unit}</b></span>`;

function styleTab(p, d, th, tok, base, setTok, write) {
  const novaBase = base === "nova" || base === "nova-light";
  const presets = PRESETS();
  const named = !th.meta.name || th.meta.name === t("Mijn thema") || presets.some(x => x.name === th.meta.name);   // still a preset's name: follow the new pick
  const pickPreset = pr => write({ ...th, meta: { ...th.meta, base: pr.base, name: named ? pr.name : th.meta.name }, tokens: { ...pr.tokens } }, baseFields(pr.base));
  const isPreset = pr => pr.base === base && JSON.stringify(pr.tokens) === JSON.stringify(tok);
  // live slider: the draft follows while dragging (no undo step), the release makes one step
  const slide = (k, unit, extra) => (v, live) => { const patch = { [k]: v + unit, ...(extra ? extra(v) : {}) }; if (live) { const tokens = { ...tok, ...patch }; p.draft = { ...p.draft, themeCss: serializeTheme({ ...th, meta: { name: t("Mijn thema"), version: "1", ...th.meta, base }, tokens }) }; } else setTok(patch); };
  const px = (k, def) => parseFloat(tok[k] ?? def);
  const accent = tok["--hc-accent-color"], lit = tok["--hc-lit-color"];
  const { smoke, surfA } = surfaceOf(tok, base), checks = readability(tok, base);
  return styleBody(p, th, tok, base, novaBase, presets, isPreset, pickPreset, slide, px, accent, lit, smoke, surfA, checks, setTok);
}
const surfaceOf = (tok, base) => { const surf = rgbaOf(tok["--hc-surface"]); return { surf, smoke: !!surf && lum(surf.rgb) < .2, surfA: surf ? Math.round(surf.a * 100) : base === "nova-light" ? 58 : 10 }; };
/** [label, ratio, minimum]: the ink over a card over a typical photo (mid brown-grey), the lit card and the accent */
export function readability(tok, base) {
  const accent = tok["--hc-accent-color"], lit = tok["--hc-lit-color"], { surf, surfA } = surfaceOf(tok, base);
  const photo = base === "nova-light" ? [205, 210, 200] : [59, 55, 51];
  const ink = base === "nova-light" || base === "classic" ? [29, 29, 31] : [255, 255, 255];
  const card = base === "classic" ? [255, 255, 255] : base === "classic-dark" ? [27, 27, 29] : over(surf ? surf.rgb : base === "nova-light" ? [255, 255, 255] : [255, 255, 255], surfA / 100, photo);
  const litBg = lit ? hexRgb(lit) : base === "classic" ? [221, 138, 76] : base === "classic-dark" ? [194, 111, 49] : over([255, 255, 255], base === "nova-light" ? .95 : .34, photo);
  const litInk = tok["--hc-lit-ink-rgb"] ? tok["--hc-lit-ink-rgb"].split(",").map(Number) : base.startsWith("classic") ? [255, 255, 255] : ink;
  const checks = [[t("Tekst op kaarten"), ratio(ink, card), 4.5], [t("Tekst op brandende kaarten"), ratio(litInk, litBg), 4.5]];
  const photoInk = k => (tok[k] || "").split(",").map(Number);   // the finer surfaces, when the theme sets them
  for (const [k, l] of [["--hc-off", t("Tekst op kaarten")], ["--hc-pill", t("Tekst op pillen")], ["--hc-bar", t("Tekst in de bovenbalk")], ["--hc-popup", t("Tekst in popups")]]) {
    const s = rgbaOf(tok[k + (k === "--hc-off" ? "-color" : "-surface")]), i = photoInk(k + "-ink-rgb");
    if (!s || i.length !== 3) continue;
    const row = [l, ratio(i, over(s.rgb, s.a, photo)), 4.5];
    if (k === "--hc-off") checks[0] = row; else checks.push(row);
  }
  if (accent) checks.push([t("Tekst op de accentkleur"), ratio(darkOn(accent) ? [29, 29, 31] : [255, 255, 255], hexRgb(accent)), 4.5]);
  return checks;
}
function styleBody(p, th, tok, base, novaBase, presets, isPreset, pickPreset, slide, px, accent, lit, smoke, surfA, checks, setTok) {
  return html`
    ${grp(t("Begin bij"), html`<div class="hct-pre">${presets.map(pr => { const [c, l, bg] = PRESET_LOOK[pr.base], cc = pr.tokens["--hc-surface"] || c, ll = pr.tokens["--hc-lit-color"] || l;
      return html`<button class=${isPreset(pr) ? "on" : ""} @click=${() => pickPreset(pr)}><span class="pv" style=${`background:${bg}`}><i style=${`background:${ll};border-radius:${Math.max(2, parseFloat(pr.tokens["--hc-radius"] || (pr.base.startsWith("classic") ? 22 : 8)) / 2.5)}px`}></i><i style=${`background:${cc};border-radius:${Math.max(2, parseFloat(pr.tokens["--hc-radius"] || (pr.base.startsWith("classic") ? 22 : 8)) / 2.5)}px`}></i></span><b>${pr.name}</b></button>`; })}</div>`,
      t("Kiest de basis en zet alle kleuren en vormen terug; je eigen CSS blijft staan."))}
    ${grp(t("Kleuren"), html`
      ${field(t("Accent"), swatches(accent, ACCENTS, t("standaard"), c => setTok(c ? { "--hc-accent-color": c, "--hc-on-accent-color": darkOn(c) ? ON_DARK : ON_LIGHT, "--hc-accent-soft-color": `color-mix(in srgb, ${c} 38%, transparent)` } : { "--hc-accent-color": null, "--hc-on-accent-color": null, "--hc-accent-soft-color": null }), t("Accent")), t("actieve kamer, knoppen die aan staan, wat gekozen is"))}
      ${field(t("Brandende kaarten"), swatches(lit, LITS, novaBase ? t("glas") : t("standaard"), c => setTok(c ? { "--hc-lit-color": c, "--hc-lit-tinted": c, "--hc-lit-ink-rgb": darkOn(c) ? INK_DARK : GLASS, "--hc-lit-icof": darkOn(c) ? DARKEN : null } : { "--hc-lit-color": null, "--hc-lit-tinted": null, "--hc-lit-ink-rgb": null, "--hc-lit-icof": null }), t("Brandende kaarten")), t("lampen en schakelaars die aan staan; de tekst wordt vanzelf donker op een lichte kleur"))}
      ${novaBase ? field(t("Lampen in hun eigen kleur"), html`<input type="checkbox" .checked=${tok["--hc-lit-follow"] !== "0%"} @change=${e => setTok({ "--hc-lit-follow": e.target.checked ? null : "0%" })}>`, t("een gekleurde lamp kleurt zijn kaart een beetje mee")) : nothing}
    `)}
    ${novaBase ? grp(t("Glas"), html`
      ${base === "nova" ? field(t("Soort glas"), html`<div class="seg">${[["", t("licht")], ["smoke", t("rook")]].map(([v, l]) => html`<button class=${(smoke ? "smoke" : "") === v ? "on" : ""} @click=${() => setTok({ "--hc-surface": v ? glassAt(true, Math.max(.3, surfA / 100)) : null })}>${l}</button>`)}</div>`) : nothing}
      ${field(t("Dekking"), range(surfA, 0, 90, 1, "%", (v, live) => slide("--hc-surface", "")(glassAt(smoke, v / 100), live)), t("hoeveel van de foto door de kaarten heen schijnt"))}
      ${field(t("Vervaging"), range(px("--hc-blur", 16), 0, 40, 1, "px", slide("--hc-blur", "px")))}
    `) : nothing}
    ${overlay(p, tok, setTok, th, base)}
    ${grp(t("Vorm en ruimte"), html`
      ${novaBase ? field(t("Hoeken"), range(px("--hc-radius", 8), 0, 28, 1, "px", slide("--hc-radius", "px", v => ({ "--hc-radius-sm": Math.round(v * .75) + "px" })))) : nothing}
      ${field(t("Ruimte tussen kaarten"), range(px("--hc-gap", 6), 0, 24, 1, "px", slide("--hc-gap", "px")))}
      ${field(t("Lettertype"), html`<select @change=${e => setTok({ "--hc-font": e.target.value || null })}>${Object.entries(FONTS()).map(([v, l]) => html`<option value=${v} ?selected=${(tok["--hc-font"] || "") === v}>${l}</option>`)}</select>`, t("alleen lettertypen die al op je apparaat staan; er wordt niets van internet geladen"))}
    `)}
    ${shadow(tok, base, novaBase, slide, px, setTok)}
    ${finer(p, tok, base, novaBase, slide, px, setTok)}
    ${grp(t("Leesbaarheid"), html`<div class="hct-read">${checks.map(([l, r, min]) => html`<div><i class=${r >= min ? "ok" : r >= min * .75 ? "meh" : "bad"}></i><span>${l}</span><b>${r.toFixed(1)}:1</b></div>`)}</div>`,
      t("Gemeten over een gemiddelde foto. 4,5:1 leest goed; daaronder krijg je een waarschuwing als je het thema deelt."))}`;
}

/** the overlay between the background and the cards (--hc-wash): the look's own, one colour, or none. A page or the default
 *  background may have one of its own, which goes first: choosing one here takes the default background's away, and a page that
 *  keeps its own is named, with a button to let them all follow */
function overlay(p, tok, setTok, th, base) {
  const v = tok["--hc-wash"], kind = v == null ? "" : v === "none" ? "off" : "own", c = kind === "own" && flatWash(v) ? rgbaOf(v) : null;
  const hex = c ? "#" + c.rgb.map(x => x.toString(16).padStart(2, "0")).join("") : null, a = c ? Math.round(c.a * 100) : WASH_A;   // neither: a gradient written by hand in the CSS tab
  const d = p.draft, bare = o => ({ ...o, wash: undefined, washColor: undefined, washA: undefined }), own = o => !!o?.wash && o.wash !== "theme", def = own(d.pageBg), pages = Object.keys(d.pages || {}).filter(k => own(d.pages[k]));
  const free = def ? { pageBg: bare(d.pageBg) } : {};
  const put = (w, live) => { if (live) p.draft = { ...p.draft, ...free, themeCss: serializeTheme({ ...th, meta: { name: t("Mijn thema"), version: "1", ...th.meta, base }, tokens: { ...tok, "--hc-wash": w } }) }; else setTok({ "--hc-wash": w }, free); };
  const names = pages.map(k => k === "home" ? t("Startpagina") : p.rooms.find(r => r.id === k)?.name || k);
  return grp(t("Overlay"), html`
    ${field(t("Over de achtergrond"), html`<div class="seg">${[["", t("standaard")], ["own", t("eigen")], ["off", t("uit")]].map(([k, l]) => html`<button class=${kind === k && !def ? "on" : ""} @click=${() => { if (k !== kind || def) put(k === "own" ? (kind === "own" ? v : washImage(WASH, WASH_A)) : k === "off" ? "none" : null); }}>${l}</button>`)}</div>`, def ? t("nu geldt de overlay van de standaardachtergrond (Instellingen → Pagina's); wat je hier kiest, komt daarvoor in de plaats") : t("een waas over de foto, zodat de tekst goed leest; een pagina kan een eigen overlay kiezen"))}
    ${kind === "own" ? html`${field(t("Kleur"), swatches(hex, WASHES, "", x => put(washImage(x || WASH, a)), t("Kleur van de overlay")))}
      ${field(t("Dekking"), range(a, 0, 100, 1, "%", (x, live) => put(washImage(hex || WASH, x), live)), t("0% = onzichtbaar, 100% = alleen de kleur"))}` : nothing}
    ${pages.length ? html`<div class="hct-pgs"><span>${t("Met een eigen overlay: {s}", { s: names.join(", ") })}</span><button @click=${() => setTok({}, { ...free, pages: Object.fromEntries(Object.entries(d.pages).map(([k, o]) => [k, pages.includes(k) ? bare(o) : o])) })}>${t("Laat ze het thema volgen")}</button></div>` : nothing}`);
}

/** the shadow under cards, pills and the top bar: one of three strengths (--hc-shadow-k, every shadow), or a colour, blur and distance of
 *  your own. The sliders stop where the row of cards (it scrolls, so it clips) would cut the shadow off */
function shadow(tok, base, novaBase, slide, px, setTok) {
  const C = "--hc-card-shadow-color", Y = "--hc-card-shadow-y", B = "--hc-card-shadow-blur", K = "--hc-shadow-k", y0 = novaBase ? 12 : 8, b0 = novaBase ? 32 : 24;
  const own = [C, Y, B].some(k => tok[k] != null), k0 = own ? "own" : tok[K] ?? "", c = rgbaOf(tok[C]) || { rgb: hexRgb(SHADOW), a: .35 };
  const hex = "#" + c.rgb.map(v => v.toString(16).padStart(2, "0")).join(""), col = (h, a) => `rgba(${hexRgb(h).join(",")},${a})`;
  const pick = v => setTok(v === "own" ? { [K]: null, [C]: col(SHADOW, .35), [Y]: y0 + "px", [B]: b0 + "px" } : { [K]: v || null, [C]: null, [Y]: null, [B]: null });
  return grp(t("Schaduw"), html`
    ${field(t("Onder de kaarten"), html`<div class="seg">${[["0", t("geen")], ["", t("zacht")], ["2", t("sterk")], ["own", t("eigen")]].map(([v, l]) => html`<button class=${k0 === v ? "on" : ""} @click=${() => { if (v !== k0) pick(v); }}>${l}</button>`)}</div>`, t("ook onder de pillen en de bovenbalk"))}
    ${own ? html`${field(t("Kleur"), swatches(hex, SHADOWS, "", x => setTok({ [C]: col(x || SHADOW, c.a) }), t("Kleur van de schaduw")))}
      ${field(t("Dekking"), range(Math.round(c.a * 100), 0, 100, 1, "%", (v, live) => slide(C, "")(col(hex, v / 100), live)))}
      ${field(t("Vervaging"), range(px(B, b0), 0, 40, 1, "px", slide(B, "px")), t("0 = een harde rand"))}
      ${field(t("Afstand"), range(px(Y, y0), 0, 24, 1, "px", slide(Y, "px")), t("hoe ver de schaduw onder de kaart valt; 0 = een gloed rondom"))}` : nothing}`);
}

/** corners and borders per kind, sizes, state colours, pills, top bar, popups and icons (theme-look.js) */
function finer(p, tok, base, novaBase, slide, px, setTok) {
  const R = novaBase ? px("--hc-radius", 8) : 22, light = base === "nova-light" || base === "classic";
  const photo = base === "nova-light" ? [205, 210, 200] : [59, 55, 51];   // the average photo of the readability check
  const inkOn = (hex, a = 1) => ratio([255, 255, 255], over(hexRgb(hex), a, photo)) < 3 ? INK_DARK : GLASS;
  const rng = (label, k, def, min, max, step, unit, sub) => field(label, range(px(k, def), min, max, step, unit, slide(k, unit)), sub);
  const pct = (label, k, min, max, sub) => field(label, range(Math.round(px(k, 1) * 100), min, max, 5, "%", (v, live) => slide(k, "")(v / 100, live)), sub);
  // a surface: its colour, how much of it, and the ink that reads on it
  const surface = (k, a0) => { const s = rgbaOf(tok[k + "-surface"]), hex = s ? "#" + s.rgb.map(v => v.toString(16).padStart(2, "0")).join("") : null, a = s ? s.a : a0;
    const put = (h, al) => ({ [k + "-surface"]: `rgba(${hexRgb(h).join(",")},${al})`, [k + "-ink-rgb"]: inkOn(h, al) });
    return html`${field(t("Kleur"), swatches(hex, SURFS, t("standaard"), c => setTok(c ? put(c, a) : { [k + "-surface"]: null, [k + "-ink-rgb"]: null }), t("Kleur")), t("de tekst wordt vanzelf licht of donker"))}
      ${hex ? field(t("Dekking"), range(Math.round(a * 100), 10, 100, 1, "%", (v, live) => slide(k + "-surface", "", () => ({ [k + "-ink-rgb"]: inkOn(hex, v / 100) }))(`rgba(${s.rgb.join(",")},${v / 100})`, live))) : nothing}`; };
  const state = (label, k, card, sub) => field(label, swatches(tok[k], STATES[k], t("standaard"), c => setTok({ [k]: c, ...(card ? { [k + "-ink-rgb"]: c ? inkOn(c) : null } : {}) }), label), sub);
  const border = k => html`${rng(t("Randdikte"), k + "-width", novaBase ? 1 : 0, 0, 6, 1, "px")}
    ${field(t("Randkleur"), swatches(tok[k + "-color"], SURFS, t("standaard"), c => setTok({ [k + "-color"]: c, ...(c && !novaBase && tok[k + "-width"] == null ? { [k + "-width"]: "1px" } : {}) }), t("Randkleur")))}`;
  const m = (title, keys, body, foot) => more(p, keys[0], title, keys.map(k => "--hc-" + k), tok, setTok, body, foot);
  return html`
    ${m(t("Kaarten"), ["card-radius", "card-border-width", "card-border-color", "card-scale"], () => html`
      ${rng(t("Hoeken"), "--hc-card-radius", R, 0, 40, 1, "px")}
      ${border("--hc-card-border")}
      ${pct(t("Grootte"), "--hc-card-scale", 80, 120, t("op een tablet of computer, met één rij kaarten"))}`)}
    ${m(t("Tekst en iconen"), ["title-k", "value-k", "small-k", "icon-k", "icon-bg"], () => html`
      ${pct(t("Naam"), "--hc-title-k", 80, 140)}
      ${pct(t("Waarde"), "--hc-value-k", 70, 130, t("het grote getal op een kaart"))}
      ${pct(t("Kleine tekst"), "--hc-small-k", 80, 140)}
      ${pct(t("Iconen"), "--hc-icon-k", 70, 130)}
      ${field(t("Cirkel achter het icoon"), swatches(tok["--hc-icon-bg"], SURFS, t("geen"), c => setTok({ "--hc-icon-bg": c }), t("Cirkel achter het icoon")))}`)}
    ${m(t("Kleuren per toestand"), ["off-color", "off-ink-rgb", "open", "open-ink-rgb", "heat", "heat-ink-rgb", "cool", "cool-ink-rgb", "warn", "alert", "ok"], () => html`
      ${field(t("Uit"), swatches(tok["--hc-off-color"], SURFS, t("standaard"), c => setTok({ "--hc-off-color": c, "--hc-off-ink-rgb": c ? inkOn(c) : null }), t("Uit")), t("kaarten van wat niet aan staat"))}
      ${state(t("Open"), "--hc-open", true, t("gordijnen, deuren en ramen"))}
      ${state(t("Verwarmen"), "--hc-heat", true)}
      ${state(t("Koelen"), "--hc-cool", true)}
      ${state(t("Let op"), "--hc-warn")}
      ${state(t("Alarm"), "--hc-alert")}
      ${state(t("In orde"), "--hc-ok")}`, t("Wat aan staat kies je hierboven bij Brandende kaarten."))}
    ${m(t("Pillen"), ["pill-surface", "pill-ink-rgb", "pill-blur", "pill-radius", "pill-border-width", "pill-border-color"], () => html`
      ${surface("--hc-pill", light ? .9 : .5)}
      ${rng(t("Vervaging"), "--hc-pill-blur", novaBase ? 16 : 0, 0, 40, 1, "px")}
      ${rng(t("Hoeken"), "--hc-pill-radius", 23, 0, 23, 1, "px")}
      ${border("--hc-pill-border")}`, t("De bovenbalk volgt de pillen, tot je hem hieronder zelf instelt."))}
    ${m(t("Bovenbalk"), ["bar-surface", "bar-ink-rgb", "bar-blur", "bar-radius"], () => html`
      ${surface("--hc-bar", light ? .9 : .5)}
      ${rng(t("Vervaging"), "--hc-bar-blur", px("--hc-pill-blur", novaBase ? 24 : 0), 0, 40, 1, "px")}
      ${rng(t("Hoeken"), "--hc-bar-radius", px("--hc-pill-radius", 23), 0, 23, 1, "px")}`)}
    ${m(t("Popups en instellingen"), ["popup-surface", "popup-ink-rgb", "popup-blur", "popup-radius", "button-radius"], () => html`
      ${surface("--hc-popup", light ? .9 : .7)}
      ${rng(t("Vervaging"), "--hc-popup-blur", novaBase ? 24 : 0, 0, 60, 1, "px")}
      ${rng(t("Hoeken"), "--hc-popup-radius", novaBase ? R + 2 : 24, 0, 40, 1, "px")}
      ${rng(t("Hoeken van knoppen"), "--hc-button-radius", novaBase ? px("--hc-radius-sm", 6) : 10, 0, 32, 1, "px", t("op kaarten en in popups"))}`)}`;
}

function cssTab(p, th, write, errors, warns) {
  const insert = sel => { write({ ...th, custom: (th.custom ? th.custom + "\n\n" : "") + `${sel} {\n  \n}` }); };
  const names = [...new Set(PARTS.flatMap(([, part, st]) => [part]))];
  return html`
    ${grp(t("Eigen CSS"), html`<div class="hct-css">
      <textarea spellcheck="false" .value=${th.custom} placeholder=${"[part~=\"card\"][part~=\"on\"] {\n  box-shadow: 0 0 0 2px var(--hc-accent);\n}"}
        @input=${e => { const v = e.target.value; clearTimeout(p._thCssT); p._thCssT = setTimeout(() => write({ ...th, custom: v }, {}, true), 350); }}
        @change=${e => { clearTimeout(p._thCssT); write({ ...th, custom: e.target.value }); }}></textarea>
      <div class=${errors.length ? "hct-lint bad" : warns.length ? "hct-lint warn" : "hct-lint ok"}>${errors.length || warns.length ? [...errors, ...warns].map(x => html`<p>${x}</p>`) : html`<p>${t("Ziet er veilig uit: alleen binnen HaCasa, geen scripts, niets van internet.")}</p>`}</div>
    </div>`, t("Werkt alleen binnen HaCasa. Gebruik de onderdelen hieronder en de --hc-* kleuren: die blijven werken na een update, interne klassenamen niet."))}
    ${grp(t("Partnamen"), html`<div class="hct-parts">${names.map(n => html`<button @click=${() => insert(`[part~="${n}"]`)}>${n}</button>`)}</div>`,
      t("Tik om een regel toe te voegen. Een kaart heeft ook zijn soort en toestand: [part~=\"card\"][part~=\"light\"][part~=\"on\"] is een lamp die aan staat."))}`;
}

function shareTab(p, d, text, th, commit) {
  const name = (th.meta.name || "hacasa-theme").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "hacasa-theme";
  const download = () => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/css" })); a.download = name + ".css"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  const copy = async () => { try { await navigator.clipboard.writeText(text); p.showToast?.(t("Thema gekopieerd")); } catch { p.showToast?.(t("Kopiëren lukte niet; kies de tekst en kopieer hem zelf")); } };
  const use = (v, from) => {
    const x = (v || "").trim(); if (!x) return;
    if (!/:host\s*\{|\[part|--hc-/.test(x)) { p.showToast?.(t("Dit lijkt geen HaCasa-thema")); return; }
    const m = parseTheme(x), b = BASES[m.meta.base] ? m.meta.base : baseOf(d);
    commit({ themeCss: x, ...baseFields(b) });
    p.showToast?.(t("Thema {name} geladen: kijk in het voorbeeld en sla op", { name: m.meta.name || from || "" }));
  };
  const rename = v => { if (!text) return; commit({ themeCss: serializeTheme({ ...th, meta: { ...th.meta, name: v || t("Mijn thema") } }) }); };
  const low = text ? readability(th.tokens, baseOf(d)).filter(([, r, min]) => r < min) : [];
  return html`
    ${low.length ? html`<div class="hct-lint warn"><p>${t("Slecht leesbaar: {what}. Anderen zien dit ook; kies een andere kleur op het tabblad Stijl.", { what: low.map(([l, r]) => `${l.toLowerCase()} ${r.toFixed(1)}:1`).join(", ") })}</p></div>` : nothing}
    ${grp(t("Je thema"), html`
      ${field(t("Naam"), html`<input type="text" .value=${th.meta.name || ""} placeholder=${t("Mijn thema")} ?disabled=${!text} @change=${e => rename(e.target.value.trim())}>`)}
      <div class="hct-file"><textarea readonly spellcheck="false" .value=${text || t("/* Nog geen thema: kies iets op het tabblad Stijl. */")}></textarea>
      <div class="hct-btns"><button ?disabled=${!text} @click=${download}><ha-icon icon="mdi:download"></ha-icon>${t("Download .css")}</button><button ?disabled=${!text} @click=${copy}><ha-icon icon="mdi:content-copy"></ha-icon>${t("Kopieer")}</button>
        <button ?disabled=${!text} @click=${() => commit({ themeCss: undefined, theme: undefined, themeMode: undefined })}><ha-icon icon="mdi:backup-restore"></ha-icon>${t("Terug naar Nova")}</button></div></div>`,
      t("Een thema is één gewoon CSS-bestand: stuur het door, of zet het in de galerij."))}
    ${grp(t("Importeren"), html`<div class="hct-imp">
      <label class="hct-drop" @dragover=${e => e.preventDefault()} @drop=${async e => { e.preventDefault(); const f = e.dataTransfer?.files?.[0]; if (f) use(await f.text(), f.name); }}>
        <ha-icon icon="mdi:file-upload-outline"></ha-icon><span>${t("Sleep een .css-thema hierheen of kies een bestand")}</span>
        <input type="file" accept=".css,text/css" @change=${async e => { const f = e.target.files?.[0]; if (f) use(await f.text(), f.name); e.target.value = ""; }}></label>
      <textarea spellcheck="false" placeholder=${t("…of plak de tekst van een thema hier")} @change=${e => { use(e.target.value); e.target.value = ""; }}></textarea>
    </div>`, t("Je ziet het thema meteen in het voorbeeld. Opslaan maakt het definitief; Annuleren zet alles terug."))}
    ${grp(t("In de galerij zetten"), html`<p class="hct-p">${t("De galerij is een openbare GitHub-repository. Voeg je .css-bestand toe met een pull request; een thema met eigen CSS wordt eerst door iemand gelezen.")}</p>
      <div class="hct-btns"><a class="btn" href=${`https://github.com/${GALLERY_REPO}`} target="_blank" rel="noopener"><ha-icon icon="mdi:github"></ha-icon>${t("Naar GitHub")}</a></div>`)}`;
}

function galleryTab(p, d, ed, setEd, commit) {
  const q = (ed.q || "").toLowerCase().trim();
  const cur = parseTheme(d.themeCss || "").meta.name;
  const list = (GAL?.list || []).filter(x => !q || (x.meta.name || x.file).toLowerCase().includes(q) || (x.meta.author || "").toLowerCase().includes(q));
  const tryIt = x => { commit({ ...keepOwn(d), themeCss: x.text, ...baseFields(BASES[x.meta.base] ? x.meta.base : "nova") }); p.showToast?.(t("Thema {name} in het voorbeeld: sla op om het te houden", { name: x.meta.name || x.file })); };
  return html`
    <p class="hct-p">${t("De galerij is een openbare GitHub-repository. HaCasa laadt hem pas als je dit tabblad opent. Thema's met eigen CSS zijn door iemand gelezen voordat ze erin kwamen.")}</p>
    <label class="ssearch hct-q"><ha-icon icon="mdi:magnify"></ha-icon><input type="search" .value=${ed.q || ""} placeholder=${t("Zoek thema's")} @input=${e => setEd({ q: e.target.value })}></label>
    ${!GAL || GAL.loading ? html`<p class="hct-p">${t("Galerij laden…")}</p>`
      : GAL.error === "soon" ? html`<p class="hct-p">${t("De galerij is er nog niet. Deel je thema intussen als bestand.")}</p>`
      : GAL.error ? html`<p class="hct-p">${t("De galerij kon niet laden ({e}).", { e: GAL.error })} <button class="hct-link" @click=${() => loadGallery(p)}>${t("Opnieuw")}</button></p>`
      : !list.length ? html`<p class="hct-p">${t("Geen thema's gevonden.")}</p>`
      : html`<div class="hct-gal">${list.map(x => { const tk = x.tokens, [c, l, bg] = PRESET_LOOK[BASES[x.meta.base] ? x.meta.base : "nova"], on = cur && cur === x.meta.name;
        return html`<div class=${on ? "hct-gi on" : "hct-gi"}>
          <span class="pv" style=${`background:${bg}`}><i style=${`background:${tk["--hc-lit-color"] || l}`}></i><i style=${`background:${tk["--hc-surface"] || c}`}></i><em style=${`background:${tk["--hc-accent-color"] || ACCENT0}`}></em></span>
          <b>${x.meta.name || x.file}</b><small>${x.meta.author ? t("door {who}", { who: x.meta.author }) : x.file}${x.custom.trim() ? html` <i class="tag">CSS</i>` : nothing}</small>
          <button class=${on ? "on" : ""} @click=${() => tryIt(x)}>${on ? t("In gebruik") : t("Probeer")}</button></div>`; })}</div>`}`;
}

export const themeStyles = `
  .settings .hct-open{display:inline-flex;align-items:center;gap:8px;justify-self:end;height:36px;padding:0 8px 0 14px;border:0;border-radius:999px;background:var(--hc-fill-3);color:var(--fg);font:inherit;font-size:13px;font-weight:600;cursor:pointer;--mdc-icon-size:18px}
  .settings .hct-open:hover{background:var(--hc-fill-4)}
  .settings .hct-open.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .settings .hct-own{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:6px;justify-self:end}
  :is(.settings .seg,.stdev) .lkdot{display:inline-block;width:6px;height:6px;margin-left:6px;border-radius:50%;background:currentColor;vertical-align:middle;opacity:.7}   /* a kind of device with a look of its own (looks.js) */
  .settings .f .lkown{all:unset;display:inline-grid;place-items:center;width:22px;height:22px;margin-left:6px;border-radius:50%;background:var(--hc-fill-1);color:var(--hc-ink);cursor:pointer;vertical-align:middle}   /* a setting this kind of device has of its own: tap = back to all devices */
  .settings .f .lkown ha-icon{--mdc-icon-size:14px}
  .settings .f .lkown:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  .settings.side .hct-own{justify-content:flex-start;justify-self:start}
  .hct{display:flex;flex-direction:column;gap:14px}
  .hct-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:4px;border-radius:999px;background:var(--lst)}
  .hct-tabs button{height:34px;border:0;border-radius:999px;background:none;color:var(--fg-2);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .hct-tabs button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .hct-pre{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px;padding:10px}
  .hct-pre button{display:flex;flex-direction:column;gap:6px;padding:6px;border:0;border-radius:var(--hc-radius-lg);background:var(--hc-fill-1);color:var(--fg);font:inherit;font-size:12px;text-align:left;cursor:pointer}
  .hct-pre button.on{box-shadow:inset 0 0 0 2px var(--acc)}
  .hct-pre .pv,.hct-gal .pv{position:relative;display:flex;align-items:flex-end;gap:4px;height:46px;padding:6px;border-radius:var(--hc-radius);box-sizing:border-box}
  .hct-pre .pv i,.hct-gal .pv i{display:block;width:24px;height:18px}
  .hct-n{min-width:20px;padding:0 6px;margin-left:auto;border-radius:999px;background:var(--acc);color:white;font-size:11.5px;font-style:normal;font-weight:700;line-height:20px;text-align:center}   /* literal: on the settings accent */
  .hct .sgrp.fold .hct-btns{padding:10px 0 0}
  .hct-sw{display:flex;flex-wrap:wrap;align-items:center;gap:6px;justify-content:flex-end}
  .hct-sw>button,.hct-sw>.pick{position:relative;width:28px;height:28px;padding:0;border:2px solid transparent;border-radius:50%;background:none;cursor:pointer;display:grid;place-items:center}
  .hct-sw>button i,.hct-sw>.pick i{display:block;width:20px;height:20px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px var(--hc-line)}
  .hct-sw>button.def i{background:linear-gradient(135deg,rgba(var(--hc-ink-rgb),.7),rgba(var(--hc-ink-rgb),.2))}
  .hct-sw>.pick:not(.on) i{background:conic-gradient(#f2694b,#f2b63a,#8fbf7a,#7aa7ff,#c56bff,#f2694b)}   /* literal: the colour wheel of the picker */
  .hct-sw>.on{border-color:var(--fg)}
  .hct-sw input[type=color]{position:absolute;inset:0;opacity:0;cursor:pointer}
  .hct-sw input.hex{width:84px;font-family:ui-monospace,monospace;text-transform:uppercase}
  .hct-rng{display:flex;align-items:center;gap:10px;justify-self:end}
  .settings.side .hct-rng{justify-self:stretch}
  .settings.side .hct-rng input{flex:1;min-width:0;width:auto;margin:0}
  .settings.side .hct-sw{justify-content:flex-start}
  .hct-pgs{display:flex;flex-direction:column;align-items:flex-start;gap:8px;padding:12px 14px;color:var(--fg-2);font-size:13px;line-height:1.45}
  .hct-pgs button{height:32px;padding:0 12px;border:0;border-radius:999px;background:var(--hc-fill-3);color:var(--fg);font:inherit;font-weight:600;cursor:pointer}
  .hct-rng input{width:140px;accent-color:var(--acc)}
  .hct-rng b{min-width:44px;text-align:right;font-variant-numeric:tabular-nums;font-weight:600}
  .hct-read{display:flex;flex-direction:column;gap:2px;padding:6px 14px}
  .hct-read div{display:flex;align-items:center;gap:10px;padding:6px 0}
  .hct-read span{flex:1}
  .hct-read i{width:10px;height:10px;border-radius:50%;background:var(--hc-ok)}
  .hct-read i.meh{background:var(--hc-warn)} .hct-read i.bad{background:var(--hc-alert)}
  .hct-css,.hct-file,.hct-imp{display:flex;flex-direction:column;gap:10px;padding:12px}
  .hct textarea{width:100%;min-height:220px;box-sizing:border-box;padding:12px;border:1px solid var(--sep);border-radius:var(--hc-radius-lg);background:rgba(var(--hc-shade-rgb),.18);color:var(--fg);font:12.5px/1.55 ui-monospace,"SF Mono",Menlo,Consolas,monospace;resize:vertical;tab-size:2}
  .hct-imp textarea{min-height:90px}
  .hct-lint{display:flex;flex-direction:column;gap:4px;padding:10px 14px;border-radius:var(--hc-radius-lg);font-size:13px;line-height:1.45}
  .hct-lint p{margin:0}
  .hct-lint.ok{background:color-mix(in srgb, var(--hc-ok) 14%, transparent)}
  .hct-lint.warn{background:color-mix(in srgb, var(--hc-warn) 16%, transparent)}
  .hct-lint.bad{background:color-mix(in srgb, var(--hc-alert) 18%, transparent)}
  .hct-parts{display:flex;flex-wrap:wrap;gap:6px;padding:12px}
  .hct-parts button{height:28px;padding:0 10px;border:0;border-radius:999px;background:var(--hc-fill-2);color:var(--fg);font:12px ui-monospace,monospace;cursor:pointer}
  .hct-parts button:hover{background:var(--hc-fill-4)}
  .hct-btns{display:flex;flex-wrap:wrap;gap:8px}
  .hct-btns button,.hct-btns a.btn{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--hc-fill-3);color:var(--fg);font:inherit;font-size:13px;font-weight:600;cursor:pointer;text-decoration:none;--mdc-icon-size:18px}
  .hct-btns button:disabled{opacity:.4;cursor:default}
  .hct-drop{position:relative;display:flex;align-items:center;gap:10px;padding:16px;border:1.5px dashed var(--hc-line-on);border-radius:var(--hc-radius-lg);color:var(--fg-2);font-size:13px;cursor:pointer}
  .hct-drop input{position:absolute;inset:0;opacity:0;cursor:pointer}
  .hct-p{margin:0;padding:0 4px;color:var(--fg-2);font-size:13px;line-height:1.5}
  .hct .sgrp .hct-p{padding:12px 14px}
  .hct .sgrp .hct-btns{padding:0 14px 14px}
  .hct-link{border:0;background:none;color:var(--acc);font:inherit;cursor:pointer;text-decoration:underline}
  .hct-q{margin:0}
  .hct-gal{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}
  .hct-gi{display:flex;flex-direction:column;gap:6px;padding:8px;border-radius:var(--hc-radius-lg);background:var(--lst)}
  .hct-gi.on{box-shadow:inset 0 0 0 2px var(--acc)}
  .hct-gi .pv{height:64px}
  .hct-gi .pv em{position:absolute;top:8px;right:8px;width:12px;height:12px;border-radius:50%}
  .hct-gi small{color:var(--fg-3);font-size:11.5px}
  .hct-gi .tag{font-style:normal;padding:1px 6px;border-radius:999px;background:var(--hc-fill-3);font-size:10px;font-weight:700}
  .hct-gi button{height:32px;border:0;border-radius:999px;background:var(--hc-fill-3);color:var(--fg);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
  .hct-gi button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
`;
