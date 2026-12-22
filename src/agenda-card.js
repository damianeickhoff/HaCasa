// Calendar cards. Which calendars a card shows: the default ones (Settings → Connections → Calendars, home.calendars),
// unless the card says otherwise for a calendar: cards[key].cals = { "calendar.x": true | false }. Only the differences
// are stored, so a calendar switched on or off in the settings later still reaches every card that has no say about it.
// The first card on the home page has the key "agenda"; every other one is "agenda:<id>", so a page can hold a card for
// the family and one for work.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "./i18n.js";
import { domain } from "./util.js";
import { cardCfg, pressDir, uico, dot } from "./cards.js";
import { nextEvent, eventWhen } from "./extras2.js";

export const isAgenda = key => key === "agenda" || !!key?.startsWith?.("agenda:");
export const newAgendaKey = () => "agenda:" + Date.now().toString(36);
/** every calendar in Home Assistant */
export const allCalendars = hass => Object.values(hass.states).filter(s => domain(s.entity_id) === "calendar" && !hass.entities?.[s.entity_id]?.hidden).sort((a, b) => (a.attributes.friendly_name || a.entity_id).localeCompare(b.attributes.friendly_name || b.entity_id));
/** the calendars a card shows; without a key the default ones */
export function agendaCals(p, key) {
  const def = p.home?.calendars || [], own = key ? cardCfg(p, key).cals || {} : {};
  return [...def.filter(id => own[id] !== false), ...Object.keys(own).filter(id => own[id] === true && !def.includes(id) && p.hass.states[id])];
}
/** the events of those calendars (p.cardEvents holds every calendar a card asks for, p.events only the default ones) */
export function agendaEvents(p, key) {
  const c = key && cardCfg(p, key).cals;
  if (!c || !Object.keys(c).length) return p.events || [];
  const on = new Set(agendaCals(p, key));
  return (p.cardEvents || p.events || []).filter(ev => on.has(ev.cal));
}
/** what to fetch: the default calendars, plus the ones a card adds (also while its settings are still open) */
export function wantedCalendars(p) {
  const out = new Set(p.home?.calendars || []), add = c => { for (const [id, on] of Object.entries(c?.cals || {})) if (on === true && p.hass.states[id]) out.add(id); };
  for (const [key, c] of Object.entries(p.config.cards || {})) if (isAgenda(key)) add(c);
  for (const pc of Object.values(p.config.pages || {})) for (const w of pc?.widgets?.list || []) for (const id of w.cals || []) if (p.hass.states[id]) out.add(id);   // a Today widget with calendars of its own (widgets.js)
  for (const form of [p.popup, p.sadd]) if (isAgenda(form?.key)) add(form.draft);   // sadd: adding a card in the side panel (addpanel.js)
  return [...out];
}

export function agendaCard(p, key = "agenda") {
  const cfg = cardCfg(p, key), evs = agendaEvents(p, key), none = !agendaCals(p, key).length;
  const ev = nextEvent(evs), later = evs.filter(x => x !== ev && x.end > new Date()).slice(0, 2);
  return html`<div class=${classMap({ card: true, hassub: later.length > 0 })} ${pressDir(p, { tap: () => p.openPopup({ type: "agenda", key }) })}>
    <div class="i">${uico(cfg.icon, "mdi:calendar-blank-outline", "calendar")}</div>
    ${cfg.name && !later.length ? html`<div class="c">${cfg.name}</div>` : nothing}
    <div class="n">${ev ? ev.summary : t("Niets gepland")}</div><div class="s">${ev ? html`${cfg.name && later.length ? html`${cfg.name}${dot()}` : nothing}${eventWhen(ev)}` : none ? t("Geen agenda gekozen") : t("vandaag en morgen")}</div>
    ${later.length ? html`<div class="subc">${later.map(x => html`<div><b>${eventWhen(x, true)}</b><span>${x.summary}</span></div>`)}</div><div class="lbl mob"><span>${later[0].allDay ? eventWhen(later[0], true).replace(t("hele dag"), "").trim() || t("Vandaag") : eventWhen(later[0], true)}${dot()}${later[0].summary}</span></div>` : nothing}</div>`;
}

/** the card's own settings: its calendars, with the default ones already on */
export function agendaFields(p, key, draft, upd, row) {
  const list = allCalendars(p.hass), def = new Set(p.home?.calendars || []), own = draft.cals || {}, own2 = Object.keys(own).length;
  const toggle = id => { const on = !(own[id] ?? def.has(id)), next = { ...own }; if (on === def.has(id)) delete next[id]; else next[id] = on; upd({ cals: Object.keys(next).length ? next : undefined }); };
  return row(t("Agenda's"), list.length ? html`<div class="chips">${list.map(s => { const id = s.entity_id, on = own[id] ?? def.has(id);
      return html`<button class=${on ? "on" : ""} title=${id} @click=${() => toggle(id)}>${s.attributes.friendly_name || id}</button>`; })}${own2 ? html`<button class="more" @click=${() => upd({ cals: undefined })}>${t("terug naar standaard")}</button>` : nothing}</div>` : html`<small>${t("Geen agenda's gevonden")}</small>`,
    own2 ? t("alleen voor deze kaart; {n} anders dan standaard", { n: own2 }) : t("alleen voor deze kaart; nu zoals in Instellingen → Verbindingen"));
}
