// ---------------------------------------------------------------- input and the 60 Hz loop
const keys = {}, press = {}; const MAPK = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', Enter: 'ok', Space: 'ok', NumpadEnter: 'ok', Escape: 'esc', KeyP: 'pause', KeyC: 'crt', KeyH: 'hd', KeyM: 'mute' };
addEventListener('keydown', e => { const k = MAPK[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey) return; e.preventDefault(); audio.start(); if (!e.repeat) press[k] = 1; keys[k] = 1; }); addEventListener('keyup', e => { const k = MAPK[e.code]; if (k) keys[k] = 0; });
const lose = () => { for (const k in keys) keys[k] = 0; for (const k in touch) touch[k] = 0; clearP(); if (G.state === 'race' || G.state === 'ready' || G.state === 'flight') pause(); }; addEventListener('blur', lose); document.addEventListener('visibilitychange', () => { audio.suspend(document.hidden); if (document.hidden) lose(); });
const touch = { l: 0, r: 0, b: 0, g: 0, on: 0 }; const tch = e => screenTouch(e); for (const n of ['touchstart', 'touchmove', 'touchend', 'touchcancel']) document.addEventListener(n, tch, { passive: false });
addEventListener('mousedown', () => { audio.start(); if (G.state === 'title' && G.page) press.ok = 1; });
let gpP = {}; const gpS = { l: 0, r: 0, g: 0, b: 0, ax: 0 }; function gamepad() { gpS.l = gpS.r = gpS.g = gpS.b = gpS.ax = 0; const list = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of list) if (p && p.connected) { const b = i => p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > .3), ax = p.axes[0] || 0; gpS.ax = Math.abs(ax) > .16 ? ax : 0; gpS.l = b(14); gpS.r = b(15); gpS.g = b(0) || b(7) || G.state === 'flight' && (b(12) || p.axes[1] < -.25); gpS.b = b(1) || b(2) || b(6) || G.state === 'flight' && (b(13) || p.axes[1] > .25); const n = { ok: b(0) || b(9) && G.state !== 'race' && G.state !== 'ready' && G.state !== 'flight', pause: b(9) && (G.state === 'race' || G.state === 'ready' || G.state === 'flight'), l: b(14) || ax < -.6, r: b(15) || ax > .6, u: b(12) || p.axes[1] < -.6, d: b(13) || p.axes[1] > .6, crt: b(8) }; for (const k in n) { if (n[k] && !gpP[k]) { press[k] = 1; audio.start(); } } gpP = n; return; } gpP = {}; }
function setState(s) { G.state = s; G.t = 0; }
function toTitle() { G.routeImage=G.tour=G.interlude=null; store.retry(); if (G.tape) audio.holdTape(false); tapeCar = tapeFrame = null; setState('title'); G.page = 0; G.menu = 0; G.sel = store.d.reached; G.pageT = 0; demoAt(0); audio.fade(1); audio.song('title'); }
let demoN = 0; function demoAt(n) { demoN = n; const st = n % NST; resetRun(st, 1); const f = [.05, .7, .1, .72, .18, .4, .2, .3][st]; Pl.pos = (START + st * 3 * SEC_LEN + f * 3 * SEC_LEN) * SEG; Pl.v = 66; Pl.x = 0; G.traffic = []; for (let i = 0; i < 9; i++) spawn(60 + i * 50); G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos); if (G.evI < 0) G.evI = T.ev.length; V.head = Pl.pos * .02 + st * 90; }
function startRun(st, campaign = false) {
  G.routeImage=G.tour=G.interlude=null;
  G.demo = 0; resetRun(st, 0); setState('ready');
  G.tape = campaign && st === 0;
  if (G.tape) {
    G.tapeClicked = false; G.tapeVoice = false; tapeCar = null;
    audio.tape();
  } else { audio.fade(1); audio.song(st); audio.voice('ready', .9); }
}
function tapeTick(skip) {
  if (!G.tapeClicked && (skip || G.t >= 31 * DT)) {
    G.tapeClicked = true; audio.cueTape(skip);
  }
  if (!G.tapeVoice && G.t >= .9) { G.tapeVoice = true; audio.voice('ready'); }
  if (skip || Math.round(G.t * 60) >= 180) { G.tape = false; tapeCar = tapeFrame = null; }
  if (skip && !G.tapeVoice) audio.voice('ready', Math.max(0, .9 - G.t));
}
function pause() { if (G.state !== 'race' && G.state !== 'ready' && G.state !== 'flight') return; if (G.tape) audio.holdTape(true); G.back = G.state; G.backT = G.t; G.snap = fb.slice(); G.state = 'pause'; G.menu = 0; audio.engine(0); audio.fade(G.tape && !G.tapeClicked ? 0 : .25); }
function finishRun() { const q = store.d.scores; if (G.score > q[q.length - 1][1]) { setState('entry'); G.ini = [0, 0, 0]; G.inp = 0; } else toTitle(); }
function tick() {
  gamepad(); G.frame++; G.clock = (G.clock || 0) + DT; G.t += DT; const p = press, S = G.state; if (p.crt) { store.d.crt ^= 1; store.save(); layout(); audio.sfx('move'); } if (p.mute) { if (store.d.mus) { G.mus = store.d.mus; store.d.mus = 0; } else store.d.mus = G.mus || 8; audio.vols(); store.save(); }
  G.shake = Math.max(0, G.shake - DT); G.flash = Math.max(0, G.flash - DT * 2.2); G.nearT = Math.max(0, (G.nearT || 0) - DT);
  const world = c => { updCar(DT, c); updTraffic(DT); updActors(DT); };
  if (S === 'title') {
    if (G.t > .3 && G.t - DT <= .3 && audio.ctx) audio.voice('title', .5); G.pageT += DT; if (G.clock - (G.demoC || 0) > 13) { G.demoC = G.clock; demoAt(demoN + 1); } world(bot()); if (Pl.v < 40) Pl.v = 60;
    if (p.hd) toggleHD(); const any = p.u || p.d || p.l || p.r || p.ok || p.esc; if (any) G.pageT = 0; if (G.page) { if (any) { G.page = 0; audio.sfx('move'); } else if (G.pageT > 9) { G.page = (G.page + 1) % 3; G.pageT = 0; } }
    else { if (G.pageT > 14) { G.page = 1; G.pageT = 0; } if (p.u || p.d) { G.menu = tourOrder[(tourOrder.indexOf(G.menu)+(p.d?1:7))%8]; audio.sfx('move'); } const d = (p.r ? 1 : 0) - (p.l ? 1 : 0); if (G.menu === 1) {
      if (d) { G.sprintSel = ((G.sprintSel || 0) + d + NST) % NST; audio.sfx('move'); }
      if (p.ok) { G.sel = G.sprintSel || 0; startSprint(G.sel); }
    } else if (G.menu === 7) {
      if(p.ok) tourMenu();
    } else if (G.menu === 6) {
      if (d) chooseArcade(d);
      if (p.ok) startBonus(G.arcade || 0);
    } else if (G.menu === 0) { if (d) { G.sel = clamp(G.sel + d, 0, store.d.reached); audio.sfx('move'); } if (p.ok) { if (G.sel) audio.sfx('coin'); startRun(G.sel, true); } } else if (G.menu === 2) { if (d || p.ok) toggleHD(); } else if (G.menu === 3) { if (d || p.ok) { store.d.crt ^= 1; layout(); store.save(); audio.sfx('sel'); } } else if (d || p.ok) { const k = G.menu === 4 ? 'mus' : 'sfx'; store.d[k] = p.ok ? (store.d[k] + 1) % 11 : clamp(store.d[k] + d, 0, 10); audio.vols(); store.save(); audio.sfx('move'); } }
  } else if (S === 'routeMap') tourMapTick(p);
  else if (S === 'tourFinish') {
    if(G.t>.6 && (p.ok || p.esc)) {toTitle();G.menu=7;}
  } else if (S === 'interlude') interludeTick(p);
  else if (S === 'flight') {
    if (p.pause || p.esc) pause();
    else if ((G.interlude?.mode===2 ? hydroTick : bonusTick)(G.flight, { l:keys.l || touch.l || gpS.l, r:keys.r || touch.r || gpS.r,
      g:keys.u || gpS.g || touch.g, b:keys.d || touch.b || gpS.b, ax:gpS.ax })) { if(G.tour) tourBonusFinish(); else finishBonus(); }
  } else if (S === 'bonusResult') {
    if (p.l || p.r) chooseArcade(p.r ? 1 : -1);
    if (p.esc || p.pause) arcadeMenu();
    else if (p.ok) startBonus(G.arcade);
  } else if (S === 'ready' || S === 'race') {
    if (p.pause || p.esc) { pause(); clearP(); return; } const c = { l: keys.l || touch.l || gpS.l, r: keys.r || touch.r || gpS.r, g: keys.u || gpS.g || (touch.on && !touch.b), b: keys.d || touch.b || gpS.b, ax: gpS.ax };
    if (G.auto) Object.assign(c, bot({ skill: G.auto }));
    if (S === 'ready') { if (G.tape) tapeTick(p.ok); for (const k of [1, 2, 3]) if (G.t >= k && G.t - DT < k) audio.sfx('b1'); Pl.rpm = lerp(Pl.rpm, c.g ? .75 + Math.sin(G.clock * 30) * .06 : .12, .1); Pl.gas = c.g; updTraffic(DT); G.traffic.forEach(q => { q.z = Math.max(q.z, Pl.pos + 100); }); if (G.t >= 4) { setState('race'); audio.sfx('b2'); audio.voice('go'); if (c.g) Pl.v = 6; G.banner = 0; setTimeout(() => { if (G.state === 'race') { G.banner = 4.2; audio.voice(STAGES[G.stage].voice); } }, 1300); } }
    else if (G.challenge) challengeStep(c);
    else if (G.sprint) {
      G.sprint.frames++;
      world(c);
      // A tumble can carry the car past the gate before normal driving resumes.
      if (G.state === 'race' && Pl.pos + CARZ >= secStart(G.section + 1) * SEG) finishSprint();
      if (G.state === 'race' && G.sprint.path) tickGhost(G.sprint);
    }
    else { world(c);
      if(G.tour) {
        tourStep();
        if(G.state!=='race') {clearP();return;}
      }
      const o = G.time; G.time -= DT; if (G.time < 10 && Math.ceil(o) !== Math.ceil(G.time) && G.time > 0) { audio.sfx('tick'); if (!G.hurry) { G.hurry = 1; audio.voice('hurry'); } } if (G.time <= 0 && G.state === 'race') { G.time = 0; if (Pl.v < 6 || (G.tA = (G.tA || 0) + DT) > 0) { G.tA = 0; setState('over'); audio.voice('over', .5); audio.fade(.35); } } }
    audio.engine(G.state === 'race' || G.state === 'ready' ? 1 : 0);
  } else if (S === 'result') {
    if (p.l || p.r) { G.sel = (G.sel + (p.r ? 1 : NST - 1)) % NST; audio.sfx('move'); }
    G.sprintSel = G.sel;
    if (p.esc || p.pause) { if (G.sprint.rival) arcadeMenu(); else { toTitle(); G.menu = 1; } }
    else if (p.ok) { if (G.sprint.rival) startBonus(4); else startSprint(G.sel); }
  } else if (S === 'over') { world({ l: 0, r: 0, g: 0, b: Pl.v > 1 }); if (Math.abs(Pl.x) > 6) Pl.x *= .98; audio.engine(Pl.v > 2); if (G.t > 2.6) { const c = (G.t - 2.6) * .9; if (Math.floor(c) !== Math.floor(c - DT * .9)) audio.sfx('tick'); if (p.ok) { audio.sfx('coin'); if(G.tour) tourRetry(); else startRun(G.stage); } else if (c > 10 || p.esc) {if(G.tour) {toTitle();G.menu=7;} else finishRun();} } }
  else if (S === 'goal') { G.goalT += DT; world({ ...bot(), g: Pl.v < 14 && G.goalT < 3, b: Pl.v > 16 || G.goalT > 3 }); G.fire = 1; audio.engine(Pl.v > 2); if (G.goalT > 5.4 && !G.tal) { G.tal = 1; G.score += G.left * 20000 + (G.stats.crash ? 0 : 500000); audio.sfx('coin'); audio.voice('congrats'); } if (G.goalT > 8 && p.ok || G.goalT > 26) { G.tal = 0; setState('credits'); audio.engine(0); audio.engine(0); G.demo = 1; const sc = G.score, st = G.stats; resetRun(0, 1); G.score = sc; G.stats = st; Pl.pos = (START + 2.05 * SEC_LEN) * SEG; Pl.v = 60; G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos); G.stage = 9; } }
  else if (S === 'credits') { world(bot()); if (Pl.pos > (START + 2.95 * SEC_LEN) * SEG) Pl.pos -= .85 * SEC_LEN * SEG; if (G.t > 5 && p.ok || G.t > 64) { G.stage = 8; finishRun(); } }
  else if (S === 'entry') { G.demo = 1; world(bot()); if (p.u || p.d) { G.ini[G.inp] = (G.ini[G.inp] + (p.u ? 1 : LET.length - 1)) % LET.length; audio.sfx('move'); G.rep = .32; } else if (keys.u || keys.d) { G.rep -= DT; if (G.rep < 0) { G.rep = .07; G.ini[G.inp] = (G.ini[G.inp] + (keys.u ? 1 : LET.length - 1)) % LET.length; } } if (p.l) G.inp = Math.max(0, G.inp - 1); if (p.ok || p.r) { audio.sfx('sel'); if (++G.inp > 2) { store.d.scores.push([G.ini.map(i => LET[i]).join(''), G.score, G.stage + 1]); store.d.scores.sort((a, b) => b[1] - a[1]); store.d.scores.length = 5; store.save(); toTitle(); G.page = 1; } } }
  else if (S === 'pause') { if (p.u || p.d) { G.menu = (G.menu + (p.d ? 1 : 2)) % 3; audio.sfx('move'); } const go = () => { if (G.tape) audio.holdTape(false); G.state = G.back; G.t = G.backT; audio.fade(G.tape && !G.tapeClicked ? 0 : 1); }; if (p.pause || p.esc) go(); else if (p.ok) { if (G.menu === 0) go(); else if (G.menu === 1) { store.d.crt ^= 1; store.save(); layout(); } else if (G.tour && G.flight) tourBonusSkip(); else if (G.flight || G.challenge || G.sprint?.rival) arcadeMenu(); else toTitle(); } }
  clearP();
}
const clearP = () => { for (const k in press) press[k] = 0; };
// switching grid: new buffers and textures; sprites and backdrops are drawn again from their originals at the new size
function setMode(on) {
  HD = on ? 1 : 0; K = HD ? 1.8 : 1; W = HD ? 640 : 320; H = HD ? 360 : 200; N = W * H; CX = W / 2; FOC = 200 * K; BW = HD ? 2048 : 1024; fb = new Uint32Array(N); back = new Uint32Array(N); backB = new Uint32Array(N);
  for (const s of ALL) { if (s.draw) s.mi = null; s.cache.clear(); } heroCache.clear(); tumbleCache.clear(); trafCache.clear(); trafJobs.clear(); palCache.clear(); bigCache.clear(); buildTex(); V.pal = null; if (CRT) CRT.mode(); layout();
}
function toggleHD() { store.d.hd = HD ? 0 : 1; store.save(); audio.sfx('coin'); setMode(store.d.hd); G.flash = 1; prepare(); }
buildTrack(); addEventListener('resize', layout); if (store.d.hd && location.hash !== '#dev') setMode(1); else layout(); toTitle();
let prepN = 0, load = null; function prepare() { const me = ++prepN, L = []; load = null; // HD: everything is drawn behind a progress bar, so nothing is left to do during the race
  if (HD) { for (let y = -3; y <= 3; y++) for (let p = -1; p < 2; p++) if (!p || Math.abs(y) < 2) for (let f = 0; f < 4; f++) L.push(() => { const s = heroSprite(y, p, f, 0); s.mips(); s.size(U(132)); }); } for (let y = -2; y <= 2; y++) for (let f = 0; f < 4; f++) for (let t = -1; t < 2; t++) L.push(() => heroSprite(y, t, f, 0)); for (let i = 0; i < 16; i++) L.push(() => tumbleSprite(i), () => spinSprite(i)); for (const n in P) L.push(() => { P[n].build(); if (HD) P[n].mips(); }); L.push(...STAGES.flatMap(s => s.layers.map(l => () => layerOf(l)))); if (HD) { for (let y = -3; y <= 3; y++) for (let f = 0; f < 4; f++) L.push(() => { const s = heroSprite(y, 0, f, 1); s.mips(); s.size(U(132)); }); load = { L, n: L.length }; return; } // prepare artwork in idle slices while the title runs
  const run = () => { if (me !== prepN) return; const t = performance.now(); while (L.length && performance.now() - t < 5) L.shift()(); if (L.length) setTimeout(run, 8); }; if (location.hash !== '#dev') setTimeout(run, 300); }
prepare();
function loading(k) { fb.fill(0xff180810); bigC('SUNSTREAK', 160, 58, LOGO); text('DRAWING THE HD ARTWORK', 160, 122, CYAN, { ...OL, align: .5 }); rect(UX(80), U(136), U(160), U(6), 0xff483038); rect(UX(80) + 2, U(136) + 2, Math.round((U(160) - 4) * k), U(6) - 4, YEL); }
let last = 0, acc = 0; function frame(t) { requestAnimationFrame(frame); const d = Math.min(.1, (t - last) / 1000 || 0); last = t; if (load) { const a = performance.now(); while (load.L.length && performance.now() - a < 60) load.L.shift()(); loading(1 - load.L.length / load.n); present(); if (!load.L.length) load = null; clearP(); acc = 0; return; } acc += d; let n = 0; while (acc >= DT - .0005 && n < 5) { tick(); acc -= DT; n++; } if (n === 5) acc = 0; if (n) { draw(); present(); } }
if (location.hash !== '#dev') requestAnimationFrame(frame);
