// Settings per person. What belongs to the house (connections, modes, the situation, template cards, the name of the home)
// is stored once, in Home Assistant's system store: everyone reads it, only an admin can write it. What a person sees and
// arranges (theme, pages, cards, the start page) is theirs: in their own user store, which only they can read.
// An admin can open someone else's dashboard (the person switch in the editor) and change it; that is kept in the system
// store too, as that person's profile, because nobody can write into someone else's user store. On their device the two
// meet per setting: whichever was changed last wins (each part keeps when each of its keys changed, in `_at`).
// Home Assistant before 2025.12 has no system store: then everything stays in the user store, as before.
import { t } from "./i18n.js";

/** settings of the house: one value for everyone, changed by an admin */
const HOUSE = new Set(["title", "setupDone", "importedAt", "templates", "modes", "situations", "situationEntity", "nightDim", "alarmStatusOnly", "leavingArm", "leavingDoor", "leavingHide",
  "media", "music", "photos", "outUv", "outAqi"]);
/** inside "home": the connections and the doorbell are the house's, the rest of the start page is personal */
const HOUSE_HOME = new Set(["energy", "calendars", "waste", "alarmPanel", "alarmReadOnly", "doorbell", "birthdays", "planes"]);
/** groups of the settings page that only an admin sees (the whole Connections section too) */
export const HOUSE_GROUPS = new Set(["Alarm", "Situatie", "Modi", "Deurbel / camera-popup", "Templatekaarten", "Instellingenbestand", "Opnieuw beginnen"]);
export const HOUSE_TABS = new Set(["conn"]);
/** personal settings that say who you are: never passed on with "save for everyone" or "start from my dashboard" */
const OWN = new Set(["jellyfin"]);
/** is this setting (a path of keys) the house's? */
export const isHouse = path => HOUSE.has(path[0]) || (path[0] === "home" && HOUSE_HOME.has(path[1]));

const isObj = v => v && typeof v === "object" && !Array.isArray(v);
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const strip = o => { if (!isObj(o)) return o; const { _at, ...rest } = o; return rest; };   // eslint-disable-line no-unused-vars

/** the settings in two: { house, mine } */
export function splitConfig(u) {
  const house = {}, mine = {};
  for (const [k, v] of Object.entries(strip(u) || {})) {
    if (k === "home" && isObj(v)) {
      for (const [h, x] of Object.entries(v)) (HOUSE_HOME.has(h) ? (house.home ||= {}) : (mine.home ||= {}))[h] = x;
    } else (HOUSE.has(k) ? house : mine)[k] = v;
  }
  return { house, mine };
}
/** house and personal settings back into one */
function combine(house, mine) {
  const h = splitConfig(house || {}).house, m = splitConfig(mine || {}).mine;   // each only gives what is its own
  const out = { ...m, ...h };
  if (m.home || h.home) out.home = { ...(m.home || {}), ...(h.home || {}) };
  return out;
}
/* ---------- change times per setting: { _at: { '["pages","kitchen","title"]': time, … } } ---------- */
const pkey = path => JSON.stringify(path);
const ppath = k => k.startsWith("[") ? JSON.parse(k) : [k];   // a stamp from before 3.2 beta 10: a whole top-level key
const getAt = (o, path) => path.reduce((x, k) => (isObj(x) ? x[k] : undefined), o);
/** a copy of o with the value at path set (undefined: removed, and parents left empty go too) */
function setAt(o, path, v) {
  const [k, ...rest] = path, out = { ...(isObj(o) ? o : {}) };
  if (!rest.length) { if (v === undefined) delete out[k]; else out[k] = structuredClone(v); return out; }
  const sub = setAt(out[k], rest, v);
  if (isObj(sub) && !Object.keys(sub).length && v === undefined) delete out[k]; else out[k] = sub;
  return out;
}
/** the settings that differ between a and b, down to the leaves (a list counts as one value). null is a value of its own:
 *  a setting that was cleared, where one that is missing follows the default */
export function leaves(a, b, path = [], out = []) {
  if (isObj(a) && isObj(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) leaves(a[k], b[k], [...path, k], out); return out; }
  if (isObj(a) && b === undefined || a === undefined && isObj(b)) { const o = isObj(a) ? a : b; for (const k of Object.keys(o)) leaves(a?.[k], b?.[k], [...path, k], out); return out; }
  if (!same(a, b) || (a === null) !== (b === null)) out.push(path);
  return out;
}
/** two personal parts into one: every setting that was changed in either is replayed in time order, so per setting the
 *  last change wins (an admin's for this person, or their own); what has no time yet comes from a, then b */
function newest(a, b) {
  let out = { ...strip(b || {}), ...strip(a || {}) };
  const at = {}, list = [];
  for (const [src, o] of [[a, a?._at], [b, b?._at]]) for (const [k, ts] of Object.entries(o || {})) list.push([ts, k, src]);
  list.sort((x, y) => x[0] - y[0]);
  for (const [ts, k, src] of list) { const path = ppath(k); out = setAt(out, path, getAt(src, path)); at[k] = Math.max(at[k] || 0, ts); }
  return { ...out, _at: at };
}
/** the new personal part, with the time of every setting that changed (also one that went: that must win from an older value) */
function stamp(prev, next) {
  const at = { ...(prev?._at || {}) }, now = Date.now(), p = splitConfig(prev || {}).mine;   // the house's keys of an older store don't count
  for (const path of leaves(next, p)) at[pkey(path)] = now;
  const keys = Object.keys(at); if (keys.length > 3000) keys.sort((x, y) => at[x] - at[y]).slice(0, keys.length - 3000).forEach(k => delete at[k]);   // never endless
  return { ...next, _at: at };
}
/** an admin's own store keeps a copy of the house's settings too: an older HaCasa only reads that one (this version ignores it) */
const withHouse = own => { if (!S.admin || !S.house) return own; const h = splitConfig(S.house).house; return { ...own, ...h, ...(own.home || h.home ? { home: { ...(own.home || {}), ...(h.home || {}) } } : {}) }; };
/** settings put into a personal part, each stamped now (apply to everyone) */
function put(part, changes) {
  let out = { ...(part || {}) }; const at = { ...(part?._at || {}) }, now = Date.now();
  for (const { path, to } of changes) { out = setAt(out, path, to); at[pkey(path)] = now; }
  return { ...out, _at: at };
}

/** what this screen changed (next against what it had read), put onto what is stored now. A screen that has been open for a
 *  while holds old settings: storing its whole copy would undo everything changed elsewhere since */
export function onto(fresh, seen, next) {
  let out = strip(fresh || {});
  for (const path of leaves(next, seen)) out = setAt(out, path, getAt(next, path));
  return out;
}

/* ---------- the state: whose settings are shown, and what was read ---------- */
// seen: the settings ({ house, mine }) as the panel on this screen knows them, from its last read or save
const S = { seen: null, sys: null, house: null, users: {}, own: null, view: null, me: null, admin: false };
/** whose dashboard the panel shows: null = your own (only an admin can pick someone else) */
export const viewing = () => S.view;
export const profilesOn = () => S.sys === true && (!!S.house || S.admin);
export const isAdmin = () => S.admin;
export function setView(id) { S.view = id && id !== S.me ? id : null; }

/** read the settings of whoever is shown. Throws when Home Assistant could not be asked (see loadUserConfig) */
export async function loadProfile(hass, key, readOwn) {
  const r = await readProfile(hass, key, readOwn);
  S.seen = r ? splitConfig(r) : null;
  return r;
}
async function readProfile(hass, key, readOwn) {
  S.me = hass.user?.id || null; S.admin = !!hass.user?.is_admin;
  S.own = await readOwn();
  if (S.sys !== false) {
    try {
      const [h, u] = await Promise.all([hass.callWS({ type: "frontend/get_system_data", key }), hass.callWS({ type: "frontend/get_system_data", key: key + "_users" })]);
      S.sys = true; S.house = h?.value || null; S.users = isObj(u?.value) ? u.value : {};
    } catch (e) {
      if (e?.code === "unknown_command" || /unknown command/i.test(e?.message || "")) S.sys = false;   // Home Assistant before 2025.12
      else throw e;
    }
  }
  if (!S.sys) return S.own ? strip(S.own) : null;
  if (!S.house) {
    // the first time after the update: an admin's settings become the house's (theirs stay theirs); until then, as before
    if (!S.admin || !S.own) return S.own ? strip(S.own) : null;
    S.house = splitConfig(S.own).house;
    await hass.callWS({ type: "frontend/set_system_data", key, value: S.house });
    console.info("[hacasa-nova] house settings moved to the shared store");
  }
  if (!S.house) return null;   // an admin, nothing stored anywhere yet: the setup
  if (S.view) return combine(S.house, S.users[S.view]);
  return combine(S.house, newest(S.users[S.me], S.own));
}
/** what was stored for the person shown, as the panel holds it (house and personal together) */
export const loadedPersonal = () => S.view ? S.users[S.view] : newest(S.users[S.me], S.own);

/** store settings: the house's part (an admin only), the personal part for whoever is shown.
 *  Only what changed on this screen since it read them goes in, onto what is stored now; whole (restore, import, reset): all of it.
 *  was: the settings before the change, when value is made from the config (diffConfig). Defaults that were stored are left out of
 *  both then and what the panel fills in itself is in both, so neither looks like a change.
 *  Returns "own" when it went into your own user store (keep history then), "other" or "legacy" */
export async function saveProfile(hass, key, value, writeOwn, readOwn, whole = false, was = null) {
  if (!S.sys || (!S.house && !S.admin)) { await writeOwn(value); return "legacy"; }   // an admin's first save starts the shared store
  const { house, mine } = value ? splitConfig(value) : { house: {}, mine: {} };
  const seen = whole || !value || !S.seen ? null : was ? splitConfig(was) : S.seen;
  let dropped = false;
  if (!value && S.view) { /* starting someone else's dashboard over: the house's settings stay */ }
  else if (!S.house || !same(house, (seen || splitConfig(S.house)).house)) {
    if (S.admin) { const now = seen && (await hass.callWS({ type: "frontend/get_system_data", key }))?.value, hv = value ? (now ? onto(splitConfig(now).house, seen.house, house) : house) : null; await hass.callWS({ type: "frontend/set_system_data", key, value: hv }); S.house = hv; }
    else dropped = true;
  }
  if (S.view) {
    const fresh = (await hass.callWS({ type: "frontend/get_system_data", key: key + "_users" }))?.value;   // someone may have saved another person since
    const users = { ...(isObj(fresh) ? fresh : {}) };
    users[S.view] = stamp(users[S.view], seen ? onto(splitConfig(users[S.view] || {}).mine, seen.mine, mine) : mine);
    await hass.callWS({ type: "frontend/set_system_data", key: key + "_users", value: users }); S.users = users; S.seen = { house, mine };
    return "other";
  }
  const prev = newest(S.users[S.me], seen ? await readOwn() : S.own);   // read again: another screen may have saved since
  const own = stamp(prev, seen ? onto(splitConfig(prev).mine, seen.mine, mine) : mine);
  await writeOwn(value ? withHouse(own) : own); S.own = own; S.seen = { house, mine };
  if (dropped) console.info("[hacasa-nova] settings of the house were not saved: only an admin can change those");
  return "own";
}
/** the changes of one editing session (paths and new values) also for everyone else: only the personal ones (the house's
 *  are shared already), and only these; the rest of each person's dashboard stays theirs */
export async function applyToAll(hass, key, changes, writeOwn) {
  const mine = personalChanges(changes);
  if (!mine.length) return 0;
  const list = await people(hass), fresh = (await hass.callWS({ type: "frontend/get_system_data", key: key + "_users" }))?.value;
  const users = { ...(isObj(fresh) ? fresh : {}) }, shown = S.view || S.me;
  if (shown !== S.me) S.own = (await hass.callWS({ type: "frontend/get_user_data", key }))?.value || S.own;   // yours may have been saved on another screen since
  let n = 0;
  for (const u of list) {
    if (u.id === shown) continue;   // saved just now
    if (u.id === S.me) { const own = put(newest(S.users[S.me], S.own), mine); await writeOwn(withHouse(own)); S.own = own; n++; continue; }
    users[u.id] = put(users[u.id], mine); n++;
  }
  await hass.callWS({ type: "frontend/set_system_data", key: key + "_users", value: users }); S.users = users;
  return n;
}
/** the changes that can go to everyone's dashboard */
export const personalChanges = list => list.filter(c => !isHouse(c.path) && !OWN.has(c.path[0]));
/** does "save for everyone" do anything for the others with these changes? */
export const sharedChanges = list => list.some(c => !OWN.has(c.path[0]));
/** is there anyone else to apply changes to? */
export const othersExist = () => (PEOPLE || []).length > 1;
/** someone's profile as a copy of yours (the person switch: "start from my dashboard") */
export async function copyMineTo(hass, key, id) {
  const fresh = (await hass.callWS({ type: "frontend/get_system_data", key: key + "_users" }))?.value;
  const users = { ...(isObj(fresh) ? fresh : {}) };
  const mine = splitConfig(newest(S.users[S.me], S.own)).mine;
  for (const k of OWN) { if (users[id]?.[k] === undefined) delete mine[k]; else mine[k] = users[id][k]; }   // what is theirs alone stays as it is
  users[id] = stamp(users[id], mine);
  await hass.callWS({ type: "frontend/set_system_data", key: key + "_users", value: users }); S.users = users;
}
/** has an admin set anything up for this person yet? */
export const hasProfile = id => Object.keys(strip(S.users[id] || {})).length > 0;

/* ---------- settings changed on another screen (or by an admin, for this person) ---------- */
let BUSY = 0, LIVE = null;
/** while settings are being stored: what comes in is looked at afterwards, or your own change could be undone halfway */
export async function storing(work) { BUSY++; try { return await work(); } finally { BUSY--; } }
/** follow the stored settings. Home Assistant sends them when they change, and again after the connection was lost. A panel
 *  that is in use (ready() is false: a popup, editing, the settings) gets them when it's done. Several HaCasa cards on one
 *  page share this, as they share the settings read here.
 *  panel: { ready, apply(settings) }. Returns a function that stops it */
export function watchProfile(hass, key, panel) {
  if (!LIVE) {
    const live = LIVE = { panels: new Set(), got: {}, timer: 0, unsubs: [] };
    const later = ms => { clearTimeout(live.timer); live.timer = setTimeout(look, ms); };
    const look = () => {
      if (!Object.keys(live.got).length) return;
      if (BUSY || S.view || ![...live.panels].every(x => x.ready())) return later(3000);
      const { own, house, users } = live.got; live.got = {};
      if (own) S.own = own;
      if (S.sys) { if (house) S.house = house; if (users) S.users = users; }
      const u = S.sys && S.house ? combine(S.house, newest(S.users[S.me], S.own)) : S.own ? strip(S.own) : null;
      if (!u) return;
      const now = splitConfig(u);
      if (S.seen && !leaves(now, S.seen).length) return;   // what this screen shows already, such as its own save coming back
      S.seen = now; for (const x of live.panels) x.apply(structuredClone(u));
    };
    const follow = (type, k, name) => { const sub = hass.connection.subscribeMessage(m => { if (isObj(m?.value)) { live.got[name] = m.value; later(800); } }, { type, key: k }); sub?.catch?.(() => {}); live.unsubs.push(sub); };   // an older Home Assistant doesn't know these: then a reload shows the changes, as before
    follow("frontend/subscribe_user_data", key, "own");
    if (S.sys) { follow("frontend/subscribe_system_data", key, "house"); follow("frontend/subscribe_system_data", key + "_users", "users"); }
  }
  const live = LIVE; live.panels.add(panel);
  return () => {
    live.panels.delete(panel); if (live.panels.size) return;
    clearTimeout(live.timer); if (LIVE === live) LIVE = null;
    for (const sub of live.unsubs) Promise.resolve(sub).then(f => typeof f === "function" && f()).catch(() => {});
  };
}

/** the people to pick from (admin only): active, not Home Assistant's own system users */
let PEOPLE = null;
export async function people(hass) {
  if (PEOPLE) return PEOPLE;
  try {
    const list = await hass.callWS({ type: "config/auth/list" });
    PEOPLE = (list || []).filter(u => !u.system_generated && u.is_active !== false).map(u => ({ id: u.id, name: u.name || t("Naamloos"), admin: !!u.is_admin }))
      .sort((a, b) => (b.id === S.me) - (a.id === S.me) || a.name.localeCompare(b.name));
  } catch { PEOPLE = []; }
  return PEOPLE;
}
