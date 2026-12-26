// The road, its scenery and the sky, drawn into a 32-bit picture of 320K x H (200K, or 360 for 16:9 at K = 2).
#pragma once
#include <stdint.h>
typedef uint32_t u32; typedef uint8_t u8;
#ifndef K
#define K 1
#endif
#define W (320 * K)
#ifndef H
#define H (200 * K)
#endif
#define FOC (200. * K)
#define CAMH 2.35
#define CARZ 4.75
#define DRAW 112
#define NEAR 1.4
extern u32 fb[W * H];
extern struct View { double hor, camX, camY, camZ, head, time, sunX, sunY, prog; int stage, tunnel; u32 fogI; } V;
extern int syncSizes; int loadSizes(const char *file), makeSizes(const char *file);
int loadData(const char *file);
// Called while the world is drawn: once the view is known, for each moving thing from far to near, and for the player's car.
typedef struct { void *u; void (*view)(void *); void (*item)(void *, int i, double X, double Y, double s, int fog, u32 fogC, double z); void (*hero)(void *); int n; const double *z, *x; } Moving;
void renderWorld(double pos, double x, double hor, double lift, const Moving *m);
typedef struct { const char *name; double wm, off; int np; const u32 *pal; } SprInfo;
int sprInfo(int i, SprInfo *o); void sprite(int id, double cx, double by, double w, int flip, u32 fogC, int fogT);
void groundShadow(double cx, double y, double rx, int ry); u32 mixc(u32 a, u32 b, int t); int palStep(void);
int palInfo(int si, int q, int mat, double *stars, int *sunk, u32 *dark, u32 *col); const u32 *palMat(int si, int q, int mat); extern u8 *gone; extern u32 back2[];
extern const u8 BAYER[64];
#define bay(x, y) BAYER[((y) & 7) << 3 | ((x) & 7)]
