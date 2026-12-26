// Exécution sur profil temporaire uniquement. Le script raccourcit les lignes
// droites, sans appeler les fonctions de score ou de changement de monde.
const verify=(ok,where)=>{if(!ok)throw Error(where+' '+G.state)};
function warp(left,x){
  G.traffic=[];G.actors=[];G.section=G.stage*3+2;
  Pl.pos=secStart(G.section+1)*SEG-CARZ-left;
  Pl.x=x; Pl.v=72;Pl.crash=Pl.spin=0;
  G.evI=T.ev.findIndex(e=>e.seg*SEG>Pl.pos);
}
toTitle();G.menu=7;press.ok=1;
setTimeout(()=>{verify(G.state==='routeMap','map');press.ok=1;G.auto=1},1000);
setTimeout(()=>{
  verify(G.tour && G.state==='race','tour');
  Pl.pos=G.tour.racer.start-CARZ-5;Pl.v=70;
},6500);
setTimeout(()=>{
  verify(G.tour.racer.frames>0,'duel');
  nat.print('TOUR_DUEL',G.tour.racer.name,G.tour.racer.frames);
  warp(350,-3);
},12500);
setTimeout(()=>warp(1,-3),15100);
setTimeout(()=>{
  verify(G.stage===1 && G.tour.leg===1,'left');
  warp(280,3);
},17500);
setTimeout(()=>warp(1,3),19300);
setTimeout(()=>{
  verify(G.state==='interlude' && G.tour.next===4,'right');
  nat.print('TOUR_FORK',G.tour.route,G.tour.next);
  press.ok=1;
},20300);
setTimeout(()=>{
  verify(G.state==='flight','flight');G.flight.frame=2278;
},25500);
setTimeout(()=>{
  verify(G.state==='interlude' && G.interlude.done,'return');press.ok=1;
},27000);
setTimeout(()=>{
  verify(G.stage===4 && G.state==='race' && !G.flight,'neon');
  nat.print('TOUR_RESUME',G.stage,G.tour.leg,G.tour.bonusTime);
  nat.print('END_BENCH');
},30600);
