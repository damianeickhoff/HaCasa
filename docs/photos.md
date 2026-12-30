# Room photos

Photos are what make HaCasa Nova feel like your home. Each room page, and the home view, shows a full-screen photo behind the cards.

## Where the panel looks

For every room, in this order:

1. A photo chosen for that page in the panel (**hold the page title**, or **Settings → Pages**).
2. The **area picture** set in Home Assistant (**Settings → Areas → the area → picture**).
3. The **default background** (**Settings → Pages → Default background**). Out of the box that is a photo per room: a file in `/config/www/images/rooms/` named after the area. The name is made lower case with hyphens: `Living room` → `living-room.jpg`. The panel tries `.jpg`, `.jpeg`, `.png` and `.webp`, and also the area's id (handy when you renamed an area).
4. Nothing found: a calm gradient.

The home view works the same way: its own photo if you chose one, otherwise the default background (`/config/www/images/rooms/home.jpg` with a photo per room).

The **brightness**, **blur** and **overlay** of the default background count on every page, also on one with its own photo or an area picture, unless you set them for that page. The crop belongs to the picture, so it only counts where a page shows the default's picture.

A phone, a tablet and a computer can each have [their own backgrounds](settings.md#a-look-per-kind-of-device).

To let a page follow the default again, set **Background → Kind of background** to **Default**, or remove its photo with the ×.

Files in `/config/www/` are served by Home Assistant under `/local/`, so `/config/www/images/rooms/kitchen.jpg` is `/local/images/rooms/kitchen.jpg` in the settings.

## Choosing a photo

**Choose** or **Change** next to a photo opens the photo picker. Its tabs:

- **My media:** Home Assistant's media folder, with thumbnails. Administrators can **upload** one or more photos into the folder that is open, and make a **New folder**. The folder is created with the first photo you put in it, which needs Home Assistant 2025.10 or newer.
- **Rooms:** the photos in `/config/www/images/rooms`, the area pictures from Home Assistant, and the photos **in use on your pages**.
- **Abstract** and **Gradients:** [backgrounds from HaCasa itself](#hacasas-own-backgrounds).
- **Path or URL:** type the address of a photo yourself.

**Use for all pages**, in the background settings of a page, puts the same background on the home page and every room when you save.

## HaCasa's own backgrounds

No photo at hand? The photo picker has **Abstract** (soft colour fields, light and dark) and **Gradients**. They move slowly: the colours drift through each other. For a still picture, switch off **Moving background** in the page's background settings, or in the default background for every page that follows it. They also stand still with **Animations** off, in performance mode, and when the device asks for reduced motion.

## A live landscape

Set **Kind of background** to **Landscape** for mountains, a lake, dunes or a city. The sun and the moon stand where they really are at your home, the weather is the weather outside, and now and then an animal passes by. You get the same options as for the screensaver: the scene, whether it follows the weather, and how often animals come by. On a computer, **Try it** shows another hour, other weather or an animal in the preview; none of that is saved.

With **Moving background** off it stands still, but it keeps following the hour and the weather. [Performance mode](settings.md#performance-mode) does the same.

The landscape is drawn at the full resolution of your screen. A device that can't keep up gets a smaller drawing by itself, and tries again a day later.

### Real planes

With the free [Flightradar24 integration](https://github.com/AlexandrErohin/home-assistant-flightradar24) from HACS, the planes that fly over your house cross the sky of the landscape, on your pages and in the screensaver. Set the **radius** of the integration to 60000 metres.

Each plane crosses at its own pace: airliners in the colour of their airline, small planes and helicopters, with their lights on after dark. Military ones have their own look. There are three at most at a time (two on a phone), so the landscape stays the picture. The nearest one shows its flight number and where it comes from and goes to. Tap a plane for the overview with the radar.

Military planes are recognised by their transponder address, callsign and type. Many of them aren't on Flightradar24, so you won't see them all.

Which label they get, and whether they fly behind your pages or in the screensaver, is in the settings of the [planes card](cards.md#planes) (*Settings → Cards → The panel's own cards → Planes*). You don't need the card on a page for it.

## Holidays and seasons

Your dashboard can dress up for a holiday and change along with the seasons. Both are off until you switch them on under **Settings → Appearance → Holidays and seasons**. The options of a live landscape have a button that goes there too.

| holiday | shows | on by itself |
|---|---|---|
| Halloween | 24 – 31 October | yes |
| Sinterklaas | 15 November – 5 December | in the Netherlands |
| Christmas | 6 – 26 December | yes |
| New Year | 31 December and 1 January | yes |
| Valentine's Day | 14 February | yes |
| Easter | Good Friday – Easter Monday | yes |
| King's Day | 27 April (26 April when the 27th is a Sunday) | in the Netherlands |

"In the Netherlands" follows the country you set in Home Assistant. Every holiday has its own switch, so you can turn on any of them anywhere.

**Seasons** bring blossom and flowers in spring, sunflowers in summer, mushrooms and falling leaves in autumn and bare trees in winter.

Under **Where** you choose the places, each with its own switch:

- **Live landscapes**, as a background and as the screensaver.
- **Other backgrounds**: your own photo, abstract or plain.
- **On the cards**: figures and a little snow, grass or leaves on your cards. Only on holidays, never for a season.
- **In the corners of the screen**: a branch of the season, or decorations for the holiday.
- **Garland under the top bar**: only on holidays.
- **Greeting and logo**: a wish on the day itself, and a hat on the logo.

Everything follows the real time and weather. The moon stands where the real one is, in its real phase; around Halloween it is big and orange. There is only frost when it freezes, a snowman when it snows, and the fireworks wait for the dark.

**Take a look** shows any holiday or season in the preview, with a slider for the time of day. Your dashboard doesn't change by it.

With **Animations** off or in performance mode, nothing falls or flies.

## Photos that change

In the page settings (**hold the page title**) you choose under **Background** how the photo behaves. The default background has the same choices, except lights and effects:

- **One photo:** always the same photo, as above.
- **Landscape:** a [live landscape](#a-live-landscape) instead of a photo.
- **Day and night:** a second photo after sunset, or in dark mode.
- **By time of day:** a different photo for each part of the day. Add a start time and a photo for each one, for example `07:00` a morning shot, `18:00` an evening shot and `22:00` a night shot. The panel shows the photo with the latest start time before now. Before the first one of the day, the last one of the evening stays on.
- **With the weather:** a different photo for clear, cloudy, rain, snow and fog. Tap **+ weather**, pick the weather and a photo, and if you like the part of the day: morning, by day, evening or night. A photo for this part of the day goes before one for all day. Without one for the morning or evening, the photo for the day or the night shows, and in fog the cloudy one. When nothing fits, the page's own photo at the top stays. It follows the weather entity of the home page and Home Assistant's sun.
- **Lights and effects:** a second photo of the same view with the lights on fades in while a light is on in that room (on the home view: anywhere at home). On top you can place small effects tied to an entity, such as a glow for a running washing machine, a flickering screen for the TV, sound waves for a speaker or a ring for a motion sensor. Tap **Choose spot** and then the place on the photo.

## Brightness, blur, crop and overlay

Under the photo, in the page settings and in the default background:

- **Photo brightness:** a slider from 20% to 150%. 100% is the photo as it is.
- **Blur photo:** a slider from 0 to 40 px, for a calmer picture behind the cards.
- **Crop:** which part of the photo stays in view: middle, top or bottom.
- **Overlay:** the veil between the background and the cards. *From the theme* is the dark (or light) veil that keeps the text readable. *Custom* is a colour of your own with its opacity, from 0% to 100%. *Off* shows the background as it is, so check that the text still reads well. To change it for every page at once, set it in your [theme](themes.md): the last one you choose counts, and a page's own overlay always goes first.

The preview follows while you drag. The round arrow puts a slider back to its default. A page that follows the default background takes the default's values until you move its own slider.

## Tips

- **Landscape, 1600 to 2400 px wide** works best. The panel darkens the photo so white text stays readable; you can change that with **Overlay**.
- **Evening shots** with warm lights on look great with the glass cards.
- **Change the folder** under **Settings → Pages → Default background**: type a path with `{slug}` in the photo picker. `{slug}` is replaced by the room's name.
- A replaced photo shows up after a reload (the panel adds an hourly cache-buster).
