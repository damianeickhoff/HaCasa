// Stable part names for themes (custom CSS). Nova's class names are internal and change whenever the markup does; these
// names are the public API and stay. A theme targets them inside the panel with [part~="card"] or :host::part(card on),
// and a dashboard theme outside it with hacasa-nova::part(card). Every element gets its role, a card also its kind and
// its state, so ::part(card light on) is a light that is on.
//
// One table, applied after every render (panel.js updated), instead of part="" in some forty templates: when a class is
// renamed, only this table changes and themes keep working. Documented in docs/development.md (Styling → Parts).
//
// [selector, part, { class: extra part name, … }]
export const PARTS = [
  [".bg", "background"],
  [".nav", "topbar"],
  [".nav .logo", "logo"],
  [".nav .links a", "nav-link", { active: "active" }],
  [".title h1", "greeting"],
  [".title .temp", "eyebrow"],
  [".title .sub", "subtitle"],
  [".title .ticker", "ticker"],
  [".title .pills button", "pill", { on: "on" }],
  [".wx", "weather-summary"],
  [".wdg", "widget"],
  [".strip", "card-row"],
  [".card", "card", {
    on: "on", unavailable: "unavailable", tinted: "colored", heating: "heating", cooling: "cooling",
    light: "light", climate: "climate", cover: "cover", media: "media", cam: "camera", wxsky: "weather", fan: "fan",
    plug: "plug", group: "group", people: "people", security: "security", todo: "todo", air: "air", garden: "garden", plants: "plants",
    timers: "timers", ev: "ev", value: "sensor", graph: "graph", planes: "planes", waste: "waste"
  }],
  [".card>.i", "card-icon"],
  [".card>.c", "card-state"],
  [".card>.n", "card-name"],
  [".card>.s", "card-info"],
  [".overlay", "overlay"],
  [".popup", "popup"],
  [".popup>h2", "popup-title"],
  [".pmenu", "menu"],
  [".toast", "toast"],
  [".banner", "banner"],
  [".btabs", "tab-bar"]
];
const SEL = PARTS.map(r => r[0]).join(",");

/** give the elements under root their part names; only touches an attribute when it changes */
export function applyParts(root) {
  for (const el of root.querySelectorAll(SEL)) {
    const names = [];
    for (const [sel, part, states] of PARTS) {
      if (!el.matches(sel)) continue;
      names.push(part);
      if (states) for (const c of el.classList) if (states[c]) names.push(states[c]);
    }
    const v = names.join(" ");
    if (el.getAttribute("part") !== v) el.setAttribute("part", v);
  }
}
