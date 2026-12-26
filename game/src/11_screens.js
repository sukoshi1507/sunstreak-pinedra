// ---------------------------------------------------------------- what goes on top of the road: car, weather, HUD, menus
const WHITE = 0xffffffff, BLACK = 0xff000000, YEL = 0xff30e8ff, CYAN = 0xfffff080, PINK = 0xffc070ff, INKB = 0xff301018;
const NUM = { h: 21, t: 4, sx: .82, shear: .12, grad: ['#fff8a0', '#ffe030', '#ff9010'], ol: '#401008', sh: [2, 2, '#180410'] }, NUMR = { ...NUM, grad: ['#ffe0d0', '#ff5040', '#c01030'] };
const CHROME = { grad: ['#2060e0', '#60b0ff', '#f0ffff', '#ffffff', '#802060', '#f05080', '#ffb060', '#fff0a0'], ol: '#200830', hard: 1 };
const LOGO = { h: 42, t: 9, sx: .8, shear: .26, gap: 2, grad: ['#fff8c0', '#ffe860', '#ffc038', '#ff8830', '#ffffff', '#ff5868', '#e83088', '#a02098', '#5818a0'], ol: '#ffffff', ol2: '#180830', sh: [3, 3, '#180830'] };
const dark = () => STAGES[V.stage].wet || V.tunnel || V.pal.stars > .4 || STAGES[V.stage].name === 'THE ABYSS' && V.prog > .55;
function drawHero() {
  if (G.tapeView != null) return;
  const p = Pl, s = FOC / CARZ, X = Math.round(CX + (p.x - V.camX) * s), base = U(197), S = STAGES[V.stage];
  if (dark() && !p.crash) for (let y = Math.max(V.hor + U(14), U(104)); y < U(176); y++) { const k = (y - V.hor) / U(92), w = (30 + k * 42) * K; for (let x = X - w | 0; x < X + w; x++) if (x >= 0 && x < W) { const d = 1 - Math.abs(x - X) / w; if (bay(x, y) < d * 52 * (1 - Math.abs(k - .45))) fb[y * W + x] = mixc(fb[y * W + x], 0xffb0f0ff, 52); } }
  if (p.crash) {
    const t = p.crash, k = clamp(t / 1.5, 0, 1), hop = Math.abs(Math.sin(k * Math.PI * 2.5)) * (1 - k) * 74 * K; groundShadow(X, U(192), U(46) - hop * .2, U(4)); const f = t < 1.5 ? Math.floor(t * 13) % 16 : 0; if (t < 1.5) { const sp = tumbleSprite(f); drawSpr(sp, X, base + U(26) - hop, U(200), p.cx > 0, 0, 0); } else drawSpr(spinSprite(2, false), X, base - 1, U(200), 0, 0, 0);
    for (const [sp, dx, d] of [[P.driver, G.fly.dx, 0], [P.dog, G.fly.ex, .12]]) { const u = clamp((t - d) / 1.35, 0, 1), y = (186 - Math.sin(u * Math.PI) * 96 + u * 4) * K, x = X + dx * u * K; if (t > d) { groundShadow(x, U(190), U(9), U(2)); drawSpr(sp, x, y, U(32), Math.floor(u * 6) & 1 && u < 1, 0, 0); if (u >= 1) for (let i = 0; i < 4; i++) { const a = t * 5 + i * 1.57; const sx = x + Math.cos(a) * 13 * K | 0, sy = y + (Math.sin(a) * 3 - 36) * K | 0; if (HD) { dot(sx, sy, 2, YEL); dot(sx, sy, 1, WHITE); continue; } px(sx, sy, YEL); px(sx + 1, sy, YEL); px(sx - 1, sy, YEL); px(sx, sy - 1, WHITE); px(sx, sy + 1, WHITE); } } } return;
  }
  const by = base - Math.round(p.h * 26 * K) + (p.v > 4 && !p.h ? ((p.off ? G.frame >> 1 : G.frame >> 3) & 1 ? (p.off ? -2 : p.v > 60 ? -1 : 0) : 0) : 0);
  groundShadow(X, U(193), U(45 - Math.round(p.h * 6)), U(4));
  if (p.spin) { drawSpr(spinSprite(Math.floor(p.spin) % 16), X, by - 1, U(200), 0, 0, 0); return; }
  if (S.wet || S.glass) for (let y = by - 2; y < H; y++) for (const o of [-U(29), U(29)]) for (let x = -U(11); x < U(12); x++) { const q = X + o + x + (Math.sin(y * 1.7 + V.time * 14) * 1.6 * K | 0); if (q >= 0 && q < W && y >= 0 && bay(q, y) < 34) fb[y * W + q] = mixc(fb[y * W + q], p.brake ? 0xff4060ff : 0xff2828d0, 150); }
  const yaw = clamp(Math.round(p.st * 2 + (p.skid === 1 ? Math.sign(p.st) * .6 : 0)), -3, 3), pt = p.slope > .12 ? -1 : p.slope < -.12 ? 1 : 0; drawSpr(heroSprite(yaw, pt, Math.floor(p.ph) & 3, p.brake ? 1 : 0), X, by + U(2), U(132), 0, V.tunnel ? V.pal.dark : 0, V.tunnel ? (Math.floor(V.camZ / 6) & 1 ? 40 : 90) : 0);
  if (p.shift > .05 && p.gear > 2 && !G.demo) for (const o of [-20, -14, 14, 20]) { if (HD) { const L = 7 + (G.frame * 7 % 9); for (let i = 0; i < L; i++) dot(X + U(o), by - 12 + i, i < 3 ? 2 : i < L * .7 ? 1 : 0, i < 4 ? WHITE : i < 8 ? 0xff40e0ff : 0xff2060ff); continue; } const fx = X + o, L = 4 + (G.frame * 7 % 5); for (let i = 0; i < L; i++) { px(fx, by - 8 + i, i < 2 ? WHITE : i < 4 ? 0xff40e0ff : 0xff2060ff); px(fx + 1, by - 8 + i, i < 2 ? 0xffffe0a0 : 0xff2080ff); } }
}
function drawItem(X, Y, s, fg, fogC, it, z) {
  if (it.tourMark) return tourMarker(X,Y,s,it,z);
  if (it.challenge) return challengeDrawItem(X, Y, s, fg, fogC, it, z);
  if (it.draw === drawGhost) return drawGhost(X, Y, s, fg, fogC, it, z);
  if (it.type) { const vw = clamp(Math.round((it.x - V.camX) / z / .23), -3, 3), sp = HD ? trafficView(it.type, it.col, vw, z) : trafficSprite(it.type, it.col, vw), S = STAGES[V.stage]; if (!sp) return; groundShadow(X, Y, it.w * s, Math.max(1, s * .05) | 0); if (S.wet && s > 5 * K) for (let y = Y | 0; y < Math.min(H, Y + s * .7); y++) for (const o of [-1, 1]) for (let x = -s * .16; x < s * .16; x++) { const q = X + o * it.w * .72 * s + x + Math.sin(y * 2 + V.time * 9) | 0; if (q >= 0 && q < W && y >= 0 && bay(q, y) < 26) fb[y * W + q] = mixc(fb[y * W + q], 0xff2828e0, 130); } drawSpr(sp, X + sp.off * s, Y, sp.wm * s, 0, fogC, fg); return; }
  if (it.hide) return; if (it.boom && it.t) { for (let i = 0; i < 6; i++) if (fxr() < .3) P_({ x: 160 + (X - CX) / K, y: Y / K - 4, vx: fxr.range(-50, 50), vy: fxr.range(-80, -20), g: 160, life: .5, c: fxr.pick([0xff20a0ff, 0xff60f0ff, 0xff1040e0]) }); it.boom = it.t > 9 ? 0 : 1; }
  if (!it.s.o.fly || it.y < 6) groundShadow(X, Y, it.s.wm * .28 * s, Math.max(0, s * .05) | 0); drawSpr(it.s, X, Y - it.y * s, it.s.wm * s, it.flip, fogC, fg);
}
// ---- weather
const WX = Array.from({ length: 150 }, () => ({ x: fxr() * 320, y: fxr() * 200, z: fxr.range(.4, 1), p: fxr() * 6 }));
const WX2 = (r => Array.from({ length: 300 }, () => ({ x: r() * 640, y: r() * 360, z: r.range(.4, 1), p: r() * 6 })))(RNG(78));
function weather() {
  // La météo du Tour dispose de son propre générateur. Le nombre de gouttes
  // ne doit pas influencer le comportement des véhicules au prochain virage.
  const climate = G.state==='race' ? G.tour?.climate : null;
  const rnd = climate ? climate.rng : fxr;
  const S = STAGES[V.stage], k = climate ? climate.kind : S.fx, sp = Pl.v / VMAX, cv = T.curve[segAt(Pl.pos)] * sp; if (V.tunnel || k === 'flare') return; const ins = clamp(Math.min(V.prog * 30, (1 - V.prog) * 30), .15, 1), n = { petals: 70, snow: 150, rain: 120, embers: 60, bubbles: 60, space: 46, dust: 26 }[k] * ins * (climate ? climate.density : 1) * (HD ? 2 : 1) | 0;
  for (let i = 0; i < n; i++) {
    const q = (HD ? WX2 : WX)[i], ox = (q.x - CX) / CX, z = q.z; let dx = ox * sp * 3.4 * z - cv * .3, dy = 0, c = WHITE;
    if (k === 'petals') { dx += Math.sin(V.time * 2 + q.p) * .5 + .3; dy = .5 * z + sp * z * 1.3; c = i % 3 ? 0xffd0b8ff : 0xfff0e8ff; } else if (k === 'snow') { dx += Math.sin(V.time * 1.5 + q.p) * .3; dy = .6 * z + sp * z * 1.7; c = z > .7 ? WHITE : 0xfff0d8c0; } else if (k === 'rain') { dy = 6.5 * z; dx = dx * 1.2 - .8; c = z > .75 ? 0xffe0b0a0 : 0xffa07060; } else if (k === 'embers') { dx += Math.sin(V.time * 3 + q.p) * .6; dy = -.8 * z + sp * z * .8; c = i % 3 ? 0xff2080ff : 0xff60e0ff; } else if (k === 'bubbles') { dy = -.9 * z; dx += Math.sin(V.time * 3 + q.p) * .4; c = 0xfffff0c0; } else if (k === 'space') { dx *= 2; dy = (q.y - V.hor) / U(90) * sp * 4 * z; c = i & 1 ? 0xffffd0f0 : 0xfffff0c0; } else { dx -= 1.2; dy = Math.sin(q.p + V.time) * .2 + sp * .5; c = i & 1 ? 0xff70a0d8 : 0xff90c0f0; }
    if (HD) { dx *= K; dy *= K; } q.x += dx; q.y += dy; if (q.x < -4 || q.x > W + 4 || q.y < -6 || q.y > H + 4) { q.x = rnd() * W; q.y = k === 'bubbles' || k === 'embers' ? U(90) + rnd() * U(110) : sp > .5 && k !== 'rain' ? rnd() * U(120) : -4; if (k === 'space') { q.x = CX + rnd.range(-70, 70) * K; q.y = V.hor + rnd.range(-30, 30) * K; } }
    const x = Math.round(q.x), y = Math.round(q.y); if (HD) { // finer flakes and drops, never bigger pixels
      if (k === 'rain') { for (let j = 0; j < 11 * z; j++) px(x + (dx * j / 12 | 0), y + j, c); if (y > 230 && rnd() < .08) { px(x - 2, y, WHITE); px(x + 2, y, WHITE); px(x - 1, y - 1, c); px(x + 1, y - 1, c); } }
      else if (k === 'petals') { const t = V.time * 6 + q.p | 0, a = t & 1, r = z > .8 ? 3 : z > .6 ? 2 : 1; for (let j = 0; j < r; j++) { px(x + j, y + (a ? j >> 1 : 0), c); px(x + j, y + 1 + (a ? j >> 1 : 0), j ? c : 0xffb890f0); if (r > 2 && t & 2) px(x + j, y - 1, 0xffffffff); } }
      else if (k === 'snow') { if (z > .88) dot(x, y, 2, c); else if (z > .62) dot(x, y, 1, c); else px(x, y, c); }
      else if (k === 'bubbles') { const r = z > .85 ? 4 : z > .65 ? 3 : 1; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r + 1 && d > (r - 1) * (r - 1)) px(x + i, y + j, c); } px(x - (r >> 1), y - (r >> 1), WHITE); }
      else if (k === 'space' && sp > .5) { for (let j = 0; j < 8 * z; j++) px(x - Math.round(dx * j * .16), y - Math.round(dy * j * .16), c); }
      else if (z > .75) dot(x, y, 1, c); else px(x, y, c); continue; }
    if (k === 'rain') { for (let j = 0; j < 5 * z; j++) px(x + (dx * j / 6.5 | 0), y + j, c); if (y > 130 && rnd() < .05) { px(x - 1, y, WHITE); px(x + 1, y, WHITE); } } else if (k === 'petals') { px(x, y, c); if (z > .6) px(x + 1, y + ((V.time * 6 + q.p | 0) & 1), c); if (z > .85) px(x, y + 1, 0xffb890f0); } else if (k === 'snow') { px(x, y, c); if (z > .7) { px(x + 1, y, c); if (z > .88) { px(x, y + 1, c); px(x + 1, y + 1, c); } } } else if (k === 'bubbles') { px(x, y, c); if (z > .7) { px(x + 2, y, c); px(x + 1, y - 1, c); px(x + 1, y + 1, 0xffd0c080); px(x, y, WHITE); } } else if (k === 'space' && sp > .5) { for (let j = 0; j < 4 * z; j++) px(x - Math.round(dx * j * .3), y - Math.round(dy * j * .3), c); } else px(x, y, c);
  }
}
function particles(dt) {
  const L = G.parts; for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.t += dt; if (p.t > p.life) { L.splice(i, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.life, x = Math.round(UX(p.x)), y = Math.round(U(p.y)); if (p.puff) { const r = (2 + (1 - k) * 8) * K; for (let j = -r | 0; j <= r; j++) for (let q = -r | 0; q <= r; q++) if (q * q + j * j <= r * r && bay(x + q, y + j) < k * 46) px(x + q, y + j, j + q < -r * .5 ? mixc(p.c, WHITE, 120) : p.c); } else if (p.back && k < .4 && (G.frame + i) & 1) continue; else if (HD) { dot(x, y, p.r ? 2 : 1, p.c); if (p.r) px(x, y, WHITE); } else { px(x, y, p.c); if (p.r) { px(x + 1, y, p.c); px(x, y + 1, p.c); px(x + 1, y + 1, p.c); } } }
}
function flare() { // stepped lens flare, only when the sun is in view
  if (V.sunX < 10 || V.sunX > W - 10 || V.tunnel || STAGES[V.stage].fx !== 'flare' || !V.pal.sun || V.pal.sun.k === 2) return; const dx = CX - V.sunX, dy = U(96) - V.sunY; for (const [k, r1, c, l] of [[.5, 7, 0xff80e0ff, 10], [.85, 3, 0xffffff90, 20], [1.25, 12, 0xffff90c0, 8], [1.6, 5, 0xff90ffb0, 14], [2.05, 17, 0xffd0a0ff, 6]]) { const r = U(r1), x0 = V.sunX + dx * k | 0, y0 = V.sunY + dy * k | 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j; if (d <= r * r && bay(x0 + i, y0 + j) < (d > (r - 1.5) ** 2 ? l * 2.4 : l)) { const X = x0 + i, Y = y0 + j; if (X >= 0 && X < W && Y >= 0 && Y < H) fb[Y * W + X] = mixc(fb[Y * W + X], c, 150); } } }
}
// ---- the world, plus everything alive in it
function drawScene() {
  V.time = G.clock; const sg = segAt(Pl.pos), sl = (T.y[Math.min(NSEG, sg + 13)] - T.y[sg]) / 52; G.hor = lerp(G.hor, clamp(86 + sl * 62, 54, 112), .09); const items = [...G.traffic.filter(c => c.z > Pl.pos + 3), ...G.actors].map(c => { c.draw = drawItem; return c; });
  if (G.tour) tourItems(items);
  if (G.challenge) challengeItems(items);
  else if (G.sprint?.ghost) addGhost(G.sprint, items);
  renderWorld({ sky:G.tour?climateSky:null, pos: Pl.pos, x: Pl.x, hor: Math.round(G.hor * K), items, hero: drawHero, lift: Pl.h * .35 });
  if(G.tour) climateOverlay();
  weather();
  if(!G.tour?.climate?.night && !(G.tour?.climate?.density > .2)) flare();
  particles(DT); if (HD) trafficPump(2.5);
  if (G.shake > 0) { const a = Math.ceil(G.shake * 5 * K), dy = Math.round(Math.sin(G.frame * 2.1) * a), dx = Math.round(Math.cos(G.frame * 1.7) * a * .6); if (dy || dx) { backB.set(fb); for (let y = 0; y < H; y++) { const sy = clamp(y + dy, 0, H - 1); for (let x = 0; x < W; x++) fb[y * W + x] = backB[sy * W + clamp(x + dx, 0, W - 1)]; } } }
  if (G.flash > 0) { const l = G.flash * 60; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bay(x, y) < l) fb[y * W + x] = WHITE; }
}
const pad = (n, l) => String(Math.floor(n)).padStart(l, '0'), O = { sh: INKB }, OL = { ol: INKB };
function hud() {
  const p = Pl;
  if (G.challenge) challengeHud();
  else if (G.sprint) sprintHud();
  else {
  const low = G.time < 10 && G.state === 'race'; text('TIME', 8, 5, low && G.frame & 16 ? 0xff5050ff : YEL, { ...OL, a: 'l' }); blit(big(pad(Math.max(0, Math.ceil(G.time)), 2), low ? NUMR : NUM), U(5), U(11));
  text('SCORE', 160, 5, CYAN, { ...OL, align: .5 }); text(pad(G.score, 8), 160, 14, WHITE, { ...OL, align: .5 });
  text(`STAGE ${G.stage + 1}`, 312, 5, PINK, { ...OL, align: 1, a: 'r' }); if (HD) progress(p); else { const x = 246, y = 16, w = 66, pr = clamp((p.pos / SEG - START - G.stage * 3 * SEC_LEN) / (3 * SEC_LEN), 0, 1); rect(x - 1, y - 1, w + 2, 6, INKB); rect(x, y, w, 4, 0xff604038); for (let i = 0; i < pr * w; i++) { rect(x + i, y, 1, 4, i % 2 ? 0xff40c0ff : 0xff30e0ff); } for (const k of [1, 2]) rect(x + w * k / 3 | 0, y - 1, 1, 6, WHITE); const cx = x + pr * w | 0; rect(cx - 2, y - 2, 5, 3, 0xff3030f0); rect(cx - 1, y - 3, 3, 1, 0xff3030f0); }
  }
  const kmh = Math.round(p.v * KMH), n = 22, lit = Math.round(p.rpm * n); for (let i = 0; i < n; i++) { const h = 3 + (i * .34 | 0), on = i < lit, c = i > 18 ? 0xff3838ff : i > 14 ? 0xff30b0ff : 0xff70f070; if (HD) rect(14 + i * 6, 310 - h * 2, 4, h * 2, on ? c : 0xff483038); else rect(8 + i * 3, 172 - h, 2, h, on ? c : 0xff483038); } blit(big(String(kmh), { h: 17, t: 3, sx: .85, shear: .14, grad: ['#ffffff', '#c0e8ff', '#60a0ff'], ol: '#101840', sh: [1, 2, '#080818'] }), U(50) - big(String(kmh), { h: 17, t: 3, sx: .85, shear: .14, grad: ['#ffffff', '#c0e8ff', '#60a0ff'], ol: '#101840', sh: [1, 2, '#080818'] }).w, U(173)); text('KM/H', 51, 184, CYAN, { ...OL, a: 'l' }); text(`GEAR ${p.gear}`, 51, 175, YEL, { ...OL, a: 'l' });
  if(G.tour) tourHud();
  if (G.nearT > 0 && G.combo > 1) text(`COMBO X${G.combo}`, 312, 186, G.frame & 8 ? YEL : WHITE, { ...OL, align: 1, a: 'r' });
  for (const m of G.msgs) { m.t += DT; if (m.small) { const y = 118 - Math.min(10, m.t * 60 | 0); text(m.s, 160, y, G.frame & 4 ? YEL : WHITE, { ...OL, align: .5 }); } else { const k = Math.min(1, m.t * 6), out = Math.max(0, m.t - m.d + .2) * 5, x = 160 + Math.round((1 - k) * 260 - out * 300); bigC(m.s, x, 44, { h: 25, t: 5, sx: .8, shear: .2, grad: ['#ffffff', '#fff080', '#ffb020', '#ff6020'], ol: '#401008', sh: [2, 2, '#200410'] }); if (m.sub && (G.frame >> 3) % 3) text(m.sub, x, 76, CYAN, { ...OL, align: .5 }); } } G.msgs = G.msgs.filter(m => m.t < m.d);
  if (G.banner > 0) { G.banner -= DT; const t = 4.2 - G.banner, k = smooth(clamp(t * 2.4, 0, 1)), o = smooth(clamp((t - 3.6) * 2.2, 0, 1)), x = 160 - Math.round((1 - k) * 330 - o * 330); shade(0, U(48), W * k, U(44), INKB, 34 * (1 - o)); text(`STAGE ${G.stage + 1}`, 320 - x, 51, YEL, { ...OL, align: .5 }); const nm = STAGES[G.stage].name; bigC(nm, x, 61, { h: 18, t: 3.4, sx: nm.length > 14 ? .7 : .85, shear: .18, ...CHROME, sh: [2, 2, '#100418'] }); text(`NOW PLAYING - ${SONGS['s' + G.stage].name}`, 320 - x, 85, CYAN, { ...OL, align: .5 }); }
}
function lights(t) { // start sequence
  const n = Math.floor(t); if (t < 4.4 && HD) lightsHD(t); else if (t < 4.4) { rect(118, 28, 84, 27, 0xff181018); rect(120, 30, 80, 23, 0xff403038); for (let i = 0; i < 3; i++) { const on = t >= 1 + i, go = t >= 4, c = go ? 0xff50ff60 : on ? (i < 2 ? 0xff3040ff : 0xff30c0ff) : 0xff282028; for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = x * x + y * y; if (d < 84) px(134 + i * 26 + x, 41 + y, d > 64 ? BLACK : (x + 3) ** 2 + (y + 4) ** 2 < 8 && (on || go) ? WHITE : (on || go) && bay(x + 9, y + 9) < 30 && x + y > 3 ? mixc(c, BLACK, 60) : c); } } }
  if (t < 1) return; if (t < 4) bigC(t < 2 ? 'GET READY' : String(4 - n), 160, 66, { h: t < 2 ? 22 : 34, t: t < 2 ? 4 : 8, sx: .85, shear: .16, grad: ['#ffffff', '#ffe860', '#ff9020', '#f04060'], ol: '#300818', sh: [2, 2, '#180410'] }); else if (t < 5) bigC('GO!', 160, 62, { h: 38, t: 8, sx: .9, shear: .2, grad: ['#f0ffe0', '#a0ff60', '#20c060'], ol: '#083018', sh: [3, 3, '#041810'] });
}
const panel = (x, y, w, h, c, l) => shade(UX(x), U(y), U(w), U(h), c, l);
function progress(p) { // HD stage bar, right-hand corner
  const x = 508, y = 30, w = 118, pr = clamp((p.pos / SEG - START - G.stage * 3 * SEC_LEN) / (3 * SEC_LEN), 0, 1), cx = x + Math.round(pr * w); rect(x - 2, y - 2, w + 4, 10, INKB); rect(x, y, w, 6, 0xff604038); for (let i = 0; i < pr * w; i++) { const c = (i >> 1) & 1 ? 0xff40c0ff : 0xff30e0ff; rect(x + i, y, 1, 6, c); px(x + i, y, 0xffa0f8ff); } for (const k of [1, 2]) rect(x + (w * k / 3 | 0), y - 2, 2, 10, WHITE);
  for (let j = 0; j < 7; j++) rect(cx - (6 - j >> 1) - 1, y - 7 + j, (6 - j >> 1) * 2 + 2, 1, j ? 0xff3030f0 : 0xffa0a0ff);
}
function lightsHD(t) { // the gantry lamps, properly round
  rect(236, 48, 168, 52, 0xff181018); rect(239, 51, 162, 46, 0xff504048); rect(241, 53, 158, 42, 0xff302430); for (let i = 0; i < 3; i++) { const on = t >= 1 + i, go = t >= 4, lit = on || go, c = go ? 0xff50ff60 : on ? (i < 2 ? 0xff3040ff : 0xff30c0ff) : 0xff282028; for (let y = -19; y <= 19; y++) for (let x = -19; x <= 19; x++) { const d = x * x + y * y; if (d > 370) continue; const e = (x + 6) * (x + 6) + (y + 7) * (y + 7); px(273 + i * 47 + x, 74 + y, d > 300 ? BLACK : lit && e < 14 ? WHITE : lit && bay(x + 24, y + 24) < 50 - e * .13 ? mixc(c, WHITE, 90) : lit && d > 200 ? mixc(c, BLACK, 70) : !lit && e < 40 ? 0xff504450 : c); } }
}
function logoHD(y) { // speed lines, letters, then a travelling glint
  const b = big('SUNSTREAK', LOGO), x = CX - b.w / 2 | 0, Y = U(y); for (let i = 0; i < 4; i++) { const w = 600 - i * 56, c = [0xff3070ff, 0xff4090ff, 0xff40c0ff, 0xff90f0ff][i], yy = Y + 92 + i * 6, off = (V.time * 170 | 0) % 64; for (let q = 0; q < w; q++) for (let j = 0; j < 4 - i; j++) if (bay(q - off, yy + j) > 60 - Math.min(60, (w - q) * .35)) px(16 + i * 18 + q, yy + j, c); } blit(b, x, Y);
  const g = (V.time * 240) % 1300 | 0, ed = ink(LOGO.ol2); for (let j = 0; j < b.h; j++) for (let i = 0; i < 13; i++) { const q = g - (j >> 1) + i, c = q >= 0 && q < b.w ? b.p[j * b.w + q] : 0; if (c && c !== ed && (i > 2 && i < 10 || bay(q, j) < 32)) px(x + q, Y + j, WHITE); }
}
const MENU = () => [store.d.reached ? `START  < STAGE ${G.sel + 1} >` : 'START GAME', `SPRINT  < STAGE ${(G.sprintSel || 0) + 1} >`, `RESOLUTION  ${HD ? '640X360 HD' : '320X200'}`, `CRT DISPLAY  ${store.d.crt ? 'ON' : 'OFF'}`, `MUSIC  ${'|'.repeat(store.d.mus)}${'.'.repeat(10 - store.d.mus)}`, `SOUND  ${'|'.repeat(store.d.sfx)}${'.'.repeat(10 - store.d.sfx)}`, `BONUS < ${arcadeNames[G.arcade || 0]} >`, 'GRAND TOUR'];
function logo(y) { if (HD) return logoHD(y); const b = big('SUNSTREAK', LOGO), x = 160 - b.w / 2 | 0; for (let i = 0; i < 3; i++) { const w = 300 - i * 34, c = [0xff3070ff, 0xff40b8ff, 0xff90f0ff][i], yy = y + 51 + i * 4, off = (V.time * 90 | 0) % 40; for (let q = 0; q < w; q++) for (let j = 0; j < 3 - i; j++) if (bay(q - off, yy) > 60 - Math.min(60, (w - q) * .7)) px(8 + i * 10 + q, yy + j, c); } blit(b, x, y); const g = (V.time * 130) % 700 | 0; for (let j = 0; j < b.h; j++) for (let i = 0; i < 7; i++) { const q = g - (j >> 1) + i; if (q >= 0 && q < b.w && b.p[j * b.w + q] && b.p[j * b.w + q] !== 0xff300818) px(x + q, y + j, WHITE); } }
function titleScreen() {
  drawScene(); const t = G.t; shade(0, 0, W, U(10), BLACK, 32); logo(t < .8 ? Math.round(-70 + smooth(t / .8) * 92) : 22);
  if (!G.page && G.menu === 6 && (G.arcade || 0) < 4) {
    const i = G.arcade || 0;
    rect(0,0,W,U(14),INKB);
    medalLine(i, arcadeBest(i), 3, true);
  }
  if (G.page === 1) { panel(50, 84, 220, 92, INKB, 46); text('BEST DRIVERS', 160, 90, YEL, { ...O, align: .5 }); store.d.scores.forEach(([n, s, st], i) => { const y = 104 + i * 13, c = [YEL, WHITE, WHITE, WHITE, WHITE][i]; text(`${i + 1}`, 66, y, PINK, O); text(n, 84, y, c, O); text(pad(s, 8), 196, y, c, { ...O, align: 1 }); text(st > 8 ? 'ALL CLEAR' : `STAGE ${st}`, 258, y, CYAN, { ...O, align: 1 }); }); if (G.frame & 32) text('PRESS ENTER', 160, 184, WHITE, { ...OL, align: .5 }); return; }
  if (G.page === 2) { panel(38, 82, 244, 98, INKB, 48); [['ARROWS / WASD', 'STEER, GAS, BRAKE'], ['GAMEPAD', 'STICK, A GAS, B BRAKE'], ['TOUCH', 'LEFT / RIGHT SIDE'], ['C', 'CRT FILTER ON / OFF'], ['P / ESC', 'PAUSE'], ['M', 'MUSIC ON / OFF'], ['H', '320X200 / HD, ON THIS MENU']].forEach(([a, b], i) => { text(a, 48, 87 + i * 13, YEL, O); text(b, 272, 87 + i * 13, WHITE, { ...O, align: 1 }); }); return; }
  panel(66, 87, 188, 93, INKB, 44); MENU().forEach((m, i) => { const y = 91 + tourOrder.indexOf(i) * 11, on = G.menu === i; if (on) rect(UX(69), U(y - 2), U(182), U(12), 0xff702848); text(m, 160, y, on ? (G.frame & 8 ? YEL : WHITE) : 0xffd8c8c8, { ...OL, align: .5 }); if (on) { const a = G.frame >> 3 & 1; if (HD) { for (let j = 0; j < 13; j++) for (let k = 0; k < 7 - Math.abs(6 - j); k++) { px(UX(73) + a * 2 + k, U(y) + j, YEL); px(UX(247) - a * 2 - k, U(y) + j, YEL); } } else for (let j = 0; j < 7; j++) for (let k = 0; k < 4 - Math.abs(3 - j); k++) { px(73 + a + k, y + j, YEL); px(246 - a - k, y + j, YEL); } } }); text(G.menu === 1 ? STAGES[G.sprintSel || 0].name + '   /   SOLO 4.3 KM' : G.menu === 7 ? '5 LEGS   /   8 ROUTES   /   3 BONUSES' : G.menu === 6 ? arcadeTips[G.arcade || 0] : 'BEAT THE CLOCK. EIGHT WORLDS. ONE ROAD.', 160, 184, CYAN, { ...OL, align: .5 });
}
const LET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!.- ';
function entryScreen() { drawScene(); shade(0, 0, W, H, INKB, 40); bigC('GREAT DRIVE', 160, 26, { h: 22, t: 4, sx: .85, shear: .18, ...CHROME }); text(`SCORE ${pad(G.score, 8)}`, 160, 62, YEL, { ...O, align: .5 }); text('ENTER YOUR INITIALS', 160, 78, WHITE, { ...O, align: .5 }); G.ini.forEach((c, i) => { const x = 116 + i * 44; bigC(LET[c] === ' ' ? '-' : LET[c], x, 98, { h: 30, t: 6, sx: .85, grad: i === G.inp ? ['#fff8a0', '#ffe030', '#ff9010'] : ['#c0d0ff', '#6080d0'], ol: '#180830' }); if (i === G.inp && G.frame & 16) rect(UX(x - 14), U(136), U(28), U(3), YEL); }); text('UP / DOWN LETTER    ENTER NEXT', 160, 156, CYAN, { ...O, align: .5 }); }
function goalScreen() {
  drawScene(); const t = G.goalT; if (t > 1) bigC('CONGRATULATIONS', 160, 22, { h: 22, t: 4, sx: .72, shear: .16, grad: ['#ffffff', '#fff080', '#ffb020', '#ff4080'], ol: '#300818', sh: [2, 2, '#180410'] }); const rows = [['TIME LEFT', `${G.left} X 20000`], ['CLOSE CALLS', G.stats.near], ['CARS PASSED', G.stats.pass], ['THINGS SMASHED', G.stats.smash], ['CRASHES', G.stats.crash ? G.stats.crash : 'NONE!  +500000'], ['TOP SPEED', `${G.stats.top | 0} KM/H`]]; if (t > 2) panel(52, 56, 216, 92, INKB, 44); rows.forEach(([a, b], i) => { if (t > 2.4 + i * .5) { text(a, 62, 62 + i * 12, CYAN, O); text(b, 258, 62 + i * 12, WHITE, { ...O, align: 1 }); } }); if (t > 5.6) { text('TOTAL', 62, 137, YEL, O); text(pad(G.score, 8), 258, 137, YEL, { ...O, align: 1 }); } if (t > 8 && G.frame & 32) text('PRESS ENTER', 160, 184, WHITE, { ...OL, align: .5 });
}
const CREDITS = ['SUNSTREAK', '', 'EIGHT WORLDS. ONE ROAD.', '', '', 'AT THE WHEEL', 'YOU', '', 'NAVIGATION AND GOOD VIBES', 'THE DOG', '', 'CATTLE LOGISTICS', 'THE UFO', '', 'SECURITY', 'ONE VERY LARGE REPTILE', '', 'CROWD CONTROL', 'NINE PENGUINS', '', 'SOUNDTRACK', ...['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7'].map(k => SONGS[k].name), '', '', 'NO DUCKS WERE HARMED', '', '', 'THANK YOU FOR PLAYING'];
function creditScreen() { drawScene(); shade(0, 0, W, U(14), BLACK, 64); shade(0, U(186), W, U(14), BLACK, 64); CREDITS.forEach((c, i) => { let y = Math.round(200 + i * 13 - G.t * 15); if (i === CREDITS.length - 1) y = Math.max(y, 92); if (y < 14 || y > 178) return; const hd = CREDITS[i + 1] && CREDITS[i - 1] === ''; if (!i) bigC(c, 160, y - 10, { h: 18, t: 4, sx: .85, shear: .2, ...CHROME }); else text(c, 160, y, hd ? YEL : WHITE, { ...OL, align: .5 }); }); }
function draw() {
  switch (G.state) {
    case 'routeMap': tourDraw(false); break;
    case 'tourFinish': tourDraw(true); break;
    case 'interlude': interludeDraw(); break;
    case 'flight': if(G.interlude?.mode===2)hydroDraw(G.flight);else bonusDraw(G.flight); break;
    case 'bonusResult': if (G.challenge) challengeResult(); else flightResult(); break;
    case 'result': if (G.sprint.rival) rivalFinish(); else sprintResult(); break;
    case 'title': titleScreen(); break; case 'entry': entryScreen(); break; case 'goal': goalScreen(); break; case 'credits': creditScreen(); break;
    case 'ready': if (G.tape) drawTapeStart(Math.round(G.t * 60)); else { drawScene(); hud(); lights(G.t); } break; case 'race': drawScene(); hud(); if (G.t < 1) lights(4 + G.t); break;
    case 'over': drawScene(); hud(); shade(0, 0, W, H, INKB, Math.min(40, G.t * 60)); if (G.t < 2.6) bigC('TIME UP', 160, 74, { h: 36, t: 7, sx: .85, shear: .16, grad: ['#ffffff', '#ff9080', '#e02040', '#700828'], ol: '#200410', sh: [3, 3, '#100208'] }); else { const c = Math.max(0, 9 - Math.floor((G.t - 2.6) * .9)); text(`CONTINUE FROM STAGE ${G.stage + 1}?`, 160, 60, WHITE, { ...OL, align: .5 }); bigC(String(c), 160, 78, { ...NUM, h: 44, t: 9 }); text('ENTER  YES      ESC  NO', 160, 140, CYAN, { ...OL, align: .5 }); } break;
    case 'pause': fb.set(G.snap); shade(0, 0, W, H, INKB, 34); bigC('PAUSED', 160, 60, { h: 26, t: 5, sx: .85, shear: .16, ...CHROME }); ['RESUME', `CRT DISPLAY  ${store.d.crt ? 'ON' : 'OFF'}`, G.tour && G.flight ? 'SKIP BONUS' : 'QUIT TO TITLE'].forEach((m, i) => text(m, 160, 108 + i * 14, i === G.menu ? YEL : WHITE, { ...OL, align: .5 }));
  }
  if (store.warning && ['title','tourFinish','pause','result','bonusResult','goal','over'].includes(G.state)) {
    rect(0, U(181), W, H - U(181), INKB);
    text(store.warning, 160, 186, PINK, { ...OL, align:.5 });
  }
}
