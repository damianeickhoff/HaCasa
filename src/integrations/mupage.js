// The Music page (Music Assistant), built like the Library page (libpage.js): the tabs, then what plays now with the speakers
// beside it (couple them, set each volume, move the music to another room) and the queue that follows, then the library as
// rows: recently played, new, playlists, favourites, radio, artists. A tab shows one of them whole; an album, playlist or
// artist opens as a page of its own with its tracks. Where the player is out of view a bar at the bottom has it. The data and
// every call stay in musiclib.js, the shared look (tabs, buttons, background) in stage.js; this file only draws.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "../i18n.js";
import {
  MA, GROUPING, ENTRY, entryId, muPlayers, target, leaderOf, groupOf, nowPlaying, heard, playsOn, pickPlayer, nowImg, seekBar, queueId, queueList, queueMoved, QU,
  isNow, view, search, children, play, st, set, openIt, goBack, cover, favBtn, itemActs, queueActs, modeBtn, mmss, hm, canOpen,
  thumb, KIND, VIEWS, LIB, BAD, hue, milkBtn,
} from "./musiclib.js";
import { tabs, searchField, lvScroll, topFade } from "./stage.js";

const stop = ev => ev.stopPropagation();
const nameOf = (p, id) => p.hass.states[id]?.attributes.friendly_name || id;
const volOf = (p, id) => p.hass.states[id]?.attributes.volume_level;
const norm = s => String(s || "").toLowerCase().trim();
const scrollTop = p => p.updateComplete.then(() => p.renderRoot.querySelector(".lv")?.scrollTo({ top: 0 }));
const where = p => { const pl = target(p); return pl ? groupOf(p, pl.id).map(id => nameOf(p, id)).join(" + ") : ""; };
const pickView = (p, k) => { set(p, { view: k, q: null, open: null, openItem: null, sel: null, back: [] }); scrollTop(p); };
const open = (p, y) => { openIt(p, y); scrollTop(p); };

/* a row of tiles, the same markup as the Library's rows (its .lvrow styles) */
const row = (name, body, more, cls) => html`<section class=${classMap({ lvrow: true, [cls || "x"]: !!cls })}>
  <header><h2>${name}</h2>${more ? html`<button class="lvall" @click=${more}>${t("Alles bekijken")}</button>` : nothing}</header>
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
const titleCls = name => { const n = String(name).length; return classMap({ mh1: true, long: n > 18, xlong: n > 36 }); };
const eyebrow = list => html`<div class="meye">${list.filter(Boolean).map(v => html`<span>${v}</span>`)}</div>`;
function againHero(p) {
  const x = featured(p);
  if (!x) return html`<section class="mvnow mvempty"><span class="mvcov"><ha-icon icon="mdi:music"></ha-icon></span>
    <div class="mvmeta">${eyebrow([t("Muziek"), where(p)])}<h1 class="mh1 long">${t("Er speelt niets")}</h1><div class="msub">${t("Kies hieronder een album, playlist of zender")}</div></div></section>`;
  const pl = target(p), prov = provOf(x.uri);
  const shuffle = () => p.call("media_player", "shuffle_set", { entity_id: leaderOf(p, pl.id), shuffle: true }).then(() => play(p, x)).catch(() => {});
  return html`<section class="mvnow">
    <button class="mvcov" title=${x.name} @click=${() => canOpen(x) ? open(p, x) : play(p, x)}>${cover(p, x)}</button>
    <div class="mvmeta">
      ${eyebrow([t("Laatst gehoord"), prov])}
      <h1 class=${titleCls(x.name)} title=${x.name}>${x.name}</h1>
      <div class="msub">${[x.artist, x.year].filter(Boolean).join(" · ")}</div>
      <div class="mbtns">
        ${x.play !== false ? html`<button class="mpri" @click=${() => play(p, x)}><ha-icon icon="mdi:play"></ha-icon><span>${t("Afspelen")}</span></button>` : nothing}
        ${["album", "playlist"].includes(x.type) && pl ? html`<button @click=${shuffle}><ha-icon icon="mdi:shuffle-variant"></ha-icon><span>${t("Shuffle")}</span></button>` : nothing}
        ${canOpen(x) ? html`<button class="round" title=${t("Meer info")} @click=${() => open(p, x)}><ha-icon icon="mdi:information-outline"></ha-icon></button>` : nothing}
        ${favBtn(p, x)}
      </div>
    </div>
  </section>`;
}

const ctl = (p, np, svc, icon, tip, cls = "") => html`<button class=${cls} title=${tip} @click=${ev => { stop(ev); p.call("media_player", svc, { entity_id: np.id }); }}><ha-icon icon=${icon}></ha-icon></button>`;
const playBtn = (p, np) => ctl(p, np, "media_play_pause", np.playing ? "mdi:pause" : "mdi:play", np.playing ? t("Pauze") : t("Afspelen"), "mvplay");
/** the cover of what plays, or the generic one while there is none or it does not load */
function nowCover(p, np, cls) {
  const img = nowImg(p, np), ok = !!img && !BAD.has(img);
  return html`<span class=${classMap({ [cls]: true, muph: !ok })} style=${ok ? `background-image:url("${img}")` : `--h:${hue(np.name)}`}>${ok ? html`<img class="muprobe" src=${img} alt="" @error=${() => { BAD.add(img); p.requestUpdate(); }}>` : html`<ha-icon icon="mdi:music"></ha-icon>`}</span>`;
}
/* a slider from 0 to 100; its line follows the finger, the value goes out on release */
const slider = (v, go, label) => html`<input class="mrng" type="range" min="0" max="100" .value=${String(v)} style=${`--v:${v}%`} aria-label=${label} @pointerdown=${stop}
  @input=${ev => ev.target.style.setProperty("--v", ev.target.value + "%")} @change=${ev => go(+ev.target.value)}>`;
const setVol = (p, ids, v) => p.call("media_player", "volume_set", { entity_id: ids, volume_level: v / 100 });
/** the speakers the music is on (a group together), their average volume in percent, or null when none tells */
function volume(p, np) {
  const ids = groupOf(p, np.speaker || np.id).filter(id => volOf(p, id) != null); if (!ids.length) return null;
  return { ids, v: Math.round(ids.reduce((a, id) => a + volOf(p, id), 0) / ids.length * 100) };
}
const srcOf = np => provOf(np.uri) || (np.app ? np.app[0].toUpperCase() + np.app.slice(1) : "");

/** the player: what plays now (cover, title, artist and album, the time line, the buttons, the volume), or the album heard last */
function hero(p, np) {
  if (!np) return againHero(p);
  const id = np.id, vol = volume(p, np), others = heard(p).filter(e => e.playing && e.id !== np.id);
  const album = np.albumName && norm(np.albumName) !== norm(np.name) ? np.albumName : "";
  return html`<section class="mvnow">
    ${nowCover(p, np, "mvcov")}
    <div class="mvmeta">
      ${eyebrow([np.playing ? t("Speelt nu") : t("Gepauzeerd"), np.on, srcOf(np)])}
      <h1 class=${titleCls(np.name)} title=${np.name}>${np.name}</h1>
      <div class="msub">${[np.artist, album].filter(Boolean).join(" · ")}</div>
      ${seekBar(p, np)}
      <div class="mvctl">
        ${np.canShuffle ? modeBtn(p, np.shuffle ? "mdi:shuffle-variant" : "mdi:shuffle-disabled", np.shuffle ? t("Shuffle aan") : t("Shuffle uit"), !!np.shuffle,
          () => p.call("media_player", "shuffle_set", { entity_id: id, shuffle: !np.shuffle }).then(() => { queueMoved(np); p.requestUpdate(); })) : nothing}
        ${np.canPrev ? ctl(p, np, "media_previous_track", "mdi:skip-previous", t("Vorige")) : nothing}${playBtn(p, np)}${np.canNext ? ctl(p, np, "media_next_track", "mdi:skip-next", t("Volgende")) : nothing}
        ${np.canRepeat ? modeBtn(p, np.repeat === "one" ? "mdi:repeat-once" : np.repeat === "all" ? "mdi:repeat" : "mdi:repeat-off", np.repeat === "one" ? t("Herhaal één") : np.repeat === "all" ? t("Herhaal alles") : t("Herhalen uit"), np.repeat !== "off",
          () => p.call("media_player", "repeat_set", { entity_id: id, repeat: { off: "all", all: "one" }[np.repeat] || "off" })) : nothing}${milkBtn(p, np)}
        ${vol ? html`<label class="mvvol"><ha-icon icon=${vol.v ? "mdi:volume-medium" : "mdi:volume-off"}></ha-icon>${slider(vol.v, x => setVol(p, vol.ids, x), t("Volume"))}<b>${vol.v}%</b></label>` : nothing}
      </div>
      ${others.length ? html`<div class="mvalso"><small>${t("Speelt ook")}</small>${others.slice(0, 4).map(e => html`<button title=${e.s.attributes.media_title} @click=${() => { if (e.speaker) pickPlayer(p, e.speaker); p._muNow = e.id; p.requestUpdate(); }}><ha-icon icon="mdi:volume-high"></ha-icon><b>${e.on}</b><span>${e.s.attributes.media_title}</span></button>`)}</div>` : nothing}
    </div>
  </section>`;
}
/** the same player small, at the bottom, where the big one is not in view: scrolled down, in a tab, an album, the search. Not
 *  on a phone that has the floating player on every page already (nowplaying.js) */
function dock(p, np, always) {
  if (!np || p.classList.contains("np")) return nothing;
  const vol = volume(p, np);
  return html`<div class=${classMap({ mvdock: true, pill: true, always })}>
    <button class="mvdk" title=${t("Naar de speler")} @click=${() => { pickView(p, "home"); }}>${nowCover(p, np, "mvdc")}<span><b>${np.name}</b><small>${[np.artist, np.on].filter(Boolean).join(" · ")}</small></span></button>
    <div class="mvctl">${np.canPrev ? ctl(p, np, "media_previous_track", "mdi:skip-previous", t("Vorige"), "mvprev") : nothing}${playBtn(p, np)}${np.canNext ? ctl(p, np, "media_next_track", "mdi:skip-next", t("Volgende")) : nothing}</div>
    ${seekBar(p, np)}
    ${vol ? html`<label class="mvvol"><ha-icon icon=${vol.v ? "mdi:volume-medium" : "mdi:volume-off"}></ha-icon>${slider(vol.v, x => setVol(p, vol.ids, x), t("Volume"))}</label>` : nothing}
  </div>`;
}

/* the queue after the one playing (mass_queue): the next four under the player, all of it on the Queue tab */
function nextUp(p, np) {
  const list = np?.own ? queueList(p) : null; if (!list?.length) return null;
  const i = list.findIndex(y => isNow(np, y)); return list.slice(i + 1);
}
function upNext(p, np) {
  const next = nextUp(p, np); if (!next?.length) return nothing;
  return html`<section class="lvrow mvnext">
    <header><h2>${t("Hierna")}</h2><button class="lvall" @click=${() => pickView(p, "queue")}>${t("Wachtrij tonen")}</button></header>
    <div class="mvl mvcols">${next.slice(0, 6).map(y => trackRow(p, y, { pic: true, q: true, np }))}</div>
  </section>`;
}

/** the speakers beside the player: the group that plays together first (one volume for all of them, and each its own),
 *  then the others. A tap on a name plays there from now on, the switch couples a speaker or takes it out, and while
 *  something plays the music can move to another speaker (Music Assistant's transfer_queue) */
function speakers(p, np) {
  const list = muPlayers(p), pl = target(p); if (!pl) return nothing;
  const lead = leaderOf(p, pl.id), grp = groupOf(p, pl.id), can = id => (+p.hass.states[id]?.attributes.supported_features & GROUPING) > 0;
  const pick = id => pickPlayer(p, id);
  const link = id => grp.includes(id) ? p.call("media_player", "unjoin", { entity_id: id }) : p.call("media_player", "join", { entity_id: lead, group_members: [id] });
  const move = d => p.call(MA, "transfer_queue", { entity_id: d.id, source_player: np.id, auto_play: true })
    .then(() => { pick(d.id); p.showToast?.(t("Verplaatst naar {n}", { n: d.name }), 2500, "ok"); }).catch(() => {});
  const sub = d => { const a = d.s.attributes; return d.s.state === "playing" ? [a.media_title, a.media_artist].filter(Boolean).join(" · ") || t("Speelt af") : d.s.state === "paused" ? t("Gepauzeerd") : d.s.state === "off" ? t("Uit") : t("Inactief"); };
  const srow = d => { const me = d.id === pl.id, inG = grp.includes(d.id), v = volOf(p, d.id), plays = playsOn(p, np, d.id);
    return html`<div class=${classMap({ mvsr: true, on: inG, me, plays })}>
      <button class="mvsn" title=${t("Hier afspelen")} @click=${() => pick(d.id)}><i class="mvst"><ha-icon icon=${plays ? "mdi:volume-high" : inG ? "mdi:speaker-wireless" : "mdi:speaker"}></ha-icon></i><span><b>${d.name}</b><small>${plays ? t("speelt hier") : me ? t("gekozen") : inG ? t("gekoppeld") : sub(d)}</small></span></button>
      ${!me && can(d.id) && can(pl.id) ? html`<button class=${classMap({ mvsw: true, on: inG })} role="switch" aria-checked=${inG ? "true" : "false"} title=${inG ? t("Loskoppelen") : t("Koppelen aan {n}", { n: pl.name })} @click=${() => link(d.id)}><ha-icon icon=${inG ? "mdi:check" : "mdi:plus"}></ha-icon></button>` : html`<span></span>`}
      ${inG && grp.length > 1 && v != null ? html`<label class="mvvol">${slider(Math.round(v * 100), x => setVol(p, d.id, x), t("Volume van {n}", { n: d.name }))}<b>${Math.round(v * 100)}%</b></label>` : nothing}
    </div>`; };
  const others = list.filter(d => !grp.includes(d.id) && d.id !== pl.id);
  return html`<aside class="mvspk" @click=${stop}>
    <header><h3>${t("Speakers")}</h3><small>${grp.length > 1 ? t("{a} van {b} spelen samen", { a: grp.length, b: list.length }) : t("{n} speakers", { n: list.length })}</small></header>
    <div class="mvsl">${[pl, ...list.filter(d => grp.includes(d.id) && d.id !== pl.id), ...others].map(srow)}</div>
    ${np?.own && others.length ? html`<label class="mvmove"><ha-icon icon="mdi:arrow-right"></ha-icon><span>${t("Muziek verplaatsen naar…")}</span>
      <select @change=${e => { const d = others.find(o => o.id === e.target.value); e.target.value = ""; if (d) move(d); }}><option value="" selected disabled>${t("Muziek verplaatsen naar")}</option>${others.map(d => html`<option value=${d.id}>${d.name}</option>`)}</select></label>` : nothing}
  </aside>`;
}

/** the tabs: Overview, the queue while something plays, the library's views that have something, and the search */
function bar(p, s, np) {
  VIEWS.forEach(([k]) => view(p, k));   // all of them load: the overview shows each as a row
  const vk = s.q ? "" : s.view || "home";
  const list = [["home", "Overzicht"], ...(np?.own && queueId(p) ? [["queue", "Wachtrij"]] : []), ...VIEWS.filter(([k]) => { const c = LIB.get(k); return k === vk || !c?.items || c.items.length || c.err; })];
  const runQ = q => { q = q.trim() || null; if (q === (s.q || null)) return; set(p, { q, open: null, openItem: null, sel: null }); scrollTop(p); };
  return html`<div class="mbar">${tabs(list.map(([k, l]) => [k, t(l)]), vk, k => pickView(p, k), 275)}<div class="mtools">${searchField(s.q, runQ, { hint: t("Zoek muziek") })}</div></div>`;
}

/* the overview: one row per view, in the order you reach for them */
const ROWS = ["recent", "new", "playlists", "fav", "radio", "artists", "podcasts", "audiobooks"], ROWN = 12;
function overview(p, np) {
  const rows = ROWS.map(k => ({ k, items: view(p, k) })), name = k => t(VIEWS.find(v => v[0] === k)[1]);
  if (rows.every(r => r.items == null)) return html`<p class="lvempty">${t("laden…")}</p>`;
  if (rows.every(r => !r.items?.length)) return html`<p class="lvempty">${t("Hier staat nog niets")}</p>`;
  return rows.map(({ k, items }) => items?.length ? row(name(k), items.slice(0, ROWN).map(y => tile(p, y, np)), items.length > ROWN ? () => pickView(p, k) : null, k === "artists" || k === "radio" ? "mvsmall" : "") : nothing);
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
  if (!np?.own || !queueId(p)) return html`<p class="lvempty">${t("Er speelt niets")}</p>`;
  if (list == null) return html`<p class="lvempty">${t("laden…")}</p>`;
  return html`<header class="lvghead"><h2>${t("Wachtrij")}<span> · ${np.on}</span></h2></header>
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
  const total = tracks.reduce((a, y) => a + (y.dur || 0), 0), pl = target(p);
  const meta = [x.artist, tracks.length ? t(x.type === "podcast" ? "{n} afleveringen" : "{n} nummers", { n: tracks.length }) : subs.length ? t("{n} albums", { n: subs.length }) : "", total ? hm(total) : ""].filter(Boolean).join(" · ");
  const leader = () => leaderOf(p, pl.id);
  const radio = y => p.call(MA, "play_media", { entity_id: leader(), media_id: y.uri, media_type: "artist", radio_mode: true })
    .then(() => p.showToast?.(t("Speelt op {n}", { n: pl.name }), 2500, "ok")).catch(() => {});
  const shuffle = () => p.call("media_player", "shuffle_set", { entity_id: leader(), shuffle: true }).then(() => play(p, x)).catch(() => {});
  const art = artistOf(p, x);
  return html`<div class="mbar"><button class="mback" @click=${() => { goBack(p); scrollTop(p); }}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${prev}</span></button></div>
    <div class="mvnow mvahead">
      <span class=${classMap({ mvcov: true, mvbig: true, round: isArt, mvlogo: x.type === "radio" })}>${cover(p, x)}</span>
      <section class="mvmeta">
        ${eyebrow([t(KIND[x.type] || "Album"), x.year, provOf(x.uri)])}
        <h1 class=${titleCls(x.name)}>${x.name}</h1>
        ${meta ? html`<div class="msub">${meta}</div>` : nothing}
        <div class="mbtns">
          ${x.play !== false ? html`<button class="mpri" @click=${() => play(p, x)}><ha-icon icon="mdi:play"></ha-icon><span>${x.type === "podcast" && queueId(p) ? t("Nieuwste aflevering") : t("Afspelen")}</span></button>` : nothing}
          ${["album", "playlist"].includes(x.type) ? html`<button @click=${shuffle}><ha-icon icon="mdi:shuffle-variant"></ha-icon><span>${t("Shuffle")}</span></button>` : nothing}
          ${isArt ? html`<button @click=${() => radio(x)}><ha-icon icon="mdi:radio-tower"></ha-icon><span>${t("Artiestradio")}</span></button>` : nothing}
          ${pl ? html`<button title=${t("Speakers")} @click=${() => p.openPopup({ type: "muspk" })}><ha-icon icon=${groupOf(p, pl.id).length > 1 ? "mdi:speaker-multiple" : "mdi:speaker"}></ha-icon><span>${where(p)}</span></button>` : nothing}
          ${x.type !== "radio" ? html`<button class="round" title=${t("Als volgende")} @click=${() => play(p, x, "next")}><ha-icon icon="mdi:playlist-play"></ha-icon></button>
            <button class="round" title=${t("In de wachtrij")} @click=${() => play(p, x, "add")}><ha-icon icon="mdi:playlist-plus"></ha-icon></button>` : nothing}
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
        <div class="mbtns"><button @click=${() => open(p, art.artist)}><ha-icon icon="mdi:account-music"></ha-icon><span>${t("Naar de artiest")}</span></button>
          <button @click=${() => radio(art.artist)}><ha-icon icon="mdi:radio-tower"></ha-icon><span>${t("Artiestradio")}</span></button></div>
      </section>` : nothing}
      ${art?.albums.length ? row(t("Meer van {n}", { n: art.name }), art.albums.slice(0, ROWN).map(y => tile(p, y, np))) : nothing}
    </div>`;
}

/** the page (MUSIC_PAGE.room): the panel draws the body as is */
export function muPage(p) {
  const s = st(p), np = nowPlaying(p);
  const page = (det, body, top) => ({ body: html`<div class=${det ? "lv mv det" : "lv mv"} @scroll=${lvScroll}>${body}</div>${topFade}${dock(p, np, !top)}` });
  if (!entryId(p) && ENTRY.tried) return page(false, html`${np ? html`<div class="mvtop">${hero(p, np)}</div>` : nothing}<p class="lvempty">${t("Music Assistant niet gevonden: vul de Music Assistant-ID in bij de instellingen")}</p>`, true);
  if (s.open && s.openItem) return page(true, opened(p, np), false);
  const vk = s.q ? "search" : s.view || "home", home = vk === "home";
  const body = vk === "search" ? grid(p, np, t("Zoeken: {q}", { q: s.q }), search(p, s.q))
    : vk === "queue" ? queueView(p, np)
    : VIEWS.some(v => v[0] === vk) ? grid(p, np, t(VIEWS.find(v => v[0] === vk)[1]), view(p, vk), LIB.get(vk)?.err)
    : overview(p, np);
  return page(false, html`${bar(p, s, np)}
    ${home ? html`<div class="mvtop">${hero(p, np)}${speakers(p, np)}</div>` : nothing}
    <div class=${classMap({ lvbody: true, mvbody: !home })}>${home ? upNext(p, np) : nothing}${body}</div>`, home);
}

export const mvStyles = `
  .mvtop{display:grid;grid-template-columns:minmax(0,1fr) minmax(290px,340px);gap:clamp(28px,3.4vw,52px);align-items:center}
  .mvnow{display:grid;grid-template-columns:clamp(200px,40%,370px) minmax(0,1fr);gap:clamp(22px,2.8vw,42px);align-items:center;min-width:0}
  .mvcov{all:unset;position:relative;display:grid;place-items:center;box-sizing:border-box;width:100%;aspect-ratio:1;overflow:hidden;border-radius:var(--hc-radius-xl);background:var(--hc-fill-3) center / cover;box-shadow:0 26px 64px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)))}
  button.mvcov{cursor:pointer}
  .mvcov .mlbg{position:absolute;inset:0;background-size:cover;background-position:center}
  .mvcov.muph,.mvdc.muph,.mvcov .muph{background:linear-gradient(150deg,hsl(var(--h) 38% 34%),hsl(calc(var(--h) + 50) 34% 14%))}   /* literal: placeholder cover, its hue comes from the name */
  .mvcov ha-icon{--mdc-icon-size:72px;width:72px;height:72px;color:var(--hc-ink-4)} .mvcov .muph{display:grid;place-items:center}
  .mvcov.round{border-radius:50%} .mvcov.mvlogo .mlbg{background-size:70% auto;background-repeat:no-repeat}
  .mvcov .muprobe,.mvdc .muprobe,.mvart .muprobe,.mvbig .muprobe{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}
  .mvmeta{min-width:0;container-type:inline-size}
  .mv .mh1{font-size:clamp(34px,4vw,64px);font-weight:700;margin-top:10px} .mv .mh1.long{font-size:clamp(30px,3vw,46px)} .mv .mh1.xlong{font-size:clamp(25px,2.4vw,36px)}
  .mvmeta .msub{font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mvmeta .mutl{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:26px}
  .mutl .tm{font-size:12px;font-weight:600;color:var(--hc-ink-2);opacity:1}
  .mvmeta .mutl .bar{order:-1;grid-column:1 / -1;height:6px;border-radius:3px}
  .mvctl{display:flex;align-items:center;gap:6px}
  .mvmeta .mvctl{margin:12px 0 0 -8px}
  .mvctl>button{all:unset;cursor:pointer;flex:none;display:grid;place-items:center;width:50px;height:50px;border-radius:50%;color:var(--hc-ink);-webkit-tap-highlight-color:transparent}
  .mvctl>button:hover{background:var(--hc-fill-3)}
  .mvctl>button ha-icon{--mdc-icon-size:30px;width:30px;height:30px}
  .mvctl>button.mvplay{width:66px;height:66px;margin:0 4px;background:var(--hc-accent);color:var(--hc-on-accent)}
  .mvctl>button.mvplay:hover{filter:brightness(1.08)}
  .mvctl>button.mvplay ha-icon{--mdc-icon-size:36px;width:36px;height:36px}
  .mvctl>button.mode{width:42px;height:42px;color:var(--hc-ink-3)} .mvctl>button.mode.on{color:var(--hc-ink);background:var(--hc-fill-4)} .mvctl>button.mode ha-icon{--mdc-icon-size:21px;width:21px;height:21px}
  .mvctl>button:focus-visible,.mvdk:focus-visible,.mvsn:focus-visible,.mvsw:focus-visible,.mvt:focus-visible .mvart{outline:2px solid var(--hc-ink);outline-offset:2px}
  .mvvol{display:flex;align-items:center;gap:10px;min-width:0}
  .mvvol ha-icon{flex:none;--mdc-icon-size:20px;width:20px;height:20px;color:var(--hc-ink-2)}
  .mvvol b{min-width:4ch;text-align:right;font-size:12px;font-weight:600;color:var(--hc-ink-2);font-variant-numeric:tabular-nums}
  .mvmeta .mvvol{flex:1;max-width:230px;margin-left:auto;padding-left:14px}
  @container (max-width:470px){ .mvmeta .mvctl{flex-wrap:wrap} .mvmeta .mvvol{flex:1 0 100%;max-width:none;margin:8px 0 0;padding:0 0 0 8px} }
  .mvalso{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:20px}
  .mvalso small{font-size:13px;color:var(--hc-ink-2);margin-right:2px}
  .mvalso button{display:inline-flex;align-items:center;gap:7px;max-width:100%;height:36px;padding:0 14px 0 11px;border:0;border-radius:999px;background:var(--hc-fill-4);color:var(--hc-ink);font:inherit;font-size:13px;cursor:pointer;min-width:0}
  .mvalso button:hover{background:var(--hc-fill-6)} .mvalso ha-icon{flex:none;--mdc-icon-size:16px;width:16px;height:16px} .mvalso b{white-space:nowrap} .mvalso span{color:var(--hc-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  /* the small player at the bottom */
  .mvdock{position:absolute;z-index:4;left:50%;bottom:calc(22px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));display:grid;grid-template-columns:minmax(0,1.1fr) auto minmax(0,1fr) minmax(0,150px);align-items:center;gap:18px;box-sizing:border-box;width:min(1000px,calc(100% - 2 * var(--pad)));height:72px;padding:0 24px 0 12px;border-radius:var(--hc-radius-2xl);color:var(--hc-ink);opacity:0;visibility:hidden;transform:translate(-50%,16px);transition:opacity .2s,transform .25s var(--ease),visibility .2s}
  .mvdock.always,.lv.past~.mvdock{opacity:1;visibility:visible;transform:translate(-50%,0)}
  .lv.mv{padding-bottom:128px}
  .mvdk{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-width:0}
  .mvdc{position:relative;flex:none;display:grid;place-items:center;width:50px;height:50px;border-radius:var(--hc-radius);background-size:cover;background-position:center;overflow:hidden} .mvdc ha-icon{--mdc-icon-size:22px;width:22px;height:22px;color:var(--hc-ink-4)}
  .mvdk>span:last-child{min-width:0} .mvdk b,.mvdk small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .mvdk b{font-size:15px;font-weight:700} .mvdk small{font-size:13px;color:var(--hc-ink-2);margin-top:1px}
  .mvdock .mvctl{gap:2px} .mvdock .mvctl>button{width:42px;height:42px} .mvdock .mvctl>button ha-icon{--mdc-icon-size:25px;width:25px;height:25px}
  .mvdock .mvctl>button.mvplay{width:46px;height:46px} .mvdock .mvctl>button.mvplay ha-icon{--mdc-icon-size:27px;width:27px;height:27px}
  .mvdock .mutl{display:flex;align-items:center;gap:10px;min-width:0}
  .mvdock .mvvol{grid-column:4}
  .mvl{display:flex;flex-direction:column;gap:2px}
  .mvl .murow{min-height:48px}
  .mvcols{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 18px;margin:0 -4px}
  .mvcols .racts{grid-column:1 / -1}
  .mvtracks,.mvq{max-width:900px}
  .mvspk{display:flex;flex-direction:column;box-sizing:border-box;max-height:430px;padding:18px 18px 14px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-2xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));color:var(--hc-ink)}
  .mvsl{flex:1;min-height:0;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain;margin:0 -8px;padding:0 2px 0 0}
  .mvspk header{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:8px}
  .mvspk h3{margin:0;font-size:17px;font-weight:700}
  .mvspk header small{font-size:13px;color:var(--hc-ink-3)}
  .mvsr{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;padding:7px 8px;border-radius:var(--hc-radius-lg)}
  .mvsr.on{background:var(--hc-fill-2)}
  .mvsn{all:unset;cursor:pointer;display:flex;align-items:center;gap:12px;min-width:0}
  .mvst{flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink-2)}
  .mvst ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvsr.plays .mvst{background:var(--hc-accent);color:var(--hc-on-accent)}
  .mvsn span{min-width:0} .mvsn b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .mvsn small{display:block;font-size:13px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mvsw{all:unset;cursor:pointer;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;color:var(--hc-ink-2);transition:background .2s,color .2s}
  .mvsw:hover{background:var(--hc-fill-4);color:var(--hc-ink)}
  .mvsw.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .mvsw ha-icon{--mdc-icon-size:20px;width:20px;height:20px}
  .mvsr .mvvol{grid-column:1 / -1;padding-left:52px}
  .mvmove{position:relative;flex:none;display:flex;align-items:center;justify-content:center;gap:9px;height:44px;margin-top:12px;border-radius:999px;background:var(--hc-fill-3);font-size:14px;font-weight:600;cursor:pointer}
  .mvmove:hover{background:var(--hc-fill-5)}
  .mvmove ha-icon{--mdc-icon-size:19px;width:19px;height:19px}
  .mvmove select{position:absolute;inset:0;opacity:0;cursor:pointer;width:100%;font:inherit}
  .mvbody{margin-top:0}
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
  .mvahead{grid-template-columns:clamp(180px,22vw,300px) minmax(0,1fr);align-items:end}
  .mvbig{position:relative;display:block;aspect-ratio:1;border-radius:var(--hc-radius-xl);overflow:hidden}
  .mvbig.round{border-radius:50%}
  .mvwho{display:grid;grid-template-columns:72px minmax(0,1fr) auto;align-items:center;gap:18px;max-width:900px;padding:14px 18px 14px 14px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong))}
  .mvwho .mvbig{box-shadow:none}
  .mvwho .mvbig .muph ha-icon{--mdc-icon-size:30px;width:30px;height:30px}
  .mvwho small{display:block;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .mvwho b{display:block;font-size:19px;margin-top:2px}
  .mvwho .mbtns{margin:0}
  @media (max-width:1180px){
    .mvtop{grid-template-columns:1fr;gap:26px}
    .mvspk{max-height:none} .mvsl{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:2px 10px;overflow:visible;align-items:start}
    .mvdock{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)} .mvdock .mvvol{display:none}
  }
  @media (max-width:900px){
    .mvnow{grid-template-columns:1fr;gap:20px}
    .mvnow>.mvcov{width:min(300px,72vw);margin:0 auto}
    .mvnow .mvmeta{text-align:center} .mvnow .meye{justify-content:center} .mvnow .mbtns{justify-content:center}
    .mv .mh1,.mv .mh1.long{font-size:clamp(26px,7.4vw,36px)} .mv .mh1.xlong{font-size:clamp(22px,6vw,28px)}
    .mvmeta .msub{font-size:16px} .mvmeta .mutl{margin-top:18px;text-align:left}
    .mvmeta .mvctl{justify-content:center;flex-wrap:wrap;margin-left:0}
    .mvmeta .mvvol{flex:1 0 100%;max-width:none;margin:6px 0 0;padding:0}
    .mvalso{justify-content:center}
    .mvcols{grid-template-columns:1fr}
    .mvwho{grid-template-columns:56px minmax(0,1fr)}
    .mvwho .mbtns{grid-column:1 / -1}
    .mvgrid{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:18px 12px}
    .mvdock{bottom:calc(74px + var(--sb));width:calc(100% - 2 * var(--pad));height:64px;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:0 10px 0 8px}
    .mvdock .mutl,.mvdock .mvprev{display:none} .mvdc{width:46px;height:46px}
    .lv.mv{padding-bottom:calc(170px + var(--sb))}
  }
`;
