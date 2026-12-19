// The live landscapes where the rest of HaCasa uses them: the screensaver (saver.js, saver-settings.js) and the backgrounds
// of pages (abstract.js, photopick.js). land.js draws them, as <hcn-land>; here they get their names, the home's location,
// and the weather outside. Four scenes. As a background one is "hacasa:art-lake", with its options behind it:
// "hacasa:art-lake:clear:often" (a clear sky whatever the weather, many animals), so a landscape is one value wherever a
// photo is one. "hacasa:land-lake" is from the beta that also had a realistic style; it shows the same drawing.
import { html } from "lit";
import { html as shtml, unsafeStatic } from "lit/static-html.js";
import { t } from "./i18n.js";
import { weatherOf } from "./outside.js";
import { homeAt } from "./astro.js";
import { motionOn } from "./motion.js";
import { landThumb, LAND_TAG } from "./land.js";
const LAND = unsafeStatic(LAND_TAG);
import { VISITORS } from "./land-life.js";
import { landTry } from "./land-settings.js";
import { planesIn } from "./planes.js";
import { festAt, festLand } from "./fest.js";

/** scenes a dev build adds (dev/private, never in a release): id → () => its name */
export const MORE = {};
export const SCENES = () => ({ mountains: t("Bergen"), lake: t("Aan het meer"), dunes: t("Duinen"), city: t("Stad"), ...Object.fromEntries(Object.entries(MORE).map(([k, f]) => [k, f()])) });
/** the animals and more that come by in a scene, to bring one in while trying: [kind, name] */
export const visitorsOf = scene => { const N = { deer: t("Herten"), stag: t("Edelhert"), fox: t("Vos"), hare: t("Haas"), swans: t("Zwanen"), ducks: t("Eenden"), caravan: t("Karavaan"), eagle: t("Roofvogel"), geese: t("Ganzen"), flock: t("Vogels"), starlings: t("Spreeuwen"), gulls: t("Meeuwen"), balloon: t("Luchtballon"), plane: t("Vliegtuig") }; return (VISITORS[scene] || VISITORS.mountains).map(k => [k, N[k]]); };

const CLEAR = { cond: "sunny", cover: .1, wind: 10, dir: 1 };
const still = p => !motionOn() || !!p.config?.perfMode;
/** the drawing. at: a Date while trying a time (else it is now), cond: a weather being tried, weather false: always a clear sky,
 *  life: "off", "often" or nothing (now and then), show: an animal to bring in, small: a little tile, page: behind a page, planes: with the real ones overhead (planes-draw.js) */
export function landScene(p, scene, { at, cond, weather = true, life, show, small, halt, page, planes } = {}) {
  const wx = weather || cond ? weatherOf(p, cond) : { ...CLEAR, temp: weatherOf(p).temp }, loc = homeAt(p).map(v => Math.round(v * 100) / 100);
  if (!at && !small) at = festAt(p);   // a holiday or a season being tried in the settings: on its own date
  return shtml`<${LAND} cfg=${JSON.stringify({ scene, at: at ? +at : undefined, loc, wx, fest: small || MORE[scene] ? undefined : festLand(p), life: life || undefined, show: show || undefined, small: small || undefined, page: page || undefined, planes: planes || undefined, still: small || halt || still(p) || undefined })}></${LAND}>`;
}

/* ---------- as the background of a page ---------- */
const ID = /^hacasa:(?:land|art)-([a-z]+)((?::(?:clear|off|often))*)$/, BUILT = ["mountains", "lake", "dunes", "city"];
/** { scene, weather: false = always a clear sky, life: "off", "often" or undefined (now and then) }, null for anything else */
export const landOf = v => { let m = typeof v === "string" && ID.exec(v); if (m && !BUILT.includes(m[1]) && !MORE[m[1]]) m = null; const o = m ? m[2].split(":") : []; return m ? { scene: m[1], weather: !o.includes("clear"), life: ["off", "often"].find(x => o.includes(x)) } : null; };
export const isLand = v => !!landOf(v);
export const landId = ({ scene = "mountains", weather = true, life } = {}) => `hacasa:art-${scene}${weather === false ? ":clear" : ""}${["off", "often"].includes(life) ? ":" + life : ""}`;
export const landName = v => { const o = landOf(v); return o ? SCENES()[o.scene] : ""; };
/** a small picture for the pickers: a fine afternoon */
export const landPic = v => { const o = landOf(v); return o ? landThumb(o.scene) : ""; };
/** the address a page's background needs: a small picture of how it looks now. It lies under the drawing until that is
 *  there, and performance mode and the overview screensaver blur it, so it is renewed now and then */
const NOW = new Map();
export function landUrl(p, v) {
  const o = landOf(v); if (!o) return ""; const slot = p?.home ? Math.floor(Date.now() / (p.config?.perfMode ? 18e5 : 72e5)) : -1, key = [o.scene, o.weather].join("|"), was = NOW.get(key);
  if (was?.slot === slot) return was.url;
  const w = 320, h = Math.round(w * Math.max(.4, Math.min(2.2, innerHeight / (innerWidth || 1)))), url = landThumb(o.scene, { w, h, loc: p ? homeAt(p) : undefined, wx: !o.weather ? CLEAR : p ? weatherOf(p) : undefined, at: Date.now() });
  if (url) NOW.set(key, { slot, url }); return url;
}
/** what goes inside the page's .bg. moves false: a picture that stands still (it still follows the hour and the weather). In the
 *  settings' preview: at the time and in the weather being tried there (land-settings.js) */
export const landLayer = (p, v, moves) => { const { scene, weather, life } = landOf(v); return landScene(p, scene, { weather, life, ...landTry(p, "page"), page: true, planes: planesIn(p, "page"), halt: !moves || !!p.idle }); };
