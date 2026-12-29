import { t } from "./i18n.js";
import { supportsWasteHelper } from "./waste.js";
import { labelWasteEntities } from "./waste-label.js";

const ids = { out: "hacasa_waste_take_out", in: "hacasa_waste_bring_in" };
const eventPrefix = "HACASA_WASTE";
const copyVersion = 3;
const managed = "Beheerd door HaCasa · Afvalherinneringen";
const time = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "") ? value : "18:00";

export const wasteTargets = hass => Object.keys(hass.services?.notify || {}).filter(id => /^mobile_app_\w+$/.test(id)).sort();
export const reminderStreams = (hass, rows) => (rows || []).filter(w => /^input_text\.\w+$/.test(w.statusHelper || "")
  && /^sensor\.\w+$/.test(w.entity || "") && supportsWasteHelper(hass, w));

function preferences(hass, home) {
  const config = home?.wasteReminders || {};
  const kinds = Object.keys(ids).filter(k => config[k] !== false);
  const streams = reminderStreams(hass, home?.waste).filter(w => w.reminders !== false).map(w => ({
    helper: w.statusHelper, source: w.entity, label: w.label || hass.states[w.entity]?.attributes?.friendly_name || w.entity,
  }));
  const devices = [...new Set(config.devices || [])].filter(id => /^mobile_app_\w+$/.test(id));
  return { enabled: !!config.enabled, outTime: time(config.outTime), inTime: time(config.inTime), kinds, streams, devices };
}

const stillNeededFor = status => `{%- set history = states(stream.helper) | from_json({}) -%}
{%- set v = history.get(pickup_date, 'pending') if history is mapping else none -%}
{{ state_attr(stream.helper, 'max') is not none and states(stream.helper) != 'unavailable' and v is not none and (v if v is string else (v[0] | default('pending'))) == '${status}' }}`;
const pickupDate = `{%- set direct = state_attr(stream.source,'Sort_date') | string -%}
{%- set ns = namespace(date='') -%}
{%- if direct is match('^\\\\d{8}$') -%}
  {%- set ns.date = direct[:4] ~ '-' ~ direct[4:6] ~ '-' ~ direct[6:8] -%}
{%- else -%}
  {%- for raw in [state_attr(stream.source,'Sorted_date'), state_attr(stream.source,'date'), state_attr(stream.source,'next_date'), states(stream.source)] if not ns.date and raw -%}
    {%- set iso = raw | string | regex_findall('^\\\\d{4}-\\\\d{2}-\\\\d{2}') -%}
    {%- set local = raw | string | regex_findall('(\\\\d{1,2})[-./](\\\\d{1,2})[-./](\\\\d{4})') -%}
    {%- if iso -%}{%- set ns.date = iso[0] -%}
    {%- elif local -%}{%- set d,m,y = local[0] -%}{%- set ns.date = '%04d-%02d-%02d' | format(y|int,m|int,d|int) -%}
    {%- endif -%}
  {%- endfor -%}
  {%- if not ns.date -%}
    {%- set days = state_attr(stream.source,'daysTo') -%}
    {%- if days is none -%}{%- set days = state_attr(stream.source,'days_to') -%}{%- endif -%}
    {%- if days is none -%}{%- set days = state_attr(stream.source,'Days_until') -%}{%- endif -%}
    {%- set days = days | int(-1) -%}
    {%- if days >= 0 -%}{%- set ns.date = (now().date() + timedelta(days=days)).isoformat() -%}{%- endif -%}
  {%- endif -%}
{%- endif -%}{{ ns.date }}`;

const condition = value_template => ({ condition: "template", value_template });
const booking = (kind, verb) => `{{ '${eventPrefix}|${kind}|' ~ stream.helper ~ '|' ~ pickup_date ~ '|' ~ recipient ~ '|${verb}' }}`;
const statusRecord = `{%- set old = states(stream.helper) | from_json({}) -%}
{%- set today = now().date().isoformat() -%}
{%- set tomorrow = (now().date() + timedelta(days=1)).isoformat() -%}
{%- set keep = old.items() | selectattr('0', 'in', [today, tomorrow]) | rejectattr('0', 'eq', pickup_date) | list -%}
{%- set actor = trigger.event.context.user_id or trigger.event.data.get('device_id') or recipient -%}
{{ dict(keep + [(pickup_date, [new_status, as_timestamp(now()) | int, actor, 'user' if trigger.event.context.user_id else 'device'])]) | to_json }}`;

export const wasteContainerLabel = label => /(?:^|[\s-])(?:container|bin)$/i.test(label)
  ? label : t("{stroom}-container", { stroom: label });

// Use the same messages and action titles for live reminders and test notifications.
export function wasteReminderPayload(kind, container, tag, action, beforePickup = true) {
  const out = kind === "out";
  const message = out ? (beforePickup
    ? t("Morgen wordt de {container} geleegd. Zet ’m vanavond aan de straat.", { container })
    : t("Vandaag wordt de {container} geleegd. Het lijkt erop dat ’ie nog niet buiten staat. Zet ’m op tijd aan de straat.", { container }))
    : t("Het lijkt erop dat je {container} nog buiten staat. Vergeet ’m niet binnen te halen.", { container });
  return {
    title: t(out ? "{container} buitenzetten" : "{container} binnenzetten", { container }),
    message,
    data: { tag, actions: [
      { action: action("mark"), title: t(out ? "Staat buiten" : "Staat weer binnen") },
      { action: action("hour"), title: t("Herhaal over 1 uur") },
      ...(out && beforePickup ? [{ action: action("morning"), title: t("Herhaal morgenochtend 07:00") }] : []),
    ] },
  };
}

export function buildWasteAutomation(config, kind) {
  const takingOut = kind === "out", requested = takingOut ? "pending" : "out";
  // The iOS push relay uses the tag as the APNs collapse ID (64 bytes maximum).
  const tag = `{{ 'hacasa-waste-' ~ sha256('${kind}|' ~ stream.helper ~ '|' ~ pickup_date)[:32] }}`;
  const send = {
    action: "notify.{{ recipient }}",
    continue_on_error: true,
    data: wasteReminderPayload(kind, "{{ stream.container }}", tag, verb => booking(kind, verb)),
  };
  const stillNeeded = condition(stillNeededFor(requested));
  const sendReminder = takingOut ? { if: [condition("{{ pickup_date > now().date().isoformat() }}")], then: [send],
    else: [{ ...send, data: wasteReminderPayload(kind, "{{ stream.container }}", tag, verb => booking(kind, verb), false) }] } : send;
  const dateIsValid = condition(takingOut
    ? "{{ pickup_date in [now().date().isoformat(), (now().date() + timedelta(days=1)).isoformat()] }}"
    : "{{ pickup_date == now().date().isoformat() }}");
  return {
    id: ids[kind], alias: takingOut ? "HaCasa · Afval buitenzetten" : "HaCasa · Afval weer binnenzetten",
    description: managed,
    mode: "parallel", max: 50, initial_state: true,
    variables: { streams: config.streams.map(stream => ({ ...stream, container: wasteContainerLabel(stream.label) })),
      recipients: config.devices, hacasa_waste_copy: copyVersion },
    triggers: [
      { trigger: "time", at: (takingOut ? config.outTime : config.inTime) + ":00", id: "scheduled" },
      { trigger: "event", event_type: "mobile_app_notification_action", id: "response" },
    ],
    conditions: [condition(`{{ trigger.id == 'scheduled' or (trigger.event.data.get('action', '') | string).startswith('${eventPrefix}|${kind}|') }}`)],
    actions: [{ choose: [{
      conditions: [condition("{{ trigger.id == 'scheduled' }}")],
      sequence: [{ variables: { pickup_date: takingOut ? "{{ (now().date() + timedelta(days=1)).isoformat() }}" : "{{ now().date().isoformat() }}" } },
        { repeat: { for_each: "{{ streams }}", sequence: [
          { variables: { stream: "{{ repeat.item }}" } },
          ...(takingOut ? [{ variables: { source_date: pickupDate } }] : []),
          { if: [stillNeeded, ...(takingOut ? [condition("{{ source_date == pickup_date }}")] : [])],
            then: [{ repeat: { for_each: "{{ recipients }}", sequence: [{ variables: { recipient: "{{ repeat.item }}" } }, sendReminder] } }] },
        ] } }],
    }], default: [
      { variables: { parts: "{{ trigger.event.data.get('action', '').split('|') }}" } },
      condition("{{ parts | count == 6 and parts[4] in recipients }}"),
      { variables: { stream: "{{ streams | selectattr('helper', 'eq', parts[2]) | first | default({}) }}",
        pickup_date: "{{ parts[3] }}", recipient: "{{ parts[4] }}", response: "{{ parts[5] }}" } },
      condition("{{ stream != {} }}"), dateIsValid, stillNeeded,
      { choose: [
        { conditions: [condition("{{ response == 'mark' }}")], sequence: [
          { variables: { new_status: kind } },
          { action: "input_text.set_value", target: { entity_id: "{{ stream.helper }}" }, data: { value: statusRecord } },
        ] },
        { conditions: [condition("{{ response == 'hour' }}")], sequence: [{ delay: { hours: 1 } }, dateIsValid, stillNeeded, sendReminder] },
        ...(takingOut ? [{ conditions: [condition("{{ response == 'morning' and pickup_date == (now().date() + timedelta(days=1)).isoformat() }}")],
          sequence: [{ delay: { seconds: "{{ [0, (as_timestamp(today_at('07:00') + timedelta(days=1)) - as_timestamp(now())) | int] | max }}" } }, dateIsValid, stillNeeded, sendReminder] }] : []),
      ] },
    ] }],
  };
}

export async function syncWasteReminders(hass, home, previous) {
  if (!hass.user?.is_admin) return;
  const next = preferences(hass, home), last = preferences(hass, previous);
  if (!next.enabled && !last.enabled) return;
  const changed = JSON.stringify(next) !== JSON.stringify(last);
  const active = next.enabled && next.streams.length > 0 && next.kinds.length > 0;
  if (active && !next.devices.length) throw new Error(t("Kies minimaal één meldingsapparaat."));
  if (!active && !changed) return;

  const stored = await Promise.all(Object.entries(ids).map(async ([kind, id]) => {
    const path = "config/automation/config/" + id;
    let existing;
    try { existing = await hass.callApi("GET", path); }
    catch (error) { if (Number(error.status ?? error.status_code) !== 404) throw error; }
    if (existing && existing.description !== managed) throw new Error(t("Automatisering {id} bestaat al en wordt niet beheerd door HaCasa.", { id }));
    return { kind, path, existing };
  }));
  const currentCopy = existing => existing?.variables?.hacasa_waste_copy === copyVersion;
  if (!changed && stored.every(({ kind, existing }) => !next.kinds.includes(kind) || currentCopy(existing))) return;

  if (active) {
    const registry = await hass.callWS({ type: "config/entity_registry/list" });
    const helpers = await hass.callWS({ type: "input_text/list" });
    const entries = [];
    for (const stream of next.streams) {
      const entry = registry.find(e => e.entity_id === stream.helper);
      const helper = helpers.find(h => h.id === entry?.unique_id);
      if (helper && helper.max < 255) {
        // Home Assistant validates this as a full replacement, including the required name.
        const fields = ["name", "min", "initial", "icon", "unit_of_measurement", "pattern", "mode"];
        const current = Object.fromEntries(fields.filter(key => helper[key] != null).map(key => [key, helper[key]]));
        await hass.callWS({ type: "input_text/update", input_text_id: helper.id, ...current, max: 255 });
      } else if (!helper && Number(hass.states[stream.helper]?.attributes?.max || 0) < 255) {
        throw new Error(t("Stel de maximale lengte van {helper} in op 255 tekens.", { helper: stream.helper }));
      }
      if (entry) entries.push(entry);
    }
    await labelWasteEntities(hass, entries);
  }

  for (const { kind, path, existing } of stored) {
    if (!active || !next.kinds.includes(kind)) {
      if (existing && existing.initial_state !== false) await hass.callApi("POST", path, { ...existing, initial_state: false });
      continue;
    }
    if (changed || !currentCopy(existing)) await hass.callApi("POST", path, buildWasteAutomation(next, kind));
  }

  if (active) {
    // The configuration API can acknowledge the write before the automation reload registers the entity.
    const expected = new Set(next.kinds.map(kind => ids[kind]));
    for (let attempt = 0; attempt < 8; attempt++) {
      const registry = await hass.callWS({ type: "config/entity_registry/list" });
      const entries = registry.filter(e => e.entity_id.startsWith("automation.") && expected.has(e.unique_id));
      if (entries.length === expected.size) {
        await labelWasteEntities(hass, entries);
        return;
      }
      await new Promise(resolve => setTimeout(resolve, 400));
    }
    throw new Error(t("Home Assistant registreert de afvalautomatiseringen nog. Probeer opnieuw op te slaan."));
  }
}
