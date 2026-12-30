// 火花按初速度、阻力和重力在 GPU 上积分。命中光、冲击波、地表余热共用另一批面片。
function createCombatFX(T,scene){
  const clock={value:0},origin=new T.Vector3(),forward=new T.Vector3();
  function batch(name,limit,vertexShader,fragmentShader){
    const geometry=new T.InstancedBufferGeometry();
    const plane=new T.PlaneGeometry(2,2);
    geometry.setIndex(plane.index);
    geometry.setAttribute('position',plane.attributes.position);
    const streams=['source','motion','light'].map(key=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(4*limit),4).setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(key,a);
      return a;
    });
    const [source,motion,light]=streams;
    const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
      transparent:true,blending:T.AdditiveBlending,depthWrite:false,forceSinglePass:true,side:T.DoubleSide,
      uniforms:{clock},
      vertexShader:`attribute vec4 source,motion,light;
        uniform float clock;
        varying vec2 local;varying vec3 tint;varying float t,mode;
        void main(){
          float age=max(0.,clock-source.w);
          t=light.w>0.?min(1.,age/light.w):1.;
          mode=motion.w;local=position.xy;tint=light.rgb;
          if(t>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
          ${vertexShader}
        }`,
      fragmentShader:`varying vec2 local;varying vec3 tint;varying float t,mode;
        void main(){${fragmentShader}}`
    }));
    mesh.name=name;
    mesh.layers.set(1);
    mesh.frustumCulled=false;
    mesh.visible=false;
    mesh.renderOrder=2;
    scene.add(mesh);
    let head=0,expires=0;
    return {
      emit(p,x,y,z,w,color,life){
        source.setXYZW(head,p.x,p.y,p.z,clock.value);
        motion.setXYZW(head,x,y,z,w);
        light.setXYZW(head,color.r,color.g,color.b,life);
        head=(head+1)%limit;
        expires=Math.max(expires,clock.value+life);
        for(const a of streams)a.needsUpdate=true;
        mesh.visible=true;
      },
      update(){if(clock.value>=expires)mesh.visible=false},
      clear(){mesh.visible=false;head=expires=0;light.array.fill(0)}
    };
  }
  const sparks=batch('Impact | molten streaks',320,`
    float drag=(1.-exp(-3.7*age))/3.7;
    vec3 p=source.xyz+drag*motion.xyz;
    p.y-=8.5*age*age;
    vec3 v=motion.xyz*exp(-3.7*age)-vec3(0.,17.*age,0.);
    vec4 eye=viewMatrix*vec4(p,1.);
    vec2 trail=(mat3(viewMatrix)*v).xy;
    vec2 dir=normalize(trail+vec2(.0001));
    eye.xy+=trail*(local.y-1.)*.012+mode*(1.-t)*vec2(-dir.y,dir.x)*local.x;
    gl_Position=projectionMatrix*eye;`,`
    float heat=(1.-t)*(1.-t);
    float k=1.-abs(local.x);
    gl_FragColor=vec4((tint*2.6+vec3(1.25,.94,.67)*heat)*heat*k*(1.+local.y),1.);`);
  const shock=batch('Impact | shock fronts',36,`
    float size=motion.x*(1.-pow(1.-t,3.));
    vec4 eye=viewMatrix*vec4(source.xyz,1.);
    if(mode>1.5&&mode<2.5){
      vec3 p=source.xyz+vec3(local.x,0.,local.y)*size;
      eye=viewMatrix*vec4(p,1.);
    }else{
      if(mode<.5)size=motion.x*(.55+.45*t);
      if(mode>2.5)eye.y+=motion.y*t;
      eye.xy+=local*size;
    }
    gl_Position=projectionMatrix*eye;`,`
    float r=length(local);
    float a=atan(local.y,local.x+.00001);
    float fall=1.-t;
    float edge=.78+.027*sin(a*13.+t*7.)+.016*cos(a*31.-4.*t);
    float band=abs(r-edge);
    float rays=pow(.5+.5*sin(a*21.+sin(8.*a)*3.),6.);
    vec3 c;
    if(mode<.5){
      float streak=exp(-abs(local.y)*75.)*exp(-abs(local.x)*3.6);
      float flare=exp(-r*6.2)+streak*.47+rays*.6*exp(-r*4.3);
      c=(tint*3.1+vec3(2.6,2.4,2.1)*exp(-r*13.))*flare*fall*fall;
    }else if(mode>2.5){
      // 破片在膨胀的火团外沿卷起，火芯先熄灭。
      vec2 q=local*6.+vec2(0.,3.*t);
      float turbulence=sin(q.x+cos(q.y*2.))+cos(q.y*1.7+sin(q.x*2.4));
      float plume=r+.093*turbulence+.04*sin(19.*a+t*11.)+.04*cos(q.x*6.+q.y*4.);
      float shell=1.-smoothstep(.43,.88,plume);
      float ignition=smoothstep(.12,.42,plume+.41-t);
      c=mix(vec3(1.22,.12,.013),vec3(2.8,1.51,.46),shell*fall)*shell*fall*ignition;
    }else{
      float front=exp(-band*58.)+exp(-band*11.)*.36;
      float corona=exp(-abs(r-.54)*9.)*(.19+.55*rays);
      c=tint*(front+corona)*fall*fall*(mode>1.5?1.4:.8);
    }
    gl_FragColor=vec4(c*(1.-smoothstep(.88,1.,r)),1.);`);
  const tint=new T.Color(),hot=new T.Color(0xff8d32);
  let tier=0;
  function burst(p,color,scale=1,axis=null,ground=false,blast=false){
    tint.set(color);
    shock.emit(p,1.85*scale,0,0,0,tint,.17);
    shock.emit(p,1.08*scale,0,0,1,tint,.24);
    if(blast)shock.emit(p,1.71*scale,scale*.7,0,3,tint,.48);
    if(ground){
      origin.copy(p);origin.y=.065;
      shock.emit(origin,3.45*scale,0,0,2,tint,.47);
    }
    const n=Math.ceil((scale>1.3?46:21)/(1+tier*.6));
    if(axis)forward.copy(axis).normalize().multiplyScalar(-.62);
    else forward.set(0,.18,0);
    for(let i=0;i<n;i++){
      const angle=Math.random()*6.283185,y=Math.random()*2-1;
      const r=Math.sqrt(1-y*y),speed=(5+Math.random()*13)*Math.sqrt(scale);
      sparks.emit(p,(r*Math.cos(angle)+forward.x)*speed,(y+forward.y+.21)*speed,
        (r*Math.sin(angle)+forward.z)*speed,.015+Math.random()*.026,i%3?tint:hot,.16+Math.random()*.34);
    }
  }
  return {burst,update(dt,quality){
    tier=quality;clock.value+=dt;sparks.update();shock.update();
  },reset(){clock.value=0;sparks.clear();shock.clear()}};
}

// 沿束轴生成始终朝向相机的截面，避免视线穿入圆柱后整束消失。沿束流传播的激波和扭转光丝只需一次绘制。
function createArcBeam(T,length,radius,heavy=false){
  const geo=new T.PlaneGeometry(2*radius,length,1,12);
  geo.rotateX(Math.PI/2);geo.translate(0,0,length*.5);
  const age={value:0};
  const mesh=new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{age,heavy:{value:heavy?1:0}},
    vertexShader:`
      varying vec2 coord; varying float facing;
      void main(){
        vec4 p=modelViewMatrix*vec4(0.,0.,position.z,1.);
        vec3 axis=normalize(modelViewMatrix[2].xyz);
        vec3 side=normalize(cross(axis,p.xyz)+vec3(.000001));
        p.xyz+=side*position.x*length(modelViewMatrix[0].xyz);
        facing=uv.x*2.-1.;
        coord=vec2(facing*2.7,uv.y*length(modelMatrix[2].xyz)*${length.toFixed(1)});
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 coord; varying float facing;
      uniform float age,heavy;
      void main(){
        float z=coord.y,t=age*27.,a=coord.x;
        float r2=facing*facing;
        float surge=pow(.5+.5*cos(z*1.43-t*2.),6.);
        float w=sin(z*2.44-t+a*3.+.72*sin(z*6.-t));
        float coil=exp(-abs(w)*12.);
        float core=exp(-r2*(37.-12.*surge));
        float film=exp(-r2*6.)*(.61+.35*surge)+.35*coil;
        vec3 gas=mix(vec3(.036,.42,1.55),vec3(.02,1.07,1.37),heavy);
        vec3 white=vec3(4.2,4.7,5.4)*core;
        vec3 wave=vec3(1.,.47,.13)*surge*exp(-abs(r2-.48)*10.);
        gl_FragColor=vec4(white+gas*film+wave,(.95+.05*sin(z*8.-t))*(1.-smoothstep(.62,.99,abs(facing))));
      }`
  }));
  mesh.name=heavy?'Nano | induction':'Reactor | unibeam';
  mesh.renderOrder=2;
  return {mesh,age};
}
