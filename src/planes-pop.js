// The planes overview: what is overhead now, seen from above with the home in the middle (north is up), the plane you
// picked with its route, and the list. Opened by a tap on a plane in the live landscape, or on the planes card.
import { html, svg, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, tn } from "./i18n.js";
import { unavailable } from "./util.js";
import { dot } from "./cards.js";
import { planesCfg, planesList, planesSensor, distText, RANGES } from "./planes.js";
import { planeMark, routeLine, planesHint, lastText } from "./planes-card.js";

const RAD = Math.PI / 180, C = 100, Q = 94;   // the radar: a 200 x 200 drawing, its circle 94 wide
/** while it is open the planes move: drawn again every second */
function keepMoving(p) { if (!p._planesT) p._planesT = setInterval(() => { if (p.popup?.type === "planes" && p.isConnected) p.requestUpdate(); else { clearInterval(p._planesT); p._planesT = null; } }, 1000); }

/** pop: { sel: a plane, range, tab: "radar" (phones: list or radar) } */
export function planesPopup(p, pop, wrap) {
  keepMoving(p);
  const range = pop.range || planesCfg(p).range, list = planesList(p, range), near = list[0], x = list.find(y => y.id === pop.sel) || near, set = patch => p.openPopup({ ...pop, ...patch }), off = unavailable(planesSensor(p)), hint = planesHint(p);
  const big = near ? tn(list.length, "{n} vliegtuig in de lucht", "{n} vliegtuigen in de lucht") : off ? t("Geen gegevens") : t("Niets in de lucht");
  const sub = near ? html`${t("Binnen {d}", { d: distText(p, range) })}${dot()}${t("{no} is het dichtst bij, {d} naar het {dir}", { no: near.no, d: near.dist, dir: near.dir })}` : off ? t("de sensor van Flightradar24 is niet bereikbaar") : lastText(p);
  return wrap(t("Vliegtuigen"), big, sub, html`
    ${hint ? html`<div class="hcp-hint"><ha-icon icon="mdi:information-outline"></ha-icon><span>${hint}</span></div>` : nothing}
    <div class=${"hcp-tabs seg" + (x ? "" : " none")}>${[["list", t("Lijst")], ["radar", t("Radar")]].map(([v, l]) => html`<button class=${(pop.tab || "list") === v ? "on" : ""} aria-pressed=${(pop.tab || "list") === v} @click=${() => set({ tab: v })}>${l}</button>`)}</div>
    <div class=${"hcp-over " + (x ? pop.tab || "list" : "radar none")}>
      <div class="hcp-left">${radar(list, x, range, id => set({ sel: id }))}
        <div class="seg">${RANGES.map(r => html`<button class=${r === range ? "on" : ""} aria-pressed=${r === range} @click=${() => set({ range: r })}>${distText(p, r)}</button>`)}</div></div>
      <div class="hcp-right">${x ? detail(x) : nothing}
        ${list.length > 1 ? html`<div class="hcp-rows">${list.map(r => html`<button class=${r.id === x.id ? "on" : ""} aria-pressed=${r.id === x.id} @click=${() => set({ sel: r.id })}>${planeMark(r.trk)}<b>${r.no}</b><span>${r.route}</span><em>${r.dist} <small>${r.short}</small></em></button>`)}</div>` : nothing}</div>
    </div>`, "wide planesp");
}

function detail(x) {
  const fact = (a, b) => html`<div><span>${a}</span><b>${b}</b></div>`;
  return html`<div class="hcp-detail">
    <div class="hcp-who"><div><b>${[x.airline, x.no].filter(Boolean).join(" ")}</b><span>${x.type}${x.type && x.reg ? dot() : nothing}${x.reg}</span></div>${x.lands ? html`<em>${t("landt over {t}", { t: x.lands })}</em>` : nothing}</div>
    ${x.from && x.to ? html`${routeLine(x)}<div class="hcp-cities"><span>${x.from.city}</span><span>${x.to.city}</span></div>` : html`<div class="hcp-cities"><span>${x.from || x.to ? x.route : t("Route onbekend")}</span></div>`}
    <div class="hcp-facts">${fact(t("Hoogte"), x.alt)}${fact(t("Snelheid"), x.speed)}${fact(t("Afstand"), `${x.dist} ${x.short}`)}</div>
    <div class="hcp-look"><ha-icon icon="mdi:eye-outline"></ha-icon>${x.look}</div></div>`;
}

function radar(list, sel, range, pick) {
  const k = Q / range, at = x => [C + x.e * k, C - x.n * k], names = [];
  const [sx, sy] = sel ? at(sel) : [0, 0], dx = sel ? Math.sin(sel.trk * RAD) * 2 * Q : 0, dy = sel ? -Math.cos(sel.trk * RAD) * 2 * Q : 0;
  return html`<div class="hcp-radar"><svg viewBox="0 0 200 200" aria-hidden="true">
      <clipPath id="hcp-clip"><circle cx="100" cy="100" r="94"></circle></clipPath>
      <circle class="sea" cx="100" cy="100" r="94"></circle>
      ${[1, 2 / 3, 1 / 3].map(r => svg`<circle class="ring" cx="100" cy="100" r=${(Q * r).toFixed(1)}></circle>`)}
      ${sel ? svg`<g clip-path="url(#hcp-clip)"><line class="track" x1=${sx - dx} y1=${sy - dy} x2=${sx} y2=${sy}></line><line class="track next" x1=${sx} y1=${sy} x2=${sx + dx} y2=${sy + dy}></line></g>` : nothing}</svg>
    <span class="hcp-n">${t("N")}</span><span class="hcp-home"><ha-icon icon="mdi:home-variant"></ha-icon></span>
    ${[...(sel ? [sel] : []), ...list.filter(x => x !== sel)].map(x => { const [cx, cy] = at(x), free = !names.some(q => Math.abs(q[0] - cx) < 28 && Math.abs(q[1] - cy) < 10); if (free) names.push([cx, cy]); return html`<button class=${classMap({ on: x.id === sel?.id })} style=${`left:${(cx / 2).toFixed(2)}%;top:${(cy / 2).toFixed(2)}%`} aria-label=${`${x.no}, ${x.route}, ${x.dist}`} @click=${() => pick(x.id)}>${planeMark(x.trk)}${free ? html`<span>${x.no}</span>` : nothing}</button>`; })}</div>`;   // two close together: only one of them has its number beside it
}

export const planesPopStyles = `
  .popup .hcp-over{display:grid;grid-template-columns:380px minmax(0,1fr);gap:30px}
  .hcp-left{display:flex;flex-direction:column;align-items:center;gap:14px;min-width:0}
  .hcp-radar{position:relative;width:100%;max-width:380px;aspect-ratio:1}
  .hcp-radar svg:not(.hcp-mark){position:absolute;inset:0;width:100%;height:100%;display:block}
  .hcp-radar .sea{fill:var(--hc-fill-1)}
  .hcp-radar .ring{fill:none;stroke:var(--hc-line);stroke-width:.8}
  .hcp-radar .track{stroke:var(--hc-ui-accent);stroke-width:1.1}
  .hcp-radar .track.next{stroke-dasharray:1 3.4;stroke-linecap:round}
  .hcp-n{position:absolute;left:50%;top:5%;transform:translateX(-50%);font-size:12px;font-weight:700;color:var(--hc-ink-3)}
  .hcp-home{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;display:grid;place-items:center;background:var(--hc-ink);color:var(--hc-ink-inverse)}
  .hcp-home ha-icon{--mdc-icon-size:16px}
  .hcp-radar button{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;padding:0;border:0;background:none;color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;transition:left 1s linear,top 1s linear}
  .hcp-radar button .hcp-mark{font-size:22px}
  .hcp-radar button span{position:absolute;left:50%;top:34px;transform:translateX(-50%);font-size:12px;font-weight:600;white-space:nowrap;color:var(--hc-ink-2)}
  .hcp-radar button.on{z-index:1;color:var(--hc-ui-accent)}
  .hcp-radar button.on span{color:inherit;font-weight:700}
  .popup .hcp-left .seg button,.popup .hcp-tabs button{height:44px;justify-content:center}
  .hcp-right{display:flex;flex-direction:column;gap:12px;min-width:0}
  .hcp-detail{display:flex;flex-direction:column;gap:14px;padding:18px;border-radius:var(--hc-radius-md);background:var(--hc-fill-1);border:1px solid var(--hc-line-soft)}
  .hcp-who{display:flex;align-items:center;justify-content:space-between;gap:12px}
  .hcp-who>div{min-width:0}
  .hcp-who b{display:block;font-size:18px;font-weight:700;letter-spacing:-.3px}
  .hcp-who span{display:block;margin-top:2px;font-size:13px;font-weight:500;color:var(--hc-ink-2)}
  .hcp-who em{flex:none;font-style:normal;padding:6px 11px;border-radius:999px;background:var(--hc-fill-3);font-size:12px;font-weight:700}
  .hcp-detail .hcp-line{font-size:34px}
  .hcp-detail .hcp-way{color:var(--hc-ui-accent)}
  .hcp-cities{display:flex;justify-content:space-between;gap:12px;margin-top:-6px;font-size:13px;font-weight:600;color:var(--hc-ink-2)}
  .hcp-cities span+span{text-align:right}
  .hcp-facts{display:flex;gap:14px;padding-top:14px;border-top:1px solid var(--hc-line)}
  .hcp-facts div{flex:1;min-width:0}
  .hcp-facts span{display:block;font-size:12px;font-weight:600;color:var(--hc-ink-3)}
  .hcp-facts b{display:block;margin-top:2px;font-size:16px;font-weight:700;letter-spacing:-.2px;white-space:nowrap}
  .hcp-look{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--hc-ink-2)}
  .hcp-look .hcp-mark{font-size:18px}
  .hcp-look ha-icon{--mdc-icon-size:18px;flex:none}
  .hcp-rows{display:flex;flex-direction:column;gap:2px;max-height:clamp(138px,calc(80vh - 460px),232px);overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--hc-line-on) transparent}
  .hcp-rows button{flex:none;display:grid;grid-template-columns:20px minmax(58px,max-content) minmax(0,1fr) auto;align-items:center;column-gap:12px;width:100%;height:44px;padding:0 12px;border:1px solid transparent;border-radius:var(--hc-radius-md);background:none;color:var(--hc-ink);font-size:14px;text-align:left;cursor:pointer}
  .hcp-rows button.on{background:var(--hc-fill-2);border-color:var(--hc-line)}
  .hcp-rows .hcp-mark{font-size:18px}
  .hcp-rows b{font-weight:700}
  .hcp-rows span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--hc-ink-2)}
  .hcp-rows em{font-style:normal;font-size:13px;font-weight:600;white-space:nowrap}
  .hcp-rows small{font-size:inherit;color:var(--hc-ink-3)}
  @media (hover:hover){.hcp-rows button:not(.on):hover{background:var(--hc-fill-1)}}
  .hcp-tabs{display:none}
  .popup .hcp-over.none{grid-template-columns:minmax(0,1fr)}
  .hcp-over.none .hcp-right,.popup .hcp-tabs.none{display:none}
  @media (max-width:900px){
    .popup .hcp-over{display:flex;flex-direction:column;gap:14px}
    .popup .hcp-tabs{display:flex;margin-bottom:14px}
    .popup .hcp-tabs button{flex:1}
    .hcp-over.list .hcp-left,.hcp-over.radar .hcp-rows{display:none}
    .hcp-rows{max-height:none}
    .hcp-detail .hcp-line{font-size:28px}
    .hcp-detail{padding:14px}
  }
`;
