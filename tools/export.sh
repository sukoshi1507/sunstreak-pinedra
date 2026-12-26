#!/bin/bash
# export.sh GAME OUT - runs export.js in the browser game (GAME: its folder) in parallel parts; writes OUT/game.dat and OUT/ref.dat.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd) G=$1 O=$2 N=${SPARTS:-4}; HD=${SUNSTREAK_HD:-0}
[[ "$HD" = 0 || "$HD" = 1 ]] || { echo "SUNSTREAK_HD must be 0 or 1" >&2; exit 1; }
mkdir -p "$O"; rm -f "$O"/{head,count,props,spr*}.bin
one() { { echo "const PART = '$1', SPARTS = $N; if ($HD) setMode(1);"; cat "$H/export.js"; } > "$O/export-$1.js"; s=$SECONDS; node "$G/tools/page.mjs" "@$O/export-$1.js" "$O/" > "$O/export-$1.log" 2>&1; echo "$1: $((SECONDS - s)) s $(grep -vc '^wrote' "$O/export-$1.log" || true) problem(s)"; }
for p in head ref $(seq 0 $((N - 1))); do one "$p" & done; wait
node -e '
const fs = require("fs"), o = process.argv[1], n = +process.argv[2], rd = f => fs.readFileSync(o + "/" + f), c = rd("count.bin").readInt32LE(0), S = [];
for (let i = 0; i < n; i++) { const b = rd("spr" + i + ".bin"); for (let p = 0; p < b.length;) { const q = b.readInt32LE(p), l = b.readInt32LE(p + 4); S[q] = b.subarray(p + 8, p + 8 + l); p += 8 + l; } }
for (let i = 0; i < c; i++) if (!S[i]) throw Error("sprite " + i + " is missing");
fs.writeFileSync(o + "/game.dat", Buffer.concat([rd("head.bin"), rd("count.bin"), ...S, rd("props.bin")])); console.log(c, "sprites");' "$O" "$N"
rm -f "$O"/{head,count,props,spr*}.bin
