// Nova in light (Settings → Appearance → Colour mode): the same glass look turned around. Nova draws its foreground with
// the ink tokens (tokens.js), so setting the ink to dark on the host turns every text, icon, line and fill dark; the cards
// become frosted white glass, the photo gets a light wash so dark text reads on it, and panes and popups turn light. Its
// own whites are literal white: they stay white.
import { INK } from "./tokens.js";
import { SOLID } from "./classic.js";

export const novaLightStyles = `
  :host(.nlight){
    --hc-ink-rgb:29,29,31; --hc-ink-inverse-rgb:255,255,255; --icof:brightness(.1); --hc-lit-icof:brightness(.1);
    --hc-surface:rgb(255 255 255 / .78); --hc-lit:var(--hc-lit-color,rgb(255 255 255 / .95)); --hc-lit-tinted:rgb(255 255 255 / .8);
    --hc-pane-rgb:242,242,245; --hc-pane-2-rgb:252,252,253; --hc-pane-solid:#f6f6f8; --hc-page:#e8e8eb;   /* literal: the light panes */
    --hc-shadow-k:.5;
    --hc-wash:radial-gradient(90% 70% at 18% 62%,rgb(250 250 250 / .6) 0%,rgb(250 250 250 / 0) 100%),linear-gradient(to bottom,rgb(248 248 248 / .55) 0%,rgb(248 248 248 / .38) 50%,rgb(248 248 248 / .5) 100%);   /* literal: a light wash over the photo */
    ${INK}
  }
  /* no photo: light versions of the plain and the room-coloured backgrounds */
  :host(.nlight) .bg.plain:not(.pk){background:radial-gradient(120% 90% at 15% 0%,#f4f5f7 0%,#e9ebee 55%,#dfe2e6 100%)}   /* literal: page backdrop (light) */
  :host(.nlight) .bg.grad{background:linear-gradient(160deg,hsl(var(--hue,210) 30% 88%),hsl(calc(var(--hue,210) + 40) 24% 76%))}   /* literal: page backdrop (light) */
  :host(.nlight) .title h1,:host(.nlight) .title .sub,:host(.nlight) .clock{text-shadow:none}
  /* Nova's own icons are white line drawings: dark here */
  :host(.nlight) :is(img.ico,img[src^="data:image/svg"]){filter:var(--icof)}
  /* the pills, the top bar and the round buttons: white glass too (they were the ink at a low alpha: grey on a light page) */
  :host(.nlight) :is(${SOLID}),:host(.nlight) .nav .links,:host(.nlight) .banner{background:rgb(255 255 255 / .55);border-color:rgb(255 255 255 / .7)}   /* literal: white glass */
  /* the phone's bottom bar: white glass on a light page needs an edge of its own, a close shadow under it and a wider one around it */
  @media (max-width:900px){ :host(.nlight) :is(.btabs,.bnav .sbtn){border-color:rgba(var(--hc-shadow-rgb),.08);box-shadow:var(--hc-highlight),0 1px 3px rgba(var(--hc-shadow-rgb),.1),0 8px 26px rgba(var(--hc-shadow-rgb),.16)} }
  @media (max-width:900px){ :host(.nlight) .banner{background:rgb(250 250 252 / .82);border-color:rgb(255 255 255 / .8)} }   /* literal: light pane, the motion pill of a phone */
  :host(.nlight) .card{border-color:rgb(255 255 255 / .7)}   /* literal: the glass edge */
  /* the room bar on top: on a light sky its edge vanished, so a fuller white rim and a white inner line instead of the dark one */
  :host(.nlight) .nav .pill{border-color:rgb(255 255 255 / .95);--hc-highlight:0 0 0 1px rgb(255 255 255 / .6) inset}   /* literal: white glass edge, the same on the menu and the pills beside it */
  @media (hover:hover){ :host(.nlight) .card:hover{background-color:rgb(255 255 255 / .88)} :host(.nlight) .card.on:hover{background-color:white} }   /* literal: white glass */
  /* a player with its cover or its app's colour: enough white over it for the dark text, whatever the cover */
  :host(.nlight) .card:is(.art,.appart)::before{background:rgb(250 250 252 / .78)}   /* literal: white glass */
  :host(.nlight) .card.appart .appi{color:white}   /* literal: on the app's own colour */
  /* popups, menus, the bell and the floating player: light frosted panes; a highlighted row is white, not the dark ink */
  :host(.nlight) :is(.popup,.pmenu,.tdrop,.menu .dd,.toast,.npbar,.npsheet){background:rgb(250 250 252 / .82);border-color:rgb(255 255 255 / .8)}   /* literal: light pane */
  :host(.nlight) .tdrop form input{background:var(--hc-fill-2)}   /* Assist: the dark well looked switched off */
  :host(.nlight) .overlay::before{background:rgb(28 28 32 / .14)}   /* literal: a soft grey dim behind a light popup */
  /* the list of a dropdown: the browser drew it dark (color-scheme:dark and dark options from Nova's dark look) */
  :host(.nlight) select{color-scheme:light}
  :host(.nlight) select option{color:var(--hc-ink);background:#fff}   /* literal: the browser's own list, behind no glass */
  :host(.nlight) .np-back{background:rgba(var(--hc-pane-rgb),.4)}
  :host(.nlight) .popup li.on{background:white;border-color:var(--hc-line)}   /* literal: a highlighted row in a light pane */
  /* rain on the weather card: the pale blue is for a dark card, on a light one it takes Classic's deeper blue (the colour sky, .wxdc, keeps its own) */
  :host(.nlight:not(.wxdc)) .card.wxsky .snt .pp:not(.dry){color:#2f6fc4}   /* literal: rain */
  :host(.nlight) .popup :is(.fc.hours.h8 div em,.wd em){color:#2f6fc4}   /* literal: rain, also in the weather popup */
  /* titles on a film picture (Library) stand on its dark lower edge: light, whatever the page around it is */
  :host(.nlight) .card.mlib{--hc-ink-rgb:255,255,255;--hc-ink-inverse-rgb:29,29,31;--icof:none;${INK}color:var(--hc-ink)}
  /* the editor (studio.js) around the preview: light too, otherwise the dark buttons of its bottom bar vanish */
  :host(.nlight) .studio{background:var(--hc-page)}
  :host(.nlight) .studio .settings.side.page{background:color-mix(in srgb,var(--hc-page) 45%,var(--hc-ink-inverse));border-left-color:var(--hc-line)}
  :host(.nlight) .studio .stpbtn{background:rgba(var(--hc-ink-inverse-rgb),.9);color:var(--hc-ink);box-shadow:var(--hc-shadow-float)}
  :host(.nlight) .studio .stdev{background:rgba(var(--hc-ink-inverse-rgb),.7);box-shadow:var(--hc-shadow-float)}
  :host(.nlight) .studio .stdev button{color:var(--hc-ink-2)}
  :host(.nlight) .studio .stdev button.on{background:var(--hc-ink);color:var(--hc-ink-inverse)}
  :host(.nlight) .studio .stinfo{color:var(--hc-ink-3)}
  :host(.nlight) .studio .stmenu{background:var(--hc-ink-inverse);box-shadow:var(--hc-shadow-modal),0 0 0 1px var(--hc-line)}
  :host(.nlight) .studio .stmenu button{color:var(--hc-ink-2)}
  :host(.nlight) .studio .stmenu button:hover{background:var(--hc-fill-2)}
  :host(.nlight) .studio .stmenu button.on{color:var(--hc-ink)}
`;
