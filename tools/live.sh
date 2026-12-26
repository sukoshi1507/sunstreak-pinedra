#!/bin/bash
# live.sh HOST [SECONDS] - plays the installed game on the MiSTer's screen by itself (tests/live.js) under a temporary name, and
# prints its speed. Only from the MiSTer's menu; the installed files and the saved scores stay as they are.
set -euo pipefail
H=$(cd "$(dirname "$0")/.." && pwd) HOST=root@$1 N=${2:-36}; T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/sunlive"; L=$T/sunlive
[ "$(ssh "$HOST" cat /tmp/CORENAME)" = MENU ] || { echo "the MiSTer is not at its menu: nothing done"; exit 1; }
cp "$H/tools/tests/live.js" "$H/tools/tests/who.py" "$L/"
sed -e 's|^cd "$(dirname "$0")".*|cd /media/fat/pinedra/sunstreak \|\| exit 1|' -e '/SUNSTREAK_SAVE=/s|"$D/|"/tmp/sunlive/|' "$H/run.sh" > "$L/run.sh"
printf '#!/bin/sh\nexport SUNSTREAK_STATS=1 SUNSTREAK_INIT=/tmp/sunlive/live.js\nexec sh /tmp/sunlive/run.sh > /tmp/sunlive/log 2>&1\n' > "$L/start.sh"; chmod +x "$L"/*.sh
echo 'p_Sunbench|/tmp/sunlive/start.sh' > "$L/core.txt"; printf '<mistergamedescription>\n  <rbf>pinedra/config/Pinedra Collection</rbf>\n  <setname>p_Sunbench</setname>\n</mistergamedescription>\n' > "$L/b.mgl"
tar -C "$T" -cf - sunlive | ssh "$HOST" 'rm -rf /tmp/sunlive; tar xf - --no-same-owner -C /tmp; C=/media/fat/pinedra/cores.d/zz_sunbench.txt; M="/media/fat/_Pinedra Collection/zz_sunbench.mgl"; cp /tmp/sunlive/core.txt $C; cp /tmp/sunlive/b.mgl "$M"
echo "load_core $M" > /dev/MiSTer_cmd; sleep 14; python3 /tmp/sunlive/who.py; sleep '$((N > 20 ? N - 20 : 1))'; cat /tmp/sunlive/log; echo "load_core /media/fat/menu.rbf" > /dev/MiSTer_cmd; sleep 3; rm -rf $C "$M" /tmp/sunlive'
