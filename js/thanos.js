// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Source and changes in README.md.
function prepareThanos(T,asset,reflection) {
  const root=asset.scene, g=new T.Group();
  const body=root.getObjectByName('Titan');
  const {stoneVertices}=body.userData;
  g.add(root);
  // 只按身体的绑定姿势定高，剑尖和动作范围不参与碰撞体缩放。
  const bounds=new T.Box3().setFromBufferAttribute(body.geometry.attributes.position);
  root.scale.setScalar(4.1/(bounds.max.y-bounds.min.y));
  body.castShadow=body.receiveShadow=true;
  body.frustumCulled=false;
  // Three 即使不裁剪，也会为透明度排序计算蒙皮包围球。直接复用定高时的范围。
  body.boundingSphere=bounds.getBoundingSphere(new T.Sphere());
  body.material.envMap=reflection;
  body.material.envMapIntensity=.88;

  // 剑的零件相对剑柄固定。按材质合批，保留剑柄、两端挂点和投剑轨道。
  const blade=root.getObjectByName('Blade');
  const tips=['Tip_L','Tip_R'].map(name=>root.getObjectByName(name));
  const batches=new Map();
  root.updateMatrixWorld(true);
  const inverse=blade.matrixWorld.clone().invert();
  blade.traverse(o=>{
    if(!o.isMesh)return;
    if(!batches.has(o.material))batches.set(o.material,[]);
    batches.get(o.material).push(o.geometry.clone().applyMatrix4(
      new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)));
  });
  for(const o of [...blade.children])if(!tips.includes(o))blade.remove(o);
  for(const [mat,parts] of batches) {
    mat.envMap=reflection;
    const mesh=new T.Mesh(T.mergeGeometries(parts),mat);
    blade.add(mesh);
    for(const part of parts)part.dispose();
  }

  g.traverse(o=>o.layers.set(1));
  const mixer=new T.AnimationMixer(root);
  const actions=new Map();
  for(const clip of asset.animations) {
    // 位置和跳跃由战斗逻辑负责，保留髋部起伏和根旋转。
    const tracks=clip.tracks.filter(track=>track.name!=='Root.position');
    actions.set(clip.name,new T.AnimationClip(clip.name,clip.duration,tracks));
  }
  let current,hold=0;
  function play(name,loop=false,rate=1) {
    const next=mixer.clipAction(actions.get(name));
    if(loop && next===current) {
      next.timeScale=rate;
      return;
    }
    next.reset().setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
    next.clampWhenFinished=!loop;
    next.timeScale=rate;
    if(rate<0)next.time=next.getClip().duration;
    if(current && current!==next) {
      current.fadeOut(.14);
      next.fadeIn(.14);
    }
    next.play();
    current=next;
  }
  function reset() {
    mixer.stopAllAction();
    current=null;
    hold=0;
    play('Blade_Idle',true);
    mixer.update(0);
    updateVisibility();
  }
  reset();
  root.updateMatrixWorld(true);
  // 第三阶段的两个幻象共用一份待机轮廓。保存待机骨骼矩阵，分批烘焙时不读取实战姿势。
  const echo=new T.BufferGeometry(), point=new T.Vector3();
  const positions=new Float32Array(body.geometry.attributes.position.count*3);
  let idle=body.clone(false),cursor=0;
  idle.skeleton=new T.Skeleton(body.skeleton.bones.map(b=>{
    const bone=new T.Bone();
    bone.matrixWorld.copy(b.matrixWorld);
    return bone;
  }),body.skeleton.boneInverses);
  function bakeEcho(budget){
    if(!idle)return;
    const until=performance.now()+budget;
    do{
      const stop=Math.min(positions.length,cursor+3*1024);
      for(;cursor<stop;cursor+=3)
        idle.getVertexPosition(cursor/3,point).applyMatrix4(idle.matrixWorld).toArray(positions,cursor);
    }while(cursor<positions.length&&performance.now()<until);
    if(cursor===positions.length){
      echo.setAttribute('position',new T.BufferAttribute(positions,3));
      echo.setIndex(body.geometry.index);
      idle=null;
    }else scheduleEcho();
  }
  function scheduleEcho(){
    if(window.requestIdleCallback)requestIdleCallback(()=>bakeEcho(2),{timeout:250});
    else requestAnimationFrame(()=>bakeEcho(2));
  }
  scheduleEcho();

  // 顺序与 finale.js 的空间、心灵、现实、力量、时间、灵魂一致。
  const ground=['F12_Fold_Out','F27_Raise','F26_Expand','F29_Release','F24_Time','F25_Time_Soul'];
  const aerial=['F12_Fold_Out_Air','F27_Raise_Air','F25_Triple_Air','F29_Release_Air',
    'F25_Time_Soul_Air','D14_Gauntlet_Pull_Air'];
  function cast(id,air,duration) {
    const name=(air?aerial:ground)[id];
    // F29 在第 48 帧射出光束，余下的后坐动作在命中后播放。
    const cue=id===3 ? 48/60 : actions.get(name).duration;
    play(name,false,cue/duration);
    hold=0;
  }
  function release(id,air) {
    if(id===0)play(air?'F13_Fold_In_Air':'F13_Fold_In',false,2);
    if(id===4)play('F23_Rewind',false,1.4);
    hold=id===4 ? 1.05 : id===0 ? .65 : id===3 ? .38 : .12;
  }
  function interrupt(air) {
    play(air?'F41_Cut_Palm_Air':'F41_Cut_Palm',false,1.45);
    hold=.7;
  }
  function pose(dt,air,speed,casting,phase) {
    hold=Math.max(0,hold-dt);
    if(!casting && !hold) {
      if(phase<3) {
        const moves=phase===1?['Blade_Idle','Blade_Run','B30_Hover']:['E01_Active_Idle','E02_Walk_Loop','E09_Hover'];
        play(moves[air?2:speed?1:0],true,air||!speed?1:speed<0?-1.3:1.6);
      }
      else if(air)play(speed>0?'F07_Cruise':speed<0?'F08_Cruise':'F06_Hover',true);
      else if(speed)play('A04_Combat_Walk_Loop_Free',true,speed<0?-1.4:1+speed*.08);
      else play(phase===1?'F01_Idle':'F02_Half_Fist',true);
    }
    mixer.update(dt);
    updateVisibility();
  }
  // 动作、特效、判定使用同一 60 Hz 时间轴，分支可直接跳到命中或打断帧。
  function sample(name,frame,dt) {
    if(current.getClip().name!==name || !current.paused)play(name);
    hold=0;
    current.paused=true;
    current.time=Math.min(frame/60,current.getClip().duration);
    mixer.update(dt);
    updateVisibility();
    g.updateMatrixWorld(true);
  }
  function updateVisibility() {
    blade.visible=blade.scale.x>.001;
  }
  function stone(i) {
    // 用手套表面的蒙皮顶点定位，包含手指形态变化和本帧传送位移。
    g.updateMatrixWorld(true);
    return body.getVertexPosition(stoneVertices[i],new T.Vector3()).applyMatrix4(body.matrixWorld);
  }
  function animateDeath(dt) {
    mixer.update(dt);
    updateVisibility();
    if(current.getClip().name==='H10_Kneel_Flow' && current.paused)play('H12_Death_Flow');
  }
  return {g,root,body,blade,clips:asset.animations,current:()=>current,
    get echo(){bakeEcho(Infinity);return echo},
    pose,stone,cast,release,interrupt,reset,animateDeath,sample,
    frames:name=>actions.get(name).duration*60,
    sword:()=>blade.getWorldPosition(new T.Vector3()),
    placeSword(p){
      blade.position.copy(blade.parent.worldToLocal(p.clone()));
      blade.updateMatrixWorld(true);
    },
    tips:()=>tips.map(t=>t.getWorldPosition(new T.Vector3())),
    die(){play('H10_Kneel_Flow',false,1.5)}
  };
}
