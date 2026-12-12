// The live landscapes where the rest of HaCasa uses them: the screensaver (saver.js, saver-settings.js) and the backgrounds
// of pages (abstract.js, photopick.js). land.js draws them, as <hcn-land>; here they get their names, the home's location,
// and the weather outside. Four scenes in two looks: realistic and drawn. As a background one is "hacasa:land-lake"
// (realistic) or "hacasa:art-lake" (drawn).
import { html } from "lit";
import { t } from "./i18n.js";
import { num } from "./util.js";
import { homeAt } from "./astro.js";
import { motionOn } from "./motion.js";
import { landThumb } from "./land.js";
import { VISITORS } from "./land-life.js";

export const SCENES = () => ({ mountains: t("Bergen"), lake: t("Aan het meer"), dunes: t("Duinen"), city: t("Stad") });
export const LOOKS = () => [["art", t("getekend")], ["real", t("realistisch")]];
/** the animals and more that come by in a scene, to bring one in while trying: [kind, name] */
export const visitorsOf = scene => { const N = { deer: t("Herten"), stag: t("Edelhert"), fox: t("Vos"), hare: t("Haas"), swans: t("Zwanen"), ducks: t("Eenden"), caravan: t("Karavaan"), eagle: t("Roofvogel"), geese: t("Ganzen"), flock: t("Vogels"), starlings: t("Spreeuwen"), gulls: t("Meeuwen"), balloon: t("Luchtballon"), plane: t("Vliegtuig") }; return (VISITORS[scene] || VISITORS.mountains).map(k => [k, N[k]]); };

/** the weather outside for the drawing (cond: a condition being tried instead). Rounded, so a forecast that wavers changes nothing */
function weatherOf(p, cond) {
  const w = p.home?.weather, a = (cond ? null : w?.attributes) || {}, cc = num(a.cloud_coverage), wind = num(a.wind_speed), bearing = num(a.wind_bearing) ?? 250;
  return { cond: cond || w?.state, cover: cc != null ? Math.round(Math.max(0, Math.min(100, cc)) / 5) / 20 : undefined, wind: wind != null ? Math.round(wind / 3) * 3 : undefined, dir: Math.sin(((bearing + 180) % 360) * Math.PI / 180) >= 0 ? -1 : 1 };
}
const still = p => !motionOn() || !!p.config?.perfMode;
/** the drawing. at: a Date while trying a time (else it is now), cond: a weather being tried, weather false: always a clear sky,
 *  look "art" (drawn, the default) or "real", life: "off", "often" or nothing (now and then), show: an animal to bring in, small: a little tile, page: behind a page */
export function landScene(p, scene, { at, cond, weather = true, look, life, show, small, halt, page } = {}) {
  const wx = weather ? weatherOf(p, cond) : { cond: "sunny", cover: .1, wind: 10, dir: 1 }, loc = homeAt(p).map(v => Math.round(v * 100) / 100);
  return html`<hcn-land cfg=${JSON.stringify({ scene, look: look === "real" ? undefined : "art", at: at ? +at : undefined, loc, wx, life: life || undefined, show: show || undefined, small: small || undefined, page: page || undefined, still: small || halt || still(p) || undefined })}></hcn-land>`;
}

/* ---------- as the background of a page ---------- */
const ID = /^hacasa:(land|art)-(mountains|lake|dunes|city)$/, parse = v => { const m = typeof v === "string" && ID.exec(v); return m ? { look: m[1] === "art" ? "art" : "real", scene: m[2] } : null; };
export const isLand = v => !!parse(v);
export const landId = (look, scene) => `hacasa:${look === "art" ? "art" : "land"}-${scene}`;
export const landName = v => { const o = parse(v); return o ? SCENES()[o.scene] : ""; };
export const landKind = v => LOOKS().find(l => l[0] === parse(v)?.look)?.[1] || "";
/** a small picture for the pickers: a fine afternoon */
export const landPic = v => { const o = parse(v); return o ? landThumb(o.scene, o.look) : ""; };
/** the address a page's background needs: a small picture of how it looks now. It lies under the drawing until that is
 *  there, and performance mode and the overview screensaver blur it, so it is renewed now and then */
const NOW = new Map();
export function landUrl(p, v) {
  const o = parse(v); if (!o) return ""; const slot = p?.home ? Math.floor(Date.now() / (p.config?.perfMode ? 18e5 : 72e5)) : -1, was = NOW.get(v);
  if (was?.slot === slot) return was.url;
  const w = 320, h = Math.round(w * Math.max(.4, Math.min(2.2, innerHeight / (innerWidth || 1)))), url = landThumb(o.scene, o.look, { w, h, loc: p ? homeAt(p) : undefined, wx: p ? weatherOf(p) : undefined, at: Date.now() });
  if (url) NOW.set(v, { slot, url }); return url;
}
/** what goes inside the page's .bg. moves false: a picture that stands still (it still follows the hour and the weather) */
export const landLayer = (p, v, moves) => { const o = parse(v); return landScene(p, o.scene, { look: o.look, page: true, halt: !moves || !!p.idle }); };
