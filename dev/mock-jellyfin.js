// A small Jellyfin library for the dev page (open it with ?lib): JellyHA's sensor and player, its websocket commands
// (get_items, get_latest_items, get_user_next_up, get_item, get_episodes), its actions (mark_watched, update_favorite,
// get_recommendations) and the Radarr and Sonarr calendars. Titles and pictures are made up: every poster and backdrop is
// a drawn landscape (SVG), so nothing has to be downloaded.
export const LIB_ON = new URLSearchParams(location.search).has("lib");
/** ?lib=2: JellyHA added twice (two Jellyfin users); the second one has watched nothing yet */
const TWO = new URLSearchParams(location.search).get("lib") === "2";

export const rng = s => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const PAL = {
  meridian: ["#0c2328", "#1b474c", "#5f8f86", "#d4efe4", 72, 30, 16, [["peaks", 72, 30, "#2b5557"], ["peaks", 84, 26, "#16312f"], ["dunes", 97, 12, "#0a1617"]]],
  shore: ["#f0b48a", "#e0877a", "#38457a", "#ffe6bd", 50, 60, 14, [["peaks", 68, 10, "#5a5a8c"], ["flat", 66, 0, "#3b4678"], ["dunes", 100, 12, "#1d2547"]]],
  dust: ["#f6d6a3", "#eba564", "#c9693a", "#fff4d8", 28, 28, 14, [["dunes", 74, 16, "#cf7f48"], ["dunes", 86, 18, "#a8592f"], ["dunes", 100, 18, "#6c381e"]]],
  north: ["#b4d0c8", "#739d95", "#3f625c", "#f3f8ef", 74, 22, 10, [["trees", 70, 22, "#46706a"], ["trees", 84, 26, "#284642"], ["trees", 100, 30, "#112320"]]],
  night: ["#090f2a", "#1d285c", "#5a4582", "#eef0ff", 78, 18, 8, [["skyline", 74, 30, "#2b3470"], ["skyline", 88, 34, "#181f4c"], ["skyline", 100, 22, "#090c24"]]],
  summit: ["#dbe8f4", "#a9c1dc", "#7e99be", "#ffffff", 24, 24, 12, [["peaks", 62, 40, "#eef3f8"], ["peaks", 80, 34, "#9db2cb"], ["peaks", 100, 26, "#4e6280"]]],
  harbour: ["#1a090e", "#5b1420", "#c13b2c", "#ff9566", 62, 58, 16, [["skyline", 78, 30, "#3b0d15"], ["skyline", 90, 24, "#22070c"], ["flat", 96, 0, "#0c0305"]]],
  tide: ["#bfd8e8", "#7fb1cf", "#3f7aa3", "#fffaf0", 30, 30, 12, [["peaks", 64, 12, "#5f8fb2"], ["flat", 64, 0, "#2f6a93"], ["dunes", 100, 12, "#e6d3ad"]]],
  archive: ["#2a2233", "#4b3a52", "#8a6a7a", "#f6d7b8", 35, 40, 11, [["skyline", 76, 40, "#3a2c42"], ["peaks", 90, 16, "#231a29"], ["flat", 97, 0, "#120d16"]]],
  glass: ["#14202f", "#2e4a63", "#9cc3d6", "#f2fbff", 60, 34, 12, [["peaks", 70, 36, "#3c5d78"], ["peaks", 86, 30, "#22384b"], ["dunes", 100, 14, "#0e1822"]]],
};
export function ridge(kind, seed, base, amp, W, H) {
  const r = rng(seed), p = [], X = v => (v * W / 100).toFixed(1), Y = v => (v * H / 100).toFixed(1);
  if (kind === "skyline") { let x = 0; while (x < 100) { const w = 2 + r() * 6, h = base - amp * (0.2 + r() * 0.8); p.push(`${X(x)},${Y(h)}`, `${X(Math.min(100, x + w))},${Y(h)}`); x += w; } }
  else if (kind === "trees") { for (let i = 0; i <= 50; i++) p.push(`${X(i * 2)},${Y(i % 2 ? base - amp * (0.55 + r() * 0.45) : base - amp * 0.12 * r())}`); }
  else if (kind === "dunes") { const a = r() * 6, b = r() * 6; for (let i = 0; i <= 40; i++) p.push(`${X(i * 2.5)},${Y(base - amp * (0.5 + 0.35 * Math.sin(i / 40 * Math.PI * 1.6 + a) + 0.15 * Math.sin(i / 40 * Math.PI * 4 + b)))}`); }
  else if (kind === "flat") p.push(`0,${Y(base)}`, `${W},${Y(base)}`);
  else { const n = 5 + Math.floor(r() * 4); for (let i = 0; i <= n; i++) { const x = i === 0 || i === n ? i / n * 100 : (i + (r() - 0.5) * 0.6) / n * 100; p.push(`${X(x)},${Y(base - amp * (i % 2 ? 0.6 + r() * 0.4 : r() * 0.35))}`); } }
  return `<polygon points="0,${H} ${p.join(" ")} ${W},${H}"/>`;
}
/** a landscape as a data: URL; poster 2:3 or backdrop 16:9 */
function art(key, seed, tall) {
  const [a, b, c, sun, sx, sy, sw, L] = PAL[key], W = tall ? 400 : 1600, H = tall ? 600 : 900, R = sw * W / 200;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`
    + `<rect width="${W}" height="${H}" fill="url(#g)"/><circle cx="${sx * W / 100}" cy="${sy * H / 100}" r="${R}" fill="${sun}"/>`
    + L.map((l, i) => `<g fill="${l[3]}">${ridge(l[0], seed * 7 + i + 1, l[1], l[2], W, H)}</g>`).join("") + `</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const day = d => new Date(Date.now() - d * 864e5).toISOString();
const STREAMS = {
  uhd: [{ Type: "Video", Codec: "hevc", Height: 2160, Width: 3840, VideoRangeType: "DOVIWithHDR10", DisplayTitle: "4K HEVC Dolby Vision" },
    { Type: "Audio", Language: "eng", Channels: 8, Profile: "Dolby TrueHD + Dolby Atmos", DisplayTitle: "English - Dolby TrueHD + Atmos 7.1 - Default", IsDefault: true },
    { Type: "Audio", Language: "nld", Channels: 2, DisplayTitle: "Nederlands - AAC - Stereo" },
    { Type: "Subtitle", Language: "nld", DisplayTitle: "Nederlands - SRT" }, { Type: "Subtitle", Language: "eng", DisplayTitle: "English - SRT" }, { Type: "Subtitle", Language: "ger", DisplayTitle: "Deutsch - PGSSUB" }],
  hd: [{ Type: "Video", Codec: "h264", Height: 1080, Width: 1920, VideoRangeType: "SDR", DisplayTitle: "1080p H264 SDR" },
    { Type: "Audio", Language: "eng", Channels: 6, DisplayTitle: "English - EAC3 - 5.1 - Default", IsDefault: true },
    { Type: "Subtitle", Language: "eng", DisplayTitle: "English - SRT" }],
};
/* the library: [id, name, type, year, genres, minutes, rating, critic, age, art, seed, added (days ago), extra] */
const RAW = [
  ["m1", "Meridian", "Movie", 2024, ["Science Fiction", "Thriller"], 138, 7.8, 86, "12", "meridian", 3, 3, { last: 2, desc: "A weather station on the edge of the polar sea picks up a signal that should not exist. When the storm cuts the station off from the mainland, its last two scientists have one night to work out who is sending it.", s: "uhd", fav: true }],
  ["m2", "Dust Road", "Movie", 2019, ["Western", "Drama"], 124, 7.1, 78, "16", "dust", 4, 1, { desc: "A bounty hunter and a freed prisoner ride west to find the one person they both lost.", s: "hd" }],
  ["m3", "Night Line", "Movie", 2022, ["Crime", "Thriller"], 112, 6.9, 71, "16", "night", 6, 2, { desc: "A night-shift dispatcher takes a call that leads straight back to her own block.", s: "hd" }],
  ["m4", "The Quiet Shore", "Movie", 2021, ["Drama"], 104, 7.4, 90, "12", "shore", 9, 6, { desc: "Two sisters return to their childhood beach house for one last summer before it is sold.", s: "hd" }],
  ["m5", "Summit", "Movie", 2020, ["Documentary"], 96, 8.1, 94, "AL", "summit", 11, 40, { played: true, desc: "Four climbers, one winter, the last unclimbed face of the north ridge.", s: "uhd" }],
  ["m6", "Red Harbour", "Movie", 2018, ["Action"], 118, 6.4, 55, "16", "harbour", 12, 60, { desc: "The harbour burns, and the only witness is a crane operator who saw too much.", s: "hd" }],
  ["m7", "Northwood", "Movie", 2023, ["Thriller", "Mystery"], 109, 7.0, 74, "16", "north", 13, 12, { last: 5, desc: "A forest ranger finds a cabin that is not on any map, with her own name on the door.", s: "hd" }],
  ["m8", "Glass Country", "Movie", 2022, ["Science Fiction", "Adventure"], 131, 7.2, 81, "12", "glass", 21, 90, { played: true, desc: "Under a frozen lake lies a city of glass, and it is waking up.", s: "uhd" }],
  ["s1", "Low Tide", "Series", 2023, ["Drama", "Mystery"], 48, 7.9, 88, "12", "tide", 14, 8, { desc: "A coastal town, a missing ferry and a tide table that keeps being rewritten.", seasons: 2, eps: 8, fav: true }],
  ["s2", "The Archive", "Series", 2024, ["Mystery", "Thriller"], 52, 8.0, 89, "16", "archive", 2, 5, { desc: "An archivist discovers that every file she restores changes something in the present.", seasons: 1, eps: 7 }],
];
const EP_NAMES = ["Slack Water", "The Undertow", "Spring Tide", "Ebb", "Moon Pull", "High Water Mark", "The Ferry", "Breakwater", "Second Copy", "Index", "Redacted", "Margins", "The Stacks", "Microfilm", "Provenance"];
let STATE = null;
function build() {
  const items = [], episodes = {};
  for (const [id, name, type, year, genres, min, rating, critic, age, key, seed, added, x] of RAW) {
    const it = { id, name, type, year, genres, runtime_minutes: min, community_rating: rating, rating, critic_rating: critic, official_rating: age, description: x.desc,
      poster_url: art(key, seed, true), backdrop_url: art(key, seed, false), jellyfin_url: `http://jellyfin.local:8096/web/index.html#!/details?id=${id}`,
      trailer_url: "https://example.org/trailer", is_played: !!x.played, is_favorite: !!x.fav, date_added: day(added), last_played_date: x.last ? day(x.last) : null,
      media_streams: STREAMS[x.s || "hd"], container: "mkv" };
    if (type === "Series") {
      const list = [];
      for (let s = 1; s <= x.seasons; s++) for (let e = 1; e <= x.eps; e++) list.push({ id: `${id}e${s}${e}`, name: EP_NAMES[(s * 3 + e + seed) % EP_NAMES.length], type: "Episode", series_name: name, series_id: id,
        season: s, episode: e, year, genres, runtime_minutes: min, description: `Episode ${e} of season ${s}.`, poster_url: art(key, seed * 3 + e, true), series_poster_url: it.poster_url,
        backdrop_url: art(key, seed * 5 + e + s, false), is_played: s < x.seasons || e < 5, is_favorite: false, date_added: day(added + (x.seasons - s) * 30 + (x.eps - e)), media_streams: STREAMS.hd, container: "mkv" });
      episodes[id] = list; it.unplayed_count = list.filter(e => !e.is_played).length;
    }
    items.push(it);
  }
  return { items, episodes };
}
const S = () => STATE || (STATE = build());
const allEpisodes = () => Object.values(S().episodes).flat();
const find = id => S().items.find(x => x.id === id) || allEpisodes().find(x => x.id === id);

/** the entities JellyHA, Radarr and Sonarr bring along */
export function addJellyfin(add, devices) {
  if (!LIB_ON) return;
  if (TWO) for (const n of [1, 2]) { devices["dev_jellyha" + n] = { id: "dev_jellyha" + n, area_id: null, name: "Jellyfin", primary_config_entry: "jf" + n, config_entries: ["jf" + n] };
    add("sensor.jellyfin_" + n + "_movies", null, "42", { friendly_name: "Jellyfin Movies" }, { reg: { platform: "jellyha" }, device: "dev_jellyha" + n }); }
  add("sensor.jellyha_last_library_update", null, new Date(Date.now() - 3600e3).toISOString(), { friendly_name: "JellyHA Last library update", device_class: "timestamp" }, { reg: { platform: "jellyha", translation_key: "last_library_update" } });
  add("media_player.jellyha_device_living_room_tv", "living_room", "idle", { friendly_name: "JellyHA Device Living room TV", supported_features: 152463 }, { reg: { platform: "jellyha" } });
  add("media_player.jellyha_device_bedroom_tv", "bedroom", "idle", { friendly_name: "JellyHA Device Bedroom TV", supported_features: 152463 }, { reg: { platform: "jellyha" } });
  add("calendar.radarr", null, "off", { friendly_name: "Radarr" }, { reg: { platform: "radarr" } });
  add("calendar.sonarr", null, "off", { friendly_name: "Sonarr" }, { reg: { platform: "sonarr" } });
}
/** JellyHA's websocket commands and actions with a response; undefined for anything else */
export function jellyWS(msg) {
  if (!LIB_ON) return undefined;
  const T = msg.type, second = msg.config_entry_id === "jf2", ok = v => new Promise(r => setTimeout(() => r(second && v.items ? { ...v, items: v.items.map(x => ({ ...x, is_played: false, is_favorite: false, last_played_date: null })) } : v), 120));
  if (T === "config_entries/get" && msg.domain === "jellyha" && TWO) return Promise.resolve([{ entry_id: "jf1", domain: "jellyha", title: "Jellyfin (Alex)" }, { entry_id: "jf2", domain: "jellyha", title: "Jellyfin (Sam)" }]);
  if (T === "jellyha/get_items") return ok({ items: S().items.map(x => ({ ...x })) });
  if (T === "jellyha/get_latest_items") { const ty = (msg.item_types || [])[0], list = ty === "Episode" ? allEpisodes() : S().items.filter(x => x.type === ty);
    return ok({ items: [...list].sort((a, b) => b.date_added.localeCompare(a.date_added)).slice(0, msg.limit || 12).map(x => ({ ...x })) }); }
  if (T === "jellyha/get_user_next_up") return ok({ items: Object.values(S().episodes).map(l => l.find(e => !e.is_played)).filter(Boolean).map(x => ({ ...x })) });
  if (T === "jellyha/get_item") { const x = find(msg.item_id); return ok({ item: x ? { ...x } : null }); }
  if (T === "jellyha/get_episodes") return ok({ items: (S().episodes[msg.series_id] || []).filter(e => msg.season == null || e.season === msg.season).map(x => ({ ...x })) });
  if (T === "call_service" && msg.domain === "jellyha" && msg.service === "get_recommendations") {
    const me = find(msg.service_data.item_id), g = new Set(me?.genres || []);
    return ok({ response: { items: S().items.filter(x => x.id !== me?.id && x.genres.some(v => g.has(v))).slice(0, msg.service_data.limit || 12).map(x => ({ ...x })) } });
  }
  return undefined;
}
/** mark_watched and update_favorite change the library, as JellyHA does on the server */
export function jellyService(domain, service, data) {
  if (!LIB_ON || domain !== "jellyha") return;
  const x = find(data.item_id); if (!x) return;
  if (service === "mark_watched") x.is_played = !!data.is_played;
  if (service === "update_favorite") x.is_favorite = !!data.is_favorite;
}
/** GET calendars/calendar.radarr|sonarr?start&end: what is coming */
export function jellyApi(method, path) {
  if (!LIB_ON) return undefined;
  const m = String(path).match(/^calendars\/(calendar\.(radarr|sonarr))/); if (!m) return undefined;
  const at = d => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
  const evs = m[2] === "radarr"
    ? [{ summary: "Meridian II", start: { date: at(8) }, release_type: "digitalRelease" }, { summary: "Glass Country: Thaw", start: { date: at(36) }, release_type: "inCinemas" }]
    : [{ summary: "The Archive - S01E08 - Accession", start: { date: at(2) } }, { summary: "Low Tide - S03E01 - Neap", start: { date: at(28) } }];
  return Promise.resolve(evs);
}

/* TMDB (src/integrations/tmdb.js), answered here under ?lib for any key except "bad": a hit for every title, details with a
   tagline, cast and director, and a season with stills, so the details page can be checked without an account */
if (LIB_ON) {
  const real = window.fetch.bind(window), hash = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
  const NAMES = ["Mara Vint", "Joss Calder", "Ines Holt", "Teo Brandt", "Lune Okafor", "Pim de Wit", "Sasha Rhee", "Noor Hadi", "Elio Varga", "Kit Moreau"];
  const json = (v, status = 200) => new Promise(r => setTimeout(() => r(new Response(JSON.stringify(v), { status, headers: { "Content-Type": "application/json" } })), 90));
  window.fetch = (url, opt) => {
    const u = typeof url === "string" ? new URL(url) : null;
    if (!u || u.host !== "api.themoviedb.org") return real(url, opt);
    if ((u.searchParams.get("api_key") || "") === "bad") return json({ status_message: "Invalid API key" }, 401);
    const path = u.pathname.replace(/^\/3/, ""), q = u.searchParams.get("query") || "";
    if (path === "/configuration") return json({ images: {} });
    let m = path.match(/^\/search\/(movie|tv)$/);
    if (m) { const own = S().items.find(x => x.name.toLowerCase() === q.toLowerCase().replace(/\s*\(\d{4}\)$/, ""));
      const tv = m[1] === "tv", fits = !own || (own.type === "Series") === tv;
      return json({ results: fits ? [{ id: hash(q) % 900000, [tv ? "name" : "title"]: q, [tv ? "first_air_date" : "release_date"]: `${own?.year || 2021}-05-01` }] : [] }); }
    m = path.match(/^\/tv\/(\d+)\/season\/(\d+)$/);
    if (m) return json({ episodes: Array.from({ length: 10 }, (_, i) => ({ episode_number: i + 1, name: EP_NAMES[(i + +m[2]) % EP_NAMES.length],
      overview: `What happens in episode ${i + 1}: the tide turns, a door opens and nobody is quite who they said they were.`, still_path: null, runtime: 44 + i % 5 })) });
    m = path.match(/^\/(movie|tv)\/(\d+)$/);
    if (m) { const id = +m[2], tv = m[1] === "tv", r = rng(id);
      return json({ id, [tv ? "name" : "title"]: "", tagline: "Some signals should never be answered.", overview: "From TMDB: a longer description of the story, filled in where the source has none.",
        genres: [{ name: tv ? "Drama" : "Thriller" }, { name: "Mystery" }], runtime: tv ? 0 : 112, episode_run_time: tv ? [48] : [], vote_average: 7.3, release_date: "2021-05-01", first_air_date: "2021-05-01",
        number_of_seasons: tv ? 2 : undefined, production_companies: [{ name: "Northlight Pictures" }], networks: [{ name: "Channel Nine" }], created_by: tv ? [{ name: "Ada Lind" }] : [],
        credits: { cast: NAMES.map((n, i) => ({ name: NAMES[(i + Math.floor(r() * 10)) % 10], character: ["Captain", "The keeper", "Dr. Wells", "Ana", "The stranger", "Officer Kade", "Lena", "Max"][i % 8], profile_path: null })),
          crew: tv ? [] : [{ job: "Director", department: "Directing", name: "Rhea Solberg" }, { job: "Screenplay", department: "Writing", name: "Tom Asher" }] },
        videos: { results: [{ site: "YouTube", type: "Trailer", official: true, key: "dQw4w9WgXcQ" }] },
        release_dates: { results: [{ iso_3166_1: "NL", release_dates: [{ certification: "12" }] }] }, content_ratings: { results: [{ iso_3166_1: "NL", rating: "12" }] } }); }
    return json({}, 404);
  };
}
