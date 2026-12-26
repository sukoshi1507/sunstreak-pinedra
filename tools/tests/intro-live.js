// Two campaign starts, with actual audio and engine callbacks. Only count
// rendered pictures during the four seconds before the green light.
let take=0, draws=0, begin=0, recording=false, pos0, time0;
const originalDraw=draw;
draw=()=>{
  originalDraw();
  if(!recording) return;
  if(G.state==='ready') {
    if(G.time!==time0 || Pl.pos!==pos0) throw Error('early start');
    draws++;
  } else {
    if(G.state!=='race' || !G.tapeClicked || !G.tapeVoice) throw Error('start');
    const ms=nat.now()-begin;
    nat.print('TAPE',take,draws,ms.toFixed(1),(1000*draws/ms).toFixed(2),G.state);
    recording=false;
    setTimeout(()=>{if(take===2)nat.print('END_BENCH');else launch();},2000);
  }
};
function launch(){
  take++; draws=0; startRun(0,true); G.auto=1;
  pos0=Pl.pos; time0=G.time; begin=nat.now(); recording=true;
}
setTimeout(launch,1000);
