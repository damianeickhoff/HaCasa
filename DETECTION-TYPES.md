# Detection types

The home banner and each room's banner and rotating motion status support motion, presence, people, vehicles and animals. These are configurable presentation categories, not a camera integration or a new object-recognition service.

## Settings

- Settings → Notifications → Detection types: choose global categories and correct individual binary-sensor types when needed.
- Hold a room title → Detection types: override categories for that room. Empty means show none; Restore defaults returns to the global choice.
- The existing banner-sensor selection remains an additional filter. Individual ticker exclusions apply only to the status line, not the banner. Disabling the motion ticker still disables all its detection-type entries.

Existing installations default to all categories. Simultaneous types remain visible; multiple sensors reporting the same type do not duplicate that type. Unavailable, unknown and missing states never announce a detection. An inactive ticker's time is the last binary-state change, not reconstructed camera event history. Only `binary_sensor` on/off signals are consumed, not numeric counts, camera streams, images or events.

## Recognition and UniFi Protect

Generic recognition uses static metadata and bounded words in sensor names. Manual assignment remains available for other naming conventions. Existing explicit door/window/card-kind assignments retain priority. Diagnostic/configuration sensors are excluded.

UniFi Protect uses registry platform `unifiprotect` and the actual `person_detected`, `vehicle_detected`, `animal_detected` and `object_detected` translation keys. Renamed sensors are therefore supported. The `detections_person`/`detections_vehicle`/`detections_animal` feature-enabled indicators are not detection events and must never trigger the banner. Unsupported Protect audio/configuration signals are not guessed from their names.

The camera/integration must expose enabled detection binary sensors, and the camera device or sensor must be assigned to the correct Home Assistant area. Only capabilities exposed by that particular camera and HA integration are available; HaCasa does not enable AI capabilities or manufacture missing detections. No brand-specific API, credentials or hardcoded camera IDs are introduced.

Schema reference: [Home Assistant UniFi Protect binary sensors](https://github.com/home-assistant/core/blob/dev/homeassistant/components/unifiprotect/binary_sensor.py).

Configuration: `home.detectionTypes`, `home.detectionKinds` (entity ID → category), and `pages.<area_id>.detectionTypes`. Settings persist and export through the existing configuration mechanism. This implementation is designed for an independent original-HaCasa PR.

Run `npm test`, `npm run i18n:check`, and `npm run test:browser`. Tests use synthetic registry/state fixtures, not a live UniFi Protect installation or a real G5 Turret.
