const assert = (ok, message) => { if (!ok) throw Error(message); };
const runs = [], campaign = JSON.stringify([store.d.reached, store.d.scores]);
store.d.sprints = {};
toTitle(); G.t = 2; press.d = 1; tick(); draw();
const files = { 'menu.png': DEV.url(2) };
for (let st = 0; st < NST; st++) {
  if (st) { press.r = 1; tick(); }
  press.ok = 1; tick(); G.auto = .8;
  assert(G.sprint && G.stage === st, 'stage select ' + st);
  for (let i = 0; i < 7200 && G.state !== 'result'; i++) {
    tick(); V.camX = Pl.x * .86;
    if (i === 900) {
      draw(); if (!st) files['race.png'] = DEV.url(2);
      const n = G.sprint.frames; pause(); tick(); assert(n === G.sprint.frames, 'paused');
      press.esc = 1; tick();
    }
  }
  draw();
  assert(G.state === 'result' && G.sprint.frames === sprintBest(st) && !G.traffic.length, 'finish ' + st);
  runs.push(sprintTime(G.sprint.frames));
}
files['result.png'] = DEV.url(2);
press.esc = 1; tick();
assert(!G.sprint && G.state === 'title' && JSON.stringify([store.d.reached, store.d.scores]) === campaign, 'campaign');
console.log(runs.join(' / '));
return {files};
