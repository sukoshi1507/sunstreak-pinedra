#!/bin/bash
# Test either installed package. Optional third argument is a temporary ARM candidate.
set -euo pipefail
H=$(cd "$(dirname "$0")/.." && pwd)
host=root@${1:?HOST}
case ${2:-sd} in sd) suffix=;; hd) suffix=-hd;; *) exit 2;; esac
opts=(-o ConnectTimeout=8 -o StrictHostKeyChecking=yes)
if [[ -n ${SS_SOCKET:-} ]]; then opts+=(-S "$SS_SOCKET"); fi
remote() { ssh "${opts[@]}" "$host" "$@"; }
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
cp "${SS_SCENARIO:-$H/tools/tests/live.js}" "$T/live.js"

sed -e "s|^cd \"\$(dirname .*|cd /media/fat/pinedra/sunstreak$suffix \\|\\| exit 1|" -e 's|^export SUNSTREAK_SAVE=.*|export SUNSTREAK_SAVE=/tmp/sunlive/test.json|' "$H/run.sh" >"$T/run.sh"
if [[ -n ${3:-} ]]; then
  cp "$3" "$T/candidate"
  sed -i 's|exec "$PKG/sunstreak"|exec /tmp/sunlive/candidate|' "$T/run.sh"
fi
cat > "$T/start.sh" <<'START'
#!/bin/sh
export SUNSTREAK_BENCH=1 SUNSTREAK_STATS=1 SUNSTREAK_INIT=/tmp/sunlive/live.js
exec sh /tmp/sunlive/run.sh > /tmp/sunlive/log 2>&1
START
if [[ -n ${SS_GAME:-} ]]; then
  mkdir "$T/data"
  cp "$SS_GAME" "$T/data/game.js"
  if [[ -n ${SS_AUDIO:-} ]]; then cp "$SS_AUDIO" "$T/data/audio.dat.gz"; fi
  sed -i '/^cd "\$PKG\/data"/c for asset in "$PKG"/data/*.gz; do test -f "/tmp/sunlive/data/${asset##*/}" || ln -s "$asset" /tmp/sunlive/data/ || exit 1; done\ncd /tmp/sunlive/data || exit 1' "$T/run.sh"
fi
chmod +x "$T/start.sh"
echo 'p_Sunbench|/tmp/sunlive/start.sh' > "$T/core.txt"
printf '<mistergamedescription>\n  <rbf>pinedra/config/Pinedra Collection</rbf>\n  <setname>p_Sunbench</setname>\n</mistergamedescription>\n' > "$T/b.mgl"
tar -C "$T" -cf - . | remote '
set -e
[ "$(cat /tmp/CORENAME)" = MENU ] || { echo busy; exit 2; }
for f in /tmp/doujin.* /tmp/sunlive; do [ ! -e "$f" ] || { echo busy; exit 2; }; done
C=/media/fat/pinedra/cores.d/zz_sunbench.txt
M="/media/fat/_Pinedra Collection/zz_sunbench.mgl"
test ! -e "$C" && test ! -e "$M" || exit 2
available=$(sed -n "s/^MemAvailable: *\([0-9]*\).*/\1/p" /proc/meminfo)
[ "${available:-0}" -ge 245760 ] || { echo "MiSTer low memory"; exit 2; }
# Redirect inside the timed process. Opening a FIFO without a reader
# can itself block, even when the game has already returned to MENU.
command -v timeout >/dev/null || exit 2
load_if_current() {
  timeout -s KILL 4 sh -c "
    [ \"\$(cat /tmp/CORENAME)\" = \"\$1\" ] || exit 2
    echo \"load_core \$2\" > /dev/MiSTer_cmd
  " sh "$1" "$2"
}
mkdir /tmp/sunlive
cleanup() {
  set +e
  # The host quits at END_BENCH. Give Pinedra time to restore its menu.
  if [ "$(cat /tmp/CORENAME)" = p_Sunbench ]; then
    sleep 4
    if [ "$(cat /tmp/CORENAME)" = p_Sunbench ]; then
      load_if_current p_Sunbench /media/fat/menu.rbf
      sleep 4
    fi
  fi
  if [ "$(cat /tmp/CORENAME)" = p_Sunbench ]; then
    echo "Sunbench still active, keeping temporary files" >&2
    exit 3
  fi
  rm -f "$C" "$M"
  rm -rf /tmp/sunlive
}
trap cleanup EXIT
tar -B -xof - -C /tmp/sunlive
cd /tmp/sunlive
cp core.txt "$C"; cp b.mgl "$M"
test "$(cat /tmp/CORENAME)" = MENU || exit 2
load_if_current MENU "$M"
for i in $(seq 1 100); do
  sleep 1
  if [ -f log ] && grep -q END_BENCH log; then break; fi
  if [ "$i" = 19 ]; then free -m; fi
  if [ "$i" -gt 8 ] && [ "$(cat /tmp/CORENAME)" != p_Sunbench ]; then break; fi
done
cat log
grep -q END_BENCH log'
