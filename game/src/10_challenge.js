// Short races. Distances use the player's road position, including CARZ.
const draftFrames = 30;
// All target movement is tied to simulation frames so pausing freezes the course.
function startChallenge(mode) {
  const convoy = mode === 2;
  startSprint(convoy ? 2 : 0);
  G.section += convoy ? 1 : 2;
  const start = (secStart(G.section) + 10) * SEG;
  Pl.pos = start - CARZ;
  Pl.shift = Pl.slope = Pl.air = 0;
  V.head = Pl.pos * .02 + G.stage * 90;
  G.evI = T.ev.findIndex(e => e.seg * SEG > start + 40);
  if (G.evI < 0) G.evI = T.ev.length;
  // No Sprint ghost, recording or profile updates in a bonus race.
  G.sprint = { start: Pl.pos, frames: 0 };
  const b = G.challenge = { mode, score: 0, hits: 0, close: 0, drafts: 0, gold: 0, mult: 1,
    framesLeft: (convoy ? 60 : 70) * 60, start, next: 0, targets: [] };
  if (convoy) {
    // At the deadline the lead truck enters the actual tunnel on Sakura Highlands.
    let tunnel = secStart(G.section);
    while (tunnel < secStart(G.section + 1) && !T.tun[tunnel]) tunnel++;
    b.finish = tunnel * SEG;
    const lanes = [0, -1, 0, 1, 1, 0, -1, 0, 1, 0, 0, -1];
    const spacing = 152, speed = (b.finish - start - 118 - spacing * (lanes.length - 1)) / 60;
    b.targets = lanes.map((lane, i) => ({
      type: 'truck', col: ['orange', 'blue', 'green', 'yellow'][i % 4],
      lane, x: lane * STAGES[G.stage].half * .64, z: start + 118 + i * spacing,
      v: speed, w: TRAFFIC.truck.w / 2, L: TRAFFIC.truck.L, passed: false, draft: 0
    }));
    if (typeof nat !== 'undefined') for (const car of b.targets) {
      const sp = trafficSprite(car.type, car.col, 0);
      if (sp) car.carId = sp.nid;
    }
    G.traffic = b.targets;
  } else {
    // Widely spaced first pair, then switchbacks with laterally moving gold gates.
    const sides = [1, 1, -1, -1, 1, -1, 1, 1, -1, -1, -1, 1, 1, -1, 1, -1, 1, -1];
    b.targets = sides.map((side, i) => {
      const z = start + 240 + i * 224;
      const gate = (x, r, gold) => ({ x, z, r, gold, challenge: true, draw: drawItem });
      return { z, side, blue: gate(-side * 1.65, 3.05, false), sun: gate(side * 4.25, 1.5, true) };
    });
    b.finish = b.targets[b.targets.length - 1].z;
  }
}

function inChallengeGate(g) {
  return !Pl.crash && Math.abs(Pl.x - g.x) <= g.r;
}

function challengeStep(c) {
  const b = G.challenge;
  G.sprint.frames++;
  b.framesLeft--;
  G.banner = 0;
  updCar(DT, c);
  updActors(DT);
  const pos = Pl.pos + CARZ;
  const award = (points, label, sound) => {
    b.score += points;
    msg(label + (points ? ' +' + points : ''), { d: .82, small: 1, slot: 2 });
    audio.sfx(sound);
  };
  if (b.mode === 2) {
    // Keep the entire convoy in order, even after the regular crash recovery
    // removes nearby traffic. Contact costs speed but never deletes a target.
    G.traffic = b.targets;
    for (const q of b.targets) {
      q.z += q.v * DT;
      if (q.passed) continue;
      const dz = q.z - pos, gap = Math.abs(q.x - Pl.x) - q.w - .86;
      // Half a second in the wake arms a single bonus. Pull out before contact.
      if (Pl.crash || Pl.spin || Pl.off || q.hit) q.draft = 0;
      else if (q.draft < draftFrames) {
        const aligned = dz >= 12 && dz <= 95 && Math.abs(Pl.x - q.x) <= q.w;
        if (aligned && Pl.v > q.v && c.g && !c.b) {
          if (++q.draft === draftFrames) audio.sfx('shift');
        } else q.draft = 0;
      }
      if (dz < -q.L) {
        q.passed = true;
        b.hits++;
        const close = q.clean && !Pl.crash && Pl.v > 45;
        if (close) b.close++;
        const drafted = q.draft === draftFrames;
        if (drafted) b.drafts++;
        const label = drafted ? (close ? 'DRAFT + CLOSE' : 'DRAFT') : close ? 'CLOSE!' : 'PASS';
        award(1000 + (close ? 250 : 0) + (drafted ? 250 : 0), label, drafted ? 'coin' : close ? 'near' : 'sel');
      } else if (dz < 2.9 && !Pl.crash) {
        if (gap < 0 && Pl.h < .9) {
          if (!q.hit) {
            q.hit = true;
            G.shake = .35;
            sparks(160, 165, 12);
            audio.sfx('bump');
          }
          if (dz > 0) Pl.v = Math.min(Pl.v, q.v * .85);
          else Pl.x = q.x + (Math.sign(Pl.x - q.x) || 1) * (q.w + .9);
          q.clean = false; q.draft = 0;
        } else if (!q.hit && gap >= 0 && gap < .65) q.clean = true;
      }
    }
  } else {
    for (let i = b.next; i < b.targets.length; i++) {
      const q = b.targets[i];
      if (q.z - pos > 450) break;
      if (i >= 4) q.sun.x = q.side * (4.25 + .8 * Math.sin(G.sprint.frames * .035 + i * 2));
      if (pos < q.z) continue;
      b.next++;
      if (inChallengeGate(q.sun)) {
        b.hits++;
        b.gold++;
        b.mult = Math.min(5, b.mult + 1);
        award(100 * b.mult, 'SUN X' + b.mult, 'coin');
        sparks(160, 148, 14);
      } else if (inChallengeGate(q.blue)) {
        b.hits++;
        award(100, 'SAFE', 'sel');
      } else {
        b.mult = 1;
        award(0, 'MISS!  X1', 'b1');
      }
    }
  }
  if (pos >= b.finish || !b.framesLeft) {
    b.finished = pos >= b.finish;
    if (b.mode === 2 && b.finished && b.hits === b.targets.length) {
      b.bonus = Math.floor(b.framesLeft / 6) * 10;
      b.score += b.bonus;
    }
    finishBonus();
  } else if (b.framesLeft <= 300 && b.framesLeft % 60 === 0) audio.sfx('tick');
}

function challengeItems(items) {
  const b = G.challenge;
  if (!b || b.mode !== 3) return;
  for (let i = b.next; i < b.targets.length; i++) {
    const q = b.targets[i];
    if (q.z - Pl.pos > 320) break;
    items.push(q.blue, q.sun);
  }
}

// The posts mark the exact limits for the centre of the car. A diamond
// distinguishes the moving, narrow arch even without its gold colour.
function challengeDrawItem(X, Y, s, fg, fogC, it, z) {
  const x = Math.round(X), y = Math.round(Y), r = Math.max(2, Math.round(s * it.r));
  const top = y - Math.round(s * 4.15), t = Math.max(1, Math.round(s * .18));
  const col = mixc(it.gold ? YEL : CYAN, fogC, fg >> 1);
  const dark = mixc(it.gold ? 0xff2038c0 : 0xffa84010, fogC, fg >> 1);
  if (x + r + t < 0 || x - r - t >= W) return;
  for (const edge of [x - r, x + r]) {
    rect(edge - t, top, t * 2, y - top, dark);
    rect(edge, top, t, y - top, col);
    if (s > 3) {
      rect(edge - t, y - 3 * t, 2 * t, t, WHITE);
      rect(edge - t, top + 3 * t, 2 * t, t, WHITE);
    }
  }
  rect(x - r - t, top - t, 2 * (r + t), 3 * t, dark);
  rect(x - r - t, top - t, 2 * (r + t), t, WHITE);
  rect(x - r, top, 2 * r, t, col);
  if (it.gold) {
    for (let i = -2; i <= 2; i++) {
      const half = t * (3 - Math.abs(i));
      rect(x - half, top + i * t, half * 2, t, i ? col : WHITE);
    }
  }
}

// Mirror the gate's current scoring bounds, even when a hill hides the posts.
function gateGuide(q, following) {
  const scale = 42 / STAGES[G.stage].half;
  const lane = x => Math.round(UX(160 + x * scale));
  const metres = Math.max(0, Math.ceil(q.z - Pl.pos - CARZ));
  const color = inChallengeGate(q.sun) ? YEL : inChallengeGate(q.blue) ? CYAN : PINK;
  const band = (g, c) => {
    const x = lane(g.x - g.r);
    rect(x, U(31), lane(g.x + g.r) - x, U(4), c);
  };
  rect(UX(116), U(29), U(88), U(8), INKB);
  band(q.blue, CYAN); band(q.sun, YEL);
  const x = clamp(lane(Pl.x), UX(118), UX(202));
  rect(x - U(2), U(27), U(5), U(12), INKB);
  rect(x - U(1), U(28), U(3), U(10), WHITE);
  rect(x - U(1), U(31), U(3), U(4), color);
  text(metres + ' M', 111, 30, color, { ...OL, align:1 });
  text(!following ? 'LAST' : following.side < 0 ? 'THEN <' : 'THEN >', 209, 30, YEL, OL);
}

function challengeHud() {
  const b = G.challenge, convoy = b.mode === 2;
  const center = { ...OL, align: .5 }, left = { ...OL, a: 'l' }, right = { ...OL, a: 'r', align: 1 };
  text(Math.ceil(b.framesLeft / 60) + ' S', 8, 5, b.framesLeft <= 600 ? PINK : YEL, left);
  text((convoy ? 'TRUCKS ' : 'GATES ') + b.hits + '/' + b.targets.length, 8, 16, WHITE, left);
  text(convoy ? 'TUNNEL' : arcadeNames[b.mode], 160, 5, CYAN, center);
  text(Math.max(0, Math.ceil(b.finish - Pl.pos - CARZ)) + ' M', 160, 16, WHITE, center);
  text('SCORE ' + pad(b.score, 5), 312, 5, WHITE, right);
  text(convoy ? 'CLOSE ' + b.close : 'GOLD X' + Math.min(5, b.mult + 1), 312, 16, YEL, right);
  if (G.state === 'ready') {
    text(convoy ? 'PASS ALL 12 BEFORE THE TUNNEL' : 'BLUE +100    GOLD X2 TO X5', 160, 118, WHITE, center);
    text(convoy ? 'DRAFT +250    CLOSE PASS +250' : 'MISS A GATE AND RESET TO X1', 160, 130, YEL, center);
  } else if (convoy && G.t >= 1 && b.hits < b.targets.length) {
    const truck = b.targets[b.hits];
    const dz = truck.z - Pl.pos - CARZ;
    if (!truck.hit && dz < 95 && (dz >= 12 || truck.draft)) {
      const ready = truck.draft === draftFrames;
      const label = !ready ? 'DRAFT' : Math.abs(Pl.x-truck.x) < truck.w+.86 ? 'PULL OUT!' : 'DRAFT +250';
      text(label,160,29,ready ? YEL : WHITE,center);
      rect(UX(128),U(38),U(64),U(6),INKB);
      if (truck.draft) rect(UX(130),U(40),U(60*truck.draft/draftFrames),U(2),ready ? YEL : CYAN);
    }
  } else if (!convoy && G.t >= 1 && b.next < b.targets.length) {
    gateGuide(b.targets[b.next], b.targets[b.next + 1]);
  }
}

function challengeResult() {
  const b = G.challenge, convoy = b.mode === 2;
  drawScene();
  shade(0, 0, W, H, INKB, 32);
  panel(36, 20, 248, 160, INKB, 54);
  const line = (s, y, colour) => text(s, 160, y, colour, { ...OL, align: .5 });
  line(arcadeNames[b.mode], 30, CYAN);
  bigC(!b.finished ? 'TIME UP' : b.hits === b.targets.length ? 'PERFECT' : 'FINISH',
    160, 46, { h: 22, t: 4, sx: .85, shear: .16, ...CHROME });
  line((convoy ? 'TRUCKS ' : 'GATES ') + b.hits + '/' + b.targets.length +
    (convoy ? '    CLOSE ' + b.close : '    GOLD ' + b.gold), 79, WHITE);
  line(convoy ? 'DRAFTS ' + b.drafts + '    TIME BONUS +' + (b.bonus || 0) : 'SAFE ' + (b.hits - b.gold) + '    MISSED ' + (b.targets.length - b.hits), 92, CYAN);
  line('SCORE ' + b.score + (b.record ? '   NEW BEST!' : '   BEST ' + b.best), 108, YEL);
  medalLine(b.mode, b.score, 121);
  line('<  ' + arcadeNames[G.arcade] + '  >', 143, CYAN);
  line(G.arcade === b.mode ? 'ENTER  REPLAY     ESC  MENU' : 'ENTER  PLAY     ESC  MENU', 160, WHITE);
}
