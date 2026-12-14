// What went wrong since the page opened, for the diagnostics report (diag.js): kept in memory only, never stored or sent.
// The report is read by others, so only what says nothing about the house is kept: where it happened (our own words), the kind
// of error, and the browser's own text for a programming error. Texts from Home Assistant or a template can hold names: not kept.
const LIST = [], MAX = 20;
const OWN = /hacasa-nova[^\s)"']*?\.js[^\s:)]*:(\d+):(\d+)/;
const CODE = ["TypeError", "ReferenceError", "RangeError"];

function what(e) {
  const name = e instanceof Error || e instanceof DOMException ? e.name : "";
  // what stands in quotes can be a key of the settings (an entity, an area), and "… to search for 'x' in <the value>" ends with a
  // value: both go. The place in the file says enough
  if (CODE.includes(name)) return `${name}: ${String(e.message).replace(/(operator to search for .*? in ).*/s, "$1…").replace(/(['"`]).*\1/gs, "'…'").replace(/\s+/g, " ").slice(0, 140)}`;
  if (name) return name;
  const code = e?.code ?? e?.error?.code;   // Home Assistant's: "not_found", "unauthorized", 3 (connection lost)
  return typeof code === "number" || /^[a-z_]{2,40}$/.test(String(code ?? "")) ? `Home Assistant: ${code}` : "unknown error";
}
/** where: fixed words, never a name or an id */
export function noteError(where, e) {
  const at = OWN.exec(String(e?.stack || "")), text = `${where}: ${what(e)}${at ? ` (at ${at[1]}:${at[2]})` : ""}`;
  const same = LIST.find(x => x.text === text);
  if (same) { same.n++; same.at = Date.now(); return; }
  LIST.push({ text, n: 1, at: Date.now() }); if (LIST.length > MAX) LIST.shift();
}
export const errorLog = () => LIST;

// errors nobody caught, only those from this file: the rest of the page is Home Assistant's
addEventListener("error", e => { if (OWN.test(String(e.error?.stack || ""))) noteError("uncaught", e.error); });
addEventListener("unhandledrejection", e => { if (OWN.test(String(e.reason?.stack || ""))) noteError("uncaught", e.reason); });
