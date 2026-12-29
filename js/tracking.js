// 同一层 HUD 绘制目标标签与雷达。视野外用方位箭头，建筑后用虚线提示。
function createTracker({T,canvas,hero,camera,enemies,damage,captain,getTheme,getPointLaunch}) {
  const ctx=canvas.getContext('2d'), point=new T.Vector3(), ray=new T.Vector3();
  const ta=2*Math.PI;
  const contacts=[];
  let lastScan=-1, mode=0;
  function draw(time,yaw,lock,lockedPoint,helmet,salvo,loadTier=0) {
    const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio,loadTier>=2?1:1.5);
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    }
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    if(helmet) drawHelmet(ctx,w,h,yaw,helmet);
    salvo.draw(ctx,w,h);
    if(mode===2)return;
    const compact=w<800||h<560;
    const scan=time<lastScan||time-lastScan>.24;
    if(scan)lastScan=time;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    let range=75;
    const alive=[];
    camera.updateMatrixWorld();
    contacts.length=enemies.length;
    for(let i=0;i<enemies.length;i++) {
      if(contacts[i]?.e!==enemies[i])contacts[i]={e:enemies[i],hidden:false,anchor:new T.Vector3()};
      const t=contacts[i];
      const e=t.e;
      if(e.hp<=0) continue;
      const p=e.g.position;
      const dx=p.x-hero.position.x,dz=p.z-hero.position.z;
      t.rx=dx*c-dz*s;t.ry=dx*s+dz*c;
      t.altitude=p.y-hero.position.y;
      range=Math.max(range,Math.ceil(Math.hypot(dx,dz)/25)*25);
      t.distance=Math.round(p.distanceTo(hero.position));
      t.color=e.final?'#ffda85':e.boss?'#ffbf56':e.air?'#ef95ff':'#ff6855';
      point.copy(p);point.y+=e.final?2.2:e.boss?1:1.33;
      if(scan){
        ray.subVectors(point,camera.position);
        const d=ray.length();
        t.hidden=!!damage.trace(camera.position,ray.normalize(),d-.25);
      }
      point.y+=e.final?2.5:e.boss?3.75:e.air?1.7:1.18;
      t.anchor.copy(point).project(camera);
      alive.push(t);
    }
    const radius=compact?42:Math.min(79,Math.round(h*.092));
    const ally=captain.group.visible?captain.group.position:null;
    if(ally)range=Math.max(range,Math.ceil(ally.distanceTo(hero.position)/25)*25);
    const pad=Math.max(20,Math.min(62,w*.03));
    const cx=pad+radius,cy=pad+radius+(compact?48:65);
    ctx.save();
    ctx.translate(cx,cy);
    ctx.lineWidth=1;
    const spidey=getTheme?.()==='spiderman';
    ctx.beginPath();ctx.arc(0,0,radius,0,ta);
    ctx.fillStyle=spidey?'rgba(24,6,14,.72)':'rgba(3,16,26,.69)';ctx.fill();
    ctx.strokeStyle=spidey?'#ff6b7ab8':'#aee7fbac';ctx.stroke();
    ctx.fillStyle=spidey?'#ff6b7a1f':'#95dfff1c';
    ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,radius,-2.25,-.89);ctx.fill();
    ctx.strokeStyle=spidey?'#ff98a44a':'#a0d4f347';
    ctx.beginPath();ctx.arc(0,0,radius*.5,0,ta);ctx.stroke();
    ctx.beginPath();ctx.moveTo(-radius,0);ctx.lineTo(radius,0);
    ctx.moveTo(0,-radius);ctx.lineTo(0,radius);ctx.stroke();
    ctx.fillStyle=spidey?'#ffccd2':'#c7f9ff';
    ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(-4,4);ctx.lineTo(0,2);ctx.lineTo(4,4);ctx.fill();
    for (const t of alive) {
      const x=t.rx*(radius-6)/range,y=t.ry*(radius-6)/range;
      ctx.fillStyle=t.color;ctx.strokeStyle='#160f19';ctx.beginPath();
      if(t.e.air||t.e.final){
        const r=t.e.final?6:t.e.boss?5:3.7;
        ctx.moveTo(x,y-r);ctx.lineTo(x+r,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r,y);ctx.closePath();
      }else ctx.arc(x,y,2.8,0,ta);
      ctx.stroke();ctx.fill();
      if(t.e.webbed>0){
        ctx.strokeStyle='#ffffff';ctx.lineWidth=1.2;
        ctx.beginPath();ctx.arc(x,y,5.6,0,ta);ctx.stroke();ctx.lineWidth=1;
      }
    }
    ctx.font='bold 11px monospace';ctx.textAlign='center';
    if(ally) {
      const dx=ally.x-hero.position.x,dz=ally.z-hero.position.z;
      const k=(radius-6)/range;
      ctx.fillStyle='#71ffce';
      ctx.fillText('★',(dx*c-dz*s)*k,(dx*s+dz*c)*k+4);
    }
    ctx.fillStyle='#d0f6ff';ctx.shadowColor='#02090e';ctx.shadowBlur=3;
    ctx.fillText(range+' m',0,radius+14);
    ctx.restore();
    if(mode===1)return;
    if(lock?.hp>0) {
      point.copy(lockedPoint).project(camera);
      const x=(point.x+1)*w/2,y=(1-point.y)*h/2;
      const scale=h/(2*Math.tan(camera.fov*Math.PI/360)*camera.position.distanceTo(lockedPoint));
      const size=T.MathUtils.clamp(scale*(lock.boss?2.8:lock.air?1.45:1.12),22,h*.22);
      ctx.save();
      ctx.translate(x,y);
      ctx.shadowBlur=4;
      ctx.shadowColor='#062032';
      ctx.strokeStyle='#78ffed';
      ctx.lineWidth=2;
      ctx.beginPath();
      for(const sx of [-1,1]) for(const sy of [-1,1]) {
        ctx.moveTo(sx*size*.64,sy*size);
        ctx.lineTo(sx*size,sy*size);
        ctx.lineTo(sx*size,sy*size*.64);
      }
      ctx.stroke();
      ctx.restore();
    }

    const occupied=[{x:cx,y:cy,width:2*radius+8,height:2*radius+30}];
    if(ally) {
      point.copy(ally);point.y+=2.83;
      point.project(camera);
      const x=(1+point.x)*w/2,y=(1-point.y)*h/2;
      if(Math.abs(point.z)<1 && x>42 && x<w-42 && y>14 && y<h-14) {
        ctx.save();
        ctx.fillStyle='#021e25cc';ctx.fillRect(x-39,y-10,78,20);
        ctx.fillStyle='#8fffd8';ctx.font='bold 12px sans-serif';ctx.textAlign='center';
        ctx.fillText('★ 美国队长',x,y+4);
        ctx.restore();
        occupied.push({x,y,width:78,height:20});
      }
    }
    const clamp=T.MathUtils.clamp;
    const inside=(x,y,width)=>occupied.some(b=>Math.abs(x-b.x)<(b.width+width)/2+4&&Math.abs(y-b.y)<b.height/2+11);
    ctx.font='bold 11px monospace';ctx.textAlign='center';
    alive.sort((a,b)=>a.distance-b.distance);
    const arrows=[];
    for(const t of alive) {
      const {e,anchor:a,color}=t;
      const x=(a.x+1)*w/2,y=(1-a.y)*h/2;
      if(a.z>1||a.z< -1||x<12||x>w-12||y<22||y>h-10){
        // 镜头后方使用角色方位，避免投影翻转。
        let angle=a.z>1||a.z< -1 ? Math.atan2(t.ry,t.rx) : Math.atan2(y-h/2,x-w/2);
        if(!Number.isFinite(angle)) angle=Math.PI/2;
        const rx=w*.475,ry=h*.435;
        for(let k=0;k<50;k++){
          const b=angle+(k%2?-1:1)*Math.ceil(k/2)*.045;
          const ax=rx*Math.cos(b),ay=ry*Math.sin(b);
          if(arrows.some(o=>Math.hypot(ax-o.x,ay-o.y)<17))continue;
          arrows.push({x:ax,y:ay});
          ctx.save();ctx.translate(w/2+ax,h/2+ay);ctx.rotate(angle);
          ctx.fillStyle=color;ctx.lineWidth=2;ctx.strokeStyle='#0c101b';
          ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-5);ctx.lineTo(-2,0);ctx.lineTo(-5,5);ctx.closePath();
          ctx.stroke();ctx.fill();ctx.restore();break;
        }
        continue;
      }
      if(salvo.tracks(e)) continue;
      const focus=Math.hypot(x-w/2,y-h/2)<Math.min(w,h)*.155;
      const wide=e.boss||focus||e.hp<e.maxHp;
      const label=(e.webbed>0?'🕸 ':'')+(e.final?'灭霸 ':e.boss?'巨兽 ':e.air?'◇ ':'')+t.distance+'m'+(wide?'  '+e.hp+'/'+e.maxHp:'');
      const width=Math.max(42,Math.ceil(ctx.measureText(label).width)+12);
      const bx=clamp(x,width/2+4,w-width/2-4);
      let by=clamp(y-13,23,h-28);
      for(let k=0;k<30 && inside(bx,by,width);k++){
        by=y-13-(k+1)*24;
        if(by<22)by=clamp(y+24*(k+1),22,h-20);
      }
      occupied.push({x:bx,y:by,width,height:21});
      ctx.save();
      ctx.globalAlpha=t.hidden?.65:1;
      ctx.strokeStyle=color;
      if(t.hidden)ctx.setLineDash([3,3]);
      ctx.beginPath();ctx.moveTo(x,y+2);ctx.lineTo(bx,by+8);ctx.stroke();
      ctx.fillStyle='rgba(7,13,22,.82)';
      ctx.fillRect(bx-width/2,by-11,width,21);
      if(t.hidden)ctx.strokeRect(bx-width/2,by-11,width,21);
      ctx.fillStyle='#f1f7fc';ctx.fillText(label,bx,by+1);
      ctx.fillStyle='#453a40';ctx.fillRect(bx-width/2+3,by+4,width-6,3);
      ctx.fillStyle=color;ctx.fillRect(bx-width/2+3,by+4,(width-6)*e.hp/e.maxHp,3);
      ctx.restore();
    }
    // 蜘蛛侠楼沿 Point Launch 极简瞄准定位点
    const pl = spidey ? getPointLaunch?.() : null;
    if (pl) {
      point.copy(pl.point).project(camera);
      if (Math.abs(point.z) < 1) {
        const px = (1 + point.x) * w / 2, py = (1 - point.y) * h / 2;
        if (px > 32 && px < w - 32 && py > 32 && py < h - 32) {
          const locked = Math.hypot(px - w / 2, py - h / 2) < Math.min(w, h) * 0.2;
          const r = locked ? 15 + 2 * Math.sin(time * 12) : 11;
          ctx.save();
          ctx.translate(px, py);
          ctx.strokeStyle = locked ? '#ffffff' : 'rgba(255,255,255,0.68)';
          ctx.lineWidth = locked ? 2.4 : 1.6;
          ctx.beginPath(); ctx.arc(0, 0, r, 0, ta); ctx.stroke();
          ctx.fillStyle = locked ? '#ff5c6d' : 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(0, 0, locked ? 4.2 : 2.8, 0, ta); ctx.fill();
          ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center';
          ctx.fillStyle = '#fff'; ctx.fillText(locked ? 'F 弹射' : 'F', 0, r + 14);
          ctx.restore();
        }
      }
    }
  }
  return {draw,cycle(){mode=(mode+1)%3;lastScan=-1},reset(){lastScan=-1}};
}
