// Grand Tour seulement. Le calcul se fait à 60 Hz, indépendamment du rendu.
// Une charge appartient à un véhicule précis, jamais à une file entière.
const TURBO_CHARGE=30, TURBO_READY=84, TURBO_BURN=108, TURBO_MAX=92;
function turboReset() {
  G.tour.turbo={car:null,charge:0,ready:0,burn:0,lock:0};
}
function turboCancel() {
  const b=G.tour.turbo;
  if(b.car || b.burn) b.lock=18;
  b.car=null; b.charge=b.ready=b.burn=0;
}
// Après la poussée, revenir progressivement à la limite au lieu de couper net.
function turboVelocity(p,dt) {
  const b=G.tour.turbo;
  if(p.brake || p.off || p.spin || !p.gas) turboCancel();
  if(b.burn) return clamp(p.v+22*dt,0,TURBO_MAX);
  return p.v>VMAX ? Math.max(VMAX,p.v-16*dt) : clamp(p.v,0,VMAX);
}
function turboStep() {
  const b=G.tour.turbo;
  if(Pl.crash || Pl.spin || Pl.off || Pl.brake || !Pl.gas) { turboCancel();return; }
  if(b.burn) {
    if(!--b.burn) b.lock=45;
    return;
  }
  if(b.lock) { b.lock--;return; }
  if(Pl.v<30 || G.tour.sign) {b.charge=b.ready=0;b.car=null;return;}
  const pos=Pl.pos+CARZ;
  if(b.ready) {
    const c=b.car;
    if(--b.ready===0 || c.hit>0 || c.z<pos-1 || c.z>pos+65 || !G.traffic.includes(c)) {
      turboCancel();return;
    }
    // Sortie franche du sillage, avec une marge de carrosserie.
    if(Math.abs(c.x-Pl.x)>c.w+1.05 && Math.sign(Pl.x-c.x)*Pl.st>.15) {
      b.burn=TURBO_BURN;b.car=null;b.ready=b.charge=0;
      G.stats.turbos=(G.stats.turbos||0)+1;
      audio.sfx('near',6);
    }
    return;
  }
  let target=null,nearest=56;
  for(let i=0;i<G.traffic.length;i++) {
    const c=G.traffic[i], gap=c.z-pos;
    if(gap<6 || gap>=nearest || c.passed || c.hit>0 || Math.abs(c.x-Pl.x)>1.35)continue;
    nearest=gap;target=c;
  }
  if(target!==b.car) {b.car=target;b.charge=0;}
  if(target && ++b.charge===TURBO_CHARGE) {
    b.ready=TURBO_READY;audio.sfx('sel');
  }
}
function turboHud() {
  const b=G.tour.turbo;
  if(!b || G.state!=='race')return;
  const x=AX(312,'r'), y=U(174);
  const fuel=b.burn?b.burn/TURBO_BURN:b.charge/TURBO_CHARGE;
  const color=b.ready?YEL:b.burn?0xfffeff83:CYAN;
  const label=b.burn?'TURBO!':b.ready?'PULL OUT!':b.charge?'DRAFT':'TURBO';
  text(label,312,163,fuel?color:WHITE,{...OL,a:'r',align:1});
  rect(x-U(54),y-U(1),U(54),U(6),INKB);
  for(let i=0;i<10;i++) rect(x-U(52-5*i),y,U(4),U(4),fuel*10>i?color:0xff60483b);
  if(!b.burn)return;
  // Filets périphériques. Aucun tirage dans le générateur du trafic.
  for(let i=0;i<10;i++) {
    const d=(i*41+G.frame*7)%89;
    const dx=U(8+d*.72), w=U(3+d*.14);
    rect(i&1?dx:W-dx-w,U(82+((d+i*9)%68)),w,U(1),i%3?CYAN:WHITE);
  }
  if(!Pl.h) {
    const cx=Math.round(CX+(Pl.x-V.camX)*FOC/CARZ);
    for(const dir of [-1,1]){
      const left=cx+dir*U(17);
      rect(left-U(3),U(191),U(6),U(6+(G.frame%3)),CYAN);
      rect(left-U(1),U(191),U(2),U(5),WHITE);
    }
  }
}
