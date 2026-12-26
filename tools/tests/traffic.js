// Run twice with old/new bundles. Cover exact 20 m boundaries, ties,
// overtakes, despawning, and multiple lane changes in one step.
startRun(7); setState('race'); G.auto=1;
Pl.pos=(START+7.3*3*SEC_LEN)*SEG;Pl.v=60;G.time=150;
G.evI=T.ev.findIndex(e=>e.seg*SEG>Pl.pos);
const template=G.traffic[0];
let seed=17, sum=0;
function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
function hash(t){
  const values=JSON.stringify(t);
  for(let i=0;i<values.length;i++) sum=Math.imul(sum,31)+values.charCodeAt(i)|0;
}
for(let n=0;n<1500;n++){
  G.traffic=[];
  for(let i=0;i<18;i++) {
    const lane=rnd(3)-1;
    G.traffic.push({...template,z:Pl.pos+100+10*rnd(22),lane,x:lane*4,v:[0,30,60,66][rnd(4)],wait:rnd(4)});
  }
  updTraffic(DT); hash(G.traffic.map(c=>[c.z,c.x,c.v,c.lane,c.wait]));
}
nat.print('adversarial',sum);
G.traffic=[];
let elapsed=0;
for(let n=1;n<=5400;n++){
  const t=nat.now();natTick();elapsed+=nat.now()-t;
  hash(G.traffic.map(c=>[c.z,c.x,c.v,c.lane,c.wait,c.hit]));
  if(n%600===0)nat.print('drive',n,sum,Pl.pos,Pl.v,G.score);
}
nat.print('ms',elapsed);
