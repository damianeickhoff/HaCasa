// Which background a page shows. A page has its own (page settings → Background: one photo, day and night, by time of day,
// lights and effects), or it follows the default (Settings → Pages → Default background), which has the same kinds except
// lights and effects: those belong to one photo of one room.
// The default's photo is config.roomImage, as before: a path with {slug} (a photo per room, by its name), one photo or a
// background from HaCasa. The rest of it (kind, night photo, times, brightness, blur, crop) is in config.pageBg.
// A picture set on the area in Home Assistant counts as that room's own. config.homeImage, the start page's photo from the
// setup wizard, counts as the start page's own one unless it is just the standard path.
import { slug, atHome } from "./util.js";
import { carTrackerState } from "./car-background.js";
import { bgMode, timedImage } from "./livephoto.js";
import { isLand, landId } from "./saver-land.js";
import { isAbstract } from "./abstract.js";

export const ROOM_PHOTO = "/local/images/rooms/{slug}.jpg", HOME_PHOTO = "/local/images/rooms/home.jpg";
export const homeOwn = c => c?.homeImage && c.homeImage !== HOME_PHOTO ? c.homeImage : undefined;
/** a page's settings, with the start page's photo from the wizard filled in */
export const pageBg = (c, key) => { const pc = c?.pages?.[key] || {}; return key === "home" && !pc.image && homeOwn(c) ? { ...pc, image: homeOwn(c) } : pc; };
/** the kind a page has, with "default" for one that has nothing of its own. One photo that is a live landscape is the kind "land" */
export const pageMode = pc => { const m = pc?.bgMode || (bgMode(pc) === "live" ? "live" : pc?.image ? "one" : "default"); return m === "one" && isLand(pc.image) ? "land" : m; };
/** what changes when a background (cur: its settings) gets the kind k. A landscape and a photo share one place, so the one that goes
 *  is put aside in mem and comes back with its kind */
export function toKind(mem, cur, k) {
  if (cur.image) mem[isLand(cur.image) ? "land" : "photo"] = cur.image;
  return { bgMode: k === "land" ? "one" : k, image: k === "land" ? mem.land || landId() : isLand(cur.image) ? mem.photo : cur.image };
}
/** the pictures a background can show: one, day and night, or one per time of day */
const imagesOf = pc => { const m = pageMode(pc), tl = (pc.times || []).map(x => x.image).filter(Boolean); return m === "time" && tl.length ? tl : m === "daynight" ? [pc.image, pc.imageNight || pc.image] : m === "car" ? [pc.image, pc.imageCar || pc.image] : [pc.image]; };
/** which pages have a live landscape in config c: "all", "some" or "" (it brings its own weather, so "Weather on the page" does nothing there) */
export function landPages(p, c) {
  const imgs = [null, ...(p.rooms || [])].flatMap(r => { const pc = pageBg(c, r ? r.id : "home"); return pageMode(pc) !== "default" ? imagesOf(pc) : r?.pic ? [r.pic] : imagesOf(defaultBg(c)); });
  return imgs.every(isLand) ? "all" : imgs.some(isLand) ? "some" : "";
}
/** the default background, in the shape of a page's */
export const defaultBg = c => ({ ...(c?.pageBg || {}), image: c?.roomImage === undefined ? ROOM_PHOTO : c.roomImage || undefined });

/** a path with {slug} for this room: named after the area, or else after its id (which stays when the area is renamed) */
const expand = (v, room) => !v ? [] : !v.includes("{slug}") ? [v]
  : [...new Set(room ? [room.slug, slug(room.id)].map(x => v.replace("{slug}", x)) : [v.replace("{slug}", "home")])];
/** what the default gives this room (null: the start page) right now, best first: a photo that isn't there falls to the next */
export function defaultList(p, room) { const d = defaultBg(p.config); return [...expand(timedImage(d, undefined, p.bgEnv), room), ...expand(d.image, room), ...(!room && d.image?.includes("{slug}") ? [HOME_PHOTO] : [])]; }
/** the page's own background right now, or undefined when it follows the default */
export function ownNow(p, room) { const pc = pageBg(p.config, room ? room.id : "home"); return timedImage(pc, undefined, p.bgEnv) || pc.image || room?.pic || undefined; }
export function bgList(p, room) {
  const own = ownNow(p, room), base = own ? [own] : defaultList(p, room);
  const pc = room && pageBg(p.config, room.id);
  // Performance mode blurs the actual background into a bitmap; use the car photo as that background.
  if (p.config.perfMode && pc && bgMode(pc) === "car" && pc.imageCar && atHome(carTrackerState(p.hass, room, pc.carTracker))) return [pc.imageCar, ...base];
  return base;
}
/** brightness, blur, crop, overlay and whether a background from HaCasa moves: the page's, and where it leaves one alone the
 *  default's ("normal" on the page = not that). Brightness, blur and overlay come from the default on every page, also one
 *  with a photo of its own (an area picture too); crop and movement only where the page shows the default's picture, they
 *  belong to that picture. A colour field from HaCasa has nothing to dim or blur, so it takes only the overlay */
export function lookOf(p, key) {
  const live = (p.preview || p)._bgLive, lv = (o, page) => live?.page === page ? { ...o, [live.k]: live.v } : o;   // a slider that is being dragged (bgLookFields)
  const pc = lv(pageBg(p.config, key), key), room = key === "home" ? null : p.rooms?.find(r => r.id === key);
  const own = ownNow(p, room), field = isAbstract(own) && !isLand(own);
  const d = lv(defaultBg(p.config), ""), { wash, washColor, washA } = pc.wash ? pc : d;
  return { dim: pc.dim ?? (field ? undefined : d.dim), bgBlur: pc.bgBlur ?? (field ? undefined : d.bgBlur), bgPos: own ? pc.bgPos : pc.bgPos || d.bgPos, bgMove: own ? pc.bgMove : pc.bgMove || d.bgMove, wash, washColor, washA };
}
/** everything about a page's background, to put aside or clear in one go */
export const BG_KEYS = ["image", "bgMode", "imageNight", "nightBy", "times", "imageLit", "imageCar", "carTracker", "fx", "dim", "bgBlur", "bgPos", "bgMove", "wash", "washColor", "washA"];
