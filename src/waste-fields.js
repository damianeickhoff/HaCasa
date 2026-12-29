// Waste source and status helper settings, shared by Connections and the waste card.
import { html, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { t } from "./i18n.js";
import { ofDomains, select, text } from "./settings.js";
import { findWaste, supportsWasteHelper, wasteAuto, wasteList } from "./waste.js";
import { binColor } from "./waste-art.js";
import { CAN_STORE_WASTE, provisionWasteHelpers } from "./waste-helpers.js";

const generation = new WeakMap();

export function wasteFields(p, value, save, isCurrent) {
  const rows = value || [], auto = wasteAuto({ waste: rows });
  const found = auto ? findWaste(p.hass) : [];
  const sources = auto ? [...found, ...rows] : rows;
  const eligible = sources.filter(w => supportsWasteHelper(p.hass, w)
    && sources.filter(other => other.entity === w.entity).length === 1);
  const names = auto ? [...new Set(wasteList(p.hass, {}).map(w => w.label))] : [];
  const activity = generation.get(p);
  const put = rows => { generation.delete(p); save(rows); };
  const set = (rows, i, patch) => put(rows.map((x, j) => i === j ? { ...x, ...patch } : x));
  const label = w => w.label || p.hass.states[w.entity]?.attributes?.friendly_name || w.entity;
  const usedHelpers = new Set(sources.map(w => w.statusHelper).filter(Boolean));
  const helpers = eligible.length ? ofDomains(p.hass, "input_text") : [];
  const admin = p.hass.user?.is_admin, busy = !!activity?.busy;
  const missing = eligible.filter(w => !w.statusHelper);
  const generate = async () => {
    if (!admin || generation.get(p)?.busy || !missing.length) return;
    const run = { busy: true };
    const report = message => { run.message = message; p.requestUpdate(); };
    generation.set(p, run);
    report(t("Statushelpers ophalen bij Home Assistant…"));
    try {
      const { links, failed } = await provisionWasteHelpers(p.hass, missing, sources.map(w => w.statusHelper).filter(Boolean),
        (stream, index) => report(stream
          ? t("{stroom} verwerken ({n} van {totaal})…", { stroom: label(stream), n: index + 1, totaal: missing.length })
          : t("Statushelpers koppelen…")));
      if (links.size && isCurrent()) {
        save(sources.map(w => links.has(w.entity) ? { ...w, statusHelper: links.get(w.entity) } : w));
        report(t("{n} statushelper(s) gekoppeld. Sla de instellingen op.", { n: links.size }));
      } else if (links.size) {
        report(t("Statushelpers beschikbaar. Open Afval opnieuw om ze te koppelen."));
        p.showToast(run.message);
      } else {
        report("");
      }
      if (failed.length) run.error = t("Statushelper niet gekoppeld: {stromen}", {
        stromen: eligible.filter(w => failed.includes(w.entity)).map(label).join(", "),
      });
    } catch (error) {
      console.warn("[hacasa-nova] waste status helpers", error);
      report("");
      run.error = t("Statushelpers konden niet worden gegenereerd.");
    } finally {
      run.busy = false;
      p.requestUpdate();
    }
  };

  return html`<fieldset class="wsel" ?disabled=${busy}>
    ${auto ? html`<div class="wsauto"><ha-icon icon=${names.length ? "mdi:check-circle-outline" : "mdi:information-outline"}></ha-icon>
      <span>${names.length ? html`<b>${t("Automatisch gevonden")}</b><small>${names.join(", ")}</small>` : html`<b>${t("Geen afvalsensoren gevonden")}</b><small>${t("Voeg in Home Assistant een afvalintegratie toe, zoals Afvalbeheer of Waste Collection Schedule, of kies zelf de sensoren.")}</small>`}</span>
      ${found.length ? html`<button type="button" class="wsbtn" @click=${() => put(sources)}>${t("Zelf kiezen")}</button>` : nothing}</div>` : nothing}

    ${rows.map((w, i) => html`<div class="wsrow">
      ${select(p.hass, "sensor", w.entity, v => set(rows, i, { entity: v, statusHelper: null }), { empty: t("kies sensor") })}
      ${text(w.label, v => set(rows, i, { label: v }), t("naam, bijv. GFT"))}
      <label class="wscol" style=${`--b:${binColor(w)}`} title=${t("Kleur van de bak")}>
        <input type="color" .value=${binColor(w)} aria-label=${t("Kleur van de bak")} @change=${e => set(rows, i, { color: e.target.value })}>
      </label>
      <button type="button" class="wsx" title=${t("Verwijderen")} @click=${() => put(rows.length > 1 ? rows.filter((_, j) => j !== i) : undefined)}><ha-icon icon="mdi:close"></ha-icon></button>
    </div>`)}

    <div class="wsfoot">
      <button type="button" class="wsbtn" @click=${() => put([...sources, { entity: null, label: "" }])}>${t("+ afvalstroom")}</button>
      <button type="button" class="wsbtn" ?disabled=${!rows.length} @click=${() => put(undefined)}>${t("automatisch")}</button>
      ${admin ? html`<button type="button" class="wsbtn" ?disabled=${!missing.length} @click=${generate}>${busy ? t("Statushelpers genereren…") : t("Genereer statushelpers")}</button>` : nothing}
    </div>

    <div class="wsfeedback" role="status" aria-atomic="true">
      ${busy ? html`<progress aria-hidden="true"></progress>` : nothing}
      ${activity?.message ? html`<span>${activity.message}</span>` : nothing}
      ${activity?.error ? html`<span>${activity.error}</span>` : nothing}
    </div>

    ${eligible.length ? html`<section class="wsstatus" aria-label=${t("Statushelpers")}>
      <b>${t("Statushelpers")}</b>
      <small>${t("Wijs per afvalstroom een teksthelper toe of wijzig een bestaande koppeling.")}</small>
      ${repeat(eligible, w => w.entity, w => {
        const current = w.statusHelper;
        const options = helpers.filter(s => s.entity_id === current || (s.attributes.max ?? CAN_STORE_WASTE) >= CAN_STORE_WASTE);
        return html`<label class="wshelper"><span>${label(w)}</span>
          <select @change=${e => {
            const statusHelper = e.currentTarget.value || null;
            if (statusHelper !== (current || null)) set(sources, sources.indexOf(w), { statusHelper });
          }}>
            <option value="" .selected=${!current}>${t("Geen")}</option>
            ${current && !options.some(s => s.entity_id === current) ? html`<option value=${current} selected>${current}</option>` : nothing}
            ${repeat(options, s => s.entity_id, s => html`<option value=${s.entity_id}
              ?disabled=${s.entity_id !== current && usedHelpers.has(s.entity_id)}
              .selected=${s.entity_id === current}>${s.attributes.friendly_name || s.entity_id}</option>`)}
          </select></label>`;
      })}
    </section>` : nothing}
  </fieldset>`;
}

export const wasteFieldStyles = `
  .wsel{display:flex;flex-direction:column;gap:6px;min-width:0;width:100%;margin:0;padding:0;border:0;box-sizing:border-box}
  .wsfeedback{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px}
  .wsfeedback:empty{display:none}
  .wsfeedback progress{width:3.5em}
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
  .wsstatus{margin-top:5px;padding-top:7px;border-top:1px solid var(--hc-line)}
  .wsstatus>b{font-size:13px;font-weight:600}
  .wsstatus small{display:block;color:var(--fg-3,var(--hc-ink-2));margin:6px 0}
  .wshelper{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:8px;align-items:center;margin-top:6px;font-size:12px}
  .wsel.wsel .wshelper select{width:100%;min-width:0;max-width:none;box-sizing:border-box}
  .wsel.wsel .wsbtn:disabled{opacity:.55;cursor:default}
  .wsfoot{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
  .wsel.wsel .wsbtn{flex:none;height:32px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;cursor:pointer}
`;
