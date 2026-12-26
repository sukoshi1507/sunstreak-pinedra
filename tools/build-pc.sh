#!/bin/bash
# build-pc.sh WORKDIR GAME - the same program for this PC, in WORKDIR/sunstreak-pc (needs QuickJS in WORKDIR/quickjs-ng).
# Play: cd WORKDIR/sunstreak-pc && SUNSTREAK_SAVE=save.json ./sunstreak
set -euo pipefail
HERE=$(cd "$(dirname "$0")/.." && pwd) W=$(cd "$1" && pwd) GAME=$(cd "$2" && pwd)
[ -d "$W/quickjs-ng" ] || { echo "run build.sh first to install QuickJS"; exit 1; }
. "$HERE/tools/data.sh"
P=$W/sunstreak-pc$SUFFIX; mkdir -p "$P/obj"
C="gcc -O2 -D_GNU_SOURCE -std=gnu11 -I$W/quickjs-ng"; p=
for f in quickjs libregexp libunicode dtoa; do [ -f "$P/obj/$f.o" ] || { $C -w -c "$W/quickjs-ng/$f.c" -o "$P/obj/$f.o" & p="$p $!"; }; done
for f in main render synth; do $C -DSUNSTREAK_HD="$SUNSTREAK_HD" -Wall -Wno-parentheses -Wno-misleading-indentation -Wno-format-truncation $(pkg-config --cflags sdl2) -c "$HERE/src/$f.c" -o "$P/obj/$f.o" & p="$p $!"; done
for i in $p; do wait $i; done
gcc -o "$P/sunstreak" "$P"/obj/*.o $(pkg-config --libs sdl2) -lz -lm -lpthread -ldl
cp "$A"/*.dat.gz "$P/"; node "$HERE/tools/bundle.mjs" "$GAME" "$A/mats.json" "$P/game.js"; echo "$P/sunstreak"
