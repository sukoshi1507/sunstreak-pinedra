// The same game in the browser (tools/compare.sh) and in the MiSTer program: SHOT(name) keeps the picture, TICK(n) plays n steps.
const run = (st, n, at) => { startRun(st); G.auto = 1; for (let i = 1; i <= n; i++) { TICK(1); if (at.includes(i)) SHOT(`stage${st + 1}-${i}`); } };
TICK(20); SHOT('title'); TICK(300); SHOT('title2'); G.page = 1; TICK(1); SHOT('scores'); G.page = 0;
for (let st = 0; st < 8; st++) run(st, 780, [90, 330, 430, 600, 780]);
crash(); TICK(12); SHOT('crash1'); TICK(40); SHOT('crash2'); TICK(60); SHOT('crash3'); pause(); TICK(1); SHOT('pause'); press.ok = 1; TICK(1);
for (const f of [.35, .6, .9]) for (let st = 0; st < 8; st++) { startRun(st); G.auto = 1; TICK(245); Pl.pos = (START + (st + f) * 3 * SEC_LEN) * SEG; Pl.v = 70; G.traffic = []; G.actors = []; G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos); for (let i = 0; i < 6; i++) spawn(30 + i * 40); TICK(120); SHOT(`late${st + 1}-${f}`); }
G.time = .01; TICK(30); SHOT('over'); TICK(180); SHOT('continue'); G.score = 9e6; finishRun(); TICK(20); SHOT('entry');
startRun(7); G.auto = 1; TICK(245); Pl.pos = (START + 24 * SEC_LEN - 90) * SEG; TICK(200); SHOT('goal1'); TICK(400); SHOT('goal2');
