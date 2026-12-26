// ---------------------------------------------------------------- terrain and wall textures: 64x64, 8 shades, with mips
const TEX = {}; let TS = 64, TM = 63, TB = 6, TK = 1, MS = 8; // HD: 128x128 texels, twice as fine, in 16 shades
function buildTex() { TS = HD ? 128 : 64; TM = TS - 1; TB = HD ? 7 : 6; TK = TS / 64; MS = HD ? 16 : 8;
  const mk = (name, seed, f, sc = 4, o = {}) => {
    const r = RNG(seed); const n = Array.from({ length: 4096 }, r); const vn = (x, y, s) => { const g = 64 / s, X = x / s, Y = y / s, i = X | 0, j = Y | 0, a = smooth(X - i), b = smooth(Y - j), q = (i, j) => n[(j % g) * 64 + (i % g)]; return lerp(lerp(q(i, j), q(i + 1, j), a), lerp(q(i, j + 1), q(i + 1, j + 1), a), b); };
    const A = TS * TS, base = new Float32Array(A), g2 = HD ? (q => Array.from({ length: A }, q))(RNG(seed + 900)) : n, soft = HD && !o.hard && !name.startsWith('w_') && !o.water;
    for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { let v = f(x / TK, y / TK, vn, g2[y * TS + x]); if (HD && v >= 0) v = Math.max(0, (v + (soft ? (vn(x / 2, y / 2, 2) - .5) * .9 : 0)) * 15 / 7); base[y * TS + x] = v; }
    const mips = []; for (let l = 0; l < TB + 1; l++) { const b = 1 << l, a = new Uint8Array(A); for (let y = 0; y < TS; y += b) for (let x = 0; x < TS; x += b) { let s = 0, t = 0; for (let j = 0; j < b; j++) for (let i = 0; i < b; i++) { const v = base[(y + j) * TS + x + i]; if (v < 0) t++; else s += v; } const v = t > b * b / 2 ? 255 : clamp(Math.round(s / (b * b - t)), 0, MS - 1); for (let j = 0; j < b; j++) a.fill(v, (y + j) * TS + x, (y + j) * TS + x + b); } mips.push(a); }
    TEX[name] = { m: mips, ...o, sc: sc * TK };
  };
  mk('sand', 1, (x, y, v, n) => 3.6 + (v(x, y, 8) - .5) * 3 + (n > .95 ? 2 : n < .05 ? -2.5 : 0));
  mk('grass', 2, (x, y, v, n) => 3.5 + (v(x, y, 4) - .5) * 5 + (v(x, y, 16) - .5) * 3 + (n > .93 ? 2 : 0));
  mk('flower', 3, (x, y, v, n) => (n > .985 ? 7 : 3 + (v(x, y, 4) - .5) * 4));
  mk('rock', 4, (x, y, v, n) => 3.5 + (v(x, y, 8) - .5) * 5 + (Math.abs(v(x, y, 16) - .5) < .04 ? -2 : 0) + (n > .96 ? 1.5 : 0));
  mk('snow', 5, (x, y, v, n) => 5 + (v(x, y, 16) - .5) * 4 + (n > .97 ? 2 : 0), 3);
  mk('sea', 6, (x, y, v, n) => { const w = v(x, y * 2 % 64, 8) + v((x * 2) % 64, (y * 4) % 64, 8) * .6; return w > 1.18 ? 7 : w > 1.02 ? 5 : w > .72 ? 3 : 1.6; }, 1.6, { water: 1 });
  mk('foam', 7, (x, y, v, n) => { const w = v(x, y, 8); return w > .5 ? 7 : w > .4 ? 5 : 3; }, 3, { water: 1, shore: 1 });
  mk('wet', 8, (x, y, v, n) => 3 + (v(x, y, 16) - .5) * 3, 3, { shore: 1 });
  mk('road', 9, (x, y, v, n) => 3.4 + (v(x, y, 16) - .5) * 1.2 + (n > .88 ? 1 : n < .12 ? -1 : 0), 14);
  mk('pave', 10, (x, y, v, n) => (x % 16 === 0 || y % 16 === 0 ? 1 : 3.6 + ((x >> 4) + (y >> 4) & 1) * 1.2 + (n > .93 ? 1 : 0)), 4, { hard: 1 });
  mk('lava', 11, (x, y, v, n) => { const c = Math.abs(v(x, y, 8) - .5) + Math.abs(v(x, y, 16) - .5) * .7; return c < .09 ? 7 : c < .16 ? 5 : c < .22 ? 3 : 1 - (n > .9 ? 1 : 0); }, 1.5, { water: 1 });
  mk('ash', 12, (x, y, v, n) => { const c = Math.abs(v(x, y, 16) - .5); return c < .02 ? 7 : 2.4 + (v(x, y, 8) - .5) * 3 + (n > .95 ? 1 : 0); }, 2.4);
  mk('caustic', 13, (x, y, v, n) => { const c = Math.abs(v(x, y, 8) - .5) * 1.4 + Math.abs(v(x, y, 16) - .5); return c < .1 ? 7 : c < .17 ? 5.4 : 3 + (v(x, y, 16) - .5) * 2; }, 2, { water: .35 });
  mk('grid', 14, (x, y) => (x % 32 < 1 || y % 32 < 2 ? 7 : x % 32 < 3 || y % 32 < 4 ? 4 : 1), 5, { hard: 1 });
  mk('dirt', 15, (x, y, v, n) => 3.4 + (v(x, y, 4) - .5) * 3 + (v(x, y, 16) - .5) * 3 + (n > .96 ? 2 : 0));
  mk('petal', 16, (x, y, v, n) => { const p = v(x, y, 16); return n > .62 + p * .5 ? 7 : n > .55 + p * .45 ? 6 : 2.6 + (v(x, y, 4) - .5) * 4; });
  mk('star', 17, (x, y, v, n) => ((x + y) % 32 < 2 ? 6 : 2.4 + (v(x, y, 8) - .5) * 3), 4);
  // walls: v = 0 top .. 63 bottom; sc = texels per metre along the road
  mk('w_canyon', 20, (x, y, v, n) => 3.6 + (v(x >> 1, y * 3 % 64, 8) - .5) * 3 + Math.sin(y * .55 + v(x, y, 16) * 3) * 1.4 + (v(x, 0, 8) - .5) * 3 + (n > .95 ? 1 : 0), 2.2);
  mk('w_cliff', 21, (x, y, v, n) => y < 5 + v(x, 0, 4) * 6 ? 6.6 : 3.2 + (v(x, y, 8) - .5) * 5 + (v(x, y, 4) - .5) * 2, 3);
  mk('w_city', 22, (x, y, v, n) => { const X = x % 8, Y = y % 6, b = x >> 5; if (x % 32 < 1) return 0; if (y > 53) return X === 0 || y === 54 ? 1 : (Math.floor(x / 8) * 7 % 5 < 3 ? 7 : 4); const on = ((x >> 3) * 13 + (y / 6 | 0) * 29 + b * 7) % 11; return X > 1 && X < 7 && Y > 1 ? (on < 3 ? 7 : on < 6 ? 5 : 2) : 1; }, 1.6);
  mk('w_ice', 23, (x, y, v, n) => 4 + (v((x + y) % 64, y, 8) - .5) * 5 + ((x * 2 + y + (v(x, y, 16) * 20 | 0)) % 23 < 2 ? 2.5 : 0) - y * .02, 2);
  mk('w_tunnel', 24, (x, y, v, n) => (y > 20 && y < 26 ? (x % 32 < 14 ? 7 : 2) : y > 52 ? (x % 8 < 4 ? 6 : 1) : x % 16 === 0 || y % 9 === 0 ? 1 : 3 + (n > .9 ? .8 : 0)), 3);
  mk('w_bamboo', 25, (x, y, v, n) => { const c = x % 5 | 0, k = (x / 5 | 0) * 17 % 13; if (y < k + 4 && c !== 2) return y > k && n > .35 ? 5 : -1; return c === 4 ? 0 : (y + k * 3) % 13 === 0 ? 1 : [3, 6, 5, 3][c]; }, 3.2);
  mk('w_reef', 26, (x, y, v, n) => { const t = v(x, 0, 8) * 22; if (y < t) return -1; return 2.5 + (v(x, y, 8) - .5) * 5 + (y < t + 3 ? 3 : 0) + (n > .94 ? 2 : 0); }, 2);
  mk('w_lava', 27, (x, y, v, n) => { const c = Math.abs(v(x, y, 16) - .5) + Math.abs(v(x, y, 8) - .5) * .5; return c < .05 ? 7 : c < .08 ? 5 : 2 + (v(x, y, 8) - .5) * 3; }, 2);
  mk('w_rail', 28, (x, y) => (y < 8 || (y > 26 && y < 36) ? -1 : y < 36 ? (y < 12 ? 7 : y > 22 ? 2 : 5) : x % 12 < 2 ? 3 : -1), 3);
  mk('w_neon', 29, (x, y) => (y < 14 ? 7 : y < 26 ? 5 : y < 32 ? 2 : x % 16 < 2 ? 3 : -1), 4);
  mk('w_brick', 30, (x, y, v, n) => (y < 6 ? 6 : (y % 8 === 0 || (x + (y >> 3 & 1) * 8) % 16 === 0) ? 1 : 3.5 + (v(x, y, 8) - .5) * 3), 4);
  mk('w_hedge', 31, (x, y, v, n) => { if (y < v(x, 0, 4) * 10) return -1; return 3 + (v(x, y, 4) - .5) * 6 - y * .02 + (n > .92 ? 3 : 0); }, 4);
  mk('w_crystal', 32, (x, y, v) => { const t = Math.abs(x % 16 - 8) * 5 + ((x >> 4) * 11 % 3) * 7; if (y < t) return -1; return x % 16 < 8 ? 5.5 - y * .03 + ((x + y) % 11 === 0 ? 1.5 : 0) : 2.5 + ((x - y + 64) % 13 === 0 ? 2 : 0); }, 1.8);
}
buildTex();
