// ---------------------------------------------------------------- sound board: 4-operator FM + PCM drums + effects.
// Self-contained: its source text is also handed to an AudioWorklet, so nothing here may touch the outside world.
function SynthCore(sr) {
  const SL = 4096, SM = SL - 1, SIN = new Float32Array(SL); for (let i = 0; i < SL; i++) SIN[i] = Math.sin(i / SL * Math.PI * 2);
  let seed = 9; const rnd = () => { seed = seed * 16807 % 2147483647; return seed / 1073741824 - 1; };
  // op: [ratio, level, attack, decay, sustain, release]; alg: 0 serial, 1 two pairs, 2 one-to-three, 3 additive, 4 Y
  const I = {
    ep: { alg: 1, fb: 0, v: .5, o: [[1, 1, .002, 1.3, 0, .25], [14, .16, .001, .16, 0, .1], [1, .8, .002, 1.6, 0, .25], [1, .34, .002, .9, .1, .2]] },
    slap: { alg: 4, fb: .5, v: .85, o: [[1, 1, .001, .55, .25, .06], [1, .42, .001, .28, .15, .05], [3, .3, .001, .07, 0, .03], [5, .2, .001, .03, 0, .02]] },
    synbass: { alg: 0, fb: .8, v: .8, o: [[1, 1, .001, .4, .5, .05], [1, .5, .001, .22, .2, .05], [2, .22, .001, .12, .05, .04], [1, .2, .001, .2, .3, .04]] },
    reese: { alg: 1, fb: 1.1, v: .55, det: .009, o: [[.5, 1, .01, 1, .85, .1], [.5, .38, .01, 1, .8, .1], [1.006, .8, .01, 1, .8, .1], [.502, .34, .01, 1, .8, .1]] },
    lead: { alg: 1, fb: .7, v: .46, vib: [5.6, .006, .22], det: .004, o: [[1, 1, .012, .8, .8, .12], [1, .34, .01, .5, .6, .1], [2.004, .42, .012, .6, .6, .1], [2, .24, .01, .4, .5, .1]] },
    sqlead: { alg: 1, fb: .3, v: .42, vib: [5.8, .007, .2], o: [[1, 1, .006, .6, .75, .1], [2, .3, .004, .6, .7, .1], [1.005, .8, .006, .7, .7, .1], [2, .27, .004, .5, .7, .1]] },
    guitar: { alg: 0, fb: 1.4, v: .36, drive: 3.2, vib: [5.4, .009, .3], o: [[1, 1, .004, 1.6, .75, .09], [1, .42, .002, 1.2, .6, .1], [3, .16, .002, .5, .3, .1], [1, .3, .002, .8, .5, .1]] },
    power: { alg: 1, fb: 1.2, v: .22, drive: 4, o: [[1, 1, .002, .5, .5, .05], [1, .4, .002, .35, .4, .05], [1.5, .9, .002, .5, .5, .05], [1.5, .36, .002, .35, .4, .05]] },
    brass: { alg: 1, fb: .8, v: .3, det: .005, o: [[1, 1, .025, .4, .75, .07], [1, .36, .05, .3, .55, .06], [1.003, .8, .03, .4, .7, .07], [1, .3, .06, .3, .5, .06]] },
    flute: { alg: 1, fb: .25, v: .5, vib: [5.2, .008, .25], air: .05, o: [[1, 1, .045, .3, .85, .12], [1, .1, .03, .3, .5, .1], [2, .16, .05, .3, .6, .1], [1, .05, .01, .2, .2, .1]] },
    koto: { alg: 1, fb: .4, v: .5, o: [[1, 1, .001, .7, 0, .3], [3, .3, .001, .12, 0, .1], [2, .4, .001, .4, 0, .2], [7, .18, .001, .05, 0, .1]] },
    marimba: { alg: 1, fb: 0, v: .55, o: [[1, 1, .001, .32, 0, .15], [4, .16, .001, .05, 0, .05], [4, .2, .001, .09, 0, .05], [10, .1, .001, .02, 0, .05]] },
    bell: { alg: 1, fb: 0, v: .34, o: [[1, 1, .001, 1.6, 0, .7], [3.5, .26, .001, .9, 0, .5], [2, .5, .001, 1.1, 0, .5], [7.07, .12, .001, .4, 0, .3]] },
    pad: { alg: 1, fb: .5, v: .2, det: .007, vib: [.6, .002, 0], o: [[1, 1, .35, 1, .9, .6], [1, .18, .5, 1, .8, .6], [1.007, .9, .4, 1, .9, .6], [2, .1, .6, 1, .8, .6]] },
    choir: { alg: 1, fb: .2, v: .2, det: .01, vib: [4.8, .004, .1], o: [[1, 1, .18, 1, .9, .5], [2, .22, .2, 1, .7, .5], [1.01, .9, .2, 1, .9, .5], [3, .14, .25, 1, .6, .5]] },
    pluck: { alg: 0, fb: .5, v: .42, o: [[1, 1, .001, .22, .06, .12], [1, .4, .001, .12, 0, .1], [2, .2, .001, .07, 0, .1], [3, .1, .001, .04, 0, .1]] },
    saw: { alg: 1, fb: 1.25, v: .26, det: .006, o: [[1, 1, .002, .3, .5, .09], [1, .4, .002, .3, .5, .08], [1.008, .9, .002, .3, .5, .09], [1, .4, .002, .3, .5, .08]] },
    organ: { alg: 3, fb: .5, v: .16, o: [[1, 1, .004, .3, .9, .04], [2, .7, .004, .3, .9, .04], [3, .45, .004, .2, .6, .04], [6, .22, .002, .1, .2, .04]] },
    steel: { alg: 1, fb: .3, v: .46, vib: [6, .004, .1], o: [[1, 1, .003, .8, .1, .2], [2, .22, .002, .3, .1, .15], [2.01, .5, .003, .5, .05, .2], [5, .12, .001, .1, 0, .1]] }
  };
  // modulation matrix per algorithm: [3>2, 3>1, 2>1, 3>0, 2>0, 1>0, carriers 0-3]
  const AL = [[1, 0, 1, 0, 0, 1, 1, 0, 0, 0], [1, 0, 0, 0, 0, 1, 1, 0, 1, 0], [1, 1, 0, 1, 0, 0, 1, 1, 1, 0], [0, 0, 0, 0, 0, 0, 1, 1, 1, 1], [1, 0, 0, 0, 1, 1, 1, 0, 0, 0]], BL = 32;
  // ---- drum samples, rendered once
  const mk = (d, f) => { const n = d * sr | 0, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = f(i / sr, i); return a; }, ex = Math.exp, sn = x => Math.sin(x * 6.2831853);
  const filt = (a, lo, hi) => { let l = 0, h = 0; const kl = Math.min(1, 6.283 * hi / sr), kh = 6.283 * lo / sr; for (let i = 0; i < a.length; i++) { l += (a[i] - l) * kl; h += (l - h) * kh; a[i] = l - h; } return a; };
  const hat = d => { const fr = [2030, 3190, 4210, 5450, 6680, 8110]; return filt(mk(d * 3, t => { let s = 0; for (const f of fr) s += sn(f * t) > 0 ? .16 : -.16; return (s + rnd() * .55) * ex(-t / d * 2); }), 6500, 15000); };
  const drum = (f0, f1, k, d, n = 0) => { let p = 0; return mk(d, t => { p += (f1 + (f0 - f1) * ex(-t * k)) / sr; return (sn(p) * ex(-t * 4.6 / d) + rnd() * n * ex(-t * 90)); }); };
  const D = {
    k: (() => { let p = 0; return mk(.3, t => { p += (46 + 180 * ex(-t * 42) + 900 * ex(-t * 400)) / sr; return Math.tanh(sn(p) * 1.7 * ex(-t * 10)) + rnd() * .3 * ex(-t * 500); }); })(),
    s: filt(mk(.26, t => rnd() * ex(-t * 19) * .9 + (sn(186 * t) * .8 + sn(330 * t) * .4) * ex(-t * 32) + rnd() * ex(-t * 120) * .5), 130, 11000),
    r: filt(mk(.05, t => (sn(1750 * t) + sn(820 * t) * .7) * ex(-t * 110) + rnd() * ex(-t * 300)), 300, 9000), c: filt(mk(.3, t => { let e = 0; for (const q of [0, .011, .023]) if (t >= q) e = Math.max(e, ex(-(t - q) * (q < .02 ? 200 : 17))); return rnd() * e * 1.5; }), 700, 7000),
    h: hat(.045), o: hat(.26), a: filt(mk(1.5, t => { let s = rnd(); for (const f of [2130, 3370, 4810, 6250]) s += sn(f * t * (1 + sn(t * 3) * .002)) > 0 ? .22 : -.22; return s * ex(-t * 3) * .8; }), 2600, 14000), y: filt(mk(.7, t => { let s = rnd() * .2; for (const f of [3010, 4270, 5330, 7110]) s += sn(f * t) * .3; return s * (ex(-t * 6) * .6 + ex(-t * 60)); }), 2000, 14000),
    C: drum(390, 330, 40, .2, .15), L: drum(260, 214, 30, .3, .12), M: filt(drum(420, 360, 90, .09, .5), 200, 6000), T: drum(300, 170, 14, .36, .2), U: drum(220, 118, 12, .42, .2), V: drum(150, 78, 10, .5, .2),
    b: filt(mk(.22, t => ((sn(562 * t) > 0 ? .5 : -.5) + (sn(845 * t) > 0 ? .5 : -.5)) * (ex(-t * 40) * .7 + ex(-t * 11) * .3)), 500, 5000), i: filt(mk(.3, t => (sn(905 * t) * .6 + sn(1430 * t) * .5 + sn(2210 * t) * .3 + rnd() * .3 * ex(-t * 80)) * ex(-t * 12)), 400, 9000), e: filt(mk(.07, t => rnd() * Math.min(1, t * 90) * ex(-Math.max(0, t - .012) * 60)), 5000, 13000), w: filt(mk(.12, t => sn(2640 * t) * ex(-t * 50) + sn(1980 * t) * ex(-t * 60) * .5), 800, 9000),
    G: filt(mk(1.4, (t) => (rnd() * .5 + sn(46 * t) + sn(63 * t) * .7) * ex(-t * 3.2)), 25, 900)
  };
  const DV = { k: 1, s: .74, r: .5, c: .62, h: .42, o: .36, a: .42, y: .3, C: .55, L: .6, M: .4, T: .72, U: .75, V: .8, b: .26, i: .42, e: .4, w: .28, G: .8 }, DP = { h: .15, o: .18, C: -.4, L: -.3, M: -.42, T: -.35, U: .05, V: .4, b: .35, i: .42, e: .45, w: -.5, a: -.12, y: .25, r: .1 };
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // ---- voices
  const VO = [], DR = []; let song = null, tick = 0, spt = 1, tr = [], songVol = 1, fade = 1, fadeTo = 1, time = 0, musVol = .8, sfxVol = .9, duck = 1;
  function note(ins, m, dur, vel, pan, send, o) {
    const d = I[ins]; let v = VO.find(q => !q.on); if (!v) { if (VO.length < 40) { v = { ph: [0, 0, 0, 0], e: [0, 0, 0, 0], st: [0, 0, 0, 0], ca: new Float64Array(4), cd: new Float64Array(4), cr: new Float64Array(4) }; VO.push(v); } else v = VO.reduce((a, b) => a.age > b.age ? a : b); }
    v.on = 1; v.d = d; v.f = mtof(m) / sr; v.gate = dur * sr | 0; v.age = 0; v.vel = vel * d.v; v.pl = Math.cos((pan + 1) * .785); v.pr = Math.sin((pan + 1) * .785); v.send = send; v.slide = o && o.sl ? o.sl : 0; v.sfx = o && o.sfx; v.fbv = 0; for (let i = 0; i < 4; i++) { v.ph[i] = 0; v.e[i] = 0; v.st[i] = 0; const p = d.o[i]; v.ca[i] = BL / (p[2] * sr); v.cd[i] = ex(-BL / (p[3] * .4 * sr)); v.cr[i] = ex(-BL / (p[5] * .35 * sr)); } v.vp = 0; v.lvl = 1; return v;
  }
  const hit = (k, vel, sfx) => { if (D[k]) DR.push({ b: D[k], i: 0, v: vel * DV[k], pl: Math.cos(((DP[k] || 0) + 1) * .785) * 1.2, pr: Math.sin(((DP[k] || 0) + 1) * .785) * 1.2, sfx, s: k === 's' || k === 'c' || k === 'T' || k === 'U' || k === 'V' ? .22 : .06 }); };
  // ---- one-shot effects: layers of [delay, type(s sine, q square, n noise), f0, f1, dur, vol, fmRatio, fmIndex]
  const SFX = {
    slide: [[.06, 'n', 850, 3000, .35, .09], [.32, 'n', 1900, 700, .13, .12]],
    clack: [[0, 'n', 5100, 410, .043, .48], [0, 's', 370, 88, .065, .43], [.048, 'n', 2500, 600, .028, .31]],
    near: [[0, 'n', 900, 5200, .22, .34], [.02, 's', 700, 1500, .14, .3, 2, 1]], shift: [[0, 'n', 700, 200, .05, .25], [0, 's', 120, 60, .07, .35]], bump: [[0, 'n', 1600, 200, .16, .7], [0, 's', 190, 50, .2, .8, 1.4, 2]], land: [[0, 's', 130, 45, .16, .8], [0, 'n', 900, 200, .1, .4]], scrape: [[0, 'n', 5200, 3800, .1, .22], [0, 's', 2300, 1900, .08, .1, 3.7, 3]],
    crash: [[0, 'n', 4200, 150, .9, 1], [0, 's', 240, 40, .6, .9, 1.37, 4], [.05, 's', 1400, 500, .5, .35, 2.77, 5], [.3, 'n', 3000, 600, .5, .5], [.55, 's', 900, 300, .4, .3, 3.3, 5]], check: [[0, 's', 1047, 1047, .13, .4, 2, 1.2], [.09, 's', 1319, 1319, .13, .4, 2, 1.2], [.18, 's', 1568, 1568, .13, .4, 2, 1.2], [.27, 's', 2093, 2093, .6, .45, 2, 1.4]], smash: [[0, 'n', 2600, 400, .25, .7], [.02, 's', 520, 130, .16, .4, 2.3, 3]], squeak: [[0, 's', 900, 1900, .1, .4], [.1, 's', 1700, 900, .13, .4]],
    skid: [[0, 's', 1150, 820, .9, .16, 1.02, 3], [0, 'n', 2400, 1500, .8, .3]], firework: [[0, 'n', 1800, 300, .5, .3], [0, 's', 90, 40, .3, .35], [.12, 'n', 7000, 5000, .5, .1]], boom: [[0, 'n', 700, 60, .9, .8], [0, 's', 90, 28, .7, .9]], roar: [[0, 's', 150, 70, 1.3, .5, .51, 7], [0, 'n', 900, 300, 1.1, .4], [.15, 's', 240, 90, 1, .4, .49, 9]], whale: [[0, 's', 210, 420, 1.1, .3, 1, .5], [1.1, 's', 420, 170, 1.5, .3, 1, .5]], stomp: [[0, 's', 70, 30, .25, .8], [0, 'n', 300, 60, .15, .5]],
    b1: [[0, 'q', 440, 440, .2, .22]], b2: [[0, 'q', 880, 880, .6, .24]], go2: [], move: [[0, 'q', 660, 700, .04, .16]], sel: [[0, 'q', 520, 520, .06, .2], [.06, 'q', 1040, 1040, .14, .2]], tick: [[0, 'q', 1320, 1320, .05, .2]], coin: [[0, 'q', 988, 988, .07, .2], [.07, 'q', 1319, 1319, .4, .2]], count: [[0, 'q', 1500, 1500, .02, .12]]
  }; const FX = []; const PCM = {}; let speech = [];
  const sfx = (n, arg) => { for (const l of SFX[n] || []) FX.push({ l, t: -l[0], p: 0, m: 0, lp: 0, hp: 0, k: n === 'near' ? 1 + (arg || 1) * .08 : 1 }); };
  // ---- effects: ping-pong delay and a small room
  const DLN = 65536, dl = new Float32Array(DLN), dr = new Float32Array(DLN); let di = 0, dt = 12000, dlp = 0, drp = 0; const cb = [1557, 1617, 1491, 1422, 1277, 1356].map(n => ({ b: new Float32Array(n * sr / 44100 | 0), i: 0, l: 0 })), ap = [225, 556, 341].map(n => ({ b: new Float32Array(n * sr / 44100 | 0), i: 0 }));
  const E = { on: 0, rpm: 0, v: 0, gas: 0, skid: 0, off: 0, tun: 0, p: 0, p2: 0, a: 0, sk: 0, n1: 0, n2: 0, r: 0, wind: 0, lp: 0, lp2: 0 }; let ET = { on: 0, rpm: 0, v: 0, gas: 0, skid: 0, off: 0, tun: 0 };
  function setSong(s) { song = s; if (s) { tick = 0; spt = 60 / s.bpm / 4 * sr; dt = Math.min(DLN - 1, spt * 3 | 0); tr = s.tr.map(t => ({ ...t, i: 0 })); fade = fadeTo = 1; for (const v of VO) if (!v.sfx) v.gate = 0; } }
  let nextT = 0, loops = 0;
  function step() { // called at the top of each block; schedules every event that starts inside it
    const pos = tick; for (const t of tr) { while (t.i < t.ev.length && t.ev[t.i][0] <= pos) { const e = t.ev[t.i++]; if (t.dr) hit(e[1], e[3] * t.v); else note(t.ins, e[1], e[2] * spt / sr, e[3] * t.v, t.pan, t.send, e[4] ? { sl: e[4] } : null); } }
    if (tick >= song.len) { tick -= song.len - song.loop; loops++; for (const t of tr) { t.i = 0; while (t.i < t.ev.length && t.ev[t.i][0] < tick) t.i++; } }
  }
  const mL = new Float32Array(BL), mR = new Float32Array(BL), sB = new Float32Array(BL), fB = new Float32Array(BL), e1 = [0, 0, 0, 0];
  let tapeWait = 0, tapeSong, held = false, stereo = 1;
  function playTape() {
    tapeWait = 0; setSong(tapeSong); tapeSong = null;
    sfx('clack'); stereo = .05;
  }
  function block(L, R, o, n) { // n <= BL
    if (song && fade > .001) { step(); tick += n / spt; } fade += (fadeTo - fade) * (tapeWait ? .048 : .0016);
    if (stereo < 1) stereo = Math.min(1, stereo + n / (sr * 1.15));
    mL.fill(0); mR.fill(0); sB.fill(0); fB.fill(0);
    for (const v of VO) {
      if (!v.on) continue; const d = v.d, op = d.o, ph = v.ph, e = v.e, st = v.st, A = AL[d.alg]; let pitch = 1; if (v.slide) { v.slide *= .93; if (Math.abs(v.slide) < .02) v.slide = 0; pitch *= Math.pow(2, -v.slide / 12); } if (d.vib) { v.vp += d.vib[0] * n / sr; pitch *= 1 + SIN[(v.vp * SL | 0) & SM] * d.vib[1] * Math.min(1, Math.max(0, v.age / sr - d.vib[2]) * 4); }
      const f = v.f * pitch * SL, rel = v.age >= v.gate; let mx = 0; v.age += n; // envelopes run once per 32 samples and are interpolated
      for (let k = 0; k < 4; k++) { let x = e[k]; if (rel) x *= v.cr[k]; else if (!st[k]) { x += v.ca[k]; if (x >= 1) { x = 1; st[k] = 1; } } else x = op[k][4] + (x - op[k][4]) * v.cd[k]; e1[k] = x; if (A[6 + k] && x > mx) mx = x; }
      const l0 = op[0][1], l1 = op[1][1], l2 = op[2][1], l3 = op[3][1]; let g0 = e[0] * l0, g1 = e[1] * l1, g2 = e[2] * l2, g3 = e[3] * l3; const h0 = (e1[0] * l0 - g0) / n, h1 = (e1[1] * l1 - g1) / n, h2 = (e1[2] * l2 - g2) / n, h3 = (e1[3] * l3 - g3) / n, i0 = f * op[0][0], i1 = f * op[1][0], i2 = f * op[2][0], i3 = f * op[3][0];
      const m32 = A[0] * SL, m31 = A[1] * SL, m21 = A[2] * SL, m30 = A[3] * SL, m20 = A[4] * SL, m10 = A[5] * SL, c0 = A[6], c1 = A[7], c2 = A[8], c3 = A[9], fb = d.fb * .16 * SL, air = d.air || 0, drv = d.drive || 0, G = v.vel * (v.sfx ? 1 : fade), pl = v.pl * G, pr = v.pr * G, sd = v.send * G; let p0 = ph[0], p1 = ph[1], p2 = ph[2], p3 = ph[3], fbv = v.fbv;
      for (let i = 0; i < n; i++) {
        const w = SIN[(p3 + fbv * fb) & SM], o3 = w * g3, o2 = SIN[(p2 + o3 * m32) & SM] * g2, o1 = SIN[(p1 + o3 * m31 + o2 * m21) & SM] * g1, o0 = SIN[(p0 + o3 * m30 + o2 * m20 + o1 * m10) & SM] * g0; fbv = (fbv + w * g3 / l3) * .5;
        p0 += i0; p1 += i1; p2 += i2; p3 += i3; g0 += h0; g1 += h1; g2 += h2; g3 += h3; let s = o0 * c0 + o1 * c1 + o2 * c2 + o3 * c3; if (air) s += rnd() * air * g0; if (drv) { s *= drv; s = s / (1 + Math.abs(s)) * 1.05; } mL[i] += s * pl; mR[i] += s * pr; sB[i] += s * sd;
      }
      ph[0] = p0 % SL; ph[1] = p1 % SL; ph[2] = p2 % SL; ph[3] = p3 % SL; v.fbv = fbv; for (let k = 0; k < 4; k++) e[k] = e1[k]; if (v.age > v.gate + BL && mx < .002) v.on = 0;
    }
    for (let k = DR.length - 1; k >= 0; k--) { const q = DR[k], b = q.b, m = q.v * fade; for (let i = 0; i < n && q.i < b.length; i++) { const s = b[q.i++] * m; mL[i] += s * q.pl; mR[i] += s * q.pr; sB[i] += s * q.s; } if (q.i >= b.length) DR.splice(k, 1); }
    for (let k = FX.length - 1; k >= 0; k--) { const q = FX[k], l = q.l; for (let i = 0; i < n; i++) { q.t += 1 / sr; if (q.t < 0) continue; const u = q.t / l[4]; if (u >= 1) break; const f = l[2] * Math.pow(l[3] / l[2], u) * q.k, a = (1 - u) * (1 - u) * Math.min(1, q.t * 400) * l[5]; let s; if (l[1] === 'n') { const c = Math.min(.95, 6.283 * f / sr); q.lp += (rnd() - q.lp) * c; q.hp += (q.lp - q.hp) * c * .3; s = (q.lp - q.hp) * 1.8; } else { q.p += f / sr; q.m += f * (l[6] || 0) / sr; const x = q.p + (l[7] ? SIN[(q.m * SL | 0) & SM] * l[7] * .16 : 0); s = l[1] === 'q' ? ((x % 1 + 1) % 1 < .5 ? .6 : -.6) : SIN[(x * SL | 0) & SM]; } fB[i] += s * a; } if (q.t >= l[4]) FX.splice(k, 1); }
    let sp = 0; for (let k = speech.length - 1; k >= 0; k--) { const q = speech[k]; for (let i = 0; i < n; i++) { if (q.w > 0) { q.w -= 1 / sr; continue; } const j = q.p | 0; if (j >= q.b.length - 1) break; fB[i] += (q.b[j] + (q.b[j + 1] - q.b[j]) * (q.p - j)) * 1.25; q.p += 11025 / sr; sp = 1; } if (q.p >= q.b.length - 1) speech.splice(k, 1); } duck += ((sp ? .55 : 1) - duck) * .02;
    for (const k of ['rpm', 'v', 'gas', 'skid', 'off', 'on', 'tun']) E[k] += (ET[k] - E[k]) * .05;
    for (let i = 0; i < n; i++) {
      // send bus
      const s = sB[i], j = (di - dt + DLN) & DLN - 1, x = dl[j], y = dr[j]; dlp += (x - dlp) * .35; drp += (y - drp) * .35; dl[di] = s + drp * .42; dr[di] = dlp * .85; di = di + 1 & DLN - 1; let rv = 0; const ri = (s + (x + y) * .3) * .16 + fB[i] * .035; for (const c of cb) { const o = c.b[c.i]; c.l += (o - c.l) * .55; c.b[c.i] = ri + c.l * .8; if (++c.i >= c.b.length) c.i = 0; rv += o; } for (const a of ap) { const o = a.b[a.i], z = rv + o * .5; a.b[a.i] = z; rv = o - z * .5; if (++a.i >= a.b.length) a.i = 0; }
      // engine: a flat-plane V8 out of two FM pairs
      let en = 0; if (E.on > .01) { const f = 34 + E.rpm * 118; E.p += f / sr; E.p2 += f * 1.5 / sr; const a = SIN[(E.p * .5 * SL | 0) & SM], nn = rnd(); E.lp += (nn - E.lp) * .06; en = SIN[((E.p + a * .34 + E.lp * .22 * (1 + E.off)) * SL | 0) & SM] * .5 + SIN[((E.p2 * 2 + SIN[(E.p * SL | 0) & SM] * (.18 + E.gas * .22)) * SL | 0) & SM] * .26 * (.35 + E.gas); en = Math.tanh(en * (1.3 + E.gas)) * (.13 + E.gas * .09); E.lp2 += (en - E.lp2) * (.12 + E.rpm * .25); en = E.lp2; E.wind += (nn - E.wind) * (.03 + E.v * .1); en += E.wind * E.v * E.v * .13; if (E.skid > .02) { E.sk += (1010 + 130 * E.wind + E.v * 200) / sr; E.n2 += (nn - E.n2) * .35; en += (SIN[((E.sk + E.n2 * .25) * SL | 0) & SM] * .05 + E.n2 * .05) * E.skid; } if (E.off > .02) en += E.lp * E.off * E.v * 1.1; en *= E.on; if (E.tun > .02) { const z = ri; en *= 1 + E.tun * .3; cb[0].b[cb[0].i] += en * .35 * E.tun; cb[3].b[cb[3].i] += en * .35 * E.tun; } }
      if (stereo < 1) {
        const d = (mL[i] - mR[i]) * .5 * (1-stereo);
        mL[i] -= d; mR[i] += d;
      }
      const mv = musVol * duck, fx = (fB[i] + en) * sfxVol; let l = (mL[i] + x * .34 + rv * .5) * mv + fx, r = (mR[i] + y * .34 + rv * .46) * mv + fx; l *= .62; r *= .62; L[o + i] = l / (1 + Math.abs(l) * .3); R[o + i] = r / (1 + Math.abs(r) * .3); if (L[o + i] > 1) L[o + i] = 1; else if (L[o + i] < -1) L[o + i] = -1; if (R[o + i] > 1) R[o + i] = 1; else if (R[o + i] < -1) R[o + i] = -1;
    }
  }
  return {
    render(L, R) {
      if (held) { L.fill(0); R.fill(0); return; }
      for (let o = 0; o < L.length;) {
        const n = Math.min(BL, L.length-o, tapeWait || BL);
        block(L,R,o,n); o += n;
        if (tapeWait && !(tapeWait -= n)) playTape();
      }
    },
    msg(m) {
      if (m.hold !== undefined) held = m.hold;
      if (m.tape) {
        speech.length = 0; tapeSong = m.tape;
        tapeWait = Math.round(sr*(4-8*60/tapeSong.bpm)); fadeTo = 0; sfx('slide');
      }
      if (m.skip && tapeWait) playTape();
      if (m.song !== undefined) { tapeWait = 0; tapeSong = null; stereo = 1; setSong(m.song); }
      if (m.fade !== undefined) fadeTo = m.fade; if (m.sfx) sfx(m.sfx, m.arg); if (m.eng) ET = m.eng; if (m.mus !== undefined) musVol = m.mus; if (m.vol !== undefined) sfxVol = m.vol; if (m.pcm) Object.assign(PCM, m.pcm); if (m.say && PCM[m.say]) speech.push({ b: PCM[m.say], p: 0, w: m.wait || 0 }); },
    peak: () => VO.filter(v => v.on).length
  };
}
