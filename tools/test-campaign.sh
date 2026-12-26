#!/bin/bash
# Finish all eight worlds, then reopen the real save with the other edition.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd)
W=$(cd "${1:?WORKDIR}" && pwd)
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
cat >"$D/read.js" <<'JS'
const row = store.d.scores[0];
if (store.d.reached !== 7 || row[0] !== 'AAA' || row[1] < 5000000 || row[2] !== 9)
  throw Error('missing campaign victory');
store.d.mus=3;
store.save();
if(store.warning) throw Error(store.warning);
nat.print('ALL CLEAR',W,row[1]);
JS
for s in '' -hd; do
  export SUNSTREAK_SAVE="$D/check$s.json"
  (cd "$W/sunstreak-pc$s"; SUNSTREAK_TEST="$H/tests/campaign.js" ./sunstreak)
  cp "$SUNSTREAK_SAVE" "$D/before.json"
  if [[ -z $s ]]; then other=-hd; else other=; fi
  (cd "$W/sunstreak-pc$other"; SUNSTREAK_TEST="$D/read.js" ./sunstreak)
  node - "$D/before.json" "$SUNSTREAK_SAVE" <<'JS'
const a=require(process.argv[2]), b=require(process.argv[3]);
require('node:assert/strict').deepEqual(b,{...a,mus:3});
JS
done
