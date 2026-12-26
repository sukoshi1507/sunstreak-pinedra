// Use an empty, disposable profile. Run under page.mjs or SUNSTREAK_TEST.
(() => {
  const native = typeof natTick === 'function';
  const step = native ? natTick : tick;
  const log = native ? nat.print : console.log;
  function check(ok, msg) { if (!ok) throw Error(msg+' '+[G.state,G.stage,G.section,G.time]); }
  check(store.d.reached===0, 'fresh profile required');
  audio.voice=()=>{};
  startRun(0,true);
  G.auto=1;
  let section=0;
  for(let f=0; f<120000 && (G.state==='ready'||G.state==='race'); f++) {
    step();
    if(f%240===0) draw();
    if(G.section!==section) {
      check(G.section===++section && store.d.reached===Math.floor(section/3),'unlock');
      if(section%3===0) log('WORLD',G.stage+1,Math.floor(G.time));
    }
  }
  check(G.state==='goal' && section===23 && G.left>=0,'finish');
  log('GOAL', G.left,G.stats.crash);
  for(const state of ['goal','credits']){
    draw();
    for(let i=0;i<600 && G.state===state;i++){ press.ok=1; step(); }
  }
  check(G.state==='entry','initials');
  const score=G.score;
  for(let i=0;i<3;i++){press.ok=1;step();}
  const saved=loadProfile(JSON.stringify(store.d));
  check(G.state==='title' && !store.warning && saved.reached===7 &&
    saved.scores.some(r=>r[1]===score && r[2]===9),'ALL CLEAR');
  startRun(3);
  check(G.time===82 && TIME.slice(9,12).join()==='78,78,80','world 4');
  G.auto=1;
  for(let i=0;i<16000 && G.stage===3;i++) step();
  check(G.stage===4 && G.state==='race','restart');
  log('CAMPAIGN_OK',score,Math.floor(G.time-TIME[12]));
})();
