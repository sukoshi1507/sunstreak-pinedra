// Compile from the port root. Run in the HD game data directory.
// cc -O3 -DSUNSTREAK_HD=1 -fno-math-errno tools/tests/crystals.c -o /tmp/crystals -lm -lz -pthread
#include "../../src/render.c"
#include <time.h>

#include <assert.h>
static u32 reference[W*H];
static double cpuMS(void) { struct timespec t;clock_gettime(CLOCK_THREAD_CPUTIME_ID,&t);return t.tv_sec*1e3+t.tv_nsec/1e6; }
int main(void) {
  if(!loadData("game.dat.gz"))return 1;
  int tex=-1;
  EACH(j,NSEG)if(tst[j]==7 && wl[0][j].tex>=0){tex=wl[0][j].tex;break;}
  assert(tex>=0);
  V.stage=7;double t0=0,t1=0;
  EACH(i,1200) {
    Proj p1={.X=(i*17)%900-100,.Y=100+i%300,.s=7+i%36};
    Proj p2={.X=(i*7)%900-100,.Y=100+i%250,.s=5+i%28};
    V.camZ=i*23.345;const Pal *p=ST[7].pal+i%145;
    double off=i&1?-9.8:9.8;
    memset(fb,0x33,sizeof fb);
    // Only the fast path checks V.stage. Keep artwork, palette and projections identical.
    V.stage=0;
    double t=cpuMS();wall(&p1,&p2,off,9,13,tex,p,WALL,i,0xff556699);t0+=cpuMS()-t;
    memcpy(reference,fb,sizeof fb);memset(fb,0x33,sizeof fb);
    V.stage=7;
    t=cpuMS();wall(&p1,&p2,off,9,13,tex,p,WALL,i,0xff556699);t1+=cpuMS()-t;
    assert(!memcmp(reference,fb,sizeof fb));
  }
  printf("1200 identical crystal walls, %.1f ms -> %.1f ms\n",t0,t1);
}
