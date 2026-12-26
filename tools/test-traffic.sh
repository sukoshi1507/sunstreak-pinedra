#!/bin/bash
# Compare two native PC builds with the same resolution and audio assets.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
old=$(cd "${1:?original PC directory}" && pwd)
new=$(cd "${2:?candidate PC directory}" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for test in font traffic; do
  for build in old new; do
    (cd "${!build}" && env -u SUNSTREAK_SAVE SUNSTREAK_TEST="$here/tests/$test.js" ./sunstreak) >"$tmp/$build.log" 2>&1
    grep -v '^ms ' "$tmp/$build.log" >"$tmp/$build.out"
    if [[ $test == traffic ]]; then
      grep -q '^drive 5400 ' "$tmp/$build.out"
      echo "$build $(grep '^ms ' "$tmp/$build.log")"
    else
      test "$(grep -c '^Font ' "$tmp/$build.out")" -eq 4
    fi
  done
  diff -u "$tmp/old.out" "$tmp/new.out"
  echo "$test matches"
done
