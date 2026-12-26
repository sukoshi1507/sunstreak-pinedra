// Exécuter avec tools/page.mjs ou SUNSTREAK_TEST. Aucun profil à sauvegarder.
(() => {
  const native = typeof natTick === 'function', step = native ? natTick : tick;
  const check = (v, s) => { if (!v) throw Error(s + ' stage ' + G.stage); };
  const names = new Set();
  const saved = JSON.stringify(store.d);
  for (let st = 0; st < 8; st++) {
    startRun(st);
    G.tour = { leg: 0, wins: 0 };
    setState('race');
    tourBeginLeg();
    const c = G.tour.climate;
    check(c && c.stage === st && c.kind === (st === 0 ? 'rain' : STAGES[st].fx), 'init');
    const seed = c.rng();
    check(c.rng !== fxr, 'générateur partagé');
    const car = { ...Pl }, before = JSON.stringify([G.traffic, G.time, G.score, G.stats]);
    let last = c.density, peaks = 0, peak = 0;
    const labels = new Set();
    for (let j = 0; j <= 1000; j++) {
      Pl.pos = c.start - CARZ + 3 * SEC_LEN * SEG * j / 1000;
      const pos = Pl.pos;
      climateStep();
      check(Pl.pos === pos && c.density >= 0 && c.density <= 1, 'densité ou position');
      check(Math.abs(c.density - last) < .02, 'transition brutale');
      if (c.density > .8 && last <= .8) { peaks++; peak = pos; }
      labels.add(c.label);
      last = c.density;
    }
    check(peaks === 2 && labels.size === 3 && c.fog === 0, 'cycle');
    check(before === JSON.stringify([G.traffic, G.time, G.score, G.stats]), 'simulation modifiée');
    const pos = Pl.pos;
    Pl.pos = car.pos;
    check(JSON.stringify(Pl) === JSON.stringify(car), 'voiture modifiée');
    Pl.pos = peak;
    climateStep();
    names.add(c.label);
    draw();
    const horizon = V.hor;
    V.tunnel = 0;
    fb.fill(0);
    climateOverlay();
    check(fb.some(x => x) && !fb.subarray((Math.round(horizon) + U(6)) * W).some(x => x), 'brume');
    fb.fill(0);
    V.tunnel = 1;
    climateOverlay(); climateHud();
    check(!fb.some(x => x), 'tunnel');
    V.tunnel = 0; G.tour.sign = true;
    climateOverlay(); climateHud();
    check(!fb.some(x => x), 'embranchement');
    Pl.pos = pos;
    climateStart();
    check(G.tour.climate.rng() === seed, 'reprise');
  }
  check(names.size === 8, 'thèmes');
  startTour(); setState('race');
  Pl.pos = G.tour.climate.start + 2600 - CARZ;
  step();
  check(G.tour.climate.storm > .95, 'tourStep');
  const frozen = G.tour.climate.density;
  pause(); step(); check(G.tour.climate.density === frozen, 'pause');
  toTitle();
  fb.fill(0);
  climateStart(); climateStep(); climateOverlay(); climateHud();
  check(!G.tour && !fb.some(x => x), 'hors Grand Tour');
  check(JSON.stringify(store.d) === saved, 'profil');
  (native ? nat.print : console.log)('CLIMATE_OK', W, H);
})();
