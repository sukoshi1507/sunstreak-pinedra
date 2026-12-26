// ---------------------------------------------------------------- core: framebuffer, colour, random
// Two native grids: 320x200 (K = 1, the original) and 640x360 (K = 1.8). Layout is written in 320x200 units and mapped by
// U (lengths, rows), UX (columns, from the centre) and AX (columns anchored to an edge of the wider picture).
let HD = 0, K = 1, W = 320, H = 200, N = W * H, CX = 160;
let fb = new Uint32Array(N);
const U = v => HD ? Math.round(v * K) : v, UX = x => HD ? Math.round(CX + (x - 160) * K) : x, AX = (x, a) => !HD ? x : a === 'l' ? Math.round(x * K) : a === 'r' ? Math.round(W - (320 - x) * K) : UX(x);
const hd = (a, b) => HD ? b : a;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const TAU = Math.PI * 2;
function RNG(seed) { // mulberry32
  let a = seed | 0;
  const r = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (a, b) => a + r() * (b - a); r.int = (a, b) => a + Math.floor(r() * (b - a + 1)); r.pick = l => l[Math.floor(r() * l.length)];
  return r;
}
const fxr = RNG(77);
// Colours are RGB565: every value that reaches the framebuffer passes through q565.
const pack = (r, g, b) => (0xff000000 | b << 16 | g << 8 | r) >>> 0;
const q565 = c => (c & 0xfff8fcf8) >>> 0;
const hexc = {};
function hex(s) { let c = hexc[s]; if (!c) { const n = parseInt(s.slice(1), 16); c = hexc[s] = [n >> 16, n >> 8 & 255, n & 255]; } return c; }
const mix3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const p3 = a => pack(clamp(a[0], 0, 255) | 0, clamp(a[1], 0, 255) | 0, clamp(a[2], 0, 255) | 0);
const ink = s => p3(hex(s));
function mixc(a, b, t) { // t 0..256
  t |= 0; const u = 256 - t;
  return (0xff000000 | (((a & 0xff00ff) * u + (b & 0xff00ff) * t) / 256 & 0xff00ff) | (((a >>> 8 & 255) * u + (b >>> 8 & 255) * t) & 0xff00)) >>> 0;
}
// n-step ramp through a list of [r,g,b]
function ramp3(stops, n) {
  const o = []; for (let i = 0; i < n; i++) { const f = n < 2 ? 0 : i / (n - 1) * (stops.length - 1), k = Math.min(stops.length - 2, f | 0); o.push(stops.length < 2 ? stops[0] : mix3(stops[k], stops[k + 1], f - k)); } return o;
}
const BAYER = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21];
const bay = (x, y) => BAYER[(y & 7) << 3 | x & 7];
// Smooth periodic value noise used by terrain and textures
function noise1(rng, n) { const v = Array.from({ length: n }, () => rng()); return x => { x = (x % n + n) % n; const i = x | 0, f = smooth(x - i); return lerp(v[i], v[(i + 1) % n], f); }; }
function fract1(rng, n, oct, gain = .5) { const l = []; for (let o = 0; o < oct; o++) l.push(noise1(rng, n << o)); return t => { let s = 0, a = 1, m = 0; for (let o = 0; o < oct; o++) { s += a * l[o](t * (n << o)); m += a; a *= gain; } return s / m; }; }
function px(x, y, c) { if (x >= 0 && x < W && y >= 0 && y < H) fb[y * W + x] = c; }
function rect(x, y, w, h, c) { const x1 = Math.min(W, x + w), y1 = Math.min(H, y + h); x = Math.max(0, x); for (y = Math.max(0, y); y < y1; y++) fb.fill(c, y * W + x, Math.max(y * W + x, y * W + x1)); }
// Checkerboard / Bayer darkening: the 16-bit way to do translucency
function shade(x, y, w, h, c, lvl) { for (let j = Math.max(0, y); j < Math.min(H, y + h); j++) for (let i = Math.max(0, x); i < Math.min(W, x + w); i++) if (bay(i, j) < lvl) fb[j * W + i] = c; }
// a small round dot for the HD grid
function dot(x, y, r, c) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + .5) px(x + i, y + j, c); }
