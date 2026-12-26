// Check complete tiles on both edges and verify the untouched rows.
(() => {
  const under = 0xff173550, top = 0xffdba867;
  for (let n=0; n<=64; n++) {
    fb.fill(under);
    nat.shade(0,3,W,16,top,n);
    for(let y=0;y<21;y++) for(let x=0;x<W;x++){
      const expected=y>=3 && y<19 && bay(x,y)<n ? top : under;
      if(fb[y*W+x]!==expected)throw Error('sky mask '+[n,x,y]);
    }
  }
  nat.print('SKY_MASK_OK',W,H);
})();
