// 死亡后留在场景里的模型不再参与索敌。克隆共享几何体，重新部署时整批移除。
function createWreckage({T,scene,hero,damage,audio,flash,spark,impact,curb,nearby,glowMap,crowd}) {
  const bodies=[],waves=[];
  const flames=Array.from({length:56},()=>{
    const flame=new T.Sprite(new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,depthWrite:false,
      transparent:true,toneMapped:false,fog:false}));
    flame.visible=false;
    flame.drift=new T.Vector3();
    scene.add(flame);
    return flame;
  });
  let ember=0;
  const random=Math.random, tau=Math.PI*2;
  const shadowGeo=new T.PlaneGeometry().rotateX(-Math.PI/2);
  const shadowMat=new T.MeshBasicMaterial({color:0x130f0f,map:glowMap,transparent:true,opacity:.89,depthWrite:false});
  const charred=new T.MeshStandardMaterial({metalness:.46,roughness:.68,color:0x5a514a,vertexColors:true});
  const ash=new T.MeshLambertMaterial({color:0x272023});
  const ring=new T.RingGeometry(.88,1,44);
  const axis=new T.Vector3(0,0,1),pt=new T.Vector3();
  function explosion(p,size) {
    impact(p,true);
    flash(p,0xff5a19,size*10,.59);
    flash(p,0xffe6ab,size*5,.35);
    flash(p,0xc073ff,size*16,.42,size*.86);
    damage.blast(p,size);
    for(let i=0;i<8;i++){
      const flame=flames[ember++%flames.length];
      flame.visible=true;
      flame.position.copy(p);
      flame.drift.set(random()-.5,random()*.76+.23,random()-.5).multiplyScalar(4*size);
      flame.size=size*(2.6+3*random());
      flame.life=flame.span=.53+random()*.51;
    }
    crowd.alarm(p,21+size*4);
    audio.play('boom',hero.position.distanceTo(p));
    const wave=new T.Mesh(ring,new T.MeshBasicMaterial({color:0xffbb7a,transparent:true,
      depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));
    wave.position.copy(p);
    wave.quaternion.setFromUnitVectors(axis,hero.position.clone().sub(p).normalize());
    scene.add(wave);
    waves.push({wave,size,age:0});
    for(let i=0;i<32;i++){
      const a=random()*tau,r=(4+random()*11)*size;
      spark(p,new T.Vector3(Math.cos(a)*r,(random()-.14)*r,Math.sin(a)*r),
        .42+random()*.5,.095, i%3===0?0xcd85ff:0xffab3c,18);
    }
  }
  function launch(source,kind,direction,delay=0) {
    const soldier=kind==='rider'||kind==='soldier',segment=kind==='segment';
    const obj=source.clone();
    if(kind==='rider')obj.getObjectByName('hull').removeFromParent();
    source.updateWorldMatrix(true,false);
    const center=new T.Vector3(0,soldier?(kind==='rider'?1.52:1.04):0,kind==='rider'?-.38:0);
    const root=new T.Group();
    source.matrixWorld.decompose(root.position,root.quaternion,root.scale);
    root.position.copy(center).applyMatrix4(source.matrixWorld);
    obj.position.copy(center).negate();
    obj.rotation.set(0,0,0);obj.scale.setScalar(1);
    // 以模型局部坐标采样支撑点，计算翻滚时脚、肩、翼尖等最低点。
    const samples=[];
    obj.updateWorldMatrix(false,true);
    obj.traverse(m=>{
      if(m.isSprite)m.visible=false;
      if(!m.isMesh)return;
      m.material=m.geometry.attributes.color?charred:ash;
      const vertices=m.geometry.attributes.position;
      const step=Math.max(1,Math.floor(vertices.count/140));
      for(let i=0;i<vertices.count;i+=step) {
        samples.push(new T.Vector3().fromBufferAttribute(vertices,i).applyMatrix4(m.matrixWorld).multiply(root.scale));
      }
    });
    root.add(obj);
    const shadow=new T.Mesh(shadowGeo,shadowMat);
    shadow.visible=false;
    scene.add(root,shadow);
    const mass=segment?root.scale.x:kind==='head'?1.4:soldier ? .42 : .88;
    const v=direction.clone().normalize().multiplyScalar(soldier?5.3:3.7);
    v.x+=(random()-.5)*2;
    v.z+=(random()-.5)*2;
    v.y=segment?0:soldier?3.8:2.3;
    const yaw=Math.atan2(direction.x,direction.z)+(random()-.5)*1.2;
    const rest=new T.Quaternion().setFromEuler(new T.Euler(soldier?-Math.PI/2:.09,
      yaw,soldier?(random()-.5)*.42:kind==='hull'?Math.PI:.24,'YXZ'));
    bodies.push({root,shadow,samples,mass,rest,v,delay,soldier,segment,
      spin:new T.Vector3(1.8+random()*2.6,random()-.5,random()*2-1),
      age:0,bounces:0,asleep:false,ground:0});
  }
  function defeat(e,direction) {
    const g=e.g;
    if(e.boss) {
      g.children.forEach((part,i)=>launch(part,i?'segment':'head',direction,i*.07));
    } else if(e.air) {
      launch(g,'rider',direction);
      launch(g.getObjectByName('hull'),'hull',direction,.075);
    } else launch(g,'soldier',direction);
    g.visible=false;
  }
  function update(dt) {
    for(const flame of flames)if(flame.visible){
      flame.life-=dt;
      if(flame.life<=0){flame.visible=false;continue}
      const k=flame.life/flame.span;
      flame.position.addScaledVector(flame.drift,dt);
      flame.drift.y+=dt*1.4;
      flame.material.color.setRGB(1,.09+.57*k*k,.016+.11*k*k);
      flame.material.opacity=Math.min(1,k*2);
      flame.scale.setScalar(flame.size*(.43+.79*Math.sin(Math.PI*k)));
    }
    for(let i=waves.length-1;i>=0;i--) {
      const w=waves[i];
      w.age+=dt;
      const k=w.age/.47;
      if(k>=1) {
        scene.remove(w.wave);
        w.wave.material.dispose();
        waves.splice(i,1);
      } else {
        w.wave.scale.setScalar(w.size*(.18+5.1*Math.sqrt(k)));
        w.wave.material.opacity=(1-k)**2*.78;
      }
    }
    for(const b of bodies) {
      const {root,shadow,mass,v}=b,p=root.position;
      if(b.asleep && (!b.support || b.support.h===b.ground))continue;
      b.asleep=false;
      if(b.delay>0){b.delay-=dt;continue}
      if(!b.age)explosion(p,Math.max(.86,mass*1.7));
      b.age+=dt;
      const oldX=p.x,oldZ=p.z;
      p.x+=dt*v.x;p.z+=dt*v.z;
      let floor=Math.max(curb(p),damage.structure.floor(p)),support=null;
      for(const box of nearby(p)) {
        if(box.owner.detailed || box.h<=floor || Math.abs(p.x-box.x)>box.w || Math.abs(p.z-box.z)>box.d)continue;
        if(p.y>=box.h-.01){
          floor=box.h;support=box;
        } else if(p.y>=box.bottom) {
          if(Math.abs(oldX-box.x)>=box.w){p.x=oldX;v.x*=-.46}
          if(Math.abs(oldZ-box.z)>=box.d){p.z=oldZ;v.z*=-.46}
        }
      }
      if(!b.bounces){
        root.rotateX(b.spin.x*dt);
        root.rotateY(b.spin.y*dt);
        root.rotateZ(b.spin.z*dt);
      } else root.quaternion.slerp(b.rest,1-Math.exp(-dt*9));
      let low=0;
      for(const a of b.samples)low=Math.min(low,pt.copy(a).applyQuaternion(root.quaternion).y);
      v.y-=dt*18;
      p.y+=dt*v.y;
      const gap=p.y+low-floor;
      shadow.visible=gap<5;
      shadow.position.set(p.x,floor+.026,p.z);
      shadow.scale.setScalar(mass*6);
      if(gap>0) continue;
      p.y=floor-low;
      if(v.y<0) {
        const speed=-v.y;
        if(!b.bounces || speed>6) {
          audio.play('slam',hero.position.distanceTo(p));
          const contact=shadow.position.clone();
          damage.touchDown(contact,mass,support);
          if(!b.soldier && !b.bounces)impact(contact,true);
          crowd.alarm(contact,16);
        }
        v.y=speed>2.1?speed*.26:0;
        v.x*=.67;v.z*=.67;
        b.bounces++;
      }
      if(v.lengthSq()<.03 && root.quaternion.angleTo(b.rest)<.018){
        b.asleep=true;b.support=support;b.ground=floor;
      }
    }
  }
  function reset(){
    for(const b of bodies)scene.remove(b.root,b.shadow);
    for(const {wave} of waves){scene.remove(wave);wave.material.dispose()}
    for(const flame of flames)flame.visible=false;
    bodies.length=waves.length=0;
  }
  return {defeat,update,reset};
}
