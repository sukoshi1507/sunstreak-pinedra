# SUNSTREAK
An arcade racer in 320x200 real pixels, with an optional 640x360 HD mode: eight worlds, 24 checkpoints, about 24 minutes flat out.

## Browser: open `index.html`
| | |
|---|---|
| Arrows / WASD | steer, gas, brake |
| Enter | start, confirm |
| P / Esc | pause |
| C | CRT filter on / off |
| M | music on / off |
| H | 320x200 / 640x360 HD (on the title screen, also in the menu) |
| Gamepad, touch | supported |

The HD mode redraws every sprite, car, texture and skyline for a 16:9 grid of 640x360 square pixels; it takes a few
seconds to draw when you switch it on. The game itself (track, traffic, clock) is the same in both.

Continue from the last stage you reached. `node build.mjs` rebuilds `index.html` from `src/`.

### Sprint (browser)
Choose SPRINT with Down, select any of the eight worlds with Left / Right, then press Enter.
Race the first 4.3 km solo with no time limit. Each world keeps a separate local best.
At the finish, press Enter to retry, Left / Right to switch worlds or Esc to return to the menu.
Campaign progress and scores are separate.

## Game Boy Advance: `gba/sunstreak.gba`
240x160, 60 fps, saves to SRAM. D-pad steers, A gas, B or L brake, Start pause.

In `gba/`, `make assets` then `make` rebuilds the ROM (needs arm-none-eabi-gcc and Python). `make assets` is required on a
fresh clone and takes a few minutes; it exports the art,
track, palettes and music from the browser version (needs Node, Chromium).

`gba/tools/emu.c` is a headless mGBA test bench: `gcc -O2 -w gba/tools/emu.c -o gba/build/emu -lmgba`, then
`gba/tools/pace.sh` (autopilot timing of every stage) and `gba/tools/tour.sh <dir>` (screenshots, needs ImageMagick).

Voices were generated with Piper using the public-domain LJ Speech voice. Everything else is original and made in code.
