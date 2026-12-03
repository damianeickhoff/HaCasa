# Native header readings

In Settings → Home page → Header, add extra sensor readings beside temperature and humidity. Room header readings are configured in the room editor. These are inline values, not status pills.

Air-quality readings use exactly the air-card rating thresholds and appear only when Moderate or Poor. Humidity handles both low and high readings. Manual threshold overrides do not change automatic air-quality visibility. Other numeric sensors support optional lower and upper bounds in their native unit; equality does not cross a boundary. Missing or invalid values are hidden.

Uses Coasting24’s native header implementation (87ecb80), without legacy header-pill migration or custom pill value/threshold controls. Ordinary upstream status pills are unchanged. Existing element names and saved-settings keys are unchanged.

Validation: `npm ci`, `npm test`, `npm run i18n:check`, `npx playwright install chromium`, `npm run test:browser`. Browser tests cover settings, persistence, pill independence, panel locale, live updates and responsive layout using synthetic data.
