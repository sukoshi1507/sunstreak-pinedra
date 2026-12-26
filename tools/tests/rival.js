// An imported time with a missing trajectory should recover on an exact tie.
const checkRival=(v,m)=>{if(!v)throw Error(m)};
G.sprintSel=0; G.auto=.8;
function duel(){
  startBonus(4);
  for(let n=0;n<100 && G.state!=='result';n++) natStep(60);
  checkRival(G.state==='result','finish duel');
  return sprintBest(0);
}
const best=duel();
checkRival(readGhost(0,best),'first recording');
localStorage.setItem(ghostKey(0),'{');
checkRival(!readGhost(0,best),'broken recording');
checkRival(duel()===best && G.sprint.frames===best && !G.sprint.record,'tie');
checkRival(readGhost(0,best),'recovered on tie');
startBonus(4);natStep(1000);
const duelState=G.sprint;
checkRival(Math.abs(ghostDistance(duelState)-(Pl.pos-duelState.start))<1,'distance');
for (const offset of [-24,0,24]) {
  Pl.pos=duelState.start+ghostDistance(duelState)+offset;
  draw();
}
checkRival(!G.traffic.length && sprintBest(0)===best,'no traffic or campaign effects');
nat.print('Rival OK', W, H, best);
duel();
checkRival(G.sprint.sectors.length===3 && G.sprint.sectors.every(q=>q.diff===0),'matched splits');
startBonus(4);natStep(740);Pl.v=30;
for(let n=0;n<100 && G.state!=='result';n++) natStep(60);
const run=G.sprint;
checkRival(run.sectors[0].diff>0 && run.sectors.reduce((t,v)=>t+v.diff,0)===run.frames-best,'sector sum');
nat.print('Sector times OK',W,H);
