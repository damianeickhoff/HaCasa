// What a photo says about itself, read from the start of the file (the first 128 KB, fetched with a Range request):
//  · EXIF: when it was taken, camera, lens, aperture, shutter, ISO, focal length, GPS position
//  · XMP (Capture One, Lightroom, darktable, digiKam …): keywords, rating, colour label, title, description, place
//  · IPTC (older tools, in the Photoshop block): keywords, title, caption, city, country
// Only JPEG; other formats (and files without any of this) give an empty object. Nothing leaves the browser: the bytes come
// from Home Assistant, the result stays in localStorage.

/** the metadata of a JPEG from its first bytes: { date, make, model, lens, f, exp, iso, mm, lat, lon, keywords, rating, label,
 *  title, desc, city, country } (only what the file has) */
export function parseMeta(buf) {
  const b = new Uint8Array(buf), out = {};
  if (b[0] !== 0xFF || b[1] !== 0xD8) return out;
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xFF) {
    const m = b[i + 1], len = (b[i + 2] << 8) | b[i + 3], s = i + 4, e = Math.min(b.length, i + 2 + len);
    if (m === 0xDA || m === 0xD9) break;
    if (m === 0xE1 && str(b, s, 6) === "Exif\0\0") { try { exif(b, s + 6, e, out); } catch { } }
    else if (m === 0xE1 && str(b, s, 29) === "http://ns.adobe.com/xap/1.0/\0") { try { xmp(new TextDecoder().decode(b.subarray(s + 29, e)), out); } catch { } }
    else if (m === 0xED && str(b, s, 14) === "Photoshop 3.0\0") { try { iptc(b, s + 14, e, out); } catch { } }
    i += 2 + len;
  }
  if (out.keywords) out.keywords = [...new Set(out.keywords.map(k => String(k).trim()).filter(Boolean))];
  return out;
}
const str = (b, s, n) => { let r = ""; for (let k = 0; k < n && s + k < b.length; k++) r += String.fromCharCode(b[s + k]); return r; };

/* EXIF: a TIFF structure; IFD0 → the Exif IFD (0x8769) and the GPS IFD (0x8825) */
function exif(b, t, end, out) {
  const le = b[t] === 0x49, u16 = o => le ? b[t + o] | (b[t + o + 1] << 8) : (b[t + o] << 8) | b[t + o + 1];
  const u32 = o => (le ? (b[t + o] | (b[t + o + 1] << 8) | (b[t + o + 2] << 16) | (b[t + o + 3] << 24)) : ((b[t + o] << 24) | (b[t + o + 1] << 16) | (b[t + o + 2] << 8) | b[t + o + 3])) >>> 0;
  const ok = o => o >= 0 && t + o < end;
  const read = ifd => { const tags = {}; if (!ok(ifd)) return tags; const n = u16(ifd);
    for (let k = 0; k < n; k++) { const e = ifd + 2 + k * 12; if (!ok(e + 12)) break;
      const tag = u16(e), type = u16(e + 2), cnt = u32(e + 4), size = ({ 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 7: 1, 9: 4, 10: 8 })[type] || 1, at = cnt * size > 4 ? u32(e + 8) : e + 8;
      if (!ok(at)) continue;
      if (type === 2) tags[tag] = str(b, t + at, cnt).replace(/\0.*$/s, "").trim();
      else if (type === 3) tags[tag] = cnt > 1 ? Array.from({ length: cnt }, (_, j) => u16(at + j * 2)) : u16(at);
      else if (type === 4) tags[tag] = u32(at);
      else if (type === 5 || type === 10) tags[tag] = Array.from({ length: Math.min(cnt, 4) }, (_, j) => { const d = u32(at + j * 8 + 4); return d ? u32(at + j * 8) / d : 0; });
    }
    return tags; };
  const i0 = read(u32(4)), ex = i0[0x8769] ? read(i0[0x8769]) : {}, gps = i0[0x8825] ? read(i0[0x8825]) : {};
  const date = ex[0x9003] || ex[0x9004] || i0[0x0132];
  if (date && /^\d{4}:\d\d:\d\d/.test(date) && !date.startsWith("0000")) out.date = out.date || date.replace(/^(\d{4}):(\d\d):(\d\d)[ T]?/, "$1-$2-$3T");
  if (i0[0x010F]) out.make = i0[0x010F]; if (i0[0x0110]) out.model = i0[0x0110];
  if (ex[0xA434]) out.lens = ex[0xA434];
  if (ex[0x829D]) out.f = ex[0x829D][0]; if (ex[0x829A]) out.exp = ex[0x829A][0];
  if (ex[0x8827] != null) out.iso = Array.isArray(ex[0x8827]) ? ex[0x8827][0] : ex[0x8827];
  if (ex[0x920A]) out.mm = ex[0x920A][0];
  if (i0[0x010E] && !out.desc) out.desc = i0[0x010E];
  const dms = a => Array.isArray(a) && a.length >= 3 ? a[0] + a[1] / 60 + a[2] / 3600 : null;
  const lat = dms(gps[2]), lon = dms(gps[4]);
  if (lat != null && lon != null && (lat || lon)) { out.lat = gps[1] === "S" ? -lat : lat; out.lon = gps[3] === "W" ? -lon : lon; }
}

/* XMP: RDF/XML; values as attributes (xmp:Rating="4") or elements (<dc:subject><rdf:Bag><rdf:li>…) */
function xmp(s, out) {
  const val = n => { const a = s.match(new RegExp(`${n}="([^"]*)"`)); if (a) return dec(a[1]); const e = s.match(new RegExp(`<${n}>([^<]*)</${n}>`)); return e ? dec(e[1]) : null; };
  const list = n => { const e = s.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)); return e ? [...e[1].matchAll(/<rdf:li[^>]*>([^<]*)<\/rdf:li>/g)].map(m => dec(m[1])) : []; };
  const kw = [...list("dc:subject"), ...list("lr:hierarchicalSubject").map(k => k.split("|").pop())];
  if (kw.length) out.keywords = [...(out.keywords || []), ...kw];
  const r = val("xmp:Rating"); if (r != null && +r > 0) out.rating = Math.min(5, +r);
  const l = val("xmp:Label"); if (l) out.label = l;
  const ti = list("dc:title")[0]; if (ti) out.title = ti;
  const de = list("dc:description")[0]; if (de) out.desc = de;
  const city = val("photoshop:City") || val("Iptc4xmpCore:Location"), country = val("photoshop:Country") || val("Iptc4xmpCore:CountryName");
  if (city) out.city = city; if (country) out.country = country;
  const d = val("exif:DateTimeOriginal") || val("photoshop:DateCreated") || val("xmp:CreateDate");
  if (d && !out.date && /^\d{4}-\d\d-\d\d/.test(d)) out.date = d;
  // exif:GPSLatitude="52,22.5N" (degrees, decimal minutes, direction)
  const g = v => { const m = v && v.match(/^(\d+),(\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?))?([NSEW])$/); if (!m) return null; const x = +m[1] + +m[2] / 60 + (m[3] ? +m[3] / 3600 : 0); return /[SW]/.test(m[4]) ? -x : x; };
  if (out.lat == null) { const la = g(val("exif:GPSLatitude")), lo = g(val("exif:GPSLongitude")); if (la != null && lo != null) { out.lat = la; out.lon = lo; } }
}
const dec = v => v.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").trim();

/* IPTC in the Photoshop block: 8BIM resources, 0x0404 holds IPTC datasets 0x1C <record> <dataset> <len16> <data> */
function iptc(b, s, end, out) {
  let i = s; const utf = new TextDecoder();
  while (i + 12 < end && str(b, i, 4) === "8BIM") {
    const id = (b[i + 4] << 8) | b[i + 5], nl = b[i + 6], name = nl + 1 + ((nl + 1) % 2), sz = ((b[i + 6 + name] << 24) | (b[i + 7 + name] << 16) | (b[i + 8 + name] << 8) | b[i + 9 + name]) >>> 0, d = i + 10 + name;
    if (id === 0x0404) { let j = d; const kw = [];
      while (j + 5 <= Math.min(end, d + sz) && b[j] === 0x1C) { const rec = b[j + 1], ds = b[j + 2], l = (b[j + 3] << 8) | b[j + 4], v = utf.decode(b.subarray(j + 5, j + 5 + l)).trim();
        if (rec === 2) { if (ds === 25) kw.push(v); else if (ds === 5 && !out.title) out.title = v; else if (ds === 120 && !out.desc) out.desc = v; else if (ds === 90 && !out.city) out.city = v; else if (ds === 101 && !out.country) out.country = v; }
        j += 5 + l; }
      if (kw.length) out.keywords = [...(out.keywords || []), ...kw]; }
    i = d + sz + (sz % 2);
  }
}

/** kilometres between two positions (haversine) */
export function km(a, b, c, d) { const r = x => x * Math.PI / 180, h = Math.sin(r(c - a) / 2) ** 2 + Math.cos(r(a)) * Math.cos(r(c)) * Math.sin(r(d - b) / 2) ** 2; return 12742 * Math.asin(Math.sqrt(h)); }
