// 复用装甲绑定姿势的前臂和手套。只分离索引，不复制材质或整套动画骨架。
function createGauntlets({T, scene, suit, arms, glow}) {
  const rig = new T.Group();
  rig.name = 'HelmetGauntlets';
  rig.visible = false;
  scene.add(rig);
  const hands = arms.map(({elbow, wrist, palm}, i) => {
    const forearm = new T.Group(), glove = new T.Group();
    rig.add(forearm, glove);
    const rest = (wrist || palm).position.clone();
    const side=i ? -1 : 1;
    let knuckles;
    glove.name=side>0?'RightGauntlet':'LeftGauntlet';
    if (suit) {
      const base = wrist.getWorldPosition(new T.Vector3());
      knuckles=new T.Bone();
      glove.add(knuckles);
      for(const child of wrist.children) if(child.isBone) knuckles.add(child.clone());
      const fingers = new Map([[wrist,knuckles]]);
      wrist.traverse(o => {
        if(o.isBone && o!==wrist) fingers.set(o,knuckles.getObjectByName(o.name));
      });
      let skeleton;
      suit.scene.traverse(o => {
        if (!o.isSkinnedMesh) return;
        const src = o.geometry, skin = src.attributes.skinIndex;
        const bone = o.skeleton.bones;
        const parts = [[], []];
        for (let k=0; k<src.index.count; k+=3) {
          const a = src.index.getX(k), joint = bone[skin.getX(a)];
          const part = joint===elbow ? parts[0] : fingers.has(joint) ? parts[1] : null;
          if (part) part.push(a, src.index.getX(k+1), src.index.getX(k+2));
        }
        parts.forEach((indices, n) => {
          if (!indices.length) return;
          const geo = new T.BufferGeometry();
          for (const key of ['position','normal','uv','tangent']) {
            if (src.attributes[key]) geo.setAttribute(key,src.attributes[key]);
          }
          geo.setIndex(indices);
          let mesh;
          if (n) {
            // 仅手指需要蒙皮。复用原装甲的绑定矩阵，让指节围绕各自的轴转动。
            geo.setAttribute('skinIndex',skin);
            geo.setAttribute('skinWeight',src.attributes.skinWeight);
            skeleton ??= new T.Skeleton(bone.map(b=>fingers.get(b)||knuckles),o.skeleton.boneInverses);
            mesh=new T.SkinnedMesh(geo,o.material);
            mesh.bind(skeleton,new T.Matrix4());
          } else mesh=new T.Mesh(geo,o.material);
          mesh.position.copy(base).negate();
          mesh.frustumCulled = false;
          (n ? glove : forearm).add(mesh);
        });
      });
    } else {
      const copy = elbow.clone();
      copy.position.copy(rest).negate();
      forearm.add(copy);
    }
    // 炮口位于掌面之外。发光体保留深度检测，手背遮挡核心，只有边缘漏光。
    const muzzle=new T.Group();
    muzzle.name='PalmEmitter';
    muzzle.position.set(side*.078,-.084,.008);
    glove.add(muzzle);
    const halo=glow(muzzle,0xffae42,0,0,0,.32,.32,.85);
    const core=glow(muzzle,0xfff4b2,0,0,0,.14,.14,1);
    // 细小的电弧沿掌缘收束。它们和炮口同在掌面一侧，始终通过深度测试。
    const bolts=new T.BufferGeometry();
    const node=new T.BufferAttribute(new Float32Array(6*5*6),3);
    node.setUsage(T.DynamicDrawUsage);
    bolts.setAttribute('position',node);
    const arcs=new T.LineSegments(bolts,new T.LineBasicMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffdd83,toneMapped:false
    }));
    arcs.frustumCulled=false;
    muzzle.add(arcs);
    function chargeFX(power,time) {
      muzzle.visible=power>.02;
      if(!muzzle.visible) return;
      halo.scale.setScalar(.24+.43*power);
      core.scale.setScalar(.08+.21*power);
      arcs.material.opacity=.86*power;
      let k=0;
      for(let strand=0;strand<6;strand++) {
        let y=0,z=0;
        const a=strand*Math.PI/3+time*3;
        for(let j=1;j<=5;j++) {
          node.setXYZ(k++,side*.018*(j-1),y,z);
          const r=j*.025*(.45+power*.55);
          const phase=a+.23*Math.sin(strand*17+j*61+Math.floor(time*34));
          y=Math.sin(phase)*r; z=Math.cos(phase)*r;
          node.setXYZ(k++,side*.018*j,y,z);
        }
      }
      node.needsUpdate=true;
    }
    return {forearm,glove,knuckles,muzzle,chargeFX,rest:rest.normalize(),side};
  });
  rig.traverse(o => o.layers.set(1));
  const axis = new T.Vector3();
  const fistRotation = new T.Quaternion(), fistAngles = new T.Euler();
  const {sin,cos,PI}=Math, {lerp}=T.MathUtils;
  function pose(camera,time,states,blend,flying,speed) {
    rig.visible=blend>0;
    if (!rig.visible) return;
    rig.position.copy(camera.position);
    rig.quaternion.copy(camera.quaternion);
    const width=Math.min(1,camera.aspect/1.28);
    const motion=Math.min(1,speed/12);
    hands.forEach(({forearm,glove,knuckles,chargeFX,rest,side:s},i)=>{
      const {lift,charge,recoil,reach,guard,grip}=states[i];
      const phase=time*(flying ? 3.2 : 9)+i*PI;
      const sway=.012*sin(time*1.87+i)+motion*.025*sin(phase);
      // 支撑手放低并自然握拢。出拳先收肘，再伸直腕部，击中后回到防守位。
      const x=lerp(.385+s*.027+sway,.31,lift)+guard*.04-reach*.286;
      const y=lerp(-.365+.023*s+cos(time*2.4+i)*.014+sway*.54,-.202,lift)
        +guard*.16+reach*.119+recoil*.014-.45*(1-blend);
      const z=lerp(-.565+s*.035+sway,-.76,lift)+recoil*.043+guard*.12-reach*.43;
      glove.position.set(s*x*width,y,z);
      glove.rotation.set(lerp(-.63+.07*sin(phase),.08,lift)-guard*.35,
        -s*lerp(.49+.12*sin(time*2+s),1.50,lift)+s*.50*guard,
        PI+s*lerp(.58+sway*2,.22,lift)-s*.5*guard,'YXZ');
      if (reach>0) {
        fistAngles.set(1.31,s*.64,PI+s*.83,'YZX');
        glove.quaternion.slerp(fistRotation.setFromEuler(fistAngles),reach);
      }
      if(knuckles) curlGlove(knuckles,s,lerp(.59+s*.15+.06*sin(time*2+i),.015,lift)*(1-grip)+grip);
      forearm.position.copy(glove.position);
      axis.set(-s*(.19+.16*reach),.17+.065*lift-.07*reach,-.20-.06*reach).normalize();
      forearm.quaternion.setFromUnitVectors(rest,axis);
      forearm.scale.set(1,1+.74*reach,1);
      chargeFX(Math.max(charge,recoil),time);
    });
  }
  return {rig,hands,pose,muzzle(i,out){return hands[i].muzzle.getWorldPosition(out);}};
}

function createIronView({T, camera, hero, body, head, suit, scene, arms, glow, structure, inArea, reducedMotion, visor}) {
  const {damp, smoothstep, lerp} = T.MathUtils;
  const hands = createGauntlets({T, scene, suit, arms, glow});
  const pivot = new T.Vector3(), eye = new T.Vector3(), offset = new T.Vector3();
  const desired = new T.Vector3(), spring = new T.Vector3(), previous = new T.Vector3();
  const ray = new T.Ray(), box = new T.Box3(), hit = new T.Vector3();
  let distanceTarget=5.56, zoom=5.56;
  let first, progress, ready, clearance, speed, boost;
  function reset() {
    first = ready = hands.rig.visible = false;
    progress = speed = boost = 0;
    clearance = Infinity;
    distanceTarget=zoom=5.56;
    visor.hidden = true;
  }
  reset();

  // 在插值和抖动之后扫过最终线段。收镜即时生效，离开障碍后缓慢恢复。
  function collide(dt) {
    const delta = ray.direction.subVectors(desired,pivot);
    const length = delta.length();
    if (length<.0001) return camera.position.copy(pivot);
    ray.origin.copy(pivot);
    const blocks = inArea(pivot,delta.x,delta.z,.24);
    delta.divideScalar(length);
    let limit = structure.cameraLimit(pivot,delta,length);
    for (const b of blocks) {
      if (b.owner.detailed || !b.h) continue;
      box.copy(b.box).expandByScalar(.24);
      if (box.containsPoint(pivot)) { limit=0; break; }
      if (ray.intersectBox(box,hit)) limit = Math.min(limit, hit.distanceTo(pivot));
    }
    const free = limit<length ? Math.max(0,limit-.025) : length;
    if (clearance<free) clearance = damp(clearance,free,10,dt);
    else if (free<length) clearance = free;
    if (clearance>=length-.002 && free===length) clearance = Infinity;
    ray.at(Math.min(length,free,clearance),camera.position);
  }

  function update(dt, {look, yaw, pitch, time, flying, damage, crouch=0, roll, nitro, hands:states}) {
    const p=hero.position;
    const step = previous.distanceTo(p);
    if (step>6) { ready=false; clearance=Infinity; }
    speed = damp(speed,ready && dt>0 ? step/dt : 0,15,dt);
    previous.copy(p);
    boost = damp(boost,flying ? smoothstep(speed,18,46) : 0,7,dt);
    progress = T.MathUtils.clamp(progress+(first ? dt : -dt)/.3,0,1);
    const blend = smoothstep(progress,0,1);
    pivot.copy(p);
    pivot.y+=1.65-.64*crouch;
    zoom=damp(zoom,distanceTarget,13,dt);
    desired.set(.78*Math.cos(yaw),.63,-.78*Math.sin(yaw))
      .addScaledVector(look,-(zoom+2.1*boost)).add(pivot);
    if (!ready) spring.copy(desired);
    // 限制横移和快速回头时的拖尾，鼠标视线始终与准星同步。
    spring.lerp(desired,1-Math.exp(-19*dt));
    spring.sub(desired).clampLength(0,.42).add(desired);
    desired.copy(spring);
    if (progress>0) {
      const helmet = suit?.helmet || head;
      offset.set(0,.06,.125);
      helmet.localToWorld(offset).sub(p);
      if (!ready || progress<=dt/.3) eye.copy(offset);
      eye.lerp(offset,1-Math.exp(-20*dt));
      desired.lerp(offset.copy(eye).add(p),blend);
    }
    ready=true;
    if (!reducedMotion.matches) {
      const shake = damage*lerp(.048,.014,blend)+.009*boost*blend;
      desired.x+=shake*Math.sin(72*time);
      desired.y+=shake*.75*Math.sin(58*time);
    }
    desired.y=Math.max(.43,desired.y);
    collide(dt);
    camera.rotation.set(pitch,yaw,0,'YXZ');
    // 沿翻滚方向的横轴旋转整圈，结束帧恢复原始准星方向。
    if(first && !reducedMotion.matches)camera.quaternion.premultiply(roll);
    const distance=camera.position.distanceTo(pivot);
    body.visible = blend<.8 && distance>1.05 && (!progress || camera.position.distanceToSquared(offset)>.9);
    if (visor.hidden !== !progress) visor.hidden = !progress;
    const opacity=String(Math.round(blend*1000)/1000);
    if (visor.style.opacity!==opacity) visor.style.opacity=opacity;
    hands.pose(camera,time,states,body.visible ? 0 : smoothstep(blend,.76,1),flying,speed);
    return 63 + (reducedMotion.matches ? 0 : boost*(7+3*blend)+nitro*10);
  }
  return {
    zoom(delta){distanceTarget=T.MathUtils.clamp(distanceTarget*Math.exp(delta*.001),2.2,12);},
    gauntlets:hands, reset, update, toggle(){first=!first;return first;},get first(){return first;},
    get speed(){return speed;},
    get visible(){return progress>0;},
    get blend(){return smoothstep(progress,0,1);},
    muzzle(i,out){return hands.rig.visible ? hands.muzzle(i,out) : arms[i].palm.getWorldPosition(out);}
  };
}
