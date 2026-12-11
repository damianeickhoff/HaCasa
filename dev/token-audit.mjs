// Token audit: lists every hard-coded colour, radius, shadow, blur and font in src/, with the CSS property and
// selector it sits in. Run `node dev/token-audit.mjs` for a summary, `--json out.json` for everything.
// Rerun during the move to --hc-* tokens: the counts are the work that is left.
//
// Guard (npm run tokens:check, also in CI): every hard-coded colour, radius (5–30px) and glass blur still in the code
// is counted per file in dev/token-baseline.json. The check fails when a file has more than its baseline, so new
// components and changes have to use the --hc-* tokens (src/styles.js :host and src/tokens.js). A new file starts at 0.
// A value that has to stay literal gets a comment on the same line: /* literal: why */ (CSS) or // literal: why (JS).
// After removing literals, npm run tokens:update lowers the baseline (it never raises it unless you pass --raise).
// The check also keeps the theme part names (src/parts.js) honest: every class its table maps must still be in Nova's CSS.
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const SRC = join(ROOT, "src");
const files = [];
(function walk(d) { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) { if (n !== "lang") walk(p); } else if (n.endsWith(".js")) files.push(p); } })(SRC);

const COLOR = /#[0-9a-fA-F]{3,8}\b|\brgba?\([^()]*\)|\bhsla?\((?:[^()]|\([^()]*\))*\)|\b(?:white|black)\b/g;
const KINDS = {
  color: /^(color|background(-color|-image)?|border(-top|-bottom|-left|-right)?(-color)?|outline(-color)?|fill|stroke|caret-color|accent-color|text-decoration-color|--[\w-]+)$/,
  radius: /^border(-(top|bottom)-(left|right))?-radius$/,
  shadow: /^(box-shadow|text-shadow)$/,
  font: /^font-family$/,
};

/** CSS blocks: `export const x = \`` / `const nova = css\`` up to the next line starting with a backtick */
function cssBlocks(text) {
  const out = [], lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!/(?:^export const \w+ = `|^const \w+ = css`)\s*$/.test(lines[i])) continue;
    let j = i + 1; while (j < lines.length && !/^`/.test(lines[j])) j++;
    out.push({ start: i + 1, end: j, css: lines.slice(i + 1, j).join("\n") });
    i = j;
  }
  return out;
}

/** flat list of declarations with their selector (nested @media keeps the inner selector) */
function decls(css, lineBase) {
  const res = [], stack = [];
  css = css.replace(/\$\{[^}]*\}/g, m => " ".repeat(m.length)).replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
  let buf = "", line = lineBase;
  for (let k = 0; k < css.length; k++) {
    const ch = css[k];
    if (ch === "{") { stack.push(buf.trim().replace(/\s+/g, " ")); buf = ""; }
    else if (ch === "}") { flush(); stack.pop(); buf = ""; }
    else if (ch === ";") { flush(); buf = ""; }
    else { buf += ch; if (ch === "\n") line++; }
  }
  function flush() {
    const m = /^\s*([-\w]+)\s*:\s*([\s\S]+?)\s*$/.exec(buf);
    if (!m || !stack.length) return;
    const sel = [...stack].reverse().find(s => !s.startsWith("@")) || stack[stack.length - 1];
    res.push({ prop: m[1].toLowerCase(), value: m[2].replace(/\s+/g, " "), sel, media: stack.filter(s => s.startsWith("@")).join(" "), line });
  }
  return res;
}

const norm = v => v.replace(/\s+/g, "").replace(/(^|[(,])0\./g, "$1.").toLowerCase()
  .replace(/^#([0-9a-f])([0-9a-f])([0-9a-f])$/, "#$1$1$2$2$3$3").replace(/^white$/, "#ffffff").replace(/^black$/, "#000000")
  .replace(/^rgb\((\d+),(\d+),(\d+)\)$/, (m, r, g, b) => "#" + [r, g, b].map(x => (+x).toString(16).padStart(2, "0")).join(""));

const hits = [], vars = { defined: new Map(), used: new Map() }, outside = [];
for (const f of files) {
  const text = readFileSync(f, "utf8"), rel = relative(ROOT, f).replace(/\\/g, "/");
  const blocks = cssBlocks(text), inBlock = new Set();
  for (const b of blocks) {
    for (let l = b.start; l < b.end; l++) inBlock.add(l);
    for (const d of decls(b.css, b.start + 1)) {
      if (d.prop.startsWith("--")) vars.defined.set(d.prop, (vars.defined.get(d.prop) || 0) + 1);
      for (const m of d.value.matchAll(/var\((--[\w-]+)/g)) vars.used.set(m[1], (vars.used.get(m[1]) || 0) + 1);
      const base = { file: rel, line: d.line, prop: d.prop, sel: d.sel, media: d.media };
      for (const m of d.value.matchAll(COLOR)) if (!/^#[0-9a-f]{3,8}$/i.test(m[0]) || /^(3|4|6|8)$/.test(String(m[0].length - 1))) hits.push({ ...base, kind: "color", raw: m[0], v: norm(m[0]) });
      if (KINDS.radius.test(d.prop)) hits.push({ ...base, kind: "radius", raw: d.value, v: d.value.replace(/\s+/g, " ") });
      if (KINDS.shadow.test(d.prop) && !/^(none|inherit)$/.test(d.value)) hits.push({ ...base, kind: "shadow", raw: d.value, v: d.value });
      for (const m of d.value.matchAll(/blur\(([^)]*)\)/g)) hits.push({ ...base, kind: "blur", raw: m[0], v: m[1].trim() });
      if (KINDS.font.test(d.prop)) hits.push({ ...base, kind: "font", raw: d.value, v: d.value });
      if (d.prop === "font-size") hits.push({ ...base, kind: "fontsize", raw: d.value, v: d.value });
    }
  }
  text.split("\n").forEach((l, i) => {
    if (inBlock.has(i + 1) || /^\s*(\/\/|\*|\/\*)/.test(l)) return;
    const code = l.replace(/(^|[^:"'`\\])\/\/.*$/, "$1");   // not in a trailing // comment (issue numbers like (#145))
    for (const m of code.matchAll(COLOR)) {
      if (/^(white|black)$/.test(m[0]) && !/["'`:]\s*(white|black)\b/.test(l)) continue;
      if (/^#[0-9a-f]{3,8}$/i.test(m[0]) && ![4, 5, 7, 9].includes(m[0].length)) continue;
      outside.push({ file: rel, line: i + 1, raw: m[0], v: norm(m[0]), code: l.trim().slice(0, 160) });
    }
  });
}

// ---- the guard ----
const EXEMPT_FILES = /^src\/(sky|abstract|livephoto|classic)\.js$/;   // illustrations, and Classic (it becomes a preset: token values)
const srcLines = new Map(); const lineOf = (file, n) => { if (!srcLines.has(file)) srcLines.set(file, readFileSync(join(ROOT, file), "utf8").split("\n")); return srcLines.get(file)[n - 1] || ""; };
function guardItems() {
  const items = [];
  for (const h of hits) {
    if (EXEMPT_FILES.test(h.file) || h.prop.startsWith("--hc-") || /literal:/.test(lineOf(h.file, h.line))) continue;
    if (h.kind === "color") { if (/^(white|black)$/i.test(h.raw) && /color-mix\(/.test(lineOf(h.file, h.line))) continue; items.push({ ...h, g: "color" }); }
    else if (h.kind === "radius" && !/var\(--(hc-radius|r)\b/.test(h.v)) for (const m of h.v.replace(/var\([^)]*\)/g, "").matchAll(/(\d+(?:\.\d+)?)px/g)) { if (+m[1] >= 5 && +m[1] <= 30) items.push({ ...h, g: "radius", v: m[1] + "px" }); }
    else if (h.kind === "blur" && /backdrop-filter$/.test(h.prop) && /px$/.test(h.v)) items.push({ ...h, g: "blur" });
  }
  for (const o of outside) if (!EXEMPT_FILES.test(o.file) && !/literal:/.test(lineOf(o.file, o.line))) items.push({ ...o, g: "js" });
  return items;
}
const count = items => { const c = {}; for (const i of items) { const k = i.g + " " + i.v; ((c[i.file] ||= {})[k] = (c[i.file]?.[k] || 0) + 1); } return c; };
const BASE = join(ROOT, "dev", "token-baseline.json");
if (process.argv.includes("--check") || process.argv.includes("--update")) {
  const items = guardItems(), now = count(items);
  let base = {}; try { base = JSON.parse(readFileSync(BASE, "utf8")); } catch {}
  if (process.argv.includes("--update")) {
    const raise = process.argv.includes("--raise"), next = {};
    for (const file of new Set([...Object.keys(now), ...Object.keys(base)])) for (const [k, n] of Object.entries(now[file] || {})) { const b = base[file]?.[k] || 0; const v = raise ? n : Math.min(n, b); if (v) (next[file] ||= {})[k] = v; }
    const sorted = Object.fromEntries(Object.keys(next).sort().map(f => [f, Object.fromEntries(Object.entries(next[f]).sort())]));
    writeFileSync(BASE, JSON.stringify(sorted, null, 1) + "\n");
    const total = o => Object.values(o).reduce((a, f) => a + Object.values(f).reduce((x, y) => x + y, 0), 0);
    console.log(`token baseline: ${total(base)} → ${total(sorted)} hard-coded values${raise ? " (raised)" : ""}`); process.exit(0);
  }
  // part names: a class that is gone from the CSS means parts.js maps to nothing any more
  const { PARTS } = await import(new URL("../src/parts.js", import.meta.url));
  const css = files.filter(f => !f.endsWith("parts.js")).map(f => readFileSync(f, "utf8")).join("\n");
  const missing = [...new Set(PARTS.flatMap(([sel, , st]) => [...(sel.match(/\.[\w-]+/g) || []).map(c => c.slice(1)), ...Object.keys(st || {})]))]
    .filter(c => !new RegExp("\\." + c + "(?![\\w-])").test(css));
  if (missing.length) { console.log(`token check: src/parts.js maps classes that no longer exist: ${missing.join(", ")}. Point the part names at the new classes (the names themselves stay: themes use them).`); process.exit(1); }
  const bad = [];
  for (const [file, ks] of Object.entries(now)) for (const [k, n] of Object.entries(ks)) { const b = base[file]?.[k] || 0; if (n > b) bad.push({ file, k, n, b }); }
  let lower = 0; for (const [file, ks] of Object.entries(base)) for (const [k, b] of Object.entries(ks)) if ((now[file]?.[k] || 0) < b) lower++;
  if (!bad.length) { console.log(`token check: ok, no new hard-coded colours, radii or blurs${lower ? ` (${lower} values went down: run npm run tokens:update to lock that in)` : ""}`); process.exit(0); }
  console.log("token check: new hard-coded styling. Use a --hc-* token (src/styles.js :host, src/tokens.js), or mark a value that has to stay with /* literal: why */\n");
  for (const { file, k, n, b } of bad) {
    const [g, ...v] = k.split(" "), where = items.filter(i => i.file === file && i.g === g && i.v === v.join(" "));
    console.log(`  ${file}: ${g} ${v.join(" ")} ×${n} (baseline ${b})`);
    for (const w of where.slice(0, 6)) console.log(`      line ${w.line}${w.sel ? "  " + w.sel.slice(0, 70) + " { " + w.prop + " }" : "  " + (w.code || "")}`);
  }
  process.exit(1);
}

const by = (arr, key) => { const m = new Map(); for (const h of arr) { const k = key(h); (m.get(k) || m.set(k, []).get(k)).push(h); } return [...m].sort((a, b) => b[1].length - a[1].length); };
const out = { files: files.length, hits, outside, vars: { defined: Object.fromEntries(vars.defined), used: Object.fromEntries(vars.used) } };
const ji = process.argv.indexOf("--json");
if (ji > 0) writeFileSync(process.argv[ji + 1], JSON.stringify(out, null, 1));

console.log(`HaCasa token audit · ${files.length} files in src/ (lang/ skipped)\n`);
for (const kind of ["color", "radius", "shadow", "blur", "font", "fontsize"]) {
  const list = hits.filter(h => h.kind === kind), groups = by(list, h => h.v);
  console.log(`${kind.padEnd(9)} ${String(list.length).padStart(5)} uses · ${String(groups.length).padStart(4)} distinct values`);
}
console.log(`outside   ${String(outside.length).padStart(5)} colours in JS / html templates (inline styles, computed colours)`);
console.log(`vars      ${vars.defined.size} custom properties defined, ${vars.used.size} read\n`);
const per = by(hits.filter(h => h.kind === "color"), h => h.file).map(([f, l]) => `${f} ${l.length}`);
console.log("colours per file: " + per.join(" · "));
