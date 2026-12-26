// 捕获、确认、逐发出舱共用同一组目标。只有首枚真正离架时才扣冷却。
function createMissileLock({T,camera,enemies,chest,targetPosition,damage,audio,launch}) {
  const point=new T.Vector3(), ray=new T.Vector3(), ndc=new T.Vector3();
  const tracks=[], scanTime=.62, confirmTime=.19, gap=.105;
  let age=0, wait=0, confirmed=false, launched=0, active=false, lost=0;
  function reset() {
    tracks.length=0;
    age=wait=lost=launched=0;
    active=confirmed=false;
  }
  function visible(e,origin) {
    if(e.hp<=0) return false;
    targetPosition(e,point);
    ndc.copy(point).project(camera);
    if(Math.abs(ndc.x)>.99 || Math.abs(ndc.y)>.99 || Math.abs(ndc.z)>1) return false;
    for(const eye of [origin,camera.position]) {
      ray.subVectors(point,eye);
      const d=ray.length();
      if(d>140 || damage.trace(eye,ray.normalize(),d-.2)) return false;
    }
    return true;
  }
  function begin(priority) {
    if(active) return;
    reset();
    active=true;
    camera.updateMatrixWorld();
    const origin=chest();
    for(const e of enemies) if(visible(e,origin)) {
      tracks.push({e,score:e===priority ? -1 : point.distanceToSquared(origin),fired:false});
    }
    tracks.sort((a,b)=>a.score-b.score);
    tracks.length=Math.min(5,tracks.length);
    audio.play('scan');
  }
  function update(dt) {
    lost=Math.max(0,lost-dt);
    if(!active) return;
    age+=dt;
    if(!confirmed && age<scanTime) return;
    const origin=chest();
    if(!confirmed) {
      for(let i=tracks.length-1;i>=0;i--) if(!visible(tracks[i].e,origin)) tracks.splice(i,1);
      if(!tracks.length) { reset(); lost=.85; return; }
      confirmed=true;
      audio.play('acquired');
      wait=confirmTime;
      return;
    }
    wait-=dt;
    if(wait>0) return;
    const next=tracks.find(t=>!t.fired);
    if(!next) {
      reset();
      return;
    }
    next.fired=true;
    if(visible(next.e,origin)) launch(next.e,launched++);
    wait=gap;
    if(tracks.every(t=>t.fired)) {
      if(!launched) {reset();lost=.85;}
      else wait=.36;
    }
  }
  function draw(ctx,w,h) {
    if(!active && !lost) return;
    const tau=Math.PI*2, progress=Math.min(1,age/scanTime);
    ctx.save();
    ctx.textAlign='center';
    ctx.shadowColor='#02080e';
    ctx.shadowBlur=4;
    ctx.font='bold 11px monospace';
    tracks.forEach(({e,fired},i)=>{
      if(e.hp<=0) return;
      targetPosition(e,point);
      const distance=point.distanceTo(camera.position);
      point.project(camera);
      if(Math.abs(point.z)>1) return;
      const x=(1+point.x)*w*.5,y=(1-point.y)*h*.5;
      const t=T.MathUtils.smoothstep(progress,i*.075,.69+i*.075);
      const color=fired?'#88f6ff':confirmed?'#ff7860':'#ffda82';
      const size=T.MathUtils.clamp(h*(e.boss?2.6:e.air?1.4:1.05)/distance,24,h*.135);
      const r=size+32*(1-t);
      ctx.save();
      ctx.translate(x,y);
      ctx.globalAlpha=fired?.64:1;
      ctx.fillStyle=ctx.strokeStyle=color;
      ctx.lineWidth=1.8;
      ctx.beginPath();
      for(const sx of [-1,1]) for(const sy of [-1,1]) {
        ctx.moveTo(sx*r*.6,sy*r);
        ctx.lineTo(sx*r,sy*r);
        ctx.lineTo(sx*r,sy*r*.6);
      }
      ctx.stroke();
      ctx.lineWidth=1.2;
      for(let k=0;k<4;k++) {
        const a=k*tau/4+(1-t)*2;
        ctx.beginPath();
        ctx.arc(0,0,r*.86,a,a+.16+1.1*t);
        ctx.stroke();
      }
      if(!confirmed) {
        ctx.fillRect(-r,r*(2*t-1),r*2,1.4);
      } else {
        ctx.beginPath();ctx.moveTo(-5,-r+3);ctx.lineTo(5,-r+3);ctx.lineTo(0,-r+10);ctx.fill();
      }
      ctx.fillStyle='#051420cb';
      ctx.fillRect(-33,r+3,66,16);
      ctx.fillStyle=fired?'#bfffff':confirmed?'#ffb192':'#ffe8a8';
      ctx.fillText((fired?'▶ ':'0'+(i+1)+'  ')+Math.round(distance)+' M',0,r+15);
      ctx.restore();
    });
    const label=lost?'未捕获目标':launched?'导弹离架  '+launched+' / '+tracks.length:
      confirmed?'目标锁定  × '+tracks.length:'扫描目标  '+Math.round(progress*100)+'%';
    ctx.translate(w/2,h*.665);
    ctx.fillStyle='#051924cd';ctx.fillRect(-80,-14,160,28);
    ctx.fillStyle=lost||confirmed?'#ff896a':'#ffdc94';
    ctx.font='bold 13px monospace';
    ctx.fillText(label,0,4);
    ctx.fillRect(-80,12,160*progress,2);
    ctx.restore();
  }
  return {begin,update,reset,draw,tracks(e){return active && tracks.some(t=>t.e===e);},
    get active(){return active;},get locking(){return active&&!launched;},
    get status(){return lost?'未捕获目标':launched?'导弹发射':confirmed?'目标锁定':'导弹锁定中';}};
}
