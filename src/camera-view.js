import { html } from "lit";
import { camStream } from "./cards.js";
import { t } from "./i18n.js";
import { unavailable } from "./util.js";

// Home Assistant lazily loads its player with the picture cards.
let camAsk = null;
function haCamPlayer(p) {
  if (customElements.get("ha-camera-stream")) return true;
  if (!camAsk && window.loadCardHelpers) camAsk = window.loadCardHelpers().then(h => {
    h.createCardElement({ type: "picture-entity", entity: "camera.hacasa", camera_view: "live" });
    return Promise.race([customElements.whenDefined("ha-camera-stream"), new Promise((_, no) => setTimeout(no, 8000))]);
  }).then(() => p.requestUpdate()).catch(() => {});
  return false;
}

export function cameraView(p, s, { liveFailed = false, onError, snapshotFallback = false } = {}) {
  const picture = s?.attributes?.entity_picture;
  const live = camStream(s);
  if (!unavailable(s) && ((s.attributes.supported_features & 2) || liveFailed) && haCamPlayer(p)) {
    return html`<ha-camera-stream class="stream" .hass=${p.hass} .stateObj=${s} controls muted></ha-camera-stream>`;
  }
  if (snapshotFallback && unavailable(s)) return html`<p class="sub">${t("Geen beeld beschikbaar")}</p>`;
  if (live && (!snapshotFallback || !liveFailed)) {
    return html`<div class="stream camlive"><hcn-cam-snap .live=${true} .stream=${live}
      @hcn-frame=${e => { const { w, h } = e.detail; if (w && h) e.currentTarget.parentElement.style.aspectRatio = `${w} / ${h}`; }}
      @hcn-stream-error=${onError}></hcn-cam-snap></div>`;
  }
  if (snapshotFallback && picture) return html`<div class="stream camlive" role="img" aria-label=${t("Neerslagradar")}><hcn-cam-snap .src=${picture}></hcn-cam-snap></div>`;
  return html`<div class="sub">${t("Geen beeld beschikbaar")}</div>`;
}
