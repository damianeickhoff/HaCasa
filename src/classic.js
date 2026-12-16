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
export const SOLID = [".pill", ".logo .mark", ".menu", ".sbtn", ".pills button", ".wx .wbar", ".wdb", ".etools button:not(.on)", ".ppills button:not(.on)", ".quick button", ".seg.pseg", ".x", ".pp",
  ".pvtags button"].join(",");
/* the big blocks of the More pages: cards on the photo, like the room cards */
const BLOCK = [".sblk", ".kpi", ".chart", ".sechero", ".ipbox", ".ecard .hban", ".lvside", ".pvnote", ".mvspk", ".mvwho"].join(",");   /* + the media pages' side panels */

export const classicStyles = `
  :host(.classic){
    --k-ink:#16171a; --k-card:#fff; --k-card2:#f2f2f4; --k-rgb:22,23,26; --k-wi:255,255,255; --k-icof:brightness(.1); --k-icoi:none;
    --k-sh:0 var(--hc-card-shadow-y,8px) var(--hc-card-shadow-blur,24px -10px) var(--hc-card-shadow-color,rgba(149,157,165,calc(.32 * var(--hc-shadow-k)))); --k-shs:0 var(--hc-card-shadow-y,3px) var(--hc-card-shadow-blur,10px) var(--hc-card-shadow-color,rgba(149,157,165,calc(.22 * var(--hc-shadow-k))));   /* --hc-shadow-k, --hc-card-shadow-*: the theme editor's Shadow. -10px: 10px narrower than the card, so it falls in the gap and under the card, not over the edge of the card next to it */
    --k-lit:var(--hc-lit-color,#dd8a4c); --hc-lit-ink-rgb:255,255,255; --hc-lit-icof:none; --k-sel:var(--hc-accent-color,var(--k-ink)); --k-on-sel:var(--hc-on-accent-color,var(--k-card)); --k-blue:#6f8fd6; --k-heat:#c8502e; --k-cool:#4f9fd0; --k-rain:#2f6fc4; --k-raini:#9cc7ff;
    --r:16px; --r-sm:10px; --accent:#f0a03a;
    --k-alarm:#e2553b; --k-cam:#24262a; --k-knob:#fff; --k-knob-sh:0 1px 5px rgba(0,0,0,.3); --k-glass:rgba(255,255,255,.8); --k-fade:rgba(255,255,255,.4);
    --k-sh-pop:0 24px 70px rgba(0,0,0,calc(.28 * var(--hc-shadow-k))); --k-title-sh:0 2px 24px rgba(0,0,0,.3);
  }
  :host(.classic.cdark){
    --k-ink:#f3f3f1; --k-card:#1b1b1d; --k-card2:#28282b; --k-rgb:255,255,255; --k-wi:29,29,31; --k-icof:none; --k-icoi:brightness(.1);
    --k-sh:0 var(--hc-card-shadow-y,8px) var(--hc-card-shadow-blur,24px -10px) var(--hc-card-shadow-color,rgba(0,0,0,calc(.42 * var(--hc-shadow-k)))); --k-shs:0 var(--hc-card-shadow-y,3px) var(--hc-card-shadow-blur,10px) var(--hc-card-shadow-color,rgba(0,0,0,calc(.25 * var(--hc-shadow-k))));
    --k-lit:var(--hc-lit-color,#c26f31); --hc-lit-ink-rgb:255,255,255; --hc-lit-icof:none; --k-sel:var(--hc-accent-color,var(--k-ink)); --k-on-sel:var(--hc-on-accent-color,var(--k-card)); --k-blue:#5f80c2; --k-heat:#b9482a; --k-cool:#3f86b5; --k-rain:#86b4f2; --k-raini:#2f6fc4;
  }
  /* a photo or landscape that is not light: the pale grey shadow made it lighter around the cards, a glow instead of a shadow */
  :host(.classic:not(.cdark):not(.lightbg)){
    --k-sh:0 var(--hc-card-shadow-y,8px) var(--hc-card-shadow-blur,24px -10px) var(--hc-card-shadow-color,rgba(var(--hc-shadow-rgb),calc(.34 * var(--hc-shadow-k)))); --k-shs:0 var(--hc-card-shadow-y,3px) var(--hc-card-shadow-blur,10px) var(--hc-card-shadow-color,rgba(var(--hc-shadow-rgb),calc(.16 * var(--hc-shadow-k))));
  }
  :host(.classic) .studio{--k-sh:0 8px 24px rgba(149,157,165,.2); --k-shs:0 3px 10px rgba(149,157,165,.22)}   /* literal: the settings next to the preview keep Classic's own shadow, whatever the theme being made does */
  :host(.classic.cdark) .studio{--k-sh:0 8px 24px rgba(0,0,0,.3); --k-shs:0 3px 10px rgba(0,0,0,.25)}   /* literal: the same */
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
  /* a player with its cover, or in the colour of its app: that shows at the left end, the rest is a plain Classic card (on a phone the card over a hint of the cover).
     Nova's dark glass over the cover had Classic's dark text on it */
  :host(.classic) .card.art{background-size:cover;background-position:center}
  :host(.classic) .card.appart{background:linear-gradient(135deg,color-mix(in srgb,var(--app,#8a8f96) 70%,#1c1c1c) 0%,color-mix(in srgb,var(--app,#8a8f96) 30%,#1c1c1c) 100%)}   /* literal: the app's own colour, as in styles.js */
  :host(.classic) .card:is(.art,.appart){border-color:transparent;background-clip:padding-box}
  :host(.classic) .card:is(.art,.appart)::before{background:var(--k-card);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .card.appart .appi{color:white}   /* literal: on the app's own colour */
  @media (max-width:900px){ :host(.classic) .card:is(.art,.appart)::before{background:color-mix(in srgb,var(--k-card) 84%,transparent);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur))} }
  :host(.classic) .card.cam{background:var(--k-cam)}   /* the snapshot's text is white (styles.js): a dark card under it, not the white one */
  /* Library, Music and Photos: a picture with a dark lower edge fills the card, so light text in every look; a dark card while there is no picture */
  :host(.classic) .card.mlib:is(*,:hover){background:var(--k-cam);--hc-ink-rgb:255,255,255;--hc-ink-inverse-rgb:29,29,31;--icof:none;${INK}--fg:rgb(var(--hc-ink-rgb));--fg-2:rgba(var(--hc-ink-rgb),.72);--fg-3:rgba(var(--hc-ink-rgb),.54);color:var(--hc-ink)}
  :host(.classic) .card.on${NOLIT}{background:var(--k-lit);--hc-ink-rgb:var(--hc-lit-ink-rgb);--hc-ink-inverse-rgb:150,84,36;--icof:var(--hc-lit-icof);${INK}}
  :host(.classic) .card.cover.on${NOLIT}{background:var(--k-blue);--hc-ink-inverse-rgb:52,78,140;${INK}}
  :host(.classic) .card.climate.heating:not(.unavailable){background:var(--k-heat);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .card.climate.cooling:not(.unavailable){background:var(--k-cool);--hc-ink-rgb:255,255,255;--icof:none;${INK}}
  :host(.classic) .card.on${NOLIT} .lbl b.mt{color:var(--hc-ink);font-weight:800}   /* maintenance due on a running machine: its red tint drowned in the orange */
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
  @media (min-width:901px){ :host(.reflect) .strip .card{-webkit-box-reflect:below 4px linear-gradient(transparent calc(100% - var(--rf,34px)),rgba(0,0,0,.03) calc(100% - var(--rf,34px) * .75),rgba(0,0,0,.1) calc(100% - var(--rf,34px) * .48),rgba(0,0,0,.22) calc(100% - var(--rf,34px) * .2),rgba(0,0,0,.36))}   /* strongest where the card stands and gone before the row ends, along a curve: no edge to see */
    :host(.reflect) .strip .cardrow:not(:last-child) .card{-webkit-box-reflect:initial}   /* two rows: only the bottom one stands on the table; the top row mirrored behind the cards under it */
  }
  /* Safari doesn't fade the glass (the blur behind a card) along with the card when the card has a reflection: of a card that
     left the row a blurred piece stayed beside the first one. So there a card loses its reflection as soon as it leaves */
  @supports (font:-apple-system-body) and (-webkit-box-reflect:below 1px){ :host(.reflect) .strip .card.fmout{-webkit-box-reflect:initial} }
  @media (min-width:901px) and (min-height:860px){ :host(.reflect) .strip{bottom:calc(85px - 42px - 28px - 64px);padding-bottom:140px} :host(.reflect){--rf:60px} }   /* a longer reflection on a tall screen: the row reaches further down, the cards stay where they are */

  /* Classic: no dark shadow at the ends of the card row; the cards themselves fade out to see-through there. The row runs from one
     edge of the screen to the other and the fade lies in the page margins, so a card between the margins is never washed out */
  @media (min-width:901px){
    :host(.classic) .sfade{display:none}
    :host(.classic) .strip{left:0;padding-left:var(--pad);scroll-padding-left:var(--pad);--ends:linear-gradient(to right,transparent,rgba(0,0,0,.16) calc(var(--pad) * .3),rgba(0,0,0,.6) calc(var(--pad) * .68),#000 var(--pad),#000 calc(100% - var(--pad)),rgba(0,0,0,.6) calc(100% - var(--pad) * .68),rgba(0,0,0,.16) calc(100% - var(--pad) * .3),transparent);-webkit-mask-image:var(--ends);mask-image:var(--ends)}   /* literal: a mask */
  }
  /* the card's edit badge in Classic: a solid pill */
  :host(.classic) .ecard .ebadge{background:var(--k-card);border-color:transparent;box-shadow:var(--k-shs);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .ecard .ebadge>:is(.grip,.upnow){color:var(--k-ink)}
  :host(.classic) .ecard .ebadge>.grip:hover{background:color-mix(in srgb,var(--k-ink) 8%,transparent)}
  :host(.classic) .ecard .ebadge>button{color:var(--k-ink);--icof:var(--k-ico);background:none!important;box-shadow:none!important;border:0!important}
  :host(.classic) .ecard .ebadge>button:hover{background:color-mix(in srgb,var(--k-ink) 8%,transparent)!important}

  /* ===== built-in backgrounds (abstract.js): a lighter scrim; on a light one the text on the page turns dark ===== */
  .bg.abs::after{opacity:.45}
  /* they move by themselves (<hcn-abs> in abstract.js), so no slow zoom like a photo; with that switched off they stand still */
  .bg.abs{overflow:hidden;animation:fadeIn .5s ease-out both}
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
  @media (max-width:900px){ :host(.classic) .banner{border-color:transparent;box-shadow:var(--k-float)} }
  :host(.classic) :is(.popup,.pmenu,.tdrop,.toast){background:var(--k-card);border-color:transparent;box-shadow:var(--k-sh),var(--k-sh-pop);backdrop-filter:none;-webkit-backdrop-filter:none}
  :host(.classic) .popup{border-radius:24px}
  :host(.classic) .tdrop form input{background:rgba(var(--k-rgb),.06)}
  :host(.classic){--popr:24px}   /* the popup's glass layer (styles.js) follows the corners */
  :host(.classic) .popup .foot{background:color-mix(in srgb,var(--k-card) 82%,transparent)}
  /* what floats over the cards has their colour, so a thin edge and a shadow on every side keep the two apart */
  :host(.classic) :is(.banner,.npbar){--k-float:0 0 0 1px var(--line),0 4px 18px rgba(var(--hc-shadow-rgb),calc(.24 * var(--hc-shadow-k)))}
  :host(.classic.cdark) :is(.banner,.npbar){--k-float:0 0 0 1px var(--line-on),0 4px 18px rgba(var(--hc-shadow-rgb),calc(.5 * var(--hc-shadow-k)))}
  /* the floating player (nowplaying.js): a Classic card, with the soft buttons of the popups */
  :host(.classic) :is(.npbar,.npsheet){background:var(--k-card);border-color:transparent;box-shadow:var(--k-float);backdrop-filter:none;-webkit-backdrop-filter:none;border-radius:20px}
  :host(.classic) .npsheet{border-radius:24px;box-shadow:var(--k-sh),var(--k-sh-pop)}
  :host(.classic) :is(.npbar,.npsheet) :is(.np-art,.np-btn){border-radius:12px}
  :host(.classic) .np-btn{border-color:transparent;background:rgba(var(--k-rgb),.06)}
  :host(.classic) .np-btn:active{background:rgba(var(--k-rgb),.12)}
  :host(.classic) .np-btn:is(.main,.main:active,.on){background:var(--k-sel);color:var(--k-on-sel)}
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


  /* ===== weather: the card without a rim, readable rain, the popup in Classic tiles with its sky ===== */
  :host(.classic) .card.card.wxsky:is(*,:hover){border-width:0!important;background:none!important}   /* the card shows through beside its sky, a light rim of half a pixel: the sky paints the card colour instead */
  :host(.classic:not(.wxdc)) .card.wxsky>.sky{background-color:var(--k-surf,var(--k-card))!important}
  :host(.classic) .card.wxsky>.sky:not(.drawn,.simple){inset:-4px}   /* its blur fades the edge */
  :host(.classic:not(.wxdc)) .card.wxsky .snt .pp:not(.dry){color:var(--k-rain)}
  :host(.classic.wxdc) .popup.wxsky{border-width:0}   /* the same light rim, around the sky of the popup */
  :host(.classic) .popup :is(.fc.hours.h8,.wkpi.kc>div){background:rgba(var(--k-rgb),.045)}
  :host(.classic) .popup :is(.fc.hours.h8 div em,.wd em){color:var(--k-rain)}
  :host(.classic) .popup .wd .range{background:rgba(var(--k-rgb),.1)}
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
