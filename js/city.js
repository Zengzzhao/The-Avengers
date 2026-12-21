// 三种车各合并一次车轮、车门和车身，随后与街景共用距离裁剪。
async function parkCars({T, place, reflection, addBlock, vehicles, texture}) {
  const loader = new T.GLTFLoader();
  const cars = await Promise.all(['taxi','sedan','ambulance'].map(async (name,i)=>{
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
      const scale = [4.45,4.36,5.1][i]/size.z;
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
  }));
  const shade=new T.MeshBasicMaterial({
    map:texture(128,128,c=>{
      c.filter='blur(8px)';
      c.fillStyle='#0b0e17';
      c.fillRect(18,14,92,100);
    }),transparent:true,opacity:.82,depthWrite:false,fog:false
  });
  const plane=new T.PlaneGeometry().rotateX(-Math.PI/2);
  function park(x,z,alongZ,flip,kind) {
    const model = cars[kind] || cars.find(Boolean);
    if (!model) return;
    const {geometry,material,size} = model;
    const car = {x,z,car:true,hp:100,parts:[],walls:[],bounds:[]};
    vehicles.push(car);
    const color = kind===1 ? [0x90989c,0x5c748b,0x47484a][Math.abs(Math.round(x+z))%3] : 0xffffff;
    place(material,x,size.y/2,z,1,1,1,color,geometry,(alongZ?0:Math.PI/2)+(flip?Math.PI:0),car);
    place(shade,x,.019,z,size.x*1.65,1,size.z*1.27,0xffffff,plane,alongZ?0:Math.PI/2,car);
    car.parts[1].shadow=true;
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
  return function update(active, wetLevel=0) {
    wetness.value=wetLevel;
    const draw=active && camera.position.y<18 && camera.getWorldDirection(look).y<.5;
    enabled.value=draw?1:0;
    if(!draw) { frame=0; return; }
    if(frame++%4) return;
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    mirror.position.copy(camera.position);
    mirror.position.y*=-1;
    look.y*=-1;
    mirror.up.set(0,-1,0);
    mirror.lookAt(look.add(mirror.position));
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    ground.visible=false;
    const shadows=renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(target);
    renderer.render(scene,mirror);
    renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate=shadows;
    ground.visible=true;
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

        float rnd=winHash(cellId+floor(vCityWorld.xz*.03));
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

        diffuseColor.rgb=mix(wall,glassCol,pane);
      `)
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        roughnessFactor=mix(.91,.095+.06*grit,pane);
      `)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        metalnessFactor=mix(.02,.52,pane);
      `);
  };
}

// 每层逃生梯只绘制一个实例，随所属楼层一起下沉。
function fireEscapeGeometry(T) {
  const parts=[];
  function bar(x,y,z,w,h,d,angle=0) {
    parts.push(new T.BoxGeometry(w,h,d).rotateX(angle).translate(x,y,z));
  }
  bar(0,0,0,1.17,.096,4.8);
  for(let i=-8;i<=8;i++) bar(.56,.51,i*.29,.035,1,.035);
  for(const y of [.41,1])bar(.56,y,0,.058,.055,4.8);
  for(const z of [-2.36,2.36])bar(0,1,z,1.17,.057,.054);
  for(const x of [-.33,.28]) {
    bar(x,1.7,0,.064,4.81,.085,-Math.PI/4);
    bar(x,2.48,0,.04,4.81,.05,-Math.PI/4);
  }
  for(let i=0;i<16;i++)bar(0,i*.2125,1.7-i*.2125,.68,.044,.24);
  return T.mergeGeometries(parts);
}

// 穿插方向不同的叶簇，透出天空和建筑，避免整块多面体树冠。
function streetFoliage(T,texture) {
  const leafMap=texture(256,256,c=>{
    for(let i=0;i<460;i++){
      const a=i*2.4,r=110*Math.sqrt(i/460);
      const x=128+r*Math.cos(a),y=128+r*Math.sin(a);
      c.fillStyle='hsl('+(76+14*Math.sin(i))+',24%,'+(29+22*(1-y/256)+11*Math.sin(i*31))+'%)';
      c.beginPath();c.ellipse(x,y,3+Math.abs(Math.sin(i*37))*4,10,a,0,2*Math.PI);c.fill();
    }
  });
  const mat=new T.MeshLambertMaterial({map:leafMap,alphaTest:.42,side:T.DoubleSide});
  const parts=[];
  for(let i=0;i<7;i++) {
    parts.push(new T.PlaneGeometry(2.1,2.12).rotateX((i%3-1)*.73).rotateY(i*2.4)
      .translate(.34*Math.cos(i*2.4),.12*(i%3),.34*Math.sin(i*2.4)));
  }
  return {mat,geo:T.mergeGeometries(parts)};
}
