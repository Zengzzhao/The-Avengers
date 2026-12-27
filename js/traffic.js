const fleetSpecs=[
    ['Sedan',0x982f28,.94,2.32,1.48,.34],['SUV',0x417890,1,2.44,1.87,.395],
    ['Taxi',0xffb321,.95,2.37,1.51,.35],['Police',0x19243a,.97,2.44,1.51,.35],
    ['Bus',0xe8e8db,1.22,4.63,3.06,.48],['Truck',0xd14a2f,1.16,3.53,3.15,.46]
];

// 优先加载车身和共享轮毂，加载失败时使用程序生成的车队。
async function loadFleet(T,reflection){
  try{
    const loader=new T.GLTFLoader();
    const files=await Promise.all(fleetSpecs.map(([name])=>
      loader.loadAsync('./public/assets/generated/city/'+name.toLowerCase()+'.glb')));
    const wheel=files[0].scene.getObjectByName('Wheel0').geometry;
    const bodyMat=files[0].scene.children[0].material;
    bodyMat.envMap=reflection;
    bodyMat.envMapIntensity=.85;
    const models=fleetSpecs.map(([name,,w,l,h,r],i)=>({
      name,w,l,h,r,axle:l*(name==='Bus'?.62:.66),
      geometry:files[i].scene.getObjectByName(name).geometry,material:bodyMat
    }));
    return {models,wheel,bodyMat,loaded:true};
  }catch(error){
    console.warn('车队 GLB 不可用，使用同源程序网格',error);
    return buildFleet(T,reflection);
  }
}

// 02 / 04 / 09。局部 +Z 为车头；各截面定义车身半宽、底高、肩高及车顶半宽。
// 烤入顶点色后每种车身一次绘制，轮胎共用单独一批，保持前轮转向和车轴滚动独立。
function buildFleet(T,reflection) {
  const bodyMat=new T.MeshStandardMaterial({vertexColors:true,metalness:.39,roughness:.31,envMap:reflection,envMapIntensity:.85});
  const black=0x151c29, chrome=0xb1c6d4, glass=0x263f54;
  const list=[],color=new T.Color();
  function add(g,c,x=0,y=0,z=0){
    g.translate(x,y,z);
    if(g.index)g=g.toNonIndexed();
    const rgb=new Float32Array(g.attributes.position.count*3);
    color.setHex(c);
    for(let i=0;i<rgb.length;i+=3)color.toArray(rgb,i);
    g.setAttribute('color',new T.BufferAttribute(rgb,3));
    g.deleteAttribute('uv');
    list.push(g);
  }
  function box(c,x,y,z,w,h,d,rx=0){
    add(new T.BoxGeometry(w,h,d).rotateX(rx),c,x,y,z);
  }
  function loft(c,sections){
    const p=[],idx=[];
    for(const [z,w,b,t,roof=w*.94] of sections){
      const k=p.length/3, r=Math.min(.09,(t-b)*.22);
      for(const [x,y] of [[-w+r,b],[w-r,b],[w,b+r],[roof,t-r],[roof-r,t],[-roof+r,t],[-roof,t-r],[-w,b+r]])p.push(x,y,z);
      if(k)for(let j=0;j<8;j++){
        const a=k+j,b=k+(j+1)%8;
        idx.push(a-8,b-8,a,b-8,b,a);
      }
    }
    const n=p.length/3-8;
    for(let j=1;j<7;j++)idx.push(0,j+1,j,n,n+j,n+j+1);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setIndex(idx);
    const flat=g.toNonIndexed();flat.computeVertexNormals();add(flat,c);
  }
  function join(){return T.mergeGeometries(list.splice(0));}
  for(const [r,d,c] of [[1,.59,black],[.66,.61,chrome],[.51,.63,0x354459],[.21,.66,chrome]]){
    add(new T.CylinderGeometry(r,r,d,20).rotateZ(Math.PI/2),c);
  }
  for(let j=0;j<5;j++)box(chrome,0,0,0,.65,.09,1.12,j*Math.PI/5);
  const wheel=join();
  const models=[];
  for(const [name,paint,w,l,h,r] of fleetSpecs){
    const bus=name==='Bus',truck=name==='Truck',suv=name==='SUV',police=name==='Police';
    const belt=bus?1.35:truck?1.42:suv?1.16:1.01;
    const end=truck?l-2.19:-l;
    const axle=l*(bus?.62:.66);
    const rear=bus||suv?end+.04:end+.73,front=bus?l-.05:l-.78;
    box(black,0,.37,0,w*1.76,.35,2*l-.32);
    loft(paint,[[end,w*.91,.4,belt-.1],[end+.19,w,.31,belt],[l-.35,w,.28,belt],[l,w*.91,.36,belt-(truck||bus?.08:.16)]]);
    if(truck){
      box(0xe2e6e4,0,1.89,-1.2,2*w,2.49,2*l-2.41);
      for(const s of [-1,1]){
        for(let z=-l+.21;z<end-.13;z+=.27)box(chrome,s*w,1.94,z,.03,2.25,.035);
        box(0xab2530,s*w,.79,-1.2,.035,.082,2*l-2.4);
        box(black,s*.49,1.89,-l,.038,2.3,.044);
      }
    }
    const top=truck?h-.42:h, slope=bus||truck?.145:.63,back=suv||bus||truck?.13:.58;
    const nose=truck?l-.04:front;
    loft(glass,[[rear,w*.91,belt-.095,belt+.02],[rear+back,w*.93,belt-.095,top-.06,w*.81],
      [nose-slope,w*.93,belt-.095,top-.06,w*.81],[nose,w*.9,belt-.095,belt+.03]]);
    box(paint,0,top-.045,(rear+back+nose-slope)/2,w*1.62,.105,nose-slope-rear-back+.12);
    if(bus)box(0x8594a3,0,h+.095,-.73,1.62,.19,2.23);
    for(const s of [-1,1]){
      for(let i=0;i<=(bus?8:2);i++){
        const z=rear+back+(nose-slope-rear-back)*i/(bus?8:2);
        box(i===0||i===(bus?8:2)?paint:black,s*w*.87,(top+belt)/2,z,.18,top-belt,.08);
      }
      if(!truck){
        box(police?0xffffff:bus?0x11768d:paint,s*(w-.012),belt-.28,0,.045,.432,bus?2*l-.58:2.46);
        for(const z of [-.97,.21])box(chrome,s*(w+.013),belt-.149,z,.027,.044,.19);
      }
      if(bus)for(const z of [l-1.07,-.87]){
        box(black,s*(w+.014),1.5,z,.04,2.39,1.04);
        for(const dz of [-.24,.24])box(0x406079,s*(w+.04),1.62,z+dz,.023,1.89,.38);
      }
      if(suv)box(black,s*.657,h+.061,-.28,.072,.085,2.31);
      box(black,s*(w+.031),belt+.11,nose-.19,.23,.134,.18);
      for(const z of [-axle,axle]){
        add(new T.TorusGeometry(r+.038,.041,5,16,Math.PI).rotateY(Math.PI/2),black,s*w,r,z);
      }
      box(0xf5ffff,s*w*.68,belt-.32,l,.46,.14,.054);
      box(0xbe1926,s*w*.72,belt-.34,-l,.35,.183,.06);
      box(0xff9423,s*w*.865,belt-.32,l+.02,.075,.138,.052);
      if(police)box(s>0?0x168aff:0xe32a29,s*.302,h+.108,0,.56,.14,.21);
    }
    for(const s of [-1,1])box(black,0,.4,s*l,w*1.76,.111,.09);
    box(black,0,belt-.33,l,.81,.279,.064);
    for(let i=-1;i<=1;i++)box(chrome,0,belt-.33+.073*i,l+.036,.787,.016,.014);
    box(0xeaa638,0,.51,-l-.035,.456,.147,.023);
    if(name==='Taxi'){
      box(black,0,h+.109,0,.81,.208,.244);
      box(0xffdb66,0,h+.11,.126,.69,.138,.02);
      for(const s of [-1,1])for(let i=0;i<14;i++)box(black,s*(w+.018),belt-.21+.067*(i%2),i*.147-.95,.02,.074,.14);
    }
    models.push({name,w,l,h,r,axle,geometry:join(),material:bodyMat});
  }
  return {wheel,models,bodyMat};
}

function createTraffic({T,scene,hero,fleet,glowMap,register,burst,alarm}) {
  const cars=[],routes=[],batches=[],part=new T.Object3D(),root=new T.Object3D();
  const {sin,cos,PI}=Math;
  const radius=5.45, half=21.45, straight=2*(half-radius),quarter=straight+radius*PI/2;
  const length=4*quarter;
  function batch(geo,mat,count){
    const o=new T.InstancedMesh(geo,mat,count);
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    o.frustumCulled=false;o.receiveShadow=true;scene.add(o);batches.push(o);return o;
  }
  // 隔一个街区布置闭环，不同线路没有交叉的行车轨迹。
  for(let x=-216;x<=216;x+=96)for(let z=-216;z<=216;z+=96){
    const route=[];
    for(let j=0;j<4;j++){
      const id=cars.length,model=fleet.models[(id+routes.length)%6];
      const car={id,x:0,z:0,traffic:true,model,cx:x,cz:z,bounds:[],route,
        start:j*quarter+(routes.length*13+14)%quarter,cruise:6+(id*7%11)*.43};
      cars.push(car);route.push(car);
    }
    routes.push(route);
  }
  for(const m of fleet.models)m.batch=batch(m.geometry,m.material,cars.length);
  const wheels=batch(fleet.wheel,fleet.bodyMat,cars.length*4);
  const shadows=batch(new T.PlaneGeometry().rotateX(-PI/2),new T.MeshBasicMaterial({
    color:0x11131d,map:glowMap,transparent:true,opacity:.83,depthWrite:false}),cars.length);
  const up=new T.Vector3(0,1,0),p=new T.Vector3();
  function locate(c){
    const sector=Math.floor(c.path/quarter),a=sector*PI/2;
    const u=c.path-sector*quarter,t=Math.max(0,(u-straight)/radius);
    const x=Math.min(straight,u)-straight/2+radius*sin(t),z=-half+radius*(1-cos(t));
    c.x=c.cx+x*cos(a)-z*sin(a);c.z=c.cz+x*sin(a)+z*cos(a);
    c.yaw=PI/2-a-t;c.turn=t>0;
    const {w,l,h}=c.model;
    c.width=Math.abs(w*cos(c.yaw))+Math.abs(l*sin(c.yaw));
    c.depth=Math.abs(l*cos(c.yaw))+Math.abs(w*sin(c.yaw));
    register(c,c.width,c.depth,c.hp>0?h:0);
  }
  function hit(c,energy){
    if(c.hp<=0)return;
    c.hp=Math.max(0,c.hp-energy);c.speed=0;
    p.set(c.x,.93,c.z);
    burst(p,up,c.hp?40:195,c.hp?'dust':'blast');
    alarm(p,24);
    if(!c.hp)locate(c);
  }
  function draw(c){
    const m=c.model;
    root.position.set(c.x,0,c.z); root.rotation.set(0,c.yaw,c.hp<320?.082:0);root.updateMatrix();
    m.batch.setMatrixAt(m.batch.count,root.matrix);
    m.batch.setColorAt(m.batch.count++,tint.setHex(c.hp<320?0x6b5c56:0xffffff));
    part.position.set(c.x,.025,c.z);part.rotation.set(0,c.yaw,0);part.scale.set(m.w*3.3,1,m.l*2.59);part.updateMatrix();
    shadows.setMatrixAt(shadows.count++,part.matrix);
    part.scale.setScalar(m.r);
    for(const side of [-1,1])for(const end of [-1,1]){
      part.position.set(side*(m.w-.063),m.r,m.axle*end);
      part.rotation.set(c.spin,end===1?c.steer:0,0,'YXZ');
      part.updateMatrix();
      wheels.setMatrixAt(wheels.count++,part.matrix.premultiply(root.matrix));
    }
  }
  const tint=new T.Color();
  function update(dt,quality=3){
    for(const b of batches)b.count=0;
    for(const c of cars){
      if(!c.hp)continue;
      let space=length;
      for(const other of c.route){
        if(c===other || !other.hp)continue;
        space=Math.min(space,(other.path-c.path+length)%length-other.model.l-c.model.l-2.8);
      }
      // 用车头方向投影判断玩家是否在同一条车道，停车给玩家让行。
      const dx=hero.position.x-c.x,dz=hero.position.z-c.z,dist2=dx*dx+dz*dz;
      const along=dx*sin(c.yaw)+dz*cos(c.yaw);
      if(hero.position.y<c.model.h && Math.abs(dx*cos(c.yaw)-dz*sin(c.yaw))<c.model.w+.96 && along>0)
        space=Math.min(space,along-c.model.l-1.26);
      const speed=Math.min(c.cruise*(c.hp<320?.34:1),c.turn?4.6:12,Math.max(0,space*.86));
      c.speed+=T.MathUtils.clamp(speed-c.speed,-13*dt,3.2*dt);
      const step=Math.max(0,Math.min(space,c.speed*dt));
      c.path=(c.path+step)%length;c.spin=(c.spin+step/c.model.r)%(2*PI);
      c.steer=T.MathUtils.damp(c.steer,c.turn?-.47:0,12,dt);
      locate(c);
      if(dist2+hero.position.y**2<(70+26*quality)**2)draw(c);
    }
    for(const b of batches){
      b.instanceMatrix.needsUpdate=true;
      if(b.instanceColor)b.instanceColor.needsUpdate=true;
    }
  }
  function reset(){
    for(const c of cars){
      c.hp=320;c.path=c.start;c.spin=c.steer=0;c.speed=c.cruise;c.hit=hit;locate(c);
    }
    update(0);
  }
  reset();
  return {cars,fleet,update,reset};
}
