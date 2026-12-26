// ---------------------------------------------------------------- the same skylines for the 640x360 grid: drawn again, not enlarged
// Shapes are described in 320x200 units (x, y, q ...) and rasterised per HD pixel; shades 0..15 are stored as 30 steps per ramp.
class LayerHD extends Layer {
  constructor(h) { super(Math.round(h * K)); this.u = BW / K; }
  dith(x, y, v) { this.set(x, y, clamp(Math.floor(v * 2 + (bay(x, y) + .5) / 64), 1, 30)); }
  dith2(x, y, v) { this.set(x, y, clamp(31 + Math.floor(v * 2 + (bay(x, y) + .5) / 64), 32, 61)); }
  disc(x, y, r, f, two) { const X = x * K, Y = y * K, R = r * K; for (let j = Math.floor(Y - R); j <= Y + R; j++) for (let i = Math.floor(X - R); i <= X + R; i++) { const a = (i - X) / R, b = (j - Y) / R; if (a * a + b * b <= 1) (two ? this.dith2 : this.dith).call(this, i, j, f(a, b)); } }
}
const BDH = {
  peaks(h, seed, o) {
    const L = new LayerHD(h), r = RNG(seed), P = []; for (let i = 0; i < o.n; i++) P.push([(i + r() * .8) / o.n * L.u, r.range(o.min, o.max), r.range(.8, 1.35) * (o.wide || 1)]); P.sort((a, b) => b[1] - a[1]);
    for (const [cx, ht, wd] of P) {
      const e1 = fract1(r, 9, 5), e2 = fract1(r, 9, 5), sp = fract1(r, 5, 5), rib = fract1(r, 17, 4), r2 = fract1(r, 41, 3), sn = fract1(r, 23, 5), s0 = h - ht, C = Math.round(cx * K);
      for (let Y = Math.max(0, s0 * K | 0); Y < L.h; Y++) { const q = Math.max(0, Y / K - s0), t = q / 90, wl = q * wd + (e1(t) - .5) * q * .9 * (o.jag || 1) + .6, wr = q * wd + (e2(t) - .5) * q * .9 * (o.jag || 1) + .6, mid = (sp(t) - .5) * q * 1.3;
        for (let X = -wl * K | 0; X <= wr * K; X++) { const x = X / K, lit = x < mid, sd = lit ? -1 : 1, k = rib((x - sd * -q * .55) / 70 + 9), g = r2((x + sd * q * .8) / 60 + 5), gully = Math.abs(g - .5) < .05 ? -2.2 : 0; let v = (lit ? 9.2 + k * 5 : 2.4 + k * 5) + (g - .5) * 3.4 + gully; if (Math.abs(x - mid) < .7) v += 2.4; const sl = o.snow ? ht * o.snow * (.6 + sn(x / 60 + 5) * .9 + (g - .5) * .35) : 0; if (q < sl) L.dith2(C + X, Y, (lit ? 11.4 + k * 4.4 : 4.4 + k * 5) + (g - .5) * 3 + gully * .7); else L.dith(C + X, Y, v - q * .03); } } }
    return L;
  },
  mesas(h, seed) {
    const L = new LayerHD(h), r = RNG(seed); for (let i = 0; i < 15; i++) {
      const cx = (i + r() * .7) / 15 * L.u, ht = r.range(14, h - 4), w = r.range(12, 46) * (i % 4 ? 1 : .4), e = fract1(r, 13, 5), st = fract1(r, 11, 4), cr = fract1(r, 47, 3), s0 = h - ht, C = Math.round(cx * K);
      for (let Y = Math.max(0, s0 * K | 0); Y < L.h; Y++) { const q = Y / K - s0, tal = Math.max(0, q - ht * .5), W2 = w + tal * 1.1 + (q < 3 ? q - 3 : 0); for (let X = -W2 * K | 0; X <= W2 * K; X++) { const x = X / K, j = (e((x + 200) / 90) - .5) * 7; if (q < j * .6) continue; const col = e(x / 25 + 7), ck = cr(x / 40 + 3 + tal * .004), band = st(q / 16 + cx); let v = (x < W2 * .25 ? 10 : 4) + (band - .5) * 9 + (col - .5) * 6 + (Math.abs(ck - .5) < .045 ? -3 : 0) + (q - j * .6 < 1.2 ? 3 : 0); if (tal > 0) { const gr = cr((x - Math.sign(x) * tal * .5) / 60 + 8); v = (x < 0 ? 9 : 5) + (col - .5) * 3 + (gr - .5) * 5; } L.dith(C + X, Y, v); } } }
    return L;
  },
  hills(h, seed, o = {}) {
    const L = new LayerHD(h), r = RNG(seed), f = fract1(r, 5, 5, .45), g = fract1(r, 60, 4), T_ = u => h - (.25 + f(u) * .85) * h * (o.a || 1);
    for (let X = 0; X < BW; X++) { const u = X / BW, top = T_(u) * K, sl = f(u + .003) - f(u - .003); for (let Y = Math.max(0, Math.round(top)); Y < L.h; Y++) L.dith(X, Y, 8 - sl * 260 + (g(u + Y / K * .013) - .5) * 7 - (Y - top) / K * .12 + (Y - top < 2 ? 2 : 0)); }
    const TR = []; for (let i = 0; i < (o.trees || 0) * 1.5; i++) { const u = r(); TR.push([u * L.u, T_(u) + r() * h * .22 * (i % 3 ? 1 : 0), r.range(1.6, o.ts || 5)]); } TR.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of TR) if (o.pine) { const C = x * K, B = (y + s) * K, H_ = s * 3.4 * K; for (let q = 0; q < H_; q++) { const t = q / H_, tier = (t * 5) % 1, w = (t * .8 + .12) * s * K * .95 * (.55 + tier * .5); for (let i = -w | 0; i <= w; i++) L.dith2(C + i | 0, B - H_ + q | 0, 9.5 - i / w * 4 - tier * 4 + (r() - .5) * 2.4 + (tier < .15 && t > .15 ? 2 : 0)); } }
      else for (let c = 0; c < 6; c++) { const a = c / 6 * TAU, k = c < 5 ? .55 : .8, R = s * k; L.disc(x + Math.cos(a) * s * .5 * (c < 5 ? 1 : 0), y + Math.sin(a) * s * .38 - (c < 5 ? 0 : s * .15), R, (p, q) => 8.6 - p * 2.6 - q * 4.2 - Math.sin(a) * 1.8 + (r() - .5) * 2.6, 1); }
    return L;
  },
  clouds(h, seed, n, o = {}) {
    const L = new LayerHD(h), r = RNG(seed), nz = [fract1(r, 90, 5), fract1(r, 60, 4)];
    for (let i = 0; i < n; i++) {
      const cx = (i + r() * .7) / n * L.u, k = r.range(.4, 1.1), base = h - 2 - r() * h * .4, w = 50 * k * (o.w || 1), hh = 27 * k, B = [];
      for (let q = 0; q < 46; q++) { const t = r() * 2 - 1, e = 1 - t * t, rr = (3 + e * 8 * r.range(.4, 1)) * (.5 + k * .5), x = cx + t * w, y = base - rr * .4 - r() * e * hh * .8; B.push([x, y, rr]); for (let c = 0; c < 4; c++) { const a = -Math.PI * r(), z = rr * r.range(.28, .5); B.push([x + Math.cos(a) * rr * .8, y + Math.sin(a) * rr * .8, z]); } }
      const x0 = (cx - w - 16) * K | 0, wd = Math.ceil((w * 2 + 32) * K), Z = new Float32Array(wd * L.h).fill(-1), bY = base * K;
      for (const [x, y, rr] of B) { const X = x * K, Y = y * K, R = rr * K; for (let j = Math.floor(Y - R); j <= Y + R; j++) for (let q = Math.floor(X - R); q <= X + R; q++) { const d = 1 - ((q - X) ** 2 + (j - Y) ** 2) / R / R; if (d <= 0 || j < 0 || j >= L.h || j > bY + Math.sin(q * .06) * 1.6 || q < x0 || q >= x0 + wd) continue; const z = Math.sqrt(d) * R + R * .5, p = j * wd + q - x0; if (z > Z[p]) Z[p] = z; } }
      const g = (x, y) => { const v = y >= 0 && y < L.h && x >= 0 && x < wd ? Z[y * wd + x] : -1; return v < 0 ? 0 : v; };
      for (let y = 0; y < L.h; y++) for (let x = 0; x < wd; x++) if (Z[y * wd + x] >= 0) { const nx = (g(x + 2, y) - g(x - 2, y) + g(x + 4, y) - g(x - 4, y)) / K, ny = (g(x, y + 2) - g(x, y - 2) + g(x, y + 4) - g(x, y - 4)) / K, t = (bY - y) / K / hh; L.dith(x + x0, y, clamp(5.3 + t * 6.2 + clamp(nx * .32, -2.6, 2.6) + clamp(ny * .42, -3.2, 3.2) + (nz[0]((x + x0) / BW + y * .011) - .5) * 3.4 + (nz[1]((x + x0) / BW * 3 - y * .02) - .5) * 1.6, .5, 15)); }
    } return L;
  },
  strat(h, seed, n) { const L = new LayerHD(h), r = RNG(seed); for (let i = 0; i < n * 1.4; i++) { const cx = r() * BW, y = r.range(2, h - 2) * K, w = r.range(30, 120) * K, f = fract1(r, 9, 5), g = fract1(r, 31, 3); for (let x = -w | 0; x < w; x++) { const t = 1 - Math.abs(x) / w, th = (t * 4 * f(x / 160 + 3) + t) * K, c = y + (g(x / 300 + 2) - .5) * 5; for (let k = 0; k < th; k++) L.dith(cx + x | 0, c + k - th / 2 | 0, 13.4 - k / th * 9 + (g(x / 90 + k * .1) - .5) * 3); } } return L; },
  city(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), Hh = L.h; for (let p = 0; p < 2; p++) {
      let x = 0; while (x < BW) {
        const w = Math.min(r.int(17, 50), BW - x), ht = Math.round((p ? r.range(.18, .55) : r.range(.35, .97)) * Hh), t = Hh - ht, ty = r.int(0, 5), lit = p ? 2.6 : 6.4, set = ty === 1 ? 1 : ty === 3 ? 2 : 0, inset = y => set === 1 ? (y - t < 10 ? Math.max(0, (w / 2) * (1 - (y - t + 2) / 12)) : 0) : set === 2 ? (y - t < 8 ? w * .3 : y - t < 20 ? w * .14 : 0) : 0;
        for (let y = t; y < Hh; y++) { const n = Math.round(inset(y)); for (let i = n; i < w - n; i++) { const e = i - n, b = w - n - 1 - i; L.set(x + i, y, Math.max(1, Math.round((e < 2 ? lit + 2.4 : b < 5 ? lit - 1.8 : b < 6 ? lit - 1 : lit) * 2 + (y - t < 2 ? 3 : 0)))); } }
        const c = r.pick([[4, 5, 2, 3], [5, 6, 3, 3], [3, 4, 2, 2], [2, 7, 2, 2], [4, 4, 3, 2]]), tone = r() < .75 ? 0 : 1; for (let y = t + 12 + (set === 2 ? 12 : 0), fl = 0; y < Hh - 3; y += c[1], fl++) { const den = r() < .18 ? .95 : r() < .25 ? .1 : .5 - p * .1; for (let i = 3; i < w - 7; i += c[0]) { const on = r() < den, v = on ? 32 + r.int(tone ? 14 : 8, 29) : 0; for (let a = 0; a < c[2] && i + a < w - 6; a++) for (let b = 0; b < Math.min(c[3], c[1] - 1); b++) if (on) L.set(x + i + a, y + b, b ? v - 3 : v); else if (!b) L.set(x + i + a, y, Math.max(1, Math.round(lit * 2 - 3))); } }
        if (!p && ty === 4) { for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) if (j < 5 || i % 4 === 0) L.set(x + (w >> 2) + i, t - 7 + j, j < 1 ? 15 : i < 3 ? 12 : 7); }
        if (r() < .34 && !p && t > 20) { const X = x + (w >> 1); for (let k = 0; k < 17; k++) { L.set(X, t - k, 10); if (k < 8) L.set(X + 1, t - k, 6); if (k % 5 === 4) { L.set(X - 1, t - k, 8); L.set(X + 1, t - k, 8); } } for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) L.set(X + i, t - 18 + j, 61); }
        x += w + (p ? r.int(0, 9) : r.int(0, 3)); } } return L;
  },
  fuji(h, seed) {
    const L = new LayerHD(h), r = RNG(seed); for (const [cx, ht] of [[330, h - 2], [842, h - 12]]) { const e = fract1(r, 11, 5), g = fract1(r, 31, 4), g2 = fract1(r, 67, 3), C = cx * K | 0; for (let Y = (h - ht) * K | 0; Y < L.h; Y++) { const q = Y / K - (h - ht), w = 11 + q * .75 + q * q * .017; for (let X = -w * K | 0; X <= w * K; X++) { const x = X / K; if (q < 2.5 && Math.abs(x) < 7 + (e(x / 9) - .5) * 6 - q * 3) continue; const u = x / w, streak = g(u * 1.2 + 3), fine = g2(u * 1.5 + 4 + q * .002), sn = 19 + e(u * 2 + 4) * 26 + (streak > .55 ? 8 : 0) + (fine - .5) * 16, v = (u < .1 ? 10 : 4.5) - smooth(clamp((u + .1) * 3, 0, 1)) * 1.2 + (streak - .5) * 5 + (fine - .5) * 4; if (q < sn) L.dith2(C + X, Y, v + 3.2); else L.dith(C + X, Y, v - (q - sn) * .02); } } } return L;
  },
  volcano(h, seed) {
    const L = BDH.peaks(h, seed, { n: 9, min: 12, max: 34, wide: 1.7 }), r = RNG(seed + 1); for (const cx of [300, 800]) {
      const e = fract1(r, 11, 5), g = fract1(r, 27, 4), g2 = fract1(r, 59, 3), ht = h - (cx === 300 ? 3 : 20), R = [], C = cx * K | 0; for (let k = 0; k < 6; k++) R.push([r.range(-.8, .8), fract1(r, 9, 5), r.range(.6, 1.2)]);
      for (let Y = (h - ht) * K | 0; Y < L.h; Y++) { const q = Math.max(0, Y / K - (h - ht)), w = 14 + q * .8 + q * q * .008; for (let X = -w * K | 0; X <= w * K; X++) { const x = X / K; if (q < 5 && Math.abs(x) < 11 - q * 2 + e(x / 9) * 2) { if (q > 2) L.dith2(C + X, Y, 15 - (q - 2) * 1.5); continue; } const u = x / w, fine = g2(u * 1.6 + 4 + q * .003); let v = (u < 0 ? 9 : 4) + (g(u * 1.4 + 3) - .5) * 8 + (fine - .5) * 5, lava = 0, glow = 0; for (const [a, f, s] of R) { const c = a * .75 + (f(q / 60) - .5) * .34, d = Math.abs(u - c) * w; if (d < (.8 + q * .012) * s) lava = Math.max(lava, 15 - d * 5 - q * .05); else if (d < 4) glow = Math.max(glow, 4 - d); } if (lava > 1) L.dith2(C + X, Y, lava); else if (glow > 0 && bay(X, Y) < glow * 9) L.dith2(C + X, Y, glow * 1.4); else L.dith(C + X, Y, v); } } } return L;
  },
  jungle(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), B = []; for (let i = 0; i < 620; i++) B.push([r() * L.u, h - r() * h * .75, r.range(2, 7.5)]); B.sort((a, b) => a[1] - b[1]); for (let X = 0; X < BW; X++) for (let Y = L.h - 1; Y > L.h * .6; Y--) L.set(X, Y, 5);
    for (const [x, y, s] of B) { const k = 1 - (h - y) / h; L.disc(x, y + s * .4, s, (p, q) => q > .75 ? 2 : 6.4 - p * 2.8 - q * 4.6 + k * 1.6 + (r() - .5) * 3.4); }
    for (let i = 0; i < 26; i++) { const X = r() * BW | 0, t = r.range(4, h * .5) * K | 0, l = r.pick([-1, 1]); for (let Y = t; Y < L.h; Y++) { const o = ((Y - t) * .12 * l | 0) + (Math.sin((Y - t) * .03) * 2 | 0); L.set(X + o, Y, 10); L.set(X + o + 1, Y, (Y & 3) ? 6 : 4); } for (let k = 0; k < 9; k++) { const a = -Math.PI * 1.08 + k / 8 * Math.PI * 1.16; for (let q = 0; q < 19; q++) { const x = X + Math.cos(a) * q | 0, y = t + Math.sin(a) * q * .55 + q * q * .044 | 0, n = Math.sin(q / 19 * Math.PI) * 4 | 0; L.set(x, y, k < 5 ? 22 : 13); for (let j = 1; j <= n; j++) L.set(x, y + j, (q & 1) ? 9 : k < 5 ? 15 : 7); } } } return L;
  },
  reef(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), f = fract1(r, 7, 6, .55), g = fract1(r, 80, 3); for (let X = 0; X < BW; X++) { const u = X / BW, t = Math.round((h - f(u) * h * .8) * K); for (let Y = t; Y < L.h; Y++) L.dith(X, Y, 5 + (f(u - .002) - f(u + .002)) * 180 + (g(u + Y * .009) - .5) * 5 + (Y - t < 2 ? 3 : 0) + (L.h - Y) / K * .03); }
    for (let i = 0; i < 90; i++) { const X0 = r() * BW, t = (h - f(X0 / BW) * h * .8) * K, n = r.int(4, 8), H_ = r.range(6, 21) * K, ty = i % 3; if (ty === 2) { const R = r.range(3, 7) * K; for (let j = -R | 0; j <= 0; j++) for (let q = -R | 0; q <= R; q++) if (q * q + j * j * 1.4 < R * R) L.dith(X0 + q | 0, t + j + 3 | 0, 7 - q / R * 3 - j / R * 4 + (Math.sin(q * .9) * Math.sin(j * .9 + q * .4) > .3 ? -2.5 : 0)); continue; } for (let k = 0; k < n; k++) { let X = X0 + k * 3; const m = H_ * r.range(.6, 1); for (let y = 0; y < m; y++) { X += ty ? Math.sin(y * .24 + k) * .55 : (k - n / 2) * .06 + Math.sin(y * .4 + k) * .3; const v = 10 + k * 1.4 + y / m * 5 | 0; L.set(X, t - y, v + 3); L.set(X + 1, t - y, v); if (y < m * .7) L.set(X + 2, t - y, v - 4); } } } return L;
  },
  ruins(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), g = fract1(r, 60, 3), S = [20, 26, 23, 19, 21, 16, 13, 10, 7]; for (let i = 0; i < 9; i++) {
      const x = (i + r() * .6) / 9 * BW | 0, n = r.int(3, 7), ht = r.range(h * .4, h * .85) * K | 0, st = 18; for (let k = 0; k < n; k++) { const br = r() < .3 ? r.range(.3, .8) : 1, m = ht * br; for (let y = 0; y < m; y++) for (let q = -2; q < 11; q++) { const cap = y > m - 5 || y < 5; if (!cap && (q < 0 || q > 8)) continue; if (br < 1 && y > m - 5 && (q * 7 + k * 3) % 5 > m - y) continue; const v = cap ? 24 - (q > 6 ? 9 : 0) - (y === (m | 0) - 5 || y === 4 ? 6 : 0) : S[q] - (y % 13 === 0 ? 5 : 0) + ((g(y * .02 + k * .3) - .5) * 7 | 0); L.set(x + k * st + q, L.h - 1 - y, clamp(v, 1, 30)); } }
      if (r() < .75) for (let y = 0; y < 9 + n * st / 7; y++) for (let q = -4 + (y > 8 ? (y - 8) * 3.4 : 0); q < n * st - 5 - (y > 8 ? (y - 8) * 3.4 : 0); q++) L.dith(x + q | 0, L.h - ht - y, y < 2 ? 12.5 : y === 8 ? 4 : (y < 8 && (q + 400 | 0) % 12 < 2 ? 5 : 8.4) + (g(q * .01 + y * .03) - .5) * 4); } return L;
  },
  nebula(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), f = [fract1(r, 6, 7, .6), fract1(r, 7, 7, .6), fract1(r, 5, 6, .6)]; const G_ = 4, gw = BW / G_, gh = Math.ceil(L.h / G_) + 1, D = new Float32Array(gw * gh), Q = new Float32Array(gw * gh); // the slow noise on a 4-pixel lattice, smoothed between
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const u = x / gw, v = y * G_ / L.h, a = f[0](u + f[1](v * .8 + u) * .35), b = f[1](v * .7 + f[2](u * 2) * .4), c = f[2](u + v * .4), z = (v - .45 - Math.sin(u * TAU) * .18) / .26, j = y * gw + x; Q[j] = c; D[j] = (a * .5 + b * .5 + c * .3 - .42) * 26 * Math.exp(-z * z); }
    for (let y = 0; y < L.h; y++) for (let x = 0; x < BW; x++) { const i = x >> 2, j = (y >> 2) * gw, i1 = i + 1 & gw - 1, s = (x & 3) / 4, t = (y & 3) / 4, at = A => lerp(lerp(A[j + i], A[j + i1], s), lerp(A[j + gw + i], A[j + gw + i1], s), t), d = at(D), c = at(Q); if (d > 1 - bay(x, y) / 64) (c > .5 ? L.dith2 : L.dith).call(L, x, y, clamp(d, .5, 15)); } return L;
  },
  planets(h, seed) {
    const L = new LayerHD(h), r = RNG(seed), pl = (cx, cy, R, ring, two) => {
      const f = fract1(r, 9, 6), g = fract1(r, 7, 6), S = two ? L.dith2 : L.dith, X0 = Math.round(cx * K), Y0 = Math.round(cy * K), Q = R * K;
      const rg = front => { const M = 2.1 * Q; for (let y = -M | 0; y <= M; y++) for (let x = -M | 0; x <= M; x++) { const s = (y + x * .18) / .28, q = Math.hypot(x, s) / Q; if (q < 1.32 || q > 2.1 || q > 1.68 && q < 1.76 || (s > 0) !== front) continue; if (!front && x * x + y * y < Q * Q) continue; L.dith2(X0 + x, Y0 + y, 5.4 + q * 4 + Math.sin(q * 40) * 1.4 + Math.sin(q * 97) * 1.1 - (x > 0 && !front && x < Q ? 4 : 0)); } }; if (ring) rg(false);
      for (let y = -Q | 0; y <= Q; y++) for (let x = -Q | 0; x <= Q; x++) { const d = (x * x + y * y) / Q / Q; if (d > 1) continue; const z = Math.sqrt(1 - d), l = (-x * .62 - y * .5) / Q + z * .55, b = f((y / K + x / K * .18 + g((x + Q) / Q) * 5) / R * .5 + 2), sh = ring && y > 0 && Math.abs(y + x * .18 - Q * .22) < Q * .05 ? -3 : 0; S.call(L, X0 + x, Y0 + y, clamp(2.6 + l * 9.4 + (b - .5) * 11 * (l > 0 ? 1 : .3) + sh + (d > .93 && l > .1 ? 1.6 : 0), .6, 15)); } if (ring) rg(true); };
    pl(210, h * .42, h * .3, 1, 0); pl(520, h * .3, 13, 0, 1); pl(760, h * .5, h * .4, 0, 0); pl(700, h * .16, 7, 0, 1); pl(985, h * .5, 19, 1, 1); return L;
  }
};
{ const LD = { ...BD }; for (const n in LD) BD[n] = (...a) => (HD ? BDH : LD)[n](...a); }
// ---- giants on the horizon (HD): the reptile behind Neon City and the eruptions
const KAIJU = new Spr('kaiju', 120, 130, 13, g => {
  const b = '#000000'; g.poly([44, 128, 40, 96, 44, 70, 42, 52, 34, 46, 32, 40, 14, 38, 8, 34, 9, 28, 16, 24, 24, 14, 36, 10, 46, 12, 54, 22, 60, 36, 72, 52, 80, 74, 84, 96, 98, 110, 119, 116, 118, 121, 96, 120, 82, 114, 78, 128, 62, 128, 60, 112, 58, 128], b);
  g.poly([8, 37, 26, 42, 24, 46, 12, 43], b).poly([46, 58, 30, 64, 22, 58, 18, 62, 24, 70, 34, 72, 48, 68], b).ell(60, 82, 22, 30, b).ell(52, 98, 14, 26, b).ell(72, 102, 14, 24, b); for (let i = 0; i < 9; i++) { const x = 46 + i * 5.4, y = 14 + i * 9.6; g.poly([x - 2, y - 3, x + 13 - Math.abs(i - 4) * 1.4, y - 7, x + 6, y + 9], b); } for (const x of [40, 46, 52, 64, 70, 76]) g.poly([x, 124, x - 3, 130, x + 5, 130], b);
}, { solid: false, max: 200 }); sprCount--; // keeps the numbering (and so the random seeds) of sprites made after this file
function giantsHD(S, pal, hor, put) {
  if (S.kaiju) {
    const X = Math.round(((620 + V.time * 1.6 - V.head * .3) * K % BW + BW) % BW - 360), c = p3(mix3(pal.sky[2], [0, 0, 0], .72)), rim = p3(mix3(pal.sky[2], [255, 120, 200], .25)), s = (KAIJU.build(), KAIJU.size(104)), y0 = hor - s.h + 2 + Math.round(Math.sin(V.time * 1.4)); if (X < W + 120) for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (s.d[y * s.w + x]) put(X + x, y0 + y, x && s.d[y * s.w + x - 1] ? c : rim);
    if (Math.floor(V.time * 2) % 9) for (let i = 0; i < 3; i++) { put(X + 21 + i, y0 + 21, 0xff40ffff); if (i) put(X + 21 + i, y0 + 20, 0xff80ffff); }
    if (V.time % 9 < 1.4) { const l = V.time % 9 * 170 | 0; for (let i = 0; i < l; i++) { const y = y0 + 32 + (i * .12 | 0), w = 1 + ((i + (V.time * 60 | 0)) % 9 < 3); for (let j = -w - 1; j <= w + 1; j++) put(X + 6 - i, y + j, Math.abs(j) > w ? 0xffff6020 : j ? 0xffffc060 : 0xffffffff); } }
  }
  if (S.erupt) for (const bx of [300, 800]) {
    const X = Math.round(((bx - V.head * .22) * K % BW + BW) % BW), Xa = X > W + 110 ? X - BW : X, top = hor - U(bx === 300 ? 63 : 46), big_ = V.time % 5 < 2.4 ? 1 : .35; if (Xa < -140) continue;
    for (let i = 0; i < 14; i++) { const t = (V.time * .14 + i / 14) % 1, r = (3 + t * 11) * K, x = Xa + (t * 34 + Math.sin(i * 5) * 5) * K | 0, y = top - (4 + t * 44) * K | 0, a = p3(mix3(pal.sky[1], [90, 70, 80], .7)), b = p3(mix3(pal.sky[0], [40, 24, 34], .8)), m = p3(mix3(pal.sky[1], [64, 46, 56], .78)); for (let j = -r | 0; j <= r; j++) for (let k = -r | 0; k <= r; k++) if (k * k + j * j < r * r && bay(x + k, y + j) < 44 * (1 - t)) put(x + k, y + j, j + k < -r * .5 ? a : j + k < r * .3 ? m : b); }
    for (let i = 0; i < 80; i++) { const t = (V.time * .7 + i * .137) % 1, a = i * 2.4 % 2 - 1, x = Xa + a * 26 * K * t | 0, y = top - Math.sin(t * 2.4) * (26 + i % 5 * 5) * K * big_ | 0, c = t < .3 ? 0xff90ffff : t < .6 ? 0xff20a0ff : 0xff1040e0; put(x, y, c); put(x + 1, y, c); put(x, y + 1, 0xff1050f0); if (i % 4 === 0) { put(x + 1, y + 1, 0xff1050f0); put(x, y - 1, c); } }
  }
}
