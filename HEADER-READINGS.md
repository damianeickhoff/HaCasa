# Native header readings

In Settings → Home page → Header, add extra sensor readings beside temperature and humidity. Room header readings are configured in the room editor. These are inline values, not status pills.

Air-quality readings use exactly the air-card rating thresholds and appear only when Moderate or Poor. Humidity handles both low and high readings. Manual threshold overrides do not change automatic air-quality visibility. Other numeric sensors support optional lower and upper bounds in their native unit; equality does not cross a boundary. Missing or invalid values are hidden.

Simple legacy header pills migrate once into native settings; advanced templates and conditions remain intact. Existing element names and saved-settings keys are unchanged.

Validation: `npm ci`, `npm test`, `npm run i18n:check`, `npx playwright install chromium`, `npm run test:browser`. Browser tests cover settings, persistence, migration, live updates and responsive layout using synthetic data.
