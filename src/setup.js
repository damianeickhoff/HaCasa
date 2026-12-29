// The setup on the first visit (and Settings → Backup and about → Setup assistant): language, look, rooms, background, start
// page and a few extras. It stands next to the page (a sheet on a phone), and every choice shows on the page right away:
// the panel applies the draft as a try-out (p._trial, see applyConfig) and nothing is stored until Done. What is tried and
// what is stored come from the same setupPatch().
import { html, nothing } from "lit";
import { t, locale, LANGUAGES } from "./i18n.js";
import { field, text, check, pills, select, ofDomains } from "./settings.js";
import { configuredAlarmId } from "./alarm.js";
import { profilesOn, isAdmin } from "./profiles.js";
import { themeChoice, builtIn, parseTheme } from "./themes.js";
import { SCENES, isLand, landId, landOf } from "./saver-land.js";
import { ABSTRACTS, GRADIENTS, isAbstract, abstractThumb } from "./abstract.js";
import { ROOM_PHOTO, HOME_PHOTO, pageBg, defaultList } from "./pagebg.js";
import { photoField } from "./photopick.js";
import { saverCfg } from "./saver.js";
import { deviceKind } from "./dynamic.js";
import { LIB_PAGES } from "./pages.js";
import { vpPhone } from "./util.js";

/** the settings of the house (the title, the energy sensors) are an admin's */
const house = () => !profilesOn() || isAdmin();

/** what the steps start with: what is stored, and else what the panel found by itself */
export function setupDefaults(p) {
  const c = p.config, h = c.home || {};
  return { language: c.language, title: p.userConfig?.title, theme: c.theme || "", themeMode: c.themeMode, themeCss: c.themeCss, themeKeep: c.themeKeep, set: {},   // set: what was touched; the rest is only shown
    rooms: p.rooms.map(r => r.id).filter(id => p.hass.areas?.[id]), navMode: c.navMode, roomImage: c.roomImage === ROOM_PHOTO ? undefined : c.roomImage, pageBg: c.pageBg, homeImage: c.homeImage, pages: {},
    home: { weather: p.home?.weather?.entity_id, climate: p.home?.climate?.entity_id, alarmPanel: configuredAlarmId(c), energy: { power: h.energy?.power, today: h.energy?.today } },
    player: !!h.nowPlaying?.on, bell: !!c.topbar?.notifications, assist: !!c.topbar?.assist, saver: saverHere(c), perf: !!c.perfMode, fest: !!(c.fest?.days || c.fest?.seasons) };
}
/** is the screensaver on for this kind of device? */
const saverHere = c => { const s = saverCfg(c || {}); return s.after > 0 && (!s.where.length || s.where.includes(deviceKind())); };
/** the draft as settings, on top of what is stored (u): what the panel found by itself is only stored once it was chosen
 *  here, so a new area or another thermostat keeps being found, and a setup that runs again changes nothing by itself */
export function setupPatch(u, d) {
  const h = u?.home || {}, sv = u?.saver || {}, fs = u?.fest || {}, on = v => v || undefined, was = d.set, from = (keys, o) => Object.fromEntries(keys.filter(k => was[k]).map(k => [k, o?.[k] || undefined]));
  const patch = { language: on(d.language), title: on(d.title), theme: on(d.theme), themeMode: on(d.themeMode), themeCss: d.themeCss, themeKeep: d.themeKeep,
    rooms: was.rooms ? (d.rooms.length ? d.rooms : undefined) : u?.rooms,
    navMode: on(d.navMode), roomImage: d.roomImage || undefined, pageBg: d.pageBg, homeImage: d.homeImage && d.homeImage !== HOME_PHOTO ? d.homeImage : undefined,
    perfMode: on(d.perf) };
  const home = { ...from(["weather", "climate"], d.home), ...(was.alarmPanel ? { alarmPanel: d.home.alarmPanel || null } : {}), ...(was.power || was.today ? { energy: { ...(h.energy || {}), ...from(["power", "today"], d.home.energy) } } : {}), ...(was.player ? { nowPlaying: { ...(h.nowPlaying || {}), on: on(d.player) } } : {}) };
  if (Object.keys(home).length) patch.home = { ...h, ...home };
  if (Object.keys(d.pages).length) patch.pages = { ...(u?.pages || {}), ...d.pages };
  if (was.bell || was.assist) patch.topbar = { ...(u?.topbar || {}), ...(was.bell ? { notifications: on(d.bell) } : {}), ...(was.assist ? { assist: on(d.assist) } : {}) };
  if (was.saver && d.saver !== saverHere(u)) {   // this kind of device joins or leaves; where: [] is every kind
    const sc = saverCfg(u || {}), me = deviceKind(), now = !sc.after ? [] : sc.where.length ? sc.where : ["phone", "tablet", "computer"], where = d.saver ? [...now, me] : now.filter(k => k !== me);
    patch.saver = { ...sv, after: where.length ? sc.after || 5 : 0, where };
  }
  if (was.fest) patch.fest = { ...fs, days: on(d.fest), seasons: on(d.fest) };
  return patch;
}

/** the kind of background the draft has: a photo per room, one photo, a live landscape, one of HaCasa's own, or (a setup
 *  that runs again) one that switches by itself, which this step leaves alone */
const kindOf = d => ["daynight", "time"].includes(d.pageBg?.bgMode) ? "keep" : isLand(d.roomImage) ? "land" : isAbstract(d.roomImage) ? "abs" : d.roomImage && !d.roomImage.includes("{slug}") ? "one" : d.bgTab === "one" ? "one" : "rooms";
/** a style as a small drawing: a page with three cards */
const tile = (p, on, cls, name, sub, pic, pick) => html`<button class=${on ? "wzt on" : "wzt"} aria-pressed=${on ? "true" : "false"} @click=${pick}><i class=${cls} style=${`background-image:url("${pic}")`}><u></u><u></u><u></u></i><b>${name}</b><small>${sub}</small></button>`;

export function setupPopup(p, pop) {
  const hass = p.hass, again = !!p.userConfig?.setupDone;
  if (pop.done) return donePopup(p);
  const d = pop.draft || setupDefaults(p), phone = vpPhone();
  const show = next => { p._trial = setupPatch(p.userConfig, next.draft); p.applyConfig(); p.openPopup(next); };
  const upd = patch => show({ ...pop, draft: { ...d, ...patch } });
  const touch = (k, patch) => upd({ ...patch, set: { ...d.set, [k]: true } });
  const updHome = (k, v) => touch(k, { home: { ...d.home, [k]: v } }), updEnergy = (k, v) => touch(k, { home: { ...d.home, energy: { ...(d.home.energy || {}), [k]: v } } });
  const goStep = step => { p.openPopup({ ...pop, draft: d, step }); requestAnimationFrame(() => p.shadowRoot?.querySelector(".wiz .wzb")?.scrollTo(0, 0)); };

  const welcome = () => html`<div class="sub">${t("In een paar stappen staat je dashboard klaar. Wat je kiest zie je meteen op de pagina, en later kun je alles nog aanpassen.")}</div><div class="form">
      ${field(t("Taal"), html`<select @change=${e => upd({ language: e.target.value || undefined })}><option value="" ?selected=${!d.language}>${t("automatisch (taal van Home Assistant)")}</option>${Object.entries(LANGUAGES).map(([k, l]) => html`<option value=${k} ?selected=${d.language === k}>${l}</option>`)}</select>`)}
      ${house() ? field(t("Titel"), text(d.title, v => upd({ title: v || undefined }), t("Thuis") + "."), t("linksboven in de navigatie")) : nothing}</div>
    ${again ? nothing : html`<label class="wzimp"><ha-icon icon="mdi:file-restore-outline"></ha-icon><span>${t("Al een dashboard op een andere Home Assistant?")}<small>${t("zet je instellingenbestand terug, dan ben je meteen klaar")}</small></span><input type="file" accept="application/json,.json" hidden @change=${e => { const f = e.target.files?.[0]; if (f) p.importSettings(f); }}></label>`}`;

  const look = () => {
    const cur = themeChoice(d), classic = d.theme === "classic", mode = d.themeMode || "", lit = mode === "light" ? " lit" : "", pic = abstractThumb(landId({ scene: "lake" }));
    const set = v => upd({ ...builtIn(d, v), themeMode: v === (d.theme || "") ? d.themeMode : undefined });
    return html`<div class="sub">${t("Kies een stijl en een kleurmodus. Je eigen kleuren, en thema's die anderen maakten, vind je later bij Instellingen → Weergave.")}</div>
      <div class="wzts">
        ${tile(p, cur === "", "wzn" + lit, "Nova", t("glas over de foto"), pic, () => set(""))}
        ${tile(p, cur === "classic", "wzc" + (mode === "dark" || (!mode || mode === "auto") && hass.themes?.darkMode ? "" : " lit"), "Classic", t("effen kaarten"), pic, () => set("classic"))}</div>
      ${d.themeCss ? html`<div class="note">${t("Je gebruikt nu {name}. Kies je hier een andere stijl, dan blijft dat thema bewaard bij Weergave.", { name: parseTheme(d.themeCss).meta.name || t("Mijn thema") })}</div>` : nothing}
      <div class="wzh">${t("Kleurmodus")}</div>
      ${classic ? pills([{ v: "", l: t("automatisch") }, { v: "light", l: t("licht") }, { v: "dark", l: t("donker") }, { v: "sun", l: t("met de zon") }], mode === "auto" ? "" : mode, "", v => upd({ themeMode: v }))
        : pills([{ v: "", l: t("donker") }, { v: "light", l: t("licht") }, { v: "auto", l: t("automatisch") }, { v: "sun", l: t("met de zon") }], mode === "dark" ? "" : mode, "", v => upd({ themeMode: v }))}
      <p class="wzx">${t("automatisch volgt de donkere modus van Home Assistant; met de zon is licht overdag en donker na zonsondergang")}</p>`;
  };

  const rooms = () => {
    const areas = Object.values(hass.areas || {}).sort((a, b) => a.name.localeCompare(b.name, locale())), all = d.rooms.length >= areas.length;
    const set = list => touch("rooms", { rooms: list });
    return html`<div class="sub">${t("Kies welke ruimtes een eigen pagina krijgen en in de balk bovenin staan. De volgorde pas je later aan bij Instellingen → Weergave → Bovenbalk.")}</div>
      ${!areas.length ? html`<div class="note">${t("Geen ruimtes gevonden. Maak eerst ruimtes aan in Home Assistant en wijs apparaten toe.")}</div>` : html`
      <div class="wzh"><span>${t("Kamers")}</span><button @click=${() => set(all ? [] : [...d.rooms, ...areas.map(a => a.area_id).filter(x => !d.rooms.includes(x))])}>${all ? t("Geen") : t("Alle")}</button></div>
      <div class="chips">${areas.map(a => { const on = d.rooms.includes(a.area_id); return html`<button class=${on ? "on" : ""} aria-pressed=${on ? "true" : "false"} @click=${() => set(on ? d.rooms.filter(x => x !== a.area_id) : [...d.rooms, a.area_id])}>${a.name}</button>`; })}</div>
      ${!d.rooms.length ? html`<div class="note">${t("Niets gekozen: dan krijgt elke ruimte met apparaten een pagina.")}</div>` : nothing}
      ${Object.keys(hass.floors || {}).length > 1 ? html`<div class="wzh">${t("In de balk")}</div>${pills([{ v: "", l: t("per kamer") }, { v: "floors", l: t("per verdieping") }], d.navMode || "", "", v => upd({ navMode: v }))}` : nothing}`}`;
  };

  const background = () => {
    const kind = kindOf(d), conf = { ...p.config, pages: { ...(p.userConfig?.pages || {}), ...d.pages }, homeImage: d.homeImage };
    const bare = () => { const { bgMode, imageNight, nightBy, times, ...rest } = d.pageBg || {}; return Object.keys(rest).length ? rest : undefined; };   // eslint-disable-line no-unused-vars
    const set = (image, tab) => upd({ roomImage: image, pageBg: bare(), bgTab: tab });
    const own = key => pageBg(conf, key).image, pick = (cur, fn) => { const back = { ...pop, draft: d }; p.openPopup({ type: "photopick", cur, back, pick: id => show({ ...back, draft: { ...d, ...fn(id) } }) }); };
    const setOwn = (key, image) => ({ ...(key === "home" && !image ? { homeImage: undefined } : {}), pages: { ...d.pages, [key]: { ...(conf.pages[key] || {}), bgMode: undefined, image } } });
    const list = [{ id: "home", name: t("Startpagina") }, ...d.rooms.map(id => p.rooms.find(r => r.id === id) || (a => a && { id, name: a.name, pic: a.picture })(hass.areas?.[id])).filter(Boolean)], kept = list.filter(r => own(r.id)).length;
    const found = r => { const b = p.pickBg(defaultList({ config: { ...p.config, roomImage: ROOM_PHOTO, pageBg: undefined }, bgEnv: p.bgEnv }, r.id === "home" ? null : r)); return !!b.url && p.bgOk(b.url); };
    const grid = items => html`<div class="wzg">${items.map(([id, name, on]) => html`<button class=${on ? "on" : ""} aria-pressed=${on ? "true" : "false"} title=${name} @click=${() => set(id)}><i style=${`background-image:url("${abstractThumb(id)}")`}></i><span>${name}</span></button>`)}</div>`;
    const tone = p.classList.contains("nlight") || (p.classList.contains("classic") && !p.classList.contains("cdark")) ? "light" : "dark", fit = [...ABSTRACTS(), ...GRADIENTS()].sort((a, b) => (b.tone === tone) - (a.tone === tone));   // the ones that go with the colour mode first
    const kinds = [["rooms", t("Foto per kamer"), "mdi:image-multiple-outline"], ["one", t("Eén foto"), "mdi:image-outline"], ["land", t("Landschap"), "mdi:image-filter-hdr-outline"], ["abs", t("Abstract"), "mdi:blur"]];
    const to = k => k === kind ? undefined : k === "land" ? set(landId()) : k === "abs" ? set("hacasa:" + fit[0].id) : set(undefined, k);
    return html`<div class="sub">${t("De achtergrond van je pagina's. Elke kamer kan later nog een eigen krijgen.")}</div>
      <div class="wzk">${kinds.map(([k, l, ic]) => html`<button class=${kind === k ? "on" : ""} aria-pressed=${kind === k ? "true" : "false"} @click=${() => to(k)}><ha-icon icon=${ic}></ha-icon>${l}</button>`)}</div>
      ${kind === "keep" ? html`<div class="note">${t("Je achtergrond wisselt nu vanzelf, met de dag en de nacht of per tijdstip. Kies je hier niets, dan blijft dat zo.")}</div>` : nothing}
      ${kind === "rooms" ? html`<p class="wzx">${t("Foto's van je eigen kamers staan het mooist. Een pagina zonder foto krijgt een rustig kleurverloop.")}</p>
        <div class="wzp">${list.map(r => { const v = own(r.id), auto = !v && (r.pic ? t("foto van de ruimte in Home Assistant") : found(r) ? t("uit je map met kamerfoto's") : "");
          return html`<div><b>${r.name}</b>${photoField(p, v, () => upd(setOwn(r.id, undefined)), auto || t("een kleurverloop"), () => pick(v, id => setOwn(r.id, id)), auto ? t("Foto gevonden") : t("Nog geen foto"))}</div>`; })}</div>` : nothing}
      ${kind === "one" ? html`<p class="wzx">${t("Dezelfde foto op elke pagina.")}</p>${photoField(p, d.roomImage, () => set(undefined, "one"), "", () => pick(d.roomImage, id => ({ roomImage: id, pageBg: bare(), bgTab: "one" })), t("Nog geen foto"))}` : nothing}
      ${kind === "land" ? html`<p class="wzx">${t("Een getekend landschap dat meeleeft: de zon, de maan en het weer zijn die van bij jou thuis.")}</p>${grid(Object.entries(SCENES()).map(([k, l]) => [landId({ ...landOf(d.roomImage), scene: k }), l, landOf(d.roomImage)?.scene === k]))}` : nothing}
      ${kind === "abs" ? html`<p class="wzx">${t("Rustige kleuren van HaCasa, sommige bewegen langzaam.")}</p>${grid(fit.map(a => ["hacasa:" + a.id, a.name, "hacasa:" + a.id === d.roomImage]))}` : nothing}
      ${kept && kind !== "rooms" ? html`<div class="note">${kept === 1 ? t("1 pagina heeft een eigen foto en houdt die.") : t("{n} pagina's hebben een eigen foto en houden die.", { n: kept })}</div>` : nothing}`;
  };

  const start = () => {
    const has = dom => ofDomains(hass, dom).length > 0, libs = LIB_PAGES().filter(l => l.ready(p)).map(l => l.name()), auto = { empty: t("automatisch") };
    return html`<div class="sub">${t("Dit heeft HaCasa gevonden voor je startpagina. Klopt er iets niet, kies dan de juiste.")}</div><div class="form">
      ${has("weather") ? field(t("Weer"), select(hass, "weather", d.home.weather, v => updHome("weather", v), auto)) : nothing}
      ${has("climate") ? field(t("Thermostaat"), select(hass, "climate", d.home.climate, v => updHome("climate", v), auto)) : nothing}
      ${hass.user?.is_admin && has("alarm_control_panel") ? field(t("Alarm"), select(hass, "alarm_control_panel", d.home.alarmPanel, v => updHome("alarmPanel", v), { ...auto, keepMissing: true })) : nothing}
      ${house() ? html`${field(t("Vermogen nu"), select(hass, "sensor", d.home.energy?.power, v => updEnergy("power", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "W" }), t("voor de energiekaart, in W"))}
      ${field(t("Verbruik vandaag"), select(hass, "sensor", d.home.energy?.today, v => updEnergy("today", v), { empty: t("geen"), filter: s => s.attributes.unit_of_measurement === "kWh" }), "kWh")}` : nothing}</div>
      ${libs.length ? html`<div class="note">${libs.length === 1 ? t("Ook gevonden: {list}. Die pagina staat er al voor je.", { list: libs[0] }) : t("Ook gevonden: {list}. Die pagina's staan er al voor je.", { list: libs.join(", ") })}</div>` : nothing}
      <p class="wzx">${t("Zonnepanelen, agenda's, afval en de rest stel je later in bij Instellingen → Verbindingen.")}</p>`;
  };

  const extras = () => {
    const kind = deviceKind(), kindName = { tablet: t("alleen op tablets"), computer: t("alleen op computers") }[kind];
    return html`<div class="sub">${t("Een paar dingen die standaard uit staan. Zet aan wat je wilt.")}</div><div class="form">
      ${kind !== "phone" ? field(t("Schermbeveiliging"), check(d.saver, v => touch("saver", { saver: v })), t("na 5 minuten de tijd, het weer en wie er thuis is; {kind}", { kind: kindName })) : nothing}
      ${field(t("Feestdagen en seizoenen"), check(d.fest, v => touch("fest", { fest: v })), t("versiering op bijzondere dagen, en wat er bij het seizoen past"))}
      ${kind !== "phone" ? field(t("Meldingen"), check(d.bell, v => touch("bell", { bell: v })), t("een bel bovenin met de meldingen van Home Assistant; op een telefoon staat die er altijd")) : nothing}
      ${hass.states && Object.keys(hass.services?.conversation || {}).length ? field(t("Assist"), check(d.assist, v => touch("assist", { assist: v })), t("een knop bovenin om met de assistent van Home Assistant te praten")) : nothing}
      ${ofDomains(hass, "media_player").length ? field(t("Zwevende mediaspeler"), check(d.player, v => touch("player", { player: v })), t("op telefoons: wat er speelt, boven de menubalk")) : nothing}
      ${field(t("Prestatiemodus"), check(d.perf, v => upd({ perf: v })), t("voor een trage wandtablet: geen live vervaging achter de kaarten, de foto staat stil"))}</div>`;
  };

  const steps = [[t("Welkom"), welcome], [t("Uiterlijk"), look], [t("Kamers"), rooms], [t("Achtergrond"), background], [t("Startpagina"), start], [t("Extra's"), extras]];
  const step = Math.min(pop.step || 0, steps.length - 1), last = step === steps.length - 1;
  return html`<div class="popup wiz" role="dialog" aria-label=${t("Installatie")}>
    <h2>${t("Installatie")} · ${step + 1}/${steps.length}${again ? html`<span class="hb"><button title=${t("Sluiten")} aria-label=${t("Sluiten")} @click=${() => { p.popup = null; }}><ha-icon icon="mdi:close"></ha-icon></button></span>` : nothing}</h2>
    <div class="wzs">${steps.map(([l], i) => html`<button class=${i === step ? "on" : i < step ? "was" : ""} title=${l} aria-label=${l} aria-current=${i === step ? "step" : "false"} @click=${() => goStep(i)}></button>`)}</div>
    <div class="wzb"><div class="big">${steps[step][0]}</div>${steps[step][1]()}</div>
    <div class="foot"><div class="modes n2">${step ? html`<button @click=${() => goStep(step - 1)}>${t("Terug")}</button>` : html`<button @click=${() => again ? (p.popup = null) : p.finishWizard(null)}>${again ? t("Annuleren") : t("Overslaan")}</button>`}
      <button class="on" @click=${() => last ? p.finishWizard(d) : goStep(step + 1)}>${last ? t("Klaar") : t("Volgende")}</button></div></div></div>`;
}

/** after the first setup: the three things worth knowing */
function donePopup(p) {
  const tips = [["mdi:gesture-tap-hold", t("Tik en houd vast"), t("een tik schakelt, vasthouden opent de details")], ["mdi:pencil-outline", t("Kaarten kiezen en schikken"), t("Meer → Startpagina bewerken, op elke pagina")],
    ["mdi:tune-variant", t("Alles aanpassen"), t("Meer → HaCasa instellingen, met een zoekveld")]];
  return html`<div class="popup wiz" role="dialog" aria-label=${t("Je dashboard staat klaar")}><h2>${t("Installatie")}</h2>
    <div class="wzb"><div class="big">${t("Je dashboard staat klaar")}</div><ul class="wzd">${tips.map(([ic, a, b]) => html`<li><ha-icon icon=${ic}></ha-icon><span>${a}<small>${b}</small></span></li>`)}</ul></div>
    <div class="foot"><div class="modes n1"><button class="on" @click=${() => { p.popup = null; }}>${t("Aan de slag")}</button></div></div></div>`;
}

export const setupStyles = `
  /* next to the page instead of over it, so every choice shows at once */
  .overlay.wzov{justify-content:flex-end}   /* it still catches taps: one on a card would put that card's popup in its place */
  .overlay.wzov{background:none}
  .overlay.wzov::before,:host(:is(.calm,.classic,.nlight)) .overlay.wzov::before{background:none;backdrop-filter:none;-webkit-backdrop-filter:none}
  .overlay.wzov .popup.wiz{display:flex;flex-direction:column;box-sizing:border-box;width:min(470px,calc(100vw - 32px));min-width:0;max-width:none;height:calc(100dvh - 40px);max-height:900px;margin-right:20px;padding:26px 0 0;overflow:hidden;background:rgba(var(--hc-pane-rgb),.5)}
  :host(.calm) .overlay.wzov .popup.wiz{background:rgba(var(--hc-pane-rgb),.94)}   /* no live blur: nearly solid */
  :host(.nlight) .overlay.wzov .popup.wiz{background:rgb(255 255 255 / .66)}   /* literal: white glass */
  :host(.calm.nlight) .overlay.wzov .popup.wiz{background:var(--hc-pane-solid)}
  :host(.classic) .overlay.wzov .popup.wiz{background:var(--k-card)}
  .popup.wiz>h2{margin:0 28px;flex:none}
  .popup.wiz .wzs{display:flex;gap:5px;margin:14px 28px 4px;flex:none}
  .popup.wiz .wzs button{all:unset;flex:1;height:20px;cursor:pointer;position:relative}
  .popup.wiz .wzs button::before{content:"";position:absolute;left:0;right:0;top:8px;height:4px;border-radius:999px;background:var(--hc-ink);opacity:.18;transition:opacity .2s}
  .popup.wiz .wzs .was::before{opacity:.5} .popup.wiz .wzs .on::before{opacity:1}
  .popup.wiz .wzs button:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:1px;border-radius:var(--hc-radius-sm)}
  .popup.wiz .wzb{flex:1;min-height:0;overflow:auto;padding:12px 28px 22px;scrollbar-width:none}
  .popup.wiz .big{margin-bottom:6px;font-size:32px;line-height:1.12}
  .popup.wiz .sub{margin-bottom:16px}
  .popup.wiz>.foot{position:relative;margin:0;padding:14px 28px 20px;flex:none}
  .popup.wiz .foot .modes{margin:0}
  .popup.wiz .form .f{grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
  .popup.wiz .form .f:has(>input[type=checkbox]){grid-template-columns:minmax(0,1fr) max-content}
  .popup.wiz .form .f select,.popup.wiz .form .f input[type=text]{width:100%;min-width:0;box-sizing:border-box;justify-self:stretch}
  .popup.wiz .form .f input[type=checkbox]{appearance:none;-webkit-appearance:none;margin:0;width:46px;height:27px;border-radius:999px;border:0;cursor:pointer;background:radial-gradient(circle 10px at 14px 50%,var(--hc-ink) 96%,transparent) no-repeat,var(--hc-fill-5);transition:background .15s}
  .popup.wiz .form .f input[type=checkbox]:checked{background:radial-gradient(circle 10px at 32px 50%,var(--hc-on-accent) 96%,transparent) no-repeat,var(--hc-accent)}
  .popup.wiz .form .f input[type=checkbox]:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  .popup.wiz .phf .phpick{border:0;background:var(--hc-fill-5);color:var(--hc-ink)} .popup.wiz .phf .phx{border:0;background:none;color:var(--hc-ink)}
  .popup.wiz .note{margin:14px 0 0;padding:11px 14px;border-radius:var(--hc-radius-lg);background:var(--hc-fill-2);font-size:13px;line-height:1.45}
  .popup.wiz .wzx{margin:10px 0 12px;font-size:13px;line-height:1.45;color:var(--fg-2)}
  .popup.wiz .wzh{display:flex;align-items:center;justify-content:space-between;margin:20px 0 9px;font-size:14px;font-weight:700}
  .popup.wiz .wzh button{all:unset;cursor:pointer;font-size:13px;font-weight:600;color:var(--fg-2);padding:6px 0 6px 16px}
  .popup.wiz .chips{margin-top:0}
  .popup.wiz .seg{display:flex;flex-wrap:wrap}
  .wzimp{display:flex;align-items:center;gap:14px;margin-top:16px;padding:13px 16px;border-radius:var(--hc-radius-xl);background:var(--hc-fill-2);cursor:pointer;font-size:14px;font-weight:600}
  .wzimp small,.wzd small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;color:var(--fg-2)}
  .wzimp ha-icon,.wzd ha-icon{--mdc-icon-size:22px;flex:none;opacity:.85}
  .wzts{display:grid;grid-template-columns:1fr 1fr;gap:12px}
  .wzt,.wzg button{all:unset;box-sizing:border-box;display:block;cursor:pointer;min-width:0}
  .wzt>i{display:flex;align-items:flex-end;gap:5px;height:124px;padding:10px;box-sizing:border-box;border-radius:var(--hc-radius-xl);background:center / cover;overflow:hidden;box-shadow:inset 0 0 0 1px var(--hc-line)}
  .wzt u{flex:1;height:44px;border-radius:5px;text-decoration:none}   /* literal: a drawing of a card */
  .wzt .wzn u{background:rgb(40 42 46 / .42);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .35);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px)}   /* literal: a drawing of Nova, whatever the theme is now */
  .wzt .wzn.lit u{background:rgb(255 255 255 / .55);box-shadow:inset 0 0 0 1px rgb(255 255 255 / .8)}   /* literal: idem */
  .wzt .wzc u{background:#1c1d1f;border-radius:9px}   /* literal: a drawing of Classic */
  .wzt .wzc.lit u{background:#fff}   /* literal: idem */
  .wzt b{display:block;margin-top:9px;font-size:15px} .wzt small{display:block;margin-top:1px;font-size:12.5px;color:var(--fg-2)}
  .wzt.on>i,.wzg .on i{box-shadow:0 0 0 2px var(--hc-pane-solid),0 0 0 4px var(--hc-ink)}
  .wzt:focus-visible>i,.wzg button:focus-visible i{outline:2px solid var(--hc-ui-accent);outline-offset:4px}
  .wzk{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
  .wzk button{all:unset;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;min-height:78px;padding:10px 4px;border-radius:var(--hc-radius-lg);background:var(--hc-fill-2);font-size:12.5px;font-weight:600;line-height:1.2;text-align:center;cursor:pointer}
  .wzk button.on{background:var(--hc-accent);color:var(--hc-on-accent)}
  .wzk button:focus-visible{outline:2px solid var(--hc-ui-accent);outline-offset:2px}
  .wzk ha-icon{--mdc-icon-size:22px}
  .wzg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px}
  .wzg i{display:block;aspect-ratio:16 / 10;border-radius:var(--hc-radius-lg);background:center / cover;box-shadow:inset 0 0 0 1px var(--hc-line)}
  .wzg span{display:block;margin-top:7px;font-size:12px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .wzp{display:flex;flex-direction:column;gap:14px} .wzp>div>b{display:block;margin:0 0 6px 2px;font-size:13px}
  .popup.wiz .wzd{list-style:none;margin:22px 0 0;padding:0;display:flex;flex-direction:column;gap:22px} .popup.wiz .wzd li{display:flex;align-items:center;gap:16px;margin:0;padding:0;min-height:0;border:0;background:none;font-size:15px;font-weight:600}
  @media (max-width:900px){
    .overlay.wzov{justify-content:center;align-items:flex-end}
    .overlay.wzov .popup.wiz{width:100%;max-width:none;height:min(640px,72dvh);max-height:none;margin:0;padding-top:20px;--popr:calc(var(--hc-radius-xl) + 6px) calc(var(--hc-radius-xl) + 6px) 0 0;border-radius:var(--popr)}
    .popup.wiz>h2{margin:0 20px} .popup.wiz .wzs{margin:10px 20px 2px} .popup.wiz .wzb{padding:10px 20px 18px}
    .popup.wiz>.foot{padding:12px 20px calc(14px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))}
    .wzt>i{height:92px}
    .popup.wiz .form .f:has(>input[type=checkbox]){grid-template-columns:minmax(0,1fr) max-content}
  }
`;
