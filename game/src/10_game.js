// ---------------------------------------------------------------- game rules
const VMAX = 80, KMH = 293 / VMAX, DT = 1 / 60;
// A damaged leaderboard or replay must not disable unrelated records.
function loadProfile(raw) {
  const def = { reached: 0, crt: 1, hd: 0, mus: 8, sfx: 9, scores: [
    ['ACE', 5000000, 8], ['SHI', 3500000, 6], ['BA!', 2200000, 4], ['DOG', 1200000, 3], ['CAR', 500000, 1]
  ] };
  let d = {};
  try { d = JSON.parse(raw); } catch { }
  if (!d || typeof d !== 'object' || Array.isArray(d)) d = {};
  d = { ...def, ...d };
  const valid = (v, min, max) => Number.isSafeInteger(v) && v >= min && v <= max;
  for (const [k, max] of [['reached', NST - 1], ['crt', 1], ['hd', 1], ['mus', 10], ['sfx', 10]]) {
    if (!valid(d[k], 0, max)) d[k] = def[k];
  }
  for (const [k, count] of [['sprints', NST], ['arcade', 4]]) {
    if (d[k] == null) continue;
    const records = {};
    if (typeof d[k] === 'object') for (let i = 0; i < count; i++) {
      if (valid(d[k][i], 1, 2147483647)) records[i] = d[k][i];
    }
    d[k] = records;
  }
  const scores = Array.isArray(d.scores) ? d.scores.filter(row => Array.isArray(row) &&
    typeof row[0] === 'string' && row[0].length <= 3 && Number.isFinite(row[1]) &&
    row[1] >= 0 && valid(row[2], 1, NST + 1)) : [];
  if (!scores.length) d.scores = def.scores;
  else {
    d.scores = scores.sort((a,b) => b[1] - a[1]).slice(0, 5);
    while (d.scores.length < 5) d.scores.push(['---', 0, 1]);
  }
  return d;
}
const store = (() => {
  let raw;
  try { raw = localStorage.getItem('sunstreak'); } catch { }
  const d = loadProfile(raw);
  // Keep the previous on-disk replay until its replacement time has been saved.
  const pending = new Map();
  let dirty = false;
  function flushReplays() {
    if (dirty) return;
    for (const [key, value] of pending) {
      try { localStorage.setItem(key, value); pending.delete(key); } catch { }
    }
  }
  return {
    d,
    get warning() { return dirty ? 'PROGRESS NOT SAVED' : pending.size ? 'REPLAY NOT SAVED' : ''; },
    replay(key) { return pending.get(key) ?? localStorage.getItem(key); },
    queueReplay(key, value) { pending.set(key, value); flushReplays(); },
    save() {
      try { localStorage.setItem('sunstreak', JSON.stringify(d)); dirty = false; }
      catch { dirty = true; return false; }
      flushReplays();
      return true;
    },
    retry() { if (dirty) this.save(); else flushReplays(); }
  };
})();
const G = { state: 'title', t: 0, time: 0, score: 0, traffic: [], actors: [], parts: [], msgs: [], combo: 0, stage: 0, section: 0, shake: 0, frame: 0, menu: 0, sel: 0, flash: 0, evI: 0, demo: 1, hor: 84, bumpT: 0, stats: {} };
const Pl = { pos: START * SEG - 6, x: 0, v: 0, st: 0, gear: 1, rpm: 0, crash: 0, spin: 0, h: 0, vh: 0, vy: 0, brake: 0, gas: 0, off: 0, skid: 0, ph: 0, slope: 0 };
const In = { l: 0, r: 0, g: 0, b: 0 }; // driving input, -held-
const segAt = z => clamp(Math.floor(z / SEG), 0, NSEG - 1);
const S_ = () => STAGES[T.st[segAt(Pl.pos + CARZ)]];
const push = (v, c) => T.curve[c] * (v / VMAX) * (v / VMAX) * 1.45;
const STEER = 9.6;
function msg(s, o = {}) { G.msgs = G.msgs.filter(m => m.slot !== (o.slot || 0)); G.msgs.push({ s, t: 0, d: o.d || 1.6, slot: 0, ...o }); }
function resetRun(stage, demo) {
  G.tape = false; G.tapeView = null; G.sprint = null; G.flight = null; G.challenge = null;
  const sec = stage * 3; Object.assign(Pl, { pos: (stage ? secStart(sec) + 3 : START - 4.2) * SEG - CARZ, x: 0, v: 0, st: 0, gear: 1, crash: 0, spin: 0, h: 0, vh: 0, vy: 0, skid: 0, brake: 0 });
  Object.assign(G, { traffic: [], actors: [], parts: [], msgs: [], combo: 0, stage, section: sec, time: TIME[sec] + (stage ? 4 : 0), t: 0, demo, shake: 0, flash: 0, evI: T.ev.findIndex(e => e.seg * SEG > Pl.pos + 40), goalT: 0, passed: 0, hurry: 0, near: 0, tA: 0 }); if (G.evI < 0) G.evI = T.ev.length;
  if (!demo) { G.score = 0; G.stats = { near: 0, crash: 0, top: 0, pass: 0, smash: 0 }; }
  for (const pp of T.props) if (pp) for (const p of pp) p.gone = 0; V.head = Pl.pos * .02; for (let i = 0; i < STAGES[stage].traf; i++) spawn(120 + i * 55);
}
function spawn(d) {
  const z = Pl.pos + d; if (z > (TOTAL - 40) * SEG) return; const S = STAGES[T.st[segAt(z)]], lane = fxr.int(-1, 1), type = fxr.pick(S.types); if (G.traffic.some(c => Math.abs(c.z - z) < 16)) return;
  G.traffic.push({ z, lane, x: lane * S.half * .64, v: (type === 'truck' || type === 'bus' ? 29 : fxr.range(33, 46)) + G.section * .28, type, col: fxr.pick(type === 'ducks' ? ['red', 'blue', 'teal'] : type === 'sub' ? ['yellow', 'orange', 'teal', 'pink'] : ['blue', 'yellow', 'teal', 'white', 'purple', 'orange', 'green', 'pink', 'black']), w: TRAFFIC[type].w / 2, L: TRAFFIC[type].L, wait: fxr.range(1, 5), sw: 0, passed: 0, hit: 0, tx: 0 });
}
function updTraffic(dt) {
  if (G.sprint) return;
  const S = S_(), tr = G.traffic; const want = Math.round(S.traf * (.8 + (G.section % 3) * .15)); if (tr.length < want && fxr() < .06) spawn(fxr.range(370, 440));
  tr.sort((a, b) => a.z - b.z);
  for (let i = tr.length - 1; i >= 0; i--) {
    const c = tr[i], half = STAGES[T.st[segAt(c.z)]].half; c.z += c.v * dt; let slow = 0; for (let k = i + 1; k < tr.length && tr[k].z < c.z + 26; k++) if (Math.abs(tr[k].x - c.x) < 2.4 && tr[k].v < c.v) slow = tr[k];
    if (slow && slow.z - c.z < 16) c.v = Math.max(slow.v, c.v - 14 * dt);
    c.wait -= dt; if (c.wait < 0) { c.wait = fxr.range(2.5, 7) - G.section * .06; const nl = clamp(c.lane + (fxr() < .5 ? -1 : 1), -1, 1), rel = c.z - Pl.pos; if (nl !== c.lane && (rel > 58 || rel < -4) && !tr.some(q => q !== c && q.lane === nl && Math.abs(q.z - c.z) < 22) && fxr() < .3 + G.section * .02) c.lane = nl; }
    const tx = c.lane * half * .64; c.x += clamp(tx - c.x, -2.6 * dt, 2.6 * dt); if (c.hit > 0) { c.hit -= dt; c.x += c.tx * dt; }
    // never three abreast: the front car of a wall pulls away
    const near = tr.filter(q => Math.abs(q.z - c.z) < 20); if (new Set(near.map(q => q.lane)).size === 3 && near[near.length - 1] === c) c.v = Math.min(60, c.v + 22 * dt);
    const rel = c.z - Pl.pos - CARZ; if (rel < -30 || rel > 560 || c.z > (TOTAL + 5) * SEG && rel < -10) { tr.splice(i, 1); continue; }
    if (!c.passed && rel < -1 && !G.demo && !Pl.crash) { c.passed = 1; G.passed++; G.stats.pass++; const gap = Math.abs(c.x - Pl.x) - c.w - 1; if (gap < .55 && Pl.v > 45) { G.combo = G.nearT > 0 ? Math.min(9, G.combo + 1) : 1; G.nearT = 4; const b = 1000 * G.combo; G.score += b; G.stats.near++; msg(`${['CLOSE!', 'NICE!', 'SLICK!', 'WILD!', 'INSANE!'][Math.min(4, G.combo - 1)]} +${b}`, { slot: 2, d: 1, small: 1 }); audio.sfx('near', G.combo); if (G.combo === 3) audio.voice('nice'); } else G.score += 200; }
    if (!Pl.crash && !Pl.spin && rel < 2.9 && rel > -2.8 && Math.abs(c.x - Pl.x) < c.w + .86 && Pl.h < .9) { // contact
      if(G.tour?.turbo){turboCancel();slideCancel();}
      if (rel > .4) { const dv = Pl.v - c.v; if (dv > 0) { Pl.v = Math.max(10, c.v * .72); c.v = Math.min(66, c.v + dv * .3); Pl.x += Math.sign(Pl.x - c.x || 1) * .4; c.hit = .4; c.tx = Math.sign(c.x - Pl.x || 1) * 2.2; G.shake = .4; G.combo = 0; audio.sfx('bump'); sparks(160 + (Pl.x - V.camX) * 42, 172, 14); if (dv > 34) { Pl.spin = 1; audio.sfx('skid'); } } } else { Pl.x += Math.sign(Pl.x - c.x || 1) * .12; Pl.v *= .997; c.hit = .35; c.tx = Math.sign(c.x - Pl.x || 1) * 2.4; c.v = Math.max(18, c.v - 12 * dt); if (G.frame % 5 === 0) { sparks(160 + (Pl.x - V.camX + Math.sign(c.x - Pl.x)) * 42, 176, 4); audio.sfx('scrape'); } }
    }
  }
}
const P_ = (o) => { if (G.parts.length < 260) G.parts.push({ life: 1, t: 0, vx: 0, vy: 0, g: 0, c: 0xffffffff, r: 0, ...o }); };
function sparks(x, y, n) { for (let i = 0; i < n; i++) P_({ x, y, vx: fxr.range(-120, 120), vy: fxr.range(-150, -20), g: 420, life: fxr.range(.2, .5), c: fxr.pick([0xff80ffff, 0xffffffff, 0xff30b0ff]) }); }
function burst(x, y, cols, n, sp = 160) { for (let i = 0; i < n; i++) { const a = fxr() * TAU, s = fxr() * sp; P_({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 260, life: fxr.range(.4, 1), c: fxr.pick(cols), r: fxr() < .4 ? 1 : 0 }); } }
function smoke(x, y, c, vx = 0) { P_({ x, y, vx: vx + fxr.range(-22, 22), vy: fxr.range(-34, -8), life: fxr.range(.35, .7), c, r: 2, puff: 1 }); }
function crash() { if (Pl.crash || G.demo) return; Pl.crash = .001; Pl.cv = Pl.v; Pl.cx = Pl.x; G.shake = .8; G.combo = 0; G.stats.crash++; audio.sfx('crash'); sparks(160, 160, 30); G.fly = { dx: fxr.range(-90, -40), ex: fxr.range(40, 90) }; }
function gateHit(i) { // passing a checkpoint
  if(G.tour && i%3===0) return;
  if (G.challenge) return;
  if (G.sprint) return finishSprint();
  if (G.demo) return; const left = Math.max(0, Math.floor(G.time)); if (i >= SECN) { G.state = 'goal'; G.goalT = 0; G.left = left; audio.voice('goal'); audio.song('end'); G.flash = 1; store.d.reached = Math.max(store.d.reached, NST - 1); store.save(); return; }
  G.section = i; G.time += TIME[i]; G.score += left * 2000 + 20000; G.flash = .5; G.hurry = 0; audio.sfx('check'); audio.voice('check'); audio.voice('extend', .85);
  const st = i / 3 | 0; msg('CHECKPOINT', { d: 2.4, sub: `EXTENDED TIME  +${TIME[i]}` });
  if (st !== G.stage) { G.stage = st; store.d.reached = Math.max(store.d.reached, st); store.save(); G.banner = 0; setTimeout(() => { if (G.stage === st && G.state === 'race') { G.banner = 4.2; audio.voice(STAGES[st].voice); } }, 2500); audio.song(st); }
}
function updCar(dt, ctl) {
  const p = Pl, seg = segAt(p.pos + CARZ), S = STAGES[T.st[seg]], half = S.half;
  if (p.crash) { // tumble, land, dust yourself off
    p.crash += dt; const k = clamp(p.crash / 1.5, 0, 1); p.v = p.cv * .62 * (1 - k); p.pos += p.v * dt; p.x += clamp(-p.cx * .9 * dt, -6, 6); if (p.crash > .1 && p.crash < 1.5 && G.frame % 4 === 0) smoke(160 + fxr.range(-40, 40), 190, 0xffa8b0b8); if (p.crash < 1.5 && Math.floor(p.crash * 3) !== Math.floor((p.crash - dt) * 3)) { audio.sfx('bump'); G.shake = .4; }
    if (p.crash > 3.1) { p.crash = 0; p.v = 0; p.x = clamp(p.x, -2.5, 2.5) * .3; p.h = p.vh = 0; G.traffic = G.traffic.filter(c => c.z > p.pos + 40 || c.z < p.pos - 20); } return;
  }
  if (p.spin) { p.spin += dt * 17; p.v *= 1 - .9 * dt; if (G.frame % 3 === 0) smoke(160 + fxr.range(-40, 40), 192, 0xffd0d8e0); if (p.spin > 17) p.spin = 0; }
  const vk = p.v / VMAX; p.gas = ctl.g && !p.spin; p.brake = ctl.b;
  const g = [0, .2, .4, .6, .8, 1.02]; let gear = p.gear; while (gear < 5 && vk > g[gear]) gear++; while (gear > 1 && vk < g[gear - 1] - .05) gear--; if (gear !== p.gear) { if (gear > p.gear) { if (!G.demo) audio.sfx('shift'); p.shift = .12; } p.gear = gear; } p.shift = Math.max(0, (p.shift || 0) - dt);
  const rt = (vk - g[p.gear - 1]) / (g[p.gear] - g[p.gear - 1]); p.rpm = lerp(p.rpm, clamp(.32 + rt * .66, 0, 1) * (p.gas ? 1 : .86) + (p.v < 2 && p.gas ? .3 : 0), .18);
  const off = Math.abs(p.x) > half + .7; p.off = off && p.h <= 0;
  if (p.gas && !p.shift) p.v += (15 * (1 - Math.pow(vk, 1.25)) + .7 - p.slope * 7) * dt; else if (!p.gas) p.v -= 7.5 * dt; if (p.brake) p.v -= (G.tour?.slide?.charge ? 19 : 40) * dt;
  if (p.off && p.v > 26) p.v -= (30 + (p.v - 26) * .7) * dt;
  p.v = G.tour?.turbo && G.state === 'race' ? turboVelocity(p, dt) : clamp(p.v, 0, VMAX);
  if(G.tour?.slide && G.state==="race")slideDrive(p,ctl);
  const want = (ctl.r ? 1 : 0) - (ctl.l ? 1 : 0) + (ctl.ax || 0); p.st += clamp(clamp(want, -1, 1) - p.st, -7.5 * dt, 7.5 * dt); if (!want && Math.abs(p.st) < .05) p.st = 0;
  const f = push(p.v, seg), grip = clamp(p.v / 22, 0, 1); p.x += ((G.tour?.slide?.charge ? .78*p.st+.38*G.tour.slide.dir : p.st) * STEER * grip * (p.h > 0 ? .5 : 1) - f) * dt;
  const w = T.tun[seg] ? { off: TW } : p.x < 0 ? T.wL[seg] : T.wR[seg], lim = w ? half + w.off - 1.05 : half + 11; if (Math.abs(p.x) > lim) { const s = Math.sign(p.x); p.x = s * lim; if (w && p.v > 20) { if(G.tour?.turbo){turboCancel();slideCancel();} p.v -= 26 * dt; if (G.frame % 4 === 0) { sparks(160 + s * 42, 180, 5); audio.sfx('scrape'); } G.shake = Math.max(G.shake, .12); } }
  p.skid = p.h <= 0 && p.v > 40 && Math.abs(f) > 4.4 && Math.abs(p.st) > .6 ? 1 : p.brake && p.v > 25 ? .7 : 0; if (p.skid && G.frame % 3 === 0) { smoke(118 + (p.x - V.camX) * 42, 194, 0xffd8d8e0, -f * 6); smoke(202 + (p.x - V.camX) * 42, 194, 0xffd8d8e0, -f * 6); } if (p.skid === 1) p.v -= 2.2 * dt;
  if (p.off && p.v > 8 && G.frame % 2 === 0) { const D = S.secs[T.sec[seg] % 3], m = V.pal && V.pal.m[(p.x < 0 ? D.L : D.R)[0][1]]; smoke(118 + fxr.range(0, 84), 194, m ? m[0][6 * MS >> 3] : 0xffa0c0d0, 0); }
  // height: the car leaves the ground when the road drops away faster than gravity
  const oy = T.y[seg], sl = (T.y[seg + 1] - oy) / SEG, vy = sl * p.v; p.slope = lerp(p.slope, sl, .15); if (p.h <= 0) { const ac = (vy - p.vy) / dt; if (ac < -46 && p.v > 50) { p.vh = Math.min(5, -(ac + 46) * dt * 2.4 + .6); p.h = .01; } } else { p.vh += (-24 - Math.min(0, (vy - p.vy) / dt) * .32) * dt; p.h += p.vh * dt; if (p.h > 1.7) { p.h = 1.7; p.vh = Math.min(0, p.vh); } if (p.h <= 0) { if (p.air > .22) { audio.sfx('land'); G.shake = .25; sparks(130, 194, 6); sparks(190, 194, 6); if (p.air > .5 && !G.demo) { G.score += 1500; msg('AIR! +1500', { slot: 2, d: 1, small: 1 }); } } p.h = 0; p.vh = 0; } } p.air = p.h > 0 ? (p.air || 0) + dt : 0; p.vy = vy;
  const z0 = p.pos + CARZ; p.pos += p.v * dt; V.head += T.curve[seg] * p.v * dt * .34; p.ph += p.v * dt * 1.4;
  // roadside collisions and gates
  for (let s = segAt(z0) + 1; s <= segAt(p.pos + CARZ); s++) {
    if (s === START) audio.sfx('go2'); if (!p.crash) for (const q of T.props[s] || []) { if (q.gone || !q.s.solid || q.s.o.fly) continue; if (Math.abs(q.x - p.x) < q.s.r + .85 && p.h < 1.2) { if(G.tour)slideCancel(); if (q.s.o.soft) { q.gone = 1; q.s.build(); const c = Array.from(q.s.pint.slice(1, 9)); burst(160 + (q.x - V.camX) * 42, 165, c, 34); p.v *= .86; G.shake = .25; audio.sfx('smash'); if (!G.demo) { G.score += 500; G.stats.smash++; } } else if (p.v > 30) { crash(); break; } else { p.v = Math.min(p.v, 5); p.x -= Math.sign(q.x) * .4; } } }
    if (s > START && (s - START) % SEC_LEN === 0) gateHit((s - START) / SEC_LEN);
  }
  if (!G.demo && G.state === 'race') { G.score += Math.round(p.v * .5); G.stats.top = Math.max(G.stats.top, p.v * KMH); }
}
// ---- autopilot: title screen, ending, and the tool that measures time limits
function bot(o = {}) {
  const p = Pl, seg = segAt(p.pos + CARZ), S = STAGES[T.st[seg]], half = S.half; let best = 0, bs = 1e9; const f = push(p.v, seg);
  for (let i = -12; i <= 12; i++) { const x = i * (half - 1.1) / 12; let c = Math.abs(x - p.x) * .55 + Math.abs(x) * .12 + Math.sign(T.curve[segAt(p.pos + 90)] || 0) * -x * .12; for (const q of G.traffic) { const d = q.z - p.pos - CARZ; if (d < -4 || d > 130) continue; const tt = d / Math.max(4, p.v - q.v); if (p.v > q.v - 3 && tt < 3) { const g = (d < 40 ? Math.abs(q.x - x) : Math.min(Math.abs(q.x - x), Math.abs(q.lane * half * .64 - x))) - q.w - .92; if (g < .25) c += g < 0 ? 16 * (3.2 - tt) : 2; } if (d > -5 && d < 4.5 && (q.x - p.x) * (q.x - x) < 0) c += 60; } if (c < bs) { bs = c; best = x; } }
  let mx = 0; for (let k = 2; k < 22; k += 2) mx = Math.max(mx, Math.abs(T.curve[Math.min(NSEG, seg + k)]) * 1.45); const vm = VMAX * Math.sqrt(Math.min(1.5, STEER * (o.skill || .82) / Math.max(1, mx))); let front = 0; for (const q of G.traffic) { const d = q.z - p.pos - CARZ; if (d > 0 && d < 7 + (p.v - q.v) * .62 && Math.abs(q.x - p.x) < q.w + .9 && Math.abs(q.x - best) < q.w + 1.6 && p.v > q.v) front = 1; }
  const wantV = (best - p.x) * 3.2 + f; return { ax: clamp(wantV / STEER, -1, 1), l: 0, r: 0, g: p.v < vm - .5 && !front, b: p.v > vm + 5 || front && p.v > 24 };
}
// ---- set pieces
const A_ = o => G.actors.push({ t: 0, flip: 0, x: 0, y: 0, vz: 0, vx: 0, w: 0, ...o });
const EV = {
  dolphins(z) { for (let i = 0; i < 7; i++) A_({ s: P.dolphin, z: z + i * 16, x: -26 - i * 3 % 9, u(a) { const c = (a.t * .75 + i * .23) % 1.6; a.y = Math.sin(clamp(c, 0, 1) * Math.PI) * 5 - .8; a.hide = c > 1; a.vz = 34; } }); }, duck(z) { A_({ s: P.duck, z: z + 60, x: -48, vz: 12, u(a) { a.y = Math.sin(a.t * 2) * .5; } }); },
  plane(z) { A_({ s: P.ptero, z: z - 190, x: -16, y: 17, vz: 120 }); }, balloons(z) { for (let i = 0; i < 6; i++) A_({ s: P.balloon, z: z + i * 60, x: (i % 2 ? 1 : -1) * (26 + i * 9), y: 9 + i * 3 % 14, u(a) { a.y += Math.sin(a.t + i) * .01; } }); }, koiballoon(z) { EV.balloons(z); },
  tumble(z) { for (let i = 0; i < 7; i++) A_({ s: P.tumble, z: z + i * 34, x: -26 - i * 5, hit: 1, u(a) { a.vx = 7.5; a.y = Math.abs(Math.sin(a.t * 5 + i)) * 1.3; } }); },
  abduct(z) { for (const [d, x] of [[0, -14], [130, 16], [240, -20]]) { A_({ s: P.beam, z: z + d + .5, x, y: 0 }); A_({ s: P.cow, z: z + d, x, u(a) { a.y = (a.t * 1.6) % 8; a.flip = Math.floor(a.t * 3) & 1; } }); A_({ s: P.ufo, z: z + d - .5, x, u(a) { a.y = 8.6 + Math.sin(a.t * 3) * .3; } }); } },
  penguins(z) { for (let i = 0; i < 9; i++) A_({ s: P.penguin, z: z + i * 5, x: 24 + i * 2.6, hit: 1, u(a) { const near = a.z - Pl.pos < 150; a.vx = near ? -6.5 : 0; a.y = near ? Math.abs(Math.sin(a.t * 9 + i)) * .3 : 0; } }); }, yetirun(z) { A_({ s: P.yeti, z: z - 130, x: 13, u(a) { a.vz = clamp(Pl.v + (a.t < 4 ? 14 : -10), 20, 90); a.y = Math.abs(Math.sin(a.t * 9)) * .9; a.flip = Math.floor(a.t * 4) & 1; } }); },
  drones(z) { for (let i = 0; i < 6; i++) A_({ s: P.drone, z: z + i * 26, x: Math.sin(i * 2) * 7, y: 6 + i % 3, u(a) { a.vz = 40; a.x = Math.sin(a.t * 1.4 + i * 2) * 8; } }); }, fireworks(z) { G.fire = 14; },
  ptero(z) { for (let i = 0; i < 4; i++) A_({ s: P.ptero, z: z - 160 - i * 14, x: (i - 1.5) * 9, y: 9 + i % 2 * 4, vz: 105 + i * 4, u(a) { a.y += Math.sin(a.t * 6 + i) * .05; } }); }, dinocross(z) { for (let i = 0; i < 2; i++) A_({ s: P.trex, z: z + 40 + i * 110, x: i ? -40 : 40, flip: i, big: 1, u(a) { const near = a.z - Pl.pos < 230; a.vx = near ? (i ? 11 : -11) : 0; a.y = near ? Math.abs(Math.sin(a.t * 7)) * .5 : 0; if (near && Math.floor(a.t * 7 / Math.PI) !== Math.floor((a.t - DT) * 7 / Math.PI)) { G.shake = Math.max(G.shake, .2); audio.sfx('stomp'); } if (near && !a.r) { a.r = 1; audio.sfx('roar'); } } }); },
  meteors() { G.meteor = 9; }, fish(z) { for (let i = 0; i < 9; i++) A_({ s: P.school, z: z + i * 22, x: (i % 2 ? 1 : -1) * (9 + i * 2), y: 1.5 + i % 3 * 2, u(a) { a.vz = 26; a.x += Math.sin(a.t * 2 + i) * .04; } }); }, whale(z) { A_({ s: P.whale, z: z + 60, x: 46, y: 9, flip: 0, u(a) { a.vx = -7; a.vz = 38; a.y = 9.5 + Math.sin(a.t * 1.2) * 1.2; if (!a.r && a.z - Pl.pos < 300) { a.r = 1; audio.sfx('whale'); } } }); },
  jellies(z) { for (let i = 0; i < 12; i++) A_({ s: P.jelly, z: z + i * 20, x: ((i * 7) % 5 - 2) * 9 + (i & 1 ? 9 : -9), u(a) { a.y = 3 + i % 3 * 2 + Math.sin(a.t * 1.7 + i) * 1.2; } }); }, cows(z) { for (let i = 0; i < 6; i++) A_({ s: P.spacecow, z: z + i * 32, x: (i & 1 ? 1 : -1) * (10 + i * 2), u(a) { a.y = 3 + Math.sin(a.t + i) * 1.6; a.flip = Math.floor(a.t * .6 + i) & 1; } }); }, sats(z) { for (let i = 0; i < 5; i++) A_({ s: P.satellite, z: z + i * 54, x: (i & 1 ? 1 : -1) * (12 + i * 2), y: 6 + i, u(a) { a.vz = 8; } }); }, spacewhale(z) { EV.whale(z); }
};
function updActors(dt) {
  while (G.evI < T.ev.length && T.ev[G.evI].seg * SEG < Pl.pos + 430) { const e = T.ev[G.evI++]; EV[e.k](e.seg * SEG); }
  for (let i = G.actors.length - 1; i >= 0; i--) { const a = G.actors[i]; a.t += dt; a.u && a.u(a); a.z += a.vz * dt; a.x += a.vx * dt; const d = a.z - Pl.pos; if (d < -260 || d > 700 || d < 0 && a.vz <= Pl.v * .5 && a.t > 1) { G.actors.splice(i, 1); continue; } if (a.hit && !Pl.crash && Math.abs(d - CARZ) < 1.6 && Math.abs(a.x - Pl.x) < 1.5 && Pl.h < 1) { G.actors.splice(i, 1); a.s.build(); burst(160 + (a.x - V.camX) * 42, 165, a.s === P.penguin ? [0xffffffff, 0xffe8f0f8, 0xff403020] : Array.from(a.s.pint.slice(1, 6)), 26); Pl.v *= .9; audio.sfx(a.s === P.penguin ? 'squeak' : 'smash'); } }
  if (G.fire > 0) { G.fire -= dt; if (fxr() < .045) { const x = fxr.range(20, 300), y = fxr.range(10, 60), c = fxr.pick([[0xff60a0ff, 0xffd0f0ff], [0xffff80f0, 0xffffe0ff], [0xffffe060, 0xffffffd0], [0xff80ff80, 0xffe0ffe0], [0xff50f0ff, 0xffd0ffff]]); audio.sfx('firework'); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, s = 46 + (i & 1) * 26; P_({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 30, life: fxr.range(.7, 1.3), c: c[i & 1], back: 1 }); } } }
  if (G.meteor > 0) { G.meteor -= dt; if (fxr() < .07) A_({ s: P.lavarock, z: Pl.pos + fxr.range(110, 300), x: (fxr() < .5 ? -1 : 1) * fxr.range(11, 34), y: 60, u(a) { a.y -= 44 * DT; if (a.y < 0) { a.y = 0; if (!a.b) { a.b = 1; G.shake = Math.max(G.shake, .25); audio.sfx('boom'); a.boom = 1; } } } }); }
}
