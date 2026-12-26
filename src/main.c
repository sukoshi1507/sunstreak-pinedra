// SUNSTREAK for the MiSTer (Pinedra Collection). The game's rules, menus and texts run unchanged as JavaScript (game.js, made by
// tools/bundle.mjs) in QuickJS; the road, sprites, text and sound are drawn and played by C.
#include "render.h"
#include "synth.h"
#include "quickjs.h"
#include <SDL.h>
#include <zlib.h>

#if defined(__ARM_NEON)
#include <arm_neon.h>
#endif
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
// A row in the shared positions buffer has x, z, the centre view id and the half width
// in four consecutive planes. Actors still call QuickJS for their custom drawing.
enum { MAX_MOVING = 256 };
static void wetCar(double X, double Y, double s, double w) {
  for (int y = (int)Y; y < H && y < Y + s * .7; y++) {
    double wave = sin(y * 2 + V.time * 9);
    for (int o = -1; o < 2; o += 2) for (double x = -s * .16; x < s * .16; x++) {
      const int q = (int)(X + o * w * .72 * s + x + wave);
      if (q >= 0 && q < W && y >= 0 && bay(q, y) < 26) fb[y * W + q] = mixc(fb[y * W + q], 0xff2828e0, 130);
    }
  }
}
static void onItem(void *u, int i, double X, double Y, double s, int fog, u32 fogC, double z) {
  if (failed) return;
  const double *data = u;
  const int base = (int)data[MAX_MOVING*2+i];
  if (base > 0) {
    // export.js stores seven contiguous views per type and colour, from -3 to +3.
    const int view = rn((data[i]-V.camX)/z/.23);
    const int id = base + (view < -3 ? -3 : view > 3 ? 3 : view);
    SprInfo car;
    if (id < 0 || !sprInfo(id,&car)) return;
    const double w = data[MAX_MOVING*3+i];
    groundShadow(X,Y,w*s,s*.05 > 1 ? (int)(s*.05) : 1);
    if (((int)data[MAX_MOVING*4] & (1 << V.stage)) && s > 5*K) wetCar(X,Y,s,w);
    sprite(id,X+car.off*s,Y,car.wm*s,0,fogC,fog);
    return;
  }
  JSValue it = JS_GetPropertyUint32(cx, items, i);
  JSValueConst a[] = { JS_NewFloat64(cx, X), JS_NewFloat64(cx, Y), JS_NewFloat64(cx, s),
    JS_NewInt32(cx, fog), JS_NewUint32(cx, fogC), it, JS_NewFloat64(cx, z) };
  ran(JS_Call(cx, cbs[1], UNDEF, 7, a)); JS_FreeValue(cx, it);
}
static void onHero(void *u) { if (!failed) ran(JS_Call(cx, cbs[2], UNDEF, 0, 0)); }
FN(lane) {
  size_t len;
  const double *cars=(const double *)JS_GetArrayBuffer(c,&len,av[0]);
  const int count=Z(c,av[1]);
  if (!cars || count<0 || count%5 || count>len/sizeof(double)) return JS_ThrowRangeError(c,"lane buffer");
  const double half=N(c,av[2]), px=N(c,av[3]), speed=N(c,av[4]), bend=N(c,av[5]);
  double best=0, score=1e9;
  for (int i=-12; i<=12; i++) {
    const double x=i*(half-1.1)/12;
    double cost=fabs(x-px)*.55+fabs(x)*.12+bend*(-x)*.12;
    for (int j=0; j<count; j+=5) {
      const double d=cars[j], v=cars[j+1], cx=cars[j+2], lane=cars[j+3], w=cars[j+4];
      const double tt=d/fmax(4,speed-v);
      if (speed>v-3 && tt<3) {
        double g=(d<40?fabs(cx-x):fmin(fabs(cx-x),fabs(lane*half*.64-x)))-w-.92;
        if (g<.25) cost+=g<0?16*(3.2-tt):2;
      }
      if (d<4.5 && (cx-px)*(cx-x)<0) cost+=60;
    }
    if (cost<score) { score=cost; best=x; }
  }
  return JS_NewFloat64(c,best);
}
// All offsets and lengths are checked once, before the first race.
static u32 *deckData;
FN(deckLoad) {
  int bytes=Z(c,av[1]);
  if (bytes<408 || bytes>12*1024*1024 || bytes%4 || deckData)
    return JS_ThrowRangeError(c,"deck size");
  size_t n;
  const char *hex=JS_ToCStringLen(c,&n,av[0]);
  if(!hex) return JS_EXCEPTION;
  u8 *buf=malloc(n/2);
  u32 *data=malloc(bytes);
  if(!data || !buf) {
    free(data);free(buf);JS_FreeCString(c,hex);return JS_ThrowOutOfMemory(c);
  }
  int ok=!(n%2);
  for(size_t i=0;i<n/2;i++) {
    unsigned v=0;
    for(int j=0;j<2;j++) {
      char ch=hex[2*i+j];
      if(ch>='0' && ch<='9') v=v*16+ch-'0';
      else if(ch>='a' && ch<='f') v=v*16+ch-'a'+10;
      else ok=0;
    }
    buf[i]=v;
  }
  JS_FreeCString(c,hex);
  uLongf len=bytes;
  ok=ok && uncompress((Bytef*)data,&len,buf,n/2)==Z_OK && len==bytes;
  free(buf);
  if(ok) ok=data[0]==102 && data[101]==bytes/4;
  for(int f=0;ok && f<101;f++) {
    unsigned a=data[f],b=data[f+1],left=W*H;
    if(a>=b || b>bytes/4 || (b-a)%2) { ok=0;break; }
    for(unsigned i=a;i<b;i+=2) {
      if(data[i]>left) { ok=0;break; }
      left-=data[i];
    }
    if(left) ok=0;
  }
  if(!ok) { free(data);return JS_ThrowRangeError(c,"deck encoding"); }
  deckData=data;
  return UNDEF;
}
FN(deckDraw) {
  int f=Z(c,av[0]);
  if(!deckData || f<0 || f>100) return JS_ThrowRangeError(c,"deck frame");
  u32 *p=fb;
  for(unsigned i=deckData[f];i<deckData[f+1];i+=2) {
    unsigned n=deckData[i],col=deckData[i+1];
    if(col) for(unsigned j=0;j<n;j++) p[j]=col;
    p+=n;
  }
  return UNDEF;
}
FN(tapeZoom) {
  size_t len;
  const u32 *src=(const u32*)JS_GetArrayBuffer(c,&len,av[0]);
  double z=N(c,av[1]),a=N(c,av[2]),d=N(c,av[3]);
  int masked=JS_ToBool(c,av[4]), map[W];
  if(!src || len!=sizeof(fb) || !(z>=1 && z<=5 && a>=0 && a<=H && d>=0 && d<=H))
    return JS_ThrowRangeError(c,"tape image");
  EACH(x,W) map[x]=(int)(W/2+(x+.5-W/2)/z);
  EACH(y,H) {
    int sy=(int)floor(a+(y+.5-d-a)/z);
    if(sy<0 || sy>=H) continue;
    EACH(x,W) {
      u32 v=src[sy*W+map[x]];
      if(!masked || v) fb[y*W+x]=v;
    }
  }
  return UNDEF;
}
FN(tapeReveal) {
  size_t len;
  const u32 *src=(const u32*)JS_GetArrayBuffer(c,&len,av[0]);
  if(!src || len!=sizeof(fb)) return JS_ThrowRangeError(c,"HUD");
  double k=N(c,av[1]);
  EACH(y,H) EACH(x,W) if(bay(x,y)>=k) fb[y*W+x]=src[y*W+x];
  return UNDEF;
}
FN(holdTape) { if(!getenv("SUNSTREAK_TEST")) SDL_PauseAudio(JS_ToBool(c,av[0])); return UNDEF; }
FN(world) { // pos, x, hor, lift, head, time, items, view, item, hero, positions
  size_t len;
  double *data = (double *)JS_GetArrayBuffer(c, &len, av[10]);
  if (!data || len != (4*MAX_MOVING+1)*sizeof(double)) return JS_ThrowRangeError(c,"moving items buffer");
  V.tape = ac>11 ? N(c,av[11]) : -1; V.head = N(c, av[4]); V.time = N(c, av[5]); items = av[6]; cbs = av + 7; failed = 0;
  JSValue l = JS_GetPropertyStr(c, items, "length"); int n = Z(c, l); JS_FreeValue(c,l);
  if (n > MAX_MOVING) n = MAX_MOVING;
  Moving m = { data, onView, onItem, onHero, n, data+MAX_MOVING, data };
#if SUNSTREAK_HD
  u32 bands[20];
  if(ac>12 && !JS_IsNull(av[12])){
    const void *buf=JS_GetArrayBuffer(c,&len,av[12]);
    if(!buf || len!=sizeof bands)return JS_ThrowRangeError(c,"sky bands");
    memcpy(bands,buf,sizeof bands);
    m.bands=bands;
  }
#endif
  renderWorld(N(c,av[0]),N(c,av[1]),N(c,av[2]),N(c,av[3]),&m);
  return failed ? JS_EXCEPTION : UNDEF;
}
FN(spr) { sprite(Z(c, av[0]), N(c, av[1]), N(c, av[2]), N(c, av[3]), Z(c, av[4]), U(c, av[5]), Z(c, av[6])); return UNDEF; }
FN(shadow) { groundShadow(N(c, av[0]), N(c, av[1]), N(c, av[2]), Z(c, av[3])); return UNDEF; }
FN(sprites) { JSValue a = JS_NewArray(c); SprInfo s; for (int i = 0; sprInfo(i, &s); i++) { JSValue o = JS_NewObject(c); JS_SetPropertyStr(c, o, "name", JS_NewString(c, s.name)); JS_SetPropertyStr(c, o, "nid", JS_NewInt32(c, i)); JS_SetPropertyStr(c, o, "wm", JS_NewFloat64(c, s.wm)); JS_SetPropertyStr(c, o, "off", JS_NewFloat64(c, s.off)); JSValue p = JS_NewArray(c); EACH(k, s.np) JS_SetPropertyUint32(c, p, k, JS_NewUint32(c, s.pal[k])); JS_SetPropertyStr(c, o, "pint", p); JS_SetPropertyUint32(c, a, i, o); } return a; }
FN(material) { const u32 *m = palMat((int)vb[4], (int)vb[12], Z(c, av[0])); JSValue r = JS_NewArray(c); EACH(b, 2) { JSValue a = JS_NewArray(c); EACH(i, MS) JS_SetPropertyUint32(c, a, i, JS_NewUint32(c, m[b * MS + i])); JS_SetPropertyUint32(c, r, b, a); } return r; }
FN(setGone) { gone[Z(c, av[0])] = Z(c, av[1]); return UNDEF; }

// ---- light, weather and screen effects (the loops of 07_render.js and 11_screens.js)
#if SUNSTREAK_HD
// Reuse the game's seeded star catalogue and the same 2px/5px footprints.
FN(nightStars) {
  size_t len;
  const double *stars=(const double *)JS_GetArrayBuffer(c,&len,av[0]);
  if(!stars || len!=66*3*sizeof(double))return JS_ThrowRangeError(c,"stars");
  const int shift=Z(c,av[1])%W;
  const double limit=N(c,av[2]);
  for(int j=0;j<66;j++,stars+=3){
    if(stars[2]>limit) continue;
    const int x=((int)(stars[0]*W)-shift+W)%W, y=(int)(stars[1]*V.hor*.8);
    const u32 color=stars[2]<.2 ? 0xffffffff : 0xffffd8c8;
    px(x,y,color);px(x+1,y,color);px(x,y+1,color);px(x+1,y+1,color);
    if(stars[2]<.08) for(int i=-2;i<=2;i++){px(x+i,y,color);px(x,y+i,color);}
  }
  return UNDEF;
}
#endif
FN(shade) {
  const int left = Z(c,av[0]), top = Z(c,av[1]);
  const int right = (int)fmin(W,ceil(left+N(c,av[2])));
  const int bottom = (int)fmin(H,ceil(top+N(c,av[3])));
  const u32 color = U(c,av[4]);
  const int level = (int)ceil(N(c,av[5]));
  if (level <= 0) return UNDEF;
#if SUNSTREAK_HD
  // The storm veil covers at most 16 of 64 sites. Avoid a full read /
  // modify / write pass over every sky row for these sparse patterns.
  if(level<=16 && left==0 && right==W) {
    for(int y=top<0 ? 0 : top; y<bottom; y++) {
      int pos[4],n=0;
      for(int j=0;j<8;j++) if(bay(j,y)<level) pos[n++]=j;
      u32 *row=fb+y*W;
      switch(n){
        case 4: for(int x=0;x<W;x+=2) row[x]=color;break;
        case 3: for(int x=0;x<W;x+=8) row[x+pos[0]]=row[x+pos[1]]=row[x+pos[2]]=color;break;
        case 2: for(int x=0;x<W;x+=8) row[x+pos[0]]=row[x+pos[1]]=color;break;
        case 1: for(int x=0;x<W;x+=8) row[x+pos[0]]=color;break;
      }
    }
    return UNDEF;
  }
#endif
  for (int y=top<0 ? 0 : top; y<bottom; y++) {
    int x=left<0 ? 0 : left;
    u32 *row=fb+y*W;
#if defined(__ARM_NEON) && SUNSTREAK_HD
    const uint32x4_t pattern = {bay(0,y),bay(1,y),bay(2,y),bay(3,y)};
    const uint32x4_t pattern2 = {bay(4,y),bay(5,y),bay(6,y),bay(7,y)};
    const uint32x4_t col = vdupq_n_u32(color);
    uint32x4_t a = vcltq_u32(pattern,vdupq_n_u32(level));
    uint32x4_t b = vcltq_u32(pattern2,vdupq_n_u32(level));
    for (; x<right && (x&7); ++x) if (bay(x,y)<level) row[x]=color;
    for (; x+8<=right; x+=8) {
      vst1q_u32(row+x,vbslq_u32(a,col,vld1q_u32(row+x)));
      vst1q_u32(row+x+4,vbslq_u32(b,col,vld1q_u32(row+x+4)));
    }
#endif
    for (; x<right; ++x) if (bay(x,y)<level) row[x]=color;
  }
  return UNDEF;
}
FN(rect) { int x = Z(c, av[0]), y = Z(c, av[1]), x1 = x + Z(c, av[2]), y1 = y + Z(c, av[3]); const u32 k = U(c, av[4]); if (x < 0) x = 0; if (y < 0) y = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H; for (; y < y1; y++) for (int i = x; i < x1; i++) fb[y * W + i] = k; return UNDEF; }
FN(beam) {
  const int X = Z(c, av[0]);
  const double hor = V.hor;
  for (int y = hor + rn(14*K) > rn(104*K) ? (int)hor + rn(14*K) : rn(104*K); y < rn(176*K); y++) {
    const double k = (y-hor) / rn(92*K), w = (30 + k * 42) * K, m = 52 * (1 - fabs(k-.45));
    int limit[8];
    EACH(i,8) limit[i] = (int)ceil(w * (1 - bay(i,y) / m));
    int left = (int)(X-w), right = (int)ceil(X+w);
    if (left < 0) left = 0;
    if (right > W) right = W;
    u32 *q = fb + y*W;
    int x = left;
#if defined(__ARM_NEON) && SUNSTREAK_HD
    int32x4_t thresholds[2] = {vld1q_s32(limit), vld1q_s32(limit + 4)};
    int32x4_t offsets = {0,1,2,3};
    uint16x8_t tint = vmull_u8(vreinterpret_u8_u32(vdup_n_u32(0xffb0f0ff)),vdup_n_u8(52));
    for (; x<right && (x&3); ++x) if (abs(x-X)<limit[x&7]) q[x]=mixc(q[x],0xffb0f0ff,52);
    for (; x+4<=right; x+=4) {
      int32x4_t dx = vabsq_s32(vaddq_s32(vdupq_n_s32(x-X),offsets));
      uint32x4_t mask = vcltq_s32(dx,thresholds[(x>>2)&1]);
      uint32x4_t pix = vld1q_u32(q+x);
      uint8x16_t u = vreinterpretq_u8_u32(pix);
      uint16x8_t lo = vmlal_u8(tint,vget_low_u8(u),vdup_n_u8(204));
      uint16x8_t hi = vmlal_u8(tint,vget_high_u8(u),vdup_n_u8(204));
      uint8x16_t c = vcombine_u8(vshrn_n_u16(lo,8),vshrn_n_u16(hi,8));
      vst1q_u32(q+x,vbslq_u32(mask,vreinterpretq_u32_u8(c),pix));
    }
#endif
    for (; x < right; x++) if (abs(x-X) < limit[x&7]) q[x] = mixc(q[x], 0xffb0f0ff, 52);
  }
  return UNDEF;
}
FN(wetHero) { const int X = Z(c, av[0]), by = Z(c, av[1]), br = Z(c, av[2]); for (int y = by - 2; y < H; y++) for (int s = -1; s < 2; s += 2) { const int o = X + s * rn(29*K) + (int)(sin(y * 1.7 + V.time * 14) * 1.6 * K); for (int x = -rn(11*K); x < rn(12*K); x++) { const int q = o + x; if (q >= 0 && q < W && y >= 0 && bay(q, y) < 34) fb[y * W + q] = mixc(fb[y * W + q], br ? 0xff4060ff : 0xff2828d0, 150); } } return UNDEF; }
FN(puff) { const int x = Z(c, av[0]), y = Z(c, av[1]); const double r = N(c, av[2]), k = N(c, av[3]); const u32 a = U(c, av[4]), b = mixc(a, 0xffffffff, 120); for (int j = (int)-r; j <= r; j++) for (int q = (int)-r; q <= r; q++) if (q * q + j * j <= r * r && bay(x + q, y + j) < k * 46) px(x + q, y + j, j + q < -r * .5 ? b : a); return UNDEF; }
FN(exhaust) {
  const int X = Z(c,av[0]), by = Z(c,av[1]), frame = Z(c,av[2]);
  static const int offsets[] = {-20,-14,14,20};
  EACH(k,4) {
    const int x = X + rn(offsets[k]*K);
#if SUNSTREAK_HD
    const int length = 7 + frame*7%9;
    EACH(i,length) {
      const int r = i < 3 ? 2 : i < length*.7 ? 1 : 0;
      const u32 color = i < 4 ? 0xffffffff : i < 8 ? 0xff40e0ff : 0xff2060ff;
      for (int j=-r;j<=r;j++) for (int h=-r;h<=r;h++)
        if (j*j+h*h <= r*r) px(x+h,by-12+i+j,color);
    }
#else
    EACH(i,4+frame*7%5) {
      px(x,by-8+i,i<2 ? 0xffffffff : i<4 ? 0xff40e0ff : 0xff2060ff);
      px(x+1,by-8+i,i<2 ? 0xffffe0a0 : 0xff2080ff);
    }
#endif
  }
  return UNDEF;
}
FN(flare) {
  static const struct { double k; int r; u32 color; int level; } glints[] = {
    {.5,7,0xff80e0ff,10}, {.85,3,0xffffff90,20}, {1.25,12,0xffff90c0,8},
    {1.6,5,0xff90ffb0,14}, {2.05,17,0xffd0a0ff,6}
  };
  EACH(n,5) {
    const int x = (int)(V.sunX + (CX - V.sunX)*glints[n].k);
    const int y = (int)(V.sunY + (rn(96*K) - V.sunY)*glints[n].k);
    const int r = rn(glints[n].r*K), l = glints[n].level, rim = (2*r-3)*(2*r-3);
    if (x+r < 0 || x-r >= W || y+r < 0 || y-r >= H) continue;
    for (int j=-r;j<=r;j++) {
      const int Y = y+j;
      if (Y < 0 || Y >= H) continue;
      for (int i=-r;i<=r;i++) {
        const int d=i*i+j*j, X=x+i;
        if (d > r*r || X < 0 || X >= W) continue;
        if (5*bay(X,Y) < (4*d > rim ? 12*l : 5*l)) fb[Y*W+X] = mixc(fb[Y*W+X],glints[n].color,150);
      }
    }
  }
  return UNDEF;
}
FN(quake) { static u32 b[W * H]; const int dx = Z(c, av[0]), dy = Z(c, av[1]); memcpy(b, fb, sizeof b); EACH(y, H) { int sy = y + dy; sy = sy < 0 ? 0 : sy >= H ? H - 1 : sy; EACH(x, W) { int sx = x + dx; fb[y * W + x] = b[sy * W + (sx < 0 ? 0 : sx >= W ? W - 1 : sx)]; } } return UNDEF; }
FN(exactSizes) { syncSizes = Z(c, av[0]); return UNDEF; }
// Same unsigned 32-bit wrapping as RNG() in 00_util.
static double chance(u32 *state) {
  u32 a = (*state += 0x6d2b79f5u);
  u32 t = (a ^ (a >> 15)) * (1 | a);
  t ^= t + (t ^ (t >> 7)) * (61 | t);
  return (t ^ (t >> 14)) / 4294967296.;
}
FN(weather) { // kind, how many, speed, bend, their places (x, y, z, p), the game's random numbers
  u32 state = Z(c, av[5]);
  enum { PETALS, SNOW, RAIN, EMBERS, BUBBLES, SPACE, DUST }; const int k = Z(c, av[0]); const double sp = N(c, av[2]), cv = N(c, av[3]), t = V.time; const u32 WH = 0xffffffff; size_t sz; double *q = (double *)JS_GetArrayBuffer(c, &sz, av[4]); int n = Z(c, av[1]); if (!q || n > (int)(sz / 32)) return JS_NewInt32(c, (int32_t)state);
  for (int i = 0; i < n; i++, q += 4) { const double z = q[2], p = q[3]; double dx = (q[0] - CX) / CX * sp * 3.4 * z - cv * .3, dy = 0; u32 a = WH;
    switch (k) { case PETALS: dx += sin(t * 2 + p) * .5 + .3; dy = .5 * z + sp * z * 1.3; a = i % 3 ? 0xffd0b8ff : 0xfff0e8ff; break; case SNOW: dx += sin(t * 1.5 + p) * .3; dy = .6 * z + sp * z * 1.7; a = z > .7 ? WH : 0xfff0d8c0; break; case RAIN: dy = 6.5 * z; dx = dx * 1.2 - .8; a = z > .75 ? 0xffe0b0a0 : 0xffa07060; break; case EMBERS: dx += sin(t * 3 + p) * .6; dy = -.8 * z + sp * z * .8; a = i % 3 ? 0xff2080ff : 0xff60e0ff; break;
      case BUBBLES: dy = -.9 * z; dx += sin(t * 3 + p) * .4; a = 0xfffff0c0; break; case SPACE: dx *= 2; dy = (q[1] - V.hor) / rn(90*K) * sp * 4 * z; a = i & 1 ? 0xffffd0f0 : 0xfffff0c0; break; default: dx -= 1.2; dy = sin(p + t) * .2 + sp * .5; a = i & 1 ? 0xff70a0d8 : 0xff90c0f0; }
    dx *= K; dy *= K; q[0] += dx; q[1] += dy; if (q[0] < -4 || q[0] > W + 4 || q[1] < -6 || q[1] > H + 4) { q[0] = chance(&state) * W; q[1] = k == BUBBLES || k == EMBERS ? rn(90*K) + chance(&state) * rn(110*K) : sp > .5 && k != RAIN ? chance(&state) * rn(120*K) : -4; if (k == SPACE) { q[0] = CX + (-70 + chance(&state) * 140) * K; q[1] = V.hor + (-30 + chance(&state) * 60) * K; } }
    const int x = rn(q[0]), y = rn(q[1]);
#if SUNSTREAK_HD
    if (k == RAIN) {
      for (int j = 0; j < 11 * z; j++) px(x + (int)(dx * j / 12), y + j, a);
      if (y > 230 && chance(&state) < .08) {
        px(x - 2, y, WH); px(x + 2, y, WH); px(x - 1, y - 1, a); px(x + 1, y - 1, a);
      }
    } else if (k == PETALS) {
      const int phase = t * 6 + p, r = z > .8 ? 3 : z > .6 ? 2 : 1;
      EACH(j, r) {
        int row = y + (phase & 1 ? j >> 1 : 0);
        px(x+j, row, a); px(x+j, row+1, j ? a : 0xffb890f0);
        if (r > 2 && phase & 2) px(x+j, y-1, WH);
      }
    } else if (k == BUBBLES) {
      int r = z > .85 ? 4 : z > .65 ? 3 : 1;
      for (int j = -r; j <= r; j++) for (int h = -r; h <= r; h++) {
        int d = h*h + j*j;
        if (d <= r*r + 1 && d > (r-1)*(r-1)) px(x+h, y+j, a);
      }
      px(x-(r>>1), y-(r>>1), WH);
    } else if (k == SPACE && sp > .5) {
      for (int j = 0; j < 8 * z; j++) px(x - rn(dx * j * .16), y - rn(dy * j * .16), a);
    } else {
      int r = k == SNOW ? (z > .88 ? 2 : z > .62) : z > .75;
      for (int j = -r; j <= r; j++) for (int h = -r; h <= r; h++) if (h*h + j*j <= r*r) px(x+h, y+j, a);
    }
#else
    if (k == RAIN) { for (int j = 0; j < 5 * z; j++) px(x + (int)(dx * j / 6.5), y + j, a); if (y > 130 && chance(&state) < .05) { px(x - 1, y, WH); px(x + 1, y, WH); } }
    else if (k == PETALS) { px(x, y, a); if (z > .6) px(x + 1, y + ((int)(t * 6 + p) & 1), a); if (z > .85) px(x, y + 1, 0xffb890f0); } else if (k == SNOW) { px(x, y, a); if (z > .7) { px(x + 1, y, a); if (z > .88) { px(x, y + 1, a); px(x + 1, y + 1, a); } } }
    else if (k == BUBBLES) { px(x, y, a); if (z > .7) { px(x + 2, y, a); px(x + 1, y - 1, a); px(x + 1, y + 1, 0xffd0c080); px(x, y, WH); } } else if (k == SPACE && sp > .5) { for (int j = 0; j < 4 * z; j++) px(x - rn(dx * j * .3), y - rn(dy * j * .3), a); } else px(x, y, a);
#endif
  }
  return JS_NewInt32(c, (int32_t)state); }
FN(logo) { // y, time, picture, w, h, x: the stripes under the title, the title, the shine
  const int y = Z(c, av[0]), bw = Z(c, av[3]), bh = Z(c, av[4]), X = Z(c, av[5]); const double t = N(c, av[1]); size_t sz; const u32 *p = (u32 *)JS_GetArrayBuffer(c, &sz, av[2]); if (!p || sz < bw * bh * 4u) return UNDEF;
#if SUNSTREAK_HD
  static const u32 k[4] = { 0xff3070ff, 0xff4090ff, 0xff40c0ff, 0xff90f0ff };
  EACH(i, 4) {
    const int w = 600 - i*56, yy = y + 92 + i*6, off = (int)(t*170) % 64;
    EACH(q, w) EACH(j, 4-i) if (bay(q-off, yy+j) > 60 - fmin(60, (w-q)*.35)) px(16+i*18+q, yy+j, k[i]);
  }
  EACH(j, bh) EACH(i, bw) if (p[j*bw+i]) px(X+i, y+j, p[j*bw+i]);
  const int g = (int)fmod(t * 240, 1300);
  EACH(j, bh) EACH(i, 13) {
    int q = g - (j >> 1) + i;
    if (q >= 0 && q < bw && p[j*bw+q] && p[j*bw+q] != 0xff300818 && ((i > 2 && i < 10) || bay(q,j) < 32))
      px(X+q, y+j, 0xffffffff);
  }
#else
  static const u32 k[3] = { 0xff3070ff, 0xff40b8ff, 0xff90f0ff };
  EACH(i, 3) { const int w = 300 - i * 34, yy = y + 51 + i * 4, off = (int)(t * 90) % 40; EACH(q, w) { const double l = 60 - fmin(60, (w - q) * .7); EACH(j, 3 - i) if (bay(q - off, yy) > l) px(8 + i * 10 + q, yy + j, k[i]); } }
  EACH(j, bh) EACH(i, bw) if (p[j * bw + i]) px(X + i, y + j, p[j * bw + i]); const int g = (int)fmod(t * 130, 700); EACH(j, bh) EACH(i, 7) { const int q = g - (j >> 1) + i; if (q >= 0 && q < bw && p[j * bw + q] && p[j * bw + q] != 0xff300818) px(X + q, y + j, 0xffffffff); }
#endif
  return UNDEF; }

// ---- texts (01_font.js)
#if SUNSTREAK_HD
// Bake each pass separately so that the next letter's outline never
// covers the previous letter's shadow or face. Coordinates include a
// one-pixel border at the left and top of the original 10 x 16 grid.
typedef struct { u8 x,y,len; } GlyphSpan;
typedef struct { int count; GlyphSpan spans[19*7]; } GlyphPass;
static GlyphPass glyphPass[128][3];
#endif
typedef struct { u8 n, c[5], count, xy[160][2]; } Glyph;
static Glyph glyph[128]; static struct { float w; u8 nl, n[8]; float p[8][12][2]; } strokes[128];
static int bit(const Glyph *g, int x, int y) {
  return x >= 0 && x < g->n && y >= 0 && y < 8 && ((g->c[x] >> y) & 1);
}
FN(font) {
  int n = ac - 1;
  if (n > 5) return JS_ThrowRangeError(c, "font");
  Glyph *g = glyph + (Z(c, av[0]) & 127);
  g->n = n; g->count = 0;
  EACH(i, n) g->c[i] = Z(c, av[i+1]);
  // Browser glyph2: smooth each corner using the four neighbouring texels.
  EACH(y, 8) EACH(x, n) {
    int a = bit(g,x,y-1), b = bit(g,x+1,y), l = bit(g,x-1,y), d = bit(g,x,y+1);
    int pix = bit(g,x,y);
    int mask[] = { l==a && l!=d && a!=b ? a : pix, a==b && a!=l && b!=d ? b : pix,
                   d==l && d!=b && l!=a ? l : pix, b==d && b!=a && d!=l ? d : pix };
    EACH(j, 4) if (mask[j]) {
      g->xy[g->count][0] = 2*x + (j&1); g->xy[g->count][1] = 2*y + (j>>1); g->count++;
    }
  }
#if SUNSTREAK_HD
  static const u8 offset[][2]={{0,0},{1,0},{2,0},{0,1},{2,1},{0,2},{1,2},{2,2},{3,2},{2,3},{3,3},{2,2},{3,3},{1,1}};
  static const int first[]={0,11,13,14};
  u8 pixels[3][19][13]={0};
  EACH(p,3) {
    for(int k=first[p];k<first[p+1];k++) EACH(j,g->count)
      pixels[p][g->xy[j][1]+offset[k][1]][g->xy[j][0]+offset[k][0]]=1;
  }
  EACH(p,3) {
    GlyphPass *pass=glyphPass[g-glyph]+p;
    pass->count=0;
    EACH(y,19) {
      int x=0;
      while(x<13) {
        if(!pixels[p][y][x] || (p<2 && pixels[2][y][x])) { x++;continue; }
        int a=x++;
        while(x<13 && pixels[p][y][x] && !(p<2 && pixels[2][y][x])) x++;
        pass->spans[pass->count++]=(GlyphSpan){a,y,x-a};
      }
    }
  }
#endif
  return UNDEF;
}
FN(stroke) { // letter, width, line, x0, y0, x1, y1...
  const int k = Z(c, av[0]) & 127, l = Z(c, av[2]), n = (ac - 3) / 2; strokes[k].w = N(c, av[1]); if (l >= 8 || n > 12) return JS_ThrowRangeError(c, "stroke"); strokes[k].nl = l + 1; strokes[k].n[l] = n; EACH(i, n) { strokes[k].p[l][i][0] = N(c, av[3 + i * 2]); strokes[k].p[l][i][1] = N(c, av[4 + i * 2]); } return UNDEF; }
static inline int up(int ch) { return ch >= 'a' && ch <= 'z' ? ch - 32 : ch & 127; }
FN(text) { // s, x, y, colour, align, outline, shadow (-1: none)
  size_t n; const char *s = JS_ToCStringLen(c, &n, av[0]); if (!s) return JS_EXCEPTION; int w = -1, y = Z(c, av[2]); EACH(i, n) { const int g = up(s[i]); w += (glyph[g].n ? glyph[g].n : glyph[32].n) + 1; } const int x = rn(N(c, av[1]) - w * TK * N(c, av[4])); const double ol = N(c, av[5]), sh = N(c, av[6]); const u32 col = U(c, av[3]);
#if SUNSTREAK_HD
  for(int p=ol<0 ? 1:0;p<3;p++) {
    if(p==1 && sh<0) continue;
    const u32 ink=p==0 ? (u32)ol : p==1 ? (u32)sh : col;
    int X=x-1,Y=y-1;
    EACH(i,n) {
      int ch=up(s[i]);
      if(!glyph[ch].n) ch=32;
      const GlyphPass *pass=glyphPass[ch]+p;
      EACH(j,pass->count) {
        GlyphSpan run=pass->spans[j];
        int yy=Y+run.y, a=X+run.x, b=a+run.len;
        if((unsigned)yy>=H) continue;
        if(a<0) a=0;
        if(b>W) b=W;
        for(int xx=a;xx<b;xx++) fb[yy*W+xx]=ink;
      }
      X+=2*glyph[ch].n+2;
    }
  }
#else
  for (int p = ol < 0 ? 8 : 0; p < 10; p++) { int dx = 0, dy = 0; u32 k = col; if (p < 8) { const int q = p < 4 ? p : p + 1; dy = q / 3 - 1; dx = q % 3 - 1; k = (u32)ol; } else if (p == 8) { if (sh < 0) continue; dx = dy = 1; k = (u32)sh; } int cX = x + dx; EACH(i, n) { int g = up(s[i]); if (!glyph[g].n) g = 32; EACH(a, glyph[g].n) EACH(b, 8) if (glyph[g].c[a] >> b & 1) px(cX + a, y + dy + b, k); cX += glyph[g].n + 1; } }
#endif
  JS_FreeCString(c, s); return UNDEF; }
// A horizontal run of the letter mask expands to one solid interval on
// each neighbouring scanline. Keep shadow, outer and inner passes ordered.
static void expandMask(u32 *p, const u8 *m, int w, int h, int dx, int dy,
                       int radius, int diamond, u32 color) {
  EACH(y, h) {
    const u8 *row = m + y*w;
    int x = 0;
    while (x < w) {
      while (x < w && !row[x]) x++;
      if (x == w) break;
      const int start = x;
      while (x < w && row[x]) x++;
      for (int j = -radius; j <= radius; j++) {
        const int yy = y + dy + j;
        if (yy < 0 || yy >= h) continue;
        int grow = diamond - abs(j);
        if (grow < 0) continue;
        if (grow > radius) grow = radius;
        int a = start + dx - grow, b = x + dx + grow;
        if (a < 0) a = 0;
        if (b > w) b = w;
        for (int xx = a; xx < b; xx++) p[yy*w+xx] = color;
      }
    }
  }
}
FN(big) { // s, w, hh, pad, h, t, ux, uy, gap, shear, outline, hard, hi, ol2, shadow dx, dy, colour, gradient (0xbbggrr)...
  const char *s = JS_ToCString(c, av[0]); if (!s) return JS_EXCEPTION; double a[17]; EACH(i, 16) a[i + 1] = N(c, av[i + 1]); const int w = a[1], hh = a[2], pad = a[3], h = a[4], hard = a[11], ng = ac - 17; const double t = a[5], ux = a[6], uy = a[7], gap = a[8], sh = a[9]; u8 *m = calloc(w, hh); u32 *p = calloc(w * hh, 4); double cX = t / 2;
  for (const char *q = s; *q; q++) { const int g = up(*q); if (!strokes[g].nl) { cX += 2.2 * ux + gap; continue; }
    EACH(l, strokes[g].nl) for (int i = 0; i < (strokes[g].n[l] > 2 ? strokes[g].n[l] - 1 : 1); i++) { const float *A = strokes[g].p[l][i], *B = i + 1 < strokes[g].n[l] ? strokes[g].p[l][i + 1] : A; const double x0 = cX + A[0] * ux, y0 = t / 2 + A[1] * uy, x1 = cX + B[0] * ux, y1 = t / 2 + B[1] * uy, dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy;
      for (int y = (int)floor(fmin(y0, y1) - t); y <= fmax(y0, y1) + t; y++) for (int x = (int)floor(fmin(x0, x1) - t); x <= fmax(x0, x1) + t; x++) { const double X_ = x + .5 - x0, Y_ = y + .5 - y0, k = L ? fmax(0, fmin(1, (X_ * dx + Y_ * dy) / L)) : 0, ex = fabs(X_ - dx * k), ey = fabs(Y_ - dy * k); if (fmax(fmax(ex, ey), (ex + ey) * .78) <= t / 2) { const int X = rn(x + pad + (sh > 0 ? sh * (h - y) : -sh * y)), Y = y + pad; if (X >= 0 && X < w && Y >= 0 && Y < hh) m[Y * w + X] = 1; } } }
    cX += strokes[g].w * ux + gap; }
  if (a[16] >= 0) {
    const int n = fmax(fabs(a[14]), fabs(a[15]));
    for (int i = n; i > 0; i--)
      expandMask(p, m, w, hh, rn(a[14]*i/n), rn(a[15]*i/n), 1, 2, (u32)a[16]);
  }
  for (int layer = 1; layer >= 0; layer--) {
    int color = layer ? 13 : 10;
    if (a[color] >= 0)
      expandMask(p, m, w, hh, 0, 0, TK + layer, 3 + layer*SUNSTREAK_HD, (u32)a[color]);
  }
  u32 gradient[32];
  EACH(i, ng < 32 ? ng : 32) gradient[i] = 0xff000000 | U(c, av[17+i]);
  EACH(y, hh) { const double f = fmax(0, fmin(1, (double)(y - pad) / (h > 1 ? h - 1 : 1))) * (ng - 1); EACH(x, w) if (m[y * w + x]) { int k = (int)floor(hard ? f + .5 : f + (bay(x, y) + .5) / 64); k = k < 0 ? 0 : k >= ng ? ng - 1 : k; u32 q = k < 32 ? gradient[k] : 0xff000000 | U(c, av[17 + k]); if (a[12] >= 0 && y > 0 && !m[(y - 1) * w + x]) q = (u32)a[12]; p[y * w + x] = q; } }
  JSValue r = JS_NewArrayBufferCopy(c, (u8 *)p, w * hh * 4); free(m); free(p); JS_FreeCString(c, s); return r; }
FN(blit) {
  size_t n;
  const u32 *p = (u32 *)JS_GetArrayBuffer(c, &n, av[0]);
  const int w=Z(c,av[1]), h=Z(c,av[2]), x=rn(N(c,av[3])), y=rn(N(c,av[4]));
  if (!p || w<=0 || h<=0 || n/4/h<(size_t)w || x<=-w || x>=W || y<=-h || y>=H) return UNDEF;
  int i0=x<0?-x:0, i1=w>W-x?W-x:w;
  for (int j=y<0?-y:0; j<h && j<H-y; ++j) {
    u32 *dst=fb+(y+j)*W+(x+i0);
    const u32 *src=p+j*w+i0;
    int count=i1-i0;
#if defined(__ARM_NEON) && SUNSTREAK_HD
    while (count>=4) {
      uint32x4_t a=vld1q_u32(src);
      uint32x4_t mask=vceqq_u32(a,vdupq_n_u32(0));
      vst1q_u32(dst,vbslq_u32(mask,vld1q_u32(dst),a));
      count-=4; src+=4; dst+=4;
    }
#endif
    for (int k=0;k<count;k++) if (src[k]) dst[k]=src[k];
  }
  return UNDEF;
}

// Fixed dashboard geometry at the two native sizes. Coordinates are always on screen.
static inline void bar(int x, int y, int w, int h, u32 color) {
  EACH(j,h) EACH(i,w) fb[(y+j)*W+x+i] = color;
}
FN(gantry) {
  const int phase = Z(c, av[0]);
#if SUNSTREAK_HD
  bar(236,48,168,52,0xff181018); bar(239,51,162,46,0xff504048); bar(241,53,158,42,0xff302430);
  const int r = 19;
#else
  bar(118,28,84,27,0xff181018); bar(120,30,80,23,0xff403038);
  const int r = 9;
#endif
  EACH(i,3) {
    const int lit = phase > i;
    const u32 color = phase >= 4 ? 0xff50ff60 : lit ? (i < 2 ? 0xff3040ff : 0xff30c0ff) : 0xff282028;
#if SUNSTREAK_HD
    const u32 bright = mixc(color,0xffffffff,90), dark = mixc(color,0xff000000,70);
#else
    const u32 dark = mixc(color,0xff000000,60);
#endif
    for (int y = -r; y <= r; y++) for (int x = -r; x <= r; x++) {
      const int d = x*x + y*y;
#if SUNSTREAK_HD
      if (d > 370) continue;
      const int e = (x+6)*(x+6)+(y+7)*(y+7);
      px(273+47*i+x,74+y,d > 300 ? 0xff000000 : lit && e < 14 ? 0xffffffff :
         lit && bay(x+24,y+24) < 50 - e*.13 ? bright : lit && d > 200 ? dark : !lit && e < 40 ? 0xff504450 : color);
#else
      if (d >= 84) continue;
      px(134+26*i+x,41+y,d > 64 ? 0xff000000 : lit && (x+3)*(x+3)+(y+4)*(y+4) < 8 ? 0xffffffff :
         lit && bay(x+9,y+9) < 30 && x+y > 3 ? dark : color);
#endif
    }
  }
  return UNDEF;
}
FN(gauges) {
  const int lit = Z(c,av[0]);
  const double progress = N(c,av[1]); // negative for the separate Sprint display
  if (progress >= 0 && progress <= 1) {
    const int x = SUNSTREAK_HD ? 508 : 246, y = SUNSTREAK_HD ? 30 : 16, w = SUNSTREAK_HD ? 118 : 66;
    const int h = SUNSTREAK_HD ? 6 : 4;
    bar(x-TK,y-TK,w+2*TK,h+2*TK,0xff301018); bar(x,y,w,h,0xff604038);
    for (int i = 0; i < progress*w; i++) {
      bar(x+i,y,1,h,(i/TK)&1 ? 0xff40c0ff : 0xff30e0ff);
      if (SUNSTREAK_HD) px(x+i,y,0xffa0f8ff);
    }
    for (int k = 1; k <= 2; k++) bar(x+w*k/3,y-TK,TK,h+2*TK,0xffffffff);
#if SUNSTREAK_HD
    const int pos = x + rn(progress*w);
    EACH(j,7) { int r = (6-j)/2; bar(pos-r-1,y-7+j,r*2+2,1,j ? 0xff3030f0 : 0xffa0a0ff); }
#else
    const int pos = (int)(x + progress*w);
    bar(pos-2,y-2,5,3,0xff3030f0); bar(pos-1,y-3,3,1,0xff3030f0);
#endif
  }
  EACH(i,22) {
    const int h = TK * (3 + i*34/100);
    const u32 color = i >= lit ? 0xff483038 : i > 18 ? 0xff3838ff : i > 14 ? 0xff30b0ff : 0xff70f070;
    bar((SUNSTREAK_HD ? 14 : 8) + i*3*TK, (SUNSTREAK_HD ? 310 : 172)-h,2*TK,h,color);
  }
  return UNDEF;
}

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
// Each ghost is independent of the legacy JSON save. JS can only select a
// numbered slot, never a path. Missing ghosts leave Sprint times intact.
static const char *slotPath(int slot, char *buf, size_t size) {
  if (!savePath || slot < -1 || slot >= 8) return NULL;
  if (slot == -1) return savePath;
  int n=snprintf(buf,size,"%s.ghost%d",savePath,slot);
  return n>=0 && (size_t)n<size ? buf : NULL;
}
FN(load) {
  char name[1024]; const char *path=slotPath(ac ? Z(c,av[0]) : -1,name,sizeof name);
  FILE *f=path ? fopen(path,"rb") : NULL;
  if (!f) return JS_NULL;
  static char buf[128*1024];
  size_t n=fread(buf,1,sizeof buf,f);
  int ok=!ferror(f) && n<sizeof buf;
  fclose(f);
  return ok ? JS_NewStringLen(c,buf,n) : JS_NULL;
}
FN(save) {
  char name[1024], tmp[1032];
  const char *path=slotPath(ac>1 ? Z(c,av[1]) : -1,name,sizeof name);
  if (!path || strlen(path)+5>sizeof tmp) return JS_FALSE;
  size_t n;
  const char *s=JS_ToCStringLen(c,&n,av[0]);
  if (!s) return JS_EXCEPTION;
  snprintf(tmp,sizeof tmp,"%s.new",path);
  FILE *f=n<128*1024 ? fopen(tmp,"wb") : NULL;
  const int opened=f!=NULL;
  int ok=f && fwrite(s,1,n,f)==n && !fflush(f) && !fsync(fileno(f));
  if (f && fclose(f)) ok=0;
  if (ok) ok = rename(tmp,path) == 0;
  if (!ok) {
    fprintf(stderr,"could not save %s\n",path);
    if (opened) unlink(tmp);
  }
  JS_FreeCString(c,s); return JS_NewBool(c,ok);
}
FN(ghost) {
  ghostSprite(Z(c,av[0]),N(c,av[1]),N(c,av[2]),N(c,av[3]),Z(c,av[4]),U(c,av[5]));
  return UNDEF;
}
FN(display) { smooth = Z(c, av[0]); return UNDEF; }
FN(print) {
  if (ac && getenv("SUNSTREAK_BENCH")) {
    const char *msg=JS_ToCString(c,av[0]);
    if (msg && !strcmp(msg,"END_BENCH")) quit=1;
    JS_FreeCString(c,msg);
  }
  EACH(i, ac) { const char *s = JS_ToCString(c, av[i]); fprintf(stderr, "%s%s", i ? " " : "", s); JS_FreeCString(c, s); } fputc('\n', stderr); return UNDEF; }
FN(dump) { const char *s = JS_ToCString(c, av[0]); FILE *f = fopen(s, "ab"); if (f) { fwrite(fb, 4, W * H, f); fclose(f); } JS_FreeCString(c, s); return UNDEF; }
FN(now) { return JS_NewFloat64(c, SDL_GetPerformanceCounter() * 1e3 / SDL_GetPerformanceFrequency()); }
static const JSCFunctionListEntry nat[] = {
#define F(n, a) JS_CFUNC_DEF(#n, a, n)
#if SUNSTREAK_HD
  F(nightStars, 3),
#endif
  F(lane, 6), F(deckLoad, 2), F(deckDraw, 1), F(tapeZoom, 5), F(tapeReveal, 2), F(holdTape, 1), F(world, 12), F(spr, 7), F(shadow, 4), F(sprites, 0), F(material, 1), F(setGone, 2), F(shade, 6), F(rect, 5), F(beam, 1), F(wetHero, 3), F(exhaust, 3), F(puff, 5), F(flare, 0), F(quake, 2), F(logo, 6), F(weather, 6), F(exactSizes, 1), F(font, 2), F(stroke, 3), F(text, 7), F(big, 17), F(blit, 5),
  F(gantry, 1), F(gauges, 2),
  F(song, 1), F(fade, 1), F(sfx, 2), F(say, 2), F(vols, 2), F(engine, 7), F(load, 1), F(save, 2), F(ghost, 6), F(display, 1), F(print, 1), F(dump, 1), F(now, 0) };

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
  // A diagnostic must release the console even if SSH is starved.
  if (getenv("SUNSTREAK_BENCH")) alarm(110);
  if (SDL_Init(SDL_INIT_VIDEO | SDL_INIT_AUDIO | SDL_INIT_JOYSTICK)) return fprintf(stderr, "SDL: %s\n", SDL_GetError()), 1;
  const char *pm = getenv("PND_MODE"); int ww = SUNSTREAK_HD ? 1280 : 960, wh = 720; if (pm) sscanf(pm, "%dx%d", &ww, &wh); SDL_Window *w = SDL_CreateWindow("SUNSTREAK", SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED, ww, wh, pm ? SDL_WINDOW_FULLSCREEN_DESKTOP : SDL_WINDOW_RESIZABLE); SDL_Renderer *r = w ? SDL_CreateRenderer(w, -1, SDL_RENDERER_PRESENTVSYNC) : 0; SDL_Texture *t = r ? SDL_CreateTexture(r, SDL_PIXELFORMAT_ABGR8888, SDL_TEXTUREACCESS_STREAMING, W, H) : 0; if (!t) return fprintf(stderr, "SDL: %s\n", SDL_GetError()), 1; SDL_ShowCursor(0);
  double uploadMs = 0;
  int uploaded = 0, rendered = 0;
  unsigned hist[501] = {0};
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
    if (stats && k>0) rendered++;
    if (smooth != was) { SDL_SetTextureScaleMode(t, smooth ? SDL_ScaleModeLinear : SDL_ScaleModeNearest); was = smooth; }
    int ow, oh; SDL_GetRendererOutputSize(r, &ow, &oh); SDL_Rect o = { 0, 0, ow, oh }; const int arW = SUNSTREAK_HD ? 16 : 4, arH = SUNSTREAK_HD ? 9 : 3; if (ow * arH > oh * arW) { o.w = oh * arW / arH; o.x = (ow - o.w) / 2; } else { o.h = ow * arH / arW; o.y = (oh - o.h) / 2; }
    if (k > 0 || !uploaded) {
      Uint64 a = stats ? SDL_GetPerformanceCounter() : 0;
      if (SDL_UpdateTexture(t, NULL, fb, W * 4)) return fprintf(stderr, "Upload: %s\n", SDL_GetError()), 1;
      if (stats) uploadMs += (SDL_GetPerformanceCounter() - a) * f0;
      uploaded++;
    }
    SDL_RenderClear(r); SDL_RenderCopy(r, t, 0, &o); const double ms = (SDL_GetPerformanceCounter() - t0) * f0; if (stats && k>0) hist[ms>=50 ? 500 : (int)(ms*10)]++; busy += ms; if (ms > worst) worst = ms; frames++; if (ms > 16.6) { late++; if (stats && k > 0 && nl < 7) nl += 1, fprintf(stderr, "  [%d step(s): game %.1f (cpu %.1f), picture %.1f]", k, game, gcpu, ms - game); } SDL_RenderPresent(r);
    if (stats && now_ - rep >= 2000) {
      int p95=0, sum=0;
      while (p95<500 && (sum+=hist[p95])*100 < 95*rendered) ++p95;
      fprintf(stderr, "\n%.1f fps, %.2f ms per picture, worst %.2f, late %d, upload %.2f ms (%d), rendered %.2f/s p95 %.1f ms\n", frames * 1e3 / (now_ - rep), busy / frames, worst, late, uploadMs / (uploaded ? uploaded : 1), uploaded, rendered*1e3/(now_-rep),p95*.1); memset(hist,0,sizeof hist); rendered=0; uploadMs = 0; uploaded = 0; frames = late = nl = 0; busy = worst = 0; rep = now_; }
  }
  SDL_CloseAudio(); SDL_Quit(); return 0;
}
