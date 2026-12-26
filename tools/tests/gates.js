const hop = st => {
  nat.print('stage', st + 1);
  startRun(st); setState('race'); G.auto = 1;
  Pl.pos = (START + (st + 1) * 3 * SEC_LEN - 95) * SEG; Pl.v = 60; G.time = 60;
  G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos);
  for (let i = 0; i < 6; i++) spawn(60 + i * 60);
  if (st < 6) setTimeout(() => hop(st + 1), 8500);
  else setTimeout(() => nat.print('END_BENCH'), 8500);
};
hop(0);
