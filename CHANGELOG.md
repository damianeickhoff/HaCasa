# Changelog

## Unreleased

- **New cards are only added when you tap Add.** That goes for every kind of card, the built-in HaCasa cards and the action card included. Back or the X leaves the page as it was. Editing a card you already have still says Save.
- **The top-right buttons can be changed in edit mode.** Tap one of them while editing a page and you get the same options as in Settings, including the order they sit in.
- The + for adding a pill below the greeting only shows in edit mode.
- **Adding a card goes straight to its editor.** Pick a kind (now with a search box that also finds your devices), pick the device, and you land in the full card settings with a live preview. Where the card goes sits at the top. Nothing lands on the page until you tap Add, so closing halfway leaves no half-made card. Groups and graphs open the full editor right away.
- **Pills only react to a tap on the pill.** Tapping the text or the empty space of a settings row no longer picks its first option.
- The button bar at the bottom of the card popups blurs what scrolls behind it, so the buttons stay readable.
- **Your own top bar.** Under Settings → Appearance → Top bar you can hide the people and alarm pills, pick who the people pill counts and which alarm it shows, and add two new ones: Home Assistant's notifications, in a dropdown where you can also dismiss them, and Assist, a chat with Home Assistant's own assistant (the preferred one, or the one you pick).
- **A tidier settings page.** Fourteen tabs became seven categories (Appearance, Rooms and pages, Home page, Devices and behaviour, Connections, Cards, Backup and about), each with small groups instead of one long form, and a search box that finds any setting. On a phone you tap into a category and back.
- **Card settings live on the card.** Weather sources (warnings, UV, air quality, pollen), the thermostat, the alarm, scenes, birthdays and the photo filters are now set in that card's own settings (⋯ → Card settings, or tap it in edit mode). Your existing choices carry over. The home page header readings stay in the page settings.

## 3.2.0-beta.9 (beta)

- **Weather warnings and pollen.** An official warning (KNMI through NL Weather, or DWD) leads the line under the greeting and sits at the top of the weather popup. The popup also shows pollen (DWD Pollenflug, Kleenex Pollenradar), UV and outdoor air quality when you have them. From coasting24's fork; Kleenex and KNMI thanks to MartijnThomas.
- **A home page that follows the situation.** Turn on *Home page follows the situation* under Settings → Home page: mornings put the weather, agenda and waste first, evenings the covers, lights and scenes, nights *All shut?* and security, and when nobody is home security and energy. At night the photo dims and only a few cards stay. New cards: *All shut?*, *All covers* and *Lights*. From coasting24's fork.
- **Header readings (#268).** Air quality, or any sensor outside limits you set, next to the temperature in a page's header. Thanks MartijnThomas!
- **Covers** get up, stop and down buttons, together with the slider for covers that report a position, and show in rooms by default. From coasting24's fork.
- **Group cards** scroll to every member, have tile sizes S, M and L, and use the icons you picked for the members. From coasting24's fork.
- **Unreachable devices** are one line per device (a TV's dozen sensors no longer fill the list), and on the System page you can hide one. From coasting24's fork.
- **Waste pickups no longer show twice** in the line under the greeting: waste calendars are left out of the agenda line, and you can choose which calendars it uses. From coasting24's fork.

## 3.2.0-beta.8 (beta)

- **Media library (#286).** Recently added movies and series from Plex, Jellyfin or Emby as a home card and a page of its own, with filters, search and playing on your devices. Settings → Media. Thanks coasting24!
- **Music (#287).** Your Music Assistant library as a home card and a page: what's playing, the queue, albums, playlists, artists, radio and podcasts, and grouping speakers. Thanks coasting24!
- **Photos (#288).** Pictures from Home Assistant's media sources (the media folder, Immich, Synology, Google Photos) as a home card, a page with folders and filters, and a slideshow that can also fill the idle screen. Thanks coasting24!
- **Photos that change.** Under *Background* in the page settings a page photo can now be one photo, change by time of day, or come alive with a lights-on photo and effects tied to your devices (#257). Thanks coasting24 for the lights and effects!

## 3.2.0-beta.7 (beta)

- **Birthday card (#282).** Pick your birthday calendars under Settings → Calendar & waste → *Birthdays* and how many days ahead to look (30 by default). The card shows the next birthday and the two after it, and only appears when there is one coming up. Thanks MartijnThomas!
- **Theme without card-mod (#236, #154).** The photo is one variable, `hacasa-photo`, and the theme works without card-mod: the photo then sits behind your dashboards and the cards are a darker glass. With card-mod it looks the same as before. Thanks justin3636!

## 3.2.0-beta.6 (beta)

Most of this came from MartijnThomas and coasting24, who sent a big batch of pull requests this week. Thanks both!

- **Attention rules per entity (#265).** Under Settings → Home page → *Attention*: leave an entity out of Attention, give one battery its own limit, or only report a device as unavailable after a number of minutes. The battery limit moved here too. Thanks MartijnThomas!
- **Actions card (#274).** A card with your own buttons: each has a name, an icon, an entity and an action (or the default one: toggle a light or switch, start a script, run an automation). A live preview shows it while you set it up. Thanks MartijnThomas!
- **Thermostat card and popup (#271).** One row of mode buttons on the card (choose which under *Visible modes*), also on phones, and the popup gets fan speed and vertical and horizontal swing when the device has them. *Room temperature* shows a separate sensor instead of the thermostat's own reading. Thanks MartijnThomas!
- **Colour temperature for light groups (#281).** The group popup switches between brightness and colour temperature, together or per lamp. Thanks MartijnThomas!
- **Sensors page: choose what shows (#272).** *Choose* hides sensors right on the page, and *Edit sensors* in the More menu adds sensors that aren't in a room. Thanks MartijnThomas!
- **Calendar (#278):** events a week or more away show a short date ("2 Jan"), and the calendar popup uses the colours you gave your calendars in Home Assistant. Thanks MartijnThomas!
- **Hide temperature or humidity in a header (#279)** with *None* in the page settings. Thanks MartijnThomas!
- **Performance mode (#275).** For a slow wall tablet: the cards get a blurred picture of the photo instead of a live blur, and the photo stands still. Settings → General → *Performance mode*, off by default. Thanks coasting24!
- **Value cards stay after saving (#283).** A sensor that already belonged to the room in Home Assistant was saved, but its card never showed up, not even under hidden cards.
- **Only your chosen calendars show (#269).** When the panel opened, events from every calendar were loaded before your settings arrived, and stayed for up to 10 minutes. The calendar now waits for your settings and reloads right away when the selection changes.
- **Household card on phones (#280)** shows who is away again, and the count fits.
- **Graph card icon (#270):** a sensor in % (CPU load, battery …) no longer gets the humidity drop. It uses the sensor's own icon, and you can still pick one in the card settings.
- **Room photos switch smoothly (#276):** a big photo no longer paints in line by line; the old one stays until the new one is ready. The System page skips "Invalid Date" uptimes and text sensors as network values, and rounds its numbers. Thanks coasting24!
- **Phones (#273):** brightness steps in a light group tile and long media titles no longer run into the controls. Thanks MartijnThomas!

## 3.2.0-beta.5 (beta)

Most of this came from justin3636 and olliemaller, who went through the open issues and the rest of the audit in #198. Thanks both!

- **Home Assistant 2026.11 Marketplace (#251).** The install steps now use the Marketplace that replaced HACS, with a My Home Assistant button. The HACS steps stay for older versions.
- **Dashboard card with kiosk-mode fills the screen (#222, #223)**, no black bar at the bottom any more.
- **Dashboard card on a phone scrolls again (#240).**
- **Weather in °F, inches and inHg (#239).** "Feels like" said 126° at 74°F, rain was labelled mm and pressure lost its decimals.
- **Card settings only offer what the card does (#242).** Tap and hold now work on media, thermostat and appliance cards, sensor cards get tap, hold, action buttons and templates, and fans show their action buttons.
- **Card settings preview (#244, #241):** templates show before you save, cards from another page get a preview, and on a phone the preview stays in view while you scroll.
- **Card defaults have a Sensors tile (#243).**
- **The ticker title on a phone** is only shortened when the line is really full.
- **Saving settings stores only what you changed (#198).** The YAML config of a dashboard card applies again after you saved once, and new defaults in later versions reach you.
- **A calmer, cooler panel (#198):** it no longer redraws everything every 4 seconds for the ticker, rebuilds its room list only when something changes, thins out long power histories, and builds entity lists once instead of on every keystroke.
- **Start page button** knows when an admin made HaCasa the start page for everyone (#151).
- A failed action no longer logs an extra error in the console, and a failed shopping-list item comes back in the input.
- **Floating media player on phones (#168, #238).** A "now playing" bar above the bottom bar with the cover, title, play/pause, next and a volume button (it swaps the title for a volume slider). Tap it for a sheet with a seek bar, shuffle, previous, next, mute and the volume; swipe it down to hide it until the next track. With *Keep the last track* it stays with the last title and cover after the music stops, also after a reload, and play starts it again. Settings → Home page → *Floating media player* (off until you switch it on). Thanks justin3636!
- **Edit a status pill right where it is.** Hold a pill (admins), or tap it while you edit the page, and its settings open, without going through the page settings. The **+** after the last pill adds a new one.
- **Template texts show in the card settings preview while you type**, not only after you leave the field.
- **Search results are frosted glass again**: the page behind them is blurred instead of showing straight through.
- **The thermostat slider's knob sits inside the bar**, with a little room above it, instead of sticking out of it.
- **Plug timers keep running when you close the panel (#150, #237).** A plug with its own countdown (many Tuya and Zigbee plugs) uses that. Otherwise an admin can add one script under Settings → General → *Plug timers*, and the timer runs in Home Assistant. Thanks justin3636!
- **HaCasa brings its own font (#145, #235).** Hanken Grotesk is built in, so nothing is loaded from Google any more, and it works offline. Settings → General → *Font* can switch to the system font.
- **The dashboard card fits sections and masonry views (#148, #233).** In a sections view it fills its grid cell (resizable), in a masonry view it gets a fixed height and a hint to switch to a panel view, and the dashboard editor explains where the settings are.
- **A status pill can stand for a group (#207)**, thanks to coasting24. Set its tap to *List*, pick domains, states, an area, a label or exact entities, and the pill shows the count ("2 open") and hides itself when nothing matches. A tap lists the matches, with an optional button for all of them, like *Close all*.
- **US streaming apps on the media card (#211)**, thanks to justin3636: Hulu, YouTube TV, Paramount+, Peacock, Tubi, Pluto TV, ESPN and Sling TV show their name and colour instead of a package name like "Livingroomplus".
- **A room called "Energie" or "Cameras" opens again (#147).** The built-in pages moved to their own address (`/hacasa/-/energy`, `/-/settings` …), so a room can have any name. Old links keep working.
- **WashData appliances (#192)**, thanks to coasting24. A washer, dryer or dishwasher that [WashData](https://github.com/3dg1luk43/ha_washdata) learns from a smart plug now gets an appliance card: the learned program, progress (also as a thin bar along the bottom), when it's done and *Maintenance due*. Its popup has the phase, the expected use of this run, the due maintenance and WashData's own Pause, Resume, Unloaded and End cycle buttons.

## 3.2.0-beta.4 (beta)

- **Pick a source right from the media card (#200)**, thanks to MWCrum for the idea. Players with sources that can't be switched off, like Sonos, get a source button next to the transport buttons, and their popup shows the sources (also while music plays) without a power button that did nothing. The card settings (⋯) have *Source button*: automatic, on or off.
- **Show a card only on your phone, or only on a tablet and computer (#204)**, thanks to MartijnThomas. Every card has *Show on* in its settings (⋯). Handy for the weather card on a phone, next to the weather block on a bigger screen.
- **Choose what the room line shows (#202)**, thanks to MartijnThomas. In the page settings of a room you can now switch off *Motion* (it couldn't be switched off before), tap single sensors to leave them out, and pick *When*: always, only when someone is home, or only when nobody is home. *When* works on the home page too.

## 3.2.0-beta.3 (beta)

- **HaCasa speaks Simplified Chinese (#197)**, thanks to waphbs. **Polish** is complete again (#201), thanks to pyziak156.

Bug fixes from the code audit in #198 by waphbs, most of them sent in as pull requests by justin3636 and olliemaller. Thanks all three!

- **Waste pickups a day early west of UTC (#212).** In the Americas a pickup for today counted as yesterday, and tomorrow as today.
- **Agenda: running events no longer say "Tomorrow" (#213, #205).** An event that started on an earlier day and is still going (a holiday that spans days, or something from 22:00 last night until 11:00) now shows as today, with "until 11:00" for a timed one. Days are counted by calendar date, so the day a clock changes no longer shifts events either.
- **Calendar week view on the weeks the clock changes.** Days are counted by date there too, so early events no longer slip into the next column twice a year.
- **Garden card counts down to the next watering (#214).** It always said "Next now".
- **Lists sort in your own language (#215)**, not in Dutch: search results, automations, areas and a few more.
- **The panel no longer redraws every second after closing a media popup or leaving a room with a timer (#216).** That cost battery on wall tablets.
- **Dragging the card row with the mouse stops properly (#217)** when the window loses focus mid-drag. Before, the row kept following the mouse.
- **Edit mode: a card whose entity is gone can be dragged again (#218).**
- **Light cards no longer say "0 min on" after a failed history read (#219)**, for example while Home Assistant restarts. They try again after a minute.
- **Popups of a device that is gone say "Unavailable" (#220)** instead of flashing open and closing.
- **Reset in the card settings asks first**, so a misclick no longer wipes a card's name, icon and actions.
- **Cameras scrolled out of view stop downloading snapshots** until they are back on screen.
- **A room photo that failed to load once comes back** after 10 minutes, instead of staying gone until a new tab. Handy after a Home Assistant restart.
- Smaller fixes: the highlight while dragging rooms in the settings, and two rare errors in edit mode.

## 3.2.0-beta.2 (beta)

- **Phone menu at the top: the sidebar holds everything.** With the phone menu at the top there is no bottom bar, so *More* was missing from the sidebar. The sidebar now has the HaCasa logo on top, then your rooms or floors, your modes, every page from *More* (and your own links, Home Assistant, profile and settings), and the version at the bottom. With the menu at the bottom nothing changes.
- **The X closes the sidebar again.** Tapping the X of the open sidebar opened it straight away again.

## 3.2.0-beta.1 (beta)

- **12-hour times (#181, #179)**, thanks to jimmy-ungerman. HaCasa now follows the time format in your Home Assistant profile, so English shows "Rain from 2:00 pm" when Home Assistant does. Settings → Appearance → *Time format* lets you pick 12-hour or 24-hour yourself.
- **Room bar on narrower screens (#195).** Rooms that don't fit in the bar (a laptop with the Home Assistant sidebar open, or display scaling) now go under a *+N* pill with a dropdown, instead of disappearing off the end of the bar. *More* and search always stay visible, and the open room always stays in the bar. Thanks heikoa74 for the report.
- **Cards a bit smaller on a desktop**, so five fit side by side and the row lines up with the weather block on the home page. On a 1080p screen that is about 12% smaller than before. Everything on a card (text, icons, buttons) now scales with the card, so a smaller or bigger card keeps the same look instead of getting cramped or empty; cards never go below 90%.
- **Card shadows are no longer cut off** in a hard line just below the cards (#187), thanks to coasting24.
- **Two rows of cards.** Settings → Appearance → *Card rows*: on a desktop screen, when the cards don't fit in one row, the top row is filled and the rest goes below; with more than two rows' worth both rows scroll sideways together. When they fit, it stays one row. In two rows the cards always run exactly from the room title to the end of the weather block: their size adjusts a little to make that fit (5 per row on a 1080p screen, 6 on a very wide one, 4 on a narrow one). On lower screens the cards and the room title get smaller to make it fit; on a screen too low for that (under about 850px) it stays one row.
- **Sharp room photos from Home Assistant (#194)**, thanks to coasting24. A photo set on the area in Home Assistant was shown as its 512px preview, which looked blurry on a big screen; the background now uses the original upload. It keeps the same address, so a wall tablet does not download it again every hour.
- **French and Polish**, thanks to Darkdragon14 (#190) and natanmajcherek (#193). **German** is complete again (#185), thanks to coasting24.
- **Hide people from the Household card.** In the card settings (⋯) you can tap people to hide them, for example a guest account. They also leave the count at the top.
- **Pick the room temperature and humidity sensor.** Page settings of a room now have *Temperature* and *Humidity*. Handy when the room picked up the wrong sensor, like the one in a 3D printer. Leave it on automatic to keep using the room sensors. The Home page settings have the same two fields (the same setting as in Settings → Home page).
- **The Household card is no longer narrower than the other cards** on a phone or tablet. It picked up a style meant for the who's-home button at the top.
- **Security page (#179).** The camera page under *More* is now a security page: the alarm with its modes, the cameras, doors & windows, locks and motion sensors on one page. On a desktop the alarm sits big at the top with large mode buttons and the lists run down the right side. Doors, windows and motion sensors open HaCasa's own popup with their last 24 hours, locks open the lock popup. Every door, window and motion sensor has a small bar with how often it opened or saw motion in the last 24 hours. *Choose* lets you tap cameras and sensors to leave them off; while choosing, each one says Visible or Hidden. The security popup links to it, and old links to the camera page still work.
- **Rooms with a name in Chinese (or any script without Latin letters) can be opened again (#196)**, thanks to rayw8108-git. Their address was empty, so the tab led back to the home page. Also fixed the `_unsubNotif is not a function` error in the console.
- **More pages and Settings no longer scroll under the top bar** on a phone or tablet. They scroll in their own area just below it, and the content fades out at that edge (on a desktop too).
- **Reordering cards without dragging (#195).** In edit mode every card has ‹ › buttons to move it one place. On an iPad, holding a card to drag it no longer opens the iPadOS menu.
- **Measure only for plugs (#191)**, thanks to coasting24 for the idea and the groundwork. A switch or plug card has a *Measure only* option in its settings (⋯): the card never switches and its popup has no switch button. For the fridge, the freezer or the server.
- **Confirm before switching.** Every card that switches on a tap (switches, plugs, lights, fans, locks) has a *Confirm first* option in its settings (⋯), with a question of your own. Meant for the things you do not want to switch by accident.
- **Template cards can ask first (#184).** A template card that toggles an entity or runs an action has a *Confirm first* option, with a question of your own ("Did you really water the plants?").
- **Camera popup plays through Home Assistant's own player (#189).** A camera that streams (HLS or WebRTC) now opens in the same player as Home Assistant's details dialog, with sound controls. Cameras without a stream keep the MJPEG view, and when that fails to load the popup tries Home Assistant's player too.
- **"Nobody home" while everyone was home (#180).** A person in a zone of their own called *Home* has the state `Home` instead of `home`. Their row in *Who is home* said Home, but the count, the presence pill and the Household card did not count them. They count now.

## 3.1.0

Everything from the six betas below, plus these changes since beta.6:

- **Coming from 3.0? Your cards stay.** 3.1 shows fewer cards by itself (see beta.4 below), but when you update from 3.0, every card your pages showed is kept: the thermostat, waste, scenes and energy on the home view, and covers, thermostats, media players, scenes, cameras, locks, doors and windows in the rooms. Rooms that only had those stay in the navigation too. They act like cards you added yourself, so edit mode removes one with the bin. This happens once; playing media and busy appliances on the home view now come through *Add card*.
- **HaCasa has a Discord server.** A few of you asked for a place to chat, so here it is: https://discord.gg/2Xgtqm8Xmw. Come by for quick questions, to share your setup, or to test betas. Bugs still go to GitHub issues.
- **HaCasa speaks Spanish (#176)**, thanks to AdriBM. Texts added since their translation still show in English for now.
- **A media player you add to a room by hand gets its own card.** HaCasa folds players on the same device into one card (a TV that shows up through Cast, Android TV and its own integration). That also folded the Music Assistant player into the Apple TV it plays on, so adding it did nothing. A player you add yourself now always keeps its own card.
- **Template cards placed through Add card showed "Template error" (#167)**, even with the right entity filled in. The card was saved once without its fields first, and the error from that first render came in late and stayed. It now saves in one go, late answers from an earlier render are ignored, and a warning from Home Assistant no longer counts as an error. Placing a template only asks for the entity when the template uses `$entity`; the other fields are optional and keep the template's own text when left empty. Hover a card that still says *Template error* to see Home Assistant's message.
- A template card from an old `config.json` without an id no longer disappears when it moves to the template library.
- **Energy page:** *Biggest consumers now* listed the solar panels and the home battery set under Settings → Energy as consumers, and devices drawing 0 W. It shows only what is using power now, like the energy popup.
- Phones: a long notification line (like the update notice in Spanish) was cut off at the top. The title stays on one line and the text wraps to two lines at most.

## 3.1.0-beta.6 (beta)

- **The Sensors page stayed empty** since 3.1.0-beta.4: its rows used a value that no longer existed and the page stopped rendering. It shows all sensors again.
- **Album art from Music Assistant did not show (#174).** Music Assistant hands out its artwork as a plain http address on your network, which the browser blocks on an https dashboard or away from home. The media card and popup now load the artwork through Home Assistant, like the HA media card does.

## 3.1.0-beta.5 (beta)

- **The weather card is the sky now.** Its glass shows the weather as a moving scene: a soft sun or moon glow in the corner, clouds drifting past, rain at three depths with drops on the glass, soft snow, hail, fog banks, wind, and thunderstorms with forked lightning from different places that lights up the clouds. On the card: the temperature with "feels like" behind it, today's high / low and expected precipitation in the corner, and tomorrow as one sentence ("Tomorrow partly cloudy, 16° and a 20% chance of rain"). With *Animations* off the sky is a still picture.
- **Animated weather icons** for everything that shows other weather than now: the hours and the week in the weather popup and the weather next to the greeting.
- **Weather popup:** the header is the same sky as the card and fades into the popup.
- **Weather next to the greeting:** the icon sits next to the temperature, and the four hour tiles are one glass bar with five hours and tomorrow.

- **Settings could be lost after a bad connection (#172).** When Home Assistant could not be reached at the moment the panel opened (a tablet waking up, HA restarting), the panel treated that as "no settings yet" and showed the setup wizard, and finishing or skipping it replaced the real settings. Now the panel keeps trying until the settings are loaded, refuses to save before that, and the wizard adds to settings that already exist instead of replacing them.
- **Graph card settings froze the panel** when the period was changed: the card on the page and its live preview kept reloading each other's history. History is now cached per period.
- Card picker: the English descriptions of the Security, Household, List, Timers, Car, Solar, Garden and Air quality cards were still in Dutch.
- Phones: the four brightness steps on a light card now fit next to the slider (the last one was cut off), the top bar's pills end at the right edge like the logo does on the left, and the media card's progress line no longer touches the buttons.
- README and docs home page open with a new header image; the demo video sits in a collapsed section under it.

## 3.1.0-beta.4 (beta)

- **Fewer cards by default.** The home view starts with Attention (now always there, "all is well" when nothing needs it), Weather, Household, and Security and Agenda when an alarm, a lock or a calendar exists. A room shows its lights, plugs and motion sensors that are reachable. Everything else (thermostat, media players, waste, scenes, energy, list, timers, car, solar, garden; in a room: covers, fans, locks, doors and windows, cameras, scenes, light scenes, air quality …) is added through edit mode → *Add card*, where the room's own entities are listed first, and removed again with the bin instead of hidden. Groups, graphs and template cards you made stay where they are. A room without a reachable light, plug or motion sensor and without anything you added is left out of the navigation (Settings → Rooms still lists every room by hand). Cards that showed up by themselves before are not carried over: add them back once. The *Media* and *Weather card* switches under Settings → Home page are gone with it.
- **Agenda popup is a calendar now:** a week grid with a colour per calendar, an all-day row, a now-line and a column with what is on now and next; *Day* and *List* views (the list is the default on phones), ‹ today › to page through, calendars to hide, and a tap on an event for its time, location and description. The panel fetches six weeks of events for it.
- **The alarm pill opens the Security popup** now (arm or disarm with the keypad, what is open, locks, cameras), so there is one popup for it.
- **Seven new cards:** *Security* (alarm, open doors and windows, locks, cameras: one card, one popup to arm, lock and look), *Household* (who is home, with pictures; with the Proximity integration or a travel-time sensor named after the person it says "on the way · 12 km · 14 min"), *List* (a to-do or shopping list with tick boxes, an add field and *Clear completed*), *Timers* (timer helpers counting down, +5 / +15 / +60), *Car* (charge ring, range, charging power, done at, start / stop), *Solar* (power now, today's yield, home battery, your own share) and *Garden* (watering zones as buttons, next run, rain today). Security, Household, List and Timers appear by themselves when the entities exist (hide them in edit mode like any card). Car and Garden come through *Add card* and are set up in their own card settings; Solar takes its sensors under **Settings → Energy**.
- **Air quality card per room:** a room with a CO₂, VOC, fine dust, AQI, NO₂ or ozone sensor gets a card with up to four readings rated good / so-so / poor, a one-line advice and the humidity.
- **Lights popup:** every lamp that is on, per room, with a brightness slider on its row (*Hide sliders* turns that off), on / off per room, and a hint for a lamp that has been on for a while in a room where nothing moved.
- **Weather popup:** rain for the next two hours as a graph (Buienradar's minute forecast when present, else the hourly forecast) with a line like "rain from 16:20, about 25 min", eight hours, the week as a temperature bar per day and the details as tiles.
- **Energy popup:** a flow block (solar → house, grid in or out, battery charging or discharging, your own share) when a solar sensor is set under Settings → Energy, today per hour with the solar share in yellow, and the biggest consumers right now with a switch for the plugs among them and a note when nobody is in that room.
- **Media popup:** every player in the house with a volume slider each, grouping (join to the player you opened, *Everywhere*, *Ungroup*) where the integration supports it, a seek bar and *Stop all*.

- **Motion:** pop-ups, menus and toasts now leave the screen with a short animation instead of vanishing; switching pages or rooms crossfades the old view into the new one; a card that turns on gets an icon pop and a light sweep, and cards and their buttons press down under your finger; numbers (power, temperatures, setpoints) count to their new value; the phone bar's active tab grows and shows its label with a transition, page filters have a sliding highlight; thermostats that are heating or cooling get a soft breathing glow, running fans spin, the weather icon drifts and the hourly forecast tiles stagger in; history and forecast pop-ups show a shimmer while loading and sparklines draw themselves. Saving settings now confirms with a toast as well. Everything respects the system *reduce motion* setting, and **Settings → General → Animations** switches it all off for a slow wall tablet.
- **Groups come in two kinds now:** a *light group* or a *plug group* (switches, plugs, fans). A light group gets the light card's bottom line: *brightness steps* or *colours* under **Bottom** in its card settings, aimed at every light in the group at once. Groups also take tap / hold behaviour and action buttons like other cards (an action without an `entity_id` targets all members). Existing groups keep working: one with only lights counts as a light group, anything else as a plug group.
- **Group popup:** a light group with dimmable lights gets a brightness slider, *together* (one slider for all) or *per light* (one under every light). Holding a member opens that light, fan or switch in its own popup, with an arrow back to the group.
- **New group style *counter*:** how many members are on as a big number, with a progress line and the names of the lit members underneath.
- **Group and graph settings preview:** the live preview in the card settings now follows the name, icon, kind, style and members (or sensor and period) as you change them; it used to show the saved version until you pressed Save.
- **Status pills are yours now:** the pills under the notification line (lights, doors & windows, notices) can be hidden, edited, dragged into a new order and joined by your own. Open the page settings (hold the title, or Settings → Pages) and look for *Status pills*. A pill of your own has an icon, a text (plain or Jinja; empty shows the entity's state), an optional entity, what a tap does (Home Assistant dialog, toggle, go to a page, nothing) and when it lights up. Every pill, built-in ones included, can be shown on a condition: a simple comparison on an entity or a Jinja template, the same as cards. Room pages can have pills too. A live preview shows the row while you edit.
- **Card defaults redone:** the tab shows a preview of one of your own cards per kind (lights, switches, plugs, sensors, thermostats …). Tap one to set its defaults, with the preview updating as you choose.
- **Drag to reorder** in the page settings card list and in Settings → Rooms; the arrows still work.
- **Edit mode tidied up:** a hidden card now leaves the row instead of staying in it dimmed. Two buttons above the row, only while editing: *Hidden cards* (with a count) opens the cards hidden on that page with a small preview each, to show them again one by one or all at once, and *Add card* opens the card picker, so you no longer scroll to the end of the row for it. Hiding a card uses an eye with a line through it instead of the ×. Cards hidden by a condition stay in the row, dimmed, so their settings are still reachable.
- **Icon picker:** every icon field (card settings, status pills, quick actions, modes, More menu, template cards, groups, light scenes, notification lines, action buttons) now has a button with the current icon. It opens a search over all Material Design Icons that Home Assistant ships, with the most used home icons shown first. Search works on names, aliases and categories, and common Dutch and German words (deur, Tür, verwarming, Lampe …) find the English-named icons. Typing `mdi:…` yourself still works.
- **Your icon wins:** an icon you pick now shows exactly as picked. Before, MDI icons with a word like *lightbulb*, *door* or *home* in their name were swapped for HaCasa's own drawing of a lamp, door or house, so `mdi:lightbulb-group` showed up as a table lamp. HaCasa's own icons can be picked too (`hacasa:<name>`), and the picker shows them in a section of their own next to Material Design Icons, with an *All / HaCasa / MDI* filter. The icon button now sits after the text field.
- **53 new HaCasa icons** in the panel's thin-line style: bulb, bulb group, ceiling light, floor lamp, LED strip, spot, wall light, bed, sofa, bath, shower, toilet, desk, kitchen, stairs, garage, gate, blinds, curtain, open window, doorbell, key, shield, bell, alarm clock, air conditioner, air purifier, snowflake, speaker, play, headphones, book, movie, palette, fridge, kettle, vacuum, printer, router, phone, laptop, car, EV charger, bike, plant, tree, person, people, paw, star, heart, info and check.
- **Dismissing a notification** in the Attention popup (*Close*) now removes it straight away; it used to stay in the list until the page was reloaded.
- **Panel settings is now HaCasa settings.**
- **⋯ on every card's popup:** groups, light scenes, agenda, waste, energy and attention popups now have the options button too, with *Card settings* (for a group: name, members and condition) and *Hide on this page*. *Open in Home Assistant* only shows when there is an entity behind the card. The home thermostat can now be hidden from its menu as well.
- The on/off chips for the notification line in the page settings had a dimmed grey look; they now match every other pill.
- Unavailable lights, fans and covers no longer show their slider.
- Saving the page settings popup no longer drops cards that were added to the page by hand.

## 3.1.0-beta.3 (beta)

- **Home view on phones with quick actions** (#169): the greeting, notification line and pills were pushed up under the top bar, leaving a gap above the cards. A desktop-only rule for the quick-action row was leaking into the phone layout; it is now limited to desktop widths.

## 3.1.0-beta.2 (beta)

- **Non-admin users** (#144): template cards say *only for administrators* instead of showing an error, the System page says why host and core figures are missing, the Template cards settings carry the same note, and *install* on an update opens Home Assistant's dialog instead of failing silently.
- **Room cap gone** (#146): automatic room mode no longer stops at nine rooms. **Settings → Rooms → Maximum** sets a limit if you want one.
- **Room photo lookup** (#149): paths that gave a 404 are remembered for the session, so a reload no longer retries every extension for every room.
- **Plurals** (#152): "1 sensor", "1 battery low", "1 update" instead of "1 sensors".
- **Popups** (#153): a popup whose entity disappears while it renders closes instead of breaking the panel.
- Dead code for the old Lights / Doors home cards removed (#155).

## 3.1.0-beta.1 (beta)

- **Edit mode:** administrators pick **More → Edit room** (or *Edit home view*), or hold the page title. The strip then shows every card of the page: drag a card by its grip to reorder, × hides it, hidden cards stay in the row dimmed with an eye to bring them back, a tap opens the card settings, and an **Add card** tile sits at the end. *Done* in the bar at the bottom (the bottom nav on phones) leaves edit mode. This replaces the up/down list in Page settings for ordering.
- **Template cards as a library:** a template card now lives in **Settings → Template cards** as a reusable definition. The entity is chosen when you place it (`$entity` in the templates), and the template marks which fields (text, label, condition) are **filled in when placing**. Place the same template as often as you like through edit mode → Add card → Template; each copy keeps its own values, name and icon. A template can also be written right in the picker, once for that page or kept in the library. Template cards that were pinned to a page are moved to that page's cards automatically.
- **Card picker:** Add card opens a picker like Home Assistant's: *Devices* (light, switch or plug, door or window, motion, on/off sensor, value, media, thermostat, shutter, fan, lock, camera, other — then the matching entities), *HaCasa cards* (weather, agenda, waste, energy, attention, home thermostat, scenes and light scenes of a room, a new group or graph configured right there) and *Your own cards* (a template from your library). A tap on a group or graph in edit mode edits it. Cards added by hand are removed with the bin in edit mode; the panel's automatic cards are hidden with × and come back dimmed with a banner.
- **Simple conditions:** the visibility condition can be a plain comparison (entity · is / is not / greater / less · value) next to the Jinja template; every card in edit mode, including the panel's own, gets this.
- **Add card:** from edit mode, add any light, switch, sensor, media player, cover, thermostat, lock, fan, camera… to the home view or a room. Entities without an area come first, entities from other rooms carry their room name. By default the card is added in HaCasa only (`pages[room].add`); administrators can instead move the entity's area in Home Assistant. A plain sensor becomes a **value card**: the number large, the name under it, the last change at the bottom; a tap opens its details. Groups, graphs and template cards start from the same tile and land in their settings tab with the room filled in.
- **Card settings redone:** a live preview of the card next to the form, so every change shows before you save; settings grouped under Appearance, Behaviour, Action buttons and Advanced; choices as buttons with a *std* marker for what the Card defaults give you; action buttons as one row each with a service picker and a JSON check; templates folded away. Door, window and motion cards get a **Kind** choice for sensors with a missing or wrong device class.
- **Visible (condition):** every card, and every template card, can carry a Jinja condition. The card is hidden when it renders false, 0, no, off, none or nothing; *show when false* inverts it. For the home-maintenance use case from #167, and anything else that should only appear when it matters.
- **••• in popups:** the options button now opens a small menu over the popup instead of replacing its contents: Card settings, Open in Home Assistant, Open device (when the entity belongs to a device) and Hide on this page. On phones it is a sheet at the bottom. Esc or a tap outside closes just the menu.
- **Graph card:** Settings → Graphs adds a card with the line of one numeric sensor (temperature, humidity, power, …) over the last 3 hours to 7 days, on the home view or in a room. Current value in the corner, average and range under the name; tap opens the Home Assistant history dialog. Door, window and motion cards get the same layout with **Bottom → graph (on/off line)**.
- **Bottom bar on phones and tablets:** the menu button and the search button in the top bar are replaced by a glass pill at the bottom with icon tabs — the rooms (opens the room list with Home on top, or the floors when navigation is set to floors), two shortcuts (Sensors and Energy by default; pick any page or none under Settings → General → Shortcut 1 / 2) and More — plus a separate search button. Only the active tab slides open to show its name. Search opens in the bar itself, with the results above it. Prefer the 3.0 layout? **Settings → General → Bar on phones → at the top** brings the menu and search buttons in the top bar back.
- **Settings slimmed down:** the Groups and Graphs tabs are gone; groups and graphs are made and edited on the page itself (edit mode → Add card → HaCasa card). Card defaults use the same pill buttons as the card settings.
- **More on phone cards:** the waste card shows the pickup after the next one at the bottom, and the agenda card the appointment after the next one (on wider screens both were already in the side column).
- **Thermostat card:** the big number is now the current temperature; the setpoint stays on the slider and is listed under the name, next to one extra item you pick under Bottom line in the card settings (or for all thermostats under Card defaults): humidity or the active preset (automatic), heating time today, outside temperature, or nothing. Phones show that item at the bottom.

## 3.0.5

- **Update notice:** when a new HaCasa Nova is out, administrators see it in the notification row on the home page. Tap it for the changelog and an Install button (Home Assistant's update dialog, from HACS). Installs without HACS check GitHub instead, at most twice a day. Can be turned off under Panel settings → General → Check for updates.
- Lines in the notification row can now be tapped when they lead somewhere.
- For developers: `npm run deploy:dev` builds a dev variant (`hacasa-nova-dev`) that runs next to the HACS install in your own Home Assistant. See the [development guide](https://damianeickhoff.github.io/HaCasa/development/).

## 3.0.4

Maintenance release; the panel works the same as 3.0.3.

- Build tool esbuild updated to 0.28.1 (security advisory GHSA-67mh-4wv8-2f99 affects only esbuild's development server, which HaCasa Nova does not use; the released file was never affected).
- README: a Community section and links to [GitHub Discussions](https://github.com/damianeickhoff/HaCasa/discussions) for questions, ideas and showing your setup.
- New CONTRIBUTING.md and SECURITY.md (report security problems privately via the Security tab).

## 3.0.3

README and docs only; the panel is unchanged since 3.0.2.

- A 40-second demo video, playing on the docs home page; the README header links to it.
- New docs page [Best experience](https://damianeickhoff.github.io/HaCasa/best-experience/): make HaCasa Nova your start page, hide the sidebar, wall tablet tips. Linked from the README.
- The Cards page in the docs shows a picture of every card.

## 3.0.2

- The README now displays properly inside HACS: one logo image that reads on light and dark backgrounds instead of a light/dark switch HACS cannot show, plain notes instead of GitHub-only alert boxes, and absolute links.

## 3.0.1

The HaCasa logo is back ([#159](https://github.com/damianeickhoff/HaCasa/issues/159)).

- The original HaCasa logo by Fredrik Persson is used again: in the panel (top left), the README and the docs site.
- New icon `hacasa:logo`, registered by the panel, for the sidebar (`sidebar_icon: hacasa:logo`) or anywhere else Home Assistant takes an icon. Load the file with `frontend: extra_module_url` so the icon is there at startup; see the [installation guide](https://damianeickhoff.github.io/HaCasa/installation/#2a-sidebar-panel).

## 3.0.0 · HaCasa Nova

The HaCasa reboot. A complete rewrite as a Home Assistant panel, built on the [Homio](https://github.com/iamtherufus/Homio) design by iamtherufus. Nothing from v2 carries over; v2 lives on the [`legacy`](https://github.com/damianeickhoff/HaCasa/tree/legacy) branch.

- One file, `hacasa-nova.js`, usable as a sidebar panel (`panel_custom`) or as a dashboard card (`custom:hacasa-nova-card`). No other frontend dependencies.
- Rooms built from Home Assistant areas, with photos, temperature and humidity.
- Home view with greeting, weather, notification line, status pills, quick actions and home cards.
- Cards for lights, switches, smart plugs, power strips, appliances, media, climate, covers, fans, locks, vacuums, humidifiers, sensors, cameras, groups, scenes, light scene presets and Jinja template cards.
- Built-in Sensors, Energy, Automations, Cameras and System pages.
- Setup wizard, settings page and per-card settings, stored per Home Assistant user.
- Search, presence, alarm keypad, doorbell camera popup, modes, idle screen.
- English and Dutch.

### Known issues

Tracked in [#158](https://github.com/damianeickhoff/HaCasa/issues/158). The main ones:

- Template cards, your own notification lines and the System page's host info need an administrator account; for other users they stay empty without a hint ([#144](https://github.com/damianeickhoff/HaCasa/issues/144)).
- The font is loaded from Google Fonts ([#145](https://github.com/damianeickhoff/HaCasa/issues/145)).
- Automatic room mode shows at most 9 rooms ([#146](https://github.com/damianeickhoff/HaCasa/issues/146)).
- Built-in page addresses are Dutch (`/instellingen`, `/sensoren` …) and an area with the same name can't be opened ([#147](https://github.com/damianeickhoff/HaCasa/issues/147)).
- The dashboard card only works in a Panel view ([#148](https://github.com/damianeickhoff/HaCasa/issues/148)).
- Rooms without a photo cause a burst of 404s in the browser console ([#149](https://github.com/damianeickhoff/HaCasa/issues/149)).
- The plug timer runs in the browser and stops when the panel closes ([#150](https://github.com/damianeickhoff/HaCasa/issues/150)).
