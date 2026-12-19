// Weather sky: the moving scene behind the weather card and the weather popup header (tint, sun / moon glow,
// drifting clouds, rain, snow, hail, fog, wind, lightning) and the animated weather icons used for the forecast.
// The scene is plain HTML built once per condition and cached, so Lit re-renders never restart the animations.
// Cloud textures are value-noise drawn on a canvas once, in small idle steps, and handed to the shadow tree as
// custom properties on the panel host (--sk-<name>); until they are ready the sky simply has no clouds.
import { html, nothing } from "lit";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
import { num } from "./util.js";
import { locale } from "./i18n.js";
import { motionOn } from "./motion.js";
import { sunAt, homeAt } from "./astro.js";
import { INK, ALIASES } from "./tokens.js";

const rnd = (a, b) => a + Math.random() * (b - a);
const sstep = (e0, e1, x) => { const v = Math.min(1, Math.max(0, (x - e0) / (e1 - e0))); return v * v * (3 - 2 * v); };

/** apparent temperature when the weather entity does not give one (Steadman: temperature, humidity, wind).
    The formula works in °C and m/s, so a °F entity is converted there and back */
const MS = { "m/s": 1, "km/h": 1 / 3.6, mph: 0.44704, kn: 0.514444, "ft/s": 0.3048 };
export function feelsLike(a) {
  if (a.apparent_temperature != null) return num(a.apparent_temperature);
  const T = num(a.temperature), rh = num(a.humidity), ws = num(a.wind_speed); if (T == null || rh == null || ws == null) return null;
  const f = a.temperature_unit === "°F", c = f ? (T - 32) * 5 / 9 : T, ms = ws * (MS[a.wind_speed_unit || "km/h"] ?? 1 / 3.6);
  const e = rh / 100 * 6.105 * Math.exp(17.27 * c / (237.7 + c));
  const v = c + 0.33 * e - 0.7 * ms - 4;
  return f ? v * 9 / 5 + 32 : v;
}
/** the unit of the forecast's precipitation amounts ("mm" or "in") */
export const precipUnit = a => a?.precipitation_unit || "mm";
/** a precipitation amount with its unit; inches keep two decimals */
export const precipText = (v, unit) => `${v.toLocaleString(locale(), { maximumFractionDigits: unit === "in" ? 2 : 1 })} ${unit}`;

/* =========================================================== animated icons =========================================================== */
// the gradients live once in the panel root (wxDefs): an id inside a display:none block (the hidden weather bar on a phone)
// would leave every icon that points at it without its fill
/* the weather card's settings have two styles.
   Backdrop (wxBack), the weather card and the top of its popup: plain = nothing behind it, a card like the others; simple =
   one soft glow from the corner of the icon in the colour of the weather, with light rain or snow; realistic = the same glow
   with real clouds, rain and drops on the glass; drawn = flat illustrations (below), with a colour or a soft sky (wxSky).
   Icons (wxIcon): realistic, simple (lines in the colour of the text) or drawn, on the card, in the popup and the screensaver;
   a weather widget can pick its own (widget settings, w.icons), else it shows these.
   Both used to be one setting, wxStyle: it is still read as the default of both. */
const ICON_ST = ["real", "simple", "drawn"], BACK_ST = ["plain", "simple", "real", "drawn"];
let BACK = "real", WXSKY = "colour", ICO = "real";
/** the backdrop, sky and icons in use; the Classic theme defaults to drawn, Nova to realistic */
export const wxStyleOf = c => { const old = ICON_ST.includes(c.wxStyle) ? c.wxStyle : c.theme === "classic" ? "drawn" : "real";
  return { back: BACK_ST.includes(c.wxBack) ? c.wxBack : old, sky: c.wxSky === "soft" ? "soft" : "colour", icon: ICON_ST.includes(c.wxIcon) ? c.wxIcon : old }; };
export const setWxStyle = wx => { BACK = wx.back; WXSKY = wx.sky; ICO = wx.icon; };
/** an icon style as given (a widget's own), or the card's */
export const iconStyle = v => ICON_ST.includes(v) ? v : ICO;
/** the icon on the weather card, top right; a drawn backdrop with drawn icons has it in the drawing */
export const cardIcon = c => BACK === "drawn" && ICO === "drawn" ? nothing : html`<div class="wxci">${wxIcon(c, 62)}</div>`;
/** the same at the top of the weather window, beside the temperature */
export const popIcon = c => BACK === "drawn" && ICO === "drawn" ? nothing : html`<div class="wxpi">${wxIcon(c, 72)}</div>`;
const CLOUD_D = "M64 150 H138 A30 30 0 0 0 140 90 A42 42 0 0 0 60 98 A26 26 0 0 0 64 150 Z";
function lineGlyph(c) {
  const sun = (cx, cy, k, mask = "") => `<g transform="translate(${cx - 100 * k} ${cy - 100 * k}) scale(${k})"${mask}><circle cx="100" cy="100" r="28"/><g class="w-rot">${Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<line x1="${(100 + Math.cos(a) * 46).toFixed(1)}" y1="${(100 + Math.sin(a) * 46).toFixed(1)}" x2="${(100 + Math.cos(a) * 60).toFixed(1)}" y2="${(100 + Math.sin(a) * 60).toFixed(1)}"/>`; }).join("")}</g></g>`;
  const cloud = (dx = 0, dy = 0, k = 1) => `<g class="w-bob"><path d="${CLOUD_D}" transform="translate(${dx} ${dy}) scale(${k})"/></g>`;
  const drops = (n, x0, y0, step = 26) => Array.from({ length: n }, (_, i) => `<line class="w-drop" style="animation-delay:-${((i * .37) % 1.1).toFixed(2)}s" x1="${x0 + i * step}" y1="${y0 + (i % 2) * 8}" x2="${x0 + i * step - 5}" y2="${y0 + (i % 2) * 8 + 16}"/>`).join("");
  const dots = (n, x0, y0, cls = "w-flk") => Array.from({ length: n }, (_, i) => `<circle class="${cls}" style="animation-delay:-${((i * .8) % 2.4).toFixed(1)}s" cx="${x0 + i * 26}" cy="${y0 + (i % 2) * 10}" r="5" fill="currentColor" stroke="none"/>`).join("");
  const bolt = `<polyline class="w-bolt" points="110,126 90,156 112,156 96,186"/>`;
  const wind = y0 => [[y0, 110], [y0 + 28, 140], [y0 + 56, 90]].map(([y, l], i) => `<path class="w-wind" style="animation-delay:-${i * .9}s" d="M34 ${y} H${34 + l}${i === 1 ? " a14 14 0 1 0 -14 -14" : ""}"/>`).join("");
  let g;
  switch (c) {
    case "sunny": g = sun(100, 100, 1); break;
    case "clear-night": g = `<path d="M120 52 A50 50 0 1 0 150 118 A42 42 0 0 1 120 52 Z"/>` + [[156, 50], [168, 84]].map(([x, y], i) => `<circle class="w-tw" style="animation-delay:-${i * .8}s" cx="${x}" cy="${y}" r="4" fill="currentColor" stroke="none"/>`).join(""); break;
    case "partlycloudy": g = `<g mask="url(#hcw-pc)">${sun(136, 66, .7)}</g>` + cloud(-14, 22); break;   // mask on an unscaled group: its cut-out sits where the cloud is
    case "partlycloudy-night": g = `<g mask="url(#hcw-pc)"><g transform="translate(76 6) scale(.62)"><path d="M120 52 A50 50 0 1 0 150 118 A42 42 0 0 1 120 52 Z"/></g></g>` + cloud(-14, 22); break;
    case "rainy": g = cloud(0, -16) + drops(4, 70, 148); break;
    case "pouring": g = cloud(0, -18) + drops(6, 60, 144, 18); break;
    case "lightning": g = cloud(0, -18) + bolt; break;
    case "lightning-rainy": g = cloud(0, -18) + bolt + drops(1, 66, 148) + drops(1, 140, 150); break;
    case "snowy": g = cloud(0, -16) + dots(4, 66, 156); break;
    case "snowy-rainy": g = cloud(0, -16) + drops(2, 70, 148, 52) + dots(2, 96, 160); break;
    case "hail": g = cloud(0, -16) + dots(4, 66, 156, "w-hail"); break;
    case "fog": g = cloud(0, -28) + [132, 154, 176].map((y, i) => `<line class="w-fog" style="animation-delay:-${i * 1.3}s" x1="${46 + i * 10}" y1="${y}" x2="${154 - i * 6}" y2="${y}"/>`).join(""); break;
    case "windy": g = wind(72); break;
    case "windy-variant": g = cloud(8, -34, .85) + wind(128); break;
    case "exceptional": g = `<path d="M100 40 L172 166 H28 Z"/><line x1="100" y1="88" x2="100" y2="124"/><circle cx="100" cy="146" r="5" fill="currentColor" stroke="none"/>`; break;
    default: g = cloud(0, 0);
  }
  return `<svg viewBox="16 16 168 168" aria-hidden="true" class="wl" fill="none" stroke="currentColor" stroke-width="10" stroke-linecap="round" stroke-linejoin="round">${g}</svg>`;
}
// the realistic cloud, 130 × 88 from (38,52)
const PUFF = `<circle cx="66" cy="112" r="28"/><circle cx="104" cy="92" r="40"/><circle cx="142" cy="114" r="26"/><rect x="66" y="108" width="76" height="32"/>`;
// and the drawn one, bottom-centre at (0,0)
const CLP = `<circle cx="-12" cy="-9" r="9"/><circle cx="-1" cy="-15" r="12"/><circle cx="11" cy="-9" r="9"/><rect x="-12" y="-10" width="23" height="10"/>`;
const DEFS = `<defs>
  <radialGradient id="hcw-sun" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff3c4"/><stop offset=".55" stop-color="#ffd166"/><stop offset="1" stop-color="#ffa53d"/></radialGradient>
  <linearGradient id="hcw-cl" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="140"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#d6deea"/></linearGradient>
  <linearGradient id="hcw-clg" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="140"><stop offset="0" stop-color="#dfe4ec"/><stop offset="1" stop-color="#9ea8b8"/></linearGradient>
  <linearGradient id="hcw-cld" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="140"><stop offset="0" stop-color="#b9b3cf"/><stop offset="1" stop-color="#6f6890"/></linearGradient>
  <radialGradient id="hcw-moon" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#c9d4f0"/></radialGradient>
  <radialGradient id="hcw-moonw" cx="35%" cy="35%" r="75%"><stop offset="0" stop-color="#fff4cf"/><stop offset="1" stop-color="#f2d27a"/></radialGradient>
  <linearGradient id="hcw-pg" gradientUnits="userSpaceOnUse" x1="0" y1="52" x2="0" y2="140"><stop offset="0" stop-color="#666"/><stop offset="1" stop-color="#fff"/></linearGradient>
  <mask id="hcw-pf" maskUnits="userSpaceOnUse" x="38" y="52" width="130" height="88"><g fill="url(#hcw-pg)">${PUFF}</g></mask>
  <mask id="hcw-df" maskUnits="userSpaceOnUse" x="-21" y="-27" width="41" height="27"><g fill="#fff">${CLP}</g></mask>
  <mask id="hcw-mm"><rect width="200" height="200" fill="#fff"/><circle cx="122" cy="80" r="44" fill="#000"/></mask>
  <mask id="hcw-dm" maskContentUnits="objectBoundingBox"><rect x="-.2" y="-.2" width="1.4" height="1.4" fill="#fff"/><circle cx=".8" cy=".26" r=".44" fill="#000"/></mask>
  <mask id="hcw-pc" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200"><rect width="200" height="200" fill="#fff"/><path d="${CLOUD_D}" transform="translate(-14 22)" fill="#000" stroke="#000" stroke-width="18" stroke-linejoin="round"/></mask></defs>`;
function glyph(c) {
  const sun = (cx, cy, k) => `<g transform="translate(${cx - 100 * k} ${cy - 100 * k}) scale(${k})"><g class="w-rot">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${(100 + Math.cos(a) * 58).toFixed(1)}" y1="${(100 + Math.sin(a) * 58).toFixed(1)}" x2="${(100 + Math.cos(a) * 78).toFixed(1)}" y2="${(100 + Math.sin(a) * 78).toFixed(1)}" stroke="#ffd166" stroke-width="12" stroke-linecap="round"/>`; }).join("")}</g><circle cx="100" cy="100" r="46" fill="url(#hcw-sun)"/></g>`;
  const cloud = (fill, dx = 0, dy = 0, k = 1) => `<g class="w-bob"><g transform="translate(${dx} ${dy}) scale(${k})" fill="url(#${fill})">${PUFF}${fill === "hcw-cl" ? `<rect class="w-ink" x="38" y="52" width="130" height="88" mask="url(#hcw-pf)"/>` : ""}</g></g>`;
  const drops = (n, x0, y0, step = 26) => Array.from({ length: n }, (_, i) => `<line class="w-drop w-blue" style="animation-delay:-${((i * .37) % 1.1).toFixed(2)}s" x1="${x0 + i * step}" y1="${y0 + (i % 2) * 8}" x2="${x0 + i * step - 5}" y2="${y0 + 16 + (i % 2) * 8}" stroke-width="9" stroke-linecap="round"/>`).join("");
  const dots = (n, x0, y0, r = 7, cls = "w-flk") => Array.from({ length: n }, (_, i) => `<circle class="${cls} w-white" style="animation-delay:-${((i * .8) % 2.4).toFixed(1)}s" cx="${x0 + i * 28}" cy="${y0 + (i % 2) * 10}" r="${r}"/>`).join("");
  const bolt = `<polygon class="w-bolt" points="106,114 82,156 100,156 90,192 128,140 108,140 120,114" fill="#ffd166"/>`;
  const wind = (y0, k = 1) => [[y0, 120], [y0 + 26, 150], [y0 + 52, 100]].map(([y, l], i) => `<path class="w-wind w-pale" style="animation-delay:-${i * .9}s" d="M${30} ${y} H${30 + l * k}${i === 1 ? ` a16 16 0 1 0 -16 -16` : ""}" fill="none" stroke-width="10" stroke-linecap="round"/>`).join("");
  let g;
  switch (c) {
    case "sunny": g = sun(100, 100, 1); break;
    case "clear-night": g = `<circle cx="100" cy="100" r="54" fill="url(#hcw-moon)" mask="url(#hcw-mm)"/><circle class="w-ink" cx="100" cy="100" r="54" mask="url(#hcw-mm)"/>` + [[156, 56, 7], [164, 124, 5], [58, 46, 5]].map(([x, y, r], i) => `<circle class="w-tw w-white" style="animation-delay:-${i * .8}s" cx="${x}" cy="${y}" r="${r}"/>`).join(""); break;
    case "partlycloudy": g = sun(124, 76, .8) + cloud("hcw-cl", -8, 24, .95); break;
    case "partlycloudy-night": g = `<g transform="translate(50 -4) scale(.74)"><circle cx="100" cy="100" r="54" fill="url(#hcw-moonw)" mask="url(#hcw-mm)"/></g><circle class="w-tw w-white" cx="62" cy="50" r="5"/>` + cloud("hcw-cl", -8, 24, .95); break;
    case "rainy": g = cloud("hcw-cl", 0, -12) + drops(4, 66, 146); break;
    case "pouring": g = cloud("hcw-clg", 0, -16) + drops(6, 56, 140, 19); break;
    case "lightning": g = cloud("hcw-cld", 0, -16) + bolt; break;
    case "lightning-rainy": g = cloud("hcw-cld", 0, -16) + bolt + drops(1, 60, 146) + drops(1, 146, 150); break;
    case "snowy": g = cloud("hcw-cl", 0, -12) + dots(4, 64, 152); break;
    case "snowy-rainy": g = cloud("hcw-cl", 0, -12) + drops(2, 66, 146, 56) + [[96, 156], [150, 162]].map(([x, y], i) => `<circle class="w-flk w-white" style="animation-delay:-${i * 1.2}s" cx="${x}" cy="${y}" r="7"/>`).join(""); break;
    case "hail": g = cloud("hcw-clg", 0, -12) + dots(4, 64, 152, 8, "w-hail"); break;
    case "fog": g = cloud("hcw-clg", 0, -26) + [128, 150, 172].map((y, i) => `<line class="w-fog w-pale" style="animation-delay:-${i * 1.3}s" x1="${44 + i * 10}" y1="${y}" x2="${156 - i * 6}" y2="${y}" stroke-width="10" stroke-linecap="round"/>`).join(""); break;
    case "windy": g = wind(70, 1); break;
    case "windy-variant": g = cloud("hcw-cl", 10, -30, .8) + wind(130, .9); break;
    case "exceptional": g = `<path d="M100 36 L176 168 H24 Z" fill="#ffb24d" stroke="#ffb24d" stroke-width="10" stroke-linejoin="round"/><rect x="93" y="84" width="14" height="46" rx="7" fill="#3a2a10"/><circle cx="100" cy="148" r="8" fill="#3a2a10"/>`; break;
    default: g = cloud("hcw-clg", 30, -16, .72) + cloud("hcw-cl", -6, 12);
  }
  return `<svg viewBox="16 16 168 168" aria-hidden="true">${g}</svg>`;
}
/** is it night at this moment (now when `when` is empty)? A forecast's own is_daytime first, then sun.sun for now and the hour
 *  we're in, and for the other hours where the sun stands at home then: right in every time zone and in the far north */
export function nightAt(hass, when, isDay) {
  if (isDay === true) return false; if (isDay === false) return true;
  const sun = hass?.states?.["sun.sun"]; if (!sun) return false;
  const d = when ? new Date(when) : null, ago = d ? Date.now() - d : 0;
  if (!d || (ago >= 0 && ago < 36e5)) return sun.state === "below_horizon";
  return sunAt(d, ...homeAt({ hass })).alt < -0.83;
}
/** HA has only "clear-night": at night a sunny sky gets the moon, a partly cloudy one the moon behind a cloud */
export const nightCond = (c, night) => !night ? c : c === "sunny" ? "clear-night" : c === "partlycloudy" ? "partlycloudy-night" : c;
/** the weather now, as its icon and its words show it */
export const condNow = (p, w) => nightCond(w.state, nightAt(p.hass));
/* =========================================================== the drawn style =========================================================== */
// Settings → Look → Weather style "drawn" (the Classic theme's default): flat illustrations in three tones (shade, body,
// highlight) at Classic's calm pace. Icons: the sun's rounded rays turn and breathe, a halo ripples out; the moon has craters
// and rocks; drops land in a splash, crystals turn as they fall, the cloud's belly lights up with the bolt. Sky (card and
// popup header): soft rings of light around the weather icon, birds on a fine day, flat clouds at three depths, teardrop rain that
// splashes along the bottom, stars and a shooting star at night, a fine paper grain. Two skies (Settings → Look → Sky):
// colour paints a sky behind the card and the popup header and turns their text white; soft keeps the card's own surface
// with the simple style's tint, the shapes on top.
const f1 = v => v.toFixed(1), f2 = v => v.toFixed(2), an = (d, del) => `animation-duration:${f2(d)}s;animation-delay:-${f2(del)}s`;
// the highlight on the top lobes of a drawn cloud (CLP, 41 × 27)
const CLH = `<path d="M-9.6 -15.6A9 9 0 0 1 -5.2 -22.4A12 12 0 0 1 9.2 -20.8A11 11 0 0 0 -2.6 -18.4A8 8 0 0 0 -9.6 -15.6Z"/>`;
const BOLT = "M34.5 40 L27.5 51.5 H32.5 L29 61 L39.5 47.5 H34 L37.5 40 Z", BOLT2 = "M34.5 40 L37.5 40 L34 47.5 H39.5 L29 61 L32.5 51.5 Z";
const GUSTS = ["M8 24 H38 C44 24 46 18 42 15 C39 13 35 15 36 18", "M6 33 H50", "M12 42 H36 C43 42 45 48 41 51 C38 53 34 51 35 48"];
const DT = { L: ["#ffffff", "#f1f5fb", "#bccadf"], K: ["#e4ebf5", "#cdd8e8", "#9fb0c8"], G: ["#eef2f8", "#d9e1ec", "#a3b2c8"], D: ["#c9d2e0", "#aeb9cb", "#7c8aa3"], S: ["#b9b4dc", "#9b96c6", "#6b6697"] };   // [highlight, body, shade]
const DCL = { cloudy: "L", rainy: "G", pouring: "D", lightning: "S", "lightning-rainy": "S", snowy: "L", "snowy-rainy": "G", hail: "G", fog: "G", "windy-variant": "L" };
const tear = (x, y, s = 1) => `M${f1(x)} ${f1(y - 4 * s)}C${f1(x + 3 * s)} ${f1(y)} ${f1(x + 3 * s)} ${f1(y + 3 * s)} ${f1(x)} ${f1(y + 3 * s)}C${f1(x - 3 * s)} ${f1(y + 3 * s)} ${f1(x - 3 * s)} ${f1(y)} ${f1(x)} ${f1(y - 4 * s)}Z`;
const crystal = (x, y, r, w, edge = "#8fb0de", body = "#fff") => { let d = ""; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + Math.PI / 2, c = Math.cos(a) * r, s = Math.sin(a) * r; d += `M${f1(x - c)} ${f1(y - s)}L${f1(x + c)} ${f1(y + s)}`; }
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 2, bx = x + Math.cos(a) * r * .55, by = y + Math.sin(a) * r * .55;
    for (const b of [a + .8, a - .8]) d += `M${f1(bx)} ${f1(by)}L${f1(bx + Math.cos(b) * r * .32)} ${f1(by + Math.sin(b) * r * .32)}`; }
  return `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${f1(w + 1.4)}" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${body}" stroke-width="${f1(w)}" stroke-linecap="round"/>`; };
const sparkle = (x, y, s, fill, cls, style = "") => `<path class="${cls}" style="${style}" d="M${f1(x)} ${f1(y - s)}Q${f1(x)} ${f1(y)} ${f1(x + s)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y + s)}Q${f1(x)} ${f1(y)} ${f1(x - s)} ${f1(y)}Q${f1(x)} ${f1(y)} ${f1(x)} ${f1(y - s)}Z" fill="${fill}"/>`;
const dCloud = (x, y, s, t, belly) => { const [hi, f, sh] = DT[t];
  return `<g transform="translate(${x} ${y}) scale(${s})"><g fill="${sh}" transform="translate(0 1.2)">${CLP}</g><g fill="${f}" transform="translate(0 -1.6) scale(.96)">${CLP}</g>`
    + (belly ? `<g class="xd-belly" style="${belly}" fill="#fff0b8" transform="translate(0 -1.6) scale(.96)" opacity="0">${CLP}</g>` : "")
    + ("LG".includes(t) ? `<rect class="w-ink" opacity="0" transform="translate(0 -1.6) scale(.96)" x="-21" y="-27" width="41" height="27" mask="url(#hcw-df)"/>` : "") + `<g fill="${hi}" transform="translate(0 -1.6) scale(.96)">${CLH}</g></g>`; };
const dSun = (x, y, r) => `<g class="xd-pulse">`
    + `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffbe2e"/><circle cx="${f1(x - r * .14)}" cy="${f1(y - r * .14)}" r="${f1(r * .78)}" fill="#ffcf4d"/>`
    + `<path d="M${f1(x - r * .62)} ${f1(y - r * .05)}A${f1(r * .62)} ${f1(r * .62)} 0 0 1 ${f1(x - r * .05)} ${f1(y - r * .62)}" fill="none" stroke="#fff2c4" stroke-width="${f1(r * .16)}" stroke-linecap="round"/></g>`;
const dMoon = (x, y, r) => `<circle class="xd-halo" style="animation-duration:6s" cx="${x}" cy="${y}" r="${f1(r + 4)}" fill="#fff0c2" opacity=".35"/>`
  + `<g class="xd-rock"><g mask="url(#hcw-dm)" transform="translate(${f1(x - 31 * r / 13)} ${f1(y - 34 * r / 13)}) scale(${f1(r / 13)})"><circle cx="31" cy="34" r="13" fill="#f6e3a0"/>`
  + `<circle cx="26" cy="38" r="2.6" fill="#e6cd80"/><circle cx="24" cy="29.5" r="1.6" fill="#e6cd80"/><circle cx="30.5" cy="43" r="1.4" fill="#e6cd80"/>`
  + `<path d="M21 31A11 11 0 0 1 27 23" fill="none" stroke="#fff6d6" stroke-width="1.6" stroke-linecap="round"/></g></g>`;
/** the drawn icon for a condition, 54 × 54 around (32, 32); `night` swaps the sun of partly cloudy for the moon */
function drawnGlyph(c, night = false) {
  const bob = (inner, dur, amp) => `<g class="xd-bob" style="--amp:${amp}px;${an(dur, rnd(0, dur))}">${inner}</g>`;
  const star = (x, y, s) => sparkle(x, y, s, "#ffd76a", "xd-tw", an(rnd(2.2, 3.6), rnd(0, 3.6)));
  const drops = (xs, y0, dur) => xs.map(x => { const a = an(dur * rnd(.92, 1.08), rnd(0, dur));
    return `<g class="xd-drop" style="${a}"><path d="${tear(x, y0)}" fill="#4a97ee"/><path d="M${f1(x - 1.1)} ${f1(y0 + .2)}q-.2 1.3 .7 2" fill="none" stroke="#bfe0ff" stroke-width=".9" stroke-linecap="round"/></g>`
      + `<ellipse class="xd-splash" style="${a}" cx="${f1(x - 1)}" cy="${f1(y0 + 14)}" rx="3.4" ry="1.1" fill="none" stroke="#4a97ee" stroke-width="1"/>`; }).join("");
  const flakes = (xs, y0) => xs.map((x, i) => `<g class="xd-flake" style="${an(rnd(2.8, 3.5), rnd(0, 3.5))}">${i % 2 ? `<circle cx="${x}" cy="${y0}" r="2.1" fill="#fff" stroke="#8fb0de" stroke-width="1"/>` : crystal(x, y0, 3.6, 1.1)}</g>`).join("");
  const hail = (xs, y0) => xs.map(x => `<g class="xd-hail" style="${an(rnd(1.1, 1.35), rnd(0, 1.3))}"><circle cx="${x}" cy="${y0}" r="2.5" fill="#e7f1ff" stroke="#86a8d8" stroke-width="1"/><circle cx="${f1(x - .8)}" cy="${f1(y0 - .8)}" r=".8" fill="#fff"/></g>`).join("");
  const bt = an(rnd(3.4, 4.4), rnd(0, 3)), bolt = `<g class="xd-bolt" style="${bt}"><path d="${BOLT}" fill="#ffc53d"/><path d="${BOLT2}" fill="#ffa62b"/></g>`;
  const t = DCL[c] || "L", wetCloud = belly => bob(dCloud(32, 42, 1.05, t, belly ? bt : ""), 9, 1.2), svg = g => `<svg viewBox="5 5 54 54" aria-hidden="true">${g}</svg>`;
  switch (c) {
    case "sunny": return svg(dSun(32, 32, 15));
    case "clear-night": return svg(dMoon(31, 34, 13) + star(50, 15, 3.6) + star(54, 33, 2.4) + star(13, 17, 2.8) + `<circle class="xd-tw" style="${an(3, 1)}" cx="44" cy="10" r=".9" fill="#ffe9a8"/>`);
    case "partlycloudy": return svg((night ? dMoon(42, 22, 9) + star(15, 15, 2.8) + star(54, 40, 2) : dSun(41, 24, 10)) + bob(dCloud(28, 52, .95, "L"), 8, 1.8));
    case "rainy": return svg(drops([23, 32, 41], 47, 1.15) + wetCloud());
    case "pouring": return svg(drops([19, 26, 33, 40, 47], 46, .8) + bob(dCloud(43, 30, .6, "K"), 10, -1.2) + wetCloud());
    case "lightning": return svg(bolt + wetCloud(true));
    case "lightning-rainy": return svg(drops([21, 45], 47, 1) + bolt + wetCloud(true));
    case "snowy": return svg(flakes([22, 31, 40, 48], 48) + wetCloud());
    case "snowy-rainy": return svg(drops([24, 40], 47, 1.15) + flakes([32, 48], 48) + wetCloud());
    case "hail": return svg(hail([23, 32, 41], 47) + wetCloud());
    case "fog": return svg(dCloud(32, 32, .82, "G") + [[40, 12, 52], [47, 8, 56], [54, 14, 50]].map(([y, a, b], i) =>
      `<path class="xd-fog" style="--amp:${2.5 + i}px;${an(3.4 + i, rnd(0, 4))}" d="M${a} ${y}q3 -2.4 6 0${"t6 0".repeat(Math.round((b - a) / 6) - 1)}" fill="none" stroke="#a6b4c9" stroke-width="3" stroke-linecap="round"/>`).join(""));
    case "windy": case "windy-variant": return svg((c === "windy-variant" ? bob(dCloud(43, 24, .6, "L"), 6, 2) : "")
      + GUSTS.map((d, i) => `<path class="xd-gust" pathLength="100" style="${an(3.4, i + rnd(0, .3))}" d="${d}" transform="translate(0 ${c === "windy-variant" ? 8 : 0})" fill="none" stroke="#8aa5ca" stroke-width="3" stroke-linecap="round"/>`).join("")
      + [0, 2.6].map(d => `<g class="xd-leaf" style="animation-delay:-${f1(d + rnd(0, 1))}s"><path d="M-4 0C-2 -3.2 2.8 -3.2 4 0C2.8 3.2 -2 3.2 -4 0Z" fill="#8cc04f"/><path d="M-4 0H3" stroke="#5f8f2c" stroke-width=".7"/></g>`).join(""));
    case "exceptional": return svg(`<path d="M32 12 L54 50 H10 Z" fill="#ffb24d" stroke="#ffb24d" stroke-width="3" stroke-linejoin="round"/><path d="M32 12 L54 50 H32 Z" fill="#f29a2e"/><rect x="30" y="25" width="4" height="14" rx="2" fill="#3a2a10"/><circle cx="32" cy="44" r="2.4" fill="#3a2a10"/>`);
    default: return svg(bob(dCloud(41, 36, .68, "K"), 11, -1.6) + bob(dCloud(29, 51, 1, "L"), 8, 1.8));   // cloudy
  }
}
// the colour sky per kind: [top, bottom]
const DBG = { sun: ["#5aa2ea", "#2f6fc2"], partly: ["#5f9fe0", "#3471bd"], cloudy: ["#8fa2bd", "#5f7495"], wind: ["#5d9bd8", "#3a74b6"], rain: ["#71879f", "#465a78"], pour: ["#5d7190", "#37475f"],
  hail: ["#71879f", "#465a78"], storm: ["#4f4a7a", "#272443"], bolt: ["#4f4a7a", "#272443"], snow: ["#a2b5cf", "#6c82a3"], sleet: ["#90a4c0", "#5f7594"], fog: ["#a9b2bd", "#808a96"], night: ["#272b47", "#12131d"] };
// clouds at three depths: [scale, bottom y on a 200-high sky, seconds per crossing, start 0..1, palette, opacity]
const DCLOUDS = { sun: [], night: [[1.2, 70, 130, .5, "dk", .18]],
  partly: [[1.6, 150, 80, .15, "cl", .3], [1, 196, 60, .6, "cl", .26]],
  cloudy: [[2.6, 70, 90, .1, "dk", .42], [1.8, 118, 70, .5, "cl", .5], [1.2, 160, 52, .85, "cl", .42], [.8, 196, 38, .3, "cl", .3]],
  rain: [[3.2, 52, 80, .1, "dk", .5], [2.2, 64, 60, .6, "dk", .42]], pour: [[3.4, 54, 60, .1, "dk", .55], [2.6, 66, 46, .55, "dk", .5]],
  storm: [[3.4, 54, 54, .1, "st", .6], [2.4, 70, 40, .6, "st", .5]], snow: [[2.8, 54, 90, .2, "dk", .45], [1.8, 76, 64, .7, "cl", .4]],
  fog: [[2.4, 80, 110, .3, "cl", .3]], wind: [[1.1, 70, 14, .2, "cl", .5], [.8, 128, 10, .7, "cl", .4], [.6, 172, 8, .45, "cl", .32]] };
Object.assign(DCLOUDS, { bolt: DCLOUDS.storm, sleet: DCLOUDS.snow, hail: DCLOUDS.rain });
let dzN = 0;
/** the drawn sky. W × H is the slot's own frame (the svg slices to the real size, anchored right, where the icon sits);
    colour: its own sky behind everything; soft: shapes over the card's surface (light: a white Classic or Nova light card) */
const WING = "M.6 -.6C-1.4 -3.5 -4.6 -4.5 -10.6 -2.4C-6.8 -2.5 -3.6 -1.5 -1.2 1.1Z";   // the left wing, from the shoulder at 0,0
function drawnScene(cond, k, night, still, slot, soft, light, ico = true) {
  const [W, H, sx, sy, size] = slot === "popup" ? [570, 240, 478, 124, 96] : slot === "card" ? [320, 200, 271, 47, 74] : [320, 200, 262, 96, 80];
  const moon = k === "night" || (night && k === "partly"), sunny = !night && (k === "sun" || k === "partly"), dark = !soft || night || !light;
  const P = dark ? { cl: ["#ffffff", "#dce5f1"], dk: ["#c3cddd", "#97a5bb"], st: ["#8e88b8", "#625d8c"], fall: "#e8f1ff", fallO: .7, flake: "#ffffff", ring: "#ffffff", ringO: .075, bird: "#ffffff", fog: "#ffffff", gust: "#ffffff" }
    : { cl: ["#ffffff", "#dfe6f0"], dk: ["#d3dbe7", "#b3bfd1"], st: ["#c9c5e3", "#a29dc8"], fall: "#6f9edc", fallO: .55, flake: "#a6bfe2", ring: "#ffb84d", ringO: .085, bird: "#7b8aa3", fog: "#dde3ec", gust: "#a7b9d3" };
  const id = `hcw-dz${dzN++}`, sy2 = H / 200;
  let g = "";
  if (!soft) { const [c0, c1] = moon ? DBG.night : DBG[k] || DBG.cloudy; g += `<defs><linearGradient id="${id}" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${c0}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`; }
  // soft rings of light around the sun or moon, breathing out of step
  if (sunny || moon) { const ringC = moon ? "#c9ceff" : P.ring;
    g += [44, 74, 108, 146].map((r, i) => `<circle class="xs-ring" style="${an(7 + i * 1.3, i * 1.7)}" cx="${sx}" cy="${sy}" r="${r}" fill="${ringC}" fill-opacity="${moon ? P.ringO * .7 : P.ringO}"/>`).join(""); }
  if (moon) { for (let i = 0; i < Math.round(22 * W / 320); i++) g += `<circle class="xd-tw" style="${an(rnd(2.4, 5), rnd(0, 5))}" cx="${f1(rnd(6, W - 20))}" cy="${f1(rnd(6, H * .72))}" r="${f1(rnd(.6, 1.5))}" fill="#fff"/>`;
    g += [[.14, .2, 4.5], [.36, .12, 3.4], [.55, .34, 2.8], [.72, .62, 3.2]].map(([px, py, s]) => sparkle(W * px, H * py, s, "#ffe7a0", "xd-tw", an(rnd(3, 5), rnd(0, 5)))).join("")
      + `<line class="xs-shoot" style="animation-delay:-${f1(rnd(0, 10))}s" x1="${f1(W * .1)}" y1="${f1(H * .12)}" x2="${f1(W * .1 + 24)}" y2="${f1(H * .12 + 10)}" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/>`; }
  for (const [s, y, dur, pos, pal, op] of DCLOUDS[k] || []) { const [f, sh] = P[pal], w = 42 * s, d = dur * W / 320;
    g += `<g class="xs-cl" style="--run:${f1(W + w)}px;${an(d, pos * d)}" opacity="${f2(soft ? op * (dark ? .55 : .8) : op)}"><g transform="translate(${f1(-w / 2)} ${f1(y * sy2)}) scale(${s})"><g fill="${sh}" transform="translate(0 1.4)">${CLP}</g><g fill="${f}" transform="translate(0 -1.4) scale(.96)">${CLP}</g></g></g>`; }
  // birds on a fine day: a small body and two tapered wings that turn at the shoulder, a few beats and then a glide
  if (sunny) [[.34, 0], [.42, 3.5], [.3, 9]].slice(0, k === "sun" ? 3 : 2).forEach(([py, d], i) =>
    g += `<g class="xs-fly" style="--W:${W + 60}px;${an(22, d + i * .6)}"><g transform="translate(-30 ${f1(H * py + i * 9)}) scale(${f2(1 - i * .18)})"><g class="xs-bird" style="animation-delay:-${f2(i * 1.3)}s" fill="${P.bird}" opacity=".9"><path d="M-3.4 .5C-1.6 -.9 1.4 -1.1 3.6 .1C1.6 1.1 -1 1.4 -3.4 .5Z"/>${["", ' transform="scale(-1 1)"'].map(m => `<g${m}><path class="xs-wing" style="animation-delay:-${f2(i * 1.3)}s" d="${WING}"/></g>`).join("")}</g></g></g>`);
  // rain: at one slant, splashes along the bottom. On the card long thin drops in three depths that fall fast (short round ones looked like snow)
  const wet = { rain: 1, storm: 1.2, pour: 1.9, sleet: .5, bolt: .2 }[k];
  if (wet) { const ang = k === "pour" || k === "storm" ? 16 : 11, fall = H + 30, dx = f1(-Math.tan(ang * Math.PI / 180) * fall);
    if (slot === "card") for (let i = 0; i < Math.round(34 * wet); i++) { const z = i % 3, x = rnd(0, W + 60), L = [11, 16, 23][z] * rnd(.85, 1.15), r = [.5, .75, 1.05][z], d = [.8, .62, .48][z] * (k === "pour" || k === "storm" ? .82 : 1) * rnd(.92, 1.08);
      g += `<g class="xs-fall" style="--dx:${dx}px;--fall:${fall}px;${an(d, rnd(0, d))}"><path transform="rotate(${ang} ${f1(x)} -4)" d="M${f1(x)} ${f1(-4 - L)}L${f1(x + r)} ${f1(-4 - r)}A${r} ${r} 0 0 1 ${f1(x - r)} ${f1(-4 - r)}Z" fill="${P.fall}" fill-opacity="${f2(P.fallO * [.5, .75, 1][z])}"/></g>`; }
    else for (let i = 0; i < Math.round(20 * wet * W / 320); i++) { const x = rnd(0, W + 40), s = rnd(.7, 1.25), near = s > 1.05;
      g += `<g class="xs-fall" style="--dx:${dx}px;--fall:${fall}px;${an((k === "pour" ? .7 : .95) * (near ? .8 : 1) * fall / 230, rnd(0, 1))}"><path transform="rotate(${ang} ${f1(x)} -14)" d="${tear(x, -14, s)}" fill="${P.fall}" fill-opacity="${f2(P.fallO * (near ? 1 : .7))}"/></g>`; }
    for (let i = 0; i < Math.round(9 * wet * W / 320); i++) { const x = rnd(8, W - 8), y = H - rnd(3, 14);
      g += `<path class="xs-splash" style="${an(rnd(.9, 1.3), rnd(0, 1.3))}" d="M${f1(x - 4)} ${f1(y)}l-2 -3.4M${f1(x)} ${f1(y - 1)}v-4.2M${f1(x + 4)} ${f1(y)}l2 -3.4" fill="none" stroke="${P.fall}" stroke-opacity="${P.fallO}" stroke-width="1.4" stroke-linecap="round"/>`; } }
  if (k === "snow" || k === "sleet") { const fall = H + 24;
    for (let i = 0; i < Math.round((k === "sleet" ? 12 : 24) * W / 320); i++) { const d = rnd(7, 12) * fall / 220, big = i % 4 === 0, x = rnd(0, W + 20);
      g += `<g class="xs-fall" style="--dx:${-Math.round(rnd(6, 24))}px;--fall:${fall}px;${an(big ? d * .8 : d, rnd(0, d))}"><g class="xs-sway" style="--amp:${f1(rnd(3, 8))}px;${an(rnd(2.2, 4), rnd(0, 4))}">`
        + (big ? `<g class="xd-spin" style="animation-duration:${f1(rnd(7, 12))}s" opacity=".95">${crystal(x, -10, rnd(4.5, 6.5), 1.3, dark ? "rgba(120,150,200,.55)" : "#b4c8e6", P.flake)}</g>`
          : `<circle cx="${f1(x)}" cy="-8" r="${f1(rnd(1.6, 3.2))}" fill="${P.flake}" opacity="${f2(rnd(.7, 1))}"/>`) + `</g></g>`; } }
  if (k === "hail") for (let i = 0; i < Math.round(14 * W / 320); i++)
    g += `<circle class="xs-hail" style="--dx:${-Math.round(rnd(4, 12))}px;--land:${Math.round(H * rnd(.78, .97) + 8)}px;${an(rnd(1.2, 1.7), rnd(0, 1.7))}" cx="${f1(rnd(0, W))}" cy="-8" r="${f1(rnd(2.2, 3.4))}" fill="#f2f7ff" stroke="#b9cbe6" stroke-width=".8"/>`;
  // thunder: a big two-tone bolt behind the clouds, the sky flashes with it
  if (k === "storm" || k === "bolt") [[.6, 5.5], [.84, 7.3]].forEach(([px, dur]) => { const a = an(dur, rnd(0, dur)), tr = `translate(${f1(W * px - 100)} ${f1(-80 * sy2)}) scale(${f1(3 * Math.max(.8, sy2))})`;
    g += `<rect class="xs-flash" style="${a}" width="${W}" height="${H}" fill="#fff"/><g class="xs-bolt" style="${a}" transform="${tr}"><path d="${BOLT}" fill="#ffd54d"/><path d="${BOLT2}" fill="#ffab33"/></g>`; });
  // fog: long wavy bands sliding past each other
  if (k === "fog") for (let i = 0; i < 4; i++) { const y = H * (.36 + i * .18), n = Math.round(W * 1.6 / 48);
    g += `<path class="xs-sway" style="--amp:${Math.round(rnd(18, 32))}px;${an(rnd(8, 12), rnd(0, 10))}" d="M${f1(-W * .3)} ${f1(y)}q12 -7 24 0${"t24 0".repeat(n * 2)}" fill="none" stroke="${P.fog}" stroke-opacity="${f2((soft ? .6 : 1) * (.12 + i * .04))}" stroke-width="${10 + i * 3}" stroke-linecap="round"/>`; }
  if (k === "wind") { for (let i = 0; i < 4; i++) { const x = rnd(10, W * .45), y = H * (.28 + i * .16), L = rnd(W * .25, W * .42), up = i % 2 ? -1 : 1;
      g += `<path class="xd-gust" pathLength="100" style="${an(rnd(3.2, 4.2), rnd(0, 4))}" d="M${f1(x)} ${f1(y)}H${f1(x + L)}c12 0 16 ${-12 * up} 7 ${-16 * up}c-6 -3 -11 ${3 * up} -7 ${7 * up}" fill="none" stroke="${P.gust}" stroke-opacity="${soft ? .5 : .75}" stroke-width="2.4" stroke-linecap="round"/>`; }
    for (let i = 0; i < 3; i++) g += `<g transform="translate(0 ${f1(H * rnd(.3, .8))})"><g class="xs-leaf" style="--W:${W}px;${an(rnd(7, 10), rnd(0, 10))}"><path d="M-6 0C-3 -4.5 4 -4.5 6 0C4 4.5 -3 4.5 -6 0Z" fill="${["#a9c95f", "#e3a548", "#8cc04f"][i]}"/><path d="M-6 0H5" stroke="rgba(0,0,0,.25)" stroke-width=".8"/></g></g>`; }
  if (!soft && night && !moon) g += `<rect width="${W}" height="${H}" fill="#0b0f2c" opacity=".42"/>`;
  // the weather itself, in the middle of the sunburst
  if (ico) g += drawnGlyph(cond, night).replace("<svg ", `<svg class="xs-ico" x="${sx - size / 2}" y="${sy - size / 2}" width="${size}" height="${size}" `);
  return `<div class="sky drawn${soft ? ` simple k-${k}${night ? " nt" : ""}` : " col"}${still ? " still" : ""}" aria-hidden="true"><svg class="xs" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMaxYMid slice">${g}</svg><i class="xs-grain"></i></div>`;
}
/** render once in the panel root, outside anything that can be hidden */
export const wxDefs = unsafeHTML(`<svg class="wxdefs" width="0" height="0" aria-hidden="true">${DEFS}</svg>`);
const ICONS = new Map();
/** animated icon for a weather condition, `size` in px; "partlycloudy-night" (nightCond) is our own */
export function wxIcon(c, size = 24, st) {
  st = iconStyle(st);
  const k = `${c}|${size}|${st}`;
  if (!ICONS.has(k)) ICONS.set(k, unsafeHTML(`<span class="wxi${st === "real" ? "" : " " + st}" style="--s:${size}px">${st === "simple" ? lineGlyph(c) : st === "drawn" ? (c === "partlycloudy-night" ? drawnGlyph("partlycloudy", true) : drawnGlyph(c)) : glyph(c)}</span>`));
  return ICONS.get(k);
}

/* =========================================================== cloud textures =========================================================== */
const PAL = { light: [[255, 255, 255], [172, 183, 200]], grey: [[234, 237, 243], [124, 132, 147]], dark: [[192, 198, 210], [74, 80, 95]], storm: [[164, 154, 190], [48, 43, 68]] };
const TEXTURES = ["cu-light-0", "cu-light-1", "cu-light-2", "cu-grey-0", "cu-grey-1", "cu-dark-0", "cu-storm-0", "st-grey-0", "st-grey-1", "st-dark-0", "st-dark-1", "st-storm-0", "st-storm-1", "st-light-0"];
function noise(seed) {
  let q = seed * 7919 % 233280; const r = () => (q = (q * 9301 + 49297) % 233280) / 233280;
  const a = [...Array(256).keys()]; for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const p = new Uint8Array(512); for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const v = new Float32Array(256).map(() => r()), sm = x => x * x * (3 - 2 * x);
  const n = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), w = sm(y - yi), X = xi & 255, Y = yi & 255, X1 = (X + 1) & 255, Y1 = (Y + 1) & 255;
    const g = (i, j) => v[p[p[i] + j]], a0 = g(X, Y) + (g(X1, Y) - g(X, Y)) * u, a1 = g(X, Y1) + (g(X1, Y1) - g(X, Y1)) * u; return a0 + (a1 - a0) * w; };
  return (x, y) => { let s = 0, amp = .5, f = 1; for (let o = 0; o < 5; o++) { s += n(x * f + o * 17.3, y * f + o * 9.1 + 50) * amp; amp *= .5; f *= 2.03; } return s / .97; };
}
/** one cloud: a heap (cu) or a layer (st) of fbm noise, lit from above: thin tops bright, deep bottoms in shade */
function cloudTexture(shape, pal, seed) {
  const cu = shape === "cu", W = cu ? 340 : 480, H = cu ? 200 : 160, fb = noise(seed + (cu ? 11 : 53));
  let q = seed * 131 + 7; const r = () => (q = (q * 9301 + 49297) % 233280) / 233280;
  const blobs = [[.30, .64, .22], [.47, .52, .28], [.64, .56, .25], [.76, .66, .19], [.40, .70, .21], [.58, .70, .22]].map(([x, y, rr]) => [x + (r() - .5) * .08, y + (r() - .5) * .08, rr * (.85 + r() * .3)]);
  const D = new Float32Array(W * H), F = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x / W, ny = y / H; let m;
    if (cu) { m = 0; for (const [bx, by, br] of blobs) m = Math.max(m, 1 - Math.hypot((nx - bx) * W / H, ny - by) / br); m *= sstep(.97, .74, ny); }
    else m = (1 - Math.abs(ny - .5) / .44) * sstep(0, .22, nx) * sstep(1, .78, nx);
    const f = cu ? fb(x / 34, y / 34) : fb(x / 52, y / 26);
    const edge = sstep(0, .14, nx) * sstep(1, .86, nx) * sstep(0, .2, ny) * sstep(1, .86, ny);   // never end in a straight line
    F[y * W + x] = f; D[y * W + x] = sstep(.12, .6, m * 1.3 + (f - .5) * (cu ? 1.2 : 1.7) - .08) * edge;
  }
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"), img = g.createImageData(W, H), [lit, sh] = PAL[pal], k1 = Math.round(H * .06), k2 = Math.round(H * .14);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = D[i]; if (d <= 0) continue;
    const up1 = y - k1 >= 0 ? D[i - k1 * W] : 0, up2 = y - k2 >= 0 ? D[i - k2 * W] : 0;
    const L = Math.min(1, Math.max(0, 1.05 - (up1 * .45 + up2 * .45) - (y / H) * .22 + (F[i] - .5) * .35));
    const o = i * 4; for (let ch = 0; ch < 3; ch++) img.data[o + ch] = sh[ch] + (lit[ch] - sh[ch]) * L; img.data[o + 3] = d * 255;
  }
  g.putImageData(img, 0, 0); return c.toDataURL();
}
const TX = {}; let txBusy = false;
/** draw the cloud textures one at a time while the browser is idle, then hand them to every host that asked */
function ensureTextures(host) {
  if (!host?.style) return;
  const apply = () => { for (const [n, url] of Object.entries(TX)) host.style.setProperty(`--sk-${n}`, `url(${url})`); };
  if (Object.keys(TX).length === TEXTURES.length) { if (!host.__skyTx) { host.__skyTx = true; apply(); } return; }
  (ensureTextures.hosts ||= new Set()).add(host);
  if (txBusy) return; txBusy = true;
  const idle = window.requestIdleCallback || (fn => setTimeout(fn, 30));
  const step = () => { const n = TEXTURES.find(x => !TX[x]);
    if (!n) { for (const h of ensureTextures.hosts) { h.__skyTx = true; for (const [k, url] of Object.entries(TX)) h.style.setProperty(`--sk-${k}`, `url(${url})`); } return; }
    const [shape, pal, seed] = n.split("-"); TX[n] = cloudTexture(shape, pal, +seed + 1); idle(step); };
  idle(step);
}

/* =========================================================== the scene =========================================================== */
/** HA condition → scene kind */
const KIND = { sunny: "sun", "clear-night": "night", partlycloudy: "partly", cloudy: "cloudy", rainy: "rain", pouring: "pour", lightning: "bolt", "lightning-rainy": "storm",
  snowy: "snow", "snowy-rainy": "sleet", hail: "hail", fog: "fog", windy: "wind", "windy-variant": "wind", exceptional: "cloudy" };
export const skyKind = c => KIND[c] || "cloudy";
// clouds per kind: [width, top (px on a 320 × 200 card), opacity, seconds per crossing, texture, blur, start 0..1]; sizes are stored as % so one scene fits every card and the popup
const CLOUDS = {
  sun: [], night: [[230, 34, .2, 140, "st-dark-0", 1.5, .45]],
  partly: [[150, -8, .95, 58, "cu-light-0", 0, .22], [112, 52, .75, 80, "cu-light-1", .6, .72]],
  cloudy: [[290, -58, .9, 95, "st-grey-0", .5, .1], [190, -16, .85, 62, "cu-grey-0", 0, .45], [240, 18, .5, 115, "st-grey-1", 1, .8], [170, -34, .9, 72, "cu-light-2", 0, .72]],
  rain: [[320, -70, .95, 85, "st-dark-0", .3, .1], [210, -34, .85, 58, "cu-dark-0", 0, .5], [280, -58, .85, 100, "st-dark-1", .8, .8]],
  storm: [[340, -74, 1, 52, "st-storm-0", .3, .1], [230, -40, .9, 40, "cu-storm-0", 0, .5], [300, -62, .9, 62, "st-storm-1", .6, .82]],
  snow: [[300, -64, .85, 100, "st-light-0", .6, .2], [190, -38, .7, 72, "cu-grey-1", .3, .7]],
  fog: [[340, -46, .45, 125, "st-light-0", 2, .3]],
  wind: [[150, -10, .85, 18, "cu-light-0", 0, .2], [120, 40, .6, 24, "cu-light-2", .6, .7]]
};
Object.assign(CLOUDS, { pour: CLOUDS.rain, bolt: CLOUDS.storm, sleet: CLOUDS.snow, hail: CLOUDS.rain });

/** a jagged line: midpoint displacement sideways to the line's own direction, so it works for falling and for crawling bolts */
function boltPath(x0, y0, x1, y1, disp, depth) {
  let pts = [[x0, y0], [x1, y1]];
  for (let d = 0; d < depth; d++) { const np = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1], dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1, o = (Math.random() - .5) * disp, tt = .5 + (Math.random() - .5) * .2;
      np.push([ax + dx * tt - dy / len * o, ay + dy * tt + dx / len * o], [bx, by]); }
    pts = np; disp /= 1.85; }
  return pts;
}
const dPath = pts => "M" + pts.map(p => p[0].toFixed(1) + " " + p[1].toFixed(1)).join(" L");
const forksOf = (main, ts, len, W, H, down = 1) => ts.map(f => { const p = main[Math.floor(f * main.length)], dir = Math.random() < .5 ? -1 : 1;
  return boltPath(p[0], p[1], p[0] + dir * W * len * rnd(.6, 1.2), p[1] + H * down * rnd(.12, .3), W * .07, 4); });
/* four kinds of strike: each gives the bolt, its forks, where the sky lights up and the line width */
const BOLTS = {
  ground: (W, H) => { const x0 = W * rnd(.35, .75), main = boltPath(x0, -6, x0 + W * rnd(-.15, .15), H * 1.1, W * .2, 6); return { main, forks: forksOf(main, [.25, .45, .62], .14, W, H), fx: x0 / W, fy: 0, w: 1.5 }; },
  diagonal: (W, H) => { const main = boltPath(W * rnd(-.02, .12), -6, W * rnd(.4, .6), H * 1.1, W * .18, 6); return { main, forks: forksOf(main, [.18, .35, .5, .68], .18, W, H), fx: .1, fy: 0, w: 1.3 }; },
  spider: (W, H) => { const y0 = H * rnd(.1, .2), main = boltPath(W * rnd(-.05, .1), y0, W * rnd(.9, 1.05), H * rnd(.08, .24), H * .35, 6); return { main, forks: forksOf(main, [.15, .3, .45, .6, .75, .88], .05, W, H, .7), fx: .5, fy: y0 / H, w: 1.1, wide: true }; },
  distant: (W, H) => { const x0 = W * rnd(.65, .9), main = boltPath(x0, H * .38, x0 + W * rnd(-.06, .06), H * 1.05, W * .07, 5); return { main, forks: forksOf(main, [.35], .06, W, H * .5), fx: x0 / W, fy: .45, w: .8, dist: true }; }
};
function lightning() {
  const W = 320, H = 200;
  return Object.keys(BOLTS).sort(() => Math.random() - .5).slice(0, 3).map(kind => {
    const b = BOLTS[kind](W, H), pat = ["", "2", "3"][Math.floor(Math.random() * 3)], anim = `animation-duration:${rnd(8, 13).toFixed(1)}s;animation-delay:-${rnd(0, 12).toFixed(1)}s`;
    return `<i class="sk-fl${b.dist ? " dim" : ""}" style="--fx:${(b.fx * 100).toFixed(0)}%;--fy:${(b.fy * 100).toFixed(0)}%;animation-name:sk-flash${pat};${anim}"></i>`
      + `<svg class="sk-bolt${b.dist ? " dist" : ""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="animation-name:sk-strike${pat};${anim}">`
      + `<path class="gw" d="${dPath(b.main)}" stroke-width="${((b.wide ? 7 : 6) * b.w / 1.5).toFixed(1)}"/>${b.forks.map(x => `<path class="gw" d="${dPath(x)}" stroke-width="${(3 * b.w / 1.5).toFixed(1)}"/>`).join("")}`
      + `${b.forks.map(x => `<path class="br" d="${dPath(x)}" stroke-width="${(.8 * b.w / 1.5).toFixed(2)}"/>`).join("")}<path class="co" d="${dPath(b.main)}" stroke-width="${b.w}"/></svg>`;
  }).join("") + `<i class="sk-fl far" style="--fx:${rnd(10, 90).toFixed(0)}%;--fy:0%;animation-name:sk-farflash;animation-duration:${rnd(12, 16).toFixed(1)}s;animation-delay:-${rnd(0, 10).toFixed(1)}s"></i>`;
}
/** falling streaks at three depths (rain) or round pellets (hail); `still` places them without motion */
function streaks(amount, ang, speed, still, hail, big) {
  const fall = big ? 900 : 280, dx = Math.round(-Math.tan(ang * Math.PI / 180) * fall), sz = big ? 1.7 : 1, tm = big ? 2.1 : 1; let x = "", n = 0;
  for (const [cls, op, len, wd, dur, cnt] of [["far", .28, 9, 1, .8, 26], ["mid", .5, 16, 1.2, .66, 16], ["near", .8, 30, 1.6, .54, 7]]) {
    for (let i = 0; i < Math.round(cnt * amount * (big ? 3.2 : 1)); i++, n++) {
      const pos = `left:${rnd(-5, 125).toFixed(1)}%;${still ? `top:${rnd(-5, 95).toFixed(0)}%;` : ""}`, odd = n % 2 ? " sk-o" : "";
      x += hail ? `<i class="sk-h ${cls}${odd}" style="--dx:${dx}px;${pos}--z:${(wd * 2.2 * sz).toFixed(1)}px;opacity:${(op + .15).toFixed(2)};animation-duration:${(dur * .7 * tm * rnd(.85, 1.15)).toFixed(2)}s;animation-delay:-${rnd(0, 1).toFixed(2)}s"></i>`
        : `<i class="sk-d ${cls}${odd}" style="--a:${ang}deg;--dx:${dx}px;${pos}width:${(wd * (big ? 1.25 : 1)).toFixed(2)}px;height:${Math.round(len * sz * rnd(.8, 1.25))}px;opacity:${(op * rnd(.75, 1)).toFixed(2)};animation-duration:${(dur * tm * rnd(.85, 1.15) * speed).toFixed(2)}s;animation-delay:-${rnd(0, 1).toFixed(2)}s"></i>`;
    } }
  return x;
}
function flakes(amount, still, big) {
  let x = "", n = 0; const k = big ? 3 : 1, tm = big ? 2.4 : 1;
  for (const [cls, s0, s1, o0, o1, d0, d1, cnt] of [["far", 1.4, 2.4, .45, .65, 15, 20, 30], ["mid", 2.6, 4, .7, .9, 9, 13, 18], ["near", 5, 8, .5, .7, 6, 8, 5]]) {
    for (let i = 0; i < Math.round(cnt * amount * k); i++, n++) { const sz = (rnd(s0, s1) * (big ? 1.4 : 1)).toFixed(1), sw = Math.round(rnd(6, 16)) * (Math.random() < .5 ? -1 : 1);
      x += `<i class="sk-f ${cls}${n % 2 ? " sk-o" : ""}" style="--sw:${sw}px;--wx:-${Math.round(rnd(10, 30))}px;left:${rnd(0, 105).toFixed(1)}%;${still ? `top:${rnd(0, 95).toFixed(0)}%;` : ""}width:${sz}px;height:${sz}px;opacity:${rnd(o0, o1).toFixed(2)};animation-duration:${(rnd(d0, d1) * tm).toFixed(1)}s;animation-delay:-${(tm * rnd(0, d1)).toFixed(1)}s"></i>`; } }
  return x;
}
/** raindrops on the window: beads landing one by one, a few big ones that suddenly run down and leave a wet trail.
 *  Sharp, in front of the soft sky; px sizes, more of them on the page than in a card */
function glass(amount, still, big) {
  let x = "", n = 0;
  const beads = Math.round((big ? 110 : 26) * amount), runs = Math.round((big ? 9 : 3) * amount), s0 = big ? 3 : 2.2, s1 = big ? 11 : 7;
  for (let i = 0; i < beads; i++, n++) {
    const sz = Math.random() < .8 ? rnd(s0, (s0 + s1) / 2) : rnd((s0 + s1) / 2, s1);
    x += `<i class="gb${n % 2 ? " sk-o" : ""}" style="--s:${sz.toFixed(1)}px;left:${rnd(1, 99).toFixed(1)}%;top:${rnd(1, 97).toFixed(1)}%${still ? "" : `;--t:${rnd(9, 24).toFixed(1)}s;--dl:-${rnd(0, 24).toFixed(1)}s`}"></i>`;
  }
  for (let i = 0; i < runs; i++) {
    const sz = rnd(big ? 10 : 6.5, big ? 15 : 9.5), d = Math.round(big ? rnd(220, 520) : rnd(60, 130)), at = `left:${rnd(4, 96).toFixed(1)}%;top:${rnd(-4, big ? 50 : 40).toFixed(1)}%`;
    const tm = still ? "" : `;--t:${rnd(10, 18).toFixed(1)}s;--dl:-${rnd(0, 18).toFixed(1)}s`;
    x += `<i class="gt" style="--s:${sz.toFixed(1)}px;--d:${d}px;${at}${tm}"></i><i class="gr" style="--s:${sz.toFixed(1)}px;--d:${d}px;${at}${tm}"></i>`;
  }
  return `<div class="glass${still ? " still" : ""}" aria-hidden="true">${x}</div>`;
}
function buildScene(k, night, still, big, simple) {
  let x = "";
  if (simple) return simpleScene(k, night, still, big);
  if (!big && (k === "night" || (night && k === "partly"))) for (let i = 0; i < 18; i++) x += `<i class="sk-st" style="left:${rnd(2, 80).toFixed(1)}%;top:${rnd(4, 75).toFixed(1)}%;animation-delay:-${rnd(0, 4).toFixed(1)}s;transform:scale(${rnd(.5, 1.1).toFixed(2)})"></i>`;
  for (const [w, t, o, dur, tx, blur, pos] of big ? [] : CLOUDS[k] || []) {   // the page has its own photo: no clouds or stars there
    const wp = w / 320 * 100, run = (320 / w + 1) * 100 + 4, place = still ? `left:calc(${(pos * 100).toFixed(0)}% - ${(wp * (1 - pos)).toFixed(1)}%);` : "";
    x += `<i class="sk-cl" style="--w:${wp.toFixed(1)}%;--ar:${tx.startsWith("cu") ? 1.7 : 3};--tx:var(--sk-${tx});--run:${run.toFixed(0)}%;${place}top:${(t / 2).toFixed(1)}%;opacity:${o};animation-duration:${dur}s;animation-delay:-${(pos * dur).toFixed(1)}s${blur ? `;filter:blur(${blur}px)` : ""}"></i>`;
  }
  if (k === "rain" || k === "storm" || k === "pour" || k === "sleet") x += streaks({ rain: 1, storm: 1.4, pour: 1.7, sleet: .5 }[k], k === "storm" || k === "pour" ? 16 : 10, k === "storm" ? .88 : 1, still, false, big);
  if (k === "hail") x += streaks(.9, 8, 1, still, true, big);
  if (k === "snow" || k === "sleet") x += flakes(k === "sleet" ? .55 : 1, still, big);
  const wet = k === "rain" || k === "storm" || k === "pour" || k === "hail";
  if (wet) x += `<i class="sk-haze"></i>`;
  if (k === "fog") x += [24, 52, 80].map((top, i) => `<i class="sk-mist" style="top:${top}%;animation-duration:${14 + i * 5}s;animation-delay:-${i * 4}s"></i>`).join("");
  if (k === "wind") for (let i = 0; i < 9; i++) x += `<i class="sk-w" style="top:${rnd(8, 92).toFixed(0)}%;width:${rnd(14, 30).toFixed(0)}%;animation-duration:${rnd(1.6, 2.8).toFixed(1)}s;animation-delay:-${rnd(0, 3).toFixed(1)}s;opacity:${rnd(.25, .55).toFixed(2)}"></i>`;
  if ((k === "storm" || k === "bolt") && !still) x += lightning();
  return `<div class="sky k-${k}${night ? " nt" : ""}${still ? " still" : ""}${big ? " big" : ""}" aria-hidden="true">${x}</div>` + (wet ? glass({ rain: .8, storm: 1.1, pour: 1.4, hail: .5 }[k], still, big) : "");
}
/** the simple sky: the tint and glow, a few soft shapes drifting by, light rain or snow; nothing on the window, no bolts */
function simpleScene(k, night, still, big) {
  let x = "";
  const blobs = big ? 0 : { partly: 2, cloudy: 3, rain: 3, pour: 3, storm: 3, bolt: 3, snow: 2, sleet: 2, hail: 3, wind: 2, fog: 1 }[k] || 0;
  for (let i = 0; i < blobs; i++) { const w = rnd(45, 80), dur = rnd(70, 120), pos = (i + .3) / blobs;
    x += `<i class="sk-sb" style="--w:${w.toFixed(0)}%;--run:${((100 / w + 1) * 100 + 4).toFixed(0)}%;top:${rnd(-12, 30).toFixed(0)}%;${still ? `left:${(pos * 100 - w / 2).toFixed(0)}%;` : ""}animation-duration:${dur.toFixed(0)}s;animation-delay:-${(pos * dur).toFixed(0)}s"></i>`; }
  if (k === "rain" || k === "storm" || k === "pour" || k === "sleet") x += streaks({ rain: .5, storm: .7, pour: .8, sleet: .3 }[k], 8, 1.1, still, false, big);
  if (k === "hail") x += streaks(.45, 6, 1, still, true, big);
  if (k === "snow" || k === "sleet") x += flakes(k === "sleet" ? .3 : .55, still, big);
  if (k === "fog") x += [30, 66].map((top, i) => `<i class="sk-mist" style="top:${top}%;animation-duration:${16 + i * 5}s;animation-delay:-${i * 4}s"></i>`).join("");
  return `<div class="sky simple k-${k}${night ? " nt" : ""}${still ? " still" : ""}${big ? " big" : ""}" aria-hidden="true">${x}</div>`;
}
const SCENES = new Map();
/** the moving sky for a condition; `slot` keeps two places (card, popup) from sharing one random layout */
export function sky(p, cond, slot = "card", calm = false) {
  ensureTextures(p);
  if (cond === "sunny" && p.home?.sun?.state === "below_horizon") cond = "clear-night";   // no sun in a night sky
  const k = skyKind(cond), night = p.home?.sun?.state === "below_horizon" || cond === "clear-night", still = calm || !motionOn();
  if (BACK === "plain" && (slot === "card" || slot === "popup")) return nothing;   // the plain backdrop: the card as any other
  const drawn = BACK === "drawn" && slot !== "page", light = (p.classList.contains("classic") && !p.classList.contains("cdark")) || p.classList.contains("nlight");   // the page keeps the calm simple sky over its photo
  const ico = slot === "card" || slot === "popup" ? ICO === "drawn" : true;   // the drawing's own icon; with other icons the card shows those (cardIcon)
  const key = drawn ? `${slot}|${cond}|${night}|${still}|drawn|${WXSKY}|${light}|${ico}` : `${slot}|${k}|${night}|${still}|${BACK === "real"}`;
  if (!SCENES.has(key)) SCENES.set(key, unsafeHTML(drawn ? drawnScene(cond, k, night, still, slot, WXSKY === "soft", light, ico) : buildScene(k, night, still, slot === "page", BACK !== "real")));
  return SCENES.get(key);
}

/* =========================================================== styles =========================================================== */
export const skyStyles = `
  /* animated weather icons */
  .wxdefs{position:absolute;width:0;height:0;overflow:hidden;pointer-events:none}
  .wxi{width:var(--s);height:var(--s);display:inline-grid;place-items:center;flex:none;vertical-align:middle}
  .wxi svg{width:100%;height:100%;display:block;overflow:visible}
  /* the white parts take a little of the text colour around them, which always reads on its surface: grey on a light card,
     still white on a dark one, so a cloud, the snow or the moon never goes white on white */
  .wxi .w-ink{fill:color-mix(in srgb,#3f74c4 35%,currentColor);opacity:.34}
  :is(.wxi.drawn,.sky.drawn.simple) .w-ink{fill:color-mix(in srgb,#3f74c4 35%,currentColor);opacity:.2}   /* also the soft sky on a light card; the colour sky keeps its white clouds */
  .wxi .w-white{fill:color-mix(in srgb,white 66%,currentColor)}
  .wxi .w-pale{stroke:color-mix(in srgb,#dfe6f2 66%,currentColor)}
  .wxi .w-blue{stroke:color-mix(in srgb,#8cc4ff 75%,currentColor)}
  .wxi .w-rot{transform-origin:100px 100px;animation:w-spin 30s linear infinite}
  .wxi .w-bob{animation:w-bob 5s ease-in-out infinite}
  .wxi .w-drop{animation:w-drop 1.1s linear infinite}
  .wxi .w-flk{animation:w-flk 2.4s linear infinite}
  .wxi .w-hail{animation:w-drop .9s linear infinite}
  .wxi .w-tw{animation:w-tw 3s ease-in-out infinite}
  .wxi .w-bolt{animation:w-bolt 6s linear infinite}
  .wxi .w-fog{animation:w-fog 4s ease-in-out infinite alternate}
  .wxi .w-wind{stroke-dasharray:60 200;animation:w-wind 2.7s linear infinite}
  @keyframes w-spin{to{transform:rotate(360deg)}}
  @keyframes w-bob{0%,100%{transform:translateX(0)}50%{transform:translateX(-7px)}}
  @keyframes w-drop{from{transform:translateY(-6px);opacity:0}20%{opacity:1}to{transform:translateY(34px);opacity:0}}
  @keyframes w-flk{from{transform:translateY(-6px);opacity:0}20%{opacity:1}to{transform:translateY(30px);opacity:0}}
  @keyframes w-tw{0%,100%{opacity:.25}50%{opacity:.95}}
  @keyframes w-bolt{0%,76%,86%,100%{opacity:.35}78%,83%{opacity:1}}
  @keyframes w-fog{from{transform:translateX(-8px)}to{transform:translateX(8px)}}
  @keyframes w-wind{from{stroke-dashoffset:260}to{stroke-dashoffset:0}}
  :host(.still) .wxi *{animation:none!important}
  .wxi.simple{color:inherit}
  .wxi.simple .w-drop,.wxi.simple .w-flk,.wxi.simple .w-hail{animation-duration:1.6s}
  .sky.simple{filter:none}
  .sky .sk-sb{position:absolute;left:calc(var(--w) * -1);width:var(--w);aspect-ratio:3.2;border-radius:999px;background:rgba(250,251,254,.42);filter:blur(10px);animation:sk-drift linear infinite;will-change:transform}
  .sky.k-rain .sk-sb,.sky.k-pour .sk-sb,.sky.k-hail .sk-sb{background:rgba(200,214,235,.3)}
  .sky.k-storm .sk-sb,.sky.k-bolt .sk-sb{background:rgba(170,160,205,.3)}

  /* the sky: a tint per condition and the moving scene, slightly soft as if seen through the window */
  .sky{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;filter:blur(1.1px)}
  .sky.k-sun{background:radial-gradient(130% 110% at 100% 0%, rgba(255,190,85,.55) 0%, rgba(255,150,60,.20) 42%, rgba(255,150,60,0) 72%)}
  .sky.k-partly{background:radial-gradient(130% 110% at 100% 0%, rgba(255,200,110,.40) 0%, rgba(255,170,80,.12) 40%, rgba(255,170,80,0) 70%),linear-gradient(170deg, rgba(120,165,220,.22), rgba(120,165,220,.05))}
  .sky.k-cloudy,.sky.k-wind{background:linear-gradient(170deg, rgba(175,185,200,.32) 0%, rgba(120,130,145,.16) 75%)}
  .sky.k-wind{background:linear-gradient(170deg, rgba(150,185,225,.26) 0%, rgba(120,140,170,.12) 75%)}
  .sky.k-rain,.sky.k-pour,.sky.k-hail{background:linear-gradient(165deg, rgba(110,140,180,.42) 0%, rgba(55,75,110,.24) 70%)}
  .sky.k-storm,.sky.k-bolt{background:linear-gradient(165deg, rgba(85,70,130,.58) 0%, rgba(35,30,60,.44) 75%)}
  .sky.k-snow,.sky.k-sleet{background:linear-gradient(170deg, rgba(215,228,248,.36) 0%, rgba(160,180,215,.18) 75%)}
  .sky.k-fog{background:linear-gradient(175deg, rgba(205,205,212,.30) 0%, rgba(150,150,160,.20) 80%)}
  .sky.k-night,.sky.k-partly.nt{background:radial-gradient(130% 110% at 100% 0%, rgba(120,140,215,.50) 0%, rgba(40,52,115,.40) 45%, rgba(18,24,58,.34) 100%)}
  /* the soft glow in the corner: warm sun, cool moon; it sits behind the clouds */
  .sky.k-sun::before,.sky.k-partly::before,.sky.k-night::before{content:"";position:absolute;width:190px;height:190px;right:-70px;top:-80px;border-radius:50%;animation:sk-pulse 7s ease-in-out infinite}
  .sky.k-sun::before{background:radial-gradient(circle, rgba(255,232,160,.85) 0%, rgba(255,205,100,.35) 35%, rgba(255,200,90,0) 70%)}
  .sky.k-partly::before{background:radial-gradient(circle, rgba(255,232,160,.7) 0%, rgba(255,205,100,.28) 35%, rgba(255,200,90,0) 70%)}
  .sky.k-night::before,.sky.k-partly.nt::before{background:radial-gradient(circle, rgba(236,242,255,.78) 0%, rgba(185,202,255,.30) 35%, rgba(170,190,255,0) 70%);animation-duration:10s}
  /* other skies after dark: the same scene a little darker */
  .sky.nt:not(.k-night):not(.k-partly)::after{content:"";position:absolute;inset:0;background:rgba(12,16,42,.3)}
  /* the simple and realistic backdrop on the weather card and at the top of its popup: no colour over the whole card (a cloudy
     card turned grey next to the white ones, a night navy) but one soft glow from the corner of the icon, in the colour of
     the weather. The tints above stay for the drawn soft sky and the screensaver */
  .sky{--g:150 172 205;--ga:.5}   /* literal: the weather's own colours, here and below; on a dark card the glow needs more */
  :host(.nlight) .sky,:host(.classic:not(.cdark)) .sky{--ga:.34}
  .sky.k-sun,.sky.k-partly{--g:255 186 92}   /* literal */
  .sky.k-rain,.sky.k-pour,.sky.k-hail{--g:96 140 205}   /* literal */
  .sky.k-storm,.sky.k-bolt{--g:124 108 190}   /* literal */
  .sky.k-snow,.sky.k-sleet{--g:164 192 236}   /* literal */
  .sky.k-fog{--g:176 182 196}   /* literal */
  .sky.k-wind{--g:132 178 222}   /* literal */
  .sky.nt,.sky.k-night{--g:112 128 205}   /* literal */
  :is(.card.wxsky>.sky,.popup.wxsky .skybg .sky):not(.drawn){background:radial-gradient(110% 95% at 100% 0%, rgb(var(--g) / var(--ga)) 0%, rgb(var(--g) / calc(var(--ga) * .35)) 45%, rgb(var(--g) / 0) 75%)}
  /* realistic: the real clouds and rain fade out towards the text on the left, so they stay near the icon and the figures stay clear */
  :is(.card.wxsky>.sky,.popup.wxsky .skybg .sky):not(.drawn):not(.simple){-webkit-mask-image:linear-gradient(to right,rgba(0,0,0,.12) 0%,rgba(0,0,0,.45) 42%,#000 78%);mask-image:linear-gradient(to right,rgba(0,0,0,.12) 0%,rgba(0,0,0,.45) 42%,#000 78%)}
  :is(.card.wxsky>.sky,.popup.wxsky .skybg .sky):not(.drawn)::after,:is(.card.wxsky>.sky,.popup.wxsky .skybg .sky).simple:not(.drawn)::before,:is(.card.wxsky>.sky,.popup.wxsky .skybg .sky).simple:not(.drawn) .sk-sb{display:none}
  .sky .sk-cl{position:absolute;left:calc(var(--w) * -1);width:var(--w);aspect-ratio:var(--ar);background:var(--tx) center / 100% 100% no-repeat;animation:sk-drift linear infinite;will-change:transform}
  .sky .sk-d{position:absolute;top:-40px;border-radius:1px;background:linear-gradient(rgba(225,238,255,0),rgba(225,238,255,.95));transform:rotate(var(--a));animation:sk-fall linear infinite;will-change:transform}
  .sky .sk-d.near{filter:blur(.35px)}
  .sky .sk-h{position:absolute;top:-10px;width:var(--z);height:var(--z);border-radius:50%;background:radial-gradient(circle at 35% 35%, var(--hc-ink), rgba(225,235,250,.75));animation:sk-fall linear infinite;--a:0deg}
  .sky .sk-f{position:absolute;top:-12px;border-radius:50%;background:radial-gradient(circle, var(--hc-ink) 0 34%, rgba(var(--hc-ink-rgb),.55) 56%, rgba(var(--hc-ink-rgb),0) 72%);animation:sk-snow ease-in-out infinite;will-change:transform}
  .sky .sk-f.near{filter:blur(1.4px)}
  .sky .sk-st{position:absolute;width:2px;height:2px;border-radius:50%;background:var(--hc-ink);animation:sk-tw 4s ease-in-out infinite}
  .sky .sk-haze{position:absolute;inset:0;background:linear-gradient(to bottom, rgba(150,170,205,0) 25%, rgba(150,170,205,.16) 100%)}
  .sky .sk-gd{position:absolute;width:var(--s);height:calc(var(--s) * 1.12);border-radius:50% 50% 48% 48% / 56% 56% 44% 44%;background:radial-gradient(circle at 36% 30%, rgba(var(--hc-ink-rgb),.75) 0 10%, rgba(var(--hc-ink-rgb),.12) 32%, rgba(var(--hc-ink-rgb),0) 58%),radial-gradient(circle at 55% 78%, rgba(var(--hc-ink-rgb),.18) 0 18%, rgba(0,0,0,.10) 60%, transparent 72%);box-shadow:0 1px 1.5px rgba(0,0,0,.18)}
  .sky .sk-gd.sl{animation:sk-slide linear infinite}
  .sky .sk-mist{position:absolute;left:-60%;width:220%;height:23%;border-radius:50%;background:rgba(238,240,246,.26);filter:blur(13px);animation:sk-mist ease-in-out infinite alternate}
  .sky .sk-w{position:absolute;left:-30%;height:1.5px;border-radius:1px;background:linear-gradient(90deg,rgba(var(--hc-ink-rgb),0),rgba(var(--hc-ink-rgb),.8),rgba(var(--hc-ink-rgb),0));animation:sk-wind linear infinite}
  .sky .sk-fl{position:absolute;inset:0;opacity:0;background:radial-gradient(75% 95% at var(--fx) var(--fy), rgba(228,232,255,.8) 0%, rgba(205,212,255,.28) 42%, rgba(205,212,255,0) 78%);mix-blend-mode:screen;animation:sk-flash linear infinite}
  .sky .sk-fl.dim{background:radial-gradient(60% 70% at var(--fx) var(--fy), rgba(220,226,255,.45) 0%, rgba(205,212,255,.12) 45%, rgba(205,212,255,0) 75%)}
  .sky svg.sk-bolt{position:absolute;inset:0;width:100%;height:100%;opacity:0;overflow:visible;animation:sk-strike linear infinite}
  .sky svg.sk-bolt.dist{filter:blur(.9px)}
  .sk-bolt path{fill:none;stroke-linecap:round;stroke-linejoin:round}
  .sk-bolt .gw{stroke:rgba(178,196,255,.85);filter:blur(2.6px)}
  .sk-bolt .co{stroke:var(--hc-ink)}
  .sk-bolt .br{stroke:rgba(var(--hc-ink-rgb),.75)}
  .sk-bolt.dist .co{stroke:rgba(var(--hc-ink-rgb),.7)}
  .sk-bolt.dist .gw{stroke:rgba(178,196,255,.55)}
  /* the still version (Animaties off): everything where it was placed, nothing moves, no lightning */
  .sky.still *,.sky.still::before{animation:none!important}
  .sky.still .sk-d,.sky.still .sk-h{transform:rotate(var(--a))}
  @keyframes sk-pulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.08);opacity:1}}
  @keyframes sk-drift{from{transform:translateX(0)}to{transform:translateX(var(--run))}}
  @keyframes sk-fall{from{transform:translate(0,0) rotate(var(--a))}to{transform:translate(var(--dx),var(--fall,280px)) rotate(var(--a))}}
  @keyframes sk-snow{0%{transform:translate(0,0)}25%{transform:translate(var(--sw),calc(var(--fall,280px) * .25))}50%{transform:translate(calc(var(--sw) * -.5 + var(--wx) * .5),calc(var(--fall,280px) * .5))}75%{transform:translate(calc(var(--sw) * .8 + var(--wx) * .75),calc(var(--fall,280px) * .75))}100%{transform:translate(var(--wx),var(--fall,280px))}}
  @keyframes sk-mist{from{transform:translateX(-10%)}to{transform:translateX(10%)}}
  @keyframes sk-wind{from{transform:translateX(0)}to{transform:translateX(560%)}}
  @keyframes sk-tw{0%,100%{opacity:.2}50%{opacity:.85}}
  @keyframes sk-slide{0%,62%{transform:translateY(0)}100%{transform:translateY(240px)}}
  /* a strike: on, almost out, back brighter, a short afterglow; one long flash; a triple flicker. The sky flash follows the same beats */
  @keyframes sk-strike{0%,70%{opacity:0}70.25%{opacity:1}70.7%{opacity:.12}71.2%{opacity:1}71.9%{opacity:.55}72.4%{opacity:.8}73.6%{opacity:0}100%{opacity:0}}
  @keyframes sk-flash{0%,70%{opacity:0}70.25%{opacity:.85}70.7%{opacity:.25}71.2%{opacity:1}72.4%{opacity:.5}75%{opacity:0}100%{opacity:0}}
  @keyframes sk-strike2{0%,70%{opacity:0}70.2%{opacity:1}71%{opacity:.75}72.5%{opacity:.25}74%{opacity:0}100%{opacity:0}}
  @keyframes sk-flash2{0%,70%{opacity:0}70.2%{opacity:1}71%{opacity:.6}73%{opacity:.2}75%{opacity:0}100%{opacity:0}}
  @keyframes sk-strike3{0%,70%{opacity:0}70.2%{opacity:1}70.5%{opacity:.1}70.9%{opacity:.9}71.2%{opacity:.1}71.7%{opacity:1}72.6%{opacity:.4}73.8%{opacity:0}100%{opacity:0}}
  @keyframes sk-flash3{0%,70%{opacity:0}70.2%{opacity:.9}70.5%{opacity:.2}70.9%{opacity:.8}71.2%{opacity:.2}71.7%{opacity:1}73%{opacity:.35}75%{opacity:0}100%{opacity:0}}
  @keyframes sk-farflash{0%,40%{opacity:0}40.4%{opacity:.35}41%{opacity:.08}41.5%{opacity:.28}43.5%{opacity:0}100%{opacity:0}}

  /* ===== the drawn style: icons (xd-) and sky (xs-) ===== */
  .xd-spin,.xd-pulse,.xd-halo,.xd-splash,.xd-flake,.xd-tw,.xd-rock,.xs-ring,.xs-splash{transform-box:fill-box;transform-origin:center}
  .xs-splash{transform-origin:50% 100%}
  .xs-wing{transform-origin:0 0}
  .xd-spin{animation:xd-spin 28s linear infinite}
  .xd-pulse{animation:xd-pulse 3.4s ease-in-out infinite alternate}
  .xd-halo{animation:xd-halo 4.2s ease-out infinite}
  .xd-bob{animation:xd-bob ease-in-out infinite alternate}
  .xd-drop{animation:xd-drop cubic-bezier(.45,0,.9,.6) infinite}
  .xd-splash{opacity:0;animation:xd-splash infinite}
  .xd-flake{animation:xd-flake linear infinite}
  .xd-hail{animation:xd-hail linear infinite}
  .xd-bolt{animation:xd-bolt linear infinite}
  .xd-belly{animation:xd-belly linear infinite}
  .xd-tw{animation:xd-tw ease-in-out infinite}
  .xd-rock{animation:xd-rock 6s ease-in-out infinite alternate}
  .xd-fog,.xs-sway{animation:xd-fog ease-in-out infinite alternate}
  .xd-gust{stroke-dasharray:100 100;animation:xd-gust ease-in-out infinite}
  .xd-leaf{opacity:0;animation:xd-leaf 5.5s linear infinite}
  @keyframes xd-spin{to{transform:rotate(360deg)}}
  @keyframes xd-pulse{from{transform:scale(.9)}to{transform:scale(1.06)}}
  @keyframes xd-halo{from{transform:scale(.7);opacity:.7}to{transform:scale(1.45);opacity:0}}
  @keyframes xd-bob{from{transform:translate(calc(var(--amp) * -1),.6px)}to{transform:translate(var(--amp),-.6px)}}
  @keyframes xd-drop{0%{transform:translate(0,-4px);opacity:0}14%{opacity:1}72%{transform:translate(-1px,12px);opacity:1}76%,100%{transform:translate(-1px,13px);opacity:0}}
  @keyframes xd-splash{0%,72%{transform:scale(.2);opacity:0}76%{opacity:.9}100%{transform:scale(1.3);opacity:0}}
  @keyframes xd-flake{0%{transform:translate(0,-3px) rotate(0);opacity:0}15%{opacity:1}50%{transform:translate(2px,5px) rotate(70deg)}85%{opacity:1}100%{transform:translate(-1px,13px) rotate(140deg);opacity:0}}
  @keyframes xd-hail{0%{transform:translate(0,-2px);opacity:0;animation-timing-function:ease-in}10%{opacity:1}60%{transform:translate(0,12px);animation-timing-function:ease-out}72%{transform:translate(.5px,8.5px);animation-timing-function:ease-in}84%{transform:translate(1px,12px);opacity:1}100%{opacity:0;transform:translate(1px,12px)}}
  @keyframes xd-bolt{0%,60%{opacity:0;transform:translateY(-2px)}62%{opacity:1;transform:none}65%{opacity:.2}68%{opacity:1}80%,100%{opacity:0}}
  @keyframes xd-belly{0%,60%{opacity:0}62%{opacity:.85}65%{opacity:.15}68%{opacity:.7}80%,100%{opacity:0}}
  @keyframes xd-tw{0%,100%{transform:scale(.45);opacity:.45}50%{transform:scale(1);opacity:1}}
  @keyframes xd-rock{from{transform:rotate(-7deg)}to{transform:rotate(6deg)}}
  @keyframes xd-fog{from{transform:translateX(calc(var(--amp) * -1))}to{transform:translateX(var(--amp))}}
  @keyframes xd-gust{0%{stroke-dashoffset:100;opacity:0}12%{opacity:1}50%{stroke-dashoffset:0}88%{opacity:1}100%{stroke-dashoffset:-100;opacity:0}}
  @keyframes xd-leaf{0%{transform:translate(4px,32px) rotate(0);opacity:0}8%{opacity:1}30%{transform:translate(20px,24px) rotate(200deg)}60%{transform:translate(38px,36px) rotate(420deg)}88%{opacity:1}100%{transform:translate(62px,26px) rotate(640deg);opacity:0}}
  .sky.drawn{filter:none;border-radius:inherit}
  .popup.wxsky .skybg .sky.drawn{filter:none}
  .sky.drawn>svg.xs{position:absolute;inset:0;width:100%;height:100%;display:block}
  .sky.drawn .xs-grain{position:absolute;inset:0;opacity:.14;mix-blend-mode:overlay;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
  .xs-ring{animation:xs-ring ease-in-out infinite alternate}
  .xs-fly{animation:xs-fly linear infinite}
  .xs-wing{animation:xs-wing 4.2s ease-in-out infinite}
  .xs-bird{animation:xs-bird 4.2s ease-in-out infinite}
  .xs-splash{opacity:0;animation:xs-splash ease-out infinite}
  .xs-cl{animation:xs-cl linear infinite}
  .xs-fall{animation:xs-fall linear infinite}
  .xs-bolt{opacity:0;animation:xs-bolt linear infinite}
  .xs-flash{opacity:0;animation:xs-flash linear infinite}
  .xs-hail{animation:xs-hail linear infinite}
  .xs-leaf{animation:xs-leaf linear infinite}
  .xs-shoot{opacity:0;animation:xs-shoot 11s linear infinite}
  @keyframes xs-ring{from{transform:scale(.93)}to{transform:scale(1.07)}}
  @keyframes xs-fly{0%{transform:translate(0,0)}25%{transform:translate(calc(var(--W) * .25),-6px)}50%{transform:translate(calc(var(--W) * .5),3px)}75%{transform:translate(calc(var(--W) * .75),-4px)}100%{transform:translate(var(--W),0)}}
  @keyframes xs-wing{0%,56%,100%{transform:rotate(4deg)}6%,18%,30%,42%{transform:rotate(24deg)}12%,24%,36%,48%{transform:rotate(-19deg) scaleX(.96)}78%{transform:rotate(-2deg)}}
  @keyframes xs-bird{0%,6%,18%,30%,42%,56%,100%{transform:translateY(0)}12%,24%,36%,48%{transform:translateY(-1.1px)}78%{transform:translateY(.5px)}}
  @keyframes xs-splash{0%,55%{transform:scale(.2);opacity:0}62%{opacity:1}100%{transform:scale(1.15);opacity:0}}
  @keyframes xs-cl{from{transform:translateX(0)}to{transform:translateX(var(--run))}}
  @keyframes xs-fall{from{transform:translate(0,0)}to{transform:translate(var(--dx),var(--fall))}}
  @keyframes xs-bolt{0%,78%{opacity:0}79%{opacity:1}81%{opacity:.15}83%{opacity:1}89%,100%{opacity:0}}
  @keyframes xs-flash{0%,78%{opacity:0}79%{opacity:.26}81%{opacity:.04}83%{opacity:.2}90%,100%{opacity:0}}
  @keyframes xs-hail{0%{transform:translate(0,0);opacity:1;animation-timing-function:ease-in}70%{transform:translate(var(--dx),var(--land));animation-timing-function:ease-out}80%{transform:translate(calc(var(--dx) + 3px),calc(var(--land) - 9px));animation-timing-function:ease-in}90%{transform:translate(calc(var(--dx) + 5px),var(--land));opacity:1}100%{transform:translate(calc(var(--dx) + 6px),var(--land));opacity:0}}
  @keyframes xs-leaf{0%{transform:translate(-20px,0) rotate(0)}10%{transform:translate(calc(var(--W) * .3),-16px) rotate(200deg)}20%{transform:translate(calc(var(--W) * .62),10px) rotate(420deg)}32%{transform:translate(calc(var(--W) + 20px),-6px) rotate(700deg)}32.1%,100%{transform:translate(calc(var(--W) + 40px),0) rotate(700deg)}}
  @keyframes xs-shoot{0%,88%{opacity:0;transform:translate(0,0)}89%{opacity:1}94%{opacity:0;transform:translate(90px,36px)}100%{opacity:0;transform:translate(90px,36px)}}
  /* the colour sky (host class wxdc, panel.js): the card and the popup header are the sky, with white text */
  :host(.wxdc) .card.wxsky{--hc-ink-rgb:255,255,255;--icof:none;${INK} ${ALIASES} color:var(--hc-ink);text-shadow:0 1px 8px rgba(0,0,0,.14)}
  :host(.wxdc) .card.card.wxsky:is(*,:hover){background:none!important;border-width:0;backdrop-filter:none;-webkit-backdrop-filter:none}   /* the sky is the card: its own background and border showed as a light line around it */
  :host(.wxdc) .card.wxsky .snt{border-top-color:rgba(255,255,255,.3)}
  :host(.wxdc) .card.wxsky .snt .pp{color:#e3efff}
  :host(.classic.wxdc) .card.wxsky .snt .pp{color:#e3efff}
  :host(:is(.classic,.nlight)) .card.wxsky .snt span.pp{background:none;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}   /* the pill look of Classic and of Nova in light (.pp) boxed the chance of rain */
  :host(.wxdc) .popup.wxsky>.big{position:relative;margin-bottom:56px;text-shadow:0 1px 10px rgba(0,0,0,.14)}
  :host(.wxdc) .popup.wxsky .skybg{top:-76px;bottom:-102px;left:-30px;right:-30px;height:auto;-webkit-mask-image:var(--wxf);mask-image:var(--wxf);overflow:hidden;--wxf:linear-gradient(to bottom,#000 calc(100% - 102px),rgba(0,0,0,.86) calc(100% - 82px),rgba(0,0,0,.6) calc(100% - 59px),rgba(0,0,0,.28) calc(100% - 34px),rgba(0,0,0,.08) calc(100% - 13px),transparent)}   /* from the popup's top edge (its padding, the title row and the gap), whole behind the text and fading out right below it, however tall the text is */
  :host(.wxdc) .popup.wxsky>h2,:host(.wxdc) .popup.wxsky>.big{--hc-ink-rgb:255,255,255;--icof:none;${INK} ${ALIASES} color:var(--hc-ink)}
  :host(.wxdc) .popup.wxsky>h2 .hb button{background:rgba(255,255,255,.16);border-color:transparent}

  /* ===== weather card: big temperature with "voelt als", the icon in the corner, UV and air quality under it, today and tomorrow side by side; the same on a phone ===== */
  .card.wxsky{grid-template-rows:max-content 1fr max-content max-content 12px max-content;grid-template-areas:"i i" ". ." "n q" "s q" ". ." "l l";column-gap:12px}   /* no text shadow: only the colour sky (wxdc, above) has a picture behind the text that needs one */
  :where(.card.wxsky)>*:not(.sky){position:relative;z-index:1}
  .card.wxsky>.sky{inset:-1px}   /* past the edge, which the card cuts off: half a pixel of the card itself showed as a light line */
  .card.card.wxsky>.wxci{position:absolute;right:20px;top:16px;line-height:0;pointer-events:none}   /* where the drawn sky has its icon */
  .card.wxsky .tnow{grid-area:i;display:flex;align-items:baseline;gap:10px;margin-left:-2px;white-space:nowrap;min-width:0}
  .card.wxsky .tnow b{font-size:56px;font-weight:600;letter-spacing:-2.8px;line-height:.8}
  .card.wxsky .tnow b sup{font-size:22px;letter-spacing:0;vertical-align:top;line-height:1;margin-left:1px;font-weight:500;color:var(--fg-2)}
  .card.wxsky .tnow span{font-size:13px;font-weight:400;color:var(--fg-2);opacity:.8;letter-spacing:0}
  .card.wxsky .snt svg{width:.85em;height:.85em;flex:none}
  .card.wxsky .s{color:var(--fg-2)}
  .card.wxsky .s.ww{display:flex;align-items:center;gap:5px;color:var(--hc-ink);font-weight:700}
  .card.wxsky .s.ww ha-icon{--mdc-icon-size:16px;flex:none;color:color-mix(in srgb,var(--wc) 82%,var(--hc-ink))}
  .card.wxsky .s.ww span{overflow:hidden;text-overflow:ellipsis}
  .card.wxsky .s .sh,.card.wxsky .s.ww .sh{display:none}
  .card.wxsky .wxq{grid-area:q;align-self:end;display:grid;grid-template-columns:max-content max-content 7px;align-items:center;gap:6px 5px;font-size:13px;font-weight:500;line-height:1;color:rgba(var(--hc-ink-rgb),.72);padding-bottom:1px}
  .card.wxsky .wxq b{font-weight:700;color:var(--hc-ink);text-align:right}
  .card.wxsky .wxq i{width:7px;height:7px;border-radius:50%;background:var(--qc)}
  .card.wxsky .snt{grid-area:l;display:grid;grid-template-columns:1fr 1fr;gap:14px;padding-top:10px;border-top:1px solid rgba(var(--hc-ink-rgb),.18);font-size:13px;font-weight:500;line-height:1;white-space:nowrap}
  .card.wxsky .snt small{display:block;font-size:12px;font-weight:500;margin-bottom:7px;color:rgba(var(--hc-ink-rgb),.62)}
  .card.wxsky .snt b{color:var(--hc-ink);font-weight:700}
  .card.wxsky .snt .dv{display:flex;align-items:center;gap:5px;color:rgba(var(--hc-ink-rgb),.62)}
  .card.wxsky .snt .pp{display:flex;align-items:center;gap:3px;margin-left:5px;color:#a9d3ff;font-weight:700}
  .card.wxsky .snt .pp u{text-decoration:none}
  .card.wxsky .snt .pp.dry{color:rgba(var(--hc-ink-rgb),.62)}
  /* drops on the window: sharp, in front of the soft sky */
  .glass{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;border-radius:inherit}
  .glass i{position:absolute;display:block;pointer-events:none}
  .glass .gb,.glass .gr{width:var(--s);height:calc(var(--s) * 1.08);margin:calc(var(--s) * -.5) 0 0 calc(var(--s) * -.5);border-radius:50% 50% 46% 46% / 54% 54% 46% 46%;
    background:radial-gradient(circle at 34% 27%, rgba(var(--hc-ink-rgb),.95) 0 8%, rgba(var(--hc-ink-rgb),0) 21%),radial-gradient(ellipse at 50% 86%, rgba(var(--hc-ink-rgb),.42) 0 16%, rgba(var(--hc-ink-rgb),0) 44%),radial-gradient(ellipse at 50% 58%, rgba(var(--hc-ink-rgb),0) 0 48%, rgba(var(--hc-ink-rgb),.2) 76%, rgba(var(--hc-ink-rgb),.42) 93%, rgba(var(--hc-ink-rgb),.1) 100%);
    box-shadow:0 calc(var(--s) * .14) calc(var(--s) * .2) rgba(0,0,0,.3),inset 0 calc(var(--s) * -.12) calc(var(--s) * .16) rgba(0,0,0,.2)}
  .glass .gb{animation:gl-land var(--t,14s) linear var(--dl,0s) infinite both}
  .glass .gr{animation:gl-run var(--t,14s) linear var(--dl,0s) infinite both}
  .glass .gt{width:calc(var(--s) * .34);height:var(--d);margin-left:calc(var(--s) * -.17);border-radius:99px;transform-origin:50% 0;background:linear-gradient(to bottom, rgba(var(--hc-ink-rgb),.05), rgba(var(--hc-ink-rgb),.26) 85%, rgba(var(--hc-ink-rgb),.1));box-shadow:1px 0 1px rgba(0,0,0,.12);animation:gl-trail var(--t,14s) linear var(--dl,0s) infinite both}
  .glass.still .gb,.glass.still .gr{animation:none}
  .glass.still .gt{display:none}
  @keyframes gl-land{0%{transform:scale(.2);opacity:0}2.5%{transform:scale(1.12);opacity:1}4.5%{transform:scale(1)}86%{transform:scale(1);opacity:1}100%{transform:scale(.85);opacity:0}}
  @keyframes gl-run{0%{transform:translateY(0) scale(.4);opacity:0}5%{transform:translateY(0) scale(1);opacity:1}
    52%{transform:translateY(0) scale(1.12,1.06);animation-timing-function:cubic-bezier(.55,0,.85,.55)}
    96%{transform:translateY(var(--d)) scale(.9,1.14);opacity:1}100%{transform:translateY(var(--d)) scale(.9,1.14);opacity:0}}
  @keyframes gl-trail{0%,52%{transform:scaleY(0);opacity:0;animation-timing-function:step-end}52.1%{opacity:.9;animation-timing-function:cubic-bezier(.55,0,.85,.55)}
    96%{transform:scaleY(1);opacity:.85}100%{transform:scaleY(1);opacity:0}}
  /* the page: the same weather over the photo, behind the cards (Settings → Appearance → Weather on the page) */
  .pwx{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;container-type:size;animation:fadeIn .8s ease-out both}
  .pwx .sky{--fall:calc(100cqh + 60px);filter:blur(1.4px)}
  /* only weather you can see: rain, hail, snow, fog, wind and lightning. No colour over the whole photo (the blue of rain, the
     purple of a storm, the navy veil at night, the haze at the bottom): it said nothing unless you knew it, and it lay over the
     page's own overlay, so a light page turned grey. The night is the photo's own business (day and night, lights) */
  .pwx .sky.sky.sky{background:none}   /* .sky.sky.sky: stronger than .sky.k-partly.nt (the night sky of partly cloudy), which won before */
  .pwx .sky::before,.pwx .sky::after,.pwx .sk-haze{display:none}
  /* over a photo the weather is white, also in light mode (where the ink is dark: grey flakes vanish on a dark photo) */
  .pwx{--hc-ink:#fff;--hc-ink-rgb:255,255,255}   /* literal: snow, hail and drops over a photo */
  .pwx .sk-mist{height:30%;filter:blur(30px)}
  /* the weather popup: the header is the same sky, fading into the popup */
  .popup.wxsky{position:relative;isolation:isolate}   /* the sky (z-index:-1) stays above the popup's own background and its glass, below its content */
  .popup.wxsky .skybg{position:absolute;left:0;right:0;top:0;height:240px;z-index:-1;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,#000 40%,rgba(0,0,0,.45) 70%,transparent 100%);mask-image:linear-gradient(to bottom,#000 40%,rgba(0,0,0,.45) 70%,transparent 100%)}
  .popup.wxsky .skybg .sky{filter:blur(1.1px)}
  .popup .wxi{display:block;margin:6px auto}
  .popup .wd .wxi{margin:0 auto}
  @media (max-width:900px){
    .card.wxsky{grid-template-rows:max-content 1fr max-content max-content 7px max-content;column-gap:6px}
    .card.card.wxsky>.wxci{right:11px;top:8px}
    .card.wxsky .wxci .wxi{--s:40px!important}
    .card.wxsky .tnow{gap:5px;align-items:flex-end}
    .card.wxsky .tnow b{font-size:34px;letter-spacing:-1.6px}
    .card.wxsky .tnow b sup{font-size:14px}
    .card.wxsky .tnow span{font-size:9.5px;line-height:1.15;max-width:46px;white-space:normal}   /* two short lines, clear of the icon */
    .card.wxsky .n{font-size:calc(13.5px * var(--hc-title-k,1));-webkit-line-clamp:1}
    .card.wxsky .n.long{font-size:calc(11.5px * var(--hc-title-k,1))}
    .card.wxsky .s{font-size:calc(10.5px * var(--hc-small-k,1));margin-top:1px}
    .card.wxsky .s.ww ha-icon{--mdc-icon-size:13px}
    .card.wxsky .s .lg{display:none}
    .card.wxsky .s .sh{display:inline}
    .card.wxsky .wxq{font-size:10px;gap:4px 3px;grid-template-columns:max-content max-content 5px}
    .card.wxsky .wxq i{width:5px;height:5px}
    .card.wxsky .snt{padding-top:7px;gap:8px;font-size:10.5px}
    .card.wxsky .snt small{font-size:9.5px;margin-bottom:4px}
    .card.wxsky .snt .dv{gap:3px}
    .card.wxsky .snt .pp{gap:2px;margin-left:3px}
    .card.wxsky .snt .wide span:not(.pp){display:none}   /* ten below and a hundred percent: the low makes way */
    .card.wxsky .snt .pp u{display:none}   /* the unit of an amount: no room beside two temperatures */
    .sky{filter:blur(.8px)}
    .sky .sk-o{display:none}
    .card .sky.k-sun::before,.card .sky.k-partly::before,.card .sky.k-night::before{width:124px;height:124px;right:-48px;top:-54px}
    :host(.wxdc) .popup.wxsky .skybg{top:-74px;left:-24px;right:-24px}
  }
  @media (max-width:600px){
    :host(.wxdc) .popup.wxsky .skybg .sky{right:-38px}   /* the drawing a bit to the right, so its icon is clear of the text */
    :host(.wxdc) .popup.wxsky .wt>div{max-width:150px}
    :host(.wxdc) .popup.wxsky .wxhd p{max-width:228px}
  }
`;
