// Photo picker: page photos from Home Assistant's media folder (/media, "My media") instead of typing a path.
// Browse folders with thumbnails, upload photos into the folder you are in (admins; several at once), make a new folder
// (Home Assistant creates it with the first upload, 2025.10 and newer), tap one to use it.
// A picked photo is stored as its media-source id and turned into a signed address when the page shows it (mediaUrl),
// so it keeps working on an https Home Assistant and after the signature runs out. A typed path or URL still works.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "./i18n.js";
import { photoNode, photoThumb, photoDrop, photoName } from "./integrations/photolib.js";
import { slug, roomSlug } from "./util.js";
import { ROOM_PHOTO, HOME_PHOTO } from "./pagebg.js";
import { SCENES, LOOKS, isLand, landId, landKind } from "./saver-land.js";
import { ABSTRACTS, GRADIENTS, isAbstract, abstractUrl, abstractThumb, abstractName } from "./abstract.js";

const ROOT = "media-source://media_source", LOCAL = ROOT + "/local/.", KEY = "hacasa:photoDir", REFRESH = 12 * 3600e3;
export const isMedia = v => typeof v === "string" && v.startsWith("media-source://");

/** the folder above: media-source://media_source/local/a/b → …/local/a; …/local/a → …/local/. (the media folder itself) */
function parentOf(id) {
  if (!id || id === ROOT) return null;
  if (/^media-source:\/\/media_source\/[^/]+\/\.$/.test(id)) return null;   // the top of a media folder
  const up = id.slice(0, id.lastIndexOf("/"));
  return /^media-source:\/\/media_source\/[^/]+$/.test(up) ? up + "/." : up.startsWith(ROOT) ? up : null;
}

/** a media-source photo as an address the page can load; "" until Home Assistant has signed it, signed again after 12 h */
const MU = new Map();
export function mediaUrl(p, id) {
  const m = MU.get(id);
  if ((!m || Date.now() - m.at > REFRESH) && !m?.busy && p?.hass) {
    MU.set(id, { url: m?.url || "", at: m?.at || 0, busy: true });
    p.hass.callWS({ type: "media_source/resolve_media", media_content_id: id, expires: 86400 })
      .then(r => MU.set(id, { url: r?.url || "", at: Date.now() }), () => MU.set(id, { url: m?.url || "", at: Date.now() }))
      .finally(() => p.requestUpdate());
  }
  return MU.get(id)?.url || "";
}
/** what an image setting points at: a picked photo resolved, a typed path as it is */
export const imageSrc = (p, v) => isMedia(v) ? mediaUrl(p, v) : isAbstract(v) ? abstractUrl(p, v) : v || "";

/** a photo setting: a tile with the picture (tap to change), its name and where it comes from. placeholder: what shows
 *  when nothing is picked (the default photo), none: what that is called. A path or URL is typed in the picker */
export function photoField(p, value, set, placeholder, open, none = t("Standaard")) {
  const abs = isAbstract(value), med = isMedia(value);
  const src = abs ? abstractThumb(value) : med ? mediaUrl(p, value) : value && !value.includes("{") ? value : "";
  const name = abs ? abstractName(value) : med ? photoName(decodeURIComponent(value.split("/").pop() || "")) : value ? photoName(value.split("/").pop() || value) : none;
  const from = isLand(value) ? t("levend landschap") + " · " + landKind(value) : abs ? t("achtergrond van HaCasa") : med ? t("uit Mijn media") : value ? value : placeholder ? placeholder : t("nog niets gekozen");
  return html`<div class=${classMap({ phf: true, none: !value })}>
    <button class="pht" title=${t("Kiezen")} @click=${open} style=${src ? `background:url("${src}") center / cover no-repeat` : ""}>${src ? nothing : html`<ha-icon icon="mdi:image-plus-outline"></ha-icon>`}</button>
    <span class="phm"><b>${name}</b><small title=${from}>${from}</small></span>
    ${value ? html`<button class="phx" title=${t("Foto weghalen")} aria-label=${t("Foto weghalen")} @click=${() => set(undefined)}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}
    <button class="phpick" @click=${open}>${value ? t("Wijzigen") : t("Kiezen")}</button></div>`;
}

/** the same tile, only to show: the background that is there now ({ raw, url } from panel.pickBg) and where it comes from */
export function bgTile(p, { raw, url }, from) {
  const abs = isAbstract(raw), ok = abs || p.bgOk(url);
  const name = abs ? abstractName(raw) : !ok ? t("Kleurverloop") : raw.startsWith("/api/image/") ? t("Foto") : photoName(decodeURIComponent(raw.split("/").pop() || raw));
  return html`<div class="phf"><span class="pht" style=${ok && url ? `background-image:url("${abs ? abstractThumb(raw) : url}")` : ""}></span><span class="phm"><b>${name}</b><small>${from}</small></span></div>`;
}

/** the room photos the picker can show. Home Assistant can't list /config/www for the browser, so each is looked up by name:
 *  /local/images/rooms/ with the name of every area (or its id) and the folder set as default, home.jpg, the pictures set on
 *  the areas in Home Assistant, and every path the settings already use. Only the ones that load are shown, whatever
 *  the pages use right now */
const IMG = /\.(jpe?g|png|webp|gif|avif)(\?.*)?$/i, FOUND = new Map();
/** the first of these paths that exists: undefined while looking, null when none does (asked again after 10 minutes) */
function exists(p, key, urls) {
  const f = FOUND.get(key); if (f && (f.url !== null || Date.now() - f.at < 10 * 60e3)) return f.url;
  const at = Date.now(), done = url => { FOUND.set(key, { url, at: Date.now() }); p.requestUpdate(); };
  FOUND.set(key, { url: undefined, at });
  const next = i => { if (i >= urls.length) return done(null); const im = new Image(); im.onload = () => done(urls[i]); im.onerror = () => next(i + 1); im.src = p.bgVer(urls[i]); };
  next(0); return undefined;
}
const variants = u => { const m = u.match(/^(.*)\.(jpe?g|png|webp)$/i); return m ? [u, ...["jpg", "jpeg", "png", "webp"].filter(x => x !== m[2].toLowerCase()).map(x => `${m[1]}.${x}`)] : [u]; };
function roomPhotos(p) {
  const out = new Map(); let busy = false;
  const look = (urls, name) => { const u = exists(p, urls.join("|"), urls); if (u === undefined) busy = true; else if (u && !out.has(u)) out.set(u, name || photoName(u.split("?")[0].split("/").pop())); };
  const own = p.config?.roomImage, pats = [...new Set([own && own.includes("{slug}") ? own : null, ROOM_PHOTO].filter(Boolean))];
  look([...pats.map(x => x.replace("{slug}", "home")), HOME_PHOTO].flatMap(variants), t("Startpagina"));
  for (const a of Object.values(p.hass?.areas || {}).sort((x, y) => x.name.localeCompare(y.name))) {
    const names = [...new Set([roomSlug(a.name, a.area_id), slug(a.area_id)])];
    look([...new Set(pats.flatMap(x => names.flatMap(n => variants(x.replace("{slug}", n)))))], a.name);
    if (a.picture) look([a.picture.replace(/^(\/api\/image\/serve\/[^/]+\/)\d+x\d+$/, "$1original")], a.name);
  }
  const walk = v => { if (typeof v === "string") { if (!isMedia(v) && !isAbstract(v) && !v.includes("{") && (v.startsWith("/") || /^https?:/.test(v)) && IMG.test(v) && !out.has(v)) look([v]); } else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(p.config?.pages); walk(p.config?.pageBg); walk([p.config?.roomImage, p.config?.homeImage, p.config?.home?.image]);
  return { list: [...out].map(([url, name]) => ({ url, name })), busy };
}

/** the picker popup. pop: { back (the popup to return to), pick(id) (reopens it with the photo), cur, dir } */
export function photoPicker(p, pop) {
  let saved = null; try { saved = localStorage.getItem(KEY); } catch { /* private mode */ }
  const dir = pop.dir || saved || LOCAL, n = photoNode(p, dir), up = parentOf(n?.id || dir), back = () => pop.back ? p.openPopup(pop.back) : (p.popup = null);
  const remember = id => { try { localStorage.setItem(KEY, id); } catch { /* private mode */ } };
  const go = id => { remember(id); p.openPopup({ ...pop, dir: id, fresh: null, mk: false }); };
  const here = n?.id || dir, canUp = here.startsWith(ROOT + "/") && !!p.hass?.user?.is_admin;
  // one photo: it is picked straight away (as before); several: they go up one by one and the folder shows them to pick from
  const upload = async e => {
    const files = [...(e.target.files || [])].filter(f => !f.type || f.type.startsWith("image/")); e.target.value = ""; if (!files.length) return;
    const ids = []; let failed = 0;
    for (const [i, f] of files.entries()) {
      p.openPopup({ ...pop, dir, busy: files.length > 1 ? `${i + 1}/${files.length}` : true });
      const fd = new FormData(); fd.append("media_content_id", here); fd.append("file", f, f.name);
      try {
        const r = await p.hass.fetchWithAuth("/api/media_source/local_source/upload", { method: "POST", body: fd });
        if (!r.ok) throw new Error(String(r.status));
        ids.push((await r.json()).media_content_id);
      } catch { failed++; }
    }
    photoDrop(here);
    if (ids.length) { remember(here); if (pop.fresh) photoDrop(parentOf(here)); }
    if (failed) p.showToast(pop.fresh && !ids.length ? t("De map kon niet worden gemaakt. Daarvoor is Home Assistant 2025.10 of nieuwer nodig.") : files.length > 1 ? t("{n} van de {m} foto's konden niet worden geüpload", { n: failed, m: files.length }) : t("Uploaden lukte niet"), 4000);
    if (ids.length === 1 && files.length === 1) return pop.pick(ids[0]);
    if (ids.length > 1) p.showToast(t("{n} foto's geüpload: kies er een", { n: ids.length }), 3000, "ok");
    p.openPopup({ ...pop, dir, busy: false, fresh: ids.length ? null : pop.fresh });
  };
  // a new folder is only an address until the first photo goes in: Home Assistant has no "make folder" of its own
  const mkdir = e => {
    e.preventDefault();
    const name = e.target.elements.d.value.trim().replace(/[\\/:*?"<>|]+/g, " ").replace(/^\.+/, "").replace(/\s+/g, " ").trim();
    if (!name) return;
    const id = here.endsWith("/.") ? here.slice(0, -1) + name : `${here}/${name}`;
    remember(here); p.openPopup({ ...pop, dir: id, fresh: name, mk: false });
  };
  const lastName = id => { try { return decodeURIComponent(String(id).split("/").pop() || ""); } catch { return String(id).split("/").pop(); } };
  const title = !n ? t("Mijn media") : (n.title === "media" || n.title === "My media") ? t("Mijn media") : n.title || (here.startsWith(ROOT + "/") && !here.endsWith("/.") ? lastName(here) : t("Mijn media"));
  return html`<div class="popup wide phpk"><h2>${t("Foto kiezen")}<span class="hb"><button title=${t("Sluiten")} @click=${back}><ha-icon icon="mdi:close"></ha-icon></button></span></h2>
    ${(() => {   // what is there already, in tabs: the photos of the rooms, HaCasa's own abstract colour fields and plain gradients
      const tabs = [["rooms", t("Kamers")], ["abs", t("Abstract")], ["grad", t("Verlopen")], ["land", t("Landschap")]];
      const sub = { rooms: t("foto's uit /config/www/images/rooms, ruimtefoto's uit Home Assistant en wat je pagina's al gebruiken"), abs: t("rustige, abstracte achtergronden; licht of donker"), grad: t("effen kleurverlopen, donker en licht"), land: t("leven mee met de zon, de maan en het weer bij jou thuis, en af en toe komt er een dier langs") };
      const cur = pop.htab || (!isAbstract(pop.cur) ? "rooms" : isLand(pop.cur) ? "land" : GRADIENTS().some(g => "hacasa:" + g.id === pop.cur) ? "grad" : "abs"), rp = cur === "rooms" ? roomPhotos(p) : null;
      return html`<div class="phsec phhead"><span>${t("Achtergronden")}<small>${sub[cur]}</small></span>
        <span class="phtabs" role="tablist">${tabs.map(([k, l]) => html`<button role="tab" aria-selected=${k === cur ? "true" : "false"} class=${k === cur ? "on" : ""} @click=${() => p.openPopup({ ...pop, htab: k })}>${l}</button>`)}</span></div>
    ${cur === "land" ? LOOKS().map(([look, l]) => html`<div class="phlk">${l}</div><div class="phabs phland">${Object.entries(SCENES()).map(([k, name]) => { const id = landId(look, k); return html`<button class=${classMap({ phph: true, on: id === pop.cur })} title=${name} @click=${() => pop.pick(id)}><span style=${`background-image:url("${abstractThumb(id)}")`}></span><i>${name}</i></button>`; })}</div>`)
      : !rp ? html`<div class="phabs">${(cur === "grad" ? GRADIENTS() : ABSTRACTS()).map(a => { const id = "hacasa:" + a.id; return html`<button class=${classMap({ phph: true, on: id === pop.cur })} title=${a.name} @click=${() => pop.pick(id)}><span style=${`background-image:url("${abstractThumb(id)}")`}></span><i class=${a.tone}>${a.name}</i></button>`; })}</div>`
      : rp.list.length ? html`<div class="phgrid">${rp.list.map(x => html`<button class=${classMap({ phph: true, on: x.url === pop.cur })} title=${x.url} @click=${() => pop.pick(x.url)}><span style=${`background-image:url("${p.bgVer(x.url)}")`}></span><i>${x.name}</i></button>`)}</div>`
      : html`<div class="phload">${rp.busy ? t("Laden…") : t("Nog geen kamerfoto's gevonden. Zet ze in /config/www/images/rooms met de naam van de ruimte, bv. woonkamer.jpg, of upload er hieronder een.")}</div>`}`; })()}
    <div class="phsec">${title}<small>${t("Foto's uit de mediamap van Home Assistant (/media). Een upload komt in de map die open is.")}</small></div>
    <div class="phbar">
      ${up ? html`<button @click=${() => go(up)}><ha-icon icon="mdi:arrow-up"></ha-icon>${t("Omhoog")}</button>` : nothing}
      <span class="sp"></span>
      ${canUp && !pop.mk ? html`<button ?disabled=${!!pop.busy} @click=${() => { p.openPopup({ ...pop, mk: true }); requestAnimationFrame(() => requestAnimationFrame(() => p.shadowRoot?.querySelector(".phmk input")?.focus())); }}><ha-icon icon="mdi:folder-plus-outline"></ha-icon>${t("Nieuwe map")}</button>` : nothing}
      ${canUp ? html`<label class=${classMap({ phup: true, busy: !!pop.busy })} title=${t("Eén of meer foto's uploaden")}><ha-icon icon=${pop.busy ? "mdi:loading" : "mdi:upload"}></ha-icon>${pop.busy ? (typeof pop.busy === "string" ? t("Uploaden {n}…", { n: pop.busy }) : t("Bezig…")) : t("Uploaden")}<input type="file" accept="image/*" multiple hidden ?disabled=${!!pop.busy} @change=${upload}></label>` : nothing}
    </div>
    ${pop.mk ? html`<form class="phmk" @submit=${mkdir}><ha-icon icon="mdi:folder-plus-outline"></ha-icon><input name="d" type="text" placeholder=${t("Naam van de map")} aria-label=${t("Naam van de map")}><button type="submit">${t("Maken")}</button><button type="button" class="ghost" @click=${() => p.openPopup({ ...pop, mk: false })}>${t("Annuleren")}</button></form>` : nothing}
    ${!n ? html`<div class="phload">${t("Laden…")}</div>`
      : !n.folders.length && !n.photos.length ? (pop.fresh && canUp ? html`<label class="phnew"><ha-icon icon="mdi:folder-upload-outline"></ha-icon><b>${t("Nieuwe map “{name}”", { name: pop.fresh })}</b><span>${t("De map wordt gemaakt zodra je er foto's in uploadt. Kies er één of meer.")}</span><input type="file" accept="image/*" multiple hidden ?disabled=${!!pop.busy} @change=${upload}></label>`
        : html`<div class="phload">${t("Deze map is leeg.")}${canUp ? " " + t("Upload een foto, of zet er een in met de mediabrowser van Home Assistant.") : ""}</div>`)
      : html`<div class="phgrid">
        ${n.folders.map(f => html`<button class="phfold" @click=${() => go(f.id)}><ha-icon icon="mdi:folder-outline"></ha-icon><span>${f.title}</span></button>`)}
        ${n.photos.slice(0, 240).map(x => { const u = photoThumb(p, x); return html`<button class=${classMap({ phph: true, on: x.id === pop.cur })} title=${x.title} @click=${() => { remember(here); pop.pick(x.id); }}>
          <span style=${u ? `background-image:url("${u}")` : ""}></span><i>${photoName(x.title)}</i></button>`; })}
      </div>`}
    <div class="phsec">${t("Pad of URL")}<small>${t("een foto in /config/www (/local/…) of een adres op internet")}</small></div>
    <form class="phpath" @submit=${e => { e.preventDefault(); const v = e.target.elements.u.value.trim(); if (v) pop.pick(v); }}><input name="u" type="text" .value=${pop.cur && !isMedia(pop.cur) && !isAbstract(pop.cur) ? pop.cur : ""} placeholder="/local/images/rooms/woonkamer.jpg"><button type="submit">${t("Gebruiken")}</button></form>
    <div class="foot"><div class="modes n1"><button @click=${back}>${t("Annuleren")}</button></div></div></div>`;
}

export const photoPickStyles = `
  .phf{display:flex;align-items:center;gap:12px;min-width:0;padding:6px;border-radius:var(--hc-radius-xl);background:rgba(var(--hc-shade-rgb),.18)}
  .phf .pht{flex:none;width:84px;aspect-ratio:16 / 10;display:grid;place-items:center;padding:0;border:0;border-radius:var(--hc-radius-md);background:var(--hc-fill-2) center / cover no-repeat;color:inherit;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(var(--hc-neutral-rgb),.18)}
  .phf .pht ha-icon{--mdc-icon-size:22px;opacity:.6}
  .phf.none .pht{background-color:transparent;box-shadow:inset 0 0 0 1.5px rgba(var(--hc-neutral-rgb),.35);border:0}
  .phf .phm{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
  .phf .phm b{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .phf .phm small{font-size:12px;opacity:.6;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .phf .phx{flex:none;display:grid;place-items:center;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:none;color:inherit;opacity:.6;cursor:pointer}
  .popup .phf .phx{padding:0}
  .phf .phx:hover{opacity:1;background:rgba(var(--hc-neutral-rgb),.15)}
  .phf .phx ha-icon{--mdc-icon-size:18px;display:block}
  .phf .phpick{flex:none;height:34px;padding:0 14px;border-radius:999px;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;white-space:nowrap;cursor:pointer}
  .phpk .phpath{display:flex;gap:8px}
  .phpk .phpath input{flex:1;min-width:0}
  .phpk :is(.phpath,.phmk) input{height:38px;box-sizing:border-box;border:0;border-radius:var(--hc-radius-sm);padding:0 12px;background:rgba(var(--hc-shade-rgb),.3);color:inherit;font:inherit;font-size:13.5px;outline:none}
  .phpk :is(.phpath,.phmk) input:focus{box-shadow:0 0 0 2px rgba(var(--hc-neutral-rgb),.45)}
  .phpk .phpath button,.phpk .phmk button:not(.ghost){flex:none;height:38px;padding:0 16px;border:0;border-radius:999px;background:var(--hc-fill-6);color:inherit;font:inherit;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;cursor:pointer}
  .phpk .phsec{margin:18px 0 10px;font-size:15px;font-weight:700}
  .phpk .phsec small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;opacity:.65}
  .phpk .phhead{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .phpk .phtabs{display:inline-flex;gap:2px;padding:3px;border-radius:999px;background:var(--hc-fill-2)}
  .phpk .phtabs button{border:0;border-radius:999px;padding:6px 14px;background:none;color:var(--hc-ink-2);font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
  .phpk .phtabs button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .phpk .phabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
  @media (max-width:600px){ .phpk .phabs{grid-template-columns:repeat(3,minmax(0,1fr))} }
  .phpk .phabs.phland{grid-template-columns:repeat(4,minmax(0,1fr))}
  .phpk .phlk{margin:12px 2px 6px;font-size:12.5px;font-weight:600;color:var(--hc-ink-2)}
  .phpk .phlk::first-letter{text-transform:uppercase}
  @media (max-width:600px){ .phpk .phabs.phland{grid-template-columns:repeat(2,minmax(0,1fr))} }
  .phpk .phabs .phph{aspect-ratio:16 / 10}
  .phpk .phabs .phph i{padding:14px 8px 6px;background:none;text-shadow:0 1px 6px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .phpk .phabs .phph i.light{color:#2a2b2e;text-shadow:none}   /* literal: label on a light background thumbnail */
  .phpk .phbar{display:flex;align-items:center;gap:8px;margin:0 0 12px}
  .phpk .phbar:empty{display:none}
  .phpk .phbar .sp{flex:1}
  .phpk .phbar>button,.phpk .phup{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border:0;border-radius:999px;background:var(--hc-fill-3);color:inherit;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer}
  .phpk .phbar ha-icon{--mdc-icon-size:18px}
  .phpk .phbar>button:disabled{opacity:.5;cursor:default}
  .phpk .phup.busy{opacity:.6;cursor:default}
  .phpk .phmk{display:flex;align-items:center;gap:8px;margin:-4px 0 12px;padding:6px 6px 6px 12px;border-radius:var(--hc-radius-xl);background:rgba(var(--hc-neutral-rgb),.12)}
  .phpk .phmk>ha-icon{--mdc-icon-size:20px;opacity:.7;flex:none}
  .phpk .phmk input{flex:1;min-width:0}
  .phpk .phmk button.ghost{flex:none;height:38px;padding:0 10px;background:none;border:0;color:inherit;opacity:.7;font:inherit;font-size:11px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;cursor:pointer}
  .phpk .phnew{display:flex;flex-direction:column;align-items:center;gap:6px;padding:30px 16px;border:1.5px dashed rgba(var(--hc-neutral-rgb),.4);border-radius:var(--hc-radius-xl);text-align:center;cursor:pointer}
  .phpk .phnew:hover{background:rgba(var(--hc-neutral-rgb),.08)}
  .phpk .phnew ha-icon{--mdc-icon-size:34px;opacity:.75}
  .phpk .phnew b{font-size:14.5px}
  .phpk .phnew span{font-size:12.5px;opacity:.7;max-width:360px;line-height:1.4}
  .phpk .phup.busy ha-icon{animation:spin 1s linear infinite}
  .phpk .phload{padding:28px 0;text-align:center;font-size:13.5px;opacity:.7}
  .phpk .phgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px}
  .phpk .phfold,.phpk .phph{position:relative;aspect-ratio:4 / 3;border:0;border-radius:var(--hc-radius-lg);overflow:hidden;padding:0;cursor:pointer;color:inherit;font:inherit}
  .phpk .phfold{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:8px;background:var(--hc-fill-2);font-size:12.5px;font-weight:600}
  .phpk .phfold ha-icon{--mdc-icon-size:30px;opacity:.75}
  .phpk .phfold span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .phpk .phph{background:var(--hc-fill-1)}
  .phpk .phph span{position:absolute;inset:0;background:center / cover no-repeat}
  .phpk .phph i{position:absolute;left:0;right:0;bottom:0;padding:18px 9px 7px;font-style:normal;font-size:11px;font-weight:600;text-align:left;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.6));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}   /* literal: white caption on a dark fade over the photo */
  .phpk .phph:hover span{transform:scale(1.04);transition:transform .3s}
  .phpk .phph.on{box-shadow:0 0 0 3px var(--hc-ui-accent-ink)}
  @keyframes spin{to{transform:rotate(360deg)}}
  :host(.classic) .phf{background:var(--k-card2)}
  :host(.classic) .phpk :is(.phpath,.phmk) input{background:var(--k-card2);color:var(--k-ink)}
  :host(.classic) .phf .phpick,:host(.classic) .phpk .phpath button{background:var(--k-card);color:var(--k-ink);border:0;box-shadow:var(--k-shs)}
  :host(.classic) .phpk .phfold,:host(.classic) .phpk .phph,:host(.classic) .phpk .phbar>button,:host(.classic) .phpk .phup,:host(.classic) .phpk .phmk{background:var(--k-card2);color:var(--k-ink)}
  :host(.classic) .phpk .phmk button:not(.ghost){background:var(--k-card);color:var(--k-ink);border:0;box-shadow:var(--k-shs)}
`;
