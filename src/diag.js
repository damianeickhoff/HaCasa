// The diagnostics report (Settings → Backup and about → Help with a problem): what HaCasa sees, as plain text for a bug report.
// The idea is from coasting24's fork. It is pasted in public, so nothing in it tells about the home: no names, entity ids, areas,
// addresses, places or texts, only versions, counts, kinds and yes/no. Everything is picked by hand here; never print a value
// that came from Home Assistant without checking it against a fixed list. In English, whatever language the panel has.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { VERSION, SUFFIX, BASE, domain, unavailable, isDown } from "./util.js";
import { REPO, newer } from "./features.js";
import { profilesOn, isAdmin } from "./profiles.js";
import { deviceKind } from "./dynamic.js";
import { saverCfg } from "./saver.js";
import { wxStyleOf } from "./sky.js";
import { outsideSources } from "./weather-info.js";
import { errorLog } from "./errlog.js";
import { landStats } from "./land.js";
import { mediaSources } from "./integrations/medialib.js";
import { muPlayers } from "./integrations/musiclib.js";
import { roots } from "./integrations/photolib.js";

const yn = v => v ? "yes" : "no";
const DOMAINS = ["light", "switch", "input_boolean", "cover", "climate", "media_player", "lock", "fan", "camera", "binary_sensor", "sensor", "person", "calendar", "weather", "scene", "script", "automation", "vacuum", "alarm_control_panel", "todo", "timer"];
const INTEGRATIONS = ["music_assistant", "mass_queue", "jellyha", "jellyfin", "plex", "emby", "radarr", "sonarr", "immich", "synology_dsm", "google_photos", "media_source", "flightradar24", "washdata", "unifiprotect", "waste_collection_schedule", "afvalwijzer", "nl_weather", "dwd_weather_warnings", "dwd_pollenflug", "kleenex_pollenradar", "openuv", "plant", "browser_mod", "kiosk_mode"];
const CARD_KINDS = ["group", "graph", "tpl", "action", "device", "agenda", "attention", "security", "people", "waste", "energy", "air", "garden", "ev", "leaving", "lightsall", "covers", "scenes", "presets", "timers", "planes", "medialib", "musiclib", "photolib"];
/** "light 4, cover 1", most first; a kind that isn't known is "other" */
function tally(list, known) {
  const m = new Map(); for (const k of list) { const x = known.includes(k) ? k : "other"; m.set(x, (m.get(x) || 0) + 1); }
  return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(([k, n]) => `${k} ${n}`).join(", ") || "none";
}
const kindOf = key => /^[a-z_]+\.[^:]+$/.test(key) ? domain(key) : String(key).split(/[:-]/)[0];

function browser() {
  const u = navigator.userAgent, v = re => re.exec(u)?.[1]?.replace(/_/g, ".");
  const ios = /iPad|iPhone|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1);
  const os = ios ? `iOS/iPadOS ${v(/OS (\d+_\d+)/) || ""}` : /Android/.test(u) ? `Android ${v(/Android (\d+)/) || ""}` : /Windows/.test(u) ? "Windows" : /Macintosh/.test(u) ? "macOS" : /Linux/.test(u) ? "Linux" : "other";
  const b = [["Edge", /Edg\/(\d+)/], ["Firefox", /Firefox\/(\d+)/], ["Samsung Internet", /SamsungBrowser\/(\d+)/], ["Chrome", /Chrome\/(\d+)/], ["Safari", /Version\/(\d+\.\d+)/]].find(([, re]) => re.test(u));
  return [os.trim(), b ? `${b[0]} ${v(b[1])}` : "unknown browser", /Home ?Assistant/i.test(u) && "companion app", window.fully && "Fully Kiosk"].filter(Boolean).join(", ");
}
/** how HaCasa was installed, from where its file is served */
const installed = () => { const x = String(BASE); return /\/hacsfiles\//.test(x) ? "HACS or Marketplace" : /\/local\//.test(x) ? "manual (www folder)" : "other"; };
/** the state of a chosen entity, without naming it */
const ent = (p, id) => !id ? "not set" : !p.hass.states[id] ? "not found" : unavailable(p.hass.states[id]) ? "unavailable" : "ok";

/** why a card that was added to a page isn't on it */
function gone(p, key, hidden) {
  if (hidden.has(key)) return "hidden on the page";
  if (!key.includes(".") || key.includes(":")) return "not an entity";
  if (!p.hass.states[key]) return "entity not found";
  if (isDown({ id: key, state: p.hass.states[key] })) return "entity unavailable";
  if (p.condHiddenCard(key)) return "hidden by its condition";
  if (p.hass.entities?.[key]?.hidden) return "hidden in Home Assistant";
  return "REASON UNKNOWN";
}
function pageLine(p, label, key, cards, total) {
  const pc = p.pageCfg(key), add = pc.add || [], hidden = new Set(pc.hidden || []);
  const keys = new Set(cards.flatMap(c => [c.key, ...(c.alias || [])])), miss = add.filter(k => !keys.has(k));
  const why = [...new Set(miss.map(k => gone(p, k, hidden)))].map(w => `${miss.filter(k => gone(p, k, hidden) === w).length} ${w}`).join(", ");
  return `${label}: ${total != null ? `${total} entities, ` : ""}cards ${cards.length} (${tally(cards.map(c => kindOf(c.key)), [...DOMAINS, ...CARD_KINDS])}), added by hand ${add.length}, hidden ${hidden.size}${miss.length ? `, ADDED BUT NOT SHOWN ${miss.length}: ${why}` : ""}`;
}

/** the report's parts: [title, lines]. Each is made on its own: one that fails says so, the rest is still there */
export function diagReport(p) {
  const c = p.config || {}, h = c.home || {}, hass = p.hass, states = Object.values(hass.states || {}), out = [];
  const part = (title, make) => { let l; try { l = make().filter(Boolean); } catch (e) { l = [`could not be read (${e?.name || "error"})`]; } out.push(`[${title}]`, ...l, ""); };
  part("versions", () => {
    const up = states.find(s => s.entity_id.startsWith("update.") && (s.entity_id === "update.hacasa_nova_update" || String(s.attributes.release_url || "").includes(REPO)));
    const ver = v => /^v?\d+\.\d+\.\d+[\w.-]{0,20}$/.test(String(v || "")) ? String(v).replace(/^v/, "") : null, has = ver(up?.attributes.installed_version);
    return [`HaCasa Nova: ${VERSION}${SUFFIX}`, has && `installed according to Home Assistant: ${has}${has !== VERSION && !SUFFIX ? `  <-- NOT THE VERSION THAT IS RUNNING${newer(VERSION, has) ? "" : ": probably an old copy in the browser"}` : ""}`,
      `installed with: ${installed()}`, `used as: ${p.hashMode ? "dashboard card" : "sidebar panel"}`, `Home Assistant: ${ver(hass.config?.version) || "?"}`];
  });
  part("device", () => [browser(), `screen ${innerWidth}x${innerHeight}, pixel ratio ${Math.round(devicePixelRatio * 100) / 100}, seen as ${deviceKind()}`,
    `reduced motion ${yn(matchMedia("(prefers-reduced-motion: reduce)").matches)}, secure connection ${yn(isSecureContext)}`]);
  part("user", () => [`administrator ${yn(hass.user?.is_admin)}, settings per person ${yn(profilesOn())}${isAdmin() ? "" : ", house settings read-only"}`,
    `language ${/^[\w-]{2,10}$/.test(c.language || "") ? c.language : "follows Home Assistant"} (Home Assistant: ${/^[\w-]{2,10}$/.test(hass.language || "") ? hass.language : "?"}), clock ${["12", "24"].includes(String(c.timeFormat)) ? c.timeFormat : "automatic"}`]);
  part("look", () => {
    const wx = wxStyleOf(c), sv = saverCfg(c);
    return [`theme ${c.theme === "classic" ? "Classic" : "Nova"}, own theme ${yn(c.themeCss)}, colour mode ${["light", "dark", "auto", "sun"].includes(c.themeMode) ? c.themeMode : "default"}, shown ${p.classList.contains("nlight") || (p.classList.contains("classic") && !p.classList.contains("cdark")) ? "light" : "dark"}`,
      `margins ${["narrow", "wide"].includes(c.sideMargin) ? c.sideMargin : "normal"}, card rows ${[1, 2].includes(+c.cardRows) ? +c.cardRows : "automatic"}, font ${c.font === "system" ? "system" : "HaCasa"}`,
      `performance mode ${yn(c.perfMode)}, animations ${yn(!c.noMotion)}, weather ${wx.back} with ${wx.icon} icons, weather on pages ${yn(c.pageWeather)}, screensaver ${yn(sv.after > 0)}`,
      c.looks && Object.keys(c.looks).length ? `own look on: ${Object.keys(c.looks).filter(k => ["phone", "tablet", "computer"].includes(k)).join(", ") || "-"}` : "",
      (s => s.frames ? `live landscape: ${Math.round(s.frames / Math.max(1, (Date.now() - s.since) / 1000))} frames/s since load (${Math.round(s.timer / s.frames * 100)}% by the timer), draw ${s.ms.toFixed(1)} ms, longest wait ${Math.round(s.gap)} ms, lighter drawing ${s.easy ? "on" + (s.eased ? " (this visit)" : " (from an earlier visit)") : "off"}` : "")(landStats())];
  });
  part("home", () => [`areas ${Object.keys(hass.areas || {}).length}, floors ${Object.keys(hass.floors || {}).length}, rooms shown ${p.rooms?.length ?? "?"} (${Array.isArray(c.rooms) ? "chosen" : "automatic"})`,
    `entities ${states.length}: ${tally(states.map(s => domain(s.entity_id)), DOMAINS)}`, `unavailable: ${tally(states.filter(s => s.state === "unavailable").map(s => domain(s.entity_id)), DOMAINS)}`,
    `integrations HaCasa works with: ${INTEGRATIONS.filter(x => (hass.config?.components || []).includes(x)).join(", ") || "none of the known ones"}`]);
  part("pages", () => [pageLine(p, "home page", "home", p.applyPage("home", p.pageCards("home")), null),
    ...(p.rooms || []).map((r, i) => pageLine(p, `room ${i + 1}`, r.id, p.applyPage(r.id, p.roomCards(r)), r.ents.all.length))]);
  part("connections", () => {
    const en = h.energy || {}, o = outsideSources(p), cals = states.filter(s => domain(s.entity_id) === "calendar").length, n = x => Array.isArray(x) ? x.length : x ? 1 : 0;
    return [`weather ${ent(p, h.weather || p.home?.weather?.entity_id)}, alarm ${ent(p, h.alarm || p.home?.alarm?.entity_id)}, thermostat ${ent(p, h.climate || p.home?.climate?.entity_id)}`,
      `energy: ${["power", "solar", "battery", "batteryPower", "today", "returned", "gas"].filter(k => en[k]).map(k => `${k} ${ent(p, en[k])}`).join(", ") || "not set"}`,
      `calendars: ${Array.isArray(h.calendars) ? `${h.calendars.filter(x => hass.states[x]).length} of ${cals} chosen` : `all ${cals}`}`,
      `waste: ${h.waste ? "chosen by hand" : "found by itself"}, pickups ${n(p.home?.waste)}`,
      `outside: warnings ${yn(o.warn)}, pollen ${yn(n(o.pollen) + n(o.kleenex))}, UV ${yn(o.uv)}, air quality ${yn(o.aqi)}`,
      `library: ${c.media?.off ? "off" : `${mediaSources(p).length} sources`}, music: ${c.music?.off ? "off" : `${muPlayers(p).length} players`}, photos: ${c.photos?.off ? "off" : `${roots(p)?.length || 0} sources`}`];
  });
  part("templates", () => {
    const ts = Object.values(p.templates || {});
    return [`template cards ${(c.templates || []).length}, templates running ${ts.length}, with an error ${ts.filter(x => x.error).length}`];
  });
  part("errors since the page opened", () => errorLog().length ? errorLog().map(x => `${x.n > 1 ? `${x.n}x ` : ""}${x.text}, ${Math.max(0, Math.round((Date.now() - x.at) / 60e3))} min ago`) : ["none"]);
  return out.join("\n").trim();
}

/** the rows under Settings → Backup and about → Help with a problem; fdiv: a row of the settings page */
export function diagRows(p, fdiv) {
  const copy = async ev => {
    const box = ev.currentTarget.closest(".diag").querySelector("textarea"), text = box.value;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch { box.focus(); box.select(); try { ok = document.execCommand("copy"); } catch { /* shown below */ } }   // no clipboard on http: the old way
    p.showToast(ok ? t("Rapport gekopieerd") : t("Kopiëren lukte niet; kies de tekst en kopieer hem zelf"), 2500, ok ? "ok" : undefined);
  };
  return html`${fdiv(t("Diagnoserapport"), html`<button @click=${() => { p._diag = p._diag ? null : diagReport(p); p.requestUpdate(); }}>${p._diag ? t("Sluiten") : t("Maak rapport")}</button>`, t("wat HaCasa ziet, voor bij een melding: versies, aantallen en fouten. Geen namen, entiteiten of adressen"))}
    ${p._diag ? html`<div class="diag"><textarea readonly spellcheck="false" aria-label=${t("Diagnoserapport")} .value=${p._diag}></textarea>
      <div class="diagb"><button @click=${copy}><ha-icon icon="mdi:content-copy"></ha-icon>${t("Kopieer")}</button><button @click=${() => { p._diag = diagReport(p); p.requestUpdate(); }}><ha-icon icon="mdi:refresh"></ha-icon>${t("Vernieuwen")}</button></div></div>` : nothing}
    ${fdiv(t("Probleem melden"), html`<a class="diaga" href="https://github.com/${REPO}/issues/new?template=bug_report.yml" target="_blank" rel="noopener noreferrer">${t("Open GitHub")}</a>`, t("plak het rapport in het veld Diagnostics; er wordt niets vanzelf verstuurd"))}`;
}
export const diagStyles = `
  .diag{display:flex;flex-direction:column;gap:10px;padding:12px}
  .diag textarea{width:100%;min-height:280px;box-sizing:border-box;padding:12px;border:1px solid var(--sep);border-radius:var(--hc-radius-lg);color:var(--fg);font:12px/1.55 ui-monospace,"SF Mono",Menlo,Consolas,monospace;resize:vertical;white-space:pre-wrap}
  .diagb{display:flex;gap:8px;flex-wrap:wrap}
  .diagb button{display:inline-flex;align-items:center;gap:6px}
`;
