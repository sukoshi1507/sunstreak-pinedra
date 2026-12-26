// Temporary profile only. The first truck starts straight ahead. Let the bot
// pull out once the draft meter fills, then challenge a constant-speed ghost.
startBonus(2); setState('race'); Pl.v=63;
keys.u=1;
setTimeout(()=>{
  const truck=G.challenge.targets[0];
  nat.print('CHARGE',truck.draft,Pl.x);
  keys.u=0; G.auto=1;
},1900);
setTimeout(()=>{
  const b=G.challenge;
  nat.print('CONVOY',b.hits,b.drafts,b.score);
  if (!b.drafts || b.score<1250) throw Error('draft pass');
  finishBonus();
  setTimeout(()=>{
    G.sprintSel=0;
    const frames=4344, path=[];
    for(let n=0;n<=frames;n+=ghostStep) path.push([n*100,0,0,0]);
    store.d.sprints={0:frames};
    store.save();
    store.queueReplay(ghostKey(0),JSON.stringify({frames,path}));
    startBonus(4);G.auto=1;
    if(!G.sprint.ghost || store.warning) throw Error('ghost load');
    setTimeout(()=>{
      const s=G.sprint;
      nat.print('DUEL',s.frames,s.sectors.length,s.sectors[0]?.diff);
      if (s.sectors.length!==1 || s.sectors[0].diff!==s.sectors[0].elapsed-Math.round(s.sectorLength/100))
        throw Error('first sector');
      nat.print('END_BENCH');
    },28000);
  },1200);
},5300);
