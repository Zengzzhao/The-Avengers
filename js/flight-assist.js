// 同一事件决定字幕和语音片段。受击、接管等优先于普通敌情报告。
function createFlightAssist({T,hero,camera,enemies,shots,damage,blocked,targetOf,audio,helmetVoice,$}) {
  const silence=helmetVoice.stop;
  const caption=$('jarvis'), pilot=$('pilotStatus');
  const point=new T.Vector3(), ray=new T.Vector3(), probe=new T.Vector3();
  const seen=new Set(), contacts=[];
  const {clamp,damp}=T.MathUtils;
  let active=false, target=null, lineTime=0, scan=0, alertWait=0, reportWait=0;
  let headingTimer=0, orbit=1, clearWait=0, cruise=0;
  let covered=false, blindTime=0, previousTarget=null, avoidTime=0;
  const command={motion:new T.Vector3(),yaw:0,pitch:0,rise:0};
  const relative=new T.Vector3(), separation=new T.Vector3(), dodge=new T.Vector3();
  let evade=0, recover=0, retry=0, beast=null;
  const beastAxis=new T.Vector3();
  let entries=0, warnedLow=false;
  function say(line,style='normal',...keys) {
    if(style==='report' && (lineTime>0 || helmetVoice.busy)) return false;
    caption.hidden=false;
    $('jarvisLine').textContent=line;
    lineTime=clamp(line.length*.215,2.25,5);
    if(!audio.muted) {
      if(style!=='report' && line!==helmetVoice.welcome) audio.play(style==='alert'?'suitAlert':'jarvis');
      helmetVoice.speak(line,style,keys);
    }
    return true;
  }
  function view(first) {
    seen.clear();
    scan=0;
    reportWait=alertWait=0;
    if(first) {
      if(entries===0) say(helmetVoice.welcome);
      else say(active?'先生，战甲仍由我控制。':'欢迎回来，先生。','normal',active?'running':'back');
      entries++;
    } else {silence();lineTime=0;caption.hidden=true;}
  }
  function setPilot(on,announce=true) {
    active=on;
    beast=on ? enemies.find(e=>e.boss) : null;
    target=null;
    headingTimer=clearWait=evade=recover=retry=blindTime=avoidTime=0;
    previousTarget=null;
    covered=false;
    pilotMode('接管中');
    command.motion.setScalar(0);
    command.rise=0;
    cruise=clamp(hero.position.y,7,198);
    pilot.hidden=!active;
    if(announce) say(on?'交给我吧，先生。自动驾驶已开启。':'战甲交还给您，先生。','normal',on?'pilot':'release');
  }
  function damageAlert(hp,side) {
    const low=hp<=28;
    if(alertWait>0 && (!low || warnedLow)) return;
    warnedLow=low;
    alertWait=low?6:4.5;
    const from=side>.2?'左侧':side<-.2?'右侧':'装甲';
    const direction=side>.2?'left':side<-.2?'right':'hit';
    if(low) say('先生，装甲只剩百分之'+hp+'。建议撤离。','alert','low-'+hp);
    else say(from+'受到攻击。'+(active?'我来规避。':'请注意，先生。'),'alert',(active?'auto-':'')+direction);
  }
  function update(dt,first) {
    lineTime=Math.max(0,lineTime-dt);
    if(!caption.hidden && !lineTime && !helmetVoice.busy) caption.hidden=true;
    alertWait-=dt;
    reportWait-=dt;
    if(!first || (scan-=dt)>0 || reportWait>0 || lineTime>0 || helmetVoice.busy) return;
    scan=.32;
    // 只报告新出现、在视野内且视线无遮挡的敌人。
    contacts.length=0;
    let nearest=Infinity;
    for (const e of enemies) {
      if(e.hp<=0 || seen.has(e)) continue;
      point.copy(targetOf(e));
      ray.subVectors(point,camera.position);
      const distance=ray.length();
      if(distance>105) continue;
      point.project(camera);
      if(Math.abs(point.x)>1 || Math.abs(point.y)>1 || Math.abs(point.z)>1) continue;
      if(damage.trace(camera.position,ray.normalize(),distance-.2)) continue;
      contacts.push(e);
      nearest=Math.min(nearest,distance);
    }
    if(!contacts.length) return;
    const range=Math.max(1,Math.round(nearest));
    let reported;
    if(contacts.some(e=>e.boss)) reported=say('先生，发现利维坦。小心它的冲锋。','report','boss');
    else if(contacts.some(e=>e.final)) reported=say('先生，发现灭霸。请留意无限宝石。','report','titan');
    else {
      const count=contacts.length;
      const label=count===1?'先生，前方发现一个目标。':'发现'+count+'个敌方目标。';
      const cue=count===1?'one':count<=8?'contact-'+count:'few';
      reported=say(label+(count===1?'距离':'最近距离')+range+'米。','report',cue,'range-'+range);
    }
    if(reported) {
      for(const e of contacts) seen.add(e);
      reportWait=5;
    }
  }
  function pilotMode(label) {
    const mode=$('pilotMode');
    if(mode.textContent!==label) mode.textContent=label;
  }
  // 在相对运动中求来弹最近接近时刻，忽略远离战甲或本来就会飞偏的弹丸。
  function dodgeThreat(dt,zone,yaw) {
    evade-=dt;
    recover-=dt;
    if(evade<=0 && recover<=0) {
      let soonest=.67, threat=null;
      for(const s of shots) {
        if(s.kind!=='enemy' || s.life<=0) continue;
        relative.copy(s.v).sub(command.motion);
        relative.y-=command.rise;
        separation.subVectors(point,s.o.position);
        const t=separation.dot(relative)/Math.max(.01,relative.lengthSq());
        if(t<=0 || t>soonest || t>s.life || separation.addScaledVector(relative,-t).lengthSq()>4) continue;
        threat=s;
        soonest=t;
      }
      const inZone=zone && point.distanceTo(zone.p)<zone.radius+1.5;
      // 巨兽头部和翼尖都有碰撞。从冲锋轴侧向脱离，同时错开机翼高度。
      let ram=false;
      if(beast?.hp>0) {
        beastAxis.set(0,0,1).applyQuaternion(beast.g.quaternion);
        separation.subVectors(point,beast.g.position);
        const along=separation.dot(beastAxis);
        ram=separation.lengthSq()<81 || (along>0 && along<23 &&
          separation.addScaledVector(beastAxis,-along).lengthSq()<92);
      }
      if(!threat && !inZone && !ram) return false;
      if(inZone) dodge.subVectors(point,zone.p).setY(0);
      else if(ram) dodge.set(-beastAxis.z,0,beastAxis.x).multiplyScalar(orbit);
      else dodge.set(-threat.v.z,0,threat.v.x).multiplyScalar(orbit);
      if(dodge.lengthSq()<.01) dodge.set(Math.cos(yaw),0,-Math.sin(yaw));
      dodge.normalize();
      // 优先侧闪，两侧都被堵住时改为拉升。最终位移仍走角色碰撞检测。
      for(let side=0;side<2;side++) {
        probe.copy(hero.position).addScaledVector(dodge,5);
        if(!blocked(probe,.55) && !damage.trace(point,dodge,5)) break;
        if(side===0) dodge.negate();
        else dodge.set(0,1,0);
      }
      if(ram && !inZone && !dodge.y) dodge.y=point.y>beast.g.position.y || point.y<12 ? .84 : -.84;
      evade=inZone ? .49 : ram ? .46 : .32;
      recover=evade+.08;
    }
    if(evade<=0) return false;
    command.motion.copy(dodge).setY(0).multiplyScalar(21);
    command.rise=dodge.y*18;
    return true;
  }
  function weapon(dt,lock,handCd,beamCd,missileCd) {
    retry-=dt;
    if(!target || target.hp<=0 || retry>0) return;
    point.copy(hero.position); point.y+=1.65;
    ray.subVectors(targetOf(target),point);
    const distance=ray.length();
    if(damage.trace(point,ray.normalize(),distance-.15)) return;
    const alignment=ray.dot(camera.getWorldDirection(probe));
    if(!target.boss && evade<=0 && distance<=3 && alignment>.65) return 'punch';
    if(alignment<.9) return;
    if(missileCd<=0 && (distance>=34 || target.boss && distance>10)) {
      retry=.4;
      return 'missile';
    }
    if(!lock || lock.hp<=0) return;
    if(beamCd<=0 && distance<79 && (distance>=16 || target.boss || target.final)) return 'beam';
    if(handCd<=.035 && distance<96) return 'palm';
  }
  // 以敌人为中心保持交战间距。被楼宇遮挡时优先找可见目标，再尝试爬升越障。
  function steer(dt,yaw,pitch,support,zone) {
    const p=hero.position, velocity=command.motion;
    point.copy(p); point.y+=1.65;
    avoidTime-=dt;
    if(covered && (blindTime+=dt)>3) {
      previousTarget=target;
      avoidTime=4;
      headingTimer=blindTime=0;
    }
    if ((headingTimer-=dt)<=0 || !target || target.hp<=0) {
      let best=Infinity, next=null, hidden=false;
      headingTimer=.3;
      for(const e of enemies) {
        if(e.hp<=0) continue;
        ray.subVectors(targetOf(e),point);
        const d=ray.length();
        const behind=!!damage.trace(point,ray.normalize(),d-.2);
        const skip=behind && e===previousTarget && avoidTime>0;
        const cost=d+(behind?170:0)+(skip?150:0)-(e===target?7:0);
        if(cost<best) { best=cost; next=e; hidden=behind; }
      }
      if(!hidden || target!==next) blindTime=0;
      target=next;
      covered=hidden;
    }
    if(!target) {
      command.yaw=yaw;
      command.pitch=pitch;
      command.motion.setScalar(0);
      command.rise=clamp(cruise-p.y,0,7);
      pilotMode(dodgeThreat(dt,zone,yaw)?'紧急规避':'警戒悬停');
      return command;
    }
    const goal=targetOf(target);
    const dx=goal.x-p.x,dz=goal.z-p.z,d=Math.hypot(dx,dz);
    // 优先修正实际准星的屏幕误差，消除肩后偏移及环绕平移的影响。
    const aim=ray.subVectors(goal,camera.position);
    const turn=Math.atan2(-aim.x,-aim.z)-yaw;
    const delta=Math.atan2(Math.sin(turn),Math.cos(turn));
    const turnLimit=target.boss ? 5.2 : 3.2;
    command.yaw=yaw+clamp(delta*(1-Math.exp(-12*dt)),-turnLimit*dt,turnLimit*dt);
    const angle=Math.atan2(aim.y,Math.max(1,Math.hypot(aim.x,aim.z)));
    command.pitch=damp(pitch,clamp(angle,-1,1),9,dt);
    if(dodgeThreat(dt,zone,yaw)) {
      pilotMode('紧急规避');
      return command;
    }
    const melee=point.distanceToSquared(goal)<12 && !target.air;
    const desired=melee?1.85:covered?4:target.boss?32:13;
    const forward=clamp((d-desired)*1.3,target.boss?-19:-7,19);
    const vx=dx/Math.max(d,.01),vz=dz/Math.max(d,.01);
    const strafe=!melee && d<desired+6 ? 3.8*orbit : 0;
    ray.set(vx*forward-vz*strafe,0,vz*forward+vx*strafe);
    const length=ray.length();
    if(length>.01) {
      ray.divideScalar(length);
      const range=1.2+.31*length;
      probe.copy(p).addScaledVector(ray,range);
      if(blocked(probe,.55) || damage.trace(point,ray,range)) {
        // 前方有建筑，沿可通行的侧面飞行，同时抬高到障碍上方。
        if(clearWait<=0) orbit*=-1;
        clearWait=.72;
        const x=ray.x,z=ray.z;
        ray.set(-z*orbit,0,x*orbit);
        for(let i=0;i<2;i++) {
          probe.copy(p).addScaledVector(ray,3.3);
          if(!blocked(probe,.55) && !damage.trace(point,ray,3.3)) {
            ray.multiplyScalar(8);
            break;
          }
          if(i===0) {orbit*=-1;ray.negate();}
          else ray.setScalar(0);
        }
      } else ray.multiplyScalar(length);
    }
    clearWait-=dt;
    velocity.lerp(ray,1-Math.exp(-6*dt));
    // 战车会跟随玩家高度，避免双方追着对方无限爬升。
    const altitude=melee ? Math.max(support+.16,goal.y-1.6) : clamp(Math.max(support+4,target.air ? cruise : goal.y+4),0,198);
    command.rise=damp(command.rise,clearWait>0?11:clamp((altitude-p.y)*2,-9,11),7,dt);
    const mode=clearWait>0?'越障':covered?'寻找射界':d>desired+6?'接近目标':'环绕追踪';
    pilotMode(melee?'近身格斗':mode);
    return command;
  }
  return {update,steer,weapon,view,setPilot,damageAlert,silence,
    reset(){entries=0;warnedLow=false;setPilot(false,false);view(false);},
    get active(){return active;}};
}
