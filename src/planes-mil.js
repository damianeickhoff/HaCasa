// Is a plane military, and what does it look like? The Flightradar24 integration (planes.js) doesn't say, so it is read from
// three things it does give: the address of the transponder (countries keep a block of them for their forces; the same blocks
// as readsb and tar1090 use), the callsign of an air force, and the type of aircraft. Many military flights don't show up at
// all: they hide themselves, or Flightradar24 leaves them out.
const BLOCKS = [
  [0xadf7c8, 0xafffff], [0xc20000, 0xc3ffff],                                                    // United States, Canada
  [0x33ff00, 0x33ffff], [0x350000, 0x37ffff], [0x3aa000, 0x3affff], [0x3b7000, 0x3bffff],       // Italy, Spain, France
  [0x3ea000, 0x3ebfff], [0x3f4000, 0x3fbfff], [0x400000, 0x40003f], [0x43c000, 0x43cfff],       // Germany, United Kingdom
  [0x444000, 0x446fff], [0x44f000, 0x44ffff], [0x457000, 0x457fff], [0x45f400, 0x45f4ff],       // Austria, Belgium, Bulgaria, Denmark
  [0x468000, 0x4683ff], [0x473c00, 0x473c0f], [0x478100, 0x4781ff], [0x480000, 0x480fff],       // Greece, Hungary, Norway, Netherlands
  [0x48d800, 0x48d87f], [0x497c00, 0x497cff], [0x498420, 0x49842f], [0x4b7000, 0x4b7fff],       // Poland, Portugal, Czechia, Switzerland
  [0x4b8200, 0x4b82ff], [0x010070, 0x01008f], [0x0a4000, 0x0a4fff], [0x70c070, 0x70c07f],       // Turkey, Egypt, Algeria, Oman
  [0x710258, 0x71028f], [0x710380, 0x71039f], [0x738a00, 0x738aff], [0x7cf800, 0x7cfaff],       // Saudi Arabia, Israel, Australia
  [0x800200, 0x8002ff], [0xe40000, 0xe41fff]                                                     // India, Brazil
];
// air forces with a callsign of their own: US, UK, Netherlands, Belgium, Germany, France, Italy, Poland, Spain, Canada, the shared European tankers, NATO
const CALL = /^(RCH|CNV|RRR|RFR|NAF|BAF|GAF|CTM|IAM|PLF|AME|CFC|MMF|NATO)\d/;
// types by their ICAO code
const FIGHTER = /^(F14|F15|F16|F18[HS]?|F22|F35|F4|F5|A10|AV8B|EUFI|RFAL|MIR[24F]|TOR|GRIF|SB39|JAGR|HAWK|AJET|T38|L39|L159|M346|MG29|SU2\d|SU3\d)$/;
const CARGO = /^(C130|C30J|C160|A400|C27J|C295|CN35|P3|E2)$/, FANS = /^(C17|C5M?|C390)$/, TANDEM = /^H47$/, HELI = /^(H60|H64|H53S?|NH90|LYNX|TIGR|V22)$/;
// the same type also flies for an airline or a rescue service: that alone says nothing
const BOTH = /^(C130|CN35|C295|H60)$/;

/** what it looks like, for the types this knows: fighter, cargo (propellers), lifter (the same with jet engines), tandem (two rotors) or heli */
export const milKind = code => FIGHTER.test(code) ? "fighter" : CARGO.test(code) ? "cargo" : FANS.test(code) ? "lifter" : TANDEM.test(code) ? "tandem" : HELI.test(code) ? "heli" : "";
export function isMil(hex, call, code) {
  const n = /^[0-9a-f]{6}$/i.test(hex) ? parseInt(hex, 16) : -1;
  return BLOCKS.some(([a, b]) => n >= a && n <= b) || CALL.test(call) || !!milKind(code) && !BOTH.test(code);
}
