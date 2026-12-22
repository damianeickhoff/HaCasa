// What the three media pages (Library, Photos, Music) share: one line of plain text tabs with the filters beside it, the
// stage (the artwork in full colour in a frame, the title and the buttons on it), one strong button with quiet ones next to
// it, the fade under the top bar while the page scrolls, and the page background: the artwork of the page, blurred once.
// The class names are the pages' own (.mst, .mbtns, .mbar …), so the rules for the room pages' pills and bars stay out of it.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "../i18n.js";
import { INK, ALIASES } from "../tokens.js";
import { vpW } from "../util.js";

const stop = ev => ev.stopPropagation();

/** the tabs [[key, name]]: what fits beside the filters (which take `beside` px), the rest under "More"; on a phone all of
 *  them, in a row to swipe. The widths are estimated from the names: measuring would take a second draw on every change */
const tabW = ([, l]) => 34 + String(l).length * 7.6;
export function tabs(list, cur, go, beside = 0) {
  const w = vpW(), room = w <= 900 ? Infinity : w * .84 - beside - 20, open = list.find(v => v[0] === cur);
  let main = list, rest = [];
  if (list.reduce((a, v) => a + tabW(v), 0) > room) {
    let left = room - 92 - (open ? tabW(open) : 0), full = false;
    main = list.filter(v => { if (v === open) return true; if (full || tabW(v) > left) { full = true; return false; } left -= tabW(v); return true; });
    rest = list.filter(v => !main.includes(v));
  }
  return html`<div class="mtabs" role="tablist">${main.map(([k, l]) => html`<button role="tab" aria-selected=${k === cur ? "true" : "false"} class=${k === cur ? "on" : ""} @click=${ev => { stop(ev); go(k); }}>${l}</button>`)}
    ${rest.length ? html`<label class="mmore" title=${rest.map(([, l]) => l).join(", ")}>${t("Meer")}<ha-icon icon="mdi:chevron-down"></ha-icon>
      <select @change=${e => { const v = e.target.value; e.target.value = ""; if (v) go(v); }}><option value="" selected disabled>${t("Meer")}</option>${rest.map(([k, l]) => html`<option value=${k}>${l}</option>`)}</select></label>` : nothing}</div>`;
}
/** the search field; live: every key counts (a filter on what is there), else Enter or leaving the field (a request) */
export const searchField = (q, go, { live = false, hint = t("Zoeken") } = {}) => html`<label class=${classMap({ msrch: true, has: !!q })}><ha-icon icon="mdi:magnify"></ha-icon>
  <input type="search" placeholder=${hint} .value=${q || ""} @input=${ev => { if (live) go(ev.target.value); }} @change=${ev => { if (!live) go(ev.target.value); }}
    @keydown=${ev => { ev.stopPropagation(); if (ev.key === "Enter") go(ev.target.value); if (ev.key === "Escape") { ev.target.value = ""; go(""); } }}>
  ${q ? html`<button class="mclr" title=${t("Wissen")} @click=${ev => { ev.preventDefault(); go(""); }}><ha-icon icon="mdi:close"></ha-icon></button>` : nothing}</label>`;

/** the page scrolls under the top bar: from the first pixels on it fades out there, and .past says that its top (the player,
 *  the stage) is out of view. On the element itself, so scrolling costs no new page */
export const lvScroll = ev => { const el = ev.currentTarget, y = el.scrollTop, top = el.querySelector(".mvtop,.mst");
  el.classList.toggle("scr", y > 8); el.classList.toggle("past", y > (top ? top.offsetTop + top.offsetHeight * .7 - 100 : 260)); };
export const topFade = html`<i class="lvtop"></i>`;

/* the page background: the artwork drawn small (96 px) into a canvas and blurred there once (three box passes ≈ a gaussian),
   instead of a full-screen filter:blur on every paint. Its colours are made a little stronger and, in a dark look, as dark as
   white text needs, so a white cover does not turn the page grey. A picture from a site that does not let a page read it
   keeps the CSS blur (.mublur) */
const SOFT = new Map(), SZ = 96;   // [look +] picture → its blurred copy (a data url), or "" when it can not be made
let last = "";
function make(p, u, key) {
  SOFT.set(key, null);
  let same = false; try { same = /^data:/.test(u) || new URL(u, location.href).origin === location.origin; } catch {}
  const light = key[0] === "l", im = new Image(), done = v => { SOFT.set(key, v); p.requestUpdate(); };
  if (!same) im.crossOrigin = "anonymous";
  im.onload = () => done(blurred(im, light)); im.onerror = () => done(""); im.src = u;
}
const keyFor = (p, u) => (p.classList?.contains("nlight") ? "l" : "d") + u;
/** for the whole page: while it is made the last one stays (the panel fades the new one in) */
export function soft(p, u) {
  if (!u) return "";
  const key = keyFor(p, u), v = SOFT.get(key); if (v) return last = v; if (v === "") return u;
  if (!SOFT.has(key)) make(p, u, key);
  return last || u;
}
/** for a part of the page: "" until it is there */
export function softNow(p, u) { if (!u) return ""; const key = keyFor(p, u); if (!SOFT.has(key)) make(p, u, key); return SOFT.get(key) || ""; }
function blurred(im, light) {
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = SZ; const x = cv.getContext("2d");
    const w = im.naturalWidth || SZ, h = im.naturalHeight || SZ, s = Math.min(w, h);   // the middle square, like background-size:cover
    x.imageSmoothingQuality = "high"; x.drawImage(im, (s - w) / 2 * SZ / s, (s - h) / 2 * SZ / s, w * SZ / s, h * SZ / s);
    const d = x.getImageData(0, 0, SZ, SZ), px = d.data, N = SZ * SZ, R = 4, tmp = new Float32Array(N * 3), buf = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) for (let c = 0; c < 3; c++) buf[i * 3 + c] = px[i * 4 + c];
    const pass = (src, dst, horiz) => { for (let a = 0; a < SZ; a++) for (let c = 0; c < 3; c++) { let sum = 0;
      const at = k => { const q = Math.max(0, Math.min(SZ - 1, k)); return (horiz ? a * SZ + q : q * SZ + a) * 3 + c; };
      for (let k = -R; k <= R; k++) sum += src[at(k)];
      for (let b = 0; b < SZ; b++) { dst[(horiz ? a * SZ + b : b * SZ + a) * 3 + c] = sum / (2 * R + 1); sum += src[at(b + R + 1)] - src[at(b - R)]; } } };
    for (let n = 0; n < 3; n++) { pass(buf, tmp, true); pass(tmp, buf, false); }
    const lum = i => 0.2126 * buf[i * 3] + 0.7152 * buf[i * 3 + 1] + 0.0722 * buf[i * 3 + 2];
    let top = 0; for (let i = 0; i < N; i++) top = Math.max(top, lum(i));
    const k = light ? .95 : Math.min(.95, 118 / Math.max(1, top));   // the brightest spot decides: white text stands on it too
    for (let i = 0; i < N; i++) { const l = lum(i); for (let c = 0; c < 3; c++) px[i * 4 + c] = (l + (buf[i * 3 + c] - l) * 1.5) * k; px[i * 4 + 3] = 255; }
    x.putImageData(d, 0, 0); return cv.toDataURL("image/jpeg", 0.92);
  } catch { return ""; }   // the picture may not be read after all: the CSS blur
}

/** white ink for text that always stands on a picture, whatever the theme does with the page's ink */
export const ONART = `--hc-ink-rgb:255,255,255;--hc-ink-inverse-rgb:29,29,31;--icof:none;${INK}${ALIASES}color:var(--hc-ink)`;

export const stageStyles = `
  .bg.mublur{inset:-6%;filter:blur(44px) saturate(1.5) brightness(.95);animation:fadeIn .4s ease-out both}   /* no slow zoom: invisible on a blurred picture, and it made every glass element above it re-blur each frame */
  .bg.mublur::after{background:linear-gradient(180deg,rgba(var(--hc-shade-rgb),.45),rgba(var(--hc-shade-rgb),.68))}
  .bg.mublur[style*="data:image/jpeg"]{inset:0;filter:none}   /* blurred already (soft()): just scaled up */
  .bg.mublur[style*="data:image/jpeg"]::after{background:linear-gradient(180deg,rgba(var(--hc-shade-rgb),.1),rgba(var(--hc-shade-rgb),.38))}
  :host(.nlight) .bg.mublur::after,:host(.nlight) .bg.mublur[style*="data:image/jpeg"]::after{background:linear-gradient(180deg,rgb(248 248 248 / .62) 0%,rgb(248 248 248 / .78) 42%,rgb(248 248 248 / .9) 78%)}   /* literal: Nova light has dark text: the same veil in light */

  /* what scrolls away under the top bar fades out there */
  .lvtop{position:absolute;left:0;right:0;top:0;height:calc(118px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));z-index:2;pointer-events:none;opacity:0;transition:opacity .2s;
    backdrop-filter:blur(var(--hc-blur-strong));-webkit-backdrop-filter:blur(var(--hc-blur-strong));background:rgba(var(--hc-shade-rgb),.28);-webkit-mask-image:linear-gradient(black 62%,transparent);mask-image:linear-gradient(black 62%,transparent)}   /* literal: a mask, not a colour */
  :host(.nlight) .lvtop{background:rgb(248 248 248 / .5)}   /* literal: as the page's own light veil */
  :host(.calm) .lvtop{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(var(--hc-shade-rgb),.6)}
  :host(.nlight.calm) .lvtop{background:rgb(248 248 248 / .9)}   /* literal: the same */
  .lv.scr~.lvtop{opacity:1}

  /* tabs and filters: one line of text, only the open tab is filled */
  .mbar{display:flex;align-items:center;gap:8px 20px;min-height:42px;margin-bottom:22px}
  .mtabs{display:flex;align-items:center;gap:2px;min-width:0;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
  .mtabs::-webkit-scrollbar{display:none}
  .mtabs button,.mmore{flex:none;display:inline-flex;align-items:center;gap:4px;height:40px;padding:0 16px;border:0;border-radius:999px;background:none;color:var(--hc-ink-2);font:inherit;font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s}
  .mtabs button:hover,.mmore:hover{color:var(--hc-ink);background:var(--hc-fill-2)}
  .mtabs button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .mmore{position:relative} .mmore ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .mmore select,.mbar .mlgen select{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;font:inherit}
  .mtools{flex:none;margin-left:auto;display:flex;align-items:center;gap:2px}
  .mbar .mlgen{position:relative;flex:none;display:inline-flex;align-items:center;gap:7px;height:40px;padding:0 10px;border-radius:999px;color:var(--hc-ink-2);font-size:14px;font-weight:600;white-space:nowrap;cursor:pointer}
  .mbar .mlgen>span{max-width:16ch;overflow:hidden;text-overflow:ellipsis}
  .mbar .mlgen:hover{color:var(--hc-ink);background:var(--hc-fill-2)}
  .mbar .mlgen.on{color:var(--hc-ink);background:var(--hc-fill-6)}
  .mbar .mlgen ha-icon{--mdc-icon-size:18px;width:18px;height:18px} .mbar .mlgen .dd{--mdc-icon-size:16px;width:16px;height:16px;margin-left:-3px;opacity:.7}
  .msrch{flex:none;display:flex;align-items:center;gap:8px;box-sizing:border-box;width:clamp(170px,17vw,260px);height:40px;margin-left:8px;padding:0 6px 0 14px;border-radius:999px;background:var(--hc-fill-4);color:var(--hc-ink);cursor:text}
  .msrch:focus-within{background:var(--hc-fill-6)}
  .msrch>ha-icon{flex:none;--mdc-icon-size:18px;width:18px;height:18px;color:var(--hc-ink-2)}
  .msrch input{flex:1;min-width:0;border:0;background:none;outline:none;color:inherit;font:inherit;font-size:15px}
  .msrch input::placeholder{color:var(--hc-ink-3)} .msrch input::-webkit-search-cancel-button{display:none}
  .mclr{flex:none;display:grid;place-items:center;width:30px;height:30px;padding:0;border:0;border-radius:50%;background:none;color:inherit;cursor:pointer} .mclr ha-icon{--mdc-icon-size:17px;width:17px;height:17px}

  /* the stage */
  .mst{position:relative;isolation:isolate;overflow:hidden;display:flex;align-items:flex-end;box-sizing:border-box;min-height:clamp(360px,56vh,600px);padding:clamp(24px,2.8vw,44px);border-radius:var(--hc-radius-2xl);background:rgba(var(--hc-pane-rgb),.5);box-shadow:var(--hc-shadow-float);${ONART}}
  .mstbg{position:absolute;inset:0;z-index:-2;width:100%;height:100%;object-fit:cover;object-position:center 30%;animation:fadeIn .5s ease both}
  .mst::after,.pstb::after{content:"";position:absolute;inset:0;z-index:-1;pointer-events:none;background:linear-gradient(to top,rgba(var(--hc-shade-rgb),.8),rgba(var(--hc-shade-rgb),.42) 34%,rgba(var(--hc-shade-rgb),0) 72%),linear-gradient(to right,rgba(var(--hc-shade-rgb),.42),rgba(var(--hc-shade-rgb),.3) 22%,rgba(var(--hc-shade-rgb),.12) 48%,rgba(var(--hc-shade-rgb),.03) 66%,rgba(var(--hc-shade-rgb),0) 82%)}
  .mstc{min-width:0;max-width:min(760px,100%)}
  .mstpos{flex:none;align-self:center;margin-left:auto;height:clamp(270px,42vh,450px);aspect-ratio:2/3;object-fit:cover;border-radius:var(--hc-radius-lg);box-shadow:var(--hc-shadow-modal)}
  .mst:has(.mstpos){gap:40px}
  .meye{display:flex;flex-wrap:wrap;align-items:center;gap:2px 0;font-size:14px;font-weight:600;color:var(--hc-ink-2)}
  .meye>span+span::before{content:"";display:inline-block;width:4px;height:4px;margin:0 9px;border-radius:50%;background:currentColor;opacity:.6;vertical-align:middle}
  .mh1{margin:8px 0 10px -.03em;font-size:clamp(40px,5vw,78px);font-weight:600;letter-spacing:-.035em;line-height:1.02;overflow-wrap:anywhere;text-wrap:balance;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;padding-bottom:.08em}
  .mh1.long{font-size:clamp(34px,3.9vw,58px)} .mh1.xlong{font-size:clamp(28px,3vw,44px);letter-spacing:-.025em}
  .msub{font-size:17px;line-height:1.4;color:var(--hc-ink-2)}

  /* one strong button, the others quiet */
  .mbtns{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:22px}
  .mbtns>button,.mbtns>label{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:9px;box-sizing:border-box;height:46px;padding:0 18px 0 15px;border:0;border-radius:999px;background:var(--hc-fill-6);color:var(--hc-ink);font:inherit;font-size:15px;font-weight:600;white-space:nowrap;cursor:pointer;backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));transition:background .2s}
  .mbtns>button:hover,.mbtns>label:hover{background:var(--hc-fill-7)}
  .mbtns>button:is(.mpri,.mlplay){padding:0 26px 0 19px;background:var(--hc-accent);color:var(--hc-on-accent);font-weight:700;backdrop-filter:none;-webkit-backdrop-filter:none}
  .mbtns>button:is(.mpri,.mlplay):hover{filter:brightness(1.08)}
  .mbtns>button:is(.round,.fav){width:46px;padding:0}
  .mbtns>button.on{background:var(--hc-ink);color:var(--hc-ink-inverse)} .mbtns>button.on ha-icon[icon="mdi:heart"]{color:var(--hc-alert)}
  .mbtns ha-icon{--mdc-icon-size:20px;width:20px;height:20px} .mbtns .mlplay ha-icon,.mbtns .mpri ha-icon{--mdc-icon-size:23px;width:23px;height:23px} .mbtns .dd{--mdc-icon-size:17px;width:17px;height:17px;margin-left:-3px;opacity:.7}
  .mbtns select{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer;font:inherit}
  .mbtns select option,.mbar select option,.mmove select option{color:#16171a;background:#fff}   /* literal: the browser's own list, always dark on light */
  .mback{display:inline-flex;align-items:center;gap:8px;height:40px;margin-left:-10px;padding:0 16px 0 10px;border:0;border-radius:999px;background:none;color:var(--hc-ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
  .mback:hover{background:var(--hc-fill-2)} .mback ha-icon{--mdc-icon-size:20px;width:20px;height:20px}

  /* a slider: a thin line that fills, --v in percent */
  .mrng{-webkit-appearance:none;appearance:none;flex:1;min-width:0;height:22px;margin:0;background:linear-gradient(90deg,var(--hc-ink) var(--v),var(--hc-track) var(--v)) center / 100% 5px no-repeat;border-radius:0;cursor:pointer;outline-offset:4px}
  .mrng::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:var(--hc-ink);box-shadow:0 1px 5px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)))}
  .mrng::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:var(--hc-ink)}
  .mrng::-moz-range-track{background:none}

  @media (max-width:900px){
    .mbar{flex-wrap:wrap;gap:8px;margin-bottom:16px}
    .mtabs{flex:1 0 100%;margin:0 calc(-1 * var(--pad));padding:0 var(--pad);flex-basis:calc(100% + 2 * var(--pad));box-sizing:border-box}
    .mtabs button{height:38px;padding:0 14px}
    .mtools{flex:1 1 100%;margin:0 calc(-1 * var(--pad));padding:0 var(--pad);overflow-x:auto;scrollbar-width:none} .mtools::-webkit-scrollbar{display:none}
    .mtools .mlgen{background:var(--hc-fill-3);margin-right:4px;height:38px}
    .msrch{flex:1 0 180px;width:auto;margin-left:0;order:-1;margin-right:6px}
    .mst{min-height:min(56vh,440px);padding:20px}
    .mst::after,.pstb::after{background:linear-gradient(to top,rgba(var(--hc-shade-rgb),.86),rgba(var(--hc-shade-rgb),.5) 45%,rgba(var(--hc-shade-rgb),0) 85%)}
    .mstpos{display:none}
    .mh1{font-size:clamp(32px,9vw,48px)} .mh1.long{font-size:clamp(28px,7.4vw,38px)} .mh1.xlong{font-size:clamp(24px,6.2vw,32px)}
    .msub{font-size:15px}
    .mbtns{gap:8px;margin-top:16px}
    .mbtns>button,.mbtns>label{height:42px;font-size:14px;padding:0 15px 0 12px} .mbtns>button:is(.round,.fav){width:42px;padding:0} .mbtns>button:is(.mpri,.mlplay){padding:0 20px 0 14px}
    .lvtop{height:calc(84px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))}
  }
`;
