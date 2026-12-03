# Custom Brand Icons

The icon picker supports the separately installed [Custom Brand Icons](https://github.com/elax46/custom-brand-icons) pack through Home Assistant’s native `phu:` namespace. Existing build names and saved settings are unchanged.

## Installation

Install Custom Brand Icons through HACS/Marketplace and load it globally for
the custom panel, not only as a resource inside a separate Lovelace dashboard.
The project's [installation instructions](https://github.com/elax46/custom-brand-icons#installation-methods)
use this global resource:

```yaml
frontend:
  extra_module_url:
    - /local/community/custom-brand-icons/custom-brand-icons.js
```

Merge that item into your existing `frontend.extra_module_url` list; do not
replace existing HaCasa or other resources. If you use a different installation
path, use the corresponding local URL. Restart Home Assistant after changing
frontend YAML, then hard-refresh the browser.

Recent versions of the pack consist of an entry file and several `cbi-*.js`
chunks. For manual installation, keep all release files together in the same
folder. Installing only the entry file can leave previews and icons blank.
The upstream Home Assistant namespace is **`phu:`**, e.g. `phu:go` or `phu:play`.
The Iconify namespace `cbi:` is a different convention, not a new alias registered
by HaCasa.

## Use

- Open an existing icon field and click its icon-picker button.
- Select **CBI**, search a name/brand, then click the desired preview. Searching
  `phu:...` selects this set directly; Enter picks the first matching result.
- The selected value is saved as `phu:<name>` in the ordinary settings. You may
  also type it into the icon field. Rendering is delegated unchanged to Home
  Assistant's `ha-icon`; HaCasa does not replace it with an internal icon.
- Searchable names come from the installed pack's `customIcons.phu.getIconList`
  contract. There is no bundled brand catalogue, duplicate SVG collection,
  hardcoded pack version, guessed resource loader or additional CDN request.
- The first 48 previews are shown initially; searches show up to 240 matches
  and report the total. This limits preview work while keeping the full
  installed catalogue searchable. The provider handles its SVG chunk loading.
- Missing resources or a failed/timed-out catalogue display guidance and
  **Reload**. Retry after loading/installing the pack, or close and reopen the
  picker. MDI and HaCasa remain usable even when the extra pack is unavailable.

Successful catalogues are cached per provider/list function. Late registration,
replacement of the provider and retry after failure are supported. Async loading
does not overwrite text typed into the search field or a newer picker session.
Icons are not installed, fetched from GitHub or executed automatically by HaCasa.

## Validation

Unit tests verify catalogue normalization, method binding, caching, concurrent
loads, missing/late registration, provider replacement, failure recovery and
timeouts. Browser tests at 320px, 390px and 1280px verify search/prefixes, previews,
keyboard selection, settings persistence, manual icon values, bounded results
and recovery while existing sets remain usable. Browser fixtures emulate the
public provider contract and use a small `ha-icon` rendering shim with synthetic
SVGs; they are not a full Home Assistant frontend installation. The upstream
[entry script](https://github.com/elax46/custom-brand-icons/blob/main/dist/custom-brand-icons.js)
was checked for its registration and list API. This branch does not change
weather, pollen, header readings or build identities.
