// The pills at the top right: who is home, the alarm, Home Assistant's notifications and Assist. Each can be turned
// off, people and alarm can point at other entities (config.topbar). Notifications and Assist open a dropdown under
// their pill instead of a popup, so what you were looking at stays in view.
import { html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { t } from "./i18n.js";
import { relTime, atHome, unavailable } from "./util.js";
import { select, ofDomains } from "./settings.js";
import { bellOn, bellItems, bellRows, bellStyles, kindOn, lineInBell } from "./bell.js";

const tb = p => p.config.topbar || {};
/* Home Assistant has no "read" state for its notifications any more (mark_read went in 2023), so read is kept per device:
   the ids of the ones seen, only those that still exist */
const READ_KEY = "hcn:nread";
const readSet = () => { try { return new Set(JSON.parse(localStorage.getItem(READ_KEY) || "[]")); } catch { return new Set(); } };
export const unreadNotes = p => { const r = readSet(); return notesOf(p).filter(n => !r.has(n.notification_id)); };
/** Home Assistant's notifications, unless only the notification line put the bell here and that line leaves them out */
const notesOf = p => tb(p).notifications || !lineInBell() || kindOn(p, "notifications") ? p.notifications || [] : [];
function markRead(p, ids) {
  const live = new Set((p.notifications || []).map(n => n.notification_id)), r = [...readSet(), ...ids].filter(id => live.has(id));
  try { localStorage.setItem(READ_KEY, JSON.stringify([...new Set(r)])); } catch { /* private mode */ }
  p.requestUpdate();
}
/** the people the pill counts: its own choice, else the household card's */
export const pillPersons = p => { const ids = tb(p).persons; return ids ? ids.map(id => p.hass.states[id]).filter(Boolean) : p.home.persons; };
/** the alarm the pill shows: its own choice, else the one the security card uses */
export const pillAlarm = p => { const id = tb(p).alarmEntity; return id ? p.hass.states[id] || null : p.home.alarm; };

/** the pills, in one group so the bar keeps its layout whichever are on */
const TB_KEYS = ["people", "alarm", "notif", "assist"];
/** the buttons left to right: the saved order, then any key it doesn't list yet */
const tbOrder = c => { const o = (c.order || []).filter(k => TB_KEYS.includes(k)); return [...o, ...TB_KEYS.filter(k => !o.includes(k))]; };
export function topPills(p, more = nothing) {
  const c = tb(p), persons = c.people === false ? [] : pillPersons(p), alarm = c.alarm === false ? null : pillAlarm(p);
  const armed = alarm && alarm.state !== "disarmed" && !unavailable(alarm);
  const alarmLbl = alarm ? ({ disarmed: t("Uit"), armed_home: t("Thuis"), armed_away: t("Weg"), armed_night: t("Nacht"), armed_vacation: t("Vakantie"), arming: t("Inschakelen"), pending: t("Wachten"), triggered: t("Alarm"), unavailable: "?" }[alarm.state] || alarm.state) : null;
  const alarmCls = alarm ? ({ disarmed: "off", armed_home: "home", arming: "arming", pending: "arming", triggered: "triggered", unavailable: "off" }[alarm.state] || "armed") : "";
  const bell = bellOn(p), notes = notesOf(p), fresh = bell ? unreadNotes(p).length + bellItems(p).now.length : 0, drop = p.tdrop;
  if (drop !== "notif") p._bmenu = null;   // the options of a row in the bell
  const editing = !!p.edit && !p.settings, cfg = ev => { ev.stopPropagation(); p.tdrop = null; p.openPopup({ type: "topbar" }); };
  const toggle = k => ev => { if (editing) return cfg(ev); ev.stopPropagation(); p.tdrop = drop === k ? null : k; if (p.tdrop === "assist") assistOpen(p); };
  const parts = {
    people: persons.length ? html`<div class="people pill" title=${t("Wie is thuis")} @click=${ev => editing ? cfg(ev) : p.openPopup({ type: "people" })}><ha-icon icon="mdi:account-group-outline"></ha-icon><span class="pc">${persons.filter(atHome).length}<small>/${persons.length}</small></span></div>` : nothing,
    alarm: alarm ? html`<div class=${classMap({ alarm: true, pill: true, armed, [alarmCls]: true })} @click=${ev => editing ? cfg(ev) : p.openPopup({ type: "security", entity: alarm.entity_id })}><ha-icon icon=${alarm.state === "triggered" ? "mdi:shield-alert" : alarm.state === "arming" || alarm.state === "pending" ? "mdi:shield-sync" : armed ? "mdi:shield-home" : "mdi:shield-home-outline"}></ha-icon><span class="al">${alarmLbl}</span><i></i></div>` : nothing,
    notif: bell ? html`<button class=${classMap({ npill: true, pill: true, on: drop === "notif", has: fresh > 0 })} title=${t("Meldingen")} aria-expanded=${drop === "notif"} @click=${toggle("notif")}><ha-icon icon=${fresh ? "mdi:bell-badge-outline" : "mdi:bell-outline"}></ha-icon>${fresh ? html`<b>${fresh}</b>` : notes.length ? html`<b class="rd">${notes.length}</b>` : nothing}</button>` : nothing,
    assist: c.assist ? html`<button class=${classMap({ npill: true, pill: true, on: drop === "assist" })} title=${t("Assist")} aria-expanded=${drop === "assist"} @click=${toggle("assist")}><ha-icon icon="mdi:comment-processing-outline"></ha-icon></button>` : nothing,
  };
  return html`<div class=${editing ? "npills editable" : "npills"}>${tbOrder(c).map(k => parts[k])}${more}</div>`;
}

/** room the centred room links have to leave on each side of the bar, so the pills never run into them */
export function sideRoom(p) {
  const c = tb(p), n = (c.people !== false && pillPersons(p).length ? 84 : 0) + (c.alarm !== false && pillAlarm(p) ? 118 : 0) + (c.notifications ? 62 : 0) + (c.assist ? 56 : 0);
  return Math.max(220, 78 + n);
}

/** the top bar's options, for the settings page (row = its field()) and the edit-mode popup (row = a plain row) */
export function topbarFields(p, tbc, setTb, row) {
  const hass = p.hass, everyone = ofDomains(hass, "person"), chosen = tbc.persons || null;
  const box = (on, set) => html`<input type="checkbox" .checked=${!!on} @change=${e => set(e.target.checked)}>`;
  if (tbc.assist && !p._pipes && hass.callWS) { p._pipes = []; hass.callWS({ type: "assist_pipeline/pipeline/list" }).then(r => { p._pipes = r.pipelines || []; p.requestUpdate(); }).catch(() => {}); }
  return html`
    ${row(t("Wie is thuis"), box(tbc.people !== false, v => setTb("people", v ? undefined : false)), t("hoeveel mensen thuis zijn; tik voor wie waar is"))}
    ${tbc.people !== false && everyone.length ? row(t("Wie telt mee"), html`<div class="chips">${everyone.map(s => { const on = !chosen || chosen.includes(s.entity_id);
      return html`<button class=${on ? "on" : ""} @click=${() => { const c = chosen || everyone.map(x => x.entity_id), l = on ? c.filter(x => x !== s.entity_id) : [...c, s.entity_id]; setTb("persons", l.length === everyone.length ? undefined : l); }}>${s.attributes.friendly_name || s.entity_id}</button>`; })}</div>`, t("standaard iedereen")) : nothing}
    ${row(t("Alarm"), box(tbc.alarm !== false, v => setTb("alarm", v ? undefined : false)), t("de stand van het alarm; tik voor de bediening"))}
    ${tbc.alarm !== false ? row(t("Welk alarm"), select(hass, "alarm_control_panel", tbc.alarmEntity, v => setTb("alarmEntity", v || undefined), { empty: t("zoals de beveiligingskaart") })) : nothing}
    ${row(t("Meldingen"), box(!!tbc.notifications, v => setTb("notifications", v || undefined)), t("de meldingen van Home Assistant, in een lijstje onder de knop. Op een telefoon staat de bel er altijd, want daar zit de meldingenregel in"))}
    ${row(t("Assist"), box(!!tbc.assist, v => setTb("assist", v || undefined)), t("praat met de assistent van Home Assistant, zoals in zijn eigen Assist-venster"))}
    ${row(t("Volgorde"), (() => { const o = tbOrder(tbc), on = { people: tbc.people !== false, alarm: tbc.alarm !== false, notif: !!tbc.notifications, assist: !!tbc.assist };
      const lbl = { people: [t("Wie is thuis"), "mdi:account-group-outline"], alarm: [t("Alarm"), "mdi:shield-outline"], notif: [t("Meldingen"), "mdi:bell-outline"], assist: [t("Assist"), "mdi:comment-processing-outline"] };
      const move = (i, d) => { const l = [...o]; [l[i], l[i + d]] = [l[i + d], l[i]]; setTb("order", l.join() === TB_KEYS.join() ? undefined : l); };
      return html`<div class="tbord">${o.map((k, i) => html`<span class=${on[k] ? "" : "off"}>
        <button class="mv" title=${t("Naar links")} ?disabled=${i === 0} @click=${() => move(i, -1)}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
        <ha-icon icon=${lbl[k][1]}></ha-icon><em>${lbl[k][0]}</em>
        <button class="mv" title=${t("Naar rechts")} ?disabled=${i === o.length - 1} @click=${() => move(i, 1)}><ha-icon icon="mdi:chevron-right"></ha-icon></button></span>`)}</div>`; })(), t("van links naar rechts; uitgezette knoppen staan grijs"))}
    ${tbc.assist ? row(t("Assistent"), html`<select @change=${e => setTb("pipeline", e.target.value || undefined)}><option value="" ?selected=${!tbc.pipeline}>${t("de voorkeursassistent van Home Assistant")}</option>${(p._pipes || []).map(x => html`<option value=${x.id} ?selected=${tbc.pipeline === x.id}>${x.name}</option>`)}</select>`, t("ingesteld bij Instellingen › Spraakassistenten in Home Assistant")) : nothing}`;
}
/** edit mode: the top bar's options in a popup; saved like the settings page saves them */
export function topbarPopup(p, pop) {
  const d = pop.draft || { ...(p.config.topbar || {}) }, setTb = (k, v) => p.openPopup({ ...pop, draft: { ...d, [k]: v } });
  const row = (lbl, ctrl, sub) => html`<div class="f"><span>${lbl}${sub ? html`<small>${sub}</small>` : nothing}</span>${ctrl}</div>`;
  const save = async () => { const clean = Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined)); await p.saveGlobal({ topbar: Object.keys(clean).length ? clean : undefined }); p.popup = null; p.showToast(t("Opgeslagen"), 2000, "ok"); };
  return html`<div class="popup tbp"><h2>${t("Bewerken")}<span class="hb"><button data-close title=${t("Sluiten")}><ha-icon icon="mdi:close"></ha-icon></button></span></h2>
    <div class="big">${t("Bovenbalk")}</div><div class="sub">${t("Kies welke knoppen rechtsboven staan, naast de klok.")}</div>
    <div class="form">${topbarFields(p, d, setTb, row)}</div>
    <div class="foot"><div class="modes n2"><button class="on" @click=${save}>${t("Opslaan")}</button><button data-close>${t("Annuleren")}</button></div></div></div>`;
}
/** the open dropdown (or nothing), with a layer behind it that closes it */
export function topDrop(p) {
  if (!p.tdrop) return nothing;
  const close = () => { p.tdrop = null; };
  return html`<div class="tdcatch" @click=${close}></div>
    <div class=${"tdrop " + p.tdrop} role="dialog" aria-label=${p.tdrop === "notif" ? t("Meldingen") : t("Assist")}>${p.tdrop === "notif" ? notifDrop(p) : assistDrop(p)}</div>`;
}

/* ---------- notifications ---------- */
const md = text => customElements.get("ha-markdown") ? html`<ha-markdown breaks .content=${text || ""}></ha-markdown>` : html`<p>${text || ""}</p>`;
function notifDrop(p) {
  const rows = bellItems(p), line = rows.now.length + rows.info.length + rows.room.length > 0, att = lineInBell() && kindOn(p, "attention") ? p.home?.attention?.length || 0 : 0;
  const list = [...notesOf(p)].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const dismiss = id => p.hass.callService("persistent_notification", "dismiss", { notification_id: id });
  const read = readSet(), fresh = list.filter(n => !read.has(n.notification_id));
  const center = () => { p.tdrop = null; p.openPopup({ type: "attention" }); };
  const acts = html`<span class="tdact">
        ${fresh.length ? html`<button class="lnk" title=${t("Alles gelezen")} @click=${() => markRead(p, list.map(n => n.notification_id))}><ha-icon icon="mdi:check-all"></ha-icon>${t("Gelezen")}</button>` : nothing}
        ${list.length ? html`<button class="lnk" title=${t("Alles wissen")} @click=${() => { if (list.length < 3 || confirm(t("Alle {n} meldingen wissen?", { n: list.length }))) list.forEach(n => dismiss(n.notification_id)); }}><ha-icon icon="mdi:notification-clear-all"></ha-icon>${t("Wissen")}</button>` : nothing}
      </span>`;
  return html`<header><b>${t("Meldingen")}</b>${!line && fresh.length ? html`<small>${t("{n} nieuw", { n: fresh.length })}</small>` : nothing}${line ? nothing : acts}</header>
    ${list.length || line ? html`<div class="tdlist">${line ? bellRows(p, rows) : nothing}${line && list.length ? html`<h4>${t("Van Home Assistant")}${acts}</h4>` : nothing}${list.map(n => html`<article class=${read.has(n.notification_id) ? "" : "new"} @click=${() => { if (!read.has(n.notification_id)) markRead(p, [n.notification_id]); }}>
        <div class="nt"><b>${n.title || t("Melding")}${read.has(n.notification_id) ? nothing : html`<i class="ndot" title=${t("Nieuw")}></i>`}</b><button class="x" title=${t("Wissen")} @click=${() => dismiss(n.notification_id)}><ha-icon icon="mdi:close"></ha-icon></button></div>
        <div class="nm">${md(n.message)}</div><small>${relTime(n.created_at)}</small></article>`)}</div>`
      : html`<div class="tdempty"><ha-icon icon="mdi:bell-check-outline"></ha-icon>${t("Geen meldingen")}</div>`}
    <footer class="tdfoot"><button @click=${center}><ha-icon icon="mdi:bell-cog-outline"></ha-icon><span>${t("Meldingencentrum")}<small>${t("meldingen, onbereikbare apparaten, batterijen en updates")}</small></span>${att ? html`<b class="n">${att}</b>` : nothing}<ha-icon class="go" icon="mdi:chevron-right"></ha-icon></button></footer>`;
}

/* ---------- Assist: Home Assistant's own conversation (the same agent as its Assist dialog), as a chat ---------- */
function assistOpen(p) {
  p.chat = p.chat || { msgs: [], cid: null, busy: false };
  if (!p.chat.pipes && p.hass.callWS) p.hass.callWS({ type: "assist_pipeline/pipeline/list" }).then(r => { p.chat = { ...p.chat, pipes: r }; }).catch(() => { p.chat = { ...p.chat, pipes: { pipelines: [] } }; });
  requestAnimationFrame(() => p.shadowRoot?.querySelector(".tdrop.assist input")?.focus());
}
/** which pipeline: the one picked in the settings, else Home Assistant's preferred one */
const pipeOf = p => { const pid = tb(p).pipeline, r = p.chat?.pipes; return r?.pipelines?.find(x => x.id === pid) || r?.pipelines?.find(x => x.id === r.preferred_pipeline) || null; };

async function assistSend(p, text) {
  text = text.trim(); if (!text || p.chat.busy) return;
  const add = m => { p.chat = { ...p.chat, msgs: [...p.chat.msgs, m] }; scrollChat(p); };
  add({ me: true, text }); p.chat = { ...p.chat, busy: true };
  const done = (reply, err) => { p.chat = { ...p.chat, busy: false }; add({ text: reply || t("Geen antwoord"), err }); };
  const pipe = pipeOf(p);
  if (!p.hass.connection?.subscribeMessage) { done(t("Assist is niet beschikbaar"), true); return; }
  let unsub = null, live = "", finished = false;
  const stop = () => { finished = true; Promise.resolve(unsub).then(f => typeof f === "function" && f()).catch(() => {}); };
  try {
    unsub = p.hass.connection.subscribeMessage(ev => {
      if (finished) return;
      if (ev.type === "intent-progress" && ev.data?.chat_log_delta?.content) { live += ev.data.chat_log_delta.content; p.chat = { ...p.chat, live }; scrollChat(p); }
      else if (ev.type === "intent-end") { const o = ev.data?.intent_output || {}; p.chat = { ...p.chat, cid: o.conversation_id || p.chat.cid, live: "" }; done(o.response?.speech?.plain?.speech || live, o.response?.response_type === "error"); stop(); }
      else if (ev.type === "error") { p.chat = { ...p.chat, live: "" }; done(ev.data?.message || t("Er ging iets mis"), true); stop(); }
      else if (ev.type === "run-end" && p.chat.busy) { p.chat = { ...p.chat, live: "" }; done(live, false); stop(); }
    }, { type: "assist_pipeline/run", start_stage: "intent", end_stage: "intent", input: { text }, conversation_id: p.chat.cid, ...(pipe ? { pipeline: pipe.id } : {}) });
    await unsub;
  } catch (e) { if (!finished) { finished = true; done(e?.message || t("Er ging iets mis"), true); } }
}
const scrollChat = p => requestAnimationFrame(() => { const l = p.shadowRoot?.querySelector(".tdrop.assist .tdlist"); if (l) l.scrollTop = l.scrollHeight; });

function assistDrop(p) {
  const c = p.chat || { msgs: [] }, pipe = pipeOf(p);
  const send = e => { e.preventDefault(); const i = e.target.querySelector("input"); const v = i.value; i.value = ""; assistSend(p, v); };
  return html`<header><b>${t("Assist")}</b>${pipe ? html`<small>${pipe.name}</small>` : nothing}${c.msgs.length ? html`<button class="lnk" @click=${() => { p.chat = { ...c, msgs: [], cid: null }; }}>${t("Nieuw gesprek")}</button>` : nothing}</header>
    <div class="tdlist chat">
      ${!c.msgs.length ? html`<div class="tdempty"><ha-icon icon="mdi:comment-processing-outline"></ha-icon>${t("Vraag iets of geef een opdracht, zoals ‘Zet de lampen in de woonkamer aan’.")}</div>` : nothing}
      ${c.msgs.map(m => html`<div class=${classMap({ msg: true, me: !!m.me, err: !!m.err })}>${m.text}</div>`)}
      ${c.busy ? html`<div class="msg">${c.live || html`<span class="dots"><i></i><i></i><i></i></span>`}</div>` : nothing}
    </div>
    <form @submit=${send}><input type="text" autocomplete="off" placeholder=${t("Typ een bericht")} aria-label=${t("Typ een bericht")} ?disabled=${c.busy}><button type="submit" title=${t("Versturen")} ?disabled=${c.busy}><ha-icon icon="mdi:send"></ha-icon></button></form>`;
}

export const topbarStyles = bellStyles + `
  .npills{display:flex;align-items:center;gap:8px}
  .npills>.pill{height:46px}
  .npill{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-width:46px;padding:0 13px;color:var(--hc-ink);font:inherit;font-size:14px;font-weight:700;cursor:pointer}
  .npill ha-icon{--mdc-icon-size:19px}
  .npill.on{background:rgba(var(--hc-ink-rgb),.34)}
  .npill b{font-weight:700}
  .npills.editable>.pill{border-style:dashed;border-color:rgba(var(--hc-ink-rgb),.32)}
  .tbord{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end}
  .tbord>span{display:inline-flex;align-items:center;gap:4px;padding:3px;border-radius:999px;background:var(--hc-fill-2);border:1px solid var(--line);font-size:12px;font-weight:600}
  .tbord>span.off{opacity:.45}
  .tbord>span>ha-icon{--mdc-icon-size:16px;width:16px;height:16px;margin-left:2px}
  .tbord em{font-style:normal;margin-right:2px;white-space:nowrap}
  .f .tbord>span>button.mv{all:unset;box-sizing:border-box;padding:0;cursor:pointer;display:grid;place-items:center;width:24px;height:24px;border-radius:50%;color:var(--fg-2,var(--hc-ink-2))}
  .f .tbord>span>button.mv:hover{background:var(--hc-fill-5);color:var(--hc-ink)}
  .f .tbord>span>button.mv[disabled]{opacity:.25;cursor:default;background:none}
  .tbord .mv ha-icon{--mdc-icon-size:18px;width:18px;height:18px}
  .popup.tbp{width:min(720px,calc(100vw - 32px));max-width:none;padding-bottom:0}
  .tdcatch{position:fixed;inset:0;z-index:30}
  .tdrop{position:absolute;z-index:31;top:calc(40px + 46px + 10px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));right:var(--pad);width:min(400px,calc(100vw - 2 * var(--pad)));max-height:min(560px,calc(100vh - 140px));display:flex;flex-direction:column;border-radius:16px;background:rgba(var(--hc-pane-rgb),.72);backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);-webkit-backdrop-filter:blur(var(--hc-blur-strong)) saturate(1.3);border:1px solid var(--line);box-shadow:0 20px 50px rgba(var(--hc-shadow-rgb),calc(.35 * var(--hc-shadow-k)));animation:downT .25s var(--ease) both;overflow:hidden}
  .tdrop header{display:flex;align-items:baseline;gap:10px;padding:14px 16px 10px;flex:none}
  .tdrop header b{font-size:16px}
  .tdrop header small{font-size:12px;color:var(--fg-3);flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tdrop header .tdact{margin-left:auto;display:flex;gap:4px;align-self:center}
  .tdrop header .lnk{display:inline-flex;align-items:center;gap:5px;border:0;border-radius:999px;background:none;color:var(--fg-2);font:inherit;font-size:11.5px;font-weight:700;letter-spacing:1px;text-transform:uppercase;cursor:pointer;padding:5px 9px}
  .tdrop header .lnk ha-icon{--mdc-icon-size:16px}
  .tdrop header .lnk:hover{background:var(--hc-fill-3)}
  .tdrop header>small{flex:0 1 auto}
  .tdrop article.new{cursor:pointer}
  .tdrop .ndot{display:inline-block;width:7px;height:7px;margin-left:7px;border-radius:50%;background:var(--hc-alert);vertical-align:2px}
  .npill b.rd{opacity:.5;font-weight:600}
  .tdfoot{flex:none;padding:8px 10px 10px;border-top:1px solid var(--line)}
  .tdfoot button{width:100%;display:flex;align-items:center;gap:12px;padding:10px 12px;border:0;border-radius:var(--hc-radius-lg);background:none;color:var(--hc-ink);font:inherit;text-align:left;cursor:pointer}
  .tdfoot button:hover{background:var(--hc-fill-3)}
  .tdfoot ha-icon{--mdc-icon-size:22px;flex:none}
  .tdfoot ha-icon.go{--mdc-icon-size:20px;color:var(--fg-3)}
  .tdfoot span{flex:1;min-width:0;display:flex;flex-direction:column;font-size:14px;font-weight:700}
  .tdfoot small{font-size:12px;font-weight:500;color:var(--fg-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .tdrop header .lnk:hover{color:var(--hc-ink)}
  .tdlist{overflow:auto;overscroll-behavior:contain;padding:0 10px 10px;display:flex;flex-direction:column;gap:6px;scrollbar-width:thin}
  .tdrop article{padding:11px 12px;border-radius:var(--hc-radius-lg);background:var(--hc-fill-1)}
  .tdrop .nt{display:flex;gap:8px;align-items:flex-start}
  .tdrop .nt b{flex:1;font-size:14px;line-height:1.3}
  .tdrop .x{flex:none;width:28px;height:28px;margin:-4px -4px 0 0;border:0;border-radius:50%;background:none;color:var(--fg-2);display:grid;place-items:center;cursor:pointer}
  .tdrop .x:hover{background:var(--hc-fill-4);color:var(--hc-ink)}
  .tdrop .x ha-icon{--mdc-icon-size:18px}
  .tdrop .nm{font-size:13px;color:var(--fg-2);line-height:1.45;margin-top:4px;overflow-wrap:anywhere}
  .tdrop .nm p{margin:0}
  .tdrop .nm a{color:var(--hc-ink)}
  .tdrop article small{display:block;font-size:11.5px;color:var(--fg-3);margin-top:6px}
  .tdempty{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;padding:24px 18px 28px;font-size:13px;color:var(--fg-2);line-height:1.45}
  .tdempty ha-icon{--mdc-icon-size:28px;opacity:.7}
  .tdrop.assist{height:min(520px,calc(100vh - 140px))}
  .tdrop .chat{flex:1}
  .tdrop .msg{max-width:85%;align-self:flex-start;padding:9px 13px;border-radius:16px 16px 16px 4px;background:var(--hc-fill-3);font-size:14px;line-height:1.4;white-space:pre-wrap;overflow-wrap:anywhere}
  .tdrop .msg.me{align-self:flex-end;border-radius:16px 16px 4px 16px;background:var(--hc-ui-accent);color:var(--hc-ink)}
  .tdrop .msg.err{background:color-mix(in srgb, var(--hc-ui-accent) 18%, transparent);color:color-mix(in srgb, var(--hc-ui-accent) 49%, var(--hc-ink))}
  .tdrop .dots{display:inline-flex;gap:4px;padding:4px 0}
  .tdrop .dots i{width:6px;height:6px;border-radius:50%;background:var(--hc-ink);opacity:.5;animation:blink 1s ease-in-out infinite}
  .tdrop .dots i:nth-child(2){animation-delay:.15s}
  .tdrop .dots i:nth-child(3){animation-delay:.3s}
  .tdrop form{display:flex;gap:8px;padding:10px;border-top:1px solid var(--line);flex:none}
  .tdrop form input{flex:1;min-width:0;border:0;border-radius:999px;padding:11px 16px;background:rgba(var(--hc-shade-rgb),.25);color:var(--hc-ink);font:inherit;font-size:14px;outline:none}
  .tdrop form input:focus{box-shadow:inset 0 0 0 1px var(--hc-fill-7)}
  .tdrop form button{flex:none;width:42px;height:42px;border:0;border-radius:50%;background:var(--hc-ui-accent);color:var(--hc-ink);display:grid;place-items:center;cursor:pointer}
  .tdrop form button:disabled{opacity:.5;cursor:default}
  .tdrop form button ha-icon{--mdc-icon-size:19px}
  @media (max-width:900px){
    .npill{min-width:44px;padding:0 12px}
    .npill b{font-size:13px}
    .tdrop{position:fixed;z-index:43;top:calc(20px + 46px + 10px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)));left:var(--pad);right:var(--pad);width:auto;max-height:calc(100% - 150px - var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) - var(--sb))}
    .tdrop.assist{height:calc(100% - 150px - var(--safe-area-inset-top, env(safe-area-inset-top, 0px)) - var(--sb))}
  }
`;
