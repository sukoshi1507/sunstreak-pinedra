# SUNSTREAK for the MiSTer (Pinedra) · 1.0

SUNSTREAK runs its browser game logic in QuickJS. Native C code draws the road and sprites, renders the FM soundtrack and handles SDL2 input and display.

## Play

Use the stick or D-pad to steer, A or R for gas, B, X or L to brake, Start to pause and Select to go back. Choose Sprint to race one 4.3 km sector without traffic. Left and Right select any of the eight worlds. Press A at the finish to retry.

Choose **Start Game** on Azure Coast for the cassette intro. Hold A or R through the four-second countdown to accelerate at the green light. Press A again to switch to the grid view without changing the start time. Sprint and the bonus stages keep their standard starts.

Choose **Jukebox** to preview all ten tracks with Left, Right or A. Leave the row to return to the title song. **Soft Display** toggles the SDL smoothing filter.

The standard build renders at 320 × 200. The HD build renders at 640 × 360 and has its own menu entry. Both use the same local scores, settings and Sprint records on MiSTer.

## Bonus arcade

Press Up once from START GAME to reach BONUS. Select with Left and Right, then press A. Start pauses, Select backs out. The two flying stages use the stick or D-pad with automatic fire. Four consecutive kills unlock triple fire. Convoy Express challenges you to pass twelve trucks before the tunnel. In Sun Chaser, gold gates increase the multiplier and blue gates preserve it. Rival races your best Sprint ghost in the selected Sprint world. Your first run sets the time to beat.

Skim a shot with your wings while unshielded for 150 points. In Sun Chaser, use the white marker to line up with the gates. The yellow arrow previews the following gold gate. Select a bonus to see the medal earned by your best score and the next target. Existing scores count.

In Convoy Express, accelerate directly behind a truck for half a second and pull out before contact. A clean pass earns 250 extra points, which stack with a close pass. Rival shows three sector times, then the time gained or lost per sector against your ghost.

Both editions share records and up to eight optional ghost files beside the regular save. The first four bonuses have their own scores. Run `tools/test-arcade.sh ../work` to check SD and HD replay compatibility with isolated saves.

If **PROGRESS NOT SAVED** or **REPLAY NOT SAVED** appears, keep the game open. Restore access to storage and return to the title screen to retry. Unsaved times and ghosts remain playable for the current session. Run `tools/test-recovery.sh ../work` to check failed writes with temporary profiles.

## Grand Tour

From Start Game, press Up twice and press A. Left and Right preview the eight routes. The actual choice is made by steering through the gate at the end of each of the first three legs. The left lane adds five seconds. The right lane awards 50,000 points. Beat the local driver between kilometres one and four to earn 25,000 points. Optional flights after legs two and four can add up to twelve seconds each.

Brake while steering for 0.2 seconds and accelerate at GAS! to exit a drift. Look for the secret pass in the second sector. After leg three, steer through the Hydro Rush gates for up to six extra seconds.

Draft behind a traffic car on the throttle for half a second. Steer out at **PULL OUT!** to boost for 1.8 seconds. Two weather fronts per world change visibility while grip stays constant.

Run `tools/test-tour.sh ../work` to check the eight routes, SD/HD record sharing and continuous driving on both PC editions. Release 1.0.1 uses `checksums/1.0.1.sha256`. Only the two VERSION files differ from the tested 0.5.1 packages. HD averaged 59.86 fps over eight classic driving samples. The four Grand Tour samples ranged from 59.32 to 60.00 fps. See NOTES.md for the test conditions and visual tradeoffs.

## Previous release 0.3.7

On MiSTer, eight six-second driving samples averaged 60.01 newly drawn frames per second in standard mode and 59.90 in HD. The longer Cosmic Highway run averaged 59.34 in HD. Frame rate varies with the scene.

The file `checksums/0.3.7.sha256` lists the 20 files in the two installed packages. Run `sha256sum -c` with the absolute path to the manifest from the root of a combined card tree. Player saves are outside the manifest.

Run `tools/test-campaign.sh ../work` to finish the campaign in each PC build and reopen the ALL CLEAR score in the other build. The test uses disposable profiles.

## Build and test

The folder `game/` is the browser source that version 0.5.1 was built from (without the Game Boy Advance port). To rebuild from it, use `G=game` below.

Run from this directory. The dedicated browser source copy in `../work/sunstreak-src` must include `src/10_sprint.js` and an up-to-date `index.html`. The builds need the Pinedra runtime, the pinned QuickJS source, Node, Chromium and GCC. ARM builds use the local Docker image `pinedra-arm`. PC builds use SDL2 and zlib.

```sh
W=../work
G=$W/sunstreak-src
node "$G/build.mjs"
./build.sh "$W" "$G"
SUNSTREAK_HD=1 ./build.sh "$W" "$G"
tools/build-pc.sh "$W" "$G"
SUNSTREAK_HD=1 tools/build-pc.sh "$W" "$G"
tools/test-update.sh "$W/sunstreak-pc"
tools/test-update.sh "$W/sunstreak-pc-hd"
tools/compare.sh "$G" "$W/sunstreak-pc" /tmp/cmp-sd
SUNSTREAK_HD=1 tools/compare.sh "$G" "$W/sunstreak-pc-hd" /tmp/cmp-hd
```

The picture test uses all traffic angles in the browser and the two native menu labels (Jukebox and Soft Display). It compares 79 complete frames in each resolution.

Set `SUNSTREAK_REEXPORT=1` after artwork, track or sprite format changes. Music is rebuilt automatically. Run `tools/play-pc.sh ../work` or `tools/play-pc.sh ../work --hd` to play with the same PC save.

## Installation

The card trees are `../work/sunstreak-card` and `../work/sunstreak-card-hd`. When the shared MiSTer is idle at its menu, `./deploy.sh ../work HOST` installs the standard package. Append `--hd` for the separate HD package. Neither command starts the game.

See [NOTES.md](NOTES.md) for measurements and remaining work.

## License

[MIT](LICENSE), for the port and the game's code, pictures and music. The builds include quickjs-ng, which has its own MIT license.
