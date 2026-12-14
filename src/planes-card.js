// The planes card: where the nearest plane comes from and goes to (the route), or the three nearest (the list). With
// nothing overhead both say the same: a clear sky, and the last one that passed. And the settings of everything with
// planes, in the settings of this card: the sensor, the live landscapes, the labels and how far away counts.
import { html, svg, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "./i18n.js";
import { relTime, unavailable } from "./util.js";
import { pressDir, uico, cardCfg, dot } from "./cards.js";
import { isAdmin, profilesOn } from "./profiles.js";
import { planesCfg, planesList, planesSensor, planesSensors, planesReach, lastPlane, lastSeen, distText, RANGES } from "./planes.js";

const SHAPE = svg`<path d="M25 4c2.4 0 4 3.4 4 7.6V20l16 9.6v4.2L29 29.4v9.2l5 4v3.2l-9-2.6-9 2.6v-3.2l5-4v-9.2L5 33.8v-4.2L21 20v-8.4C21 7.4 22.6 4 25 4Z"></path>`;
/** a small filled plane, its nose in the direction it flies (degrees from north) */
export const planeMark = (deg, cls = "") => html`<svg class=${"hcp-mark " + cls} viewBox="0 0 50 50" aria-hidden="true" style=${`transform:rotate(${Math.round(deg)}deg)`}>${SHAPE}</svg>`;
/** EWR ——✈— VIE: how far along the way it is (in the middle when that isn't known) */
export const routeLine = x => html`<div class="hcp-line"><b>${x.from.code}</b><span class=${x.pct == null ? "hcp-way free" : "hcp-way"} style=${`--at:${(x.pct == null ? 50 : 4 + x.pct * 92).toFixed(1)}%`}><i></i>${planeMark(90)}</span><b>${x.to.code}</b></div>`;

/** with nothing overhead: "Last one: OS38 to Vienna, 12 min ago", or what is known without having seen it */
export function lastText(p) {
  const l = lastPlane(), ago = at => relTime(new Date(at).toISOString()), at = lastSeen(p), r = planesReach(p);
  if (l && !(at > l.at + 3e5)) return `${l.to ? t("Laatste: {no} naar {city}", { no: l.no, city: l.to }) : t("Laatste: {no}", { no: l.no })}, ${ago(l.at)}`;
  if (r != null && r < 10) return t("De integratie kijkt maar {a} ver", { a: distText(p, r) });
  return at ? t("Laatste vliegtuig: {ago}", { ago: ago(at) }) : at === 0 ? t("Geen enkel in de laatste 24 uur") : "";
}

export function planesCard(p) {
  const key = "planes", cfg = cardCfg(p, key), list = planesList(p), x = list[0], rows = cfg.show === "list";
  const open = { tap: () => p.openPopup({ type: "planes" }) }, ic = html`<div class="i">${uico(cfg.icon, "mdi:airplane", "plane")}</div>`, name = cfg.name || t("Vliegtuigen");
  if (!x) return html`<div class="card planes none" ${pressDir(p, open)}>${ic}<div class="c">${name}</div><div class="n">${unavailable(planesSensor(p)) ? t("Geen gegevens") : t("Niets in de lucht")}</div>
    <div class="s">${lastText(p)}</div></div>`;
  if (rows) return html`<div class="card list planes" ${pressDir(p, open)}>${ic}<div class="c">${t("{n} dichtbij", { n: list.length })}</div><div class="n">${name}</div>
    <div class="s">${list.slice(0, 3).map(r => html`<span>${planeMark(r.trk)}<b>${r.no}</b><u>${r.codes}</u><em>${r.dist}</em></span>`)}</div></div>`;
  const way = x.from && x.to;
  return html`<div class=${classMap({ card: true, planes: true, route: true })} ${pressDir(p, open)}>${ic}<div class="c">${name}</div>
    ${way ? routeLine(x) : html`<div class="hcp-line one"><b>${x.no}</b></div>`}
    <div class="n">${way ? [x.airline, x.no].filter(Boolean).join(" ") : x.airline || x.type || x.route}</div><div class="s">${x.dist} ${x.short}${dot()}${x.alt}</div></div>`;
}

/* ---------- settings ---------- */
const INTEGRATION = "https://github.com/AlexandrErohin/home-assistant-flightradar24";
/** what is missing: the integration, or a circle wide enough to see planes before they are overhead. "" when all is well */
export function planesHint(p) {
  if (!planesSensor(p)) return t("Hiervoor is de gratis integratie Flightradar24 uit HACS nodig. Zet daar het gebied op 60000 meter.");
  const r = planesReach(p), want = planesCfg(p).range; return r != null && r < want * .8 ? t("De integratie kijkt maar {a} ver. Zet het gebied daar op {m} meter, anders is hier bijna niets te zien.", { a: distText(p, r), m: want * 1000 }) : "";
}
/** cur(key, sub) reads a setting, put(key, sub, value) changes it (card-globals.js); row lays out a line */
export function planesFields(p, draft, upd, { cur, put, row }) {
  const c = cur("planes") || {}, set = (k, v) => { const n = { ...c, [k]: v }; if (v === undefined) delete n[k]; put("planes", null, n); };
  const box = k => html`<input type="checkbox" .checked=${c[k] !== false} @change=${e => set(k, e.target.checked ? undefined : false)}>`, all = planesSensors(p.hass), hint = planesHint(p), own = cur("home", "planes") || "";
  const pick = (now, opts, on) => html`<div class="seg">${opts.map(([v, l]) => html`<button class=${now === v ? "on" : ""} @click=${() => on(v)}>${l}</button>`)}</div>`;
  return html`
    ${hint ? html`<div class="hcp-hint"><ha-icon icon="mdi:information-outline"></ha-icon><span>${hint}${planesSensor(p) ? nothing : html` <a href=${INTEGRATION} target="_blank" rel="noreferrer">${t("Uitleg en installatie")}</a>`}</span></div>` : nothing}
    ${row(t("Kaart"), pick(draft.show === "list" ? "list" : "route", [["route", t("Route")], ["list", t("Lijst")]], v => upd({ show: v === "list" ? v : undefined })), t("route: het vliegtuig dat het dichtst bij is; lijst: de drie dichtstbijzijnde"))}
    ${row(t("Hoe ver weg"), pick(+c.range || 60, RANGES.map(r => [r, distText(p, r)]), v => set("range", v === 60 ? undefined : v)), t("wat verder weg is, telt niet mee"))}
    ${isAdmin() || !profilesOn() ? row(t("Bron"), html`<select @change=${e => put("home", "planes", e.target.value || undefined)}><option value="" ?selected=${!own}>${all.length ? t("automatisch") : t("geen gevonden")}</option>${all.map(s => html`<option value=${s.entity_id} ?selected=${s.entity_id === own}>${s.attributes.friendly_name || s.entity_id}</option>`)}</select>`, t("de sensor van Flightradar24 met wat er nu in het gebied vliegt")) : nothing}
    <div class="sh" style="margin-top:14px">${t("In het levende landschap")}</div>
    ${row(t("In de schermbeveiliging"), box("saver"), t("de echte vliegtuigen, waar ze nu vliegen; tik er een aan voor het overzicht"))}
    ${row(t("Achter de pagina's"), box("pages"), t("op pagina's met een landschap als achtergrond"))}
    ${row(t("Label"), pick(["number", "plane"].includes(c.label) ? c.label : "route", [["route", t("Vluchtnummer en route")], ["number", t("Vluchtnummer")], ["plane", t("Alleen het vliegtuig")]], v => set("label", v === "route" ? undefined : v)), t("de route staat bij het vliegtuig dat het dichtst bij is"))}`;
}

export const planesCardStyles = `
  .hcp-mark{width:1em;height:1em;flex:none;display:block;fill:currentColor}
  .hcp-line{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;column-gap:.5em;font-weight:600;letter-spacing:-.04em;line-height:1;color:var(--hc-ink)}
  .hcp-line.one{display:block}
  .hcp-line b{font-weight:600}
  .hcp-way{position:relative;height:1em;min-width:0}
  .hcp-way::before,.hcp-way i{content:"";position:absolute;left:0;top:50%;height:2px;margin-top:-1px;border-radius:2px;background:var(--hc-track)}
  .hcp-way::before{right:0}
  .hcp-way i{width:var(--at);background:currentColor}
  .hcp-way.free i{display:none}
  .hcp-way .hcp-mark{position:absolute;top:50%;left:var(--at);width:.66em;height:.66em;margin:-.33em 0 0 -.33em}
  .card.planes.route{grid-template-rows:max-content 1fr max-content 1fr max-content max-content;grid-template-areas:"i c" ". ." "r r" ". ." "n n" "s s"}
  .card.planes.route .hcp-line{grid-area:r;font-size:calc(30px * var(--hc-value-k,1))}
  .card.planes.route .n{-webkit-line-clamp:1}
  .card.planes.none{grid-template-rows:max-content 1fr max-content max-content;grid-template-areas:"i c" ". ." "n n" "s s"}
  .card.planes.none .i{opacity:.55}
  .card.planes.list .s span .hcp-mark{font-size:15px;opacity:.85}
  .card.planes.list .s span b{flex:none;min-width:44px}
  .card.planes.list .s span u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;min-width:0}
  .hcp-hint{display:flex;gap:10px;align-items:flex-start;padding:12px 14px;margin:4px 0 8px;border-radius:var(--hc-radius-md);background:color-mix(in srgb,var(--hc-warn) 18%,transparent);font-size:13px;line-height:1.45;font-weight:500}
  .hcp-hint ha-icon{--mdc-icon-size:18px;flex:none;margin-top:1px}
  .hcp-hint a{text-decoration:underline;font-weight:600}
  @media (max-width:900px){
    .card.planes.route .hcp-line{font-size:calc(21px * var(--hc-value-k,1))}
    .card.planes.list .s span u{display:none}
    .card.planes.list .s span em{display:block;max-width:none}
  }
`;
