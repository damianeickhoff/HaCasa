// Icon packs the user installed themselves (Custom Brand Icons, Font Awesome, …) for the icon picker. A pack registers
// itself with Home Assistant in window.customIcons[prefix] = { getIcon, getIconList }; whatever is there gets a place in the
// picker, the way Home Assistant's own picker does it. We only read the names: <ha-icon> draws the icon.
// A pack without getIconList (or only in the older customIconsets) can't be browsed; typing its icon names still works.
// Based on the Custom Brand Icons support by MartijnThomas (#267).

/** names people know the packs by; any other pack goes by its prefix */
const NAMES = { phu: "Custom Brand Icons", fas: "Font Awesome Solid", far: "Font Awesome Regular", fab: "Font Awesome Brands", fapro: "Font Awesome Pro" };
const SKIP = ["hacasa", "mdi"];   // these have their own place in the picker
const TIMEOUT = 8000;

const STATE = new WeakMap();   // pack object → { status: "loading" | "ready" | "error", icons: [{ n: name, w: search words }] }

const provider = prefix => { const all = window.customIcons, x = all && Object.hasOwn(all, prefix) ? all[prefix] : null; return typeof x?.getIconList === "function" ? x : null; };

/** the list of a pack as [{ n, w }]: entries are { name, keywords? } (or plain names), sorted, without doubles and unusable names */
export function packIcons(list) {
  if (!Array.isArray(list)) throw new TypeError("not a list of icons");
  const out = new Map();
  for (const x of list) {
    const n = typeof x === "string" ? x : x?.name;
    if (typeof n !== "string" || !n || /[\s:]/.test(n) || out.has(n)) continue;
    out.set(n, { n, w: [n, ...(Array.isArray(x?.keywords) ? x.keywords : [])].join(" ").toLowerCase() });
  }
  return [...out.values()].sort((a, b) => a.n.localeCompare(b.n));
}

/** the packs to show: [{ id: prefix, name, status, icons }]; one that turned out empty is left out */
export function iconPacks() {
  return Object.keys(window.customIcons || {}).filter(id => !SKIP.includes(id) && provider(id))
    .map(id => ({ id, name: NAMES[id] || id, ...(STATE.get(provider(id)) || { status: "loading", icons: [] }) }))
    .filter(x => x.status !== "ready" || x.icons.length)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** read the lists that aren't there yet (a pack that failed gets another try); `changed` runs whenever one comes in */
export function loadIconPacks(changed) {
  for (const id of Object.keys(window.customIcons || {})) {
    const pack = !SKIP.includes(id) && provider(id); if (!pack) continue;
    const was = STATE.get(pack)?.status; if (was === "ready" || was === "loading") continue;
    const set = (status, icons = []) => { STATE.set(pack, { status, icons }); changed?.(); };
    STATE.set(pack, { status: "loading", icons: [] });
    const late = setTimeout(() => set("error"), TIMEOUT);   // a list that still comes in after this is shown all the same
    Promise.resolve().then(() => pack.getIconList()).then(packIcons)
      .then(icons => set("ready", icons), e => { console.warn(`[hacasa-nova] could not read the icon pack "${id}"`, e); set("error"); })
      .finally(() => clearTimeout(late));
  }
}
