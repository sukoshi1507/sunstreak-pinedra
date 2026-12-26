// Run twice with the two HD builds. All four hashes should match.
const chars=Object.keys(F57).join('');
for(let pass=0;pass<4;pass++) {
  fb.fill(0xff102030);
  for(let i=0;i<24;i++) {
    const s=(chars+chars).slice(i*7%chars.length,i*7%chars.length+70);
    nat.text(s, i%3===0 ? -7 : i%3===1 ? W : W/2, i*16-7, 0xff5476aa,
      (i%3===0 ? 0 : i%3===1 ? 1 : .5),pass&1?0xff104060:-1,pass&2?0xff789012:-1);
  }
  let sum=0;
  for(let i=0;i<fb.length;i++) sum=Math.imul(sum,31)+fb[i]|0;
  nat.print('Font',pass,sum);
}
