// The finer theme inputs (corners and borders per kind, state colours, pills, top bar, popups, icons). Nova and Classic
// draw these parts each in their own way, so instead of a variable with a fallback in every rule of both, an input only
// becomes CSS when a theme sets it: lookCss() writes the rules, themes.js puts them in the theme's sheet ahead of its own
// CSS. Without a theme nothing here exists. The selectors sit in :where(), so a theme's own CSS on a part always wins.
//
// A surface colour goes with an ink: --hc-popup-surface with --hc-popup-ink-rgb ("29,29,31" on a light colour). Setting the
// ink on a surface is enough, every text, line and fill in it follows (tokens.js); the icons follow from its brightness.

/** what the finer inputs are called (INPUTS in themes.js, docs/themes.md) */
export const LOOK_INPUTS = ["--hc-card-radius", "--hc-pill-radius", "--hc-popup-radius", "--hc-button-radius", "--hc-bar-radius",
  "--hc-card-border-width", "--hc-card-border-color", "--hc-pill-border-width", "--hc-pill-border-color", "--hc-card-scale", "--hc-title-k", "--hc-value-k", "--hc-small-k",
  "--hc-off-color", "--hc-off-ink-rgb", "--hc-open-ink-rgb", "--hc-heat-ink-rgb", "--hc-cool", "--hc-cool-ink-rgb",
  "--hc-pill-surface", "--hc-pill-ink-rgb", "--hc-pill-blur", "--hc-bar-surface", "--hc-bar-ink-rgb", "--hc-bar-blur",
  "--hc-popup-surface", "--hc-popup-ink-rgb", "--hc-popup-blur", "--hc-icon-k", "--hc-icon-bg"];

/* the parts. A card whose "on" only means "something to see" (people home, a list) counts as off in Classic, as it does there */
const BLOCKS = ".sblk,.kpi,.chart,.sechero,.ipbox,.ecard .hban,.lvside,.pvidle,.pvnote,.mvspk,.mvwho";   // the big blocks of the More and media pages
const PLAIN = ":not(.art,.appart,.cam,.wxsky)";   // not a card that shows a picture of its own
const OFF = `.card${PLAIN}:not(.on,.unavailable,.add,.heating,.cooling,.climate-detail)`;
const OFF_CLASSIC = `.card.on${PLAIN}:is(.people,.security,.air,.todo,.timers,.list,.graph,.value,.net,.garden,.leaving,.climate):not(.heating,.cooling,.climate-detail)`;
const PILL = ".pills button:not(.mlplay,.mvplay,.phplay,.padd),.quick button,.ppills button";
const BAR = ".nav .pill:not(.armed,.triggered,.floors),.nav .links:not(.floors),.logo .mark,.nav .menu,.nav .sbtn,.btabs,.bnav .sbtn";
const FLOORS = ".links.floors";   // its glass sits on ::before, so the dropdown can blur by itself
const POP = ".popup,.pmenu,.tdrop,.toast,.links .dd,.menu .dd";
const PANES = ".settings .tabs,.settings .scontent";
const BTN = [".card .ctl button", ".card .lbl.steps button", ".card .lbl.chips button", ".card .seg", ".card .seg button", ".card .socks button", ".card.scenes .s button", ".card .gtiles button",
  ".climate-mode-row>button", ".action-tile", ".popup .modes button", ".popup .therm button", ".popup .tadd button", ".popup .trow .tb button", ".popup .cnav button", ".popup .seg button",
  ".popup .chips button", ".popup .form .f button", ".popup .form .addline", ".popup .ltrow button", ".popup .lfxrow button", ".popup .htile .hl button", ".popup .pages>a"].join(",");

const icons = sel => `:where(${sel}) :where(img.ico,img[src^="data:image/svg"])`;
const isDark = rgb => { const [r, g, b] = String(rgb).split(",").map(Number); return .2126 * r + .7152 * g + .0722 * b < 128; };

/** the CSS for the finer inputs among a theme's tokens ("" when it sets none) */
export function lookCss(tok) {
  const out = [], has = k => tok[k] != null && tok[k] !== "", v = k => `var(${k})`;
  const rule = (sel, css, host = "") => out.push(`${host ? `:host(${host}) ` : ""}:where(${sel}){${css}}`);
  // the ink of a surface, and its icons (white line drawings, darkened on a light surface)
  const ink = (sel, k, host) => {
    if (!has(k)) return;
    const dark = isDark(tok[k]);
    rule(sel, `--hc-ink-rgb:${v(k)};--hc-ink-inverse-rgb:${dark ? "255,255,255" : "29,29,31"};--icof:${dark ? "brightness(.1)" : "none"};color:rgb(var(--hc-ink-rgb))`, host);
    out.push(`${host ? `:host(${host}) ` : ""}${icons(sel)}{filter:var(--icof)}`);
  };
  // a card's colour. Performance mode draws a card's glass as a tint over a bitmap of the photo (styles.js), so there the tint changes
  const paint = (sel, k, host = "") => {
    rule(sel, `background:${v(k)}`, ":not(.perf)" + host);
    rule(sel, `--hcn-tint:${v(k)}`, ".perf" + host);
    rule(`.page :is(${sel})`, `background:${v(k)}`, ".perf" + host);
    rule(sel, `background:${v(k)}`, ".classic.perf" + host);
  };
  const glass = (sel, k) => rule(sel, `backdrop-filter:blur(${v(k)}) saturate(1.3);-webkit-backdrop-filter:blur(${v(k)}) saturate(1.3)`, ":not(.perf)");

  /* corners */
  if (has("--hc-card-radius")) rule(`.card,.card .hglow,${BLOCKS}`, `border-radius:${v("--hc-card-radius")}`);
  if (has("--hc-popup-radius")) { out.push(`:host{--popr:${v("--hc-popup-radius")}}`); rule(POP, `border-radius:${v("--hc-popup-radius")}`); rule(".links .dd a", `border-radius:max(0px,calc(${v("--hc-popup-radius")} - 6px))`); }
  if (has("--hc-button-radius")) rule(BTN, `border-radius:${v("--hc-button-radius")}`);
  if (has("--hc-pill-radius")) rule(PILL, `border-radius:${v("--hc-pill-radius")}`);

  /* borders: a width without a colour takes the line colour, also in Classic, whose cards have a transparent one */
  for (const [k, sel] of [["--hc-card-border", `.card:not(.climate-detail),${BLOCKS}`], ["--hc-pill-border", PILL + "," + BAR]]) {
    if (has(k + "-width")) rule(sel, `border-width:${v(k + "-width")};border-style:solid`);
    if (has(k + "-width") || has(k + "-color")) rule(sel, `border-color:var(${k}-color,var(--hc-line-on))`);
  }

  if (has("--hc-card-border-width")) rule(".strip .card:not(.climate-detail)", "border-width:calc(var(--hc-card-border-width) / var(--cz,1) * 1.01)");   // the row zooms its cards (--cz), and a browser rounds a border down: 2px at 99% became 1px

  /* state colours: the status colours are tokens everywhere; with an ink next to it the whole card takes the colour */
  if (has("--hc-off-color")) for (const [sel, host] of [[OFF, ""], [OFF_CLASSIC, ".classic"]]) { paint(sel, "--hc-off-color", host); ink(sel, "--hc-off-ink-rgb", host); }
  for (const [k, sel] of [["--hc-open", ".card.cover.on"], ["--hc-heat", ".card.climate.heating:not(.unavailable,.climate-detail)"], ["--hc-cool", ".card.climate.cooling:not(.unavailable,.climate-detail)"]])
    if (has(k) && has(k + "-ink-rgb")) { paint(sel, k); ink(sel, k + "-ink-rgb"); }
  if (has("--hc-alert")) out.push(`:host(.classic){--k-alarm:${v("--hc-alert")}}`);
  if (has("--hc-warn")) out.push(`:host(.classic){--accent:${v("--hc-warn")}}`);

  /* pills, and the top bar: its own inputs, or else the pills' */
  if (has("--hc-pill-surface")) { rule(PILL, `background:${v("--hc-pill-surface")}`); rule(".pills button.on,.quick button.on,.ppills button.on", "background:color-mix(in srgb,var(--hc-pill-surface),rgb(var(--hc-ink-rgb)) 22%)"); }
  ink(PILL, "--hc-pill-ink-rgb");
  if (has("--hc-pill-blur")) glass(PILL, "--hc-pill-blur");
  const bar = what => ["--hc-bar-" + what, "--hc-pill-" + what].find(has);
  const surf = bar("surface"), blur = bar("blur"), rad = bar("radius");
  if (surf) {
    rule(BAR, `background:${v(surf)}`); out.push(`:where(${FLOORS})::before{background:${v(surf)}}`);
    ink(BAR + "," + FLOORS, surf.replace("surface", "ink-rgb"));
  }
  if (blur) { glass(BAR, blur); out.push(`:host(:not(.perf)) :where(${FLOORS})::before{backdrop-filter:blur(${v(blur)}) saturate(1.3);-webkit-backdrop-filter:blur(${v(blur)}) saturate(1.3)}`); }
  if (rad) { rule(BAR + "," + FLOORS, `border-radius:${v(rad)}`); rule(".nav .links .rl a,.nav .links>a,.links .fl>a,.btabs a", `border-radius:max(0px,calc(${v(rad)} - 4px))`); }

  /* popups, menus and the settings panes (the room menu can't blur the page behind it, styles.js: a see-through colour goes on a solid one); the blur behind a popup is a layer of the overlay (styles.js), which reads --hc-blur-strong */
  if (has("--hc-popup-surface")) { rule(POP, `background:${v("--hc-popup-surface")}`); rule(".links .dd", `background:linear-gradient(${v("--hc-popup-surface")} 0 0),var(--k-card,var(--hc-pane-solid))`); rule(".settings", `--pane:${v("--hc-popup-surface")}`); }
  ink(POP + "," + PANES, "--hc-popup-ink-rgb");
  if (has("--hc-popup-blur")) { rule(".overlay,.settings,.links .dd", `--hc-blur-strong:${v("--hc-popup-blur")}`); glass(".pmenu,.tdrop,.toast", "--hc-popup-blur"); }

  /* icons: their size (the card's layout follows) and a round plate behind them */
  if (has("--hc-icon-k")) rule(".card>.i", `zoom:${v("--hc-icon-k")}`);
  if (has("--hc-icon-bg")) {
    const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(tok["--hc-icon-bg"]), dark = !!hex && !isDark(hex.slice(1).map(x => parseInt(x, 16)).join());   // a light plate: a dark icon on it, whatever the card's own ink
    rule(".card>.i", `position:relative;isolation:isolate${hex ? `;--icof:${dark ? "brightness(.1)" : "none"};color:rgb(${dark ? "29 29 31" : "255 255 255"})` : ""}`);   // literal: the ink on the plate
    rule(".card>.i>*", "scale:.66");   // the icon gets smaller inside the plate, so the plate takes no room from the name under it
    if (hex) out.push(`${icons(".card>.i")}{filter:var(--icof)}`);
    out.push(`:where(.card>.i)::before{content:"";position:absolute;z-index:-1;inset:-2px;border-radius:50%;background:${v("--hc-icon-bg")}}`);
  }
  return out.join("\n");
}
