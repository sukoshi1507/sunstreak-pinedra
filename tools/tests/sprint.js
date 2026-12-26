// Run through tools/test-update.sh with its temporary 0.1.0 save.
const checkSprint = (ok, message) => { if (!ok) throw Error(message); };
const tapSprint = b => { natPad(b, 0, 0); natStep(2); natPad(0, 0, 0); natStep(2); };
checkSprint(store.d.reached === 4 && store.d.scores[0][0] === "ACE" && store.d.mus === 6, "0.1.0 save");
startRun(3); checkSprint(G.time === 82, "continue Frostbite Pass"); toTitle();
const campaignBefore = JSON.stringify([store.d.reached, store.d.scores]);
store.d.sprints = {};
checkSprint(TIME.slice(9, 12).join(',') === '78,78,80', 'Frostbite Pass times');
const mesa = compile(SONGS.s1);
checkSprint((mesa.len - mesa.loop) * 15 / mesa.bpm === 165, 'Mesa Runner duration');
natStep(30);
tapSprint(512);
checkSprint(G.menu === 1 && MENU()[1].includes('SPRINT'), 'Sprint title option');
for (let stage = 0; stage < NST; stage++) {
  if (stage) tapSprint(2048);
  tapSprint(1);
  checkSprint(G.sprint && G.stage === stage && G.state === 'ready', 'enter sprint ' + stage);
  G.auto = .8;
  natStep(300);
  tapSprint(128);
  const frames = G.sprint.frames;
  natStep(30);
  checkSprint(G.state === 'pause' && G.sprint.frames === frames, 'paused time');
  tapSprint(128);
  for (let i = 0; i < 100 && G.state !== 'result'; i++) natStep(60);
  checkSprint(G.state === 'result' && G.sprint.frames === sprintBest(stage) && !G.traffic.length, 'finish ' + stage);
  nat.print(STAGES[stage].name, sprintTime(G.sprint.frames));
}
tapSprint(1);
checkSprint(G.state === 'ready' && G.sprint.best === sprintBest(7), 'retry');
natStep(300);
G.sprint.frames += sprintBest(7);
for (let i = 0; i < 100 && G.state !== 'result'; i++) natStep(60);
checkSprint(G.state === 'result' && !G.sprint.record && sprintBest(7) === G.sprint.best, 'retain best');
tapSprint(64);
checkSprint(!G.sprint && G.state === 'title' && JSON.stringify([store.d.reached, store.d.scores]) === campaignBefore, 'preserve campaign');
nat.print('Sprint OK', W, H);
