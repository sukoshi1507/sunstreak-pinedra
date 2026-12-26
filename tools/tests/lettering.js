// Exercise outline, shadow, gradient and shear variations in both native grids.
const words = ['SUNSTREAK','SKY CLEAR','VOLT MANTA','TIME UP','999','AZURE COAST','GO!','PLAY','  '];
const samples=[];
let total=0;
for(let i=0;i<90;i++) {
  const sign=i%5-2;
  const style=i===0?LOGO:i===1?SPD:{
    h:10+i%31,t:2+i%4,shear:sign*.11,hard:i&1,grad:CHROME.grad,
    ol:i%3?'#1e163e':null,ol2:i&2?'#80aacc':null,hi:i&4?'#ffe846':null,
    sh:i%6?[sign*2,i%7-3,'#905426']:null
  };
  bigCache.clear();
  const t=nat.now(), b=big(words[i%words.length],style);
  const elapsed=nat.now()-t;
  total+=elapsed;
  samples.push(elapsed);
  let hash=0;
  const pixels=new Uint32Array(b.buf);
  for(let j=0;j<pixels.length;j++)hash=(Math.imul(hash,31)+pixels[j])|0;
  nat.print('Letters',i,b.w,b.h,hash);
}
samples.sort((a,b)=>a-b);
nat.print('ms',total,samples[45],samples[85]);
