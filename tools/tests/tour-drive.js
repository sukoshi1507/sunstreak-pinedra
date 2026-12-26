// Parcours continu, sans déplacer la voiture ni ajuster le chrono.
// Le pilote automatique choisit sa file. Les trois bonus se jouent jusqu'au bout.
(() => {
  const native=typeof natTick==='function', step=native?natTick:tick;
  const log=native?nat.print:console.log;
  toTitle(); startTour();G.auto=1;
  let legs=0,flights=0,duels=0,was=-1,seen=false;
  for(let n=0;n<96000;n++) {
    if(G.state==='interlude') {
      if(!G.interlude.done) flights++;
      press.ok=1;
    }
    step();
    if(G.state==='over')throw Error('timeout '+G.stage);
    if(G.state==='tourFinish')break;
    if(G.state==='race'){
      const t=G.tour;
      if(was!==t.leg){
        was=t.leg;legs++;seen=false;log('LEG',legs,G.stage+1,Math.floor(G.time));
      }
      if(!seen && t.racer.done){seen=true;duels++;}
    }
    if(n%180===0)draw();
  }
  draw();
  if(G.state!=='tourFinish' || legs!==5 || flights!==3 || duels!==5 ||
    tourBest(G.tour.route)!==G.score)throw Error('missing finish '+G.state);
  log('TOUR_DRIVE_OK',W,legs,flights,duels,G.tour.wins,G.tour.route+1,G.score);
})();
