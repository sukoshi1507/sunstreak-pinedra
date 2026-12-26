// ---------------------------------------------------------------- sprite pipeline
// Artwork is drawn once as a large master, reduced to a 31-colour palette, and then redrawn
// on the 320x200 grid for every on-screen size. Nothing is ever stretched at run time.
class Art {
  constructor(w, h, sc) { this.w = w; this.h = h; this.sc = sc; const c = this.cv = document.createElement('canvas'); c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc); const x = this.c = c.getContext('2d', { willReadFrequently: true }); x.scale(sc, sc); x.lineJoin = x.lineCap = 'round'; }
  poly(p, c) { const x = this.c; x.fillStyle = c; x.beginPath(); for (let i = 0; i < p.length; i += 2) i ? x.lineTo(p[i], p[i + 1]) : x.moveTo(p[0], p[1]); x.closePath(); x.fill(); return this; }
  path(f, c) { const x = this.c; x.fillStyle = c; x.beginPath(); f(x); x.fill(); return this; }
  ell(X, Y, rx, ry, c, r = 0, a0 = 0, a1 = TAU) { const x = this.c; x.fillStyle = c; x.beginPath(); x.ellipse(X, Y, Math.max(.01, rx), Math.max(.01, ry), r, a0, a1); x.fill(); return this; }
  rect(X, Y, w, h, c) { this.c.fillStyle = c; this.c.fillRect(X, Y, w, h); return this; }
  rr(X, Y, w, h, r, c) { this.c.fillStyle = c; this.c.beginPath(); this.c.roundRect(X, Y, w, h, r); this.c.fill(); return this; }
  line(p, w, c, cap = 'round') { const x = this.c; x.lineCap = cap; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i < p.length; i += 2) i ? x.lineTo(p[i], p[i + 1]) : x.moveTo(p[0], p[1]); x.stroke(); return this; }
  curve(p, w, c) { const x = this.c; x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(p[0], p[1]); if (p.length > 6) x.bezierCurveTo(...p.slice(2, 8)); else x.quadraticCurveTo(...p.slice(2, 6)); x.stroke(); return this; }
  ball(X, Y, rx, ry, r) { r = rx2(r); const n = r.length; for (let i = 0; i < n; i++) { const k = i / n; this.ell(X - rx * .3 * k, Y - ry * .34 * k, rx * (1 - .84 * k), ry * (1 - .84 * k), r[i]); } return this; }
  tube(p, w, r) { r = rx2(r); const n = r.length; for (let i = 0; i < n; i++) { const k = i / n, q = p.map((v, j) => v - (j & 1 ? w * .1 : w * .28) * k); (p.length === 4 ? this.line : this.curve).call(this, q, w * (1 - .8 * k), r[i]); } return this; }
  cyl(X, Y, w, h, r) { r = rx2(r); const n = r.length, o = [...r].reverse(); this.rect(X, Y, w, h, r[0]); for (let i = 0; i < n; i++) { const k = i / n; this.rect(X + w * .08 + w * .84 * (.5 - (1 - k) * .42) - w * .05, Y, w * .84 * (1 - k) * .72, h, r[i]); } return this; }
  leaves(X, Y, rx, ry, r, n, s, rng, sh = .5) { // clumped foliage lit from the upper left
    if (HD) { r = rx2(r); s *= .74; n *= 1.1; } const m = r.length; for (let i = 0; i < m; i++) { const k = i / m, c = Math.round(n * (1 - k * .45)); for (let j = 0; j < c; j++) { const a = rng() * TAU, d = Math.sqrt(rng()) * (1 - k * .25), q = s * (1 - k * .55) * rng.range(.7, 1.25); this.ell(X + Math.cos(a) * rx * d - rx * sh * k * .55, Y + Math.sin(a) * ry * d - ry * sh * k * .85, q, q * .8, r[i]); } } return this;
  }
  text(s, X, Y, h, c, t = h * .17, al = .5, sx = .7) { const u = h / 6, ux = u * sx, g = t * .6 + h * .16; let x = X - strokeW(s, ux, g) * al; for (const ch of s) { const f = SFG[ch]; if (f) for (const l of f.ls) this.line((l.length > 1 ? l : [l[0], l[0]]).flatMap(p => [x + p[0] * ux, Y + p[1] * u]), t, c, 'square'); x += (f ? f.w : 2.2) * ux + g; } return this; }
  shadow(X, Y, rx, ry) { return this; }
}
let sprCount = 0; const ALL = [], rx2 = r => HD && r.length > 2 ? ramp3(r.map(hex), r.length * 2 - 1).map(c => `rgb(${c.map(Math.round)})`) : r;
class Spr {
  // draw(art) paints in a w x h design space; hm = height in metres
  constructor(name, w, h, hm, draw, o = {}) { this.name = name; this.dw = w; this.dh = h; ALL.push(this); this.hm = hm; this.wm = hm * w / h; this.draw = draw; this.o = o; this.cache = new Map(); this.id = sprCount++; this.r = o.r ?? this.wm * .3; this.solid = o.solid !== false; }
  build() {
    if (this.mi) return this;
    const sc = Math.min((this.o.near || 50) * this.hm, this.o.max || 400) * K / this.dh;
    let a = new Art(this.dw, this.dh, Math.max(sc, .3)); this.draw(a, RNG(this.id * 977 + 5)); this.wx = 1;
    let w = a.cv.width, h = a.cv.height, D = a.c.getImageData(0, 0, w, h).data;
    if (HD && !this.o.arch) { let cut = 0; for (let y = 0; y < h; y++) cut += (D[y * w * 4 + 3] > 110) + (D[(y * w + w - 1) * 4 + 3] > 110); if (cut) { this.wx = 1.3; a = new Art(this.dw * 1.3, this.dh, Math.max(sc, .3)); a.c.translate(this.dw * .15, 0); this.draw(a, RNG(this.id * 977 + 5)); w = a.cv.width; D = a.c.getImageData(0, 0, w, h).data; } } // artwork that ran off its canvas gets a wider one (drawn wx times as wide)
    this.fromRGBA(D, w, h); return this;
  }
  fromRGBA(d, w, h) {
    const hist = new Int32Array(32768), seen = [];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 110) { const k = d[i] >> 3 << 10 | d[i + 1] >> 3 << 5 | d[i + 2] >> 3; if (!hist[k]++) seen.push(k); }
    const list = seen.map(k => [k, hist[k]]).sort((a, b) => b[1] - a[1]), pal = [], far = (r, g, b, m) => pal.every(p => { const x = p[0] - r, y = p[1] - g, z = p[2] - b; return x * x * 2 + y * y * 4 + z * z > m; });
    for (const m of HD ? [900, 260, 90] : [900, 260]) for (const [k, n] of list) { if (pal.length >= (HD ? 63 : 31) || n < 2) break; const r = (k >> 10) * 8.226 | 0, g = (k >> 5 & 31) * 8.226 | 0, b = (k & 31) * 8.226 | 0; if (far(r, g, b, m)) pal.push([r, g, b]); }
    if (!pal.length) pal.push([0, 0, 0]);
    this.mp = null; this.pal = pal; this.mw = w; this.mh = h; const mi = this.mi = new Uint8Array(w * h), memo = new Uint8Array(32768);
    const near = this.near = (r, g, b) => { const k = (r >> 3) << 10 | (g >> 3) << 5 | b >> 3; let v = memo[k]; if (!v) { let bd = 1e9; for (let i = 0; i < pal.length; i++) { const p = pal[i], x = p[0] - r, y = p[1] - g, z = p[2] - b, e = x * x * 2 + y * y * 4 + z * z; if (e < bd) { bd = e; v = i; } } memo[k] = ++v; } return v; };
    for (let i = 0, j = 0; j < mi.length; i += 4, j++) if (d[i + 3] > 110) mi[j] = near(d[i], d[i + 1], d[i + 2]);
    this.pint = Uint32Array.from([0, ...pal.map(p3)]);
    let y1 = 0; for (let j = mi.length - 1; j >= 0; j--) if (mi[j]) { y1 = (j / w | 0) + 1; break; } this.lift = this.o.fly ? 0 : h - y1;
  }
  mips() { // HD: halved copies (average colour of the covered texels + coverage), so a new size never rereads the whole master
    let w = this.mw, h = this.mh, src = new Uint8Array(w * h * 4); const P = this.pal; for (let i = 0; i < this.mi.length; i++) { const v = this.mi[i]; if (v) { const p = P[v - 1], q = i * 4; src[q] = p[0]; src[q + 1] = p[1]; src[q + 2] = p[2]; src[q + 3] = 255; } }
    const L = this.mp = []; while (w > 12 && h > 4) { const W2 = w >> 1, H2 = h >> 1, o = new Uint8Array(W2 * H2 * 4); for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) { const a = (y * 2 * w + x * 2) * 4; let r = 0, g = 0, b = 0, n = 0; for (const q of [a, a + 4, a + w * 4, a + w * 4 + 4]) { const k = src[q + 3]; r += src[q] * k; g += src[q + 1] * k; b += src[q + 2] * k; n += k; } if (n) { const q = (y * W2 + x) * 4; o[q] = r / n; o[q + 1] = g / n; o[q + 2] = b / n; o[q + 3] = n + 2 >> 2; } } L.push({ w: W2, h: H2, d: o }); src = o; w = W2; h = H2; }
  }
  sizeMip(w) {
    if (!this.mp) this.mips(); const L = this.mp; let l = 0; while (l + 1 < L.length && L[l + 1].w >= w * 1.05) l++; const m = L[l]; if (!m) { const s = { w, h: 1, d: new Uint8Array(w).fill(1) }; this.cache.set(w, s); return s; }
    const h = Math.max(1, Math.round(this.mh * w / this.mw)), o = new Uint8Array(w * h), fx = m.w / w, fy = m.h / h, D = m.d, k0 = this.mw / w, thr = 255 * (k0 > 6 ? .28 : k0 > 3 ? .34 : .42);
    for (let y = 0; y < h; y++) { const y0 = y * fy | 0, y1 = Math.min(m.h, Math.max(y0 + 1, (y + 1) * fy | 0)); for (let x = 0; x < w; x++) { const x0 = x * fx | 0, x1 = Math.min(m.w, Math.max(x0 + 1, (x + 1) * fx | 0)); let r = 0, g = 0, b = 0, n = 0, t = 0; for (let j = y0; j < y1; j++) for (let i = x0, q = (j * m.w + x0) * 4; i < x1; i++, q += 4) { const k = D[q + 3]; t++; r += D[q] * k; g += D[q + 1] * k; b += D[q + 2] * k; n += k; } if (n && n >= t * thr) o[y * w + x] = this.near(r / n | 0, g / n | 0, b / n | 0); } }
    const s = { w, h, d: o }; this.cache.set(w, s); return s;
  }
  size(w) { // one hand-sized copy per width
    let s = this.cache.get(w); if (s) return s; if (HD && this.mw >= w * 2) return this.sizeMip(w);
    const mw = this.mw, mh = this.mh, h = Math.max(1, Math.round(mh * w / mw)), o = new Uint8Array(w * h), mi = this.mi, P = this.pal, fx = mw / w, fy = mh / h;
    const thr = fx > 6 ? .26 : fx > 3 ? .33 : .42;
    for (let y = 0; y < h; y++) {
      const y0 = y * fy | 0, y1 = Math.max(y0 + 1, (y + 1) * fy | 0);
      for (let x = 0; x < w; x++) {
        const x0 = x * fx | 0, x1 = Math.max(x0 + 1, (x + 1) * fx | 0);
        if (fx < 1.6) { o[y * w + x] = mi[((y + .5) * fy | 0) * mw + ((x + .5) * fx | 0)]; continue; }
        let r = 0, g = 0, b = 0, n = 0, t = 0;
        for (let j = y0; j < y1; j++) for (let i = x0, q = j * mw + x0; i < x1; i++, q++) { t++; const v = mi[q]; if (v) { const p = P[v - 1]; r += p[0]; g += p[1]; b += p[2]; n++; } }
        if (n >= t * thr) o[y * w + x] = this.near(r / n | 0, g / n | 0, b / n | 0);
      }
    }
    s = { w, h, d: o }; this.cache.set(w, s); return s;
  }
}
const pTmp = new Uint32Array(65), colMap = new Int32Array(4096);
function shadePal(sp, fogC, fogT, o) { const P = sp.pint; if (!(fogT > 0 || o && o.tint)) return P; for (let i = 1; i < P.length; i++) { let c = P[i]; if (o && o.tint) c = mixc(c, o.tint, o.tt); pTmp[i] = fogT > 0 ? mixc(c, fogC, fogT) : c; } return pTmp; }
function drawNear(sp, w, cx, by, flip, fogC, fogT, o) {
  const mw = sp.mw, mh = sp.mh, h = Math.max(1, Math.round(mh * w / mw)), x0 = Math.round(cx - w / 2), y0 = Math.round(by) - h + (sp.lift * h / mh | 0); if (x0 >= W || x0 + w <= 0 || y0 >= H || y0 + h <= 0) return;
  const pal = shadePal(sp, fogC, fogT, o), xa = Math.max(0, x0), xb = Math.min(W, x0 + w), ya = Math.max(0, y0), yb = Math.min(H, y0 + h), mi = sp.mi, fx = mw / w, fy = mh / h; for (let x = xa; x < xb; x++) { const i = flip ? w - 1 - x + x0 : x - x0; colMap[x] = (i + .5) * fx | 0; }
  for (let y = ya; y < yb; y++) { const r = ((y - y0 + .5) * fy | 0) * mw; for (let x = xa, q = y * W + xa; x < xb; x++, q++) { const v = mi[r + colMap[x]]; if (v) fb[q] = pal[v]; } }
}
// cx = centre, by = ground line. Everything lands on whole pixels.
function drawSpr(sp, cx, by, wpx, flip, fogC, fogT, o) {
  if (wpx < .8) return; sp.build(); if (HD && sp.wx) wpx *= sp.wx;
  let w = Math.min(sp.mw, Math.round(wpx)); if (w > U(40)) { const st = Math.max(2, Math.round(w / hd(24, 30))); w = Math.min(sp.mw, Math.round(w / st) * st); } if (w < 1) w = 1;
  if (HD && sp.mw < w * 1.6) return drawNear(sp, w, cx, by, flip, fogC, fogT, o); // close up: read the master directly, one texel per pixel
  const s = sp.size(w), h = s.h, d = s.d, x0 = Math.round(cx - w / 2), y0 = Math.round(by) - h + (sp.lift * h / sp.mh | 0);
  if (x0 >= W || x0 + w <= 0 || y0 >= H || y0 + h <= 0) return;
  const pal = shadePal(sp, fogC, fogT, o);
  const xa = Math.max(0, x0), xb = Math.min(W, x0 + w), ya = Math.max(0, y0), yb = Math.min(o && o.clip ? o.clip : H, y0 + h);
  for (let y = ya; y < yb; y++) { let q = y * W + xa; const r = (y - y0) * w; if (flip) for (let i = r + w - 1 - (xa - x0), x = xa; x < xb; x++, i--, q++) { const v = d[i]; if (v) fb[q] = pal[v]; } else for (let i = r + xa - x0, x = xa; x < xb; x++, i++, q++) { const v = d[i]; if (v) fb[q] = pal[v]; } }
}
const groundShadow = (cx, y, rx, ry, c = 0xff000000) => { for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - j * j / (ry * ry + .5))); for (let i = -w; i <= w; i++) { const X = Math.round(cx) + i, Y = Math.round(y) + j; if (X >= 0 && X < W && Y >= 0 && Y < H) fb[Y * W + X] = mixc(fb[Y * W + X], c, 130); } } };
