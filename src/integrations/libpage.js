// The Mediatheek page (in the room bar or under More), laid out like a streaming app: the featured title big over its
// backdrop with the filter bar under it, then rows: what you were watching (and JellyHA's "next up" episodes), each source
// newest first, and what Radarr/Sonarr say is coming. A view other than the overview, a genre or a search turns the rows into
// one grid of posters. A card opens the title's details: the facts, picture and sound (video, audio tracks, subtitles),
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
import { mlibSel, keyOf, isNew, genresOf, passes, facts, rating, shortName, playPills, playNow, fitBar, jhKey, jhItem, jhPatch, jhAs, plexContinue, plexEpisodes, pidBase } from "./medialib.js";

const TTL = 15 * 60000, ROW = 20, CAP = 120;
const stop = ev => ev.stopPropagation();
const dayFmt = v => { const d = v ? new Date(v) : null; if (!d || isNaN(d)) return "";
  return d.toLocaleDateString(locale(), { day: "numeric", month: "short", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) }); };
const KIND = { Movie: "Film", Series: "Serie", Episode: "Aflevering", Video: "Video", MusicVideo: "Video" };
const kindOf = x => KIND[x.kind] ? t(KIND[x.kind]) : x.arr ? t("Binnenkort") : "";
const sub = x => [x.number, x.release, genresOf(x)[0]].filter(v => v && String(v).trim()).join(" · ");
const pic = (p, url, cls) => { const src = thumbSrc(p, url);
  return src ? html`<img class=${cls || ""} src=${src} alt="" loading="lazy" decoding="async" @load=${e => keepThumb(url, e.target)}>` : nothing; };

/* JellyHA's extra calls, kept per title for the session; each fills in when it arrives */
const DET = new Map(), REC = new Map(), EPS = new Map(), NU = { at: 0, busy: false, key: null, items: [] };
function cached(map, id, load, p) {
  let c = map.get(id);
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
    p.hass.callWS(jhAs(p, { type: "jellyha/get_user_next_up" })).then(r => { NU.items = (r?.items || []).map(jhItem); p.requestUpdate(); }).catch(() => {}).finally(() => { NU.busy = false; });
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
/** the page background (MEDIA_PAGE.bg): the backdrop of the featured or opened title */
export function libBg(p) { const sel = mlibSel(p); if (!sel?.x) return ""; const x = p._mlDet ? opened(p, sel) : featured(p, sel); return x.fanart || x.poster || ""; }

/* the cards: a poster (2:3), a wide one (16:9: what you were watching, episodes) and a "coming" line (date, title) */
function poster(p, x, go) {
  const img = x.poster || x.fanart;
  return html`<button class="lvp" title=${x.title} @click=${() => go(x)}>
    ${img ? pic(p, img, x.poster ? "" : "wide") : html`<span class="lvph">${ico(x.arr ? "mdi:calendar-clock" : "mdi:movie-open-outline", x.arr ? undefined : "movie")}</span>`}
    ${x.added && isNew(x) && !x.played ? html`<b class="lvnew">${t("Nieuw")}</b>` : nothing}
    ${x.played ? html`<i class="lvmark" title=${t("Gezien")}>${ico("mdi:check-bold")}</i>` : x.fav ? html`<i class="lvmark" title=${t("Favoriet")}>${ico("mdi:heart")}</i>` : nothing}
    <span class="lvt"><b>${x.title}</b><small>${sub(x)}</small></span>
  </button>`;
}
function wide(p, x, go, note) {
  const img = x.fanart || x.poster;
  return html`<button class="lvw" title=${x.title} @click=${() => go(x)}>
    ${img ? pic(p, img, x.fanart ? "" : "post") : html`<span class="lvph">${ico("mdi:movie-open-outline", "movie")}</span>`}
    <span class="lvplay">${ico("mdi:play")}</span>
    <span class="lvt"><b>${x.title}</b><small>${[x.number, x.episode].filter(Boolean).join(" · ") || sub(x)}</small>${note ? html`<small class="lvnote">${note}</small>` : nothing}</span>
  </button>`;
}
function soon(x, go) {
  const d = x.day ? new Date(x.day) : null;
  return html`<button class="lvsoon" @click=${() => go(x)}>
    <span class="lvdate">${d ? html`<small>${d.toLocaleDateString(locale(), { month: "short" })}</small><b>${d.getDate()}</b>` : ico("mdi:calendar-clock")}</span>
    <span class="lvt"><b>${x.title}</b><small>${[x.number, x.episode || x.release].filter(Boolean).join(" · ")}</small></span>
  </button>`;
}
const row = (name, n, body, more, cls) => html`<section class=${classMap({ lvrow: true, [cls || "x"]: !!cls })}>
  <header><h2>${name}${n ? html`<span> · ${n}</span>` : nothing}</h2>${more ? html`<button class="lvall" @click=${more}>${t("Alles bekijken")}</button>` : nothing}</header>
  <div class="lvscroll">${body}</div></section>`;

/* the filter bar: the views as one segmented pill (fewer when it does not fit; the rest under "+N"), the magnifier that turns
   the pill into a search field, and pills for the genre and the order */
const SORTS = [["added", "Nieuwst toegevoegd"], ["title", "Titel (A–Z)"], ["year", "Jaar"], ["rating", "Waardering"]];
function filterBar(p, sel) {
  const { src, all, f } = sel, setF = (k, v) => { p._mlFilt = { ...f, [k]: v }; p._mlMore = false; p.requestUpdate(); };
  const gcount = new Map(); for (const e of all.filter(e => passes({ ...f, genre: null }, e))) for (const g of genresOf(e.x)) gcount.set(g, (gcount.get(g) || 0) + 1);
  const genres = [...gcount.keys()].sort((a, b) => gcount.get(b) - gcount.get(a) || a.localeCompare(b)); if (f.genre && !genres.includes(f.genre)) genres.unshift(f.genre);
  const views = [["all", t("Overzicht")], ...(src.length > 1 ? src.map((g, i) => g.soon ? null : [`src:${i}`, shortName(src, g)]).filter(Boolean) : []),
    ...(all.some(e => e.x.played === false) ? [["unseen", t("Ongezien")]] : []), ...(all.some(e => isNew(e.x)) ? [["new", t("Nieuw")]] : []), ...(all.some(e => e.x.fav) ? [["fav", t("Favorieten")]] : [])];
  const view = f.view || "all", MAX = matchMedia("(max-width:900px)").matches ? 3 : 5;
  const fit = Math.min(p._mlFit ?? MAX, MAX);
  let main = views.filter((v, i) => i < fit || v[0] === view), rest = views.filter(v => !main.includes(v));
  if (rest.length === 1 && fit >= MAX) { main = views; rest = []; }
  fitBar(p, Math.min(fit, views.length));
  const pickV = k => { p._mlFit = null; setF("view", k); };
  const closeS = () => { p._mlSrch = false; if (f.q) setF("q", null); else p.requestUpdate(); };
  const openS = () => { p._mlSrch = true; p.requestUpdate(); p.updateComplete.then(() => p.renderRoot.querySelector(".mltitle .musb input")?.focus()); };
  const sort = f.sort || "added";
  return html`<div class="mlfilt" @click=${stop}>
    ${p._mlSrch || f.q ? html`<div class="seg pseg musb"><ha-icon icon="mdi:magnify"></ha-icon>
      <input type="search" placeholder=${t("Zoeken")} .value=${f.q || ""} @keydown=${ev => { ev.stopPropagation(); if (ev.key === "Escape") closeS(); }} @input=${ev => setF("q", ev.target.value || null)}>
      <button class="x" title=${t("Sluiten")} @click=${closeS}><ha-icon icon="mdi:close"></ha-icon></button></div>`
    : html`<div class="seg pseg mlseg">${main.map(([k, l]) => html`<button class=${view === k ? "on" : ""} @click=${() => pickV(k)}>${l}</button>`)}
      ${rest.length ? html`<label class="muovf" title=${rest.map(([, l]) => l).join(", ")}><b>+${rest.length}</b><ha-icon icon="mdi:chevron-down"></ha-icon>
        <select @change=${e => { const v = e.target.value; e.target.value = ""; if (v) pickV(v); }}><option value="" selected disabled>${t("Meer")}</option>${rest.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></label>` : nothing}
      <span class="sep"></span><button class="mulupe" title=${t("Zoeken")} @click=${openS}><ha-icon icon="mdi:magnify"></ha-icon></button></div>`}
    ${!genres.length && all.some(e => !e.x.arr) ? html`<label class="mlgen"><ha-icon icon="mdi:tag-outline"></ha-icon><span>${t("Genre")}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select><option selected disabled>${tmdbKey(p) ? t("Genres worden opgehaald…") : t("Deze bron geeft geen genres door: voeg een TMDB-sleutel toe in Instellingen → Media")}</option></select></label>` : nothing}
    ${genres.length ? html`<label class=${classMap({ mlgen: true, on: !!f.genre })}><ha-icon icon="mdi:tag-outline"></ha-icon><span>${f.genre || t("Genre")}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => setF("genre", e.target.value || null)}><option value="" ?selected=${!f.genre}>${t("Alle genres")}</option>${genres.map(g => html`<option value=${g} ?selected=${g === f.genre}>${g} (${gcount.get(g) || 0})</option>`)}</select></label>` : nothing}
    ${all.length > 1 ? html`<label class=${classMap({ mlgen: true, on: !!f.sort })}><ha-icon icon="mdi:sort"></ha-icon><span>${t(SORTS.find(s => s[0] === sort)[1])}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => setF("sort", e.target.value === "added" && view === "all" && !f.genre && !f.q ? null : e.target.value)}>${SORTS.map(([k, l]) => html`<option value=${k} ?selected=${k === sort}>${t(l)}</option>`)}</select></label>` : nothing}
  </div>`;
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
  return html`<button class=${classMap({ tap: true, round: true, on: !!x.played })} title=${x.played ? t("Markeer als ongezien") : t("Markeer als gezien")} @click=${ev => { stop(ev); flip("mark_watched", "played", "is_played"); }}><ha-icon icon="mdi:check-bold"></ha-icon></button>
    <button class=${classMap({ tap: true, round: true, on: !!x.fav })} title=${x.fav ? t("Uit favorieten") : t("Aan favorieten toevoegen")} @click=${ev => { stop(ev); flip("update_favorite", "fav", "is_favorite"); }}><ha-icon icon=${x.fav ? "mdi:heart" : "mdi:heart-outline"}></ha-icon></button>`;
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
/** the overview and grid: the featured title over its backdrop, the filter bar, then the rows or the grid */
function homeView(p, sel) {
  const { src, all, list, f } = sel, x = featured(p, sel), go = open(p), view = f.view || "all", rows = view === "all" && !f.genre && !f.q && !f.sort;
  tmdbEpisode(p, x);   // a featured episode: its own overview (TMDB), not the series'
  const sum = x.summary || x.overview || x.description, len = String(x.title).length, r = rating(x), d = details(p, x), more = !!p._mlMore;
  const hero = html`<section class="mltitle lvhero">
    <div class="temp"><span>${kindOf(x) || t("Mediatheek")}</span><i class="dt"></i><span>${x === sel.x ? src[sel.gi]?.name : x.pid ? "Plex" : "Jellyfin"}</span>${(x.played === false && x.last) || x.resume ? html`<i class="dt"></i><span>${t("Verder kijken")}</span>` : nothing}</div>
    <h1 class=${classMap({ long: len > 24, xlong: len > 44 })}>${x.title}</h1>
    <div class="sub lvfacts"><span>${[x.episode, facts(x)].filter(Boolean).join(" · ")}</span>${badges(x, d)}</div>
    ${sum ? html`<p class=${classMap({ mlsum: true, full: more })} @click=${ev => { stop(ev); p._mlMore = !more; p.requestUpdate(); }}>${sum}</p>` : nothing}
    <div class="pills">
      ${x.jid || x.pid ? playPills(p, x) : nothing}
      <button class="tap" @click=${ev => { stop(ev); go(x); }}><ha-icon icon="mdi:information-outline"></ha-icon><span>${t("Meer info")}</span></button>
      ${x.trailer ? html`<button class="tap" @click=${openUrl(x.trailer)}><ha-icon icon="mdi:play-circle-outline"></ha-icon><span>${t("Trailer")}</span></button>` : nothing}
      ${r ? html`<button class="on"><ha-icon icon="mdi:star"></ha-icon><span>${r}</span></button>` : nothing}
      ${toggles(p, x)}
    </div>
    ${filterBar(p, sel)}
  </section>`;
  if (!rows) {
    const sorted = f.sort && ORDER[f.sort] ? [...list].sort(ORDER[f.sort]) : list, shown = sorted.slice(0, CAP);
    return html`${hero}<div class="lvbody">
      <header class="lvghead"><h2>${t("{n} titels", { n: list.length })}</h2></header>
      ${list.length ? html`<div class="lvgrid">${shown.map(e => poster(p, e.x, go))}</div>` : html`<p class="lvempty">${t("Geen titels voor dit filter")}</p>`}
      ${list.length > CAP ? html`<p class="lvempty">${t("nog {n}", { n: list.length - CAP })} · ${t("kies een filter om ze te zien")}</p>` : nothing}
    </div>`;
  }
  const cont = watching(p, all);
  const setView = k => () => { p._mlFilt = { ...f, view: k }; p.requestUpdate(); scrollTop(p); };
  return html`${hero}<div class="lvbody">
    ${cont.length ? row(t("Verder kijken"), cont.length, cont.map(y => wide(p, y, go, y.last ? t("Laatst bekeken {d}", { d: dayFmt(y.last) }) : "")), null, "lvwide") : nothing}
    ${src.map((g, i) => g.soon ? nothing
      : g.items.some(y => y.number) && !g.items.some(y => y.kind === "Series") ? row(g.name, g.items.length, g.items.slice(0, ROW).map(y => wide(p, y, go)), g.items.length > ROW ? setView(`src:${i}`) : null, "lvwide")
      : row(g.name, g.items.length, g.items.slice(0, ROW).map(y => poster(p, y, go)), g.items.length > ROW ? setView(`src:${i}`) : null))}
    ${src.filter(g => g.soon).map(g => row(g.name, g.items.length, g.items.slice(0, ROW).map(y => soon(y, go)), null, "lvsoons"))}
  </div>`;
}

/** the details of one title: everything that is known about it, its episodes (a series) and similar titles */
function detailView(p, sel) {
  const { src } = sel, x = opened(p, sel), go = open(p), d = details(p, x), s = d ? streams(d) : null;
  tmdbFill(p, x); tmdbEpisode(p, x);
  const tm = x.tm || null, r = rating(x);
  const sum = x.summary || x.overview || x.description, len = String(x.title).length;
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

  return html`<div class="lvdet">
    <button class="pill tap lvback" @click=${close(p)}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${t("Mediatheek")}</span></button>
    <div class="lvdgrid">
      <section class="mltitle lvhero">
        <div class="temp"><span>${kindOf(x)}</span><i class="dt"></i><span>${src0?.name || (x.jid ? "Jellyfin" : x.pid ? "Plex" : "")}</span>${x.added ? html`<i class="dt"></i><span>${t("Toegevoegd {d}", { d: dayFmt(x.added) })}</span>` : nothing}</div>
        <h1 class=${classMap({ long: len > 24, xlong: len > 44 })}>${x.title}</h1>
        ${tm?.tagline && !x.number ? html`<p class="lvtag">${tm.tagline}</p>` : nothing}
        ${x.episode ? html`<div class="lvep1">${[x.number, x.episode].filter(Boolean).join(" · ")}</div>` : nothing}
        <div class="sub lvfacts"><span>${[x.release, x.genres, x.runtime ? t("{n} min", { n: Math.round(+x.runtime) }) : ""].filter(Boolean).join(" · ")}</span>${badges(x, d)}</div>
        <div class="lvscores">
          ${r ? html`<span><ha-icon icon="mdi:star"></ha-icon><b>${r}</b></span>` : nothing}
          ${critic != null && critic !== "" ? html`<span><b>${Math.round(+critic)}%</b>${t("critici")}</span>` : nothing}
          ${end ? html`<span><ha-icon icon="mdi:clock-outline"></ha-icon>${end}</span>` : nothing}
          ${x.kind === "Series" && x.left ? html`<span>${tn(x.left, "{n} ongeziene aflevering", "{n} ongeziene afleveringen")}</span>` : nothing}
        </div>
        ${sum ? html`<p class="mlsum full lvsum">${sum}</p>` : nothing}
        <div class="pills">
          ${x.jid || x.pid ? playPills(p, x) : nothing}
          ${x.trailer ? html`<button class="tap" @click=${openUrl(x.trailer)}><ha-icon icon="mdi:play-circle-outline"></ha-icon><span>${t("Trailer")}</span></button>` : nothing}
          ${toggles(p, x)}
          ${x.deep_link ? html`<button class="tap round" title=${t("Openen")} @click=${openUrl(x.deep_link)}><ha-icon icon="mdi:open-in-new"></ha-icon></button>` : nothing}
        </div>
      </section>
      ${info.length || av?.length || (jellyOk(p, x) && !d) ? html`<aside class="lvside">
        ${jellyOk(p, x) && !d ? html`<p class="lvload">${t("Laden…")}</p>` : nothing}
        ${av?.length ? html`<h3>${t("Beeld en geluid")}</h3><dl>${av.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>` : nothing}
        ${info.length ? html`<h3>${t("Details")}</h3><dl>${info.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>` : nothing}
        ${tm ? html`<a class="lvtmdb" href=${tm.url} target="_blank" rel="noopener">${t("Aangevuld met gegevens van TMDB")}<ha-icon icon="mdi:open-in-new"></ha-icon></a>` : nothing}
      </aside>` : nothing}
    </div>
    <div class="lvbody">
      ${tm?.cast?.length ? row(t("Cast"), 0, tm.cast.map(c => html`<div class="lvcast">${c.img ? html`<img src=${c.img} alt="" loading="lazy" decoding="async">` : html`<span class="lvcav">${ico("mdi:account")}</span>`}<b>${c.name}</b><small>${c.role}</small></div>`), null, "lvcastrow") : nothing}
      ${eps?.length ? seasons(p, x, eps) : epsLoading ? html`<p class="lvempty">${t("Laden…")}</p>` : nothing}
      ${sim?.length ? row(t("Vergelijkbaar"), 0, sim.map(y => poster(p, y, go)))
        : src0 && !x.jid ? (more => more.length ? row(t("Meer uit {n}", { n: src0.name }), 0, more.map(y => poster(p, y, go))) : nothing)(src0.items.filter(y => keyOf(y) !== keyOf(x)).slice(0, ROW)) : nothing}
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
      ${nums.length > 1 ? html`<div class="seg pseg">${nums.map(n => html`<button class=${n === cur ? "on" : ""} @click=${() => { p._lvSeason = n; p.requestUpdate(); }}>${name(n)}</button>`)}</div>` : html`<span class="lvsn">${name(cur)}</span>`}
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
  const empty = msg => html`<div class="lv"><section class="mltitle lvhero"><div class="temp"><span>${t("Mediatheek")}</span></div><h1>${t("Mediatheek")}</h1><div class="sub">${msg}</div>${sel ? filterBar(p, sel) : nothing}</section></div>`;
  if (!sel) return { body: empty(t("Geen titels gevonden")) };
  if (!sel.x) return { body: empty(t("Geen titels voor dit filter")) };
  if (!p._mlSel?.k && !p._mlDet) { const first = watching(p, sel.all)[0];
    if (first) { p._mlSel = { k: keyOf(first) }; Promise.resolve().then(() => p.requestUpdate()); } }
  return { body: html`<div class=${classMap({ lv: true, det: !!p._mlDet })}>${p._mlDet ? detailView(p, sel) : homeView(p, sel)}</div>` };
}

export const libStyles = `
  .lv{position:absolute;inset:0;z-index:1;overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain;scrollbar-width:thin;touch-action:pan-y;padding:calc(156px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) 72px;box-sizing:border-box}
  .lv.det{padding-top:calc(130px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
  .lvhero{max-width:min(980px,100%)}
  .lvhero h1{font-size:clamp(44px,6vw,92px);font-weight:600;letter-spacing:-3px;line-height:1;margin:12px 0 8px;text-shadow:0 2px 24px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .lvhero .sub{max-width:none}
  .lvfacts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
  .lvbadge{display:inline-flex;align-items:center;height:22px;padding:0 7px;border:1.5px solid var(--hc-line-on);border-radius:var(--hc-radius-sm);font-size:11px;font-weight:700;letter-spacing:.06em;color:var(--hc-ink);text-transform:uppercase}
  .lvhero .pills button.round{width:36px;padding:0;justify-content:center}
  /* the media pages' big buttons under the title (the mockup's 54 px row), Play first and strongest */
  .lv .lvhero .pills{gap:10px;margin-top:20px;align-items:center}
  .lv .lvhero .pills>button,.lv .lvhero .pills>.mldev{height:46px;padding:0 18px 0 16px;font-size:15px;font-weight:600;gap:9px}
  .lv .lvhero .pills>button ha-icon,.lv .lvhero .pills>.mldev>ha-icon:first-child{--mdc-icon-size:19px;width:19px;height:19px}
  .lv .lvhero .pills>button.round{width:46px;padding:0}
  .lv .lvhero .pills>button:is(.mlplay,.mvplay,.phplay){height:50px;padding:0 26px 0 20px;font-size:16px;font-weight:700;box-shadow:var(--hc-shadow-float)}
  .lv .lvhero .pills>button:is(.mlplay,.mvplay,.phplay) ha-icon{--mdc-icon-size:22px;width:22px;height:22px}
  .lv .lvhero .lvbadge{height:24px;font-size:12px}
  .lvhero .pills button.on ha-icon[icon="mdi:heart"]{color:var(--hc-alert)}
  .lvbody{margin:34px calc(-1 * var(--pad)) 0;padding:6px var(--pad) 0;display:flex;flex-direction:column;gap:30px}
  .lvrow header{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:12px}
  .lvrow h2,.lvghead h2{margin:0;font-size:19px;font-weight:700;letter-spacing:-.2px}
  .lvrow h2 span{font-weight:500;color:var(--hc-ink-3)}
  .lvall{border:0;background:none;color:var(--hc-ink-2);font:inherit;font-size:14px;font-weight:600;cursor:pointer;padding:6px 0}
  .lvscroll{display:grid;grid-auto-flow:column;grid-auto-columns:var(--lvw,clamp(128px,12vw,176px));gap:14px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x pan-y;margin:-10px calc(-1 * var(--pad)) -46px;padding:10px var(--pad) 46px;scroll-padding:0 var(--pad);scroll-snap-type:x proximity}
  .lvscroll::-webkit-scrollbar{display:none}
  .lvwide .lvscroll{--lvw:clamp(220px,22vw,320px)}
  .lvsoons .lvscroll{--lvw:clamp(220px,20vw,300px)}
  .lvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(128px,12vw,176px),1fr));gap:14px}
  .lvp,.lvw{position:relative;display:block;width:100%;aspect-ratio:2/3;padding:0;border:0;border-radius:var(--hc-radius);overflow:hidden;background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer;scroll-snap-align:start;box-shadow:var(--hc-shadow-float);isolation:isolate;transition:transform .2s var(--ease)}
  .lvw{aspect-ratio:16/9}
  .lvp:hover,.lvw:hover{transform:translateY(-2px)}
  .lvp img,.lvw img{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;animation:mlin .6s ease both}
  .lvp img.wide,.lvw img.post{object-position:center 20%}
  .lvp::after,.lvw::after{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(var(--hc-shade-rgb),.86),rgba(var(--hc-shade-rgb),0) 55%)}
  .lvph{position:absolute;inset:0;z-index:-2;display:grid;place-items:center;opacity:.5}
  .lvph ha-icon,.lvph .ico{--mdc-icon-size:34px;width:34px;height:34px}
  .lvt{position:absolute;left:12px;right:12px;bottom:11px;display:flex;flex-direction:column;gap:2px;min-width:0}
  .lvt b{font-size:15px;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lvt small{font-size:12px;color:var(--hc-ink-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .lvt .lvnote{color:var(--hc-ink-3)}
  .lvnew{position:absolute;left:9px;top:9px;padding:3px 7px;border-radius:var(--hc-radius-sm);background:var(--hc-accent);color:var(--hc-on-accent);font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase}
  .lvmark{position:absolute;right:9px;top:9px;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .lvmark ha-icon{--mdc-icon-size:14px;width:14px;height:14px}
  .lvplay{position:absolute;right:10px;top:10px;width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));opacity:.9}
  .lvplay ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .lvsoon{display:flex;align-items:center;gap:14px;padding:10px 14px;border:1px solid var(--hc-line);border-radius:var(--hc-radius);background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));min-width:0}
  .lvsoon .lvt{position:static;flex:1}
  .lvdate{flex:none;width:44px;display:flex;flex-direction:column;align-items:center;line-height:1.1}
  .lvdate small{font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--hc-ink-3)}
  .lvdate b{font-size:22px;font-weight:700}
  .lvghead{margin-bottom:-14px}
  .lvempty{margin:0;color:var(--hc-ink-3);font-size:14px}
  .lvback{display:inline-flex;align-items:center;gap:6px;height:38px;padding:0 16px 0 10px;border-radius:999px;font:inherit;font-size:14px;font-weight:600;color:var(--hc-ink);cursor:pointer}
  .lvback ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .lvdgrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,380px);gap:40px;align-items:start;margin-top:22px}
  .lvep1{font-size:20px;font-weight:600;margin-bottom:6px}
  .lvscores{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
  .lvscores span{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;background:var(--hc-fill-4);font-size:14px;color:var(--hc-ink-2);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .lvscores b{color:var(--hc-ink);font-weight:700}
  .lvscores ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .lvscores ha-icon[icon="mdi:star"]{color:var(--hc-warn)}
  .mltitle .lvsum{-webkit-line-clamp:unset;display:block;cursor:default;max-width:68ch}
  .lvside{padding:20px 22px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));color:var(--hc-ink)}
  .lvside h3{margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .lvside dl+h3{margin-top:20px;padding-top:18px;border-top:1px solid var(--hc-line)}
  .lvside dl{margin:0;display:grid;grid-template-columns:max-content 1fr;gap:9px 16px;font-size:14px;line-height:1.35}
  .lvside dt{color:var(--hc-ink-3)} .lvside dd{margin:0;font-weight:600;overflow-wrap:anywhere}
  .lvload{margin:0 0 12px;font-size:13px;color:var(--hc-ink-3)}
  .lveps header .seg.pseg{height:38px;min-width:0;overflow-x:auto;scrollbar-width:none}
  .lveps header .seg.pseg button{flex:none;white-space:nowrap}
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
  .lveps .lvt{position:static}
  .lveps li button{width:40px;height:40px;border:1px solid var(--hc-line);border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer}
  .lveps li button ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  @media (max-width:900px){
    .lv .lvhero .pills>button,.lv .lvhero .pills>.mldev{height:40px;padding:0 14px 0 12px;font-size:14px}
    .lv .lvhero .pills>button.round{width:40px;padding:0}
    .lv .lvhero .pills>button:is(.mlplay,.mvplay,.phplay){height:44px;padding:0 20px 0 16px;font-size:15px}
    .lv{position:static;flex:1;min-height:0;padding:calc(116px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) calc(96px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .lv.det{padding-top:calc(100px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
    .lvhero h1{font-size:clamp(36px,10vw,56px);letter-spacing:-1.6px}
    .lvdgrid{grid-template-columns:1fr;gap:22px}
    .lvbody{gap:24px;margin-top:24px}
    .lveps ol{grid-template-columns:1fr}
  }
`;
