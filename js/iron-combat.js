// 两种相机共用出拳、蓄能和后坐时间轴。一次按下只选择一只手。
function createIronAttacks(T, audio) {
  const {smoothstep, damp}=T.MathUtils;
  const hands=[0,1].map(()=>({lift:0, draw:0, charge:0, recoil:0, reach:0, guard:0, grip:0}));
  let side=1, fist=1, punch=0, priming=0, pending=false;
  function reset() {
    side=fist=1;
    punch=priming=0;
    pending=false;
    for (const h of hands) for (const k of Object.keys(h)) h[k]=0;
  }
  function tick(dt, held, mouse, cd, occupied=false,shield=false) {
    // 武器出招期间保留按下的掌心炮请求，收势后再蓄能。
    if(occupied) held=mouse=false;
    if (pending && !occupied && !punch && !priming) {
      side=shield?0:1-side;
      priming=Math.max(.14,cd);
      pending=false;
      audio.play('capacitor');
    }
    if(shield)side=fist=0;
    if (mouse && !punch && !priming && !held && cd<.08) startPunch(shield);
    const before=punch;
    punch=Math.max(0,punch-dt);
    const shoot=priming>0 ? priming<=dt : held && !punch && cd<=0;
    priming=Math.max(0,priming-dt);
    for (let i=0;i<2;i++) {
      const h=hands[i], active=i===side && !punch && (priming>0 || held || shoot || cd>.095);
      const t=i===fist && punch>0 ? .44-punch : 0;
      h.guard=smoothstep(t,0,.09)*(1-smoothstep(t,.24,.44));
      h.reach=smoothstep(t,.07,.175)*(1-smoothstep(t,.21,.395));
      h.grip=punch>0 ? (i===fist ? h.guard : .34) : 0;
      h.lift=damp(h.lift,active ? 1 : 0,active ? 30 : 16,dt);
      // 全身骨架需要走完整个抬臂弧线，头盔内的短行程手套仍使用 lift。
      h.draw=T.MathUtils.clamp(h.draw+dt*(active ? 8 : -5.5),0,1);
      h.charge=active ? smoothstep(1-(priming || cd)/.14,0,1) : 0;
      h.recoil=i===side && !priming ? smoothstep(cd,.09,.18) : 0;
    }
    return {shoot, side, contact:before>.265 && punch<=.265};
  }
  function startPunch(shield=false) {
    if (priming || punch || pending) return;
    fist=shield?0:1-fist;
    punch=.44;
    audio.play('swing');
  }
  return {hands,tick,reset,startPunch,arm(){pending=true;},
    get charging(){return priming>0;},get punching(){return punch>0;}};
}

// 可复用的脉冲弹。沿飞行方向为正 Z，尾迹始终截在当前飞行距离内。
function createRepulsor(T, glow) {
  const bolt=new T.Group();
  bolt.name='Repulsor';
  const head=new T.Mesh(new T.SphereGeometry(1,12,8),new T.MeshBasicMaterial({color:0xfff9de,toneMapped:false}));
  head.scale.set(.043,.043,.145);
  bolt.add(head);
  glow(bolt,0xffbd54,0,0,0,.78,.78,.88);
  glow(bolt,0xffedac,0,0,0,1.35,.12,.8);
  const pulse=new T.Group();
  pulse.name='RepulsorPulse';
  bolt.add(pulse);
  const tube=new T.CylinderGeometry(1,.55,1,12,8,true);
  tube.rotateX(Math.PI/2);
  tube.translate(0,0,-.5);
  const material=new T.ShaderMaterial({
    uniforms:{intensity:{value:1}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying float along;
      varying float facing;
      void main(){
        along=uv.y;
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 axis=normalize(modelViewMatrix[2].xyz);
        vec3 radial=-p.xyz+axis*dot(axis,p.xyz);
        facing=abs(dot(normalize(normalMatrix*normal),normalize(radial)));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      uniform float intensity;
      varying float along;
      varying float facing;
      void main(){
        float f=smoothstep(0.,.07,along)*(.62+.38*along);
        float core=pow(facing,12.);
        vec3 light=vec3(1.,.36,.045)*pow(facing,2.)+core*vec3(1.,1.25,1.);
        gl_FragColor=vec4(light,f*intensity);
      }`
  });
  pulse.add(new T.Mesh(tube,material));
  const scatter=material.clone();
  scatter.uniforms.intensity.value=.18;
  const fringe=new T.Mesh(tube,scatter);
  fringe.scale.set(2.7,2.7,1);
  pulse.add(fringe);
  // 细热芯与外层等离子光分开，贴近视线轴时也有清晰的光路。
  const core=new T.Mesh(tube,head.material);
  core.scale.set(.18,.18,1);
  pulse.add(core);
  return bolt;
}

// 在喷口局部坐标中生成交叉的流动尾焰。边缘溶解，亮芯、激波和焰尾分别衰减。
function createBootJet(T,parent,y,glow) {
  const root=new T.Group();
  root.name='BootJet';
  parent.add(root);
  root.position.set(0,y,.034);
  const geo=new T.PlaneGeometry(.53,1,1,12);
  geo.translate(0,-.5,0);
  const mat=new T.ShaderMaterial({
    uniforms:{clock:{value:0},power:{value:0}},
    transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=vec2(uv.x*2.-1.,1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float clock, power;
      float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
      float noise(vec2 p){
        vec2 i=floor(p),q=fract(p); q=q*q*(3.-2.*q);
        return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);
      }
      void main(){
        float t=v.y;
        vec2 uv=vec2(v.x*9.,t*8.-clock*18.);
        float n=noise(uv)*.64+noise(uv*2.7)*.36;
        float cell=.5+.5*cos(t*34.-clock*3.);
        float r=abs(v.x+(n-.5)*t*.42);
        float width=(.34+.09*cell+.19*t)*(1.-.45*t);
        float fade=1.-smoothstep(.1+.32*n,.76+.24*n,t);
        float core=exp(-14.*r*r/(width*width))*(1.-smoothstep(.15,.69,t));
        float gas=exp(-3.6*r*r/(width*width))*(.4+n*.76+.3*cell);
        float haze=exp(-5.*r*r);
        vec3 color=vec3(.24,.65,1.)*gas+vec3(1.,.87,.64)*core+vec3(.09,.19,.55)*haze*.35;
        gl_FragColor=vec4(color,fade*(.67+.21*power));
      }`
  });
  for(let i=0;i<3;i++){
    const sheet=new T.Mesh(geo,mat);
    sheet.rotation.y=i*Math.PI/3;
    root.add(sheet);
  }
  glow(root,0x72caff,0,-.08,0,.71,.71,.7);
  glow(root,0xfff8dd,0,-.028,0,.33,.29,1);
  root.visible=false;
  root.throttle=(time,boost,phase)=>{
    mat.uniforms.clock.value=time+phase*1.37;
    mat.uniforms.power.value=boost;
    root.scale.y=(.96+boost*1.05)*(1+.046*Math.sin(39*time+phase*2)+.036*Math.sin(73*time));
  };
  return root;
}
