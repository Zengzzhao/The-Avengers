// 每栋楼保留合批前的顶点范围和附属物矩阵。只更新正在倒塌的楼。
function createDamageSystem({T,scene,blocks,objects,curb,impact,audio,hero,texture,refresh}) {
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
  const fragments=instances(new T.BoxGeometry(),new T.MeshLambertMaterial(),420);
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
  // 持久废墟和短命碎屑分开，连续射击不会冲掉已经倒塌的地基。
  const ruins=instances(new T.BoxGeometry(),new T.MeshLambertMaterial(),objects.length*18);
  ruins.receiveShadow=true;
  function rubble(o) {
    const b=o.bounds[0];
    for(let i=0;i<(o.car?5:18);i++) {
      const w=o.car ? .45 : 3;
      dummy.position.set(o.x+(rnd()-.5)*b.w*1.6,o.car ? .14 : .29,o.z+(rnd()-.5)*b.d*1.6);
      dummy.rotation.set((rnd()-.5)*.44,rnd()*6,(rnd()-.5)*.46);
      dummy.scale.set(w*(1+rnd()),w*.28,w*(.5+rnd()));
      dummy.updateMatrix();
      ruins.setMatrixAt(ruins.count,dummy.matrix);
      ruins.setColorAt(ruins.count++,color.set(o.car?0x282329:i%2?0x605952:0x82796e));
    }
    ruins.instanceMatrix.needsUpdate=ruins.instanceColor.needsUpdate=true;
  }
  function transform(o,k) {
    const drop=(o.height||0)*k, lean=Math.sin(k*Math.PI)*.048;
    const sink=y=>Math.max(0,y-drop);
    for(const {wall,start,end} of o.walls) {
      const attr=wall.position, base=wall.base;
      const lo=base[start*3+1], hi=base[(start+2)*3+1];
      // 切去沉入地面的楼层，保留上方窗格原有的高度和比例。
      const cut=1-(sink(hi)-sink(lo))/(hi-lo);
      for(let i=start;i<end;i++) {
        const y=sink(base[i*3+1]);
        attr.setXYZ(i,base[i*3]+lean*y,y,base[i*3+2]);
        if(i%4<2) wall.uv.setY(i,cut*wall.originalUV[(i+2)*2+1]);
      }
      wall.uv.needsUpdate=attr.needsUpdate=true;
    }
    for(const entry of o.parts) {
      const [matrix,,original]=entry;
      matrix.copy(original);
      const e=matrix.elements;
      entry.removed=k===1 || (entry.shadow && k>0);
      if (entry.removed) matrix.makeScale(0,0,0);
      else if (o.car) {
        const t=Math.sin(Math.PI*k);
        matrix.makeRotationZ(k*4.4).multiply(original);
        matrix.setPosition(o.x+t*1.2,original.elements[13]+t*3.2,o.z);
      } else {
        const half=Math.abs(e[5])*.5;
        const top=sink(e[13]+half), bottom=sink(e[13]-half);
        e[13]=(top+bottom)*.5;
        e[12]+=e[13]*lean;
        e[5]=top-bottom;
        if(top===0) {
          entry.removed=true;
          matrix.makeScale(0,0,0);
        }
      }
      if (entry.batch && entry.slot>=0) {
        entry.batch.setMatrixAt(entry.slot,matrix);
        entry.batch.instanceMatrix.needsUpdate=true;
      }
    }
    for(const b of o.bounds) {
      b.h=b.box.max.y=o.car && k>0?0:sink(b.height);
      b.x=o.x+lean*b.h*.5;
      b.box.min.x=b.x-b.w;
      b.box.max.x=b.x+b.w;
    }
  }
  function strike(surface,kind) {
    const {object:o,p,normal}=surface;
    const heavy=kind==='beam'||kind==='missile';
    const damage={beam:170,missile:110,hand:25,enemy:8}[kind];
    if(o && !o.falling) o.hp-=damage;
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
    if (!destroyed) return;
    o.falling=true;
    o.age=0;
    falling.add(o);
    redrawMarks();
    if (o.car) mark({p:new T.Vector3(o.x,0,o.z),normal:up},5.4);
  }
  function update(dt) {
    lamp.intensity*=Math.exp(-dt*12);
    for(const o of falling) {
      const duration=o.car ? .86 : 2.35, prev=o.age;
      o.age+=dt;
      const t=Math.min(1,o.age/duration);
      transform(o,o.car?t:t*t);
      if (!o.car && Math.floor(o.age*12)!==Math.floor(prev*12)) {
        const b=o.bounds[0], a=rnd()*Math.PI*2;
        const p=new T.Vector3(o.x+Math.cos(a)*b.w,1+rnd()*Math.min(7,b.h*.4),o.z+Math.sin(a)*b.d);
        plume(p,12+t*10);
        burst(p,5,.75);
      }
      if (t===1) {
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
      if (o.falling) transform(o,0);
      o.falling=false;
      o.hp=o.car?50:150;
    }
    falling.clear();
    for(const o of smoke) o.visible=false;
    for(const a of rocks) a.life=0;
    decals.length=fragments.count=rim.count=marks.count=ruins.count=lamp.intensity=0;
    refresh();
  }
  return {trace,strike,update,reset};
}
