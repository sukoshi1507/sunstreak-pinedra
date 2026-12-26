#!/bin/bash
# compare.sh GAME RUN OUT [web|native] - run both by default, or keep the web reference for repeated native builds.
# SUNSTREAK_HD=1 selects 640x360. Use a separate OUT per resolution.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd) G=$1 R=$2 mode=${4:-both}
mkdir -p "$3"; O=$(cd "$3" && pwd)
case $mode in both|web|native) ;; *) echo "expected web or native" >&2; exit 2;; esac
if [[ ${SUNSTREAK_HD:-0} == 1 ]]; then W=640; Y=360; else W=320; Y=200; fi
# Include the scenario, browser code and test harness in the reference signature.
signature=$({ echo "$W $Y"; cat "$H/scenario.js" "$H/compare.sh" "$G/index.html"; } | sha256sum)
web() {
    rm -f "$O"/{web.raw,names.json,web.sha256}
    {
    if [[ $W == 640 ]]; then echo 'setMode(1);'; fi
    cat <<'J'
// The native build has every angle in memory. Avoid timing-dependent fallback rotations in Chromium.
if (HD) trafficView = trafficSprite;
// Compare identical wording for the two platform-specific settings. Keep the actual menu geometry.
const browserText = text;
text = (label, x, y, ...rest) => {
  if (typeof label === 'string' && label.startsWith('RESOLUTION  ')) label = 'JUKEBOX  < 01 >';
  if (typeof label === 'string' && label.startsWith('CRT DISPLAY  ')) {
    label = label.replace('CRT DISPLAY', 'SOFT DISPLAY');
    if (G.state === 'title') x -= 3;
  }
  return browserText(label, x, y, ...rest);
};
const F = [], NAMES = [], timers = [];
window.setTimeout = (f, ms) => { timers.push([Math.round(ms * .06), f]); };
const SHOT = n => { NAMES.push(n); F.push(new Uint8Array(fb.buffer.slice(0))); };
const TICK = n => { while (n-- > 0) { tick(); for (let i = timers.length - 1; i >= 0; i--) if (--timers[i][0] <= 0) timers.splice(i, 1)[0][1](); draw(); } };
J
    cat "$H/scenario.js"
    cat <<'J'
let s = '';
const raw = new Uint8Array(F.length * W * H * 4); F.forEach((f, i) => raw.set(f, i * f.length));
for (let i = 0; i < raw.length; i += 32766) s += btoa(String.fromCharCode.apply(null, raw.subarray(i, i + 32766)));
return { files: { 'web.raw': 'data:,' + s, 'names.json': 'data:,' + btoa(JSON.stringify(NAMES)) } };
J
    } > "$O/web.js"
    HASH='#dev' T=${T:-300} node "$G/tools/page.mjs" "@$O/web.js" "$O/"
    [[ -s "$O/names.json" && -s "$O/web.raw" ]] || { echo "Missing browser reference" >&2; exit 1; }
    echo "$signature" > "$O/web.sha256"
}
native() {
    rm -f "$O/pc.raw"
    {
    echo 'nat.exactSizes(1); const TICK = n => { while (n-- > 0) natStep(1); };'
    node -e 'console.log("const SHOT = n => nat.dump(" + JSON.stringify(process.argv[1]) + ");")' "$O/pc.raw"
    cat "$H/scenario.js"
    } > "$O/pc.js"
    (cd "$R" && env -u SUNSTREAK_SAVE SUNSTREAK_TEST="$O/pc.js" ./sunstreak)
}
case $mode in
    web) web; exit 0 ;;
    native) [[ -s "$O/web.sha256" && $(cat "$O/web.sha256") == "$signature" ]] || { echo "Missing or stale web reference, run web first" >&2; exit 1; }
        native ;;
    both) web & pid=$!; native & pc=$!
        failed=0; wait "$pid" || failed=1; wait "$pc" || failed=1
        if (( failed )); then exit 1; fi ;;
esac
node - "$O" "$W" "$Y" <<'J'
const fs = require('fs'), [o, width, height] = process.argv.slice(2);
const W = +width, H = +height, Z = W * H * 4;
const a = fs.readFileSync(o + '/web.raw'), b = fs.readFileSync(o + '/pc.raw'), n = JSON.parse(fs.readFileSync(o + '/names.json'));
console.log(a.length / Z, b.length / Z, 'pictures', W, H);
if (!n.length || a.length !== Z * n.length || b.length !== a.length) throw Error('Wrong frame size or incomplete scenario');
const bad = n.map((name, i) => {
  let c = 0;
  for (let p = i * Z; p < (i + 1) * Z; p += 4)
    if (Math.max(Math.abs(a[p] - b[p]), Math.abs(a[p + 1] - b[p + 1]), Math.abs(a[p + 2] - b[p + 2])) > 24) c++;
  return [100 * c / (W * H), i];
});
console.log(bad.map(([v, i]) => n[i] + ' ' + v.toFixed(2) + '%').join('  '));
bad.sort((x, y) => y[0] - x[0]);
const w = bad.slice(0, 6), im = Buffer.alloc(w.length * H * W * 2 * 3);
w.forEach(([, i], r) => [a, b].forEach((s, k) => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let c = 0; c < 3; c++)
    im[((r * H + y) * 2 * W + k * W + x) * 3 + c] = s[i * Z + (y * W + x) * 4 + c];
}));
fs.writeFileSync(o + '/worst.ppm', Buffer.concat([Buffer.from(`P6 ${2 * W} ${w.length * H} 255\n`), im]));
console.log('Worst:', n[bad[0][1]], bad[0][0].toFixed(2) + '%');
if (bad[0][0] >= 1) process.exitCode = 1;
J
