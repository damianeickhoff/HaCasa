// What the live landscapes are made with: numbers, noise, plain shapes, and the places the animals walk.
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
function fbm(x, y, o, wrap = 256) { let a = 0, b = .5, n = 0; for (let i = 0; i < o; i++) { a += b * noise(x, y + i * 17, wrap); n += b; b *= .5; x *= 2; y *= 2; wrap = Math.min(256, wrap * 2); } return a / n; }

/* ---------- shapes and places ---------- */
/** a pine as a plain shape, in one path: three tiers */
export function pine(g, x, y, t, k = 1) { const w = t * .19 * k; for (const [b, h, q] of [[.06, .46, 1], [.28, .44, .78], [.5, .5, .54]]) { g.moveTo(x - w * q, y - t * b); g.lineTo(x, y - t * (b + h)); g.lineTo(x + w * q, y - t * b); g.closePath(); } g.rect(x - t * .014, y - t * .08, t * .028, t * .1); }
/** the big trees at the edges of the picture: x from the left or right edge, so they frame any screen */
export const edge = (x, vw) => { const k = Math.min(1, vw / 1600); return x < 800 ? MID - vw / 2 + x * k : MID + vw / 2 - (1600 - x) * k; };
/** where the near shore of the lake starts, for u = -1 (left edge) … 1 */
export const shoreY = u => 842 - 74 * Math.abs(u) ** 2.2 - 10 * Math.sin(u * 4 + 1) + 9 * Math.sin(u * 9);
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

/* ---------- fog ---------- */
/** a bank of fog that repeats sideways: how thick it is, per pixel */
export function fogShape(W = 512, Hh = 120) {
  const d = new Uint8Array(W * Hh);
  for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) { const v = y / Hh; d[y * W + x] = smooth(.16, .7, fbm(x / W * 5, y / 60, 4, 5)) * smooth(0, .5, v) * (1 - smooth(.5, 1, v)) * 255; }
  return { W, H: Hh, d };
}
/** the fog in the colour of the moment */
export function tintFog(sh, c, g) { const im = g.createImageData(sh.W, sh.H), o = im.data; for (let i = 0, j = 0; i < sh.d.length; i++, j += 4) { o[j] = c[0]; o[j + 1] = c[1]; o[j + 2] = c[2]; o[j + 3] = sh.d[i]; } g.putImageData(im, 0, 0); }
/** is there frost on things (0 – 1)? w: the weather outside (outside.js); without a temperature only when it snows */
export const freezing = w => /snow/.test(w?.cond || "") ? 1 : w?.temp == null ? 0 : smooth(1.5, -1.5, w.temp);
