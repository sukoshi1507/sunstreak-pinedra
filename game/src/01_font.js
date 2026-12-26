// ---------------------------------------------------------------- fonts
const F57 = {};
{
  const d = '0000000000 00005F0000 0007000700 147F147F14 242A7F2A12 2313086462 3649562050 0008070300 001C224100 0041221C00 2A1C7F1C2A 08083E0808 0080703000 0808080808 0000606000 2010080402 3E5149453E 00427F4000 7249494946 2141494D33 1814127F10 2745454539 3C4A494931 4121110907 3649494936 464949291E 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3E415D594E 7C1211127C 7F49494936 3E41414122 7F4141413E 7F49494941 7F09090901 3E41415173 7F0808087F 00417F4100 2040413F01 7F08142241 7F40404040 7F021C027F 7F0408107F 3E4141413E 7F09090906 3E4151215E 7F09192946 2649494932 03017F0103 3F4040403F 1F2040201F 3F4038403F 6314081463 0304780403 6159494D43'.split(' ');
  d.forEach((h, i) => { const a = []; for (let k = 0; k < 10; k += 2) a.push(parseInt(h.substr(k, 2), 16)); let l = 0, r = 4; while (l < 4 && !a[l]) l++; while (r > 0 && !a[r]) r--; if (i === 0) { l = 0; r = 2; } F57[String.fromCharCode(32 + i)] = i >= 16 && i < 26 ? a : a.slice(l, r + 1); });
}
F57['|'] = [0x7f, 0x7f]; const textW = s => { let w = 0; for (const c of s) w += (F57[c] || F57[' ']).length + 1; return w - 1; };
const F2 = new Map(); // the same letters redrawn on a 2x grid with rounded diagonals
function glyph2(ch) { let r = F2.get(ch); if (r) return r; const g = F57[ch] || F57[' '], w = g.length, at = (x, y) => x >= 0 && x < w && y >= 0 && y < 8 ? g[x] >> y & 1 : 0; r = []; for (let y = 0; y < 8; y++) for (let x = 0; x < w; x++) { const p = at(x, y), a = at(x, y - 1), b = at(x + 1, y), c = at(x - 1, y), d = at(x, y + 1), q = [c === a && c !== d && a !== b ? a : p, a === b && a !== c && b !== d ? b : p, d === c && d !== b && c !== a ? c : p, b === d && b !== a && d !== c ? d : p]; for (let i = 0; i < 4; i++) if (q[i]) r.push(x * 2 + (i & 1), y * 2 + (i >> 1)); } r.w = w * 2 + 2; F2.set(ch, r); return r; }
function text2(s, x, y, c, o) { const g = [...s].map(glyph2); x = Math.round(x - (textW(s) * 2) * (o.align || 0)); const pass = (dx, dy, col) => { let cx = x + dx; for (const q of g) { for (let i = 0; i < q.length; i += 2) px(cx + q[i], y + dy + q[i + 1], col); cx += q.w; } }; if (o.ol !== undefined) { for (const [i, j] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [1, 2], [2, 2]]) pass(i, j, o.ol); } if (o.sh !== undefined) { pass(1, 1, o.sh); pass(2, 2, o.sh); } pass(0, 0, c); }
function text(s, x, y, c, o = {}) { // o.align 0 left .5 centre 1 right; o.sh shadow, o.ol outline
  s = String(s).toUpperCase(); if (HD) return text2(s, AX(x, o.a), U(y), c, o); x = Math.round(x - textW(s) * (o.align || 0)); y |= 0;
  const pass = (dx, dy, col) => { let cx = x + dx; for (const ch of s) { const g = F57[ch] || F57[' ']; for (let i = 0; i < g.length; i++) for (let b = 0; b < 8; b++) if (g[i] >> b & 1) px(cx + i, y + dy + b, typeof col === 'function' ? col(b, cx + i) : col); cx += g.length + 1; } };
  if (o.ol !== undefined) { for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) pass(i, j, o.ol); }
  if (o.sh !== undefined) pass(1, 1, o.sh);
  pass(0, 0, c);
}
// Stroke font: rasterised separately at every size, so big letters have small pixels
const SF = { A: '0602204246 0444', B: '06003041423303 3344453606', C: '4130100105163645', D: '06003041453606', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '0006', J: '404536160504', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640', O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026', U: '000516364540', V: '0004264440', W: '0006234640', X: '0046 4006', Y: '002340 2326', Z: '00400646', 0: '103041453616050110', 1: '011016', 2: '01103041420646', 3: '011030414233 13334445361605', 4: '300444 3036', 5: '40000232434536160 5'.replace(' ', ''), 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 13334445361605041 3'.replace('1 3', '13'), 9: '4313020110304145361605', '!': '0004 0606', '.': '0606', '-': '0333', "'": '0001', ':': '0202 0505', '/': '0640', '?': '01103041422324 2626', '+': '0343 2125', '&': '4603011021130415260 4'.replace(' ', ''), ',': '0607' };
const SFG = {};
for (const k in SF) { const ls = SF[k].split(' ').map(p => { const a = []; for (let i = 0; i + 1 < p.length; i += 2) a.push([+p[i], +p[i + 1]]); return a; }); SFG[k] = { ls, w: Math.max(...ls.flat().map(p => p[0])) }; }
const strokeW = (s, u, gap) => { let w = 0; for (const c of s) w += (c === ' ' ? 2.2 : SFG[c] ? SFG[c].w : 0) * u + gap; return w - gap; };
const bigCache = new Map();
function big(s, o) { // o: h cap height, t thickness, sx x-stretch, shear, grad [hex], ol outline, sh shadow [dx,dy,hex]
  s = String(s).toUpperCase();
  const key = s + JSON.stringify(o); let b = bigCache.get(key); if (b) return b; if (HD) o = { ...o, h: Math.round(o.h * K), t: (o.t || Math.max(2, o.h / 6)) * K, gap: o.gap === undefined ? undefined : o.gap * K, sh: o.sh && [Math.round(o.sh[0] * K), Math.round(o.sh[1] * K), o.sh[2]] };
  const h = o.h, t = o.t || Math.max(2, h / 6), uy = (h - t) / 6, ux = uy * (o.sx || .85), gap = t + (o.gap ?? Math.max(1, h / 12)), sh = o.shear || 0;
  const pad = 2 + (o.sh ? Math.max(Math.abs(o.sh[0]), Math.abs(o.sh[1])) : 0) + (o.ol2 ? 1 + HD : 0) + HD, tw = Math.ceil(strokeW(s, ux, gap) + t + Math.abs(sh) * h), w = tw + pad * 2, hh = h + pad * 2;
  const m = new Uint8Array(w * hh);
  let cx = t / 2;
  for (const c of s) {
    const g = SFG[c]; if (!g) { cx += 2.2 * ux + gap; continue; }
    for (const l of g.ls) for (let i = 0; i < Math.max(1, l.length - 1); i++) {
      const a = l[i], e = l[i + 1] || l[i]; const x0 = cx + a[0] * ux, y0 = t / 2 + a[1] * uy, x1 = cx + e[0] * ux, y1 = t / 2 + e[1] * uy;
      for (let y = Math.floor(Math.min(y0, y1) - t); y <= Math.max(y0, y1) + t; y++) for (let x = Math.floor(Math.min(x0, x1) - t); x <= Math.max(x0, x1) + t; x++) {
        const px_ = x + .5, py = y + .5, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, k = L ? clamp(((px_ - x0) * dx + (py - y0) * dy) / L, 0, 1) : 0;
        const ex = Math.abs(px_ - x0 - dx * k), ey = Math.abs(py - y0 - dy * k);
        if (Math.max(ex, ey, (ex + ey) * .78) <= t / 2) { const X = Math.round(x + pad + (sh > 0 ? sh * (h - y) : -sh * y)), Y = y + pad; if (X >= 0 && X < w && Y >= 0 && Y < hh) m[Y * w + X] = 1; }
      }
    }
    cx += g.w * ux + gap;
  }
  const p = new Uint32Array(w * hh), gr = (o.grad || ['#ffffff']).map(hex);
  const put = (dx, dy, c) => { for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) if (m[y * w + x]) { const X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y >= 0 && Y < hh) p[Y * w + X] = c; } };
  if (o.sh) { const c = ink(o.sh[2]), n = Math.max(Math.abs(o.sh[0]), Math.abs(o.sh[1])); for (let i = n; i > 0; i--) { const X = Math.round(o.sh[0] * i / n), Y = Math.round(o.sh[1] * i / n); for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) put(X + a, Y + e, c); } }
  if (o.ol2) { const c = ink(o.ol2); const n = 2 + HD; for (let a = -n; a <= n; a++) for (let e = -n; e <= n; e++) if (Math.abs(a) + Math.abs(e) < 4 + HD) put(a, e, c); }
  if (o.ol) { const c = ink(o.ol), n = 1 + HD; for (let a = -n; a <= n; a++) for (let e = -n; e <= n; e++) if (Math.abs(a) + Math.abs(e) < 4) put(a, e, c); }
  for (let y = 0; y < hh; y++) { const f = clamp((y - pad) / Math.max(1, h - 1), 0, 1) * (gr.length - 1); for (let x = 0; x < w; x++) if (m[y * w + x]) { let k = Math.floor(f + (bay(x, y) + .5) / 64 * (o.hard ? 0 : 1) + (o.hard ? .5 : 0)); let c = p3(gr[clamp(k, 0, gr.length - 1)]); if (o.hi && y > 0 && !m[(y - 1) * w + x]) c = ink(o.hi); p[y * w + x] = c; } }
  b = { w, h: hh, p, pad }; if (bigCache.size > 400) bigCache.clear(); bigCache.set(key, b); return b;
}
function blit(b, x, y, clipX0 = 0, clipX1 = W) { x = Math.round(x); y = Math.round(y); for (let j = 0; j < b.h; j++) { const Y = y + j; if (Y < 0 || Y >= H) continue; for (let i = 0; i < b.w; i++) { const c = b.p[j * b.w + i], X = x + i; if (c && X >= clipX0 && X < clipX1) fb[Y * W + X] = c; } } }
const bigC = (s, x, y, o, al = .5) => { const b = big(s, o); blit(b, UX(x) - b.w * al, U(y) - b.pad); return b; };
