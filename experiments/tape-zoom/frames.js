nat.exactSizes(1);
startRun(0,true);
for(let f=0;f<=182;f++){
  natStep(1);
  let hash=0;
  for(let i=0;i<fb.length;i++)hash=Math.imul(hash,31)+fb[i]|0;
  nat.print('SHOT',f,hash);
}
