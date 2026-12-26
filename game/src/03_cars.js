// ---------------------------------------------------------------- vehicles: small 3D models rendered to sprites
const RAMPS = {
  red: ['#2a0418', '#5c0820', '#980c24', '#cc1828', '#f03828', '#ff7038', '#ffb070', '#fff0d8'], blue: ['#081040', '#102070', '#1838a0', '#2058d0', '#3088f0', '#58b8ff', '#a0e0ff', '#f0ffff'],
  yellow: ['#482008', '#804008', '#b87008', '#e0a010', '#f8c820', '#ffe450', '#fff498', '#fffff0'], green: ['#042820', '#085030', '#107840', '#18a050', '#38c860', '#78e880', '#b8ffb0', '#f4fff0'],
  white: ['#303850', '#505c78', '#7c88a0', '#a4b0c4', '#c8d0dc', '#e0e8f0', '#f4f8fc', '#ffffff'], purple: ['#200840', '#401068', '#682090', '#9030b8', '#b850d8', '#d880f0', '#f0b8ff', '#fff0ff'],
  teal: ['#042838', '#085060', '#087888', '#10a0a8', '#30c8c0', '#70e8d8', '#b0fff0', '#f0fffc'], orange: ['#381008', '#702008', '#a83c08', '#d86010', '#f88820', '#ffb048', '#ffd890', '#fff8e0'],
  black: ['#080810', '#101420', '#1c2434', '#2c384c', '#485870', '#7088a0', '#a8bcd0', '#f0f8ff'], pink: ['#40082c', '#781048', '#b02068', '#e03c88', '#f868a8', '#ff98c8', '#ffc8e4', '#fff4fa'],
  tyre: ['#08080c', '#101018', '#181820', '#24242e', '#34343e', '#484852'], glass: ['#081828', '#103048', '#185068', '#307890', '#60b0c0', '#b0e8f0', '#f0ffff'], gold: ['#402008', '#805010', '#c08818', '#f0c030', '#fff090', '#ffffe8'],
  skin: ['#784028', '#b06840', '#e09868', '#f8c090', '#ffe0b8'], hair: ['#281008', '#482010', '#703818', '#a05828'], shiba: ['#804010', '#b86820', '#e09038', '#f8b860', '#ffe0a0'], cream: ['#b89870', '#e0c8a0', '#fff0d8', '#fffcf0'], silver: ['#282c38', '#485060', '#788498', '#a8b4c4', '#d8e0e8', '#ffffff'], wood: ['#382010', '#603818', '#885828', '#b07c40', '#d0a060'], cloth: ['#101c48', '#203880', '#3860b8', '#6090e0'],
  scarf: ['#a08008', '#e0c010', '#fff040', '#ffffc0'], brown: ['#281408', '#482810', '#704018', '#986028', '#c08840', '#e0b068', '#f8d8a0']
};
class Mesh {
  constructor() { this.f = []; }
  q(v, m, o) { this.f.push({ v, m, ...o }); return this; } // quad/tri list of [x,y,z]
  box(x0, x1, y0, y1, z0, z1, m, tx = 0, o) { // tx tapers the top
    const a = [x0, y0, z0], b = [x1, y0, z0], c = [x1 - tx, y1, z0 + tx], d = [x0 + tx, y1, z0 + tx], e = [x0, y0, z1], f = [x1, y0, z1], g = [x1 - tx, y1, z1 - tx], h = [x0 + tx, y1, z1 - tx];
    this.q([a, b, c, d], m, o).q([f, e, h, g], m, o).q([e, a, d, h], m, o).q([b, f, g, c], m, o).q([d, c, g, h], m, o).q([a, e, f, b], m, o); return this;
  }
  loft(secs, m) { // secs: [z, [[x,y]...]] half profiles
    const pt = secs.map(([z, p]) => [...p.map(([x, y]) => [-x, y, z]).reverse(), ...p.map(([x, y]) => [x, y, z])]);
    for (let s = 0; s + 1 < pt.length; s++) for (let i = 0; i + 1 < pt[s].length; i++) this.q([pt[s][i], pt[s][i + 1], pt[s + 1][i + 1], pt[s + 1][i]], m, { sm: 1 });
    this.q(pt[0], m); this.q([...pt[pt.length - 1]].reverse(), m); return this;
  }
  sph(x, y, z, rx, ry, rz, m, n = 8) { if (HD) n = Math.round(n * 1.6); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const P = (i, j) => { const a = i / n * Math.PI, b = j / n * TAU; return [x + rx * Math.sin(a) * Math.cos(b), y + ry * Math.cos(a), z + rz * Math.sin(a) * Math.sin(b)]; }; const v = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; this.q(v, m, { nv: v.map(p => { const a = (p[0] - x) / rx, b = (p[1] - y) / ry, c = (p[2] - z) / rz, l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l]; }) }); } return this; }
  wheel(x, y, z, r, w, ph, hub = 'gold') { const n = 14; if (HD) return this.wheelHD(x, y, z, r, w, ph, hub); for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, p = (a, s) => [x + s * w / 2, y + Math.cos(a) * r, z + Math.sin(a) * r]; this.q([p(a, -1), p(a, 1), p(b, 1), p(b, -1)], 'tyre', { sh: ((i + ph) % 4 < 2 ? .7 : .25) }); for (const s of [-1, 1]) { this.q([p(a, s), p(b, s), [x + s * w / 2, y, z]], 'tyre', { sh: .35 }); const h = (a) => [x + s * (w / 2 + .01), y + Math.cos(a) * r * .62, z + Math.sin(a) * r * .62]; this.q([h(a), h(b), [x + s * (w / 2 + .01), y, z]], hub, { sh: (i + ph) % 3 ? .75 : .2 }); } } return this; }
}
Mesh.prototype.wheelHD = function (x, y, z, r, w, ph, hub) { // rounder tyre, tread, rim lip and five spokes
  const n = 28; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = (i + 1) / n * TAU, c = (i + .5) / n * TAU, p = (a, s, R = r) => [x + s * w / 2, y + Math.cos(a) * R, z + Math.sin(a) * R], in_ = (a, s, R) => [x + s * (w / 2 + .01), y + Math.cos(a) * R, z + Math.sin(a) * R]; this.q([p(a, -1), p(a, 1), p(b, 1), p(b, -1)], 'tyre', { sh: ((i + ph * 2) % 8 < 4 ? .72 : .3) }); for (const s of [-1, 1]) { this.q([p(a, s), p(b, s), [x + s * w / 2, y, z]], 'tyre', { sh: .32 }).q([in_(a, s, r * .7), in_(b, s, r * .7), in_(b, s, r * .6), in_(a, s, r * .6)], hub, { sh: .55 + .4 * Math.cos(c - .6), dz: .012 }).q([in_(a, s, r * .6), in_(b, s, r * .6), in_(c, s, 0)], hub, { sh: (i + ph * 1.4) % 5.6 < 2.6 ? .8 : .12, dz: .01 }); } } return this; };
const LV = (() => { const v = [-.45, .78, -.5], l = Math.hypot(...v); return v.map(a => a / l); })();
// view: {yaw, pitch, roll, cam:[x,y,z], f, w, h, cx, hy, ss, y0}
function renderMesh(ms, v) { const g = meshSteps(ms, v); let r; do r = g.next(); while (!r.done); return r.value; }
function* meshSteps(ms, v) { let done = 0; // pauses now and then, so a model can be drawn over several frames
  const ss = v.ss || 4, sk = ss * K, w = Math.round(Math.round(v.w * K) * ss), h = Math.round(Math.round(v.h * K) * ss), col = new Uint8ClampedArray(w * h * 4), zb = new Float32Array(w * h).fill(1e9);
  const cy = Math.cos(v.yaw || 0), sy = Math.sin(v.yaw || 0), cp = Math.cos(v.pitch || 0), sp = Math.sin(v.pitch || 0), cr = Math.cos(v.roll || 0), sr = Math.sin(v.roll || 0), pz = v.pz ?? 2, py = v.py ?? .4;
  const rot = p => { let x = p[0], y = p[1] - py, z = p[2] - pz, t; t = x * cr - y * sr; y = x * sr + y * cr; x = t; t = y * cp - z * sp; z = y * sp + z * cp; y = t; t = x * cy + z * sy; z = -x * sy + z * cy; x = t; return [x, y + py, z + pz]; };
  const rn = n => { const a = rot([n[0], n[1] + py, n[2] + pz]); return [a[0], a[1] - py, a[2] - pz]; };
  const F = ms.f.map(f => { const p = f.v.map(rot), a = p[0], b = p[1], c = p[2]; let n = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])]; const l = Math.hypot(...n) || 1; n = n.map(q => q / l); const to = [v.cam[0] - a[0], v.cam[1] - a[1], v.cam[2] - a[2]]; if (n[0] * to[0] + n[1] * to[1] + n[2] * to[2] < 0) n = n.map(q => -q); return { p, n, f }; });
  const acc = new Map(), KEY = p => p.map(q => Math.round(q * 200)).join();
  for (const g of F) if (g.f.sm) for (const p of g.p) { const k = KEY(p); (acc.get(k) || acc.set(k, []).get(k)).push(g.n); }
  if (HD) yield;
  for (const g of F) {
    if (HD && !(++done & 7)) yield; const r = RAMPS[g.f.m] ? HD ? ramp3(RAMPS[g.f.m].map(hex), RAMPS[g.f.m].length * 2 - 1) : RAMPS[g.f.m].map(hex) : [hex(g.f.m)], N_ = r.length;
    const vs = g.p.map((p, i) => {
      let n = g.n; if (g.f.sm) { let s = [0, 0, 0]; for (const o of acc.get(KEY(p))) if (o[0] * n[0] + o[1] * n[1] + o[2] * n[2] > .72) s = [s[0] + o[0], s[1] + o[1], s[2] + o[2]]; const l = Math.hypot(...s) || 1; n = s.map(q => q / l); } else if (g.f.nv) n = rn(g.f.nv[i]);
      const e = [p[0] - v.cam[0], p[1] - v.cam[1], p[2] - v.cam[2]], el = Math.hypot(...e), d = (n[0] * e[0] + n[1] * e[1] + n[2] * e[2]) / el, ry = e[1] / el - 2 * d * n[1];
      let s = g.f.sh; if (s === undefined) { const df = Math.max(0, n[0] * LV[0] + n[1] * LV[1] + n[2] * LV[2]); s = .16 + df * .52; if (g.f.sm) s += ry > .02 ? .16 * Math.min(1, ry * 1.6) * (1 - df * .5) : -.12; s += Math.pow(Math.max(0, df), 24) * .4; }
      const z = p[2] - v.cam[2]; return [(v.cx + v.f * (p[0] - v.cam[0]) / z) * sk, (v.hy - v.f * (p[1] - v.cam[1]) / z) * sk, z, s];
    });
    for (let i = 1; i + 1 < vs.length; i++) {
      const [A, B, C] = [vs[0], vs[i], vs[i + 1]]; if (A[2] < .2 || B[2] < .2 || C[2] < .2) continue; const ar = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(ar) < 1e-6) continue;
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + .5, Y = y + .5, b = ((X - A[0]) * (C[1] - A[1]) - (Y - A[1]) * (C[0] - A[0])) / ar, c = ((B[0] - A[0]) * (Y - A[1]) - (B[1] - A[1]) * (X - A[0])) / ar, a = 1 - b - c; if (a < -1e-4 || b < -1e-4 || c < -1e-4) continue;
        const iz = a / A[2] + b / B[2] + c / C[2], z = 1 / iz - (g.f.dz || 0), q = y * w + x; if (z >= zb[q]) continue; zb[q] = z;
        const s = a * A[3] + b * B[3] + c * C[3], k = r[clamp(Math.round(s * (N_ - 1)), 0, N_ - 1)]; const o = q * 4; col[o] = k[0]; col[o + 1] = k[1]; col[o + 2] = k[2]; col[o + 3] = 255;
      }
    }
  }
  return { d: col, w, h };
}
function prof(yb, ws, wb, belt, wd, yd, cr = .03) { return [[0, yb], [ws, yb], [wb, yb + (belt - yb) * .45], [wb, belt], [wd + (wb - wd) * .35, belt + (yd - belt) * .7], [wd, yd], [wd * .5, yd + cr * .8], [0, yd + cr]]; }
function heroMesh(ph, st) { // st: brake, flutter phase, crew, blink
  const m = new Mesh(), B = 'red', fl = ph % 4, s1 = Math.sin(ph * 1.57), c1 = Math.cos(ph * 1.57);
  m.loft([[-.02, prof(.40, .84, .95, .66, .88, .80)], [.35, prof(.30, .90, 1.0, .72, .93, .88)], [.85, prof(.42, .92, 1.03, .78, .92, .90)], [1.35, prof(.24, .88, .97, .72, .84, .88)], [1.6, prof(.22, .86, .93, .66, .80, .84, .0)], [2.75, prof(.22, .86, .92, .62, .80, .76, .0)], [3.4, prof(.34, .88, 1.0, .64, .80, .70)], [3.95, prof(.24, .84, .95, .52, .74, .56)], [4.35, prof(.22, .70, .80, .36, .62, .40)]], B);
  // engine deck louvres
  for (let i = 0; i < 5; i++) m.q([[-.5, .935 - i * .002, .28 + i * .2], [.5, .935 - i * .002, .28 + i * .2], [.48, .945, .4 + i * .2], [-.48, .945, .4 + i * .2]], '#1a1420', { dz: .03 });
  // twin head fairings
  for (const x of [-.4, .4]) m.sph(x, .90, 1.32, .24, .16, .34, B, 8);
  // cockpit
  m.q([[-.7, .885, 1.62], [.7, .885, 1.62], [.68, .80, 2.72], [-.68, .80, 2.72]], '#181018', { dz: .05 });
  m.box(-.66, -.12, .7, 1.0, 1.62, 1.8, 'brown', .03).box(.12, .66, .7, 1.0, 1.62, 1.8, 'brown', .03);
  // windscreen
  m.q([[-.76, .80, 2.86], [.76, .80, 2.86], [.62, 1.14, 2.42], [-.62, 1.14, 2.42]], 'glass', { sh: .55 }); m.q([[-.68, .84, 2.7], [-.3, .84, 2.7], [-.1, 1.12, 2.43], [-.5, 1.12, 2.43]], 'glass', { sh: .85, dz: .12 });
  m.box(-.64, .64, 1.13, 1.17, 2.39, 2.44, 'silver'); for (const s of [-1, 1]) m.q([[s * .76, .8, 2.88], [s * .71, .8, 2.88], [s * .59, 1.15, 2.4], [s * .65, 1.15, 2.4]], 'silver', { dz: .02 });
  for (const s of [-1, 1]) { m.box(s * 1.0 - .1, s * 1.0 + .1, .86, .98, 2.45, 2.6, B, .02); }
  if (st.crew !== false) {
    // driver (left)
    m.sph(-.38, .98, 1.98, .24, .2, .16, 'cloth', 8).sph(-.38, 1.24, 2.0, .135, .165, .15, 'skin', 8).sph(-.38, 1.285, 1.96, .155, .15, .165, 'hair', 8);
    m.sph(-.38 - .12, 1.21 + s1 * .015, 1.9, .06, .08, .06, 'hair', 6).sph(-.38 + .12, 1.21 + c1 * .015, 1.9, .06, .08, .06, 'hair', 6);
    m.sph(-.38, 1.09, 1.92, .14, .06, .12, 'scarf', 6); let y = 1.1, z = 1.82; for (let i = 0; i < 6; i++) { const ny = 1.12 + Math.sin(ph * 1.57 + i * 1.1) * .06 + i * .012, nz = 1.82 - (i + 1) * .15, wx = Math.cos(ph * 1.57 + i) * .03 - i * .085, wn = wx - .085; m.q([[-.5 + wx, y, z], [-.45 + wx, y + .1, z], [-.45 + wn, ny + .1, nz], [-.5 + wn, ny, nz]], 'scarf', { sh: i & 1 ? .55 : .95 }); y = ny; z = nz; }
    // co-pilot: a shiba with goggles
    m.sph(.38, .98, 2.0, .19, .2, .16, 'shiba', 8).sph(.38, 1.20, 2.02, .165, .15, .15, 'shiba', 8).sph(.38, 1.13, 2.0, .15, .08, .13, 'cream', 8);
    const ea = s1 * .035; for (const s of [-1, 1]) m.q([[.38 + s * .15, 1.24, 1.98], [.38 + s * .04, 1.31, 1.98], [.38 + s * (.15 + ea), 1.45 - Math.abs(ea), 1.93]], 'shiba', { sh: s < 0 ? .75 : .4 }).q([[.38 + s * .125, 1.27, 1.97], [.38 + s * .07, 1.31, 1.97], [.38 + s * (.14 + ea), 1.4, 1.925]], '#f07868', { dz: .02 });
    m.box(.2, .56, 1.19, 1.225, 1.9, 2.1, '#201820');
  }
  // rear: black panel, light bar, plate, exhausts, diffuser
  const z = -.03, R = (x0, x1, y0, y1, c, d = .02, zz = z) => m.q([[x0, y0, zz], [x1, y0, zz], [x1, y1, zz], [x0, y1, zz]], c, { dz: d });
  R(-.88, .88, .5, .755, '#140c14'); const tl = st.brake ? '#ff5030' : '#b81020', tl2 = st.brake ? '#ffe0a0' : '#ff3838';
  for (const s of [-1, 1]) { const a = s < 0 ? -.85 : .36, b = s < 0 ? -.36 : .85; R(a, b, .57, .73, tl, .04); R(a + .03, b - .03, .635, .69, tl2, .06); R(s < 0 ? -.85 : .75, s < 0 ? -.75 : .85, .57, .73, '#ff9820', .05); for (let i = 1; i < 4; i++) R(a + (b - a) * i / 4 - .012, a + (b - a) * i / 4 + .012, .57, .73, '#500814', .08); }
  R(-.33, .33, .68, .72, '#e8c040', .05); R(-.2, .2, .53, .65, '#f0ecd8', .05); R(-.15, -.09, .56, .62, '#203070', .07); R(-.06, 0, .56, .62, '#203070', .07); R(.03, .09, .56, .62, '#203070', .07); R(.12, .16, .56, .62, '#203070', .07);
  m.box(-.86, .86, .24, .42, 0, .3, 'tyre'); for (const x of [-.42, -.28, .28, .42]) { m.sph(x, .33, -.05, .062, .062, .06, 'silver', 6); R(x - .035, x + .035, .3, .36, '#08060c', .12, -.09); }
  for (let i = -2; i < 3; i++) R(i * .09 - .012, i * .09 + .012, .24, .4, '#404050', .06);
  // wing
  m.box(-.92, .92, 1.08, 1.13, -.06, .24, B, .01); for (const s of [-1, 1]) { m.box(s * .92 - .025, s * .92 + .025, .98, 1.18, -.08, .27, B); m.box(s * .55 - .03, s * .55 + .03, .86, 1.09, .02, .16, 'black'); }
  R(-.88, .88, 1.085, 1.105, st.brake ? '#ff4030' : '#7c1018', .05, -.07);
  for (const [zz, w] of [[.85, .34], [3.42, .28]]) for (const s of [-1, 1]) m.wheel(s * .84, .34, zz, .345, w, ph * 1 + (s > 0 ? 1 : 0));
  // gold flash stripe
  for (const s of [-1, 1]) m.q([[s * 1.035, .5, .5], [s * 1.035, .56, .5], [s * .985, .5, 3.2], [s * .985, .46, 3.2]], '#f8d048', { dz: .05 });
  return m;
}
const HV = { w: 132, h: 88, cx: 66, hy: 2 };
const heroCache = new Map();
function heroSprite(yaw, pitch, ph, brake) {
  const k = `${yaw},${pitch},${ph},${brake}`; let s = heroCache.get(k); if (s) return s;
  s = new Spr('hero', 1, 1, 1, null, { near: 1 }); const r = renderMesh(heroMesh(ph, { brake }), { yaw: yaw * .085, pitch: pitch * .05, cam: [0, 1.95, -4.9], f: 220, w: HV.w, h: HV.h, cx: HV.cx, hy: HV.hy, ss: 3, pz: .9, py: .3 });
  s.fromRGBA(r.d, r.w, r.h); s.lift = 0; heroCache.set(k, s); return s;
}
const tumbleCache = new Map();
function tumbleSprite(i) { // crash animation: 16 frames of roll and spin
  let s = tumbleCache.get(i); if (s) return s; s = new Spr('tumble', 1, 1, 1, null, {}); const a = i / 16 * TAU;
  const r = renderMesh(heroMesh(i & 3, { crew: false }), { yaw: Math.sin(a) * .7, pitch: 0, roll: a, cam: [0, 1.7, -5.6], f: 220, w: 200, h: 130, cx: 100, hy: 26, ss: 2, pz: 1.8, py: .6 }); s.fromRGBA(r.d, r.w, r.h); s.lift = 0; tumbleCache.set(i, s); return s;
}
function spinSprite(i, crew = true) { const k = 's' + i + crew; let s = tumbleCache.get(k); if (s) return s; s = new Spr('spin', 1, 1, 1, null, {}); const r = renderMesh(heroMesh(i & 3, { crew }), { yaw: i / 16 * TAU, cam: [0, 1.95, -5.6], f: 220, w: 200, h: 110, cx: 100, hy: 6, ss: 2, pz: 2, py: .3 }); s.o.fly = 0; s.fromRGBA(r.d, r.w, r.h); tumbleCache.set(k, s); return s; }
// ---- traffic
const kit = {
  tail(m, w, y0, y1, z, c = '#d01828', in_ = .3) { for (const s of [-1, 1]) m.q([[s * w, y0, z], [s * (w - in_), y0, z], [s * (w - in_), y1, z], [s * w, y1, z]], c, { dz: .05 }).q([[s * (w - .05), y0 + .04, z], [s * (w - in_ * .6), y0 + .04, z], [s * (w - in_ * .6), y1 - .04, z], [s * (w - .05), y1 - .04, z]], '#ff6850', { dz: .08 }); },
  R(m, x0, x1, y0, y1, z, c, d = .05) { m.q([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], c, { dz: d }); },
  wh(m, x, r, zs, w = .26, hub = 'silver') { for (const z of zs) for (const s of [-1, 1]) m.wheel(s * x, r, z, r, w, 0, hub); }
};
const TRAFFIC = {
  coupe: { L: 4.2, w: 1.9, f(m, c) { m.loft([[0, prof(.36, .8, .88, .7, .82, .82)], [.5, prof(.28, .84, .92, .74, .84, .9)], [2.8, prof(.28, .84, .92, .72, .84, .82)], [4.2, prof(.3, .74, .82, .5, .7, .56)]], c); m.loft([[.45, [[0, .85], [.72, .85], [.70, .9], [0, .9]]], [1.1, [[0, .85], [.74, .85], [.58, 1.26], [0, 1.3]]], [2.0, [[0, .85], [.74, .85], [.58, 1.26], [0, 1.3]]], [2.9, [[0, .8], [.74, .8], [.70, .84], [0, .84]]]], 'glass'); m.box(-.56, .56, 1.27, 1.31, 1.15, 1.95, c); kit.R(m, -.8, .8, .5, .78, -.02, '#141018'); kit.tail(m, .82, .54, .72, -.03, '#c01020', .5); kit.R(m, -.2, .2, .4, .52, -.03, '#e8e8e0'); kit.wh(m, .78, .31, [.75, 3.3]); } },
  hatch: { L: 3.6, w: 1.7, f(m, c) { m.loft([[0, prof(.34, .72, .8, .8, .74, .92)], [2.4, prof(.28, .74, .82, .78, .76, .88)], [3.6, prof(.3, .68, .76, .58, .66, .66)]], c); m.loft([[.04, [[0, .9], [.72, .9], [.7, .95], [0, .95]]], [.4, [[0, .9], [.74, .9], [.62, 1.42], [0, 1.45]]], [1.8, [[0, .9], [.74, .9], [.62, 1.42], [0, 1.45]]], [2.5, [[0, .85], [.74, .85], [.7, .88], [0, .88]]]], 'glass'); m.box(-.63, .63, 1.42, 1.47, .38, 1.85, c); kit.tail(m, .78, .6, .84, -.02, '#c01020', .24); kit.R(m, -.22, .22, .56, .7, -.02, '#f0f0e0'); kit.R(m, -.78, .78, .36, .48, -.03, '#303038'); kit.wh(m, .68, .29, [.6, 2.9]); } },
  beetle: { L: 3.9, w: 1.7, f(m, c) { const o = (z, w, y) => [z, [[0, .3], [w, .32], [w, .55], [w * .92, .3 + (y - .3) * .62], [w * .7, .3 + (y - .3) * .88], [w * .35, y - .03], [0, y]]]; m.loft([o(0, .42, .6), o(.25, .6, .84), o(.7, .66, 1.14), o(1.3, .68, 1.42), o(2.0, .68, 1.44), o(2.6, .66, 1.08), o(3.2, .6, .86), o(3.8, .4, .6)], c); m.q([[-.4, 1.05, .53], [.4, 1.05, .53], [.32, 1.33, .98], [-.32, 1.33, .98]], 'glass', { sh: .4, dz: .16 }); for (const s of [-1, 1]) { m.sph(s * .68, .42, .75, .19, .34, .5, c, 8).sph(s * .68, .42, 3.05, .19, .32, .5, c, 8).sph(s * .66, .6, .26, .09, .12, .06, '#e02030', 6); } m.box(-.75, .75, .34, .42, -.12, -.02, 'silver'); kit.R(m, -.18, .18, .5, .62, .02, '#f0f0e0', .2); kit.wh(m, .68, .3, [.75, 3.05], .2, 'cream'); } },
  van: { L: 4.4, w: 1.9, f(m, c) { m.loft([[0, prof(.36, .82, .9, 1.0, .88, 1.1, 0)], [3.7, prof(.36, .82, .9, 1.0, .88, 1.1, 0)], [4.4, prof(.36, .76, .84, .8, .8, .96, 0)]], c); m.loft([[0, [[0, 1.08], [.88, 1.08], [.8, 1.75], [.7, 1.86], [0, 1.9]]], [3.5, [[0, 1.08], [.88, 1.08], [.8, 1.75], [.7, 1.86], [0, 1.9]]], [4.2, [[0, 1.05], [.84, 1.05], [.78, 1.1], [.7, 1.12], [0, 1.12]]]], 'cream'); kit.R(m, -.62, .62, 1.2, 1.68, -.02, '#184058'); kit.R(m, -.56, .1, 1.5, 1.64, -.02, '#60b0c0', .08); kit.R(m, -.9, .9, 1.02, 1.09, -.02, '#f8f0d0'); kit.tail(m, .86, .56, .84, -.03, '#d01828', .18); kit.R(m, -.24, .24, .54, .7, -.03, '#f0f0e0'); m.box(-.9, .9, .34, .46, -.1, .02, 'silver'); for (const [x, k] of [[-.4, 'red'], [-.1, 'yellow'], [.2, 'teal']]) m.box(x - .12, x + .12, 1.93, 1.99, .3, 3.2, k, .02); kit.wh(m, .78, .33, [.8, 3.6], .24, 'cream'); } },
  truck: { L: 8, w: 2.4, f(m, c, pay) { m.box(-1.1, 1.1, .5, .78, 0, 7.8, 'black'); m.box(-1.15, 1.15, .8, 2.75, .02, 5.6, 'white', .02); m.box(-1.0, 1.0, .7, 2.3, 5.9, 7.7, c, .12); kit.R(m, -1.05, 1.05, .9, 2.65, 0, '#e8ecf0'); kit.R(m, -.02, .02, .9, 2.65, -.01, '#606878', .08); const a = RAMPS[c]; kit.R(m, -1.05, 1.05, 1.15, 1.45, -.01, a[3], .06); kit.R(m, -1.05, 1.05, 1.5, 1.6, -.01, a[5], .06); m.sph(0, 2.05, -.03, .36, .36, .04, 'yellow', 8); kit.R(m, -.16, -.06, 2.08, 2.2, -.09, '#301808', .1); kit.R(m, .06, .16, 2.08, 2.2, -.09, '#301808', .1); kit.R(m, -.18, .18, 1.86, 1.93, -.09, '#301808', .1); kit.R(m, -.24, -.15, 1.92, 1.99, -.09, '#301808', .1); kit.R(m, .15, .24, 1.92, 1.99, -.09, '#301808', .1); kit.tail(m, 1.08, .56, .74, -.04, '#d01828', .3); kit.R(m, -1.0, -.4, .2, .52, -.02, '#181820'); kit.R(m, .4, 1.0, .2, .52, -.02, '#181820'); kit.wh(m, .9, .46, [1.0, 2.0, 6.6], .4); } },
  bus: { L: 9, w: 2.5, f(m, c) { m.box(-1.2, 1.2, .4, 2.9, 0, 9, c, .1); kit.R(m, -1.0, 1.0, 1.75, 2.55, -.01, '#183848', .14); kit.R(m, -.95, -.1, 2.1, 2.5, -.01, '#5098b0', .18); kit.R(m, -1.18, 1.18, 1.3, 1.55, 0, '#f8f4e0', .08); kit.R(m, -.7, .7, .75, 1.15, 0, '#20202c', .08); for (let i = 0; i < 4; i++) kit.R(m, -.66, .66, .8 + i * .09, .83 + i * .09, 0, '#505868', .1); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.q([[s * 1.19, 1.7, .6 + i * 1.35], [s * 1.19, 1.7, 1.7 + i * 1.35], [s * 1.16, 2.5, 1.7 + i * 1.35], [s * 1.16, 2.5, .6 + i * 1.35]], 'glass', { sh: .45, dz: .08 }); kit.tail(m, 1.12, .6, 1.1, -.02, '#d01828', .22); kit.wh(m, 1.0, .46, [1.8, 7.2], .34); } },
  pickup: { L: 5, w: 1.95, f(m, c, pay) { m.box(-.92, .92, .4, .95, 0, 4.9, c, .06); m.box(-.78, .78, .9, .97, .2, 2.0, '#201820'); m.box(-.82, .82, .9, 1.62, 2.1, 3.5, c, .14); kit.R(m, -.62, .62, 1.12, 1.5, 2.12, '#306878', .2); kit.tail(m, .9, .55, .85, -.02, '#d01828', .18); kit.R(m, -.62, .62, .58, .8, -.01, '#f8f0d8', .06); m.box(-.95, .95, .36, .46, -.1, 0, 'silver'); // cargo: a giant banana
      for (let i = 0; i < 9; i++) { const t = i / 8, x = (t - .5) * 1.9, y = 1.28 + Math.pow((t - .5) * 2, 2) * .55; m.sph(x, y, 1.1, .2, .2 * (1 - Math.pow((t - .5) * 2, 6) * .5), .24, i === 0 || i === 8 ? 'wood' : 'yellow', 8); } kit.wh(m, .82, .36, [.9, 4.0], .26); } },
  ducks: { L: 5, w: 1.95, f(m, c) { m.box(-.92, .92, .4, .95, 0, 4.9, c, .06); m.box(-.82, .82, .9, 1.62, 2.5, 3.8, c, .14); kit.tail(m, .9, .55, .85, -.02, '#d01828', .18); m.box(-.95, .95, .36, .46, -.1, 0, 'silver'); m.sph(0, 1.45, 1.2, .72, .55, .95, 'yellow', 10).sph(0, 2.2, 1.6, .42, .4, .42, 'yellow', 10).sph(0, 2.12, 2.05, .2, .08, .2, 'orange', 6).sph(0, 1.8, .22, .2, .2, .22, 'yellow', 6); kit.wh(m, .82, .36, [.9, 4.0], .26); } },
  sub: { L: 4, w: 1.9, f(m, c) { const o = (z, r) => [z, [[0, .75 - r * .7], [r * .7, .75 - r * .5], [r, .75], [r * .7, .75 + r * .55], [0, .75 + r * .75]]]; m.loft([o(0, .3), o(.5, .7), o(1.2, .92), o(2.8, .92), o(3.6, .6), o(4, .25)], c); m.sph(0, 1.4, 1.9, .5, .45, .6, 'glass', 9); m.q([[-.75, .74, -.02], [.75, .74, -.02], [.75, .82, .5], [-.75, .82, .5]], c).q([[0, .3, 0], [0, 1.3, -.05], [.04, 1.2, .5], [.04, .3, .5]], c); m.sph(0, .75, -.1, .1, .1, .1, 'gold', 6); for (const s of [-1, 1]) { kit.R(m, s * .22 - .15, s * .22 + .15, .6, .9, -.12, '#f0d060', .1); m.sph(s * .8, .6, .5, .1, .1, .06, '#ff3040', 6); } } },
  ufo: { L: 3.2, w: 2.2, f(m, c) { m.sph(0, .7, 1.4, 1.1, .3, 1.2, 'silver', 12).sph(0, .76, 1.4, .8, .3, .86, c, 10).sph(0, 1.0, 1.4, .48, .5, .5, 'glass', 10); m.sph(0, 1.05, 1.4, .24, .28, .24, 'green', 8); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; m.sph(Math.cos(a) * 1.0, .66, 1.4 + Math.sin(a) * 1.08, .1, .09, .1, ['#ffe040', '#ff4060', '#40e8ff'][i % 3], 5); } } }
};
const trafCache = new Map();
function trafficSprite(type, color, view) { const k = type + color + view, c = trafCache.get(k); if (c) return c; const g = trafSteps(type, color, view); let r; do r = g.next(); while (!r.done); return r.value; }
// HD: each car is modelled a few milliseconds per frame while it is still far away; until then its closest finished view is used
const trafJobs = new Map();
function trafficView(type, color, view, z) {
  const ask = v => { const k = type + color + v; if (Math.abs(v) < 4 && !trafCache.has(k) && !trafJobs.has(k)) trafJobs.set(k, trafSteps(type, color, v)); }; const c = trafCache.get(type + color + view); if (c) { if (z < 260 && view) ask(view + Math.sign(view)); else if (z < 260) { ask(1); ask(-1); } return c; }
  ask(view); for (let d = 1; d < 7; d++) for (const v of [view - d, view + d]) { const q = trafCache.get(type + color + v); if (q) return q; } return z > 220 ? null : trafficSprite(type, color, view);
}
function trafficPump(ms) { const t = performance.now(); for (const [k, g] of trafJobs) { if (trafCache.has(k)) { trafJobs.delete(k); continue; } for (;;) { if (g.next().done) { trafJobs.delete(k); break; } if (performance.now() - t > ms) return; } if (performance.now() - t > ms) return; } }
function* trafSteps(type, color, view) { // view -3..3: how far to the side it is seen from
  const k = type + color + view; let s = trafCache.get(k); if (s) return s; const T = TRAFFIC[type], m = new Mesh(); T.f(m, color);
  const dz = 9, cx = -view * 1.15 * dz / 5, big_ = T.w > 2.2 ? 1 : 0; const f = 46 * (dz), hh = type === 'truck' || type === 'bus' ? 3.3 : type === 'ducks' || type === 'pickup' ? 3 : 2.2;
  const wm = T.w + 1.3 + Math.abs(view) * T.L * .16, w = Math.round(wm * 46), h = Math.round((hh + .3) * 46), off = view * T.L * .055 * 46;
  s = new Spr(type, 1, 1, 1, null, {}); const cam = [cx, 2.35, -dz]; const r = yield* meshSteps(m, { cam, f, w, h, cx: w / 2 + f * cx / dz - off, hy: h - 6 - 46 * 2.35, ss: hd(2, 1.4), }); if (HD) yield; s.fromRGBA(r.d, r.w, r.h); if (HD) { yield; s.mips(); } s.wm = w / 46; s.off = off / 46; s.lift = 0;
  let y1 = 0; for (let j = s.mi.length - 1; j >= 0; j--) if (s.mi[j]) { y1 = (j / s.mw | 0) + 1; break; } s.lift = s.mh - y1; trafCache.set(k, s); return s;
}
