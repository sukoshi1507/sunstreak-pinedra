// autopilot lap times: how long each section takes a competent driver, with traffic
const res=[],cr=[];audio.sfx=audio.voice=audio.song=audio.engine=()=>{};const st=+(location.hash.slice(4)||0);
for(const [sk,seed] of [[.82,1],[.82,2],[.82,3],[.7,4],[.7,5],[.6,6]]){const row=[];resetRun(0,0);G.demo=0;G.state='race';G.time=1e9;let sec=0,t=0,n=0,stk=0;while(G.state==='race'&&n<60*60*32){G.auto=0;V.camX=Pl.x*.86;updCar(DT,bot({skill:sk}));updTraffic(DT);updActors(DT);G.parts.length=0;G.frame++;n++;t+=DT;if(G.section!==sec||G.state!=='race'){row.push(+t.toFixed(1));sec=G.section;t=0}}
console.log('skill',sk,'total',(n/60/60).toFixed(1)+'min','crash',G.stats.crash,'near',G.stats.near,'pass',G.stats.pass,'score',G.score,'state',G.state);console.log(row.join(' '))}
