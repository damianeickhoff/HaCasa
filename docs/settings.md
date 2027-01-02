# Settings

Open **More → HaCasa settings**. Everything in HaCasa Nova is set here, in a page's own settings, or on a card. There is no YAML to keep up to date.

![Settings next to the page](assets/screenshots/settings.png)

The settings open in a panel on the right, next to your own page. You start with a list of categories, and the **search box** above it finds any setting by name. On a phone you tap into a category and back.

| category | what you set there |
|---|---|
| **Appearance** | language and time format, theme, colour mode, font, card rows and side margins, animations, the top bar with your rooms, the navigation on phones, the floating media player |
| **Screensaver** | what the screen shows when nobody uses it, what wakes it, and how it looks at night. See [Screensaver](extras.md#screensaver) |
| **Pages** | the default background, the settings of every page, which extra pages are in the bar, your own links under More |
| **Home page** | the line under the greeting, Attention, a home page that follows the situation, quick actions |
| **Dynamic** | what moves to the front by itself. See [Dynamic](#dynamic) |
| **Devices and behaviour** | defaults per kind of card, light scenes, plug timers, the motion bar, the doorbell popup, modes |
| **Connections** | data that several cards and pages share: energy, calendars, waste, library, music and photos. Set it once, every card uses it |
| **Cards** | the panel's own cards, every card you changed, and your template cards |
| **Backup and about** | export and import, earlier settings, the version, the setup assistant, help with a problem, starting over |

What only one page uses is in the [page settings](rooms.md#page-settings). What only one card uses is in its [card settings](card-settings.md).

## The page next to the settings

On a computer or tablet you see your real page next to the settings, scaled to fit. What you change shows there straight away. Above the page:

- The **page menu** picks which page you see: the home page or a room.
- **All devices, Computer, Tablet, Phone** show the page at the real size of each, and choose which devices you change the look for. See [A look per kind of device](#a-look-per-kind-of-device).
- **Edit** shows the page with the buttons to arrange cards, see [edit mode](rooms.md#edit-mode). **Preview** shows exactly what the screen shows, without those buttons.
- **Tap what you want to change:** a card, the title, the top bar or an empty spot of the background. The settings for it open in the panel.

On a small tablet and on a phone the settings are a sheet over the lower half of the screen, with the page above it.

## Saving, undo and changes

Nothing is saved until you press **Done**.

- **Undo** takes back your last change. **Cancel** takes back everything.
- **3 changes** (the number in the bar) opens the list of what you changed: what it was, what it is now, and a button to put back just that one.
- **Did the page reload halfway?** HaCasa then asks whether you want to continue with your unsaved changes or discard them. Nothing is applied until you choose.

## Earlier settings

**Backup and about → Earlier settings** keeps the last 15 versions of your settings, with the time and what changed after each one. **Restore** puts one back. Changes you make shortly after each other count as one version. Restoring, importing and *Reset everything* are kept as well, so you can undo those too.

## Who sees which settings

Everyone who logs in to Home Assistant has a **dashboard of their own**. Some settings belong to the whole house and are the same for everybody.

| yours | the whole house |
|---|---|
| theme, colour mode, language, pages, backgrounds, cards and their order, the top bar, the start of the home page, Dynamic, screensaver, your [Jellyfin account](pages.md#library) | the title, everything under **Connections**, the doorbell popup, modes, the situation, template cards, where Library, Music and Photos are found, the settings of the Birthdays and Photos cards, where the planes, the UV index and the outdoor air quality come from |

Only an administrator can change the settings of the house; they are marked **Whole house**. Anyone else doesn't see most of them, or sees them greyed out.

This needs **Home Assistant 2025.12 or newer**. On an older version every user simply has a full set of settings of their own.

Under **Settings → Home → On opening**, choose a **Start room** for your dashboard. The Home button and HaCasa logo open the home overview by default. Turn on **Home opens the start room** to send them to the selected room. **Hide room navigation** keeps Home and More available. Direct links to other rooms and pages still work.

!!! note "Coming from 3.1"
    The first time an administrator opens 3.2, the settings of that administrator become the settings of the house. Their own dashboard stays as it was, and so do the dashboards of the others, except for what now belongs to the house.

### Change someone else's dashboard

Administrators have a **person switch** next to *Edit* and *Preview*. Pick someone, for example the account of your wall tablet, and you see and change their dashboard. Yours stays as it is.

- Haven't they set anything up yet? **Start from my dashboard** begins with a copy of yours.
- **Done** saves for the person you picked. The arrow next to it has **Save for everyone**: the settings you changed in this session then go to every person in the house, and the rest of their dashboard stays theirs.
- Someone's Jellyfin account always stays their own: neither of these two copies yours.
- You can't see what that person changed on their own device. If you both change the same setting, the last change wins.

### Other screens follow by themselves

Change something, and a panel that is open somewhere else follows within a few seconds. No reload needed, also when you changed someone else's dashboard. If a popup, the settings or edit mode is open on that screen, it waits until that is closed.

So you can set up a wall tablet from your computer and watch it change.

## Appearance

| setting | what it does |
|---|---|
| **Language** | automatic follows your Home Assistant profile, or pick [one of the languages](extras.md#language) |
| **Time format** | automatic follows your Home Assistant profile, or always 12 or 24 hours |
| **Theme** | *Nova* (glass over the photo), *Classic* (solid cards) or *Community* (themes other people made). **Custom theme** opens the editor, see [Themes](themes.md) |
| **Colour mode** | *dark*, *light*, *automatic* (follows Home Assistant's dark mode) or *with the sun* (light by day, dark after sunset) |
| **Reflection** | a soft reflection of the cards below them, on a large screen |
| **Font** | Hanken Grotesk is built in, so nothing is loaded from the internet. Or use the font of your device |
| **Weather on the page** | rain, snow, fog and drops on the window over your photo. Each page can turn it on or off for itself. It's off when all your pages have a [live landscape](photos.md#a-live-landscape), because that has its own weather |
| **Card rows** | one or two rows of cards on a large screen. A low screen keeps one row. Each page can differ |
| **Side margins** | *narrow*, *normal* or *wide*, for all pages on a large screen. The cards keep their size, so you see more or fewer of them at once |
| **Animations** | transitions and small movements. Off makes everything instant |
| **Performance mode** | for a slow wall tablet, see [below](#performance-mode) |
| **Holidays and seasons** | see [Holidays and seasons](photos.md#holidays-and-seasons) |
| **On phones** | the bar with your rooms at the bottom or at the top, and two shortcuts in the bar at the bottom |
| **Floating media player** | see [Floating media player](extras.md#floating-media-player) |

### A look per kind of device

Your phone can look different from your computer. Pick **Computer**, **Tablet** or **Phone** above the preview, and what you change in the look and the backgrounds only applies there. With **All devices** it applies everywhere, except where a kind of device has its own choice.

| can differ per device | is the same on every device |
|---|---|
| theme, colour mode, reflection, font, weather on the page, card rows, side margins, animations, performance mode, the default background and the background of each page | cards, their order and settings, pages, and all other settings |

- A dot on the button means that kind of device has a look of its own.
- A small button next to a setting puts it back to what all devices have. **Same as all devices**, in the line above the preview, does that for everything at once.
- On a phone or a small tablet that bar isn't there. Use the switch **Only on phones** (or tablets) at the top of the settings for the look and the background instead.
- It works together with the [person switch](#change-someone-elses-dashboard): pick someone and *Tablet*, and only their tablet changes.

HaCasa goes by the size of the screen, not of the window: a narrow window on your computer keeps the look of the computer.

### The top bar

- **Title:** the name at the top left.
- **Navigation:** one tab per room, or one per floor with its rooms in a menu. Floors come from Home Assistant.
- **Rooms in the navigation:** which rooms are in the bar and in what order. These are also the room pages. Rooms that don't fit go under **+n**.
- **Who is home:** how many people are home. *Who counts* leaves people out, such as a guest account.
- **Alarm:** the state of your alarm. Pick which one when you have more.
- **Notices:** a bell with Home Assistant's notifications. On a phone the bell is always there, because it also holds the notification line. See [Notifications](extras.md#notifications).
- **Assist:** a chat with Home Assistant's assistant.
- **Order:** where each of those buttons stands.

You can also tap a button of the top bar while you [edit a page](rooms.md#edit-mode).

### Performance mode

Turn it on when a wall tablet scrolls slowly or gets warm. It changes this:

- There is no live blur behind the cards. They get a blurred picture of your photo instead, and on an iPad or iPhone an even, see-through background.
- The photo and the live landscapes stand still. A landscape still follows the hour and the weather.
- The line under the greeting changes without sliding.
- Sensor readings are drawn at most once a second while nobody touches the panel. Lights, doors, motion and the doorbell still show right away.

Still slow? Switch **Animations** off as well.

!!! note "Old tablets"
    HaCasa Nova needs a browser that can mix colours in CSS: iPadOS and iOS 16.2, or Chrome 111, and newer. On an older one some colours are missing.

## Dynamic

Your dashboard can adjust itself to what happens in the house. Everything here is off until you switch it on.

| feature | what it does |
|---|---|
| **Active cards first** | a light, plug or player that is on moves to the front of its page. After a tap it waits a moment, so the card doesn't jump away under your finger |
| **Habits** | cards you often use around this time of day come first, after the ones that are on. Each device learns from its own taps, over the last four weeks. *Dismiss* forgets them |
| **Temporary cards** | a speaker that plays or an appliance that runs gets a card at the front, and it disappears again afterwards. On the home page from every room, on a room page from that room |
| **Active rooms first** | rooms with the most lights, plugs and players on move to the front of the top bar |
| **Count next to the room** | a number, or only a dot, next to the name of a room where something is on |
| **Follow motion** | on motion the screen goes to that room, but only when nobody is using it. You choose the rooms, the sensors, and after how many minutes it goes back to the home page |
| **Forgotten lights** | a line under the greeting when lights are on in a room where the motion sensor hasn't seen anyone for a while. Tap it to turn them off |

Each feature has its own choice of devices: **everywhere**, or only on **phones**, **tablets** or **computers**. Give a device a name under **This device**, and you can pick that one too. Most features can also be switched off for a single page, here or in the settings of that page. The order of the rooms and the count are for the whole top bar.

Open covers, doors and motion don't count as something that is on.

## Settings file

**Backup and about → Settings file → Download** saves your settings as a JSON file. **Import** merges such a file, or an old `config.json`, into what you have now. Use it to take a setup to another Home Assistant. For someone in the same house, [change their dashboard](#change-someone-elses-dashboard) instead.

**Start over → Reset everything** clears all settings of the current user.

## Help with a problem

Something doesn't work? **Backup and about → Help with a problem → Create report** makes a short text with what HaCasa sees: the versions, your browser and screen, how many cards each page has and which of the ones you added are missing, what is connected, and the errors since you opened the page. It also says when your browser still runs an old copy of HaCasa.

There are no names, entities or addresses in it, and nothing is sent by itself. **Copy** the text and paste it in the *Diagnostics* field when you [report a problem](https://github.com/damianeickhoff/HaCasa/issues/new/choose).

## Starter config for the card

When you use the [dashboard card](installation.md#2b-dashboard-card), its `config:` block works as a shared starting point for every user. Keys:

| key | meaning |
|---|---|
| `title` | title top left |
| `language` | a language code such as `en`, `nl` or `de`, see [Language](extras.md#language) (leave out to follow Home Assistant) |
| `rooms` | `auto` or a list of area ids or names, in navigation order |
| `roomImage`, `homeImage` | photo paths; `{slug}` is replaced by the room name |
| `home.weather`, `home.climate`, `home.alarm` | entity ids for the home view |
| `home.temperature`, `home.humidity` | sensors for the header (default: average of the rooms) |
| `home.scenes` | list of scene ids |
| `home.waste` | list of `{entity, label}` (leave out to let HaCasa find them) |
| `home.energy` | `{power, today, returned, gas, solar, solarToday, battery, batteryPower, powerIs}` sensor ids; `powerIs` is `grid` (default) or `house` |
| `cards.todo`, `cards.ev`, `cards.garden` | `{entity}`; `{name, battery, range, power, charging, plug, finish, switch}`; `{zones, next, rain}` (the card settings of those cards) |
| `home.lowBattery` | battery percentage that counts as low (default 20) |
| `more` | extra links: `{label, sub, icon, path}` |

Anything a user sets in the panel wins over the card config.
