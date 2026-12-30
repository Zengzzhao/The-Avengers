// 最终战只使用模拟时间。异步加载只填充模型缓存，出场、施法、胜负都在主循环内推进。
function createFinale({T,scene,camera,reflection,enemies,chest,hero,damage,curb,blocked,move,shoot,captain,
                       hurtPlayer,restore,clearHostiles,flash,impact,audio,direction,$,shock,buildings=[],arena,shots=[]}) {
  const stones=[
    ['空间',0x409fff,'传送门 · 留意蓝色出口',.85],
    ['心灵',0xffdb38,'精神震荡 · 离开红圈',1.12],
    ['现实',0xff304c,'幻象降临 · 避开红色裂隙',1.05],
    ['力量',0xbf61ff,'毁灭光束 · 横移躲避爆心',1.28],
    ['时间',0x43ff97,'时间回溯 · 造成 150 点伤害打断',1.52],
    ['灵魂',0xff822f,'灵魂汲取 · 横移离开红圈',1.05]
  ];
  const order=[0,3,1,2,5,4,3,0,5,2,1,4];
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const maxHp=3600;
  const ring=new T.TorusGeometry(1,.028,7,64);
  const shell=new T.SphereGeometry(1,32,16);
  const rod=new T.CylinderGeometry(1,1,1,12);
  const skillGeometry={
    rock:new T.IcosahedronGeometry(1,0),
    arc:new T.TorusGeometry(1,.034,8,36,Math.PI*.78),
    wave:new T.TorusGeometry(1,.024,8,80,Math.PI*2-1.14)
  };
  const up=v(0,1,0);
  const fx=new T.Group();
  scene.add(fx);
  const warn=createTitanWarnings(T,scene,arena?.radius);
  const history=[], echoes=[], hazards=[];
  const panel=$('finale'), meter=$('titanBar'), hint=$('titanHint');
  const icons=stones.map(([name,color])=>{
    const gem=document.createElement('i');
    gem.title=name+'宝石';
    gem.style.color='#'+color.toString(16).padStart(6,'0');
    $('stones').appendChild(gem);
    return gem;
  });
  let visuals,model,enemy,loading=false,failed=false,retry=0,state='idle';
  let combat,moveSkill=null,sequence=0,gemAfter=0;
  let time=0,delay=0,step=0,phase=1,skill=null,stun=0,freeze=0,rewinds=0;
  // 对空招式取决于目标高度，不能让施法者跟随目标升空。
  const targetAir=()=>hero.position.y>curb(hero.position)+2;
  const ceilings=[0,0,6,arena?.ceiling??12];
  const flightLimit=()=>state==='duel'||state==='won'?ceilings[phase]:200;
  let direct=false,warming=false,warmed=false;
  let volley=0,notice='',noticeTime=0;
  let revived=false, grace=0;
  const canRevive=()=>state==='duel' && !revived;
  const chestOfBoss=()=>enemy.g.position.clone().add(v(0,2.2));
  function preload() {
    captain.preload();
    titanMoonTerrain.prepare((navigator.hardwareConcurrency||8)<=4 || (navigator.deviceMemory||8)<=4);
    if(loading || model)return;
    loading=true;
    new T.GLTFLoader().loadAsync('./assets/thanos/duel.gltf').then(asset=>{
      model=prepareThanos(T,asset,reflection);
      failed=false;
    }).catch(err=>{
      failed=true;
      retry=6;
      console.warn('灭霸模型未能载入',err);
    }).finally(()=>{loading=false});
  }
  function announce(text,seconds=1.1) {
    notice=text;
    noticeTime=seconds;
  }
  // 按几何体隔离自定义着色器。投射物持有 mesh 引用直到下一帧，只回收材质。
  const spare=new WeakMap();
  function add(geometry,p,color,size,opacity,life=Infinity) {
    let bin=spare.get(geometry);
    if(!bin)spare.set(geometry,bin=[]);
    const material=bin.pop()||new T.MeshBasicMaterial({
      transparent:true,depthWrite:false,toneMapped:false});
    material.blending=T.AdditiveBlending;
    material.side=T.FrontSide;
    material.color.set(color);
    material.opacity=opacity;
    const mesh=new T.Mesh(geometry,material);
    mesh.position.copy(p);
    mesh.scale.setScalar(size);
    mesh.userData.life=life;
    fx.add(mesh);
    return mesh;
  }
  function remove(o) {
    fx.remove(o);
    const bin=spare.get(o.geometry);
    if(bin&&bin.length<32&&o.material.side===T.FrontSide)bin.push(o.material);
    else o.material.dispose();
  }
  function line(a,b,color,radius,opacity,life) {
    const beam=add(rod,a,color,1,opacity,life);
    align(beam,a,b,radius);
    return beam;
  }
  function align(beam,a,b,radius) {
    beam.position.lerpVectors(a,b,.5);
    const delta=b.clone().sub(a);
    beam.scale.set(radius,delta.length(),radius);
    beam.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  function zone(p,r,color,life) {
    const base=p.clone();
    if(base.y<3)base.y=curb(base)+.09;
    const edge=add(ring,base,color,r,.95,life);
    edge.rotation.x=Math.PI/2;
    // 仅保留空中高度与安全窗的轮廓，避免大球包裹相机染色。
    if(r<3){
      const globe=add(shell,p,color,r,.036,life);
      globe.material.side=T.DoubleSide;
    }
    return edge;
  }
  function portal(p,life,color=0x409fff) {
    const center=p.clone().add(v(0,2.3));
    const angle=Math.atan2(hero.position.x-p.x,hero.position.z-p.z);
    for(const r of [2.08,2.38,2.55]) {
      const arc=add(ring,center,color,r,.91,life);
      arc.rotation.y=angle;
    }
    const field=add(shell,center,color,2.32,.47,life);
    field.scale.z=.22;
    field.rotation.y=angle;
    flash(center,color,9,.52);
  }
  function clearEffects() {
    warn.clear();
    $('titanAlert').hidden=true;
    combat?.reset();
    moveSkill=null;
    for(const o of [...fx.children])remove(o);
    echoes.length=hazards.length=0;
    skill=null;
    stun=freeze=0;
    $('hud').removeAttribute('data-control');
  }
  function reset() {
    visuals?.hide();
    visuals?.fade(1);
    clearEffects();
    arena?.reset();
    captain.reset();
    $('ally').hidden=true;
    if(enemy) {
      scene.remove(enemy.g);
      enemies.splice(enemies.indexOf(enemy),1);
      model.reset();
      enemy=null;
    }
    history.length=0;
    panel.hidden=true;
    state='idle';
    $('hud').classList.remove('arrival');
    revived=false;
    grace=0;
    time=step=rewinds=noticeTime=0;
    phase=1;
    sequence=gemAfter=0;
  }
  // 优先选择视野内且射线畅通的位置，街道狭窄时沿多个方位缩短传送距离。
  function destination(angle,distance) {
    const eye=chest();
    for(const d of [distance,12,7,4])for(let i=0;i<16;i++) {
      const a=angle+Math.ceil(i/2)*(i%2?1:-1)*Math.PI/8;
      const p=v(hero.position.x+d*Math.sin(a),0,hero.position.z+d*Math.cos(a));
      p.y=curb(p);
      if((arena&&!arena.contains(p,1.55)) || Math.abs(p.x)>314 || Math.abs(p.z)>314 || blocked(p,1.55) ||
         blocked(p.clone().add(v(0,3.8)),1.55))continue;
      const ray=p.clone().add(v(0,2)).sub(eye), length=ray.length();
      if(!damage.trace(eye,ray.normalize(),length))return p;
    }
    return enemy?.g.position.clone().setY(curb(enemy.g.position)) || v();
  }
  function begin(skip=false) {
    direct=skip;
    state='waiting';
    delay=direct?0:1.35;
    $('hud').classList.add('arrival');
    $('hud').style.setProperty('--veil',direct?1:0);
    clearHostiles();
    restore();
    preload();
  }
  function spawn() {
    const facing=direction();
    const g=model.g;
    g.position.copy(destination(Math.atan2(facing.x,facing.z),23));
    g.rotation.y=Math.atan2(hero.position.x-g.position.x,hero.position.z-g.position.z);
    scene.add(g);
    enemy={g,hp:maxHp,maxHp,final:true,air:false};
    combat=createTitanSkills({T,skillGeometry,model,enemy,hero,chest,damage,blocked,move,curb,destination,arena,warn,
      add,line,align,zone,portal,ring,shell,flash,impact,audio,groundHit:shock,hurt,history,buildings,announce});
    enemies.push(enemy);
    state='duel';
    delay=1.35;
    volley=1;
    panel.hidden=false;
    $('ally').hidden=false;
    if(!arena)portal(g.position,1.5);
    audio.play('slam');
    announce('装甲修复完成 · 留意地面红区',1.25);
  }
  function revive() {
    if(!canRevive())return false;
    revived=true;
    // 只清理当前攻击，保留灭霸血量、阶段、回溯记录和街区破坏。
    const transition=moveSkill?.transition;
    clearEffects();
    enemy.g.position.y=curb(enemy.g.position);
    enemy.air=false;
    if(transition)moveSkill=combat.start(phase,0,targetAir(),true);
    clearHostiles();
    restore();
    grace=3;
    delay=0;
    volley=1;
    flash(chest(),0x65eaff,5,.6);
    return true;
  }
  function defeat() {
    state='won';
    $('ally').hidden=true;
    clearEffects();
    clearHostiles();
    panel.hidden=true;
    model.die();
    impact(chestOfBoss(),true);
    audio.play('win');
  }
  function hurt(amount,source) {
    return hurtPlayer(amount,chest().sub(source).normalize());
  }
  function bolt(p,count) {
    const target=chest(), aim=target.sub(p);
    const side=v(aim.z,0,-aim.x).normalize();
    for(let i=0;i<count;i++) {
      const delta=aim.clone().addScaledVector(side,2.2*(i-(count-1)/2));
      shoot('enemy',p.clone(),delta.normalize().multiplyScalar(38+phase*5),enemy);
    }
    flash(p,0xcc6aff,3,.25);
    audio.play('plasma',aim.length());
  }
  function conjure() {
    const center=chest();
    for(const side of [-1,1]) {
      const p=destination(side*1.7+time,16);
      const ghost=add(model.echo,p,0xe42742,1,.54,6);
      ghost.material.blending=T.NormalBlending;
      echoes.push({ghost,t:.76+side*.22});
      portal(p,.6,0xff2645);
    }
    // 裂隙留在施法时的高度，地面和空中都能通过横移或改变高度脱离。
    for(let i=-1;i<=1;i++) {
      const p=center.clone().add(v(i*11,0,0));
      zone(p,5,0xff1835,6);
      hazards.push({p,life:6,t:.8});
    }
    const path=chestOfBoss().sub(center);
    const near=damage.trace(center,path.clone().normalize(),path.length());
    if(near?.object && !near.object.falling)damage.strike(near,'ram');
  }
  function updateReality(dt) {
    for(let i=echoes.length-1;i>=0;i--) {
      const e=echoes[i],p=e.ghost.position;
      if(!e.ghost.parent){echoes.splice(i,1);continue}
      e.ghost.rotation.y=Math.atan2(hero.position.x-p.x,hero.position.z-p.z);
      if((e.t-=dt)<=0) {
        bolt(p.clone().add(v(0,2)),1);
        e.t=1.85;
      }
    }
    for(let i=hazards.length-1;i>=0;i--) {
      const h=hazards[i];
      if((h.life-=dt)<=0){hazards.splice(i,1);continue}
      if((h.t-=dt)<=0){
        h.t=.85;
        flash(h.p,0xff2244,7,.25);
        if(chest().distanceTo(h.p)<5)hurt(6,h.p);
      }
    }
  }
  function cast() {
    // 高速飞离时优先传送追上玩家，继续原本的技能顺序。
    const chase=Math.hypot(enemy.g.position.x-hero.position.x,enemy.g.position.z-hero.position.z)>85 && order[step%order.length]!==0;
    const id=chase?0:order[step++%order.length];
    const [,color,,base]=stones[id];
    const duration=base-(phase-1)*.08;
    const p=chest(), radius=[0,8,0,6.5,0,5][id];
    skill={id,color,left:duration,duration,p,radius,received:0};
    model.cast(id,enemy.air,duration);
    if(id===0) {
      const offset=enemy.g.position.clone().sub(hero.position);
      skill.exit=destination(Math.atan2(offset.x,offset.z)+2.25,17);
      portal(enemy.g.position,duration+.48);
      portal(skill.exit,duration+.68);
    }
    if(radius&&p.y>=3)zone(p,radius,color,duration);
    if(id===3 || id===5)skill.guide=line(model.stone(id),p,color,.055,.74,duration);
    if(id===5)skill.orb=add(shell,model.stone(id),color,.65,.96,duration);
    if(id===4) {
      zone(chestOfBoss(),3.2,color,duration);
    }
    flash(model.stone(id),color,4,duration);
    audio.play('stone'+id);
  }
  function power(s,source) {
    const ray=s.p.clone().sub(source);
    const length=ray.length();
    ray.normalize();
    const surface=damage.trace(source,ray,length+.1);
    const end=surface?.p||s.p;
    line(source,end,s.color,.62,.7,.44);
    line(source,end,0xfffaff,.19,1,.4);
    const nearest=new T.Line3(source,end).closestPointToPoint(chest(),true,v());
    if(nearest.distanceTo(chest())<1.53)hurt(26,source);
    else if(end.distanceTo(chest())<s.radius)hurt(17,end);
    if(surface)damage.strike(surface,'beam');
    damage.ram(end,s.radius);
    damage.blast(end,1.6);
    impact(end,true);
    shock?.(end,6,s.color);
    zone(end,s.radius,s.color,.35);
    audio.play('stoneBeam');
  }
  function release(s) {
    const source=model.stone(s.id);
    model.release(s.id,enemy.air);
    flash(source,s.color,6,.35);
    const distance=chest().distanceTo(s.p);
    switch(s.id) {
      case 0:
        enemy.g.position.copy(s.exit).setY(curb(s.exit));
        flash(chestOfBoss(),s.color,10,.44);
        bolt(chestOfBoss(),3);
        break;
      case 1:
        if(distance<s.radius) {
          stun=.95;
          hurt(7,s.p);
          bolt(source,1);
        }
        flash(s.p,s.color,13,.33);
        break;
      case 2:
        conjure();
        break;
      case 3:
        power(s,source);
        break;
      case 4: {
        freeze=1.1;
        audio.play('freeze');
        const gain=rewinds<3?Math.min(275,Math.max(0,history[0].hp-enemy.hp)):0;
        if(gain)rewinds++;
        enemy.hp+=gain;
        announce(gain?'时间回溯  +'+gain+' HP':'回溯未恢复生命',1.45);
        zone(chest(),2.8,s.color,freeze);
        break;
      }
      case 5:
        zone(s.p,s.radius,s.color,.42);
        flash(s.p,s.color,11,.46);
        if(distance<s.radius) {
          const drained=hurt(16,source);
          const gain=Math.min(maxHp-enemy.hp,drained*6);
          enemy.hp+=gain;
          line(chest(),source,s.color,.36,.92,.65);
          announce('灵魂汲取  +'+gain+' HP');
        }
        break;
    }
    audio.play('plasma');
  }
  function pursue(dt) {
    const g=enemy.g, p=g.position, delta=hero.position.clone().sub(p);
    const horizontal=Math.hypot(delta.x,delta.z);
    g.rotation.y=Math.atan2(delta.x,delta.z);
    const speed=skill?0:horizontal>15?6+phase*2:horizontal<6?-5:0;
    if(speed)move(p,delta.setY(0).normalize().multiplyScalar(speed*dt),1.18);
    p.y=curb(p);
    enemy.air=false;
    model.pose(dt,false,speed,!!skill,phase);
  }
  // 按招式分配护甲段，避免满火力时提前几分钟停在 1 HP。
  function floorHp() {
    const thresholds=[maxHp,maxHp*.65,maxHp*.30,0];
    const count=combat.count(phase);
    const open=Math.min(count,sequence+1);
    const floor=Math.round(T.MathUtils.lerp(thresholds[phase-1],thresholds[phase],open/count));
    const resolved=moveSkill?.defused || (moveSkill?.snapped && moveSkill.frame>=660);
    if(phase===3 && sequence<count && !resolved)
      return Math.max(1,floor);
    return floor;
  }
  function receive(amount,ally,contact) {
    if(state!=='duel'||moveSkill?.transition)return 0;
    const dealt=combat.receive(moveSkill,amount,ally,contact);
    if(moveSkill?.channel)moveSkill.received+=dealt;
    if(skill?.id===4)skill.received+=dealt;
    return Math.min(dealt,Math.max(0,enemy.hp-floorHp()));
  }
  function nextAttack() {
    const count=combat.count(phase);
    if(phase<3 && sequence>=count && enemy.hp<=floorHp()){
      phase++;
      sequence=gemAfter=0;
      clearEffects();
      clearHostiles();
      moveSkill=combat.start(phase,0,targetAir(),true);
      return;
    }
    // 第三阶段在前六个大招间穿插原有六宝石技能，保留全部战斗机制。
    if(phase===3 && (sequence>=count || gemAfter<Math.min(sequence,6))) {
      gemAfter++;
      cast();
      return;
    }
    const p=enemy.g.position;
    const sight=chestOfBoss().sub(chest()), distance=sight.length();
    // Keep the two long gauntlet casts in the player's sight line.
    const facing=direction();
    const finaleCast=phase===3&&sequence>=8;
    const offscreen=finaleCast&&facing.dot(sight.clone().normalize())<.86;
    if(offscreen || Math.hypot(p.x-hero.position.x,p.z-hero.position.z)>32 || damage.trace(chest(),sight.normalize(),distance)) {
      const exit=destination(finaleCast?Math.atan2(facing.x,facing.z):time,14);
      portal(p,.58);portal(exit,.85);
      p.copy(exit);
      enemy.air=p.y>curb(p)+.4;
    }
    moveSkill=combat.start(phase,sequence%count,targetAir());
  }
  function update(dt) {
    if(state==='idle')return;
    warn.begin();
    advance(dt);
    if(state==='duel'){
      for(const shot of shots){
        if(shot.kind!=='enemy'||shot.target!==enemy||shot.life<=0)continue;
        const p=shot.o.position;
        if(shot.v.dot(hero.position.clone().sub(p))>0)
          warn.strip(p,p.clone().addScaledVector(shot.v,.43),Math.sqrt(1.19),.9);
      }
      for(const h of hazards)warn.disk(h.p,5,null,0,1-h.t/.85);
      if(skill?.radius){
        const t=1-skill.left/skill.duration;
        warn.disk(skill.p,skill.radius,null,0,t);
        if(skill.id===3)warn.strip(model.stone(3),skill.p,1.53,t);
      }
    }
    warn.end();
  }
  async function warmEntry(){
    warming=true;
    try{
      visuals??=createTitanFX(T,scene,camera,model,hero);
      await arena.warm(model.g,captain.group,visuals.openingBlade());
    }catch(error){
      console.warn('战场预热失败，改用按需加载',error);
    }finally{
      warmed=true;
      warming=false;
    }
  }
  function advance(dt) {
    if(state==='waiting') {
      delay=Math.max(0,delay-dt);
      $('hud').style.setProperty('--veil',T.MathUtils.smoothstep(.45-delay,0,.45));
      if(!model) {
        if(failed && location.protocol!=='file:' && (retry-=dt)<=0)preload();
        return;
      }
      // 先显示预告，利用剩余的预告时间预热。异步完成不能自行开战或推进过场。
      if(arena?.warm&&!warmed&&!warming&&delay<1.2)warmEntry();
      if(delay>0||warming)return;
      $('hud').classList.remove('arrival');
      if(!arena){spawn();return}
      state='intro';
      arena.start(model,direct);
      if(direct){arena.finish();spawn();return}
      dt=0;
    }
    if(state==='intro'){
      delay+=dt;
      $('hud').style.setProperty('--veil',1-T.MathUtils.smoothstep(delay,0,.38));
      arena.frame(Math.min(delay,5),dt);
      if(delay>=5){
        arena.finish();
        spawn();
      }
      return;
    }
    if(state==='won'){
      model.animateDeath(dt);
      captain.update(dt,enemy,destination);
      return;
    }
    time+=dt;
    visuals?.fade(dt);
    stun=Math.max(0,stun-dt);
    freeze=Math.max(0,freeze-dt);
    noticeTime-=dt;
    for(let i=fx.children.length-1;i>=0;i--) {
      const o=fx.children[i];
      if((o.userData.life-=dt)<=0)remove(o);
    }
    if(!history.length || time-history[history.length-1].time>=.1)history.push({time,hp:enemy.hp,p:enemy.g.position.clone()});
    while(history.length>1 && history[1].time<=time-4)history.shift();
    if(!moveSkill)pursue(dt);
    if(!freeze)captain.update(dt,enemy,destination);
    // 队友可能在本帧击败灭霸。胜利后停止处理剩余的技能和伤害。
    if(state==='won')return;
    if(grace>0) {
      grace=Math.max(0,grace-dt);
      return;
    }
    updateReality(dt);
    combat.updateFX(dt);
    if(moveSkill) {
      const fast=enemy.hp<=floorHp();
      if(combat.update(moveSkill,dt,fast)){
        if(!moveSkill.transition)sequence++;
        moveSkill=null;
        delay=fast ? .35 : .75;
      }
      return;
    }
    if(skill) {
      const s=skill;
      s.left-=dt;
      const source=model.stone(s.id);
      if(s.guide)align(s.guide,source,s.p,.038+.055*(1-s.left/s.duration));
      if(s.orb)s.orb.position.lerpVectors(source,s.p,1-s.left/s.duration);
      if(Math.floor(time*12)!==Math.floor((time-dt)*12))flash(source,s.color,2.4,.19);
      if(s.id===4 && s.received>=150) {
        announce('回溯已打断');
        model.interrupt(enemy.air);
        impact(source,true);
        skill=null;
        delay=1.2;
      } else if(s.left<=0) {
        release(s);
        skill=null;
        delay=s.id===4?1.55:1.32-phase*.22;
      }
    } else {
      if((delay-=dt)<=0)nextAttack();
      else if(phase===3 && (volley-=dt)<=0 && !freeze && !stun) {
        bolt(model.stone(3),3);
        volley=.86;
      }
    }
  }
  function hud() {
    if(state==='waiting') {
      if(failed)return location.protocol==='file:'?'请通过本地 HTTP 服务加载灭霸模型':'灭霸模型加载失败 · 正在重试';
      return direct?'正在进入泰坦战场…':'第三波已肃清  ·  灭霸即将降临';
    }
    if(state==='won')return '灭霸已击败 · 任务完成';
    if(state!=='duel')return '';
    $('allyAction').textContent=captain.status();
    const armor=moveSkill?.transition?'觉醒中':enemy.hp<=floorHp()?'本段破甲':'';
    $('titanHp').textContent=(armor?armor+'  ':'')+enemy.hp+' / '+maxHp;
    $('flightRule').textContent=phase===1?'禁飞':'限高 '+flightLimit()+' m';
    $('flightRule').classList.toggle('grounded',phase===1);
    $('arenaEdge').hidden=!arena||arena.contains(hero.position,2);
    $('titanPhase').textContent=['','I','II','III'][phase]+(moveSkill&&!moveSkill.transition?
      ' · '+(moveSkill.index+1)+'/'+combat.count(phase):'');
    meter.style.transform='scaleX('+enemy.hp/maxHp+')';
    const active=freeze?4:stun?1:skill?.id;
    icons.forEach((icon,i)=>icon.classList.toggle('lit',i===active||moveSkill?.gems.includes(i)||
      (phase>1&&stones[i][1]===moveSkill?.color)));
    panel.style.setProperty('--gem',moveSkill?'#'+moveSkill.color.toString(16).padStart(6,'0'):icons[active]?.style.color||'#ffd48e');
    $('hud').dataset.control=freeze?'frozen':stun?'stunned':'';
    let title=phase===1?'双刃剑':phase===2?'双石之力':'无限手套';
    let tip=noticeTime>0?notice:'锁定真身 · 躲避弹幕';
    let seconds=0,progress=0,urgent=warn.active;
    if(grace>0||stun||freeze){
      title=grace?'装甲重启':stun?'心灵眩晕':'时间冻结';
      tip=grace?'即将恢复战斗':stun?'行动受限':notice;
      seconds=grace||stun||freeze;
      progress=1-seconds/(grace?3:stun?.95:1.1);
    }else if(moveSkill){
      const s=moveSkill;
      title=s.name;
      tip=combat.hint(s);
      const end=s.clip==='P3_10_Snap'&&!s.snapped?552:s.end;
      seconds=(end-s.frame)/s.fps;
      progress=s.frame/end;
      if(Number.isFinite(warn.next)){
        seconds=warn.next;
        progress=warn.fill;
      }
    }else if(skill){
      const [stone,,prompt]=stones[skill.id];
      const [name,action]=prompt.split(' · ');
      title=stone+' · '+name;
      tip=skill.id===4?action.replace('150',Math.max(0,150-skill.received)):action;
      seconds=skill.left;
      progress=1-seconds/skill.duration;
    }else if(urgent){
      title=hazards.length?'现实裂隙':'弹幕来袭';
      tip='横移避开红区';
    }
    panel.classList.toggle('danger',urgent);
    const alert=$('titanAlert');
    alert.hidden=!urgent||!warn.covers(hero.position);
    if(!alert.hidden)alert.textContent=moveSkill?.clip==='P3_10_Snap'&&!moveSkill.snapped?'全场攻击 · 击破手套':'危险 · 离开红区';
    $('titanMove').textContent=title;
    $('titanClock').textContent=seconds>0?(Math.ceil(seconds*10)/10).toFixed(1)+' s':'';
    $('titanProgress').style.transform='scaleX('+T.MathUtils.clamp(progress,0,1)+')';
    hint.textContent=tip;
    return '';
  }
  function paint(tier=0){
    if(!enemy||!camera||state==='idle'||state==='waiting')return;
    visuals??=createTitanFX(T,scene,camera,model,hero);
    if(state==='duel')visuals.prepare(phase,sequence+(moveSkill&&!moveSkill.transition?1:0),arena?.warmSkill);
    return visuals.update(phase,moveSkill,skill,tier);
  }
  return {paint,preload,begin,defeat,
    contact(p,color,strength){visuals?.contact(p,color,strength)},
    update,hud,reset,canRevive,revive,receive,
    get danger(){return moveSkill?.radius>0 ? moveSkill : skill?.radius>0 ? skill : null},
    get flightLimit(){return flightLimit()},
    get covered(){return state==='waiting'&&delay===0},
    get entering(){return state==='waiting'||state==='intro'},
    get locked(){return this.entering || stun>0 || freeze>0},
    get frozen(){return freeze>0},
    get won(){return state==='won'}
  };
}
