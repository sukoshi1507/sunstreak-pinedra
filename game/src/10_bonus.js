// Sky bonus. The simulation owns its clock and randomness, including on repeat attempts.
const GRAZE_POINTS = 150;
const bonusCreate = variant => ({
  variant: variant ? 1 : 0, rng: RNG(739 + (variant ? 1 : 0)),
  frame: 0, score: 0, hits: 0, kills: 0, combo: 0, maxCombo: 0, shield: 0,
  x: 160, y: 170, wave: 0, boss: null, bossDown: false, clearedAt: 0,
  grazes: 0, grazeUntil: 0, grazeAward: 0,
  foes: [], bolts: [], orbs: [], sparks: []
});

function bonusTick(b, c) {
  const t = ++b.frame;
  const burst = (x, y, n) => {
    for (let i = 0; i < n && b.sparks.length < 48; i++) {
      const a = i * TAU / n, v = 1 + b.rng() * 1.8;
      b.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: b.rng.int(9, 20) });
    }
  };
  const damage = () => {
    if (b.shield) return;
    b.hits++; b.combo = 0; b.shield = 90;
    b.score = Math.max(0, b.score - 300);
    burst(b.x, b.y, 10); audio.sfx('bump');
  };
  const fire = (e, offset, speed) => {
    const a = Math.atan2(b.x - e.x, Math.max(30, b.y - e.y)) + offset;
    b.orbs.push({ x: e.x, y: e.y + 5, vx: speed * Math.sin(a), vy: speed * Math.cos(a) });
  };
  if (b.shield) b.shield--;
  for (let i = b.sparks.length - 1; i >= 0; i--) {
    const p = b.sparks[i]; p.x += p.vx; p.y += p.vy; p.vy += .06;
    if (--p.life <= 0) b.sparks.splice(i, 1);
  }
  if (b.bossDown) {
    const age = t - b.clearedAt;
    if (age < 42 && age % 8 === 0) burst(b.boss.x + b.rng.range(-28, 28), b.boss.y + b.rng.range(-12, 12), 14);
    b.y -= age * .085;
    return t >= 2280 || (age >= 74 && t >= 1800);
  }
  if (t <= 90) {
    b.y = 173 - 37 * smooth(t / 90);
    if (t === 42) audio.sfx('near', 3);
    return false;
  }
  // Directions also work on digital pads. The car's centre, not the wing tips, takes damage.
  const dx = c.ax || (+!!c.r - +!!c.l), dy = +!!c.b - +!!c.g;
  b.x = clamp(b.x + dx * 2.85, 16, 304);
  b.y = clamp(b.y + dy * 1.9, 98, 182);
  if (t % 7 === 0) {
    b.bolts.push({ x: b.x, y: b.y - 10, vx: 0 });
    if (b.combo >= 4) for (let i = -1; i <= 1; i += 2) b.bolts.push({ x: b.x + i * 6, y: b.y - 6, vx: i * 1.35 });
  }

  // Seven formations: sweeping wings, diving columns, then armoured escorts.
  const clock = t - 110;
  if (clock >= 0 && clock % 180 === 0 && clock < 1260) {
    const wave = clock / 180, pattern = (wave + b.variant) % 3, sign = wave & 1 ? -1 : 1;
    b.wave = wave + 1;
    for (let i = 0; i < 7; i++) {
      const side = i - 3, heavy = (wave >= 2 && !side) || (wave >= 4 && Math.abs(side) === 2);
      const delay = pattern === 1 ? i * 12 : Math.abs(side) * 13;
      const base = pattern === 1 ? 160 + side * 18 : 160 + side * 36;
      b.foes.push({ x: base, base, y: -16, age: -delay, pattern, side, sign,
        heavy, hp: heavy ? 3 : 1, flash: 0 });
    }
  }
  for (let i = b.foes.length - 1; i >= 0; i--) {
    const e = b.foes[i], age = ++e.age;
    if (age < 0) continue;
    if (e.flash) e.flash--;
    e.y = -10 + age * (e.heavy ? .92 : 1.16);
    e.x = e.base + (e.pattern === 0 ? 34 * e.sign * Math.sin(age * .032) :
      e.pattern === 1 ? 74 * e.sign * Math.cos(age * .034) : e.side * 8 * Math.cos(age * .044));
    if ((age === 62 && (e.side % 2 === 0 || b.variant)) || (e.heavy && age === 96))
      fire(e, 0, b.variant ? 1.65 : 1.45);
    if (Math.abs(e.x - b.x) < 11 && Math.abs(e.y - b.y) < 10) {
      damage(); b.foes.splice(i, 1);
    } else if (e.y > 212) b.foes.splice(i, 1);
  }

  if (t === 1390) audio.sfx('b1');
  if (t === 1470) {
    b.boss = { x: 160, y: -24, hp: 56, flash: 0 };
    audio.sfx('roar');
  }
  const boss = b.boss;
  if (boss) {
    const age = t - 1470, fast = boss.hp < 24;
    if (boss.flash) boss.flash--;
    boss.y = -24 + 77 * smooth(Math.min(1, age / 75)) + 4 * Math.sin(age * .045);
    boss.x = 160 + (b.variant ? 100 : 87) * Math.sin(age * (b.variant ? .022 : .018));
    if (age >= 90 && age % (fast ? 44 : 60) === 0) {
      const spread = b.variant || fast ? 3 : 2;
      for (let i = -spread; i <= spread; i++) fire(boss, i * .29, fast ? 1.95 : 1.65);
      audio.sfx('shift');
    }
  }
  // Pay once on leaving the wing tips. Resolve the whole volley before awarding points.
  let clean = 0;
  for (let i = b.orbs.length - 1; i >= 0; i--) {
    const a = b.orbs[i]; a.x += a.vx; a.y += a.vy;
    const ox = Math.abs(a.x - b.x), oy = Math.abs(a.y - b.y);
    if (ox < 6 && oy < 7) {
      damage(); b.orbs.splice(i, 1);
    } else if (ox < 14 && oy < 10) {
      if (b.shield) a.graze = -1;
      else if (!a.graze) a.graze = 1;
    } else if (a.graze === 1) {
      a.graze = -1;
      clean++;
    }
    if (a.y > 205 || a.x < -5 || a.x > 325) b.orbs.splice(i, 1);
  }
  if (clean && !b.shield) {
    b.grazes += clean;
    b.score += clean * GRAZE_POINTS;
    b.grazeAward = (t < b.grazeUntil ? b.grazeAward : 0) + clean * GRAZE_POINTS;
    b.grazeUntil = t + 42;
    audio.sfx('near', Math.min(5, b.grazes));
  }
  for (let i = b.bolts.length - 1; i >= 0; i--) {
    const a = b.bolts[i]; a.x += a.vx; a.y -= 4.7;
    let spent = a.y < 15 || a.x < 0 || a.x > 320;
    if (!spent && boss && boss.y >= 28 && Math.abs(a.x - boss.x) < 32 && Math.abs(a.y - boss.y) < 13) {
      spent = true; boss.flash = 3; b.score += 50;
      if (--boss.hp === 0) {
        b.bossDown = true; b.clearedAt = t;
        b.score += 10000 + (2280 - t) * 10;
        b.orbs.length = b.foes.length = b.bolts.length = 0;
        burst(boss.x, boss.y, 24); audio.sfx('boom'); audio.sfx('check');
        return false;
      }
    }
    for (let j = b.foes.length - 1; !spent && j >= 0; j--) {
      const e = b.foes[j];
      if (Math.abs(a.y - e.y) > 9 || Math.abs(a.x - e.x) > (e.heavy ? 14 : 11)) continue;
      spent = true; e.flash = 3;
      if (--e.hp === 0) {
        b.foes.splice(j, 1); b.kills++; b.combo++;
        b.maxCombo = Math.max(b.maxCombo, b.combo);
        b.score += (e.heavy ? 250 : 100) * Math.min(8, b.combo);
        burst(e.x, e.y, 8); audio.sfx(b.combo === 4 ? 'coin' : 'smash');
      }
    }
    if (spent) b.bolts.splice(i, 1);
  }
  return t >= 2280;
}

// Paint each craft once, straight into a transparent bitmap shared by the browser and the native blitter.
function bonusArtwork(night) {
  const r = RNG(night ? 290 : 870), dark = ink('#100e30'), white = ink('#ffffe8');
  const ice = ink('#66fff8'), gold = ink('#ffdc58'), hot = ink('#ff3560');
  const sheet = (width, height, paint) => {
    const w = U(width), h = U(height), p = new Uint32Array(w * h);
    const box = (x, y, a, b, color) => {
      const left = Math.max(0, U(x)), right = Math.min(w, U(x + a)), bottom = Math.min(h, U(y + b));
      for (let j = Math.max(0, U(y)); j < bottom; j++) p.fill(color, j*w + left, j*w + right);
    };
    paint(box);
    return { w, h, p, buf: p.buffer };
  };
  const sprite = (rows, palette) => sheet(rows[0].length, rows.length, box => {
    rows.forEach((row, y) => {
      let x = 0;
      while (x < row.length) {
        const c = row[x]; let n = 1;
        while (row[x+n] === c) n++;
        if (palette[c]) box(x,y,n,1,palette[c]);
        x += n;
      }
    });
  });
  const red = { k: dark, w: white, y: gold, c: ice, b: ink('#2860ab'), s: ink('#889acd'),
    r: ink('#f33038'), a: ink('#a50c36'), h: ink('#ff9450') };
  const car = sprite([
    '....kkkkkkk....',
    '...kwhhhhrak...',
    '..kwyrrrrrywk..',
    '..khrrrrrrrak..',
    '..krhrrrrrrak..',
    '..krhrrrrrrak..',
    '..krkkkkkkkak..',
    '.kkkccccbbbkkk.',
    '.ksrkcbbbbkask.',
    '..krkkkkkkkak..',
    '..krkssssskak..',
    '..krkbbbbbkak..',
    '..krkkkkkkkak..',
    '..khrrrrrrrak..',
    '.kkhrrrrrrrakk.',
    '.krwhhhhhhhark.',
    '.krrrrrrrrrrak.',
    '.kkyykssskyykk.',
    '..kaakkkkkaak..',
    '..kkk.....kkk..'
  ], red);
  const wings = sprite([
    '...........kkk........kkk...........',
    '..........kcwk........kwck..........',
    '.........kbwk..........kwbk.........',
    '........kwwk............kwwk........',
    '.......kwwsk............kswwk.......',
    '..k...kwwssk............ksswwk...k..',
    '.kwk.kwwssskkkkkkkkkkkkkkssswwk.kwk.',
    '.kckkwssbbbbccccccccccccbbbbsswkkck.',
    '.kckwssbbkkkkkkkkkkkkkkkkkkbbsswkck.',
    '.kbksbbkk..................kkbbksbk.',
    '.kakkksk....................kskkkak.',
    '..k..kk......................kk..k..'
  ], red);
  const palette = { ...red, r: night ? ink('#d658ff') : ink('#ff9b27'), h: night ? ink('#8038cf') : ink('#d54c18') };
  const scout = sprite([
    '...kk..kkk..kk...',
    '..kck.kccck.kck..',
    '..kbkkkbbbkkkbk..',
    '.kkwwrrararrwwkk.',
    '.krhhrryyyrrhhrk.',
    'krhkkhrywyrhkkhrk',
    'krk..kbwwwbk..krk',
    'kk....krrrk....kk',
    '.......khk.......',
    '........k........'
  ],palette);
  const tank = sprite([
    '...kkk....kkkkk....kkk...',
    '..kccck..kccccck..kccck..',
    '..kbbbkkkkbbbbbkkkkbbbk..',
    '.kwwwwkkwwwwwwwwwkkwwwwk.',
    'ksbbbswwssbbbbbswwssbbbsk',
    'kkrrrkkbbkrrrrrkbbkkrrrkk',
    '.khyhkkbkyyyyyyykbkkhyhk.',
    '.khyhkkbkywwwwwykbkkhyhk.',
    '.kbkbk.kskyrrryksk.kbkbk.',
    '.kkwkk..kskkkkksk..kkwkk.',
    '..kyk....krrrrrk....kyk..',
    '...k......khhhk......k...',
    '...........kkk...........'
  ],palette);
  const carrier = sheet(79,35,box => {
    const steel = ink('#6477b8'), deep = ink('#253067'), light = ink('#c4ddff');
    const mirror = (x,y,w,h,c) => { box(x,y,w,h,c); box(79-x-w,y,w,h,c); };
    for (let j = 0; j < 17; j++) {
      const x = Math.abs(j-10)*2;
      box(x, j+5, 79-2*x, 2, dark);
      if (j > 0) box(x+2, j+5, 75-2*x, 1, j < 5 ? steel : j < 11 ? light : deep);
    }
    for (let i=0;i<5;i++) {
      const x=6+i*4, y=15-i;
      mirror(x,y,3,7,dark); mirror(x,y,2,4,steel); mirror(x,y,2,1,white);
      mirror(x,y+5,2,1,palette.r);
    }
    mirror(4,8,7,17,dark); mirror(5,9,5,12,palette.r); mirror(5,9,1,10,white);
    mirror(6,23,3,5,dark); mirror(6,23,1,3,ice);
    mirror(17,2,12,24,dark); mirror(18,3,10,5,steel); mirror(19,3,8,1,ice);
    mirror(19,8,8,13,deep); mirror(20,9,6,9,palette.r); mirror(20,9,1,8,gold);
    mirror(21,19,4,11,dark); mirror(22,20,1,8,steel);
    mirror(20,22,6,3,steel); mirror(20,22,6,1,light);
    for(let j=0;j<33;j++) {
      const w=Math.min(14,Math.floor(4+j*1.25),Math.floor((33-j)*1.3));
      box(39-w,j,2*w+1,1,dark);
      if (j>0 && w>1) box(40-w,j,2*w-1,1,j<10?light:j<15?steel:deep);
    }
    for (let j=-9;j<=9;j++) {
      const w=Math.round(Math.sqrt(81-j*j));
      box(39-w,j+16,2*w+1,1,dark);
      if (w>1) box(41-w,j+16,2*w-3,1,j<0?palette.h:palette.r);
    }
    box(30,14,19,4,dark); box(32,15,15,1,hot); box(37,14,5,3,gold); box(38,14,3,2,white);
    mirror(28,9,3,12,palette.r); mirror(29,9,1,8,white); box(38,26,3,3,ice);
  });
  const orb = sprite(['..kkk..','.kwwwk.','kwyyywk','kwyrywk','kwyyywk','.kwwwk.','..kkk..'],red);
  const bolt = sprite(['.c.','cwc','cwc','cwc','cwc','cbc','.b.'],red);
  const jet = sprite(['.www.','cwwwc','ccwcc','.cwc.','.cbc.','.cbc.','..b..','..b..'],red);

  // The sky and distant silhouettes never change, so render once even on the smaller CPU.
  const sky = (x,y,w,h,col) => rect(UX(x),U(y),U(w),U(h),col);
  const colors = (night ? ['#070b34','#341061','#b03892','#3a226a','#141542','#080c24'] :
    ['#24265c','#b03c70','#ff9557','#713f71','#243764','#121b45']).map(ink);
  for(let y=0;y<H;y++) {
    const k=y/H*5, i=k|0;
    rect(0,y,W,1,mixc(colors[i],colors[i+1],(k-i)*256));
  }
  for(let i=0;i<84;i++) sky(r.int(-18,338),r.int(15,77),1,1,r.pick([ice,white,gold]));
  const sunX=night ? 221 : 99;
  for(let j=-28;j<=28;j++) {
    if(j>4 && !night && j%5===0) continue;
    const w=Math.round(Math.sqrt(784-j*j));
    sky(sunX-w,56+j,2*w+1,1,mixc(night?white:ink('#fffdbc'),night?ice:ink('#ff5838'),(j+28)*4));
  }
  for(let layer=0;layer<3;layer++) {
    const col = night ? [ink('#502469'),ink('#30194d'),ink('#191839')][layer] :
      [ink('#b6475a'),ink('#853c5e'),ink('#532960')][layer];
    for(let x=-20;x<340;) {
      const w=r.int(5,night ? 17 : 30), h=r.int(2,14)+Math.floor(Math.abs(160-x)*.12);
      const y=86-h+layer*7;
      if(night) {
        sky(x,y,w+1,h,col); sky(x,y,w,1,layer===2?ink('#fc3a99'):ink('#9e59c0'));
        if(r()<.3) {sky(x+2,y-9,1,9,col); sky(x+2,y-9,1,1,hot);}
        for(let v=3;v<h;v+=3) if(r()<.5) sky(x+2,y+v,w-4,1,mixc(col,ice,66));
      } else {
        for(let j=0;j<h;j+=2) {
          const d=Math.floor(j*.65);
          sky(x-d,y+j,w+d*2,2,col);
          if (j%6===0) sky(x-d,y+j,w>>1,1,mixc(col,gold,48));
        }
      }
      x+=w;
    }
  }
  for(let i=0;i<85;i++) sky(r.int(-16,320),r.int(101,199),r.int(5,32),1,mixc(colors[4],colors[3],r.int(15,90)));
  if (night) {
    // Tall offscreen walls anchor the scrolling facade pieces to the city below.
    for (let k=0;k<2;k++) {
      const x=k ? 296 : -20;
      sky(x,84,44,116,dark);
      for (let i=0;i<5;i++) sky(x+i*8,84,2,116,colors[4]);
      sky(k ? 297 : 22,86,1,114,ink('#7957ad'));
    }
  }
  const backdrop = fb.slice();
  const cloud = sheet(74,12,box => {
    for(let j=0;j<8;j++) {
      const x=r.int(0,50), h=r.int(1,8);
      box(x,10-h,22,h,colors[3]); box(x+3,10-h,14,1,mixc(colors[3],colors[2],84));
    }
    box(1,10,69,1,colors[4]); box(12,11,45,1,colors[4]);
  });
  const tower = sheet(36,52,box => {
    box(1,9,34,43,dark); box(4,3,28,47,ink('#28235b')); box(7,0,22,4,palette.r);
    box(4,4,28,1,ice); box(21,5,11,45,ink('#13143e'));
    for(let y=8;y<49;y+=4) {
      box(6,y,13,1,r.pick([ice,palette.h,ink('#7957ad')]));
      if (y%8===0) box(23,y,7,1,palette.r);
    }
  });
  return { car, wings, scout, tank, carrier, orb, bolt, jet, cloud, tower, backdrop, w:W };
}

function bonusDraw(b) {
  const t = b.frame, night = b.variant;
  if (!b.art || b.art.w !== W) b.art = bonusArtwork(night);
  const a = b.art, accent = night ? CYAN : YEL;
  const box = (x,y,w,h,color) => rect(UX(x|0), U(y|0), U(w), U(h), color);
  const stamp = (s,x,y) => blit(s,UX(x) - (s.w>>1),U(y) - (s.h>>1));
  const mid = { ol:INKB, align:.5 }, right = { ol:INKB, align:1, a:'r' }, left = { ol:INKB, a:'l' };
  const banner = (word, y) => bigC(word,160,y,{ h:16,t:3,sx:.84,shear:.16,grad:['#ffffff','#fff188','#ff9430'],ol:'#1b103a',sh:[2,2,'#281840'] });
  fb.set(a.backdrop);
  for (let i=0;i<10;i++) {
    const x = (i&1 ? 308 : 12) + Math.round((night ? 5 : 14)*Math.sin(i*17+t*.009));
    const y = ((i*63 + t*(night ? 1.5 : .85)) % 310) - 54;
    stamp(night ? a.tower : a.cloud,x,y);
  }
  for (let i=0;i<27;i++) {
    const y=(i*73+t*(2+i%3))%200, x=((i*103+17)%342)-11;
    box(x,y,1,1+i%4,i%3 ? 0xff956668 : 0xffffdcac);
  }
  if (t<85) {
    const y = 93 + Math.max(0, t-39)*3;
    // Fan the launch ramp outward towards the camera, with moving edge lamps.
    for(let i=0; i<200-y; i+=3) {
      const w=12+Math.floor(i*.38);
      box(160-w,y+i,2*w,3,0xff26142c);
      box(162-w,y+i,2*w-4,3,0xff574656);
      const stripe = ((i-t*3)&31) < 14;
      box(162-w,y+i,2,3,stripe ? YEL : PINK);
      box(156+w,y+i,2,3,stripe ? YEL : PINK);
      if (stripe) box(159,y+i,2,3,WHITE);
    }
    for (let i=0;i<6;i++) box(148+4*i,y,2,5,WHITE);
    if (t<44) { banner(night ? 'NEON RAID' : 'SUNSET RAID',53); text('AUTO FIRE',160,78,WHITE,mid); }
    else { banner('LIFT OFF',53); text('DODGE   /   CHAIN 4 FOR TRIPLE FIRE',160,78,WHITE,mid); }
  }
  if (t>1390 && t<1470) {
    shade(0,U(41),W,U(40),INKB,46);
    banner('WARNING',47);
    text(night ? 'VOLT MANTA' : 'SOLAR MANTA',160,70,t&8 ? PINK : WHITE,mid);
  }
  for (let i=0;i<b.bolts.length;i++) {
    const p=b.bolts[i];
    if (p.vx) stamp(a.bolt,p.x,p.y);
    else { stamp(a.bolt,p.x-4,p.y); stamp(a.bolt,p.x+4,p.y); }
  }
  for (let i=0;i<b.foes.length;i++) {
    const e=b.foes[i];
    if (e.y<8) continue;
    stamp(e.heavy?a.tank:a.scout,e.x,e.y);
    if(e.flash) box(e.x-5,e.y-2,10,4,WHITE);
  }
  if (b.boss && !b.bossDown) {
    const e=b.boss;
    stamp(a.carrier,e.x,e.y);
    if (e.flash) {box(e.x-8,e.y-4,17,6,WHITE);box(e.x-4,e.y-7,9,12,WHITE);}
    box(92,19,136,6,INKB); box(94,21,Math.ceil(132*e.hp/56),2,e.hp<24 ? PINK : YEL);
  }
  for (let i=0;i<b.sparks.length;i++) {
    const p=b.sparks[i], d=p.life>11?3:2;
    box(p.x,p.y,d,d,p.life>15 ? WHITE : p.life>8 ? YEL : PINK);
  }
  if (b.y>-20) {
    if(t>28) {
      stamp(a.jet,b.x-4,b.y+11+(t&1)*2); stamp(a.jet,b.x+4,b.y+11+(t&1)*2);
    }
    if(t>50) stamp(a.wings,b.x,b.y+2);
    stamp(a.car,b.x,b.y);
    if(b.shield && t&4) {
      for(let j=0;j<12;j++) {
        const angle=t*.07+j*TAU/12;
        box(b.x+18*Math.cos(angle)-1,b.y+13*Math.sin(angle)-1,3,2,CYAN);
      }
    }
  }
  for (let i=0;i<b.orbs.length;i++) stamp(a.orb,b.orbs[i].x,b.orbs[i].y);
  if (b.bossDown) { banner('SKY CLEAR',65); text('TIME BONUS  +' + (2280-b.clearedAt)*10,160,91,WHITE,mid); }

  rect(0,0,W,U(17),INKB); rect(0,U(16),W,U(1),accent);
  text('SCORE',6,5,accent,left); text(pad(b.score,7),41,5,WHITE,left);
  text((b.boss ? 'BOSS' : 'WAVE ' + Math.max(1,b.wave) + '/7') + '   ' + Math.ceil((2280-(b.clearedAt || t))/60) + ' S',160,5,WHITE,mid);
  if (t < b.grazeUntil && !b.shield && !b.bossDown)
    text('GRAZE +' + b.grazeAward,6,b.boss ? 28 : 21,t + 32 > b.grazeUntil ? CYAN : WHITE,left);
  if (b.shield) text('SHIELD',314,5,CYAN,right);
  else text((b.combo>=4 ? 'TRIPLE' : 'COMBO') + ' X' + Math.min(8,Math.max(1,b.combo)),314,5,b.combo>=4 ? YEL : WHITE,right);
}
