// Settings that only one of the panel's own cards uses but that are stored for the whole panel (home.weather,
// outWarn, photos.stars …). Since 3.2 they are edited in that card's settings instead of on the settings page.
// The form keeps them in draft._g ({ key: value } or { home: { key: value } }) and saves them with p.saveGlobal,
// under the same keys as before, so nothing has to be moved for existing users.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { select, ofDomains, houseEditable, houseLock } from "./settings.js";
import { birthdayDays } from "./extras2.js";
import { wasteFields } from "./waste-fields.js";
import { energyFields } from "./energy-fields.js";
import { phoKeywords } from "./integrations/photolib.js";
import { planesFields } from "./planes-card.js";
import { wxStyleOf } from "./sky.js";
import { outsideSources } from "./weather-info.js";

const KEYS = ["waste", "energy", "weather", "climate", "security", "scenes", "birthdays", "photolib", "planes"];
/** which panel card's own settings a card form shows: the card key in edit mode, or the popup it was opened from */
export const globalKeyOf = (p, id, pop) => KEYS.includes(id) ? id
  : pop.type === "weather" ? "weather"
  : pop.type === "climate" && id && id === p.home?.climate?.entity_id ? "climate"
  : null;

/** these keys are merged into what is stored (home, photos), every other key is replaced */
const NESTED = ["home", "photos"];
export const applyGlobal = (base, g) => {
  const out = { ...(base || {}) };
  for (const [k, v] of Object.entries(g || {})) out[k] = NESTED.includes(k) && v && typeof v === "object" ? { ...(out[k] || {}), ...v } : v;
  return out;
};

export function globalCardFields(p, key, draft, upd, row) {
  const hass = p.hass, g = draft._g || {};
  const cur = (k, sub) => sub ? (g[k] && sub in g[k] ? g[k][sub] : p.config[k]?.[sub]) : (k in g ? g[k] : p.config[k]);
  const put = (k, sub, v) => upd({ _g: sub ? { ...g, [k]: { ...(g[k] || {}), [sub]: v } } : { ...g, [k]: v } });
  const box = (on, set) => html`<input type="checkbox" .checked=${!!on} @change=${e => set(e.target.checked)}>`;
  const sh = l => html`<div class="sh" style="margin-top:14px">${l}</div>`;
  /** in front of the explanation of one setting of the whole house, for who can't change it */
  const only = () => houseEditable() ? "" : t("alleen een beheerder kan dit wijzigen") + " · ";
  if (key === "weather") {
    const reg = id => hass.entities?.[id], wx = wxStyleOf({ theme: p.config.theme, wxStyle: cur("wxStyle"), wxBack: cur("wxBack"), wxSky: cur("wxSky"), wxIcon: cur("wxIcon") });
    const seg = (opts, on, set) => html`<div class="seg">${opts.map(([v, l]) => html`<button class=${on === v ? "on" : ""} @click=${() => set(v)}>${l}</button>`)}</div>`;
    const src = outsideSources({ hass, home: p.home, config: { ...p.config, outWarn: cur("outWarn"), outUv: cur("outUv"), outAqi: cur("outAqi") } });
    /** a part of the card that can be switched off; without a source there is nothing to switch */
    const show = (k, l, has, sub) => row(l, html`<input type="checkbox" ?disabled=${!has} .checked=${!!has && !draft[k]} @change=${e => upd({ [k]: e.target.checked ? undefined : true })}>`, has ? sub : t("geen bron gevonden, kies er hieronder een"));
    return html`
      ${row(t("Weerachtergrond"), seg([["plain", t("effen")], ["simple", t("eenvoudig")], ["real", t("realistisch")], ["drawn", t("getekend")]], wx.back, v => put("wxBack", null, v)), t("achter de weerkaart en boven in het weervenster: niets, een zachte gloed in de kleur van het weer, met echte wolken en regen, of getekend (vlakke illustraties die bij Classic passen)"))}
      ${wx.back === "drawn" ? row(t("Weerlucht"), seg([["colour", t("kleur")], ["soft", t("zacht")]], wx.sky, v => put("wxSky", null, v === "soft" ? v : undefined)), t("kleur: de weerkaart en de kop van het weervenster worden een lucht met witte tekst; zacht: de kaart houdt haar eigen kleur met een lichte tint")) : nothing}
      ${row(t("Weericonen"), seg([["real", t("realistisch")], ["simple", t("eenvoudig")], ["drawn", t("getekend")]], wx.icon, v => put("wxIcon", null, v)), t("op de kaart, in het weervenster en op de schermbeveiliging; een weerwidget kan in zijn eigen instellingen andere kiezen"))}
      ${row(t("Weer"), select(hass, "weather", cur("home", "weather"), v => put("home", "weather", v || undefined)), t("voor deze kaart, het weer naast de begroeting en de weerpopup"))}
      ${row(t("Neerslagradar"), select(hass, "camera", cur("home", "weatherRadar"), v => put("home", "weatherRadar", v), { empty: t("Geen"), keepMissing: true }), t("kies een camera voor de neerslagradar in de weerpopup"))}
      ${row(t("Weer op telefoon"), box(cur("home", "wxMobile") === true, v => put("home", "wxMobile", v ? true : undefined)), t("het weerblok naast de begroeting ook op kleine schermen"))}
      ${sh(t("Op de kaart"))}
      ${show("hideWarn", t("Weerwaarschuwing"), src.warn, t("zolang ze geldt, in plaats van de regel over regen"))}
      ${show("hideUv", t("UV-index"), src.uv || p.home?.weather?.attributes?.uv_index != null, t("overdag, met een kleur voor hoe sterk de zon is"))}
      ${show("hideAqi", t("Luchtkwaliteit buiten"), src.aqi, t("het AQI-cijfer, met een kleur voor hoe schoon de lucht is"))}
      ${sh(t("Bronnen"))}
      ${row(t("Weerwaarschuwingen"), select(hass, "sensor", cur("outWarn"), v => put("outWarn", null, v || undefined), { filter: s => Array.isArray(s.attributes.alerts) || s.attributes.warning_count != null || reg(s.entity_id)?.platform === "dwd_weather_warnings" || (reg(s.entity_id)?.platform === "nl_weather" && reg(s.entity_id).translation_key === "weather_alert") }), t("automatisch = KNMI via NL Weather, anders DWD; een waarschuwing staat ook vooraan in de regel onder de begroeting"))}
      ${row(t("UV-index"), houseLock(select(hass, "sensor", cur("outUv"), v => put("outUv", null, v || undefined), { filter: s => /uv/i.test(s.entity_id + " " + (s.attributes.unit_of_measurement || "")) })), only() + t("automatisch = OpenUV, anders de uv-index van het weer"))}
      ${row(t("Luchtkwaliteit buiten"), houseLock(select(hass, "sensor", cur("outAqi"), v => put("outAqi", null, v || undefined), { filter: s => s.attributes.device_class === "aqi" })), only() + t("een AQI-sensor; pollen komen automatisch van DWD-Pollenflug en Kleenex Pollenradar"))}
      ${Object.values(hass.entities || {}).some(e => e.platform === "kleenex_pollenradar") ? row(t("Pollen"), select(hass, "sensor", cur("outPollenNative"), v => put("outPollenNative", null, v || undefined), { filter: s => reg(s.entity_id)?.platform === "kleenex_pollenradar" && reg(s.entity_id).translation_key === "trees" }), t("automatisch = rechtstreeks uit Kleenex; kies bij meerdere locaties de gewenste bron")) : nothing}`;
  }
  const house = houseEditable();   // the sensors are the whole home's: only an admin can change them
  if (key === "energy") return house ? energyFields(p, cur("home", "energy") || {}, (k, v) => put("home", "energy", { ...(cur("home", "energy") || {}), [k]: v }), row, key) : nothing;
  if (key === "waste") return html`
    ${row(t("Stijl"), html`<div class="seg">${[[undefined, t("Aan de stoep")], ["bin", t("Eén grote bak")], ["plain", t("Alleen tekst")]].map(([v, l]) => html`<button class=${(["bin", "plain"].includes(draft.show) ? draft.show : undefined) === v ? "on" : ""} @click=${() => upd({ show: v })}>${l}</button>`)}</div>`, t("de avond ervoor, vanaf 16:00, vraagt de kaart om de bak buiten te zetten"))}
    ${house ? row(t("Ophaaldagen"), wasteFields(p, cur("home", "waste"), v => put("home", "waste", v)), t("een sensor per soort afval; geldt voor het hele paneel")) : nothing}`;
  if (key === "climate") return row(t("Thermostaat op de startpagina"), select(hass, "climate", cur("home", "climate"), v => put("home", "climate", v || undefined)), t("automatisch = de eerste thermostaat"));
  if (key === "security") return row(t("Alarm"), select(hass, "alarm_control_panel", cur("home", "alarm"), v => put("home", "alarm", v || undefined)), t("het alarmpaneel op de beveiligingskaart"));
  if (key === "scenes") {
    const scenes = ofDomains(hass, "scene"), chosen = cur("home", "scenes") || null;
    return row(t("Scènes"), html`<div class="chips">${scenes.map(s => { const on = chosen ? chosen.includes(s.entity_id) : scenes.indexOf(s) < 4;
      return html`<button class=${on ? "on" : ""} @click=${() => { const c = chosen || scenes.slice(0, 4).map(x => x.entity_id); put("home", "scenes", on ? c.filter(x => x !== s.entity_id) : [...c, s.entity_id]); }}>${s.attributes.friendly_name}</button>`; })}${!scenes.length ? html`<small>${t("Geen scènes gevonden")}</small>` : nothing}</div>`, t("standaard de eerste vier"));
  }
  if (key === "birthdays") {
    const cals = ofDomains(hass, "calendar"), b = cur("home", "birthdays") || {}, sel = b.calendars || [];
    return houseLock(html`
      ${row(t("Agenda's"), cals.length ? html`<div class="chips">${cals.map(c => { const on = sel.includes(c.entity_id); return html`<button class=${on ? "on" : ""} @click=${() => put("home", "birthdays", { ...b, calendars: on ? sel.filter(x => x !== c.entity_id) : [...sel, c.entity_id] })}>${c.attributes.friendly_name || c.entity_id}</button>`; })}</div>` : html`<small>${t("Geen agenda's gevonden")}</small>`, t("De kaart verschijnt zodra er een verjaardag in de gekozen periode valt."))}
      ${row(t("Dagen vooruit"), html`<input type="number" min="0" max="365" step="1" .value=${String(birthdayDays(b.days))} @change=${e => { const days = birthdayDays(e.target.value === "" ? null : e.target.value); e.target.value = String(days); put("home", "birthdays", { ...b, days }); }}>`, t("0 toont alleen vandaag"))}`, true);
  }
  if (key === "photolib") {
    const ph = cur("photos") || {}, setPh = (k, v) => put("photos", null, { ...ph, [k]: v }), kws = phoKeywords(), kw = ph.keyword || "";
    return houseLock(html`
      ${row(t("Alleen met sterren"), html`<select @change=${e => setPh("stars", +e.target.value || undefined)}>${[0, 1, 2, 3, 4, 5].map(n => html`<option value=${n} ?selected=${(+ph.stars || 0) === n}>${n ? "★".repeat(n) + (n < 5 ? " " + t("of meer") : "") : t("alle foto's")}</option>`)}</select>`, t("voor de kaart en de slaapstand; de sterren uit Lightroom, Foto's, digiKam … (leest de fotogegevens)"))}
      ${row(t("Alleen met trefwoord"), html`<select @change=${e => setPh("keyword", e.target.value || undefined)}><option value="" ?selected=${!kw}>${t("alle foto's")}</option>${(kw && !kws.includes(kw) ? [kw, ...kws] : kws).map(k => html`<option value=${k} ?selected=${k === kw}>${k}</option>`)}</select>`, kws.length ? t("voor de kaart en de slaapstand; de trefwoorden die de gelezen foto's dragen") : t("nog geen trefwoorden gelezen: open een map op de fotopagina"))}
      ${row(t("Wisseltijd"), html`<input type="number" min="3" max="120" .value=${String(ph.interval || 8)} @change=${e => setPh("interval", +e.target.value && +e.target.value !== 8 ? Math.max(3, +e.target.value) : undefined)}>`, t("seconden per foto in de diavoorstelling"))}`, true);
  }
  if (key === "planes") return planesFields(p, draft, upd, { cur, put, row });
  return nothing;
}
