// 每栋楼保留合批前的顶点范围和附属物矩阵。只更新正在倒塌的楼。
function createDamageSystem({T,scene,blocks,objects,curb,impact,audio,hero,texture,refresh,crowd}) {
  const ray = new T.Ray(), point = new T.Vector3(), up = new T.Vector3(0,1,0);
  const falling = new Set(), dummy = new T.Object3D(), color = new T.Color();
  const rnd = Math.random;
  const lamp = new T.PointLight(0xff9b40,0,21);
  scene.add(lamp);

  // 取线段上最近的表面。摄像机瞄准、光束和高速弹体使用相同的遮挡规则。
  function trace(origin,dir,limit) {
    ray.set(origin,dir);
    let nearest = null;
    if (dir.y<0) {
      let t = -origin.y/dir.y;
      if (t>=0 && t<=limit+.16/-dir.y) {
        ray.at(t,point);
        t = (curb(point)-origin.y)/dir.y;
        if (t>=0 && t<=limit) {
          limit=t;
          nearest={p:ray.at(t,new T.Vector3()),normal:up,distance:t};
        }
      }
    }
    for (const b of blocks) {
      if (!b.h || Math.abs(origin.x-b.x)>b.w+limit || Math.abs(origin.z-b.z)>b.d+limit) continue;
      if (!ray.intersectBox(b.box,point)) continue;
      const distance=point.distanceTo(origin);
      if (distance>limit) continue;
      limit=distance;
      const normal = new T.Vector3();
      if (Math.abs(point.y-b.h)<.001) normal.y=1;
      else if (Math.abs(Math.abs(point.x-b.x)-b.w)<.001) normal.x=Math.sign(point.x-b.x);
      else normal.z=Math.sign(point.z-b.z);
      nearest={p:point.clone(),normal,distance,object:b.owner};
    }
    return nearest;
  }

  const scorch = texture(256,256,c=>{
    c.translate(128,128);
    const g=c.createRadialGradient(0,0,0,0,0,122);
    for(const [r,v] of [[0,'#090707'],[.31,'#151215'],[.39,'#655247'],[.47,'#211d1bef'],[.87,'#1815163a'],[1,'#14121000']]) g.addColorStop(r,v);
    c.fillStyle=g;
    c.fillRect(-128,-128,256,256);
    for(let j=0;j<21;j++) {
      c.rotate(rnd()*.65);
      c.beginPath();
      c.moveTo(0,0);
      for(let x=25;x<65+rnd()*60;x+=7) c.lineTo(x,rnd()*16-8);
      c.strokeStyle='#151417df';
      c.lineWidth=.6+rnd()*2.6;
      c.stroke();
    }
    for(let i=0;i<1000;i++) {
      const a=rnd()*Math.PI*2,r=34+rnd()*73;
      c.fillStyle=i%4?'#12101180':'#b6ada874';
      c.fillRect(Math.cos(a)*r,Math.sin(a)*r,1+rnd()*3,2);
    }
  });
  function instances(geometry,material,count) {
    const batch=new T.InstancedMesh(geometry,material,count);
    batch.count=0;
    batch.frustumCulled=false;
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(batch);
    return batch;
  }
  const marks=instances(new T.PlaneGeometry(),new T.MeshBasicMaterial({
    map:scorch,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2
  }),128);
  // 弹坑边缘由不规则的沥青断片组成，位移很小，玩家仍能从上面走过。
  const rim=instances(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial(),128*13);
  const decals=[], front=new T.Vector3(0,0,1);
  function redrawMarks() {
    marks.count=rim.count=0;
    for(const d of decals) if (!d.object?.falling) marks.setMatrixAt(marks.count++,d.matrix);
    marks.instanceMatrix.needsUpdate=true;
    for(const d of decals) if(d.ring) {
      for(const [matrix,tint] of d.ring) {
        rim.setMatrixAt(rim.count,matrix);
        rim.setColorAt(rim.count++,color.set(tint));
      }
    }
    rim.instanceMatrix.needsUpdate=true;
    if (rim.instanceColor) rim.instanceColor.needsUpdate=true;
  }
  function mark({p,normal,object},size) {
    dummy.position.copy(p).addScaledVector(normal,.02);
    dummy.quaternion.setFromUnitVectors(front,normal);
    dummy.rotateZ(rnd()*6.28);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    if (decals.length===128) decals.shift();
    const decal={object,matrix:dummy.matrix.clone()};
    decals.push(decal);
    if(!object) {
      decal.ring=[];
      for(let i=0;i<13;i++) {
        const angle=(i+rnd()*.58)*Math.PI*2/13, radius=size*(.16+rnd()*.087);
        const x=p.x+Math.cos(angle)*radius,z=p.z+Math.sin(angle)*radius;
        dummy.position.set(x,curb({x,z})+.022,z);
        dummy.rotation.set(rnd()*.38,-angle,(rnd()-.5)*.93);
        dummy.scale.set(size*.062,size*.031,size*(.038+.038*rnd()));
        dummy.updateMatrix();
        decal.ring.push([dummy.matrix.clone(),i%3?0x39373a:0x605956]);
      }
    }
    redrawMarks();
  }

  const dustMap=texture(128,128,c=>{
    for (let i=0;i<68;i++) {
      const a=rnd()*6.28,r=rnd()*38,x=64+r*Math.cos(a),y=64+r*Math.sin(a);
      const g=c.createRadialGradient(x,y,0,x,y,24);
      g.addColorStop(0,'#fffc'); g.addColorStop(1,'#fff0');
      c.fillStyle=g; c.fillRect(x-24,y-24,48,48);
    }
  });
  const smoke=Array.from({length:52},()=>{
    const o=new T.Sprite(new T.SpriteMaterial({map:dustMap,transparent:true,depthWrite:false,fog:false}));
    o.visible=false;
    scene.add(o);
    return o;
  });
  let nextSmoke=0, nextRock=0;
  function plume(p,size,fire=false) {
    const o=smoke[nextSmoke++%smoke.length];
    o.position.copy(p);
    o.material.rotation=rnd()*6;
    o.material.color.set(fire?0x443938:0xb3a290);
    o.material.opacity=.6;
    o.size=size;
    o.life=o.total=1.3+rnd()*1.7;
    o.scale.setScalar(size*.25);
    o.visible=true;
  }
  const fragments=instances(new T.DodecahedronGeometry(.68,0),new T.MeshLambertMaterial({flatShading:true}),420);
  const rocks=Array.from({length:420},()=>({p:new T.Vector3(),v:new T.Vector3(),life:0}));
  function burst(p,count,size) {
    for (let i=0;i<count;i++) {
      const a=rocks[nextRock++%rocks.length];
      a.p.copy(p);
      a.v.set(rnd()-.5,rnd()*.83+.14,rnd()-.5).multiplyScalar(6+rnd()*9);
      a.size=size*(.32+rnd()*.89);
      a.angle=rnd()*6;
      a.color=[0x453934,0x767371,0x494b53,0x29262a,0x86796b][i%5];
      a.life=3+rnd()*3;
      a.rest=false;
    }
  }
  // 废墟按街区预留槽位，主体断面、钢梁和外抛的楼板保留至重新部署。
  const ruins=instances(new T.BoxGeometry(),new T.MeshLambertMaterial(),objects.length*64);
  ruins.receiveShadow=ruins.castShadow=true;
  // 在每段的接地点放置带缺口的混凝土墙片和外露钢筋。
  const profile=new T.Shape();
  profile.moveTo(-.5,0);
  for(const [x,y] of [[.5,0],[.5,.38],[.33,.47],[.35,.74],[.19,.68],[.08,.96],[-.15,.79],[-.22,.47],[-.5,.55]])profile.lineTo(x,y);
  profile.closePath();
  const broken=new T.ExtrudeGeometry(profile,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
  const shards=instances(broken,new T.MeshLambertMaterial(),objects.length*32);
  const bars=instances(new T.CylinderGeometry(.045,.045,1,6),new T.MeshLambertMaterial({color:0x433633}),objects.length*96);
  shards.castShadow=shards.receiveShadow=true;
  const rod=new T.Object3D();
  function leaveWall(p,part,o) {
    const yaw=(o.alongX?Math.PI/2:0)+(rnd()-.5)*.66;
    dummy.rotation.set(-part.s*(.55+rnd()*.85),yaw,0,'YXZ');
    dummy.position.set(p.x,curb(p)-.06,p.z);
    dummy.scale.set(3+rnd()*4,1.6+rnd()*3.1,.35+rnd()*.4);
    dummy.updateMatrix();
    shards.setMatrixAt(shards.count,dummy.matrix);
    shards.setColorAt(shards.count++,color.set(rnd()<.5?0x736964:0x5f5953));
    shards.instanceMatrix.needsUpdate=shards.instanceColor.needsUpdate=true;
    for(let i=-1;i<=1;i++){
      rod.position.set(i*.21,.82,0).applyMatrix4(dummy.matrix);
      rod.quaternion.copy(dummy.quaternion);
      rod.rotateZ((rnd()-.5)*.8);
      rod.scale.set(1,dummy.scale.y*.74,1);
      rod.updateMatrix();
      bars.setMatrixAt(bars.count++,rod.matrix);
    }
    bars.instanceMatrix.needsUpdate=true;
  }
  function rubble(o) {
    const b=o.bounds[0],alongX=o.alongX;
    const slab=(x,y,z,w,h,d,tilt,tint,yaw)=>{
      dummy.position.set(x,y,z);
      dummy.rotation.set((rnd()-.5)*.24,yaw,tilt,'YXZ');
      dummy.scale.set(w,h,d);
      dummy.updateMatrix();
      ruins.setMatrixAt(ruins.count,dummy.matrix);
      ruins.setColorAt(ruins.count++,color.set(tint));
    };
    for(let i=0;i<(o.car?6:64);i++){
      if(o.car){
        slab(o.x+(rnd()-.5)*b.w*1.5,.17,o.z+(rnd()-.5)*b.d*1.6,.86,.38,.5,.28,0x24252a,rnd()*6);
        continue;
      }
      const s=i%2?1:-1,core=i<20,beam=i%5===0;
      const half=alongX?b.w:b.d;
      const offset=s*(core?rnd()*half:half-4+rnd()*16);
      const cross=(rnd()-.5)*(alongX?b.d:b.w)*1.86;
      const x=o.x+(alongX?offset:cross),z=o.z+(alongX?cross:offset);
      const length=beam?6+rnd()*4:2+rnd()*5;
      const thickness=beam ? .26 : core?1+rnd()*2:.32+rnd()*.53;
      const slope=(rnd()-.5)*(core?1.3:.55);
      const rise=(core?rnd()*1.4:0)+thickness*.36+Math.abs(Math.sin(slope))*length*.23;
      slab(x,curb({x,z})+rise,z,length,thickness,beam ? .3 : 1.2+rnd()*2.8,slope,
        beam?0x362d28:[0x656059,0x998d7e,0x484644,0x746655][i%4],rnd()*Math.PI);
    }
    ruins.instanceMatrix.needsUpdate=ruins.instanceColor.needsUpdate=true;
  }

  // 完整建筑沿用静态合批，破坏瞬间才按实际退台和层高切出左右两列楼段。
  function wallsVisible(o,visible) {
    for(const {wall,start,end} of o.walls) {
      if(visible) wall.position.array.set(wall.base.subarray(start*3,end*3),start*3);
      else wall.position.array.fill(0,start*3,end*3);
      wall.position.needsUpdate=true;
    }
  }
  function releasePiece(part) {
    if(!part.mesh) return;
    scene.remove(part.mesh);
    part.mesh.geometry.dispose();
    part.mesh=null;
  }
  function fracture(o,normal,p) {
    o.alongX=normal.x!==0 || (normal.z===0 && Math.abs(p.x-o.x)>Math.abs(p.z-o.z));
    const side=o.alongX?normal.x:normal.z;
    o.pieces=[];
    wallsVisible(o,false);
    for(const range of o.walls) {
      const {width,depth,height,bottom,wall}=range;
      const count=Math.max(1,Math.round(height/11)),h=height/count;
      const w=o.alongX?width/2:width,d=o.alongX?depth:depth/2;
      for(let j=0;j<count;j++) for(const s of [-1,1]) {
        const y=bottom+h*(j+.5);
        const center=new T.Vector3(o.x+(o.alongX?s*w/2:0),y,o.z+(o.alongX?0:s*d/2));
        const geo=new T.BoxGeometry(w,h,d), uv=geo.attributes.uv;
        const colors=[],tint=new T.Color(range.color);
        for(let i=0;i<uv.count;i++){
          const face=Math.floor(i/4),cap=face===2||face===3;
          const inner=o.alongX?face===(s>0?1:0):face===(s>0?5:4);
          const light=(cap||inner) ? .24 : .48+.32*y/o.height;
          colors.push(tint.r*light,tint.g*light,tint.b*light);
          const cols=bottom===0?8:16,rows=bottom===0?8:10;
          uv.setXY(i,cap||inner?0:uv.getX(i)*(face<2?d:w)/(2*cols),
            cap||inner?0:(uv.getY(i)+j)*h/(3.4*rows));
        }
        geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
        const mesh=new T.Mesh(geo,wall.material);
        mesh.castShadow=mesh.receiveShadow=true;
        mesh.position.copy(center);
        scene.add(mesh);
        const delay=.15+y/o.height*.46+(side===s?0:.14)+rnd()*.12;
        const half=o.alongX?w/2:d/2;
        const flight=Math.sqrt(2*y/15);
        const shift=Math.min(27-half,half+4+y*.15)*(side===s?1:.87);
        o.pieces.push({mesh,center,delay,half,h,s,flight,shift,twist:(rnd()-.5)*.45,
          transform:new T.Matrix4(),fromCenter:new T.Matrix4().makeTranslation(-center.x,-center.y,-center.z)});
      }
    }
    for(const entry of o.parts) {
      const v=entry[2].elements;
      const s=(o.alongX?v[12]-o.x:v[14]-o.z)<0?-1:1;
      let nearest=Infinity;
      for(const part of o.pieces) if(part.s===s && Math.abs(v[13]-part.center.y)<nearest) {
        entry.piece=part;
        nearest=Math.abs(v[13]-part.center.y);
      }
      // 跨越多个断面的整根立柱、屋面等在开裂后解体。
      entry.spans=Math.max(Math.abs(v[0]),Math.abs(v[5]),Math.abs(v[10]))>18;
    }
  }
  function animatePieces(o) {
    let height=0;
    for(const part of o.pieces) {
      const {mesh,center,delay,s,half,h,flight,shift}=part;
      if(!mesh)continue;
      const t=Math.max(0,o.age-delay),k=Math.min(1,t/flight);
      const theta=k*k*1.53;
      const offset=s*shift*k*(.42+.58*k);
      const p=mesh.position.copy(center);
      p.y-=7.5*t*t;
      if(o.alongX)p.x+=offset;
      else p.z+=offset;
      mesh.rotation.set(o.alongX?0:s*theta,part.twist*k,o.alongX?-s*theta:0,'YXZ');
      const extent=half*Math.sin(theta)+h*.5*Math.cos(theta);
      if(t>0 && p.y<=extent+.02) {
        p.y=curb(p)+.5;
        leaveWall(p,part,o);
        crowd.alarm(p,24);
        plume(p,Math.min(25,9+h));
        burst(p,13,1.12);
        if(h>6)audio.play('slam',hero.position.distanceTo(p));
        releasePiece(part);
      } else {
        mesh.updateMatrix();
        part.transform.multiplyMatrices(mesh.matrix,part.fromCenter);
        height=Math.max(height,p.y+extent);
      }
    }
    return height;
  }
  function transform(o,k) {
    const height=o.car?0:k===0?o.height:animatePieces(o);
    for(const entry of o.parts) {
      const [matrix,,original]=entry;
      matrix.copy(original);
      entry.removed=false;
      if(k===0) {
        entry.piece=null;
      } else if(o.car) {
        const t=Math.sin(Math.PI*k);
        entry.removed=entry.shadow||k===1;
        matrix.makeRotationZ(k*4.4).multiply(original);
        matrix.setPosition(o.x+t*1.2,original.elements[13]+t*3.2,o.z);
      } else {
        entry.removed=!entry.piece.mesh || (entry.spans && o.age>entry.piece.delay+.22);
        if(!entry.removed) matrix.premultiply(entry.piece.transform);
      }
      if(entry.removed)matrix.makeScale(0,0,0);
      if (entry.batch && entry.slot>=0) {
        entry.batch.setMatrixAt(entry.slot,matrix);
        entry.batch.instanceMatrix.needsUpdate=true;
      }
    }
    for(const b of o.bounds) {
      const top=k===0?b.height:Math.min(b.height,height);
      b.h=b.box.max.y=top>b.bottom?top:0;
    }
    return height;
  }
  // 用头、翼尖和脊节的接触球检测撞楼。复合楼体首次命中就进入坍塌流程。
  function ram(center,radius) {
    for(const b of blocks) {
      if(!b.h || b.owner.falling || Math.abs(center.x-b.x)>b.w+radius ||
         Math.abs(center.z-b.z)>b.d+radius || center.y>b.h+radius || center.y<b.bottom-radius) continue;
      b.box.clampPoint(center,point);
      if(point.distanceToSquared(center)>radius*radius)continue;
      const normal=new T.Vector3().subVectors(center,point);
      if(Math.abs(normal.x)>Math.abs(normal.z))normal.set(Math.sign(normal.x),0,0);
      else if(normal.z)normal.set(0,0,Math.sign(normal.z));
      else normal.set(0,1,0);
      strike({object:b.owner,p:point.clone(),normal},'ram');
    }
  }
  function strike(surface,kind) {
    const {object:o,p,normal}=surface;
    const isWeb=kind==='web'||kind==='webHoming'||kind==='webStrike';
    if (isWeb) {
      // 蜘蛛侠的蛛丝绝不破坏大楼或引爆车辆：只溅起轻白丝屑与微声效！
      impact(p,false,true);
      lamp.position.copy(p).addScaledVector(normal,1);
      lamp.intensity=18;
      audio.play('thwip',hero.position.distanceTo(p));
      return;
    }
    const heavy=kind==='beam'||kind==='missile'||kind==='ram';
    const damage={ram:360,beam:360,missile:120,hand:32,enemy:0}[kind]||0;
    if(o && !o.falling && damage>0) o.hp-=damage;
    const destroyed=o && !o.falling && o.hp<=0;
    const big=heavy||destroyed;
    impact(p,big);
    lamp.position.copy(p).addScaledVector(normal,1);
    lamp.intensity=big?460:64;
    const distance=hero.position.distanceTo(p);
    audio.play(destroyed&&!o.car?'collapse':big?'boom':'hit',distance);
    if(!o?.car && !o?.falling) mark(surface,heavy?6.7:kind==='enemy'?1.2:2.35);
    plume(p,big?5:1.55,!!o?.car);
    burst(p,big?23:6,big ? .44 : .14);
    crowd.alarm(p,destroyed&&!o.car?48:big?25:11);
    if (!destroyed) return;
    o.falling=true;
    o.age=0;
    if(!o.car)fracture(o,normal,p);
    falling.add(o);
    redrawMarks();
    if (o.car) mark({p:new T.Vector3(o.x,0,o.z),normal:up},5.4);
  }
  function update(dt) {
    lamp.intensity*=Math.exp(-dt*12);
    for(const o of falling) {
      const prev=o.age;
      o.age+=dt;
      const k=o.car?Math.min(1,o.age/.86):1;
      const remaining=transform(o,k);
      if(!o.car && Math.floor(prev*8)!==Math.floor(o.age*8)) {
        const part=o.pieces.find(piece=>piece.mesh && o.age>piece.delay);
        if(part) {
          const p=part.mesh.position.clone();
          p.y-=part.h*.38;
          plume(p,9);burst(p,6,.68);
        }
      }
      if (k===1 && remaining===0) {
        falling.delete(o);
        rubble(o);
        for(let i=0;i<8;i++) {
          const r=o.car?1:13;
          plume(new T.Vector3(o.x+Math.cos(i*.79)*r,1,o.z+Math.sin(i*.79)*r),r+5,o.car);
        }
        refresh();
      }
    }
    for(const o of smoke) if (o.visible) {
      o.life-=dt;
      if(o.life<=0) { o.visible=false; continue; }
      const k=o.life/o.total;
      o.position.y+=dt*(1+o.size*.12);
      o.position.x+=dt*.56;
      o.scale.setScalar(o.size*(1.28-k));
      o.material.opacity=.56*k;
    }
    fragments.count=0;
    for(const a of rocks) {
      if(a.life<=0) continue;
      a.life-=dt;
      if (!a.rest) {
        a.v.y-=23*dt;
        a.p.addScaledVector(a.v,dt);
        a.angle+=dt*8;
        const floor=curb(a.p)+a.size*.21;
        if(a.p.y<floor) {
          a.p.y=floor;
          a.v.multiplyScalar(.46);
          a.v.y*=-.63;
          if(a.v.y<1.4) a.rest=true;
        }
      }
      dummy.position.copy(a.p);
      dummy.rotation.set(a.angle,a.angle*.7,a.angle*.3);
      const s=a.size*Math.min(1,Math.max(0,a.life)*2);
      dummy.scale.set(s*1.35,s*.54,s);
      dummy.updateMatrix();
      fragments.setMatrixAt(fragments.count,dummy.matrix);
      fragments.setColorAt(fragments.count++,color.set(a.color));
    }
    fragments.instanceMatrix.needsUpdate=true;
    if(fragments.instanceColor) fragments.instanceColor.needsUpdate=true;
  }
  function reset() {
    for(const o of objects) {
      if (o.falling) {
        transform(o,0);
        if(o.pieces) {
          for(const part of o.pieces)releasePiece(part);
          o.pieces=null;
          wallsVisible(o,true);
        }
      }
      o.falling=false;
      o.hp=o.car?100:360;
    }
    falling.clear();
    for(const o of smoke) o.visible=false;
    for(const a of rocks) a.life=0;
    shards.count=bars.count=0;
    decals.length=fragments.count=rim.count=marks.count=ruins.count=lamp.intensity=0;
    refresh();
  }
  function blast(p,size){
    lamp.position.copy(p);
    lamp.intensity=850*size;
    burst(p,16,.25*size);
    for(let i=0;i<4;i++){
      const offset=new T.Vector3(rnd()-.5,rnd(),rnd()-.5).multiplyScalar(size*1.6);
      plume(p.clone().add(offset),size*(3+rnd()*3),true);
    }
  }
  function touchDown(p,size,support){
    plume(p,2+size*3);
    burst(p,Math.round(5+size*8),size*.23);
    if(!support)mark({p,normal:up},Math.min(5.4,2.9*size));
  }
  return {trace,strike,ram,update,reset,blast,touchDown};
}
