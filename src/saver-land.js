// The screensaver's landscape: a drawn scene (mountains, lake, dunes or city) under a sky that is worked out, not picked.
// The sun and moon stand where they really are for the home's location (astro.js), the moon in its real phase; the sky's
// colours follow the sun's height (night, blue hour, sunrise glow on the sun's side, day); the land is lit by that
// light (warm low sun, cold moonlight, a haze of sky colour on what is far away); and the weather lays over it:
// cloud cover (the weather entity's cloud_coverage, else its condition) greys the sky and hides sun, moon and stars,
// clouds drift with the wind, fog sits in the valleys, rain and snow fall, and lightning flashes.
import { html, svg, nothing } from "lit";
import { sky } from "./sky.js";
import { sunAt, moonAt, homeAt } from "./astro.js";
import { motionOn } from "./motion.js";
import { num } from "./util.js";

/* ---------- colour ---------- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const css = c => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, v)))).join(",")})`;
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const mul = (a, f) => a.map((v, i) => v * (Array.isArray(f) ? f[i] : f));
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

// the clear sky by the sun's height: [altitude, zenith, horizon]
const SKY = [   // literal: drawn scene, the sky's colours through the day
  [-18, "#03050c", "#080c1a"], [-12, "#060a18", "#111933"], [-7, "#0f1838", "#33355c"], [-3, "#1f2c5c", "#a2637a"],   // literal: drawn scene
  [0, "#2e4580", "#e98c66"], [4, "#3b62a5", "#f4b47c"], [10, "#4378bb", "#eed1a8"], [20, "#3d7bc2", "#c2daec"], [50, "#2c6bbf", "#aacfec"],   // literal: drawn scene
].map(([a, z, h]) => [a, rgb(z), rgb(h)]);   // literal: drawn scene
function clearSky(alt) {
  const i = SKY.findIndex(s => s[0] >= alt);
  if (i <= 0) { const s = SKY[i < 0 ? SKY.length - 1 : 0]; return [s[1], s[2]]; }
  const [a0, z0, h0] = SKY[i - 1], [a1, z1, h1] = SKY[i], k = (alt - a0) / (a1 - a0);
  return [mix(z0, z1, k), mix(h0, h1, k)];
}
const C = Object.fromEntries(Object.entries({   // literal: drawn scene
  sunHigh: "#fff8e6", sunLow: "#ffad66", glowHigh: "#fff1d0", glowLow: "#ff9a5c", moon: "#e9edf6", moonHi: "#fbfcff", moonLimb: "#c3cada", mare: "#aeb6c6", headlight: "#fff3c4", tail: "#ff3b30", warm: "#ffb38a", rose: "#d98aa0",   // literal: drawn scene
  cloud: "#f5f7fb", cloudBase: "#c3cad8", cloudNight: "#2a3350", star: "#ffffff", fog: "#cfd6df",   // literal: drawn scene
}).map(([k, v]) => [k, rgb(v)]));   // literal: drawn scene
// each scene: its layers in daylight, far to near, and where the true horizon sits
const SCENES = {   // literal: drawn scene
  mountains: { hz: 470, land: ["#7d8fa6", "#5d7b6b", "#4a7556", "#2e5a3a"] },   // literal: drawn scene
  lake: { hz: 540, land: ["#7b8ea3", "#58745f", "#3d5a44", "#2b4a33"] },   // literal: drawn scene
  dunes: { hz: 560, land: ["#d8a86f", "#cb9258", "#b87b45", "#9d6334"] },   // literal: drawn scene
  city: { hz: 600, land: ["#7a8090", "#5b6170", "#404553", "#23262e"] },   // literal: drawn scene
};
const HAZE = [.55, .32, .14, .05];
const TOWERS = [[80, 470, 90], [190, 420, 70], [280, 500, 110], [410, 380, 80], [510, 450, 120], [650, 330, 70], [740, 430, 100], [860, 400, 90], [970, 470, 130], [1120, 360, 80], [1220, 440, 110], [1350, 410, 90], [1460, 480, 140]];
const CARS = ["#b8433a", "#2f3d52", "#e6e8ec", "#7d858f", "#2f6fa6", "#d9b13b", "#1f2226"].map(rgb);   // literal: drawn scene, car colours
const RAINBOW = ["#ff5f5f", "#ffa94d", "#ffe066", "#69db7c", "#4dabf7", "#748ffc", "#b197fc"];   // literal: drawn scene
/** the moon's dark seas, as parts of its radius: [x, y, rx, ry] */
const MARIA = [[-.3, -.32, .26, .17, -20], [-.05, -.42, .12, .08, 10], [.2, -.34, .16, .11, 30], [.32, .02, .14, .26, -10], [.08, .18, .12, .09, 40], [-.12, .32, .16, .1, -25], [-.48, .06, .09, .13, 15], [-.3, -.06, .08, .06, 0]];

/* ---------- weather ---------- */
const COVER = { sunny: .05, "clear-night": .05, partlycloudy: .45, cloudy: .9, fog: .75, rainy: .92, pouring: 1, lightning: .9, "lightning-rainy": .95, snowy: .92, "snowy-rainy": .95, hail: .95, windy: .3, "windy-variant": .6, exceptional: .6 };
/** what the weather does to the scene: cover 0–1, fog, wind (km/h) and which way the clouds go (1 = to the right) */
function weatherOf(p, cond) {
  const a = (cond === undefined ? p.home?.weather?.attributes : null) || {}, c = cond ?? p.home?.weather?.state;
  const cc = num(a.cloud_coverage), wind = num(a.wind_speed) ?? 12, bearing = num(a.wind_bearing) ?? 250;
  const cover = cc != null ? clamp(cc / 100) * .9 + (/rain|pour|snow|hail|lightning/.test(c || "") ? .1 : 0) : COVER[c] ?? .3;
  return { cond: c, cover: clamp(cover), fog: c === "fog", flash: /lightning/.test(c || ""), wind, dir: Math.sin(((bearing + 180) % 360) * Math.PI / 180) >= 0 ? -1 : 1 };
}

/* ---------- placing sun and moon ---------- */
const W = 1600, PX_DEG = 6.5, PX_ALT = 9, TOP = 70;
/** a body on screen: looking south (north on the southern half of the earth), east on the left; 0° on the skyline,
 *  higher up squeezed toward the top so a low winter sun clears the hills and a summer noon sun stays on screen */
const onScreen = (b, lat, hz) => { const facing = lat >= 0 ? 180 : 0, dx = ((b.az - facing + 540) % 360) - 180;
  return { x: W / 2 + (lat >= 0 ? dx : -dx) * PX_DEG, y: b.alt > 0 ? hz - (hz - TOP) * (1 - Math.exp(-b.alt / 18)) : hz - b.alt * PX_ALT }; };
const hash = s => { let h = 2166136261; for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
const rnd = s => hash(s) / 4294967296;

/** the moon's lit shape: the bright edge faces the sun; `lit` 0 new … 1 full */
function moonShape(r, lit) {
  const k = 2 * lit - 1, rx = Math.abs(k) * r;
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${k > 0 ? 1 : 0} 0 ${-r}Z`;
}

/** everything about the scene at a moment: light, colours, where sun and moon are */
export function landState(p, at, cond) {
  const [lat, lng] = homeAt(p), sun = sunAt(at, lat, lng), moon = moonAt(at, lat, lng), wx = weatherOf(p, cond);
  return { at, lat, sun, moon, wx };
}

/** the drawn landscape for `scene` at `at` (a Date), with `cond` to try a weather condition (else the live weather) */
export function landScene(p, sceneName, { at = new Date(), cond, weather = true, id = "sv" } = {}) {
  const S = SCENES[sceneName] || SCENES.mountains, scene = SCENES[sceneName] ? sceneName : "mountains";
  const { lat, sun, moon, wx: w0 } = landState(p, at, cond), wx = weather ? w0 : { ...w0, cover: .05, fog: false, flash: false };
  const alt = sun.alt, cover = wx.cover, moving = motionOn() && !p.config.perfMode;
  const day = smooth(-7, 12, alt), golden = clamp(1 - Math.abs(alt - 2) / 9) * (1 - cover * .8), dark = 1 - day;
  const moonUp = smooth(-1, 3, moon.alt), moonLight = moonUp * moon.lit * dark;

  // the sky: clear colours, greyed by cloud cover (an overcast sky is flat and as bright as the day allows)
  let [zen, hor] = clearSky(alt);
  const grey = mul([1, 1.03, 1.08], 14 + 175 * day * (1 - cover * .3));
  zen = mix(zen, grey, cover * .85); hor = mix(hor, mul(grey, 1.08), cover * .7);
  const sp = onScreen(sun, lat, S.hz), mp = onScreen(moon, lat, S.hz);
  const glow = clamp(alt > 25 ? .35 : smooth(-11, -1, alt) * .85) * (1 - cover * .9);
  const glowCol = mix(C.glowLow, C.glowHigh, smooth(2, 25, alt)), sunCol = css(mix(C.sunLow, C.sunHigh, smooth(0, 20, alt)));
  const stars = smooth(-5, -13, alt) * (1 - cover);

  // the light on the land: daylight, warm when low, a little blue moonlight at night, dimmer under clouds
  const light = (.2 + .8 * day) * (1 - cover * .3) + moonLight * .28;   // never pitch black: the hills stay a shade lighter than the night sky
  const tint = mix(mix([1, 1, 1], [1.18, .96, .74], golden * .55), [.78, .9, 1.25], dark * .7);
  const haze = HAZE.map(h => clamp(h + (wx.fog ? .35 : 0) + cover * .08));
  const snowK = weather && /snow|hail/.test(wx.cond || "") ? .6 : 0, snowCol = mul([236, 241, 248], light);   // snow lies on the land while it snows
  const landA = S.land.map((c, i) => mix(mix(mul(mul(rgb(c), light), tint), snowCol, snowK * [.45, .65, .8, .85][i]), hor, haze[i])), land = landA.map(css);   // literal: drawn scene

  // clouds: more of them with more cover, lit by the sun (pink and orange when it is low), dark at night
  const cTop = mix(mix(C.cloudNight, C.cloud, smooth(-8, 6, alt) * (1 - cover * .25)), C.warm, golden * .6);
  const cBase = mix(mix(mul(C.cloudNight, .8), C.cloudBase, smooth(-8, 6, alt) * (1 - cover * .45)), C.rose, golden * .45);
  const nClouds = Math.round(Math.max(0, cover - .12) * 15), drift = Math.round(clamp(2600 / (wx.wind + 6), 50, 400));
  const clouds = [...Array(nClouds)].map((_, i) => {
    const y = 70 + rnd("cy" + i) * (S.hz - 280), s = .6 + rnd("cs" + i) * .9, n = 4 + (hash("cn" + i) % 3);
    const puffs = [...Array(n)].map((__, k) => svg`<ellipse cx=${(k - n / 2) * 70 * s + rnd(`px${i}${k}`) * 30} cy=${-Math.sin((k + .5) / n * Math.PI) * 38 * s} rx=${(70 + rnd(`pr${i}${k}`) * 50) * s} ry=${(38 + rnd(`py${i}${k}`) * 22) * s}></ellipse>`);
    return svg`<g class="svcloud" style=${`--x:${rnd("cx" + i) * W}px;--y:${y}px;animation-duration:${drift * (.8 + rnd("cd" + i) * .5)}s;animation-delay:-${rnd("ct" + i) * drift}s;animation-direction:${wx.dir > 0 ? "normal" : "reverse"};opacity:${.75 + cover * .25}`}>${puffs}</g>`;
  });

  // what moves besides the clouds: trees in the wind, birds on a fine day, shooting stars, boats, traffic, planes
  const c0 = wx.cond || "", fair = cover < .7 && !/rain|pour|snow|hail|lightning/.test(c0), sway = clamp(wx.wind / 12, .6, 4.5);
  const treeCol = css(mul(landA[3], .72)), birdCol = css(mix(mul(zen, .35), [30, 34, 44], .5));
  const pine = (x, y, s, i) => svg`<g transform=${`translate(${x} ${y}) scale(${s})`}><path class="svsway" style=${`--sw:${sway * (.7 + rnd("ts" + i) * .6)};--sd:${3.5 + rnd("td" + i) * 2.5}s;animation-delay:-${rnd("tl" + i) * 5}s;fill:${treeCol}`}
    d="M0 0 L-3 0 L-3 -8 L-19 -8 L-7 -30 L-15 -30 L-5 -52 L-11 -52 L0 -80 L11 -52 L5 -52 L15 -30 L7 -30 L19 -8 L3 -8 L3 0Z"></path></g>`;
  const birds = day > .6 && fair ? [0, 1].map(f => svg`<g class="svflock" style=${`--y:${120 + rnd("fy" + f) * (S.hz - 320)}px;animation-duration:${44 + f * 19}s;animation-delay:-${rnd("fd" + f) * 40}s`}>
      ${[[0, 0], [-26, 12], [-22, -14], [-50, 4], [-46, 26]].slice(0, 3 + f * 2).map(([dx, dy], i) => svg`<path class="svflap" transform=${`translate(${dx} ${dy})`} style=${`stroke:${birdCol};animation-delay:-${rnd(`fl${f}${i}`) * .5}s`} d="M-8 0Q-4 -5 0 0Q4 -5 8 0"></path>`)}</g>`) : nothing;
  const shooting = stars > .5 ? [0, 1].map(i => svg`<line class="svshoot" x1="0" y1="0" x2="110" y2="-44" style=${`--sx:${500 + rnd("ss" + i) * 1000}px;--sy:${60 + rnd("sy" + i) * 200}px;animation-duration:${19 + i * 13}s;animation-delay:-${rnd("sd" + i) * 20}s`}></line>`) : nothing;

  // a rainbow in a shower with the sun out, on the side away from the sun
  const bow = weather && c0 === "rainy" && alt > 3 && alt < 42 ? svg`<g style=${`opacity:${.3 * smooth(3, 8, alt)}`} fill="none" stroke-width="11">${RAINBOW.map((col, i) => svg`<circle cx=${W - sp.x} cy=${S.hz + 260 + alt * 7} r=${600 - i * 11} style=${`stroke:${col}`}></circle>`)}</g>` : nothing;

  const body = scene === "lake" ? (() => {
    // the water: a soft column under the sun or moon and short glints that come and go, a sailing boat on a fine day
    const glints = (x, col, op, key) => [...Array(16)].map((_, i) => { const y = 612 + i * 15 + rnd(key + "y" + i) * 8, w = 18 + (y - 600) * .35 * (.5 + rnd(key + "w" + i));
      return svg`<rect class="svshim" x=${x - w / 2 + (rnd(key + "x" + i) - .5) * (30 + (y - 600) * .5)} y=${y} width=${w} height="2.5" rx="1.2" style=${`fill:${col};--o:${op};animation-duration:${2.5 + rnd(key + "d" + i) * 3}s;animation-delay:-${rnd(key + "l" + i) * 4}s`}></rect>`; });
    const ripples = [...Array(22)].map((_, i) => { const y = 615 + rnd("ry" + i) * 160, w = 30 + (y - 600) * .6;
      return svg`<rect class="svshim" x=${rnd("rx" + i) * W} y=${y} width=${w} height="2" rx="1" style=${`fill:${css(mix(hor, [255, 255, 255], .35))};--o:${.18 + day * .2};animation-duration:${4 + rnd("rd" + i) * 4}s;animation-delay:-${rnd("rl" + i) * 6}s`}></rect>`; });
    return svg`
      <path d="M0 520 L200 400 L330 470 L470 360 L640 470 L780 410 L950 500 L1120 380 L1290 470 L1460 410 L1600 480 V620 H0z" style=${`fill:${land[0]}`}></path>
      <path d="M0 560 L260 480 L420 540 L620 470 L840 545 L1040 490 L1260 550 L1600 500 V620 H0z" style=${`fill:${land[1]}`}></path>
      <rect y="600" width="1600" height="300" fill="url(#${id}water)"></rect>
      ${ripples}
      ${sun.alt > 0 ? svg`<rect x=${sp.x - 60} y="604" width="120" height="240" fill="url(#${id}glint)" class="svcol" style=${`opacity:${(1 - cover) * .35}`}></rect>${glints(sp.x, sunCol, (1 - cover) * .9, "g")}` : nothing}
      ${moon.alt > 0 && dark > .5 ? svg`<rect x=${mp.x - 36} y="604" width="72" height="220" fill="url(#${id}mglint)" class="svcol" style=${`opacity:${moon.lit * (1 - cover) * .5}`}></rect>${glints(mp.x, css(C.moon), moon.lit * (1 - cover) * .8, "m")}` : nothing}
      ${day > .5 && fair && wx.wind < 45 ? svg`<g class="svboat" style=${`--y:${668}px;animation-duration:${clamp(5200 / (wx.wind + 8), 120, 420)}s;animation-delay:-${rnd("boat" + at.getDate()) * 300}s;animation-direction:${wx.dir > 0 ? "normal" : "reverse"}`}>
          <g class="svbob"><path d="M-36 0 L36 0 L26 12 L-26 12Z" style=${`fill:${css(mul(landA[3], .8))}`}></path><path d="M0 -2 V-66" style=${`stroke:${css(mul(landA[3], .8))};stroke-width:2`}></path>
          <path d="M3 -6 L3 -64 L36 -8Z" style=${`fill:${css(mul([246, 244, 238], light * 1.05))}`}></path><path d="M-3 -8 L-3 -50 L-26 -10Z" style=${`fill:${css(mul([226, 222, 214], light * 1.05))}`}></path></g></g>` : nothing}
      <path d="M0 780 C300 740 520 770 760 800 S1260 790 1600 760 V900 H0z" style=${`fill:${land[3]}`}></path>
      ${[[40, 790, 1.2], [95, 784, .9], [150, 790, 1.4], [1450, 790, 1.1], [1510, 784, 1.5], [1570, 780, 1]].map(([x, y, s], i) => pine(x, y, s, "l" + i))}`;
  })()
    : scene === "dunes" ? svg`
      <path d="M0 560 C220 500 420 520 620 560 S1040 520 1300 540 S1520 560 1600 550 V900 H0z" style=${`fill:${land[0]}`}></path>
      <path d="M0 640 C260 580 520 600 760 650 S1160 610 1600 640 V900 H0z" style=${`fill:${land[1]}`}></path>
      ${[[1210, 668, 1], [1290, 676, .75], [300, 640, .6]].map(([x, y, s], i) => palm(x, y, s, i, css(mul(landA[2], .62)), sway))}
      <path d="M0 730 C300 680 600 700 900 750 S1360 720 1600 740 V900 H0z" style=${`fill:${land[2]}`}></path>
      ${wx.wind > 14 || /windy/.test(c0) ? [...Array(10)].map((_, i) => svg`<rect class="svsand" y=${640 + rnd("sy" + i) * 160} width=${120 + rnd("sw" + i) * 200} height="1.6" rx=".8" style=${`fill:${css(mix(landA[0], [255, 240, 210], .4))};animation-duration:${3 + rnd("sd" + i) * 3}s;animation-delay:-${rnd("sl" + i) * 8}s;animation-direction:${wx.dir > 0 ? "normal" : "reverse"}`}></rect>`) : nothing}
      <path d="M-40 900 C200 800 420 790 700 840 S1300 820 1640 900z" style=${`fill:${land[3]}`}></path>`
    : scene === "city" ? (() => {
      // windows that come on and go off through the evening, warning lights on the tall towers, traffic, a plane at night
      const h = at.getHours(), share = dark * (h >= 17 || h < 1 ? .5 : h < 6 ? .07 : .22), win = smooth(.05, .5, dark);
      const rush = h >= 7 && h <= 9 || h >= 16 && h <= 19 ? 1 : h < 6 ? .25 : .6, cars = Math.round(3 + 9 * rush);
      return svg`
      <path d="M0 600 C300 560 600 580 900 600 S1400 580 1600 590 V900 H0z" style=${`fill:${land[0]}`}></path>
      ${TOWERS.map(([x, y, wd], b) => svg`
        <rect x=${x} y=${y} width=${wd} height=${900 - y} style=${`fill:${land[b % 2 ? 2 : 1]}`}></rect>
        ${y < 400 ? svg`<path d=${`M${x + wd / 2} ${y} V${y - 46}`} style=${`stroke:${land[2]};stroke-width:3`}></path><circle class="svblink" cx=${x + wd / 2} cy=${y - 48} r="4.5" style=${`animation-delay:-${b * .37}s;--o:${.35 + dark * .65}`}></circle>` : nothing}
        ${win > .02 ? [...Array(Math.floor((900 - y - 40) / 34))].flatMap((_, r) => [...Array(Math.floor((wd - 20) / 22))].map((__, k) => { const v = rnd(`w${x}.${r}.${k}`), lit = v < share, flick = rnd(`f${x}.${r}.${k}`);
          return lit || flick < .05 ? svg`<rect x=${x + 12 + k * 22} y=${y + 16 + r * 34} width="10" height="14" class=${lit ? flick < .18 ? "svwin svoff" : "svwin" : "svwin svon"} style=${`opacity:${(.45 + rnd(`o${x}${r}${k}`) * .5) * win};animation-duration:${40 + flick * 160}s;animation-delay:-${rnd(`d${x}${r}${k}`) * 120}s`}></rect>` : nothing; })) : nothing}`)}
      <rect y="820" width="1600" height="80" style=${`fill:${land[3]}`}></rect>
      ${[...Array(cars)].map((_, i) => { const right = i % 2 === 0, col = css(mul(CARS[hash("cc" + i) % CARS.length], light * 1.1)), lights = .25 + dark * .75;
        return svg`<g class="svcar" style=${`--y:${right ? 846 : 870}px;animation-duration:${9 + rnd("cv" + i) * 7}s;animation-delay:-${rnd("cl" + i) * 16}s;animation-direction:${right ? "normal" : "reverse"}`}>
          <rect x="-24" y="-9" width="48" height="15" rx="6" style=${`fill:${col}`}></rect><rect x="-13" y="-16" width="26" height="9" rx="4" style=${`fill:${col}`}></rect>
          <circle cx=${right ? 23 : -23} cy="-2" r="3.2" style=${`fill:${css(C.headlight)};opacity:${lights}`}></circle>
          ${dark > .4 ? svg`<path d=${right ? "M25 -2 L120 -14 L120 10Z" : "M-25 -2 L-120 -14 L-120 10Z"} class="svcol" style=${`fill:${css(C.headlight)};opacity:${dark * .1}`}></path>` : nothing}
          <circle cx=${right ? -23 : 23} cy="-2" r="2.6" style=${`fill:${css(C.tail)};opacity:${lights}`}></circle></g>`; })}
      ${dark > .5 ? svg`<g class="svplane" style=${`--y:${110 + rnd("py" + at.getHours()) * 120}px;animation-duration:110s;animation-delay:-${rnd("pd") * 100}s`}><circle r="2.4" style="fill:#fff"></circle><circle class="svblink" cx="-6" r="2.2" style="--o:1"></circle></g>` : nothing}`;   // literal: plane light
    })()
    : svg`
      <path d="M0 470 L140 360 L250 430 L390 300 L520 420 L640 340 L780 450 L900 330 L1040 420 L1160 350 L1300 440 L1440 360 L1600 430 V900 H0z" style=${`fill:${land[0]}`}></path>
      <path d="M390 300 L435 342 L419 337 L405 351 L391 337 L375 353 L351 336z M900 330 L944 359 L928 356 L913 369 L899 356 L882 370 L863 358z" style=${`fill:${css(mix(mul([240, 244, 250], light), hor, haze[0]))}`}></path>
      <path d="M0 540 L180 450 L330 520 L470 430 L640 530 L820 440 L980 520 L1120 460 L1300 530 L1450 470 L1600 520 V900 H0z" style=${`fill:${land[1]}`}></path>
      ${alt > -6 && alt < 9 && cover < .85 && !wx.fog ? [0, 1].map(i => svg`<ellipse class="svmist" cx=${420 + i * 760} cy=${600 + i * 20} rx="520" ry="34" style=${`fill:${css(mix(C.fog, hor, .4))};opacity:${.3 * (1 - Math.abs(alt - 1.5) / 7.5)};animation-delay:-${i * 14}s`}></ellipse>`) : nothing}
      <path d="M0 640 C220 600 420 620 640 650 S1060 670 1600 620 V900 H0z" style=${`fill:${land[2]}`}></path>
      <path d="M0 730 C260 710 520 730 780 750 S1300 760 1600 730 V900 H0z" style=${`fill:${land[3]}`}></path>
      ${[[50, 735, 1.3], [105, 730, 1], [165, 738, 1.6], [230, 733, .9], [1250, 762, 1.2], [1310, 758, 1.6], [1380, 752, 1.1], [1450, 748, 1.4], [1530, 741, 1.8]].map(([x, y, s], i) => pine(x, y, s, "m" + i))}`;

  // the moon: one disc with soft shading and its dark seas, cut to its phase with a soft edge; a faint glow around it
  const moonVis = moonUp * (.35 + .65 * dark) * (1 - cover * .9);
  const tilt = Math.atan2(sp.y - mp.y, sp.x - mp.x) * 180 / Math.PI, R = 36;
  const skyAtMoon = mix(zen, hor, clamp(mp.y / (S.hz + 80))), earthshine = (1 - moon.lit) * dark;   // the dark part: a breath lighter than the sky right there, mostly at a crescent
  return html`<div class=${moving ? "svland" : "svland still"}>
    <svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id=${id + "sky"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${css(zen)}></stop><stop offset=${(S.hz + 80) / 900} stop-color=${css(hor)}></stop></linearGradient>
        <radialGradient id=${id + "glow"}><stop offset="0" stop-color=${css(glowCol)} stop-opacity=${glow}></stop><stop offset=".45" stop-color=${css(glowCol)} stop-opacity=${glow * .35}></stop><stop offset="1" stop-color=${css(glowCol)} stop-opacity="0"></stop></radialGradient>
        <linearGradient id=${id + "cl"} x1="0" y1="0" x2="0" y2="1"><stop offset=".2" stop-color=${css(cTop)}></stop><stop offset="1" stop-color=${css(cBase)}></stop></linearGradient>
        <linearGradient id=${id + "water"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${css(mix(hor, mul(hor, .8), .5))}></stop><stop offset="1" stop-color=${css(mul(zen, .7))}></stop></linearGradient>
        <linearGradient id=${id + "glint"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${sunCol} stop-opacity=".8"></stop><stop offset="1" stop-color=${sunCol} stop-opacity="0"></stop></linearGradient>
        <linearGradient id=${id + "mglint"} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${css(C.moon)} stop-opacity=".55"></stop><stop offset="1" stop-color=${css(C.moon)} stop-opacity="0"></stop></linearGradient>
        <radialGradient id=${id + "mf"} cx=".42" cy=".38" r=".7"><stop offset="0" stop-color=${css(C.moonHi)}></stop><stop offset=".75" stop-color=${css(C.moon)}></stop><stop offset="1" stop-color=${css(C.moonLimb)}></stop></radialGradient>
        <radialGradient id=${id + "mh"}><stop offset=".25" stop-color=${css(C.moon)} stop-opacity=".22"></stop><stop offset="1" stop-color=${css(C.moon)} stop-opacity="0"></stop></radialGradient>
        <filter id=${id + "mb"} x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="1.4"></feGaussianBlur></filter>
        <filter id=${id + "mmb"} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.8"></feGaussianBlur></filter>
        <mask id=${id + "mm"} maskUnits="userSpaceOnUse" x="-50" y="-50" width="100" height="100"><path d=${moonShape(R, moon.lit)} transform=${`rotate(${tilt})`} style=${`fill:${css(C.moonHi)}`} filter=${`url(#${id}mb)`}></path></mask>
      </defs>
      <rect width="1600" height="900" fill="url(#${id}sky)"></rect>
      ${stars > .02 ? svg`<g style=${`opacity:${stars}`}>${[...Array(90)].map((_, i) => svg`<circle cx=${rnd("sx" + i) * W} cy=${rnd("sy" + i) * (S.hz - 120)} r=${.6 + rnd("sr" + i) * 1.4} class="svstar" style=${`fill:${css(C.star)};animation-delay:-${rnd("sd" + i) * 6}s`}></circle>`)}</g>` : nothing}
      ${shooting}
      ${glow > .01 ? svg`<ellipse cx=${clamp(sp.x, -300, 1900)} cy=${Math.min(sp.y, S.hz)} rx=${alt > 15 ? 520 : 900} ry=${alt > 15 ? 520 : 420} fill="url(#${id}glow)"></ellipse>` : nothing}
      ${moonVis > .02 ? svg`<g transform=${`translate(${mp.x} ${mp.y})`} style=${`opacity:${moonVis}`}>
          <circle r=${R * 4} fill="url(#${id}mh)" style=${`opacity:${(.15 + moon.lit * .85) * dark}`}></circle>
          <circle r=${R} style=${`fill:${css(mix(skyAtMoon, C.moon, .1))};opacity:${earthshine}`}></circle>
          <g mask="url(#${id}mm)"><circle r=${R} fill="url(#${id}mf)"></circle>
            <g filter=${`url(#${id}mmb)`} style=${`fill:${css(C.mare)};opacity:.42`}>${MARIA.map(([x, y, rx, ry, a]) => svg`<ellipse transform=${`rotate(${a} ${x * R} ${y * R})`} cx=${x * R} cy=${y * R} rx=${rx * R} ry=${ry * R}></ellipse>`)}</g></g></g>` : nothing}
      ${sun.alt > -2 ? svg`<g style=${`opacity:${1 - cover * .95}`}><circle class="svbreathe" cx=${sp.x} cy=${sp.y} r="120" style=${`fill:${sunCol};opacity:.14`}></circle><circle cx=${sp.x} cy=${sp.y} r="38" style=${`fill:${sunCol}`}></circle></g>` : nothing}
      ${bow}
      ${cover > .75 ? svg`<rect width="1600" height=${S.hz} style=${`fill:${css(cBase)};opacity:${(cover - .75) * 1.6}`}></rect>` : nothing}
      <g fill="url(#${id}cl)">${clouds}</g>
      ${birds}
      ${body}
      ${wx.fog ? svg`${[0, 1, 2].map(i => svg`<ellipse class="svmist" cx=${300 + i * 520} cy=${S.hz - 20 + i * 70} rx="620" ry="60" style=${`fill:${css(mix(C.fog, hor, .5))};opacity:${.5 * (.4 + day * .6)};animation-delay:-${i * 9}s`}></ellipse>`)}` : nothing}
    </svg>
    ${weather && wx.cond && /rain|pour|snow|hail|lightning/.test(wx.cond) ? html`<div class="pwx">${sky(p, wx.cond, "page", !moving)}</div>` : nothing}
    ${weather && wx.flash && moving ? html`<div class="svflash"></div>` : nothing}
  </div>`;
}

/** a palm: a bent trunk and fronds that move in the wind */
function palm(x, y, s, i, col, sway) {
  return svg`<g transform=${`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 C8 -50 4 -100 18 -150" style=${`fill:none;stroke:${col};stroke-width:9;stroke-linecap:round`}></path>
    <g class="svfrond" style=${`--sw:${sway * 1.6};--sd:${3 + i * .7}s;animation-delay:-${i * 1.3}s`}>${[-150, -115, -70, -30, 10, 45].map(a => svg`<path transform=${`translate(18 -150) rotate(${a})`} d="M0 0 Q40 -22 86 6 Q44 -6 0 0Z" style=${`fill:${col}`}></path>`)}</g></g>`;
}

export const landStyles = `
  .svland,.svland>svg{position:absolute;inset:0;width:100%;height:100%}
  .svland .svstar{animation:svtw 5s ease-in-out infinite}
  .svland .svwin{fill:var(--hc-heat)}
  .svland .svcol{filter:blur(16px)}
  .svland .svoff{animation:svoff linear infinite}
  .svland .svon{fill-opacity:0;animation:svon linear infinite}
  .svland .svblink{fill:var(--hc-alert);opacity:var(--o);animation:svblink 1.8s steps(1) infinite}
  .svland .svcloud{transform:translate(var(--x),var(--y));filter:blur(5px);animation:svdrift linear infinite}
  .svland .svmist{filter:blur(30px);animation:svmist 40s ease-in-out infinite alternate}
  .svland .svsway{transform-box:fill-box;transform-origin:50% 100%;animation:svsway var(--sd) ease-in-out infinite alternate}
  .svland .svfrond{transform-box:fill-box;transform-origin:50% 60%;animation:svsway var(--sd) ease-in-out infinite alternate}
  .svland .svflock{transform:translate(-200px,var(--y));animation:svfly linear infinite}
  .svland .svflap{fill:none;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transform-box:fill-box;transform-origin:50% 100%;animation:svflap .45s ease-in-out infinite alternate}
  .svland .svshoot{stroke:rgb(var(--sv));stroke-width:2;stroke-linecap:round;opacity:0;animation:svshoot linear infinite}
  .svland .svshim{opacity:var(--o);animation:svshim ease-in-out infinite alternate}
  .svland .svboat{transform:translate(-120px,var(--y));animation:svsail linear infinite}
  .svland .svbob{transform-box:fill-box;transform-origin:50% 100%;animation:svbob 3.4s ease-in-out infinite alternate}
  .svland .svsand{opacity:0;animation:svsand linear infinite}
  .svland .svcar{transform:translate(-80px,var(--y));animation:svcar linear infinite}
  .svland .svplane{transform:translate(-40px,var(--y));animation:svplane linear infinite}
  .svland .svbreathe{transform-box:fill-box;transform-origin:50% 50%;animation:svbreathe 7s ease-in-out infinite alternate}
  .svland .svflash{position:absolute;inset:0;background:rgb(var(--sv));opacity:0;pointer-events:none;animation:svflash 11s linear infinite}
  .svland.still svg *{animation:none}
  .svland.still :is(.svflock,.svshoot,.svboat,.svcar,.svplane,.svsand){display:none}
  @keyframes svtw{0%,100%{opacity:.35}50%{opacity:1}}
  @keyframes svmist{from{transform:translateX(-80px)}to{transform:translateX(80px)}}
  @keyframes svdrift{from{transform:translate(-700px,var(--y))}to{transform:translate(2300px,var(--y))}}
  @keyframes svflash{0%,88%,90%,93%,100%{opacity:0}89%{opacity:.35}91.5%{opacity:.5}}
  @keyframes svsway{from{transform:rotate(calc(var(--sw) * -1deg))}to{transform:rotate(calc(var(--sw) * 1deg))}}
  @keyframes svfly{0%{transform:translate(-200px,var(--y))}55%,100%{transform:translate(1850px,calc(var(--y) - 60px))}}
  @keyframes svflap{from{transform:scaleY(1)}to{transform:scaleY(-.35)}}
  @keyframes svshoot{0%,90%{opacity:0;transform:translate(var(--sx),var(--sy))}91%{opacity:1}96%,100%{opacity:0;transform:translate(calc(var(--sx) - 340px),calc(var(--sy) + 136px))}}
  @keyframes svshim{from{opacity:0}to{opacity:var(--o)}}
  @keyframes svsail{from{transform:translate(-120px,var(--y))}to{transform:translate(1720px,var(--y))}}
  @keyframes svbob{from{transform:rotate(-2.5deg) translateY(0)}to{transform:rotate(2.5deg) translateY(2px)}}
  @keyframes svsand{0%{opacity:0;transform:translateX(-400px)}20%{opacity:.35}80%{opacity:.35}100%{opacity:0;transform:translateX(1900px)}}
  @keyframes svcar{from{transform:translate(-80px,var(--y))}to{transform:translate(1680px,var(--y))}}
  @keyframes svplane{0%{transform:translate(-40px,var(--y))}70%,100%{transform:translate(1660px,calc(var(--y) - 40px))}}
  @keyframes svblink{0%{opacity:var(--o)}50%{opacity:.08}}
  @keyframes svoff{0%,70%{fill-opacity:1}72%,100%{fill-opacity:0}}
  @keyframes svon{0%,55%{fill-opacity:0}57%,90%{fill-opacity:1}92%,100%{fill-opacity:0}}
  @keyframes svbreathe{from{transform:scale(1)}to{transform:scale(1.12)}}
`;
