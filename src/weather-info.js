// Weather warnings, pollen, UV and air quality for the weather popup and the notification line (from coasting24's fork):
// an official warning (KNMI via NL Weather, else DWD), pollen while they fly (DWD Pollenflug and Kleenex Pollenradar,
// whichever is installed, or both), UV from OpenUV or the weather itself, and an AQI sensor. The sensors are found by
// their integration; Settings → Home page can pick others. Kleenex and KNMI: thanks to MartijnThomas.
import { html, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { num, unavailable } from "./util.js";
import { pollenCards, pollenSources } from "./pollen.js";
import { kleenexStates } from "./kleenex-pollen.js";
import { warningSource, warningData } from "./nl-weather-warnings.js";

const hm = d => d.toLocaleTimeString(locale(), timeOpts());
const st = (p, id) => (id && p.hass.states[id]) || null;
const ok = s => s && !unavailable(s) && s.state !== "unknown";
const reg = p => Object.values(p.hass.entities || {});
/** the first entity of an integration (optionally with a translation key) that has a state */
const WARN_GREY = "#9e9e9e";   // literal: the grey of an unavailable weather warning, next to the official level colours
const byPlatform = (p, platform, tk) => reg(p).find(e => e.platform === platform && (!tk || e.translation_key === tk) && p.hass.states[e.entity_id])?.entity_id || null;

/** the sensors this card reads: the settings' choice, else what is found */
export function outsideSources(p) {
  const c = p.config || {}, hass = p.hass;
  const warn = warningSource(hass.states, hass.entities, c.outWarn, p.home?.weather?.entity_id);
  const pollen = c.outPollen?.length ? c.outPollen : reg(p).filter(e => e.platform === "dwd_pollenflug" && hass.states[e.entity_id]).map(e => e.entity_id);
  const kleenex = pollenSources(hass.states, hass.entities, c.outPollenNative);
  const uv = c.outUv || byPlatform(p, "openuv", "current_uv_index") || null;
  const aqi = c.outAqi || Object.keys(hass.states).filter(id => id.startsWith("sensor.") && hass.states[id].attributes.device_class === "aqi").sort((a, b) => /u_?s_/.test(b) - /u_?s_/.test(a))[0] || null;
  return { warn, pollen, kleenex, uv, aqi };
}

/** the active warnings of a DWD-style sensor: [{ name, level, color, start, end, headline, text }], the worst first */
export function warnings(s) {
  return warningData(s, Date.now(), locale()).warnings;
}
const warningFailed = (p, src) => src.warn && warningData(st(p, src.warn), Date.now(), locale()).status !== "ok";
/** DWD Pollenflug: the kinds flying today or tomorrow: [{ name, today, tomorrow }], the strongest first */
export function pollenToday(p, src) {
  return src.pollen.map(id => st(p, id)).filter(ok).map(s => ({ name: s.attributes.friendly_name || s.entity_id, today: num(s.state) ?? 0, tomorrow: num(s.attributes.state_tomorrow) ?? 0 }))
    .filter(x => x.today > 0 || x.tomorrow > 0).sort((x, y) => y.today - x.today || y.tomorrow - x.tomorrow);
}
/** Kleenex Pollenradar: one card per group (trees, grasses, weeds) with the elevated species as details:
 *  [{ name, group, today, tomorrow, details: [...] }]; a placeholder card while its sensors have no data */
export function kleenexPollen(p, src) {
  if (!src.kleenex.length) return [];
  const states = kleenexStates(src.kleenex.map(id => st(p, id)), p.hass.states, p.hass.entities, new Date(), p.hass.config?.time_zone);
  const names = { trees: t("Bomen"), grass: t("Grassen"), weeds: t("Kruiden") };
  const cards = pollenCards(states, locale()).map(c => ({ ...c, name: names[c.group] || c.name }));
  return cards.length ? cards : [{ name: t("Pollen"), today: null, tomorrow: null, details: [] }];
}
/** UV and air quality as numbers (null when unknown); UV falls back to the weather's own index */
export function uvAqi(p, src, w) {
  const u = st(p, src.uv), q = st(p, src.aqi);
  return { uv: ok(u) ? num(u.state) : num(w?.attributes?.uv_index), aqi: ok(q) ? num(q.state) : null };
}
export const untilText = d => { const tom = new Date(); tom.setDate(tom.getDate() + 1); return d.toDateString() === new Date().toDateString() ? hm(d) : d.toDateString() === tom.toDateString() ? `${t("morgen")} ${hm(d)}` : d.toLocaleDateString(locale(), { weekday: "short" }) + " " + hm(d); };

export const POLLEN_WORD = v => v == null ? "—" : v >= 2.5 ? t("hoog") : v >= 1.5 ? t("matig") : t("laag");
export const UV_WORD = v => v >= 11 ? t("extreem") : v >= 8 ? t("zeer hoog") : v >= 6 ? t("hoog") : v >= 3 ? t("matig") : t("laag");
export const AQI_WORD = v => v > 150 ? t("ongezond") : v > 100 ? t("bedenkelijk") : v > 50 ? t("matig") : t("goed");

/** the active warnings as a line under the greeting: names and until when; a tap opens them in the weather popup */
export function warningItem(p) {
  const src = outsideSources(p), warn = warnings(st(p, src.warn));
  // a warning source that is down (DWD drops out for hours now and then) is only reported in the weather popup
  if (!warn.length) return null;
  const until = warn.map(x => x.end).filter(Boolean).sort((x, y) => y - x)[0];
  return { k: "weather", icon: "mdi:alert-outline", title: warn.map(x => x.name).join(` ${t("en")} `), text: until ? t("tot {t}", { t: untilText(until) }) : t("waarschuwing"), tap: () => p.openPopup({ type: "weather", focus: "warn" }) };
}

/** the warnings at the top of the weather popup: one strip each, with its time and the DWD text; a tap opens the sensor */
export function warnBlock(p, src) {
  const list = warnings(st(p, src.warn)), failed = warningFailed(p, src); if (!list.length && !failed) return nothing;
  const span = x => [x.start && x.start > Date.now() ? t("vanaf {t}", { t: untilText(x.start) }) : "", x.end ? t("tot {t}", { t: untilText(x.end) }) : ""].filter(Boolean).join(" ");
  return html`<div class="pwarns" data-sec="warn">${failed ? html`<button class="pwarn warning-unavailable" style=${"--wc:" + WARN_GREY} @click=${() => p.moreInfo(src.warn)}><div role="status"><b>${t("Waarschuwingen niet beschikbaar")}</b><small>${t("Controleer de waarschuwingsbron")}</small></div></button>` : nothing}${list.map(x => html`<button class="pwarn" style=${`--wc:${x.color}`} @click=${() => p.moreInfo(src.warn)}>
    <ha-icon icon="mdi:alert-outline"></ha-icon><div><b>${x.name}</b>${span(x) ? html`<em> · ${span(x)}</em>` : nothing}${x.text ? html`<small>${x.text}</small>` : nothing}</div></button>`)}</div>`;
}

export const weatherInfoStyles = `
  .popup .wkpi.kc{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:20px;grid-auto-rows:96px}   /* with Kleenex pollen cards: every tile one height, the species scroll inside */
  .popup .wkpi.kc>div{box-sizing:border-box;padding:10px 12px;border-radius:var(--r-sm);background:var(--hc-fill-1);min-width:0;min-height:0}
  .popup .pollen-card{display:flex;gap:8px;overflow:hidden}
  .popup .pollen-summary{flex:1;min-width:0;overflow:hidden}
  .popup .wkpi .pollen-title{display:block;font-size:9px;letter-spacing:.4px;line-height:1.4;overflow-wrap:anywhere}
  .popup .pollen-details{flex:1;min-width:0;min-height:0;border-left:1px solid var(--line);padding-left:8px;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin}
  .popup .pollen-details:focus-visible{outline:1px solid var(--fg-2);outline-offset:-1px}
  .popup .pollen-days{display:block;font-size:9px;line-height:1.3;color:var(--fg-3)}
  .popup .pollen-card .hot{color:color-mix(in srgb, var(--hc-warn) 64%, var(--hc-ink))}
  .popup .pollen-card p{margin:6px 0 0;font-size:11px;color:var(--fg-3)}
  .popup .pollen-card .pollen-forecast{margin-top:4px;font-size:9px;line-height:1.25}
  .popup .pollen-card em{font-style:normal}
  .popup .pollen-detail strong{display:block;color:var(--fg-2);font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .popup .pollen-detail small{display:block;margin-top:2px;line-height:1.4;font-size:9px}
  .popup .pwarns{display:flex;flex-direction:column;gap:6px;margin:4px 0 14px}
  .popup .pwarn{display:flex;gap:10px;align-items:flex-start;text-align:left;width:100%;padding:10px 12px;border-radius:var(--r-sm);font:inherit;cursor:pointer;
    color:color-mix(in srgb,var(--wc) 80%,var(--hc-ink));background:color-mix(in srgb,var(--wc) 14%,transparent);border:1px solid color-mix(in srgb,var(--wc) 30%,transparent)}
  .popup .pwarn ha-icon{--mdc-icon-size:20px;flex:none;margin-top:1px}
  .popup .pwarn b{font-size:15px;font-weight:700}
  .popup .pwarn em{font-style:normal;font-size:13px;font-weight:500;opacity:.9}
  .popup .pwarn small{display:block;margin-top:3px;font-size:13px;font-weight:500;line-height:1.35;color:var(--fg-2);white-space:pre-line}
  .popup .pollen{display:grid;grid-template-columns:1fr auto auto;gap:6px 16px;font-size:14px;margin-top:8px}
  .popup .pollen span{color:var(--fg-2)}
  .popup .pollen b,.popup .pollen em{font-weight:600;font-style:normal;text-align:right}
  .popup .pollen em{color:var(--fg-3)}
  .popup .pollen .hot{color:color-mix(in srgb, var(--hc-warn) 64%, var(--hc-ink))}
  .popup [data-sec].secflash{animation:secFlash 1.6s ease}
  @media (max-width:900px){ .popup .wkpi.kc{grid-template-columns:1fr 1fr} }
  @keyframes secFlash{0%,100%{box-shadow:none}20%,60%{box-shadow:0 0 0 2px color-mix(in srgb, color-mix(in srgb, var(--hc-warn) 64%, white) 70%, transparent)}}
`;
