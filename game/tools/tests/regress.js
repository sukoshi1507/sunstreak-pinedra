const out=[];const h=()=>{let a=2166136261;for(let i=0;i<fb.length;i++){a=Math.imul(a^fb[i],16777619)}return (a>>>0).toString(16)};
store.d.crt=1;store.d.mus=8;store.d.sfx=8;store.d.reached=0;G.clock=0;G.frame=0;G.auto=0;
for(let st=0;st<8;st++){try{toTitle();G.demo=0;startRun(st);G.auto=1;audio.voice=()=>{};
 for(let i=0;i<900;i++){tick();if(i===300)G.banner=4.2;if(i%75===0||i>200&&i%40===0){draw();out.push(h())}}
 if(st===1){Pl.v=60;crash();for(let i=0;i<100;i++){tick();if(i%9===0){draw();out.push(h())}}}
 Pl.pos=(START+st*3*SEC_LEN+2.6*SEC_LEN)*SEG;for(let i=0;i<300;i++){tick();if(i%30===0){draw();out.push(h())}} pause();draw();out.push(h());}catch(e){out.push("E"+st+G.state+G.stage+" "+Pl.pos+" "+G.section)}}
toTitle();for(const p of [0,1,2]){G.page=p;for(let i=0;i<60;i++)tick();G.page=p;draw();out.push(h())}
for(const s of ['entry','goal','credits','over']){setState(s);G.ini=[0,1,2];G.inp=1;G.goalT=7;G.left=20;G.t=3;draw();out.push(h())}
return JSON.stringify(out)
