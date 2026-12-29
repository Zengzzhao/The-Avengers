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
  const common=createTitanCommon(T,actor);
  function stage(n) {
    if(!stages.has(n)) {
      const rig=titanSampler(T,actor),world=new T.Group();
      group.add(world);
      const materials=n===3?base:base.map(m=>m.clone());
      sword.forEach((o,i)=>o.material=materials[i]);
      const factory=[null,createTitanBladeFX,createTitanDualFX,createTitanStones][n];
      const fx=factory(T,world,cam,rig,blade);
      stages.set(n,{rig,world,fx,materials,anchor:rig.model.getObjectByName('Hips')});
    }
    return stages.get(n);
  }
  function hide(){
    common.clear();
    group.visible=false;
    body.visible=true;
    sword.forEach((o,i)=>o.material=base[i]);
    for(const {world,fx} of stages.values()){
      if(world.visible)fx.clear?.();
      world.visible=false;
      if(fx.glove)for(const u of Object.values(fx.glove))u.value=0;
    }
  }
  function update(phase,move,gem) {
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
          if(entry.fx.glove)for(const u of Object.values(entry.fx.glove))u.value=0;
        }
        entry.world.visible=entry===active;
      }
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
      // Keep the city's light count stable across clips and portal jumps.
      active.world.traverseVisible(o=>{if(o.isLight)o.layers.disableAll()});
    }
    common.update(phase,move,gem,action,cam);
    body.visible=!cue.hidden;
    bodyFX.update({name:clip.name,time,duration:clip.duration,phase:move?.transition?undefined:phase,
      shared:!!move&&!move.transition,field:true,spectrum:true,selective:true,...cue});
    return cue;
  }
  hide();
  return {update,hide,group};
}
