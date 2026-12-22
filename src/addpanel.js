// Adding a card in the studio (the settings next to the real page): the steps sit in the side panel instead of in a popup
// over the shrunken page, and the new card stands on the page in the preview while you set it up. Nothing is stored until
// Add: the preview gets a trial copy of the settings with the card in it (addTrial). The steps themselves are the same as in
// the popup HaCasa has inside a Lovelace dashboard (addPopup in edit.js, cardForm in popups.js); they ask inSide() where they are.
// Setting up a card that is there already (pop.editing) uses the same side panel and form, but like the page settings: every
// change goes straight into the studio's draft, so the card on the page is the preview, and Undo and Done work as everywhere.
import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { studioOn } from "./studio.js";
import { isPhone } from "./util.js";
import { applyGlobal } from "./card-globals.js";
import { addPopup, CARD_TYPES } from "./edit.js";
import { addForm, entityOf, previewTemplates } from "./popups.js";
import { templateInstance, homeCards, showsByItself } from "./cards.js";

/** in the studio: the steps go in the side panel (on a small tablet the sheet at the bottom). A phone has no room for both, so it keeps the popup, like HaCasa inside a Lovelace dashboard (no studio) */
export const inSide = p => !p.preview && !!p.settings && studioOn(p) && !isPhone();
/** one of the steps of adding a card (the action card has its own, larger editor) */
export const isAdd = pop => !!pop && (pop.type === "add" || !!pop.adding || !!pop.editing);
export const addPage = pop => pop.editing?.page ?? pop.adding?.page ?? pop.key;
export const addOpen = p => !!p.sadd && inSide(p) && p.spage?.key === addPage(p.sadd);
/** popups that need the whole window: they open over the studio, not in its preview */
export const fullPop = pop => ["photopick", "actionCard", "tpl"].includes(pop?.type);   // tpl: edits the settings draft, which the preview doesn't have (#329)

const pageName = (p, key) => key === "home" ? t("Startpagina") : p.rooms.find(r => r.id === key)?.name || key;

export function openAdd(p, pop) {
  const key = addPage(pop), was = p.sadd, at = x => [x?.type, x?.step, x?.kind, x && addPage(x), x?.editing?.key].join("|");
  if (!was) p.pvLive = false;   // the card lands in the row of Edit, not in Preview
  p.sadd = pop; p.popup = null; p.sopen = true; p.sq = ""; p.thEd = null; p.pvPage = key; peek(p, null, true);
  if (p.spage?.key !== key || !was) p.spage = { type: "page", key };   // Back leads there, with the page as it is then
  if (at(was) !== at(pop)) requestAnimationFrame(() => { const c = p.shadowRoot?.querySelector(".settings.side .scols"); if (c) c.scrollTop = 0; });
  if (pop.editing) commitEdit(p, was);
  p.requestUpdate();
}
/** back to the page's settings, or to the part of the settings a card's settings were opened from */
export function closeAdd(p) {
  const pop = p.sadd, key = pop && addPage(pop), from = pop?.editing?.from; p.sadd = null; peek(p, null, true);
  if (from && !from.page) { p.spage = null; p.sopen = from.open; } else if (key) p.spage = { type: "page", key };
}

/* ---------- a card that is there already ---------- */
/** the card on a page as you see it there (not one that is hidden), by its key or by one of its entities */
const cardOn = (p, page, id) => { const hid = isHid(p, page); return p.pageCards(page).find(c => (c.key === id || c.alias?.includes(id) || (c.key === "climate" && page === "home" && id === p.home?.climate?.entity_id)) && !hid(c.key)) || null; };
/** a card's settings that were just opened as a popup (panel.js openCardForm): into the side panel, with the page that has the card */
export function toSide(p, from) {
  const pop = p.popup; if (!pop?.form || pop.adding || !inSide(p)) return;
  const id = entityOf(pop), was = p.sadd?.editing, here = p.studioKey(), page = [here, "home", ...p.rooms.map(r => r.id)].find(k => cardOn(p, k, id)) || here;
  p.openPopup({ ...pop, menu: false, editing: { page, key: id, from: was?.from || from || { page: !!p.spage, open: !!p.sopen } } });
}
const madeOf = (p, id) => { const m = /^(group|graph):(.+)$/.exec(id || ""); return m ? { kind: m[1] + "s", def: (p.config[m[1] + "s"] || []).find(g => g.id === m[2]) || null } : null; };
const sigOf = (p, id) => JSON.stringify([(p.config.cards || {})[id] || null, madeOf(p, id)?.def || null]);
/** what was changed in the form goes into the draft, as one step to undo */
function commitEdit(p, was) {
  const pop = p.sadd, id = entityOf(pop);
  if (was?.editing?.key === pop.editing.key && (pop.draft !== was.draft || pop.gd !== was.gd) && !p.notLoaded()) {
    const { g, cfg } = clean(pop.draft || (p.config.cards || {})[id]), m = madeOf(p, id), cards = { ...(p.userConfig?.cards || {}) };
    if (cfg) cards[id] = cfg; else delete cards[id];
    const made = m?.def && pop.gd && JSON.stringify(pop.gd) !== JSON.stringify(m.def);
    if (g || made || JSON.stringify(cfg || null) !== JSON.stringify((p.config.cards || {})[id] || null)) {   // a new, empty action button is nothing to store yet
      let patch = { cards, ...(made ? { [m.kind]: (p.userConfig?.[m.kind] || p.config[m.kind]).map(x => x.id === pop.gd.id ? pop.gd : x) } : {}) };
      if (g) patch = applyGlobal({ ...(p.userConfig || {}), ...patch }, g);
      p.saveUser(patch); if (g) p.draft = applyGlobal(p.draft, g);   // as saveGlobal: what was emptied stays empty
    }
    if (g) { const { _g, ...draft } = pop.draft; p.sadd = { ...pop, draft }; }
  }
  p.sadd = { ...p.sadd, sig: sigOf(p, id) };
}
/** undone, or put back from the list of changes: the form follows what the settings say now. A card that is gone closes it */
export function fitEdit(p) {
  const pop = p.sadd; if (!pop?.editing) return;
  const id = entityOf(pop), m = madeOf(p, id);
  if (m ? !m.def : /^(tpl|agenda):/.test(id || "") && !(p.config.cards || {})[id] && !Object.values(p.config.pages || {}).some(pc => pc?.add?.includes(id))) { closeAdd(p); return; }
  const a = pop.a && p.rooms.flatMap(r => r.ents.appliances).find(x => x.device === pop.a.device); if (a && a !== pop.a) p.sadd = { ...p.sadd, a };   // as it is now: its appliance features can be switched off and on again
  if (pop.sig !== sigOf(p, id)) p.sadd = { ...p.sadd, draft: undefined, gd: undefined, sig: sigOf(p, id) };
}
/** the card was hidden or taken off the page with the buttons on it */
export const leaveCard = (p, page, key) => { if (p.sadd?.editing?.page === page && cardOn(p, page, p.sadd.editing.key)?.key === key) closeAdd(p); };
/** not on a page right now: the form shows the card itself */
export const isLoose = (p, pop) => !!pop.editing && !cardOn(p, pop.editing.page, pop.editing.key);
/** Reset: everything chosen for this card goes, not what it is (a template's text and entity) */
export function resetCard(p, pop, cur) {
  const keep = Object.fromEntries(["once", "fields", "noAppliance"].filter(k => cur[k] !== undefined).map(k => [k, cur[k]]));
  p.openPopup({ ...pop, draft: keep, act: null });
}

/** the pointer on a device in the list: its card stands on the page meanwhile */
export function peek(p, id, now = false) {
  clearTimeout(p._peekT);
  const set = () => { if ((p._addPeek || null) !== id) { p._addPeek = id; p.requestUpdate(); } };
  if (now) set(); else p._peekT = setTimeout(set, id ? 110 : 160);
}

/* ---------- where it goes ---------- */
const isHid = (p, page) => { const h = new Set(p.pageCfg(page).hidden || []); return k => h.has(k); };
/** the cards on the page in your own order, without the new one */
function rowOf(p, page, key) { const hid = isHid(p, page); return p.orderCards(p.pageCards(page), p.pageCfg(page).order).map(c => c.key).filter(k => k !== key && !hid(k)); }
/** the page's order with the card at place `at` of what is on the page (no place: at the end) */
function orderWith(p, page, key, at) {
  const pc = p.pageCfg(page), own = [...new Set([...(pc.order || []), ...p.orderCards(p.pageCards(page), pc.order).map(c => c.key)])].filter(k => k !== key), row = rowOf(p, page, key);
  if (at == null || at >= row.length) own.push(key); else own.splice(own.indexOf(row[at]), 0, key);
  return own;
}
/** a card the panel makes of an entity can have a key of its own (a plug with its meter is one card per device) */
const cardKey = (p, id) => p._ghostAlias?.id === id ? p._ghostAlias.key : id;

/** a place in the row, for the form: one row with the place and two arrows */
export function placeRow(p, pop, row) {
  const a = pop.adding, n = rowOf(p, a.page, cardKey(p, entityOf(pop))).length, at = Math.min(a.at ?? n, n), go = v => p.openPopup({ ...pop, adding: { ...a, at: v >= n ? undefined : v } });
  return row(t("Plek in de rij"), html`<div class="placer"><b>${t("{a} van {b}", { a: at + 1, b: n + 1 })}</b>
    <button title=${t("Naar voren")} aria-label=${t("Naar voren")} ?disabled=${at === 0} @click=${() => go(at - 1)}><ha-icon icon="mdi:chevron-left"></ha-icon></button>
    <button title=${t("Naar achteren")} aria-label=${t("Naar achteren")} ?disabled=${at === n} @click=${() => go(at + 1)}><ha-icon icon="mdi:chevron-right"></ha-icon></button></div>`, t("slepen in het voorbeeld kan ook"));
}

/* ---------- what it stores ---------- */
/** a card's draft without its empty parts; g = the settings for the whole panel it changes */
function clean(draft = {}) {
  const { _g, ...rest } = draft, acts = (rest.actions || []).filter(x => x && x.label && x.service), cfg = { ...rest, actions: acts.length ? acts : undefined };
  return { g: _g, cfg: Object.values(cfg).some(v => v !== undefined) ? cfg : null };
}
/** everything adding the card changes in the settings, as one patch: one step to undo */
function patchOf(p, { id, a, cfg, gd }) {
  const ha = a.place === "ha" && a.page !== "home", pc = p.pageCfg(a.page), pages = { ...(p.userConfig?.pages || {}) }, np = { ...pc };
  if (a.unhide) np.hidden = (pc.hidden || []).filter(k => k !== id);
  else if (!a.made && !(ha && showsByItself(p, id))) np.add = [...new Set([...(pc.add || []), id])];
  np.order = orderWith(p, a.page, cardKey(p, id), a.at);
  pages[a.page] = np;
  if (a.hideOther && a.other && !ha) { const o = p.pageCfg(a.other); pages[a.other] = { ...o, hidden: [...new Set([...(o.hidden || []), id])] }; }
  return { pages, ...(cfg ? { cards: { ...(p.userConfig?.cards || {}), [id]: cfg } } : {}), ...(a.made ? { [a.made]: [...(p.userConfig?.[a.made] || p.config[a.made] || []), { ...gd, room: a.page }] } : {}) };
}
/** Add: the card goes into the studio's draft (Done saves it); only moving it to another area in Home Assistant is immediate */
export async function commitAdd(p, { id, draft, gd, adding, more }) {
  if (p.notLoaded()) return;
  const { g, cfg } = clean(draft);
  try {
    if (g) await p.saveGlobal(g);
    if (adding.place === "ha" && adding.page !== "home") await p.hass.callWS({ type: "config/entity_registry/update", entity_id: id, area_id: adding.page });
    await p.saveUser({ ...more, ...patchOf(p, { id, a: adding, cfg, gd }) });
  } catch (e) { console.warn("[hacasa-nova] adding a card failed", e); p.showToast(t("Opslaan mislukt")); return; }
  p._addDone = { page: adding.page, key: cardKey(p, id) }; clearTimeout(p._addDoneT); p._addDoneT = setTimeout(() => { p._addDone = null; p.requestUpdate(); }, 6000);
  closeAdd(p); p.showToast(t("Kaart toegevoegd"), 2500, "ok");
}

/* ---------- the card in the preview ---------- */
/** what is being added right now: the form's card, the template being written, the device under the pointer, or just its place */
function planOf(p) {
  const pop = p.sadd, page = addPage(pop);
  if (pop.adding) { const id = entityOf(pop); return { page, id, a: pop.adding, draft: pop.draft || (p.config.cards || {})[id] || {}, gd: pop.gd }; }
  if (pop.step === 3 && pop.pick === "new") { const { entity, keep, ...once } = pop.nt || {}; return { page, id: "tpl:once:new", a: { page, at: pop.at }, draft: { once, fields: { entity } } }; }
  if (p._addPeek) return { page, id: p._addPeek, a: { page }, draft: (p.config.cards || {})[p._addPeek] || {}, peek: true };
  return { page };
}
/** the settings as they would be with the card added, for the preview; null when no card is being added. Kept until something
 *  it is made of changes, so the preview only rebuilds its page then */
export function addTrial(p) {
  if (!addOpen(p) || p.sadd.editing) return null;   // a card that is there already: its changes are in the settings themselves
  const k = [p.sadd, p._addPeek, p.userConfig, p.config, p._ghostAlias];
  if (!p._trial0 || k.some((x, i) => x !== p._trial0.k[i])) {
    const pl = planOf(p); let v = { page: pl.page, key: null };
    if (pl.id) {
      const { g, cfg } = clean(pl.draft), made = pl.a.made;
      let u = { ...(p.userConfig || {}), ...patchOf(p, { id: pl.id, a: { ...pl.a, place: undefined, hideOther: undefined }, cfg, gd: made ? { ...pl.gd, room: pl.page } : null }) };
      if (g) u = applyGlobal(u, g);
      const config = p.configWith(u); if (config.templates) config.templates = config.templates.map((x, i) => ({ ...x, id: x.id || "tpl" + i }));   // as subscribeTemplates does
      v = { page: pl.page, id: pl.id, key: cardKey(p, pl.id), peek: !!pl.peek, config, cfg };
    }
    p._trial0 = { k, v };
  }
  const v = p._trial0.v; if (!v.id) return v;
  // its templates, each rendered once by Home Assistant: they are not subscribed to before the card is stored
  const c = v.cfg || {}, m = v.id.startsWith("tpl:") ? templateInstance({ hass: p.hass, config: v.config }, v.id) : null;
  if (!m && !c.tplState && !c.tplSub && !c.tplFoot) return v;
  const out = previewTemplates(p, v.id, m ? { tplState: m.state, tplSub: m.label } : c);
  return { ...v, templates: { ...p.templates, [m ? v.id : "card:" + v.id]: out } };
}
/** what the preview's row marks: the new card, or the place it goes (edit.js editStrip) */
export function markOf(p, tr) {
  if (tr) return { page: tr.page, key: tr.key, tag: tr.peek ? t("Deze?") : t("Nieuw"), peek: tr.peek, ghost: !!tr.key, have: new Set(p.pageCards(tr.page).map(c => c.key)) };
  if (addOpen(p) && p.sadd.editing) { const { page, key } = p.sadd.editing; return { page, key: cardOn(p, page, key)?.key || key, sel: true }; }
  return p._addDone ? { ...p._addDone, tag: t("Nieuw") } : null;
}
/** the new card under its own key on the page: a card made of a whole device has another key than the entity that was picked */
export function learnKey(p, pv, tr) {
  if (!tr?.id || p._ghostAlias?.id === tr.id) return;
  const keys = pv.pageCards(tr.page).map(c => c.key); if (keys.includes(tr.id)) return;
  const have = new Set(p.pageCards(tr.page).map(c => c.key)), key = keys.find(k => !have.has(k));
  if (key) { p._ghostAlias = { id: tr.id, key }; p.requestUpdate(); }
}

/** the row in the preview changed (a card dragged, moved or hidden) while a card is being added: the preview's page has the
 *  new card in it, so that part stays out of what is saved and only changes its place */
export function savePageFrom(p, page, cfg, ...rest) {
  const tr = addTrial(p), real = p.pageCfg(page);
  if (!tr?.key || tr.page !== page || !cfg) { if (p.spage?.key === page && p.spage.draft) p.spage = { type: "page", key: page }; return p.savePage(page, cfg, ...rest); }   // page settings with an older copy of the row would put it back
  const was = tr.config.pages?.[page] || {}, out = { ...real };
  for (const k of new Set([...Object.keys(cfg), ...Object.keys(was)])) if (cfg[k] !== was[k]) out[k] = cfg[k];
  if (cfg.hidden !== was.hidden && (real.hidden || []).includes(tr.key)) out.hidden = [...new Set([...(cfg.hidden || []), tr.key])];
  if (cfg.order && cfg.order !== was.order) {
    const now = rowOf(p, page, tr.key), row = cfg.order.filter(k => k === tr.key || now.includes(k)), i = row.indexOf(tr.key), at = i >= row.length - 1 ? undefined : i, pop = p.sadd;
    p.sadd = pop.adding ? { ...pop, adding: { ...pop.adding, at } } : { ...pop, at };
    out.order = row.filter(k => k !== tr.key).join("\n") === now.join("\n") ? real.order : cfg.order.filter(k => k !== tr.key);   // only the new card moved: nothing to save yet
  }
  return Object.keys(out).every(k => out[k] === real[k]) ? Promise.resolve() : p.savePage(page, out, ...rest);
}

/* ---------- the side panel ---------- */
const STEPS = () => [t("Soort"), t("Kiezen"), t("Instellen")];
/** the parts of the side panel while adding a card (settings.js puts them in its frame) */
export function addSide(p, cat) {
  if (p.sadd.editing) return editSide(p, cat);
  const pop = p.sadd, page = addPage(pop), type = CARD_TYPES.find(x => x.id === (pop.kind || pop.adding?.back?.kind)), form = !!pop.adding, step = form ? 3 : pop.step || 1;
  p._addBtn = null;
  const body = form ? addForm(p, pop) : addPopup(p, pop), btn = p._addBtn;   // the form says what its Add button does
  const back = step === 1 ? closeAdd : form ? () => p.openPopup(pop.adding.back) : () => p.openPopup({ ...pop, step: step - 1, q: "" });
  const backTo = step === 1 ? pageName(p, page) : (form ? pop.adding.back?.step === 2 : step === 3) && type ? t(type.label) : t("Kaart toevoegen");
  const title = step === 1 ? t("Kaart toevoegen") : form ? pop.draft?.name || pop.gd?.name || pop.adding.label : step === 3 ? t("Nieuwe templatekaart") : t(type?.label || "Kaart toevoegen");
  const sub = step === 1 ? t("Kies een soort, of zoek meteen het apparaat") : btn?.none ? t("De kaart komt in het voorbeeld zodra je hieronder hebt gekozen") : form ? t("De kaart staat al in het voorbeeld; hij komt op de pagina zodra je op Toevoegen tikt") : step === 3 ? t("Tekst en label zijn Jinja-templates; Home Assistant rendert ze live") : type?.roomKey ? t("Van welke ruimte?") : type?.id === "tpl" ? t("Een nieuwe templatekaart, of een uit je bibliotheek") : t("Kies een apparaat of entiteit");
  return {
    body: html`<button class="sback pgback" @click=${() => back(p)}><ha-icon icon="mdi:chevron-left"></ha-icon>${backTo}</button>
      <div class="shead addh"><div><h2>${title}</h2><p>${sub}</p>
        <ol class="addst">${STEPS().map((l, i) => html`<li class=${i + 1 === step ? "on" : i + 1 < step ? "done" : ""} aria-current=${i + 1 === step ? "step" : nothing}>${l}</li>`)}</ol></div></div>
      <div class="scols">${body}</div>`,
    foot: html`${btn?.why ? html`<span class="addwhy">${btn.why}</span>` : nothing}<span class="sp"></span>
      <button @click=${() => closeAdd(p)}>${t("Annuleren")}</button>
      ${btn ? html`<button class="primary" ?disabled=${!btn.ok} @click=${btn.go}>${t("Toevoegen")}</button>` : nothing}`,
  };
}
/** the settings of a card that is there already: the footer stays the one of the settings (Undo, the changes, Done) */
function editSide(p, cat) {
  const pop = p.sadd, { page, key, from } = pop.editing, id = entityOf(pop), draft = pop.draft || (p.config.cards || {})[id] || {}, s = p.hass.states[id], loose = isLoose(p, pop);
  const name = draft.name || (pop.gd || madeOf(p, id)?.def)?.name || (cardOn(p, page, key) || homeCards(p, p.home, true).find(c => c.key === key))?.label || s?.attributes.friendly_name || t("Kaart");
  return {
    body: html`<button class="sback pgback" @click=${() => closeAdd(p)}><ha-icon icon="mdi:chevron-left"></ha-icon>${from?.page ? pageName(p, page) : from?.open ? cat : t("Instellingen")}</button>
      <div class="shead addh"><div><h2>${name}</h2><p>${loose ? t("Deze kaart staat nu niet op de pagina; hieronder zie je een voorbeeld") : t("Wat je verandert zie je meteen in het voorbeeld")}</p></div></div>
      <div class="scols">${addForm(p, pop)}</div>`,
  };
}
/** the button at the top of a page's settings */
export const addButton = (p, key) => html`<button class="addcard" @click=${() => p.openPopup({ type: "add", key })}><ha-icon icon="mdi:plus"></ha-icon><span>${t("Kaart toevoegen")}</span><ha-icon icon="mdi:chevron-right"></ha-icon></button>`;

export const addStyles = `
  .studio .settings.side .addcard{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:0 14px;margin-bottom:8px;border:0;border-radius:var(--hc-radius-lg);background:var(--hc-ink);color:var(--hc-ink-inverse);font:inherit;font-size:14.5px;font-weight:600;text-align:left;cursor:pointer}
  .studio .settings.side .addcard span{flex:1}
  .studio .settings.side .addcard ha-icon{flex:none;--mdc-icon-size:21px}
  .studio .settings.side .shead.addh>div{flex:1;min-width:0}
  .studio .settings.side .addst{list-style:none;display:flex;gap:6px;margin:14px 0 0;padding:0}
  .studio .settings.side .addst li{flex:1;padding-top:8px;border-top:4px solid var(--hc-line);border-radius:2px;font-size:12px;font-weight:600;color:var(--fg-3)}
  .studio .settings.side .addst li:is(.on,.done){border-top-color:var(--hc-ink)}
  .studio .settings.side .addst li.on{color:var(--hc-ink)}
  .studio .settings.side .sbar .addwhy{font-size:12.5px;font-weight:500;line-height:1.35;color:var(--fg-2);min-width:0}
  .studio .settings.side .sbar>button:disabled{cursor:default}
  /* the steps themselves: what the popup shows, laid out for the panel's width */
  .settings .popup.pinline.sadd{padding:0 0 10px;border:0;background:none}
  .settings .popup.pinline.sadd .sinput{border-radius:var(--hc-radius-lg)}
  .settings .popup.pinline.sadd .sinput input{height:auto;padding:0;border:0;border-radius:0;background:none!important;box-shadow:none;font-size:15px}
  .studio .settings.side .addh+.scols{overflow-x:hidden}
  .settings .popup.pinline.sadd .form .grp .f{background:none!important}
  .settings .popup.pinline.sadd .form .f:has(>input[type=checkbox]){grid-template-columns:minmax(0,1fr) auto}
  .settings .popup.pinline.sadd .form>:is(.grp,.morebtn){margin-left:0;margin-right:0}
  .settings .popup.pinline.sadd .form>.morebtn{margin-bottom:8px}
  .settings .popup.pinline.sadd .glbl{margin:20px 2px 8px;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--fg-2)}
  .settings .popup.pinline.sadd .pages.types{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:0}
  .settings .popup.pinline.sadd .pages.types button{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:10px;min-height:84px;height:auto;padding:12px;border:0;border-radius:var(--hc-radius-lg);background:var(--lst);color:inherit;font:inherit;font-size:13.5px;font-weight:600;line-height:1.25;letter-spacing:0;text-transform:none;text-align:left;cursor:pointer;overflow-wrap:anywhere}
  .settings .popup.pinline.sadd .pages.types button ha-icon{--mdc-icon-size:23px}
  .settings .popup.pinline.sadd :is(.pages.types button,ul.ents li.tap):hover{background:var(--hc-fill-3)}
  .settings .popup.pinline.sadd ul.ents{display:flex;flex-direction:column;gap:4px;padding:0}
  .settings .popup.pinline.sadd ul.ents li{min-height:54px;box-sizing:border-box;margin:0;padding:8px 14px;border:0;border-radius:var(--hc-radius-lg);background:var(--lst);font-size:14.5px}
  .settings .popup.pinline.sadd ul.ents li small{font-family:inherit;font-size:12px;overflow-wrap:anywhere}
  .settings .popup.pinline.sadd ul.ents li.dim{opacity:1;color:var(--fg-3)}
  .settings .popup.pinline.sadd ul.ents li .val{font-weight:500}
  .settings .popup.pinline.sadd .grp{margin:0 0 8px;border-radius:var(--hc-radius-lg);background:var(--lst);overflow:hidden}
  .settings .popup.pinline.sadd .grp>.sh{margin:0;padding:14px 16px 2px;font-size:13px;font-weight:600;letter-spacing:0;text-transform:none}
  .settings .popup.pinline.sadd .grp>.f+.f{border-top:1px solid var(--sep)}
  .settings .popup.pinline.sadd .grp>:is(.act,.addbtn,.coll){box-sizing:border-box;width:calc(100% - 24px);margin:8px 12px 12px}
  .settings .popup.pinline.sadd>.form>.f{border-radius:var(--hc-radius-lg);background:var(--lst);margin-bottom:8px}
  .settings .popup.pinline.sadd>.form>.f+.f{border-top:0}
  .settings .popup.pinline.sadd .morebtn{display:flex;align-items:center;gap:12px;width:100%;height:auto;min-height:56px;padding:8px 14px 8px 16px;border:0;border-radius:var(--hc-radius-lg);background:var(--lst);color:inherit;font:inherit;font-size:14.5px;font-weight:600;letter-spacing:0;text-transform:none;text-align:left;cursor:pointer}
  .settings .popup.pinline.sadd .morebtn span{flex:1;min-width:0}
  .settings .popup.pinline.sadd .morebtn small{display:block;font-size:12.5px;font-weight:500;color:var(--fg-3)}
  .settings .popup.pinline.sadd .morebtn ha-icon{flex:none;--mdc-icon-size:20px;opacity:.6}
  .settings .popup.pinline.sadd .pv.loose{position:static;margin:0 0 14px;padding:0;border:0;background:none;box-shadow:none;backdrop-filter:none}
  .settings .popup.pinline.sadd .placer{display:flex;align-items:center;gap:8px}
  .settings .popup.pinline.sadd .placer b{margin-right:auto;font-weight:500}
  .settings .popup.pinline.sadd .placer button{display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:var(--hc-fill-3);color:inherit;cursor:pointer}
  .settings .popup.pinline.sadd .placer button:disabled{opacity:.35;cursor:default}
  /* in the preview: the place the card goes to, and the card itself */
  .ecard.eslot>.card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;outline:3px dashed #8fb4ff;outline-offset:-3px;background:rgba(47,111,228,.3);color:white;font-size:16px;font-weight:700;text-align:center}   /* literal: the studio's own highlight blue, as .shl */
  .ecard.eslot>.card>*{opacity:1}
  .ecard.eslot>.card ha-icon{--mdc-icon-size:28px}
  .ecard.enew>.card{outline:4px solid #2f6fe4;outline-offset:0}   /* literal: the studio's own highlight blue, as .shl */
  .ecard .etag{position:absolute;left:16px;top:-15px;z-index:5;height:30px;padding:0 13px;border-radius:999px;background:#2f6fe4;color:white;display:grid;place-items:center;font-size:13px;font-weight:700;pointer-events:none}   /* literal: the studio's own highlight blue, as .shl */
`;
