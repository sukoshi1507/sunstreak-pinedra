const check=(v,m)=>{if(!v)throw Error(m)};
toTitle();G.menu=0;G.sel=0;press.ok=1;natStep(1);
check(G.tape && G.state==='ready','campaign');
const start=Pl.pos, time=G.time, samples=[];
for(let i=1;i<=242 && G.state==='ready';i++) {
  if(i===18 || i===82) {
    pause(); const t=G.backT; natStep(48); press.pause=1;natStep(1);
    check(G.t===t && G.tapeClicked===(i===82),'pause');
  }
  check(Pl.pos===start && G.time===time,'movement');
  const begin=nat.now();natStep(1);samples.push(nat.now()-begin);
  if(i===180)check(!G.tape && !tapeFrame,'HUD');
}
check(G.state==='race' && G.time===time,'go');
startRun(0,true);natStep(10);press.ok=1;natStep(1);
check(!G.tape && G.tapeClicked,'skip');
startRun(0,true);natStep(10);pause();G.menu=2;press.ok=1;natStep(1);
check(G.state==='title' && !G.tape,'cancel');
startSprint(0);check(!G.tape,'sprint');
samples.sort((a,b)=>a-b);
nat.print('Intro OK',W,H,samples[120],samples[228],samples.at(-1));
