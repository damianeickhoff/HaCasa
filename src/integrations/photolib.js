// The photo collection: pictures from Home Assistant's media sources as a page of its own (in the room bar or under
// More), a home tile and a slideshow (also on the idle screen). Laid out like the media library: the picked photo as the
// page background, the folder as the big title, its subfolders and photos as cards in the strip.
// Everything goes through Home Assistant, no own connection:
//  · media_source/browse_media on the sources that hold pictures: the media folder ("My media", /media), Immich, Synology
//    Photos, Google Photos. Folders and albums open like a folder tree, back goes one step up
//  · media_source/resolve_media gives each picture an address signed by Home Assistant (loads on an https HA too); thumbnails
//    the source has (Immich, Synology) are signed with auth/sign_path. The media folder has none: there the photo itself is used,
//    loaded lazily, and at most CAP cards are drawn
import { html, nothing, LitElement, css } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";
import { t, tn, locale, timeOpts } from "../i18n.js";
import { pressDir, ico } from "../cards.js";
import { parseMeta, km } from "./photometa.js";
import { phoRoom, phoBg, phpStyles } from "./phpage.js";

/** sources that hold pictures (the domain in media-source://<domain>); cameras, TTS, radio and video libraries are left out */
const SOURCES = ["media_source", "immich", "synology_dsm", "google_photos"];
const CAP = 120, TTL = 15 * 60000;
/** addresses are signed for 24 h (resolve, sign_path): sign again after half of that, so a tablet that is never reloaded keeps its pictures */
const RESIGN = 12 * 3600e3;
const PH = { roots: null, rootsAt: 0, rootsBusy: false, nodes: new Map(), busy: new Set(), url: new Map(), urlBusy: new Set(), sig: new Map(), signed: new Map(), all: new Map(), redraw: null };

const isPhoto = c => c.media_class === "image" || /^image\//.test(c.media_content_type || "");
const isFolder = c => c.can_expand && !isPhoto(c);
/** "_A644286.jpg" → "_A644286", "summer_2024-beach.jpeg" → "summer 2024-beach" */
export const photoName = v => String(v || "").replace(/\.(jpe?g|png|webp|gif|heic|avif|bmp|tiff?)$/i, "").replace(/_+/g, " ").trim() || String(v || "");
const stale = k => Date.now() - (PH.signed.get(k) || 0) > RESIGN;
/** a signing that failed (Home Assistant restarting, offline) is tried again after RETRY, not after RESIGN */
const RETRY = 60e3;
const failed = k => PH.signed.set(k, Date.now() - RESIGN + RETRY);
const later = p => { if (PH.redraw) return; PH.redraw = setTimeout(() => { PH.redraw = null; p._phCache = null; p.requestUpdate(); }, 60); };
const browse = (p, id) => p.hass.callWS({ type: "media_source/browse_media", media_content_id: id });
/** a photo at the top of the media folder comes back as …/local/./photo.png, and Home Assistant signs that path with the
 *  "/./" in it. A browser drops "/./" from an address before asking for it, so the signature no longer fits: every load is
 *  refused and, with ip_ban on, the device gets banned (403 for everything). Without the "/./" it is the same photo */
export const cleanId = id => typeof id === "string" ? id.replace(/\/\.(?=\/)/g, "") : id;
const resolve = (p, id) => p.hass.callWS({ type: "media_source/resolve_media", media_content_id: cleanId(id), expires: 86400 });

/* Immich, through Home Assistant's Immich integration (media-source://immich/<instance>): per instance the collections
   albums, favorites, people and tags, each id "<instance>|<collection>|<id>|<asset>|<file>|<mime>". The same photo has another
   id in every collection it is in, so it gets one key (immich:<instance>|<asset>) for its details and to be counted once */
export const IMM = "media-source://immich/";
export const immColl = id => { const m = String(id || "").startsWith(IMM) && id.slice(IMM.length).split("|"); return m && m.length === 2 ? m[1] : m && m.length === 3 && m[1] === "favorites" ? "favorites" : null; };
const keyOf = id => { const m = String(id).startsWith(IMM) && id.slice(IMM.length).split("|"); return m && m.length > 3 ? `immich:${m[0]}|${m[3]}` : id; };
/** a browsed folder as { id, title, folders, photos } */
const asNode = (r, id) => ({ id, title: r?.title || "", folders: (r?.children || []).filter(isFolder).map(c => ({ id: c.media_content_id, title: c.title, thumb: c.thumbnail || null })),
  photos: (r?.children || []).filter(isPhoto).map(c => ({ id: cleanId(c.media_content_id), key: keyOf(cleanId(c.media_content_id)), title: c.title, thumb: c.thumbnail || null })) });
/** a folder, browsed in the background the first time (and again after TTL); null until it has arrived */
function node(p, id) {
  const n = PH.nodes.get(id);
  if ((!n || Date.now() - n.at > TTL) && !PH.busy.has(id)) {
    PH.busy.add(id);
    browse(p, id).then(r => PH.nodes.set(id, { at: Date.now(), v: asNode(r, id) }), () => PH.nodes.set(id, { at: Date.now(), v: asNode(null, id), err: true }))
      .finally(() => { PH.busy.delete(id); later(p); });
  }
  return n?.v || null;
}
/** for the photo picker (photopick.js): a folder, a photo's thumbnail, and forgetting a folder after an upload */
export const photoNode = (p, id) => node(p, id);
export const photoThumb = (p, x) => thumbUrl(p, x);
export const photoDrop = id => { PH.nodes.delete(id); };
/** the picture sources there are, each browsed once: [{ id, title }]; only those with something in them */
export function roots(p) {
  if (!PH.rootsBusy && (!PH.roots || Date.now() - PH.rootsAt > TTL)) {
    PH.rootsBusy = true; PH.rootsAt = Date.now();
    browse(p, "media-source://").then(async r => {
      const list = (r?.children || []).filter(c => SOURCES.includes(String(c.media_content_id).replace(/^media-source:\/\//, "").split("/")[0]));
      const full = await Promise.all(list.map(c => browse(p, c.media_content_id).then(x => { const v = asNode(x, c.media_content_id); PH.nodes.set(c.media_content_id, { at: Date.now(), v }); return { id: c.media_content_id, title: c.title, v }; }).catch(() => null)));
      // Immich with one instance (the usual): its collections are the source's top, not a list with one name in it
      for (const x of full) if (x?.id === IMM.slice(0, -1) && x.v.folders.length === 1 && !x.v.photos.length) {
        const inst = x.v.folders[0], v = asNode(await browse(p, inst.id).catch(() => null), inst.id);
        PH.nodes.set(inst.id, { at: Date.now(), v }); x.id = inst.id; x.v = v; x.title = inst.title || x.title; }
      PH.roots = full.filter(x => x && (x.v.folders.length || x.v.photos.length)).map(x => ({ id: x.id, title: x.title === "My media" ? t("Mijn media") : x.title }));
    }).catch(() => { PH.roots = PH.roots || []; }).finally(() => { PH.rootsBusy = false; later(p); });
  }
  return PH.roots;
}
export const phoReady = p => p.config.photos?.off !== true && !!p.hass && (roots(p)?.length || 0) > 0;

/** the address of a picture to show: signed by Home Assistant; "" until it is known */
export function photoUrl(p, id) {
  const old = PH.url.get(id);   // while it is signed again, the old address (still valid for hours) stays
  if (PH.url.has(id) && !stale("u" + id)) return old;
  if (!PH.urlBusy.has(id)) { PH.urlBusy.add(id);
    resolve(p, id).then(r => { PH.url.set(id, r?.url || old || ""); if (r?.url) PH.signed.set("u" + id, Date.now()); else failed("u" + id); }).catch(() => { if (!old) PH.url.set(id, ""); failed("u" + id); })
      .finally(() => { PH.urlBusy.delete(id); later(p); }); }
  return old || "";
}
/** a card's picture: the source's thumbnail (signed when it is a Home Assistant path), else the photo itself */
export function thumbUrl(p, x) {
  const th = x.thumb;
  if (!th) return photoUrl(p, x.id);
  if (!th.startsWith("/") || /authSig=/.test(th)) return th;
  const old = PH.sig.get(th);
  if (PH.sig.has(th) && !stale("s" + th)) return old;
  PH.sig.set(th, old || ""); PH.signed.set("s" + th, Date.now());   // one request at a time: the time is set at once
  p.hass.callWS({ type: "auth/sign_path", path: th, expires: 86400 }).then(r => { PH.sig.set(th, r?.path || old || ""); if (!r?.path) failed("s" + th); }).catch(() => failed("s" + th)).finally(() => later(p));
  return old || "";
}
/** every photo in a folder and its subfolders (breadth first, at most `max`), for the slideshow and the tile; fills in while
 *  the folders arrive. id null = all sources */
export function photosIn(p, id, max = 400) {
  const key = id || "*", c = PH.all.get(key);
  if (c && c.done && Date.now() - c.at < TTL) return c.list;
  const start = id ? [id] : (roots(p) || []).map(r => r.id), list = [], seen = new Set(), had = new Set(), queue = [...start];
  let done = true;
  while (queue.length && list.length < max) {
    const f = queue.shift(); if (seen.has(f)) continue; seen.add(f);
    const n = node(p, f); if (!n) { done = false; continue; }
    for (const x of n.photos) if (!had.has(x.key || x.id)) { had.add(x.key || x.id); list.push(x); }
    // Immich's people and tags hold the same photos as its albums again: only when one is opened itself
    queue.push(...n.folders.filter(x => !["people", "tags"].includes(immColl(x.id))).slice(0, 40).map(x => x.id));
  }
  PH.all.set(key, { at: Date.now(), done: done && (!!id || !!PH.roots), list: list.slice(0, max) });
  return list.slice(0, max);
}

/* where the page is: p._ph = { path: [folder ids from the top], sel: photo id }, kept for the browser session */
const SKEY = "hcn:phState";
export function st(p) { if (!p._ph) { try { p._ph = JSON.parse(sessionStorage.getItem(SKEY) || "null"); } catch {} p._ph = p._ph || { path: [], sel: null }; } return p._ph; }
export function set(p, v) { p._ph = { ...st(p), ...v }; try { sessionStorage.setItem(SKEY, JSON.stringify(p._ph)); } catch {} p.requestUpdate(); }
/** the folder the page shows: with one source its top, with more a list of the sources */
export function here(p) {
  const s = st(p), rs = roots(p) || [], id = s.path[s.path.length - 1];
  if (id) return { node: node(p, id), depth: s.path.length };
  if (rs.length === 1) return { node: node(p, rs[0].id), depth: 0, top: rs[0] };
  return { node: { id: null, title: t("Foto's"), folders: rs.map(r => ({ id: r.id, title: r.title, thumb: null })), photos: [] }, depth: 0 };
}

/** the slideshow over everything (p._slides = { items, i }); closed with a tap in the middle, Escape or the cross */
/** paused: one photo to look at (the full-screen button), the slideshow starts with Space or the play button */
export function openSlides(p, items, i = 0, paused = false) { if (items?.length) { p._slides = { items, i, paused }; p.requestUpdate(); } }
export function slidesLayer(p) {
  const s = p._slides; if (!s) return nothing;
  const close = () => { p._slides = null; p.requestUpdate(); };
  return html`<hcn-slides class="phshow" .hass=${p.hass} .items=${s.items} .start=${s.i} ?paused=${!!s.paused} .interval=${+(p.config.photos?.interval || 0) || 8} ?still=${!!p.config.perfMode || !!p.config.noMotion} @close=${close}></hcn-slides>`;
}

/* what each photo says about itself (photometa.js), read in the background, four at a time, and kept in localStorage
   (at most MMAX photos, the oldest dropped first); a photo without any metadata is kept as {} so it is not read again */
const MKEY = "hcn:phMeta", MMAX = 3000;
export const META = (() => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(MKEY) || "{}"))); } catch { return new Map(); } })();
const MQ = { queue: [], queued: new Set(), running: 0, saveT: null };
export const metaOn = p => p.config.photos?.meta !== false;
function saveMeta() { clearTimeout(MQ.saveT); MQ.saveT = setTimeout(() => { while (META.size > MMAX) META.delete(META.keys().next().value);
  try { localStorage.setItem(MKEY, JSON.stringify(Object.fromEntries(META))); } catch { } }, 2000); }
async function readMeta(p, id) {
  let u = stale("u" + id) ? "" : PH.url.get(id);
  if (!u) { u = (await resolve(p, id).catch(() => null))?.url || ""; if (u) { PH.url.set(id, u); PH.signed.set("u" + id, Date.now()); } }
  if (!u || (u.startsWith("data:") && !u.startsWith("data:image/jpeg"))) return {};
  const r = await fetch(u, { headers: { Range: "bytes=0-131071" } });
  if (!r.ok) return {};
  const buf = await r.arrayBuffer();
  const m = parseMeta(buf.byteLength > 131072 ? buf.slice(0, 131072) : buf);
  for (const k of ["f", "mm", "lat", "lon"]) if (typeof m[k] === "number") m[k] = Math.round(m[k] * 1e5) / 1e5;
  return m;
}
function pump(p) {
  while (MQ.running < 4 && MQ.queue.length) {
    const [id, key] = MQ.queue.shift(); MQ.running++;
    readMeta(p, id).catch(() => ({})).then(m => { META.delete(key); META.set(key, m); saveMeta(); later(p); })
      .finally(() => { MQ.running--; MQ.queued.delete(key); pump(p); });
  }
}
/** a photo's metadata, or undefined while it is being read (null when reading is turned off) */
export function photoMeta(p, x) {
  if (!metaOn(p)) return null;
  const k = x.key || x.id, m = META.get(k); if (m) return m;
  if (!MQ.queued.has(k)) { MQ.queued.add(k); MQ.queue.push([x.id, k]); pump(p); }
  return undefined;
}
export const dateOf = m => m?.date ? new Date(m.date) : null;
const fmtDate = m => { const d = dateOf(m); return d && !isNaN(d) ? d.toLocaleDateString(locale(), { day: "numeric", month: "long", year: "numeric" }) : ""; };
export const camera = m => { if (!m?.model) return m?.make || ""; const mk = String(m.make || "").split(" ")[0]; return mk && !m.model.toLowerCase().startsWith(mk.toLowerCase()) ? `${cap(mk)} ${m.model}` : m.model; };
const cap = v => v.length > 3 && v === v.toUpperCase() ? v[0] + v.slice(1).toLowerCase() : v;
export const shutter = e => e >= 1 ? `${Math.round(e * 10) / 10} s` : `1/${Math.round(1 / e)} s`;
export const place = m => [m?.city, m?.country].filter(Boolean).join(", ");
/** "734 km von zu Hause" from the home zone; null without a position */
export function fromHome(p, m) {
  const z = p.hass.states["zone.home"]?.attributes; if (m?.lat == null || !z?.latitude) return "";
  const d = km(z.latitude, z.longitude, m.lat, m.lon);
  return d < 1 ? t("thuis") : t("{n} km van huis", { n: d < 10 ? d.toFixed(1).replace(".", locale().startsWith("en") ? "." : ",") : Math.round(d).toLocaleString(locale()) });
}
/** a short line for the slideshow and the cards: date · place */
export const metaLine = m => [fmtDate(m), place(m)].filter(Boolean).join(" · ");

/* the filters (kept in the page state, cleared when another folder opens): year, keyword, place, at least n stars */
export const passes = (f, m) => (!f.year || String(dateOf(m)?.getFullYear()) === f.year) && (!f.kw || (m?.keywords || []).includes(f.kw))
  && (!f.place || place(m) === f.place) && (!f.stars || (m?.rating || 0) >= +f.stars);
/** a select over a pill, like the genre in the Mediatheek */
export const pick = (icon, label, val, opts, onSet, all) => html`<label class=${classMap({ mlgen: true, on: !!val })}><ha-icon icon=${icon}></ha-icon><span>${val ? (opts.find(o => o[0] === val)?.[1] || val) : label}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
  <select @change=${e => onSet(e.target.value || null)}><option value="" ?selected=${!val}>${all}</option>${opts.map(([v, l, n]) => html`<option value=${v} ?selected=${v === val}>${l}${n ? ` (${n})` : ""}</option>`)}</select></label>`;
export const counted = vals => { const c = new Map(); for (const v of vals) if (v) c.set(v, (c.get(v) || 0) + 1); return c; };

/* the photos for the idle screen and the tile (Settings → Media → Photos): the chosen folders with their subfolders (none = all
   sources; the older single `folder` still counts), and with a star or keyword filter only the photos whose details say so.
   Those are read in the background, so the list grows while they arrive; the same list (same object) comes back while
   nothing changed, so a running slideshow is not restarted */
const CH = { sig: "", list: [] };
export function chosen(p, max = 400) {
  const ph = p.config.photos || {}, ids = ph.folders?.length ? ph.folders : ph.folder ? [ph.folder] : [null];
  const seen = new Set(); let list = [];
  for (const id of ids) for (const x of photosIn(p, id, max)) if (!seen.has(x.key || x.id)) { seen.add(x.key || x.id); list.push(x); }
  const stars = +ph.stars || 0, kw = String(ph.keyword || "").trim().toLowerCase();
  if ((stars || kw) && metaOn(p)) list = list.filter(x => { const m = photoMeta(p, x);
    return !!m && (!stars || (m.rating || 0) >= stars) && (!kw || (m.keywords || []).some(k => String(k).toLowerCase() === kw)); });
  list = list.slice(0, max);
  const sig = max + ":" + list.map(x => x.id).join("|");
  if (sig !== CH.sig) { CH.sig = sig; CH.list = list; }
  return CH.list;
}
/** the keywords the photos read so far carry, most common first (for the settings) */
export function phoKeywords() { return [...counted([...META.values()].flatMap(m => m?.keywords || [])).entries()].sort((a, b) => b[1] - a[1]).slice(0, 60).map(e => e[0]); }

/** home tile: a photo from the chosen photos (Settings → Media → Photos), another one every 12 s, faded in over the card */
export function phoCard(p) {
  const list = chosen(p, 200); if (!list.length) return null;
  const k = Math.floor(Date.now() / 12000), x = list[(k * 7919) % list.length], img = photoUrl(p, x.id);
  return html`<div class=${classMap({ card: true, mlib: true, phtile: true, solid: !!img })} ${pressDir(p, { tap: () => p.goPath("__fotos__") })}>
    ${img ? html`<div class="mlbg" style=${`background-image:url("${img}")`}></div>` : nothing}
    <div class="i">${ico("mdi:image-multiple-outline")}</div>
    <div class="c">${tn(list.length, "{n} foto", "{n} foto's")}</div>
    <div class="n">${t("Foto's")}</div>
    <div class="s">${photoName(x.title)}</div>
  </div>`;
}

/** the folders to pick from in the settings (what has been browsed so far, two levels deep): [{ id, name }] */
export function phoFolders(p) {
  const out = [], walk = (id, pre, d) => { const n = node(p, id); if (!n || d > 2) return; for (const f of n.folders.slice(0, 60)) { out.push({ id: f.id, name: pre + f.title }); walk(f.id, pre + f.title + " / ", d + 1); } };
  for (const r of roots(p) || []) { out.push({ id: r.id, name: r.title }); walk(r.id, r.title + " / ", 1); }
  return out;
}

/** the slideshow: two layers that cross-fade, each photo whole (contain) over a blurred copy of itself that fills the screen, a
 *  slow zoom while it stands. The next photo is resolved and decoded before the switch, so it never paints in half-loaded.
 *  Tap left / right (or the arrow keys) for back / next, in the middle (or Escape) to close, Space pauses. `passive`: no
 *  controls (the idle screen handles the touch); `shuffle`: a random order; `still`: no zoom and no blur (slow tablets) */
/** a small, already blurred copy of a photo for the backdrop: drawn once into a tiny canvas, so the screen-filling blur costs
 *  nothing while the photos cross-fade (a CSS blur over the full-size photo made the fades stutter). null when the picture is
 *  from another site (the canvas could not be read): then the CSS blur stands in */
function soft(im) {
  try { const w = 48, h = Math.max(1, Math.round(w * im.naturalHeight / Math.max(1, im.naturalWidth))), c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.filter = "blur(2px) saturate(1.2)"; g.drawImage(im, -2, -2, w + 4, h + 4); return c.toDataURL("image/jpeg", .7); } catch { return null; }
}
class Slides extends LitElement {
  static properties = { hass: { attribute: false }, items: { attribute: false }, caption: { attribute: false }, start: { type: Number }, interval: { type: Number }, shuffle: { type: Boolean }, passive: { type: Boolean }, still: { type: Boolean }, paused: { type: Boolean }, _a: { state: true }, _b: { state: true }, _top: { state: true }, _paused: { state: true } };
  constructor() { super(); this._top = "a"; this._urls = new Map(); this._key = e => this.onKey(e); }
  connectedCallback() { super.connectedCallback(); window.addEventListener("keydown", this._key); this._i = -1; this._order = null; this._paused = !!this.paused; this.go(0); }
  disconnectedCallback() { super.disconnectedCallback(); window.removeEventListener("keydown", this._key); clearTimeout(this._t); this._seq = (this._seq || 0) + 1; }   // a photo still loading must not schedule the next one
  order() { if (!this._order || this._order.length !== this.items.length) { const n = this.items.length, o = [...Array(n).keys()];
      if (this.shuffle) for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
      const s = o.indexOf((this.start || 0) % Math.max(1, n)); this._order = [...o.slice(s), ...o.slice(0, s)]; }
    return this._order; }
  async url(x) {
    const c = this._urls.get(x.id); if (c && Date.now() - c.at < RESIGN) return c.u;   // signed for 24 h: a slideshow left running signs again
    const u = (await resolve(this, x.id).catch(() => null))?.url || "";
    if (u) this._urls.set(x.id, { u, at: Date.now() }); return u;   // one that failed is asked for again the next time round
  }
  /** show the photo `step` places on (0 = the first), skipping ones that do not load */
  async go(step) {
    clearTimeout(this._t); const n = this.items?.length || 0; if (!n) return;
    const o = this.order(), me = this._seq = (this._seq || 0) + 1, dir = step < 0 ? -1 : 1;
    let at = (this._i < 0 ? 0 : this._i) + step;
    for (let tries = 0; tries < Math.min(n, 5); tries++, at += dir) {
      const i = (at % n + n) % n;
      const x = this.items[o[i]], u = await this.url(x); if (me !== this._seq) return;
      const im = u ? await new Promise(res => { const m = new Image(); m.onload = () => (m.decode ? m.decode() : Promise.resolve()).then(() => res(m), () => res(m)); m.onerror = () => res(null); m.src = u; }) : null;
      if (im) {
        if (me !== this._seq) return;
        this._i = i; const v = { u, x, z: Math.random(), bg: soft(im), k: me };
        if (this._top === "a") { this._b = v; this._top = "b"; } else { this._a = v; this._top = "a"; }
        break;
      }
    }
    this.schedule();
  }
  schedule() { clearTimeout(this._t); if (this.isConnected && !this._paused) this._t = setTimeout(() => this.go(1), Math.max(3, this.interval || 8) * 1000); }
  onKey(e) { if (this.passive) return;
    if (e.key === "ArrowRight") this.go(1); else if (e.key === "ArrowLeft") this.go(-1); else if (e.key === "Escape") this.close();
    else if (e.key === " ") { e.preventDefault(); this._paused = !this._paused; this.schedule(); } }
  close() { this.dispatchEvent(new CustomEvent("close")); }
  tap(e) { if (this.passive) return; e.stopPropagation(); const r = this.getBoundingClientRect(), f = (e.clientX - r.left) / r.width;
    if (f < .25) this.go(-1); else if (f > .75) this.go(1); else this.close(); }
  /* each photo gets its own elements (keyed), so its slow zoom starts with it and goes on while it fades out, instead of
     jumping back; the zoom lasts the whole time the photo is on screen */
  layer(v, on) { if (!v) return nothing; const dur = Math.max(3, this.interval || 8) + 4;
    return keyed(v.k, html`<div class=${classMap({ l: true, on })}><div class=${classMap({ blur: true, css: !v.bg })} style=${`background-image:url("${v.bg || v.u}")`}></div>
      <img src=${v.u} alt="" style=${`transform-origin:${Math.round(v.z * 100)}% ${Math.round((1 - v.z) * 100)}%;animation-duration:${dur}s`}></div>`); }
  render() {
    const cur = this._top === "a" ? this._a : this._b, n = this.items?.length || 0;
    return html`<div class=${classMap({ wrap: true, still: !!this.still })} @click=${e => this.tap(e)}>
      ${this.layer(this._a, this._top === "a")}${this.layer(this._b, this._top === "b")}
      ${cur && !this.passive ? html`<div class="cap"><b>${cur.x.name || photoName(cur.x.title)}</b>${cur.x.sub ? html`<span class="sub">${cur.x.sub}</span>` : nothing}<span>${(this._i + 1)} / ${n}${this._paused ? " · " + t("gepauzeerd") : ""}</span></div>
        <button class="pp" title=${this._paused ? t("Afspelen") : t("Pauze")} @click=${e => { e.stopPropagation(); this._paused = !this._paused; this._paused ? clearTimeout(this._t) : this.go(1); }}>${this._paused ? "▶" : "❚❚"}</button>
        <button class="x" title=${t("Sluiten")} @click=${e => { e.stopPropagation(); this.close(); }}>✕</button>` : nothing}
      ${cur && this.passive && this.caption?.(cur.x) ? html`<div class="cap big"><b>${this.caption(cur.x)}</b></div>` : nothing}
    </div>`;
  }
  static styles = css`
    :host{position:absolute;inset:0;display:block;background:#000;overflow:hidden;user-select:none;-webkit-user-select:none}   /* literal: full-screen photo viewer over the photo */
    .wrap{position:absolute;inset:0;cursor:pointer}
    .l{position:absolute;inset:0;opacity:0;transition:opacity 2.4s cubic-bezier(.4,0,.2,1);will-change:opacity}
    .l.on{opacity:1}
    .blur{position:absolute;inset:0;background:center/cover no-repeat}
    .blur::after{content:"";position:absolute;inset:0;background:rgba(0,0,0,.45)}   /* literal: full-screen photo viewer over the photo */
    .blur.css{inset:-40px;filter:blur(30px) brightness(.55)}
    img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
    img{animation:kz 12s linear both;will-change:transform}
    .still .blur.css{filter:brightness(.4)} .still img{animation:none}
    @keyframes kz{from{transform:scale(1)}to{transform:scale(1.08)}}
    .cap{position:absolute;left:24px;bottom:22px;display:flex;flex-direction:column;gap:3px;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.7);pointer-events:none;font-family:inherit}   /* literal: full-screen photo viewer over the photo */
    .cap b{font-size:15px;font-weight:600} .cap.big{left:48px;bottom:40px} .cap.big b{font-size:20px;font-weight:600} .cap span{font-size:11px;letter-spacing:1px;opacity:.7} .cap span.sub{font-size:13px;letter-spacing:0;opacity:.85}
    .pp{position:absolute;top:calc(14px + env(safe-area-inset-top, 0px));right:calc(62px + env(safe-area-inset-right, 0px));width:40px;height:40px;border:0;border-radius:50%;background:rgba(0,0,0,.35);color:#fff;font-size:13px;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}   /* literal: full-screen photo viewer over the photo */
    .x{position:absolute;top:calc(14px + env(safe-area-inset-top, 0px));right:calc(14px + env(safe-area-inset-right, 0px));width:40px;height:40px;border:0;border-radius:50%;background:rgba(0,0,0,.35);color:#fff;font-size:16px;cursor:pointer;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}   /* literal: full-screen photo viewer over the photo */
  `;
}
if (!customElements.get("hcn-slides")) customElements.define("hcn-slides", Slides);

export const phoStyles = `
  hcn-slides.phshow{position:fixed;inset:0;z-index:65;animation:fadeIn .4s ease-out both}
${phpStyles}
`;

/** the page as the panel lists it (LIB_PAGES in pages.js): in the room bar unless turned off, else under More; the picked
 *  photo as the page's photo */
export const PHOTO_PAGE = {
  key: "fotos", icon: "mdi:image-multiple-outline", name: () => t("Foto's"),
  ready: phoReady, inBar: p => p.config.photos?.room !== false, bg: p => phoBg(p), bgClass: "mublur", room: p => phoRoom(p),   // the page itself: phpage.js
};
