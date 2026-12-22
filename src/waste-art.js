// The drawings of the waste card: a wheelie bin in any colour, the street it stands in and the truck. The light comes from
// the left. A bin has one colour (--b); its lid and its shaded side are mixed from it, so every colour looks right.
import { svg, nothing } from "lit";

const MARK = {   // the line icons of icons/*.svg, on the front of the bin
  gft: "M23 16c-3-3-8-3-11 0-5 4-6 12-3 19 3 6 7 10 11 10 2 0 3-1 5-1s3 1 5 1c4 0 8-4 11-10 1-3 2-6 2-9a8 8 0 0 1-9-5c-2-2-5-3-8-3-1 0-2 0-3 1ZM25 16c0-4 3-7 6-8",
  pmd: "M20 5h10v6l4 7v22a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V18l4-7V5ZM16 26h18M16 34h18",
  papier: "M9 7h26v31a5 5 0 0 0 5 5H14a5 5 0 0 1-5-5V7ZM35 17h5v21a5 5 0 0 1-5 5M15 15h14M15 22h14M15 29h9",
  glas: "M13 18h24v22a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5V18ZM16 18v-5h18v5M15 7h20v6H15ZM13 26h24M13 37h24",
  rest: "M18 13l-2-6h18l-2 6M12 13h26l-3 30H15ZM20 21v15M25 21v15M30 21v15",
  trash: "M8 12h34M19 12V8h12v4M11.5 12l2.3 32h22.4l2.3-32M20 19l.8 19M25 19v19M30 19l-.8 19" };

/** what is in it, from the name of the pickup, in the languages HaCasa speaks and a few around them */
const KINDS = [
  ["gft", /gft|groen|groente|tuin|bio|organi|garden|yard|green|food|compost|grün|gruen|végétaux|vegetaux|déchets verts|orgánic/i],
  ["papier", /papier|paper|karton|carton|cardboard|papel|pappe|纸/i],
  ["glas", /glas|glass|verre|vidrio|szkło|szklo|玻璃/i],
  ["pmd", /pmd|pbd|plastic|plastik|plastique|plástico|tworzyw|metale|packaging|verpackung|emballage|envases|gelb|yellow|recycl|wertstoff|可回收/i],
  ["rest", /rest|grijs|grey|gray|general|residual|landfill|refuse|rubbish|garbage|hausmüll|ordures|ménag|zmieszan|trash/i]];
export const wasteKind = l => KINDS.find(([, re]) => re.test(l || ""))?.[0] || "trash";
const COLORS = { gft: "#62a84c", pmd: "#f08a24", papier: "#4a84d6", glas: "#2f9c95", rest: "#7a8089", trash: "#8a7a6c" };   // literal: the colours of real bins (content)
/** the colour of a pickup: the chosen one, else the usual colour of its kind */
export const binColor = w => /^#[0-9a-f]{6}$/i.test(w?.color || "") ? w.color : COLORS[wasteKind(w?.label)];

/** a bin with its wheels on (x, y), h high: { open: the lid up in degrees, dim: further away, mark: the icon on the front } */
export function bin(w, x, y, h, { open = 0, dim = 1, mark = true } = {}) {
  const k = h / 136;
  return svg`<g class="wbin" style=${`--b:${binColor(w)}`} opacity=${dim} transform=${`translate(${x} ${(y - h).toFixed(1)}) scale(${k.toFixed(3)})`}>
    <ellipse cx="56" cy="134" rx="46" ry="5" class="sh"></ellipse>
    <rect x="80" y="112" width="13" height="24" rx="6" class="wh"></rect><rect x="20" y="118" width="12" height="18" rx="6" class="wh"></rect>
    <path class="b" d="M14 33h78l-8 92a8 8 0 0 1-8 7H30a8 8 0 0 1-8-7Z"></path>
    <path class="d" opacity=".62" d="M69 33h23l-8 92a8 8 0 0 1-8 7H66Z"></path>
    <path class="l" opacity=".7" d="M14 33h9l7 99a8 8 0 0 1-8-7Z"></path>
    <path class="sh" d="M14 33h78l-.8 9H14.8Z"></path>
    ${open ? svg`<path class="wh" d="M15 33h76l-3-7H19Z"></path>` : nothing}
    <g transform=${`rotate(${-open} 92 30)`}><path class="d" d="M8 34c0-9 4-14 13-15l58-4c10 0 18 7 19 19Z"></path><path class="l" opacity=".55" d="M14 27c2-4 5-5 9-5l54-3c5 0 9 2 11 5Z"></path><rect class="d" x="90" y="18" width="12" height="13" rx="5"></rect></g>
    ${mark ? svg`<path class="mk" transform="translate(27 58) scale(.92)" d=${MARK[wasteKind(w.label)]}></path>` : nothing}</g>`;
}

/** the garbage truck, driving to the left, its wheels on (x, y) */
const truck = (x, y, h) => svg`<g class="wtruck" transform=${`translate(${x} ${(y - h).toFixed(1)}) scale(${(h / 107).toFixed(3)})`}>
  <ellipse cx="108" cy="106" rx="98" ry="5" class="sh"></ellipse>
  <path class="t1" d="M66 14h104c20 0 34 14 36 34l2 42H66Z"></path><path class="t2" d="M66 62h141l1 28H66Z"></path><path class="t3" d="M66 50h140l1 10H66Z"></path><path class="t6" d="M160 14h10c20 0 34 14 36 34l2 42h-26c2-30-2-60-22-76Z"></path>
  <path class="ln" d="M84 22v26M102 22v26M120 22v26M138 22v26"></path>
  <path class="t3" d="M8 90V56l12-28a8 8 0 0 1 7-5h35v67Z"></path><path class="t4" d="M8 72h54v18H8Z"></path><path class="t5" d="M17 54l10-22h15v22ZM47 32h11v22H47Z"></path>
  <rect class="t7" x="5" y="76" width="9" height="8" rx="3"></rect><rect class="t7" x="30" y="12" width="16" height="9" rx="4"></rect>
  ${[36, 138, 172].map(c => svg`<circle class="wh" cx=${c} cy="92" r="15"></circle><circle class="hb" cx=${c} cy="92" r="6"></circle>`)}</g>`;

/* Every scene is drawn twice, for the card on a computer (320 × 200) and on a phone (168 × 132): the CSS shows one. It is
   anchored to the right of the card, so a card that is wider or narrower keeps its bins. */
const SIZE = { big: [320, 200, 142], ph: [168, 132, 92] };
const frame = (ph, body) => svg`<svg class=${ph ? "wart ph" : "wart"} viewBox=${`0 0 ${SIZE[ph ? "ph" : "big"][0]} ${SIZE[ph ? "ph" : "big"][1]}`} aria-hidden="true">${body}</svg>`;

/** on the kerb. now: the pickups of the next day there is one; later: the ones after that; mode "week", "eve" or "day"; out: the bin has been put out */
export const kerbArt = (now, later, mode, out) => [false, true].map(ph => {
  const [W, H, g] = SIZE[ph ? "ph" : "big"], eve = mode === "eve", day = mode === "day", two = now.length > 1;
  const house = svg`<path class="far" d=${`M${W * .34} ${g}v-${H * .13}q0-9 10-9h${W * .16}v-${H * .07}l${W * .13}-${H * .13} ${W * .13} ${H * .13}v${H * .07}h${W * 4}v${H * .2}Z`}></path>`;
  const win = x => svg`<rect class="win" x=${W * x} y=${g - H * .17} width=${W * .045} height=${H * .075} rx="1.5"></rect>`;
  const lamp = svg`<path class="glow" d=${`M${W - (ph ? 22 : 34)} ${g - H * .5}l-${W * .2} ${H * .62}h${W * .3}Z`}></path><path class="lamp" stroke-width=${ph ? 2.5 : 3.5} d=${`M${W - (ph ? 10 : 16)} ${g + 6}v-${H * .5}q0-8-8-8h-${ph ? 6 : 12}`}></path><circle class="win" cx=${W - (ph ? 24 : 36)} cy=${g - H * .5 - (ph ? 2 : 3)} r=${ph ? 3 : 5}></circle>`;
  const stars = ph ? nothing : svg`<g class="star"><circle cx="196" cy="26" r="1.2"></circle><circle cx="246" cy="44" r="1"></circle><circle cx="214" cy="56" r=".9"></circle></g>`;
  // the evening before, the bin still stands back at the house; once it is out it stands at the kerb, under the lamp
  const spot = eve && !out ? (ph ? [104, 116, 52, 36] : [206, 170, 84, 62]) : day ? (ph ? [50, 120, 47, 34] : [122, 186, 75, 58]) : (ph ? [104, 122, 64, 44] : [216, 186, 101, 68]);
  const [x, y, h, step] = spot, near = now.slice(0, ph || eve || day ? 2 : 3);
  return frame(ph, svg`${day ? svg`<path class="sun" d=${`M${W * .62 - (ph ? 22 : 36)} ${g}a1 1 0 0 1 ${ph ? 44 : 72} 0Z`}></path>` : nothing}${eve ? stars : nothing}${house}${eve && !(ph && two) ? [win(.455), win(.525)] : nothing}${eve ? lamp : nothing}
    ${mode === "week" && !two ? later.slice(0, ph ? 1 : 3).map((w, i) => bin(w, ph ? 76 : 176 - i * 40, ph ? 98 : 150, ph ? 31 : 52, { mark: false, dim: .8 })).reverse() : nothing}
    ${day ? truck(ph ? 104 : 206, ph ? 124 : 190, ph ? 59 : 88) : nothing}
    ${near.map((w, i) => bin(w, x - i * step, y, i ? h * .94 : h)).reverse()}`);
});

/** one big bin, half off the card; a second one on the same day stands behind it. mode "day": its lid is open; low: a word instead of a number, the bin stays below it */
export const bigArt = (now, mode, low) => [false, true].map(ph => {
  const [W, H] = SIZE[ph ? "ph" : "big"], lit = mode !== "week", two = now.length > 1;
  const at = low ? (ph ? [86, 176, 118] : [194, 246, 180]) : ph ? [78, 154, 122] : [158, 238, 200];
  const [x, y, h] = two && !low ? (ph ? [96, 154, 106] : [186, 238, 182]) : at;
  return frame(ph, svg`<path class="slant" style=${`--b:${binColor(now[0])}`} d=${`M${W * (lit ? .6 : .64)} 0H${W * 5}V${H}H${W * (lit ? .38 : .44)}Z`}></path>
    ${two ? bin(now[1], x - h * .32, y - h * .02, h * .84, { dim: .9 }) : nothing}
    ${bin(now[0], x, y, h, { open: mode === "day" ? 24 : 0 })}`);
});

export const wasteArtStyles = `
  .wart{position:absolute;right:0;top:0;height:100%;width:auto;overflow:visible;display:block}
  .wart.ph{display:none}
  .wart .wbin .b{fill:var(--b)} .wart .wbin .d{fill:color-mix(in srgb,var(--b) 66%,black)} .wart .wbin .l{fill:color-mix(in srgb,var(--b) 66%,white)}
  .wart .wbin .mk{fill:none;stroke:white;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}   /* literal: the print on the bin */
  .wart .sh{fill:black;opacity:.16} .wart .wh{fill:#26282c} .wart .hb{fill:#a9acb2}   /* literal: the shadow, tyres and hubs of the drawing */
  .wart .t1{fill:#f6f5f2} .wart .t2{fill:#dcdad4} .wart .t3{fill:#f08a24} .wart .t4{fill:#c4660c} .wart .t5{fill:#cfe6f2} .wart .t7{fill:#ffd98a}   /* literal: the truck */
  .wart .t6{fill:black;opacity:.1} .wart .ln{fill:none;stroke:#dcdad4;stroke-width:4}   /* literal: the truck */
  .wart .win{fill:#ffd57a} .wart .glow{fill:#ffe6a3;opacity:.2} .wart .lamp{fill:none;stroke:#0f1530;stroke-linecap:round} .wart .star{fill:white;opacity:.7} .wart .sun{fill:#ffd9a0}   /* literal: the evening and the morning in the drawing */
  .wart .far{fill:rgba(var(--hc-ink-rgb),.06)}
  .wart .slant{fill:var(--b);opacity:.18}
  @media (max-width:900px){ .wart{display:none} .wart.ph{display:block} }
`;
