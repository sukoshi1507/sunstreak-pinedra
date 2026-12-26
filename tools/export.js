// Runs in the browser game (#dev): its textures, palettes, backdrops, sprites and road as one file for the C renderer,
// (tools/export.sh runs it in parts: PART is head, ref or the number of a share of the sprites, SPARTS how many shares)
// and reference pictures of the road to compare with.
const parts = [], F = {}, b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return 'data:,' + btoa(s); };
const I = v => parts.push(new Uint8Array(Int32Array.of(v | 0).buffer)), D = v => parts.push(new Uint8Array(Float64Array.of(v || 0).buffer)), B = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); parts.push(u.slice()); if (u.length & 3) parts.push(new Uint8Array(4 - (u.length & 3))); };
const join = l => { const o = new Uint8Array(l.reduce((a, b) => a + b.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
const mats = [...new Set([...Object.keys(TEX), 'void', 'wall', 'rail', 'neon', 'tun', ...STAGES.flatMap(s => s.keys.flatMap(k => Object.keys(k.m)))])], id = n => mats.indexOf(n);
const names = Object.keys(P), all = names.map(n => ['P:' + n, () => P[n].build()]);
for (let y = -3; y <= 3; y++) for (let p = -1; p < 2; p++) for (let f = 0; f < 4; f++) for (let k = 0; k < 2; k++) all.push([`h:${y},${p},${f},${k}`, () => heroSprite(y, p, f, k)]);
for (let i = 0; i < 16; i++) all.push(['t:' + i, () => tumbleSprite(i)], ['s:' + i, () => spinSprite(i)]); all.push(['S:2', () => spinSprite(2, false)]);
for (const type of new Set(STAGES.flatMap(s => s.types))) for (const c of type === 'ducks' ? ['red', 'blue', 'teal'] : type === 'sub' ? ['yellow', 'orange', 'teal', 'pink'] : ['blue', 'yellow', 'teal', 'white', 'purple', 'orange', 'green', 'pink', 'black']) for (let v = -3; v <= 3; v++) all.push([`c:${type}${c}${v}`, () => trafficSprite(type, c, v)]);
if (HD) all.push(['hdk', () => KAIJU.build()]);
if (PART === 'head') {
I(HD ? 0x48445453 : 0x4b525453); D(SEG); I(SEC_LEN); I(START); I(TOTAL); I(NSEG); I(NST);
I(mats.length); for (const n of mats) { const t = TEX[n]; I(t ? 1 : 0); if (!t) continue; D(t.sc); D(t.water); I(t.shore || n === 'wet' ? 1 : 0); I(t.hard ? 1 : 0); for (const m of t.m) B(m); }
for (const n of ['road', 'sea', 'wall', 'rail', 'neon', 'tun', 'w_rail', 'w_neon', 'w_tunnel', 'w_bamboo', 'w_city', 'w_ice', 'w_cliff']) I(id(n));
const stars = HD ? STARS2 : STARS; I(stars.length); for (const s of stars) s.forEach(D);
STAGES.forEach((S, si) => {
  D(S.half); I((S.wet ? 1 : 0) | (S.glass ? 2 : 0) | (S.ice ? 4 : 0) | (S.void ? 8 : 0) | (S.name === 'THE ABYSS' ? 16 : 0) | (S.name === 'NEON CITY' ? 32 : 0) | (S.kaiju ? 64 : 0) | (S.erupt ? 128 : 0)); I(S.tunW ? id(S.tunW) : -1);
  for (const c of S.secs) for (const l of [c.L, c.R]) { I(l.length); for (const [w, m] of l) { D(w); I(id(m)); } }
  I(S.layers.length); for (const l of S.layers) { const L = layerOf(l); D(l.p); D(l.drift); I(Math.round(l.y)); I(L.h); B(L.d); }
  for (let q = 0; q <= 144; q++) { const p = blendKey(S, q / 144); p.sky.flat().forEach(D); p.fog.forEach(D); [p.stars, p.aurora, p.rays].forEach(D); I(p.sun ? 1 : 0); if (p.sun) { [...p.sun.a, ...p.sun.b, p.sun.y, p.sun.r].forEach(D); I(p.sun.k); }
    B(Uint32Array.from([p.fogP, p.dark, p.rum[0], p.rum[1], p.line])); S.layers.forEach((_, k) => { const a = p.L[k], b = p.L2[k] || a; B(Uint32Array.from([0, ...Array.from({ length: LN() }, (_, i) => a[i]), ...Array.from({ length: LN() + 1 }, (_, i) => b[Math.min(i, b.length - 1)])])); });
    B(Uint32Array.from(mats.flatMap(m => { const a = p.m[m] || p.m.road; return [...a[0], ...a[1]]; }))); }
});
B(T.curve); B(T.y); B(T.st); B(T.sec); B(T.tun); for (const w of [T.wL, T.wR]) for (let i = 0; i <= NSEG; i++) { const q = w[i]; I(q ? id(q.tex) : -1); if (q) { D(q.off); D(q.h); } }
F['head.bin'] = b64(join(parts)); F['mats.json'] = 'data:,' + btoa(JSON.stringify(mats)); parts.length = 0; I(all.length); F['count.bin'] = b64(join(parts)); parts.length = 0;
for (let i = 0; i <= NSEG; i++) { const l = T.props[i] || []; I(l.length); for (const q of l) { I(names.findIndex(n => P[n] === q.s)); D(q.x); D(q.y); I(q.flip ? 1 : 0); } }
F['props.bin'] = b64(join(parts)); return { files: F }; }
if (PART !== 'ref') {
for (let q = +PART; q < all.length; q += SPARTS) { const [n, f] = all[q]; I(q); const at = parts.push(0) - 1; const s = f(), nb = new Uint8Array(32); for (let i = 0; i < n.length; i++) nb[i] = n.charCodeAt(i); B(nb); I(s.mw); I(s.mh); D(s.wm); D(s.off); I(s.lift); I((s.solid ? 1 : 0) | (s.o.fly ? 2 : 0) | (HD && s.wx === 1.3 ? 4 : 0)); I(s.pint.length); B(s.pint); B(s.mi);  parts[at] = new Uint8Array(Int32Array.of(parts.slice(at + 1).reduce((a, b) => a + b.length, 0)).buffer); }
F['spr' + PART + '.bin'] = b64(join(parts)); return { files: F }; }
// reference: position, head, time, then the native picture
const ref = []; const f64 = (...v) => ref.push(new Uint8Array(Float64Array.from(v).buffer)); let n = 0;

for (let st = 0; st < NST; st++) for (const f of [.04, .3, .55, .8, .97]) { const pos = (START + (st + f) * 3 * SEC_LEN) * SEG + 1.3, x = [0, 1.5, -2][n % 3], time = 3 + n * 1.7, hor = U(84 + [0, 4, -5][n % 3]); V.head = pos * .02 + st * 90; V.time = time; renderWorld({ pos, x, hor, items: [], hero() { } }); f64(pos, x, V.head, time, hor); ref.push(new Uint8Array(fb.buffer.slice(0))); n++; }
F['ref.dat'] = b64(join(ref)); return { files: F };
