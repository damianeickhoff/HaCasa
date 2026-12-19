# Pages

Besides the rooms, HaCasa Nova has a set of built-in pages. Pages that have a Home Assistant counterpart have an **Open in Home Assistant** button top right.

Where a page is found is up to you, under **Settings → Pages → Extra pages**: in the **room bar** as one of the last tabs, under **More**, or **off**. Library, Music and Photos start in the room bar and only show when you have a source for them; their place is the same for the whole house, so only an administrator can change it. The others start under More.

## Security

![Security](assets/screenshots/security.png)

Replaces the old *Cameras* page. Everything about the safety of your home in one place: the alarm with its buttons, locks, doors and windows with how long they have been open, motion, and every camera with a live picture. Tap a camera for the stream.

**Choose** lets you leave things off this page: tap a camera or a sensor to hide it or to show it again.

## Library

![Library](assets/screenshots/library.png)

Movies and series from your media server. A big picture at the top shows what you were watching, or what is new. Below it are the rows: continue watching, recently added, coming soon.

At the top are tabs for everything together and for each library, filters such as genre, the order, and a search field that looks while you type. Open a title for the description, the cast, the seasons and episodes, and **Play** on one of your devices.

| server | what you need in Home Assistant |
|---|---|
| **Plex** | the Plex integration (built in). The whole library, continue watching, seasons and episodes |
| **Jellyfin** | JellyHA from HACS. The whole library with watched and favourites |
| **Emby** and others | a sensor in the Upcoming Media Card format. Only the titles that sensor gives |
| **Radarr, Sonarr** | their integrations (built in), for *Coming soon* |

Sources are found by themselves. **Settings → Connections → Library** shows which ones, and lets you turn them off.

- **Your own Jellyfin account.** Add JellyHA once for every Jellyfin user. Everyone then picks their own under **Settings → Pages → Jellyfin account**, so *Continue watching*, *watched* and *favourites* are theirs. Without a choice you see the first account. An administrator can pick it for someone else with the [person switch](settings.md#change-someone-elses-dashboard), for example for a wall tablet. Plex can't do this: Home Assistant uses one Plex account for the whole house.
- **More details.** Some sources leave out the description, the cast or the trailer. A free key from [TMDB](https://www.themoviedb.org/settings/api) fills those in. Paste it under **Settings → Connections → Library → TMDB key**. It's optional.

## Music

![Music](assets/screenshots/music.png)

Your music library, and a player for everything that plays in the house. It needs [Music Assistant](https://www.home-assistant.io/integrations/music_assistant/) in Home Assistant.

- **The player** shows a big cover with the title, the time line, the controls and the volume. Scroll down, open an album or search, and it stays in view as a bar at the bottom.
- **The library** has what you played recently, what is new, albums, playlists, artists, radio and podcasts. Play something now, play it next, or add it to the queue or to a playlist.
- **Speakers** picks where it plays. Join speakers to let them play together, each with its own volume, or use **Move the music to…** to take what is playing to another room.
- **Does music play in more rooms?** Switch between them with one tap.

The player also shows music that wasn't started from Music Assistant, such as Spotify Connect.

**See the music.** Under *Settings → Connections → Music → Visualize music* a playing media card can show the sound itself: a few bars in place of the icon, a spectrum across the card, or a small MilkDrop. The Music page then gets a button with a wave that puts MilkDrop behind the page, and *With music: MilkDrop* shows it on the screensaver. It is off until you choose it, and needs the *MilkDrop Visualizer* plugin in Music Assistant.

!!! note "Covers stay empty?"
    Covers that Music Assistant serves itself come through its app in Home Assistant. If you run Music Assistant somewhere else, give it an https address (*Web server → Base URL*).

## Photos

![Photos](assets/screenshots/photos.png)

Your own photos, from Home Assistant's media sources: the media folder, Immich, Synology Photos or Google Photos. The page opens with **this day in earlier years**, and below that all photos by month.

- **Timeline, Albums, People and Places** are the tabs. Folders in your source become albums.
- **People** come from Immich, which recognises the faces; give them a name there.
- **Places** come from the GPS data in your photos.
- **Filters** narrow it down by source, year, keyword (tag), place or stars.
- **Slideshow** plays what you are looking at.
- **Screensaver** turns these photos into your [screensaver](extras.md#screensaver).

Open a photo to see what it says about itself, show it on a TV, or use it as the background of a room.

Dates, places, keywords and stars are read from the photos themselves. Turn that on or off under **Settings → Connections → Photos → Read photo details**; you pick the folders there too.

## Sensors

![Sensors](assets/screenshots/sensors.png)

**Attention** comes first: updates (tap to install), low batteries, unreachable devices. Then a block per room, or per kind (doors, windows, motion, climate …) with the toggle top right. Filter pills narrow it down to batteries, unavailable or updates. Binary sensors show a small trend of today.

The Sensors page also estimates how many days a battery has left, from 30 days of statistics.

Administrators decide what is on it: **Choose** hides or shows a sensor right on the page, and **Edit sensors** in the More menu adds sensors that aren't in a room.

## Energy

![Energy](assets/screenshots/energy.png)

Power now, consumption and solar return today, gas, today per hour from the recorder, and the biggest consumers right now. Choose the sensors under **Settings → Connections → Energy**.

!!! tip
    The per-hour chart needs long-term statistics on the energy sensor (any sensor with a `state_class`).

## Automations

Every automation with a toggle, grouped by **with errors**, **on** and **off**, plus which one ran last and how many ran today. Tap toggles, hold opens Home Assistant's dialog.

## System

Home Assistant version and uptime, host info from the Supervisor (when available), entity counts, pending updates, and the **System Monitor** sensors for processor, memory, disk and network (download and upload as sparklines of the last hour).

Devices that can't be reached are listed with one line per device. Is one of them gone on purpose, such as a TV that is usually off? **Hide** it there. *Show* brings the hidden ones back.

!!! note
    Host info comes from the Supervisor and needs an administrator account on Home Assistant OS or Supervised.

## Your own links

**Settings → Pages → More menu** adds your own entries (label, icon, path) next to the built-in pages, for example to another dashboard.
