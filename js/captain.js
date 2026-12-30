// Avengers - Endgame by Veysel Gök, CC BY 4.0. See README.md for source and rig changes.
function createCaptain({T,scene,hero,reflection,damage,curb,floorBelow,move,blocked,hit,flash,spark,audio,glowMap}) {
  const v=(...args)=>new T.Vector3(...args);
  const group=new T.Group();
  const shadow=new T.Mesh(new T.PlaneGeometry(2.35,1.9),new T.MeshBasicMaterial({
    color:0x051121,map:glowMap,transparent:true,depthWrite:false
  }));
  shadow.rotation.x=-Math.PI/2;
  group.visible=shadow.visible=false;
  // 锤子飞行时复用同一条闪电折线，沿运动方向拖曳。
  const arcPoints=new T.BufferAttribute(new Float32Array(10*3),3);
  const arc=new T.Line(new T.BufferGeometry().setAttribute('position',arcPoints),
    new T.LineBasicMaterial({color:0xacf3ff,toneMapped:false,transparent:true,depthWrite:false}));
  arc.frustumCulled=false;
  arc.visible=false;
  scene.add(group,shadow,arc);
  let weapons,torso,loading=false,retry=0,clock=0,next=0,wait=0,windup=0,flight=null;
  let side=1,stuck=0,hop=0,recover=0;
  const windupTime=.44;
  function preload() {
    if(weapons || loading)return;
    loading=true;
    new T.GLTFLoader().loadAsync('./assets/captain.glb').then(({scene:root})=>{
      root.traverse(o=>{
        if(!o.isMesh)return;
        o.layers.set(1);
        o.castShadow=o.receiveShadow=true;
        o.material.envMap=reflection;
        o.material.envMapIntensity=.84;
        if(o.isSkinnedMesh){
          o.frustumCulled=false;
          if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
          o.boundingSphere=o.geometry.boundingSphere.clone();
        }
      });
      torso=root.getObjectByName('UpperBody');
      weapons=['Shield','Hammer'].map((name,i)=>{
        const object=root.getObjectByName(name);
        return {object,arm:object.parent,offset:object.position.clone(),rest:object.quaternion.clone(),
          color:i?0x68caff:0xff6347,amount:i?75:45};
      });
      group.add(root);
    }).catch(err=>{
      console.warn('美国队长模型加载失败',err);
      retry=6;
    }).finally(()=>{loading=false});
  }
  function equip(w) {
    arc.visible=false;
    w.arm.add(w.object);
    w.object.position.copy(w.offset);
    w.object.quaternion.copy(w.rest);
    flight=null;
  }
  function reset() {
    if(flight)equip(flight.weapon);
    group.visible=shadow.visible=false;
    clock=next=windup=stuck=hop=recover=0;
    side=1;
    wait=.65;
  }
  function flank(boss,destination) {
    const d=boss.g.position.clone().sub(hero.position);
    return destination(Math.atan2(d.x,d.z)+side*.68,6);
  }
  function join(boss,destination) {
    group.position.copy(flank(boss,destination));
    group.visible=true;
    flash(group.position.clone().add(v(0,1)),0x70deff,4,.45);
    stuck=0;
  }
  // 在玩家侧前方换位。远距离或被建筑隔开时只在两件武器都归位后重新集结。
  function follow(dt,boss,destination) {
    const p=group.position, target=boss.g.position;
    const angle=Math.atan2(target.x-p.x,target.z-p.z);
    const delta=angle-group.rotation.y;
    group.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-dt*12));
    const center=target.clone().add(v(0,2.2));
    const eye=p.clone().add(v(0,1.8)), ray=center.sub(eye), length=ray.length();
    const hidden=damage.trace(eye,ray.normalize(),length);
    stuck=hidden?stuck+dt:0;
    if(!flight && !windup && (stuck>1.4 || Math.hypot(p.x-hero.position.x,p.z-hero.position.z)>36)) {
      side*=-1;
      join(boss,destination);
    }
    const offset=target.clone().sub(hero.position).setY(0).normalize();
    const goal=hero.position.clone().addScaledVector(offset,4)
      .addScaledVector(v(offset.z,0,-offset.x),side*3.8);
    const step=goal.sub(p).setY(0);
    if(!windup && step.lengthSq()>3) {
      move(p,step.clampLength(0,dt*12),.58);
      hop+=dt*10;
    } else hop=0;
    const floor=Math.max(curb(p),floorBelow(p));
    const height=floor;
    const to=p.clone();
    to.y+=T.MathUtils.clamp(height-p.y,-18*dt,18*dt);
    if(!blocked(to,.48))p.y=to.y;
    shadow.position.set(p.x,floor+.022,p.z);
    shadow.material.opacity=.76*Math.max(0,1-(p.y-floor)/6);
    shadow.visible=shadow.material.opacity>0;
    if(p.y-floor>1 && Math.floor(clock*22)!==Math.floor((clock-dt)*22))
      spark(p,v(Math.random()-.5,-3,Math.random()-.5),.25,.055,0x76dfff);
  }
  function pose(dt,throwing) {
    const progress=1-windup/windupTime;
    const draw=throwing?Math.sin(progress*Math.PI):0;
    const swing=throwing?T.MathUtils.smoothstep(progress,.42,1):recover;
    const i=throwing?next:1-next;
    const force=swing-.45*draw;
    torso.rotation.y=(i?1:-1)*(.38*draw-.3*swing)+.05*Math.sin(clock*3);
    torso.rotation.x=.06*swing+.035*Math.sin(hop);
    weapons[0].arm.rotation.set(-.22*(i?0:force),i?0:.84*force,0);
    weapons[1].arm.rotation.set(i?1.82*force:0,i?-.17*force:0,0);
    recover=Math.max(0,recover-2.8*dt);
  }
  function launch() {
    const weapon=weapons[next], object=weapon.object;
    // 保持脱手瞬间的世界变换，返程实时读取运动中的手部插槽。
    scene.attach(object);
    flight={weapon,hammer:next===1,age:0,returning:false,initial:object.quaternion.clone(),
      from:object.position.clone(),spin:0};
    audio.play(next?'hammerThrow':'shieldThrow',object.position.distanceTo(hero.position));
    next=1-next;
    recover=1;
  }
  function advance(dt,boss) {
    const f=flight,w=f.weapon,o=w.object,p=o.position;
    f.age+=dt;
    const target=boss.g.position.clone().add(v(0,2.2));
    if(boss.hp<=0 || f.age>1.65 || target.distanceTo(f.from)>52)f.returning=true;
    const hand=w.arm.localToWorld(w.offset.clone());
    const end=f.returning?hand:target;
    const delta=end.clone().sub(p), distance=delta.length();
    const step=dt*(f.returning?52:f.hammer?37:32);
    if(f.returning && distance<=step+.1) {
      equip(w);
      flash(hand,w.color,1.5,.18);
      audio.play('catchWeapon',hand.distanceTo(hero.position));
      wait=1.22;
      return;
    }
    const dir=delta.normalize();
    // 盾牌横向旋飞，锤子越过头顶后向下砸落。越接近目标，侧向偏移越小。
    if(!f.returning) {
      const bend=Math.min(1,distance/7)*Math.max(0,1-f.age*3.2);
      if(f.hammer)dir.y+=bend*.7;
      else dir.addScaledVector(v(dir.z,0,-dir.x),bend*.72);
      dir.normalize();
    }
    const length=Math.min(distance,step);
    const wall=!f.returning && damage.trace(p,dir,length);
    if(wall)p.copy(wall.p);
    else p.addScaledVector(dir,length);
    f.spin+=dt*(f.hammer?17:30);
    const rotation=new T.Quaternion().setFromEuler(f.hammer?
      new T.Euler(f.spin,Math.atan2(dir.x,dir.z),0,'YXZ'):new T.Euler(.22,f.spin,.2,'ZXY'));
    o.quaternion.copy(f.initial).slerp(rotation,Math.min(1,f.age*7));
    if(f.returning && distance<3) {
      const rest=w.arm.getWorldQuaternion(new T.Quaternion()).multiply(w.rest);
      o.quaternion.slerp(rest,1-distance/3);
    }
    const sparkDir=dir.clone().multiplyScalar(-6);
    spark(p,sparkDir,.16,.074,w.color);
    if(f.hammer) {
      arc.visible=true;
      const tail=Math.min(2.6,f.age*30);
      for(let j=0;j<arcPoints.count;j++) {
        const t=j/(arcPoints.count-1), drift=Math.sin(t*Math.PI)*.52;
        arcPoints.setXYZ(j,p.x-dir.x*t*tail+drift*(Math.random()-.5),
          p.y-dir.y*t*tail+drift*(Math.random()-.5),p.z-dir.z*t*tail+drift*(Math.random()-.5));
      }
      arcPoints.needsUpdate=true;
      sparkDir.x+=Math.random()*5-2.5;
      sparkDir.y+=Math.random()*5-2.5;
      spark(p,sparkDir,.18,.05,0xdcffff);
    }
    if(!f.returning && (wall || p.distanceTo(target)<1.15)) {
      f.returning=true;
      flash(p,w.color,f.hammer?5:3,.27);
      audio.play(f.hammer?'slam':'catchWeapon',p.distanceTo(hero.position));
      if(!wall)hit(boss,w.amount,dir,true);
    }
  }
  function update(dt,boss,destination) {
    if(!weapons) {
      if(boss.hp>0 && !loading && (retry-=dt)<=0)preload();
      return;
    }
    if(!group.visible) {
      if(boss.hp<=0)return;
      join(boss,destination);
      group.rotation.y=Math.atan2(boss.g.position.x-group.position.x,boss.g.position.z-group.position.z);
    }
    clock+=dt;
    if(boss.hp>0)follow(dt,boss,destination);
    else windup=0;
    if(!flight && !windup && boss.hp>0 && (wait-=dt)<=0)windup=windupTime;
    const throwing=windup>0;
    windup=Math.max(0,windup-dt);
    pose(dt,throwing);
    if(throwing && !windup)launch();
    if(flight)advance(dt,boss);
  }
  function status() {
    if(!group.visible)return retry>0?'模型载入失败 · 重试中':'正在集结';
    if(flight)return (flight.hammer?'雷神之锤':'盾牌')+(flight.returning?'召回':'出击');
    return windup?(next?'雷神之锤蓄力':'盾牌蓄力'):'协同作战';
  }
  reset();
  return {group,preload,update,reset,status};
}
