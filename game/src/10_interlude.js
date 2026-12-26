// Les vols du Grand Tour réutilisent les raids sans modifier les records Arcade.
// G.interlude conserve le bilan jusqu’à la validation. Le décompte routier
// reste gelé pendant le briefing, le vol et le retour de mission.
function tourBonus(mode) {
  G.interlude = { mode, skip: false, done: false, flight: mode===2?hydroCreate():bonusCreate(mode) };
  audio.engine(0);
  audio.fade(.55);
  setState('interlude');
}

function tourBonusFinish() {
  const i = G.interlude;
  if (!i || i.done || !G.flight) return;
  const b = G.flight;
  i.done = true;
  i.seconds = i.mode===2 ? Math.floor(b.gates/2) : Math.min(10, Math.floor(b.score / 4000)) + (b.bossDown ? 2 : 0);
  G.time += i.seconds;
  G.score += b.score;
  G.flight = null;
  audio.fade(.55);
  audio.sfx(i.seconds ? 'coin' : 'check');
  setState('interlude');
}

// Called from the briefing, from the flight pause menu, or after the payout.
// Only a completed flight has earned points. Skipping always preserves the tour.
function tourBonusSkip() {
  if (!G.interlude) return;
  G.flight = G.interlude = null;
  audio.fade(1);
  tourResume();
}

function interludeTick(p) {
  const i = G.interlude;
  if (p.esc || (p.ok && (i.skip || i.done))) return tourBonusSkip();
  if (i.done) return;
  if (p.l || p.r) {
    i.skip = !!p.r;
    audio.sfx('move');
  }
  if (p.ok) {
    G.flight = i.flight;
    audio.fade(1);
    audio.song(i.mode===2 ? 0 : i.mode ? 4 : 7);
    audio.sfx('coin');
    setState('flight');
  }
}

function interludeDraw() {
  const i = G.interlude, b = i.flight;
  if(i.mode===2)return hydroBrief(i);
  if (!b.art || b.art.w !== W) b.art = bonusArtwork(i.mode);
  const a = b.art, accent = i.mode ? CYAN : YEL;
  const stamp = (s,x,y) => blit(s, UX(x) - (s.w >> 1), U(y) - (s.h >> 1));
  const line = (s,y,c = WHITE,x = 160) => text(s,x,y,c,{ ...OL, align:.5 });
  fb.set(a.backdrop);
  for (let k = 0; k < 8; k++) {
    const x = (k & 1 ? 311 : 9) + Math.round(9 * Math.sin(k * 13 + G.t * .8));
    stamp(i.mode ? a.tower : a.cloud, x, (k * 57 + Math.floor(G.t * 25)) % 280 - 40);
  }
  const bob = Math.round(Math.sin(G.t * 4) * 2);
  if (!i.done) {
    stamp(a.carrier, 160, 36 + bob);
    for (const dir of [-1, 1]) {
      stamp(a.tank, 160 + dir * 62, 33 - bob);
      stamp(a.scout, 160 + dir * 90, 40 - bob);
    }
  } else {
    for (const dir of [-1, 1]) {
      stamp(a.jet, 160 + dir * 4, 45 + bob + (G.frame & 1) * 2);
      stamp(a.scout, 160 + dir * 46, 41 - bob);
    }
    stamp(a.wings, 160, 36 + bob);
    stamp(a.car, 160, 34 + bob);
  }
  rect(0,0,W,U(16),INKB);
  line('GRAND TOUR   /   BONUS FLIGHT',4,accent);
  panel(32,56,256,134,INKB,54);
  bigC(i.done ? (b.bossDown ? 'SKY CLEAR' : 'TOUCHDOWN') : arcadeNames[i.mode],
    160,63,{ h:18,t:3,sx:.82,shear:.16,...CHROME });
  if (i.done) {
    line('SCORE  +' + b.score + '    TIME  +' + i.seconds + ' S', 94, accent);
    line('KILLS ' + b.kills + '    GRAZES ' + b.grazes, 109);
    line('NEXT   /   ' + STAGES[G.tour.next].name, 130, CYAN);
    line('ENTER  CONTINUE', 159, YEL);
  } else {
    line('DODGE   /   AUTO FIRE   /   BEAT THE BOSS', 93);
    line('4000 PTS  +1 S     BOSS  +2 S', 108, accent);
    line('RACE CLOCK FROZEN   /   MAX +12 S', 122, CYAN);
    for (let j = 0; j < 2; j++) {
      const x = j ? 216 : 104, on = i.skip === !!j;
      rect(UX(x - 49),U(141),U(98),U(18),on ? 0xff753652 : INKB);
      line(j ? 'SKIP' : 'FLY',146,on ? YEL : WHITE,x);
      if (on) rect(UX(x - 49),U(157),U(98),U(2),accent);
    }
    line('ENTER  SELECT      ESC  SKIP',171);
  }
}
