import { css, unsafeCSS } from "lit";
import { settingsStyles } from "./settings.js";
import { setupStyles } from "./setup.js";
import { saverSettingsStyles } from "./saver-settings.js";
import { festStyles } from "./fest.js";
import { landSettingsStyles } from "./land-settings.js";
import { planesCardStyles } from "./planes-card.js";
import { wasteCardStyles } from "./waste-card.js";
import { planesPopStyles } from "./planes-pop.js";
import { planesDrawStyles } from "./planes-draw.js";
import { headerSettingsStyles } from "./header-settings.js";
import { iconPickerStyles } from "./iconpicker.js";
import { pageStyles } from "./pages.js";
import { extraStyles } from "./extras.js";
import { extra2Styles } from "./extras2.js";
import { featureStyles } from "./features.js";
import { searchStyles } from "./search.js";
import { extra3Styles } from "./extras3.js";
import { graphStyles } from "./graph.js";
import { motionStyles } from "./motion.js";
import { nowPlayingStyles } from "./nowplaying.js";
import { calendarStyles } from "./calendar.js";
import { wasteFieldStyles } from "./waste-fields.js";
import { labStyles } from "./lab.js";
import { cards2Styles } from "./cards2.js";
import { popup2Styles } from "./popups2.js";
import { skyStyles } from "./sky.js";
import { napStyles } from "./naps.js";
import { saverStyles } from "./saver.js";
import { mlibStyles } from "./integrations/medialib.js";
import { muStyles } from "./integrations/musiclib.js";
import { phoStyles } from "./integrations/photolib.js";
import { liveStyles } from "./livephoto.js";
import { weatherInfoStyles } from "./weather-info.js";
import { situationStyles } from "./situation.js";
import { dynStyles } from "./dynamic.js";
import { widgetStyles } from "./widgets.js";
import { widgetSettingsStyles } from "./widget-settings.js";
import { topbarStyles } from "./topbar.js";
import { classicStyles } from "./classic.js";
import { novaLightStyles } from "./novalight.js";
import { photoPickStyles } from "./photopick.js";
import { addStyles } from "./addpanel.js";
import { updateStyles } from "./updatepop.js";
import { unsavedStyles } from "./unsaved.js";
import { studioStyles } from "./studio.js";
import { themeStyles } from "./themes.js";
import { INK, ALIASES, SURFACES } from "./tokens.js";

// Started from our own Homio-style mockup; scoped to the panel host.
const nova = css`
  :host{
    /* Theme tokens (--hc-*): what a theme sets; the defaults are Nova. dev/token-audit.mjs lists what still bypasses them.
       The ink is a comma triplet so every white-with-alpha can become "the ink at an alpha" and follow a light surface. */
    --hc-ink-rgb:255,255,255; --hc-ink-inverse-rgb:29,29,31;
    --hc-surface:rgba(var(--hc-ink-rgb),.10); --hc-lit:var(--hc-lit-color,rgba(var(--hc-ink-rgb),.34));   /* cards and lit cards: the ink at an alpha (a theme may set any colour) */
    --hc-lit-ink-rgb:var(--hc-ink-rgb); --hc-lit-icof:none;   /* the text and icon filter on a lit card (a theme with a light lit colour sets them dark) */
    --hc-lit-tinted:rgb(255 255 255 / .4); --hc-lit-follow:8%;   /* a lit card with a coloured bulb: this much of the bulb's colour over --hc-lit-tinted (0% = one fixed lit colour) */
    --hc-radius:8px; --hc-radius-sm:6px; --hc-blur:16px; --hc-gap:6px;
    --hc-shadow-rgb:0,0,0; --hc-shadow-k:1;   /* shadow colour and strength (0 = flat) */
    --hc-shadow:0 var(--hc-card-shadow-y,12px) var(--hc-card-shadow-blur,32px) var(--hc-card-shadow-color,rgba(var(--hc-shadow-rgb),calc(.18 * var(--hc-shadow-k))));   /* cards; the --hc-card-shadow-* are a theme's own shadow (themes.js) */
    --hc-shadow-pill:0 var(--hc-card-shadow-y,10px) var(--hc-card-shadow-blur,30px) var(--hc-card-shadow-color,rgba(var(--hc-shadow-rgb),calc(.18 * var(--hc-shadow-k))));
    --hc-shade-rgb:0,0,0; --hc-neutral-rgb:127,127,127; --hc-pane-rgb:22,23,26; --hc-pane-2-rgb:44,46,50; --hc-page:#222;   /* wells and scrims, dark panes, lifted panes, page behind the photo */
    --hc-font:"Hanken Grotesk",Roboto,system-ui,sans-serif;
    --hc-wash:radial-gradient(90% 70% at 18% 62%, rgba(20,20,22,.55) 0%, rgba(20,20,22,0) 100%),linear-gradient(to bottom, rgba(51,51,51,.62) 0%, rgba(51,51,51,.55) 50%, rgba(51,51,51,.45) 100%);
    --hc-warn:#f2b63a; --hc-alert:#f27a5c; --hc-ok:#8fd16a; --hc-open:#7db8ff; --hc-heat:#e2553b;
    --hc-ui-accent:#f2694b; --hc-ui-accent-ink:#ff8f74;   /* Settings, studio and update popups: not themed */
    /* derived, never set by a theme; the ink-based ones (ink, fills, lines, accent) come from tokens.js */
    ${unsafeCSS(INK)}
    --hc-radius-md:calc(var(--hc-radius) + 2px); --hc-radius-lg:calc(var(--hc-radius) + 4px); --hc-radius-xl:calc(var(--hc-radius) + 6px); --hc-radius-2xl:calc(var(--hc-radius) + 14px);
    --hc-blur-strong:calc(var(--hc-blur) * 1.5);
    --hc-shadow-float:0 14px 34px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k))); --hc-shadow-modal:0 30px 80px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)));
    --hc-scrim:rgba(var(--hc-pane-rgb),.55); --hc-pane:rgba(var(--hc-pane-rgb),.42); --hc-pane-solid:#1c1e22;
    /* the old names, kept as aliases while the stylesheets move over */
    --fg:var(--hc-ink); --fg-2:var(--hc-ink-2); --fg-3:var(--hc-ink-3);
    --card:var(--hc-surface); --card-on:var(--hc-lit);
    --line:var(--hc-line); --line-on:var(--hc-line-on); --accent:var(--hc-warn);
    --pad:8vw; --u:clamp(1px, min(.07vw, .12vh), 1.25px); --card-h:calc(200 * var(--u)); --card-w:calc(var(--card-h) * 1.6); --card-gap:var(--hc-gap);
    --r:var(--hc-radius); --r-sm:var(--hc-radius-sm); --ease:cubic-bezier(.2,.7,.2,1);
    --font:var(--hc-font);
    display:block;height:100vh;overflow:hidden;position:relative;
    font-family:var(--font);color:var(--fg);-webkit-font-smoothing:antialiased;font-feature-settings:"tnum" 1;
    background:var(--hc-page);
  }
  /* every surface re-declares the ink tokens: one that sets its own --hc-ink-rgb (a theme, Classic) recolours all inside it */
  :host :where(${unsafeCSS(SURFACES)}){${unsafeCSS(INK)} ${unsafeCSS(ALIASES)}}

  /* photo with a slow drift; the dark wash sits only where the text is (radial, bottom-left) plus a light top/bottom gradient */
  .bg{position:absolute;inset:0;z-index:0;background:var(--bg) var(--bgpos,center center) / cover no-repeat;filter:var(--bgf,none);animation:fadeIn .5s ease-out both,kb 40s ease-in-out infinite alternate;transform-origin:60% 40%;pointer-events:none}
  .bg::after{content:"";position:absolute;inset:0;background:var(--hc-wash)}
  .bg.land{overflow:hidden;animation:fadeIn .5s ease-out both}   /* a live landscape moves by itself: no slow zoom */
  .bg.out{animation:none!important;z-index:0}   /* the frozen copy of the last background, under the new one while it fades in (panel.js render); important: .plain/.grad set their own fade later */
  .bg.plain{background:radial-gradient(120% 90% at 15% 0%,#3d454d 0%,#2a2f35 55%,#1d2125 100%);animation:fadeIn .5s ease-out both}
  .bg.grad{background:linear-gradient(160deg,hsl(var(--hue,210) 26% 36%),hsl(calc(var(--hue,210) + 40) 22% 13%));animation:fadeIn .5s ease-out both}
  .bg.plain::after,.bg.grad::after{display:none}
  .bg.ow::after{display:block!important;opacity:1!important}   /* an overlay of the page's own (livephoto.js washOf): exactly what was picked, also where the theme's is weaker or left out */
  /* the built-in pages without a photo: the plain backdrop tinted to the page, with a faint pattern that fades out of the top
     right corner (sensors: radar rings, energy: current waves, security: honeycomb, system: a blueprint grid) */
  .bg.plain.pk::before{content:"";position:absolute;inset:0;background:var(--pat);-webkit-mask:radial-gradient(75% 80% at 92% 0%,#000 0%,rgba(0,0,0,.35) 55%,transparent 80%);mask:radial-gradient(75% 80% at 92% 0%,#000 0%,rgba(0,0,0,.35) 55%,transparent 80%)}
  .bg.plain.pk-sensoren{background:radial-gradient(60% 55% at 90% 4%,rgba(84,190,184,.22),transparent 70%),radial-gradient(120% 90% at 15% 0%,#36423f 0%,#262e2d 55%,#1b2120 100%);--pat:repeating-radial-gradient(circle at 92% 4%,rgba(150,225,218,.13) 0 1px,transparent 1.6px 58px)}   /* literal: page backdrop art (dark) */
  .bg.plain.pk-energie{background:radial-gradient(60% 55% at 90% 2%,rgba(242,182,58,.22),transparent 70%),radial-gradient(120% 90% at 15% 0%,#423c31 0%,#2e2a24 55%,#201d19 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='44'%3E%3Cpath d='M0 22 Q60 2 120 22 T240 22' fill='none' stroke='rgba(255,205,110,.16)' stroke-width='1.2'/%3E%3C/svg%3E") 0 0 / 240px 44px}   /* literal: page backdrop art (dark) */
  .bg.plain.pk-beveiliging{background:radial-gradient(60% 55% at 90% 4%,rgba(100,135,230,.22),transparent 70%),radial-gradient(120% 90% at 15% 0%,#343a4b 0%,#252a38 55%,#1a1d27 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34.64' height='60'%3E%3Cpath d='M17.32 0L34.64 10V30L17.32 40L0 30V10ZM17.32 40V60' fill='none' stroke='rgba(170,192,255,.13)' stroke-width='1'/%3E%3C/svg%3E") 0 0 / 34.64px 60px}   /* literal: page backdrop art (dark) */
  .bg.plain.pk-automatiseringen{background:radial-gradient(60% 55% at 90% 4%,rgba(165,120,235,.24),transparent 70%),radial-gradient(120% 90% at 15% 0%,#3b3548 0%,#2a2535 55%,#1d1a26 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cpath d='M12 12H40V36H60M40 36V60H24' fill='none' stroke='rgba(205,180,255,.13)' stroke-width='1.2'/%3E%3Cg fill='rgba(205,180,255,.2)'%3E%3Ccircle cx='12' cy='12' r='2.6'/%3E%3Ccircle cx='60' cy='36' r='2.6'/%3E%3Ccircle cx='24' cy='60' r='2.6'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 72px 72px}   /* literal: page backdrop art (dark) */
  .bg.plain.pk-systeem{background:radial-gradient(60% 55% at 90% 4%,rgba(150,165,190,.18),transparent 70%),radial-gradient(120% 90% at 15% 0%,#383d44 0%,#282c31 55%,#1c1f23 100%);--pat:radial-gradient(circle,rgba(220,230,245,.22) 1.2px,transparent 1.6px) -16px -16px / 32px 32px,linear-gradient(rgba(220,230,245,.06) 1px,transparent 1px) 0 0 / 32px 32px,linear-gradient(90deg,rgba(220,230,245,.06) 1px,transparent 1px) 0 0 / 32px 32px}   /* literal: page backdrop art (dark) */
  /* the same pages in a light look (Classic light): pale tints, the pattern in dark ink; the page text turns dark (lightbg, panel.js) */
  :host(.classic:not(.cdark)) .bg.plain.pk-sensoren,:host(.nlight) .bg.plain.pk-sensoren{background:radial-gradient(60% 55% at 90% 4%,rgba(84,190,184,.2),transparent 70%),radial-gradient(120% 90% at 15% 0%,#f4f7f6 0%,#e9efee 55%,#dfe6e5 100%);--pat:repeating-radial-gradient(circle at 92% 4%,rgba(30,100,95,.12) 0 1px,transparent 1.6px 58px)}   /* literal: page backdrop art (light) */
  :host(.classic:not(.cdark)) .bg.plain.pk-energie,:host(.nlight) .bg.plain.pk-energie{background:radial-gradient(60% 55% at 90% 2%,rgba(242,182,58,.24),transparent 70%),radial-gradient(120% 90% at 15% 0%,#f8f4ec 0%,#efe8dc 55%,#e7decf 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='44'%3E%3Cpath d='M0 22 Q60 2 120 22 T240 22' fill='none' stroke='rgba(150,95,15,.16)' stroke-width='1.2'/%3E%3C/svg%3E") 0 0 / 240px 44px}   /* literal: page backdrop art (light) */
  :host(.classic:not(.cdark)) .bg.plain.pk-beveiliging,:host(.nlight) .bg.plain.pk-beveiliging{background:radial-gradient(60% 55% at 90% 4%,rgba(100,135,230,.17),transparent 70%),radial-gradient(120% 90% at 15% 0%,#f2f4f9 0%,#e8ebf3 55%,#dee2ed 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='34.64' height='60'%3E%3Cpath d='M17.32 0L34.64 10V30L17.32 40L0 30V10ZM17.32 40V60' fill='none' stroke='rgba(50,70,140,.12)' stroke-width='1.2'/%3E%3C/svg%3E") 0 0 / 34.64px 60px}   /* literal: page backdrop art (light) */
  :host(.classic:not(.cdark)) .bg.plain.pk-automatiseringen,:host(.nlight) .bg.plain.pk-automatiseringen{background:radial-gradient(60% 55% at 90% 4%,rgba(165,120,235,.17),transparent 70%),radial-gradient(120% 90% at 15% 0%,#f5f3f9 0%,#ece8f3 55%,#e3deec 100%);--pat:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cpath d='M12 12H40V36H60M40 36V60H24' fill='none' stroke='rgba(90,60,150,.13)' stroke-width='1.2'/%3E%3Cg fill='rgba(90,60,150,.2)'%3E%3Ccircle cx='12' cy='12' r='2.6'/%3E%3Ccircle cx='60' cy='36' r='2.6'/%3E%3Ccircle cx='24' cy='60' r='2.6'/%3E%3C/g%3E%3C/svg%3E") 0 0 / 72px 72px}   /* literal: page backdrop art (light) */
  :host(.classic:not(.cdark)) .bg.plain.pk-systeem,:host(.nlight) .bg.plain.pk-systeem{background:radial-gradient(60% 55% at 90% 4%,rgba(120,135,160,.14),transparent 70%),radial-gradient(120% 90% at 15% 0%,#f4f5f7 0%,#eaecef 55%,#e0e3e7 100%);--pat:radial-gradient(circle,rgba(40,50,70,.18) 1.2px,transparent 1.6px) -16px -16px / 32px 32px,linear-gradient(rgba(40,50,70,.06) 1px,transparent 1px) 0 0 / 32px 32px,linear-gradient(90deg,rgba(40,50,70,.06) 1px,transparent 1px) 0 0 / 32px 32px}   /* literal: page backdrop art (light) */
  @keyframes kb{from{transform:scale(1)}to{transform:scale(1.045)}}
  :host(.in-card){height:100%}
  .nav,.title,.strip,.page,.settings,.banner,.empty{z-index:1}
  *{box-sizing:border-box;margin:0;padding:0}
  a{color:inherit;text-decoration:none}
  button{font:inherit;color:inherit}
  ha-icon{--mdc-icon-size:30px;display:inline-flex}
  img.ico{width:30px;height:30px;display:block}
  /* a HaCasa icon the user picked (hacasa:<name>): sized by --mdc-icon-size like any ha-icon, drawn in the text colour */
  ha-icon.own{display:inline-block;width:var(--mdc-icon-size,30px);height:var(--mdc-icon-size,30px);flex:none;background:currentColor;-webkit-mask:var(--own) center/contain no-repeat;mask:var(--own) center/contain no-repeat}
  @keyframes fadeIn{from{opacity:0}to{opacity:1}}
  @keyframes up{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
  @keyframes rise{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
  /* transform-only entrances for wrappers whose children blur the page (an opacity animation on an ancestor stops backdrop-filter) */
  @keyframes downT{from{transform:translateY(-10px)}to{transform:none}}
  @keyframes upT{from{transform:translateY(10px)}to{transform:none}}

  /* ===== navigation ===== */
  .nav{position:absolute;top:calc(40px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));left:var(--pad);right:var(--pad);height:46px;z-index:5;display:flex;--navgap:clamp(10px,1.4vw,18px);gap:var(--navgap);align-items:center;animation:downT .5s var(--ease) both}
  .nav .links + *{margin-left:auto}
  .nav>*{height:46px;display:flex;align-items:center}
  .brand{gap:10px}
  .logo{display:flex;align-items:center;gap:10px;font-size:19px;font-weight:800;letter-spacing:-.4px;cursor:pointer;white-space:nowrap;min-width:0}
  .logo .bt{overflow:hidden;text-overflow:ellipsis;min-width:0}
  .logo .mark{width:46px;height:46px;border-radius:var(--hc-radius-xl);background:var(--hc-fill-5);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));display:grid;place-items:center;border:1px solid var(--line);flex:none}
  .logo .mark img.ico{width:22px;height:22px}
  .ham{width:44px;height:44px;border:0;border-radius:50%;background:var(--hc-fill-4);backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;flex:none}
  .ham ha-icon{--mdc-icon-size:20px}
  .pill{border-radius:999px;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);box-shadow:var(--hc-highlight),var(--hc-shadow-pill)}
  .links{position:absolute;left:50%;top:0;transform:translateX(calc(-50% + var(--shift,0px)));display:flex;gap:2px;padding:4px;max-width:var(--room,calc(100% - 2 * var(--side, 280px)));width:max-content;overflow:visible}   /* max-content: left:50% would otherwise halve the room it may take */
  /* one row of rooms; the ones that don't fit go under the "+N" pill (#195), "Meer" and search stay put (fitRooms() measures the wrap) */
  .links .rl{display:flex;flex-wrap:wrap;gap:2px;min-width:0;flex:0 1 auto}
  .links .ovf b{font-weight:700}
  @media (min-width:901px){ .links .rl>a.ovh,.links .ovf.ovh,.links .ovf .dd>a.ovh{display:none} }
  .links a.more{flex:none;padding:0 8px}
  .links a.more + a.search{width:28px}   /* More and search sit together after the divider */
  .links a{font-size:clamp(12px,1vw,14px);white-space:nowrap;font-weight:600;padding:0 clamp(8px,.85vw,14px);height:36px;display:flex;align-items:center;border-radius:999px;color:var(--fg-2);cursor:pointer;transition:background .2s,color .2s}
  .links a:hover{background:var(--hc-fill-2);color:var(--hc-ink)}
  .links a.active{background:var(--hc-accent-soft);color:var(--hc-ink);font-weight:700}
  .links .sep{width:1px;height:20px;background:var(--line);align-self:center;margin:0 4px 0 8px;flex:none}
  .links a.search{width:38px;padding:0;justify-content:center;flex:none}
  .links a.search img.ico{width:16px;height:16px}
  .links.srch{padding:0;overflow:visible;width:min(560px,var(--room,calc(100% - 560px)));display:block}
  .links.srch .searchbar{position:static;transform:none;width:100%;animation:none}
  /* the results hang under the pill as its children: a blurred element inside a blurred one only blurs its parent, so the
     pill draws its blur on a layer behind it instead, and the results blur the page themselves */
  .links.srch{backdrop-filter:none;-webkit-backdrop-filter:none}
  .links.srch::before{content:"";position:absolute;inset:0;border-radius:inherit;backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);z-index:-1;pointer-events:none}
  /* floor navigation: one pill per floor, rooms in a dropdown (hover on desktop, tap on touch) */
  /* the pill glass sits on ::before so the dropdown (a child) is not inside a backdrop-filter and can blur on its own; z-index lifts it over the search bar */
  .links.floors{overflow:visible;position:absolute;z-index:7;background:none;backdrop-filter:none;-webkit-backdrop-filter:none;border:0;box-shadow:none}
  .links.floors::before{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);box-shadow:var(--hc-highlight),var(--hc-shadow-pill);z-index:-1}
  @media (min-width:901px){ .links.floors{max-width:none} .links.floors .ovh{display:none} }   /* fitFloors() measures the room between the title and the pills */
  .links .ogs{display:flex;flex-direction:column;gap:2px;max-height:calc(100vh - 170px);overflow-y:auto}
  .links .og{display:flex;flex-direction:column;gap:2px}
  .links .og.ovh{display:none}
  .links .og>small{padding:10px 14px 4px;font-size:12px;font-weight:600;color:var(--fg-3)}
  .links .fl{position:relative;display:flex;align-items:center}
  .links .fl>a{gap:6px}
  .links .fl>a small{font-weight:600;opacity:.6;font-size:.92em}
  .links .fl>a ha-icon{--mdc-icon-size:16px;width:16px;height:16px;opacity:.7;transition:transform .2s;margin-right:-4px}
  .links .fl.open>a ha-icon{transform:rotate(180deg)}
  /* solid, no glass: the bar around it has a backdrop-filter of its own, so a blur in here never reaches the page and its text showed through */
  .links .dd{display:none;position:absolute;top:calc(100% + 8px);left:50%;transform:translateX(-50%);min-width:190px;flex-direction:column;gap:2px;padding:6px;border-radius:var(--r);background:var(--hc-pane-solid);border:1px solid var(--line);box-shadow:0 14px 34px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)));z-index:20;animation:fadeIn .15s ease-out both}
  .links .dd::before{content:"";position:absolute;left:0;right:0;top:-10px;height:10px}
  .links .dd a{height:40px;border-radius:var(--r-sm);padding:0 14px;font-size:14px}
  .links .dd a:hover{background:var(--hc-fill-3)}
  .links .dd a.active{background:var(--hc-fill-6)}
  .links .fl.open .dd{display:flex}
  @media (hover:hover) and (min-width:901px){ .links .fl:hover .dd{display:flex} .links .fl:hover>a ha-icon{transform:rotate(180deg)} }
  @media (max-width:1700px){ .links a{padding:0 clamp(6px,.75vw,12px)} .nav{--navgap:clamp(8px,1.1vw,14px)} }
  @media (max-width:1200px){ .links a{padding:0 clamp(6px,.8vw,12px);font-size:clamp(11px,1vw,13px)} .nav{--navgap:clamp(8px,1.2vw,14px)} }
  .people.pill{display:inline-flex;align-items:center;gap:7px;padding:0 14px 0 12px;cursor:pointer;font-size:14px;font-weight:700}
  .people.pill ha-icon{--mdc-icon-size:18px}
  .people.pill .pc small{font-weight:700;color:var(--fg-3);font-size:inherit}
  .alarm.pill{display:inline-flex;align-items:center;gap:9px;font-size:12px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;padding:0 16px;cursor:pointer;white-space:nowrap}
  .alarm.pill ha-icon{--mdc-icon-size:17px}
  .alarm.pill i{width:8px;height:8px;border-radius:50%;background:var(--hc-ink);opacity:.4;flex:none}
  .alarm.pill.off i{background:var(--hc-ink);opacity:.4;box-shadow:none}
  .alarm.pill.armed{background:var(--hc-fill-8)}
  .alarm.pill.armed i{background:var(--hc-warn);opacity:1;box-shadow:0 0 8px color-mix(in srgb, var(--hc-warn) 70%, transparent)}
  .alarm.pill.home i{background:var(--hc-ok);opacity:1;box-shadow:0 0 8px color-mix(in srgb, var(--hc-ok) 70%, transparent)}
  .alarm.pill.arming i{background:var(--hc-warn);opacity:1;animation:blink 1s ease-in-out infinite}
  .alarm.pill.triggered{background:color-mix(in srgb, var(--hc-alert) 60%, transparent)}
  .alarm.pill.triggered i{background:var(--hc-alert);opacity:1;animation:blink .5s ease-in-out infinite}
  .alarm.pill.unavailable i{opacity:.3}
  @keyframes blink{0%,100%{opacity:1;box-shadow:0 0 8px color-mix(in srgb, var(--hc-warn) 80%, transparent)}50%{opacity:.25;box-shadow:none}}
  .time{align-items:center;justify-content:center;white-space:nowrap}
  .time b{font-size:19px;font-weight:800;letter-spacing:-.4px}
  .time small{font-size:11px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:var(--fg-3);margin-top:3px}
  .menu,.sbtn{display:none;width:46px;height:46px;border-radius:999px;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);box-shadow:var(--hc-highlight),var(--hc-shadow-pill);place-items:center;cursor:pointer;flex:none;color:var(--hc-ink)}
  .menu img,.sbtn img{width:18px;height:18px}
  .sbtn.on{background:var(--hc-fill-7)}

  /* ===== title block: eyebrow, greeting, one line, rotating notice; weather block on the right ===== */
  .title{position:absolute;left:var(--pad);right:var(--pad);top:44%;transform:translateY(-50%);display:grid;grid-template-columns:minmax(0,1fr) max-content;align-items:end;gap:40px}
  .title>*{animation:upT .6s var(--ease) both;animation-delay:.1s}
  .title .tl{min-width:0;display:flex;flex-direction:column;gap:3px}
  @media (min-width:901px){ .title{transition:translate .25s var(--ease)} .title.editing{translate:0 -52px} }   /* room for the edit toolbar above the strip (translate stacks with the transform rules) */
  .title .temp{display:flex;align-items:center;flex-wrap:wrap;gap:10px;font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);min-height:18px}
  .title .temp .dt{margin:0 -3px}
  /* everything in this block starts on one line, the left edge of the logo and the cards; -.03em is the white space a large letter brings along */
  .title h1{font-size:clamp(48px,6.6vw,92px);font-weight:600;letter-spacing:-3.2px;line-height:1;margin:12px 0 6px -.03em;text-shadow:0 2px 24px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .title .sub{font-size:19px;font-weight:400;color:var(--fg-2);max-width:48ch;line-height:1.35;min-height:22px}
  .title .sub b{font-weight:600;color:var(--hc-ink)}
  .ticker{margin:8px 0 0;height:24px;position:relative;overflow:hidden;font-size:13px;font-weight:600;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);max-width:640px}
  .pills{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 0}
  .pills button{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 10px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--fg-2);font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .2s}
  .pills button.on{background:var(--hc-fill-6);color:var(--hc-ink)}
  .pills button.cond{opacity:.45;border-style:dashed}
  .pills button span{white-space:nowrap}
  .pills button:active{background:var(--hc-fill-7)}
  .pills button img.ico,.pills button ha-icon{width:17px;height:17px;--mdc-icon-size:17px}
  .pills.editable button{border-style:dashed}
  .pills button.padd{width:36px;padding:0;justify-content:center;border:1px dashed rgba(var(--hc-ink-rgb),.32);background:var(--hc-fill-1);color:var(--hc-ink-2)}
  .pills button.padd:hover{background:var(--hc-fill-4);color:var(--hc-ink)}
  .pills button.padd ha-icon{width:18px;height:18px;--mdc-icon-size:18px}
  .pills button ha-icon.pedit{width:14px;height:14px;--mdc-icon-size:14px;opacity:.7;margin-left:-2px}
  .title .pills + .quick{margin-top:10px}
  .title .temp>span{min-width:0;max-width:100%;overflow-wrap:anywhere}
  .ticker div{position:absolute;left:0;top:0;height:24px;display:flex;align-items:center;gap:10px;opacity:0;transform:translateY(100%);transition:opacity .45s var(--ease),transform .45s var(--ease);white-space:nowrap}
  .ticker div.show{opacity:1;transform:none}
  .ticker div.out{opacity:0;transform:translateY(-100%)}
  .ticker div:not(.show){pointer-events:none}
  .ticker .tk{all:unset;display:flex;align-items:center;gap:10px;cursor:pointer;height:24px}
  .ticker .tk:hover span,.ticker .tk:focus-visible span{color:var(--hc-ink);text-decoration:underline;text-underline-offset:3px}
  .ticker .tt{color:var(--hc-ink);font-weight:700}
  .ticker b{color:var(--hc-ink);font-weight:700}
  .ticker span{color:var(--fg-2)}
  .dt,.ticker .dt,.card .s .dt,.card .lbl .dt,.wx .cnd .dt,.title .temp .dt{display:inline-block;width:4px;height:4px;border-radius:50%;background:var(--hc-ink);opacity:.5;margin:0 7px;vertical-align:2px;flex:none}
  .ticker .dt{margin:0 -3px}
  .card .lbl .dt{align-self:center}
  .ticker ha-icon{--mdc-icon-size:18px}
  .ticker img.ico{width:18px;height:18px}
  .wx{text-align:right;padding-bottom:6px;cursor:pointer;animation-name:upT;animation-delay:.25s}
  .wx .big{display:flex;align-items:flex-start;justify-content:flex-end;gap:6px}
  .wx .big img.ico,.wx .big ha-icon{width:52px;height:52px;--mdc-icon-size:52px;margin-top:6px;opacity:.95}
  .wxe{font-style:normal;display:inline-block;line-height:1}
  .wx .big .wxe{font-size:46px;margin-top:9px}
  .card .i .wxe{font-size:32px;line-height:36px}
  .wx .t{font-size:72px;font-weight:500;letter-spacing:-3px;line-height:1}
  .wx .t sup{font-size:28px;font-weight:600;vertical-align:top;margin-left:2px;line-height:1.6}
  .wx .cnd{font-size:15px;font-weight:600;color:var(--fg-2);margin-top:2px}
  .wx .hl{font-size:13px;font-weight:600;letter-spacing:1.4px;text-transform:uppercase;color:var(--fg-3);margin-top:4px}
  /* one glass bar: the next hours, then tomorrow behind a divider */
  .wx .big .wxi{margin-top:6px}
  .wx .wbar{display:inline-flex;margin-top:16px;padding:10px 6px;border-radius:var(--r);background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));border:1px solid var(--line);text-align:center}
  .wx .wbar div{width:52px;font-size:12px;font-weight:600;color:var(--fg-2)}
  .wx .wbar div .wxi{display:block;margin:5px auto}
  .wx .wbar div b{display:block;color:var(--hc-ink);font-size:14px;font-weight:700}
  .wx .wbar div.tm{width:auto;padding:0 10px 0 14px;margin-left:6px;border-left:1px solid var(--line)}
  .wx .wbar div.tm b em{font-style:normal;color:var(--fg-3);font-weight:600}
  @media (max-width:1100px){ .wx .wbar{display:none} }
  /* Nova on a tablet or computer (not the Classic theme): the calmer greeting of the 3.2 docs. A smaller, tighter title; the
     line above it (date, inside) and the line under it in small tracked capitals; the weather beside it in the same type */
  @media (min-width:901px){
    :host(:not(.classic)) .title h1{font-size:clamp(44px,5.4vw,70px);letter-spacing:-.035em;line-height:1.04;margin:8px 0 6px -.03em}
    :host(.rows2:not(.classic)) .title h1{font-size:clamp(40px, min(5.4vw, 11vh - 40px), 70px)}
    :host(:not(.classic)) .title .temp{font-size:12px;font-weight:700;letter-spacing:.13em}
    :host(:not(.classic)) .ticker{font-size:12px;font-weight:700;letter-spacing:.13em;margin-top:12px}
    :host(:not(.classic)) .wx .t{font-size:60px;font-weight:600;letter-spacing:-.03em}
    :host(:not(.classic)) .wx .t sup{font-size:24px}
    :host(:not(.classic)) .wx .cnd{font-size:16px;color:var(--hc-ink)}
    :host(:not(.classic)) .wx .hl{font-size:12px;font-weight:700;letter-spacing:.13em;color:var(--hc-ink)}
  }

  /* ===== card strip ===== */
  /* room above and below the cards for their drop shadow (0 12px 32px, plus the 3px hover lift): a scroll container clips
     both axes, so 6px cut the shadow off (#187, coasting24). The extra padding is taken off "bottom", so the cards stay
     where they were; the strip lets clicks through, only the cards catch them */
  .strip{position:absolute;left:var(--pad);right:0;bottom:calc(85px - 42px - 64px);display:flex;gap:var(--card-gap);overflow-x:auto;scroll-snap-type:none;scrollbar-width:none;padding:26px 0 112px;pointer-events:none}
  .strip>*{pointer-events:auto}
  /* touch screens: Safari on the iPad doesn't scroll a row that has pointer-events:none, not even with the finger on a card. There
     the strip takes the touches itself, and a tap on its empty room goes to what lies below it (_stripTap in panel.js) */
  @media (any-pointer:coarse){ .strip{pointer-events:auto} }
  @media (pointer:coarse){ .strip{scroll-snap-type:x proximity} }
  .strip::-webkit-scrollbar{display:none}
  /* some browsers on macOS draw the scrollbar all the same: the strip reaches 64px further down than the shadows need, past the
     panel's bottom edge, so a bar drawn there is cut off by the panel (overflow:hidden) instead of running under the cards */
  /* soft shadows on the row's edges: right always, left once scrolled */
  .sfade{position:absolute;bottom:85px;height:calc(var(--card-h) + 12px);width:64px;pointer-events:none;z-index:2;opacity:0;transition:opacity .25s}
  .sfade.r{right:0;background:linear-gradient(to left,rgba(0,0,0,.38),transparent);opacity:1}
  .sfade.l{left:var(--pad);background:linear-gradient(to right,rgba(0,0,0,.38),transparent)}
  .sfade.l.on{opacity:1}
  .sfade.r.off{opacity:0}
  /* Nova: the cards themselves fade out at the ends of the row (_fadeCards in panel.js sets --fm), no shadow over them. The row starts
     32px further left, as in Classic: room for the first card's shadow and for a card to fade out in */
  :host(.cardfade) .sfade{display:none}
  @media (min-width:901px){ :host(.cardfade) .strip{left:calc(var(--pad) - 32px);padding-left:32px;scroll-padding-left:32px} }
  .strip .card.fm{--fo:64px;-webkit-mask:var(--fm) calc(-1 * var(--fo)) calc(-1 * var(--fo)) / calc(100% + 2 * var(--fo)) calc(100% + 2 * var(--fo)) no-repeat;mask:var(--fm) calc(-1 * var(--fo)) calc(-1 * var(--fo)) / calc(100% + 2 * var(--fo)) calc(100% + 2 * var(--fo)) no-repeat;-webkit-mask-clip:no-clip;mask-clip:no-clip}
  .strip::after{content:"";flex:none;width:calc(var(--pad) - var(--card-gap))}
  /* desktop: a card in the row is laid out at its base size (320 × 200) and zoomed as a whole to the size the panel picked
     (--cz, from cardScale()), so text, icons and controls keep their proportions on a smaller or bigger card */
  @media (min-width:901px){ :host(:not(.in-card)) .strip .card{zoom:var(--cz,1);--u:1px;--card-w:320px;--card-h:200px} }
  /* Settings → Appearance → Side margins (SIDE in panel.js: the same numbers). Not on a phone, which has its own small margin */
  @media (min-width:901px){ :host(.side-narrow){--pad:4vw} :host(.side-wide){--pad:12vw} }
  .cardrow{display:contents}   /* "Rijen kaarten: 2" off, a phone, or a screen too low: one row as before */
  /* two rows of cards on a desktop screen that is tall enough: cards shrink (down to 75%) to fit under the title, the title
     sits right above them and gets smaller on lower screens */
  @media (min-width:901px) and (min-height:850px){
    :host(.rows2) .strip{flex-direction:column}   /* the columns fill the width between the normal margins (cardScale()); what comes after them shows in the margin, as with one row */
    :host(.rows2) .strip::after{display:none}
    :host(.rows2) .cardrow{display:flex;gap:var(--card-gap);flex:none;width:max-content;padding-right:var(--pad)}
    :host(.rows2) .sfade{height:calc(var(--card-h) * 2 + var(--card-gap) + 12px)}
    :host(.rows2) .etools{bottom:calc(85px + var(--card-h) * 2 + var(--card-gap) + 24px)}
    :host(.rows2) .title{top:auto;bottom:calc(85px + var(--card-h) * 2 + var(--card-gap) + 48px);transform:none}
    :host(.rows2) .title h1{font-size:clamp(40px, min(6.6vw, 11vh - 40px), 92px)}
  }
  .strip.drag{cursor:grabbing;scroll-snap-type:none}
  /* layout: icon + corner text on top, name/state centred in what is left, caps line at the bottom */
  .card{flex:none;width:var(--card-w);height:var(--card-h);background:var(--card);backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2);border:1px solid var(--line);box-shadow:var(--hc-highlight),var(--hc-shadow);--cp:22px;padding:var(--cp);display:grid;grid-template-columns:minmax(0,1fr) max-content;grid-template-rows:max-content 1fr max-content max-content 1fr 28px;grid-template-areas:"i c" ". ." "n n" "s s" ". ." "l l";scroll-snap-align:start;position:relative;border-radius:var(--r);overflow:hidden;cursor:pointer;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;animation:rise .55s var(--ease) both;transition:transform .25s var(--ease),background .25s,border-color .25s,padding .3s}
  .card:nth-child(2){animation-delay:60ms}.card:nth-child(3){animation-delay:120ms}.card:nth-child(4){animation-delay:180ms}.card:nth-child(5){animation-delay:240ms}.card:nth-child(n+6){animation-delay:300ms}
  @media (hover:hover){ .card:hover{transform:translateY(-3px);background-color:var(--hc-fill-5)} .card.on:hover{background-color:var(--hc-fill-8)} .card.art:hover,.card.appart:hover{background-color:transparent} }
  .card.action-card{display:block;cursor:default}
  .action-grid{display:flex;flex-wrap:wrap;justify-content:center;align-content:safe center;gap:6px;height:100%;overflow:auto;scrollbar-width:thin;touch-action:pan-y}
  .action-tile{flex:0 1 clamp(48px, 30%, 78px);min-width:0;min-height:44px;display:grid;justify-items:center;align-content:center;gap:3px;padding:4px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--card);color:var(--fg);font:inherit;font-size:11px;cursor:pointer}
  .action-tile:hover{background:var(--card-on)}
  .action-tile span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .action-tile img.ico{width:18px;height:18px}
  .action-tile ha-icon{--mdc-icon-size:18px}
  .action-card-fields{border:0;min-inline-size:0}
  .action-card-fields-row{padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--line)}
  .card.on{background:var(--card-on);border-color:var(--line-on)}
  /* no opacity/filter here: both would turn the card into a backdrop root and kill the blur behind it */
  .card.unavailable{background:var(--hc-fill-1);border-style:dashed;color:var(--fg-3)}
  .card.unavailable .i,.card.unavailable .ua{opacity:.5}
  .card.unavailable .i{filter:grayscale(1)}
  .card.unavailable .ctl,.card.unavailable .seg,.card.unavailable .socks,.card.unavailable .slider,.card.unavailable .vslider,.card.unavailable .rail{display:none}
  .card.unavailable .s{font-style:italic}
  .card .i{grid-area:i;width:36px;height:36px;margin-left:-3px;align-self:center}
  .card .i img.ico,.card .i ha-icon.own{width:100%;height:100%;display:block}
  .card .i ha-icon{--mdc-icon-size:40px;margin:-2px}
  .card .c{position:absolute;top:var(--cp);right:var(--cp);height:36px;display:flex;align-items:center;font-size:calc(11px * var(--hc-small-k,1));font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:var(--fg-2);white-space:nowrap;max-width:calc(var(--card-w) * .55);overflow:hidden;text-overflow:ellipsis}
  .card .n{grid-area:n;font-size:calc(17px * var(--hc-title-k,1));font-weight:600;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  .card .s{grid-area:s;font-size:calc(13px * var(--hc-small-k,1));font-weight:500;color:var(--fg-3);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card .s b{color:var(--fg-2);font-weight:600}
  .card .s.big{font-size:calc(36px * var(--hc-value-k,1));font-weight:600;letter-spacing:-1.8px;line-height:1;color:var(--hc-ink);margin:0}
  .card .lbl{grid-area:l;height:28px;display:flex;align-items:flex-end;font-size:calc(11px * var(--hc-small-k,1));text-transform:uppercase;letter-spacing:1.8px;font-weight:600;color:var(--fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card .lbl>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .card .lbl.steps{display:flex;gap:4px;overflow:visible;align-items:center}
  .card .lbl.steps button{height:28px;padding:0 10px;border-radius:999px;background:var(--hc-fill-4);border:1px solid var(--line);font:inherit;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--fg-2);cursor:pointer}
  .card .lbl.steps button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .card .lbl.cols{display:flex;gap:6px;align-items:center;overflow:visible}
  .card .lbl.cols button{width:24px;height:24px;border-radius:50%;border:2px solid var(--hc-line-on);padding:0;cursor:pointer;flex:none}
  .card .lbl.cols button.on{border-color:var(--hc-ink);box-shadow:0 0 0 2px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .card .lbl.cols span{margin-left:4px;overflow:hidden;text-overflow:ellipsis}
  .card .lbl.bars{display:flex;align-items:flex-end;gap:2px;padding:6px 0 0;margin:0;height:28px}
  .card .lbl.bars i{flex:1;background:var(--hc-track);border-radius:2px 2px 0 0;min-height:2px}
  .card .lbl.bars i.on{background:var(--hc-ink)}
  .card .lbl.today b{color:var(--hc-ink);font-weight:700}
  .card .bat{position:absolute;right:var(--cp);bottom:var(--cp);display:flex;align-items:center;gap:5px;height:14px;font-size:10px;font-weight:700;letter-spacing:1.2px;color:var(--fg-3)}
  .card .bat img.ico,.card .bat ha-icon{width:14px;height:14px;--mdc-icon-size:14px;opacity:.8}
  .card .bat.low{color:var(--hc-ink)}
  .card.vs .bat{right:calc(var(--cp) + 26px)}
  .card:has(.bat) .lbl{padding-right:66px}
  .card:has(.bat) .lbl.bars{margin-right:66px;padding-right:0}
  .card .ua{position:absolute;top:12px;right:12px;width:22px;height:22px;border-radius:50%;background:var(--hc-track);display:grid;place-items:center}
  .card .ua ha-icon{--mdc-icon-size:16px}
  /* cards with action buttons keep the text clear of the button column */
  .card.actions{padding-right:calc(var(--cp) + 56px)}
  .card .ctl{position:absolute;right:var(--cp);bottom:var(--cp);width:46px;display:grid;grid-auto-rows:46px;gap:4px}
  .card .ctl button{border:1px solid var(--hc-line-soft);border-radius:var(--r-sm);background:rgba(var(--hc-shade-rgb),.22);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;-webkit-tap-highlight-color:transparent;transition:background .15s}
  .card .ctl button:active{background:rgba(var(--hc-shade-rgb),.35)}
  .card .ctl button img{display:block;width:18px;transform:rotate(-90deg)}
  .card .ctl button.down img{transform:rotate(90deg)}
  .card .ctl button ha-icon{--mdc-icon-size:22px}
  /* climate: setpoint big above the name, current temperature under it, presets bottom-left, hvac modes in a column left of up/down */
  .card.climate{grid-template-areas:"i c" ". ." "s s" "n n" "l l" ". .";grid-template-rows:max-content 1fr max-content max-content max-content 1fr;--bt:calc(30 * var(--u));--rw:calc(44 * var(--u));padding-right:calc(var(--rw) + var(--cp) + 14px);padding-bottom:calc(var(--bt) + var(--cp) + 6px)}
  .card.climate.has-climate-modes{--modes-height:calc(var(--bt) + 4px);padding-bottom:calc(var(--modes-height) + var(--cp))}
  .card.climate .ctl.row{position:absolute;left:var(--cp);right:calc(var(--cp) + var(--rw) + 6px);bottom:var(--cp);width:auto}
  .climate-mode-row,.card.climate .ctl.row{display:flex;flex-wrap:nowrap;align-items:center;gap:4px}
  .climate-mode-row>button.mode{flex:0 1 var(--bt);min-width:0;height:var(--bt);padding:0;display:grid;place-items:center;background:var(--hc-fill-4);border:1px solid var(--line);border-radius:999px}
  .climate-mode-row>button.mode.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .climate-mode-row>button.mode ha-icon{--mdc-icon-size:calc(16 * var(--u))}
  .climate-mode-settings{flex-wrap:wrap}
  .climate-popup > .big,.climate-popup > .sub{display:none}
  .climate-popup .card.climate-detail{--cp:0px;--bt:36px;--rw:44px;width:100%;height:134px;padding-bottom:0;margin:12px 0 12px;background:none;border:0;box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none;animation:none;cursor:default}
  .climate-popup>.climate-mode-row{--bt:36px;margin:0 0 20px}
  .climate-popup .climate-detail .i,.climate-popup .climate-detail .i ha-icon{margin:0}
  .climate-popup .card.climate-detail:hover{transform:none;background:transparent}
  .climate-popup .climate-detail .n,.climate-popup .climate-detail .c,.climate-popup .climate-detail .hglow{display:none}
  .popup.climate-popup .climate-detail .rail button{display:flex}
  .climate-popup .climate-detail .lbl .tg{display:inline}
  .airflow-controls{min-width:0;margin:0;padding:4px 12px;border:1px solid var(--line);border-radius:var(--hc-radius-xl)}
  .airflow-controls legend{padding:0 6px;font-weight:600}
  .airflow-row,.climate-options label{display:flex;align-items:center;gap:8px;min-height:44px}
  .airflow-row+.airflow-row{border-top:1px solid var(--line)}
  .airflow-row ha-icon{--mdc-icon-size:18px;flex:none}
  .airflow-row select,.climate-options select{margin-inline-start:auto;max-width:45%;padding:5px;color:var(--fg);background:var(--card);border:1px solid var(--line);border-radius:var(--hc-radius);font:inherit}
  .airflow-row option,.climate-options option{color:CanvasText;background:Canvas}
  .climate-options{margin-top:8px}
  .airflow-row .airflow-toggle{flex:none;margin-inline-start:auto;width:42px;height:26px;padding:3px;border:1px solid var(--line);border-radius:999px;background:var(--card)}
  .airflow-toggle::before{content:"";display:block;width:18px;height:18px;border-radius:50%;background:var(--hc-ink);transition:transform .15s}
  .airflow-row .airflow-toggle[aria-checked="true"]{background:#e8d8c0}
  .airflow-toggle[aria-checked="true"]::before{transform:translateX(15px)}
  /* the rail: + at the top, − at the bottom, drag the filled part to set the temperature */
  .card.climate .c{right:calc(var(--rw) + var(--cp) + 12px)}
  .card.climate:not(.climate-detail):not(.has-climate-rail){padding-right:var(--cp)}
  .card.climate:not(.has-climate-rail) .c,.card.climate:not(.has-climate-rail) .ctl.row{right:var(--cp)}
  .card.climate .rail{position:absolute;top:var(--cp);bottom:var(--cp);right:var(--cp);width:var(--rw);border-radius:999px;background:rgba(var(--hc-shade-rgb),.2);border:1px solid var(--hc-line-soft);touch-action:none;user-select:none;overflow:hidden;--kh:calc(var(--rw) - 12px)}
  /* the white knob sits inside the top of the grey fill, not on its edge: the fill reaches from the bottom to just past the knob */
  .card.climate .rail i{position:absolute;left:3px;right:3px;bottom:3px;height:calc(var(--kh) + 6px + (100% - var(--kh) - 12px) * var(--v) / 100);border-radius:999px;background:var(--hc-fill-6);pointer-events:none;transition:height .15s}
  .card.climate .rail b::after{content:attr(data-v)}
  .card.climate .rail b{position:absolute;left:5px;right:5px;height:var(--kh);bottom:calc(5px + (100% - var(--kh) - 12px) * var(--v) / 100);border-radius:50%;background:var(--hc-ink);color:var(--hc-ink-inverse);display:grid;place-items:center;font-size:calc(11 * var(--u));font-weight:800;letter-spacing:-.3px;pointer-events:none;transition:bottom .15s}
  .card.climate .rail button{width:100%;padding:0;border:0;background:none;justify-content:center;align-items:center;position:absolute;left:0;right:0;height:26px;display:grid;place-items:center;font-style:normal;font-size:15px;font-weight:700;color:var(--fg-2);cursor:pointer}
  .card.climate .rail button.up{top:2px} .card.climate .rail button.dn{bottom:2px}
  .card.climate:not(.on) .rail i{background:var(--hc-fill-4)}
  .card.climate:not(.on) .rail b{background:rgba(var(--hc-ink-rgb),.6)}
  .card.climate .seg button{height:30px;padding:0 10px;font-size:10px}
  .card.climate .n{margin-top:4px}
  .card.climate .lbl ha-icon{--mdc-icon-size:14px;margin-right:4px;vertical-align:-2px;opacity:.8}
  .card.climate .lbl{font-size:calc(13px * var(--hc-small-k,1));font-weight:500;letter-spacing:0;text-transform:none;color:var(--fg-3);margin-top:3px;height:auto;display:block;min-width:0}   /* just its text line, not the 28px bottom line of other cards: that ran into the mode buttons */
  .card .seg{display:inline-flex;border-radius:999px;background:rgba(var(--hc-shade-rgb),.22);border:1px solid var(--hc-line-soft);padding:3px;width:max-content}
  .card .seg button{border:0;border-radius:999px;background:transparent;color:var(--fg-3);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;height:32px;padding:0 14px;cursor:pointer}
  .card .seg button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  /* media: artwork fills the card, the text sits on a translucent panel on the right, transport row at the bottom */
  .card.media{grid-template-areas:"i c" ". ." "n n" "s s" "l l" ". .";grid-template-rows:max-content 1fr max-content max-content max-content 1fr;padding:var(--cp) var(--cp) 72px calc(var(--card-w) * .34 + var(--cp))}
  .card.media:not(.art):not(.appart){padding-left:var(--cp)}
  .card.art,.card.appart{--cb:var(--hc-fill-6);border-color:var(--cb)}
  .card.art{background-size:cover;background-position:center}
  .card.art::before,.card.appart::before{content:"";position:absolute;top:0;bottom:0;right:0;left:34%;background:rgba(var(--hc-pane-rgb),.32);backdrop-filter:blur(var(--hc-blur)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur)) saturate(1.2);box-shadow:-6px 0 14px -2px rgba(var(--hc-shadow-rgb),calc(.4 * var(--hc-shadow-k)));pointer-events:none}
  .card.art>*:not(.ctl):not(.ua):not(.appi):not(.c),.card.appart>*:not(.ctl):not(.ua):not(.appi):not(.c){position:relative}
  .card.art .c,.card.appart .c{z-index:1}
  .card.art .ctl{z-index:1}
  .card.media .prog{grid-area:l;height:3px;border-radius:2px;background:var(--hc-fill-6);margin-top:10px;overflow:hidden;align-self:start}
  .card.media .prog i{display:block;height:100%;background:var(--hc-ink);border-radius:2px}
  .card.media .ctl{left:calc(var(--card-w) * .34 + var(--cp));right:var(--cp);bottom:var(--cp);width:auto;display:flex;gap:6px;grid-auto-rows:auto}
  .card.media:not(.art):not(.appart) .ctl{left:var(--cp)}
  .card.media .ctl button{flex:1;height:42px;background:var(--hc-fill-4);border:1px solid var(--line)}
  .card.media .ctl button.main{flex:1.6;background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  /* media card without artwork: the running app in its brand colour */
  /* appliance: maintenance due (WashData) in the bottom line, the program's progress as a thin bar along the bottom edge */
  .card .lbl b.mt{font-weight:inherit;color:color-mix(in srgb, var(--hc-alert) 51%, var(--hc-ink))}
  .card .apbar{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--hc-fill-5)}
  .card .apbar i{display:block;height:100%;background:var(--hc-progress);transition:width .6s var(--ease)}
  .card.appart{background:linear-gradient(135deg,color-mix(in srgb,var(--app,#8a8f96) 70%,#1c1c1c) 0%,color-mix(in srgb,var(--app,#8a8f96) 30%,#1c1c1c) 100%)}
  .card.appart .appi{position:absolute;left:calc(var(--card-w) * .17);top:50%;transform:translate(-50%,-50%);--mdc-icon-size:44px;opacity:.95}
  /* light colour tint */
  :host(:not(.classic)) .card.on{--hc-ink-rgb:var(--hc-lit-ink-rgb);--icof:var(--hc-lit-icof);color:var(--hc-ink)}   /* a lit card's text and icons: --hc-lit-ink-rgb, --hc-lit-icof (Classic: classic.js) */
  :host(:not(.classic):not(.nlight)) .card.on :is(img.ico,img[src^="data:image/svg"]){filter:var(--icof)}
  .card.card.tinted{--tint:color-mix(in srgb, rgb(var(--bulb)) var(--hc-lit-follow), transparent);--tintc:color-mix(in srgb, rgb(var(--bulb)) var(--hc-lit-follow), var(--hc-lit-tinted));background:linear-gradient(135deg, var(--tint), var(--tint)), var(--hc-lit-tinted)}   /* the bulb's colour (cards.js --bulb) over the card's live blur; --tintc is the same as one colour, for performance mode */
  .card.tinted .slider{background:rgba(var(--hc-ink-rgb),.9)}
  /* vertical brightness / speed / position bar: full card height, fills from the bottom, value in the corner */
  .card.vs{padding-right:calc(var(--cp) + 26px)}
  .card.vs .c{right:calc(var(--cp) + 26px)}
  .vslider{position:absolute;top:var(--cp);bottom:var(--cp);right:var(--cp);width:12px;border-radius:999px;background:var(--hc-fill-5);cursor:ns-resize;touch-action:none;overflow:hidden}
  .vslider::before{content:"";position:absolute;inset:0 -14px}
  .vslider i{position:absolute;left:0;right:0;bottom:0;height:var(--v,0%);background:var(--hc-ink);border-radius:999px;transition:height .15s;pointer-events:none}
  .card.vs:not(.on) .vslider{background:var(--hc-fill-2)}
  .card.vs:not(.on) .vslider i{height:0}
  .card .slider{position:absolute;left:var(--cp);right:var(--cp);bottom:var(--cp);height:8px;border-radius:20px;background:hsl(0 0% 98%);transition:transform .6s,opacity .3s;cursor:pointer}
  .card .slider i{position:absolute;left:0;top:0;bottom:0;border-radius:20px;background:hsl(0 0% 75%);width:var(--v);pointer-events:none}
  .card .slider b{position:absolute;top:50%;left:var(--v);width:16px;height:16px;margin:-8px 0 0 -8px;border-radius:50%;background:var(--hc-ink);box-shadow:2px 0 8px 2px rgba(var(--hc-shadow-rgb),calc(.15 * var(--hc-shadow-k)));pointer-events:none}
  .card:not(.on) .slider{transform:translateY(45px);opacity:0;pointer-events:none}
  /* camera: snapshot behind, name and state in the bottom-left over a gradient */
  .card.cam{grid-template-areas:"i c" ". ." "n n" "s s";grid-template-rows:max-content 1fr max-content max-content;isolation:isolate}
  .card.cam hcn-cam-snap{z-index:-1}
  .card.cam::before{content:"";position:absolute;inset:0;background:linear-gradient(to top,rgba(14,15,17,.82),rgba(14,15,17,.35) 45%,rgba(14,15,17,0) 70%);pointer-events:none}
  .card.cam .n,.card.cam .s,.card.cam .i{position:relative}
  /* the text sits on the picture, never on the card colour: always white, whatever the theme or a light Classic card sets, and on a
     dark base while the snapshot loads (it used to be dark ink with a grey wash on a light theme) */
  .card.card.cam{background-color:#24262a;--hc-ink-rgb:255,255,255;--hc-ink-inverse-rgb:29,29,31;--icof:none;color:var(--hc-ink);${unsafeCSS(INK)}}
  .card.cam .n{color:var(--hc-ink);text-shadow:0 1px 3px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)))}
  .card.cam .s{color:rgba(var(--hc-ink-rgb),.82);text-shadow:0 1px 3px rgba(var(--hc-shadow-rgb),calc(.45 * var(--hc-shadow-k)))}
  /* power strip sockets */
  .card.pstrip{padding-bottom:92px}
  .card .socks{position:absolute;left:var(--cp);right:var(--cp);bottom:var(--cp);display:flex;gap:6px}
  .card .socks button{flex:1;height:56px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--hc-fill-3);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;gap:2px;font:inherit;-webkit-tap-highlight-color:transparent;user-select:none}
  .card .socks button.on{background:rgba(var(--hc-ink-rgb),.45)}
  .card .socks button.unavailable{opacity:.35}
  .card .socks button ha-icon{--mdc-icon-size:20px}
  .card .socks button small{font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:.8;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  /* appliance: stop / power row at the bottom */
  .card.appl{padding-bottom:calc(var(--cp) + 34px + 10px)}
  .card.appl .ctl.row{position:absolute;left:var(--cp);right:var(--cp);bottom:var(--cp);width:auto;display:flex;gap:6px;grid-auto-rows:auto}
  .card.appl .ctl.row button{height:34px;padding:0 14px;flex:none;display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;background:var(--hc-fill-4);border:1px solid var(--line);border-radius:var(--r-sm)}
  .card.appl .ctl.row button ha-icon{--mdc-icon-size:16px}
  .card.appl .ctl.row button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .card.noname .n,.card.nosub .s,.card.nostate .c{display:none}
  .card.acts{padding-bottom:calc(var(--cp) + 34px + 10px)}
  .card.acts .ctl.row{position:absolute;left:var(--cp);right:var(--cp);bottom:var(--cp);width:auto;display:flex;gap:6px;grid-auto-rows:auto}
  .card.acts .ctl.row button{height:34px;padding:0 14px;flex:none;display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;background:var(--hc-fill-4);border:1px solid var(--line);border-radius:var(--r-sm)}
  .card.acts .ctl.row button ha-icon{--mdc-icon-size:16px}
  .card.acts.vs .ctl.row{right:calc(var(--cp) + 26px)}
  .card.acts .lbl{display:none}
  /* plug with a power meter: watts as the hero, sparkline right, options at the bottom */
  .card.plug{grid-template-areas:"i c" ". ." "s s" "n n" "l l" ". ." "f f";grid-template-rows:max-content 1fr max-content max-content max-content 1fr max-content}
  .card.plug .s.big small{font-size:calc(16px * var(--hc-value-k,1));font-weight:600;letter-spacing:0;color:var(--fg-3);margin-left:4px}
  .card.plug .meta{grid-area:l;font-size:13px;font-weight:500;color:var(--fg-3);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.plug .meta b{color:var(--fg-2);font-weight:600}
  .card.plug .lbl{grid-area:f}
  .card.plug .spk{position:absolute;right:var(--cp);top:calc(var(--cp) + 50px);width:110px;height:34px;pointer-events:none}
  .card.plug .spk svg{width:100%;height:100%}
  .card.plug.appl .spk{top:auto;bottom:calc(var(--cp) + 46px)}
  .card.plug.hasspk{padding-right:calc(var(--cp) + 120px)}
  .card .lbl.chips{display:flex;gap:4px;align-items:center;overflow:visible}
  .card .lbl.chips button{height:28px;padding:0 10px;border-radius:999px;background:var(--hc-fill-4);border:1px solid var(--line);font:inherit;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--fg-2);cursor:pointer}
  .card .lbl.chips button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  /* with an action row, the bottom option shares the line with the buttons */
  .card.plug.appl{grid-template-areas:"i c" ". ." "s s" "n n" "l l" ". .";grid-template-rows:max-content 1fr max-content max-content max-content 1fr}
  .card.plug.appl .lbl{position:absolute;left:var(--cp);right:calc(var(--cp) + 96px);bottom:var(--cp);height:34px;align-items:center}
  .card.plug.appl .ctl.row{left:auto}
  .card.plug .c i{width:6px;height:6px;border-radius:50%;background:var(--hc-ink);margin-right:7px;animation:blink 1.4s ease-in-out infinite}
  .card .lbl.cost b{color:var(--hc-ink);font-weight:700}
  /* attention list */
  .card.list .s{white-space:normal;display:flex;flex-direction:column;gap:6px;margin-top:10px;overflow:hidden}
  .card.list.calm .s span{white-space:normal;line-height:1.35}
  .card.list .s span{display:flex;align-items:center;gap:9px;font-size:calc(13px * var(--hc-small-k,1));color:var(--fg-2);white-space:nowrap;min-width:0}
  .card.list .s span img.ico,.card.list .s span ha-icon{width:16px;height:16px;--mdc-icon-size:16px;opacity:.8;flex:none}
  .card.list .s span b{font-weight:600;color:var(--hc-ink);overflow:hidden;text-overflow:ellipsis}
  .card.list .s span em{margin-left:auto;font-style:normal;font-size:9px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:3px 7px;border-radius:999px;background:var(--hc-fill-5);flex:none;max-width:45%;overflow:hidden;text-overflow:ellipsis}
  .card.people .s{display:flex;gap:6px;margin-top:4px}
  .card.people .s span{width:30px;height:30px;border-radius:50%;background:var(--hc-fill-7);display:grid;place-items:center;font-size:12px;font-weight:700;overflow:hidden}
  .card.people .s span img{width:100%;height:100%;object-fit:cover}
  .card.people .s span.away{opacity:.3}
  /* scenes: one button per scene with its name */
  .card.scenes .s{display:flex;gap:6px;margin-top:10px;white-space:normal;overflow:visible}
  .card.scenes .s button{flex:1;min-width:0;height:52px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--hc-fill-4);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;gap:3px;padding:0 4px;align-content:center}
  .card.scenes .s button ha-icon{--mdc-icon-size:20px}
  .card.scenes .s button small{font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:1.2}
  .card.scenes .s button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  /* sub-card: a glass tile inside a card listing what comes next (agenda, weather, waste) */
  .card.hassub{padding-right:calc(var(--card-w) * .42 + 16px)}
  .card .subc{position:absolute;right:var(--cp);top:var(--cp);bottom:var(--cp);width:calc(var(--card-w) * .40);border-left:1px solid var(--line);padding-left:16px;display:flex;flex-direction:column;justify-content:center;gap:12px;overflow:hidden}
  .card .lbl.mob{display:none}   /* phones only: stands in for the hidden sub-card */
  .card .subc div{min-width:0}
  .card .subc div b{display:block;font-size:9px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:var(--fg-3);margin-bottom:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card .subc div span{display:block;font-size:13px;font-weight:600;color:var(--hc-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.25}
  /* cover: up / stop / down as a row along the bottom, like the media card's buttons; with a position also the slider */
  .card.cvb{grid-template-areas:"i c" ". ." "n n" "s s";grid-template-rows:max-content 1fr max-content max-content;padding-bottom:calc(var(--cp) + 52px)}
  .card .ctl.cvctl{left:var(--cp);right:var(--cp);width:auto;display:flex;gap:6px;grid-auto-rows:auto}
  .card .ctl.cvctl button{flex:1;height:44px;background:var(--hc-fill-3);border:1px solid var(--line)}
  .card .ctl.cvctl button:active{background:var(--hc-fill-6)}
  .card .ctl.cvctl ha-icon{--mdc-icon-size:24px}
  .card.cvb.vs .ctl.cvctl{right:calc(var(--cp) + 26px)}   /* both: the buttons stop short of the slider */
  .card.cvb.vs .vslider{bottom:var(--cp)}
  .card.group .gtiles{display:flex;gap:6px;margin-top:10px;white-space:normal;overflow:visible}
  .card.group .gtiles button{flex:1;min-width:0;height:52px;border:1px solid var(--line);border-radius:var(--r-sm);background:var(--hc-fill-4);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;gap:3px;padding:0 4px;align-content:center}
  .card.group .gtiles button img.ico{width:20px;height:20px}
  .card.group .gtiles button ha-icon{--mdc-icon-size:20px;display:flex}   /* an icon picked in the member's own card settings */
  /* more than five: every member in a row that scrolls sideways, the next tile peeking in as the hint */
  .card.group .gtiles.more{overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:none;padding-bottom:14px;margin-bottom:-14px;-webkit-mask:linear-gradient(90deg,#000 calc(100% - 28px),transparent),linear-gradient(#000 calc(100% - 14px),transparent 0);-webkit-mask-composite:source-in;mask-composite:intersect}   /* the extra 14 px below the tiles hold a scrollbar some browsers draw anyway (macOS, Safari); the mask hides it */
  .card.group .gtiles.more::-webkit-scrollbar{display:none}
  .card.group .gtiles.more button{flex:0 0 calc((100% - 4 * 6px) / 4.5);scroll-snap-align:start}
  /* tile sizes M and L (group setting): fewer, bigger tiles; the name may take two lines instead of being cut */
  .card.group .gtiles.sz-m.more button{flex-basis:calc((100% - 2 * 6px) / 3.4)}
  .card.group .gtiles.sz-l.more button{flex-basis:calc((100% - 1 * 6px) / 2.3)}
  .card.group .gtiles.sz-m button{height:66px}
  .card.group .gtiles.sz-l button{height:80px}
  .card.group .gtiles.sz-m button img.ico{width:24px;height:24px}
  .card.group .gtiles.sz-l button img.ico{width:28px;height:28px}
  .card.group .gtiles.sz-m button ha-icon{--mdc-icon-size:24px}
  .card.group .gtiles.sz-l button ha-icon{--mdc-icon-size:28px}
  .card.group .gtiles button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .card.group .gtiles button.on img.ico,.card.group.on .gtiles button.on img.ico{filter:invert(1)}   /* .on: stronger than the icon filter of a lit card */
  .card.group .gtiles button small{font-size:9px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;max-width:100%;overflow:hidden;text-overflow:ellipsis;line-height:1.2;white-space:normal;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;text-align:center}   /* a long name takes a second line instead of being cut */
  .card.group .gtiles.sz-m button small,.card.group .gtiles.sz-l button small{font-size:10px;letter-spacing:.6px}
  .card.group .gtiles.sz-l button small{font-size:11px}
  .card.group .glist{white-space:normal;display:flex;flex-direction:column;gap:6px;margin-top:8px;overflow:hidden}
  .card.group .glist div{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:600;color:var(--fg-2);white-space:nowrap;min-width:0}
  .card.group .glist div i{width:7px;height:7px;border-radius:50%;background:var(--hc-fill-7);flex:none}
  .card.group .glist div.on{color:var(--hc-ink)}
  .card.group .glist div.on i{background:var(--hc-ink);box-shadow:0 0 8px rgba(var(--hc-ink-rgb),.7)}
  .card.group .glist div img.ico{width:16px;height:16px;opacity:.9;flex:none}
  .card.group .glist div ha-icon{--mdc-icon-size:16px;opacity:.9;flex:none;display:flex}
  .card.group .glist div span{overflow:hidden;text-overflow:ellipsis}
  .card.group .glist div b{margin-left:auto;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--fg-3);flex:none}
  .card.group .glist div.on b{color:var(--hc-ink)}
  /* more than four: the list scrolls; its height stays that of four rows */
  .card.group .glist.more{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;max-height:calc(4 * 1.3em + 3 * 6px);padding-right:14px;margin-right:-14px;-webkit-mask:linear-gradient(#000 calc(100% - 14px),transparent),linear-gradient(90deg,#000 calc(100% - 14px),transparent 0);-webkit-mask-composite:source-in;mask-composite:intersect}
  .card.group .glist.more::-webkit-scrollbar{display:none}
  /* a bottom lane (brightness steps, colours) under the members: compact tiles / rows and a guaranteed gap */
  .card.group.lane .gtiles{margin:6px 0 10px}
  .card.group.lane .gtiles button{height:calc(40 * var(--u));gap:2px}
  .card.group.lane .gtiles button img.ico{width:18px;height:18px}
  .card.group.lane .gtiles button ha-icon{--mdc-icon-size:18px}
  .card.group.lane .gtiles:not(.sz-m):not(.sz-l) button small{-webkit-line-clamp:1;line-clamp:1;white-space:nowrap}   /* S above a lane: no room for two lines */
  .card.group.lane .gtiles.sz-m button{height:calc(54 * var(--u))}
  .card.group.lane .gtiles.sz-l button{height:calc(62 * var(--u))}
  .card.group.lane .glist{gap:3px;margin:4px 0 10px}
  .card.group.lane .gtiles.more{margin-bottom:-4px}   /* the lane gap minus the hidden scrollbar room */
  .card.group.lane .s.big{margin-bottom:10px}
  .card.group.count .s.big small{font-size:calc(17px * var(--hc-value-k,1));font-weight:600;letter-spacing:0;color:var(--fg-3);margin-left:3px}
  .card.group .lbl.track{display:block;overflow:visible}
  .card.group .lbl.track>span{display:block;margin-bottom:9px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .card.group .lbl.track i{display:block;height:3px;border-radius:999px;background:var(--hc-fill-6);position:relative;overflow:hidden}
  .card.group .lbl.track i::after{content:"";position:absolute;left:0;top:0;bottom:0;width:var(--v,0%);background:var(--hc-ink);border-radius:999px;transition:width .3s}
  .dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;vertical-align:1px}
  .empty{position:absolute;left:var(--pad);bottom:120px;font-size:14px;opacity:.6}

  /* ===== motion banner ===== */
  .banner{position:absolute;left:0;right:0;bottom:0;padding:17px 20px;text-align:center;font-size:12px;text-transform:uppercase;letter-spacing:2px;font-weight:700;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));border-top:1px solid var(--line);display:flex;justify-content:center;align-items:center;gap:10px;transform:translateY(100%);transition:transform .5s var(--ease);z-index:4}
  .banner.show{transform:translateY(0)}
  .banner img.ico{width:16px;height:16px}

  /* ===== popups ===== */
  .overlay{position:fixed;inset:0;z-index:50;display:flex;align-items:center;justify-content:center}
  /* the dim and the blur are one layer under the popup that fades in with opacity on itself: the blur keeps its full size
     the whole time and the browser only blends it in (smooth, on the GPU). Animating the blur size, or the opacity of a
     parent, showed the tint first and the blur popping in at the end */
  .overlay::before{content:"";position:absolute;inset:0;z-index:-1;background:rgba(var(--hc-pane-rgb),.55);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);pointer-events:none;animation:fadeIn .26s ease-out both}
  .toast.info{background:var(--hc-fill-5);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);color:var(--hc-ink);font-weight:600;letter-spacing:0}
  .popup{width:max-content;min-width:400px;max-width:min(620px,calc(100vw - 32px));max-height:80vh;overflow:auto;border-radius:var(--hc-radius-md);background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);box-shadow:var(--hc-highlight),0 24px 60px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)));padding:28px 30px 26px;animation:upT .25s var(--ease);scrollbar-width:none}
  /* the popup fades with opacity on itself (never on a parent of a blur, see above); its glass (::after, below) too */
  @keyframes popIn{from{opacity:0;transform:translateY(8px) scale(.985)}}
  .overlay .popup{animation:popIn .26s var(--ease) backwards}   /* not "both": an opacity animation that stays on keeps the button bar (.foot) from blurring what scrolls under it */
  /* performance mode (perf.js): the photo stands still, the row's cards show a blurred bitmap of it (--bgblur, fixed to
     the screen where the photo is: --bgat) under their tint instead of a live backdrop-filter; cards with their own full
     background keep theirs */
  :host(.calm) .bg:not(.out){animation:fadeIn .5s ease-out both}
  :host(.perf) .strip .card{--hcn-tint:var(--card)}
  :host(.perf) .strip .card:not(.appart):not(.art){backdrop-filter:none;-webkit-backdrop-filter:none;background-color:transparent;background-image:linear-gradient(var(--hcn-tint),var(--hcn-tint)),var(--bgblur);background-position:var(--bgat,0 0);background-size:var(--bgsize);background-repeat:no-repeat;background-attachment:fixed}   /* tint, then perf.js: the page's wash (.bg::after) and the blurred photo; one box for all layers, so a wash of any number of gradients lines up */
  /* desktop: the cards are zoomed (--cz) and a zoomed element measures its fixed background in zoomed px, so the photo's place on the screen is divided by the zoom, or the bitmap drifts away from the photo */
  @media (min-width:901px){ :host(.perf:not(.in-card)) .strip .card:not(.appart):not(.art){background-position:calc(var(--bgx,0px) / var(--cz,1)) calc(var(--bgy,0px) / var(--cz,1));background-size:calc(var(--bgw) / var(--cz,1)) calc(var(--bgh) / var(--cz,1))} }
  /* no bitmap in this browser (iPad, iPhone): an even see-through pane under the tint */
  :host(.perf.flat) .strip .card:not(.appart):not(.art){background-image:linear-gradient(var(--hcn-tint),var(--hcn-tint)),linear-gradient(rgba(var(--hc-pane-rgb),.5),rgba(var(--hc-pane-rgb),.5));background-position:0 0;background-size:auto;background-attachment:scroll}
  /* the notification line changes without sliding: every moving frame has the browser blur all the glass on the page again */
  :host(.calm) .ticker div{transition:none}
  :host(.perf) .strip .card.on{--hcn-tint:var(--card-on)}
  :host(.perf) .strip .card.tinted{--hcn-tint:var(--tintc)}   /* a lit card's colour (cards.js lightTint) over the bitmap */
  :host(.perf) .strip .card.unavailable,:host(.perf) .strip .card.add{--hcn-tint:var(--hc-fill-1)}
  /* no transform on these cards: Firefox drops a fixed background to "scroll" on a transformed element, so the bitmap
     would jump. Entrance by opacity only, hover lift by top, no press shrink; same timing as without the mode */
  :host(.perf) .strip .card{animation-name:fadeIn;transition:--hcn-tint .25s,top .25s var(--ease),border-color .25s,padding .3s}
  :host(.perf) .strip .card:active{transform:none}
  @media (hover:hover){
    :host(.perf) .strip .card:hover{transform:none;top:-3px;--hcn-tint:var(--hc-fill-5)}
    :host(.perf) .strip .card.on:hover{--hcn-tint:var(--hc-fill-8)}
    :host(.perf) .strip .card.unavailable:hover,:host(.perf) .strip .card.add:hover{--hcn-tint:var(--hc-fill-1)}
  }
  :host(.calm) .overlay::before{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(var(--hc-pane-rgb),.72)}
  .popup h2{font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.8;display:flex;justify-content:space-between;align-items:center;gap:16px}
  .popup h2 .hb{display:flex;gap:6px;flex:none}
  .popup h2 .bk{display:flex;align-items:center;gap:10px;min-width:0}
  .popup h2 button.back{width:32px;height:32px;border:1px solid var(--line);border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center;flex:none;margin-left:-6px}
  .popup h2 button.back ha-icon{--mdc-icon-size:18px}
  .popup h2 .hb button{width:32px;height:32px;border:1px solid var(--line);border-radius:50%;background:var(--hc-fill-3);color:var(--hc-ink);cursor:pointer;display:grid;place-items:center}
  .popup h2 .hb button img{width:14px;height:14px}
  .popup h2 .hb button ha-icon{--mdc-icon-size:18px}
  .popup .big{font-size:clamp(26px,4vw,40px);font-weight:600;letter-spacing:-1.5px;margin:14px 0 2px;overflow-wrap:anywhere}
  .popup.wide{max-width:min(960px,calc(100vw - 32px));width:min(960px,calc(100vw - 32px))}
  .popup h2 .hb button.on{background:var(--hc-fill-7)}
  /* ••• menu: the floor-nav dropdown glass, hung under the button; lives next to .popup (not inside: overflow:auto would clip it) */
  .pw{position:relative;display:flex;justify-content:center;max-width:100%}
  .pmenu{position:absolute;top:70px;right:68px;z-index:3;min-width:250px;display:flex;flex-direction:column;gap:2px;padding:6px;border-radius:var(--r);background:rgba(var(--hc-pane-2-rgb),.8);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);border:1px solid var(--line);box-shadow:0 14px 34px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)));animation:downT .18s var(--ease) both}
  .pmenu a{display:flex;align-items:center;gap:12px;min-height:40px;padding:6px 14px 6px 12px;border-radius:var(--r-sm);font-size:14px;font-weight:600;cursor:pointer;line-height:1.25}
  .pmenu a:hover{background:var(--hc-fill-3)}
  .pmenu a ha-icon{--mdc-icon-size:18px;flex:none}
  .pmenu a small{display:block;font-size:11px;font-weight:500;opacity:.6;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:260px}
  .pmenu .sep{height:1px;background:var(--line);margin:4px 8px}
  .pmenu .who,.pmenu .cancel,.pscrim{display:none}
  @media (max-width:900px){
    .pw{position:static;width:100%}
    .pmenu{position:fixed;top:auto;left:16px;right:16px;bottom:calc(16px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)));min-width:0;animation:upT .22s var(--ease) both}
    .pscrim{display:block;position:fixed;inset:0;z-index:2;background:rgba(var(--hc-pane-rgb),.5);animation:fadeIn .22s ease-out both}   /* over the popup, under its menu; a tap on it closes the menu (.pw). Not a ::before of the menu: that lies over the menu's own background */
    .pmenu .who{display:flex;gap:12px;align-items:center;padding:10px 12px 12px;border-bottom:1px solid var(--line);margin-bottom:4px}
    .pmenu .who ha-icon{--mdc-icon-size:24px;flex:none}
    .pmenu .who b{font-size:15px}
    .pmenu .who small{display:block;font-size:11px;opacity:.6;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .pmenu a{min-height:46px;font-size:15px}
    .pmenu a small{display:none}
    .pmenu .cancel{display:block;margin-top:4px;height:46px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  }
  .popup.wide .form .f{grid-template-columns:160px 1fr}
  .popup .form .f{display:grid;grid-template-columns:140px 1fr;gap:10px;align-items:center;padding:10px 12px;margin-top:4px;background:var(--hc-fill-1);border:1px solid var(--hc-line-soft);border-radius:var(--r-sm);font-size:13px;font-weight:600}
  /* card form: live preview on the left, sections on the right, the Opslaan row stays in view */
  .popup.cardf{padding-bottom:0;width:min(calc(var(--card-w) + 720px),calc(100vw - 32px));max-width:none}
  .popup .fwrap{display:grid;grid-template-columns:var(--card-w) 1fr;gap:28px;margin-top:8px}
  .popup .pv{position:sticky;top:0;align-self:start}
  .popup .pv .ey{font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);margin:0 0 8px 2px;display:flex;justify-content:space-between}
  .popup .pv .ey span{color:var(--fg-3)}
  .popup .pvc{pointer-events:none}
  .popup .card .lbl.chips{flex-wrap:nowrap;margin-top:0}   /* a card in a popup is as on the page: not the popup's own chips */
  .popup .pvc .card{animation:none;width:var(--card-w);height:var(--card-h)}
  .popup .pv .tip{margin-top:12px;font-size:12px;line-height:1.5;color:var(--fg-3)}
  .popup .pv .tip b{color:var(--fg-2);font-weight:600}
  .popup .sh{display:flex;align-items:center;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--fg-2);margin:0 0 8px 2px}
  .popup .sh .cnt{margin-left:auto;color:var(--fg-3);font-size:11px;letter-spacing:1px}
  .popup .grp{margin-bottom:18px}
  .popup .form .two{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .seg{display:flex;flex-wrap:wrap;gap:4px}
  .seg.two{display:grid;grid-template-columns:1fr 1fr}
  .seg.two button{justify-content:center}
  .seg button,.popup .form .f .seg button{height:34px;padding:0 13px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;display:inline-flex;align-items:center;gap:7px;cursor:pointer;white-space:nowrap}
  .seg button ha-icon{--mdc-icon-size:15px}
  .seg button.on,.popup .form .f .seg button.on,.settings .seg button.on{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .seg button sup{font-size:8.5px;letter-spacing:.5px;opacity:.55;margin-left:-3px}
  .popup .form .f .chips{margin:0}
  .popup .act{display:grid;grid-template-columns:34px 1fr max-content;gap:12px;align-items:center;padding:8px 12px;margin-top:4px;background:var(--hc-fill-1);border:1px solid var(--hc-line-soft);border-radius:var(--r-sm);font-size:13px;font-weight:600}
  .popup .act .bx{height:34px;width:34px;border-radius:var(--r-sm);background:var(--hc-fill-4);border:1px solid var(--line);display:grid;place-items:center}
  .popup .act .bx ha-icon{--mdc-icon-size:16px}
  .popup .act>div small{display:block;font-size:11px;color:var(--fg-3);font-weight:500;font-family:ui-monospace,Consolas,monospace;margin-top:1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .popup .act .ab{display:flex;gap:4px}
  .popup .act .ab button{width:32px;height:32px;border:0;border-radius:50%;background:var(--hc-fill-5);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer}
  .popup .act .ab button ha-icon{--mdc-icon-size:16px}
  .popup .act.open{grid-template-columns:1fr;border-color:var(--line-on);background:var(--hc-fill-2);padding:12px}
  .popup .act .ed{display:grid;grid-template-columns:1fr 1fr;gap:6px}
  .popup .act .ed .full{grid-column:1/-1}
  .popup .act .ed label{font-size:11px;letter-spacing:1px;text-transform:uppercase;color:var(--fg-3);font-weight:700;display:flex;flex-direction:column;gap:4px}
  .popup .act .ed label i{font-style:normal;float:right;text-transform:none;letter-spacing:0;color:var(--hc-ok);font-weight:600}
  .popup .act .ed label i.bad{color:var(--hc-alert)}
  .popup .act .ed .modes{margin-top:4px}
  .popup .act .ed .modes button{padding:10px 0}
  .popup .addbtn{margin-top:6px;width:100%;height:40px;border:1px dashed var(--line-on);border-radius:var(--r-sm);background:none;color:var(--fg-2);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer}
  .popup .coll{display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:var(--r-sm);background:var(--hc-fill-2);border:1px solid var(--line);font-size:15px;font-weight:600;cursor:pointer;user-select:none}
  .popup .coll>ha-icon{--mdc-icon-size:24px;flex:none}
  .popup .coll small{display:block;font-size:12px;font-weight:500;opacity:.7}
  .popup .coll ha-icon.chev{margin-left:auto;--mdc-icon-size:18px;opacity:.6;transition:transform .2s}
  .popup .coll.open ha-icon.chev{transform:rotate(180deg)}
  .popup .ptabs{margin:18px 0 20px}
  .popup .ptab>.prow:first-child,.popup .ptab>.form:first-child>.prow:first-child{margin-top:0!important}
  .popup .ptab>.form+.prow,.popup .ptab>.form+div{margin-top:18px}
  .popup .foot{position:sticky;bottom:0;margin:4px -30px 0;padding:14px 30px 20px;border-top:1px solid var(--line);background:none;backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border-radius:0 0 var(--hc-radius-md) var(--hc-radius-md)}
  /* a backdrop-filter only blurs what is behind it when none of its parents has one. So where the browser can anchor, the
     popup's glass is a layer of its own (anchored to the popup, like the overlay's blur on .overlay::before), and the button bar at
     the bottom of a popup really blurs what scrolls under it. Elsewhere the popup keeps its own glass and the bar is tinted */
  @supports (anchor-name: --a) {
    .overlay .popup{anchor-name:--hcpop;backdrop-filter:none;-webkit-backdrop-filter:none}
    .overlay:has(.popup)::after{content:"";position:absolute;position-anchor:--hcpop;top:anchor(top);left:anchor(left);right:anchor(right);bottom:anchor(bottom);z-index:-1;border-radius:var(--popr,10px);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);pointer-events:none;animation:popIn .26s var(--ease) both}
  }
  @supports not (anchor-name: --a) {
    .popup>.foot{background:rgba(var(--hc-pane-rgb),.5)}
  }
  .popup:has(> .foot){padding-bottom:0}   /* the bar sits flush at the bottom: nothing scrolls along below it */
  .popup .foot .modes{margin:0}
  .popup .foot .fnote{font-size:12px;color:var(--fg-3);text-align:center;margin-top:9px}
  @media (max-width:900px){ .popup h2 .rm{display:none} .popup .fwrap{grid-template-columns:1fr;gap:18px} .popup .pv{top:-26px;z-index:2;margin:0 -24px;padding:12px 24px;background:none;backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border-bottom:1px solid var(--line)} .popup .pv .tip,.popup .pv .prow{display:none} .popup .pvc .card{width:min(100%, calc((100vw - 46px) / 2))} .popup .foot{margin:4px -24px 0;padding:12px 24px 18px} .popup .act .ed{grid-template-columns:1fr} }
  .popup .form .chk3{display:flex;gap:14px;font-weight:600}
  .popup .form .chk3 label{display:inline-flex;align-items:center;gap:6px}
  .popup .form .f.acts{grid-template-columns:140px 1fr}
  .popup .form .f.acts .arow{display:grid;grid-template-columns:1fr 1fr 1.2fr 1.4fr;gap:4px;margin-bottom:4px}
  .popup .form .f.acts .arow input{font-size:12px;padding:7px 8px}
  .popup .form input,.popup .form select{width:100%;border:0;border-radius:var(--r-sm);padding:9px 11px;background:rgba(var(--hc-shade-rgb),.3);color:var(--hc-ink);font:inherit;font-size:13px;outline:none}
  .popup .form select{color-scheme:dark}
  .popup .form select option{color:var(--hc-ink);background:#2b2b2b}
  .popup .form input[type=checkbox]{width:auto;justify-self:start;accent-color:var(--hc-ink)}
  .popup .sub{font-size:14px;opacity:.75;margin-bottom:18px}
  .popup ul{list-style:none;display:flex;flex-direction:column;gap:4px;margin-top:18px}
  .sensor-page-settings .sensor-page-selection{max-height:42vh;overflow:auto;scrollbar-width:thin}
  .sensor-page-settings .sensor-page-selection li{display:flex;justify-content:space-between;gap:8px}
  .sensor-page-selection .ohide{flex:none;padding:4px;border-radius:50%;border:1px solid var(--line);background:var(--card);color:inherit;cursor:pointer;--mdc-icon-size:16px}
  .sensor-page-selection label{display:flex;align-items:center;gap:12px;flex:1;min-width:0;cursor:pointer}
  .sensor-page-selection label span{overflow-wrap:anywhere}
  .sensor-page-selection input{flex:none}
  .popup li{border-radius:var(--r-sm);display:grid;grid-template-columns:30px 1fr max-content;gap:16px;align-items:center;padding:14px 16px;background:var(--hc-fill-2);border:1px solid var(--line);font-size:15px;font-weight:600}
  .popup li.on{background:var(--hc-fill-7);border-color:var(--line-on)}
  .popup li.tap{cursor:pointer;user-select:none;-webkit-user-select:none}
  .popup li.dim{grid-template-rows:auto auto;row-gap:8px}
  .popup li .slider{grid-column:1/-1;display:flex}
  .popup li .slider input[type=range]{margin:0;height:6px}
  .popup .prow .seg{justify-self:end}
  .popup .prow .seg button{height:28px;padding:0 11px;font-size:10px}
  .popup .light-group-controls .seg{flex-wrap:nowrap}
  .popup .light-group-controls .light-group-icons{justify-self:start}
  .popup .light-group-controls .light-group-icons button{width:32px;padding:0;justify-content:center}
  .popup li small{display:block;font-size:12px;font-weight:500;opacity:.7;margin-top:2px}
  .popup li .st{font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:.8;white-space:nowrap}
  .popup li ha-icon{--mdc-icon-size:26px}
  .popup li img.ico{width:26px;height:26px}
  .popup .prow{display:grid;grid-template-columns:1fr max-content;gap:6px 12px;align-items:center;margin-top:16px;font-size:13px;font-weight:600}
  .popup .modes{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;margin-top:18px}
  .popup .modes.n1{grid-template-columns:1fr}
  .popup .modes.n2{grid-template-columns:1fr 1fr}
  .popup .modes.n3{grid-template-columns:repeat(3,1fr)}
  .popup .mart{height:170px;margin-top:16px;border-radius:var(--r-sm);background-size:cover;background-position:center}
  .popup .modes.att{display:flex;flex-wrap:wrap;gap:6px;margin-top:20px}
  .popup .modes.att button{flex:1 0 auto;display:flex;align-items:center;justify-content:center;gap:6px;padding:13px 11px;font-size:11px;letter-spacing:.6px;white-space:nowrap}
  .popup .modes.att .cnt{min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--hc-fill-6);font-size:10px;letter-spacing:0;line-height:18px;text-align:center}
  .popup .modes.att button.on .cnt{background:rgba(var(--hc-shade-rgb),.25)}
  .popup .modes button{border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:14px 0;cursor:pointer}
  .popup .modes button.on{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .popup .therm{display:grid;grid-template-columns:1fr 80px 80px;gap:4px;align-items:center;margin-top:14px}
  .popup .therm button{border:1px solid var(--line);border-radius:var(--r-sm);background:var(--hc-fill-3);color:var(--hc-ink);height:64px;cursor:pointer;display:grid;place-items:center}
  .popup .therm button img{width:18px;transform:rotate(-90deg)}
  .popup .therm button.down img{transform:rotate(90deg)}
  .popup .fc{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;margin-top:18px}
  .popup .fc div{border-radius:var(--r-sm);background:var(--hc-fill-2);border:1px solid var(--hc-line-soft);padding:14px 0;text-align:center;font-size:12px;font-weight:600}
  .popup .fc div ha-icon{--mdc-icon-size:24px;display:block;margin:6px auto}
  .popup .fc div b{display:block;font-size:15px}
  .popup .fc.week{grid-template-columns:repeat(7,1fr)}
  .popup .fc.week div{padding:10px 0}
  .popup .fc div small{display:block;font-size:11px;opacity:.6}
  .popup .fc div em{display:block;font-style:normal;font-size:10px;opacity:.6;margin-top:2px}
  .popup .pages{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:18px}
  .popup .pages a{display:flex;align-items:center;gap:14px;padding:18px 16px;background:var(--hc-fill-2);border:1px solid var(--line);border-radius:var(--r-sm);font-size:15px;font-weight:600;cursor:pointer;transition:background .15s}
  .popup .pages a:hover{background:var(--hc-fill-5)}
  .popup .pages a ha-icon{--mdc-icon-size:24px}
  .popup .pages a small{display:block;font-size:12px;font-weight:500;opacity:.7}
  .popup .avs{display:flex;gap:6px;margin-top:14px}
  /* real range inputs, styled like Homio's slider */
  input[type=range]{-webkit-appearance:none;appearance:none;grid-column:1/3;width:100%;height:8px;border-radius:20px;background:var(--hc-track-on);margin:6px 0 0;outline:none}
  input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:20px;height:20px;border-radius:50%;background:var(--hc-ink);box-shadow:2px 0 8px 2px rgba(var(--hc-shadow-rgb),calc(.15 * var(--hc-shadow-k)));cursor:pointer}
  input[type=range]::-moz-range-thumb{width:20px;height:20px;border:0;border-radius:50%;background:var(--hc-ink);cursor:pointer}
  input[type=range].hue{background:linear-gradient(to right,#f00 0%,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00 100%)}
  input[type=range].ct{background:linear-gradient(to right,#ffb46e,color-mix(in srgb, var(--hc-warn) 20%, white),color-mix(in srgb, var(--hc-open) 38%, white))}
  .popup .swatches{display:flex;gap:8px;margin-top:14px}
  .popup .swatches button{flex:1;height:34px;border:0;border-radius:999px;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(var(--hc-ink-rgb),.25)}
  .popup .swatches button.on{box-shadow:inset 0 0 0 3px var(--hc-ink)}

  /* ===== edit mode: card wrappers with hide/restore, grip and drag state; the bar at the bottom; the add tile ===== */
  .ecard{position:relative;flex:none;scroll-snap-align:start;--cp:22px;-webkit-touch-callout:none;-webkit-user-select:none;user-select:none}   /* a long press drags; no iPadOS menu (#195) */
  .ecard .mv{position:absolute;top:14px;z-index:3;width:30px;height:30px;border:1px solid var(--line);border-radius:50%;background:var(--hc-fill-5);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer;padding:0}
  .ecard .mv ha-icon{--mdc-icon-size:18px}
  .ecard .mv.r{right:50px}
  .ecard .mv.l{right:86px}
  .ecard.lift .mv,.ecard.lift .ebadge{visibility:hidden}
  /* move earlier, later and hide/remove: one pill that sits half over the card's top edge, like a badge */
  .ecard .ebadge{position:absolute;top:-15px;right:18px;z-index:4;display:flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:rgba(var(--hc-pane-2-rgb),.72);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));border:1px solid var(--line);box-shadow:0 4px 14px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
  .ecard .ebadge>button{position:static;width:28px;height:28px;border:0;border-radius:50%;background:none;color:inherit;display:grid;place-items:center;padding:0;cursor:pointer;color:var(--hc-ink)}
  .ecard .ebadge>button:hover{background:var(--hc-fill-5)}
  .ecard .ebadge>button{inset:auto}   /* not the corner offsets of the old loose buttons */
  .ecard .ebadge>.upnow{width:28px;height:28px;display:grid;place-items:center;color:var(--hc-ink);opacity:.75}
  .ecard .ebadge>.upnow ha-icon{--mdc-icon-size:16px}   /* first on the page for now (Dynamic, the situation) */
  .ecard .ebadge>.mv+.x{position:relative;margin-left:5px}
  .ecard .ebadge>.mv+.x::before{content:"";position:absolute;left:-4px;top:7px;bottom:7px;width:1px;background:currentColor;opacity:.25}
  .ecard>.card{pointer-events:none;animation:none;transition:transform .2s var(--ease),box-shadow .2s,background .2s}
  .ecard .shield{position:absolute;inset:0;z-index:2;cursor:grab;touch-action:pan-x;border-radius:var(--r)}
  /* while editing the cards look as they do on the page (sliders, steps, buttons); the shield above them takes every tap */
  .ecard.hid>.card{background:var(--hc-fill-1);border-style:dashed}
  .ecard.hid>.card>*{opacity:.45}
  .ecard.etemp>.card{outline:1.5px dashed var(--hc-line-on);outline-offset:-1.5px}
  .ecard.etemp>.card>*{opacity:.7}
  .ecard.etemp .shield{cursor:default}
  .ecard.lift>.card{background:rgba(var(--hc-ink-rgb),.03);border:1px dashed var(--line-on);box-shadow:none;backdrop-filter:none;-webkit-backdrop-filter:none}   /* the slot the dragged card will land in */
  .ecard.lift>.card>*{visibility:hidden}
  .ecard.lift .grip,.ecard.lift .x{visibility:hidden}
  .card.dragghost{position:fixed;left:0;top:0;z-index:60;pointer-events:none;margin:0;animation:none;transition:box-shadow .2s,scale .2s,rotate .2s;scale:1;rotate:0deg;background:var(--hc-fill-6);border-color:var(--line-on)}
  .card.dragghost.up{box-shadow:var(--hc-highlight),0 34px 70px rgba(var(--hc-shadow-rgb),calc(.55 * var(--hc-shadow-k)));scale:1.04;rotate:-2deg}
  .ecard .x{position:absolute;top:14px;right:14px;z-index:3;width:30px;height:30px;border:1px solid var(--line);border-radius:50%;background:var(--hc-fill-5);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer}
  .ecard .x ha-icon{--mdc-icon-size:16px}
  .ecard .x.eye{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  /* the move handle: first in the badge pill (it was loose in the card's corner, white on a white Classic card) */
  .ecard .ebadge>.grip{width:28px;height:28px;display:grid;place-items:center;border-radius:50%;color:var(--hc-ink);cursor:grab;touch-action:none}
  .ecard .ebadge>.grip:hover{background:var(--hc-fill-5)}
  .ecard .ebadge>.grip ha-icon{--mdc-icon-size:18px}
  .ecard .ebadge>.grip+button{position:relative;inset:auto;margin-left:5px}   /* inset: not the corner offset of the old loose .mv.l */
  .ecard .ebadge>.grip+button::before{content:"";position:absolute;left:-4px;top:7px;bottom:7px;width:1px;background:currentColor;opacity:.25}
  .ecard .hban{position:absolute;left:0;right:0;bottom:0;z-index:3;height:36px;display:flex;align-items:center;justify-content:center;gap:8px;font-size:10px;letter-spacing:1.8px;text-transform:uppercase;font-weight:700;color:var(--fg-2);background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));border-top:1px solid var(--line);border-radius:0 0 var(--r) var(--r);pointer-events:none;white-space:nowrap;overflow:hidden}
  .ecard .hban ha-icon{--mdc-icon-size:14px;flex:none}
  .card.add{background:var(--hc-fill-1);border-style:dashed;box-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:var(--fg-3);animation:none}
  .card.add .plus{width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:var(--hc-fill-3);display:grid;place-items:center;color:var(--hc-ink)}
  .card.add .plus ha-icon{--mdc-icon-size:20px}
  .card.add b{font-size:11px;font-weight:600;letter-spacing:1.8px;text-transform:uppercase;color:var(--fg-2)}
  /* edit mode: toolbar above the strip (hidden cards, add a card) */
  .etools{position:absolute;left:var(--pad);bottom:calc(85px + var(--card-h) + 24px);z-index:3;display:flex;gap:8px}
  .etools button{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px 0 12px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-3);backdrop-filter:blur(var(--hc-blur));-webkit-backdrop-filter:blur(var(--hc-blur));color:var(--hc-ink);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer;-webkit-tap-highlight-color:transparent}
  .etools button ha-icon{--mdc-icon-size:17px}
  .etools button i{font-style:normal;min-width:20px;height:20px;padding:0 6px;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font-size:11px;letter-spacing:0;display:inline-grid;place-items:center;margin-right:-6px}
  .etools button.none{color:var(--fg-3)}
  .etools button.none i{background:var(--hc-fill-5);color:var(--fg-2)}
  .etools button.on{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .popup.hidp{width:min(720px,calc(100vw - 32px))}
  .popup .hgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--card-w) * .55 + 20px),1fr));gap:10px;margin-top:16px}
  .popup .htile{padding:10px;border-radius:var(--r-sm);background:var(--hc-fill-1);border:1px solid var(--line);display:flex;flex-direction:column;gap:10px}
  .popup .hpv{position:relative;width:calc(var(--card-w) * .55);height:calc(var(--card-h) * .55);overflow:hidden;border-radius:var(--hc-radius-sm);pointer-events:none}
  .popup .hsc{position:absolute;top:0;left:0;width:var(--card-w);height:var(--card-h);transform:scale(.55);transform-origin:0 0}
  .popup .hsc .card{animation:none;width:var(--card-w);height:var(--card-h)}
  .popup .htile .hl{display:flex;align-items:center;gap:8px;min-width:0}
  .popup .htile .hl b{flex:1;min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .popup .htile .hl button{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px 0 9px;border:0;border-radius:999px;background:var(--hc-accent);color:var(--hc-on-accent);font:inherit;font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer;flex:none}
  .popup .htile .hl button ha-icon{--mdc-icon-size:15px}
  .banner.ebar{justify-content:flex-start;gap:12px;padding:0 var(--pad);height:58px;text-align:left}
  .banner.ebar ha-icon{--mdc-icon-size:18px;flex:none}
  .banner.ebar small{font-weight:600;color:var(--fg-3);letter-spacing:1.6px;font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .banner.ebar button{flex:none;white-space:nowrap;height:36px;padding:0 18px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer;flex:none}
  .banner.ebar .pgs{margin-left:auto}
  .banner.ebar .done{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  /* value card: the number where the name sits, the name under it (as on the thermostat card) */
  .card.value .s.big{grid-area:n}
  .card.value .s.big small{font-size:calc(16px * var(--hc-value-k,1));letter-spacing:0;font-weight:600;color:var(--fg-2);margin-left:3px}
  .card.value .nm{grid-area:s;font-size:13px;font-weight:500;color:var(--fg-3);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .card.value.noname .nm{display:none}
  /* "Kaart toevoegen" popup */
  .popup.addp{width:min(680px,calc(100vw - 32px));max-width:none;padding-bottom:0}
  .popup.addp.action-card-editor{width:min(960px,calc(100vw - 32px))}
  .popup.action-card-editor .fwrap{grid-template-columns:var(--card-w) minmax(0,1fr)}
  .popup.action-card-editor .pvc{pointer-events:auto}
  .popup.action-card-editor .action-tile:disabled{cursor:default}
  .popup.action-card-editor .action-tile:disabled:hover{background:var(--card)}
  .popup.action-card-editor .action-preview-note{font-size:12px;color:var(--fg-2);margin-top:8px}
  .popup.action-card-editor .note{margin-bottom:12px}
  @media (max-width:900px){
    .popup.action-card-editor .fwrap{grid-template-columns:minmax(0,1fr)}
    .popup.action-card-editor .pv{position:static;margin:0;padding:0;background:none;border:0;backdrop-filter:none}
  }
  .popup.addp .foot{margin-top:22px}
  .popup.addp.nofoot{padding-bottom:30px}
  .popup .pages.types{grid-template-columns:repeat(3,1fr);margin-top:0;margin-bottom:6px}
  .popup .pages.types a{padding:12px 12px;gap:10px;font-size:13px;align-items:flex-start}
  .popup .pages.types a ha-icon{--mdc-icon-size:22px;margin-top:1px}
  .popup .pages.types a small{font-size:11px;line-height:1.3}
  .popup .glbl+.pages.types{margin-top:0}
  @media (max-width:900px){ .popup .pages.types{grid-template-columns:1fr 1fr} }
  .popup .foot .modes button:disabled{opacity:.4;cursor:default}
  .popup .steps{display:flex;gap:6px;align-items:center;font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:var(--fg-3);margin:-6px 0 14px}
  .popup .steps span{display:flex;gap:6px;align-items:center}
  .popup .steps span i{width:18px;height:18px;border-radius:50%;border:1px solid var(--line);display:grid;place-items:center;font-style:normal;font-size:10px;letter-spacing:0}
  .popup .steps span.on{color:var(--hc-ink)}.popup .steps span.on i{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent}
  .popup .steps span.done i{background:var(--hc-track);border-color:transparent}
  .popup .steps i.ln{width:18px;height:1px;background:var(--line)}
  .popup .sinput{display:flex;align-items:center;gap:10px;height:46px;padding:0 18px;border-radius:999px;background:var(--hc-fill-3);border:1px solid var(--line)}
  .popup .sinput ha-icon{--mdc-icon-size:18px;opacity:.8}
  .popup .sinput input{flex:1;min-width:0;background:none;border:0;outline:0;font:inherit;font-size:16px;color:var(--hc-ink)}
  .popup .glbl{display:flex;justify-content:space-between;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:var(--fg-3);margin:16px 2px 6px}
  .popup ul.ents{margin-top:0}
  .popup ul.ents li{padding:10px 12px 10px 16px;font-size:14px}
  .popup ul.ents li.dim{opacity:.45}
  .popup ul.ents li small{font-family:ui-monospace,Consolas,monospace;font-size:11px}
  .popup ul.ents li .val{font-size:13px;font-weight:700;color:var(--fg-2);white-space:nowrap}
  .popup ul.ents li .tag{display:inline-flex;align-items:center;height:20px;padding:1px 8px 0;line-height:1;border-radius:999px;background:var(--hc-fill-4);font-size:10px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:var(--fg-2);margin-left:8px;vertical-align:2px}
  .popup ul.place li{align-items:start}
  .popup ul.place li ha-icon,.popup li.chk ha-icon{margin-top:1px}
  .popup ul.place li small{font-size:12px;line-height:1.4;margin-top:3px;opacity:.75}
  .popup ul.place li .st{align-self:start;margin-top:4px}
  .popup ul.place li .st.adm{opacity:.5}
  .popup .pvrow{display:flex;flex-direction:column;gap:12px;align-items:stretch;margin-top:18px}
  .popup .pvrow .cap{font-size:12px;line-height:1.45;color:var(--fg-3)}
  .popup .pvrow .pvc .card{width:var(--card-w);height:var(--card-h)}
  .popup .form .three{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:6px}
  .popup .form .irow{display:grid;grid-template-columns:1fr 1fr .9fr 1fr 34px;gap:4px;margin-top:4px}
  .popup .form .irow button{border:0;border-radius:var(--r-sm);background:var(--hc-fill-5);color:var(--hc-ink);cursor:pointer}
  .popup .form .note{font-size:13px;font-weight:500;color:var(--fg-2);line-height:1.4}
  .popup .sub code{font-family:ui-monospace,Consolas,monospace;font-size:12px;color:var(--hc-ink)}
  @media (max-width:900px){
    .banner.ebar{display:none}
    .ecard{--cp:14px}
    .ecard .x{top:10px;right:10px;width:28px;height:28px}
    .ecard .mv{top:10px;width:28px;height:28px}
    .ecard .mv.r{right:44px}
    .ecard .mv.l{right:78px}
    .btabs.edit{padding:4px 4px 4px 18px;gap:10px}
    .btabs.edit .lbl{flex:1;min-width:0;display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;color:var(--fg-2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .btabs.edit .lbl ha-icon{--mdc-icon-size:16px;flex:none}
    .btabs.edit a.done{width:auto;flex:none;background:var(--hc-accent);color:var(--hc-on-accent);font-size:12px;font-weight:700;letter-spacing:1px;text-transform:uppercase;padding:0 18px}
    .popup .pvrow{flex-direction:column;align-items:stretch}
    .popup .pvrow .pvc .card{width:100%}
  }

  /* phone bar at the top (config.phoneNav "top"): search + menu buttons in the top bar, the room list as a left drawer, as in 3.0 */
  @media (max-width:900px){
    .nav.topnav{grid-template-columns:minmax(0,1fr) max-content max-content max-content}
    .nav.topnav .sbtn,.nav.topnav .menu{display:grid}
    .nav.topnav .searchbar{position:absolute;top:calc(100% + 8px);left:0;right:0;transform:none;width:auto;animation:none;z-index:8}
    .nav.topnav.open .links{position:fixed;top:0;left:0;right:auto;bottom:0;width:260px;max-height:none;padding:calc(90px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) 20px 30px;border-radius:0;gap:4px;background:rgba(var(--hc-pane-rgb),.55);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:0;border-right:1px solid var(--line);box-shadow:20px 0 60px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)));animation:none}
    .nav.topnav.open .links a{height:46px;font-size:17px}
    .nav.topnav.open .links.floors{position:fixed;background:rgba(var(--hc-pane-rgb),.55);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:0;border-right:1px solid var(--line);box-shadow:20px 0 60px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)))}
    .btabs a.ic ha-icon{opacity:.85}
    /* no bottom bar here, so the drawer holds the More items too: logo on top, rooms, modes, pages, version at the bottom */
    .nav.topnav.open .links{padding-top:calc(22px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));gap:2px}
    .nav.topnav.open .links .sep{display:block;width:auto;height:1px;margin:12px 0;align-self:stretch;flex:none}
    .nav.topnav.open .links a.dhead{display:flex;align-items:center;gap:10px;height:46px;padding:0;margin-bottom:22px;font-size:17px;font-weight:800;letter-spacing:-.4px;background:none;flex:none}
    .nav.topnav.open .links a.dhead .mark{width:40px;height:40px;border-radius:var(--hc-radius-lg);background:var(--hc-fill-5);border:1px solid var(--line);display:grid;place-items:center;flex:none}
    .nav.topnav.open .links a.dhead .mark img.ico{width:20px;height:20px}
    .nav.topnav.open .links a.mi{display:flex;align-items:center;gap:12px;height:42px;font-size:15px;flex:none}
    .nav.topnav.open .links a.mi ha-icon,.nav.topnav.open .links a.mi img.ico{--mdc-icon-size:20px;width:20px;height:20px;opacity:.75;flex:none}
    .nav.topnav.open .links a.mi span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
    .nav.topnav.open .links a.mode i{width:8px;height:8px;border-radius:50%;background:var(--hc-fill-6);flex:none}
    .nav.topnav.open .links a.mode.on i{background:var(--hc-ink)}
    .nav.topnav.open .links .dver{margin-top:auto;padding:20px 12px 0;font-size:11px;font-weight:600;letter-spacing:.5px;color:var(--fg-3, rgba(var(--hc-ink-rgb),.45));flex:none}
  }

  /* one look for every choice button: the pill from the card settings (also the chip lists in popups and settings) */
  .popup .chips button,.popup .form .f .chips button,.settings .chips button,.settings .f .chips button{height:34px;padding:0 13px;border:1px solid var(--line);border-radius:999px;background:var(--hc-fill-2);color:var(--hc-ink);font:inherit;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;opacity:1;display:inline-flex;align-items:center;gap:6px;cursor:pointer}
  .popup .chips button.on,.popup .form .f .chips button.on,.settings .chips button.on,.settings .f .chips button.on{background:var(--hc-accent);color:var(--hc-on-accent);border-color:transparent;opacity:1}
  .popup .chips,.settings .chips{gap:4px}
  .popup .camera-event-actions{display:flex;align-items:center;gap:12px}
  .popup .camera-filter-toggle{display:inline-flex;align-items:center;gap:4px;padding:4px 8px;border:1px solid var(--line);border-radius:var(--hc-radius);background:transparent;color:var(--fg-2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap}
  .popup .camera-filter-toggle.on{color:var(--hc-ink);background:var(--hc-fill-3)}
  .popup .camera-filter-toggle ha-icon{--mdc-icon-size:16px}
  .popup .camera-event-filters{display:flex;flex-wrap:wrap;margin-top:8px;gap:4px}
  .popup .camera-event-filters button{height:28px;padding:0 10px;font-size:12px;letter-spacing:0;text-transform:none}
  .popup .camera-event-filters button small{font-size:10px;opacity:.7}

  /* ===== tablet portrait & phone ===== */
  @media (max-width:900px){
    :host(.in-card){position:relative;height:100%;display:flex !important}   /* the card wrapper sets hacasa-nova{display:block}, which beats :host; without flex the strip never gets a bounded height and cannot scroll */
    /* --sb: the room under what floats at the bottom (the bar, the player, the room list), on top of their own 10px. It never changes, so nothing moves
       when there is motion: that shows in a small pill above them (.banner) */
    /* just enough to clear the home line of an iPhone (34px) or Android (24px). Android's three buttons (48px) need all of it */
    :host{--sai:var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));--sb:max(min(6px, 2px + var(--sai) * .2), (var(--sai) - 39px) * 6)}
    :host{--pad:20px;--u:1px;--card-h:132px;position:fixed;inset:0;height:auto;max-height:none;overflow:hidden;overscroll-behavior:none;touch-action:none;display:flex;flex-direction:column}
    .strip,.page,.settings,.popup,.nav.open .links{touch-action:pan-y}
    .links .rl{display:contents}   /* phone menu: the rooms are a plain list again */
    .links .ovf{display:none}
    .nav{top:calc(20px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));display:grid;grid-template-columns:minmax(0,1fr) max-content;height:46px;grid-column-gap:10px;animation:none}   /* hidden links and time take no column, so the pills end at the right padding */
    .nav > span:empty{display:none}
    .nav .links + *{margin-left:0}
    .nav.open .links .sep,.nav.open .links a.search{display:none}
    .logo{font-size:17px;flex:1;min-width:0}
    @media (max-width:400px){.logo .bt{display:none}}   /* small phones: the pills need the room, the home mark stays */
    /* compact glass pills: count and status dot sit inside the pill, like on desktop (no badges on top) */
    .people.pill{justify-self:end;min-width:44px;padding:0 13px 0 12px;justify-content:center;gap:6px}
    .people.pill .pc{font-size:13px}
    .people.pill .pc small{display:none}
    .time{display:none}
    .alarm.pill{min-width:44px;padding:0 13px 0 12px;justify-content:center;gap:7px}
    .alarm.pill .al{display:none}
    .alarm.pill i{width:7px;height:7px}
    .links{display:none}
    /* ===== bottom bar: glass pill (home · rooms · more) + detached search; the room sheet opens above it ===== */
    .bnav{position:fixed;left:var(--pad);right:var(--pad);bottom:calc(10px + var(--sb));z-index:41;display:flex;gap:8px;align-items:flex-end;animation:upT .5s var(--ease) both}
    :host(.in-card) .bnav{position:absolute}
    .btabs{flex:1;min-width:0;display:flex;align-items:center;gap:2px;height:54px;padding:4px}
    /* icon tabs; only the active one slides open to icon + name (nav option 1 + 3) */
    .btabs a{flex:1;min-width:36px;display:flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0;border-radius:999px;color:var(--fg-2);font-size:14px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background .2s,color .2s}
    .btabs a span{display:none;overflow:hidden;text-overflow:ellipsis}
    .nav.open .links a.home{gap:10px}
    .nav.open .links a.home img.ico{width:18px;height:18px}
    .btabs a.active{flex:3;padding:0 10px;background:var(--hc-accent-soft);color:var(--hc-ink);font-weight:700}
    .btabs a.active span{display:inline}
    .btabs a img.ico{width:20px;height:20px;flex:none;opacity:.9}
    .btabs a ha-icon{--mdc-icon-size:21px;width:21px;height:21px;opacity:.9;flex:none}
    .btabs a.active ha-icon{opacity:1}
    .btabs .sep{width:1px;height:20px;background:var(--line);margin:0 2px;flex:none}
    .bnav .sbtn{display:grid;width:54px;height:54px}
    .bnav .sbtn img{width:20px;height:20px}
    .bnav .sbtn.on img{width:16px;height:16px}
    /* search: the pill becomes the field, results stack above it (close = the detached button) */
    .bnav .searchbar{flex:1;min-width:0;display:flex;flex-direction:column-reverse}
    .bnav .sinput{height:54px;padding-left:18px}
    .bnav .sinput input{font-size:16px}
    .bnav .sinput button{display:none}
    .bnav .sres{margin:0 0 8px;max-height:min(50vh,420px)}
    /* room sheet (the desktop room pill, restyled) sits above the bar */
    .nav.open .links{display:flex;flex-direction:column;align-items:stretch;gap:2px;position:fixed;top:auto;left:var(--pad);right:var(--pad);bottom:calc(78px + var(--sb));transform:none;max-width:none;width:auto;height:auto;max-height:55vh;padding:6px;border-radius:var(--r);background:var(--hc-fill-5);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);border:1px solid var(--line);box-shadow:0 14px 34px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)));z-index:40;overflow:auto;animation:upT .2s var(--ease) both}
    .nav.open .links a{height:44px;font-size:16px;padding:0 12px;border-radius:var(--r-sm);justify-content:flex-start}
    .nav.open .links a.active{background:var(--hc-fill-5)}
    .nav.open .links a.more{display:none}
    .nav.open .links.floors{position:fixed;overflow:auto;background:var(--hc-fill-5);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.2);border:1px solid var(--line);box-shadow:0 14px 34px rgba(var(--hc-shadow-rgb),calc(.25 * var(--hc-shadow-k)))}
    .nav.open .links.floors::before{display:none}
    .nav.open .links .fl{flex-direction:column;align-items:stretch}
    .nav.open .links .fl>a{justify-content:space-between;gap:10px}
    .nav.open .links .fl>a small{margin-left:auto;opacity:.5}
    .nav.open .links .fl>a ha-icon{margin:0;opacity:.6;flex:none}
    .nav.open .links .dd{position:static;transform:none;min-width:0;margin:0 0 6px 14px;padding:0 0 0 10px;border:0;border-left:1px solid var(--line);border-radius:0;background:none;box-shadow:none;animation:none;backdrop-filter:none;-webkit-backdrop-filter:none}
    .nav.open .links .dd a{height:40px;font-size:15px;font-weight:600;padding:0 10px;color:var(--fg-2)}
    .nav.open .links .dd a.active{color:var(--hc-ink);background:var(--hc-fill-5)}
    .nav.open .links.expanded .fl>a{cursor:default;font-size:13px;letter-spacing:1px;text-transform:uppercase;opacity:.6;height:34px;background:none}
    .nav.open .links.expanded .fl>a small{display:none}
    .nav.open .links.expanded .dd{padding-left:0}
    .title{position:static;transform:none;flex:none;padding:calc(88px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px))) var(--pad) 18px;display:block}
    .title .temp{font-size:11px;letter-spacing:1.4px;gap:6px}
    .title h1{font-size:clamp(40px,11vw,64px);letter-spacing:-2px;margin:2px 0 0 -.03em}
    .title .sub{font-size:15px}
    .ticker{height:32px;font-size:11px;letter-spacing:1.3px;max-width:none;margin-top:2px;container-type:inline-size}
    .ticker div{align-items:center;line-height:1.4;white-space:normal}
    .ticker div span{min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
    .ticker .tk{height:auto}
    .ticker .tt{flex:none;max-width:45cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .wx{display:none;text-align:left;align-items:center;gap:14px;padding:0;margin-top:16px}
    .wx.wxm{display:flex}
    .card.hassub{padding-right:var(--cp)}
    .card .subc{display:none}
    .card .lbl.mob{display:flex}
    .card.climate{--bt:26px;--rw:34px;padding-right:calc(var(--rw) + var(--cp) + 10px);padding-bottom:var(--cp)}
    .card.climate .c{right:calc(var(--rw) + var(--cp) + 8px)}
    .card.climate .rail button{display:none}
    .card.climate .rail b{font-size:9px}
    .pills{gap:6px;margin-top:10px}
    .pills button{height:32px;font-size:12px;padding:0 12px 0 9px}
    .card.climate .ctl.row button.mode ha-icon{--mdc-icon-size:15px}
    .card.climate .seg{margin-right:2px}
    .wx .big{justify-content:flex-start;gap:4px}
    .wx .big img.ico,.wx .big ha-icon{width:36px;height:36px;--mdc-icon-size:36px;margin-top:0}
    .wx .big .wxe{font-size:32px;margin-top:2px}
    .wx .big .wxi{width:36px;height:36px;margin-top:0}
    .card .i .wxe{font-size:26px;line-height:30px}
    .wx .t{font-size:40px;letter-spacing:-2px}
    .wx .t sup{font-size:16px;line-height:1.4}
    .wx .cnd{margin:0}
    .wx .hl{margin-top:2px}
    .strip{position:static;pointer-events:auto;flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:grid;grid-template-columns:1fr 1fr;align-content:start;gap:var(--card-gap);padding:4px var(--pad) calc(106px + var(--sb));scroll-snap-type:none;scrollbar-width:none}
    .strip::after{display:none}
    .etools{position:static;padding:8px var(--pad) 6px;flex:none}
    .etools button{height:34px;padding:0 14px 0 10px;font-size:10px}
    .etools .pgset{flex:none;width:34px;padding:0;justify-content:center}
    @media (max-width:380px){ .etools{gap:5px} .etools button:not(.pgset){padding:0 11px 0 8px;gap:5px;letter-spacing:.3px} }
    .popup .hgrid{grid-template-columns:1fr 1fr}
    .sfade{display:none}
    .card{--cp:14px;width:auto;height:var(--card-h);padding:var(--cp);grid-template-rows:max-content 1fr max-content max-content 1fr 24px}
    .card .i{width:26px;height:26px;margin-left:-2px}
    .card .i img.ico,.card .i ha-icon.own{width:26px;height:26px}
    .card .i ha-icon{--mdc-icon-size:30px;margin:-2px}
    .card .c{font-size:calc(9px * var(--hc-small-k,1));letter-spacing:1.2px;height:26px}
    .card .n{font-size:calc(14px * var(--hc-title-k,1))}
    .card .s{font-size:calc(11px * var(--hc-small-k,1));margin-top:2px}
    .card .s.big{font-size:calc(24px * var(--hc-value-k,1));letter-spacing:-1px}
    .card .lbl{font-size:calc(9px * var(--hc-small-k,1));letter-spacing:1.4px;height:24px}
    .card .lbl.steps{gap:3px;overflow:hidden}
    .card .lbl.steps button{height:24px;flex:1 1 0;min-width:0;padding:0 2px;font-size:9px;letter-spacing:0;text-align:center;overflow:hidden}   /* four steps fit next to the slider */
    .card .lbl.cols button{width:20px;height:20px}
    .card .lbl.bars{padding-top:6px}
    .card.plug .spk{display:none}
    .card.plug .meta{display:none}
    .card.plug.appl .lbl{right:calc(var(--cp) + 70px);height:30px}
    .card.plug.hasspk{padding-right:var(--cp)}
    .card.actions{padding-right:calc(var(--cp) + 40px)}
    .card .ctl{width:34px;grid-auto-rows:34px;gap:3px}
    .card .ctl button img{width:14px}
    .card .ctl button ha-icon{--mdc-icon-size:18px}
    .card .ctl.modes{display:none}
    .card.wide{padding-right:52px}
    .card.climate.climate-detail{grid-template-areas:"i c" ". ." "s s" "n n" ". ." "l l"}
    .card.climate:not(.climate-detail){
      grid-template-areas:"i c" "s s" "l l";
      grid-template-rows:26px max-content minmax(0,1fr);
      row-gap:3px;
    }
    .card.climate:not(.climate-detail) .n{display:none}
    .card.climate:not(.climate-detail) .lbl{height:auto;align-self:start}
    .card.climate.has-climate-modes{--bt:28px;padding-bottom:calc(var(--modes-height) + var(--cp))}
    .card.climate .ctl.row{bottom:8px}
    .card.climate .lbl{font-size:calc(9px * var(--hc-small-k,1));letter-spacing:1.4px;text-transform:uppercase;font-weight:600;margin-top:0}
    .card.climate .lbl .tg,.card.climate .lbl .tg+.dt,.card.climate .lbl .lng{display:none}
    .card.climate .lbl ha-icon{--mdc-icon-size:12px;margin-right:3px}
    .card .s.big{font-size:calc(22px * var(--hc-value-k,1))}
    .card .seg{padding:2px}
    .card .seg button{height:24px;padding:0 9px;font-size:9px}
    .card.media{
      grid-template-areas:"i c" "n n" "s s" "l l";
      grid-template-rows:max-content max-content max-content minmax(0,1fr);
      padding:var(--cp) var(--cp) 38px;
    }
    .card.media .n{display:block;white-space:nowrap;text-overflow:ellipsis}
    .card.media .prog{margin-top:4px}
    .card.appart .appi{display:none !important}
    .card.appart::before{left:0;box-shadow:none;background:rgba(var(--hc-pane-rgb),.35)}
    .card.art::before{left:0;box-shadow:none;background:rgba(var(--hc-pane-rgb),.5)}
    .card.media .ctl{left:var(--cp);right:var(--cp);bottom:8px;gap:4px}
    .card.media .ctl button{height:28px}
    .card .slider{height:6px}
    .card.vs{padding-right:calc(var(--cp) + 20px)}
    .card.vs .c{right:calc(var(--cp) + 20px)}
    .vslider{width:8px}
    .card .slider b{width:14px;height:14px;margin:-7px 0 0 -7px}
    .card.appl,.card.acts{padding-bottom:calc(var(--cp) + 30px + 6px)}
    .card.acts .ctl.row button{height:30px;padding:0 10px;font-size:10px}
    .card.appl .ctl.row button{height:30px;padding:0 10px;font-size:10px}
    .card.appl:not(.plug) .lbl{display:none}   /* phones: the stop / power row takes the bottom line */
    .card.list .s{gap:3px;margin-top:4px}
    .card.list .s span{font-size:calc(11px * var(--hc-small-k,1));gap:6px}
    .card.list .s span em{display:none}
    .card .ua{top:8px;right:8px;width:18px;height:18px}
    .card .ua ha-icon{--mdc-icon-size:13px}
    .card.pstrip{padding-bottom:62px}
    .card .socks{gap:4px}
    .card .socks button{height:44px}
    .card .socks button ha-icon{--mdc-icon-size:16px}
    .card .socks button small{display:none}
    .card.scenes .s{gap:4px;margin-top:4px}
    .card.scenes .s button{height:40px}
    .card.scenes .s button small{display:none}
    .card.group .gtiles button{height:40px}
    .card.group.tiles.lane{
      grid-template-areas:"i c" "n n" "s s" "l l";
      grid-template-rows:max-content max-content minmax(0,1fr) 28px;
      padding-bottom:8px;
    }
    .card.group.tiles.lane .n{display:block;white-space:nowrap;text-overflow:ellipsis}
    .card.group.tiles.lane .lbl{height:28px}
    .card.group.tiles.lane .lbl.steps button{height:28px}
    .card.group.lane .gtiles{margin:0}
    .card.group.lane .gtiles button{height:30px}
    .card.group .gtiles.sz-m button{height:46px}
    .card.group .gtiles.sz-l button{height:54px}
    .card.group.lane .gtiles.sz-m button,.card.group.lane .gtiles.sz-l button{height:30px}   /* with a lane below there is only room for the S height (#273) */
    .card.group.lane .gtiles button small{display:none}
    .card.group .gtiles:not(.sz-l) button small{display:none}   /* phones: names only on L tiles, the others are too narrow */
    .card.group .gtiles.sz-l button small{font-size:9px;letter-spacing:.4px}
    .card.group .glist{gap:3px;margin-top:4px}
    .card.group .glist div{font-size:11px}
    .card.group .lbl.track>span{margin-bottom:5px}
    .card.people .s span{width:36px;height:36px}
    .card.cam{padding-bottom:12px}
    .popup{width:calc(100% - 32px);min-width:0;max-height:85vh;padding:26px 24px 22px}
    .popup .pages{grid-template-columns:1fr}
    .popup .form .f,.popup.wide .form .f{grid-template-columns:1fr;gap:6px}
    .popup.wide{width:calc(100% - 32px);max-width:none}
    /* motion on a phone: a small pill above the bar (and above the floating player), tap = that room */
    .banner{left:50%;right:auto;bottom:calc(72px + var(--sb));box-sizing:border-box;max-width:calc(100% - 2 * var(--pad));height:30px;padding:0 13px 0 10px;border:1px solid var(--line);border-radius:999px;font-size:12px;line-height:1.2;font-weight:600;letter-spacing:0;text-transform:none;gap:6px;
      background:rgba(var(--hc-pane-rgb),.72);box-shadow:0 4px 14px rgba(var(--hc-shadow-rgb),calc(.16 * var(--hc-shadow-k)));opacity:0;visibility:hidden;transform:translate(-50%,8px);transition:opacity .3s var(--ease),transform .3s var(--ease),visibility 0s .3s}
    .banner.show{opacity:1;visibility:visible;transform:translate(-50%,0);transition:opacity .3s var(--ease),transform .3s var(--ease)}
    .banner.go{cursor:pointer}
    .banner.nobnav{bottom:calc(10px + var(--sb))}
    :host(.np) .banner{bottom:calc(146px + var(--sb))}
    :host(.np) .banner.nobnav{bottom:calc(82px + var(--sb))}
    .banner img.ico{width:15px;height:15px;flex:none}
    .banner span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .empty{position:static;padding:0 var(--pad) 40px}
    .page,.settings{position:static;flex:1;min-height:0;overflow:auto;padding-top:calc(88px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));padding-bottom:calc(90px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
  }
  @media (min-width:600px) and (max-width:900px){ .strip{grid-template-columns:1fr 1fr 1fr} .popup .pvc .card{width:min(100%, calc((100vw - 52px) / 3))} }
  @media (max-width:900px){ .strip:has(>.ecard){row-gap:34px;padding-top:30px} .ecard .ebadge{top:-28px;right:8px} }   /* small cards: the buttons sit above the card, not over its text */
  ${unsafeCSS(pageStyles)}
  ${unsafeCSS(extraStyles)}
  ${unsafeCSS(extra2Styles)}
  ${unsafeCSS(settingsStyles)}
  ${unsafeCSS(saverSettingsStyles)}
  ${unsafeCSS(festStyles)}
  ${unsafeCSS(landSettingsStyles)}
  ${unsafeCSS(planesCardStyles)}
  ${unsafeCSS(wasteCardStyles)}
  ${unsafeCSS(planesPopStyles)}
  ${unsafeCSS(planesDrawStyles)}
  ${unsafeCSS(topbarStyles)}
  ${unsafeCSS(iconPickerStyles)}
  ${unsafeCSS(featureStyles)}
  ${unsafeCSS(searchStyles)}
  ${unsafeCSS(extra3Styles)}
  ${unsafeCSS(nowPlayingStyles)}
  ${unsafeCSS(graphStyles)}
  ${unsafeCSS(calendarStyles)}
  ${unsafeCSS(wasteFieldStyles)}
  ${unsafeCSS(labStyles)}
  ${unsafeCSS(cards2Styles)}
  ${unsafeCSS(popup2Styles)}
  ${unsafeCSS(napStyles)}
  ${unsafeCSS(skyStyles)}
  ${unsafeCSS(saverStyles)}
  ${unsafeCSS(motionStyles)}
  ${unsafeCSS(mlibStyles)}
  ${unsafeCSS(muStyles)}
  ${unsafeCSS(phoStyles)}
  ${unsafeCSS(liveStyles)}
  ${unsafeCSS(weatherInfoStyles)}
  ${unsafeCSS(situationStyles)}
  ${unsafeCSS(dynStyles)}
  ${unsafeCSS(widgetStyles)}
  ${unsafeCSS(widgetSettingsStyles)}
  ${unsafeCSS(headerSettingsStyles)}
`;
// Classic theme (classic.js) and Nova light (novalight.js): themes on the tokens, after Nova
export const styles = unsafeCSS(nova.cssText + classicStyles + novaLightStyles + studioStyles + addStyles + photoPickStyles + setupStyles + updateStyles + unsavedStyles + themeStyles);   // studio.js: settings next to the page
