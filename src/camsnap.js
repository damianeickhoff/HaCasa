// <hcn-cam-snap>: a camera snapshot that refreshes without flicker.
// The old frame stays on screen while the next one downloads; the swap happens only
// after the new image has fully loaded (and decoded), with a short cross-fade.
// With `live` set it shows HA's MJPEG stream (`stream` URL) instead. Refreshing is paused while the tab is hidden. `src` is HA's entity_picture URL
// (its token may rotate; the newest value is used for the next fetch).
//
// Live: an <img> on an MJPEG stream fires `load` once, on the first frame, and nothing at all when the stream
// ends or stalls: the last frame just stays. Home Assistant ends a proxied MJPEG stream (an MJPEG or Frigate
// camera) after 5 minutes, so on its own a live card froze after at most 5 minutes. The stream is therefore
// renewed every LIVE_RENEW ms on a second, hidden <img>, swapped in on its first frame so there is no blank
// moment; and, like the snapshots, it is closed while the tab is hidden or the card is out of view.
// `paused` (the panel's screensaver covering the card) stops both, as an IntersectionObserver cannot see that.
// Each stream is an <hcn-mjpeg> (src/mjpeg.js): taking it out of the page ends its connection, in WebKit too, so a
// stream is closed simply by no longer rendering it. Events: `hcn-frame` (detail {w, h}) on each stream's first frame,
// `hcn-stream-error` when the stream that should be shown fails (it is tried again every few seconds meanwhile).
import { LitElement, html, css, nothing } from "lit";
import { repeat } from "lit/directives/repeat.js";
import "./mjpeg.js";

const INTERVAL = 10000;
const LIVE_RENEW = 60000;
const LIVE_RETRY = 3000;

export class CamSnap extends LitElement {
  static properties = { src: { type: String }, stream: { type: String }, live: { type: Boolean }, paused: { type: Boolean }, interval: { type: Number }, _cur: { state: true }, _prev: { state: true }, _liveSrc: { state: true }, _nextSrc: { state: true } };
  static styles = css`
    :host{display:block;position:absolute;inset:0;overflow:hidden;background:rgba(var(--hc-shade-rgb),.25)}
    img{position:absolute;inset:0;width:100%;height:100%;object-fit:var(--hcn-mjpeg-fit,cover);display:block}
    img.old{animation:out .5s ease-out both}
    hcn-mjpeg{position:absolute;inset:0;display:block}
    hcn-mjpeg.next{opacity:0}
    @keyframes out{to{opacity:0}}
  `;
  constructor() { super(); this.interval = INTERVAL; this.live = false; this.paused = false; this._cur = null; this._prev = null; this._liveSrc = null; this._nextSrc = null; this._gen = 0; this._inView = true; this._onVis = () => { if (document.hidden) this._stop(); else if (this._inView) this._start(true); }; }
  connectedCallback() { super.connectedCallback(); document.addEventListener("visibilitychange", this._onVis);
    // no downloads while scrolled out of view (or on a page that is not shown); with an observer, nothing starts until it has
    // seen the card, so a card below the fold does not open a stream only to close it again
    this._inView = !window.IntersectionObserver; this._start(true);
    if (window.IntersectionObserver) { this._io = new IntersectionObserver(es => { const v = es[es.length - 1].isIntersecting; if (v === this._inView) return; this._inView = v; if (!v) this._stop(); else if (!document.hidden) this._start(true); }); this._io.observe(this); } }
  disconnectedCallback() { super.disconnectedCallback(); document.removeEventListener("visibilitychange", this._onVis); this._io?.disconnect(); this._io = null; this._inView = true; this._stop(); clearTimeout(this._pt); this._gen++; }
  updated(ch) {
    if ((ch.has("live") && ch.get("live") !== undefined) || (ch.has("paused") && ch.get("paused") !== undefined)) this._start(true); // the first values were taken in connectedCallback
    else if (this.live && ch.has("stream") && !this._liveSrc && !this._nextSrc) this._start(true);
    else if (!this.live && ch.has("src") && ch.get("src") !== undefined && !this._cur) this._load();
  }

  // the stream URL with a fresh cache-buster; `stream` carries the newest token (tokens rotate)
  _liveUrl() { return this.stream ? `${this.stream}${this.stream.includes("?") ? "&" : "?"}r=${Date.now()}` : null; }
  // open a new connection next to the shown one; it takes over on its first frame (_liveIn)
  // (a next stream that has not sent a frame yet is replaced, and so closed, not left open)
  _renew() { clearTimeout(this._rt); if (!this.live || this.paused || !this.isConnected || document.hidden || !this._inView) return; const url = this._liveUrl(); if (!url) return; if (this._liveSrc) this._nextSrc = url; else this._liveSrc = url; this._rt = setTimeout(() => this._renew(), LIVE_RENEW); }
  _liveIn(url, el) {
    this.dispatchEvent(new CustomEvent("hcn-frame", { detail: { w: el.naturalWidth, h: el.naturalHeight } }));
    if (url === this._nextSrc) { this._liveSrc = url; this._nextSrc = null; }   // the old stream is no longer rendered: closed
  }
  _liveErr(url) {
    if (url === this._nextSrc) this._nextSrc = null;   // the old stream keeps playing; try again shortly
    else if (url === this._liveSrc) { this._liveSrc = null; this.dispatchEvent(new CustomEvent("hcn-stream-error")); }
    clearTimeout(this._rt); this._rt = setTimeout(() => this._renew(), LIVE_RETRY);
  }

  _start(now) {
    this._stop(); if (this.paused || !this._inView || document.hidden) return;
    if (this.live) { this._renew(); return; }
    if (now) this._load(); this._t = setInterval(() => this._load(), this.interval);
  }
  // also closes the live streams: they are no longer rendered (and a card taken out of the page takes them out with it)
  _stop() { clearInterval(this._t); this._t = null; clearTimeout(this._rt); this._rt = null; this._liveSrc = null; this._nextSrc = null; }

  async _load() {
    if (!this.src || this.paused || document.hidden || !this._inView) return;
    const gen = ++this._gen;
    const url = `${this.src}${this.src.includes("?") ? "&" : "?"}t=${Date.now()}`;
    const img = new Image();
    img.src = url;
    try {
      await img.decode(); // resolves only when the bitmap is ready to paint
    } catch { return; } // keep showing the previous frame on error
    if (gen !== this._gen || !this.isConnected) return;
    this._prev = this._cur; this._cur = url;
    clearTimeout(this._pt); this._pt = setTimeout(() => { this._prev = null; }, 600);
  }

  render() {
    if (this.live) {
      // keyed by URL, so the shown stream keeps its element (and connection) while the next one loads
      const imgs = [this._liveSrc, this._nextSrc].filter(Boolean);
      return repeat(imgs, u => u, u => html`<hcn-mjpeg class=${u === this._nextSrc ? "next" : ""} src=${u} @load=${e => this._liveIn(u, e.currentTarget)} @error=${() => this._liveErr(u)}></hcn-mjpeg>`);
    }
    return html`${this._cur ? html`<img src=${this._cur} alt="">` : nothing}
      ${this._prev ? html`<img class="old" src=${this._prev} alt="">` : nothing}`;
  }
}
if (!customElements.get("hcn-cam-snap")) customElements.define("hcn-cam-snap", CamSnap);
