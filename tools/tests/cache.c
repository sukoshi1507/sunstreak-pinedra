// Standalone stress test. Include the renderer to inspect its private counters.
// cc -O1 -g -D_GNU_SOURCE -DSUNSTREAK_HD=1 -fsanitize=address,undefined tools/tests/cache.c -lm -lz -pthread -o /tmp/ss-cache-test
#include <assert.h>
#include "../../src/render.c"
static Spr art[512];
static u8 pixels[240*240];
static const u8 *rows[240];
static void drain(void) {
  while (__atomic_load_n(&qOut,__ATOMIC_ACQUIRE)!=qIn) usleep(100);
}
int main(void) {
  memset(pixels,1,sizeof pixels);
  for (int i=0;i<240;i++) rows[i]=pixels+240*i;
  for (int i=0;i<512;i++) {
    art[i].mw=art[i].mh=240;
    art[i].mi=pixels; art[i].rows=rows;
  }
  // Also exercise unsigned wrap of the queue counters.
  qIn=qOut=oldest=~0u-47;
  unsigned first=qIn,peak=0,evicted=0;
  for (int frame=0;frame<1400;frame++) {
    unsigned before=oldest;
    trimSizes();
    assert(oldest-before<=32);
    evicted+=oldest-before;
    for (int i=0;i<24;i++) {
      int id=(frame*24+i)%512, w=41+((frame*24+i)/512)%68;
      const Size *z=sizeOf(&art[id],w);
      if (z) assert(z->h==w && z->d[0]==1 && z->d[w*w-1]==1);
    }
    assert(reserved<=CACHE_LIMIT && qIn-oldest<=CACHE_SLOTS);
    if (reserved>peak) peak=reserved;
    if (frame%6==0) drain();
  }
  drain();
  unsigned bytes=0;
  for (unsigned j=oldest;j!=qIn;j++) {
    Request r=queue_[j&CACHE_MASK];
    Size *z=r.s->size+r.w;
    assert(z->asked && z->d && z->h==r.w);
    assert(z->d[0]==1 && z->d[r.w*z->h-1]==1);
    assert(r.bytes==sizeBytes(r.w,z->h));
    bytes+=r.bytes;
  }
  assert(qIn-first>CACHE_SLOTS && evicted>0 && bytes==reserved);
  printf("cache OK: %u jobs, %u evicted, %u peak bytes\n",qIn-first,evicted,peak);
}
