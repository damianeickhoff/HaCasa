// Choosing the waste sensors: in the waste card's own settings and under Settings → Connections → Waste. Without a choice
// HaCasa uses the sensors it finds (waste.js); "Choose myself" starts from those.
import { html } from "lit";
import { t } from "./i18n.js";
import { select, text } from "./settings.js";
import { findWaste, wasteAuto, wasteList } from "./waste.js";
import { binColor } from "./waste-art.js";

export function wasteFields(p, value, put) {
  const rows = value || [], set = (i, patch) => put(rows.map((x, j) => j === i ? { ...x, ...patch } : x));
  if (!rows.length) {
    const found = findWaste(p.hass), names = [...new Set(wasteList(p.hass, {}).map(w => w.label))];
    return html`<div class="wsel"><div class="wsauto"><ha-icon icon=${names.length ? "mdi:check-circle-outline" : "mdi:information-outline"}></ha-icon>
      <span>${names.length ? html`<b>${t("Automatisch gevonden")}</b><small>${names.join(", ")}</small>` : html`<b>${t("Geen afvalsensoren gevonden")}</b><small>${t("Voeg in Home Assistant een afvalintegratie toe, zoals Afvalbeheer of Waste Collection Schedule, of kies zelf de sensoren.")}</small>`}</span>
      <button class="wsbtn" @click=${() => put(found.length ? found : [{ entity: null, label: "" }])}>${t("Zelf kiezen")}</button></div></div>`;
  }
  return html`<div class="wsel">
    ${rows.map((w, i) => html`<div class="wsrow">${select(p.hass, "sensor", w.entity, v => set(i, { entity: v }), { empty: t("kies sensor") })}${text(w.label, v => set(i, { label: v }), t("naam, bijv. GFT"))}<label class="wscol" style=${`--b:${binColor(w)}`} title=${t("Kleur van de bak")}><input type="color" .value=${binColor(w)} aria-label=${t("Kleur van de bak")} @change=${e => set(i, { color: e.target.value })}></label><button class="wsx" title=${t("Verwijderen")} @click=${() => put(rows.length > 1 ? rows.filter((_, j) => j !== i) : undefined)}><ha-icon icon="mdi:close"></ha-icon></button></div>`)}
    <div class="wsfoot"><button class="wsbtn" @click=${() => put([...rows, { entity: null, label: "" }])}>${t("+ afvalstroom")}</button><button class="wsbtn" @click=${() => put(undefined)}>${t("automatisch")}</button>${wasteAuto({ waste: rows }) ? html`<small>${t("nog geen sensor gekozen: de gevonden sensoren blijven staan")}</small>` : ""}</div>
  </div>`;
}

export const wasteFieldStyles = `
  .wsel{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%}
  .settings .list>.wsel{padding:11px 16px;box-sizing:border-box}
  .wsauto{display:flex;align-items:center;gap:12px;min-width:0}
  .wsauto ha-icon{--mdc-icon-size:20px;opacity:.75;flex:none}
  .wsauto span{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .wsauto b{font-size:13px;font-weight:600}
  .wsauto small,.wsfoot small{font-size:12px;line-height:1.4;color:var(--fg-3)}
  .wsrow{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) 34px 34px;gap:6px;align-items:center}
  .wsel.wsel.wsel .wsrow.wsrow :is(select,input){min-width:0;width:100%;max-width:none;box-sizing:border-box}   /* repeated: over the popup's and the settings' own form styles */
  .wsel.wsel .wsrow .wsx{width:34px;height:34px;display:grid;place-items:center;padding:0;border:0;border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink);cursor:pointer;--mdc-icon-size:16px}
  .wsel.wsel.wsel .wsrow.wsrow .wscol{position:relative;width:26px;height:26px;margin:4px;padding:0;border-radius:50%;background:var(--b);box-shadow:inset 0 0 0 1px var(--line);cursor:pointer}
  .wsel.wsel.wsel .wsrow.wsrow .wscol input{position:absolute;inset:0;width:100%;height:100%;min-height:0;padding:0;opacity:0;cursor:pointer}
  .wsfoot{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
  .wsel.wsel .wsbtn{flex:none;height:32px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;cursor:pointer}
`;
