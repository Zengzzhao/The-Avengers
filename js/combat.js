// 头部预判追击，短暂蓄力后锁定冲锋方向。各节沿头部留下的世界坐标轨迹前进。
function createEnemyFlight({T,enemies,hero,beast,curb,move,blocked,targetOf,chest,shoot,flash,audio,damage,hurtPlayer}) {
  const boss=enemies.find(e=>e.boss);
  const direction=new T.Vector3(),next=new T.Vector3(),inverse=new T.Quaternion();
  const velocity=new T.Vector3(),previous=hero.position.clone(),motion=new T.Vector3();
  const trail=[], wing=new T.Vector3(), nose=new T.Vector3();
  let fireWait=0, yaw=0, pitch=0, rush=0, cooldown=0, contact=0, windup=0;
  function collide(p,radius,player) {
    damage.ram(p,radius);
    if(contact<=0 && player.distanceToSquared(p)<(radius+.85)**2) {
      contact=1.65;
      hurtPlayer(rush>0?24:14,player.clone().sub(p).normalize());
      flash(player,0xff8943,6,.3);
    }
  }
  function flyBeast(time,dt) {
    const g=beast.g, player=chest(), rage=boss.hp<=boss.maxHp*.5;
    const dist=g.position.distanceTo(player);
    contact-=dt;
    cooldown-=dt;
    if(cooldown<=0 && dist<90 && dist>12) {
      windup=.7;
      cooldown=rage?4.4:6.5;
      flash(g.position,0xff5828,17,windup);
      audio.play('plasma',dist);
    }
    if(rush<=0) {
      const aim=player.clone().addScaledVector(velocity,Math.min(.72,dist/50));
      aim.y=Math.max(3.4,aim.y+(windup>0?0:1.3));
      aim.sub(g.position);
      const limit=dt*(rage?3.3:2.65);
      const delta=Math.atan2(aim.x,aim.z)-yaw;
      yaw+=T.MathUtils.clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-limit,limit);
      const tilt=Math.atan2(aim.y,Math.hypot(aim.x,aim.z));
      pitch+=T.MathUtils.clamp(tilt-pitch,-limit,limit);
      if(windup>0 && (windup-=dt)<=0)rush=Math.min(1.55,dist/52+.4);
    }
    const speed=windup>0?8:rush>0?(rage?64:53):Math.min(rage?35:26,12+dist*.46);
    g.rotation.set(-pitch,yaw,.085*Math.sin(time*2),'YXZ');
    direction.set(0,0,1).applyQuaternion(g.quaternion);
    g.position.addScaledVector(direction,speed*dt);
    g.position.y=T.MathUtils.clamp(g.position.y,3.4,209);
    nose.copy(g.position).addScaledVector(direction,2.65);
    if(dt) {
      collide(nose,3.2,player);
      collide(g.position,3.45,player);
    }
    rush-=dt;
    // 每隔约一米记录一个折点，俯冲时按真实弧长插值，低帧率下也保持节距。
    if(g.position.distanceToSquared(trail[0])>=1) {
      const sample=trail.length>=36?trail.pop():new T.Vector3();
      trail.unshift(sample.copy(g.position));
    }
    inverse.copy(g.quaternion).invert();
    next.copy(g.position);
    let offset=0, cursor=0, a=g.position, b=trail[0], length=a.distanceTo(b);
    for(const [i,joint] of beast.joints.entries()) {
      offset+=2.65*(1-.037*i);
      while(offset>length && cursor+1<trail.length) {
        offset-=length;
        a=b; b=trail[++cursor]; length=a.distanceTo(b);
      }
      joint.position.lerpVectors(a,b,offset/Math.max(.001,length));
      joint.position.y+=Math.sin(time*3-i*.45)*.37;
      direction.subVectors(next,joint.position).normalize();
      next.copy(joint.position);
      joint.rotation.set(-Math.asin(direction.y),Math.atan2(direction.x,direction.z),
        .21*Math.sin(time*2-i*.47),'YXZ');
      if(dt) {
        collide(next,2.55*joint.scale.x,player);
        if(i<3)for(const side of [-1,1]) {
          wing.set(side*(7.1-i*.54),.42,-2.6).multiplyScalar(joint.scale.x)
            .applyQuaternion(joint.quaternion).add(next);
          collide(wing,1,player);
        }
      }
      joint.position.sub(g.position).applyQuaternion(inverse);
      joint.quaternion.premultiply(inverse);
    }
  }
  function volley(e,dist) {
    const rage=e.boss && e.hp<=e.maxHp*.5;
    const count=e.boss?(rage?5:3):e.air?2:1;
    const speed=e.boss?(rage?49:42):e.air?30:25;
    const origin=targetOf(e);
    const aim=chest().addScaledVector(velocity,Math.min(.7,dist/speed)*(e.boss ? .75 : .48));
    const side=new T.Vector3(aim.z-origin.z,0,origin.x-aim.x).normalize();
    for(let i=0;i<count;i++){
      const spread=i-(count-1)/2;
      const p=origin.clone().addScaledVector(side,spread*(e.boss?1.15:.34));
      const v=aim.clone().addScaledVector(side,spread*1.65).sub(p).normalize().multiplyScalar(speed);
      shoot('enemy',p,v,e);
    }
    flash(origin,0xd489ff,e.boss?9:2.6,.19);
    audio.play('plasma',dist);
    e.t=e.boss?(rage?1.4:2.05):(e.air?2.15:2.48)+Math.random()*.69;
    e.warning=false;
  }
  function update(dt,time) {
    motion.subVectors(hero.position,previous).multiplyScalar(1/dt).clampLength(0,36);
    velocity.lerp(motion,1-Math.exp(-dt*5));
    previous.copy(hero.position);
    fireWait-=dt;
    const inside=damage.structure.approach(hero.position,false)
    for(const e of enemies) {
      if(e.final || e.hp<=0)continue;
      if(e.boss)flyBeast(time,dt);
      const p=e.g.position,d=hero.position.clone().sub(p),dist=d.length();
      if(!e.boss && dist>110)continue;
      if(!e.boss){
        const webSlow=e.webbed>0?.28:1;
        if(e.webbed>0)e.webbed=Math.max(0,e.webbed-dt);
        const horizontal=Math.hypot(d.x,d.z);
        const angle=Math.atan2(d.x,d.z);
        e.g.rotation.y=angle;
        const side=Math.sin(time*(e.air?1.55:1.04)+e.phase);
        const approach=horizontal>(e.air?18:11)?1:horizontal<5?-.5:0;
        const lateral=side*(e.air ? .86 : .46);
        const step=new T.Vector3(Math.sin(angle)*approach+Math.cos(angle)*lateral,0,
          Math.cos(angle)*approach-Math.sin(angle)*lateral).multiplyScalar(dt*(e.air?7.8:4.1)*webSlow);
        if(!e.air && inside && inside.levels.length){
          const o=inside.o, w=o.walls[0]
          const side=p.z>o.z?1:-1
          const edge=o.z+side*w.depth/2
          if(Math.abs(hero.position.z-o.z)<w.depth/2 && Math.abs(hero.position.x-o.x)<w.width/2){
            // Soldiers approach the nearest lobby entrance before closing
            // on the player. Use a staging point to avoid clipping corners.
            const outside=(p.z-edge)*side
            const dx=Math.abs(p.x-o.x)
            if(outside> -1.4 || dx>w.width/2){
              const around=dx>w.width/2 && outside<1.8
              next.set(around?o.x+Math.sign(p.x-o.x)*(w.width/2+1.6):o.x,p.y,
                edge+side*(around?2.6:dx>1?1.8:-2.4))
            }else next.set(hero.position.x,p.y,hero.position.z)
            step.subVectors(next,p).clampLength(0,dt*4.1*webSlow)
            if(horizontal<2.2)step.setScalar(0)
            if(step.lengthSq())e.g.rotation.y=Math.atan2(step.x,step.z)
          }
        }
        move(p,step,e.air?1.5:.49);
        if(e.air){
          const y=hero.position.y+6+2*Math.sin(time*1.6+e.phase);
          next.copy(p);
          next.y+=T.MathUtils.clamp(y-p.y,-7*dt,7*dt);
          if(!blocked(next,1.45))p.y=next.y;
          e.g.rotation.z=-.28*side;
        } else {
          const stride=Math.min(1,step.length()/dt*.32)*Math.sin(time*10+e.phase);
          e.legs[0].rotation.x=stride*.55;
          e.legs[1].rotation.x=-stride*.55;
          const floor=Math.max(curb(p),damage.structure.floor(p))
          p.y=Math.max(floor+Math.abs(stride)*.053,p.y-dt*12);
        }
      }
      e.t-=dt*(e.webbed>0?.4:1);
      if(e.boss && e.webbed>0)e.webbed=Math.max(0,e.webbed-dt);
      if(dist>(e.boss?136:e.air?64:49))continue;
      if(!e.warning && e.t<.38) {
        e.warning=true;
        e.t=.38;
        flash(targetOf(e),0xb652ff,e.boss?11:2.25,.36);
      }
      // 错开普通单位齐射，给玩家留下闪避窗口。
      if(e.t<=0 && (e.boss||fireWait<=0)) {
        volley(e,dist);
        if(!e.boss)fireWait=.21;
      }
    }
  }
  function reset() {
    yaw=rush=windup=contact=fireWait=0;
    pitch=-.26;
    cooldown=1;
    beast.g.position.set(0,22,-59);
    trail.length=0;
    for(let i=0;i<36;i++)trail.push(new T.Vector3(0,22+.26*i,-59-i));
    previous.copy(hero.position);
    velocity.setScalar(0);
    for(const e of enemies) {
      e.warning=false;
      e.t=e.boss?1.8:.85+Math.random()*2.6;
    }
    flyBeast(0,0);
  }
  return {update,reset};
}
