// The arcade keeps its own records, separate from the campaign scoreboard.
const arcadeNames = ['SUNSET RAID', 'NEON RAID', 'CONVOY EXPRESS', 'SUN CHASER', 'RIVAL'];
const arcadeTips = ['GRAZE SHOTS FOR POINTS   /   AUTO FIRE', 'BREAK THE BOSS   /   AUTO FIRE',
  'PASS THE TRUCKS BEFORE THE TUNNEL', 'PICK A GATE AND BUILD YOUR COMBO',
  'SET A TIME THEN BEAT YOUR GHOST'];
function arcadeBest(i) {
  const v = store.d.arcade?.[i];
  return Number.isSafeInteger(v) && v > 0 ? v : 0;
}
// Derive medals from scores so old records count and SD/HD share the same progress.
const medalGoals = [[10000, 22000, 38000], [10000, 20000, 33000],
  [8000, 12500, 15000], [2000, 4200, 6800]];
function medalRank(i, score) {
  const goals = medalGoals[i];
  return score >= goals[2] ? 3 : score >= goals[1] ? 2 : score >= goals[0] ? 1 : 0;
}
function medalLine(i, score, y, menu = false) {
  const rank = medalRank(i, score);
  const names = ['', 'BRONZE', 'SILVER', 'GOLD'];
  const colors = [WHITE, 0xff72aaff, 0xfff8e6d6, YEL];
  const target = rank === 3 ? 'TOP MEDAL' : menu ?
    names[rank + 1] + ' ' + medalGoals[i][rank] : (medalGoals[i][rank] - score) + ' TO ' + names[rank + 1];
  const label = (rank ? names[rank] + '   ' : '') +
    (menu ? 'BEST ' + pad(score, 5) + '   ' : '') + target;
  // HD bitmap glyphs scale by 2, UI geometry by 1.8.
  const x = UX(168) - Math.floor(textW(label) * (HD ? 1 : .5));
  const box = (dx, dy, w, h, c) => rect(x + U(dx), U(y + dy), U(w), U(h), c);
  box(-14,-1,9,10,INKB);
  box(-13,0,3,4,CYAN); box(-9,0,3,4,PINK);
  const metal = rank ? colors[rank] : 0xff705044;
  box(-12,3,5,5,metal); box(-13,4,7,3,metal);
  box(-11,4,3,1,rank ? WHITE : INKB);
  if (!rank) box(-11,5,3,2,INKB);
  text(label, 168, y, colors[rank], { ...OL, align:.5 });
}
function arcadeMenu() {
  toTitle(); G.menu = 6;
}
function chooseArcade(d) {
  G.arcade = ((G.arcade || 0) + arcadeNames.length + d) % arcadeNames.length;
  audio.sfx('move');
}
function startBonus(i) {
  G.arcade = i;
  if (i === 4) {
    G.sel = G.sprintSel || 0;
    startSprint(G.sel);
    G.sprint.rival = true;
    G.sprint.sectors = [];
    G.sprint.sectorLength = (secStart(G.section + 1) * SEG - CARZ - G.sprint.start) * 100 / 3;
    return;
  }
  if (i >= 2) return startChallenge(i);
  G.demo = 0; G.sprint = null; G.challenge = null;
  G.flight = bonusCreate(i);
  setState('flight');
  audio.engine(0); audio.engine(0); audio.fade(1);
  audio.song(i ? 4 : 7); audio.sfx('coin');
}
function finishBonus() {
  const b = G.challenge || G.flight;
  const i = b.mode ?? b.variant;
  b.best = arcadeBest(i);
  b.record = b.score > b.best;
  if (b.record) {
    if (!store.d.arcade || typeof store.d.arcade !== 'object' || Array.isArray(store.d.arcade)) store.d.arcade = {};
    store.d.arcade[i] = b.score;
    store.save();
  }
  setState('bonusResult');
  audio.engine(0); audio.engine(0); audio.sfx(b.record ? 'coin' : 'check');
}
function flightResult() {
  const b = G.flight;
  bonusDraw(b);
  shade(0, 0, W, H, INKB, 36);
  panel(36, 22, 248, 156, INKB, 54);
  const line = (s, y, col) => text(s, 160, y, col, { ...OL, align: .5 });
  line(arcadeNames[b.variant], 30, CYAN);
  bigC(b.bossDown ? 'BOSS DOWN' : 'TIME UP', 160, 45, { h: 22, t: 4, sx: .85, shear: .16, ...CHROME });
  line(pad(b.score, 7) + (b.record ? '   NEW BEST' : '   BEST ' + pad(b.best, 7)), 78, YEL);
  medalLine(b.variant, b.score, 90);
  line('KILLS ' + b.kills + '   HITS ' + b.hits + '   CHAIN ' + b.maxCombo, 103, WHITE);
  line(b.grazes ? 'GRAZES ' + b.grazes + '   +' + b.grazes * GRAZE_POINTS :
    b.bossDown ? 'TARGET DESTROYED' : 'CHAIN 4 FOR TRIPLE FIRE', 115, CYAN);
  line('<  ' + arcadeNames[G.arcade] + '  >', 137, YEL);
  line('ENTER  PLAY     ESC  MENU', 157, WHITE);
}
function rivalSectorText(sector, i, x, y) {
  const d = sector.diff;
  const label = d == null ? sprintTime(sector.elapsed) :
    d === 0 ? 'EVEN' : (d > 0 ? '+' : '-') + sprintTime(Math.abs(d));
  text('S' + (i + 1) + ' ' + label, x, y, !d ? WHITE : d < 0 ? YEL : PINK, { ...OL, align:.5 });
}
function rivalFinish() {
  const s = G.sprint;
  drawScene();
  shade(0, 0, W, H, INKB, 34);
  panel(28, 20, 264, 160, INKB, 56);
  const line = (str,y,col) => text(str,160,y,col,{...OL,align:.5});
  const diff = s.frames - s.best;
  const title = !s.best ? 'QUALIFIED' : diff < 0 ? 'YOU WIN' : diff > 0 ? 'RIVAL WINS' : 'DEAD HEAT';
  line('PHOTO FINISH   /   ' + STAGES[G.stage].name, 29, CYAN);
  bigC(title, 160, 42, {h:20,t:4,sx:.82,shear:.16,...CHROME});
  const lane = (name,frames,y,col) => {
    text(name, 42, y, col, {...OL,a:'l'});
    const x = frames ? 194 - Math.round(92 * clamp((frames - Math.min(s.frames, s.best || s.frames)) / 120,0,1)) : 102;
    rect(UX(86),U(y+3),U(x-86),U(2),col);
    rect(UX(x-7),U(y),U(7),U(7),col);
    text(frames ? sprintTime(frames) : '--.-- S',278,y,WHITE,{...OL,a:'r',align:1});
  };
  lane('YOU',s.frames,76,YEL); lane('RIVAL',s.best,93,CYAN);
  for (let j=0;j<8;j++) rect(UX(195+(j%2)*4),U(72+j*4),U(4),U(4),WHITE);
  line(!s.best ? 'TIME SET   /   GO AGAIN' : Math.abs(diff) + (Math.abs(diff) === 1 ? ' FRAME' : ' FRAMES') + '   /   ' + sprintTime(Math.abs(diff)), 110, YEL);
  if (s.sectors.length === 3) s.sectors.forEach((v,i)=>rivalSectorText(v,i,160+(i-1)*83,124));
  line('<  ' + STAGES[G.sel].name + '  >',142,CYAN);
  line('ENTER  DUEL     ESC  MENU',160,WHITE);
}
