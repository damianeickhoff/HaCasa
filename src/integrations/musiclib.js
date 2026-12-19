// The music library: the Music Assistant library as a page of its own (in the room bar or under More) and a home
// tile with the newest albums. Laid out like the Mediatheek (medialib.js): the picked album, playlist, artist or station
// as the big title over its cover, the items as cards in the strip, filters as a segmented bar, plus a search and a speaker
// bar to pick where it plays, couple speakers and set the volume of the whole group.
// Everything goes through Home Assistant's Music Assistant integration, no own connection:
//  · music_assistant.get_library (newest, recently played, favourites, playlists, artists, radio) and .search, both with
//    the config entry of the integration, found from the entity registry of one of its players (or set in the settings)
//  · media_player/browse_media on a Music Assistant player to open an album, playlist or artist (its tracks / albums)
//  · music_assistant.play_media to play now, next or at the end of the queue; media_player.join / unjoin to couple
// Only shown when there is a Music Assistant player. Covers: Music Assistant's own image proxy is http on the local
// network; on an https Home Assistant the browser blocks it, so those items get a coloured placeholder instead.
import { html, nothing, LitElement } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";
import { t, locale } from "../i18n.js";
import { pressDir, ico } from "../cards.js";
import { muPage, mvStyles, featured } from "./mupage.js";
import { soft } from "./stage.js";
import { ingressBase, maOpen } from "./ma-ingress.js";
import { vizOk } from "../visualizer.js";

export const MA = "music_assistant", GROUPING = 524288, PKEY = "hcn:muPlayer", TTL = 10 * 60000;
const dead = s => !s || ["unavailable", "unknown"].includes(s.state);

/** the Music Assistant players, by name: [{ id, name, s }] */
export function muPlayers(p) {
  const st = p.hass.states;
  return Object.values(p.hass.entities || {}).filter(e => e.platform === MA && e.entity_id.startsWith("media_player.") && !e.hidden && !dead(st[e.entity_id]))
    .map(e => ({ id: e.entity_id, s: st[e.entity_id], name: st[e.entity_id].attributes.friendly_name || e.entity_id }))
    // Music Assistant adds a "Dashboard display" player beside the real speaker of each screen, under the same name: one per
    // name, the one Music Assistant runs a queue on (mass_player_type, active_queue) first
    .sort((a, b) => a.name.localeCompare(b.name) || real(b) - real(a))
    .filter((d, i, l) => !i || l[i - 1].name !== d.name);
}
const real = d => (d.s.attributes.mass_player_type ? 2 : 0) + (d.s.attributes.active_queue ? 1 : 0);
export const muReady = p => p.config.music?.off !== true && muPlayers(p).length > 0;

/* the integration's config entry: the services need it. Read once from the entity registry of a player (allowed for every
   user); config.music.entry overrides it */
export const ENTRY = { id: null, busy: false, tried: false };
export function entryId(p) {
  if (p.config.music?.entry) return p.config.music.entry;
  if (ENTRY.id || ENTRY.busy || ENTRY.tried) return ENTRY.id;
  const pl = muPlayers(p)[0]; if (!pl) return null;
  ENTRY.busy = true;
  p.hass.callWS({ type: "config/entity_registry/get", entity_id: pl.id }).then(r => { ENTRY.id = r?.config_entry_id || null; })
    .catch(() => {}).finally(() => { ENTRY.busy = false; ENTRY.tried = true; p.requestUpdate(); });
  return null;
}
export const ask = (p, service, data) => p.hass.callWS({ type: "call_service", domain: MA, service, service_data: { config_entry_id: entryId(p), ...data }, return_response: true }).then(r => r?.response || {});

/* playlists need "Music Assistant Queue Items" (mass_queue, HACS): its get_playlist_tracks gives a playlist's tracks with
   length and position, and its send_command reaches Music Assistant's own API (music/playlists/…) to create a playlist and
   add to it. Without it a playlist still opens through the media browser, only without lengths and editing. Its config
   entry is read once (admins; config.music.queue overrides it) */
const QE = { id: null, busy: false, tried: false };
export function queueId(p) {
  if (p.config.music?.queue) return p.config.music.queue;
  if (QE.id || QE.busy || QE.tried) return QE.id;
  QE.busy = true;
  p.hass.callWS({ type: "config_entries/get", domain: "mass_queue" }).then(r => { QE.id = (r || []).find(e => e.state === "loaded")?.entry_id || null; })
    .catch(() => {}).finally(() => { QE.busy = false; QE.tried = true; p.requestUpdate(); });
  return null;
}
const qask = (p, service, data) => p.hass.callWS({ type: "call_service", domain: "mass_queue", service, service_data: { config_entry_id: queueId(p), ...data }, return_response: true }).then(r => r?.response || {});
/* the answer sits under "result" since mass_queue 1.0.0, under "response" before. 1.0.0 also hands Home Assistant nothing when
   the answer is empty (an empty list, or a command without one, like the heart), which Home Assistant reports as an error
   although the command ran: that is an empty answer here */
const cmd = (p, command, data = {}) => qask(p, "send_command", { command, data }).then(r => "result" in r ? r.result : r.response,
  e => { if (/NoneType/.test(e?.message || "")) return null; throw e; });
const dbId = uri => (String(uri || "").match(/^library:\/\/playlist\/(\d+)$/) || [])[1] || null;
/* the playlists that can take tracks: in the library, not dynamic, on a provider that edits (Music Assistant's own, or a
   streaming service that allows it) */
const PLS = { at: 0, busy: false, items: null };
function editable(p) {
  if (!queueId(p)) return null;
  if (!PLS.busy && Date.now() - PLS.at > TTL) {
    PLS.busy = true; PLS.at = Date.now();
    cmd(p, "music/playlists/library_items", { limit: 500 }).then(r => { PLS.items = (r || []).filter(x => x.is_editable && !x.is_dynamic).map(x => ({ uri: x.uri, name: x.name, id: x.item_id })); })
      .catch(() => { PLS.items = PLS.items || []; }).finally(() => { PLS.busy = false; p.requestUpdate(); });
  }
  return PLS.items;
}
const isEditable = (p, uri) => !!(editable(p) || []).find(x => x.uri === uri);
/* an opened playlist through mass_queue: tracks with length and position (1-based, what removing needs) */
const PLT = new Map();
function plTracks(p, x, c) {
  qask(p, "get_playlist_tracks", { uri: x.uri }).then(r => { c.items = (r.tracks || []).map(k => ({ uri: k.media_content_id, type: "track", name: k.media_title || "", artist: k.media_artist || "",
    album: k.media_album_name || "", img: okImg(k.media_image) || x.img, dur: +k.duration || 0, pos: k.position, fav: !!k.favorite, play: true })).filter(y => y.uri); })
    .catch(() => { OPEN.delete(x.uri); FALLBACK.add(x.uri); }).finally(() => p.requestUpdate());
}
/* an opened album through Music Assistant's own API (mass_queue's send_command): its tracks with number and length; when
   that fails the media browser opens it, without lengths */
function albTracks(p, x, c) {
  const m = String(x.uri).match(/^([^:]+):\/\/album\/(.+)$/);
  cmd(p, "music/albums/album_tracks", { item_id: m[2], provider_instance_id_or_domain: m[1] })
    .then(r => { if (!Array.isArray(r)) throw new Error("no tracks");
      c.items = r.map((k, i) => ({ uri: k.uri, type: "track", name: k.name || "", artist: (k.artists || []).map(a => a.name).filter(Boolean).join(", "), album: x.name,
        img: okImg(k.image?.path || "") || x.img, dur: +k.duration || 0, pos: k.track_number || i + 1, fav: !!k.favorite, play: true })).filter(y => y.uri); })
    .catch(() => { OPEN.delete(x.uri); FALLBACK.add(x.uri); }).finally(() => p.requestUpdate());
}
/* the queue of the speaker that plays (mass_queue): a few tracks before the one playing and what comes after; loaded again
   when the track changes, so the one playing is always in it */
export const QU = { key: "", at: 0, busy: false, items: null, shown: "", moved: "" };
/* mass_queue 1.0.0 keeps its copy of the queue until the number of tracks changes, so after moving or shuffling it still
   gives the old order. From then on (QU.moved) this queue comes from Music Assistant itself, in the same shape */
export const queueMoved = np => { QU.moved = np?.queue || ""; QU.at = 0; };
async function ownQueue(p, np) {
  const q = await cmd(p, "player_queues/get", { queue_id: np.queue }), at = +q?.current_index || 0, offset = Math.max(0, at - 5);
  const r = await cmd(p, "player_queues/items", { queue_id: np.queue, limit: 60, offset });
  const items = (r || []).map(k => { const m = k.media_item || {}, g = [k.image, m.image, ...(m.metadata?.images || [])].find(x => x?.remotely_accessible && x.path);
    return { uri: m.uri || "", type: "track", name: m.name || k.name || "", artist: (m.artists || []).map(a => a.name).filter(Boolean).join(", "), album: m.album?.name || "",
      img: okImg(g?.path || ""), fav: !!m.favorite, qid: k.queue_item_id, play: true, radio: m.media_type === "radio" }; }).filter(y => y.qid && y.uri);
  if (!items.length) throw new Error("no queue");
  return { items, cur: r[at - offset]?.queue_item_id || "" };
}
export function queueList(p) {
  const np = nowPlaying(p); if (!np?.own || !queueId(p)) return null;   // only Music Assistant's own queue; what another app plays has none here
  const key = np.id + "|" + np.title;
  if (!QU.busy && (QU.key !== key || Date.now() - QU.at > 300000)) {   // own changes reset QU.at; changes made elsewhere show within 5 min
    if (QU.key.split("|")[0] !== np.id) QU.items = null;
    QU.busy = true; QU.key = key; QU.at = Date.now();
    // a call can get lost (the connection to Home Assistant drops while it runs): give up after 15 s and ask again later
    const listed = () => p.hass.callWS({ type: "call_service", domain: "mass_queue", service: "get_queue_items", service_data: { entity: np.id, limit_before: 5, limit_after: 54 }, return_response: true })
      .then(r => { const L = ((r?.response || {})[np.id] || []).map(k => ({ uri: k.media_content_id, type: "track", name: k.media_title || "", artist: k.media_artist || "", album: k.media_album_name || "",
        img: okImg(k.media_image), fav: !!k.favorite, qid: k.queue_item_id, play: true, radio: /:\/\/radio\//.test(k.media_content_id || "") })).filter(y => y.qid && y.uri);
        // the one playing: up to five come before it, so it is the last of the first six that is what the player plays. By
        // position, not by name: a radio station's entry is named after the station while the player names the song, and
        // the same station or track can stand in the queue more than once
        let c = -1; for (let i = Math.min(5, L.length - 1); i >= 0 && c < 0; i--) if (L[i].uri === np.uri) c = i;
        return { items: L, cur: c >= 0 ? L[c].qid : "" }; });
    Promise.race([np.queue && QU.moved === np.queue ? ownQueue(p, np).catch(listed) : listed(),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))])
      .then(r => { QU.items = r.items; QU.cur = r.cur; QU.curKey = key; queueCovers(p, np); })   // the covers come in on their own
      .catch(() => { if (!QU.items) QU.at = Date.now() - 300000 + 10000; QU.items = QU.items || null; })   // nothing yet: try again in 10 s
      .finally(() => { QU.busy = false; p.requestUpdate(); });
  }
  return QU.items;
}
/* mass_queue gives no picture for tracks of local providers (Jellyfin, files); Music Assistant's own queue has one for each,
   as an id for its image proxy (reached through the add-on's ingress, like the other covers) */
const COV = new Map();   // queue item id → a cover that loads (or "" when none does), so a track change only fetches the new ones
/* Music Assistant names several pictures per track (its own, the album's, from Jellyfin, TheAudioDB, …); the first is
   often one the source no longer has (a Jellyfin picture with an old key: the proxy answers 404). Each is tried in turn
   with a hidden image, the first that loads is the cover */
const loads = u => new Promise(ok => { const i = new Image(); i.onload = () => ok(true); i.onerror = () => ok(false); i.src = u; });
async function firstLoading(urls) { for (const u of urls) if (await loads(u)) return u; return ""; }
function queueCovers(p, np) {
  const L = QU.items || []; L.forEach(y => { if (!y.img && COV.get(y.qid)) y.img = COV.get(y.qid); });
  const miss = L.map((y, i) => y.img || COV.has(y.qid) ? -1 : i).filter(i => i >= 0); if (!ING.base || !np.queue || !miss.length) return;
  const before = Math.max(0, L.findIndex(y => isNow(np, y))), lo = miss[0], hi = Math.min(miss[miss.length - 1], lo + 59);
  const url = id => `${ING.base}imageproxy/${id}?size=256`;
  return cmd(p, "player_queues/get", { queue_id: np.queue }).then(q => cmd(p, "player_queues/items", { queue_id: np.queue, limit: hi - lo + 1, offset: Math.max(0, (+q?.current_index || 0) - before + lo) }))
    .then(r => {   // nearest to the one playing first, four at a time, and one page update per batch instead of one per cover
      const jobs = (r || []).map(k => { const m = k.media_item || {}, al = m.album || {};
        const ids = [...new Set([k.image, m.image, ...(m.metadata?.images || []), al.image, ...(al.metadata?.images || [])]
          .filter(g => g?.proxy_id && (!g.type || g.type === "thumb")).map(g => g.proxy_id))];
        const i = L.findIndex(x => x.qid === k.queue_item_id); return { qid: k.queue_item_id, urls: ids.slice(0, 6).map(url), d: i < 0 ? 999 : Math.abs(i - before) }; })
        .sort((a, b) => a.d - b.d);
      let dirty = false; const flush = setInterval(() => { if (dirty) { dirty = false; p.requestUpdate(); } }, 400);
      const worker = async () => { for (let j; (j = jobs.shift());) { const u = await firstLoading(j.urls); COV.set(j.qid, u); const y = L.find(x => x.qid === j.qid); if (y && !y.img && u) { y.img = u; dirty = true; } } };
      return Promise.all([worker(), worker(), worker(), worker()]).finally(() => { clearInterval(flush); if (dirty) p.requestUpdate(); });
    })
    .catch(() => {});
}
/* the cover of what plays now: the one found for it in the queue when there is one (the player's own picture can be one
   that does not load), else the player's */
export const nowImg = (p, np) => (QU.items || []).find(y => y.img && isNow(np, y))?.img || np?.img || "";
/* favourite on/off through Music Assistant's own API (mass_queue's send_command), the same commands as the heart in Music
   Assistant's own app (it passes the heart on to providers that keep favourites, Apple Music's "Favourite Songs"). Taking
   it off needs the library id (libUri). The heart flips everywhere on the page, the Favourites view is loaded again */
const libId = uri => String(uri || "").match(/^library:\/\/(\w+)\/(\d+)$/);
const canFav = (p, y) => !!queueId(p) && !!y?.uri && y.type !== "queue";
/* the item's address in the library: a search hit or a track in the queue may come straight from a provider (apple_music://…).
   Music Assistant's library/add_item gives the library item for it, the one already there when there is one (a favourite
   always is: Music Assistant puts it in the library), so taking the heart off works right after it was put on */
const libUri = (p, y) => libId(y.uri) ? Promise.resolve(y.uri) : y.lib ? Promise.resolve(y.lib)
  : cmd(p, "music/library/add_item", { item: y.uri }).then(r => { if (!libId(r?.uri)) throw new Error("not in the library"); return (y.lib = r.uri); });
function toggleFav(p, y) {
  const on = !y.fav, same = x => x === y || x.uri === y.uri || (!!y.lib && x.uri === y.lib) || (!!x.lib && x.lib === y.lib);
  libUri(p, y).then(u => { const m = libId(u); return on ? cmd(p, "music/favorites/add_item", { item: u }) : cmd(p, "music/favorites/remove_item", { media_type: m[1], library_item_id: m[2] }); })
    .then(() => { y.fav = on; LIB.delete("fav"); [...LIB.values(), ...SRCH.values(), ...OPEN.values()].forEach(c => (c.items || []).forEach(x => { if (same(x)) x.fav = on; }));
      (QU.items || []).forEach(x => { if (same(x)) x.fav = on; }); p.showToast?.(on ? t("Aan favorieten toegevoegd") : t("Uit favorieten gehaald"), 2000, "ok"); p.requestUpdate(); })
    .catch(() => p.showToast?.(t("Favoriet aanpassen lukte niet"), 3500));
}
export const favBtn = (p, y) => canFav(p, y) ? html`<button class=${classMap({ fav: true, on: !!y.fav })} title=${y.fav ? t("Uit favorieten") : t("Aan favorieten")} @click=${ev => { ev.stopPropagation(); toggleFav(p, y); }}><ha-icon icon=${y.fav ? "mdi:heart" : "mdi:heart-outline"}></ha-icon></button>`
  : y?.fav ? html`<ha-icon class="fav" icon="mdi:heart"></ha-icon>` : nothing;
const forget = uri => { OPEN.delete(uri); PLS.at = 0; LIB.delete("playlists"); };
/** add a track or an album (Music Assistant unwraps it into its tracks) to a playlist; a new one is made first when asked */
async function addTo(p, x, pl, name) {
  try {
    if (!pl) { const made = await cmd(p, "music/playlists/create_playlist", { name }); pl = { uri: made?.uri, name: made?.name || name, id: made?.item_id }; }
    if (!pl?.id) throw new Error("no playlist");
    await cmd(p, "music/playlists/add_playlist_tracks", { db_playlist_id: pl.id, uris: [x.uri] });
    p.showToast?.(t("Toegevoegd aan {n}", { n: pl.name }), 2500, "ok");
    forget(pl.uri); setTimeout(() => { forget(pl.uri); p.requestUpdate(); }, 4000);   // Music Assistant adds in the background
  } catch { p.showToast?.(t("Toevoegen aan de playlist lukte niet"), 3500); }
}
function removeFrom(p, list, y) {
  const id = dbId(list.uri); if (!id || !y.pos) return;
  p.openPopup({ type: "confirm", title: t("Uit de playlist"), big: y.name, sub: t("Uit {n} halen?", { n: list.name }), okLabel: t("Verwijderen"),
    // through Music Assistant's own command: the action of mass_queue 1.0.0 no longer takes a list of positions
    ok: () => cmd(p, "music/playlists/remove_playlist_tracks", { db_playlist_id: id, positions_to_remove: [y.pos] }).then(() => { forget(list.uri); setTimeout(() => { forget(list.uri); p.requestUpdate(); }, 4000); set(p, { sel: null }); p.showToast?.(t("Verwijderd uit {n}", { n: list.name }), 2500, "ok"); })
      .catch(() => p.showToast?.(t("Verwijderen lukte niet"), 3500)) });
}
/** the playlist picker (popup "mupl"): the playlists that take tracks, and a field to make a new one */
export function muPlaylists(p, x) {
  if (!x) return nothing;
  const list = editable(p), go = pl => { p.popup = null; addTo(p, x, pl); };
  const make = ev => { const inp = ev.target.closest(".mupl").querySelector("input"), name = inp.value.trim(); if (!name) { inp.focus(); return; } p.popup = null; addTo(p, x, null, name); };
  return html`<div class="musl mupl">
    ${list == null ? html`<div class="musr"><span>${t("laden…")}</span></div>` : list.map(pl => html`<div class="musr"><button class="pick" @click=${() => go(pl)}><ha-icon icon="mdi:playlist-music"></ha-icon><span><b>${pl.name}</b></span></button><span></span></div>`)}
    ${list && !list.length ? html`<div class="musr"><small>${t("Geen playlist die je kunt aanvullen: maak er hier een")}</small></div>` : nothing}
    <h3>${t("Nieuwe playlist")}</h3>
    <div class="munew"><input type="text" placeholder=${t("Naam")} @keydown=${ev => { ev.stopPropagation(); if (ev.key === "Enter") make(ev); }}><button @click=${make}><ha-icon icon="mdi:plus"></ha-icon><span>${t("Maken")}</span></button></div>
  </div>`;
}

/** a picture straight from where Music Assistant says it is: the provider (Apple Music, theaudiodb, fanart …) or Music
 *  Assistant's own image proxy. That one is http on the local network (http://<host>:8095/imageproxy/…), which an https
 *  Home Assistant may not load; when Music Assistant runs as an app in Home Assistant, the same proxy is reached through the
 *  app's ingress under Home Assistant's own address, like Music Assistant's panel in the sidebar does (ma-ingress.js).
 *  Without it an http picture loads only when the panel is on http */
const ING = { base: "", tried: false };   // sizes Music Assistant's proxy takes: 0 (original), 80, 160, 256, 512, 1024
function ingress(p) {
  if (ING.tried || !maOpen(p.hass)) return;
  ING.tried = true;
  ingressBase(p.hass).then(b => { ING.base = b || ""; QU.at = 0; LIB.clear(); SRCH.clear(); OPEN.clear(); p.requestUpdate(); }).catch(() => { setTimeout(() => { ING.tried = false; p.requestUpdate(); }, 30000); });   // try again later (the add-on restarting)
}
export const okImg = u => {
  if (typeof u !== "string" || !u) return "";
  if (/^https:\/\//.test(u) || /^(data:|\/)/.test(u)) return u;
  if (ING.base && /^http:\/\/[^/]+\/imageproxy\b/.test(u)) return ING.base + u.replace(/^http:\/\/[^/]+\//, "").replace(/([?&]size=)0\b/, "$1512");
  return /^http:\/\//.test(u) && location.protocol === "http:" ? u : "";
};
/* pictures that failed to load (Music Assistant keeps a reference to an image that is gone: its proxy answers 404). A card
   tests its picture with a hidden <img>; a failed one is remembered for the session and the card shows the generic cover */
export const BAD = new Set();
export const ICON = { album: "mdi:album", playlist: "mdi:playlist-music", artist: "mdi:account-music", radio: "mdi:radio", track: "mdi:music-note", podcast: "mdi:podcast", audiobook: "mdi:book-music" };
/** the cover of an item: its picture (tested), else a generic one in a colour from its name with the icon of its kind */
export function cover(p, y, cls = {}) {
  const img = y.img && !BAD.has(y.img) ? y.img : "";
  if (img) return html`<div class=${classMap({ mlbg: true, ...cls })} style=${`background-image:url("${img}")`}></div><img class="muprobe" src=${img} alt="" @error=${() => { BAD.add(img); p.requestUpdate(); }}>`;
  return html`<div class="mlbg muph" style=${`--h:${hue(y.name)}`}><ha-icon icon=${ICON[y.type] || "mdi:music"}></ha-icon></div>`;
}
export const KIND = { queue: "Wachtrij", album: "Album", playlist: "Playlist", artist: "Artiest", radio: "Radiozender", track: "Nummer", podcast: "Podcast", audiobook: "Luisterboek" };
export const muItem = x => ({ uri: x.uri, type: x.media_type, name: x.name || "", artist: (x.artists || []).map(a => a.name).filter(Boolean).join(", ") || x.owner || x.publisher || (x.authors || []).filter(a => typeof a === "string").join(", ") || "",
  album: x.album?.name || "", img: okImg(x.image), fav: !!x.favorite, year: x.year || "" });

/* the views: each one library request, kept 10 minutes. Empty ones (no favourites, no stations) are left out of the bar */
export const VIEWS = [
  ["new", "Nieuw", { media_type: "album", order_by: "timestamp_added_desc" }],
  ["recent", "Laatst gehoord", { media_type: "album", order_by: "last_played_desc" }],
  ["fav", "Favorieten", [{ media_type: "album", favorite: true, order_by: "timestamp_added_desc", limit: 30 }, { media_type: "track", favorite: true, order_by: "timestamp_added_desc", limit: 50 }]],   // albums, then tracks with a heart
  ["playlists", "Playlists", { media_type: "playlist", order_by: "last_played_desc" }],
  ["artists", "Artiesten", { media_type: "artist", order_by: "name" }],
  ["radio", "Radio", { media_type: "radio", order_by: "name" }],
  ["podcasts", "Podcasts", { media_type: "podcast", order_by: "name" }],   // podcasts and audiobooks: only in the bar when the library has some
  ["audiobooks", "Luisterboeken", { media_type: "audiobook", order_by: "name" }],
];
export const LIB = new Map();
export function view(p, key) {
  ingress(p);
  const v = VIEWS.find(x => x[0] === key); if (!v || !entryId(p)) return null;
  const c = LIB.get(key) || { at: 0, busy: false, items: null };
  if (!c.busy && Date.now() - c.at > TTL) {
    c.busy = true; c.at = Date.now(); LIB.set(key, c);
    Promise.all([].concat(v[2]).map(q => ask(p, "get_library", { limit: 60, ...q }))).then(rs => { c.items = rs.flatMap(r => r.items || []).map(muItem).filter(x => x.uri && x.name); c.err = null; })
      .catch(e => { c.items = c.items || []; c.err = String(e?.message || e?.code || e || "?"); }).finally(() => { c.busy = false; p.requestUpdate(); });
  }
  return c.items;
}
/* the search: the library and Music Assistant's providers, one request per query */
const SRCH = new Map();
export function search(p, q) {
  ingress(p);
  let c = SRCH.get(q);
  if (!c) { c = { items: null }; SRCH.set(q, c);
    ask(p, "search", { name: q, limit: 8 }).then(r => { c.items = ["artists", "albums", "playlists", "tracks", "radio", "podcasts", "audiobooks"].flatMap(k => (r[k] || []).map(muItem)).filter(x => x.uri && x.name); })
      .catch(() => { c.items = []; }).finally(() => p.requestUpdate()); }
  return c.items;
}
/* an opened album, playlist or artist: its children through the media browser of a Music Assistant player ("Artist - Title"
   for tracks); kept for the session */
const OPEN = new Map(), FALLBACK = new Set();
const splitTitle = s => { const m = String(s || "").match(/^(.+?) - (.+)$/); return m ? { artist: m[1], name: m[2] } : { artist: "", name: String(s || "") }; };
export function children(p, x) {
  let c = OPEN.get(x.uri); const pl = target(p);
  if (!c && x.type === "playlist" && !queueId(p) && !p.config.music?.queue && !QE.tried) return null;   // wait until it is known whether mass_queue is there
  if (!c && x.type === "podcast") return podEpisodes(p, x);
  if (!c && x.type === "playlist" && queueId(p) && !FALLBACK.has(x.uri)) { c = { items: null }; OPEN.set(x.uri, c); plTracks(p, x, c); return null; }
  if (!c && x.type === "album" && queueId(p) && !FALLBACK.has(x.uri) && /^[^:]+:\/\/album\/.+$/.test(x.uri)) { c = { items: null }; OPEN.set(x.uri, c); albTracks(p, x, c); return null; }
  if (!c && pl) { c = { items: null }; OPEN.set(x.uri, c);
    p.hass.callWS({ type: "media_player/browse_media", entity_id: pl.id, media_content_id: x.uri, media_content_type: x.type })
      .then(r => { c.items = (r?.children || []).map(k => { const exp = k.can_expand && k.media_class !== "track", nm = exp ? { name: k.title, artist: x.type === "artist" ? x.name : "" } : splitTitle(k.title);
        return { uri: k.media_content_id, type: exp ? (k.media_class === "playlist" ? "playlist" : "album") : "track", ep: x.type === "podcast", ...nm, img: okImg(k.thumbnail) || x.img, play: k.can_play, open: exp }; }); })
      .catch(() => { c.items = []; }).finally(() => p.requestUpdate()); }
  return c?.items ?? null;
}

/* a podcast's episodes: Home Assistant's media browser does not open podcasts, so they come from Music Assistant through
   mass_queue (newest first, the 80 newest); without mass_queue a podcast only plays */
const imgOf = k => (k.metadata?.images || []).map(g => g.path).find(u => /^https:\/\//.test(u || "")) || "";
/* a podcast's episodes, newest first, with what Music Assistant knows about listening: fully played, or where it stopped */
function loadEps(p, x) {
  let c = OPEN.get(x.uri);
  if (c?.load) return c.load;
  c = c || { items: null }; OPEN.set(x.uri, c);
  const m = String(x.uri).match(/^([^:]+):\/\/podcast\/(.+)$/) || [];
  c.load = cmd(p, "music/podcasts/podcast_episodes", { item_id: m[2], provider_instance_id_or_domain: m[1] })
    .then(r => { c.items = (r || []).slice(0, 80).map(k => { const dur = +k.duration || 0, res = (+k.resume_position_ms || 0) / 1000;
      return { uri: k.uri, type: "track", ep: true, name: k.name || "", artist: x.name, img: okImg(imgOf(k)) || x.img, dur, done: k.fully_played === true,
        left: !k.fully_played && res > 30 && dur > res ? dur - res : 0,
        pos: k.metadata?.release_date ? new Date(k.metadata.release_date).toLocaleDateString(locale(), { day: "numeric", month: "short" }) : "", play: true }; }).filter(y => y.uri); })
    .catch(() => { c.items = []; }).finally(() => p.requestUpdate()).then(() => c.items);
  return c.load;
}
function podEpisodes(p, x) {
  const c = OPEN.get(x.uri);
  if (!c) { if (!queueId(p)) return QE.tried || p.config.music?.queue ? [] : null; loadEps(p, x); return null; }
  return c.items;
}

/* where new music plays: the speaker picked on the page (kept per browser), unless the music is on another one by now; else
   the one that plays, else the first. A player in a group plays through its leader (the first of group_members) */
export function target(p) {
  const list = muPlayers(p); if (!list.length) return null;
  let want = null; try { want = localStorage.getItem(PKEY); } catch {}
  const by = id => list.find(d => d.id === id), live = heard(p).filter(e => e.playing && e.speaker).map(e => e.speaker);
  if (by(want) && (want === p._muPick || !live.length || live.some(id => groupOf(p, id).includes(want)))) return by(want);
  return by(live[0]) || by(want) || list[0];
}
export const pickPlayer = (p, id) => { try { localStorage.setItem(PKEY, id); } catch {} p._muPick = id; p._muNow = null; p.requestUpdate(); };
export const leaderOf = (p, id) => { const m = p.hass.states[id]?.attributes.group_members || []; return m.length > 1 && m.includes(id) ? m[0] : id; };
export const groupOf = (p, id) => { const lead = leaderOf(p, id), m = p.hass.states[lead]?.attributes.group_members || []; return m.length > 1 ? m.filter(x => p.hass.states[x]) : [id]; };
/* the queue on the page is that of what plays, which need not be the speaker new music goes to */
const queueOn = (p, pl) => { const np = nowPlaying(p); return np?.own ? np.id : leaderOf(p, pl.id); };
/* a podcast episode goes without a media type (play_media has none for it): Music Assistant finds it from the uri */
export function play(p, x, enqueue = "play") {
  const pl = target(p); if (!pl || !x?.uri) return;
  // a podcast plays its newest episode not yet heard (Music Assistant goes on where it stopped), not the whole feed
  if (x.type === "podcast" && enqueue === "play" && queueId(p) && !x.whole) { loadEps(p, x).then(eps => { const y = (eps || []).find(e => !e.done) || eps?.[0]; play(p, y || { ...x, whole: true }); }); return; }
  if (x.qid && enqueue === "play") { p.call("mass_queue", "play_queue_item", { entity: queueOn(p, pl), queue_item_id: x.qid }).catch(() => {}); return; }
  const done = p.call(MA, "play_media", { entity_id: leaderOf(p, pl.id), media_id: x.uri, ...(x.ep ? {} : { media_type: x.type }), enqueue });
  done.then(() => p.showToast?.(enqueue === "play" ? t("Speelt op {n}", { n: pl.name }) : enqueue === "next" ? t("Speelt hierna op {n}", { n: pl.name }) : t("Achteraan in de wachtrij op {n}", { n: pl.name }), 2500, "ok")).catch(() => {});
}

/* the page's state, kept for the browser session: p._mu = { view, q, sel (uri), open (uri of the opened container) } */
/* kept in sessionStorage too, so a reload of the page comes back to the same album, view and opened list */
const SKEY = "hcn:mu";
export const st = p => { if (!p._mu) { try { p._mu = JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch {} p._mu = p._mu || { view: "home" }; } return p._mu; };
export const set = (p, o) => { p._muAt = Date.now(); p._muEnter = 0; p._mu = { ...st(p), ...o }; try { sessionStorage.setItem(SKEY, JSON.stringify(p._mu)); } catch {} p.requestUpdate(); };
/* opening an album, playlist or artist is one step deeper; from an opened one (an artist's album) the one before is kept,
   so "back" goes one step up (the artist), not straight to the view */
export function openIt(p, y) { const s = st(p); set(p, { open: y.uri, openItem: y, sel: null, back: s.open && s.openItem ? [...(s.back || []), { open: s.open, openItem: s.openItem }] : [] }); }
export function goBack(p) {
  const s = st(p), b = [...(s.back || [])], prev = b.pop();
  set(p, prev ? { open: prev.open, openItem: prev.openItem, sel: s.open, back: b } : { open: null, openItem: null, sel: s.openItem?.uri || null, back: [] });
}
function current(p) {
  const s = st(p), np = nowPlaying(p);
  if (s.view === "queue" && !s.q && !s.open && np && queueId(p)) {   // the queue: its own head on the right, the one playing picked
    const list = queueList(p), head = { uri: "queue:", type: "queue", name: t("Wachtrij"), artist: target(p)?.name || "", img: nowImg(p, np) };
    return { s, vk: "queue", base: list, list, openItem: head, sel: (list || []).find(x => x.uri === s.sel) || (list || []).find(y => isNow(np, y)) || head };
  }
  const vk = s.view === "queue" ? "new" : s.view, base = s.q ? search(p, s.q) : view(p, vk);
  const openItem = s.open ? s.openItem : null, list = openItem ? children(p, openItem) : base;
  // opened: a picked track, else the album / playlist / artist itself; otherwise the picked item or the first
  const sel = (list || []).find(x => x.uri === s.sel) || openItem || (list || [])[0] || null;
  return { s, vk, base, list, openItem, sel };
}
/** the page background: the cover of the opened album, else of what plays, blurred (see .bg.mublur in stage.js) */
export function muBg(p) { const c = current(p), ok = u => u && !BAD.has(u) ? u : "";
  return soft(p, ok(c.s.open && c.openItem?.img) || ok(nowImg(p, nowPlaying(p))) || ok(c.sel?.img) || ok(featured(p)?.img) || ""); }   // nothing plays: the album the page shows (mupage.js)
/** home card: the newest albums in turn (every 10 s), the cover over the whole card */
export function muCard(p) {
  const nw = view(p, "new"), key = nw && !nw.length ? "playlists" : "new", items = ((key === "new" ? nw : view(p, key)) || []).slice(0, 8);
  if (!items.length) return null;
  const x = items[Math.floor(Date.now() / 10000) % items.length];
  return html`<div class="card mlib mu solid" ${pressDir(p, { tap: () => { p._mu = null; set(p, { view: "home", q: null, open: canOpen(x) ? x.uri : null, openItem: canOpen(x) ? x : null, sel: null, back: [] }); p.goPath("__muziek__"); } })}>
    ${keyed(x.uri, cover(p, x))}
    <div class="i">${ico("mdi:music-box-multiple-outline", "music")}</div>
    <div class="c">${t(key === "new" ? "Nieuw in de muziek" : "Playlists")}</div>
    <div class="n">${x.name}</div>
    <div class="s">${x.artist}</div>
  </div>`;
}
export const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };

/** the speaker list (popup "muspk"): the speakers of the current group first, then the rest; a tap on a name plays there from
 *  now on, the link button couples a speaker to that group or takes it out, each with its own volume */
export function muSpeakers(p) {
  const list = muPlayers(p), pl = target(p); if (!pl) return nothing;
  const lead = leaderOf(p, pl.id), grp = groupOf(p, pl.id);
  const can = id => (+p.hass.states[id]?.attributes.supported_features & GROUPING) > 0;
  const pick = id => { OPEN.clear(); pickPlayer(p, id); }, np = nowPlaying(p);
  const link = id => grp.includes(id) ? p.call("media_player", "unjoin", { entity_id: id }) : p.call("media_player", "join", { entity_id: lead, group_members: [id] });
  const sub = d => { const a = d.s.attributes; return d.s.state === "playing" ? [a.media_title, a.media_artist].filter(Boolean).join(" · ") || t("Speelt af") : d.s.state === "paused" ? t("Gepauzeerd") : d.s.state === "off" ? t("Uit") : t("Inactief"); };
  const row = d => { const me = d.id === pl.id, inG = grp.includes(d.id), v = d.s.attributes.volume_level;
    return html`<div class=${classMap({ musr: true, me, grp: inG })}>
      <button class="pick" @click=${() => pick(d.id)}><i class=${classMap({ dot: true, on: me, play: d.s.state === "playing" })}></i><span><b>${d.name}</b><small>${playsOn(p, np, d.id) ? t("speelt hier") : me ? t("gekozen") : inG ? t("gekoppeld") : sub(d)}</small></span></button>
      ${!me && can(d.id) && can(pl.id) ? html`<button class=${classMap({ ln: true, on: inG })} title=${inG ? t("Loskoppelen") : t("Koppelen aan {n}", { n: pl.name })} @click=${() => link(d.id)}><ha-icon icon=${inG ? "mdi:link-variant" : "mdi:link-variant-plus"}></ha-icon></button>` : html`<span></span>`}
      ${v != null ? html`<input type="range" min="0" max="100" .value=${String(Math.round(v * 100))} @change=${ev => p.call("media_player", "volume_set", { entity_id: d.id, volume_level: +ev.target.value / 100 })}>` : nothing}
    </div>`; };
  const inGroup = list.filter(d => grp.includes(d.id)), rest = list.filter(d => !grp.includes(d.id));
  return html`<div class="musl">
    ${inGroup.map(row)}
    ${rest.length ? html`<h3>${t("Andere speakers")}</h3>${rest.map(row)}` : nothing}
  </div>`;
}

const norm = v => String(v || "").toLowerCase().replace(/\s*[([].*?[)\]]\s*/g, " ").replace(/\s+/g, " ").trim();
export const mmss = sec => { const n = Math.max(0, Math.round(sec || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };

/* every player in the house that plays music, not only Music Assistant's: music started in the Spotify app, cast to a speaker
   or sent through Spotify Connect leaves Music Assistant's own player on "idle", and the page then showed no player at all.
   A TV or a video app is not music. The content type alone does not tell: Music Assistant calls everything on its players
   music (a series on an Apple TV too), and a Chromecast calls Spotify video, so the app's name goes first */
const MUSIC_APP = /music|spotify|tidal|deezer|qobuz|soundcloud|tune ?in|radio|sonos|plexamp|napster|audible|podcast|pocket ?casts|bandcamp|roon|squeezebox/i;
const VIDEO_APP = /netflix|hbo|disney|prime ?video|amazonvideo|youtube|viaplay|videoland|skyshowtime|\bnpo\b|ziggo|\bkijk\b|jellyfin|\bemby\b|\bplex\b|kodi|twitch|hulu|\btv\b|tvairplay|hdmi|playtv/i;
const platOf = (p, id) => p.hass.entities?.[id]?.platform || "";
function isMusic(p, s) {
  const a = s.attributes, ct = a.media_content_type || "", ma = platOf(p, s.entity_id) === MA, app = [a.app_name, a.source, a.app_id].filter(Boolean).join(" ");
  if (!a.media_title || ["tvshow", "season", "episode", "movie", "channel", "image", "game"].includes(ct)) return false;
  if (a.active_queue || MUSIC_APP.test(app)) return true;
  if (!ma && ["music", "track", "album", "artist", "playlist", "podcast", "audiobook"].includes(ct)) return true;
  return !VIDEO_APP.test(app) && a.device_class !== "tv" && !!a.media_artist && !!a.media_album_name;
}
const stamp = s => Date.parse(s.last_updated || s.last_changed || "") || 0;
const songOf = a => norm(a.media_title) + "|" + norm(String(a.media_artist || "").split(/[,/&;]| feat/i)[0]);
/* which Music Assistant speaker an outside player sounds on: the one that plays the same song, the one with the same name (its
   Chromecast, or the device Spotify says it plays on), or the one that was playing this song when it went over to Spotify
   Connect. The last is only known at that moment, so it is kept until the player moves on to another device */
const ON = new Map();
function speakerOf(p, s, same, list) {
  const a = s.attributes, src = a.source || "", hit = same.find(x => platOf(p, x.entity_id) === MA) ; if (hit) return hit.entity_id;
  const named = list.find(d => d.name === a.friendly_name || (src && d.name === src)); if (named) return named.id;
  const kept = ON.get(s.entity_id); if (kept?.src === src && p.hass.states[kept.id]) return kept.id;
  const song = songOf(a), was = list.filter(d => d.s.attributes.media_title && songOf(d.s.attributes) === song && Math.abs(stamp(d.s) - stamp(s)) < 15 * 60000).sort((x, y) => stamp(y.s) - stamp(x.s))[0];
  if (was) ON.set(s.entity_id, { src, id: was.id });
  return was?.id || null;
}
const HEARD = new WeakMap();   // one list per state of Home Assistant: a page asks many times
export function heard(p) {
  const kept = HEARD.get(p.hass); if (kept) return kept;
  const st = p.hass.states, songs = new Map(), list = muPlayers(p);
  for (const id in st) { if (!id.startsWith("media_player.")) continue; const s = st[id];
    if (!["playing", "paused", "buffering"].includes(s.state) || p.hass.entities?.[id]?.hidden || !isMusic(p, s)) continue;
    if (leaderOf(p, id) !== id && ["playing", "paused"].includes(st[leaderOf(p, id)]?.state)) continue;   // plays along in a group: the leader stands for it
    const k = songOf(s.attributes); (songs.get(k) || songs.set(k, []).get(k)).push(s); }
  // the same song on several entities (Spotify, the Chromecast it plays on, Music Assistant's player for that one) is one player:
  // Music Assistant's own queue first, then Spotify (it can shuffle and repeat), then Music Assistant watching along, then the rest
  const live = s => s.state !== "paused", rank = s => s.attributes.active_queue ? 4 : platOf(p, s.entity_id) === "spotify" ? 3 : platOf(p, s.entity_id) === MA ? 2 : 1;
  const out = [...songs.values()].map(same => { same.sort((a, b) => live(b) - live(a) || rank(b) - rank(a) || stamp(b) - stamp(a)); const s = same[0], ma = platOf(p, s.entity_id) === MA;
    const speaker = ma ? s.entity_id : speakerOf(p, s, same.filter(x => live(x) === live(s)), list);
    return { id: s.entity_id, s, ma, own: ma && !!s.attributes.active_queue, playing: live(s), speaker, rank: rank(s),
      on: speaker ? groupOf(p, speaker).map(id => st[id]?.attributes.friendly_name || id).join(" + ") : s.attributes.source && rank(s) === 3 ? s.attributes.source : s.attributes.friendly_name || s.entity_id }; })
    .sort((a, b) => b.playing - a.playing || b.rank - a.rank || stamp(b.s) - stamp(a.s));
  HEARD.set(p.hass, out); return out;
}
/* what the page shows as playing: the one picked there, the chosen speaker, else the first that plays; nothing plays: what was
   paused on the chosen speaker, or anywhere in the last half hour. Music Assistant gives a length only for the playing track,
   not in the library */
export function nowPlaying(p) {
  const list = heard(p); if (!list.length) return null;
  const pl = target(p), lead = pl ? leaderOf(p, pl.id) : "", mine = e => e.id === lead || (!!e.speaker && leaderOf(p, e.speaker) === lead), live = list.filter(e => e.playing);
  const e = live.find(x => x.id === p._muNow) || live.find(mine) || live[0] || list.find(mine) || list.find(x => Date.now() - stamp(x.s) < 30 * 60000); if (!e) return null;
  const { s, speaker, own, ma, on } = e, a = s.attributes, f = a.supported_features, can = bit => f == null || (+f & bit) > 0;
  return { playing: e.playing, title: norm(a.media_title), album: norm(a.media_album_name), dur: +a.media_duration || 0, pos0: +a.media_position || 0, at: a.media_position_updated_at || "", id: s.entity_id, speaker, own, ma, on,
    name: a.media_title, artist: a.media_artist || "", uri: a.media_content_id || "", albumName: a.media_album_name || "", queue: a.active_queue || "", img: okImg(a.entity_picture), seek: (+f & 2) > 0,
    app: own ? "" : [a.app_name, a.source, a.app_id].map(v => (String(v || "").match(/spotify|tidal|deezer|qobuz|soundcloud|tunein|sonos|plexamp|audible|youtube music|apple music/i) || [])[0]).find(Boolean) || (platOf(p, s.entity_id) === "spotify" ? "Spotify" : ""),
    canPrev: can(16), canNext: can(32), canPlay: can(1) || can(16384),
    shuffle: a.shuffle, repeat: a.repeat, canShuffle: (+f & 32768) > 0 && a.shuffle != null, canRepeat: (+f & 262144) > 0 && a.repeat != null };
}
/** the music is heard on this speaker */
export const playsOn = (p, np, id) => !!np?.playing && !!np.speaker && groupOf(p, np.speaker).includes(id);
/* the time line counts on its own: an element that redraws only itself once a second, so the page is not built anew
   every second while music plays (that was a whole-page render per second, the most expensive thing on a wall tablet) */
class MuSeek extends LitElement {
  static properties = { np: { attribute: false } };
  createRenderRoot() { return this; }   // light DOM: the page's .mutl styles reach it
  connectedCallback() { super.connectedCallback(); this._t = setInterval(() => { if (this.np?.playing && !this._drag) this.requestUpdate(); }, 1000); }
  disconnectedCallback() { super.disconnectedCallback(); clearInterval(this._t); }
  render() {
    const np = this.np; if (!np?.dur) return nothing;
    const run = np.playing && np.at ? (Date.now() - new Date(np.at)) / 1000 : 0, now = Date.now();
    let pos = np.pos0 + run;
    // after a jump the player reports its new place only a moment later: until it does (or for 8 s), count on from where
    // the jump went, so the line does not fall back to the old place first
    const sk = this._sk;
    if (sk) { const there = sk.v + (np.playing ? (now - sk.at) / 1000 : 0);
      if (now - sk.at > 8000 || (np.at !== sk.npAt && Math.abs(pos - there) < 3)) this._sk = null; else pos = there; }
    if (this._drag && this._dv != null) pos = this._dv;   // while dragging: the times and the bar follow the finger, and an update in between does not pull the knob back
    pos = Math.min(np.dur, Math.max(0, pos));
    const end = () => { this._drag = false; this._dv = null; }, jump = v => { end(); this._sk = { v, at: Date.now(), npAt: this.np?.at }; this.go?.(v); this.requestUpdate(); };
    // dragged by hand, not by the browser's range input: iOS moves a range only from its own (here invisible) knob, so a
    // finger on the line did nothing. Down anywhere on the line puts the knob there, it follows the finger, release jumps
    const down = ev => {
      if (!np.seek || ev.button > 0) return; ev.stopPropagation(); ev.preventDefault();
      const bar = ev.currentTarget, at = e => { const r = bar.getBoundingClientRect(); return Math.round(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * (this.np?.dur || np.dur)); };
      try { bar.setPointerCapture(ev.pointerId); } catch { }
      this._drag = true; this._dv = at(ev); this.requestUpdate();
      const move = e => { e.stopPropagation(); this._dv = at(e); this.requestUpdate(); };
      const off = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", up); bar.removeEventListener("pointercancel", cancel); };
      const up = e => { e.stopPropagation(); off(); jump(at(e)); }, cancel = () => { off(); end(); this.requestUpdate(); };
      bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", up); bar.addEventListener("pointercancel", cancel);
    };
    return html`<span class="tm">${mmss(pos)}</span>
      <span class=${np.seek ? "bar sk" : "bar"} style=${`--p:${pos / np.dur * 100}%`} @pointerdown=${down}>${np.seek ? html`<input type="range" tabindex="0" aria-label=${t("Positie")} min="0" max=${Math.round(np.dur)} step="1" .value=${String(Math.round(pos))}
        @change=${ev => jump(+ev.target.value)}>` : nothing}</span>
      <span class="tm">-${mmss(np.dur - pos)}</span>`;
  }
}
if (!customElements.get("hcn-museek")) customElements.define("hcn-museek", MuSeek);
/** the time line of what plays now: elapsed, a bar to seek in (sent on release, when the player can) and what is left */
export function seekBar(p, np) {
  if (!np?.dur) return nothing;
  const stop = ev => ev.stopPropagation();
  return html`<hcn-museek class="mutl" .np=${np} .go=${v => p.call("media_player", "media_seek", { entity_id: np.id, seek_position: v })}
    @click=${stop} @pointerdown=${stop} @pointerup=${stop} @touchstart=${stop} @contextmenu=${stop}></hcn-museek>`;
}
export const isNow = (np, y) => !!np && (y.qid && QU.cur && QU.curKey === np.id + "|" + np.title ? y.qid === QU.cur
  : y.type === "radio" || y.radio ? y.uri === np.uri : y.type === "track" ? norm(y.name) === np.title : y.type === "album" && !!np.album && norm(y.name) === np.album);
export const hm = sec => { const m = Math.round(sec / 60); return m < 60 ? t("{m} min", { m }) : t("{h} u {m} min", { h: Math.floor(m / 60), m: m % 60 }); };

export const canOpen = y => ["album", "playlist", "artist", "podcast"].includes(y.type);
export const thumb = (y, cls = "") => y.img && !BAD.has(y.img) ? html`<i class=${`th ${cls}`} style=${`background-image:url("${y.img}")`}></i>` : html`<i class=${`th muph ${cls}`} style=${`--h:${hue(y.name)}`}><ha-icon icon=${ICON[y.type] || "mdi:music"}></ha-icon></i>`;
/** the queue buttons for an item: play next / at the end, to a playlist, out of an own playlist (icon buttons) */
export function itemActs(p, y, { list = null, withPlay = false } = {}) {
  const b = (icon, tip, go) => html`<button title=${tip} @click=${ev => { ev.stopPropagation(); go(); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`${withPlay ? html`<button class="go" @click=${ev => { ev.stopPropagation(); play(p, y); }}><ha-icon icon="mdi:play"></ha-icon><span>${y.type === "podcast" && queueId(p) ? t("Nieuwste aflevering") : t("Afspelen")}</span></button>` : nothing}
    ${y.type !== "radio" ? html`${b("mdi:playlist-play", t("Als volgende"), () => play(p, y, "next"))}${b("mdi:playlist-plus", t("In de wachtrij"), () => play(p, y, "add"))}` : nothing}
    ${queueId(p) && ["track", "album"].includes(y.type) ? b("mdi:music-note-plus", t("Aan playlist"), () => p.openPopup({ type: "mupl", item: y })) : nothing}
    ${list && y.pos && isEditable(p, list.uri) ? b("mdi:playlist-remove", t("Uit playlist"), () => removeFrom(p, list, y)) : nothing}`;
}

/** the buttons for a track in the queue (mass_queue): play it, move it to play next, up, down, take it out; to a playlist.
 *  The one playing only gets the playlist button */
export function queueActs(p, y, now) {
  const pl = target(p); if (!pl) return nothing;
  const go = (svc, msg) => p.call("mass_queue", svc, { entity: queueOn(p, pl), queue_item_id: y.qid })
    .then(() => { if (svc.startsWith("move_")) queueMoved(nowPlaying(p)); QU.at = 0; if (svc === "remove_queue_item") set(p, { sel: null }); else p.requestUpdate(); if (msg) p.showToast?.(msg, 2000, "ok"); }).catch(() => {});
  const b = (icon, label, fn) => html`<button title=${label} @click=${ev => { ev.stopPropagation(); fn(); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`${now ? nothing : html`${b("mdi:play", t("Afspelen"), () => go("play_queue_item"))}${b("mdi:playlist-play", t("Als volgende"), () => go("move_queue_item_next", t("Speelt hierna op {n}", { n: pl.name })))}
    ${b("mdi:chevron-up", t("Omhoog"), () => go("move_queue_item_up"))}${b("mdi:chevron-down", t("Omlaag"), () => go("move_queue_item_down"))}
    ${b("mdi:playlist-remove", t("Uit de wachtrij"), () => go("remove_queue_item", t("Uit de wachtrij gehaald")))}`}
    ${queueId(p) ? b("mdi:music-note-plus", t("Aan playlist"), () => p.openPopup({ type: "mupl", item: y })) : nothing}`;
}

/* shuffle and repeat beside the transport buttons: dimmed when off, the state in the icon and the tooltip */
export const modeBtn = (p, icon, tip, on, go) => html`<button class=${classMap({ mode: true, on })} title=${tip} @click=${ev => { ev.stopPropagation(); go(); }}><ha-icon icon=${icon}></ha-icon></button>`;

/* MilkDrop behind the page (optional, the wave button on the now-playing panel, kept per browser; there once the visuals
   are switched on in the settings): the same MilkDrop Lite
   as the idle screen, fed by Music Assistant's MilkDrop Visualizer plugin through the add-on's ingress. Not
   in the performance mode or with motion off; it fades in once frames arrive, the blurred cover stays under it */
const MKEY = "hcn:muMilk";
const milkOn = () => { try { return localStorage.getItem(MKEY) === "1"; } catch { return false; } };
const milkOk = p => (p.config.mediaViz || p.config.idleMilk) && vizOk(p);
/** the MilkDrop layer for the page (panel.js renderLib puts it under the title) */
export function muMilk(p) {
  if (!milkOn() || !milkOk(p)) return nothing;
  // a radio station's next song (or a track change) can leave the player without a title for a moment: MilkDrop stays for
  // up to 15 s then, instead of being taken off the page and connecting anew (which looked like a pause)
  const np = nowPlaying(p), k = p._milkQ;
  if (np?.queue) { clearTimeout(k?.t); p._milkQ = { q: np.queue, at: Date.now() }; }
  else if (!k || Date.now() - k.at > 15000) return nothing;
  else k.t = k.t || setTimeout(() => p.requestUpdate(), 15500);   // drop it once the grace is over, should nothing else redraw the page
  return html`<hcn-milk class="mubgmilk" .hass=${p.hass} .player=${p._milkQ.q}></hcn-milk>`;
}
export const milkBtn = (p, np) => !milkOk(p) || !np.queue ? nothing : html`<button class=${classMap({ mk: true, on: milkOn() })} title=${t("MilkDrop op de achtergrond")} @click=${ev => { ev.stopPropagation(); try { localStorage.setItem(MKEY, milkOn() ? "0" : "1"); } catch {} p.requestUpdate(); }}><ha-icon icon="mdi:waveform"></ha-icon></button>`;

export const muStyles = `
  hcn-milk.mubgmilk{position:absolute;inset:0;z-index:0;border-radius:0}
  hcn-milk.mubgmilk[live]{opacity:.85}
  hcn-milk.mubgmilk canvas{filter:saturate(1.15) brightness(.62)}   /* MilkDrop's bright flashes stay under the title: dimmed, */
  hcn-milk.mubgmilk::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.42),rgba(0,0,0,.12) 62%,rgba(0,0,0,.22))}   /* and darker on the left, where the text is */
  :host(.nlight) hcn-milk.mubgmilk canvas{filter:saturate(1.15)}
  :host(.nlight) hcn-milk.mubgmilk::after{background:linear-gradient(90deg,rgb(248 248 248 / .72),rgb(248 248 248 / .6) 62%,rgb(248 248 248 / .68))}   /* literal: a light veil under dark text */
  .card.mlib.mu .mlbg{background-position:center}
  .card.mlib.mu.solid{backdrop-filter:none;-webkit-backdrop-filter:none}   /* the cover fills the card: a glass blur under it is never seen, yet it was paid for on ~60 cards (radio logos are not full, they keep it) */
  .card.mlib.mu .mlbg.logo{background-size:70% auto;background-color:var(--hc-fill-1)}
  .card.mlib .mlbg.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%));display:flex;align-items:center;justify-content:center}
  .card.mlib .mlbg.muph ha-icon{--mdc-icon-size:72px;width:72px;height:72px;color:rgba(var(--hc-ink-rgb),.22);margin-top:-12%}
  .card.mlib .muprobe{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .card.mlib.mu .s ha-icon{--mdc-icon-size:13px;width:13px;height:13px;margin-right:4px;vertical-align:-2px}
  .musl h3{margin:16px 0 4px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.6}
  .musr{display:grid;grid-template-columns:1fr 40px;align-items:center;gap:4px 8px;padding:10px 0;border-top:1px solid var(--line)}
  .musr:first-child{border-top:0}
  .musr .pick{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-width:0}
  .musr .pick span{min-width:0} .musr b{display:block;font-size:14px} .musr small{display:block;font-size:12px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .musr .dot{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid var(--hc-line-on);box-sizing:border-box}
  .musr .dot.on{border:4px solid var(--hc-ink)} .musr .dot.play:not(.on){border-color:#7bd88f}
  .musr .ln{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:var(--hc-fill-2)}
  .musr .ln.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .musr .ln ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .musr input[type=range]{grid-column:1 / -1;width:100%;accent-color:var(--hc-ink);margin:2px 0 0 26px;width:calc(100% - 26px)}
  .murow{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:10px;min-height:44px;padding:0 8px 0 4px;border-radius:var(--hc-radius-md);cursor:pointer;color:var(--fg-2)}
  .murow:hover{background:var(--hc-fill-1)} .murow.on{background:var(--hc-fill-5);color:var(--hc-ink)} .murow.now{color:var(--hc-ink);background:var(--hc-fill-3)} .murow.now .nm b{font-weight:700} .murow.heard .nm b{opacity:.5}
  .murow .pl{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;font-size:12px;font-variant-numeric:tabular-nums;opacity:.8}
  .murow .pl ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .murow .pl>ha-icon[icon="mdi:play"]{display:none} .murow:hover .pl>span{display:none} .murow:hover .pl>ha-icon{display:block}
  .murow .nm{min-width:0} .murow .nm b,.murow .nm small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .murow .nm b{font-size:14px;font-weight:600} .murow .nm small{font-size:12px;opacity:.65}
  .murow .du{font-size:12px;font-variant-numeric:tabular-nums;opacity:.7}
  .mupl .musr .pick ha-icon{--mdc-icon-size:20px;width:20px;height:20px;opacity:.8}
  .mupl .munew{display:flex;gap:8px;margin-top:6px}
  .mupl .munew input{flex:1;min-width:0;height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:14px;outline:none}
  .mupl .munew button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 16px;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font-size:13px;font-weight:600}
  .mupl .munew button ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .mutl .tm:last-child{text-align:right}
  .mutl .bar{position:relative;flex:1;height:4px;border-radius:2px;background:linear-gradient(90deg,var(--hc-ink) var(--p),rgba(var(--hc-ink-rgb),.25) var(--p))}
  .mutl .bar::after{content:"";position:absolute;left:var(--p);top:50%;width:12px;height:12px;border-radius:50%;background:var(--hc-ink);transform:translate(-50%,-50%);box-shadow:0 1px 4px rgba(var(--hc-shadow-rgb),calc(.4 * var(--hc-shadow-k)))}
  .mutl .bar.sk{cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
  .mutl .bar.sk::before{content:"";position:absolute;left:-8px;right:-8px;top:-14px;bottom:-14px}   /* a finger-sized place to grab the thin line */
  .mutl .bar input{position:absolute;left:0;top:50%;width:100%;height:4px;margin:0;transform:translateY(-50%);opacity:0;pointer-events:none}   /* only for the keyboard: the line itself takes the pointer */
  .mvl .th{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:var(--hc-radius);background-size:cover;background-position:center}
  .mvl .th.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}
  .mvl .th ha-icon{--mdc-icon-size:20px;width:20px;height:20px;color:var(--hc-ink-4)}
  .mvl ha-icon.fav{--mdc-icon-size:18px;width:18px;height:18px;opacity:.8}
  .mvl button.fav{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;color:var(--hc-ink);opacity:.6} .mvl button.fav:hover{opacity:1;background:var(--hc-fill-4)} .mvl button.fav.on{opacity:.95}
  .mvl button.fav ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mvl .racts{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
  .mvl .racts button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;border-radius:999px;color:var(--hc-ink)}
  .mvl .racts button:hover{background:var(--hc-fill-4)}
  .mvl button ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mvl .racts{padding:2px 8px 8px 46px;margin-bottom:4px;gap:6px;background:var(--hc-fill-5);border-radius:0 0 var(--hc-radius-md) var(--hc-radius-md)} .mvl .murow.pic.on + .racts{padding-left:54px}
  .mvl .murow.on:has(+ .racts){border-radius:var(--hc-radius-md) var(--hc-radius-md) 0 0}
  .mvl .racts button{min-width:34px;height:34px;background:rgba(var(--hc-shade-rgb),.16)} .mvl .racts button:hover{background:rgba(var(--hc-shade-rgb),.3)}
  .mvl .racts button ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .murow.pic{grid-template-columns:40px minmax(0,1fr) auto auto;padding:3px 8px 3px 4px} .murow.pic .pl{position:relative;width:40px;height:40px;border-radius:var(--hc-radius);opacity:1;overflow:hidden}
  .murow.pic .pl>ha-icon.ov{display:block;opacity:0;position:absolute;inset:0;margin:auto;--mdc-icon-size:18px;width:18px;height:18px;color:var(--hc-ink);filter:drop-shadow(0 1px 3px rgba(var(--hc-shadow-rgb),calc(.8 * var(--hc-shadow-k))))}
  .murow.pic:hover .pl>ha-icon.ov,.murow.pic.now .pl>ha-icon.ov{opacity:1} .murow.pic:hover .pl .th ha-icon,.murow.pic.now .pl .th ha-icon{opacity:0} .murow.pic:hover .pl .th,.murow.pic.now .pl .th{filter:brightness(.55)}
  .mutl .tm{flex:none;font-size:11px;font-variant-numeric:tabular-nums;opacity:.8;min-width:4ch}
${mvStyles}
`;

/** the page as the panel lists it (LIB_PAGES in pages.js): in the room bar unless turned off, else under More; the
 *  picked cover, blurred, as photo */
export const MUSIC_PAGE = {
  key: "muziek", icon: "mdi:music-box-multiple-outline", name: () => t("Muziek"), bgClass: "mublur",
  ready: muReady, inBar: p => p.config.music?.room !== false, bg: muBg, room: p => muPage(p),   // the page itself: mupage.js
};
