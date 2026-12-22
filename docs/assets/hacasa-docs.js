/* HaCasa Nova docs: the small things MkDocs Material does not do by itself.
   - the menu bar: the phone menu, Ctrl K for search, which section you are in
   - light or dark from the footer and the home page
   - on an article: the number of a step in a circle, "On this page" as chips on a phone
   - the home page: a panel you can use, and the small demos next to the text
   - the Cards page: cards you can use, with their details in place
   - the Themes page: start from a look, change it, and see the file
   No dependencies. Material's instant navigation swaps the page without a reload,
   so everything per page starts from document$ and cleans up after itself. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var isDark = function () { return document.body.getAttribute('data-md-color-scheme') === 'slate'; };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var live = [];   // what is running on this page: the home page, the card gallery or the theme picker

  /* ---------- light or dark ---------- */
  function setScheme(scheme) {
    var input = $('.md-option[data-md-color-scheme="' + scheme + '"]');
    if (input && !input.checked) input.click();
  }
  function syncScheme() {
    var now = isDark() ? 'slate' : 'default';
    $$('[data-hc-scheme]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-hc-scheme') === now ? 'true' : 'false'); });
    live.forEach(function (w) { w.render(); });
  }

  /* ---------- the menu bar ---------- */
  function sheet(open) {
    var btn = $('.hc-nav__menu'), sh = $('#hc-sheet');
    if (!btn || !sh) return;
    if (open === undefined) open = sh.hidden;
    sh.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.setAttribute('aria-label', open ? 'Close the menu' : 'Open the menu');
    var p = $('path', btn);
    if (p) p.setAttribute('d', open ? 'M6 6l12 12 M18 6 6 18' : 'M4 7h16 M4 12h16 M4 17h16');
  }
  function openSearch() {
    sheet(false);
    var t = $('#__search');
    if (t && !t.checked) t.click();
    var q = $('[data-md-component="search-query"]');
    if (q) setTimeout(function () { q.focus(); }, 60);
  }
  function markCurrent() {
    var path = location.pathname.replace(/index\.html$/, '');
    $$('[data-hc-nav]').forEach(function (a) {
      var here = a.getAttribute('data-hc-nav').split(' ').some(function (u) { return u && path.slice(-u.length - 1) === '/' + u; });
      if (here) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  /* ---------- an article ---------- */
  function article() {
    var art = $('.md-content__inner');
    if (!art) return;
    // "## 1. Download" -> the 1 in a circle
    $$('h2', art).forEach(function (h) {
      var n = h.firstChild;
      if (!n || n.nodeType !== 3 || $('.hc-step', h)) return;
      var m = /^\s*(\d+[a-z]?)\.\s+/.exec(n.data);
      if (!m) return;
      var s = document.createElement('span');
      s.className = 'hc-step';
      s.textContent = m[1];
      n.data = n.data.slice(m[0].length);
      h.insertBefore(s, n);
    });
    // "On this page" as chips: under the title and its first line
    var chips = $('.hc-chips', art), h1 = $('h1', art);
    if (chips && h1) {
      var after = h1.nextElementSibling;
      if (after === chips) after = chips.nextElementSibling;
      var at = after && after.tagName === 'P' ? after : h1;
      at.parentNode.insertBefore(chips, at.nextSibling);
    }
  }

  /* ---------- the home page ---------- */
  var I = {
    lamp: 'M9 3h6l3 8H6l3-8Z M12 11v2 M9 17a3 3 0 0 0 6 0', floor: 'M8 3h8l2 7H6l2-7Z M12 10v10 M8 20h8', spot: 'M12 3v4 M7 7h10l-2 6H9L7 7Z M10 17h4',
    heat: 'M4 7h16v10H4z M8 7v10 M12 7v10 M16 7v10 M6 17v3 M18 17v3', music: 'M9 18V5l12-2v13 M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z M21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
    blind: 'M4 4h16v16H4z M12 4v16 M4 12h16', drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z', plug: 'M9 2v5 M15 2v5 M6 7h12v4a6 6 0 0 1-12 0V7Z M12 17v5',
    lock: 'M6 11h12v10H6z M8 11V8a4 4 0 0 1 8 0v3 M12 15v2', shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3Z',
    vac: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', cal: 'M4 6h16v14H4z M4 10h16 M8 3v5 M16 3v5',
    list: 'M9 6h11 M9 12h11 M9 18h11 M4 6h.01 M4 12h.01 M4 18h.01', wash: 'M5 3h14v18H5z M12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M8 6h.01 M11 6h.01', timer: 'M12 8a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z M12 11v4 M10 3h4 M12 3v5',
    bin: 'M5 7h14 M9 7V4h6v3 M7 7l1 13h8l1-13 M10 11v6 M14 11v6', bolt: 'M13 2 5 13h6l-1 9 8-11h-6l1-9Z', people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z M2.5 20a6.5 6.5 0 0 1 13 0 M17 11a3 3 0 1 0-1-5.8 M18 14.5a5.5 5.5 0 0 1 3.5 5.5',
    up: 'm6 15 6-6 6 6', down: 'm6 9 6 6 6-6', prev: 'M7 6v12 M18 6l-8 6 8 6Z', next: 'M17 6v12 M6 6l8 6-8 6Z', pause: 'M9 6v12 M15 6v12', play: 'M8 5l11 7-11 7Z',
    power: 'M12 3v8 M6.5 6.5a8 8 0 1 0 11 0', flame: 'M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-5 1-9Z', auto: 'M4 12a8 8 0 0 1 13.5-5.8L20 8 M20 4v4h-4 M20 12a8 8 0 0 1-13.5 5.8L4 16 M4 20v-4h4',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2v2 M12 20v2 M4.9 4.9l1.4 1.4 M17.7 17.7l1.4 1.4 M2 12h2 M20 12h2 M4.9 19.1l1.4-1.4 M17.7 6.3l1.4-1.4',
    clock: 'M3 12a9 9 0 1 0 3-6.7 M3 4v4h4 M12 7v5l3 2',
    logo: 'm249.9981,0L0,250.0084l47.8479,47.6828v145.8684h79.22v-66.6484h245.8656v66.6484h79.22v-145.8684l47.8466-47.6841L249.9981,0Zm122.9354,297.6912H127.0678v-62.7184l122.9302-122.9302,122.9354,122.9328v62.7158ZM47.8479,39.61a39.61,39.61 0 1,0 79.22,0a39.61,39.61 0 1,0 -79.22,0Z'
  };
  var MODE = { off: 'M12 3v9 M6.6 6.6a7.6 7.6 0 1 0 10.8 0', heat: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-3-2 2-3 4-3 7a6 6 0 0 0 6 6Z', auto: 'M4 12a8 8 0 0 1 13.7-5.7L20 8.5 M20 4v4.5h-4.5 M20 12a8 8 0 0 1-13.7 5.7L4 15.5 M4 20v-4.5h4.5' };
  // the two looks of a Nova card: on the evening photo, and Nova light on the day photo
  var LOOK = {
    nova: { bg: 'rgba(255,255,255,.10)', hv: 'rgba(255,255,255,.14)', on: 'rgba(255,255,255,.34)', onHv: 'rgba(255,255,255,.40)', bd: 'rgba(255,255,255,.14)', bdOn: 'rgba(255,255,255,.38)', ink: '#fff', inkOn: '#fff', rgb: '255,255,255', selBg: '#fff', selInk: '#1d1d1f', sh: 'inset 0 1px 0 rgba(255,255,255,.08), 0 10px 30px rgba(0,0,0,.22)' },
    nlight: { bg: 'rgba(255,255,255,.58)', hv: 'rgba(255,255,255,.74)', on: 'rgba(255,255,255,.95)', onHv: '#fff', bd: 'rgba(255,255,255,.7)', bdOn: 'rgba(255,255,255,.9)', ink: '#1d1d1f', inkOn: '#1d1d1f', rgb: '29,29,31', selBg: 'rgba(29,29,31,.9)', selInk: '#fff', sh: 'inset 0 1px 0 rgba(29,29,31,.04), 0 10px 30px rgba(0,0,0,.10)' },
    classic: { bg: '#fff', hv: '#fff', on: '#DD8A4C', onHv: '#E2955A', bd: 'rgba(43,39,36,.05)', bdOn: 'transparent', ink: '#1B1A19', inkOn: '#fff', rgb: '27,26,25', selBg: '#1B1A19', selInk: '#fff', sh: '0 1px 2px rgba(60,40,20,.06), 0 14px 30px rgba(60,40,20,.10)' },
    cdark: { bg: '#2A2622', hv: '#302B27', on: '#C26F31', onHv: '#CB7A3D', bd: 'rgba(255,255,255,.06)', bdOn: 'transparent', ink: '#F4EFEA', inkOn: '#fff', rgb: '244,239,234', selBg: '#F4EFEA', selInk: '#1B1A19', sh: '0 14px 30px rgba(0,0,0,.3)' }
  };
  var RESET = 'appearance:none;border:0;background:none;padding:0;margin:0;';

  /* ---------- what the home page, the card gallery and the theme picker share ---------- */
  /* make the page look like the html, keeping what is already there (so a slider being dragged, focus and running animations stay) */
  function morph(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.nodeType === 1 && a.getAttribute('data-k') !== b.getAttribute('data-k'))) { a.parentNode.replaceChild(b, a); return; }
    if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
    if (a.nodeType !== 1) return;
    var i, at = b.attributes, name;
    for (i = 0; i < at.length; i++) if (a.getAttribute(at[i].name) !== at[i].value) a.setAttribute(at[i].name, at[i].value);
    for (i = a.attributes.length - 1; i >= 0; i--) { name = a.attributes[i].name; if (!b.hasAttribute(name)) a.removeAttribute(name); }
    kids(a, b);
    if (a.nodeName === 'INPUT' && a.type !== 'checkbox' && a.value !== b.getAttribute('value') && (a.type === 'range' || document.activeElement !== a)) a.value = b.getAttribute('value') || '';
    if (a.nodeName === 'SELECT') a.value = b.getAttribute('data-v');
  }
  function kids(a, b) {
    var ac = Array.prototype.slice.call(a.childNodes), bc = Array.prototype.slice.call(b.childNodes), i;
    for (i = 0; i < bc.length; i++) { if (ac[i]) morph(ac[i], bc[i]); else a.appendChild(bc[i]); }
    for (i = bc.length; i < ac.length; i++) a.removeChild(ac[i]);
  }
  var lum = function (h) { var m = /^#([0-9a-f]{6})$/i.exec(h || ''); if (!m) return 0; var n = parseInt(m[1], 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; };
  var ICO = function (d, size, w) { return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:' + w + ';stroke-linecap:round;stroke-linejoin:round;flex:none"><path d="' + d + '"></path></svg>'; };

  function Kit(root) {
    var H = [], listeners = [], K = { drag: false };
    K.on = function (fn) { H.push(fn); return H.length - 1; };
    K.begin = function () { H = []; };
    K.listen = function (target, type, fn, opt) { target.addEventListener(type, fn, opt); listeners.push([target, type, fn, opt]); };
    K.put = function (el, html) {
      if (!el) return;
      var t = document.createElement('template');
      t.innerHTML = html;
      kids(el, t.content);
    };
    K.destroy = function () { listeners.forEach(function (l) { l[0].removeEventListener(l[1], l[2], l[3]); }); };
    /* clicks, drags and keys on what a render drew */
    [['click', 'data-hc-click'], ['pointerdown', 'data-hc-pd'], ['keydown', 'data-hc-kd'], ['input', 'data-hc-input'], ['change', 'data-hc-change']].forEach(function (p) {
      K.listen(root, p[0], function (ev) {
        var el = ev.target.closest && ev.target.closest('[' + p[1] + ']');
        if (!el || !root.contains(el)) return;
        var fn = H[+el.getAttribute(p[1])];
        if (fn) fn(ev, el);
      });
    });

    /* one card, as html. it.look: nova, nlight, classic or cdark; it.lit, it.surface, it.radius and it.blur come from a theme */
    K.card = function (it) {
      var on = K.on, x = LOOK[it.look] || LOOK.nova, isOn = !!it.on, kind = it.kind || 'plain';
      var flat = it.look === 'classic' || it.look === 'cdark', lit = it.lit || '';
      var litDark = isOn && !!lit && lum(lit) > .6;
      var inkRgb = litDark ? '29,29,31' : isOn && (flat || lit) ? '255,255,255' : x.rgb;
      var a = function (k) { return 'rgba(' + inkRgb + ',' + k + ')'; };
      var selBg = litDark ? '#1d1d1f' : isOn && (flat || lit) ? '#fff' : (lit && !isOn ? lit : x.selBg);
      var selInk = litDark ? '#fff' : isOn && (flat || lit) ? '#1b1a19' : (lit && !isOn ? '#1d1d1f' : x.selInk);
      var radius = it.radius == null ? (flat ? 22 : 8) : it.radius, blur = it.blur == null ? 16 : it.blur;
      var bg = isOn ? (lit || x.on) : (it.surface || x.bg), bgHv = isOn ? (lit || x.onHv) : (it.surface || x.hv);
      var ink = litDark ? '#1d1d1f' : isOn ? (lit ? '#fff' : x.inkOn) : x.ink;
      var chips = it.chips || [], btns = it.btns || [], modes = it.modes || [], bars = it.bars || [];
      var pct = it.pct == null ? 0 : it.pct, lo = 7, hi = 35, step = .5, tNum = parseFloat(it.target) || 20;
      var ease = K.drag ? '0s' : '.15s';
      var bottom = chips.length || btns.length || modes.length || bars.length;
      var sp = kind === 'light' ? '28px' : kind === 'climate' ? '58px' : '0px', mp = kind === 'media' ? 'calc(34% + 8px)' : '0px';
      var h = '<div class="hc-card" style="position:relative;width:100%;aspect-ratio:1.6/1;min-height:176px;box-sizing:border-box;padding:20px 20px 18px;border-radius:' + radius + 'px;overflow:hidden;--cb:' + bg + ';--cbh:' + bgHv + ';border:1px solid ' + (isOn ? x.bdOn : x.bd) + ';color:' + ink + ';box-shadow:' + x.sh + ';' + (flat ? '' : '-webkit-backdrop-filter:blur(' + blur + 'px) saturate(1.2);backdrop-filter:blur(' + blur + 'px) saturate(1.2);') + 'display:flex;flex-direction:column;text-align:left;transition:background .25s,color .35s,border-color .35s,border-radius .2s">';
      if (typeof it.tap === 'function') h += '<button type="button" data-hc-click="' + on(it.tap) + '" aria-label="' + esc(it.aria || ((isOn ? 'Turn off ' : 'Turn on ') + (it.n || 'this card'))) + '" aria-pressed="' + (isOn ? 'true' : 'false') + '" style="' + RESET + 'position:absolute;inset:0;width:100%;height:100%;cursor:pointer;border-radius:inherit;outline-offset:-3px"></button>';
      if (kind === 'media') h += '<img src="' + esc(it.art) + '" alt="" style="position:absolute;left:0;top:0;bottom:0;width:34%;max-width:none;height:100%;object-fit:cover;pointer-events:none;border-radius:0">';
      h += '<div style="position:relative;pointer-events:none;display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-left:' + mp + ';padding-right:' + sp + '"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true" style="margin:-3px 0 0 -3px;fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round;flex:none"><path d="' + it.d + '"></path></svg><span style="font-size:11px;line-height:1.55;font-weight:700;letter-spacing:.12em;text-transform:uppercase;padding-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.label) + '</span></div>';
      if (kind === 'climate') {
        var own = typeof it.setT === 'function';
        var tf = clamp((tNum - lo) / (hi - lo), 0, 1).toFixed(4);
        var putT = function (v, end) { K.drag = !end; it.setT(v); };
        var railDown = function (ev, el) {
          if (ev.button > 0 || ev.target.closest('button')) return;
          ev.preventDefault();
          var r = el.getBoundingClientRect(), pad = 26;
          var at = function (y) { var f = clamp((r.bottom - pad - y) / Math.max(1, r.height - 2 * pad), 0, 1); return +Math.min(hi, lo + Math.round(f * (hi - lo) / step) * step).toFixed(1); };
          var last = at(ev.clientY);
          var move = function (e) { last = at(e.clientY); putT(last, false); };
          var stop = function () { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); putT(last, true); };
          addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
          putT(last, false);
        };
        var nudge = function (d) { return function () { it.setT(clamp(tNum + d, lo, hi)); }; };
        var railKey = function (ev) { var d = ev.key === 'ArrowUp' ? step : ev.key === 'ArrowDown' ? -step : 0; if (!d) return; ev.preventDefault(); nudge(d)(); };
        h += '<div' + (own ? ' data-hc-pd="' + on(railDown) + '" data-hc-kd="' + on(railKey) + '" tabindex="0"' : '') + ' role="slider" aria-label="Target temperature" aria-valuemin="' + lo + '" aria-valuemax="' + hi + '" aria-valuenow="' + tNum.toFixed(1) + '" style="position:absolute;z-index:2;right:20px;top:20px;bottom:20px;width:44px;border-radius:999px;background:rgba(0,0,0,' + (it.look === 'nlight' || it.look === 'classic' ? '.06' : '.2') + ');border:1px solid ' + a(.08) + ';box-sizing:border-box;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;cursor:ns-resize;outline-offset:2px">' +
          '<span aria-hidden="true" style="position:absolute;left:3px;right:3px;bottom:3px;height:calc(38px + (100% - 44px) * ' + tf + ');border-radius:999px;background:' + (it.on === false ? a(.12) : a(.2)) + ';pointer-events:none;transition:height ' + ease + '"></span>' +
          '<span aria-hidden="true" style="position:absolute;left:5px;right:5px;height:32px;bottom:calc(5px + (100% - 44px) * ' + tf + ');border-radius:50%;background:' + (it.on === false ? a(.6) : selBg) + ';color:' + selInk + ';display:grid;place-items:center;font-size:11px;font-weight:800;letter-spacing:-.3px;pointer-events:none;transition:bottom ' + ease + '">' + tNum.toFixed(1) + '</span>' +
          '<button type="button"' + (own ? ' data-hc-click="' + on(nudge(step)) + '"' : '') + ' aria-label="Raise the target" tabindex="-1" style="' + RESET + 'position:absolute;left:0;right:0;top:2px;width:100%;height:26px;display:grid;place-items:center;font-weight:700;font-size:15px;font-family:inherit;color:' + a(.78) + ';cursor:pointer">+</button>' +
          '<button type="button"' + (own ? ' data-hc-click="' + on(nudge(-step)) + '"' : '') + ' aria-label="Lower the target" tabindex="-1" style="' + RESET + 'position:absolute;left:0;right:0;bottom:2px;width:100%;height:26px;display:grid;place-items:center;font-weight:700;font-size:15px;font-family:inherit;color:' + a(.78) + ';cursor:pointer">−</button></div>';
      }
      if (kind === 'light') {
        var canSet = typeof it.setPct === 'function';
        var putP = function (v, end) { K.drag = !end; it.setPct(v); };
        var vsDown = function (ev, el) {
          if (ev.button > 0) return;
          ev.preventDefault();
          var r = el.getBoundingClientRect();
          var at = function (y) { return clamp(Math.round((r.bottom - y) / r.height * 100), 0, 100); };
          var last = at(ev.clientY);
          var move = function (e) { last = at(e.clientY); putP(last, false); };
          var stop = function () { removeEventListener('pointermove', move); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); putP(last, true); };
          addEventListener('pointermove', move); addEventListener('pointerup', stop); addEventListener('pointercancel', stop);
          putP(last, false);
        };
        var vsKey = function (ev) { var d = ev.key === 'ArrowUp' ? 5 : ev.key === 'ArrowDown' ? -5 : 0; if (!d) return; ev.preventDefault(); putP(clamp(pct + d, 0, 100), true); };
        h += '<div' + (canSet ? ' data-hc-pd="' + on(vsDown) + '" data-hc-kd="' + on(vsKey) + '" tabindex="0"' : '') + ' role="slider" aria-label="' + esc(it.vsAria || ('Brightness of ' + (it.n || 'this light'))) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" style="position:absolute;z-index:2;right:6px;top:20px;bottom:20px;width:40px;cursor:ns-resize;touch-action:none;user-select:none;-webkit-user-select:none;border-radius:999px;outline-offset:-8px"><span aria-hidden="true" style="position:absolute;left:14px;right:14px;top:0;bottom:0;border-radius:999px;background:' + (isOn || pct > 0 ? a(.14) : a(.08)) + ';overflow:hidden;pointer-events:none"><span style="position:absolute;left:0;right:0;bottom:0;height:' + pct + '%;border-radius:999px;background:' + a(1) + ';transition:height ' + ease + '"></span></span></div>';
      }
      if (it.graph) h += '<svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true" style="position:relative;pointer-events:none;width:100%;height:38px;margin-top:6px;fill:none;stroke:currentColor;stroke-width:1.6"><path d="' + it.graph + '" vector-effect="non-scaling-stroke"></path></svg>';
      h += '<div style="position:relative;pointer-events:none;margin-top:auto;margin-bottom:' + (kind === 'media' || it.graph ? '0' : 'auto') + ';margin-left:' + mp + ';padding-right:' + sp + ';padding-bottom:' + (kind === 'media' || it.graph || bottom ? '0' : '18px') + ';min-width:0">' +
        (it.big ? '<div style="font-size:34px;font-weight:700;letter-spacing:-0.02em;line-height:1.05">' + esc(it.big) + '<span style="font-size:17px;font-weight:600;margin-left:3px">' + esc(it.unit) + '</span></div>' : '') +
        '<div style="font-size:17px;font-weight:600;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.n) + '</div><div style="font-size:13.5px;color:' + a(.6) + ';line-height:1.35;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(it.s) + '</div></div>';
      if (kind === 'media') h += '<div aria-hidden="true" style="position:relative;pointer-events:none;height:4px;border-radius:99px;background:' + a(.25) + ';margin:10px 0 0 ' + mp + ';overflow:hidden"><span style="display:block;height:100%;width:' + it.prog + ';background:' + a(.85) + '"></span></div>';
      if (chips.length) h += '<div style="position:relative;display:flex;gap:6px;margin-top:12px;padding-right:' + sp + '">' + chips.map(function (c) {
        return '<button type="button"' + (c.go ? ' data-hc-click="' + on(c.go) + '"' : '') + (c.c ? ' aria-label="' + esc(c.t) + '"' : '') + ' aria-pressed="' + (c.sel ? 'true' : 'false') + '" style="appearance:none;margin:0;cursor:pointer;min-width:' + (c.c ? '28px' : '36px') + ';height:28px;padding:0 ' + (c.c ? '0' : '9px') + ';box-sizing:border-box;border-radius:99px;font-weight:700;font-size:11px;line-height:1;font-family:inherit;background:' + (c.c || (c.sel ? selBg : 'transparent')) + ';color:' + (c.sel ? selInk : 'inherit') + ';border:' + (c.c ? (c.sel ? '2px solid ' + a(.95) : '1px solid ' + a(.3)) : '1px solid ' + (c.sel ? 'transparent' : a(.22))) + ';transition:background .2s,color .2s">' + (c.c ? '' : esc(c.t)) + '</button>';
      }).join('') + '</div>';
      if (modes.length) h += '<div style="position:relative;display:flex;gap:4px;margin-top:10px;padding-right:' + sp + '">' + modes.map(function (m) {
        return '<button type="button"' + (m.go ? ' data-hc-click="' + on(m.go) + '"' : '') + ' aria-label="' + esc(m.t) + '" aria-pressed="' + (m.sel ? 'true' : 'false') + '" style="appearance:none;margin:0;padding:0;cursor:pointer;flex:0 1 30px;min-width:0;height:30px;border-radius:999px;display:grid;place-items:center;background:' + (m.sel ? selBg : a(.12)) + ';color:' + (m.sel ? selInk : a(.78)) + ';border:1px solid ' + (m.sel ? 'transparent' : a(.14)) + ';transition:background .2s,color .2s">' + ICO(MODE[m.k] || MODE.auto, 16, 1.8) + '</button>';
      }).join('') + '</div>';
      if (bars.length) h += '<div aria-hidden="true" style="position:relative;pointer-events:none;display:flex;align-items:flex-end;gap:2px;height:24px;margin-top:12px;padding-right:' + sp + '">' + bars.map(function (v) {
        return '<span style="flex:1 1 0;height:' + Math.max(10, Math.round(v * 100)) + '%;border-radius:2px;background:' + (v > 0 ? a(.85) : a(.2)) + '"></span>';
      }).join('') + '</div>';
      if (btns.length) h += '<div style="position:relative;display:flex;gap:8px;margin-top:12px;margin-left:' + mp + ';padding-right:' + sp + '">' + btns.map(function (b) {
        return '<button type="button"' + (b.go ? ' data-hc-click="' + on(b.go) + '"' : '') + ' aria-label="' + esc(b.t) + '" style="appearance:none;margin:0;padding:0;cursor:pointer;flex:' + (b.wide ? '1.6 1 0' : '1 1 0') + ';height:40px;border-radius:6px;display:grid;place-items:center;background:' + (b.sel ? selBg : a(.08)) + ';color:' + (b.sel ? selInk : 'inherit') + ';border:1px solid ' + (b.sel ? 'transparent' : a(.14)) + ';transition:background .2s">' + ICO(b.d, 18, 2) + '</button>';
      }).join('') + '</div>';
      return h + '</div>';
    };
    return K;
  }

  function Home(root) {
    var S = {
      room: 'home', touched: false, drag: false,
      L: { floor: [true, 60], ceil: [false, 75], spots: [true, 50] },
      armed: true, t: 21.5, playing: true, blind: true, preset: 'home', hm: 'heat', pop: 'light', k: 2700, A: {}
    };
    var K = Kit(root), on = K.on, card = K.card, listen = K.listen, gone = false, wallKey = null;
    var set = function (o) { for (var k in o) S[k] = o[k]; render(); };
    var mount = {};
    $$('[data-hc]', root).forEach(function (m) { mount[m.getAttribute('data-hc')] = m; });
    $$('input[data-area]', root).forEach(function (c) { S.A[c.getAttribute('data-area')] = c.checked; });
    var art = root.getAttribute('data-art');

    function put(name, html) { K.put(mount[name], html); }

    function render() {
      if (gone) return;
      K.begin();
      var dark = isDark(), look = dark ? 'nova' : 'nlight', L = S.L;
      /* one house, shared by every demo on the page */
      var setL = function (k, isOn, bri) { var n = {}; for (var j in L) n[j] = L[j]; n[k] = [isOn, bri == null ? L[k][1] : bri]; set({ L: n }); };
      var light = function (k, n, d, since, lk) {
        return { look: lk || look, kind: 'light', on: L[k][0], d: d, n: n, label: L[k][0] ? L[k][1] + '%' : 'Off', s: L[k][0] ? 'Since ' + since : 'Off', pct: L[k][0] ? L[k][1] : 0,
          setPct: function (v) { setL(k, v > 0, v || L[k][1]); }, tap: function () { setL(k, !L[k][0]); },
          chips: [25, 50, 75, 100].map(function (v) { return { t: String(v), sel: L[k][0] && L[k][1] === v, go: function () { setL(k, true, v); } }; }) };
      };
      var t = S.t, cap = S.preset.charAt(0).toUpperCase() + S.preset.slice(1);
      var climate = { look: look, kind: 'climate', d: I.heat, label: S.hm === 'off' ? 'Off' : 'Heating', big: '20.8°', n: 'Living room', s: 'Target ' + t.toFixed(1) + '° · ' + cap, target: t.toFixed(1), on: S.hm !== 'off',
        setT: function (v) { set({ t: v }); }, modes: [['off', 'Off'], ['heat', 'Heat'], ['auto', 'Auto']].map(function (m) { return { k: m[0], t: m[1], sel: S.hm === m[0], go: function () { set({ hm: m[0] }); } }; }) };
      var flipPlay = function () { set({ playing: !S.playing }); };
      var media = { look: look, kind: 'media', on: S.playing, d: I.music, art: art, aria: S.playing ? 'Pause the music' : 'Play the music', tap: flipPlay, label: S.playing ? 'Playing' : 'Paused', n: 'Evening playlist', s: 'Living room speaker', prog: '42%',
        btns: [{ t: 'Previous', d: I.prev }, { t: S.playing ? 'Pause' : 'Play', d: S.playing ? I.pause : I.play, wide: true, sel: true, go: flipPlay }, { t: 'Next', d: I.next }] };
      var security = { look: look, kind: 'plain', on: S.armed, d: I.shield, n: 'Security', tap: function () { set({ armed: !S.armed }); }, label: S.armed ? 'Armed' : 'Off', s: S.armed ? 'Armed home · all closed' : 'Alarm off · all closed' };
      var eye = 'Tuesday 16 June · 20.8° inside · 48% humidity';
      var R = {
        home: { t: 'Home', title: dark ? 'Good evening' : 'Good afternoon',
          cards: [light('floor', 'Floor lamp', I.floor, '13:55'), climate, media, security, { look: look, kind: 'plain', d: I.cal, label: dark ? 'Tomorrow' : 'Today', n: 'Swimming lesson', s: dark ? 'Tomorrow · 17:25' : 'Today · 17:25' }] },
        living: { t: 'Living room', title: 'Living room',
          cards: [light('floor', 'Floor lamp', I.floor, '13:55'), light('spots', 'TV cabinet spots', I.spot, '19:40'), light('ceil', 'Ceiling light', I.lamp, '13:45'),
            { look: look, kind: 'plain', d: I.blind, label: S.blind ? 'Open' : 'Closed', n: 'Curtains', s: 'Since 14:25', btns: [{ t: 'Open the curtains', d: I.up, go: function () { set({ blind: true }); } }, { t: 'Close the curtains', d: I.down, go: function () { set({ blind: false }); } }] },
            { look: look, kind: 'plain', d: I.drop, label: '48 %', n: 'Living room humidity', s: 'Average 47.6 % · last 24 hours', graph: 'M0 28 C20 30 30 18 50 22 S80 34 100 26 S140 10 160 16 S190 8 200 12' }] }
      };
      var room = R[S.room] ? S.room : 'home', cur = R[room], isL = room === 'living';
      var nOn = ['floor', 'spots', 'ceil'].filter(function (k) { return L[k][0]; }).length;
      var glow = L.floor[0] ? .4 + L.floor[1] / 100 * .6 : (nOn ? .3 : 0);

      /* the panel */
      put('panel',
        '<div style="display:flex;align-items:center;gap:12px"><span style="display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px"><span class="pill" style="width:42px;height:42px;border-radius:8px;display:grid;place-items:center"><svg viewBox="0 0 500 443.5596" width="22" height="19.5" aria-hidden="true" style="fill:currentColor"><path d="' + I.logo + '"></path></svg></span><span class="hidem">Home.</span></span><span style="flex:1"></span>' +
        '<span class="pill" role="group" aria-label="Rooms" style="display:flex;gap:2px;padding:4px;border-radius:999px">' + Object.keys(R).map(function (id) {
          return '<button type="button" class="rp' + (id === room ? ' sel' : '') + '" data-hc-click="' + on(function () { set({ room: id, touched: true }); }) + '" aria-pressed="' + (id === room ? 'true' : 'false') + '">' + R[id].t + (id === room && !S.touched ? '<span class="tp" aria-hidden="true"></span>' : '') + '</button>';
        }).join('') + '<span class="hidem" style="height:36px;line-height:36px;padding:0 13px;font-weight:600;font-size:14px;opacity:.6">More</span></span>' +
        '<span style="flex:1"></span><span class="hidem" style="font-weight:700;font-size:19px">' + (dark ? '21:40' : '15:25') + '</span></div>' +
        '<div style="margin-top:auto;display:flex;flex-wrap:wrap;align-items:flex-end;gap:16px 40px"><div class="rise" data-k="' + room + (dark ? 'e' : 'd') + '" style="flex:1 1 380px"><div class="caps">' + eye + '</div><div class="pt" style="font-size:clamp(44px, 5.4vw, 70px);font-weight:600;letter-spacing:-0.035em;line-height:1.04;margin-top:8px">' + cur.title + '</div><div class="caps" style="margin-top:14px;display:flex;align-items:center;gap:8px"><svg class="i" viewBox="0 0 24 24" aria-hidden="true" style="width:16px;height:16px"><path d="' + I.lamp + '"></path></svg><span>Lights · ' + nOn + ' of 3 on</span></div></div>' +
        (room === 'home' ? '<div class="hidem" style="text-align:right;text-shadow:var(--pv-glow)"><div style="font-size:60px;font-weight:600;letter-spacing:-0.03em;line-height:1">' + (dark ? '16°' : '21°') + '</div><div style="font-weight:600;margin-top:6px">' + (dark ? 'Clear · A dry night ahead' : 'Partly cloudy · Dry until the evening') + '</div><div class="caps" style="margin-top:4px;opacity:.85">H 22° · L 12° · Wind 9 km/h</div></div>' : '') + '</div>' +
        '<div class="slide" data-k="' + room + '">' + cur.cards.map(function (c) { return '<div class="pc">' + card(c) + '</div>'; }).join('') + '</div>');
      var op = { hd: !isL && !dark ? 1 : 0, he: !isL && dark ? 1 : 0, ld: isL && !dark ? 1 : 0, lo: isL && dark ? 1 : 0, le: isL && dark ? glow : 0 };
      $$('[data-ph]', root).forEach(function (img) { img.style.opacity = op[img.getAttribute('data-ph')]; });

      /* rooms from areas */
      var chosen = $$('input[data-area]', root).filter(function (c) { return S.A[c.getAttribute('data-area')]; }).map(function (c) { return { id: c.getAttribute('data-area'), t: c.getAttribute('data-name'), n: c.getAttribute('data-n') }; });
      put('rooms',
        '<div class="pill" style="align-self:center;display:flex;flex-wrap:wrap;justify-content:center;gap:2px;padding:4px;border-radius:22px;font-size:14px;font-weight:600"><span style="height:36px;line-height:36px;padding:0 13px;border-radius:99px;background:var(--ps)">Home</span>' +
        chosen.map(function (r) { return '<span class="up" data-k="' + r.id + '" style="height:36px;line-height:36px;padding:0 13px">' + esc(r.t) + '</span>'; }).join('') + '</div>' +
        '<div class="caps" style="margin-top:auto">' + (chosen.length === 0 ? 'No rooms yet: tick an area' : chosen.length + (chosen.length === 1 ? ' room' : ' rooms') + ', built from your areas') + '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(150px, 1fr));gap:12px">' +
        chosen.map(function (r) { return '<div class="pill up" data-k="' + r.id + '" style="border-radius:8px;padding:16px"><div style="font-size:17px;font-weight:600">' + esc(r.t) + '</div><div style="font-size:13.5px;opacity:.7">' + r.n + ' cards, sorted by type</div></div>'; }).join('') + '</div>');

      /* living photos */
      put('photo-card', card(light('floor', 'Floor lamp', I.floor, '13:55', 'nova')));
      if (mount.lit) mount.lit.style.opacity = glow;
      if (mount['photo-label']) mount['photo-label'].textContent = L.floor[0] ? 'Showing: lights-on photo' : (nOn ? 'Showing: lights-on photo, dimmed' : 'Showing: lights-off photo');

      /* popups */
      var pop = S.pop, k = S.k, kt = (k - 2200) / 4300;
      var tintA = L.floor[0] ? (kt < .5 ? (.5 - kt) * .6 : (kt - .5) * .5) * (.4 + L.floor[1] / 160) : 0;
      put('pop-tabs', [['light', 'Floor lamp'], ['climate', 'Heating']].map(function (p) { return '<button type="button" class="sg" data-hc-click="' + on(function () { set({ pop: p[0] }); }) + '" aria-pressed="' + (pop === p[0] ? 'true' : 'false') + '">' + p[1] + '</button>'; }).join(''));
      var popLamp = light('floor', 'Floor lamp', I.floor, '13:55'); popLamp.tap = function () { set({ pop: 'light' }); }; popLamp.aria = 'Open the floor lamp popup';
      var popHeat = {}; for (var q in climate) popHeat[q] = climate[q]; popHeat.tap = function () { set({ pop: 'climate' }); }; popHeat.aria = 'Open the heating popup';
      put('pop-cards', '<div style="flex:0 1 270px;min-width:220px">' + card(popLamp) + '</div><div style="flex:0 1 270px;min-width:220px">' + card(popHeat) + '</div>');
      if (mount['pop-lit']) mount['pop-lit'].style.opacity = dark ? glow : 0;
      if (mount['pop-tint']) mount['pop-tint'].style.background = dark ? (kt < .5 ? 'rgba(255,150,40,' + tintA.toFixed(3) + ')' : 'rgba(120,175,255,' + tintA.toFixed(3) + ')') : 'transparent';
      var ph = '';
      if (pop === 'light' || pop === 'climate') {
        var close = on(function () { set({ pop: null }); });
        var row = function (d, a, b) { return '<div class="prow"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"></path></svg><span style="flex:1">' + a + '</span><span style="font-size:12px;font-weight:700;letter-spacing:1px">' + b + '</span></div>'; };
        ph = '<div class="popw"><button type="button" class="popx" data-hc-click="' + close + '" aria-label="Close the popup"></button><div class="popd" role="dialog" aria-label="' + (pop === 'climate' ? 'Heating' : 'Floor lamp') + '" data-k="' + pop + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:16px"><span style="font-size:13px;font-weight:700;letter-spacing:2px;text-transform:uppercase;opacity:.8">Living room</span><span style="display:flex;gap:6px"><span aria-hidden="true" style="width:32px;height:32px;border-radius:50%;border:1px solid var(--pl);background:var(--pf);display:grid;place-items:center"><svg viewBox="0 0 24 24" width="16" height="16" style="fill:currentColor"><circle cx="6" cy="12" r="1.6"></circle><circle cx="12" cy="12" r="1.6"></circle><circle cx="18" cy="12" r="1.6"></circle></svg></span><button type="button" data-hc-click="' + close + '" aria-label="Close" style="width:32px;height:32px;border-radius:50%;border:1px solid var(--pl);background:var(--pf);display:grid;place-items:center"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round"><path d="M6 6l12 12 M18 6 6 18"></path></svg></button></span></div>';
        if (pop === 'light') {
          var lp = L.floor[0] ? L.floor[1] + '%' : 'Off';
          ph += '<div><div style="font-size:40px;font-weight:600;letter-spacing:-1.5px;line-height:1.15;margin:14px 0 2px">Floor lamp</div><div style="font-size:14px;opacity:.7">' + (L.floor[0] ? 'On · ' + L.floor[1] + '%' : 'Off') + '</div>' +
            '<button type="button" class="pb sel" data-hc-click="' + on(function () { setL('floor', !L.floor[0]); }) + '" style="margin:16px 0 12px;height:46px;padding:0 52px">' + (L.floor[0] ? 'Turn off' : 'Turn on') + '</button>' +
            '<label for="hc-bri" style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-top:6px"><span>Brightness</span><span>' + lp + '</span></label><input id="hc-bri" class="ns" type="range" min="1" max="100" value="' + L.floor[1] + '" data-hc-input="' + on(function (ev) { setL('floor', true, Number(ev.target.value)); }) + '" style="--trk:var(--bri)">' +
            '<label for="hc-k" style="display:flex;justify-content:space-between;font-size:13px;font-weight:700;margin-top:8px"><span>Colour temperature</span><span>' + k + ' K</span></label><input id="hc-k" class="ns" type="range" min="2200" max="6500" step="100" value="' + k + '" data-hc-input="' + on(function (ev) { set({ k: Number(ev.target.value) }); }) + '" style="--trk:linear-gradient(90deg, #FFB46B, #FFE9D2 50%, #CFE0FF)">' +
            '<div style="display:grid;grid-template-columns:repeat(3, minmax(0, 1fr));gap:4px;margin:10px 0 14px">' + [['Warm', 2700], ['Neutral', 4000], ['Cool', 6500]].map(function (b) { return '<button type="button" class="pb' + (k === b[1] ? ' sel' : '') + '" data-hc-click="' + on(function () { set({ k: b[1] }); }) + '" aria-pressed="' + (k === b[1] ? 'true' : 'false') + '" style="padding:0">' + b[0] + '</button>'; }).join('') + '</div>' +
            row(I.clock, 'On since', L.floor[0] ? '13:55' : 'Off') + row(I.sun, 'Brightness', lp) + '</div>';
        } else {
          ph += '<div><div style="display:flex;justify-content:space-between;gap:16px;margin-top:10px"><div><svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true" style="fill:none;stroke:currentColor;stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round;margin-left:-2px"><path d="M4 7h16v10H4z M8 7v10 M12 7v10 M16 7v10"></path></svg><div style="font-size:40px;font-weight:600;letter-spacing:-1.5px;line-height:1.1;margin-top:22px">20.8°</div><div style="font-size:13px;font-weight:600;opacity:.7;margin-top:4px">Target ' + t.toFixed(1) + '° • ' + cap + '</div></div>' +
            '<div style="width:42px;border-radius:99px;background:var(--pf);border:1px solid var(--pl);display:flex;flex-direction:column;align-items:center;justify-content:space-between;height:132px"><button type="button" data-hc-click="' + on(function () { set({ t: Math.min(35, t + .5) }); }) + '" aria-label="Raise the target" style="width:40px;height:40px;border-radius:99px;font-weight:700;font-size:17px">+</button><span style="width:34px;height:34px;border-radius:99px;background:#fff;color:#1d1d1f;display:grid;place-items:center;font-size:11px;font-weight:700;box-shadow:0 1px 5px rgba(0,0,0,.3)">' + t.toFixed(1) + '</span><button type="button" data-hc-click="' + on(function () { set({ t: Math.max(7, t - .5) }); }) + '" aria-label="Lower the target" style="width:40px;height:40px;border-radius:99px;font-weight:700;font-size:17px">−</button></div></div>' +
            '<div role="group" aria-label="Mode" style="display:flex;gap:6px;margin:20px 0 22px">' + [['off', 'Off', I.power], ['heat', 'Heat', I.flame], ['auto', 'Auto', I.auto]].map(function (m) { return '<button type="button" class="rb' + (S.hm === m[0] ? ' sel' : '') + '" data-hc-click="' + on(function () { set({ hm: m[0] }); }) + '" aria-label="' + m[1] + '" aria-pressed="' + (S.hm === m[0] ? 'true' : 'false') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + m[2] + '"></path></svg></button>'; }).join('') + '</div>' +
            '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px"><label for="hc-pre" style="font-size:17px;font-weight:600">Preset</label><select id="hc-pre" data-v="' + S.preset + '" data-hc-change="' + on(function (ev) { set({ preset: ev.target.value }); }) + '"><option value="home">home</option><option value="away">away</option><option value="sleep">sleep</option><option value="comfort">comfort</option></select></div>' +
            [['Living room', '20.8°'], ['Kitchen', '20.1°'], ['Bedroom', '18.4°'], ['Attic', '17.2°']].map(function (r) { return row('M4 7h16v10H4z M8 7v10 M12 7v10 M16 7v10', r[0], r[1]); }).join('') + '</div>';
        }
        ph += '</div></div>';
      }
      put('pop', ph);
      var sel = $('#hc-pre', root);
      if (sel && sel.value !== S.preset) sel.value = S.preset;

      /* the card wall only changes with light or dark */
      if (wallKey !== look) {
        wallKey = look;
        var p = function (d, label, n, s, x) { var o = { look: look, kind: 'plain', d: d, label: label, n: n, s: s }; for (var j in (x || {})) o[j] = x[j]; return o; };
        var wl = function (n, d, pc, since) { return { look: look, kind: 'light', on: pc > 0, d: d, n: n, label: pc ? pc + '%' : 'Off', s: pc ? 'Since ' + since : 'Off', pct: pc, chips: [25, 50, 75, 100].map(function (v) { return { t: String(v), sel: pc === v }; }) }; };
        var still = function (c) { var o = {}; for (var j in c) if (typeof c[j] !== 'function') o[j] = c[j]; o.modes = (c.modes || []).map(function (m) { return { k: m.k, t: m.t, sel: m.sel }; }); o.btns = (c.btns || []).map(function (b) { return { t: b.t, d: b.d, wide: b.wide, sel: b.sel }; }); return o; };
        var wallA = [wl('Ceiling light', I.lamp, 75, '13:45'), still(climate), still(media), p(I.blind, 'Open', 'Curtains', 'Since 14:25', { btns: [{ t: 'Open', d: I.up }, { t: 'Close', d: I.down }] }), p(I.drop, '48 %', 'Humidity', 'Average 47.6 % · last 24 hours', { graph: 'M0 28 C20 30 30 18 50 22 S80 34 100 26 S140 10 160 16 S190 8 200 12' }), p(I.plug, 'On', 'Coffee machine', 'Since 15:10', { on: true, big: '1,240', unit: 'W' }), p(I.vac, 'Docked', 'Robot vacuum', 'Battery 100%'), wl('Bedside lamp', I.floor, 0, '')];
        var wallB = [p(I.shield, 'Armed', 'Security', 'Armed home · all closed', { on: true }), p(I.lock, 'Locked', 'Front door lock', 'Since 18:04'), p(I.cal, 'Today', 'Swimming lesson', 'Today · 17:25'), p(I.list, '3 open', 'Shopping list', 'Milk, coffee, lemons'), p(I.wash, 'Cotton 40°', 'Washing machine', '38 min left', { on: true, big: '62', unit: '%' }), p(I.timer, 'Running', 'Pasta timer', 'Ends 18:42', { big: '7:30' }), p(I.bin, 'Tomorrow', 'Paper', 'Put it out tonight'), p(I.bolt, 'Now', 'Energy', 'Solar covers 64%', { big: '820', unit: 'W' }), p(I.people, '2 home', 'Household', 'Everyone is in')];
        var rowHtml = function (list) { return list.concat(list).map(function (c) { return '<div>' + card(c) + '</div>'; }).join(''); };
        put('wall-a', rowHtml(wallA));
        put('wall-b', rowHtml(wallB));
      }
    }

    listen(root, 'change', function (ev) {
      var c = ev.target;
      if (!c.matches || !c.matches('input[data-area]')) return;
      var A = {}; for (var j in S.A) A[j] = S.A[j];
      A[c.getAttribute('data-area')] = c.checked;
      set({ A: A });
    });
    if (mount.pan) listen(mount.pan, 'pointerdown', function () { if (!S.touched) set({ touched: true }); });
    // the tour: the real video takes the place of the picture
    listen(root, 'click', function (ev) {
      var a = ev.target.closest && ev.target.closest('.play');
      if (!a || !mount.demo) return;
      ev.preventDefault();
      mount.demo.innerHTML = '<video controls autoplay playsinline poster="' + esc(root.getAttribute('data-poster')) + '"><source src="' + esc(root.getAttribute('data-video')) + '" type="video/mp4"></video>';
    });

    render();

    var calm = false;
    try { calm = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var io, io2, io3, tour, graf = 0;
    if (!calm && 'IntersectionObserver' in window) {
      /* blocks come in when they scroll into view, and again the next time */
      var seen = false;
      var mark = function (el, isIn) { (el.__wp || [el]).forEach(function (w) { if (isIn) w.setAttribute('data-in', ''); else w.removeAttribute('data-in'); }); };
      var show = function (es) { es.forEach(function (e) { seen = true; if (e.isIntersecting) mark(e.target, true); }); };
      io = new IntersectionObserver(show, { rootMargin: '0px 0px -10% 0px', threshold: .06 });
      // pictures fade in once a real part of them is on screen
      io2 = new IntersectionObserver(show, { rootMargin: '0px 0px -8% 0px', threshold: .18 });
      // a block that has left the screen at the bottom is covered again, so it plays the next time too
      io3 = new IntersectionObserver(function (es) { es.forEach(function (e) { seen = true; if (!e.isIntersecting && e.boundingClientRect.top > 0) mark(e.target, false); }); }, { rootMargin: '80px 0px 80px 0px' });
      $$('.rv,.seq,.wph,.fd', root).forEach(function (el) {
        // the panel starts mostly covered, and a covered block does not count as visible to the browser: its parent is watched instead
        var covered = el.classList.contains('wph'), watch = covered ? el.parentElement : el;
        if (covered) watch.__wp = [el];
        (el.classList.contains('fd') ? io2 : io).observe(watch);
        io3.observe(watch);
      });
      root.setAttribute('data-anim', '');
      // never leave the page blank: if the page is being drawn and the browser still reports nothing, show everything
      var frames = 0;
      var tick = function () { if (seen || gone) return; if (++frames > 150) { root.removeAttribute('data-anim'); return; } requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    }
    if (!calm) {
      /* when the panel reaches the middle of the screen it stays there and grows a little, evenly from its centre,
         then moves on with the page (not on a small screen) */
      var pinw = $('#hc-pinw', root);
      var canPin = function () { return innerHeight >= 800 && document.documentElement.clientWidth >= 1000; };
      var grow = function () {
        graf = 0;
        if (!pinw) return;
        var vw = document.documentElement.clientWidth, vh = innerHeight, pin = canPin();
        pinw.classList.toggle('is-pin', pin);
        var mid = 76 + (vh - 76 - 662) / 2, k = 0;
        if (pin) { k = clamp((mid - pinw.getBoundingClientRect().top) / 420, 0, 1); k = k * k * (3 - 2 * k); }
        var gh = Math.max(0, Math.min(vh - 76 - 112, 794) - 662) * k;
        pinw.style.setProperty('--gw', (Math.max(0, (Math.min(vw - 96, pinw.offsetWidth * 1.08) - pinw.offsetWidth) / 2) * k).toFixed(1) + 'px');
        pinw.style.setProperty('--gh', gh.toFixed(1) + 'px');
        pinw.style.setProperty('--pt', (mid - gh / 2).toFixed(1) + 'px');
      };
      var onScroll = function () { if (!graf) graf = requestAnimationFrame(grow); };
      listen(window, 'scroll', onScroll, { passive: true });
      listen(window, 'resize', onScroll);
      grow();
      /* until you touch it, the panel shows both rooms by itself */
      var n = 0;
      tour = setInterval(function () {
        if (S.touched || n >= 4) { clearInterval(tour); if (!S.touched) set({ touched: true }); return; }
        n++;
        set({ room: S.room === 'home' ? 'living' : 'home' });
      }, 5200);
    } else {
      S.touched = true; render();
    }

    return {
      render: render,
      destroy: function () {
        gone = true;
        clearInterval(tour);
        cancelAnimationFrame(graf);
        [io, io2, io3].forEach(function (o) { if (o) o.disconnect(); });
        K.destroy();
      }
    };
  }

  /* ---------- the Cards page: cards you can use, with their details in place ---------- */
  var WASH_D = 'radial-gradient(90% 70% at 18% 62%, rgba(20,20,22,.55) 0%, rgba(20,20,22,0) 100%), linear-gradient(to bottom, rgba(51,51,51,.62) 0%, rgba(51,51,51,.55) 50%, rgba(51,51,51,.45) 100%)';
  var WASH_L = 'radial-gradient(90% 70% at 18% 62%, rgba(250,250,250,.6) 0%, rgba(250,250,250,0) 100%), linear-gradient(to bottom, rgba(248,248,248,.55) 0%, rgba(248,248,248,.38) 50%, rgba(248,248,248,.5) 100%)';
  var H24 = [0, 0, 0, 0, 0, 0, .3, .8, .2, 0, 0, 0, 0, 0, 0, 0, 0, .4, 1, 1, .9, .6, 0, 0];
  /* what the details of a card say: the same text as further down this page, in short. ref = the heading it comes from */
  var INFO = {
    light: { ref: ['lights', 'Lights'], lead: 'Tap to switch it. The thin bar on the right sets the brightness: drag it, and dragging to 0 turns the light off.',
      hA: 'On the card', A: ['The brightness, top right', 'The name, and since when it is on', 'A bottom line you choose'],
      hB: 'In the popup', B: ['Brightness', 'Colour and colour temperature', 'Warm, neutral and cool', 'On since, and a menu behind ⋯'],
      optTitle: 'Bottom line', opts: [['auto', 'Brightness steps (25, 50, 75, 100) when the light is dimmable'], ['steps', 'Always the brightness steps'], ['colors', 'Colour dots. Lights with only colour temperature get warm, neutral and cool'], ['today', '24 hourly bars of when the light was on today'], ['none', 'Nothing']] },
    plug: { ref: ['switches-and-smart-plugs', 'Switches and smart plugs'], lead: 'A switch toggles on a tap. When its device also reports power it becomes a plug card, with the live watts, the kWh used today and a three-hour sparkline.',
      hA: 'On the card', A: ['Live watts, big', 'kWh used today', 'Measure only takes the switch button away, for a fridge or a server', 'A power strip gets one button per outlet'],
      hB: 'Where the timer runs', B: ['On the plug, when it has its own countdown', 'In Home Assistant, once an administrator switched that on', 'Otherwise in the browser: closing the panel stops it'],
      optTitle: 'Bottom line', opts: [['sparkline', 'The last three hours as a line'], ['timer', 'Switch off after 15, 30, 60 … minutes'], ['cost', 'What it cost today. Set your price under Settings → Connections → Energy'], ['bars', 'Hourly bars']] },
    heat: { ref: ['climate', 'Climate'], lead: 'The current temperature big, the name below it, and a rail on the right to move the target up and down. The knob shows the target.',
      hA: 'On the card', A: ['The target under the name, plus one extra item', 'Visible modes chooses which mode buttons it shows', 'Room temperature shows a separate sensor instead'],
      hB: 'In the popup', B: ['Every available mode', 'Presets', 'Fan speed and swing, when the device has them'],
      optTitle: 'Bottom line', opts: [['auto', 'Humidity, or the active preset'], ['heating', 'The time spent heating today'], ['outside', 'The outside temperature, from the weather entity'], ['none', 'Nothing']] },
    blind: { ref: ['covers-and-fans', 'Covers and fans'], lead: 'Up, stop and down buttons. A cover that reports its position also gets the vertical bar.',
      hA: 'On the card', A: ['Open or closed, and since when', 'Fans work the same way: the bar sets the speed'],
      hB: 'In the popup', B: ['The position', 'For fans: presets and oscillation'],
      optTitle: 'Controls', opts: [['both', 'The buttons and the bar'], ['buttons', 'Only the buttons'], ['bar', 'Only the bar']] },
    media: { ref: ['media', 'Media'], lead: 'The artwork, title and artist, with previous, play or pause and next right on the card.',
      hA: 'On the card', A: ['A TV app without artwork gets the colours of the app', 'One TV through several integrations becomes one card', 'Players with fixed sources, like Sonos, get a source button'],
      hB: 'In the popup', B: ['Transport', 'Volume'],
      optTitle: 'Source button', opts: [['off', 'Previous, play or pause, next'], ['on', 'A source button next to them, for any player']] },
    lock: { ref: ['locks-vacuums-and-humidifiers', 'Locks, vacuums and humidifiers'], lead: 'Tap to lock or unlock.',
      hA: 'On the card', A: ['Locked or unlocked, and since when', 'Confirm first asks before it switches, with your own question if you like'],
      hB: 'Also', B: ['The Security card on the home view locks and unlocks too'] },
    door: { ref: ['sensors', 'Sensors'], lead: 'Doors, windows, motion, smoke, leak and other binary sensors show their state and how long it has been that way.',
      hA: 'On the card', A: ['The battery level in the corner, for battery sensors', 'Kind gives a sensor with a wrong device class the right card'],
      hB: 'In the popup', B: ['The last 24 hours'],
      optTitle: 'Bottom line', opts: [['none', 'Nothing'], ['today', 'When it was active today, as bars'], ['graph', 'An on/off line over the last 24 hours, with the total of today']] },
    hum: { ref: ['sensors', 'Sensors'], lead: 'A plain sensor does not get a card by itself. Add one in edit mode with Add card, as a value or as a graph.',
      hA: 'Value card', A: ['The number large with its unit', 'The kind in the corner, the last change at the bottom', 'Text sensors show their text instead'],
      hB: 'Graph card', B: ['One numeric sensor, over 3 hours to 7 days', 'The average and the range under the name'],
      optTitle: 'Kind of card', opts: [['graph', 'A line with the current value in the corner'], ['value', 'The number, large']] },
    wx: { ref: ['weather', 'Weather'], lead: 'The temperature with what it feels like and whether rain is coming, and today and tomorrow side by side with the high, the low and the chance of rain.',
      hA: 'On the card', A: ['UV index by day, and outdoor air quality, each with a colour', 'An official weather warning takes the place of the rain line', 'Three weather styles: realistic, simple or drawn'],
      hB: 'In the popup', B: ['The forecast', 'Pollen, with DWD Pollenflug or Kleenex Pollenradar'] },
    nrg: { ref: ['energy', 'Energy'], lead: 'One card that says what matters now: how much power comes from the grid, how much is left over and going back, or what the house uses.',
      hA: 'On the card', A: ['A bar shows where the power comes from: solar, battery or grid', 'Below it, what you used today', 'A smart meter alone is enough, and so are solar panels alone'],
      hB: 'In its settings', B: ['The sensors, chosen while you add the card', 'They are the house sensors, so only an administrator changes them'] },
    bin: { ref: ['waste', 'Waste'], lead: 'During the week it shows which bin is next, and when. From 16:00 on the day before it asks you to put the bin out. Tap "It\'s out" and it stops asking.',
      hA: 'Three styles', A: ['On the kerb: a small street with your bins', 'One big bin: the next bin, with the days to go', 'Text only: the day and the pickups after it'],
      hB: 'Finding the pickups', B: ['Most waste integrations are found by themselves', 'Or pick one sensor per kind of waste', 'Each kind has its own name and colour'] },
    vac: { ref: ['locks-vacuums-and-humidifiers', 'Locks, vacuums and humidifiers'], lead: 'Start or pause, and send it back to the dock.',
      hA: 'On the card', A: ['Docked or cleaning, top right', 'Start / pause and dock as buttons'],
      hB: 'Next to it', B: ['Locks and humidifiers have the same kind of card: one state, one or two buttons'] }
  };
  /* the cards without a live example here: name, what it does, where it comes from, the heading that has the rest */
  var MORE = [
    ['Appliance', 'Programme, progress, finish time and Stop, for a washer, dryer or dishwasher', 'Room', 'appliances'],
    ['Power strip', 'One button per outlet', 'Room', 'switches-and-smart-plugs'],
    ['Fan', 'The bar sets the speed. Presets and oscillation in the popup', 'Room', 'covers-and-fans'],
    ['Humidifier', 'Target up and down', 'Room', 'locks-vacuums-and-humidifiers'],
    ['Camera', 'A live snapshot. Tap for the stream and the motion events of the last 24 hours', 'Room', 'cameras'],
    ['Air quality', 'Up to four readings rated good, so-so or poor, with one line of advice', 'Room', 'air-quality'],
    ['Group', 'Several lights or plugs in one card: tiles, list or counter', 'Add card', 'groups'],
    ['Graph', 'One sensor as a line, over 3 hours to 7 days', 'Add card', 'graphs'],
    ['Light scenes', 'Save the lights of a room as a preset, recall it with one tap', 'Add card', 'light-scenes'],
    ['Attention', 'Unavailable devices, low batteries, updates and notifications', 'Home', 'home-view-cards'],
    ['Security', 'The alarm, open doors and windows, locks and cameras in one card', 'Home', 'home-view-cards'],
    ['Household', 'Everyone with their picture, who is away and since when', 'Home', 'home-view-cards'],
    ['Calendar', 'Each calendar card chooses its own calendars', 'Home', 'calendar'],
    ['Birthdays', 'The next birthday and the two after it', 'Add card', 'birthdays'],
    ['List', 'The first open items of a to-do list, with a tick box each', 'Add card', 'more-home-view-cards'],
    ['Timers', 'Running timers counting down, with +5, +15 and +60 minutes', 'Add card', 'more-home-view-cards'],
    ['Car', 'The charge as a ring, the range and when the battery is full', 'Add card', 'more-home-view-cards'],
    ['Planes', 'The planes over your house, live. Needs the Flightradar24 integration', 'Add card', 'planes'],
    ['Garden', 'Watering zones as buttons, the next run and the rain of today', 'Add card', 'more-home-view-cards'],
    ['Actions', 'A card with your own buttons', 'Add card', 'actions-card'],
    ['All shut?', 'What is still on or open, with one button to switch it off', 'Add card', 'all-shut-all-covers-and-lights'],
    ['All covers', 'Every cover up, stopped or down', 'Add card', 'all-shut-all-covers-and-lights'],
    ['Lights', 'How many lights are on, and all of them off', 'Add card', 'all-shut-all-covers-and-lights'],
    ['Photos', 'Your photos as a slideshow in a card', 'Add card', 'more-home-view-cards'],
    ['New in the library', 'Recently added films and series', 'Add card', 'more-home-view-cards'],
    ['New in music', 'Your music library, or what is playing', 'Add card', 'more-home-view-cards'],
    ['Template card', 'Text, label and visibility as Jinja templates, rendered live', 'Your own', 'template-cards']
  ];
  var CATS = [['all', 'All'], ['light', 'Lights and power'], ['climate', 'Climate'], ['media', 'Media'], ['security', 'Security'], ['home', 'Around the house'], ['info', 'Info']];
  var J = {
    door: 'M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17 M3 21h18 M14 12h.01', cloud: 'M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.6 1.5A3.3 3.3 0 0 0 7 18Z',
    stop: 'M7 7h10v10H7z', src: 'M4 7h16 M4 12h16 M4 17h10', home: 'M4 11 12 4l8 7v9H4z', x: 'M6 6l12 12 M18 6 6 18', unlock: 'M6 11h12v10H6z M8 11V8a4 4 0 0 1 7.5-1.9 M12 15v2'
  };

  function Gallery(root) {
    var K = Kit(root), card = K.card, on = K.on;
    var at = function (n) { return root.getAttribute('data-' + n) || ''; };
    var S = { on: { light: true, media: true, plug: true, lock: true, vac: false, door: false }, bri: 75, t: 21.5, v: {}, col: 0, tm: '30', cat: 'all', q: '', open: '', split: 50, copied: false };
    var set = function (o) { for (var k in o) S[k] = o[k]; render(); };
    var mix = function (a, b) { return Object.assign({}, a, b); };
    root.textContent = '';   // the plain links that stand in when there is no script
    root.classList.add('is-live');

    function render() {
      K.begin();
      var dark = isDark(), look = dark ? 'nova' : 'nlight', wash = dark ? WASH_D : WASH_L;
      var LIV = dark ? at('liv-eve') : at('liv-day'), HOU = dark ? at('house-eve') : at('house-day');
      var o = S.on, bri = S.bri, t = S.t, light = !!o.light, play = !!o.media;
      var flip = function (k) { return function () { var n = mix(o); n[k] = !n[k]; set({ on: n }); }; };
      var all = [
        { k: 'light', cat: 'light', img: LIV, kind: 'light', on: light, tap: flip('light'), d: I.lamp, n: 'Ceiling light', label: light ? bri + '%' : 'Off', s: light ? 'Since 13:45' : 'Since just now', pct: light ? bri : 0,
          setPct: function (v) { set({ bri: v || bri, on: mix(o, { light: v > 0 }) }); },
          chips: [25, 50, 75, 100].map(function (x) { return { t: String(x), sel: light && bri === x, go: function () { set({ bri: x, on: mix(o, { light: true }) }); } }; }),
          title: 'Light', about: 'Brightness steps and a slider right on the card. Colour and colour temperature in its popup.' },
        { k: 'plug', cat: 'light', img: HOU, kind: 'plain', on: !!o.plug, tap: flip('plug'), d: I.plug, n: 'Washing machine', label: o.plug ? 'On' : 'Off', big: o.plug ? '1,840' : '0', unit: 'W', s: o.plug ? 'Since 15:25' : 'Since 13:02', title: 'Plug and switch', about: 'A plug with a power meter shows the watts, and can switch off on a timer.' },
        { k: 'heat', cat: 'climate', img: LIV, kind: 'climate', d: I.heat, n: 'Living room', label: 'Heating', big: '20.8°', s: 'Target ' + t.toFixed(1) + '° · Home', target: t.toFixed(1), on: true, setT: function (v) { set({ t: v }); },
          modes: [['off', 'Off'], ['heat', 'Heat'], ['auto', 'Auto']].map(function (m) { return { k: m[0], t: m[1], sel: m[0] === 'heat' }; }), title: 'Climate', about: 'The temperature big, and a rail to move the target.' },
        { k: 'blind', cat: 'home', img: LIV, kind: 'plain', d: I.blind, n: 'Blind', label: 'Open', s: 'Since 14:25', btns: [{ t: 'Up', d: I.up }, { t: 'Stop', d: J.stop }, { t: 'Down', d: I.down }], title: 'Blinds and covers', about: 'Up, stop and down on the card, the position in the popup.' },
        { k: 'media', cat: 'media', img: LIV, kind: 'media', on: play, tap: flip('media'), aria: play ? 'Pause the music' : 'Play the music', art: at('art'), d: I.music, n: 'Evening playlist', label: play ? 'Playing · Spotify' : 'Paused', s: 'Living room speaker', prog: '42%',
          btns: [{ t: 'Previous', d: I.prev }, { t: play ? 'Pause' : 'Play', d: play ? I.pause : I.play, wide: true, sel: true, go: flip('media') }, { t: 'Next', d: I.next }], title: 'Media', about: 'Cover art, what is playing and the controls.' },
        { k: 'lock', cat: 'security', img: LIV, kind: 'plain', on: !o.lock, tap: flip('lock'), aria: o.lock ? 'Unlock the front door' : 'Lock the front door', d: o.lock ? I.lock : J.unlock, n: 'Front door', label: o.lock ? 'Locked' : 'Unlocked', s: o.lock ? 'Since 18:04' : 'Just now', title: 'Lock', about: 'Tap to lock or unlock. It can ask first.' },
        { k: 'door', cat: 'security', img: HOU, kind: 'plain', on: !!o.door, tap: flip('door'), aria: 'Open or close the back door in this example', d: J.door, n: 'Back door', label: o.door ? 'Open' : 'Closed', s: o.door ? 'For 4 min' : 'Since 12:10', title: 'Door and window', about: 'Open or closed, and for how long.' },
        { k: 'hum', cat: 'info', img: LIV, kind: 'plain', d: I.drop, n: 'Living room humidity', label: '48 %', s: 'Average 47.6 % · last 24 hours', graph: 'M0 28 C20 30 30 18 50 22 S80 34 100 26 S140 10 160 16 S190 8 200 12', title: 'Sensor', about: 'A value card, or a graph of the last hours or days.' },
        { k: 'wx', cat: 'info', img: HOU, kind: 'plain', d: J.cloud, n: 'Partly cloudy', label: 'H 14° · L 9°', big: '14°', s: 'Rain expected around 16:00', title: 'Weather', about: 'Today and tomorrow, with UV, air quality and warnings.' },
        { k: 'nrg', cat: 'info', img: HOU, kind: 'plain', d: I.bolt, n: 'Solar', label: '61% at home', big: '2.4', unit: 'kW', s: 'Producing now', title: 'Energy', about: 'Usage and solar in one card that adapts to what you have.' },
        { k: 'bin', cat: 'info', img: HOU, kind: 'plain', d: I.bin, n: 'Bio', label: 'Tomorrow', s: 'Put it out tonight', title: 'Waste pickup', about: 'The next pickup, in three styles: kerb, big bin or text only.' },
        { k: 'vac', cat: 'home', img: HOU, kind: 'plain', on: !!o.vac, tap: flip('vac'), aria: o.vac ? 'Pause the vacuum' : 'Start the vacuum', d: I.vac, n: 'Robot vacuum', label: o.vac ? 'Cleaning' : 'Docked', s: o.vac ? 'For 12 min' : 'Since 11:20',
          btns: [{ t: 'Start', d: I.play, go: function () { set({ on: mix(o, { vac: true }) }); } }, { t: 'Dock', d: J.home, go: function () { set({ on: mix(o, { vac: false }) }); } }], title: 'Vacuum', about: 'Start or pause, and send it back to the dock.' }
      ];
      var vOf = function (k) { return S.v[k] || (INFO[k].opts ? INFO[k].opts[0][0] : ''); };
      /* what the chosen option changes on the card in the details */
      var vary = function (c) {
        var v = vOf(c.k);
        if (c.k === 'light') {
          if (v === 'colors') return { chips: ['#FFB36B', '#FFE2B8', '#F4F7FF', '#FF8A6E', '#7AA7FF'].map(function (x, i) { return { t: 'Colour ' + (i + 1), c: x, sel: light && S.col === i, go: function () { set({ col: i, on: mix(o, { light: true }) }); } }; }) };
          if (v === 'today') return { chips: [], bars: H24 };
          if (v === 'none') return { chips: [] };
        }
        if (c.k === 'plug') {
          if (v === 'sparkline') return { s: '1.6 kWh today', graph: 'M0 30 C20 30 24 12 40 12 S60 26 80 22 S110 6 130 10 S170 28 200 18' };
          if (v === 'timer') return { s: 'Switches off in', chips: ['15', '30', '60'].map(function (x) { return { t: x, sel: S.tm === x, go: function () { set({ tm: x }); } }; }) };
          if (v === 'cost') return { s: '€ 0.42 today · 1.6 kWh' };
          if (v === 'bars') return { s: '1.6 kWh today', bars: H24 };
        }
        if (c.k === 'heat') {
          var tg = 'Target ' + t.toFixed(1) + '°';
          return { s: v === 'auto' ? tg + ' · Home' : v === 'heating' ? tg + ' · 2 h 10 min heating' : v === 'outside' ? tg + ' · 9° outside' : tg };
        }
        if (c.k === 'blind') return v === 'both' ? { kind: 'light', pct: 100, vsAria: 'Position of the blind' } : v === 'bar' ? { kind: 'light', pct: 100, vsAria: 'Position of the blind', btns: [] } : {};
        if (c.k === 'media' && v === 'on') return { btns: c.btns.concat([{ t: 'Source', d: J.src }]) };
        if (c.k === 'door') {
          if (v === 'today') return { bars: [0, 0, 0, 0, 0, 0, 0, .6, .3, 0, 0, 0, .5, 0, 0, 0, 0, .9, .4, 0, 0, .2, 0, 0] };
          if (v === 'graph') return { s: 'Open 42 min today', graph: 'M0 32 H44 V8 H62 V32 H118 V8 H128 V32 H168 V8 H180 V32 H200' };
        }
        if (c.k === 'hum' && v === 'value') return { graph: '', big: '48', unit: '%', n: 'Humidity', label: 'Humidity', s: 'Changed 2 min ago' };
        return {};
      };
      var needle = S.q.trim().toLowerCase();
      var shown = all.filter(function (c) { return (S.cat === 'all' || c.cat === S.cat) && (!needle || (c.title + ' ' + c.about + ' ' + c.n).toLowerCase().indexOf(needle) > -1); });
      var more = MORE.filter(function (m) { return !needle || (m[0] + ' ' + m[1]).toLowerCase().indexOf(needle) > -1; });
      var well = function (c, cls) { return '<div class="hc-gal__well' + (cls || '') + '"><img src="' + esc(c.img) + '" alt=""><span style="background:' + (c.wash || wash) + '"></span><div>' + card(c) + '</div></div>'; };

      /* the same two cards in both looks, with a line you can drag */
      var pair = [all[0], all[4]], split = S.split;
      var side = function (lk, img, w, clip) {
        return '<div class="hc-gal__pair"' + (clip ? ' style="clip-path:inset(0 ' + (100 - split) + '% 0 0)"' : '') + '><img src="' + esc(img) + '" alt=""><span style="background:' + w + '"></span>' +
          pair.map(function (c) { return '<div>' + card(mix(c, { look: lk })) + '</div>'; }).join('') + '</div>';
      };
      var h = '<div class="hc-gal__cmp"><div class="hc-gal__stage">' + side('nlight', at('liv-day'), WASH_L, false) + side('nova', at('liv-eve'), WASH_D, true) +
        '<i aria-hidden="true" style="left:' + split + '%"></i><em class="hc-gal__tag-d">Dark: Nova</em><em class="hc-gal__tag-l">Light: Nova light</em></div>' +
        '<label for="hc-cmp">Drag to compare the same two cards in both looks</label>' +
        '<input id="hc-cmp" type="range" min="8" max="92" value="' + split + '" data-hc-input="' + on(function (ev) { set({ split: Number(ev.target.value) }); }) + '"></div>';

      h += '<div class="hc-gal__bar" role="group" aria-label="Filter cards"><label class="hc-gal__find">' + ICO('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z M20 20l-3.5-3.5', 18, 1.7) + '<span>Find a card</span><input type="search" placeholder="Find a card" autocomplete="off" value="' + esc(S.q) + '" data-hc-input="' + on(function (ev) { set({ q: ev.target.value }); }) + '"></label>' +
        CATS.map(function (f) { return '<button type="button" class="hc-gal__chip" aria-pressed="' + (S.cat === f[0] ? 'true' : 'false') + '" data-hc-click="' + on(function () { set({ cat: f[0] }); }) + '">' + f[1] + '</button>'; }).join('') +
        '<span class="hc-gal__count">' + shown.length + ' of ' + all.length + ' live cards</span></div>';

      h += '<div class="hc-gal__grid">';
      shown.forEach(function (c0) {
        var c = mix(c0, { look: look }), open = c.k === S.open, inf = INFO[c.k];
        h += '<div id="card-' + c.k + '" class="hc-gal__tile" data-k="t-' + c.k + '">' + well(c, open ? ' is-open' : '') +
          '<div class="hc-gal__cap"><div><b>' + c.title + '</b><span>' + c.about + '</span></div><button type="button" class="hc-gal__dt" aria-expanded="' + (open ? 'true' : 'false') + '" aria-label="' + (open ? 'Close the details of ' : 'Details of ') + c.title + '" data-hc-click="' + on(function () { set({ open: open ? '' : c.k, copied: false }); }) + '">' + (open ? 'Close' : 'Details') + '</button></div></div>';
        if (!open) return;
        var d = mix(c, vary(c)), cur = vOf(c.k);
        h += '<div class="hc-gal__det" data-k="d-' + c.k + '"><div class="hc-gal__det-l">' + well(d) +
          '<div class="hc-gal__link"><code>cards/#card-' + c.k + '</code><button type="button" class="hc-gal__dt" data-hc-click="' + on(function () {
            try { navigator.clipboard.writeText(location.href.split('#')[0] + '#card-' + c.k); } catch (e) {}
            set({ copied: true }); setTimeout(function () { if (S.copied) set({ copied: false }); }, 1600);
          }) + '">' + (S.copied ? 'Copied' : 'Copy link') + '</button></div><p>Every card here has its own link, so you can send someone straight to it.</p></div>' +
          '<div class="hc-gal__det-r"><div class="hc-gal__det-h"><h3>' + c.title + '</h3><button type="button" class="hc-gal__x" aria-label="Close the details" data-hc-click="' + on(function () { set({ open: '' }); }) + '">' + ICO(J.x, 20, 1.7) + '</button></div>' +
          '<p class="hc-gal__lead">' + esc(inf.lead) + '</p><div class="hc-gal__cols"><div><h4>' + inf.hA + '</h4><ul>' + inf.A.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' +
          (inf.B ? '<div><h4>' + inf.hB + '</h4><ul>' + inf.B.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>' : '') + '</div>' +
          (inf.opts ? '<div class="hc-gal__opts"><div><h4>' + inf.optTitle + '</h4><span>Pick one and the card follows.</span></div><div role="radiogroup" aria-label="' + inf.optTitle + '">' + inf.opts.map(function (op) {
            return '<button type="button" role="radio" aria-checked="' + (cur === op[0] ? 'true' : 'false') + '" data-hc-click="' + on(function () { var v = mix(S.v); v[c.k] = op[0]; set({ v: v }); }) + '"><b>' + op[0] + '</b><span>' + esc(op[1]) + '</span></button>';
          }).join('') + '</div></div>' : '') +
          '<a class="hc-gal__ref" href="#' + inf.ref[0] + '">All of it, further down this page: ' + inf.ref[1] + ' ↓</a></div></div>';
      });
      h += '</div>';
      if (!shown.length) h += '<div class="hc-gal__none">No card with a live example matches. <button type="button" class="hc-gal__dt" data-hc-click="' + on(function () { set({ q: '', cat: 'all' }); }) + '">Show all cards</button></div>';
      if (more.length) h += '<div class="hc-gal__more-h"><b>And ' + (more.length === MORE.length ? MORE.length : more.length + ' of ' + MORE.length) + ' more.</b><span>Some appear by themselves when you have the devices for them. The others are one tap away: edit mode, then <strong>Add card</strong>. Each one is described further down this page.</span></div>' +
        '<div class="hc-gal__more">' + more.map(function (m) { return '<a href="#' + m[3] + '"><span><b>' + m[0] + '</b><em>' + m[2] + '</em></span><span>' + esc(m[1]) + '</span></a>'; }).join('') + '</div>';
      K.put(root, h);
    }

    /* cards/#card-light opens that card */
    var onHash = function () {
      var m = /^#card-([a-z]+)$/.exec(location.hash || '');
      if (!m || !INFO[m[1]]) return;
      set({ open: m[1], cat: 'all', q: '' });
      setTimeout(function () { var el = document.getElementById('card-' + m[1]); if (el) el.scrollIntoView({ block: 'start' }); }, 80);
    };
    K.listen(window, 'hashchange', onHash);
    render();
    onHash();
    return { render: render, destroy: K.destroy };
  }

  /* ---------- the Themes page: start from a look, change it, and see the file ---------- */
  var BASES = {
    'nova': { t: 'Nova', d: 'Glass cards on your room photo', look: 'nova', bg: 'linear-gradient(135deg,#6b5442,#2a211b)', c1: 'rgba(255,255,255,.18)', c2: 'rgba(255,255,255,.4)', bd: '1px solid rgba(255,255,255,.25)', glass: true, ink: '#fff', stage: '#2a211b' },
    'nova-light': { t: 'Nova light', d: 'The same glass in frosted white', look: 'nlight', bg: 'linear-gradient(135deg,#d9c3ae,#a88d76)', c1: 'rgba(255,255,255,.7)', c2: '#fff', bd: '1px solid rgba(255,255,255,.8)', glass: true, ink: '#1d1d1f', stage: '#a88d76' },
    'classic': { t: 'Classic', d: 'Soft white tiles, calm and flat', look: 'classic', bg: '#EFE7DF', c1: '#fff', c2: '#DD8A4C', bd: '0', glass: false, ink: '#1B1A19', stage: '#EFE7DF' },
    'classic-dark': { t: 'Classic dark', d: 'Warm dark tiles for the evening', look: 'cdark', bg: '#1D1A17', c1: '#2A2622', c2: '#C26F31', bd: '0', glass: false, ink: '#F4EFEA', stage: '#1D1A17' }
  };
  /* the three themes that come with HaCasa, with the values the panel itself uses */
  var PRESETS = {
    midnight: { t: 'Midnight', base: 'nova', acc: '#7aa7ff', lit: '#3d6fd9', surface: 'rgba(14,18,30,.5)', r: 16, gap: 10, blur: 24, dot: '#3d6fd9',
      colors: [['--hc-surface', 'rgba(14,18,30,.5)'], ['--hc-accent-color', '#7aa7ff'], ['--hc-on-accent-color', '#0d1530'], ['--hc-accent-soft-color', 'color-mix(in srgb, #7aa7ff 38%, transparent)'], ['--hc-lit-color', '#3d6fd9'], ['--hc-lit-tinted', '#3d6fd9'], ['--hc-lit-ink-rgb', '255,255,255']], tail: [['--hc-shadow-k', '1.6']] },
    sand: { t: 'Sand', base: 'nova', acc: '#ddae7b', lit: '#ddae7b', surface: 'rgba(255,244,228,.16)', r: 20, gap: 12, blur: 20, dot: '#ddae7b',
      colors: [['--hc-surface', 'rgba(255,244,228,.16)'], ['--hc-accent-color', '#ddae7b'], ['--hc-on-accent-color', '#1d1d1f'], ['--hc-accent-soft-color', 'color-mix(in srgb, #ddae7b 38%, transparent)'], ['--hc-lit-color', '#ddae7b'], ['--hc-lit-tinted', '#ddae7b'], ['--hc-lit-ink-rgb', '29,29,31'], ['--hc-lit-icof', 'brightness(.1)']], tail: [['--hc-shadow-k', '0']] },
    gold: { t: 'Classic Gold', base: 'classic', acc: '#c9964f', lit: '#ddae7b', surface: '', r: null, gap: 6, blur: 16, dot: '#c9964f',
      colors: [['--hc-accent-color', '#c9964f'], ['--hc-on-accent-color', '#ffffff'], ['--hc-lit-color', '#ddae7b'], ['--hc-lit-ink-rgb', '29,29,31'], ['--hc-lit-icof', 'brightness(.1)']], tail: [] }
  };
  var SWATCHES = [['', 'Default', 'conic-gradient(#fff 0 25%,#DD8A4C 0 50%,#2A2622 0 75%,#e8ded5 0)'], ['#ff8a6e', 'Peach', '#ff8a6e'], ['#f2b63a', 'Gold', '#f2b63a'], ['#4fb3a9', 'Sea', '#4fb3a9'], ['#6f8fd6', 'Sky', '#6f8fd6'], ['#e7849b', 'Rose', '#e7849b']];

  function Picker(root) {
    var K = Kit(root), card = K.card, on = K.on;
    var at = function (n) { return root.getAttribute('data-' + n) || ''; };
    var ZERO = { preset: '', acc: '', lit: '', surface: '', r: null, gap: 6, blur: 16 };
    var S = Object.assign({ base: 'nova', lamp: true, tv: false, plug: false, bri: 75, tt: 21.5, copied: false }, ZERO);
    var set = function (o) { for (var k in o) S[k] = o[k]; render(); };
    root.textContent = '';
    root.classList.add('is-live');

    function render() {
      K.begin();
      var cur = BASES[S.base], glass = cur.glass, pre = PRESETS[S.preset] || null;
      var r0 = glass ? 8 : 22, rMax = glass ? 28 : 40, r = S.r == null ? r0 : Math.min(S.r, rMax), gap = S.gap, blur = S.blur, acc = S.acc, lit = S.lit || acc;
      var look = { look: cur.look, lit: lit, surface: S.surface, radius: r, blur: blur };
      var cards = [
        Object.assign({ kind: 'light', on: S.lamp, d: I.lamp, aria: 'Switch the floor lamp', tap: function () { set({ lamp: !S.lamp }); }, label: S.lamp ? S.bri + '%' : 'Off', n: 'Floor lamp', s: S.lamp ? 'Since 18:20' : 'Off', pct: S.lamp ? S.bri : 0,
          setPct: function (v) { set({ lamp: v > 0, bri: v || S.bri }); }, chips: [25, 50, 75, 100].map(function (x) { return { t: String(x), sel: S.lamp && S.bri === x, go: function () { set({ lamp: true, bri: x }); } }; }) }, look),
        Object.assign({ kind: 'climate', d: I.heat, label: 'Heating', big: '20.8°', n: 'Living room', s: 'Target ' + S.tt.toFixed(1) + '° · Home', target: S.tt.toFixed(1), on: true, setT: function (v) { set({ tt: v }); },
          modes: [['off', 'Off'], ['heat', 'Heat'], ['auto', 'Auto']].map(function (m) { return { k: m[0], t: m[1], sel: m[0] === 'heat' }; }) }, look),
        Object.assign({ kind: 'media', on: S.tv, art: at('art'), d: I.music, aria: S.tv ? 'Pause the music' : 'Play the music', tap: function () { set({ tv: !S.tv }); }, label: S.tv ? 'Playing · Spotify' : 'Paused', n: 'Evening playlist', s: 'Living room speaker', prog: '42%',
          btns: [{ t: 'Previous', d: I.prev }, { t: S.tv ? 'Pause' : 'Play', d: S.tv ? I.pause : I.play, wide: true, sel: true, go: function () { set({ tv: !S.tv }); } }, { t: 'Next', d: I.next }] }, look),
        Object.assign({ kind: 'plain', on: S.plug, d: I.plug, aria: 'Switch the coffee machine', tap: function () { set({ plug: !S.plug }); }, label: S.plug ? 'On' : 'Off', n: 'Coffee machine', s: S.plug ? 'Since just now' : 'Since 07:40' }, look)
      ];
      /* the file: only what differs from the look underneath */
      var vars = [];
      if (pre) vars = vars.concat(pre.colors);
      else if (acc) vars.push(['--hc-accent-color', acc], ['--hc-lit-color', lit]);
      if (r !== r0) { if (glass) vars.push(['--hc-radius', r + 'px'], ['--hc-radius-sm', Math.round(r * .75) + 'px']); else vars.push(['--hc-card-radius', r + 'px']); }
      if (glass && blur !== 16) vars.push(['--hc-blur', blur + 'px']);
      if (gap !== 6) vars.push(['--hc-gap', gap + 'px']);
      if (pre) vars = vars.concat(pre.tail);
      var head = ['/* HaCasa theme', '   name:    ' + (pre ? pre.t : 'My theme'), '   author:  You', '   version: 1', '   base:    ' + S.base, '*/'];
      var text = head.join('\n') + '\n:host {\n' + vars.map(function (v) { return '  ' + v[0] + ': ' + v[1] + ';'; }).join('\n') + (vars.length ? '\n' : '') + '}\n';
      var n = (pre || acc ? 1 : 0) + (r !== r0 ? 1 : 0) + (gap !== 6 ? 1 : 0) + (glass && blur !== 16 ? 1 : 0);
      var slider = function (id, label, val, min, max, key) {
        return '<label for="hc-thm-' + id + '"><span>' + label + '</span><span>' + val + 'px</span></label><input id="hc-thm-' + id + '" type="range" min="' + min + '" max="' + max + '" value="' + val + '" data-hc-input="' + on(function (ev) { var o = {}; o[key] = Number(ev.target.value); set(o); }) + '">';
      };

      var h = '<div class="hc-thm__bases" role="group" aria-label="Start from">' + Object.keys(BASES).map(function (k) {
        var b = BASES[k];
        return '<button type="button" aria-pressed="' + (S.base === k && !pre ? 'true' : 'false') + '" data-hc-click="' + on(function () { set(Object.assign({ base: k }, ZERO)); }) + '"><span style="background:' + b.bg + '"><i style="background:' + b.c1 + ';border:' + b.bd + '"></i><i style="background:' + b.c2 + '"></i><i style="background:' + b.c1 + ';border:' + b.bd + '"></i></span><b>' + b.t + '</b><em>' + b.d + '</em></button>';
      }).join('') + '</div>';
      h += '<div class="hc-thm__pre" role="group" aria-label="Themes that come with HaCasa"><span>Or one that comes with HaCasa:</span>' + Object.keys(PRESETS).map(function (k) {
        var p = PRESETS[k];
        return '<button type="button" aria-pressed="' + (S.preset === k ? 'true' : 'false') + '" data-hc-click="' + on(function () { set({ base: p.base, preset: k, acc: p.acc, lit: p.lit, surface: p.surface, r: p.r, gap: p.gap, blur: p.blur }); }) + '"><i style="background:' + p.dot + '"></i>' + p.t + '</button>';
      }).join('') + '</div>';

      h += '<div class="hc-thm__work"><div class="hc-thm__stage" style="background:' + cur.stage + ';color:' + cur.ink + '">' +
        (glass ? '<img src="' + esc(S.base === 'nova' ? at('liv-eve') : at('liv-day')) + '" alt="A living room" data-k="' + S.base + '"><span class="hc-thm__wash" style="background:' + (S.base === 'nova' ? WASH_D : WASH_L) + '"></span>' : '') +
        '<div class="hc-thm__title"><div><small>Living room · 20.8° · 3 lights on</small><strong>Living room</strong></div><em>' + (pre ? pre.t : cur.t) + '</em></div>' +
        '<div class="hc-thm__cards" style="gap:' + gap + 'px">' + cards.map(function (c) { return '<div>' + card(c) + '</div>'; }).join('') + '</div></div>';

      h += '<div class="hc-thm__side"><div class="hc-thm__ctl"><b>Accent and lit cards</b><div class="hc-thm__sw" role="group" aria-label="Accent colour">' + SWATCHES.map(function (a) {
        var sel = !pre && acc === a[0];
        return '<button type="button" aria-label="' + a[1] + ' accent" aria-pressed="' + (sel ? 'true' : 'false') + '" style="background:' + a[2] + '" data-hc-click="' + on(function () { set({ acc: a[0], lit: '', surface: '', preset: '' }); }) + '">' + (sel && a[0] ? '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" style="fill:none;stroke:#1b1a19;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="m5 12 5 5 9-10"></path></svg>' : '') + '</button>';
      }).join('') + '<label class="hc-thm__own"><span>Your own colour</span><input type="color" value="' + (/^#[0-9a-f]{6}$/i.test(acc) ? acc : '#ff8a6e') + '" data-hc-input="' + on(function (ev) { set({ acc: ev.target.value, lit: '', surface: '', preset: '' }); }) + '"></label></div>' +
        slider('r', 'Corners', r, 0, rMax, 'r') + slider('gap', 'Space between cards', gap, 0, 24, 'gap') + (glass ? slider('blur', 'Glass blur', blur, 0, 40, 'blur') : '') +
        '<div class="hc-thm__reset"><span>' + (n === 0 ? 'Nothing changed yet.' : n === 1 ? '1 thing changed.' : n + ' things changed.') + '</span><button type="button" data-hc-click="' + on(function () { set(ZERO); }) + '">Back to ' + cur.t + '</button></div></div>' +
        '<div class="hc-thm__file"><div><span>' + (pre ? pre.t.toLowerCase().replace(/\s+/g, '-') : 'my-theme') + '.css</span><button type="button" data-hc-click="' + on(function () {
          try { navigator.clipboard.writeText(text); } catch (e) {}
          set({ copied: true }); setTimeout(function () { if (S.copied) set({ copied: false }); }, 1600);
        }) + '">' + (S.copied ? 'Copied' : 'Copy') + '</button></div><pre>' +
        head.map(function (l) { return '<span class="c">' + esc(l) + '</span>'; }).join('\n') + '\n<span class="k">:host</span> {\n' +
        (vars.length ? vars.map(function (v) { return '  <span class="k">' + v[0] + '</span>: ' + esc(v[1]) + ';'; }).join('\n') + '\n' : '  <span class="c">/* nothing changed yet */</span>\n') + '}</pre></div></div></div>';
      K.put(root, h);
    }
    render();
    return { render: render, destroy: K.destroy };
  }

  /* ---------- start ---------- */
  function page() {
    live.forEach(function (w) { w.destroy(); });
    live = [];
    sheet(false);
    markCurrent();
    article();
    [['#hc-home', Home], ['[data-hc-gallery]', Gallery], ['[data-hc-themes]', Picker]].forEach(function (p) {
      var el = $(p[0]);
      if (el) live.push(p[1](el));
    });
    syncScheme();
  }
  document.addEventListener('click', function (ev) {
    var t = ev.target.closest ? ev.target : null;
    if (!t) return;
    var b = t.closest('[data-hc-scheme]');
    if (b) { setScheme(b.getAttribute('data-hc-scheme')); return; }
    if (t.closest('.hc-nav__menu')) { sheet(); return; }
    if (t.closest('#hc-sheet a')) { sheet(false); return; }
    if (t.closest('.hc-nav__search')) { sheet(false); return; }
    var c = t.closest('[data-hc-copy]');
    if (c) {
      try { navigator.clipboard.writeText(c.getAttribute('data-hc-copy')); } catch (e) {}
      var was = c.textContent;
      c.textContent = 'Copied';
      setTimeout(function () { c.textContent = was; }, 1600);
    }
  });
  document.addEventListener('keydown', function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && String(ev.key).toLowerCase() === 'k') { ev.preventDefault(); openSearch(); return; }
    if (ev.key === 'Escape') sheet(false);
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.classList && ev.target.classList.contains('hc-nav__search')) { ev.preventDefault(); openSearch(); }
  });
  new MutationObserver(syncScheme).observe(document.body, { attributes: true, attributeFilter: ['data-md-color-scheme'] });
  if (window.document$ && window.document$.subscribe) window.document$.subscribe(page);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', page);
  else page();
})();
