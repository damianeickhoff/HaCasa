# Room photos

Photos are what make HaCasa Nova feel like your home. Each room page, and the home view, shows a full-screen photo behind the cards.

## Where the panel looks

For every room, in this order:

1. A photo chosen for that page in the panel (**hold the page title**, or **Settings → Pages**).
2. The **area picture** set in Home Assistant (**Settings → Areas → the area → picture**).
3. The **default background** (**Settings → Pages → Default background**). Out of the box that is a photo per room: a file in `/config/www/images/rooms/` named after the area. The name is made lower case with hyphens: `Living room` → `living-room.jpg`. The panel tries `.jpg`, `.jpeg`, `.png` and `.webp`, and also the area's id (handy when you renamed an area).
4. Nothing found: a calm gradient.

The home view works the same way: its own photo if you chose one, otherwise the default background (`/config/www/images/rooms/home.jpg` with a photo per room).

To let a page follow the default again, set **Background → Kind of background** to **Default**, or remove its photo with the ×.

Files in `/config/www/` are served by Home Assistant under `/local/`, so `/config/www/images/rooms/kitchen.jpg` is `/local/images/rooms/kitchen.jpg` in the settings.

## HaCasa's own backgrounds

No photo at hand? The photo picker has **Abstract** (soft colour fields, light and dark) and **Gradients**. They move slowly: the colours drift through each other. For a still picture, switch off **Moving background** in the page's background settings, or in the default background for every page that follows it. They also stand still with **Animations** off, in performance mode, and when the device asks for reduced motion.

Or pick a **live landscape** (the tab **Landscape**): mountains, a lake, dunes or a city, drawn or realistic. The sun and the moon stand where they really are at your home, the weather is the weather outside, and now and then an animal passes by. With **Moving background** off it stands still, but it keeps following the hour and the weather.

## Photos that change

In the page settings (**hold the page title**) you choose under **Background** how the photo behaves. The default background has the same choices, except lights and effects:

- **One photo:** always the same photo, as above.
- **Day and night:** a second photo after sunset, or in dark mode.
- **By time of day:** a different photo for each part of the day. Add a start time and a photo for each one, for example `07:00` a morning shot, `18:00` an evening shot and `22:00` a night shot. The panel shows the photo with the latest start time before now. Before the first one of the day, the last one of the evening stays on.
- **Lights and effects:** a second photo of the same view with the lights on fades in while a light is on in that room (on the home view: anywhere at home). On top you can place small effects tied to an entity, such as a glow for a running washing machine, a flickering screen for the TV, sound waves for a speaker or a ring for a motion sensor. Tap **Choose spot** and then the place on the photo.

## Brightness, blur and crop

Under the photo, in the page settings and in the default background:

- **Photo brightness:** a slider from 20% to 150%. 100% is the photo as it is.
- **Blur photo:** a slider from 0 to 40 px, for a calmer picture behind the cards.
- **Crop:** which part of the photo stays in view: middle, top or bottom.

The preview follows while you drag. The round arrow puts a slider back to its default. A page that follows the default background takes the default's values until you move its own slider.

## Tips

- **Landscape, 1600 to 2400 px wide** works best. The panel darkens the photo so white text stays readable.
- **Evening shots** with warm lights on look great with the glass cards.
- **Change the folder** under **Settings → Pages → Default background**: type a path with `{slug}` in the photo picker. `{slug}` is replaced by the room's name.
- A replaced photo shows up after a reload (the panel adds an hourly cache-buster).
