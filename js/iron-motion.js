// 位移交给原有的连续碰撞检测。翻滚只改变骨架的父变换，脚步 IK 仍按实际位移求解。
function createIronMotion(T,hero,body,controls,audio) {
  const {damp,smoothstep,clamp}=T.MathUtils;
  const {sin,cos,PI}=Math;
  const velocity=new T.Vector3(),dash=new T.Vector3(),axis=new T.Vector3();
  const rest=new T.Quaternion(),origin=new T.Vector3(),spin=new T.Quaternion(),offset=new T.Vector3();
  const aim=new T.Quaternion(),euler=new T.Euler();
  const roll=new T.Quaternion();
  let evadeSide=1, airStep=0, accelerating=false;
  let low=false, crouch=0, left=0, duration=0, cooldown=0, airborne=false;
  let orbit=0, tilt=0, modified=false;
  function restore(){
    if(!modified)return;
    body.position.copy(origin); body.quaternion.copy(rest);
    modified=false;
  }
  function reset(){
    restore();
    low=airborne=false;
    left=crouch=duration=cooldown=orbit=tilt=0;
    evadeSide=1;airStep=0;accelerating=false;roll.identity();
    velocity.setScalar(0);
  }
  // 移动、翻滚和氮气推进共享相机坐标，斜向分量先归一化。
  function direction(out,yaw,forwardDefault=false){
    const x=+controls.held('right')-controls.held('left');
    const f=(+controls.held('forward')-controls.held('back')) || (forwardDefault && !x ? 1 : 0);
    const a=yaw+orbit;
    return out.set(x*cos(a)-f*sin(a),0,-f*cos(a)-x*sin(a)).normalize();
  }
  function dodge(air,yaw){
    if(cooldown>0)return false;
    direction(dash,yaw,!air);
    if(air && !dash.lengthSq()){
      // 悬停时交替向右、向左闪开，保持准星朝向。
      const a=yaw+orbit;
      dash.set(evadeSide*cos(a),0,-evadeSide*sin(a));
      evadeSide*=-1;
    }
    airborne=air;
    left=duration=air?.3:.52;
    cooldown=air?1.45:1.04;
    if(air)velocity.setScalar(0);
    audio.play(air?'pointLaunch':'dodge');
    return true;
  }
  function tick(dt,onFloor,drag,yaw,pitch){
    restore();
    cooldown=Math.max(0,cooldown-dt);
    // 以进度差计算单次 10 米位移，结束时没有残余冲量。碰撞仍由 move 处理。
    const before=left;
    if(onFloor && airborne)left=0;
    left=Math.max(0,left-dt);
    airStep=airborne && before && !onFloor ?
      10*(smoothstep(before,0,duration)-smoothstep(left,0,duration)) : 0;
    accelerating=!onFloor && !airStep && controls.held('accelerate');
    if(!onFloor)low=false;
    roll.identity();
    if(left && !airborne){
      axis.set(dash.z,0,-dash.x);
      roll.setFromAxisAngle(axis,rollAngle());
    }
    crouch=damp(crouch,low?1:0,15,dt);
    if(!drag){
      orbit=damp(orbit,0,12,dt); tilt=damp(tilt,0,12,dt);
      if(Math.abs(orbit)+Math.abs(tilt)<.0002)orbit=tilt=0;
    }
    aim.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));
    const diff=PI+yaw-hero.rotation.y;
    hero.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-21*dt));
  }
  function travel(input,speed,dt,auto){
    if(auto){velocity.copy(auto.motion);return input.copy(velocity).multiplyScalar(dt);}
    if(airStep)return input.copy(dash).multiplyScalar(airStep);
    if(left>0){
      const force=sin(PI*left/duration);
      velocity.copy(dash).multiplyScalar(5+11*force);
    }else{
      velocity.lerp(input.multiplyScalar(speed),1-Math.exp(-dt*(speed>15?17:22)));
      if(velocity.lengthSq()<.0004)velocity.setScalar(0);
    }
    return input.copy(velocity).multiplyScalar(dt);
  }
  function rollAngle(){
    return 2*PI*smoothstep(1-left/duration,.055,.945);
  }
  function pose(legs,arms,torso,head,clearance=1){
    if(!left)return;
    rest.copy(body.quaternion);origin.copy(body.position);modified=true;
    const t=1-left/duration,k=smoothstep(t,0,.22)*(1-smoothstep(t,.72,1));
    const a=hero.rotation.y, x=dash.x*cos(a)-dash.z*sin(a),z=dash.x*sin(a)+dash.z*cos(a);
    axis.set(z,0,-x);
    spin.setFromAxisAngle(axis,airborne?.59*sin(t*PI)*clearance:rollAngle());
    const center=airborne?1.16:.94;
    offset.set(0,center,0);
    body.position.sub(offset).applyQuaternion(spin).add(offset);
    body.position.y-=(airborne?0:.225*k);
    body.quaternion.premultiply(spin);
    if(airborne)return;
    torso.rotation.x+=.49*k;head.rotation.x+=.46*k;
    for(let i=0;i<2;i++){
      const {leg,knee,ankle}=legs[i],{arm,elbow}=arms[i];
      leg.rotation.x=T.MathUtils.lerp(leg.rotation.x,-1.45+i*.22,k);
      knee.rotation.x=T.MathUtils.lerp(knee.rotation.x,2.13,k);
      ankle.rotation.x*=1-k;
      arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-1.1,k);
      elbow.rotation.x=T.MathUtils.lerp(elbow.rotation.x,-1.34,k);
    }
  }
  return {reset,dodge,direction,tick,travel,pose,aim,roll,
    get accelerating(){return accelerating;},
    get nitro(){return left && airborne ? sin(PI*left/duration) : 0;},
    releaseOrbit(){orbit=tilt=0;},
    toggle(){low=!low;},
    rotate(dx,dy,pitch){
      const next=orbit-dx*.004;
      orbit=Math.atan2(sin(next),cos(next));
      tilt=clamp(pitch+tilt-dy*.004,-1.2,1.18)-pitch;
    },
    get yaw(){return orbit;},get pitch(){return tilt;},get crouch(){return crouch;},
    get cooldown(){return cooldown;},get dash(){return left>0;},get airDash(){return left>0 && airborne;}
  };
}
