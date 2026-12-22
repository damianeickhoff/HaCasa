<div align="center">

<img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/header.webp" alt="HaCasa Nova: a modern, room-first panel for your Home Assistant" width="100%">

<a href="https://damianeickhoff.github.io/HaCasa/#demo"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/demo/hero.webp" alt="An evening living room lighting up as the lamps turn on, then on to the home page" width="100%"></a>

**Your rooms, your photos, your look.** HaCasa Nova turns your Home Assistant areas into rooms, each with its own photo and the cards that belong there. Everything is set up in the panel itself: no YAML, no templates, nothing else to install.

[![Marketplace](https://img.shields.io/badge/Marketplace-HaCasa%20Nova-41BDF5?style=flat-square)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=damianeickhoff&repository=HaCasa&category=plugin)
[![Release](https://img.shields.io/github/v/release/damianeickhoff/HaCasa?style=flat-square&label=release)](https://github.com/damianeickhoff/HaCasa/releases)
[![Home Assistant](https://img.shields.io/badge/Home%20Assistant-2024.4%2B-18BCF2?style=flat-square)](https://www.home-assistant.io/)
[![License](https://img.shields.io/github/license/damianeickhoff/HaCasa?style=flat-square)](https://github.com/damianeickhoff/HaCasa/blob/main/LICENSE)
[![Discord](https://img.shields.io/badge/dynamic/json?url=https%3A%2F%2Fdiscord.com%2Fapi%2Fv10%2Finvites%2F2Xgtqm8Xmw%3Fwith_counts%3Dtrue&query=%24.approximate_member_count&suffix=%20members&label=Discord&logo=discord&logoColor=white&color=5865F2&style=flat-square)](https://discord.gg/2Xgtqm8Xmw)

[Install](#install) · [Documentation](https://damianeickhoff.github.io/HaCasa/) · [Watch the tour](https://damianeickhoff.github.io/HaCasa/#demo) · [What's new](https://github.com/damianeickhoff/HaCasa/blob/main/CHANGELOG.md) · [Discord](https://discord.gg/2Xgtqm8Xmw) · [Discussions](https://github.com/damianeickhoff/HaCasa/discussions)

</div>

## Your rooms, your photos

<img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/room.png" alt="The living room page: a photo of the room with its lights, blind and humidity as cards" width="100%">

Every area in Home Assistant becomes a room: a page with a photo of that room and a row of cards for what's in it. Add a lamp to the area and it shows up, there's no dashboard to edit.

Give a room a second photo with the lights on, and it fades in as soon as a lamp goes on. A TV, a speaker or a running washing machine can get a small effect of its own on the photo. Or let the photo follow the time of day.

## A home page that keeps up

<img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/home.png" alt="The home page: a greeting, the weather, and cards for attention, security, the household, the weather and the agenda" width="100%">

The home page greets you with what's worth knowing: the weather, who's home, the bins for tomorrow, an open door, the next appointment. Next to the title stands a widget, and there are fourteen to pick from: your energy, a countdown, when to leave, a camera, any sensor you like. Swipe between them, or let the right one come forward by itself, like the camera when the doorbell rings.

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/widgets.webp" alt="The energy widget next to the title"><br><sub><b>Widgets</b> · your energy today, next to the title</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/widget-people.webp" alt="The household widget next to the title"><br><sub><b>Who's home</b> · and who's on the way</sub></td>
  </tr>
</table>

## Make it yours

Nova in light or dark, the solid Classic look, or a theme of your own. The theme editor sits next to your page: pick an accent, the glass, corners, shadow and font, and every change shows right away. A theme is a single CSS file, so you can share it, and the [theme gallery](https://damianeickhoff.github.io/HaCasa/themes/) has themes from others.

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/nova-light.webp" alt="Nova light"><br><sub><b>Nova light</b></sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/nova-dark.webp" alt="Nova dark"><br><sub><b>Nova dark</b></sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/classic-light.webp" alt="Classic"><br><sub><b>Classic</b></sub></td>
  </tr>
</table>

<img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/theme-editor.webp" alt="The theme editor next to a preview of the home page" width="100%">

## Set up next to your page

Settings and editing are one: your real page sits next to the settings, at computer, tablet or phone size, and nothing is saved until you press *Done*. Adding a card happens there too. Pick a device and its card already stands where it will go. Changed something you regret? *Earlier settings* puts one of your last 15 versions back.

Everyone who logs in to Home Assistant gets a dashboard of their own, and as an admin you can set one up for someone else, like the account of a wall tablet.

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/add-card.webp" alt="Adding a card in the side panel, with the new card's spot on the page"><br><sub><b>Add card</b> · next to the page, where it will go</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/card-settings.png" alt="A card's settings next to the page"><br><sub><b>Card settings</b> · every change shows on the card</sub></td>
  </tr>
</table>

## Every card opens up

Tap a card to switch it, hold it for the details: brightness and colour, the thermostat with every room's temperature, the weather for the coming hours and days, and the history of the last day.

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/popup-light.webp" alt="Light popup"><br><sub><b>Lights</b> · brightness, colour, colour temperature</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/popup-climate.webp" alt="Climate popup"><br><sub><b>Climate</b> · target, modes, presets</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/popup-weather.webp" alt="Weather popup"><br><sub><b>Weather</b> · hours, days, rain</sub></td>
  </tr>
</table>

## Movies, music and photos

Recently added movies and series from Plex, Jellyfin or Emby, your Music Assistant library with a real player, and the pictures in Home Assistant's media sources (Immich, Synology, Google Photos …). Each one is a home card and a page of its own.

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/library.png" alt="The Library page"><br><sub><b>Library</b> · continue watching, seasons and episodes</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/music.png" alt="The Music page"><br><sub><b>Music</b> · your library and what's playing, in any room</sub></td>
  </tr>
</table>

## Live landscapes and a screensaver

No photos? Pick a live landscape instead. It follows the real sun, moon and weather, animals wander through, and with the free Flightradar24 integration the real planes over your house fly across its sky. The same scenes make a screensaver, with a clock, your photos, the weather or the agenda on top.

<table>
  <tr>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/landscape.webp" alt="A room page over a live mountain landscape with planes in the sky"><br><sub><b>Live landscape</b> · with the planes overhead</sub></td>
    <td width="50%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/screensaver.jpg" alt="The screensaver with a lake landscape and a clock"><br><sub><b>Screensaver</b> · when nobody uses the screen</sub></td>
  </tr>
</table>

## And the rest of the house

Pages for your sensors (what needs attention first), energy, automations, security and the system. And on a phone, everything fits in your hand, with the menu at the bottom.

<table>
  <tr>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/sensors.png" alt="The Sensors page"><br><sub><b>Sensors</b> · attention first, then every room</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/energy.png" alt="The Energy page"><br><sub><b>Energy</b> · now, today per hour, biggest users</sub></td>
    <td width="33%"><img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/security.png" alt="The Security page"><br><sub><b>Security</b> · alarm, cameras, doors and locks</sub></td>
  </tr>
</table>

<img src="https://raw.githubusercontent.com/damianeickhoff/HaCasa/main/docs/assets/screenshots/phones.png" alt="HaCasa Nova on three phones: the kitchen, the home page and the climate popup" width="100%">

**Also in the box:** cards for nearly everything Home Assistant has (lights, plugs and power strips, covers, thermostats, media, locks, vacuums, appliances with their programme, cameras, groups, scenes and your own template cards), search, an alarm keypad, a doorbell popup, light scenes per room, guest and vacation modes, holidays and seasons if you like them, a performance mode for older wall tablets, and [several languages](https://damianeickhoff.github.io/HaCasa/extras/#language).

## Why a reboot?

HaCasa started as a set of button-card templates: a calm, good-looking dashboard that the whole household could use. It grew to almost 500 stars, and then it stalled, because every new device meant more YAML and every Home Assistant update risked breaking a template.

**HaCasa Nova** keeps the idea and throws out the YAML. It's a single JavaScript file that reads your home straight from Home Assistant, with no button-card, card-mod, layout-card or theme needed. The look comes from [Homio](https://github.com/iamtherufus/Homio) by iamtherufus: big photo backgrounds, frosted-glass cards, a pill navigation and a lot of breathing room. Nova rebuilds that design as a native panel and adds HaCasa's focus on being friendly for everyone in the house.

## Install

You need Home Assistant **2024.4 or newer**. HaCasa Nova can run as its own sidebar panel (recommended) or as a card inside a dashboard.

### 1. Download from the Marketplace

HaCasa Nova is in the Marketplace that Home Assistant 2026.11 and newer have built in. Go to **Settings → Marketplace**, search for **HaCasa Nova**, open it and choose **Download**. Reload your browser when Home Assistant asks.

Or click the button to open it straight away:

[![Open HaCasa Nova in the Marketplace of your Home Assistant.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=damianeickhoff&repository=HaCasa&category=plugin)

On an older Home Assistant with HACS it works the same way: open **HACS**, search for **HaCasa Nova** and choose **Download**.

<details>
<summary>Manual download</summary>

1. Download `hacasa-nova.js` from the [latest release](https://github.com/damianeickhoff/HaCasa/releases/latest).
2. Copy it to `/config/www/hacasa-nova/hacasa-nova.js`.
3. Use `/local/hacasa-nova/hacasa-nova.js` wherever the steps below say `/local/community/HaCasa/hacasa-nova.js`.

</details>

### 2a. Add it as a sidebar panel (recommended)

Add this to `configuration.yaml` and restart Home Assistant:

```yaml
frontend:
  extra_module_url:
    - /local/community/HaCasa/hacasa-nova.js   # loads the HaCasa logo icon for the sidebar

panel_custom:
  - name: hacasa-nova
    url_path: hacasa
    sidebar_title: HaCasa
    sidebar_icon: hacasa:logo
    module_url: /local/community/HaCasa/hacasa-nova.js
```

**HaCasa** now appears in the sidebar with the HaCasa logo. Open it and a short setup starts, with every choice showing on the page right away.

> 💡 Already have a `frontend:` section (for themes, for example)? Add `extra_module_url` to it instead of adding a second one. Without `extra_module_url` the panel still works; use `sidebar_icon: mdi:home-outline` then, because the logo icon only loads once the panel has been opened.

The icon works everywhere Home Assistant takes an icon, so `hacasa:logo` can also be used on your own cards.

### 2b. Or use it as a dashboard card (no YAML)

The Marketplace registers the file as a dashboard resource for you. Then:

1. **Settings → Dashboards → Add dashboard → New dashboard from scratch**, then open it.
2. Edit the dashboard, change the view type to **Panel (single card)**.
3. Add a card of type **HaCasa Nova** (or paste the YAML below).

```yaml
type: custom:hacasa-nova-card
```

Inside a card the rooms are routed through the URL hash (`#/kitchen`), so the dashboard URL itself never changes.

### 3. Add room photos (optional)

Put a photo per room in `/config/www/images/rooms/`, named after the area: `Living room` → `living-room.jpg` (`.jpeg`, `.png` and `.webp` work too). The home page uses `home.jpg`. You can also set a picture on the area in Home Assistant, or pick a photo, a live landscape or one of HaCasa's own backgrounds per page in the settings. Rooms without a photo get a calm gradient.

That's it. Everything else lives in the panel: **More → HaCasa settings**.

> 💡 **For the best experience**, make HaCasa Nova your start page and hide Home Assistant's sidebar. Both are one click per user; see [Best experience](https://damianeickhoff.github.io/HaCasa/best-experience/) in the docs, which also has tips for wall tablets.

## Documentation

The full guide is at **[damianeickhoff.github.io/HaCasa](https://damianeickhoff.github.io/HaCasa/)**: installation, the setup, every card and its settings, the built-in pages, themes, the optional theme for the rest of Home Assistant, and troubleshooting.

## Good to know

- **A dashboard per person** needs Home Assistant 2025.12 or newer. On older versions everything still works, and the settings stay per user.
- **Admin features.** Template cards and your own lines in the notification line use Home Assistant's template renderer, installing updates calls `update.install`, and the System page asks the Supervisor for host info. These need an administrator account; for other users those parts stay empty.
- **Font.** Hanken Grotesk is built into the file, so nothing is loaded from the internet. You can switch to your system font in the settings.
- **Languages.** Follows your Home Assistant language; see the [list of languages](https://damianeickhoff.github.io/HaCasa/extras/#language). Other languages fall back to English. Translations are welcome: each language is one file in [`src/lang/`](https://github.com/damianeickhoff/HaCasa/tree/main/src/lang), see [CONTRIBUTING](https://github.com/damianeickhoff/HaCasa/blob/main/CONTRIBUTING.md#translations).
- **Updated, but still the old version?** Browsers can hold on to the old file for a while. Press Ctrl + F5 once (Cmd + Shift + R on a Mac), or clear the cache in the app. From 3.2 on, HaCasa notices this and fetches the new version by itself.

## Community

- **Chat:** join the [HaCasa Discord](https://discord.gg/2Xgtqm8Xmw) for quick questions, beta testing and sharing your setup
- **Questions and help:** [Discussions → Q&A](https://github.com/damianeickhoff/HaCasa/discussions/categories/q-a)
- **Show your setup:** [Discussions → Show and tell](https://github.com/damianeickhoff/HaCasa/discussions/categories/show-and-tell)
- **Ideas:** [Discussions → Ideas](https://github.com/damianeickhoff/HaCasa/discussions/categories/ideas)
- **Bugs:** [open an issue](https://github.com/damianeickhoff/HaCasa/issues/new/choose); known issues are in [#158](https://github.com/damianeickhoff/HaCasa/issues/158)
- **Want to help?** See [CONTRIBUTING.md](https://github.com/damianeickhoff/HaCasa/blob/main/CONTRIBUTING.md)

## HaCasa v2 (legacy)

The original button-card based HaCasa is kept on the [`legacy`](https://github.com/damianeickhoff/HaCasa/tree/legacy) branch, with its releases up to v2.1.3. It is no longer maintained.

## Development

```bash
npm install
npm run watch            # rebuilds dev/build/hacasa-nova.js on every change
npx http-server .. -p 8097 -c-1
# open http://localhost:8097/<this folder>/dev/index.html
npm run deploy:dev       # a dev panel in your own Home Assistant, next to the installed one
```

`dev/index.html` runs the panel outside Home Assistant against a mock home (`dev/mock-hass.js`); add `?lang=nl` for Dutch. `dev/card.html?fresh` shows the card wrapper with the first-run setup. Icons are drawn by `dev/make-icons.mjs` and inlined into the bundle by `build.mjs`. See the [development guide](https://damianeickhoff.github.io/HaCasa/development/) for more.

## Credits

- **Design:** [Homio](https://github.com/iamtherufus/Homio) by [iamtherufus](https://github.com/iamtherufus). HaCasa Nova would not look the way it does without it.
- **HaCasa:** created by [Damian Eickhoff](https://github.com/damianeickhoff). HaCasa logo by [Fredrik Persson](https://github.com/fredrikpersson92).
- **Built with** [Lit](https://lit.dev). Icons are original, drawn for this project.
- **Made with AI assistance.** HaCasa Nova was written together with an AI coding assistant ([Claude Code](https://claude.com/claude-code)). The design decisions, the testing and the maintenance are mine; much of the code was written by the AI under my direction, which is why you'll see it credited in the commit history. It is also what made bringing HaCasa back possible at all.
- **And the community**, who kept asking about HaCasa long after it went quiet. This one is for you. 💜

## Not an official project

HaCasa Nova is an independent community project. It is not affiliated with or endorsed by Nabu Casa, Home Assistant or the Open Home Foundation.

## License

[MIT](https://github.com/damianeickhoff/HaCasa/blob/main/LICENSE). The Homio design credit and the license notices of what is bundled are in [NOTICE.md](https://github.com/damianeickhoff/HaCasa/blob/main/NOTICE.md).
