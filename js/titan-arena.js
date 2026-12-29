// 过场使用实战模型与当前街区。清场时只销毁已有刚体，整座城市的灰化由合成层和一批粒子完成。
function createTitanArena({T,scene,camera,hero,atmosphere,audio,glowMap,paving,buildings,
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
  stage.add(new T.Mesh(ridge,new T.MeshStandardMaterial({color:0x805173,flatShading:true,side:T.DoubleSide})));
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
  return {start,frame,finish,reset,radius,ceiling,contains,constrain};
}
