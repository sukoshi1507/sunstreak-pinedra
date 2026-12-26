#!/bin/bash
# build.sh WORKDIR GAME - SUNSTREAK for the MiSTer, shown through the Pinedra GPU.
# WORKDIR has Pinedra Collection's runtime (its own build.sh WORKDIR puts it there) and the container image pinedra-arm exists.
# GAME is the browser game's folder. Its art is exported once with chromium (WORKDIR/sunstreak-data; delete it to export again).
# Out: WORKDIR/sunstreak-card/, the files as they go onto the MiSTer's card.
set -euo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
W=$(cd "${1:?WORKDIR}" && pwd) GAME=$(cd "${2:?GAME}" && pwd)
QUICKJS=f7a7f0748a4a9fa05e6efc3a2c9e5c6eaefaba7a   # quickjs-ng, MIT
[ -f "$W/runtime/lib/libSDL2-2.0.so.0" ] || { echo "no runtime in $W: run Pinedra Collection's build.sh $W first"; exit 1; }
if [ "$(git -C "$W/quickjs-ng" rev-parse HEAD 2>/dev/null)" != "$QUICKJS" ]; then
    rm -rf "$W/quickjs-ng" && git init -q "$W/quickjs-ng"
    git -C "$W/quickjs-ng" fetch -q --depth 1 https://github.com/quickjs-ng/quickjs.git "$QUICKJS" && git -C "$W/quickjs-ng" checkout -q FETCH_HEAD
fi
A=$W/sunstreak-data
if [ ! -f "$A/game.dat.gz" ] || [ ! -f "$A/audio.dat.gz" ] || [ ! -f "$A/sizes.dat.gz" ]; then
    T=100 "$HERE/tools/export.sh" "$GAME" "$A"; node "$HERE/tools/audio.cjs" "$GAME" "$A"
    gcc -O2 -w -I"$HERE/src" -o "$A/check" "$HERE/src/render.c" "$HERE/tools/check.c" -lm -lz -lpthread; "$A/check" "$A/game.dat" "$A/sizes.dat.gz" sizes; rm "$A/check"
    gzip -9n "$A/audio.dat"; gzip -9n "$A/game.dat"; rm -f "$A"/export-* "$A/ref.dat"
fi
rm -rf "$W/sunstreak-obj" && mkdir "$W/sunstreak-obj"
docker run --rm -u "$(id -u):$(id -g)" -v "$W:/w" -v "$HERE:/port:ro" -w /w/sunstreak-obj pinedra-arm bash -ec '
A="-mcpu=cortex-a9 -mfpu=neon -mfloat-abi=hard" C="arm-linux-gnueabihf-gcc -O2 -w -D_GNU_SOURCE -std=gnu11 -I/w/quickjs-ng"
for f in quickjs libregexp libunicode dtoa; do $C $A -c /w/quickjs-ng/$f.c & p="$p $!"; done
for f in main render synth; do $C $A -O3 -fno-math-errno -I/w/runtime/sdl2/include -I/w/runtime/sdl2/include/SDL2 -c /port/src/$f.c & p="$p $!"; done
for i in $p; do wait $i; done
arm-linux-gnueabihf-gcc -o sunstreak *.o -L/w/runtime/lib -Wl,-rpath-link,/w/runtime/lib -lSDL2 -l:libz.a -lm -ldl -lpthread -static-libgcc
arm-linux-gnueabihf-strip sunstreak'
C=$W/sunstreak-card G=$W/sunstreak-card/pinedra/sunstreak
rm -rf "$C"; mkdir -p "$G/data" "$C/pinedra/cores.d" "$C/_Pinedra Collection"
cp "$W/sunstreak-obj/sunstreak" "$HERE/run.sh" "$HERE/VERSION" "$G/"; cp "$W/quickjs-ng/LICENSE" "$G/LICENSE-QuickJS.txt"; chmod +x "$G/run.sh" "$G/sunstreak"
cp "$A/game.dat.gz" "$A/audio.dat.gz" "$A/sizes.dat.gz" "$G/data/"; node "$HERE/tools/bundle.mjs" "$GAME" "$A/mats.json" "$G/data/game.js"
echo 'p_Sunstreak|/media/fat/pinedra/sunstreak/run.sh' > "$C/pinedra/cores.d/sunstreak.txt"
printf '<mistergamedescription>\n  <rbf>%s</rbf>\n  <setname>p_Sunstreak</setname>\n</mistergamedescription>\n' 'pinedra/config/Pinedra Collection' > "$C/_Pinedra Collection/Sunstreak.mgl"
ls -l "$G" "$G/data"; du -sh "$C"
