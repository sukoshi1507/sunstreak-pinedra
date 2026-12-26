// node tools/page.mjs @tools/tests/hydro.js
const check = (v, label) => { if (!v) throw Error(label); };
const run = (b, mode) => {
  for (let t=1;t<=1800;t++) {
    const target = mode==='crash' ? b.hazards.find(h=>h.at>b.frame) : b.course[b.next];
    const d = (target ? target.x : b.x) - b.x;
    const c = mode==='stick' ? {ax:clamp(d/24,-1,1)} : mode==='idle' ? {} : {l:d< -5,r:d>5};
    const done = hydroTick(b,c);
    if (t%65===0) {
      hydroDraw(b);
      check(b.frame===t && b.score===b.gates*1000,'display advanced the clock or score');
      check(fb.every(px=>(px>>>24)===255),'unpainted pixel');
    }
    check(b.hits+b.lives===3,'life count');
    if (done) {
      check(t===1800 || !b.lives,'premature finish');
      check(hydroTick(b,{}) && b.frame===t,'finish must be stable');
      return b;
    }
  }
  throw Error('overtime');
};
for(const hd of [0,1]) {
  setMode(hd);
  G.tour={next:5}; G.score=790; G.time=33;
  tourBonus(2);
  const i=G.interlude;
  check(!i.done && !i.skip && i.mode===2,'briefing');
  hydroBrief(i);
  interludeTick({r:true}); check(i.skip,'skip selection');
  interludeTick({l:true}); interludeTick({ok:true});
  check(G.state==='flight' && G.flight===i.flight,'start');
  const b=run(i.flight,'pad');
  check(b.gates===12 && b.frame===1800 && !b.hits,'perfect digital slalom');
  check(G.score===790 && G.time===33,'tour clock and score frozen');
  tourBonusFinish(); tourBonusFinish();
  check(i.done && i.seconds===6 && G.score===12790 && G.time===39,'single payout');
  hydroBrief(i);
  const analog=run(hydroCreate(),'stick');
  check(analog.gates===12 && analog.lives===3,'analog slalom');
  const loss=run(hydroCreate(),'crash');
  check(loss.hits===3 && loss.frame<1800,'three strikes');
  const idle=run(hydroCreate(),'idle');
  check(idle.gates<12 && idle.hits>0,'missed gates and collision');
}
return 'Hydro Rush OK 320x200 + 640x360';
