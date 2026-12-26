const hop = st => { nat.print('stage', st + 1); startRun(st); setState('race'); G.auto = 1; Pl.pos = (START + (st + .3) * 3 * SEC_LEN) * SEG; Pl.v = 60; G.time = 60; G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos); for (let i = 0; i < 6; i++) spawn(60 + i * 60); if (st < 7) setTimeout(() => hop(st + 2), 7000); };
hop(1);
