// The waste card, in three styles (card setting `show`): "kerb", a street with the bins in it, "bin", one big bin with the
// days to go, and "plain", only text: the day, and the pickups after it. From four in the afternoon on the day before a pickup the card asks for the bin. "It's out" answers that
// for every screen: see the notes below. The dates come from waste.js, the drawings from waste-art.js.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, locale } from "./i18n.js";
import { INK } from "./tokens.js";
import { pressDir, cardCfg, wasteWhen } from "./cards.js";
import { isAdmin, profilesOn } from "./profiles.js";
import { USER_DATA_KEY } from "./settings.js";
import { binColor, kerbArt, bigArt, wasteArtStyles } from "./waste-art.js";

const EVENING = 16;   // from this hour on the day before
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- "It's out" ----------
   One note: { date, out, at }, the pickup day it is about. An admin writes it to Home Assistant's shared store, so every
   screen in the house sees it. Anyone else can only write to their own store: then it counts on the screens they are
   signed in on. The newest of the two notes wins. Other screens look again every minute while it matters. */
const KEY = () => USER_DATA_KEY + "_waste";
let note = null, readAt = 0;
const take = v => { if (v?.date && (!note || (v.at || 0) > note.at)) { note = { date: String(v.date), out: !!v.out, at: v.at || 0 }; return true; } return false; };
async function readNote(p) {
  if (Date.now() - readAt < 55e3 || !p.hass?.callWS) return; readAt = Date.now();
  const get = type => p.hass.callWS({ type, key: KEY() }).then(r => r?.value, () => null);
  const got = await Promise.all([get("frontend/get_user_data"), profilesOn() ? get("frontend/get_system_data") : null]);
  if (got.filter(Boolean).map(take).some(Boolean)) p.requestUpdate();
}
/** has the bin for this pickup been put out? */
export const wasteOut = w => !!(w?.date && note?.out && note.date === w.date);
export async function setWasteOut(p, w, out) {
  const value = { date: w.date, out, at: Date.now() }; note = value; p.requestUpdate();
  try { await p.hass.callWS({ type: isAdmin() && profilesOn() ? "frontend/set_system_data" : "frontend/set_user_data", key: KEY(), value }); }
  catch (e) { console.warn("[hacasa-nova] waste: not saved", e); p.showToast?.(t("Opslaan mislukt")); }
}

/* ---------- the card ---------- */
const names = list => { const l = list.map(w => w.label); try { return new Intl.ListFormat(locale(), { type: "conjunction" }).format(l); } catch { return l.join(", "); } };
/** the pickups of the first day, and the ones after it */
const split = list => { const w = list[0], now = w.days == null ? [w] : list.filter(x => x.days === w.days); return { now, later: list.filter(x => !now.includes(x)) }; };
const laterRows = list => html`<div class="wlater">${list.map(w => html`<span style=${`--b:${binColor(w)}`}><i></i>${w.label} ${wasteWhen(w)}</span>`)}</div>`;

/** tryIt: how it looks at another moment ({ evening, out }) */
export function wasteCard(p, list, tryIt = null) {
  const { now, later } = split(list), w = now[0], show = cardCfg(p, "waste").show, big = show === "bin", plain = show === "plain", d = w.days, near = d === 0 || d === 1;
  if (near && !tryIt) readNote(p);
  const evening = tryIt ? tryIt.evening !== false : new Date().getHours() >= EVENING, out = tryIt ? !!tryIt.out : near && wasteOut(w);
  const mode = d != null && d <= 0 ? "day" : d === 1 && evening ? "eve" : "week", ask = mode === "eve" && !out, label = names(now), many = now.length > 1;
  const isOut = many ? t("{label} staan buiten", { label }) : t("{label} staat buiten", { label });
  const when = d === 0 ? t("Vandaag opgehaald") : d === 1 ? t("Morgen opgehaald") : d > 1 ? t("{day}, over {n} dagen", { day: cap(wasteWhen(w)), n: d }) : cap(wasteWhen(w) || "");
  const btn = ask ? html`<button class="wout" @click=${ev => { ev.stopPropagation(); tryIt ? null : setWasteOut(p, w, true); }}>${many ? t("Ze staan buiten") : t("Staat buiten")}</button>` : nothing;
  const cls = { card: true, waste: true, wkerb: !big && !plain, wbig: big, wplain: plain, ["w" + mode]: true, ink: !plain && mode !== "week", on: plain && (ask || mode === "day"), ask }, open = { tap: () => p.openPopup({ type: "waste" }) };
  if (plain) return html`<div class=${classMap(cls)} ${pressDir(p, open)}>
    <div class="n">${now.slice(0, 4).map(x => html`<i style=${`--b:${binColor(x)}`}></i>`)}<span>${label}</span></div>
    <div class="wnum word">${mode === "eve" && !out ? t("Vanavond") : cap(wasteWhen(w) || "")}</div>
    <div class="s">${ask ? t("naar de stoep") : out ? (many ? t("Ze staan buiten") : t("Staat buiten")) : d === 0 ? t("wordt opgehaald") : d > 1 ? t("over {n} dagen", { n: d }) : ""}</div>
    ${ask ? btn : later.length ? html`<div class="wrows">${later.slice(0, 2).map(x => html`<div><span>${x.label}</span><b>${wasteWhen(x)}</b></div>`)}</div>` : nothing}</div>`;
  if (!big) return html`<div class=${classMap(cls)} ${pressDir(p, open)}><div class="wscene">${kerbArt(now, later, mode, out)}</div>
    <div class="n">${ask ? t("{label} vanavond buiten zetten", { label }) : out ? isOut : label}</div><div class="s">${when}</div>${btn}${mode === "week" ? laterRows(later.slice(0, 2)) : nothing}</div>`;
  const num = mode === "week" && d > 1, word = num ? d : mode === "eve" && !out ? t("Vanavond") : near ? cap(wasteWhen(w)) : cap(wasteWhen(w) || "");
  const under = num ? t("dagen te gaan") : ask ? t("naar de stoep") : out ? (many ? t("Ze staan buiten") : t("Staat buiten")) : d === 0 ? t("wordt opgehaald") : "";
  return html`<div class=${classMap(cls)} style=${`--b:${binColor(w)}`} ${pressDir(p, open)}><div class="wscene">${bigArt(now, mode, !num)}</div>
    <div class="n">${label}</div><div class=${num ? "wnum" : "wnum word"}>${word}</div><div class="s">${under}</div>${btn}${mode === "week" && !many ? laterRows(later.slice(0, 1)) : nothing}</div>`;
}

/** the button in the popup: for who forgot to tap the card, or tapped it too soon */
export function wasteOutItems(p, list) {
  const w = list[0]; if (!w?.date || !(w.days === 0 || w.days === 1)) return null;
  const many = split(list).now.length > 1, out = wasteOut(w);
  return [{ label: many ? t("Ze staan buiten") : t("Staat buiten"), on: out, go: () => setWasteOut(p, w, true) }, { label: t("Nog niet buiten"), on: !out, go: () => setWasteOut(p, w, false) }];
}

export const wasteCardStyles = `
  .card.waste{display:block}
  .card.waste .wscene{position:absolute;inset:0;overflow:hidden;border-radius:inherit}
  .card.waste>:is(.n,.s,.wnum){position:relative}
  .card.waste .n{font-size:calc(20px * var(--hc-title-k,1));font-weight:700;line-height:1.15;letter-spacing:-.02em}
  .card.waste .s{font-size:calc(14px * var(--hc-small-k,1));color:var(--hc-ink-2)}
  .card.waste.wkerb .wscene::before{content:"";position:absolute;inset:71% 0 0;background:rgba(var(--hc-ink-rgb),.09);border-top:4px solid rgba(var(--hc-ink-rgb),.1);box-sizing:border-box}
  .card.waste .wlater{position:absolute;left:var(--cp);bottom:12px;display:grid;gap:1px;font-size:calc(13px * var(--hc-small-k,1));font-weight:600;color:var(--hc-ink-2)}
  .card.waste .wlater span{display:flex;align-items:center;gap:7px;white-space:nowrap}
  .card.waste .wlater i{flex:none;width:9px;height:9px;border-radius:3px;background:var(--b)}
  .card.waste .wout{position:absolute;left:var(--cp);bottom:18px;height:38px;padding:0 16px;border:0;border-radius:999px;background:white;color:#16171a;font:inherit;font-size:14px;font-weight:700;cursor:pointer}   /* literal: a white button on the dark drawing */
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
  .card.waste .wnum.word{margin:16px 0 0;font-size:calc(36px * var(--hc-value-k,1));line-height:1;letter-spacing:-.045em}
  .card.waste.wbig .s{margin-top:8px;font-weight:600}
  .card.waste.wbig .n{-webkit-line-clamp:1}
  .card.waste.wplain .n{display:flex;align-items:center;gap:5px;overflow:visible;font-size:calc(17px * var(--hc-title-k,1));font-weight:600;letter-spacing:0}
  .card.waste.wplain .n i{flex:none;width:10px;height:10px;border-radius:50%;background:var(--b);box-shadow:0 0 0 1.5px rgba(var(--hc-ink-rgb),.25)}
  .card.waste.wplain.on .n i{box-shadow:0 0 0 1.5px var(--hc-ink)}
  .card.waste.wplain .n span{margin-left:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .card.waste.wplain .wnum{margin:11px 0 0;line-height:1.25;font-weight:600;overflow:hidden;text-overflow:ellipsis}
  .card.waste.wplain .s{margin-top:-1px}
  .card.waste.wplain .wrows{position:absolute;left:var(--cp);right:var(--cp);bottom:16px;display:grid;gap:3px;padding-top:9px;border-top:1px solid var(--hc-line);font-size:calc(13px * var(--hc-small-k,1));color:var(--hc-ink-2)}
  .card.waste .wrows div{display:flex;justify-content:space-between;gap:12px;white-space:nowrap}
  .card.waste .wrows span{overflow:hidden;text-overflow:ellipsis}
  .card.waste .wrows b{flex:none;font-weight:600;color:var(--hc-ink)}
  .card.waste.wplain .wout{background:var(--hc-accent);color:var(--hc-on-accent)}
  @media (max-width:900px){
    .card.waste .n{font-size:calc(15px * var(--hc-title-k,1))}
    .card.waste .s{font-size:calc(12px * var(--hc-small-k,1));margin-top:1px}
    .card.waste.wkerb .wscene::before{inset:70% 0 0;border-top-width:3px}
    .card.waste .wlater{display:none}
    .card.waste .wout{left:12px;bottom:11px;height:32px;padding:0 12px;font-size:12px}
    .card.waste .wnum{margin:7px 0 0 -2px;font-size:calc(50px * var(--hc-value-k,1))}
    .card.waste .wnum.word{margin-top:8px;font-size:calc(25px * var(--hc-value-k,1))}
    .card.waste.wbig .s{margin-top:4px}
    .card.waste.wplain .n{font-size:calc(14px * var(--hc-title-k,1))}
    .card.waste.wplain .n i{width:8px;height:8px}
    .card.waste.wplain .wout{left:var(--cp)}
    .card.waste.wplain .wnum{margin-top:4px;font-size:calc(23px * var(--hc-value-k,1))}
    .card.waste.wplain .s{margin-top:-2px}
    .card.waste.wplain .wrows{bottom:10px;padding-top:6px;font-size:calc(12px * var(--hc-small-k,1))}
    .card.waste .wrows div+div{display:none}
    .card.waste.wbig.ask .s{display:none}   /* no room next to the button */
  }
  ${wasteArtStyles}
`;
