import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { reminderStreams, wasteContainerLabel, wasteReminderPayload, wasteTargets } from "./waste-reminders.js";

const tests = new WeakMap();

async function sendTest(p, targets, kinds, label) {
  if (tests.get(p)?.busy) return;
  tests.get(p)?.stop?.();
  const run = { busy: true };
  tests.set(p, run);
  p.requestUpdate();
  const hass = p.hass, actions = new Map(), stamp = Date.now().toString(36);
  const prefix = "HACASA_WASTE_TEST|" + stamp;
  let unsub, stopped = false;
  const timer = setTimeout(() => run.stop(), 300000);
  run.stop = () => {
    stopped = true;
    clearTimeout(timer);
    const stop = unsub;
    unsub = null;
    stop?.()?.catch?.(() => {});
  };
  try {
    const container = wasteContainerLabel(label);
    const deliveries = targets.flatMap(id => kinds.map(kind => {
      const payload = wasteReminderPayload(kind, container, `hacasa-waste-test-${stamp}-${kind}`, verb => `${prefix}|${id}|${kind}|${verb}`);
      payload.title = t("Test · {titel}", { titel: payload.title });
      for (const action of payload.data.actions) actions.set(action.action, action.title);
      return { id, payload };
    }));
    // Tracking long-press actions should never hold up sending the push notification.
    Promise.resolve().then(() => hass.connection.subscribeMessage(ev => {
      const name = actions.get(ev.data?.action);
      if (stopped || !name || tests.get(p) !== run) return;
      run.action = t("Testactie ontvangen: {actie}", { actie: name });
      p.requestUpdate();
    }, { type: "subscribe_events", event_type: "mobile_app_notification_action" })).then(stop => {
      if (stopped) return stop();
      unsub = stop;
    }).catch(error => {
      if (stopped || tests.get(p) !== run) return;
      console.warn("[hacasa-nova] waste test action subscription", error);
      run.action = t("Testacties kunnen hier niet worden gevolgd.");
      p.requestUpdate();
    });
    const results = await Promise.allSettled(deliveries.map(({ id, payload }) =>
      Promise.resolve().then(() => hass.callService("notify", id, payload))));
    const sent = results.filter(r => r.status === "fulfilled").length;
    const failed = [...new Set(deliveries.filter((_, i) => results[i].status === "rejected").map(d => d.id))];
    run.message = t("Home Assistant heeft {n} van {totaal} pushverzoeken geaccepteerd.", { n: sent, totaal: results.length });
    if (failed.length) run.error = t("Testmelding mislukt voor: {apparaten}", { apparaten: failed.join(", ") });
    if (!sent) run.stop();
  } catch (error) {
    console.warn("[hacasa-nova] waste reminder test", error);
    run.error = t("Testmelding versturen mislukt.");
    run.stop();
  } finally {
    run.busy = false;
    p.requestUpdate();
  }
}

export function wasteReminderFields(p, home, setHome, field, fdiv) {
  const hass = p.hass;
  const streams = reminderStreams(hass, home?.waste);
  if (!hass.user?.is_admin || (!streams.length && !home?.wasteReminders?.enabled)) return nothing;
  const config = home?.wasteReminders || {}, devices = config.devices || [], targets = wasteTargets(hass);
  const test = tests.get(p), testTargets = targets.filter(id => devices.includes(id));
  const kinds = ["out", "in"].filter(kind => config[kind] !== false);
  const testStream = streams.find(w => w.reminders !== false);
  const set = (key, value) => setHome("wasteReminders", { ...config, [key]: value });
  const toggle = (on, update) => html`<input type="checkbox" .checked=${on} @change=${e => update(e.currentTarget.checked)}>`;
  const clock = (key, label) => field(label, html`<input type="time" .value=${config[key] || "18:00"}
    @change=${e => set(key, e.currentTarget.value || "18:00")}>`);
  return html`
    ${field(t("Afvalherinneringen inschakelen"), toggle(!!config.enabled, on => set("enabled", on)),
      t("Bij Opslaan maakt HaCasa ontbrekende automatiseringen aan in Home Assistant."))}
    ${config.enabled ? html`
      ${field(t("Buitenzetten"), toggle(config.out !== false, on => set("out", on)))}
      ${config.out !== false ? clock("outTime", t("Tijd op de avond vóór de ophaling")) : nothing}
      ${field(t("Weer binnenzetten"), toggle(config.in !== false, on => set("in", on)))}
      ${config.in !== false ? clock("inTime", t("Tijd op de ophaaldag")) : nothing}
      ${targets.length ? targets.map(id => field(hass.services.notify[id]?.name || id.slice("mobile_app_".length).replaceAll("_", " "),
        toggle(devices.includes(id), on => set("devices", on ? [...devices, id] : devices.filter(d => d !== id)))))
        : field(t("Meldingsapparaten"), html`<span>${t("Geen apparaten met de Home Assistant-app gevonden.")}</span>`)}
      ${fdiv(t("Testmelding"), html`
        <button type="button" ?disabled=${!testStream || !testTargets.length || !kinds.length || test?.busy}
          @click=${() => sendTest(p, testTargets, kinds, testStream.label || hass.states[testStream.entity]?.attributes?.friendly_name || testStream.entity)}>
          ${test?.busy ? t("Testmelding versturen…") : t("Stuur test-pushmelding")}
        </button>
        <span role="status">${[test?.message, test?.error, test?.action].filter(Boolean).join(" ")}</span>
      `, t("Je ontvangt direct een pushmelding via de Home Assistant-app op de geselecteerde apparaten. Houd de ontvangen melding ingedrukt voor de acties."))}
      ${streams.map(w => field(w.label || hass.states[w.entity]?.attributes?.friendly_name || w.entity,
        toggle(w.reminders !== false, on => setHome("waste", home.waste.map(row => row === w ? { ...w, reminders: on } : row))),
        t("Herinneringen voor deze afvalstroom")))}
    ` : nothing}
  `;
}
