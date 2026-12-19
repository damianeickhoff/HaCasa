// Home Assistant lets a browser keep hacasa-nova.js for a month, and the address of the panel has no version in it, so after an
// update a screen went on with the old copy; a normal reload doesn't help. So HaCasa asks the server whether its own file is
// still the current one: "no-cache" costs a few bytes when it is, and when it isn't the browser gets the new file and keeps
// that one. Then the page reloads, once, at a moment nobody is using it. Works for HACS, the Marketplace and a copy in www.
import { t } from "./i18n.js";
import { SELF, SUFFIX, VERSION } from "./util.js";

const KEY = "hacasa-nova:refreshed", AGAIN = 12 * 3600e3;
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; } };
const store = v => { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); return true; } catch { return false; } };   // private mode: no way to know it was tried, so no reload either
/** every address this page loaded the panel from (the panel, extra_module_url and a dashboard resource can differ) */
const urls = () => [...new Set([SELF, ...performance.getEntriesByType("resource").map(e => e.name).filter(u => /\/hacasa-nova\.js(\?|$)/.test(u))])];
/** the version on the server, from the first line of the file; the browser's copy is the new one after this. null: no idea */
async function served(url) {
  const res = await fetch(url, { cache: "no-cache" }); if (!res.ok || !res.body) return null;
  const rd = res.body.getReader(), { value } = await rd.read(), v = /HaCasa Nova (\S+)/.exec(new TextDecoder().decode((value || new Uint8Array()).slice(0, 200)))?.[1] || null;
  if (!v || v === VERSION) { rd.cancel().catch(() => {}); return v; }
  while (!(await rd.read()).done);   // to the end: only a whole file is kept
  return v;
}
/** reload the page with the files as they are on the server now (done: the address that was just fetched) */
export async function reloadFresh(done) {
  const all = Promise.allSettled(urls().filter(u => u !== done).map(u => fetch(u, { cache: "reload" }).then(r => r.arrayBuffer())));
  await Promise.race([all, new Promise(ok => setTimeout(ok, 20000))]);
  location.reload();
}

/** nobody is in the middle of something: no popup, no editing, and no touch for a while (right after opening: a moment) */
const free = p => !p.popup && !p.settings && !p.edit && !p.sadd && !p.tdrop && !p.searchOpen && !p.iconPick && !/[?&]edit=1/.test(location.search)
  && Date.now() - (p._lastActivity || 0) > (performance.now() < 20000 ? 2000 : 30000);

async function check(p) {
  if (p._freshBusy || p._freshWait) return;
  p._freshBusy = true;
  try {
    const v = await served(SELF); if (!v || v === VERSION) return;
    const was = read();
    if (was?.from === VERSION && was.to === v && Date.now() - was.at < 7 * 86400e3) {   // tried, and this browser still came with the old one
      if (!p._freshTold) { p._freshTold = true; p.showToast(t("HaCasa Nova {v} is geïnstalleerd, maar deze browser houdt de oude versie vast. Wis de cache van de browser of de app.", { v }), 10000, "info"); }
      return;
    }
    p._freshWait = setInterval(() => {
      if (!p.isConnected) { clearInterval(p._freshWait); p._freshWait = 0; return; }
      if (!free(p)) return;
      clearInterval(p._freshWait);
      if (store({ from: VERSION, to: v, at: Date.now() })) reloadFresh(SELF);
    }, 1000);
  } catch { /* offline, or Home Assistant is restarting: the next check does it */ } finally { p._freshBusy = false; }
}

/** called at every update of the panel: checks shortly after opening, when Home Assistant says another version was installed,
 *  and twice a day on a screen that is always on */
export function keepFresh(p) {
  if (SUFFIX || p.preview || !/^https?:/.test(SELF) || /[?&]shot\b/.test(location.search)) return;
  const inst = p.hass.states["update.hacasa_nova_update"]?.attributes.installed_version, now = Date.now();
  if (!p._freshAt) {
    p._freshAt = now; p._freshInst = inst;
    const was = read(); if (was?.to === VERSION) { store(null); if (now - was.at < 60000) p.showToast(t("Bijgewerkt naar HaCasa Nova {v}", { v: VERSION }), 4000, "ok"); }
    setTimeout(() => check(p), 1500); return;
  }
  if (inst && inst !== p._freshInst) { p._freshInst = inst; p._freshAt = now; setTimeout(() => check(p), 5000); }   // a moment for the file to be written
  else if (now - p._freshAt > AGAIN) { p._freshAt = now; check(p); }
}
