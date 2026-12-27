// 第一和第三人称共享装备状态。右手武器互斥，左手护盾单独装配。
function createNanoWeapons({T,scene,camera,arms,ironView,models,audio,glow,fire,slash}) {
  const {smoothstep:S,lerp,damp}=T.MathUtils;
  const {sin,PI}=Math;
  const {root,muzzle}=models;
  const tips=['','左键连斩 · Q 重斩','左键蓄能发射','中键格挡 · 左键攻击'];
  const names=['装甲拳击','纳米利刃','重型能量炮','纳米护盾'];
  const trail=createBladeTrail(T,scene);
  const beam=createNanoBeam(T,scene,glow);
  const point=new T.Vector3(), axis=new T.Vector3(), target=new T.Vector3();
  const orient=new T.Quaternion(), local=new T.Quaternion(), angles=new T.Euler();
  const down=new T.Vector3(0,-1,0);
  const bind=arms.map(({elbow,wrist,palm})=>[elbow,wrist||palm].map(
    bone=>new T.Quaternion().setFromUnitVectors(bone.position.clone().normalize(),down)));
  let selected=0,kind=0,deploy=0,pending=false,action=0,contact=false;
  let cooldown=0,block=0,brace=0,charge=0,kick=0,cut=0,wind=0,rest=0;
  const gauntlet=ironView.gauntlets.hands[0];
  const transforms=[arms[0].wrist,gauntlet.knuckles].filter(Boolean).map(wrist=>{
    const unfold=wrist===arms[0].wrist ? models.gauntlet(wrist) : null;
    wrist.getObjectByName('RightWristPlates')?.traverse(o=>o.layers.set(1));
    const fingers=wrist.children.filter(o=>o.isBone);
    return t=>{
      unfold?.(t);
      for(let i=0;i<fingers.length;i++){
        const fold=S(t,.09+i*.036,.58+i*.044);
        fingers[i].scale.set(1-.35*fold,1-.77*fold,1-.43*fold);
      }
    };
  });
  const repairTime=6;
  let durability=100,repair=0,guardHeld=false,latch=false,open=0,regen=0;
  let combo=0,gap=0,heavy=false,queuedHeavy=false,air=false,phase=0;
  const reference=new T.Quaternion(), gripPoint=new T.Vector3();
  function cancel() {
    pending=contact=guardHeld=queuedHeavy=heavy=false;
    combo=gap=phase=0;
    action=charge=kick=cut=wind=rest=brace=0;
    trail.clear();
    beam.clear();
  }
  function reset(full=false) {
    cancel();
    selected=kind=deploy=cooldown=block=0;
    if(full){durability=100;repair=regen=0;}
    open=0;latch=false;
    root.visible=models.shield.visible=false;
    for(const unfold of transforms)unfold(0);
  }
  function select(id) {
    if(id===3){
      latch=!latch;
      audio.play(latch?'assemble':'retract');
      return;
    }
    selected=selected===id?0:id;
    queuedHeavy=false;
    pending=false;
    audio.play(selected?'assemble':'retract');
  }
  function tick(dt,held,busy,airborne=false,evading=false) {
    gap=Math.max(0,gap-dt);
    regen=Math.max(0,regen-dt);
    if(repair>0){
      repair=Math.max(0,repair-dt);
      if(!repair){durability=100;audio.play('assemble');}
    } else if(!regen && !guardHeld && !latch)durability=Math.min(100,durability+dt*9);
    const request=(guardHeld||latch)&&!evading;
    const display=repair>0 ? repair>repairTime-.62 || repair<1.15 : request;
    open=T.MathUtils.clamp(open+dt*(display?3.8:-5.2),0,1);
    brace=damp(brace,request && !repair?1:0,16,dt);
    busy=busy||evading;
    block=Math.max(0,block-dt*4.5);
    cooldown=Math.max(0,cooldown-dt);
    const want=busy?0:selected;
    if(kind!==want && !action) {
      deploy=Math.max(0,deploy-dt/(busy?.11:.22));
      if(deploy===0) { kind=want; trail.clear(); }
    }
    if(kind && kind===want) deploy=Math.min(1,deploy+dt/(kind===2?.56:.34));
    const ready=kind && want===kind && deploy===1;

    if(ready && (pending||held) && !action) {
      if(kind===1 || (kind===2 && cooldown===0)) {
        heavy=kind===1 && queuedHeavy;
        queuedHeavy=false;
        air=airborne;
        combo=kind===1 && !heavy && gap>0?(combo+1)%3:0;
        action=Number.EPSILON;
        audio.play(kind===1?'slice':'nanoCharge');
      }
      pending=false;
    }
    contact=false;
    if(action) {
      const before=action, blade=kind===1;
      action+=dt*(heavy?.68:blade && air?1.16:blade && combo===1?1.22:1);
      phase=action;
      const strike=blade?.213:.36;
      contact=before<strike && action>=strike;
      if(blade) {
        wind=S(action,0,.11)*(1-S(action,.11,.21));
        cut=S(action,.105,.31)*(1-S(action,.34,.61));
        rest=S(action,.245,.34)*(1-S(action,.34,.61));
      } else {
        charge=S(action,0,strike)*(1-S(action,strike,.44));
        kick=S(action,.36,.418)*(1-S(action,.418,.68));
        if(contact) cooldown=1.15;
      }
      if(action>=(blade?.61:.68)){gap=blade && !heavy?.4:0; action=phase=0;}
    }
  }
  function poseTorso(torso,head) {
    if(ironView.blend>=.8)return;
    torso.rotation.y-=.12*open;
    torso.rotation.x+=open*(.07-.08*block);
    if(!kind)return;
    const w=S(deploy,.1,.85)*(1-S(ironView.blend,.55,.8));
    const twist=w*(kind===1 ? .68*cut-.25*wind-.105 : kind===2 ? .29*charge-.135*kick : -.18-.24*brace);
    const lean=w*(kind===1 ? .115*cut-.06*wind : kind===2 ? -.093*kick : .095*brace-.08*block);
    torso.rotation.y+=twist;
    torso.rotation.x+=lean;
    head.rotation.y-=twist*.85;
    head.rotation.x-=lean*.9;
  }
  function deflect(incoming,amount) {
    if(open<.82 || repair || !(guardHeld||latch)) return amount;
    axis.set(0,0,-1).applyQuaternion(reference);
    if(axis.dot(incoming)>-lerp(.52,.12,brace))return amount;
    audio.play('deflect');
    block=1;regen=3;
    durability=Math.max(0,durability-Math.max(12,amount*3));
    if(!durability){repair=repairTime;audio.play('boom');}
    return Math.floor(amount*.2);
  }
  // 全身骨骼在每帧基础步态之后调整，肩、肘分别指向瞄准坐标系中的目标角度。
  function turn(bone,pitch,yaw,roll,correction,weight) {
    bone.parent.getWorldQuaternion(local).invert().multiply(reference);
    angles.set(PI/2-pitch,yaw,roll,'YZX');
    local.multiply(orient.setFromEuler(angles)).multiply(correction);
    bone.quaternion.slerp(local,weight);
  }
  // 握拳后四个指根沿掌局部 Z 排列。用最短旋转将它对齐手柄，避免横杆穿过指节。
  const gripAxis=new T.Vector3(),handAxis=new T.Vector3(),world=new T.Quaternion();
  // 在食指与小指的指根之间握住横杆，两个视角使用同一个掌内坐标。
  const bladeGrip=new T.Vector3(.006,-.114,.013);
  // 手套局部 Z 沿四指排列，-Y 从手腕指向指根。固定相对刀柄的
  // 握姿，挥刀越过镜头时手背不会突然翻转，前臂也不会盖住拳头。
  const bladeRest=new T.Quaternion().setFromEuler(new T.Euler(.73,-.68,-1.3,'YXZ'));
  const fingerLine=models.handleAxis.clone().negate();
  const wristAxis=new T.Vector3(1,-.5,.6).applyQuaternion(bladeRest.invert());
  const palmNormal=new T.Vector3().crossVectors(wristAxis,fingerLine).normalize();
  wristAxis.crossVectors(fingerLine,palmNormal);
  const bladeHand=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(palmNormal,wristAxis,fingerLine));
  function alignGrip(wrist,root,guard,up){
    if(!guard && wrist===gauntlet.glove){
      wrist.parent.getWorldQuaternion(local).invert().multiply(root.quaternion).multiply(bladeHand);
      wrist.quaternion.slerp(local,up);
      return;
    }
    wrist.getWorldQuaternion(world);
    handAxis.set(0,0,1).applyQuaternion(world);
    if(guard)gripAxis.set(0,1,0);
    else gripAxis.copy(models.handleAxis);
    gripAxis.applyQuaternion(root.quaternion);
    if(handAxis.dot(gripAxis)<0)gripAxis.negate();
    world.premultiply(orient.setFromUnitVectors(handAxis,gripAxis));
    wrist.parent.getWorldQuaternion(local).invert().multiply(world);
    wrist.quaternion.slerp(local,up);
  }
  function place(time,guard,deploy) {
    const root=guard?models.shield:models.root, blade=!guard && kind===1;
    const i=guard?1:0, hand=ironView.gauntlets;
    const fp=hand.rig.visible;
    const up=S(deploy,.02,.84), spring=sin(deploy*PI);
    const swing=sin(PI*S(phase,.1,.32))*(blade?1:0);
    const sweep=combo===1 && blade ? S(action,0,.1)*(1-S(action,.105,.31)) : cut;
    const vertical=blade && (heavy || combo===2)?S(action,0,.1)*(1-S(action,.36,.61)):0;
    const sway=.013*sin(time*3.6);
    const aim=!guard && kind===2 ? S(action,0,.315)*(1-S(action,.53,.68)) : 0;
    let pitch,yaw,roll;
    if(blade) {
      pitch=fp ? .73+.22*wind-1.24*cut : .29+.61*wind-.71*cut;
      pitch+=.13*swing+sway;
      yaw=(fp?-.68:-.95)-.39*wind+sweep*2.12;
      if(vertical){pitch+=wind*.52-cut*.34; yaw*=1-.54*vertical;}
      if(air)pitch-=.26*swing;
      roll=fp ? -1.3+.4*wind-.54*cut : -1.19+.62*wind-.18*cut;
    } else if(guard) {
      pitch=-.09+.12*brace-.13*block;
      yaw=(fp?.63:.39)-.34*brace;
      roll=.13-.13*brace;
    } else {
      pitch=lerp(fp?-.12:-.32,.05,aim)+.065*kick;
      yaw=lerp(fp?.245:-.78,fp?.025:0,aim);
      roll=lerp(-.21,0,aim);
    }
    angles.set(pitch-.62*(1-up),yaw,roll+.4*spring,'YXZ');
    root.quaternion.copy(reference).multiply(orient.setFromEuler(angles));
    if(fp) {
      const {glove,knuckles,forearm,rest:neutral,side}=hand.hands[i];
      const width=Math.min(1,camera.aspect/1.32);
      if(blade) target.set(.31+.14*wind-.54*sweep,-.19+.15*wind+.15*swing-.033*rest,-.59-.14*swing);
      else if(guard) target.set(-.56+.18*brace,-.23+.09*brace,-.69-.14*brace+.058*block);
      else target.set(.415-.004*aim,-.29+.045*aim+.042*kick,-.705-.085*aim+.078*kick);
      // 竖屏盾面保留在准星左侧。
      target.x*=guard ? Math.max(.91,width) : width;
      target.y+=sway-.105*spring-.42*(1-S(ironView.blend,.76,1));
      glove.position.lerp(target,up);
      angles.set(PI/2-.23,guard?.53:.05,side*.81,'YZX');
      glove.quaternion.slerp(orient.setFromEuler(angles),up);
      if(knuckles) curlGlove(knuckles,side,lerp(.6,blade?.89:1,up));
      forearm.position.copy(glove.position);
      axis.set(glove.position.x-side*.48,glove.position.y+.57,glove.position.z+.08).normalize();
      forearm.quaternion.slerp(orient.setFromUnitVectors(neutral,axis),up);
      forearm.scale.y+=up*(.32+.56*swing);
      if(blade||guard)alignGrip(glove,root,guard,up);
      glove.localToWorld(blade ? root.position.copy(bladeGrip) : root.position.set(side*.045,-.105,.005));
      if(!blade && !guard)glove.getWorldPosition(root.position);
    } else {
      const {arm,elbow,wrist,palm,shoulder}=arms[i];
      const bend=guard?.85-.34*brace:blade?1.01-.88*swing+.16*wind:.68-.52*aim+.42*kick;
      const track=guard?.54:blade?-.51+1.41*sweep-.46*wind:-.48+.31*aim;
      turn(arm,bend+.42*spring,track,guard?-.21:.34,bind[i][0],up);
      turn(elbow,guard?-.48:blade?-.18+.3*cut:-.09-.24*kick,
        guard?-.36:blade?-.58+1.67*sweep:-.59+.67*aim,0,bind[i][1],up);
      if(wrist) {
        wrist.quaternion.slerp(orient.setFromEuler(angles.set(.08,0,guard?-.7:.7)),up);
        curlGlove(wrist,guard?-1:1,lerp(.16,blade?.89:1,up));
        shoulder.rotation.y+=(guard?-.26:.22+.17*swing)*up;
      }
      if(wrist && (blade||guard)){
        // 掌内偏移随腕关节旋转。横柄沿手指排列轴，盾柄沿局部纵轴。
        alignGrip(wrist,root,guard,up);
        if(blade)gripPoint.copy(bladeGrip);
        else gripPoint.set(-.046,-.105,.008);
        wrist.localToWorld(root.position.copy(gripPoint));
      } else (wrist||palm).getWorldPosition(root.position);
      if(blade && !open) {
        arms[1].arm.rotation.z+=.24*up;
        arms[1].elbow.rotation.x-=.68*up;
      }
    }
    if(guard) models.guard(open,block,durability/100,repair?1-repair/repairTime:0,time);
    else models.update(kind,deploy,blade?swing:charge,kick,block);
    if(blade){
      root.scale.multiplyScalar(fp?.53*Math.min(1,camera.aspect/1.12):.64);
    }else if(fp) {
      root.scale.multiplyScalar(guard?.67:.77);
      if(camera.aspect<1.12) root.scale.x*=Math.max(.64,camera.aspect/1.12);
    }
    return fp;
  }
  function render(dt,time,aimRotation=camera.quaternion) {
    reference.copy(aimRotation);
    for(const unfold of transforms)unfold(kind===2?deploy:0);
    if(open)place(time,true,open);
    else models.shield.visible=false;
    if(kind) {
      const fp=place(time,false,deploy);
      if(kind===1) trail.update(root,dt,fp?camera:null,action>.105 && action<.337);
      if(contact && kind===1) slash(heavy?175:air?120:combo===2?115:90);
      if(contact && kind===2) {
        muzzle.getWorldPosition(point);
        beam.start(fire(point));
      }
      contact=false;
    } else root.visible=false;
    beam.update(dt,muzzle);
  }
  return {tick,render,reset,select,cancel,deflect,poseTorso,models,
    guard(value){guardHeld=value;},
    heavy(){if(selected===1)pending=queuedHeavy=true;},
    get guarding(){return guardHeld||latch||open>0;},
    get shieldOn(){return (guardHeld||latch)&&open>=.82&&!repair;},
    get durability(){return durability;},
    get repair(){return repair?1-repair/repairTime:0;},
    get attacking(){return action>0;},
    press(){if(selected===1 || selected===2)pending=true;},
    get selected(){return selected;},
    get tip(){return tips[selected];},
    get equipped(){return selected||kind;},
    get label(){return names[selected||kind];},
    get status(){
      if(!kind && !selected) return open>.82 && !repair?(block?'格挡':'防御'):'左键';
      if(kind!==selected || deploy<1) return !selected?'收回':'组装';
      if(kind===2) return kick>0?'发射':charge>0?'蓄能':cooldown>0?cooldown.toFixed(1)+'s':'就绪';
      return action?(heavy?'重斩':air?'空斩':'斩击 '+(combo+1)):'就绪';
    }
  };
}

// 刃尖与刃根的历史采样构成一条连续曲面。头盔内用相机空间，避免高速飞行把残光拖到身后。
function createBladeTrail(T,scene) {
  const n=28, geo=new T.BufferGeometry(), indices=[];
  const history=Array.from({length:n},()=>({a:new T.Vector3(),b:new T.Vector3(),age:1}));
  const pos=new T.BufferAttribute(new Float32Array(n*6),3).setUsage(T.DynamicDrawUsage);
  const uv=new T.BufferAttribute(new Float32Array(n*4),2).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<n-1;i++){const j=i*2;indices.push(j,j+1,j+2,j+2,j+1,j+3);}
  geo.setAttribute('position',pos);geo.setAttribute('uv',uv);geo.setIndex(indices);
  const ribbon=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
      void main(){
        float edge=smoothstep(.91,.988,v.x)+.6*exp(-pow(abs(v.x-.82)*82.,2.));
        float filaments=pow(.5+.5*cos(v.x*91.+v.y*3.),9.);
        vec3 col=mix(vec3(.095,.55,1.),vec3(.94,1.,1.),edge+.2*filaments);
        float a=pow(max(0.,1.-v.y),1.2)*smoothstep(0.,.58,v.x);
        gl_FragColor=vec4(col,a*(.48+.49*edge+.22*filaments));
      }`
  }));
  ribbon.name='SilverArc';ribbon.frustumCulled=false;ribbon.layers.set(1);scene.add(ribbon);
  let count=0,previous=null;
  function clear(){count=0;ribbon.visible=false;}
  clear();
  function update(root,dt,view,active) {
    if(previous!==view) clear();
    previous=view;
    for(let i=0;i<count;i++) history[i].age+=dt;
    while(count && history[count-1].age>.19)count--;
    if(active) {
      const h=history.pop();
      history.unshift(h);count=Math.min(n,count+1);h.age=0;
      root.localToWorld(h.a.set(0,0,-.27));root.localToWorld(h.b.set(0,0,-1.455));
      if(view){view.worldToLocal(h.a);view.worldToLocal(h.b);}
    }
    ribbon.visible=count>=2;
    if(!ribbon.visible)return;
    if(view){ribbon.position.copy(view.position);ribbon.quaternion.copy(view.quaternion);}
    else {ribbon.position.setScalar(0);ribbon.quaternion.identity();}
    for(let i=0;i<count;i++){
      const {a,b,age}=history[i], j=i*2;
      pos.setXYZ(j,a.x,a.y,a.z);pos.setXYZ(j+1,b.x,b.y,b.z);
      uv.setXY(j,0,age/.19);uv.setXY(j+1,1,age/.19);
    }
    geo.setDrawRange(0,(count-1)*6);
    pos.needsUpdate=uv.needsUpdate=true;
  }
  return {update,clear};
}

// 能量炮的命中点在击发瞬间确定，短暂的放电余辉仍跟随实际炮口。
function createNanoBeam(T,scene,glow) {
  const beam=new T.Group(), end=new T.Vector3(), dir=new T.Vector3(), forward=new T.Vector3(0,0,1);
  scene.add(beam);beam.name='NanoDischarge';beam.visible=false;
  const geo=new T.CylinderGeometry(1,.72,1,16).rotateX(Math.PI/2).translate(0,0,.5);
  for(const [r,color,opacity] of [[.061,0xeeffff,1],[.107,0x19d8ff,.67],[.21,0x147aff,.29]]) {
    const mat=new T.MeshBasicMaterial({color,opacity,transparent:true,depthWrite:false,toneMapped:false,blending:opacity===1?T.AdditiveBlending:T.NormalBlending});
    const tube=new T.Mesh(geo,mat);
    tube.renderOrder=opacity===1?2:1;
    tube.scale.set(r,r,1);beam.add(tube);
  }
  const arcGeo=new T.BufferGeometry();
  const points=new T.BufferAttribute(new Float32Array(3*64*6),3).setUsage(T.DynamicDrawUsage);
  arcGeo.setAttribute('position',points);
  const arcs=new T.LineSegments(arcGeo,new T.LineBasicMaterial({color:0xb6faff,transparent:true,depthWrite:false}));
  arcs.frustumCulled=false;beam.add(arcs);
  glow(beam,0x23cfff,0,0,0,.84,.84,.85);
  let life=0;
  function clear(){life=0;beam.visible=false;}
  function start(p){if(p){end.copy(p);life=.19;beam.visible=true;}}
  function update(dt,muzzle){
    if(!life)return;
    life-=dt;
    muzzle.getWorldPosition(beam.position);
    dir.subVectors(end,beam.position);
    const length=dir.length();
    if(life<=0 || length<.01) {clear();return;}
    beam.quaternion.setFromUnitVectors(forward,dir.normalize());
    const power=Math.sqrt(life/.19);
    beam.scale.set(power,power,length);
    let j=0;
    for(let k=0;k<3;k++){
      let x=0,y=0;
      for(let i=1;i<=64;i++){
        const t=i/64, a=11*t+k*2+life*19, r=(.13+.26*Math.random())*Math.sin(t*Math.PI);
        points.setXYZ(j++,x,y,t-1/64);
        x=r*Math.cos(a);y=r*Math.sin(a);
        points.setXYZ(j++,x,y,t);
      }
    }
    points.needsUpdate=true;
  }
  return {start,update,clear};
}
