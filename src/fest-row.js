// What stands on the cards on a holiday: <hcn-festrow cfg='{"day":"christmas"}'>, inside the row of cards itself, so it scrolls along
// with them and the buttons of a card in edit mode lie over it. One picture per card, drawn once: nothing on the cards moves by itself.
// A picture follows its card's width and its corners, and comes along when the card moves (coming in, lifted under the pointer, pressed).
// fest.js decides what day it is, fest-cards.js draws.
import { clamp } from "./land-kit.js";
import { capPic } from "./fest-cards.js";
import { rectOf } from "./util.js";

const SIDE = 18;   // room beside a card, less than the margin of a phone's page
class FestRow extends HTMLElement {
  static observedAttributes = ["cfg"];
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({ mode: "open" }).innerHTML = "<style>:host{position:absolute;left:0;top:0;width:0;height:0}canvas{position:absolute;left:0;top:0;pointer-events:none;opacity:0}</style>";
    this.o = JSON.parse(this.getAttribute("cfg") || "{}"); this.pics = new Map(); const row = this.row = this.parentElement, soon = () => this.soon();
    this.ro = new ResizeObserver(soon); this.ro.observe(row); this.mo = new MutationObserver(L => L.every(m => m.type === "attributes" && m.target.classList.contains("card")) ? this.fades() : soon()); this.mo.observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ["class", "style"] });
    this.ran = e => { if (e.target.classList?.contains("card")) this.follow(); }; for (const n of ["transitionrun", "animationstart"]) row.addEventListener(n, this.ran);
    this.iv = setInterval(soon, 5000); this.follow();   // now and then, for what the observers don't see (the minute on the clock, the title above the cards)
  }
  disconnectedCallback() { this.ro?.disconnect(); this.mo?.disconnect(); clearInterval(this.iv); cancelAnimationFrame(this.raf); this.raf = 0; for (const n of ["transitionrun", "animationstart"]) this.row?.removeEventListener(n, this.ran); for (const c of this.pics.values()) c.remove(); this.pics.clear(); }
  attributeChangedCallback() { if (!this.pics) return; this.o = JSON.parse(this.getAttribute("cfg") || "{}"); this.soon(); }
  soon() { this.raf ||= requestAnimationFrame(() => { this.raf = 0; this.place(); }); }
  /** every frame for as long as a card moves */
  follow() { this.until = performance.now() + 2500; this.soon(); }
  /** how big the figures are: what fits between the title and the cards */
  size(r0, s, h) {
    const page = this.row.parentNode, W = this.getRootNode().host?.clientWidth || innerWidth, phone = W < 901, t = page?.querySelector?.(".title .tl")?.getBoundingClientRect(), wx = page?.querySelector?.(".title :is(.wdg,.wx)")?.getBoundingClientRect(), low = Math.max(t?.bottom || 0, !phone && wx?.height ? wx.bottom : 0);
    return phone ? .62 : clamp(Math.min((low ? (r0 - low) / s : 90) / 56, h / 170), .6, 1.3);
  }
  /** Nova lets a card fade at the ends of the row (_fadeCards in panel.js): the same gradient, from the card's own px to these. While scrolling this is all there is to do */
  fades() { for (const [c, k] of this.pics) { const fm = c.classList.contains("fm") ? c.style.getPropertyValue("--fm").replace(/(-?[\d.]+)px/g, (_, v) => ((v - 64) * k.z + SIDE).toFixed(1) + "px") : "none"; if (k.fm !== fm) { k.fm = fm; k.style.webkitMaskImage = k.style.maskImage = fm; } } }
  place() {
    const { row, pics, o } = this; if (!this.isConnected) return; const rr = row.getBoundingClientRect(), s = rr.width / row.offsetWidth || 1, now = o.at ? new Date(o.at) : new Date(), q = Math.min(2, devicePixelRatio || 1);
    const all = [...row.querySelectorAll(".card")].filter(c => !c.parentElement.closest(".card") && !c.matches(".add,.lift>*,.eslot>*")), top = c => (c.closest(".ecard") || c).offsetTop, y0 = all.length ? top(all[0]) : 0, one = row.querySelector(":scope>.cardrow"), L = all.filter(c => one?.offsetWidth ? one.contains(c) : Math.abs(top(c) - y0) < 4);   // only the top row: the next one has no room above it
    let moving = false; for (const [c, k] of pics) if (!L.includes(c)) { k.remove(); pics.delete(c); }
    L.forEach((c, i) => {
      const r = rectOf(c), cs = getComputedStyle(c), w = r.width / s, h = r.height / s; if (w < 40) return; let k = pics.get(c); const run = c.getAnimations().some(a => a.playState === "running"); moving ||= run;
      if (!k || !run && !c.matches(":active")) {   // drawn again only when the card has another size or other corners, not while it is pressed
        const z = parseFloat(cs.zoom) || 1, rad = v => Math.min(v.includes("%") ? parseFloat(v) / 100 * w : (parseFloat(v) || 0) * z, w / 2, h / 2), l = rad(cs.borderTopLeftRadius), e = rad(cs.borderTopRightRadius); if (!k || !this.k || !run) this.k = i && this.k || Math.round(this.size(r.top, s, h) * 20) / 20;
        const key = [o.day, Math.round(w * 4), l.toFixed(1), e.toFixed(1), this.k, i, q, o.day === "newyear" && i % 4 === 0 ? now.getHours() * 60 + now.getMinutes() : 0].join("|");
        if (!k) { k = document.createElement("canvas"); pics.set(c, k); this.shadowRoot.append(k); }
        if (k.key !== key) { const T = Math.ceil(92 * this.k), B = Math.ceil(Math.max(l, e) + 30); k.key = key; k.w = w; k.T = T; k.z = z; k.width = Math.ceil((w + 2 * SIDE) * q); k.height = (T + B) * q; k.style.width = k.width / q + "px"; k.style.height = T + B + "px"; k.style.transformOrigin = `${SIDE}px ${T}px`; const g = k.getContext("2d"); g.scale(q, q); g.translate(SIDE, T); capPic(g, o.day, { w, l, r: e, k: this.k, i, now }); }
      }
      const st = k.style, set = (n, v) => { if (st[n] !== v) st[n] = v; }; set("transform", `translate(${((r.left - rr.left) / s + row.scrollLeft - SIDE).toFixed(2)}px,${((r.top - rr.top) / s + row.scrollTop - k.T).toFixed(2)}px) scale(${(w / k.w).toFixed(4)})`); set("opacity", cs.opacity);
    });
    this.fades();
    if (moving && performance.now() < this.until) this.soon();
  }
}
if (!customElements.get("hcn-festrow")) customElements.define("hcn-festrow", FestRow);
