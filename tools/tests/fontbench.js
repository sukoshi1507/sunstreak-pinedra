const words=['TIME','SCORE','00000000','COSMIC HIGHWAY','KM/H','GEAR 5'];
for(let j=0;j<4;j++) {
  const t0=nat.now();
  for(let i=0;i<2000;i++)
    for(let n=0;n<words.length;n++)
      nat.text(words[n],n*80,14,0xffeff0ef,0,0xff231c30,-1);
  nat.print('Six labels, microseconds',Math.round((nat.now()-t0)/2));
}
