// The weather outside, as the live landscapes (land.js) and the decorations on a page (fest.js) take it.
import { num } from "./util.js";

/** cond: a condition being tried instead. Rounded, so a forecast that wavers changes nothing. temp in °C */
export function weatherOf(p, cond) {
  const w = p.home?.weather, a = (cond ? null : w?.attributes) || {}, cc = num(a.cloud_coverage), wind = num(a.wind_speed), bearing = num(a.wind_bearing) ?? 250, temp = num(a.temperature);
  return { cond: cond || w?.state, cover: cc != null ? Math.round(Math.max(0, Math.min(100, cc)) / 5) / 20 : undefined, wind: wind != null ? Math.round(wind / 3) * 3 : undefined, dir: Math.sin(((bearing + 180) % 360) * Math.PI / 180) >= 0 ? -1 : 1, temp: temp != null ? Math.round(/F/.test(a.temperature_unit || "") ? (temp - 32) / 1.8 : temp) : undefined };
}
