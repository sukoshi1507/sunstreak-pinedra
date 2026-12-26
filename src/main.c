// SUNSTREAK for the MiSTer (Pinedra Collection). The game's rules, menus and texts run unchanged as JavaScript (game.js, made by
// tools/bundle.mjs) in QuickJS; the road, sprites, text and sound are drawn and played by C.
#include "render.h"
#include "synth.h"
#include "quickjs.h"
#include <SDL.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>
#include <unistd.h>
#define EACH(i, n) for (int i = 0; i < (n); i++)
#define FN(n) static JSValue n(JSContext *c, JSValueConst self, int ac, JSValueConst *av)
#define UNDEF JS_UNDEFINED
static JSContext *cx; static double vb[16]; static const char *savePath; static int smooth, quit;
static void *keepBuffer(JSRuntime *rt, void *u, void *p, size_t n) { return n ? p : 0; } // the picture and the view belong to C
static double N(JSContext *c, JSValueConst v) { double d = 0; JS_ToFloat64(c, &d, v); return d; }
static int Z(JSContext *c, JSValueConst v) { int32_t d = 0; JS_ToInt32(c, &d, v); return d; }
static u32 U(JSContext *c, JSValueConst v) { uint32_t d = 0; JS_ToUint32(c, &d, v); return d; }
static int rn(double v) { return (int)floor(v + .5); }
static int problem(JSContext *c, const char *where) { JSValue e = JS_GetException(c); const char *s = JS_ToCString(c, e); JSValue st = JS_GetPropertyStr(c, e, "stack"); const char *k = JS_ToCString(c, st); fprintf(stderr, "%s: %s\n%s", where, s ? s : "?", k ? k : ""); JS_FreeCString(c, s); JS_FreeCString(c, k); JS_FreeValue(c, st); JS_FreeValue(c, e); return 0; }
static inline void px(int x, int y, u32 c) { if (x >= 0 && x < W && y >= 0 && y < H) fb[y * W + x] = c; }

// ---- the world
static JSValueConst *cbs; static JSValueConst items; static int failed;
static void ran(JSValue r) { if (JS_IsException(r)) failed = 1; JS_FreeValue(cx, r); }
static void onView(void *u) { double st; int sk; u32 dk, m; palInfo(V.stage, palStep(), -1, &st, &sk, &dk, &m); const double v[] = { V.hor, V.camX, V.camY, V.camZ, V.stage, V.prog, V.tunnel, V.sunX, V.sunY, st, sk, dk, palStep() }; memcpy(vb, v, sizeof v); if (!failed) ran(JS_Call(cx, cbs[0], UNDEF, 0, 0)); }
static void onItem(void *u, int i, double X, double Y, double s, int fog, u32 fogC, double z) { if (failed) return; JSValue it = JS_GetPropertyUint32(cx, items, i); JSValueConst a[] = { JS_NewFloat64(cx, X), JS_NewFloat64(cx, Y), JS_NewFloat64(cx, s), JS_NewInt32(cx, fog), JS_NewUint32(cx, fogC), it, JS_NewFloat64(cx, z) }; ran(JS_Call(cx, cbs[1], UNDEF, 7, a)); JS_FreeValue(cx, it); }
static void onHero(void *u) { if (!failed) ran(JS_Call(cx, cbs[2], UNDEF, 0, 0)); }
FN(world) { // pos, x, hor, lift, head, time, items, view, item, hero
  static double z[256], x[256]; V.head = N(c, av[4]); V.time = N(c, av[5]); items = av[6]; cbs = av + 7; failed = 0; JSValue l = JS_GetPropertyStr(c, items, "length"); int n = Z(c, l); if (n > 256) n = 256;
  EACH(i, n) { JSValue it = JS_GetPropertyUint32(c, items, i), p = JS_GetPropertyStr(c, it, "z"), q = JS_GetPropertyStr(c, it, "x"); z[i] = N(c, p); x[i] = N(c, q); JS_FreeValue(c, p); JS_FreeValue(c, q); JS_FreeValue(c, it); }
  Moving m = { 0, onView, onItem, onHero, n, z, x }; renderWorld(N(c, av[0]), N(c, av[1]), N(c, av[2]), N(c, av[3]), &m); return failed ? JS_EXCEPTION : UNDEF;
}
FN(spr) { sprite(Z(c, av[0]), N(c, av[1]), N(c, av[2]), N(c, av[3]), Z(c, av[4]), U(c, av[5]), Z(c, av[6])); return UNDEF; }
FN(shadow) { groundShadow(N(c, av[0]), N(c, av[1]), N(c, av[2]), Z(c, av[3])); return UNDEF; }
FN(sprites) { JSValue a = JS_NewArray(c); SprInfo s; for (int i = 0; sprInfo(i, &s); i++) { JSValue o = JS_NewObject(c); JS_SetPropertyStr(c, o, "name", JS_NewString(c, s.name)); JS_SetPropertyStr(c, o, "nid", JS_NewInt32(c, i)); JS_SetPropertyStr(c, o, "wm", JS_NewFloat64(c, s.wm)); JS_SetPropertyStr(c, o, "off", JS_NewFloat64(c, s.off)); JSValue p = JS_NewArray(c); EACH(k, s.np) JS_SetPropertyUint32(c, p, k, JS_NewUint32(c, s.pal[k])); JS_SetPropertyStr(c, o, "pint", p); JS_SetPropertyUint32(c, a, i, o); } return a; }
FN(material) { const u32 *m = palMat((int)vb[4], (int)vb[12], Z(c, av[0])); JSValue r = JS_NewArray(c); EACH(b, 2) { JSValue a = JS_NewArray(c); EACH(i, 8) JS_SetPropertyUint32(c, a, i, JS_NewUint32(c, m[b * 8 + i])); JS_SetPropertyUint32(c, r, b, a); } return r; }
FN(setGone) { gone[Z(c, av[0])] = Z(c, av[1]); return UNDEF; }

// ---- light, weather and screen effects (the loops of 07_render.js and 11_screens.js)
FN(shade) { const double w = N(c, av[2]), h = N(c, av[3]), l = N(c, av[5]); const int x = Z(c, av[0]), y = Z(c, av[1]); const u32 k = U(c, av[4]); for (int j = y < 0 ? 0 : y; j < H && j < y + h; j++) for (int i = x < 0 ? 0 : x; i < W && i < x + w; i++) if (bay(i, j) < l) fb[j * W + i] = k; return UNDEF; }
FN(rect) { int x = Z(c, av[0]), y = Z(c, av[1]), x1 = x + Z(c, av[2]), y1 = y + Z(c, av[3]); const u32 k = U(c, av[4]); if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H; for (; y < y1; y++) for (int i = x; i < x1; i++) fb[y * W + i] = k; return UNDEF; }
FN(beam) { const int X = Z(c, av[0]); const double hor = V.hor; for (int y = hor + 14 > 104 ? (int)hor + 14 : 104; y < 176; y++) { const double k = (y - hor) / 92, w = 30 + k * 42, m = 52 * (1 - fabs(k - .45)); for (int x = (int)(X - w); x < X + w; x++) if (x >= 0 && x < W && bay(x, y) < (1 - fabs(x - X) / w) * m) fb[y * W + x] = mixc(fb[y * W + x], 0xffb0f0ff, 52); } return UNDEF; }
FN(wetHero) { const int X = Z(c, av[0]), by = Z(c, av[1]), br = Z(c, av[2]); for (int y = by - 2; y < H; y++) for (int s = -1; s < 2; s += 2) { const int o = X + s * 29 + (int)(sin(y * 1.7 + V.time * 14) * 1.6); for (int x = -11; x < 12; x++) { const int q = o + x; if (q >= 0 && q < W && y >= 0 && bay(q, y) < 34) fb[y * W + q] = mixc(fb[y * W + q], br ? 0xff4060ff : 0xff2828d0, 150); } } return UNDEF; }
FN(wetCar) { const double X = N(c, av[0]), Y = N(c, av[1]), s = N(c, av[2]), w = N(c, av[3]); for (int y = (int)Y; y < H && y < Y + s * .7; y++) for (int o = -1; o < 2; o += 2) for (double x = -s * .16; x < s * .16; x++) { const int q = (int)(X + o * w * .72 * s + x + sin(y * 2 + V.time * 9)); if (q >= 0 && q < W && y >= 0 && bay(q, y) < 26) fb[y * W + q] = mixc(fb[y * W + q], 0xff2828e0, 130); } return UNDEF; }
FN(puff) { const int x = Z(c, av[0]), y = Z(c, av[1]); const double r = N(c, av[2]), k = N(c, av[3]); const u32 a = U(c, av[4]), b = mixc(a, 0xffffffff, 120); for (int j = (int)-r; j <= r; j++) for (int q = (int)-r; q <= r; q++) if (q * q + j * j <= r * r && bay(x + q, y + j) < k * 46) px(x + q, y + j, j + q < -r * .5 ? b : a); return UNDEF; }
FN(glint) { const int x = Z(c, av[0]), y = Z(c, av[1]), r = Z(c, av[2]); const u32 k = U(c, av[3]); const double l = N(c, av[4]); for (int j = -r; j <= r; j++) for (int i = -r; i <= r; i++) { const int d = i * i + j * j, X = x + i, Y = y + j; if (d <= r * r && X >= 0 && X < W && Y >= 0 && Y < H && bay(X, Y) < (d > (r - 1.5) * (r - 1.5) ? l * 2.4 : l)) fb[Y * W + X] = mixc(fb[Y * W + X], k, 150); } return UNDEF; }
FN(quake) { static u32 b[W * H]; const int dx = Z(c, av[0]), dy = Z(c, av[1]); memcpy(b, fb, sizeof b); EACH(y, H) { int sy = y + dy; sy = sy < 0 ? 0 : sy >= H ? H - 1 : sy; EACH(x, W) { int sx = x + dx; fb[y * W + x] = b[sy * W + (sx < 0 ? 0 : sx >= W ? W - 1 : sx)]; } } return UNDEF; }
FN(exactSizes) { syncSizes = Z(c, av[0]); return UNDEF; }
static double chance(JSContext *c, JSValueConst f) { JSValue r = JS_Call(c, f, UNDEF, 0, 0); const double d = N(c, r); JS_FreeValue(c, r); return d; }
FN(weather) { // kind, how many, speed, bend, their places (x, y, z, p), the game's random numbers
  enum { PETALS, SNOW, RAIN, EMBERS, BUBBLES, SPACE, DUST }; const int k = Z(c, av[0]); const double sp = N(c, av[2]), cv = N(c, av[3]), t = V.time; const u32 WH = 0xffffffff; size_t sz; double *q = (double *)JS_GetArrayBuffer(c, &sz, av[4]); int n = Z(c, av[1]); if (!q || n > (int)(sz / 32)) return UNDEF;
  for (int i = 0; i < n; i++, q += 4) { const double z = q[2], p = q[3]; double dx = (q[0] - 160) / 160 * sp * 3.4 * z - cv * .3, dy = 0; u32 a = WH;
    switch (k) { case PETALS: dx += sin(t * 2 + p) * .5 + .3; dy = .5 * z + sp * z * 1.3; a = i % 3 ? 0xffd0b8ff : 0xfff0e8ff; break; case SNOW: dx += sin(t * 1.5 + p) * .3; dy = .6 * z + sp * z * 1.7; a = z > .7 ? WH : 0xfff0d8c0; break; case RAIN: dy = 6.5 * z; dx = dx * 1.2 - .8; a = z > .75 ? 0xffe0b0a0 : 0xffa07060; break; case EMBERS: dx += sin(t * 3 + p) * .6; dy = -.8 * z + sp * z * .8; a = i % 3 ? 0xff2080ff : 0xff60e0ff; break;
      case BUBBLES: dy = -.9 * z; dx += sin(t * 3 + p) * .4; a = 0xfffff0c0; break; case SPACE: dx *= 2; dy = (q[1] - V.hor) / 90 * sp * 4 * z; a = i & 1 ? 0xffffd0f0 : 0xfffff0c0; break; default: dx -= 1.2; dy = sin(p + t) * .2 + sp * .5; a = i & 1 ? 0xff70a0d8 : 0xff90c0f0; }
    q[0] += dx; q[1] += dy; if (q[0] < -4 || q[0] > W + 4 || q[1] < -6 || q[1] > H + 4) { q[0] = chance(c, av[5]) * W; q[1] = k == BUBBLES || k == EMBERS ? 90 + chance(c, av[5]) * 110 : sp > .5 && k != RAIN ? chance(c, av[5]) * 120 : -4; if (k == SPACE) { q[0] = 160 + (-70 + chance(c, av[5]) * 140); q[1] = V.hor + (-30 + chance(c, av[5]) * 60); } }
    const int x = rn(q[0]), y = rn(q[1]);
    if (k == RAIN) { for (int j = 0; j < 5 * z; j++) px(x + (int)(dx * j / 6.5), y + j, a); if (y > 130 && chance(c, av[5]) < .05) { px(x - 1, y, WH); px(x + 1, y, WH); } }
    else if (k == PETALS) { px(x, y, a); if (z > .6) px(x + 1, y + ((int)(t * 6 + p) & 1), a); if (z > .85) px(x, y + 1, 0xffb890f0); } else if (k == SNOW) { px(x, y, a); if (z > .7) { px(x + 1, y, a); if (z > .88) { px(x, y + 1, a); px(x + 1, y + 1, a); } } }
    else if (k == BUBBLES) { px(x, y, a); if (z > .7) { px(x + 2, y, a); px(x + 1, y - 1, a); px(x + 1, y + 1, 0xffd0c080); px(x, y, WH); } } else if (k == SPACE && sp > .5) { for (int j = 0; j < 4 * z; j++) px(x - rn(dx * j * .3), y - rn(dy * j * .3), a); } else px(x, y, a); }
  return UNDEF; }
FN(logo) { // y, time, picture, w, h, x: the stripes under the title, the title, the shine
  const int y = Z(c, av[0]), bw = Z(c, av[3]), bh = Z(c, av[4]), X = Z(c, av[5]); const double t = N(c, av[1]); static const u32 k[3] = { 0xff3070ff, 0xff40b8ff, 0xff90f0ff }; size_t sz; const u32 *p = (u32 *)JS_GetArrayBuffer(c, &sz, av[2]); if (!p || sz < bw * bh * 4u) return UNDEF;
  EACH(i, 3) { const int w = 300 - i * 34, yy = y + 51 + i * 4, off = (int)(t * 90) % 40; EACH(q, w) { const double l = 60 - fmin(60, (w - q) * .7); EACH(j, 3 - i) if (bay(q - off, yy) > l) px(8 + i * 10 + q, yy + j, k[i]); } }
  EACH(j, bh) EACH(i, bw) if (p[j * bw + i]) px(X + i, y + j, p[j * bw + i]); const int g = (int)fmod(t * 130, 700); EACH(j, bh) EACH(i, 7) { const int q = g - (j >> 1) + i; if (q >= 0 && q < bw && p[j * bw + q] && p[j * bw + q] != 0xff300818) px(X + q, y + j, 0xffffffff); } return UNDEF; }

// ---- texts (01_font.js)
static struct { u8 n, c[5]; } glyph[128]; static struct { float w; u8 nl, n[8]; float p[8][12][2]; } strokes[128];
FN(font) { const int k = Z(c, av[0]) & 127, n = ac - 1; glyph[k].n = n; EACH(i, n) glyph[k].c[i] = Z(c, av[i + 1]); return UNDEF; }
FN(stroke) { // letter, width, line, x0, y0, x1, y1...
  const int k = Z(c, av[0]) & 127, l = Z(c, av[2]), n = (ac - 3) / 2; strokes[k].w = N(c, av[1]); if (l >= 8 || n > 12) return JS_ThrowRangeError(c, "stroke"); strokes[k].nl = l + 1; strokes[k].n[l] = n; EACH(i, n) { strokes[k].p[l][i][0] = N(c, av[3 + i * 2]); strokes[k].p[l][i][1] = N(c, av[4 + i * 2]); } return UNDEF; }
static inline int up(int ch) { return ch >= 'a' && ch <= 'z' ? ch - 32 : ch & 127; }
FN(text) { // s, x, y, colour, align, outline, shadow (-1: none)
  size_t n; const char *s = JS_ToCStringLen(c, &n, av[0]); if (!s) return JS_EXCEPTION; int w = -1, y = Z(c, av[2]); EACH(i, n) { const int g = up(s[i]); w += (glyph[g].n ? glyph[g].n : glyph[32].n) + 1; } const int x = rn(N(c, av[1]) - w * N(c, av[4])); const double ol = N(c, av[5]), sh = N(c, av[6]); const u32 col = U(c, av[3]);
  for (int p = ol < 0 ? 8 : 0; p < 10; p++) { int dx = 0, dy = 0; u32 k = col; if (p < 8) { const int q = p < 4 ? p : p + 1; dy = q / 3 - 1; dx = q % 3 - 1; k = (u32)ol; } else if (p == 8) { if (sh < 0) continue; dx = dy = 1; k = (u32)sh; } int cX = x + dx; EACH(i, n) { int g = up(s[i]); if (!glyph[g].n) g = 32; EACH(a, glyph[g].n) EACH(b, 8) if (glyph[g].c[a] >> b & 1) px(cX + a, y + dy + b, k); cX += glyph[g].n + 1; } }
  JS_FreeCString(c, s); return UNDEF; }
static void put(u32 *p, const u8 *m, int w, int h, int dx, int dy, u32 k) { EACH(y, h) EACH(x, w) if (m[y * w + x]) { const int X = x + dx, Y = y + dy; if (X >= 0 && X < w && Y >= 0 && Y < h) p[Y * w + X] = k; } }
FN(big) { // s, w, hh, pad, h, t, ux, uy, gap, shear, outline, hard, hi, ol2, shadow dx, dy, colour, gradient (0xbbggrr)...
  const char *s = JS_ToCString(c, av[0]); if (!s) return JS_EXCEPTION; double a[17]; EACH(i, 16) a[i + 1] = N(c, av[i + 1]); const int w = a[1], hh = a[2], pad = a[3], h = a[4], hard = a[11], ng = ac - 17; const double t = a[5], ux = a[6], uy = a[7], gap = a[8], sh = a[9]; u8 *m = calloc(w, hh); u32 *p = calloc(w * hh, 4); double cX = t / 2;
  for (const char *q = s; *q; q++) { const int g = up(*q); if (!strokes[g].nl) { cX += 2.2 * ux + gap; continue; }
    EACH(l, strokes[g].nl) for (int i = 0; i < (strokes[g].n[l] > 2 ? strokes[g].n[l] - 1 : 1); i++) { const float *A = strokes[g].p[l][i], *B = i + 1 < strokes[g].n[l] ? strokes[g].p[l][i + 1] : A; const double x0 = cX + A[0] * ux, y0 = t / 2 + A[1] * uy, x1 = cX + B[0] * ux, y1 = t / 2 + B[1] * uy, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy;
      for (int y = (int)floor(fmin(y0, y1) - t); y <= fmax(y0, y1) + t; y++) for (int x = (int)floor(fmin(x0, x1) - t); x <= fmax(x0, x1) + t; x++) { const double X_ = x + .5 - x0, Y_ = y + .5 - y0, k = L ? fmax(0, fmin(1, (X_ * dx + Y_ * dy) / L)) : 0, ex = fabs(X_ - dx * k), ey = fabs(Y_ - dy * k); if (fmax(fmax(ex, ey), (ex + ey) * .78) <= t / 2) { const int X = rn(x + pad + (sh > 0 ? sh * (h - y) : -sh * y)), Y = y + pad; if (X >= 0 && X < w && Y >= 0 && Y < hh) m[Y * w + X] = 1; } } }
    cX += strokes[g].w * ux + gap; }
  if (a[16] >= 0) { const int n = fmax(fabs(a[14]), fabs(a[15])); for (int i = n; i > 0; i--) { const int X = rn(a[14] * i / n), Y = rn(a[15] * i / n); EACH(q, 9) put(p, m, w, hh, X + q / 3 - 1, Y + q % 3 - 1, (u32)a[16]); } }
  if (a[13] >= 0) for (int x = -2; x < 3; x++) for (int y = -2; y < 3; y++) if (abs(x) + abs(y) < 4) put(p, m, w, hh, x, y, (u32)a[13]); if (a[10] >= 0) EACH(q, 9) put(p, m, w, hh, q / 3 - 1, q % 3 - 1, (u32)a[10]);
  EACH(y, hh) { const double f = fmax(0, fmin(1, (double)(y - pad) / (h > 1 ? h - 1 : 1))) * (ng - 1); EACH(x, w) if (m[y * w + x]) { int k = (int)floor(hard ? f + .5 : f + (bay(x, y) + .5) / 64); k = k < 0 ? 0 : k >= ng ? ng - 1 : k; u32 q = 0xff000000 | U(c, av[17 + k]); if (a[12] >= 0 && y > 0 && !m[(y - 1) * w + x]) q = (u32)a[12]; p[y * w + x] = q; } }
  JSValue r = JS_NewArrayBufferCopy(c, (u8 *)p, w * hh * 4); free(m); free(p); JS_FreeCString(c, s); return r; }
FN(blit) { size_t n; const u32 *p = (u32 *)JS_GetArrayBuffer(c, &n, av[0]); const int w = Z(c, av[1]), h = Z(c, av[2]), x = rn(N(c, av[3])), y = rn(N(c, av[4])); if (p && n >= w * h * 4u) EACH(j, h) EACH(i, w) if (p[j * w + i]) px(x + i, y + j, p[j * w + i]); return UNDEF; }

// ---- sound, saved data, display
// Requests go through a queue that the sound's thread empties: the game never waits for the sound.
static struct Ask { char what, name[16]; double a[7]; } asks[256]; static unsigned askIn, askOut;
static JSValue ask(JSContext *c, char what, int named, int ac, JSValueConst *av) { if (askIn - __atomic_load_n(&askOut, __ATOMIC_ACQUIRE) >= 256) return UNDEF; struct Ask *q = asks + (askIn & 255); q->what = what; q->name[0] = 0; if (named) { const char *s = JS_ToCString(c, av[0]); if (!s) return JS_EXCEPTION; snprintf(q->name, sizeof q->name, "%s", s); JS_FreeCString(c, s); } EACH(i, 7) q->a[i] = i + named < ac ? N(c, av[i + named]) : 0; __atomic_store_n(&askIn, askIn + 1, __ATOMIC_RELEASE); return UNDEF; }
FN(song) { return ask(c, 'm', 1, ac, av); }
FN(fade) { return ask(c, 'f', 0, ac, av); }
FN(sfx) { return ask(c, 's', 1, ac, av); }
FN(say) { return ask(c, 'v', 1, ac, av); }
FN(vols) { return ask(c, 'l', 0, ac, av); }
FN(engine) { return ask(c, 'e', 0, ac, av); }
FN(load) { FILE *f = savePath ? fopen(savePath, "rb") : 0; static char b[8192]; if (!f) return JS_NULL; size_t n = fread(b, 1, sizeof b - 1, f); fclose(f); return JS_NewStringLen(c, b, n); }
FN(save) { if (!savePath) return UNDEF; size_t n; const char *s = JS_ToCStringLen(c, &n, av[0]); char t[1024]; snprintf(t, sizeof t, "%s.new", savePath); FILE *f = fopen(t, "wb"); int ok = f && fwrite(s, 1, n, f) == n && !fflush(f) && !fsync(fileno(f)); if (f && fclose(f)) ok = 0; if (!ok || rename(t, savePath)) fprintf(stderr, "could not save %s\n", savePath); JS_FreeCString(c, s); return UNDEF; }
FN(display) { smooth = Z(c, av[0]); return UNDEF; }
FN(print) { EACH(i, ac) { const char *s = JS_ToCString(c, av[i]); fprintf(stderr, "%s%s", i ? " " : "", s); JS_FreeCString(c, s); } fputc('\n', stderr); return UNDEF; }
FN(dump) { const char *s = JS_ToCString(c, av[0]); FILE *f = fopen(s, "ab"); if (f) { fwrite(fb, 4, W * H, f); fclose(f); } JS_FreeCString(c, s); return UNDEF; }
FN(now) { return JS_NewFloat64(c, SDL_GetPerformanceCounter() * 1e3 / SDL_GetPerformanceFrequency()); }
static const JSCFunctionListEntry nat[] = {
#define F(n, a) JS_CFUNC_DEF(#n, a, n)
  F(world, 10), F(spr, 7), F(shadow, 4), F(sprites, 0), F(material, 1), F(setGone, 2), F(shade, 6), F(rect, 5), F(beam, 1), F(wetHero, 3), F(wetCar, 4), F(puff, 5), F(glint, 5), F(quake, 2), F(logo, 6), F(weather, 6), F(exactSizes, 1), F(font, 2), F(stroke, 3), F(text, 7), F(big, 17), F(blit, 5),
  F(song, 1), F(fade, 1), F(sfx, 2), F(say, 2), F(vols, 2), F(engine, 7), F(load, 0), F(save, 1), F(display, 1), F(print, 1), F(dump, 1), F(now, 0) };

static double cpu(void) { struct timespec t; clock_gettime(CLOCK_THREAD_CPUTIME_ID, &t); return t.tv_sec * 1e3 + t.tv_nsec / 1e6; }
static void hear(void *u, Uint8 *b, int n) {
  for (; askOut != __atomic_load_n(&askIn, __ATOMIC_ACQUIRE); __atomic_store_n(&askOut, askOut + 1, __ATOMIC_RELEASE)) { const struct Ask *q = asks + (askOut & 255); const double *a = q->a; switch (q->what) { case 'm': synSong(q->name); break; case 'f': synFade(a[0]); break; case 's': synSfx(q->name, a[0]); break; case 'v': synSay(q->name, a[0]); break; case 'l': synVol(a[0], a[1]); break; case 'e': synEngine(a[0], a[1], a[2], a[3], a[4], a[5], a[6]); } }
  synRender((float *)b, n / 8);
}
static char *slurp(const char *f, size_t *n) { FILE *h = fopen(f, "rb"); if (!h) return 0; fseek(h, 0, SEEK_END); *n = ftell(h); rewind(h); char *b = malloc(*n + 1); *n = fread(b, 1, *n, h); b[*n] = 0; fclose(h); return b; }
static int run(const char *file) { size_t n; char *s = slurp(file, &n); if (!s) return fprintf(stderr, "%s is missing\n", file), 0; JSValue r = JS_Eval(cx, s, n, file, JS_EVAL_TYPE_GLOBAL); int ok = !JS_IsException(r) || problem(cx, file); JS_FreeValue(cx, r); free(s); return ok; }
static int call(JSValueConst f, int n, double a, double b, double d) { JSValueConst v[] = { JS_NewFloat64(cx, a), JS_NewFloat64(cx, b), JS_NewFloat64(cx, d) }; JSValue r = JS_Call(cx, f, UNDEF, n, v); int ok = !JS_IsException(r) || problem(cx, "game"); JS_FreeValue(cx, r); return ok; }

int main(int argc, char **argv) {
  const char *test = getenv("SUNSTREAK_TEST"); savePath = getenv("SUNSTREAK_SAVE"); if (!loadData("game.dat.gz") || !loadSizes("sizes.dat.gz") || !synLoad("audio.dat.gz")) return fprintf(stderr, "game.dat.gz, sizes.dat.gz or audio.dat.gz is missing or damaged\n"), 1;
  JSRuntime *rt = JS_NewRuntime(); cx = JS_NewContext(rt); JS_SetMaxStackSize(rt, 4 << 20); JS_SetGCThreshold(rt, 64 << 20); // reference counts free nearly everything: no pause to look for cycles
  JSValue g = JS_GetGlobalObject(cx), n = JS_NewObject(cx); JS_SetPropertyFunctionList(cx, n, nat, sizeof nat / sizeof *nat); JS_SetPropertyStr(cx, n, "fb", JS_NewArrayBuffer(cx, (u8 *)fb, W * H * 4, 0, keepBuffer, 0, 0)); JS_SetPropertyStr(cx, n, "view", JS_NewArrayBuffer(cx, (u8 *)vb, sizeof vb, 0, keepBuffer, 0, 0)); JS_SetPropertyStr(cx, g, "nat", n);
  if (test) { return run("game.js") && run(test) ? 0 : 1; } // no window, no sound: the test script drives the game
  if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO | SDL_INIT_JOYSTICK)) return fprintf(stderr, "SDL: %s\n", SDL_GetError()), 1;
  const char *pm = getenv("PND_MODE"); int ww = 960, wh = 720; if (pm) sscanf(pm, "%dx%d", &ww, &wh); SDL_Window *w = SDL_CreateWindow("SUNSTREAK", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED, ww, wh, pm ? SDL_WINDOW_FULLSCREEN_DESKTOP : SDL_WINDOW_RESIZABLE); SDL_Renderer *r = w ? SDL_CreateRenderer(w, -1, SDL_RENDERER_PRESENTVSYNC) : 0; SDL_Texture *t = r ? SDL_CreateTexture(r, SDL_PIXELFORMAT_ABGR8888, SDL_TEXTUREACCESS_STREAMING, W, H) : 0; if (!t) return fprintf(stderr, "SDL: %s\n", SDL_GetError()), 1; SDL_ShowCursor(0);
  SDL_AudioSpec as = { .freq = 32000, .format = AUDIO_F32SYS, .channels = 2, .samples = 512, .callback = hear }; if (SDL_OpenAudio(&as, 0)) fprintf(stderr, "no sound: %s\n", SDL_GetError());
  if (!run("game.js")) return 1; if (getenv("SUNSTREAK_INIT")) run(getenv("SUNSTREAK_INIT")); // measuring: a script that drives the game in its window
  JSValue step = JS_GetPropertyStr(cx, g, "natStep"), key = JS_GetPropertyStr(cx, g, "natKey"), pad = JS_GetPropertyStr(cx, g, "natPad"); SDL_PauseAudio(0);
  SDL_Joystick *joy = 0; Uint32 last = SDL_GetTicks(), rep = last; double acc = 0, busy = 0, worst = 0; int frames = 0, was = -1, late = 0, nl = 0; const int stats = getenv("SUNSTREAK_STATS") != 0; const double f0 = 1e3 / SDL_GetPerformanceFrequency();
  while (!quit) {
    Uint64 t0 = SDL_GetPerformanceCounter(); SDL_Event e; while (SDL_PollEvent(&e)) { if (e.type == SDL_QUIT) quit = 1; else if ((e.type == SDL_KEYDOWN || e.type == SDL_KEYUP) && !e.key.repeat) { static const int sc[] = { SDL_SCANCODE_LEFT, SDL_SCANCODE_RIGHT, SDL_SCANCODE_UP, SDL_SCANCODE_DOWN, SDL_SCANCODE_A, SDL_SCANCODE_D, SDL_SCANCODE_W, SDL_SCANCODE_S, SDL_SCANCODE_RETURN, SDL_SCANCODE_SPACE, SDL_SCANCODE_KP_ENTER, SDL_SCANCODE_ESCAPE, SDL_SCANCODE_P, SDL_SCANCODE_M, SDL_SCANCODE_C }; EACH(i, 15) if ((int)e.key.keysym.scancode == sc[i]) call(key, 2, i, e.type == SDL_KEYDOWN, 0); }
      else if (e.type == SDL_JOYDEVICEADDED && !joy) joy = SDL_JoystickOpen(e.jdevice.which); else if (e.type == SDL_JOYDEVICEREMOVED && joy && e.jdevice.which == SDL_JoystickInstanceID(joy)) { SDL_JoystickClose(joy); joy = 0; call(pad, 3, 0, 0, 0); } }
    if (joy) { int b = 0, h = SDL_JoystickNumHats(joy) ? SDL_JoystickGetHat(joy, 0) : 0; EACH(i, 8) b |= SDL_JoystickGetButton(joy, i) << i; b |= (h & SDL_HAT_UP ? 256 : 0) | (h & SDL_HAT_DOWN ? 512 : 0) | (h & SDL_HAT_LEFT ? 1024 : 0) | (h & SDL_HAT_RIGHT ? 2048 : 0); call(pad, 3, b, SDL_JoystickGetAxis(joy, 0) / 32767., SDL_JoystickGetAxis(joy, 1) / 32767.); }
    Uint32 now_ = SDL_GetTicks(); double d = now_ - last; last = now_; if (d > 100) d = 100; acc += d * .06; int k = d < 21 && fabs(acc - 1) < .6 ? 1 : (int)acc; if (k == 1 && d < 21) acc += (1 - acc) * .1; acc -= k; if (acc < -1) acc = 0; // one step for each picture on a 60 Hz screen, the right number otherwise
    const double c0 = stats ? cpu() : 0; const Uint64 t1 = SDL_GetPerformanceCounter(); if (k > 0 && !call(step, 1, k, 0, 0)) return 1; const double game = (SDL_GetPerformanceCounter() - t1) * f0, gcpu = stats ? cpu() - c0 : 0;
    if (smooth != was) { SDL_SetTextureScaleMode(t, smooth ? SDL_ScaleModeLinear : SDL_ScaleModeNearest); was = smooth; }
    int ow, oh; SDL_GetRendererOutputSize(r, &ow, &oh); SDL_Rect o = { 0, 0, ow, oh }; if (ow * 3 > oh * 4) { o.w = oh * 4 / 3; o.x = (ow - o.w) / 2; } else { o.h = ow * 3 / 4; o.y = (oh - o.h) / 2; }
    SDL_UpdateTexture(t, 0, fb, W * 4); SDL_RenderClear(r); SDL_RenderCopy(r, t, 0, &o); const double ms = (SDL_GetPerformanceCounter() - t0) * f0; busy += ms; if (ms > worst) worst = ms; frames++; if (ms > 16.6) { late++; if (stats && k > 0 && nl < 7) nl += 1, fprintf(stderr, "  [%d step(s): game %.1f (cpu %.1f), picture %.1f]", k, game, gcpu, ms - game); } SDL_RenderPresent(r);
    if (stats && now_ - rep >= 2000) { fprintf(stderr, "\n%.1f fps, %.2f ms per picture, worst %.2f, late %d\n", frames * 1e3 / (now_ - rep), busy / frames, worst, late); frames = late = nl = 0; busy = worst = 0; rep = now_; }
  }
  SDL_CloseAudio(); SDL_Quit(); return 0;
}
