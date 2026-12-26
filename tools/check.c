// check game.dat ref.dat [out-dir]: draws the reference views and compares them with the browser's pictures (K = 1), then times them
#include "../src/render.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
static double now(void) { struct timespec t; clock_gettime(CLOCK_MONOTONIC, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }
int main(int c, char **v) {
  if (!loadData(v[1])) return puts("no data"), 1; if (c == 4 && !strcmp(v[3], "sizes")) return !makeSizes(v[2]); /* check game.dat sizes.dat.gz sizes: makes that file */ syncSizes = 1; FILE *f = fopen(v[2], "rb"); double p[5]; static u32 ref[64000]; int n = 0; double worst = 0, all = 0, first = 0;
  while (fread(p, 8, 5, f) == 5 && fread(ref, 4, 64000, f) == 64000) {
    V.head = p[2]; V.time = p[3]; renderWorld(p[0], p[1], p[4], 0, 0); int d1 = 0, d2 = 0;
    if (H == 200) for (int i = 0; i < 64000; i++) { int m = 0; for (int s = 0; s < 24; s += 8) { int e = abs((int)(fb[i] >> s & 255) - (int)(ref[i] >> s & 255)); if (e > m) m = e; } d1 += m > 0; d2 += m > 24; }
    if (c > 3) { char o[300]; sprintf(o, "%s/%02d.ppm", v[3], n); FILE *w = fopen(o, "wb"); fprintf(w, "P6 %d %d 255\n", W, H); for (int i = 0; i < W * H; i++) fwrite(fb + i, 1, 3, w); fclose(w); if (H == 200) { sprintf(o, "%s/%02d-ref.ppm", v[3], n); w = fopen(o, "wb"); fprintf(w, "P6 320 200 255\n"); for (int i = 0; i < 64000; i++) fwrite(ref + i, 1, 3, w); fclose(w); } }
    // the same 10 frames twice: the first time makes the sprite sizes they need, the second is the drawing alone
    double q[2]; for (int k = 0; k < 2; k++) { double t0 = now(); for (int r = 0; r < 10; r++) { V.time = p[3] + r / 60.; renderWorld(p[0] + r * 1.2, p[1], p[4], 0, 0); } q[k] = (now() - t0) / 10; } double t = q[1]; all += t; if (t > worst) worst = t; first += q[0] - q[1];
    printf("view %2d stage %d.%d: %5.2f ms", n, n / 5 + 1, n % 5, t); if (H == 200) printf("   different %5.2f%%, clearly %5.2f%%", d1 / 640., d2 / 640.); puts(""); n++; }
  printf("K=%d %dx%d: average %.2f ms, worst view %.2f ms, making sprite sizes %.2f ms more\n", K, W, H, all / n, worst, first / n); }
