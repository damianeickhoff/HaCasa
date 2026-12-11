// TMDB (The Movie Database): what a library source leaves out, looked up by title and year with the user's own free API key
// (Settings → Media → TMDB key; a v3 key or a v4 read token). Plex through Home Assistant passes only a title and a poster,
// JellyHA has no cast, director or tagline: the lookup fills in only the fields the source left empty, so what the source
// says always wins. Series and episodes are looked up as the series; an opened episode and a season also get their own
// overview, still and runtime. Answers are kept in localStorage for 30 days (a title that was not found for 3), per language.
import { locale } from "../i18n.js";

const API = "https://api.themoviedb.org/3", IMG = "https://image.tmdb.org/t/p/";
const CKEY = "hcn:tmdb", CMAX = 900, TTL = 30 * 864e5, MISS = 3 * 864e5, RUN = 4;
const C = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(CKEY) || "{}"))); } catch { return new Map(); } })();
let saveT = null, drawT = null, running = 0;
const queue = [], busy = new Set();
const save = () => { if (saveT) return; saveT = setTimeout(() => { saveT = null;
  const list = [...C].sort((a, b) => b[1].at - a[1].at).slice(0, CMAX);   // the newest CMAX answers
  try { localStorage.setItem(CKEY, JSON.stringify(Object.fromEntries(list))); } catch {} }, 800); };
const redraw = p => { if (drawT) return; drawT = setTimeout(() => { drawT = null; p._mlPage = null; p.requestUpdate(); }, 250); };

export const tmdbKey = p => String(p.config?.media?.tmdb || "").trim();
const lang = () => locale() || "en-US", region = () => (lang().split("-")[1] || "US").toUpperCase();
/** a GET on the API; a v4 read token (a long JWT) goes in the header, a v3 key in the address */
function get(key, path, params = {}) {
  const v4 = key.length > 40, q = new URLSearchParams({ language: lang(), ...params, ...(v4 ? {} : { api_key: key }) });
  return fetch(`${API}${path}?${q}`, { headers: { Accept: "application/json", ...(v4 ? { Authorization: `Bearer ${key}` } : {}) } })
    .then(r => r.ok ? r.json() : Promise.reject(new Error(String(r.status))));
}
/** Settings → "Test": true when TMDB takes the key */
export const tmdbTest = key => get(String(key || "").trim(), "/configuration").then(() => true, () => false);

const norm = v => String(v || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\(\d{4}\)/g, "").replace(/&/g, "and").replace(/[^a-z0-9]+/g, " ").trim();
const year = v => (String(v || "").match(/\d{4}/) || [])[0] || "";
/** movie, tv or either (a sensor title of unknown kind) */
const typeOf = x => x.kind === "Movie" || x.ptype === "movie" ? "movie" : x.kind === "Series" || x.kind === "Episode" || x.number || x.ptype === "show" || x.ptype === "episode" ? "tv" : "";
const ckey = (ty, x) => `${lang()}|${ty || "any"}|${norm(x.title)}|${ty === "tv" ? "" : year(x.release)}`;
function cached(k) { const c = C.get(k); return c && Date.now() - c.at < (c.v ? TTL : MISS) ? c : null; }

/** the best search hit: the same title (or original title) and year first, then the same title, then TMDB's first */
async function find(key, ty, x) {
  const q = String(x.title || "").replace(/\s*\(\d{4}\)\s*$/, ""), y = year(x.release), want = norm(q);
  const search = async (t, withYear) => {
    const r = await get(key, `/search/${t}`, { query: q, include_adult: "false", ...(withYear && y ? { [t === "movie" ? "year" : "first_air_date_year"]: y } : {}) });
    return (r.results || []).map(h => ({ ...h, media_type: t }));
  };
  const types = ty ? [ty] : ["movie", "tv"];
  for (const withYear of y ? [true, false] : [false]) {
    const hits = (await Promise.all(types.map(t => search(t, withYear)))).flat();
    if (!hits.length) continue;
    const same = h => [h.title, h.original_title, h.name, h.original_name].some(v => norm(v) === want);
    const sameY = h => !y || year(h.release_date || h.first_air_date) === y;
    return hits.find(h => same(h) && sameY(h)) || hits.find(same) || (withYear ? hits[0] : hits.find(sameY) || hits[0]);
  }
  return null;
}
const pic = (path, size) => path ? `${IMG}${size}${path}` : "";
/** the details of a hit, in the fields the library uses */
async function details(key, hit) {
  const tv = hit.media_type === "tv", id = hit.id;
  const d = await get(key, `/${tv ? "tv" : "movie"}/${id}`, { append_to_response: tv ? "credits,videos,content_ratings" : "credits,videos,release_dates", include_video_language: `${lang().split("-")[0]},en,null` });
  let summary = d.overview || "";
  if (!summary && !lang().startsWith("en")) summary = (await get(key, `/${tv ? "tv" : "movie"}/${id}`, { language: "en-US" }).catch(() => ({}))).overview || "";
  const vids = (d.videos?.results || []).filter(v => v.site === "YouTube"), tr = vids.find(v => v.type === "Trailer" && v.official) || vids.find(v => v.type === "Trailer") || vids.find(v => v.type === "Teaser");
  const R = region(), age = tv ? ((d.content_ratings?.results || []).find(r => r.iso_3166_1 === R) || (d.content_ratings?.results || []).find(r => r.iso_3166_1 === "US"))?.rating
    : (((d.release_dates?.results || []).find(r => r.iso_3166_1 === R) || (d.release_dates?.results || []).find(r => r.iso_3166_1 === "US"))?.release_dates || []).map(r => r.certification).find(Boolean);
  const crew = d.credits?.crew || [];
  const lead = tv ? (d.created_by || []).map(c => c.name) : crew.filter(c => c.job === "Director").map(c => c.name);
  const writers = tv ? [] : [...new Set(crew.filter(c => c.department === "Writing").map(c => c.name))].slice(0, 3);
  return {
    id, type: tv ? "tv" : "movie", url: `https://www.themoviedb.org/${tv ? "tv" : "movie"}/${id}`,
    title: d.title || d.name || "", tagline: d.tagline || "", summary, genres: (d.genres || []).map(g => g.name).join(", "),
    release: year(d.release_date || d.first_air_date), runtime: d.runtime || d.episode_run_time?.[0] || d.last_episode_to_air?.runtime || "",
    rating: d.vote_average ? (+d.vote_average).toFixed(1) : "", age: age || "",
    studio: (tv ? d.networks : d.production_companies)?.[0]?.name || "", seasons: d.number_of_seasons || "",
    poster: pic(d.poster_path, "w500"), fanart: pic(d.backdrop_path, "w1280"),
    trailer: tr ? `https://www.youtube.com/watch?v=${tr.key}` : "",
    lead, writers, cast: (d.credits?.cast || []).slice(0, 12).map(c => ({ name: c.name, role: c.character || "", img: pic(c.profile_path, "w185") })),
  };
}
function pump(p) {
  while (running < RUN && queue.length) {
    const job = queue.shift(); running++;
    job().catch(() => {}).finally(() => { running--; redraw(p); pump(p); });
  }
}
/** a title's TMDB answer: the kept one, else null and a lookup in the background (undefined: no key, or not a title) */
export function tmdbOf(p, x) {
  const key = tmdbKey(p); if (!key || !x?.title || x.arr) return undefined;
  const ty = typeOf(x), k = ckey(ty, x), c = cached(k);
  if (c) return c.v;
  if (!busy.has(k)) { busy.add(k);
    queue.push(() => find(key, ty, x).then(h => h ? details(key, h) : null)
      .then(v => { C.set(k, { at: Date.now(), v }); save(); }, e => { if (e?.message !== "401") C.set(k, { at: Date.now() - TTL + MISS, v: null }); })   // a wrong key: asked again once it is fixed
      .finally(() => busy.delete(k)));
    pump(p);
  }
  return null;
}

/* the fields TMDB may fill; the source's own value always wins */
const FILL = ["summary", "genres", "runtime", "rating", "release", "age", "studio", "trailer", "fanart", "poster"];
const empty = v => v == null || String(v).trim() === "";
/** fill one title in place (fields it lacks, plus x.tm: the whole answer for the details view); true when there was an answer */
export function tmdbFill(p, x) {
  const v = tmdbOf(p, x); if (!v) return false;
  if (x.tm === v) return true;
  const ep = x.kind === "Episode" || !!x.number;
  for (const f of FILL) {
    if (ep && ["summary", "runtime", "rating", "poster", "age"].includes(f)) continue;   // the series' own: not the episode's
    if (empty(x[f]) && !empty(v[f])) x[f] = v[f];
  }
  x.tm = v;
  return true;
}
/** every title of the library, filled from what is kept and the rest looked up in the background (for the genre filter) */
export function tmdbFillAll(p, list) { if (!tmdbKey(p)) return; for (const x of list) tmdbFill(p, x); }

/** a season of a series: its episodes by number ({ [ep]: { name, summary, still, runtime, air, rating } }); null while it loads */
export function tmdbSeason(p, x, season) {
  const key = tmdbKey(p), v = tmdbOf(p, x); if (!key || !v || v.type !== "tv" || season == null) return null;
  const k = `${lang()}|season|${v.id}|${season}`, c = cached(k);
  if (c) return c.v;
  if (!busy.has(k)) { busy.add(k);
    queue.push(() => get(key, `/tv/${v.id}/season/${season}`).then(r => {
      const eps = {}; for (const e of r.episodes || []) eps[e.episode_number] = { name: e.name || "", summary: e.overview || "", still: pic(e.still_path, "w300"), runtime: e.runtime || "", air: e.air_date || "", rating: e.vote_average ? (+e.vote_average).toFixed(1) : "" };
      C.set(k, { at: Date.now(), v: eps }); save(); }, () => C.set(k, { at: Date.now() - TTL + MISS, v: null })).finally(() => busy.delete(k)));
    pump(p);
  }
  return null;
}
/** an episode's own overview, still and runtime (from its season), filled in place where the source has none */
export function tmdbEpisode(p, x) {
  if (!(x.kind === "Episode" || x.number) || x.season == null || x.ep == null) return null;
  const e = tmdbSeason(p, x, x.season)?.[x.ep]; if (!e) return null;
  if (empty(x.summary)) x.summary = e.summary;
  if (empty(x.runtime) && e.runtime) x.runtime = e.runtime;
  if (empty(x.episode)) x.episode = e.name;
  return e;
}
