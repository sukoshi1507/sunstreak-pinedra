// Grand Tour seulement. Piloter au clavier simulé, sans modifier la vitesse
// pendant la charge ou la poussée. Exécution sur profil temporaire.
(() => {
  const native=typeof natTick==='function', step=native?natTick:tick;
  const check=(v,m)=>{if(!v)throw Error(m+' '+JSON.stringify([Pl.v,Pl.x,G.tour?.turbo?.charge,G.tour?.turbo?.burn]))};
  const advance=n=>{while(n-->0)step()};
  function run() {
    startTour();G.tape=false;setState('race');G.t=18;G.banner=0;
    G.traffic.length=0;G.auto=0;
    Pl.v=76;Pl.gear=5;Pl.shift=0;Pl.slope=0;
    keys.u=1;keys.d=keys.r=0;
    spawn(52+CARZ);
    const c=G.traffic[0];Object.assign(c,{lane:0,x:0,v:42,wait:60});
    return G.tour.turbo;
  }
  let b=run();
  advance(29);check(b.charge===29&&!b.ready,'charge');
  pause();advance(60);check(b.charge===29,'pause');
  press.pause=1;step();step();
  check(b.ready===84 && !b.burn,'arm');
  keys.r=1;advance(24);keys.r=0;
  check(b.burn>0 && G.stats.turbos===1,'turbo');
  pause();const hold=b.burn;advance(45);check(b.burn===hold,'pause turbo');
  press.pause=1;step();advance(58);
  check(Pl.v>VMAX && Pl.v<=TURBO_MAX,'vitesse');
  const top=Pl.v;
  advance(b.burn);check(!b.burn && b.lock,'fin');
  advance(50);check(Pl.v<=VMAX && G.stats.turbos===1,'retour');
  b=run();advance(31);keys.d=1;step();check(!b.ready&&!b.burn,'frein');
  b=run();advance(30);keys.r=1;advance(24);keys.r=0;keys.u=0;step();
  check(!b.burn,'lever de pied');
  b=run();advance(30);advance(70);
  check(!b.burn&&!b.ready&&!G.stats.turbos,'contact');
  b=run();advance(15);G.traffic.length=0;step();check(!b.charge,'cible perdue');
  b=run();advance(31);tourRetry();check(!G.tour.turbo.ready,'reprise');
  startRun(0);setState('race');Pl.v=VMAX;advance(30);
  check(!G.tour && Pl.v<=VMAX,'classique');
  keys.u=keys.r=0;toTitle();
  (native?nat.print:console.log)('TURBO_OK',W,Math.round(top*KMH));
})();
