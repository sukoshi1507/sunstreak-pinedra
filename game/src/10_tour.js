// GRAND TOUR — championnat séparé du classement classique.
// Chaque bit code une bifurcation (0 à gauche, 1 à droite). Trois choix
// donnent huit itinéraires. La carte montre une possibilité, le volant décide.
const tourForks = [[1,2],[3,4],[5,6]];
const tourOrder = [0,1,2,3,4,5,7,6]; // preserve saved/classic menu IDs
const tourNames = ['COAST','REDROCK','SAKURA','FROSTBITE','NEON CITY','VOLCANO','ABYSS','COSMIC'];
const tourLine = (s,x,y,c=WHITE) => text(s,x,y,c,{...OL,align:.5});
function tourPath(route) {
  return [0,...tourForks.map((pair,i)=>pair[(route>>(2-i))&1]),7];
}
function tourBest(route) {
  const best = store.d.tourRecords?.[route];
  return Number.isSafeInteger(best) && best>0 ? best : 0;
}
function tourMenu() {
  G.preview = 0; G.routeImage=null;
  setState('routeMap');
  audio.sfx('sel');
}
function tourMapTick(p) {
  if(p.esc || p.pause) {toTitle();G.menu=7;return;}
  if(p.l || p.r) { G.preview=(G.preview+(p.r?1:7))%8;audio.sfx('move'); }
  if(p.ok) startTour();
}
function startTour() {
  G.routeImage=null;
  startRun(0,true);
  G.tour={leg:0,wins:0,route:0,side:0,bonusTime:0};
  tourBeginLeg();
}
// Instantané de début d’étape pour empêcher de cumuler les mêmes primes après un échec.
function tourBeginLeg() {
  const t=G.tour;
  t.entry={score:G.score,stats:{...G.stats},wins:t.wins};
  t.side=0; t.sign=false;
  racerStart();
  turboReset();slideStart();
  climateStart();
}
function tourRetry() {
  const t=G.tour, start=t.entry;
  startRun(G.stage); G.tour=t;
  G.score=start.score; G.stats={...start.stats}; t.wins=start.wins;
  tourBeginLeg();
}
// Le changement de monde recrée le trafic, mais garde le bilan et le temps acquis.
function tourResume() {
  const t=G.tour, score=G.score, stats=G.stats, time=G.time;
  G.interlude=null;
  resetRun(t.next,0);
  G.score=score; G.stats=stats; G.time=time+TIME[3*t.next];
  G.demo=0; G.flash=1; G.banner=4.2; G.nearT=0;
  V.camX=0; Pl.v=t.speed; Pl.gear=Pl.v>50?4:2;
  t.leg++; t.bonusTime+=Math.round(time-t.before);
  setState('race'); G.t=2;
  audio.fade(1);audio.song(G.stage);audio.voice(STAGES[G.stage].voice);
  tourBeginLeg();
}
function tourFinish() {
  const t=G.tour;
  G.score+=Math.floor(G.time)*20000+(G.stats.crash?0:500000);
  t.best=tourBest(t.route);
  if(G.score>t.best) {
    const records={};
    for(let i=0;i<8;i++) if(tourBest(i)) records[i]=tourBest(i);
    records[t.route]=G.score;
    store.d.tourRecords=records;store.save();
  }
  setState('tourFinish');audio.engine(0);audio.voice('goal');audio.song('end');
}
function tourStep() {
  const t=G.tour;
  racerTick();
  turboStep();shortcut();
  climateStep();
  // Check position even during a tumble, which can cross a checkpoint without gateHit.
  const gate=secStart(G.section+1)*SEG;
  if(G.section%3!==2) {
    if(Pl.pos+CARZ>=gate) gateHit(G.section+1);
    return;
  }
  const left=gate-Pl.pos-CARZ;
  if(t.leg<3 && left<=500) {
    if(!t.sign) {t.sign=true;audio.sfx('b1');}
    // Zone neutre autour de la ligne centrale pour éviter un changement involontaire.
    if(Math.abs(Pl.x)>.35) t.side=Pl.x>0?1:0;
  }
  if(left>0) return;
  if(t.leg===4) return tourFinish();
  t.speed=clamp(Pl.v,20,VMAX);
  G.score+=Math.floor(G.time)*2000+20000;
  if(t.leg<3) {
    t.route=t.route*2+t.side;
    t.next=tourForks[t.leg][t.side];
    if(t.side) G.score+=50000;
    else G.time+=5;
  } else t.next=7;
  // Les vols après les étapes 2 et 4 peuvent être passés sans perdre de temps.
  t.before=G.time;
  audio.sfx('check');
  if(t.leg>=1 && t.leg<=3) tourBonus([0,0,2,1][t.leg]);
  else tourResume();
}
function tourHud() {
  const t=G.tour;
  if(G.state!=='race') return;
  turboHud();slideHud();
  climateHud();
  if(!t.sign) {racerHud();return;}
  const meters=Math.max(0,Math.ceil(secStart(G.section+1)*SEG-Pl.pos-CARZ));
  const pair=tourForks[t.leg];
  for(let i=0;i<2;i++) {
    const x=i?226:94, active=t.side===i, color=i?PINK:CYAN;
    panel(x-63,32,126,25,INKB,active?62:42);
    rect(UX(x-63),U(31),U(126),U(active?3:1),active?YEL:color);
    tourLine((i?'':'< ')+STAGES[pair[i]].name+(i?' >':''),x,36,active?YEL:WHITE);
    tourLine(i?'+50000 PTS':'+5 SEC',x,47,color);
  }
  tourLine('STEER TO CHOOSE   '+meters+' M',160,61);
}
function tourDraw(done) {
  const t=G.tour, route=done?t.route:G.preview, path=tourPath(route);
  // La carte est fixe entre deux appuis. Éviter les centaines de projections
  // et de rectangles QuickJS à chaque image sur le Cortex-A9 du MiSTer.
  if(G.routeImage && G.routeImage.route===route && G.routeImage.done===done) {
    fb.set(G.routeImage.pixels);return;
  }
  drawScene();shade(0,0,W,H,INKB,38);
  panel(11,7,298,186,INKB,48);
  const gold=done && G.score>t.best;
  bigC(done?(gold?'NEW RECORD':'TOUR CLEAR'):'GRAND TOUR',160,14,
    {h:21,t:4,sx:.9,shear:.16,...CHROME});
  tourLine(done?'ROUTE '+(route+1)+' / 8':'<  PREVIEW ROUTE '+(route+1)+' / 8  >',160,40,YEL);
  // A highlighted path shows the three decisions and the final merge.
  const X=[38,97,160,223,282], Y=[83,66,100];
  for(let leg=0;leg<4;leg++) {
    const from=leg?[1,2]:[0], to=leg===3?[0]:[1,2];
    for(const a of from) for(const b of to) {
      const on=(a===0||path[leg]===tourForks[leg-1][a-1]) &&
        (b===0||path[leg+1]===tourForks[leg][b-1]);
      for(let x=X[leg];x<X[leg+1];x+=2) {
        const y=lerp(Y[a],Y[b],(x-X[leg])/(X[leg+1]-X[leg]));
        rect(UX(x),U(Math.round(y)),U(2),U(on?3:1),on?YEL:0xff845566);
      }
    }
  }
  for(let i=0;i<8;i++) {
    const leg=(i+1)>>1, x=X[leg], y=Y[i===0||i===7?0:i%2?1:2];
    const on=path[leg]===i;
    rect(UX(x-4),U(y-3),U(8),U(8),on?YEL:WHITE);
    rect(UX(x-2),U(y-1),U(4),U(4),INKB);
    tourLine(tourNames[i],x,y+(i===0||i===7||i%2?-13:8),on?YEL:WHITE);
  }
  if(done) {
    tourLine('DRIFTS '+(G.stats.drifts||0)+'     SECRET PASSES '+(G.stats.cuts||0),160,119,CYAN);
    tourLine('SCORE  '+G.score+'    TURBOS  '+(G.stats.turbos||0),160,131,YEL);
    tourLine('DUELS WON  '+t.wins+'/5     BONUS  +'+t.bonusTime+' S',160,143);
    tourLine(t.best?'PREVIOUS BEST  '+t.best:'FIRST CLEAR',160,155,CYAN);
    tourLine('CONFIRM TO RETURN',160,174);
  } else {
    tourLine('PICK A LANE AT EACH FORK',160,124);
    tourLine('LEFT  +5 SEC     RIGHT  +50000 PTS',160,137,CYAN);
    tourLine(tourBest(route)?'BEST  '+tourBest(route):'5 DUELS   /   3 BONUS STAGES',160,152,YEL);
    tourLine('ENTER  START       ESC  BACK',160,174,WHITE);
  }
  G.routeImage={route,done,pixels:fb.slice()};
}

// Les repères sont projetés comme les autres objets de la route. Le moteur C
// rend la voiture lui-même, le marqueur séparé fonctionne aussi dans le navigateur.
function tourItems(items) {
  const t=G.tour, r=t.racer;
  if(G.state!=='race' || !r) return;
  if(t.sign) {
    const z=secStart(G.section+1)*SEG;
    for(let i=0;i<2;i++) items.push({tourMark:1,side:i,x:(i?1:-1)*3.25,z,draw:drawItem});
  } else if(!r.done && r.car.z>Pl.pos+CARZ && r.car.z<Pl.pos+155) {
    items.push({tourMark:2,x:r.car.x,z:r.car.z,draw:drawItem});
  }
}
function tourMarker(X,Y,s,it,z) {
  if(it.tourMark===2) {
    const r=G.tour.racer;
    const x=Math.round(160+(X-CX)/K),y=Math.round((Y-1.9*s)/K)-15;
    if(y<18 || y>165 || x<0 || x>320) return;
    const w=4+r.name.length*3;
    rect(UX(x-w),U(y-1),U(w*2),U(10),INKB);
    tourLine(r.name,x,y,r.color);
    for(let j=0;j<4;j++)rect(UX(x-4+j),U(y+9+j),U(8-2*j),U(1),YEL);
    return;
  }
  // Deux grandes flèches sur l'asphalte reprennent la couleur des panneaux.
  if(z>120 || z<CARZ) return;
  const dir=it.side?1:-1, col=it.side===G.tour.side?YEL:it.side?PINK:CYAN;
  const x=Math.round(X), y=Math.round(Y), h=Math.max(2,Math.round(s*.46));
  for(let j=-h;j<=h;j++) {
    const a=x+dir*(h-2*Math.abs(j));
    rect(a-h-1,y+j,2*h+2,1,INKB);
    rect(a-h+1,y+j,2*h-2,1,col);
  }
}
