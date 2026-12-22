// 轿车和出租车共用车身，保留救护车原模型。按材质合批并随街景裁剪。
async function parkCars({T, place, reflection, addBlock, vehicles, texture}) {
  const loader = new T.GLTFLoader();
  const sedan=streetSedan(T,reflection,texture)
  async function ambulanceModel(){
    const name='ambulance'
    try {
      const {scene} = await loader.loadAsync('./assets/'+name+'.glb');
      scene.updateMatrixWorld();
      const parts = [];
      let material;
      scene.traverse(o=>{
        if (!o.isMesh) return;
        parts.push(o.geometry.clone().applyMatrix4(o.matrixWorld));
        material=o.material;
      });
      const geometry = T.mergeGeometries(parts);
      geometry.computeBoundingBox();
      const size = geometry.boundingBox.getSize(new T.Vector3());
      const scale = 5.1/size.z;
      geometry.center().scale(scale,scale,scale);
      size.multiplyScalar(scale);
      Object.assign(material,{envMap:reflection,envMapIntensity:.48,roughness:.34,metalness:.22});
      material.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
          #include <map_fragment>
          float grey=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
          float glass=smoothstep(.035,.18,diffuseColor.b-diffuseColor.r);
          diffuseColor.rgb=mix(mix(vec3(grey),diffuseColor.rgb,.69),vec3(.035,.049,.056),glass);
        `);
      };
      return {geometry,material,size};
    } catch(err) {
      console.warn('无法加载车辆',name,err);
      return null;
    }
  }
  const ambulance=await ambulanceModel()
  sedan.sections=vehicleSections(T,sedan,reflection)
  if(ambulance)ambulance.sections=vehicleSections(T,ambulance,reflection)
  const shade=new T.MeshBasicMaterial({
    map:texture(128,128,c=>{
      c.filter='blur(8px)';
      c.fillStyle='#0b0e17';
      c.fillRect(18,14,92,100);
    }),transparent:true,opacity:.82,depthWrite:false,fog:false
  });
  const plane=new T.PlaneGeometry().rotateX(-Math.PI/2);
  function park(x,z,alongZ,flip,kind) {
    const model = kind===2 && ambulance || sedan
    const {size} = model;
    const car = {x,z,car:true,street:true,sections:model.sections,parts:[],walls:[],bounds:[]};
    vehicles.push(car);
    const color = kind===1 ? [0x90989c,0x5c748b,0x47484a][Math.abs(Math.round(x+z))%3] : 0xffffff;
    car.paint=kind===0?0xffae0a:color
    const parts=model===sedan?kind===0?[...sedan.body,...sedan.taxi]:sedan.body:[model]
    function draw({material,geometry},lod){
      const tint=material===sedan.paint?(kind===0?0xffae0a:color):0xffffff
      place(material,x,size.y/2,z,1,1,1,tint,geometry,(alongZ?0:Math.PI/2)+(flip?Math.PI:0),car).lod=lod
    }
    for(const part of parts)draw(part,model===sedan?'near':'all')
    if(model===sedan)for(const part of sedan.distant)draw(part,'far')
    place(shade,x,.019,z,size.x*1.65,1,size.z*1.27,0xffffff,plane,alongZ?0:Math.PI/2,car);
    car.parts.at(-1).shadow=true;
    addBlock(car, (alongZ?size.x:size.z)/2,(alongZ?size.z:size.x)/2,size.y);
  }
  // 错开出生点与人行横道。
  for (let i=-4;i<4;i++) for(let j=-3;j<=3;j++) {
    const a=i*48+24, b=j*48, k=Math.abs(i*23+j*7);
    park(b+5.6,a+((k%3)-1)*8,true,false,k%7===4?2:k%2);
    park(a+((k%5)-2)*4,b-5.6,false,true,k%3===1?0:1);
    if (k%2===0) park(b-5.6,a-9,true,true,k%5===0?2:0);
  }
}

// 高度雾：街面保留远处的暖雾，高空降低密度，迎光方向偏金色。
function cityAtmosphere(T, sun) {
  T.ShaderChunk.fog_pars_vertex += '\nvarying vec3 vCityWorld;\n';
  T.ShaderChunk.fog_vertex += `
    #ifdef USE_FOG
      vCityWorld = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
    #endif
  `;
  T.ShaderChunk.fog_pars_fragment += '\nvarying vec3 vCityWorld;\n';
  T.ShaderChunk.fog_fragment = `
    #ifdef USE_FOG
      vec3 delta = vCityWorld - cameraPosition;
      float height = max(0., .5 * (vCityWorld.y + cameraPosition.y));
      float sunlight = pow(max(dot(normalize(delta), vec3(${sun.toArray().join(',')})),0.),6.);
      float density = fogDensity * exp(-height * .006);
      float haze = 1.-exp(-density*density*dot(delta,delta));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(fogColor,vec3(1.,.813,.626),.75*sunlight), haze);
    #endif
  `;
}

// 用低分辨率镜像相机采样街景。地面隐藏时整个场景都在镜面上方。
function streetReflections({T,renderer,scene,camera,ground,street,roadPhoto}) {
  const type=renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
  const target=new T.WebGLRenderTarget(384,216,{type});
  const mirror=camera.clone(), projection=new T.Matrix4();
  const look=new T.Vector3();
  const enabled={value:0}, wetness={value:0};
  street.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      asphaltPhoto:{value:roadPhoto},puddles:enabled, cityMirror:{value:target.texture}, mirrorVP:{value:projection},
      wetness
    });
    shader.fragmentShader='uniform sampler2D asphaltPhoto; uniform sampler2D cityMirror; uniform mat4 mirrorVP; uniform float puddles, wetness;\n'+
      shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 gravel=texture2D(asphaltPhoto,vCityWorld.xz/8.).rgb;
        float roadPaint=smoothstep(.105,.32,max(diffuseColor.r,diffuseColor.g));
        diffuseColor.rgb*=mix(.42+gravel*3.4,.62+gravel*1.7,roadPaint);
      `).replace('#include <opaque_fragment>',`
        if (puddles > .5) {
          vec4 projected=mirrorVP*vec4(vCityWorld,1.);
          vec2 uv=projected.xy/projected.w*.5+.5;
          vec2 w=vCityWorld.xz;
          float pools=sin(.43*w.x+.71*w.y)+sin(1.94*w.x-.72*w.y)+.54*sin(2.42*w.y+.19*w.x);
          float mask=smoothstep(.48-wetness*.95,1.8-wetness*.8,pools-.9*roughnessFactor);
          mask=max(mask,wetness*.34);
          vec2 ripple=vec2(sin(21.*w.x+w.y),cos(16.*w.y))*(.0018+wetness*.0012);
          vec3 reflection=texture2D(cityMirror,clamp(uv+ripple,0.,1.)).rgb;
          float fr=1.-abs(normalize(cameraPosition-vCityWorld).y);
          outgoingLight=mix(outgoingLight,reflection,mask*(.08+wetness*.18+(.43+wetness*.25)*fr*fr*fr));
        }
        #include <opaque_fragment>
      `);
  };
  let frame=0;
  return function update(active, wetLevel=0, collapsing=false) {
    wetness.value=wetLevel;
    const draw=active && camera.position.y<18 && camera.getWorldDirection(look).y<.5;
    enabled.value=draw?1:0;
    if(!draw) { frame=0; return; }
    if(frame++%(collapsing?8:4)) return;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.position.copy(camera.position);
    mirror.position.y*=-1;
    look.y*=-1;
    mirror.up.set(0,-1,0);
    mirror.lookAt(look.add(mirror.position));
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    ground.visible=false;
    const shadows=renderer.shadowMap.needsUpdate;
    renderer.shadowMap.needsUpdate=false;
    renderer.setRenderTarget(target);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(null);
    renderer.shadowMap.needsUpdate=shadows;
    ground.visible=true;
    return true;
  };
}

// 高层窗户使用零几何开销的 3D 视差室内映射（Interior Mapping）+ 真实玻璃菲涅尔反射，彻底告别平贴图盒子！
const cityWindowMood = { value: 0.55 };
function finishCityWindows(T,material,style,brick) {
  const border=[[2,4],[8,9],[2,6],[7,10],[4,3],[2,2]][style];
  const cols=style===5?8:16, rows=style===5?8:10;
  material.customProgramCacheKey=()=> 'facade-im-'+style;
  material.onBeforeCompile=shader=>{
    shader.uniforms.masonry={value:brick};
    shader.uniforms.paneGrid={value:new T.Vector2(cols,rows)};
    shader.uniforms.frameSize={value:new T.Vector2(border[0]*cols/512,border[1]*rows/512)};
    shader.uniforms.isBrick={value:style===1||style===3?1:0};
    shader.uniforms.winMood=cityWindowMood;
    shader.fragmentShader=`
      uniform sampler2D masonry;
      uniform vec2 paneGrid,frameSize;
      uniform float isBrick,winMood;
      float winHash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
    `+shader.fragmentShader
      .replace('#include <map_fragment>',`
        #include <map_fragment>
        vec2 cellId=floor(vMapUv*paneGrid);
        vec2 windowUV=fract(vMapUv*paneGrid);
        vec2 inner=min(windowUV,1.-windowUV)-frameSize;
        float pane=smoothstep(-.014,.010,min(inner.x,inner.y));
        vec2 facadeUV=vec2(vCityWorld.x+vCityWorld.z,vCityWorld.y);
        vec3 stone=texture2D(masonry,facadeUV/vec2(3.5,3.5)).rgb;
        float grit=dot(stone,vec3(.33));
        // 建筑立面质感：砖石粗糙纹理 + 纵向轻微雨渍 + 窗沿立体压边阴影
        vec3 wall=mix(diffuseColor.rgb*(.72+grit*1.45),
            mix(stone,diffuseColor.rgb,.28),isBrick);
        float runoff=.90+.10*sin(4.2*facadeUV.x+11.*grit);
        float sillShade=smoothstep(0.,.07,inner.y);
        wall*=runoff*(.72+.28*sillShade);

        // Interior Mapping：每扇窗户内部构建虚拟 3D 房间盒子
        vec3 camToFrag=normalize(vCityWorld-cameraPosition);
        vec3 rawFn=cross(dFdx(vCityWorld),dFdy(vCityWorld));
        float fnLen=length(rawFn);
        vec3 fn=fnLen>1e-6 ? rawFn/fnLen : vec3(0.,0.,1.);
        if(dot(fn,camToFrag)>0.) fn=-fn;
        vec3 fRight=normalize(abs(fn.y)<.5 ? vec3(-fn.z,0.,fn.x) : vec3(1.,0.,0.));
        vec3 fUp=vec3(0.,1.,0.);
        vec3 rLocal=vec3(dot(camToFrag,fRight),dot(camToFrag,fUp),max(.02,-dot(camToFrag,fn)));
        vec2 rUv=(windowUV-frameSize)/max(vec2(.08),1.-2.*frameSize);
        vec3 p0=vec3(clamp(rUv,0.,1.)-.5,0.);
        float rx=abs(rLocal.x)<.001?.001:rLocal.x;
        float ry=abs(rLocal.y)<.001?.001:rLocal.y;
        float tx=((rLocal.x>0.?.5:-.5)-p0.x)/rx;
        float ty=((rLocal.y>0.?.5:-.5)-p0.y)/ry;
        float tz=.78/rLocal.z;
        float tHit=max(0.,min(tz,min(tx,ty)));
        vec3 hit=p0+rLocal*tHit;

        float rnd=winHash(cellId+floor((vCityWorld.xz+24.)/48.));
        float lit=step(.44-.30*winMood,rnd);
        float warm=winHash(cellId*1.7+3.1);
        vec3 roomTint=mix(vec3(.66,.82,1.0),vec3(1.0,.80,.52),warm);
        float isCeil=step(.48,hit.y);
        float isFloor=step(.48,-hit.y);
        float isBack=step(.74,hit.z);
        float depthFade=1.-clamp(hit.z*.78,0.,.66);
        vec3 roomCol=mix(vec3(.03,.045,.075),roomTint*(.42+.88*winMood),lit);
        // 天花板灯带 + 地板微暗 + 后墙纵深层次
        if(isCeil>.5) roomCol*=mix(.55,1.55,smoothstep(.18,.04,abs(hit.x))*lit);
        else if(isFloor>.5) roomCol*=.52;
        else if(isBack>.5) roomCol*=.78*(.78+.22*step(.05,fract(hit.x*3.)));
        roomCol*=depthFade;
        // 顶部百叶窗条纹 + 窗框暗角
        float blindsMask=step(1.-(.15+.45*fract(rnd*7.3)),rUv.y);
        roomCol=mix(roomCol,vec3(.08,.095,.12)+roomTint*.14*lit*winMood,blindsMask*.62);
        float frameAO=.56+.44*smoothstep(0.,.065,min(inner.x,inner.y));
        float fresnel=pow(1.-max(0.,-dot(camToFrag,fn)),3.2);
        vec3 glassCol=mix(roomCol*frameAO,diffuseColor.rgb*.52,fresnel*.58);

        // Reflections move across adjacent panes in world space. The exterior
        // remains rough while mullions, blinds and glass use separate masks.
        vec3 rayDir=reflect(camToFrag,fn);
        vec3 reflected=vCityWorld+rayDir*(18./max(.18,abs(dot(rayDir,fn))));
        vec2 across=vec2(dot(reflected,fRight),reflected.y);
        float roofLine=8.+22.*winHash(vec2(floor(across.x/17.),4.));
        vec2 grid=fract(across/vec2(2.4,3.45));
        float skyline=smoothstep(roofLine-.22,roofLine+.22,across.y);
        float skyMix=clamp(rayDir.y+.15,0.,1.);
        vec3 sky=mix(vec3(.88,.91,.97),vec3(.16,.41,.83),skyMix);
        vec3 streetView=mix(vec3(.04,.067,.1),vec3(.32,.3,.28),
            step(.69,grid.x)+.4*step(.83,grid.y));
        float daylight=1.-smoothstep(.48,.96,winMood);
        vec3 reflection=mix(streetView,sky,skyline)*(.11+.89*daylight);
        float nearness=1.-smoothstep(35.,80.,distance(cameraPosition,vCityWorld));
        float blinds=blindsMask*nearness*(1.-smoothstep(.025,.055,fwidth(rUv.y)));
        glassCol=mix(glassCol,roomTint*(.13+.49*lit),blinds*.66*step(.42,fract(rUv.y*31.)));
        glassCol=mix(glassCol,reflection,.19+.33*fresnel);
        float frame=min(inner.x,inner.y);
        float sash=1.-smoothstep(.009,.021,min(abs(rUv.x-.5),abs(rUv.y-.49)));
        float frameMask=max(1.-smoothstep(.008,.026,frame),sash)*nearness;
        glassCol=mix(glassCol,vec3(.028,.034,.042),frameMask);
        vec3 casing=mix(vec3(.085,.085,.081),vec3(.74,.69,.57),isBrick);
        wall=mix(wall,casing,nearness*smoothstep(-.048,-.038,frame));
        diffuseColor.rgb=mix(wall,glassCol,pane);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        totalEmissiveRadiance+=pane*(1.-frameMask)*(.13+.33*fresnel)*reflection;
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.91,.095+.06*grit,pane);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=mix(.02,.31,pane);
      `);
  };
}

// 每层逃生梯只绘制一个实例，随所属楼层一起下沉。
function fireEscapeGeometry(T,rise) {
  const parts=[];
  function bar(x,y,z,w,h,d,angle=0) {
    parts.push(new T.BoxGeometry(w,h,d).rotateX(angle).translate(x,y,z));
  }
  bar(0,0,0,1.17,.096,4.8);
  for(let i=-8;i<=8;i++) bar(.56,.51,i*.29,.035,1,.035);
  for(const y of [.41,1])bar(.56,y,0,.058,.055,4.8);
  for(const z of [-2.36,2.36])bar(0,1,z,1.17,.057,.054);
  const landing=T.mergeGeometries(parts);
  const run=3.4, length=Math.hypot(rise,run), angle=-Math.atan2(run,rise);
  for(const x of [-.33,.28]) {
    bar(x,rise/2,0,.064,length,.085,angle);
    bar(x,rise/2+.78,0,.04,length,.05,angle);
  }
  const steps=Math.ceil(rise/.21);
  for(let i=1;i<steps;i++)bar(0,rise*i/steps,run*(.5-i/steps),.68,.044,run/steps+.025);
  return {landing,flight:T.mergeGeometries(parts)};
}

// 穿插方向不同的叶簇，透出天空和建筑，避免整块多面体树冠。
function streetFoliage(T,texture) {
  // Each alpha-tested card carries a branching spray of individually shaded leaves.
  const leafMap=texture(512,512,c=>{
    let seed=421
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
    function twig(x,y,angle,length,depth){
      const u=x+Math.sin(angle)*length,v=y-Math.cos(angle)*length
      c.lineWidth=depth+1.4;c.strokeStyle='#554634';c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
      for(let j=1;j<=5;j++){
        const k=j/5,a=angle+(j%2?1:-1)*(.55+rand()*.9)
        const px=x+(u-x)*k,py=y+(v-y)*k
        if(depth)twig(px,py,a*.78,length*(.43+rand()*.2),depth-1)
        else for(let i=-1;i<=1;i++){
          c.save();c.translate(px,py);c.rotate(a+i*.95)
          const l=12+rand()*17
          c.fillStyle='hsl('+(73+rand()*29)+',44%,'+(33+rand()*32)+'%)'
          c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-l*.53,-l*.55,0,-l);c.quadraticCurveTo(l*.57,-l*.55,0,0);c.fill()
          c.restore()
        }
      }
    }
    for(let i=-1;i<=1;i++)twig(256,494,.69*i,227-Math.abs(i)*45,2)
  })
  const mat=new T.MeshLambertMaterial({map:leafMap,alphaTest:.32,side:T.DoubleSide})
  mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=diffuseColor.rgb*vec3(.31,.37,.21);
      #include <opaque_fragment>`)
  }
  const wood=new T.MeshStandardMaterial({color:0x886e55,emissive:0x201916,roughness:.96,map:texture(128,256,c=>{
    c.fillStyle='#b7aea5';c.fillRect(0,0,128,256)
    for(let i=0;i<430;i++){
      c.fillStyle=i%2?'#402d2055':'#eee7da66'
      c.fillRect((i*37)%128,(i*193)%256,1+i%4,6+i%59)
    }
  })})
  const up=new T.Vector3(0,1,0)
  const variants=Array.from({length:4},(_,seed)=>{
    const branches=[],leaves=[]
    const point=(r,a,h)=>new T.Vector3(r*Math.cos(a),h,r*Math.sin(a))
    function branch(p,q,r,s){
      const axis=q.clone().sub(p)
      branches.push(new T.CylinderGeometry(s,r,axis.length(),r>.08?8:5,1,true)
        .applyQuaternion(new T.Quaternion().setFromUnitVectors(up,axis.normalize())).translate(...p.clone().lerp(q,.5).toArray()))
    }
    let trunk=new T.Vector3()
    for(let j=0;j<10;j++){
      const h=2.35+j*.52,a=j*2.4+seed,t=j/10
      const fork=point(.14,a*.24,h)
      branch(trunk,fork,.155-.121*t,.145-.12*t)
      trunk=fork
      const elbow=point(.75-.36*t,a,h+.48)
      branch(fork,elbow,.065-.039*t,.035)
      for(let k=-1;k<=1;k++){
        const angle=a+k*.57,end=point((1.89+.36*Math.sin(j*17+k))*(1-.63*t*t),angle,h+1.25+k*.27)
        branch(elbow,end,.032,.012)
        for(let f=0;f<2;f++){
          const base=end.clone().lerp(elbow,f===1?.35:.08)
          leaves.push(new T.PlaneGeometry(1.38,1.39).translate(0,.7,0).rotateZ((f-.5)*.91)
            .rotateX(.67).rotateY(Math.PI/2-angle+f*1.9).translate(...base.toArray()))
        }
      }
    }
    return {trunk:T.mergeGeometries(branches),leaves:T.mergeGeometries(leaves)}
  })
  return {wood,mat,variants}
}
