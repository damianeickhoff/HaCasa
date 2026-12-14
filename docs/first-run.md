# First run

The first time you open HaCasa Nova, a four-step setup appears. Every step can be skipped, and everything can be changed later under **More → HaCasa settings**.

![Setup wizard](assets/screenshots/wizard.png)

1. **Welcome**: language (automatic follows your Home Assistant profile, or pick one of the [languages](extras.md#language)) and the title shown top left.
2. **Rooms**: tick the areas that should become rooms. Their order is the order of the navigation; you can change it later under **Settings → Appearance → Top bar**.
3. **Home page**: the weather entity, thermostat, alarm panel, and the power and energy sensors for the home view. Left empty, the panel picks the first of each it finds.
4. **Photos**: where room photos live. See [Room photos](photos.md).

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

**Settings → Backup and about → Setup assistant** runs the wizard again. It only changes what you fill in. **Reset everything** on the same page clears your settings.
