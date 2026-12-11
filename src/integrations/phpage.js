// The Photos page (in the room bar or under More), laid out like a photo app: at the top what happened on this day in
// earlier years (or the open album), with a small collage, the slideshow, "show on the TV" and the idle-screen settings;
// under it Timeline / Albums / Places. The timeline groups the photos by month in rows that keep each photo's shape; a photo
// opens the viewer: the photo big, what it says about itself (date, place, camera, keywords, stars) beside it, a filmstrip
// below, and buttons to show it on a TV or use it as a room's background.
// The photos, their folders and metadata come from photolib.js (Home Assistant's media sources, read in the browser).
import { html, nothing } from "lit";
import { saverCfg } from "../saver.js";
import { classMap } from "lit/directives/class-map.js";
import { t, tn, locale, timeOpts } from "../i18n.js";
import { ico } from "../cards.js";
import { st, set, here, photoNode, thumbUrl, photoUrl, photoMeta, photosIn, openSlides, photoName, META, metaOn, dateOf, camera, shutter, place, fromHome, metaLine, passes, pick, counted, roots, IMM, immColl } from "./photolib.js";

const POOL = 400, SHOWN = 300;
const stop = ev => ev.stopPropagation();
const cap1 = v => v ? v[0].toUpperCase() + v.slice(1) : v;
const ok = d => d && !isNaN(d);
const monthKey = d => ok(d) ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}` : "";
const dayKey = d => ok(d) ? d.toISOString().slice(0, 10) : "";

/* the shape of each photo (width / height), learnt when its thumbnail loads, so the timeline rows keep it */
const ASP = new Map(); let aspT = null;
const learn = (p, id) => e => { const im = e.target; if (ASP.has(id) || !im.naturalWidth) return; ASP.set(id, im.naturalWidth / im.naturalHeight);
  if (!aspT) aspT = setTimeout(() => { aspT = null; p.requestUpdate(); }, 120); };
const shape = id => Math.min(2.4, Math.max(.5, ASP.get(id) || 1.5));

/** what the page shows: the folder, its subfolders, and its photos with their metadata (a folder with only subfolders shows
 *  the photos of all of them); filtered by year, keyword, place and stars */
function model(p) {
  const s = st(p), h = here(p), n = h.node, f = s.f || {}, on = metaOn(p);
  if (!n) return null;
  const direct = n.photos.length ? n.photos : photosIn(p, n.id ?? null, POOL);
  const all = direct.slice(0, POOL).map(x => ({ x, m: on ? photoMeta(p, x) : null }));
  const filtered = Object.values(f).some(Boolean);
  const list = filtered ? all.filter(e => passes(f, e.m)) : all;
  const sorted = [...list].sort((a, b) => (dateOf(b.m)?.getTime() || 0) - (dateOf(a.m)?.getTime() || 0));
  const name = h.depth === 0 ? t("Foto's") : n.title || t("Foto's");
  return { s, h, n, f, all, list: sorted, filtered, name, reading: on && all.some(e => e.m === undefined) };
}

/** this day in earlier years (else this week): the year with the most photos; null when there is none */
function memory(all) {
  const now = new Date(), doy = d => Math.round((Date.UTC(2001, d.getMonth(), d.getDate()) - Date.UTC(2001, 0, 1)) / 864e5), today = doy(now);
  const old = all.filter(e => { const d = dateOf(e.m); return ok(d) && d.getFullYear() < now.getFullYear(); });
  for (const span of [0, 3]) {
    const hits = old.filter(e => Math.abs(doy(dateOf(e.m)) - today) <= span);
    if (!hits.length) continue;
    const years = counted(hits.map(e => dateOf(e.m).getFullYear())), y = [...years].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0][0];
    const list = hits.filter(e => dateOf(e.m).getFullYear() === y).sort((a, b) => dateOf(a.m) - dateOf(b.m));
    return { ago: now.getFullYear() - y, week: span > 0, list };
  }
  return null;
}
const topPlace = list => [...counted(list.map(e => e.m?.city || place(e.m)))].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
const longDate = d => ok(d) ? cap1(d.toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long", year: "numeric" })) : "";
/** "September 2024", "2024" or "2019 – 2025" over the dates of a set of photos */
function span(ms) {
  const ds = ms.map(dateOf).filter(ok).sort((a, b) => a - b); if (!ds.length) return "";
  const a = ds[0], b = ds[ds.length - 1];
  if (monthKey(a) === monthKey(b)) return cap1(a.toLocaleDateString(locale(), { month: "long", year: "numeric" }));
  return a.getFullYear() === b.getFullYear() ? String(a.getFullYear()) : `${a.getFullYear()} – ${b.getFullYear()}`;
}

/* where a photo can go: a TV (Chromecast, DLNA, Kodi …) through media_player.play_media, and a room's background */
const TV_PF = ["cast", "dlna_dmr", "kodi", "fully_kiosk", "webostv", "samsungtv", "apple_tv", "androidtv"], TKEY = "hcn:phTv";
function tvs(p) {
  const st = p.hass.states;
  return Object.values(p.hass.entities || {}).filter(e => e.entity_id.startsWith("media_player.") && TV_PF.includes(e.platform) && st[e.entity_id] && st[e.entity_id].state !== "unavailable" && (st[e.entity_id].attributes.supported_features & 512))
    .map(e => ({ id: e.entity_id, name: st[e.entity_id].attributes.friendly_name || e.entity_id }));
}
function tvPill(p, x) {
  const list = tvs(p); if (!list.length || !x) return nothing;
  let want = null; try { want = localStorage.getItem(TKEY); } catch {}
  const tv = list.find(d => d.id === want) || list[0];
  const send = () => p.call("media_player", "play_media", { entity_id: tv.id, media_content_id: x.id, media_content_type: "image/jpeg" })
    .then(() => p.showToast(t("Getoond op {name}", { name: tv.name }), 2500, "ok")).catch(() => {});
  return html`<button class="tap" @click=${ev => { stop(ev); send(); }}><ha-icon icon="mdi:cast"></ha-icon><span>${t("Op tv")}</span></button>
    ${list.length > 1 ? html`<label class="tap mldev" @click=${stop}><ha-icon icon="mdi:television"></ha-icon><span>${tv.name}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => { try { localStorage.setItem(TKEY, e.target.value); } catch {} p.requestUpdate(); }}>${list.map(d => html`<option value=${d.id} ?selected=${d.id === tv.id}>${d.name}</option>`)}</select></label>` : nothing}`;
}
function bgPill(p, x) {
  const rooms = p.rooms || []; if (!rooms.length || !x) return nothing;
  const use = id => { const r = rooms.find(y => y.id === id); if (!r) return;
    p.savePage(r.id, { ...p.pageCfg(r.id), image: x.id }).then(() => p.showToast(t("Achtergrond van {room} gewijzigd", { room: r.name }), 2500, "ok")).catch(() => {}); };
  return html`<label class="tap mldev" @click=${stop}><ha-icon icon="mdi:image-area"></ha-icon><span>${t("Als achtergrond")}</span><ha-icon class="dd" icon="mdi:chevron-down"></ha-icon>
    <select @change=${e => { const v = e.target.value; e.target.value = ""; use(v); }}><option value="" selected disabled>${t("Kies een kamer")}</option>${rooms.map(r => html`<option value=${r.id}>${r.name}</option>`)}</select></label>`;
}

/* the viewer: p._phv = { list: [{ x, m }], i, from (the album's name) } */
/** the arrow keys and Escape while the viewer is open (on the window, before the panel's own keys) */
function onKey(p) {
  return ev => {
    if (!p._phv || !p.renderRoot.querySelector(".pvv")) return;
    if (ev.key === "ArrowRight") step(p, 1); else if (ev.key === "ArrowLeft") step(p, -1); else if (ev.key === "Escape") closeViewer(p); else return;
    ev.preventDefault(); ev.stopPropagation();
  };
}
function openViewer(p, list, i, from) {
  p._phv = { list, i, from }; p.requestUpdate();
  if (!p._phvKey) { p._phvKey = onKey(p); window.addEventListener("keydown", p._phvKey, true); }
}
const closeViewer = p => { p._phv = null; if (p._phvKey) { window.removeEventListener("keydown", p._phvKey, true); p._phvKey = null; } p.requestUpdate(); };
const step = (p, d) => { const v = p._phv; if (!v) return; v.i = (v.i + d + v.list.length) % v.list.length; p.requestUpdate();
  p.updateComplete.then(() => p.renderRoot.querySelector(".pvstrip .on")?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" })); };
const slides = list => list.map(e => ({ ...e.x, name: e.m?.title || "", sub: e.m ? metaLine(e.m) : "" }));

function viewer(p, pv) {
  const e = pv.list[pv.i]; if (!e) return nothing;
  const x = e.x, m = photoMeta(p, x) ?? e.m, d = dateOf(m), src = photoUrl(p, x.id) || thumbUrl(p, x);
  const where = [place(m), m ? fromHome(p, m) : ""].filter(Boolean).join(" · ");
  const expo = m ? [m.f ? `ƒ/${m.f}` : "", m.exp ? shutter(m.exp) : "", m.iso ? `ISO ${m.iso}` : "", m.mm ? `${Math.round(m.mm)} mm` : ""].filter(Boolean) : [];
  const ext = (String(x.title).match(/\.(\w+)$/) || [])[1];
  const kw = m?.keywords || [];
  const filterKw = k => { set(p, { f: { ...(st(p).f || {}), kw: k }, tab: "time" }); closeViewer(p); };
  const lo = Math.max(0, Math.min(pv.i - 10, pv.list.length - 21)), strip = pv.list.slice(lo, lo + 21);
  return html`<div class="pvv">
    <header class="mltitle pvtop">
      <button class="pill tap lvback" @click=${() => closeViewer(p)}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${pv.from || t("Foto's")}</span></button>
      <span class="pvcount">${t("{n} van {m}", { n: pv.i + 1, m: pv.list.length })}</span>
      <div class="pills">${tvPill(p, x)}${bgPill(p, x)}
        <button class="tap" @click=${() => openSlides(p, slides(pv.list), pv.i)}><ha-icon icon="mdi:play"></ha-icon><span>${t("Diavoorstelling")}</span></button></div>
    </header>
    <div class="pvmain">
      <div class="pvpic">${src ? html`<img src=${src} alt=${photoName(x.title)} @dblclick=${() => openSlides(p, slides(pv.list), pv.i, true)}>` : html`<span class="pvload">${t("laden…")}</span>`}
        ${pv.list.length > 1 ? html`<button class="pvnav prev" title=${t("Vorige")} @click=${() => step(p, -1)}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
          <button class="pvnav next" title=${t("Volgende")} @click=${() => step(p, 1)}><ha-icon icon="mdi:chevron-right"></ha-icon></button>` : nothing}</div>
      <aside class="pvinfo">
        ${m?.title ? html`<h2>${m.title}</h2>` : nothing}
        <h3 class="pvdate">${longDate(d) || photoName(x.title)}</h3>
        ${ok(d) || where ? html`<p class="pvwhere">${[ok(d) ? d.toLocaleTimeString(locale(), timeOpts()) : "", where].filter(Boolean).join(" · ")}</p>` : nothing}
        ${m?.desc ? html`<p class="pvdesc">${m.desc}</p>` : nothing}
        ${m === undefined ? html`<p class="pvmuted">${t("gegevens lezen…")}</p>` : m && !Object.keys(m).length ? html`<p class="pvmuted">${t("Deze foto heeft geen gegevens")}</p>` : nothing}
        ${camera(m) || m?.lens || expo.length ? html`<section><h4>${t("Camera")}</h4>
          ${camera(m) ? html`<b class="pvcam">${camera(m)}</b>` : nothing}${m.lens ? html`<span class="pvlens">${m.lens}</span>` : nothing}
          ${expo.length ? html`<div class="pvchips">${expo.map(v => html`<span>${v}</span>`)}</div>` : nothing}</section>` : nothing}
        ${m?.rating ? html`<section><h4>${t("Waardering")}</h4><div class="pvstars" aria-label=${`${m.rating}/5`}>${[1, 2, 3, 4, 5].map(k => html`<ha-icon class=${k <= m.rating ? "on" : ""} icon=${k <= m.rating ? "mdi:star" : "mdi:star-outline"}></ha-icon>`)}</div></section>` : nothing}
        ${kw.length ? html`<section><h4>${t("Trefwoorden")}</h4><div class="pvchips kw">${kw.map(k => html`<button title=${t("Toon alle foto's met {k}", { k })} @click=${() => filterKw(k)}>${k}</button>`)}</div></section>` : nothing}
        <section><h4>${t("Bestand")}</h4><span class="pvlens">${photoName(x.title)}${ext ? ` · ${ext.toUpperCase()}` : ""}</span></section>
      </aside>
    </div>
    ${pv.list.length > 1 ? html`<div class="pvstrip">${strip.map((y, k) => { const im = thumbUrl(p, y.x), j = lo + k;
      return html`<button class=${j === pv.i ? "on" : ""} @click=${() => { pv.i = j; p.requestUpdate(); }}>${im ? html`<img src=${im} alt="" loading="lazy" decoding="async">` : nothing}</button>`; })}</div>` : nothing}
  </div>`;
}

/* the cards */
function tile(p, e, go, day) {
  const im = thumbUrl(p, e.x), r = shape(e.x.id);
  return html`<button class="pvt" style=${`--r:${r.toFixed(3)}`} title=${e.m?.title || photoName(e.x.title)} @click=${go}>
    ${im ? html`<img src=${im} alt="" loading="lazy" decoding="async" @load=${learn(p, e.x.id)}>` : nothing}
    ${day ? html`<b class="pvday">${day}</b>` : nothing}
    ${e.m?.rating >= 4 ? html`<i class="pvfav" title=${"★".repeat(e.m.rating)}>${ico("mdi:star")}</i>` : nothing}
  </button>`;
}
/** a folder's cover: its own thumbnail, else its first photo, else the first photo of its first albums (two levels down) */
function coverOf(p, f, depth = 2) {
  if (f.thumb) return f;
  const n = photoNode(p, f.id); if (!n) return null;
  if (n.photos[0]) return n.photos[0];
  if (depth) for (const sub of n.folders.slice(0, 3)) { const c = coverOf(p, sub, depth - 1); if (c) return c; }
  return null;
}
/** a folder that, once read, holds nothing (Home Assistant's empty usb, cdrom … mounts): left out */
const isEmpty = (p, f) => { const n = photoNode(p, f.id); return !!n && !n.photos.length && !n.folders.length; };
function album(p, f, go) {
  const n = photoNode(p, f.id), c = coverOf(p, f), im = c ? thumbUrl(p, c) : "";
  const sub = n ? [n.photos.length ? tn(n.photos.length, "{n} foto", "{n} foto's") : n.folders.length ? tn(n.folders.length, "{n} map", "{n} mappen") : t("leeg"), span(n.photos.map(x => META.get(x.key || x.id)))].filter(Boolean).join(" · ") : "";
  return html`<button class="pva" @click=${go}><span class="pvac">${im ? html`<img src=${im} alt="" loading="lazy" decoding="async">` : html`<span class="lvph">${ico("mdi:folder-image")}</span>`}</span>
    <span class="pvat"><b>${f.title}</b><small>${sub}</small></span></button>`;
}
/* Immich (Home Assistant's Immich integration): its instance among the sources, and its albums, people and tags as lists
   of { id, title, thumb } (null until they are read) */
function immInst(p) {
  const r = (roots(p) || []).find(x => x.id.startsWith("media-source://immich")); if (!r) return null;
  return r.id.startsWith(IMM) ? r.id : photoNode(p, r.id)?.folders[0]?.id || null;
}
const immList = (p, inst, coll) => inst ? photoNode(p, `${inst}|${coll}`)?.folders || null : null;
/** the top's albums: Immich's (its favourites first) and the folders of the other sources */
function topAlbums(p, n, inst) {
  const own = n.folders.filter(fd => fd.id && !immColl(fd.id) && !fd.id.startsWith("media-source://immich") && !isEmpty(p, fd));
  if (!inst) return own;
  const fav = { id: `${inst}|favorites|favorites`, title: t("Favorieten"), fav: true }, fn = photoNode(p, fav.id);
  return [...(fn?.photos.length ? [{ ...fav, thumb: fn.photos[0].thumb }] : []), ...(immList(p, inst, "albums") || []), ...own];
}
/** Immich's people: a round face and a name; the ones it has no name for are left out (Immich finds many) */
function people(p, list, open) {
  if (!list) return html`<p class="lvempty">${t("laden…")}</p>`;
  const named = list.filter(x => x.title);
  if (!named.length) return note("mdi:account-group-outline", t("Nog geen namen"), t("Immich herkent gezichten, maar heeft nog niemand een naam gegeven. Geef in Immich mensen een naam; dan komen ze hier."));
  return html`<div class="pvppl">${named.map(x => { const im = x.thumb ? thumbUrl(p, x) : "";
    return html`<button class="pvpp" @click=${() => open(x)}><span class="pvface">${im ? html`<img src=${im} alt="" loading="lazy" decoding="async">` : ico("mdi:account")}</span><b>${x.title}</b></button>`; })}</div>`;
}
/** an empty tab: what belongs there and where it comes from */
const note = (icon, title, text) => html`<div class="pvnote"><span>${ico(icon)}</span><div><b>${title}</b><p>${text}</p></div></div>`;
const row = (name, more, body) => html`<section class="lvrow"><header><h2>${name}</h2>${more || nothing}</header><div class="lvscroll pvalbums">${body}</div></section>`;

/** the timeline: one block per month, a day label on the first photo of each day */
function timeline(p, M) {
  const list = M.list.slice(0, SHOWN), from = M.name, months = [];
  for (const e of list) { const d = dateOf(e.m), k = monthKey(d); let g = months[months.length - 1]; if (!g || g.k !== k) { g = { k, d, items: [] }; months.push(g); } g.items.push(e); }
  const counts = counted(M.list.map(e => monthKey(dateOf(e.m))));
  let lastDay = "";
  return html`${months.map(g => html`<section class="pvmonth">
      <h2>${g.k ? cap1(g.d.toLocaleDateString(locale(), { month: "long", year: "numeric" })) : t("Zonder datum")}<span> · ${tn(counts.get(g.k) || g.items.length, "{n} foto", "{n} foto's")}</span></h2>
      <div class="pvtl">${g.items.map(e => { const d = dateOf(e.m), dk = dayKey(d), lbl = dk && dk !== lastDay ? d.toLocaleDateString(locale(), { weekday: "short", day: "numeric", month: "short" }) : ""; if (dk) lastDay = dk;
        return tile(p, e, () => openViewer(p, M.list, M.list.indexOf(e), from), lbl); })}</div>
    </section>`)}
    ${M.list.length > SHOWN ? html`<p class="lvempty">${t("nog {n}", { n: M.list.length - SHOWN })} · ${t("allemaal in de diavoorstelling")}</p>` : nothing}
    ${!M.list.length ? html`<p class="lvempty">${M.filtered ? t("Geen foto's voor dit filter") : M.reading ? t("laden…") : t("Hier staat nog niets")}</p>` : nothing}`;
}
function places(p, M) {
  const by = new Map(); for (const e of M.all) { const k = place(e.m); if (k) (by.get(k) || by.set(k, []).get(k)).push(e); }
  const list = [...by].sort((a, b) => b[1].length - a[1].length);
  if (!list.length) return M.reading ? html`<p class="lvempty">${t("gegevens lezen…")}</p>`
    : note("mdi:map-marker-outline", t("Nog geen plaatsen"), metaOn(p) ? t("Plaatsen komen uit de GPS-gegevens die je telefoon of camera in een foto zet. In deze foto's staan die (nog) niet.") : t("Zet in Instellingen → Media → Foto's het lezen van fotogegevens aan; dan komen plaatsen uit de GPS-gegevens van je foto's."));
  const card = (k, es) => { const im = thumbUrl(p, es[0].x), km = fromHome(p, es[0].m);
    return html`<button class="pva" @click=${() => set(p, { f: { ...M.f, place: k }, tab: "time" })}><span class="pvac">${im ? html`<img src=${im} alt="" loading="lazy" decoding="async">` : nothing}</span>
      <span class="pvat"><b>${k}</b><small>${[tn(es.length, "{n} foto", "{n} foto's"), span(es.map(e => e.m)), km].filter(Boolean).join(" · ")}</small></span></button>`; };
  return html`<div class="pvgrid">${list.map(([k, es]) => card(k, es))}</div>`;
}

/** the top: this day in earlier years (at the top of the photos, no filter), else the open album */
function hero(p, M, mem) {
  const { s, n, f } = M, back = () => set(p, { path: s.path.slice(0, -1), sel: null, f: null, tab: null });
  const list = mem ? mem.list : M.list, first = list[0];
  const coll = list.slice(0, 4), extra = list.length - coll.length;
  const show = (i = 0) => openSlides(p, slides(list), i);
  const eyebrow = mem ? html`<span>${mem.week ? t("Deze week") : t("Op deze dag")}</span><i class="dt"></i><span>${tn(mem.ago, "{n} jaar geleden", "{n} jaar geleden")}</span>`
    : html`<span>${M.h.depth === 0 && M.h.top ? M.h.top.title : t("Foto's")}</span>${M.albums?.length ? html`<i class="dt"></i><span>${tn(M.albums.length, "{n} album", "{n} albums")}</span>` : nothing}${M.all.length ? html`<i class="dt"></i><span>${M.filtered ? t("{n} van {m}", { n: M.list.length, m: M.all.length }) + " " + t("foto's") : tn(M.all.length, "{n} foto", "{n} foto's")}</span>` : nothing}`;
  const title = mem ? topPlace(mem.list) || t("Op deze dag") : M.name;
  const sub = mem ? [longDate(dateOf(first?.m)), tn(list.length, "{n} foto", "{n} foto's"), place(first?.m)].filter(Boolean).join(" · ")
    : [span(M.all.map(e => e.m)), M.reading ? t("gegevens lezen…") : ""].filter(Boolean).join(" · ") || (n.folders.length && !M.all.length ? t("kies een map") : "");
  return html`<section class="mltitle lvhero pvhero">
    <div class="temp">${eyebrow}</div>
    <h1 class=${classMap({ long: title.length > 24 })}>${title}</h1>
    ${sub ? html`<div class="sub">${sub}</div>` : nothing}
    ${coll.length ? html`<div class="pvcoll">${coll.map((e, k) => { const im = thumbUrl(p, e.x);
      return html`<button style=${`--r:${shape(e.x.id).toFixed(3)}`} @click=${() => openViewer(p, list, k, title)}>${im ? html`<img src=${im} alt="" loading="lazy" decoding="async" @load=${learn(p, e.x.id)}>` : nothing}${k === coll.length - 1 && extra > 0 ? html`<b>+${extra}</b>` : nothing}</button>`; })}</div>` : nothing}
    <div class="pills">
      ${list.length ? html`<button class="tap phplay" @click=${ev => { stop(ev); show(); }}><ha-icon icon="mdi:play"></ha-icon><span>${t("Diavoorstelling")}</span></button>` : nothing}
      ${mem ? html`<button class="tap" @click=${() => openViewer(p, list, 0, title)}><ha-icon icon="mdi:image-multiple-outline"></ha-icon><span>${t("Bekijk de dag")}</span></button>` : nothing}
      ${first ? tvPill(p, first.x) : nothing}
      ${s.path.length ? html`<button class="tap" @click=${back}><ha-icon icon="mdi:arrow-left"></ha-icon><span>${t("Terug")}</span></button>` : nothing}
    </div>
  </section>`;
}
/** the idle screen, summed up, with a way to its settings */
function idleCard(p) {
  const ph = p.config.photos || {}, sv = saverCfg(p.config), on = sv.after > 0 && (sv.modes.includes("photos") || sv.schedule.some(x => x.mode === "photos") && sv.how === "time");
  const n = (ph.folders?.length || (ph.folder ? 1 : 0));
  const rows = [[t("Toont"), n ? tn(n, "{n} map", "{n} mappen") : t("alle foto's")], [t("Wisselt"), t("elke {n} s", { n: ph.interval || 8 })],
    ...(ph.stars ? [[t("Alleen"), "★".repeat(ph.stars) + (ph.stars < 5 ? "+" : "")]] : []), ...(ph.keyword ? [[t("Trefwoord"), ph.keyword]] : [])];
  return html`<aside class="pvidle">
    <div class="pvidh"><span>${t("Schermbeveiliging")}</span><b class=${on ? "on" : ""}>${on ? t("Aan") : t("Uit")}</b></div>
    <h3>${t("Diavoorstelling")}</h3>
    <dl>${rows.map(([k, v]) => html`<dt>${k}</dt><dd>${v}</dd>`)}</dl>
    <button class="tap" @click=${() => { p.stab = "saver"; p.sopen = true; p._svPick = "photos"; p.nav(p.pagePath("instellingen")); }}><ha-icon icon="mdi:cog-outline"></ha-icon><span>${t("Instellingen")}</span></button>
  </aside>`;
}
/** the tabs and the filters */
function bar(p, M, tab) {
  const { f, n, all } = M, setF = (k, val) => set(p, { f: { ...f, [k]: val }, sel: null });
  const others = k => all.filter(e => passes({ ...f, [k]: null }, e.m)).map(e => e.m);
  const years = [...counted(others("year").map(mm => dateOf(mm)?.getFullYear()).map(y => y ? String(y) : null))].sort((a, b) => b[0].localeCompare(a[0]));
  const kws = [...counted(others("kw").flatMap(mm => mm?.keywords || []))].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 80);
  const pls = [...counted(others("place").map(place))].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const rated = all.some(e => e.m?.rating);
  // at the top all four, also when one is still empty (it says what it needs); inside a folder only what is there
  const top = !M.s.path.length;
  const tabs = [["time", t("Tijdlijn")], ...(top || M.albums?.length ? [["albums", t("Albums")]] : []),
    ...(top ? [["people", t("Mensen")]] : []), ...(top || all.some(e => place(e.m)) ? [["places", t("Locaties")]] : [])];
  // the source: which picture source of Home Assistant (media folder, Immich, Synology, Google Photos) the page shows
  const rs = roots(p) || [], cur = rs.length === 1 ? rs[0].id : M.s.path[0] || "";
  const toSrc = v => set(p, { path: v && rs.length > 1 ? [v] : [], sel: null, f: null, tab: null });
  return html`<div class="mlfilt" @click=${stop}>
    ${tabs.length > 1 ? html`<div class="seg pseg mlseg">${tabs.map(([k, l]) => html`<button class=${tab === k ? "on" : ""} @click=${() => set(p, { tab: k })}>${l}</button>`)}</div>` : nothing}
    ${rs.length ? pick("mdi:image-multiple-outline", rs.length > 1 ? t("Bron") : rs[0].title, rs.length > 1 ? cur || null : null, rs.map(r => [r.id, r.title]), toSrc, rs.length > 1 ? t("Alle bronnen") : rs[0].title) : nothing}
    ${years.length || f.year ? pick("mdi:calendar-outline", t("Jaar"), f.year, years.map(([y, c]) => [y, y, c]), val => setF("year", val), t("Alle jaren")) : nothing}
    ${kws.length || f.kw ? pick("mdi:tag-outline", t("Trefwoord"), f.kw, kws.map(([k, c]) => [k, k, c]), val => setF("kw", val), t("Alle trefwoorden")) : nothing}
    ${pls.length || f.place ? pick("mdi:map-marker-outline", t("Plaats"), f.place, pls.map(([k, c]) => [k, k, c]), val => setF("place", val), t("Alle plaatsen")) : nothing}
    ${rated || f.stars ? pick("mdi:star-outline", t("Sterren"), f.stars, [1, 2, 3, 4, 5].map(k => [String(k), "★".repeat(k) + (k < 5 ? "+" : "")]), val => setF("stars", val), t("Alle")) : nothing}
  </div>`;
}

/** the page for the panel (PHOTO_PAGE.room): { body }, drawn instead of the room layout */
export function phoRoom(p) {
  const M = model(p);
  if (!M) return { body: html`<div class="lv"><section class="mltitle lvhero"><div class="temp"><span>${t("Foto's")}</span></div><h1>${t("Foto's")}</h1><div class="sub">${t("laden…")}</div></section></div>` };
  const { s, n } = M, top = !s.path.length, tab = ["albums", "people", "places"].includes(s.tab) && (top || s.tab !== "people") ? s.tab : "time";
  const mem = top && !M.filtered && tab === "time" ? memory(M.all) : null;
  const openF = fd => set(p, { path: [...s.path, fd.id], sel: null, f: null, tab: null });
  const inst = top ? immInst(p) : null, tags = inst ? immList(p, inst, "tags") || [] : [];
  const albums = M.albums = top ? topAlbums(p, n, inst) : n.folders.filter(fd => fd.id && !isEmpty(p, fd));
  return { body: html`<div class="lv pv">
    <div class=${classMap({ pvhead: true, side: top })}>${hero(p, M, mem)}${top ? idleCard(p) : nothing}</div>
    <div class="mltitle pvbar">${bar(p, M, tab)}</div>
    <div class="lvbody">
      ${tab === "albums" ? (albums.length || tags.length ? html`${albums.length ? html`<div class="pvgrid">${albums.map(fd => album(p, fd, () => openF(fd)))}</div>` : nothing}
          ${tags.length ? html`<h2 class="pvsec">${t("Tags")}</h2><div class="pvtags">${tags.map(x => html`<button class="tap" @click=${() => openF(x)}><ha-icon icon="mdi:tag-outline"></ha-icon><span>${x.title}</span></button>`)}</div>` : nothing}`
          : note("mdi:folder-multiple-image", t("Nog geen albums"), t("De mappen in je fotobron worden hier albums. Maak in de map met je foto's (of in Immich, Synology Photos, Google Foto's) een map of album per gelegenheid.")))
      : tab === "people" ? (inst ? people(p, immList(p, inst, "people"), openF)
        : note("mdi:account-group-outline", t("Mensen"), t("HaCasa herkent zelf geen gezichten. Mensen komen van Immich: voeg de Immich-integratie toe in Home Assistant, dan staan de mensen die Immich kent hier.")))
      : tab === "places" ? places(p, M)
      : html`${albums.length && !M.filtered ? row(t("Albums"), albums.length > 6 ? html`<button class="lvall" @click=${() => set(p, { tab: "albums" })}>${t("Alle {n} albums", { n: albums.length })}</button>` : null, albums.slice(0, 20).map(fd => album(p, fd, () => openF(fd)))) : nothing}
        ${timeline(p, M)}`}
    </div>
  </div>${p._phv ? viewer(p, p._phv) : nothing}` };
}
/** the page background: the photo in the viewer, else the first of this day in earlier years or of the album */
export function phoBg(p) {
  if (p._phv) { const e = p._phv.list[p._phv.i]; return e ? photoUrl(p, e.x.id) : ""; }
  const M = model(p); if (!M) return "";
  const mem = !M.s.path.length && !M.filtered ? memory(M.all) : null, e = (mem ? mem.list : M.list)[0];
  return e ? photoUrl(p, e.x.id) : "";
}

export const phpStyles = `
  .pvhead{display:grid;grid-template-columns:minmax(0,1fr);gap:32px;align-items:end}
  .pvhead.side{grid-template-columns:minmax(0,1fr) minmax(260px,320px)}
  .pvhero .pills{margin-top:16px}
  .pvhero .pills .phplay{background:var(--hc-accent);color:var(--hc-on-accent)}
  .pvhero .pills ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .pvcoll{display:flex;gap:10px;margin-top:22px;max-width:100%;overflow:hidden}
  .pvcoll button{position:relative;flex:none;height:clamp(96px,10vw,140px);aspect-ratio:var(--r,1.5);padding:0;border:0;border-radius:var(--hc-radius-sm);overflow:hidden;background:var(--hc-fill-3);cursor:pointer;box-shadow:var(--hc-shadow-float)}
  .pvcoll img{width:100%;height:100%;object-fit:cover;display:block}
  .pvcoll b{position:absolute;inset:0;display:grid;place-items:center;background:var(--hc-scrim);color:var(--hc-ink);font-size:16px;font-weight:700}
  .pvidle{padding:18px 20px;border:1px solid var(--hc-line);border-radius:var(--hc-radius-xl);background:var(--hc-pane);backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));color:var(--hc-ink)}
  .pvidh{display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .pvidh b{padding:3px 8px;border-radius:999px;background:var(--hc-fill-4);color:var(--hc-ink-2);letter-spacing:.08em}
  .pvidh b.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .pvidle h3{margin:8px 0 12px;font-size:20px;font-weight:700}
  .pvidle dl{margin:0 0 14px;display:grid;grid-template-columns:max-content 1fr;gap:7px 14px;font-size:14px}
  .pvidle dt{color:var(--hc-ink-3)} .pvidle dd{margin:0;font-weight:600}
  .pvidle button{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border:1px solid var(--hc-line);border-radius:999px;background:var(--hc-fill-3);color:var(--hc-ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer}
  .pvidle button ha-icon{--mdc-icon-size:16px;width:16px;height:16px}
  .pvbar{margin-top:22px}
  .pvppl{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:22px 14px}
  .pvpp{display:flex;flex-direction:column;align-items:center;gap:10px;padding:0;border:0;background:none;color:var(--hc-ink);font:inherit;cursor:pointer;min-width:0}
  .pvpp b{font-size:14px;font-weight:600;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .pvface{display:grid;place-items:center;width:100%;max-width:120px;aspect-ratio:1;border-radius:50%;overflow:hidden;background:var(--hc-fill-3);box-shadow:var(--hc-shadow-float);transition:transform .2s var(--ease)}
  .pvface img{width:100%;height:100%;object-fit:cover}
  .pvface ha-icon{--mdc-icon-size:40px;width:40px;height:40px;color:var(--hc-ink-3)}
  .pvpp:hover .pvface{transform:translateY(-2px)}
  .pvsec{margin:30px 0 14px;font-size:20px;font-weight:600}
  .pvtags{display:flex;flex-wrap:wrap;gap:8px}
  .pvtags button{display:inline-flex;align-items:center;gap:7px;height:38px;padding:0 14px 0 11px;border:1px solid var(--hc-line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:14px;cursor:pointer}
  .pvtags ha-icon{--mdc-icon-size:17px;width:17px;height:17px}
  .pvnote{display:flex;align-items:flex-start;gap:16px;max-width:620px;padding:20px 22px;border-radius:var(--hc-radius-lg);background:var(--hc-fill-2);border:1px solid var(--hc-line)}
  .pvnote>span{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:var(--hc-radius);background:var(--hc-fill-3)}
  .pvnote>span ha-icon{--mdc-icon-size:22px;width:22px;height:22px}
  .pvnote b{display:block;font-size:16px;margin-bottom:4px}
  .pvnote p{margin:0;color:var(--hc-ink-2);font-size:14px;line-height:1.5}
  .pvbar .mlfilt{margin-top:0}
  .pvalbums{--lvw:clamp(150px,14vw,200px)}
  .pva{display:flex;flex-direction:column;gap:8px;padding:0;border:0;background:none;color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer;min-width:0;scroll-snap-align:start}
  .pvac{position:relative;display:block;width:100%;aspect-ratio:1;border-radius:var(--hc-radius);overflow:hidden;background:var(--hc-fill-3);box-shadow:var(--hc-shadow-float);transition:transform .2s var(--ease)}
  .pva:hover .pvac{transform:translateY(-2px)}
  .pvac img{width:100%;height:100%;object-fit:cover;display:block;animation:mlin .6s ease both}
  .pvat{display:flex;flex-direction:column;gap:2px;min-width:0}
  .pvat b{font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pvat small{font-size:12px;color:var(--hc-ink-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .pvgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(clamp(150px,14vw,200px),1fr));gap:18px 14px}
  .pvmonth h2{margin:0 0 12px;font-size:19px;font-weight:700;letter-spacing:-.2px}
  .pvmonth h2 span{font-weight:500;color:var(--hc-ink-3)}
  .pvtl{display:flex;flex-wrap:wrap;gap:6px}
  .pvtl::after{content:"";flex-grow:999}
  .pvt{position:relative;flex:var(--r) 1 calc(var(--r) * 170px);aspect-ratio:var(--r);min-width:0;max-height:260px;padding:0;border:0;border-radius:var(--hc-radius-sm);overflow:hidden;background:var(--hc-fill-3);cursor:pointer}
  .pvt img{width:100%;height:100%;object-fit:cover;display:block;animation:mlin .6s ease both;transition:transform .3s var(--ease)}
  .pvt:hover img{transform:scale(1.03)}
  .pvday{position:absolute;left:8px;top:8px;padding:3px 7px;border-radius:var(--hc-radius-sm);background:var(--hc-scrim);color:var(--hc-ink);font-size:10px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .pvfav{position:absolute;right:7px;bottom:7px;width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);color:var(--hc-warn)}
  .pvfav ha-icon{--mdc-icon-size:14px;width:14px;height:14px}
  .pvv{position:fixed;inset:0;z-index:60;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:14px;padding:calc(16px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) calc(14px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));background:var(--hc-pane-solid);color:var(--hc-ink);outline:none;animation:fadeIn .25s ease-out both}
  .pvtop{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
  .pvtop .pills{margin-left:auto;display:flex;flex-wrap:wrap;gap:8px}
  .pvcount{font-size:13px;color:var(--hc-ink-3);font-weight:600}
  .pvmain{display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,340px);gap:20px;min-height:0}
  .pvpic{position:relative;min-height:0;display:grid;place-items:center;border-radius:var(--hc-radius-lg);overflow:hidden;background:var(--hc-fill-2)}
  .pvpic img{max-width:100%;max-height:100%;object-fit:contain;display:block;animation:mlin .4s ease both}
  .pvload,.pvmuted{color:var(--hc-ink-3);font-size:13px}
  .pvnav{position:absolute;top:50%;transform:translateY(-50%);width:44px;height:44px;border:1px solid var(--hc-line);border-radius:50%;display:grid;place-items:center;background:var(--hc-scrim);color:var(--hc-ink);cursor:pointer;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))}
  .pvnav.prev{left:12px} .pvnav.next{right:12px}
  .pvinfo{overflow-y:auto;padding:4px 4px 4px 0;display:flex;flex-direction:column;gap:6px}
  .pvinfo h2{margin:0;font-size:15px;font-weight:600;color:var(--hc-ink-2)}
  .pvdate{margin:0;font-size:22px;font-weight:700;letter-spacing:-.3px;line-height:1.2}
  .pvwhere{margin:0;font-size:14px;color:var(--hc-ink-2)}
  .pvdesc{margin:6px 0 0;font-size:14px;line-height:1.45;color:var(--hc-ink-2)}
  .pvinfo section{margin-top:12px;padding-top:12px;border-top:1px solid var(--hc-line);display:flex;flex-direction:column;gap:4px}
  .pvinfo h4{margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--hc-ink-3)}
  .pvcam{font-size:15px} .pvlens{font-size:13px;color:var(--hc-ink-2)}
  .pvchips{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
  .pvchips span,.pvchips button{padding:5px 10px;border-radius:999px;background:var(--hc-fill-4);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:600;border:0}
  .pvchips.kw button{cursor:pointer}
  .pvstars{display:flex;gap:2px;color:var(--hc-ink-4)}
  .pvstars ha-icon{--mdc-icon-size:18px;width:18px;height:18px} .pvstars ha-icon.on{color:var(--hc-warn)}
  .pvstrip{display:flex;gap:6px;justify-content:center;overflow-x:auto;scrollbar-width:none;padding:4px 2px}
  .pvstrip button{flex:none;width:64px;height:46px;padding:0;border:0;border-radius:var(--hc-radius-sm);overflow:hidden;background:var(--hc-fill-3);opacity:.55;cursor:pointer;transition:opacity .2s,width .2s}
  .pvstrip button.on{width:84px;opacity:1;box-shadow:0 0 0 2px var(--hc-ink)}
  .pvstrip img{width:100%;height:100%;object-fit:cover;display:block}
  @media (max-width:900px){
    .pvhead.side{grid-template-columns:1fr}
    .pvcoll button{height:84px}
    .pvalbums{--lvw:42vw}
    .pvgrid{grid-template-columns:repeat(2,minmax(0,1fr))}
    .pvt{max-height:180px}
    .pvt{flex-basis:calc(var(--r) * 110px)}
    .pvmain{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}
    .pvinfo{max-height:32vh}
    .pvtop .pills{margin-left:0}
    .pvstrip{display:none}
  }
  @media (max-width:600px){ .pvidle{display:none} }
`;
