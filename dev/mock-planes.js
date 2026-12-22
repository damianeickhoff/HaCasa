// Planes over the demo home, in the form of the Flightradar24 integration (HACS): a sensor "Current in area" that hears
// where they are every 10 seconds. The flights exist, where they fly is made up (the demo home has no location, so the
// panel puts it in the middle of the Netherlands). ?planes=none: nothing overhead, ?planes=off: no integration,
// ?planes=small: the integration's own radius of 1 km, ?planes=gone: the sensor is unavailable,
// ?planes=mil: military ones, ?planes=jets: only flights with a number, ?planes=busy: as a real sensor near an airport: thirty planes, an update every
// 20 seconds, each position some seconds old (never the same number), and now and then a plane left out of one.
const MODE = new URLSearchParams(location.search).get("planes") || "", HOME = [52.1, 5.2], RAD = Math.PI / 180, T0 = Date.now();
const AIRPORT = { EWR: ["KEWR", "Newark", 40.69, -74.17], VIE: ["LOWW", "Vienna", 48.11, 16.57], PVG: ["ZSPD", "Shanghai", 31.14, 121.8], LGW: ["EGKK", "London", 51.15, -.19], SIN: ["WSSS", "Singapore", 1.35, 103.99], LHR: ["EGLL", "London", 51.47, -.46], DXB: ["OMDB", "Dubai", 25.25, 55.36], DUB: ["EIDW", "Dublin", 53.42, -6.27], KUL: ["WMKK", "Kuala Lumpur", 2.75, 101.71], AMS: ["EHAM", "Amsterdam", 52.31, 4.76] };
// c: how far the line passes from home (km, + is right of the track), s: where on it the plane is now
const FLIGHTS = [
  { id: "a1", no: "OS38", al: ["Austrian Airlines", "AUA"], type: ["Boeing 777-2Z9(ER)", "B772"], reg: "OE-LPD", o: "EWR", d: "VIE", ft: 37000, kn: 517, trk: 115.5, c: 23, s: -13 },
  { id: "a2", no: "CA847", al: ["Air China", "CCA"], type: ["Airbus A350-941", "A359"], reg: "B-328Q", o: "PVG", d: "LGW", ft: 38000, kn: 504, trk: 234.4, c: -33, s: 22 },
  { id: "a3", no: "BA16", al: ["British Airways", "BAW"], type: ["Boeing 777-336(ER)", "B77W"], reg: "G-STBL", o: "SIN", d: "LHR", ft: 38000, kn: 433, trk: 283, c: -41, s: -38 },
  { id: "a4", no: "EK165", al: ["Emirates", "UAE"], type: ["Boeing 777-31H(ER)", "B77W"], reg: "A6-EPQ", o: "DXB", d: "DUB", ft: 34000, kn: 438, trk: 288, c: 27, s: -24 },
  { id: "a5", no: "KL810", al: ["KLM", "KLM"], type: ["Boeing 787-9 Dreamliner", "B789"], reg: "PH-BHL", o: "KUL", d: "AMS", ft: 4660, kn: 239, trk: 286, c: 34, s: -4 },
  { id: "a6", no: null, call: "PHKVB", al: [null, null], type: ["Cessna 172S Skyhawk SP", "C172"], reg: "PH-KVB", ft: 1500, kn: 98, trk: 40, c: 9, s: 2 },
  { id: "a7", no: null, call: "LIFELN2", al: ["ANWB Medical Air Assistance", "LFL"], type: ["Airbus Helicopters H135", "EC35"], cat: "Helicopter", reg: "PH-MAA", ft: 1100, kn: 128, trk: 210, c: -14, s: -6 },
  { id: "a8", no: "KL1001", al: ["KLM", "KLM"], type: ["Boeing 737-8K2", "B738"], reg: "PH-BXZ", o: "AMS", d: "LHR", ft: 0, kn: 0, trk: 90, c: 5, s: 0, ground: 1 },
];
if (MODE === "mil") FLIGHTS.splice(0, 4,
  { id: "m1", no: null, call: "NAF31", al: [null, null], type: ["Lockheed Martin F-35A Lightning II", "F35"], reg: "F-027", hex: "480c27", ft: 16000, kn: 420, trk: 80, c: 16, s: -22 },
  { id: "m2", no: null, call: "NAF85", al: [null, null], type: ["Lockheed C-130H Hercules", "C130"], reg: "G-988", hex: "480408", ft: 9000, kn: 270, trk: 262, c: -19, s: -8 },
  { id: "m3", no: null, call: "RCH421", al: ["US Air Force", "RCH"], type: ["Boeing C-17A Globemaster III", "C17"], reg: "07-7181", hex: "ae2fa1", ft: 33000, kn: 450, trk: 95, c: -30, s: -12 },
  { id: "m4", no: null, call: "GRZLY61", al: [null, null], type: ["Boeing CH-47F Chinook", "H47"], cat: "Helicopter", reg: "D-890", hex: "480d90", ft: 900, kn: 130, trk: 250, c: 13, s: 6 },
  { id: "m5", no: null, call: "REDSKIN1", al: [null, null], type: ["Boeing AH-64D Apache", "H64"], cat: "Helicopter", reg: "Q-14", hex: "480d14", ft: 800, kn: 120, trk: 100, c: 24, s: -10 },
  { id: "m6", no: null, call: "MMF54", al: [null, null], type: ["Airbus A330-243 MRTT", "A332"], reg: "T-055", hex: "480c55", ft: 26000, kn: 420, trk: 280, c: 34, s: -20 });
if (MODE === "busy") { const C = Object.keys(AIRPORT), R = i => { const x = Math.sin(i * 127.1 + 3) * 43758.5; return x - Math.floor(x); };
  for (let i = 0; i < 24; i++) { const a = FLIGHTS[i % 5], low = i % 4 === 3; FLIGHTS.push({ id: "b" + i, no: a.no.slice(0, 2) + (100 + i * 37), al: a.al, type: a.type, reg: "PH-B" + i, o: C[i % 10], d: C[(i * 3 + 1) % 10], ft: low ? 3000 + i * 200 : 30000 + i * 350, kn: low ? 230 : 440 + i * 3, trk: R(i) * 360, c: (R(i + 50) - .5) * 100, s: (R(i + 90) - .5) * 110 }); } }
const port = (k, c) => { const a = AIRPORT[c]; return Object.fromEntries([["code_iata", c], ["code_icao", a?.[0]], ["city", a?.[1]], ["name", a && `${a[1]} Airport`], ["latitude", a?.[2]], ["longitude", a?.[3]]].map(([n, v]) => [`airport_${k}_${n}`, v ?? null])); };
function list() {
  const h = (Date.now() - T0) / 36e5, wrap = v => ((v + 70) % 140 + 140) % 140 - 70;
  return FLIGHTS.filter(() => MODE !== "busy" || Math.random() > .06).map(f => {
    const a = f.trk * RAD, late = MODE === "busy" ? 2 + Math.random() * 10 : 0, s = wrap(f.s + f.kn * 1.852 * (h - late / 3600)) + (Math.random() - .5) * .3, e = Math.sin(a) * s + Math.cos(a) * f.c, n = Math.cos(a) * s - Math.sin(a) * f.c;
    return { id: f.id, flight_number: f.no, callsign: f.call || f.al[1] + f.no?.replace(/\D/g, ""), latitude: HOME[0] + n / 111.2, longitude: HOME[1] + e / (111.2 * Math.cos(HOME[0] * RAD)), altitude: f.ft, on_ground: f.ground || 0, distance: Math.hypot(e, n), ground_speed: f.kn, vertical_speed: f.ft < 9000 && f.no ? -900 : 0, heading: f.trk,
      aircraft_registration: f.reg, aircraft_icao_24bit: f.hex || "484" + f.id.padStart(3, "0"), aircraft_model: f.type[0], aircraft_code: f.type[1], aircraft_category: f.cat || "Airplane", airline: f.al[0], airline_short: f.al[0], airline_icao: f.al[1], ...port("origin", f.o), ...port("destination", f.d), time_scheduled_arrival: null, time_estimated_arrival: null };
  }).filter(f => f.distance < 70 && (MODE !== "jets" || f.flight_number));
}
const D = MODE === "small" ? 1 / 111.2 : 70 / 111.2, K = Math.cos(HOME[0] * RAD), bounds = [HOME[0] + D, HOME[0] - D, HOME[1] - D / K, HOME[1] + D / K].join(","), ID = "sensor.flightradar24_current_in_area";
const attrs = () => ({ friendly_name: "Flightradar24 Current in area", icon: "mdi:airplane-marker", unit_of_measurement: "flights", flights: ["none", "small"].includes(MODE) ? [] : list(), bounds });
export function addPlanes(add) { if (MODE === "off") return; const a = attrs(); add(ID, null, MODE === "gone" ? "unavailable" : String(a.flights.length), MODE === "gone" ? { friendly_name: a.friendly_name } : a, { changed: new Date().toISOString(), reg: { platform: "flightradar24", translation_key: "in_area" } }); }
export function movePlanes(states, changed) {
  if (!states[ID] || MODE === "gone") return;
  setInterval(() => { const a = attrs(); states[ID] = { ...states[ID], state: String(a.flights.length), attributes: a, last_updated: new Date().toISOString() }; changed(); }, MODE === "busy" ? 20000 : 10000);
}
