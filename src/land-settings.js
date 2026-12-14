// The options of a live landscape, the same ones for the screensaver (saver-settings.js) and for a page's background
// (livephoto.js): which scene, whether it follows the weather, the animals, and a try-out for the preview.
// What is being tried is never saved: p._landTry = { where, time (minutes), wx (a condition), show (an animal) }, where
// "saver", "page:<key>" or "page:" (the default background). It only counts while those settings are open.
import { html, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { labelClick } from "./util.js";
import { pills, check, openFest } from "./settings.js";
import { condText } from "./cards.js";
import { planesReady, planesCfg } from "./planes.js";
import { landScene, SCENES, visitorsOf } from "./saver-land.js";

const TRY_WX = [null, "sunny", "partlycloudy", "cloudy", "rainy", "snowy", "fog", "lightning-rainy"];
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const atMin = m => { const d = new Date(); d.setHours(0, m, 0, 0); return d; };
/** are the settings this try-out belongs to still open? */
function open(p) {
  const w = p._landTry?.where; if (!w || !p.settings) return false;
  return w === "saver" ? p.stab === "saver" && !p.spage : w === "page:" ? p.stab === "rooms" && !p.spage : w === "page:" + p.spage?.key;
}
/** what the preview (its panel is p.preview) has to show, as options for landScene(); {} when nothing is tried. kind: "saver" or "page" */
export function landTry(p, kind) {
  const s = p.preview, o = s?._landTry; if (!o || !o.where.startsWith(kind) || !open(s)) return {};
  return { at: o.time != null ? atMin(o.time) : undefined, cond: o.wx || undefined, show: o.show };
}
/** changes when the preview has to be drawn again (studio.js) */
export const landTryKey = p => { const o = p._landTry; return o && open(p) ? [o.where, o.time, o.wx, o.show?.at].join("|") : ""; };

const stop = p => { if (p._landPlay) { clearInterval(p._landPlay); p._landPlay = null; p.requestUpdate(); } };
/** a whole day in about 20 seconds; stops at the end of it or when these settings are left */
function playDay(p, put) {
  if (p._landPlay) return stop(p);
  const start = p._landTry?.time ?? nowMin(); let n = 0; put({ time: start });
  p._landPlay = setInterval(() => { if (!open(p) || ++n > 240) return stop(p); put({ time: (start + n * 6) % 1440 }); }, 80);
  p.requestUpdate();
}

const line = (label, control, sub) => html`<div class="f"><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</div>`;
const tick = (label, control, sub) => html`<label class="f" @click=${labelClick}><span>${label}${sub ? html`<small>${sub}</small>` : nothing}</span>${control}</label>`;
/** o: { scene, weather, life }, set(patch) changes it, where: see above (none: no preview to try it in), row and
 *  toggle: how a line is laid out, touched: called with every choice, sub: the note under the scenes */
export function landFields(p, o, set, { where, row = line, toggle = tick, touched = () => {}, sub } = {}) {
  const follow = o.weather !== false, tr = (p._landTry?.where === where && p._landTry) || {}, tm = tr.time ?? nowMin();
  const pick = patch => { set(patch); touched(); };
  const put = patch => { p._landTry = { ...(p._landTry?.where === where ? p._landTry : {}), where, ...patch }; touched(); p.requestUpdate(); };
  return html`
    ${row(t("Landschap"), html`<div class="svscenes">${Object.entries(SCENES()).map(([k, l]) => html`<button class=${o.scene === k ? "on" : ""} aria-pressed=${o.scene === k ? "true" : "false"} @click=${() => pick({ scene: k })}><i>${landScene(p, k, { weather: follow, small: true })}</i><span>${l}</span></button>`)}</div>`,
      sub || t("de zon en de maan staan waar ze nu echt staan, de maan in zijn echte fase; de kleuren volgen de hoogte van de zon"))}
    ${toggle(t("Volgt het weer"), check(follow, v => set({ weather: v ? undefined : false })), t("wolken, regen, sneeuw, mist en onweer van de weerkaart; bewolking dempt zon, maan en sterren"))}
    ${row(t("Dieren"), pills([{ v: "off", l: t("uit") }, { v: "some", l: t("af en toe") }, { v: "often", l: t("vaak") }], o.life || "some", "some", v => set({ life: v })), t("herten, een vos, zwanen, ganzen, een roofvogel of een luchtballon; welke hangt af van het landschap, het uur en het seizoen"))}
    ${row(t("Vliegtuigen"), html`<button @click=${() => p.openCardForm("planes")}>${t("Instellen")}</button>`, !planesReady(p) ? t("de echte vliegtuigen die overvliegen; hiervoor is de integratie Flightradar24 nodig") : planesCfg(p)[where === "saver" ? "saver" : "pages"] ? t("aan: de echte vliegtuigen die overvliegen, via Flightradar24") : t("uit; zet ze aan bij de instellingen van de vliegtuigkaart"))}
    ${row(t("Feestdagen en seizoenen"), html`<button @click=${() => openFest(p)}>${t("Instellen")}</button>`, (f => f && (f.days || f.seasons) && f.land !== false)((p.draft || p.config)?.fest) ? t("aan: het landschap viert feestdagen mee en volgt het seizoen") : t("pompoenen met Halloween, lichtjes met kerst, bloesem in de lente"))}
    ${where == null ? nothing : row(t("Probeer"), html`<div class="svtry">
      <div class="svtryt"><button class="ib" title=${p._landPlay ? t("Pauze") : t("Speel een dag af")} aria-label=${p._landPlay ? t("Pauze") : t("Speel een dag af")} @click=${() => playDay(p, put)}><ha-icon icon=${p._landPlay ? "mdi:pause" : "mdi:play"}></ha-icon></button>
        <input type="range" min="0" max="1435" step="5" aria-label=${t("Tijd")} .value=${String(tm)} @input=${e => { stop(p); put({ time: +e.target.value }); }}>
        <b>${atMin(tm).toLocaleTimeString(locale(), timeOpts())}</b></div>
      <div class="chips">${TRY_WX.map(k => html`<button class=${(tr.wx || null) === k ? "on" : ""} @click=${() => put({ wx: k })}>${k ? condText(k) : t("Live")}</button>`)}</div>
      ${o.life === "off" ? nothing : html`<div class="chips">${visitorsOf(o.scene).map(([k, l]) => html`<button class=${tr.show?.kind === k ? "on" : ""} @click=${() => put({ show: { kind: k, at: Math.round(Date.now() / 1000 % 1e7) } })}>${l}</button>`)}</div>`}
      ${tr.time != null || tr.wx || tr.show ? html`<button class="svlive" @click=${() => { stop(p); p._landTry = null; p.requestUpdate(); }}>${t("Terug naar nu")}</button>` : nothing}</div>`,
      t("alleen in het voorbeeld links: speel een hele dag af, kies een tijd en een soort weer, of laat een dier langskomen"))}`;
}

export const landSettingsStyles = `
  :is(.settings,.popup) .svscenes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%}
  :host :is(.settings,.popup) .f .svscenes button{all:unset;display:block;box-sizing:border-box;width:100%;min-width:0;padding:0;cursor:pointer;border-radius:var(--hc-radius-md);overflow:hidden;box-shadow:inset 0 0 0 1px var(--hc-line);background:var(--hc-fill-1);font-size:12px;font-weight:600;color:var(--hc-ink)}
  :host :is(.settings,.popup) .f .svscenes button.on{box-shadow:0 0 0 2px var(--hc-ink)}
  :host :is(.settings,.popup) .f .svscenes button:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  :is(.settings,.popup) .svscenes i{display:block;height:56px;position:relative;overflow:hidden;container-type:size}
  :is(.settings,.popup) .svscenes span{display:block;padding:5px 8px}
  @media(max-width:600px){:is(.settings,.popup) .svscenes{grid-template-columns:repeat(2,minmax(0,1fr))}}
  :is(.settings,.popup) .svtry{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0}
  :is(.settings,.popup) .svtryt{display:flex;align-items:center;gap:10px}
  :is(.settings,.popup) .svtryt input{flex:1;min-width:0;margin:0}
  :is(.settings,.popup) .svtryt b{min-width:64px;text-align:right;font-variant-numeric:tabular-nums}
  :is(.settings,.popup) .svlive{align-self:flex-start}
`;
