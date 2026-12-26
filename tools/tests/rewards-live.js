let testMode=0;
function playTrial(){
  const m=testMode++;
  startBonus(m);
  if(m<2){
    const b=G.flight;b.frame=450;b.y=136;
    b.orbs=[{x:b.x+9,y:b.y+8,vx:0,vy:1}];
  }else{
    setState('race');G.auto=1;Pl.v=65;
  }
  setTimeout(()=>{
    const b=G.challenge||G.flight;
    if(m<2 && !b.grazes) throw Error('graze');
    if(m>=2 && b.hits===0) throw Error('target');
    nat.print('BONUS',m,b.grazes||b.hits,b.score);
    b.score=medalGoals[m][m%3];
    finishBonus();
    setTimeout(()=>{
      if(medalRank(m,arcadeBest(m))!==1+m%3)throw Error('medal');
      const saved = JSON.parse(localStorage.getItem('sunstreak'));
      if (store.warning || saved?.arcade?.[m] !== b.score) throw Error('record not persisted');
      nat.print('SAVED',m,b.score);
      arcadeMenu();G.arcade=m;
      setTimeout(()=>{if(m<3)playTrial();else nat.print('END_BENCH');},700);
    },700);
  },m<2?2100:6000);
}
playTrial();
