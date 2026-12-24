// <hcn-mjpeg src=…>: one MJPEG stream (HA's camera_proxy_stream) that can really be closed.
// An <img> on a multipart stream keeps its download open in WebKit (iPhone, iPad, Safari) whatever is done to it:
// removing the element, dropping or changing its src. Each renewal then left a connection behind, up to the browser's
// 6 per host, after which other requests to Home Assistant wait too. Removing an <iframe> ends every download of its
// document, in WebKit and in Chromium; so each stream gets a small blank iframe of its own, and goes with it.
// The element fires `load` on the first frame and `error` like an <img>; `naturalWidth`/`naturalHeight` are the frame's.
// One element is one stream: for another URL, make another element (as <hcn-cam-snap> does, to swap without a blank moment).
const DOC = "<!doctype html><style>:root{color-scheme:normal}html,body{margin:0;height:100%;overflow:hidden;background:transparent}"
  + "img{display:block;width:100%;height:100%;object-fit:var(--fit,cover)}</style><body>";

export class Mjpeg extends HTMLElement {
  get naturalWidth() { return this._img?.naturalWidth || 0; }
  get naturalHeight() { return this._img?.naturalHeight || 0; }
  connectedCallback() { this._open(); }
  disconnectedCallback() { this._shut(); }
  _open() {
    const src = this.getAttribute("src");
    if (this._f || !src) return;
    // the iframe's own color-scheme matches its document's, or browsers paint it an opaque backdrop
    const f = this._f = document.createElement("iframe");
    f.setAttribute("aria-hidden", "true"); f.tabIndex = -1;
    f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0;pointer-events:none;background:transparent;color-scheme:normal";
    this.append(f);
    const d = f.contentDocument; if (!d) return;
    d.open(); d.write(DOC); d.close();
    d.documentElement.style.setProperty("--fit", getComputedStyle(this).getPropertyValue("--hcn-mjpeg-fit").trim() || "cover");
    const img = this._img = d.createElement("img");
    img.alt = "";
    img.addEventListener("load", () => this.dispatchEvent(new Event("load")));
    img.addEventListener("error", () => this.dispatchEvent(new Event("error")));
    img.src = new URL(src, document.baseURI).href;   // the iframe's own address is about:blank
    d.body.append(img);
  }
  _shut() { this._img?.removeAttribute("src"); this._f?.remove(); this._f = this._img = null; }
}
if (!customElements.get("hcn-mjpeg")) customElements.define("hcn-mjpeg", Mjpeg);
