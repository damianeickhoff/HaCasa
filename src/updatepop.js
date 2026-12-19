// "A new HaCasa Nova is here": a popup for administrators when HACS (or GitHub) has a newer version. The highlights come
// from the release notes (the first three "- **Title.** text" lines), Install runs update.install on HACS's update entity,
// after that the page reloads to load the new version. Later hides it for a day, Skip this version tells HACS to skip it.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { selfUpdate, REPO } from "./features.js";
import { reloadFresh } from "./fresh.js";

const LATER = "hacasa-nova:update-later", NOTES = new Map();
const store = (k, v) => { try { v === undefined ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } };
const read = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
const plain = s => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim();
const short = (s, n = 115) => s.length > n ? s.slice(0, n).replace(/[\s,;:.]+\S*$/, "") + "…" : s;

/** the first three highlights of release notes in the HaCasa style: "- **Weather warnings.** An official warning …" */
export function highlights(md) {
  const out = [];
  for (const line of String(md || "").split("\n")) {
    const m = line.match(/^\s*[-*]\s+\*\*(.+?)\*\*\s*(.*)$/);
    if (m) out.push({ title: plain(m[1]).replace(/[.:]$/, ""), text: short(plain(m[2])) });
    if (out.length === 3) break;
  }
  return out;
}
/** the highlights of a version, fetched once; null while they are on their way */
function notes(p, u) {
  if (NOTES.has(u.to)) return NOTES.get(u.to);
  NOTES.set(u.to, null);
  const req = u.ent ? p.hass.callWS({ type: "update/release_notes", entity_id: u.ent }).then(r => typeof r === "string" ? r : r?.release_notes || "")
    : fetch(`https://api.github.com/repos/${REPO}/releases/tags/${encodeURIComponent(u.to)}`).then(r => r.ok ? r.json() : null).then(j => j?.body || "");
  req.then(md => NOTES.set(u.to, highlights(md)), () => NOTES.set(u.to, [])).finally(() => p.requestUpdate());
  return null;
}

/** shows the popup once per load when there is a new version (not again for a day after Later) */
export function offerUpdate(p) {
  if (p._updOffered || !p.hass || p.popup || p.settings || p.idle || /[?&]shot\b/.test(location.search)) return;
  const u = selfUpdate(p);
  if (!u) return;
  p._updOffered = true;
  const later = read(LATER);
  if (later?.v === u.to && Date.now() - later.at < 24 * 3600e3) return;
  setTimeout(() => { if (!p.popup && !p.settings && !p.idle) p.openPopup({ type: "update" }); }, 1500);
}

export function updatePopup(p, pop) {
  const u = pop.u || selfUpdate(p);
  if (!u) return nothing;
  const v = String(u.to).replace(/^v/, ""), again = patch => p.openPopup({ ...pop, u, ...patch });
  if (pop.step === "ask") return html`<div class="popup updq"><div class="big">${t("HaCasa Nova {v} installeren?", { v })}</div>
    <div class="sub">${t("HACS downloadt de nieuwe versie. Daarna laadt de pagina opnieuw.")}</div>
    <div class="modes n2"><button @click=${() => again({ step: undefined })}>${t("Annuleren")}</button><button class="on" @click=${async () => {
      again({ step: undefined, busy: true });
      try { await p.hass.callService("update", "install", { entity_id: u.ent }); p.openPopup({ type: "update", u, step: "done" }); }
      catch (e) { p.showToast(e?.message || t("Installeren lukte niet"), 5000); p.openPopup({ type: "update", u }); }
    }}>${t("Installeren")}</button></div></div>`;
  if (pop.step === "done") return html`<div class="popup updq"><div class="big">${t("Nu opnieuw laden?")}</div>
    <div class="sub">${t("HaCasa Nova {v} is geïnstalleerd. De pagina laadt opnieuw om de nieuwe versie te gebruiken.", { v })}</div>
    <div class="modes n2"><button data-close>${t("Annuleren")}</button><button class="on" @click=${() => { p.openPopup({ ...pop, loading: true }); reloadFresh(); }} ?disabled=${!!pop.loading}>${t("Opnieuw laden")}</button></div></div>`;
  const list = notes(p, u), busy = !!pop.busy;
  const later = () => { store(LATER, { v: u.to, at: Date.now() }); p.popup = null; };
  const skip = () => { if (u.ent) p.call("update", "skip", { entity_id: u.ent }); else store("hacasa-nova:update-skip", u.to); p.popup = null; };
  const gear = () => { p.popup = null; p.stab = "about"; p.sopen = true; p.nav(p.pagePath("instellingen")); };
  const from = String(u.from || "").replace(/^v/, ""), go = () => u.ent && u.canInstall ? again({ step: "ask" }) : (window.open(u.url || `https://github.com/${REPO}/releases`, "_blank", "noopener"), p.popup = null);
  return html`<div class="popup updp">
    <h2>${t("Nieuwe versie")}<span class="hb"><button title=${t("Update-instellingen")} aria-label=${t("Update-instellingen")} @click=${gear}><ha-icon icon="mdi:cog-outline"></ha-icon></button><button title=${t("Sluiten")} aria-label=${t("Sluiten")} data-close><ha-icon icon="mdi:close"></ha-icon></button></span></h2>
    <div class="uptop"><span class="upmark"><ha-icon icon="mdi:rocket-launch-outline"></ha-icon></span><div><div class="big">HaCasa Nova <span class="upv">${v}</span></div>
      ${from ? html`<div class="upver"><span>${from}</span><ha-icon icon="mdi:arrow-right"></ha-icon><b>${v}</b></div>` : nothing}</div></div>
    <div class="uplist">${list === null ? html`<div class="upwait">${t("Laden…")}</div>`
      : list.length ? list.map((x, i) => html`<div class="upi"><span class="upn">0${i + 1}</span><div><b>${x.title}</b>${x.text ? html`<p>${x.text}</p>` : nothing}</div></div>`)
      : html`<div class="upwait">${t("Een nieuwe versie met verbeteringen en reparaties.")}</div>`}</div>
    <div class="uplinks">${u.url ? html`<a href=${u.url} target="_blank" rel="noopener">${t("Alle wijzigingen")}<ha-icon icon="mdi:open-in-new"></ha-icon></a>` : html`<span></span>`}
      <button class="upskip" ?disabled=${busy} @click=${skip}>${t("Deze versie overslaan")}</button></div>
    <div class="upnote"><ha-icon icon="mdi:information-outline"></ha-icon>${u.ent ? t("Installeert via HACS. Daarna laadt de pagina opnieuw.") : t("Download de nieuwe versie op GitHub.")}</div>
    <div class="modes n2"><button ?disabled=${busy} @click=${later}>${t("Later")}</button><button class=${busy ? "on upgo busy" : "on upgo"} ?disabled=${busy} @click=${go}>${busy ? html`<ha-icon icon="mdi:loading"></ha-icon>${t("Bezig met installeren…")}` : u.ent && u.canInstall ? t("Installeren") : t("Naar GitHub")}</button></div>
  </div>`;
}

export const updateStyles = `
  .popup.updp{width:min(520px,calc(100vw - 32px))}
  .popup.updp .uptop{display:flex;align-items:center;gap:14px;margin:6px 0 18px}
  .popup.updp .upmark{flex:none;display:grid;place-items:center;width:52px;height:52px;border-radius:16px;background:linear-gradient(135deg,#ff9d7e,#f2694b);color:#fff;box-shadow:0 8px 22px rgba(242,105,75,.35)}
  .popup.updp .upmark ha-icon{--mdc-icon-size:26px}
  .popup.updp .uptop .big{margin:0;line-height:1.15;text-wrap:balance}
  .popup.updp .upv{white-space:nowrap}
  .popup.updp .upver{display:inline-flex;align-items:center;gap:6px;margin-top:6px;font-size:12px;font-weight:600;letter-spacing:.3px;opacity:.75}
  .popup.updp .upver ha-icon{--mdc-icon-size:14px}
  .popup.updp .upver b{color:#ff8f74;font-weight:700}
  .popup.updp .uplist{display:flex;flex-direction:column;border-top:1px solid var(--line)}
  .popup.updp .upi{display:flex;gap:14px;align-items:flex-start;padding:14px 2px;border-bottom:1px solid var(--line)}
  .popup.updp .upn{flex:none;width:24px;padding-top:2px;font-size:12px;font-weight:700;letter-spacing:.5px;color:#ff8f74;font-variant-numeric:tabular-nums}
  .popup.updp .upi b{display:block;font-size:14.5px;font-weight:700;line-height:1.35}
  .popup.updp .upi p{margin:3px 0 0;font-size:13px;line-height:1.45;opacity:.7}
  .popup.updp .upwait{font-size:13.5px;opacity:.7;padding:16px 2px;border-bottom:1px solid var(--line)}
  .popup.updp .uplinks{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:12px 0 0}
  .popup.updp .uplinks a{display:inline-flex;align-items:center;gap:5px;font-size:13px;font-weight:600;color:#ff8f74;text-decoration:none}
  .popup.updp .uplinks a ha-icon{--mdc-icon-size:15px}
  .popup.updp .upskip{padding:6px 0;border:0;background:none;color:inherit;font:inherit;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;opacity:.6;cursor:pointer}
  .popup.updp .upnote{display:flex;align-items:center;gap:8px;margin:14px 0 18px;padding:10px 12px;border-radius:12px;background:rgba(127,127,127,.1);font-size:12.5px;line-height:1.4;opacity:.85}
  .popup.updp .upnote ha-icon{flex:none;--mdc-icon-size:17px;opacity:.7}
  .popup.updp .modes button{display:inline-flex;align-items:center;justify-content:center;gap:8px}
  .popup.updp .upgo.busy{opacity:.75}
  .popup.updp .upgo.busy ha-icon{--mdc-icon-size:17px;animation:spin 1s linear infinite}
  .popup.updq{width:min(400px,calc(100vw - 32px));text-align:center}
  .popup.updq .big{font-size:19px;margin:0 0 6px}
  .popup.updq .sub{margin:0 0 20px}
`;
