// Performance mode (config.perfMode): no live blur behind the cards of the row.
// A card's frosted glass is a backdrop-filter, re-blurred every frame while the row scrolls or the photo drifts —
// the heaviest work on a slow wall tablet. Here the room photo is blurred
// once into a bitmap (canvas, half resolution) and painted behind each card with background-attachment: fixed, so
// it is anchored to the screen, exactly where the photo is: the browser places it in the same frame as the scroll
// (no JavaScript in the scroll path, so it never lags behind the cards). The photo's slow zoom (kb) is off in this
// mode, so the bitmap keeps matching it and the glass that stays live (pills, bars, popups) sits over a still picture
// the browser can cache. The dark wash is not in the bitmap: the value starts with the wash the page shows over the
// photo (.bg::after, the theme's --hc-wash; none on plain backgrounds) as its own layers, and the blur follows the
// theme's --hc-blur, so performance mode looks like the theme.

// the cards' tint sits in a background-image layer here; registered as a colour it can still fade like the original
// background-color does (registerProperty is document-wide, so it also reaches the panel's shadow root)
try { CSS.registerProperty({ name: "--hcn-tint", syntax: "<color>", inherits: false, initialValue: "transparent" }); } catch {}

const S = .5;      // bitmap scale: half resolution is plenty for a 16px blur
const BLUR = 16;   // .card: backdrop-filter: blur(var(--hc-blur)) saturate(1.2); used when the token cannot be read

// Home Assistant hands the panel a new hass at every state change in the house, and each one redraws the page. In performance
// mode the slow-moving things (a power reading, a camera picture, a brightness) wait for each other, at most HOLD ms. What
// goes on or off, opens, arrives or rings is drawn at once, so is everything while someone is using the panel: a short press
// on the doorbell or a motion sensor is never skipped (watchTriggers, saverWatch, followTick look at every redraw).
const HOLD = 1000, AWAKE = 5000;
const SLOW = new Set(["sensor", "number", "input_number", "select", "input_select", "camera", "image", "weather", "sun", "automation", "device_tracker", "update"]);

/** is there something in this hass that can't wait? */
function urgent(p, old, hass) {
  for (const k in hass) if (k !== "states" && hass[k] !== old[k]) return true;   // the connection, the user, areas, the theme …
  const a = old.states, b = hass.states, bells = p.config.home?.doorbell?.triggers || []; let n = 0;
  for (const id in b) {
    n++; const was = a[id], now = b[id];
    if (was === now) continue;
    if (!was || (was.state !== now.state && (!SLOW.has(id.split(".")[0]) || bells.includes(id)))) return true;
  }
  return n !== Object.keys(a).length;
}

/** performance mode: true when the hass the panel just got can wait; it is then drawn within HOLD ms, or with the next
 *  redraw for another reason (takeHass) */
export function holdHass(p, old) {
  const now = Date.now();
  if (!p.config?.perfMode || p.preview || !old || now - (p._lastActivity || 0) < AWAKE || urgent(p, old, p._hass)) { clearTimeout(p._hassT); p._hassT = 0; p._hassAt = now; return false; }
  p._hassT ||= setTimeout(() => { p._hassT = 0; p._hassAt = Date.now(); p.requestUpdate("hass", old); }, Math.max(0, HOLD - (now - (p._hassAt || 0))));
  return true;
}
/** a redraw takes the waiting hass along: true when there was one */
export function takeHass(p) { if (!p._hassT) return false; clearTimeout(p._hassT); p._hassT = 0; p._hassAt = Date.now(); return true; }

const loadImg = src => new Promise((ok, fail) => {
  const img = new Image();
  if (new URL(src, location.href).origin !== location.origin) img.crossOrigin = "anonymous";
  img.onload = () => ok(img); img.onerror = fail; img.src = src;
});

/** blurred picture of a .bg element as a CSS image list (its wash, then the blurred photo); null when the browser cannot
 *  do it (the cards then get a plain see-through background, :host(.flat) in styles.js) */
export async function blurredBg(bg) {
  // iOS / iPadOS (Safari and the Home Assistant app) ignore fixed backgrounds: the bitmap would sit in the wrong place
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)) return null;
  const cs = getComputedStyle(bg), w = bg.offsetWidth, h = bg.offsetHeight, blur = parseFloat(cs.getPropertyValue("--hc-blur")) || BLUR;
  const after = getComputedStyle(bg, "::after"), wash = after.display !== "none" && after.backgroundImage !== "none" ? after.backgroundImage + ", " : "";
  const m = cs.backgroundImage.match(/url\(["']?(.*?)["']?\)/);
  if (!m) return wash + cs.backgroundImage;   // a smooth gradient (no photo): blurring it changes nothing
  const img = await loadImg(m[1]);
  const W = Math.max(1, Math.round(w * S)), H = Math.max(1, Math.round(h * S)), look = cs.getPropertyValue("--bgf") + " " + cs.getPropertyValue("--bgs"), lit = look.match(/brightness\([^)]*\)/)?.[0] || "", own = parseFloat(look.match(/blur\(([\d.]+)px/)?.[1]) || 0;   // the photo's own brightness and blur (page settings)
  const r = Math.hypot(blur, own) * S, p = 2 * r, filter = `blur(${r}px) saturate(1.2)${lit ? " " + lit : ""}`;
  // source with a margin: the photo stretched under the margin, then exactly in place, so the blur has no dark rim
  const src = document.createElement("canvas"); src.width = W + 2 * p; src.height = H + 2 * p;
  const sx = src.getContext("2d"), k = Math.max(W / img.naturalWidth, H / img.naturalHeight);   // background-size: cover
  const dw = img.naturalWidth * k, dh = img.naturalHeight * k;
  sx.drawImage(img, 0, 0, src.width, src.height);
  sx.drawImage(img, p + (W - dw) / 2, p + (H - dh) / 2, dw, dh);   // background-position: center
  const out = document.createElement("canvas"); out.width = W; out.height = H;
  const ox = out.getContext("2d");
  ox.filter = filter;
  if (ox.filter !== filter) return null;   // no canvas filters (older Safari)
  ox.drawImage(src, -p, -p);
  const blob = await new Promise(ok => out.toBlob(ok, "image/jpeg", .85));
  return blob ? `${wash}url("${URL.createObjectURL(blob)}")` : null;
}
