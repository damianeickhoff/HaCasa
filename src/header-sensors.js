// Extra values in a page's header (Page settings → header values), contributed by MartijnThomas (github.com/MartijnThomas/HaCasa): air quality
// sensors follow the air card's ratings and show only when not good; other sensors show below / above their own bounds.
import { numericState, sensorThreshold } from "./sensor-threshold.js";
import { AIR, airQualityRule, airRate } from "./air-quality.js";
import { locale } from "./i18n.js";

export function headerReadings(hass, sensors = []) {
  return sensors.filter(sensor => sensor && !sensor.hidden).flatMap(sensor => {
    const state = hass.states[sensor.entity], value = numericState(state?.state);
    if (value === null) return [];
    const deviceClass = state.attributes.device_class;
    if (airQualityRule(deviceClass) ? airRate(deviceClass, value) === 0 : !sensorThreshold(sensor, hass.states).visible) return [];
    const label = sensor.label || AIR[deviceClass]?.l || state.attributes.friendly_name || sensor.entity;
    const unit = state.attributes.unit_of_measurement || "";
    const formatted = new Intl.NumberFormat(locale(), { maximumFractionDigits: 2, useGrouping: false }).format(value);
    const measurement = formatted + (unit ? (/^[%°]/.test(unit) ? "" : " ") + unit : "");
    return [{ entity: sensor.entity, value, label, unit, text: `${measurement} ${label}` }];
  });
}
