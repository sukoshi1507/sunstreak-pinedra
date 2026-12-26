#!/bin/bash
# build.sh WORKDIR GAME - SUNSTREAK for the MiSTer, shown through the Pinedra GPU.
# WORKDIR has Pinedra Collection's runtime (its own build.sh WORKDIR puts it there) and the container image pinedra-arm exists.
# GAME is the browser game's folder. Its art is exported once with chromium (WORKDIR/sunstreak-data; SUNSTREAK_REEXPORT=1 to export again).
# Out: WORKDIR/sunstreak-card/, the files as they go onto the MiSTer's card.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
W=$(cd "${1:?WORKDIR}" && pwd) GAME=$(cd "${2:?GAME}" && pwd)
. "$HERE/tools/data.sh"
[[ ${SUNSTREAK_DATA_ONLY:-0} == 1 ]] && exit 0
QUICKJS=f7a7f0748a4a9fa05e6efc3a2c9e5c6eaefaba7a   # quickjs-ng, MIT
[ -f "$W/runtime/lib/libSDL2-2.0.so.0" ] || { echo "no runtime in $W: run Pinedra Collection's build.sh $W first"; exit 1; }
if [ "$(git -C "$W/quickjs-ng" rev-parse HEAD 2>/dev/null)" != "$QUICKJS" ]; then
    rm -rf "$W/quickjs-ng" && git init -q "$W/quickjs-ng"
    git -C "$W/quickjs-ng" fetch -q --depth 1 https://github.com/quickjs-ng/quickjs.git "$QUICKJS" && git -C "$W/quickjs-ng" checkout -q FETCH_HEAD
fi
rm -rf "$W/sunstreak-obj$SUFFIX" && mkdir "$W/sunstreak-obj$SUFFIX"
docker run --rm -e SUNSTREAK_HD -u "$(id -u):$(id -g)" -v "$W:/w" -v "$HERE:/port:ro" -w "/w/sunstreak-obj$SUFFIX" pinedra-arm bash -ec '
A="-mcpu=cortex-a9 -mfpu=neon -mfloat-abi=hard" C="arm-linux-gnueabihf-gcc -O2 -w -D_GNU_SOURCE -std=gnu11 -I/w/quickjs-ng"
for f in quickjs libregexp libunicode dtoa; do $C $A -c /w/quickjs-ng/$f.c & p="$p $!"; done
for f in main render synth; do $C $A -DSUNSTREAK_HD="$SUNSTREAK_HD" -O3 -fno-math-errno -I/w/runtime/sdl2/include -I/w/runtime/sdl2/include/SDL2 -c /port/src/$f.c & p="$p $!"; done
for i in $p; do wait $i; done
arm-linux-gnueabihf-gcc -o sunstreak *.o -L/w/runtime/lib -Wl,-rpath-link,/w/runtime/lib -lSDL2 -l:libz.a -lm -ldl -lpthread -static-libgcc
arm-linux-gnueabihf-strip sunstreak'
C=$W/sunstreak-card$SUFFIX G=$W/sunstreak-card$SUFFIX/pinedra/sunstreak$SUFFIX
rm -rf "$C"; mkdir -p "$G/data" "$C/pinedra/cores.d" "$C/_Pinedra Collection"
cp "$W/sunstreak-obj$SUFFIX/sunstreak" "$HERE/run.sh" "$HERE/VERSION" "$G/"; cp "$W/quickjs-ng/LICENSE" "$G/LICENSE-QuickJS.txt"; chmod +x "$G/run.sh" "$G/sunstreak"
cp "$A/game.dat.gz" "$A/audio.dat.gz" "$A/sizes.dat.gz" "$G/data/"; node "$HERE/tools/bundle.mjs" "$GAME" "$A/mats.json" "$G/data/game.js"
echo "$CORE|/media/fat/pinedra/sunstreak$SUFFIX/run.sh" > "$C/pinedra/cores.d/sunstreak$SUFFIX.txt"
printf '<mistergamedescription>\n  <rbf>%s</rbf>\n  <setname>%s</setname>\n</mistergamedescription>\n' 'pinedra/config/Pinedra Collection' "$CORE" > "$C/_Pinedra Collection/$NAME.mgl"
ls -l "$G" "$G/data"; du -sh "$C"
