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

// 手套的中立姿势沿局部 -Y 伸展，大拇指在 +Z 一侧。
const fingerSpread=[.37,.06,-.19,-.48];
function curlGlove(wrist,side,curl) {
  let digit=0;
  for(const finger of wrist.children) {
    if(!finger.isBone) continue;
    if(digit++===0) {
      finger.rotation.x=.87*curl;
      finger.rotation.z=.45*side*curl;
      finger.children[0].rotation.x=.56*curl;
    } else {
      // 先收拢绑定姿势中扇形展开的四指，再沿掌面卷曲。
      finger.rotation.set(fingerSpread[digit-2]*curl,0,side*curl*1.18,'ZXY');
      const mid=finger.children[0];
      mid.rotation.z=side*curl*1.28;
      mid.children[0].rotation.z=side*curl*.92;
    }
  }
}

function attachArmor({T,model,body,head,torso,arms,legs,group,glow,addJet}) {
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
    legs.push({leg:bone(hip),knee:bone(knee),ankle:bone(ankle),heel:-.098,forefoot:.286});
    addJet(bone(ankle),-.128);
  }
  const combat=createArmorCombatPose(T,body,spine,helmet,arms);
  return {
    reactor, helmet, scene,
    pose(hands,pitch,cd,viewBlend) {
      spine.rotation.copy(torso.rotation);
      helmet.rotation.copy(head.rotation);
      const weight=hands ? 1-T.MathUtils.smoothstep(viewBlend,.55,.8) : 0;
      for(let i=0;i<2;i++) {
        const s=i?1:-1;
        const {arm,shoulder,wrist}=arms[i];
        shoulder.rotation.set(arm.rotation.x*.52,0,arm.rotation.z*.65);
        const h=hands?.[i], other=hands?.[1-i];
        const lift=h ? h.lift*(1-weight) : 0;
        wrist.rotation.set(-.07+lift*1.01,-s*lift*1.24,0);
        const grip=h ? Math.max(h.guard,other.guard,other.draw*.37) : 0;
        curlGlove(wrist,-s,h ? (.16+.84*grip)*(1-h.draw*(1-h.guard)) : 0);
      }
      if(weight>0) combat(hands,pitch,cd,weight);
    }
  };
}

// 只叠加到第三人称骨架。复用命中与开火的时间轴，不修改头盔手套的状态。
function createArmorCombatPose(T,body,spine,helmet,arms) {
  const {smoothstep,lerp}=T.MathUtils, half=Math.PI/2;
  const down=new T.Vector3(0,-1,0);
  const bind=bone=>new T.Quaternion().setFromUnitVectors(bone.position.clone().normalize(),down);
  const rest=arms.map(({elbow,wrist})=>[bind(elbow),bind(wrist)]);
  const frame=new T.Quaternion(), upper=new T.Quaternion(), lower=new T.Quaternion();
  const glove=new T.Quaternion(), local=new T.Quaternion(), angles=new T.Euler();
  function segment(out,bend,yaw,roll,offset) {
    out.setFromEuler(angles.set(-half+bend,yaw,roll,'YZX')).multiply(offset);
  }
  function apply({arm,elbow,wrist},amount,turn) {
    arm.quaternion.slerp(local.multiplyQuaternions(frame,upper),amount);
    elbow.quaternion.slerp(local.copy(upper).invert().multiply(lower),amount);
    wrist.quaternion.slerp(local.copy(lower).invert().multiply(glove),turn);
  }
  return function pose(hands,pitch,cd,weight) {
    const a=hands[0], b=hands[1];
    const guard=Math.max(a.guard,b.guard), reach=Math.max(a.reach,b.reach);
    const lift=smoothstep(Math.max(a.draw,b.draw),0,1);
    if(guard+lift<.001) return;

    // 引拳先向出拳侧蓄力，再送肩转胸。掌炮击发后先折肘，肩背稍后吸收后坐。
    const strike=a.guard>b.guard ? 1 : -1;
    const fire=smoothstep(a.draw,0,1)-smoothstep(b.draw,0,1);
    const age=.18-cd;
    const kick=smoothstep(age,0,.047)*(1-smoothstep(age,.047,.158));
    const brace=smoothstep(age,.02,.078)*(1-smoothstep(age,.078,.18));
    const twist=strike*(.91*reach-.23*guard)+fire*(.32-.17*brace);
    const lean=.16*reach-.055*guard+lift*(.045-.105*brace);
    const roll=strike*(.09*reach-.07*guard)+fire*(.065-.055*kick);
    const yaw=weight*(twist-.23*(b.reach-a.reach));
    spine.rotation.y+=yaw;
    spine.rotation.x+=weight*lean;
    spine.rotation.z+=weight*roll;
    helmet.rotation.y-=yaw*.86;
    helmet.rotation.x-=weight*lean*.9;
    helmet.rotation.z-=weight*roll*.85;

    // 在瞄准坐标系里排好上臂、前臂和掌面，再转回各自的父骨骼。
    // 这样跑步转胯或高速前倾时，抬掌仍然指向准星方向。
    frame.copy(body.quaternion).multiply(spine.quaternion).invert();
    frame.multiply(local.setFromEuler(angles.set(-pitch,0,0)));
    for(let i=0;i<2;i++) {
      const {arm,elbow,shoulder}=arms[i], s=i?1:-1;
      const h=hands[i], other=hands[1-i];
      // 非攻击手收回护住胸侧，开炮时向后摆以平衡躯干。
      const cover=weight*other.guard, balance=weight*other.draw;
      arm.rotation.x+=.28*balance-.26*cover;
      arm.rotation.z+=s*(.24*balance+.18*cover);
      elbow.rotation.x=lerp(elbow.rotation.x-.29*balance,-1.82,cover);
      elbow.rotation.z-=s*.42*cover;

      // 快速由开炮切到出拳时，先算尚未完全收回的手，再混入拳击动作。
      if(h.draw>0) {
        const fold=1-h.draw, amount=weight*smoothstep(h.draw,0,1);
        segment(upper,.21+1.18*fold+.49*kick,s*.07,s*(.38+.38*fold),rest[i][0]);
        segment(lower,-.08-.48*fold-.32*kick,-s*.11,s*.32,rest[i][1]);
        glove.setFromEuler(angles.set(.09*kick,s*half,Math.PI+s*(.16+.37*fold),'ZYX'));
        apply(arms[i],amount,weight*smoothstep(h.draw,.22,.94));
        shoulder.rotation.y=-s*amount*(.17-.11*kick);
      }
      if(h.guard>0) {
        // 两拳分别走直线和略带弧度的交叉路线，拳峰到达时手肘保留小幅弯曲。
        const hook=i===1 ? .36 : .12;
        const tuck=1-reach, amount=weight*h.guard;
        segment(upper,1.77*tuck+.11,s*(.24*tuck-.09),s*(.23+hook*tuck),rest[i][0]);
        segment(lower,-.57*tuck-.065,-s*(.19+hook*tuck),s*.24,rest[i][1]);
        glove.setFromEuler(angles.set(-half-.41*tuck,-s*.17,s*(.45+.81*reach),'YZX'));
        apply(arms[i],amount,amount);
        shoulder.rotation.y=lerp(shoulder.rotation.y,-s*.33*reach,amount);
      }
    }
  };
}

// 两套装甲的腿长和绑定姿势不同。用实际骨骼尺寸把落脚点反解到髋、膝、踝。
function createGroundGait(T,body,legs) {
  const {PI,abs,sin,cos,sqrt,acos,atan2,max,hypot}=Math;
  const {clamp,damp,smoothstep,lerp}=T.MathUtils;
  const previous=new T.Vector3(), travel=new T.Vector3();
  const footRotation=new T.Quaternion();
  const hipHeight=body.worldToLocal(legs[0].leg.getWorldPosition(new T.Vector3())).y;
  const settleTime=.26, resumeTime=.1, normalStep=1.8, fastStep=2.85;
  body.rotation.order='YXZ';
  const feet=legs.map(({leg,knee,ankle,heel,forefoot},i)=>{
    const a=knee.position, b=ankle.position;
    const thigh=hypot(a.y,a.z), shin=hypot(b.y,b.z);
    const thighRest=atan2(a.z,-a.y), kneeRest=thighRest-atan2(b.z,-b.y);
    const side=i?1:-1;
    leg.rotation.order='ZXY';
    const stanceX=leg.position.x+a.x+side*.05;
    return {
      stanceX,hipX:leg.position.x,heel,forefoot,soleHeight:hipHeight+a.y+b.y,
      side,length:thigh+shin,offset:new T.Vector3(),stop:new T.Vector3(),
      toe:0,stopToe:0,planted:false,turn:0,stopTurn:0,
      remember() {
        this.stop.copy(this.offset);
        this.stopToe=this.toe;
        this.stopTurn=this.turn;
      },
      requiredDrop(x,z) {
        return thigh+shin-sqrt(max(0,(thigh+shin)**2+a.x*a.x-x*x-z*z));
      },
      place(lateral,down,z) {
        // 先抵消躯干前倾，再在腿的屈伸平面内用余弦定理确定膝角。
        const tilt=body.rotation.x;
        const y=down*cos(tilt)-z*sin(tilt);
        const forward=z*cos(tilt)+down*sin(tilt);
        const vertical=sqrt(max(0,y*y+lateral*lateral-a.x*a.x));
        const d2=vertical*vertical+forward*forward;
        const bend=acos(clamp((d2-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1));
        leg.rotation.z=atan2(lateral,y)-atan2(a.x,vertical);
        leg.rotation.x=thighRest-atan2(forward,vertical)-atan2(shin*sin(bend),thigh+shin*cos(bend));
        knee.rotation.x=bend-kneeRest;
        footRotation.copy(body.quaternion).multiply(leg.quaternion).multiply(knee.quaternion);
        ankle.quaternion.copy(footRotation).invert();
        ankle.rotateY(this.turn);
        ankle.rotateX(this.toe+this.kneelToe);
      }
    };
  });
  const length=feet[0].length;
  const restCorrection=length+legs[0].knee.position.y+legs[0].ankle.position.y;
  let phase=0, weight=0, step=normalStep, dirX=0, dirZ=1, stopped=settleTime;
  let lastYaw=0, runWeight=0, run=0, supportFoot;
  let resumed=resumeTime, fromPhase=0;
  function reset(position) {
    previous.copy(position);
    phase=weight=runWeight=run=0;
    stopped=settleTime;
    resumed=resumeTime;
    body.rotation.y=0;
    for(const foot of feet) {
      foot.offset.set(0,0,0);
      foot.planted=false;
      foot.turn=0;
    }
  }
  function update(dt,hero,grounded,fast,crouch=0) {
    if (!grounded) {
      reset(hero.position);
      return 0;
    }
    travel.subVectors(hero.position,previous);
    previous.copy(hero.position);
    // 用碰撞后的位移推进步相。每一步交替支撑，支撑期脚相对髋部等速后移。
    const distance=hypot(travel.x,travel.z);
    const moving=distance>1e-6;
    const yaw=hero.rotation.y, turn=lastYaw-yaw;
    lastYaw=yaw;
    // 换挡时连续改变姿态，沿用同一步的支撑脚和落点。
    runWeight=clamp(runWeight+(moving && fast ? dt : -dt)/.2,0,1);
    run=smoothstep(runWeight,0,1);
    if (moving) {
      const x=(travel.x*cos(yaw)-travel.z*sin(yaw))/distance;
      const z=(travel.z*cos(yaw)+travel.x*sin(yaw))/distance;
      // 原路折返时反向播放当前步相，保留两脚的相对位置。
      if (x*dirX+z*dirZ<-.95) phase=(2-phase)%2;
      dirX=x;
      dirZ=z;
      if (stopped>0 && stopped<settleTime) {
        // 收步可能已换脚承重。保留当前姿态，以已落地的脚在行进方向上的位置续步。
        fromPhase=phase;
        resumed=0;
        for (const foot of feet) {
          foot.remember();
          foot.planted=foot.offset.y<1e-7;
        }
        const anchor=feet.find(foot=>foot.planted);
        if (anchor) {
          const along=anchor.offset.x*dirX+anchor.offset.z*dirZ;
          phase=(2+(anchor.side>0?1:0)-along/step)%2;
        }
      }
      resumed+=dt;
      // 步幅跟随实际速度，低速时缩短步幅，以留出双脚共同支撑的时间。
      const walkingStep=lerp(.7,normalStep,smoothstep(distance/dt,1.6,7));
      const target=fast?fastStep:walkingStep;
      const center=Math.round(phase);
      // 换速时保留距本步中心的实际距离，避免支撑脚随步幅改变而滑动。
      const offset=(phase-center)*step+distance;
      step=weight ? damp(step,target,16,dt) : target;
      phase=(center+offset/step)%2;
      stopped=0;
    } else {
      if (!stopped) {
        for(const foot of feet) foot.remember();
        supportFoot=feet[0].offset.y<=feet[1].offset.y ? feet[0] : feet[1];
        resumed=resumeTime;
      }
      stopped+=dt;
    }
    weight=clamp(weight+(moving ? dt/.14 : -dt/settleTime),0,1);
    if (stopped>=settleTime) phase=0;
    const blend=smoothstep(weight,0,1);
    const resume=smoothstep(resumed,0,resumeTime);
    const sway=lerp(cos(PI*fromPhase),cos(PI*phase),resume);
    const swing=lerp(sin(PI*fromPhase),sin(PI*phase),resume);
    // 停稳后左膝落地、右靴前踏。恢复移动时过渡到低姿步态。
    const kneel=crouch*(1-blend);
    const tilt=.32*crouch+blend*dirZ*lerp(.055,.28,run);
    const pelvis=-lerp(.105,.155,run)*blend*swing*dirZ;
    const c=cos(pelvis), s=sin(pelvis), shift=-lerp(.04,.021,run)*sway*blend;
    body.rotation.set(tilt,pelvis,0);
    // 在髋高处前倾和转胯，避免倾斜把整个骨架推向前方。
    body.position.set(shift-hipHeight*sin(tilt)*s,hipHeight*(1-cos(tilt)),-hipHeight*sin(tilt)*c);
    // 横移时缩短横向跨距，给两只靴子留出交错的空间。
    const lateral=abs(dirX);
    const reach=Math.min(length*lerp(.43,.405,run),.17/max(lateral,.01),step*.56);
    const contact=reach/step;
    // 走路在支撑中期升高，跑步则屈膝吸收冲击，在腾空期升高。
    const cushion=.016+.019*blend;
    const walkDrop=.022+swing*swing*(.06+.08*sway*sway);
    const runDrop=.105-.067*swing*swing;
    // 膝甲贴地时髋高约为腿长的 49%。按骨长缩放，兼容备用骨架。
    const kneeDrop=hipHeight+restCorrection-length*.494;
    let drop=lerp(cushion+.365*crouch+blend*lerp(walkDrop,runDrop,run),kneeDrop,kneel);
    for (const foot of feet) {
      const p=(phase+(foot.side<0?1:0))%2-1;
      const offset=foot.offset;
      if (moving) {
        const stance=abs(p)<=contact;
        const u=stance ? 0 : ((p<0?p+2:p)-contact)/(2-2*contact);
        const arc=sin(PI*u);
        // 步行低摆贴地，跑步蹬伸后脚跟向臀部回收，随后送膝。
        const recovery=(1-lateral)*(lerp(.075,.15,run)*sin(2*PI*u)+lerp(.025,.21,run)*arc);
        const along=stance ? -p*step : -reach*cos(PI*u)-recovery;
        const amount=stance ? 1 : blend+(1-blend)*smoothstep(.5-abs(p),0,.5-contact);
        // 横移时错开双脚，转向时限制跨越距离，但不能慢于角色本身。
        const rate=max(distance,dt*10);
        const track=foot.side*(.115+.18*lateral);
        const x=along*dirX*amount+(track-foot.stanceX)*smoothstep(weight,.4,1);
        const z=along*dirZ*amount+foot.side*.14*lateral*smoothstep(weight,.5,1);
        if (stance && foot.planted) {
          // 支撑期抵消转向和位移，脚掌保持落地时的世界位置及朝向。
          const oldX=foot.stanceX+offset.x, oldZ=offset.z;
          offset.x=oldX*cos(turn)+oldZ*sin(turn)-distance*dirX-foot.stanceX;
          offset.z=oldZ*cos(turn)-oldX*sin(turn)-distance*dirZ;
          foot.turn+=turn;
          // 支撑脚离地时接着用最后的支点，避免退回重启时的相对位置。
          if (resume<1) {
            foot.stop.x=offset.x;
            foot.stop.z=offset.z;
          }
        } else {
          offset.x+=clamp(lerp(foot.stop.x,x,resume)-offset.x,-rate,rate);
          offset.z+=clamp(lerp(foot.stop.z,z,resume)-offset.z,-rate,rate);
          foot.turn=resume<1 ? foot.stopTurn*(1-resume) : stance ? 0 : damp(foot.turn,0,24,dt);
        }
        const walkLift=.024+.054*arc;
        const runLift=.065+.22*arc*smoothstep(u,0,.3);
        const lift=amount*arc*lerp(walkLift,runLift,run);
        offset.y+=clamp(lerp(foot.stop.y,lift,resume)-offset.y,-dt*5,dt*5);
        foot.planted=stance && offset.y<1e-7;
        const heelStrike=lerp(-.19,-.035,run), pushOff=lerp(.4,.32,run);
        const t=(p/contact+1)/2;
        const roll=stance
          ? heelStrike*(1-smoothstep(t,0,.35))+pushOff*smoothstep(t,.56,1)
          : lerp(pushOff,heelStrike,smoothstep(u,.12,.82))+lerp(.12,.65,run)*arc;
        foot.toe=lerp(foot.stopToe,amount*roll*dirZ,resume);
      } else if (stopped<settleTime) {
        // 腾空时松键，离地较低的脚先落地承重，不能在空中等另一只脚收完。
        const first=smoothstep(stopped,0,settleTime/2);
        const t=foot===supportFoot ? smoothstep(stopped,settleTime/2,settleTime) : first;
        const land=foot===supportFoot ? smoothstep(stopped,0,.075) : first;
        const airborne=smoothstep(foot.stop.y,0,.06);
        const pullIn=foot===supportFoot ? .45*airborne*land : 0;
        offset.copy(foot.stop).multiplyScalar((1-t)*(1-pullIn));
        const lift=foot===supportFoot ? 1 : 1-airborne;
        offset.y=foot.stop.y*(1-land)+.065*lift*sin(PI*t)*smoothstep(foot.stop.length(),0,.28);
        foot.toe=foot.stopToe*(1-first);
        foot.turn=foot.stopTurn*(1-t);
        foot.planted=false;
      } else {
        offset.set(0,0,0);
        foot.toe=foot.turn=0;
        foot.planted=false;
      }
      // offset 是平放时的落点。绕脚跟或前掌旋转时补偿踝位移，保持接触点不滑动。
      const pivot=foot.toe<0 ? foot.heel : foot.forefoot;
      const dz=foot.soleHeight*sin(foot.toe)+pivot*(1-cos(foot.toe));
      foot.height=offset.y+pivot*sin(foot.toe)+foot.soleHeight*(cos(foot.toe)-1);
      const x=foot.stanceX+foot.side*.064*crouch+offset.x+dz*sin(foot.turn)-shift;
      const rear=foot.side>0;
      const z=lerp(offset.z+dz*cos(foot.turn),(rear?-.603:.502)*length,kneel);
      if(rear){
        // 收起脚跟，让靴尖支撑后脚；不要把踝关节求解到地面以下。
        foot.height=lerp(foot.height,foot.forefoot*1.14-foot.soleHeight,kneel);
      }
      foot.kneelToe=rear?1.34*kneel:0;
      foot.lateral=x*c-z*s-foot.hipX;
      foot.forward=x*s+z*c;
      drop=max(drop,foot.requiredDrop(foot.lateral,foot.forward)-foot.height+cushion);
    }
    body.position.y+=restCorrection-drop;
    for (const foot of feet) {
      foot.place(foot.lateral,foot.length-drop-foot.height,foot.forward);
    }
    // 提前少许补偿手臂的阻尼，让手掌和对侧脚同时到达前方。
    return blend*(swing*cos(.24)+sway*sin(.24))*(dirZ+.55*dirX);
  }
  return {reset,update,get motion(){return smoothstep(weight,0,1)},get run(){return run}};
}
