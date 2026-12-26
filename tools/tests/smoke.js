// Short headless test, including the shipped ARM executable under qemu-arm.
nat.exactSizes(1);
natStep(1);
if (G.state !== 'title' || !MENU()[2].includes('JUKEBOX')) throw Error('title');
for (let stage = 0; stage < NST; stage++) {
  startRun(stage);
  natStep(1);
  if (stage === 3 && G.time !== 82) throw Error('Frostbite Pass');
  G.auto = 1;
  natStep(280);
  if (G.state !== 'race' || Pl.v <= 0) throw Error('race ' + stage);
}
startSprint(1);
natStep(280);
Pl.pos = (secStart(G.section + 1) - 8) * SEG;
Pl.v = 70;
natStep(60);
if (G.state !== 'result' || sprintBest(1) !== G.sprint.frames) throw Error('Sprint');
nat.print('OK', W, H, 'eight worlds and Sprint');
for(const mode of [0,1]){
  startBonus(mode);
  const b=G.flight;
  b.frame=450;b.y=136;
  b.orbs=[{x:b.x+9,y:b.y+8,vx:0,vy:1}];
  natStep(2);
  if(b.grazes!==1 || b.score!==150)throw Error('graze');
  natStep(1);
  if(b.score!==150)throw Error('duplicate graze');
  finishBonus();natStep(1);
  arcadeMenu();natStep(1);
}
startBonus(3);setState('race');G.t=2;
const gate=G.challenge.targets[0];
Pl.x=gate.sun.x;natStep(1);
if(!inChallengeGate(gate.sun)||inChallengeGate(gate.blue))throw Error('gate');
nat.print('Bonus HUD OK',W,H);
