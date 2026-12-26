# SUNSTREAK for the MiSTer (Pinedra)

The browser game SUNSTREAK, running natively on a MiSTer FPGA with Pinedra Collection. The game's rules, menus and texts are its own JavaScript, run by QuickJS; the road, sprites, texts and FM sound are drawn and played by C.

- `build.sh WORKDIR GAME` builds the files for the card in `WORKDIR/sunstreak-card` (GAME: the browser game's folder, commit `36dafa0`).
- `deploy.sh WORKDIR HOST` puts them on a MiSTer over SSH.
- `tools/compare.sh` plays the same game in the browser and in the program and compares the pictures.

Pad: stick or d-pad to steer, A or R gas, B, X or L brake, Start pause, Select back.

State, measurements and what is left to do: [NOTES.md](NOTES.md) (in French).
