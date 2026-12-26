#!/bin/bash
# build-pc.sh WORKDIR GAME - the same program for this PC, in WORKDIR/sunstreak-pc (run build.sh once first: it makes the data and fetches QuickJS).
# Play: cd WORKDIR/sunstreak-pc && SUNSTREAK_SAVE=save.json ./sunstreak
set -euo pipefail
H=$(cd "$(dirname "$0")/.." && pwd) W=$(cd "$1" && pwd) G=$(cd "$2" && pwd); P=$W/sunstreak-pc; mkdir -p "$P/obj"
[ -f "$W/sunstreak-data/sizes.dat.gz" ] && [ -d "$W/quickjs-ng" ] || { echo "run build.sh first"; exit 1; }
C="gcc -O2 -D_GNU_SOURCE -std=gnu11 -I$W/quickjs-ng"; p=
for f in quickjs libregexp libunicode dtoa; do [ -f "$P/obj/$f.o" ] || { $C -w -c "$W/quickjs-ng/$f.c" -o "$P/obj/$f.o" & p="$p $!"; }; done
for f in main render synth; do $C -Wall -Wno-parentheses -Wno-misleading-indentation -Wno-format-truncation $(pkg-config --cflags sdl2) -c "$H/src/$f.c" -o "$P/obj/$f.o" & p="$p $!"; done
for i in $p; do wait $i; done
gcc -o "$P/sunstreak" "$P"/obj/*.o $(pkg-config --libs sdl2) -lz -lm -lpthread -ldl
cp "$W"/sunstreak-data/*.dat.gz "$P/"; node "$H/tools/bundle.mjs" "$G" "$W/sunstreak-data/mats.json" "$P/game.js"; echo "$P/sunstreak"
