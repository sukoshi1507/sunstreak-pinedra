// bundle.mjs GAME MATS.json OUT.js: the browser game's sources as one script for the MiSTer program (main.c). What drew pixels or
// played sound in a loop is replaced by calls to C (nat.*); every replacement must match exactly once, or this stops.
import fs from 'fs';
const [G, M, O] = process.argv.slice(2), rd = f => fs.readFileSync(`${G}/src/${f}`, 'utf8');
const files = Object.fromEntries(['00_util', '01_font', '02_sprites', '03_cars', '04_props', '05_backdrops', '06_stages', '07_render', '09_songs', '10_game', '11_screens', '14_main'].map(f => [f, rd(f + '.js')]));
const sub = (f, a, b) => { const n = files[f].split(a).length - 1; if (n !== 1) throw Error(`${f}: found ${n} times: ${a.slice(0, 90)}`); files[f] = files[f].replace(a, () => b); };
const cut = (f, a, z, b) => { const t = files[f], i = t.indexOf(a), j = t.indexOf(z, i + a.length); if (i < 0 || j < 0 || t.indexOf(a, i + 1) >= 0) throw Error(`${f}: ${a.slice(0, 90)}`); files[f] = t.slice(0, i) + b + t.slice(j + z.length); };
const fn = (f, name, b) => cut(f, `\nfunction ${name}(`, '\n', '\n' + b + '\n'); // a one-line function
const fnm = (f, name, b) => cut(f, `\nfunction ${name}(`, '\n}\n', '\n' + b + '\n'); // a longer one
// picture
sub('00_util', 'const fb = new Uint32Array(N);', 'const fb = new Uint32Array(nat.fb), VB = new Float64Array(nat.view);');
fn('00_util', 'rect', 'function rect(x, y, w, h, c) { nat.rect(x, y, w, h, c); }'); cut('00_util', 'function shade(', '\n', 'const shade = nat.shade;\n');
fnm('01_font', 'text', 'function text(s, x, y, c, o = {}) { nat.text(String(s), x, y, c, o.align || 0, o.ol ?? -1, o.sh ?? -1); }\nfor (const k in F57) nat.font(k.charCodeAt(0), ...F57[k]);');
cut('01_font', '  const m = new Uint8Array(w * hh);', '  b = { w, h: hh, p, pad };', `  const c3 = s => { const a = hex(s); return a[0] | a[1] << 8 | a[2] << 16; }, k3 = s => s ? ink(s) : -1, buf = nat.big(s, w, hh, pad, h, t, ux, uy, gap, sh, k3(o.ol), o.hard ? 1 : 0, k3(o.hi), k3(o.ol2), o.sh ? o.sh[0] : 0, o.sh ? o.sh[1] : 0, o.sh ? ink(o.sh[2]) : -1, ...(o.grad || ['#ffffff']).map(c3));\n  b = { w, h: hh, buf, pad };`);
fn('01_font', 'blit', 'function blit(b, x, y) { nat.blit(b.buf, b.w, b.h, x, y); }\nfor (const k in SFG) SFG[k].ls.forEach((l, i) => nat.stroke(k.charCodeAt(0), SFG[k].w, i, ...l.flat()));');
// sprites: made beforehand
sub('02_sprites', '    if (this.mi) return this;\n', '    return this;\n'); cut('02_sprites', '\nconst groundShadow = ', '\n', '\n'); fnm('02_sprites', 'drawSpr', 'function drawSpr(sp, cx, by, wpx, flip, fogC, fogT) { nat.spr(sp.nid, cx, by, wpx, flip, fogC, fogT); }\nconst groundShadow = nat.shadow, SC = {}; for (const s of nat.sprites()) SC[s.name] = s;');
fnm('03_cars', 'heroSprite', 'function heroSprite(yaw, pitch, ph, brake) { return SC[`h:${yaw},${pitch},${ph},${brake}`]; }'); fnm('03_cars', 'tumbleSprite', "function tumbleSprite(i) { return SC['t:' + i]; }"); fn('03_cars', 'spinSprite', "function spinSprite(i, crew = true) { return SC[(crew ? 's:' : 'S:') + i]; }"); fnm('03_cars', 'trafficSprite', 'function trafficSprite(type, color, view) { return SC[`c:${type}${color}${view}`]; }');
files['04_props'] += "\nfor (const n in P) { P[n].nid = SC['P:' + n].nid; P[n].pint = Uint32Array.from(SC['P:' + n].pint); }\n";
// the world
{ const t = files['07_render'], keep = t.match(/^const (FOC|V|TH) .*$/gm); if (keep.length !== 3) throw Error('07_render constants'); files['07_render'] = keep.join('\n') + `
const MATN = ${JSON.stringify(JSON.parse(fs.readFileSync(M)))}, PAL = { stars: 0, dark: 0, sun: null, m: new Proxy({}, { get: (t, n) => { const i = MATN.indexOf(n); return i < 0 ? undefined : nat.material(i); } }) }, SUN = { k: 0 };
function viewSync() { V.hor = VB[0]; V.camX = VB[1]; V.camY = VB[2]; V.camZ = VB[3]; V.stage = VB[4]; V.prog = VB[5]; V.tunnel = VB[6]; V.sunX = VB[7]; V.sunY = VB[8]; PAL.stars = VB[9]; if (VB[10] < 0) PAL.sun = null; else { SUN.k = VB[10]; PAL.sun = SUN; } PAL.dark = VB[11]; V.pal = PAL; }
function renderWorld(o) { nat.world(o.pos, o.x, o.hor, o.lift || 0, V.head, V.time, o.items, viewSync, drawItem, o.hero); }
`; }
sub('10_game', 'q.gone = 1;', 'q.gone = 1; BROKEN.push(q); nat.setGone(q.n, 1);'); sub('10_game', 'for (const pp of T.props) if (pp) for (const p of pp) p.gone = 0;', 'for (const q of BROKEN) { q.gone = 0; nat.setGone(q.n, 0); } BROKEN.length = 0;');
sub('10_game', '{ ...def, ...d };', "{ ...def, ...d }; { const q = d.scores, n = (v, a, b, x) => Number.isInteger(v) && v >= a && v <= b ? v : x; d.reached = n(d.reached, 0, 7, 0); d.crt = n(d.crt, 0, 1, 1); d.mus = n(d.mus, 0, 10, 8); d.sfx = n(d.sfx, 0, 10, 9); if (!Array.isArray(q) || q.length !== 5 || !q.every(s => Array.isArray(s) && typeof s[0] === 'string' && Number.isFinite(s[1]) && Number.isFinite(s[2]))) d.scores = def.scores; }");
// lights and weather
cut('11_screens', 'for (let y = Math.max(V.hor + 14, 104); y < 176; y++)', '\n', 'nat.beam(X);\n'); cut('11_screens', '  if (S.wet || S.glass) for (let y = by - 2;', '\n', '  if (S.wet || S.glass) nat.wetHero(X, by, p.brake ? 1 : 0);\n');
cut('11_screens', 'if (S.wet && s > 5) for (let y = Y | 0;', '} drawSpr(sp, X + sp.off', 'if (S.wet && s > 5) nat.wetCar(X, Y, s, it.w); drawSpr(sp, X + sp.off');
cut('11_screens', 'for (let j = -r | 0; j <= r; j++) for (let q = -r | 0;', ': p.c); }', 'nat.puff(x, y, r, k, p.c); }');
cut('11_screens', 'for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = i * i + j * j;', '} } }\n', 'nat.glint(x0, y0, r, c, l); }\n');
cut('11_screens', 'backB.set(fb);', 'W - 1)]; }', 'nat.quake(dx, dy);'); cut('11_screens', 'const l = G.flash * 60; for', 'WHITE; }', 'nat.shade(0, 0, W, H, WHITE, G.flash * 60); }');
fn('11_screens', 'logo', "function logo(y) { const b = big('SUNSTREAK', LOGO); nat.logo(y, V.time, b.buf, b.w, b.h, 160 - b.w / 2 | 0); }");
cut('11_screens', 'const WX = Array.from(', '\n', "const WX = new Float64Array(600), WK = ['petals', 'snow', 'rain', 'embers', 'bubbles', 'space', 'dust']; for (let i = 0; i < 600; i += 4) { WX[i] = fxr() * W; WX[i + 1] = fxr() * H; WX[i + 2] = fxr.range(.4, 1); WX[i + 3] = fxr() * 6; }\n");
cut('11_screens', '  for (let i = 0; i < n; i++) {\n    const q = WX[i]', '\n  }\n', '  nat.weather(WK.indexOf(k), n, sp, cv, WX.buffer, fxr);\n');
// the speed is written anew at each picture: its style gets a short name instead of being spelled out every time
{ const a = "{ h: 17, t: 3, sx: .85, shear: .14, grad: ['#ffffff', '#c0e8ff', '#60a0ff'], ol: '#101840', sh: [1, 2, '#080818'] }"; if (files['11_screens'].split(a).length !== 3) throw Error('speed style'); files['11_screens'] = files['11_screens'].split(a).join('SPD').replace('const CHROME =', () => `const SPD = ${a}; STYLE.set(NUM, '#1').set(NUMR, '#2').set(SPD, '#3');\nconst CHROME =`); sub('01_font', 'const key = s + JSON.stringify(o);', 'const key = s + (STYLE.get(o) || JSON.stringify(o));'); sub('01_font', 'const bigCache = new Map();', 'const bigCache = new Map(), STYLE = new Map();'); }
// words for a pad, and the picture setting
files['11_screens'] = files['11_screens'].replace(/CRT DISPLAY/g, 'SMOOTH PICTURE').replace(/PRESS ENTER/g, 'PRESS START'); sub('11_screens', "'ENTER  YES      ESC  NO'", "'START  YES      SELECT  NO'"); sub('11_screens', "'UP / DOWN LETTER    ENTER NEXT'", "'UP / DOWN LETTER    A NEXT'");
cut('11_screens', "[['ARROWS / WASD'", "'MUSIC ON / OFF']]", "[['STICK / D-PAD', 'STEER'], ['A / R', 'GAS'], ['B / X / L', 'BRAKE'], ['START', 'PAUSE'], ['SELECT', 'BACK'], ['KEYBOARD', 'ARROWS, ENTER, ESC']]");
// input, loading, clock
for (const [a, z, b] of [["addEventListener('keydown'", '\n', ''], ['const lose =', '\n', ''], ["const tch = e =>", '\n', ''], ["addEventListener('mousedown'", '\n', '']]) cut('14_main', a, z, b + '\n');
sub('14_main', 'const list = navigator.getGamepads ? navigator.getGamepads() : [];', 'const list = [PAD];'); sub('14_main', 'crt: b(8) }', 'esc: b(16) }');
sub('14_main', "buildTrack(); addEventListener('resize', layout); layout();", 'buildTrack(); { let n = 0; for (let i = 0; i <= NSEG; i++) for (const q of T.props[i] || []) q.n = n++; } layout();');
// Start both pauses and confirms: a press counts for the state in which it began, or holding it for two steps would undo the pause
sub('14_main', "ok: b(0) || b(9) && G.state !== 'race', pause: b(9) && G.state === 'race'", "s9: b(9), ok: b(0) || b(9) && (gpP.s9 ? gpP.ok : !/race|ready/.test(G.state)), pause: b(9) && (gpP.s9 ? gpP.pause : /race|ready/.test(G.state))");
{ const t = files['14_main'], i = t.indexOf('{ const L = [];'); if (i < 0) throw Error('14_main: loading'); files['14_main'] = t.slice(0, i); }
const pre = `"use strict";
const timers = []; globalThis.setTimeout = (f, ms) => { timers.push([Math.round(ms * .06), f]); }; globalThis.localStorage = { getItem: () => nat.load(), setItem: (k, s) => nat.save(s) };
const TEX = {}, BROKEN = [], PAD = { connected: true, axes: [0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
`, glue = `
function layout() { nat.display(store.d.crt); }
const audio = (() => { let cur = null, engT = 0; return {
  ctx: 1, start() { }, suspend() { }, fade(v) { nat.fade(v); }, voice(n, w = 0) { if (n) nat.say(n, w); }, vols() { nat.vols(Math.pow(store.d.mus / 10, 1.4) * 1.05, Math.pow(store.d.sfx / 10, 1.3) * .95); },
  song(k) { const id = typeof k === 'number' ? 's' + k : k; if (id === cur) return; cur = id; nat.song(id || ''); }, sfx(n, a) { if (!G.demo || G.state === 'title' && /move|sel|coin/.test(n)) nat.sfx(n, a || 0); },
  engine(on) { if (++engT % 2) return; nat.engine(on ? 1 : 0, Pl.rpm, Pl.v / VMAX, Pl.gas ? 1 : 0, Pl.skid, Pl.off ? 1 : 0, V.tunnel ? 1 : 0); } }; })();
`, post = `
audio.vols();
function natTick() { tick(); for (let i = timers.length - 1; i >= 0; i--) if (--timers[i][0] <= 0) timers.splice(i, 1)[0][1](); }
globalThis.natStep = n => { while (n-- > 0) natTick(); draw(); };
const KEYC = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Enter', 'Space', 'NumpadEnter', 'Escape', 'KeyP', 'KeyM', 'KeyC'];
globalThis.natKey = (i, down) => { const k = MAPK[KEYC[i]]; if (down) press[k] = 1; keys[k] = down; };
const PADB = [0, 1, 2, 3, 6, 7, 16, 9, 12, 13, 14, 15]; globalThis.natPad = (b, x, y) => { PADB.forEach((k, i) => { const v = b >> i & 1; PAD.buttons[k].pressed = !!v; PAD.buttons[k].value = v; }); PAD.axes[0] = x; PAD.axes[1] = y; };
`;
const order = Object.keys(files), at = order.indexOf('11_screens'); let js = pre; order.forEach((f, i) => { js += `// ===== ${f}\n${files[f]}\n`; if (i === at) js += glue; }); fs.writeFileSync(O, js + post);
