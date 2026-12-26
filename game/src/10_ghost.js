// The browser keeps a separate, optional replay for each Sprint record.
// Each sample stores distance in cm, lateral offset in cm, height in cm and steering pose.
const ghostStep = 6, ghostLimit = 60 * 300;
const ghostKey = stage => 'sunstreak.ghost.1.' + stage;

function readGhost(stage, best) {
  if (!best || best > ghostLimit) return null;
  try {
    const replay = JSON.parse(store.replay(ghostKey(stage)));
    if (replay?.frames !== best || !Array.isArray(replay.path)) return null;
    const path = replay.path;
    if (path.length !== Math.ceil(best / ghostStep) + 1) return null;
    let last = 0;
    for (const q of path) {
      if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isSafeInteger) ||
          q[0] < last || q[0] > 440000 || Math.abs(q[1]) > 5000 ||
          q[2] < 0 || q[2] > 5000 || Math.abs(q[3]) > 2) return null;
      last = q[0];
    }
    return path[0][0] === 0 && last >= 430000 ? path : null;
  } catch { return null; }
}

function sampleGhost(s) {
  const pose = clamp(Math.round(Pl.st * 2), -2, 2);
  s.path.push([Math.round((Pl.pos - s.start) * 100), Math.round(Pl.x * 100),
    Math.round(Pl.h * 100), pose]);
}

function beginGhost(s, stage) {
  s.path = [];
  s.ghost = readGhost(stage, s.best);
  s.split = 1;
  sampleGhost(s);
}

function saveGhost(s, stage) {
  if (!s.path || s.frames > ghostLimit) return;
  sampleGhost(s);
  store.queueReplay(ghostKey(stage), JSON.stringify({ frames: s.frames, path: s.path }));
}

// Time both drivers on the same six-frame sampling grid. This also works for
// ghosts recorded before sector times were introduced.
function rivalCrossing(path, frames, mark) {
  let lo = 0, hi = path.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid][0] < mark) lo = mid;
    else hi = mid;
  }
  const f = (mark - path[lo][0]) / (path[hi][0] - path[lo][0]);
  return Math.round(lerp(lo * ghostStep, Math.min(hi * ghostStep, frames), f));
}
function rivalSector(s, finish) {
  const i = s.sectors.length;
  if (finish ? i !== 2 : i >= 2) return;
  const mark = s.sectorLength * (i + 1);
  if (!finish && s.path[s.path.length - 1][0] < mark) return;
  const time = finish ? s.frames : rivalCrossing(s.path, s.frames, mark);
  const target = !s.ghost ? null : finish ? s.best : rivalCrossing(s.ghost, s.best, mark);
  const elapsed = time - (s.lastSector || 0);
  const diff = target == null ? null : elapsed - (target - (s.lastTarget || 0));
  s.sectors.push({ elapsed, diff });
  s.lastSector = time;
  s.lastTarget = target;
  s.sectorUntil = s.frames + 120;
  if (!finish) audio.sfx(diff != null && diff < 0 ? 'coin' : 'sel');
}

function tickGhost(s) {
  if (s.frames <= ghostLimit && !(s.frames % ghostStep)) {
    sampleGhost(s);
    if (s.rival) rivalSector(s, false);
  }
  if (!s.ghost) return;
  // Compare times at the same point on the road, even when the ghost is behind.
  const path = s.ghost, d = (Pl.pos - s.start) * 100;
  while (s.split > 1 && path[s.split - 1][0] > d) s.split--;
  while (s.split < path.length - 1 && path[s.split][0] < d) s.split++;
  const a = path[s.split - 1][0], b = path[s.split][0];
  const t = (s.split - 1) * ghostStep;
  const best = lerp(t, Math.min(t + ghostStep, s.best), clamp((d - a) / Math.max(1, b - a), 0, 1));
  s.delta = Math.round((s.frames - best) * 100 / 60);
}

// Position along the road at the current race tick, even outside the camera.
function ghostDistance(s) {
  if (s.frames >= s.best) return secStart(G.section + 1) * SEG - CARZ - s.start;
  const i = Math.floor(s.frames / ghostStep), first = i * ghostStep;
  const t = (s.frames - first) / Math.min(ghostStep, s.best - first);
  return lerp(s.ghost[i][0], s.ghost[i + 1][0], t) / 100;
}

function addGhost(s, items) {
  if (!s.ghost || s.frames >= s.best || G.state !== 'race') return;
  const i = Math.floor(s.frames / ghostStep), a = s.ghost[i], b = s.ghost[i + 1];
  const t = (s.frames - i * ghostStep) / Math.min(ghostStep, s.best - i * ghostStep);
  const z = s.start + CARZ + ghostDistance(s);
  if (z < Pl.pos + CARZ || z > Pl.pos + 220) return;
  items.push({ z, x: lerp(a[1], b[1], t) / 100, y: lerp(a[2], b[2], t) / 100,
    pose: t < .5 ? a[3] : b[3], draw: drawGhost });
}

// Inserted into the road's depth ordering only. Never enters traffic or collision checks.
function drawGhost(X, Y, scale, fog, fogC, it, z) {
  const sprite = heroSprite(it.pose, 0, 0, 0);
  const w = clamp(Math.round(3.14 * scale), 1, sprite.mw);
  const { h, d } = sprite.size(w);
  const x0 = Math.round(X - w / 2), y0 = Math.round(Y - it.y * scale) - h;
  const opacity = clamp((z - CARZ) / 4 + Math.abs(it.x - Pl.x) / 3, 0, 1);
  const alpha = Math.round((1 - fog / 256) * opacity * 175);
  if (alpha <= 0) return;
  for (let y = Math.max(0, -y0); y < h && y + y0 < H; y++) {
    for (let x = Math.max(0, -x0); x < w && x + x0 < W; x++) {
      const index = d[y * w + x];
      if (!index) continue;
      const p = (y + y0) * W + x + x0;
      const edge = !x || x === w - 1 || !d[y * w + x - 1] || !d[y * w + x + 1] || !d[(y - 1) * w + x];
      const tint = edge ? CYAN : mixc(sprite.pint[index], CYAN, y % 3 ? 110 : 205);
      fb[p] = mixc(fb[p], tint, edge ? Math.round(alpha * 1.4) : alpha);
    }
  }
}
