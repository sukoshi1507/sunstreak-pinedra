// Hydro Rush. Boat and course share a 320-unit coordinate system in both modes.
// Distances down the course are measured in ticks; the boat crosses at row 157.
function hydroCreate() {
  const lanes = [160, 88, 212, 255, 120, 62, 184, 246, 105, 166, 68, 210];
  const gates = [], hazards = [];
  for (let j = 0; j < lanes.length; j++) {
    const at = 180 + j * 142, x = lanes[j];
    gates.push({ at, x, r: 36 - 3 * (j >> 2), passed: false });
    if (!j) continue;
    // The safe water always leads to the next pair of flags. Each obstacle
    // stays in its own lane, with a second buoy on the harder switchbacks.
    hazards.push({ at: at - 73, x: lanes[j-1], island: j % 3 === 2 });
    if (j >= 5) hazards.push({ at: at - 57, x: x < 160 ? 260 : 54, island: false });
  }
  return { frame: 0, score: 0, gates: 0, lives: 3, hits: 0, course: gates, hazards,
    x: 160, vx: 0, wake: new Float32Array(32).fill(160), shield: 0, next: 0, note: '', flash: 0 };
}

function hydroTick(b, ctl) {
  if (!b.lives || b.frame >= 1800) return true;
  const t = ++b.frame;
  const stick = clamp(ctl.ax || (+!!ctl.r - +!!ctl.l), -1, 1);
  b.vx += (stick * 2.55 - b.vx) * (stick ? .20 : .32);
  b.x = clamp(b.x + b.vx, 27, 293);
  b.wake[t & 31] = b.x;
  if (b.shield) b.shield--;
  if (b.flash) b.flash--;
  for (const q of b.hazards) {
    if (b.shield || q.hit) continue;
    const dx = (b.x - q.x) / (q.island ? 25 : 11), dy = (t - q.at) / (q.island ? 19 : 14);
    if (dx * dx + dy * dy < 1) {
      q.hit = true;
      b.lives--; b.hits++; b.shield = 72;
      b.note = 'OUCH!'; b.flash = 36;
      audio.sfx('bump');
    }
  }
  const g = b.course[b.next];
  if (g && t === g.at) {
    b.next++;
    b.flash = 48;
    g.passed = Math.abs(b.x - g.x) <= g.r;
    if (g.passed) {
      b.gates++;
      b.score += 1000;
      b.note = b.gates & 1 ? '+1000' : '+1000  +1 S';
      audio.sfx(b.gates & 1 ? 'near' : 'coin');
    } else {
      b.note = 'MISSED';
      audio.sfx('clack');
    }
  }
  return !b.lives || t >= 1800;
}

// A repeating strip of reef and deep water. All artwork is built once, then
// copied with the same framebuffer and transparent blitter on PC and MiSTer.
function hydroArt() {
  const rng = RNG(4815), sea = ink('#0864ad'), surf = ink('#80fff0');
  const reef = ['#087fbd','#089acc','#10b4cc','#20ccc0','#48e8bc','#98f8b8'].map(ink);
  rect(0,0,W,H,sea);
  for (let y = 0; y < 200; y += 2) {
    for (let k = 0; k < reef.length; k++) {
      const w = 62 - k * 10 + Math.sin(y * TAU / 100 + k * .36) * 8 + rng.int(-4,4);
      const left = UX(Math.round(w)), right = UX(320 - Math.round(w + 5 * Math.cos(y * TAU / 50)));
      rect(0,U(y),left,U(y+2)-U(y),reef[k]);
      rect(right,U(y),W-right,U(y+2)-U(y),reef[k]);
    }
  }
  for (let j = 0; j < 420; j++) {
    const x = rng.int(0,W-1), y = rng.int(0,H-1), width = U(rng.int(2,13));
    const c = x < UX(42) || x > UX(278) ? reef[rng.int(3,5)] : rng() < .5 ? reef[0] : ink('#105ca0');
    rect(x,y,width,U(1),c);
    if (j % 4 === 0) rect(x+U(2),y+U(1),width>>1,U(1),c);
  }
  const water = fb.slice();
  const palette = { k: INKB, w: WHITE, y: YEL, c: surf, b: ink('#2581c8'), d: ink('#14427e'),
    r: ink('#ff3038'), a: ink('#ad1538'), o: ink('#ff9530'), s: ink('#98acc8'), v: ink('#60444c'),
    p: ink('#206044'), g: ink('#30b84c'), l: ink('#90e850'), h: ink('#ffffa0') };
  const sheet = (w,h,paint) => {
    const width = U(w), height = U(h), p = new Uint32Array(width * height);
    const box = (x,y,a,b,c) => {
      const l = U(x), r = U(x+a), end = U(y+b);
      for (let i=U(y);i<end;i++) p.fill(c,i*width+l,i*width+r);
    };
    const pixels = (x,y,rows,lean=0) => {
      for (let j=0;j<rows.length;j++) {
        const row = rows[j], offset = x + Math.round((12-j)*lean*.32);
        for (let i=0;i<row.length;i++) if (palette[row[i]]) box(offset+i,y+j,1,1,palette[row[i]]);
      }
    };
    paint(box,pixels);
    return {w:width,h:height,p,buf:p.buffer};
  };
  const boat = [-1,0,1].map(lean => sheet(25,27,(_,pixels) => pixels(4,0,[
    '........k........',
    '.......kwk.......',
    '......kwwwk......',
    '......kwyrk......',
    '.....kwryrwk.....',
    '.....kwryrwk.....',
    '....kwrryrraw....',
    '....kwrryrrawk...',
    '...kwwrryrrawk...',
    '...kwrwwwwwrawk..',
    '...kwkccccckawk..',
    '..kwkccbbbbdkawk.',
    '..kwkcbbddddkawk.',
    '..kwkkkkkkkkkawk.',
    '..kwrkyyksskaawk.',
    '..kwrkorwkakaawk.',
    '..kwrkkkkkkkaawk.',
    '..kwrrrrrrrraawk.',
    '..kwwwwwwwwwwwsk.',
    '..kwrrryyyrrrawk.',
    '..kwooooooooorsk.',
    '..ksssskkkkssssk.',
    '...kkkkkssk kkkk.',
    '......ksbbk......',
    '......kdddk......',
    '......kkkkk......'
  ],lean)));
  const buoy = sheet(15,17,(_,pixels) => pixels(0,0,[
    '......kkk......',
    '.....kwwwk.....',
    '.....kwrok.....',
    '....krrrrak....',
    '....kwwwwwk....',
    '...kwrrrrrak...',
    '...krwrwrwak...',
    '..kwrrwwwrrak..',
    '..krrwrwrwrak..',
    '.krrrrrrrrraak.',
    '.kwwwwwwwwwwsk.',
    'kwoorrrrrrraaak',
    'krrrrraaaaaaaak',
    '.kkkkkkkkkkkkk.',
    '..cc..ddd..cc..',
    '....ccccccc....'
  ]));
  const island = sheet(55,43,(box,pixels) => {
    const oval = (rx,ry,c) => {
      for (let j=-ry;j<=ry;j++) {
        const a = Math.round(rx*Math.sqrt(1-j*j/(ry*ry)));
        box(27-a,29+j,2*a+1,1,c);
      }
    };
    oval(27,13,surf); oval(25,12,WHITE); oval(23,10,palette.o); oval(22,8,palette.h);
    oval(17,5,palette.y);
    for(let i=0;i<18;i++) box(rng.int(12,40),rng.int(27,34),2,1,palette.o);
    for(let i=0;i<17;i++) {
      const x=21+Math.round(i*i*.028);
      box(x,14+i,4,1,palette.v); box(x+1,14+i,2,1,i%4?palette.o:palette.y);
    }
    pixels(5,1,[
      '.........ppp............pppp.....',
      '........pgggpp........ppggglpp...',
      '...........plggp....ppglppppppp..',
      '....pppppp..plggp..pglpp.........',
      '..ppggllggpp.plggppglpp..ppppp...',
      '.pggpppplgggp.pggpglppppggllggpp.',
      'ppp.....ppglgppggggpggllpppppggp.',
      '.....pppppgggggggggggppp.....pppp',
      '....pggllggppgggggppggggpp.......',
      '...pggppppppgyoyoypppplgggp......',
      '..pgpp....pgpooovvpp..ppgggp.....',
      '..pp.....pgppvvovv.p....pgpp.....',
      '.........pgp...v........ppp......',
      '.........pp......................'
    ]);
    pixels(34,21,['...pgp..p..','.ppglpgpgp.','pglggpglgp.','.ppppppppp.']);
    box(5,37,8,1,WHITE); box(38,38,7,1,WHITE);
  });
  const flags = [-1,1].map(dir => sheet(21,23,box => {
    box(9,0,3,20,INKB); box(10,1,1,18,WHITE);
    for(let j=0;j<8;j++) {
      const w=10-j;
      box(dir>0?11:10-w,j+1,w,1,j===0||j===7?INKB:j===4?WHITE:YEL);
    }
    box(5,15,11,6,INKB); box(6,16,9,3,YEL); box(7,16,4,1,WHITE);
    box(4,21,13,1,surf); box(8,22,6,1,WHITE);
  }));
  return {w:W,water,island,boat,buoy,flags,surf};
}

function hydroStamp(sprite,x,y) {
  blit(sprite, UX(Math.round(x)) - (sprite.w >> 1), U(Math.round(y)) - (sprite.h >> 1));
}

function hydroSea(b,t) {
  if (!b.art || b.art.w !== W) b.art = hydroArt();
  const a = b.art, offset = U(Math.floor(t*.92)%200) * W;
  fb.set(a.water.subarray(N-offset));
  fb.set(a.water.subarray(0,N-offset),offset);
  // Sunlit wavelets drift a little slower than the seabed.
  for (let j=0;j<52;j++) {
    const x = UX((j*97+21)%320), y = U((Math.floor(t*.75)+j*41)%200);
    const bright = ((t+j*29)&63)<9;
    rect(x,y,U(3+j%7),U(1),bright ? WHITE : j&1 ? 0xffe8c040 : 0xffd89818);
    if (bright) rect(x+U(2),y-U(1),U(1),U(3),WHITE);
  }
  for(let j=0;j<3;j++) {
    const y = (Math.floor(t*.92)+j*103)%309-51;
    hydroStamp(a.island,j&1 ? 322 : -6,y);
  }
  return a;
}

function hydroDraw(b) {
  const t=b.frame, a=hydroSea(b,t), x=Math.round(b.x);
  // Foam left behind by the moving hull follows its path through the turn.
  for(let j=0;j<28;j++) {
    const y=164+j+Math.floor(j/3), cx=Math.round(b.wake[(t-j)&31]);
    const d=7+(j>>1)+((t-j*3)&3);
    const c=j<7 || ((t+j)&3)===0 ? WHITE : a.surf;
    rect(UX(cx-d),U(y),U(4),U(2),c);
    rect(UX(cx+d-3),U(y),U(4),U(2),c);
    if ((t+j)%3) rect(UX(cx-2),U(y),U(5),U(1),a.surf);
  }
  for(const g of b.course) {
    const y=157+Math.round((t-g.at)*.92);
    if (y<10 || y>224) continue;
    const color=g.passed ? CYAN : t>g.at ? PINK : YEL;
    for(let i=-g.r;i<g.r;i+=8)
      rect(UX(g.x+i),U(y),U(4),U(2),color);
    hydroStamp(a.flags[0],g.x-g.r,y-7);
    hydroStamp(a.flags[1],g.x+g.r,y-7);
    if(y<122) {
      // The inward chevrons point into the opening.
      for(let j=-3;j<=3;j++) {
        const d=g.r-10+Math.abs(j);
        rect(UX(g.x-d),U(y-6+j),U(2),U(1),YEL);
        rect(UX(g.x+d),U(y-6+j),U(2),U(1),YEL);
      }
    }
  }
  for(const q of b.hazards) {
    const y=157+Math.round((t-q.at)*.92);
    if (y<0 || y>235 || (q.hit && !q.island)) continue;
    hydroStamp(q.island ? a.island : a.buoy,q.x,q.island ? y-8 : y+((t>>3)&1));
  }
  if(b.shield>48) {
    const age=72-b.shield;
    for(let i=0;i<16;i++) {
      const px=x+Math.round(Math.cos(i*TAU/16)*(age+8));
      const py=157+Math.round(Math.sin(i*TAU/16)*(age+8));
      rect(UX(px),U(py),U(3),U(2),i&1?WHITE:YEL);
    }
  }
  if (!b.shield || !(t&4)) hydroStamp(a.boat[b.vx<-.65?0:b.vx>.65?2:1],x,157);
  if (b.flash) text(b.note,clamp(x,39,281),123+(b.flash>>3),b.note[0]==='+'?YEL:WHITE,{...OL,align:.5});
  const seconds=Math.ceil((1800-t)/60);
  rect(0,0,W,U(17),INKB);
  text('GATES '+b.gates+'/12',6,4,YEL,{a:'l'});
  text('+'+(b.gates>>1)+' S',101,4,CYAN,{align:.5});
  text(seconds+' S',160,4,seconds<=5?PINK:WHITE,{align:.5});
  text(pad(b.score,5),214,4,WHITE,{align:.5});
  text('LIFE',267,4,CYAN,{align:1,a:'r'});
  for(let i=0;i<3;i++) {
    const c=i<b.lives?PINK:0xff604430, left=AX(275+i*13,'r');
    rect(left,U(5),U(9),U(4),c);
    rect(left+U(1),U(4),U(3),U(1),c); rect(left+U(5),U(4),U(3),U(1),c);
    rect(left+U(2),U(9),U(5),U(2),c); rect(left+U(4),U(11),U(1),U(1),c);
  }
  const target=b.course[b.next];
  if(target) rect(UX(target.x-5),U(15),U(11),U(2),YEL);
  if(t<64) text('STEER BETWEEN THE FLAGS',160,78,YEL,{...OL,align:.5});
}

function hydroBrief(i) {
  const b=i.flight, t=G.frame, a=hydroSea(b,t);
  const line=(s,y,c=WHITE,x=160)=>text(s,x,y,c,{...OL,align:.5});
  const bob=Math.round(2*Math.sin(t*.09));
  for (const dir of [-1,1]) {
    hydroStamp(a.island,160+dir*111,40);
    hydroStamp(a.buoy,160+dir*68,35-bob);
    hydroStamp(a.flags[dir<0?0:1],160+dir*31,34+bob);
  }
  hydroStamp(a.boat[1],160,36+bob);
  rect(0,0,W,U(16),INKB);
  line('GRAND TOUR   /   WATER BONUS',4,CYAN);
  panel(32,56,256,134,INKB,54);
  bigC(i.done ? (b.gates===12?'PERFECT RUN':b.lives?'DOCKED':'WIPEOUT') : 'HYDRO RUSH',
    160,63,{h:18,t:3,sx:.82,shear:.16,...CHROME});
  if(i.done) {
    line('SCORE  +'+b.score+'    TIME  +'+i.seconds+' S',94,YEL);
    line('GATES  '+b.gates+'/12    HITS  '+b.hits,109);
    line('NEXT   /   '+STAGES[G.tour.next].name,130,CYAN);
    line('ENTER  CONTINUE',159,YEL);
  } else {
    line('LEFT / RIGHT   THROUGH 12 GATES',90);
    line('AVOID RED BUOYS AND ISLANDS',102);
    line('1000 PTS EACH   /   2 GATES +1 S',115,YEL);
    line('30 SEC   /   3 LIVES   /   MAX +6 S',127,CYAN);
    for(let j=0;j<2;j++) {
      const x=j?216:104, on=i.skip===!!j;
      rect(UX(x-49),U(141),U(98),U(18),on?0xff753652:INKB);
      line(j?'SKIP':'RACE',146,on?YEL:WHITE,x);
      if(on) rect(UX(x-49),U(157),U(98),U(2),CYAN);
    }
    line('ENTER  SELECT      ESC  SKIP',171);
  }
}
