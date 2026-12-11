// A photo library for the dev page (with ?lib, like mock-jellyfin.js): an "Immich" media source with albums of drawn
// landscapes in different shapes, each photo with the details a real one carries (date, place, camera, keywords, stars),
// written straight into the panel's metadata store so nothing has to be read from a file. One album is dated this day
// three years ago, for "On this day". Also a Chromecast TV to show a photo on.
import { LIB_ON, PAL, ridge } from "./mock-jellyfin.js";

const MORE = {
  garda: ["#7fb7e6", "#b9d9f0", "#e8f1f6", "#ffffff", 70, 22, 9, [["peaks", 62, 30, "#6d8db0"], ["flat", 60, 0, "#3b7bb0"], ["dunes", 100, 16, "#2c4636"]]],
  beach: ["#9fd6f2", "#d6eef8", "#f6efdf", "#fffdf2", 22, 24, 10, [["peaks", 58, 8, "#8db5cc"], ["flat", 58, 0, "#3a9fc8"], ["dunes", 100, 22, "#ecd6aa"]]],
  autumn: ["#f6dcb4", "#eab98b", "#d48f63", "#fff6e2", 30, 26, 11, [["trees", 70, 24, "#cf7c34"], ["trees", 84, 28, "#9b4b22"], ["trees", 100, 30, "#552814"]]],
  meadow: ["#a9d8f2", "#cfeaf6", "#dff1f8", "#fffdf0", 64, 26, 9, [["dunes", 70, 16, "#9ccf6b"], ["dunes", 84, 18, "#6aa84f"], ["dunes", 100, 18, "#3f7d3a"]]],
};
const pal = k => MORE[k] || PAL[{ dusk: "shore", city: "night", forest: "north", snow: "summit" }[k] || k];
/** a landscape w × h as a data: URL */
function scene(key, seed, w, h) {
  const [a, b, c, sun, sx, sy, sw, L] = pal(key), R = sw * Math.min(w, h * 1.6) / 200;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs>`
    + `<rect width="${w}" height="${h}" fill="url(#g)"/><circle cx="${((sx + seed * 7) % 80 + 10) * w / 100}" cy="${sy * h / 100}" r="${R}" fill="${sun}"/>`
    + L.map((l, i) => `<g fill="${l[3]}">${ridge(l[0], seed * 7 + i + 1, l[1], l[2], w, h)}</g>`).join("") + `</svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}

const SHAPES = [[3, 2], [2, 3], [4, 3], [16, 9], [1, 1], [3, 4], [3, 2], [16, 9]];
const CAMS = [["FUJIFILM", "X-T5", "XF23mmF1.4 R LM WR", 23], ["Apple", "iPhone 15 Pro", "iPhone 15 Pro back triple camera 6.765mm f/1.78", 24], ["SONY", "ILCE-7M4", "FE 24-70mm F2.8 GM II", 35]];
const Y = new Date().getFullYear(), at = (y, m, d, h = 12, mi = 0) => new Date(y, m - 1, d, h, mi).toISOString();
const today = new Date();
/* the albums: [title, palettes, count, first date, days between photos, place, keywords] */
const ALBUMS = [
  ["Lake Garda", ["garda", "dusk", "garda", "meadow"], 9, () => at(Y - 3, today.getMonth() + 1, today.getDate(), 9, 10), .05, ["Riva del Garda", "Italy", 45.885, 10.841], ["lake", "mountains", "holiday"]],
  ["Family " + (Y - 1), ["meadow", "autumn", "forest", "city"], 18, () => at(Y - 1, 10, 4), 3, ["Utrecht", "Netherlands", 52.09, 5.12], ["family", "home"]],
  ["Italy " + (Y - 2), ["garda", "dusk", "city"], 14, () => at(Y - 2, 9, 8), .6, ["Verona", "Italy", 45.438, 10.993], ["holiday", "city", "evening"]],
  ["Winter in the Alps", ["snow", "summit", "forest"], 10, () => at(Y - 1, 2, 10), .7, ["Zermatt", "Switzerland", 46.02, 7.749], ["snow", "mountains"]],
  ["Beach days", ["beach", "dusk", "tide"], 12, () => at(Y - 1, 7, 14), 2, ["Domburg", "Netherlands", 51.565, 3.497], ["beach", "summer"]],
  ["Our garden", ["autumn", "meadow", "forest"], 8, () => at(Y, 11, 2), 4, ["Utrecht", "Netherlands", 52.09, 5.12], ["garden"]],
];
const SRC = "media-source://immich", AL = i => `${SRC}/album/${i}`;
const PHOTOS = ALBUMS.map(([title, pals, n, first, gap, [city, country, lat, lon], kws], i) => Array.from({ length: n }, (_, k) => {
  const seed = i * 31 + k * 7 + 3, [sw, sh] = SHAPES[(i + k * 3) % SHAPES.length], key = pals[k % pals.length], cam = CAMS[(i + k) % CAMS.length];
  const id = `${AL(i)}/${k}`, file = `IMG_${4100 + i * 100 + k}.jpg`;
  const date = new Date(Date.parse(first()) + k * gap * 864e5 + (k % 4) * 3600e3).toISOString();
  return { id, file, thumb: scene(key, seed, sw * 60, sh * 60), full: scene(key, seed, sw * 300, sh * 300),
    meta: { date, make: cam[0], model: cam[1], lens: cam[2], f: [1.8, 2.8, 4, 5.6, 8][(seed) % 5], exp: [1 / 500, 1 / 250, 1 / 125, 1 / 60, 1 / 1000][k % 5], iso: [100, 160, 200, 400, 800][(k + i) % 5], mm: cam[3],
      city, country, lat: lat + (k % 3) * .004, lon: lon + (k % 2) * .004, keywords: kws.slice(0, 1 + (k % kws.length)), ...(k % 3 === 0 ? { rating: 3 + (k % 3) } : {}), ...(k === 0 ? { title: title } : {}) } };
}));

/* the details, straight into the panel's metadata store (photolib.js reads it when it loads, after this module) */
if (LIB_ON) try {
  const KEY = "hcn:phMeta", cur = JSON.parse(localStorage.getItem(KEY) || "{}");
  for (const x of PHOTOS.flat()) cur[x.id] = x.meta;
  localStorage.setItem(KEY, JSON.stringify(cur));
} catch {}

/** the Chromecast to show a photo on */
export function addPhotos(add) {
  if (!LIB_ON) return;
  add("media_player.living_room_tv", "living_room", "off", { friendly_name: "Living room TV", supported_features: 21437 }, { reg: { platform: "cast" } });
}
const item = x => ({ title: x.file, media_class: "image", media_content_type: "image/jpeg", media_content_id: x.id, can_play: true, can_expand: false, thumbnail: x.thumb });
/** browse and resolve for the Immich source; the top of all sources gets it added. undefined: not ours */
export function photoWS(msg, base) {
  if (!LIB_ON || msg._base || (msg.type !== "media_source/browse_media" && msg.type !== "media_source/resolve_media")) return undefined;
  const id = String(msg.media_content_id || ""), ok = v => new Promise(r => setTimeout(() => r(v), 80));
  if (id === "media-source://" && msg.type === "media_source/browse_media") return base().then(r => ({ ...r, children: [...r.children, { title: "Immich", media_class: "app", media_content_id: SRC, can_expand: true }] }));
  if (!id.startsWith(SRC)) return undefined;
  if (msg.type === "media_source/resolve_media") { const x = PHOTOS.flat().find(y => y.id === id); return ok({ url: x ? x.full : "", mime_type: "image/svg+xml" }); }
  if (id === SRC) return ok({ title: "Immich", media_content_id: SRC, can_expand: true, children: ALBUMS.map(([title], i) => ({ title, media_class: "album", media_content_type: "", media_content_id: AL(i), can_play: false, can_expand: true, thumbnail: PHOTOS[i][0].thumb })) });
  const i = +(id.match(/\/album\/(\d+)$/) || [])[1];
  return ok({ title: ALBUMS[i]?.[0] || "", media_content_id: id, can_expand: true, children: (PHOTOS[i] || []).map(item) });
}
