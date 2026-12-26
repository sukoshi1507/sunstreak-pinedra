// Grand Tour, départ contrôlé puis un front météo par monde.
let measure = false, draws = 0, begin = 0;
const originalDraw = draw;
draw = () => { originalDraw(); if (measure) ++draws; };
function visit(st) {
  nat.print('stage', st + 1);
  resetRun(st,0);setState('race');G.t=40;G.time=154;G.tour.leg=0;tourBeginLeg();G.banner=0;
  Pl.v=72;Pl.pos=G.tour.climate.start+tourClimates[st][7]*3*SEC_LEN*SEG-CARZ;
  G.evI=T.ev.findIndex(e=>e.seg*SEG>Pl.pos);
  G.auto=1;keys.u=keys.r=0;
  nat.print('TOUR_WEATHER',st+1,G.tour.climate.kind);
  for (let i = 0; i < 6; i++) spawn(60 + i * 60);
  setTimeout(() => {
    draws = 0; begin = nat.now(); measure = true;
    setTimeout(() => {
      const ms = nat.now() - begin;
      measure = false;
      nat.print('DRIVE', st + 1, draws, ms.toFixed(2), (1000 * draws / ms).toFixed(2), G.state, G.stage + 1);
      if (st < 7) visit(st + 1);
      else nat.print('END_BENCH');
    }, 3500);
  }, 1000);
}
startTour();G.tape=false;setState('race');G.t=18;G.banner=0;
G.traffic.length=0;G.auto=0;
Pl.v=76;Pl.gear=5;Pl.shift=0;Pl.slope=0;
keys.u=1;keys.d=keys.r=0;
spawn(52+CARZ);Object.assign(G.traffic[0],{lane:0,x:0,v:42,wait:60});
setTimeout(()=>{keys.r=1},520);
setTimeout(()=>{keys.r=0},900);
setTimeout(()=>{
  nat.print('TOUR_TURBO',G.stats.turbos,Math.round(Pl.v*KMH));
  visit(0);
},1600);
