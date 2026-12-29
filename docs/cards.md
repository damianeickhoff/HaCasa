# Cards

Every entity in a room becomes a card. A card shows its icon top left, its state top right, the name and a short line in the middle, and an optional extra line at the bottom.

<div class="hc-gestures">
  <span><b>Tap</b>toggles lights and switches</span>
  <span><b>Hold</b>opens the details</span>
</div>

**Tap and hold.** By default lights and switches **toggle on tap** and open details on **hold**. Everything else opens details on tap. Media, covers and thermostats also have buttons right on the card. You can change all of this per card or per card type: see [Card settings](card-settings.md).

The cards below work: tap them and drag their bars, then open **Details** for what a card shows and the options that change it. Everything is written out in full further down this page.

<div class="hc-gal" data-hc-gallery data-liv-day="../assets/home/living-day.jpg" data-liv-eve="../assets/home/living-eve.jpg" data-house-day="../assets/home/house-day.jpg" data-house-eve="../assets/home/house-eve.jpg" data-art="../assets/home/abstract.jpg">
<div class="hc-kinds" aria-label="Jump to a card type">
  <a href="#lights"><span class="hc-kinds__well"><img src="../assets/cards/light.webp" alt=""></span><b>Lights</b></a>
  <a href="#switches-and-smart-plugs"><span class="hc-kinds__well"><img src="../assets/cards/plug.webp" alt=""></span><b>Switches and plugs</b></a>
  <a href="#media"><span class="hc-kinds__well"><img src="../assets/cards/media.webp" alt=""></span><b>Media</b></a>
  <a href="#climate"><span class="hc-kinds__well"><img src="../assets/cards/climate.webp" alt=""></span><b>Climate</b></a>
  <a href="#appliances" class="hc-kinds__more"><span>Appliances<br>Covers and fans<br>Locks and vacuums<br>Sensors and cameras</span><b>All card types →</b></a>
</div>
</div>

## Lights

<div class="grid2" markdown>
<figure markdown>
![Light card, on](assets/cards/light.webp)
<figcaption>On, with brightness steps</figcaption>
</figure>
<figure markdown>
![Light card, off](assets/cards/light-off.webp)
<figcaption>Off</figcaption>
</figure>
</div>

A thin vertical bar on the right sets the brightness (drag it; dragging to 0 turns the light off). The bottom line can show:

| bottom | shows |
|---|---|
| auto | brightness steps (25, 50, 75, 100) when the light is dimmable |
| steps | always the brightness steps |
| colors | colour dots; lights with only colour temperature get warm, neutral and cool |
| today | 24 hourly bars of when the light was on today |
| none | nothing |

## Switches and smart plugs

<div class="grid2" markdown>
<figure markdown>
![Switch card](assets/cards/switch.webp)
<figcaption>A plain switch</figcaption>
</figure>
<figure markdown>
![Plug card](assets/cards/plug.webp)
<figcaption>A plug with a power meter</figcaption>
</figure>
</div>

A switch toggles on tap. A switch whose device also reports **power** becomes a plug card: live watts big, kWh used today, and a three-hour sparkline. The bottom line can also be a **timer** (switch off after 15, 30, 60 … minutes), the **cost** today (set your price under *Settings → Connections → Energy*), or hourly **bars**. You can link a power sensor by hand when it lives on another device. For a fridge or a server, **Measure only** in the card settings takes the switch button away.

Where the timer runs:

<div class="hc-trio" markdown>
<div markdown>
<b>On the plug</b>

When it has its own countdown (many Tuya and Zigbee plugs: a `number.…countdown` entity on the same device). It keeps running whatever happens, and every device shows the time left.
</div>
<div markdown>
<b>In Home Assistant</b>

Once an admin has pressed *Settings → Devices and behaviour → Lights and plugs → Plug timers → Run them in Home Assistant*. That adds one script, `script.hacasa_nova_switch_timer`, which you can see in the script editor. The timer keeps running when you close the panel; a restart of Home Assistant stops it.
</div>
<div markdown>
<b>In the browser</b>

Otherwise: closing the panel stops the timer.
</div>
</div>

<div class="grid2" markdown>
<figure markdown>
![Power strip card](assets/cards/strip.webp)
<figcaption>A power strip: one button per outlet</figcaption>
</figure>
</div>

## Appliances

<div class="grid2" markdown>
<figure markdown>
![Appliance card](assets/cards/appliance.webp)
<figcaption>A dishwasher (Home Connect) with programme, progress and Stop</figcaption>
</figure>
</div>

Washing machines, dishwashers and dryers are recognised in two ways:

- a device that reports its own status (Home Connect, Miele, LG ThinQ …): the card shows the programme, progress, finish time and door, with a **Stop** button;
- a washer, dryer or dishwasher learned by [WashData](https://github.com/3dg1luk43/ha_washdata) (needs an area in Home Assistant): the card shows the program, progress, time left and when maintenance is due, and the popup has WashData's Pause, Resume, Unloaded and End cycle buttons. Support contributed by coasting24;
- a smart plug with a power meter: *busy* above a threshold (5 W by default, adjustable per card), *done* when it drops, *standby* otherwise.

## Media

<div class="grid2" markdown>
<figure markdown>
![Media card with artwork](assets/cards/media.webp)
<figcaption>Music with artwork</figcaption>
</figure>
<figure markdown>
![Media card for a TV app](assets/cards/media-app.webp)
<figcaption>A TV app without artwork gets the app's colours</figcaption>
</figure>
</div>

Artwork as the card background, title and artist, and previous / play-pause / next on the card. When the same TV appears through several integrations (Android TV, Cast, Bravia), they are merged into one card.

Players with sources that can't be switched off, like Sonos, get a **source button** next to the transport buttons. *Source button* in the card settings turns it on or off for any player.

## Climate

<div class="grid2" markdown>
<figure markdown>
![Climate card](assets/cards/climate.webp)
<figcaption>Current temperature, target, modes and the rail</figcaption>
</figure>
</div>

The current temperature big, the name below it, and a rail on the right to drag the target up and down (the knob shows the target). Under the name: the target, plus one extra item you pick under **Bottom line** in the card settings: humidity or the active preset (automatic), the time spent heating today, the outside temperature (from the weather entity), or nothing. On phones only that extra item is shown, at the bottom. HVAC modes sit in one row. Use **Visible modes** in the card settings to choose which buttons appear on the card. The detail popup keeps all available modes and shows fan speed, vertical swing and horizontal swing when the device supports them. Use **Room temperature** to show a separate temperature sensor on the card and in the popup. The climate entity still controls the setpoint, and its own reading is used when the selected sensor has no value.

## Covers and fans

<div class="grid2" markdown>
<figure markdown>
![Cover card](assets/cards/cover.webp)
<figcaption>Cover: up and down</figcaption>
</figure>
<figure markdown>
![Fan card](assets/cards/fan.webp)
<figcaption>Fan: the bar sets the speed</figcaption>
</figure>
</div>

- **Covers**: up, stop and down buttons; covers with a position also get the vertical bar. In the card's ⋯ settings, *Controls* keeps only the buttons or only the bar.
- **Fans**: vertical bar for speed, presets and oscillation in the popup.

## Locks, vacuums and humidifiers

<div class="grid2" markdown>
<figure markdown>
![Lock card](assets/cards/lock.webp)
<figcaption>Lock: tap to lock or unlock</figcaption>
</figure>
<figure markdown>
![Vacuum card](assets/cards/vacuum.webp)
<figcaption>Vacuum: start / pause and dock</figcaption>
</figure>
<figure markdown>
![Humidifier card](assets/cards/humidifier.webp)
<figcaption>Humidifier: target up and down</figcaption>
</figure>
</div>

## Sensors

<div class="grid2" markdown>
<figure markdown>
![Door sensor card](assets/cards/door.webp)
<figcaption>Door, with how long it has been open</figcaption>
</figure>
<figure markdown>
![Motion sensor card](assets/cards/motion.webp)
<figcaption>Motion</figcaption>
</figure>
</div>

Doors, windows, motion, smoke, leak and other binary sensors show their state and how long it has been that way ("Closed · since 08:51"). Their bottom line can show **today**: when they were active, as bars. Battery-powered sensors can show the battery level in the corner. A sensor with a missing or wrong device class gets the right card through **Kind** in its card settings.

**Value cards.** A plain sensor (temperature, humidity, power, a percentage, a text) does not get a card by itself; add one in [edit mode](rooms.md#edit-mode) → *Add card*. The number is shown large with its unit, the name under it, the kind in the corner and the last change at the bottom. Text sensors show their text instead. Tap for the details, hold for Home Assistant's dialog; action buttons and the template overrides work as on other cards.

## Cameras

<div class="grid2" markdown>
<figure markdown>
![Camera card](assets/cards/camera.webp)
<figcaption>A live snapshot</figcaption>
</figure>
</div>

A live snapshot that refreshes every few seconds without flicker; tap for the stream and the motion events of the last 24 hours.

## Home view cards

<div class="grid2" markdown>
<figure markdown>
![Attention card](assets/cards/attention.webp)
<figcaption>Attention: unavailable devices, low batteries, updates and notifications</figcaption>
</figure>
<figure markdown>
![Weather card](assets/cards/weather.webp)
<figcaption>Weather: now, today and tomorrow</figcaption>
</figure>
<figure markdown>
![Waste card](assets/cards/waste.webp)
<figcaption>Waste: which bin goes out, and when</figcaption>
</figure>
<figure markdown>
![Agenda card](assets/cards/agenda.webp)
<figcaption>Calendar: the next events; the popup is a week grid</figcaption>
</figure>
<figure markdown>
![Scenes card](assets/cards/scenes.webp)
<figcaption>Scenes: your favourite scenes as buttons</figcaption>
</figure>
<figure markdown>
![Energy card](assets/cards/energy.webp)
<figcaption>Energy: what matters now, and where the power comes from</figcaption>
</figure>
</div>

Attention, Weather, Household, Security and Calendar are on the home view by default, the last three when you have the entities for them. The others you add through *Add card*.

### Weather

The temperature is at the top left, with what it feels like and whether rain is coming. The icon is in the top right corner; in the realistic style you see the sky itself. At the bottom are **today and tomorrow** side by side, each with the high, the low and the chance of rain. It looks the same on a phone.

On the right stand the **UV index** (by day) and the **outdoor air quality**, each with a colour for how good or bad it is. While an official **weather warning** applies, it takes the place of the line about rain. They show when HaCasa has a source for them:

| | source |
|---|---|
| Weather warnings | the NL Weather integration (KNMI) or DWD |
| UV index | OpenUV, otherwise your weather entity |
| Air quality | an AQI sensor you choose |
| Pollen (in the popup) | DWD Pollenflug or Kleenex Pollenradar |

Each has its own switch in the card's settings, and you can pick another source there. The card's settings also have its look:

- **Weather backdrop**, behind the card and at the top of the forecast: *plain* (nothing, a card like the others), *simple* (a soft glow in the colour of the weather), *realistic* (that glow with clouds, rain and drops on the glass) or *drawn* (flat illustrations). With *drawn* you also choose the **weather sky**: in colour, or soft.
- **Weather icons**, on the card, in the forecast and on the screensaver: *realistic*, *simple* (lines) or *drawn*. A [weather widget](rooms.md#widgets-next-to-the-title) can have its own.

Tap the card for the [forecast](extras.md#weather).

### Calendar

Each calendar card chooses **its own calendars**, in its card settings. **Settings → Connections → Calendars** is the default for all of them: a card can hide one of those, or show one you left out there.

You can put more than one calendar card on the home page, for example one for work and one for the family.

### Waste

The card knows three styles, chosen in its settings:

- **On the kerb:** a small street with your bins in it.
- **One big bin:** the next bin, with the days to go.
- **Text only:** the day and the pickups after it, without a drawing.

<div class="grid2" markdown>
<figure markdown>
![Waste card, on the kerb](assets/cards/waste.webp)
<figcaption>On the kerb</figcaption>
</figure>
<figure markdown>
![Waste card, one big bin](assets/cards/waste-bin.webp)
<figcaption>One big bin</figcaption>
</figure>
<figure markdown>
![Waste card, text only](assets/cards/waste-plain.webp)
<figcaption>Text only</figcaption>
</figure>
</div>

The card shows each pickup for today and tomorrow. Open the popup to mark a bin as put out. On pickup day, you can mark it as brought in. The completed pickup leaves the card and stays in the popup for the rest of the day, where you can undo it. From 16:00 the evening before, the card reminds you which bins still need to go out.

By default, changes made by an administrator count for the household when shared profiles are available. Other changes count on the screens signed in as that user. In **Settings → Connections → Waste**, an administrator can use **Generate status helpers** to create and link a text helper for each unlinked waste type with its own pickup sensor. Save the settings to keep those links. If a previously generated helper still exists, generating again can reuse it. Under **Status helpers**, you can link, replace or unlink a helper per waste type. Use a separate helper per type, with a maximum length of at least 64 characters. This lets users with write access to the helper share the status, and lets Home Assistant automations read it. A sensor that lists several waste types in one schedule supports separate confirmations in HaCasa. Linking helpers requires an individual pickup sensor per type.

The helper stores a JSON object keyed by pickup date. New entries are arrays with the status (`pending`, `out` or `in`), time in Unix seconds and the Home Assistant user ID when available. Notification actions use a device ID if Home Assistant does not provide a user ID. Older helpers can contain a plain status for a date. An automation can read both formats:

```jinja
{% set entry = (states('input_text.gft_status') | from_json({})).get(now().date().isoformat(), 'pending') %}
{{ (entry if entry is string else entry[0]) == 'out' }}
```

With a status helper linked, an administrator can enable **Waste reminders** and choose Companion App devices and participating waste types. On Save, HaCasa creates missing Home Assistant automations. You can enable the two reminders independently and change their times (both default to 18:00 in Home Assistant). Press and hold a notification to mark its pickup, repeat it in an hour, or repeat a put-out reminder at 07:00 on pickup day. A snoozed reminder goes to the requesting device and runs while Home Assistant stays online. HaCasa labels the managed helpers and automations **HaCasa**. Text helpers used for reminders need a maximum length of 255 characters; HaCasa can update helpers created in Home Assistant's UI.

**Finding the pickups.** HaCasa finds the sensors and calendars of most waste integrations by itself, such as Afvalbeheer, Afvalwijzer, Waste Collection Schedule, Garbage Collection, Twente Milieu, ReCollect Waste, Ridwell and Abfall+. Sensors that hold a date and are named after waste work too. Found the wrong ones, or none? Choose them yourself, one sensor per kind of waste, in the card's settings or under **Settings → Connections → Waste**. Each kind has a name and a colour, and you can change both.

### Energy

One card that says what matters now: how much power comes **from the grid**, how much is **left over** and going back, or what the house **uses**. The bar shows where the power comes from: solar, battery or grid. Below it is what you used today.

It works with what you have. A smart meter alone is enough, and so are solar panels alone. With a smart meter and solar panels it can tell when you have power left over.

You choose the sensors while you add the card, or later in its settings. They are the same ones as under **Settings → Connections → Energy**, for the whole house, so only an administrator can change them.

!!! note "Where did the Solar card go?"
    The Energy card does its job since 3.2. If you had the Solar card on a page, the Energy card takes its place.

### Birthdays

Shows the next birthday and the two after it. The card only appears when there is one coming up within 30 days, or the number of days you set. Pick your birthday calendars in the **card's own settings** (add the card, or open it under *Settings → Cards → The panel's own cards*).

## More home view cards

Security and Household appear by themselves when the entities exist. The others are added through *Add card* and set up in their card settings.

<div class="grid2" markdown>
<figure markdown>
![Security card](assets/cards/security.webp)
<figcaption>Security: alarm, doors, windows and cameras</figcaption>
</figure>
<figure markdown>
![Household card](assets/cards/household.webp)
<figcaption>Household: who is home, away or on the way</figcaption>
</figure>
</div>

| card | shows | needs |
|---|---|---|
| **Security** | the alarm state, open doors and windows, locks and the number of cameras in one card; the popup arms the alarm, lists what is open, locks and unlocks, and shows every camera | an alarm panel or a lock |
| **Household** | everyone with their picture (grey when away), who is away and since when, the zone they are in, or *on the way · 12 km · 14 min* when the [Proximity](https://www.home-assistant.io/integrations/proximity/) integration or a travel-time sensor named after the person exists. In its settings you leave people out, such as a guest account | person entities |
| **List** | the first open items of a to-do list with a tick box each; the popup has the whole list, an add field and *Clear completed* | a `todo` entity (Home Assistant's shopping list counts); the card picks a shopping list by itself, another list is chosen in its card settings |
| **Timers** | running timers counting down, with +5 / +15 / +60 minutes; idle timers start from the card or the popup | `timer` helpers |
| **Car** | the charge as a ring, the range, charging power and when the battery is full; a start / stop button when a switch is set | the battery sensor, the rest optional (card settings) |
| **Planes** | the planes over your house. *Route* shows the nearest one with how far along its way it is, *List* the three nearest; with nothing overhead it says which one passed last. See [Planes](#planes) | the Flightradar24 integration |
| **New in the library** | recently added films and series, or what you were watching | a media server, see [Library](pages.md#library) |
| **New in music** | your music library, or what is playing | Music Assistant, see [Music](pages.md#music) |
| **Photos** | your photos as a slideshow in a card | a photo source, see [Photos](pages.md#photos) |
| **Actions** | [your own buttons](#actions-card) | nothing |
| **Garden** | watering zones as buttons, the next run and today's rain | switches or valves per zone (card settings) |

### Actions card

A card with your own buttons. Each button has a name, an icon, an entity and an action. Leave the action empty for what makes sense: toggle a light or switch, start a script, run an automation. You see the card while you set it up.

### Planes

The planes that fly over your house, live. Tap the card, or a plane in a live landscape, for the overview: a **radar** with everything in the air around you, and for each plane the route, height, speed, distance and where to look.

It needs the free [Flightradar24 integration](https://github.com/AlexandrErohin/home-assistant-flightradar24) from HACS. Set its **radius to 60000 metres**: its own default of 1000 metres shows next to nothing.

<div class="grid2" markdown>
<figure markdown>
![Planes card](assets/cards/planes.webp)
<figcaption>Planes: the nearest one</figcaption>
</figure>
</div>

In the card's settings you choose *Route* or *List*, how far away a plane still counts, and whether the [planes also fly in the live landscape](photos.md#real-planes), behind your pages and in the screensaver.

### Air quality

**Air quality** is a room card: a room with a CO₂, VOC, fine dust (PM2.5 / PM10), AQI, NO₂ or ozone sensor gets one, with up to four readings rated good / so-so / poor, a one-line advice ("CO₂ is high: open a window") and the humidity. It can be placed on the home view too through *Add card → Air quality*.

## All shut?, All covers and Lights

Three home view cards you can add with *Add card*, or that come by themselves with **Home page follows the situation** (*Settings → Home page → Situation*):

- **All shut?** lists what is still on or open: lights, doors and windows, covers, media and running appliances. One button switches the lights and media off. You can leave single items out.
- **All covers** moves every cover up, stops them or moves them down.
- **Lights** shows how many lights are on, and switches them all off.

With the situation on, the home view puts first what matters now: the weather, agenda and waste in the morning; covers, lights and scenes in the evening; *All shut?* and security at night; security and energy when nobody is home. At night the photo dims and only *All shut?*, security, the climate and cameras stay, plus cards you set to show at night in their ⋯ settings.

## Groups

A group combines several lights, or several switches, plugs and fans, into one card, placed in a room or on the home view (*Add card → Group*). A group is either a **light group** or a **plug group**; the kind decides which entities you can pick as members.

Three styles: *tiles* shows a chip per member that toggles that one (with more members the row scrolls sideways, and *Tile size* S, M or L sets how big they are); *list* shows the members as rows; *counter* shows how many are on as a big number with a progress line and the names of the lit members under it.

A light group gets the light card's bottom line: **Bottom** in the card's ⋯ settings offers *brightness steps* and *colours* (colour dots or warm / neutral / cool white, depending on what the members support), and a tap sends that to every light in the group. Groups also take the tap and hold behaviour and up to three action buttons like any other card; an action button without an `entity_id` targets all members.

The group's popup lists the members; a tap toggles one, holding it opens that light, fan or switch in its own popup (with an arrow back to the group). A light group with dimmable lights also gets a brightness slider there: *together* moves every light at once, *per light* shows one slider under each light. Switch from brightness to **colour temperature** to make all of them warmer or cooler, together or per light.

## Graphs

**Add card → Graph** adds a card with a line of one numeric sensor (temperature, humidity, power, …) over the last 3 hours to 7 days. It can stand in a room or on the home view. The corner shows the current value, the line under it the trend, and the subtitle the average and the range for the period. Tapping opens the Home Assistant history dialog of the sensor. Name, icon and tap behaviour can be changed per card like on any other card.

Door, window and motion cards can take the same layout: set **Bottom** to *graph (on/off line)* in the card's ⋯ settings (or for all of them under **Settings → Devices and behaviour → Card defaults**). The line then steps between off and on over the last 24 hours, with today's total on the bottom line.

## Light scenes

<div class="grid2" markdown>
<figure markdown>
![Light scenes card](assets/cards/presets.webp)
<figcaption>Light scenes: save and recall the room's lights</figcaption>
</figure>
</div>

A room with lights can have a **Light scenes** card: add it through *Add card*. Save the current state of the room's lights (on/off, brightness, colour) as a preset and recall it with one tap.

## Template cards

<div class="grid2" markdown>
<figure markdown>
![Template card](assets/cards/template.webp)
<figcaption>A template card showing the weather state</figcaption>
</figure>
</div>

**Settings → Cards → Template cards** is a **library** of cards whose text, label and visibility condition are **Jinja templates**, rendered live by Home Assistant. A template gets a name, an icon and a tap action (details, toggle, a service call or navigation). The entity is not part of the template: you pick it when you place the card, and write `$entity` wherever it goes:

```jinja
{{ states('$entity') | int }} days        ← text
{{ states('$entity') | int < 10 }}        ← visible
```

Under **Filled in when placing** you mark which fields (text, label, visibility) the card asks for when it is placed; what you type in the template is then the example. You place a template through [edit mode](rooms.md#edit-mode) → **Add card → Template**: pick the entity, fill in the asked fields, done. The same template can be placed as often as you like; each copy keeps its own values, name and icon in its card settings.

You do not have to go through the settings page: **Add card → Template → New template card** writes a template right there, with a choice between **once, only here** (the definition travels with that one card; its texts are edited in the card settings) and **in my library too** (saved as a reusable template as well). Template cards that were pinned to a page before 3.1 are moved to that page's cards automatically.

!!! note
    Templates are rendered by Home Assistant's template websocket, which needs an administrator account.
