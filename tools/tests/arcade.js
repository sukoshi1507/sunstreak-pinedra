// Run with SUNSTREAK_TEST and a scratch SUNSTREAK_SAVE. No real player data.
const verify = (v, message) => { if (!v) throw Error(message); };
const tap = bits => { natPad(bits,0,0); natStep(1); natPad(0,0,0); natStep(1); };
const before = JSON.stringify([store.d.reached,store.d.scores]);
toTitle(); tap(256);
verify(G.menu === 6,'bonus from title');
for (const mode of [0,1,2,3,4]) {
  verify((G.arcade || 0) === mode, 'carousel');
  if (mode<4) {
    for (let j=0;j<3;j++) {
      const threshold=medalGoals[mode][j];
      verify(medalRank(mode,threshold-1)===j && medalRank(mode,threshold)===j+1,"medal thresholds");
    }
  }
  tap(1);
  if (mode>=2) G.auto=1;
  natStep(300);
  const elapsed = () => G.flight?.frame ?? G.sprint.frames;
  tap(128); const t=elapsed(); natStep(25);
  verify(G.state === 'pause' && elapsed() === t,'pause '+mode);
  tap(128);
  for (let i=0;i<110 && !['result','bonusResult'].includes(G.state);i++) natStep(60);
  verify(['result','bonusResult'].includes(G.state),'finish '+mode);
  if (mode<4) {
    const b=G.challenge || G.flight;
    if (mode===2) verify(b.drafts>0 && b.score===1000*b.hits+250*(b.close+b.drafts)+(b.bonus||0),'draft bonus');
    verify(b.score>0 && arcadeBest(mode)===b.score,'record '+mode);
    nat.print('Arcade',mode,b.score);
    tap(64);
  } else {
    verify(G.sprint.rival && readGhost(G.stage,sprintBest(G.stage)),'rival save');
    tap(1); verify(G.sprint.rival && G.sprint.ghost,'rematch');
    natStep(660); tap(128);tap(512);tap(512);tap(1);
  }
  verify(G.state==='title' && G.menu===6,'exit '+mode);
  tap(2048);
}
verify(before===JSON.stringify([store.d.reached,store.d.scores]),'campaign');
nat.print('Arcade OK',W,H);
