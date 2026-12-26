#!/bin/bash
# Keep the existing profile and its ghost intact when a new time cannot be saved.
set -euo pipefail
w=$(cd "${1:?WORKDIR}" && pwd)
d=$(mktemp -d)
trap 'rm -rf "$d"' EXIT
for suffix in '' -hd; do
  cd "$w/sunstreak-pc$suffix"
  export SUNSTREAK_SAVE="$d/record$suffix.json"
  printf '%s' '{"sprints":{"0":4500},"mus":3,"custom":25}' >"$SUNSTREAK_SAVE"
  cp "$SUNSTREAK_SAVE" "$d/original"
  printf '%s' 'old replay' >"$SUNSTREAK_SAVE.ghost0"
  mkdir "$SUNSTREAK_SAVE.new"
  cat >"$d/check.js" <<'JS'
startSprint(0); G.auto=1;
for(let n=0;n<110 && G.state!=='result';n++) natStep(60);
if(!G.sprint.record || store.warning!=='PROGRESS NOT SAVED') throw Error('missing warning');
if(!readGhost(0,sprintBest(0))) throw Error('missing session ghost');
toTitle();
if(store.warning!=='PROGRESS NOT SAVED') throw Error('premature success');
nat.print('Failed write handled', W);
JS
  SUNSTREAK_TEST="$d/check.js" ./sunstreak
  cmp "$SUNSTREAK_SAVE" "$d/original"
  test "$(cat "$SUNSTREAK_SAVE.ghost0")" = 'old replay'
  rmdir "$SUNSTREAK_SAVE.new"
  cat >"$d/retry.js" <<'JS'
const write=localStorage.setItem;
let denied='sunstreak';
localStorage.setItem=(key,value)=>{if(key===denied) throw Error('full');write(key,value);};
startSprint(0); G.auto=1;
for(let n=0;n<110 && G.state!=='result';n++) natStep(60);
denied=ghostKey(0);
toTitle();
if(store.warning!=='REPLAY NOT SAVED')throw Error('missing ghost warning');
denied=null;toTitle();
if(store.warning || !readGhost(0,sprintBest(0))) throw Error('retry');
nat.print('Retry OK',W);
JS
  SUNSTREAK_TEST="$d/retry.js" ./sunstreak
  node - "$SUNSTREAK_SAVE" <<'JS'
const file=process.argv[2],d=require(file),g=JSON.parse(require('fs').readFileSync(file+'.ghost0'));
if(d.custom!==25||d.mus!==3||d.sprints[0]!==g.frames||g.frames>=4500)throw Error('inconsistent profile');
JS
done
