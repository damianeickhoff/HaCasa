# Themes

A HaCasa theme restyles the panel: the accent colour, lit cards, the glass, corners, spacing, shadow, font, and anything else with your own CSS. A theme is one plain `.css` file, so you can send it to someone, keep it in a gist, or put it in the gallery.

**Settings → Appearance → Theme** has *Nova*, *Classic* and *Community*. *Community* opens the [gallery](#gallery) with themes other people made. To make your own, open **Custom theme** right below it. The editor sits next to the scaled preview of your dashboard, so every change shows right away, on computer, tablet or phone. **Done** saves it. **Cancel** puts everything back.

## Try one here

Start from one of the four looks and change it: the preview and the file follow. The editor in the panel does the same on your own dashboard, with a lot more to change.

<div class="hc-thm" data-hc-themes data-liv-day="../assets/home/living-day.jpg" data-liv-eve="../assets/home/living-eve.jpg" data-art="../assets/home/abstract.jpg">
<noscript>This preview needs JavaScript.</noscript>
</div>

## The editor

- **Style**
    - **Start from**: Nova, Nova light, Classic, Classic dark, Midnight, Sand and Classic Gold. Picking one sets the look underneath and resets the colours and shapes. Your own CSS stays.
    - **Colours**: the accent (the active room, buttons that are on, what's selected) and lit cards, each with a few swatches, a colour picker and a hex field. On a light colour the text of a lit card turns dark by itself. On Nova you can also switch off *Lights in their own colour*.
    - **Glass** (Nova): light or smoked glass, how much of the photo shows through, and the blur.
    - **Overlay**: the veil over the background that keeps the text readable: the standard one, a colour of your own with its opacity, or none. What you pick here replaces the overlay of the default background. A page can still have its own (see [Photos](photos.md#brightness-blur-crop-and-overlay)); the editor names those pages, and **Let them follow the theme** removes theirs.
    - **Shape and spacing**: corners (Nova; for Classic, use the corners under *Cards*), the space between cards and the font. Only fonts already on your device are offered; a theme never loads anything from the internet.
    - **Shadow**: none, soft, strong or custom. *Custom* gives the shadow under cards, pills and the top bar its own colour, opacity, blur and distance. With distance 0 it becomes a glow all around.
    - **Cards**, **Text and icons**, **Colours per state**, **Pills**, **Top bar**, **Popups and settings**: finer options, folded up until you need them. See [Finer options](#finer-options).
    - **Readability**: the contrast of text on cards, on lit cards, on the accent and on every other colour your theme sets, measured over an average photo. 4.5:1 reads well.
- **CSS**: your own CSS, with a check under it and the list of part names. Tap a name to add a rule for it.
- **Share**: the file itself, **Download .css**, **Copy**, and **Back to Nova**. You can import a theme by dropping a `.css` file or pasting its text.
- **Gallery**: themes other people shared. See [Gallery](#gallery).

Picking Nova or Classic while you use a theme of your own doesn't throw it away: **Put … back** next to *Custom theme* brings it back.

### Finer options

Everything here starts at *default*, which means Nova or Classic decides. The number next to a group shows how many options you've changed, and **Back to default** resets that group.

- **Cards**: their own corners, a border (width and colour), the size of the cards (80 to 120%, on a tablet or computer with one row of cards).
- **Text and icons**: the size of the title, the value and the small text on cards, the size of the icons, and a round plate behind them.
- **Colours per state**: cards that are off, open (covers, doors and windows), heating and cooling. The text turns light or dark by itself. What's on is the lit card colour under *Colours*.
- **Pills**: colour, blur, corners and border.
- **Top bar**: colour, blur and corners. It follows the pills until you give it its own.
- **Popups and settings**: colour, blur, corners, and the corners of buttons on cards and in popups.

## The file

```css
/* HaCasa theme
   name:    Midnight
   author:  Damian
   version: 1
   base:    nova
*/
:host {
  --hc-accent-color: #7aa7ff;
  --hc-lit-color: #3d6fd9;
  --hc-surface: rgba(14,18,30,.5);
  --hc-radius: 16px;
}

[part~="card"][part~="light"][part~="on"] {
  box-shadow: 0 0 0 2px var(--hc-accent), 0 0 30px -6px var(--hc-accent);
}
```

The comment at the top names the theme. `base` is the look underneath: `nova`, `nova-light`, `classic` or `classic-dark`. Importing a theme switches to it. The `:host` block sets the inputs below. Everything after it is your own CSS. A theme always wins over HaCasa's own rules, so you don't need `!important`.

## Inputs

| Input | What |
|---|---|
| `--hc-accent-color` | the accent; `--hc-on-accent-color` is the text on it, `--hc-accent-soft-color` the softer version for the active room |
| `--hc-lit-color` | lit cards; `--hc-lit-ink-rgb` is their text as `r,g,b` (`29,29,31` for dark text) and `--hc-lit-icof: brightness(.1)` darkens their icons; on Nova, `--hc-lit-tinted` is the base a coloured lamp mixes into, and `--hc-lit-follow` how much (`0%` for none) |
| `--hc-surface` | the card and pill glass (Nova) |
| `--hc-ink-rgb`, `--hc-ink-inverse-rgb` | the text colour as `r,g,b`, and the colour of text on it; set them on a part to give it its own ink, and every text, line and fill inside follows |
| `--hc-radius`, `--hc-radius-sm` | corners (Nova) |
| `--hc-card-radius`, `--hc-pill-radius`, `--hc-bar-radius`, `--hc-popup-radius`, `--hc-button-radius` | corners per part (Nova and Classic) |
| `--hc-card-border-width`, `--hc-card-border-color` | the border of cards; `--hc-pill-border-width` and `--hc-pill-border-color` for pills and the top bar |
| `--hc-card-scale` | the size of the cards, `.8` to `1.2`, with one row of cards on a tablet or computer |
| `--hc-title-k`, `--hc-value-k`, `--hc-small-k` | the size of the title, the value and the small text on cards (`1` is normal) |
| `--hc-icon-k`, `--hc-icon-bg` | the size of card icons, and the colour of a round plate behind them |
| `--hc-off-color`, `--hc-off-ink-rgb` | cards that are off, and their text |
| `--hc-pill-surface`, `--hc-pill-ink-rgb`, `--hc-pill-blur` | pills: colour, text and blur |
| `--hc-bar-surface`, `--hc-bar-ink-rgb`, `--hc-bar-blur` | the top bar; without these it takes the pills' |
| `--hc-popup-surface`, `--hc-popup-ink-rgb`, `--hc-popup-blur` | popups, menus and the settings panes |
| `--hc-blur` | the glass blur (Nova) |
| `--hc-gap` | the space between cards |
| `--hc-shadow-k` | shadow strength: `0` none, `1` normal, `2` strong |
| `--hc-card-shadow-color`, `--hc-card-shadow-blur`, `--hc-card-shadow-y` | a shadow of your own under cards, pills and the top bar: its colour with opacity (`rgba(0,0,0,.35)`), blur and distance |
| `--hc-wash` | the overlay between the background and the cards: `none`, or an image such as a gradient |
| `--hc-font` | the font stack |
| `--hc-warn`, `--hc-alert`, `--hc-ok`, `--hc-open`, `--hc-heat`, `--hc-cool` | the status colours; add `--hc-open-ink-rgb`, `--hc-heat-ink-rgb` or `--hc-cool-ink-rgb` to fill the whole card with the colour |

An input ending in `-ink-rgb` is a text colour as `r,g,b`. Give a light surface dark text (`29,29,31`) and the icons on it turn dark too.

Tokens such as `--hc-ink-2` or `--hc-fill-3` are computed from the ink on every card and popup, so setting them in `:host` does nothing. The CSS tab warns when you try. Use them in your own rules: `color: var(--hc-ink-2)`.

## Part names

Your own CSS targets part names, not HaCasa's internal class names. Part names stay the same across updates; class names don't. The CSS tab warns when a rule uses a class name.

`background`, `topbar`, `logo`, `nav-link` (+ `active`), `eyebrow`, `greeting`, `subtitle`, `ticker`, `pill` (+ `on`), `weather-summary`, `card-row`, `card`, `card-icon`, `card-state`, `card-name`, `card-info`, `overlay`, `popup`, `popup-title`, `menu`, `toast`, `banner`, `tab-bar`.

A card also carries its state (`on`, `unavailable`, `colored`, `heating`, `cooling`) and its kind (`light`, `climate`, `cover`, `media`, `camera`, `weather`, `fan`, `plug`, `group`, `people`, `security`, `todo`, `air`, `garden`, `timers`, `ev`, `sensor`, `graph`). So `[part~="card"][part~="climate"][part~="heating"]` is a thermostat that is heating.

## What a theme can't do

A theme only styles the panel. Before a theme is applied, these are refused:

- `@import`
- `url()` to anything but an image written into the file as `data:`
- anything script-like

The editor shows why, and the theme isn't applied until it's fixed. Your theme is stored with your dashboard settings (per user), like the rest of your look.

## Gallery

The gallery is a public GitHub repository of `.css` files. HaCasa only loads it when you open the Gallery tab. **Try it** puts a theme in the preview; **Done** keeps it. To share yours, download it and add it with a pull request. A theme with its own CSS is read by a person before it's listed.
