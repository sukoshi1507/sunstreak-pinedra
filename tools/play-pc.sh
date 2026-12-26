#!/bin/bash
# Keep PC tests and records away from the files staged for MiSTer.
set -euo pipefail
case "${2:-}" in
  '') suffix= ;;
  --hd) suffix=-hd ;;
  *) echo "usage: $0 WORKDIR [--hd]" >&2; exit 2 ;;
esac
work=$(cd "${1:?WORKDIR}" && pwd)
export SUNSTREAK_SAVE=${SUNSTREAK_SAVE:-"$work/sunstreak-pc/save.json"}
mkdir -p "$(dirname "$SUNSTREAK_SAVE")"
cd "$work/sunstreak-pc$suffix"
exec ./sunstreak
