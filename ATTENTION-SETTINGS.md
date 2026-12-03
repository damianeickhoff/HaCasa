# Attention settings

Settings → Home page → Attention contains the default battery threshold and per-entity rules. Add an entity, exclude its attention alerts, or adjust a threshold when its type supports one. Save the settings normally; they persist in the existing user configuration and JSON export.

- Numeric battery sensors: threshold in percent, inclusive (value ≤ threshold). Blank uses the existing global `home.lowBattery` setting, default 20. Zero is valid. Invalid or unavailable battery values do not become zero.
- Existing unavailable-device and unavailable-automation alerts: delay in minutes since `last_changed`. Blank or zero preserves immediate alerts. A missing/invalid timestamp does not hide a potentially important alert. The existing clock refreshes delayed alerts without requiring a source-state update.
- Updates and other entity types: exclusion only; no meaningless numeric threshold is offered.

Rules live in `home.attention`, keyed by entity ID, with `excluded`, `batteryBelow`, and `unavailableMinutes` fields. Resetting an entity removes its rule. Existing installations without rules retain their current behavior. Exclusions affect attention alerts only, not the underlying entities, air-quality cards, room battery tickers or update installation lists. HA persistent notifications remain independently dismissible.

The attention card, built-in attention pill, popup and attention ticker share the same home model. Rules do not create new attention categories: ordinary unavailable sensors are not automatically added, and numeric thresholds are not invented for non-battery sensors.

Validation: `npm test`, `npm run i18n:check`, `npm run test:browser`. Automated browser fixtures exercise the built UI with synthetic data; they are not a live Home Assistant installation. No generated release bundle is committed.
