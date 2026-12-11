// Theme tokens that are computed from the ink (the foreground colour). A custom property resolves where it is declared,
// so they are declared on :host and again on every surface (SURFACES, in styles.js): a surface that sets its own ink,
// --hc-ink-rgb (a comma triplet, like a white Classic card), gets its own fills, lines and text colours inside it, and
// var(--hc-fill-2) inside a white card is dark. A rule that sets the ink on an element that is not a surface adds INK
// itself. --hc-ink-rgb / --hc-ink-inverse-rgb are the theme inputs.
export const INK = `--hc-ink-c:var(--hc-ink-rgb);
    --hc-ink:rgb(var(--hc-ink-c)); --hc-ink-2:rgba(var(--hc-ink-c),.78); --hc-ink-3:rgba(var(--hc-ink-c),.55); --hc-ink-4:rgba(var(--hc-ink-c),.4);
    --hc-fill-1:rgba(var(--hc-ink-c),.06); --hc-fill-2:rgba(var(--hc-ink-c),.08); --hc-fill-3:rgba(var(--hc-ink-c),.1); --hc-fill-4:rgba(var(--hc-ink-c),.12);
    --hc-fill-5:rgba(var(--hc-ink-c),.14); --hc-fill-6:rgba(var(--hc-ink-c),.2); --hc-fill-7:rgba(var(--hc-ink-c),.3);
    --hc-line:rgba(var(--hc-ink-c),.14); --hc-line-on:rgba(var(--hc-ink-c),.38); --hc-line-soft:rgba(var(--hc-ink-c),.08);
    --hc-ink-inverse:rgb(var(--hc-ink-inverse-rgb));
    --hc-accent:var(--hc-accent-color,rgba(var(--hc-ink-c),.9)); --hc-on-accent:var(--hc-on-accent-color,var(--hc-ink-inverse));   /* a theme may set the accent (themes.js) */
    --hc-accent-soft:var(--hc-accent-soft-color,rgba(var(--hc-ink-c),.26));   /* the active room pill and tab: soft "selected" */
    --hc-fill-8:rgba(var(--hc-ink-c),.4); --hc-track:rgba(var(--hc-ink-c),.25); --hc-track-on:rgba(var(--hc-ink-c),.35); --hc-progress:rgba(var(--hc-ink-c),.85);
    --hc-highlight:0 1px 0 rgba(var(--hc-ink-c),.08) inset;`;

/* everything that is a surface (a card, pill, popup, pane): a theme may give it its own ink */
export const SURFACES = [
  ".card", ".popup", ".pmenu", ".tdrop", ".toast", ".banner", ".pill", ".links", ".logo .mark", ".menu", ".sbtn",
  ".pills button", ".wx .wbar", ".etools button", ".settings .tabs", ".settings .scontent", ".searchbar", ".sres", ".drawer", ".btabs",
  /* More pages (pages.js) and the media pages */
  ".sblk", ".kpi", ".chart", ".sechero", ".ipbox", ".ppills button", ".quick button", ".seg.pseg", ".x", ".pp", ".np-back",
  ".mltitle .pills .mldev", ".mltitle .mlfilt .mlgen", ".mvbar .mvsrch", ".pvtags button", ".lvside", ".pvidle", ".pvnote", ".mvspk", ".mvwho", ".ecard .hban",
  /* unsaved settings (unsaved.js): the list of changes and the question after a reload */
  ".chgpop", ".dofr"
].join(",");
// the old names (styles.js :host), re-declared with INK on every surface so they follow its ink too
export const ALIASES = `--fg:var(--hc-ink); --fg-2:var(--hc-ink-2); --fg-3:var(--hc-ink-3); --line:var(--hc-line); --line-on:var(--hc-line-on);`;
