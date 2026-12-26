#!/bin/bash
# compare.sh GAME RUN OUT - plays scenario.js in the browser and in RUN/sunstreak, and compares the pictures.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd) G=$1 R=$2 O=$3; mkdir -p "$O"; rm -f "$O"/{pc,web}.raw
{ cat <<'J'
const F = [], NAMES = [], timers = []; window.setTimeout = (f, ms) => { timers.push([Math.round(ms * .06), f]); }; globalThis.SHOT = n => { NAMES.push(n); F.push(new Uint8Array(fb.buffer.slice(0))); };
const TICK = n => { while (n-- > 0) { tick(); for (let i = timers.length - 1; i >= 0; i--) if (--timers[i][0] <= 0) timers.splice(i, 1)[0][1](); draw(); } };
J
cat "$H/scenario.js"; cat <<'J'
const o = new Uint8Array(F.length * 256000); F.forEach((f, i) => o.set(f, i * 256000)); let s = ''; for (let i = 0; i < o.length; i += 32766) s += btoa(String.fromCharCode.apply(null, o.subarray(i, i + 32766))); return { files: { 'web.raw': 'data:,' + s, 'names.json': 'data:,' + btoa(JSON.stringify(NAMES)) } };
J
} > "$O/web.js"
{ echo "nat.exactSizes(1); const TICK = n => { while (n-- > 0) natStep(1); }, SHOT = n => nat.dump('$O/pc.raw');"; cat "$H/scenario.js"; } > "$O/pc.js"
( node "$G/tools/page.mjs" "@$O/web.js" "$O/" | grep -v '^wrote' || true ) & ( cd "$R" && time SUNSTREAK_TEST="$O/pc.js" ./sunstreak ) & wait
node -e '
const fs = require("fs"), o = process.argv[1], a = fs.readFileSync(o + "/web.raw"), b = fs.readFileSync(o + "/pc.raw"), n = JSON.parse(fs.readFileSync(o + "/names.json")), Z = 256000, bad = []; console.log(a.length / Z, b.length / Z, "pictures");
for (let i = 0; i < Math.min(a.length, b.length) / Z; i++) { let c = 0; for (let p = i * Z; p < (i + 1) * Z; p += 4) if (Math.max(Math.abs(a[p] - b[p]), Math.abs(a[p + 1] - b[p + 1]), Math.abs(a[p + 2] - b[p + 2])) > 24) c++; bad.push([c / 640, i]); }
console.log(bad.map(([v, i]) => n[i] + " " + v.toFixed(2) + "%").join("  ")); bad.sort((x, y) => y[0] - x[0]);
const w = bad.slice(0, 6), im = Buffer.alloc(w.length * 200 * 640 * 3); w.forEach(([, i], r) => { [a, b].forEach((s, k) => { for (let y = 0; y < 200; y++) for (let x = 0; x < 320; x++) for (let c = 0; c < 3; c++) im[((r * 200 + y) * 640 + k * 320 + x) * 3 + c] = s[i * Z + (y * 320 + x) * 4 + c]; }); }); fs.writeFileSync(o + "/worst.ppm", Buffer.concat([Buffer.from(`P6 640 ${w.length * 200} 255\n`), im]));' "$O"
