// "New in the library": recently added movies and series from a media server, as a home tile and a page of its own
// (in the room bar or under More). Two kinds of source:
//  · sensors in the Upcoming Media Card format (Emby, Plex, Sonarr/Radarr, mediarr …): attribute `data`, a list (or its JSON text)
//    whose first entry holds only the card defaults and every further entry one title with title, release, genres, studio,
//    runtime, rating, summary, poster, fanart, trailer, deep_link
//  · JellyHA (the Jellyfin integration from HACS): its websocket command jellyha/get_latest_items, newest movies and episodes,
//    with image addresses signed by Home Assistant (no mixed content on an https HA)
//  · the core Plex integration, through media browsing (on a Plex player, else on a Chromecast: its browser has Plex in it)
//  · the core Radarr and Sonarr integrations: what is coming, from their calendars (no pictures: a title borrows the poster
//    of the same title in another source)
// Which sources: Settings → Media → Media library (config.media.sensors); unset = all.
// Everything library-specific lives in this file; the panel only lists MEDIA_PAGE among its pages (LIB_PAGES).
import { thumbSrc, keepThumb } from "../thumbs.js";
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";
import { t, locale } from "../i18n.js";
import { pressDir, ico } from "../cards.js";
import { libRoom, libBg, libStyles } from "./libpage.js";
import { tmdbFillAll, tmdbKey } from "./tmdb.js";

/** file names as titles ("Pop_Around_the_Clock-Muse__Simulation_Theory-1164980229") read as words: underscores to spaces,
 *  a trailing id number dropped; titles that already have spaces stay as they are */
export const niceTitle = v => { const s = String(v ?? ""); return /\s/.test(s) || !s.includes("_") ? s : s.replace(/-\d{6,}$/, "").replace(/_+/g, " ").replace(/\s+/g, " ").trim(); };
export const genresOf = x => String(x.genres || "").split(/\s*[,/|]\s*/).filter(Boolean);

/** the titles of one sensor (defaults entry and entries without a title left out) */
export function mediaItems(s) {
  let d = s?.attributes?.data;
  if (typeof d === "string") { try { d = JSON.parse(d); } catch { return []; } }
  if (!Array.isArray(d)) return [];
  return d.filter(x => x && typeof x === "object" && x.title && !("title_default" in x)).map(x => ({ ...x, title: niceTitle(x.title) }));
}

/* JellyHA: fetched in the background, again when its library changes (sensor.jellyha_last_library_update) or after 15 minutes */
const JH = { key: null, at: 0, busy: false, groups: [] };
const pad = n => String(n).padStart(2, "0");
const jhItem = x => { const ep = x.type === "Episode";
  return { title: niceTitle(ep ? x.series_name || x.name : x.name), played: !!x.is_played, number: ep && x.season != null && x.episode != null ? `S${pad(x.season)}E${pad(x.episode)}` : "", episode: ep ? niceTitle(x.name) : "",
    release: x.year, genres: (x.genres || []).join(", "), runtime: x.runtime_minutes, rating: x.community_rating != null && x.community_rating !== "" ? (+x.community_rating).toFixed(1) : "",
    summary: x.description, poster: ep ? x.series_poster_url || x.poster_url : x.poster_url, fanart: x.backdrop_url, trailer: x.trailer_url, deep_link: x.jellyfin_url, jid: x.id, kind: x.type, fav: !!x.is_favorite, added: x.date_added || "",
    // for the details view (libpage.js): the series an episode belongs to, age rating, critics, when it was last played
    sid: ep ? x.series_id || "" : "", season: x.season, ep: x.episode, age: x.official_rating || "", critic: x.critic_rating ?? null, last: x.last_played_date || "", left: x.unplayed_count ?? null }; };
export { jhItem, jhKey };
/* JellyHA is added once per Jellyfin user (a config entry each). Every person in HA picks theirs (Settings → Media →
   Jellyfin-account, kept per HA user), so Continue watching, Next up, watched and favourites are their own; unset, JellyHA
   answers with its first entry. Each JellyHA command and action takes config_entry_id for that */
const JA = { ents: null, list: [], titles: new Map(), asked: false };
export function jhAccounts(p) {
  const ents = p.hass.entities, devs = p.hass.devices || {};
  if (ents !== JA.ents) {
    JA.ents = ents; const ids = new Map();
    for (const e of Object.values(ents || {})) if (e.platform === "jellyha") { const d = devs[e.device_id], c = d?.primary_config_entry || d?.config_entries?.[0]; if (c && !ids.has(c)) ids.set(c, d.name_by_user || d.name); }
    JA.list = [...ids].map(([id, dev]) => ({ id, dev }));
  }
  if (JA.list.length > 1 && !JA.asked) { JA.asked = true;   // the entries' own titles ("Jellyfin (name)"); someone who isn't an admin may not see them
    p.hass.callWS({ type: "config_entries/get", domain: "jellyha" }).then(l => { for (const e of l || []) JA.titles.set(e.entry_id, e.title); p.requestUpdate(); }).catch(() => {}); }
  return JA.list.map((a, i) => ({ id: a.id, name: JA.titles.get(a.id) || `${a.dev || "Jellyfin"} (${i + 1})` }));
}
export const jhEntry = p => { const v = p.config.media?.accounts?.[p.hass.user?.id]?.jellyha; return v && jhAccounts(p).some(a => a.id === v) ? v : undefined; };
/** a JellyHA websocket command or action's data, for this person's Jellyfin account */
export const jhAs = (p, msg) => { const e = jhEntry(p); return e ? { ...msg, config_entry_id: e } : msg; };
/** after "watched" or "favourite" was changed in HaCasa: the same change in the kept lists, so the page shows it at once
 *  (JellyHA's own lists catch up at its next library update) */
export function jhPatch(p, jid, raw) {
  for (const x of JHL.items || []) if (x.id === jid) Object.assign(x, raw);
  const mapped = {}; if ("is_played" in raw) mapped.played = !!raw.is_played; if ("is_favorite" in raw) mapped.fav = !!raw.is_favorite;
  for (const g of JH.groups) for (const x of g.items) if (x.jid === jid) Object.assign(x, mapped);
  p._mlPage = null; p.requestUpdate();
}
/** null without JellyHA, else a value that changes with its library ("last library update" sensor). The sensors are found by
 *  the integration, not by entity id: HA names them after area and language (sensor.office_jellyha_movies) */
function jhKey(p) {
  const st = p.hass.states, ents = Object.values(p.hass.entities || {}).filter(e => e.platform === "jellyha" && st[e.entity_id]);
  if (!ents.length && !Object.keys(st).some(k => k.startsWith("sensor.jellyha_"))) return null;
  const upd = ents.find(e => /library_update/.test(e.translation_key || "") || /(last_library_update|letztes_bibliotheksupdate)$/.test(e.entity_id));
  return `${st[upd?.entity_id || "sensor.jellyha_last_library_update"]?.state || ""}|${jhEntry(p) || ""}`;   // another account: everything again
}
function jellyGroups(p) {
  const key = jhKey(p); if (key == null) return [];
  if (!JH.busy && (key !== JH.key || Date.now() - JH.at > 15 * 60000)) {
    JH.busy = true; JH.key = key; JH.at = Date.now();
    const lim = Math.min(30, +(p.config.media?.max || 0) || 12), get = ty => p.hass.callWS(jhAs(p, { type: "jellyha/get_latest_items", item_types: [ty], limit: lim })).then(r => r?.items || []).catch(() => []);
    Promise.all([get("Movie"), get("Episode")]).then(([m, e]) => {
      JH.groups = [{ id: "jellyha:movies", name: `Jellyfin · ${t("Films")}`, items: m.map(jhItem) }, { id: "jellyha:episodes", name: `Jellyfin · ${t("Afleveringen")}`, items: e.map(jhItem) }];
      p._mlCache = null; p.requestUpdate();
    }).finally(() => { JH.busy = false; });
  }
  return JH.groups;
}

/* Plex, through HA's Plex integration: its media browser (media_player/browse_media on a Plex player) has per library a
   "Recently added" hub (newest first) and the whole library (A–Z). Pictures come through HA's Plex image proxy, signed for the
   browser (auth/sign_path), so they load on an https HA too. Plex has no backdrops in the browser: the poster stands in.
   The newest titles feed the tile, the whole library the page; both are fetched again after 15 minutes */
const PX = { at: 0, busy: false, groups: [], fullAt: 0, fullBusy: false, full: null, sig: new Map() };
/** the player to browse Plex on: { ent, cast }. The Plex integration makes a player only for a Plex app it has seen playing,
 *  so without one a Chromecast stands in: its media browser has Plex in it (type "plex"), with the same libraries and hubs.
 *  Players that are on come first; null without the Plex integration or a player that can browse */
function plexRoute(p) {
  const st = p.hass.states, ev = Object.values(p.hass.entities || {});
  if (!ev.some(e => e.platform === "plex")) return null;
  const can = e => e.entity_id.startsWith("media_player.") && st[e.entity_id] && (+st[e.entity_id].attributes.supported_features & 131072);
  const off = e => ["unavailable", "unknown"].includes(st[e.entity_id].state);
  const pick = pf => ev.filter(e => e.platform === pf && can(e)).sort((a, b) => off(a) - off(b))[0] || null;
  const px = pick("plex"), cc = pick("cast");
  return px && (!off(px) || !cc || off(cc)) ? { ent: px.entity_id, cast: false } : cc ? { ent: cc.entity_id, cast: true } : null;
}
const browse = (p, entity_id, type, id) => p.hass.callWS({ type: "media_player/browse_media", entity_id, ...(type ? { media_content_type: type } : {}), ...(id != null ? { media_content_id: id } : {}) });
/** the movie and series libraries of every Plex server: [{ lib, server }] */
async function plexLibraries(p, r) {
  const ent = r.ent, root = await (r.cast ? browse(p, ent, "plex", "") : browse(p, ent)), servers = root.media_content_type === "server" ? [root] : await Promise.all((root.children || []).map(c => browse(p, ent, "server", c.media_content_id)));
  return servers.flatMap(sv => (sv.children || []).filter(c => c.media_content_type === "library" && ["movie", "tv_show"].includes(c.children_media_class)).map(lib => ({ lib, server: sv.title })));
}
/** a browser entry as a title: the poster from the image proxy (plex://<server>/<key> → /api/plex_image_proxy/<server>/<key>), signed */
async function plexItems(p, children) {
  const list = (children || []).filter(c => c.can_play && /^plex:\/\//.test(c.media_content_id));
  const paths = list.map(c => { const m = c.media_content_id.match(/^plex:\/\/([^/]+)\/(\d+)/); return m ? `/api/plex_image_proxy/${m[1]}/${m[2]}` : null; });
  const need = [...new Set(paths.filter(x => x && !PX.sig.has(x)))];
  await Promise.all(need.map(path => p.hass.callWS({ type: "auth/sign_path", path, expires: 86400 }).then(r => PX.sig.set(path, r.path)).catch(() => {})));
  return list.map((c, i) => ({ ...plexTitle(c.title), pid: c.media_content_id, ptype: c.media_content_type, kind: PX_KIND[c.media_content_type] || c.media_content_type,
    poster: (paths[i] && PX.sig.get(paths[i])) || "", ...(/[?&]resume=1/.test(c.media_content_id) ? { resume: true } : {}) }));
}
/* Plex names an episode "Series - S02E07 - Title" (inside a season only "S02E07 - Title") and a film "Title (2023)": split
   into the fields the page shows, so an episode is filed under its series and a film has its year */
const PX_KIND = { movie: "Movie", show: "Series", episode: "Episode", season: "Season" };
function plexTitle(raw) {
  const v = niceTitle(raw), ep = v.match(/^(?:(.*?) - )?(S(\d+)E(\d+)) - (.*)$/), yr = !ep && v.match(/^(.*?)\s*\((\d{4})\)$/);
  return ep ? { title: ep[1] || "", number: ep[2], season: +ep[3], ep: +ep[4], episode: ep[5] } : yr ? { title: yr[1], release: yr[2] } : { title: v };
}
export const pidBase = pid => String(pid || "").replace(/\?.*$/, "");
/** what you were watching in Plex: the server's "Continue Watching" hub, then "On Deck" (the next episode of each series),
 *  one per series; again after 5 minutes */
const PC = { at: 0, busy: false, items: [] };
export function plexContinue(p) {
  const r = plexRoute(p); if (!r) return [];
  if (!PC.busy && Date.now() - PC.at > 5 * 60000) {
    PC.busy = true; PC.at = Date.now();
    (async () => {
      const libs = await plexLibraries(p, r), servers = [...new Set(libs.map(l => (String(l.lib.media_content_id).match(/^plex:\/\/([^/]+)/) || [])[1]).filter(Boolean))];
      const hub = (sv, name) => browse(p, r.ent, "hub", `plex://${sv}/server/${name}`).then(h => plexItems(p, h?.children)).catch(() => []);
      const lists = await Promise.all(servers.flatMap(sv => [hub(sv, "home.continue"), hub(sv, "home.ondeck")]));
      const seen = new Set();
      PC.items = lists.flat().filter(x => { const k = x.number ? `s:${sameT(x.title)}` : pidBase(x.pid); return !seen.has(k) && seen.add(k); }).slice(0, 20);
      p.requestUpdate();
    })().catch(() => {}).finally(() => { PC.busy = false; });
  }
  return PC.items;
}
/** the seasons and episodes of a Plex series (opened as the series, or as one of its episodes: the series is then found by its
 *  name in the library); kept for the session, null while they load or when there is no series */
const PEPS = new Map();
export function plexEpisodes(p, x) {
  const r = plexRoute(p); if (!r || !x?.pid) return null;
  const show = x.kind === "Series" ? x.pid : x.kind === "Episode" ? (PX.full || []).flatMap(g => g.items).find(y => y.kind === "Series" && sameT(y.title) === sameT(x.title))?.pid : null;
  if (!show) return null;
  let c = PEPS.get(show);
  if (!c) { c = { v: null }; PEPS.set(show, c);
    (async () => {
      const sh = await browse(p, r.ent, "show", show), seasons = (sh?.children || []).filter(k => k.media_content_type === "season");
      const lists = await Promise.all(seasons.map(async (se, i) => {
        const n = /special/i.test(se.title) ? 0 : +((String(se.title).match(/\d+/) || [])[0] ?? i + 1);
        const e = await browse(p, r.ent, "season", se.media_content_id).catch(() => null);
        return (await plexItems(p, e?.children)).map(y => ({ ...y, title: y.title || x.title, season: y.season ?? n }));
      }));
      c.v = lists.flat();
    })().catch(() => { c.v = []; }).finally(() => p.requestUpdate());
  }
  return c.v;
}
/** the "Recently added" hub of a library, newest first */
async function plexRecent(p, ent, l) {
  const rec = await browse(p, ent, "library", `${l.lib.media_content_id}/Recommended`).catch(() => null);
  const hub = (rec?.children || []).find(h => /recentlyadded/i.test(h.media_content_id));
  return hub ? plexItems(p, (await browse(p, ent, "hub", hub.media_content_id).catch(() => null))?.children) : [];
}
const plexName = (l, many) => `Plex · ${many ? `${l.server} · ` : ""}${l.lib.title}`;
function plexGroups(p) {
  const r = plexRoute(p); if (!r) return [];
  if (!PX.busy && Date.now() - PX.at > 15 * 60000) {
    PX.busy = true; PX.at = Date.now();
    (async () => {
      const ent = r.ent, libs = await plexLibraries(p, r), many = new Set(libs.map(l => l.server)).size > 1;
      PX.groups = (await Promise.all(libs.map(async l => ({ id: `plex:${l.lib.media_content_id}`, name: plexName(l, many), items: await plexRecent(p, ent, l) })))).filter(g => g.items.length);
      p._mlPage = null; p.requestUpdate();
    })().catch(() => {}).finally(() => { PX.busy = false; });
  }
  return PX.groups;
}
/** the whole of each library for the page: the newest first (as in the hub), then the rest A–Z */
function plexFull(p) {
  const r = plexRoute(p); if (!r) return null;
  if (!PX.fullBusy && Date.now() - PX.fullAt > 15 * 60000) {
    PX.fullBusy = true; PX.fullAt = Date.now();
    (async () => {
      const ent = r.ent, libs = await plexLibraries(p, r), many = new Set(libs.map(l => l.server)).size > 1;
      PX.full = await Promise.all(libs.map(async l => {
        const id = `plex:${l.lib.media_content_id}`, recent = await plexRecent(p, ent, l);
        const all = await plexItems(p, (await browse(p, ent, "library", l.lib.media_content_id).catch(() => null))?.children), seen = new Set(recent.map(x => x.pid));
        return { id, name: plexName(l, many), items: [...recent.map(x => ({ ...x, recent: true })), ...all.filter(x => !seen.has(x.pid))] };
      }));
      p._mlPage = null; p.requestUpdate();   // the whole library also lends Radarr and Sonarr titles their posters
    })().catch(() => {}).finally(() => { PX.fullBusy = false; });
  }
  return PX.full;
}

/* Radarr and Sonarr (the core integrations): what is coming, from their calendar entities (calendar.radarr: a film's release in
   cinemas, digital or on disc; calendar.sonarr: "Series - S01E02 - Episode title"), from ARR_BACK days ago to ARR_AHEAD days ahead.
   Fetched again after 30 minutes. One group per calendar, marked soon: the home tile shows them only when there is nothing new
   in a library. Home Assistant passes no pictures on: withPosters() lends them the poster of the same title in another source */
const ARR = { at: 0, busy: false, key: "", groups: [] }, ARR_BACK = 14, ARR_AHEAD = 90;
const arrCals = p => Object.values(p.hass.entities || {}).filter(e => (e.platform === "radarr" || e.platform === "sonarr") && e.entity_id.startsWith("calendar.") && p.hass.states[e.entity_id]);
const RELEASE = { inCinemas: "In de bioscoop", digitalRelease: "Digitaal", physicalRelease: "Op disc" };
const evDay = ev => { const s = ev.start?.date ? ev.start.date + "T00:00:00" : ev.start?.dateTime || ev.start; const d = s ? new Date(s) : null; return d && !isNaN(d) ? d : null; };
function arrItem(pf, ev, today) {
  const d = evDay(ev), soon = !!d && d >= today, when = d ? d.toLocaleDateString(locale(), { day: "numeric", month: "short" }) : "";
  const base = { summary: ev.description || "", day: d ? d.getTime() : 0, soon, arr: pf };
  if (pf === "sonarr") {
    const m = String(ev.summary || "").match(/^(.*?) - (S\d+E\d+)(?: - (.*))?$/);
    return { ...base, kind: "Episode", title: niceTitle(m ? m[1] : ev.summary), number: m?.[2] || "", episode: m?.[3] || "", release: when };
  }
  const how = RELEASE[ev.release_type || ev.extra?.release_type];
  return { ...base, kind: "Movie", title: niceTitle(ev.summary), release: [when, how && t(how)].filter(Boolean).join(" · ") };
}
/** coming first (soonest first), then what came out lately (newest first); a film once (its next release, else its last) */
function arrSort(list, pf) {
  const order = (a, b) => (b.soon - a.soon) || (a.soon ? a.day - b.day : b.day - a.day);
  list.sort(order);
  if (pf !== "radarr") return list;
  const seen = new Set();
  return list.filter(x => !seen.has(x.title) && seen.add(x.title));
}
function arrGroups(p) {
  const cals = arrCals(p); if (!cals.length) return [];
  const key = cals.map(e => e.entity_id).join();
  if (!ARR.busy && (key !== ARR.key || Date.now() - ARR.at > 30 * 60000)) {
    ARR.busy = true; ARR.key = key; ARR.at = Date.now();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const start = new Date(today.getTime() - ARR_BACK * 864e5).toISOString(), end = new Date(today.getTime() + ARR_AHEAD * 864e5).toISOString();
    const per = pf => cals.filter(e => e.platform === pf).length;
    Promise.all(cals.map(e => p.hass.callApi("GET", `calendars/${e.entity_id}?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`).then(evs => {
      const pf = e.platform, name = `${pf === "radarr" ? "Radarr" : "Sonarr"} · ${t("Binnenkort")}`;
      return { id: `arr:${e.entity_id}`, name: per(pf) > 1 ? `${name} · ${p.hass.states[e.entity_id]?.attributes.friendly_name || e.entity_id}` : name, soon: true,
        items: arrSort((Array.isArray(evs) ? evs : []).map(ev => arrItem(pf, ev, today)).filter(x => x.title), pf) };
    }).catch(() => null))).then(gs => { ARR.groups = gs.filter(Boolean); p._mlCache = null; p._mlPage = null; p.requestUpdate(); })
      .finally(() => { ARR.busy = false; });
  }
  return ARR.groups;
}
/** "The Accountant 2 (2025)" and "the accountant 2" are the same title */
const sameT = v => String(v || "").toLowerCase().replace(/\(\d{4}\)/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Radarr and Sonarr titles with the poster and backdrop of the same title in a library; a film that is already in one can be
 *  played from there too (its Plex or Jellyfin id) */
function withPosters(groups, libs) {
  if (!groups.length) return groups;
  const pics = new Map();
  for (const g of libs) for (const x of g.items || []) { const k = sameT(x.number ? x.title : x.series || x.title); if ((x.poster || x.fanart) && !pics.has(k)) pics.set(k, x); }
  return groups.map(g => ({ ...g, items: g.items.map(x => { const m = pics.get(sameT(x.title)); if (!m) return x;
    const play = x.kind === "Movie" && !m.number ? { pid: m.pid, ptype: m.ptype, jid: m.jid } : {};
    return { ...x, poster: m.poster, fanart: m.fanart, genres: x.genres || m.genres, ...Object.fromEntries(Object.entries(play).filter(([, v]) => v)) }; }) }));
}

/** every source there is, picked or not: { id, name, items }; worked out once per state update */
export function mediaCandidates(p) {
  const c = p._mlCache; if (c && c.states === p.hass.states) return c.list;
  const sensors = Object.values(p.hass.states).filter(s => s.entity_id.startsWith("sensor.") && s.attributes?.data)
    .map(s => ({ id: s.entity_id, name: s.attributes.friendly_name || s.entity_id, items: mediaItems(s).map(x => ({ ...x, recent: true })) })).filter(g => g.items.some(x => x.poster || x.fanart));
  const lib = [...sensors, ...jellyGroups(p), ...plexGroups(p)], list = [...lib, ...withPosters(arrGroups(p), [...lib, ...(PX.full || [])])];
  p._mlCache = { states: p.hass.states, list };
  return list;
}
/** the chosen sources with their titles, empty ones left out */
export function mediaSources(p) {
  const pick = p.config.media?.sensors, max = +(p.config.media?.max || 0) || 12;
  return mediaCandidates(p).filter(g => !Array.isArray(pick) || pick.includes(g.id)).map(g => ({ ...g, items: g.items.slice(0, max) })).filter(g => g.items.length);
}
/* the page searches the whole Jellyfin library (jellyha/get_items: movies, series and videos with watched, favourite, genres
   and date added), loaded when the page is opened and again when the library changes; the tile keeps to the newest titles */
const JHL = { key: null, at: 0, busy: false, items: null };
function jellyLibrary(p, key) {
  if (!JHL.busy && (key !== JHL.key || Date.now() - JHL.at > 15 * 60000)) {
    JHL.busy = true; JHL.key = key; JHL.at = Date.now();
    p.hass.callWS(jhAs(p, { type: "jellyha/get_items" })).then(r => { JHL.items = Array.isArray(r?.items) ? r.items : []; p._mlPage = null; p.requestUpdate(); })
      .catch(() => {}).finally(() => { JHL.busy = false; });
  }
  return JHL.items;
}
const byAdded = (a, b) => String(b.added || "").localeCompare(String(a.added || ""));
/** the page's sources: the sensors with all their titles, and from JellyHA the whole library (movies, series, videos, newest
 *  first) plus the newest episodes; before the library has arrived, the newest movies stand in */
function pageSources(p) {
  const c = p._mlPage; if (c && c.states === p.hass.states && c.lib === JHL.items && c.plex === PX.full) return c.list;
  const pick = p.config.media?.sensors, ok = id => !Array.isArray(pick) || pick.includes(id);
  const key = jhKey(p), items = key != null ? jellyLibrary(p, key) : null, base = mediaCandidates(p);
  const lib = items ? [["jellyha:movies", t("Films"), ["Movie"]], ["jellyha:series", t("Series"), ["Series"]], ["jellyha:videos", t("Video's"), ["Video", "MusicVideo"]]]
    .map(([id, n, types]) => ({ id, name: `Jellyfin · ${n}`, items: items.filter(x => types.includes(x.type)).map(jhItem).sort(byAdded) })) : [];
  const libOk = ok("jellyha:movies");
  const pfull = plexFull(p), pf = id => pfull?.find(g => g.id === id);
  const list = [...base.filter(g => !g.id.startsWith("jellyha:") && ok(g.id)).map(g => g.id.startsWith("plex:") ? pf(g.id) || g : g),
    ...(lib.length ? (libOk ? lib.slice(0, 2) : []) : base.filter(g => g.id === "jellyha:movies" && ok(g.id))),
    ...base.filter(g => g.id === "jellyha:episodes" && ok(g.id)), ...(libOk ? lib.slice(2) : [])].filter(g => g.items.length);
  p._mlPage = { states: p.hass.states, lib: JHL.items, plex: PX.full, list };
  return list;
}
export const mlibReady = p => p.config.media?.off !== true && mediaSources(p).length > 0;

export const facts = x => [x.number, x.release, x.genres, x.runtime ? t("{n} min", { n: Math.round(+x.runtime) }) : ""].filter(v => v != null && String(v).trim() !== "").join(" · ");
export const rating = x => String(x.rating || x.tm?.rating || "").replace(/[★⭐]/g, "").trim();

/** home card: the newest titles of all sensors in turn (every 10 s), each faded in over the whole card like a room photo:
 *  the backdrop (fanart, else the poster from its top) behind, title and "S01E02 · year · genre" bottom-left over a gradient */
/** a card's picture: lazy, decoded off the main thread, and the small kept copy when there is one (thumbs.js) */
const mlImg = (p, url, post) => { const src = thumbSrc(p, url);
  return src ? html`<img class=${classMap({ mlbg: true, post })} src=${src} alt="" loading="lazy" decoding="async" @load=${e => keepThumb(url, e.target)}>` : html`<div class="mlbg"></div>`; };
export function mlibCard(p) {
  // what is new in a library; only when there is none, what Radarr and Sonarr say is coming
  const every = mediaSources(p), lib = every.filter(g => !g.soon), src = lib.length ? lib : every, soon = !lib.length;
  const all = src.flatMap((g, gi) => g.items.slice(0, 5).map((x, i) => ({ x, gi, i })));
  const k = Math.floor(Date.now() / 10000) % all.length, cur = all[k], x = cur.x, total = src.reduce((n, g) => n + g.items.length, 0);
  const img = x.fanart || x.poster, genre = String(x.genres || "").split(/\s*[,/|]\s*/)[0];
  return html`<div class=${classMap({ card: true, mlib: true, solid: !!img })} ${pressDir(p, { tap: () => { p._mlSel = { k: keyOf(x) }; p._mlDet = true; p._mlMore = false; p._mlFilt = null; p.goPath("__mediatheek__"); } })}>
    ${keyed(img || "none", img ? mlImg(p, img, !x.fanart) : nothing)}
    <div class="i">${ico("mdi:movie-open-outline", "movie")}</div>
    <div class="c">${soon ? t("{n} binnenkort", { n: total }) : t("{n} nieuw", { n: total })}</div>
    <div class="n">${x.title}</div>
    <div class="s">${[x.number, x.release, genre].filter(v => v && String(v).trim()).join(" · ") || src[cur.gi].name}</div>
  </div>`;
}

/* playing a title on a device. Which devices depends on where the title comes from:
   · Jellyfin (JellyHA ids): a Jellyfin app that is open (JellyHA's device and user players → jellyha.session_play; the core
     integration's session players → media_player.play_media with the id), a Chromecast (jellyha.play_on_chromecast), and,
     when the core Jellyfin integration is there, any video player that takes HA media sources (DLNA TVs, Kodi, Apple TV,
     Roku) with media-source://jellyfin/<id>: HA hands the player a stream, no app needed
   · Plex (titles from the Plex integration): Plex clients and Chromecasts, media_player.play_media with the plex:// id
   · sensor titles (Emby, mediarr …) carry no id a player could use: no play, only "Open"
   Only players that can take a title (PLAY_MEDIA, 512) count; the last device used is remembered per browser */
const VIDEO_PF = new Set(["dlna_dmr", "kodi", "apple_tv", "roku"]);
export function mlibPlayers(p, x) {
  if (!x?.jid && !x?.pid) return [];
  const ents = p.hass.entities || {}, st = p.hass.states, ev = Object.values(ents);
  const jha = jhKey(p) != null, core = ev.some(e => e.platform === "jellyfin");
  // several JellyHA accounts each bring the same players: only those of this person's account
  const accs = jha ? jhAccounts(p) : [], mine = accs.length > 1 ? (jhEntry(p) || accs[0].id) : null;
  const ofMine = id => { if (!mine || ents[id]?.platform !== "jellyha") return true; const d = p.hass.devices?.[ents[id].device_id]; return (d?.primary_config_entry || d?.config_entries?.[0]) === mine; };
  const list = Object.keys(st).filter(id => id.startsWith("media_player.") && !["unavailable", "unknown"].includes(st[id].state) && (+st[id].attributes.supported_features & 512) && ofMine(id)).map(id => {
    const pf = ents[id]?.platform;
    const kind = x.jid ? (pf === "jellyha" ? (/_browser$/.test(id) ? null : "jf") : pf === "jellyfin" ? "core" : pf === "cast" ? (jha ? "jhcast" : core ? "ms" : null) : VIDEO_PF.has(pf) && core ? "ms" : null)
      : pf === "plex" || pf === "cast" ? "plex" : null;
    // JellyHA's "Device …" and "User …" names are shortened
    const raw = st[id].attributes.friendly_name || id, m = raw.match(/^JellyHA (Device|User) (.+)$/);
    return kind && { id, kind, pf, user: m?.[1] === "User", name: m ? (m[1] === "User" ? t("Gebruiker {n}", { n: m[2] }) : m[2]) : raw };
  }).filter(Boolean);
  // the core integration's session players are the same apps as JellyHA's: left out when JellyHA has them
  const jf = list.some(d => d.kind === "jf"), rank = d => d.kind === "jf" || d.kind === "core" ? 0 : d.kind === "ms" ? 1 : 2;
  return list.filter(d => !(jf && d.kind === "core")).sort((a, b) => rank(a) - rank(b) || a.user - b.user || a.name.localeCompare(b.name));
}
const PKEY = "hcn:mlPlayer";
const devIcon = d => d.pf === "cast" ? "mdi:cast" : d.kind === "ms" ? "mdi:television" : "mdi:television-play";
function playOn(p, pl, x) {
  const mp = (id, type) => ["media_player", "play_media", { entity_id: pl.id, media_content_id: id, media_content_type: type }];
  const done = p.call(...(pl.kind === "jhcast" ? ["jellyha", "play_on_chromecast", jhAs(p, { entity_id: pl.id, item_id: x.jid })]
    : pl.kind === "core" ? mp(x.jid, x.number ? "episode" : "movie")
    : pl.kind === "ms" ? mp(`media-source://jellyfin/${x.jid}`, "video")
    : pl.kind === "plex" ? mp(x.pid, x.ptype || "movie")
    : ["jellyha", "session_play", { entity_id: pl.id, item_id: x.jid }]));
  done.then(() => p.showToast?.(t("Speelt op {n}", { n: pl.name }), 2500, "ok")).catch(() => {});
}

/** the title the page shows: the one picked there or on the tile, else the newest */
/*  filters (pills on the page, kept for the browser session, cleared when the home tile opens the page): source, unwatched
    (JellyHA titles know it), genre */
/** a source's name in the filter bar: when all come from one server ("Jellyfin · Filme", "Jellyfin · Videos"), without it */
export const shortName = (src, g) => { const pre = n => (n.match(/^(.+?) · /) || [])[1]; const p0 = pre(src[0].name);
  return p0 && src.every(x => pre(x.name) === p0) ? g.name.slice(p0.length + 3) : g.name; };
// f.view: "all" (default), "new", "unseen", "fav" or "src:<n>"; f.genre: one genre or none. A title is known by its Jellyfin id, else
// title and year, so the tile and the page (which have different lists) point at the same one
export const keyOf = x => x.jid || (x.pid ? pidBase(x.pid) : "") || `${x.title}|${x.release || ""}`;   // a Plex title is the same with or without ?resume=1
// "new": added in the last NEW_DAYS days where the source says when (JellyHA), else what the source itself lists as new
// (the Plex "Recently added" hub, a sensor's list)
export const NEW_DAYS = 30, isNew = x => x.added ? Date.now() - Date.parse(x.added) < NEW_DAYS * 864e5 : !!x.recent;
// f.q: the search, words that must all be in the title (or the series, year, genres), any order
const hay = x => [x.title, x.series, x.release, x.genres, x.number].filter(Boolean).join(" ").toLowerCase();
export const passes = (f, e) => { const v = f.view || "all", q = String(f.q || "").trim().toLowerCase();
  return (v === "all" || (v === "new" && isNew(e.x)) || (v === "unseen" && e.x.played === false) || (v === "fav" && e.x.fav) || v === `src:${e.gi}`) && (!f.genre || genresOf(e.x).includes(f.genre))
    && (!q || q.split(/\s+/).every(w => hay(e.x).includes(w))); };
/* how many of the main views fit in the pill (like the music bar): one fewer while it overflows, again from the start
   when the width changes */
export function fitBar(p, n) {
  p.updateComplete.then(() => {
    const seg = p.renderRoot.querySelector(".mltitle .mlfilt .seg.pseg.mlseg"); if (!seg) return;
    const w = seg.parentElement.clientWidth;
    if (p._mlFitW !== w) { p._mlFitW = w; if (p._mlFit != null) { p._mlFit = null; p.requestUpdate(); return; } }
    if (seg.scrollWidth > seg.clientWidth + 1 && n > 1) { p._mlFit = n - 1; p.requestUpdate(); }
  });
}
export function mlibSel(p) {
  const src = pageSources(p); if (!src.length) return null;
  const f = p._mlFilt || {}, all = src.flatMap((g, gi) => g.items.map((x, ii) => ({ gi, ii, x })));
  tmdbFillAll(p, all.map(e => e.x));   // TMDB (optional): what the sources leave out, genres included, before the filter
  const list = all.filter(e => passes(f, e));
  // a title opened from elsewhere (a similar title, the home tile) is found even when the filter leaves it out
  const s = p._mlSel || {}, cur = list.find(e => keyOf(e.x) === s.k) || (s.k && all.find(e => keyOf(e.x) === s.k)) || list[0] || null;
  return { src, all, list, f, gi: cur?.gi ?? -1, ii: cur?.ii ?? -1, x: cur?.x || null };
}
/** the page background: the backdrop of that title, like a room photo */
export function mlibBg(p) { const x = mlibSel(p)?.x || null; return x ? x.fanart || x.poster || "" : ""; }

/** "Play" and the device it goes to (a select over the pill); no device: a hint to open the Jellyfin app */
export function playPills(p, x) {
  const list = mlibPlayers(p, x);
  if (!list.length) return html`<button class="mlnodev"><ha-icon icon="mdi:television-off"></ha-icon><span>${x.jid ? t("Geen speler: open Jellyfin op de tv") : t("Geen speler gevonden")}</span></button>`;
  let want = null; try { want = localStorage.getItem(PKEY); } catch {}
  const pl = list.find(d => d.id === want) || list[0];
  return html`<button class="tap mlplay" @click=${ev => { ev.stopPropagation(); playOn(p, pl, x); }}><ha-icon icon="mdi:play"></ha-icon><span>${t("Afspelen")}</span></button>
    <label class="tap mldev" @click=${ev => ev.stopPropagation()}><ha-icon icon=${devIcon(pl)}></ha-icon><span>${pl.name}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => { try { localStorage.setItem(PKEY, e.target.value); } catch {} p.requestUpdate(); }}>${list.map(d => html`<option value=${d.id} ?selected=${d.id === pl.id}>${d.name}</option>`)}</select></label>`;
}
/** play a title (an episode in the details view) on the device picked in the pills; false when there is none */
export function playNow(p, x) {
  const list = mlibPlayers(p, x); if (!list.length) return false;
  let want = null; try { want = localStorage.getItem(PKEY); } catch {}
  playOn(p, list.find(d => d.id === want) || list[0], x); return true;
}

/** Settings → Mediatheek → "Which sources?": every kind of source and player, what it needs, and whether it is there now */
export function mlibHelp(p) {
  const ents = Object.values(p.hass.entities || {}), st = p.hass.states, has = pf => ents.some(e => e.platform === pf && st[e.entity_id]);
  const sensors = mediaCandidates(p).filter(g => g.id.startsWith("sensor.")).length;
  const row = (name, need, what, ok) => html`<div class="mlh-r"><i class=${ok ? "ok" : ""}>${ico(ok ? "mdi:check-circle" : "mdi:circle-outline")}</i>
    <div><b>${name}</b><small>${need}</small><span>${what}</span></div></div>`;
  return html`<div class="mlh"><section>
    <h3>${t("Bronnen voor de weergave")}</h3>
    ${row("Jellyfin", t("JellyHA (HACS)"), t("de hele bibliotheek: films, series, video's, nieuwste afleveringen; gezien, favorieten, genres"), jhKey(p) != null)}
    ${row("Plex", t("Plex-integratie (in Home Assistant)"), t("eerst wat nieuw is, dan de hele film- en seriebibliotheek"), !!plexRoute(p))}
    ${row("Radarr, Sonarr", t("Radarr- of Sonarr-integratie (in Home Assistant)"), t("wat binnenkort uitkomt, uit hun agenda; met de poster van dezelfde titel in Plex of Jellyfin"), arrCals(p).length > 0)}
    ${row("Emby, mediarr …", t("een sensor in het formaat van de Upcoming Media Card, bv. mediarr (HACS)"), sensors ? t("{n} sensoren gevonden; alleen de titels die de sensor levert", { n: sensors }) : t("alleen de titels die de sensor levert"), sensors > 0)}
    <h3>${t("Aanvullen")}</h3>
    ${row("TMDB", t("een eigen, gratis TMDB-sleutel (Instellingen → Verbindingen → Mediatheek)"), t("beschrijving, genres, cast, regie en trailer waar de bron die niet meestuurt, zoals bij Plex"), !!tmdbKey(p))}
    </section><section>
    <h3>${t("Afspelen op apparaten")}</h3>
    ${row(t("Jellyfin-app op tv, telefoon of pc"), t("Jellyfin-integratie (in Home Assistant)"), t("de app moet open zijn"), has("jellyfin"))}
    ${row("Chromecast", t("JellyHA voor Jellyfin, de Plex-integratie voor Plex"), t("ook zonder app op het apparaat"), jhKey(p) != null || has("plex"))}
    ${row(t("DLNA-tv, Kodi, Apple TV, Roku"), t("de integratie van het apparaat en de Jellyfin-integratie als mediabron"), t("Home Assistant stuurt de stream naar het apparaat"), has("jellyfin") && [...VIDEO_PF].some(has))}
    ${row(t("Plex-apps"), t("Plex-integratie (in Home Assistant)"), t("de app moet open zijn"), has("plex"))}
    </section><p>${t("Bronnen worden vanzelf herkend en staan standaard allemaal aan; onder Bronnen zet je er een uit.")}</p></div>`;
}

export const mlibStyles = `
  .mlh{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:4px 36px;margin-top:6px}
  .mlh h3{margin:22px 0 4px;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--hc-ink-3)}
  .mlh section>h3:first-child{margin-top:6px}
  .mlh-r{display:grid;grid-template-columns:24px 1fr;gap:12px;padding:12px;border-top:1px solid var(--hc-line)}
  .mlh-r i{color:var(--hc-ink-4);display:flex;padding-top:1px} .mlh-r i.ok{color:var(--hc-ok)}
  .mlh-r ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mlh-r b{display:block;font-size:16px;font-weight:600;color:var(--hc-ink)} .mlh-r small{display:block;font-size:14px;color:var(--hc-ink-2);margin-top:3px;line-height:1.35} .mlh-r span{display:block;font-size:14px;color:var(--hc-ink-3);margin-top:3px;line-height:1.35}
  .mlh p{grid-column:1 / -1;margin:16px 0 0;font-size:14px;color:var(--hc-ink-3)}
  .mlnone{font-size:12px;opacity:.55}
  .card.mlib{grid-template-areas:"i c" ". ." "n n" "s s";grid-template-rows:max-content 1fr max-content max-content;isolation:isolate;overflow:hidden}
  .card.mlib .mlbg{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;display:block;animation:mlin .9s ease both}
  .card.mlib .mlbg.post{object-position:center 20%}
  .card.mlib.solid{backdrop-filter:none;-webkit-backdrop-filter:none}   /* the poster or fanart fills the card: a glass blur under it is never seen */
  .card.mlib::before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(12,12,12,.82),rgba(12,12,12,.15) 55%,rgba(12,12,12,.35));pointer-events:none}
  .card.mlib .n,.card.mlib .s,.card.mlib .c{text-shadow:0 1px 8px rgba(var(--hc-shadow-rgb),calc(.5 * var(--hc-shadow-k)))}
  .card.mlib .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.mlib .s{color:var(--hc-ink-2)}
  @keyframes mlin{from{opacity:0;transform:scale(1.04)}to{opacity:1;transform:none}}
  .card.mlib.mlsel{box-shadow:0 0 0 2px var(--hc-ink),0 10px 30px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)))}
  .card.mlib .c{max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mltitle .sub{max-width:60ch}
  .mltitle .mlsum{margin:8px 0 0;max-width:62ch;font-size:15px;line-height:1.5;color:var(--fg-2);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;cursor:pointer;text-shadow:0 1px 10px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)))}
  .mltitle .mlsum.full{-webkit-line-clamp:6}
  .mltitle .pills{margin-top:14px}
  .mltitle .pills ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .mltitle .pills .mlplay{background:var(--hc-accent);color:var(--hc-on-accent)}
  .mltitle .pills .mldev{position:relative;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px 0 10px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink);font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap}
  .mltitle .pills .mldev .dd{--mdc-icon-size:15px;width:15px;height:15px;opacity:.7;margin-left:-2px}
  .mltitle .pills .mldev select{position:absolute;inset:0;opacity:0;cursor:pointer;font:inherit;width:100%}
  .mltitle .pills .mlnodev{opacity:.75}
  .mltitle h1.long{font-size:clamp(40px,4.8vw,68px);letter-spacing:-2px}
  .mltitle h1.xlong{font-size:clamp(32px,3.6vw,52px);letter-spacing:-1.2px}
  .mltitle .mlfilt{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:18px}
  .mltitle .mlfilt .fi{--mdc-icon-size:20px;width:20px;height:20px;color:var(--fg-2)}
  .mltitle .mlfilt .seg.pseg{height:40px}
  .mltitle .mlfilt .seg.pseg>button:not(.on){color:var(--hc-ink)}   /* the media pages' tabs: full ink, not the More pages' dim labels */
  .mltitle .mlfilt .mlgen{position:relative;display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px 0 12px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink);font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer;white-space:nowrap}
  .mltitle .mlfilt .mlgen.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .mltitle .mlfilt .mlgen ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .mltitle .mlfilt .mlgen .dd{opacity:.7}
  .mltitle .mlfilt .mlgen select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;font:inherit}
${libStyles}
`;

/** the page as the panel lists it (LIB_PAGES in pages.js): in the room bar unless turned off, else under More */
export const MEDIA_PAGE = {
  key: "mediatheek", icon: "mdi:movie-open-outline", name: () => t("Mediatheek"),
  ready: mlibReady, inBar: p => p.config.media?.room !== false, bg: p => libBg(p), room: p => libRoom(p),   // the page itself: libpage.js
};
