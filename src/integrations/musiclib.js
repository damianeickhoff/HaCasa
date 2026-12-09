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
import { repeat } from "lit/directives/repeat.js";
import { t, locale } from "../i18n.js";
import { pressDir, ico } from "../cards.js";

/* Music Assistant's app (add-on) in any of its channels: stable, beta, nightly or the dev server (…_music_assistant_beta etc.).
   Its ingress gives the image proxy under Home Assistant's own address: one ingress session for the page, kept alive like
   HA's ingress panel does (sessions are admins only) */
const SLUG_RE = /(^|_)music_assistant(_(beta|nightly|dev))?$/;
let ingressP = null, session = null, keep = null;
async function ingressBase(hass) {
  if (!ingressP) ingressP = (async () => {
    const list = await hass.callWS({ type: "supervisor/api", endpoint: "/addons", method: "get" });
    const addon = (list.addons || []).find(a => SLUG_RE.test(a.slug) && a.state === "started");
    if (!addon) throw new Error("no Music Assistant add-on");
    const info = await hass.callWS({ type: "supervisor/api", endpoint: `/addons/${addon.slug}/info`, method: "get" });
    if (!info.ingress_url) throw new Error("no ingress");
    await newSession(hass);
    return info.ingress_url;
  })().catch(e => { ingressP = null; throw e; });
  return ingressP;
}
async function newSession(hass) {
  const r = await hass.callWS({ type: "supervisor/api", endpoint: "/ingress/session", method: "post" });
  session = r.session;
  document.cookie = `ingress_session=${session};path=/api/hassio_ingress/;SameSite=Strict${location.protocol === "https:" ? ";Secure" : ""}`;
  clearInterval(keep);
  keep = setInterval(async () => {   // HA lets an ingress session lapse after a few minutes without this
    try { await hass.callWS({ type: "supervisor/api", endpoint: "/ingress/validate_session", method: "post", data: { session } }); }
    catch { try { await newSession(hass); } catch { /* the next picture tries again */ } }
  }, 60000);
}

const MA = "music_assistant", GROUPING = 524288, PKEY = "hcn:muPlayer", TTL = 10 * 60000;
const dead = s => !s || ["unavailable", "unknown"].includes(s.state);

/** the Music Assistant players, by name: [{ id, name, s }] */
export function muPlayers(p) {
  const st = p.hass.states;
  return Object.values(p.hass.entities || {}).filter(e => e.platform === MA && e.entity_id.startsWith("media_player.") && !e.hidden && !dead(st[e.entity_id]))
    .map(e => ({ id: e.entity_id, s: st[e.entity_id], name: st[e.entity_id].attributes.friendly_name || e.entity_id })).sort((a, b) => a.name.localeCompare(b.name));
}
export const muReady = p => p.config.music?.off !== true && muPlayers(p).length > 0;

/* the integration's config entry: the services need it. Read once from the entity registry of a player (allowed for every
   user); config.music.entry overrides it */
const ENTRY = { id: null, busy: false, tried: false };
function entryId(p) {
  if (p.config.music?.entry) return p.config.music.entry;
  if (ENTRY.id || ENTRY.busy || ENTRY.tried) return ENTRY.id;
  const pl = muPlayers(p)[0]; if (!pl) return null;
  ENTRY.busy = true;
  p.hass.callWS({ type: "config/entity_registry/get", entity_id: pl.id }).then(r => { ENTRY.id = r?.config_entry_id || null; })
    .catch(() => {}).finally(() => { ENTRY.busy = false; ENTRY.tried = true; p.requestUpdate(); });
  return null;
}
const ask = (p, service, data) => p.hass.callWS({ type: "call_service", domain: MA, service, service_data: { config_entry_id: entryId(p), ...data }, return_response: true }).then(r => r?.response || {});

/* playlists need "Music Assistant Queue Items" (mass_queue, HACS): its get_playlist_tracks gives a playlist's tracks with
   length and position, and its send_command reaches Music Assistant's own API (music/playlists/…) to create a playlist and
   add to it. Without it a playlist still opens through the media browser, only without lengths and editing. Its config
   entry is read once (admins; config.music.queue overrides it) */
const QE = { id: null, busy: false, tried: false };
function queueId(p) {
  if (p.config.music?.queue) return p.config.music.queue;
  if (QE.id || QE.busy || QE.tried) return QE.id;
  QE.busy = true;
  p.hass.callWS({ type: "config_entries/get", domain: "mass_queue" }).then(r => { QE.id = (r || []).find(e => e.state === "loaded")?.entry_id || null; })
    .catch(() => {}).finally(() => { QE.busy = false; QE.tried = true; p.requestUpdate(); });
  return null;
}
const qask = (p, service, data) => p.hass.callWS({ type: "call_service", domain: "mass_queue", service, service_data: { config_entry_id: queueId(p), ...data }, return_response: true }).then(r => r?.response || {});
const cmd = (p, command, data = {}) => qask(p, "send_command", { command, data }).then(r => r.response);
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
/* the queue of the speaker that plays (mass_queue): a few tracks before the one playing and what comes after; loaded again
   when the track changes, so the one playing is always in it */
const QU = { key: "", at: 0, busy: false, items: null, shown: "" };
function queueList(p) {
  const np = nowPlaying(p); if (!np || !queueId(p)) return null;
  const key = np.id + "|" + np.title;
  if (!QU.busy && (QU.key !== key || Date.now() - QU.at > 300000)) {   // own changes reset QU.at; changes made elsewhere show within 5 min
    if (QU.key.split("|")[0] !== np.id) QU.items = null;
    QU.busy = true; QU.key = key; QU.at = Date.now();
    // a call can get lost (the connection to Home Assistant drops while it runs): give up after 15 s and ask again later
    Promise.race([p.hass.callWS({ type: "call_service", domain: "mass_queue", service: "get_queue_items", service_data: { entity: np.id, limit_before: 5, limit_after: 54 }, return_response: true }),
      new Promise((_, no) => setTimeout(() => no(new Error("timeout")), 15000))])
      .then(r => { QU.items = ((r?.response || {})[np.id] || []).map(k => ({ uri: k.media_content_id, type: "track", name: k.media_title || "", artist: k.media_artist || "", album: k.media_album_name || "",
        img: okImg(k.media_image), fav: !!k.favorite, qid: k.queue_item_id, play: true, radio: /:\/\/radio\//.test(k.media_content_id || "") })).filter(y => y.qid && y.uri);
        // the one playing: up to five come before it, so it is the last of the first six that is what the player plays. By
        // position, not by name: a radio station's entry is named after the station while the player names the song, and
        // the same station or track can stand in the queue more than once
        const L = QU.items; let c = -1; for (let i = Math.min(5, L.length - 1); i >= 0 && c < 0; i--) if (L[i].uri === np.uri) c = i;
        QU.cur = c >= 0 ? L[c].qid : ""; QU.curKey = key; queueCovers(p, np); })   // the covers come in on their own
      .catch(() => { if (!QU.items) QU.at = Date.now() - 300000 + 10000; QU.items = QU.items || null; })   // nothing yet: try again in 10 s
      .finally(() => { QU.busy = false; p.requestUpdate(); });
  }
  return QU.items;
}
/* mass_queue gives no picture for tracks of local providers (Jellyfin, files); Music Assistant's own queue has one for each,
   as an id for its image proxy (reached through the add-on's ingress, admins only, like the other covers) */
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
const nowImg = (p, np) => (QU.items || []).find(y => y.img && isNow(np, y))?.img || np?.img || "";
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
const favBtn = (p, y) => canFav(p, y) ? html`<button class=${classMap({ fav: true, on: !!y.fav })} title=${y.fav ? t("Uit favorieten") : t("Aan favorieten")} @click=${ev => { ev.stopPropagation(); toggleFav(p, y); }}><ha-icon icon=${y.fav ? "mdi:heart" : "mdi:heart-outline"}></ha-icon></button>`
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
    ok: () => qask(p, "remove_playlist_tracks", { playlist_id: id, positions_to_remove: [y.pos] }).then(() => { forget(list.uri); set(p, { sel: null }); p.showToast?.(t("Verwijderd uit {n}", { n: list.name }), 2500, "ok"); })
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
 *  app's ingress under Home Assistant's own address, like Music Assistant's panel in the sidebar does (an ingress session,
 *  admins only). Without it an http picture loads only when the panel is on http */
const ING = { base: "", tried: false };   // sizes Music Assistant's proxy takes: 0 (original), 80, 160, 256, 512, 1024
function ingress(p) {
  if (ING.tried || !p.hass.user?.is_admin) return;
  ING.tried = true;
  ingressBase(p.hass).then(b => { ING.base = b || ""; QU.at = 0; LIB.clear(); SRCH.clear(); OPEN.clear(); p.requestUpdate(); }).catch(() => { setTimeout(() => { ING.tried = false; p.requestUpdate(); }, 30000); });   // try again later (the add-on restarting)
}
const okImg = u => {
  if (typeof u !== "string" || !u) return "";
  if (/^https:\/\//.test(u) || /^(data:|\/)/.test(u)) return u;
  if (ING.base && /^http:\/\/[^/]+\/imageproxy\b/.test(u)) return ING.base + u.replace(/^http:\/\/[^/]+\//, "").replace(/([?&]size=)0\b/, "$1512");
  return /^http:\/\//.test(u) && location.protocol === "http:" ? u : "";
};
/* pictures that failed to load (Music Assistant keeps a reference to an image that is gone: its proxy answers 404). A card
   tests its picture with a hidden <img>; a failed one is remembered for the session and the card shows the generic cover */
const BAD = new Set();
const ICON = { album: "mdi:album", playlist: "mdi:playlist-music", artist: "mdi:account-music", radio: "mdi:radio", track: "mdi:music-note", podcast: "mdi:podcast", audiobook: "mdi:book-music" };
/** the cover of an item: its picture (tested), else a generic one in a colour from its name with the icon of its kind */
function cover(p, y, cls = {}) {
  const img = y.img && !BAD.has(y.img) ? y.img : "";
  if (img) return html`<div class=${classMap({ mlbg: true, ...cls })} style=${`background-image:url("${img}")`}></div><img class="muprobe" src=${img} alt="" @error=${() => { BAD.add(img); p.requestUpdate(); }}>`;
  return html`<div class="mlbg muph" style=${`--h:${hue(y.name)}`}><ha-icon icon=${ICON[y.type] || "mdi:music"}></ha-icon></div>`;
}
const KIND = { queue: "Wachtrij", album: "Album", playlist: "Playlist", artist: "Artiest", radio: "Radiozender", track: "Nummer", podcast: "Podcast", audiobook: "Luisterboek" };
const muItem = x => ({ uri: x.uri, type: x.media_type, name: x.name || "", artist: (x.artists || []).map(a => a.name).filter(Boolean).join(", ") || x.owner || x.publisher || (x.authors || []).filter(a => typeof a === "string").join(", ") || "",
  album: x.album?.name || "", img: okImg(x.image), fav: !!x.favorite, year: x.year || "" });

/* the views: each one library request, kept 10 minutes. Empty ones (no favourites, no stations) are left out of the bar */
const VIEWS = [
  ["new", "Nieuw", { media_type: "album", order_by: "timestamp_added_desc" }],
  ["recent", "Laatst gehoord", { media_type: "album", order_by: "last_played_desc" }],
  ["fav", "Favorieten", [{ media_type: "album", favorite: true, order_by: "timestamp_added_desc", limit: 30 }, { media_type: "track", favorite: true, order_by: "timestamp_added_desc", limit: 50 }]],   // albums, then tracks with a heart
  ["playlists", "Playlists", { media_type: "playlist", order_by: "last_played_desc" }],
  ["artists", "Artiesten", { media_type: "artist", order_by: "name" }],
  ["radio", "Radio", { media_type: "radio", order_by: "name" }],
  ["podcasts", "Podcasts", { media_type: "podcast", order_by: "name" }],   // podcasts and audiobooks: only in the bar when the library has some
  ["audiobooks", "Luisterboeken", { media_type: "audiobook", order_by: "name" }],
];
const LIB = new Map();
function view(p, key) {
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
function search(p, q) {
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
function children(p, x) {
  let c = OPEN.get(x.uri); const pl = target(p);
  if (!c && x.type === "playlist" && !queueId(p) && !p.config.music?.queue && !QE.tried) return null;   // wait until it is known whether mass_queue is there
  if (!c && x.type === "podcast") return podEpisodes(p, x);
  if (!c && x.type === "playlist" && queueId(p) && !FALLBACK.has(x.uri)) { c = { items: null }; OPEN.set(x.uri, c); plTracks(p, x, c); return null; }
  if (!c && pl) { c = { items: null }; OPEN.set(x.uri, c);
    p.hass.callWS({ type: "media_player/browse_media", entity_id: pl.id, media_content_id: x.uri, media_content_type: x.type })
      .then(r => { c.items = (r?.children || []).map(k => { const exp = k.can_expand && k.media_class !== "track", nm = exp ? { name: k.title, artist: x.type === "artist" ? x.name : "" } : splitTitle(k.title);
        return { uri: k.media_content_id, type: exp ? (k.media_class === "playlist" ? "playlist" : "album") : "track", ep: x.type === "podcast", ...nm, img: okImg(k.thumbnail) || x.img, play: k.can_play, open: exp }; }); })
      .catch(() => { c.items = []; }).finally(() => p.requestUpdate()); }
  return c?.items ?? null;
}

/* the view bar on a narrow panel: like the room bar, the pills that do not fit go under "+N" (one less each render until it
   fits); a new panel width starts over */
function fitBar(p, n) {
  p.updateComplete.then(() => {
    const seg = p.renderRoot.querySelector(".mltitle .mlfilt .seg.pseg:not(.musb)"); if (!seg) return;
    const w = seg.parentElement.clientWidth;
    if (p._muFitW !== w) { p._muFitW = w; if (p._muFit != null) { p._muFit = null; p.requestUpdate(); return; } }
    if (seg.scrollWidth > seg.clientWidth + 1 && n > 1) { p._muFit = n - 1; p.requestUpdate(); }
  });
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

/* where it plays: the player picked on the speaker bar (kept per browser), else the one playing, else the first. A player in
   a group plays through its leader (the first of group_members) */
function target(p) {
  const list = muPlayers(p); if (!list.length) return null;
  let want = null; try { want = localStorage.getItem(PKEY); } catch {}
  return list.find(d => d.id === want) || list.find(d => d.s.state === "playing") || list[0];
}
const leaderOf = (p, id) => { const m = p.hass.states[id]?.attributes.group_members || []; return m.length > 1 && m.includes(id) ? m[0] : id; };
const groupOf = (p, id) => { const lead = leaderOf(p, id), m = p.hass.states[lead]?.attributes.group_members || []; return m.length > 1 ? m.filter(x => p.hass.states[x]) : [id]; };
/* a podcast episode goes without a media type (play_media has none for it): Music Assistant finds it from the uri */
function play(p, x, enqueue = "play") {
  const pl = target(p); if (!pl || !x?.uri) return;
  // a podcast plays its newest episode not yet heard (Music Assistant goes on where it stopped), not the whole feed
  if (x.type === "podcast" && enqueue === "play" && queueId(p) && !x.whole) { loadEps(p, x).then(eps => { const y = (eps || []).find(e => !e.done) || eps?.[0]; play(p, y || { ...x, whole: true }); }); return; }
  if (x.qid && enqueue === "play") { p.call("mass_queue", "play_queue_item", { entity: leaderOf(p, pl.id), queue_item_id: x.qid }).catch(() => {}); return; }
  const done = p.call(MA, "play_media", { entity_id: leaderOf(p, pl.id), media_id: x.uri, ...(x.ep ? {} : { media_type: x.type }), enqueue });
  if (enqueue === "play" && phone()) set(p, { view: "queue", q: null, open: null, openItem: null, sel: null });   // a phone has no room for both: once it plays, the queue (the one playing first) instead of the covers
  done.then(() => p.showToast?.(enqueue === "play" ? t("Speelt op {n}", { n: pl.name }) : enqueue === "next" ? t("Speelt hierna op {n}", { n: pl.name }) : t("Achteraan in de wachtrij op {n}", { n: pl.name }), 2500, "ok")).catch(() => {});
}

/* the page's state, kept for the browser session: p._mu = { view, q, sel (uri), open (uri of the opened container) } */
/* kept in sessionStorage too, so a reload of the page comes back to the same album, view and opened list */
const SKEY = "hcn:mu";
const st = p => { if (!p._mu) { try { p._mu = JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch {} p._mu = p._mu || { view: "queue" }; } return p._mu; };
const set = (p, o) => { p._muAt = Date.now(); p._muEnter = 0; p._mu = { ...st(p), ...o }; try { sessionStorage.setItem(SKEY, JSON.stringify(p._mu)); } catch {} p.requestUpdate(); };
/* opening an album, playlist or artist is one step deeper; from an opened one (an artist's album) the one before is kept,
   so "back" goes one step up (the artist), not straight to the view */
function openIt(p, y) { const s = st(p); set(p, { open: y.uri, openItem: y, sel: null, back: s.open && s.openItem ? [...(s.back || []), { open: s.open, openItem: s.openItem }] : [] }); }
function goBack(p) {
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
/** the page background: the cover of the picked item, blurred (see .bg.mublur) */
export function muBg(p) { const c = current(p), ok = u => u && !BAD.has(u) ? u : ""; return soft(p, ok(nowImg(p, nowPlaying(p))) || ok(c.sel?.img) || ok(c.openItem?.img) || ""); }
/* the blur is done once, not by the browser on every paint: the cover is drawn small (96 px) into a canvas, blurred there
   (three box passes ≈ a gaussian) with the colour of .mublur baked in, and shown as a plain picture that the browser only
   scales up. A full-screen filter:blur(44px) is gone, so the background is a flat picture for the glass above it. Covers
   from another site can not be read back (the canvas would be tainted): those keep the CSS blur */
const SOFT = new Map(), SZ = 96;   // cover url → its blurred picture (data url), or "" when it can not be done
let lastSoft = "";
function soft(p, u) {
  if (!u) return "";
  const v = SOFT.get(u); if (v) return lastSoft = v; if (v === "") return u;
  if (!SOFT.has(u)) { SOFT.set(u, null);
    let same = false; try { same = /^data:/.test(u) || new URL(u, location.href).origin === location.origin; } catch {}
    const im = new Image(); im.onload = () => { SOFT.set(u, same ? blurred(im) : ""); p.requestUpdate(); }; im.onerror = () => { SOFT.set(u, ""); p.requestUpdate(); };
    if (same) im.src = u; else SOFT.set(u, ""); }
  return SOFT.get(u) === "" ? u : lastSoft || u;   // while it is made the last one stays (the panel fades the new one in)
}
function blurred(im) {
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = SZ; const x = cv.getContext("2d");
    const w = im.naturalWidth || SZ, h = im.naturalHeight || SZ, s = Math.min(w, h);   // the middle square, like background-size:cover
    x.imageSmoothingQuality = "high"; x.drawImage(im, (w - s) / 2, (h - s) / 2, s, s, 0, 0, SZ, SZ);
    const d = x.getImageData(0, 0, SZ, SZ), px = d.data, R = 3, tmp = new Float32Array(SZ * SZ * 3), buf = new Float32Array(SZ * SZ * 3);
    for (let i = 0; i < SZ * SZ; i++) for (let c = 0; c < 3; c++) buf[i * 3 + c] = px[i * 4 + c];
    const pass = (src, dst, horiz) => { for (let a = 0; a < SZ; a++) for (let c = 0; c < 3; c++) { let sum = 0;
      const at = k => { const q = Math.max(0, Math.min(SZ - 1, k)); return (horiz ? a * SZ + q : q * SZ + a) * 3 + c; };
      for (let k = -R; k <= R; k++) sum += src[at(k)];
      for (let b = 0; b < SZ; b++) { dst[(horiz ? a * SZ + b : b * SZ + a) * 3 + c] = sum / (2 * R + 1); sum += src[at(b + R + 1)] - src[at(b - R)]; } } };
    for (let n = 0; n < 3; n++) { pass(buf, tmp, true); pass(tmp, buf, false); }
    for (let i = 0; i < SZ * SZ; i++) {   // saturate(1.25) brightness(.8), as the CSS filter did
      const r = buf[i * 3], g = buf[i * 3 + 1], b = buf[i * 3 + 2], l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      px[i * 4] = (l + (r - l) * 1.25) * 0.8; px[i * 4 + 1] = (l + (g - l) * 1.25) * 0.8; px[i * 4 + 2] = (l + (b - l) * 1.25) * 0.8; px[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); return cv.toDataURL("image/jpeg", 0.92);
  } catch { return ""; }   // tainted after all: the CSS blur
}

/** home card: the newest albums in turn (every 10 s), the cover over the whole card */
export function muCard(p) {
  const nw = view(p, "new"), key = nw && !nw.length ? "playlists" : "new", items = ((key === "new" ? nw : view(p, key)) || []).slice(0, 8);
  if (!items.length) return null;
  const x = items[Math.floor(Date.now() / 10000) % items.length];
  return html`<div class="card mlib mu solid" ${pressDir(p, { tap: () => { p._mu = null; p._muKeep = true; set(p, { view: key, q: null, open: null, openItem: null, sel: x.uri }); p.goPath("__muziek__"); } })}>
    ${keyed(x.uri, cover(p, x))}
    <div class="i">${ico("mdi:music-box-multiple-outline", "music")}</div>
    <div class="c">${t(key === "new" ? "Nieuw in de muziek" : "Playlists")}</div>
    <div class="n">${x.name}</div>
    <div class="s">${x.artist}</div>
  </div>`;
}
const hue = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };

/** the speaker pill: where it plays (+ how many are coupled) and one volume for the whole group, sent once on release, never
 *  while dragging. A tap on the pill opens the speaker list (muSpeakers) to pick another one or couple speakers */
function speakers(p, extra = nothing) {
  const pl = target(p); if (!pl) return nothing;
  const grp = groupOf(p, pl.id), stop = ev => ev.stopPropagation();
  const vols = grp.map(id => p.hass.states[id]?.attributes.volume_level).filter(v => v != null), vol = vols.length ? Math.round(vols.reduce((a, b) => a + b, 0) / vols.length * 100) : null;
  return html`<div class="muspk" @click=${stop}>
    <button class="muspkb" @click=${() => p.openPopup({ type: "muspk" })}>
      <ha-icon icon=${grp.length > 1 ? "mdi:speaker-multiple" : "mdi:speaker"}></ha-icon><span>${pl.name}</span>${grp.length > 1 ? html`<em>+${grp.length - 1}</em>` : nothing}<ha-icon class="dd" icon="mdi:chevron-down"></ha-icon></button>
    ${vol != null ? html`<label class="muvol" title=${grp.length > 1 ? t("Volume van de groep") : t("Volume")}><ha-icon icon="mdi:volume-high"></ha-icon>
      <input type="range" min="0" max="100" .value=${String(vol)} @pointerdown=${stop} @change=${ev => p.call("media_player", "volume_set", { entity_id: grp, volume_level: +ev.target.value / 100 })}><b>${vol}</b></label>` : nothing}${extra}
  </div>`;
}
/** the speaker list (popup "muspk"): the speakers of the current group first, then the rest; a tap on a name plays there from
 *  now on, the link button couples a speaker to that group or takes it out, each with its own volume */
export function muSpeakers(p) {
  const list = muPlayers(p), pl = target(p); if (!pl) return nothing;
  const lead = leaderOf(p, pl.id), grp = groupOf(p, pl.id);
  const can = id => (+p.hass.states[id]?.attributes.supported_features & GROUPING) > 0;
  const pick = id => { try { localStorage.setItem(PKEY, id); } catch {} OPEN.clear(); p.requestUpdate(); };
  const link = id => grp.includes(id) ? p.call("media_player", "unjoin", { entity_id: id }) : p.call("media_player", "join", { entity_id: lead, group_members: [id] });
  const sub = d => { const a = d.s.attributes; return d.s.state === "playing" ? [a.media_title, a.media_artist].filter(Boolean).join(" · ") || t("Speelt af") : d.s.state === "paused" ? t("Gepauzeerd") : d.s.state === "off" ? t("Uit") : t("Inactief"); };
  const row = d => { const me = d.id === pl.id, inG = grp.includes(d.id), v = d.s.attributes.volume_level;
    return html`<div class=${classMap({ musr: true, me, grp: inG })}>
      <button class="pick" @click=${() => pick(d.id)}><i class=${classMap({ dot: true, on: me, play: d.s.state === "playing" })}></i><span><b>${d.name}</b><small>${me ? t("speelt hier") : inG ? t("gekoppeld") : sub(d)}</small></span></button>
      ${!me && can(d.id) && can(pl.id) ? html`<button class=${classMap({ ln: true, on: inG })} title=${inG ? t("Loskoppelen") : t("Koppelen aan {n}", { n: pl.name })} @click=${() => link(d.id)}><ha-icon icon=${inG ? "mdi:link-variant" : "mdi:link-variant-plus"}></ha-icon></button>` : html`<span></span>`}
      ${v != null ? html`<input type="range" min="0" max="100" .value=${String(Math.round(v * 100))} @change=${ev => p.call("media_player", "volume_set", { entity_id: d.id, volume_level: +ev.target.value / 100 })}>` : nothing}
    </div>`; };
  const inGroup = list.filter(d => grp.includes(d.id)), rest = list.filter(d => !grp.includes(d.id));
  return html`<div class="musl">
    ${inGroup.map(row)}
    ${rest.length ? html`<h3>${t("Andere speakers")}</h3>${rest.map(row)}` : nothing}
  </div>`;
}

/* what plays on the target's group now: title, album, length and position (Music Assistant gives a length only for the
   playing track, not in the library). A card of that track or album shows the time and a thin progress bar */
const norm = v => String(v || "").toLowerCase().replace(/\s*[([].*?[)\]]\s*/g, " ").replace(/\s+/g, " ").trim();
const mmss = sec => { const n = Math.max(0, Math.round(sec || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
function nowPlaying(p) {
  const pl = target(p); if (!pl) return null;
  const s = p.hass.states[leaderOf(p, pl.id)], a = s?.attributes || {}; if (!s || !["playing", "paused"].includes(s.state) || !a.media_title) return null;
  return { playing: s.state === "playing", title: norm(a.media_title), album: norm(a.media_album_name), dur: +a.media_duration || 0, pos0: +a.media_position || 0, at: a.media_position_updated_at || "", id: s.entity_id,
    name: a.media_title, artist: a.media_artist || "", uri: a.media_content_id || "", albumName: a.media_album_name || "", queue: a.active_queue || "", img: okImg(a.entity_picture), seek: (+a.supported_features & 2) > 0,
    shuffle: a.shuffle, repeat: a.repeat, canShuffle: (+a.supported_features & 32768) > 0 && a.shuffle != null, canRepeat: (+a.supported_features & 262144) > 0 && a.repeat != null };
}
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
function seekBar(p, np) {
  if (!np?.dur) return nothing;
  const stop = ev => ev.stopPropagation();
  return html`<hcn-museek class="mutl" .np=${np} .go=${v => p.call("media_player", "media_seek", { entity_id: np.id, seek_position: v })}
    @click=${stop} @pointerdown=${stop} @pointerup=${stop} @touchstart=${stop} @contextmenu=${stop}></hcn-museek>`;
}
const isNow = (np, y) => !!np && (y.qid && QU.cur && QU.curKey === np.id + "|" + np.title ? y.qid === QU.cur
  : y.type === "radio" || y.radio ? y.uri === np.uri : y.type === "track" ? norm(y.name) === np.title : y.type === "album" && !!np.album && norm(y.name) === np.album);
const hm = sec => { const m = Math.round(sec / 60); return m < 60 ? t("{m} min", { m }) : t("{h} u {m} min", { h: Math.floor(m / 60), m: m % 60 }); };

const canOpen = y => ["album", "playlist", "artist", "podcast"].includes(y.type);
const thumb = (y, cls = "") => y.img && !BAD.has(y.img) ? html`<i class=${`th ${cls}`} style=${`background-image:url("${y.img}")`}></i>` : html`<i class=${`th muph ${cls}`} style=${`--h:${hue(y.name)}`}><ha-icon icon=${ICON[y.type] || "mdi:music"}></ha-icon></i>`;
/** the queue buttons for an item: play next / at the end, to a playlist, out of an own playlist (icon buttons) */
function itemActs(p, y, { list = null, withPlay = false } = {}) {
  const b = (icon, tip, go) => html`<button title=${tip} @click=${ev => { ev.stopPropagation(); go(); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`${withPlay ? html`<button class="go" @click=${ev => { ev.stopPropagation(); play(p, y); }}><ha-icon icon="mdi:play"></ha-icon><span>${y.type === "podcast" && queueId(p) ? t("Nieuwste aflevering") : t("Afspelen")}</span></button>` : nothing}
    ${y.type !== "radio" ? html`${b("mdi:playlist-play", t("Als volgende"), () => play(p, y, "next"))}${b("mdi:playlist-plus", t("In de wachtrij"), () => play(p, y, "add"))}` : nothing}
    ${queueId(p) && ["track", "album"].includes(y.type) ? b("mdi:music-note-plus", t("Aan playlist"), () => p.openPopup({ type: "mupl", item: y })) : nothing}
    ${list && y.pos && isEditable(p, list.uri) ? b("mdi:playlist-remove", t("Uit playlist"), () => removeFrom(p, list, y)) : nothing}`;
}

/** the buttons for a track in the queue (mass_queue): play it, move it to play next, up, down, take it out; to a playlist.
 *  The one playing only gets the playlist button */
function queueActs(p, y, now) {
  const pl = target(p); if (!pl) return nothing;
  const go = (svc, msg) => p.call("mass_queue", svc, { entity: leaderOf(p, pl.id), queue_item_id: y.qid })
    .then(() => { QU.at = 0; if (svc === "remove_queue_item") set(p, { sel: null }); else p.requestUpdate(); if (msg) p.showToast?.(msg, 2000, "ok"); }).catch(() => {});
  const b = (icon, label, fn) => html`<button title=${label} @click=${ev => { ev.stopPropagation(); fn(); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`${now ? nothing : html`${b("mdi:play", t("Afspelen"), () => go("play_queue_item"))}${b("mdi:playlist-play", t("Als volgende"), () => go("move_queue_item_next", t("Speelt hierna op {n}", { n: pl.name })))}
    ${b("mdi:chevron-up", t("Omhoog"), () => go("move_queue_item_up"))}${b("mdi:chevron-down", t("Omlaag"), () => go("move_queue_item_down"))}
    ${b("mdi:playlist-remove", t("Uit de wachtrij"), () => go("remove_queue_item", t("Uit de wachtrij gehaald")))}`}
    ${queueId(p) ? b("mdi:music-note-plus", t("Aan playlist"), () => p.openPopup({ type: "mupl", item: y })) : nothing}`;
}

/** the right of the title: the picked item. Its cover, name and what it is, the buttons for it, and what is in it: the
 *  tracks of an album or playlist (a tap opens a track's own buttons, the one playing is marked) or an artist's albums */
/* the panel as list (default) or as one big cover (the toggle in its corner, kept per browser): the picked item's cover
   with its name and buttons; in the queue the cover of what plays now */
const DKEY = "hcn:muSide";
const sideCover = () => { try { return localStorage.getItem(DKEY) === "cover"; } catch { return false; } };
function detail(p, { list, openItem, sel, np }) {
  const head = openItem && openItem.type !== "artist" ? openItem : sel; if (!head) return nothing;
  const ph = phone(), big = ph || sideCover(), opened = head === openItem;
  const inside = !!st(p).open && !!openItem && openItem.type !== "queue";   // in an opened album, playlist or artist (one step deeper)
  if (ph && tall() && !inside && !st(p).sel) return nothing;   // phone upright: the panel only for what was tapped (or an opened album)
  const rows = big ? null : opened ? list : canOpen(head) ? children(p, head) : null;
  const tog = html`<button class="dtog" title=${big ? t("Lijst tonen") : t("Hoes tonen")} @click=${ev => { ev.stopPropagation(); try { localStorage.setItem(DKEY, big ? "list" : "cover"); } catch {} QU.shown = ""; p.requestUpdate(); }}><ha-icon icon=${big ? "mdi:format-list-bulleted" : "mdi:image-outline"}></ha-icon></button>`;
  const pickRow = y => opened ? set(p, { sel: y.uri === sel?.uri ? null : y.uri }) : y.type === "track" ? set(p, { open: head.uri, openItem: head, sel: y.uri, back: [] }) : openIt(p, y);
  const total = (rows || []).reduce((a, y) => a + (y.dur || 0), 0);
  const meta = [head.type === "queue" ? "" : t(KIND[head.type] || "Nummer"), head.artist, head.year, rows?.length && head.type !== "artist" ? t(head.type === "podcast" ? "{n} afleveringen" : "{n} nummers", { n: rows.length }) : "", total ? hm(total) : head.dur ? mmss(head.dur) : ""].filter(Boolean).join(" · ");
  const stop = ev => ev.stopPropagation();
  const acts = head.type === "queue" ? nothing : html`<div class="dact">${itemActs(p, head, { withPlay: true })}
      ${inside && ph ? nothing : opened ? html`<button title=${t("Terug")} @click=${ev => { stop(ev); goBack(p); }}><ha-icon icon="mdi:arrow-left"></ha-icon></button>`
        : canOpen(head) ? html`<button title=${head.type === "artist" ? t("Albums") : head.type === "podcast" ? t("Afleveringen") : t("Nummers")} @click=${ev => { stop(ev); openIt(p, head); }}><ha-icon icon="mdi:arrow-expand-down"></ha-icon></button>` : nothing}</div>`;
  if (big) {   // the item the card strip picked: in the queue the picked track (else the one playing), in an opened list the picked track
    const q = head.type === "queue", pick = st(p).sel;
    const y = q ? (pick && (list || []).find(x => x.uri === pick)) || (list || []).find(x => isNow(np, x)) || null : opened && sel && sel !== openItem ? sel : head;
    const name = y ? y.name : np?.name || head.name, img = y ? (q && isNow(np, y) ? y.img || nowImg(p, np) : y.img) : nowImg(p, np);
    const sub = y && y !== head ? [y.artist, y.album].filter(Boolean).join(" · ") : q ? [np?.artist, np?.albumName].filter(Boolean).join(" · ") : meta;
    const ba = !y ? nothing : q ? html`<div class="dact">${queueActs(p, y, isNow(np, y))}</div>` : y === head ? acts : html`<div class="dact">${itemActs(p, y, { withPlay: true, list: head.type === "playlist" ? head : null })}</div>`;
    if (ph) return html`<aside class="muside mudet mucomp" @click=${stop} @wheel=${stop} @pointerdown=${stop}>   <!-- phone: one line and its buttons, the strip below is the list -->
      <div class="dhd">${inside ? html`<button class="dbk" title=${t("Terug")} @click=${ev => { stop(ev); goBack(p); }}><ha-icon icon="mdi:chevron-left"></ha-icon></button>` : nothing}${thumb(y ? { ...y, img: img || y.img } : { ...head, img, name })}<div class="dti"><b>${name}</b><small>${sub}</small></div>${y ? favBtn(p, y) : nothing}
        ${st(p).sel ? html`<button class="dx" title=${t("Sluiten")} @click=${ev => { stop(ev); set(p, { sel: null }); }}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}</div>
      ${ba}
    </aside>`;
    return html`<aside class="muside mudet mubig" @click=${stop} @wheel=${stop} @pointerdown=${stop}>
      <div class="bigc">${img && !BAD.has(img) ? html`<i class="bc" style=${`background-image:url("${img}")`}></i>` : html`<i class="bc muph" style=${`--h:${hue(name)}`}><ha-icon icon=${ICON[y?.type || "track"] || "mdi:music"}></ha-icon></i>`}${tog}</div>
      <div class="dhd"><div class="dti"><b>${name}</b><small>${sub}</small></div>${y ? favBtn(p, y) : nothing}</div>
      ${ba}
    </aside>`; }
  return html`<aside class="muside mudet" @click=${stop} @wheel=${stop} @pointerdown=${stop}>
    <div class="dhd">${thumb(head, "big")}<div class="dti"><b>${head.name}</b><small>${meta}</small></div>${favBtn(p, head)}${tog}</div>
    ${acts}
    ${rows == null && (canOpen(head) || head.type === "queue") ? html`<div class="dempty">${t("laden…")}</div>` : nothing}
    ${rows?.length ? html`<div class="murows">${rows.map((y, k) => { const now = isNow(np, y), on = opened && sel && y.uri === sel.uri && y.uri !== head.uri && (head.type !== "queue" || st(p).sel === y.uri);
      if (y.type !== "track") return html`<div class=${classMap({ murow: true, alb: true, now })} @click=${() => pickRow(y)}>${thumb(y)}<span class="nm"><b>${y.name}</b>${y.artist && y.artist !== head.name ? html`<small>${y.artist}</small>` : nothing}</span><ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></div>`;
      const pic = head.type === "queue" || head.type === "playlist";   // tracks from different albums: each with its cover, like Pulse's queue
      return html`<div class=${classMap({ murow: true, on, now, pic, heard: !!y.done })} @click=${() => pickRow(y)}>
        <button class="pl" title=${t("Afspelen")} @click=${ev => { stop(ev); play(p, y); }}>${pic ? html`${thumb(y)}<ha-icon class="ov" icon=${now ? (np.playing ? "mdi:volume-high" : "mdi:pause") : "mdi:play"}></ha-icon>`
          : now ? html`<ha-icon icon=${np.playing ? "mdi:volume-high" : "mdi:pause"}></ha-icon>` : html`<span>${y.pos || k + 1}</span><ha-icon icon="mdi:play"></ha-icon>`}</button>
        <span class="nm"><b>${y.name}</b>${y.ep ? (y.done || y.left ? html`<small class="eps">${y.done ? t("Beluisterd") : t("nog {n} min", { n: Math.max(1, Math.round(y.left / 60)) })}</small>` : nothing) : y.artist && y.artist !== head.artist ? html`<small>${y.artist}</small>` : nothing}</span>
        <span class="du">${y.dur ? mmss(y.dur) : ""}</span>
      </div>${on ? html`<div class="racts">${head.type === "queue" ? queueActs(p, y, now) : itemActs(p, y, { list: head.type === "playlist" ? head : null })}</div>` : nothing}`; })}</div>` : nothing}
  </aside>`;
}

/* shuffle and repeat beside the transport buttons: dimmed when off, the state in the icon and the tooltip */
const modeBtn = (p, icon, tip, on, go) => html`<button class=${classMap({ mode: true, on })} title=${tip} @click=${ev => { ev.stopPropagation(); go(); }}><ha-icon icon=${icon}></ha-icon></button>`;

/** the left: what plays now on the speaker (title, artist and album, back / play-pause / next, the time line to seek in),
 *  or "Muziek" when nothing plays. The library is browsed below and on the right, so this stays the player */
function player(p, np, where) {
  if (!np) return html`<div class="temp"><span>${t("Muziek")}</span><i class="dt"></i><span>${where}</span></div>
    <h1>${t("Muziek")}</h1><div class="sub">${t("Er speelt niets: kies hieronder een album, playlist of zender")}</div>`;
  const id = np.id, len = String(np.name).length, btn = (icon, svc, tip, cls = "") => html`<button class=${cls} title=${tip} @click=${ev => { ev.stopPropagation(); p.call("media_player", svc, { entity_id: id }); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`<div class="temp"><span>${t("Muziek")}</span><i class="dt"></i><span>${np.playing ? t("Speelt nu") : t("Gepauzeerd")}</span><i class="dt"></i><span>${target(p)?.name || ""}</span></div>
    ${keyed(nowImg(p, np) || "none", html`<i class=${classMap({ npc: true, muph: !nowImg(p, np) || BAD.has(nowImg(p, np)) })} style=${nowImg(p, np) && !BAD.has(nowImg(p, np)) ? `background-image:url("${nowImg(p, np)}")` : `--h:${hue(np.name)}`}></i>`)}
    <h1 class=${classMap({ long: len > 24, xlong: len > 44, xxlong: len > 64, muq: !!queueId(p) })} title=${queueId(p) ? `${np.name} · ${t("Wachtrij tonen")}` : np.name} @click=${ev => { if (!queueId(p)) return; ev.stopPropagation(); set(p, { view: "queue", q: null, open: null, openItem: null, sel: null }); }}>${np.name}</h1>
    <div class="sub">${[np.artist, np.albumName].filter(Boolean).join(" · ")}</div>
    <div class="muplay" @click=${ev => ev.stopPropagation()}>
      ${np.canShuffle ? modeBtn(p, np.shuffle ? "mdi:shuffle-variant" : "mdi:shuffle-disabled", np.shuffle ? t("Shuffle aan") : t("Shuffle uit"), !!np.shuffle, () => p.call("media_player", "shuffle_set", { entity_id: id, shuffle: !np.shuffle }).then(() => { QU.at = 0; p.requestUpdate(); })) : nothing}
      ${btn("mdi:skip-previous", "media_previous_track", t("Vorige"))}${btn(np.playing ? "mdi:pause" : "mdi:play", "media_play_pause", np.playing ? t("Pauze") : t("Afspelen"), "pp")}${btn("mdi:skip-next", "media_next_track", t("Volgende"))}
      ${np.canRepeat ? modeBtn(p, np.repeat === "one" ? "mdi:repeat-once" : np.repeat === "all" ? "mdi:repeat" : "mdi:repeat-off", np.repeat === "one" ? t("Herhaal één") : np.repeat === "all" ? t("Herhaal alles") : t("Herhalen uit"), np.repeat !== "off",
        () => p.call("media_player", "repeat_set", { entity_id: id, repeat: { off: "all", all: "one" }[np.repeat] || "off" })) : nothing}
      ${seekBar(p, np)}
    </div>`;
}

/* the strip as a carousel instead of cards (a toggle in the filter bar, kept per browser; not on phones): the picked item
   big in the middle, its neighbours turned away to both sides. Wheel, swipe or a tap on a neighbour turns it (and picks
   that item, so title, background and track list follow); a tap on the middle one plays it, holding opens it. Only the
   covers around the middle are drawn; in the performance mode they stay flat, without the turn and the reflection */
const VKEY = "hcn:muView", phone = () => matchMedia("(max-width:900px)").matches, tall = () => matchMedia("(orientation:portrait)").matches;
const carMode = () => { try { return localStorage.getItem(VKEY) === "car"; } catch { return false; } };
const CAR = { acc: 0, at: 0, x: null, moved: false };
const viewToggle = p => phone() ? nothing : html`<div class="seg pseg muvm"><button class=${carMode() ? "" : "on"} title=${t("Kaarten")} @click=${() => { try { localStorage.setItem(VKEY, "cards"); } catch {} p.requestUpdate(); }}><ha-icon icon="mdi:view-column-outline"></ha-icon></button><button class=${carMode() ? "on" : ""} title=${t("Carrousel")} @click=${() => { try { localStorage.setItem(VKEY, "car"); } catch {} p.requestUpdate(); }}><ha-icon icon="mdi:view-carousel-outline"></ha-icon></button></div>`;
function carousel(p, list, sel, np) {
  const idx = Math.max(0, list.findIndex(x => x.uri === sel.uri)), R = 5, flat = !!p.config.perfMode;
  const go = k => { const y = list[Math.max(0, Math.min(list.length - 1, k))]; if (y && y.uri !== sel.uri) set(p, { sel: y.uri }); };
  const wheel = ev => { ev.preventDefault(); ev.stopPropagation(); const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
    CAR.acc += d; if (Math.abs(CAR.acc) < 60 || Date.now() - CAR.at < 120) return; go(idx + Math.sign(CAR.acc)); CAR.acc = 0; CAR.at = Date.now(); };
  const down = ev => { ev.stopPropagation(); CAR.x = ev.clientX; CAR.moved = false; };
  const up = ev => { ev.stopPropagation(); if (CAR.x == null) return; const dx = ev.clientX - CAR.x; CAR.x = null;
    if (Math.abs(dx) > 30) { CAR.moved = true; go(idx - Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / 140))); } };
  const shown = list.map((y, k) => ({ y, k })).filter(({ k }) => Math.abs(k - idx) <= R);
  return html`<div class=${classMap({ mucar: true, flat })} @wheel=${wheel} @pointerdown=${down} @pointerup=${up} @pointercancel=${() => { CAR.x = null; }} @click=${ev => ev.stopPropagation()}>
    ${repeat(shown, o => o.y.qid || o.y.uri, ({ y, k }) => { const d = k - idx, a = Math.abs(d), sg = Math.sign(d), now = isNow(np, y);
      const x = d === 0 ? 0 : sg * (0.66 + (a - 1) * 0.3), tf = `translateX(calc(-50% + ${x} * var(--cv))) ${flat || !d ? "" : `rotateY(${-sg * 52}deg)`} scale(${d ? 0.8 : 1})`;
      const attrs = d === 0 ? pressDir(p, { tap: () => { if (!CAR.moved && canOpen(y)) openIt(p, y); }, hold: () => play(p, y) }) : nothing;
      return html`<div class=${classMap({ mucv: true, mid: d === 0, munow: now, logo: y.type === "radio" })} style=${`transform:${tf};z-index:${20 - a};opacity:${a >= R ? 0 : 1}`}
        @click=${d ? () => { if (!CAR.moved) go(k); } : null} ${attrs}>
        <div class="art">${cover(p, y)}</div>
        ${d === 0 ? html`<div class="cap"><b>${y.name}</b><small>${[y.artist, y.dur ? mmss(y.dur) : ""].filter(Boolean).join(" · ") || t(KIND[y.type] || "Nummer")}</small></div>` : nothing}
      </div>`; })}
    <div class="mucnt">${idx + 1} / ${list.length}</div>
  </div>`;
}

/** the Muziek view, built like a room: title block and the cards for the strip (panel.js renderMusic) */
/* the page follows what plays: opened while something plays it starts on the queue (not from the album card on the home
   page, that opens its album), and when the track changes after two minutes without a touch it goes back there too */
const FOLLOW = { title: "" };
function follow(p) {
  if (p._viewSwitch) { p._muEnter = Date.now(); QU.shown = ""; }   // entered: wait a moment for the player and mass_queue to be known
  const np = nowPlaying(p), enter = Date.now() - (p._muEnter || 0) < 5000, keep = p._muKeep; p._muKeep = false; if (keep) p._muEnter = 0;   // scroll to the one playing again
  const changed = !!np && FOLLOW.title !== np.id + "|" + np.title; if (np) FOLLOW.title = np.id + "|" + np.title;
  if (!np || !queueId(p) || keep) return;
  const s = st(p), idle = Date.now() - (p._muAt || 0) > 120000;
  if (!(enter || (changed && idle))) return;
  p._muEnter = 0;
  if (s.view === "queue" && !s.q && !s.open && !s.sel) return;
  p._mu = { ...s, view: "queue", q: null, open: null, openItem: null, sel: null }; try { sessionStorage.setItem(SKEY, JSON.stringify(p._mu)); } catch {}
}
export function muRoom(p) {
  follow(p);
  const { s, vk, base, list, openItem, sel } = current(p), stop = ev => ev.stopPropagation(), np = nowPlaying(p);
  const views = (np && queueId(p) ? [["queue", "Wachtrij"]] : []).concat(VIEWS.filter(([k]) => k === "new" || k === s.view || !LIB.get(k)?.items || LIB.get(k).items.length || LIB.get(k).err));
  VIEWS.forEach(([k]) => { if (k !== s.view) view(p, k); });   // the others load in the background, so the bar can drop empty ones
  const runQ = q => set(p, { q: q.trim() || null, open: null, openItem: null, sel: null });
  /* the bar, built like the room bar: one pill with the views used most (fewer on a phone), "+N" for the rest (a select, so a
     phone gets its own picker; a view picked from it joins the pill, like the open room does), a divider and the magnifier;
     the search opens in the pill itself, with a close button */
  const MAIN = phone() ? ["queue", "new", "fav"] : ["queue", "new", "fav", "playlists", "artists"];
  const onV = k => !s.q && (!openItem || openItem.type === "queue") && vk === k, pickV = k => { p._muSrch = false; p._muFit = null; set(p, { view: k, q: null, open: null, openItem: null, sel: null }); };
  const fit = p._muFit ?? MAIN.length, keep = MAIN.filter(k => views.some(v => v[0] === k)).slice(0, fit);   // p._muFit: how many fit (fitBar)
  let main = views.filter(([k]) => keep.includes(k) || onV(k)), rest = views.filter(v => !main.includes(v));
  if (rest.length === 1 && fit >= MAIN.length) { main = views; rest = []; }
  fitBar(p, keep.length);
  const closeS = () => { p._muSrch = false; if (s.q) runQ(""); else p.requestUpdate(); };
  const openS = () => { p._muSrch = true; p.requestUpdate(); p.updateComplete.then(() => p.renderRoot.querySelector(".musb input")?.focus()); };
  const filters = html`<div class="mlfilt" @click=${stop}>${p._muSrch || s.q ? html`<div class="seg pseg musb"><ha-icon icon="mdi:magnify"></ha-icon>
      <input type="search" placeholder=${t("Zoeken")} .value=${s.q || ""} @keydown=${ev => { ev.stopPropagation(); if (ev.key === "Enter") runQ(ev.target.value); if (ev.key === "Escape") closeS(); }} @change=${ev => runQ(ev.target.value)}>
      <button class="x" title=${t("Sluiten")} @click=${closeS}><ha-icon icon="mdi:close"></ha-icon></button></div>`
    : html`<div class="seg pseg">${main.map(([k, l]) => html`<button class=${onV(k) ? "on" : ""} @click=${() => pickV(k)}>${t(l)}</button>`)}
      ${rest.length ? html`<label class="muovf" title=${rest.map(([, l]) => t(l)).join(", ")}><b>+${rest.length}</b><ha-icon icon="mdi:chevron-down"></ha-icon>
        <select @change=${e => { if (e.target.value) pickV(e.target.value); }}><option value="" selected disabled>${t("Meer")}</option>${rest.map(([k, l]) => html`<option value=${k}>${t(l)}</option>`)}</select></label>` : nothing}
      <span class="sep"></span><button class="mulupe" title=${t("Zoeken")} @click=${openS}><ha-icon icon="mdi:magnify"></ha-icon></button></div>`}
  </div>`;
  const where = s.q ? t("Zoeken: {q}", { q: s.q }) : t(vk === "queue" ? "Wachtrij" : VIEWS.find(v => v[0] === vk)?.[1] || "Nieuw");
  if (!entryId(p) && ENTRY.tried) return { title: html`<section class="title mltitle"><div class="tl"><div class="temp"><span>${t("Muziek")}</span></div><h1>${t("Muziek")}</h1><div class="sub">${t("Music Assistant niet gevonden: vul de Music Assistant-ID in bij de instellingen")}</div></div></section>`, cards: [] };
  if (!sel) { const msg = list == null ? t("laden…") : s.q ? t("Niets gevonden") : LIB.get(vk)?.err ? t("Music Assistant gaf een fout: {e}", { e: LIB.get(vk).err }) : t("Hier staat nog niets");
    return { title: html`<section class="title mltitle mutitle"><div class="tl">${np ? player(p, np, where) : html`<div class="temp"><span>${t("Muziek")}</span><i class="dt"></i><span>${where}</span></div>
    <h1>${t("Muziek")}</h1><div class="sub">${msg}</div>`}${speakers(p, viewToggle(p))}${filters}${np ? html`<div class="sub muempty">${msg}</div>` : nothing}</div></section>`, cards: [] }; }   // while something plays the player takes the title: the note goes under the bar
  const title = html`<section class="title mltitle mutitle"><div class="tl">
    ${player(p, np, openItem ? openItem.name : where)}
    ${speakers(p, viewToggle(p))}
    ${filters}
  </div>${detail(p, { list, openItem, sel, np })}</section>`;
  const CAP = 80, shown = (list || []).slice(0, CAP);
  const lk = [vk, s.open || "", s.q || ""].join("|");   // another view, list or search: its list starts at the top (the queue at the one playing)
  if (p._muLk !== lk) { p._muLk = lk; if (vk === "queue") QU.shown = ""; else p.updateComplete.then(() => { const strip = p.shadowRoot?.querySelector(".strip"); if (strip) { strip.scrollTop = 0; strip.scrollLeft = 0; } }); }
  if (vk === "queue" && list?.length && QU.shown !== QU.key) { QU.shown = QU.key;   // bring the one playing into view, right and below
    p.updateComplete.then(() => requestAnimationFrame(() => { const r = p.shadowRoot; if (!r) return;
      const row = r.querySelector(".mudet .murow.now"), box = row?.closest(".murows");
      if (row && box) box.scrollTop += row.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2 + row.offsetHeight / 2;
      const card = r.querySelector(".strip .card.munow"), strip = card?.closest(".strip");   // the playing card first in the strip, like a picked title
      if (card && strip) { const a = card.getBoundingClientRect(), b = strip.getBoundingClientRect();
        if (phone()) { const go = () => { const a2 = card.getBoundingClientRect(), b2 = strip.getBoundingClientRect(); strip.scrollTop = Math.max(0, strip.scrollTop + a2.top - b2.top - 4); };   // the phone's strip is a grid that scrolls down
          go(); setTimeout(go, 400); }   // again once the title above has its final height (the picked item's line comes in late)
        else strip.scrollLeft = Math.max(0, strip.scrollLeft + a.left - b.left - parseFloat(getComputedStyle(strip).paddingLeft || 0)); } })); }
  const ph = phone(), pick = s.sel;
  const cards = shown.map((y, k) => { const now = isNow(np, y);
    if (ph && y.type === "track") return html`<div class=${classMap({ card: true, murc: true, mlsel: y.uri === pick, munow: now })} ${pressDir(p, { tap: () => set(p, { sel: y.uri === pick ? null : y.uri }), hold: y.play !== false ? () => play(p, y) : null })}>   <!-- phone: a track is a list row -->
      ${thumb(y)}<span class="nm"><b>${y.name}</b><small>${y.radio ? (now ? [np.name, np.artist].filter(Boolean).join(" · ") : t("Radiozender")) : y.artist}</small></span>   <!-- a station: the song on air while it plays -->
      <span class="du">${now ? html`<ha-icon icon=${np.playing ? "mdi:volume-high" : "mdi:pause"}></ha-icon>` : y.dur ? mmss(y.dur) : ""}</span></div>`;
    return html`<div class=${classMap({ card: true, mlib: true, mu: true, solid: y.type !== "radio", mlsel: y.uri === sel.uri, mutrk: y.type === "track", munow: now })} ${pressDir(p, { tap: () => ph && canOpen(y) ? openIt(p, y) : set(p, { sel: y.uri }), hold: y.play !== false ? () => play(p, y) : null })}>
      ${cover(p, y, { logo: y.type === "radio" })}
      ${y.type === "track" && openItem && openItem.type !== "artist" ? html`<div class="c">${y.pos || k + 1}${y.dur ? ` · ${mmss(y.dur)}` : ""}</div>` : s.q ? html`<div class="c">${t(KIND[y.type] || "Nummer")}</div>` : nothing}
      <div class="n">${y.name}</div>
      <div class="s">${now ? html`<ha-icon icon=${np.playing ? "mdi:volume-high" : "mdi:pause"}></ha-icon>` : nothing}${y.artist || (y.year ? String(y.year) : "")}</div>
    </div>`; });
  if ((list || []).length > CAP) cards.push(html`<div class="card mlmore"><div class="i">${ico("mdi:magnify", "search")}</div><div class="n">${t("nog {n}", { n: list.length - CAP })}</div><div class="s">${t("zoek om ze te vinden")}</div></div>`);
  if (carMode() && !phone() && (list || []).length) return { title, cards, carousel: carousel(p, list, sel, np) };
  return { title, cards };
}

export const muStyles = `
  .bg.mublur{inset:-6%;filter:blur(44px) saturate(1.25) brightness(.8);animation:fadeIn .4s ease-out both}   /* no slow zoom: invisible on a blurred cover, and it made every glass element above it re-blur each frame */
  .bg.mublur[style*="data:image/jpeg"]{inset:0;filter:none}   /* blurred already (soft()): just scaled up */
  .card.mlib.mu .mlbg{background-position:center}
  .card.mlib.mu.solid{backdrop-filter:none;-webkit-backdrop-filter:none}   /* the cover fills the card: a glass blur under it is never seen, yet it was paid for on ~60 cards (radio logos are not full, they keep it) */
  .card.mlib.mu .mlbg.logo{background-size:70% auto;background-color:rgba(255,255,255,.06)}
  .card.mlib .mlbg.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%));display:flex;align-items:center;justify-content:center}
  .card.mlib .mlbg.muph ha-icon{--mdc-icon-size:72px;width:72px;height:72px;color:rgba(255,255,255,.22);margin-top:-12%}
  .card.mlib .muprobe{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .card.mlib.mu .s ha-icon{--mdc-icon-size:13px;width:13px;height:13px;margin-right:4px;vertical-align:-2px}
  .card.mlib.mu.munow .s{color:#fff;font-variant-numeric:tabular-nums}
  .mutitle .muspk{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:16px}
  .mutitle .muspkb{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font-size:13px;font-weight:600;white-space:nowrap}
  .mutitle .muspkb ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .mutitle .muspkb em{font-style:normal;font-size:11px;padding:2px 7px;border-radius:999px;background:rgba(255,255,255,.2)}
  .mutitle .muspkb .dd{--mdc-icon-size:15px;width:15px;height:15px;opacity:.7;margin-left:-2px}
  .mutitle .muvol{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 12px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.08);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);color:#fff;font-size:12px}
  .mutitle .muvol ha-icon{--mdc-icon-size:16px;width:16px;height:16px;opacity:.8}
  .mutitle .muvol input{width:120px;accent-color:#fff}
  .mutitle .muvol b{min-width:2ch;font-weight:600;opacity:.8}
  .musl h3{margin:16px 0 4px;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;opacity:.6}
  .musr{display:grid;grid-template-columns:1fr 40px;align-items:center;gap:4px 8px;padding:10px 0;border-top:1px solid var(--line)}
  .musr:first-child{border-top:0}
  .musr .pick{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-width:0}
  .musr .pick span{min-width:0} .musr b{display:block;font-size:14px} .musr small{display:block;font-size:12px;opacity:.6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .musr .dot{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.4);box-sizing:border-box}
  .musr .dot.on{border:4px solid #fff} .musr .dot.play:not(.on){border-color:#7bd88f}
  .musr .ln{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.08)}
  .musr .ln.on{background:rgba(255,255,255,.9);color:#1d1d1f}
  .musr .ln ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .musr input[type=range]{grid-column:1 / -1;width:100%;accent-color:#fff;margin:2px 0 0 26px;width:calc(100% - 26px)}
  .murow{position:relative;display:grid;grid-template-columns:32px minmax(0,1fr) auto auto;align-items:center;gap:10px;min-height:44px;padding:0 8px 0 4px;border-radius:10px;cursor:pointer;color:var(--fg-2)}
  .murow:hover{background:rgba(255,255,255,.06)} .murow.on{background:rgba(255,255,255,.14);color:#fff} .murow.now{color:#fff;background:rgba(255,255,255,.1)} .murow.now .nm b{font-weight:700} .murow.heard .nm b{opacity:.5}
  .murow .pl{all:unset;cursor:pointer;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;font-size:12px;font-variant-numeric:tabular-nums;opacity:.8}
  .murow .pl ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .murow .pl>ha-icon[icon="mdi:play"]{display:none} .murow:hover .pl>span{display:none} .murow:hover .pl>ha-icon{display:block}
  .murow .nm{min-width:0} .murow .nm b,.murow .nm small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .murow .nm b{font-size:14px;font-weight:600} .murow .nm small{font-size:12px;opacity:.65}
  .murow .du{font-size:12px;font-variant-numeric:tabular-nums;opacity:.7}
  .mupl .musr .pick ha-icon{--mdc-icon-size:20px;width:20px;height:20px;opacity:.8}
  .mupl .munew{display:flex;gap:8px;margin-top:6px}
  .mupl .munew input{flex:1;min-width:0;height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:14px;outline:none}
  .mupl .munew button{all:unset;cursor:pointer;display:inline-flex;align-items:center;gap:6px;height:40px;padding:0 16px;border-radius:999px;background:rgba(255,255,255,.9);color:#1d1d1f;font-size:13px;font-weight:600}
  .mupl .munew button ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .mutl .tm:last-child{text-align:right}
  .mutl .bar{position:relative;flex:1;height:4px;border-radius:2px;background:linear-gradient(90deg,#fff var(--p),rgba(255,255,255,.25) var(--p))}
  .mutl .bar::after{content:"";position:absolute;left:var(--p);top:50%;width:12px;height:12px;border-radius:50%;background:#fff;transform:translate(-50%,-50%);box-shadow:0 1px 4px rgba(0,0,0,.4)}
  .mutl .bar.sk{cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
  .mutl .bar.sk::before{content:"";position:absolute;left:-8px;right:-8px;top:-14px;bottom:-14px}   /* a finger-sized place to grab the thin line */
  .mutl .bar input{position:absolute;left:0;top:50%;width:100%;height:4px;margin:0;transform:translateY(-50%);opacity:0;pointer-events:none}   /* only for the keyboard: the line itself takes the pointer */
  .mutitle .muvm{height:36px} .mutitle .muvm button{padding:0 12px} .mltitle .muvm ha-icon{--mdc-icon-size:18px;width:18px;height:18px;display:block}
  .mucar{--cv:calc(200px * var(--cz, 1));position:absolute;left:0;right:0;bottom:91px;height:var(--cv);perspective:1400px;perspective-origin:50% 40%;touch-action:pan-y;user-select:none;-webkit-user-select:none;z-index:2}
  .mucv{position:absolute;left:50%;top:0;width:var(--cv);height:var(--cv);transition:transform .5s var(--ease), opacity .4s;transform-style:preserve-3d;cursor:pointer;will-change:transform}
  .mucv .art{position:absolute;inset:0;border-radius:12px;overflow:hidden;box-shadow:0 18px 44px rgba(0,0,0,.5);-webkit-box-reflect:below 4px linear-gradient(transparent 72%, rgba(255,255,255,.22))}
  .mucar.flat .mucv .art{-webkit-box-reflect:none}
  .mucv .art .mlbg{position:absolute;inset:0;background-size:cover;background-position:center}
  .mucv.logo .art .mlbg{background-size:70% auto;background-repeat:no-repeat;background-color:rgba(255,255,255,.08)}
  .mucv .art .muprobe{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .mucv .art .muph{display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}
  .mucv .art .muph ha-icon{--mdc-icon-size:72px;width:72px;height:72px;color:rgba(255,255,255,.22)}
  .mucv:not(.mid) .art::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.28)}
  .mucv.mid .art{outline:2px solid rgba(255,255,255,.9);outline-offset:-2px}
  .mucv .cap{position:absolute;left:0;right:0;bottom:0;padding:44px 14px 12px;border-radius:0 0 12px 12px;background:linear-gradient(transparent,rgba(0,0,0,.72));color:#fff}
  .mucv .cap b,.mucv .cap small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mucv .cap b{font-size:15px} .mucv .cap small{font-size:12px;opacity:.75}
  .mucar .mucnt{position:absolute;left:50%;bottom:-28px;transform:translateX(-50%);font-size:11px;letter-spacing:1px;opacity:.55;font-variant-numeric:tabular-nums}
  .mltitle .muempty{margin-top:14px;color:var(--fg-2)}
  .mltitle .mlfilt .seg .sep{width:1px;height:20px;background:var(--line);align-self:center;margin:0 4px 0 6px;flex:none}
  .mltitle .mlfilt .seg .muovf{position:relative;display:inline-flex;align-items:center;gap:2px;padding:0 10px 0 14px;border-radius:999px;color:var(--fg-3);font-size:12px;cursor:pointer;flex:none}
  .mltitle .mlfilt .seg .muovf ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .mltitle .mlfilt .seg .muovf select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;font:inherit}
  .mltitle .mlfilt .seg .mulupe{padding:0 12px;display:inline-flex;align-items:center} .mltitle .mlfilt .seg .mulupe ha-icon,.mltitle .musb>ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .mltitle .musb{align-items:center;gap:8px;padding:4px 4px 4px 16px;color:var(--fg-2)}
  .mltitle .musb input{all:unset;width:clamp(160px,24vw,320px);font-size:14px;color:var(--fg)} .mltitle .musb input::placeholder{color:var(--fg-3)}
  .mltitle .musb .x{width:36px;padding:0;display:inline-flex;align-items:center;justify-content:center} .mltitle .musb .x ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  /* the player on the left */
  .mutitle h1.muq{cursor:pointer}
  .mutitle .muplay{display:flex;align-items:center;gap:6px;margin-top:16px;max-width:620px}
  .mutitle .muplay>button{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:50%;color:#fff}
  .mutitle .muplay>button:hover{background:rgba(255,255,255,.1)}
  .mutitle .muplay>button.mode{width:36px;height:36px;opacity:.45} .mutitle .muplay>button.mode.on{opacity:1} .mutitle .muplay>button.mode ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mutitle .muplay>button.pp{width:48px;height:48px;background:rgba(255,255,255,.92);color:#1d1d1f}
  .mutitle .muplay>button ha-icon{--mdc-icon-size:24px;width:24px;height:24px}
  .mutitle .muplay .mutl{flex:1;display:flex;align-items:center;gap:10px;margin-left:10px;min-width:160px}
  /* the picked item on the right: floats beside the title (bottom aligned), never moves it */
  .mutitle .muside{width:min(24vw,360px)}
  /* long titles (podcast episodes run to 100 characters and more): smaller from 65 characters on and never more than three
     lines, the whole title in the tooltip */
  .title.mutitle h1{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;overflow:hidden}
  .title.mutitle h1.xxlong{font-size:clamp(26px,2.7vw,40px);letter-spacing:-.8px;line-height:1.12}
  @media (min-width:1101px){ .title.mutitle{padding-right:calc(min(24vw,360px) + 40px)} .title.mutitle .muside{position:absolute;right:0;bottom:0} }
  @media (max-width:1100px) and (min-width:901px){ .title.mutitle .muside{width:300px;align-self:end} }
  @media (max-width:900px){ .title.mutitle .muside{width:auto;margin-top:18px} }
  /* the phone: title and strip share the screen (the strip scrolls below it), so the title stays compact. The title in two
     lines at most, the time line under the buttons, speaker and volume in one row, the views scroll sideways with
     the search as a button at their end, and on the right only the picked item with its buttons (the strip is the list) */
  @media (max-width:900px){
    .title.mutitle h1,.title.mutitle h1.long,.title.mutitle h1.xlong{font-size:30px;letter-spacing:-.8px;line-height:1.1;margin:6px 0 4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .title.mutitle .sub{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .mutitle .muplay{flex-wrap:wrap;justify-content:center;gap:2px 8px;margin-top:8px}
    .mutitle .muplay .mutl{flex:1 1 100%;margin:2px 0 0;min-width:0}
    .mutitle .muspk{flex-wrap:nowrap;margin-top:10px}
    .mutitle .muspkb{flex:0 0 auto;min-width:0;max-width:48%} .mutitle .muspkb span{overflow:hidden;text-overflow:ellipsis}
    .mutitle .muvol{flex:1 1 0;min-width:0;padding:0 10px;gap:6px} .mutitle .muvol input{flex:1;width:auto;min-width:30px}
    .mltitle.mutitle .mlfilt{flex-wrap:nowrap;margin-top:12px;gap:6px}
    .mltitle.mutitle .mlfilt .seg{flex:1 1 auto;min-width:0;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
    .mltitle.mutitle .mlfilt .seg::-webkit-scrollbar{display:none}
    .title.mutitle .muside.mucomp{margin-top:12px}
    .mudet.mucomp{flex-direction:row;flex-wrap:wrap;align-items:center;padding:8px;gap:4px 6px;max-height:none} .mudet.mucomp .dhd{flex:1 1 180px;min-width:0;padding:0 2px} .mudet.mucomp .dact{flex:0 1 auto;padding:0;border-bottom:0}
  }
  .mutitle .npc{display:none}
  /* tracks as list rows on phones (the strip there is a grid that scrolls down): small cover, name and artist, the length
     or what plays; a row spans the whole width, albums, playlists and artists stay tiles */
  .strip .card.murc{all:unset;box-sizing:border-box;grid-column:1 / -1;display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:12px;height:58px;padding:6px 12px 6px 7px;border-radius:12px;background:rgba(255,255,255,.07);color:#fff;cursor:pointer;-webkit-user-select:none;user-select:none}
  .strip .card.murc.munow{background:rgba(255,255,255,.13)} .strip .card.murc.munow .nm b{font-weight:700} .strip .card.murc.mlsel{background:rgba(255,255,255,.2);box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.7)}
  .murc .th{width:44px;height:44px;border-radius:8px;background-size:cover;background-position:center;display:flex;align-items:center;justify-content:center}
  .murc .th.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))} .murc .th ha-icon{--mdc-icon-size:18px;width:18px;height:18px;color:rgba(255,255,255,.4)}
  .murc .nm{min-width:0} .murc .nm b,.murc .nm small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .murc .nm b{font-size:15px;font-weight:600} .murc .nm small{font-size:12.5px;opacity:.65;margin-top:1px}
  .murc .du{font-size:12px;font-variant-numeric:tabular-nums;opacity:.7} .murc .du ha-icon{--mdc-icon-size:18px;width:18px;height:18px;opacity:1}
  .mudet .dbk{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:30px;height:40px;margin:0 -6px 0 -4px;border-radius:10px;color:#fff} .mudet .dbk ha-icon{--mdc-icon-size:26px;width:26px;height:26px}
  .mudet .dx{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;color:#fff;opacity:.7} .mudet .dx ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  /* the phone upright: the player as one block (small cover, title and artist beside it, the time line, the buttons), then
     speaker and views; the list below gets the rest of the screen */
  @media (max-width:900px) and (orientation:portrait){
    .title.mutitle .tl:has(.npc){display:grid;grid-template-columns:64px minmax(0,1fr);grid-template-areas:"cov h1" "cov sub" "play play" "spk spk" "filt filt";column-gap:12px;align-items:center}
    .title.mutitle .tl:has(.npc) .temp{display:none}
    .mutitle .npc{grid-area:cov;display:flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:10px;background-size:cover;background-position:center;box-shadow:0 6px 18px rgba(0,0,0,.35)}
    .mutitle .npc.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}
    .title.mutitle .tl:has(.npc) h1,.title.mutitle .tl:has(.npc) h1.long,.title.mutitle .tl:has(.npc) h1.xlong{grid-area:h1;align-self:end;font-size:21px;letter-spacing:-.3px;line-height:1.15;margin:0}
    .title.mutitle .tl:has(.npc) .sub{grid-area:sub;align-self:start;font-size:13px;margin-top:3px}
    .title.mutitle .tl:has(.npc) .muplay{grid-area:play;margin-top:12px}
    .title.mutitle .tl:has(.npc) .muplay .mutl{order:-1;margin:0 0 4px}
    .title.mutitle .tl:has(.npc) .muspk{grid-area:spk;margin-top:8px}
    .title.mutitle .tl:has(.npc) .mlfilt{grid-area:filt}
    .title.mutitle .muside.mucomp{margin-top:10px}
  }
  /* the phone on its side: too low for player, views, picked item and cards one below the other. The title in two columns
     (the player left; views and the picked item right), without the line above the title and the artist line, and the
     cards four in a row, like every page on its side */
  @media (max-width:900px) and (orientation:landscape) and (max-height:560px){
    .title.mutitle{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,46%);grid-template-areas:"h1 filt" "play side" "spk side";gap:6px 16px;align-items:start}
    .title.mutitle .tl{display:contents}
    .title.mutitle .temp,.title.mutitle .sub{display:none}
    .title.mutitle h1,.title.mutitle h1.long,.title.mutitle h1.xlong{grid-area:h1;font-size:24px;-webkit-line-clamp:1;margin:0;align-self:center}
    .mutitle .muplay{grid-area:play;flex-wrap:nowrap;justify-content:flex-start;margin-top:0}
    .mutitle .muplay .mutl{flex:1 1 auto;margin:0 0 0 6px}
    .mutitle .muspk{grid-area:spk;margin-top:0}
    .mltitle.mutitle .mlfilt{grid-area:filt;margin-top:0}
    .title.mutitle .muside.mucomp{grid-area:side;margin-top:0}
  }
  .mudet{display:flex;flex-direction:column;max-height:min(44vh,460px);padding:12px 6px 6px;border:1px solid var(--line);border-radius:var(--radius, 18px);background:rgba(20,20,24,.32);backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);color:#fff}
  .mudet .th{flex:none;display:flex;align-items:center;justify-content:center;width:40px;height:40px;border-radius:8px;background-size:cover;background-position:center}
  .mudet .th.big{width:64px;height:64px;border-radius:10px;box-shadow:0 8px 20px rgba(0,0,0,.35)}
  .mudet .th.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}
  .mudet .th ha-icon{--mdc-icon-size:20px;width:20px;height:20px;color:rgba(255,255,255,.4)} .mudet .th.big ha-icon{--mdc-icon-size:28px;width:28px;height:28px}
  .mudet .dhd{display:flex;align-items:center;gap:12px;padding:0 8px}
  .mudet .dti{min-width:0;flex:1} .mudet .dti b,.mudet .dti small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mudet .dti b{font-size:16px} .mudet .dti small{font-size:12px;opacity:.7;margin-top:2px}
  .mudet ha-icon.fav{--mdc-icon-size:18px;width:18px;height:18px;opacity:.8}
  .mudet button.fav{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;color:#fff;opacity:.6} .mudet button.fav:hover{opacity:1;background:rgba(255,255,255,.12)} .mudet button.fav.on{opacity:.95}
  .mudet button.fav ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mudet .dtog{all:unset;cursor:pointer;flex:none;display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.08);color:#fff} .mudet .dtog:hover{background:rgba(255,255,255,.18)}
  .mudet .dtog ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .mudet.mubig{padding:10px;gap:10px}
  .mubig .bigc{position:relative;flex:none;width:100%;aspect-ratio:1;border-radius:12px;overflow:hidden}
  .title.mutitle .muside.mubig{max-height:none;width:min(24vw,360px,calc(min(56vh,560px) - 130px))}   /* as wide as the cover can be high, so its margin is the same all round */
  .mubig .bc{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background-size:cover;background-position:center}
  .mubig .bc.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))} .mubig .bc ha-icon{--mdc-icon-size:56px;width:56px;height:56px;color:rgba(255,255,255,.4)}
  .mubig .dtog{position:absolute;top:8px;right:8px;background:rgba(0,0,0,.45);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)} .mubig .dtog:hover{background:rgba(0,0,0,.6)}
  .mudet.mubig .dhd{padding:0 4px} .mudet.mubig .dact{padding:0 2px;border-bottom:0}
  .mudet .dact,.mudet .racts{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
  .mudet .dact{padding:12px 8px 10px;border-bottom:1px solid var(--line)}
  .mudet .dact button,.mudet .racts button{all:unset;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:36px;height:36px;border-radius:999px;color:#fff}
  .mudet .dact button:hover,.mudet .racts button:hover{background:rgba(255,255,255,.12)}
  .mudet .dact button.go{padding:0 14px 0 10px;margin-right:4px;background:rgba(255,255,255,.92);color:#1d1d1f;font-size:13px;font-weight:600}
  .mudet button ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mudet .dempty{padding:14px 10px;font-size:13px;opacity:.6}
  .mudet .murows{overflow-y:auto;overscroll-behavior:contain;min-height:0;scrollbar-width:thin;padding-top:6px}
  .mudet .racts{padding:2px 8px 8px 46px;margin-bottom:4px;gap:6px;background:rgba(255,255,255,.14);border-radius:0 0 10px 10px} .mudet .murow.pic.on + .racts{padding-left:54px}
  .mudet .murow.on:has(+ .racts){border-radius:10px 10px 0 0}
  .mudet .racts button{min-width:34px;height:34px;background:rgba(0,0,0,.16)} .mudet .racts button:hover{background:rgba(0,0,0,.3)}
  .mudet .racts button ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .murow.pic{grid-template-columns:40px minmax(0,1fr) auto auto;padding:3px 8px 3px 4px} .murow.pic .pl{position:relative;width:40px;height:40px;border-radius:8px;opacity:1;overflow:hidden}
  .murow.pic .pl>ha-icon.ov{display:block;opacity:0;position:absolute;inset:0;margin:auto;--mdc-icon-size:18px;width:18px;height:18px;color:#fff;filter:drop-shadow(0 1px 3px rgba(0,0,0,.8))}
  .murow.pic:hover .pl>ha-icon.ov,.murow.pic.now .pl>ha-icon.ov{opacity:1} .murow.pic:hover .pl .th ha-icon,.murow.pic.now .pl .th ha-icon{opacity:0} .murow.pic:hover .pl .th,.murow.pic.now .pl .th{filter:brightness(.55)}
  .murow.alb{grid-template-columns:40px minmax(0,1fr) auto;padding:4px 8px 4px 4px}
  .murow .chev{--mdc-icon-size:18px;width:18px;height:18px;opacity:.5}
  .mutl .tm{flex:none;font-size:11px;font-variant-numeric:tabular-nums;opacity:.8;min-width:4ch}
`;

/** the page as the panel lists it (LIB_PAGES in pages.js): in the room bar unless turned off, else under More; the
 *  picked cover, blurred, as photo */
export const MUSIC_PAGE = {
  key: "muziek", icon: "mdi:music-box-multiple-outline", name: () => t("Muziek"), bgClass: "mublur",
  ready: muReady, inBar: p => p.config.music?.room !== false, bg: muBg, room: muRoom,
};
