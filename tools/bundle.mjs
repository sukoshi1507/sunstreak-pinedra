// bundle.mjs GAME MATS.json OUT.js: the browser game's sources as one script for the MiSTer program (main.c). What drew pixels or
// played sound in a loop is replaced by calls to C (nat.*); every replacement must match exactly once, or this stops.
import fs from 'fs';
const [G, M, O] = process.argv.slice(2), rd = f => fs.readFileSync(`${G}/src/${f}`, 'utf8');
const hd = process.env.SUNSTREAK_HD === '1';
const files = Object.fromEntries(['00_util', '01_font', '02_sprites', '03_cars', '04_props', '05_backdrops', '06_stages', '07_render', '09_songs', '10_arcade', '10_bonus', '10_challenge', '10_ghost', '10_game', '10_sprint', '10_tour', '10_racers', '10_interlude', '10_climate', '10_turbo', '10_hydro', '10_slide', '11_intro', '11_screens', '14_main'].map(f => [f, rd(f + '.js')]));
const sub = (f, a, b) => { const n = files[f].split(a).length - 1; if (n !== 1) throw Error(`${f}: found ${n} times: ${a.slice(0, 90)}`); files[f] = files[f].replace(a, () => b); };
const cut = (f, a, z, b) => { const t = files[f], i = t.indexOf(a), j = t.indexOf(z, i + a.length); if (i < 0 || j < 0 || t.indexOf(a, i + 1) >= 0) throw Error(`${f}: ${a.slice(0, 90)}`); files[f] = t.slice(0, i) + b + t.slice(j + z.length); };
const fn = (f, name, b) => cut(f, `\nfunction ${name}(`, '\n', '\n' + b + '\n'); // a one-line function
const fnm = (f, name, b) => cut(f, `\nfunction ${name}(`, '\n}\n', '\n' + b + '\n'); // a longer one
import {deck} from './deck.mjs';
const compiledDeck = deck(files,hd);
fnm('11_intro','drawDeck',compiledDeck+'\nfunction drawDeck(f) { nat.deckDraw(f); }');
fnm('11_intro','tapeZoom','function tapeZoom(src,z,a,d,m) { nat.tapeZoom(src.buffer,z,a,d,m); }');
fnm('11_intro','tapeReveal','function tapeReveal(src,k) { nat.tapeReveal(src.buffer,k); }');
if (hd) fnm('11_intro','drawTapeStart',`// The car and timer stay still until green. Refresh the scenery from the live
// world at each palette key. Pan and zoom it every frame, with live lamps.
let tapeKey=-1;
function drawTapeStart(f) {
  if(f<32) { drawDeck(f); return; }
  if(!tapeFrame) { tapeFrame=new Uint32Array(N); tapeKey=-1; }
  const key=Math.floor((f-32)/6);
  if(tapeKey!==key) {
    tapeKey=key;
    G.tapeView=1-tapeEase((f-77)/96);
    drawScene();
    G.tapeView=null;
    tapeFrame.set(fb);
  }
  if(f<160) tapeZoom(tapeFrame,1+.2625*(1-tapeEase((f-35)/125)),80*K,0,false);
  else fb.set(tapeFrame);
  if(f<101) drawDeck(f);
  if(f>80) {
    if(!tapeCar) {
      const save=fb.slice();
      fb.fill(0); drawHero(); tapeCar=fb.slice(); fb.set(save);
    }
    const a=1-tapeEase((f-80)/98)**.65;
    tapeZoom(tapeCar,1+3.1*a,128*K,66*K*a,true);
  }
  if(f>=164) hud();
  if(f>=60) lights(f/60);
}
`);
// picture
// Build the two immutable raid sets during startup, outside the 60 Hz loop.
// bonusArtwork paints into fb, then takes a private copy of its backdrop.
sub('10_bonus', 'if (!b.art || b.art.w !== W) b.art = bonusArtwork(night);',
    'if (!b.art) b.art = raidArt[night];');
if (hd) sub('00_util', 'let HD = 0, K = 1, W = 320, H = 200, N = W * H, CX = 160;', 'const HD = 1, K = 1.8, W = 640, H = 360, N = W * H, CX = 320;');
sub('00_util', 'let fb = new Uint32Array(N);', 'const fb = new Uint32Array(nat.fb), VB = new Float64Array(nat.view); if (fb.length !== N) throw Error(\'Wrong framebuffer size for game.js\');');
fn('00_util', 'rect', 'function rect(x, y, w, h, c) { nat.rect(x, y, w, h, c); }'); cut('00_util', 'function shade(', '\n', 'const shade = nat.shade;\n');
fnm('01_font', 'text', 'function text(s, x, y, c, o = {}) { nat.text(String(s), AX(x, o.a), U(y), c, o.align || 0, o.ol ?? -1, o.sh ?? -1); }\nfor (const k in F57) nat.font(k.charCodeAt(0), ...F57[k]);');
cut('01_font', '  const m = new Uint8Array(w * hh);', '  b = { w, h: hh, p, pad };', `  const c3 = s => { const a = hex(s); return a[0] | a[1] << 8 | a[2] << 16; }, k3 = s => s ? ink(s) : -1, buf = nat.big(s, w, hh, pad, h, t, ux, uy, gap, sh, k3(o.ol), o.hard ? 1 : 0, k3(o.hi), k3(o.ol2), o.sh ? o.sh[0] : 0, o.sh ? o.sh[1] : 0, o.sh ? ink(o.sh[2]) : -1, ...(o.grad || ['#ffffff']).map(c3));\n  b = { w, h: hh, buf, pad };`);
fn('01_font', 'blit', 'function blit(b, x, y) { nat.blit(b.buf, b.w, b.h, x, y); }\nfor (const k in SFG) SFG[k].ls.forEach((l, i) => nat.stroke(k.charCodeAt(0), SFG[k].w, i, ...l.flat()));');
// sprites: made beforehand
sub('02_sprites', '    if (this.mi) return this;\n', '    return this;\n'); cut('02_sprites', '\nconst groundShadow = ', '\n', '\n'); fnm('02_sprites', 'drawSpr', 'function drawSpr(sp, cx, by, wpx, flip, fogC, fogT) { nat.spr(sp.nid, cx, by, wpx, flip, fogC, fogT); }\nconst groundShadow = nat.shadow, SC = {}; for (const s of nat.sprites()) SC[s.name] = s;');
fnm('03_cars', 'heroSprite', 'function heroSprite(yaw, pitch, ph, brake) { return SC[`h:${yaw},${pitch},${ph},${brake}`]; }'); fnm('03_cars', 'tumbleSprite', "function tumbleSprite(i) { return SC['t:' + i]; }"); fn('03_cars', 'spinSprite', "function spinSprite(i, crew = true) { return SC[(crew ? 's:' : 'S:') + i]; }"); fn('03_cars', 'trafficSprite', 'function trafficSprite(type, color, view) { return SC[`c:${type}${color}${view}`]; }');
files['04_props'] += "\nfor (const n in P) { P[n].nid = SC['P:' + n].nid; P[n].pint = Uint32Array.from(SC['P:' + n].pint); }\n";
// the world
{ const t = files['07_render'], keep = t.match(/^(?:let FOC|const V|const TH) .*$/gm); if (keep.length !== 3) throw Error('07_render constants'); files['07_render'] = keep.join('\n').replace('let FOC = 200;', 'const FOC = 200 * K;') + `
const MATN = ${JSON.stringify(JSON.parse(fs.readFileSync(M)))}, PAL = { stars: 0, dark: 0, sun: null, m: new Proxy({}, { get: (t, n) => { const i = MATN.indexOf(n); return i < 0 ? undefined : nat.material(i); } }) }, SUN = { k: 0 };
function viewSync() { V.hor = VB[0]; V.camX = VB[1]; V.camY = VB[2]; V.camZ = VB[3]; V.stage = VB[4]; V.prog = VB[5]; V.tunnel = VB[6]; V.sunX = VB[7]; V.sunY = VB[8]; PAL.stars = VB[9]; if (VB[10] < 0) PAL.sun = null; else { SUN.k = VB[10]; PAL.sun = SUN; } PAL.dark = VB[11]; V.pal = PAL; if(G.tour)climateSky(${hd ? 'true' : ''}); }
const maxMoving = 256, positions = new Float64Array(maxMoving * 4 + 1);
positions[maxMoving * 4] = STAGES.reduce((mask, stage, i) => stage.wet ? mask | (1 << i) : mask, 0);
function renderWorld(o) {
  const n = Math.min(maxMoving, o.items.length);
  for (let i = 0; i < n; i++) {
    const it = o.items[i];
    positions[i] = it.x;
    positions[i + maxMoving] = it.z;
    positions[i + maxMoving * 2] = it.carId || 0;
    positions[i + maxMoving * 3] = it.w || 0;
  }
  nat.world(o.pos, o.x, o.hor, o.lift || 0, V.head, V.time, o.items, viewSync, drawItem, o.hero, positions.buffer, G.tapeView ?? -1${hd ? ", skyLighting()" : ""});
}
`; }
// HD combines the ten daylight bands with the initial sky copy.
if (hd) {
  sub('10_climate', 'function climateSky() {', `const bands = new Uint32Array(20), starsHD = new Float64Array(tourStars.flat());
let lastDusk=-1,lastDark=-1,lastDawn=-1;
function skyLighting() {`);
  cut('10_climate', '  if (!c || G.state !== \'race\' || V.tunnel) return;', '  const {dusk, darkness, dawn} = c;', `  if (!c || G.state !== 'race') return null;
  const {dusk, darkness, dawn} = c;
  if (dusk===lastDusk && darkness===lastDark && dawn===lastDawn) return bands.buffer;
  lastDusk=dusk;lastDark=darkness;lastDawn=dawn;`);
  sub('10_climate','    const y = Math.floor(k*hor/10), h = Math.floor((k+1)*hor/10)-y;', '');
  sub('10_climate', '    shade(0,y,W,h,sky,level);\n  }', `    bands[k]=sky; bands[10+k]=level;
  }
  return bands.buffer;
}
function climateSky(tinted=false) {
  const c=G.tour?.climate;
  if (!c || G.state !== 'race' || V.tunnel) return;
  const hor=Math.round(V.hor);
  // A standalone draw has no native background copy.
  if (!tinted) {
    skyLighting();
    for(let k=0;k<10;k++){
      const y=Math.floor(k*hor/10);
      shade(0,y,W,Math.floor((k+1)*hor/10)-y,bands[k],bands[k+10]);
    }
  }`);
  cut('10_climate','  const shift = Math.round(V.head * .1 * K);','  tourMoon(c, hor);',
    `  nat.nightStars(starsHD.buffer, Math.round(V.head * .1 * K), c.darkness * (1 - .5*c.storm));
  tourMoon(c, hor);`);
}
sub('10_game', 'q.gone = 1;', 'q.gone = 1; BROKEN.push(q); nat.setGone(q.n, 1);'); sub('10_game', 'for (const pp of T.props) if (pp) for (const p of pp) p.gone = 0;', 'for (const q of BROKEN) { q.gone = 0; nat.setGone(q.n, 0); } BROKEN.length = 0;');
// The seven views for each car are exported consecutively. Resolve once per spawn.
sub('10_game', 'hit: 0, tx: 0 });', `hit: 0, tx: 0 });
  const car = G.traffic[G.traffic.length - 1];
  car.carId = trafficSprite(car.type, car.col, 0).nid;`);
// Move mulberry32's state across the weather call once, preserving traffic RNG order.
sub('00_util', '  return r;\n}\nconst fxr', '  r.state = () => a; r.restore = n => { a = n | 0; };\n  return r;\n}\nconst fxr');
// lights and weather
cut('11_screens', 'for (let y = Math.max(V.hor + U(14), U(104)); y < U(176); y++)', '\n', 'nat.beam(X);\n'); cut('11_screens', '  if (S.wet || S.glass) for (let y = by - 2;', '\n', '  if (S.wet || S.glass) nat.wetHero(X, by, p.brake ? 1 : 0);\n');
cut('11_screens', '  if (it.type) { const vw =', '\n', '');
cut('11_screens', 'for (const o of [-20, -14, 14, 20])', '\n', 'nat.exhaust(X, by, G.frame);\n');
cut('11_screens', 'for (let j = -r | 0; j <= r; j++) for (let q = -r | 0;', ': p.c); }', 'nat.puff(x, y, r, k, p.c); }');
cut('11_screens', 'const dx = CX - V.sunX, dy = U(96)', '\n', 'nat.flare();\n');
cut('11_screens', 'backB.set(fb);', 'W - 1)]; }', 'nat.quake(dx, dy);'); cut('11_screens', 'const l = G.flash * 60; for', 'WHITE; }', 'nat.shade(0, 0, W, H, WHITE, G.flash * 60); }');
fn('11_screens', 'logo', "function logo(y) { const b = big('SUNSTREAK', LOGO); nat.logo(U(y), V.time, b.buf, b.w, b.h, CX - b.w / 2 | 0); }");
sub('11_screens', 'if (HD) trafficPump(2.5);', '');
cut('11_screens', 'const WX = Array.from(', '\nfunction weather() {', `const WX = new Float64Array(HD ? 1200 : 600), WK = ['petals', 'snow', 'rain', 'embers', 'bubbles', 'space', 'dust'];
{ const r = HD ? RNG(78) : fxr;
  if (HD) for (let i = 0; i < 600; i++) fxr();
  for (let i = 0; i < WX.length; i += 4) { WX[i] = r() * W; WX[i + 1] = r() * H; WX[i + 2] = r.range(.4, 1); WX[i + 3] = r() * 6; }
}
function weather() {`);
cut('11_screens', '  for (let i = 0; i < n; i++) {\n    const q = (HD ? WX2 : WX)[i]', '\n  }\n', '  rnd.restore(nat.weather(WK.indexOf(k), n, sp, cv, WX.buffer, rnd.state()));\n');
// the speed is written anew at each picture: its style gets a short name instead of being spelled out every time
{ const a = "{ h: 17, t: 3, sx: .85, shear: .14, grad: ['#ffffff', '#c0e8ff', '#60a0ff'], ol: '#101840', sh: [1, 2, '#080818'] }"; if (files['11_screens'].split(a).length !== 3) throw Error('speed style'); files['11_screens'] = files['11_screens'].split(a).join('SPD').replace('const CHROME =', () => `const SPD = ${a}; STYLE.set(NUM, '#1').set(NUMR, '#2').set(SPD, '#3');\nconst CHROME =`); sub('01_font', 'const key = s + JSON.stringify(o);', 'const key = s + (STYLE.get(o) || JSON.stringify(o));'); sub('01_font', 'const bigCache = new Map();', 'const bigCache = new Map(), STYLE = new Map();'); }
// Fixed geometry is drawn in native code once per frame, rather than one JS call per pixel.
cut('11_screens','if (t < 4.4 && HD) lightsHD(t);','\n','if (t < 4.4) nat.gantry(n);\n');
fnm('11_screens','lightsHD','');
fnm('11_screens','progress','');
cut('11_screens','if (HD) progress(p);','\n','\n');
cut('11_screens','  const kmh = Math.round(p.v * KMH), n = 22,','; text(\'KM/H\'', `  const kmh = Math.round(p.v * KMH);
  nat.gauges(Math.round(p.rpm * 22), G.sprint ? -1 : clamp((p.pos / SEG - START - G.stage * 3 * SEC_LEN) / (3 * SEC_LEN), 0, 1));
  const speed = speedSigns[kmh] || big(String(kmh), SPD);
  blit(speed, U(50) - speed.w, U(173)); text('KM/H'`);
// The speed and timer have a bounded vocabulary. Keep their images separate from the on-demand word cache.
sub('11_screens','function hud() {', `const speedSigns = [], timerSigns = [], urgentSigns = [];
for (let i = 0; i <= Math.round(TURBO_MAX * KMH); i++) speedSigns.push(big(String(i), SPD));
for (let i = 0; i <= 99; i++) timerSigns.push(big(pad(i,2), NUM));
for (let i = 0; i <= 10; i++) urgentSigns.push(big(pad(i,2), NUMR));
bigCache.clear();
const stageNames = STAGES.map((_, i) => 'STAGE ' + (i + 1));
const gearNames = Array.from({ length: 8 }, (_, i) => 'GEAR ' + i);
const HUDLeft = {ol: INKB, a:'l'}, HUDRight = {ol: INKB, align:1, a:'r'}, HUDMid = {ol: INKB, align:.5};
function hud() {`);
sub('11_screens','blit(big(pad(Math.max(0, Math.ceil(G.time)), 2), low ? NUMR : NUM), U(5), U(11));', `const secs = Math.max(0, Math.ceil(G.time));
  blit((low ? urgentSigns : timerSigns)[secs] || big(pad(secs,2), low ? NUMR : NUM), U(5), U(11));`);
sub('11_screens', '`GEAR ${p.gear}`', 'gearNames[p.gear]');
sub('11_screens', '  for (const m of G.msgs) {', '  if (G.msgs.length) { for (const m of G.msgs) {');
sub('11_screens', 'G.msgs = G.msgs.filter(m => m.t < m.d);', 'G.msgs = G.msgs.filter(m => m.t < m.d); }');
files['11_screens'] = files['11_screens'].replaceAll("{ ...OL, a: 'l' }", 'HUDLeft').replaceAll("{ ...OL, align: 1, a: 'r' }", 'HUDRight').replaceAll('{ ...OL, align: .5 }', 'HUDMid').replaceAll('`STAGE ${G.stage + 1}`', 'stageNames[G.stage]');
// The native renderer calls drawItem directly. Avoid filter, spread and map on every frame.
sub('11_screens','function drawScene() {', 'const movingItems = [];\nfunction drawScene() {');
cut('11_screens','const items = [...G.traffic.filter(', '\n', `const items = movingItems;
  let count = 0;
  for (let i = 0; i < G.traffic.length; i++) if (G.traffic[i].z > Pl.pos + 3) items[count++] = G.traffic[i];
  for (let i = 0; i < G.actors.length; i++) items[count++] = G.actors[i];
  items.length = count;
`);
// The list is nearly sorted. Strict comparison preserves equal-distance order.
sub('10_game','tr.sort((a, b) => a.z - b.z);', `for (let i=1;i<tr.length;i++) {
    const c=tr[i], z=c.z;
    let j=i;
    while(j>0 && tr[j-1].z>z) { tr[j]=tr[j-1]; j--; }
    if(j!==i) tr[j]=c;
  }`);
// Lower indices have not moved yet and are still sorted. Only when
// all lanes are occupied do we need to inspect cars that already moved.
// Those can overtake one another, so keep the full upper scan.
sub('10_game','const near = tr.filter(q => Math.abs(q.z - c.z) < 20); if (new Set(near.map(q => q.lane)).size === 3 && near[near.length - 1] === c)', `let lanes = 1 << (c.lane+1);
    for(let j=i-1;j>=0;j--) {
      const q=tr[j];
      if(c.z-q.z>=20) break;
      lanes |= 1 << (q.lane+1);
      if(lanes===7) {
        for(let k=i+1;k<tr.length;k++) {
          const dz=tr[k].z-c.z;
          if(dz<20 && dz>-20) { lanes=0; break; }
        }
        break;
      }
    }
    if(lanes===7)`);
// Keep all 25 steering choices and their original tie-break order.
sub('10_game','function bot(o = {}) {', 'let nearby = new Float64Array(5*32);\nfunction bot(o = {}) {');
cut('10_game','  for (let i = -12; i <= 12; i++) {','  let mx = 0;', `  let count = 0;
  if (nearby.length < 5*G.traffic.length) nearby = new Float64Array(5*G.traffic.length);
  for (let j = 0; j < G.traffic.length; j++) {
    const q = G.traffic[j], d = q.z - p.pos - CARZ;
    if (d < -4 || d > 130) continue;
    nearby[count++] = d; nearby[count++] = q.v; nearby[count++] = q.x;
    nearby[count++] = q.lane; nearby[count++] = q.w;
  }
  best = nat.lane(nearby.buffer, count, half, p.x, p.v, Math.sign(T.curve[segAt(p.pos + 90)] || 0));
  let mx = 0;`);
// Keep checkpoint typography ready before a transition starts.
sub('11_screens','const stageNames = STAGES.map',`const banners = STAGES.map(({name}) => big(name, { h: 18, t: 3.4, sx: name.length > 14 ? .7 : .85, shear: .18, ...CHROME, sh: [2, 2, '#100418'] }));
big('CHECKPOINT', { h: 25, t: 5, sx: .8, shear: .2, grad: ['#ffffff', '#fff080', '#ffb020', '#ff6020'], ol: '#401008', sh: [2, 2, '#200410'] });
const stageNames = STAGES.map`);
sub('11_screens', "const nm = STAGES[G.stage].name; bigC(nm, x, 61, { h: 18, t: 3.4, sx: nm.length > 14 ? .7 : .85, shear: .18, ...CHROME, sh: [2, 2, '#100418'] });", "const sign = banners[G.stage]; blit(sign, UX(x)-sign.w*.5, U(61)-sign.pad);");
// words for a pad, and the picture setting
files['11_screens'] = files['11_screens'].replace(/CRT DISPLAY/g, 'SOFT DISPLAY').replace(/PRESS ENTER/g, 'PRESS START'); sub('11_screens', "'ENTER  YES      ESC  NO'", "'START  YES      SELECT  NO'"); sub('11_screens', "'UP / DOWN LETTER    ENTER NEXT'", "'UP / DOWN LETTER    A NEXT'");
cut('11_screens', "[['ARROWS / WASD'", "'320X200 / HD, ON THIS MENU']]", "[['STICK / D-PAD', 'STEER'], ['A / R', 'GAS'], ['B / X / L', 'BRAKE'], ['START', 'PAUSE'], ['SELECT', 'BACK'], ['KEYBOARD', 'ARROWS, ENTER, ESC']]");
sub('10_sprint', 'ENTER  RACE     ESC  MENU', 'A  RACE     SELECT  MENU');
// Keep the DISPLAY switch in the same column despite the wider label.
sub('11_screens', 'text(m, 160, y, on', 'text(m, i === 3 ? 157 : 160, y, on');
// Afficher les boutons de la manette et réutiliser les décors des deux raids.
sub('10_tour','ENTER  START       ESC  BACK','A  START       SELECT  BACK');
files['10_hydro']=files['10_hydro'].replaceAll('ENTER  ','A  ').replaceAll('ESC  SKIP','SELECT  SKIP');
sub('10_interlude','b.art = bonusArtwork(i.mode);','b.art = raidArt[i.mode];');
files['10_interlude']=files['10_interlude'].replaceAll('ENTER  ','A  ').replace('ESC  SKIP','SELECT  SKIP');
// Resolution is fixed per native executable. Let the player listen to all ten tracks instead.
sub('11_screens', "const MENU = () =>", "const jukebox = Object.keys(SONGS); let track = 0;\nconst MENU = () =>");
cut('11_screens', '`RESOLUTION  ', '`, ', '`JUKEBOX  < ${pad(track + 1, 2)} >`, ');
sub('11_screens', "text(G.menu === 1 ? STAGES", "text(G.menu === 2 ? (store.d.mus ? SONGS[jukebox[track]].name + '    /    A NEXT' : 'MUSIC OFF') : G.menu === 1 ? STAGES");
sub('14_main', 'if (p.hd) toggleHD(); ', '');
sub('14_main', 'if (G.pageT > 14)', 'if (G.menu !== 2 && G.pageT > 14)');
sub('14_main', 'if (p.u || p.d) { G.menu = tourOrder[(tourOrder.indexOf(G.menu)+(p.d?1:7))%8];', `if (p.u || p.d) {
      if (G.menu === 2) { track = 0; audio.song('title'); }
      G.menu = tourOrder[(tourOrder.indexOf(G.menu)+(p.d?1:7))%8];`);
sub('14_main', 'if (d || p.ok) toggleHD();', `if (d || p.ok) {
      track = (track + (d || 1) + jukebox.length) % jukebox.length;
      audio.song(jukebox[track]);
    }`);
files['10_arcade'] = files['10_arcade'].replaceAll('ENTER  ', 'A  ').replaceAll('ESC  MENU','SELECT  MENU');
files['10_challenge'] = files['10_challenge'].replaceAll('ENTER  ', 'A  ').replaceAll('ESC  MENU','SELECT  MENU');
fnm('10_ghost','drawGhost',`function drawGhost(X,Y,scale,fog,fogC,it,z) {
  const opacity = clamp((z-CARZ)/4 + Math.abs(it.x-Pl.x)/3,0,1);
  nat.ghost(heroSprite(it.pose,0,0,0).nid,X,Y-it.y*scale,3.14*scale,
    Math.round((1-fog/256)*opacity*175),CYAN);
}`);
// input, loading, clock
for (const [a, z, b] of [["addEventListener('keydown'", '\n', ''], ['const lose =', '\n', ''], ["const tch = e =>", '\n', ''], ["addEventListener('mousedown'", '\n', '']]) cut('14_main', a, z, b + '\n');
// SDL already sends a button mask. A held Start keeps the meaning it had on the initial press.
cut('14_main', 'let gpP = {};', '\n', `const gpS = { l:0, r:0, g:0, b:0, ax:0 };
let padBits = 0, padY = 0, lastPad = 0;
function gamepad() {
  let bits = padBits;
  gpS.g = !!(bits & 33) || G.state === 'flight' && (!!(bits & 256) || padY < -.25);
  gpS.b = !!(bits & 22) || G.state === 'flight' && (!!(bits & 512) || padY > .25);
  if (gpS.ax < -.6) bits |= 1024;
  if (gpS.ax > .6) bits |= 2048;
  if (padY < -.6) bits |= 256;
  if (padY > .6) bits |= 512;
  const down = bits & ~lastPad;
  lastPad = bits;
  if (!down) return;
  if (down & 128) press[G.state === 'race' || G.state === 'ready' || G.state === 'flight' ? 'pause' : 'ok'] = 1;
  if (down & 1) press.ok = 1;
  if (down & 64) press.esc = 1;
  if (down & 256) press.u = 1;
  if (down & 512) press.d = 1;
  if (down & 1024) press.l = 1;
  if (down & 2048) press.r = 1;
}
`);
cut('14_main', '// switching grid:', 'let prepN = 0,', 'buildTrack(); { let n = 0; for (let i = 0; i <= NSEG; i++) for (const q of T.props[i] || []) q.n = n++; } layout(); toTitle();\n// end native initialization');
{ const t = files['14_main'], i = t.indexOf('// end native initialization'); if (i < 0) throw Error('14_main: loading'); files['14_main'] = t.slice(0, i); }
const pre = `"use strict";
const timers = []; globalThis.setTimeout = (f, ms) => { timers.push([Math.round(ms * .06), f]); }; const saveSlot = k => k === 'sunstreak' ? -1 : /^sunstreak[.]ghost[.]1[.][0-7]$/.test(k) ? +k.slice(-1) : -2;
globalThis.localStorage = { getItem: k => nat.load(saveSlot(k)), setItem(k,s) { if (!nat.save(s,saveSlot(k))) throw Error("save failed"); } };
const MS = ${hd ? 16 : 8}, TEX = {}, BROKEN = [];
`, glue = `
function layout() { nat.display(store.d.crt); }
const audio = (() => { let cur = null, engT = 0; return {
  ctx: 1, start() { }, suspend() { }, fade(v) { nat.fade(v); }, voice(n, w = 0) { if (n) nat.say(n, w); }, vols() { nat.vols(Math.pow(store.d.mus / 10, 1.4) * 1.05, Math.pow(store.d.sfx / 10, 1.3) * .95); },
  tape() { cur = null; this.fade(0); this.sfx('slide'); },
  cueTape() { this.sfx('clack'); this.song(0); this.fade(1); },
  holdTape(b) { nat.holdTape(b); },
  song(k) { const id = typeof k === 'number' ? 's' + k : k; if (id === cur) return; cur = id; nat.song(id || ''); }, sfx(n, a) { if (!G.demo || G.state === 'title' && /move|sel|coin/.test(n)) nat.sfx(n, a || 0); },
  engine(on) { if (++engT % 2) return; nat.engine(on ? 1 : 0, Pl.rpm, Pl.v / VMAX, Pl.gas ? 1 : 0, Pl.skid, Pl.off ? 1 : 0, V.tunnel ? 1 : 0); } }; })();
`, post = `
const raidArt = [bonusArtwork(0), bonusArtwork(1)];
fb.fill(0);
audio.vols();
function natTick() { tick(); for (let i = timers.length - 1; i >= 0; i--) if (--timers[i][0] <= 0) timers.splice(i, 1)[0][1](); }
globalThis.natStep = n => { while (n-- > 0) natTick(); draw(); };
const KEYC = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS', 'Enter', 'Space', 'NumpadEnter', 'Escape', 'KeyP', 'KeyM', 'KeyC'];
globalThis.natKey = (i, down) => { const k = MAPK[KEYC[i]]; if (down) press[k] = 1; keys[k] = down; };
globalThis.natPad = (bits, x, y) => {
  padBits = bits; padY = y;
  gpS.ax = Math.abs(x) > .16 ? x : 0;
  gpS.l = !!(bits & 1024); gpS.r = !!(bits & 2048);
  gpS.g = !!(bits & 33); gpS.b = !!(bits & 22);
};
`;
const order = Object.keys(files), at = order.indexOf('11_screens'); let js = pre; order.forEach((f, i) => { js += `// ===== ${f}\n${files[f]}\n`; if (i === at) js += glue; }); fs.writeFileSync(O, js + post);
