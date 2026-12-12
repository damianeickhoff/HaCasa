// Settings → Screensaver: when it starts, what it shows (eight modes, one, in turns or by time of day), each mode's options,
// what wakes it and the night. The studio preview on the left shows the mode whose tile was tapped last (p._svPick).
import { html, nothing } from "lit";
import { t, locale, timeOpts } from "./i18n.js";
import { field, check, pills, select, ofDomains } from "./settings.js";
import { thisDevice, KINDS } from "./dynamic.js";
import { saverCfg, saverMode, SAVER_MODES, MODE_INFO, SCENES, SUMMARY_BLOCKS } from "./saver.js";
import { phoReady, phoFolders, phoKeywords } from "./integrations/photolib.js";
import { landScene, LOOKS, visitorsOf } from "./saver-land.js";
import { condText } from "./cards.js";

const TRY_WX = [null, "sunny", "partlycloudy", "cloudy", "rainy", "snowy", "fog", "lightning-rainy"];
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
/** the preview plays a whole day in about 20 seconds; stops at the end of the day or when the tab is left */
function playDay(p) {
  if (p._svPlay) return stopPlay(p);
  p._svPick = "landscape"; p._svTime = p._svTime ?? nowMin();
  const start = p._svTime; let n = 0;
  p._svPlay = setInterval(() => {
    if (p.stab !== "saver" || ++n > 240) return stopPlay(p);
    p._svTime = (start + n * 6) % 1440; p.requestUpdate();
  }, 80);
  p.requestUpdate();
}
function stopPlay(p) { if (p._svPlay) { clearInterval(p._svPlay); p._svPlay = null; p.requestUpdate(); } }

/** h = the settings page's own helpers: { grp, fdiv, number, set } */
export function saverSettings(p, d, { grp, fdiv, number, set }) {
  const hass = p.hass, sv = d.saver || {}, c = saverCfg(d), info = MODE_INFO();
  const clean = o => { const n = { ...o }; for (const k of Object.keys(n)) if (n[k] === undefined) delete n[k]; return n; };
  const put = patch => set("saver", clean({ ...sv, ...patch }));
  const sub = (key, patch) => put({ [key]: clean({ ...(sv[key] || {}), ...patch }) });
  const cur = SAVER_MODES.includes(p._svPick) ? p._svPick : saverMode(p, c, new Date(), true);
  const choose = m => { p._svPick = m; p.requestUpdate(); };
  const chipList = (items, on, tog) => html`<div class="chips">${items.map(([v, l]) => html`<button class=${on(v) ? "on" : ""} @click=${() => tog(v)}>${l}</button>`)}</div>`;
  const toggleIn = (list, v) => list.includes(v) ? list.filter(x => x !== v) : [...list, v];
  const time = (v, on) => html`<input type="time" class="svtm" .value=${v || ""} @change=${e => on(e.target.value || undefined)}>`;
  const ph = d.photos || {}, setPh = (k, v) => set("photos", clean({ ...ph, [k]: v }));
  const motion = p.rooms.flatMap(r => r.ents.motion.map(e => [e.id, `${e.state?.attributes?.friendly_name || e.id}`]));
  const bell = d.home?.doorbell, named = Object.entries(d.devices || {}).filter(([, n]) => n), me = thisDevice();

  const modeOpts = {
    summary: () => html`
      ${fdiv(t("Blokken"), chipList(SUMMARY_BLOCKS(), v => c.summary.blocks.includes(v), v => sub("summary", { blocks: toggleIn(c.summary.blocks, v) })), t("de tijd en de begroeting staan er altijd"))}
      ${field(t("Alleen belangrijke meldingen"), check(!!c.summary.important, v => sub("summary", { important: v || undefined })), t("zonder updates"))}
      ${fdiv(t("Achtergrond"), pills([{ v: "photo", l: t("foto van de startpagina") }, { v: "dark", l: t("donker") }], c.summary.bg, "photo", v => sub("summary", { bg: v })))}`,
    clock: () => html`
      ${fdiv(t("Stijl"), pills([{ v: "big", l: t("grote cijfers") }, { v: "thin", l: t("dun") }, { v: "analogue", l: t("wijzers") }, { v: "words", l: t("in woorden") }], c.clock.style, "big", v => sub("clock", { style: v })))}
      ${field(t("Weer, agenda en wekker eronder"), check(c.clock.info !== false, v => sub("clock", { info: v ? undefined : false })), t("het weer van vandaag, de volgende afspraak, de wekker, binnen en de zon"))}
      ${field(t("Wekker"), select(hass, "sensor", c.clock.alarm, v => sub("clock", { alarm: v || undefined }), { empty: t("automatisch (next_alarm van de app)"), filter: s => s.attributes.device_class === "timestamp" }), t("de volgende wekker, als die binnen een dag gaat"))}
      ${field(t("Langzaam verschuiven"), check(c.clock.drift !== false, v => sub("clock", { drift: v ? undefined : false })), t("elke minuut een paar pixels, tegen inbranden; ook voor het overzicht"))}`,
    weather: () => html`
      ${fdiv(t("Weerbron"), html`<button @click=${() => p.openCardForm("weather")}>${t("Weerkaart instellen")}</button>`, t("dezelfde bron als de weerkaart"))}
      ${fdiv(t("Onderaan"), pills([{ v: "now", l: t("niets") }, { v: "hours", l: t("komende uren") }, { v: "week", l: t("deze week") }], c.weather.show, "hours", v => sub("weather", { show: v })))}
      ${field(t("Bewegende lucht"), check(c.weather.anim !== false, v => sub("weather", { anim: v ? undefined : false })), t("wolken, regen, sneeuw en onweer van de weerkaart"))}`,
    landscape: () => { const tm = p._svTime ?? nowMin(), at = new Date(); at.setHours(0, tm, 0, 0); return html`
      ${fdiv(t("Landschap"), html`<div class="svscenes">${Object.entries(SCENES()).map(([k, l]) => html`<button class=${c.landscape.scene === k ? "on" : ""} @click=${() => { sub("landscape", { scene: k === "mountains" ? undefined : k }); choose("landscape"); }}><i>${landScene(p, k, { look: c.landscape.look, weather: c.landscape.weather !== false, small: true })}</i><span>${l}</span></button>`)}</div>`,
        t("de zon en de maan staan waar ze nu echt staan, de maan in zijn echte fase; de kleuren volgen de hoogte van de zon"))}
      ${fdiv(t("Stijl"), pills(LOOKS().map(([v, l]) => ({ v, l })), c.landscape.look || "art", "art", v => { sub("landscape", { look: v }); choose("landscape"); }), t("getekend: rustige, vlakke vormen; realistisch: met reliëf, licht en schaduw"))}
      ${field(t("Volgt het weer"), check(c.landscape.weather !== false, v => sub("landscape", { weather: v ? undefined : false })), t("wolken, regen, sneeuw, mist en onweer van de weerkaart; bewolking dempt zon, maan en sterren"))}
      ${fdiv(t("Dieren"), pills([{ v: "off", l: t("uit") }, { v: "some", l: t("af en toe") }, { v: "often", l: t("vaak") }], c.landscape.life || "some", "some", v => sub("landscape", { life: v })), t("herten, een vos, zwanen, ganzen, een roofvogel of een luchtballon; welke hangt af van het landschap, het uur en het seizoen"))}
      ${fdiv(t("Probeer"), html`<div class="svtry">
        <div class="svtryt"><button class="ib" title=${p._svPlay ? t("Pauze") : t("Speel een dag af")} aria-label=${p._svPlay ? t("Pauze") : t("Speel een dag af")} @click=${() => playDay(p)}><ha-icon icon=${p._svPlay ? "mdi:pause" : "mdi:play"}></ha-icon></button>
          <input type="range" min="0" max="1435" step="5" aria-label=${t("Tijd")} .value=${String(tm)} @input=${e => { stopPlay(p); p._svTime = +e.target.value; choose("landscape"); }}>
          <b>${at.toLocaleTimeString(locale(), timeOpts())}</b></div>
        <div class="chips">${TRY_WX.map(k => html`<button class=${(p._svWx || null) === k ? "on" : ""} @click=${() => { p._svWx = k; choose("landscape"); }}>${k ? condText(k) : t("Live")}</button>`)}</div>
        ${c.landscape.life === "off" ? nothing : html`<div class="chips">${visitorsOf(c.landscape.scene).map(([k, l]) => html`<button class=${p._svShow?.kind === k ? "on" : ""} @click=${() => { p._svShow = { kind: k, at: Math.round(Date.now() / 1000 % 1e7) }; choose("landscape"); }}>${l}</button>`)}</div>`}
        ${p._svTime != null || p._svWx || p._svShow ? html`<button class="svlive" @click=${() => { stopPlay(p); p._svTime = null; p._svWx = null; p._svShow = null; p.requestUpdate(); }}>${t("Terug naar nu")}</button>` : nothing}</div>`,
        t("alleen in het voorbeeld links: speel een hele dag af, kies een tijd en een soort weer, of laat een dier langskomen"))}`; },
    photos: () => html`
      ${phoReady(p) ? (() => { const dirs = phoFolders(p), sel = ph.folders?.length ? ph.folders : ph.folder ? [ph.folder] : [];
        return fdiv(t("Mappen"), dirs.length ? chipList(dirs.map(f => [f.id, f.name]), v => sel.includes(v), v => { const l = toggleIn(sel, v); set("photos", clean({ ...ph, folder: undefined, folders: l.length ? l : undefined })); }) : html`<span class="mlnone">${t("open eerst de fotopagina")}</span>`, t("niets gekozen = alle bronnen; gedeeld met de fotokaart")); })()
        : fdiv(t("Foto's"), html`<span class="mlnone">${t("geen fotobron gevonden")}</span>`, t("voeg foto's toe in Home Assistant (Media of Immich)"))}
      ${fdiv(t("Volgorde"), pills([{ v: "shuffle", l: t("willekeurig") }, { v: "newest", l: t("nieuwste eerst") }, { v: "day", l: t("op deze dag eerst") }], c.photos.order, "shuffle", v => sub("photos", { order: v })))}
      ${fdiv(t("Wisselen na"), number(ph.interval ?? 8, v => setPh("interval", v && v !== 8 ? v : undefined)), t("seconden"))}
      ${fdiv(t("Minstens"), pills([{ v: 0, l: t("alle") }, { v: 3, l: "★★★" }, { v: 4, l: "★★★★" }, { v: 5, l: "★★★★★" }], +ph.stars || 0, 0, v => setPh("stars", v || undefined)), t("sterren uit de fotogegevens"))}
      ${phoKeywords().length ? field(t("Trefwoord"), html`<select @change=${e => setPh("keyword", e.target.value || undefined)}><option value="">${t("alle")}</option>${phoKeywords().map(k => html`<option ?selected=${k === ph.keyword}>${k}</option>`)}</select>`) : nothing}
      ${field(t("Plaats en datum"), check(c.photos.caption !== false, v => sub("photos", { caption: v ? undefined : false })), t("linksonder, uit de fotogegevens"))}
      ${field(t("Langzaam inzoomen"), check(c.photos.zoom !== false, v => sub("photos", { zoom: v ? undefined : false })), t("uit voor trage tablets"))}`,
    agenda: () => html`
      ${fdiv(t("Agenda's"), chipList(ofDomains(hass, "calendar").map(s => [s.entity_id, s.attributes.friendly_name || s.entity_id]), v => !c.agenda.calendars?.length || c.agenda.calendars.includes(v),
        v => { const all = ofDomains(hass, "calendar").map(s => s.entity_id), l = toggleIn(c.agenda.calendars?.length ? c.agenda.calendars : all, v); sub("agenda", { calendars: l.length && l.length < all.length ? l : undefined }); }), t("de agenda's van Verbindingen; alles aan = allemaal"))}
      ${fdiv(t("Dagen"), pills([{ v: 1, l: t("vandaag") }, { v: 2, l: t("vandaag en morgen") }, { v: 5, l: t("vijf dagen") }], +c.agenda.days, 2, v => sub("agenda", { days: v })))}
      ${field(t("Afval en verjaardagen"), check(c.agenda.waste !== false, v => sub("agenda", { waste: v ? undefined : false })), t("de afvalophaling van vandaag of morgen, verjaardagen deze week"))}`,
    music: () => html`
      ${field(t("Speler"), select(hass, "media_player", c.music.player, v => sub("music", { player: v || undefined }), { empty: t("wat er speelt") }))}
      ${fdiv(t("Als er niets speelt"), html`<span class="mlnone">${t("neemt de volgende modus het over")}</span>`)}`,
    library: () => html`
      ${fdiv(t("Wat er staat"), html`<span class="mlnone">${t("verder kijken uit Plex, anders wat nieuw is; wisselt elke minuut")}</span>`, t("niets in de mediatheek: de volgende modus"))}`,
  };

  return html`
    ${grp(t("Wanneer"), () => html`
      ${fdiv(t("Starten na"), html`<div class="two">${number(c.after, v => put({ after: v ?? 0 }))}<button @click=${() => p.showIdle()}>${t("Nu tonen")}</button></div>`, t("minuten zonder aanraking; 0 = nooit"))}
      ${fdiv(t("Op welke apparaten"), html`<div class="chips">
        <button class=${!c.where.length ? "on" : ""} @click=${() => put({ where: undefined })}>${t("Overal")}</button>
        ${KINDS().map(k => html`<button class=${c.where.includes(k.v) ? "on" : ""} @click=${() => put({ where: toggleIn(c.where, k.v) })}>${k.l}</button>`)}
        ${named.map(([id, n]) => html`<button class=${c.where.includes(id) ? "on" : ""} @click=${() => put({ where: toggleIn(c.where, id) })}>${n}${id === me.id ? html`<small style="opacity:.6"> · ${t("dit apparaat")}</small>` : nothing}</button>`)}</div>`,
        named.length ? t("niets gekozen = overal") : t("geef apparaten een naam bij Dynamisch om ze los te kiezen"))}
      ${field(t("Niet over een camera of diavoorstelling"), check(c.busy, v => put({ busy: v ? undefined : false })), t("wacht tot de camera-popup of de diavoorstelling dicht is"))}`)}
    ${grp(t("Wat er te zien is"), () => html`
      <div class="svtiles">${SAVER_MODES.map(m => { const on = c.modes.includes(m);
        return html`<div class=${m === cur ? "svt sel" : "svt"}><button class="svpick" @click=${() => choose(m)}><ha-icon icon=${info[m].i}></ha-icon><b>${info[m].l}</b><small>${info[m].s}</small></button>
          <button class=${on ? "svinc on" : "svinc"} role="switch" aria-checked=${on ? "true" : "false"} title=${t("Gebruiken")} aria-label=${t("{m} gebruiken", { m: info[m].l })} @click=${() => { const l = toggleIn(c.modes, m); if (l.length) put({ modes: l, mode: c.how === "one" ? (on ? l[0] : m) : sv.mode }); choose(m); }}><ha-icon icon="mdi:check"></ha-icon></button></div>`; })}</div>
      ${fdiv(t("Wisselen"), pills([{ v: "one", l: t("één modus") }, { v: "rotate", l: t("om de beurt") }, { v: "time", l: t("per tijd van de dag") }], c.how, "one", v => put({ how: v })),
        { one: t("de gekozen modus: {m}", { m: info[c.mode].l }), rotate: t("de aangevinkte modi wisselen elkaar af"), time: t("een modus per deel van de dag; de laatste starttijd vóór nu telt") }[c.how])}
      ${c.how === "one" ? fdiv(t("Modus"), pills(c.modes.map(m => ({ v: m, l: info[m].l })), c.mode, c.modes[0], v => put({ mode: v })), t("vink er meer aan om te kunnen kiezen")) : nothing}
      ${c.how === "rotate" ? html`${fdiv(t("Wissel elke"), number(c.every, v => put({ every: v && v !== 10 ? v : undefined })), t("minuten"))}
        ${field(t("Willekeurige volgorde"), check(!!c.shuffle, v => put({ shuffle: v || undefined })), t("elke dag een andere volgorde"))}` : nothing}
      ${c.how === "time" ? fdiv(t("Schema"), html`<div class="svsched">${c.schedule.map((x, i) => html`<div>${time(x.from, v => put({ schedule: c.schedule.map((y, j) => j === i ? { ...y, from: v } : y) }))}
          <select @change=${e => put({ schedule: c.schedule.map((y, j) => j === i ? { ...y, mode: e.target.value } : y) })}>${SAVER_MODES.map(m => html`<option value=${m} ?selected=${m === x.mode}>${info[m].l}</option>`)}</select>
          <button class="ib" title=${t("Verwijderen")} aria-label=${t("Verwijderen")} @click=${() => put({ schedule: c.schedule.filter((_, j) => j !== i) })}><ha-icon icon="mdi:close"></ha-icon></button></div>`)}
        <button class="add" @click=${() => put({ schedule: [...c.schedule, { from: "12:00", mode: cur }] })}>${t("+ tijd")}</button></div>`, t("wat er na elke starttijd te zien is; zoals de foto per tijd van de dag")) : nothing}
      ${["music", "library", "photos"].some(m => c.modes.includes(m)) ? html`<p class="svnote">${t("Muziek, Mediatheek en Foto's slaan zichzelf over als er niets te tonen is.")}</p>` : nothing}`)}
    ${grp(t("{m}: opties", { m: info[cur].l }), () => modeOpts[cur](), { meta: c.modes.includes(cur) ? "" : t("niet aangevinkt") })}
    ${grp(t("Over elke modus"), () => html`
      ${fdiv(t("Kleine klok"), pills([{ v: "tr", l: t("rechtsboven") }, { v: "bl", l: t("linksonder") }, { v: "off", l: t("uit") }], c.overlay.clock, "tr", v => sub("overlay", { clock: v })), t("bij foto's, muziek, mediatheek en weer"))}
      ${field(t("Aantal meldingen"), check(c.overlay.badge !== false, v => sub("overlay", { badge: v ? undefined : false })), t("linksboven, zolang er iets aandacht vraagt"))}`)}
    ${grp(t("Wakker worden"), () => html`
      ${fdiv(t("Aanraken"), html`<span class="mlnone">${t("altijd")}</span>`, t("een tik maakt alleen wakker, hij drukt niet op wat eronder ligt"))}
      ${field(t("Beweging"), check(!!c.wake.motion, v => sub("wake", { motion: v || undefined })), t("iemand loopt naar het scherm toe"))}
      ${c.wake.motion ? fdiv(t("Sensoren bij dit scherm"), motion.length ? chipList(motion, v => c.wake.sensors.includes(v), v => sub("wake", { sensors: toggleIn(c.wake.sensors, v) })) : html`<span class="mlnone">${t("geen bewegingssensoren in de kamers")}</span>`, t("alleen deze maken het scherm wakker")) : nothing}
      ${fdiv(t("Deurbel → camera"), html`<button @click=${() => { p.stab = "dev"; p._sflash = t("Deurbel / camera-popup"); p.requestUpdate(); }}>${bell?.camera && bell.triggers?.length ? t("Aan · instellen") : t("Instellen")}</button>`, t("toont de camera als de deurbel gaat; ingesteld bij Apparaten en gedrag"))}
      ${field(t("Iemand komt thuis"), check(!!c.wake.arrive, v => sub("wake", { arrive: v || undefined })))}
      ${field(t("Belangrijke melding"), check(c.wake.notif !== false, v => sub("wake", { notif: v ? undefined : false })), t("het alarm gaat af, rook, gas, water of sabotage"))}
      ${fdiv(t("Na het wakker worden"), pills([{ v: "where", l: t("waar je was") }, { v: "home", l: t("startpagina") }, { v: "room", l: t("kamer met beweging") }], c.wake.after, "where", v => sub("wake", { after: v })), t("bij beweging, thuiskomst of een melding; een tik laat alles zoals het was"))}
      ${fdiv(t("Weer slapen na"), number(c.wake.sleep, v => sub("wake", { sleep: v && v !== 1 ? v : undefined })), t("minuten, als beweging het scherm wekte en niemand het aanraakte"))}`)}
    ${grp(t("Nacht"), () => html`
      ${field(t("Nachtstand"), check(!!c.night.on, v => sub("night", { on: v || undefined })), t("een rustiger scherm in de nacht"))}
      ${c.night.on ? html`
        ${fdiv(t("Van – tot"), html`<div class="two">${time(c.night.from, v => sub("night", { from: v }))}${time(c.night.to, v => sub("night", { to: v }))}</div>`)}
        ${fdiv(t("’s Nachts"), pills([{ v: "dim", l: t("gedimd") }, { v: "clock", l: t("alleen de klok") }, { v: "blank", l: t("zwart") }, { v: "off", l: t("scherm uit") }], c.night.look, "dim", v => sub("night", { look: v })))}
        ${["dim", "clock"].includes(c.night.look) ? fdiv(t("Helderheid"), number(c.night.dim, v => sub("night", { dim: v && v !== 25 ? Math.max(5, Math.min(100, v)) : undefined })), t("procent")) : nothing}
        ${c.night.look === "off" ? field(t("Scherm uit met"), select(hass, ["switch", "light", "input_boolean"], c.night.screen, v => sub("night", { screen: v || undefined }), { empty: t("kies") }), t("een schakelaar of lamp van het scherm, zoals het scherm van Fully Kiosk; weer aan bij wakker worden")) : nothing}` : nothing}`)}`;
}

export const saverSettingsStyles = `
  .settings .svtiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;padding:12px}
  .settings .svt{position:relative;border-radius:var(--hc-radius-lg);background:var(--hc-fill-1);box-shadow:inset 0 0 0 1px var(--hc-line)}
  .settings .svt.sel{box-shadow:inset 0 0 0 2px var(--hc-ink)}
  .settings .svpick{all:unset;box-sizing:border-box;width:100%;display:flex;flex-direction:column;gap:4px;padding:12px 40px 12px 12px;cursor:pointer;color:var(--hc-ink)}
  .settings .svpick ha-icon{--mdc-icon-size:22px;margin-bottom:2px}
  .settings .svpick b{font-size:14px}
  .settings .svpick small{font-size:11.5px;line-height:1.3;color:var(--fg-3)}
  .settings .svinc{position:absolute;top:10px;right:10px;width:24px;height:24px;padding:0;border-radius:var(--hc-radius-sm);border:1.5px solid var(--hc-line-on);background:none;color:transparent;display:grid;place-items:center;cursor:pointer}
  .settings .svinc.on{background:var(--hc-ink);border-color:var(--hc-ink);color:var(--hc-ink-inverse)}
  .settings .svinc ha-icon{--mdc-icon-size:16px}
  .settings .svsched{display:flex;flex-direction:column;gap:6px;width:100%}
  .settings .svsched>div{display:flex;gap:6px;align-items:center}
  .settings .svsched select{flex:1}
  .settings .svtm{width:auto;min-width:96px}
  .settings .svnote{font-size:12px;color:var(--fg-3);margin:4px 16px 12px}
  .settings .svscenes{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;width:100%}
  .settings .svscenes button{all:unset;cursor:pointer;border-radius:var(--hc-radius-md);overflow:hidden;box-shadow:inset 0 0 0 1px var(--hc-line);background:var(--hc-fill-1);font-size:12px;font-weight:600;color:var(--hc-ink)}
  .settings .svscenes button.on{box-shadow:0 0 0 2px var(--hc-ink)}
  .settings .svscenes i{display:block;height:56px;position:relative;overflow:hidden;container-type:size}
  .settings .svtry{display:flex;flex-direction:column;gap:10px;width:100%}
  .settings .svtryt{display:flex;align-items:center;gap:10px}
  .settings .svtryt input{flex:1;margin:0}
  .settings .svtryt b{min-width:64px;text-align:right;font-variant-numeric:tabular-nums}
  .settings .svlive{align-self:flex-start}
  .settings .svscenes span{display:block;padding:5px 8px}
`;
