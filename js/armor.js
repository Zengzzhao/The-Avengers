// IRON MAN by shamus, CC BY 4.0. See assets/iron-man.LICENSE.txt.
// 合并后的关节使用模型空间的中立轴，保留 Sketchfab 源节点编号。
function prepareArmor({scene}, environment) {
  const bone = id => scene.getObjectByName('joint_'+id);
  scene.traverse(o=>{
    if (!o.isMesh) return;
    o.castShadow=o.receiveShadow=true;
    // 机甲始终在镜头附近，避免逐次求蒙皮包围球。
    o.frustumCulled=false;
    const m=o.material;
    if (m.map) {
      m.map.anisotropy=4;
      m.envMap=environment;
      m.envMapIntensity=1.18;
      m.metalness=.78;
      m.roughness=.29;
      m.emissiveIntensity=1.55;
    } else if(m.emissiveIntensity>1) {
      m.emissiveIntensity=3.4;
    }
  });
  return {scene,bone};
}

function attachArmor({model,body,head,torso,arms,legs,group,glow,addJet}) {
  const {scene,bone}=model;
  body.add(scene);
  const spine=bone(122), helmet=bone(205);
  const reactor=group(spine,0,.17,.205);
  glow(reactor,0x78eaff,0,0,0,.48,.48,.64);
  for (const [s,hip,knee,ankle,shoulder,arm,elbow,wrist] of [
    [-1,64,65,68,219,150,151,156],[1,84,85,88,216,176,177,182]
  ]) {
    const palm=group(bone(wrist),-s*.036,-.086,.008);
    glow(palm,0x55ddff,0,0,0,.19,.19,.65);
    arms.push({arm:bone(arm),elbow:bone(elbow),palm,shoulder:bone(shoulder),wrist:bone(wrist)});
    legs.push({leg:bone(hip),knee:bone(knee),ankle:bone(ankle)});
    addJet(bone(ankle),-.128);
  }
  return {
    reactor,
    pose(aim,flight) {
      spine.rotation.copy(torso.rotation);
      helmet.rotation.copy(head.rotation);
      for(let i=0;i<2;i++) {
        const s=i?1:-1;
        const {arm,shoulder,wrist}=arms[i];
        shoulder.rotation.set(arm.rotation.x*.52,0,arm.rotation.z*.65);
        wrist.rotation.set(aim ? .94 : -.07,aim?-s*1.24:0,0);
        legs[i].ankle.rotation.x=flight ? .46 : 0;
      }
    }
  };
}
