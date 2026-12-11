// Where the sun and the moon stand, worked out from a time and the home's location (hass.config): the standard
// low-precision formulas (a fraction of a degree off, plenty for a picture), so nothing waits on sun.sun's updates
// and the moon gets its real place and phase.
const RAD = Math.PI / 180, TILT = RAD * 23.4397, SUN_KM = 149598000;
const days = d => d.valueOf() / 864e5 - 0.5 + 2440588 - 2451545;   // days since J2000
const rightAsc = (l, b) => Math.atan2(Math.sin(l) * Math.cos(TILT) - Math.tan(b) * Math.sin(TILT), Math.cos(l));
const declination = (l, b) => Math.asin(Math.sin(b) * Math.cos(TILT) + Math.cos(b) * Math.sin(TILT) * Math.sin(l));
const sidereal = (d, lw) => RAD * (280.16 + 360.9856235 * d) - lw;
function sunCoords(d) {
  const M = RAD * (357.5291 + 0.98560028 * d), C = RAD * (1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M)), L = M + C + RAD * 102.9372 + Math.PI;
  return { ra: rightAsc(L, 0), dec: declination(L, 0) };
}
function moonCoords(d) {
  const L = RAD * (218.316 + 13.176396 * d), M = RAD * (134.963 + 13.064993 * d), F = RAD * (93.272 + 13.22935 * d);
  const l = L + RAD * 6.289 * Math.sin(M), b = RAD * 5.128 * Math.sin(F);
  return { ra: rightAsc(l, b), dec: declination(l, b), km: 385001 - 20905 * Math.cos(M) };
}
/** altitude above the horizon and azimuth (from north, clockwise), in degrees */
function place(c, d, lat, lng) {
  const phi = RAD * lat, H = sidereal(d, RAD * -lng) - c.ra;
  const alt = Math.asin(Math.sin(phi) * Math.sin(c.dec) + Math.cos(phi) * Math.cos(c.dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(c.dec) * Math.cos(phi));
  return { alt: alt / RAD, az: (az / RAD + 540) % 360 };
}
export const sunAt = (date, lat, lng) => { const d = days(date); return place(sunCoords(d), d, lat, lng); };
/** the moon: where it stands, how much of it is lit (0 new … 1 full) and its phase (0 new, .25 first quarter, .5 full, .75 last quarter) */
export function moonAt(date, lat, lng) {
  const d = days(date), s = sunCoords(d), m = moonCoords(d);
  const phi = Math.acos(Math.sin(s.dec) * Math.sin(m.dec) + Math.cos(s.dec) * Math.cos(m.dec) * Math.cos(s.ra - m.ra));
  const inc = Math.atan2(SUN_KM * Math.sin(phi), m.km - SUN_KM * Math.cos(phi));
  const ang = Math.atan2(Math.cos(s.dec) * Math.sin(s.ra - m.ra), Math.sin(s.dec) * Math.cos(m.dec) - Math.cos(s.dec) * Math.sin(m.dec) * Math.cos(s.ra - m.ra));
  return { ...place(m, d, lat, lng), lit: (1 + Math.cos(inc)) / 2, phase: 0.5 + 0.5 * inc * (ang < 0 ? -1 : 1) / Math.PI };
}
/** the home's latitude and longitude from Home Assistant; the middle of the Netherlands when it has none */
export function homeAt(p) {
  const c = p.hass?.config || {}, la = parseFloat(c.latitude), lo = parseFloat(c.longitude);
  return Number.isFinite(la) && Number.isFinite(lo) ? [la, lo] : [52.1, 5.2];
}
