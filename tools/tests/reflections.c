// Exercise all road reflection thresholds, row phases, edges and mirror offsets.
#include "../../src/render.c"
#include <assert.h>
int main(void) {
  u32 src[W], expected[W], actual[W];
  int count=0;
  const int limits[]={15,24,30};
  EACH(i,3) EACH(y,8) for(int shift=-5;shift<=5;shift++) EACH(left,12) EACH(right,12) {
    const int lim=limits[i], k=lim==30 ? 150 : 120;
    const int a=left, b=right<8?W-right:a+right+7;
    EACH(x,W) {
      src[x]=0x105312du*x+count;
      expected[x]=actual[x]=0xff000000u|(0x70309fu*x+17*count);
    }
    for(int x=a;x<b;x++) if(bay(x,y)<lim)
      expected[x]=q565(mixc(expected[x],src[imax(0,imin(W-1,x+shift))],k));
    reflectRow(actual,src,y,a,b,shift,lim,k);
    assert(!memcmp(expected,actual,sizeof actual));
    count++;
  }
  printf("%d identical reflection rows\n",count);
  return 0;
}
