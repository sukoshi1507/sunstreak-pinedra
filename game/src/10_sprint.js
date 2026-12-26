// One standing-start sector per world. No traffic, campaign unlocks or time limit.
const sprintTime = frames => (frames / 60).toFixed(2) + ' S';
const sprintBest = st => store.d.sprints?.[st] || 0;
function startSprint(st) {
  startRun(st);
  G.sprint = { frames: 0, best: sprintBest(st), start: Pl.pos };
  if (typeof beginGhost === 'function') beginGhost(G.sprint, st);
  G.traffic.length = 0;
}
function finishSprint() {
  const s = G.sprint;
  if (s.rival) rivalSector(s, true);
  s.record = !s.best || s.frames < s.best;
  if (s.record) {
    store.d.sprints ??= {};
    store.d.sprints[G.stage] = s.frames;
    store.save();
  }
  // An equal run can restore the trajectory of an older time-only record.
  if (s.path && (s.record || (!s.ghost && s.frames === s.best))) saveGhost(s, G.stage);
  setState('result');
  audio.engine(0);
  audio.sfx(s.record ? 'coin' : 'check');
}
function sprintHud() {
  const s = G.sprint;
  text(s.rival ? 'RIVAL' : 'SPRINT', 8, 5, YEL, { ...OL, a: 'l' });
  text(sprintTime(s.frames), 8, 15, WHITE, { ...OL, a: 'l' });
  text('BEST', 312, 5, CYAN, { ...OL, a: 'r', align: 1 });
  text(s.best ? sprintTime(s.best) : '--.-- S', 312, 15, WHITE, { ...OL, a: 'r', align: 1 });
  if (s.delta != null && s.frames > 60) {
    const sign = s.delta > 0 ? '+' : s.delta < 0 ? '-' : '';
    text(sign + (Math.abs(s.delta) / 100).toFixed(2) + ' S', 312, 26,
      s.delta > 0 ? PINK : CYAN, { ...OL, a: 'r', align: 1 });
  }
  const finish = secStart(G.section + 1) * SEG - CARZ;
  const fraction = clamp((Pl.pos - s.start) / (finish - s.start), 0, 1);
  text(Math.ceil(finish - Pl.pos) + ' M', 160, 5, WHITE, { ...OL, align: .5 });
  if (s.rival) {
    // Separate lanes stay readable when the two cars run side by side.
    const lane = (y, progress, col) => {
      const w = Math.round(100 * clamp(progress, 0, 1));
      rect(UX(108), U(y), U(104), U(5), INKB);
      rect(UX(110), U(y+2), U(w), U(1), col);
      rect(UX(109+w), U(y+1), U(2), U(3), col);
    };
    lane(15, fraction, YEL);
    for (const x of [143,177]) rect(UX(x), U(13), U(1), U(2), WHITE);
    if (s.frames < s.sectorUntil) {
      const i = s.sectors.length - 1;
      rivalSectorText(s.sectors[i], i, 160, 41);
    }
    if (s.ghost) {
      const rival = ghostDistance(s), gap = Math.round(Pl.pos - s.start - rival);
      lane(20, rival / (finish - s.start), CYAN);
      if (G.state === 'race' && G.t >= 1) {
        const label = s.frames >= s.best ? 'RIVAL FINISHED' :
          gap === 0 ? 'EVEN' : Math.abs(gap) + (gap > 0 ? ' M AHEAD' : ' M BEHIND');
        text(label, 160, 28, gap > 0 ? YEL : CYAN, { ...OL, align: .5 });
      }
    } else {
      text(s.best ? 'TIME ONLY' : 'SET A TIME', 160, 22, CYAN, { ...OL, align: .5 });
    }
    return;
  }
  rect(UX(108), U(16), U(104), U(6), INKB);
  rect(UX(110), U(18), U(100 * fraction), U(2), YEL);
}
function sprintResult() {
  drawScene();
  shade(0, 0, W, H, INKB, 32);
  panel(42, 26, 236, 148, INKB, 54);
  const s = G.sprint, line = (txt, y, col) => text(txt, 160, y, col, { ...OL, align: .5 });
  line(STAGES[G.stage].name, 36, CYAN);
  bigC(s.record ? 'NEW BEST' : 'FINISH', 160, 52, { h: 22, t: 4, sx: .85, shear: .16, ...CHROME });
  line(sprintTime(s.frames), 84, YEL);
  line(s.best ? 'PREVIOUS BEST  ' + sprintTime(s.best) : 'FIRST RUN', 98, WHITE);
  line(Math.round(G.stats.top) + ' KM/H    CRASHES ' + G.stats.crash, 114, CYAN);
  line('<  ' + STAGES[G.sel].name + '  >', 138, YEL);
  line('ENTER  RACE     ESC  MENU', 155, WHITE);
}
