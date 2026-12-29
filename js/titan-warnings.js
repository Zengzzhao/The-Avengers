// 危险区是判定体在地面的投影。只在本次模拟步提交，打断、复活或切换招式不留旧标记。
function createTitanWarnings(T,scene,radius=36){
  const group=new T.Group(), pool=[];
  group.name='TitanWarnings';
  const tile=new T.PlaneGeometry(2,2).rotateX(-Math.PI/2);
  const origin=new T.Vector3();
  // 侧视时地面标记会变窄，用一批始终朝向镜头的细光柱勾出蓄力边缘。
  const lights=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 st;
      void main(){
        st=uv;
        vec4 p=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        p.xy+=vec2(position.x*.24,uv.y*instanceMatrix[1].y);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`varying vec2 st;
      void main(){
        float q=abs(st.x-.5)*2.;
        float core=exp(-q*10.);
        gl_FragColor=vec4(1.,.065+.25*core,.11+.13*core,
          (1.-st.y)*(.38*exp(-q*2.8)+core));
      }`
  }),96);
  lights.count=0;
  lights.frustumCulled=false;
  lights.renderOrder=5;
  lights.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const matrix=new T.Matrix4();
  function beacon(x,z,t){
    if(lights.count>=96||x*x+z*z>radius*radius)return;
    matrix.makeScale(1,(.6+.95*t)*(lights.count%3===0?1.15:.8),1);
    lights.setMatrixAt(lights.count++,matrix.setPosition(x,.06,z));
  }
  let count=0, progress=0, next=Infinity, fill=0;
  function make(){
    const material=new T.ShaderMaterial({
      transparent:true, depthWrite:false,
      uniforms:{shape:{value:new T.Vector4()},limit:{value:radius*radius}},
      vertexShader:`
        varying vec2 localPos,world;
        void main(){
          localPos=position.xz;
          vec4 p=modelMatrix*vec4(position,1.);
          world=p.xz;gl_Position=projectionMatrix*viewMatrix*p;
        }`,
      fragmentShader:`
        varying vec2 localPos,world;
        uniform vec4 shape;
        uniform float limit;
        float stroke(float d,float w){
          float aa=max(.002,fwidth(d));
          return 1.-smoothstep(w,w+aa,abs(d));
        }
        void main(){
          if(dot(world,world)>limit)discard;
          vec2 p=localPos;
          float t=shape.w;
          float d,marks,front;
          if(shape.z>1.5){
            // 正向箭头与两侧分段亮边
            vec2 inset=(1.-abs(p))*shape.xy;
            d=min(inset.x,inset.y);
            float z=(1.+p.y)*shape.y;
            float arrow=fract(z/3.5+abs(p.x)*.38-t*2.);
            marks=stroke(arrow-.5,.022)*.58+step(.86,fract(z*.55))*stroke(inset.x-.32,.07);
            front=(p.y+1.)*.5;
          }else{
            float r=length(p);
            float a=atan(p.x,p.y+.00001);
            d=(1.-r)*shape.x;
            // 正数截取正面扇区，负数留出正面的安全缺口
            if(shape.z!=0.)d=min(d,(p.y-shape.z*sign(shape.z)*r)*sign(shape.z)*shape.x);
            if(d<0.)discard;
            float ticks=step(.82,fract(a*7.63944))*stroke(r-.876,.045);
            float knot=stroke(r-.65-.12*cos(a*6.),.006);
            marks=ticks+knot*.65+stroke(r-.81,.006)+stroke(r-.33,.009);
            front=r;
          }
          float rim=stroke(d,.082);
          float wave=stroke(front-t,.016);
          float light=clamp(rim+.5*marks+.56*wave,0.,1.);
          float alpha=.29+.16*t+.14*step(front,t)+.35*exp(-d*2.8)+light*.6;
          gl_FragColor=vec4(1.,.012+.39*light,.064+.38*light,min(.99,alpha));
        }`
    });
    const mesh=new T.Mesh(tile,material);
    mesh.renderOrder=4;
    group.add(mesh);pool.push(mesh);
    return mesh;
  }
  function draw(x,z,w,h,angle,kind,t){
    const mesh=pool[count]||make();
    count++;
    mesh.visible=true;
    mesh.position.set(x,.052,z);
    mesh.rotation.y=angle;
    mesh.scale.set(w,1,h);
    mesh.material.uniforms.shape.value.set(w,h,kind,t);
  }
  function disk(p,r,dir=null,sector=0,t=progress){
    const angle=dir?Math.atan2(dir.x,dir.z):0;
    draw(p.x,p.z,r,r,angle,sector,t);
    const n=r>7?32:16;
    for(let i=0;i<n;i++){
      const a=i*Math.PI*2/n;
      if(sector&&(Math.cos(a)-Math.abs(sector))*sector<0)continue;
      beacon(p.x+r*Math.sin(a+angle),p.z+r*Math.cos(a+angle),t);
    }
  }
  function strip(a,b,width,t=progress){
    const x=b.x-a.x,z=b.z-a.z,h=Math.hypot(x,z)*.5;
    if(h<.1)return disk(a,width,null,0,t);
    draw(a.x+x*.5,a.z+z*.5,width,h,Math.atan2(x,z),2,t);
    if(width<1.5)return;
    const n=Math.min(16,Math.ceil(h*.52));
    for(let i=0;i<=n;i++){
      const px=a.x+x*i/n,pz=a.z+z*i/n;
      const dx=z*width/(2*h),dz=-x*width/(2*h);
      beacon(px+dx,pz+dz,t);beacon(px-dx,pz-dz,t);
    }
  }
  function cue(s,start,end){
    if(s.frame<start||s.frame>=end)return false;
    progress=(s.frame-start)/(end-start);
    const seconds=(end-s.frame)/s.fps;
    if(seconds<next){next=seconds;fill=progress}
    return true;
  }
  // 准星附近仅在脚下有红区时显示短提示，使用与着色器相同的局部坐标。
  function covers(p){
    for(let i=0;i<count;i++){
      const mesh=pool[i], shape=mesh.material.uniforms.shape.value;
      const dx=p.x-mesh.position.x,dz=p.z-mesh.position.z;
      const a=mesh.rotation.y,cos=Math.cos(a),sin=Math.sin(a);
      const x=dx*cos-dz*sin,z=dx*sin+dz*cos;
      if(shape.z===2){
        if(Math.abs(x)<=shape.x&&Math.abs(z)<=shape.y)return true;
      }else{
        const d=Math.hypot(x,z);
        if(d<=shape.x && (!shape.z || (z-Math.abs(shape.z)*d)*shape.z>=0))return true;
      }
    }
    return false;
  }
  function begin(){lights.count=count=progress=fill=0;next=Infinity}
  function end(){
    for(let i=count;i<pool.length;i++)pool[i].visible=false;
    if(lights.count){
      lights.instanceMatrix.needsUpdate=true;
      if(!lights.parent)scene.add(lights);
    }else lights.removeFromParent();
    if(count&&!group.parent)scene.add(group);
    if(!count)group.removeFromParent();
  }
  return {begin,end,covers,cue,disk,strip,global:()=>disk(origin,radius),
    clear(){begin();end()},get next(){return next},get fill(){return fill},
    get active(){return count>0}};
}
