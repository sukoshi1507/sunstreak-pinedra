// Un adversaire par monde. Le temps cible du duel est en secondes.
// On lance le duel au km 1 et on le juge au km 4. Les transitions du monde
// restent libres pour le choix de route. Le rival ne fait pas partie du trafic.
const tourDrivers = [
  ['LUZ',  'beetle', 'yellow', 0xff40e8ff, 47, 'CATCH ME!'],
  ['TEX',  'pickup', 'green',  0xff70f870, 45, 'EAT DUST!'],
  ['MIKI', 'coupe',  'pink',   0xffc080ff, 44, 'KEEP UP!'],
  ['FINN', 'hatch',  'blue',   0xffffb060, 44, 'COOL IT!'],
  ['VEX',  'coupe',  'purple', 0xffff98d8, 43, 'GO FAST!'],
  ['ROXY', 'pickup', 'orange', 0xff48a8ff, 43, 'HOT LAP!'],
  ['NEMO', 'sub',    'teal',   0xffe8f840, 42, 'DIVE IN!'],
  ['NOVA', 'ufo',    'white',  0xffffffff, 41, 'LIFT OFF!']
];
function racerStart() {
  if (!G.tour) return;
  const [name, type, col, color, seconds, taunt] = tourDrivers[G.stage];
  const start = secStart(3 * G.stage) * SEG + 1000, lane = G.stage % 2 ? -1 : 1;
  const car = { type, col, w: TRAFFIC[type].w / 2, t: 0, vx: 0, vz: 0,
    x: lane * STAGES[G.stage].half * .64, z: start + 48 };
  if (typeof nat !== 'undefined') car.carId = trafficSprite(type, col, 0).nid;
  G.tour.racer = { name, color, taunt, car, lane, start, finish: start + 3000,
    frames: -1, limit: seconds * 60, done: false, won: false, result: 0 };
}

// Use a scenery actor, never a traffic slot. Passing this rival cannot cause
// a crash, consume a near-miss or alter the traffic random sequence.
function racerPlace(r, show) {
  const car = r.car, i = G.actors.indexOf(car);
  if (!show) {
    if (i >= 0) G.actors.splice(i, 1);
    return;
  }
  if (i < 0) G.actors.push(car);
  // Pick a clear lane for the next overtake. Only lateral movement adapts.
  const width = STAGES[G.stage].half * .64;
  let blocked = 0;
  if (Math.abs(car.z - Pl.pos - CARZ) < 24)
    blocked |= 1 << (1 + clamp(Math.round(Pl.x / width), -1, 1));
  for (const c of G.traffic) {
    if (c.z > car.z + 34 || c.z < car.z - 10) continue;
    blocked |= 1 << (1 + c.lane);
  }
  if (blocked & (1 << (1 + r.lane))) {
    if (!(blocked & 2)) r.lane = 0;
    else if (!(blocked & 1)) r.lane = -1;
    else if (!(blocked & 4)) r.lane = 1;
  }
  car.x += clamp(r.lane * width - car.x, -.135, .135);
}

function racerTick() {
  const r = G.tour && G.tour.racer;
  if (!r || G.state !== 'race') return;
  if (r.done) { if (r.result) r.result--; return; }
  const pos = Pl.pos + CARZ;
  if (pos < r.start) {
    if (pos > r.start - 400) racerPlace(r, true);
    return;
  }
  r.frames++;
  if (pos >= r.finish || r.frames >= r.limit) {
    racerPlace(r, false);
    r.done = true;
    r.result = 156;
    r.won = pos >= r.finish && r.frames < r.limit;
    if (r.won) {
      G.score += 25000;
      G.tour.wins++;
      audio.sfx('coin');
    }
    return;
  }
  // 48 m head start and two surges. The sine vanishes on the finish line.
  const u = r.frames / r.limit;
  r.car.z = r.start + 48 + (r.finish - r.start - 48) * u + 20 * Math.sin(2 * TAU * u);
  racerPlace(r, r.car.z > Pl.pos + 3 && r.car.z < Pl.pos + 450);
}

function racerHud() {
  const r = G.tour && G.tour.racer, pos = Pl.pos + CARZ;
  if (!r || pos < r.start - 300 || pos > r.finish + 240 || (r.done && !r.result)) return;
  const o = { a: 'r', ol: INKB, align: 1 };
  // Small racing helmet next to the callsign, matched to the car paint.
  const x = AX(302, 'r'), y = U(25);
  rect(x, y, U(11), U(10), INKB);
  rect(x + U(1), y + U(3), U(9), U(6), r.color);
  rect(x + U(3), y + U(1), U(5), U(2), r.color);
  rect(x + U(5), y + U(1), U(1), U(3), WHITE);
  rect(x + U(1), y + U(4), U(7), U(3), INKB);
  rect(x + U(2), y + U(4), U(4), U(1), CYAN);
  text('VS ' + r.name, 299, 26, r.color, o);
  if (r.done) {
    text(r.won ? 'WIN +25000' : r.name + ' WINS', 312, 36, r.won ? YEL : WHITE, o);
  } else if (r.frames < 0) {
    text(r.taunt, 312, 36, WHITE, o);
    text('3 KM / ' + r.limit / 60 + 'S', 312, 46, CYAN, o);
  } else {
    const gap = Math.round(pos - r.car.z);
    text(gap ? Math.abs(gap) + (gap > 0 ? 'M AHEAD' : 'M BEHIND') : 'EVEN',
      312, 36, gap > 0 ? YEL : WHITE, o);
    text(Math.ceil(r.finish - pos) + 'M / ' + Math.ceil((r.limit - r.frames) / 60) + 'S', 312, 46, CYAN, o);
  }
}
