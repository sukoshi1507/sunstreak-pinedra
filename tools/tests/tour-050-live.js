// Grand Tour SD et HD. SUNSTREAK_INIT sur un profil temporaire.
// Les délais du port correspondent à des pas de jeu de 1/60 s.
// Seuls les appels à draw comptent pour les images par seconde.
(() => {
  const check = (v, name) => {
    if (!v) throw Error('TOUR_050_FAIL ' + name + ' ' + [G.state, G.stage, G.section, Pl.v, Pl.x]);
  };
  const after = (ticks, fn) => setTimeout(fn, ticks * 1000 / 60);
  const originalDraw = draw;
  let active = false, draws = 0;
  draw = () => { originalDraw(); if (active) draws++; };
  function sample(name, done) {
    draws = 0;
    const start = nat.now();
    active = true;
    after(300, () => {
      active = false;
      const ms = nat.now() - start;
      check(ms > 0 && draws > 0, name + ' frames');
      nat.print('TOUR_WINDOW', name, W, H, draws, ms.toFixed(2), (1000 * draws / ms).toFixed(2));
      done();
    });
  }
  function position(distance) {
    G.section = G.stage * 3 + Math.floor(distance / (SEC_LEN * SEG));
    Pl.pos = secStart(3 * G.stage) * SEG + distance - CARZ;
    G.traffic.length = G.actors.length = 0;
    G.evI = T.ev.findIndex(e => e.seg * SEG > Pl.pos);
    if (G.evI < 0) G.evI = T.ev.length;
  }
  // Trafic et météo actifs. Une seconde de stabilisation après chaque saut.
  const drives = [[4, .70, 2, 'NIGHT'], [5, .76, 3, 'ASH'], [7, .65, 4, 'COSMIC']];
  function drive(index) {
    const [stage, fraction, leg, name] = drives[index];
    G.interlude = null;
    resetRun(stage, 0);
    setState('race');
    G.t = 40; G.time = 154; G.banner = 0; G.auto = 1;
    G.tour.leg = leg;
    tourBeginLeg();
    position(fraction * 3 * SEC_LEN * SEG);
    Pl.v = 72; Pl.gear = 5; Pl.shift = Pl.slope = 0;
    keys.l = keys.r = keys.u = keys.d = 0;
    audio.fade(1); audio.song(stage);
    for (let i = 0; i < 6; i++) spawn(60 + i * 60);
    nat.print('stage', stage + 1);
    after(60, () => {
      const c = G.tour.climate;
      check(G.state === 'race' && G.stage === stage && c.stage === stage, name + ' start');
      if (stage === 4) check(c.night, 'night');
      if (stage === 5) check(c.storm > .8, 'ash storm');
      nat.print('TOUR_CYCLE', stage + 1, +!!c.night, c.kind, c.label, c.storm.toFixed(2));
      const pos = Pl.pos;
      sample(name, () => {
        check(G.state === 'race' && G.stage === stage && Pl.pos > pos, name + ' finish');
        if (index + 1 < drives.length) drive(index + 1);
        else { draw = originalDraw; nat.print('END_BENCH'); }
      });
    });
  }
  function hydro() {
    keys.u = keys.d = keys.l = keys.r = 0;
    G.tour.leg = 2; G.tour.next = 5;
    G.tour.speed = Pl.v; G.tour.before = G.time;
    const clock = G.time;
    tourBonus(2);
    check(G.state === 'interlude' && G.interlude.mode === 2, 'Hydro Rush briefing');
    after(30, () => {
      press.ok = 1;
      after(60, () => {
        const b = G.flight;
        check(G.state === 'flight' && b && b.frame > 0 && b.lives > 0, 'Hydro Rush start');
        const frame = b.frame;
        // Après la première porte, contourner la bouée et viser la deuxième.
        after(132, () => {
          keys.l = 1;
          after(30, () => { keys.l = 0; });
        });
        sample('HYDRO', () => {
          check(G.state === 'flight' && G.flight === b && b.frame === frame + 300, 'Hydro Rush duration');
          check(G.time === clock && b.lives === 3 && b.gates === 2 && b.score === 2000, 'Hydro Rush state');
          nat.print('TOUR_HYDRO', b.frame, b.gates, b.lives, b.score);
          drive(0);
        });
      });
    });
  }
  function shortcut() {
    position(6199.5);
    Pl.x = -.75 * STAGES[0].half; Pl.st = 0;
    const before = Pl.pos;
    after(1, () => {
      const jump = Pl.pos - before - Pl.v / 60;
      check(G.state === 'race' && G.stats.cuts === 1 && Math.abs(jump - 420) < .1, 'shortcut');
      nat.print('TOUR_CUT', G.stats.cuts, jump.toFixed(2), G.section);
      after(36, () => { check(G.stats.cuts === 1, 'duplicate shortcut'); hydro(); });
    });
  }
  startTour(); G.tape = false; setState('race'); G.t = 18; G.banner = 0;
  G.traffic.length = 0; G.auto = 0;
  Pl.v = 76; Pl.gear = 5; Pl.shift = Pl.slope = 0;
  keys.u = keys.l = 0; keys.d = keys.r = 1;
  after(18, () => {
    const slow = Pl.v, charge = G.tour.slide.charge;
    check(G.tour.climate.night === false, 'day');
    check(G.state === 'race' && slow > 40 && slow < 76 && charge >= 12, 'drift charge');
    keys.d = keys.r = 0; keys.u = 1;
    after(10, () => {
      check(G.state === 'race' && G.stats.drifts === 1 && G.tour.slide.kick > 0 && Pl.v > slow, 'drift kick');
      nat.print('TOUR_DRIFT', G.stats.drifts, charge, G.tour.slide.kick, slow.toFixed(2), Pl.v.toFixed(2));
      after(48, shortcut);
    });
  });
})();
