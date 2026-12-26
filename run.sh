#!/bin/sh
# SUNSTREAK on the Pinedra GPU (the Pinedra core loaded). The game's files come with the program, in data/. Scores and settings
# (sunstreak.json) go to the game's data folder, games/pinedra/sunstreak on the drive Pinedra Collection uses.
cd "$(dirname "$0")" || exit 1
PKG=$PWD
export LD_LIBRARY_PATH=/media/fat/pinedra/lib
# The two launchers share game progress and settings.
export PND_GAME=sunstreak
[ -f /media/fat/pinedra/settings.sh ] && . /media/fat/pinedra/settings.sh "$PND_GAME"
[ "${pnd_data_ok-1}" ] || exit 1
D=${pnd_data:-/media/fat/games/pinedra/sunstreak}
mkdir -p "$D" || exit 1
export SUNSTREAK_SAVE="$D/sunstreak.json"
export PND_MODE="${PND_MODE:-${pnd_w:-640}x${pnd_h:-480}}"
[ "${pnd_fps:-0}" = 1 ] && export PND_HUD="${PND_HUD-1}"
cd "$PKG/data" || { echo "SUNSTREAK's files are not in $PKG/data" >&2; exit 1; }
exec "$PKG/sunstreak" "$@"
