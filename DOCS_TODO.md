# Docs to write

Features that are in the code but not in [`docs/`](docs/) yet. The changelog says what changed; this list says what the docs still have to explain.

- **A change people need to know about** (something new, or something that works differently or sits somewhere else) gets a line here in the same commit as its changelog entry, unless that commit already updates the docs. Bug fixes and small visual changes don't need one.
- **Tick a line** when its docs are written and checked against the panel. Betas change things again, so describe how it works now, not what an older changelog entry says.
- **A stable release ships with nothing open here.** CI fails on `main` and on stable tags while a line is unticked. After the release, remove the ticked lines.

## For 3.2

### `settings.md`

- [x] Looks per device: the device picker above the preview (*All devices*, *Computer*, *Tablet*, *Phone*) decides which devices a change to the look or a background is for; what can differ (theme, colour mode, reflection, font, weather, card rows, margins, animations, performance mode, default background, each page's background) and what can't (cards, pages); the reset button next to a setting; *Only on phones* on screens without that bar; works per person with the person picker; a device counts as a phone or tablet by its screen size, not the window
- [x] Weather widget: its *Forecast* switch (on by default) hides the bar with the next hours and tomorrow under the weather next to the title (with the other widget options)
- [x] Default background (Settings → Pages): its brightness, blur and overlay apply to every page, also one with its own photo or an area picture, unless the page sets its own; crop only where the page shows the default's picture (`photos.md` / `settings.md`)
- [x] Weather card settings: *Weather style* is now *Weather backdrop* (plain, simple = corner glow, realistic, drawn; *Weather sky* only with drawn) and *Weather icons* (realistic, simple, drawn: card, weather window, screensaver); the weather widget has its own *Weather icons* (unset = the card's). Update `cards.md` (weather style paragraph) and `card-settings.md`, and new card pictures
- [x] Rewrite the page: the table still lists the old tabs. Settings are now Appearance, Screensaver, Pages, Home page, Dynamic, Devices and behaviour, Connections, Cards, and Backup and info, with a search box
- [x] Settings next to the page: the live preview (computer, tablet, phone), *Edit* and *Preview*, nothing saved until *Done*, the list of changes with undo per change, and the question about unsaved changes after a reload
- [x] Earlier settings: the last 15 versions and how to put one back
- [x] Help with a problem (*Backup and about*): the diagnostics report, what is and isn't in it, the line about an old copy in the browser, and where to paste it. Also in `troubleshooting.md`
- [x] Appearance: colour mode (including with the sun), weather on the page (off when all pages have a live landscape), reflection, card rows, side margins (narrow, normal, wide; all pages, not on a phone; the cards keep their size, so you see more or fewer at once), time format, font
- [x] Performance mode: what it does and when to use it (only mentioned in passing in `photos.md`): the photo and landscapes stand still, no live blur behind the cards (on an iPad and iPhone a plain see-through background), the notification line changes without sliding, readings at most once a second while nobody touches the panel. *Animations* off saves a little more. Also say from which iPadOS HaCasa shows its colours right (`color-mix`: 16.2, check on a real one)
- [x] Your own top bar: the people and alarm pills, Home Assistant's notifications, Assist, and the order of the buttons
- [x] Dynamic: active cards first, habits, temporary cards, active rooms first, the count next to a room, follow motion and forgotten lights, each per device and most of them per page. The changelog only mentions the temporary cards, so add the rest there for 3.2 too
- [x] A new settings screenshot

### `first-run.md`, `settings.md`

- [x] A dashboard per person: what is personal, what belongs to the whole house, editing someone else's dashboard, *Save for everyone*, and Home Assistant 2025.12 or newer. "Settings are per user" in `first-run.md` is no longer the whole story
- [x] Other screens follow by themselves: a change shows on a panel that is open elsewhere within a few seconds, and waits while a popup, the settings or edit mode is open there. With *Save for everyone* and *Start from my dashboard* this covers setting up a wall tablet from your computer

### `extras.md`, `best-experience.md`

- [x] Screensaver: replaces the *Idle screen* section and the wall tablet tip. What it can show, when it starts, the night look, what wakes it, the live landscapes with their animals
- [x] Floating media player on phones (only in the table in `settings.md`)
- [x] The notification bell: new notifications, *Read*, *Dismiss* and the notification center
- [x] Weather popup: the new layout (sky that fades out, large temperature, rain for the next two hours, eight hours in one strip and four on a phone, the week with the chance of rain, the figures at the bottom) with a new screenshot; official warnings, pollen, UV and outdoor air quality
- [x] Light group popup: colour temperature, together or per lamp
- [x] Phone menu at the top: what the sidebar holds

### `pages.md`

- [x] Security page: replaces *Cameras* (also on the docs home page), with *Choose* to leave cameras and sensors off
- [x] Library page: Plex, Jellyfin and Emby, coming soon from Radarr and Sonarr, the optional TMDB key, and an account per person with JellyHA; the tabs, filters and live search at the top
- [x] Music page: what Music Assistant needs, speakers and grouping, moving the music to another speaker; the player also shows music that wasn't started from Music Assistant (Spotify Connect), the bar at the bottom, switching when music plays in more rooms
- [x] Photos page: the sources, albums, people, places and tags, this day in earlier years, the slideshow, and the *Screensaver* button
- [x] Extra pages: in the bar, under More, or off
- [x] Sensors page: *Choose* and *Edit sensors*
- [x] System page: hiding an unreachable device

### `rooms.md`

- [x] Widgets next to the title (*Page settings → Widget*, home page and rooms): the fourteen widgets and what each one needs (Energy: the meter under *Connections → Energy*; Leave on time: a time or an appointment with a location, and minutes or a travel time sensor; Camera: the doorbell; Air: a room with an air sensor), up to six per page, swiping, and what a widget without data does (it is left out; the settings say what is missing)
- [x] *The right one by itself*: the moment each widget comes forward, which one wins when there are more (doorbell, leaving, your sensor's limit, still on or open, appointment, appliance, air, someone on the way, music, power to spare, weather), the ten minutes after swiping, per device and per widget, the time slider in the settings, and *Also on phones*
- [x] Edit mode: the × and eye, the grip, the bottom bar and the page settings popup are described as they were in 3.1. Now: the pill on the card (arrows, handle, hide or remove), *Hidden cards* above the row, and page settings in the side panel
- [x] Adding a card: nothing is added until *Add*, and the search box also finds devices. On a computer the three steps are in the panel next to the preview: the dashed spot, pointing at a device to see its card, the place in the row (arrows or dragging), *Hide in* the other room, *More options*, and the devices of the room without a card at the top. On a phone, and in HaCasa as a Lovelace card, the steps are in a popup; on a small tablet in the sheet at the bottom
- [x] Page settings: temperature and humidity sensor per room, the number of card rows, weather on the page, and *When* for the notification line
- [x] Status pills: editing one by holding it, and a pill that stands for a group (*List*)
- [x] Rooms that don't fit in the bar go under *+N*

### `cards.md`

- [x] Actions card
- [x] Calendar card: choosing calendars per card, what the default under *Settings → Connections → Calendars* does, and more than one calendar card on the home page
- [x] Waste card: the three styles (*On the kerb*, *One big bin*, *Text only*), what it shows in the week, the evening before (from 16:00) and on the day, *It's out* and who sees it (an admin's tap counts for the whole house, anyone else's for their own screens), the colour of a bin. Also: found by itself, which integrations it recognises, choosing the sensors yourself in the card or under *Settings → Connections → Waste*
- [x] One energy card (replaces Energy and Solar; a page with the solar card gets it in its place): what it shows from the grid / left over / used, the bar (solar, battery, grid), which sensors it can do without; the sensors are chosen while adding the card or in its settings (the same ones as *Settings → Connections → Energy*), only an admin can change them. Remove the Solar row in cards.md
- [x] Weather card: icon in the top right corner, today and tomorrow side by side (high, low, rain), the same on a phone; UV index (not at night), outdoor air quality and weather warning on the card, with their switches and the sources under them; the simple style shows its line icon on the card
- [x] Planes card: *Route* and *List*, how far away, the overview with the radar (tap the card or a plane), and that it needs the Flightradar24 integration from HACS with its radius on 60000 metres
- [x] Library, Music and Photos cards on the home view
- [x] Media card: *Source button*
- [x] Household card: hiding people
- [x] Birthday card: its calendars are now chosen in the card's own settings, not under Calendar & waste

### `card-settings.md`

- [x] ⋯ → *Card settings* in a card's popup, and a tap on a card while editing, open the card in the panel next to the preview (docs/card-settings.md still describes the popup with the preview on the left): changes show right away and wait for *Done*, undo per change, *More options*, *Reset this card*. On a phone, and in HaCasa as a Lovelace card, it's a popup with a preview and *Save* (*Done* while editing a page); on a small tablet the sheet at the bottom with the card above it
- [x] Editing a page on a phone: the whole page with a bar at the bottom (undo, changes, *Cancel*, *Done*); page settings in a popup from the button next to *Add card*, or a tap on the title or an empty spot. *Settings* from the menu still opens the sheet over the lower half
- [x] *Show on*: a card only on a phone, or only on a tablet and computer
- [x] *Confirm first*, also on template cards
- [x] *Measure only* for plugs
- [x] Settings that moved to the card itself: weather style, weather sky and weather sources, thermostat, alarm, scenes, birthdays and photo filters

### `photos.md`

- [x] The photo picker: browsing the media folder, uploading several photos, *New folder* (Home Assistant 2025.10 or newer), the *Rooms* tab and *In use on your pages*
- [x] *Use for all pages*
- [x] Holidays and seasons (*Settings → Appearance → Holidays and seasons*, also behind a button in the options of a live landscape): which days with their dates, that Sinterklaas and King's Day are only on by themselves in the Netherlands, the six places they show, each with its own switch (landscapes, other backgrounds, on the cards, in the corners of the screen, the garland under the top bar, greeting and logo), that a season never stands on the cards (only holidays do), that everything follows the real time, moon and weather (around Halloween the moon is big and orange, still in its real place and phase; frost below zero, snowman when it snows, fireworks in the dark), *Take a look* with its time slider, and that nothing falls or flies with animations off
- [x] Real planes in a live landscape, on pages and in the screensaver (also for the screensaver in `extras.md`): what you see, the labels, the look of military planes (recognised by transponder address, callsign and type; many are not on Flightradar24), tapping one, and switching it off in the settings of the planes card
- [x] Live landscapes: drawn at the full resolution of the screen (at most twice the normal size on a phone); a device that can't keep up gets a smaller drawing by itself, for a day. Performance mode keeps them still.

### `installation.md`

- [x] The popup for a new version: *Install*, *Later* and *Skip this version*

### Everywhere

- [x] Paths such as *Settings → General* and *Settings → Rooms* that no longer exist, also in `troubleshooting.md`, `extras.md`, `first-run.md`, `best-experience.md` and `cards.md`
- [x] Screenshots that show the 3.1 look
- [x] On a phone: a room's notification line is in the bell too, under the room's name
- [x] On a phone: the home page's notification line in the bell (*Now*, *Good to know*, hiding one or stopping a kind), and motion in a pill above the menu bar
