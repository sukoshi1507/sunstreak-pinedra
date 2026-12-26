#!/bin/bash
# deploy.sh WORKDIR HOST [--hd] — install only the requested package, never launch a core.
set -euo pipefail
case "${3:-}" in
    '') id=sunstreak ;;
    --hd) id=sunstreak-hd ;;
    *) echo "usage: $0 WORKDIR HOST [--hd]" >&2; exit 2 ;;
esac
C=$(cd "${1:?WORKDIR}/sunstreak-card${id#sunstreak}" && pwd)
HOST=${2:?HOST}
for f in run.sh VERSION sunstreak data/{game.js,game.dat.gz,audio.dat.gz,sizes.dat.gz}; do
    test -s "$C/pinedra/$id/$f" || { echo "missing $id/$f" >&2; exit 1; }
done
tar -b 2048 -C "$C" -cf - pinedra "_Pinedra Collection" | ssh "root@$HOST" "set -e
[ -f /media/fat/pinedra/pinedrad.sh ] || { echo 'no Pinedra Collection on this MiSTer'; exit 1; }
[ \"\$(cat /tmp/CORENAME)\" = MENU ] && [ -z \"\$(pidof sunstreak)\" ] || { echo 'MiSTer busy'; exit 1; }
for d in /tmp/doujin.* /tmp/sunlive; do [ ! -e \"\$d\" ] || { echo 'another test is active'; exit 1; }; done
tar -B -b 2048 -xof - -C /media/fat; sync
echo \"$id \$(cat /media/fat/pinedra/$id/VERSION) installed\""
