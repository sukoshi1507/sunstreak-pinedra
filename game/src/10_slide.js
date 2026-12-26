// Grand Tour. Les temps sont exprimés en pas de simulation à 60 Hz.
function slideStart(){
  G.tour.slide={charge:0,kick:0,lock:0,dir:0,grace:0,used:false,notice:0,
    side:[-1,1,-1,1,1,-1,1,-1][G.stage],left:6200};
}
function slideCancel(){
  const s=G.tour?.slide;
  if(s){s.charge=s.grace=s.kick=s.dir=0;s.lock=30;}
}
function slideDrive(p,ctl){
  const s=G.tour.slide;
  if(s.lock)s.lock--;
  if(p.off||p.spin||p.crash||p.h>.2){slideCancel();return;}
  const dir=Math.sign((ctl.r?1:0)-(ctl.l?1:0)+(ctl.ax||0));
  if(s.kick){
    if(!p.gas||p.brake||G.tour.turbo.burn)slideCancel();
    else {p.v=Math.min(86,p.v+25/60);s.kick--;}
  }else if(!s.lock){
    if(p.brake&&dir&&p.v>=40){
      if(dir!==s.dir)s.charge=0;
      s.dir=dir;s.grace=8;
      if(++s.charge===12)audio.sfx('sel');
    }else if(s.charge){
      if(!p.brake&&p.gas&&s.charge>=12&&p.v>=36){
        s.kick=48;s.lock=96;G.stats.drifts=(G.stats.drifts||0)+1;
        s.charge=s.grace=0;audio.sfx('near',3);
      }else if(--s.grace<=0||p.brake)slideCancel();
    }
  }
}
// Seul le passage de la balise valide le raccourci. Pas de prime sur les
// véhicules sautés. La sortie se fait au milieu de la voie, sans obstacle proche.
function shortcut(){
  const s=G.tour.slide;
  if(!s)return;
  if(s.notice)s.notice--;
  if(Pl.crash||Pl.spin)slideCancel();
  const last=s.left;
  s.left=secStart(3*G.stage)*SEG+6200-Pl.pos-CARZ;
  if(s.used||s.left>0||last<=0)return;
  s.used=true;
  const half=STAGES[G.stage].half;
  if(s.left < -3||Pl.off||Pl.crash||Pl.spin||Pl.x*s.side<half*.6||Math.abs(Pl.x)>half)return;
  Pl.pos+=420;Pl.x=Pl.st=Pl.vy=Pl.h=Pl.vh=0;
  G.traffic=G.traffic.filter(c=>c.z>Pl.pos+60);
  G.actors.length=0;
  while(G.evI<T.ev.length&&T.ev[G.evI].seg*SEG<Pl.pos+60)G.evI++;
  turboCancel();slideCancel();G.flash=.18;G.shake=0;s.notice=90;
  G.stats.cuts=(G.stats.cuts||0)+1;audio.sfx('coin');
}
function slideHud(){
  const s=G.tour.slide;
  if(!s)return;
  if(s.kick||s.charge)tourLine(s.kick?'SLINGSHOT':s.charge>=12?'GAS!':'DRIFT',160,151,s.charge>=12?YEL:CYAN);
  if(s.notice)tourLine('SECRET PASS   +420 M',160,48,YEL);
  else if(!s.used&&s.left<=320&&s.left>0){
    const x=s.side<0?57:263,lit=Pl.x*s.side>=STAGES[G.stage].half*.6;
    rect(UX(x-41),U(49),U(82),U(13),INKB);
    tourLine((s.side<0?'<< ':'')+'? '+Math.ceil(s.left)+' M'+(s.side>0?' >>':''),x,52,lit?YEL:CYAN);
  }
}
