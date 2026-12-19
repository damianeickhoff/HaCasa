# First run

The first time you open HaCasa Nova, a short setup opens next to your page, or at the bottom on a phone. Every choice shows on the page right away, and nothing is saved until you tap **Done**. **Skip** on the first step leaves everything at the default, and you can change it all later under **More → HaCasa settings**.

![The setup next to the page, at the step for the background](assets/screenshots/wizard.png)

1. **Welcome**: language (automatic follows your Home Assistant profile, or pick one of the [languages](extras.md#language)) and the title shown top left. Already have a dashboard on another Home Assistant? Restore your [settings file](settings.md#settings-file) here and you're done.
2. **Look**: the Nova or the Classic style, and the colour mode: dark, light, automatic with Home Assistant, or with the sun. Your own colours and themes others made are under **Settings → Appearance** later, see [Themes](themes.md).
3. **Rooms**: the areas that get a page of their own. Leave it as it is and every area with devices has one, also the areas you add later. With two or more floors in Home Assistant you also choose whether the menu bar shows your rooms or your floors.
4. **Background**: a photo per room, one photo for every page, a live landscape that follows the sun and the weather at your home, or calm colours. Photos you can pick or upload right there; a picture you gave an area in Home Assistant is used by itself. See [Room photos](photos.md).
5. **Home page**: the weather, thermostat and alarm that HaCasa found, so you only change what isn't right, and the sensors for the energy card.
6. **Extras**: a few things that are off by default, such as the [screensaver](extras.md#screensaver), holidays and seasons, the bell with notifications and performance mode for a slow tablet. You only see what fits the device you're on and what you have in Home Assistant.

The setup is there once for the whole house. Someone else who logs in later gets a dashboard with all rooms right away. If you'd rather give them yours to start with, see [A dashboard per person](#a-dashboard-per-person).

## How rooms are built

A room is a Home Assistant **area**. Every entity assigned to that area, directly or through its device, is placed on the room page as a card. To move a lamp to another room, change its area in Home Assistant.

Entities with the *diagnostic* or *config* category are left out (except batteries, which feed the Attention list). Room temperature and humidity come from the area's temperature and humidity sensors.

If you use **floors** in Home Assistant, the navigation can group rooms per floor: **Settings → Appearance → Top bar → Navigation → per floor**.

## A dashboard per person

Everyone who logs in to Home Assistant has a dashboard of their own: theme, pages, photos, cards and the start of the home page. Those settings are kept in Home Assistant, so they follow you to every phone, tablet and browser where you log in, and survive updates of the panel.

What belongs to the house is set once, by an administrator, and counts for everyone: the connections (energy, calendars, waste, media), the doorbell, modes, template cards and the name of your home.

As an administrator you can also set up someone else's dashboard, for example that of a wall tablet, start it as a copy of yours, or save a change for everyone. Screens that are already open follow within a few seconds. See [Who sees which settings](settings.md#who-sees-which-settings). This needs Home Assistant 2025.12 or newer; before that, every user has a full set of settings of their own.

To take a setup to another Home Assistant, use the [settings file](settings.md#settings-file).

## Running it again

**Settings → Backup and about → Setup assistant** takes you back to your home page and runs the setup again, with your own choices filled in. It only changes what you touch, and closing it changes nothing. **Reset everything** on the same page clears your settings.
