// Built-in backgrounds: soft, abstract colour fields for pages without a photo of their own (or for people who'd rather not
// use one). They are drawn in the browser, so no image files ship with HaCasa: a few blurred blobs of colour on a small
// canvas, scaled up smoothly, with a fine grain so the gradients don't band. A page stores "hacasa:<id>"; the drawn picture
// becomes a blob: address that the page background uses like any photo. Light ones get dark text in the Classic theme.
// On the page they move (<hcn-abs>, below): the blobs each wander along their own path. Page settings → Background has a
// switch for it (bgMove: "off").
// The live landscapes of the screensaver are backgrounds from HaCasa too ("hacasa:art-lake"): they are
// drawn by <hcn-land> (saver-land.js), moving or not, and count as a photo for everything that looks at the tone.
import { quiet, resting, onRest } from "./rest.js";
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { isLand, landName, landPic, landUrl, landLayer } from "./saver-land.js";

/** [colour, x, y, radius] with x, y and the radius as a fraction of the width */
export const ABSTRACTS = () => [
  { id: "peach", name: t("Perzik"), tone: "light", base: "#f6ebe4", blobs: [["#f6a68d", .7, .2, .55], ["#f9cdbd", .28, .12, .5], ["#f4c79c", .06, .98, .45], ["#e4d3ec", .97, .97, .48], ["#fdf5ee", .42, .58, .4]] },
  { id: "sand", name: t("Zand"), tone: "light", base: "#efe7dc", blobs: [["#e0c9ab", .8, .25, .5], ["#f6eee3", .25, .2, .5], ["#d7bf9f", .1, .95, .45], ["#f2dfc4", .95, .95, .45], ["#fffaf2", .45, .55, .4]] },
  { id: "sage", name: t("Salie"), tone: "light", base: "#e7ece4", blobs: [["#bfd3bb", .2, .25, .55], ["#eef2e7", .7, .15, .5], ["#adc6ae", .88, .85, .45], ["#dfe7cd", .1, .95, .4], ["#f7f9f2", .5, .55, .4]] },
  { id: "mist", name: t("Dauw"), tone: "light", base: "#e9edf2", blobs: [["#c4d2e4", .25, .2, .55], ["#f2f5f9", .75, .2, .5], ["#d4d0ec", .9, .9, .45], ["#bccfe0", .05, .95, .45], ["#fafbfd", .5, .55, .4]] },
  { id: "lavender", name: t("Lavendel"), tone: "light", base: "#eee8f4", blobs: [["#d2c3ec", .75, .22, .55], ["#f6dce8", .2, .15, .5], ["#c6d1f1", .08, .92, .45], ["#efe6f7", .95, .95, .45], ["#fbf8fd", .45, .58, .4]] },
  { id: "peach-dark", name: t("Perzik donker"), tone: "dark", base: "#241512", blobs: [["#bd6650", .7, .2, .55], ["#8f4b42", .28, .12, .5], ["#8d5a2f", .06, .98, .45], ["#573a63", .97, .97, .48], ["#2f1b18", .42, .58, .4]] },
  { id: "dusk", name: t("Schemer"), tone: "dark", base: "#1a1512", blobs: [["#7a5236", .52, .3, .5], ["#a06a43", .55, .24, .22], ["#352821", .1, .85, .5], ["#2a201b", .92, .9, .45], ["#4a382b", .2, .15, .35]] },
  { id: "night", name: t("Nacht"), tone: "dark", base: "#0f131e", blobs: [["#25365e", .3, .22, .55], ["#3a2c57", .85, .78, .45], ["#1b2643", .9, .15, .4], ["#0b0f18", .1, .95, .45], ["#2c4a6e", .4, .3, .2]] },
  { id: "forest", name: t("Woud"), tone: "dark", base: "#111814", blobs: [["#2d4b3b", .3, .3, .55], ["#4d603b", .75, .25, .38], ["#1c2c24", .9, .9, .45], ["#0d1310", .05, .95, .4], ["#3a5a49", .45, .2, .2]] },
  { id: "graphite", name: t("Grafiet"), tone: "dark", base: "#17181a", blobs: [["#3b3d42", .3, .25, .55], ["#4d4842", .78, .3, .38], ["#26282b", .9, .9, .45], ["#111213", .05, .95, .4], ["#55575c", .45, .22, .18]] },
];
/** plain gradients: the look a page gets when it has no photo (styles.js .bg.grad, its hue from the room's name), now to pick
 *  on purpose. Each runs from hsl(hue 26% 36%) top left to hsl(hue+40 22% 13%) bottom right, like the default; the light
 *  ones ("grad-<id>-light", for light mode) from a pale tint of the same hue to a soft pastel */
const HUES = () => [
  ["slate", t("Leisteen"), 210], ["ocean", t("Oceaan"), 190], ["teal", t("Groenblauw"), 165], ["moss", t("Mos"), 120], ["olive", t("Olijf"), 75],
  ["amber", t("Amber"), 30], ["rose", t("Roos"), 345], ["plum", t("Pruim"), 280], ["indigo", t("Indigo"), 240],
];
export const GRADIENTS = () => [
  ...HUES().map(([id, name, hue]) => ({ id: "grad-" + id, name, tone: "dark", grad: hue })),
  ...HUES().map(([id, name, hue]) => ({ id: "grad-" + id + "-light", name, tone: "light", grad: hue, light: true })),
];
const PRE = "hacasa:";
export const isAbstract = v => typeof v === "string" && v.startsWith(PRE);
const find = v => isAbstract(v) ? [...ABSTRACTS(), ...GRADIENTS()].find(a => a.id === v.slice(PRE.length)) || null : null;
export const abstractTone = v => find(v)?.tone || null;
export const abstractName = v => isLand(v) ? landName(v) : find(v)?.name || "";

const URLS = new Map(), BUSY = new Set();
/** a gradient at 160° like the CSS one: the line through the middle, as long as CSS makes it for that angle */
function linear(c, w, h, hue, light) {
  const r = 160 * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r), len = Math.abs(w * dx) + Math.abs(h * dy);
  const g = c.createLinearGradient(w / 2 - dx * len / 2, h / 2 - dy * len / 2, w / 2 + dx * len / 2, h / 2 + dy * len / 2);
  if (light) { g.addColorStop(0, `hsl(${hue} 50% 93%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360} 42% 79%)`); }
  else { g.addColorStop(0, `hsl(${hue} 26% 36%)`); g.addColorStop(1, `hsl(${(hue + 40) % 360} 22% 13%)`); }
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
/** one soft blob: full colour in the middle, then (1 - d²)², which has no hard tip and no visible rim. hex: #rrggbb */
const FALL = [[0, "ff"], [.125, "f7"], [.25, "e0"], [.375, "bc"], [.5, "8f"], [.625, "5f"], [.75, "31"], [.875, "0e"], [1, "00"]];
function blob(c, w, h, hex, x, y, r) {
  const g = c.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * w);
  for (const [o, a] of FALL) g.addColorStop(o, hex + a);
  c.fillStyle = g; c.fillRect(0, 0, w, h);
}
/** small: only the 160 px picture, without the upscale and the grain (the quick version) */
function draw(a, w, h, small) {
  const sw = 160, sh = Math.round(sw * h / w), s = document.createElement("canvas"); s.width = sw; s.height = sh;
  const c = s.getContext("2d"); c.fillStyle = a.base || "#000"; c.fillRect(0, 0, sw, sh);
  if (a.grad != null) linear(c, sw, sh, a.grad, a.light);
  for (const [col, x, y, r] of a.blobs || []) blob(c, sw, sh, col, x, y, r);
  if (small) return s;
  // scaled up in two steps: smooth, no blocks
  const m = document.createElement("canvas"); m.width = sw * 4; m.height = sh * 4;
  const mc = m.getContext("2d"); mc.imageSmoothingQuality = "high"; mc.drawImage(s, 0, 0, m.width, m.height);
  const big = document.createElement("canvas"); big.width = w; big.height = h;
  const bc = big.getContext("2d"); bc.imageSmoothingQuality = "high"; bc.drawImage(m, 0, 0, w, h);
  // a fine grain: without it a soft gradient shows bands on most screens
  const img = bc.getImageData(0, 0, w, h), px = img.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < px.length; i += 4) { const n = (rnd() - .5) * 5; px[i] += n; px[i + 1] += n; px[i + 2] += n; }
  bc.putImageData(img, 0, 0);
  return big;
}
/** a quick small version (no grain, a few ms), shown right away while the full one is drawn: without it a reload showed
 *  the bare page with its text for a moment before the background faded in. The full one then fades in over it (the
 *  same picture, so the swap can't be seen) */
const QUICK = new Map();
function quick(a) {
  if (!QUICK.has(a.id)) {
    try {
      const s = draw(a, 160, 100, true), m = document.createElement("canvas"); m.width = 480; m.height = 300;
      const mc = m.getContext("2d"); mc.imageSmoothingQuality = "high"; mc.drawImage(s, 0, 0, m.width, m.height);
      QUICK.set(a.id, m.toDataURL("image/jpeg", .9));
    } catch { QUICK.set(a.id, ""); }
  }
  return QUICK.get(a.id);
}
/** the address of a built-in background: the quick version until the full one has been drawn (the page redraws then) */
export function abstractUrl(p, v) {
  if (isLand(v)) return landUrl(p, v);
  const a = find(v);
  if (!a) return "";
  if (URLS.has(a.id)) return URLS.get(a.id) || quick(a);
  if (!BUSY.has(a.id)) {
    BUSY.add(a.id);
    // the full drawing takes the main thread for a moment: after the opening fades and when the page is idle, so they don't stutter
    const later = f => setTimeout(() => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1000 }) : f(), 800);
    later(() => {
      try { draw(a, 1920, 1200).toBlob(b => { if (b) URLS.set(a.id, URL.createObjectURL(b)); BUSY.delete(a.id); p?.requestUpdate(); }, "image/jpeg", .92); }
      catch { BUSY.delete(a.id); URLS.set(a.id, ""); }
    });
  }
  return quick(a);
}
/** a small version for the picker, drawn right away */
const THUMBS = new Map();
export function abstractThumb(v) {
  if (isLand(v)) return landPic(v);
  const a = find(v); if (!a) return "";
  if (!THUMBS.has(a.id)) { try { THUMBS.set(a.id, draw(a, 240, 150).toDataURL("image/jpeg", .85)); } catch { THUMBS.set(a.id, ""); } }
  return THUMBS.get(a.id);
}

/* ---------- the moving version ----------
   A small canvas over the still picture, stretched to the page: 128 px wide is enough for something this soft, and working it
   out takes a fraction of a millisecond. 30 pictures a second, and none while the tab is hidden. The time
   comes from the clock, not from when it started: a room switch, the editor's preview and the copy that fades out under a new
   background all show the same moment, so nothing jumps. */
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const hsl = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
const TAU = Math.PI * 2, wave = (s, period, phase) => Math.sin(TAU * (s / period + phase));
/** the picture at a moment (s: seconds) into the pixels px of a w × h canvas. Every blob sways along its own path, a wide slow
 *  sweep with a smaller one on top, and grows and shrinks a little; no two have the same period, so it never visibly
 *  repeats. They are pulled a bit towards the middle, so the ones in the corners come into view. A gradient turns and slides,
 *  with a soft light passing over it. Worked out per pixel: the browser dithers its own canvas gradients, and stretched to
 *  the page that pattern showed as a weave */
function frame(px, w, h, a, s) {
  const G = a.grad != null, from = G ? hsl(a.grad, a.light ? .5 : .26, a.light ? .93 : .36) : rgb(a.base), to = G ? hsl((a.grad + 40) % 360, a.light ? .42 : .22, a.light ? .79 : .13) : from;
  const r = (160 + 42 * wave(s, 31, 0)) * Math.PI / 180, dx = Math.sin(r), dy = -Math.cos(r), len = Math.abs(w * dx) + Math.abs(h * dy), off = .5 - .2 * wave(s, 23, .3);
  const blobs = G ? [[...hsl((a.grad + 20) % 360, a.light ? .7 : .34, a.light ? .97 : .46), (.5 + .42 * wave(s, 27, .1)) * w, (.45 + .4 * wave(s, 19, .6)) * h, (.5 * w) ** -2, a.light ? .85 : .6]]
    : a.blobs.map(([hex, x, y, size], i) => { const p = i * .618, T = 21 + (i * 7) % 13;
      return [...rgb(hex), (.5 + (x - .5) * .8 + .23 * wave(s, T, p) + .07 * wave(s, T * .43, p * 2)) * w, (.5 + (y - .5) * .8 + .27 * wave(s, T * 1.27, p + .25) + .08 * wave(s, T * .51, p * 3)) * h, (size * (1 + .16 * wave(s, T * .8, p + .5)) * w) ** -2, 1]; });
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const m = G ? Math.min(1, Math.max(0, ((x + .5 - w / 2) * dx + (y + .5 - h / 2) * dy) / len + off)) : 0;
    let R = from[0] + (to[0] - from[0]) * m, g = from[1] + (to[1] - from[1]) * m, B = from[2] + (to[2] - from[2]) * m;
    for (const b of blobs) {
      const q = 1 - ((x + .5 - b[3]) ** 2 + (y + .5 - b[4]) ** 2) * b[5]; if (q <= 0) continue;
      const k = q * q * b[6]; R += (b[0] - R) * k; g += (b[1] - g) * k; B += (b[2] - B) * k;
    }
    px[i] = R; px[i + 1] = g; px[i + 2] = B; px[i + 3] = 255;   // a clamped array: rounds by itself
  }
}
let GRAIN;
/** fine grain as a tile, against bands in the stretched gradient (the still picture has it drawn in) */
function grain() {
  if (GRAIN !== undefined) return GRAIN;
  try {
    const n = 128, k = document.createElement("canvas"); k.width = k.height = n;
    const c = k.getContext("2d"), img = c.createImageData(n, n), px = img.data;
    for (let i = 0; i < px.length; i += 4) { px[i] = px[i + 1] = px[i + 2] = Math.random() < .5 ? 0 : 255; px[i + 3] = Math.random() * 6; }
    c.putImageData(img, 0, 0); GRAIN = k.toDataURL();
  } catch { GRAIN = ""; }
  return GRAIN;
}
class Moving extends HTMLElement {
  connectedCallback() {
    const a = find(this.getAttribute("bg")); if (!a) return;
    if (!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = `<style>:host,canvas,i{position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none}canvas{object-fit:cover}i{background:url("${grain()}")}</style><canvas width="128" height="80"></canvas><i></i>`;
    const k = this.shadowRoot.querySelector("canvas"), c = k.getContext("2d", { alpha: false }); if (!c) return;
    const img = c.createImageData(k.width, k.height), paint = () => { frame(img.data, k.width, k.height, a, Date.now() / 1000 % 1e6); c.putImageData(img, 0, 0); };
    let last = 0;
    // the next frame from the screen, or from a timer when the screen holds frames back (seen on iPhones while nobody touches it; land.js does the same)
    const next = () => { cancelAnimationFrame(this._raf); clearTimeout(this._wd); this._raf = requestAnimationFrame(tick); this._wd = setTimeout(() => { if (!quiet() && this.isConnected) tick(performance.now()); }, 160); };
    const tick = now => { if (resting()) return; next(); if (now - last < 31) return; last = now; paint(); };
    this._offRest?.(); this._offRest = onRest(r => { if (!r && this.isConnected) next(); });
    paint(); next();
  }
  disconnectedCallback() { cancelAnimationFrame(this._raf); clearTimeout(this._wd); this._offRest?.(); this._offRest = null; }
}
if (!customElements.get("hcn-abs")) customElements.define("hcn-abs", Moving);
/** does this background move? Not with the page's switch off, the Animations switch off, reduced motion or performance mode */
export const abstractMoves = (p, look) => look?.bgMove !== "off" && !p.classList.contains("still") && !p.classList.contains("calm");
/** what goes inside the page's .bg: the moving version of a built-in background */
export const abstractLayer = (p, v, look) => isLand(v) ? landLayer(p, v, abstractMoves(p, look)) : find(v) && abstractMoves(p, look) ? html`<hcn-abs bg=${v}></hcn-abs>` : nothing;
