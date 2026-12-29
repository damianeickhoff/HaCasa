// The waste card in kerb, bin and text-only styles.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "./i18n.js";
import { INK } from "./tokens.js";
import { pressDir, cardCfg, wasteWhen } from "./cards.js";
import { pickupNear, setWasteStatus, WASTE_EVENING, wasteBusy, wasteEntries, wasteStatus } from "./waste-status.js";
import { binColor, kerbArt, bigArt, wasteArtStyles } from "./waste-art.js";

const statusLabel = status => status === "in" ? t("Binnengezet")
  : status === "out" ? t("Buitengezet") : t("Nog buitenzetten");

const pickupDot = w => html`<i class="wdot" style=${`--b:${binColor(w)}`}></i>`;

function nearRows(p, rows, preview) {
  return [0, 1].map(day => {
    const pickups = rows.filter(w => w.days === day);
    if (!pickups.length) return nothing;
    return html`<section class="wgroup"><b>${day === 0 ? t("Vandaag") : t("Morgen")}</b>
      ${pickups.map(w => {
        const status = preview ? (preview.out ? "out" : "pending") : wasteStatus(p, w);
        return html`<div class="wentry">${pickupDot(w)}<span>${w.label}</span>
          <small>${status === "pending" && day === 1 && (preview ? preview.evening !== false : new Date().getHours() >= WASTE_EVENING)
            ? t("Vanavond buitenzetten") : statusLabel(status)}</small></div>`;
      })}</section>`;
  });
}

export function wasteCard(p, list, preview = null) {
  const available = preview ? list : wasteEntries(p, list).filter(w => wasteStatus(p, w) !== "in");
  const near = available.filter(pickupNear);
  const first = available[0];
  const open = { tap: () => p.openPopup({ type: "waste" }) };
  if (!first) return html`<div class="card waste" ${pressDir(p, open)}>
    <div class="n">${t("Afval")}</div><div class="s">${t("Geen openstaande ophaaldagen")}</div></div>`;

  const show = cardCfg(p, "waste").show;
  const plain = show === "plain", big = show === "bin";
  const firstDay = available.filter(w => w === first || (first.days != null && w.days === first.days));
  const later = available.filter(w => !firstDay.includes(w));
  const evening = preview ? preview.evening !== false : new Date().getHours() >= WASTE_EVENING;
  const mode = first.days === 0 ? "day" : first.days === 1 && evening ? "eve" : "week";
  const out = preview ? !!preview.out : firstDay.every(w => wasteStatus(p, w) === "out");
  const cls = { card: true, waste: true, wkerb: !plain && !big, wbig: big, wplain: plain,
    ["w" + mode]: true, ink: !plain && mode !== "week", wnear: near.length > 0 };
  const art = plain ? nothing : html`<div class="wscene">${big ? bigArt(firstDay, mode, !!near.length) : kerbArt(firstDay, later, mode, out)}</div>`;
  return html`<div class=${classMap(cls)} style=${`--b:${binColor(first)}`} ${pressDir(p, open)}>
    ${art}
    ${near.length ? html`<div class="wgroups">${nearRows(p, near, preview)}</div>`
      : html`<div class="n">${firstDay.map(w => w.label).join(", ")}</div>
        ${big && first.days > 1 ? html`<div class="wnum">${first.days}</div><div class="s">${t("dagen te gaan")}</div>`
          : html`<div class="s">${wasteWhen(first)}</div>`}
        ${later.length ? html`<div class="wupcoming">${later.slice(0, 2).map(w => html`<div class="wentry">${pickupDot(w)}<span>${w.label}</span><small>${wasteWhen(w)}</small></div>`)}</div>` : nothing}`}
  </div>`;
}

export function wastePickupControls(p, entries) {
  return entries.filter(pickupNear).map(w => {
    const status = wasteStatus(p, w), busy = wasteBusy(p, w);
    const button = (label, next) => html`<button type="button" class="mode" ?disabled=${busy}
      @click=${() => setWasteStatus(p, w, next)}>${label}</button>`;
    return html`<div class="wpickup">
      <div class="wentry">${pickupDot(w)}<strong>${w.label}</strong><small>${wasteWhen(w)}</small></div>
      <div class="wpickup-actions"><span>${statusLabel(status)}</span>
        ${status === "pending" ? button(t("Staat buiten"), "out")
          : status === "in" ? button(t("Ongedaan maken"), "out")
          : html`${w.days === 0 ? button(t("Weer binnengezet"), "in") : nothing}${button(t("Nog niet buiten"), "pending")}`}
      </div>
    </div>`;
  });
}

export const wasteCardStyles = `
  .card.waste{display:block}
  .card.waste .wscene{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
  .card.waste>:is(.n,.s,.wnum){position:relative}
  .card.waste .n{font-size:calc(20px * var(--hc-title-k,1));font-weight:700;line-height:1.15;letter-spacing:-.02em}
  .card.waste .s{font-size:calc(14px * var(--hc-small-k,1));color:var(--hc-ink-2)}
  .card.waste.wkerb .wscene::before{content:"";position:absolute;inset:71% 0 0;background:rgba(var(--hc-ink-rgb),.09);border-top:4px solid rgba(var(--hc-ink-rgb),.1);box-sizing:border-box}
  .card.waste.ink{--hc-ink-rgb:255,255,255;--icof:none;${INK}color:var(--hc-ink);border-color:transparent}   /* literal: white text on the dark drawing, in every theme */
  .card.waste.ink .s{color:rgba(255,255,255,.86)}   /* literal: the same */
  .card.waste.wkerb.weve{background:linear-gradient(#1a2342,#46548a) border-box}   /* literal: the evening sky */
  .card.waste.wkerb.weve .wscene::before{background:#27315a;border-color:#5a69a3}   /* literal: the street in the evening */
  .card.waste.weve .wart .far{fill:#2a3560}   /* literal: the house in the evening */
  .card.waste.wkerb.wday{background:linear-gradient(#a9402c,#f2a566) border-box}   /* literal: the morning sky */
  .card.waste.wkerb.wday .wscene::before{background:#b9836a;border-color:#f3c6a0}   /* literal: the street in the morning */
  .card.waste.wday .wart .far{fill:#8f3a2c;opacity:.55}   /* literal: the house in the morning */
  .card.waste.wbig.ink{background:linear-gradient(color-mix(in srgb,var(--b) 63%,black) 0 0) border-box}
  .card.waste.wbig.ink .wart .slant{opacity:.55}
  .card.waste .wnum{margin:12px 0 0 -3px;font-size:calc(80px * var(--hc-value-k,1));font-weight:700;line-height:.86;letter-spacing:-.07em;color:var(--hc-ink);white-space:nowrap}
  .card.waste.wbig .s{margin-top:8px;font-weight:600}
  .card.waste.wbig .n{-webkit-line-clamp:1}
  .card.waste.wplain .n{display:flex;align-items:center;gap:5px;overflow:visible;font-size:calc(17px * var(--hc-title-k,1));font-weight:600;letter-spacing:0}
  .card.waste.wplain .wnum{margin:11px 0 0;line-height:1.25;font-weight:600;overflow:hidden;text-overflow:ellipsis}
  .card.waste.wplain .s{margin-top:-1px}
  @media (max-width:900px){
    .card.waste .n{font-size:calc(15px * var(--hc-title-k,1))}
    .card.waste .s{font-size:calc(12px * var(--hc-small-k,1));margin-top:1px}
    .card.waste.wkerb .wscene::before{inset:70% 0 0;border-top-width:3px}
    .card.waste .wnum{margin:7px 0 0 -2px;font-size:calc(50px * var(--hc-value-k,1))}
    .card.waste.wbig .s{margin-top:4px}
    .card.waste.wplain .n{font-size:calc(14px * var(--hc-title-k,1))}
    .card.waste.wplain .wnum{margin-top:4px;font-size:calc(23px * var(--hc-value-k,1))}
    .card.waste.wplain .s{margin-top:-2px}
  }
  .card.waste .wgroups,.card.waste .wupcoming{position:relative;display:grid;gap:6px}
  .card.waste.wnear .wgroups{max-height:100%;overflow:auto;align-content:start}
  .card.waste.wnear:not(.wplain) .wscene{opacity:.42}
  .card.waste .wupcoming{margin-top:8px}
  .wgroup{display:grid;gap:3px;min-width:0}
  .wgroup>b{font-size:13px;font-weight:700}
  .wentry{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px}
  .wentry>span,.wentry>strong{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .wentry small{flex:none;font-size:11px;color:var(--hc-ink-2)}
  .card.waste.ink .wentry small{color:inherit}
  .wdot{flex:none;width:9px;height:9px;border-radius:3px;background:var(--b)}
  .wpickup{padding:10px 0;border-bottom:1px solid var(--hc-line)}
  .wpickup-actions{margin-top:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px}
  .wpickup-actions span{margin-inline-end:auto;color:var(--hc-ink-2)}
  .wpickup-actions button{border:1px solid var(--hc-line);border-radius:var(--r-sm);padding:5px 8px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;cursor:pointer}
  .wpickup-actions button:disabled{opacity:.55;cursor:default}
  ${wasteArtStyles}
`;
