// The Music page (Music Assistant), built like the Library page (libpage.js): what plays now at the top with the queue that
// follows and the speakers beside it (couple them, set each volume, move the music to another room), then the library as
// rows: recently played, new, playlists, favourites, radio, artists. A tab shows one of them whole; an album, playlist or
// artist opens as a page of its own with its tracks. The data and every call stay in musiclib.js, this file only draws.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "../i18n.js";
import {
  MA, GROUPING, PKEY, ENTRY, entryId, muPlayers, target, leaderOf, groupOf, nowPlaying, nowImg, seekBar, queueId, queueList, QU,
  isNow, view, search, children, play, st, set, openIt, goBack, cover, favBtn, itemActs, queueActs, modeBtn, mmss, hm, canOpen,
  thumb, KIND, VIEWS, LIB, BAD, hue,
} from "./musiclib.js";

const stop = ev => ev.stopPropagation();
const nameOf = (p, id) => p.hass.states[id]?.attributes.friendly_name || id;
const volOf = (p, id) => p.hass.states[id]?.attributes.volume_level;
const norm = s => String(s || "").toLowerCase().trim();
const scrollTop = p => p.updateComplete.then(() => p.renderRoot.querySelector(".lv")?.scrollTo({ top: 0 }));
const where = p => { const pl = target(p); return pl ? groupOf(p, pl.id).map(id => nameOf(p, id)).join(" + ") : ""; };
const pickView = (p, k) => { p._muSrch = false; set(p, { view: k, q: null, open: null, openItem: null, sel: null, back: [] }); scrollTop(p); };
const open = (p, y) => { openIt(p, y); scrollTop(p); };

/* a row of tiles, the same markup as the Library's rows (its .lvrow styles) */
const row = (name, n, body, more, cls) => html`<section class=${classMap({ lvrow: true, [cls || "x"]: !!cls })}>
  <header><h2>${name}${n ? html`<span> · ${n}</span>` : nothing}</h2>${more ? html`<button class="lvall" @click=${more}>${t("Alles bekijken")}</button>` : nothing}</header>
  <div class="lvscroll">${body}</div></section>`;

/** a square tile: the cover (round for an artist, a logo for a station), name and artist below. A tap opens an album,
 *  playlist, artist or podcast and plays the rest; the play button on the cover plays it right away */
function tile(p, y, np) {
  const now = isNow(np, y), go = () => canOpen(y) ? open(p, y) : play(p, y);
  return html`<button class=${classMap({ mvt: true, round: y.type === "artist", mvlogo: y.type === "radio", now })} title=${y.name} @click=${go}>
    <span class="mvart">${cover(p, y, { logo: y.type === "radio" })}
      ${y.play !== false && y.type !== "artist" ? html`<span class="mvgo" title=${t("Afspelen")} @click=${ev => { stop(ev); play(p, y); }}><ha-icon icon=${now && np?.playing ? "mdi:volume-high" : "mdi:play"}></ha-icon></span>` : nothing}</span>
    <b>${y.name}</b><small>${y.artist || (y.year ? String(y.year) : t(KIND[y.type] || "Nummer"))}</small>
  </button>`;
}

/** a track in a list (an album, a playlist, the queue): its number or cover, name, length; a tap shows its buttons */
function trackRow(p, y, { k = 0, pic = false, q = false, list = null, np = null, artist = "" } = {}) {
  const id = y.qid || y.uri, now = isNow(np, y), on = st(p).sel === id;
  const icon = now ? (np.playing ? "mdi:volume-high" : "mdi:pause") : "mdi:play";
  return html`<div class=${classMap({ murow: true, pic, now, on, heard: !!y.done })} @click=${() => set(p, { sel: on ? null : id })}>
    <button class="pl" title=${t("Afspelen")} @click=${ev => { stop(ev); play(p, y); }}>${pic ? html`${thumb(y)}<ha-icon class="ov" icon=${icon}></ha-icon>`
      : now ? html`<ha-icon icon=${icon}></ha-icon>` : html`<span>${y.pos || k + 1}</span><ha-icon icon="mdi:play"></ha-icon>`}</button>
    <span class="nm"><b>${y.name}</b>${y.ep ? (y.done || y.left ? html`<small>${y.done ? t("Beluisterd") : t("nog {n} min", { n: Math.max(1, Math.round(y.left / 60)) })}</small>` : nothing)
      : y.artist && y.artist !== artist ? html`<small>${y.artist}</small>` : nothing}</span>
    <span class="du">${y.dur ? mmss(y.dur) : ""}</span>
  </div>${on ? html`<div class="racts">${q ? queueActs(p, y, now) : itemActs(p, y, { list })}</div>` : nothing}`;
}

/** what the page shows when nothing plays: the album heard last (else the newest), to start again with one tap */
export const featured = p => (view(p, "recent") || [])[0] || (view(p, "new") || [])[0] || null;
/* the service an item or stream comes from, by the start of its uri (Music Assistant's provider domains) */
const PROV = { spotify: "Spotify", apple_music: "Apple Music", tidal: "Tidal", qobuz: "Qobuz", deezer: "Deezer", ytmusic: "YouTube Music", soundcloud: "SoundCloud",
  tunein: "TuneIn", radiobrowser: "Radio Browser", plex: "Plex", jellyfin: "Jellyfin", subsonic: "Subsonic", filesystem_local: "files", filesystem_smb: "files", audible: "Audible" };
const provOf = uri => { const v = PROV[(String(uri || "").match(/^([a-z_]+?)(?:--\w+)?:\/\//) || [])[1]] || ""; return v === "files" ? t("Eigen bestanden") : v; };
function againHero(p) {
  const x = featured(p);
  if (!x) return html`<section class="mltitle lvhero mvempty"><div class="temp"><span>${t("Muziek")}</span>${where(p) ? html`<i class="dt"></i><span>${where(p)}</span>` : nothing}</div>
    <h1>${t("Muziek")}</h1><div class="sub">${t("Er speelt niets: kies hieronder een album, playlist of zender")}</div></section>`;
  const len = String(x.name).length, pl = target(p), prov = provOf(x.uri);
  const shuffle = () => p.call("media_player", "shuffle_set", { entity_id: leaderOf(p, pl.id), shuffle: true }).then(() => play(p, x)).catch(() => {});
  return html`<section class="mltitle lvhero mvnow mvagain">
    <button class="mvcov" title=${x.name} @click=${() => canOpen(x) ? open(p, x) : play(p, x)}>${cover(p, x)}</button>
    <div class="mvmeta">
      <div class="temp"><span>${t("Laatst gehoord")}</span>${where(p) ? html`<i class="dt"></i><span>${where(p)}</span>` : nothing}</div>
      <h1 class=${classMap({ long: len > 24, xlong: len > 44 })} title=${x.name}>${x.name}</h1>
      <div class="sub">${[x.artist, x.year].filter(Boolean).join(" · ")}</div>
      ${prov ? html`<div class="mvtags"><span class="lvbadge">${prov}</span></div>` : nothing}
      <div class="pills">
        ${x.play !== false ? html`<button class="tap mvplay" @click=${() => play(p, x)}><ha-icon icon="mdi:play"></ha-icon><span>${t("Afspelen")}</span></button>` : nothing}
        ${["album", "playlist"].includes(x.type) && pl ? html`<button class="tap" @click=${shuffle}><ha-icon icon="mdi:shuffle-variant"></ha-icon><span>${t("Shuffle")}</span></button>` : nothing}
        ${canOpen(x) ? html`<button class="tap" @click=${() => open(p, x)}><ha-icon icon="mdi:information-outline"></ha-icon><span>${t("Meer info")}</span></button>` : nothing}
        ${favBtn(p, x)}
      </div>
    </div>
  </section>`;
}

/** the top left: what plays now (cover, title, artist and album, the buttons, the time line), or the album heard last */
function hero(p, np) {
  if (!np) return againHero(p);
  const img = nowImg(p, np), ok = !!img && !BAD.has(img), id = np.id, len = String(np.name).length;
  const btn = (icon, svc, tip, cls = "") => html`<button class=${cls} title=${tip} @click=${ev => { stop(ev); p.call("media_player", svc, { entity_id: id }); }}><ha-icon icon=${icon}></ha-icon></button>`;
  return html`<section class="mltitle mvnow">
    <i class=${classMap({ mvcov: true, muph: !ok })} style=${ok ? `background-image:url("${img}")` : `--h:${hue(np.name)}`}>${ok ? html`<img class="muprobe" src=${img} alt="" @error=${() => { BAD.add(img); p.requestUpdate(); }}>` : html`<ha-icon icon="mdi:music"></ha-icon>`}</i>
    <div class="mvmeta">
      <div class="temp"><span>${np.playing ? t("Speelt nu") : t("Gepauzeerd")}</span><i class="dt"></i><span>${where(p)}</span></div>
      <h1 class=${classMap({ long: len > 24, xlong: len > 44 })} title=${np.name}>${np.name}</h1>
      <div class="sub">${[np.artist, np.albumName].filter(Boolean).join(" · ")}</div>
      ${provOf(np.uri) ? html`<div class="mvtags"><span class="lvbadge">${provOf(np.uri)}</span></div>` : nothing}
      <div class="mvctl">
        ${np.canShuffle ? modeBtn(p, np.shuffle ? "mdi:shuffle-variant" : "mdi:shuffle-disabled", np.shuffle ? t("Shuffle aan") : t("Shuffle uit"), !!np.shuffle,
          () => p.call("media_player", "shuffle_set", { entity_id: id, shuffle: !np.shuffle }).then(() => { QU.at = 0; p.requestUpdate(); })) : nothing}
        ${btn("mdi:skip-previous", "media_previous_track", t("Vorige"))}${btn(np.playing ? "mdi:pause" : "mdi:play", "media_play_pause", np.playing ? t("Pauze") : t("Afspelen"), "pp")}${btn("mdi:skip-next", "media_next_track", t("Volgende"))}
        ${np.canRepeat ? modeBtn(p, np.repeat === "one" ? "mdi:repeat-once" : np.repeat === "all" ? "mdi:repeat" : "mdi:repeat-off", np.repeat === "one" ? t("Herhaal één") : np.repeat === "all" ? t("Herhaal alles") : t("Herhalen uit"), np.repeat !== "off",
          () => p.call("media_player", "repeat_set", { entity_id: id, repeat: { off: "all", all: "one" }[np.repeat] || "off" })) : nothing}
      </div>
      ${seekBar(p, np)}
    </div>
  </section>`;
}

/* the queue after the one playing (mass_queue): the next four under the player, all of it on the Queue tab */
function nextUp(p, np) {
  const list = queueList(p); if (!np || !list?.length) return null;
  const i = list.findIndex(y => isNow(np, y)); return list.slice(i + 1);
}
function upNext(p, np) {
  const next = nextUp(p, np); if (!next?.length) return nothing;
  return html`<section class="lvrow mvnext">
    <header><h2>${t("Hierna")}<span> · ${t("{n} in de wachtrij", { n: next.length })}</span></h2><button class="lvall" @click=${() => pickView(p, "queue")}>${t("Wachtrij tonen")}</button></header>
    <div class="mvl mvcols">${next.slice(0, 6).map(y => trackRow(p, y, { pic: true, q: true, np }))}</div>
  </section>`;
}

/** the speakers beside the player: the group that plays together first (one volume for all of them, and each its own),
 *  then the others. A tap on a name plays there from now on, the switch couples a speaker or takes it out, and while
 *  something plays the music can move to another speaker (Music Assistant's transfer_queue) */
function speakers(p, np) {
  const list = muPlayers(p), pl = target(p); if (!pl) return nothing;
  const lead = leaderOf(p, pl.id), grp = groupOf(p, pl.id), can = id => (+p.hass.states[id]?.attributes.supported_features & GROUPING) > 0;
  const pick = id => { try { localStorage.setItem(PKEY, id); } catch {} p.requestUpdate(); };
  const link = id => grp.includes(id) ? p.call("media_player", "unjoin", { entity_id: id }) : p.call("media_player", "join", { entity_id: lead, group_members: [id] });
  const setVol = (ids, v) => p.call("media_player", "volume_set", { entity_id: ids, volume_level: v / 100 });
  const move = d => p.call(MA, "transfer_queue", { entity_id: d.id, source_player: lead, auto_play: true })
    .then(() => { pick(d.id); p.showToast?.(t("Verplaatst naar {n}", { n: d.name }), 2500, "ok"); }).catch(() => {});
  const slider = (v, go) => html`<input type="range" min="0" max="100" .value=${String(v)} aria-label=${t("Volume")} @pointerdown=${stop} @change=${ev => go(+ev.target.value)}>`;
  const sub = d => { const a = d.s.attributes; return d.s.state === "playing" ? [a.media_title, a.media_artist].filter(Boolean).join(" · ") || t("Speelt af") : d.s.state === "paused" ? t("Gepauzeerd") : d.s.state === "off" ? t("Uit") : t("Inactief"); };
  const vols = grp.map(id => volOf(p, id)).filter(v => v != null), gv = vols.length ? Math.round(vols.reduce((a, b) => a + b, 0) / vols.length * 100) : null;
  const srow = d => { const me = d.id === pl.id, inG = grp.includes(d.id), v = volOf(p, d.id);
    return html`<div class=${classMap({ mvsr: true, on: inG, me })}>
      <button class="mvsn" title=${t("Hier afspelen")} @click=${() => pick(d.id)}><i class="mvst"><ha-icon icon=${inG ? "mdi:speaker-wireless" : "mdi:speaker"}></ha-icon></i><span><b>${d.name}</b><small>${me ? t("speelt hier") : inG ? t("gekoppeld") : sub(d)}</small></span></button>
      ${!me && can(d.id) && can(pl.id) ? html`<button class=${classMap({ mvsw: true, on: inG })} role="switch" aria-checked=${inG ? "true" : "false"} title=${inG ? t("Loskoppelen") : t("Koppelen aan {n}", { n: pl.name })} @click=${() => link(d.id)}><ha-icon icon=${inG ? "mdi:check" : "mdi:plus"}></ha-icon></button>` : html`<span></span>`}
      ${inG && v != null ? html`<label class="mvvol">${slider(Math.round(v * 100), x => setVol(d.id, x))}<b>${Math.round(v * 100)}%</b></label>` : nothing}
    </div>`; };
  const others = list.filter(d => !grp.includes(d.id) && d.id !== pl.id);
  return html`<aside class="mvspk" @click=${stop}>
    <header><h3>${t("Speakers")}</h3><small>${grp.length > 1 ? t("{a} van {b} spelen samen", { a: grp.length, b: list.length }) : t("{n} speakers", { n: list.length })}</small></header>
    ${grp.length > 1 && gv != null ? html`<div class="mvgrp"><ha-icon icon="mdi:speaker-multiple"></ha-icon><b>${t("Volume van de groep")}</b><label class="mvvol">${slider(gv, x => setVol(grp, x))}<b>${gv}%</b></label></div>` : nothing}
    <div class="mvsl">${[pl, ...list.filter(d => grp.includes(d.id) && d.id !== pl.id), ...others].map(srow)}</div>
    ${np && others.length ? html`<label class="mvmove"><ha-icon icon="mdi:arrow-right"></ha-icon><span>${t("Muziek verplaatsen naar…")}</span>
      <select @change=${e => { const d = others.find(o => o.id === e.target.value); e.target.value = ""; if (d) move(d); }}><option value="" selected disabled>${t("Muziek verplaatsen naar")}</option>${others.map(d => html`<option value=${d.id}>${d.name}</option>`)}</select></label>` : nothing}
  </aside>`;
}

/** the tabs: Overview, the queue while something plays, the library's views that have something, and the search */
function bar(p, s, np) {
  VIEWS.forEach(([k]) => view(p, k));   // all of them load: the overview shows each as a row
  const vk = s.q ? "" : s.view || "home";
  const tabs = [["home", "Overzicht"], ...(np && queueId(p) ? [["queue", "Wachtrij"]] : []), ...VIEWS.filter(([k]) => { const c = LIB.get(k); return k === vk || !c?.items || c.items.length || c.err; })];
  const runQ = q => { set(p, { q: q.trim() || null, open: null, openItem: null, sel: null }); scrollTop(p); };
  const MAX = matchMedia("(max-width:900px)").matches ? 3 : 6;
  const main = tabs.filter(([k], i) => i < MAX || k === vk), rest = tabs.filter(v => !main.includes(v));
  return html`<div class="mltitle mvbar" @click=${stop}><div class="mlfilt">
    <div class="seg pseg">${main.map(([k, l]) => html`<button class=${vk === k ? "on" : ""} @click=${() => pickView(p, k)}>${t(l)}</button>`)}
      ${rest.length ? html`<label class="muovf" title=${rest.map(([, l]) => t(l)).join(", ")}><b>+${rest.length}</b><ha-icon icon="mdi:chevron-down"></ha-icon>
        <select @change=${e => { const v = e.target.value; e.target.value = ""; if (v) pickView(p, v); }}><option value="" selected disabled>${t("Meer")}</option>${rest.map(([k, l]) => html`<option value=${k}>${t(l)}</option>`)}</select></label>` : nothing}</div>
    <label class="mvsrch"><ha-icon icon="mdi:magnify"></ha-icon>
      <input type="search" placeholder=${t("Nummers, artiesten, albums, radio")} .value=${s.q || ""} @keydown=${ev => { ev.stopPropagation(); if (ev.key === "Enter") runQ(ev.target.value); if (ev.key === "Escape") { ev.target.value = ""; runQ(""); } }} @change=${ev => runQ(ev.target.value)}>
      ${s.q ? html`<button class="x" title=${t("Wissen")} @click=${() => runQ("")}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}</label>
  </div></div>`;
}

/* the overview: one row per view, in the order you reach for them */
const ROWS = ["recent", "new", "playlists", "fav", "radio", "artists", "podcasts", "audiobooks"], ROWN = 12;
function overview(p, np) {
  const rows = ROWS.map(k => ({ k, items: view(p, k) })), name = k => t(VIEWS.find(v => v[0] === k)[1]);
  if (rows.every(r => r.items == null)) return html`<p class="lvempty">${t("laden…")}</p>`;
  if (rows.every(r => !r.items?.length)) return html`<p class="lvempty">${t("Hier staat nog niets")}</p>`;
  return rows.map(({ k, items }) => items?.length ? row(name(k), items.length, items.slice(0, ROWN).map(y => tile(p, y, np)), items.length > ROWN ? () => pickView(p, k) : null, k === "artists" || k === "radio" ? "mvsmall" : "") : nothing);
}
/* one view whole, or the search, as a grid */
function grid(p, np, title, items, err) {
  if (items == null) return html`<p class="lvempty">${t("laden…")}</p>`;
  return html`<header class="lvghead"><h2>${title}<span> · ${items.length}</span></h2></header>
    ${items.length ? html`<div class="mvgrid">${items.map(y => tile(p, y, np))}</div>`
      : html`<p class="lvempty">${err ? t("Music Assistant gaf een fout: {e}", { e: err }) : t("Niets gevonden")}</p>`}`;
}
function queueView(p, np) {
  const list = queueList(p);
  if (!np || !queueId(p)) return html`<p class="lvempty">${t("Er speelt niets")}</p>`;
  if (list == null) return html`<p class="lvempty">${t("laden…")}</p>`;
  return html`<header class="lvghead"><h2>${t("Wachtrij")}<span> · ${where(p)}</span></h2></header>
    <div class="mvl mvq">${list.map(y => trackRow(p, y, { pic: true, q: true, np }))}</div>`;
}

/* an album's artist: the artist itself and their other albums, from the search (one request per artist, kept) and what the
   library views already hold */
function artistOf(p, x) {
  if (x.type !== "album" || !x.artist) return null;
  const name = x.artist.split(",")[0].trim(), hits = search(p, name) || [];
  const seen = new Set([x.uri]), albums = [...hits, ...[...LIB.values()].flatMap(c => c.items || [])]
    .filter(y => y.type === "album" && norm(y.artist).includes(norm(name)) && !seen.has(y.uri) && seen.add(y.uri));
  return { name, artist: hits.find(y => y.type === "artist" && norm(y.name) === norm(name)) || null, albums };
}

/** an opened album, playlist, artist or podcast: its cover and name, the buttons, its tracks (an artist: their albums),
 *  then the artist and more by them */
function opened(p, np) {
  const s = st(p), x = s.openItem, rows = children(p, x), isArt = x.type === "artist";
  const prev = (s.back || []).slice(-1)[0]?.openItem?.name || t("Muziek");
  const tracks = (rows || []).filter(y => y.type === "track"), subs = (rows || []).filter(y => y.type !== "track");
  const total = tracks.reduce((a, y) => a + (y.dur || 0), 0), len = String(x.name).length, pl = target(p);
  const meta = [x.artist, tracks.length ? t(x.type === "podcast" ? "{n} afleveringen" : "{n} nummers", { n: tracks.length }) : subs.length ? t("{n} albums", { n: subs.length }) : "", total ? hm(total) : ""].filter(Boolean).join(" · ");
  const leader = () => leaderOf(p, pl.id);
  const radio = y => p.call(MA, "play_media", { entity_id: leader(), media_id: y.uri, media_type: "artist", radio_mode: true })
    .then(() => p.showToast?.(t("Speelt op {n}", { n: pl.name }), 2500, "ok")).catch(() => {});
  const shuffle = () => p.call("media_player", "shuffle_set", { entity_id: leader(), shuffle: true }).then(() => play(p, x)).catch(() => {});
  const art = artistOf(p, x);
  return html`<button class="pill tap lvback" @click=${() => { goBack(p); scrollTop(p); }}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${prev}</span></button>
    <div class="mvahead">
      <span class=${classMap({ mvbig: true, round: isArt, mvlogo: x.type === "radio" })}>${cover(p, x)}</span>
      <section class="mltitle lvhero mvhd">
        <div class="temp"><span>${t(KIND[x.type] || "Album")}</span>${x.year ? html`<i class="dt"></i><span>${x.year}</span>` : nothing}</div>
        <h1 class=${classMap({ long: len > 24, xlong: len > 44 })}>${x.name}</h1>
        ${meta ? html`<div class="sub">${meta}</div>` : nothing}
        <div class="pills">
          ${x.play !== false ? html`<button class="tap mvplay" @click=${() => play(p, x)}><ha-icon icon="mdi:play"></ha-icon><span>${x.type === "podcast" && queueId(p) ? t("Nieuwste aflevering") : t("Afspelen")}</span></button>` : nothing}
          ${["album", "playlist"].includes(x.type) ? html`<button class="tap" @click=${shuffle}><ha-icon icon="mdi:shuffle-variant"></ha-icon><span>${t("Shuffle")}</span></button>` : nothing}
          ${isArt ? html`<button class="tap" @click=${() => radio(x)}><ha-icon icon="mdi:radio-tower"></ha-icon><span>${t("Artiestradio")}</span></button>` : nothing}
          ${pl ? html`<button class="tap" title=${t("Speakers")} @click=${() => p.openPopup({ type: "muspk" })}><ha-icon icon=${groupOf(p, pl.id).length > 1 ? "mdi:speaker-multiple" : "mdi:speaker"}></ha-icon><span>${where(p)}</span></button>` : nothing}
          ${x.type !== "radio" ? html`<button class="tap round" title=${t("Als volgende")} @click=${() => play(p, x, "next")}><ha-icon icon="mdi:playlist-play"></ha-icon></button>
            <button class="tap round" title=${t("In de wachtrij")} @click=${() => play(p, x, "add")}><ha-icon icon="mdi:playlist-plus"></ha-icon></button>` : nothing}
          ${favBtn(p, x)}
        </div>
      </section>
    </div>
    <div class="lvbody">
      ${rows == null && canOpen(x) ? html`<p class="lvempty">${t("laden…")}</p>` : nothing}
      ${tracks.length ? html`<section class="mvl mvtracks">${tracks.map((y, k) => trackRow(p, y, { k, pic: x.type === "playlist", list: x.type === "playlist" ? x : null, np, artist: x.artist }))}</section>` : nothing}
      ${subs.length ? html`<section><header class="lvghead"><h2>${t(isArt ? "Albums" : "Playlists")}<span> · ${subs.length}</span></h2></header><div class="mvgrid">${subs.map(y => tile(p, y, np))}</div></section>` : nothing}
      ${art?.artist ? html`<section class="mvwho">
        <span class="mvbig round">${cover(p, art.artist)}</span>
        <div><small>${t("Artiest")}</small><b>${art.artist.name}</b></div>
        <div class="pills"><button class="tap" @click=${() => open(p, art.artist)}><ha-icon icon="mdi:account-music"></ha-icon><span>${t("Naar de artiest")}</span></button>
          <button class="tap" @click=${() => radio(art.artist)}><ha-icon icon="mdi:radio-tower"></ha-icon><span>${t("Artiestradio")}</span></button></div>
      </section>` : nothing}
      ${art?.albums.length ? row(t("Meer van {n}", { n: art.name }), 0, art.albums.slice(0, ROWN).map(y => tile(p, y, np))) : nothing}
    </div>`;
}

/** the page (MUSIC_PAGE.room): the panel draws the body as is */
export function muPage(p) {
  const s = st(p), np = nowPlaying(p);
  if (!entryId(p) && ENTRY.tried) return { body: html`<div class="lv mv"><section class="mltitle lvhero"><div class="temp"><span>${t("Muziek")}</span></div><h1>${t("Muziek")}</h1>
    <div class="sub">${t("Music Assistant niet gevonden: vul de Music Assistant-ID in bij de instellingen")}</div></section></div>` };
  if (s.open && s.openItem) return { body: html`<div class="lv det mv">${opened(p, np)}</div>` };
  const vk = s.q ? "search" : s.view || "home";
  const body = vk === "search" ? grid(p, np, t("Zoeken: {q}", { q: s.q }), search(p, s.q))
    : vk === "queue" ? queueView(p, np)
    : VIEWS.some(v => v[0] === vk) ? grid(p, np, t(VIEWS.find(v => v[0] === vk)[1]), view(p, vk), LIB.get(vk)?.err)
    : overview(p, np);
  return { body: html`<div class="lv mv">
    <div class=${classMap({ mvtop: true, mvidle: !np })}><div class="mvleft">${hero(p, np)}${vk === "queue" ? nothing : upNext(p, np)}</div>${speakers(p, np)}</div>
    ${bar(p, s, np)}
    <div class="lvbody mvbody">${body}</div>
  </div>` };
}

export const mvStyles = `
  .lv.mv{padding-top:calc(144px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
  .lv.det.mv{padding-top:calc(130px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
  .mvtop{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,360px);gap:36px;align-items:start}
  .mvleft{min-width:0;display:flex;flex-direction:column;gap:26px}
  .mvnow{display:grid;grid-template-columns:clamp(150px,36%,300px) minmax(0,1fr);gap:clamp(20px,2.4vw,34px);align-items:center}
  .mvnow.lvhero{max-width:none}
  .mvcov{position:relative;display:grid;place-items:center;aspect-ratio:1;overflow:hidden;border-radius:var(--hc-radius-lg);background-size:cover;background-position:center;box-shadow:0 24px 60px rgba(var(--hc-shadow-rgb),calc(.5 * var(--hc-shadow-k)))}
  button.mvcov{all:unset;cursor:pointer;position:relative;display:block;width:100%;aspect-ratio:1;overflow:hidden;border-radius:var(--hc-radius-lg);box-shadow:0 24px 60px rgba(var(--hc-shadow-rgb),calc(.5 * var(--hc-shadow-k)))}
  button.mvcov .mlbg{position:absolute;inset:0;background-size:cover;background-position:center}
  .mvtags{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
  .mvagain .pills{margin-top:18px}
  .mvcov.muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}   /* literal: placeholder cover, its hue comes from the name */
  .mvcov ha-icon{--mdc-icon-size:56px;width:56px;height:56px;color:var(--hc-ink-4)}
  .mvcov .muprobe,.mvart .muprobe,.mvbig .muprobe{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .mvmeta{min-width:0}
  .mvnow h1{font-size:clamp(34px,4vw,72px);overflow-wrap:anywhere;font-weight:700;letter-spacing:-2.2px;line-height:1.02;margin:10px 0 8px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .mvnow h1.xlong{font-size:clamp(28px,3.2vw,44px);letter-spacing:-1px}
  .mvnow .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:clamp(16px,1.4vw,21px)}
  .mvctl{display:flex;align-items:center;gap:6px;margin:16px 0 10px}
  .mvctl>button{all:unset;cursor:pointer;flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;color:var(--hc-ink)}
  .mvctl>button:hover{background:var(--hc-fill-3)}
  .mvctl>button ha-icon{--mdc-icon-size:24px;width:24px;height:24px}
  .mvctl>button{width:52px;height:52px}
  .mvctl>button ha-icon{--mdc-icon-size:28px;width:28px;height:28px}
  .mvctl>button.pp{width:72px;height:72px;background:var(--hc-ink);color:rgb(var(--hc-shade-rgb))}
  .mvctl>button.pp:hover{background:var(--hc-ink-2)}
  .mvctl>button.pp ha-icon{--mdc-icon-size:34px;width:34px;height:34px}
  .mvctl>button.mode{width:38px;height:38px;opacity:.45} .mvctl>button.mode.on{opacity:1} .mvctl>button.mode ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvmeta .mutl{display:flex;align-items:center;gap:10px;max-width:560px}
  .mvnext header{margin-bottom:6px}
  .mvl{display:flex;flex-direction:column;gap:2px}
  .mvl .murow{min-height:48px}
  .mvcols{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px}
  .mvcols .murow{background:var(--hc-fill-2);border-radius:var(--hc-radius)}
  .mvcols .racts{grid-column:1 / -1}
  .mvtracks,.mvq{max-width:900px}
  .mvspk{padding:18px 18px 12px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));color:var(--hc-ink)}
  .mvsl{max-height:min(52vh,440px);overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain;margin:0 -6px;padding:0 6px}
  .mvspk header{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px}
  .mvspk h3{margin:0;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .mvspk header small{font-size:12px;color:var(--hc-ink-3)}
  .mvgrp{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:4px 10px;padding:12px;margin:0 -6px 6px;border-radius:var(--hc-radius-md);background:var(--hc-fill-3)}
  .mvgrp>ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .mvgrp>b{font-size:13px}
  .mvgrp .mvvol{grid-column:1 / -1}
  .mvsr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:6px 10px;padding:10px 0;border-top:1px solid var(--hc-line)}
  .mvgrp+.mvsr,header+.mvsr{border-top:0}
  .mvsn{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-width:0}
  .mvst{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:var(--hc-radius-sm);background:var(--hc-fill-3);color:var(--hc-ink-2)}
  .mvst ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvsr.on .mvst{background:var(--hc-fill-5);color:var(--hc-ink)}
  .mvsn span{min-width:0} .mvsn b{display:block;font-size:15px} .mvsn small{display:block;font-size:13px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mvsr.me .mvsn b::after{content:"";display:inline-block;width:6px;height:6px;margin-left:8px;border-radius:50%;background:var(--hc-ok);vertical-align:middle}
  .mvsw{all:unset;cursor:pointer;box-sizing:border-box;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1.5px solid var(--hc-line-on);color:var(--hc-ink);transition:background .2s,color .2s}
  .mvsw:hover{background:var(--hc-fill-3)}
  .mvsw.on{background:var(--hc-accent);border-color:transparent;color:var(--hc-on-accent)}
  .mvsw ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvvol{grid-column:1 / -1;display:flex;align-items:center;gap:10px;padding-left:52px}
  .mvgrp .mvvol{padding-left:28px}
  .mvvol input{flex:1;min-width:0;accent-color:var(--hc-ink)}
  .mvvol b{min-width:4ch;text-align:right;font-size:12px;font-weight:600;color:var(--hc-ink-2);font-variant-numeric:tabular-nums}
  .mvmove{position:relative;display:flex;align-items:center;justify-content:center;gap:10px;height:46px;margin-top:12px;border-radius:999px;border:1px solid var(--hc-line);background:var(--hc-fill-3);font-size:15px;font-weight:600;cursor:pointer}
  .mvmove:hover{background:var(--hc-fill-5)}
  .mvmove ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mvmove select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;font:inherit}
  .mvbar{margin-top:30px}
  .mvbar .mlfilt{margin-top:0;display:flex;flex-wrap:wrap;align-items:center;gap:12px}
  .mvsrch{position:relative;margin-left:auto;display:flex;align-items:center;gap:10px;height:46px;width:min(360px,100%);box-sizing:border-box;padding:0 8px 0 16px;border:1px solid var(--hc-line);border-radius:999px;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink)}
  .mvsrch>ha-icon{flex:none;--mdc-icon-size:19px;width:19px;height:19px;color:var(--hc-ink-2)}
  .mvsrch input{flex:1;min-width:0;border:0;background:none;outline:none;color:inherit;font:inherit;font-size:15px}
  .mvsrch input::placeholder{color:var(--hc-ink-3)}
  .mvsrch input::-webkit-search-cancel-button{display:none}
  .mvsrch .x{all:unset;cursor:pointer;display:grid;place-items:center;width:32px;height:32px;border-radius:50%}
  .mvsrch .x ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .mvbar .mlfilt .seg.pseg:not(.musb){max-width:100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none}
  .mvbar .mlfilt .seg.pseg::-webkit-scrollbar{display:none}
  .mvbar .mlfilt .seg.pseg button{flex:none;white-space:nowrap}
  .mvbody{margin-top:26px}
  .mvsmall .lvscroll{--lvw:clamp(112px,10vw,150px)}
  .mvt{all:unset;cursor:pointer;display:flex;flex-direction:column;gap:3px;min-width:0;scroll-snap-align:start}
  .mvart{position:relative;display:block;aspect-ratio:1;margin-bottom:7px;border-radius:var(--hc-radius);overflow:hidden;background:var(--hc-fill-3);box-shadow:0 8px 22px rgba(var(--hc-shadow-rgb),calc(.28 * var(--hc-shadow-k)));transition:transform .2s var(--ease)}
  .mvt:hover .mvart{transform:translateY(-2px)}
  .mvt.round .mvart{border-radius:50%}
  .mvt.now .mvart{outline:2px solid var(--hc-ink);outline-offset:2px}
  .mvart .mlbg,.mvbig .mlbg{position:absolute;inset:0;background-size:cover;background-position:center}
  .mvart .mlbg.logo,.mvbig.mvlogo .mlbg{background-size:70% auto;background-repeat:no-repeat;background-color:var(--hc-fill-2)}
  .mvart .muph,.mvbig .muph{display:grid;place-items:center;background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}   /* literal: placeholder cover, its hue comes from the name */
  .mvart .muph ha-icon{--mdc-icon-size:40px;width:40px;height:40px;color:var(--hc-ink-4)}
  .mvbig .muph ha-icon{--mdc-icon-size:72px;width:72px;height:72px;color:var(--hc-ink-4)}
  .mvgo{position:absolute;right:8px;bottom:8px;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;background:var(--hc-accent);color:var(--hc-on-accent);opacity:0;transform:translateY(4px);transition:opacity .2s,transform .2s;box-shadow:0 4px 14px rgba(var(--hc-shadow-rgb),calc(.4 * var(--hc-shadow-k)))}
  .mvgo ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvt:hover .mvgo,.mvt.now .mvgo{opacity:1;transform:none}
  @media (hover:none){.mvgo{opacity:1;transform:none;width:34px;height:34px}}
  .mvt b{font-size:14px;font-weight:700;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mvt small{font-size:12px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mvt.round b,.mvt.round small{text-align:center}
  .mvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(128px,12vw,176px),1fr));gap:22px 16px;margin-top:14px}
  .mvahead{display:grid;grid-template-columns:clamp(170px,20vw,280px) minmax(0,1fr);gap:32px;align-items:end;margin-top:22px}
  .mvbig{position:relative;display:block;aspect-ratio:1;border-radius:var(--hc-radius-lg);overflow:hidden;background:var(--hc-fill-3);box-shadow:0 18px 44px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)))}
  .mvbig.round{border-radius:50%}
  .mvhd h1{font-size:clamp(36px,5vw,76px);letter-spacing:-2.4px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
  .mvhd .pills{flex-wrap:wrap}
  .mvhd .pills button.mvplay{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .mvhd .pills button.fav{width:36px;padding:0;justify-content:center}
  .mvhd .pills button.fav.on ha-icon{color:var(--hc-alert)}
  .mvwho{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:center;gap:18px;max-width:900px;padding:14px 18px 14px 14px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong))}
  .mvwho .mvbig{box-shadow:none}
  .mvwho .mvbig .muph ha-icon{--mdc-icon-size:30px;width:30px;height:30px}
  .mvwho small{display:block;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .mvwho b{display:block;font-size:19px;margin-top:2px}
  .mvwho .pills{margin:0;flex-wrap:wrap}
  @media (max-width:1100px){
    .mvtop{grid-template-columns:1fr;gap:24px}
  }
  @media (max-width:900px){
    .lv.mv{padding-top:calc(100px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
    .mvnow{grid-template-columns:96px minmax(0,1fr);gap:16px;align-items:center}
    .mvcols{grid-template-columns:1fr}
    .mvsrch{margin-left:0;width:100%}
    .mvagain .pills,.mvnow .mvtags{grid-column:1 / -1}
    .mvctl>button{width:46px;height:46px} .mvctl>button.pp{width:60px;height:60px}
    .mvnow h1,.mvnow h1.xlong{font-size:24px;letter-spacing:-.4px;margin:4px 0 2px}
    .mvnow .temp{display:none}
    .mvctl{grid-column:1 / -1;justify-content:center;margin:4px 0 0}
    .mvmeta{display:contents}
    .mvmeta .mutl{grid-column:1 / -1;max-width:none}
    .mvnow .mvmeta>h1,.mvnow .mvmeta>.sub{grid-column:2}
    .mvnow .mvcov{grid-row:1 / span 2}
    .mvahead{grid-template-columns:1fr;gap:18px;justify-items:start}
    .mvahead .mvbig{width:min(240px,60vw)}
    .mvhd h1{font-size:clamp(30px,9vw,48px);letter-spacing:-1.2px}
    .mvwho{grid-template-columns:56px minmax(0,1fr)}
    .mvwho .pills{grid-column:1 / -1}
    .mvgrid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:18px 12px}
  }
`;
