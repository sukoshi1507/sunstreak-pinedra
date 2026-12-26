#!/bin/bash
# Sourced by both builds. Keep the two artwork formats and cached sprite widths separate.
case "${SUNSTREAK_HD:-0}" in
  0) SUFFIX=; CORE=p_Sunstreak; NAME=Sunstreak ;;
  1) SUFFIX=-hd; CORE=p_SunstreakHD; NAME="Sunstreak HD" ;;
  *) echo "SUNSTREAK_HD must be 0 or 1" >&2; exit 1 ;;
esac
export SUNSTREAK_HD=${SUNSTREAK_HD:-0}
A=$W/sunstreak-data$SUFFIX
mkdir -p "$A"
# Stage assets together so an interrupted export cannot destroy the previous build.
(
  tmp=$(mktemp -d "$A/stage.XXXXXX")
  trap 'rm -rf "$tmp"' EXIT
  if [[ ! -s "$A/game.dat.gz" || ! -s "$A/sizes.dat.gz" || ! -s "$A/mats.json" || ${SUNSTREAK_REEXPORT:-0} == 1 ]]; then
    T=${T:-180} "$HERE/tools/export.sh" "$GAME" "$tmp"
    gcc -O2 -DSUNSTREAK_HD="$SUNSTREAK_HD" -I"$HERE/src" -o "$tmp/check" "$HERE/src/render.c" "$HERE/tools/check.c" -lm -lz -lpthread
    "$tmp/check" "$tmp/game.dat" "$tmp/sizes.dat.gz" sizes
    gzip -9n "$tmp/game.dat"
    mv "$tmp/game.dat.gz" "$tmp/sizes.dat.gz" "$tmp/mats.json" "$A/"
  fi
  # The song list is small and may have changed even if all artwork is unchanged.
  node "$HERE/tools/audio.cjs" "$GAME" "$tmp"
  gzip -9n "$tmp/audio.dat"
  mv "$tmp/audio.dat.gz" "$A/"
)
