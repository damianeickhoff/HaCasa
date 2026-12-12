// The live landscapes' land, worked out instead of drawn: mountains, dunes and meadows are height fields seen from the valley
// floor, so every pixel knows its slope, its height and how far away it is. That is what makes things fit: snow lies on
// what is high and flat enough and slides off cliffs, forest stops at the tree line, and the light of the sun or moon
// falls on the side that faces it. The result is a buffer with those values per pixel (Buf); relight() turns it into a
// picture for the light and the weather of the moment, in a few milliseconds. Trees, houses and towers are stamped into
// the same buffer, so they get the same light, haze and snow.
// Units: the picture is 900 high and as wide as the screen needs, with x = 800 in the middle. s: pixels per unit.
export const H = 900, MID = 800;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, v) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };
export const lerp = (a, b, k) => a + (b - a) * k;
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** a fixed random number 0–1 for a number (and a second one): the same on every screen and after every reload */
export const rnd = (n, m = 0) => { let h = Math.imul(n | 0, 374761393) + Math.imul(m | 0, 668265263) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
export const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

/* ---------- noise ---------- */
const TAB = new Float32Array(65536); { let s = 20261212; for (let i = 0; i < 65536; i++) { s = Math.imul(s, 1664525) + 1013904223 | 0; TAB[i] = (s >>> 8) / 16777216; } }
/** smooth noise 0–1; wrap: repeats every so many cells in x (for textures that tile) */
export function noise(x, y, wrap = 256) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % wrap) + wrap) % wrap, x1 = (x0 + 1) % wrap, y0 = (iy & 255) << 8, y1 = ((iy + 1) & 255) << 8;
  const a = TAB[y0 + x0], b = TAB[y0 + x1], c = TAB[y1 + x0], d = TAB[y1 + x1];
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, o, wrap = 256) { let a = 0, b = .5, n = 0; for (let i = 0; i < o; i++) { a += b * noise(x, y + i * 17, wrap); n += b; b *= .5; x *= 2; y *= 2; wrap = Math.min(256, wrap * 2); } return a / n; }
/** noise that looks worn by water: octaves count less where it is already steep, which leaves ridges and smooth valleys */
function eroded(x, z, oct) {
  let a = 0, b = 1, dx = 0, dz = 0;
  for (let i = 0; i < oct; i++) {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz), du = 6 * fx * (1 - fx), dv = 6 * fz * (1 - fz);
    const y0 = (iz & 255) << 8, y1 = ((iz + 1) & 255) << 8, x0 = ix & 255, x1 = (ix + 1) & 255, A = TAB[y0 + x0], B = TAB[y0 + x1], C = TAB[y1 + x0], D = TAB[y1 + x1], k = A - B - C + D;
    dx += du * (B - A + k * v); dz += dv * (C - A + k * u);
    a += b * (A + (B - A) * u + (C - A) * v + k * u * v) / (1 + dx * dx + dz * dz); b *= .5;
    const t = 1.6 * x - 1.2 * z; z = 1.2 * x + 1.6 * z; x = t;
  }
  return a;
}

/* ---------- the buffer ---------- */
export class Buf {
  constructor(w, h, top = 0) {   // top: the canvas row its first line sits on
    const n = w * h; this.w = w; this.h = h; this.top = top;
    this.c = new Uint8ClampedArray(n * 4);                                                  // colour in white light, alpha   // literal: drawn scene
    this.nx = new Int8Array(n); this.ny = new Int8Array(n); this.nz = new Int8Array(n);      // which way it faces: right, up, toward us
    this.dep = new Uint8Array(n); this.el = new Uint8Array(n); this.sn = new Uint8Array(n);   // haze by distance, height, how well snow stays
    this.em = null;                                                                         // windows: the share of lit windows from which this one is on
  }
  set(i, r, g, b, nx, ny, nz, dep, el, sn) {
    const j = i * 4, c = this.c; c[j] = r; c[j + 1] = g; c[j + 2] = b; c[j + 3] = 255;
    this.nx[i] = nx * 127; this.ny[i] = ny * 127; this.nz[i] = nz * 127; this.dep[i] = dep; this.el[i] = el; this.sn[i] = sn;
    if (this.em) this.em[i] = 0;
  }
}

/** what the light makes of a buffer. L: { d (direction to the light), col (its colour × strength), amb (light from the sky),
 *  haze (colour), hazeK, pale (night takes the colour away), sunX + glow (the haze is warmer near a low sun), mist, snow, wet, alp (0–1: only the tops still catch the sun), win } */
export function relight(buf, L, s, x0, ctx) {
  const { w, h, c, nx, ny, nz, dep, el, sn, em } = buf, im = ctx.createImageData(w, h), o = im.data;
  const [lx, ly, lz] = L.d.map(v => v / 127), [sr, sg, sb] = L.col, [ar, ag, ab] = L.amb, snow = L.snow * 1.25, alp = L.alp * 255, wet = 1 - .22 * L.wet;
  const hz = new Float32Array(w * 3), dk = new Float32Array(256), mk = new Float32Array(256);
  for (let x = 0; x < w; x++) { const d = (x0 + x / s - L.sunX) / 520, k = L.glow / (1 + d * d), m = mix(L.haze, L.glowCol, k * .75); hz[x * 3] = m[0]; hz[x * 3 + 1] = m[1]; hz[x * 3 + 2] = m[2]; }
  for (let i = 0; i < 256; i++) { dk[i] = 1 - Math.exp(-i / 255 * L.hazeK); mk[i] = L.mist * Math.exp(-i / 34); }
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    const j = i * 4, a = c[j + 3]; if (!a) continue;
    let r = c[j], g = c[j + 1], b = c[j + 2];
    const up = ny[i] / 127;
    if (snow > 0) { const k = clamp((sn[i] / 255 - 1 + snow) * 2.6); if (k > 0) { r += (238 - r) * k; g += (243 - g) * k; b += (250 - b) * k; } }
    let n = nx[i] * lx + ny[i] * ly + nz[i] * lz; n = n < 0 ? 0 : n * 1.25;
    if (alp > 0) { const e = (el[i] - alp) / 40; n *= e < 0 ? 0 : e > 1 ? 1 : e; }
    if (L.pale > 0) { const v = r * .3 + g * .5 + b * .2; r += (v - r) * L.pale; g += (v - g) * L.pale; b += (v - b) * L.pale; }
    const am = (.62 + .38 * up) * wet;
    r *= ar * am + sr * n; g *= ag * am + sg * n; b *= ab * am + sb * n;
    const d = dep[i]; let q = dk[d]; q += (1 - q) * mk[el[i]] * (d > 60 ? 1 : d / 60);
    const e = x * 3; r += (hz[e] - r) * q; g += (hz[e + 1] - g) * q; b += (hz[e + 2] - b) * q;
    if (em && em[i] && em[i] < L.win * 255) { const v = em[i], k = (.55 + (v * 37 % 64) / 140) * (1 - q * .6), cool = v % 7 === 0; r += (cool ? 190 : 255) * k; g += (cool ? 215 : 196) * k; b += (cool ? 235 : 118) * k; }
    o[j] = r; o[j + 1] = g; o[j + 2] = b; o[j + 3] = a;
  }
  ctx.putImageData(im, 0, 0);
}

/* ---------- height fields ---------- */
/** renders a height field into a new buffer. hz: the horizon's line, cam: eye height, f: focal length, z0–z1: depth,
 *  hgt(x, z): height, mat(x, z, H, n, out): [r, g, b, snow], dep(z): 0–255, hmax: the height that counts as 1. Returns the buffer
 *  with at(x, z): where a point of the ground lands on screen */
export function relief({ vw, s, top, hz, cam, f, z0, z1, steps, hgt, mat, dep, hmax }) {
  const w = Math.round(vw * s), h = Math.round((H - top) * s), buf = new Buf(w, h, Math.round(top * s)), x0 = -vw / 2, q = Math.pow(z1 / z0, 1 / (steps - 1));
  const Z = new Float32Array(steps + 1); for (let i = 0; i <= steps; i++) Z[i] = z0 * Math.pow(q, i);
  const G = new Float32Array((steps + 1) * (w + 1));
  for (let i = 0, k = 0; i <= steps; i++) for (let x = 0; x <= w; x++, k++) G[k] = hgt((x0 + x / s) * Z[i] / f, Z[i]);
  const m = [0, 0, 0, 0], N = [0, 0, 0];
  for (let x = 0; x < w; x++) {
    let ymin = h, py = h + 1, has = false, p0 = 0, p1 = 1, p2 = 0, pH = 0, pz = Z[0];
    for (let i = 0; i < steps; i++) {
      const k = i * (w + 1) + x, z = Z[i], Hh = G[k], y = (hz - (Hh - cam) * f / z - top) * s;
      const a = -(G[k + 1] - Hh) / (z / f / s), b = (G[k + w + 1] - Hh) / (Z[i + 1] - z), l = 1 / Math.sqrt(a * a + b * b + 1), n0 = a * l, n2 = b * l;
      if (y < ymin) {
        const from = Math.max(0, Math.ceil(y)), span = py - y;
        for (let yy = from; yy < ymin; yy++) {
          const t = has && span > .01 ? clamp((yy - y) / span) : 0, zz = lerp(z, pz, t), HH = lerp(Hh, pH, t);
          N[0] = has ? lerp(n0, p0, t) : n0; N[1] = has ? lerp(l, p1, t) : l; N[2] = has ? lerp(n2, p2, t) : n2;
          mat((x0 + x / s) * zz / f, zz, HH, N, m);
          buf.set(yy * w + x, m[0], m[1], m[2], N[0], N[1], N[2], dep(zz), clamp(HH / hmax) * 255, clamp(m[3]) * 255);
        }
        // the skyline: the top pixel covers part of the sky, so a ridge has no jagged steps
        if (from > 0 && from < ymin && y > 0) { const i0 = from * w + x, i1 = i0 - w, al = from - y; if (al > .05) { for (let g = 0; g < 3; g++) buf.c[i1 * 4 + g] = buf.c[i0 * 4 + g]; buf.c[i1 * 4 + 3] = al * 255; for (const A of [buf.nx, buf.ny, buf.nz, buf.dep, buf.el, buf.sn]) A[i1] = A[i0]; } }
        ymin = Math.min(ymin, from);
      }
      py = y; has = true; p0 = n0; p1 = l; p2 = n2; pH = Hh; pz = z;
    }
  }
  buf.at = (X, z) => ({ x: MID + X * f / z, y: hz - (hgt(X, z) - cam) * f / z, k: f / z });
  return buf;
}

/** a conifer stamped into the buffer: x, y its foot, t its height (units), dep/el like the ground it stands on */
export function stampPine(buf, s, vw, x, y, t, dep, el, seed, col = [44, 70, 48]) {
  const px = (x - MID + vw / 2) * s, py = y * s - buf.top, ht = t * s, hw = ht * (.17 + rnd(seed, 1) * .06), { w, h } = buf, tiers = 5 + Math.round(clamp(ht / 12) * 5), br = .8 + rnd(seed, 2) * .45, lean = (rnd(seed, 3) - .5) * .05 * ht;
  for (let yy = Math.max(0, Math.floor(py - ht)); yy < Math.min(h, py); yy++) {
    const v = (yy + .5 - (py - ht)) / ht, tp = Math.max(0, v) * tiers % 1, trunk = v > .93, c = px + lean * (1 - v);
    const half = trunk ? hw * .12 : hw * Math.pow(clamp(v / .93), .85) * (.62 + .38 * tp) * (.8 + .4 * noise(yy * .9 + seed * 7, seed));
    for (let xx = Math.max(0, Math.floor(c - half)); xx <= Math.min(w - 1, c + half); xx++) {
      const u = (xx + .5 - c) / Math.max(half, .5), cov = clamp((1 - Math.abs(u)) * half + .5); if (cov < .35) continue;
      const k = trunk ? .7 : br * (1.12 - .5 * tp) * (.82 + .36 * noise(xx * .8 + seed, yy * .8));
      buf.set(yy * w + xx, col[0] * k, col[1] * k, col[2] * k, u * .75, .5 - .25 * tp, .45, dep, el, trunk ? 0 : (1 - tp) * 235 - 20 + 70 * noise(xx * .5, yy * .5 + seed));
    }
  }
}
const css3 = c => `rgb(${c.map(v => Math.round(v)).join(",")})`;
/** a round broadleaf tree or bush */
export function stampLeaf(buf, s, vw, x, y, t, dep, el, seed, col) {
  const px = (x - MID + vw / 2) * s, py = y * s - buf.top, R = t * s * .42, cy = py - t * s * .6, { w, h } = buf;
  for (let yy = Math.max(0, Math.floor(cy - R * 1.25)); yy < Math.min(h, py); yy++) for (let xx = Math.max(0, Math.floor(px - R * 1.2)); xx <= Math.min(w - 1, px + R * 1.2); xx++) {
    const u = (xx - px) / R, v = (yy - cy) / R, d = Math.sqrt(u * u + v * v * .9) + (noise(xx * 5 / R + seed * 3, yy * 5 / R) - .5) * .55;
    if (d < 1) { const lump = noise(xx * 7 / R + seed, yy * 7 / R + 9), k = .72 + lump * .55; buf.set(yy * w + xx, col[0] * k, col[1] * k, col[2] * k, clamp(u * .7 + (lump - .5) * .6, -1, 1), clamp(-v * .7 + .1, -1, 1), .5, dep, el, clamp(.75 - v * .5 + lump * .2) * 225); }
    else if (Math.abs(u) < .08 && v > .5) buf.set(yy * w + xx, 70, 56, 44, clamp(u * 4, -1, 1), .1, .6, dep, el, 0);
  }
}
/** something drawn with canvas strokes, laid over the buffer: draw(ctx) in units. It faces the way n says */
export function overlay(buf, s, vw, draw, { dep = 0, el = 10, sn = 120, n = [0, .6, .6] } = {}) {
  const k = canvas(buf.w, buf.h), c = k.getContext("2d", { willReadFrequently: true }); c.setTransform(s, 0, 0, s, (vw / 2 - MID) * s, -buf.top); draw(c);
  const d = c.getImageData(0, 0, buf.w, buf.h).data, o = buf.c;
  for (let i = 0, j = 0; i < buf.w * buf.h; i++, j += 4) {
    const a = d[j + 3] / 255; if (a < .04) continue;
    const had = o[j + 3] > 0; for (let g = 0; g < 3; g++) o[j + g] = had ? o[j + g] + (d[j + g] - o[j + g]) * a : d[j + g];
    o[j + 3] = Math.max(o[j + 3], a * 255); if (a < .5 && had) continue;
    buf.nx[i] = n[0] * 127; buf.ny[i] = n[1] * 127; buf.nz[i] = n[2] * 127; buf.dep[i] = dep; buf.el[i] = el; buf.sn[i] = sn; if (buf.em) buf.em[i] = 0;
  }
}

/** a pine as a plain shape, in one path: three tiers */
export function pine(g, x, y, t, k = 1) { const w = t * .19 * k; for (const [b, h, q] of [[.06, .46, 1], [.28, .44, .78], [.5, .5, .54]]) { g.moveTo(x - w * q, y - t * b); g.lineTo(x, y - t * (b + h)); g.lineTo(x + w * q, y - t * b); g.closePath(); } g.rect(x - t * .014, y - t * .08, t * .028, t * .1); }
/* behind a page the cards cover the foreground, so there the animals walk further back, on a way of their own:
 * out.way { x0, x1 (from – to), y(x) the line of their feet, k their size there, haze, on: the layer they walk on },
 * out.front: what of the far layer stands between them and us, as a mask */
/** the part of the far layer that draw(g) paints, in the scene's units */
export function cover(vw, s, y0, y1, draw) { const c = canvas(vw * s, (y1 - y0) * s), g = c.getContext("2d"); g.setTransform(s, 0, 0, s, (vw / 2 - MID) * s, -y0 * s); g.fillStyle = "#000"; draw(g); return { c, top: Math.round(y0 * s) }; }   // literal: mask
/** a way along the top of the dunes, from edge to edge (on a very wide screen a part of it): top(x) is the skyline, worn a little smoother */
export function ridge(vw, top, o) {
  const w = Math.min(vw / 2 + 60, 960), x0 = MID - w, n = Math.ceil(w * 2 / 8) + 12, T = [...Array(n)].map((_, i) => top(x0 - 40 + i * 8)), Y = T.map((_, i) => { let a = 0, q = 0; for (let j = -3; j <= 3; j++) { const v = T[i + j]; if (v !== undefined) { a += v; q++; } } return a / q; });
  return { x0, x1: MID + w, fade: w < vw / 2, y: x => { const u = clamp((x - x0 + 40) / 8, 0, n - 1.01), i = Math.floor(u); return lerp(Y[i], Y[i + 1], u - i) + 1.5; }, ...o };
}
/** an open bank on the far shore of the lake, framed by pines: its middle, half its width, its line and the pines [x, t] */
export function bank(vw) {
  const x = MID - Math.min(170, vw * .16), w = Math.min(165, vw * .27), pines = [-1, 1].flatMap(d => [[-9, 34], [3, 50], [15, 41], [27, 47], [40, 36]].map(([o, t], i) => [x + d * (w + o), t + (d > 0 ? i % 3 * 3 : 0)]));
  const line = X => 602 - 12 * Math.sqrt(Math.max(0, 1 - ((X - x) / (w + 46)) ** 2)) * (.8 + .4 * noise(X / 60, 7));
  return { x, w, line, pines, way: { x0: x - w - 22, x1: x + w + 22, y: X => 594.5 + 6.5 * smooth(1.05, .25, Math.abs(X - x) / w) + 1.2 * Math.sin(X / 23), k: .225, haze: .08, on: "far" },
    front: s => cover(vw, s, 530, 604, g => { g.beginPath(); for (const [px, t] of pines) pine(g, px, 602, t, 1.1); g.rect(x - vw, 530, vw - w - 12, 80); g.rect(x + w + 12, 530, vw, 80); g.fill(); }) };
}
/** a big conifer for the foreground, branch by branch, as a small buffer of its own (it moves in the wind) */
export function bigPine(s, t, seed) {
  const W = t * .62, buf = new Buf(Math.ceil(W * s), Math.ceil(t * s)); let n = 1; const R = (a, b) => a + rnd(seed, n++) * (b - a);
  overlay(buf, s, W, c => {
    c.translate(MID, 0); c.lineCap = "round";
    c.fillStyle = "rgb(74,58,44)"; c.beginPath(); c.moveTo(-t * .016, t); c.lineTo(-1, t * .05); c.lineTo(1, t * .05); c.lineTo(t * .016, t); c.fill();   // literal: drawn scene
    for (let y = t * .03; y < t * .94; y += t * (.011 + y / t * .011)) {
      const v = y / t, len = W * .47 * Math.pow(v, .8) * R(.72, 1.04);
      for (const side of [-1, 1]) for (let q = 0; q < 2; q++) {
        const L = len * (q ? R(.3, .7) : 1), drop = L * R(.16, .34), g = R(.7, 1.3) * (q ? .8 : 1);
        c.strokeStyle = `rgb(${40 * g},${68 * g},${46 * g})`; c.lineWidth = Math.max(.6, t * .0055);   // literal: drawn scene
        c.beginPath(); c.moveTo(0, y); c.quadraticCurveTo(side * L * .5, y + drop * .25, side * L, y + drop); c.stroke();
        c.lineWidth = Math.max(.5, t * .0042); c.beginPath();
        for (let k = .12; k < 1; k += .075) { const bx = side * L * k, by = y + drop * (k * k * .75 + k * .25), l = t * .022 * R(.6, 1.35) * (1.15 - k * .5); c.moveTo(bx, by); c.lineTo(bx + side * l * .55, by + l); c.moveTo(bx, by); c.lineTo(bx + side * l * .9, by + l * .25); }
        c.stroke();
      }
    }
  }, { n: [0, .45, .5], sn: 190 });
  // the left half faces left and the right half right; snow stays on top of the branches
  for (let i = 0; i < buf.w * buf.h; i++) if (buf.c[i * 4 + 3]) { const u = (i % buf.w / buf.w - .5) * 2; buf.nx[i] = clamp(u * 1.5, -1, 1) * 90; const above = i >= buf.w * 2 ? buf.c[(i - buf.w * 2) * 4 + 3] : 0; buf.sn[i] = above < 90 ? 225 : 24 + 40 * rnd(i); }
  return Object.assign(buf, { W, t });
}

/* ---------- the scenes ---------- */
const DEP = (a, b, p = 1) => z => clamp((z - a) / (b - a)) ** p * 255;
/** the year's colours: grass and broadleaf trees. season: 0 winter, 1 spring, 2 summer, 3 autumn */
const GRASS = [[116, 110, 76], [92, 116, 60], [98, 114, 62], [128, 114, 66]], LEAF = [[104, 92, 74], [104, 140, 62], [72, 108, 52], [160, 108, 50]];
/** a broadleaf tree's own colour: in autumn from still green to gold and rust */
const leafOf = (season, i) => mix(LEAF[season], season === 3 ? [112, 116, 58] : [92, 116, 60], rnd(i, 16) * .8).map(v => v * (.78 + rnd(i, 6) * .36));

const peak = (x, z, p) => { const dx = (x - p[0]) / p[2], dz = (z - p[1]) / (p[4] || p[2]), d = Math.max(0, 1.1 - Math.sqrt(dx * dx + dz * dz + .01)); return p[3] * d * (.72 + .28 * d); };
/** a mountain range. peaks: [x, z, half width, height, half depth], base(x, z): the land they stand on */
function range(peaks, scale, base, seed) {
  return (x, z) => {
    const wx = x + (noise(x / 900 + seed, z / 900) - .5) * 700, wz = z + (noise(x / 900 + 40, z / 900 + seed) - .5) * 700;
    let e = 0; for (const p of peaks) { const v = peak(wx, wz, p); if (v > e) e = v; }
    const t = eroded(wx / scale + seed, wz / scale + seed, 6), rd = v => 1 - Math.sqrt((v * 2 - 1) ** 2 + .025), r = rd(noise(wx / 1150 + seed, wz / 1150)), r2 = rd(noise(wx / 470, wz / 470 + seed));   // r: long spurs that run down from the top
    return base(x, z) + e * (.46 + .33 * t + .24 * r * r + .085 * r2) + t * 130 * clamp(e / 500 + .25);
  };
}
/** what a mountain is made of. line: the snow line, tree: the tree line */
function rock(season, line, tree) {
  const grass = GRASS[season];
  return (x, z, h, n, o) => {
    const p = z / 900, v = noise(x / 110, z / 130), q = noise(x / (4 * p) + 9, (h + z * .2) / (3.2 * p)), f = noise(x / 260, z / 260 + 5), up = n[1];
    const k = .7 + q * .2 + v * .34; let r = 128 * k, g = 122 * k, b = 118 * k;   // rock, in bands
    const gr = smooth(.5, .74, up + (v - .5) * .2) * (1 - smooth(tree * .95, tree * 1.5, h + (f - .5) * 260)); r = lerp(r, grass[0] * k, gr); g = lerp(g, grass[1] * k, gr); b = lerp(b, grass[2] * k, gr);
    const fo = (1 - smooth(tree * .72, tree * 1.04, h + (f - .5) * 420 + (v - .5) * 160)) * smooth(.3, .5, up + .12);   // forest
    if (fo > 0) { const w = .5 + noise(x / (3.4 * p) + z / 90, h / (3 * p) + z / 40) * .5 + noise(x / (13 * p), (h + z * .3) / (10 * p)) * .35; r = lerp(r, 46 * w, fo); g = lerp(g, 72 * w, fo); b = lerp(b, 50 * w, fo); }
    // snow: above a ragged line, on what is not too steep; the higher, the steeper it still holds
    const sl = smooth(-130, 170, h - line - (f - .5) * 420 - (v - .5) * 200) * smooth(.3, .5, up + (q - .5) * .07 + (v - .5) * .12 + clamp((h - line) / 2600) * .22);
    if (sl > 0) { const w = .93 + q * .1; r = lerp(r, 240 * w, sl); g = lerp(g, 245 * w, sl); b = lerp(b, 253 * w, sl); }
    o[0] = r; o[1] = g; o[2] = b; o[3] = smooth(.3, .72, up) * (.72 + v * .4) + .1;
  };
}
/** grass and flowers near us */
function meadow(c, vw, season, yAt, seed, { y0, y1, n = 5200 }) {
  const x0 = MID - vw / 2, g = GRASS[season], FL = ["rgb(244,242,232)", "rgb(240,208,84)", "rgb(190,130,200)", "rgb(226,104,92)"]; c.lineCap = "round";   // literal: drawn scene
  const list = [...Array(Math.round(n * vw / 1600))].map((_, i) => ({ x: x0 + rnd(i, seed) * vw, d: rnd(i, seed + 1) ** .7, i })).sort((a, b) => a.d - b.d);
  for (const { x, d, i } of list) {
    const y = yAt(x, d); if (y < y0 || y > y1 + 30) continue;
    const l = (2.5 + d * 13) * (.5 + rnd(i, seed + 2) * .9) * (.6 + noise(x / 70, d * 6) * .9), k = .72 + rnd(i, seed + 3) * .5; c.strokeStyle = `rgb(${g[0] * k},${g[1] * k},${g[2] * k})`; c.lineWidth = .6 + d * .8; c.beginPath();   // literal: drawn scene
    for (let b = -1; b <= 1; b++) { c.moveTo(x + b * 1.6, y); c.quadraticCurveTo(x + b * 2.4, y - l * .6, x + b * l * .34 + (rnd(i, b + 9) - .5) * l * .5, y - l); } c.stroke();
    if ((season === 1 || season === 2) && noise(x / 120, d * 5 + seed) > .56 && rnd(i, 77) < .16) { c.fillStyle = FL[Math.floor(rnd(i, 78) * 4)]; c.beginPath(); c.arc(x, y - l * .95, .8 + d * 1.7, 0, 7); c.fill(); }
  }
}
/** the big trees at the edges of the picture: x from the left or right edge, so they frame any screen */
export const edge = (x, vw) => { const k = Math.min(1, vw / 1600); return x < 800 ? MID - vw / 2 + x * k : MID + vw / 2 - (1600 - x) * k; };
/** where the near shore of the lake starts, for u = -1 (left edge) … 1 */
export const shoreY = u => 842 - 74 * Math.abs(u) ** 2.2 - 10 * Math.sin(u * 4 + 1) + 9 * Math.sin(u * 9);

/** per scene the steps that make it, one at a time, so a slow tablet stays responsive: each adds a layer to out */
export const BAKE = {
  mountains: (vw, s, season) => {
    const line = [1080, 1380, 1780, 1500][season], hz = 560, g = GRASS[season];
    const peaks = [[-5200, 12600, 3300, 2600], [-2500, 11800, 2900, 3050], [900, 12400, 3000, 2750], [3900, 11600, 3000, 3300], [7000, 12600, 3200, 2500], [-8600, 13000, 3500, 2500], [10500, 13000, 3600, 2700], [-900, 9000, 2000, 1350, 1500], [5600, 8800, 2100, 1450, 1500], [-4700, 8700, 2100, 1400, 1500]];
    const open = (x, z) => fbm(x / 900 + 7, z / 700, 3) - .1 * (1 - smooth(1500, 3000, z));   // where no trees stand: the forest has a clearing
    const hill = (x, z) => 40 + 1150 * smooth(1700, 7200, z) * Math.max(0, fbm(x / 1900 + 4, z / 1900, 4) - .2) + 210 * smooth(1500, 2600, z) * (noise(x / 640 + 2, z / 640 + 5) - .25) + 20 * fbm(x / 160, z / 160, 3), hgt = range(peaks, 2300, hill, 3.3);
    return [
      out => { out.far = relief({ vw, s, top: 210, hz, cam: 190, f: 900, z0: 1300, z1: 14600, steps: 560, hgt, dep: DEP(1200, 17500, 1.15), hmax: 3300,
        mat: ((land, o) => (x, z, h, n, m) => { land(x, z, h, n, m); const k = z < 2900 ? smooth(.475, .425, open(x, z)) * (1 - smooth(2200, 2800, z)) : 0; if (k > 0) { const v = fbm(x / 70, z / 110, 3), q = .8 + v * .42; for (let i = 0; i < 3; i++) m[i] = lerp(m[i], (g[i] * 1.04 + [10, 8, 2][i]) * q, k); m[3] = lerp(m[3], .74 + v * .3, k); } })(rock(season, line, 1050)) }); },
      out => {   // the forest: single trees where they are big enough to see
        const list = [];
        for (let i = 0; i < 9000 * vw / 1600; i++) { const z = 1450 * (4.6 ** (rnd(i, 1) ** .8)), X = (rnd(i, 2) - .5) * vw * z / 900, f = open(X, z); if (f >= .46 + (rnd(i, 4) - .5) * .13) list.push([X, z, i]); }
        for (const [X, z, i] of list.sort((a, c) => c[1] - a[1])) { const hh = hgt(X, z); if (hh > 1000 + rnd(i, 7) * 160) continue; const k = 900 / z, d = clamp((z - 1200) / 16300) ** 1.15 * 255, y = hz - (hh - 190) * k + 1, el = clamp(hh / 3300) * 255; if (season !== 0 && rnd(i, 8) < .13) stampLeaf(out.far, s, vw, MID + X * k, y, (44 + rnd(i, 5) * 46) * k, d, el, i, leafOf(season, i)); else stampPine(out.far, s, vw, MID + X * k, y, (58 + rnd(i, 5) ** 2 * 92) * k, d, el, i); }
      },
      out => {   // the way of the animals behind a page: out of the trees, down through the clearing, and back into them
        const b = out.far, x0 = 575, x1 = 1235, Z = x => 2480 - 640 * Math.sin(Math.PI * clamp((x - x0) / (x1 - x0))) ** .8 + 60 * Math.sin(x / 61), dep = DEP(1200, 17500, 1.15), Y = [];
        for (let x = x0 - 40; x <= x1 + 40; x += 4) { const z = Z(x); Y.push(b.at((x - MID) * z / 900, z).y); }
        const line = x => { const u = clamp((x - x0 + 40) / 4, 0, Y.length - 1.01), i = Math.floor(u); return lerp(Y[i], Y[i + 1], u - i); };
        out.way = { x0, x1, y: line, k: .29, haze: .06, on: "far" };
        const t = Math.round(500 * s), c = canvas(b.w, 150 * s), g = c.getContext("2d"), im = g.createImageData(c.width, c.height);
        for (let X = 0; X < c.width; X++) { const d = Math.floor(dep(Z(MID - vw / 2 + X / s))); for (let y = 0; y < c.height; y++) { const i = (y + t - b.top) * b.w + X; if (i >= 0 && b.c[i * 4 + 3] && b.dep[i] < d) im.data[(y * c.width + X) * 4 + 3] = b.c[i * 4 + 3]; } }
        g.putImageData(im, 0, 0); out.front = { c, top: t };
      },
      out => {   // the meadow we stand on
        const b = out.near = relief({ vw, s, top: 600, hz, cam: 150, f: 900, z0: 270, z1: 1500, steps: 200, dep: DEP(300, 15000), hmax: 3300,
          hgt: (x, z) => 46 * fbm(x / 420 + 2, z / 420 + 8, 4) + 30 * smooth(300, 1150, z) * noise(x / 500 + 3, 2) - 14,
          mat: (x, z, h, n, m) => { const v = fbm(x / 60, z / 60, 3), q = noise(x / 5, z / 9), k = .7 + v * .42 + q * .16; m[0] = g[0] * k; m[1] = g[1] * k; m[2] = g[2] * k; m[3] = .74 + v * .3; } });
        out.ground = (x, z) => b.at((x - MID) * z / 900, z);
        overlay(b, s, vw, c => meadow(c, vw, season, (x, d) => out.ground(x, lerp(1400, 350, d)).y, 31, { y0: 620, y1: 900 }), { el: 4, sn: 104 });
      },
      out => { out.trees = [[52, 1.5, 480], [0, 1.15, 560], [128, 1.2, 620], [205, .8, 700], [1400, .85, 720], [1468, 1.25, 600], [1545, 1.65, 470], [1610, 1.2, 560]].map(([x, k, z], i) => { const X = edge(x, vw); return { x: X, y: out.ground(X, z).y + 3, buf: bigPine(s, 148 * k, 11 + i) }; }); },
    ];
  },
  lake: (vw, s, season) => {
    const line = [1000, 1320, 1700, 1420][season], hz = 596;
    const peaks = [[-3600, 12500, 3200, 2500], [-400, 12800, 2800, 2150], [2600, 12000, 3100, 2950], [6200, 12600, 3300, 2300], [-7300, 12800, 3500, 2700], [9600, 12600, 3400, 2600], [-5200, 8200, 2500, 1150, 1500], [4700, 8000, 2500, 1200, 1500], [900, 8600, 1900, 700, 1300]];
    const hill = (x, z) => -20 + 260 * smooth(3600, 5200, z) * fbm(x / 1300 + 9, z / 1300, 4);
    return [
      out => { out.water = 603; out.far = relief({ vw, s, top: 230, hz, cam: 24, f: 900, z0: 3300, z1: 14600, steps: 560, hgt: range(peaks, 2200, hill, 8.7), mat: rock(season, line, 900), dep: DEP(1500, 17500, 1.1), hmax: 3100 }); },
      out => {   // the far shore: pines and broadleaf trees down to the water, and a cabin
        const b = out.far, n = Math.round(720 * vw / 1600), cx = MID + Math.min(285, vw * .3), bk = bank(vw);
        for (let i = 0; i < n; i++) {
          const d = i / n, x = MID + (rnd(i, 1) - .5) * vw, f = fbm(x / 170 + 3, 4, 3), t = (13 + 25 * f * (.55 + rnd(i, 2) * .7)) * (.82 + d * .35), y = 589 + d * 14; if (Math.abs(x - cx) < 24 && d > .45 || Math.abs(x - bk.x) < bk.w - 4 + 10 * rnd(i, 9) && d > .12) continue;
          if (rnd(i, 3) < .26 + (f - .5)) stampLeaf(b, s, vw, x, y, t * .8, 48, 8, i, leafOf(season, i)); else stampPine(b, s, vw, x, y, t, 50, 8, i);
        }
        const gr = GRASS[season]; overlay(b, s, vw, c => {   // an open, grassy bank between the trees
          for (let X = bk.x - bk.w - 46; X < bk.x + bk.w + 46; X += 1.5) { const y = bk.line(X); for (let Y = y; Y < 603; Y += 1.5) { const k = .78 + .34 * noise(X / 7, Y / 2.2) + .14 * smooth(602, 592, Y); c.fillStyle = css3(gr.map((v, i) => (v * 1.05 + [8, 8, 2][i]) * k)); c.fillRect(X, Y, 1.8, 1.8); } }
        }, { dep: 46, el: 5, sn: 190, n: [0, .85, .5] });
        bk.pines.forEach(([px, t], i) => stampPine(b, s, vw, px, 602, t, 46, 8, i + 900)); out.way = bk.way; out.front = bk.front(s);
        overlay(b, s, vw, c => { c.fillStyle = "rgb(98,84,66)"; for (let x = MID - vw / 2; x < MID + vw / 2; x += 7) c.fillRect(x, 600.5 + noise(x / 30, 1) * 1.8, 8, 4); }, { dep: 40, el: 5, sn: 150 });   // literal: drawn scene
        const x = cx - 14; out.cabin = { x, y: 587 };
        overlay(b, s, vw, c => { c.fillStyle = "rgb(112,78,52)"; c.fillRect(x, 587, 28, 15); c.fillStyle = "rgb(84,58,40)"; for (let y = 589; y < 602; y += 3) c.fillRect(x, y, 28, .8); c.fillStyle = "rgb(96,90,84)"; c.fillRect(x + 20, 572, 4, 9); }, { dep: 34, el: 6, sn: 0, n: [0, .1, .9] });   // literal: drawn scene
        overlay(b, s, vw, c => { c.fillStyle = "rgb(86,70,60)"; c.beginPath(); c.moveTo(x - 4, 588); c.lineTo(x + 14, 575); c.lineTo(x + 32, 588); c.fill(); }, { dep: 34, el: 6, sn: 250, n: [0, .75, .5] });   // literal: drawn scene
      },
      out => {   // our own shore
        const g = GRASS[season], U = x => (x - MID) / (vw / 2), shore = out.shore = x => shoreY(U(x));
        const b = out.near = new Buf(Math.round(vw * s), Math.round((H - 720) * s), Math.round(720 * s));
        for (let yy = 0; yy < b.h; yy++) for (let xx = 0; xx < b.w; xx++) {
          const x = MID - vw / 2 + xx / s, y = 720 + yy / s, edgeY = shore(x) + (noise(x / 22, 3) - .5) * 5, d = y - edgeY; if (d < 0) continue;
          const p = 60 / (y - 660), v = fbm(x * p / 22, 900 * p / 12, 3), q = noise(x * p, y * 1.4), k = .64 + v * .46 + q * .18, sand = 1 - smooth(3, 15, d + (v - .5) * 12);
          b.set(yy * b.w + xx, lerp(g[0], 136, sand) * k, lerp(g[1], 120, sand) * k, lerp(g[2], 94, sand) * k, (noise(x / 60, y / 14) - .5) * .7, .86, .35 + (v - .5) * .6, 4, 5, (.74 + v * .3) * (1 - sand) * 255);
        }
        overlay(b, s, vw, c => meadow(c, vw, season, (x, d) => shore(x) + 8 + d * 170, 57, { y0: 720, y1: 900, n: 3400 }), { el: 4, sn: 104 });
      },
      out => { out.trees = [[30, 1.7, 26], [112, 1.2, 14], [-30, 1.35, 10], [178, .82, 8], [1452, 1, 10], [1520, 1.55, 24], [1598, 1.9, 34], [1398, .7, 6]].map(([x, q, dy], i) => { const X = edge(x, vw); return { x: X, y: out.shore(X) + dy, buf: bigPine(s, 150 * q, 41 + i) }; }); },
    ];
  },
  dunes: (vw, s) => {
    const hz = 545, crest = (x, z, w, l, seed) => {   // a row of dunes: a long slope up with the wind, a sharp edge, a short steep slip
      const u = z / l + x / w + 1.5 * noise(x / (w * .8) + seed, z / (l * 2.2)) + .35 * noise(x / 420 + seed, z / 420), f = u - Math.floor(u), n = Math.floor(u), a = .45 + .75 * noise(x / (w * .55) + seed * 3, n * 3.7);
      return (f < .7 ? smooth(0, 1, f / .7) ** 1.15 : 1 - smooth(0, 1, (f - .7) / .3)) * a; };
    const far = (x, z) => 330 * crest(x, z, 5200, 2300, 5) * smooth(1300, 3200, z) + 130 * crest(x, z, 2100, 900, 2) + 3 * noise(x / 60, z / 60);
    const near = (x, z) => 92 * crest(x + 900, z, 1150, 560, 8) + 1.5 * Math.sin(z * .2 + x * .06 + 6 * noise(x / 70, z / 70)) * (.4 + noise(x / 190, z / 190)) * clamp(620 / z) - 16;   // with the small ripples of the wind
    const sand = (c, k2) => (x, z, h, n, m) => { const v = noise(x / 170, z / 170), q = noise(x / 3, z / 3), k = .9 + v * .12 + (q - .5) * .05; m[0] = c[0] * k; m[1] = c[1] * k; m[2] = c[2] * k; m[3] = (.6 + v * .5) * smooth(.75, .95, n[1]) * k2; };
    return [
      out => {   // far away, table mountains in the haze
        const M = [[-5200, 1500, 640], [-2900, 620, 820], [5200, 1900, 560], [7600, 700, 860], [900, 500, 420], [-8800, 1900, 640], [11000, 2000, 700]], base = sand([222, 170, 112], 1);
        const mesa = (x, z) => { let e = 0; for (const [px, w, t] of M) e = Math.max(e, t * smooth(w * 1.28, w * .86, Math.abs(x - px + (noise(z / 300, x / 500) - .5) * 260))); return e * smooth(12600, 13100, z); };
        out.far = relief({ vw, s, top: 330, hz, cam: 260, f: 900, z0: 900, z1: 15500, steps: 320, hgt: (x, z) => far(x, z) + (z > 12000 ? mesa(x, z) : 0), hmax: 1000, dep: DEP(800, 17000, .9),
          mat: (x, z, h, n, m) => { base(x, z, h, n, m); if (z > 12500 && h > 300) { const b = .8 + noise(1, h / 26) * .35; m[0] = 172 * b; m[1] = 104 * b; m[2] = 76 * b; } } });
      },
      out => { const b = out.near = relief({ vw, s, top: 590, hz, cam: 165, f: 900, z0: 215, z1: 1700, steps: 340, hgt: near, mat: sand([226, 172, 112], .95), dep: DEP(300, 16000), hmax: 1000 }); out.ground = (x, z) => b.at((x - MID) * z / 900, z);
        out.way = ridge(vw, x => { let y = 900; for (let z = 950; z <= 3000; z += 60) y = Math.min(y, out.far.at((x - MID) * z / 900, z).y); return y; }, { k: .2, haze: .1, on: "far" }); },
      out => {   // an oasis: palms and some green; at night a tent with a fire
        const X = MID + Math.min(435, vw * .27), z = 900, y = out.ground(X, z).y; out.oasis = { x: X, y };
        overlay(out.near, s, vw, c => { for (let i = 0; i < 90; i++) { const x = X + (rnd(i, 5) - .5) * 170, l = 5 + rnd(i, 6) * 11, k = .7 + rnd(i, 7) * .5, yy = out.ground(x, z - 20).y + 2; c.strokeStyle = `rgb(${98 * k},${116 * k},${58 * k})`; c.lineWidth = 1; c.beginPath(); for (let b = -2; b <= 2; b++) { c.moveTo(x, yy); c.quadraticCurveTo(x + b * 2, yy - l * .7, x + b * l * .32, yy - l); } c.stroke(); } }, { el: 20, sn: 90 });   // literal: drawn scene
        out.palms = [[-52, 1.02, 0], [-20, 1.32, 1], [22, .9, 2], [66, 1.12, 3]].map(([dx, k, i]) => ({ x: X + dx, y: out.ground(X + dx, z).y + 2, k, i }));
      },
    ];
  },
  city: (vw, s) => {
    const base = 640, x0 = MID - vw / 2, W = Math.round(vw * s), WALL = [[92, 104, 122], [120, 116, 112], [74, 86, 104], [134, 118, 104], [104, 112, 120]];
    const row = (out, { seed, lo, hi, w0, w1, dep, gap, tall }) => {
      const top = 180, b = out.far || (out.far = new Buf(W, Math.round((base + 8 - top) * s), Math.round(top * s))); b.em ||= new Uint8Array(b.w * b.h); const tips = out.tips || (out.tips = []);
      const tower = (x, w, t, i) => {
        const R = k => rnd(i + seed * 100, k), wall = WALL[Math.floor(R(1) * 5)], glass = R(2) < .5, side = w * (.18 + R(3) * .1), left = R(4) < .5, cw = glass ? 5.4 : 7, ch = glass ? 7 : 9.5;
        const steps = t > 190 && R(5) < .6 ? [[1, 0], [.74, t * .72], [.46, t * .9]] : t > 140 && R(5) < .4 ? [[1, 0], [.66, t * .86]] : [[1, 0]], cx = x + w / 2, a = Math.max(0, Math.floor((x - x0) * s)), z = Math.min(W, Math.ceil((x + w - x0) * s));
        for (let yy = Math.max(0, Math.round((base - t) * s) - b.top); yy < b.h; yy++) {
          const up = base - (yy + b.top) / s; let q = 0; while (q < steps.length - 1 && up >= steps[q + 1][1]) q++;
          const st = steps[q][0], wd = w * st, roof = up > (steps[q + 1]?.[1] ?? t) - 2.2;
          for (let xx = a; xx < z; xx++) {
            const ux = x0 + (xx + .5) / s; if (Math.abs(ux - cx) > wd / 2) continue;
            const u = ux - (cx - wd / 2), sd = left ? u < side * st : u > wd - side * st, cu = Math.floor(u / cw), cv = Math.floor(up / ch), fu = u / cw - cu, fv = up / ch - cv;
            const pane = !roof && up < t - 5 && up > 6 && (glass ? fu > .1 && fv > .16 : fu > .26 && fu < .8 && fv > .3 && fv < .82), k = (sd ? .78 : 1) * (.94 + noise(ux / 9, up / 30) * .12), i2 = yy * b.w + xx;
            const refl = glass ? .72 + .5 * smooth(0, 1, up / t) + (noise(ux / 26 + i, up / 38) - .5) * .4 : .5;
            b.set(i2, (pane ? 72 * refl : wall[0]) * k, (pane ? 96 * refl : wall[1]) * k, (pane ? 122 * refl : wall[2]) * k, sd ? (left ? -.85 : .85) : left ? .12 : -.12, roof ? .8 : .12, sd ? .4 : .9, dep, clamp(up / 420) * 255, roof ? 240 : 0);
            if (pane) b.em[i2] = 2 + Math.floor(rnd(cu * 131 + cv + i * 977, seed) ** .8 * 252);
          }
        }
        if (t > 205 || R(6) < .25) {   // a mast; the tall ones get a red light on top
          const ry = base - t, m = t > 205 ? 34 + R(7) * 30 : 10;
          for (let yy = Math.round((ry - m) * s) - b.top; yy < ry * s - b.top; yy++) for (let xx = Math.round((cx - .9 - x0) * s); xx < (cx + .9 - x0) * s; xx++) if (yy >= 0 && xx >= 0 && xx < W) b.set(yy * b.w + xx, 96, 100, 110, 0, .2, .9, dep, 250, 0);
          if (t > 205) tips.push({ x: cx, y: ry - m - 2, i: tips.length });
        }
      };
      for (let x = x0 - 20; x < x0 + vw + 10;) { const n = Math.round(x / 30), w = lerp(w0, w1, rnd(n, seed + 1)), mid = Math.exp(-(((x - 900) / 420) ** 2)); tower(x, w, lerp(lo, hi, rnd(n, seed + 2) ** 1.5) * (tall ? .62 + .62 * mid : .9), n); x += w + gap * rnd(n, seed + 3) - 1; }
    };
    return [
      out => { out.water = 648; row(out, { seed: 4, lo: 90, hi: 250, w0: 34, w1: 70, dep: 150, gap: 5, tall: true }); row(out, { seed: 9, lo: 90, hi: 395, w0: 42, w1: 84, dep: 84, gap: 26, tall: true }); },
      out => { row(out, { seed: 17, lo: 46, hi: 150, w0: 44, w1: 92, dep: 38, gap: 16 }); },
      out => {   // the far bank: a wall with trees
        for (let i = 0, n = Math.round(90 * vw / 1600); i < n; i++) { const x = x0 + rnd(i, 1) * vw; if (noise(x / 90, 2) > .42) stampLeaf(out.far, s, vw, x, 643, 13 + rnd(i, 2) * 11, 30, 5, i, LEAF[2].map(v => v * .85)); }
        overlay(out.far, s, vw, c => { c.fillStyle = "rgb(118,114,110)"; c.fillRect(x0, 641, vw, 7); c.fillStyle = "rgb(84,82,82)"; c.fillRect(x0, 645, vw, 3); }, { dep: 26, el: 2, sn: 60, n: [0, .3, .8] });   // literal: drawn scene
      },
      out => {   // our own side: the quay with a road, lamps and a railing
        const b = out.near = new Buf(W, Math.round((H - 790) * s), Math.round(790 * s));
        overlay(b, s, vw, c => { const q = (col, y, h) => { c.fillStyle = `rgb(${col})`; c.fillRect(x0, y, vw, h); }; q("126,122,116", 806, 9); q("96,94,94", 815, 5); q("62,64,70", 820, 64); q("112,110,108", 884, 16); c.fillStyle = "rgb(196,194,186)"; for (let x = x0 + 10; x < x0 + vw; x += 54) c.fillRect(x, 851, 26, 1.8); }, { el: 2, sn: 130, n: [0, .85, .35] });   // literal: drawn scene
        overlay(b, s, vw, c => { c.strokeStyle = "rgb(58,62,70)"; c.lineWidth = 1.4; c.beginPath(); for (let x = x0; x < x0 + vw; x += 16) { c.moveTo(x, 807); c.lineTo(x, 794); } c.moveTo(x0, 794); c.lineTo(x0 + vw, 794); c.moveTo(x0, 800); c.lineTo(x0 + vw, 800); c.stroke(); }, { el: 2, sn: 40, n: [0, .4, .8] });   // literal: drawn scene
        out.lamps = []; for (let x = MID - Math.ceil(vw / 420) * 210 + 105; x < x0 + vw + 20; x += 210) out.lamps.push(x);
      },
    ];
  },
};

/* ---------- clouds and fog ---------- */
/** a fair-weather cloud: how thick (d) and how lit from above (l) it is, per pixel */
export function cloudShape(i, W = 380, Hh = 160) {
  const n = 26 + (i % 3) * 8, puffs = [...Array(n)].map((_, k) => { const foot = k % 5 < 2, u = foot ? (k + rnd(i, k + 60)) / n : rnd(i, k + 60), bell = Math.sin(clamp(u * 1.04 - .02) * Math.PI) ** .75 * (.55 + .75 * noise(u * 3.4 + i * 5, i)), r = Hh * (.075 + bell * (.07 + rnd(i, k + 20) * .12)); return [W * (.12 + .76 * u), Hh * .78 - r * .55 - (foot ? 0 : bell * rnd(i, k) * Hh * .42), r * (foot ? 1.4 : 1)]; });
  const D = new Float32Array(W * Hh), Z = new Float32Array(W * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const wx = x + (fbm(x / 20 + i * 9, y / 20, 4) - .5) * 25, wy = y + (fbm(x / 20, y / 20 + i * 9, 4) - .5) * 21; let m = 0, z = 0;
    for (const [cx, cy, r] of puffs) { const dx = (wx - cx) / (r * 1.25), dy = (wy - cy) / r, q = 1 - (dx * dx + dy * dy); if (q > 0) { m += q; const h = Math.sqrt(q) * r; if (h > z) z = h; } }
    const f = fbm(x / 13 + i * 13, y / 11 + i * 7, 5); Z[y * W + x] = z + (f - .5) * 6; D[y * W + x] = smooth(.04, .6, m * .95 + (f - .5) * .7) * Math.min(1, m * 5) * (1 - smooth(Hh * .68, Hh * .86, y + (f - .5) * 46));
  }
  const d = new Uint8Array(W * Hh), l = new Uint8Array(W * Hh);
  for (let y = 2; y < Hh - 2; y++) for (let x = 2; x < W - 2; x++) { const k = y * W + x, gx = (Z[k + 2] - Z[k - 2]) / 4, gy = (Z[k + W * 2] - Z[k - W * 2]) / 4, q = 1 / Math.sqrt(gx * gx + gy * gy + 1); d[k] = D[k] * 252; l[k] = clamp(.6 + gy * q * .4 + gx * q * .12 + q * .16 - smooth(.3, .8, y / Hh) * .5 + (1 - D[k]) * .25) * 255; }   // lit from above: the tops of the billows catch it, the flat bottom lies in shade
  return { W, H: Hh, d, l };
}
/** a cloud or layer in the colours of the moment */
export function tintCloud(sh, top, base, c) { const im = c.createImageData(sh.W, sh.H), o = im.data; for (let i = 0, j = 0; i < sh.d.length; i++, j += 4) { const k = sh.l[i] / 255; o[j] = lerp(base[0], top[0], k); o[j + 1] = lerp(base[1], top[1], k); o[j + 2] = lerp(base[2], top[2], k); o[j + 3] = sh.d[i]; } c.putImageData(im, 0, 0); }
/** a layer of cloud or fog that repeats sideways. kind: deck (overcast), veil (high and thin), fog */
export function layerShape(kind, W = 512, Hh = 160) {
  const d = new Uint8Array(W * Hh), l = new Uint8Array(W * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
    const v = y / Hh, e = kind === "deck" ? smooth(0, .12, v) * (1 - smooth(.55, 1, v)) : smooth(0, .5, v) * (1 - smooth(.5, 1, v));
    const f = kind === "veil" ? fbm(x / W * 4, y / 9 + fbm(x / W * 4, y / 40, 2, 4) * 5, 5, 4) : kind === "fog" ? fbm(x / W * 5, y / 60, 4, 5) : fbm(x / W * 6, y / 34, 5, 6);
    const a = kind === "veil" ? smooth(.48, .86, f) : kind === "fog" ? smooth(.16, .7, f) : smooth(.3, .62, f);
    d[y * W + x] = a * e * 255; l[y * W + x] = clamp(kind === "deck" ? 1.35 - f * 1.35 : 1) * 255;
  }
  return { W, H: Hh, d, l };
}
