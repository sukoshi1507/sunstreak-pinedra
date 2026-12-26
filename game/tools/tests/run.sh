#!/bin/bash
# tools/tests/run.sh        320x200 regression (331 frames, pixel hashes), then HD timing, headless
# tools/tests/run.sh live   the real page on the GPU: switch to HD, load, race for 12 s
# tools/tests/run.sh save   accept the current 320x200 pictures as the new reference
cd "$(dirname "$0")/../.."; node build.mjs; D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
if [ "$1" = live ]; then GPU=1 HASH= T=50 node tools/page.mjs @tools/tests/hd-live.js "$D/x" 1920x1080; exit; fi
T=100 node tools/page.mjs @tools/tests/regress.js "$D/x" > "$D/now.txt"; tail -1 "$D/now.txt" > "$D/now.json"
if [ "$1" = save ]; then cp "$D/now.json" tools/tests/regress.json; echo saved; exit; fi
node -e 'const f=require("fs"),r=p=>JSON.parse(f.readFileSync(p));let a=r("tools/tests/regress.json"),b;try{b=r(process.argv[1])}catch(e){console.log(f.readFileSync(process.argv[2],"utf8").slice(0,800));process.exit(1)}const d=a.map((x,i)=>x===b[i]?-1:i).filter(i=>i>=0);console.log("320x200:",b.length,"frames,",d.length,"different",d.slice(0,20).join(" "));process.exit(d.length||a.length!==b.length?1:0)' "$D/now.json" "$D/now.txt" || exit 1
echo "HD drawing time, ms per frame, 1500 frames in stages 1, 6 and 7:"; T=80 node tools/page.mjs @tools/tests/hd-perf.js "$D/x"
