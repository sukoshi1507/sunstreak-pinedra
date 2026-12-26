// Face A. Render into the live framebuffer using the same units on both grids.
function tapeEase(t) { return smooth(clamp(t, 0, 1)); }
function drawDeck(f) {
  const ease = tapeEase, k = ease((f - 31) / 66), z = 1 - .55 * k;
  const scale = K * z, origin = (84 + 143 * k) * K;
  let dx = 0, dy = 0, tilt = 0, clip = 0;
  const X = x => Math.round(CX + (x + dx - 160) * scale);
  const Y = y => Math.round(origin + (y + dy - 84) * scale);
  function box(x, y, w, h, c) {
    const a = X(x), b = X(x+w), v = Y(y), end = Y(y+h);
    const col = q565(ink(c));
    if (!tilt) {
      const top = Math.max(clip, v);
      if (end > top) rect(a, top, b-a, end-top, col);
    } else {
      for (let j=a; j<b; j++) {
        const shift = Math.round((j-CX) * tilt), top = Math.max(clip, v+shift);
        if (end+shift > top) rect(j, top, 1, end+shift-top, col);
      }
    }
  }
  function disc(x,y,r,c) {
    for(let j=-r;j<=r;j++) {
      const w=Math.floor(Math.sqrt(r*r-j*j));
      box(x-w,y+j,2*w+1,1,c);
    }
  }
  function poly(c,...p) {
    const xs=[], col=q565(ink(c));
    for(let i=0;i<p.length;i+=2) { p[i]=X(p[i]); p[i+1]=Y(p[i+1]); }
    const ys=p.filter((_,i)=>i&1);
    for(let y=Math.max(0,Math.min(...ys));y<Math.min(H,Math.max(...ys));y++) {
      xs.length=0;
      for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
        const a=p[i+1], b=p[j+1];
        if ((a>y)!==(b>y)) xs.push(Math.round(lerp(p[i],p[j],(y-a)/(b-a))));
      }
      xs.sort((a,b)=>a-b);
      for(let i=1;i<xs.length;i+=2) rect(xs[i-1],y,xs[i]-xs[i-1],1,col);
    }
  }
  function label(t,x,y,size,c) {
    const s=size/9;
    for(const ch of t) {
      for(const col of F57[ch]) {
        for(let i=0;i<7;i++) if(col & 1<<i) box(x,y+(i-7)*s,s,s,c);
        x+=s;
      }
      x+=s;
    }
  }
  const color='#141025',gold='#ffd36d',warm='#ff8254',cyan='#50e5f1',steel='#897899',ivory='#fff2cd';
  box(-210,-25,740,290,'#401e37');box(-210,-24,740,6,'#ff8154');box(-210,-18,740,10,'#b73546');
  box(-210,-8,740,180,'#261930');box(-210,11,740,5,'#ce4861');box(-210,16,740,2,gold);
  for(let i=0;i<5;i++){box(22,25+i*4,275,3,'#0c0b1c');box(22,25+i*4,275,1,'#655575')}
  for(let i=0;i<6;i++)box(29+i*51,25,3,19,'#2b1f37');
  box(13,49,294,118,color);box(14,50,292,114,steel);box(16,53,288,109,'#42354e');box(17,55,286,105,'#211d36');
  box(61,62,198,23,'#59435d');box(64,65,192,17,'#0d0b1c');box(65,65,190,2,'#fc5b63');box(68,79,184,1,steel);
  for(let x of [36,284]){disc(x,105,19,'#0c0919');disc(x,102,17,'#bc99a0');disc(x,103,15,'#40334b');disc(x,104,11,color);box(x+3,90,3,8,gold)}
  box(63,89,194,41,'#0e1222');label(f<31?'STANDBY':'A 01',70,107,12,f<31?steel:cyan);
  if(f>=31){label('AZURE BREEZE',125,107,14,ivory);for(let i=0;i<34;i++){let h=1+Math.round(10*Math.abs(Math.sin(i*.68+f*.23)));box(70+i*5.4,124-h,4,h,i<25?cyan:warm)}}
  for(let i=0;i<6;i++){box(64+33*i,135,28,18,'#090b1a');box(65+33*i,135,26,13,'#655476');box(65+33*i,135,26,2,steel);box(74+33*i,140,8,2,ivory)}
  for(let i=0;i<3;i++)disc(141+19*i,6,5,f<31?'#5c2946':f>=60&&i===0?'#ff3e36':cyan);
  disc(-88,78,106,color);disc(-88,78,92,'#56405b');disc(-88,78,89,'#18182a');disc(-88,78,55,'#272038');box(-142,60,106,36,'#9b293d');
  if(f<32){
    let t=ease((f+3)/34),y=100-30*t,h=(1-t)*76+3;
    clip=Y(71); dy=y+h-78; tilt=(t-1)*.075;
    box(71,0,178,78,color);box(73,1,174,73,'#514262');box(76,3,168,67,'#241e3c');box(80,6,160,50,ivory);
    box(81+150*t,7,5,1,'#ffffff');box(80,29,160,6,warm);box(80,36,160,5,'#e53a5a');box(80,42,160,5,'#992361');
    label('A',86,21,12,color);label('AZURE BREEZE',106,22,15,color);
    box(103,28,114,25,color);box(125,33,70,15,'#a16b68');box(145,33,29,15,'#ffcc7b');
    for(let x of [116,204]){disc(x,40,9,ivory);disc(x,40,6,color);for(let i=0;i<6;i++){let a=i*1.047+t;box(x+Math.cos(a)*5-1,39+Math.sin(a)*5,2,3,ivory)}}
    poly('#514262',97,74,108,60,212,60,223,74);for(let x of [118,137,184,202])disc(x,67,3,color);
    clip=dy=tilt=0;
  }
  if(f<55){
    const y=164-88*ease(f/31)+147*ease((f-31)/24);
    dx=-13*ease((f-31)/24); dy=y-159;
    poly('#581d38',-15,240,26,183,68,158,78,140,89,133,98,137,98,153,131,150,144,157,143,169,109,184,90,204,53,229,48,262);
    poly('#c84f43',-12,240,30,187,69,161,80,141,89,136,95,141,93,158,129,153,141,158,139,166,107,180,85,204,54,225,42,251);
    poly('#f68b58',17,205,70,164,81,141,90,137,94,142,88,162,130,154,139,159,137,163,102,173,84,187,55,189);
    poly('#ffcb80',103,160,129,154,137,158,132,161,111,164);
    box(83,141,8,9,'#ffce98');box(84,140,6,2,ivory);
    poly('#652046',-6,183,24,176,77,211,39,243,-4,248);poly('#ef344d',-5,188,23,180,68,210,41,235,-5,238);
    poly(gold,-3,191,19,183,56,208,51,214);
  }
}

// Pull back through the open roof. Only the current frame and a transparent
// drawing of the player's car are kept. Never substitute a captured racetrack.
let tapeFrame, tapeCar;
function tapeZoom(src, zoom, anchor, offset, transparent) {
  const xmap = new Int32Array(W);
  for(let x=0;x<W;x++) xmap[x]=Math.floor(CX+(x+.5-CX)/zoom);
  for(let y=0;y<H;y++) {
    const sy=Math.floor(anchor+(y+.5-offset-anchor)/zoom);
    if(sy<0 || sy>=H) continue;
    for(let x=0;x<W;x++) {
      const c=src[sy*W+xmap[x]];
      if(!transparent || c) fb[y*W+x]=c;
    }
  }
}
function tapeReveal(src, amount) {
  for(let y=0;y<H;y++) for(let x=0;x<W;x++)
    if(bay(x,y)>=amount) fb[y*W+x]=src[y*W+x];
}
function drawTapeStart(f) {
  if(f<32) { drawDeck(f); return; }
  if(!tapeFrame || tapeFrame.length!==N) {
    tapeFrame=new Uint32Array(N);
    tapeCar=null;
  }
  G.tapeView=1-tapeEase((f-77)/96);
  drawScene();
  G.tapeView=null;
  if(f<160) {
    tapeFrame.set(fb);
    tapeZoom(tapeFrame,1+.2625*(1-tapeEase((f-35)/125)),80*K,0,false);
  }
  if(f<101) drawDeck(f);
  if(f>80) {
    if(!tapeCar) {
      tapeFrame.set(fb);
      fb.fill(0);
      drawHero();
      tapeCar=fb.slice();
      fb.set(tapeFrame);
    }
    const a=1-tapeEase((f-80)/98)**.65;
    tapeZoom(tapeCar,1+3.1*a,128*K,66*K*a,true);
  }
  if(f>148) {
    tapeFrame.set(fb);
    hud();
    tapeReveal(tapeFrame,64*tapeEase((f-148)/32));
  }
  if(f>=60) lights(f/60);
}
function tapePalette(si, progress) {
  if(G.tapeView==null) return palFor(si,progress);
  const p=palFor(si,G.tapeView);
  return p.sun ? {...p,sun:{...p.sun,y:lerp(p.sun.y,42,G.tapeView)}} : p;
}
