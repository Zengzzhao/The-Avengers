// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function createTitanStones(THREE,world,camera,rig){
const window={};

// Shared world-space strip and star batches. Every sample is a pure function of the pose clock.
window.makeStreams=titanStreams;
// No frame-history dependence. Facets are sampled after both skinning and corrective morphs.
window.makeSix=function(T,scene,skin){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{PI,sin,cos,max,min,pow,exp}=Math,tau=PI*2;
 const frac=x=>x-Math.floor(x),hash=x=>frac(sin((x+.36)*15.193)*29468.42),sat=x=>max(0,min(1,x));
 const soft=(a,b,f)=>{const k=sat((f-a)/(b-a));return k*k*(3-2*k)};
 const seq=(n,path)=>Array.from({length:n+1},(_,j)=>path(j/n));
 const radius=(p,x,y,a,r)=>p.clone().addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a));
 const colors=[[.57,.125,1],[.052,.46,1],[1,.062,.096],[1,.74,.112],[.052,1,.56],[1,.32,.046]],warm=[1,.82,.52],ice=[.65,.84,1];
 const {begin,finish,line,dot}=makeStreams(T,scene);
 const bits=Array.from({length:1200},(_,i)=>[hash(i),hash(i+2000),hash(i+4000),hash(i+6000),hash(i+8000),hash(i+10000)]);
 const {pulse,clock,load,kick}=rig.six;
 function conduit(s,id,weight,multi){
  const {t,elbow,palm,rocks,norm,hand,hub,field,take,shock}=s,co=colors[id],origin=rocks[id];
  const normal=norm[id],front=hand.clone().sub(elbow).normalize();
  const side=front.clone().cross(normal).normalize(),up=side.clone().cross(front).normalize();
  const roll=(p,a,r)=>radius(p,up,side,a,r);
  const view=s.camera.position.clone().sub(origin).normalize();
  const visible=soft(-.15,.55,normal.dot(view)),anchor=origin.clone().addScaledVector(normal,.0019);
  const strength=weight*(.93+.07*sin(t*13+id));
  dot(anchor,co,.20,.84*strength*visible,-1);
  dot(anchor,co,.114,1.32*strength*visible,1.85);
  dot(anchor,co,.043,.71*strength*visible,.3);
  // The lower two sockets sit on the cuff already. Their flow wraps back to the glove.
  for(let j=0;j<(multi?1:3);j++){
   const angle=(j-1)*1.21+.47*sin(3*t+id+j);
   const via=roll(palm,angle*.8,.086),start=origin.clone().addScaledVector(normal,.015);
   const spine=new T.CatmullRomCurve3([origin,start,via,roll(palm.clone().lerp(elbow,.52),angle,.092),roll(elbow,angle+.5,.077)]);
   const w=frac(.98*t+j*.33+id*.321);
   const path=u=>{
    const q=spine.getPoint(u);
    return q.addScaledVector(side,.0055*sin(PI*u)*(sin(u*46+5*t+j)+.45*cos(u*123-8*t+j)));
   };
   const amp=strength*(multi?.35:.59);
   line(seq(52,path),co,.0046,amp);
   const a=max(0,w-.235),b=min(1,w+.005);
   line(seq(22,q=>path(a+(b-a)*q)),co,.006,1.27*amp*sin(PI*w),.3);
   dot(path(w),co,.037,1.64*amp*sin(PI*w),.45);
  }
  if(!field)return;
  // Gather a small, tilted patch of the existing shell into each active socket.
  const theta=multi?(take.ids.indexOf(id)/take.ids.length)*tau-.55:[.56,-.34,.87,1.56,-.72,.22][id];
  const src=(th,r)=>hub.clone().add(V(r*cos(th),r*sin(th),-.21+.12*sin(2*th+.84*t)));
  const exits=(multi?1:3);
  for(let j=0;j<exits;j++){
   const angle=theta+.39*(j-(exits-1)/2)+.19*sin(.94*t+j);
   const angle0=angle+.59+.174*sin(1.42*t+id);
   const r=(.695+.037*sin(t*2+j+id))*(1+.055*(take.i===9));
   const edge=src(angle,r),v=src(angle-.29,r*1.02);
   // Use an outside waypoint, leaving eyes and breastplate unobstructed.
   const m=v.clone().lerp(origin,.52);m.z=origin.z-.049;
   m.x+=.091+.045*cos(angle);m.y+=.035*sin(t+angle);
   const pull=origin.clone().addScaledVector(normal,.053).lerp(m,.16);
   const path=new T.CatmullRomCurve3([src(angle0,r),edge,v,m,pull,origin]);
   const fly=q=>{
    const w=path.getPoint(q),wave=sin(PI*q);
    w.y+=.018*wave*sin(12*q+t*4.6+j);w.x+=.022*wave*sin(9*q-t*3.9+id);
    return w;
   };
   const a=frac(.65*t+.41*j+.23*id);
   const amp=weight*(multi?.82:.64);
   line(seq(68,fly),co,.017,amp*.71,.27);
   line(seq(48,q=>fly(max(0,a-.36)+q*min(.36,a))),co,.007,amp*2.35*sin(PI*a),.28);
   for(let k=0;k<(multi?86:78);k++){
    const [x,y,z,h,l]=bits[id*97+53*j+k],q=frac(x+t*(.43+.48*y)+shock*.06),w=pow(sin(PI*q),.62);
    const p=fly(q).addScaledVector(V(sin(h*tau+t*4),cos(h*tau+t*4),2*z-1),w*l*l*.044);
    dot(p,h>.87?warm:co,.008+.026*y*y,amp*w*(.9+1.64*z),h>.95?.65:.01);
   }
  }
 }
 function thunder(s){
  const {hand,elbow,t,f,energy}=s,co=colors[0],charge=soft(0,74,f)*(1-soft(125,159,f)),burst=soft(123,155,f);
  const axis=hand.clone().sub(elbow).normalize(),x=V(0,1,0).cross(axis).normalize(),y=axis.clone().cross(x).normalize();
  const R=(p,a,r)=>radius(p,x,y,a,r);
  for(let j=0;j<8;j++){
   const q=frac(t*1.83+.387*j),arc=sin(PI*q),angle=j*2.397+t*1.92;
   const a=R(elbow,angle,.095),b=R(hand,angle+1,.103);
   const pts=seq(37,u=>{
    const p=a.clone().lerp(b,u),k=u*37;
    p.addScaledVector(axis,.015*sin(k*1.85+j+t*15));
    return R(p,angle+u*1.68,.014*(sin(k*4.02+17*t)+cos(k*1.5+j-t*11))+.069*sin(PI*u)*arc);
   });
   line(pts,co,.017,arc*energy*.54);
   line(pts,co,.0048,arc*energy*1.45);
   line(pts,[.83,.54,1],.0027,arc*energy*.87);
   const origin=pts[11+j];
   line(seq(15,u=>R(origin.clone().addScaledVector(axis,.086*u),angle+u,.024*sin(u*59+j+12*t)*u+.061*u)),co,.003,arc*energy*1.53);
  }
  const r=.103+.119*(1-charge)+.31*burst;
  for(let j=0;j<5;j++){
   const a=1.256*j+1.62*t;
   const ring=seq(45,u=>R(hand.clone().addScaledVector(axis,.016+.017*cos(8*u+t+j)),a+1.33*u,r+.007*sin(u*128+j+9*t)+.013*cos(u*23+13*t)));
   line(ring,co,.015,energy*1.02);
   line(ring,[.795,.46,1],.003,energy*1.42);
  }
  dot(hand,co,.64,.92*energy+.56*s.attack,-1);
  for(const [k,[a,b,c,h,j]] of bits.slice(0,205).entries()){
   const q=frac(a+t*(.58+b*.53)),z=sin(PI*q);
   let p=R(hand.clone().addScaledVector(axis,(b-.65)*.24),h*tau+q*2.24,r*(1+.27*j)+(1-q)*.09);
   dot(p,k%7?co:ice,.009+c*.02,energy*z*(1+j),.21);
  }
 }
 function timepiece(s){
  const {t,energy,hand}=s;
  const green=colors[4],mint=[.47,1,.815];
  // Two gimbals turn against the outer minute scale. Do not billboard the clock.
  for(let j=0;j<3;j++){
   const turn= [.24+.17*sin(t*1.9),1.21+.37*cos(2.7*t),-.64+.25*cos(2*t)][j];
   const angle=[-.21,.7,-.54][j];
   const m=new T.Quaternion().setFromEuler(new T.Euler(angle,turn,.43*sin(t+j),'YXZ'));
   const x=V(1,0,0).applyQuaternion(m),y=V(0,1,0).applyQuaternion(m);
   const radius0=[.221,.19,.152][j]*(.59+.41*energy);
   const p=(a,r=1)=>radius(hand,x,y,a,r*radius0);
   const a0=[1.12,-.77,1.79][j]*t;
   for(const [z,w] of [[1,.005],[.96,.002]]){
    line(seq(124,q=>p(tau*q,z)),green,w,energy*(j?.82:1.12),0);
   }
   const n=[60,12,24][j];
   for(let k=0;k<n;k++){
    const a=a0+k*tau/n,major=k%(j?3:5)===0;
    line([p(a,.902-(major?.084:0)),p(a,.966)],major?mint:green,major?.0057:.0032,(major?1.6:.87)*energy,0);
    if(major){
     line([p(a,1.016),p(a+.032,1.067),p(a,1.116),p(a-.032,1.067),p(a,1.016)],green,.0037,energy,0);
     dot(p(a,1.061),green,.028,energy*.85,.26);
    }
   }
   for(let k=0;k<3;k++){
    const top=a0+tau*k/3+t*1.29;
    line(seq(32,u=>p(top-.91*(1-u),1.02)),green,.013,energy*1.27,.35);
    dot(p(top,1.02),mint,.068,energy*1.16,.84);
   }
   for(let k=0;k<51;k++){
    const [u,v,w,r]=bits[j*140+k];
    const angle=a0+u*tau+1.7*t*r,pt=p(angle,1.03+.47*w);
    dot(pt,green,.008+.016*v,energy*(.52+.45*cos(u*53+t*7)),.21);
   }
  }
 }
 function corona(s){
  const {gems,hand,t,take,field,hub}=s;
  const active=gems.filter(n=>n>.001).length;
  if(active<2||take.i===10)return;
  const focus=hand.clone().lerp(s.elbow,.135);
  for(let id=0;id<6;id++)if(gems[id]>.001){
   const a=t*2+id*2.45,r=.147+.021*(id%3),axis=V(cos(a),.41*sin(t+id),sin(a)).normalize();
   const x=V(0,1,0).cross(axis).normalize(),y=axis.clone().cross(x).normalize();
   const arc=u=>radius(focus,x,y,(id*.93+t*2+u*3.94),r);
   line(seq(64,arc),colors[id],.0065,gems[id]*1.06,.29);
   line(seq(64,arc),colors[id],.024,gems[id]*.31,.29);
   dot(arc(.83),colors[id],.044,gems[id]*1.3,.65);
   if(field&&active>=3){
    const a0=t*.64+id*tau/active;
    const ring=q=>hub.clone().add(V(cos(a0+q*1.13)*.81,sin(a0+q*1.13)*.81,-.06+.255*cos(a0+q*1.13+t)));
    line(seq(49,ring),colors[id],.018,.92*gems[id],.41);
    line(seq(49,ring),colors[id],.05,.27*gems[id],.45);
    for(let j=0;j<47;j++){
      let [l,n,h]=bits[id*63+j],k=frac(l+.32*t);
      dot(ring(k).add(V((n-.5)*.052,(h-.5)*.051,0)),colors[id],.009+n*.017,gems[id]*sin(PI*k),.4);
    }
   }
  }
 }
 function fracture(s){
  const {f,hub,hand,field,elbow,shock}=s;
  const fade=soft(6,16,f)*(1-soft(18,57,f)),rec=soft(244,278,f)*(1-soft(279,299,f));
  if(shock>.002){
   for(let j=0;j<13;j++){
    const start=hand.clone().lerp(elbow,hash(j));
    const direction=V(hash(j+6)-.5,hash(j+3)-.5,hash(j+8)-.5);
    line(seq(31,q=>start.clone().addScaledVector(direction,.59*q).add(V(.014*sin(q*98+j),.014*sin(q*147+f),0))),colors[j%6],.006,shock*1.84);
   }
  }
  if(!field||fade+rec<.001)return;
  for(let j=0;j<518;j++){
   const [x,y,z,r,h,d]=bits[j],angle=x*tau;
   const unit=V(cos(angle),sin(angle),1.3*(z-.5)).normalize();
   const p=hub.clone().addScaledVector(unit,rec>0?.72+(1-soft(246,295,f))*(.32+y):.58+y*.18+max(0,f-9)*(.006+.021*h));
   if(rec===0)p.y-=.00028*(f-9)**2;
   const tint=rec?ice:colors[j%6];
   dot(p,tint,.009+.027*r,(fade+rec)*(.52+1.25*d),.65);
   if(j%3===0)line([p,p.clone().addScaledVector(unit,.014+.071*r)],tint,.004,fade+rec,0);
  }
 }
 return {update(s){
  begin(s.camera.userData.pxH||900);
  pulse.value.copy(s.tint);load.value=s.link;clock.value=s.t;kick.value=s.shock;
  if(s.linked){
   const multi=s.gems.filter(n=>n>.002).length>1;
   s.gems.forEach((energy,id)=>{if(energy>.002)conduit(s,id,energy,multi)});
   if(s.index===0&&s.energy>.002)thunder(s);
   if(s.index===4&&s.energy>.002)timepiece(s);
   if(multi)corona(s);
   if(s.take.i===10)fracture(s);
  }
  finish();
 }};
};



// Two local fields for the phase-III glove. Coordinates and radii are in rig
// metres. All motion is a function of clip time, including crystal tumbling.
window.makeRefraction = function makeRefraction(T, scene) {
  'use strict';
  const V=(x,y,z)=>new T.Vector3(x,y,z), {sin,cos,PI,pow}=Math, tau=2*PI;
  const clamp=x=>Math.min(1,Math.max(0,x)), fract=x=>x-Math.floor(x);
  const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
  const root=new T.Group(), blue=new T.Group(), red=new T.Group();
  root.name='III | 空间裂隙 · 现实潮汐';
  root.add(blue,red); scene.add(root); root.visible=false;
  let seed=135791;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const map=new T.DataTexture(titanNoiseBytes(65536,rand),256,256,T.RedFormat);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.minFilter=map.magFilter=T.LinearFilter; map.needsUpdate=true;
  const uni={seconds:{value:0},weight:{value:0},grain:{value:map},fracture:{value:0}};
  const common=`
    uniform float seconds,weight,fracture;
    uniform sampler2D grain;
    float n2(vec2 p){ return texture2D(grain,(p+.5)/256.).r; }
    float mist(vec2 p){
      mat2 M=mat2(1.52,1.233,-1.233,1.52);
      float a=.541*n2(p);p=M*p+26.17;
      a+=.265*n2(p);p=M*p+19.16;
      a+=.123*n2(p);return a+.071*n2(M*p);
    }
    float bell(float a){return exp(-a*a);}
  `;
  // RGB values in these effects are authored in display space. With premultiplied
  // blending, the fissure occludes the backdrop while its glow adds outside.
  function material(v,f){
    return new T.ShaderMaterial({
      uniforms:uni,vertexShader:v,fragmentShader:common+f,
      transparent:true,premultipliedAlpha:true,depthWrite:false,
      side:T.DoubleSide,forceSinglePass:true,toneMapped:false
    });
  }
  function put(group,m,order){
    m.frustumCulled=false; m.renderOrder=order; group.add(m);
    return m;
  }
  // A curved slice with two jagged lips, a parallax star volume and fine
  // folded caustics. Only the narrow interior replaces the scene underneath.
  const tear=material(`
    varying vec2 p;varying vec3 view;
    void main(){
      p=position.xy/.228;
      vec3 q=position;
      q.z=.021*sin(5.*p.y+2.*p.x)-.025*abs(p.x);
      vec4 eye=modelViewMatrix*vec4(q,1.);
      view=(-eye.xyz)*mat3(modelViewMatrix);
      gl_Position=projectionMatrix*eye;
    }`,`
    varying vec2 p;varying vec3 view;
    float stars(vec2 q){
      vec2 id=floor(q);
      vec2 cell=fract(q)-.15-.70*vec2(n2(id+16.),n2(id-35.));
      float s=n2(id+66.);
      float d=length(cell);
      float r=.043+.057*s;
      return smoothstep(.675,1.,s)*(bell(d/r)+.16*bell(4.*d));
    }
    void main(){
      float t=seconds;
      float y=p.y,h=abs(y);
      float seam=.098*y+.047*sin(y*6.+.66*t)+.073*(n2(vec2(5.1*y,4.15+t*.4))-.5)
                +.035*(n2(vec2(18.5*y,17.2-t*.8))-.5);
      float x=p.x-seam;
      float span=pow(max(0.,1.-h*h),1.36);
      float k=sign(x);
      float chip=mist(vec2(y*9.+11.*k,t*.6+22.))-.5;
      float w=span*(.202+.037*sin(7.*y+t*2.1+k*4.)+chip*.124)*(.28+.72*weight);
      float edge=abs(x)-w;
      float d=length(vec2(max(0.,edge),max(0.,h-1.)));
      if(d>.53) discard;
      float lens=1.-smoothstep(.98,1.013,h);
      vec2 q=vec2(edge*11.,11.*y+2.07*t*k);
      float smoke=mist(q+1.4*mist(.69*q-t));
      float curl=mist(q*vec2(4.7,2.)+smoke*3.26+1.86*t);
      float v=edge+.019*(curl-.5)+.011*(n2(vec2(61.*y,t*4.1))-.5);
      float aa=max(.004, .68*fwidth(v));
      float cut=(1.-smoothstep(-aa,aa,v))*lens;
      vec3 rgb=vec3(0.);
      if(cut>.001){
        // Star layers move at different speeds behind the lip. Bent streaks
        // converge to the far side instead of projecting a second portal.
        vec2 uv=vec2(x,y)+normalize(view).xy*.085;
        float rim=exp(-max(0.,-v)*17.);
        vec2 st=uv+vec2(.013*sin(9.*y+t),-.063*y)*rim;
        float cloud=mist(st*vec2(9.,4.)+vec2(0.,-.14*t));
        vec2 skew=vec2(st.x*.77+.42*st.y,st.y-.18*st.x);
        float dust=bell((skew.x-.024*sin(y*6.-.42*t)+.113*(cloud-.5))*8.);
        vec3 gas=vec3(.029,.17,.55)*dust*(.19+1.85*cloud*cloud);
        float star=stars(st*14.-.17*t)+.48*stars(st*29.+vec2(2.,.23*t));
        rgb+=cut*(vec3(.002,.015,.061)+gas+star*vec3(.74,.91,1.));
        float wave=fract(v*17.+1.07*t+.23*smoke+.46*y);
        rgb+=vec3(.036,.24,.85)*bell((wave-.5)*13.)*cut*rim;
      }
      float vein=v-(smoke-.42)*.21;
      float band=bell(vein*52.)*smoothstep(.42,.78,curl);
      float fire=(bell(v*19.)*.49+.39*bell(vein*19.)+.46*band)*lens;
      float edgeLine=bell(v/(.007+aa))*lens;
      float pinch=bell((v-.029-.028*curl)*105.)*smoothstep(.34,.78,smoke)*lens;
      float tip=bell(21.*(h-1.))*bell(33.*x);
      float gain=(.52+.72*smoke+.59*curl);
      rgb+=vec3(.009,.17,.68)*(.46+.79*smoke)*exp(-d*7.)*(1.-smoothstep(.22,.53,d));
      rgb+=vec3(.055,.47,1.)*(fire+.45*pinch)*gain;
      rgb+=vec3(.57,.94,1.)*gain*(edgeLine+.97*tip);
      gl_FragColor=vec4(rgb*weight,cut*weight);
    }`);
  put(blue,new T.Mesh(new T.PlaneGeometry(.434,.61,12,58),tear),8);

  // The liquid is a set of rotating, twisted, translucent strips. A second
  // surface follows those same centre lines to provide soft additive spill.
  const layers=7, steps=116, columns=9;
  const flow=material(`
    varying vec2 st;
    varying vec3 eye;
    varying float ribbon;
    attribute float band;
    void main(){
      vec4 q=modelViewMatrix*vec4(position,1.);
      st=uv;eye=-q.xyz;ribbon=band;gl_Position=projectionMatrix*q;
    }`,`
    varying vec2 st;
    varying vec3 eye;
    varying float ribbon;
    void main(){
      float t=seconds,u=st.x,v=st.y;
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      vec3 ray=normalize(eye);
      float g=1.-abs(dot(ray,n));
      float rim=g*g;
      float z=abs(v);
      vec2 p=vec2(u*9.-t*3.43, v*2.67+ribbon*5.);
      float silk=mist(p);
      float ed=mist(p*vec2(2.9,3.7)+2.63*silk+.46*t);
      float filament=bell(7.9*(v+.51*sin(9.*u-3.72*t+ribbon*2.5)+.42*(silk-.5)));
      float lip=bell((z-.918)*20.);
      float spec=pow(abs(dot(n,normalize(vec3(-.365,.83,.45)+ray))),26.);
      float spec2=pow(abs(dot(n,normalize(vec3(.76,-.53,-.29)+ray))),9.);
      float fade=smoothstep(.002,.125,u)*(1.-smoothstep(.84,1.,u));
      float fractureMask=smoothstep(.15,.89,ed*.8+silk*.2+fracture*.17);
      float alpha=(.65+.25*ed)*fade*smoothstep(fracture-.06,fracture+.09,fractureMask+.09);
      float glint=lip*(.33+silk)+filament*(.46+.64*ed)+spec*.46;
      vec3 col=mix(vec3(.141,.001,.021),vec3(.82,.005,.056),smoothstep(.4,.72,silk+.15*rim));
      col+=vec3(.16,.012,.053)*ed+.72*spec2*vec3(.92,.071,.28);
      col*=mix(.32,.95,smoothstep(.34,.56,ed+.18*silk));
      col+=vec3(1.,.41,.48)*glint+1.25*vec3(1.,.74,.75)*spec;
      col+=vec3(.78,.052,.203)*rim;
      gl_FragColor=vec4(col*alpha*weight,weight*alpha*.98);
    }`);
  const bloom=material(`
    varying vec2 st;
    attribute vec3 direction;
    attribute float beam;
    void main(){
      st=uv;
      vec4 q=modelViewMatrix*vec4(position,1.);
      vec2 axis=(mat3(modelViewMatrix)*direction).xy;
      q.xy+=vec2(-axis.y,axis.x)/max(length(axis),.39)*beam*uv.y;
      gl_Position=projectionMatrix*q;
    }`,`
    varying vec2 st;
    void main(){
      float y=st.y;
      float k=sin(st.x*3.14159)*(.149*bell(y*2.3)+.07*bell(y*6.))*(1.-y*y);
      gl_FragColor=vec4(vec3(.82,.006,.063)*k*weight*(1.-.88*fracture),0.);
    }`);
  function strips(n,m){
    const g=new T.BufferGeometry(),ind=[],count=layers*(steps+1)*n;
    const attribute=(key,k)=>{let a=new T.BufferAttribute(new Float32Array(count*k),k);
      g.setAttribute(key,a);return a;};
    const pos=attribute('position',3),uv=attribute('uv',2);
    const b=attribute(n===2?'beam':'band',1),dir=n===2?attribute('direction',3):null;
    for(let l=0,i=0;l<layers;l++)for(let j=0;j<=steps;j++)for(let k=0;k<n;k++,i++){
      uv.setXY(i,j/steps,2*k/(n-1)-1); b.setX(i,l);
      if(j<steps&&k<n-1)ind.push(i,i+1,i+n,i+n,i+1,i+n+1);
    }
    g.setIndex(ind);put(red,new T.Mesh(g,m),n===2?12:9);
    return {pos,b,dir};
  }
  const body=strips(columns,flow), haze=strips(2,bloom);
  const path=Array.from({length:steps+1},()=>V());
  const tip=V(), up=V(0,1,0), side=V(), face=V(), tangent=V(), tmp=V();
  function orbit(out,t,u,j,e){
    let th=6.79*u+t*1.61+j*2.28;
    let r=(.096+.049*sin(2.83*u+.64)+.018*sin(3.*th-2.2*t+j))*(.55+.45*e);
    let h=.174*(u-.49)+.039*sin(2.*th-2.43*t+j);
    let a=.82*sin(.62*t+j*1.16)+.46,b=.49*cos(j*1.56+.73*t),x=r*cos(th),z=r*sin(th);
    let y=h*cos(a)+z*sin(a);
    out.set(x*cos(b)-y*sin(b),x*sin(b)+y*cos(b),z*cos(a)-h*sin(a));
    // Only the two leading threads gather directly into the real socket.
    if(j===0||j===3)out.lerp(tip,ease((u-.57)/.43));
    return out;
  }
  function bend(t,e){
    let a=0,b=0;
    for(let l=0;l<layers;l++){
      for(let j=0;j<=steps;j++)orbit(path[j],t,j/steps,l,e);
      const size=[.018,.022,.013,.011,.0031,.0037,.0028][l];
      for(let j=0;j<=steps;j++){
        let u=j/steps, m=path[j];
        tangent.subVectors(path[Math.min(j+1,steps)],path[Math.max(0,j-1)]).normalize();
        if(j===0||side.lengthSq()<1e-6)side.crossVectors(tangent,up);
        side.addScaledVector(tangent,-tangent.dot(side)).normalize();
        face.crossVectors(side,tangent).normalize();
        const twist=6*u+t*2.3+l*.49+sin(9.4*u-3*t+l);
        let w=size*pow(Math.max(0,sin(u*PI)),.57)*(.82+.24*sin(u*16.-4*t+l)+.12*sin(36*u+t));
        for(let k=0;k<columns;k++,a++){
          let v=k/(columns-1)*2-1,ang=twist+.32*v+.051*sin(v*8.7+18*u-3*t);
          tmp.copy(m).addScaledVector(side,cos(ang)*w*v).addScaledVector(face,sin(ang)*w*v);
          body.pos.setXYZ(a,tmp.x,tmp.y,tmp.z);
        }
        for(let k=0;k<2;k++,b++){
          haze.pos.setXYZ(b,m.x,m.y,m.z);
          haze.dir.setXYZ(b,tangent.x,tangent.y,tangent.z);
          haze.b.setX(b,w*3.7+.003);
        }
      }
    }
    for(const v of [body.pos,haze.pos,haze.dir,haze.b])v.needsUpdate=true;
  }

  // Both effects use the same faceted spindle mesh. Back-facing crystals
  // render before the fissure and the liquid so that they can pass behind it.
  const crystal=material(`
    varying vec3 eye;varying vec2 st;
    void main(){
      vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);
      st=uv;eye=-q.xyz;
      gl_Position=projectionMatrix*q;
    }`,`
    varying vec3 eye;varying vec2 st;
    uniform float mode;
    void main(){
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      vec3 ray=normalize(eye);
      float edge=1.-abs(dot(ray,n));
      vec3 r=reflect(-ray,n);
      float flash=bell((r.y-.43)*6.)+.61*bell((r.x+.41)*8.);
      vec3 ink=mix(vec3(.052,.54,1.),vec3(.96,.017,.092),mode);
      vec3 gleam=mix(vec3(.46,.95,1.),vec3(1.,.485,.57),mode);
      float cut=bell((st.y-.512)*16.);
      vec3 c=ink*(.36+.61*abs(r.x)+.31*cut)+gleam*(.82*flash+.44*edge);
      gl_FragColor=vec4(c*weight,.69*weight);
    }`);
  uni.mode={value:0};
  const gemGeo=new T.OctahedronGeometry(1,0), count=114;
  const prism=()=>put(root,new T.InstancedMesh(gemGeo,crystal,count),13);
  const front=prism(),rear=prism(); rear.renderOrder=7;
  const rng=Array.from({length:count},()=>Array.from({length:7},rand)), node=new T.Object3D();
  const aim=V();
  function shatter(t,e,liquid,camera){
    front.count=rear.count=0;
    aim.subVectors(camera.position,root.position).normalize().applyQuaternion(root.quaternion.clone().invert());
    for(let j=0;j<(liquid?count:71);j++){
      const [a,b,c,d,f,g,h]=rng[j], p=node.position;
      const u=fract(a+t*(.218+.317*b)),grow=pow(Math.max(0,sin(u*PI)),.67);
      let scale;
      if(liquid){
        orbit(p,t,u,j%layers,e);
        const split=uni.fracture.value;
        const scatter=(.012+.058*d+.127*split*(.25+.75*h))*sin(PI*u);
        p.x+=scatter*cos(f*tau);
        p.z+=scatter*sin(f*tau);
        p.y+=scatter*(g-.5);
        scale=(.0016+.0125*pow(c,4))*(1.+split*.67);
      }else{
        const k=j%2?1:-1;
        const y=.407*(d-.5)+.053*sin(5*u+f*tau);
        p.set((.06+.071*sin(PI*u)*f)*k+.092*y,y,(u-.5)*(.24+.11*c));
        scale=.0016+.0082*pow(g,4);
      }
      node.rotation.set(2.*d*t+f*tau,3.*g*t+d*tau,4.*b*t+h*tau);
      scale*=grow*(.43+.57*e);
      node.scale.set(scale*.65,scale*(1.25+.76*h),scale*.41);node.updateMatrix();
      const cloud=p.dot(aim)>0?front:rear;
      cloud.setMatrixAt(cloud.count++,node.matrix);
    }
    front.instanceMatrix.needsUpdate=rear.instanceMatrix.needsUpdate=true;
  }
  const axis=V(0,1,0), rot=new T.Quaternion();
  return {
    update({index,t,energy,center,gem,hand,camera,take,f}){
      const e=clamp(energy);
      root.visible=(index===1||index===2)&&e>.002;
      if(!root.visible)return;
      root.position.copy(center);root.quaternion.identity();root.scale.setScalar(1);
      uni.weight.value=e;uni.seconds.value=t;uni.mode.value=index-1;
      red.visible=index===2;blue.visible=!red.visible;
      // The phase-III wrist turns at F258. As it rolls over, the same threads
      // break into spinning fragments before the remaining field fades.
      uni.fracture.value=red.visible&&take?.clip==='P3_03_Street'&&Number.isFinite(f)
        ? .58*(1.-ease((f-56)/40))+ease((f-250)/43) : 0;
      if(red.visible){
        tip.subVectors(gem||hand,center);bend(t,e);
      }else{
        const r=.29+.71*Math.sqrt(e);
        root.scale.set(r,r,r);
        root.quaternion.copy(camera.quaternion);
        root.quaternion.multiply(rot.setFromAxisAngle(axis,.29+.21*sin(2.12*t)));
      }
      shatter(t,e,red.visible,camera);
    }
  };
};

// Two focal motifs for the gauntlet. Everything runs on the selected clip clock.
(function(global){
'use strict';
global.makeSpirit = function(T,scene) {
  const {PI,sin,cos,min,max,exp,sqrt,pow}=Math, tau=2*PI;
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), v=V(), to=V(), dir=V();
  const frac=x=>x-Math.floor(x), smooth=(a,b,x)=>{const y=min(1,max(0,(x-a)/(b-a)));return y*y*(3-2*y)};
  const group=new T.Group(); group.name='六石 | 心灵与灵魂';group.visible=false;scene.add(group);
  const U={clockS:{value:0},glowS:{value:0},apertureS:{value:0}};
  const common=`
    uniform float clockS,glowS,apertureS;
    float bellS(float d){return exp(-d*d);}
    float noiseS(float x){return fract(sin(x*62.14)*3498.832);}
    vec4 shineS(vec3 c){
      c*=glowS;
      return vec4(c,min(1.,max(c.r,max(c.g,c.b))));
    }
  `;
  const add=(name,g,vert,frag,z,normal=false)=>{
    const m=new T.ShaderMaterial({transparent:true,uniforms:U,vertexShader:common+vert,fragmentShader:common+frag,
      side:T.DoubleSide,forceSinglePass:true,depthWrite:false,toneMapped:false,
      blending:normal?T.NormalBlending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
      blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor});
    const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=z;o.name=name;group.add(o);return o;
  };
  function attr(g,key,size,count){
    const a=new T.BufferAttribute(new Float32Array(size*count),size).setUsage(T.DynamicDrawUsage);
    g.setAttribute(key,a);return a;
  }
  // A shallow convex lens keeps the iris behind the gold eyelids from oblique views.
  const lens=add('心灵 | 折光虹膜',new T.PlaneGeometry(2,2,68,32),`
    varying vec2 pos;
    void main(){
      float x=position.x;
      float arch=(1.-x*x)*(1.-.18*x*x);
      float y=.062*position.y*arch*apertureS;
      pos=vec2(x*.171,y);
      vec3 p=vec3(pos,.037*arch-.013*position.y*position.y*arch*apertureS);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,`
    varying vec2 pos;
    void main(){
      float t=clockS;
      vec2 p=pos/.058-vec2(.095*sin(2.6*t),.025*sin(1.4*t));
      float r=length(p), a=atan(p.y,p.x), pix=max(.004,fwidth(r)*.62);
      float pR=.265+.026*cos(4.*t);
      float rot=a+.29*t;
      float ray=.2+.47*noiseS(floor(rot*16.))+.33*noiseS(floor(rot*51.));
      float fibers=.46+.31*sin(91.*a+2.*sin(11.*a+2.*r)+sin(t))+.23*cos(43.*a+5.*r-t);
      float refractS=.5+.5*sin(23.*r-6.*t+sin(7.*a-1.6*t));
      float corona=bellS((r-.53)*3.)*ray*(.11+fibers*.67+.12*refractS);
      float flare=bellS((r-.42)*8.)*(.3+.68*ray);
      float inner=bellS((r-pR)/max(.035,pix))*1.25+bellS((r-pR)*9.)*.21;
      float lines=bellS((r-.87)/max(.012,pix))*.72+bellS((r-.933)/max(.009,pix))*.27;
      float spokes=smoothstep(.62,.97,cos(36.*a+2.*t))*bellS((r-.796)*17.);
      float arc=bellS((r-.698)*37.)*smoothstep(-.55,.3,sin(5.*a-t));
      float spec=bellS(length(p-vec2(-.15,.165))/.044)+.28*bellS(length(p-vec2(-.19,.26))/.084);
      vec3 gold=vec3(1.,.677,.133),warm=vec3(1.,.876,.53);
      vec3 c=vec3(.023,.014,.026)+gold*(.033+.044*bellS(r*.55));
      c+=gold*(corona+flare+.085*bellS((r-.66)*2.1))*smoothstep(pR-.01,pR+.04,r);
      c+=warm*(inner+spec+lines*.93+spokes*.38+arc*.44);
      float a1=(.92-.67*smoothstep(.78,2.45,r))*glowS;
      gl_FragColor=vec4(c,a1);
    }`,14,true);

  // The apparition has a continuous torso, canted head, floating arms, knees and feet.
  // Axial and radial coordinates drive both the contour shader and shedding particles.
  const R=20, limbs=[10,9,9,9,9,9],rows=[],gi=new T.BufferGeometry(),indices=[];
  let total=0;
  for(const n of limbs){
    rows.push(total);
    for(let k=0;k<n-1;k++)for(let j=0;j<R;j++){
      const a=total+k*R+j,b=total+k*R+(j+1)%R;indices.push(a,a+R,b,b,a+R,b+R);
    }
    total+=n*R;
  }
  gi.setIndex(indices);
  const bodyPos=attr(gi,'position',3,total),around=attr(gi,'around',3,total),cover=attr(gi,'cover',1,total);
  limbs.forEach((count,part)=>{
    for(let j=0;j<count;j++){
      const fade=part<2?1:smooth(.0,part>3?2.0:1.8,j);
      for(let k=0;k<R;k++)cover.setX(rows[part]+R*j+k,fade);
    }
  });
  const soul=add('灵魂 | 离体',gi,`
    attribute vec3 around;
    attribute float cover;
    varying float fadeS;
    varying vec3 coord, surface;
    void main(){
      coord=position;
      fadeS=cover;
      surface=normalMatrix*around;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    varying vec3 coord,surface;
    varying float fadeS;
    void main(){
      float rim=pow(1.-clamp(abs(normalize(surface).z),0.,1.),2.);
      float y=coord.y,t=clockS;
      float flow=sin(y*156.+coord.x*327.+2.6*sin(92.*y-t*5.)+2.7*t+sin(coord.z*133.-t));
      float fade=smoothstep(-.162,-.018,y);
      float fiber=bellS(flow*6.);
      float lit=.037+.29*rim+.078*fiber+.067*flow*flow;
      vec3 c=vec3(1.,.335,.036)*lit+vec3(1.,.71,.28)*(.37*rim+.043*flow*flow);
      gl_FragColor=shineS(c*mix(.22,1.,fade)*fadeS);
    }`,14);
  const axis=V(),side=V(),back=V();
  function flesh(i,path){
    const offset=rows[i];
    for(let j=0;j<path.length;j++){
      const [x,y,z,w,d]=path[j],p=path[max(j-1,0)],q=path[min(j+1,path.length-1)];
      axis.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize();
      side.set(-axis.y,axis.x,0).normalize();back.crossVectors(axis,side);
      for(let k=0;k<R;k++){
        const n=offset+R*j+k,a=tau*k/R;
        v.copy(side).multiplyScalar(cos(a)).addScaledVector(back,sin(a));
        around.setXYZ(n,v.x,v.y,v.z);
        v.copy(side).multiplyScalar(w*cos(a)).addScaledVector(back,d*sin(a));
        bodyPos.setXYZ(n,(x+v.x)*.001,(y+v.y)*.001,(z+v.z)*.001);
      }
    }
  }
  function pose(t){
    const a=sin(3*t)*3,b=cos(2.7*t)*4;
    flesh(0,[[4,114,1,10,10],[2,99,1,12,11],[0,95,1,34,14],[0,82,2,39,22],
      [1,63,0,31,19],[2,46,-1,24,17],[0,33,-3,23,16],[-2,15,-3,28,19],[-3,5,-4,24,16],[-2,-1,-3,7,8]]);
    flesh(1,[[10+a,148,5,2,4],[10+a,146,4,9,12],[9+a,141,4,15,18],[8+a,129,4,18,19],
      [8+a,122,5,17,19],[8+a,116,8,15,18],[8+a,111,11,12,15],[7+a,106,13,8,10],[6+a,105,14,2,4]]);
    for(let j=0;j<2;j++){
      const s=2*j-1,d=sin(2.1*t+j)*5;
      flesh(2+j,[[30*s,94,2,3,5],[36*s,89,0,11,12],[43*s,79,2,12,13],[51*s,60,2+s*8,9,11],
        [62*s,44+d,5+s*9,8,9],[69*s,35+d,12+s*10,8,8],[82*s,21+d,24+s*10,5,5],
        [89*s,14+d,29+s*11,6,6],[99*s,6+d,34+s*13,1,2]]);
      flesh(4+j,[[14*s,19,-3,10,10],[14*s,6,-2,15,17],[19*s,-19,4,14,14],[19*s,-44+s*6,8+s*14,10,12],
        [19*s,-58+s*5,10+s*18,9,10],[25*s+b,-76+s*6,-1+s*20,10,10],[28*s+b,-112+s*4,-23+s*23,6,7],
        [28*s+b,-121+s*4,-26+s*23,7,8],[31*s+b,-139+s*4,-14+s*22,4,3]]);
    }
    bodyPos.needsUpdate=around.needsUpdate=true;
  }

  // All trails share one dynamic triangle batch. Ribbons are expanded laterally
  // in view space, so the tethers remain round while orbiting the hand.
  const rg=new T.BufferGeometry(),nmax=10000,edge=attr(rg,'position',3,nmax),velocity=attr(rg,'tangentS',3,nmax),
        ink=attr(rg,'inkS',4,nmax),indexR=new T.BufferAttribute(new Uint16Array(3*nmax),1).setUsage(T.DynamicDrawUsage);
  rg.setIndex(indexR);
  add('宝石 | 流丝',rg,`
    attribute vec3 tangentS;
    attribute vec4 inkS;
    varying vec3 trace;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      vec3 tangentV=mat3(modelViewMatrix)*tangentS;
      vec2 d=tangentV.xy-p.xy*tangentV.z/min(-.001,p.z);
      p.xy+=inkS.x*inkS.y*length(modelViewMatrix[0].xyz)*vec2(-d.y,d.x)/max(length(d),.000001);
      trace=inkS.xzw;
      gl_Position=projectionMatrix*p;
    }`,`
    varying vec3 trace;
    void main(){
      float x=trace.x, dx=max(.105,.54*fwidth(x));
      float peak=bellS(x/dx)*(.105/dx);
      float haze=bellS(2.3*x)+.8*bellS(5.8*x);
      vec3 c=mix(vec3(1.,.218,.022),vec3(1.,.676,.11),trace.z);
      gl_FragColor=shineS((c*(.215*haze+.62*peak)+vec3(1.,.81,.55)*peak*.67)*trace.y);
    }`,16);
  let rn=0,ri=0;
  const scratch=Array.from({length:105},()=>V());
  function curve(n,width,gain,gold,fn,taper=true){
    for(let j=0;j<=n;j++)fn(scratch[j],j/n);
    for(let j=0;j<=n;j++){
      const p=scratch[j],f=taper?min(1,4*sin(PI*j/n)):1;
      v.subVectors(scratch[min(n,j+1)],scratch[max(0,j-1)]);
      if(j<n)for(const step of [0,1,2,2,1,3])indexR.array[ri++]=rn+step;
      for(let m=-1;m<=1;m+=2){
        edge.setXYZ(rn,p.x,p.y,p.z);velocity.setXYZ(rn,v.x,v.y,v.z);
        ink.setXYZW(rn++,m,width*(.49+.51*f),gain*f,gold);
      }
    }
  }
  // Billboards have a fixed angular falloff and a world-space size.
  const pg=new T.BufferGeometry(),np=1680,pp=attr(pg,'position',3,np*4),ps=attr(pg,'specS',3,np*4),
        pc=attr(pg,'uv',2,np*4),pi=[];
  for(let i=0;i<np;i++){
    const j=4*i;pi.push(j,j+1,j+2,j+2,j+1,j+3);
    for(let k=0;k<4;k++)pc.setXY(j+k,(k%2)*2-1,k<2?-1:1);
  }
  pg.setIndex(pi);
  add('宝石 | 余烬',pg,`
    attribute vec3 specS;
    varying vec4 flare;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xy+=uv*specS.x*length(modelViewMatrix[0].xyz);
      flare=vec4(uv,specS.yz);
      gl_Position=projectionMatrix*p;
    }`,`
    varying vec4 flare;
    void main(){
      float d=dot(flare.xy,flare.xy);
      vec3 c=mix(vec3(1.,.196,.018),vec3(1.,.725,.16),flare.w);
      gl_FragColor=shineS(flare.z*(.26*c*exp(-5.8*d)+mix(c,vec3(1.,.94,.76),.28)*exp(-39.*d)));
    }`,17);
  let pn=0,seed=202603;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const seeds=Array.from({length:np},()=>[rand(),rand(),rand(),rand(),rand(),rand()]);
  function spark(p,size,gain,gold){
    for(let j=0;j<4;j++){pp.setXYZ(pn,p.x,p.y,p.z);ps.setXYZ(pn++,size,gain,gold);}
  }
  function eye(t,u,e){
    // The lock frame is the last frame where the two lids are moving.
    const open=U.apertureS.value=smooth(.06,.7,e)*(1-smooth(.522,126/207,u));
    const flash=exp(-((u-186/207)**2)*840);
    lens.visible=open>.01;
    const pulse=.5+.5*cos(t*4);
    for(const sign of [-1,1])for(let k=0;k<4;k++){
      const x0= k===0?1:.76+.23*cos(t*1.2+k*2.6);
      const arch=(p,w)=>{
        const x=(2*w-1)*x0, a=(1-x*x)*(1-.18*x*x);
        const fold=.018*a*(open-1);
        p.set(.171*x,fold+(.062+k*.011)*a*sign*open+.0016*k*sin(3*t+k+7*x)*open,.038*a-.003*k);
      };
      curve(72,k?.004:.008,k?.42*open:1.0,1,arch);
      for(let j=0;j<20;j++){
        const f=frac(.05*j+.43*t+.13*k);arch(v,f);
        spark(v,.0019+.002*j/20,.88*sin(PI*f)*open,.95);
      }
    }
    for(let k=0;k<6;k++){
      const r=.075+.005*k+.003*cos(t*1.9+k),sgn=k%2?-1:1;
      curve(46,.004,.4*open,.98,(p,f)=>{
        const a=sgn*(.52*t+.75*PI*f)+k*2.09;
        p.set(r*cos(a),r*sin(a)*open,.014+.021*cos(a-k));
      });
    }
    for(let k=0;k<2;k++){
      const age=frac(.76*t+.5*k);
      curve(88,.005,.34*sin(PI*age)*open,.96,(p,f)=>{
        const a=tau*f,r=.08+.13*age;
        p.set(r*cos(a),r*sin(a)*(.76-.23*age),-.051*age+.034*sin(2*a+t));
      },false);
    }
    for(let i=0;i<255;i++){
      const [x,y,z,h,d]=seeds[i],a=tau*x+.5*t,r=.078+y*.132;
      const spread=1+(1-open)*smooth(.6,.97,u);
      v.set(r*spread*cos(a),r*spread*sin(a)*(.79-.2*y),.069*(h-.5));
      spark(v,.0018+.004*z,(.48+.41*sin(t*3+x*56))*(.82+.18*open),d*.36+.64);
    }
    for(const s of [-1,1]){
      v.set(s*.163,0,.004);
      spark(v,.042,.52+.33*pulse,.9);spark(v,.011,1.3,1);
    }
    spark(v.set(0,.018*(open-1),.051),.12,.65*(1-open)+1.5*flash,1);
    if(!open){
      const phase=smooth(.61,.97,u);
      for(let j=0;j<5;j++){
        const delta=j*.014*phase;
        curve(88,j?.003:.008,(j?.46:.88)*sin(PI*phase),1,(p,f)=>{
          const a=tau*f,r=.02+.17*phase-delta;
          p.set(r*cos(a),-.018+r*(.63+.05*cos(a*4+t+j))*sin(a),.026*sin(2*a+t+j));
        },false);
      }
    }
    for(let q=0;q<3;q++){
      curve(36,.004,.64+.23*flash,.99,(p,f)=>p.copy(to).multiplyScalar(f).addScaledVector(
        v.set(.163*Math.tanh(23*to.x),sin(PI*f)*.055*cos(5*f+q*2.1+t),.004+.041*sin(PI*f)*sin(q*2.1+t+2*f)),1-f));
    }
  }
  function apparition(t,u,e){
    pose(t);
    const pull=smooth(.52,.92,u),heat=.5+.5*cos(5*t);
    for(let i=0;i<1150;i++){
      const [x,y,z,h,g,l]=seeds[i],age=frac(x+t*(.41+.27*z));
      const k=Math.floor(y*total);
      v.fromBufferAttribute(bodyPos,k);
      const baseY=v.y;
      v.x+=age*age*(.023*sin(4*t+12*y+4*age)+.018*(h-.5));
      v.z+=age*age*.032*cos(4*age-t+tau*l);
      v.y+=age*age*(.042+.031*h);
      if(i%5===0)v.lerp(to,pow(age,2.3)*(.42+.58*pull));
      const weight=.22+.78*smooth(-.15,-.033,baseY);
      spark(v,.0012+.0036*l*l,(.39+.72*g)*sin(PI*age)*weight,.12+.55*h);
    }
    // Twisted curtains peel away from the ankles and shoulders like solar prominences.
    for(let k=0;k<17;k++){
      const a=k*2.4+t*.82,off=-.154+.04*(k%5),radius=.029+.009*(k%4),height=.144+.055*sin(k);
      curve(72,.006+.005*(k%3),.18+.08*cos(t*3+k),.08,(p,f)=>{
        const b=a+f*2.4+.22*sin(13*f-k-t*3);
        p.set((radius+.036*f*f)*sin(b)+.022*f*sin(7*f-2*t),off+height*f,radius*cos(b));
      });
    }
    for(let k=0;k<8;k++){
      const a=k*2.39+t*2.6;
      const strand=(p,f)=>{
        p.copy(to).multiplyScalar(f);
        const theta=a+f*(3.5+.57*k)+.19*sin(12*f-3*t);
        const radius=sin(PI*f)*(.016+.004*k)*(1-.52*pull);
        p.y+=.064*(1-f)+cos(theta)*radius-.019*sin(PI*f);
        p.z+=sin(theta)*radius;
        p.x+=.016*sin(theta+PI*.66)*sin(PI*f);
      };
      curve(50,k<2?.012:.004,.42+.31*sin(a),k<2?.39:.17,strand);
      for(let j=0;j<30;j++){
        const age=frac(j/30+t*(.61+.051*k));
        strand(v,age);spark(v,.002+.003*sin(PI*age),.72*sin(PI*age),.42);
      }
    }
    spark(v.set(0,.059,.015),.104,.94+.24*heat,.18);
    spark(v,.03,.96,.73);spark(v,.012,1.5,.97);
    spark(v.set(0,.05,-.006),.212,.23,.01);
  }
  function update({index,t,u,energy,center,gem,camera}){
    group.visible=(index===3||index===5)&&energy>.001;
    if(!group.visible)return;
    rn=ri=pn=0;
    const seeing=index===3, e=min(1,energy);
    group.position.copy(center);
    if(!seeing)group.position.lerp(gem,.80*(1-smooth(.09,.26,u))+.79*smooth(.48,.92,u));
    dir.copy(camera.position).sub(center).normalize();
    group.quaternion.copy(camera.quaternion);
    group.rotateOnAxis(v.set(0,1,0),-dir.x*.32+(seeing?0:.22*cos(2*t)));
    group.rotateOnAxis(v.set(1,0,0),dir.y*.24);
    const shape=seeing?1:.35+.65*smooth(.1,.28,u)*(1-smooth(.68,.94,u));
    group.scale.setScalar((.47+.53*sqrt(e))*shape);
    group.updateMatrixWorld(true);group.worldToLocal(to.copy(gem));
    U.clockS.value=t;U.glowS.value=pow(e,.72);
    soul.visible=!seeing;lens.visible=false;
    if(seeing)eye(t,u,e);else apparition(t,u,e);
    rg.setDrawRange(0,ri);pg.setDrawRange(0,pn/4*6);
    for(const a of [edge,velocity,ink])titanUpload(a,rn);
    titanUpload(indexR,ri);titanUpload(pp,pn);titanUpload(ps,pn);
  }
  return {update,dispose(){scene.remove(group);for(const m of group.children){m.geometry.dispose();m.material.dispose()}}};
};
})(window);


const {makeStreams}=window;
const six=window.makeSix(THREE,world,rig.skin);
const sets=new Map();
function clear(){
 six.update({linked:false,camera,tint:new THREE.Color(),link:0,t:0,shock:0});
 for(const {scene} of sets.values()){
   if(scene.visible)scene.userData.endCast?.();
   scene.visible=false;
   scene.removeFromParent();
 }
}
const groups=[1,1,1,2,2,2,3,3,4,5];
// 构造器只操作独立采样骨架和未挂载的节点。中断、跳帧时可同步完成余下步骤。
function step(id){
 if(!sets.has(id)){
   const scene=new THREE.Group();
   scene.visible=false;
   const build=[titanGemCast,titanRing,titanEye,titanWard,titanMoon,titanSnap][id];
   sets.set(id,{scene,builder:build(THREE,scene,camera,rig,makeStreams,window)});
 }
 const entry=sets.get(id);
 if(!entry.draw){
   const result=entry.builder.next();
   if(result.done){entry.draw=result.value;entry.builder=null}
 }
 return entry;
}
function* prepare(){
 titanStreet.prepare();
 // 宝石穿插在首招与第二招之间。第一组的三个场景各自延迟挂载。
 for(const [id,index] of [[1,0],[0,0],[1,1],[1,2],[2,3],[3,6],[4,8],[5,9]]){
   yield {index};
   let entry;
   do{
     entry=step(id);
     yield {index,root:entry.scene};
   }while(!entry.draw);
   if(id===1)yield {index,root:entry.draw.prepare(index+1)};
 }
}
return {clear,prepare,update(move,player){
 const id=move.phase===3?groups[move.index]:0;
 let entry=step(id);
 while(!entry.draw)entry=step(id);
 for(const [i,v] of sets){
   if(i!==id&&v.scene.visible){
     v.scene.userData.endCast?.();
     v.scene.removeFromParent();
   }
   if(i===id&&!v.scene.parent){
     world.add(v.scene);
     v.scene.updateWorldMatrix(true,false);
   }
   v.scene.visible=i===id;
 }
 const s=entry.draw(move,player);
 if(!s){clear();return {}}
 six.update({...s,take:{...s.take,i:s.index},linked:s.linked&&!s.hidden,shock:s.shock||0});
 return {attack:s.attack,charge:s.energy,gems:s.gems,life:1-(s.transit||0),hit:s.hit,weak:s.weak,dim:s.dim,hidden:s.hidden};
}};
}

function titanSixSurface(T,skin){
 const pulse={value:new T.Color()},clock={value:0},load={value:0},kick={value:0};
 // Bind-space currents on the original metal and inlaid grooves. Keep the model's existing channels.
 for(const mat of [].concat(skin.material)){
  const key=mat.customProgramCacheKey(),before=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=>key+'-six-light';
  mat.onBeforeCompile=function(shader,...arg){
   before.call(this,shader,...arg);
   Object.assign(shader.uniforms,{sixTint:pulse,sixClock:clock,sixEnergy:load,sixShock:kick});
   shader.fragmentShader='uniform vec3 sixTint;uniform float sixClock,sixEnergy,sixShock;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(sixEnergy>.001&&titan_bodyRest.x>80.){
     vec3 p=titan_bodyRest*.001;
     float cuff=smoothstep(.178,.273,p.x)*(1.-smoothstep(.71,.929,p.y))*smoothstep(.408,.51,p.y);
     float shoulder=smoothstep(.11,.205,p.x)*smoothstep(.726,.846,p.y)*(1.-smoothstep(.9,1.01,p.y));
     float phi=atan(p.x-.28,p.z-.054);
     float seam=abs(sin(phi*2.66+p.y*42.+sin(p.z*63.+p.y*20.)*.47));
     float crest=fract(3.92*p.y+sixClock*(.83-2.52*sixShock)+.072*sin(phi*3.));
     float wave=exp(-pow(abs(crest-.5)*9.,2.));
     float rim=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.5);
     float gold=smoothstep(.15,.64,metalnessFactor);
     outgoingLight+=sixEnergy*sixTint*(cuff+.65*shoulder)*(.37*rim+.035+wave*(.036+.19*gold+1.19*exp(-12.*seam)));
    }
    #include <opaque_fragment>`);
  };mat.needsUpdate=true;
 }
 return {pulse,clock,load,kick};
}
