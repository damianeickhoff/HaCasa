# Changelog

## Unreleased

- **Hidden lights no longer count as on (#317).** A light you hid on its room's page or everywhere, like the LED matrix of a clock or the screen of a tablet, kept a room on "1 on" with nothing to see. Now only the lights the panel shows count: under the room's name, in the lights popup, for forgotten lights, for the lights-on photo and for the order of the rooms. *All off* leaves hidden lights alone. A light that is only hidden because it sits in a group card still counts. Thanks coasting24!

## 3.2.0-beta.14 (beta)

- **The new version shows up by itself after an update.** Browsers keep the old file for up to a month, so a screen could go on with the previous version, also after a reload. HaCasa now notices that, fetches the new one and reloads once, when nobody is using the screen. A wall tablet that's always open does it too. This works from this version on: coming from an older one, press Ctrl + F5 once (Cmd + Shift + R on a Mac), or clear the cache in the app.
- **Fixed:** *Reload* after installing an update from HaCasa itself could bring back the old version.

## 3.2.0-beta.13 (beta)

- **New look for the Library, Music and Photos pages.** The tabs, filters and search now sit in one line at the top, and the big picture below it shows in full colour instead of behind a dark veil: a film or series on its own artwork, your photo of this day with two more beside it. Posters have their title underneath, rows are easier to tell apart, and the page takes its colours from what you're looking at. A film without a backdrop (Plex) shows its poster.
- **A real player on the Music page.** A big cover with the title, the time line, the controls and the volume. Scroll down, open an album or search, and it stays in view as a bar at the bottom. Something playing in another room too? Switch to it with one tap.
- **Fixed:** the Music page didn't show a player when the music wasn't started from Music Assistant, for example with Spotify Connect. It now finds the music on any player in the house, and leaves out TV apps that Music Assistant calls "music".
- **Widgets next to the title, on every page.** The spot that only held the weather can now hold something else, and rooms have it too. Pick from fourteen: the weather, today's appointments, a countdown, when to leave the house, energy, the climate per room, the air, who is home, what is still on or open, appliances and timers that are running, a to-do list, what is playing, a camera, or any sensor you like with its history. Every page has its own, up to six, under *Page settings → Widget*. If you change nothing, everything stays as it was.
- **Swipe between them, or let the right one come forward by itself.** With *The right one by itself* on, a widget shows up when it matters: the camera when the doorbell rings, *Leave on time* half an hour before you go, the appointment an hour ahead, the washing machine when it's nearly done, and from 22:00 whatever is still on or open. A short line below says why it's there. Swiping always works and wins for ten minutes. You choose which devices do this, you can switch it off per widget, and in the settings a slider shows what you would see at another time of day.
- **Adding a card happens next to the preview.** *Add card* no longer opens a small popup inside the preview. The steps are in the panel on the right, and the page stays in view: a dashed spot shows where the card goes, pointing at a device shows its card, and while you set it up it already stands on the page. Nothing is saved until you tap *Add*, and undo takes it away in one go.
- **Pick the place while you add.** Move the new card with the arrows or drag it in the preview. Devices in the room that don't have a card yet are listed first, and what you rarely need sits under *More options*.
- **A card's settings open next to the preview too.** Tap a card while you edit a page, or choose **⋯ → Card settings** in a card's own popup, and its settings are in the panel on the right. The old card settings popup is gone; *Done* brings you back to the page you came from. What you change shows on the card right away, undo takes back one change at a time, and *Done* saves it with the rest. You can go from card to card, *Reset this card* puts one back, and a card that isn't on a page shows a preview in the panel.
- **Photos, icons and the actions card open full size** when you edit a page, instead of inside the scaled preview.
- **On a phone it's a popup.** Adding a card and setting one up open in a popup with a preview of the card and its own *Save* (while you edit a page *Done*, and it's saved with the rest). A small tablet has the sheet at the bottom, with the card in view above it.
- **Fixed:** the popup about a new version could open over the settings.
- **Fixed:** a template card you had just added stayed empty in the preview until you tapped *Done*, and the sockets of a power strip that already has its card were offered as if they weren't on the page.
- **Real planes in the live landscape.** The planes that fly over your house now cross the sky of a moving landscape, on your pages and in the screensaver, each from one side to the other at its own pace: airliners in the colour of their airline, small planes and helicopters, with their lights on after dark. Military ones have their own look: grey fighters and transport planes, green helicopters, the Chinook with its two rotors. They are small, and there are three at most at a time (two on a phone), so the landscape stays the picture. The nearest one shows its flight number and where it comes from and goes to, the others their number. Tap a plane for the overview: everything in the air around you on a radar, with route, height, speed and where to look.
- **A planes card.** *Route* shows the nearest plane with how far along its way it is, *List* the three nearest. With nothing overhead it tells you which one passed last, or at least when. Both need the free [Flightradar24 integration](https://github.com/AlexandrErohin/home-assistant-flightradar24) from HACS, with its radius set to 60000 metres; its own default of 1000 metres shows next to nothing. Range, labels and where the planes show are in the settings of the card.
- **Fixed:** a card's settings opened from Settings → Screensaver stayed hidden behind the preview of the screensaver.
- **Choose your own overlay.** The dark veil over the background is now yours to change: keep the one from the theme, pick a colour and how strong it is, or switch it off. Per page and for the default background (*Background → Overlay*), and for every page at once in your own theme.
- **Make your own shadow.** In your own theme, *Shadow* now has *Custom* next to none, soft and strong: pick the colour, how strong it is, the blur and how far it falls. With distance 0 it turns into a glow around your cards.
- **Sliders in the theme editor start on the left** and use the full width, like everywhere else in the settings.
- **Landscape is its own kind of background.** It moved out of the photo picker and sits under *Kind of background* now, with the same options as the screensaver: the scene, whether it follows the weather, how often animals come by, and trying out another hour or other weather in the preview. Landscapes you already picked stay as they are.
- **Holidays.** Your dashboard dresses up around Halloween, Christmas, New Year, Valentine's Day and Easter, and in the Netherlands around Sinterklaas and King's Day. Things stand on your cards, where you always see them: pumpkins and a black cat, a tree and a snowman in the snow, champagne and a clock that tells the real time, chicks and rabbits in the grass. They stand still and follow the corners of your cards, in every style. The corners of the screen join in, and the logo gets a hat. The live landscapes have their own: a haunted house, fireworks with the new year in them, jets with red, white and blue smoke. And there is a greeting on the day itself. Every day has its own switch.
- **Seasons.** The landscapes change along: blossom and flowers in spring, sunflowers in summer, mushrooms and falling leaves in autumn, a bare tree in winter, and a branch of the season hangs in the corners of the screen. The animals walk behind the decorations, and stop to graze where there is room. Your cards stay clear, only holidays stand on them. Everything follows the real time and weather: the moon stands where the real one is, in its real phase (around Halloween it is a big orange one), there is only frost when it freezes and a snowman when it snows, more leaves fall when it blows, and the fireworks wait for the dark. Holidays and seasons are both off until you switch them on in *Settings → Appearance → Holidays and seasons* (the options of a live landscape have a button that goes there too). You choose where they show (the landscapes, other backgrounds, on the cards, in the corners of the screen, a garland under the top bar, the greeting and the logo), and you can look at any day or season in the preview, in the weather of now and at any hour.
- **One style for the live landscapes.** The realistic style is gone, all landscapes are drawn now. A landscape you had in the realistic style shows the same scene, drawn.
- **Better light in the live landscapes.** Layers of cloud can be told apart at night, mountains no longer glow orange at sunrise when the sky is closed, and a rainbow only shows when the sun does too. Fog is no longer brown at dusk, moonlit nights are calmer, and bright snow keeps its shape.
- **Blurring the background no longer flickers.** Moving the slider also gave a landscape other clouds and trees, and zoomed a photo in a little. The blur now only blurs.
- **Calendars per calendar card.** Each calendar card now chooses its own calendars, in the card's settings. Settings → Connections → Calendars is the default for all of them, and a card can hide one of those or show one you left out there. You can also put more than one calendar card on the home page, such as one for work and one for birthdays.
- **A new waste card, in three styles.** *On the kerb* is a small street with your bins in it, *One big bin* shows the next one with the days to go, and *Text only* keeps it to the day and the pickups after it, without a drawing. From four in the afternoon on the day before, the card asks you to put the bin out. Tap *It's out* and it stops asking, also on your other screens. Each bin has the colour of its kind, and you can pick another one.
- **Waste pickup is found by itself.** HaCasa recognises the sensors and calendars of the waste integrations, so the card usually works as soon as you add it. Found the wrong ones? Choose them yourself, in the card or under Settings → Connections → Waste.
- **Fixed:** a card that isn't set up yet sent you to a place in the settings that no longer exists. It now points to the right one.
- **One energy card instead of two.** Energy and Solar are now a single card that says what matters at that moment: how much power comes from the grid, how much is left over and going back, or what the house uses. A bar shows where the power comes from: solar, battery or the grid. It works with what you have, so with only a smart meter or only solar panels too. Had the solar card on a page? The energy card takes its place.
- **Fixed:** adding the energy card sent you to the settings, and then there was no card to add. You now choose the sensors while adding the card, and later in the card's settings. They are the same ones as under Settings → Connections → Energy.
- **Fixed:** home page cards showed no preview while you were adding one.
- **Fixed:** the meters on the air quality card ran through its text, and a group card had white icons on white buttons when its lights were on.
- **Weather on the page steps aside for a live landscape.** A landscape already has its own rain and snow, so the switch in *Settings → Appearance* is off when all your pages have one.
- **The weather style moved to the weather card.** *Weather style* and *Weather sky* are in the weather card's own settings now, instead of under Appearance, and the preview shows your choice right away. What you had chosen stays.
- **Today and tomorrow side by side on the weather card,** each with the high, the low and the rain, instead of a sentence about tomorrow. The weather icon moved to the top right corner, and on a phone the card now shows the same as on a bigger screen.
- **UV, air quality and weather warnings on the weather card.** The UV index and the air quality stand under the icon, each with a colour for how good or bad it is, and a warning takes the place of the line about rain while it applies. They show when HaCasa has a source for them, and each has its own switch in the card's settings.
- **A calmer weather popup.** The drawn sky now fades into the window, like the realistic one, instead of stopping at a hard line. The temperature is large, the hours sit in one strip, the days are plain lines, and the figures stand centred at the bottom without boxes. On a computer or tablet all eight hours fit.
- **Fixed:** in Nova, the sky at the top of the weather popup could turn blurry.
- **The simple weather style has its icon on the weather card.** The card only had a tint, so cloudy, fog and wind looked almost the same.
- **Better birds in the drawn weather.** They have a body and real wings now, and glide between a few beats.
- **Better rain on the drawn weather card.** Long thin drops that fall fast; the round ones looked more like snow.
- **Fixed:** the weather card in Classic, and the top of its popup, had a thin light line around it.
- **Fixed:** while editing a page, cards hid the text in their top right corner, such as the number of notices on the attention card. On a phone the buttons now sit above the card instead of over it.
- **Fixed:** the Library, Music and Photos cards had dark text and a dark icon on their picture in the light Classic theme, so you could hardly read them.
- **Choose how wide the side margins are.** *Settings → Appearance → Side margins*: narrow, normal or wide, for all pages on a large screen. The cards keep their size; you see more or fewer of them at once.
- **Two rows of cards look right.** Only the bottom row is reflected now; the top row used to show upside down behind the cards below it. Cards that are fully in view no longer fade out on the right: what comes next shows in the margin and fades towards the edge of the screen. In Classic the left side does the same once you scroll, with one row too.
- **Softer reflection, better shadows in Classic.** The reflection fades out more gradually. On a photo or landscape the cards get a real shadow instead of a pale glow, and a shadow no longer falls over the edge of the card next to it.
- **Fixed:** with a custom space between the cards, the last card stuck out past the margin.
- **Fixed:** the shadow behind the greeting was cut off in a straight line on the left. The date, the greeting, the notices and the pills now start on the same line as the cards.
- **Editing a page on a phone shows the whole page.** The settings no longer cover half of it: there is one bar at the bottom with undo, your changes, *Cancel* and *Done*. The page settings open in a popup, from the button next to *Add card* or a tap on the title.
- **The menu bar on phones sits lower,** just above the line at the bottom of the screen, and with Android's three buttons it stays above those. Motion now shows in a small pill above the menu bar instead of a bar across the screen. Tap it to go to that room. The menu bar stays where it is.
- **On a phone the notification line of the home page is in the bell.** The line under the greeting is gone there, so your cards start higher. What is going on, such as an open door, a bin for tomorrow or a washing machine that is done, stands at the top of the bell until it is solved, and the number on the bell counts it. Energy, your next appointment and the rest stand below. The dots next to a message hide it until the next time, or stop that kind of message. Tablets and computers keep the line.
- **Fixed:** the floating media player on phones kept its dark glass in the Classic theme and in light mode, and opening it in Classic covered the whole page in white (or black in dark mode). It now looks like the rest of your theme, and the page stays visible behind it.
- **Fixed:** on a phone the floating media player covered the text field of Assist and the bottom of the notification list. That field also no longer looks switched off in light mode.
- **Fixed:** the text on a media card was hard to read on a dark cover in light mode, and in Classic often impossible. In Classic the cover now stands at the left end of a plain card, and on a phone it only tints the card.
- **A new setup for the first visit.** It now also asks for your look (Nova or Classic, dark or light), your background (a photo per room, one photo, a live landscape or calm colours) and a few extras, such as the screensaver and the holidays. It stands next to your page, so you see every choice right away, and nothing is saved until you tap *Done*. Coming from another Home Assistant? Restore your settings file in the first step.
- **Running the setup again only changes what you touch.** It starts with your own choices filled in, under *Settings → Backup and about → Setup assistant*.
- **The rooms in the top bar stand exactly between your logo and the buttons on the right**, with the same space on both sides. When there isn't enough room, the last ones move under *+n* as before.
- **Fixed:** the very first time you opened HaCasa, the rooms in the top bar could stand on two lines.
- **Fixed:** undo after moving a card put it back, but the page kept showing it in its new place.
- **Phones:** the date, the greeting and the notices sit closer together.
- **Fixed:** on a phone, the ⋯ menu of a popup was darkened along with what lies behind it.
- **Fixed:** on a phone, the buttons under the settings ran off the screen once you had changed something.
- **Fixed:** in Nova, the text behind the buttons at the bottom of a popup showed through them.
- **Fixed:** in the Classic style, scrolling the row of cards with the mouse stopped at the second card; the first one slipped away again.
- **Fixed:** with 12-hour times, the week and day view of the calendar still counted the hours from 0 to 24 (#181).
- **Fixed:** *Weather* under *Page settings → Notification line* did nothing. It now turns the official weather warnings in that line on or off (#179).
- **Fixed:** in the Americas, the day of a waste pickup and the due date of a to-do were shown one day early (#198).
- **Fixed:** when dragging the slider of a light, cover or fan on its card got interrupted, the slider kept following the next movement (#198).
- **Fixed:** the notification line showed the start time of an appointment that has been going on since yesterday, as if it still had to begin. It now says until when (#205).
- **Fixed:** a value, thermostat, lock, media or other card disappeared when you added it with *Change the area in Home Assistant* (#283). Only lights, switches, shutters and motion sensors came through.
- **Fixed:** two rooms whose names differ only in non-Latin letters, such as 卧室1 and 书房1, shared one address, so the second one opened the first (#264).
- **A dashboard that adjusts itself.** *Settings → Dynamic* has seven features, each with its own switch: cards that are on come first, cards you often use around this time, a temporary card while something plays or runs, busy rooms first in the top bar, a count next to a room's name, a screen that follows motion to the room you walk into, and a reminder for lights left on in an empty room. Choose per feature on which devices it works, and turn most of them off for a single page. All off until you switch them on.
- **Changes show up on your other screens by themselves.** Change something in HaCasa, or in someone else's dashboard as an admin, and a panel that is already open follows within a few seconds, without a reload. Is someone in a popup or editing a page there? Then it waits until they are done (#285).
- **Everyone can pick their own Jellyfin account now,** not only an administrator. It moved to *Settings → Pages → Jellyfin account*, and what you chose before still counts. An administrator can pick it for someone else with the person switch, and *Save for everyone* and *Start from my dashboard* leave it alone.
- **Fixed:** someone who isn't an administrator could change a few settings of the whole house and saw "Settings saved", but nothing was stored: where Library, Music and Photos are found, the settings of the Birthdays and Photos cards, and the sources for UV and outdoor air quality. They now see those greyed out, with a note that only an administrator can change them.
- **Fixed:** right after opening, the Library page could show what was watched on someone else's Jellyfin account, and *Coming soon* could be in Dutch.
- **Fixed:** the number of cameras on the Security page and the number of open doors and windows on the screensaver were in Dutch in every language, and a few messages pointed to a settings page that no longer exists.
- **A diagnostics report for when something doesn't work.** *Settings → Backup and about → Help with a problem* makes a short text with what HaCasa sees: versions, your device, how many cards each page has and which of the ones you added are missing, what's connected, and the errors since you opened the page. It also tells you when your browser still runs an old copy. No names, entities or addresses are in it, and nothing is sent: you copy it into your bug report yourself (#289). Thanks to coasting24 for the idea!
- **Performance mode is a lot lighter on old tablets.** The notification line no longer slides there but changes at once: every slide had the browser blur all the glass on the page again, and that was nearly all the work left while nothing happened. Sensor values and other slow readings are drawn at most once a second, unless someone is using the panel. Lights, doors, motion and the doorbell still show right away.
- **Performance mode now works on an iPad and iPhone.** The cards kept their live blur there, so on the home page it made no difference. They now have an even, see-through background without blur.
- **The Household card no longer searches all your entities,** for every person and at every change. That makes each redraw of the home page faster, also without performance mode.
- **Sharper live landscapes.** They are now drawn at the full resolution of your screen, clouds and sun included, instead of a smaller picture that was stretched. You see it most on 4K screens, tablets and phones. A device that can't keep up goes back to the smaller picture by itself.
- **Birds fly in front of the mountains.** In the live landscapes, flocks, geese, birds of prey and starlings disappeared behind the peaks and the towers. Now they all pass in front of them.
- **The weather at night shows a moon (#314).** A partly cloudy evening kept its sun until the morning. Next to the temperature, in the hours and in the screensavers it's now a moon, or a moon behind a cloud, and the words agree with it. Thanks coasting24!
- **More fixes by coasting24:** *Shadow* in the theme editor did nothing on cards, pills and popups in Classic (#312), the weather popup no longer shows an empty rain chart when it stays dry (#313), and status text such as "Off" on the security card and "maintenance due" is readable in light mode (#315).

## 3.2.0-beta.12 (beta)

- **The top bar fits on a tablet again (#290).** With the navigation per floor, the menu ran on underneath the pills on the right when it didn't fit, on an iPad for example. It now moves to the left when there is room there, and what still doesn't fit goes under "+n", like rooms already did. With the navigation per room, a long alarm text no longer overlaps the menu.

## 3.2.0-beta.11 (beta)

- **The live landscapes are drawn all over again.** The mountains, the lake, the dunes and the city are all new: snow lies where it can lie, the low sun colours the peaks, forests run up the slopes, and the lake and the river mirror what stands above them (the peaks too, under a closed sky), with a sailing boat or a ferry now and then. The weather got the same treatment: clouds that drift with the wind, rain in gusts with rings on the water, snow that settles on the trees, fog between the hills, hail, a rainbow, and lightning that lights up the land.
- **Two styles: drawn and realistic.** *Drawn* is the default: calm, flat illustrations that sit quietly behind your cards. *Realistic* shows the same four landscapes with relief, light and shade. The sun, moon, weather and animals are the same in both. Settings → Screensaver → Landscape → *Style*.
- **Animals.** Deer cross the meadow and stop to graze, a fox trots by, swans and ducks swim on the lake, a caravan crosses the dunes, and geese, an eagle, starlings at dusk or a hot-air balloon pass overhead. What comes by depends on the landscape, the hour, the season and the weather. Choose off, now and then or often, and call one into the preview to have a look.
- **A live landscape as the background of your pages.** Pick one in the photo picker, in the new tab *Landscape*, for one page, for day and night, by time of day, or as the default background. *Moving background* off keeps it still; it then still follows the hour and the weather. In performance mode it stands still by itself. The animals walk further off there, in between the trees and over the dunes, so your cards don't hide them.
- **The default background can do what a page's can.** Settings → Pages → *Default background* now has one photo, day and night, and by time of day, plus brightness, blur and crop. It counts for the home page too.
- **Choose your own photo brightness and blur.** Both are sliders now, per page and for the default background, and the preview follows while you drag. What you had chosen stays as it was. In performance mode the cards now follow the photo's brightness and blur too.
- **The settings preview in performance mode** shows the cards with their blurred background again, as on the real page.
- **"Default" as a kind of background per page.** In a page's background settings, *Default* makes it follow the default background again and shows what that looks like. Removing a page's photo with the × does the same. Until now the home page kept a photo of its own that you couldn't take away.
- **Room photos are back in the photo picker,** in a tab *Rooms* next to *Abstract* and *Gradients*. It shows the photos in `/config/www/images/rooms` for every area, the area pictures from Home Assistant and the paths your pages use, also when your default is a HaCasa background.
- **HaCasa's own backgrounds really move now.** In *Abstract*, every patch of colour wanders along its own path instead of one slow drift you hardly noticed; the gradients turn, with a soft light passing over them. Prefer a still picture? *Moving background* in a page's background settings (and in the default background) switches it off.
- **Dark peach,** a new dark abstract background: the peach one for the evening.
- **Unavailable devices: hide or show, per page.** A room leaves out lights, plugs, covers and motion sensors that are unavailable, as before, but an empty room now says so: *No devices in this room. 3 are unavailable.* Prefer to keep them in sight? Turn off *Hide unavailable devices* in the room's page settings → Cards and they stay, dimmed.
- **Unavailable cards have fallen asleep.** Each kind of device has its own little drawing (a bulb in a nightcap, a thermostat in a scarf, a vacuum with a dust bunny) and a line of its own that changes every day. *Unavailable* is still in the corner, and smoke, gas and water detectors don't joke.
- **Fixed:** an unavailable speaker or cover showed its buttons through the text, and "No pills on this page yet" in the page settings ran down one word per line.
- **Fixed:** "By time of day" broke the background settings as soon as you added a time.
- **Community themes, next to Nova and Classic (#298).** Settings → Appearance → *Theme* has a third button, *Community*, that opens the gallery straight away. Switching to Nova or Classic keeps your own theme, and *Put it back* brings it back.
- **Many more options in the theme editor (#299).** Corners, borders and sizes of cards, the size of text and icons, a plate behind the icons, a colour per state (off, open, heating, cooling), and separate looks for pills, the top bar and popups. They sit in folded groups with their own reset, and everything you leave alone stays as it was.
- **Cards fade out at the edges of the row for real,** so the photo stays clean behind them, also with two rows (#304). Thanks coasting24!
- **Small fixes by coasting24:** the theme editor scrolls again when it sits next to the page (#301), the rain chance in Nova light is readable and lost its white box (#302), no scrollbar under the cards on a Mac (#303), and on the media pages the *More* menu resets after a pick and Play is readable in Nova light (#305). Thank you!
- **A save no longer undoes changes from another screen (#306).** A tablet that had been open for a while, or a draft kept across a reload, used to put its whole copy of the settings back. Now only what you changed on that screen is saved, on top of the newest settings. Thanks coasting24!
- **More fixes by coasting24:** no lights-on photo over a background from HaCasa (#307), readable titles on posters in Nova light and no dark shadow behind the page titles there (#308), and the "+n" room menu in the top bar is solid, so the page no longer shows through it (#309).
- **Your own icon packs in the icon picker (#267).** Icon packs you installed, like Custom Brand Icons or Font Awesome, now have their own tab in the icon picker, and the search looks through them too. Nothing to set up in HaCasa, and nothing changes if you don't use any; [how to load a pack](https://damianeickhoff.github.io/HaCasa/card-settings/#icons) is in the docs. Based on the work of MartijnThomas, thanks!

## 3.2.0-beta.10 (beta)

- **A screensaver.** Settings → Screensaver replaces the old idle screen. Pick what it shows: a summary, a big clock, the weather, your photos, the agenda, what's playing, the library, or a moving landscape (mountains, a lake, dunes or a city) under a sky drawn from where the sun and moon really are, with the moon's phase and the weather outside: clouds, rain, snow, fog, lightning, birds, shooting stars. Set when it may start, a dimmer look for the night, and what wakes it up (a touch, motion, which then jumps to that room, someone coming home, or an alert). The settings have a try-out to play through a day or pick a time and weather.
- **Colour mode "with the sun".** Light while the sun is up, dark after sunset, for Nova and Classic.
- **A drawn weather style.** Next to realistic and simple, Settings → Appearance → *Weather style* has *drawn*: flat, calm illustrations with a sun whose rays turn, drops that splash, birds on a fine day and stars at night. It's Classic's new default. *Weather sky* chooses between *colour* (the weather card and the top of the weather popup become the sky, with white text) and *soft* (the card keeps its own colour with a light tint).
- **Plex in the Library: continue watching and episodes.** Continue watching and On deck come from your Plex server, series show their seasons and episodes, and a film or series has a *More from* row.
- **Optional details from TMDB.** Add a free TMDB key under Settings → Connections → Library and the Library fills in what your source leaves out: description, genres, cast, director, trailer and episode summaries.
- **Your own Jellyfin account.** With JellyHA added once per Jellyfin user, everyone picks their own account in the Library settings, so Continue watching, next episodes, watched and favourites are theirs. Plex can't do this: Home Assistant's Plex integration uses one account for the whole house, and the settings now say so.
- **Photos:** empty folders are hidden, albums show a real cover, and People, Places and Tags explain where they come from when they're empty (people from Immich, places from the GPS data in your photos).
- **Music:** one entry per speaker, the list scrolls, and *Move the music to…* sends what's playing to another speaker.
- The Library, Music and Photos pages follow Classic: filters, search, side panels and Play buttons are Classic tiles.
- Fields in Settings have a soft fill instead of an outline, a step stronger while you type, and the search bar is one field again.

- **Your own theme.** Settings → Appearance → *Custom theme* opens a theme editor next to the preview. Start from Nova, Nova light, Classic, Classic dark or one of the new presets (Midnight, Sand, Classic Gold). Then pick your own accent and lit-card colour, the glass, corners, spacing, shadow and font, and keep an eye on the readability check. If you like, add your own CSS on stable part names. A theme is one plain .css file: download it, share it, import it, or try one from the new [theme gallery](https://github.com/damianeickhoff/HaCasa-themes). Themes can't run scripts or load anything from the internet. See [Themes](https://damianeickhoff.github.io/HaCasa/themes/).
- **A dashboard per person.** Everyone who logs in to Home Assistant now has their own dashboard: theme, pages, cards, start page and the rest of what you see and arrange. What belongs to the whole house (connections like energy, calendars and waste, modes, the situation, the doorbell, template cards, the name of your home) is set once by an admin and shared by everyone. Someone who isn't an admin doesn't see those settings at all; an admin sees them marked *Whole house*. The first time an admin opens this version, their current settings become the house settings, and their own dashboard stays as it was. Needs Home Assistant 2025.12 or newer; on older versions everything stays per user, as before.
- **Edit someone else's dashboard.** As an admin, the editor has a person switch next to Edit and Preview. Pick someone (a wall tablet account, for example) to see and change their dashboard; your own and everyone else's stay as they are. A dashboard that hasn't been set up yet can start as a copy of yours. Leaving the editor takes you back to your own. Changes that person makes on their own device aren't visible to you; per setting, whichever change was made last wins.
- **Nova in light.** Settings → Appearance → Colour mode now works for Nova too: dark (as before), light (frosted white glass cards with dark text and a light wash over the photo) or automatic, which follows Home Assistant's dark mode.
- **The editor shows where a tap goes.** Hovering over the page in the editor lights up the part you'd open (the top bar, the header and title, or the page as a whole) with where it goes in Settings, and a *Background* button in the middle of the page takes you straight to its background settings. The separate Page settings button is gone.
- **Temporary cards in the editor.** Cards that Dynamic adds while something runs (a playing speaker, a busy washer or plug) now also show in the editor, marked *Temporary*, so the page looks the way it does outside the editor.
- The reflection under the cards is the plain mirrored card again, fading out. The blurred band under it is gone: it was sharp at the top, patchy in the middle and didn't follow the cards in the editor.
- **Save for everyone.** As an admin, *Done* saves for the dashboard you're editing, as before. The small arrow next to it has *Save for everyone* (after a confirm): only the settings you changed in that session are copied to every person; the rest of each dashboard stays theirs.
- **Overview pages in the bar, or off.** Sensors, Energy, Security, Automations and System can now each go in the room bar, stay under More, or be switched off (Settings → Pages → Extra pages), like the library pages already could.
- The Automations page gets a background of its own, like Sensors, Energy, Security and System.
- **Light gradients.** The Gradients tab in the photo picker has a light version of each of the nine colours, for light mode.
- Opening the dashboard no longer flashes one or two other backgrounds first (the room colour, then the default photo): the page waits for your settings and for the background you picked.
- The editor around the preview is light in Nova light too; its top buttons and the bar under the settings were unreadable there.
- **Smoother popups.** The blur behind a popup now fades in and out as one smooth layer, together with the dim, instead of the dark tint first and the blur popping in at the end (and the same on closing).
- **Smoother page switches.** The old background now stays exactly as it was (zoom, brightness, blur) while the new one fades in over it, also to and from Sensors, Energy and the other overview pages, which used to cut over. The other rooms' photos load quietly in the background after opening, so a room switch no longer shows the previous room's photo for a moment. The cards of the page you leave keep their glass while they fade.
- **Smoother opening.** A reload no longer shows the page text on a black screen first: the page and its background come in together, and HaCasa's own backgrounds show at once (a quick version, swapped for the full one unseen).

- **See what you changed in Settings.** The "3 changes" button in the bar at the bottom of the settings opens a list of every change, grouped by where it lives (Appearance, a page, Connections…). Each shows what it was and what it is now, with a button to put back just that one, and the group's arrow takes you to that place in Settings. Undo moved to the front of the bar.
- **Unsaved settings survive a reload.** If the page reloads while you're in the middle of changing settings, a dialog lists what was waiting and asks whether to continue. Nothing is applied until you say so; *Discard* throws the changes away.
- **More from the notification bell.** The bell now counts only new notifications (marked with a dot in the list), and the list has *Read* (mark all as read on this device) and *Dismiss* (clear them all), plus a *Notification center* button that opens the full attention overview.
- **New folders and several photos at once.** The photo picker has *New folder*, and *Upload* takes more than one photo. A new folder is created by Home Assistant with the first photo you put in it (Home Assistant 2025.10 or newer).
- **The photos you already use, in the picker.** Photos in /config/www (/local/…) can't be browsed by Home Assistant, so the picker now shows the ones your pages already use under *In use on your pages*.
- **Gradients to pick.** HaCasa's own backgrounds in the picker are split into *Abstract* and *Gradients*. The gradients are the plain colour fades a page gets without a photo (the purple or green ones), now in nine colours to choose on purpose.
- **Page settings from the editor.** Next to Edit and Preview at the top of the editor, *Page settings* opens the settings of the page you're looking at.
- Settings always open at the list of sections, not where you left them last time.
- **Backgrounds for Sensors, Energy, Security and System.** Each of these pages gets a calm background of its own: a tint that suits the page with a faint pattern in the top corner (radar rings, current waves, a honeycomb, a blueprint grid). In Classic's light mode they are light, with dark text.
- **The move handle sits in the card's pill.** In edit mode the drag handle moved from the card's corner (white, so invisible on a white Classic card) into the pill on the card's top edge, next to the arrows. It drags straight away, also on touch.
- The notification line under the greeting now shows all its icons in the same colour.
- An event tomorrow in the notification line says *tomorrow* (or *tomorrow 09:00*) instead of *all day*, and one later in the week shows its day.
- Camera cards and the camera tiles in the security popup always have white text on a dark base, so the names stay readable in Classic's light mode too.
- The *Path or URL* field in the photo picker has the same look as the other fields.
- **Settings next to your page.** Settings and edit mode are now one: settings open as a panel beside the real page, laid out at its true size and scaled to fit, so every change shows on the page straight away. Switch the preview between computer, tablet and phone to see each layout at its real size. The page is in edit mode: tap a card for its settings, hide, reorder or add cards, tap the top bar to jump to its settings, and point at a setting to see what it changes. Popups open inside the preview, at its scale, and only blur the page behind them. The Top bar group now holds everything in the bar: the name on the left, a shortcut to the rooms in the middle and the buttons on the right. Each category opens folded: tap a group to open it, and the one that was open closes. Nothing is saved until you press Done, card and page settings included; one bar at the bottom shows how many changes are waiting, with undo and Cancel. *Edit home page* and *Edit room* open this too. On a phone the settings are a sheet over the page.
- **Go back to earlier settings.** Changed something and now it looks wrong? Settings → Backup and info → Earlier settings lists the last 15 versions, with when and what changed after them, and puts one back with a tap. Restoring, importing and resetting everything are kept too, so those can be undone as well.
- **Backgrounds from HaCasa.** The photo picker now starts with nine calm, abstract backgrounds: five light (Peach, Sand, Sage, Dew, Lavender) and four dark (Dusk, Night, Forest, Graphite). They're drawn by HaCasa itself, so nothing extra is downloaded, and they move slowly, the colours drifting into each other. You can pick one per page; tick "Use for all pages" and the home page and every room get it when you save. In Classic, a light one gets dark text and cards you can see a little through.
- **Reflection.** The cards can get a soft, blurred reflection below them that fades out, like on a glossy tabletop. It's on by default in Classic and can be switched on for Nova too, under Appearance → Look. The cards stay where they are; on a tall screen the reflection just reaches further down.
- **Weather style.** Choose realistic weather (3D-looking icons, real clouds) or simple: clean line icons and a calmer sky that suit Classic. Classic uses simple unless you pick otherwise.
- **Weather in Classic.** The weather popup now has Classic's tiles and its moving sky, rain is easier to read on the light cards, the weather card lost its thin white rim, and the sun of the "partly cloudy" line icon is no longer half cut away.
- **All popups in Classic style.** Lists, buttons, form rows and chips in popups are soft tiles without the thin borders; what is on or picked is dark, lamps that are on are warm orange like their cards, and the calendar shows light events instead of dark ones.
- **A much faster Library page.** Posters used to load all at once at full size (with Plex easily 150 MB for one visit). Now only the ones near the screen load, and each is kept as a small copy in the browser, so the next visit shows them straight away. The Play button is readable again in Classic.
- **Classic: the card row fades out.** At the end of the row the cards become see-through, instead of getting a dark shadow.
- **Card buttons while editing.** Move earlier, move later and hide now sit together in a small pill on the card's top edge, like a badge.
- **Clearer page background settings.** You first choose the kind (one photo, day and night, by time of day, lights and effects), and only the photos for that kind show, each as a tile with a preview. Typing a path or URL now happens in the photo picker.
- **A photo for day and night.** "Day and night" takes two photos and switches at sunset (following the sun in Home Assistant) or with dark mode (Classic's colour mode, or Home Assistant's).
- **Use a background for all pages.** In a page's background settings, "Use for all pages" puts the same background on the home page and every room when you save. Brightness, blur and crop are hidden for a HaCasa background, since there's nothing to adjust. The times in "by time of day" now follow your 12/24-hour setting.
- **Pages list.** A gear opens the settings of a page and a reset icon puts it back to default. The separate home page photo is gone from Pages; you set it in the home page's own settings, like any other page.
- **A popup when there's a new version.** Admins get a short what's-new with the highlights of the release. *Install* runs the update through HACS and then offers to reload the page. *Later* hides it for a day, and *Skip this version* skips it in HACS too. The gear takes you to the update setting.
- **Page settings in the side panel.** While you edit, a page's settings (header, background, cards, notification line) open in the side panel next to the preview instead of in a popup, and every change shows right away. Tap the page title or an empty spot of the photo in the preview to get there. The preview follows the page you're setting up.
- **Rooms moved to the top bar.** The list of rooms in the navigation (which ones, in what order, per room or per floor) now sits in Appearance → Top bar, where you see it. *Rooms and pages* is now just *Pages*.
- **Weather on the page.** Settings → Appearance → *Weather on the page* puts rain, snow, fog and lightning over the page photo, behind the cards. It's off by default, and each page can turn it on or off for itself.
- **Better raindrops on the window.** The weather card, the weather popup and the page now have sharp drops on the glass in front of the soft rain: beads that land one by one, and bigger drops that suddenly run down and leave a wet trail.
- **Pick a photo instead of typing a path.** Page photos (and the photos per time of day and with the lights on) have a *Choose* button that browses Home Assistant's media folder with thumbnails. Admins can upload a new photo into the folder that is open. A path or URL still works.
- **Page settings in tabs, with more options.** The page popup is split into Header, Background, Cards and Notification line. New per page: photo brightness, blurring the photo, which part of the photo stays in view, weather on the page, and the number of card rows.
- The button bar at the bottom of popups (card settings, page, pills, hidden cards) now really blurs what scrolls under it, in the same glass as the rest of the popup, and sits flush at the bottom.
- **Classic theme.** Settings → Appearance → Theme now has *Classic* next to Nova: the look of HaCasa Classic on Nova's pages. Cards, pills, popups and the settings panes become solid white (or charcoal in dark mode) with a soft shadow, lights that are on fill warm orange and open covers blue. Your room photo stays the background, and the greeting and clock stay white on it. Colour mode follows Home Assistant's dark mode, or pick light or dark yourself. You see the change as you click, before saving.
- **New cards are only added when you tap Add.** That goes for every kind of card, the built-in HaCasa cards and the action card included. Back or the X leaves the page as it was. Editing a card you already have still says Save.
- **The top-right buttons can be changed in edit mode.** Tap one of them while editing a page and you get the same options as in Settings, including the order they sit in.
- The + for adding a pill below the greeting only shows in edit mode.
- **Adding a card goes straight to its editor.** Pick a kind (now with a search box that also finds your devices), pick the device, and you land in the full card settings with a live preview. Where the card goes sits at the top. Nothing lands on the page until you tap Add, so closing halfway leaves no half-made card. Groups and graphs open the full editor right away.
- **Pills only react to a tap on the pill.** Tapping the text or the empty space of a settings row no longer picks its first option.
- The button bar at the bottom of the card popups blurs what scrolls behind it, so the buttons stay readable.
- **Your own top bar.** Under Settings → Appearance → Top bar you can hide the people and alarm pills, pick who the people pill counts and which alarm it shows, and add two new ones: Home Assistant's notifications, in a dropdown where you can also dismiss them, and Assist, a chat with Home Assistant's own assistant (the preferred one, or the one you pick).
- **A tidier settings page.** Fourteen tabs became seven categories (Appearance, Rooms and pages, Home page, Devices and behaviour, Connections, Cards, Backup and about), each with small groups instead of one long form, and a search box that finds any setting. On a phone you tap into a category and back.
- **Plex in the library without a Plex app open.** The library used to need a Plex player, which Home Assistant only creates once a Plex app has played something, so the Library page often didn't show up at all. When there's no Plex player, HaCasa now browses Plex through a Chromecast, so your films and shows show up as soon as the Plex integration is set up.
- **Coming soon from Radarr and Sonarr.** With the Radarr or Sonarr integration, the Library page gets a *Coming soon* source: the films (in cinemas, digital, on disc) and episodes from their calendars, from two weeks back to three months ahead. Home Assistant doesn't pass on their posters, so a title borrows the poster of the same title in Plex or Jellyfin, and a film that's already there can be played from it. The home tile only shows what's coming when no library has anything new.
- **Card settings live on the card.** Weather sources (warnings, UV, air quality, pollen), the thermostat, the alarm, scenes, birthdays and the photo filters are now set in that card's own settings (⋯ → Card settings, or tap it in edit mode). Your existing choices carry over. The home page header readings stay in the page settings.

## 3.2.0-beta.9 (beta)

- **Weather warnings and pollen.** An official warning (KNMI through NL Weather, or DWD) leads the line under the greeting and sits at the top of the weather popup. The popup also shows pollen (DWD Pollenflug, Kleenex Pollenradar), UV and outdoor air quality when you have them. From coasting24's fork; Kleenex and KNMI thanks to MartijnThomas.
- **A home page that follows the situation.** Turn on *Home page follows the situation* under Settings → Home page: mornings put the weather, agenda and waste first, evenings the covers, lights and scenes, nights *All shut?* and security, and when nobody is home security and energy. At night the photo dims and only a few cards stay. New cards: *All shut?*, *All covers* and *Lights*. From coasting24's fork.
- **Header readings (#268).** Air quality, or any sensor outside limits you set, next to the temperature in a page's header. Thanks MartijnThomas!
- **Covers** get up, stop and down buttons, together with the slider for covers that report a position, and show in rooms by default. From coasting24's fork.
- **Group cards** scroll to every member, have tile sizes S, M and L, and use the icons you picked for the members. From coasting24's fork.
- **Unreachable devices** are one line per device (a TV's dozen sensors no longer fill the list), and on the System page you can hide one. From coasting24's fork.
- **Waste pickups no longer show twice** in the line under the greeting: waste calendars are left out of the agenda line, and you can choose which calendars it uses. From coasting24's fork.

## 3.2.0-beta.8 (beta)

- **Media library (#286).** Recently added movies and series from Plex, Jellyfin or Emby as a home card and a page of its own, with filters, search and playing on your devices. Settings → Media. Thanks coasting24!
- **Music (#287).** Your Music Assistant library as a home card and a page: what's playing, the queue, albums, playlists, artists, radio and podcasts, and grouping speakers. Thanks coasting24!
- **Photos (#288).** Pictures from Home Assistant's media sources (the media folder, Immich, Synology, Google Photos) as a home card, a page with folders and filters, and a slideshow that can also fill the idle screen. Thanks coasting24!
- **Photos that change.** Under *Background* in the page settings a page photo can now be one photo, change by time of day, or come alive with a lights-on photo and effects tied to your devices (#257). Thanks coasting24 for the lights and effects!

## 3.2.0-beta.7 (beta)

- **Birthday card (#282).** Pick your birthday calendars under Settings → Calendar & waste → *Birthdays* and how many days ahead to look (30 by default). The card shows the next birthday and the two after it, and only appears when there is one coming up. Thanks MartijnThomas!
- **Theme without card-mod (#236, #154).** The photo is one variable, `hacasa-photo`, and the theme works without card-mod: the photo then sits behind your dashboards and the cards are a darker glass. With card-mod it looks the same as before. Thanks justin3636!

## 3.2.0-beta.6 (beta)

Most of this came from MartijnThomas and coasting24, who sent a big batch of pull requests this week. Thanks both!

- **Attention rules per entity (#265).** Under Settings → Home page → *Attention*: leave an entity out of Attention, give one battery its own limit, or only report a device as unavailable after a number of minutes. The battery limit moved here too. Thanks MartijnThomas!
- **Actions card (#274).** A card with your own buttons: each has a name, an icon, an entity and an action (or the default one: toggle a light or switch, start a script, run an automation). A live preview shows it while you set it up. Thanks MartijnThomas!
- **Thermostat card and popup (#271).** One row of mode buttons on the card (choose which under *Visible modes*), also on phones, and the popup gets fan speed and vertical and horizontal swing when the device has them. *Room temperature* shows a separate sensor instead of the thermostat's own reading. Thanks MartijnThomas!
- **Colour temperature for light groups (#281).** The group popup switches between brightness and colour temperature, together or per lamp. Thanks MartijnThomas!
- **Sensors page: choose what shows (#272).** *Choose* hides sensors right on the page, and *Edit sensors* in the More menu adds sensors that aren't in a room. Thanks MartijnThomas!
- **Calendar (#278):** events a week or more away show a short date ("2 Jan"), and the calendar popup uses the colours you gave your calendars in Home Assistant. Thanks MartijnThomas!
- **Hide temperature or humidity in a header (#279)** with *None* in the page settings. Thanks MartijnThomas!
- **Performance mode (#275).** For a slow wall tablet: the cards get a blurred picture of the photo instead of a live blur, and the photo stands still. Settings → General → *Performance mode*, off by default. Thanks coasting24!
- **Value cards stay after saving (#283).** A sensor that already belonged to the room in Home Assistant was saved, but its card never showed up, not even under hidden cards.
- **Only your chosen calendars show (#269).** When the panel opened, events from every calendar were loaded before your settings arrived, and stayed for up to 10 minutes. The calendar now waits for your settings and reloads right away when the selection changes.
- **Household card on phones (#280)** shows who is away again, and the count fits.
- **Graph card icon (#270):** a sensor in % (CPU load, battery …) no longer gets the humidity drop. It uses the sensor's own icon, and you can still pick one in the card settings.
- **Room photos switch smoothly (#276):** a big photo no longer paints in line by line; the old one stays until the new one is ready. The System page skips "Invalid Date" uptimes and text sensors as network values, and rounds its numbers. Thanks coasting24!
- **Phones (#273):** brightness steps in a light group tile and long media titles no longer run into the controls. Thanks MartijnThomas!

## 3.2.0-beta.5 (beta)

Most of this came from justin3636 and olliemaller, who went through the open issues and the rest of the audit in #198. Thanks both!

- **Home Assistant 2026.11 Marketplace (#251).** The install steps now use the Marketplace that replaced HACS, with a My Home Assistant button. The HACS steps stay for older versions.
- **Dashboard card with kiosk-mode fills the screen (#222, #223)**, no black bar at the bottom any more.
- **Dashboard card on a phone scrolls again (#240).**
- **Weather in °F, inches and inHg (#239).** "Feels like" said 126° at 74°F, rain was labelled mm and pressure lost its decimals.
- **Card settings only offer what the card does (#242).** Tap and hold now work on media, thermostat and appliance cards, sensor cards get tap, hold, action buttons and templates, and fans show their action buttons.
- **Card settings preview (#244, #241):** templates show before you save, cards from another page get a preview, and on a phone the preview stays in view while you scroll.
- **Card defaults have a Sensors tile (#243).**
- **The ticker title on a phone** is only shortened when the line is really full.
- **Saving settings stores only what you changed (#198).** The YAML config of a dashboard card applies again after you saved once, and new defaults in later versions reach you.
- **A calmer, cooler panel (#198):** it no longer redraws everything every 4 seconds for the ticker, rebuilds its room list only when something changes, thins out long power histories, and builds entity lists once instead of on every keystroke.
- **Start page button** knows when an admin made HaCasa the start page for everyone (#151).
- A failed action no longer logs an extra error in the console, and a failed shopping-list item comes back in the input.
- **Floating media player on phones (#168, #238).** A "now playing" bar above the bottom bar with the cover, title, play/pause, next and a volume button (it swaps the title for a volume slider). Tap it for a sheet with a seek bar, shuffle, previous, next, mute and the volume; swipe it down to hide it until the next track. With *Keep the last track* it stays with the last title and cover after the music stops, also after a reload, and play starts it again. Settings → Home page → *Floating media player* (off until you switch it on). Thanks justin3636!
- **Edit a status pill right where it is.** Hold a pill (admins), or tap it while you edit the page, and its settings open, without going through the page settings. The **+** after the last pill adds a new one.
- **Template texts show in the card settings preview while you type**, not only after you leave the field.
- **Search results are frosted glass again**: the page behind them is blurred instead of showing straight through.
- **The thermostat slider's knob sits inside the bar**, with a little room above it, instead of sticking out of it.
- **Plug timers keep running when you close the panel (#150, #237).** A plug with its own countdown (many Tuya and Zigbee plugs) uses that. Otherwise an admin can add one script under Settings → General → *Plug timers*, and the timer runs in Home Assistant. Thanks justin3636!
- **HaCasa brings its own font (#145, #235).** Hanken Grotesk is built in, so nothing is loaded from Google any more, and it works offline. Settings → General → *Font* can switch to the system font.
- **The dashboard card fits sections and masonry views (#148, #233).** In a sections view it fills its grid cell (resizable), in a masonry view it gets a fixed height and a hint to switch to a panel view, and the dashboard editor explains where the settings are.
- **A status pill can stand for a group (#207)**, thanks to coasting24. Set its tap to *List*, pick domains, states, an area, a label or exact entities, and the pill shows the count ("2 open") and hides itself when nothing matches. A tap lists the matches, with an optional button for all of them, like *Close all*.
- **US streaming apps on the media card (#211)**, thanks to justin3636: Hulu, YouTube TV, Paramount+, Peacock, Tubi, Pluto TV, ESPN and Sling TV show their name and colour instead of a package name like "Livingroomplus".
- **A room called "Energie" or "Cameras" opens again (#147).** The built-in pages moved to their own address (`/hacasa/-/energy`, `/-/settings` …), so a room can have any name. Old links keep working.
- **WashData appliances (#192)**, thanks to coasting24. A washer, dryer or dishwasher that [WashData](https://github.com/3dg1luk43/ha_washdata) learns from a smart plug now gets an appliance card: the learned program, progress (also as a thin bar along the bottom), when it's done and *Maintenance due*. Its popup has the phase, the expected use of this run, the due maintenance and WashData's own Pause, Resume, Unloaded and End cycle buttons.

## 3.2.0-beta.4 (beta)

- **Pick a source right from the media card (#200)**, thanks to MWCrum for the idea. Players with sources that can't be switched off, like Sonos, get a source button next to the transport buttons, and their popup shows the sources (also while music plays) without a power button that did nothing. The card settings (⋯) have *Source button*: automatic, on or off.
- **Show a card only on your phone, or only on a tablet and computer (#204)**, thanks to MartijnThomas. Every card has *Show on* in its settings (⋯). Handy for the weather card on a phone, next to the weather block on a bigger screen.
- **Choose what the room line shows (#202)**, thanks to MartijnThomas. In the page settings of a room you can now switch off *Motion* (it couldn't be switched off before), tap single sensors to leave them out, and pick *When*: always, only when someone is home, or only when nobody is home. *When* works on the home page too.

## 3.2.0-beta.3 (beta)

- **HaCasa speaks Simplified Chinese (#197)**, thanks to waphbs. **Polish** is complete again (#201), thanks to pyziak156.

Bug fixes from the code audit in #198 by waphbs, most of them sent in as pull requests by justin3636 and olliemaller. Thanks all three!

- **Waste pickups a day early west of UTC (#212).** In the Americas a pickup for today counted as yesterday, and tomorrow as today.
- **Agenda: running events no longer say "Tomorrow" (#213, #205).** An event that started on an earlier day and is still going (a holiday that spans days, or something from 22:00 last night until 11:00) now shows as today, with "until 11:00" for a timed one. Days are counted by calendar date, so the day a clock changes no longer shifts events either.
- **Calendar week view on the weeks the clock changes.** Days are counted by date there too, so early events no longer slip into the next column twice a year.
- **Garden card counts down to the next watering (#214).** It always said "Next now".
- **Lists sort in your own language (#215)**, not in Dutch: search results, automations, areas and a few more.
- **The panel no longer redraws every second after closing a media popup or leaving a room with a timer (#216).** That cost battery on wall tablets.
- **Dragging the card row with the mouse stops properly (#217)** when the window loses focus mid-drag. Before, the row kept following the mouse.
- **Edit mode: a card whose entity is gone can be dragged again (#218).**
- **Light cards no longer say "0 min on" after a failed history read (#219)**, for example while Home Assistant restarts. They try again after a minute.
- **Popups of a device that is gone say "Unavailable" (#220)** instead of flashing open and closing.
- **Reset in the card settings asks first**, so a misclick no longer wipes a card's name, icon and actions.
- **Cameras scrolled out of view stop downloading snapshots** until they are back on screen.
- **A room photo that failed to load once comes back** after 10 minutes, instead of staying gone until a new tab. Handy after a Home Assistant restart.
- Smaller fixes: the highlight while dragging rooms in the settings, and two rare errors in edit mode.

## 3.2.0-beta.2 (beta)

- **Phone menu at the top: the sidebar holds everything.** With the phone menu at the top there is no bottom bar, so *More* was missing from the sidebar. The sidebar now has the HaCasa logo on top, then your rooms or floors, your modes, every page from *More* (and your own links, Home Assistant, profile and settings), and the version at the bottom. With the menu at the bottom nothing changes.
- **The X closes the sidebar again.** Tapping the X of the open sidebar opened it straight away again.

## 3.2.0-beta.1 (beta)

- **12-hour times (#181, #179)**, thanks to jimmy-ungerman. HaCasa now follows the time format in your Home Assistant profile, so English shows "Rain from 2:00 pm" when Home Assistant does. Settings → Appearance → *Time format* lets you pick 12-hour or 24-hour yourself.
- **Room bar on narrower screens (#195).** Rooms that don't fit in the bar (a laptop with the Home Assistant sidebar open, or display scaling) now go under a *+N* pill with a dropdown, instead of disappearing off the end of the bar. *More* and search always stay visible, and the open room always stays in the bar. Thanks heikoa74 for the report.
- **Cards a bit smaller on a desktop**, so five fit side by side and the row lines up with the weather block on the home page. On a 1080p screen that is about 12% smaller than before. Everything on a card (text, icons, buttons) now scales with the card, so a smaller or bigger card keeps the same look instead of getting cramped or empty; cards never go below 90%.
- **Card shadows are no longer cut off** in a hard line just below the cards (#187), thanks to coasting24.
- **Two rows of cards.** Settings → Appearance → *Card rows*: on a desktop screen, when the cards don't fit in one row, the top row is filled and the rest goes below; with more than two rows' worth both rows scroll sideways together. When they fit, it stays one row. In two rows the cards always run exactly from the room title to the end of the weather block: their size adjusts a little to make that fit (5 per row on a 1080p screen, 6 on a very wide one, 4 on a narrow one). On lower screens the cards and the room title get smaller to make it fit; on a screen too low for that (under about 850px) it stays one row.
- **Sharp room photos from Home Assistant (#194)**, thanks to coasting24. A photo set on the area in Home Assistant was shown as its 512px preview, which looked blurry on a big screen; the background now uses the original upload. It keeps the same address, so a wall tablet does not download it again every hour.
- **French and Polish**, thanks to Darkdragon14 (#190) and natanmajcherek (#193). **German** is complete again (#185), thanks to coasting24.
- **Hide people from the Household card.** In the card settings (⋯) you can tap people to hide them, for example a guest account. They also leave the count at the top.
- **Pick the room temperature and humidity sensor.** Page settings of a room now have *Temperature* and *Humidity*. Handy when the room picked up the wrong sensor, like the one in a 3D printer. Leave it on automatic to keep using the room sensors. The Home page settings have the same two fields (the same setting as in Settings → Home page).
- **The Household card is no longer narrower than the other cards** on a phone or tablet. It picked up a style meant for the who's-home button at the top.
- **Security page (#179).** The camera page under *More* is now a security page: the alarm with its modes, the cameras, doors & windows, locks and motion sensors on one page. On a desktop the alarm sits big at the top with large mode buttons and the lists run down the right side. Doors, windows and motion sensors open HaCasa's own popup with their last 24 hours, locks open the lock popup. Every door, window and motion sensor has a small bar with how often it opened or saw motion in the last 24 hours. *Choose* lets you tap cameras and sensors to leave them off; while choosing, each one says Visible or Hidden. The security popup links to it, and old links to the camera page still work.
- **Rooms with a name in Chinese (or any script without Latin letters) can be opened again (#196)**, thanks to rayw8108-git. Their address was empty, so the tab led back to the home page. Also fixed the `_unsubNotif is not a function` error in the console.
- **More pages and Settings no longer scroll under the top bar** on a phone or tablet. They scroll in their own area just below it, and the content fades out at that edge (on a desktop too).
- **Reordering cards without dragging (#195).** In edit mode every card has ‹ › buttons to move it one place. On an iPad, holding a card to drag it no longer opens the iPadOS menu.
- **Measure only for plugs (#191)**, thanks to coasting24 for the idea and the groundwork. A switch or plug card has a *Measure only* option in its settings (⋯): the card never switches and its popup has no switch button. For the fridge, the freezer or the server.
- **Confirm before switching.** Every card that switches on a tap (switches, plugs, lights, fans, locks) has a *Confirm first* option in its settings (⋯), with a question of your own. Meant for the things you do not want to switch by accident.
- **Template cards can ask first (#184).** A template card that toggles an entity or runs an action has a *Confirm first* option, with a question of your own ("Did you really water the plants?").
- **Camera popup plays through Home Assistant's own player (#189).** A camera that streams (HLS or WebRTC) now opens in the same player as Home Assistant's details dialog, with sound controls. Cameras without a stream keep the MJPEG view, and when that fails to load the popup tries Home Assistant's player too.
- **"Nobody home" while everyone was home (#180).** A person in a zone of their own called *Home* has the state `Home` instead of `home`. Their row in *Who is home* said Home, but the count, the presence pill and the Household card did not count them. They count now.

## 3.1.0

Everything from the six betas below, plus these changes since beta.6:

- **Coming from 3.0? Your cards stay.** 3.1 shows fewer cards by itself (see beta.4 below), but when you update from 3.0, every card your pages showed is kept: the thermostat, waste, scenes and energy on the home view, and covers, thermostats, media players, scenes, cameras, locks, doors and windows in the rooms. Rooms that only had those stay in the navigation too. They act like cards you added yourself, so edit mode removes one with the bin. This happens once; playing media and busy appliances on the home view now come through *Add card*.
- **HaCasa has a Discord server.** A few of you asked for a place to chat, so here it is: https://discord.gg/2Xgtqm8Xmw. Come by for quick questions, to share your setup, or to test betas. Bugs still go to GitHub issues.
- **HaCasa speaks Spanish (#176)**, thanks to AdriBM. Texts added since their translation still show in English for now.
- **A media player you add to a room by hand gets its own card.** HaCasa folds players on the same device into one card (a TV that shows up through Cast, Android TV and its own integration). That also folded the Music Assistant player into the Apple TV it plays on, so adding it did nothing. A player you add yourself now always keeps its own card.
- **Template cards placed through Add card showed "Template error" (#167)**, even with the right entity filled in. The card was saved once without its fields first, and the error from that first render came in late and stayed. It now saves in one go, late answers from an earlier render are ignored, and a warning from Home Assistant no longer counts as an error. Placing a template only asks for the entity when the template uses `$entity`; the other fields are optional and keep the template's own text when left empty. Hover a card that still says *Template error* to see Home Assistant's message.
- A template card from an old `config.json` without an id no longer disappears when it moves to the template library.
- **Energy page:** *Biggest consumers now* listed the solar panels and the home battery set under Settings → Energy as consumers, and devices drawing 0 W. It shows only what is using power now, like the energy popup.
- Phones: a long notification line (like the update notice in Spanish) was cut off at the top. The title stays on one line and the text wraps to two lines at most.

## 3.1.0-beta.6 (beta)

- **The Sensors page stayed empty** since 3.1.0-beta.4: its rows used a value that no longer existed and the page stopped rendering. It shows all sensors again.
- **Album art from Music Assistant did not show (#174).** Music Assistant hands out its artwork as a plain http address on your network, which the browser blocks on an https dashboard or away from home. The media card and popup now load the artwork through Home Assistant, like the HA media card does.

## 3.1.0-beta.5 (beta)

- **The weather card is the sky now.** Its glass shows the weather as a moving scene: a soft sun or moon glow in the corner, clouds drifting past, rain at three depths with drops on the glass, soft snow, hail, fog banks, wind, and thunderstorms with forked lightning from different places that lights up the clouds. On the card: the temperature with "feels like" behind it, today's high / low and expected precipitation in the corner, and tomorrow as one sentence ("Tomorrow partly cloudy, 16° and a 20% chance of rain"). With *Animations* off the sky is a still picture.
- **Animated weather icons** for everything that shows other weather than now: the hours and the week in the weather popup and the weather next to the greeting.
- **Weather popup:** the header is the same sky as the card and fades into the popup.
- **Weather next to the greeting:** the icon sits next to the temperature, and the four hour tiles are one glass bar with five hours and tomorrow.

- **Settings could be lost after a bad connection (#172).** When Home Assistant could not be reached at the moment the panel opened (a tablet waking up, HA restarting), the panel treated that as "no settings yet" and showed the setup wizard, and finishing or skipping it replaced the real settings. Now the panel keeps trying until the settings are loaded, refuses to save before that, and the wizard adds to settings that already exist instead of replacing them.
- **Graph card settings froze the panel** when the period was changed: the card on the page and its live preview kept reloading each other's history. History is now cached per period.
- Card picker: the English descriptions of the Security, Household, List, Timers, Car, Solar, Garden and Air quality cards were still in Dutch.
- Phones: the four brightness steps on a light card now fit next to the slider (the last one was cut off), the top bar's pills end at the right edge like the logo does on the left, and the media card's progress line no longer touches the buttons.
- README and docs home page open with a new header image; the demo video sits in a collapsed section under it.

## 3.1.0-beta.4 (beta)

- **Fewer cards by default.** The home view starts with Attention (now always there, "all is well" when nothing needs it), Weather, Household, and Security and Agenda when an alarm, a lock or a calendar exists. A room shows its lights, plugs and motion sensors that are reachable. Everything else (thermostat, media players, waste, scenes, energy, list, timers, car, solar, garden; in a room: covers, fans, locks, doors and windows, cameras, scenes, light scenes, air quality …) is added through edit mode → *Add card*, where the room's own entities are listed first, and removed again with the bin instead of hidden. Groups, graphs and template cards you made stay where they are. A room without a reachable light, plug or motion sensor and without anything you added is left out of the navigation (Settings → Rooms still lists every room by hand). Cards that showed up by themselves before are not carried over: add them back once. The *Media* and *Weather card* switches under Settings → Home page are gone with it.
- **Agenda popup is a calendar now:** a week grid with a colour per calendar, an all-day row, a now-line and a column with what is on now and next; *Day* and *List* views (the list is the default on phones), ‹ today › to page through, calendars to hide, and a tap on an event for its time, location and description. The panel fetches six weeks of events for it.
- **The alarm pill opens the Security popup** now (arm or disarm with the keypad, what is open, locks, cameras), so there is one popup for it.
- **Seven new cards:** *Security* (alarm, open doors and windows, locks, cameras: one card, one popup to arm, lock and look), *Household* (who is home, with pictures; with the Proximity integration or a travel-time sensor named after the person it says "on the way · 12 km · 14 min"), *List* (a to-do or shopping list with tick boxes, an add field and *Clear completed*), *Timers* (timer helpers counting down, +5 / +15 / +60), *Car* (charge ring, range, charging power, done at, start / stop), *Solar* (power now, today's yield, home battery, your own share) and *Garden* (watering zones as buttons, next run, rain today). Security, Household, List and Timers appear by themselves when the entities exist (hide them in edit mode like any card). Car and Garden come through *Add card* and are set up in their own card settings; Solar takes its sensors under **Settings → Energy**.
- **Air quality card per room:** a room with a CO₂, VOC, fine dust, AQI, NO₂ or ozone sensor gets a card with up to four readings rated good / so-so / poor, a one-line advice and the humidity.
- **Lights popup:** every lamp that is on, per room, with a brightness slider on its row (*Hide sliders* turns that off), on / off per room, and a hint for a lamp that has been on for a while in a room where nothing moved.
- **Weather popup:** rain for the next two hours as a graph (Buienradar's minute forecast when present, else the hourly forecast) with a line like "rain from 16:20, about 25 min", eight hours, the week as a temperature bar per day and the details as tiles.
- **Energy popup:** a flow block (solar → house, grid in or out, battery charging or discharging, your own share) when a solar sensor is set under Settings → Energy, today per hour with the solar share in yellow, and the biggest consumers right now with a switch for the plugs among them and a note when nobody is in that room.
- **Media popup:** every player in the house with a volume slider each, grouping (join to the player you opened, *Everywhere*, *Ungroup*) where the integration supports it, a seek bar and *Stop all*.

- **Motion:** pop-ups, menus and toasts now leave the screen with a short animation instead of vanishing; switching pages or rooms crossfades the old view into the new one; a card that turns on gets an icon pop and a light sweep, and cards and their buttons press down under your finger; numbers (power, temperatures, setpoints) count to their new value; the phone bar's active tab grows and shows its label with a transition, page filters have a sliding highlight; thermostats that are heating or cooling get a soft breathing glow, running fans spin, the weather icon drifts and the hourly forecast tiles stagger in; history and forecast pop-ups show a shimmer while loading and sparklines draw themselves. Saving settings now confirms with a toast as well. Everything respects the system *reduce motion* setting, and **Settings → General → Animations** switches it all off for a slow wall tablet.
- **Groups come in two kinds now:** a *light group* or a *plug group* (switches, plugs, fans). A light group gets the light card's bottom line: *brightness steps* or *colours* under **Bottom** in its card settings, aimed at every light in the group at once. Groups also take tap / hold behaviour and action buttons like other cards (an action without an `entity_id` targets all members). Existing groups keep working: one with only lights counts as a light group, anything else as a plug group.
- **Group popup:** a light group with dimmable lights gets a brightness slider, *together* (one slider for all) or *per light* (one under every light). Holding a member opens that light, fan or switch in its own popup, with an arrow back to the group.
- **New group style *counter*:** how many members are on as a big number, with a progress line and the names of the lit members underneath.
- **Group and graph settings preview:** the live preview in the card settings now follows the name, icon, kind, style and members (or sensor and period) as you change them; it used to show the saved version until you pressed Save.
- **Status pills are yours now:** the pills under the notification line (lights, doors & windows, notices) can be hidden, edited, dragged into a new order and joined by your own. Open the page settings (hold the title, or Settings → Pages) and look for *Status pills*. A pill of your own has an icon, a text (plain or Jinja; empty shows the entity's state), an optional entity, what a tap does (Home Assistant dialog, toggle, go to a page, nothing) and when it lights up. Every pill, built-in ones included, can be shown on a condition: a simple comparison on an entity or a Jinja template, the same as cards. Room pages can have pills too. A live preview shows the row while you edit.
- **Card defaults redone:** the tab shows a preview of one of your own cards per kind (lights, switches, plugs, sensors, thermostats …). Tap one to set its defaults, with the preview updating as you choose.
- **Drag to reorder** in the page settings card list and in Settings → Rooms; the arrows still work.
- **Edit mode tidied up:** a hidden card now leaves the row instead of staying in it dimmed. Two buttons above the row, only while editing: *Hidden cards* (with a count) opens the cards hidden on that page with a small preview each, to show them again one by one or all at once, and *Add card* opens the card picker, so you no longer scroll to the end of the row for it. Hiding a card uses an eye with a line through it instead of the ×. Cards hidden by a condition stay in the row, dimmed, so their settings are still reachable.
- **Icon picker:** every icon field (card settings, status pills, quick actions, modes, More menu, template cards, groups, light scenes, notification lines, action buttons) now has a button with the current icon. It opens a search over all Material Design Icons that Home Assistant ships, with the most used home icons shown first. Search works on names, aliases and categories, and common Dutch and German words (deur, Tür, verwarming, Lampe …) find the English-named icons. Typing `mdi:…` yourself still works.
- **Your icon wins:** an icon you pick now shows exactly as picked. Before, MDI icons with a word like *lightbulb*, *door* or *home* in their name were swapped for HaCasa's own drawing of a lamp, door or house, so `mdi:lightbulb-group` showed up as a table lamp. HaCasa's own icons can be picked too (`hacasa:<name>`), and the picker shows them in a section of their own next to Material Design Icons, with an *All / HaCasa / MDI* filter. The icon button now sits after the text field.
- **53 new HaCasa icons** in the panel's thin-line style: bulb, bulb group, ceiling light, floor lamp, LED strip, spot, wall light, bed, sofa, bath, shower, toilet, desk, kitchen, stairs, garage, gate, blinds, curtain, open window, doorbell, key, shield, bell, alarm clock, air conditioner, air purifier, snowflake, speaker, play, headphones, book, movie, palette, fridge, kettle, vacuum, printer, router, phone, laptop, car, EV charger, bike, plant, tree, person, people, paw, star, heart, info and check.
- **Dismissing a notification** in the Attention popup (*Close*) now removes it straight away; it used to stay in the list until the page was reloaded.
- **Panel settings is now HaCasa settings.**
- **⋯ on every card's popup:** groups, light scenes, agenda, waste, energy and attention popups now have the options button too, with *Card settings* (for a group: name, members and condition) and *Hide on this page*. *Open in Home Assistant* only shows when there is an entity behind the card. The home thermostat can now be hidden from its menu as well.
- The on/off chips for the notification line in the page settings had a dimmed grey look; they now match every other pill.
- Unavailable lights, fans and covers no longer show their slider.
- Saving the page settings popup no longer drops cards that were added to the page by hand.

## 3.1.0-beta.3 (beta)

- **Home view on phones with quick actions** (#169): the greeting, notification line and pills were pushed up under the top bar, leaving a gap above the cards. A desktop-only rule for the quick-action row was leaking into the phone layout; it is now limited to desktop widths.

## 3.1.0-beta.2 (beta)

- **Non-admin users** (#144): template cards say *only for administrators* instead of showing an error, the System page says why host and core figures are missing, the Template cards settings carry the same note, and *install* on an update opens Home Assistant's dialog instead of failing silently.
- **Room cap gone** (#146): automatic room mode no longer stops at nine rooms. **Settings → Rooms → Maximum** sets a limit if you want one.
- **Room photo lookup** (#149): paths that gave a 404 are remembered for the session, so a reload no longer retries every extension for every room.
- **Plurals** (#152): "1 sensor", "1 battery low", "1 update" instead of "1 sensors".
- **Popups** (#153): a popup whose entity disappears while it renders closes instead of breaking the panel.
- Dead code for the old Lights / Doors home cards removed (#155).

## 3.1.0-beta.1 (beta)

- **Edit mode:** administrators pick **More → Edit room** (or *Edit home view*), or hold the page title. The strip then shows every card of the page: drag a card by its grip to reorder, × hides it, hidden cards stay in the row dimmed with an eye to bring them back, a tap opens the card settings, and an **Add card** tile sits at the end. *Done* in the bar at the bottom (the bottom nav on phones) leaves edit mode. This replaces the up/down list in Page settings for ordering.
- **Template cards as a library:** a template card now lives in **Settings → Template cards** as a reusable definition. The entity is chosen when you place it (`$entity` in the templates), and the template marks which fields (text, label, condition) are **filled in when placing**. Place the same template as often as you like through edit mode → Add card → Template; each copy keeps its own values, name and icon. A template can also be written right in the picker, once for that page or kept in the library. Template cards that were pinned to a page are moved to that page's cards automatically.
- **Card picker:** Add card opens a picker like Home Assistant's: *Devices* (light, switch or plug, door or window, motion, on/off sensor, value, media, thermostat, shutter, fan, lock, camera, other — then the matching entities), *HaCasa cards* (weather, agenda, waste, energy, attention, home thermostat, scenes and light scenes of a room, a new group or graph configured right there) and *Your own cards* (a template from your library). A tap on a group or graph in edit mode edits it. Cards added by hand are removed with the bin in edit mode; the panel's automatic cards are hidden with × and come back dimmed with a banner.
- **Simple conditions:** the visibility condition can be a plain comparison (entity · is / is not / greater / less · value) next to the Jinja template; every card in edit mode, including the panel's own, gets this.
- **Add card:** from edit mode, add any light, switch, sensor, media player, cover, thermostat, lock, fan, camera… to the home view or a room. Entities without an area come first, entities from other rooms carry their room name. By default the card is added in HaCasa only (`pages[room].add`); administrators can instead move the entity's area in Home Assistant. A plain sensor becomes a **value card**: the number large, the name under it, the last change at the bottom; a tap opens its details. Groups, graphs and template cards start from the same tile and land in their settings tab with the room filled in.
- **Card settings redone:** a live preview of the card next to the form, so every change shows before you save; settings grouped under Appearance, Behaviour, Action buttons and Advanced; choices as buttons with a *std* marker for what the Card defaults give you; action buttons as one row each with a service picker and a JSON check; templates folded away. Door, window and motion cards get a **Kind** choice for sensors with a missing or wrong device class.
- **Visible (condition):** every card, and every template card, can carry a Jinja condition. The card is hidden when it renders false, 0, no, off, none or nothing; *show when false* inverts it. For the home-maintenance use case from #167, and anything else that should only appear when it matters.
- **••• in popups:** the options button now opens a small menu over the popup instead of replacing its contents: Card settings, Open in Home Assistant, Open device (when the entity belongs to a device) and Hide on this page. On phones it is a sheet at the bottom. Esc or a tap outside closes just the menu.
- **Graph card:** Settings → Graphs adds a card with the line of one numeric sensor (temperature, humidity, power, …) over the last 3 hours to 7 days, on the home view or in a room. Current value in the corner, average and range under the name; tap opens the Home Assistant history dialog. Door, window and motion cards get the same layout with **Bottom → graph (on/off line)**.
- **Bottom bar on phones and tablets:** the menu button and the search button in the top bar are replaced by a glass pill at the bottom with icon tabs — the rooms (opens the room list with Home on top, or the floors when navigation is set to floors), two shortcuts (Sensors and Energy by default; pick any page or none under Settings → General → Shortcut 1 / 2) and More — plus a separate search button. Only the active tab slides open to show its name. Search opens in the bar itself, with the results above it. Prefer the 3.0 layout? **Settings → General → Bar on phones → at the top** brings the menu and search buttons in the top bar back.
- **Settings slimmed down:** the Groups and Graphs tabs are gone; groups and graphs are made and edited on the page itself (edit mode → Add card → HaCasa card). Card defaults use the same pill buttons as the card settings.
- **More on phone cards:** the waste card shows the pickup after the next one at the bottom, and the agenda card the appointment after the next one (on wider screens both were already in the side column).
- **Thermostat card:** the big number is now the current temperature; the setpoint stays on the slider and is listed under the name, next to one extra item you pick under Bottom line in the card settings (or for all thermostats under Card defaults): humidity or the active preset (automatic), heating time today, outside temperature, or nothing. Phones show that item at the bottom.

## 3.0.5

- **Update notice:** when a new HaCasa Nova is out, administrators see it in the notification row on the home page. Tap it for the changelog and an Install button (Home Assistant's update dialog, from HACS). Installs without HACS check GitHub instead, at most twice a day. Can be turned off under Panel settings → General → Check for updates.
- Lines in the notification row can now be tapped when they lead somewhere.
- For developers: `npm run deploy:dev` builds a dev variant (`hacasa-nova-dev`) that runs next to the HACS install in your own Home Assistant. See the [development guide](https://damianeickhoff.github.io/HaCasa/development/).

## 3.0.4

Maintenance release; the panel works the same as 3.0.3.

- Build tool esbuild updated to 0.28.1 (security advisory GHSA-67mh-4wv8-2f99 affects only esbuild's development server, which HaCasa Nova does not use; the released file was never affected).
- README: a Community section and links to [GitHub Discussions](https://github.com/damianeickhoff/HaCasa/discussions) for questions, ideas and showing your setup.
- New CONTRIBUTING.md and SECURITY.md (report security problems privately via the Security tab).

## 3.0.3

README and docs only; the panel is unchanged since 3.0.2.

- A 40-second demo video, playing on the docs home page; the README header links to it.
- New docs page [Best experience](https://damianeickhoff.github.io/HaCasa/best-experience/): make HaCasa Nova your start page, hide the sidebar, wall tablet tips. Linked from the README.
- The Cards page in the docs shows a picture of every card.

## 3.0.2

- The README now displays properly inside HACS: one logo image that reads on light and dark backgrounds instead of a light/dark switch HACS cannot show, plain notes instead of GitHub-only alert boxes, and absolute links.

## 3.0.1

The HaCasa logo is back ([#159](https://github.com/damianeickhoff/HaCasa/issues/159)).

- The original HaCasa logo by Fredrik Persson is used again: in the panel (top left), the README and the docs site.
- New icon `hacasa:logo`, registered by the panel, for the sidebar (`sidebar_icon: hacasa:logo`) or anywhere else Home Assistant takes an icon. Load the file with `frontend: extra_module_url` so the icon is there at startup; see the [installation guide](https://damianeickhoff.github.io/HaCasa/installation/#2a-sidebar-panel).

## 3.0.0 · HaCasa Nova

The HaCasa reboot. A complete rewrite as a Home Assistant panel, built on the [Homio](https://github.com/iamtherufus/Homio) design by iamtherufus. Nothing from v2 carries over; v2 lives on the [`legacy`](https://github.com/damianeickhoff/HaCasa/tree/legacy) branch.

- One file, `hacasa-nova.js`, usable as a sidebar panel (`panel_custom`) or as a dashboard card (`custom:hacasa-nova-card`). No other frontend dependencies.
- Rooms built from Home Assistant areas, with photos, temperature and humidity.
- Home view with greeting, weather, notification line, status pills, quick actions and home cards.
- Cards for lights, switches, smart plugs, power strips, appliances, media, climate, covers, fans, locks, vacuums, humidifiers, sensors, cameras, groups, scenes, light scene presets and Jinja template cards.
- Built-in Sensors, Energy, Automations, Cameras and System pages.
- Setup wizard, settings page and per-card settings, stored per Home Assistant user.
- Search, presence, alarm keypad, doorbell camera popup, modes, idle screen.
- English and Dutch.

### Known issues

Tracked in [#158](https://github.com/damianeickhoff/HaCasa/issues/158). The main ones:

- Template cards, your own notification lines and the System page's host info need an administrator account; for other users they stay empty without a hint ([#144](https://github.com/damianeickhoff/HaCasa/issues/144)).
- The font is loaded from Google Fonts ([#145](https://github.com/damianeickhoff/HaCasa/issues/145)).
- Automatic room mode shows at most 9 rooms ([#146](https://github.com/damianeickhoff/HaCasa/issues/146)).
- Built-in page addresses are Dutch (`/instellingen`, `/sensoren` …) and an area with the same name can't be opened ([#147](https://github.com/damianeickhoff/HaCasa/issues/147)).
- The dashboard card only works in a Panel view ([#148](https://github.com/damianeickhoff/HaCasa/issues/148)).
- Rooms without a photo cause a burst of 404s in the browser console ([#149](https://github.com/damianeickhoff/HaCasa/issues/149)).
- The plug timer runs in the browser and stops when the panel closes ([#150](https://github.com/damianeickhoff/HaCasa/issues/150)).
