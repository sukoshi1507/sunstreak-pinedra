#include "synth.h"
#include <math.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>
#include <zlib.h>
#define EACH(i, n) for (int i = 0; i < (n); i++)
enum { SL = 4096, SM = SL - 1, BL = 32, DLN = 65536, NV = 40, NDR = 128, NFX = 128, NSAY = 8 };
typedef struct { int alg; double fb, v, vib[3], air, drive, o[4][6]; } Ins;
typedef struct { int n; double k; const int16_t *d; } Pcm;
typedef struct { double t, m, l, v, sl; } Ev;
typedef struct { int ins, n; double v, pan, send; const Ev *ev; int i; } Track;
typedef struct { char id[16]; double bpm, len, loop; int nt; Track *tr; } Song;
static float SIN[SL]; static int sr, nins, ndr, nsfx, nvox, nsong; static int64_t seed;
static Ins *ins; static struct { int c; double v, p; Pcm s; } *drums; static struct { char n[16]; int nl; struct { int c; double d, f0, f1, len, vol, mr, mi; } l[6]; } *sfxs; static struct { char n[16]; Pcm s; } *vox; static Song *songs;
static struct { int on, st[4], age, gate, alg; const Ins *d; double ph[4], e[4], ca[4], cd[4], cr[4], f, vel, pl, pr, send, slide, fbv, vp; } VO[NV]; static int nvo;
static struct { const Pcm *b; int i; double v, pl, pr, s; } DR[NDR]; static int nd;
static struct { int c; double f0, f1, len, vol, mr, mi, t, p, m, lp, hp, k; } FX[NFX]; static int nf;
static struct { const Pcm *b; double p, w; } SAY[NSAY]; static int ns;
static Song *song; static double tick, spt = 1, fade = 1, fadeTo = 1, musVol = .8, sfxVol = .9, duck = 1, dlp, drp; static int di, dt = 12000;
static float dl[DLN], dr_[DLN]; static struct { float *b; int n, i; double l; } cb[6], ap[3];
enum { RPM, VV, GAS, SKID, OFF, ON, TUN }; static double E[7], ET[7], ep, ep2, esk, en2, ewind, elp, elp2;
static const double AL[5][10] = { { 1, 0, 1, 0, 0, 1, 1, 0, 0, 0 }, { 1, 0, 0, 0, 0, 1, 1, 0, 1, 0 }, { 1, 1, 0, 1, 0, 0, 1, 1, 1, 0 }, { 0, 0, 0, 0, 0, 0, 1, 1, 1, 1 }, { 1, 0, 0, 0, 1, 1, 1, 0, 0, 0 } };
static inline double rnd(void) { seed = seed * 16807 % 2147483647; return seed / 1073741824. - 1; }

static const uint8_t *rp;
static int I(void) { int v; memcpy(&v, rp, 4); rp += 4; return v; } static double D(void) { double v; memcpy(&v, rp, 8); rp += 8; return v; } static void T(char *s) { memcpy(s, rp, 16); s[15] = 0; rp += 16; }
static Pcm S16(void) { Pcm p; p.n = I(); p.k = D(); p.d = (const int16_t *)rp; rp += (p.n * 2 + 3) & ~3; return p; }
int synLoad(const char *file) {
  gzFile f = gzopen(file, "rb"); if (!f) return 0; int cap = 1 << 20, n = 0, r; uint8_t *d = malloc(cap); while ((r = gzread(f, d + n, cap - n)) > 0) if ((n += r) == cap) d = realloc(d, cap *= 2); gzclose(f); rp = d; if (r < 0 || n < 16 || I() != 0x4e595332) return 0;
  sr = I(); seed = I(); EACH(i, SL) SIN[i] = sin(i / (double)SL * M_PI * 2);
  ins = calloc(nins = I(), sizeof *ins); EACH(i, nins) { Ins *p = ins + i; p->alg = I(); p->fb = D(); p->v = D(); EACH(k, 3) p->vib[k] = D(); p->air = D(); p->drive = D(); EACH(k, 4) EACH(j, 6) p->o[k][j] = D(); }
  drums = calloc(ndr = I(), sizeof *drums); EACH(i, ndr) { drums[i].c = I(); drums[i].v = D(); drums[i].p = D(); drums[i].s = S16(); }
  sfxs = calloc(nsfx = I(), sizeof *sfxs); EACH(i, nsfx) { T(sfxs[i].n); sfxs[i].nl = I(); EACH(k, sfxs[i].nl) { __typeof__(&sfxs[i].l[k]) l = &sfxs[i].l[k]; l->c = I(); l->d = D(); l->f0 = D(); l->f1 = D(); l->len = D(); l->vol = D(); l->mr = D(); l->mi = D(); } }
  vox = calloc(nvox = I(), sizeof *vox); EACH(i, nvox) { T(vox[i].n); vox[i].s = S16(); }
  songs = calloc(nsong = I(), sizeof *songs); EACH(i, nsong) { Song *s = songs + i; T(s->id); s->bpm = D(); s->len = D(); s->loop = D(); s->tr = calloc(s->nt = I(), sizeof(Track)); EACH(k, s->nt) { Track *t = s->tr + k; t->ins = I(); t->v = D(); t->pan = D(); t->send = D(); t->n = I(); Ev *e = malloc(t->n * sizeof *e); memcpy(e, rp, t->n * sizeof *e); rp += t->n * sizeof *e; t->ev = e; } }
  static const int cn[6] = { 1557, 1617, 1491, 1422, 1277, 1356 }, an[3] = { 225, 556, 341 }; EACH(i, 6) cb[i].b = calloc(cb[i].n = (int)(cn[i] * (double)sr / 44100), 4); EACH(i, 3) ap[i].b = calloc(ap[i].n = (int)(an[i] * (double)sr / 44100), 4);
  return n;
}
static void note(int in, double m, double dur, double vel, double pan, double send, double sl) {
  const Ins *d = ins + in; int k = 0; while (k < nvo && VO[k].on) k++; if (k == nvo) { if (nvo < NV) nvo++; else { k = 0; for (int i = 1; i < NV; i++) if (VO[k].age <= VO[i].age) k = i; } }
  __typeof__(VO[0]) *v = VO + k; v->on = 1; v->d = d; v->f = 440 * pow(2, (m - 69) / 12) / sr; v->gate = (int)(dur * sr); v->age = 0; v->vel = vel * d->v; v->pl = cos((pan + 1) * .785); v->pr = sin((pan + 1) * .785); v->send = send; v->slide = sl; v->fbv = 0; v->vp = 0;
  EACH(i, 4) { const double *p = d->o[i]; v->ph[i] = v->e[i] = 0; v->st[i] = 0; v->ca[i] = BL / (p[2] * sr); v->cd[i] = exp(-BL / (p[3] * .4 * sr)); v->cr[i] = exp(-BL / (p[5] * .35 * sr)); }
}
static void hit(int k, double vel) { if (nd == NDR) return; const int c = drums[k].c; __typeof__(DR[0]) *q = DR + nd++; q->b = &drums[k].s; q->i = 0; q->v = vel * drums[k].v; q->pl = cos((drums[k].p + 1) * .785) * 1.2; q->pr = sin((drums[k].p + 1) * .785) * 1.2; q->s = strchr("scTUV", c) ? .22 : .06; }
static int inserting;
static double stereo=1;
void synSong(const char *id) {
  stereo = inserting && !strcmp(id,"s0") ? .05 : 1;
  inserting=0;
  song = 0; EACH(i, nsong) if (!strcmp(songs[i].id, id)) song = songs + i; if (!song) return; tick = 0; spt = 60 / song->bpm / 4 * sr; dt = (int)fmin(DLN - 1, spt * 3); EACH(k, song->nt) song->tr[k].i = 0; fade = fadeTo = 1; EACH(i, nvo) VO[i].gate = 0; }
void synFade(double v) { fadeTo = v; } void synVol(double m, double s) { musVol = m; sfxVol = s; }
void synSfx(const char *n, double arg) {
  if (!strcmp(n,"slide")) { ns=0; inserting=1; }
  EACH(i, nsfx) if (!strcmp(sfxs[i].n, n)) EACH(k, sfxs[i].nl) if (nf < NFX) { __typeof__(&sfxs[i].l[k]) l = &sfxs[i].l[k]; __typeof__(FX[0]) *q = FX + nf++; memset(q, 0, sizeof *q); q->c = l->c; q->f0 = l->f0; q->f1 = l->f1; q->len = l->len; q->vol = l->vol; q->mr = l->mr; q->mi = l->mi; q->t = -l->d; q->k = strcmp(n, "near") ? 1 : 1 + (arg ? arg : 1) * .08; } }
void synSay(const char *n, double w) { EACH(i, nvox) if (!strcmp(vox[i].n, n) && ns < NSAY) { SAY[ns].b = &vox[i].s; SAY[ns].p = 0; SAY[ns++].w = w; } }
void synEngine(double on, double rpm, double v, double gas, double skid, double off, double tun) { ET[ON] = on; ET[RPM] = rpm; ET[VV] = v; ET[GAS] = gas; ET[SKID] = skid; ET[OFF] = off; ET[TUN] = tun; }

static void step(void) {
  EACH(k, song->nt) { Track *t = song->tr + k; while (t->i < t->n && t->ev[t->i].t <= tick) { const Ev *e = t->ev + t->i++; if (t->ins < 0) hit((int)e->m, e->v * t->v); else note(t->ins, e->m, e->l * spt / sr, e->v * t->v, t->pan, t->send, e->sl); } }
  if (tick >= song->len) { tick -= song->len - song->loop; EACH(k, song->nt) { Track *t = song->tr + k; t->i = 0; while (t->i < t->n && t->ev[t->i].t < tick) t->i++; } }
}
static void block(float *out, int n) {
  static float mL[BL], mR[BL], sB[BL], fB[BL]; if (song && fade > .001) { step(); tick += n / spt; } fade += (fadeTo - fade) * (inserting ? .048 : .0016);
  if(stereo<1) stereo=fmin(1,stereo+n/(sr*1.15));
  memset(mL, 0, sizeof mL); memset(mR, 0, sizeof mR); memset(sB, 0, sizeof sB); memset(fB, 0, sizeof fB);
#define S(x) SIN[(int)(x) & SM]
  EACH(q, nvo) { __typeof__(VO[0]) *v = VO + q; if (!v->on) continue; const Ins *d = v->d; const double *A = AL[d->alg]; double pitch = 1, mx = 0, g[4], h[4], in[4], e1[4]; if (v->slide) { v->slide *= .93; if (fabs(v->slide) < .02) v->slide = 0; pitch *= pow(2, -v->slide / 12); }
    if (d->vib[0]) { v->vp += d->vib[0] * n / sr; pitch *= 1 + S(v->vp * SL) * d->vib[1] * fmin(1, fmax(0, (double)v->age / sr - d->vib[2]) * 4); } const double f = v->f * pitch * SL; const int rel = v->age >= v->gate; v->age += n;
    EACH(k, 4) { const double *p = d->o[k]; double x = v->e[k]; if (rel) x *= v->cr[k]; else if (!v->st[k]) { x += v->ca[k]; if (x >= 1) { x = 1; v->st[k] = 1; } } else x = p[4] + (x - p[4]) * v->cd[k]; e1[k] = x; if (A[6 + k] && x > mx) mx = x; g[k] = v->e[k] * p[1]; h[k] = (x * p[1] - g[k]) / n; in[k] = f * p[0]; }
    const float m32 = A[0] * SL, m31 = A[1] * SL, m21 = A[2] * SL, m30 = A[3] * SL, m20 = A[4] * SL, m10 = A[5] * SL, c0 = A[6], c1 = A[7], c2 = A[8], c3 = A[9], fb = d->fb * .16 * SL, air = d->air, drv = d->drive, G = v->vel * fade, pl = v->pl * G, pr = v->pr * G, sd = v->send * G, fk = 1 / d->o[3][1]; float p0 = v->ph[0], p1 = v->ph[1], p2 = v->ph[2], p3 = v->ph[3], g0 = g[0], g1 = g[1], g2 = g[2], g3 = g[3], fbv = v->fbv;
    const float i0 = in[0], i1 = in[1], i2 = in[2], i3 = in[3], j0 = h[0], j1 = h[1], j2 = h[2], j3 = h[3]; EACH(i, n) { const float o3 = S(p3 + fbv * fb) * g3, o2 = S(p2 + o3 * m32) * g2, o1 = S(p1 + o3 * m31 + o2 * m21) * g1, o0 = S(p0 + o3 * m30 + o2 * m20 + o1 * m10) * g0; fbv = (fbv + o3 * fk) * .5f; p0 += i0; p1 += i1; p2 += i2; p3 += i3; g0 += j0; g1 += j1; g2 += j2; g3 += j3;
      float s = o0 * c0 + o1 * c1 + o2 * c2 + o3 * c3; if (air) s += rnd() * air * g0; if (drv) { s *= drv; s = s / (1 + fabsf(s)) * 1.05f; } mL[i] += s * pl; mR[i] += s * pr; sB[i] += s * sd; }
    v->ph[0] = fmod(p0, SL); v->ph[1] = fmod(p1, SL); v->ph[2] = fmod(p2, SL); v->ph[3] = fmod(p3, SL); v->fbv = fbv; EACH(k, 4) v->e[k] = e1[k]; if (v->age > v->gate + BL && mx < .002) v->on = 0; }
  for (int k = nd - 1; k >= 0; k--) { __typeof__(DR[0]) *q = DR + k; const double m = q->v * fade * q->b->k; for (int i = 0; i < n && q->i < q->b->n; i++) { const double s = q->b->d[q->i++] * m; mL[i] += s * q->pl; mR[i] += s * q->pr; sB[i] += s * q->s; } if (q->i >= q->b->n) { memmove(q, q + 1, (nd - k - 1) * sizeof *q); nd--; } }
  for (int k = nf - 1; k >= 0; k--) { __typeof__(FX[0]) *q = FX + k; EACH(i, n) { q->t += 1. / sr; if (q->t < 0) continue; const double u = q->t / q->len; if (u >= 1) break; const double f = q->f0 * pow(q->f1 / q->f0, u) * q->k, a = (1 - u) * (1 - u) * fmin(1, q->t * 400) * q->vol; double s;
      if (q->c == 'n') { const double c = fmin(.95, 6.283 * f / sr); q->lp += (rnd() - q->lp) * c; q->hp += (q->lp - q->hp) * c * .3; s = (q->lp - q->hp) * 1.8; } else { q->p += f / sr; q->m += f * q->mr / sr; const double x = q->p + (q->mi ? S(q->m * SL) * q->mi * .16 : 0); s = q->c == 'q' ? (x - floor(x) < .5 ? .6 : -.6) : S(x * SL); } fB[i] += s * a; }
    if (q->t >= q->len) { memmove(q, q + 1, (nf - k - 1) * sizeof *q); nf--; } }
  int sp = 0; for (int k = ns - 1; k >= 0; k--) { __typeof__(SAY[0]) *q = SAY + k; const int16_t *b = q->b->d; EACH(i, n) { if (q->w > 0) { q->w -= 1. / sr; continue; } const int j = q->p; if (j >= q->b->n - 1) break; fB[i] += (b[j] + (b[j + 1] - b[j]) * (q->p - j)) * q->b->k * 1.25; q->p += 11025. / sr; sp = 1; } if (q->p >= q->b->n - 1) { memmove(q, q + 1, (ns - k - 1) * sizeof *q); ns--; } }
  duck += ((sp ? .55 : 1) - duck) * .02; EACH(k, 7) E[k] += (ET[k] - E[k]) * .05;
  EACH(i, n) { const double s = sB[i]; const int j = (di - dt + DLN) & (DLN - 1); const double x = dl[j], y = dr_[j]; dlp += (x - dlp) * .35; drp += (y - drp) * .35; dl[di] = s + drp * .42; dr_[di] = dlp * .85; di = (di + 1) & (DLN - 1);
    double rv = 0; const double ri = (s + (x + y) * .3) * .16 + fB[i] * .035; EACH(k, 6) { const double o = cb[k].b[cb[k].i]; cb[k].l += (o - cb[k].l) * .55; cb[k].b[cb[k].i] = ri + cb[k].l * .8; if (++cb[k].i >= cb[k].n) cb[k].i = 0; rv += o; } EACH(k, 3) { const double o = ap[k].b[ap[k].i], z = rv + o * .5; ap[k].b[ap[k].i] = z; rv = o - z * .5; if (++ap[k].i >= ap[k].n) ap[k].i = 0; }
    double en = 0; if (E[ON] > .01) { const double f = 34 + E[RPM] * 118; ep += f / sr; ep2 += f * 1.5 / sr; const double a = S(ep * .5 * SL), nn = rnd(); elp += (nn - elp) * .06; en = S((ep + a * .34 + elp * .22 * (1 + E[OFF])) * SL) * .5 + S((ep2 * 2 + S(ep * SL) * (.18 + E[GAS] * .22)) * SL) * .26 * (.35 + E[GAS]); en = tanh(en * (1.3 + E[GAS])) * (.13 + E[GAS] * .09); elp2 += (en - elp2) * (.12 + E[RPM] * .25); en = elp2;
      ewind += (nn - ewind) * (.03 + E[VV] * .1); en += ewind * E[VV] * E[VV] * .13; if (E[SKID] > .02) { esk += (1010 + 130 * ewind + E[VV] * 200) / sr; en2 += (nn - en2) * .35; en += (S((esk + en2 * .25) * SL) * .05 + en2 * .05) * E[SKID]; } if (E[OFF] > .02) en += elp * E[OFF] * E[VV] * 1.1; en *= E[ON]; if (E[TUN] > .02) { en *= 1 + E[TUN] * .3; cb[0].b[cb[0].i] += en * .35 * E[TUN]; cb[3].b[cb[3].i] += en * .35 * E[TUN]; } }
    if(stereo<1) {
      const double delta=(mL[i]-mR[i])*.5*(1-stereo);
      mL[i]-=delta; mR[i]+=delta;
    }
    const double mv = musVol * duck, fx = (fB[i] + en) * sfxVol; double l = (mL[i] + x * .34 + rv * .5) * mv + fx, r = (mR[i] + y * .34 + rv * .46) * mv + fx; l *= .62; r *= .62; l /= 1 + fabs(l) * .3; r /= 1 + fabs(r) * .3; out[i * 2] = fmax(-1, fmin(1, l)); out[i * 2 + 1] = fmax(-1, fmin(1, r)); }
  // phases that only ever grow stay small enough for the table's integer index
  if (ep > 4096) ep -= 4096; if (ep2 > 4096) ep2 -= 4096; if (esk > 4096) esk -= 4096;
}
void synRender(float *lr, int n) { for (int o = 0; o < n; o += BL) block(lr + o * 2, n - o < BL ? n - o : BL); }
