// Quick actions, doorbell/motion camera pop-up, pending updates and per-room light presets.
import { t, locale } from "./i18n.js";
import { html, nothing } from "lit";
import { SUFFIX, VERSION, domain, isOn, unavailable, can, MEDIA, quiet } from "./util.js";
import { pressDir, anyIco } from "./cards.js";

/* ---------- quick actions (home view) ---------- */
export const QUICK_TYPES = () => ({ scene: t("Scène"), script: t("Script"), entity: t("Schakelen"), lights_off: t("Alle lampen uit"), media_off: t("Media uit") });
const QUICK_ICON = { scene: "mdi:palette-outline", script: "mdi:script-text-outline", entity: "mdi:toggle-switch-outline", lights_off: "mdi:lightbulb-off-outline", media_off: "mdi:stop-circle-outline" };
export const QUICK_DOMAINS = ["light", "switch", "input_boolean", "fan", "media_player", "cover", "lock", "automation"];

export function runQuick(p, q) {
  const go = () => {
    if (q.type === "scene") return p.call("scene", "turn_on", { entity_id: q.entity });
    if (q.type === "script") return p.call("script", "turn_on", { entity_id: q.entity });
    if (q.type === "entity") return p.call("homeassistant", "toggle", { entity_id: q.entity });
    if (q.type === "lights_off") { const ids = p.home.lightsOn.map(e => e.id); return ids.length ? p.call("light", "turn_off", { entity_id: ids }) : p.showToast(t("Alle lampen zijn al uit")); }
    if (q.type === "media_off") { return mediaOff(p); }
  };
  if (q.confirm) p.openPopup({ type: "confirm", title: t("Snelle actie"), big: q.label, sub: t("Weet je het zeker?"), okLabel: t("Ja"), ok: go });
  else go();
}
/** switch every player off. Home Assistant refuses a call as a whole when one of its entities can't do it, so a player without
 *  an off switch (Sonos, a cast speaker) is left out, and stopped when it plays */
function mediaOff(p) {
  const on = Object.values(p.hass.states).filter(s => domain(s.entity_id) === "media_player" && !["off", "standby", "unavailable", "unknown"].includes(s.state));
  const off = on.filter(s => can(s, MEDIA.off)).map(s => s.entity_id), rest = on.filter(s => !can(s, MEDIA.off) && ["playing", "buffering"].includes(s.state));
  if (!off.length && !rest.length) return p.showToast(t("Er speelt niets"));
  return Promise.allSettled([...(off.length ? [p.call("media_player", "turn_off", { entity_id: off })] : []), ...rest.map(s => quiet(p, s))]);
}
const quickOn = (p, q) => q.type === "entity" ? isOn(p.hass.states[q.entity]) : q.type === "lights_off" ? false : q.type === "media_off" ? false : false;
export function quickRow(p) {
  const list = (p.config.home?.quick || []).filter(q => q.label && (q.type === "lights_off" || q.type === "media_off" || q.entity));
  if (!list.length) return nothing;
  return html`<div class="quick">${list.map(q => html`<button class=${quickOn(p, q) ? "on" : ""} @click=${() => runQuick(p, q)}>${anyIco(q.icon || QUICK_ICON[q.type] || "mdi:flash-outline")}<span>${q.label}</span></button>`)}</div>`;
}

/* ---------- doorbell / motion: open the camera when a trigger fires ---------- */
export function watchTriggers(p) {
  const cfg = p.config.home?.doorbell;
  if (!cfg?.triggers?.length || !cfg.camera) { p._trigPrev = null; return; }
  const prev = p._trigPrev, cur = {}; let fired = null;
  for (const id of cfg.triggers) {
    const s = p.hass.states[id];
    if (!s || s.state === "unavailable") { if (prev?.[id] !== undefined) cur[id] = prev[id]; continue; }   // offline: not a ring, and neither is coming back
    cur[id] = domain(id) === "event" ? s.state : isOn(s);           // event entities: the state is the time of the last event
    if (prev && prev[id] !== undefined && cur[id] !== prev[id] && (domain(id) === "event" ? s.state !== "unknown" : cur[id])) fired = s;
  }
  p._trigPrev = cur;
  if (!fired) return;
  const cam = p.hass.states[cfg.camera]; if (!cam) return;
  p.wake();
  p.openPopup({ type: "camera", s: cam, auto: true, by: fired.attributes.friendly_name || fired.entity_id });
  clearTimeout(p._autoT);
  p._autoT = setTimeout(() => { if (p.popup?.auto) p.popup = null; }, (cfg.seconds || 30) * 1000);
}
/** candidates for the trigger chips: doorbell-like binary sensors and event entities */
export const triggerCandidates = hass => Object.values(hass.states).filter(s => (domain(s.entity_id) === "binary_sensor" && ["occupancy", "motion", "sound", "vibration", "door", "opening", undefined].includes(s.attributes.device_class)) || domain(s.entity_id) === "event")
  .sort((a, b) => (a.attributes.friendly_name || a.entity_id).localeCompare(b.attributes.friendly_name || b.entity_id, locale()));

/* ---------- pending updates ---------- */
export function pendingUpdates(hass) {
  return Object.values(hass.states)
    .filter(s => domain(s.entity_id) === "update" && s.state === "on" && !(s.attributes.skipped_version && s.attributes.skipped_version === s.attributes.latest_version))
    .map(s => ({ s, id: s.entity_id, title: s.attributes.title || (s.attributes.friendly_name || s.entity_id).replace(/ update$/i, ""), kind: s.attributes.device_class === "firmware" ? t("Firmware") : t("Software"),
      from: s.attributes.installed_version, to: s.attributes.latest_version, busy: !!s.attributes.in_progress, canInstall: (s.attributes.supported_features & 1) === 1, summary: s.attributes.release_summary }))
    .sort((a, b) => a.title.localeCompare(b.title, locale()));
}
export function installUpdate(p, u) {
  if (!u.canInstall || !p.hass.user?.is_admin) return p.moreInfo(u.id);   // update.install is refused for non-admins (#144): show HA's dialog instead
  p.openPopup({ type: "confirm", title: t("Update installeren"), big: u.title, sub: `${u.from || "?"} → ${u.to || "?"}${u.summary ? " · " + u.summary.replace(/\s+/g, " ").slice(0, 160) : ""}`, okLabel: t("Installeren"), ok: () => p.call("update", "install", { entity_id: u.id }) });
}

/* ---------- light presets per room (saved light states, stored with the user settings) ---------- */
export const roomPresets = (p, r) => (p.config.presets || {})[r.id] || [];
export function snapshot(p, r) {
  const st = {};
  for (const e of r.ents.lights) {
    const s = p.hass.states[e.id]; if (!s || unavailable(s)) continue;
    const a = s.attributes;
    st[e.id] = !isOn(s) ? { on: false } : { on: true,
      ...(a.brightness != null && { brightness: a.brightness }),
      ...(a.color_mode === "color_temp" && a.color_temp_kelvin && { color_temp_kelvin: a.color_temp_kelvin }),
      ...(["hs", "rgb", "xy", "rgbw", "rgbww"].includes(a.color_mode) && a.hs_color && { hs_color: a.hs_color }) };
  }
  return st;
}
export function applyPreset(p, pr) {
  const off = Object.entries(pr.states).filter(([, v]) => !v.on).map(([id]) => id);
  if (off.length) p.call("light", "turn_off", { entity_id: off });
  for (const [id, v] of Object.entries(pr.states)) if (v.on) { const { on, ...data } = v; p.call("light", "turn_on", { entity_id: id, ...data }); }
}
/** true when every light in the preset is currently on/off as the preset says (brightness/colour not compared) */
export const presetMatches = (p, pr) => { const ids = Object.keys(pr.states); return ids.length > 0 && ids.every(id => { const s = p.hass.states[id]; return s && isOn(s) === !!pr.states[id].on; }); };
export function presetCard(p, r) {
  const list = roomPresets(p, r);
  return html`<div class="card scenes presets" ${pressDir(p, { tap: () => p.openPopup({ type: "presets", roomId: r.id }) })}>
    <div class="n">${t("Lichtscènes")}</div>
    <div class="s">${list.map(pr => html`<button class=${presetMatches(p, pr) ? "on" : ""} title=${pr.name} @click=${ev => { ev.stopPropagation(); applyPreset(p, pr); }}>${anyIco(pr.icon || "mdi:lightbulb-group-outline")}</button>`)}
      <button class="add" title=${t("Huidige stand opslaan")} @click=${ev => { ev.stopPropagation(); p.openPopup({ type: "presets", roomId: r.id, form: true }); }}><ha-icon icon="mdi:plus"></ha-icon></button></div>
  </div>`;
}

export const featureStyles = `
  .offline{position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:80;display:flex;align-items:center;gap:8px;padding:10px 18px;border-radius:999px;background:color-mix(in srgb, var(--hc-alert) 95%, transparent);color:var(--hc-ink);font-size:12px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;box-shadow:0 10px 30px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)));animation:fadeIn .3s ease-out both}
  .offline ha-icon{--mdc-icon-size:18px}
  /* desktop only: the hero is centred with a transform there; on phones it is static, and :has() would out-rank the phone rule (#169) */
  @media (min-width:901px){
    .title:has(.quick){transform:translateY(-56%)}
    @media (max-height:620px){ .title:has(.quick){transform:translateY(-64%)} .quick{margin-top:10px} }
  }
  .quick{display:flex;flex-wrap:wrap;gap:8px;margin:18px 0 0;max-width:640px}
  .quick button{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 12px;border:0;border-radius:999px;background:var(--hc-fill-5);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .quick button:active{background:var(--hc-fill-7)}
  .quick button.on{background:var(--hc-fill-8)}
  .quick button ha-icon{--mdc-icon-size:18px}
  .card.presets .s button.add{background:var(--hc-fill-1);box-shadow:inset 0 0 0 1px var(--hc-fill-7)}
  .popup .fc.hours{display:flex;overflow-x:auto;scrollbar-width:none}
  .popup .fc.hours>div{flex:1 0 60px}
  .popup .fc div img.ico{width:24px;height:24px;margin:6px auto;display:block}
  .popup .fc div.today{background:var(--hc-fill-6)}
  .popup .confirm-text{white-space:pre-line}
  .popup li img.avatar{width:34px;height:34px;border-radius:50%;object-fit:cover;margin-left:-2px}
  .popup .form.lines .lrow{display:grid;grid-template-columns:150px 1fr max-content;gap:6px;margin-top:4px}
  .popup .form.lines .lrow button,.popup .form.lines .addline{border:0;border-radius:var(--r-sm);background:var(--hc-fill-5);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;padding:9px 12px;cursor:pointer}
  .popup .form.lines .addline{margin-top:6px}
  .popup .plist li{grid-template-columns:30px 1fr max-content;padding:10px 12px 10px 16px;font-size:14px}
  .popup .plist li.off{opacity:.45}
  .popup .plist li.pempty{grid-template-columns:1fr;color:var(--fg-3)}   /* one line of text, not the grip column */
  .popup .plist li .btns{display:flex;gap:4px}
  .popup .plist li .btns button{width:32px;height:32px;padding:0;border:0;border-radius:50%;background:var(--hc-fill-5);color:var(--hc-ink);font:inherit;font-weight:700;cursor:pointer;display:grid;place-items:center}
  .popup .plist li .btns button:disabled{opacity:.3;cursor:default}
  .popup .plist li .btns button ha-icon{--mdc-icon-size:18px}
  .popup .plist li .grip{display:grid;place-items:center;width:30px;height:34px;margin:-4px 0;cursor:grab;touch-action:none;color:var(--fg-3);user-select:none}
  .popup .plist li .grip ha-icon{--mdc-icon-size:22px}
  .popup .plist li.drag{background:var(--hc-fill-6);border-color:var(--line-on);box-shadow:0 8px 24px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)));opacity:1}
  .popup .plist li.drag .grip{cursor:grabbing;color:var(--hc-ink)}
  .popup .plist li .pt{display:flex;align-items:center;gap:12px;min-width:0;cursor:pointer}
  .popup .plist li .pt>div{min-width:0}
  .popup .plist li .pt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .popup .plist li .pt ha-icon{--mdc-icon-size:20px;flex:none}
  .popup .plist li.open{border-color:var(--line-on);background:var(--hc-fill-5);border-bottom-left-radius:0;border-bottom-right-radius:0}
  .popup .plist li.ped{display:block;margin-top:-4px;padding:6px 12px 14px;background:var(--hc-fill-2);border-color:var(--line-on);border-top:0;border-top-left-radius:0;border-top-right-radius:0;font-size:13px}
  .popup .plist li.ped .f{grid-template-columns:130px 1fr}
  .popup .plist li.ped .sh{margin-bottom:2px}
  .popup .plist li.ped .pick{display:flex;flex-direction:column;gap:8px;min-width:0}
  .popup .plist li.ped .pick .chips{display:flex;flex-wrap:wrap;gap:6px}
  .popup .plist li.ped .pick .chips button,.popup .plist li.ped .f>.chips button{height:30px;padding:0 11px;font-size:12px;text-transform:none;letter-spacing:.2px}
  .popup .plist li.ped .f>.chips{display:flex;flex-wrap:wrap;gap:6px}
  .popup .pillpv{margin-top:8px;padding:12px 14px;border-radius:var(--r-sm);background:rgba(var(--hc-shade-rgb),.18);border:1px solid var(--hc-line-soft)}
  .popup .pillpv .pills{margin:0}
  .popup .pillpv .pills button{cursor:default}
  .popup .pillpv .pills .none{font-size:12px;color:var(--fg-3)}
  .popup .plist + .addbtn{margin-top:4px}
  .popup .form .f small{display:block;font-size:11px;font-weight:500;opacity:.65}
  .popup .form .f button{border:0;border-radius:var(--r-sm);background:var(--hc-fill-5);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;padding:9px 12px;cursor:pointer;justify-self:start}
  .popup .chips{display:flex;flex-wrap:wrap;margin-top:10px}
  .settings input[type=file]{padding:7px 10px;font-size:12px}
  .settings input[type=checkbox]{width:auto;justify-self:start;accent-color:var(--hc-ink);transform:scale(1.2)}
  .settings .row.quick{grid-template-columns:1.2fr 1fr 1fr 1.4fr max-content max-content;align-items:center}
  .settings .row.quick label{display:flex;align-items:center;gap:4px;font-size:11px;opacity:.8;white-space:nowrap}
  @media (max-width:900px){
    .quick{margin:12px 0 0}
    .quick button{height:34px;font-size:11px;padding:0 12px 0 10px}
    .settings .row.quick{grid-template-columns:1fr 1fr}
  }
`;

/* ---------- a newer HaCasa Nova ---------- */
export const REPO = "damianeickhoff/HaCasa";
const parts = v => String(v || "").replace(/^v/, "").split(/[.-]/).slice(0, 3).map(n => parseInt(n, 10) || 0);
/** true when version a is newer than b ("v3.0.5" > "3.0.4") */
export const newer = (a, b) => { const x = parts(a), y = parts(b); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
/** the update to offer an administrator, or null: from HACS's update entity, or, for installs without HACS,
 *  GitHub's latest release (checked at most twice a day, cached per browser). Dev builds stay quiet. */
export function selfUpdate(p) {
  const hass = p.hass;
  if (!hass?.user?.is_admin || p.config.noUpdateCheck) return null;
  const ent = Object.values(hass.states).find(s => s.entity_id.startsWith("update.") && (s.entity_id === "update.hacasa_nova_update" || String(s.attributes.release_url || "").includes(REPO)));
  if (ent) return ent.state === "on" && ent.attributes.skipped_version !== ent.attributes.latest_version
    ? { to: ent.attributes.latest_version, from: ent.attributes.installed_version, ent: ent.entity_id, url: ent.attributes.release_url, canInstall: (ent.attributes.supported_features & 1) === 1 && !ent.attributes.in_progress, open: () => p.openPopup({ type: "update" }) } : null;
  if (SUFFIX) return null;
  checkGithub(p);
  const g = p.ghLatest;
  let skipped = null; try { skipped = JSON.parse(localStorage.getItem("hacasa-nova:update-skip") || "null"); } catch { /* private mode */ }
  return g?.tag && newer(g.tag, VERSION) && skipped !== g.tag ? { to: g.tag, from: VERSION, url: g.url, open: () => p.openPopup({ type: "update" }) } : null;
}
let ghBusy = false;
function checkGithub(p) {
  if (p.ghLatest !== undefined || ghBusy) return;
  ghBusy = true;
  const KEY = "hacasa-nova:latest-release";
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || "null"); } catch {}
  if (cached && Date.now() - cached.at < 12 * 3600e3) { queueMicrotask(() => { p.ghLatest = cached; ghBusy = false; }); return; }
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`)
    .then(r => (r.ok ? r.json() : null))
    .then(j => { const v = { tag: j?.tag_name || null, url: j?.html_url || `https://github.com/${REPO}/releases`, at: Date.now() }; try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} p.ghLatest = v; })
    .catch(() => { p.ghLatest = null; })
    .finally(() => { ghBusy = false; });
}
