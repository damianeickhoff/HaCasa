// Small copies of the big library pictures, kept in the browser.
//
// Home Assistant's Plex image proxy hands out the original poster (often 1–3 MB), and a library page shows up to 80 of
// them. So a card picture loads lazily the first time (only the cards near the screen), and once it has loaded, a copy
// about 560 px wide goes into IndexedDB under its address without the signature (that changes per session). The next
// visit shows those copies straight away and downloads nothing. A copy is renewed after 30 days.
// IndexedDB, not the Cache API: that one only exists on https, and many Home Assistants run on plain http at home.

const DB = "hacasa-thumbs", STORE = "t", W = 560, MAX_AGE = 30 * 864e5;
const mem = new Map();   // key → blob URL of the small copy, "" = not stored (use the original), null = still looking
let dbp = null, wake = null;

const db = () => dbp || (dbp = new Promise(res => {
  try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(STORE); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }
  catch { res(null); }
}));
/** the address without what changes per session: the signature and tokens */
const keyOf = url => url.replace(/([?&])(authSig|api_key|token|X-Plex-Token)=[^&]*&?/g, "$1").replace(/[?&]$/, "");
/** one redraw for a batch of answers, not one per picture */
const later = p => { if (!wake) wake = setTimeout(() => { wake = null; p.requestUpdate(); }, 40); };

async function lookup(p, k) {
  const d = await db();
  if (!d) { mem.set(k, ""); return later(p); }
  try {
    const v = await new Promise((res, rej) => { const r = d.transaction(STORE).objectStore(STORE).get(k); r.onsuccess = () => res(r.result); r.onerror = rej; });
    mem.set(k, v && v.blob && Date.now() - v.at < MAX_AGE ? URL.createObjectURL(v.blob) : "");
  } catch { mem.set(k, ""); }
  later(p);
}

/** what to put in the card: the small copy when there is one, else the original (loaded lazily); null while looking it up */
export function thumbSrc(p, url) {
  if (!url || /^(data|blob):/.test(url)) return url || null;
  const k = keyOf(url), m = mem.get(k);
  if (m === undefined) { mem.set(k, null); lookup(p, k); return null; }
  return m === null ? null : m || url;
}

/** the original has loaded (img @load): keep a small copy for the next visit. A picture from another site without
    CORS cannot be read back from a canvas: that one simply stays the original. */
export async function keepThumb(url, img) {
  if (!url || /^(data|blob):/.test(url) || img.currentSrc?.startsWith("blob:")) return;
  const k = keyOf(url); if (mem.get(k)) return;
  const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) return;
  try {
    const s = Math.min(1, W / w), c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise(res => c.toBlob(res, "image/jpeg", .82)); if (!blob) return;
    const d = await db(); if (!d) return;
    d.transaction(STORE, "readwrite").objectStore(STORE).put({ blob, at: Date.now() }, k);
    mem.set(k, URL.createObjectURL(blob));   // the next redraw uses the small copy and lets the big one go
  } catch { /* a tainted canvas or a full disk: keep showing the original */ }
}
