// Use a disposable profile. Traverse the entire route tree with controlled splits.
(() => {
  const native=typeof natTick==='function', step=native?natTick:tick;
  const check=(v,m)=>{if(!v)throw Error(m+' '+[G.state,G.stage,G.section,G.tour?.leg])};
  const tap=k=>{press[k]=1;step()};
  const shot=id=>{draw();if(!native && typeof files!=='undefined') files[id+'.png']=DEV.url(HD?1:2)};
  const original=JSON.stringify([store.d.reached,store.d.scores,store.d.sprints,store.d.arcade]);
  toTitle();G.t=2;tap('u');tap('u');check(G.menu===7,'menu');shot('title');
  tap('ok');tap('r');tap('r');tap('r');shot('map');
  tap('esc');check(G.state==='title','back');
  for(let n=0;n<8;n++){
    tap('ok');check(G.state==='routeMap','map');
    tap('ok');check(G.tape && G.tour,'cassette');
    tap('ok');for(let i=0;i<245;i++) step();
    for(let leg=0;leg<5;leg++){
      const path=tourPath(n), s=path[leg];
      check(G.stage===s && G.tour.leg===leg && G.state==='race','route');
      Pl.pos=G.tour.racer.start-CARZ;Pl.v=70;step();shot('racer'+s);
      check(G.actors.includes(G.tour.racer.car),'rival');
      Pl.pos=G.tour.racer.finish-CARZ;step();check(G.tour.wins===leg+1,'win');
      if(!n && !leg){
        G.time=.001;step();check(G.state==='over','over');
        G.t=3;tap('ok');check(G.tour.wins===0 && G.tour.leg===0,'retry');
        setState('race');Pl.pos=G.tour.racer.finish-CARZ;step();
      }
      G.section=3*s+2;
      const end=secStart(G.section+1)*SEG-CARZ;
      G.traffic=[];G.actors=[];Pl.pos=end-420;Pl.v=70;
      Pl.x=path[leg+1]%2?-3:3;G.t=60;G.banner=0;G.flash=0;
      step();if(leg<3)shot('fork'+leg);
      Pl.pos=end-.05;Pl.v=70;step();
      if(leg>=1 && leg<=3) {
        check(G.state==='interlude','bonus');
        shot('offer'+leg);
        const t=G.time;
        if(n===0){
          tap('ok');check(G.state==='flight','fly');
          if(leg===1 || leg===2){
            tap('pause');G.menu=2;tap('ok');
            check(Math.abs(G.time-t-TIME[3*path[leg+1]])<.01,'pass');
          }else{
            G.flight.score=8000;
            for(let f=0;f<2400 && G.state==='flight';f++)step();
            check(G.interlude.done && G.time>=t+2,'pay');shot('pay');tap('ok');
          }
        }else tap('esc');
      }
    }
    check(G.state==='tourFinish' && G.tour.route===n && tourBest(n)===G.score,'record');
    shot('finish');G.t=1;tap('ok');check(!G.tour && G.menu===7,'exit');
  }
  check(original===JSON.stringify([store.d.reached,store.d.scores,store.d.sprints,store.d.arcade]),'other records');
  check(Object.keys(JSON.parse(localStorage.getItem('sunstreak')).tourRecords).length===8,'saved');
  (native?nat.print:console.log)('TOUR_OK',W,H);
})();
