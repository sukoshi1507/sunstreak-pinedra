// Fixed 90 seconds of gameplay with all simulation and draw calls, no display.
startRun(7); setState('race'); G.auto = 1;
Pl.pos = (START + 7.30 * 3 * SEC_LEN) * SEG; Pl.v = 60; G.time = 150;
G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos);
for (let i=0;i<6;i++) spawn(60+i*60);
const samples=[];
for (let n=1;n<=5400;n++) {
  const start=nat.now();
  natStep(1);
  samples.push(nat.now()-start);
  if (!(n%600)) {
    const window=samples.slice(-600).sort((a,b)=>a-b);
    nat.print('Cosmic',n,G.state,G.stage,Math.round(Pl.pos),window[300].toFixed(2),window[570].toFixed(2),window[594].toFixed(2),window[599].toFixed(2));
  }
}
if(G.stage!==7 || G.state!=='race') throw Error('driving window incomplete');
