# Card settings

Open a card's popup and choose **⋯ → Card settings**, or tap a card while you [edit a page](rooms.md#edit-mode).

![Card settings next to the page](assets/screenshots/card-settings.png)

The settings open in the panel next to your page, and what you change shows on the card right away. **Undo** takes back one change at a time, **Done** saves them, and **Reset this card** puts the card back to how it started. What you rarely need is under **More options**. You can go from card to card by tapping the next one.

- On a **small tablet** the settings are in the sheet at the bottom, with the card in view above it.
- On a **phone**, and when you use HaCasa as a dashboard card, they are in a popup with a preview of the card and its own **Save**. While you edit a page that button says **Done**, and the card is saved with the rest.

Every card you changed is listed under **Settings → Cards → Cards you changed**, where you can open or reset it.

A small *std* marker on a choice means that is what the card gets when you choose nothing: the built-in behaviour, or what you set under **Settings → Devices and behaviour → Card defaults**. Picking the marked choice stores nothing, so the card keeps following the defaults.

## Appearance

| setting | what it does |
|---|---|
| **Name** and **icon** | your own name and icon (see [Icons](#icons)); empty = from Home Assistant |
| **Kind** (door, window and motion cards) | door, window, motion or general; use it when a sensor has no or the wrong device class |
| **Show** | name, the line under it, the state in the corner, and the battery of the device (bottom right) |
| **Show on** | *everywhere*, only on a *phone*, or only on a *tablet and computer*. Handy for the weather card, which a large screen already shows next to the title |
| **At night** | whether the card stays on the home page at night, when it [follows the situation](cards.md#all-shut-all-covers-and-lights) |
| **Bottom** | the extra row at the bottom; the choices depend on the card (brightness steps, colours, today, graph, timer, cost …) |
| card-specific options | colour tint and colours for lights, album art and linked player for media, mode buttons for thermostats, live stream for cameras, power sensor and appliance features for plugs |

## Icons

The button next to every icon field opens the icon picker, with HaCasa's own icons and all Material Design Icons. Icon packs you installed yourself, such as [Custom Brand Icons](https://github.com/elax46/custom-brand-icons) or Font Awesome, show up there too, each in its own tab. Type a pack's prefix to search only that pack, for example `phu:hue`.

HaCasa Nova doesn't come with other packs and doesn't download them. A pack has to be loaded when Home Assistant starts, so add its file under `extra_module_url` in `configuration.yaml`, unless it's an integration that does this itself:

```yaml
frontend:
  extra_module_url:
    - /local/community/custom-brand-icons/custom-brand-icons.js
```

Already have a `frontend:` section? Add the line to it. Then restart Home Assistant and reload the browser.

## Behaviour

**Tap** and **hold**: *toggle*, *open details* (the panel's popup), *Home Assistant dialog* or *nothing*.

**Confirm first** asks before the card switches something, with your own question if you like. Good for a pump or a freezer. Template cards have it too.

**Measure only**, on plugs, takes the switch button away and makes sure the card never switches. Use it for a fridge or a server whose use you only want to see.

## Action buttons

Up to three of your own buttons on light, switch, sensor, fan and lock cards. Each has a label, an icon, a service (`light.turn_on`; the field suggests the services of your Home Assistant) and optional JSON data. When the data has no `entity_id`, the card's own entity is used. The form checks that the JSON is valid.

## Advanced

Jinja templates, rendered live by Home Assistant:

| template | what it replaces |
|---|---|
| **State** | the text in the corner |
| **Subtitle** | the line under the name |
| **Bottom** | the bottom line (instead of the choice above) |
| **Visible (condition)** | whether the card is shown at all |

The visibility condition comes in two forms:

- **Simple:** an entity, a comparison (*is*, *is not*, *greater than*, *less than*) and a value — `binary_sensor.front_door` *is* `on`, `sensor.battery` *less than* `30`.
- **Template:** a Jinja template; the card is hidden when it renders `false`, `0`, `no`, `off`, `none` or nothing.

**Show when false** inverts either. A hidden card comes back in [edit mode](rooms.md#edit-mode), dimmed with a banner, so you can always reach its settings. Template cards have the same field in their definition. (Templates need an administrator account; for other users the card is simply shown.)

## The panel's own cards

Weather, calendar, waste, energy, scenes and the other cards of HaCasa itself have their own settings too. What only that card uses is set on the card, not under Settings:

| card | what you set there |
|---|---|
| **Weather** | the weather backdrop and the weather icons, what shows on the card, and the sources for warnings, UV, air quality and pollen |
| **Calendar** | which calendars this card shows |
| **Waste** | the style, the sensors and the colour of each bin |
| **Energy** | the sensors (administrators) |
| **Thermostat** | which thermostat is on the home page |
| **Security** | which alarm it shows |
| **Household** | who to leave out |
| **Scenes** | which scenes |
| **Birthdays** | which calendars, and how many days ahead |
| **Photos** | only with stars or a keyword, and how fast they change |
| **Planes** | route or list, how far away, the source, and where the planes fly |

The same list is under **Settings → Cards → The panel's own cards**, also for cards that aren't on a page.

## Template cards

A placed template card shows its **fields** here, so you can change the entity or threshold it was placed with, and its own name and icon.

## Card defaults

**Settings → Devices and behaviour → Card defaults** sets the same tap, hold, bottom and show options for a whole card type at once. A setting on a single card wins over the default.

## Hiding a card

**⋯ → Hide on this page** takes a card off the page it is on. In [edit mode](rooms.md#edit-mode), **Hidden cards** above the row brings it back.

## Buttons

A small design rule runs through the panel: **round buttons pick a value** (a mode, a brightness step, a colour), **square buttons do something** (play, stop, up, down).
