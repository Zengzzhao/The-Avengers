// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Combat integration.
function titanRead(skin,index,out) {
  return skin.getVertexPosition(titanVertices[index],out);
}

// A pose sampler with the original root motion, sharing geometry and keyframes.
// It is never added to the scene. Seeking trails cannot rewind the live actor.
function titanSampler(T,actor) {
  const model=new T.Group(), nodes=new Map();
  function copy(src) {
    const node=src.isBone?new T.Bone():new T.Object3D();
    node.name=src.name;
    node.position.copy(src.position);
    node.scale.copy(src.scale);
    node.quaternion.copy(src.quaternion);
    nodes.set(src,node);
    for(const c of src.children)if(!c.isMesh)node.add(copy(c));
    return node;
  }
  model.add(copy(actor.root.getObjectByName('Root')));
  const mesh=actor.body, skin=new T.SkinnedMesh(mesh.geometry,mesh.material);
  skin.name=mesh.name;
  skin.bind(new T.Skeleton(mesh.skeleton.bones.map(b=>nodes.get(b)),mesh.skeleton.boneInverses),mesh.bindMatrix);
  model.add(skin);
  const mixer=new T.AnimationMixer(model),actions={};
  for(const clip of actor.clips)Object.defineProperty(actions,clip.name,{get:()=>mixer.clipAction(clip)});
  let current;
  function sample(name,frame) {
    const action=actions[name];
    if(current!==action||!current.isScheduled()){
      mixer.stopAllAction();
      current=action.reset().setLoop(T.LoopOnce,1).play();
      current.paused=current.clampWhenFinished=true;
    }
    action.time=Math.min(frame/60,action.getClip().duration);
    mixer.update(0);
    model.updateMatrixWorld(true);
    skin.skeleton.update();
  }
  return {model,mixer,skin,actions,sample};
}

function createTitanFX(T,scene,camera,actor,hero) {
  const {g,root,blade,body}=actor;
  const bodyFX=TitanBodyFX.attach(T,root);
  const stages=new Map(), cam=new T.PerspectiveCamera();
  const hips=root.getObjectByName('Hips'),v=new T.Vector3(),inv=new T.Matrix4();
  const sword=blade.children.filter(o=>o.isMesh),base=sword.map(o=>o.material);
  const group=new T.Group();
  group.name='Titan | combat FX';
  scene.add(group);
  // 手套、六石和穿门共用进场时已编译的角色材质。战斗中只切换 uniform。
  const glove=titanDualSurface(body.material),six=titanSixSurface(T,body);
  const common=createTitanCommon(T,actor);
  function stage(n) {
    if(!stages.has(n)) {
      const rig=titanSampler(T,actor),world=new T.Group();
      Object.assign(rig,{glove,six,seam:common.seam});
      world.visible=false;
      const materials=n===3?base:base.map(m=>m.clone());
      sword.forEach((o,i)=>o.material=materials[i]);
      const factory=[null,createTitanBladeFX,createTitanDualFX,createTitanStones][n];
      const fx=factory(T,world,cam,rig,blade);
      stages.set(n,{rig,world,fx,materials,anchor:rig.model.getObjectByName('Hips')});
    }
    return stages.get(n);
  }
  // 一次只构造一个部件。觉醒期间先准备首招，之后至多提前一招。
  // prepare 不执行招式、不挂载场景，也不推进实战角色的动画。
  function* prepareParts(n,fx){
    if(n===3){
      yield {root:bodyFX.prepareSpectrum()};
      yield {root:bodyFX.prepareField()};
      yield* common.prepareFold();
    }
    for(const part of fx.prepare()){
      yield part;
      if(n===2&&part.index===6)yield* common.prepareGuard();
    }
  }
  function prepare(n,sequence,warm){
    if(n<2)return;
    let entry=stages.get(n);
    if(!entry){
      const saved=sword.map(o=>o.material);
      try{entry=stage(n)}
      finally{sword.forEach((o,i)=>o.material=saved[i])}
    }
    if(!entry.builder){
      entry.builder=prepareParts(n,entry.fx);
      entry.next=0;
      if(n===2)for(const [i,o] of sword.entries())warm?.(new T.Mesh(o.geometry,entry.materials[i]),1);
      warm?.(entry.world);
      return;
    }
    if(sequence<entry.next)return;
    const {done,value}=entry.builder.next();
    if(done)entry.next=Infinity;
    else{
      if(value.index!=null)entry.next=value.index;
      if(value.root)warm?.(value.root);
    }
  }
  function hide(){
    common.clear();
    group.visible=false;
    body.visible=true;
    sword.forEach((o,i)=>o.material=base[i]);
    for(const {world,fx} of stages.values()){
      if(world.visible)fx.clear?.();
      world.visible=false;
      world.removeFromParent();
      if(fx.glove)for(const u of Object.values(fx.glove))u.value=0;
    }
  }
  function update(phase,move,gem,tier=0) {
    cam.userData.fxTier=tier;
    const action=actor.current(),clip=action.getClip(),time=action.time;
    const cast=!move&&gem?{phase:0,id:gem.id,progress:1-gem.left/gem.duration,clip:clip.name,frame:time*60}:null;
    const skill=move?.transition?null:move||cast;
    let cue={};
    if(!skill)hide();
    else {
      const active=stage(skill.phase||3);
      for(const entry of stages.values()){
        if(entry!==active&&entry.world.visible){
          entry.fx.clear?.();
          entry.world.removeFromParent();
          if(entry.fx.glove)for(const u of Object.values(entry.fx.glove))u.value=0;
        }
        entry.world.visible=entry===active;
      }
      if(!active.world.parent)group.add(active.world);
      sword.forEach((o,i)=>o.material=active.materials[i]);
      group.visible=true;
      group.scale.copy(root.scale);
      group.quaternion.copy(g.quaternion);
      group.position.copy(g.position);
      camera.updateMatrixWorld();
      function align(){
        const thrown=skill.lastBlade && skill.frame<=(skill.phase===1?174:210);
        const pivot=thrown?blade:hips;
        const sampled=thrown?active.rig.model.getObjectByName('Blade'):active.anchor;
        pivot.getWorldPosition(group.position).sub(sampled.getWorldPosition(v).multiply(group.scale).applyQuaternion(group.quaternion));
        group.updateWorldMatrix(true,false);
        inv.copy(group.matrixWorld).invert();
        return hero.position.clone().applyMatrix4(inv);
      }
      function localCamera(){
        group.updateWorldMatrix(true,false);
        inv.copy(group.matrixWorld).invert();
        cam.position.copy(camera.position).applyMatrix4(inv);
        cam.quaternion.copy(group.quaternion).invert().multiply(camera.quaternion);
        cam.fov=camera.fov;cam.aspect=camera.aspect;
        cam.projectionMatrix.copy(camera.projectionMatrix);
        cam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
        cam.userData.pxH=innerHeight;
        cam.updateMatrixWorld(true);
      }
      localCamera();
      cue=active.fx.update(skill,()=>{const p=align();localCamera();return p});
      if(skill.phase===1||skill.phase===2){
        align();
        if(skill.phase===2){
          blade.visible=blade.scale.x>.001&&active.rig.model.getObjectByName('Blade').visible;
          cue.dim=1-(cue.grade??1);
        }
      }
      if(skill.moons&&skill.core)skill.core.visible=false;
      if(skill.phase===3&&skill.index===9&&skill.core){
        skill.core.scale.setScalar(.17);
        skill.halo.material.opacity=.11;
      }
      // 灯光不能改变主场景的着色器变体数量。
      active.world.traverseVisible(o=>{if(o.isLight)o.layers.disableAll()});
    }
    common.update(phase,move,gem,action,cam);
    body.visible=!cue.hidden;
    bodyFX.update({name:clip.name,time,duration:clip.duration,phase:move?.transition?undefined:phase,
      shared:!!move&&!move.transition,field:true,spectrum:true,selective:true,...cue});
    return cue;
  }
  hide();
  function openingBlade(){
    // 第一招第一次换剑材质也会触发编译。用同一组材质预热，保留过场中的待机剑。
    const previews=new T.Group();
    try{
      const first=stage(1);
      sword.forEach((o,i)=>previews.add(new T.Mesh(o.geometry,first.materials[i])));
    }finally{
      sword.forEach((o,i)=>o.material=base[i]);
    }
    return previews;
  }
  return {update,hide,group,prepare,openingBlade,contact:bodyFX.contact,fade:bodyFX.fade};
}

// 同一条电弧的相邻点通常处于相同的噪声格。每层仅在跨格时重算两端，
// 保留采样点数，依赖固定序号的分叉和落点不受画质影响。
function titanArcPath(camera) {
  const cells=new Int32Array(6), ends=new Float64Array(36);
  const weights=Array.from({length:6},(_,k)=>1.95*Math.pow(.569,k));
  const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>x*x*(3-2*x);
  const noise=x=>{const y=Math.sin(15.475*x+23.213)*43847.54231;return y-Math.floor(y)};
  return function path(j,steps,amp,phase,curve,grow=1){
    const points=[],layers=6-camera.userData.fxTier;
    cells.fill(-1);
    for(let i=0;i<=steps;i++){
      const u=i/steps*grow,p=curve(u);
      const a=amp*Math.min(1,ease(sat(u/.13))*ease(sat((1-u)/.13))+.035);
      let dx=0,dy=0,dz=0;
      for(let k=0;k<layers;k++){
        const x=u*(3<<k),cell=Math.floor(x),z=x-cell,b=k*6;
        if(cells[k]!==cell){
          cells[k]=cell;
          const seed=j*18.735+k*191.112+cell*1.667,wobble=phase*(.8+k*.38);
          for(let c=0;c<3;c++){
            const o=c===0?8:c===1?32:83;
            const left=noise(seed+o)+.162*Math.sin(wobble+seed*13+o);
            const right=noise(seed+o+1.667)+.162*Math.sin(wobble+seed*13+o+21.671);
            ends[b+c]=left-.5;
            ends[b+c+3]=right-left;
          }
        }
        dx+=weights[k]*(ends[b]+ends[b+3]*z);
        dy+=weights[k]*(ends[b+1]+ends[b+4]*z);
        dz+=weights[k]*(ends[b+2]+ends[b+5]*z);
      }
      p.x+=a*dx*.75;p.y+=a*dy;p.z+=a*dz*.69;points.push(p);
    }
    return points;
  };
}
