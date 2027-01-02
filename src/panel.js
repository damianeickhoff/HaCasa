// HaCasa Nova: a Home Assistant custom panel (panel_custom) that builds a home view and one
// page per area, straight from the area/device/entity registries.
import { ACTION_CARD_PREFIX } from "./action-card.js";
import { loadCalendarColors } from "./calendar.js";
import { wantedCalendars, isAgenda } from "./agenda-card.js";
import { labHass, labConfig, labUpdate, labShowAll, labLayout, labLayoutDone } from "./lab.js";
import { blurredBg, holdHass, takeHass } from "./perf.js";
import { applyParts } from "./parts.js";
import { applyTheme, themeTokens } from "./themes.js";
import { t, locale, setLang, setTimeFormat, pickLang, inText, hourLabel } from "./i18n.js";
import { setPlugTimer } from "./plugtimer.js";
import { widgetSpot } from "./widgets.js";
import { LitElement, html, nothing } from "lit";
import { classMap } from "lit/directives/class-map.js";
import { keyed } from "lit/directives/keyed.js";
import { styles } from "./styles.js";
import { liveLayer, dimOf, blurOf, washOf, flatWash } from "./livephoto.js";
import { ROOM_PHOTO, HOME_PHOTO, homeOwn, bgList, lookOf } from "./pagebg.js";
import { situationOf, orderBySituation, nightShown, nightAlert } from "./situation.js";
import { warningItem } from "./weather-info.js";
import { buildRooms, buildHome, name } from "./model.js";
import { activeFirst } from "./active.js";
import { dynPage, usualOrder, logUse, roomLabel, followTick, forgotItems } from "./dynamic.js";
import { lightCard, switchCard, mediaCard, coverCard, climateCard, sensorCard, stripCard, fanCard, lockCard, vacuumCard, humidifierCard, roomScenesCard, roomCameraCard, applianceCard, templateCard, homeCards, condText, condIcon, condSvg, wasteSentence, ico, wxExpect, groupCard, condHidden, valueCard, addedCard, templateInstances, templateInstance } from "./cards.js";
import { editStrip, editBar, editTools, canEdit, movedOrder } from "./edit.js";
import { renderPopup, moreItems, commitPage } from "./popups.js";
import { inSide, isAdd, openAdd, addOpen, addTrial, fullPop, toSide, fitEdit } from "./addpanel.js";
import { noteError } from "./errlog.js";
import { renderSettings, loadUserConfig, saveUserConfig, watchUserConfig, mergeConfig, diffConfig, USER_DATA_KEY } from "./settings.js";
import { viewing, setView, isAdmin, copyMineTo, profilesOn, personalChanges, sharedChanges, applyToAll, storing } from "./profiles.js";
import { applyGlobal } from "./card-globals.js";
import { setupPatch } from "./setup.js";
import { keepFresh } from "./fresh.js";
import { topPills, topDrop, sideRoom } from "./topbar.js";
import { wasteOut } from "./waste-card.js";
import { keepDraft, draftOffer, forgetDraft, diffList } from "./unsaved.js";
import { renderPage, PAGES, PAGE_ALIAS, PAGE_URL, pageKey, LIB_PAGES, OVERVIEW_PAGES, pageMode } from "./pages.js";
import { slidesLayer } from "./integrations/photolib.js";
import { nowPlaying } from "./nowplaying.js";
import { subscribeNotifications, hourlyToday } from "./extras.js";
import { saverScreen, saverTick, saverWoke, saverWatch } from "./saver.js";
import { sunAt, homeAt } from "./astro.js";
/** is the sun up? sun.sun, else worked out from the home's location */
const sunUp = p => { const s = p.hass.states["sun.sun"]; return s ? s.state === "above_horizon" : sunAt(new Date(), ...homeAt(p)).alt > -0.83; };
import { fetchEvents, fetchHistory, nextEvent, birthdayDays, applianceState, applianceEnd, tickerCalendars, eventTime } from "./extras2.js";
import { settleTemp, isHidden, pressDir, label, cardCfg, APPLIANCE_ACTIVE, applianceIcon, condHiddenBy, deviceHidden, anyIco, inkIco, wxDays } from "./cards.js";
import { wxIcon, wxDefs, sky, nightAt, nightCond, condNow } from "./sky.js";
import { attentionTimed } from "./attention.js";
import { renderPills, pillTemplates } from "./pills.js";
import { iconPicker } from "./iconpicker.js";
import { loadIconPacks } from "./iconpacks.js";
import { quickRow, watchTriggers, presetCard, selfUpdate } from "./features.js";
import { searchBar, openFor } from "./search.js";
import { graphCard } from "./graph.js";
import { fetchNumeric, thin, batteryEta, modeList, toggleMode } from "./extras3.js";
import { airCard, enCfg, oneEnergy } from "./cards2.js";
import { deviceName } from "./model.js";
import { setViewport, vpW, vpH, vpPhone, vpSmall, isPhone, rectOf } from "./util.js";
import { withLook, lookKind } from "./looks.js";
import { VERSION, BASE, TAG, icon, slug, isOn, unavailable, isDown, comfort, humidityText, greeting, clock, relTime, navigate, num, sinceText } from "./util.js";
import { ghost, tw, afterRender, setMotion } from "./motion.js";
import { imageSrc } from "./photopick.js";
import { abstractTone, abstractLayer } from "./abstract.js";
import { isLand } from "./saver-land.js";
import { planesLayer } from "./planes-draw.js";
import { festLayer, festRow, festTop, festGarland, festHat, festDate, festWish } from "./fest.js";
import { setWxStyle, wxStyleOf } from "./sky.js";
import { offerUpdate } from "./updatepop.js";
import { renderStudio, syncPreview, dropPreview, studioOn, studioKey } from "./studio.js";

/** numbers with their unit (6,8 kWh · 50% · 12 min · 14:02) rendered white inside a notice */
const emph = text => { const parts = String(text ?? "").split(/(\d+(?:[.,:]\d+)?(?:\s?(?:%|kWh|W|kW|°C?|min|uur|u|×))?)/g); return parts.map((x, i) => i % 2 ? html`<b>${x}</b>` : x); };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/** "Thuis." -> Thuis + an accent dot; any other title stays as it is */
const brandTitle = s => html`<span class="bt">${s}</span>`;

/** when the next event is, for the ticker: "14:00" or "all day" today, "tomorrow 14:00", "friday" (all day) further out.
 *  One that already started (a holiday since yesterday) counts as today, with "until 11:00" if it has a time (#205) */
const eventWhenShort = ev => {
  const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate()), k = Math.round((sod(ev.start) - sod(new Date())) / 864e5);
  const allDay = ev.allDay || ev.end - ev.start >= 864e5, time = eventTime(ev);   // "until 11:00" for one that began before today
  const day = k <= 0 ? "" : k === 1 ? t("morgen") : ev.start.toLocaleDateString(locale(), k < 7 ? { weekday: "long" } : { weekday: "short", day: "numeric", month: "short" });
  return allDay ? (day || t("hele dag")) : day ? `${day} ${time}` : time;
};
/** built-in pages with a backdrop of their own (styles.js .bg.plain.pk-…) */
const PAGE_BG = ["sensoren", "energie", "beveiliging", "systeem", "automatiseringen"];
const BUILD = Math.floor(Date.now() / 3600000).toString(36);   // changes every hour: replaced photos show up after a reload
import FONT_FACES from "hcn:font";   // Hanken Grotesk, bundled (#145)
const SYSTEM_FONT = "system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif";
const SIDE = { narrow: .04, wide: .12 };   // Side margins, as a part of the screen's width; .08 without a choice (--pad in styles.js)
const ACTIVE_HOLD = 4000;   // ms the card order stays put after a touch on the strip (activeCards)
const DEFAULT_CONFIG = { rooms: "auto", roomImage: ROOM_PHOTO, homeImage: HOME_PHOTO, home: {}, more: [] };   // no room cap by default (#146); Settings → Kamers can set one

class HacasaNova extends LitElement {
  static styles = styles;
  static properties = {
    hass: { attribute: false, noAccessor: true }, narrow: { type: Boolean }, route: { attribute: false }, panel: { attribute: false },
    config: { state: true, noAccessor: true }, popup: { state: true }, drawer: { state: true }, edit: { state: true }, editKey: { state: true }, editOrder: { state: true }, editDrag: { state: true }, iconPick: { state: true }, now: { state: true },
    draft: { state: true }, draftOffer: { state: true }, doneMenu: { state: true }, viewUser: { state: true }, bgChip: { state: true }, whoMenu: { state: true }, saved: { state: true }, roomDrag: { state: true }, ghLatest: { state: true }, stab: { state: true }, thEd: { state: true }, sq: { state: true }, sopen: { state: true }, spage: { state: true }, sadd: { state: true }, tdrop: { state: true }, chat: { state: true }, attFilter: { state: true }, search: { state: true }, sysInfo: { state: true }, netHist: { state: true }, battEta: { state: true }, notifications: { state: true }, idle: { state: true }, toast: { state: true }, events: { state: true }, cardEvents: { state: true }, birthdayEvents: { state: true }, templates: { state: true }, navFloor: { state: true }, searchOpen: { state: true }, wx: { state: true }, stripScrolled: { state: true }, lightHist: { state: true }, climateHist: { state: true }, plugHist: { state: true }, plugTimers: { state: true }, sensFilter: { state: true }, sensGroup: { state: true }, pageFilter: { state: true }, pageGroup: { state: true }, energyHist: { state: true }, graphHist: { state: true }, todo: { state: true }, pvPage: { state: true }, pvDev: { state: true }, shl: { state: true }, sundo: { state: true },
  };

  get hass() { return this._hass; }
  set hass(v) { const old = this._hass; this._hass = labHass(v, this); if (!holdHass(this, old)) this.requestUpdate("hass", old); }   // performance mode lets readings wait for each other (perf.js)

  constructor() {
    super();
    this.config = structuredClone(DEFAULT_CONFIG); this.popup = null; this.search = ""; this.drawer = false; this.tick = 0; this.now = clock(); this.notifications = []; this.idle = false;
    this._drag = 0;
    // @font-face only works in the document, not in a shadow root. The browser only decodes the font when text uses it,
    // so with the system font chosen it costs nothing beyond the bundle size
    if (!document.getElementById("hcn-font")) { const st = document.createElement("style"); st.id = "hcn-font"; st.textContent = FONT_FACES; document.head.appendChild(st); }
  }

  connectedCallback() {
    super.connectedCallback();
    document.fonts?.addEventListener("loadingdone", this._onFonts ||= () => { if (this.isConnected) this.fitRooms(); });   // the first visit draws the bar before the font is there, and its names are wider
    if (this.preview) { this.classList.add("pv"); this._ro = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w !== this._hostW) { this._hostW = w; this.requestUpdate(); } }); this._ro.observe(this); return; }   // studio.js
    this.loadConfig();
    if (this._userLoaded && this.hass) this.subscribeTemplates();   // taken down in disconnectedCallback: a panel put back in the page (not a new one) subscribes again
    this._clock = setInterval(() => { this.now = clock(); if (attentionTimed(this.config?.home)) this.requestUpdate(); }, 15000);   // a delayed attention alert shows up without a state change
    this._ticker = setInterval(() => this.nextTickerLine(), 4000);
    this._onKey = e => { if (e.key === "Escape" && (this.popup?.type !== "wizard" || this.userConfig?.setupDone)) { if (this.tdrop) { this.tdrop = null; return; } if (this.iconPick) { this.iconPick = null; return; } if (this.popup?.menu) { this.popup = { ...this.popup, menu: false }; return; } if (!this.popup && this.edit) { this.stopEdit(); return; } this.popup = this.popupBack(); this.search = ""; this.searchOpen = false; } };
    addEventListener("keydown", this._onKey);
    // inside a Lovelace card the dashboard owns the URL path, so rooms are routed through the hash
    if (this.hashMode) { this._onHash = () => { this.route = { path: location.hash.replace(/^#/, "") || "/", prefix: "" }; }; addEventListener("hashchange", this._onHash); this._onHash(); }
    // idle screen: any input resets the timer
    this._activity = () => { this._lastActivity = Date.now(); if (this.idle) this.wake(); };
    for (const ev of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"]) addEventListener(ev, this._activity, { passive: true });
    this._lastActivity = Date.now();
    this._onResize = () => { clearTimeout(this._rsT); this._rsT = setTimeout(() => this.requestUpdate(), 150); }; addEventListener("resize", this._onResize);
    this._mq = matchMedia("(max-width:900px)"); this._mq.addEventListener("change", this._onResize);   // phone ⇄ desktop layout is decided in render()
    this._ro = new ResizeObserver(([e]) => { const w = Math.round(e.contentRect.width); if (w !== this._hostW) { this._hostW = w; this.requestUpdate(); } }); this._ro.observe(this);   // the HA sidebar opening changes the panel's width, not the window's
    this._idleT = setInterval(() => { saverTick(this); if (!this.preview) followTick(this); }, 5000);   // the screensaver (saver.js)
    // swipe between rooms (touch only, outside the card strip)
    this._swipeDown = e => { if (e.pointerType !== "touch" || e.composedPath().some(el => el.classList && (el.classList.contains("strip") || el.classList.contains("wdv") || el.classList.contains("overlay") || el.classList.contains("page") || el.classList.contains("settings") || el.classList.contains("nav")))) { this._sw = null; return; } this._sw = { x: e.clientX, y: e.clientY, t: Date.now() }; };
    this._swipeUp = e => { if (!this._sw) return; const dx = e.clientX - this._sw.x, dy = e.clientY - this._sw.y, dt = Date.now() - this._sw.t; this._sw = null; if (dt < 600 && Math.abs(dx) > 70 && Math.abs(dy) < 50) this.swipe(dx < 0 ? 1 : -1); };
    this.addEventListener("pointerdown", this._swipeDown); this.addEventListener("pointerup", this._swipeUp);
    // floor dropdown: a tap anywhere else closes it
    this.addEventListener("pointerdown", e => { if (this.navFloor != null && !this.drawer && !e.composedPath().some(el => el.classList?.contains("fl"))) this.navFloor = null; });
    this.addEventListener("pointerdown", e => { if (this.drawer && !e.composedPath().some(el => el.classList?.contains("links") || el.classList?.contains("rtab") || (el.tagName === "BUTTON" && el.classList.contains("menu")))) this.drawer = false; });   // the menu and rooms buttons toggle it themselves
  }
  disconnectedCallback() { super.disconnectedCallback(); document.fonts?.removeEventListener("loadingdone", this._onFonts); this._ro?.disconnect(); this._barEl = undefined; clearTimeout(this._userRetry); if (this.userConfig === undefined) this._userLoaded = false; clearInterval(this._clock); clearInterval(this._ticker); clearInterval(this._idleT); removeEventListener("keydown", this._onKey); removeEventListener("resize", this._onResize); this._mq?.removeEventListener("change", this._onResize); if (this._onHash) removeEventListener("hashchange", this._onHash); for (const ev of ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"]) removeEventListener(ev, this._activity); this._unsubNotif?.(); this._unsubNotif = null; this._unwatch?.(); this._unwatch = null;
    // the template subscriptions too: HA builds a new panel (or card) on every visit, and an old one would keep receiving renders; a reconnect subscribes again
    (this._tplUnsubs || []).forEach(u => { try { u.then ? u.then(f => f(), () => {}) : u(); } catch {} }); this._tplUnsubs = []; this._tplKey = null; this._tplGen = (this._tplGen || 0) + 1; }
  /** wake from the screensaver: by touch (nothing), or by "motion" (with its room), "arrive" or "alert" (saver.js) */
  wake(by, room) { const was = this.idle; this.idle = false; this._lastActivity = Date.now(); if (was) saverWoke(this, by, room); }
  /** go to the previous/next room in nav order (home is before the first room) */
  swipe(dir) {
    if (this.config.hideRoomNavigation) return;
    const order = [null, ...this.rooms];
    const i = order.findIndex(r => (r?.id || null) === (this.room?.id || null));
    const n = order[i + dir]; if (n !== undefined) this.go(n);
  }
  /** a window from last week to five weeks ahead: enough for the week view to page through without refetching */
  // remembers which calendars it fetched for, so a change (the saved settings arriving after the fallback "every calendar") refetches,
  // and an older, slower answer never overwrites a newer one (#269)
  async loadEvents() {
    const cals = this.home ? wantedCalendars(this) : [], def = new Set(this.home?.calendars || []), key = JSON.stringify([[...def], cals]);
    if (this._evCals !== key) this._evRetry = 0;
    this._eventsAt = Date.now(); this._evCals = key;
    const from = new Date(); from.setHours(0, 0, 0, 0); from.setDate(from.getDate() - (from.getDay() + 6) % 7 - 7);
    const got = await fetchEvents(this.hass, cals, 42, from);
    if (this._evCals === key) {
      // a calendar that didn't answer keeps what it showed, and is asked again in a minute (five times, then at the normal pace)
      const events = this.keepEvents(got, this.cardEvents);
      this._evRetry = got.failed?.length ? (this._evRetry || 0) + 1 : 0;
      if (this._evRetry && this._evRetry <= 5) this._eventsAt = Date.now() - 9 * 60000;
      this.events = events.filter(ev => def.has(ev.cal)); this.cardEvents = events;   // the default calendars; and with the ones a card adds (agenda-card.js)
    }
  }
  /** the new events, plus what the calendars that didn't answer showed before (not of one that is gone from Home Assistant) */
  keepEvents(got, before) {
    const bad = new Set((got.failed || []).filter(id => this.hass.states[id]));
    return bad.size ? [...got, ...(before || []).filter(ev => bad.has(ev.cal))].sort((a, b) => a.start - b.start) : got;
  }
  loadBirthdays() {
    const { calendars = [], days } = this.config.home?.birthdays || {};
    const ids = calendars.filter(id => id.startsWith("calendar.") && this.hass.states[id] && this.hass.states[id].state !== "unavailable");
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const count = birthdayDays(days) + 1;
    const key = JSON.stringify([ids, start.getTime(), count]);
    const previous = this._birthdayQuery;
    if (previous?.key === key && Date.now() - previous.at < 10 * 60000) return;
    const query = this._birthdayQuery = { key, at: Date.now(), tries: previous?.key === key ? previous.tries : 0 };
    if (previous?.key !== key) this.birthdayEvents = [];
    if (!ids.length) return;
    const end = new Date(start); end.setDate(end.getDate() + count);
    fetchEvents(this.hass, ids, count, start).then(got => {
      if (this._birthdayQuery !== query) return;
      query.tries = got.failed?.length ? query.tries + 1 : 0;   // the same pace as the calendars above
      if (query.tries && query.tries <= 5) query.at = Date.now() - 9 * 60000;
      this.birthdayEvents = this.keepEvents(got, this.birthdayEvents).filter(ev => ev.start >= start && ev.start < end);
    });
  }
  async loadHistory(pop) { this.popup = { ...pop, history: null }; const rows = await fetchHistory(this.hass, pop.e.id); if (this.popup?.type === "sensor" && this.popup.e?.id === pop.e.id) this.popup = { ...this.popup, history: rows, loaded: true }; }
  showIdle() { this.idle = true; }
  async loadHourly(pop) { const en = enCfg(this); this.popup = { ...pop, hourly: null }; const [rows, sol] = await Promise.all([hourlyToday(this.hass, en.today), en.solarToday ? hourlyToday(this.hass, en.solarToday) : null]); if (this.popup?.type === "energy") this.popup = { ...this.popup, hourly: rows, solarHourly: sol }; }

  async loadConfig() {
    try {
      const res = await fetch(new URL("../config.json?" + Date.now(), BASE), { cache: "no-store" });
      if (res.ok) this.fileConfig = await res.json();
    } catch (e) { console.warn("[hacasa-nova] config.json not loaded, using defaults", e); }
    this.applyConfig();
  }
  /** user settings; a config.json next to the panel is imported into them once (so updates never overwrite anything) */
  async loadUser() {
    let u;
    try { u = await loadUserConfig(this.hass); }
    catch (e) {
      // userConfig stays undefined: no wizard, no saves; try again (2 s, 4 s, … up to 30 s)
      this._userTries = (this._userTries || 0) + 1;
      console.warn(`[hacasa-nova] settings could not be loaded (attempt ${this._userTries}), retrying`, e); noteError("loading the settings", e);
      clearTimeout(this._userRetry); this._userRetry = setTimeout(() => this.loadUser(), Math.min(30000, 1000 * 2 ** this._userTries));
      return;
    }
    this._userTries = 0;
    if (this.fileConfig && Object.keys(this.fileConfig).length && !u?.importedAt) {
      u = { ...mergeConfig(this.fileConfig, u || {}), importedAt: new Date().toISOString(), setupDone: true };
      try { await saveUserConfig(this.hass, u); console.info("[hacasa-nova] config.json imported into the user settings"); } catch (e) { console.warn("[hacasa-nova] could not store the imported config.json", e); }
    }
    this.userConfig = u; this.applyConfig();
  }
  /** the configuration with these user settings */
  /** the settings as this device shows them: the ones for all devices with this kind of device's own look on top (looks.js).
   *  What is set here is kept as it is (rawConfig): drafts, saving and Cancel work on that */
  get config() { return this._cfg; }
  set config(v) { const old = this._cfg; this._raw = v; this._cfg = v && withLook(v, this.lookKind()); if (old !== this._cfg) this.requestUpdate("config", old); }
  get rawConfig() { return this._raw; }
  /** the kind of device whose look this panel shows: in the studio's preview the devices the changes are for (looks.js;
   *  All devices = no look of a device), on a screen without that bar this screen's */
  lookKind() { return this.preview && innerWidth > 900 ? this.preview._lookFor || null : lookKind(); }
  /** the look to show right now: while the settings are open, the draft's */
  get lookCfg() { return this.settings && this.draft ? withLook(this.draft, this.lookKind()) : this.config; }
  configWith(u) { return mergeConfig(DEFAULT_CONFIG, this.cardConfig, u); }
  applyConfig() { this.userConfig = oneEnergy(this.userConfig); this.cardConfig = oneEnergy(this.cardConfig); this.config = mergeConfig(DEFAULT_CONFIG, this.cardConfig, this._trial ? { ...(this.userConfig || {}), ...this._trial } : this.userConfig); labConfig(this); this.subscribeTemplates(); if (this.userConfig && !this._tplMigrated) { this._tplMigrated = true; this.migrateTemplates(); } }
  /** settings as a downloadable JSON file (the old config.json role) */
  exportSettings() {
    const blob = new Blob([JSON.stringify(this.userConfig || {}, null, 2)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "hacasa-nova-settings.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  /** merge a JSON file (export or an old config.json) into the settings */
  importSettings(file) {
    const rd = new FileReader();
    rd.onload = async () => { if (this.notLoaded()) return; try { const data = JSON.parse(rd.result); if (!data || typeof data !== "object") throw 0; const u = { ...mergeConfig(this.userConfig || {}, data), setupDone: true }; await saveUserConfig(this.hass, u, "import"); this.userConfig = u; this.applyConfig(); this._rebase(); if (this.settings) this.draft = JSON.parse(JSON.stringify(this.rawConfig)); else if (this.popup?.type === "wizard") this.popup = null; this.showToast(t("Instellingen geïmporteerd"), 3000, "ok"); } catch { this.showToast(t("Geen geldig instellingenbestand")); } };
    rd.readAsText(file);
  }
  /** one render_template subscription per template card field; re-subscribed when the config changes */
  subscribeTemplates() {
    const cards = (this.config.templates || []).map((x, i) => ({ ...x, id: x.id || "tpl" + i }));
    this.config.templates = cards;
    const lines = Object.entries(this.config.pages || {}).flatMap(([k, pc]) => (pc.lines || []).map((l, i) => ({ id: `line:${k}:${i}`, state: l.text })));
    const overrides = Object.entries(this.config.cards || {}).filter(([, c]) => c.tplState || c.tplSub || c.tplFoot || c.tplVisible).map(([id, c]) => ({ id: "card:" + id, state: c.tplState, label: c.tplSub, foot: c.tplFoot, visible: c.tplVisible }));
    const list = [...cards.filter(x => x.room !== "none"), ...lines, ...overrides, ...templateInstances(this), ...pillTemplates(this.config)];   // room "none" = library only, rendered per instance
    const key = JSON.stringify(list.map(x => [x.id, x.state, x.label, x.foot, x.visible]));
    if (key === this._tplKey || !this.hass?.connection?.subscribeMessage) return;
    this._tplKey = key; (this._tplUnsubs || []).forEach(u => { try { u.then ? u.then(f => f(), () => {}) : u(); } catch {} }); this._tplUnsubs = [];
    this.templates = {};
    // messages from an older set of subscriptions can still arrive after this one started (unsubscribing is async): they are dropped,
    // or a card placed a moment ago keeps the error of its first render. Errors are kept per field, a warning (level WARNING) is not one,
    // and a field's next result clears its own error only (#167)
    const gen = this._tplGen = (this._tplGen || 0) + 1;
    const set = (id, field, patch) => {
      if (gen !== this._tplGen) return;
      const cur = this.templates[id] || {}, errs = { ...(cur.errs || {}), ...(field ? { [field]: patch.err } : {}) };
      if (!field) Object.assign(errs, { all: patch.err });
      for (const k in errs) if (!errs[k]) delete errs[k];
      const next = { ...cur, errs, error: Object.keys(errs).length ? true : undefined, msg: Object.values(errs)[0] || undefined };
      if (field && "result" in patch) next[field] = patch.result;
      this.templates = { ...this.templates, [id]: next };
    };
    for (const x of list) for (const field of ["state", "label", "foot", "visible"]) {
      if (!x[field]) continue;
      try {
        const u = this.hass.connection.subscribeMessage(msg => {
          if (msg.error) { if (msg.level !== "WARNING") set(x.id, field, { err: String(msg.error) }); }
          else set(x.id, field, { result: msg.result, err: null });
        }, { type: "render_template", template: x[field], report_errors: true });
        // render_template is refused for non-admin users: show the card as an error instead of an unhandled rejection
        u?.catch?.(e => set(x.id, null, { err: e?.message || "refused" }));
        this._tplUnsubs.push(u);
      } catch (e) { set(x.id, null, { err: e?.message || "error" }); }
    }
  }
  get settingsPath() { return this.pagePath("instellingen"); }
  /** a built-in page's address: /<panel>/-/<english name> (#147) */
  pagePath(key) { return `${this.basePath()}/-/${PAGE_URL[key] || key}`; }
  /** all: the personal changes of this session also for everyone else (an admin, settings per person: the arrow next to Done) */
  async saveSettings(all = false) { if (this.notLoaded()) return; const chg = all ? diffList(this.draft, this.baseConfig) : [], how = { all: all && isAdmin() && profilesOn() && sharedChanges(chg), list: personalChanges(chg) }; const base = mergeConfig(DEFAULT_CONFIG, this.cardConfig), u = diffConfig(this.draft, base); try { await saveUserConfig(this.hass, u, null, diffConfig(this.baseConfig, base)); } catch (e) { console.warn("[hacasa-nova] save failed", e); noteError("saving the settings", e); this.showToast(t("Opslaan mislukt")); return false; }
    if (how.all) try { await storing(() => applyToAll(this.hass, USER_DATA_KEY, how.list, v => this.hass.callWS({ type: "frontend/set_user_data", key: USER_DATA_KEY, value: v }))); } catch (e) { console.warn("[hacasa-nova] apply to everyone failed", e); this.showToast(t("Opslaan voor iedereen mislukt")); } this.userConfig = u; this.applyConfig(); this._rebase(); forgetDraft(this); this.saved = true; setTimeout(() => this.saved = false, 2500); this.showToast(how.all ? t("Opgeslagen voor iedereen") : t("Instellingen opgeslagen"), 2500, "ok"); return true; }
  /** after a save while the studio is open: that is what Cancel goes back to */
  _rebase() { if (this._studioLive) this._saved = { config: this.rawConfig, user: this.userConfig }; }
  /** the saved settings, also while the studio runs on the draft */
  get baseConfig() { return this._studioLive ? this._saved.config : this.rawConfig; }
  /** settings as one panel next to the real page (studio.js); not inside a Lovelace card */
  get studio() { return !!this.settings && studioOn(this); }
  studioKey() { return studioKey(this); }
  /** out of the settings, to the page that was shown next to them */
  /** unsaved settings kept from before a reload (unsaved.js): back into the settings with them as the draft */
  resumeDraft(k) {
    const cfg = mergeConfig(DEFAULT_CONFIG, this.cardConfig, k.user);
    if (k.stab) this.stab = k.stab;
    if (this.settings && this.draft) { this.sundo = [...(this.sundo || []), this.draft].slice(-60); this.draft = cfg; }
    else { this._resume = cfg; this.nav(this.settingsPath); }
  }
  leaveSettings() { this.spage = null; const on = studioKey(this), k = this._cardFrom?.page === on ? this._cardFrom.back : on; this.go(k === "home" ? null : this.rooms.find(r => r.id === k)); }
  /** back to the defaults (a config.json next to the panel is imported again on the next load) */
  /** back to settings from the history (Settings → Backup and info → Earlier settings); what was there goes into the history */
  async restoreSettings(u) {
    if (this.notLoaded()) return;
    try { await saveUserConfig(this.hass, u, "restore"); } catch (e) { console.warn("[hacasa-nova] restore failed", e); this.showToast(t("Opslaan mislukt")); return; }
    this.userConfig = u; this.applyConfig(); this._rebase(); this.draft = JSON.parse(JSON.stringify(this.rawConfig)); this.sundo = [];
    this.showToast(t("Eerdere instellingen teruggezet"), 3000, "ok");
  }
  /** an admin: show and edit someone else's dashboard (null = your own). Unsaved changes are asked about first */
  async viewAs(id, force) {
    if (!isAdmin()) return;
    const dirty = !force && this._studioLive && this.draft && JSON.stringify(this.draft) !== JSON.stringify(this._saved?.config);
    if (dirty && !confirm(t("Je hebt niet opgeslagen wijzigingen. Die gaan verloren als je naar een ander dashboard gaat. Doorgaan?"))) return;
    const was = viewing(); setView(id);
    let u; try { u = await loadUserConfig(this.hass); } catch (e) { console.warn("[hacasa-nova] could not read that dashboard", e); setView(was); this.showToast(t("Laden mislukt")); return; }
    this.viewUser = viewing(); forgetDraft(this); this.chgOpen = false;
    this.userConfig = u; this.applyConfig();
    if (this._studioLive) { this._saved = { config: this.rawConfig, user: u }; this.draft = JSON.parse(JSON.stringify(this.rawConfig)); this.sundo = []; }
    this.rooms = buildRooms(this.hass, this.config); this.home = buildHome(this.hass, this.config, this.rooms, this.notifications);
    this.requestUpdate();
  }
  /** someone's dashboard as a copy of yours, to start from */
  async copyMineTo(id) {
    try { await copyMineTo(this.hass, USER_DATA_KEY, id); } catch (e) { console.warn("[hacasa-nova] copy failed", e); this.showToast(t("Opslaan mislukt")); return; }
    await this.viewAs(viewing(), true);
    this.showToast(t("Je dashboard is gekopieerd"), 2500, "ok");
  }
  async resetSettings() { await saveUserConfig(this.hass, null, "reset"); if (viewing()) return this.viewAs(viewing(), true); /* someone else's: the settings of the house are still there */ this.userConfig = null; this.applyConfig(); this._rebase(); this.draft = mergeConfig(DEFAULT_CONFIG, this.cardConfig); }

  /* ---------- derived model ---------- */
  willUpdate(changed) {
    if (!this.hass) return;
    labUpdate(this);
    setViewport(this.preview ? this._vp : null);   // a studio preview can show another device's size (studio.js)
    setLang(this.config.language || pickLang(this.hass.language || this.hass.locale?.language));
    for (const k of ["narrow", "wide"]) this.classList.toggle("side-" + k, this.sideMargin === k);
    if (this.settings || this.page) this.classList.remove("rows2");   // set per view by stripRows()
    { const sc = this.cardScale(); if (!sc) { this.style.removeProperty("--u"); this.style.removeProperty("--cz"); } else if (!this.classList.contains("rows2")) { this.style.setProperty("--u", sc.u1 + "px"); this.style.setProperty("--cz", sc.u1); } }   // card size for pages and popups too
    { const c = this.wxLook(this.lookCfg), th = c.theme === "classic"; this.classList.toggle("classic", th); const m = c.themeMode || "", sys = m === "sun" ? !sunUp(this) : !!this.hass.themes?.darkMode;   // "sun": light while the sun is up, dark after sunset
      // colour mode: Classic follows Home Assistant unless set; Nova stays dark unless set to light, to follow Home Assistant ("auto") or the sun ("sun")
      this.classList.toggle("cdark", th && (m && m !== "auto" && m !== "sun" ? m === "dark" : sys)); this.classList.toggle("nlight", !th && (m === "light" || ((m === "auto" || m === "sun") && !sys)));
      const wx = wxStyleOf(c); setWxStyle(wx); this.classList.toggle("wxd", wx.back === "drawn"); this.classList.toggle("wxdc", wx.back === "drawn" && wx.sky === "colour"); }   // Settings → Look → Theme (classic.js); previewed live from the settings draft
    if (this.config.font === "system") this.style.setProperty("--font", SYSTEM_FONT); else this.style.removeProperty("--font");   // Settings → General → Font
    if (setTimeFormat(this.hass.locale, this.config.timeFormat)) this.now = clock();   // a changed time format shows at once, not at the next tick
    const still = !!this.config.noMotion || matchMedia("(prefers-reduced-motion: reduce)").matches; this.classList.toggle("still", still); this.classList.toggle("calm", !!this.config.perfMode); setMotion(!still);
    if (changed.has("popup")) { const was = changed.get("popup"); if (was && !this.popup) ghost(this, ".overlay", "pop-out", 250); else if (was?.menu && this.popup && !this.popup.menu && this.popup.type === was.type) ghost(this, ".pscrim,.pmenu", "menu-out", 170, (c, el) => { const r = el.getBoundingClientRect(); c.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;right:auto;bottom:auto;width:${r.width}px`; }); }
    if (this._trial && !["wizard", "photopick"].includes(this.popup?.type)) { this._trial = null; this.applyConfig(); }   // the setup was left without Done (setup.js)
    if (!this._userLoaded && !this.preview) { this._userLoaded = true; this.loadUser(); this.subscribeTemplates(); }
    if (!this._unwatch && this.userConfig !== undefined && this.isConnected && !this.preview && this.hass.connection?.subscribeMessage) this._unwatch = watchUserConfig(this.hass, { ready: () => !this.settings && !this.popup && !this.edit && !this.sadd, apply: u => { this.userConfig = u; this.applyConfig(); } });   // changed on another screen, or by an admin for this person
    if (!this._unsubNotif && this.isConnected && !this.preview) { const sub = subscribeNotifications(this.hass, list => { this.notifications = list; }); this._unsubNotif = () => Promise.resolve(sub).then(f => typeof f === "function" && f()).catch(() => {}); }
    // the room/home model only depends on hass, the config, the notifications and today's date (waste countdowns), so it
    // is not rebuilt for the 4 s ticker, the clock, popups, typing in a form or any other panel-only update (#198, P1)
    const attentionTick = attentionTimed(this.config.home) ? Math.floor(Date.now() / 15000) : 0;
    const day = new Date().toDateString();
    const held = takeHass(this);
    if (!this.rooms || held || changed.has("hass") || changed.has("config") || changed.has("notifications") || day !== this._modelDay) {
      this._modelDay = day;
      this.rooms = buildRooms(this.hass, this.config);
      this.home = buildHome(this.hass, this.config, this.rooms, this.notifications);
      if (!this.preview) followTick(this);
    } else if (attentionTick !== this._attentionTick) {
      this.home = buildHome(this.hass, this.config, this.rooms, this.notifications);
    }
    this._attentionTick = attentionTick;
    if (!this.preview) {   // a preview (studio.js) gets these from the panel that made it
      watchTriggers(this); saverWatch(this); keepFresh(this);
      if (!viewing() && this.userConfig?.setupDone && !this.userConfig.kept30 && !this._keepRan && this.hass.areas && Object.keys(this.hass.states).length) { this._keepRan = true; this.migrateKeep(); }
      if (!this._wizardShown && this.userConfig !== undefined && !this.userConfig?.setupDone && !this.cardConfig) { this._wizardShown = true; this.popup = { type: "wizard", step: 0 }; }
      if (!this._hinted && !viewing() && this.userConfig !== undefined && this.userConfig?.setupDone && !this.userConfig?.hintSeen) { this._hinted = true; this.showToast(t("Tik op een kaart om te schakelen, houd vast voor details. Via ⋯ in de popup stel je dit per kaart in."), 9000, "info"); this.saveUser({ hintSeen: true }); }
      this.loadBirthdays();
      // wait for the saved settings: before they arrive home.calendars is the fallback, every calendar in HA (#269)
      if (this.userConfig !== undefined) {
        const cals = wantedCalendars(this);
        if (cals.length && (!this._eventsAt || Date.now() - this._eventsAt > 10 * 60000 || this._evCals !== JSON.stringify([this.home.calendars, cals]))) this.loadEvents();
        else if (!cals.length && this._evCals) { this._evCals = null; this._eventsAt = 0; this.events = []; this.cardEvents = []; }   // every calendar switched off
      }
      if (this.home.weather && (!this._wxAt || Date.now() - this._wxAt > 30 * 60000 || this._wxId !== this.home.weather.entity_id)) this.loadWx();
    }
    const segs = (this.route?.path || "/").split("/").filter(Boolean).map(s => { try { return decodeURIComponent(s); } catch { return s; } });
    // /-/<page> is always a page; a bare /<name> is a room when one has that address, otherwise an old page address (#147)
    const roomAt = s => s && this.rooms.find(r => r.slug === s || r.id === s);
    const pg = segs[0] === "-" ? pageKey(segs[1]) : roomAt(segs[0]) ? null : pageKey(segs[0]);
    this.settings = pg === "instellingen";
    this.page = PAGES[pg] ? pg : null;
    // a draft made before the user settings arrived (settings opened by reload) is rebuilt once they do, so Save never writes defaults over them
    if (this.settings && (!this.draft || (this._draftEarly && this.userConfig !== undefined))) { if (this._studioLive) { this._studioLive = false; this.config = this._saved.config; this.userConfig = this._saved.user; } this.draft = JSON.parse(JSON.stringify(this.rawConfig)); this._draftEarly = this.userConfig === undefined; this.sundo = []; }
    if (this.settings && this._resume && this.userConfig !== undefined) { this.draft = this._resume; this._resume = null; this.sundo = []; this._draftEarly = false; }
    if (this._wasSettings && !this.settings && viewing()) { setView(null); this.viewUser = null; this.loadUser(); }   // out of the editor: your own dashboard again
    if (this._wasSettings && !this.settings) { this._lookFor = null; this.pvDev = ""; forgetDraft(this); this._phEdit = false; this.chgOpen = false; this.sopen = false; this.spage = null; this.stab = null; this.sq = ""; this.sgrpOpen = null; this._festTry = this._festFrom = null; }   // and the next visit starts at the list of sections, not where you were   // left the settings (Cancel, a link, Back): the draft is gone, so is the kept copy
    this._wasSettings = this.settings;
    if (this.sadd && !addOpen(this)) { this.sadd = null; this._addPeek = null; }   // left adding a card for another part of the settings
    if (this.settings && this.studio && this.userConfig !== undefined && !this._studioLive) { this._studioLive = true; this._saved = { config: this.rawConfig, user: this.userConfig }; }
    if (this._studioLive && this.settings && this.draft && this.rawConfig !== this.draft) {   // what the studio changes, the whole panel (and its preview) runs on
      this.config = this.draft; this.userConfig = diffConfig(this.draft, mergeConfig(DEFAULT_CONFIG, this.cardConfig));
      this.rooms = buildRooms(this.hass, this.config); this.home = buildHome(this.hass, this.config, this.rooms, this.notifications); this.subscribeTemplates();
    }
    if (this._cardNext && this._studioLive && this.draft) this.cardNext();
    fitEdit(this);
    if (!this.settings) {
      if (this._studioLive) { this._studioLive = false; this.config = this._saved.config; this.userConfig = this._saved.user; this._saved = null; this.rooms = buildRooms(this.hass, this.config); this.home = buildHome(this.hass, this.config, this.rooms, this.notifications); this.subscribeTemplates(); }   // Cancel or away: back to what is saved
      this.draft = null; this.sundo = []; this.pvPage = null; this._cardFrom = null;
    }
    this.room = !segs.length && !this.preview ? this.startRoom
      : !pg && segs[0] !== "-" ? roomAt(segs[0]) || null : null;
    if (!this.settings) this._backKey = this.room ? this.room.id : "home";   // the page the settings show next to them (studio.js)
    if (this.popup?.type === "weather" && !this.popup.forecast && !this.popup.loading) this.loadForecast();
    const key = this.settings ? "settings" : this.page || (this.room ? this.room.id : "home");
    if (this._viewKey && key !== this._viewKey) ghost(this, ".title,.strip,.sfade,.page,.empty", "view-out", 240);
    this._viewSwitch = key !== this._viewKey; this._viewKey = key;
  }

  updated() {
    if (this._viewSwitch && this.libPage()) { const st = this.renderRoot.querySelector(".strip"), c = st?.querySelector(".mlsel");   // a library page: the strip starts at the picked title, not where the last view was
      if (st) { st.scrollLeft = 0; if (c) st.scrollLeft = Math.max(0, rectOf(c).left - st.getBoundingClientRect().left - parseFloat(getComputedStyle(st).paddingLeft || 0)); } }
    if (this._viewSwitch) { this._viewSwitch = false; requestAnimationFrame(() => { this.style.transform = "translateZ(0)"; requestAnimationFrame(() => { this.style.transform = ""; }); }); }
    if (this.settings && studioOn(this)) syncPreview(this); else if (this._pv) dropPreview(this);
    labLayoutDone(this);
    afterRender(this);
    applyParts(this.renderRoot);   // stable part names for themes (parts.js)
    applyTheme(this, this.lookCfg?.themeCss);   // the theme file, last (themes.js)
    this.classList.toggle("lightbg", this._bgTone === "light" && (this.classList.contains("classic") || this.classList.contains("nlight")));
    { const c = this.config; this.classList.toggle("reflect", !c.perfMode && (c.reflect ?? (c.theme === "classic" && !c.noReflect))); }   // Settings → Appearance → Reflection; on by default in Classic
    if (!this.preview && !viewing()) keepDraft(this, d => diffConfig(d, mergeConfig(DEFAULT_CONFIG, this.cardConfig)));   // unsaved settings survive a reload (unsaved.js)
    if (!this.preview) offerUpdate(this);   // a new HaCasa Nova: the what's-new popup, once per load
    this.fitRooms(); { const st = this.renderRoot.querySelector(".strip"); if (st) st.__geo = null; } this.stripEnd();   // the cards may have changed: measure the row again
    this._perf();
    if (this._booted && !this._preloadT && !this.preview) this._preloadT = setTimeout(() => this.preloadBgs(), 2500);
  }

  /** performance mode (perf.js): a blurred bitmap of the current photo behind the row's cards instead of live blur.
   *  Rebuilt when the photo or the panel size changes; until it is ready the live blur stays. A browser that cannot make
   *  it gets cards without blur (.flat). */
  _perf() {
    // not in the settings' preview: it is scaled, and a fixed background does not work inside a scaled box, so it keeps the live blur
    const bg = this.config.perfMode && !this.preview ? this.renderRoot.querySelector(".bg:not(.out)") : null;
    if (!bg) { this._perfKey = null; this.classList.remove("perf", "flat"); return; }
    // the bitmap is anchored to the screen (fixed attachment): it only needs to know where the photo is on screen
    const r = bg.getBoundingClientRect(), at = `${Math.round(r.left)}px ${Math.round(r.top)}px`, size = `${Math.round(r.width)}px ${Math.round(r.height)}px`;
    if (this._perfAt !== at + size) {
      this._perfAt = at + size; this.style.setProperty("--bgat", at); this.style.setProperty("--bgsize", size);
      // the same numbers one by one: a zoomed card (the card scale, --cz) lays its fixed background out in its own zoomed px
      for (const [k, v] of [["--bgx", r.left], ["--bgy", r.top], ["--bgw", r.width], ["--bgh", r.height]]) this.style.setProperty(k, Math.round(v) + "px");
    }
    const key = `${bg.className}|${bg.getAttribute("style")}|${size}`;
    if (key === this._perfKey) return;
    this._perfKey = key;
    blurredBg(bg).then(css => {
      if (this._perfKey !== key) return;   // a newer photo or size is already on its way
      this.classList.toggle("flat", !css);
      if (!css) { this.classList.add("perf"); return; }   // no bitmap here (iPad, iPhone): no blur behind the cards at all
      const old = this._perfUrl; this._perfUrl = css.match(/url\("(blob:[^"]+)"\)/)?.[1] || null;
      this.style.setProperty("--bgblur", css); this.classList.add("perf");
      if (old) setTimeout(() => URL.revokeObjectURL(old), 1000);   // after the new one has painted
    }).catch(e => { console.warn("[hacasa-nova] performance mode: no blurred background", e); if (this._perfKey === key) this.classList.add("perf", "flat"); });
  }

  /* ---------- actions ---------- */
  /** service call with visible feedback: errors from HA (wrong alarm code, unavailable device, …) show as a toast.
   *  The returned promise still rejects for callers that await it (the alarm keypad stays open on a wrong code), but it
   *  is marked handled, so the many fire-and-forget calls from click handlers don't log an unhandled rejection on top of the toast */
  call(domain, service, data) {
    if (domain === "climate" && service !== "set_temperature") for (const id of [data?.entity_id].flat()) settleTemp(id, service === "turn_off" || data?.hvac_mode === "off");   // a temperature that still waits (cards.js askTemp)
    const run = (async () => {
      try { return await this.hass.callService(domain, service, data); }
      catch (e) { const msg = e?.message || e?.error?.message || (typeof e === "string" ? e : t("Opdracht mislukt")); console.warn("[hacasa-nova] service failed", domain, service, data, e); noteError("action", e); this.showToast(msg); throw e; }
    })();
    run.catch(() => {});
    return run;
  }
  showToast(msg, ms = 4000, cls = "") { this.toast = msg; this.toastCls = cls; this.toastOut = false; clearTimeout(this._toastT); clearTimeout(this._toastT2); this._toastT = setTimeout(() => { this.toastOut = true; this.requestUpdate(); this._toastT2 = setTimeout(() => { this.toast = null; }, 260); }, ms); }
  /** what is left after closing the popup: a photo picked during the setup goes back to the setup */
  popupBack() { const b = this.popup?.type === "photopick" ? this.popup.back : null; return b?.type === "wizard" ? b : null; }
  openPopup(pop) {
    if (isAdd(pop) && inSide(this)) { openAdd(this, pop); return; }   // the studio: adding a card happens in the side panel, the card shows on the page next to it (addpanel.js)
    if (pop?.type === "page" && this.settings && studioOn(this)) {   // the studio: page settings sit in the side panel, every change goes live into the draft
      const was = this.spage; this.spage = pop; this.sadd = null; this.popup = null; this.sopen = true; this.sq = ""; this.pvPage = pop.key;   // and the preview shows that page
      if (pop.draft && !pop.drag && was?.key === pop.key && pop.draft !== was.draft) commitPage(this, pop.key, pop.draft);
      if (was?.key !== pop.key) requestAnimationFrame(() => { const c = this.shadowRoot?.querySelector(".settings.side .scols"); if (c) c.scrollTop = 0; });
      this.requestUpdate(); return;
    }
    if (pop.type === "agenda" && this.popup?.type !== "agenda") {
      // the colours come from the entity registry (one big list): fetched once, again after 10 minutes
      if (!this._calColors || Date.now() - this._calColors.at > 10 * 60000) this._calColors = { at: Date.now(), request: loadCalendarColors(this.hass) };
      const request = this._calColors.request;
      pop = { ...pop, calendarColorRequest: request };
      request.then(calendarColors => {
        if (this.popup?.calendarColorRequest === request) this.popup = { ...this.popup, calendarColors };
      });
    }
    this.popup = pop;
  }
  /** open the icon picker over everything; `set` gets the chosen "mdi:…" (or undefined for no icon) */
  pickIcon(cur, set, ph) { this.iconPick = { cur, set, ph, q: "", src: /^(?!mdi:|hacasa:)([^:]+):/.exec(cur || "")?.[1] || "" };   // an icon from an installed pack: start in that pack
    loadIconPacks(() => { if (this.iconPick) this.iconPick = { ...this.iconPick }; });   // a new object, so the editor's preview redraws too
    this.updateComplete.then(() => this.shadowRoot?.querySelector(".ipick input")?.focus()); }
  /** navigate inside the panel: hash in card mode, history otherwise */
  nav(path) { if (this.hashMode) location.hash = "#" + (path || "/"); else navigate(path); }
  get startRoom() { return this.rooms?.find(r => r.id === this.config.startRoom) || null; }
  get homeRoom() { return this.config.homeOpensStartRoom ? this.startRoom : null; }
  goHome() { this.go(this.homeRoom); }
  go(room) {
    this.drawer = false;
    const path = room ? encodeURIComponent(room.slug) : this.startRoom ? "-/home" : "";
    this.nav(`${this.basePath()}/${path}`); this.scrollStrip(0);
  }
  goPath(path) {
    this.popup = null; this.drawer = false;
    const m = /^__(\w+)__$/.exec(path || "");
    if (m) this.nav(this.pagePath(m[1] === "settings" ? "instellingen" : m[1])); else navigate(path);
  }
  /** make this panel the page HA opens first for this user. HA stores it per user on the server (frontend user data
   *  "core", like Profile → Dashboard does) and falls back to the admin's default for everyone (system data) (#151) */
  get isDefault() { return this.hass?.userData?.default_panel === this.basePath().slice(1); }
  /** the start page for everyone, set by an admin, and this user has not picked one: only the admin can change that */
  get isSystemDefault() { return !this.hass?.userData?.default_panel && this.hass?.systemData?.default_panel === this.basePath().slice(1); }
  async setDefault(on) {
    const value = { ...(this.hass.userData || {}), default_panel: on ? this.basePath().slice(1) : undefined };
    await this.hass.callWS({ type: "frontend/set_user_data", key: "core", value });
    this.hass = { ...this.hass, userData: value };   // HA pushes the same update; this just makes the button respond at once
  }
  /** open Home Assistant's sidebar (useful when the user has it set to always hidden) */
  toggleSidebar() { this.drawer = false; this.popup = null; this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true })); }
  /** open Home Assistant's own more-info dialog for an entity */
  moreInfo(entityId) { this.dispatchEvent(new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } })); }
  async saveCardSettings(id, cfg) {
    if (this.notLoaded()) return;
    const cards = { ...(this.userConfig?.cards || {}) };
    if (cfg && Object.keys(cfg).some(k => cfg[k] !== undefined)) cards[id] = cfg; else delete cards[id];
    await this.saveUser({ cards }); this.popup = null;   // through saveUser: in the studio it waits for Done
  }
  /** the stored settings have not been read yet (or reading failed): saving now would replace them with just this change */
  notLoaded() { if (this.userConfig !== undefined) return false; this.showToast(t("Opslaan mislukt")); return true; }
  /** merge a patch into the per-user settings and save it */
  /** panel-wide settings changed outside the settings page (a card's or a page's settings): stored, and copied into an
   *  open settings draft too, or saving that draft would put the old values back */
  async saveGlobal(g) { if (this.notLoaded()) return; await this.saveUser(applyGlobal(this.userConfig, g)); if (this.draft) this.draft = applyGlobal(this.draft, g); }
  async saveUser(patch) { if (this.notLoaded()) return;
    if (this._studioLive) { const u = { ...(this.userConfig || {}), ...patch }; this.sundo = [...(this.sundo || []), this.draft].slice(-60); this.userConfig = u; this.draft = this.config = mergeConfig(DEFAULT_CONFIG, this.cardConfig, u); this.subscribeTemplates(); return; }   // studio: saved with Done
    const was = this.userConfig, now = this.userConfig = { ...(was || {}), ...patch };
    // not stored (no connection, say): the change goes back and it says so, or the next save would quietly take it along. Thrown on, so a form stays open
    try { await saveUserConfig(this.hass, now); }
    catch (e) { if (this.userConfig === now) { this.userConfig = was; if (!this._studioLive) this.applyConfig(); } console.warn("[hacasa-nova] save failed", e); noteError("saving a change", e); this.showToast(t("Opslaan mislukt")); throw e; }
    this.applyConfig();
    if (this.draft) { const fix = o => { const n = { ...o }; for (const k of Object.keys(patch)) n[k] = this.rawConfig[k] === undefined ? undefined : JSON.parse(JSON.stringify(this.rawConfig[k])); return n; }; this.draft = fix(this.draft); if (this.sundo?.length) this.sundo = this.sundo.map(fix); } }
  /** wizard result -> user settings (null = skipped: only remember that it ran) */
  async finishWizard(d) {
    // read the store again first: if settings exist after all, the wizard adds to them instead of replacing them
    try { const stored = await loadUserConfig(this.hass); if (stored) this.userConfig = stored; } catch (e) { console.warn("[hacasa-nova] wizard: settings could not be read", e); this.showToast(t("Opslaan mislukt")); return; }
    const tips = d && !this.userConfig?.setupDone;   // the first time: what to know next, instead of the hint that otherwise shows once
    this._trial = null;
    await this.saveUser({ ...(d ? setupPatch(this.userConfig, d) : {}), ...(tips ? { hintSeen: true } : {}), setupDone: true, kept30: true });
    this.popup = tips ? { type: "wizard", done: true } : null; if (d && !tips) this.showToast(t("Het panel is ingesteld"), 3000, "ok");
  }
  async savePreset(r, pr) {
    const all = { ...(this.userConfig?.presets || {}) }, list = all[r.id] || [];
    all[r.id] = list.some(x => x.id === pr.id) ? list.map(x => x.id === pr.id ? pr : x) : [...list, pr];
    await this.saveUser({ presets: all }); this.popup = { type: "presets", roomId: r.id };
  }
  async deletePreset(r, id) {
    const all = { ...(this.userConfig?.presets || {}) }; all[r.id] = (all[r.id] || []).filter(x => x.id !== id); if (!all[r.id].length) delete all[r.id];
    await this.saveUser({ presets: all }); this.popup = { type: "presets", roomId: r.id, manage: true };
  }
  visible(list) { return list.filter(e => !isHidden(this, e.id)); }
  /* ---------- per-page config: title, image, card order/visibility, ticker lines ---------- */
  pageCfg(key) { return this.config.pages?.[key] || {}; }
  /** cards in the configured order: keys listed in `order` first, the rest in their default position */
  orderCards(list, order = []) { const pos = k => { const i = order.indexOf(k); return i < 0 ? order.length + list.findIndex(c => c.key === k) : i; }; return [...list].sort((a, b) => pos(a.key) - pos(b.key)); }
  /** Settings → Dynamic: cards used around this time of day first (usual), and cards that are on before those (activeFirst).
      While a finger or popup is busy with the page the order stays put, so a light you just switched on does not jump away
      under your thumb; it moves a few seconds later */
  activeCards(key, list, room = null) {
    const ac = dynPage(this, "activeFirst", key), us = dynPage(this, "usual", key);
    if (!ac && !us) return list;
    const keep = this._activeOrder ||= {}, tc = this._stripTouch, since = tc?.key === key ? Date.now() - tc.at : Infinity,
      busy = (!!this.popup && (this.room?.id || "home") === key) || since < ACTIVE_HOLD, prev = keep[key];
    if (busy && prev) {
      if (!this.popup) { clearTimeout(this._activeT); this._activeT = setTimeout(() => this.requestUpdate(), ACTIVE_HOLD - since + 50); }
      const pos = k => { const i = prev.indexOf(k); return i < 0 ? prev.length : i; };
      return list.map((c, i) => ({ c, i })).sort((a, b) => pos(a.c.key) - pos(b.c.key) || a.i - b.i).map(x => x.c);
    }
    const out = this.dynOrder(key, list, room);
    keep[key] = out.map(c => c.key); return out;
  }
  dynOrder(key, list, room = null) {
    const us = dynPage(this, "usual", key), out = us ? usualOrder(list, key, us.min ?? 3) : list;
    return dynPage(this, "activeFirst", key) ? activeFirst(this, out, room) : out;
  }
  /** the order a page has right now: Dynamic (activeCards) and, on the home page, the situation. The page and edit mode (edit.js)
      both use it, so they can't drift apart; hold = false leaves out the short pause after a touch */
  nowOrder(key, list, room = null, hold = true) {
    const out = hold ? this.activeCards(key, list, room) : this.dynOrder(key, list, room);
    return key === "home" && this.config.situations ? orderBySituation(out, situationOf(this)) : out;
  }
  /** the card keys of a strip in render order (for usual-for-now: which card a tap landed on), and the templates to render */
  stripKeys(key, list) { (this._stripKeyMap ||= {})[key] = list.map(c => c.key); return list.map(c => c.tpl); }
  /** a tap on a card (not a drag) counts as a use of that card at this time of day, on this device */
  _stripClick(e, key) {
    if (this._drag > 6 || !dynPage(this, "usual", key)) return;
    const st = e.currentTarget, els = st.querySelector(":scope > .cardrow") ? [...st.querySelectorAll(":scope > .cardrow > *")] : [...st.children];
    const i = els.findIndex(el => el.contains(e.composedPath()[0]) || e.composedPath().includes(el)), k = this._stripKeyMap?.[key]?.[i];
    if (k) logUse(key, k);
  }
  /** Settings → Dynamic → temporary cards: playing media and busy appliances join the page while they run
      (the home page: from every room; a room page: from that room) */
  tempCards(list, room = null) {
    const c = dynPage(this, "temp", room ? room.id : "home"); if (!c) return list;
    const have = new Set([...list.flatMap(x => [x.key, ...(x.alias || [])]), ...(this.pageCfg(room ? room.id : "home").hidden || [])]), extra = [];   // a card hidden on purpose stays hidden
    for (const r of room ? [room] : this.rooms) {
      if (c.media !== false) for (const m of this.visible(r.ents.media)) if (m.state?.state === "playing" && !have.has(m.id)) extra.push({ key: m.id, label: label(this, m), tpl: mediaCard(this, m) });
      if (c.appliances !== false) for (const a of this.visible(r.ents.appliances)) { if (have.has(a.id) || have.has(a.key)) continue;
        let st = null; try { st = applianceState(this.hass, a).st; } catch { /* no reading */ }
        if (st === "running" || (st === "done" && c.done !== false)) extra.push({ key: a.id, label: cardCfg(this, a.id).name || deviceName(this.hass, a.device), tpl: applianceCard(this, a) }); }
    }
    return [...extra, ...list];
  }
  applyPage(key, list) { const pc = this.pageCfg(key), hid = new Set(pc.hidden || []); return this.orderCards(list, pc.order).filter(c => !hid.has(c.key) && !this.condHiddenCard(c.key)); }
  /** card hidden by the condition in its card settings: a simple comparison on an entity state, or the visibility template;
      template instances fall back to the `visible` field of their template */
  condHiddenCard(key) {
    const c = cardCfg(this, key);
    if (deviceHidden(c)) return true;
    if (c.visEntity || c.tplVisible) return condHiddenBy(this, c, "card:" + key);
    if (key.startsWith("tpl:")) { const m = templateInstance(this, key); return m ? condHidden(this, key, m.visible, m.visibleInvert) : false; }
    return false;
  }
  /** take a hand-added card off its page again: an add-list entry (a template instance also drops its settings), or a group / graph made for this page */
  async removeAdded(pageKey, key) {
    if (key.startsWith("group:") || key.startsWith("graph:")) { const kind = key.startsWith("group:") ? "groups" : "graphs", id = key.slice(6); await this.saveUser({ [kind]: (this.userConfig?.[kind] || this.config[kind] || []).filter(g => g.id !== id) }); await this.saveCardSettings(key, null); return; }
    const pc = this.pageCfg(pageKey); await this.savePage(pageKey, { ...pc, add: (pc.add || []).filter(k => k !== key), keep: pc.keep?.filter(k => k !== key) }); if (key.startsWith("tpl:") || key.startsWith(ACTION_CARD_PREFIX) || isAgenda(key)) await this.saveCardSettings(key, null);
  }
  /** template cards used to be pinned to a page (room); since 3.1 they are a library placed through edit mode: move the pins into the pages' add lists once */
  migrateTemplates() {
    const tpls = this.userConfig?.templates; if (!tpls || !tpls.some(x => x.room !== "none")) return;
    const pages = { ...(this.userConfig.pages || {}) };
    // a template without an id (an old config.json import) gets the one subscribeTemplates gives it, stored, so its instance can find it
    const next = tpls.map((x, i) => { if (x.room === "none") return x; const id = x.id || "tpl" + i, page = x.room || "home", pc = { ...(pages[page] || {}) }, key = `tpl:${id}:legacy`;
      pc.add = [...new Set([...(pc.add || []), key])]; pages[page] = pc; return { ...x, id, room: "none" }; });
    console.info("[hacasa-nova] template cards moved to the pages' add lists");
    this.saveUser({ templates: next, pages });
  }
  /** 3.1 shows fewer cards by itself. Settings from 3.0 keep what that version showed on its own, once: every card a page had beyond the new
      defaults goes into pages[key].keep, which shows like a card added by hand and leaves with the bin. Not in `add`, because a hand-added
      media player stops folding in its sibling players (linkMedia). New installs get `kept30` from the wizard; 3.1 betas that already used
      Add card are left as they are. Values and air quality cards are new in 3.1, playing media and busy appliances on the home view are not kept. */
  migrateKeep() {
    const u = this.userConfig, pages = { ...(u.pages || {}) };
    if (Object.values(pages).some(pc => (pc.add || []).some(k => !/^tpl:.*:legacy$/.test(k)))) { this.saveUser({ kept30: true }); return; }
    const keep = (key, keys) => { const hid = new Set(pages[key]?.hidden || []), list = keys.filter(k => !hid.has(k)); if (list.length) pages[key] = { ...(pages[key] || {}), keep: list }; };
    this._noAdded = true;
    try {
      keep("home", homeCards(this, this.home, true).map(c => c.key).filter(k => ["climate", "waste", "scenes", "energy"].includes(k)));
      // every area 3.0 listed, also those the new room filter leaves out of the navigation (a room with only a thermostat or a TV);
      // with a fixed room list that list decides, so every area may keep its cards
      const listed30 = r => Array.isArray(this.config.rooms) || r.ents.all.some(e => ["light", "switch", "media_player", "cover", "climate", "fan", "lock", "vacuum", "humidifier", "input_boolean"].includes(e.id.split(".")[0]) && !e.reg.entity_category);
      for (const r of buildRooms(this.hass, { ...this.config, rooms: Object.keys(this.hass.areas) }).filter(listed30)) {
        const e = r.ents, auto = new Set([...e.lights, ...e.switches, ...e.motion, ...e.strips, ...e.appliances.filter(a => a.power && !a.op), ...e.values].map(x => x.id));
        keep(r.id, this.roomAllCards(r).map(c => c.key).filter(k => !auto.has(k) && k !== "air" && !/^(group|graph):|^tpl/.test(k)));
      }
    } finally { this._noAdded = false; }
    console.info("[hacasa-nova] cards from 3.0 kept on their pages");
    this.saveUser({ pages, kept30: true });
  }
  tickerOn(key, items) {
    const pc = this.pageCfg(key), tk = pc.ticker || {}, skip = new Set(pc.tickerSkip || []), n = this.home?.home ?? 0;
    // #202: per page only while someone is home / nobody is home, and single sensors left out
    const quiet = (pc.tickerWhen === "home" && !n) || (pc.tickerWhen === "away" && n > 0);
    const custom = (pc.lines || []).map((l, i) => ({ k: "custom", uicon: l.icon || "mdi:text", text: this.templates?.[`line:${key}:${i}`]?.state })).filter(x => x.text && String(x.text).trim());
    return [...custom, ...(quiet ? [] : items.filter(it => tk[it.k] !== false && !(it.id && skip.has(it.id))))];
  }
  /** appliance features on/off for a plug; the popup stays open on the matching card form */
  async setApplianceMode(key, on) {
    const cards = { ...(this.userConfig?.cards || {}) }, c = { ...(cards[key] || {}) };
    if (on) delete c.noAppliance; else c.noAppliance = true;
    if (Object.keys(c).length) cards[key] = c; else delete cards[key];
    await this.saveUser({ cards });
    this.rooms = buildRooms(this.hass, this.config);
    const a = this.rooms.flatMap(r => r.ents.appliances).find(x => x.key === key);
    this.popup = a ? { type: "appliance", a, form: true } : key.startsWith("switch.") ? { type: "switch", e: { id: key, state: this.hass.states[key] }, form: true } : null;
    toSide(this);
  }
  /** every card a page can show (before hiding/ordering), for the page popup */
  pageCards(key, down) { return key === "home" ? homeCards(this, this.home) : this.roomCards(this.rooms.find(r => r.id === key), false, down); }
  /** bg: the background is saved along (the page settings), or everything is reset: the start page's photo from the wizard then moves into its page settings */
  async savePage(key, cfg, bg = !cfg) {
    const pages = { ...(this.userConfig?.pages || {}) };
    if (cfg && (cfg.headerSensors !== undefined || Object.keys(cfg).some(k => cfg[k] !== undefined && !(Array.isArray(cfg[k]) && !cfg[k].length) && !(typeof cfg[k] === "object" && !Array.isArray(cfg[k]) && cfg[k] && !Object.keys(cfg[k]).length)))) pages[key] = cfg; else delete pages[key];
    await this.saveUser({ pages, ...(bg && key === "home" && homeOwn(this.rawConfig) ? { homeImage: HOME_PHOTO } : {}) }); if (this.draft) this.draft = { ...this.draft, pages: this.rawConfig.pages }; this.popup = null;
  }
  basePath() { if (this.hashMode) return ""; return "/" + (this.route?.prefix || this.panel?.url_path || location.pathname.split("/")[1]).replace(/^\/+|\/+$/g, ""); }
  stripDragged() { return this._drag > 6; }
  /** true while the image is assumed to load; flips to false (and re-renders) when it 404s */
  bgOk(url) {
    if (!url) return false;
    const c = this._bgCache || (this._bgCache = new Map()); if (c.has(url)) return c.get(url);
    // photos that 404'd are remembered for the session (without the cache-bust), so every reload does not retry 8 paths per room (#149)
    const key = url.replace(/\?v=[^&]*$/, ""), missed = this._bgMiss || (this._bgMiss = new Map((() => { try { const v = JSON.parse(sessionStorage.getItem("hcn:bgmiss") || "{}"); return Array.isArray(v) ? [] : Object.entries(v); } catch { return []; } })()));
    if (Date.now() - (missed.get(key) || 0) < 10 * 60000) { c.set(url, false); return false; }   // retried after 10 minutes: a miss while HA restarts doesn't stick for the whole tab session
    c.set(url, true); const im = new Image();
    im.onerror = () => { c.set(url, false); missed.set(key, Date.now()); try { sessionStorage.setItem("hcn:bgmiss", JSON.stringify(Object.fromEntries(missed))); } catch {} this.requestUpdate(); };
    im.src = url; return true;
  }
  /** a few seconds after opening, the photos of the other rooms load quietly, one at a time, so a room switch shows its
   *  photo straight away instead of the old one holding behind the new page while it downloads. Not on a data saver */
  preloadBgs() {
    if (navigator.connection?.saveData) return;
    const urls = [...new Set([this.bgUrl(null), ...(this.rooms || []).map(r => this.bgUrl(r))])].filter(u => u && !u.startsWith("data:") && this.bgOk(u));
    const next = () => { const u = urls.shift(); if (!u || !this.isConnected) return; const im = new Image(); im.onload = im.onerror = () => setTimeout(next, 200); im.src = u; };
    next();
  }
  /** true once the photo is downloaded and decoded: until then the old background stays, so a big photo never paints in
      from top to bottom while it is still loading; the new one then fades in over the old */
  bgReady(url) {
    if (url.startsWith("data:")) return true;   // drawn right here (a built-in background's quick version): nothing to wait for
    const c = this._bgReady || (this._bgReady = new Map()); if (c.get(url)) return true;
    if (!c.has(url)) {
      // the Image is kept until it answers: one nobody holds can be collected before its decode settles, and the page then
      // waited for that background forever
      c.set(url, false); const im = new Image(), keep = this._bgImgs || (this._bgImgs = new Set());
      const done = () => { if (!keep.delete(im)) return; c.set(url, true); this.requestUpdate(); };
      keep.add(im); im.onload = () => (im.decode ? im.decode() : Promise.resolve()).then(done, done);
      // a photo that isn't there never counts as ready: it took the old one's place for a moment, and the next name that does
      // exist then faded in over the bare page
      im.onerror = () => { keep.delete(im); c.delete(url); this._bgCache?.set(url, false); this.requestUpdate(); };
      im.src = url;
    }
    return false;
  }
  /** photo for a room (or home): the first candidate path that loads, trying .jpg/.jpeg/.png/.webp for each */
  /** the background setting of a page as stored: a path, a media id or a built-in background ("hacasa:peach") */
  /** after sunset (sun.sun), or 20:00–07:00 without it: the night photo of a "day and night" background */
  get isNight() { const s = this.home?.sun?.state || this.hass?.states["sun.sun"]?.state; if (s) return s === "below_horizon"; const h = new Date().getHours(); return h < 7 || h >= 20; }
  /** dark mode for a "day and night" background that follows it: Classic's colour mode, otherwise Home Assistant's */
  get isDark() { return this.classList.contains("classic") ? this.classList.contains("cdark") : this.classList.contains("nlight") ? false : this.config?.themeMode === "dark" || this.config?.themeMode === "sun" || !!this.hass?.themes?.darkMode; }   // "sun" at night: nlight is off, so dark
  get bgEnv() { return { night: this.isNight, dark: this.isDark }; }
  /** no cache-bust for an area picture from HA: a new upload gets a new image id, so its address never shows a stale photo
   *  and the (full size) original is not downloaded again every hour */
  bgVer(u) { return !u || u.includes("?") || u.startsWith("/api/image/serve/") || /^(blob|data):/.test(u) ? u : u + "?v=" + BUILD; }
  /** the first of these backgrounds (as stored) that loads, trying .jpg/.jpeg/.png/.webp for each: { raw (as stored), url } */
  pickBg(list) {
    const all = [];
    for (const raw of list) {
      const u = imageSrc(this, raw);   // a photo picked from the media folder: its signed address
      if (!u) { if (!all.length) return { raw, url: "" }; continue; }   // not signed yet: nothing, rather than the next one for a moment
      const m = u.match(/^(.*)\.(jpe?g|png|webp)$/i);
      for (const x of m ? [u, ...["jpg", "jpeg", "png", "webp"].filter(e => e !== m[2].toLowerCase()).map(e => `${m[1]}.${e}`)] : [u]) all.push({ raw, url: this.bgVer(x) });
    }
    return all.find(x => this.bgOk(x.url)) || all[0] || { raw: "", url: "" };
  }
  bgRaw(room) { return this.pickBg(bgList(this, room)).raw; }
  bgUrl(room) { return this.pickBg(bgList(this, room)).url; }
  /** bound attribute values are set verbatim, so real quotes (no HTML entity) */
  /** a page's own look of its photo: brighter or darker, blurred, which part stays in view (page settings → Background) */
  /** the weather over the page photo, when it's on (Settings → Appearance, or per page); still in performance mode. A live landscape has its own */
  pageWeather(key) {
    const own = this.pageCfg(key)?.weather, on = own ? own === "on" : !!this.config.pageWeather, w = this.home?.weather;
    return on && w?.state && !isLand(this.bgRaw(key === "home" ? null : this.rooms?.find(r => r.id === key))) ? html`<div class="pwx">${sky(this, w.state, "page", !!this.config.perfMode)}</div>` : nothing;
  }
  bgLook(key) {
    const pc = lookOf(this, key), b = dimOf(pc.dim) / 100, bl = blurOf(pc.bgBlur);
    const lit = b !== 1 ? `brightness(${b})` : "", own = !!this.ownWash(pc);   // an overlay of your own keeps its colour: then only what lies under it gets brighter or darker
    const soft = [own ? lit : "", bl ? `blur(${bl}px)` : ""].filter(Boolean).join(" ");
    return (lit && !own ? `;--bgf:${lit}` : "") + (soft ? `;--bgs:${soft}` : "") + (bl ? `;--bgfxf:blur(${bl}px)` : "") + (["top", "bottom"].includes(pc.bgPos) ? `;--bgpos:center ${pc.bgPos}` : "");
  }
  /** an overlay that was picked: the page's, the default background's, or the one colour (or none) of a theme */
  ownWash(look) { return washOf(look) || flatWash(themeTokens(this.config.themeCss)["--hc-wash"]); }
  /** that overlay, also over the gradient of a page without a photo */
  bgWash(key) { const w = this.ownWash(lookOf(this, key)); return w ? `;--hc-wash:${w}` : ""; }
  bgStyle(url, seed) { if (this.bgOk(url)) return `--bg:url("${url}")`; let h = 0; for (const ch of seed || "home") h = (h * 31 + ch.charCodeAt(0)) % 360; return `--hue:${h}`; }
  scrollStrip(x) { const s = this.renderRoot.querySelector(".strip"); if (s) s.scrollLeft = x; }

  async loadNetHist(ids) { this._netKey = ids.join(); this._netAt = Date.now(); const h = await fetchNumeric(this.hass, ids, 1); for (const id in h) h[id] = thin(h[id]); this.netHist = { ...(this.netHist || {}), ...h }; }
  async loadBatteryEta(ids) { this._battKey = ids.join(); this.battEta = await batteryEta(this.hass, ids); }
  /** motion events of the camera's room (and doorbell triggers) for the camera popup */
  async loadCamEvents(pop, ids) {
    this.popup = { ...pop, events: null };
    const all = (await Promise.all(ids.map(id => fetchHistory(this.hass, id)))).flatMap(r => r || []).filter(r => r.s === "on").sort((a, b) => b.t - a.t);
    if (this.popup?.type === "camera" && this.popup.s?.entity_id === pop.s.entity_id) this.popup = { ...this.popup, events: all };
  }
  /** host and core info through the Supervisor API (only on supervised installs; otherwise stays empty) */
  async loadSystem() {
    this.sysInfo = null; const out = {};
    const get = async endpoint => { try { const r = await this.hass.callWS({ type: "supervisor/api", endpoint, method: "get" }); return r?.data ?? r ?? null; } catch { return null; } };
    out.host = await get("/host/info"); out.core = await get("/core/info");
    this.sysInfo = out;
  }
  /** hourly + daily forecast for the weather block next to the greeting */
  async loadWx() {
    const w = this.home.weather; if (!w) return;
    this._wxAt = Date.now(); this._wxId = w.entity_id;
    const get = async type => { try { const r = await this.hass.callWS({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type }, target: { entity_id: w.entity_id }, return_response: true }); return r?.response?.[w.entity_id]?.forecast || []; } catch { return []; } };
    const [hourly, daily] = await Promise.all([get("hourly"), get("daily")]);
    this.wx = { hourly, daily: daily.length ? daily : w.attributes.forecast || [] };
  }
  async loadForecast() {
    const w = this.home.weather; if (!w) return;
    this.popup = { ...this.popup, loading: true };
    try {
      const r = await this.hass.callWS({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: "hourly" }, target: { entity_id: w.entity_id }, return_response: true });
      const hourly = r?.response?.[w.entity_id]?.forecast || [];
      let daily = [];
      try { const d = await this.hass.callWS({ type: "call_service", domain: "weather", service: "get_forecasts", service_data: { type: "daily" }, target: { entity_id: w.entity_id }, return_response: true }); daily = d?.response?.[w.entity_id]?.forecast || []; } catch {}
      this.popup = { type: "weather", forecast: hourly, dailyForecast: daily };
    } catch (e) { this.popup = { type: "weather", forecast: [], dailyForecast: w.attributes.forecast || [] }; }
  }

  /* ---------- strip: wheel + mouse drag ---------- */
  _stripScroll(e) { const on = e.currentTarget.scrollLeft > 4; if (on !== !!this.stripScrolled) this.stripScrolled = on; if (!this._seRaf) this._seRaf = requestAnimationFrame(() => { this._seRaf = 0; this.stripEnd(); }); }   // measuring the cards once per frame, not per scroll event
  /** Nova: cards crossing an end of the row turn see-through there, instead of a dark shadow over them. The mask sits on each
      card: on the row it would make the row a backdrop root, and the glass of the cards would have nothing left to blur.
      Classic fades the row itself (classic.js); phones have a grid; performance mode (a new mask per scroll frame is the work
      it avoids) and the scaled preview keep the shadows. */
  _fadeCards(st) {
    const on = !this.preview && !this.config.perfMode && vpW() > 900 && !["classic", "in-card"].some(c => this.classList.contains(c));
    if (on !== this.classList.contains("cardfade")) { this.classList.toggle("cardfade", on); st.__geo = null; }
    if (!on) { for (const c of st.querySelectorAll(".card.fm")) { c.classList.remove("fm", "fmout"); c.__fm = ""; } return; }
    // measured once per render, not while scrolling: a scroll frame only writes
    const g = st.__geo ||= (l0 => ({ W: st.clientWidth, max: st.scrollWidth - st.clientWidth, P: parseFloat(getComputedStyle(st).paddingLeft) || 0,
      cards: [...st.querySelectorAll(".card")].filter(c => !c.parentElement.closest(".card")).map(c => { const r = rectOf(c); return { c, l: r.left - l0, w: r.width, z: parseFloat(getComputedStyle(c).zoom) || 1 }; }) }))(st.getBoundingClientRect().left - st.scrollLeft);
    // 64px wide and as strong as the shadows were (.38). P is the title line: from there a card leaving on the left also fades as
    // a whole, in step with how much of it has left, so it is gone when its right edge reaches the line
    const F = 64, O = 64, S = .38, { P, W } = g, x = st.scrollLeft, kl = st.__fk ??= x > 4 ? 1 : 0, kr = Math.min(1, Math.max(0, (g.max - x) / F));
    const lerp = (p, q, t) => p + (q - p) * Math.min(1, Math.max(0, t));
    for (const { c, l, w, z } of g.cards) {
      const a = l - x, b = a + w, left = kl > 0 && a < P + F, right = kr > 0 && b > W - F;
      let m = "";
      if (left || right) {
        const whole = a >= P ? 1 : 1 - kl * (1 - Math.min(1, Math.max(0, (b - P) / w)));
        const at = v => whole * (!left ? 1 : v <= P ? lerp(1 - kl, 1 - S * kl, v / P) : lerp(1 - S * kl, 1, (v - P) / F)) * (right ? lerp(1, 1 - S * kr, (v - W + F) / F) : 1);
        // stops in the card's own, unzoomed px, and only inside the mask (O px past each side, for the card's shadow): Firefox draws a gradient with stops far outside as one flat colour
        const lo = a - O * z, hi = b + O * z, xs = [lo, ...[0, P, P + F, W - F, W].filter(v => v > lo && v < hi).sort((p, q) => p - q), hi];
        m = `linear-gradient(to right,${xs.map(v => `rgba(0,0,0,${at(v).toFixed(3)}) ${((v - a) / z + O).toFixed(1)}px`).join(",")})`;
      }
      if (g.done && m === (c.__fm || "")) continue;   // unchanged: no repaint; after a render every mask is written once more (it may have reset the card's class or style)
      c.__fm = m; c.classList.toggle("fm", !!m); c.classList.toggle("fmout", !!m && left && a < P - .5); if (m) c.style.setProperty("--fm", m);
    }
    g.done = true;
    // the left fade eases in and out over .25s, as the shadow did
    const to = x > 4 ? 1 : 0; if (kl === to || st.__fkRaf) return;
    const t0 = performance.now();
    st.__fkRaf = requestAnimationFrame(t => { st.__fkRaf = 0; const d = Math.max(8, t - t0) / 250; st.__fk = to ? Math.min(1, kl + d) : Math.max(0, kl - d); this._fadeCards(st); });
  }
  /** the right-hand fade only while there are cards further along */
  stripEnd() { const st = this.renderRoot.querySelector(".strip"), f = this.renderRoot.querySelector(".sfade.r"); if (!st) return; const end = st.scrollLeft >= st.scrollWidth - st.clientWidth - 4;
    if (f) f.classList.toggle("off", end); st.classList.toggle("atend", end); st.classList.toggle("scrolled", st.scrollLeft > 4);
    this._fadeCards(st); }   // Classic fades the edges of the strip itself (classic.js)
  /** Settings → Appearance → Side margins: "narrow", "" or "wide" */
  get sideMargin() { return this.lookCfg?.sideMargin || ""; }
  /** card size on a desktop: --u (1 = a 320 × 200 card) so that five cards and their gaps fill the width between the page
      margins, the fifth ending where the weather block ends; never taller than the screen allows (u2: two rows under the
      title) and between .8 and 1.5. Phones and the dashboard card keep the CSS value.
      The size is that of the normal page margin: Side margins never makes a card bigger or smaller, only shows more or fewer (cols) */
  cardScale() {
    if (this.classList.contains("in-card") || vpW() <= 900) return null;
    const tk = themeTokens(this.lookCfg?.themeCss), k = tk["--hc-card-scale"], ts = Math.min(1.2, Math.max(.8, parseFloat(k) || 1)), g = parseFloat(tk["--hc-gap"] ?? 6), gap = g >= 0 ? g : 6;   // a theme's card size (one row; two rows fill the screen as it is)
    const W = this._hostW || vpW(), inner = W - .16 * vpW(), room = W - 2 * (SIDE[this.sideMargin] || .08) * vpW();   // room: between the margins as they are set
    const MIN = .9, cl = v => Math.min(1.5, Math.max(MIN, v));   // everything in a card scales with it (zoom), so not smaller than 90%
    // two rows always run exactly from the title to the end of the weather block: the largest card that still fits the
    // screen height (and 1.5) decides how many go in a row (5 on a 1080p screen), then the card grows a little to fill it;
    // one column fewer when that would make it smaller than MIN
    // how many cards go in a row, and whether one row is enough, is counted with the normal gap: a theme with more room
    // between the cards only makes them a little smaller (with its own gap one card fewer could fit, and all got much bigger)
    const G = 6, fill = (c, g = gap) => (inner - (c - 1) * g) / c / 320, cap = Math.min(1.5, (vpH() - 480) / (406 + G));
    let cols = Math.max(1, Math.ceil((inner + G) / (320 * cap + G) - 1e-6));
    if (cols > 1 && fill(cols, G) < MIN) cols--;
    const u2 = fill(cols);
    // a wider gap shrinks the card just enough for the same number to fit, measured at the normal margin, so Side margins still
    // never changes the card size; fits: how many there are room for between the margins as they are set
    const one = cl(Math.min(fill(5, G), .12 * vpH() / 100)) * ts, n1 = this.cardsFit(inner, one, G), u1 = Math.min(one, (inner - (n1 - 1) * gap) / n1 / 320), fits = this.cardsFit(room, u1, gap);
    return { room, gap, fits, u1, u2, cols: room === inner ? cols : this.cardsFit(room, u2, gap) };
  }
  /** cards that fit side by side in the width between the margins at scale u */
  cardsFit(room, u, gap = 6) { return Math.max(1, Math.floor((room + gap) / (320 * u + gap) + 1e-6)); }
  /** "Rijen kaarten: 2": the first half of the cards on the top row, the rest below; CSS decides whether two rows fit (desktop, tall enough) */
  stripRows(list, key) {
    const sc = this.cardScale(), n = list.length, own = key ? this.pageCfg(key)?.cardRows : null;   // a page can pick its own number of rows
    // two rows only when the option is on, the screen is tall enough (same test as the CSS) and the cards don't fit in one row
    const two = !!sc && (own ? own === "2" : this.config.cardRows === 2) && vpH() >= 850 && n > sc.fits;
    this.classList.toggle("rows2", two);
    if (sc) { const u = two ? sc.u2 : sc.u1; this.style.setProperty("--u", u + "px"); this.style.setProperty("--cz", u); }
    if (!two) return list;
    // the top row is filled first; more than two rows' worth: split evenly and both rows scroll
    const f = sc.cols, k = n > 2 * f ? Math.ceil(n / 2) : Math.min(f, n - 1);
    return html`<div class="cardrow">${list.slice(0, k)}</div><div class="cardrow">${list.slice(k)}</div>`;
  }
  stripFades() { return html`<div class=${classMap({ sfade: true, l: true, on: !!this.stripScrolled })}></div><div class="sfade r"></div>`; }
  /** energy page: today's use and return per hour, power peak and a 3 h sparkline */
  async loadEnergyToday() {
    const en = this.home.energy; this.energyHist = { ...(this.energyHist || {}), at: Date.now() };
    const solarId = enCfg(this).solarToday;
    const [use, sun, pw, sol] = await Promise.all([en.today ? hourlyToday(this.hass, en.today.entity_id) : null, en.returned ? hourlyToday(this.hass, en.returned.entity_id) : null, en.power ? fetchNumeric(this.hass, [en.power.entity_id], 24) : null, solarId ? hourlyToday(this.hass, solarId) : null]);
    const rows = pw?.[en.power?.entity_id] || [], peak = rows.length ? rows.reduce((a, b) => b.v > a.v ? b : a) : null;
    if (en.power) this.netHist = { ...(this.netHist || {}), [en.power.entity_id]: thin(rows.filter(r => r.t > Date.now() - 3 * 3600000)) };
    this.energyHist = { at: Date.now(), use: use || [], sun: sun || [], sol: sol || [], peak: peak ? { v: peak.v, t: new Date(peak.t) } : null };
  }
  /** plug with a meter: 3 h of power for the sparkline, today's kWh per hour from the recorder */
  async loadPlug(id, powerId, energyId) {
    if (this._plugBusy?.has(id)) return; (this._plugBusy ||= new Set()).add(id);
    const [hist, rows] = await Promise.all([fetchNumeric(this.hass, [powerId], 3), energyId ? hourlyToday(this.hass, energyId) : null]);
    const sp = (hist[powerId] || []), peak = sp.length ? sp.reduce((a, b) => b.v > a.v ? b : a) : null;
    const today = rows ? rows.reduce((n, r) => n + (r.v || 0), 0) : null, maxH = rows ? Math.max(...rows.map(r => r.v || 0), 0.001) : 1;
    this.plugHist = { ...(this.plugHist || {}), [id]: { at: Date.now(), spark: thin(sp), peak: peak ? { v: Math.round(peak.v), t: peak.t } : null, rows, today, maxH } };
    this._plugBusy.delete(id);
  }
  /** off-timer on a plug (on-timer when it is off): runs while the panel is open */
  /** plug timer: on the plug, in Home Assistant or in this browser; see plugtimer.js (#150) */
  setPlugTimer(a, min) { return setPlugTimer(this, a, min).catch(() => {}); }

  /** 24-hour on/off history of a light for the "today" card bottom: minutes on per clock hour, total and switch count */
  async loadLightHist(id) {
    const cur = this.lightHist?.[id]; if (cur?.hits && Date.now() - cur.at < 10 * 60000) return; if (this._lhBusy?.has(id)) return;
    if (Date.now() - (this._lhFail?.get(id) || 0) < 60000) return;   // a failed read is tried again after a minute, not on every render
    (this._lhBusy ||= new Set()).add(id);
    const rows = await fetchHistory(this.hass, id, 24);
    this._lhBusy.delete(id);
    // the recorder didn't answer (HA restarting, connection lost): keep the "…" instead of a day of "0 min on · 0×"
    if (!rows) { (this._lhFail ||= new Map()).set(id, Date.now()); return; }
    this._lhFail?.delete(id);
    rows.sort((a, b) => a.t - b.t);
    const now = Date.now(), start = now - 24 * 3600000, bars = Array(24).fill(0), steps = Array(96).fill(0), hits = Array(24).fill(0); let onMin = 0, count = 0;   // hits: times it turned on per hour, oldest first
    for (let i = 0; i < rows.length; i++) {
      if (rows[i].s !== "on") continue;
      if ((i && rows[i - 1].s !== "on") || (!i && rows[i].t > start)) { count++; hits[Math.max(0, Math.min(23, Math.floor((rows[i].t.getTime() - start) / 3600000)))]++; }
      const a = Math.max(start, rows[i].t.getTime()), b = Math.min(now, rows[i + 1] ? rows[i + 1].t.getTime() : now);
      for (let x = a; x < b; x += 60000) { bars[new Date(x).getHours()] += 1; steps[Math.min(95, Math.floor((x - start) / 900000))] += 1 / 15; onMin++; }
    }
    this.lightHist = { ...(this.lightHist || {}), [id]: { at: Date.now(), bars: bars.map(m => m / 60), steps: steps.map(v => Math.min(1, v)), onMin, count, hits } };
  }
  /** minutes a thermostat actively heated / cooled since midnight (hvac_action history) for the climate card bottom */
  async loadClimateHist(id) {
    const cur = this.climateHist?.[id]; if (cur && Date.now() - cur.at < 10 * 60000) return; if (this._chBusy?.has(id)) return;
    (this._chBusy ||= new Set()).add(id);
    const start = new Date(); start.setHours(0, 0, 0, 0); const from = start.getTime(), now = Date.now(), min = { heating: 0, cooling: 0 }; let known = false;
    try {
      const r = await this.hass.callWS({ type: "history/history_during_period", start_time: start.toISOString(), entity_ids: [id], minimal_response: false, no_attributes: false, significant_changes_only: false });
      const rows = (r?.[id] || []).map(x => ({ act: x.a?.hvac_action, t: (x.lu || x.lc) * 1000 }));
      rows.forEach((x, i) => { if (x.act != null) known = true; if (!(x.act in min)) return; const a = Math.max(from, x.t), b = rows[i + 1]?.t ?? now; if (b > a) min[x.act] += (b - a) / 60000; });
    } catch (e) { console.warn("[hacasa-nova] climate history failed", e); }
    this.climateHist = { ...(this.climateHist || {}), [id]: { at: Date.now(), heat: Math.round(min.heating), cool: Math.round(min.cooling), known } };
    this._chBusy.delete(id);
  }
  _stripDown(e) { this._stripTouch = { at: Date.now(), key: this.room?.id || "home" }; if (e.pointerType !== "mouse") return; const st = e.currentTarget; this._down = { x: e.clientX, s: st.scrollLeft, st }; this._drag = 0; st.classList.add("drag");
    const move = ev => { if (!this._down) return; const dx = ev.clientX - this._down.x; this._drag = Math.max(this._drag, Math.abs(dx)); this._down.st.scrollLeft = this._down.s - dx; };
    const up = () => { const st = this._down?.st; this._down = null; removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("blur", up); setTimeout(() => this._drag = 0, 50); if (st) this._glide(st, st.scrollLeft, true); };
    addEventListener("pointermove", move); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("blur", up); }
  /** a tap on the empty room around the cards, on touch screens, where the strip catches it: pass it on to what lies below.
      Not the end of a drag, and not on a phone: there the strip is the page itself, with nothing below it */
  _stripTap(e) {
    const st = e.currentTarget; if (e.target !== st || this._drag > 6 || getComputedStyle(st).position !== "absolute") return;
    st.style.pointerEvents = "none"; const under = this.renderRoot.elementFromPoint(e.clientX, e.clientY); st.style.pointerEvents = "";
    // an event and not click(): an SVG icon has no click()
    if (under && under !== this && !st.contains(under)) under.dispatchEvent(new MouseEvent("click", { bubbles: true, composed: true, cancelable: true, clientX: e.clientX, clientY: e.clientY }));
  }
  /** wheel scrolls the row sideways with an eased glide instead of jumping per notch */
  _stripWheel(e) {
    if (innerWidth <= 900 || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    e.preventDefault(); const st = e.currentTarget; this._wheelDir = Math.sign(e.deltaY);
    this._glide(st, (this._glideTo ?? st.scrollLeft) + e.deltaY * 1.2, false);
    clearTimeout(this._wheelIdle); this._wheelIdle = setTimeout(() => this._glide(st, this._glideTo, true), 160);   // wheel stopped: settle on a card
  }
  /** smooth-scroll to x (CSS snapping is off meanwhile, so it never jumps); snap=true settles on a card start: the next one in the wheel direction, else the nearest */
  _glide(st, x, snap) {
    const max = st.scrollWidth - st.clientWidth, pad = parseFloat(getComputedStyle(st).paddingLeft) || 0;
    if (snap) {
      const starts = [...new Set([...(st.querySelector(".cardrow") ? [...st.querySelectorAll(".cardrow>*")] : [...st.children].filter(c => !c.classList.contains("festrow"))).map(c => rectOf(c).left - st.getBoundingClientRect().left + st.scrollLeft - pad).filter(v => v > -2 && v < max).map(v => Math.max(0, v)), max])], from = st.scrollLeft, dir = this._wheelDir || 0; this._wheelDir = 0;
      const ahead = dir > 0 ? starts.filter(v => v > from + 2) : dir < 0 ? starts.filter(v => v < from - 2).reverse() : [];
      if (ahead.length && Math.abs(x - from) < Math.abs(ahead[0] - from)) x = ahead[0];   // a small nudge still moves one card in that direction
      else if (starts.length) x = starts.reduce((a, b) => Math.abs(b - x) < Math.abs(a - x) ? b : a);
    }
    this._glideTo = Math.max(0, Math.min(max, x)); st.classList.add("drag");
    // the browser animates the scroll itself (no frame loop to throttle); CSS snapping stays off until it has settled
    st.scrollTo({ left: this._glideTo, behavior: "smooth" });
    clearTimeout(this._glideEnd);
    this._glideEnd = setTimeout(() => { this._glideTo = null; if (!this._down) st.classList.remove("drag"); }, 450);
  }

  /** the weather style being tried in the weather card's settings shows everywhere until it is saved or closed */
  wxLook(c) { const g = this.popup?.draft?._g, ks = ["wxStyle", "wxBack", "wxSky", "wxIcon"].filter(k => g && k in g); return ks.length ? { ...c, ...Object.fromEntries(ks.map(k => [k, g[k]])) } : c; }

  /* ---------- render ---------- */
  render() {
    { setWxStyle(wxStyleOf(this.wxLook(this.lookCfg))); }
    if (!this.hass) return nothing;
    if (this.settings && studioOn(this)) return html`${wxDefs}${renderStudio(this)}
      ${draftOffer(this)}
      ${this.toast ? html`<div class=${classMap({ toast: true, info: this.toastCls === "info", ok: this.toastCls === "ok", out: !!this.toastOut })}>${this.toastCls === "ok" ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>` : nothing}${this.toast}</div>` : nothing}
      ${this.popup && (innerWidth <= 900 || fullPop(this.popup)) ? html`<div class="overlay" @click=${e => { if (e.target.classList.contains("overlay") || e.target.closest?.("[data-close]")) this.popup = null; }}>${this.safePopup()}</div>` : nothing}
      ${iconPicker(this)}
      ${this.idle ? saverScreen(this) : nothing}`;   // settings: one panel next to the real page (studio.js); popups show inside its preview, except on a phone and the ones that need the room (photo, icon, action card)
    const room = this.room, h = this.home;
    const isPage = this.settings || this.page;
    if (isPage || room) this.classList.remove("night", "nalert");   // the night look belongs to the home page only
    const lib = this.libPage(), bg = isPage ? (lib ? lib.bg(this) : "") : this.bgUrl(room);
    this._bgTone = isPage ? (!this.settings && !lib && PAGE_BG.includes(this.page) && !this.isDark ? "light" : null) : abstractTone(this.bgRaw(room));   // Sensors, Energy, Security, System: a light backdrop in Classic light   // a built-in background: light ones get dark text in Classic (updated)   // a library page has the picture of its title as photo
    // a photo shows only once it is ready (bgReady); meanwhile the last shown background holds. The switch fades the new one
    // in over the old (.bg.out, gone after the fade)
    // and nothing at all until it is known: before the saved settings arrive the defaults would flash by (the room colour,
    // then rooms/home.jpg), and a built-in or media-folder background has no address for a moment (drawn or signed first)
    // never longer than 4 s: for the settings after opening, and for each background that has no address yet
    const until = k => { const m = this._bgWait || (this._bgWait = new Map()); if (!m.has(k)) { m.set(k, Date.now() + 4000); setTimeout(() => this.requestUpdate(), 4100); } return Date.now() < m.get(k); };
    const raw = isPage ? "" : this.bgRaw(room);
    const pending = !this.preview && ((this.userConfig === undefined && until("settings")) || (!!raw && !bg && until(raw)));
    const ready = !pending && (!bg || !this.bgOk(bg) || this.bgReady(bg));
    // which background this is: a photo, the colour of a room without one (by its name) or a page's own backdrop
    const bgKey = !bg && isPage ? "plain:" + (PAGE_BG.includes(this.page) ? this.page : "") : this.bgOk(bg) ? bg : "grad:" + (room?.slug || "home");
    if (bgKey !== this._bgKey) {
      // another background: what is on screen now is frozen as it looks this moment (zoom, opacity, dim and blur, live
      // layer) and stays under the new one until that has faded in. Re-rendering the old one as a fresh element made it
      // snap back (zoom, look) or vanish (plain pages), and a background still loading left the bare page for a moment
      const cur = [...this.renderRoot.children].find(e => e.classList?.contains("bg") && !e.classList.contains("out"));
      if (cur) { const cs = getComputedStyle(cur), c = cur.cloneNode(true); c.classList.add("out"); c.querySelectorAll("video,iframe,canvas").forEach(x => x.remove()); c.style.transform = cs.transform; c.style.opacity = cs.opacity; this._bgOuts = [...(this._bgOuts || []).slice(-1), c]; }
      clearTimeout(this._bgT); this._bgT = null;
      if (ready) this._bgKey = bgKey; else this._bgKey = null;   // still loading: the frozen one holds, the next render switches
    }
    if (ready && this._bgOuts?.length && !this._bgT) this._bgT = setTimeout(() => { this._bgOuts = null; this._bgT = null; this.requestUpdate(); }, 700);
    // opening: nothing but the backdrop until the first background is there (at most 1.5 s), then the page and the
    // background come in together. Before, the text sat on the bare page colour until the photo faded in under it
    if (!this._booted) {
      if (!this._bootAt) { this._bootAt = Date.now(); setTimeout(() => this.requestUpdate(), 1550); }
      if (ready || this.preview || Date.now() - this._bootAt > 1500) this._booted = true; else return html`${wxDefs}`;
    }
    const own = isPage ? null : labLayout(this);
    if (own) return html`${wxDefs}${own}
      ${this.hass.connected === false ? html`<div class="offline"><ha-icon icon="mdi:lan-disconnect"></ha-icon>${t("Geen verbinding met Home Assistant")}</div>` : nothing}
      ${draftOffer(this)}
      ${this.toast ? html`<div class=${classMap({ toast: true, info: this.toastCls === "info", ok: this.toastCls === "ok", out: !!this.toastOut })}>${this.toastCls === "ok" ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>` : nothing}${this.toast}</div>` : nothing}
      ${this.idle ? saverScreen(this) : nothing}
      ${this.popup ? html`<div class=${this.popup.type === "wizard" ? "overlay wzov" : "overlay"} @click=${e => { if ((e.target.classList.contains("overlay") && this.popup?.type !== "wizard") || e.target.closest?.("[data-close]")) this.popup = this.popupBack(); }}>${this.safePopup()}</div>` : nothing}
      ${iconPicker(this)}`;   // a layout of your own in a local build (lab.js), with the panel's popups on top
    const phone = vpPhone(), pk = room ? room.id : "home", look = this.bgOk(bg) ? this.bgLook(pk) : "", wash = isPage ? "" : this.bgWash(pk);
    const minimal = this.config.hideRoomNavigation, topNav = this.config.phoneNav === "top";
    const morePill = minimal && (!phone || topNav) ? html`<button class=${classMap({ npill: true, pill: true, on: !!isPage })} type="button" title=${t("Meer")} aria-label=${t("Meer")} @click=${() => { this.drawer = false; this.openPopup({ type: "more" }); }}><ha-icon icon="mdi:dots-horizontal"></ha-icon></button>` : nothing;
    return html`${wxDefs}
      ${this._bgOuts || nothing}
      ${!ready ? nothing : keyed(bgKey, isPage && !bg ? html`<div class=${PAGE_BG.includes(this.page) ? `bg plain pk pk-${this.page}` : "bg plain"}></div>` : html`<div class=${classMap({ bg: true, abs: !!this._bgTone, land: isLand(raw), grad: !this.bgOk(bg), ow: !!wash, [lib?.bgClass || "x"]: !!lib?.bgClass })} style=${this.bgStyle(bg, room?.slug) + look + wash}>${!isPage && this.bgOk(bg) ? html`${abstractLayer(this, raw, lookOf(this, room ? room.id : "home"))}${liveLayer(this, room, bg)}` : nothing}${look.includes("--bgs") ? html`<i class="bgsoft"></i>` : nothing}</div>`)}
      ${!isPage && ready && !this.idle && !this.edit && isLand(raw) && this.bgOk(bg) ? planesLayer(this, "page") : nothing}
      ${ready && !lib && !this.idle && !isLand(raw) ? festLayer(this, isPage || lookOf(this, pk)?.bgMove !== "off") : nothing}${ready && !lib && !this.idle ? festTop(this) : nothing}
      ${!isPage && ready && !this.idle ? this.pageWeather(room ? room.id : "home") : nothing}
      <nav class=${classMap({ nav: true, open: this.drawer && !minimal, srch: !!this.searchOpen, topnav: topNav, minimal })} style=${"--side:" + sideRoom(this) + "px"}>
        <a class="logo" @click=${() => this.goHome()}><span class="mark"><img class="ico logo" src=${icon("hacasa")} alt="HaCasa">${this.idle ? nothing : festHat(this)}</span>${brandTitle(this.config.title || t("Thuis") + ".")}</a>
        ${minimal ? nothing : this.renderLinks(room, isPage)}
        ${topPills(this, morePill)}
        <div class="time"><b>${this.now}</b></div>
        ${phone && topNav && !minimal ? html`
          <button class=${classMap({ sbtn: true, on: !!this.searchOpen })} title=${t("Zoeken")} @click=${() => { this.searchOpen = !this.searchOpen; if (!this.searchOpen) this.search = ""; this.drawer = false; }}><img src=${icon(this.searchOpen ? "close" : "search")} alt=""></button>
          <button class="menu" title=${t("Menu")} @click=${() => { this.drawer = !this.drawer; this.navFloor = this.drawer ? this.floorOf(room) : null; }}><img src=${icon(this.drawer ? "close" : "menu")} alt="menu"></button>
          ${this.searchOpen && !this.settings ? searchBar(this) : nothing}` : nothing}
      </nav>
      ${topDrop(this)}
      ${phone && (!topNav || this.edit) ? this.renderBottomNav(room, isPage) : nothing}
      ${nowPlaying(this, phone)}
      ${keyed(this.settings ? "settings" : this.page || (room ? room.id : "home"), this.settings ? renderSettings(this) : lib ? this.renderLib(lib) : this.page ? renderPage(this, this.page) : room ? this.renderRoom(room) : this.renderHome(h))}
      ${this.hass.connected === false ? html`<div class="offline"><ha-icon icon="mdi:lan-disconnect"></ha-icon>${t("Geen verbinding met Home Assistant")}</div>` : nothing}
      ${draftOffer(this)}
      ${this.toast ? html`<div class=${classMap({ toast: true, info: this.toastCls === "info", ok: this.toastCls === "ok", out: !!this.toastOut })}>${this.toastCls === "ok" ? html`<ha-icon icon="mdi:check-circle-outline"></ha-icon>` : nothing}${this.toast}</div>` : nothing}
      ${slidesLayer(this)}
      ${this.idle || (this.preview?.settings && this.preview.stab === "saver" && !this.popup && !this.preview.sadd) ? saverScreen(this) : nothing}
      ${this.popup ? html`<div class=${this.popup.type === "wizard" ? "overlay wzov" : "overlay"} @click=${e => { if ((e.target.classList.contains("overlay") && this.popup?.type !== "wizard") || e.target.closest?.("[data-close]")) this.popup = this.popupBack(); }}>${this.safePopup()}</div>` : nothing}
      ${iconPicker(this)}
    `;
  }

  /** notification-row lines for appliances that are busy, waiting, need attention or just finished ("Vaatwasser: Bezig · 11% · klaar om 19:47") */
  applianceItems(list, each = false) {
    return list.filter(a => !isHidden(this, a.id) && !a.plain).map(a => {
      const cfg = cardCfg(this, a.id), st = applianceState(this.hass, a, cfg.threshold ?? 5), n = cfg.name || deviceName(this.hass, a.device);
      if (!APPLIANCE_ACTIVE.includes(st.st)) return null;
      const go = each ? { now: st.st === "alert" || st.st === "done", bid: `appl:${a.id}:${st.st}:${a.op ? this.hass.states[a.op.id]?.last_changed : +(st.doneAt || 0)}`, tap: () => this.openPopup({ type: "appliance", a }) } : {};
      return { ...go, k: "appliances", icon: st.st === "alert" ? "mdi:alert-circle-outline" : cfg.icon || applianceIcon(n), title: n, text: [st.label, applianceEnd(st)].filter(Boolean).join(", ") };
    }).filter(Boolean);
  }

  /** rooms grouped by HA floor (floor registry, lowest level first); rooms without a floor go last under "Overig" */
  get floorGroups() {
    const floors = Object.values(this.hass.floors || {}).sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
    const groups = floors.map(f => ({ id: f.floor_id, name: f.name, rooms: this.rooms.filter(r => r.floor === f.floor_id) })).filter(g => g.rooms.length);
    const rest = this.rooms.filter(r => !groups.some(g => g.rooms.includes(r)));
    return rest.length ? [...groups, { id: "_none", name: t("Overig"), rooms: rest }] : groups;
  }
  floorOf(room) { return room ? (this.floorGroups.find(g => g.rooms.includes(room))?.id ?? null) : null; }
  /** phones and tablets: glass pill at the bottom (home · rooms · more) plus a detached search button; the rooms tab opens the room sheet (renderLinks) above it */
  renderBottomNav(room, isPage) {
    const minimal = this.config.hideRoomNavigation;
    const srch = !minimal && this.searchOpen && !this.settings;
    const shortcuts = minimal ? [] : (this.config.bottomTabs || ["sensoren", "energie"]).map(k => PAGE_ALIAS[k] || k).filter(k => PAGES[k]);
    const isHome = !isPage && (room?.id ?? null) === (this.homeRoom?.id ?? null);
    const toggleSearch = () => { this.searchOpen = !this.searchOpen; if (!this.searchOpen) this.search = ""; this.drawer = false; };
    if (this.edit && !this.settings && !this.preview) return html`<div class="bnav"><div class="btabs pill edit"><span class="lbl"><ha-icon icon="mdi:pencil-outline"></ha-icon>${this.editKey === "home" ? t("Startpagina bewerken") : t("Kamer bewerken")}</span><a class="done" @click=${() => this.stopEdit()}>${t("Klaar")}</a></div></div>`;
    return html`<div class=${classMap({ bnav: true, srch })}>
      ${srch ? searchBar(this) : html`<div class=${classMap({ btabs: true, pill: true, minimal })}>
        <a class=${classMap({ active: isHome })} title=${t("Thuis")} @click=${() => this.goHome()}><img class="ico" src=${icon("home")} alt=""><span>${t("Thuis")}</span></a>
        ${minimal ? nothing : html`<a class=${classMap({ rtab: true, active: !!room && !isHome })} title=${t("Kamers")} @click=${() => { this.drawer = !this.drawer; this.navFloor = this.drawer ? this.floorOf(room) : null; }}><img class="ico" src=${icon("floorplan")} alt=""><span>${room ? room.name : t("Kamers")}</span></a>`}
        ${shortcuts.map(k => html`<a class=${classMap({ active: this.page === k })} title=${t(PAGES[k].label)} @click=${() => { this.drawer = false; this.goPath("__" + k + "__"); }}>${ico(PAGES[k].icon)}<span>${t(PAGES[k].label)}</span></a>`)}
        ${minimal ? nothing : html`<span class="sep"></span>`}
        <a class=${classMap({ more: true, active: !!isPage && (minimal || !shortcuts.includes(this.page) && !this.libNav().some(m => m.active)) })} title=${t("Meer")} @click=${() => this.openPopup({ type: "more" })}><img class="ico" src=${icon("dots")} alt=""><span>${t("Meer")}</span></a>
      </div>`}
      ${minimal ? nothing : html`<button class=${classMap({ sbtn: true, on: srch })} title=${t("Zoeken")} @click=${toggleSearch}><img src=${icon(srch ? "close" : "search")} alt=""></button>`}
    </div>`;
  }
    /** rooms that don't fit in the bar go under the "+N" pill (#195); the open room always stays in the bar.
      Runs after every render but only measures when the rooms, the open room or the panel width changed */
  fitRooms() {
    this.placeBar(); this.fitFloors();
    const rl = this.renderRoot.querySelector(".links:not(.floors) .rl"), ovf = rl?.querySelector(".ovf");
    if (!ovf || matchMedia("(max-width:900px)").matches) return;
    const links = [...rl.children].filter(a => a.tagName === "A");
    const bar = rl.parentElement, [L, R] = this.navSpace(bar);
    const sig = [this.offsetWidth, L, R, [...bar.children].filter(a => a !== rl).map(a => a.offsetWidth), ...links.map(a => a.textContent + a.classList.contains("active"))].join("|");
    if (!links.length || rl.dataset.fit === sig) return;
    rl.dataset.fit = sig;
    for (const a of links) a.classList.remove("ovh");
    ovf.classList.add("ovh");
    const rowH = links[0].offsetHeight + (parseFloat(getComputedStyle(rl).rowGap) || 0);
    const fits = () => { const on = [...links, ovf].filter(el => !el.classList.contains("ovh")), t0 = Math.min(...on.map(el => el.offsetTop));   // the bar centres its rows, so the first row moves as rows go
      return on.every(el => Math.round((el.offsetTop - t0) / rowH) < 1); };
    if (!fits()) {
      ovf.classList.remove("ovh");
      for (let i = links.length - 1; i >= 0 && !fits(); i--) if (!links[i].classList.contains("active")) links[i].classList.add("ovh");
    }
    const hidden = links.filter(a => a.classList.contains("ovh"));
    ovf.querySelector(".cnt").textContent = "+" + hidden.length;
    ovf.querySelectorAll(".dd>a").forEach((a, i) => a.classList.toggle("ovh", !links[i].classList.contains("ovh")));
  }
  /** the bar (or the search box in its place) stands halfway between the title and the first pill, so it moves along when those get
      wider, and it never takes more than the room between them. The phone's drawer has a place of its own */
  placeBar() {
    const el = this.renderRoot.querySelector(".nav>.links"); if (!el) return;
    const st = el.style;
    if (matchMedia("(max-width:900px)").matches) { st.removeProperty("--shift"); st.removeProperty("--room"); return; }
    const [L, R] = this.navSpace(el), shift = Math.round((L + R - el.parentElement.clientWidth) / 2) + "px", room = Math.max(0, Math.floor(R - L)) + "px";
    if (st.getPropertyValue("--shift") !== shift) st.setProperty("--shift", shift);
    if (st.getPropertyValue("--room") !== room) st.setProperty("--room", room);
  }
  /** the room for the links in the top bar, from the title to the first pill with air on both sides: [left, right] in the bar's own px */
  navSpace(el) {
    const nav = el.parentElement, logo = nav.querySelector(".logo"), kids = [...nav.children], GAP = Math.round(Math.max(24, Math.min(56, nav.clientWidth * .03)));
    // the title, the pills and the clock can change width without a render (the alarm's text, a font, turning a tablet)
    this._navRo ||= new ResizeObserver(() => requestAnimationFrame(() => { if (this.isConnected) this.fitRooms(); }));
    if (this._navSeen !== nav) { this._navRo.disconnect(); this._navSeen = nav; this._navKids = new Set(); }
    for (const x of kids) if (!this._navKids.has(x)) { this._navKids.add(x); this._navRo.observe(x); }
    const after = kids.slice(kids.indexOf(el) + 1).filter(x => x.offsetWidth);
    return [logo.offsetLeft + logo.offsetWidth + GAP, (after.length ? Math.min(...after.map(x => x.offsetLeft)) : nav.clientWidth + GAP) - GAP];
  }
  /** the floor menu (placeBar puts it in its place): what doesn't fit goes under "+N", the last one first. The open room's floor always stays in the bar */
  fitFloors() {
    const el = this.renderRoot.querySelector(".nav>.links.floors"), ovf = el?.querySelector(".ovf"), nav = el?.parentElement;
    if (!ovf || !el.offsetWidth || matchMedia("(max-width:900px)").matches) return;
    const [L, R] = this.navSpace(el), items = [...el.querySelectorAll(":scope>.fl:not(.ovf)")];
    const sig = () => [nav.clientWidth, L, R, el.offsetWidth, ...items.map(x => x.textContent.trim() + !!x.querySelector(":scope>a.active"))].join("|");
    if (el.dataset.fit === sig()) return;
    for (const x of items) x.classList.remove("ovh");
    ovf.classList.add("ovh");
    const fits = () => el.offsetWidth <= R - L;
    if (!fits()) {
      ovf.classList.remove("ovh");
      for (let i = items.length - 1; i >= 0 && !fits(); i--) if (!items[i].querySelector(":scope>a.active")) items[i].classList.add("ovh");
    }
    ovf.querySelector(".cnt").textContent = "+" + items.filter(x => x.classList.contains("ovh")).length;
    ovf.querySelectorAll(".og").forEach((g, i) => g.classList.toggle("ovh", !items[i]?.classList.contains("ovh")));
    el.dataset.fit = sig();
  }
  /** navigation: one pill per room, or (config.navMode "floors") one per floor with a room dropdown — hover on desktop, tap on touch/mobile */
  /** a library page that is open now (LIB_PAGES), or null; drawn even while its source is still loading (it says so itself) */
  libPage() { return this.settings || !this.page ? null : LIB_PAGES().find(lp => lp.key === this.page) || null; }
  /** the library pages as the last "rooms" of the room bar (each can be moved to More in its settings) */
  libNav() {
    const go = k => () => { this.drawer = false; this.navFloor = null; this.goPath("__" + k + "__"); };
    return [...LIB_PAGES().filter(lp => lp.inBar(this) && lp.ready(this)).map(lp => ({ name: lp.name(), icon: lp.icon, active: !this.settings && this.page === lp.key, go: go(lp.key) })),
      ...OVERVIEW_PAGES.filter(k => pageMode(this, k) === "bar").map(k => ({ name: t(PAGES[k].label), icon: PAGES[k].icon, active: !this.settings && this.page === k, go: go(k) }))];
  }
  /** a library page, laid out like a room: its title block, then its cards in the strip */
  renderLib(lp) {
    const m = lp.room(this);
    if (m.body) return m.body;   // a page that draws itself (the Mediatheek: libpage.js)
    if (m.carousel) return html`${m.title}${m.carousel}`;   // the music page's own row (an album's tracks, the queue)
    return html`${m.title}
      <div class="strip" @pointerdown=${this._stripDown} @click=${this._stripTap} @wheel=${this._stripWheel} @scroll=${this._stripScroll}>${this.stripRows(m.cards)}${festRow(this)}</div>${this.stripFades()}`;
  }
  renderLinks(room, isPage) {
    if (this.searchOpen && !this.drawer && !vpPhone()) return html`<div class="links pill srch">${searchBar(this)}</div>`;
    const mvs = this.libNav();
    let more = html`<span class="sep"></span><a class=${classMap({ more: true, active: !!isPage && !mvs.some(m => m.active) })} @click=${() => { this.drawer = false; this.openPopup({ type: "more" }); }}>${t("Meer")}</a><a class=${classMap({ search: true, active: !!this.searchOpen })} title=${t("Zoeken")} @click=${() => { this.searchOpen = !this.searchOpen; if (!this.searchOpen) this.search = ""; }}><img class="ico" src=${icon("search")} alt=""></a>`;
    const groups = this.config.navMode === "floors" ? this.floorGroups : [];
    let homeLink = nothing;   // (the bar has its own home tab)
    if (this.drawer && this.config.phoneNav === "top" && vpPhone()) {
      // menu at the top: no bottom bar, so the drawer holds everything More has, with the logo above and the version below
      homeLink = html`<a class="dhead" @click=${() => this.goHome()}><span class="mark"><img class="ico" src=${icon("hacasa")} alt=""></span>${brandTitle(this.config.title || t("Thuis") + ".")}</a>`;
      const modes = modeList(this);
      more = html`<span class="sep"></span>
        ${modes.map(m => html`<a class=${classMap({ mi: true, mode: true, on: m.on })} @click=${() => toggleMode(this, m)}>${anyIco(m.icon || "mdi:account-switch-outline")}<span>${m.label}</span><i></i></a>`)}
        ${modes.length ? html`<span class="sep"></span>` : nothing}
        ${moreItems(this).map(m => html`<a class=${classMap({ mi: true, active: m.key === "settings" ? !!this.settings : !!m.key && this.page === m.key })} @click=${() => { this.drawer = false; m.action ? m.action() : this.goPath(m.path); }}>${anyIco(m.icon)}<span>${m.label}</span></a>`)}
        <div class="dver">HaCasa Nova ${VERSION}</div>`;
    }
    const gar = this.drawer || vpPhone() || this.idle ? nothing : festGarland(this);
    if (groups.length < 2) return html`<div class="links pill">${homeLink}${gar}
      <div class="rl">${this.rooms.map(r => html`<a class=${classMap({ active: room?.id === r.id })} @click=${() => this.go(r)}>${roomLabel(this, r)}</a>`)}${mvs.map(mv => html`<a class=${classMap({ active: mv.active })} @click=${mv.go}>${mv.name}</a>`)}
        <div class=${classMap({ fl: true, ovf: true, open: this.navFloor === "ovf" })} @mouseleave=${() => { if (this.navFloor === "ovf") this.navFloor = null; }}>
          <a @click=${() => { this.navFloor = this.navFloor === "ovf" ? null : "ovf"; }}><b class="cnt"></b><ha-icon icon="mdi:chevron-down"></ha-icon></a>
          <div class="dd">${this.rooms.map(r => html`<a class=${classMap({ active: room?.id === r.id })} @click=${() => { this.navFloor = null; this.go(r); }}>${roomLabel(this, r)}</a>`)}${mvs.map(mv => html`<a class=${classMap({ active: mv.active })} @click=${mv.go}>${mv.name}</a>`)}</div>
        </div></div>${more}</div>`;
    const all = this.drawer && this.config.navExpand;   // mobile menu: every floor open, headers are just headings
    return html`<div class=${classMap({ links: true, pill: true, floors: true, expanded: all })}>${homeLink}${gar}
      ${groups.map(g => { const here = g.rooms.includes(room);
        return html`<div class=${classMap({ fl: true, open: all || this.navFloor === g.id })} @mouseleave=${() => { if (!this.drawer && this.navFloor === g.id) this.navFloor = null; }}>
          <a class=${classMap({ active: here })} @click=${() => { if (!all) this.navFloor = this.navFloor === g.id ? null : g.id; }}>${g.name}${here ? html`<small>${room.name}</small>` : nothing}${all ? nothing : html`<ha-icon icon="mdi:chevron-down"></ha-icon>`}</a>
          <div class="dd">${g.rooms.map(r => html`<a class=${classMap({ active: room?.id === r.id })} @click=${() => { this.navFloor = null; this.go(r); }}>${roomLabel(this, r)}</a>`)}</div>
        </div>`; })}${mvs.map(mv => html`<div class="fl"><a class=${classMap({ active: mv.active })} @click=${mv.go}>${mv.name}</a></div>`)}
      ${this.drawer ? nothing : html`<div class=${classMap({ fl: true, ovf: true, open: this.navFloor === "ovf" })} @mouseleave=${() => { if (this.navFloor === "ovf") this.navFloor = null; }}>
        <a @click=${() => { this.navFloor = this.navFloor === "ovf" ? null : "ovf"; }}><b class="cnt"></b><ha-icon icon="mdi:chevron-down"></ha-icon></a>
        <div class="dd"><div class="ogs">${groups.map(g => html`<div class="og"><small>${g.name}</small>${g.rooms.map(r => html`<a class=${classMap({ active: room?.id === r.id })} @click=${() => { this.navFloor = null; this.go(r); }}>${roomLabel(this, r)}</a>`)}</div>`)}${mvs.map(mv => html`<div class="og"><a class=${classMap({ active: mv.active })} @click=${mv.go}>${mv.name}</a></div>`)}</div></div>
      </div>`}${more}</div>`;
  }

  /** the title ticker shows its next line by moving the "show" class, without re-rendering the whole panel every 4 s
   *  (#198, P2). tick is a plain field: the next render picks the same line, so Lit leaves the classes as they are */
  nextTickerLine() {
    this.tick++;
    for (const tk of this.renderRoot?.querySelectorAll(".ticker") || []) {
      const rows = [...tk.children]; if (rows.length < 2) continue;
      const i = this.tick % rows.length; rows.forEach((d, k) => d.classList.toggle("show", k === i));
    }
  }
  renderTitle(temp, title, sub, items, extra = nothing, pageKey = "home", aside = nothing, hum = null, sensors = []) {
    const i = items.length ? this.tick % items.length : 0;
    const date = new Date().toLocaleDateString(locale(), { weekday: "long", day: "numeric", month: "long" });
    const readings = pageKey === "home" ? this.config.home : this.pageCfg(pageKey);
    const eyebrow = [date, temp != null && readings?.temperature !== "none" ? tw(t("{t}° binnen", { t: temp.toFixed(1) })) : "", hum != null && readings?.humidity !== "none" ? t("{h}% luchtvochtigheid", { h: Math.round(hum) }) : "", ...sensors.map(sensor => sensor.text)].filter(Boolean);
    return html`<section class=${classMap({ title: true, aside: aside !== nothing, editing: this.editing(pageKey) })} ${pressDir(this, { tap: () => {}, hold: () => canEdit(this) ? this.startEdit(pageKey) : this.openPopup({ type: "page", key: pageKey }) })}>
      <div class="tl">
        <div class="temp">${eyebrow.map((x, k) => html`${k ? html`<i class="dt"></i>` : nothing}<span>${x}</span>`)}${pageKey === "home" ? festDate(this) : nothing}</div>
        <h1>${title}</h1>
        ${sub ? html`<div class="sub">${sub}</div>` : nothing}
        ${items.length ? html`<div class="ticker">
          ${items.map((it, k) => { const body = html`${it.uicon ? anyIco(it.uicon) : inkIco(it.icon)}${it.title ? html`<b class="tt">${it.title}</b><i class="dt"></i>` : nothing}<span>${emph(it.text)}</span>`;
            return html`<div class=${k === i ? "show" : ""}>${it.tap ? html`<button class="tk" @click=${e => { e.stopPropagation(); it.tap(); }}>${body}</button>` : body}</div>`; })}
        </div>` : nothing}
        ${extra}
      </div>
      ${aside}
    </section>`;
  }

  /** status pills under the greeting (see pills.js): built-in lights, doors & windows, attention plus the user's own */
  renderPills(h, key = "home") { return renderPills(this, key, h); }
  /** weather block next to the greeting: animated icon + temperature, condition, high/low and wind, then one glass bar with the next hours and tomorrow */
  renderWx(w, phone = !!this.config.home?.wxMobile, bar = true, ico) {   // ico: the widget's own icon style, else the card's   // bar: the hours and tomorrow under it (the weather widget can switch it off)
    if (!w) return nothing;
    const a = w.attributes, fx = this.wx || {}, now = Date.now(), { today, tomorrow } = wxDays(this);
    const hours = (fx.hourly || []).filter(f => new Date(f.datetime).getTime() > now - 30 * 60000).slice(0, 5);
    const hi = num(today?.temperature), lo = num(today?.templow);
    const line = [hi != null && lo != null ? `H ${Math.round(hi)}° · L ${Math.round(lo)}°` : "", a.wind_speed != null ? t("Wind {n}", { n: `${Math.round(a.wind_speed)} ${a.wind_speed_unit || t("km/u")}` }) : ""].filter(Boolean).join(" · ");
    const th = num(tomorrow?.temperature), tl = num(tomorrow?.templow);
    return html`<div class=${classMap({ wx: true, wxm: phone })} @click=${ev => { ev.stopPropagation(); this.openPopup({ type: "weather" }); }}>
      <div class="big">${wxIcon(condNow(this, w), 58, ico)}<div class="t">${tw(num(a.temperature) == null ? "–" : String(Math.round(num(a.temperature))))}<sup>°</sup></div></div>
      <div class="cnd">${condText(condNow(this, w))}${wxExpect(this) ? html`<i class="dt"></i>${wxExpect(this)}` : nothing}</div>
      ${line ? html`<div class="hl">${line}</div>` : nothing}
      ${bar && (hours.length || tomorrow) ? html`<div class="wbar">${hours.map(f => html`<div>${hourLabel(new Date(f.datetime), t("{h}u", { h: new Date(f.datetime).getHours() }))}${wxIcon(nightCond(f.condition, nightAt(this.hass, f.datetime, f.is_daytime)), 24, ico)}<b>${Math.round(num(f.temperature) ?? 0)}°</b></div>`)}
        ${tomorrow ? html`<div class="tm">${t("Morgen")}${wxIcon(tomorrow.condition, 24, ico)}<b>${th != null ? Math.round(th) + "°" : ""}${tl != null ? html`<em> / ${Math.round(tl)}°</em>` : nothing}</b></div>` : nothing}</div>` : nothing}
    </div>`;
  }

  /** what the home page's notification line can say. each: for the bell on a phone (bell.js), with a row per door and per pickup;
      now = going on until it is solved, bid = this one time it happens */
  homeItems(h, each = false) {
    const items = [];
    if (h.energy.today) items.push({ k: "energy", icon: "mdi:flash-outline", title: t("Energie"), text: t("Vandaag {n} kWh verbruikt", { n: (+h.energy.today.state).toFixed(1) }) + (h.energy.returned ? ", " + t("{n} kWh teruggeleverd", { n: (+h.energy.returned.state).toFixed(1) }) : ""), ...(each ? { tap: () => this.openPopup({ type: "energy" }) } : {}) });
    for (const w of each ? h.waste.filter((x, i) => !i || (x.days != null && x.days === h.waste[0].days)) : h.waste.slice(0, 1)) items.push({ k: "waste", icon: "mdi:trash-can-outline", title: w.label, text: cap(wasteSentence(w).replace(w.label, "").replace(/^[:\s]+/, "")),
      ...(each ? { now: w.days != null && w.days <= 1 && !wasteOut(w), bid: `waste:${w.label}:${w.date}`, tap: () => this.openPopup({ type: "waste" }) } : {}) });
    const tcal = new Set(tickerCalendars(this.hass, this.config.home, this.home.calendars));   // no waste calendars: pickups have their own line
    const ev = nextEvent((this.events || []).filter(x => tcal.has(x.cal))); if (ev) items.push({ k: "agenda", icon: "mdi:calendar-blank-outline", title: ev.summary, text: eventWhenShort(ev), ...(each ? { tap: () => this.openPopup({ type: "agenda" }) } : {}) });
    for (const n of this.notifications.slice(0, 2)) items.push({ k: "notifications", icon: "mdi:bell-outline", title: n.title || t("Melding"), text: (n.message || "").replace(/\s+/g, " ").slice(0, 70) });
    if (h.attention.length) items.push({ k: "attention", icon: "mdi:alert-circle-outline", title: `${h.attention.length} ${h.attention.length === 1 ? t("melding") : t("meldingen")}`, text: `${h.attention[0].name} ${h.attention[0].text}` });
    if (each) for (const e of h.doorsOpen) items.push({ k: "doors", icon: "mdi:door-open", title: name(this.hass, e), text: t("Staat open"), since: e.state.last_changed, now: true, bid: `door:${e.id}:${e.state.last_changed}`, tap: () => openFor(this, e.state, { e, r: this.rooms.find(r => r.ents.doors.some(x => x.id === e.id)) }) });
    else if (h.doorsOpen.length) items.push({ k: "doors", icon: "mdi:door-open", title: h.doorsOpen.map(e => name(this.hass, e)).join(", "), text: h.doorsOpen.length === 1 ? t("Staat open") : t("Staan open") });
    for (const m of modeList(this).filter(m => m.on)) items.push({ k: "modes", uicon: m.icon || "mdi:account-switch-outline", title: m.label, text: t("Actief") });
    items.push(...this.applianceItems(this.rooms.flatMap(r => r.ents.appliances), each));
    items.unshift(...forgotItems(this).map(x => ({ ...x, now: true })));
    { const wi = warningItem(this); if (wi) items.unshift({ ...wi, now: true, bid: `weather:${wi.title}:${wi.text}` }); }   // an official weather warning comes first; a tap opens it in the weather popup
    const su = selfUpdate(this);   // a newer HaCasa Nova: first in the row, tap = what's new (+ install via HACS)
    if (su) items.unshift({ k: "update", icon: "mdi:arrow-up-circle-outline", title: t("HaCasa Nova {v}", { v: String(su.to).replace(/^v/, "") }), text: t("update beschikbaar · tik voor wat er nieuw is"), tap: su.open, now: true, bid: "update:" + su.to });
    return items;
  }

  renderHome(h) {
    const items = vpSmall() ? [] : this.homeItems(h);   // a phone: in the bell (bell.js)
    // with the situations on (config.situations) the cards that matter now come first: morning, evening, night, away
    const editing = this.editing("home"), sit = this.config.situations ? situationOf(this) : null;
    // night (config.nightDim, on by default): the photo dimmed and only "All shut?", security, the climate, cameras and the cards set to
    // "show at night" in their card settings; motion or a door wakes it a little
    const night = sit === "night" && this.config.nightDim !== false && !editing;
    this.classList.toggle("night", night); this.classList.toggle("nalert", night && nightAlert(this));
    const cards = editing ? editStrip(this, "home") : this.stripKeys("home", this.nowOrder("home", this.tempCards(this.applyPage("home", homeCards(this, h)))).filter(x => !night || nightShown(cardCfg(this, x.key), x.key)));
    return html`
      ${this.renderTitle(h.temp, t(this.pageCfg("home").title || this.config.home?.greeting || "") || festWish(this) || greeting(), "", vpSmall() ? [] : this.tickerOn("home", items), html`${this.renderPills(h)}${quickRow(this)}`, "home", widgetSpot(this, "home"), h.hum, h.headerSensors)}
      ${editing ? editTools(this, "home") : nothing}
      <div class="strip" @pointerdown=${this._stripDown} @click=${e => { this._stripTap(e); this._stripClick(e, "home"); }} @wheel=${this._stripWheel} @scroll=${this._stripScroll}>${this.stripRows(cards, "home")}${festRow(this)}</div>${this.stripFades()}
      ${!cards.length ? html`<div class="empty">${t("Geen kaarten: wijs entiteiten toe aan ruimtes in Home Assistant.")}</div>` : nothing}
      ${editing ? editBar(this, "home") : nothing}
      <div class=${classMap({ banner: true, go: vpPhone(), nobnav: this.config.phoneNav === "top", show: h.motion.length > 0 && !editing && !this.searchOpen })} role=${vpPhone() ? "button" : nothing} @click=${() => { if (vpPhone() && h.motion.length) this.go([...h.motion].sort((a, b) => new Date(b.motion?.last_changed || 0) - new Date(a.motion?.last_changed || 0))[0]); }}><img class="ico" src=${icon("motion")} alt=""><span>${t("Beweging in {rooms}", { rooms: h.motion.map(r => inText(r.name)).join(", ") })}</span></div>`;
  }

  /** every card of a room as { key, label, tpl } (key = entity/device id or a fixed name) */
  /** a room shows its lights, plugs (switches, power strips, plugs with a meter) and motion sensors by itself, as long as they work;
      everything else in the area comes through Add card (pages[room].add) and leaves with the bin. Groups, graphs and templates made for the room stay.
      down: also the ones that are unavailable (page settings → Cards, pages[room].showDown) */
  roomCards(r, all = false, down = !!this.pageCfg(r.id).showDown) {
    const list = this.roomAllCards(r);
    if (all || labShowAll(this.hass, r.id)) return list;
    const e = r.ents, pc = this.pageCfg(r.id), added = new Set([...(pc.add || []), ...(pc.keep || [])]), ok = x => down || !isDown(x);
    const def = new Set([...e.lights.filter(ok), ...e.switches.filter(ok), ...e.covers.filter(ok), ...e.motion.filter(ok)].map(x => x.id));   // covers too: shutters are as everyday as lights
    for (const st of e.strips) if (st.switches.some(ok)) def.add(st.id);
    for (const a of e.appliances) if (a.power && (!a.op || a.wd) && ok(a.power)) def.add(a.id);   // a WashData device shows like the plug it watches
    return list.filter(x => def.has(x.key) || added.has(x.key) || (x.alias || []).some(k => added.has(k)) || x.key.startsWith("group:") || x.key.startsWith("graph:") || x.key.startsWith("tpl") || (x.key.includes(".") && e.all.some(y => y.id === x.key && y.added)));
  }
  /** how many devices this room leaves out because they are unavailable; cards hidden by hand don't count */
  downCount(r) {
    if (this.pageCfg(r.id).showDown) return 0;
    const up = new Set(this.roomCards(r, false, false).map(c => c.key));
    return this.applyPage(r.id, this.roomCards(r, false, true)).filter(c => !up.has(c.key)).length;
  }
  roomAllCards(r) {
    const e = r.ents, v = l => this.visible(l), nm = x => label(this, x), dn = x => cardCfg(this, x.id).name || deviceName(this.hass, x.device);
    const list = [];
    const add = (arr, lbl, tpl, alias = null) => arr.forEach(x => list.push({ key: x.id, label: lbl(x), tpl: tpl(x), alias: alias ? alias(x) : undefined }));
    add(v(e.lights), nm, x => lightCard(this, x));
    add(v(e.climate), nm, x => climateCard(this, x.state, name(this.hass, x)));
    add(v(e.media), nm, x => mediaCard(this, x));
    add(v(e.covers), nm, x => coverCard(this, x));
    add(v(e.strips), dn, x => stripCard(this, x), x => x.switches.map(s => s.id));
    add(v(e.fans), nm, x => fanCard(this, x));
    add(v(e.locks), nm, x => lockCard(this, x));
    add(v(e.vacuums), nm, x => vacuumCard(this, x));
    add(v(e.humidifiers), nm, x => humidifierCard(this, x));
    add(v(e.appliances), dn, x => applianceCard(this, x), x => [x.key, x.switch?.id, x.power?.id, x.op?.id].filter(Boolean));
    (this.config.templates || []).filter(tc => (tc.room === r.id || tc.room === r.slug) && !condHidden(this, tc.id, tc.visible, tc.visibleInvert)).forEach((tc, i) => list.push({ key: tc.id, label: tc.name || t("Template"), tpl: templateCard(this, tc, i) }));
    (this.config.groups || []).filter(g => (g.room === r.id || g.room === r.slug) && g.members?.length).forEach(g => list.push({ key: "group:" + g.id, label: g.name || t("Groep"), tpl: groupCard(this, g) }));
    (this.config.graphs || []).filter(g => (g.room === r.id || g.room === r.slug) && g.entity).forEach(g => list.push({ key: "graph:" + g.id, label: g.name || t("Grafiek"), tpl: graphCard(this, g) }));
    if (v(e.scenes).length) list.push({ key: "scenes", label: t("Scènes"), tpl: roomScenesCard(this, v(e.scenes)) });
    if (e.lights.length && !this.config.noPresets) list.push({ key: "presets", label: t("Lichtscènes"), tpl: presetCard(this, r) });
    add(v(e.cameras), nm, x => roomCameraCard(this, x));
    add(v(e.switches), nm, x => switchCard(this, x));
    add(v(e.doors), nm, x => sensorCard(this, x, "door"));
    add(v(e.windows), nm, x => sensorCard(this, x, "window"));
    add(v(e.motion), nm, x => sensorCard(this, x, "motion"));
    add(v(e.other), nm, x => sensorCard(this, x, "binary"));
    add(v(e.values), nm, x => valueCard(this, x));
    if (e.air.length) list.push({ key: "air", label: t("Luchtkwaliteit"), tpl: airCard(this, r) });
    // hand-added template instances and panel cards (entities added by hand are already in r.ents through the model)
    if (!this._noAdded) for (const key of (this.pageCfg(r.id).add || [])) if (!key.includes(".") && !list.some(c => c.key === key)) { const c = addedCard(this, key, r.id); if (c) list.push({ key, label: c.label, tpl: c.tpl }); }
    return list;
  }

  /** a popup whose entity vanished mid-render (fast switching, a removed entity) closes instead of breaking the whole panel (#153) */
  safePopup() { try { return renderPopup(this, this.popup); } catch (e) { console.warn("[hacasa-nova] popup closed after a render error", this.popup?.type, e); noteError("popup " + this.popup?.type, e); setTimeout(() => { this.popup = null; }, 0); return nothing; } }

  /* ---------- edit mode: edit.js renders the strip and the bar, these hold the state and save ---------- */
  startEdit(key) { if (studioOn(this) && !this.preview) { this.popup = null; this.drawer = false; this.searchOpen = false; this._phEdit = isPhone(); this.sopen = false; this.goPath("__settings__"); return; }   // a phone: the page itself with a bar under it, the settings as a popup (studio.js). Elsewhere the studio: settings next to this page, in edit mode
    this.edit = true; this.editKey = key; this.editOrder = null; this.editDrag = null; this.popup = null; this.drawer = false; this.searchOpen = false; }
  stopEdit() { this.edit = false; this.editOrder = null; this.editDrag = null; }
  editing(key) { return !!this.edit && this.editKey === key && !this.settings; }
  async setHidden(key, cardKey, hide) { const pc = this.pageCfg(key), cur = pc.hidden || []; await this.savePage(key, { ...pc, hidden: hide ? [...new Set([...cur, cardKey])] : cur.filter(k => k !== cardKey) }); }
  /** card `k` was moved in edit mode: only its place in your own order changes (edit.js), not the cards that are first just for now */
  async saveOrder(k, from) {
    if (!this.editOrder) return; const key = this.editKey, { order, first } = movedOrder(this, key, k, from);
    await this.savePage(key, { ...this.pageCfg(key), order });
    if (first.length) this.showToast(t("Plek bewaard. Nu staat vooraan: {s}", { s: first.slice(0, 3).join(", ") }), 5000);
  }
  /** the card settings of a card by its page key (entity id, or device:<id> for appliances and power strips) */
  openCardForm(key) {   // key: or the popup of the card itself
    if (this.sadd && !this.sadd.editing && inSide(this)) { if (addTrial(this)?.key !== key) this.showToast(t("Voeg eerst de nieuwe kaart toe, of annuleer"), 3000, "info"); return; }   // the card being added has its settings open already
    const own = typeof key === "string" && key.startsWith(ACTION_CARD_PREFIX);   // an action card has an editor of its own
    if (!own && !this.settings && !this.preview && studioOn(this) && !isPhone()) { this._cardNext = key; this.goPath("__settings__"); return; }   // from a card's own popup: the settings open with this card in the side panel (cardNext)
    if (typeof key === "string") this.formFor(key); else this.popup = { ...key, menu: false, form: true, back: undefined };
    toSide(this);   // in the studio: in the side panel, next to the card itself
  }
  /** the settings just opened for one card: its settings in the side panel. Done goes back to the page you came from, also when the card stands on another one */
  cardNext() {
    const key = this._cardNext; this._cardNext = null;
    if (typeof key === "string") this.formFor(key); else this.popup = { ...key, menu: false, form: true, back: undefined };
    toSide(this, { page: true }); this._cardFrom = this.sadd ? { page: this.studioKey(), back: this._backKey } : null;
  }
  formFor(key) {
    if (key.startsWith(ACTION_CARD_PREFIX)) { this.openPopup({ type: "actionCard", key }); return; }
    if (key.startsWith("device:")) {
      const dev = key.slice(7), a = this.rooms.flatMap(r => r.ents.appliances).find(x => x.device === dev), st = this.rooms.flatMap(r => r.ents.strips).find(x => x.device === dev);
      if (a) this.popup = { type: "appliance", a, form: true }; else if (st) this.popup = { type: "strip", st, form: true };
      return;
    }
    const s = this.hass.states[key];
    if (!s) { this.popup = { type: "cardcfg", key, form: true }; return; }   // a panel card or template instance: settings only
    const r = this.rooms.find(r => r.ents.all.some(e => e.id === key));
    openFor(this, s, r ? { e: r.ents.all.find(e => e.id === key), r } : null);
    if (this.popup) this.popup = { ...this.popup, form: true, menu: false };
  }

  /** what a room's notification line can say; on a phone it is in the bell (bell.js) */
  roomItems(r) {
    const e = r.ents;
    const items = [];
    for (const d of [...e.doors, ...e.windows].filter(x => isOn(x.state))) items.push({ k: "doors", id: d.id, icon: "mdi:door-open", title: name(this.hass, d), text: t("Staat open") });
    for (const m of e.media.filter(x => x.state?.state === "playing")) items.push({ k: "media", id: m.id, icon: "mdi:play", title: name(this.hass, m), text: t("Speelt {title}", { title: m.state.attributes.media_title || m.state.attributes.app_name || "" }) });
    items.push(...this.applianceItems(e.appliances));
    for (const b of e.battery.filter(x => +x.state?.state <= (this.config.home?.lowBattery ?? 20))) items.push({ k: "battery", id: b.id, icon: "mdi:battery-20", title: name(this.hass, b), text: t("Batterij {n}%", { n: b.state.state }) });
    items.unshift(...forgotItems(this, r));
    if (r.lights.length) items.push({ k: "lights", icon: "mdi:lightbulb-outline", title: t("Lampen"), text: r.lightsOn ? t("{n} van {m} aan", { n: r.lightsOn, m: r.lights.length }) : t("Alles uit") });
    { const skip = new Set(this.pageCfg(r.id).tickerSkip || []), bs = this.config.home?.bannerSensors, mot = e.motion.filter(x => !skip.has(x.id) && x.state);   // sensors left out in the page settings don't count (#202)
      const last = mot.map(x => x.state).sort((a, b) => new Date(b.last_changed) - new Date(a.last_changed))[0], on = mot.filter(x => !bs || bs.includes(x.id)).some(x => isOn(x.state));
      if (last) items.push({ k: "motion", icon: "mdi:motion-sensor", title: t("Beweging"), text: on ? t("Nu") : relTime(last.last_changed) }); }
    return items;
  }

  renderRoom(r) {
    const items = vpSmall() ? [] : this.roomItems(r);   // a phone: in the bell (bell.js)
    const editing = this.editing(r.id), cards = editing ? editStrip(this, r.id) : this.stripKeys(r.id, this.nowOrder(r.id, this.tempCards(this.applyPage(r.id, this.roomCards(r)), r), r));
    const down = cards.length ? 0 : this.downCount(r);
    return html`
      ${this.renderTitle(r.temp, r.name, "", vpSmall() ? [] : this.tickerOn(r.id, items), this.renderPills(null, r.id), r.id, widgetSpot(this, r.id, r), r.hum, r.headerSensors)}
      ${editing ? editTools(this, r.id) : nothing}
      <div class="strip" @pointerdown=${this._stripDown} @click=${e => { this._stripTap(e); this._stripClick(e, r.id); }} @wheel=${this._stripWheel} @scroll=${this._stripScroll}>${this.stripRows(cards, r.id)}${festRow(this)}</div>${this.stripFades()}
      ${!cards.length ? html`<div class="empty">${t("Geen apparaten in deze ruimte.")}${down ? " " + (down === 1 ? t("1 is onbereikbaar.") : t("{n} zijn onbereikbaar.", { n: down })) : nothing}</div>` : nothing}
      ${editing ? editBar(this, r.id) : nothing}
      <div class=${classMap({ banner: true, nobnav: this.config.phoneNav === "top", show: r.motionOn && !editing && !this.searchOpen })}><img class="ico" src=${icon("motion")} alt=""><span>${t("Beweging in de {room}", { room: inText(r.name) })}</span></div>`;
  }
}

if (!customElements.get(TAG)) customElements.define(TAG, HacasaNova);
import "./card.js";
import "./iconset.js";
