// Grand Tour seulement. Deux fronts par monde, à des distances fixes pour
// retrouver les mêmes conditions à chaque tentative, quel que soit le framerate.
// Nom par temps calme, brume, tempête, teintes du ciel et de l’horizon,
// densité minimale et maximale, position des deux fronts sur le parcours.
const tourClimates = [
  ['CLEAR', 'SEA MIST', 'SQUALL', '#303568', '#b8e4f8', 0, .85, .20, .66],
  ['DRY', 'HAZE', 'SANDSTORM', '#983c28', '#ffbc68', .06, 1, .26, .73],
  ['BREEZE', 'MIST', 'BLOSSOMS', '#6c5088', '#ffc8e8', .12, 1, .16, .69],
  ['THAW', 'ICE FOG', 'BLIZZARD', '#283868', '#d8fcff', .08, 1, .23, .79],
  ['CLEAR', 'SMOG', 'DOWNPOUR', '#281850', '#a8a0f8', 0, 1, .18, .63],
  ['HEAT', 'SMOKE', 'ASH STORM', '#481830', '#ff7838', .08, 1, .28, .76],
  ['CALM', 'PLANKTON', 'CURRENT', '#082058', '#38e8c8', .14, .94, .19, .71],
  ['DRIFT', 'NEBULA', 'ION STORM', '#581060', '#e080ff', .14, 1, .25, .65]
];

function climateStart() {
  if (!G.tour) return;
  const stage = G.stage, profile = tourClimates[stage];
  G.tour.climate = {
    stage, kind: stage === 0 ? 'rain' : STAGES[stage].fx,
    sky: ink(profile[3]), mist: ink(profile[4]), rng: RNG(1309 + stage),
    start: secStart(stage * 3) * SEG
  };
  climateStep();
}

function climateStep() {
  const c = G.tour?.climate;
  if (!c) return;
  const profile = tourClimates[c.stage];
  const p = clamp((Pl.pos + CARZ - c.start) / (3 * SEC_LEN * SEG), 0, 1);
  // Horloge solaire liée à la position et indépendante du temps de course.
  const ramp = (a, b) => smooth(clamp((p - a) / (b - a), 0, 1));
  c.light = p < .25 ? 'DAY' : p < .46 ? 'DUSK' : p < .77 ? 'NIGHT' : 'DAWN';
  c.dusk = ramp(.18, .34) * (1 - ramp(.34, .50));
  c.darkness = ramp(.36, .51) * (1 - ramp(.72, .87));
  c.dawn = ramp(.74, .88) * (1 - ramp(.89, 1));
  c.night = c.darkness > .15;
  // Les nappes de brume précèdent les grosses averses. Le ciel s’éclaircit
  // avant la bifurcation. Les calculs ne changent ni la voiture ni le trafic.
  const d = Math.min(Math.abs(p - profile[7]) / .15, Math.abs(p - profile[8]) / .16);
  c.storm = smooth(clamp((.69 - d) / .56, 0, 1));
  c.fog = smooth(clamp((1 - d) / .52, 0, 1));
  c.density = lerp(profile[5], profile[6], c.storm);
  c.label = profile[c.storm > .35 ? 2 : c.fog > .15 ? 1 : 0];
}

// Étoiles fixes dans le repère du ciel. Leur générateur est indépendant de la
// météo, du trafic et de la simulation. Les trois teintes suivent la hauteur.
const tourStars = (() => {
  const rand = RNG(4093);
  return Array.from({length: 66}, () => [rand(), rand(), rand()]);
})();

// Le disque dessiné par le décor garde sa position et devient une lune.
// Si le monde n’a pas de soleil, la lune se lève seule au-dessus de la route.
// La surface transparente est commune au blitter du navigateur et à Pinedra.
function tourMoon(c, hor) {
  const keys = STAGES[c.stage].keys;
  const f = Math.round(V.prog * 144) / 144 * keys.length;
  const i = Math.min(keys.length - 1, Math.floor(f));
  const a = keys[i].sun, b = keys[Math.min(i + 1, keys.length - 1)].sun;
  const r = a && b ? lerp(a[3], b[3], smooth(clamp((f-i-.62)/.38,0,1))) : 0;
  const original = r > 2 && V.sunX > -U(r) && V.sunX < W + U(r) && V.sunY > -U(r);
  const x = original ? Math.round(V.sunX) : UX(220);
  const y = original ? Math.round(V.sunY) : Math.round(hor * .55);
  const radius = U(original ? Math.round(r) : 11);
  const level = Math.round(c.darkness * 8);
  if (!level || y - radius >= hor) return;
  let m = c.moon;
  if (!m || m.level !== level || m.radius !== radius) {
    const w = 2 * radius + 1, pixels = new Uint32Array(w * w);
    for (let dy = -radius; dy <= radius; dy++) {
      const dx = Math.floor(Math.sqrt(radius * radius - dy * dy));
      for (let u = -dx; u <= dx; u++) {
        if (bay(u,dy) >= level * 8) continue;
        const vx = u / radius, vy = dy / radius;
        const crater = (vx-.28)**2 + (vy+.24)**2 < .05 ||
          (vx+.12)**2 + (vy-.42)**2 < .032 || (vx+.52)**2 + (vy+.12)**2 < .016;
        pixels[(dy+radius)*w + u+radius] = crater ? 0xffc89888 :
          vx + vy > .84 ? 0xffd8b8a0 : vy < -.62 ? WHITE : 0xffffe8d8;
      }
    }
    m = c.moon = {w, h:w, p:pixels, buf:pixels.buffer, radius, level};
  }
  m.h = Math.min(m.w, hor - y + radius);
  blit(m, x-radius, y-radius);
}

// Rendu après le panorama mais avant le sol, les décors, les véhicules et la
// météo. La trame conserve les silhouettes propres à chaque monde.
function climateSky() {
  const c = G.tour?.climate;
  if (!c || G.state !== 'race' || V.tunnel) return;
  const hor = Math.round(V.hor);
  const {dusk, darkness, dawn} = c;
  const day = Math.max(0, 1 - darkness - dusk - dawn);
  const warmMix = Math.round(dawn / Math.max(.001,dawn+dusk) * 256);
  const hue = bottom => {
    const sun = mixc(0xff9238b8, 0xff70bcff, bottom);
    const rise = mixc(0xfff89070, 0xff90e8ff, bottom);
    const warm = mixc(sun, rise, warmMix);
    return mixc(warm, mixc(0xff280810,0xff784840,bottom), Math.round(darkness * 256));
  };
  const zenith = mixc(hue(0),0xfff07828,Math.round(256*day));
  const horizon = mixc(hue(256),0xfff8f8d8,Math.round(256*day));
  const strength = Math.round(32*dusk + 44*darkness + 38*dawn);
  for (let k=0; k<10; k++) {
    const y = Math.floor(k*hor/10), h = Math.floor((k+1)*hor/10)-y;
    const weight = Math.round(256*k/9);
    const level = Math.round(strength * (1 - .34*k/9) + 10*day);
    const sky = mixc(zenith,horizon,weight);
    shade(0,y,W,h,sky,level);
  }
  if (!c.night) return;
  const shift = Math.round(V.head * .1 * K);
  for (let j=0;j<tourStars.length;j++) {
    const star=tourStars[j], u=star[0], v=star[1], threshold=star[2];
    if (threshold > c.darkness * (1 - .5*c.storm)) continue;
    const x = ((Math.floor(u*W)-shift)%W+W)%W, y = Math.floor(v*hor*.8);
    const color = threshold < .2 ? WHITE : 0xffffd8c8;
    rect(x,y,U(1),U(1),color);
    if (threshold < .08) {
      rect(x-U(1),y,U(3),1,color);
      rect(x,y-U(1),1,U(3),color);
    }
  }
  tourMoon(c, hor);
}

function climateOverlay() {
  const c = G.tour?.climate;
  if (!c || !c.fog || G.state !== 'race' || V.tunnel || G.tour.sign) return;
  // Trames fixes à l’écran, limitées au ciel et à l’horizon. Les couleurs
  // restent stables, même au pic de la tempête. Aucune boucle de pixels en JS.
  const y = Math.round(V.hor), top = Math.max(0, y - U(40));
  const dark = Math.round(c.storm * 15), veil = Math.round(c.fog * 10);
  if (dark) shade(0, 0, W, top, c.sky, dark);
  for (let j = 0; j < 5; j++) {
    const a = top + U(j * 8), b = top + U((j + 1) * 8);
    const k = j * .25;
    const strength = Math.round(lerp(dark, veil, k));
    if (strength) shade(0, a, W, b - a, mixc(c.sky, c.mist, k * 256), strength);
  }
  if (veil > 1) shade(0, y, W, U(5), c.mist, veil >> 1);
}

function climateHud() {
  const c = G.tour?.climate;
  if (!c || G.state !== 'race' || V.tunnel || G.tour.sign) return;
  // À droite des grands chiffres du chrono, à l’opposé des informations du duel.
  const x = AX(72,'l'), y = U(26), color = c.storm > .35 ? PINK : c.fog > .15 ? CYAN : YEL;
  const bars = Math.round(c.fog + c.storm * 2);
  rect(x, y - U(1), U(11), U(9), INKB);
  for (let j = 0; j < 3; j++) {
    const h = U(2 + j * 2);
    rect(x + U(1 + 3*j), y + U(7) - h, U(2), h, j < bars ? color : 0xff805858);
  }
  text(c.label, 86, 26, color, { ...OL, a:'l' });
}
