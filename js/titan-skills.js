// Titan_Clean_02 的演示帧从 0 开始。这里只使用模拟时钟，不依赖渲染帧率。
function createTitanSkills({T,model,enemy,hero,chest,damage,blocked,move,curb,destination,arena,warn,
  add,line,align,zone,portal,ring,shell,flash,impact,audio,hurt,history,buildings,announce}) {
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const up=v(0,1,0), pos=enemy.g.position, center=()=>pos.clone().add(v(0,2.2));
  const ice=0x64e6ff, blue=0x508aff, purple=0xca68ff, red=0xff394c;
  const green=0x41ffa2, gold=0xffdf53, orange=0xff8137, white=0xfffaff;
  const colors=[blue,gold,red,purple,green,orange];
  const rock=new T.IcosahedronGeometry(1,0);
  const arc=new T.TorusGeometry(1,.034,8,36,Math.PI*.78);
  const wave=new T.TorusGeometry(1,.024,8,80,Math.PI*2-1.14);
  const flying=[], animated=[];
  const clamp=x=>Math.min(1,Math.max(0,x));
  const flat=d=>d.clone().setY(0).normalize();
  const polar=(dir,a)=>dir.clone().applyAxisAngle(up,a);
  const point=(p,d,r)=>p.clone().addScaledVector(d,r);
  const horizontal=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const trace=(a,b)=>{
    const d=b.clone().sub(a), length=d.length();
    return length>.01 && damage.trace(a,d.normalize(),length);
  };
  function near(a,b,p=chest()) {
    return new T.Line3(a,b).closestPointToPoint(p,true,v()).distanceTo(p);
  }
  function burst(p,c,r) {
    flash(p,c,r*1.6,.28);
    const o=add(ring,p,c,.2,.95,.45);
    o.rotation.x=Math.PI/2;
    animate(o,.45,t=>{o.scale.setScalar(.2+r*t);o.material.opacity=1-t});
  }
  function animate(o,life,fn) {
    animated.push({o,life,fn,age:0});
    fn(0);
    return o;
  }
  function slash(a,b,c,width=.13) {
    line(a,b,c,width,.85,.28);
    line(a,b,white,width*.3,1,.19);
  }
  function lightning(a,b,c) {
    let prev=a;
    for(let i=1;i<=7;i++) {
      const p=a.clone().lerp(b,i/7);
      if(i<7)p.add(v(Math.sin(i*5)*.46,Math.cos(i*3)*.26,Math.sin(i*2)*.52));
      line(prev,p,c,.065,.96,.21);
      prev=p;
    }
  }
  function crescent(from,d,c,amount=9,size=1.6,roll=0) {
    // The projectile remains visible beyond the authored close-range blade trail.
    const o=add(arc,from,c,size,.93,1.9);
    o.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 crescentUV;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        crescentUV=uv;
        float arcWidth=sin(3.141593*uv.x);
        transformed-=normal*.034*(1.-arcWidth);
      `);
      shader.fragmentShader='varying vec2 crescentUV;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=crescentUV.x;
        float ridge=pow(abs(sin(6.283185*crescentUV.y)),6.);
        float arcHeat=pow(max(0.,sin(3.14159*u)),.55);
        outgoingLight=mix(outgoingLight,vec3(1.),.65*ridge)*(.75+1.8*ridge);
        diffuseColor.a*=arcHeat;
        #include <opaque_fragment>
      `);
    };
    o.quaternion.setFromUnitVectors(v(0,0,1),d);
    o.rotateZ(roll-Math.PI*.39);
    flying.push({o,d,amount,size});
  }
  function updateFX(dt) {
    for(let i=animated.length-1;i>=0;i--) {
      const item=animated[i];
      if(!item.o.parent){animated.splice(i,1);continue}
      item.fn(clamp((item.age+=dt)/item.life));
    }
    for(let i=flying.length-1;i>=0;i--) {
      const {o,d,amount,size}=flying[i];
      if(!o.parent){flying.splice(i,1);continue}
      const p=o.position, end=point(p,d,dt*37), wall=trace(p,end);
      const hit=near(p,wall?.p||end)<size+.55;
      if(hit||wall) {
        if(hit)hurt(amount,p);
        else if(wall.object)damage.strike(wall,'hand');
        burst(wall?.p||end,o.material.color,1.7);
        o.userData.life=0;
        flying.splice(i,1);
      } else {
        p.copy(end);
        // 剑气只显示即将扫过的路段，避免残留的远处飞刃铺满场地。
        if(horizontal(p,hero.position)<23 && d.dot(hero.position.clone().sub(p))>0)
          warn.strip(p,point(p,d,14),size+.55,.8);
      }
    }
  }
  function reset() {
    flying.length=animated.length=0;
    enemy.weak=null;
  }
  function marker(s,p,threshold,kind='core') {
    if(!s.core) {
      s.core=add(rock,p,white,.5,1);
      s.halo=add(shell,p,s.color,.84,.36);
      s.progress=0;
    }
    s.core.position.copy(p);
    s.halo.position.copy(p);
    s.core.rotation.y=s.frame*.09;
    s.goal=threshold;
    s.kind=kind;
    enemy.weak=s.core.position;
  }
  function unmark(s) {
    if(s.core) {
      s.core.userData.life=s.halo.userData.life=0;
      s.core=null;
    }
    enemy.weak=null;
  }
  // 只拦截面向盾面的火力。弱点按实际命中点计数，队友不能代打掌印。
  function receive(s,amount,ally,contact) {
    if(!s)return amount;
    if(s.core&&!ally) {
      const melee=chest().distanceTo(center())<3.6 && !contact;
      if((contact && contact.distanceTo(enemy.weak)<1.35)||melee) {
        s.progress+=s.kind==='moon'?1:amount;
        flash(enemy.weak,s.color,3,.1);
      }
    }
    if(!s.guard||s.broken)return amount;
    const bearing=flat(chest().sub(pos));
    const facing=s.dir.dot(bearing);
    if(facing<.18)return amount;
    s.lastBlock=s.frame;
    if(!ally) {
      if(s.guard==='ward') {
        if(facing<.72) {
          s.breakSide=bearing.dot(s.side)>0?'R':'L';
          s.broken=true;
        } else if(amount>=100)s.heavy=true;
        else s.charges=Math.min(3,s.charges+1);
      } else {
        s.absorbed+=amount;
        s.charges=Math.min(3,s.charges+1);
        if(s.absorbed>=s.limit)s.broken=true;
      }
    }
    burst(point(center(),s.dir,1.6),s.color,2.8);
    audio.play('catchWeapon');
    return 0;
  }
  function guard(s,kind,limit) {
    s.guard=kind;s.limit=limit;s.raised=s.frame;
  }
  function lower(s) {
    s.guard=null;
  }
  function relocate(p) {
    p=p.clone().setY(curb(p));
    if(blocked(p,1.18)||blocked(point(p,up,3.5),1.18))return false;
    arena?.constrain(p);
    pos.copy(p);
    enemy.g.rotation.y=Math.atan2(hero.position.x-pos.x,hero.position.z-pos.z);
    return true;
  }
  function aim(s,p=chest()) {
    s.p=p.clone();
    s.dir=flat(p.clone().sub(pos));
    if(!s.dir.lengthSq())s.dir.z=1;
    s.side=v(s.dir.z,0,-s.dir.x);
    enemy.g.rotation.y=Math.atan2(s.dir.x,s.dir.z);
  }
  function lock(s,r,frames,p=chest()) {
    aim(s,p);s.radius=r;
    if(s.p.y>=3)zone(s.p,r,s.color,frames/s.fps);
    line(center(),s.p,s.color,.045,.68,frames/s.fps);
  }
  function openings(s,dist=6) {
    return [-1,1].filter(k=>{
      const to=point(s.p,s.side,k*dist);
      return (!arena||arena.contains(to,.6))&&!blocked(to,.65)&&!trace(s.p,to);
    });
  }
  function travel(s,start,end,stop=2.8,height=0) {
    if(s.frame<start||s.prev>=end)return;
    const t=clamp((s.frame-start)/(end-start));
    const dest=point(s.p,s.dir,-stop);
    dest.y=curb(dest);
    const target=s.from.clone().lerp(dest,t);
    // 仅有明确起落帧的跳斩允许离地。目标高度只用于攻击判定。
    target.y=curb(target)+Math.sin(t*Math.PI)*height;
    enemy.air=height>0 && t>0 && t<1;
    const delta=target.sub(pos);
    const count=Math.ceil(delta.length()/.65);
    if(count>0) {
      delta.divideScalar(count);
      for(let i=0;i<count;i++)move(pos,delta,1.18);
    }
  }
  function repel(dir,n) {move(hero.position,flat(dir).multiplyScalar(n),.49)}
  function blast(p,r,n,c,ground=false) {
    burst(p,c,r);audio.play('slam');
    if(ground) {
      damage.ram(p,r*.65);
      damage.blast(p,1.2);
    }
    if(n&&p.distanceTo(chest())<r)hurt(n,p);
  }
  function cut(s,n,r=6) {
    const a=center(), b=point(a,s.dir,r*.55);
    slash(point(b,s.side,-3),point(b,s.side,3),s.color);
    audio.play('shieldThrow');
    if(a.distanceTo(chest())<=r && flat(chest().sub(a)).dot(s.dir)>.18&&!trace(a,chest()))hurt(n,a);
  }
  function shootRay(s,a,p,n,width) {
    const surface=trace(a,p), end=surface?.p||p;
    slash(a,end,s.color,width*.42);
    burst(end,s.color,3);
    audio.play('beam');
    if(near(a,end)<width)hurt(n,a);
    if(surface?.object)damage.strike(surface,'beam');
  }
  function lane(s,width,frames,origin=center(),length=65) {
    s.axis=origin.clone();
    for(const k of [-1,1]) {
      const p=point(origin,s.side,k*width);
      line(p,point(p,s.dir,length),s.color,.08,.95,frames/s.fps);
    }
    s.radius=width;
  }
  function inLane(s,width) {
    const d=chest().sub(s.axis);
    return Math.abs(d.dot(s.side))<width && d.dot(s.dir)>=0 && d.dot(s.dir)<65;
  }
  function blades(s,count,angle,amount=9) {
    const d=chest().sub(center()).normalize();
    for(let i=0;i<count;i++)crescent(center(),polar(d,angle*(i-(count-1)/2)),s.color,amount,1.25,i*.4);
    audio.play('shieldThrow');
  }
  function branch(s,name,frame=s.frame) {
    s.clip=name;s.frame=frame;s.end=model.frames(name);
  }
  function cancel(s,name,frame=s.frame) {
    branch(s,name,frame);
    s.cancelled=true;
    s.radius=0;
    lower(s);unmark(s);
    announce('招式中断 · 反击',1.1);
    burst(center(),white,3);
  }
  function shieldBreak(s,clip,frame) {
    impact(model.sword(),true);
    cancel(s,clip,frame);
    s.breakAt=frame;
  }
  function shock(s,a,r,dir) {
    const o=add(wave,a,s.color,.1,.95,.58);
    o.rotation.set(Math.PI/2,.57-Math.atan2(dir.z,dir.x),0,'YXZ');
    animate(o,.58,t=>o.scale.setScalar(.2+r*t));
    const delta=chest().sub(a);
    if(delta.length()<r && flat(delta).dot(dir)<.84)hurt(17,a);
    audio.play('boom');
  }
  function gap(s,angle,frames) {
    s.gap=polar(s.dir,angle);
    for(const k of [-1,1])line(center(),point(center(),polar(s.gap,k*.57),28),ice,.085,.96,frames/s.fps);
  }
  // 每项独立指定出招、锁定、判定与收招。at() 跨帧触发一次，分支切换不重复结算。
  const phases=[
    [
      ['雷霆突袭','横移躲开冲锋',ice,'Thunder_Rush_Ground_Hit',(s,at)=>{
        const strike=s.air?144:156;
        if(at(0)&&s.air)branch(s,'Thunder_Rush_Air_Hit');
        if(at(87))lock(s,3.8,strike-87);
        if(warn.cue(s,87,strike))warn.disk(s.p,3.8);
        if(at(110))lightning(center(),s.p,ice);
        travel(s,110,strike,2.2,s.air?2:0);
        if(at(strike)) {
          if(chest().distanceTo(s.p)<3.8&&chest().distanceTo(center())<6) {
            blast(s.p,3.8,19,ice);repel(s.dir,3);
          } else branch(s,s.clip.replace('_Hit','_Miss'));
        }
      }],
      ['雷神刃暴','连续侧移 · 注意分叉',ice,'BStorm_Seven_Cuts',(s,at)=>{
        [132,198,264,330,396,462,528].forEach((f,i)=>{
          if(at(f-32))lock(s,1.8,32);
          if(warn.cue(s,f-32,f)){
            warn.strip(pos,point(pos,s.dir,70),i===6?3.11:2.15);
            if(i>=2)for(const sign of [-1,1])warn.strip(pos,point(pos,polar(s.dir,sign*(i>=4?.38:.21)),70),1.65);
          }
          if(!at(f))return;
          const d=s.p.clone().sub(center()).normalize();
          crescent(center(),d,ice,i===6?17:9,i===6?2.56:1.6,i*Math.PI/4);
          if(i>=2)for(const sign of [-1,1])crescent(center(),polar(d,sign*(i>=4?.38:.21)),blue,6,1.1);
          audio.play('shieldThrow');
        });
      }],
      ['死亡回旋','拉开距离 · 避开双刃',ice,'Charge_Death_Whirl',(s,at)=>{
        if(at(20))lock(s,5,160);
        travel(s,40,180,1.8);
        for(let i=0;i<7;i++){
          const hit=50+20*i;
          if(warn.cue(s,i?hit-20:20,hit))warn.disk(pos,4.8);
          if(at(hit))blast(center(),4.8,6,ice);
        }
        if(at(190))blades(s,2,.18);
      }],
      ['回旋飞刃','避开去程和回程',ice,'BReturn_Whirling_Blade',(s,at)=>{
        if(at(36)){lock(s,2.8,50);s.out=s.p.clone()}
        if(at(64))audio.play('shieldThrow');
        if(at(106))burst(model.sword(),ice,4);
        if(at(174))audio.play('catchWeapon');
        flyingBlade(s,64,174,106);
      }],
      ['泰坦三连斩','避开正面七道雷裂',ice,'B15_B18_B21_Combo',(s,at)=>{
        travel(s,4,48);
        if(warn.cue(s,0,49)||warn.cue(s,53,103))warn.disk(pos,6,s.dir,.18);
        if(at(49)||at(103))cut(s,12);
        if(warn.cue(s,128,182))warn.disk(pos,4);
        if(at(167))lock(s,4,24);
        if(at(182))blast(center(),4,13,ice,true);
        if(at(191))blades(s,7,.24,10);
      }],
      ['天陨重斩','远离落雷圈',ice,'M06_Single_Ground',(s,at)=>{
        if(at(36))lock(s,7,133);
        if(warn.cue(s,36,169))warn.disk(s.p,7);
        travel(s,54,160,1.5,6.4);
        if(at(102))lightning(point(center(),up,25),model.sword(),ice);
        if(at(160))impact(pos,true);
        if(at(169)){blast(s.p,7,23,ice,true);blades(s,8,Math.PI/4,5)}
      }],
      ['剑刃格挡','绕后进攻或击破护环',ice,'Brace_Spin',(s,at)=>{
        if(at(42))guard(s,'brace',200);
        if(s.broken)return shieldBreak(s,'Brace_Spin_Collapse',0);
        if(at(222))lower(s);
      }],
      ['十字裂空斩','斜向闪避十字剑气',ice,'B20_B19_Cross',(s,at)=>{
        if(at(22))lock(s,3.4,105);
        if(warn.cue(s,22,127))warn.strip(pos,point(pos,s.dir,70),3.05);
        if(at(47)||at(109)){
          const a=point(center(),s.dir,3), d=point(up,s.side,s.frame<80?1:-1);
          line(point(a,d,-2),point(a,d,2),ice,.12,.9,(127-s.frame)/s.fps);
        }
        if(at(127)){
          for(const a of [-1,1])crescent(center(),s.p.clone().sub(center()).normalize(),ice,12,2.5,a*.785);
          audio.play('beam');
        }
      }],
      ['剑刃风暴','远离风墙 · 注意末段八刃',ice,'S09_Storm_Step',(s,at)=>{
        travel(s,52,192,4);
        for(let i=0;i<5;i++){
          const hit=66+30*i;
          if(warn.cue(s,i?hit-30:20,hit))warn.disk(pos,5);
        }
        for(let i=0;i<30;i++)if(at(66+5*i)){
          const angle=i%6===0?0:i*2.4;
          crescent(center(),polar(chest().sub(center()).normalize(),angle),ice,6,1.3);
          if(i%6===0)blast(center(),5,6,ice);
        }
        if(at(218))blades(s,8,Math.PI/4);
      }]
    ],[
      ['破城突袭','横移离开突袭落点',purple,'P2_01_Siege_GroundHit',(s,at)=>{
        if(at(0)&&s.air)branch(s,'P2_01_Siege_AirHit');
        if(at(129)){
          lock(s,4,93);s.wall=trace(center(),s.p);
          if(s.wall){branch(s,'P2_01_Siege_Wall');s.p.copy(s.wall.p)}
        }
        const hit=s.wall?222:s.air?201:213;
        if(warn.cue(s,129,hit))warn.disk(s.p,4);
        travel(s,168,hit,2.5,s.air?1.5:0);
        if(at(hit)){
          if(s.wall){if(s.wall.object)damage.strike(s.wall,'ram');impact(s.p,true)}
          else if(s.p.distanceTo(chest())>4||center().distanceTo(chest())>7)branch(s,s.clip.replace('Hit','Miss'));
          else {blast(s.p,4,24,purple);repel(s.dir,4)}
        }
      }],
      ['破空瞬斩','看蓝门斜线 · 侧闪',blue,'P2_02_Rift_Hit',(s,at)=>{
        if(at(0)&&s.air)branch(s,'P2_02_AirRift_Hit');
        if(at(13))portal(pos,55/s.fps);
        if(at(18)){
          lock(s,3.6,41);
          s.exit=point(hero.position,s.dir,-3);
          arena?.constrain(s.exit);
          s.exit.y=curb(s.exit);
          if(blocked(s.exit,1.2))return cancel(s,'P2_02_Rift_Cancel');
          portal(s.exit,63/s.fps);
          const d=point(s.side,up,1);
          line(point(s.p,d,-3),point(s.p,d,3),blue,.11,.88,47/s.fps);
        }
        if(warn.cue(s,18,59))warn.disk(s.p,3.6);
        if(at(54)&&!relocate(s.exit))return cancel(s,'P2_02_Rift_Cancel',26);
        if(at(59)){
          if(chest().distanceTo(s.p)>3.6)branch(s,s.clip.replace('_Hit','_Miss'));
          blast(s.p,3.6,20,blue);
        }
      }],
      ['裂星三震','走进蓝色缺口 · 震间打紫核',purple,'P2_03_Quake_Full',(s,at)=>{
        if(at(42))impact(pos,true);
        [128,218,308].forEach((f,i)=>{
          if(at(f-63))gap(s,[.65,-.65,.32][i],63);
          if(warn.cue(s,f-63,f))warn.disk(pos,29,s.gap,-.84);
          if(at(f)){unmark(s);shock(s,center(),29,s.gap)}
        });
        if(s.frame>=128 && s.frame<300){
          marker(s,model.sword(),100);
          if(s.progress>=100){
            const first=s.frame<218;
            shieldBreak(s,first?'P2_03_Quake_Break1':'P2_03_Quake_Break2',first?164:260);
          }
        }
      }],
      ['折空飞刃','避去程 · 再穿出侧门剑路',blue,'P2_04_Fold_Left',(s,at)=>{
        if(at(36)){lock(s,3,51);s.out=s.p.clone()}
        if(at(106)) {
          lock(s,3,49);
          const sides=openings(s);
          const k=sides.includes(s.turn)?s.turn:sides[0];
          const mode=s.air?'High':!k?'Normal':k>0?'Right':'Left';
          branch(s,'P2_04_Fold_'+mode);
          if(mode!=='Normal') {
            const exit=point(s.p,s.air?up:s.side,s.air?6:6*k);
            s.gate=exit;
            portal(exit,60/s.fps);
            line(exit,s.p,blue,.09,.94,49/s.fps);
          }
        }
        flyingBlade(s,64,210,124);
        if(at(124))portal(model.sword(),.6);
      }],
      ['擒星三连斩','断线后斜向加速',blue,'P2_05_Snare_Miss',(s,at)=>{
        if(warn.cue(s,0,49))warn.disk(pos,6,s.dir,.18);
        if(warn.cue(s,94,130))warn.disk(s.p,5.2);
        if(at(49))cut(s,11);
        if(at(94))lock(s,5.2,36);
        if(at(130)){
          s.caught=s.p.distanceTo(chest())<5.2&&!trace(center(),chest());
          if(!s.caught){
            if(chest().distanceTo(center())>16)return cancel(s,'P2_05_Snare_Cancel');
            branch(s,'P2_05_Snare_Near');
          } else s.rope=line(model.stone(0),chest(),blue,.13,.9,32/s.fps);
        }
        if(s.caught&&s.frame<162) {
          align(s.rope,model.stone(0),chest(),.13);
          if(center().distanceTo(chest())>3.6)repel(pos.clone().sub(hero.position),s.dt*23);
        }
        const delta=s.caught?0:17;
        if(warn.cue(s,180-delta,239-delta))warn.disk(pos,8,s.dir,.18);
        if(warn.cue(s,296-delta,318-delta))warn.disk(s.p,4);
        if(at(239-delta))cut(s,13,8);
        if(at(296-delta))lock(s,4,22);
        if(at(318-delta)){
          if(s.caught&&s.p.distanceTo(chest())<4)branch(s,'P2_05_Snare_Hit');
          blast(s.p,4,19,purple,true);
        }
      }],
      ['天陨震爆','躲下切 · 远离延时紫纹',purple,'P2_06_Burst_Ground',(s,at)=>{
        if(at(0)&&s.air)branch(s,'P2_06_Burst_Air');
        if(at(45))lock(s,6,119);
        travel(s,54,164,1.8,6.3);
        const detonate=s.air?206:246;
        const hit=s.air?146:164;
        if(warn.cue(s,45,hit))warn.disk(s.p,4);
        if(warn.cue(s,hit,detonate))warn.disk(s.p,7);
        if(at(hit)){
          blast(s.p,4,14,purple,true);
          if(s.p.y>=3)zone(s.p,7,purple,(detonate-s.frame)/s.fps);
          for(let i=0;i<8;i++)lightning(s.p,point(s.p,polar(s.dir,i*Math.PI/4),7),purple);
        }
        if(at(detonate))blast(s.p,7,21,purple,true);
      }],
      ['剑挡掌炮','停火绕后 · 掌炮锁线后侧闪',purple,'P2_07_Riposte_Fire',(s,at)=>{
        if(at(42))guard(s,'riposte',250);
        if(s.broken)return shieldBreak(s,'P2_07_Riposte_Break',221);
        if(at(222)){
          lower(s);
          if(!s.charges)return cancel(s,'P2_07_Riposte_Quiet');
        }
        if(at(302))lock(s,3,36);
        if(warn.cue(s,302,338))warn.strip(model.stone(3),s.p,2.8);
        if(at(338))shootRay(s,model.stone(3),s.p,14+5*s.charges,2.8);
      }],
      ['环门重炮','击破门内光球或横移',purple,'P2_08_Relay_Fire',(s,at)=>{
        if(at(110))for(const k of [-1,1])portal(point(pos,s.side,3*k),220/s.fps);
        if(s.frame>=144&&s.frame<312) {
          const stage=Math.min(2,Math.floor((s.frame-144)/60));
          marker(s,point(point(center(),s.dir,1),s.side,3*Math.cos((s.frame-144)*Math.PI/60)),100);
          if(s.progress>=100)return shieldBreak(s,'P2_08_Relay_Crack'+(stage+1),[174,234,306][stage]);
        }
        if(at(312))unmark(s);
        if(at(336)){lock(s,4,51);portal(pos,75/s.fps)}
        if(warn.cue(s,336,387))warn.strip(pos,s.p,3.8);
        if(at(387))shootRay(s,center(),s.p,32,3.8);
      }],
      ['天地合刃','横移离开双圈',blue,'P2_09_Pincer_Seal',(s,at)=>{
        if(at(112))portal(point(pos,up,5),1);
        if(at(192)){
          lock(s,5,60);
          if(!openings(s).length)return cancel(s,'P2_09_Pincer_Cancel');
          for(const k of [-1,1]){
            const disc=add(ring,s.p,blue,5,.95,60/s.fps);
            disc.rotation.x=Math.PI/2;
            animate(disc,60/s.fps,t=>disc.position.y=s.p.y+k*7*Math.min(1,(1-t)*3.33));
          }
        }
        if(warn.cue(s,192,252))warn.disk(s.p,5);
        if(at(252)){
          slash(point(s.p,up,-12),point(s.p,up,12),blue,.84);
          if(horizontal(chest(),s.p)<5)hurt(26,s.p);
          burst(s.p,blue,6);audio.play('slam');
        }
      }],
      ['泰坦处决','冲过边线 · 升高无效',purple,'P2_10_Verdict_Fall',(s,at)=>{
        if(at(0)&&!openings(s).length)return cancel(s,'P2_10_Verdict_Defer',0);
        if(at(73))portal(point(pos,up,4),380/s.fps);
        if(at(370)){aim(s);lane(s,4.8,123)}
        if(at(440))lightning(point(center(),up,32),model.sword(),purple);
        if(warn.cue(s,370,460))warn.strip(s.axis,point(s.axis,s.dir,65),4.8);
        if(at(460)){
          const end=point(s.axis,s.dir,65);
          slash(s.axis,end,purple,2);
          for(let i=4;i<65;i+=6) {
            const p=point(s.axis,s.dir,i);
            slash(point(p,up,-5),point(p,up,18),purple,.58);
            damage.blast(p,1);
          }
          if(inLane(s,4.8))hurt(41,s.axis);
          const wall=trace(s.axis,end);
          if(wall?.object)damage.strike(wall,'beam');
          audio.play('collapse');
        }
      }]
    ],[
      ['崩星之环','穿过两条蓝边之间的缺口',purple,'P3_01_Ring',(s,at)=>{
        if(at(0)&&s.air)branch(s,'P3_01_Ring_Air');
        if(at(s.air?78:48)){
          aim(s);
          const sides=openings(s);
          if(!sides.length)return cancel(s,'P3_01_Ring_Cancel',48);
          gap(s,sides[0]*.75,s.air?72:76);
        }
        if(warn.cue(s,s.air?78:48,s.air?150:124))warn.disk(pos,35,s.gap,-.84);
        if(at(s.air?150:124))shock(s,center(),35,s.gap);
      }],
      ['虚空缝合','出口现身后横穿蓝带',blue,'P3_02_Seam',(s,at)=>{
        if(at(66)){
          s.exit=destination(Math.atan2(-s.dir.x,-s.dir.z)+1.9,15);
          if(blocked(s.exit,1.18))return cancel(s,'P3_02_Seam_Abort');
          portal(pos,1.1);portal(s.exit,1.6);
        }
        if(at(116)&&!relocate(s.exit))return cancel(s,'P3_02_Seam_Back');
        if(at(144)){
          aim(s);
          const sides=openings(s);
          if(!sides.length)return cancel(s,'P3_02_Seam_Shift');
          if(sides.length===1)branch(s,'P3_02_Seam_Side');
          lane(s,4,66);
        }
        if(warn.cue(s,144,210))warn.strip(s.axis,point(s.axis,s.dir,65),4);
        if(at(210)){
          slash(s.axis,point(s.axis,s.dir,65),blue,1.6);
          if(inLane(s,4))hurt(23,s.axis);
          audio.play('beam');
        }
      }],
      ['街区倒悬','穿过蓝色窗口或绕开墙端',red,'P3_03_Street',(s,at)=>{
        if(at(0)&&s.air)branch(s,'P3_03_Street_Air');
        if(at(56))audio.play('collapse');
        if(at(150)){
          aim(s);const sides=openings(s,4);
          if(!sides.length)return cancel(s,'P3_03_Street_Cancel',204);
          s.window=point(s.p,s.side,4*sides[0]);
          zone(s.window,2.55,ice,140/s.fps);
        }
        if(warn.cue(s,150,290)){
          // 安全窗是圆形截面，跟随玩家当前高度缩窄可通过的宽度。
          const mid=s.window.clone().sub(s.p).dot(s.side);
          const half=Math.sqrt(Math.max(0,6.25-(chest().y-s.p.y)**2));
          for(const [a,b] of [[-9,mid-half],[mid+half,9]]){
            const p=point(s.p,s.side,(a+b)/2);
            warn.strip(point(p,s.dir,-6),point(p,s.dir,6),(b-a)/2);
          }
        }
        if(at(290)){
          const p=chest(), d=p.clone().sub(s.p);
          const side=Math.abs(d.dot(s.side));
          if(side<9&&Math.abs(d.dot(s.dir))<6&&d.y>-3&&d.y<5&&
            Math.hypot(p.clone().sub(s.window).dot(s.side),d.y)>2.5)hurt(25,s.p);
          damage.ram(s.p,6);burst(s.p,red,9);
        }
      }],
      ['先知之瞳','黄眼锁定后折返',gold,'P3_04_Eye',(s,at)=>{
        if(at(54))s.eye=add(ring,chest(),gold,3,.95,132/s.fps);
        if(s.eye&&s.frame<=126){
          s.eye.position.copy(chest());
          s.eye.rotation.y=enemy.g.rotation.y;
          s.eye.scale.y=3*clamp((126-s.frame)/28);
        }
        if(at(126)){
          if(trace(center(),chest()))return cancel(s,'P3_04_Eye_Abort',114);
          const lead=chest().sub(s.p).clampLength(0,6);
          let target=chest().addScaledVector(lead,.67);
          const wall=trace(chest(),target);
          if(wall){branch(s,'P3_04_Eye_Edge');target=wall.p}
          else if(lead.length()<.6)branch(s,'P3_04_Eye_Hold');
          lock(s,3.2,60,target);
        }
        if(warn.cue(s,126,186))warn.disk(s.p,3.2);
        if(at(186)){
          const a=model.stone(1);
          slash(a,s.p,gold,.52);burst(s.p,gold,3.2);
          if(chest().distanceTo(s.p)<3.2)hurt(24,a);
          audio.play('beam');
        }
      }],
      ['离魂牵引','截回橙影或打碎绳结',orange,'P3_05_Soul',(s,at)=>{
        if(at(60)){
          aim(s);
          s.soul=add(shell,s.p,orange,.78,.8,180/s.fps);
          s.rope=line(model.stone(5),s.p,orange,.09,.88,180/s.fps);
        }
        if(s.soul&&s.frame<240) {
          const t=clamp((s.frame-96)/144), hand=model.stone(5);
          const p=s.soul.position.copy(s.p).lerp(hand,t).addScaledVector(s.side,Math.sin(t*Math.PI)*4);
          align(s.rope,hand,p,.1);
          marker(s,hand.clone().lerp(p,.35),25);
          const cut=s.frame>142&&chest().distanceTo(p)<1.75;
          if(cut||s.progress>=25||trace(hand,p)){
            s.soul.userData.life=s.rope.userData.life=0;
            if(cut)return cancel(s,'P3_05_Soul_Cut',168);
            if(s.progress>=25)return cancel(s,'P3_05_Soul_Knot',198);
            return cancel(s,'P3_05_Soul_Free',144);
          }
        }
        if(at(240)){unmark(s);hurt(21,center());burst(model.stone(5),orange,4)}
      }],
      ['昨日之躯','绿光引导时造成 150 点伤害',green,'P3_06_Rewind',(s,at)=>{
        if(at(66)){
          s.past=history[0];
          const ghost=add(model.echo,s.past.p,green,1,.35,334/s.fps);
          ghost.rotation.y=enemy.g.rotation.y;
          zone(s.past.p,2.5,green,334/s.fps);
          s.ghost=ghost;
        }
        if(at(162)){s.channel=true;s.received=0}
        if(s.channel&&s.received>=150) {
          s.ghost.userData.life=0;
          s.channel=false;
          const late=s.frame>=300;
          return cancel(s,late?'P3_06_Rewind_Last':'P3_06_Rewind_Break',late?342:270);
        }
        if(at(342)) {
          s.channel=false;
          if(blocked(s.past.p,1.2)||hero.position.distanceTo(s.past.p)<2.5)branch(s,'P3_06_Rewind_Stay');
        }
        if(at(400)){
          if(!s.clip.endsWith('Stay')&&hero.position.distanceTo(s.past.p)>2.5)relocate(s.past.p);
          const gain=Math.min(450,Math.max(0,s.past.hp-enemy.hp));
          enemy.hp+=gain;
          announce('昨日之躯  +'+gain+' HP');
          burst(center(),green,5);audio.play('freeze');
        }
      }],
      ['万炮奉还','停火绕背 · 满格后横移',blue,'P3_07_Ward',(s,at)=>{
        if(at(156))guard(s,'ward');
        if(s.broken)return shieldBreak(s,'P3_07_Ward_Break'+s.breakSide,342);
        if(at(246)){
          lower(s);
          if(s.charges<3) {
            const end=s.heavy&&!s.charges?'Heavy':['Empty','One','Two'][s.charges];
            return cancel(s,'P3_07_Ward_'+end);
          }
        }
        if(at(270)){
          aim(s);
          s.gap=s.dir;
          for(const k of [-1,1])line(center(),point(center(),polar(s.dir,k*.57),42),purple,.1,.94,72/s.fps);
        }
        if(warn.cue(s,270,342))warn.disk(pos,42,s.gap,.84);
        if(at(342)){
          for(const a of [-.4,0,.4])slash(center(),point(center(),polar(s.gap,a),42),purple,.8);
          const d=chest().sub(center());
          if(d.length()<42 && d.normalize().dot(s.gap)>.84){hurt(27,center());repel(s.gap,4)}
          audio.play('beam');
        }
      }],
      ['逆时追魂','沿绿环布线 · 反转后横移',orange,'P3_08_Trace',(s,at)=>{
        if(at(108)){
          s.path=[chest()];s.hoop=point(chest(),s.side,s.turn*6);
          zone(s.hoop,1.9,green,438/s.fps);
        }
        if(s.path&&s.frame<=288) {
          const p=chest(), last=s.path.at(-1);
          if(last.distanceTo(p)>.65){
            if(near(last,p,s.hoop)<2)s.trap=s.path.length;
            line(last,p,orange,.09,.94,(546-s.frame)/s.fps);
            s.path.push(p);
          }
        }
        if(at(288)){
          aim(s);
          if(!openings(s,4).length)return cancel(s,'P3_08_Trace_Abort');
          if(s.path.length<4){
            branch(s,'P3_08_Trace_Point');
            lock(s,4,78);
          } else s.orb=add(shell,s.path.at(-1),orange,.85,.94,258/s.fps);
        }
        if(warn.cue(s,288,366)&&!s.orb)warn.disk(s.p,4);
        if(s.orb&&!s.ended&&s.frame<546)warn.disk(s.orb.position,1.9);
        if(at(366)&&!s.orb)blast(s.p,4,18,orange);
        if(s.orb&&s.frame>=366&&!s.ended){
          const p=s.orb.position;
          const f=(1-clamp((s.frame-366)/180))*(s.path.length-1);
          const j=Math.min(s.path.length-2,Math.floor(f));
          const q=s.path[j].clone().lerp(s.path[j+1],f-j);
          if(s.trap&&f<=s.trap||trace(p,q)) {
            s.orb.userData.life=0;
            const trap=s.trap&&f<=s.trap;
            return cancel(s,trap?'P3_08_Trace_Back':'P3_08_Trace_Wall',trap?438:426);
          }
          if(near(p,q)<1.9||at(546)) {
            if(near(p,q)<1.9)hurt(23,p);
            s.ended=true;s.orb.userData.life=0;
          }
          p.copy(q);
        }
      }],
      ['碎月天倾','进入蓝色走廊 · 两击破红心',red,'P3_09_Moon',(s,at)=>{
        if(at(126))portal(point(pos,up,14),3,red);
        if(at(204)){
          aim(s);
          const sides=openings(s);
          if(!sides.length)return cancel(s,'F06_Hover',0);
          s.safe=point(s.p,s.side,sides[0]*6);
          for(const k of [-1,1]) {
            const a=point(s.safe,s.side,2.7*k);
            line(point(a,s.dir,-21),point(a,s.dir,21),ice,.13,.99,276/s.fps);
          }
          s.ruby=point(center(),up,1.7);
          s.moons=[0,1,2].map(i=>{
            const p=point(s.safe,s.side,(i===1?1:-1)*sides[0]*(i===2?15:7));
            const r=i===2?5.5:4.3;
            const end=384+48*i;
            const edge=zone(p,r,red,(end-204)/s.fps);
            return {p,edge,r,end};
          });
        }
        if(s.moons && !s.cracked && s.frame<384){
          marker(s,s.ruby,2,'moon');
          if(s.progress>=2){
            branch(s,'P3_09_Moon_Crack');s.cracked=true;s.crackFrame=s.frame;
            s.moons[0].edge.userData.life=0;
            unmark(s);burst(center(),red,4);
          }
        }
        if(s.moons)for(const [i,m] of s.moons.entries()){
          if(!i&&s.cracked)continue;
          if(warn.cue(s,204,m.end))warn.disk(m.p,m.r);
          if(!at(m.end))continue;
          unmark(s);
          if(horizontal(m.p,chest())<m.r)hurt(26,m.p);
          impact(m.p,true);damage.ram(m.p,7);audio.play('collapse');
        }
      }],
      ['无限响指','集火发光手套 · 近身攻击也有效',gold,'P3_10_Snap',(s,at)=>{
        if(s.frame>=72&&!s.snapped) {
          const hand=model.stone(1);
          marker(s,hand,400);
          if(s.progress>=400) {
            s.defused=true;
            audio.play('freeze');
            return cancel(s,'P3_10_Snap_Break',552);
          }
          if(at(72))zone(hand,1.8,gold,480/s.fps);
          if(Math.floor(s.frame/9)!==Math.floor(s.prev/9)) {
            const angle=s.frame*.21;
            const from=point(hand,polar(s.dir,angle),8).addScaledVector(up,Math.sin(angle*3)*5);
            const star=add(rock,from,s.color,.14,.9,.65);
            animate(star,.65,t=>star.position.copy(from).lerp(hand,t*t));
          }
          [3,0,2,1,4,5].forEach((id,i)=>{
            if(!at(132+i*60))return;
            s.color=colors[id];s.gems.push(id);
            audio.play('stone'+id);burst(model.stone(id),s.color,5);
          });
          if(warn.cue(s,432,552))warn.global();
          if(at(492))audio.play('capacitor');
          // 给同一逻辑步中尚未结算的玩家弹丸最后一次打断机会。
          if(s.prev>=552){
            s.snapped=true;
            unmark(s);
            burst(hand,white,55);audio.play('slam');
            hurt(65,hand);
            s.targets=buildings.filter(o=>o.walls?.length).sort((a,b)=>
              horizontal(a,pos)-horizontal(b,pos)).slice(0,12).filter((_,i)=>i%2===0);
          }
        }
        if(s.targets)for(const [i,b] of s.targets.entries())if(at(582+15*i)) {
          const p=v(b.x,3,b.z);
          flash(p,gold,25,.72);
          damage.structure.damage(b,p,flat(p.clone().sub(pos)),1550,14,false,'blast');
          audio.play('collapse');
        }
      }]
    ]
  ];
  // 飞刃中心沿绑定轨道运动，按释放前的锁点校正射程，同时校正剑身和扫掠判定。
  function flyingBlade(s,start,end,turn) {
    if(warn.cue(s,36,turn)){
      warn.strip(pos,s.far||point(s.out,s.dir,6),2.95);
      if(s.gate)warn.strip(s.gate,s.p,2.95);
    }else if(warn.cue(s,turn,end)){
      warn.strip(s.gate||s.far,s.p,2.95);
      warn.strip(s.p,pos,2.95);
    }
    if(s.frame<start||s.frame>end)return;
    const original=model.sword();
    if(!s.origin) {
      s.origin=original.clone();
      s.far=point(s.out,s.dir,6);
    }
    const back=s.frame>=turn, f=s.frame;
    let p;
    if(!back) {
      const mid=s.phase===1?86:87;
      p=f<mid?s.origin.clone().lerp(s.out,(f-start)/(mid-start)):
        s.out.clone().lerp(s.far,(f-mid)/(turn-mid));
    } else {
      const mid=s.phase===1?140:155;
      p=f<mid?(s.gate||s.far).clone().lerp(s.p,(f-turn)/(mid-turn)):
        s.p.clone().lerp(original,(f-mid)/(end-mid));
    }
    p.addScaledVector(s.side,Math.sin((f-start)/(end-start)*Math.PI*2)*1.2);
    model.placeSword(p);
    const previous=back&&s.prev<turn&&s.gate?p:s.lastBlade||p;
    const leg=s.frame<turn?'outHit':'backHit';
    if(!s[leg]&&near(previous,p)<2.95&&!trace(previous,p)&&!trace(p,chest())){
      s[leg]=true;hurt(15,p);burst(p,s.color,3);
    }
    s.lastBlade=p;
  }
  let nextSide=1;
  function start(phase,index,air,transition=false) {
    const entry=transition?phase===2?
      ['双石觉醒','力量与空间宝石激活',purple,'H07_Phase_Flow',change]:
      ['六石觉醒','弃剑 · 无限手套激活',gold,'H08_Phase_Flow',change]:phases[phase-1][index];
    const [name,hint,color,clip,run]=entry;
    const s={name,hint,color,clip,run,phase,index,air,transition,turn:nextSide,
      frame:0,prev:-1,end:model.frames(clip),fps:transition?165:phase===3?60:phase===2?84:90,
      from:pos.clone(),charges:0,absorbed:0,received:0,gems:[],radius:0};
    nextSide*=-1;
    aim(s);
    model.sample(clip,0,0);
    audio.play(phase===1?'shieldThrow':phase===2?'stone3':'stone'+Math.max(0,colors.indexOf(color)));
    return s;
  }
  function change(s,at) {
    if(at(s.phase===2?120:78))blast(center(),5,0,s.color,true);
    if(s.phase===3&&at(358))audio.play('shieldThrow');
    const cues=s.phase===2?[204,246]:[474,490,508,546,558,570];
    cues.forEach((f,i)=>{
      if(!at(f))return;
      const id=[3,0,2,1,4,5][i];
      s.gems.push(id);
      burst(model.stone(id),colors[id],4);audio.play('stone'+id);
    });
  }
  function update(s,dt,accelerate) {
    const at=f=>s.prev<f&&s.frame>=f;
    const last=s.clip;
    s.dt=dt;
    // 破甲只缩短动作尾段，锁定、命中与打断窗口保持原时序。
    const speed=accelerate&&!s.transition&&s.frame>s.end*.86?1.8:1;
    s.frame=Math.min(s.end,s.frame+dt*s.fps*speed);
    model.sample(s.clip,s.frame,dt);
    if(!s.cancelled)s.run(s,at);
    if(s.clip!==last)model.sample(s.clip,s.frame,0);
    if(s.core&&Math.floor(s.frame/6)!==Math.floor(s.prev/6))flash(enemy.weak,s.color,2.7,.14);
    s.prev=s.frame;
    if(s.frame<s.end)return false;
    lower(s);unmark(s);
    enemy.air=false;
    pos.y=curb(pos);
    return true;
  }
  function hint(s) {
    if(s.cancelled)return '已打断 · 立即反击';
    let text=s.hint;
    if(s.channel)text='打断还需 '+Math.max(0,150-s.received)+' 伤害';
    if(s.core)text='击破亮点 '+Math.min(s.progress,s.goal)+' / '+s.goal;
    if(s.guard)text=s.guard==='ward'?'储弹 '+s.charges+' / 3 · 停火绕侧':'护环耐久 '+Math.max(0,s.limit-s.absorbed);
    if(s.snapped)text='六石齐鸣 · 冲击释放';
    return text;
  }
  return {start,update,receive,updateFX,reset,hint,count:phase=>phases[phase-1].length};
}
