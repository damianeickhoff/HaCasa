// Living room photos: a room's background photo comes alive with the real state. A second photo of the same view with
// the lights on (Page settings → Photo with lights on; e.g. taken in the evening, or made from the first with an image
// generator) fades in over the normal one while a light burns in the room (on the home page: anywhere at home).
// On top, small effects tied to one entity each, at a spot of the photo (in percent, so they sit right at any screen
// size): a glow for a running appliance, a flickering screen for a TV, sound waves for a speaker, a warm lamp, a
// motion ring. The spots are set by tapping the photo in the page settings.
// Both layers live inside the .bg element, so they follow its slow Ken Burns drift; the effects are an SVG with the
// photo's own size as viewBox and "slice", which is exactly what background-size: cover does.
import { html, svg, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { cardCfg } from "./cards.js";
import { labelClick } from "./util.js";
import { photoField, imageSrc } from "./photopick.js";
import { isAbstract } from "./abstract.js";
import { landOf, landId } from "./saver-land.js";
import { landFields } from "./land-settings.js";
import { swatches } from "./themes.js";

export const FX_KINDS = { glow: "Gloed (apparaat)", screen: "Scherm", waves: "Geluidsgolven", lamp: "Lamp", ring: "Bewegingsring" };
const OFF = new Set(["off", "idle", "standby", "closed", "not_home", "finished", "ready", "stopped", "inactive", "docked", "unavailable", "unknown", "none", "", "0"]);
/** the kind an entity gets when none is chosen */
export const fxDefault = id => ({ media_player: "waves", binary_sensor: "ring", light: "lamp", remote: "screen" })[(id || "").split(".")[0]] || "glow";
/** "62.5,40" → [62.5, 40] (percent of the photo) */
export const spot = s => { const m = /^\s*(\d+(?:\.\d+)?)\s*[,;\s]\s*(\d+(?:\.\d+)?)\s*$/.exec(s || ""); return m ? [+m[1], +m[2]] : null; };

/** is this entity doing what its effect shows? */
export function fxActive(p, id, kind) {
  const s = p.hass.states[id]; if (!s) return false;
  const st = String(s.state).toLowerCase(), d = id.split(".")[0];
  if (d === "media_player") return kind === "waves" ? st === "playing" : !OFF.has(st);
  const n = Number(st);
  if (st !== "" && !isNaN(n) && d !== "binary_sensor") return n > (cardCfg(p, id).threshold ?? 5);   // a power sensor: running above its threshold
  return !OFF.has(st);
}

// natural sizes of the photos, for the effects' viewBox (loaded once per address)
const dims = new Map();
function photoSize(p, url) {
  if (!url) return null;
  if (dims.has(url)) return dims.get(url);
  dims.set(url, null); const im = new Image();
  im.onload = () => { dims.set(url, { w: im.naturalWidth, h: im.naturalHeight }); p.requestUpdate(); };
  im.src = url; return null;
}

/** one effect at the origin, sized for a photo 2000 px wide (the group around it scales to the real photo) */
function effect(kind) {
  if (kind === "waves") return [0, 1, 2].map(i => svg`<path class="lwave" style=${`animation-delay:${i * .9}s`} d=${`M${-i * 2} -22 q-10 22 0 44`} stroke="#fff" stroke-opacity=".75" stroke-width="2.4" fill="none" stroke-linecap="round"></path>`);
  if (kind === "ring") return svg`<circle r="3" fill="#5dcaa5"></circle>${[0, 1.5].map(dl => svg`<circle class="lring" style=${`animation-delay:${dl}s`} r="18" fill="none" stroke="#5dcaa5" stroke-width="2"></circle>`)}`;
  if (kind === "screen") return svg`<ellipse class="lscreen" rx="64" ry="40" fill="url(#hclfs)"></ellipse>`;
  if (kind === "lamp") return svg`<circle class="lscr" r="90" fill="url(#hclfw)"></circle><circle r="4" fill="#fff6e0"></circle>`;
  return svg`<circle class="lglow" r="52" fill="url(#hclfg)"></circle>`;
}

/* ---------- background modes ----------
   A page's background works in one of these ways (page settings → Background):
   - "one": just the photo, or a live landscape (the kind "land" in the settings, see pageMode in pagebg.js)
   - "daynight": the photo by day, pc.imageNight after sunset (Home Assistant's sun.sun; 07:00–20:00 counts as day without it),
     or with pc.nightBy "dark": in dark mode (Classic's colour mode, otherwise Home Assistant's dark mode)
   - "time": a different photo per time of day (pc.times: [{ from: "07:00", image }]); the latest start before now wins,
     and before the first start of the day the last one of the evening still holds
   - "weather": a photo per weather (pc.skies: [{ wx: "rain", at: "night", image }], at: a part of the day or nothing for all of it);
     where none fits, the page's own photo
   - "live": the lights-on photo and the effects above
   Pages saved before the modes existed, with a lights-on photo or effects, count as "live". */
export const bgMode = pc => pc?.bgMode || (pc?.imageLit || pc?.fx?.length ? "live" : "one");
const mins = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ""); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
/* the weather a photo can be for, with Home Assistant's conditions that count as it (partly cloudy has the blue sky: clear) */
const SKIES = { clear: /^(sunny|clear|partlycloudy)/, cloudy: /^(cloudy|windy)/, rain: /rain|pouring|lightning|hail|exceptional/, snow: /^snowy/, fog: /^fog/ };
const skyOf = c => c === "snowy-rainy" ? "snow" : Object.keys(SKIES).find(k => SKIES[k].test(c || ""));
/** morning and evening: the sun within a few degrees of the horizon. Without its height it is only day or night */
const partOf = ({ sun, night }) => { const el = sun?.elevation; return !Number.isFinite(el) ? night ? "night" : "day" : el < -6 ? "night" : el < 8 ? sun.rising ? "morning" : "evening" : "day"; };
/** the photo for this weather, or null: one for this part of the day goes before one for all of it. Without one for the morning
 *  or evening that of the day or the night holds, and fog falls back to cloudy */
function skyImage(pc, env) {
  const part = partOf(env), parts = [part, ...(part === "morning" || part === "evening" ? [env.night ? "night" : "day"] : []), ""], wx = skyOf(env.weather);
  for (const w of wx === "fog" ? ["fog", "cloudy"] : [wx]) for (const at of parts) { const x = (pc.skies || []).find(s => s.image && s.wx === w && (s.at || "") === at); if (x) return x.image; }
  return null;
}
/** every photo a background shows in its kind, base: the page's own one */
export const bgPhotos = (d, mode, base = d.image) => { const tl = (d.times || []).map(x => x.image).filter(Boolean);
  return mode === "time" ? tl.length ? tl : [base] : mode === "daynight" ? [base, d.imageNight || base] : mode === "weather" ? [base, ...(d.skies || []).map(x => x.image).filter(Boolean)] : [base]; };
/** the photo for this moment in "time", "daynight" or "weather" mode, or null (another mode, or nothing set for now) */
export function timedImage(pc, d = new Date(), env = {}) {
  if (bgMode(pc) === "daynight") return (pc.nightBy === "dark" ? env.dark : env.night) && pc.imageNight || null;   // by day / in light mode: the page's own photo
  if (bgMode(pc) === "weather") return skyImage(pc, env);
  if (bgMode(pc) !== "time") return null;
  const list = (pc.times || []).map(x => ({ image: x.image, m: mins(x.from) })).filter(x => x.image && x.m != null).sort((a, b) => a.m - b.m);
  if (!list.length) return null;
  const now = d.getHours() * 60 + d.getMinutes();
  return (list.filter(x => x.m <= now).at(-1) || list.at(-1)).image;
}

const timeSelect = (v, on) => html`<input type="time" class="ltime" aria-label=${t("Tijd")} .value=${v || ""} @change=${e => on(e.target.value || undefined)}>`;
/** the background form: first the kind, then the photos that kind needs. Used for a page (popups.js, with "default" and
 *  "live" among its kinds) and for the default background (Settings → Pages). d: the draft, upd(patch) changes it,
 *  pick(cur, fn) opens the photo picker and puts fn(photo) into the draft, setMode(kind), none: how an empty photo is
 *  called, placeholder: what is shown then, clear: what removing the one photo changes, def: the tile of the default,
 *  live: the editor for lights and effects, abs: the photo is a background from HaCasa, tryAt: which page the preview
 *  tries a landscape on (land-settings.js) */
export function bgEditor(p, { d, upd, pick, mode, modes, setMode = k => upd({ bgMode: k }), none, placeholder = "", clear = { image: undefined }, def, live, abs = false, tryAt }) {
  const times = d.times || [];
  const setTimes = list => upd({ times: list.length ? list : undefined }), patch = (i, k, v) => setTimes(times.map((x, j) => j === i ? { ...x, [k]: v || undefined } : x));
  const skies = d.skies || [], setSkies = list => upd({ skies: list.length ? list : undefined }), sky = (i, k, v) => setSkies(skies.map((x, j) => j === i ? { ...x, [k]: v || undefined } : x));
  const WX = { clear: t("Helder"), cloudy: t("Bewolkt"), rain: t("Regen"), snow: t("Sneeuw"), fog: t("Mist") }, AT = { "": t("hele dag"), morning: t("Ochtend"), day: t("Overdag"), evening: t("Avond"), night: t("Nacht") };
  const choose = (label, opts, v, on) => html`<select aria-label=${label} @change=${e => on(e.target.value)}>${Object.entries(opts).map(([k, l]) => html`<option value=${k} ?selected=${k === v}>${l}</option>`)}</select>`;
  const names = { default: t("Standaard"), one: t("Eén foto"), land: t("Landschap"), daynight: t("Dag en nacht"), time: t("Per tijdstip"), weather: t("Met het weer"), live: t("Licht en effecten") };
  const sub = { default: t("volgt de standaardachtergrond uit Instellingen → Pagina's"), one: t("altijd dezelfde foto"), land: t("een levend landschap: de zon, de maan en het weer zijn die van bij jou thuis"), daynight: t("twee foto's: overdag en 's nachts, of licht en donker"),
    time: t("een andere foto per moment van de dag"), weather: p.home?.weather ? t("een andere foto bij regen, sneeuw, mist …, ook apart voor overdag en 's nachts") : t("een andere foto per weer; kies eerst een weer-entiteit bij Startpagina"), live: t("de foto komt tot leven: een tweede foto met de lampen aan en effecten bij apparaten") }[mode];
  const ph = (k, hint = placeholder, rm = { [k]: undefined }) => photoField(p, d[k], () => upd(rm), hint, () => pick(d[k], id => ({ [k]: id })), none);
  const sun = p.hass?.states["sun.sun"];
  return html`
    <div class="form"><div class="f"><span>${t("Soort achtergrond")}<small>${sub}</small></span>
      <div class="seg">${modes.map(k => { const off = k === "live" && abs && mode !== "live";   // lights and effects need a real photo of the room
        return html`<button class=${mode === k ? "on" : ""} ?disabled=${off} title=${off ? t("niet bij een achtergrond van HaCasa: kies eerst een eigen foto") : ""} @click=${() => { if (k !== mode) setMode(k); }}>${names[k]}</button>`; })}</div></div>
      ${mode === "default" ? html`<div class="f"><span>${t("Nu te zien")}</span>${def}</div>` : nothing}
      ${mode === "one" || mode === "live" ? html`<div class="f"><span>${t("Foto")}${mode === "live" && abs ? html`<small>${t("licht en effecten werken niet op een achtergrond van HaCasa; kies een eigen foto van de kamer")}</small>` : nothing}</span>${ph("image", placeholder, mode === "one" ? clear : undefined)}</div>` : nothing}
      ${mode === "weather" ? html`<div class="f"><span>${t("Foto")}<small>${t("als er hieronder geen foto bij het weer van nu past")}</small></span>${ph("image")}</div>` : nothing}
      ${mode === "land" ? landFields(p, landOf(d.image), x => upd({ image: landId({ ...landOf(d.image), ...x }) }), { where: tryAt }) : nothing}
      ${mode === "daynight" ? (() => { const dk = d.nightBy === "dark", dark = p.isDark;
        return html`<div class="f"><span>${t("Wisselen bij")}<small>${dk ? t("de donkere modus van Classic of van Home Assistant; nu: {now}", { now: dark ? t("donker") : t("licht") })
            : sun ? t("zonsondergang en zonsopkomst, zoals de zon in Home Assistant; nu: {now}", { now: sun.state === "below_horizon" ? t("nacht") : t("dag") }) : t("van 20:00 tot 07:00 (er is geen zon-entiteit)")}</small></span>
          <div class="seg">${[["", t("Zonsondergang")], ["dark", t("Donkere modus")]].map(([k, l]) => html`<button class=${(d.nightBy || "") === k ? "on" : ""} @click=${() => upd({ nightBy: k || undefined })}>${l}</button>`)}</div></div>
        <div class="f"><span>${dk ? t("Lichte modus") : t("Overdag")}</span>${ph("image")}</div>
        <div class="f"><span>${dk ? t("Donkere modus") : t("'s Nachts")}</span>${ph("imageNight", dk ? t("leeg = ook in de donkere modus de lichte foto") : t("leeg = ook 's nachts de foto van overdag"))}</div>`; })() : nothing}
    </div>
    ${mode === "live" && !abs && live ? live() : nothing}
    ${mode === "time" ? html`<div class="form lfxed">
      ${times.map((x, i) => html`<div class="ltrow">${timeSelect(x.from, v => patch(i, "from", v))}<button title=${t("Verwijderen")} aria-label=${t("Verwijderen")} @click=${() => setTimes(times.filter((_, j) => j !== i))}><ha-icon icon="mdi:close"></ha-icon></button>
        ${photoField(p, x.image, v => patch(i, "image", v), "", () => pick(x.image, id => ({ times: times.map((y, j) => j === i ? { ...y, image: id } : y) })), t("Nog geen foto"))}
        </div>`)}
      <button class="addline" @click=${() => setTimes([...times, { from: ["07:00", "12:00", "18:00", "22:00"][times.length] || "" }])}>${t("+ tijdstip")}</button>
    </div>` : nothing}
    ${mode === "weather" ? html`<div class="form lfxed">
      ${skies.map((x, i) => html`<div class="ltrow lwxrow">${choose(t("Weer"), WX, x.wx, v => sky(i, "wx", v))}${choose(t("Moment van de dag"), AT, x.at || "", v => sky(i, "at", v))}<button title=${t("Verwijderen")} aria-label=${t("Verwijderen")} @click=${() => setSkies(skies.filter((_, j) => j !== i))}><ha-icon icon="mdi:close"></ha-icon></button>
        ${photoField(p, x.image, v => sky(i, "image", v), "", () => pick(x.image, id => ({ skies: skies.map((y, j) => j === i ? { ...y, image: id } : y) })), t("Nog geen foto"))}
        </div>`)}
      <button class="addline" @click=${() => setSkies([...skies, { wx: Object.keys(WX).find(k => !skies.some(x => x.wx === k)) || "clear" }])}>${t("+ weer")}</button>
    </div>` : nothing}`;
}
/** the photo's brightness in percent (100: as it is) and its blur in px. The words are from before the sliders */
export const dimOf = v => Number.isFinite(v) ? Math.max(20, Math.min(150, v)) : { light: 118, dark: 78, darker: 58 }[v] || 100;
export const blurOf = v => Number.isFinite(v) ? Math.max(0, Math.min(40, v)) : { soft: 6, strong: 16 }[v] || 0;
/** brightness, blur and crop of the photo (crop false: a live landscape, which always fits). base: the default background,
 *  for a page that follows it: leaving one alone takes the default's. live: the page ("" = the default background) whose
 *  preview follows a slider while it is dragged (p._bgLive, read by lookOf), "-": none does; the release is the change, one undo step */
function slider(p, d, upd, { k, of, min, max, unit, label, sub, base, live }) {
  const def = of(base?.[k]), lv = p._bgLive, on = lv && lv.page === live && lv.k === k ? lv.v : null, v = on ?? (d[k] === undefined ? def : of(d[k]));
  const draw = x => { p._bgLive = x; p.requestUpdate(); p._pv?.requestUpdate(); };
  const end = () => { if (p._bgLive) draw(null); };
  return html`<div class="f"><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>
      <span class="bgrng"><input type="range" aria-label=${label} min=${min} max=${max} .value=${String(v)}
        @input=${e => draw({ page: live, k, v: +e.target.value })}
        @change=${e => { const x = +e.target.value; end(); upd({ [k]: x === def ? undefined : x }); }} @pointerup=${() => setTimeout(end)} @pointercancel=${end} @blur=${end}><b>${v + unit}</b>
        <button ?disabled=${d[k] === undefined} title=${t("Terug naar standaard")} aria-label=${t("Terug naar standaard")} @click=${() => upd({ [k]: undefined })}><ha-icon icon="mdi:restore"></ha-icon></button></span></div>`;
}
export function bgLookFields(p, d, upd, { base = null, cropBase = base, crop = true, live = "-" } = {}) {
  return html`${slider(p, d, upd, { k: "dim", of: dimOf, min: 20, max: 150, unit: "%", label: t("Helderheid foto"), base, live })}
    ${slider(p, d, upd, { k: "bgBlur", of: blurOf, min: 0, max: 40, unit: " px", label: t("Foto vervagen"), sub: t("rustiger achter de kaarten"), base, live })}
    ${crop ? html`<div class="f"><span>${t("Uitsnede")}<small>${t("welk deel van de foto in beeld blijft")}</small></span>
      <div class="seg">${[...(cropBase ? [["", t("standaard")], ["normal", t("midden")]] : [["", t("midden")]]), ["top", t("boven")], ["bottom", t("onder")]].map(([v, l]) => html`<button class=${(d.bgPos ?? "") === v ? "on" : ""} @click=${() => upd({ bgPos: v || undefined })}>${l}</button>`)}</div></div>` : nothing}`;
}

/* ---------- the overlay: a colour between the photo and the cards ----------
   wash: nothing = the theme's (--hc-wash, a dark or light veil that keeps the text readable), "off" = none, "own" = washColor at
   washA percent. On a page that follows the default background nothing = the default's, and "theme" = the theme's after all */
export const WASH = "#1a1a1c", WASH_A = 45;   // literal: what an own overlay starts with, about the theme's
export const WASHES = ["#1a1a1c", "#ffffff", "#1d2a44", "#3a2418", "#1f3327"];   // literal: overlay choices
export const washAOf = v => Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : WASH_A;
/** a plain colour as a wash: --hc-wash is an image, so performance mode can lay it over its own picture too */
export const washImage = (hex, a) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), c = `rgba(${r},${g},${b},${a / 100})`; return `linear-gradient(${c},${c})`; };
/** a wash that is none or one plain colour, as the theme editor writes it ("" for a gradient): then it was picked on purpose and shows as it is */
export const flatWash = v => { const m = /^linear-gradient\(\s*(rgba?\([^)]*\))\s*,\s*(rgba?\([^)]*\))\s*\)$/.exec(v || ""); return v === "none" || (m && m[1].replace(/\s/g, "") === m[2].replace(/\s/g, "")) ? v : ""; };
/** the value for --hc-wash, "" to leave it to the theme */
export const washOf = look => look?.wash === "off" ? "none" : look?.wash === "own" ? washImage(/^#[0-9a-f]{6}$/i.test(look.washColor || "") ? look.washColor : WASH, washAOf(look.washA)) : "";
/** base and live: as for bgLookFields */
export function washFields(p, d, upd, { base = null, live = "-" } = {}) {
  const cur = d.wash ?? "", own = cur === "own", opts = [["", base?.wash ? t("standaard") : t("van het thema")], ...(base?.wash || cur === "theme" ? [["theme", t("van het thema")]] : []), ["own", t("eigen")], ["off", t("uit")]];
  return html`<div class="f"><span>${t("Overlay")}<small>${{ own: t("een kleur over de achtergrond, onder de kaarten"), off: t("de achtergrond zoals hij is; let op of de tekst nog goed leest") }[cur] || t("een waas over de achtergrond, zodat de tekst goed leest")}</small></span>
      <div class="seg">${opts.map(([v, l]) => html`<button class=${cur === v ? "on" : ""} @click=${() => { if (v !== cur) upd({ wash: v || undefined }); }}>${l}</button>`)}</div></div>
    ${own ? html`<div class="f"><span>${t("Kleur")}</span>${swatches(d.washColor || WASH, WASHES, "", c => upd({ washColor: c && c !== WASH ? c : undefined }), t("Kleur van de overlay"))}</div>
      ${slider(p, d, upd, { k: "washA", of: washAOf, min: 0, max: 100, unit: "%", label: t("Dekking"), sub: t("0% = onzichtbaar, 100% = alleen de kleur"), live })}` : nothing}`;
}

/** does a background from HaCasa (abstract.js) move. land: there is a live landscape among them. inherited: what the default background says, for a page that follows it */
export function bgMoveField(p, d, upd, inherited, land) {
  const halted = p.config?.perfMode ? t("staat nu stil door de prestatiemodus (Instellingen → Weergave)") : p.config?.noMotion ? t("staat nu stil omdat Animaties uit staan (Instellingen → Weergave)") : "";
  return html`<label class="f" @click=${labelClick}><span>${t("Bewegende achtergrond")}<small>${halted || (land ? t("wolken, water, regen en dieren; uit = een stilstaand beeld, dat wel het uur en het weer blijft volgen") : t("de kleuren schuiven langzaam door elkaar; uit = een stilstaand beeld"))}</small></span>
    <input type="checkbox" .checked=${(d.bgMove || inherited) !== "off"} @change=${e => upd({ bgMove: !e.target.checked ? "off" : inherited === "off" ? "on" : undefined })}></label>`;
}

/** what goes inside the room's .bg: the lit photo and the effects */
export function liveLayer(p, room, baseUrl) {
  const pc = p.pageCfg(room ? room.id : "home") || {};
  if (bgMode(pc) !== "live") return nothing;
  if (isAbstract(room ? (room.images || [room.image])[0] : p.homeImage)) return nothing;   // a background from HaCasa: the lights-on photo and effects belong to the photo that was here before
  const lit = room ? room.lightsOn > 0 : (p.home?.lightsOn?.length || 0) > 0;
  const fx = (pc.fx || []).map(f => ({ ...f, at: spot(f.at), kind: FX_KINDS[f.kind] ? f.kind : fxDefault(f.entity) })).filter(f => f.at && f.entity);
  if (!pc.imageLit && !fx.length) return nothing;
  const size = fx.length ? photoSize(p, baseUrl) : null, k = size ? size.w / 2000 * 1.7 : 1;   // the drawings are made for a 2000 px wide photo; 1.7 keeps them readable behind the cards
  const grad = (id, c, a) => svg`<radialGradient id=${id}><stop offset="0" stop-color=${c} stop-opacity=${a}></stop><stop offset="1" stop-color=${c} stop-opacity="0"></stop></radialGradient>`;
  return html`${pc.imageLit ? html`<div class="bglit" style=${`--bgl:url("${imageSrc(p, pc.imageLit)}");opacity:${lit ? 1 : 0}`}></div>` : nothing}
    ${size ? html`<svg class="bgfx" viewBox=${`0 0 ${size.w} ${size.h}`} preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>${grad("hclfg", "#8fd0ff", ".55")}${grad("hclfw", "#ffd59a", ".6")}${grad("hclfs", "#9fc4ff", ".5")}</defs>
      ${fx.map(f => svg`<g class="lfx" style=${`opacity:${fxActive(p, f.entity, f.kind) ? 1 : 0}`} transform=${`translate(${f.at[0] / 100 * size.w} ${f.at[1] / 100 * size.h}) scale(${k})`}>${effect(f.kind)}</g>`)}
    </svg>` : nothing}`;
}

/** page settings: the lit photo, and the effects with a tap-to-place preview of the photo */
export function liveEditor(p, pop, d, upd, baseUrl) {
  const fx = d.fx || [], setFx = list => upd({ fx: list.length ? list : undefined }), patch = (i, k, v) => setFx(fx.map((x, j) => j === i ? { ...x, [k]: v || undefined } : x));
  const hass = p.hass, label = id => { const r = hass.entities?.[id] || {}, area = hass.areas?.[r.area_id || hass.devices?.[r.device_id]?.area_id]?.name; return (hass.states[id]?.attributes.friendly_name || id) + (area ? ` · ${area}` : ""); };
  const picking = pop.fxPick;
  const place = ev => { if (picking == null) return; const b = ev.currentTarget.getBoundingClientRect(); const x = ((ev.clientX - b.left) / b.width * 100).toFixed(1), y = ((ev.clientY - b.top) / b.height * 100).toFixed(1);
    p.openPopup({ ...pop, draft: { ...d, fx: fx.map((f, j) => j === picking ? { ...f, at: `${x},${y}` } : f) }, fxPick: undefined }); };
  return html`
    <div class="form" style="margin-top:8px"><div class="f"><span>${t("Foto met licht aan")}<small>${t("dezelfde foto met de lampen aan; vervaagt erin zolang er in deze kamer licht brandt")}</small></span>${photoField(p, d.imageLit, v => upd({ imageLit: v }), "/local/images/rooms/…-aan.jpg", () => p.openPopup({ type: "photopick", cur: d.imageLit, back: { ...pop, draft: d }, pick: id => p.openPopup({ ...pop, draft: { ...d, imageLit: id } }) }))}</div></div>
    <div class="prow" style="margin-top:18px"><span>${t("Effecten")}</span><b>${t("{n} op de foto", { n: fx.length })}</b></div>
    <div class="form lfxed">
      ${baseUrl ? html`<div class=${picking != null ? "lfxprev pick" : "lfxprev"} @click=${place}><img src=${baseUrl} alt="">
        ${fx.map((f, i) => { const a = spot(f.at); return a ? html`<i class=${i === picking ? "on" : ""} style=${`left:${a[0]}%;top:${a[1]}%`}>${i + 1}</i>` : nothing; })}
        ${picking != null ? html`<span class="lfxhint">${t("tik op de plek voor effect {n}", { n: picking + 1 })}</span>` : nothing}</div>` : nothing}
      ${fx.map((x, i) => html`<div class="lfxrow"><b>${i + 1}</b>
        <input type="text" list="hcn-live-ents" .value=${x.entity || ""} placeholder=${t("entiteit")} @change=${e => patch(i, "entity", e.target.value.trim())}>
        <select @change=${e => patch(i, "kind", e.target.value)}>${Object.entries(FX_KINDS).map(([k, l]) => html`<option value=${k} ?selected=${(x.kind || fxDefault(x.entity)) === k}>${t(l)}</option>`)}</select>
        <button class=${i === picking ? "on" : ""} @click=${() => p.openPopup({ ...pop, draft: d, fxPick: i === picking ? undefined : i })}>${x.at ? t("Plek") + " ✓" : t("Plek kiezen")}</button>
        <button title=${t("Verwijderen")} @click=${() => setFx(fx.filter((_, j) => j !== i))}>×</button></div>`)}
      <button class="addline" @click=${() => { const n = [...fx, {}]; p.openPopup({ ...pop, draft: { ...d, fx: n }, fxPick: n.length - 1 }); }}>${t("+ effect")}</button>
      <datalist id="hcn-live-ents">${Object.keys(hass.states).filter(id => /^(media_player|binary_sensor|light|switch|sensor|remote|fan|vacuum|input_boolean|climate|humidifier)\./.test(id)).sort().map(id => html`<option value=${id}>${label(id)}</option>`)}</datalist>
    </div>`;
}

export const liveStyles = `
  .bg .bglit{position:absolute;inset:0;background:var(--bgl) center center / cover no-repeat;transition:opacity 1.4s cubic-bezier(.4,0,.2,1)}
  .bg .bgsoft{position:absolute;inset:0;backdrop-filter:var(--bgs);-webkit-backdrop-filter:var(--bgs)}   /* the page's own blur, over everything the background is made of. Not a filter on .bg: that fades out along the edges, so .bg had to grow with the blur, and a photo or landscape of another size is another picture */
  .bg .bgfx{position:absolute;inset:0;width:100%;height:100%;z-index:1;filter:var(--bgfxf,none)}   /* above the dark wash (.bg::after), the lit photo stays under it */
  .bgfx .lfx{transition:opacity .8s}
  .bgfx .lwave{animation:lwave 2.8s ease-out infinite;opacity:0}
  @keyframes lwave{0%{opacity:0;transform:translateX(0)}25%{opacity:.6}100%{opacity:0;transform:translateX(-18px)}}
  .bgfx .lring{animation:lring 3s ease-out infinite;transform-box:fill-box;transform-origin:center;opacity:0}
  @keyframes lring{0%{opacity:.85;transform:scale(.35)}100%{opacity:0;transform:scale(2.4)}}
  .bgfx .lglow{animation:lglow 2.4s ease-in-out infinite;mix-blend-mode:screen}
  @keyframes lglow{50%{opacity:.25}}
  .bgfx .lscreen{animation:lscreen 3.2s steps(7) infinite;mix-blend-mode:screen}
  @keyframes lscreen{0%{opacity:.9}20%{opacity:.6}35%{opacity:1}55%{opacity:.7}70%{opacity:.95}85%{opacity:.65}100%{opacity:.85}}
  .bgfx .lscr{mix-blend-mode:screen}
  .popup .lfxed{display:flex;flex-direction:column;gap:8px;margin-top:10px}
  .popup .lfxprev{position:relative;align-self:flex-start;max-width:100%;border-radius:14px;overflow:hidden;line-height:0}
  .popup .lfxprev img{display:block;max-width:100%;max-height:300px;width:auto;height:auto}
  .popup .lfxprev.pick{cursor:crosshair;outline:2px solid var(--accent, #f0a33a);outline-offset:-2px}
  .popup .lfxprev i{position:absolute;transform:translate(-50%,-50%);width:22px;height:22px;border-radius:50%;background:rgba(0,0,0,.6);border:2px solid var(--hc-ink);color:var(--hc-ink);font:600 11px/18px -apple-system,system-ui,sans-serif;font-style:normal;text-align:center}
  .popup .lfxprev i.on{background:var(--accent, #f0a33a)}
  .popup .lfxhint{position:absolute;left:12px;bottom:12px;padding:6px 12px;border-radius:999px;background:rgba(0,0,0,.65);color:var(--hc-ink);font-size:12px;line-height:1.3}
  .popup .lfxrow{display:grid;grid-template-columns:22px minmax(0,1.4fr) minmax(140px,1fr) max-content 36px;gap:8px;align-items:center}
  .popup .lfxed .addline{align-self:flex-start;border:0;border-radius:var(--r-sm);background:rgba(var(--hc-ink-rgb),.14);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;padding:9px 12px;cursor:pointer}
  .bgdef .lfxed{padding-bottom:6px}
  .popup .form .f .hct-sw{justify-content:flex-start}   /* the colour dots of the theme editor, not the buttons of a popup */
  .popup .form .f .hct-sw>button{padding:0;width:28px;height:28px;border:2px solid transparent;border-radius:50%;background:none;box-shadow:none}
  .popup .form .f .hct-sw>button.on{border-color:var(--hc-ink)}
  .popup .form .bgrng{display:flex;align-items:center;gap:10px;min-width:0}
  .popup .form .bgrng input[type=range]{flex:1;min-width:0;width:auto;margin:0;padding:0;border-radius:999px;background:var(--hc-track-on);touch-action:pan-y}
  .popup .form .bgrng b{flex:none;min-width:44px;text-align:right;font-variant-numeric:tabular-nums}
  .popup .form .bgrng button{flex:none;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:none;color:var(--hc-ink-2);display:grid;place-items:center;cursor:pointer}
  .popup .form .bgrng button:disabled{visibility:hidden}
  .popup .form .bgrng ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .popup .ltrow{display:grid;grid-template-columns:minmax(0,1fr) 36px;gap:8px;align-items:center}
  .popup .ltrow+.ltrow{padding-top:12px;border-top:1px solid var(--sep,rgba(127,127,127,.2))}
  .popup .ltrow .phf{grid-column:1 / -1}
  .popup .ltrow.lwxrow{grid-template-columns:minmax(0,1fr) minmax(0,1fr) 36px}
  .popup .ltrow.lwxrow select{width:100%;min-width:0}
  .popup .ltrow .ltime{justify-self:start;width:auto;min-width:130px}
  .popup .ltrow>button ha-icon{--mdc-icon-size:18px}
  .popup .ltrow button{height:36px;border-radius:10px;border:1px solid var(--line);background:rgba(var(--hc-ink-rgb),.08);color:inherit;font:inherit;font-size:13px;cursor:pointer}
  .popup .lfxrow>b{font-size:12px;opacity:.6;text-align:center}
  .popup .lfxrow button{height:36px;padding:0 12px;border-radius:10px;border:1px solid var(--line);background:rgba(var(--hc-ink-rgb),.08);color:inherit;font:inherit;font-size:13px;cursor:pointer;white-space:nowrap}
  .popup .lfxrow button.on{background:var(--accent, #f0a33a);color:var(--hc-ink-inverse);border-color:transparent}
  @media (max-width:900px){.popup .lfxrow{grid-template-columns:22px 1fr 1fr;}.popup .lfxrow input{grid-column:2/4}}
  @media (prefers-reduced-motion:reduce){.bgfx .lwave,.bgfx .lring,.bgfx .lglow,.bgfx .lscreen{animation:none}}
`;
