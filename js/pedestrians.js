// 行人沿街区外沿行走。四肢共用实例网格，远处只更新路线进度。
function createPedestrians({T,scene,hero,buildings,glowMap}) {
  const people=[],alerts=[];
  const coats=[0x293747,0x54463e,0x8b4e32,0x2c292a,0x586152,0xaaa394,0x253443,0x733437];
  const skin=[0xd6a17c,0x8b5539,0xb77c59,0xe2b799,0x684033];
  const hair=[0x39261d,0x181615,0x6a4530,0x999084];
  const pants=[0x2f3843,0x424142,0x272228,0x4a3e37];
  for(const [i,o] of buildings.entries()) {
    const count=Math.abs(o.x)<=72 && Math.abs(o.z)<=72?3:1;
    for(let n=0;n<count;n++) {
      const id=people.length, lane=15.56+(id%3)*.34;
      people.push({id,o,lane,p:new T.Vector3(),start:(i*31+n*25.4)%(8*lane),
        height:.92+(id%7)*.022,coat:coats[id%8],skin:skin[(id*7)%5],
        hair:hair[(i+n)%4],pants:pants[(n+2*i)%4],speed:1.12+(id%6)*.093});
    }
  }
  const material=new T.MeshLambertMaterial();
  function batch(geo,perPerson,m=material) {
    const mesh=new T.InstancedMesh(geo,m,people.length*perPerson);
    mesh.count=0;
    mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.castShadow=false;
    mesh.receiveShadow=m===material;
    scene.add(mesh);
    return mesh;
  }
  const limbs=batch(new T.CylinderGeometry(.84,1,1,7),10);
  const heads=batch(new T.SphereGeometry(1,9,7),6);
  const shoes=batch(new T.BoxGeometry(),4);
  const shadows=batch(new T.PlaneGeometry().rotateX(-Math.PI/2),1,
    new T.MeshBasicMaterial({color:0xffffff,map:glowMap,transparent:true,opacity:.72,depthWrite:false}));
  const meshes=[limbs,heads,shoes,shadows];
  const root=new T.Object3D(),part=new T.Object3D(),color=new T.Color();
  const line=new T.Vector3(),up=new T.Vector3(0,1,0);
  function add(mesh,tint,x,y,z,w,h,d,orientation) {
    part.position.set(x,y,z);
    part.scale.set(w,h,d);
    if(orientation)part.quaternion.copy(orientation);
    else part.quaternion.identity();
    part.updateMatrix();
    part.matrix.premultiply(root.matrix);
    mesh.setMatrixAt(mesh.count,part.matrix);
    mesh.setColorAt(mesh.count++,color.set(tint));
  }
  const rotation=new T.Quaternion();
  function limb(tint,x,y,z,dy,dz,w) {
    line.set(0,dy,dz);
    const length=line.length();
    rotation.setFromUnitVectors(up,line.normalize());
    add(limbs,tint,x,y+dy*.5,z+dz*.5,w,length,w,rotation);
  }
  function pose(a) {
    const run=a.panic>0,swing=Math.sin(a.phase),bounce=Math.abs(swing)*(run ? .072 : .03);
    const hip=.86+bounce-(run ? .085 : 0),lean=run ? .19 : .04;
    root.position.copy(a.p);
    root.rotation.y=a.yaw;
    root.scale.setScalar(a.height);
    root.updateMatrix();
    add(shadows,0x171819,0,.015,0,1.12,1,1.14);
    add(limbs,a.coat,0,hip+.26,lean*.5,.228,.64,.154);
    add(heads,a.coat,0,hip+.51,lean,.246,.118,.151);
    add(limbs,a.skin,0,hip+.61,lean,.081,.135,.078);
    add(heads,a.skin,0,hip+.778,lean,.121,.154,.132);
    add(heads,a.hair,0,hip+.852,lean-.027,.132,.113,.133);
    if(a.id%4===0)add(shoes,0x362c28,0,hip+.32,-.147,.338,.421,.15);
    for(const s of [-1,1]) {
      const step=s*swing, swingAngle=(run ? .88 : .49)*step;
      const thigh=swingAngle+(run ? .38 : .14);
      const shin=swingAngle-Math.max(0,-s*Math.cos(a.phase))*(run?1.08:.52);
      const ky=hip-.399*Math.cos(thigh),kz=.399*Math.sin(thigh);
      const ankle=Math.max(.078,ky-.394*Math.cos(shin)),az=kz+.394*Math.sin(shin);
      limb(a.pants,.106*s,hip,0,ky-hip,kz,.107);
      limb(a.pants,.106*s,ky,kz,ankle-ky,az-kz,.083);
      add(shoes,0x231f1c,.106*s,ankle-.024,az+.056,.144,.109,.256);
      const elbow=hip+.504-.306*Math.cos(swingAngle),ez=lean-.306*Math.sin(swingAngle);
      const arm=(run?1.08:.32)-swingAngle;
      limb(a.coat,.237*s,hip+.504,lean,elbow-hip-.504,ez-lean,.076);
      limb(a.coat,.237*s,elbow,ez,-.27*Math.cos(arm),.27*Math.sin(arm),.062);
      add(heads,a.skin,.237*s,elbow-.295*Math.cos(arm),ez+.295*Math.sin(arm),.052,.076,.058);
    }
  }
  function locate(a) {
    const {lane:r,o}=a;
    const side=Math.floor(a.path/(2*r)),k=a.path%(2*r)-r;
    const x=side===0?k:side===1?r:side===2?-k:-r;
    const z=side===0?-r:side===1?k:side===2?r:-k;
    a.p.set(o.x+x,.166,o.z+z);
    a.yaw=Math.PI*.5-side*Math.PI*.5+(a.sign<0?Math.PI:0);
  }
  function alarm(p,radius) {
    if(p.y>radius)return;
    if(alerts.length>=14)alerts.shift();
    alerts.push({p:p.clone(),r2:radius*radius});
  }
  let frame=0;
  function update(dt) {
    if(dt>0 && (frame++%2)) return;
    const stepDt=dt*2;
    for(const m of meshes)m.count=0;
    for(const a of people){
      for(const event of alerts) {
        if(a.p.distanceToSquared(event.p)>event.r2)continue;
        if(a.panic<2) {
          const facing=(a.p.x-event.p.x)*Math.sin(a.yaw)+(a.p.z-event.p.z)*Math.cos(a.yaw);
          if(facing<0)a.sign*=-1;
        }
        a.panic=4+a.id%3;
      }
      a.panic=Math.max(0,a.panic-stepDt);
      const step=stepDt*a.speed*(a.panic>0?3.18:1);
      a.path=(a.path+a.sign*step+8*a.lane)%(8*a.lane);
      a.phase+=step*(a.panic>0?3.1:4.7);
      locate(a);
    }
    alerts.length=0;
    for(const a of people)if(a.p.distanceToSquared(hero.position)<54*54)pose(a);
    for(const m of meshes) {
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }
  function reset(){
    alerts.length=0;
    for(const a of people) {
      a.phase=a.id;a.path=a.start;a.panic=0;
      a.sign=a.id%2?1:-1;
      locate(a);
    }
    update(0);
  }
  return {update,alarm,reset};
}
