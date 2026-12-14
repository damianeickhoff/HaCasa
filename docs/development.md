# Development

HaCasa Nova is written with [Lit](https://lit.dev) and bundled with [esbuild](https://esbuild.github.io) into one file.

```bash
git clone https://github.com/damianeickhoff/HaCasa.git
cd HaCasa
npm install
npm run watch            # rebuilds dev/build/hacasa-nova.js on every change
```

`npm run dev` builds once into `dev/build/` (git-ignored), which the dev pages load. `npm run build` is the release build into `dist/`, which is only committed with a release; it is copied to `dev/build/` as well.

## Run it outside Home Assistant

The `dev/` folder runs the panel in a normal browser against a mock home:

```bash
npx http-server .. -p 8097 -c-1
```

then open `http://localhost:8097/HaCasa/dev/index.html` (adjust the folder name).

| page | what it is |
|---|---|
| `dev/index.html` | the panel with the mock home (`dev/mock-hass.js`); `?lang=nl` for Dutch, `#/kitchen` for a room |
| `dev/index.html?packs` | with icon packs installed: the real Custom Brand Icons (from a CDN) and small made-up ones, also a slow and a broken one |
| `dev/index.html?shot&popup=light:light.floor_lamp` | screenshot mode: no hints, animations off, a popup opened |
| `dev/card.html?fresh` | the dashboard card with empty settings, so the setup wizard shows |
| `dev/phones.html` | three phones side by side (the README image) |
| `dev/icons.html` | every icon |

Room photos are looked up under `/images/rooms/` of the served folder; without them the rooms get gradients.

## Inside Home Assistant: a dev panel next to the real one

`npm run build:dev` builds a variant that registers its own names (`<hacasa-nova-dev>`, `custom:hacasa-nova-dev-card`) and keeps its own settings (copied once from your real ones). It runs side by side with the version installed through HACS, so the household keeps the stable one while you experiment.

1. Tell the deploy script where your Home Assistant `www` folder is, in `deploy.local.json` (git-ignored):

    ```json
    { "target": "//homeassistant/config/www/hacasa-dev" }
    ```

    (any path to `/config/www/hacasa-dev`: a mapped network drive, a Samba share, …)

2. Add the dev panel to `configuration.yaml` once and restart Home Assistant:

    ```yaml
    panel_custom:
      - name: hacasa-nova-dev
        url_path: hacasa-dev
        sidebar_title: HaCasa dev
        sidebar_icon: mdi:flask-outline
        require_admin: true
        module_url: /local/hacasa-dev/hacasa-nova-dev-loader.js
    ```

3. After every change: `npm run deploy:dev` and reload the browser. The loader picks up the new build by itself, no restart needed.

Releases go the normal way (see [Releasing](#releasing)), and you update your own install through the Marketplace like any other user.

## Layout

```
src/
  panel.js      <hacasa-nova> element: navigation, header, strip, routing, popups
  card.js       <hacasa-nova-card> wrapper for dashboards
  model.js      registries and states → rooms and the home model
  cards.js      card renderers and tap/hold behaviour
  popups.js     popups and the card settings form
  setup.js      the setup on the first visit
  fresh.js      notices that the browser runs an old copy after an update
  pages.js      Sensors, Energy, Automations, Security, System
  settings.js   the settings page and per-user storage
  features.js   quick actions, doorbell, updates, light scenes
  extras*.js    keypad, history, statistics, calendar
  studio.js     the settings and edit mode next to the page
  saver*.js     the screensaver
  widgets.js    the widgets next to the title
  integrations/ the Library, Music and Photos pages and WashData
  i18n.js       t(), the language list and fallbacks (the Dutch text is the key)
  lang/         one file per language (en.js, de.js, …), found by build.mjs
  styles.js     all CSS; the theme tokens (--hc-*) at the top
  tokens.js     the tokens computed from the ink colour, and the list of surfaces that re-declare them
  themes.js     user themes: reading, checking and applying a theme file, and the theme editor
  theme-look.js the finer theme inputs (corners, borders, state colours, pills, top bar, popups, icons) as CSS
  parts.js      the stable part names for themes (class → part, applied after every render)
icons/          SVG icons, drawn by dev/make-icons.mjs, inlined by build.mjs
dist/           the built file Home Assistant loads (committed with each release, for the Marketplace and HACS)
docs/           this site (MkDocs Material)
```

## Styling

Nova is themeable: a theme sets the `--hc-*` custom properties, and everything restyles with it. So no colour, corner radius, glass blur or shadow is written as a literal value. They are the tokens from the top of `src/styles.js` (`:host`) and `src/tokens.js`:

| For | Use |
|---|---|
| Text | `var(--hc-ink)`, `--hc-ink-2` (secondary), `--hc-ink-3` (muted), `--hc-ink-4` (faint) |
| Fills on glass: hover, buttons, rows, chips | `var(--hc-fill-1)` … `--hc-fill-8` (light to strong), `--hc-track` / `--hc-track-on` for bars and sliders, `--hc-progress` |
| Lines | `var(--hc-line)`, `--hc-line-soft`, `--hc-line-on` |
| Selected | `var(--hc-accent)` with text `var(--hc-on-accent)`; the softer active room or tab pill is `var(--hc-accent-soft)`. In Classic the selected look is `var(--k-sel)` / `var(--k-on-sel)`, which follow a theme accent |
| Cards | `var(--hc-surface)`, lit `var(--hc-lit)`; a lit card with a coloured bulb mixes `--hc-lit-follow` of the bulb (`--bulb`, set by `cards.js`) over `--hc-lit-tinted` |
| Status | `var(--hc-warn)`, `--hc-alert`, `--hc-ok`, `--hc-open`, `--hc-heat`; softer versions with `color-mix(in srgb, var(--hc-alert) 35%, transparent)` or, for pale text, `color-mix(in srgb, var(--hc-alert) 30%, white)` |
| Dark wells, scrims, panes | `rgba(var(--hc-shade-rgb), .3)`, `rgba(var(--hc-pane-rgb), .6)`, `rgba(var(--hc-pane-2-rgb), .8)` |
| A grey that reads on light and dark surfaces | `rgba(var(--hc-neutral-rgb), .12)` |
| Shadows | `var(--hc-shadow)` (cards), `--hc-shadow-pill`, `--hc-shadow-float`, `--hc-shadow-modal`, `--hc-highlight`, or your own geometry with `rgba(var(--hc-shadow-rgb), calc(.3 * var(--hc-shadow-k)))` |
| Corners | `var(--hc-radius-sm)` 6 · `--hc-radius` 8 · `-md` 10 · `-lg` 12 · `-xl` 14 · `-2xl` 22, or an offset such as `calc(var(--hc-radius) + 8px)`; pills stay `999px`, circles `50%` |
| Glass blur | `blur(var(--hc-blur))`, `blur(var(--hc-blur-strong))` |
| Font | `var(--hc-font)` |
| Settings and the studio | `var(--hc-ui-accent)`, `--hc-ui-accent-ink` (not themed) |

Every surface (a card, pill, popup or pane; the list is `SURFACES` in `src/tokens.js`) re-declares the ink tokens. A theme that gives a surface its own ink only sets `--hc-ink-rgb` (and `--hc-ink-inverse-rgb`) on it, and every text, line and fill inside follows; that is how Classic makes its white cards. So `var(--hc-fill-3)` on a white Classic card is a dark fill. For an alpha that has no token, write `rgba(var(--hc-ink-rgb), .45)`. A literal `#fff` or `white` stays white everywhere, so it is only right for something that must be white on any theme, such as text on a photo; mark it `literal:`.

Colours in JavaScript follow the same rule: put a token in the inline `style` (`style="background:var(--hc-fill-7)"`). An SVG presentation attribute such as `stroke="#fff"` can't take `var()`, so write `style="stroke:var(--hc-ink)"` instead.

A value that really has to stay literal, such as a brand colour, a photo or camera gradient, or a weather illustration, gets a comment on the same line: `/* literal: Netflix brand red */` in CSS, `// literal: why` in JavaScript. Inside an HTML template, where a comment would show as text, put the value in a named constant and comment that.

`npm run tokens:check` (also run by CI) counts the hard-coded colours, radii and blurs per file against `dev/token-baseline.json` and fails when a file gains one. A new file starts at zero. The baseline still holds the values that haven't moved to tokens yet. When you remove some, run `npm run tokens:update` to lower the baseline so they can't come back. `node dev/token-audit.mjs` gives the full inventory.

### Parts

Custom CSS in a theme shouldn't depend on Nova's class names, which change whenever the markup does. Instead, the main pieces carry stable part names in a `part` attribute, and those names are the public API. A theme targets them with `[part~="card"]` or `:host::part(card on)`. A Home Assistant theme or card-mod outside the panel can use `hacasa-nova::part(card)`.

| Part | What | Extra names it can carry |
|---|---|---|
| `background` | the photo or backdrop behind everything | |
| `topbar`, `logo`, `nav-link` | the top bar, its logo, the room links | `active` |
| `eyebrow`, `greeting`, `subtitle`, `ticker` | the hero text: date line, title, subtitle, rotating news line | |
| `pill` | the status pills under the title | `on` |
| `weather-summary` | the weather in the hero | |
| `card-row` | the row of cards | |
| `card` | every card | state: `on`, `unavailable`, `colored` (a lamp with a colour), `heating`, `cooling`; kind: `light`, `climate`, `cover`, `media`, `camera`, `weather`, `fan`, `plug`, `group`, `people`, `security`, `todo`, `air`, `garden`, `timers`, `ev`, `sensor`, `graph`, `planes` |
| `card-icon`, `card-state`, `card-name`, `card-info` | the parts of a card | |
| `overlay`, `popup`, `popup-title` | the dimmed layer behind a popup, the popup, its title | |
| `menu`, `toast`, `banner`, `tab-bar` | menus, short messages, the status line at the bottom, the phone's tab bar | |

`::part(card light on)` matches a light that is on. `on` means the card has something going on: a lamp is lit, someone is home, a timer runs.

The names come from one table, `src/parts.js`, which maps Nova's classes to part names after every render. When you rename a class, update the table and leave the part name as it is. `npm run tokens:check` fails when the table points at a class that no longer exists in the CSS. A new piece of UI that a theme might want to style gets a row there.

### Themes

A user theme is one `.css` file ([Themes](themes.md)), kept in the config as `themeCss`. `src/themes.js` parses it, checks it (`themeCheck`: no `@import`, no `url()` other than `data:`, nothing script-like), and turns it into a constructable stylesheet. Every selector in it gets `:host(:not(#hc-theme))`, which has the weight of an id, so a theme beats Nova and Classic without `!important`. `applyTheme` runs after every render and keeps that sheet last in the adopted stylesheets. The studio preview swaps those sheets per device, so it has to come last again each time. The settings draft carries `themeCss`, so the preview shows a theme while it is being edited.

A theme sets inputs, not the computed tokens: `--hc-accent-color`, `--hc-lit-color`, `--hc-lit-ink-rgb`, `--hc-surface`, `--hc-radius`, … (the list is `INPUTS` in `src/themes.js`). Nova and Classic read an input with their own value as the fallback, as in `--hc-accent: var(--hc-accent-color, …)`. With no theme, nothing changes. A new themeable value follows the same pattern: add the input with the current value as its fallback, put it in `INPUTS`, and add it to the table in `docs/themes.md`.

Some inputs style parts that Nova and Classic each draw in their own way. Those live in `src/theme-look.js` instead: `lookCss()` writes a rule only for an input the theme sets, so without a theme there is no extra CSS. Its selectors sit in `:where()`, so a theme's own CSS on the same part wins.

## Translations

All text goes through `t()` from `src/i18n.js`. The Dutch text is the key; each other language is one file in `src/lang/` (`en.js` holds the English). To add a language:

1. Copy `src/lang/en.js` to `src/lang/<code>.js`, where `<code>` is the Home Assistant language code in lower case (`fr.js`, `pt-br.js`).
2. Set the first line to your language: `export const meta = { name: "Français", locale: "fr-FR" };`. Add `keepCase: true` when room names keep their capital inside a sentence, as German nouns do.
3. Translate the values. The keys are the Dutch text used in the source; leave them as they are.
4. Run `npm run i18n:check` and open `dev/index.html?lang=<code>` after `npm run dev` to look for long words.

That one file is the whole pull request: the build finds every file in `src/lang/`, the panel picks the language from the Home Assistant profile (`fr-CA` uses `fr`) and lists it under Settings → General → Language. No other files, no `dist/`, no docs; the maintainer adds the language to the docs with the release.

`npm run i18n:check` (also run by CI) shows how many keys are translated and fails on a `{placeholder}` that differs from the key, or on anything in the file that isn't text: language files ship to every user, so they may not contain code. `npm run i18n:check -- <code>` prints the keys still missing, ready to paste. A missing or empty key falls back to English, so a partial translation works.

Pull requests are welcome.

## Releasing

1. Bump `version` in `package.json` and add the changes to `CHANGELOG.md`. New languages: add them to [Language](extras.md#language).
2. `npm run build` and commit `dist/hacasa-nova.js` (pull requests don't touch it, so this is where it catches up).
3. Tag `vX.Y.Z` and publish a GitHub release with `dist/hacasa-nova.js` attached; the Marketplace and HACS pick it up. CI checks that a release tag's `dist/` matches the source.
