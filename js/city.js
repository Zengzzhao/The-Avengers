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
    const car = {x,z,car:true,hp:50,parts:[],walls:[],bounds:[]};
    vehicles.push(car);
    const color = kind===1 ? [0xffffff,0xbad6ff,0x8590aa][Math.abs(Math.round(x+z))%3] : 0xffffff;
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
function streetReflections({T,renderer,scene,camera,ground,street}) {
  const type=renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType;
  const target=new T.WebGLRenderTarget(512,288,{type});
  const mirror=camera.clone(), projection=new T.Matrix4();
  const look=new T.Vector3();
  const enabled={value:0};
  street.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      puddles:enabled, cityMirror:{value:target.texture}, mirrorVP:{value:projection}
    });
    shader.fragmentShader='uniform sampler2D cityMirror; uniform mat4 mirrorVP; uniform float puddles;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        if (puddles > .5) {
          vec4 projected=mirrorVP*vec4(vCityWorld,1.);
          vec2 uv=projected.xy/projected.w*.5+.5;
          vec2 w=vCityWorld.xz;
          float pools=sin(.43*w.x+.71*w.y)+sin(1.94*w.x-.72*w.y)+.54*sin(2.42*w.y+.19*w.x);
          float mask=smoothstep(.48,1.8,pools-.9*roughnessFactor);
          vec2 ripple=vec2(sin(21.*w.x+w.y),cos(16.*w.y))*.0018;
          vec3 reflection=texture2D(cityMirror,clamp(uv+ripple,0.,1.)).rgb;
          float fr=1.-abs(normalize(cameraPosition-vCityWorld).y);
          outgoingLight=mix(outgoingLight,reflection,mask*(.08+.43*fr*fr*fr));
        }
        #include <opaque_fragment>
      `);
  };
  let frame=0;
  return function update(active) {
    const draw=active && camera.position.y<28 && camera.getWorldDirection(look).y<.55;
    enabled.value=draw?1:0;
    if(!draw) { frame=0; return; }
    if(frame++%2) return;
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
