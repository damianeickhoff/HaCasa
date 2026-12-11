# Themes

A HaCasa theme restyles the panel: the accent colour, lit cards, the glass, corners, spacing, shadow, font, and anything else with your own CSS. A theme is one plain `.css` file, so you can send it to someone, keep it in a gist, or put it in the gallery.

Open **Settings → Appearance → Custom theme**. The editor sits next to the scaled preview of your dashboard, so every change shows right away, on computer, tablet or phone. **Done** saves it. **Cancel** puts everything back.

## The editor

- **Style**
    - **Start from**: Nova, Nova light, Classic, Classic dark, Midnight, Sand and Classic Gold. Picking one sets the look underneath and resets the colours and shapes. Your own CSS stays.
    - **Colours**: the accent (the active room, buttons that are on, what's selected) and lit cards, each with a few swatches, a colour picker and a hex field. On a light colour the text of a lit card turns dark by itself. On Nova you can also switch off *Lights in their own colour*.
    - **Cards and pills** (Nova): light or smoked glass, how much of the photo shows through, and the blur.
    - **Shape and spacing**: corners (Nova), the space between cards, the shadow and the font. Only fonts already on your device are offered; a theme never loads anything from the internet.
    - **Readability**: the contrast of text on cards, on lit cards and on the accent, measured over an average photo. 4.5:1 reads well.
- **CSS**: your own CSS, with a check under it and the list of part names. Tap a name to add a rule for it.
- **Share**: the file itself, **Download .css**, **Copy**, and **Back to Nova**. You can import a theme by dropping a `.css` file or pasting its text.
- **Gallery**: themes other people shared. See [Gallery](#gallery).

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
| `--hc-blur` | the glass blur (Nova) |
| `--hc-gap` | the space between cards |
| `--hc-shadow-k` | shadow strength: `0` none, `1` normal, `2` strong |
| `--hc-font` | the font stack |
| `--hc-warn`, `--hc-alert`, `--hc-ok`, `--hc-open`, `--hc-heat` | the status colours |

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
