// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
// 保持原始随机序列，避免 Uint8Array.from 为每个纹理样本调用迭代器。
function titanNoiseBytes(size,random){
 const data=new Uint8Array(size);
 for(let i=0;i<size;i++)data[i]=random()*256;
 return data;
}
// r170 在更新范围为空时会重传整个数组。没有实例时保留原缓冲。
function titanUpload(attribute,count){
 if(!count)return;
 attribute.clearUpdateRanges();
 attribute.addUpdateRange(0,count*attribute.itemSize);
 attribute.needsUpdate=true;
}
function titanStreams(T,scene){
 const common={transparent:true,depthTest:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending};
 const ribbonGeo=new T.BufferGeometry(),starGeo=new T.BufferGeometry();
 function attr(g,key,n,count){
  const a=new T.BufferAttribute(new Float32Array(count*n),n);a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a;
 }
 const maxV=48000,maxP=4300;
 const P=attr(ribbonGeo,'position',3,maxV),D=attr(ribbonGeo,'along',3,maxV),S=attr(ribbonGeo,'style',3,maxV),C=attr(ribbonGeo,'tint',3,maxV);
 const B=attr(starGeo,'position',3,maxP),K=attr(starGeo,'style',3,maxP),L=attr(starGeo,'tint',3,maxP);
 const idx=new T.BufferAttribute(new Uint16Array(maxV*3),1);ribbonGeo.setIndex(idx);
 const ribbon=new T.Mesh(ribbonGeo,new T.ShaderMaterial({...common,side:T.DoubleSide,forceSinglePass:true,
  vertexShader:`
    attribute vec3 along,style,tint;
    varying vec3 hue;varying vec2 uvw;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec3 v=mat3(modelViewMatrix)*along;
     vec2 d=v.xy-p.xy*v.z/min(-.001,p.z);
     p.xy+=vec2(-d.y,d.x)/max(.0000001,length(d))*style.x*style.y*length(modelViewMatrix[0].xyz);
     uvw=style.xz;hue=tint;
     gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
   varying vec2 uvw;varying vec3 hue;
   void main(){
    float x=uvw.x*uvw.x;
    float thin=exp(-x*76.);
    vec3 c=hue*(.058*exp(-x*3.75)+.33*exp(-x*18.)+.57*thin)+vec3(.31)*exp(-x*194.);
    gl_FragColor=vec4(c,uvw.y*(1.-x));
   }`}));
 const height={value:720};
 const points=new T.Points(starGeo,new T.ShaderMaterial({...common,uniforms:{height},
  vertexShader:`
   uniform float height;attribute vec3 tint,style;varying vec3 hue;varying vec2 shape;
   void main(){
    vec4 p=modelViewMatrix*vec4(position,1.);
    float size=.5*height*projectionMatrix[1][1]*style.x*length(modelViewMatrix[0].xyz)/max(.02,-p.z);
    gl_PointSize=clamp(size,2.,420.);
    gl_Position=projectionMatrix*p;
    shape=vec2(style.y*min(1.,size*.49),style.z);hue=tint;
   }`,
  fragmentShader:`
   varying vec3 hue;varying vec2 shape;
   void main(){
    vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
    float glare=exp(-d*110.);
    float glint=exp(-abs(p.x)*6.-abs(p.y)*117.)+.67*exp(-abs(p.y)*7.-abs(p.x)*130.);
    float light=shape.y<0.? .32*exp(-d*6.):.85*glare+.25*exp(-d*17.)+.065*exp(-d*4.)+shape.y*.54*glint;
    gl_FragColor=vec4(hue*light+vec3(.37)*(shape.y<0.?0.:glare),shape.x*(1.-smoothstep(.48,1.,d)));
   }`}));
 ribbon.name='能量丝线';points.name='星尘与宝石耀斑';
 for(const [i,m] of [ribbon,points].entries()){m.renderOrder=12+i;m.frustumCulled=false;scene.add(m)}
 let count=0,j=0,dots=0;
 function begin(h){height.value=h;count=j=dots=0}
 function dot(p,color,size,alpha,flare=0){
  if(alpha<=.002||size<=0)return;
  if(dots>=maxP)throw Error('Star capacity');
  B.setXYZ(dots,p.x,p.y,p.z);L.setXYZ(dots,...color);K.setXYZ(dots++,size,alpha,flare)
 }
 const d=new T.Vector3();
 function line(ps,col,width,intensity,tip=.1){
  if(intensity<=.002||ps.length<2)return;
  if(count+ps.length*2>maxV)throw Error('Ribbon capacity');
  for(let k=0;k<ps.length;k++){
   const p=ps[k],v=k/(ps.length-1);
   d.subVectors(ps[Math.min(ps.length-1,k+1)],ps[Math.max(0,k-1)]);
   const a=tip?Math.min(1,v/tip,(1-v)/tip):1;
   if(k){const h=count;idx.array[j++]=h-2;idx.array[j++]=h-1;idx.array[j++]=h;idx.array[j++]=h-1;idx.array[j++]=h+1;idx.array[j++]=h}
   for(let side=-1;side<2;side+=2){
    P.setXYZ(count,p.x,p.y,p.z);C.setXYZ(count,...col);D.setXYZ(count,d.x,d.y,d.z);S.setXYZ(count++,side,width*(.46+.54*a),intensity*a)
   }
  }
 }
 function finish(){
  for(const [g,num] of [[ribbonGeo,count],[starGeo,dots]]){
    for(const a of Object.values(g.attributes)){
      titanUpload(a,num);
    }
  }
  titanUpload(idx,j);
  ribbonGeo.setDrawRange(0,j);starGeo.setDrawRange(0,dots);
  ribbon.visible=j>0;points.visible=dots>0;
 }
 return {dot,line,begin,finish};
};


// Shared platinum blade from Titan_Body_Global/motion.js
function makeMotionConductor(T, rig) {
  'use strict';
  const blade = rig.getObjectByName('Blade');
  if(!blade||!T.Float32BufferAttribute)return null;
  const {sin,cos,PI,min,max,exp} = Math;
  const u = {p1Clock:{value:0}, p1Level:{value:0}, p1Pulse:{value:0}, p1Phase:{value:0}};
  const seen = new Set();
  function wire(mat) {
    const kind = /Inlaid palladium/.test(mat.name) ? 1 :
      /Mirror land|Honed silver/.test(mat.name) ? 2 : /Polished rims/.test(mat.name) ? 3 : 0;
    if (!kind || seen.has(mat)) return;
    seen.add(mat);
    const compile = mat.onBeforeCompile, key = mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + ':p1-conductor-' + kind;
    mat.onBeforeCompile = function(shader,renderer) {
      compile.call(this,shader,renderer);
      Object.assign(shader.uniforms,u);
      shader.vertexShader = 'varying vec3 p1Forge;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n p1Forge = position;');
      shader.fragmentShader = 'varying vec3 p1Forge;uniform float p1Clock,p1Level,p1Pulse,p1Phase;\n' +
        shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        {
          float d = abs(p1Forge.x);
          float ph = fract((d-.185)*1.72-p1Phase+sign(p1Forge.x)*.079+.04*sign(p1Forge.y));
          float peak = exp(-pow(abs((ph-.69)*8.3),2.));
          float stream = exp(-pow(abs((ph-.68)*2.9),2.));
          float glint = peak*peak*peak;
          vec3 warm = vec3(1.,.50,.106);
          vec3 light = vec3(1.,.83,.566);
          float strength = p1Level*(.219+.197*p1Pulse);
          #if ${kind} == 1
            float panel = clamp(1.-(abs(p1Forge.y)-.032)*18.,.48,1.);
            float beat = .87+.13*sin(48.*d-10.*p1Clock+p1Forge.y*80.);
            vec3 amp = warm*(1.7+.84*stream)+light*(.68*peak+glint*3.85);
            totalEmissiveRadiance += strength*amp*panel*beat;
          #elif ${kind} == 2
            float polish = .23+.77*(1.-smoothstep(.001,.011,abs(p1Forge.z)));
            vec3 amp = warm*(.34+.65*stream)+light*(.32*peak+.7*glint);
            totalEmissiveRadiance += strength*amp*polish;
          #else
            float pivot = 1.-smoothstep(.025,.034,d);
            totalEmissiveRadiance += strength*warm*(.15+.54*peak+.46*pivot);
          #endif
        }`);
    };
    mat.needsUpdate = true;
  }
  blade.traverse(o => {
    if(o.isMesh&&o.material)for(const m of [].concat(o.material))wire(m);
  });

  // Local ribbons rotate with the sword. Width is evaluated in the camera plane,
  // leaving the depth test active across the arm, wrist, guard and far bevel.
  const count = 2*(96+1+3*(24+1))*2, geo = new T.BufferGeometry();
  function attr(name,n) {
    const a = new T.Float32BufferAttribute(new Float32Array(count*n),n);
    geo.setAttribute(name,a);return a;
  }
  const xyz=attr('position',3), tangent=attr('along',3), style=attr('stroke',3);
  const indices = [];
  for(let k=0;k<count;)for(const n of [96,24,24,24]){
    for(let j=0;j<n;j++,k+=2)indices.push(k,k+1,k+2,k+1,k+3,k+2);
    k+=2;
  }
  geo.setIndex(indices);
  const mesh = new T.Mesh(geo,new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      attribute vec3 along,stroke;
      varying vec2 profile;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 d=mat3(modelViewMatrix)*along;
        vec2 axis=d.xy-p.xy*d.z/min(p.z,-.0001);
        p.xy+=vec2(-axis.y,axis.x)/max(length(axis),.000001)*stroke.x*stroke.y;
        profile=stroke.xz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 profile;
      void main(){
        float d=abs(profile.x);
        vec3 core=vec3(1.,.948,.81)*exp(-d*d*33.);
        vec3 glow=vec3(.51,.33,.12)*exp(-d*d*4.);
        gl_FragColor=vec4(core+glow,profile.y*(1.-d*d));
      }`
  }));
  mesh.userData.conductor=true;mesh.name='白金刃电'; mesh.visible=false; mesh.frustumCulled=false; mesh.renderOrder=7;
  blade.add(mesh);
  const pts=Array.from({length:97},()=>new T.Vector3()), dir=new T.Vector3();
  let index;
  function strip(n,width,gain,fn) {
    for(let j=0;j<=n;j++) fn(pts[j],j/n);
    for(let j=0;j<=n;j++){
      const p=pts[j],a=sin(j*PI/n);
      dir.subVectors(pts[min(n,j+1)],pts[max(j-1,0)]);
      for(let side=-1;side<=1;side+=2){
        xyz.setXYZ(index,p.x,p.y,p.z);
        tangent.setXYZ(index,dir.x,dir.y,dir.z);
        style.setXYZ(index++,side,width*(.55+.45*a),gain*min(1,a*4));
      }
    }
  }
  return function update(t,level,cue) {
    level=min(1,max(0,level));
    mesh.visible=level>0;u.p1Level.value=level;
    if (!level) return 0;
    const phase=cue.edge,pulse=cue.beat+.3*cue.shock;
    u.p1Clock.value=t;u.p1Phase.value=phase;u.p1Pulse.value=pulse;
    index=0;
    for(const h of [-1,1]){
      const angle=-3.37*t+.35*sin(t*2.31)+.61*h;
      const gain=level*(.39+.54*pulse);
      function coil(p,x,offset=0){
        const a=angle+x*12.5+.137*sin(x*12-t*6)+offset;
        const r=(.091+.012*sin(PI*x)+.005*sin(t*4+h)) * min(1,(1-x)*5+.045);
        const q=.0039*sin(t*17+135*x+h)*sin(94*x-.42*t)+.0024*sin(261*x+t*8);
        p.set(h*(.181+x*.529),r*sin(a)+q,r*.715*cos(a)+q*.69);
      }
      strip(96,.0038,gain,(p,x)=>coil(p,x));
      for(let s=0;s<3;s++){
        const k=t*(.73+s*.11)+s*.338+h*.181,b=k-Math.floor(k);
        const v=b*.79,arc=.16+.039*sin(s+t*1.4);
        strip(24,.0029,gain*1.36*sin(b*PI)**2,(p,x)=>{
          coil(p,v+arc*x,(s%2?-1:1)*.196*sin(x*PI));
          p.y+=.0031*sin(71*x+s+t*33)*sin(x*PI);
        });
      }
    }
    xyz.needsUpdate=tangent.needsUpdate=style.needsUpdate=true;
    return pulse*level;
  };
};


function createTitanCommon(T,actor){
 const {root,body}=actor,makeStreams=titanStreams,window={makeStreams};

 const U=value=>({value});
 const seam=new T.Vector4(0,0,0,1);
 const cut={seamPlane:U(seam),gx:U(new T.Vector3()),sweep:U(0),phase:U(0),wake:U(0),rim:U(0),when:U(0)};
 const used=new Set();
 root.traverse(o=>{
  if(!o.isSkinnedMesh)return;
  for(const m of [].concat(o.material)){
   if(used.has(m))continue;
   used.add(m);
   const base=m.onBeforeCompile,key=m.customProgramCacheKey();
   m.customProgramCacheKey=()=>key+'|fold-glass2';
   m.onBeforeCompile=function(sh,...args){
    base.call(this,sh,...args);
    Object.assign(sh.uniforms,cut);
    sh.vertexShader='varying float seamDist;uniform vec4 seamPlane;varying vec3 foldVertex;uniform vec3 gx;uniform float sweep,phase,wake,rim,when;\n'+sh.vertexShader.replace('#include <project_vertex>',`
     vec3 wld=transformed-gx;
     float clockD=(dot(vec3(.45,.45,.55),wld)-sweep)*phase;
     float pull=exp(-abs(clockD)*17.)*abs(phase)*rim;
     vec3 flow=vec3(.029+.006*sin(wld.y*85.+when*14.),-.009,.027);

     foldVertex=wld;
     #include <project_vertex>
     seamDist=dot(seamPlane,modelMatrix*vec4(transformed,1.));
     if(phase!=0.)gl_Position+=projectionMatrix*modelViewMatrix*vec4(pull*flow,0.);
    `);
    sh.fragmentShader='varying float seamDist;varying vec3 foldVertex;uniform float sweep,phase,wake,rim,when;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>',`
     #include <clipping_planes_fragment>
     if(seamDist<0.)discard;
     float dq=(dot(vec3(.45,.45,.55),foldVertex)-sweep)*phase;
     if(dq<0.){vec3 fp=fract(floor(foldVertex*738.)*.1031);fp+=dot(fp,fp.yzx+33.33);float holes=fract((fp.x+fp.y)*fp.z);float relic=(1.-smoothstep(.04,.38,-dq))*wake*(.93+.16*sin(foldVertex.y*274.+when*24.)); if(holes>relic*.69)discard;}
    `).replace('#include <opaque_fragment>',`
     if(phase!=0.){
      float flutter=.84+.16*sin(foldVertex.y*139.+foldVertex.x*67.+when*54.);
      float wave=sin(dq*184.+19.*when+sin(foldVertex.y*63.));
      if(dq<0.){float ray=pow(1.-abs(dot(normalize(vViewPosition),normal)),2.);outgoingLight=outgoingLight*.39+vec3(.014,.55,2.44)*(.16+ray*.55+.09*wave);dq=abs(dq);} outgoingLight+=rim*(vec3(.006,.108,.57)*exp(-dq*31.)*(1.+.39*wave)
       +flutter*(vec3(.038,.72,4.9)*exp(-dq*87.)+vec3(2.,5.,7.)*exp(-dq*258.)));
     }
     #include <opaque_fragment>`).replace('#include <colorspace_fragment>',`
     #include <colorspace_fragment>
     if(seamDist<.5)gl_FragColor.rgb+=vec3(.037,.51,1.)*exp(-seamDist*44.)+vec3(.46,.79,1.)*exp(-seamDist*161.);
     `);
   };
   m.needsUpdate=true;
  }
 });
// A cut on skinned world coordinates, a refracting pocket and a separate subframe particle stream.
window.makeGateway=(T,scene,skin)=>{
 'use strict';
 const V=(...p)=>new T.Vector3(...p),U=value=>({value}),{sin,cos,exp,PI,max,min,abs,sqrt}=Math,TAU=PI*2;
 const sat=x=>max(0,min(1,x)),S=(a,b,x)=>{let k=sat((x-a)/(b-a));return k*k*(3-2*k)},B=(x,w)=>exp(-((x/w)**2));
 const noise=j=>{const k=sin(78.13*j+4.47)*53845.13;return k-Math.floor(k)};
 const blue=[.028,.36,1.],azure=[.06,.66,1.],glint=[.54,.94,1],white=[.9,.98,1],amber=[1,.47,.115];
 const stream=makeStreams(T,scene),{begin,line,dot,finish}=stream;
 const u={clk:U(0),strength:U(0),iris:U(0),stroke:U(0),signV:U(0),flare:U(0),screenRGB:U(null),live:U(0),px:U(new T.Vector2(1,1)),abort:U(0),flash:U(0),echo:U(0)};
 const vs=`
  varying vec2 v;varying vec3 eye;
  uniform float clk,iris;
  void main(){
    v=position.xy;
    vec3 q=position;
    q.z+=.048*sin(q.y*4.1+clk*2.)+.032*sin(q.y*8.-clk*2.3);
    q.z-=iris*.12*(1.-smoothstep(0.,.6,abs(q.x)));
    vec4 w=modelViewMatrix*vec4(q,1.);
    eye=-w.xyz*mat3(modelViewMatrix);
    gl_Position=projectionMatrix*w;
  }`;
 const fs=`
  uniform float clk,iris,strength,stroke,signV,flare,live,abort,flash,echo;
  varying vec2 v;varying vec3 eye;
  uniform sampler2D screenRGB;
  uniform vec2 px;
  float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
   vec2 f=fract(p),a=floor(p);f=f*f*(3.-2.*f);
   return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
  }
  float gas(vec2 p){
   mat2 m=mat2(1.72,1.23,-1.23,1.72);
   float n=.52*noise(p);p=m*p+3.;n+=.265*noise(p);p=m*p-8.;n+=.137*noise(p);p=m*p;n+=.078*noise(p);return n;
  }
  float spot(float x){return exp(-x*x);}
  float stars(vec2 p){
   vec2 id=floor(p),q=fract(p)-.5;
   q-=.67*(vec2(hash(id),hash(id-7.1))-.5);
   float val=hash(id+18.);
   return smoothstep(.64,1.,val)*(spot(length(q)*mix(24.,7.7,val))+.16*spot(length(q)*4.7));
  }
  vec3 sky(vec2 p,float t,vec3 look){
   vec3 c=vec3(.002,.009,.048);
   float par=.22;
   for(int j=0;j<3;j++){
    float k=float(j);
    vec2 point=p+look.xy*par;
    vec2 q=point*vec2(1.07,1.)+vec2(.024*t,k*.58-.074*t);
    float layer=gas(q*(3.5+2.2*k)+4.31*k);
    float cloud=gas(q*vec2(10.,6.5)+2.1*layer);
    float vein=point.x+.25*point.y+.20*sin(3.9*point.y+.81*t+.58*k)+.41*(layer-.5);
    float band=spot(vein*(3.6+k))*.78+.15;
    vec3 starColor=mix(vec3(.66,.95,1.),vec3(.85,.73,1.),k*.47);
    vec3 clouds=mix(vec3(.115,.058,.44),vec3(.012,.45,.89),smoothstep(.25,.81,cloud));
    c+=pow(max(.0,layer*cloud*1.9),2.)*band*clouds*(.98-.14*k);
    c+=stars(q*(17.+k*14.))*starColor*(1.23-.39*k);
    par+=.31;
   }
   return c;
  }
  void main(){
   float t=clk,h=v.y;
   vec3 ray=normalize(eye);
   float lean=.094*h+.051*sin(h*5.3+1.4*t)+.031*sin(h*11.-1.7*t);
   float y=abs(h),glow=smoothstep(.0,.32,strength);
   float x=v.x-lean;
   float edge=.56*iris*pow(max(0.,1.-y*y),1.1);
   float id=sign(x);
   vec2 flow=vec2(4.*h+id*21.+.48*signV*t,t*1.71);
   float a=gas(flow);
   float b=gas(flow*vec2(4.,2.1)+3.7*a);
   edge*=1.+.34*(a-.5)+.068*sin(h*16.+t*4.+id);
   float d=abs(x)-edge;
   float shift=.068*(b-.5)+.034*(a-.5)+.012*(noise(vec2(h*79.+id*17.,t*8.))-.5);
   float r=d+shift*(.25+.75*iris);
   float hi=1.-smoothstep(.956,1.014,y);
   float pen=smoothstep(.95-stroke*2.08,1.075-stroke*2.08,h);
   float apertureGain=hi*pen*strength;
   float bright=glow*apertureGain;
   float df=clamp(fwidth(r)*.74,.0014,.017);
   float inside=(1.-smoothstep(-df,df,r))*apertureGain;
   float dist=length(vec2(max(0.,d),max(y-1.,0.)));
   float ring=length(v*vec2(1.,.9));
   float ripple=spot((ring-echo*1.25)*13.)*sin(echo*3.14159);
   float safe=(1.-smoothstep(.93,1.19,abs(v.x)))*(1.-smoothstep(1.13,1.33,y));
   float bend=exp(-dist*6.)*pen*strength*(1.-smoothstep(.98,1.23,y));
   float power=max(bend,abs(ripple)*safe);
   if(power<.002&&inside<.001)discard;
   vec2 uv=gl_FragCoord.xy/px;
   vec2 warp=(vec2(id*(.055+.038*(b-.5)),.06*h+.023*(a-.5))*bend+normalize(v+vec2(1.e-4))*.027*ripple)*safe*vec2(px.y/px.x,1.);
   vec2 ref=clamp(uv+warp,.002,.998);
   vec3 base=vec3(texture2D(screenRGB,ref+warp*.062).r,texture2D(screenRGB,ref).g,texture2D(screenRGB,ref-warp*.062).b);
   float lens=smoothstep(.0,.29,power)*live*safe;
   vec3 color=vec3(0.);
   if(inside>.001){
    vec2 p=vec2(x,h);
    float rr=length(p);
    p*=1.+.235*rr+.18*signV*sin(t*3.+rr*2.6);
    p+=.031*vec2(a-.5,b-.5);
    color=sky(p,t,ray);
    color+=vec3(.021,.17,.81)*exp(-abs(r)*8.);
   }
   vec2 z=vec2(15.*r,h*7.-t*2.3*id);
   float curl=gas(z+3.9*a);
   float flame=gas(z*vec2(1.71,3.7)+vec2(3.*curl,t+3.2*b));
   float shine=spot(r/(df+.0064))*(.95+.93*flame);
   float hair=spot((r-.041*(curl+.4)-.028*sin(9.*h+t*4.))*125.)*smoothstep(.39,.63,flame);
   float deep=spot((r+.024+.066*flame)*95.)*(.28+.55*b)*iris;
   float outer=spot((r+.1*(curl-.4))*19.)*(.75+flame);
   vec3 c1=mix(vec3(.017,.22,1.),vec3(1.,.32,.05),abort);
   vec3 c2=mix(vec3(.05,.68,1.),vec3(1.,.72,.24),abort);
   vec3 c3=mix(vec3(.65,.95,1.),vec3(1.,.9,.76),abort);
   vec3 add=(c1*(outer*.72+spot(r*6.)*(.16+.25*curl))+
   c2*(.5*outer+.68*deep+.9*hair)+c3*shine)*bright*(.83+.36*flash);
   float motes=(.5+.55*a)*spot(r*3.)*bright*stars(v*36.+signV*vec2(t*2.,-t*1.3));
   add+=c2*motes+c1*safe*ripple*(.19+.17*flame)+c2*spot(r*7.)*flare*apertureGain;
   float alpha=max(lens,inside);
   vec3 rgb=base*lens*(1.-inside)+color*inside;
   gl_FragColor=vec4(rgb+add,alpha);
  }`;
 const m=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:u,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,premultipliedAlpha:true,toneMapped:false});
 const portal=new T.Mesh(new T.PlaneGeometry(2.45,2.7,38,60),m);
 portal.name='时空裂隙 ｜ 视差星云与屏幕折射';portal.renderOrder=6;portal.frustumCulled=false;scene.add(portal);
 let tex;
 const dim=new T.Vector2();
 portal.onBeforeRender=renderer=>{
  if(renderer.getRenderTarget()){u.live.value=0;return}
  u.live.value=1;renderer.getDrawingBufferSize(dim);
  if(!tex||!dim.equals(u.px.value)){
    tex?.dispose();tex=new T.FramebufferTexture(dim.x,dim.y);tex.minFilter=tex.magFilter=T.LinearFilter;
    u.px.value.copy(dim);u.screenRGB.value=tex;
  }
  renderer.copyFramebufferToTexture(tex);
 };
 const seq=(N,fn)=>Array.from({length:N+1},(_,i)=>fn(i/N,i));
 const sampled=Array.from({length:1300},(_,k)=>Math.floor(noise(187.31*k)*skin.geometry.attributes.position.count));
 const pos=V(),to=V();
 const xyz=v=>v.clone().applyMatrix4(portal.matrix);
 function pull(s,age){
   const {x,y,z}=cut.gx.value,fn=cut.sweep.value,side=cut.phase.value;
   if(!side||s.visibility<=0)return;
   const shrink=(s.back?S(14,27,age):1-S(69,82,age))*S(0,.14,1-s.visibility);

   for(let k=0;k<sampled.length;k++){
     skin.getVertexPosition(sampled[k],pos);
     let d=((pos.x-x)*.45+(pos.y-y)*.45+(pos.z-z)*.55-fn)*side;
     if(d>.016||d<-.295)continue;
     const dx=max(0,-d),opacity=(1-S(.015,.285,dx))*shrink*(.48+noise(k*9.1));
     const drift=.032*sin(k*7.92+s.time*14.)*S(.0,.25,dx);
     const p=pos.clone().add(V(.16*dx+drift,drift-.038*dx,.066*dx));
     dot(p,k%4?azure:white,.012+.029*noise(k+142),opacity*(.8+.38*sin(k+s.time*17)),.23);
     if(k%4===0){
       to.copy(p).lerp(V(portal.position.x,p.y+.05*sin(k),portal.position.z),.53*noise(k));
       line([p,to.clone()],azure,.0073,.84*opacity,0);
     }
   }
 }
 function waypoint(s){
   if(s.marker<=0)return;
   const x=s.exitX,y=s.y,t=s.time,m=s.marker,c=s.cancel&&s.f>=32?amber:azure;
   const center=V(x,.012,.04);
   for(let j=0;j<3;j++){
     const theta=t*.88+j*TAU/3,r=.38+.03*cos(t*4);
     const path=seq(39,v=>V(x+r*cos(theta+v*1.82),.014,.045+r*sin(theta+v*1.82)));
     line(path,c,.014,m*.96);line(path,c,.052,m*.35);
   }
   const height=y+.23+.023*cos(t*6.2),facing=s.camera.position.clone().sub(center);
   const side=V(facing.z,0,-facing.x).normalize();
   for(let j=0;j<2;j++){
     const b=V(x,height+j*.075,.047);
     const path=[b.clone().addScaledVector(side,-.122).add(V(0,.073,0)),b,b.clone().addScaledVector(side,.122).add(V(0,.073,0))];
     line(path,c,.044,m*(j?.54:.91),0);line(path,glint,.011,m*(j?.66:1.34),0);
   }
   dot(center,c,.51,m*.83,-1);
   for(let i=0;i<28;i++){
     const r=noise(i+1)*.27,a=i*2.4+t,b=(noise(i+8)+t*.71)%1;
     dot(V(x+r*cos(a),.013+b*height,.04+r*sin(a)),c,.017+.015*noise(i+.1),m*sin(PI*b)*.91,.22)
   }
 }
 function threads(s,g){
  const {open:r,age:f,incoming,amount}=g,t=s.time,l=incoming?1:-1;
  const pathPt=(a,h,dx,dz)=>{
   const width=.56*r*Math.pow(max(0,1-h*h),1.1);
   return xyz(V(.094*h+.051*sin(h*5.3+1.4*t)+.031*sin(h*11.-1.7*t)+a*width+dx,h,dz));
  };
  const shade=g.cancel&&f>=32?amber:blue;
  const appear=u.stroke.value;
  if(amount>.001){
   for(let a of [-1,1]){
    for(let j=0;j<14;j++){
      const rand=noise(j+37*a),shift=(noise(j+501)+t*(.19+.12*rand)*l+3)%1;
      const size=.18+.47*noise(182+j),mid=shift*2.6-1.3;
      const linePts=seq(40,(q,k)=>{
       const h=min(.994,max(1-2*appear,mid+(q-.5)*size));
       const off=(.016+.046*rand)*sin(h*(11+rand*9)+t*5+j)+.013*sin(h*39+t*7+j*3)+.006*sin(91*h+t*5);
       return pathPt(a,h,off*r+.054*a*rand+.021*noise(k+84*j),.06*sin(h*7+2.5*t+j));
      });
      const boost=amount*(.41+.87*rand)*S(.1,.4,appear)*S(-1.08,-.85,mid)*S(-.09,.19,mid-1+2*appear)*(1-S(.82,1.15,mid));
      line(linePts,j%4?shade:azure,.005+.014*rand,boost,.24);
      if(!(j%3))dot(linePts[20],glint,.125,boost*.78,1.31);
    }
   }
   for(let i=0;i<740;i++){
     const a=i%2?1:-1,q=(noise(i*3.3)+t*(.68+noise(i+52)*.87))%1;
     const x=incoming?q:1-q,rad=.011+(.11+.62*noise(i*7.71))*x*x;
     const level=(noise(i+7)*2-1)*(.995+.21*x);
     if(level<1-2*appear)continue;
     const h=level+sin(t*3+i)*.048*x;
     const p=pathPt(a,h,rad*a+.023*sin(i*4+t*3),.14*sin(i+t)*x+.12*noise(i+8));
     const strength=amount*(.41+noise(i*2.8))*sin(PI*q)*(.38+.6*r)*(1-S(.93,1.2,abs(h)));
     dot(p,i%3?azure:glint,.013+.041*noise(i+.84)**2,strength,.18);
     if(i%5===0){
      const b=p.clone().add(V(a*rad*.28,.033*level*x,.02*sin(i)));
      line([p,b],shade,.006,.81*strength,0);
     }
   }
  }
  if(!incoming&&f>=10&&f<52){
    const f0=s.finger.clone().lerp(s.hand,-.074),gain=S(10,22,f)*(1-S(g.cancel?32:39,g.cancel?43:52,f));
    dot(f0,glint,.128,gain*1.16,1.6);dot(f0,shade,.38,gain,-1);
    for(let i=0;i<4;i++){
      const end=pathPt(i%2?1:-1,.36-.74*S(22,43,f)+i*.04,0,.024);
      const arc=seq(24,q=>f0.clone().lerp(end,q).addScaledVector(V(.02*sin(q*19+i+t*7),.066*cos(i+5*q)+.013*sin(65*q+t*12),.19),sin(PI*q)));
      line(arc,i%3?shade:glint,i%3?.011:.005,.77*gain*S(17,26,f));
    }
  }
  const age=f-(incoming?60:89);
  const flash=g.cancel?0:B(age,4.2);
  if(flash>.005){
    const c=xyz(V(0,.02,.08));
    for(let j=0;j<6;j++){const q=j*PI/3+f*.12,pt=V(g.x+.5*cos(q),g.y+.46*sin(q),.05); dot(pt,blue,.77,flash*.92,-1);}dot(c,azure,.94,flash*1.32,-1);dot(c,white,.32,flash*1.13,1.9);
    for(let a of [-1,1])line([c.clone().add(V(.88*a,.035,.01)),c.clone().add(V(.12*a,.004,.01)),c],blue,.016,flash*.64,.39);
  }
  if(age>=0&&age<30&&!g.cancel){
    const decay=(1-age/30)**2;
    for(let i=0;i<130;i++){
     const q=i*2.4,r=.022+age*(.004+.034*noise(i*2.81));
     const p=V(g.x+cos(q)*r,g.y+(noise(i*4.72)-.5)*1.54+.002*age-.00031*age*age,g.z+sin(q)*r);
     dot(p,i%4?azure:glint,.025+.024*noise(i+28),decay*(.36+.73*noise(i)),.31);
    }
  }
 }
 return {clear(){cut.phase.value=0},update(s){
   const f=s.n,go=s.code===12&&!s.cancel,back=s.code===13;
   const side=go&&f>=54&&f<82?-1:back&&f>14&&f<48?1:0;
   const v=go?sat((f-54)/28):sat((f-14)/34);
   cut.gx.value.set(s.activeX,s.y,0);cut.rim.value=s.linked?1:0;
   cut.wake.value=s.linked?(go?1-S(69,82,f):S(14,29,f)):0;cut.phase.value=side;cut.when.value=s.time;
   cut.sweep.value=(go?.744:.777)*(1-v)+(s.y?-.203:-.160)*v;
   portal.visible=false;begin(s.camera.userData.pxH);
   if(s.linked&&!s.defend){
     waypoint(s);
     const g=s.gates.find(h=>h.incoming===s.back);
     if(g){
       const {incoming,age,amount,open}=g;
       const stroke=incoming?1:S(21,49,age),tail=age-(incoming?60:89);
       const flash=g.cancel?0:B(tail,5);
       const height=s.y?.985:.944;
       const approach=incoming?0:S(22,54,age),focus=incoming?1:S(49,81,age);
       portal.position.set(g.x+(incoming?.19-.31*v:.38-.39*focus),g.y,incoming?-.24:.266-.68*S(28,54,age)+.37*S(65,86,age));
       portal.rotation.set(-.04-.16*open,.19+.13*open,-.038,'YXZ');
       portal.scale.set(1,height,1);portal.updateMatrixWorld(true);
       u.clk.value=s.time;u.iris.value=open;u.strength.value=amount;u.stroke.value=stroke;
       u.signV.value=incoming?1:-1;u.flash.value=flash;
       u.echo.value=g.cancel?0:sat(tail/30);
       u.flare.value=flash*.76+.25*B(age-(incoming?14:54),7);
       u.abort.value=g.cancel?S(30,34,age):0;
       portal.visible=amount>.001||(!g.cancel&&tail>=0&&tail<30);
       threads(s,g);if(side)pull(s,f);
     }
   }
   finish();
 }};
};





// Local atmosphere, loose asphalt and shallow water. All paths depend only on
// the gate age. The source and the destination can coexist through the jump.
window.makeDebris = function(T,scene){
 'use strict';
 const {sin,cos,exp,sqrt,PI,max,min,floor}=Math,TAU=2*PI;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const random=i=>{const n=sin(18.731*i+8.416)*44453.265;return n-floor(n)};
 const ease=(a,b,t)=>{const u=min(1,max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
 const bump=(t,c,w)=>exp(-(((t-c)/w)**2));
 const table=Array.from({length:730},(_,i)=>Array.from({length:8},(_,j)=>random(i*11+3*j)));
 const pale=[.59,.86,1],ice=[.19,.56,1],blue=[.06,.31,.87],ash=[.36,.51,.69];
 const root=new T.Group();root.name='换位 · 湿路、碎石与气流';scene.add(root);
 const trail=window.makeStreams(T,root),{dot,line}=trail;
 const M=new T.Object3D(),P=V();
 // Flattened chipped stones and soft, detached shadows. Same batch for both ends.
 const geo=new T.IcosahedronGeometry(1,0),pos=geo.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),r=.72+.28*random(x*13+y*29+z*49);
   pos.setXYZ(i,x*r,y*r,z*r);
 }
 geo.computeVertexNormals();
 const chips=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:0x999daf,roughness:.64,metalness:.07,flatShading:true}),100);
 const shadows=new T.InstancedMesh(new T.PlaneGeometry(2,2).rotateX(-.5*PI),new T.ShaderMaterial({
   transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:`varying vec2 xy;varying float opacity;
   void main(){
    xy=uv*2.-1.;opacity=instanceColor.r;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
   }`,
   fragmentShader:`varying vec2 xy;varying float opacity;
   void main(){gl_FragColor=vec4(.002,.007,.021,exp(-dot(xy,xy)*4.)*opacity);}`
 }),100);
 chips.name='失重碎石';shadows.name='地面投影';
 for(const o of [chips,shadows]){
   o.instanceMatrix.setUsage(T.DynamicDrawUsage);o.frustumCulled=false;
   o.setColorAt(0,new T.Color(1,1,1));o.instanceColor.setUsage(T.DynamicDrawUsage);
   root.add(o);
 }
 shadows.renderOrder=2;
 const color=new T.Color();
 let count;
 function gravel(g,air){
   const {age:f,incoming:exit,cancel}=g,off=exit?65:0;
   for(let j=0;j<48;j++){
     const [a,b,c,d,e,h,k,v]=table[j+off];
     const theta=j*2.39996+.27*a,r0=(exit?.24:.45)+.68*b;
     const rise=exit?2+e*34:16+e*25;
     const release=exit?rise+8+7*k:cancel?32:73+10*k;
     if(f<=rise||release<=rise)continue;
     const age=max(0,(f-release)/60),clock=min(f,release);
     const scale=(.005+.019*v*v)*(1-.34*air);
     const amount=exit?ease(rise,release,clock):ease(rise,56+15*c,clock);
     const h0=(.066+.28*c*c+.055*air)*amount;
     const fall=exit?1.03+.69*a:0;
     const hit=(fall+sqrt(fall*fall+19.62*h0))/9.81;
     const speed=(9.81*hit-fall)*(.20+.19*d),dt=age-hit;
     // A short second ballistic arc starts at the moment of surface contact.
     const height=max(0,dt<0?h0+(fall-4.905*age)*age:(speed-4.905*dt)*dt);
     const alive=ease(rise,rise+5,f)*(1-ease(.08,.24,dt))*(cancel?1-ease(43,52,f):1);
     if(alive<=.002)continue;
     const roll=min(age,hit)+.18*(1-exp(-7*max(0,dt)));
     const r=exit?r0+(.13+.15*d)*amount+roll*(.76+.68*k):r0*(1-.51*amount)-.23*roll;
     const angle=theta+amount*(.26+.37*h)+(exit?-.48:.56)*roll;
     const x=g.x+r*cos(angle),z=g.z+r*sin(angle);
     const size=alive*scale,spin=(clock-rise)*.019+roll;
     M.scale.set(size*1.23,size*.59,size*.88);
     M.rotation.set((spin*3.4+a)*h,spin*5.1+b,(spin*4.2+v)*d);
     M.position.set(x,.003+.91*size+height,z);M.updateMatrix();
     chips.setMatrixAt(count,M.matrix);
     const brightness=.25+.56*e;
     chips.setColorAt(count,color.setRGB(brightness*.88,brightness,brightness+.19*g.amount));
     const blur=size*(2.3+5*height);
     M.scale.set(1.22*blur,1,blur);M.rotation.set(0,theta,0);
     M.position.set(x,.002,z);M.updateMatrix();
     shadows.setMatrixAt(count,M.matrix);
     shadows.setColorAt(count,color.setRGB(alive*.86/(1+14*height),0,0));
     count++;
     if(j%3===0&&dt>0&&dt<.15){
       const life=1-dt/.15;
       for(let k=0;k<3;k++){
         const q=theta+TAU*k/3;
         P.set(x+.44*dt*cos(q),.007+dt*(.75-4.905*dt),z+.44*dt*sin(q));
         dot(P,pale,.012+.011*a,.61*life*alive,.16);
       }
     }
   }
 }
 // Reflected concentric caustics. Direction reverses between intake and release.
 function puddle(){
   const u={age:{value:0},exit:{value:0},amp:{value:0},cancelled:{value:0}};
   const mesh=new T.Mesh(new T.PlaneGeometry(4.4,4.4).rotateX(-PI*.5),new T.ShaderMaterial({
     uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
     vertexShader:`varying vec2 q,st;
       void main(){
         vec4 p=modelMatrix*vec4(position,1.);
         q=position.xz;st=p.xz;gl_Position=projectionMatrix*viewMatrix*p;
       }`,
     fragmentShader:`varying vec2 q,st;
       uniform float age,exit,amp,cancelled;
       float hash(vec2 p){vec3 r=fract(p.xyx*vec3(.1031,.11369,.13787));r+=dot(r,r.yzx+19.19);return fract((r.x+r.y)*r.z);}
       float n(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
       }
       float band(float x,float w){x/=max(w,fwidth(x)*.48);return exp(-x*x);}
       void main(){
        float r=length(q);
        if(r>2.1)discard;
        float grit=n(st*95.),wet=n(st*vec2(4.3,3.7))*.6+.4*n(st*12.);
        float ripple=r+.012*(grit-.5)+.016*(wet-.5);
        float clock=mix(age-31.,age-1.,exit);
        float t=ripple+mix(1.,-1.,exit)*clock*.031;
        float period=.36;
        float d=mod(t+.5*period,period)-.5*period;
        float wake=(band(d,.005)+.34*band(d-.032,.011)+.17*band(d,.052))*.25;
        float u=mix(age-83.,age-46.,exit);
        float dist=ripple-u*.049;
        float shock=(1.-cancelled)*smoothstep(0.,5.,u)*(1.-smoothstep(9.,35.,u));
        float crest=shock*(band(dist,.012)+.51*band(dist+.078,.006)+.14*band(dist,.086));
        float pool=amp*(.17*band(r,.48)+.058*band(r,1.16));
        float surface=(.21+.79*smoothstep(.25,.72,wet))*(.32+.68*grit);
        float light=pool+surface*(wake*amp*(1.-smoothstep(.51,1.42,r))+.53*crest);
        gl_FragColor=vec4(.31+.36*crest,.68+.22*crest,1.,light);
       }`
   }));
   mesh.name='雨水 · 压力波';mesh.renderOrder=3;root.add(mesh);
   return {mesh,u};
 }
 const water=[puddle(),puddle()];
 // View-facing wisps. Their centres remain in world space so the ground camera
 // sees the same swirl as the main camera and the reflection travels with it.
 const haze=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   depthWrite:false,transparent:true,toneMapped:false,
   uniforms:{phase:{value:0}},
   vertexShader:`varying vec2 q;varying vec3 seed;
    void main(){
     vec4 centre=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
     q=position.xy;
     centre.xy+=vec2(instanceMatrix[0].x,instanceMatrix[1].y)*q;
     gl_Position=projectionMatrix*centre;seed=instanceColor;
    }`,
   fragmentShader:`varying vec2 q;varying vec3 seed;uniform float phase;
    float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));h+=dot(h,h.yzx+33.33);return fract((h.x+h.y)*h.z);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    void main(){
      vec2 p=vec2(2.,3.)*q+vec2(9.*seed.y-phase*.36,15.*seed.y+phase);
      float m=n(p)*.6+n(p*2.21)*.26+n(p*5.+.19)*.14;
      float u=1.-smoothstep(.04,1.,dot(q,q));
      gl_FragColor=vec4(mix(vec3(.42,.53,.7),vec3(.31,.69,.95),seed.z),seed.x*smoothstep(.23,.75,m)*u);
    }`
 }),74);
 haze.setColorAt(0,color);haze.instanceMatrix.setUsage(T.DynamicDrawUsage);haze.instanceColor.setUsage(T.DynamicDrawUsage);
 haze.name='街面水雾';haze.frustumCulled=false;haze.renderOrder=4;root.add(haze);
 let mistCount;
 function wind(g,air,alive){
   const {age:f,incoming:exit,cancel}=g,dir=exit?1:-1,t=f/60;
   const strength=alive*(.33+.67*g.open)*(1-.24*air);
   if(strength<.002)return;
   for(let i=0;i<36;i++){
     const [a,b,c,d,e,h]=table[i+110];
     const u=ease(0,exit?44:60,f-(exit?d*19:13+d*21));
     const v=exit?u:1-u;
     const r=.14+.23*a+(.59+.53*d)*v;
     const th=i*2.39996+.75*u+t*.28;
     const w=(.091+.153*c)*(exit?.7+.9*u:1.45-.6*u);
     M.rotation.set(0,0,0);M.scale.set(w,w*(.28+.29*e),1);
     M.position.set(g.x+cos(th)*r,.032+.075*h+(.17+.17*air)*b*(1-v),g.z+sin(th)*r);
     M.updateMatrix();haze.setMatrixAt(mistCount,M.matrix);
     haze.setColorAt(mistCount++,color.setRGB(.23*strength*(.47+.49*a),e,g.amount));
   }
   for(let i=0;i<175;i++){
     const [a,b,c,d,e,h,k]=table[i+180];
     const start=(exit?0:14)+a*(exit?44:59),span=12+b*13;
     const u=(f-start)/span;
     if(u<=0||u>=1)continue;
     const v=exit?u:1-u,alpha=sin(PI*u)*strength;
     const theta=TAU*c+dir*.67*u;
     const r=.15+(.29+.72*d)*v+.21*k;
     const H=.02+.13*h+(g.y*.72+.31)*(1-v)*e;
     const p=V(g.x+cos(theta)*r,H+.11*sin(u*PI)*k,g.z+sin(theta)*r);
     dot(p,i%4?ash:pale,.014+.02*h,alpha*(.54+.59*b),.22);
     if(i%4===0){
       const q=V(cos(theta)*(.29+.72*d)-sin(theta)*r*.67,-(g.y*.72+.31)*e,sin(theta)*(.29+.72*d)+cos(theta)*r*.67);
       line([p,p.clone().addScaledVector(q,-dir*.091)],ice,.006,alpha*.76,0);
     }
   }
   // Short ribbons of condensing vapour curve up towards the slit at intake,
   // and follow the blast from above down to the pavement on exit.
   for(let j=0;j<16;j++){
     const [a,b,c,d,e,h]=table[j+475];
     const v=(f-(exit?0:13))/(19+12*b)+a,clock=v-floor(v);
     const opacity=strength*sin(clock*PI)**2;
     const ps=[];
     for(let k=0;k<=19;k++){
       const u=k/19,w=exit?clock:1-clock;
       const r=.165+w*(.29+.56*a)+u*(.25+.19*e);
       const th=TAU*c+t*.63+u*(.31+.54*d);
       const hy=(.047+.34*h)*(1-u)*(1-w);
       ps.push(V(g.x+cos(th)*r,.024+.09*d+hy+.018*sin(7*u+t*4),g.z+sin(th)*r));
     }
     line(ps,ash,.035,.245*opacity,.39);
     line(ps,ice,.008,.31*opacity,.42);
   }
 }
 return {root,update(s){
   count=mistCount=0;
   trail.begin(s.camera?.userData?.pxH||900);
   haze.material.uniforms.phase.value=s.time;
   for(const item of water)item.mesh.visible=false;
   const air=min(1,max(0,s.y/.4));
   let active=0;
   if(s.linked!==false)for(const g of s.gates){
     if(active>=2)break;
     const f=g.age,exit=g.incoming;
     if(f<(exit?0:14)||f>=(exit?94:g.cancel?52:120))continue;
     const alive=exit?ease(0,12,f)*(1-ease(47,78,f)):ease(14,37,f)*(1-ease(g.cancel?32:79,g.cancel?52:104,f));
     gravel(g,air);wind(g,air,alive);
     const {mesh,u}=water[active++];
     mesh.position.set(g.x,.003,g.z);mesh.visible=true;
     u.age.value=f;u.exit.value=+exit;u.cancelled.value=g.cancel?1:0;
     u.amp.value=alive*(.23+.77*g.amount)*(1-.36*air);
   }
   for(const o of [chips,shadows,haze]){
     o.count=o===haze?mistCount:count;o.visible=o.count>0;
     o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;
   }
   trail.finish();root.visible=active>0;
 }};
};

// Project-local world-space field. The lens reads the color buffer before the membrane is drawn.
window.makeShield=function(T,scene){
 const {sin,cos,min,max,exp,PI}=Math,TAU=PI*2,V=(...p)=>new T.Vector3(...p);
 const sat=x=>max(0,min(1,x)),step=(a,b,x)=>{let t=sat((x-a)/(b-a));return t*t*(3-2*t)},bell=(x,d)=>exp(-((x/d)**2));
 const hash=j=>{let a=sin(j*11.17+42.17)*53846.43;return a-Math.floor(a)};
 const arc=x=>.63-.24*(x/.74)**2,blue=[.042,.46,1],cold=[.35,.85,1],white=[.84,.96,1],gold=[1,.3,.06];
 const batch=makeStreams(T,scene),{dot,line}=batch;
 const U={t:{value:0},coverage:{value:1},pin:{value:V()},dent:{value:0},clockH:{value:0},thump:{value:0},
 seal:{value:1},failure:{value:0},face:{value:1},pick:{value:0},rays:{value:V()},sceneRGB:{value:null},px:{value:new T.Vector2(1,1)},live:{value:0}};
 const material=new T.ShaderMaterial({uniforms:U,transparent:true,forceSinglePass:true,depthWrite:false,side:T.DoubleSide,toneMapped:false,
 vertexShader:`
 varying vec2 p;
 uniform float t,coverage,dent;
 uniform vec3 pin;
 void main(){
 p=position.xy;
 vec2 q=p*vec2(.86,.735);
 vec2 x=q-pin.xy;
 float push=dent*exp(-dot(x,x)*20.);
 float z=-.24*pow(abs(q.x/.74),2.)-push;
 z+=.0026*sin(8.*p.y+2.*t)*sin(6.*p.x-3.*t);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,z,1.);
 }`,
 fragmentShader:`
 varying vec2 p;
 uniform float t,coverage,dent,clockH,thump,seal,failure,face,pick,live;
 uniform vec3 pin,rays;
 uniform sampler2D sceneRGB;
 uniform vec2 px;
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 v){
  vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 q){
  vec2 a=floor(q),k=fract(q);k=k*k*(3.-2.*k);
  return mix(mix(hash(a),hash(a+vec2(1,0)),k.x),mix(hash(a+vec2(0,1)),hash(a+1.),k.x),k.y);
 }
 float field(vec2 q){
  mat2 b=mat2(1.71,1.29,-1.29,1.71);
  float v=.51*noise(q);q=b*q;v+=.265*noise(q);q=b*q;v+=.14*noise(q);q=b*q;v+=.085*noise(q);return v;
 }
 float glow(float x){return exp(-x*x);}
 void main(){
  vec2 d=p-rays.xy*(1.-coverage);
  float r=length(d),phi=atan(d.y,d.x+.0001);
  float f=field(3.7*d+vec2(-.14*t,.255*t));
  float f2=field(9.*d+vec2(.65*t,-.33*t)+f*1.75);
  float grain=noise(d*91.+t*.54);
  float rad=r-coverage+.046*(f-.47)+.021*(f2-.47)+.003*sin(25.*phi-3.3*t)+.006*(grain-.5);
  if(rad>.122)discard;
  float dr=max(.002,fwidth(rad));
  float inner=1.-smoothstep(-dr,dr,rad);
  float film=glow((rad+.086)*7.6);
  float fold=sin(32.*rad+f*13.+f2*2.1-2.1*t);
  float filigree=glow((fold-.78)*8.)*(.2+.8*f);
  float lace=glow((rad+.023+.038*sin(4.*phi-2.*t+6.*f)+.016*f2)*200.);
  float stream=glow((rad+.067-.046*sin(6.*phi+1.36*t+4.2*f))*180.)*smoothstep(.25,.68,f2);
  float ridge=glow(rad/(.0047+dr))*(.46+1.27*f2);
  float spark=glow(rad*48.)*(.4+f+grain*.26);
  float fog=glow(rad*15.);
  float moss=smoothstep(.38,.72,f+.25*(f2-.5));
  vec2 D=p*vec2(.86,.735)-pin.xy;
  float h=length(D)+.016*(f2-.45)+.006*(grain-.5),age=max(clockH,0.);
  float wave=glow((h-age*.044)*61.)+.64*glow((h-age*.044+.038)*110.);
  float wake=glow((h-max(0.,age-5.)*.033)*54.);
  float disk=glow(h*6.6)*thump;
  float ripple=thump*(wave+.59*wake+.34*glow((h-age*.043)*11.))*inner;
  float notch=abs(abs(p.x)-.838+.042*p.y*p.y);
  float cut=smoothstep(.43,.075,abs(p.y))*seal*(.68+.32*sin(5.*t+p.y*21.));
  float seam=glow(notch*224.)+.31*glow(notch*45.)+.12*glow(notch*16.);
  float flow=(.28+f2*1.05)*(.14+.81*film)*inner;
  float flare=pow(max(0.,.5+.5*cos(4.*phi+8.*f2+2.*t)),6.)*fog;
  vec3 aqua=vec3(.082,.75,1.),azure=vec3(.046,.35,1.),frost=vec3(.75,1.,1.);
  vec3 patina=mix(vec3(.028,.114,.42),vec3(.05,.55,.85),moss);
  vec3 emit=azure*(.43*film*inner+.52*fog+.34*flare+.32*flow*filigree);
  emit+=aqua*(.54*spark+.68*lace+.55*stream+.16*flow)+mix(aqua,frost,f2)*ridge;
  emit+=vec3(.08,.46,.97)*(.17*glow((rad+.24+.09*sin(phi*2.-2.*t+3.*f))*37.)+.13*glow((rad+.2+.13*cos(phi*3.+t+2.*f2))*47.))*moss*inner; emit+=cut*seam*frost+disk*vec3(.4,.95,1.)+ripple*vec3(.41,.88,1.);
  vec2 uv=gl_FragCoord.xy/px;
  vec2 move=(.003*d+.052*d*film+.012*vec2(f-.5,f2-.5)+
      (.29*dent*glow(4.*h)+.021*ripple)*D/max(.02,h))*vec2(px.y/px.x,1.);
  vec2 uv1=clamp(uv+move,.002,.998);
  vec3 lens=vec3(texture2D(sceneRGB,uv1+move*.055).r,texture2D(sceneRGB,uv1).g,texture2D(sceneRGB,uv1-move*.07).b);
  vec3 glass=mix(lens,patina,.054+.156*moss+.19*film);
  vec3 col=mix(patina,glass,live);
  float alpha=(live>.5?1.:.11+.24*moss)*inner;
  float amount=max(alpha,min(1.,max(emit.r,max(emit.g,emit.b))));
  if(amount<.002)discard;
  float erosion=1.-smoothstep(.18,1.12,failure*1.67+.26*(f-.5)+.24*pick*p.x);
  gl_FragColor=vec4((col*alpha+emit*face)/max(.0001,amount),amount*erosion*smoothstep(.012,.116,coverage));
 }`.replace('smoothstep(.43,.075,abs(p.y))','(1.-smoothstep(.075,.43,abs(p.y)))')});
 const lens=new T.Mesh(new T.PlaneGeometry(2.32,2.32,96,72),material);
 lens.name='空间膜 · 折射与焦散';lens.renderOrder=7;lens.frustumCulled=false;scene.add(lens);
 let tex;
 const screen=new T.Vector2();
 lens.onBeforeRender=(renderer)=>{
   if(renderer.getRenderTarget()){U.live.value=0;U.face.value=.81;return}
   renderer.getDrawingBufferSize(screen);U.live.value=1;U.face.value=.84;
   if(!tex||!screen.equals(U.px.value)){
     if(tex)tex.dispose();
     tex=new T.FramebufferTexture(screen.x,screen.y);
     tex.minFilter=tex.magFilter=T.LinearFilter;
     U.px.value.copy(screen);U.sceneRGB.value=tex;
   }
   renderer.copyFramebufferToTexture(tex);
 };
 // A fast incandescent metal slug gives the eye a source for the pressure wave.
 const slug=new T.Group();scene.add(slug);
 const part=(r,q,h,z,color,emissive=0)=>{
    const m=new T.Mesh(new T.CylinderGeometry(r,q,h,20),new T.MeshStandardMaterial({color,metalness:.82,roughness:.26,emissive}));
    m.rotation.x=PI/2;m.position.z=z;slug.add(m);
 };
 part(.049,.017,.089,.044,0xb78553,0xd74f0b);part(.046,.049,.12,.143,0x504b4c);part(.033,.045,.047,.227,0xc07347);
 for(let i=0;i<4;i++)part(.051,.051,.009,.092+i*.032,0xffcf8e,i%2?0xff5809:0x503524);
 const streak=(a,b,w,c,p)=>line([a,a.clone().lerp(b,.24),a.clone().lerp(b,.7),b],c,w,p,0);
 const seed=Array.from({length:480},(_,i)=>[hash(i+14),hash(837+3*i),hash(1234+i),hash(32*i+67)]);
 const target=V(.18,.76,arc(.18)),dir=V(.39,.11,1).normalize();
 return {update(s){
  const {code:c,n,hand,shield:r,y,time:t}=s,cy=.665+y;
  batch.begin(s.camera.userData.pxH);
  lens.position.set(0,cy,.63);lens.visible=r>.011;
  let h=s.toHit;
  slug.visible=h>=-20&&h<1;
  if(slug.visible){
    const p=target.clone().add(V(0,y,0)).addScaledVector(dir,max(0,-h)*.174);
    slug.position.copy(p);slug.quaternion.setFromUnitVectors(V(0,0,1),dir);
    for(let j=0;j<16;j++){
      const a=j*TAU/16,w=.043+hash(j)*.018;
      const b=p.clone().add(V(cos(a)*w,sin(a)*w,.12)).addScaledVector(dir,.069);
      streak(b,b.clone().addScaledVector(dir,.38+hash(j+9)*.91),j%3?.006:.028,j%4?gold:white,j%2?.55:.97);
    }
    dot(p,gold,.78,.94,-1);dot(p.clone().addScaledVector(dir,.21),gold,.44,1.61,1.1);
  }
  let x=.18,dy=.095,force=c===16&&h>=0?1-step(3,31,h):0;
  let dent=s.hit;
  if(c===18){
   const idx=n>=68&&s.count>2?2:n>=43&&s.count>1?1:0;
   h=n-[18,43,68][idx];x=[.338,-.365,.003][idx];dy=[.138,.021,-.219][idx];
   if(h>=0){force=.71*(1-step(1,16,h));dent=.016*bell(h-3,4)}
  }
  const ax=min(.5,max(-.5,hand.x/.86)),ay=min(.52,max(-.52,(hand.y-cy)/.735));
  const o=V(.86*ax*(1-r),cy+.735*ay*(1-r),.63);
  U.rays.value.set(ax,ay,0);U.pin.value.set(x,dy,0);
  U.coverage.value=s.breaking?1:r;U.clockH.value=h;U.thump.value=force;U.dent.value=dent;
  U.seal.value=step(.82,1,r);U.t.value=t;U.failure.value=s.breaking?1-r:0;U.pick.value=s.side;
  if(c===14||s.lower){
   let w=c===14?step(16,32,n)*(1-step(43,60,n)):1-step(14,31,n);
   dot(hand,blue,.54,w*1.1,-1);dot(hand,cold,.34,w*1.21,.9);
   if(r>.006){
    dot(o,cold,.52,1.18*w,.82);
    for(let j=0;j<11;j++){
     let a=j*TAU/11+sin(.77*j+t)*.37+t*.46,ps=[];
     for(let k=0;k<=32;k++){
       const u=k/32,b=a+.63*u+.041*sin(k+6*j+t*13)*sin(PI*u),q=r*u;
       const v=o.clone().add(V(.86*q*cos(b),.735*q*sin(b),0));
       v.z=arc(v.x)+.018;ps.push(v.lerp(hand,1-step(0,.39,u)));
     }
     line(ps,blue,j%3?.006:.017,.87*w);
    }
   }
  }
  if(lens.visible){
   // Detached filaments flare at the advancing rim. A cut stays visible along each side.
   const halo=s.breaking?1:r,amp=step(.05,.26,r)*(s.breaking?r:1);
   for(let j=0;j<19;j++){
    const a=j*TAU/19+sin(j*11.32+t*.55)*.42+t*(j%2?.11:-.155),
     w=(.65+.4*sin(j+t*4))*(.43+.82*hash(j)),ps=[];
    for(let k=0;k<=53;k++){
      const u=k/53,b=a+(.24+.73*hash(j))*u;
      const d=halo*(1+.023*sin(8*b-3*t+j)+.015*sin(b*19+t*5+j)+.006*sin(b*65+j+t*3)+.006*hash(k+15*j));
      const x=o.x+.86*d*cos(b);
      ps.push(V(x,o.y+.735*d*sin(b),arc(x)+.018*sin(j+6*b+2*t)));
    }
    line(ps,j%3?blue:cold,.008+.012*hash(j),amp*w,.25);
    if(j%4===1)dot(ps[32],cold,.115,amp*w,.92);
   }
   for(const [a,b,k,j] of seed){
    const th=a*TAU+t*(b>.5?.15:-.12),q=halo*(b>.39?.9+.19*b+.044*sin(t*1.5+7*a):Math.sqrt(k)*.99);
    const xx=o.x+.86*q*cos(th),yy=o.y+.735*q*sin(th);
    dot(V(xx,yy,arc(xx)+.026+.066*j),j>.6?cold:blue,.009+.034*k*k,amp*(.38+.65*j)*(.65+.34*sin(t*4+j*57)),.53);
   }
   for(const side of [-1,1]){
     const w=step(.85,1,r)*(.72+.23*sin(4.21*t));
     const ps=Array.from({length:42},(_,j)=>{const q=j/41-.5,x=side*(.721-.033*q*q);return V(x,cy+q*.582,arc(x)+.005)});
     line(ps,cold,.017,w*1.1,.23);line(ps,blue,.062,w*.55,.16);
     dot(ps[21],cold,.19,.99*w,1.54);const pivot=ps[21]; line([[0,.055],[.026,0],[0,-.055],[-.026,0],[0,.055]].map(([a,b])=>V(pivot.x+a,pivot.y+b,arc(pivot.x+a)+.008)),white,.0095,w*1.31,0);
   }
   if(force>0){
     const p=V(x,cy+dy,arc(x)-dent+.024);
     dot(p,cold,.81,.91*force,-1);dot(p,white,.35,force*1.63,2.15);
     for(let j=0;j<5;j++){
      let a=j*1.26+1.5;
      const ps=Array.from({length:46},(_,k)=>{
        const q=k/45,theta=a+.34*q+.047*sin(k*2+t*23)*sin(PI*q),d=q*.44*step(-1,6,h);
        const dx=x+d*cos(theta),v=cy+dy+d*sin(theta);
        return V(dx,v,arc(dx)-dent*exp(-d*d*20)+.018)});
      line(ps,cold,.014,force*.8);
     }
   }
  }
  batch.finish();
 }};
};



// Screen failure and ground response. No state is integrated between calls.
// Distances are in metres. n is relative to the current action at 60 fps.
window.makeFracture = function (T,scene) {
 'use strict';
 const {sin,cos,PI,hypot,exp,sqrt,min,max,abs}=Math,TAU=2*PI;
 const V=(...v)=>new T.Vector3(...v),sat=x=>max(0,min(1,x));
 const S=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
 const rand=i=>{const v=sin(4.696*i+7.214)*43678.4637;return v-Math.floor(v)};
 const arc=x=>.63-.24*(x/.74)**2;
 const core=[.65,.94,1],ice=[.06,.55,1],blue=[.08,.25,.98],amber=[1,.55,.17],violet=[.63,.32,1];
 const root=new T.Group();root.name='空间屏障 · 破裂与冲击';root.renderOrder=35;root.visible=false;scene.add(root);
 const glints=window.makeStreams(T,root),{line,dot}=glints;
 const U={age:{value:0},base:{value:0},signX:{value:1},fan:{value:0}};
 const geometry=attrs=>{
   const g=new T.BufferGeometry();
   for(const [key,[data,stride]] of Object.entries(attrs))g.setAttribute(key,new T.Float32BufferAttribute(data,stride));
   return g;
 };
 function mesh(name,g,vert,frag,order,add=false){
   const mat=new T.ShaderMaterial({uniforms:U,vertexShader:vert,fragmentShader:frag,transparent:true,
     blending:add?T.AdditiveBlending:T.NormalBlending,depthWrite:false,depthTest:true,toneMapped:false,side:T.DoubleSide,forceSinglePass:true});
   const m=new T.Mesh(g,mat);m.frustumCulled=false;m.name=name;m.renderOrder=order;root.add(m);return m;
 }
 // Voronoi cells clipped against the elliptical arc. The visible cracks are
 // the perimeter of each moving piece, so there is no cut at the break frame.
 const border=Array.from({length:112},(_,i)=>[.86*cos(i*TAU/112),.735*sin(i*TAU/112)]);
 const sites=[];
 for(let i=0;i<86;i++){
   const r=sqrt((i+.4)/86),a=2.3999632*i+.32*(rand(35+i)-.5);
   sites.push([.852*r*cos(a),.724*r*sin(a)]);
 }
 for(let i=0;i<35;i++){
   const r=.305*rand(i*31+17)**.76,a=2.4*i;
   const x=.72+cos(a)*r,y=.026+sin(a)*r;
   if((x/.856)**2+(y/.731)**2<1)sites.push([x,y]);
 }
 function cell(site){
   let poly=border;
   for(const other of sites){
     if(site===other||poly.length===0)continue;
     const dx=other[0]-site[0],dy=other[1]-site[1],cut=.5*((site[0]+other[0])*dx+(site[1]+other[1])*dy);
     const side=p=>p[0]*dx+p[1]*dy-cut,next=[];
     let prev=poly.at(-1),a=side(prev);
     for(const p of poly){
       const b=side(p);
       if((a<=0)!==(b<=0)){const u=a/(a-b);next.push([prev[0]+u*(p[0]-prev[0]),prev[1]+u*(p[1]-prev[1])])}
       if(b<=0)next.push(p);prev=p;a=b;
     }
     poly=next;
   }
   return poly;
 }
 function pieces(){
   const pos=[],center=[],travel=[],spin=[],edge=[];
   for(let i=0;i<sites.length;i++){
     const poly=cell(sites[i]);if(poly.length<3)continue;
     let cx=0,cy=0;
     for(const p of poly){cx+=p[0]/poly.length;cy+=p[1]/poly.length}
     const r=rand(i*17+5),dist=hypot(.72-cx,.026-cy);
     const speed=.86+.97*rand(i*33+46)+.88*Math.exp(-5*dist);
     const vx=(.9*cx-.32+rand(5*i)-.44)*speed;
     const vy=(.52+1.15*cy+.82*rand(i*9+71))*speed;
     // A few fragments recoil towards the emitter. Most kick out and across.
     const vz=(i%6===2?-.51:.29+rand(i*17+73)*.91)*speed;
     const axis=V(rand(7*i)-.5,rand(12*i+3)-.5,rand(15*i)-.5).normalize();
     const omega=(5+r*12)*(i%2?1:-1);
     function put(x,y,h){
       pos.push(x,y,arc(x)+.006);center.push(cx,cy,arc(cx)+.006);
       travel.push(vx,vy,vz,r);spin.push(...axis.toArray(),omega);edge.push(h);
     }
     for(let j=0;j<poly.length;j++){
       const a=poly[j],b=poly[(j+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1];
       const d=abs(dx*(cy-a[1])-dy*(cx-a[0]))/max(.00001,hypot(dx,dy));
       put(cx,cy,d);put(...a,0);put(...b,0);
     }
   }
   return mesh('弧面薄冰 · 裂纹与碎片',geometry({position:[pos,3],center:[center,3],travel:[travel,4],spin:[spin,4],edge:[edge,1]}),`
     uniform float age,base,signX;
     attribute vec3 center;attribute vec4 travel,spin;attribute float edge;
     varying vec4 shape;varying vec3 surf;varying vec2 mark;
     vec3 turn(vec3 a,float t){return cos(t)*a+sin(t)*cross(spin.xyz,a)+spin.xyz*dot(spin.xyz,a)*(1.-cos(t));}
     void main(){
       float r=travel.w,dist=length(center.xy-vec2(.72,.026)),lag=1.65*dist+.33*r;
       float t=max(0.,age-lag)/60.;
       float dissolve=smoothstep(.26+.25*r,.53+.37*r,t);
       float h=max(.005,center.y+.665+base-.065),vy=travel.y;
       float hit=(vy+sqrt(vy*vy+19.62*h))/9.81;
       float fall=t-hit,vy2=(9.81*hit-vy)*.29;
       float y=fall<0.?h+vy*t-4.905*t*t:max(0.,vy2*fall-4.905*fall*fall);
       float theta=spin.w*(min(hit,t)+.44*max(0.,fall));
       vec3 p=turn(position-center,theta)*(1.-dissolve);
       p+=vec3(center.x,y+.065,center.z)+travel.xyz*vec3(1.,0.,1.)*(1.-exp(-1.46*t))/1.46;
       p.x*=signX;
       vec3 normalW=turn(normalize(vec3(.876*center.x,0.,1.)),theta);
       normalW.x*=signX;
       vec3 eye=normalize(cameraPosition-p);
       float shine=pow(abs(dot(normalW,normalize(eye+vec3(.36,.54,.76)))),32.);
       float fres=pow(1.-abs(dot(eye,normalW)),3.);
       surf=vec3(shine,fres,p.y);
       shape=vec4(edge,1.-dissolve,r,age-lag);
       mark=position.xy;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,`
     uniform float age;
     varying vec4 shape;varying vec3 surf;varying vec2 mark;
     void main(){
       float d=shape.x,r=shape.z,t=shape.w;
       float front=.173*(age+10.4)-length(mark-vec2(.72,.026))+.044*sin(39.*mark.x+21.*mark.y);
       float reach=smoothstep(-.032,.022,front);
       float rim=exp(-d*480.);
       float fire=exp(-d*90.)*exp(-9.*abs(front));
       float burst=exp(-abs(t)*.23);
       float shard=smoothstep(-.5,3.,t);
       vec3 glass=mix(vec3(.013,.107,.29),vec3(.081,.49,.83),.5*r+surf.y*.51);
       vec3 c=glass+vec3(.112,.39,.56)*exp(-d*73.)+vec3(.72,.92,1.)*(rim+.69*fire+surf.x*.84+burst*.22);
       float a=(.1+.24*r+.31*surf.y+.34*surf.x)*shard;
       a+=rim*(.19+.55*reach+.23*burst)+.7*fire+.16*burst;
       a*=shape.y*smoothstep(0.,.025,surf.z)*max(reach,shard);
       gl_FragColor=vec4(c,min(.98,a));
     }`,5);
 }
 const shards=pieces();
 // World-space dust billboards with independent expansion, wind and rise.
 function smoke(){
   const P=[],A=[],B=[];
   for(let i=0;i<65;i++){
     const a=TAU*(i+.46*rand(i))/65;
     for(const [x,y] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
       P.push(x,y,0);A.push(a,rand(i*19+7),rand(i*33+9),rand(i*7+1));B.push(rand(i*13),rand(23*i+27),rand(45*i));
     }
   }
   return mesh('贴地扬尘',geometry({position:[P,3],seed:[A,4],drift:[B,3]}),`
     uniform float age,fan,base;
     attribute vec4 seed;attribute vec3 drift;
     varying vec2 uvp;varying vec4 f;
     void main(){
       float a=mix(seed.x,-.25+(seed.x-3.14159)*.37,fan);
       float t=max(0.,(age-seed.y*7.-3.*base)/60.);
       float radius=.069+.22*drift.z+(1.-exp(-4.1*t))*(.46+1.12*drift.x+.79*fan);
       vec3 pt=vec3(.18*(1.-fan)+sin(a)*radius,.012,.6+cos(a)*radius);
       float w=.067+.135*seed.y+.29*t;
       vec4 p=modelViewMatrix*vec4(pt,1.);
       p.x+=position.x*w;
       p.y+=position.y*w*(.25+.77*drift.y)+.09*seed.w*t;
       uvp=position.xy;
       f=vec4(t,seed.z,seed.w,drift.z);
       gl_Position=projectionMatrix*p;
     }`,`
     varying vec2 uvp;varying vec4 f;uniform float fan;
     float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
     float noise(vec2 p){
       vec2 k=floor(p),r=fract(p);r=r*r*(3.-2.*r);
       return mix(mix(hash(k),hash(k+vec2(1.,0.)),r.x),mix(hash(k+vec2(0.,1.)),hash(k+1.),r.x),r.y);
     }
     void main(){
       float t=f.x;
       vec2 p=uvp*vec2(2.5,3.8)+f.yz*38.-vec2(.32,1.61)*t;
       float cloud=.55*noise(p)+.28*noise(p*2.7)+.17*noise(p*5.3);
       float a=smoothstep(0.,.065,t)*(1.-smoothstep(.115,.53+.28*f.w,t));
       vec2 k=vec2(uvp.x,1.6*(uvp.y-.31));
       a*=smoothstep(0.,.19,uvp.y)*max(0.,1.-dot(k,k));
       a*=smoothstep(.25,.76,cloud)*(.21+.18*f.y);
       vec3 col=mix(vec3(.48,.61,.79),vec3(.53,.46,.69),fan)*(.67+.35*cloud);
       gl_FragColor=vec4(col,a);
     }`,3);
 }
 const dust=smoke();
 // Aged grit tumbles on the street, with a ballistic bounce and ground contact.
 const stones=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x7a7780,roughness:.81,flatShading:true}),76);
 stones.name='碎石 · 抛射与落地';stones.frustumCulled=false;stones.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(stones);
 const temp=new T.Object3D();
 function ground(n,fan,y){
   let total=0;
   for(let i=0;i<76;i++){
     const t=(n-rand(i+2)*6-3*y)/60;
     if(t<=0)continue;
     const lift=.52+rand(10*i)*1.79,hit=lift/4.905;
     const k=t-hit,life=1-S(.057,.22,k);
     if(!life)continue;
     const angle=fan?-.25+1.19*(rand(i*3+2)*2-1):i*2.4;
     const rr=.22+.31*rand(i+6)+(.51+rand(i*6)*1.2+.57*fan)*(1-exp(-4.15*t));
     const h=max(0,k<0?t*(lift-4.905*t):k*(lift*.35-4.905*k));
     const radius=(.004+.019*rand(i*17+6)**2)*life;
     temp.scale.set(radius*1.16,radius*.61,radius);
     temp.position.set(.18*(1-fan)+rr*sin(angle),.006+h+radius*.46,.57+rr*cos(angle));
     temp.rotation.set(i+15*t,32*t*rand(i*9),12*t);
     temp.updateMatrix();stones.setMatrixAt(total++,temp.matrix);
   }
   stones.count=total;stones.visible=!!total;stones.instanceMatrix.needsUpdate=true;
   const level=S(0,3,n)*(1-S(5,23,n));
   if(level>0)for(let i=0;i<12;i++){
     const path=[],r=.14+n*(.083+rand(i*5)*.042);
     const a=fan?-.25+(i/12-.5)*2.36:i*TAU/12;
     for(let j=0;j<10;j++){
       const q=a+(j-4.5)*(fan?.024:.057),d=r+.011*sin(17*q);
       path.push(V(.18*(1-fan)+d*sin(q),.009+.004*sin(q*15),.586+d*cos(q)));
     }
     line(path,fan?violet:ice,.031,.42*level,.27);
   }
 }
 // Hairline tensile cracks run ahead of the larger cells.
 const branches=[];
 for(let i=0;i<10;i++){
   const a=-1.34+i*.295,joints=[[.72,.026]];
   for(let j=1;j<32;j++){
     const x=.72-.056*j*cos(a)+.04*(rand(j*7+i*9)-.5);
     const y=.026+.056*j*sin(a)+.061*(rand(31*i+6*j)-.5);
     if((x/.86)**2+(y/.735)**2>.998)break;
     joints.push([x,y]);
   }
   branches.push(joints);
 }
 function fracture(n,side,y){
   const h=.665+y;
   const glow=S(-12,-3,n)*(1-S(0,8,n)),spread=(n+11)*.157;
   if(glow>0){
     const hit=V(side*.72,h+.026,arc(.72)+.027);
     dot(hit,ice,.87,glow*1.53,-1);dot(hit,core,.53,glow*1.58,.81);
     for(const points of branches){
       const path=[];
       for(const [x,v] of points){
         if(hypot(.72-x,v-.026)>spread)break;
         path.push(V(side*x,h+v,arc(x)+.017));
       }
       if(path.length<2)continue;
       const glowAt=glow*(1-S(-1,5,n));
       line(path,blue,.049,.46*glowAt);line(path,core,.012,1.05*glowAt);
       if(spread<1.37)dot(path.at(-1),ice,.078,.92*glowAt,.62);
     }
   }
   for(let i=0;i<260;i++){
     const r=sqrt(rand(i*9+3)),a=i*2.4,x=.852*r*cos(a),v=.71*r*sin(a);
     const t=(n-hypot(.72-x,v-.026)*2.25-4.7*rand(2*i+1))/60;
     if(t<=0)continue;
     const a0=S(0,.043,t)*(1-S(.16,.44+.67*rand(i*17),t));
     if(!a0)continue;
     const r0=rand(27*i),l=(1-exp(-2.7*t))*(.39+.46*rand(i+21));
     const p=V(side*(x+l*(x-.29+.55*(r0-.5))), h+v+l*(.63+v+rand(i*56)-.58)-.99*t*t,arc(x)+l*(.12+rand(i*11)));
     if(p.y<.018)continue;
     dot(p,i%5===1?core:ice,.013+.042*r0,a0*(.6+.35*cos(i+t*23)),i%7===0?.89:0);
   }
 }
 function sparks(n,y,side,isBreak){
   const x=isBreak?.72*side:.18,z=arc(x)+.009,h=y+(isBreak?.691:.76);
   for(let i=0;i<(isBreak?61:112);i++){
     const t=(n-2.5*rand(8*i))/60;if(t<=0)continue;
     const alpha=1-S(.039,.147+.315*rand(i*5+1),t);
     if(!alpha)continue;
     const a=i*2.4,r=1.73+4.42*rand(i*21),dz=(.13+rand(i*7)*1.86)*r;
     const at=u=>{const k=(1-exp(-4.6*u))/4.6;return V(x+cos(a)*r*k,h+sin(a)*r*k-4.13*u*u,z+dz*k)};
     const head=at(t);if(head.y<.02)continue;
     const tail=at(max(0,t-(.009+.033*rand(i*31))*alpha));
     tail.y=max(.011,tail.y);
     const col=isBreak?ice:i%4===3?amber:core;
     line([tail,head],col,.003+.006*rand(4*i),alpha*.91,0);
     dot(head,col,.014+.024*rand(i*9),alpha,.12);
   }
 }
 return {update(s){
   const split=s.code===17||(s.code===20&&!!s.side),fan=s.code===20&&!s.side;
   const age=s.n-(s.code===17?12:s.code===20?96:8);
   root.visible=split?age>=-12&&age<72:(fan||s.code===16)&&age>=0&&age<51;
   if(!root.visible)return;
   const side=s.side||1;
   U.age.value=age;U.base.value=s.y;U.fan.value=fan?1:0;U.signX.value=side;
   glints.begin(s.camera?.userData?.pxH||1080);
   shards.visible=split&&age<58;dust.visible=!split;stones.visible=false;
   if(split)fracture(age,side,s.y);
   else ground(age,fan?1:0,s.y);
   if(!fan&&age>=0&&age<32)sparks(age,s.y,side,split);
   glints.finish();
 }};
};

// F18–20 · Three independent capture points. Everything is sampled at the
// local clip frame so that pauses, scrubbing, reversals and cuts are identical.
window.makeRounds = function (T, scene) {
  'use strict';
  const {sin,cos,PI,min,max,abs,sqrt,exp,floor}=Math, TAU=PI*2;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), add=(p,d,k)=>p.clone().addScaledVector(d,k);
  const sat=x=>max(0,min(1,x)), S=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
  const frac=x=>x-floor(x), R=x=>frac(sin(x*163.37+21.001)*34126.756), B=(x,w)=>exp(-x*x/(w*w));
  const path=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n,i));
  const blue=[.045,.48,1],ice=[.27,.923,1],hot=[.98,.87,1],ember=[1,.35,.048],honey=[1,.765,.32],
        lilac=[.80,.48,1],purple=[.537,.073,1],violet=[.33,.13,1];
  const mix=(a,b,u)=>a.map((x,j)=>x*(1-u)+u*b[j]);
  const root=new T.Group();root.name='F18–F20 · 截停、内爆与反击';scene.add(root);root.visible=false;
  const {line,dot,begin,finish}=window.makeStreams(T,root);
  for(const o of root.children)o.renderOrder+=31;
  const X=V(1),Y=V(0,1),Z=V(0,0,1);
  const hit=[[.338,.803],[-.365,.686],[.003,.446]],arrival=[18,43,68];
  const stop=(i,y)=>V(hit[i][0],hit[i][1]+y,.765-.24*(hit[i][0]/.74)**2);
  const yaw=[6,-36,-15].map(x=>x*PI/180);
  const aim=a=>V(sin(a),0,cos(a)), launch=yaw.map(aim);
  const inbound=[V(-.34,-.104,-1),V(.445,-.118,-1),V(-.186,-.137,-1)].map(d=>d.normalize());
  const basis=d=>{const x=V().crossVectors(abs(d.y)>.92?X:Y,d).normalize();return [x,V().crossVectors(d,x)]};
  const at=(p,x,y,a,r)=>add(add(p,x,r*cos(a)),y,r*sin(a));
  const ring=(p,d,r,w,c,g,start=0,turn=TAU,tilt=1)=>{
    if(g<=.004||r<=0)return;
    const [x,y]=basis(d);y.multiplyScalar(tilt);
    line(path(52,u=>at(p,x,y,start+turn*u,r)),c,w,g,turn===TAU?0:.15);
  };

  // One draw per physical projectile. Spun sections share an index buffer
  // with the four swept vanes, nozzle, alternating inlaid bands and ogive.
  function casing(){
    const pos=[],col=[],idx=[],norm=[];
    const steel=0xb9cbdb,dark=0x182539,copper=0xdf7827,brass=0xffc05f,pearl=0xffedc3;
    function vertex(x,y,z,c,n){
      pos.push(x,y,z);col.push(...new T.Color(c).toArray());norm.push(...n.toArray());
    }
    const profile=[
      [-.114,.000,dark],[-.114,.021,dark],[-.114,.025,brass],[-.109,.026,brass],[-.105,.024,dark],
      [-.10,.026,copper],[-.096,.026,pearl],[-.093,.024,dark],[-.055,.025,dark],[-.052,.028,steel],
      [-.047,.028,brass],[-.042,.026,dark],[-.039,.027,copper],[-.015,.027,copper],[-.013,.0285,brass],
      [-.008,.0285,brass],[-.006,.027,dark],[.003,.027,dark],[.005,.028,brass],[.014,.028,brass],
      [.016,.0285,pearl],[.034,.028,brass],[.038,.026,dark],[.043,.026,steel],[.046,.027,pearl],
      [.053,.026,brass],[.076,.022,copper],[.102,.012,brass],[.122,.001,pearl]];
    const sides=32;
    for(let j=1;j<profile.length;j++){
      const [z0,r0]=profile[j-1],[z1,r1,c]=profile[j],h=pos.length/3;
      for(let k=0;k<=sides;k++){
        const a=TAU*k/sides,x=cos(a),y=sin(a),nn=V(x*(z1-z0),y*(z1-z0),r0-r1).normalize();
        const color=j===8&&k%4===2?steel:j===13&&k%4===1?brass:c;
        vertex(x*r0,y*r0,z0,color,nn);vertex(x*r1,y*r1,z1,color,nn);
        if(k){let i=h+2*k;idx.push(i-2,i,i-1,i-1,i,i+1)}
      }
    }
    for(let j=0;j<4;j++){
      const a=PI*.25+j*PI*.5,x=cos(a),y=sin(a);
      const shape=[[.024,-.022],[.05,-.079],[.05,-.103],[.024,-.096]];
      for(const side of [-1,1]){
        const b=pos.length/3;
        for(let k=0;k<4;k++){
          const [r,z]=shape[k];
          vertex(x*r-y*side*.0016,y*r+x*side*.0016,z,k===1?brass:k===2?copper:dark,V(-y*side,x*side,0));
        }
        if(side>0)idx.push(b,b+1,b+2,b,b+2,b+3);
        else idx.push(b,b+2,b+1,b,b+3,b+2);
      }
    }
    const g=new T.BufferGeometry();
    for(const [key,arr] of [['position',pos],['color',col],['normal',norm]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
    g.setIndex(idx);return g;
  }
  const shell=casing();
  const rounds=[0,1,2].map(i=>{
    const mat=new T.MeshStandardMaterial({vertexColors:true,metalness:.63,roughness:.275,envMapIntensity:1.56});
    const mesh=new T.Mesh(shell,mat);mesh.name='悬停弹体 '+(i+1);mesh.visible=false;root.add(mesh);return mesh;
  });
  // Collapsing armour flecks use a single instanced draw. They separate
  // briefly at the hot seams and are pulled inward before the core goes dark.
  const flakes=new T.InstancedMesh(new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({metalness:.61,roughness:.25,emissive:0x44117f}),74);
  const scratch=new T.Object3D();
  flakes.frustumCulled=false;flakes.name='内收的金属碎片';root.add(flakes);
  flakes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for(let j=0;j<74;j++)flakes.setColorAt(j,new T.Color([0xd19b47,0xb1c2eb,0xffe3a4,0x945ce0][j%4]));
  function collapse(p,n,t){
    const progress=S(12,33.95,n);
    const weight=S(9,16,n)*(1-S(27,34,n));
    flakes.visible=weight>.001;
    if(!flakes.visible)return;
    for(let j=0;j<74;j++){
      const a=R(j+13)*TAU+t*3.6+progress*1.9,b=R(j+81)*2-1,r=sqrt(1-b*b);
      scratch.position.copy(p).addScaledVector(V(r*sin(a),b,r*cos(a)),(.042+.118*R(j+115))*(1-progress));
      scratch.rotation.set(a+j,t*14+j*1.2,t*8+j*1.15);
      scratch.scale.set(.0015,.006+.011*R(j+46),.002+.003*R(j+2)).multiplyScalar(weight);
      scratch.updateMatrix();flakes.setMatrixAt(j,scratch.matrix);
    }
    flakes.instanceMatrix.needsUpdate=true;
  }
  // Projected radiance on the pavement, independent of the camera and passage
  // of time. It stays with each shell after release.
  const carpet=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{points:{value:launch.map(()=>new T.Vector4())},hue:{value:V()}},
    vertexShader:'varying vec2 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`uniform vec4 points[3];uniform vec3 hue;varying vec2 v;
    void main(){vec3 c=vec3(0.);
      for(int i=0;i<3;i++){vec2 d=v-points[i].xz;float h=points[i].y;
        c+=hue*exp(-dot(d,d)/(.15+h*.49))*points[i].w/(.76+h*h);}
      gl_FragColor=vec4(c,1.);
    }`,transparent:true,depthWrite:false,toneMapped:false,blending:T.AdditiveBlending
  }));
  carpet.rotation.x=-PI/2;carpet.position.set(0,.009,2.5);carpet.scale.set(14,9,1);root.add(carpet);

  // A branching discharge between two physical anchors. The first strand
  // glows continuously while the other two branch, reconnect and disappear.
  function cable(a,b,t,i,power,gain){
    if(gain<.01)return;
    const base=mix(blue,purple,power),edge=mix(ice,lilac,power);
    const d=b.clone().sub(a),len=d.length();if(len<.03)return;
    const [x,y]=basis(d.normalize());
    const arc=(u,j)=>{
      const p=a.clone().lerp(b,u),f=4*u*(1-u),ph=t*7.2+i*4+j*2+u*6;
      const wiggle=sin(17*u-t*11+j*2.7)*.005+sin(u*37+t*32)*.003;
      const jag=power*((R(floor(t*20)*19+u*147.8+i*77+j*11)-.5)*.036+.014*cos(28*u+11*t+j*2));
      return p.addScaledVector(x,f*(.027*cos(ph)+wiggle+jag)).addScaledVector(y,f*(.032*sin(ph)+.055+.019*j+jag*.8));
    };
    const wire=path(27,u=>arc(u,0));
    line(wire,base,.038,gain*.22,.04);line(wire,edge,.0085,gain*.86,.04);
    const u=frac(t*1.64+i*.64);
    dot(arc(u,0),edge,.062,.91*gain);
    line(path(19,u=>arc(u,1)),base,.01,gain*(.28+.32*power));
    if(power>.33){
      const start=.18+.13*sin(7*t+i);
      line(path(13,u=>arc(start+u*.54,0).lerp(arc(start+u*.54,2),sin(u*PI))),lilac,.006,power*gain*.78);
    }
  }
  // Thin shock discs and swept exhaust. All filament points lie behind the
  // projectile in world space; tails cannot reverse when the camera turns.
  function exhaust(p,d,g,t,i,out,distance){
    if(g<.01)return;
    const [x,y]=basis(d),a=add(p,d,-.114),length=min(out?1.29:.8,distance+.034);
    const c=out?purple:ember,hi=out?ice:honey;
    dot(a,c,.386,g*1.04,-1);dot(a,hot,.158,g*1.38,1.05);
    line([a,add(a,d,-length*.26),add(a,d,-length)],c,.094,.86*g,.32);
    line([a,add(a,d,-length*.14),add(a,d,-length*.84)],hi,.038,g*1.45,.19);
    for(let j=0;j<5;j++){
      const q=path(47,u=>{
        const r=(out?.036:.019)*(.43+1.32*u)*(1+.16*sin(t*56+j+u*17));
        return at(add(a,d,-u*length*(1-.059*j)),x,y,j*TAU/5-t*37+(out?24:9)*u,r);
      });
      line(q,j%2?hi:c,.014,g*.65,.29);
    }
    for(let j=0;j<39;j++){
      const u=frac(R(j+14*i)+t*2.96),r=(.02+.057*u)*R(j+56);
      const q=at(add(a,d,-length*u),x,y,TAU*R(j*1.7),r);
      dot(q,j%3?c:hi,.011+.021*R(j*7.8),g*(1-u)*.84);
    }
  }
  function lock(p,d,scale,t,i,g,charged,pulse,crush){
    if(g<=.002)return;
    const flux=mix(blue,purple,charged),core=mix(ice,lilac,charged);
    const radius=(.098-.023*charged+.005*cos(t*7+i*4)+.021*pulse)*scale;
    const [x,y]=basis(d);
    dot(p,flux,radius*3.93,g*(.81+.5*pulse),-1);
    for(let j=-1;j<=1;j++){
      const a=t*2.46+i*1.15+j*1.11;
      const axis=d.clone().addScaledVector(y,j*.86*cos(a)).addScaledVector(x,j*1.6*sin(a)).normalize();
      const anchor=add(p,d,-j*.016*scale),r=radius*(1+j*.139);
      ring(anchor,axis,r,.022*scale,flux,.19*g);
      ring(anchor,axis,r,.0067*scale,core,g*(j===0?.65:.45));
      ring(anchor,axis,r,.012*scale,core,g*.94,a*3,2.6);
      const [u,v]=basis(axis);
      dot(at(anchor,u,v,a*3+2.3,r),core,.049*scale,g*.95,.47);
    }
    const glow=sin(t*11+i)*.14+.82;
    for(let j=0;j<49;j++){
      const a=TAU*R(j*3.1+i)+t*(2+2*R(j)),r=radius*(.76+.69*R(j+932));
      const q=at(add(p,d,(R(j+43)-.5)*radius*1.49),x,y,a,r);
      dot(q,j%3?flux:core,scale*(.012+.015*R(j+172)),g*glow*(.54+.36*cos(a*3+j)));
    }
    if(charged>.18){
      for(let j=0;j<5;j++){
        const a=TAU*j/5+t*2;
        const q=path(18,(u,k)=>{
          const r=scale*(.025+.008*sin(PI*u)+.015*R(342*j+k+floor(t*17)));
          return at(add(p,d,(u-.5)*scale*.199),x,y,a+.51*sin(8*u+j)+.44*R(10*j+k),r);
        });
        line(q,j%2?purple:lilac,.008*scale,g*charged*.97);
      }
    }
    if(crush)ring(p,d,radius*1.54,.019,purple,g*charged*.65,t*9,4.3);
  }
  function contact(p,d,age,t,i){
    if(age< -5||age>17)return;
    const u=S(-5,0,age),v=sat(age/17),g=u*(1-v);
    const q=add(p,d,.11),[x,y]=basis(d);
    const pulse=B(age,2.36);
    dot(q,ice,.5,pulse*1.42,-1);dot(q,hot,.206,1.36*pulse,1.2);
    ring(q,d,.039+.06*u+.23*v,.023,blue,g*1.03);
    ring(q,d,.036+.058*u+.22*v,.012,ice,g*1.26);
    for(let j=0;j<38;j++){
      const a=R(j+398*i)*TAU,r=(.013+.35*v)*(.41+.76*R(7.2*j));
      const r0=r*(.64+.3*R(j*.19)+.08*v);
      const pt=at(add(q,d,-.19*v*R(j+56)),x,y,a,r);
      line([pt,at(q,x,y,a,r0)],j%3?ice:honey,.004,g*.7,0);
      dot(pt,j%3?blue:hot,.029,g*.93);
    }
  }
  function implosion(p,n,t){
    if(n<5||n>=54)return;
    const a=S(5,28,n),v=S(24,34,n),after=S(34,54,n),f=B(n-34,1.53);
    const r=.23*(1-v)+.033;
    if(n<34){
      for(let j=0;j<6;j++){
        const phi=t*(4+j*.21)+j*2.2;
        const axis=V(.73*cos(phi),.9*sin(phi),.45).normalize();
        ring(p,axis,r*(.44+.09*j),.011,j%3?purple:lilac,a*.76,phi*2,3.94);
      }
    }
    dot(p,purple,.48*a,.89*(1-after)+f,-1);
    dot(p,lilac,.235*a*(1-.32*v),1.26*(1-after)+f,.84);
    dot(p,hot,.47,1.63*f,1.25);
    const fresh=sat((n-34)/20);
    for(let j=0;j<200;j++){
      const k=R(7*j+22),angle=R(j*1.781)*TAU+t*(1.1+2.73*k),h=R(j+8.86)*2-1;
      const d=V(sqrt(1-h*h)*cos(angle),h,sqrt(1-h*h)*sin(angle));
      if(n<34){
        const u=sat((n-9-k*9)/(25-k*9)),rr=(.11+.16*R(j+544))*(1-u*u);
        const q=add(p,d,rr);
        const g=a*(.58+.37*cos(j+t*25));
        dot(q,j%4?purple:hot,.012+.02*k,g);
        if(j%4===0)line([q,add(q,d,.032+.023*k)],lilac,.0048,g*.64,0);
      }else{
        const q=add(p,d,(.035+.153*k)*(1-(1-fresh)**3));
        q.y+=fresh*(.123*k-.02);q.x+=fresh*fresh*.06;
        dot(q,j%4?purple:lilac,.013+.024*k,(1-after)*(.67+.33*sin(j+t*43)));
      }
    }
  }
  // Direction and both escape edges stay anchored between F24 and F96.
  function guides(s){
    const f=s.n,t=s.time,level=(.67+.14*cos(t*9))*S(22,26,f)*(1-S(95,96,f));
    if(level<.001)return;
    for(let i=0;i<3;i++){
      const a=stop(i,s.y),d=launch[i],x=basis(d)[0],p=add(a,d,.136),end=add(p,d,2.85);
      line([p,p.clone().lerp(end,.44),end],violet,.013,.42*level);
      for(let j=0;j<11;j++){
        const v=frac(j/11+t*.33),q=add(p,d,v*2.69);
        const b=.4+.5*sin(v*PI);
        line([q,add(q,d,.073)],j%3?lilac:ice,.006,b*level,0);
      }
      for(let j=0;j<2;j++){
        const q=add(p,d,.48+j*.85),tail=add(q,d,-.091);
        line([add(tail,x,-.042),q,add(tail,x,.042)],lilac,.016,level*.81);
      }
    }
    for(const k of [1,-1]){
      const d=aim((-15+30*k)*PI/180),start=V(k*.514,.014,.616),end=add(start,d,3.24);
      line([start,end],purple,.078,level*.33,0);line([start,end],ice,.022,level*.83,0);
      for(const h of [.23+s.y,1.11+s.y]){
        const a=start.clone().setY(h),b=end.clone().setY(h);
        line([a,b],blue,.009,level*.32,0);
        line([add(b,d,-.206),b,add(b,Y,h<s.y+.4?.115:-.115)],ice,.015,level*.84,.16);
      }
    }
  }
  function release(p,d,n,t,i){
    const age=n-96;
    if(age<0||age>=32)return;
    const f=B(age-1,3.1),[x,y]=basis(d);
    dot(p,lilac,.54,1.59*f,-1);dot(p,hot,.328,1.63*f,1);
    for(let j=0;j<3;j++){
      const u=(age-j*1.28)/(19+j*2);
      if(u<0||u>1)continue;
      const r=.036+.309*(1-(1-u)**3),q=add(p,d,.14*j+.33*u);
      ring(q,d,r,.026,j===0?ice:purple,(1-u)*1.03);
      ring(q,d,r-.014,.012,lilac,(1-u)*.65,t*4,PI*1.45);
    }
    for(let j=0;j<65;j++){
      const u=sat(age/(12+20*R(j+1))),angle=R(j+243*i)*TAU;
      const q=at(add(p,d,(.36+R(j*.79)*.93)*u),x,y,angle,(.086+.27*R(j+43))*sqrt(u));
      dot(q,j%3?lilac:ice,.016+.024*R(j+98),1-u);
      if(j%2===0)line([q,add(q,d,-.039-.054*R(j*16))],violet,.009,(1-u)*.85,0);
    }
  }
  function update(s){
    const k=s.code,n=s.n,t=s.time,crush=k===19,reflect=k===20;
    const cut=(reflect&&s.side&&n>=96)||(k===17&&n>=12),fired=reflect&&n>=96&&!s.side;
    for(const o of rounds)o.visible=false;
    flakes.visible=false;
    root.visible=!!(s.count&&!cut&&((k===17&&s.count===3)||k===18||(crush&&n<54)||(reflect&&n<132)));
    if(!root.visible)return;
    begin(s.camera?.userData?.pxH||1080);
    const compression=crush?S(1,29,n):0,charge=crush?S(2,22,n):reflect?S(14,74,n):0;
    const core=s.hand.clone().add(V(.039,.008,.151));
    const mat=carpet.material.uniforms;
    mat.hue.value.fromArray(mix(blue,purple,charge));
    for(const v of mat.points.value)v.set(0,0,0,0);
    if(reflect)guides(s);
    if(crush){implosion(core,n,t);collapse(core,n,t)}
    if(!crush||n<34)for(let i=0;i<s.count;i++){
      const age=k===18?n-arrival[i]:90-arrival[i],d0=inbound[i],target=stop(i,s.y),d1=launch[i];
      if(age< -18)continue;
      const hold=S(-3,1,age),shock=B(age,2.8);
      const flight=fired?n-96:0,dist=flight*(.113+flight*.0014);
      const approach=age>=0?0:age< -4?(-age-2)*.201:age*age*.201/8;
      const p=add(add(target,d0,-approach),d1,dist);
      const pack=crush?S(0,26,n):0;
      const scale=crush?(1-.77*compression)*(1-S(28,34,n)):reflect?1-S(121,132,n):1;
      if(crush){
        p.lerp(core,pack);
        p.y+=sin(pack*PI)*.108;
        p.z+=sin(pack*PI)*.076;
      }
      const turn=reflect?S(0,24,n):0;
      const q=new T.Quaternion().setFromUnitVectors(Z,d0);
      q.slerp(new T.Quaternion().setFromUnitVectors(Z,d1),turn);
      const d=Z.clone().applyQuaternion(q),m=rounds[i];
      m.visible=scale>.001;m.position.copy(p);m.quaternion.copy(q);
      m.rotateZ(t*.86+i*1.1+pack*3.1+flight*.24);
      m.scale.set(scale,scale,scale*(1-.66*compression));
      m.material.emissive.setHex(charge>.15?0x9c36ff:0xff7418);
      m.material.emissiveIntensity=.09+shock*.41+charge*(crush?.93:1.4)*(.88+.12*cos(t*19+i))+.65*B(flight-2,2)*(fired?1:0);
      const nozzle=add(p,d,-.114*scale);
      dot(nozzle,charge>.33?lilac:honey,.086*scale,.86,1.1);
      dot(nozzle,charge>.33?purple:ember,.24*scale,.95,-1);
      if(k===18){
        contact(p,d,age,t,i);
        exhaust(p,d,1-S(-3,4,age),t,i,false,1);
      }
      if(fired){
        release(target,d1,n,t,i);
        exhaust(p,d1,scale,t,i,true,dist+.09);
      }else{
        const gain=hold*(crush?1-S(22,33,n):1);
        const a=s.rocks[1].clone().lerp(s.rocks[0],charge);
        cable(a,p,t,i,charge,gain*(.79+.31*charge));
        lock(p,d,scale,t,i,gain,charge,shock,crush);
      }
      mat.points.value[i].set(p.x,p.y,p.z,(.046+.15*shock+.045*charge+(fired?.11:0))*scale);
    }
    if(reflect&&!fired&&charge>.03){
      const amp=(.32+.15*cos(t*21))*charge;
      for(let i=0;i<3;i++){
        const a=stop(i,s.y),b=stop((i+1)%3,s.y);
        line(path(21,(u,j)=>a.clone().lerp(b,u).addScaledVector(Z,sin(PI*u)*(.019+.06*R(i*109+j+floor(t*23))))),violet,.012,amp);
      }
    }
    if(fired&&flightWindow(n)){
      const x=(n-96)/15;
      for(let j=0;j<4;j++){
        const a=path(46,u=>{
          const angle=(u-.5)*1.98+.29*x,r=.792+j*.027+x*.375;
          return V(.026+r*sin(angle),s.y+.73-.207*sin(angle)+j*.013,r*cos(angle));
        });
        line(a,j%2?ice:purple,.035,(1-x)*.78,.37);
      }
    }
    finish();
  }
  function flightWindow(n){return n>=96&&n<111}
  return {update,root};
};


 const conductor=makeMotionConductor(T,root);
 const fold=new T.Group(),guard=new T.Group();
 fold.visible=guard.visible=false;
 root.add(fold,guard);
 let gateway,debris,shield,rounds,fracture;
 const local=name=>root.worldToLocal(root.getObjectByName(name).getWorldPosition(new T.Vector3()));
 const smooth=(a,b,t)=>T.MathUtils.smoothstep(t,a,b);
 function clear(){
   fold.visible=guard.visible=false;
   gateway?.clear();
   conductor(0,0);
 }
 function update(phase,move,gem,action,camera){
   const clip=action.getClip(),time=action.time;
   const ambient=!move&&phase<3&&!gem;
   conductor(time,ambient?.48:0,{edge:time*1.19,beat:.29+.14*Math.sin(time*6),shock:0});
   const back=clip.name.startsWith('F13_Fold_In');
   fold.visible=(!move&&gem?.id===0)||(!move&&back&&time<clip.duration);
   if(fold.visible){
     gateway??=window.makeGateway(T,fold,body);
     debris??=window.makeDebris(T,fold);
     const n=back?time/clip.duration*90:(1-gem.left/gem.duration)*90;
     const ramp=(a,b,c,d)=>smooth(a,b,n)*(1-smooth(c,d,n));
     const open=back?ramp(2,15,47,61):ramp(36,55,80,90);
     const amount=back?ramp(0,6,49,63):ramp(21,34,82,91);
     const gate={age:n,x:0,y:.70,z:.06,incoming:back,open,amount};
     const s={camera,n,f:n,back,activeX:0,y:0,code:back?13:12,linked:true,time,
       gates:[gate],marker:0,visibility:back?smooth(14,48,n):1-smooth(54,82,n),
       hand:local('HandL'),finger:local('Index3L')};
     gateway.update(s);debris.update(s);
   }else gateway?.clear();
   guard.visible=!!move&&(move.guard==='riposte'||move.guard==='ward'||move.breakAt!=null);
   if(!guard.visible)return;
   shield??=window.makeShield(T,guard);
   rounds??=window.makeRounds(T,guard);
   fracture??=window.makeFracture(T,guard);
   const breaking=move.breakAt!=null,age=move.frame-(move.lastBlock??-500);
   const n=breaking?12+move.frame-move.breakAt:move.frame-move.raised;
   const code=breaking?17:move.charges?18:14;
   const s={camera,code,n:code===14?n+32:n,time,y:0,breaking,side:move.breakSide==='L'?-1:1,
     shield:breaking?1-smooth(12,17,n):smooth(-2,16,n),count:move.charges,hit:.09*(1-smooth(0,11,age)),
     toHit:age,hand:local('HandL'),rocks:[titanRead(body,670879,new T.Vector3()),titanRead(body,691502,new T.Vector3())]};
   shield.update(s);rounds.update(s);fracture.update(s);
 }
 function* prepareFold(){
   gateway??=window.makeGateway(T,fold,body);
   yield {root:fold};
   debris??=window.makeDebris(T,fold);
   yield {root:fold};
 }
 function* prepareGuard(){
   shield??=window.makeShield(T,guard);
   yield {root:guard};
   rounds??=window.makeRounds(T,guard);
   yield {root:guard};
   fracture??=window.makeFracture(T,guard);
   yield {root:guard};
 }
 return {update,clear,seam,prepareFold,prepareGuard};
}
