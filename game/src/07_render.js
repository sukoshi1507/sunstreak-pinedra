// ---------------------------------------------------------------- the renderer
let FOC = 200; const CAMH = 2.35, CARZ = 4.75, DRAW = 112, NEAR = 1.4;
const V = { hor: 84, camX: 0, camY: 0, camZ: 0, head: 0, time: 0, pal: null, fogI: 0, tunnel: 0, diss: 0 };
// ---- palettes: keyframes are blended in 1/48 steps, like a palette fade
const palCache = new Map(); let palVer = 0;
const MATS = {};
function blendKey(S, p) {
  const n = S.keys.length, f = clamp(p, 0, .9999) * n, eased = (() => { const i = Math.floor(f), t = f - i; return t < .62 || i >= n - 1 ? i : i + smooth((t - .62) / .38); })(), i = Math.min(n - 2, eased | 0), t = eased - i, A = S.keys[i], B = S.keys[i + 1];
  const h2 = (a, b) => a.map((c, k) => mix3(hex(c), hex((b || a)[Math.min(k, (b || a).length - 1)]), t));
  const o = { sky: h2(A.sky, B.sky), fog: mix3(hex(A.fog), hex(B.fog), t), stars: lerp(A.stars || 0, B.stars || 0, t), aurora: lerp(A.aurora || 0, B.aurora || 0, t), rays: lerp(A.rays || 0, B.rays || 0, t), glow: lerp(A.glow || 0, B.glow || 0, t), m: {}, L: A.L.map((l, k) => ramp3(h2(l, B.L[k]), LN()).map(p3)), L2: (A.L2 || []).map((l, k) => l && ramp3(h2(l, B.L2[k]), LN() + 1).map(p3)) };
  if (A.sun && B.sun) o.sun = { a: mix3(hex(A.sun[0]), hex(B.sun[0]), t), b: mix3(hex(A.sun[1]), hex(B.sun[1]), t), y: lerp(A.sun[2], B.sun[2], t), r: lerp(A.sun[3], B.sun[3], t), k: t < .5 ? A.sun[4] : B.sun[4] };
  const mr = st => { const a = ramp3(st, MS), dk = a.map(c => mix3(c, [0, 0, 24], .1)), lt = a.map(c => mix3(c, [255, 255, 255], .07)); return [dk.map(p3), lt.map(p3)]; };
  for (const k in A.m) o.m[k] = A.m[k] ? mr(h2(A.m[k], B.m[k])) : null;
  o.m.road = mr(S.road.map(c => mix3(hex(c), o.fog, .06))); if (A.W) o.m.wall = mr(h2(A.W, B.W)); o.m.rail = mr([[70, 78, 100], [190, 200, 215], [255, 255, 255]]); o.m.neon = mr([[90, 10, 80], [255, 50, 160], [255, 220, 240]]); o.m.tun = mr([mix3(o.fog, [10, 8, 24], .8), mix3(o.fog, [90, 80, 100], .7), [255, 240, 170]]);
  o.fogP = p3(o.fog); o.dark = p3(mix3(o.fog, [6, 4, 18], .84)); o.rum = S.rum.map(ink); o.line = ink(S.line); o.id = ++palVer; o.lut = new Map(); return o;
}
function palFor(si, p) { const q = Math.round(p * 144), k = si * 1000 + q; let v = palCache.get(k); if (!v) { if (palCache.size > 40) palCache.clear(); v = blendKey(STAGES[si], q / 144); palCache.set(k, v); } return v; }
// 8-entry palette for a material at one of 17 fog levels
function matPal(pal, m, band, fg, fogC) { const key = m + band + '|' + fg + '|' + fogC; let v = pal.lut.get(key); if (!v) { const src = (pal.m[m] || pal.m.road)[band]; v = new Uint32Array(MS); for (let i = 0; i < MS; i++) v[i] = q565(mixc(src[i], fogC, fg * 16)); pal.lut.set(key, v); } return v; }
// ---- sky
let back = new Uint32Array(N), backB = new Uint32Array(N);
const STARS = (() => { const r = RNG(5); return Array.from({ length: 260 }, () => [r() * BW, r() * 200, r()]); })();
const STARS2 = (() => { const r = RNG(6); return Array.from({ length: 900 }, () => [r() * 2048, r() * 360, r()]); })();
const RAY = new Float32Array(900);
const layerOf = l => HD ? l.hd || (l.hd = l.g()) : l._ || (l._ = l.g());
function drawBack(buf, S, pal, hor) {
  const under = S.void || S.name === 'THE ABYSS', st = pal.sky; hor |= 0;
  for (let y = 0; y < H; y++) {
    let f = under && S.void ? Math.abs(hor - y) / U(120) : (hor - y) / U(88); f = clamp(1 - f, 0, 1) * 3; if (y >= hor && !S.void) { buf.fill(pal.fogP, y * W, y * W + W); continue; }
    const i = Math.min(2, f | 0), c = mix3(st[i], st[i + 1], f - i), row = y * W;
    // ordered dither between coarse steps: visible, deliberate 16-bit gradient
    const q = 10; const lo = c.map(v => Math.floor(v / q)), fr = c.map((v, k) => v / q - lo[k]); const pat = [];
    for (let x = 0; x < 8; x++) { const b = (bay(x, y) + .5) / 64; pat.push(q565(pack(Math.min(255, (lo[0] + (fr[0] > b)) * q), Math.min(255, (lo[1] + (fr[1] > b)) * q), Math.min(255, (lo[2] + (fr[2] > b)) * q)))); }
    for (let x = 0; x < W; x++) buf[row + x] = pat[x & 7];
  }
  const put = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < (S.void ? H : hor)) buf[y * W + x] = c; };
  if (pal.stars > .05) { const sc = V.head * .1 * K; for (const [x, y, m] of HD ? STARS2 : STARS) { const X = ((x - sc) % BW + BW) % BW | 0, Y = (S.void ? y : y * .45) | 0; if (m > pal.stars * .6) continue; const tw = (V.time * 3 + m * 90 | 0) % 7; put(X, Y, tw === 0 ? 0xffffffff : m > .3 ? 0xffc89890 : 0xffffd8c8); if (m < .035) { put(X - 1, Y, 0xffb08878); put(X + 1, Y, 0xffb08878); put(X, Y - 1, 0xffb08878); put(X, Y + 1, 0xffb08878); } } }
  if (pal.aurora > .1) for (let x = 0; x < W; x++) { const u = (x / K + V.head * .12) * .021; for (let k = 0; k < 2; k++) { const y0 = 16 + k * 14 + Math.sin(u + V.time * .25 + k * 2) * 9 + Math.sin(u * 2.7 - V.time * .4) * 4, l = (20 + Math.sin(u * 5 + k) * 8) * K; for (let q = 0; q < l; q++) { const Y = y0 * K + q | 0, a = (1 - q / l) * (.75 + .25 * Math.sin(u * 17 + V.time)) * pal.aurora * 42; if (Y >= 0 && Y < hor && bay(x, Y) < a) buf[Y * W + x] = k ? 0xffd868a8 : (q < 5 * K ? 0xffd8ffa0 : 0xffa0e848); } } }
  if (pal.rays > .1 && HD) { // one value per diagonal, then a plain threshold per pixel
    for (let i = 0; i < RAY.length; i++) { const u = i / K + V.head * .1; RAY[i] = Math.max(0, Math.sin(u * .045 + V.time * .3) + Math.sin(u * .1 - V.time * .22) * .7 - .75) * 34 * pal.rays; }
    for (let y = 0; y < hor; y++) { const o = y * .7 | 0, g = 1 - y / hor, row = y * W, by = (y & 7) << 3; for (let x = 0; x < W; x++) { const a = RAY[x + o]; if (a > 0 && BAYER[by | x & 7] < a * g) buf[row + x] = 0xfffff8c8; } }
  } else if (pal.rays > .1) for (let y = 0; y < hor; y++) for (let x = 0; x < W; x++) { const u = (x + y * .7) / K + V.head * .1, a = Math.sin(u * .045 + V.time * .3) + Math.sin(u * .1 - V.time * .22) * .7; if (a > .75 && bay(x, y) < (a - .75) * 34 * (1 - y / hor) * pal.rays) buf[y * W + x] = 0xfffff8c8; }
  if (pal.sun && pal.sun.r > 2) {
    const s = pal.sun, R = Math.round(s.r * K), cx = Math.round((((96 - V.head * .16) * K) % BW + BW * 1.5) % BW - BW / 2 + CX), cy = hor - Math.round(s.y * K); V.sunX = cx; V.sunY = cy;
    if (cx > -80 * K && cx < W + 80 * K) { const gl = p3(s.b); for (let y = -R * 2; y <= R * 2; y++) for (let x = -R * 2; x <= R * 2; x++) { const d = Math.hypot(x, y) / R; if (d <= 1) { if (s.k === 1 && y > 0) { const g = y / R * 6, q = Math.floor(g); if (g - q < .12 + q * .1) continue; } let c = mixc(p3(s.a), gl, clamp(Math.round((y / R * .5 + .5) * 10 + (bay(x & 7, y & 7) / 64 - .5)) * 25.6, 0, 256)); if (s.k === 2) { const cr = Math.sin(x / K * .9 + 1) * Math.sin(y / K * .7 + 2) + Math.sin(x / K * .3 + y / K * .4); if (cr > .9) c = mixc(c, 0xffc09890, 110); } put(cx + x, cy + y, q565(c)); } else if (d < 2 && bay(cx + x, cy + y) < (2 - d) * (2 - d) * 26) put(cx + x, cy + y, q565(mixc(buf[clamp(cy + y, 0, H - 1) * W + clamp(cx + x, 0, W - 1)], gl, 128))); } }
  } else V.sunX = -999;
  S.layers.forEach((l, k) => {
    const L = layerOf(l), P1 = pal.L[k], P2 = pal.L2[k] || P1, off = (Math.round((V.head * l.p + (l.drift || 0) * V.time * 60) * K) % BW + BW) % BW, y0 = hor + Math.round(l.y * K) - L.h, vd = S.void;
    for (let y = Math.max(0, y0); y < Math.min(vd ? H : hor, y0 + L.h); y++) {
      const src = (y - y0) * BW, h = hor - y, hz = !vd && k > 0 && h < 12 * K ? (12 - h / K) * 11 : 0, n = LN(), rp = new Uint32Array(n * 2 + 2); for (let i = 0; i < n; i++) rp[i + 1] = q565(hz ? mixc(P1[i], pal.fogP, hz) : P1[i]); for (let i = 0; i <= n; i++) rp[n + 1 + i] = q565(hz ? mixc(P2[Math.min(i, P2.length - 1)], pal.fogP, hz) : P2[Math.min(i, P2.length - 1)]);
      for (let x = 0, q = y * W; x < W; x++, q++) { const v = L.d[src + (x + off & BW - 1)]; if (v) buf[q] = rp[v]; }
    }
  });
  if (HD) giantsHD(S, pal, hor, put);
  if (S.kaiju && !HD) { const X = Math.round(((620 + V.time * 1.6 - V.head * .3) % BW + BW) % BW - 200), Y = hor, b = p3(mix3(pal.sky[2], [0, 0, 0], .72)), st_ = Math.sin(V.time * 1.4) * 2 | 0, e = 0xff40ffff; const R = (x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(X + x + i, Y - y + j, b); };
    R(0, 34, 18, 34); R(-3, 14, 9, 14 + st_); R(12, 14, 9, 14 - st_); R(2, 48, 13, 16); R(-6, 52, 14, 8); R(-7, 47, 8, 3); R(-6, 30, 8, 3); R(-8, 32 + st_, 3, 5); for (let i = 0; i < 16; i++) R(17 + i, 12 - i * .7 | 0, 4, 6); for (let i = 0; i < 6; i++) R(15 + (i > 3 ? 3 : i), 50 - i * 7, 5 - i % 2 * 2, 4); put(X - 1, Y - 49, e); put(X, Y - 49, e);
    if ((V.time % 9) < 1.4) { const l = (V.time % 9) * 90 | 0; for (let i = 0; i < l; i++) { put(X - 8 - i, Y - 46 + (i * .12 | 0), i & 3 ? 0xffffff80 : 0xffffffff); put(X - 8 - i, Y - 45 + (i * .12 | 0), 0xffff9040); } } }
  if (S.erupt && !HD) for (const bx of [300, 800]) { const X = Math.round(((bx - V.head * .22) % BW + BW) % BW), Xa = X > W + 60 ? X - BW : X, top = hor - (bx === 300 ? 63 : 46), ph = V.time % 5; for (let i = 0; i < 34; i++) { const t = (V.time * .7 + i * .137) % 1, a = (i * 2.4 % 2 - 1), x = Xa + a * 26 * t | 0, y = top - Math.sin(t * 2.4) * (26 + i % 5 * 5) * (ph < 2.4 ? 1 : .35) | 0; put(x, y, t < .3 ? 0xff90ffff : t < .6 ? 0xff20a0ff : 0xff1040e0); put(x + 1, y, 0xff1050f0); } for (let i = 0; i < 12; i++) { const t = (V.time * .14 + i / 12) % 1, r = 3 + t * 11, x = Xa + t * 34 + Math.sin(i * 5) * 5 | 0, y = top - 4 - t * 44 | 0; for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k++) if (k * k + j * j < r * r && bay(x + k, y + j) < 40 * (1 - t)) put(x + k | 0, y + j | 0, j < -r * .2 && k < 0 ? p3(mix3(pal.sky[1], [90, 70, 80], .7)) : p3(mix3(pal.sky[0], [40, 24, 34], .8))); } }
}
// ---- ground
function span(x0, x1, X, s, z, wz, mat, pal, fg, fogC, sgn) {
  x0 = x0 < 0 ? 0 : x0; x1 = x1 > W ? W : x1; if (x1 <= x0) return; const t = TEX[mat]; if (!t) return; // void: leave the backdrop
  const foot = z * z / (FOC * CAMH) * t.sc, lv = foot < 1.3 ? 0 : foot < 2.6 ? 1 : foot < 5 ? 2 : foot < 10 ? 3 : foot < 20 ? 4 : foot < 40 ? 5 : 6, tx = t.m[lv], band = Math.floor(wz / 9) & 1, P_ = matPal(pal, mat, t.water ? 0 : band, fg, fogC);
  const du = t.sc / s; let u = (x0 + .5 - X) * du + 6400 + (t.water ? Math.sin(wz * .3 + V.time * 1.5) * t.water * 1.5 * TK : 0), v = Math.floor(wz * t.sc + (t.water ? V.time * 5 * t.water * TK : 0)) & TM; v <<= TB; let q = V.row + x0;
  if (du < .8 && !t.hard) { const vf = wz * t.sc + (t.water ? V.time * 5 * t.water * TK : 0), by = V.y & 7; for (let x = x0; x < x1; x++, q++, u += du) { const b = BAYER[by << 3 | x & 7]; fb[q] = P_[tx[(Math.floor(vf + (BAYER[(x + 3 & 7) << 3 | by] - 32) / 64) & TM) << TB | u + (b - 32) / 64 & TM]]; } } // up close: dither between texels so grain stays one pixel
  else for (let x = x0; x < x1; x++, q++, u += du) fb[q] = P_[tx[v | u & TM]];
  if (mat === 'sea' && V.sunX > -900 && z > 14) { const w = 5 * K + (V.y - V.hor) * .5; for (let x = Math.max(x0, V.sunX - w | 0); x < Math.min(x1, V.sunX + w); x++) if (bay(x + (V.time * 9 | 0), V.y * 3 + (V.time * 4 | 0)) < 26 - Math.abs(x - V.sunX) / w * 22) fb[V.row + x] = pal.glint || (pal.glint = q565(p3(pal.sun.a))); }
}
function groundRow(y, X, s, z, wz, seg, pal, S, fg, fogC) {
  const D = S.secs[T.sec[seg] % 3], hw = S.half * s; V.row = y * W; V.y = y;
  const eL = X - hw, eR = X + hw, tun = T.tun[seg];
  if (!tun) {
    let e = eR, w = 0; for (const [m, mat] of D.R) { w += m; let n = X + (S.half + w) * s; if (TEX[mat]?.shore || mat === 'wet') n += (Math.sin(wz * .07) * 1.6 + Math.sin(V.time * 1.3 + wz * .11) * .9) * s; n = Math.round(Math.min(n, W)); span(Math.round(e), n, X, s, z, wz, mat, pal, fg, fogC); e = n; if (e >= W) break; }
    e = eL; w = 0; for (const [m, mat] of D.L) { w += m; let n = X - (S.half + w) * s; if (TEX[mat]?.shore || mat === 'wet') n -= (Math.sin(wz * .07) * 1.6 + Math.sin(V.time * 1.3 + wz * .11) * .9) * s; n = Math.round(Math.max(n, 0)); span(n, Math.round(e), X, s, z, wz, mat, pal, fg, fogC); e = n; if (e <= 0) break; }
  } else { span(0, W, X, s, z, wz, 'road', pal, fg, fogC); }
  // asphalt
  const a = Math.round(eL), b = Math.round(eR); span(a, b, X, s, z, wz, 'road', pal, fg, fogC);
  if (S.wet || S.glass || S.ice) { // mirror of the sky and skyline in the road surface
    const my = Math.round(V.hor - (y - V.hor) * .8 - 1); if (my >= 0) { const wob = Math.round(Math.sin(wz * 1.7 + V.time * 4) * (S.wet ? 2.4 : 1) * K), lim = S.wet ? 30 : S.glass ? 24 : 15, k = S.wet ? 150 : 120; for (let x = Math.max(0, a); x < Math.min(W, b); x++) if (bay(x, y) < lim) { const c = back[my * W + clamp(x + wob, 0, W - 1)]; fb[V.row + x] = q565(mixc(fb[V.row + x], c, k)); } }
  }
  const F = (x0, x1, c) => { if (x1 < 0) return; x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.max(Math.round(x1), x0 + (s > 1.6 ? 1 : 0))); if (x1 > x0) fb.fill(c, V.row + x0, V.row + x1); };
  const rc = q565(mixc(pal.rum[Math.floor(wz / 3) & 1], fogC, fg * 16)), lc = q565(mixc(pal.line, fogC, fg * 16)), rw = .85 * s; F(eL - rw, eL, rc); F(eR, eR + rw, rc);
  const lw = .17 * s; F(eL + s * .45, eL + s * .45 + lw, lc); F(eR - s * .45 - lw, eR - s * .45, lc);
  if ((wz % 12) < 5) { const l = S.half / 3; F(X - l * s - lw / 2, X - l * s + lw / 2, lc); F(X + l * s - lw / 2, X + l * s + lw / 2, lc); }
  if (seg === START || seg === TOTAL || (T.sec[seg] !== T.sec[seg - 1] && seg > START)) { const c = Math.floor(wz * 1.0) & 1; for (let i = 0; i < 16; i++) F(eL + hw * i / 8, eL + hw * (i + 1) / 8, (i + c) & 1 ? 0xffffffff : 0xff181010); }
}
// ---- walls: textured quads running along the road
function wall(p1, p2, off, h1, h2, tex, pal, mat, seg, fogC, inTun) {
  const xn = p1.X + off * p1.s, xf = p2.X + off * p2.s, t = TEX[tex]; if (xn < 0 && xf < 0 || xn >= W && xf >= W) return; let a = Math.ceil(Math.min(xn, xf) - .5), b = Math.ceil(Math.max(xn, xf) - .5); if (b <= a) { if (b < a) return; b = a + 1; } a = Math.max(0, a); b = Math.min(W, b); const dx = xn - xf || 1e-6;
  const tn = p1.Y - h1 * p1.s, tf = p2.Y - h2 * p2.s; const soft = tex === 'w_rail' || tex === 'w_neon' || tex === 'w_tunnel' || tex === 'w_bamboo'; const ns = tex === 'w_city' ? Math.floor(seg / 5) * 23 : 0;
  for (let x = a; x < b; x++) {
    const k = clamp((x + .5 - xf) / dx, 0, 1), s = lerp(p2.s, p1.s, k), z = FOC / s, yb = lerp(p2.Y, p1.Y, k), yt = lerp(tf, tn, k), wz = V.camZ + z, fg = fogLv(z), P_ = matPal(pal, mat, tex === 'w_city' ? Math.floor(wz / 20) & 1 : 0, fg, fogC);
    const fz = z * z / (FOC * Math.max(3, Math.abs(off))) * t.sc, fv = TS / Math.max(1, yb - yt), f = Math.max(fz * .7, fv), tx = t.m[f < 1.5 ? 0 : f < 3 ? 1 : f < 6 ? 2 : f < 12 ? 3 : 4], u = Math.floor(wz * t.sc) + ns & TM; const y0 = Math.max(0, Math.ceil(yt - .5)), y1 = Math.min(H, Math.ceil(yb - .5)), dv = TS / (yb - yt); let v = (y0 + .5 - yt) * dv, q = y0 * W + x;
    if (tex === 'w_city') { const hm = lerp(h2, h1, k) / 26 * 64; for (let y = y0; y < y1; y++, q += W, v += dv) { const c = tx[(TM - Math.floor((yb - y) / s / 26 * TS) & TM) << TB | u]; fb[q] = P_[c & MS - 1]; } }
    else if (fv < .9 && !soft) { const uf = wz * t.sc; for (let y = y0; y < y1; y++, q += W, v += dv) { const c = tx[clamp(v + (BAYER[(y & 7) << 3 | x & 7] - 32) / 64 | 0, 0, TM) << TB | Math.floor(uf + (BAYER[(x + 3 & 7) << 3 | y & 7] - 32) / 64) & TM]; if (c < 16) fb[q] = P_[c]; } }
    else for (let y = y0; y < y1; y++, q += W, v += dv) { const c = tx[Math.min(TM, v | 0) << TB | u]; if (c < 16) fb[q] = P_[c]; }
  }
}
const fogLv = z => { const t = z / 370; return Math.min(16, Math.round(16 * (t * t * .55 + Math.pow(t, 5) * .6))); };
const TH = 6.4, TW = 2.2; // tunnel height, margin beside the road
function ceiling(p1, p2, hw, pal, seg, fogC) {
  const y1 = p1.Y - TH * p1.s, y2 = p2.Y - TH * p2.s; for (let y = Math.max(0, Math.ceil(y1 - .5)); y < Math.min(H, Math.ceil(y2 - .5)); y++) { const k = (y + .5 - y1) / (y2 - y1), s = lerp(p1.s, p2.s, k), X = lerp(p1.X, p2.X, k), z = FOC / s, wz = V.camZ + z, fg = fogLv(z), a = Math.max(0, Math.round(X - hw * s)), b = Math.min(W, Math.round(X + hw * s)), P_ = matPal(pal, 'tun', Math.floor(wz / 8) & 1, fg, fogC); if (b > a) fb.fill(P_[(Math.floor(wz / 4) % 4 ? 2 : 1) * TK], y * W + a, y * W + b); if (wz % 12 < 5) for (const o of [-1, 1]) { const l = X + o * 3.4 * s, w = .5 * s; const c0 = Math.max(0, Math.round(l - w)), c1 = Math.min(W, Math.round(l + w)); if (c1 > c0) fb.fill(P_[MS - 1], y * W + c0, y * W + c1); } }
}
function portal(p, hw, pal, S, seg, fogC) { // rock face around a tunnel mouth
  const z = FOC / p.s, fg = fogLv(z), P_ = matPal(pal, pal.m.wall ? 'wall' : 'road', 0, fg, V.fogI), Pn = matPal(pal, 'tun', 1, fg, V.fogI), s = p.s, xl = Math.round(p.X - hw * s), xr = Math.round(p.X + hw * s), yo = Math.round(p.Y - TH * s), t = TEX[S.ice ? 'w_ice' : S.name === 'NEON CITY' ? 'w_tunnel' : 'w_cliff'], lv = clamp(Math.round(Math.log2(Math.max(1, 3 * TK / s))), 0, 4), tx = t.m[lv];
  for (let x = Math.max(0, Math.round(p.X - 62 * s)); x < Math.min(W, p.X + 62 * s); x++) { const m = (x - p.X) / s, top = Math.round(p.Y - (TH + 5 + Math.sin(m * .5) * 1.1 + Math.sin(m * 1.3 + seg) * .7 + 4 * Math.cos(clamp(m / 40, -1.5, 1.5))) * s), inn = x >= xl && x < xr; for (let y = Math.max(0, top); y < Math.min(H, inn ? yo : p.Y); y++) { const rim = (inn && y > yo - 1.1 * s) || (!inn && y > yo - 1.1 * s && (x > xl - 1.1 * s && x < xr + 1.1 * s)); fb[y * W + x] = rim ? Pn[(Math.floor(m * 1) + Math.floor((p.Y - y) / s)) & 1 ? 5 * TK : 3 * TK] : P_[tx[(Math.floor((y - top) / s * 3 * TK) & TM) << TB | Math.floor((m * 3 + 640) * TK) & TM] & MS - 1]; } }
}
// ---- the frame
const PR = Array.from({ length: DRAW + 2 }, () => ({ X: 0, Y: 0, s: 0, z: 0 }));
const bins = Array.from({ length: DRAW + 2 }, () => []);
function renderWorld(o) { // o: {pos, x, hero(), items:[{z,x,y,draw}]}
  const camZ = V.camZ = o.pos, b = Math.floor(camZ / SEG), fr = camZ / SEG - b, sg = Math.max(0, b), carSeg = Math.min(NSEG - 1, Math.floor((camZ + CARZ) / SEG)), si = T.st[carSeg], S = STAGES[si];
  const pr = clamp((carSeg - START - si * 3 * SEC_LEN) / (3 * SEC_LEN), 0, 1), pal = V.pal = tapePalette(si, pr); V.stage = si; V.prog = pr;
  const hN = T.y[Math.min(NSEG, sg)], camY = V.camY = lerp(hN, T.y[Math.min(NSEG, sg + 1)], fr) + CAMH + (o.lift || 0); V.camX = o.x * .86;
  // stage change: the old sky dissolves into the new one
  const toGate = (si + 1) * 3 * SEC_LEN + START - carSeg; let next = null, d = 0; if (si < NST - 1 && toGate < 80) { next = STAGES[si + 1]; d = 1 - toGate / 80; }
  const nPal = si < NST - 1 && toGate < DRAW + 90 ? palFor(si + 1, 0) : null; V.fogI = q565(next ? mixc(pal.fogP, nPal.fogP, Math.round(d * 16) * 16) : pal.fogP);
  const inT = T.tun[carSeg]; V.tunnel = inT;
  const hor = V.hor = Math.round(o.hor); drawBack(back, S, pal, hor); if (next) { drawBack(backB, next, nPal, hor); const l = d * 66; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bay(x, y) < l) back[y * W + x] = backB[y * W + x]; }
  if (S.void || next && next.void) { for (let i = 0; i < N; i++) fb[i] = back[i]; if (!S.void || S.void && next && !next.void) fb.fill(V.fogI, hor * W); } else { fb.set(back.subarray(0, hor * W)); fb.fill(V.fogI, hor * W); }
  if (o.sky) o.sky();
  // project
  let x = 0, dx = -curveAt(sg) * fr * .5; for (let n = 0; n <= DRAW; n++) { const z = Math.max(NEAR, (n - fr) * SEG), p = PR[n], s = FOC / z; p.z = z; p.s = s; const sgn = Math.min(NSEG, sg + n); let wy = T.y[sgn]; if (n === 0) wy = lerp(T.y[sg], T.y[Math.min(NSEG, sg + 1)], clamp(fr + NEAR / SEG, 0, 1)); p.X = CX + (x - V.camX) * s; p.wx = x; p.Y = hor + (camY - wy) * s; x += dx; dx += curveAt(sgn); }
  for (const l of bins) l.length = 0; for (const it of o.items) { const n = Math.floor((it.z - sg * SEG) / SEG); if (n >= 0 && n < DRAW) bins[n].push(it); }
  let heroDone = false;
  for (let n = DRAW - 1; n >= 0; n--) {
    const seg = Math.min(NSEG - 1, sg + n), p1 = PR[n], p2 = PR[n + 1], S1 = STAGES[T.st[seg]], pl = T.st[seg] === si ? pal : nPal || pal, tun = T.tun[seg], fogC = tun || inT ? pal.dark : V.fogI, hw = S1.half + TW;
    const y0 = Math.max(0, Math.ceil(p2.Y - .5)), y1 = Math.min(H, Math.ceil(p1.Y - .5)), dy = p1.Y - p2.Y;
    for (let y = y0; y < y1; y++) { const k = clamp((y + .5 - p2.Y) / dy, 0, 1), s = lerp(p2.s, p1.s, k), z = FOC / s; groundRow(y, lerp(p2.X, p1.X, k), s, z, camZ + z, seg, pl, S1, fogLv(z), fogC); }
    if (S1.void && !tun) for (const sd of [-1, 1]) { wall(p1, p2, sd * (S1.half + 2.5), .5, .5, 'w_neon', pl, 'neon', seg, fogC); }
    if (tun) { for (const sd of [-1, 1]) wall(p1, p2, sd * hw, TH, TH, S1.tunW || 'w_tunnel', pl, S1.tunW ? 'wall' : 'tun', seg, fogC); ceiling(p1, p2, hw, pl, seg, fogC); }
    else { const L = T.wL[seg], R = T.wR[seg], L2 = T.wL[seg + 1], R2 = T.wR[seg + 1]; for (const [w, w2, sd] of [[L, L2, -1], [R, R2, 1]]) if (w) wall(p1, p2, sd * (S1.half + w.off), w.h, w2 ? w2.h : w.h, w.tex, pl, w.tex === 'w_rail' ? 'rail' : w.tex === 'w_neon' ? 'neon' : 'wall', seg, fogC); }
    if (tun && !T.tun[seg - 1] && n > 0) portal(p1, hw, pl, S1, seg, fogC);
    const pp = T.props[seg]; if (pp && p1.z > 3.3) { const fg = fogLv(p1.z) * 16; for (const q of pp) if (!q.gone) { const X = p1.X + q.x * p1.s; if (q.s.solid && !q.s.o.fly && p1.s > 5 * K && !S1.void) groundShadow(X, p1.Y, Math.min(60 * K, q.s.wm * .32 * p1.s), Math.min(3 * K, p1.s * hd(.06, .11)) | 0); drawSpr(q.s, X, p1.Y - (q.y || 0) * p1.s, q.s.wm * p1.s, q.flip, fogC, fg); } }
    const l = bins[n]; if (l.length > 1) l.sort((a, c) => c.z - a.z);
    for (const it of l) { const z = it.z - camZ; if (z < CARZ && !heroDone) { heroDone = true; o.hero(); } if (z < 3.2) continue; const k = clamp((it.z / SEG) - sg - n, 0, 1), s = FOC / z, X = CX + (lerp(p1.wx, p2.wx, k) + it.x - V.camX) * s, wy = lerp(T.y[seg], T.y[seg + 1], k), Y = hor + (camY - wy) * s; it.draw(X, Y, s, fogLv(z) * 16, fogC, it, z); }
    if (!heroDone && (n - fr) * SEG <= CARZ) { heroDone = true; o.hero(); }
  }
}
const curveAt = s => T.curve[Math.min(NSEG, s)] * .0009 * SEG * SEG / 2.6;
