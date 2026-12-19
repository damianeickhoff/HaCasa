import { html, nothing } from "lit";
import { live } from "lit/directives/live.js";
import { t } from "./i18n.js";

export function airflowControls(p, state) {
  const fields = [
    { key: "fan_mode", label: t("Ventilator"), icon: "mdi:fan" },
    { key: "swing_mode", label: t("Verticaal zwenken"), icon: "mdi:swap-vertical" },
    { key: "swing_horizontal_mode", label: t("Horizontaal zwenken"), icon: "mdi:swap-horizontal" },
  ].filter(({ key }) => Array.isArray(state.attributes[key + "s"]) && state.attributes[key + "s"].length);
  if (!fields.length) return nothing;

  const labels = { auto: t("Auto"), low: t("Laag"), medium: t("Gemiddeld"), high: t("Hoog"), on: t("Aan"), off: t("Uit") };

  return html`<fieldset class="airflow-controls">
    <legend>${t("Luchtstroom")}</legend>
    ${fields.map(({ key, label, icon }) => {
      const options = state.attributes[key + "s"];
      const current = options.includes(state.attributes[key]) ? state.attributes[key] : "";
      const set = value => p.call("climate", "set_" + key, { entity_id: state.entity_id, [key]: value });
      const toggle = key !== "fan_mode" && options.length === 2 && options.includes("off") && options.includes("on") && current !== "";
      return html`<div class="airflow-row">
        <ha-icon icon=${icon} aria-hidden="true"></ha-icon><span>${label}</span>
        ${toggle ? html`<button type="button" class="airflow-toggle" role="switch" aria-label=${label} aria-checked=${current === "on"}
          @click=${() => set(current === "on" ? "off" : "on")}></button>` : html`
          <select aria-label=${label} @change=${ev => set(ev.currentTarget.value)}>
            ${current === "" ? html`<option value="" disabled .selected=${live(true)}>—</option>` : nothing}
            ${options.map(value => html`<option .value=${value} .selected=${live(value === current)}>${Object.hasOwn(labels, value) ? labels[value] : value}</option>`)}
          </select>`}
      </div>`;
    })}
  </fieldset>`;
}
