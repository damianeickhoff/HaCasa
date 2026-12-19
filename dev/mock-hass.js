// A fake `hass` object for developing the panel outside Home Assistant.
// A generic demo home: nine areas on three floors, five persons and a plausible set of devices per room.
// ?planes=none | off | small | gone | jets | busy changes what flies overhead (mock-planes.js).
// Add ?lang=nl to the page URL to see the Dutch UI; ?lib adds a Jellyfin library (JellyHA, Radarr, Sonarr: mock-jellyfin.js).
import { addJellyfin, jellyWS, jellyService, jellyApi } from "./mock-jellyfin.js";
import { addPhotos, photoWS } from "./mock-photos.js";
import { LIB_ON } from "./mock-jellyfin.js";
import { addPlanes, movePlanes } from "./mock-planes.js";
const MOCK_USERS = [{ id: "u1", name: "Alex", is_admin: true }, { id: "u2", name: "Wall tablet", is_admin: false }, { id: "u3", name: "Sam", is_admin: false }];
const now = () => new Date().toISOString();
const ago = (min) => new Date(Date.now() - min * 60000).toISOString();

// floors as in the real setup (floor registry; level 0 = ground floor)
const floors = { ground_floor: { floor_id: "ground_floor", name: "Ground floor", level: 0 }, first_floor: { floor_id: "first_floor", name: "First floor", level: 1 }, attic: { floor_id: "attic", name: "Attic", level: 2 } };
const FLOOR_OF = { living_room: "ground_floor", kitchen: "ground_floor", backyard: "ground_floor", hallway: "ground_floor", bedroom: "first_floor", dressing_room: "first_floor", landing: "first_floor", bathroom: "first_floor", attic: "attic" };

export function makeHass(onChange) {
  const areas = {};
  for (const n of ["Living room", "Kitchen", "Bedroom", "Dressing room", "Landing", "Attic", "Backyard", "Bathroom", "Hallway"]) {
    const id = n.toLowerCase().replace(/ /g, "_"); areas[id] = { area_id: id, name: n, picture: null, floor_id: FLOOR_OF[id] || null };
  }
  const devices = {}, entities = {}, states = {};
  const add = (id, area, state, attributes = {}, { reg = {}, changed = ago(60), device = null } = {}) => {
    entities[id] = { entity_id: id, area_id: device ? null : area, device_id: device, ...reg };
    states[id] = { entity_id: id, state, attributes: { friendly_name: id.split(".")[1].replace(/_/g, " ").replace(/^\w/, c => c.toUpperCase()), ...attributes }, last_changed: changed, last_updated: changed };
    return id;
  };
  const dev = (id, area) => { devices[id] = { id, area_id: area, name: id }; return id; };

  // living_room
  add("light.floor_lamp", "living_room", "on", { friendly_name: "Floor lamp", brightness: 77, supported_color_modes: ["color_temp", "hs"], color_mode: "hs", hs_color: [225, 90], rgb_color: [25, 95, 255], color_temp_kelvin: 2700, min_color_temp_kelvin: 2000, max_color_temp_kelvin: 6500 }, { changed: ago(90) });
  add("light.ceiling_light_living_room", "living_room", "on", { friendly_name: "Ceiling light", brightness: 102, supported_color_modes: ["brightness"] }, { changed: ago(90) });
  add("light.spots_tv_meubel", "living_room", "off", { friendly_name: "TV cabinet spots", supported_color_modes: ["onoff"] }, { changed: ago(600) });
  add("climate.living_room_living_room", "living_room", "heat", { friendly_name: "Living room", temperature: 21.5, current_temperature: 20.8, hvac_action: "heating", hvac_modes: ["off", "heat", "auto"], preset_modes: ["home", "away", "sleep"], preset_mode: "home", target_temp_step: 0.5 });
  // living_room TV via Android TV Remote: only a package id, no title or artwork -> app fallback (Netflix colours)
  add("media_player.tv", "living_room", "on", { friendly_name: "TV", app_name: "com.netflix.ninja", volume_level: .3 });
  // bedroom TV seen through three integrations, like the real Lounge Sony: Android TV Remote + Bravia in the room,
  // Cast without an area but with title + artwork -> one card that shows The Boys
  const dS1 = dev("dev_sony_atv", "bedroom"); devices[dS1].name = "SONY KD-55X85L";
  const dS2 = dev("dev_sony_bravia", "bedroom"); devices[dS2].name = "Sony KD-55X85L";
  const dS3 = dev("dev_sony_cast", null); devices[dS3].name = "SONY KD-55X85L";
  add("media_player.sony_kd_55x85l_2", null, "on", { friendly_name: "Bedroom TV", app_name: "com.amazon.amazonvideo.livingroom", volume_level: .2 }, { device: dS1 });
  add("media_player.sony_kd_55x85l_4", null, "on", { friendly_name: "Sony KD-55X85L", source: "HDMI 1" }, { device: dS2 });
  add("media_player.sony_kd_55x85l", null, "playing", { friendly_name: "SONY KD-55X85L", app_name: "Prime Video", media_series_title: "The Boys", media_title: "S4 E3 · We'll Keep the Red Flag Flying Here", entity_picture: "/images/rooms/livingroom.png" }, { device: dS3 });
  add("media_player.speaker", "living_room", "playing", { friendly_name: "Speaker", media_title: "B2b", media_artist: "Charli xcx", media_album_name: "Brat", app_name: "Spotify", media_content_type: "music", volume_level: .35, entity_picture: "http://192.168.1.6:8095/imageproxy/mock?size=512", entity_picture_local: "/images/rooms/lounge.png", media_duration: 178, media_position: 72, media_position_updated_at: now(), supported_features: 524288 + 4096 + 4 + 32768 + 262144 + 2, shuffle: false, repeat: "off", group_members: ["media_player.speaker"], active_queue: "mock_speaker" }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
  add("media_player.kitchen_speaker", "kitchen", "idle", { friendly_name: "Kitchen speaker", volume_level: .2, supported_features: 524288 }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
  addJellyfin(add, devices); addPhotos(add);
  add("media_player.bedroom_speaker", "bedroom", "idle", { friendly_name: "Bedroom speaker", volume_level: .25, supported_features: 524288 }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
  if (LIB_ON) {   // ?lib: the music page with a cover that loads and a few more speakers
    states["media_player.speaker"].attributes.entity_picture = "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 300 300'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#ff8a5b'/><stop offset='.55' stop-color='#d9476b'/><stop offset='1' stop-color='#3a2a6b'/></linearGradient></defs><rect width='300' height='300' fill='url(#g)'/><circle cx='198' cy='108' r='50' fill='#ffd38a'/><rect y='192' width='300' height='108' fill='rgba(30,20,70,.55)'/></svg>");
    add("media_player.office_speaker", null, "idle", { friendly_name: "Office", volume_level: .3, supported_features: 524288 }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
    add("media_player.garden_speaker", null, "off", { friendly_name: "Garden", supported_features: 524288 }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
    const sp = states["media_player.speaker"].attributes, q = new URLSearchParams(location.search); sp.supported_features |= 1 + 16 + 32 + 16384;
    // &spotify: Spotify Connect plays on the speaker; Music Assistant's player only knows the track and says idle. &tv: a TV app that Music Assistant calls "music"
    // &two: a radio station on another speaker at the same time. &silent: nothing plays
    if (q.has("spotify")) { const { active_queue, group_members, ...a } = sp; states["media_player.speaker"].state = "idle";
      add("media_player.spotify_me", null, "playing", { ...a, friendly_name: "Spotify Me", media_title: "Babydoll (feat. Somebody Else)", media_artist: "Dominic Fike", media_album_name: "Don't Forget About Me, Demos", source: "Music Assistant Playback", app_name: undefined, media_content_id: "spotify:track:mock", volume_level: .35 }, { reg: { platform: "spotify" } }); sp.media_title = "Babydoll (feat. Somebody Else)"; sp.media_artist = "Dominic Fike"; }
    if (q.has("tv")) add("media_player.bedroom_tv", "bedroom", "playing", { friendly_name: "Bedroom", media_title: "House of the Dragon", app_name: "HBO Max", media_content_type: "music", supported_features: 524288 + 32 + 16 }, { reg: { platform: "music_assistant", config_entry_id: "mock_ma" } });
    if (q.has("two")) Object.assign(states["media_player.kitchen_speaker"], { state: "playing" }).attributes = { ...states["media_player.kitchen_speaker"].attributes, media_title: "NPO Radio 2 · Het Grote Ochtendprogramma met een lange naam", media_content_type: "music", active_queue: "mock_kitchen", app_name: "Music Assistant", supported_features: 524288 + 1 + 4 + 16384, media_position_updated_at: now() };
    if (q.has("silent")) states["media_player.speaker"].state = "idle";
  }
  add("cover.blind_living_room", "living_room", "open", { friendly_name: "Blind", current_position: 100 });
  const dWin = dev("dev_window", "living_room");
  add("binary_sensor.living_room_living_room_window", "living_room", "off", { friendly_name: "Living room window", device_class: "window" }, { changed: ago(720), device: dWin });
  add("sensor.window_living_room_battery", null, "92", { friendly_name: "Living room window battery", device_class: "battery", unit_of_measurement: "%" }, { reg: { entity_category: "diagnostic" }, device: dWin });
  add("sensor.living_room_temperature", "living_room", "20.8", { friendly_name: "Living room temperature", device_class: "temperature", unit_of_measurement: "°C" });
  add("sensor.living_room_humidity", "living_room", "48", { friendly_name: "Living room humidity", device_class: "humidity", unit_of_measurement: "%" });
  add("binary_sensor.living_room_motion", "living_room", "off", { friendly_name: "Living room motion", device_class: "motion" }, { changed: ago(3) });
  add("sensor.living_room_co2", "living_room", "940", { friendly_name: "Living room CO2", device_class: "carbon_dioxide", unit_of_measurement: "ppm" });
  add("sensor.living_room_voc", "living_room", "180", { friendly_name: "Living room VOC", device_class: "volatile_organic_compounds_parts", unit_of_measurement: "ppb" });
  add("sensor.living_room_pm25", "living_room", "6.2", { friendly_name: "Living room PM2.5", device_class: "pm25", unit_of_measurement: "µg/m³" });
  // 3.2 cards: a shopping list, timers, an EV, solar and a battery, garden zones
  add("todo.shopping_list", null, "4", { friendly_name: "Shopping list", supported_features: 15 });
  add("timer.eggs", null, "active", { friendly_name: "Eggs", duration: "0:07:00", finishes_at: new Date(Date.now() + 252000).toISOString(), remaining: "0:04:12" });
  add("timer.laundry", null, "idle", { friendly_name: "Laundry reminder", duration: "0:45:00" });
  // plants (HACS "Plant"): the entity ids follow the language of Home Assistant when each was made, the device classes do not
  for (const [key, label, v, de] of [["lily_hall", "Peace lily hall", [40, 700, 224, 20]], ["lily_red", "Peace lily red", [41, 1074, 147, 19.8]], ["lily_gym", "Peace lily gym", [48, 1884, 117, 18.6], true], ["lily_white", "Peace lily white", [8, 550, 242, 20.1]]]) {
    const d = dev("dev_plant_" + key, { lily_hall: "hallway", lily_red: "living_room", lily_white: "living_room" }[key] || null), cfgReg = { reg: { entity_category: "config" }, device: d };
    add("plant." + key, null, v[0] < 15 ? "problem" : "ok", { friendly_name: label, device_class: "plant", species: "Spathiphyllum kochii", entity_picture: "data:image/svg+xml," + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#dfe8d8'/><path d='M50 78C20 60 24 30 50 14c26 16 30 46 0 64z' fill='#5f9a4c'/><path d='M34 76h32l-5 18H39z' fill='#b9714a'/></svg>") }, { device: d });
    const K = [["moisture", de ? "bodenfeuchtigkeit" : "soil_moisture", "%", 15, 65], ["conductivity", de ? "leitfahigkeit" : "conductivity", "μS/cm", 350, 2000], ["illuminance", de ? "beleuchtungsstarke" : "illuminance", "lx", 1000, 22500], ["temperature", de ? "temperatur" : "temperature", "°C", 15, 32]];
    K.forEach(([dc, id, unit, lo, hi], i) => {
      add(`sensor.${key}_${id}`, null, String(v[i]), { friendly_name: `${label} ${id}`, device_class: dc, unit_of_measurement: unit }, { device: d });
      add(`number.${key}_min_${id}`, null, String(lo), { device_class: dc === "moisture" || dc === "conductivity" ? dc + " threshold" : dc, unit_of_measurement: unit }, cfgReg);
      add(`number.${key}_max_${id}`, null, String(hi), { device_class: dc === "temperature" ? dc : dc + " threshold", unit_of_measurement: unit }, cfgReg);
    });
    add(`sensor.${key}_dli_24h`, null, "0.14", { friendly_name: `${label} DLI 24h`, unit_of_measurement: "mol/d⋅m²" }, { device: d });
    add(`sensor.${key}_dli`, null, "0.05", { friendly_name: `${label} DLI`, unit_of_measurement: "mol/d⋅m²", last_period: "0.13" }, { device: d });
    for (const [lim, x] of [["min", 6], ["max", 12]]) add(`number.${key}_${lim}_dli`, null, String(x), { device_class: "dli threshold", unit_of_measurement: "mol/d⋅m²" }, cfgReg);
  }
  add("sensor.polestar_battery", null, "72", { friendly_name: "Polestar Battery", device_class: "battery", unit_of_measurement: "%" }, { reg: { entity_category: "diagnostic" } });
  add("sensor.polestar_range", null, "310", { friendly_name: "Polestar Range", unit_of_measurement: "km" });
  add("sensor.polestar_charging_power", null, "7.2", { friendly_name: "Polestar Charging power", unit_of_measurement: "kW", device_class: "power" });
  add("binary_sensor.polestar_charging", null, "on", { friendly_name: "Polestar Charging", device_class: "battery_charging" });
  add("sensor.polestar_charge_complete", null, new Date(Date.now() + 5.5 * 3600000).toISOString(), { friendly_name: "Polestar Charge complete", device_class: "timestamp" });
  add("switch.wallbox_charging", null, "on", { friendly_name: "Wallbox charging" });
  add("sensor.solar_power", null, "3100", { friendly_name: "Solar power", unit_of_measurement: "W", device_class: "power" });
  add("sensor.solar_energy_today", null, "14.2", { friendly_name: "Solar energy today", unit_of_measurement: "kWh", device_class: "energy", state_class: "total_increasing" });
  add("sensor.home_battery", null, "64", { friendly_name: "Home battery", device_class: "battery", unit_of_measurement: "%" });
  add("sensor.home_battery_power", null, "-420", { friendly_name: "Home battery power", unit_of_measurement: "W", device_class: "power" });
  add("switch.sprinkler_lawn", "backyard", "off", { friendly_name: "Sprinkler lawn" });
  add("switch.sprinkler_beds", "backyard", "on", { friendly_name: "Sprinkler beds" }, { changed: ago(6) });
  add("sensor.irrigation_next_run", null, new Date(Date.now() + 14 * 3600000).toISOString(), { friendly_name: "Irrigation next run", device_class: "timestamp" });
  add("sensor.rain_today", null, "8.2", { friendly_name: "Rain today", unit_of_measurement: "mm" });
  // Buienradar-style minute forecast: mm/h averaged over the next N minutes
  for (const [n, v] of [[5, 0], [10, 0], [15, 0.1], [30, 0.6], [45, 1.4], [60, 1.9], [75, 1.5], [90, 1.0], [105, 0.7], [120, 0.5]]) add(`sensor.br_precipitation_forecast_average_${n}m`, null, String(v), { friendly_name: `Precipitation forecast average ${n}m`, unit_of_measurement: "mm/h" });

  // kitchen
  add("light.ceiling_light_kitchen", "kitchen", "on", { friendly_name: "Ceiling light", brightness: 255, supported_color_modes: ["brightness"] }, { changed: ago(160) });
  add("light.counter", "kitchen", "off", { friendly_name: "Counter lights", supported_color_modes: ["brightness"] });
  const dBack = dev("dev_back_door", "kitchen");
  add("binary_sensor.back_door_open", "kitchen", "on", { friendly_name: "Back door", device_class: "door" }, { changed: ago(24), device: dBack });
  add("sensor.back_door_battery", null, "70", { friendly_name: "Back door battery", device_class: "battery" }, { reg: { entity_category: "diagnostic" }, device: dBack });
  add("binary_sensor.kitchen_motion", "kitchen", "on", { friendly_name: "Kitchen motion", device_class: "motion" }, { changed: ago(0.2) });
  add("switch.coffee_maker", "kitchen", "off", { friendly_name: "Coffee maker" });
  const dStrip = dev("dev_strip", "kitchen"); devices[dStrip].name = "LSC Power Strip EU excl. Power Meter 2"; devices[dStrip].name_by_user = "Kitchen power strip";
  add("switch.power_strip_1", null, "on", { friendly_name: "Power strip 1" }, { device: dStrip });
  add("switch.power_strip_2", null, "off", { friendly_name: "Power strip 2" }, { device: dStrip });
  add("switch.power_strip_3", null, "on", { friendly_name: "Power strip 3", current_power_w: 12 }, { device: dStrip });
  add("switch.power_strip_4", null, "unavailable", { friendly_name: "Power strip 4" }, { device: dStrip });
  add("sensor.kitchen_temperature", "kitchen", "20.1", { device_class: "temperature" });
  add("sensor.kitchen_humidity", "kitchen", "52", { device_class: "humidity" });

  // bedroom
  add("light.bedside_lamp_links", "bedroom", "off", { friendly_name: "Bedside lamp left", supported_color_modes: ["brightness"] });
  add("light.bedside_lamp_rechts", "bedroom", "off", { friendly_name: "Bedside lamp right", supported_color_modes: ["brightness"] });
  add("cover.blind_bedroom", "bedroom", "open", { friendly_name: "Blind", current_position: 100 });
  add("sensor.bedroom_temperature", "bedroom", "18.4", { device_class: "temperature" });

  // dressing_room
  add("light.dressing_room", "dressing_room", "off", { friendly_name: "Ceiling light", supported_color_modes: ["onoff"] });
  const dKast = dev("dev_dressing", "dressing_room");
  add("binary_sensor.dressing_room_door_sensor_opening", "dressing_room", "off", { friendly_name: "Dressing room door", device_class: "opening" }, { device: dKast, changed: ago(300) });
  add("sensor.dressing_room_door_sensor_battery", null, "18", { friendly_name: "Dressing room door battery", device_class: "battery" }, { reg: { entity_category: "diagnostic" }, device: dKast });

  // landing
  add("light.landing", "landing", "on", { friendly_name: "Landing light", brightness: 153, supported_color_modes: ["brightness"] });
  add("binary_sensor.landing_motion", "landing", "off", { friendly_name: "Landing motion", device_class: "motion" }, { changed: ago(61) });
  add("binary_sensor.smoke_alarm_landing", "landing", "off", { friendly_name: "Smoke alarm", device_class: "smoke" });

  // kitchen: Home Connect dishwasher (no power sensor; status comes from the appliance)
  const dVw = dev("dev_dishwasher", "kitchen"); devices[dVw].name = "Dishwasher";
  const hc = (id, state, attr, tk, cat) => add(id, null, state, attr, { device: dVw, reg: { translation_key: tk, platform: "home_connect", ...(cat ? { entity_category: cat } : {}) } });
  hc("sensor.dishwasher_operation_state", "run", { friendly_name: "Dishwasher Operation state", device_class: "enum" }, "operation_state");
  hc("sensor.dishwasher_programme_progress", "11", { friendly_name: "Dishwasher Programme progress", unit_of_measurement: "%" }, "program_progress");
  hc("sensor.dishwasher_programme_finish_time", new Date(Date.now() + 113 * 60000).toISOString(), { friendly_name: "Dishwasher Programme finish time", device_class: "timestamp" }, "program_finish_time");
  hc("sensor.dishwasher_door", "closed", { friendly_name: "Dishwasher Door", device_class: "enum" }, "door");
  hc("select.dishwasher_active_programme", "dishcare_dishwasher_program_auto_2", { friendly_name: "Dishwasher Active programme" }, "active_program");
  hc("button.dishwasher_stop_programme", "unknown", { friendly_name: "Dishwasher Stop programme" }, "stop_program");
  hc("switch.dishwasher_power", "on", { friendly_name: "Dishwasher Power" }, "power");
  hc("switch.dishwasher_silence_on_demand", "off", { friendly_name: "Dishwasher Silence on demand" }, "silence_on_demand");
  hc("binary_sensor.dishwasher_remote_start", "on", { friendly_name: "Dishwasher Remote start" }, "remote_start");
  hc("binary_sensor.dishwasher_connectivity", "on", { friendly_name: "Dishwasher Connectivity", device_class: "connectivity" }, "connectivity", "diagnostic");

  // attic
  add("light.attic", "attic", "unavailable", { friendly_name: "Attic light" }, { changed: ago(630) });
  const dWas = dev("dev_washer", "attic"); devices[dWas].name = "Washing machine";
  add("switch.washing_machine", null, "on", { friendly_name: "Washing machine plug", current_power_w: 3 }, { device: dWas });
  add("sensor.attic_temperature", "attic", "17.2", { device_class: "temperature" });

  add("camera.front_door", "hallway", "idle", { friendly_name: "Front door", entity_picture: "/images/rooms/hallway.png?x=1", access_token: "abc" });
  add("camera.living_room", "living_room", "idle", { friendly_name: "Living room cam", entity_picture: "/images/rooms/livingroom.png?x=1", access_token: "ghi" });
  add("camera.backyard", "backyard", "streaming", { friendly_name: "Backyard", entity_picture: "/images/rooms/backyard.png?x=1", access_token: "def" });

  // whole-home
  for (const [p, st] of [["alex", "home"], ["sam", "home"], ["robin", "home"], ["jamie", "not_home"], ["charlie", "not_home"]])
    add(`person.${p}`, null, st, { friendly_name: p.split("_")[0].replace(/^\w/, c => c.toUpperCase()) }, { changed: ago(st === "home" ? 900 : 130) });
  add("sensor.home_jamie_direction_of_travel", null, "towards", { friendly_name: "Home Jamie direction of travel" });
  add("sensor.home_jamie_distance", null, "12.4", { friendly_name: "Home Jamie distance", unit_of_measurement: "km" });
  add("alarm_control_panel.alarmo", null, "disarmed", { friendly_name: "Alarmo", changed_by: "Alex", code_format: "number", code_arm_required: false }, { changed: ago(640) });
  add("fan.ceiling_fan", "bedroom", "on", { friendly_name: "Ceiling fan", percentage: 40, preset_modes: ["low", "high", "auto"], oscillating: false });
  add("lock.front_door", "hallway", "locked", { friendly_name: "Front door lock", changed_by: "Sam" }, { changed: ago(130) });
  add("vacuum.robbie", "living_room", "docked", { friendly_name: "Robbie", battery_level: 86, fan_speed: "standard" });
  add("humidifier.humidifier", "bedroom", "on", { friendly_name: "Humidifier", humidity: 50, current_humidity: 44, action: "humidifying", available_modes: ["auto", "sleep"] });
  add("update.home_assistant_core_update", null, "on", { friendly_name: "Home Assistant Core Update", title: "Home Assistant Core", installed_version: "2026.9.3", latest_version: "2026.10.1", release_summary: "New features and improvements.", supported_features: 1 + 16 });
  add("update.hacasa_nova_update", null, "on", { friendly_name: "HaCasa Nova update", title: "HaCasa Nova", installed_version: "v3.0.4", latest_version: "v3.0.5", release_url: "https://github.com/damianeickhoff/HaCasa/releases/v3.0.5", supported_features: 1 + 4 + 16 });
  add("update.shelly_plug_firmware", "kitchen", "on", { friendly_name: "Shelly Plug Firmware", title: "Shelly Plug", installed_version: "1.4.2", latest_version: "1.5.0", device_class: "firmware", supported_features: 1 });
  add("script.good_night", null, "off", { friendly_name: "Good night", icon: "mdi:weather-night" });
  add("binary_sensor.doorbell", "hallway", "off", { friendly_name: "Doorbell", device_class: "occupancy" });
  add("sensor.processor_use", null, "23", { friendly_name: "Processor use", unit_of_measurement: "%", icon: "mdi:cpu-64-bit" });
  add("sensor.processor_temperature", null, "48.2", { friendly_name: "Processor temperature", unit_of_measurement: "°C", device_class: "temperature" });
  add("sensor.memory_use_percent", null, "61", { friendly_name: "Memory use (percent)", unit_of_measurement: "%" });
  add("sensor.disk_use_percent", null, "88", { friendly_name: "Disk use (percent) /", unit_of_measurement: "%" });
  add("sensor.network_throughput_in_eth0", null, "1.8", { friendly_name: "Network throughput in eth0", unit_of_measurement: "MB/s", device_class: "data_rate" });
  add("sensor.network_throughput_out_eth0", null, "0.3", { friendly_name: "Network throughput out eth0", unit_of_measurement: "MB/s", device_class: "data_rate" });
  add("sensor.last_boot", null, new Date(Date.now() - 36 * 3600000).toISOString(), { friendly_name: "Last boot", device_class: "timestamp" });
  addPlanes(add);
  add("weather.home", null, "partlycloudy", { friendly_name: "Home", temperature: 14, humidity: 71, wind_speed: 17, wind_speed_unit: "km/h", attribution: "Home" });
  const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
  // Afvalwijzer format: state "Tomorrow, 08-10-2026", Sort_date 20261008, Days_until 1
  const waste = (n, pre = "") => { const [y, m, dd] = d(n).split("-"); return [`${pre}${dd}-${m}-${y}`, { Wastecollector: "example", Sort_date: +`${y}${m}${dd}`, Days_until: n }]; };
  for (const [id, n, pre] of [["bio", 1, "Tomorrow, "], ["plastic", 5, ""], ["paper", 15, ""]]) { const [st, at] = waste(n, pre); add(`sensor.waste_${id}`, null, st, { friendly_name: `Waste ${id}`, ...at }); }
  add("calendar.family", null, "on", { friendly_name: "Family" });
  add("calendar.work", null, "off", { friendly_name: "Work" });
  add("sun.sun", null, "above_horizon", { next_rising: new Date(Date.now() + 10 * 3600000).toISOString(), next_setting: new Date(Date.now() + 2 * 3600000).toISOString() });
  add("sensor.washing_machine_power", null, "0", { friendly_name: "Washing machine power", unit_of_measurement: "W", device_class: "power" }, { device: dWas });
  // WashData (ha_washdata): a learned washer cycle on its own device, from a plug's power
  const dWd = dev("dev_washdata_dryer", "attic"); devices[dWd].name = "Dryer";
  const wd = (id, state, attr, tk) => add(id, null, state, attr, { device: dWd, reg: { translation_key: tk, platform: "ha_washdata" } });
  wd("sensor.dryer_state", "running", { friendly_name: "Dryer State", device_class: "enum", icon: "mdi:tumble-dryer", current_program_guess: "Cotton dry" }, "washer_state");
  wd("sensor.dryer_program", "Cotton dry", { friendly_name: "Dryer Program", device_class: "enum" }, "washer_program");
  wd("sensor.dryer_time_remaining", "77", { friendly_name: "Dryer Time remaining", device_class: "duration", unit_of_measurement: "min" }, "time_remaining");
  wd("sensor.dryer_cycle_progress", "50", { friendly_name: "Dryer Progress", unit_of_measurement: "%", projected_energy_kwh: 0.811, projected_cost: 0.34 }, "cycle_progress");
  wd("sensor.dryer_current_power", "89.6", { friendly_name: "Dryer Current power", device_class: "power", unit_of_measurement: "W" }, "current_power");
  wd("sensor.dryer_current_phase", "Spin", { friendly_name: "Dryer Current phase" }, "current_phase");
  wd("binary_sensor.dryer_maintenance_due", "on", { friendly_name: "Dryer Maintenance due", due_tasks: [{ id: "filter_clean", name: "Clean filter" }] }, "maintenance_due");
  wd("button.dryer_force_end_cycle", "unknown", { friendly_name: "Dryer Force end cycle" }, "force_end_cycle");
  wd("button.dryer_pause_cycle", "unknown", { friendly_name: "Dryer Pause cycle" }, "pause_cycle");
  wd("button.dryer_resume_cycle", "unavailable", { friendly_name: "Dryer Resume cycle" }, "resume_cycle");
  wd("button.dryer_mark_unloaded", "unavailable", { friendly_name: "Dryer Mark unloaded" }, "mark_unloaded");
  add("scene.living_room_movie", "living_room", "unknown", { friendly_name: "Movie", icon: "mdi:movie-open-outline" });
  add("scene.morning", null, "unknown", { friendly_name: "Morning", icon: "mdi:weather-sunset-up" });
  add("scene.film", null, "unknown", { friendly_name: "Movie", icon: "mdi:movie-open-outline" });
  add("scene.evening", null, "unknown", { friendly_name: "Evening", icon: "mdi:candle" });
  add("scene.night", null, "unknown", { friendly_name: "Night", icon: "mdi:power-sleep" });
  add("sensor.p1_power", null, "412", { friendly_name: "Power", unit_of_measurement: "W" });
  add("sensor.p1_energy_today", null, "6.8", { unit_of_measurement: "kWh" });
  add("automation.night_mode", null, "unavailable", { friendly_name: "Night mode" });
  // the media library (integrations/medialib.js): a sensor in the Upcoming Media Card format with invented titles; the first
  // entry holds the card defaults, posters and backdrops are drawn SVGs
  { const art = (txt, hue, w, h) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 ${w} ${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},55%,42%)'/><stop offset='1' stop-color='hsl(${hue + 50},60%,16%)'/></linearGradient></defs><rect width='${w}' height='${h}' fill='url(#g)'/><text x='50%' y='54%' font-family='sans-serif' font-size='${w / 9}' fill='rgba(255,255,255,.8)' text-anchor='middle'>${txt}</text></svg>`);
    const titles = [["The Lighthouse Keeper", 2026, "Drama, Mystery", 118, 7.4], ["Paper Satellites", 2025, "Science Fiction", 131, 7.9], ["Slow Weather", 2026, "Comedy", 96, 6.8],
      ["Northern Lines", 2024, "Thriller", 109, 7.1], ["Glasshouse", 2025, "Drama", 124, 8.2], ["Harbour Lights", 2026, "Animation, Family", 88, 7.6]];
    const data = [{ title_default: "$title", line1_default: "$release" }, ...titles.map(([title, release, genres, runtime, rating], i) => ({ title, release, genres, runtime, rating,
      summary: "An invented film for the dev preview.", poster: art(title.split(" ").pop(), i * 55, 300, 450), fanart: art("", i * 55 + 20, 1600, 900) }))];
    add("sensor.mock_recently_added_movies", null, String(titles.length), { friendly_name: "Recently added movies", data }); }

  const todoItems = [{ uid: "1", summary: "Milk", status: "needs_action" }, { uid: "2", summary: "Coffee beans", status: "needs_action" }, { uid: "3", summary: "Bread", status: "completed" }, { uid: "4", summary: "Olive oil", status: "needs_action" }, { uid: "5", summary: "Apples", status: "needs_action" }];
  const bumpTodo = () => { states["todo.shopping_list"] = { ...states["todo.shopping_list"], state: String(todoItems.filter(x => x.status !== "completed").length), last_updated: now() }; };
  const notifSubs = [];
  const notifications = [{ notification_id: "update_available", title: "Update available", message: "Home Assistant 2026.10.1 is available.", created_at: ago(40) }];
  const lang = new URLSearchParams(location.search).get("lang") || "en";
  // uploads into "My media" (the photo picker): kept per folder for this page load; a folder that doesn't exist yet appears with its first file
  const MOCK_UP = {};
  // stored settings: the keys of u1 have no user id in them; a change is told to the subscriptions of this tab too
  const uk = k => (hass.user.id === "u1" ? "mock:" : "mock:" + hass.user.id + ":") + k;
  const stored = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); dispatchEvent(Object.assign(new Event("mock-stored"), { key: k })); };
  const hass = {
    user: MOCK_USERS.find(u => u.id === localStorage.getItem("mock:user")) || MOCK_USERS[0],
    fetchWithAuth: async (url, opts = {}) => {
      if (url !== "/api/media_source/local_source/upload") return { ok: false, status: 404, json: async () => ({}) };
      const id = String(opts.body.get("media_content_id")), f = opts.body.get("file"), base = "media-source://media_source/local";
      const path = id === base + "/." ? "." : id.slice(base.length + 1);
      await new Promise(r => setTimeout(r, 350));
      (MOCK_UP[path] = MOCK_UP[path] || []).push(path === "." ? f.name : `${path}/${f.name}`);
      return { ok: true, status: 200, json: async () => ({ media_content_id: `${id.replace(/\/\.$/, "")}/${f.name}` }) };
    },
    areas, devices, entities, states, floors, language: lang,
    locale: { language: lang, time_format: new URLSearchParams(location.search).get("time") || "language" },  // ?time=12 | 24 | language | system
    connection: { subscribeMessage(cb, msg) { console.log("[mock] subscribe", msg.type);
      // stored settings, like Home Assistant: the value right away, then at every change (also from another tab, through the storage event)
      if (/^frontend\/subscribe_(user|system)_data$/.test(msg.type)) {
        const k = msg.type.includes("system") ? "mock:sys:" + msg.key : uk(msg.key), send = () => cb({ value: JSON.parse(localStorage.getItem(k) || "null") }), on = e => e.key === k && send();
        if (msg.type.includes("system") && localStorage.getItem("mock:nosys")) return Promise.reject({ code: "unknown_command", message: "Unknown command." });
        setTimeout(send, 10); addEventListener("storage", on); addEventListener("mock-stored", on); return Promise.resolve(() => { removeEventListener("storage", on); removeEventListener("mock-stored", on); }); }
      if (msg.type === "assist_pipeline/run") { const q = msg.input.text.toLowerCase(), cid = msg.conversation_id || "mock-conv";
        const reply = /licht|light|lamp/.test(q) ? "Turned on the lights in the living room." : /weer|weather/.test(q) ? "It's 14 °C and partly cloudy, rain expected around 10:00." : /fail|error/.test(q) ? null : "Sorry, I couldn't understand that";
        setTimeout(() => cb({ type: "run-start", data: { pipeline: msg.pipeline || "p1" } }), 50);
        if (!reply) setTimeout(() => cb({ type: "error", data: { code: "intent-failed", message: "Unexpected error during intent recognition" } }), 400);
        else setTimeout(() => { cb({ type: "intent-end", data: { intent_output: { conversation_id: cid, response: { response_type: reply.startsWith("Sorry") ? "error" : "action_done", speech: { plain: { speech: reply } } } } } }); cb({ type: "run-end", data: null }); }, 900);
        return Promise.resolve(() => {}); }
      if (msg.type === "render_template") {
      // like HA with report_errors: an unknown entity ($entity left in) errors, a little later than a normal result; "warn" sends a WARNING first
      if (/\$entity(?!\w)/.test(msg.template)) { setTimeout(() => cb({ error: "UndefinedError: 'None' has no attribute 'last_changed'", level: "ERROR" }), 300); return Promise.resolve(() => {}); }
      if (msg.template.includes("warn")) setTimeout(() => cb({ error: "Template variable warning: no such attribute", level: "WARNING" }), 20);
      setTimeout(() => cb({ result: msg.template.includes("weather") ? "Partly cloudy" : "example" }), 30); return Promise.resolve(() => {}); } notifSubs.push(cb); setTimeout(() => cb({ type: "current", notifications: Object.fromEntries(notifications.map(n => [n.notification_id, n])) }), 50); return () => {}; } },   // like HA: the full set once, then only changes
    callService(domain, service, data) {
      console.log("[mock] callService", domain, service, data);
      jellyService(domain, service, data);
      if (domain === "todo" && service === "add_item") { todoItems.push({ uid: String(Date.now()), summary: data.item, status: "needs_action" }); bumpTodo(); }
      if (domain === "todo" && service === "update_item") { const it = todoItems.find(x => x.uid === data.item || x.summary === data.item); if (it) it.status = data.status; bumpTodo(); }
      if (domain === "todo" && service === "remove_completed_items") { for (let i = todoItems.length - 1; i >= 0; i--) if (todoItems[i].status === "completed") todoItems.splice(i, 1); bumpTodo(); }
      if (domain === "persistent_notification" && service === "dismiss") { const i = notifications.findIndex(n => n.notification_id === data.notification_id); if (i >= 0) { const [n] = notifications.splice(i, 1); notifSubs.forEach(cb => cb({ type: "removed", notifications: { [n.notification_id]: n } })); } }
      if (domain === "mass_queue" && service.startsWith("move_queue_item_") && window.__maq) { const o = window.__maq, i = o.indexOf(+data.queue_item_id.slice(1)), to = service.endsWith("next") ? 3 : i + (service.endsWith("up") ? -1 : 1); if (i >= 0) o.splice(to, 0, o.splice(i, 1)[0]); }
      const ids = [].concat(data.entity_id || []);
      for (const id of ids) {
        const s = states[id]; if (!s) continue;
        const set = (st, attrs = {}) => { states[id] = { ...s, state: st, attributes: { ...s.attributes, ...attrs }, last_changed: now() }; };
        if (service === "toggle") set(s.state === "on" ? "off" : "on");
        if (service === "turn_on") set("on", data.brightness_pct ? { brightness: Math.round(data.brightness_pct * 2.55) } : data.color_temp_kelvin ? { color_temp_kelvin: data.color_temp_kelvin, color_mode: "color_temp" } : data.hs_color ? { hs_color: data.hs_color, color_mode: "hs", rgb_color: (h => { const [hh, ss] = h, c = ss / 100, x = c * (1 - Math.abs((hh / 60) % 2 - 1)), m = 1 - c; const [r, g, b] = hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x]; return [r, g, b].map(v => Math.round((v + m) * 255)); })(data.hs_color) } : {});
        if (service === "turn_off") set("off");
        if (service === "media_play_pause") set(s.state === "playing" ? "paused" : "playing");
        if (service === "volume_set") set(s.state, { volume_level: data.volume_level });
        if (service === "shuffle_set") set(s.state, { shuffle: !!data.shuffle });
        if (service === "repeat_set") set(s.state, { repeat: data.repeat });
        if (service === "media_seek") setTimeout(() => { states[id] = { ...states[id], attributes: { ...states[id].attributes, media_position: data.seek_position, media_position_updated_at: now() } }; onChange(hass); }, 1500);   // like Music Assistant: the new place is reported a moment later
        if (service === "open_cover") set("open", { current_position: 100 });
        if (service === "close_cover") set("closed", { current_position: 0 });
        if (service === "set_cover_position") set(data.position > 0 ? "open" : "closed", { current_position: data.position });
        if (service === "set_temperature") set(s.state, { temperature: data.temperature });
        if (service === "set_hvac_mode") set(data.hvac_mode);
        if (service === "set_preset_mode") set(s.state, { preset_mode: data.preset_mode });
        if (service === "set_percentage") set("on", { percentage: data.percentage });
        if (service === "lock") set("locked"); if (service === "unlock") set("unlocked");
        if (service === "start") set("cleaning"); if (service === "pause") set("paused"); if (service === "return_to_base") set("returning");
        if (service === "set_humidity") set(s.state, { humidity: data.humidity });
        if (domain === "timer" && service === "start") set("active", { finishes_at: new Date(Date.now() + 300000).toISOString() });
        if (domain === "timer" && service === "pause") set("paused", { remaining: "0:03:00" });
        if (domain === "timer" && service === "cancel") set("idle");
        if (domain === "timer" && service === "change") set("active", { finishes_at: new Date(new Date(s.attributes.finishes_at).getTime() + 300000).toISOString() });
        if (domain === "media_player" && service === "join") { const g = [...new Set([...(s.attributes.group_members?.length ? s.attributes.group_members : [id]), ...data.group_members])];
          g.forEach(m => { if (states[m]) states[m] = { ...states[m], attributes: { ...states[m].attributes, group_members: g } }; }); }
        if (domain === "media_player" && service === "unjoin") Object.keys(states).filter(k => states[k].attributes?.group_members?.includes(id)).forEach(k => {
          const a = states[k].attributes, g = k === id ? [id] : a.group_members.filter(m => m !== id); states[k] = { ...states[k], attributes: { ...a, group_members: g } }; });
        if (domain === "music_assistant" && service === "transfer_queue" && states[data.source_player]) { const src = states[data.source_player].attributes, keys = ["media_title", "media_artist", "media_album_name", "media_duration", "media_position", "entity_picture", "media_content_type", "active_queue", "shuffle", "repeat"];
          set("playing", { ...Object.fromEntries(keys.filter(k => src[k] != null).map(k => [k, src[k]])), media_position_updated_at: now(), supported_features: src.supported_features });
          states[data.source_player] = { ...states[data.source_player], state: "idle", attributes: Object.fromEntries(Object.entries(src).filter(([k]) => !keys.includes(k))) }; }
        if (service.startsWith("alarm_")) console.log("[mock] alarm code", data.code), set({ alarm_disarm: "disarmed", alarm_arm_home: "armed_home", alarm_arm_away: "armed_away", alarm_arm_night: "armed_night" }[service]);
      }
      hass.states = { ...states };
      onChange(hass);
      return Promise.resolve();
    },
    callApi(method, path) { const r = jellyApi(method, path); return r || Promise.reject({ status_code: 404, body: { message: "Not found" } }); },
    callWS(msg) {
      console.log("[mock] callWS", msg);
      const jf = jellyWS(msg) || photoWS(msg, () => hass.callWS({ ...msg, _base: true })); if (jf) return jf;
      if (msg.type === "assist_pipeline/pipeline/list") return Promise.resolve({ pipelines: [{ id: "p1", name: "Home Assistant", language: "en" }, { id: "p2", name: "OpenAI", language: "en" }], preferred_pipeline: "p1" });
      if (msg.type === "todo/item/list") return Promise.resolve({ items: todoItems.map(x => ({ ...x })) });
      if (msg.type === "call_service" && msg.domain === "calendar") { const t = new Date(), at = (d, h, m = 0) => { const x = new Date(t); x.setDate(x.getDate() + d); x.setHours(h, m, 0, 0); return x.toISOString(); }, day = d => { const x = new Date(t); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10); };
        return Promise.resolve({ response: {
          "calendar.family": { events: [{ summary: "Swimming lesson", start: new Date(t.getTime() + 2 * 3600000).toISOString(), end: new Date(t.getTime() + 3 * 3600000).toISOString(), location: "Pool" }, { summary: "Grandma's birthday", start: day(1), end: day(2) }, { summary: "Dinner at Oma", start: at(3, 16), end: at(3, 19, 30), description: "Bring the photo book" }, { summary: "Dentist", start: at(-1, 12), end: at(-1, 12, 45), location: "Centre" }, { summary: "Football", start: at(5, 11), end: at(5, 12, 30) }, { summary: "Holiday", start: day(9), end: day(16) }] },
          "calendar.work": { events: [{ summary: "Design review", start: at(0, 10), end: at(0, 11, 30), location: "Teams" }, { summary: "Standup", start: at(1, 9), end: at(1, 9, 30) }, { summary: "Standup", start: at(2, 9), end: at(2, 9, 30) }, { summary: "Standup", start: at(0, 9), end: at(0, 10) }, { summary: "Early shift", start: at(2, 7), end: at(2, 15) }, { summary: "1:1", start: at(4, 14), end: at(4, 14, 30) }] } } }); }
      if (msg.type === "call_service" && msg.domain === "weather") { const h = new Date(); h.setMinutes(0, 0, 0); const conds = ["partlycloudy", "rainy", "rainy", "cloudy", "cloudy", "partlycloudy", "sunny", "sunny", "clear-night", "clear-night"];
        if (msg.service_data.type === "hourly") return Promise.resolve({ response: { "weather.home": { forecast: Array.from({ length: 24 }, (_, i) => ({ datetime: new Date(h.getTime() + i * 36e5).toISOString(), condition: conds[i % conds.length], temperature: 14 - i * .4, precipitation_probability: [10, 80, 70, 40, 20, 0, 0, 0][i] ?? 0, precipitation: [0, 1.2, 0.8, 0.2, 0, 0, 0, 0][i] ?? 0 })) } } });
        return Promise.resolve({ response: { "weather.home": { forecast: Array.from({ length: 7 }, (_, i) => { const d = new Date(h); d.setDate(d.getDate() + i); return { datetime: d.toISOString(), condition: ["partlycloudy", "rainy", "partlycloudy", "sunny", "sunny", "rainy", "cloudy"][i], temperature: [14, 12, 14, 16, 19, 16, 11][i], templow: [9, 8, 7, 6, 8, 9, 5][i], precipitation_probability: [80, 90, 20, 0, 0, 40, 70][i] }; }) } } }); }
      if (msg.type === "history/history_during_period" && msg.entity_ids[0].startsWith("sensor.")) { const now = Date.now(), hrs = (now - Date.parse(msg.start_time)) / 3600000, id = msg.entity_ids[0], base = parseFloat(hass.states[id]?.state) || 20;
        return Promise.resolve({ [id]: Array.from({ length: Math.round(hrs * 4) + 1 }, (_, i) => { const h = i / 4 - hrs; return { s: String(base + (Math.sin((h + 9) / 3.8) * 1.3 + Math.sin(h * 1.7) * .25 - .4) * (base < 1 ? base / 4 : 1)), lu: (now + h * 3600000) / 1000 }; }) }); }
      if (msg.type === "history/history_during_period" && msg.entity_ids[0].startsWith("climate.")) { const id = msg.entity_ids[0], st = Date.parse(msg.start_time), now = Date.now();
        return Promise.resolve({ [id]: [0, 1.5, 3, 4.2, 6, 7.1, 9, 9.8].map((h, i) => ({ s: "heat", a: { hvac_action: i % 2 ? "idle" : "heating" }, lu: (st + h * 3600000) / 1000 })).filter(x => x.lu * 1000 < now) }); }
      if (msg.type === "history/history_during_period") { const now = Date.now(); return Promise.resolve({ [msg.entity_ids[0]]: [3, 5, 8, 13].flatMap(h => [{ s: "on", lu: (now - h * 3600000) / 1000 }, { s: "off", lu: (now - h * 3600000 + (h === 8 ? 150 : 35) * 60000) / 1000 }]) }); }
      if (msg.type === "recorder/statistics_during_period") { const h = new Date().getHours(); const start = new Date(); start.setHours(0, 0, 0, 0); return Promise.resolve({ [msg.statistic_ids[0]]: Array.from({ length: h + 1 }, (_, i) => ({ start: new Date(start.getTime() + i * 36e5).toISOString(), change: +(0.1 + Math.abs(Math.sin(i / 3)) * 0.9).toFixed(2) })) }); }
      // Music Assistant (integrations/musiclib.js): a small invented library, covers as coloured SVGs
      if (msg.type === "config/entity_registry/get") return Promise.resolve(entities[msg.entity_id] || {});
      if (msg.type === "call_service" && msg.domain === "music_assistant") {
        const cover = (n, h) => "data:image/svg+xml," + encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 300 300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${h} 60% 55%)'/><stop offset='1' stop-color='hsl(${h + 60} 50% 22%)'/></linearGradient></defs><rect width='300' height='300' fill='url(#g)'/><circle cx='150' cy='150' r='70' fill='none' stroke='rgba(255,255,255,.35)' stroke-width='14'/><text x='24' y='270' font-family='Helvetica' font-size='30' font-weight='700' fill='white'>${n}</text></svg>`);
        const al = [["Neon Harbour", "The Quiet Engines", 2026], ["Paper Satellites", "Mira Holt", 2025], ["Slow Weather", "Lake Atlas", 2026], ["Glasshouse Nights", "Velvet Static", 2024], ["Northern Lines", "Ada Ferrow", 2025], ["Copper Sun", "The Quiet Engines", 2023], ["Small Hours", "June Okafor", 2026], ["Afterglow FM", "Pilot Season", 2022]]
          .map(([n, a, y], i) => ({ media_type: "album", uri: `library://album/${i + 1}`, name: n, image: i === 3 ? "/images/gone-cover.jpg" : cover(n.split(" ")[0], i * 45), favorite: i % 3 === 0, year: y, artists: [{ name: a }] }));
        const pl = ["Sunday Morning", "Focus", "Dinner"].map((n, i) => ({ media_type: "playlist", uri: `library://playlist/${i + 1}`, name: n, image: cover(n.split(" ")[0], 200 + i * 40), favorite: i === 0 }));
        const ar = [...new Set(al.map(x => x.artists[0].name))].map((n, i) => ({ media_type: "artist", uri: `library://artist/${i + 1}`, name: n, image: i % 2 ? null : cover(n.split(" ")[1] || n, 120 + i * 30) }));
        const ra = [{ media_type: "radio", uri: "library://radio/1", name: "Radio Lighthouse", image: cover("FM", 10), favorite: true }];
        const po = [{ media_type: "podcast", uri: "library://podcast/1", name: "Signal & Noise", image: cover("Pod", 300), publisher: "Mock Radio Network" }];
        const ab = [{ media_type: "audiobook", uri: "library://audiobook/1", name: "The Lighthouse Keeper", image: cover("Book", 330), authors: ["Ada Ferrow"] }];
        const d = msg.service_data;
        if (msg.service === "get_library") { const tr = [["Night Drive", "Lake Atlas"], ["Paper Moon", "Mira Holt"], ["Static Bloom", "June Okafor"]].map(([n, a], i) => ({ media_type: "track", uri: i === 2 ? "apple_music://track/7731" : `library://track/${500 + i}`, name: n, image: cover(n.split(" ")[0], 120 + i * 50), favorite: true, artists: [{ name: a }], album: { name: "Mock Album" } }));
          const LS = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };   // set them in localStorage to survive a reload
          if ((window.__maFail || LS("mock:maFail"))?.includes(d.media_type)) return Promise.reject({ code: "home_assistant_error", message: "Mock error for " + d.media_type });   // window.__maFail = ["album"]: that request fails
          const only = window.__maOnly || LS("mock:maOnly"); if (only && !only.includes(d.media_type)) return Promise.resolve({ response: { items: [] } });   // window.__maOnly = ["playlist"]: a library with only playlists
          const by = { album: al, playlist: pl, artist: ar, radio: ra, track: tr, podcast: po, audiobook: ab }[d.media_type] || [];
          const U = window.__unfav || new Set(), id = x => x.uri.split("/").pop(); by.forEach(x => { if (U.has(id(x))) x.favorite = false; else if (window.__fav?.has(id(x))) x.favorite = true; });
          let items = d.favorite ? by.filter(x => x.favorite) : by.slice(); if (d.order_by === "last_played_desc") items = items.slice().reverse(); return Promise.resolve({ response: { items } }); }
        if (msg.service === "search") { const q = String(d.name || "").toLowerCase(), m = x => x.name.toLowerCase().includes(q) || (x.artists || []).some(a => a.name.toLowerCase().includes(q));
          return Promise.resolve({ response: { artists: ar.filter(m), albums: al.filter(m), playlists: pl.filter(m), tracks: [], radio: ra.filter(m) } }); }
      }
      // Music Assistant Queue Items (mass_queue): playlist tracks with lengths; "Dinner" (playlist 3) is an own, editable one
      // the Music Assistant add-on's ingress (covers through its image proxy); only with ?ingress in the address
      if (msg.type === "supervisor/api" && /[?&]ingress\b/.test(location.search)) { const e = msg.endpoint;
        if (e === "/addons") return Promise.resolve({ addons: [{ slug: "mock_music_assistant", state: "started" }] });
        if (e.endsWith("/info")) return Promise.resolve({ ingress_url: "/mock-ingress/" });
        return Promise.resolve({ session: "mock" }); }
      if (msg.type === "config_entries/get" && msg.domain === "mass_queue") return Promise.resolve([{ entry_id: "mock_mq", domain: "mass_queue", state: "loaded" }]);
      if (msg.type === "call_service" && msg.domain === "mass_queue") {
        // ?mq1 in the address: answers as mass_queue 1.0.0 gives them ("result", nothing for an empty answer, its own old queue order)
        if (/[?&]mq1\b/.test(location.search) && !msg.mq1) { const no = message => Promise.reject({ code: "home_assistant_error", message });
          if (msg.service === "remove_playlist_tracks") return no("Expected `str` for positions_to_remove, received <class 'list'>");
          return this.callWS({ ...msg, mq1: true }).then(r => { if (msg.service !== "send_command") return r; const v = r?.response?.response;
            return !v || (Array.isArray(v) && !v.length) ? no("Failed to process the returned action response data, expected a dictionary, but got <class 'NoneType'>") : { response: { result: v } }; }); }
        const d = msg.service_data, M = window.__mq = window.__mq || { 1: ["Opening", "Harbour Lights", "Static Bloom", "Long Drive"], 2: ["Deep Work", "Quiet Room", "Late Shift", "Glass Rain", "Night Bus", "Afterword", "Small Hours"], 3: ["Candlelight", "Second Course", "Slow Weather"] };
        if (msg.service === "get_playlist_tracks") { const n = +String(d.uri).split("/").pop();
          return Promise.resolve({ response: { tracks: (M[n] || []).map((x, k) => ({ media_title: x, media_artist: ["Mira Holt", "Lake Atlas", "June Okafor"][k % 3], media_album_name: "Mock Album", media_content_id: `library://track/${n * 100 + k}`, duration: 150 + (k * 37) % 140, position: k + 1, media_image: null, favorite: false })) } }); }
        const q = [["360", "Charli xcx", "Brat"], ["Club classics", "Charli xcx", "Brat"], ["B2b", "Charli xcx", "Brat"], ["Apple", "Charli xcx", "Brat"], ["Guess", "Charli xcx", "Brat"], ["Espresso", "Sabrina Carpenter", "Short n' Sweet"], ["Good Luck, Babe!", "Chappell Roan", "Single"], ["Birds of a Feather", "Billie Eilish", "Hit Me Hard and Soft"]];   // window.__maq: the order of the queue in Music Assistant, changed by the move actions
        const order = window.__maq = window.__maq || q.map((_, k) => k);
        if (msg.service === "get_queue_items") {
          return Promise.resolve({ response: { [d.entity]: (msg.mq1 ? q.map((_, k) => k) : order).map(k => [q[k], k]).map(([[t, a, al], k]) => ({ queue_item_id: "q" + k, media_title: t, media_artist: a, media_album_name: al, media_content_id: `library://track/${900 + k}`, media_image: "", favorite: k === 2 })) } }); }
        if (msg.service === "play_queue_item") return Promise.resolve({ response: {} });
        if (msg.service === "remove_playlist_tracks") { const l = M[+d.playlist_id]; d.positions_to_remove.slice().sort((a, b) => b - a).forEach(i => l?.splice(i - 1, 1)); return Promise.resolve({ response: {} }); }
        if (msg.service === "send_command") { const c = d.command, x = d.data || {};
          if (c === "music/podcasts/podcast_episodes") return Promise.resolve({ response: { response: ["Static", "Harbours", "Pilot"].map((n, k) => ({ uri: `mock_pod://podcast_episode/feed ep${3 - k}`, name: `Episode ${3 - k}: ${n}`, duration: 1500 + k * 120, media_type: "podcast_episode", fully_played: k === 2 ? true : k === 1 ? false : null, resume_position_ms: k === 1 ? 600000 : null, metadata: { release_date: new Date(Date.now() - k * 7 * 864e5).toISOString(), images: [] } })) } });
          if (c === "music/library/add_item") { const m = String(x.item).match(/^\w+:\/\/(\w+)\/(\w+)$/); return Promise.resolve({ response: { response: m ? { uri: `library://${m[1]}/${/^\d+$/.test(m[2]) ? m[2] : 4242}` } : null } }); }
          if (c === "music/favorites/add_item" || c === "music/favorites/remove_item") { (window.__favLog = window.__favLog || []).push(c + " " + JSON.stringify(x));
            const U = window.__unfav = window.__unfav || new Set(), F = window.__fav = window.__fav || new Set(), k = String(x.library_item_id || String(x.item).split("/").pop());
            if (c.endsWith("add_item")) { U.delete(k); F.add(k); } else { U.add(k); F.delete(k); } }
          if (c === "music/favorites/add_item" || c === "music/favorites/remove_item") return Promise.resolve({ response: { response: null } });
          if (c === "music/albums/album_tracks") { const n = +x.item_id || 1, songs = ["Opening", "Harbour Lights", "Static Bloom", "Long Drive", "Glass Rain", "Night Bus", "Afterword", "B2b", "Low Sun"];
            return Promise.resolve({ response: { response: songs.slice(0, 6 + n % 4).map((nm, k) => ({ uri: `library://track/${n * 10 + k}`, name: nm, track_number: k + 1, duration: 150 + (k * 47 + n * 13) % 160, artists: [{ name: k === 4 ? "Guest Artist" : "" }].filter(a => a.name), favorite: k === 1 })) } }); }
          if (c === "player_queues/get") return Promise.resolve({ response: { response: { queue_id: x.queue_id, current_index: 12 } } });
          if (c === "player_queues/items") return Promise.resolve({ response: { response: Array.from({ length: x.limit }, (_, k) => { const n = x.offset - 10 + k, at = order[n] ?? n, [t, a, al] = q[at] || [];
            return { queue_item_id: "q" + at, image: { proxy_id: "px" + at }, media_item: t ? { name: t, uri: `library://track/${900 + at}`, media_type: "track", artists: [{ name: a }], album: { name: al }, favorite: at === 2 } : null }; }) } });
          if (c === "music/playlists/remove_playlist_tracks") { const l = M[+x.db_playlist_id]; x.positions_to_remove.slice().sort((a, b) => b - a).forEach(i => l?.splice(i - 1, 1)); return Promise.resolve({ response: { response: null } }); }
          if (c === "music/playlists/library_items") return Promise.resolve({ response: { response: [{ item_id: "1", uri: "library://playlist/1", name: "Sunday Morning", is_editable: false }, { item_id: "2", uri: "library://playlist/2", name: "Focus", is_editable: false }, { item_id: "3", uri: "library://playlist/3", name: "Dinner", is_editable: true }, ...Object.keys(M).filter(k => k > 3).map(k => ({ item_id: k, uri: `library://playlist/${k}`, name: M[k].name, is_editable: true }))] } });
          if (c === "music/playlists/create_playlist") { const id = String(Object.keys(M).length + 1); M[id] = []; M[id].name = x.name; return Promise.resolve({ response: { response: { item_id: id, uri: `library://playlist/${id}`, name: x.name } } }); }
          if (c === "music/playlists/add_playlist_tracks") { const l = M[x.db_playlist_id]; (x.uris || []).forEach(u => l?.push(u.includes("/album/") ? "Whole album " + u.split("/").pop() : "Track " + u.split("/").pop())); return Promise.resolve({ response: { response: null } }); }
        }
      }
      if (msg.type === "media_player/browse_media" && String(msg.media_content_id || "").startsWith("library://")) {
        const id = msg.media_content_id, n = +id.split("/").pop();
        if (id.includes("/artist/")) return Promise.resolve({ title: "Artist", children: [1, 2].map(k => ({ title: `Album ${k}`, media_class: "album", media_content_id: `library://album/${k}`, can_expand: true, can_play: true, thumbnail: null })) });
        const songs = ["Opening", "Harbour Lights", "Static Bloom", "Long Drive", "Glass Rain", "Night Bus", "Afterword"];
        return Promise.resolve({ title: "Album", children: songs.map((x, k) => ({ title: `Mock Artist - ${x}`, media_class: "track", media_content_type: "music", media_content_id: `library://track/${n * 10 + k}`, can_play: true, can_expand: false, thumbnail: null })) });
      }
      // media sources with pictures: "My media" with folders and loose photos (the photo page); pictures are drawn SVGs
      if (msg.type === "media_source/browse_media" || msg.type === "media_source/resolve_media") {
        const id = String(msg.media_content_id || ""), MS = "media-source://media_source/local", pic = (t, k) => ({ title: t.split("/").pop(), media_class: "image", media_content_type: "image/jpeg", media_content_id: `${MS}/${t}`, can_play: true, can_expand: false, thumbnail: null });
        const dir = (t, path) => ({ title: t, media_class: "directory", media_content_type: "", media_content_id: `${MS}/${path}`, can_play: false, can_expand: true, thumbnail: null });
        const tree = { ".": [dir("Holiday 2024", "Holiday 2024"), dir("Family", "Family"), ...["_A644286.jpg", "_A644572.jpg", "_A645686.jpg", "sunset_beach.jpg", "garden.png", "snow.webp", "lake.jpg", "city.jpg", "forest.jpg"].map(pic)],
          "Holiday 2024": Array.from({ length: 14 }, (_, k) => pic(`Holiday 2024/IMG_${2401 + k}.jpg`)), Family: [dir("Christmas", "Family/Christmas"), ...Array.from({ length: 6 }, (_, k) => pic(`Family/family_${k + 1}.jpg`))],
          "Family/Christmas": Array.from({ length: 5 }, (_, k) => pic(`Family/Christmas/xmas_${k + 1}.jpg`)) };
        if (msg.type === "media_source/resolve_media" && /^(lake|city|forest)\.jpg$/.test(id.slice(MS.length + 1))) return Promise.resolve({ url: "/dev/photos/" + id.slice(MS.length + 1), mime_type: "image/jpeg" });   // real JPEGs with EXIF / XMP / IPTC (dev/photos)
        if (msg.type === "media_source/resolve_media") { const name = id.slice(MS.length + 1); let h = 0; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
          const wide = h % 3 !== 0, w = wide ? 1600 : 1000, hh = wide ? 1000 : 1500;
          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${hh}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},55%,55%)"/><stop offset="1" stop-color="hsl(${(h + 70) % 360},60%,22%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${w * .7}" cy="${hh * .3}" r="${hh * .12}" fill="rgba(255,255,255,.55)"/><path d="M0 ${hh * .8} L${w * .3} ${hh * .55} L${w * .55} ${hh * .75} L${w * .8} ${hh * .5} L${w} ${hh * .7} V${hh} H0Z" fill="rgba(0,0,0,.35)"/><text x="40" y="${hh - 40}" font-family="sans-serif" font-size="48" fill="#fff">${name.replace(/&/g, "&amp;")}</text></svg>`;
          return Promise.resolve({ url: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), mime_type: "image/svg+xml" }); }
        if (id === "media-source://") return Promise.resolve({ title: "Media", media_content_id: id, can_expand: true, children: [{ title: "My media", media_class: "app", media_content_id: "media-source://media_source", can_expand: true }, { title: "Camera", media_class: "app", media_content_id: "media-source://camera", can_expand: true }] });
        if (id === "media-source://camera") return Promise.resolve({ title: "Camera", media_content_id: id, children: [] });
        const path = id === "media-source://media_source" ? "." : id.slice(MS.length + 1) || ".";
        const made = Object.keys(MOCK_UP).filter(k => k !== "." && (k.includes("/") ? k.slice(0, k.lastIndexOf("/")) : ".") === path && !(tree[path] || []).some(x => x.media_content_id === `${MS}/${k}`)).map(k => dir(k.split("/").pop(), k));
        return Promise.resolve({ title: path === "." ? "media" : path.split("/").pop(), media_content_id: id, can_expand: true, children: [...(tree[path] || []), ...made, ...(MOCK_UP[path] || []).map(x => pic(x))] });
      }
      // settings per person: localStorage "mock:user" = "u2" logs in as someone else (u1 keeps the old keys); "mock:nosys" = HA before 2025.12
      if (msg.type === "frontend/get_user_data") return Promise.resolve({ value: JSON.parse(localStorage.getItem(uk(msg.key)) || "null") });
      if (msg.type === "frontend/set_user_data") { stored(uk(msg.key), msg.value); if (msg.key === "core") hass.userData = msg.value; return Promise.resolve({}); }
      if (msg.type.endsWith("_system_data") && localStorage.getItem("mock:nosys")) return Promise.reject({ code: "unknown_command", message: "Unknown command." });
      if (msg.type === "frontend/get_system_data") return Promise.resolve({ value: JSON.parse(localStorage.getItem("mock:sys:" + msg.key) || "null") });
      if (msg.type === "frontend/set_system_data") { if (!hass.user.is_admin) return Promise.reject({ code: "unauthorized", message: "Unauthorized" }); stored("mock:sys:" + msg.key, msg.value); return Promise.resolve({}); }
      if (msg.type === "config/auth/list") return hass.user.is_admin ? Promise.resolve(MOCK_USERS.map(u => ({ ...u, is_active: true, system_generated: false }))).then(l => [...l, { id: "sys", name: "Supervisor", system_generated: true, is_active: true }]) : Promise.reject({ code: "unauthorized" });
      return Promise.resolve({ response: {} });
    },
  };
  movePlanes(states, () => onChange(hass));
  return hass;
}
