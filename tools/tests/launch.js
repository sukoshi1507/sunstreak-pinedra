// Fresh and repeat transitions, with a scratch profile.
nat.exactSizes(1);
function sample(label,fn){
 const t=nat.now();fn();draw();const d=nat.now()-t;
 let hash=0;
 for(let i=0;i<fb.length;i++)hash=Math.imul(hash,31)+fb[i]|0;
 nat.print('Shot', label,hash);
 nat.print('ms',label,d.toFixed(3));
}
for(let n=0;n<2;n++){
 sample('menu',()=>{arcadeMenu();G.arcade=0;G.t=2;});
 for(let m=0;m<2;m++){
   sample('raid'+m,()=>startBonus(m));
   sample('lift'+m,()=>natStep(48));
   sample('result'+m,()=>finishBonus());
   sample('retry'+m,()=>startBonus(m));
 }
}
