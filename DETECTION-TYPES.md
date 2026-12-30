# Detection types

The home banner, room banner and room notification line can show motion, presence, people, vehicles and animals.

## Settings

- Settings → Notifications → Detection types: enable separate detection types, choose categories and optionally override the detected type of an individual motion sensor. Unclassified binary sensors only appear in the separate manual-add picker.
- Room settings → Notification line: override the global selection. Restore defaults inherits the global preference. An empty selection hides all detection categories; turning the option off restores the original motion presentation.
- The existing banner-sensor selection controls which sensors trigger the banner. Sensors excluded from the banner can still contribute their most recent change to the notification line. The line's own sensor exclusions and motion toggle remain available.

The feature is off by default. Existing configurations retain their original motion banners, cards and Follow motion behavior. Multiple sensors reporting the same type are grouped together. Unavailable and unknown states do not produce detections.

## Recognition

Automatic classification is limited to motion, occupancy and presence sensors and known UniFi Protect detection metadata. Names can refine the type of an existing motion/presence sensor. Users can manually assign a detection type to other eligible binary sensors. Diagnostic, configuration, hidden and disabled entities are excluded.

The UniFi Protect keys `person_detected`, `vehicle_detected`, `animal_detected` and `object_detected` support renamed entities. Capability and enabled-state indicators are not detection signals.

The integration must expose detection binary sensors, and those sensors or their devices must be assigned to the appropriate Home Assistant area. The new presentation categories do not add motion cards or change Follow motion.

Configuration: `home.detectionTypes`, `home.detectionKinds` (entity ID to category), and `pages.<area_id>.detectionTypes`. A detectionTypes array opts in; false restores the legacy behavior; an unset room preference inherits the global selection.

Run `node --test dev/detections.test.mjs`, `npm run i18n:check`, `npm run tokens:check` and `npm run build` to validate changes.
