#!/bin/bash
# Test both directions of SD/HD save and replay sharing.
set -euo pipefail
H=$(cd "$(dirname "$0")" && pwd)
W=$(cd "${1:?WORKDIR}" && pwd)
D=$(mktemp -d)
trap 'rm -rf "$D"' EXIT
for s in '' -hd; do
  export SUNSTREAK_SAVE="$D/check$s.json"
  (cd "$W/sunstreak-pc$s"; SUNSTREAK_SAVE="$D/rival$s.json" SUNSTREAK_TEST="$H/tests/rival.js" ./sunstreak)
  (cd "$W/sunstreak-pc$s"; SUNSTREAK_TEST="$H/tests/arcade.js" ./sunstreak)
  if [[ -z $s ]]; then other=-hd; else other=; fi
  (cd "$W/sunstreak-pc$other"; SUNSTREAK_TEST="$H/tests/reload.js" ./sunstreak)
done
