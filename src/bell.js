// On a phone the pages have no notification line: what it would say is in the bell at the top instead (topbar.js),
// as rows you can't clear. "Now" holds what is going on (an open door, a bin for tomorrow, an appliance that is done)
// and is what the bell counts; a row goes away when it is solved. The rest (energy, agenda, modes, own lines) is only
// there to read. The same switches decide what shows: page settings of the home page -> notification line. On a room page the
// room's own line comes in between, under the room's name (only what the home part doesn't say already).
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { vpSmall, relTime } from "./util.js";
import { anyIco, inkIco } from "./cards.js";

/** the kinds of messages a notification line knows, for the page settings */
export const TICKER_KINDS = () => ({ home: { update: t("HaCasa-updates"), energy: t("Energie"), waste: t("Afval"), agenda: t("Agenda"), notifications: t("Meldingen"), attention: t("Aandacht"), doors: t("Open deuren"), weather: t("Weer"), modes: t("Modi"), appliances: t("Huishoudapparaten") }, room: { lights: t("Lampen"), doors: t("Open deuren/ramen"), motion: t("Beweging"), media: t("Media"), battery: t("Batterij laag"), appliances: t("Huishoudapparaten") } });

const HIDE_KEY = "hcn:bhide";   // the rows hidden by hand, per device; an id holds the moment it began, so the next time it shows again
const hiddenIds = () => { try { return new Set(JSON.parse(localStorage.getItem(HIDE_KEY) || "[]")); } catch { return new Set(); } };
const homeCfg = p => p.config.pages?.home || {};

/** is the notification line in the bell here? */
export const lineInBell = () => vpSmall();
/** a kind of message that is switched on for the home page's line */
export const kindOn = (p, k) => homeCfg(p).ticker?.[k] !== false;
/** the room page that is open (not the home page, another page or the settings) */
const roomNow = p => !p.page && !p.settings && p.room ? p.room : null;
/** on a phone the bell is there as long as a line has something to say; elsewhere only when it is chosen in the top bar's settings */
export const bellOn = p => !!p.config.topbar?.notifications || (lineInBell() && (Object.keys(TICKER_KINDS().home).some(k => kindOn(p, k)) || !!homeCfg(p).lines?.length || bellItems(p).room.length > 0));

/** { now, info, room, roomName }: the rows of the bell, without the ones hidden on this device. room: the line of the room page that is open */
export function bellItems(p) {
  if (!lineInBell() || !p.home) return { now: [], info: [], room: [] };
  // notifications have their own list below, attention is the button at the bottom
  const all = p.tickerOn("home", p.homeItems(p.home, true)).filter(x => x.k !== "notifications" && x.k !== "attention"), hid = hiddenIds();
  const now = all.filter(x => x.now && !hid.has(x.bid)), r = roomNow(p), said = new Set(all.map(x => (x.title || "") + "|" + x.text));
  const room = r ? p.tickerOn(r.id, p.roomItems(r)).filter(x => !said.has((x.title || "") + "|" + x.text)).map(x => ({ ...x, now: false, room: r.id })) : [];
  return { now: [...now.filter(x => x.k !== "update"), ...now.filter(x => x.k === "update")], info: all.filter(x => !x.now), room, roomName: r?.name };
}
function hide(p, bid) {
  const live = new Set(p.homeItems(p.home, true).map(x => x.bid).filter(Boolean)), ids = [...hiddenIds()].filter(x => live.has(x));
  try { localStorage.setItem(HIDE_KEY, JSON.stringify([...new Set([...ids, bid])])); } catch { /* private mode */ }
  p._bmenu = null; p.requestUpdate();
}
/** this kind of message off, the same as tapping it in the page settings (forgotten lights: in its Dynamic tab). page: home or a room's id */
async function kindOff(p, k, page = "home") {
  const c = p.userConfig?.pages?.[page] || {}, open = p.tdrop; p._bmenu = null;
  await p.savePage(page, k === "forgot" ? { ...c, dyn: { ...(c.dyn || {}), forgot: false } } : { ...c, ticker: { ...(c.ticker || {}), [k]: false } });
  p.tdrop = open; p.showToast(t("Opgeslagen"), 2000, "ok");
}

const row = (p, x, i) => {
  const key = (x.room || "") + x.k + "|" + (x.bid || x.id || i), open = p._bmenu === key, kind = x.k === "forgot" ? t("Vergeten lampen") : TICKER_KINDS()[x.room ? "room" : "home"][x.k];
  const go = x.tap && (() => { p.tdrop = null; x.tap(); });
  const body = html`<span class="bi">${x.uicon ? anyIco(x.uicon) : inkIco(x.icon)}</span><span class="bt"><b>${x.title || x.text}</b>${x.title ? html`<small>${x.text}${x.since ? ` · ${relTime(x.since)}` : ""}</small>` : nothing}</span>`;
  return html`<div class=${open ? "brow open" : "brow"}>${go ? html`<button class="bm" @click=${go}>${body}</button>` : html`<div class="bm">${body}</div>`}
      ${kind ? html`<button class="bo" title=${t("Opties")} aria-label=${`${t("Opties")}: ${x.title || x.text}`} aria-expanded=${open} @click=${() => { p._bmenu = open ? null : key; p.requestUpdate(); }}><ha-icon icon="mdi:dots-horizontal"></ha-icon></button>` : nothing}</div>
    ${open ? html`<div class="bopt">
      ${x.now ? html`<button @click=${() => hide(p, x.bid)}><ha-icon icon="mdi:eye-off-outline"></ha-icon><span>${t("Deze verbergen")}<small>${t("komt terug als het weer gebeurt")}</small></span></button>` : nothing}
      <button @click=${() => kindOff(p, x.k, x.room)}><ha-icon icon="mdi:bell-off-outline"></ha-icon><span>${t("Niet meer tonen: {what}", { what: kind })}<small>${x.room ? (x.k === "forgot" ? t("weer aan te zetten bij deze kamer, onder Dynamisch") : t("weer aan te zetten bij deze kamer, onder Meldingenregel")) : x.k === "forgot" ? t("weer aan te zetten bij de startpagina, onder Dynamisch") : t("weer aan te zetten bij de startpagina, onder Meldingenregel")}</small></span></button></div>` : nothing}`;
};
export const bellRows = (p, { now, info, room = [], roomName }) => html`${[[t("Nu"), now], [roomName, room], [t("Goed om te weten"), info]].map(([title, list]) => list.length ? html`<h4>${title}</h4><div class="brows">${list.map((x, i) => row(p, x, i))}</div>` : nothing)}`;

export const bellStyles = `
  .tdrop h4{display:flex;align-items:center;margin:6px 6px 1px;font-size:12px;font-weight:700;color:var(--fg-2)}
  .tdrop h4 .tdact{margin-left:auto;display:flex;gap:4px}
  .tdrop h4 .lnk{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:999px;background:none;color:var(--hc-ink);font:inherit;cursor:pointer;padding:6px 8px}
  .tdrop h4 .lnk ha-icon{--mdc-icon-size:16px}
  .brows{flex:none;border-radius:var(--hc-radius-lg);background:var(--hc-fill-1);overflow:hidden}
  .brow{display:flex;align-items:center}
  .brow:not(:first-child){border-top:1px solid var(--line)}
  .brow .bm{all:unset;box-sizing:border-box;flex:1;min-width:0;min-height:54px;padding:8px 0 8px 12px;display:flex;align-items:center;gap:12px}
  .brow button.bm{cursor:pointer}
  .brow button.bm:focus-visible,.brow .bo:focus-visible,.bopt button:focus-visible{outline:2px solid var(--hc-ink);outline-offset:-2px}
  .brow .bi{flex:none;display:grid;place-items:center;width:22px;height:22px}
  .brow .bi ha-icon{--mdc-icon-size:21px;width:21px;height:21px}
  .brow .bt{min-width:0;display:flex;flex-direction:column;gap:2px}
  .brow .bt b{font-size:14px;line-height:1.3;font-weight:700;overflow-wrap:anywhere}
  .brow .bt small{font-size:12px;line-height:1.35;color:var(--fg-2)}
  .brow .bo{flex:none;width:44px;height:44px;border:0;background:none;color:var(--fg-2);display:grid;place-items:center;cursor:pointer;padding:0}
  .brow .bo ha-icon{--mdc-icon-size:20px}
  .bopt{padding-bottom:6px}
  .bopt button{width:100%;min-height:50px;display:flex;align-items:center;gap:12px;padding:6px 12px;border:0;background:none;color:var(--hc-ink);font:inherit;font-size:14px;font-weight:600;line-height:1.3;text-align:left;cursor:pointer}
  .bopt ha-icon{--mdc-icon-size:21px;flex:none;width:22px}
  .bopt small{display:block;margin-top:2px;font-size:12px;font-weight:500;color:var(--fg-2)}
  .tdfoot .n{font-size:14px;font-weight:700;flex:none}
`;
