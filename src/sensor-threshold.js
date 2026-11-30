export const numericState = value => (typeof value === "number" || typeof value === "string" && value.trim() !== "") && Number.isFinite(Number(value)) ? Number(value) : null;
const present = value => value !== undefined && value !== null && value !== "";

export function sensorThreshold(sensor, states) {
  const hasBelow = present(sensor.thresholdBelow), hasAbove = present(sensor.thresholdAbove);
  if (!hasBelow && !hasAbove) return { configured: false, valid: true, visible: true };
  const below = numericState(sensor.thresholdBelow), above = numericState(sensor.thresholdAbove);
  const valid = (!hasBelow || below !== null) && (!hasAbove || above !== null) && !(hasBelow && hasAbove && below >= above);
  const value = numericState(states?.[sensor.entity]?.state);
  return { configured: true, valid, visible: valid && value !== null && (hasBelow && value < below || hasAbove && value > above) };
}
