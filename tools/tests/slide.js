(()=>{
 const native=typeof natTick==='function', step=native?natTick:tick;
 const check=(v,m)=>{if(!v)throw Error(m)};
 function run(){
   startTour();G.tape=false;setState('race');G.t=12;G.auto=G.banner=0;
   G.traffic.length=0;Pl.v=68;Pl.gear=5;Pl.shift=0;Pl.x=Pl.st=0;
   keys.d=keys.r=keys.u=keys.l=0;
   return G.tour.slide;
 }
 const adv=n=>{while(n-->0)step()};
 let s=run();keys.d=keys.r=1;adv(18);
 check(s.charge===18,'drift');const speed=Pl.v;
 keys.u=1;keys.d=keys.r=0;adv(6);
 check(G.stats.drifts===1&&s.kick===43&&Pl.v>speed,'exit');
 press.pause=1;step();adv(30);check(s.kick===43,'pause');
 press.pause=1;step();keys.d=1;step();check(!s.kick,'brake');
 s=run();keys.d=keys.r=1;adv(8);keys.d=keys.r=0;keys.u=1;adv(10);check(!s.kick&&!G.stats.drifts,'early');
 for(const x of [-5,0,5]){
   s=run();G.section=1;Pl.pos=G.tour.climate.start+6199.5-CARZ;Pl.x=x;
   keys.u=1;const pos=Pl.pos;step();adv(3);
   check((x<0)===(Pl.pos-pos>420)&& (G.stats.cuts||0)===(x<0?1:0),'pass');
   check(G.section===1,'section');tourRetry();check(!G.stats.cuts&&!G.tour.slide.used,'retry');
 }
 keys.u=0;toTitle();(native?nat.print:console.log)('SLIDE_OK',W,H);
})();
