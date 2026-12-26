#ifndef _GNU_SOURCE
#define _GNU_SOURCE
#endif
#include "render.h"
#include <zlib.h>
#if defined(__ARM_NEON) && SUNSTREAK_HD
#include <arm_neon.h>
#endif
#include <pthread.h>
#include <semaphore.h>
#include <sched.h>
#include <sys/resource.h>
#include <sys/syscall.h>
#include <unistd.h>
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define EACH(i, n) for (int i = 0; i < (n); i++)
typedef struct { double sc, water; int on, shore, hard; const u8 *m[TB + 1]; } Tex;
typedef struct { double w; int m; } Strip;
typedef struct { double p, drift; int y, h; const u8 *d; } Layer;
typedef struct { double sky[4][3], fog[3], stars, aurora, rays, sa[3], sb[3], sy, sr; int sun, sk; const u32 *c, *L[3], *mat; } Pal;
typedef struct { double half; int fl, tunW, nl; Strip *s[3][2]; int ns[3][2]; Layer l[3]; Pal pal[145]; } Stage;
typedef struct { int h, asked; u8 *d; } Size;
// Two intervals suffice to skip the hollow centre of a ring. Within
// each interval the original per-pixel transparency check is retained.
typedef struct { uint16_t left, gap, resume, right; } Coverage;
static inline Coverage coverage(const u8 *row,int w) {
  int a=0,b=w;
  while(a<b && !row[a]) a++;
  while(b>a && !row[b-1]) b--;
  int l=(a+b)/2,r=l;
  while(l>a && !row[l-1]) l--;
  while(r<b && !row[r]) r++;
  if(l==r) l=r=b;
  return (Coverage){a,l,r,b};
}
static inline int hasCoverage(int w) { return SUNSTREAK_HD && w>=96; }
static inline unsigned sizeBytes(int w,int h) {
  unsigned n=w*h;
  return hasCoverage(w) ? ((n+1)&~1u)+sizeof(Coverage)*h : n;
}
typedef struct { int mw, mh, lift, fl, np; double wm, off; const char *name; const u32 *pal; const u8 *mi; const u8 **rows; u8 *near; Size *size; Coverage *bounds; } Spr;
typedef struct { int s, flip; double x, y; } Prop;
typedef struct { int tex; double off, h; } Wall;
enum { WET = 1, GLASS = 2, ICE = 4, VOID_ = 8, ABYSS = 16, NEON_ = 32 };
u32 fb[W * H]; static u32 back[W * H], backB[W * H]; u8 *gone; static int nspr, *prop0, palQ; struct View V;
static double SEG; static int SEC, START, TOTAL, NSEG, NST, nmat, ROAD, SEA, WALL, RAIL, NEON, TUN, T_RAIL, T_NEON, T_TUN, T_BAM, T_CITY, T_ICE, T_CLIFF, nstar;
static Tex *TX; static double (*star)[3]; static Stage *ST; static const float *tcurve, *ty; static const u8 *tst, *tsec, *ttun; static Wall *wl[2]; static Spr *spr; static Prop **props; static int *nprop;
const u8 BAYER[64] = { 0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21 };
static inline double clampd(double v, double a, double b) { return v < a ? a : v > b ? b : v; }
static inline int imin(int a, int b) { return a < b ? a : b; } static inline int imax(int a, int b) { return a > b ? a : b; }
static inline double lerp(double a, double b, double t) { return a + (b - a) * t; }
static inline int fl(double v) { int i = (int)v; return i - (v < i); }
static inline int rnd(double v) { return fl(v + .5); }              // Math.round
static inline int cl(double v) { return -fl(-v); }
static inline u32 q565(u32 c) { return c & 0xfff8fcf8; }
u32 mixc(u32 a, u32 b, int t) { u32 u = 256 - t; return 0xff000000 | (((a & 0xff00ff) * u + (b & 0xff00ff) * t) >> 8 & 0xff00ff) | (((a >> 8 & 255) * u + (b >> 8 & 255) * t) & 0xff00); }
static inline u32 p3(const double *a) { return 0xff000000 | (u32)clampd(a[2], 0, 255) << 16 | (u32)clampd(a[1], 0, 255) << 8 | (u32)clampd(a[0], 0, 255); }
static void mix3(double *o, const double *a, const double *b, double t) { EACH(i, 3) o[i] = a[i] + (b[i] - a[i]) * t; }
static inline void fill(int y, int a, int b, u32 c) { u32 *p = fb + y * W; while (a < b) p[a++] = c; }

// ---- the data file
#if SUNSTREAK_HD && defined(__linux__)
#include <sys/mman.h>
// Linux returns zeroes on the next read after MADV_DONTNEED on an anonymous
// private mapping. Drop only full pages, and only while loading.
static size_t pageSize;
static void discardPages(const u8 *p, size_t length) {
  uintptr_t a = ((uintptr_t)p + pageSize - 1) & ~(pageSize - 1);
  uintptr_t b = ((uintptr_t)p + length) & ~(pageSize - 1);
  if (b > a) madvise((void *)a, b-a, MADV_DONTNEED);
}
static void discardBlank(u8 *p, size_t length) {
  static const u8 blank[65536];
  if (pageSize > sizeof blank) return;
  u8 *run = NULL;
  for (; length >= pageSize; length -= pageSize, p += pageSize) {
    if (!memcmp(p, blank, pageSize)) {
      if (!run) run = p;
    } else if (run) {
      discardPages(run, p-run);
      run = NULL;
    }
  }
  if (run) discardPages(run, p-run);
}
// Cars in different colours and animation frames reuse many identical rows.
// Compact unique rows into each master's existing memory. Pointers to rows
// from preceding sprites stay valid. A separate palette is kept per sprite.
enum { ROW_SLOTS = 1 << 19 };
typedef struct { const u8 *ptr; int width; } SharedRow;
static int shareRows(Spr *s, SharedRow *table, int *count) {
  s->rows = malloc(s->mh * sizeof *s->rows);
  if (!s->rows) return 0;
  u8 *dst = (u8 *)s->mi;
  EACH(y, s->mh) {
    const u8 *src = s->mi + y * s->mw;
    unsigned slot = (unsigned)adler32(1, src, s->mw) * 2654435761u >> 13;
    while (table && table[slot].ptr) {
      if (table[slot].width == s->mw && !memcmp(table[slot].ptr, src, s->mw)) break;
      slot = (slot+1) & (ROW_SLOTS-1);
    }
    if (table && table[slot].ptr) s->rows[y] = table[slot].ptr;
    else {
      if (dst != src) memcpy(dst, src, s->mw);
      if (table && *count < ROW_SLOTS*3/4) {
        table[slot] = (SharedRow){dst, s->mw};
        (*count)++;
      }
      s->rows[y] = dst;
      dst += s->mw;
    }
  }
  discardPages(dst, s->mi + s->mw*s->mh - dst);
  return 1;
}
static inline const u8 *masterRow(const Spr *s, int row) { return s->rows[row]; }
#else
static inline const u8 *masterRow(const Spr *s, int row) { return s->mi + row * s->mw; }
#endif
// Guard reads, including truncated
// uncompressed files used by check.c, before creating pointers into that block.
static const u8 *rp, *end;
static const void *B(int n) {
  size_t len = ((size_t)n + 3) & ~(size_t)3;
  if (n < 0 || len > (size_t)(end-rp)) return NULL;
  const void *p = rp; rp += len; return p;
}
static int I(void) {
  const void *p = B(4); int v;
  if (!p) return -1;
  memcpy(&v, p, 4); return v;
}
static double D(void) {
  const void *p = B(8); double v;
  if (!p) return 0;
  memcpy(&v, p, 8); return v;
}
int loadData(const char *file) {
  gzFile f = gzopen(file, "rb");
  if (!f) return 0;
#if SUNSTREAK_HD && defined(__linux__)
  // Reserve addresses, not physical pages. Discard empty runs as we inflate
  // each chunk, before the next chunk increases the startup memory peak.
  const int cap = 320 << 20;
  int n = 0, got = -1;
  pageSize = sysconf(_SC_PAGESIZE);
  u8 *d = mmap(NULL, cap, PROT_READ | PROT_WRITE, MAP_PRIVATE | MAP_ANONYMOUS, -1, 0);
  if (d == MAP_FAILED) { gzclose(f); return 0; }
  while (n < cap && (got = gzread(f, d+n, imin(1 << 20, cap-n))) > 0) {
    discardBlank(d+n, got);
    n += got;
  }
  int status = gzclose(f);
  if (status != Z_OK || got != 0 || n < 64) { munmap(d, cap); return 0; }
  size_t used = (n + pageSize - 1) & ~(pageSize - 1);
  if (used < cap) munmap(d+used, cap-used);
#else
  int cap = 32 << 20, n = 0, got = -1;
  u8 *d = malloc(cap);
  while (d && (got = gzread(f, d+n, cap-n)) > 0) {
    n += got;
    if (n == cap) {
      if (cap >= (320 << 20)) break;
      cap += 16 << 20;
      u8 *more = realloc(d, cap);
      if (!more) break;
      d = more;
    }
  }
  int status = gzclose(f);
  if (status != Z_OK || got != 0 || n < 64) { free(d); return 0; }
#endif
  rp = d; end = d+n;
  if (I() != DATA_MAGIC) return 0;
  SEG = D(); SEC = I(); START = I(); TOTAL = I(); NSEG = I(); NST = I();
  if (SEG <= 0 || SEC <= 0 || NSEG <= 0 || NSEG > 1000000 || NST != 8) return 0;
  nmat = I(); if (nmat < 1 || nmat > 1024) return 0;
  TX = calloc(nmat, sizeof *TX); if (!TX) return 0;
  EACH(i, nmat) {
    Tex *t = TX + i;
    if (!(t->on = I())) continue;
    t->sc = D(); t->water = D(); t->shore = I(); t->hard = I();
    EACH(k, TB + 1) {
      // The exporter also uses transparent texels (255) on the ground.
      // Map to the zero half of the LUT, retaining the low bits for wall masks.
      u8 *pixels = (u8 *)B(TS * TS);
      if (!pixels) return 0;
      EACH(j, TS * TS) pixels[j] &= 2 * MS - 1;
      t->m[k] = pixels;
    }
  }
  int *ids[] = { &ROAD, &SEA, &WALL, &RAIL, &NEON, &TUN, &T_RAIL, &T_NEON, &T_TUN, &T_BAM, &T_CITY, &T_ICE, &T_CLIFF }; EACH(i, 13) *ids[i] = I();
  nstar = I(); if (nstar < 0 || nstar > 8192) return 0; star = malloc(nstar * sizeof *star); if (!star) return 0; EACH(i, nstar) EACH(k, 3) star[i][k] = D();
  ST = calloc(NST, sizeof *ST); if (!ST) return 0; EACH(i, NST) { Stage *s = ST + i; s->half = D(); s->fl = I(); s->tunW = I(); EACH(a, 3) EACH(b, 2) { s->ns[a][b] = I(); if (s->ns[a][b] < 0 || s->ns[a][b] > 128) return 0; s->s[a][b] = malloc(s->ns[a][b] * sizeof(Strip)); if (!s->s[a][b]) return 0; EACH(k, s->ns[a][b]) { s->s[a][b][k].w = D(); s->s[a][b][k].m = I(); } }
    s->nl = I(); if (s->nl < 0 || s->nl > 3) return 0; EACH(k, s->nl) { Layer *l = s->l + k; l->p = D(); l->drift = D(); l->y = I(); l->h = I(); if (l->h < 0 || l->h > 4096 || !(l->d = B(BW * l->h))) return 0; }
    EACH(q, 145) { Pal *p = s->pal + q; EACH(a, 4) EACH(b, 3) p->sky[a][b] = D(); EACH(b, 3) p->fog[b] = D(); p->stars = D(); p->aurora = D(); p->rays = D(); if ((p->sun = I())) { EACH(b, 3) p->sa[b] = D(); EACH(b, 3) p->sb[b] = D(); p->sy = D(); p->sr = D(); p->sk = I(); } if (!(p->c = B(20))) return 0; EACH(k, s->nl) if (!(p->L[k] = B(LCOL * 4))) return 0; if (!(p->mat = B(nmat * 2 * MS * 4))) return 0; } }
  tcurve = B((NSEG + 1) * 4); ty = B((NSEG + 2) * 4); tst = B(NSEG + 1); tsec = B(NSEG + 1); ttun = B(NSEG + 1);
  if (!tcurve || !ty || !tst || !tsec || !ttun) return 0;
  EACH(k, 2) { wl[k] = calloc(NSEG + 2, sizeof(Wall)); if (!wl[k]) return 0; wl[k][NSEG + 1].tex = -1; EACH(i, NSEG + 1) { Wall *w = wl[k] + i; if ((w->tex = I()) >= 0) { w->off = D(); w->h = D(); } } }
  nspr = I(); if (nspr < 1 || nspr > 32768) return 0;
  spr = calloc(nspr, sizeof *spr); if (!spr) return 0;
#if SUNSTREAK_HD && defined(__linux__)
  SharedRow *table = calloc(ROW_SLOTS, sizeof *table);
  int unique = 0;
#endif
  EACH(i, nspr) {
    Spr *s = spr + i;
    s->name = B(32); s->mw = I(); s->mh = I(); s->wm = D(); s->off = D();
    s->lift = I(); s->fl = I(); s->np = I();
    if (!s->name || !memchr(s->name, 0, 32) || s->mw <= 0 || s->mw > 8192 ||
        s->mh <= 0 || s->mh > 8192 || s->np < 1 || s->np > 256) return 0;
    s->pal = B(s->np * 4); s->mi = B(s->mw * s->mh);
    if (!s->pal || !s->mi) return 0;
#if SUNSTREAK_HD && defined(__linux__)
    if (!shareRows(s, table, &unique)) return 0;
#endif
    if (SUNSTREAK_HD && !strcmp(s->name,"P:ring")) {
      s->bounds=malloc(s->mh*sizeof(Coverage));
      if(s->bounds) EACH(y,s->mh) s->bounds[y]=coverage(masterRow(s,y),s->mw);
    }
  }
#if SUNSTREAK_HD && defined(__linux__)
  free(table);
#endif
  props = calloc(NSEG + 1, sizeof *props); nprop = calloc(NSEG + 1, sizeof *nprop);
  prop0 = calloc(NSEG + 2, sizeof *prop0);
  if (!props || !nprop || !prop0) return 0;
  EACH(i, NSEG + 1) {
    nprop[i] = I(); if (nprop[i] < 0 || nprop[i] > 1024) return 0;
    prop0[i+1] = prop0[i] + nprop[i];
    if (!nprop[i]) continue;
    props[i] = malloc(nprop[i] * sizeof(Prop)); if (!props[i]) return 0;
    EACH(k, nprop[i]) {
      Prop *q = props[i] + k;
      q->s = I(); q->x = D(); q->y = D(); q->flip = I();
      if (q->s < 0 || q->s >= nspr || q->flip < 0) return 0;
    }
  }
  gone = calloc(1, prop0[NSEG + 1]); return gone && rp == end;
}

// ---- sprites: one reduced copy per width, made when first needed
static u8 nearest(Spr *s, int r, int g, int b) {
  if (!s->near) s->near = calloc(1, 32768); if (!s->near) return 1; u8 *m = s->near + ((r >> 3) << 10 | (g >> 3) << 5 | b >> 3); if (*m) return *m;
  int bd = 1 << 30; for (int i = 1; i < s->np; i++) { u32 p = s->pal[i]; int x = (int)(p & 255) - r, y = (int)(p >> 8 & 255) - g, z = (int)(p >> 16 & 255) - b, e = x * x * 2 + y * y * 4 + z * z; if (e < bd) { bd = e; *m = i; } } return *m;
}
// One picture per width: up to 40 pixels they come ready made in sizes.dat.gz; the larger ones are made on the second core.
// Only the main thread owns the cache and its byte budget. The worker
// publishes a completed prefix of the same ring through qOut. Never release
// a pending request, or anything still in use during the current draw.
enum { CACHE_SLOTS = 16384, CACHE_MASK = CACHE_SLOTS-1,
       CACHE_LIMIT = (SUNSTREAK_HD ? 24 : 80) << 20, PENDING_LIMIT = 256 };
typedef struct { Spr *s; int w; unsigned bytes; } Request;
static Request queue_[CACHE_SLOTS];
static unsigned qIn, qOut, oldest, reserved;
static sem_t work;
int syncSizes;
static int step_(const Spr *s, double wpx) { int w = imin(s->mw, rnd(wpx)); if (w > (SUNSTREAK_HD ? 72 : 40)) { int st = imax(2, rnd(w / (SUNSTREAK_HD ? 30. : 24.))); w = imin(s->mw, rnd((double)w / st) * st); } return w < 1 ? 1 : w; }
#if SUNSTREAK_HD
// Match the browser's coverage-aware mipmaps. Keep only the most recent sprite's
// pyramid per worker, since caching every master at every level costs > 280 MiB.
typedef struct { u8 r, g, b, coverage; } Texel;
typedef struct { Texel *data; int w, h; } Mip;
static const Mip *mipFor(const Spr *s, int w) {
  static _Thread_local const Spr *last;
  static _Thread_local Mip levels[16];
  static _Thread_local int count;
  if (s != last) {
    EACH(i, count) free(levels[i].data);
    int srcW = s->mw, srcH = s->mh;
    last = s; count = 0;
    while (srcW > 12 && srcH > 4 && count < 16) {
      int width = srcW / 2, height = srcH / 2;
      Texel *dst = calloc(width * height, sizeof *dst);
      if (!dst) break;
      EACH(y, height) EACH(x, width) {
        int r = 0, g = 0, b = 0, n = 0;
        EACH(i, 4) {
          int at = (y*2 + (i>>1)) * srcW + x*2 + (i&1);
          if (!count) {
            u8 idx = masterRow(s, y*2 + (i>>1))[x*2 + (i&1)];
            if (!idx) continue;
            u32 c = s->pal[idx];
            r += (c&255)*255; g += (c>>8&255)*255; b += (c>>16&255)*255; n += 255;
          } else {
            Texel c = levels[count-1].data[at];
            r += c.r*c.coverage; g += c.g*c.coverage; b += c.b*c.coverage; n += c.coverage;
          }
        }
        if (n) dst[y*width+x] = (Texel){r/n, g/n, b/n, (n+2)/4};
      }
      levels[count++] = (Mip){dst, width, height};
      srcW = width; srcH = height;
    }
  }
  int i = 0;
  while (i+1 < count && levels[i+1].w >= w * 1.05) i++;
  return count ? &levels[i] : NULL;
}
static void scaleMip(Spr *s, int w, int h, u8 *dst) {
  const Mip *m = mipFor(s, w);
  if (!m) { memset(dst, 1, w); return; }
  const double fx = (double)m->w / w, fy = (double)m->h / h, k = (double)s->mw / w;
  const double threshold = 255 * (k > 6 ? .28 : k > 3 ? .34 : .42);
  EACH(y, h) {
    int y0 = y*fy, y1 = imin(m->h, imax(y0+1, (int)((y+1)*fy)));
    EACH(x, w) {
      int x0 = x*fx, x1 = imin(m->w, imax(x0+1, (int)((x+1)*fx)));
      int r = 0, g = 0, b = 0, n = 0;
      for (int j = y0; j < y1; j++) for (int i = x0; i < x1; i++) {
        Texel c = m->data[j*m->w + i];
        r += c.r*c.coverage; g += c.g*c.coverage; b += c.b*c.coverage; n += c.coverage;
      }
      if (n && n >= (x1-x0)*(y1-y0)*threshold) dst[y*w+x] = nearest(s, r/n, g/n, b/n);
    }
  }
}
#endif
static void makeSize(Spr *s, int w) {
  Size *z = s->size + w; const int mw = s->mw, mh = s->mh, h = imax(1, rnd((double)mh * w / mw)); const double fx = (double)mw / w, fy = (double)mh / h, thr = fx > 6 ? .26 : fx > 3 ? .33 : .42; u8 *d = calloc(1,sizeBytes(w,h)); if (!d) return;
#if SUNSTREAK_HD
  if (!syncSizes && mw >= w * 2) {
    for (int y=0; y<h; y++) {
      const u8 *a = masterRow(s,(int)((y+.25)*fy));
      const u8 *b = masterRow(s,(int)((y+.75)*fy));
      for (int x=0;x<w;x++) {
        int l = (x+.25)*fx, r = (x+.75)*fx;
        u8 c0=a[l], c1=a[r], c2=b[l], c3=b[r];
        if ((!!c0 + !!c1 + !!c2 + !!c3) >= 2)
          d[y*w+x] = c0 ? c0 : c3 ? c3 : c1 ? c1 : c2;
      }
    }
  } else if (mw >= w * 2) scaleMip(s, w, h, d);
  else
#endif
  EACH(y, h) { const int y0 = y * fy, y1 = imin(mh, imax(y0 + 1, (int)((y + 1) * fy))); EACH(x, w) { const int x0 = x * fx, x1 = imin(mw, imax(x0 + 1, (int)((x + 1) * fx))); u32 r_ = 0, g = 0, b = 0, n = 0, c = 0;
    for (int j = y0; j < y1; j++) for (int i = x0; i < x1; i++) { const int v = masterRow(s,j)[i]; n++; if (v) { const u32 p = s->pal[v]; c++; r_ += p & 255; g += p >> 8 & 255; b += p >> 16 & 255; } }
    if (c && c >= n * thr) d[y * w + x] = nearest(s, r_ / c, g / c, b / c); } }
  if(hasCoverage(w)) {
    Coverage *bounds=(Coverage*)(d+((w*h+1)&~1));
    EACH(y,h) bounds[y]=coverage(d+y*w,w);
  }
  z->h = h; __atomic_store_n(&z->d, d, __ATOMIC_RELEASE);
}
static void *worker(void *u) {
#ifdef __arm__ // the MiSTer: the game has core 0, this goes to the other one, behind the sound and the driver
  cpu_set_t c; CPU_ZERO(&c); CPU_SET(1, &c); pthread_setaffinity_np(pthread_self(), sizeof c, &c); setpriority(PRIO_PROCESS, syscall(SYS_gettid), 5);
#endif
  for (;;) {
    if (sem_wait(&work)) continue;
    const unsigned i = __atomic_load_n(&qOut, __ATOMIC_RELAXED);
    Request request = queue_[i & CACHE_MASK];
    makeSize(request.s, request.w);
    __atomic_store_n(&qOut, i+1, __ATOMIC_RELEASE);
  }
  return NULL;
}
static const Size *sizeOf(Spr *s, int w) {
  if (!s->size) s->size = calloc(s->mw+1, sizeof(Size));
  if (!s->size) return NULL;
  Size *z = s->size+w;
  if (__atomic_load_n(&z->d, __ATOMIC_ACQUIRE)) return z;
  if (z->asked) return NULL;
  if (syncSizes) {
    makeSize(s,w);
    return z->d ? z : NULL;
  }
  if (qIn-__atomic_load_n(&qOut, __ATOMIC_ACQUIRE) >= PENDING_LIMIT ||
      qIn-oldest >= CACHE_SLOTS) return NULL;
  unsigned bytes = sizeBytes(w,imax(1, rnd((double)s->mh*w/s->mw)));
  if (bytes > CACHE_LIMIT-reserved) return NULL;
  static int on;
  if (!on) {
    pthread_t t;
    if (sem_init(&work,0,0) || pthread_create(&t,NULL,worker,NULL)) {
      syncSizes = 1;
      makeSize(s,w);
      return z->d ? z : NULL;
    }
    on = 1;
  }
  z->asked = 1;
  queue_[qIn++ & CACHE_MASK] = (Request){s,w,bytes};
  reserved += bytes;
  sem_post(&work);
  return NULL;
}
static void trimSizes(void) {
  // Leave room for the next approaching sprites. Limit housekeeping to
  // 32 generated sizes per picture, independent of the total art library.
  const unsigned target = CACHE_LIMIT - (2u<<20);
  if (reserved <= target && qIn-oldest <= CACHE_SLOTS-PENDING_LIMIT) return;
  const unsigned ready = __atomic_load_n(&qOut, __ATOMIC_ACQUIRE);
  for (int n=0; n<32 && oldest!=ready; n++) {
    if (reserved <= target && qIn-oldest <= CACHE_SLOTS-PENDING_LIMIT) break;
    Request r = queue_[oldest++ & CACHE_MASK];
    Size *z = r.s->size+r.w;
    reserved -= r.bytes;
    free(z->d);
    z->d = NULL;
    z->asked = 0;
  }
}
int loadSizes(const char *file) { // for each sprite: how many widths from 1, then their pictures one after the other
  gzFile f = gzopen(file, "rb"); if (!f) return 0; EACH(i, nspr) { Spr *s = spr + i; int n = 0; if (gzread(f, &n, 4) != 4 || n < 0 || n > imin(40, s->mw)) { gzclose(f); return 0; } if (!s->size) s->size = calloc(s->mw + 1, sizeof(Size)); if (!s->size) { gzclose(f); return 0; } long all = 0; for (int w = 1; w <= n; w++) all += w * (s->size[w].h = imax(1, rnd((double)s->mh * w / s->mw))); if (!all) continue; u8 *d = malloc(all); if (!d || gzread(f, d, all) != all) { gzclose(f); return 0; } for (int w = 1; w <= n; w++) { s->size[w].d = d; d += w * s->size[w].h; } } return gzclose(f) == Z_OK; }
int makeSizes(const char *file) { syncSizes = 1; gzFile f = gzopen(file, "wb9"); if (!f) return 0; EACH(i, nspr) { Spr *s = spr + i; int n = 0; while (n < imin(40, s->mw) && (double)s->mw / (n + 1) >= 1.6) n++; if (gzwrite(f, &n, 4) != 4) { gzclose(f); return 0; } for (int w = 1; w <= n; w++) { const Size *z = sizeOf(s, w); if (!z || gzwrite(f, z->d, w * z->h) != w * z->h) { gzclose(f); return 0; } } } return gzclose(f) == Z_OK; }
static void drawSpr(Spr *s, double cx, double by, double wpx, int flip, u32 fogC, int fogT) {
  if (!(wpx >= .8)) return; const int w = step_(s, s->fl & 4 ? wpx * 1.3 : wpx);
  const int h = imax(1, rnd((double)s->mh * w / s->mw)), x0 = rnd(cx - w / 2.), y0 = rnd(by) - h + (int)((double)s->lift * h / s->mh); if (x0 >= W || x0 + w <= 0 || y0 >= H || y0 + h <= 0) return;
  u32 tmp[256]; const u32 *pal = s->pal; if (fogT > 0) { for (int i = 1; i < s->np; i++) tmp[i] = mixc(pal[i], fogC, fogT); pal = tmp; }
  const int xa = imax(0, x0), xb = imin(W, x0 + w), yb = imin(H, y0 + h); const Size *z = (double)s->mw / w < 1.6 ? 0 : sizeOf(s, w); const int near_ = !z; static short col[W]; // close: read straight from the artwork
  const u8 *d = near_ ? NULL : z->d;
  if (!syncSizes && w >= 36) { const int up = step_(s, w + imax(2, rnd(w / (SUNSTREAK_HD ? 30. : 24.)))); if (up > w && (double)s->mw / up >= 1.6) sizeOf(s, up); } // the next one, before it is needed
  if (!near_ && hasCoverage(w)) {
    const Coverage *bounds=(const Coverage*)(d+((w*h+1)&~1));
    for(int y=imax(0,y0);y<yb;y++) {
      const Coverage c=bounds[y-y0];
      const u8 *row=d+(y-y0)*w;
      u32 *out=fb+y*W;
      for(int part=0;part<2;part++) {
        int a=part?c.resume:c.left,b=part?c.right:c.gap;
        if(a>=b) continue;
        int left=imax(xa,x0+(flip?w-b:a)),right=imin(xb,x0+(flip?w-a:b));
        if(left>=right) continue;
        if(flip) {
          const u8 *p=row+w-(left-x0);
          for(int x=left;x<right;x++) { int v=*--p; if(v) out[x]=pal[v]; }
        } else {
          const u8 *p=row+(left-x0);
          for(int x=left;x<right;x++,p++) if(*p) out[x]=pal[*p];
        }
      }
    }
    return;
  }
  if (!near_) {
    for (int y=imax(0,y0); y<yb; y++) {
      u32 *q = fb+y*W;
      const u8 *r = d+(y-y0)*w+(xa-x0);
      if (flip) {
        r = d+(y-y0+1)*w-(xa-x0);
        for (int x=xa;x<xb;x++) { int v=*--r; if (v) q[x]=pal[v]; }
      } else {
        for (int x=xa;x<xb;x++,r++) if (*r) q[x]=pal[*r];
      }
    }
    return;
  }
  const double fx = (double)s->mw / w, fy = (double)s->mh / h;
  for (int x = xa; x < xb; x++) {
    int i = flip ? w - 1 - (x - x0) : x - x0;
    col[x] = (int)((i + .5) * fx);
  }
  if(s->bounds && w>=96) {
    double scale=(double)w/s->mw;
    for(int y=imax(0,y0);y<yb;y++) {
      int sy=(int)((y-y0+.5)*fy);
      const u8 *row=masterRow(s,sy);
      const Coverage c=s->bounds[sy];
      u32 *out=fb+y*W;
      for(int part=0;part<2;part++) {
        int a=part?c.resume:c.left,b=part?c.right:c.gap;
        if(a>=b) continue;
        // Conservative bounds: the original column table controls sampling.
        int left=imax(xa,x0+(int)((flip?s->mw-b:a)*scale)-1);
        int right=imin(xb,x0+(int)((flip?s->mw-a:b)*scale)+2);
        for(int x=left;x<right;x++) { int v=row[col[x]]; if(v) out[x]=pal[v]; }
      }
    }
    return;
  }
  for (int y = imax(0, y0); y < yb; y++) { u32 *q = fb + y * W; const u8 *r_ = masterRow(s,(int)((y - y0 + .5) * fy)); for (int x = xa; x < xb; x++) { int v = r_[col[x]]; if (v) q[x] = pal[v]; } }
}
int sprInfo(int i, SprInfo *o) { if (i >= nspr) return 0; Spr *s = spr + i; *o = (SprInfo){ s->name, s->wm, s->off, s->np, s->pal }; return 1; }
void ghostSprite(int id, double cx, double by, double width, int alpha, u32 tint) {
  if (id<0 || id>=nspr || alpha<=0) return;
  const Spr *s=spr+id;
  int w=imax(1,imin(s->mw,rnd(width))), h=imax(1,rnd((double)s->mh*w/s->mw));
  int x0=rnd(cx-w*.5), y0=rnd(by)-h;
  for (int j=imax(0,-y0);j<h && j+y0<H;j++) {
    const u8 *r=masterRow(s,j*s->mh/h);
    for (int i=imax(0,-x0);i<w && i+x0<W;i++) {
      int k=i*s->mw/w, v=r[k]; if (!v) continue;
      int edge=k==0 || k+1==s->mw || !r[k-1] || !r[k+1];
      u32 *pixel=fb+(y0+j)*W+x0+i;
      u32 color=edge?tint:mixc(s->pal[v],tint,j%3?110:205);
      *pixel=mixc(*pixel,color,edge?imin(255,alpha*7/5):alpha);
    }
  }
}
void sprite(int id, double cx, double by, double w, int flip, u32 fogC, int fogT) { if (id >= 0 && id < nspr) drawSpr(spr + id, cx, by, w, flip, fogC, fogT); }
void groundShadow(double cx, double y, double rx, int ry) { if (ry < 0 || !(rx > 0)) return; for (int j = -ry; j <= ry; j++) { int w = rnd(rx * sqrt(1 - j * j / (ry * ry + .5))), Y = rnd(y) + j; if (Y < 0 || Y >= H) continue; for (int x = imax(0, rnd(cx) - w), e = imin(W - 1, rnd(cx) + w); x <= e; x++) fb[Y * W + x] = mixc(fb[Y * W + x], 0xff000000, 130); } }

// ---- colours of a material in the fog
static struct { const u32 *src; u32 fog, c[2 * MS]; int fg; } pcache[512];
static const u32 *matPal(const Pal *pal, int m, int band, int fg, u32 fogC) {
  const u32 *src = pal->mat + m * 2 * MS + band * MS; __typeof__(pcache[0]) *e = pcache + (((uintptr_t)src >> 5) * 17 + fg + (fogC >> 3) * 5 & 511);
  if (e->src != src || e->fg != fg || e->fog != fogC) { e->src = src; e->fg = fg; e->fog = fogC; EACH(i, MS) e->c[i] = q565(mixc(src[i], fogC, fg * 16)); } return e->c;
}
static inline int fogLv(double z) { double t = z / 370, a = t * t; return imin(16, rnd(16 * (a * .55 + a * a * t * .6))); }

// ---- sky
static int skyShift;
static Size skyMonster;
static void drawBack(u32 *buf, const Stage *S, const Pal *pal, int hor, struct View *view) {
  const int vd = S->fl & VOID_, lim = vd ? H : imin(H, hor); double c[3], t = view->time;
#define PUT(X_, Y_, C_) do { int px = X_, py = Y_; if (px >= 0 && px < W && py >= 0 && py < lim) buf[py * W + px] = C_; } while (0)
  EACH(y, lim) { u32 *row = buf + y * W;
    double f = clampd(1 - (vd ? fabs(hor - y) / (120 * K) : (double)(hor - y) / rnd(88. * K)), 0, 1) * 3; int i = imin(2, (int)f); mix3(c, pal->sky[i], pal->sky[i + 1], f - i); int lo[3]; double fr[3]; EACH(k, 3) { lo[k] = fl(c[k] / 10); fr[k] = c[k] / 10 - lo[k]; }
    EACH(x, 8) { double b = (bay(x, y) + .5) / 64; row[x] = q565(0xff000000 | imin(255, (lo[2] + (fr[2] > b)) * 10) << 16 | imin(255, (lo[1] + (fr[1] > b)) * 10) << 8 | imin(255, (lo[0] + (fr[0] > b)) * 10)); } for (int x = 8; x < W; x += 8) memcpy(row + x, row, 32); }
  if (pal->stars > .05) { double sc = view->head * .1 * K; EACH(i, nstar) { const double *s = star[i]; int X = (int)(fmod(fmod(s[0] - sc, BW) + BW, BW)), Y = (int)(vd ? s[1] : s[1] * .45); if (s[2] > pal->stars * .6) continue; int tw = (int)(t * 3 + s[2] * 90) % 7; PUT(X, Y, tw == 0 ? 0xffffffff : s[2] > .3 ? 0xffc89890 : 0xffffd8c8); if (s[2] < .035) { PUT(X - 1, Y, 0xffb08878); PUT(X + 1, Y, 0xffb08878); PUT(X, Y - 1, 0xffb08878); PUT(X, Y + 1, 0xffb08878); } } }
  if (pal->aurora > .1) EACH(x, W) { double u = ((double)x / K + view->head * .12) * .021; EACH(k, 2) { double y0 = (16 + k * 14 + sin(u + t * .25 + k * 2) * 9 + sin(u * 2.7 - t * .4) * 4) * K, l = (20 + sin(u * 5 + k) * 8) * K, m = (.75 + .25 * sin(u * 17 + t)) * pal->aurora * 42; for (int q = 0; q < l; q++) { int Y = (int)(y0 + q); if (Y >= 0 && Y < lim && bay(x, Y) < (1 - q / l) * m) buf[Y * W + x] = k ? 0xffd868a8 : q < 5 * K ? 0xffd8ffa0 : 0xffa0e848; } } }
  if (pal->rays > .1) { enum { stride = SUNSTREAK_HD ? 1 : 10 }; float tab[stride * (W + H)]; EACH(i, stride * (W + hor)) { double u = i / (stride * K) + view->head * .1; tab[i] = (float)((sin(u * .045 + t * .3) + sin(u * .1 - t * .22) * .7 - .75) * 34 * pal->rays); } EACH(y, lim) { float m = 1 - (float)y / hor; EACH(x, W) if (bay(x, y) < tab[x * stride + (SUNSTREAK_HD ? (int)(y * .7) : y * 7)] * m) buf[y * W + x] = 0xfffff8c8; } }
  if (pal->sun && pal->sr > 2) {
    const int R = rnd(pal->sr * K), cx = rnd(fmod(fmod((96 - view->head * .16) * K, BW) + BW * 1.5, BW) - BW / 2 + CX), cy = hor - rnd((view->tape > 0 ? lerp(pal->sy,42,view->tape) : pal->sy) * K); view->sunX = cx; view->sunY = cy;
    if (cx > -80 * K && cx < W + 80 * K) { const u32 gl = p3(pal->sb), sa = p3(pal->sa); for (int y = -R * 2; y <= R * 2; y++) { if (cy + y < 0 || cy + y >= lim) continue; for (int x = -R * 2; x <= R * 2; x++) { if (cx + x < 0 || cx + x >= W || x * x + y * y >= 4 * R * R) continue; double d = sqrt(x * x + y * y) / R; u32 *q = buf + (cy + y) * W + cx + x;
      if (d <= 1) { if (pal->sk == 1 && y > 0) { double g = (double)y / R * 6; int k = fl(g); if (g - k < .12 + k * .1) continue; } u32 a = mixc(sa, gl, (int)clampd(rnd(((double)y / R * .5 + .5) * 10 + (bay(x, y) / 64. - .5)) * 25.6, 0, 256)); if (pal->sk == 2) { double sx = (double)x / K, sy = (double)y / K; if (sin(sx * .9 + 1) * sin(sy * .7 + 2) + sin(sx * .3 + sy * .4) > .9) a = mixc(a, 0xffc09890, 110); } *q = q565(a); }
      else if (bay(cx + x, cy + y) < (2 - d) * (2 - d) * 26) *q = q565(mixc(*q, gl, 128)); } } }
  } else view->sunX = -9999;
  EACH(k, S->nl) { const Layer *L = S->l + k; const int off = (int)fmod(fmod(rnd((view->head * L->p + L->drift * t * 60) * K), BW) + BW, BW), y0 = hor + rnd(L->y * K) - L->h;
    for (int y = imax(0, y0); y < imin(lim, y0 + L->h); y++) { const u8 *s = L->d + (y - y0) * BW; double h = (hor - y) / K; int hz = !vd && k > 0 && h < 12 ? (12 - h) * 11 : 0; u32 rp_[LCOL]; EACH(i, LCOL) rp_[i] = q565(hz ? mixc(pal->L[k][i], pal->c[0], hz) : pal->L[k][i]); u32 *q = buf + y * W; EACH(x, W) { int v = s[(x + off) & (BW - 1)]; if (v) q[x] = rp_[v]; } } }
#if SUNSTREAK_HD
  if (S->fl & 64) {
    const int X = rnd(fmod(fmod((620 + t * 1.6 - view->head * .3) * K, BW) + BW, BW) - 360);
    Spr *kaiju = spr + nspr - 1;
    if (X < W + 120 && !strcmp(kaiju->name, "hdk") && kaiju->mw >= 104) {
      const Size *s = skyMonster.d ? &skyMonster : sizeOf(kaiju, 104);
      if (s) {
        const double black[3] = {0}, pink[3] = {255,120,200};
        mix3(c, pal->sky[2], black, .72); u32 body = p3(c);
        mix3(c, pal->sky[2], pink, .25); u32 rim = p3(c);
        int y0 = hor - s->h + 2 + rnd(sin(t * 1.4));
        EACH(y, s->h) EACH(x, 104) {
          const u8 *p = s->d + y * 104 + x;
          if (*p) PUT(X + x, y0 + y, x && p[-1] ? body : rim);
        }
        if ((int)(t * 2) % 9) EACH(i, 3) {
          PUT(X + 21 + i, y0 + 21, 0xff40ffff);
          if (i) PUT(X + 21 + i, y0 + 20, 0xff80ffff);
        }
        if (fmod(t, 9) < 1.4) {
          const int length = fmod(t, 9) * 170;
          EACH(i, length) {
            int w = 1 + ((i + (int)(t * 60)) % 9 < 3);
            for (int j = -w - 1; j <= w + 1; j++)
              PUT(X + 6 - i, y0 + 32 + (int)(i * .12) + j, abs(j) > w ? 0xffff6020 : j ? 0xffffc060 : 0xffffffff);
          }
        }
      }
    }
  }
  if (S->fl & 128) EACH(v, 2) {
    int X = rnd(fmod(fmod(((v ? 800 : 300) - view->head * .22) * K, BW) + BW, BW));
    if (X > W + 110) X -= BW;
    if (X < -140) continue;
    const int top = hor - rnd((v ? 46 : 63) * K);
    const double scale = fmod(t, 5) < 2.4 ? 1 : .35;
    const double light[3] = {90,70,80}, dark[3] = {40,24,34}, mid[3] = {64,46,56};
    mix3(c, pal->sky[1], light, .7); u32 a = p3(c);
    mix3(c, pal->sky[0], dark, .8); u32 b = p3(c);
    mix3(c, pal->sky[1], mid, .78); u32 m = p3(c);
    EACH(i, 14) {
      double f = fmod(t * .14 + i / 14., 1), r = (3 + f * 11) * K;
      int x = X + (f * 34 + sin(i * 5) * 5) * K, y = top - (4 + f * 44) * K;
      for (int j = -r; j <= r; j++) for (int k = -r; k <= r; k++)
        if (k*k + j*j < r*r && bay(x+k, y+j) < 44 * (1-f))
          PUT(x+k, y+j, j+k < -r*.5 ? a : j+k < r*.3 ? m : b);
    }
    EACH(i, 80) {
      double f = fmod(t * .7 + i * .137, 1);
      int x = X + (fmod(i * 2.4, 2) - 1) * 26 * K * f;
      int y = top - sin(f * 2.4) * (26 + i % 5 * 5) * K * scale;
      u32 fire = f < .3 ? 0xff90ffff : f < .6 ? 0xff20a0ff : 0xff1040e0;
      PUT(x, y, fire); PUT(x+1, y, fire); PUT(x, y+1, 0xff1050f0);
      if (i % 4 == 0) { PUT(x+1, y+1, 0xff1050f0); PUT(x, y-1, fire); }
    }
  }
#else
  if (S->fl & 64) { const double bw = BW; const int X = rnd(fmod(fmod(620 + t * 1.6 - view->head * .3, bw) + bw, bw) - 200), Y = hor / K, st = (int)(sin(t * 1.4) * 2); static const double o[3]; mix3(c, pal->sky[2], o, .72); const u32 b = p3(c);
#define DOT(X_, Y_, C_) do { const int dx = X_, dy = Y_; EACH(b_, K) EACH(a_, K) PUT(dx * K + a_, dy * K + b_, C_); } while (0)
#define R(x_, y_, w_, h_) EACH(j, h_) EACH(i, w_) DOT(X + (x_) + i, Y - (y_) + j, b)
    R(0, 34, 18, 34); R(-3, 14, 9, 14 + st); R(12, 14, 9, 14 - st); R(2, 48, 13, 16); R(-6, 52, 14, 8); R(-7, 47, 8, 3); R(-6, 30, 8, 3); R(-8, 32 + st, 3, 5); EACH(n, 16) { const int h = (int)(12 - n * .7); R(17 + n, h, 4, 6); } EACH(n, 6) { const int x = 15 + (n > 3 ? 3 : n); R(x, 50 - n * 7, 5 - n % 2 * 2, 4); } DOT(X - 1, Y - 49, 0xff40ffff); DOT(X, Y - 49, 0xff40ffff);
    if (fmod(t, 9) < 1.4) { const int l = (int)(fmod(t, 9) * 90); EACH(i, l) { DOT(X - 8 - i, Y - 46 + (int)(i * .12), i & 3 ? 0xffffff80 : 0xffffffff); DOT(X - 8 - i, Y - 45 + (int)(i * .12), 0xffff9040); } } }
  if (S->fl & 128) EACH(v, 2) { const int bx = v ? 800 : 300, X = rnd(fmod(fmod(bx - view->head * .22, BW) + BW, BW)), Xa = X > 320 + 60 ? X - BW : X, top = hor / K - (v ? 46 : 63); const double ph = fmod(t, 5); static const double c1[3] = { 90, 70, 80 }, c2[3] = { 40, 24, 34 }; double m[3]; mix3(m, pal->sky[1], c1, .7); const u32 s1 = p3(m); mix3(m, pal->sky[0], c2, .8); const u32 s2 = p3(m);
    EACH(i, 34) { const double q = fmod(t * .7 + i * .137, 1), a = fmod(i * 2.4, 2) - 1; const int x = (int)(Xa + a * 26 * q), y = (int)(top - sin(q * 2.4) * (26 + i % 5 * 5) * (ph < 2.4 ? 1 : .35)); DOT(x, y, q < .3 ? 0xff90ffff : q < .6 ? 0xff20a0ff : 0xff1040e0); DOT(x + 1, y, 0xff1050f0); }
    EACH(i, 12) { const double q = fmod(t * .14 + i / 12., 1), r = 3 + q * 11; const int x = (int)(Xa + q * 34 + sin(i * 5) * 5), y = (int)(top - 4 - q * 44); for (double j = -r; j <= r; j++) for (double k = -r; k <= r; k++) if (k * k + j * j < r * r && bay((int)(x + k), (int)(y + j)) < 40 * (1 - q)) DOT((int)(x + k), (int)(y + j), j < -r * .2 && k < 0 ? s1 : s2); } }
#endif
}


// The second core paints distant layers independently. Only the main thread
// publishes a completed sky, and scrolls it vertically with the live horizon.
#if SUNSTREAK_HD
typedef struct {
  struct View view;
  const Stage *stage, *next;
  const Pal *pal, *nextPal;
  double blend;
  int hor;
  u32 pixels[W * H];
} Sky;
static Sky skies[2];
static int shown, pending;
static sem_t skyStart, skyDone;

static void *skyThread(void *unused) {
#ifdef __arm__
  cpu_set_t c; CPU_ZERO(&c); CPU_SET(1,&c);
  pthread_setaffinity_np(pthread_self(), sizeof c, &c);
#endif
  for (;;) {
    if (sem_wait(&skyStart)) continue;
    Sky *job = skies + (1 - shown);
    drawBack(job->pixels, job->stage, job->pal, job->hor, &job->view);
    if (job->next) {
      static u32 incoming[W * H];
      drawBack(incoming, job->next, job->nextPal, job->hor, &job->view);
      if (job->next->fl & VOID_) memcpy(job->pixels+job->hor*W, incoming+job->hor*W, (H-job->hor)*W*4);
      EACH(y,job->hor) EACH(x,W)
        if (bay(x,y)<job->blend) job->pixels[y*W+x] = incoming[y*W+x];
    }
    sem_post(&skyDone);
  }
  return NULL;
}
static int startSky(void) {
  static int status;
  if (status) return status > 0;
  Spr *kaiju = spr + nspr - 1;
  if (!strcmp(kaiju->name, "hdk")) {
    int w = 104, h = imax(1, rnd((double)kaiju->mh*w/kaiju->mw));
    skyMonster.h = h; skyMonster.d = calloc(w, h);
    if (!skyMonster.d) { status = -1; return 0; }
    scaleMip(kaiju, w, h, skyMonster.d);
  }
  pthread_t id;
  status = sem_init(&skyStart,0,0) || sem_init(&skyDone,0,0) ||
    pthread_create(&id,NULL,skyThread,NULL) ? -1 : 1;
  return status > 0;
}
static u32 *background(const Stage *stage, const Pal *pal, int hor, const Stage *next, const Pal *nextPal, double d) {
  if (pending && !sem_trywait(&skyDone)) { shown ^= 1; pending = 0; }
  Sky *front = skies + shown;
  if (!front->stage || (front->stage != stage && front->next != stage) || fabs(front->view.head - V.head) > 160) {
    front->stage = stage; front->next = NULL; front->view = V; front->hor = hor;
    drawBack(front->pixels,stage,pal,hor,&front->view);
  }
  if (!pending) {
    Sky *job = skies + (1 - shown);
    job->stage = stage; job->view = V; job->hor = hor; job->pal = pal;
    job->next = next; job->nextPal = nextPal; job->blend = d * 66;
    pending = 1; sem_post(&skyStart);
  }
  const int delta = hor - front->hor;
  V.sunX = front->view.sunX; V.sunY = front->view.sunY + delta;
  skyShift = delta;
  return front->pixels;
}
#endif
static const u32 *reflection;


// Wet roads use the same Bayer mask and RGB565 quantization as the scalar path.
static void reflectRow(u32 *row, const u32 *mirror, int y, int a, int b, int wob, int lim, int k) {
  int x = a;
#if defined(__ARM_NEON) && SUNSTREAK_HD
  // At thresholds up to 32 the Bayer mask admits only one pixel parity per row.
  // Unzip eight pixels, blend four lanes and weave the untouched lanes back in.
  if (lim <= 32 && b-a >= 16) {
    const int parity = y & 1;
    const uint32x4_t pattern = {bay(parity,y), bay(2+parity,y), bay(4+parity,y), bay(6+parity,y)};
    const uint32x4_t mask = vcltq_u32(pattern,vdupq_n_u32(lim));
    if (parity && lim <= 16) return;
    const uint8x8_t w = vdup_n_u8(k), inv = vdup_n_u8(256-k);
    for (; x<b && ((x&7) || x+wob<0); x++)
      if (bay(x,y)<lim) row[x]=q565(mixc(row[x],mirror[imax(0,imin(W-1,x+wob))],k));
    for (; x+8<=b && x+wob+8<=W; x+=8) {
      uint32x4x2_t pairs = vld2q_u32(row+x);
      const uint32x4x2_t sky = vld2q_u32(mirror+x+wob);
      const uint32x4_t a4 = parity ? pairs.val[1] : pairs.val[0];
      const uint8x16_t u = vreinterpretq_u8_u32(a4);
      const uint8x16_t v = vreinterpretq_u8_u32(parity ? sky.val[1] : sky.val[0]);
      const uint16x8_t lo = vmlal_u8(vmull_u8(vget_low_u8(u),inv),vget_low_u8(v),w);
      const uint16x8_t hi = vmlal_u8(vmull_u8(vget_high_u8(u),inv),vget_high_u8(v),w);
      const uint8x16_t c = vcombine_u8(vshrn_n_u16(lo,8),vshrn_n_u16(hi,8));
      // mixc always emits opaque road pixels, even if a sky layer has zero alpha.
      const uint32x4_t rgb = vorrq_u32(vandq_u32(vreinterpretq_u32_u8(c),vdupq_n_u32(0x00f8fcf8)),
                                      vdupq_n_u32(0xff000000));
      const uint32x4_t result = vbslq_u32(mask,rgb,a4);
      if (parity) pairs.val[1] = result;
      else pairs.val[0] = result;
      vst2q_u32(row+x,pairs);
    }
  }
#endif
  for (; x<b; x++) if (bay(x,y)<lim) row[x] = q565(mixc(row[x],mirror[imax(0,imin(W-1,x+wob))],k));
}
// ---- ground
typedef struct { double X, s, z, wz; int y, fg; const Pal *pal; u32 fogC, *row; } Row;
static void span(const Row *r, double a, double b, int mat) {
  int x0 = a < 0 ? 0 : (int)a, x1 = b > W ? W : (int)b; if (x1 <= x0) return; const Tex *t = TX + mat; if (!t->on) return;
  const double foot = r->z * r->z / (FOC * CAMH) * t->sc, wz = r->wz; const u8 *tx = t->m[foot < 1.3 ? 0 : foot < 2.6 ? 1 : foot < 5 ? 2 : foot < 10 ? 3 : foot < 20 ? 4 : foot < 40 ? 5 : 6]; const u32 *P = matPal(r->pal, mat, t->water ? 0 : fl(wz / 9) & 1, r->fg, r->fogC);
  const double du = t->sc / r->s, u0 = (x0 + .5 - r->X) * du + 6400 + (t->water ? sin(wz * .3 + V.time * 1.5) * t->water * 1.5 * TK : 0), vf = wz * t->sc + (t->water ? V.time * 5 * t->water * TK : 0);
  u32 *q = r->row, u = (u32)(int64_t)(u0 * 65536); const u32 d = (u32)(int64_t)(du * 65536);
  if (SUNSTREAK_HD && !syncSizes && mat == ROAD) {
    const u8 *l = tx + ((fl(vf) & TM) << TB);
    int x=x0;
    for (; x+1 < x1; x+=2,u+=2*d) {
      const u32 c = P[l[u >> 16 & TM]];
      q[x] = q[x+1] = c;
    }
    if (x < x1) q[x] = P[l[u >> 16 & TM]];
  } else if (du < .8 && !t->hard) { // up close: dither between texels so that the grain stays one pixel
    const int by = r->y & 7; const u8 *line[8]; int bu[8]; EACH(i, 8) { int x = x0 + i; line[x & 7] = tx + ((fl(vf + (bay(by, x + 3) - 32) / 64.) & TM) << TB); bu[x & 7] = (bay(x, by) - 32) * 1024; }
    for (int x = x0; x < x1; x++, u += d) q[x] = P[line[x & 7][(u + bu[x & 7]) >> 16 & TM]];
  } else { const u8 *l = tx + ((fl(vf) & TM) << TB); for (int x = x0; x < x1; x++, u += d) q[x] = P[l[u >> 16 & TM]]; }
  if (mat == SEA && V.sunX > -9000 && r->z > 14) { const double w = 5 * K + (r->y - V.hor) * .5; const u32 g = q565(p3(r->pal->sa)); for (int x = imax(x0, (int)(V.sunX - w)); x < imin(x1, cl(V.sunX + w)); x++) if (bay(x + (int)(V.time * 9), r->y * 3 + (int)(V.time * 4)) < 26 - fabs(x - V.sunX) / w * 22) q[x] = g; }
}
static void flat(const Row *r, double a, double b, u32 c) { if (b < 0) return; int x0 = imax(0, rnd(a)), x1 = imin(W, imax(rnd(b), x0 + (r->s > 1.6 * K))); while (x0 < x1) r->row[x0++] = c; }
#if SUNSTREAK_HD
// Reflective asphalt uses a single midtone on each scanline under the
// moving sky pattern. Keep its palette band, fog, Bayer grid and road
// markings. Neither the world projection nor the car is downsampled.
static void gloss(const Row *r,const u32 *mirror,int a,int b,int wob,int lim){
  if (a>=b) return;
  u32 *out=r->row;
  const u32 c=matPal(r->pal,ROAD,fl(r->wz/9)&1,r->fg,r->fogC)[MS/2];
  int x=a;
#if defined(__ARM_NEON)
  const uint32x4_t base=vdupq_n_u32(c), bits=vdupq_n_u32(0x00f8fcf8);
  const uint32x4_t alpha=vdupq_n_u32(0xff000000);
  const int p=r->y&1;
  const uint32x4_t pattern={bay(p,r->y),bay(2+p,r->y),bay(4+p,r->y),bay(6+p,r->y)};
  const uint32x4_t mask=vcltq_u32(pattern,vdupq_n_u32(lim));
  for(;x<b && ((x&7)||x+wob<0);x++)
    out[x]=bay(x,r->y)<lim?q565(mixc(c,mirror[imax(0,imin(W-1,x+wob))],128)):c;
  const int end=imin(b,W-wob)-7;
#define GLOSS_LANES(P) do { \
    for(;x<end;x+=8) { \
      const uint32x4x2_t sky=vld2q_u32(mirror+x+wob); \
      const uint8x16_t avg=vhaddq_u8(vreinterpretq_u8_u32(base),vreinterpretq_u8_u32(sky.val[P])); \
      const uint32x4_t mix=vorrq_u32(alpha,vandq_u32(vreinterpretq_u32_u8(avg),bits)); \
      uint32x4x2_t pair; pair.val[P]=vbslq_u32(mask,mix,base);pair.val[1-P]=base; \
      vst2q_u32(out+x,pair); \
    } \
  } while (0)
  if (p) GLOSS_LANES(1); else GLOSS_LANES(0);
#undef GLOSS_LANES
#endif
  for(;x<b;x++) out[x]=bay(x,r->y)<lim?q565(mixc(c,mirror[imax(0,imin(W-1,x+wob))],128)):c;
}
#endif
static void groundRow(const Row *r, int seg, const Stage *S) {
  const int sc = tsec[seg] % 3; const double s = r->s, X = r->X, wz = r->wz, hw = S->half * s, eL = X - hw, eR = X + hw;
  if (!ttun[seg]) EACH(side, 2) { const int sg = side ? 1 : -1; double e = side ? eR : eL, w = 0; const Strip *l = S->s[sc][side]; EACH(i, S->ns[sc][side]) { w += l[i].w; double n = X + sg * (S->half + w) * s; if (TX[l[i].m].shore) n += sg * (sin(wz * .07) * 1.6 + sin(V.time * 1.3 + wz * .11) * .9) * s; n = rnd(side ? fmin(n, W) : fmax(n, 0)); if (side) span(r, rnd(e), n, l[i].m); else span(r, n, rnd(e), l[i].m); e = n; if (side ? e >= W : e <= 0) break; } }
  else span(r, 0, W, ROAD);
  const int a = rnd(clampd(eL, -9999, 99999)), b = rnd(clampd(eR, -9999, 99999)), y = r->y;
  const int my = rnd(V.hor - (y - V.hor) * .8 - 1);
  if(SUNSTREAK_HD && !syncSizes && my>=0 && (S->fl & (WET | GLASS))) {
#if SUNSTREAK_HD
    const int wet=S->fl&WET,wob=rnd(sin(wz*1.7+V.time*4)*(wet?2.4:1)*K);
    gloss(r,reflection+imax(0,imin(H-1,my-skyShift))*W,imax(0,a),imin(W,b),wob,wet?30:24);
#endif
  } else {
  span(r, a, b, ROAD);
  if (S->fl & (WET | GLASS | ICE)) { if (my >= 0) { const int wet = S->fl & WET, wob = rnd(sin(wz * 1.7 + V.time * 4) * (wet ? 2.4 : 1) * K), lim = wet ? 30 : S->fl & GLASS ? 24 : 15, k = wet ? 150 : 120; const u32 *m = reflection + imax(0,imin(H-1,my-skyShift)) * W; reflectRow(r->row,m,y,imax(0,a),imin(W,b),wob,lim,k); } }
  }
  const u32 rc = q565(mixc(r->pal->c[2 + (fl(wz / 3) & 1)], r->fogC, r->fg * 16)), lc = q565(mixc(r->pal->c[4], r->fogC, r->fg * 16)); const double rw = .85 * s, lw = .17 * s;
  flat(r, eL - rw, eL, rc); flat(r, eR, eR + rw, rc); flat(r, eL + s * .45, eL + s * .45 + lw, lc); flat(r, eR - s * .45 - lw, eR - s * .45, lc);
  if (fmod(wz, 12) < 5) { double l = S->half / 3 * s; flat(r, X - l - lw / 2, X - l + lw / 2, lc); flat(r, X + l - lw / 2, X + l + lw / 2, lc); }
  if (seg == START || seg == TOTAL || (seg > START && tsec[seg] != tsec[seg - 1])) { int c = fl(wz) & 1; EACH(i, 16) flat(r, eL + hw * i / 8, eL + hw * (i + 1) / 8, (i + c) & 1 ? 0xffffffff : 0xff181010); }
}

// ---- walls: textured quads along the road
typedef struct { double X, Y, s, z, wx; } Proj;
#if SUNSTREAK_HD
// The city walls fill up to half of the screen. Paint pairs of columns
// in short bands to keep adjacent framebuffer lines resident in L1.
typedef struct {
  const u32 *pal;
  const u8 *strip;
  int start,end,v,delta;
} CityPair;
static u8 tower[5][TS][TS];
static const Tex *citySource;
static void cityWall(const Proj *p1,const Proj *p2,const Tex *t,
                     double off,double xf,double dx,double tf,double tn,
                     const Pal *pal,u32 fogC,int ns,int a,int b) {
  if (citySource!=t) {
    EACH(l,5) EACH(u,TS) EACH(v,TS) tower[l][u][v]=t->m[l][v*TS+u]&(MS-1);
    citySource=t;
  }
  CityPair columns[W/2];
  int first=H,last=0;
  const double scale=FOC*fmax(3,fabs(off));
  for(int x=a;x<b;x+=2) {
    const double k=clampd((x+1.-xf)/dx,0,1),s=lerp(p2->s,p1->s,k);
    const double top=lerp(tf,tn,k),base=lerp(p2->Y,p1->Y,k);
    CityPair *c=columns+((x-a)>>1);
    c->start=imax(0,cl(top-.5)); c->end=imin(H,cl(base-.5));
    if(c->start>=c->end) continue;
    first=imin(first,c->start); last=imax(last,c->end);
    const double z=FOC/s, wz=V.camZ+z, step=TS/(s*26);
    c->pal=matPal(pal,WALL,fl(wz/20)&1,fogLv(z),fogC);
    const double f=fmax(z*z/scale*t->sc*.7,TS/fmax(1,base-top));
    int l=f<1.5 ? 0 : f<3 ? 1 : f<6 ? 2 : f<12 ? 3 : 4;
    c->strip=tower[l][(fl(wz*t->sc)+ns)&TM];
    c->delta=rnd(step*65536.); c->v=rnd((base-c->start)*step*65536.);
  }
  for(int band=first;band<last;band+=24) {
    for(int x=a;x<b;x+=2) {
      CityPair *c=columns+((x-a)>>1);
      const int top=imax(band,c->start),end=imin(band+24,c->end);
      if (top>=end) continue;
      const u8 *tx=c->strip; const u32 *p=c->pal;
      int v=c->v,step=c->delta;
      for(int y=top;y<end;y++,v-=step){
        u32 value=p[tx[TM-((v>>16)&TM)]];
        fb[y*W+x]=value; fb[y*W+x+1]=value;
      }
      c->v=v;
    }
  }
}
// The 2560-byte framebuffer stride maps many rows onto the same L1 sets.
// Draw tall crystal columns in short bands so adjacent columns share lines.
typedef struct {
  const u32 *palette;
  const u8 *texture;
  unsigned v, step;
  int top, bottom, solid;
} CrystalColumn;
// A crystal typically has one transparent prefix followed by an opaque
// column. Preserve holes and unusual textures with the normal mask path.
typedef struct { u8 prefix, solid, pixel[TS]; } CrystalStrip;
static CrystalStrip strips[5][TS];
static const Tex *stripSource;
static void prepareCrystals(const Tex *t) {
  EACH(level,5) EACH(u,TS) {
    CrystalStrip *strip=&strips[level][u];
    EACH(y,TS) strip->pixel[y]=t->m[level][y*TS+u];
    int i=0;
    while(i<TS && strip->pixel[i]>=MS) i++;
    strip->prefix=i;
    while(i<TS && strip->pixel[i]<MS) i++;
    strip->solid=i==TS;
  }
  stripSource=t;
}
static void crystals(const Proj *nearP,const Proj *farP,const Tex *t,
                     double off,double xf,double dx,double tf,double tn,
                     const Pal *pal,u32 fogC,int a,int b) {
  if(t!=stripSource) prepareCrystals(t);
  CrystalColumn col[W];
  int first=H,last=0;
  for(int x=a;x<b;x++) {
    double k=clampd((x+.5-xf)/dx,0,1);
    double base=lerp(farP->Y,nearP->Y,k),top=lerp(tf,tn,k);
    CrystalColumn *p=col+x;
    p->top=imax(0,cl(top-.5)); p->bottom=imin(H,cl(base-.5));
    if(p->top>=p->bottom) continue;
    first=imin(first,p->top); last=imax(last,p->bottom);
    double z=FOC/lerp(farP->s,nearP->s,k);
    p->palette=matPal(pal,WALL,0,fogLv(z),fogC);
    double f=fmax(z*z/(FOC*fmax(3,fabs(off)))*t->sc*.7,TS/fmax(1,base-top));
    int level=f<1.5 ? 0 : f<3 ? 1 : f<6 ? 2 : f<12 ? 3 : 4;
    const CrystalStrip *strip=&strips[level][fl((V.camZ+z)*t->sc)&TM];
    p->texture=strip->pixel;
    p->solid=strip->solid;
    float dv=TS/(base-top),v=(p->top+.5-top)*dv;
    p->step=rnd(dv*65536.); p->v=rnd(v*65536.);
    unsigned threshold=(unsigned)strip->prefix<<16;
    if(strip->prefix==TS) { p->top=p->bottom;continue; }
    if(p->v<threshold) {
      if(!p->step) { p->top=p->bottom;continue; }
      unsigned skip=(threshold-p->v+p->step-1)/p->step;
      p->v+=skip*p->step;
      p->top+=skip;
    }
  }
  for(int band=first;band<last;band+=24) {
    for(int x=a;x<b;x++) {
      CrystalColumn *p=col+x;
      int start=imax(band,p->top),end=imin(band+24,p->bottom);
      if(start>=end) continue;
      const u8 *tx=p->texture;
      const u32 *P=p->palette;
      unsigned v=p->v,step=p->step;
      if(p->solid) {
        for(int y=start;y<end;y++,v+=step) fb[y*W+x]=P[tx[imin(TM,v>>16)]];
      } else for(int y=start;y<end;y++,v+=step) {
        unsigned c=tx[imin(TM,v>>16)];
        if(c<MS) fb[y*W+x]=P[c];
      }
      p->v=v;
    }
  }
}
#endif
static void wall(const Proj *p1, const Proj *p2, double off, double h1, double h2, int tex, const Pal *pal, int mat, int seg, u32 fogC) {
  const double xn = p1->X + off * p1->s, xf = p2->X + off * p2->s; const Tex *t = TX + tex; if ((xn < 0 && xf < 0) || (xn >= W && xf >= W)) return; int a = cl(clampd(fmin(xn, xf), -9999, 99999) - .5), b = cl(clampd(fmax(xn, xf), -9999, 99999) - .5); if (b <= a) { if (b < a) return; b = a + 1; } a = imax(0, a); b = imin(W, b);
  const double dx = xn - xf ? xn - xf : 1e-6, tn = p1->Y - h1 * p1->s, tf = p2->Y - h2 * p2->s; const int soft = tex == T_RAIL || tex == T_NEON || tex == T_TUN || tex == T_BAM, city = tex == T_CITY, ns = city ? seg / 5 * 23 : 0;
#if SUNSTREAK_HD
  if(!syncSizes && city && mat==WALL && b-a>=8) {
    const int end=b-((b-a)&1);
    cityWall(p1,p2,t,off,xf,dx,tf,tn,pal,fogC,ns,a,end);
    if(end==b) return;
    a=end;
  }
  if(!syncSizes && V.stage==7 && mat==WALL && !city && b-a>=8 &&
     (p1->s*h1>64 || p2->s*h2>64)) {
    crystals(p1,p2,t,off,xf,dx,tf,tn,pal,fogC,a,b);
    return;
  }
#endif
  for (int x = a; x < b; x++) {
    const double k = clampd((x + .5 - xf) / dx, 0, 1), s = lerp(p2->s, p1->s, k), z = FOC / s, yb = lerp(p2->Y, p1->Y, k), yt = lerp(tf, tn, k), wz = V.camZ + z; const int y0 = imax(0, cl(yt - .5)), y1 = imin(H, cl(yb - .5)); if (y1 <= y0) continue;
    const u32 *P = matPal(pal, mat, city ? fl(wz / 20) & 1 : 0, fogLv(z), fogC); const double fv = TS / fmax(1, yb - yt), f = fmax(z * z / (FOC * fmax(3, fabs(off))) * t->sc * .7, fv); const u8 *tx = t->m[f < 1.5 ? 0 : f < 3 ? 1 : f < 6 ? 2 : f < 12 ? 3 : 4]; const int u = (fl(wz * t->sc) + ns) & TM; const float dv = TS / (yb - yt); float v = (y0 + .5 - yt) * dv; u32 *q = fb + y0 * W + x;
    if (SUNSTREAK_HD && !syncSizes) {
      // Fixed-point texture coordinates keep the vertical inner loop integer.
      if (city) {
        const double step = TS / (s * 26);
        int delta = rnd(step*65536.), v0 = rnd((yb-y0)*step*65536.);
        for (int y=y0; y<y1; y++, q+=W, v0-=delta)
          *q = P[tx[((TM-(v0>>16))&TM)<<TB | u] & (MS-1)];
      } else {
        const unsigned delta = rnd(dv*65536.);
        unsigned v0 = rnd(v*65536.);
        for (int y=y0; y<y1; y++, q+=W, v0+=delta) {
          int c=tx[imin(TM,v0>>16)<<TB | u];
          if (c<MS) *q=P[c];
        }
      }
    } else if (city) { const float m = TS / (s * 26); float g = (yb - y0) * m; for (int y = y0; y < y1; y++, q += W, g -= m) *q = P[tx[(TM - (int)g & TM) << TB | u] & (MS - 1)]; }
    else if (fv < .9 && !soft) { const double uf = wz * t->sc; int U[8]; float Vd[8]; EACH(i, 8) { U[i] = fl(uf + (bay(i, x + 3) - 32) / 64.) & TM; Vd[i] = (bay(x, i) - 32) / 64.f; } for (int y = y0; y < y1; y++, q += W, v += dv) { int w = (int)(v + Vd[y & 7]), c = tx[(w < 0 ? 0 : w > TM ? TM : w) << TB | U[y & 7]]; if (c < MS) *q = P[c]; } }
    else for (int y = y0; y < y1; y++, q += W, v += dv) { int c = tx[imin(TM, (int)v) << TB | u]; if (c < MS) *q = P[c]; }
  }
}
#define TH 6.4
#define TW 2.2
static void ceiling(const Proj *p1, const Proj *p2, double hw, const Pal *pal, u32 fogC) {
  const double y1 = p1->Y - TH * p1->s, y2 = p2->Y - TH * p2->s; for (int y = imax(0, cl(y1 - .5)); y < imin(H, cl(y2 - .5)); y++) { const double k = (y + .5 - y1) / (y2 - y1), s = lerp(p1->s, p2->s, k), X = lerp(p1->X, p2->X, k), z = FOC / s, wz = V.camZ + z; const u32 *P = matPal(pal, TUN, fl(wz / 8) & 1, fogLv(z), fogC); fill(y, imax(0, rnd(X - hw * s)), imin(W, rnd(X + hw * s)), P[(fl(wz / 4) % 4 ? 2 : 1) * TK]); if (fmod(wz, 12) < 5) for (int o = -1; o < 2; o += 2) { double l = X + o * 3.4 * s, w = .5 * s; fill(y, imax(0, rnd(l - w)), imin(W, rnd(l + w)), P[MS - 1]); } }
}
static void portal(const Proj *p, double hw, const Pal *pal, const Stage *S, int seg) {
  const double s = p->s; const int fg = fogLv(FOC / s), xl = rnd(p->X - hw * s), xr = rnd(p->X + hw * s), yo = rnd(p->Y - TH * s); const u32 *P = matPal(pal, WALL, 0, fg, V.fogI), *Pn = matPal(pal, TUN, 1, fg, V.fogI); const u8 *tx = TX[S->fl & ICE ? T_ICE : S->fl & NEON_ ? T_TUN : T_CLIFF].m[(int)clampd(rnd(log2(fmax(1, 3 * TK / s))), 0, 4)];
  for (int x = imax(0, rnd(p->X - 62 * s)); x < W && x < p->X + 62 * s; x++) { const double m = (x - p->X) / s; const int top = rnd(p->Y - (TH + 5 + sin(m * .5) * 1.1 + sin(m * 1.3 + seg) * .7 + 4 * cos(clampd(m / 40, -1.5, 1.5))) * s), inn = x >= xl && x < xr, side = x > xl - 1.1 * s && x < xr + 1.1 * s, u = fl((m * 3 + 640) * TK) & TM, y1 = imin(H, inn ? yo : cl(p->Y)); for (int y = imax(0, top); y < y1; y++) fb[y * W + x] = y > yo - 1.1 * s && (inn || side) ? Pn[(fl(m) + fl((p->Y - y) / s)) & 1 ? 5 * TK : 3 * TK] : P[tx[(fl((y - top) / s * 3 * TK) & TM) << TB | u] & (MS - 1)]; }
}

// ---- the frame
static const Pal *palFor(int si, double p) { return ST[si].pal + rnd(p * 144); }
int palStep(void) { return palQ; }
const u32 *palMat(int si, int q, int mat) { return ST[si].pal[q].mat + mat * 2 * MS; }
int palInfo(int si, int q, int mat, double *stars, int *sunk, u32 *dark, u32 *col) { const Pal *p = ST[si].pal + q; *stars = p->stars; *sunk = p->sun ? p->sk : -1; *dark = p->c[1]; if (mat >= 0) *col = p->mat[mat * 2 * MS + 6]; return 1; }
static double curveAt(int s) { return tcurve[imin(NSEG, s)] * .0009 * SEG * SEG / 2.6; }
#if SUNSTREAK_HD
// Cosmic Highway has a sky all the way to the bottom of the picture.
// The road is opaque, and reflections sample the separate sky buffer.
// Skip the sky copy inside each projected segment. Both road edges
// interpolate linearly, so the intersection at the endpoints is safe.
// Round outwards on a cache line and leave a pixel for raster rounding.
static int copyCosmicSky(const u32 *sky, const Proj *pr, int sg) {
  int bottom=H;
  for (int n=0; n<DRAW && bottom; ++n) {
    const Proj *p=pr+n, *q=p+1;
    int a=imax(0,cl(q->Y-.5)), b=imin(bottom,cl(p->Y-.5));
    if (a<V.hor) break; // Preserve complete sky rows for the daylight pass.
    if (b<=a) continue;
    const double half=ST[tst[imin(NSEG-1,sg+n)]].half;
    int left=imax(0,imax(rnd(p->X-half*p->s),rnd(q->X-half*q->s))+1);
    int right=imin(W,imin(rnd(p->X+half*p->s),rnd(q->X+half*q->s))-1);
    left=(left+7)&~7; right&=~7;
    // Leave distant segments to one contiguous copy.
    if (right-left<128) break;
    for (int y=b; y<bottom; y++)
      memcpy(fb+y*W,sky+imax(0,imin(H-1,y-skyShift))*W,W*4);
    if (left || right<W) for (int y=a; y<b; y++) {
      const u32 *src=sky+imax(0,imin(H-1,y-skyShift))*W;
      if (left) memcpy(fb+y*W,src,left*4);
      if (right<W) memcpy(fb+y*W+right,src+right,(W-right)*4);
    }
    bottom=a;
  }
  return bottom;
}
#endif
void renderWorld(double pos, double ox, double ohor, double lift, const Moving *mv) {
  const double camZ = V.camZ = pos; const int b = fl(camZ / SEG), sg = imax(0, b), carSeg = imin(NSEG - 1, fl((camZ + CARZ) / SEG)), si = tst[carSeg]; const double fr = camZ / SEG - b; const Stage *S = ST + si, *next = 0;
  trimSizes(); V.prog = clampd((carSeg - START - si * 3 * SEC) / (3. * SEC), 0, 1); V.stage = si; const Pal *pal = palFor(si, V.tape > 0 && V.tape <= 1 && !si ? V.tape : V.prog); palQ = pal - S->pal; V.camY = lerp(ty[imin(NSEG, sg)], ty[imin(NSEG, sg + 1)], fr) + CAMH + lift; V.camX = ox * .86;
  const int toGate = (si + 1) * 3 * SEC + START - carSeg; double d = 0; if (si < NST - 1 && toGate < 80) { next = S + 1; d = 1 - toGate / 80.; } const Pal *nPal = si < NST - 1 && toGate < DRAW + 90 ? palFor(si + 1, 0) : 0;
  V.fogI = q565(next ? mixc(pal->c[0], nPal->c[0], rnd(d * 16) * 16) : pal->c[0]); const int inT = V.tunnel = ttun[carSeg], hor = imax(0, imin(H, rnd(ohor))); V.hor = hor;
  const int vd = S->fl & VOID_, nv = next && next->fl & VOID_;
  skyShift = 0;
  u32 *sky = back;
#if SUNSTREAK_HD
  if (!syncSizes && startSky()) sky = background(S,pal,hor,next,nPal,d);
  else
#endif
    drawBack(back,S,pal,hor,&V);
  if (next && sky == back) {
    drawBack(backB,next,nPal,hor,&V);
    const double l = d * 66;
    EACH(y,vd ? H : hor) EACH(x,W) if (bay(x,y)<l) back[y*W+x] = backB[y*W+x];
  }
  reflection = sky;
  static Proj PR[DRAW + 2]; double x = 0, dx = -curveAt(sg) * fr * .5; for (int n = 0; n <= DRAW; n++) { const int s = imin(NSEG, sg + n); Proj *p = PR + n; p->z = fmax(NEAR, (n - fr) * SEG); p->s = FOC / p->z; double wy = n ? ty[s] : lerp(ty[sg], ty[imin(NSEG, sg + 1)], clampd(fr + NEAR / SEG, 0, 1)); p->X = CX + (x - V.camX) * p->s; p->wx = x; p->Y = hor + (V.camY - wy) * p->s; x += dx; dx += curveAt(s); }
  const int visible = vd && (!next || nv) ? H : hor;
  int copyRows = visible;
#if SUNSTREAK_HD
  if (si==7 && vd && !next && TX[ROAD].on) copyRows = copyCosmicSky(sky,PR,sg);
#endif
  int tinted=0;
#if SUNSTREAK_HD
  // Use the unmodified source for road reflections. Stars and the moon
  // still run in viewSync after this copy and before road and traffic.
  if(mv && mv->bands && !inT) {
    for(int k=0;k<10;k++){
      const u32 color=mv->bands[k], level=mv->bands[10+k];
      const int end=imin(copyRows,(k+1)*hor/10);
      for(;tinted<end;tinted++){
        const int y=tinted;
        const u32 *src=sky+imax(0,imin(H-1,y-skyShift))*W;
        u32 *dst=fb+y*W;
#ifdef __ARM_NEON
        const uint32x4_t a={bay(0,y),bay(1,y),bay(2,y),bay(3,y)};
        const uint32x4_t b={bay(4,y),bay(5,y),bay(6,y),bay(7,y)};
        const uint32x4_t ma=vcltq_u32(a,vdupq_n_u32(level)),mb=vcltq_u32(b,vdupq_n_u32(level));
        const uint32x4_t col=vdupq_n_u32(color);
        for(int x=0;x<W;x+=8){
          vst1q_u32(dst+x,vbslq_u32(ma,col,vld1q_u32(src+x)));
          vst1q_u32(dst+x+4,vbslq_u32(mb,col,vld1q_u32(src+x+4)));
        }
#else
        EACH(x,W) dst[x]=bay(x,y)<level?color:src[x];
#endif
      }
    }
  }
#endif
  const int first=imin(copyRows,imax(tinted,skyShift)), last=imax(first,imin(copyRows,H+skyShift));
  for (int y=tinted;y<first;y++) memcpy(fb+y*W,sky,W*4);
  if (last>first) memcpy(fb+first*W,sky+(first-skyShift)*W,(last-first)*W*4);
  for (int y=last;y<copyRows;y++) memcpy(fb+y*W,sky+(H-1)*W,W*4);
  for (int i=visible*W; i<H*W; i++) fb[i]=V.fogI;
  if (mv) mv->view(mv->u);
  int heroDone = !mv, order[256], no = 0, at = 0; if (mv) { EACH(i, imin(256, mv->n)) { int k = no++; while (k > 0 && mv->z[order[k - 1]] < mv->z[i]) { order[k] = order[k - 1]; k--; } order[k] = i; } }
  for (int n = DRAW - 1; n >= 0; n--) {
    const int seg = imin(NSEG - 1, sg + n), tun = ttun[seg]; const Proj *p1 = PR + n, *p2 = PR + n + 1; const Stage *S1 = ST + tst[seg]; const Pal *pl = tst[seg] == si ? pal : nPal ? nPal : pal; const u32 fogC = tun || inT ? pal->c[1] : V.fogI; const double hw = S1->half + TW, dy = p1->Y - p2->Y;
    for (int y = imax(0, cl(p2->Y - .5)), e = imin(H, cl(p1->Y - .5)); y < e; y++) { const double k = clampd((y + .5 - p2->Y) / dy, 0, 1); Row r = { .X = lerp(p2->X, p1->X, k), .s = lerp(p2->s, p1->s, k), .y = y, .pal = pl, .fogC = fogC, .row = fb + y * W }; r.z = FOC / r.s; r.wz = camZ + r.z; r.fg = fogLv(r.z); groundRow(&r, seg, S1); }
    if (S1->fl & VOID_ && !tun) for (int q = -1; q < 2; q += 2) wall(p1, p2, q * (S1->half + 2.5), .5, .5, T_NEON, pl, NEON, seg, fogC);
    if (tun) { for (int q = -1; q < 2; q += 2) wall(p1, p2, q * hw, TH, TH, S1->tunW >= 0 ? S1->tunW : T_TUN, pl, S1->tunW >= 0 ? WALL : TUN, seg, fogC); ceiling(p1, p2, hw, pl, fogC); }
    else EACH(q, 2) { const Wall *w = wl[q] + seg, *w2 = w + 1; if (w->tex >= 0) wall(p1, p2, (q ? 1 : -1) * (S1->half + w->off), w->h, w2->tex >= 0 ? w2->h : w->h, w->tex, pl, w->tex == T_RAIL ? RAIL : w->tex == T_NEON ? NEON : WALL, seg, fogC); }
    if (tun && !ttun[imax(0, seg - 1)] && n > 0) portal(p1, hw, pl, S1, seg);
    if (p1->z > 3.3) { const int fg = fogLv(p1->z) * 16; EACH(i, nprop[seg]) if (!gone[prop0[seg] + i]) { const Prop *q = props[seg] + i; Spr *s = spr + q->s; const double X = p1->X + q->x * p1->s; if ((s->fl & 3) == 1 && p1->s > 5 * K && !(S1->fl & VOID_)) groundShadow(X, p1->Y, fmin(60 * K, s->wm * .32 * p1->s), fmin(3 * K, p1->s * (SUNSTREAK_HD ? .11 : .06))); drawSpr(s, X, p1->Y - q->y * p1->s, s->wm * p1->s, q->flip, fogC, fg); } }
    if (mv) { // what moves in this segment, far to near
      const double zn = (sg + n) * SEG, zf = zn + SEG; while (at < no && mv->z[order[at]] >= zf) at++;
      for (; at < no && mv->z[order[at]] >= zn; at++) { const int i = order[at]; const double wz = mv->z[i], z = wz - camZ; if (z < CARZ && !heroDone) { heroDone = 1; mv->hero(mv->u); } if (z < 3.2) continue; const double k = clampd(wz / SEG - sg - n, 0, 1), s = FOC / z, X = CX + (lerp(p1->wx, p2->wx, k) + mv->x[i] - V.camX) * s, wy = lerp(ty[seg], ty[seg + 1], k); mv->item(mv->u, i, X, hor + (V.camY - wy) * s, s, fogLv(z) * 16, fogC, z); }
      if (!heroDone && (n - fr) * SEG <= CARZ) { heroDone = 1; mv->hero(mv->u); }
    }
  }
}
