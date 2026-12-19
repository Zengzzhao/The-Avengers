// Thanos 4K Retextured by JonnyMANSON, CC BY 4.0. Source and changes in README.md.
function prepareThanos(T,asset,reflection) {
  const root=asset.scene, g=new T.Group();
  g.add(root);
  root.updateMatrixWorld(true);
  const bounds=new T.Box3().setFromObject(root,true);
  const scale=4.1/(bounds.max.y-bounds.min.y);
  const center=bounds.getCenter(new T.Vector3());
  root.scale.multiplyScalar(scale);
  root.position.addScaledVector(new T.Vector3(center.x,bounds.min.y,center.z),-scale);
  root.updateMatrixWorld(true);

  // 幻象只需中立姿势的轮廓，复用一份合并的静态几何体，不再驱动额外的骨架。
  const positions=[], indices=[], v=new T.Vector3();
  root.traverse(o=>{
    if(!o.isMesh)return;
    o.castShadow=o.receiveShadow=true;
    o.frustumCulled=false;
    o.material.envMap=reflection;
    o.material.envMapIntensity=.88;
    const base=positions.length/3;
    for(let i=0;i<o.geometry.attributes.position.count;i++) {
      o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);
      positions.push(v.x,v.y,v.z);
    }
    for(const index of o.geometry.index.array)indices.push(base+index);
  });
  const echo=new T.BufferGeometry();
  echo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  echo.setIndex(indices);
  echo.computeVertexNormals();

  // 将角色空间的转轴换到每个关节的父级，保留 FBX 原有绑定方向。
  function joint(name,axis) {
    const bone=root.getObjectByName(name);
    const rest=bone.quaternion.clone();
    axis.applyQuaternion(bone.parent.getWorldQuaternion(new T.Quaternion()).invert());
    return angle=>bone.quaternion.setFromAxisAngle(axis,angle).multiply(rest);
  }
  const arm=joint('Shoulder_L_077',new T.Vector3(1,0,0));
  const elbow=joint('Elbow_L_080',new T.Vector3(1,0,0));
  const fist=joint('Shoulder_R_015',new T.Vector3(1,0,0));
  const torso=joint('Chest_M_013',new T.Vector3(0,1,0));
  const legs=['Hip_L_0111','Hip_R_02'].map(name=>joint(name,new T.Vector3(1,0,0)));
  const stones=['Blue','Yellow','Red','Purple','Green','Orenge'].map(color=>{
    let stone;
    root.traverse(o=>{if(o.name.startsWith('Rock_Jnt_'+color+'_'))stone=o});
    return stone||root.getObjectByName('Wrist_L_083');
  });
  const mixer=new T.AnimationMixer(root);
  const defeat=mixer.clipAction(asset.animations[0]);
  defeat.setLoop(T.LoopOnce,1);
  defeat.clampWhenFinished=true;
  function pose(time,lift,walk) {
    const step=Math.sin(time*9)*walk;
    arm(-.16-lift*1.05-step*.32);
    elbow(-.18-lift*.31);
    fist(-.23+step*.38);
    torso(-lift*.24+.06*Math.sin(time*3));
    legs[0](step*.44);
    legs[1](-step*.44);
  }
  return {g,echo,pose,stone:i=>stones[i].getWorldPosition(new T.Vector3()),
    die(){defeat.reset().play()},
    animateDeath(dt){mixer.update(dt)},
    reset(){mixer.stopAllAction();pose(0,0,0)}
  };
}
