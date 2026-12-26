// Stable driving windows, including all traffic, weather, music and steering.
// Count only new draws, omitting 2 seconds of artificial setup after the warp.
// The native 2 s reports remain enabled throughout, including the setup.
let measure = false, draws = 0, begin = 0;
const originalDraw = draw;
draw = () => { originalDraw(); if (measure) ++draws; };
function visit(st) {
  nat.print('stage', st + 1);
  startRun(st); setState('race'); G.auto = 1;
  Pl.pos = (START + (st + .3) * 3 * SEC_LEN) * SEG; Pl.v = 60; G.time = 150;
  G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos);
  for (let i = 0; i < 6; i++) spawn(60 + i * 60);
  setTimeout(() => {
    draws = 0; begin = nat.now(); measure = true;
    setTimeout(() => {
      const ms = nat.now() - begin;
      measure = false;
      nat.print('DRIVE', st + 1, draws, ms.toFixed(2), (1000 * draws / ms).toFixed(2), G.state, G.stage + 1);
      if (st < 7) visit(st + 1);
      else nat.print('END_BENCH');
    }, 50000);
  }, 2000);
}
visit(7);
