// 过场使用实战模型与当前街区。清场时只销毁已有刚体，整座城市的灰化由合成层和一批粒子完成。
function createTitanArena({T,scene,camera,hero,atmosphere,audio,glowMap,paving,cloudNoise,buildings,
                           reducedMotion,prepare,clearCity,restoreCity,resume}) {
  const {smoothstep}=T.MathUtils, tau=Math.PI*2;
  const stage=new T.Group(), intro=new T.Group();
  let model,previous,cleared=false,charged=false;
  const floorMap=paving.clone();
  floorMap.repeat.setScalar(110);
  const basalt=new T.MeshStandardMaterial({color:0x54455e,map:floorMap,roughness:.81,metalness:.18});
  const floor=new T.Mesh(new T.PlaneGeometry(1200,1200),basalt);
  floor.rotation.x=-Math.PI/2;
  floor.receiveShadow=true;
  stage.add(floor);
  // 使用已有的云噪声打破铺装重复感，黑曜石裂隙只在冲击波扫过时变亮。
  const clock={value:0}, surge={value:0}, front={value:new T.Vector4(0,0,100,0)};
  basalt.color.setHex(0x524b65);
  basalt.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{arenaClock:clock,surge,front,basaltNoise:{value:cloudNoise||paving}});
    shader.vertexShader='varying vec2 rockXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrockXZ=vec2(position.x,-position.y);');
    shader.fragmentShader=`varying vec2 rockXZ;
      uniform sampler2D basaltNoise;
      uniform float arenaClock,surge;
      uniform vec4 front;
      `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p=rockXZ;
      float macro=texture2D(basaltNoise,p*.022).r;
      float grain=texture2D(basaltNoise,p*.09+macro*.17).r;
      diffuseColor.rgb*=mix(vec3(.29,.29,.42),vec3(1.32,1.09,1.04),smoothstep(.2,.76,macro));
      float seam=abs(grain-.46+.13*(macro-.5));
      float line=1.-smoothstep(.0,.006+fwidth(seam),seam);
      float dist=abs(length(p-front.xy)-front.z);
      float shock=front.w*exp(-dist*1.6);
      float heat=smoothstep(.44,.73,macro)*(.6+.4*sin(arenaClock*.91+macro*14.));
      totalEmissiveRadiance+=vec3(.58,.137,.023)*line*(heat*(.29+surge)+2.8*shock)
        +vec3(.23,.046,.19)*shock*(.42+grain);
      `);
  };
  // 场外玄武岩柱、悬浮碎片及高空陨石共用一批带棱面的实例。
  const stoneGeo=new T.IcosahedronGeometry(1,2);
  const verts=stoneGeo.attributes.position;
  for(let i=0;i<verts.count;i++){
    const x=verts.getX(i),y=verts.getY(i),z=verts.getZ(i);
    const k=.88+.11*Math.sin(14*x+7*y)+.065*Math.sin(31*z-3*y);
    verts.setXYZ(i,k*x*(1-.26*y)+.19*y,k*y,k*z);
  }
  stoneGeo.computeVertexNormals();
  const shards=new T.InstancedMesh(stoneGeo,
    new T.MeshStandardMaterial({roughness:.79,metalness:.29,flatShading:true}),320);
  const dummy=new T.Object3D(), stoneColor=new T.Color();
  let seed=38947;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<320;i++){
    const flying=i%4===0;
    const a=rand()*tau,r=74+rand()*128;
    const w=flying?.21+rand()**3*2.7:2+rand()*6;
    const height=flying?w*1.4:w*(1.28+2.6*Math.pow(.5+.5*Math.cos(a*9),2));
    dummy.position.set(Math.sin(a)*r,flying?10+rand()*39:-1,Math.cos(a)*r);
    dummy.rotation.set(rand()*.52-.26,rand()*tau,rand()*.65-.325);
    dummy.scale.set(w,height,w*.74);
    dummy.updateMatrix();
    shards.setMatrixAt(i,dummy.matrix);
    shards.setColorAt(i,stoneColor.setHex(i%5===0?0x69435f:0x39263f).multiplyScalar(.48+rand()*.77));
  }
  function volcanicRock(shader){
    Object.assign(shader.uniforms,{arenaClock:clock,surge,crust:{value:cloudNoise||paving}});
    shader.vertexShader='varying vec3 stone;uniform float arenaClock,surge;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        if(instanceMatrix[3].y>0.)transformed.y+=.29*sin(arenaClock*.49+instanceMatrix[3].x)+.2*surge;
        stone=(instanceMatrix*vec4(position,1.)).xyz;
      #else
        stone=position*.43;
      #endif`);
    shader.fragmentShader='varying vec3 stone;uniform float surge;uniform sampler2D crust;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 coord=vec2(dot(stone.xz,vec2(.7,.51)),stone.y+.29*stone.x);
      float vein=texture2D(crust,coord*.049).r;
      float fleck=texture2D(crust,coord*.19+vein*.15).r;
      float crack=1.-smoothstep(.003,.022,abs(vein-.46+.087*(fleck-.52)));
      float dust=clamp(.6-stone.y*.065,.0,.65);
      diffuseColor.rgb*=.29+fleck*.95+smoothstep(.22,.72,vein)*.56;
      totalEmissiveRadiance+=vec3(.93,.19,.045)*crack*smoothstep(.48,.67,fleck)*(.57+surge)
        +vec3(.42,.12,.21)*dust;
    `);
  }
  shards.material.onBeforeCompile=volcanicRock;
  stage.add(shards);
  const emberGeo=new T.BufferGeometry(), ashSeeds=[];
  for(let i=0;i<640;i++)ashSeeds.push(rand()*84-42,rand()*16,rand()*84-42);
  emberGeo.setAttribute('position',new T.Float32BufferAttribute(ashSeeds,3));
  const embers=new T.Points(emberGeo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{arenaClock:clock,surge},
    vertexShader:`uniform float arenaClock,surge;
      varying float light;
      void main(){
        vec3 p=position;
        p.y=mod(p.y+arenaClock*(.43+.12*sin(p.z)),16.);
        p.x+=1.35*sin(p.z+arenaClock*.5)+.9*sin(p.y);
        vec4 eye=viewMatrix*vec4(p,1.);
        light=smoothstep(1.,4.,-eye.z)*sin(.19635*p.y)*(.35+.15*sin(3.*arenaClock+p.x)+surge*.4);
        gl_PointSize=clamp(86./max(1.,-eye.z),1.,7.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying float light;
      void main(){vec2 q=gl_PointCoord*2.-1.;gl_FragColor=vec4(1.7,.53,.15,light*max(0.,1.-dot(q,q)));}`
  }));
  stage.add(embers);
  function strike(p,power){
    if(!cleared||power<.8||front.value.w>power)return;
    front.value.set(p.x,p.z,0,power);
  }
  function animate(dt,tier,fx){
    if(!cleared)return;
    if(!reducedMotion.matches)clock.value+=dt;
    front.value.z+=dt*18;
    front.value.w=Math.max(0,front.value.w-dt*3.3);
    surge.value=reducedMotion.matches?0:Math.min(1,(fx?.attack||0)*.64+(fx?.charge||0)*.41+front.value.w*.34);
    shards.count=[320,240,160,110][tier];
    emberGeo.setDrawRange(0,640>>tier);
    embers.visible=tier<3;
  }

  // 远山留在移动边界外，地面刻纹和六色嵌石共用一批线段。
  const ridge=new T.PlaneGeometry(1,1,768,10);
  const attr=ridge.attributes.position;
  for(let row=0;row<=10;row++)for(let j=0;j<=768;j++){
    const a=j*tau/768;
    const r=461+row*13+6*Math.sin(a*33+row);
    const peak=83+Math.sin(a*9)*26+Math.sin(a*23)*17+Math.sin(a*61)*13+
      Math.sin(a*109)*5+Math.cos(a*277)*3;
    const slope=1-Math.abs(row-7)/7;
    const h=-10+peak*slope+7*Math.sin(a*71+row*.7)+3*Math.sin(a*193+row*2);
    attr.setXYZ(row*769+j,r*Math.sin(a),h,r*Math.cos(a));
  }
  ridge.computeVertexNormals();
  const mountains=new T.MeshStandardMaterial({color:0x654362,flatShading:true,side:T.DoubleSide});
  mountains.onBeforeCompile=volcanicRock;
  stage.add(new T.Mesh(ridge,mountains));
  const lines=[],colors=[],tint=new T.Color();
  function segment(r,a,s,b,color=0xbe9059){
    lines.push(Math.sin(a)*r,.014,Math.cos(a)*r,Math.sin(b)*s,.014,Math.cos(b)*s);
    tint.set(color);
    for(let i=0;i<2;i++)colors.push(tint.r,tint.g,tint.b);
  }
  const gems=[0x529dff,0xffda54,0xff4752,0xba76ff,0x58fec7,0xff883d];
  for(const radius of [10,23,35.55,48]){
    for(let j=0;j<192;j++){
      const a=tau*j/192,b=tau*(j+1)/192;
      segment(radius,a,radius,b);
      segment(radius+.45,a,radius+.45,b,0x926645);
      if(j%4===0)segment(radius,a,radius+(j%16===0?1.3:.6),a);
      if(j%32===0)for(const side of [-1,1]){
        const corner=a+side*.82/radius,color=gems[j/32];
        segment(radius-2,a,radius,corner,color);
        segment(radius,corner,radius+2,a,color);
      }
    }
  }
  // 从中心向外延伸的熔痕只绘制在地面，不参与碰撞。
  for(let i=0;i<43;i++){
    let a=i*2.4, r=2+Math.random()*41;
    const width=.5+Math.random();
    for(let j=0;j<26;j++){
      const b=a+(Math.random()-.5)*width/Math.sqrt(r),s=r+Math.random()*5;
      segment(r,a,s,b,j%7===0?0xef9946:0x7d4652);
      if(j%4===0)segment(s,b,s+2,b+.014,0x955042);
      a=b;r=s;
    }
  }
  const etching=new T.BufferGeometry();
  etching.setAttribute('position',new T.Float32BufferAttribute(lines,3));
  etching.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  stage.add(new T.LineSegments(etching,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.72,depthWrite:false})));

  const wave=new T.Mesh(new T.RingGeometry(.96,1,128),new T.MeshBasicMaterial({
    color:0xffc57a,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
  wave.rotation.x=-Math.PI/2;
  wave.position.y=.34;
  const energy=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:0xe6a1ff,
    blending:T.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true}));
  energy.layers.set(1);
  intro.add(wave,energy);
  const dust=[];
  for(const b of buildings){
    const height=Math.max(6,...b.bounds.map(part=>part.height));
    for(let i=0;i<48;i++)dust.push(b.x+Math.random()*26-13,height*Math.random(),b.z+Math.random()*26-13);
  }
  const ash=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(dust,3)),
    new T.PointsMaterial({size:1.05,color:0xffb980,map:glowMap,transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,fog:false}));
  ash.layers.set(1);
  intro.add(ash);
  const radius=36, ceiling=12;
  const contains=(p,margin=0)=>Math.hypot(p.x,p.z)<=radius-margin;
  function constrain(p){
    const d=Math.hypot(p.x,p.z);
    if(d>radius){p.x*=radius/d;p.z*=radius/d}
    return p;
  }
  // 光幕在脚边最亮，镜头越过边界回看时不遮挡战斗。
  const rim=new T.Mesh(new T.CylinderGeometry(radius,radius,1.6,192,1,true),
    new T.ShaderMaterial({
      side:T.BackSide,transparent:true,depthWrite:false,
      vertexShader:`varying vec2 st;
        void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec2 st;
        void main(){
          float tick=step(.92,fract(st.x*96.));
          float edge=1.-smoothstep(.025,.075,st.y);
          gl_FragColor=vec4(mix(vec3(.65,.32,1.),vec3(1.,.83,.53),edge),
            (1.-st.y)*(1.-st.y)*(.34+.26*tick+.66*edge));
        }`
    }));
  rim.position.y=.8;
  stage.add(rim);
  function enterArena(){
    front.value.set(0,0,100,0);
    surge.value=clock.value=0;
    cleared=true;
    clearCity();
    // 在城市移除后才允许模型加入场景，预加载完成也不会提前露出。
    scene.add(stage,model.g);
  }
  function start(actor,direct=false){
    model=actor;
    model.reset();
    previous=atmosphere.getCurrent().id;
    prepare();
    hero.visible=false;
    hero.position.set(0,0,23);
    model.g.position.set(0,0,0);
    model.g.rotation.y=0;
    if(direct){enterArena();return}
    scene.add(intro);
    audio.play('stone3');
  }
  function frame(t,dt){
    const release=.82, end=2.72;
    if(!charged && t>=release){
      charged=true;
      audio.play('collapse');
      audio.play('slam');
      atmosphere.setPreset('titan');
    }
    const k=Math.pow(smoothstep(t,release,end),1.55);
    if(!cleared && t>=end)enterArena();
    if(!cleared){
      const pull=reducedMotion.matches?0:smoothstep(t,0,end);
      camera.position.set(12+26*pull,97+103*pull,87+112*pull);
      camera.lookAt(0,5,0);
      energy.position.set(0,84-70*smoothstep(t,0,release),0);
      energy.scale.setScalar(12+74*smoothstep(t,0,release));
      energy.material.opacity=1-smoothstep(t,release,release+.55);
      wave.scale.setScalar(3+440*k);
      atmosphere.dissolve(k);
    }else{
      atmosphere.dissolve(smoothstep(t,end,end+.37)-1);
      const pull=reducedMotion.matches?1:smoothstep(t,end+.62,5);
      camera.position.set(-1.4+2.18*pull,1.22+.93*pull,6.2+22.36*pull);
      camera.lookAt(.78*pull,2.3+.48*pull,0);
      camera.fov=55+8*pull;camera.updateProjectionMatrix();
      const f=(t-end)*38;
      if(f<48)model.sample('F29_Release',f,dt);
      else model.pose(dt,false,0,false,1);
      energy.position.copy(model.stone(3));
      energy.scale.setScalar(1.55);
      energy.material.opacity=1-smoothstep(t,end+.5,end+1.32);
    }
    ash.position.set(8*k,24*k,4*k);
    ash.scale.set(1+k*.16,1,1+k*.16);
    ash.material.opacity=.96*smoothstep(t,release,release+.55)*(1-smoothstep(t,end,4.3));
    ash.visible=t>=release && t<4.3;
    wave.visible=t>=release && !cleared;
  }
  function finish(){
    scene.remove(intro);
    atmosphere.dissolve(0);
    hero.visible=true;
    resume();
  }
  function reset(){
    if(!model)return;
    scene.remove(model.g,intro,stage);
    atmosphere.closeUp(false);
    hero.visible=energy.visible=true;
    atmosphere.dissolve(0);
    atmosphere.setPreset(previous,true);
    restoreCity(previous);
    model=null;
    cleared=charged=false;
  }
  return {start,frame,finish,reset,radius,ceiling,contains,constrain,animate,strike,
    warmSkill:atmosphere.warmSkill,
    warm:atmosphere.warmArena&&((...actors)=>atmosphere.warmArena(stage,actors))};
}
