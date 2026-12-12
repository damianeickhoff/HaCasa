// Which background a page shows. A page has its own (page settings → Background: one photo, day and night, by time of day,
// lights and effects), or it follows the default (Settings → Pages → Default background), which has the same kinds except
// lights and effects: those belong to one photo of one room.
// The default's photo is config.roomImage, as before: a path with {slug} (a photo per room, by its name), one photo or a
// background from HaCasa. The rest of it (kind, night photo, times, brightness, blur, crop) is in config.pageBg.
// A picture set on the area in Home Assistant counts as that room's own. config.homeImage, the start page's photo from the
// setup wizard, counts as the start page's own one unless it is just the standard path.
import { slug } from "./util.js";
import { bgMode, timedImage } from "./livephoto.js";

export const ROOM_PHOTO = "/local/images/rooms/{slug}.jpg", HOME_PHOTO = "/local/images/rooms/home.jpg";
export const homeOwn = c => c?.homeImage && c.homeImage !== HOME_PHOTO ? c.homeImage : undefined;
/** a page's settings, with the start page's photo from the wizard filled in */
export const pageBg = (c, key) => { const pc = c?.pages?.[key] || {}; return key === "home" && !pc.image && homeOwn(c) ? { ...pc, image: homeOwn(c) } : pc; };
/** the kind a page has, with "default" for one that has nothing of its own */
export const pageMode = pc => pc?.bgMode || (bgMode(pc) === "live" ? "live" : pc?.image ? "one" : "default");
/** the default background, in the shape of a page's */
export const defaultBg = c => ({ ...(c?.pageBg || {}), image: c?.roomImage === undefined ? ROOM_PHOTO : c.roomImage || undefined });

/** a path with {slug} for this room: named after the area, or else after its id (which stays when the area is renamed) */
const expand = (v, room) => !v ? [] : !v.includes("{slug}") ? [v]
  : [...new Set(room ? [room.slug, slug(room.id)].map(x => v.replace("{slug}", x)) : [v.replace("{slug}", "home")])];
/** what the default gives this room (null: the start page) right now, best first: a photo that isn't there falls to the next */
export function defaultList(p, room) { const d = defaultBg(p.config); return [...expand(timedImage(d, undefined, p.bgEnv), room), ...expand(d.image, room), ...(!room && d.image?.includes("{slug}") ? [HOME_PHOTO] : [])]; }
/** the page's own background right now, or undefined when it follows the default */
export function ownNow(p, room) { const pc = pageBg(p.config, room ? room.id : "home"); return timedImage(pc, undefined, p.bgEnv) || pc.image || room?.pic || undefined; }
export function bgList(p, room) { const own = ownNow(p, room); return own ? [own] : defaultList(p, room); }
/** brightness, blur, crop and whether a background from HaCasa moves: the page's, and where it follows the default also the default's ("normal" on the page = not that) */
export function lookOf(p, key) {
  const live = (p.preview || p)._bgLive, lv = (o, page) => live?.page === page ? { ...o, [live.k]: live.v } : o;   // a slider that is being dragged (bgLookFields)
  const pc = lv(pageBg(p.config, key), key), room = key === "home" ? null : p.rooms?.find(r => r.id === key);
  if (ownNow(p, room)) return pc;
  const d = lv(defaultBg(p.config), ""); return { dim: pc.dim ?? d.dim, bgBlur: pc.bgBlur ?? d.bgBlur, bgPos: pc.bgPos || d.bgPos, bgMove: pc.bgMove || d.bgMove };
}
/** everything about a page's background, to put aside or clear in one go */
export const BG_KEYS = ["image", "bgMode", "imageNight", "nightBy", "times", "imageLit", "fx", "dim", "bgBlur", "bgPos", "bgMove"];
