// Grand Tour seulement. Vérification des quatre phases, des tunnels et du
// découpage au-dessus de la route dans les deux moteurs de rendu.
(() => {
  const expect = (ok, msg) => { if (!ok) throw Error(msg + ' stage ' + G.stage); };
  const phases = [[.1,'DAY'],[.34,'DUSK'],[.60,'NIGHT'],[.88,'DAWN']];
  const saved = JSON.stringify(store.d);
  for (let st=0; st<8; st++) {
    startRun(st); G.tour={leg:0,wins:0}; setState('race'); tourBeginLeg();
    const c=G.tour.climate;
    const set = p => { Pl.pos=c.start-CARZ+p*3*SEC_LEN*SEG; climateStep(); };
    let last = 0;
    for (let j=0; j<=1000; j++) {
      set(j/1000);
      expect(Math.abs(c.darkness-last)<.012,'transition');
      last=c.darkness;
    }
    const colors = new Set();
    for (const [pos,phase] of phases) {
      set(pos); draw();
      expect(c.light===phase && c.night===(phase==='NIGHT'),'phase '+phase);
      const hor=V.hor;
      V.tunnel=0; fb.fill(0); climateSky();
      expect(!fb.subarray(hor*W).some(x=>x),'débordement sur la route');
      colors.add(fb[0]);
      if (c.night) {
        expect(c.moon?.level===8,'lune');
        expect(fb.subarray(0,hor*W).some(x=>x===WHITE),'étoiles');
      }
      fb.fill(0); V.tunnel=1; climateSky();
      expect(!fb.some(x=>x),'tunnel');
    }
    expect(colors.size===4,'teintes');
    set(.6); expect(c.darkness===1,'reprise');
  }
  toTitle(); fb.fill(0); climateSky();
  expect(!fb.some(x=>x) && JSON.stringify(store.d)===saved,'hors Grand Tour');
  (typeof natTick==='function'?nat.print:console.log)('DAYLIGHT_OK',W,H);
})();
