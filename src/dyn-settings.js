// Settings → Dynamic: one group per feature (dynamic.js), each with its own switch, the devices it runs on and its options.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { field, check, pills } from "./settings.js";
import { thisDevice, nameThisDevice, deviceKind, KINDS, forgetUse, useCount, PAGE_FEATURES } from "./dynamic.js";

/** h = the settings page's own helpers: { grp, fdiv, number, set } */
export function dynSettings(p, d, { grp, fdiv, number, set }) {
  const all = d.dyn || {}, me = thisDevice(), devices = d.devices || {};
  const put = (key, patch) => { const c = { ...(all[key] || {}), ...patch }; for (const k of Object.keys(c)) if (c[k] === undefined) delete c[k]; set("dyn", { ...all, [key]: c }); };
  const kindName = Object.fromEntries(KINDS().map(k => [k.v, k.l]));
  /** where a feature runs: every device (nothing chosen), or the kinds and named devices that are chosen */
  const where = key => { const w = all[key]?.where || [], tog = v => put(key, { where: w.includes(v) ? w.filter(x => x !== v) : [...w, v] });
    const named = Object.entries(devices).filter(([, n]) => n);
    return fdiv(t("Op welke apparaten"), html`<div class="chips">
      <button class=${!w.length ? "on" : ""} @click=${() => put(key, { where: undefined })}>${t("Overal")}</button>
      ${KINDS().map(k => html`<button class=${w.includes(k.v) ? "on" : ""} @click=${() => tog(k.v)}>${k.l}</button>`)}
      ${named.map(([id, n]) => html`<button class=${w.includes(id) ? "on" : ""} @click=${() => tog(id)}>${n}${id === me.id ? html`<small style="opacity:.6"> · ${t("dit apparaat")}</small>` : nothing}</button>`)}</div>`,
      named.length ? t("niets gekozen = overal; anders alleen op wat je aanzet") : t("geef dit apparaat hierboven een naam om het los te kunnen kiezen"));
  };
  /** the pages a feature works on: every page unless its page settings turned it off (pages[key].dyn[feature] = false) */
  const pageRow = key => { const pf = PAGE_FEATURES().find(f => f[0] === key); if (!pf) return nothing;
    const list = [...(pf[2] === "room" ? [] : [["home", t("Startpagina")]]), ...p.rooms.map(r => [r.id, r.name])];
    const tog = k => { const pages = { ...(d.pages || {}) }, pc = { ...(pages[k] || {}) }, dd = { ...(pc.dyn || {}) };
      if (dd[key] === false) delete dd[key]; else dd[key] = false;
      if (Object.keys(dd).length) pc.dyn = dd; else delete pc.dyn;
      if (Object.keys(pc).length) pages[k] = pc; else delete pages[k];
      set("pages", pages); };
    return fdiv(pf[2] === "room" ? t("Naar welke kamers") : t("Op welke pagina's"), html`<div class="chips">${list.map(([k, n]) => html`<button class=${d.pages?.[k]?.dyn?.[key] === false ? "" : "on"} @click=${() => tog(k)}>${n}</button>`)}</div>`,
      t("tik om uit te zetten op die pagina; ook te kiezen in de instellingen van elke pagina")); };
  /** the switch of a feature, and when it is on: where, which pages, then its own options */
  const feature = (key, title, sub, opts = () => nothing) => grp(title, () => html`
    ${field(t("Aan"), check(all[key]?.on, v => put(key, { on: v || undefined })), sub)}
    ${all[key]?.on ? html`${where(key)}${pageRow(key)}${opts(all[key])}` : nothing}`);
  const sensors = p.rooms.flatMap(r => r.ents.motion.map(e => ({ id: e.id, name: e.state?.attributes?.friendly_name || e.id, room: r.name })));
  const chipList = (items, cur, setList, emptyMeansAll = true) => html`<div class="chips">${items.map(x => { const on = emptyMeansAll ? !cur?.length || cur.includes(x.id) : (cur || []).includes(x.id);
    return html`<button class=${on ? "on" : ""} title=${x.id} @click=${() => { const c = emptyMeansAll && !cur?.length ? items.map(i => i.id) : cur || []; const next = on ? c.filter(i => i !== x.id) : [...c, x.id]; setList(emptyMeansAll && next.length === items.length ? undefined : next); }}>${x.name}${x.room ? html`<small style="opacity:.6"> · ${x.room}</small>` : nothing}</button>`; })}</div>`;

  return html`
    ${grp(t("Dit apparaat"), () => html`
      ${fdiv(t("Naam"), html`<input type="text" .value=${me.name || devices[me.id] || ""} placeholder=${t("bv. Tablet keuken")} @change=${e => { const n = e.target.value.trim(); nameThisDevice(n); const next = { ...devices }; if (n) next[me.id] = n; else delete next[me.id]; set("devices", Object.keys(next).length ? next : undefined); }}>`,
        t("herkend als: {kind}. Met een naam kun je dit apparaat bij elke functie hieronder los kiezen", { kind: kindName[deviceKind()] }))}
      ${Object.entries(devices).filter(([id]) => id !== me.id).length ? fdiv(t("Andere apparaten"), html`<div class="chips">${Object.entries(devices).filter(([id]) => id !== me.id).map(([id, n]) => html`<button class="on" title=${t("Vergeten")} @click=${() => { const next = { ...devices }; delete next[id]; set("devices", Object.keys(next).length ? next : undefined); }}>${n} ×</button>`)}</div>`, t("tik om een apparaat te vergeten")) : nothing}`,
      { foot: t("telefoon = smal scherm, tablet = breder aanraakscherm, computer = muis. De naam blijft in deze browser bewaard.") })}
    ${feature("activeFirst", t("Actieve kaarten eerst"), t("een lamp, stekker of speler die aan staat schuift naar voren op zijn pagina; na een tik wacht hij even, zodat de kaart niet onder je vinger wegspringt"))}
    ${feature("usual", t("Gewoontes"), t("kaarten die je rond dit tijdstip vaak gebruikt komen vooraan, na de kaarten die aan staan; elk apparaat leert van zijn eigen tikken"), c => html`
      ${fdiv(t("Minimaal aantal tikken"), number(c.min ?? 3, v => put("usual", { min: v && v !== 3 ? v : undefined })), t("binnen een uur van nu, over de laatste vier weken"))}
      ${fdiv(t("Geleerd op dit apparaat"), html`<div class="two"><span class="sval">${t("{n} tikken", { n: useCount() })}</span><button @click=${() => { forgetUse(); p.requestUpdate(); }}>${t("Wissen")}</button></div>`)}`)}
    ${feature("temp", t("Tijdelijke kaarten"), t("vooraan zolang ze bezig zijn, daarna verdwijnen ze weer: op de startpagina uit alle kamers, op een kamerpagina uit die kamer"), c => html`
      ${field(t("Media die speelt"), check(c.media !== false, v => put("temp", { media: v ? undefined : false })))}
      ${field(t("Apparaten die draaien"), check(c.appliances !== false, v => put("temp", { appliances: v ? undefined : false })), t("wasmachine, droger, vaatwasser en andere apparaten met een stroommeting"))}
      ${c.appliances !== false ? field(t("Ook als ze klaar zijn"), check(c.done !== false, v => put("temp", { done: v ? undefined : false })), t("de kaart blijft staan met ‘Klaar’ tot het apparaat weer gebruikt wordt of na twee uur")) : nothing}`)}
    ${feature("activeRooms", t("Actieve kamers eerst"), t("kamers met de meeste lampen, stekkers en spelers aan schuiven naar voren in de bovenbalk; evenveel (ook niets) gaat op alfabet"))}
    ${feature("roomCount", t("Aantal bij de kamer"), t("hoeveel er aan staat, naast de naam van de kamer in de bovenbalk"), c => field(t("Weergave"), pills([{ v: "count", l: t("getal") }, { v: "dot", l: t("stip") }], c.style || "count", "count", v => put("roomCount", { style: v }))))}
    ${feature("follow", t("Beweging volgen"), t("bij beweging gaat het scherm naar die kamer, maar alleen als niemand het net gebruikt; handig op een wandtablet"), c => html`
      ${fdiv(t("Terug naar de startpagina na"), number(c.back ?? 5, v => put("follow", { back: v === 5 ? undefined : v ?? 0 })), t("minuten zonder beweging in die kamer; 0 = blijven"))}
      ${fdiv(t("Niet volgen tot"), number(c.idle ?? 30, v => put("follow", { idle: v === 30 ? undefined : v ?? 0 })), t("seconden na de laatste aanraking"))}
      ${sensors.length ? fdiv(t("Sensoren"), chipList(sensors, c.sensors, l => put("follow", { sensors: l }))) : html`<div class="hint">${t("Geen bewegingssensoren in de kamers")}</div>`}`)}
    ${feature("forgot", t("Vergeten lampen"), t("een regel in de meldingenregel als er lampen aan zijn in een kamer waar de bewegingssensor al een tijd niemand zag; tik om ze uit te zetten"), c => html`
      ${fdiv(t("Na"), number(c.minutes ?? 30, v => put("forgot", { minutes: v === 30 ? undefined : v || undefined })), t("minuten zonder beweging"))}
      ${field(t("Ook stekkers"), check(!!c.plugs, v => put("forgot", { plugs: v || undefined })))}
      ${fdiv(t("Kamers"), chipList(p.rooms.filter(r => r.ents.motion.length).map(r => ({ id: r.id, name: r.name })), p.rooms.filter(r => r.ents.motion.length && !(c.skipRooms || []).includes(r.id)).map(r => r.id), l => { const ids = p.rooms.filter(r => r.ents.motion.length).map(r => r.id), skip = ids.filter(id => !l.includes(id)); put("forgot", { skipRooms: skip.length ? skip : undefined }); }, false), t("alleen kamers met een bewegingssensor"))}`)}`;
}

/** the Dynamic tab of a page's settings: the features that can differ per page, on or off for this page.
 *  d / upd are the page popup's draft and its update; a feature that is off in Settings → Dynamic shows as such */
export function dynPageTab(p, key, d, upd) {
  const isHome = key === "home", all = p.config.dyn || {}, kinds = Object.fromEntries(KINDS().map(k => [k.v, k.l])), devs = p.config.devices || {};
  const rows = PAGE_FEATURES().filter(f => !(isHome && f[2] === "room")).map(([k, l]) => {
    const on = !!all[k]?.on, here = d.dyn?.[k] !== false, w = all[k]?.where || [];
    const sub = !on ? t("staat uit in Instellingen → Dynamisch") : w.length ? t("alleen op: {list}", { list: w.map(x => kinds[x] || devs[x] || "?").join(", ") }) : t("op elk apparaat");
    return html`<label class=${on ? "f" : "f dis"}><span>${l}<small>${sub}</small></span><input type="checkbox" ?disabled=${!on} .checked=${on && here} @change=${e => { const dd = { ...(d.dyn || {}) }; if (e.target.checked) delete dd[k]; else dd[k] = false; upd({ dyn: Object.keys(dd).length ? dd : undefined }); }}></label>`; });
  return html`<div class="ptab"><div class="form">${rows}</div>
    <p class="sfoot">${isHome ? t("De volgorde en het aantal bij de kamers gelden voor de hele bovenbalk en staan alleen in Instellingen → Dynamisch.") : t("Beweging volgen: bij beweging in deze kamer gaat het scherm hierheen. De volgorde en het aantal bij de kamers staan in Instellingen → Dynamisch.")}</p></div>`;
}
