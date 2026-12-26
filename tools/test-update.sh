#!/bin/bash
# test-update.sh WORKDIR/sunstreak-pc[-hd]
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd)
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
cd "$1"
export SUNSTREAK_SAVE="$D/sunstreak.json"
echo '{"reached":4,"crt":1,"mus":6,"sfx":7,"scores":[["ACE",7012345,5],["SHI",3500000,6],["BA!",2200000,4],["DOG",1200000,3],["CAR",500000,1]]}' > "$SUNSTREAK_SAVE"
cp "$SUNSTREAK_SAVE" "$D/before.json"
SUNSTREAK_TEST="$H/tests/sprint.js" ./sunstreak
node - "$D" <<'JS'
const dir = process.argv[2], a = require(dir + '/before.json'), b = require(dir + '/sunstreak.json');
for (const k in a) require('node:assert/strict').deepEqual(b[k], a[k]);
if (Object.keys(b.sprints).length !== 8) throw Error('missing records');
JS
echo "if (!Array.from({ length: 8 }, (_, st) => sprintBest(st)).every(t => t > 3000)) throw Error('reload');" > "$D/read.js"
SUNSTREAK_TEST="$D/read.js" ./sunstreak
echo 'Campaign, settings and eight Sprint records OK'
