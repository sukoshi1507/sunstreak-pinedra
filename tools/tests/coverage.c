// Run in the PC HD folder with game.dat.gz and sizes.dat.gz.
// cc -O2 -DSUNSTREAK_HD=1 tools/tests/coverage.c -o /tmp/coverage -lm -lz -pthread
#include "../../src/render.c"
#include <assert.h>

static void check(Spr *s,int center,int bottom,int width,int flip,int fog) {
  const u32 blank=0x33333333, tint=0xff556699;
  memset(fb,0x33,sizeof fb);
  drawSpr(s,center,bottom,width,flip,tint,fog);
  int w=step_(s,s->fl&4 ? width*1.3 : width);
  int h=imax(1,rnd((double)s->mh*w/s->mw));
  int x0=rnd(center-w/2.), y0=bottom-h+(int)((double)s->lift*h/s->mh);
  const Size *z=(double)s->mw/w<1.6 ? NULL : sizeOf(s,w);
  const double fx=(double)s->mw/w, fy=(double)s->mh/h;
  EACH(y,H) EACH(x,W) {
    u32 expected=blank;
    int i=x-x0,j=y-y0;
    if(i>=0 && i<w && j>=0 && j<h) {
      if(flip) i=w-i-1;
      int v=z ? z->d[j*w+i] : masterRow(s,(int)((j+.5)*fy))[(int)((i+.5)*fx)];
      if(v) expected=fog?mixc(s->pal[v],tint,fog):s->pal[v];
    }
    assert(fb[y*W+x]==expected);
  }
}
int main(void) {
  if(!loadData("game.dat.gz") || !loadSizes("sizes.dat.gz")) return 1;
  syncSizes=1;
  int tested=0;
  EACH(n,nspr) {
    Spr *s=spr+n;
    if(strcmp(s->name,"P:ring") && strcmp(s->name,"P:asteroid") && strcmp(s->name,"h:0,0,2,0")) continue;
    EACH(i,180) {
      check(s,(i*17)%900-100,(i*47)%680-100,(i*7)%900+40,i%2,(i*16)%272);
      tested++;
    }
  }
  assert(tested>=540);
  printf("%d clipped sprite projections OK\n",tested);
}
