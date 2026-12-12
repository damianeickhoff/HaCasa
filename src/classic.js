// Classic theme (Settings → General → Look → Theme): the HaCasa Classic look on Nova. Same views, same photo as the page
// background; every card, pill, popup and pane becomes a solid Classic surface (white or charcoal, soft shadow, round),
// lit cards fill warm orange, open covers blue. Only the bare text on the photo (greeting, date, clock, title) stays white.
//
// How it recolours: Classic is a theme on Nova's tokens. Nova draws its foreground with the ink tokens (tokens.js) and
// every surface (SURFACES) re-declares them, so a Classic surface only sets its ink (--hc-ink-rgb, --hc-ink-inverse-rgb):
// every text, icon, line and fill inside it follows, and a lit card sets the ink back to white. The photo and the bare
// text on it keep Nova's white ink.

import { INK, SURFACES as SURF } from "./tokens.js";

const NOLIT = ":not(.art):not(.appart):not(.cam):not(.wxsky):not(.people):not(.security):not(.air):not(.todo):not(.timers):not(.list):not(.graph):not(.value):not(.net):not(.garden):not(.leaving):not(.climate)";
export const SOLID = [".pill", ".logo .mark", ".menu", ".sbtn", ".pills button", ".wx .wbar", ".etools button:not(.on)", ".ppills button:not(.on)", ".quick button", ".seg.pseg", ".x", ".pp",
  ".mltitle .pills .mldev", ".mltitle .mlfilt .mlgen:not(.on)", ".mvbar .mvsrch", ".pvtags button", ".np-back"].join(",");
/* the big blocks of the More pages: cards on the photo, like the room cards */
const BLOCK = [".sblk", ".kpi", ".chart", ".sechero", ".ipbox", ".ecard .hban", ".lvside", ".pvidle", ".pvnote", ".mvspk", ".mvwho"].join(",");   /* + the media pages' side panels */

export const classicStyles = `
  :host(.classic){
    --k-ink:#16171a; --k-card:#fff; --k-card2:#f2f2f4; --k-rgb:22,23,26; --k-wi:255,255,255; --k-icof:brightness(.1); --k-icoi:none;
    --k-sh:rgba(149,157,165,.2) 0 8px 24px; --k-shs:rgba(149,157,165,.22) 0 3px 10px;
    --k-lit:var(--hc-lit-color,#dd8a4c); --hc-lit-ink-rgb:255,255,255; --hc-lit-icof:none; --k-sel:var(--hc-accent-color,var(--k-ink)); --k-on-sel:var(--hc-on-accent-color,var(--k-card)); --k-blue:#6f8fd6; --k-heat:#c8502e; --k-cool:#4f9fd0; --k-rain:#2f6fc4; --k-raini:#9cc7ff;
    --r:16px; --r-sm:10px; --accent:#f0a03a;
    --k-alarm:#e2553b; --k-cam:#24262a; --k-knob:#fff; --k-knob-sh:0 1px 5px rgba(0,0,0,.3); --k-glass:rgba(255,255,255,.8); --k-fade:rgba(255,255,255,.4);
    --k-sh-pop:0 24px 70px rgba(0,0,0,.28); --k-title-sh:0 2px 24px rgba(0,0,0,.3);
  }
  :host(.classic.cdark){
    --k-ink:#f3f3f1; --k-card:#1b1b1d; --k-card2:#28282b; --k-rgb:255,255,255; --k-wi:29,29,31; --k-icof:none; --k-icoi:brightness(.1);
    --k-sh:rgba(0,0,0,.3) 0 8px 24px; --k-shs:rgba(0,0,0,.25) 0 3px 10px;
    --k-lit:var(--hc-lit-color,#c26f31); --hc-lit-ink-rgb:255,255,255; --hc-lit-icof:none; --k-sel:var(--hc-accent-color,var(--k-ink)); --k-on-sel:var(--hc-on-accent-color,var(--k-card)); --k-blue:#5f80c2; --k-heat:#b9482a; --k-cool:#3f86b5; --k-rain:#86b4f2; --k-raini:#2f6fc4;
  }
  :host(.classic) :where(${SURF}){   /* :where: no weight, so the state rules below and Nova's own win */
    --hc-ink-rgb:var(--k-rgb); --hc-ink-inverse-rgb:var(--k-wi); --icof:var(--k-icof); ${INK}
    --fg:rgb(var(--hc-ink-rgb)); --fg-2:rgba(var(--hc-ink-rgb),.72); --fg-3:rgba(var(--hc-ink-rgb),.54);
    --line:rgba(var(--hc-ink-rgb),.1); --line-on:rgba(var(--hc-ink-rgb),.22); --card:rgba(var(--hc-ink-rgb),.06); --card-on:rgba(var(--hc-ink-rgb),.14);
    color:var(--fg);
  }
  :host(.classic) :is(${SURF}) :is(img.ico,img[src^="data:image/svg"]){filter:var(--icof)}   /* Nova's own icons are white line drawings */

  /* ===== top bar, hero pills, weather strip ===== */
  :host(.classic) :is(${SOLID}){background:var(--k-surf,var(--k-card));border-color:transparent;box-shadow:var(--k-shs);backdrop-filter:var(--k-bf,none);-webkit-backdrop-filter:var(--k-bf,none)}
  :host(.classic) .links.floors{background:none;box-shadow:none}
  :host(.classic) .links.floors::before{background:var(--k-card);border-color:transparent;box-shadow:var(--k-shs);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .links .dd,:host(.classic) .links.srch .searchbar{background:var(--k-card);border-color:transparent;box-shadow:var(--k-sh);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .links a:hover{background:rgba(var(--hc-ink-rgb),.06);color:var(--fg)}
  :host(.classic) .links a.active,:host(.classic) .links .dd a.active,:host(.classic) .btabs a.active,:host(.classic) .nav.open .links a.active{background:var(--k-sel);color:var(--k-on-sel);--icof:var(--k-icoi)}
  :host(.classic) .pills button.cond{opacity:.7}
  :host(.classic) .alarm.pill.armed{background:var(--k-sel);color:var(--k-on-sel);--icof:var(--k-icoi)}
  :host(.classic) .alarm.pill.triggered{background:var(--k-alarm);color:var(--hc-ink);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .npills .npill.on{background:var(--k-sel);color:var(--k-on-sel);--icof:var(--k-icoi)}
  :host(.classic) .title h1{text-shadow:var(--k-title-sh)}

  /* ===== cards ===== */
  /* lit = a device that is on (orange); cards whose "on" only means "something to see" (people home, an alarm, a list) stay white */
  :host(.classic) .card{background:var(--k-surf,var(--k-card));border-color:transparent;box-shadow:var(--k-sh);backdrop-filter:var(--k-bf,none);-webkit-backdrop-filter:var(--k-bf,none);border-radius:22px}
  :host(.classic) .card.art,:host(.classic) .card.appart{border-color:transparent}
  :host(.classic) .card.cam{background:var(--k-cam)}   /* the snapshot's text is white (styles.js): a dark card under it, not the white one */
  :host(.classic) .card.on${NOLIT}{background:var(--k-lit);--hc-ink-rgb:var(--hc-lit-ink-rgb);--hc-ink-inverse-rgb:150,84,36;--icof:var(--hc-lit-icof);${INK}}
  :host(.classic) .card.cover.on${NOLIT}{background:var(--k-blue);--hc-ink-inverse-rgb:52,78,140;${INK}}
  :host(.classic) .card.climate.heating:not(.unavailable){background:var(--k-heat);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .card.climate.cooling:not(.unavailable){background:var(--k-cool);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .card.unavailable{background:var(--k-card2);border-color:transparent;box-shadow:none}
  @media (hover:hover){
    :host(.classic) .card:hover{background-color:var(--k-surf,var(--k-card))}
    :host(.classic) .card.on${NOLIT}:hover{background-color:var(--k-lit)}
    :host(.classic) .card.cover.on${NOLIT}:hover{background-color:var(--k-blue)}
  }
  :host(.classic) .card .ctl button{background:rgba(var(--hc-ink-rgb),.08);border-color:transparent;color:var(--fg)}
  :host(.classic) .card .ctl button:active{background:rgba(var(--hc-ink-rgb),.16)}
  /* performance mode: a solid card has no blurred bitmap of the photo under it */
  :host(.classic.perf) .strip .card:not(.appart):not(.art){background:var(--k-card)}
  :host(.classic.perf) .strip .card.on${NOLIT}{background:var(--k-lit)}
  :host(.classic.perf) .strip .card.cover.on${NOLIT}{background:var(--k-blue)}
  :host(.classic.perf) .strip .card.unavailable:not(.appart):not(.art){background:var(--k-card2)}
  @media (hover:hover){ :host(.classic.perf) .strip .card:hover{--hcn-tint:transparent} }

  /* light Classic on a light built-in background: cards and pills let a little of it through (not in performance mode: no
     live blur there; not on a photo: white over a dark photo turns grey) */
  :host(.classic.lightbg:not(.cdark):not(.calm)){--k-surf:var(--k-glass);--k-bf:blur(22px) saturate(1.5)}
  /* a soft reflection of the cards below them, like on a tabletop (Settings → Appearance → Reflection) */
  @media (min-width:901px){ :host(.reflect) .strip .card{-webkit-box-reflect:below 6px linear-gradient(transparent calc(100% - var(--rf,34px)),rgba(0,0,0,.1) calc(100% - var(--rf,34px) * .55),rgba(0,0,0,.46))}   /* fades out before the card row ends: no hard edge */
  }
  @media (min-width:901px) and (min-height:860px){ :host(.reflect) .strip{bottom:calc(85px - 42px - 28px - 64px);padding-bottom:140px} :host(.reflect){--rf:60px} }   /* a longer reflection on a tall screen: the row reaches further down, the cards stay where they are */

  /* Classic: no dark shadow at the end of the card row; the cards themselves fade out to see-through there */
  @media (min-width:901px){
    :host(.classic) .sfade{display:none}
    :host(.classic) .strip{--fl:0px;--fr:90px;-webkit-mask-image:linear-gradient(to right,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent);mask-image:linear-gradient(to right,transparent,#000 var(--fl),#000 calc(100% - var(--fr)),transparent)}
    :host(.classic) .strip.atend{--fr:0px}
    /* room on the left for the first card's shadow: the row clipped it in a straight line where the row starts */
    :host(.classic) .strip{left:calc(var(--pad) - 32px);padding-left:32px;scroll-padding-left:32px}
    :host(.classic) .strip.scrolled{--fl:72px}
  }
  /* the card's edit badge in Classic: a solid pill */
  :host(.classic) .ecard .ebadge{background:var(--k-card);border-color:transparent;box-shadow:var(--k-shs);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .ecard .ebadge>.grip{color:var(--k-ink)}
  :host(.classic) .ecard .ebadge>.grip:hover{background:color-mix(in srgb,var(--k-ink) 8%,transparent)}
  :host(.classic) .ecard .ebadge>button{color:var(--k-ink);--icof:var(--k-ico);background:none!important;box-shadow:none!important;border:0!important}
  :host(.classic) .ecard .ebadge>button:hover{background:color-mix(in srgb,var(--k-ink) 8%,transparent)!important}

  /* the reflection is the plain mirrored card, fading out (a blurred band under it looked patchy and did not follow the
     cards in the editor); .rblur stays in the page, unused */
  .rblur{display:none}

  /* ===== built-in backgrounds (abstract.js): a lighter scrim; on a light one the text on the page turns dark ===== */
  .bg.abs::after{opacity:.45}
  /* they move: the same colours turned around on top, drifting and breathing, so the blobs slowly change places */
  .bg.abs{overflow:hidden}
  .bg.abs::before{content:"";position:absolute;inset:-25%;background:var(--bg) center center / cover no-repeat;opacity:.5;animation:absdrift 26s ease-in-out infinite alternate;will-change:transform,opacity}
  @keyframes absdrift{0%{transform:rotate(180deg) translate(7%,5%) scale(1.05);opacity:.25}50%{opacity:.7}100%{transform:rotate(205deg) translate(-6%,-4%) scale(1.22);opacity:.45}}
  :host(.still) .bg.abs::before,:host(.calm) .bg.abs::before{animation:none}
  :host(.classic.lightbg) .bg::after{display:none}
  :host(.classic.lightbg){--hc-ink-rgb:22,23,26;--hc-ink-inverse-rgb:255,255,255;--icof:brightness(.1);${INK}}
  :host(.classic.lightbg) .title h1{text-shadow:none}
  :host(.classic.lightbg) .sfade.r{background:linear-gradient(to left,var(--k-fade),transparent)}
  :host(.classic.lightbg) .sfade.l{background:linear-gradient(to right,var(--k-fade),transparent)}

  /* ===== More pages ===== */
  :host(.classic) :is(${BLOCK}){background:var(--k-card);border-color:transparent;box-shadow:var(--k-sh);backdrop-filter:none;-webkit-backdrop-filter:none;border-radius:22px}
  :host(.classic) .kpi.on{background:var(--k-lit);--hc-ink-rgb:var(--hc-lit-ink-rgb);--icof:none;${INK}}
  :host(.classic) .sechero.armed{background:var(--k-ink);--hc-ink-rgb:var(--k-wi);--hc-ink-inverse-rgb:var(--k-rgb);--icof:var(--k-icoi);${INK}}
  :host(.classic) .sechero.alert{background:var(--k-alarm);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .ppills button.on{background:var(--k-sel);color:var(--k-on-sel);border-color:transparent;--icof:var(--k-icoi)}

  /* ===== bottom bar, popups, menus, toasts ===== */
  :host(.classic) .banner{background:var(--k-card);border-top-color:var(--line);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) :is(.popup,.pmenu,.tdrop,.toast){background:var(--k-card);border-color:transparent;box-shadow:var(--k-sh),var(--k-sh-pop);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .popup{border-radius:24px}
  :host(.classic){--popr:24px}   /* the popup's glass layer (styles.js) follows the corners */
  :host(.classic) .popup .foot{background:color-mix(in srgb,var(--k-card) 82%,transparent)}
  /* ===== popups: Classic tiles. Nova's glass rows and buttons have a hairline border and a grey wash; Classic uses soft
     borderless tiles, ink for what is on or picked, warm orange for a lamp that is on (like the lit cards) ===== */
  :host(.classic) .popup :is(h2 .hb button,.modes button,ul>li,.climate-mode-row>button,.cnav>button,form>.f,.tbord>span,.pages>a,.tadd>button,.trow,.tb>button,.st>button.sw,label>select){border-color:transparent}
  :host(.classic) .popup :is(h2 .hb button:not(.on),.modes button:not(.on),ul>li:not(.on),.climate-mode-row>button:not(.on),.cnav>button:not(.on),.tbord>span,.pages>a,.tadd>button,.trow:not(.on),.tb>button){background:rgba(var(--k-rgb),.05)}
  :host(.classic) .popup :is(h2 .hb button:not(.on),.modes button:not(.on),ul>li.tap:not(.on),.cnav>button:not(.on),.pages>a,.tadd>button,.tb>button):hover{background:rgba(var(--k-rgb),.09)}
  /* the form popups (page settings, card defaults, wizard, top bar): the same soft rows, chips and buttons */
  :host(.classic) .popup :is(.form .f,.grp .f,.seg button,.chips button,.lbl button,.addbtn,.addline,.pillpv,.plist li,.uplist,.mlh-r,.sinput,.header-sensor-add,.btns button){border-color:transparent}
  :host(.classic) .popup :is(.form .f,.grp .f,.seg button:not(.on),.chips button:not(.on),.lbl button:not(.on),.addbtn,.addline,.pillpv,.uplist,.mlh-r,.sinput,.header-sensor-add){background:rgba(var(--k-rgb),.05)}
  :host(.classic) .popup :is(.seg button:not(.on),.chips button:not(.on),.lbl button:not(.on),.addbtn,.addline,.header-sensor-add):hover{background:rgba(var(--k-rgb),.09)}
  /* the calendar: a light grid, events as pale tints of their calendar colour with ink text (Nova mixes them with near-black) */
  :host(.classic) .popup .cwgrid{background:rgba(var(--k-rgb),.025)}
  :host(.classic) .popup :is(.cev,.cdet,.crow){background:color-mix(in srgb,var(--c) 20%,var(--k-card));color:var(--k-ink);border-color:transparent;border-left-color:var(--c)}
  :host(.classic) .popup .crow{border-left-width:0}
  :host(.classic) .popup :is(.cev.sel,.crow.now){background:color-mix(in srgb,var(--c) 32%,var(--k-card))}
  :host(.classic) .popup .crow.sel{background:color-mix(in srgb,var(--c) 42%,var(--k-card))}
  :host(.classic) .popup .cdet b{color:var(--k-ink)}
  :host(.classic) .popup :is(ul>li.on,.trow.on){background:var(--k-sel);color:var(--k-on-sel);--hc-ink-rgb:var(--k-wi);--icof:var(--k-icoi);--fg:var(--k-card);--fg-2:rgba(var(--k-wi),.72);--fg-3:rgba(var(--k-wi),.54);--line:rgba(var(--k-wi),.14);${INK}}
  :host(.classic) .popup ul>li.lrow.on{background:var(--k-lit);color:var(--hc-ink);--hc-ink-rgb:var(--hc-lit-ink-rgb);--icof:none;--fg:var(--hc-ink);--fg-2:rgba(var(--hc-ink-rgb),.82);--fg-3:rgba(var(--hc-ink-rgb),.64);--line:rgba(var(--hc-ink-rgb),.2);${INK}}

  :host(.classic) .mltitle .mlfilt .mlgen.on{background:var(--k-sel);color:var(--k-on-sel);border-color:transparent;box-shadow:var(--k-shs)}   /* a chosen genre, sort or photo filter */
  :host(.classic) .mltitle .pills button:is(.mlplay,.mvplay,.phplay).tap{background:var(--k-sel);color:var(--k-on-sel);--icof:var(--k-icoi)}   /* the media pages' Play (Library, Music, the Photos slideshow): Nova draws it white with dark text, which Classic turned into white on white */

  /* ===== weather: the card without a rim, readable rain, the popup in Classic tiles with its sky ===== */
  :host(.classic) .card.wxsky{border-width:0!important}   /* the white card showed through its transparent border: a light rim around the sky */
  :host(.classic) .card.wxsky :is(.c.wxc .mm:not(.dry),.snt .pp){color:var(--k-rain)}
  :host(.classic) .popup.wxsky{isolation:isolate}   /* the sky (z-index:-1) above the popup's own background, below its content */
  :host(.classic) .popup :is(.fc div,.wd,.wkpi>div){background:rgba(var(--k-rgb),.045);border-color:transparent}
  :host(.classic) .popup :is(.fc.hours.h8 div.now,.wd.today){background:var(--k-sel);color:var(--k-on-sel);--icof:var(--k-icoi)}
  :host(.classic) .popup :is(.fc.hours.h8 div em,.wd em){color:var(--k-rain)}
  :host(.classic) .popup :is(.fc.hours.h8 div.now em,.wd.today em){color:var(--k-raini)}
  :host(.classic) .popup .wd .range{background:rgba(var(--k-rgb),.1)}
  :host(.classic) .popup .wd.today .range{background:rgba(var(--k-wi),.22)}
  :host(.classic) .popup .wd.today .lo{color:rgba(var(--k-wi),.6)}
  :host(.classic) .popup .rain i{background:var(--k-blue);opacity:1}
  :host(.classic) .popup .rain i:is(:hover,.sel){background:var(--k-ink)}
  :host(.classic) .popup .rain i::after{background:var(--k-sel);color:var(--k-on-sel)}
  :host(.classic) .popup .rain i::before{border-top-color:var(--k-ink)}
  :host(.classic) .etools button.on{background:var(--k-sel);color:var(--k-on-sel);border-color:transparent;--icof:var(--k-icoi)}

  /* ===== controls inside surfaces: light fields, white knobs ===== */
  :host(.classic) :is(.settings,.popup) :is(input:not([type=checkbox]):not([type=range]):not([type=color]),select,textarea){color:var(--fg)}
  :host(.classic) .popup :is(input:not([type=checkbox]):not([type=range]):not([type=color]),select,textarea):not(.settings *){background:var(--k-card2)}   /* the settings use their own field fill (settings.js) */
  :host(.classic:not(.cdark)) :is(.settings,.popup) select{color-scheme:light}
  :host(.classic) :is(.settings,.popup) select option{color:var(--k-ink);background:var(--k-card)}
  :host(.classic) .settings .f input[type=checkbox]{background:radial-gradient(circle 11px at 14px 50%,var(--k-knob) 96%,transparent) no-repeat,rgba(var(--hc-ink-rgb),.18)}
  :host(.classic) .settings .f input[type=checkbox]:checked{background:radial-gradient(circle 11px at 34px 50%,var(--k-knob) 96%,transparent) no-repeat,var(--acc)}
  :host(.classic) :is(${SURF}) input[type=range]::-webkit-slider-thumb{background:var(--k-knob);box-shadow:var(--k-knob-sh)}
  :host(.classic) :is(${SURF}) input[type=range]::-moz-range-thumb{background:var(--k-knob);box-shadow:var(--k-knob-sh)}
  :host(.classic) .card .seg{background:rgba(var(--hc-ink-rgb),.08);border-color:transparent}

  /* ===== settings: the two panes are Classic cards on the photo ===== */
  :host(.classic) .settings{--pane:var(--k-card);--pline:transparent;--lst:rgba(var(--k-rgb),.04);--sep:rgba(var(--k-rgb),.08)}
  :host(.classic) .settings .tabs,:host(.classic) .settings .scontent{box-shadow:var(--k-sh);backdrop-filter:none;-webkit-backdrop-filter:none;border-radius:22px}
  :host(.classic) .settings .actions button{background:var(--k-card);color:var(--k-ink);box-shadow:var(--k-shs);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .settings .actions button.primary{background:var(--k-sel);color:var(--k-on-sel)}
  :host(.classic) .settings .tabs>button.on{background:var(--k-sel);color:var(--k-on-sel);box-shadow:none;--icof:var(--k-icoi)}
`;
