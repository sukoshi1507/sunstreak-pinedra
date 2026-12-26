// Build as HD with -ffunction-sections -fdata-sections -Wl,--gc-sections -lm -pthread
#include "../../src/render.c"
#include <assert.h>

int main(void) {
  static u32 tex[4*MS],sky[W],out[W+2];
  const Pal p={.mat=tex};
  ROAD=0;
  EACH(x,W) sky[x]=rand()^((u32)rand()<<10);
  EACH(i,4*MS) tex[i]=0xff000000|rand();
  Row r={.pal=&p,.row=out+1,.fogC=0xff776655};
  int count=0;
  EACH(y,8) for(int wob=-5;wob<=5;wob++) EACH(j,128) {
    int a=(j%3==0)?0:rand()%W;
    int b=j%3==1?W:a+rand()%(W+1-a);
    int lim=j&1?24:30;
    r.y=y; r.fg=j%17; r.wz=j*3.1;
    memset(out,0xcc,sizeof out);
    gloss(&r,sky,a,b,wob,lim);
    u32 base=matPal(&p,ROAD,fl(r.wz/9)&1,r.fg,r.fogC)[MS/2];
    for(int x=-1;x<=W;x++){
      u32 c=x>=a && x<b ? (bay(x,y)<lim?
        q565(mixc(base,sky[imin(W-1,imax(0,x+wob))],128)):base) : 0xcccccccc;
      assert(out[x+1]==c);
    }
    count++;
  }
  printf("%d clip and reflection tests passed\n",count);
}
