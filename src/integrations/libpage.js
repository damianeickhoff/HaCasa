// The Mediatheek page (in the room bar or under More), laid out like a streaming app: the tabs with the filters and the
// search, the featured title on its artwork (the stage, stage.js), then rows: what you were watching (and JellyHA's "next up"
// episodes), each source newest first, and what Radarr/Sonarr say is coming. A view other than the overview, a genre or a
// search shows one grid of posters instead. A card opens the title's details: the facts, picture and sound (video, audio tracks, subtitles),
// watched and favourite, the seasons and episodes of a series, and similar titles.
// The titles, their sources and playing live in medialib.js. The extra JellyHA calls (jellyha/get_item, get_episodes,
// get_user_next_up and the get_recommendations action) are made here, once per title, and kept for the browser session.
// JellyHA passes no cast, tagline or resume position on, so the page has none.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t, tn, locale, timeOpts } from "../i18n.js";
import { ico } from "../cards.js";
import { thumbSrc, keepThumb } from "../thumbs.js";
import { tmdbKey, tmdbFill, tmdbEpisode, tmdbSeason } from "./tmdb.js";
import { mlibSel, keyOf, isNew, genresOf, passes, facts, rating, shortName, playPills, playNow, jhKey, jhItem, jhPatch, jhAs, jhEntry, plexContinue, plexEpisodes, pidBase } from "./medialib.js";
import { tabs, searchField, lvScroll, topFade, soft, softNow, ONART } from "./stage.js";

const TTL = 15 * 60000, ROW = 20, CAP = 120;
const stop = ev => ev.stopPropagation();
const dayFmt = v => { const d = v ? new Date(v) : null; if (!d || isNaN(d)) return "";
  return d.toLocaleDateString(locale(), { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const KIND = { Movie: "Film", Series: "Serie", Episode: "Aflevering", Video: "Video", MusicVideo: "Video" };
const kindOf = x => KIND[x.kind] ? t(KIND[x.kind]) : x.arr ? t("Binnenkort") : "";
const sub = x => [x.number, x.release, genresOf(x)[0]].filter(v => v && String(v).trim()).join(" · ");
const pic = (p, url, cls) => { const src = thumbSrc(p, url);
  return src ? html`<img class=${cls || ""} src=${src} alt="" loading="lazy" decoding="async" @load=${e => keepThumb(url, e.target)}>` : nothing; };

/* JellyHA's extra calls, kept per account and title for the session; each fills in when it arrives */
const DET = new Map(), REC = new Map(), EPS = new Map(), NU = { at: 0, busy: false, key: null, items: [] };
function cached(map, jid, load, p) {
  const id = `${jhEntry(p) || ""}|${jid}`; let c = map.get(id);
  if (!c) { c = { v: null }; map.set(id, c); load().then(v => { c.v = v; }, () => { c.v = {}; }).finally(() => p.requestUpdate()); }
  return c.v;
}
const jellyOk = (p, x) => !!x?.jid && jhKey(p) != null;
/** the full item (media streams, critics, age rating), or null while it loads */
const details = (p, x) => jellyOk(p, x) ? cached(DET, x.jid, () => p.hass.callWS(jhAs(p, { type: "jellyha/get_item", item_id: x.jid })).then(r => r?.item || {}), p) : null;
/** similar titles from the same library */
const similar = (p, x) => jellyOk(p, x) ? cached(REC, x.jid, () => p.hass.callWS({ type: "call_service", domain: "jellyha", service: "get_recommendations", service_data: jhAs(p, { item_id: x.jid, limit: 12 }), return_response: true })
  .then(r => (r?.response?.items || []).map(jhItem)), p) : null;
/** every episode of a series (its id), grouped per season later */
const episodes = (p, sid) => sid && jhKey(p) != null ? cached(EPS, sid, () => p.hass.callWS(jhAs(p, { type: "jellyha/get_episodes", series_id: sid })).then(r => (r?.items || []).map(jhItem)), p) : null;
/** JellyHA's "next up": the next unwatched episode of each series being watched; again when the library changes */
function nextUp(p) {
  const key = jhKey(p); if (key == null) return [];
  if (!NU.busy && (key !== NU.key || Date.now() - NU.at > TTL)) {
    NU.busy = true; NU.key = key; NU.at = Date.now();
    p.hass.callWS(jhAs(p, { type: "jellyha/get_user_next_up" })).then(r => { NU.items = (r?.items || []).map(jhItem); p.requestUpdate(); }).catch(() => {}).finally(() => { NU.busy = false; p.requestUpdate(); });
  }
  return NU.items;
}

/* picture and sound from the media streams (Jellyfin's MediaStream objects) */
const RANGE = { DOVI: "Dolby Vision", DOVIWithHDR10: "Dolby Vision", DOVIWithHLG: "Dolby Vision", DOVIWithSDR: "Dolby Vision", HDR10: "HDR10", HDR10Plus: "HDR10+", HLG: "HLG" };
const clean = s => String(s || "").replace(/\s*-\s*(Default|Standard|Standaard)$/i, "").trim();
function streams(d) {
  const all = Array.isArray(d?.media_streams) ? d.media_streams : [], of = ty => all.filter(s => s.Type === ty);
  const v = of("Video")[0], audio = of("Audio"), subs = of("Subtitle");
  const h = +(v?.Height || d?.height || 0), w = +(v?.Width || d?.width || 0);
  const res = h >= 1600 || w >= 3200 ? "4K" : h >= 1000 || w >= 1900 ? "1080p" : h >= 700 || w >= 1200 ? "720p" : h ? "SD" : "";
  const range = RANGE[v?.VideoRangeType || d?.video_range_type] || "";
  const a0 = audio.find(a => a.IsDefault) || audio[0], atmos = audio.some(a => /atmos/i.test(`${a.Profile || ""} ${a.DisplayTitle || ""}`));
  const ch = a0?.Channels ? (a0.Channels >= 8 ? "7.1" : a0.Channels >= 6 ? "5.1" : a0.Channels === 2 ? "" : "") : "";
  return { res, range, sound: atmos ? "Atmos" : ch, video: clean(v?.DisplayTitle) || [res, (v?.Codec || "").toUpperCase(), range].filter(Boolean).join(" · "),
    audio: audio.map(a => clean(a.DisplayTitle) || a.Language || "").filter(Boolean), subs: [...new Set(subs.map(s => s.Language ? (s.DisplayTitle ? clean(s.DisplayTitle).split(" - ")[0] : s.Language) : clean(s.DisplayTitle)).filter(Boolean))] };
}

/* the page's state on the panel: _mlFilt (view, genre, q, sort), _mlSel ({ k }: the featured or opened title), _mlDet (the
   details are open), _lvSeason (the season shown in the details) */
const scrollTop = p => p.updateComplete.then(() => p.renderRoot.querySelector(".lv")?.scrollTo({ top: 0 }));
const open = p => x => { p._mlSel = { k: keyOf(x) }; p._lvItem = x; p._mlDet = true; p._mlMore = false; p._lvSeason = null; p.requestUpdate(); scrollTop(p); };
const close = p => () => { p._mlDet = false; p.requestUpdate(); scrollTop(p); };

/** the opened title: its current copy in the sources, else the card that was tapped (a "next up" episode, a similar title
 *  that no row holds) */
const opened = (p, sel) => { const k = p._mlSel?.k, it = p._lvItem && keyOf(p._lvItem) === k ? p._lvItem : null;
  return (it?.resume ? it : null) || sel.all.find(e => keyOf(e.x) === k)?.x || it || sel.x; };
/** the featured title on the overview: the one picked, also when it is only in "Continue watching" (a Plex title the rows do
 *  not hold), else the first of the list */
const featured = (p, sel) => { const k = p._mlSel?.k; return (k && watching(p, sel.all).find(y => keyOf(y) === k)) || sel.x; };
/** the page background (MEDIA_PAGE.bg): the artwork of the featured or opened title, blurred (its colours, the stage has the picture) */
export function libBg(p) { const sel = mlibSel(p); if (!sel?.x) return ""; const x = p._mlDet ? opened(p, sel) : featured(p, sel); return soft(p, x.fanart || x.poster || ""); }

/* the cards: a poster (2:3), a wide one (16:9: what you were watching, episodes), both with the title under the picture, and
   a "coming" line (date, title) */
function poster(p, x, go) {
  const img = x.poster || x.fanart;
  return html`<button class="lvp" title=${x.title} @click=${() => go(x)}>
    <span class="lvpi">${img ? pic(p, img, x.poster ? "" : "wide") : html`<span class="lvph">${ico(x.arr ? "mdi:calendar-clock" : "mdi:movie-open-outline", x.arr ? undefined : "movie")}</span>`}
      ${x.added && isNew(x) && !x.played ? html`<b class="lvnew">${t("Nieuw")}</b>` : nothing}
      ${x.played ? html`<i class="lvmark" title=${t("Gezien")}>${ico("mdi:check-bold")}</i>` : x.fav ? html`<i class="lvmark" title=${t("Favoriet")}>${ico("mdi:heart")}</i>` : nothing}</span>
    <span class="lvt"><b>${x.title}</b><small>${sub(x)}</small></span>
  </button>`;
}
function wide(p, x, go, note) {
  const img = x.fanart || x.poster;
  return html`<button class="lvw" title=${x.title} @click=${() => go(x)}>
    <span class="lvpi">${img ? pic(p, img, x.fanart ? "" : "post") : html`<span class="lvph">${ico("mdi:movie-open-outline", "movie")}</span>`}
      <span class="lvplay">${ico("mdi:play")}</span></span>
    <span class="lvt"><b>${x.title}</b><small>${[[x.number, x.episode].filter(Boolean).join(" · ") || sub(x), note].filter(Boolean).join(" · ")}</small></span>
  </button>`;
}
function soon(x, go) {
  const d = x.day ? new Date(x.day) : null;
  return html`<button class="lvsoon" @click=${() => go(x)}>
    <span class="lvdate">${d ? html`<small>${d.toLocaleDateString(locale(), { month: "short" })}</small><b>${d.getDate()}</b>` : ico("mdi:calendar-clock")}</span>
    <span class="lvt"><b>${x.title}</b><small>${[x.number, x.episode || x.release].filter(Boolean).join(" · ")}</small></span>
  </button>`;
}
const row = (name, body, more, cls) => html`<section class=${classMap({ lvrow: true, [cls || "x"]: !!cls })}>
  <header><h2>${name}</h2>${more ? html`<button class="lvall" @click=${more}>${t("Alles bekijken")}</button>` : nothing}</header>
  <div class="lvscroll">${body}</div></section>`;

/* the stage: the title on its own artwork. Without a backdrop (Plex gives only the poster) the poster stands on the right,
   on its own colours */
function stage(p, x, body) {
  const bg = x.fanart || softNow(p, x.poster);
  return html`<section class=${classMap({ mst: true, bare: !x.fanart })}>${bg ? html`<img class="mstbg" src=${bg} alt="">` : nothing}
    <div class="mstc">${body}</div>${!x.fanart && x.poster ? html`<img class="mstpos" src=${x.poster} alt="">` : nothing}</section>`;
}
const eyebrow = list => html`<div class="meye">${list.filter(Boolean).map(v => html`<span>${v}</span>`)}</div>`;
const titleCls = name => { const n = String(name).length; return classMap({ mh1: true, long: n > 18, xlong: n > 36 }); };
const starred = r => r ? html`<span class="lvstar"><ha-icon icon="mdi:star"></ha-icon><b>${r}</b></span>` : nothing;

/* the line on top: the views as tabs (the rest under "More"), then the genre, the order and the search */
const SORTS = [["added", "Nieuwst toegevoegd"], ["title", "Titel (A–Z)"], ["year", "Jaar"], ["rating", "Waardering"]];
function filterBar(p, sel) {
  const { src, all, f } = sel, setF = (k, v) => { p._mlFilt = { ...f, [k]: v }; p._mlMore = false; p.requestUpdate(); };
  const gcount = new Map(); for (const e of all.filter(e => passes({ ...f, genre: null }, e))) for (const g of genresOf(e.x)) gcount.set(g, (gcount.get(g) || 0) + 1);
  const genres = [...gcount.keys()].sort((a, b) => gcount.get(b) - gcount.get(a) || a.localeCompare(b)); if (f.genre && !genres.includes(f.genre)) genres.unshift(f.genre);
  const views = [["all", t("Overzicht")], ...(src.length > 1 ? src.map((g, i) => g.soon ? null : [`src:${i}`, shortName(src, g)]).filter(Boolean) : []),
    ...(all.some(e => e.x.played === false) ? [["unseen", t("Ongezien")]] : []), ...(all.some(e => isNew(e.x)) ? [["new", t("Nieuw")]] : []), ...(all.some(e => e.x.fav) ? [["fav", t("Favorieten")]] : [])];
  const view = f.view || "all";
  const sort = f.sort || "added";
  return html`<div class="mbar" @click=${stop}>${tabs(views, view, k => { setF("view", k); scrollTop(p); }, 275 + (all.some(e => !e.x.arr) ? 120 : 0) + (all.length > 1 ? 185 : 0))}<div class="mtools">
    ${!genres.length && all.some(e => !e.x.arr) ? html`<label class="mlgen"><ha-icon icon="mdi:tag-outline"></ha-icon><span>${t("Genre")}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select><option selected disabled>${tmdbKey(p) ? t("Genres worden opgehaald…") : t("Deze bron geeft geen genres door: voeg een TMDB-sleutel toe in Instellingen → Verbindingen")}</option></select></label>` : nothing}
    ${genres.length ? html`<label class=${classMap({ mlgen: true, on: !!f.genre })}><ha-icon icon="mdi:tag-outline"></ha-icon><span>${f.genre || t("Genre")}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => setF("genre", e.target.value || null)}><option value="" ?selected=${!f.genre}>${t("Alle genres")}</option>${genres.map(g => html`<option value=${g} ?selected=${g === f.genre}>${g} (${gcount.get(g) || 0})</option>`)}</select></label>` : nothing}
    ${all.length > 1 ? html`<label class=${classMap({ mlgen: true, on: !!f.sort })}><ha-icon icon="mdi:sort"></ha-icon><span>${t(SORTS.find(s => s[0] === sort)[1])}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => setF("sort", e.target.value === "added" && view === "all" && !f.genre && !f.q ? null : e.target.value)}>${SORTS.map(([k, l]) => html`<option value=${k} ?selected=${k === sort}>${t(l)}</option>`)}</select></label>` : nothing}
    ${searchField(f.q, q => setF("q", q || null), { live: true })}
  </div></div>`;
}
const ORDER = {
  title: (a, b) => String(a.x.title).localeCompare(String(b.x.title), locale()),
  year: (a, b) => (parseInt(b.x.release) || 0) - (parseInt(a.x.release) || 0),
  rating: (a, b) => (parseFloat(rating(b.x)) || 0) - (parseFloat(rating(a.x)) || 0),
};

/* the facts under a title, with badges for age rating, resolution, HDR and sound once the details are in */
function badges(x, d) {
  const s = d ? streams(d) : {};
  return [x.age || d?.official_rating || x.tm?.age, s.res === "SD" ? "" : s.res, s.range, s.sound].filter(Boolean).map(b => html`<span class="lvbadge">${b}</span>`);
}
const endsAt = x => { const m = +x.runtime; if (!m || x.arr || x.kind === "Series") return ""; const d = new Date(Date.now() + m * 60000); return t("Klaar om {t}", { t: d.toLocaleTimeString(locale(), timeOpts()) }); };
/** watched and favourite, both only for Jellyfin titles (JellyHA's mark_watched and update_favorite) */
function toggles(p, x) {
  if (!jellyOk(p, x)) return nothing;
  const flip = (svc, field, raw) => { const v = !x[field]; p.call("jellyha", svc, jhAs(p, { item_id: x.jid, [raw]: v })).then(() => { x[field] = v; jhPatch(p, x.jid, { [raw]: v }); }).catch(() => {}); };
  return html`<button class=${classMap({ round: true, on: !!x.played })} title=${x.played ? t("Markeer als ongezien") : t("Markeer als gezien")} @click=${ev => { stop(ev); flip("mark_watched", "played", "is_played"); }}><ha-icon icon="mdi:check-bold"></ha-icon></button>
    <button class=${classMap({ round: true, on: !!x.fav })} title=${x.fav ? t("Uit favorieten") : t("Aan favorieten toevoegen")} @click=${ev => { stop(ev); flip("update_favorite", "fav", "is_favorite"); }}><ha-icon icon=${x.fav ? "mdi:heart" : "mdi:heart-outline"}></ha-icon></button>`;
}
const openUrl = url => ev => { stop(ev); window.open(url, "_blank", "noopener"); };

/** what you were watching: started but not finished (Jellyfin keeps when it was last played), then the next episode of each
 *  series JellyHA says is being watched (one per series) */
function watching(p, all) {
  const started = all.map(e => e.x).filter(y => y.last && y.played === false && y.kind !== "Series").sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const seen = new Set(started.map(y => y.sid || y.jid));
  const plex = plexContinue(p).filter(y => !seen.has(keyOf(y)) && seen.add(keyOf(y)));
  for (const y of plex) tmdbFill(p, y);
  return [...started, ...plex, ...nextUp(p).filter(y => !seen.has(y.sid) && seen.add(y.sid))].slice(0, ROW);
}
/** the overview (the stage, then the rows), or with a view, genre, order or search chosen the grid */
function homeView(p, sel) {
  const { src, all, list, f } = sel, go = open(p), view = f.view || "all", rows = view === "all" && !f.genre && !f.q && !f.sort;
  if (!rows) {
    const sorted = f.sort && ORDER[f.sort] ? [...list].sort(ORDER[f.sort]) : list, shown = sorted.slice(0, CAP);
    return html`<div class="lvbody">
      ${list.length ? html`<header class="lvghead"><h2>${t("{n} titels", { n: list.length })}</h2></header>
        <div class="lvgrid">${shown.map(e => poster(p, e.x, go))}</div>` : html`<p class="lvempty">${t("Geen titels voor dit filter")}</p>`}
      ${list.length > CAP ? html`<p class="lvempty">${t("nog {n}", { n: list.length - CAP })} · ${t("kies een filter om ze te zien")}</p>` : nothing}
    </div>`;
  }
  const x = featured(p, sel); if (!x) return html`<p class="lvempty">${t("Geen titels gevonden")}</p>`;
  tmdbEpisode(p, x);   // a featured episode: its own overview (TMDB), not the series'
  const sum = x.summary || x.overview || x.description, more = !!p._mlMore;
  const cont = watching(p, all);
  const setView = k => () => { p._mlFilt = { ...f, view: k }; p.requestUpdate(); scrollTop(p); };
  return html`${stage(p, x, html`
      ${eyebrow([(x.played === false && x.last) || x.resume ? t("Verder kijken") : kindOf(x) || t("Mediatheek"), x === sel.x ? src[sel.gi]?.name : x.pid ? "Plex" : "Jellyfin"])}
      <h1 class=${titleCls(x.title)}>${x.title}</h1>
      <div class="msub lvfacts"><span>${[x.episode, facts(x)].filter(Boolean).join(" · ")}</span>${starred(rating(x))}${badges(x, details(p, x))}</div>
      ${sum ? html`<p class=${classMap({ lvsum: true, full: more })} @click=${ev => { stop(ev); p._mlMore = !more; p.requestUpdate(); }}>${sum}</p>` : nothing}
      <div class="mbtns">
        ${x.jid || x.pid ? playPills(p, x) : nothing}
        <button @click=${ev => { stop(ev); go(x); }}><ha-icon icon="mdi:information-outline"></ha-icon><span>${t("Meer info")}</span></button>
        ${x.trailer ? html`<button class="round" title=${t("Trailer")} @click=${openUrl(x.trailer)}><ha-icon icon="mdi:movie-play-outline"></ha-icon></button>` : nothing}
        ${toggles(p, x)}
      </div>`)}
  <div class="lvbody">
    ${cont.length ? row(t("Verder kijken"), cont.map(y => wide(p, y, go, y.last ? t("Laatst bekeken {d}", { d: dayFmt(y.last) }) : "")), null, "lvwide") : nothing}
    ${src.map((g, i) => g.soon ? nothing
      : g.items.some(y => y.number) && !g.items.some(y => y.kind === "Series") ? row(g.name, g.items.slice(0, ROW).map(y => wide(p, y, go)), g.items.length > ROW ? setView(`src:${i}`) : null, "lvwide")
      : row(g.name, g.items.slice(0, ROW).map(y => poster(p, y, go)), g.items.length > ROW ? setView(`src:${i}`) : null))}
    ${src.filter(g => g.soon).map(g => row(g.name, g.items.slice(0, ROW).map(y => soon(y, go)), null, "lvsoons"))}
  </div>`;
}

/** the details of one title: everything that is known about it, its episodes (a series) and similar titles */
function detailView(p, sel) {
  const { src } = sel, x = opened(p, sel), go = open(p), d = details(p, x), s = d ? streams(d) : null;
  tmdbFill(p, x); tmdbEpisode(p, x);
  const tm = x.tm || null, r = rating(x);
  const sum = x.summary || x.overview || x.description;
  const critic = d?.critic_rating ?? x.critic, end = endsAt(x);
  const sid = x.kind === "Series" ? x.jid : x.sid, eps = x.pid ? plexEpisodes(p, x) : sid ? episodes(p, sid) : null, sim = similar(p, x);
  const epsLoading = !!x.pid && x.kind === "Series" && eps === null;
  const info = [
    [t("Genres"), genresOf(x).join(", ")],
    [t("Jaar"), x.release],
    [t("Speelduur"), x.runtime ? t("{n} min", { n: Math.round(+x.runtime) }) : ""],
    [t("Leeftijd"), x.age || d?.official_rating],
    [x.kind === "Series" || x.number || tm?.type === "tv" ? t("Bedenkers") : t("Regie"), tm?.lead?.slice(0, 3).join(", ")],
    [t("Scenario"), tm?.writers?.join(", ")],
    [t("Studio"), x.studio],
    [t("Toegevoegd"), dayFmt(x.added)],
    [t("Laatst bekeken"), dayFmt(x.last || d?.last_played_date)],
    [t("Bestand"), d?.container ? String(d.container).toUpperCase() : ""],
  ].filter(([, v]) => v != null && String(v).trim() !== "");
  const src0 = src[sel.all.find(e => keyOf(e.x) === keyOf(x))?.gi];
  if (x.pid) {   // Plex through Home Assistant knows no more than the title and its poster: what the page can tell itself
    const nS = eps?.length ? new Set(eps.map(e => e.season ?? 0)).size : 0;
    info.unshift(...[[t("Bron"), src0?.name || "Plex"], [t("Serie"), x.kind === "Episode" ? x.title : ""],
      [t("Seizoenen"), nS ? String(nS) : ""], [t("Afleveringen"), eps?.length ? String(eps.length) : ""]].filter(([, v]) => v));
  }
  const av = s && [
    [t("Beeld"), s.video],
    [t("Geluid"), s.audio.length ? s.audio[0] + (s.audio.length > 1 ? ` (+${s.audio.length - 1})` : "") : ""],
    [t("Ondertitels"), s.subs.length ? s.subs.slice(0, 4).join(", ") + (s.subs.length > 4 ? ` (+${s.subs.length - 4})` : "") : t("Geen")],
  ].filter(([, v]) => v);

  const facts2 = [...(av || []), ...info];
  return html`<div class="lvdet">
    <div class="mbar"><button class="mback" @click=${close(p)}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${t("Mediatheek")}</span></button></div>
    ${stage(p, x, html`
      ${eyebrow([kindOf(x), src0?.name || (x.jid ? "Jellyfin" : x.pid ? "Plex" : ""), x.added ? t("Toegevoegd {d}", { d: dayFmt(x.added) }) : ""])}
      <h1 class=${titleCls(x.title)}>${x.title}</h1>
      ${tm?.tagline && !x.number ? html`<p class="lvtag">${tm.tagline}</p>` : nothing}
      ${x.episode ? html`<div class="lvep1">${[x.number, x.episode].filter(Boolean).join(" · ")}</div>` : nothing}
      <div class="msub lvfacts"><span>${[x.release, x.genres, x.runtime ? t("{n} min", { n: Math.round(+x.runtime) }) : ""].filter(Boolean).join(" · ")}</span>${badges(x, d)}</div>
      <div class="msub lvscores">${starred(r)}
        ${critic != null && critic !== "" ? html`<span><b>${Math.round(+critic)}%</b> ${t("critici")}</span>` : nothing}
        ${end ? html`<span>${end}</span>` : nothing}
        ${x.kind === "Series" && x.left ? html`<span>${tn(x.left, "{n} ongeziene aflevering", "{n} ongeziene afleveringen")}</span>` : nothing}</div>
      ${sum ? html`<p class=${classMap({ lvsum: true, long: true, full: !!p._mlMore })} @click=${ev => { stop(ev); p._mlMore = !p._mlMore; p.requestUpdate(); }}>${sum}</p>` : nothing}
      <div class="mbtns">
        ${x.jid || x.pid ? playPills(p, x) : nothing}
        ${x.trailer ? html`<button @click=${openUrl(x.trailer)}><ha-icon icon="mdi:movie-play-outline"></ha-icon><span>${t("Trailer")}</span></button>` : nothing}
        ${toggles(p, x)}
        ${x.deep_link ? html`<button class="round" title=${t("Openen")} @click=${openUrl(x.deep_link)}><ha-icon icon="mdi:open-in-new"></ha-icon></button>` : nothing}
      </div>`)}
    ${facts2.length || (jellyOk(p, x) && !d) ? html`<section class="lvside">
      ${facts2.length ? html`<dl>${facts2.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>` : html`<p class="lvload">${t("Laden…")}</p>`}
      ${tm ? html`<a class="lvtmdb" href=${tm.url} target="_blank" rel="noopener">${t("Aangevuld met gegevens van TMDB")}<ha-icon icon="mdi:open-in-new"></ha-icon></a>` : nothing}
    </section>` : nothing}
    <div class="lvbody">
      ${tm?.cast?.length ? row(t("Cast"), tm.cast.map(c => html`<div class="lvcast">${c.img ? html`<img src=${c.img} alt="" loading="lazy" decoding="async">` : html`<span class="lvcav">${ico("mdi:account")}</span>`}<b>${c.name}</b><small>${c.role}</small></div>`), null, "lvcastrow") : nothing}
      ${eps?.length ? seasons(p, x, eps) : epsLoading ? html`<p class="lvempty">${t("Laden…")}</p>` : nothing}
      ${sim?.length ? row(t("Vergelijkbaar"), sim.map(y => poster(p, y, go)))
        : src0 && !x.jid ? (more => more.length ? row(t("Meer uit {n}", { n: src0.name }), more.map(y => poster(p, y, go))) : nothing)(src0.items.filter(y => keyOf(y) !== keyOf(x)).slice(0, ROW)) : nothing}
    </div>
  </div>`;
}
/** a series: one pill per season (the season of the opened episode, else the first with something unwatched) and its episodes */
function seasons(p, x, eps) {
  const nums = [...new Set(eps.map(e => e.season ?? 0))].sort((a, b) => (a || 99) - (b || 99));
  const def = x.kind === "Episode" ? x.season : (eps.find(e => !e.played)?.season ?? nums[0]);
  const cur = nums.includes(p._lvSeason) ? p._lvSeason : def, list = eps.filter(e => (e.season ?? 0) === cur);
  const name = n => n ? t("Seizoen {n}", { n }) : t("Specials");
  const play = e => ev => { stop(ev); if (!playNow(p, e)) p.showToast?.(t("Geen speler gevonden")); };
  const tse = tmdbSeason(p, x, cur) || {};
  return html`<section class="lvrow lveps">
    <header><h2>${t("Afleveringen")}</h2>
      ${nums.length > 1 ? tabs(nums.map(n => [String(n), name(n)]), String(cur), n => { p._lvSeason = +n; p.requestUpdate(); }, 160) : html`<span class="lvsn">${name(cur)}</span>`}
    </header>
    <ol class=${classMap({ still: Object.values(tse).some(e => e.still) })}>${list.map(e => { const te = tse[e.ep] || {}, len = e.runtime || te.runtime;
      return html`<li class=${classMap({ on: e.jid ? e.jid === x.jid : !!e.pid && pidBase(e.pid) === pidBase(x.pid), seen: !!e.played })}>
      ${te.still ? html`<span class="lvst"><img src=${te.still} alt="" loading="lazy" decoding="async"><b>${e.ep ?? ""}</b></span>` : html`<span class="lvn">${e.ep ?? ""}</span>`}
      <span class="lvt"><b>${e.episode || te.name || e.title}</b><small>${[len ? t("{n} min", { n: Math.round(+len) }) : "", e.played ? t("Gezien") : ""].filter(Boolean).join(" · ")}</small>
        ${te.summary && !e.summary ? html`<small class="lvov">${te.summary}</small>` : e.summary && Object.keys(tse).length ? html`<small class="lvov">${e.summary}</small>` : nothing}</span>
      <button class="tap round" title=${t("Afspelen")} @click=${play(e)}><ha-icon icon="mdi:play"></ha-icon></button>
    </li>`; })}</ol>
  </section>`;
}

/** the page for the panel (MEDIA_PAGE.room): { body }, drawn instead of the room layout */
export function libRoom(p) {
  const sel = mlibSel(p);
  if (!sel) return { body: html`<div class="lv"><h1 class="mh1 long">${t("Mediatheek")}</h1><p class="lvempty">${t("Geen titels gevonden")}</p></div>` };
  if (!p._mlSel?.k && !p._mlDet) { const first = watching(p, sel.all)[0];
    if (first) { p._mlSel = { k: keyOf(first) }; Promise.resolve().then(() => p.requestUpdate()); } }
  const det = !!p._mlDet && !!opened(p, sel);
  return { body: html`<div class=${classMap({ lv: true, det })} @scroll=${lvScroll}>${det ? detailView(p, sel) : html`${filterBar(p, sel)}${homeView(p, sel)}`}</div>${topFade}` };
}

export const libStyles = `
  .lv{position:absolute;inset:0;z-index:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;touch-action:pan-y;padding:calc(112px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) 72px;box-sizing:border-box}
  .lvfacts{display:flex;flex-wrap:wrap;align-items:center;gap:6px 12px}
  .lvstar{display:inline-flex;align-items:center;gap:5px} .lvstar b{color:var(--hc-ink);font-weight:700} .lvstar ha-icon{--mdc-icon-size:16px;width:16px;height:16px;color:var(--hc-warn)}
  .lvbadge{display:inline-flex;align-items:center;height:22px;padding:0 7px;border:1px solid var(--hc-line-on);border-radius:var(--hc-radius-sm);font-size:12px;font-weight:600;color:var(--hc-ink)}
  .lvsum{margin:12px 0 0;max-width:64ch;font-size:16px;line-height:1.5;color:var(--hc-ink-2);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;cursor:pointer}
  .lvsum.long{-webkit-line-clamp:5} .lvsum.full{-webkit-line-clamp:12}
  .lvbody{margin:38px calc(-1 * var(--pad)) 0;padding:6px var(--pad) 0;display:flex;flex-direction:column;gap:36px}
  .mbar+.lvbody,.mbar+.lvbody.mvbody{margin-top:0}
  .lvrow header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px}
  .lvrow h2,.lvghead h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.015em}
  .lvghead h2 span{font-weight:500;color:var(--hc-ink-3)}
  .lvall{border:0;background:none;color:var(--hc-ink-2);font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:6px 0}
  .lvscroll{display:grid;grid-auto-flow:column;grid-auto-columns:var(--lvw,clamp(128px,12vw,176px));gap:14px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x pan-y;margin:-10px calc(-1 * var(--pad)) -46px;padding:10px var(--pad) 46px;scroll-padding:0 var(--pad);scroll-snap-type:x proximity}
  .lvscroll::-webkit-scrollbar{display:none}
  .lvwide .lvscroll{--lvw:clamp(220px,22vw,320px)}
  .lvsoons .lvscroll{--lvw:clamp(220px,20vw,300px)}
  .lvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(128px,12vw,176px),1fr));gap:14px}
  .lvp,.lvw{display:flex;flex-direction:column;gap:10px;width:100%;min-width:0;padding:0;border:0;background:none;color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer;scroll-snap-align:start}
  .lvpi{position:relative;isolation:isolate;display:block;width:100%;aspect-ratio:2/3;border-radius:var(--hc-radius);overflow:hidden;background:var(--hc-fill-3);box-shadow:var(--hc-shadow-float);transition:transform .2s var(--ease)}
  .lvw .lvpi{aspect-ratio:16/9}
  :is(.lvp,.lvw):hover .lvpi{transform:translateY(-3px)}
  :is(.lvp,.lvw,.lvsoon):focus-visible{outline:none} :is(.lvp,.lvw):focus-visible .lvpi,.lvsoon:focus-visible{outline:2px solid var(--hc-ink);outline-offset:2px}
  .lvpi img{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;animation:mlin .6s ease both}
  .lvp img.wide,.lvw img.post{object-position:center 20%}
  .lvph{position:absolute;inset:0;z-index:-2;display:grid;place-items:center;opacity:.5}
  .lvph ha-icon,.lvph .ico{--mdc-icon-size:34px;width:34px;height:34px}
  .lvt{display:flex;flex-direction:column;gap:2px;min-width:0}
  .lvt b{font-size:15px;font-weight:600;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lvt small{font-size:13px;color:var(--hc-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lvnew{position:absolute;left:8px;top:8px;padding:3px 9px;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font-size:12px;font-weight:700}
  .lvmark,.lvplay{${ONART}}
  .lvmark{position:absolute;right:9px;top:9px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .lvmark ha-icon{--mdc-icon-size:14px;width:14px;height:14px}
  .lvplay{position:absolute;left:10px;bottom:10px;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .lvplay ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .lvsoon{display:flex;align-items:center;gap:14px;padding:10px 14px;border:1px solid var(--hc-line);border-radius:var(--hc-radius);background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));min-width:0}
  .lvsoon .lvt{flex:1}
  .lvdate{flex:none;width:44px;display:flex;flex-direction:column;align-items:center;line-height:1.1}
  .lvdate small{font-size:11px;font-weight:700;color:var(--hc-ink-3)}
  .lvdate b{font-size:22px;font-weight:700}
  .lvghead{margin-bottom:-18px}
  .lvempty{margin:0;color:var(--hc-ink-3);font-size:14px}
  .lvep1{font-size:19px;font-weight:600;margin-bottom:4px}
  .lvscores{display:flex;flex-wrap:wrap;gap:4px 18px;margin-top:8px} .lvscores b{color:var(--hc-ink);font-weight:700}
  .lvside{margin-top:20px;padding:22px 26px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-2xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));color:var(--hc-ink)}
  .lvside dl{margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:18px 28px;font-size:15px;line-height:1.35}
  .lvside dt{font-size:13px;color:var(--hc-ink-3)} .lvside dd{margin:2px 0 0;font-weight:600;overflow-wrap:anywhere}
  .lvload{margin:0;font-size:13px;color:var(--hc-ink-3)}
  .lvsn{font-size:14px;color:var(--hc-ink-3)}
  .lvtag{margin:2px 0 8px;font-size:17px;font-style:italic;color:var(--hc-ink-2)}
  .lvtmdb{display:inline-flex;align-items:center;gap:5px;margin-top:16px;font-size:12px;color:var(--hc-ink-3);text-decoration:none}
  .lvtmdb ha-icon{--mdc-icon-size:13px;width:13px;height:13px}
  .lvcastrow .lvscroll{--lvw:118px}
  .lvcast{flex:none;width:118px;display:flex;flex-direction:column;gap:2px;scroll-snap-align:start;min-width:0}
  .lvcast img,.lvcav{width:118px;height:118px;border-radius:50%;object-fit:cover;display:grid;place-items:center;background:var(--hc-fill-3);color:var(--hc-ink-3);margin-bottom:8px;box-shadow:var(--hc-shadow-float)}
  .lvcav ha-icon{--mdc-icon-size:44px;width:44px;height:44px}
  .lvcast b{font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lvcast small{font-size:12px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lveps ol.still li{grid-template-columns:132px minmax(0,1fr) 40px;padding:8px}
  .lvst{position:relative;width:132px;aspect-ratio:16/9;border-radius:var(--hc-radius-sm);overflow:hidden;background:var(--hc-fill-3)}
  .lvst img{width:100%;height:100%;object-fit:cover;display:block}
  .lvst b{position:absolute;left:6px;bottom:5px;padding:1px 7px;border-radius:999px;background:var(--hc-scrim);color:var(--hc-ink);font-size:12px;font-weight:700}
  .lvov{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:normal;margin-top:3px;line-height:1.35}
  .lveps ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:8px}
  .lveps li{display:grid;grid-template-columns:30px minmax(0,1fr) 40px;align-items:center;gap:12px;padding:8px 8px 8px 12px;border-radius:var(--hc-radius);background:var(--hc-fill-2);border:1px solid var(--hc-line-soft)}
  .lveps li.on{background:var(--hc-fill-5);border-color:var(--hc-line-on)}
  .lveps li.seen .lvn,.lveps li.seen .lvt b{color:var(--hc-ink-3)}
  .lveps .lvn{font-size:15px;font-weight:700;text-align:center;color:var(--hc-ink-2)}
  .lveps li button{width:40px;height:40px;border:1px solid var(--hc-line);border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer}
  .lveps li button ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  @media (max-width:900px){
    .lv{position:static;flex:1;min-height:0;padding:calc(96px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) calc(96px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .lvbody{gap:28px;margin-top:26px}
    .lvrow h2,.lvghead h2{font-size:20px}
    .lvside{padding:18px 20px} .lvside dl{grid-template-columns:1fr 1fr;gap:14px 18px}
    .lveps ol{grid-template-columns:1fr} .lveps header{flex-wrap:wrap}
  }
`;
