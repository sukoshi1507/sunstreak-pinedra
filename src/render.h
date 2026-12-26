// Native picture size and artwork format are chosen together at build time.
#pragma once
#include <stdint.h>
typedef uint32_t u32; typedef uint8_t u8;
#ifndef SUNSTREAK_HD
#define SUNSTREAK_HD 0
#endif
#if SUNSTREAK_HD
#define K 1.8
#define W 640
#define H 360
#define TB 7
#define DATA_MAGIC 0x48445453
#else
#define K 1.0
#define W 320
#define H 200
#define TB 6
#define DATA_MAGIC 0x4b525453
#endif
#define CX (W / 2)
#define TS (1 << TB)
#define TM (TS - 1)
#define TK (TS / 64)
#define MS (8 * TK)
#define BW (1024 * TK)
#define LCOL (30 * TK + 2)
#define FOC (200. * K)
#define CAMH 2.35
#define CARZ 4.75
#define DRAW 112
#define NEAR 1.4
extern u32 fb[W * H];
extern struct View { double hor, camX, camY, camZ, head, time, sunX, sunY, prog, tape; int stage, tunnel; u32 fogI; } V;
extern int syncSizes; int loadSizes(const char *file), makeSizes(const char *file);
int loadData(const char *file);
// Called while the world is drawn: once the view is known, for each moving thing from far to near, and for the player's car.
typedef struct { void *u; void (*view)(void *); void (*item)(void *, int i, double X, double Y, double s, int fog, u32 fogC, double z); void (*hero)(void *); int n; const double *z, *x; const u32 *bands; } Moving;
void renderWorld(double pos, double x, double hor, double lift, const Moving *m);
typedef struct { const char *name; double wm, off; int np; const u32 *pal; } SprInfo;
int sprInfo(int i, SprInfo *o); void ghostSprite(int id, double cx, double by, double width, int alpha, u32 tint);
void sprite(int id, double cx, double by, double w, int flip, u32 fogC, int fogT);
void groundShadow(double cx, double y, double rx, int ry); u32 mixc(u32 a, u32 b, int t); int palStep(void);
int palInfo(int si, int q, int mat, double *stars, int *sunk, u32 *dark, u32 *col); const u32 *palMat(int si, int q, int mat); extern u8 *gone; extern u32 back2[];
extern const u8 BAYER[64];
#define bay(x, y) BAYER[((y) & 7) << 3 | ((x) & 7)]
