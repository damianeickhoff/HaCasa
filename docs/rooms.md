# Home view and rooms

## Navigation

The bar at the top lists your rooms and **More** (the built-in pages and settings). Rooms that don't fit go under **+n** at the end. The search icon finds rooms, pages and devices. On the right: who is home, the alarm state and the clock. You can change those buttons and add two more, see [The top bar](settings.md#the-top-bar).

On phones and tablets the rooms live in the bar at the bottom: *Home*, the current room (tap it for the list of rooms, or the floors with their rooms when navigation is set to floors), two shortcuts of your choice if you like, *More* and a search button. The cards become a two-column grid. Prefer the menu at the top? See [Phone menu at the top](extras.md#phone-menu-at-the-top).

- **Swipe** left or right on a room page (outside the cards) for the next or previous room.
- **Scroll** the card strip with the mouse wheel, by dragging, or by touch.
- **Hold a page title** to edit that page.

## Home view

![Home view](assets/screenshots/home.png)

From top to bottom:

- **Date, indoor temperature and humidity.** The average of all rooms, or the sensors you choose in the [page settings](#page-settings).
- **Greeting.** Changes with the time of day, or set your own per page.
- **Notification line.** Rotates through what is worth knowing: waste pickup, the next appointment, an open door, a playing speaker, a running appliance, active modes, and your own lines (plain text or Jinja templates). On a phone these are in the [bell](extras.md#on-a-phone) at the top instead.
- **Status pills.** Lights on, doors and windows open, items needing attention. See [Status pills](#status-pills).
- **Quick actions.** Your own buttons: a scene, a script, toggle something, all lights off, media off. Optionally with a confirmation.
- **Weather.** Current conditions with a heads-up when rain is coming; tap for the [forecast](extras.md#weather). Or another [widget](#widgets-next-to-the-title).
- **Cards.** By default: Attention, Weather and Household, plus Security (with an alarm or a lock) and Calendar (with a calendar). Everything else (thermostat, a media player, waste, scenes, energy, list, timers, car, planes, garden, groups, graphs, templates) you add yourself through [edit mode](#edit-mode) → *Add card*, and remove again with the bin.
- **Motion bar.** Shows where motion is detected right now. On a phone it is a small pill above the menu bar; tap it to go to that room.

## Room pages

![Room page](assets/screenshots/room.png)

Each room shows its photo, its temperature and humidity, a notification line for that room (lights on, open windows, what is playing) and, by default, a card for every light, plug (switches, power strips, plugs with a meter), cover and motion sensor in the area that is reachable. Everything else in the area (thermostat, media, fans, locks, doors and windows, cameras, scenes, light scenes, air quality …) you add through [edit mode](#edit-mode) → *Add card*, where the room's own entities are listed first, and remove with the bin. Devices that are unavailable are left out; when that empties the page, it says how many there are. To keep them on the page, dimmed, turn off *Hide unavailable devices* under *Page settings → Cards* of that room. A room with nothing to show by default and nothing added is left out of the navigation until you list it under *Settings → Appearance → Top bar*. See [Cards](cards.md) for each type.

## Widgets next to the title

On a large screen there is room next to the title. The home page shows the weather there. You can put something else there, on rooms too: up to **six widgets per page**. Set them under **Page settings → Widget**.

| widget | shows | needs |
|---|---|---|
| **Weather** | the weather now and the next hours | a weather entity |
| **Today** | the next appointment and the day around it | a calendar |
| **Countdown** | the days until something nice | a date of your own, a holiday, or your birthday calendar |
| **Leave on time** | when to go, and how long you have | a fixed time, or the next appointment that has a location; and how long the trip takes, in minutes or from a travel time sensor |
| **Energy** | using or giving back, per hour | the sensors under **Settings → Connections → Energy** |
| **Climate** | the temperature of up to four rooms | temperature sensors in rooms |
| **Air** | CO₂, humidity and pollen | a room with an air sensor |
| **Household** | who is home and who is on the way | person entities |
| **All shut?** | what is still on or open | nothing |
| **Running now** | appliances and timers | an appliance that reports its state, or a timer |
| **List** | groceries or any other list, to tick off | a to-do list |
| **Now playing** | music and films, with controls | a media player |
| **Camera** | a live picture | a camera; the doorbell by default |
| **Your own sensor** | any sensor, large, with its history | a sensor |

The first widget in the list is the usual one. With more than one you **swipe** between them, or tap the dots. A widget that has nothing to show is left out; the settings say what it is missing.

The weather widget has two settings of its own: **Forecast** shows or hides the bar with the next hours and tomorrow, and **Weather icons** picks another style than the weather card has.

On a phone the spot is off. Switch on **Also on phones** for one compact row under the buttons.

### The right one by itself

Switch on **The right one by itself** and a widget comes forward when it matters, with a short line under it that says why:

1. **Camera:** for two minutes after the doorbell rings.
2. **Leave on time:** from half an hour before you go.
3. **Your own sensor:** past the limit you set.
4. **All shut?:** from 22:00, when something is still on or open. You can change the hour.
5. **Today:** from an hour before the appointment.
6. **Running now:** when the appliance or timer is nearly done, or just finished.
7. **Air:** when the air in a room is poor.
8. **Household:** when someone is on the way home.
9. **Now playing:** while something plays.
10. **Energy:** when you have power left over.
11. **Weather:** at the start of the day, from 5:00 to 9:00.

When more than one applies, the highest in this list wins. When none does, you see the usual one.

Swiping always works, and what you picked stays for ten minutes. You choose which devices do this, and each widget has its own switch **Comes forward by itself**. The slider **Try a time of day** shows in the preview what you would see at another hour.

## Status pills

The pills under the greeting show what is going on: lights on, doors and windows open, things that need attention. Tap one for the list.

Administrators change a pill by **holding** it, or by tapping it in edit mode. The **+** after the last one adds a pill: your own text (or a Jinja template), an icon, an entity, when it shows, and what a tap does.

A pill can also stand for a **group**. Set **Tap** to *list* and pick domains, states, an area, a label, or exactly the entities you want. The pill then shows the count, such as "3 open", and hides when nothing matches. A tap shows the list, with an optional button for all of them, such as *Close all*.

## Edit mode

Administrators can arrange a page in place: hold the page title, or choose **More → Edit room** (or *Edit home view*). The page opens next to its settings, with buttons on every card:

- The **pill on the top edge of a card** has a handle to drag it, arrows to move it one place, and a button to hide it. A card you added yourself has a bin instead.
- **Hidden cards**, above the row, shows how many are hidden on this page. Tap it to see them and bring them back.
- **Add card**, next to it, adds something new. See [Adding a card](#adding-a-card).
- **Tap a card** for its [card settings](card-settings.md).
- **Tap the title or an empty spot** for the [page settings](#page-settings), and the top bar for what is in it.
- A card that is hidden by its condition stays in view here, so you can always reach its settings. A card marked *Temporary* was put there by [Dynamic](settings.md#dynamic).

Nothing is saved until you press **Done**.

On a **phone** you see the whole page, with one bar at the bottom: undo, your changes, *Cancel* and *Done*. The page settings open in a popup, from the button next to *Add card* or a tap on the title.

### Adding a card

**Add card** takes you through three steps: pick a kind, pick the device, set it up. The **search box** also finds your devices by name, so you can skip the first step. Nothing lands on the page until you press **Add**.

- **Devices:** light, switch or plug, door or window, motion, on/off sensor, value (any sensor), media, thermostat, shutter or curtain, fan, lock, camera, other. Devices of this room that don't have a card yet come first.
- **HaCasa cards:** weather, calendar, waste, energy, attention, security, household, list, timers, planes, photos, the library and music, scenes, and more. Also a new **group**, **graph** or **actions card**. See [Cards](cards.md).
- **Your own cards:** a [template card](cards.md#template-cards) from your library, or a new one.

On a computer or a large tablet the steps are in the panel next to your page. A dashed spot shows where the card goes. Point at a device to see its card there. While you set it up the card already stands on the page, and you pick its place with the arrows or by dragging it. What you rarely need is under **More options**.

On a small tablet the steps are in the sheet at the bottom. On a phone, and when you use HaCasa as a dashboard card, they are in a popup with a preview.

Is the device in another room, or in none? Then you choose where it belongs:

- **Only in HaCasa** (default): the card goes on this page and nothing changes in Home Assistant. With **Hide in** the other room it doesn't show in both.
- **Change the area in Home Assistant** (administrators): moves the device to this area for every dashboard, automation and voice assistant.

A plain sensor (temperature, power, a text) becomes a **value card**: the number large, the name under it and the last change at the bottom.

## Page settings

Every page has its own settings. Open them from edit mode, with the gear under **Settings → Pages**, or by holding the page title if you're not an administrator.

| group | what you set there |
|---|---|
| **Header** | the title, which temperature and humidity sensors count (or *None* to hide them), extra readings such as air quality or a sensor outside your limits, your own lines, and the status pills |
| **Widget** | what stands [next to the title](#widgets-next-to-the-title) |
| **Background** | a photo, a [live landscape](photos.md#a-live-landscape) or [photos that change](photos.md#photos-that-change), brightness, blur and overlay, weather on the page, and *Use for all pages* |
| **Cards** | one or two rows, which cards show and in which order, and for a room *Hide unavailable devices* |
| **Notification line** | which kinds of messages appear, and *When*: always, only when someone is home, or only when nobody is. In a room you can also leave out single sensors. On a phone the messages are in the [bell](extras.md#on-a-phone) |
| **Dynamic** | which of the [Dynamic](settings.md#dynamic) features work on this page |

**Custom lines** are your own messages in the line under the title: plain text, or a Jinja template that Home Assistant renders live.

**Reset this page** puts everything back to how it started.
