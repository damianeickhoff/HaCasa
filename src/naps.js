// Unavailable cards: a small sleeping drawing per kind of device, with a playful line under the name instead of only
// "Unavailable" (that word stays, in the badge in the corner). Drawn with currentColor, so every theme colours them.
import { html, svg, nothing } from "lit";
import { t } from "./i18n.js";

/** the same sleepy face on everything: two closed eyes and a small mouth, around (x, y) */
const face = (x, y) => svg`<path d=${`M${x - 9} ${y}q3 3 6 0M${x + 3} ${y}q3 3 6 0M${x - 2} ${y + 6}q2 1.6 4 0`}/>`;
/* viewBox 0 0 84 60, the z's in the top right corner; .b = the soft fill of the body, .f = a filled detail */
const ART = {
  // a bulb with a nightcap
  light: svg`<path class="b" d="M29 43c0-5-8-8-8-18a17 17 0 0 1 34 0c0 10-8 13-8 18z"/><path d="M31 48.5h14M34 54h8"/><path class="b" d="M21.5 20C25 6 41-1 56 11c-4 0-6 2-5.5 6.5C42 13.5 30 14 21.5 20z"/><circle class="f" cx="58" cy="13" r="3.2"/>${face(38, 28)}`,
  // a plug that let go of its socket
  plug: svg`<rect class="b" x="22" y="19" width="32" height="27" rx="9"/><path d="M31 19V9M45 19V9M38 46v4c0 6 9 6 13 3s9-3 13 1"/>${face(38, 30)}`,
  // a blind that came down on one side
  cover: svg`<path d="M16 8h48"/><path class="b" d="M20 8h40v26l-40 10z"/><path d="M20 17h40M60 34v12"/><circle class="f" cx="60" cy="48" r="2.4"/>${face(40, 26)}`,
  // a thermostat with a scarf
  climate: svg`<circle class="b" cx="38" cy="25" r="18"/><path d="M38 7v4M22.4 16l3.4 2M53.6 16l-3.4 2"/><path class="b" d="M22 38c9 7 23 7 32 0l3 6c-11 8-27 8-38 0z"/><path class="b" d="M47 46l3 11 7-2-4-12"/>${face(38, 25)}`,
  // an old television
  media: svg`<rect class="b" x="16" y="17" width="46" height="31" rx="7"/><path d="M39 17L30 6M39 17l8-9M26 48l-3 6M52 48l3 6"/>${face(39, 30)}`,
  // a speaker
  speaker: svg`<rect class="b" x="22" y="7" width="32" height="46" rx="8"/><circle cx="38" cy="16" r="3.5"/><circle cx="38" cy="36" r="12.5"/>${face(38, 35)}`,
  // a fan on its foot
  fan: svg`<circle class="b" cx="38" cy="24" r="18"/><path d="M38 42v10M28 55c3-4 17-4 20 0z"/><circle cx="38" cy="24" r="13.5" opacity=".4"/>${face(38, 24)}`,
  // a padlock
  lock: svg`<path d="M28 25v-7a10 10 0 0 1 20 0v7"/><rect class="b" x="20" y="25" width="36" height="28" rx="8"/>${face(38, 37)}`,
  // a robot vacuum next to a dust bunny
  vacuum: svg`<path class="b" d="M10 46c0-16 9-24 22-24s22 8 22 24z"/><path d="M8 46h48M18 46v4M46 46v4M32 22v-4M28 18h8"/><circle class="b" cx="67" cy="46" r="5.5"/><path d="M64.5 41l-1.5-6M69 41l1.5-6"/>${face(32, 35)}`,
  // a camera with its lens shut
  camera: svg`<rect class="b" x="16" y="17" width="44" height="32" rx="8"/><path d="M27 17l3-6h16l3 6"/><circle cx="38" cy="33" r="11"/><path d="M30.5 32q7.5 6 15 0M33 35.500l-1.5 2.500M38 36.500v3M43 35.500l1.5 2.5"/>`,
  // one big eye, closed
  motion: svg`<path class="b" d="M14 27c10 18 38 18 48 0-10-9-38-9-48 0z"/><path d="M14 27c10 18 38 18 48 0M20 35.500l-4 5M30 40l-2 6M46 40l2 6M56 35.500l4 5"/>`,
  // a drop of water
  drop: svg`<path class="b" d="M38 5c9 12 17 20 17 31a17 17 0 0 1-34 0c0-11 8-19 17-31z"/>${face(38, 35)}`,
  // a small ghost: everything without a drawing of its own
  ghost: svg`<path class="b" d="M21 52V26a17 17 0 0 1 34 0v26l-5.7-5-5.6 5-5.7-5-5.7 5-5.6-5z"/>${face(38, 26)}`,
};
const LINES = {
  light: ["Doet even een dutje", "Ziet het licht even niet"],
  plug: ["Even de draad kwijt", "Kan de spanning niet aan"],
  cover: ["Laat zich even niet zien", "Hangt ergens anders rond"],
  climate: ["Geeft ons de koude schouder", "Chilt even ergens anders"],
  media: ["Speelt verstoppertje", "Even weg voor de reclame"],
  speaker: ["Speelt verstoppertje", "Zegt even niets meer"],
  fan: ["Is even uitwaaien", "Helemaal weggeblazen"],
  lock: ["Zoekt de sleutel nog", "Zegt even niets meer"],
  vacuum: ["Vast ergens onder de bank", "Is er met het stof vandoor"],
  camera: ["Is vandaag cameraschuw", "Even niet in beeld"],
  motion: ["Rust even de ogen", "Knijpt een oogje dicht"],
  drop: ["Staat even droog", "Verdampt, zo lijkt het"],
  ghost: ["Voelt even niets", "Van de radar verdwenen"],
};
const ANY = ["Is er even tussenuit", "Is gaan vissen"];
/** no jokes about a detector that should be guarding the house */
const SERIOUS = ["smoke", "gas", "carbon_monoxide", "heat", "safety", "moisture", "tamper"];

/** the line under the name: one per device that stays the same all day, and another one tomorrow */
export function napLine(id, kind, dc) {
  if (SERIOUS.includes(dc)) return t("Onbereikbaar");
  const own = LINES[kind] || LINES.ghost, pool = [...own, ...own, ...ANY], d = new Date();
  let h = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate(); for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12;   // spread, or the devices of one room all get the same line
  return t(pool[(h >>> 0) % pool.length]);
}
/** the badge in the corner and, with a kind, the drawing in the middle of the card */
export const ua = (kind, word) => html`<span class="ua"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><b>${word || t("Onbereikbaar")}</b></span>${kind ? html`<div class="nap" aria-hidden="true">
  <svg viewBox="0 0 84 60" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><g class="nb">${ART[kind] || ART.ghost}</g>
    <path class="nz" d="M66 16h4.5l-4.5 5.5h4.5"/><path class="nz z2" d="M74 3h6.5l-6.5 7.5h6.5"/></svg></div>` : nothing}`;

export const napStyles = `
  /* ===== unavailable: the controls are hidden, so what is left is centred: a drawing, the name and a line ===== */
  .card.unavailable.unavailable{grid-template-columns:1fr;grid-template-rows:1fr max-content max-content max-content 1fr;grid-template-areas:"." "z" "n" "s" ".";justify-items:center;text-align:center;padding:0 32px}
  .card.unavailable .i,.card.unavailable .c,.card.unavailable .lbl,.card.unavailable .prog,.card.unavailable hcn-cam-snap,:host .card.unavailable:is(.card,.media,.cover) .ctl{display:none}
  .card.unavailable .n{margin-bottom:2px}
  .card.unavailable .s{padding:0 3px;white-space:normal;text-wrap:balance;line-height:1.3}
  .card.unavailable .ua{width:auto;height:22px;padding:0 9px 0 5px;border-radius:999px;display:flex;align-items:center;gap:4px;opacity:.8}
  .card .ua b{font-size:10px;font-weight:700;letter-spacing:.3px;line-height:1}
  .card .nap{grid-area:z;width:92px;height:69px;margin:10px 0 8px 8px;color:var(--fg-2)}
  .card:not(.unavailable) .nap{display:none}
  .nap svg{display:block;width:100%;height:100%;overflow:visible}
  .nap .b{fill:currentColor;fill-opacity:.1}
  .nap .f{fill:currentColor}
  .nap .nb{transform-origin:38px 56px;animation:nap-b 4.2s ease-in-out infinite}
  .nap .nz{opacity:.75;animation:nap-z 4.2s ease-in-out infinite}
  .nap .z2{animation-delay:.7s}
  @keyframes nap-b{50%{transform:scale(1.025,.965)}}
  @keyframes nap-z{0%{opacity:0;transform:translate(-3px,5px)}35%,65%{opacity:.75;transform:none}100%{opacity:0;transform:translate(3px,-5px)}}
  :host(.still) .nap *,:host(.calm) .nap *{animation:none!important}
  @media (max-width:900px){
    .card.unavailable.unavailable{padding:0 8px}
    :host .card.climate.unavailable:not(.noname) .n{display:-webkit-box}   /* a working thermostat leaves its name out on a phone */
    .card.unavailable .ua{height:18px;padding:0 7px 0 4px;gap:3px}
    .card .ua b{font-size:8.5px}
    .card .nap{width:60px;height:45px;margin:14px 0 4px 5px}
  }
`;
