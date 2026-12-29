import { html, nothing } from "lit";
import { t } from "./i18n.js";
import { domain } from "./util.js";

// Keep old card settings readable until an administrator saves the shared alarm settings.
export const configuredAlarmId = config => config.home?.alarmPanel === undefined ? config.home?.alarm : config.home.alarmPanel;

export function hacasaAlarm(hass, config) {
  const id = configuredAlarmId(config);
  if (id) return hass.states[id] || null;
  return Object.values(hass.states).find(s => domain(s.entity_id) === "alarm_control_panel") || null;
}

export const alarmReadOnly = (config, id) => !!id
  && (config.home?.alarmReadOnly ?? config.alarmStatusOnly?.includes(id) ?? false);

export const alarmStatusOnly = (panel, id) => id === panel.home?.alarm?.entity_id && alarmReadOnly(panel.config, id);

export function readOnlyAlarmStatus(state) {
  const modes = {
    armed_home: t("Thuis"),
    armed_away: t("Weg"),
    armed_night: t("Nacht"),
    armed_vacation: t("Vakantie"),
    armed_custom_bypass: t("Aangepast"),
  };
  if (Object.hasOwn(modes, state)) {
    return {
      title: t("Alarm ingeschakeld"),
      mode: html`<span class="alarm-popup-mode">${t("Modus: {mode}", { mode: modes[state] })}</span>`,
    };
  }
  const titles = {
    disarmed: t("Alarm uitgeschakeld"),
    arming: t("Alarm wordt ingeschakeld"),
    disarming: t("Alarm wordt uitgeschakeld"),
    pending: t("Alarm gaat zo af"),
    triggered: t("Alarm gaat af"),
    unavailable: t("Alarm niet beschikbaar"),
  };
  return {
    title: Object.hasOwn(titles, state) ? titles[state] : t("Alarmstatus onbekend"),
    mode: nothing,
  };
}
