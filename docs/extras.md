# Popups and extras

## Popups

Every card opens a popup with the details: brightness, colour and colour temperature for lights, transport and volume for media, modes and presets for climate, position for covers, and the history of the last 24 hours for sensors.

The **⋯** button next to close opens a small menu over the popup (a sheet at the bottom on phones): **Card settings** (see [Card settings](card-settings.md)), **Open in Home Assistant** (Home Assistant's own dialog for the entity), **Open device** when the entity belongs to a device, and **Hide on this page** (bring it back with *Hidden cards* in [edit mode](rooms.md#edit-mode)). Esc or a tap outside closes just the menu.

A few popups do more than show details:

- **Calendar**: a week grid with a colour per calendar, an all-day row, a now-line and a side column with what is on now, what is next and the calendars to hide; *Day* and *List* (a list per day, the default on phones) sit next to *Week*. Tap an event for its time, location and description.
- **Lights** (the lights pill): every lamp that is on, per room, with a brightness slider on its row, an off per room, *All off*, and a hint when a lamp has been on for a while in a room where nothing moved. *Hide sliders* makes it a plain list again.
- **Light group**: every lamp in the group, with the brightness or the **colour temperature**, *together* with one slider or *per light*.
- **Energy**: where the power comes from and goes (solar, house, battery, grid) when a solar sensor is set under *Settings → Connections → Energy*, today per hour with the solar share in yellow, and the biggest consumers right now with a switch for the plugs among them.
- **Media**: every player in the house with a volume slider each, grouping (join a player to the one you opened, *Everywhere*, *Ungroup*) for players that support it, a seek bar and *Stop all*.

<div class="grid2" markdown>
![Light popup](assets/screenshots/popup-light.png)
![Climate popup](assets/screenshots/popup-climate.png)
</div>

### Weather

![Weather popup](assets/screenshots/popup-weather.png)

The sky of this moment is at the top, with the temperature large in it, and fades into the rest. Below it, from top to bottom:

- **Official warnings**, when there is one, with until when it lasts.
- **The next two hours** of rain, such as "Rain from 16:20, about 25 min". That comes from Buienradar's minute forecast when you have it, and from the hourly forecast otherwise.
- **The next eight hours** in one strip (four on a phone).
- **This week**: the high and low of every day and the chance of rain.
- **Pollen** of today and tomorrow, when you have a source for it.
- **The figures**: feels like, wind, humidity, pressure, UV index, air quality, sunrise and sunset. What your sensors don't give is left out.

Where the warnings, UV, air quality and pollen come from is set on the [weather card](cards.md#weather).

## Search

The magnifier in the navigation searches rooms, pages and devices. **Enter** opens the first hit, **Escape** clears.

## Presence

The people pill shows how many people are home; tap for the list with their profile pictures. Who counts is set under [The top bar](settings.md#the-top-bar).

## Alarm

The shield pill shows the alarm state. Tap to arm or disarm. When the alarm panel uses a code, a keypad appears.

## Doorbell and camera popup

Under **Settings → Devices and behaviour → Doorbell / camera pop-up** pick trigger sensors (a binary sensor or an event entity) and a camera. When one fires, the camera stream pops up, and closes again after the time you set. It can wake the [screensaver](#screensaver) too. **Motion bar**, on the same page, chooses which motion sensors feed the bar at the bottom (on a phone the pill above the menu bar).

## Modes

**Settings → Devices and behaviour → Modes** links modes such as *Guest* or *Vacation* to an `input_boolean` or switch. Toggle them from the More menu; an active mode shows in the notification line. Your automations in Home Assistant do the actual work.

## Screensaver

![Screensaver with a live landscape](assets/screenshots/screensaver.jpg)

After some minutes without touch, the panel shows something calm. Made for wall tablets, and it replaces the *Idle screen* of earlier versions. Set it up under **Settings → Screensaver**. Tap a mode there to see it in the preview, and press **Use** to choose it.

| mode | shows |
|---|---|
| **Overview** | the time, the weather, who is home, notifications, your calendar |
| **Clock** | a big clock: digits, thin, with hands or in words |
| **Weather** | the moving sky, full screen |
| **Landscape** | mountains, a lake, dunes or a city that follow the sun, the moon and the weather, with now and then an animal. See [A live landscape](photos.md#a-live-landscape) |
| **Photos** | your albums as a slideshow |
| **Calendar** | today, two days or five |
| **Music** | what is playing, only when something plays |
| **Library** | what you were watching, and new films |

Tick more than one and they can **take turns**, or follow a schedule **by time of day**. Music, Library and Photos skip themselves when they have nothing to show.

- **When:** after how many minutes it starts (0 = never), and on which devices.
- **Waking up:** a touch always wakes it, and that tap doesn't press what is underneath. It can also wake on motion, when someone comes home, when the doorbell rings (with the camera), or when an alarm, smoke, gas, water or tamper sensor goes off. After that it can stay where you were, go to the home page, or go to the room with motion.
- **Night:** from and until a time you choose it is dimmed, shows only the clock, goes black, or switches the screen off with a switch of your own, such as the one from Fully Kiosk Browser.
- **On top of every mode:** a small clock and the number of notifications.

Planes that fly over your house can cross the landscape too, see [Real planes](photos.md#real-planes).

## Floating media player

On a phone, a small *now playing* bar can sit above the navigation, with the cover, the title, play and pause, next and the volume. Tap it for the large controls with a seek bar and shuffle. Swipe it down to hide it until the next track.

Switch it on under **Settings → Appearance → Floating media player**. There you pick one player or whichever is playing, and whether the last track stays when the music stops.

## Phone menu at the top

On a phone the navigation is a bar at the bottom. Under **Settings → Appearance → On phones → Bar on phones** you can put it **at the top** instead: a menu button and a search button.

The menu then holds everything: the home page, your rooms (per floor if you use floors), your modes as switches, the built-in pages, your own links and the settings.

## Notifications

Home Assistant's notifications appear in **Attention** and in the notification line. With **Notices** switched on under [The top bar](settings.md#the-top-bar) there is also a **bell** in the top bar:

- The number on it counts only **new** notifications. They have a dot in the list.
- **Read** marks them all as read on this device.
- **Dismiss** clears them, one by one or all at once. They are then gone in Home Assistant too.
- **Notification center** opens the full overview, with unreachable devices, batteries and updates.

### On a phone

A phone has no notification line under the title. Its messages are in the bell, which is there without switching it on:

- **Now** is what is going on: an official weather warning, an open door, a bin that is collected today or tomorrow, an appliance that is done, forgotten lights, a new version of HaCasa. You can't dismiss these. They go away when they are solved, and until then the number on the bell counts them.
- **The name of the room**, when a room page is open: what that room's own line says, such as what is playing, the lights and motion. These don't count.
- **Good to know** is the rest: energy, your next appointment, appliances that are running, active modes and your own lines. These don't count.
- **From Home Assistant** are the normal notifications, with *Read* and *Dismiss*.

Tap a message to open what it is about. The **dots** next to it hide that one until the next time it happens, on this device, or stop that kind of message. You switch a kind back on under *Page settings → Notification line* of the home page, or of the room it came from. With every kind off and **Notices** off too, the bell is gone.

Tablets and computers keep the line under the title.

## Connection

When the connection to Home Assistant drops, a red pill at the top says so until it is back.

## Language

HaCasa Nova speaks:

- English
- Nederlands (Dutch)
- Deutsch (German), translated by [mlo-Tek](https://github.com/mlo-Tek)
- Español (Spanish), translated by [AdriBM](https://github.com/AdriBM)
- Français (French), translated by [Darkdragon14](https://github.com/Darkdragon14)
- Polski (Polish), translated by [natanmajcherek](https://github.com/natanmajcherek) and [pyziak156](https://github.com/pyziak156)
- 简体中文 (Simplified Chinese), translated by [waphbs](https://github.com/waphbs)

**Settings → Appearance → Language**: automatic (follows your Home Assistant profile) or one of the languages above. Other Home Assistant languages fall back to English. Want to add yours? It's one file, see [Translations](development.md#translations).
