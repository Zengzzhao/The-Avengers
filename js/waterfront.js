// 保持街面 48 m 周期。四条带状滩面共享角点，海岸线在着色器中按世界坐标起伏。
function buildWaterfront({T,scene,texture,reflection,noise}){
  const sand=texture(256,256,(ctx,w,h)=>{
    let state=781;
    const pixels=ctx.createImageData(w,h);
    for(let i=0;i<pixels.data.length;i+=4){
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      const v=(state>>>24)/255;
      pixels.data.set([170+64*v,145+64*v,108+60*v,255],i);
    }
    ctx.putImageData(pixels,0,0);
  });
  sand.repeat.set(138,138);
  const clock={value:0};
  const shore=new T.MeshStandardMaterial({map:sand,bumpMap:sand,bumpScale:.072,roughness:.87});
  const sea=new T.MeshStandardMaterial({envMap:reflection,envMapIntensity:.75,roughness:.21,metalness:.26});
  for(const mat of [shore,sea]){
    const ocean=mat===sea;
    mat.customProgramCacheKey=()=>ocean?'ocean':'beach';
    mat.onBeforeCompile=shader=>{
      shader.uniforms.surfaceTime=clock;shader.uniforms.surfaceNoise={value:noise};
      shader.fragmentShader='uniform float surfaceTime; uniform sampler2D surfaceNoise;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 coast=vCityWorld.xz;
          float u=coast.x+coast.y;
          float d=max(abs(coast.x),abs(coast.y))-319.+1.55*sin(u*.086)+.86*sin(u*.37);
          float surf=d+.62*sin(surfaceTime*1.5+u*.22);
          float grain=texture2D(surfaceNoise,coast*.041).r;
          float swell=texture2D(surfaceNoise,coast*.017+vec2(surfaceTime*.018,0.)).r;
          ${ocean?`
            if(surf<0.)discard;
            float wake=texture2D(surfaceNoise,coast*vec2(.008,.028)+surfaceTime*.008).r;
            float foam=1.-smoothstep(.08,.85+1.4*grain,surf);
            foam+=.52*smoothstep(.8,.99,sin(.91*d-1.31*surfaceTime+6.*wake))*exp(-surf*.15);
            diffuseColor.rgb=mix(vec3(.04,.49,.53),vec3(.008,.089,.21),smoothstep(0.,46.,d+11.*wake));
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.87,.98,1.),clamp(foam,0.,1.));
          `:`
            diffuseColor.rgb*=mix(1.,.54,smoothstep(-5.,.35,d+grain));
          `}`);
      if(ocean)shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        vec2 flow=coast+vec2(3.7*grain+2.8*swell,1.6*wake+3.9*grain);
        vec2 wind=vec2(.85,.53);
        float chop=texture2D(surfaceNoise,mat2(.87,-.43,.43,.87)*flow*.092-wind*surfaceTime*.031).r;
        vec2 wave=wind*sin(dot(flow,wind)*1.52+surfaceTime*1.7+5.*chop);
        wave+=vec2(-.61,.77)*cos(dot(flow,vec2(-.6,1.3))+surfaceTime*1.05+4.*swell);
        wave+=.4*vec2(sin(4.*flow.x+surfaceTime*2.),cos(3.*flow.y+surfaceTime*2.));
        vec3 ripple=vec3(wave.x,0.,wave.y)*(.102+.064*grain);
        normal=normalize(normal+mat3(viewMatrix)*ripple);`);
    };
  }
  function ring(name,inside,outside,y,m){
    const coords=[],uv=[],indices=[];
    for(const r of [inside,outside])for(const [x,z] of [[-r,-r],[r,-r],[r,r],[-r,r]]){
      coords.push(x,y,z);uv.push(x/640,z/640);
    }
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      indices.push(i,j,i+4,i+4,j,j+4);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    const o=new T.Mesh(g,m);o.receiveShadow=true;o.name=name;scene.add(o);
    return o;
  }
  const beach=ring('Beach',295,330,0,shore);
  const water=ring('Ocean',314,1550,.034,sea);
  return {beach,water,update(t){clock.value=t;}};
}

// 01、03、05–08、10、11。重复件使用游戏原有的分区实例批次。
function waterfrontProps({T,place,trim,lit,pole,plane,sign,texture}){
  const charcoal=0x293945,steel=0x82929b,wood=0xaf6737;
  const glass=new T.MeshStandardMaterial({color:0x7199ad,transparent:true,opacity:.32,roughness:.22,depthWrite:false});
  const disc=new T.CylinderGeometry(1,1,1,24),cone=new T.CylinderGeometry(.26,1,1,12);
  const map=texture(512,384,(c,w,h)=>{
    const gradient=c.createLinearGradient(0,0,w,h);
    gradient.addColorStop(0,'#061831');gradient.addColorStop(1,'#24607b');
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.strokeStyle='#43dce1';c.lineWidth=3;
    for(let j=0;j<16;j++){
      c.beginPath();c.ellipse(396,178,65+j*5,162+j*5,j*.08,0,Math.PI*2);c.stroke();
    }
    c.fillStyle='#ff8651';c.beginPath();c.arc(388,181,53,0,Math.PI*2);c.fill();
    c.fillStyle='#e8ffff';c.font='bold 25px Arial';c.fillText('EAST  RIVER    /    PIER  42',26,49);
    c.font='900 87px Arial';c.fillText('NIGHT',20,163);c.fillText('FERRY',20,241);
    c.font='bold 24px Arial';c.fillText('DOWNTOWN      →      MIDTOWN',27,350);
  });
  const poster=new T.MeshBasicMaterial({map,toneMapped:false});
  const sample=[];
  function street(x,z,id){
    const capture=x===24 && z===-24;
    function put(...args){
      const entry=place(...args);
      if(capture)sample.push(entry);
    }
    const side=z<0?1:-1, curb=z+side*16.41;
    // 朝向街道的独立栅椅与雨棚。支腿、椅背、屋面檐口各自有厚度。
    const bench=(dx,y,dz,w,h,d,c,geo)=>put(trim,x+dx,.16+y,curb+side*dz,w,h,d,c,geo);
    for(const s of [-1,1]){
      bench(s*.85,.219,0,.08,.438,.56,charcoal);
      bench(s*.85,.664,-.24,.072,.72,.061,charcoal);
      bench(s*.85,.65,.04,.083,.054,.54,steel);
      bench(s*.85,.532,.262,.062,.265,.061,charcoal);
    }
    for(let i=0;i<4;i++)bench(0,.465,-.174+i*.126,2.14,.049,.109,wood);
    for(let i=0;i<3;i++)bench(0,.65+i*.135,-.218,2.14,.113,.056,wood);
    if(id%2===0){
      for(const s of [-1,1]){
        bench(s*1.67,1.26,-.43,.092,2.52,.092,steel);
        bench(s*1.67,2.5,.04,.093,.12,1.43,steel);
        put(glass,x+s*1.64,1.51,curb,.03,2.08,.83);
      }
      put(glass,x,1.53,curb-side*.442,3.31,2.23,.036);
      bench(0,2.63,.025,3.73,.16,1.52,0x246786);
      put(lit,x,2.69,curb+side*.75,3.69,.037,.039,0xa1ecff);
      put(sign('M42   /   MIDTOWN','#146784'),x,2.52,curb+side*.745,2.02,.27,1,0xffffff,plane,side>0?0:Math.PI);
    }
    for(const s of [-1,1]){
      bench(3.15+s*.216,.114,-.185,.059,.213,.11,charcoal,pole);
      bench(3.15+s*.246,.65,0,.043,.63,.51,0x354f4c);
    }
    bench(3.15,.548,0,.5,.854,.481,0x276959);
    bench(3.15,1.017,0,.581,.109,.563,0x234539);
    bench(3.15,.996,.279,.302,.057,.041,steel);
    for(let j=0;j<3;j++){
      const X=x-4.55-j*.88;
      put(trim,X,.19,curb,.335,.065,.335,charcoal);
      put(trim,X,.46,curb,.14,.49,.14,0xff5c19,cone);
      put(lit,X,.51,curb,.081,.084,.081,0xffeedd,pole);
    }
    put(trim,x+10,.012,curb+side*2,.383,.021,.383,charcoal,disc);
    for(let j=-3;j<=3;j++)put(trim,x+10+j*.075,.024,curb+side*2,.032,.006,.563,steel);
    bench(9,1.38,0,.045,2.76,.045,steel,pole);
    bench(9,2.5,0,.58,.74,.058,0x16427c);
    put(sign('P','#16427c'),x+9,2.66,curb+side*.032,.51,.68,1,0xffffff,plane,side>0?0:Math.PI);
  }
  function facade(x,z,w,d,floors,id){
    const side=z<0?1:-1,front=z+d*side;
    if(id%3===0 || (x===24&&z===-24)){
      place(trim,x-5,9,front+side*.23,8.2,6.23,.45,charcoal);
      place(poster,x-5,9,front+side*.47,8,6,1,0xffffff,plane,side>0?0:Math.PI);
      for(const s of [-1,1])place(lit,x-5,9+s*3.06,front+side*.467,8.08,.057,.056,0x74d3fc);
    }else{
      for(let j=0;j<Math.min(6,floors);j++)for(const col of [-1,1]){
        const y=5.31+j*4,bx=x+col*6;
        place(trim,bx,y,front+side*.51,5,.19,1.24,0x85868a);
        place(trim,bx,y+1.046,front+side*1.06,5.04,.078,.071,charcoal);
        for(let k=-4;k<=4;k++)place(trim,bx+k*.602,y+.54,front+side*1.06,.038,.99,.046,charcoal);
        place(glass,bx,y+.54,front+side*1.06,4.91,.93,.041);
      }
    }
  }
  function garage(x,z){
    for(const side of [-1,1]){
      for(let k=0;k<4;k++){
        const y=4.82+4*k;
        place(trim,x,y,z+14*side,28.5,.69,1.15,0xabb5ba);
        place(trim,x+13.5*side,y,z,1.15,.69,29.15,0xabb5ba);
        for(let n=0;n<4;n++){
          place(trim,x,y-.65-n*.182,z+14.27*side,27.62,.088,.19,0x61717f);
          place(trim,x+13.77*side,y-.65-n*.182,z,.19,.088,28.62,0x61717f);
        }
        for(const col of [-10,-4,4,10]){
          place(lit,x+col,y-.43,z+14.19*side,2.1,.043,.08,0xffe2a1);
          place(lit,x+13.69*side,y-.43,z+col,.08,.043,2.1,0xffe2a1);
        }
      }
      for(const col of [-13.4,-8,-3.8,3.8,8,13.4]){
        place(trim,x+col,8.52,z+14.3*side,.47,17,.68,0x848994);
        place(trim,x+13.8*side,8.52,z+col,.66,17,.48,0x848994);
      }
      place(trim,x,3.64,z+14.64*side,7.26,.96,.19,0x142635);
      place(sign('P    /    PARKING','#19486d'),x,3.64,z+14.75*side,7.12,.86,1,0xffffff,plane,side>0?0:Math.PI);
      for(let j=-4;j<=4;j++){
        place(trim,x+2.81*j,17.031,z+side*8,.095,.017,5.5,0xf6cd5a);
      }
      place(trim,x,17.25,z+side*13.85,27,.5,.22,0x898e8a);
      place(trim,x+side*13.4,17.25,z,.22,.5,28,0x898e8a);
    }
  }
  return {street,facade,garage,sample};
}
