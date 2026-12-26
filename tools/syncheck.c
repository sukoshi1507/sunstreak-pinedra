// gcc -O2 -o syncheck src/synth.c tools/syncheck.c -lm -lz ; the references come from tools/audio.cjs GAME OUT s0
// syncheck audio.dat song ref.f32 [out.f32]: the scenario of audio.cjs, compared with the original synthesiser
#include "../src/synth.h"
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
int main(int c, char **v) { if (!synLoad(v[1])) return puts("no data"), 1; enum { SR = 32000, N = SR * 12 }; float *o = calloc(N * 2, 4), *r = calloc(N * 2, 4); FILE *f = c > 3 ? fopen(v[3], "rb") : 0; int have = f && fread(r, 8, N, f) == N;
  struct timespec a, b; clock_gettime(CLOCK_MONOTONIC, &a);
  for (int i = 0; i < N; i += 1600) { double t = (double)i / SR; if (t == 0) { synVol(.8, .85); synSong(v[2]); } if (t == 2) synEngine(1, .5, .5, 1, 0, 0, 0); if (t == 3) synSfx("crash", 1); if (t == 4) synSay("ready", .3); if (t == 5) synEngine(1, .9, .9, 1, .6, 1, 1); if (t == 6) synSfx("near", 3); if (t == 7) synFade(.3); if (t == 9) synFade(1); if (t == 10) synSfx("check", 0); synRender(o + i * 2, 1600); }
  clock_gettime(CLOCK_MONOTONIC, &b); double ms = (b.tv_sec - a.tv_sec) * 1e3 + (b.tv_nsec - a.tv_nsec) / 1e6, e = 0, s = 0; for (int i = 0; i < N * 2; i++) { e += (o[i] - r[i]) * (o[i] - r[i]); s += r[i] * r[i]; }
  printf("%s: %.1f%% of one core", v[2], ms / 120); if (have) printf(", difference %.1f dB below the sound (level %.3f)", s > 0 ? 10 * log10(s / (e + 1e-12)) : 0, sqrt(s / N / 2)); puts(""); if (c > 4) { f = fopen(v[4], "wb"); fwrite(o, 8, N, f); fclose(f); } }
