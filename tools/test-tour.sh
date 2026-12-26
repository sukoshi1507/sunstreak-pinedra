#!/bin/bash
# Tester les huit itinéraires puis rouvrir le profil dans l’autre résolution.
# Les deux exécutables lisent un fichier jetable, jamais le profil du joueur.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd)
W=$(cd "${1:?WORKDIR}" && pwd)
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
cat >"$D/read.js" <<'JS'
const records=Array.from({length:8},(_,i)=>tourBest(i));
if(records.some(s=>!s))throw Error('missing route');
store.d.mus=3;
store.save();
if(store.warning) throw Error(store.warning);
nat.print('TOUR_RELOAD_OK',W,records.length);
JS
for s in '' -hd; do
  export SUNSTREAK_SAVE="$D/check$s.json"
  (cd "$W/sunstreak-pc$s"; SUNSTREAK_TEST="$H/tests/tour.js" ./sunstreak)
  cp "$SUNSTREAK_SAVE" "$D/before.json"
  if [[ -z $s ]]; then other=-hd; else other=; fi
  (cd "$W/sunstreak-pc$other"; SUNSTREAK_TEST="$D/read.js" ./sunstreak)
  node - "$D/before.json" "$SUNSTREAK_SAVE" <<'JS'
const a=require(process.argv[2]), b=require(process.argv[3]);
require('node:assert/strict').deepEqual(b,{...a,mus:3});
JS
  (cd "$W/sunstreak-pc$s"; SUNSTREAK_SAVE="$D/drive$s.json" SUNSTREAK_TEST="$H/tests/tour-drive.js" ./sunstreak)
done
