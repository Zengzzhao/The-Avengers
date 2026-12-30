// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function titanRing(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
(function(root){
 const clips=['P3_01_Ring','P3_01_Ring_Air','P3_01_Ring_Cancel','P3_02_Seam','P3_02_Seam_Side','P3_02_Seam_Shift','P3_02_Seam_Abort','P3_02_Seam_Back','P3_03_Street','P3_03_Street_Air','P3_03_Street_Cancel'];
 const lengths=[300,414,156,348,348,282,162,282,438,522,348];
 const cues=[
 [[30,'聚力'],[48,'锁定缺口'],[124,'出波'],[178,'反击'],[274,'收势']],
 [[54,'升高聚力'],[78,'锁定缺口'],[150,'出波'],[204,'反击'],[300,'回稳']],
 [[30,'聚力'],[48,'缺口受阻'],[84,'松拳撤波']],
 [[36,'划缝'],[66,'开门'],[90,'穿入'],[116,'现身'],[144,'锁带'],[210,'缝合'],[234,'反击'],[324,'收势']],
 [[36,'划缝'],[78,'单侧引导'],[90,'穿入'],[116,'现身'],[144,'锁带'],[210,'缝合'],[234,'反击'],[324,'收势']],
 [[36,'划缝'],[66,'开门'],[90,'穿入'],[116,'现身'],[144,'撤带'],[168,'反击'],[258,'收势']],
 [[36,'划缝'],[66,'检查出口'],[78,'撤招'],[102,'裂口消失']],
 [[36,'划缝'],[66,'开门'],[90,'穿入'],[114,'回退'],[144,'原处现身'],[168,'反击'],[258,'收势']],
 [[32,'折痕'],[56,'托起街区'],[150,'锁定通路'],[258,'翻掌推墙'],[276,'下压'],[318,'化烟 · 反击']],
 [[32,'折痕'],[56,'托起街区'],[150,'锁定通路'],[258,'翻掌推墙'],[276,'下压'],[318,'化烟 · 反击'],[438,'悬空回稳']],
 [[32,'折痕'],[56,'托起街区'],[150,'锁定通路'],[204,'化烟撤招'],[228,'反击']]];
 const skills=['崩星之环','虚空缝合','街区倒悬'];
 const rows=[
 ['P3-01',0,'穿过缺口',159,'向两条亮边之间斜穿，波尾过去后反击左肋。'],
 ['ringAir',1,'空中穿环',185,'飞行时也要对准缺口，两侧的竖边会一直延伸到空中。'],
 ['ringHit',0,'震波命中',165,'实心波面只击退一次，整圈消退后不再造成伤害。',162],
 ['ringCancel',2,'缺口受阻',76,'缺口被堵，灭霸松拳散光，撤招后留出 1.2 秒。'],
 ['P3-02',3,'穿缝横移',172,'看出口箭头，横穿蓝带长边。完全现身后还有 1.1 秒。'],
 ['seamSide',4,'单侧退路',179,'沿开放一侧的箭头撤离，出口位置在锁定后保持不变。'],
 ['seamHit',3,'合拢命中',217,'留在蓝带内会被挤压一次，蓝带消散后可以反击。',210],
 ['seamShift',5,'只换位置',132,'退路消失，灭霸完成换位后撤掉蓝带。'],
 ['seamAbort',6,'无出口撤招',72,'找不到可见出口，入口收拢，灭霸留在原位。'],
 ['seamBack',7,'原缝返回',129,'出口临时被占用，灭霸从原来的入口退回。'],
 ['P3-03',8,'穿过低拱',285,'对齐地面投影，从低拱通过。砖墙开始化烟时可反击 2 秒。'],
 ['streetAir',9,'飞过高窗',286,'升到高窗的高度，保持在窗框内直到墙面扫过。'],
 ['streetEnd',8,'绕过墙端',273,'绕过砖墙侧缘，保持在墙端外，等红烟散尽。'],
 ['streetHit',8,'墙面命中',298,'碰到实心墙面会被撞退，只结算一次。',290],
 ['streetCancel',10,'封路撤墙',215,'通道受阻时砖墙在原地化为红烟，留出 2 秒反击。']
 ];
 root.stoneColors=['#bd78ff','#52c2ff','#ff5a68'];
 root.takes=rows.map(([key,c,title,peak,note,hit],i)=>{
  const skill=c<3?1:c<8?2:3;
  const events=cues[c].map(row=>row.slice());
  if(hit)events.push([hit,'命中']);
  if(c===8||c===9){if(!hit)events.push([290,key==='streetEnd'?'绕行':'穿过'])}
  if(key==='seamHit')events.splice(events.findIndex(([f])=>f===210),1);
  return {key,i,skill,c,clip:clips[c],start:0,end:lengths[c]-1,ids:[skill-1],title,peak,note,hit,events:events.sort((a,b)=>a[0]-b[0]),name:skills[skill-1]};
 });
})(window);




const {takes,stoneColors,MoonPlan,judgment,stones}=window;
const T=THREE,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const {PI,cos,sin,max,min,exp}=Math, sat=n=>max(0,min(1,n)),smooth=(a,b,f)=>{const u=sat((f-a)/(b-a));return u*u*(3-2*u)},bell=(x,d)=>exp(-((x/d)**2));
const colors=stoneColors.map(x=>new T.Color(x));
const gemIds=[670879,691502,671806,674521,649385,658410];
const facets=[[670881,670894,670891,670885],[690918,691370,690554,690561],[671811,671805,671798,671816],[674519,674534,674532,674520],[649384,649394,649397,649389],[658413,658419,658414,658418]];

const read=id=>titanRead(skin,id,V()).applyMatrix4(skin.matrixWorld);
const pos=k=>rig.getObjectByName(k).getWorldPosition(V());
const normals=()=>facets.map(([a,b,c,d],i)=>{
 const n=read(a).sub(read(b)).cross(read(c).sub(read(d)));
 return n.lengthSq()>1e-15?n.normalize():read(gemIds[i]).sub(read(642035)).normalize();
});
function state(row,f){
 const {skill,c,start,end,clip,key}=row,t=f/60,u=sat((f-start)/(end-start)),gems=[0,0,0,0,0,0],pulse=(a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f));
 let attack=0,energy=0,transit=0,hidden=false;
 if(skill===1){
  const offset=c===1?26:0,q=f-offset;
  energy=pulse(7,72,c===2?77:124,c===2?100:177)*(.74+.25*bell(q-116,20)+.048*sin(t*5.2));
  if(c!==2)attack=bell(q-126,6);
 }else if(skill===2){
  const clear=[234,234,168,102,168][c-3];
  hidden=c!==6&&f>=112&&f<116;
  transit=c===6?0:pulse(89,106,121,144);
  energy=pulse(6,45,clear-23,clear)*(.75+.2*bell(f-64,19)+.23*bell(f-210,12)+.05*sin(f*.11));
  if(c<5)attack=bell(f-210,7);
 }else {
  energy=pulse(8,79,c===10?203:276,c===10?228:318)*(.77+.13*bell(f-147,71)+.21*bell(f-268,14)+.04*sin(t*7));
  attack=c===10?.31*bell(f-207,7):.31*bell(f-78,15)+.85*bell(f-275,11)
 }
 gems[skill-1]=sat(energy)*(1-transit);
 return {take:row,skill,clip,route:key,f,t,u,gems,attack,shock:0,energy:sat(energy),index:skill-1,transit,hidden};
}
function pose(take,f){
 const rocks=gemIds.map(read),norm=normals(),palm=pos('HandL'),elbow=pos('ForearmL'),chest=pos('Chest'),head=pos('Head'),hip=pos('Hips');
 const hand=rocks[0].clone().lerp(rocks[1],.5).lerp(rocks[3],.29);
 const gem=rocks[take.ids[0]??0],hub=hip.clone().lerp(chest,.226);
 // Keep the little manifestations on the free, outward side of the hand.
 const shift=[[.069,.035,.03],[.182,.018,.04],[.121,.119,.064],[.281,.041,.045],[.246,-.017,.078],[.026,.018,.03]][take.skill-1]||[.05,.05,0];
 const center=hand.clone().add(V(...shift));
 return {rocks,norm,palm,elbow,chest,head,hip,hand,gem,hub,center};
}
// Phase III | One impulse. Every radial coordinate is fixed to the street, not the recoiling rig.
// Source choreography and collision radius: Titan_Motion_v10_sky/TrialRules.js.
window.makeRing=function(T,scene){
 'use strict';
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI,abs,min,max,sqrt,exp,pow}=Math;
 const tau=PI*2,rad=PI/180,center=22*rad,edge=42*rad,span=320*rad,limit=2.05,step=2.21/54;
 const P=(a,r,h)=>V(r*sin(a),h,r*cos(a)),along=(u,r,y)=>P(edge+u*span,r,y);
 const sat=x=>max(0,min(1,x)),ease=(a,b,x)=>{const u=sat((x-a)/(b-a));return u*u*(3-2*u)};
 const fract=x=>x-Math.floor(x),bell=x=>exp(-x*x),seed=x=>fract(sin(x*12.193897+71.973)*32492.873);
 const sample=(n,path)=>Array.from({length:n+1},(_,i)=>path(i/n));
 const root=new T.Group();root.name='P3-01 · 崩星之环';scene.add(root);root.visible=false;
 const {line,dot,begin,finish}=window.makeStreams(T,root);
 const violet=[.48,.076,1],pink=[.94,.26,1],lilac=[.794,.58,1],white=[.96,.885,1],mint=[.14,1,.806],amber=[1,.55,.16];
 const mainU={rT:{value:0},rCharge:{value:0},rWave:{value:0},rFront:{value:0},rWarning:{value:0},rLock:{value:0},rReach:{value:0},rHigh:{value:0},rLight:{value:0},rCancel:{value:0}};
 const common=`
 uniform float rT,rCharge,rWave,rFront,rWarning,rLock,rReach,rHigh,rLight,rCancel;
 const float PI=3.141592654;
 const float edge=.733038286; const float span=5.585053606;
 const vec3 amethyst=vec3(.475,.082,1.),rose=vec3(.936,.223,1.),lilac=vec3(.845,.568,1.),white=vec3(.905,.787,1.);
 float hash(vec2 v){
   vec3 p=fract(vec3(v.xyx)*vec3(.1581,.1857,.1099));p+=dot(p,p.zxy+26.137);
   return fract((p.x+p.y)*p.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float cloud(vec2 p){
   mat2 m=mat2(1.73,-1.32,1.32,1.73);
   float a=noise(p)*.557;p=m*p;a+=noise(p)*.276;p=m*p;return a+noise(p)*.167;
 }
 float bell(float x){return exp(-x*x);}

 float skin(float t){return .54+.46*sin(t);}
 `;
 function layer(g,v,f,order,name){
  const m=new T.ShaderMaterial({uniforms:mainU,vertexShader:common+v,fragmentShader:common+"float laser(float d,float w){return bell(d/max(w,fwidth(d)*.46));}"+f,transparent:true,
    depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,toneMapped:false});
  const o=new T.Mesh(g,m);o.name=name;o.frustumCulled=false;o.renderOrder=order;root.add(o);return o;
 }
 // Surface illumination has a separate analytical safety cutout to keep the lane legible through particles.
 const floor=layer(new T.PlaneGeometry(5.6,5.6),`
  varying vec2 plane;
  void main(){
   plane=position.xy;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position.x,.014,position.y,1.);
  }`,`
  varying vec2 plane;
  void main(){
   float a=atan(plane.x,plane.y+.000001);
   float arc=mod(a-edge+2.*PI,2.*PI),r=length(plane);
   float sector=1.-step(span,arc);
   float signedArc=abs(mod(a-.383972+PI,2.*PI)-PI)-.349066;
   float safe=1.-smoothstep(-.012,.012,signedArc);
   float d=abs(signedArc)*max(.35,r);
   float q=arc/span;
   float reach=smoothstep(.19,.5,r)*(1.-smoothstep(rReach-.015,rReach+.015,r));
   float l=rWarning*reach;
   vec3 guide=mix(vec3(.055,.947,.764),vec3(1.,.426,.069),rCancel);
   vec3 c=guide*(safe*.068+laser(d,.009)*.87+bell(d/.041)*.379+bell(d/.136)*.108)*l;
   float cut=r-2.05;
   float a1=cloud(plane*10.+rT*.59);
   float n=cloud(plane*3.7+vec2(.13*rT,-rT*.36)+1.4*a1);
   float spoke=abs(fract(q*16.+.5)-.5)*max(.2,r)*span/16.;
   float flash=bell((r-(2.36-2.13*fract(rT*.99)))/.102);
   float radial=laser(spoke,.0056)*.38+bell(spoke/.031)*.092;
   float lit=clamp(.30+.81*rCharge+.14*rLock,.0,1.);
   float key=.36+.74*skin(q*16.*PI+3.*rT);
   float grain=.17+.72*n+.25*a1;
   c+=sector*l*(amethyst*(.17*grain+.043*flash+.105*lit*key)*grain+mix(amethyst,lilac,.31)*radial*key*lit*(.52+flash));
   float stripe=abs(fract(q*132.+.5)-.5);
   float outer=laser(cut,.0071)+laser(cut+.062,.0032)*.52+laser(r-.393,.0041)*.58;
   float tick=(1.-smoothstep(.07,.13,stripe))*smoothstep(-.048,-.035,cut)*(1.-smoothstep(-.021,-.017,cut));
   float endLine=bell(cut/.065)*.29+bell(cut/.15)*.087;
   float rim=sector*rWarning*smoothstep(1.95,2.05,rReach);
   c+=rim*((outer*.82+tick*.69)*lilac+amethyst*endLine*(.56+n));
   float z=r-rFront;
   float smudge=bell(z/.26)*grain;
   float zap=z+.083*(n-.5)+.014*sin(a*105.+rT*11.);
   float pl=laser(zap,.012)+.29*bell(zap/.061);
   float wake=bell((z+.17)/.21)*n;
   vec3 blast=amethyst*(smudge*(.52+.82*a1)+.56*wake)+rose*bell(z/.083)*.35+white*(pl+.47*laser(z+.096,.004));
   vec3 aftermath=mix(amethyst,rose,n)*bell((z+.48)/.73)*grain*grain*.179;
   c+=sector*(blast*rWave+aftermath*rLight)*(1.-smoothstep(2.056,2.35,r));
   gl_FragColor=vec4(c,1.);
  }`,3,'紫幕 · 缺口与波面投影');
 // Each point of the bell-shaped, vertical compression front shares one age.
 // Its two ragged edges enclose a thin, transparent sheet of warped electricity.
 const wave=layer(new T.PlaneGeometry(1,1,288,14),`
  varying vec2 st;
  void main(){
   float a=edge+uv.x*span;
   float u=uv.y;
   float crest=.063*sin(a*11.+rT*8.)+.054*sin(a*23.-rT*14.)+.031*sin(a*61.+rT*9.);
   float lip=(.74+.57*rHigh+crest)*(.63+.37*smoothstep(.09,.58,rFront));
   float bend=.023*sin(a*12.+u*7.+rT*12.)+.011*cos(45.*a+9.*rT+4.*u);
   float radius=max(.005,rFront+.045-.26*u*u+.05*sin(u*PI)+bend);
   vec3 p=vec3(sin(a)*radius,.023+u*lip,cos(a)*radius);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   st=uv;
  }`,`
  varying vec2 st;
  void main(){
   float u=st.y,v=st.x;
   float h=cloud(vec2(v*39.-rT*3.1,u*3.2+rT*4.1));
   float m=cloud(vec2(v*127.+rT*9.,u*6.78+rT*7.92)+h*2.);
   float spark=cloud(vec2(v*247.-rT*3.3,u*19.+rT*12.)+m*3.);
   float wash=.18+.69*h+.48*m;
   float d=u-.54-.32*(h-.5)-.17*(m-.5)-.081*(spark-.5);
   float flare=laser(d,.006)*.52+.28*laser(d,.019)+.16*bell(d/.137);
   float low=u-.21-.051*(m-.5)-.01*sin(v*817.);
   float edgeGlare=laser(low,.007)+.34*laser(low,.028);
   float glow=.27*bell((u-.18)/.28)+.19*bell((u-.84)/.16);
   float side=min(st.x,1.-st.x)*rFront*span;
   vec3 c=amethyst*(glow+wash*.09+.13*bell(d/.189))*wash;
   c+=mix(lilac,rose,h)*(flare*pow(m,2.)*1.7+edgeGlare*.55);
   c+=mix(white,amethyst,spark)*(laser(1.-u,.012)*.93+bell((u-.954)/.083)*.29)*(.3+.83*m);
   c+=white*(bell(side/.013)+.18*bell(side/.066))*(.63+spark*.56);
   c+=rose*pow(h,3.)*pow(spark,2.)*.47;
   gl_FragColor=vec4(c*rWave*.91,1.);
  }`,6,'冲击 · 弧形压缩波');
 const seeds=Array.from({length:1050},(_,i)=>Array.from({length:7},(_,j)=>seed(i*7+j+.23)));
 // A single, chipped concrete Jersey barrier closes the only opening in the failed cast.
 const wall=new T.Group();wall.name='撤招 · 封路护栏';root.add(wall);wall.position.copy(P(center,1.32,0));wall.rotation.y=center;
 const conc=new T.MeshStandardMaterial({roughness:.89,color:0x8c8895});
 conc.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 pr;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npr=position;');
  s.fragmentShader='varying vec3 pr;\n'+s.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec3 zz=fract(floor(pr*219.)*.13245);zz+=dot(zz,zz.yzx+38.33);
   float k=fract((zz.x+zz.y)*zz.z);
   diffuseColor.rgb*=.63+.49*k;
   if(pr.y>.228&&pr.y<.322&&abs(pr.x)<.582)diffuseColor.rgb=mix(vec3(.011,.012,.016),vec3(.98,.482,.012),step(.5,fract((pr.x-.72*pr.y)*5.)))*(.52+.59*k);
   diffuseColor.rgb*=.52+.48*smoothstep(0.,.28,pr.y);
  `);
 };
 const verts=[];
 const points=[[0,-.103],[.066,-.103],[.145,-.055],[.364,-.053],[.375,-.042],[.375,.042],[.364,.053],[.145,.055],[.066,.103],[0,.103]];
 const tri=(a,b,c)=>verts.push(...a,...b,...c);
 for(let j=0;j<points.length-1;j++){
  const a=points[j],b=points[j+1];
  tri([-.618,...a],[.618,...a],[.618,...b]);tri([-.618,...a],[.618,...b],[-.618,...b]);
  for(const x of [-.618,.618])tri([x,.14,0],[x,...b],[x,...a]);
 }
 const barrierGeo=new T.BufferGeometry();
 barrierGeo.setAttribute('position',new T.Float32BufferAttribute(verts,3));barrierGeo.computeVertexNormals();conc.side=T.DoubleSide;
 wall.add(new T.Mesh(barrierGeo,conc));
 const lampMat=new T.MeshBasicMaterial({color:0xffad30,toneMapped:false});
 for(const x of [-.51,.51]){const o=new T.Mesh(new T.BoxGeometry(.049,.035,.052),lampMat);o.position.set(x,.392,0);wall.add(o)}

 // Fractures are recursively forked in the street plane. They propagate with the front
 // and cool from lilac to dark aubergine before the actor recovers.
 const cracks=[];
 function fissure(base,width,init,len,seedNo,split){
   const points=[];
   for(let j=0;j<=17;j++){
    let radius=init+len*j/17;
    const a=base+.043*(seed(seedNo+j)-.5)+.071*sin(j*.28+seedNo);
    if(a<=edge+.012||a>=edge+span-.012)break;
    points.push(P(a,radius,.019));
    if(!split&&j%6===2)fissure(a,width*.54,radius,len*.3,seedNo+17.9+j,true);
   }
   if(points.length>2)cracks.push({points,width,init,len});
 }
 for(let j=0;j<24;j++){
   const [x,y,z]=seeds[j+440];
   const start=.19+.57*y;fissure(edge+span*(j+.35+x*.39)/24,.008+z*.013,start,(limit-start)*(.38+y*.63),j*143,false);
 }
 const stoneGeo=new T.DodecahedronGeometry(1,0);
 const stoneMat=new T.MeshStandardMaterial({flatShading:true,roughness:.83,metalness:.12,color:0xb4b9cf});
 stoneMat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,mainU);
  s.vertexShader='varying vec3 posRing;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nposRing=(instanceMatrix*vec4(position,1.)).xyz;');
  s.fragmentShader='varying vec3 posRing;uniform float rFront,rCharge,rWave;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   float r=length(posRing.xz);
   float k=exp(-pow(abs(r-rFront)/.33,2.))*rWave;
   float rim=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.1);
   outgoingLight+=vec3(.279,.034,.872)*(.22+rim*2.34+max(0.,-normal.y))*(rCharge*.146+k*.885);
   #include <opaque_fragment>`);
 };
 const chips=new T.InstancedMesh(stoneGeo,stoneMat,228);chips.name='沥青碎块';chips.frustumCulled=false;root.add(chips);
 const node=new T.Object3D();
 for(let j=0;j<228;j++)chips.setColorAt(j,new T.Color(0x1f2430).lerp(new T.Color(0x72798f),seeds[j][3]));
 function rubble(f,open,lock,emit,air,skip){
  let count=0;
  for(let j=0;j<228;j++){
   const [a,b,c,d,h,k,l]=seeds[j],angle=edge+(.024+.952*a)*span,start=.45+1.52*b;
   const at=skip?84:emit+start/step;
   const free=max(0,(f-at)/60);
   const spin=l*6.2;
   const height=(.019+.441*c*c*c+.063*cos(spin+f*.064))*(1+.43*air);
   const rise=ease(open+h*20,lock+18+k*22,f);
   const size=(.003+.029*pow(k,3)+.008*l)*rise;
   if(size<.0003)continue;
   const lift=max(0,height)*rise;
   const vy=skip?-.26:(.44+1.51*d);
   const land=(vy+sqrt(vy*vy+19.62*lift))/9.81;
   const bounce=max(0,free-land),hit=9.81*land-vy;
   const altitude=free>land?max(0,.25*bounce*hit-4.905*bounce*bounce):max(0,lift+vy*free-4.905*free*free);
   const dist=start+(skip?0:(.62+1.18*h)*min(free,land+.086));
   const fade=1-ease(.035,.38,bounce);
   if(fade<=0)continue;
   node.position.copy(P(angle,dist,altitude+size*.61));
   const turn=min(free,land+.097)*(skip?2:12.88)+spin+f*.019*rise*(1-ease(.0,.35,free));
   node.rotation.set(turn*.7,l*turn,turn*.92);
   node.scale.set(1.43,.71,.91).multiplyScalar(size*fade);node.updateMatrix();
   chips.setMatrixAt(count++,node.matrix);
   if(!skip&&free>0&&free<.33&&j%4===0)dot(node.position,lilac,size*1.5,1.2*(1-free/.33));
  }
  chips.instanceMatrix.needsUpdate=true;chips.count=count;chips.visible=count>0;
 }
 function guide(f,t,air,skip,open,lock,clear,warn,radius,w){
   const on=warn*ease(open+2,lock,f);
   if(!on)return;
   const tone=skip?amber:mint;

   for(const side of [edge,edge+span]){
    const tail=P(side,limit,.023);
    dot(tail,tone,.27,1.69*on,1.2);
    dot(tail,tone,.52,.82*on,-1);
    const h=air?1.72:.29;
    line([tail,P(side,limit,h)],tone,.014,(air?.98:.69)*on,0);
    for(let j=0;j<4;j++)line([P(side,limit-.04,.053+.061*j),P(side,limit,.035+.061*j)],tone,.006,.89*on,0);
    if(air){
     for(const y of [.59,1.14,1.72]){
      line([P(side,.31,y),P(side,limit,y)],tone,.013,(y>1.5?.67:.35)*on,0);
      dot(P(side,limit,y),tone,.076,1.23*on,.87);
     }
     for(let j=0;j<9;j++){
      const r=.45+.18*j;
      line([P(side,r,.016),P(side,r,1.72)],tone,.004,.18*on,.21);
     }
    }
    if(w>0) {
     const a=P(side,radius,.029),b=P(side,radius,air?1.29:.73);
     line([a,b],tone,.049,1.7*w,0);dot(a,tone,.42,w*1.85,1.26);dot(b,tone,.23,w*1.61,.91)
    }
   }
   if(!skip){
    for(let i=0;i<4;i++){
     const r=.81+.28*i,gain=(.64+.34*cos(i*1.2+t*6))*on;
     for(const y of (air?[.034,.72]:[.031])){
      const q=.135;
      const arrow=[P(center-q*.79,r+.061,y),P(center,r-.075,y),P(center+q*.79,r+.061,y)];
      for(let k=0;k<2;k++){const seg=[arrow[k],arrow[k+1]];line(seg,tone,.024,gain*1.11,0);line(seg,tone,.057,gain*.29,0)}
     }
    }
   }else{
    const strength=1.73*on*(.63+.37*sin(f*.3));
    const side=V(.51*cos(center),0,-.51*sin(center));
    for(let i of [-1,1])dot(P(center,1.32,.407).addScaledVector(side,i),amber,.27,strength,1.25);
    for(let k of [-1,1])line([P(center-.105,1.505+.143*k,.027),P(center+.105,1.505-.143*k,.027)],amber,.032,on*1.19,0);

   }
 }
 function prepare(s,warm,release){
   const {hand,t,f}=s;if(warm<=0)return;
   // Rising in curved paths and racing toward the closed fist.
   for(let i=0;i<10;i++){
    const [x,y,z,d,k]=seeds[280+i],a0=edge+span*(i+.3)/10;
    const phase=fract(t*(.83+.31*y)+k),gain=warm*sin(phase*PI);
    const arc=q=>{
     const p=P(a0+.31*q*(.35-z),.8+1.15*d,.031+.29*q*q+.13*q*cos(t*4+d));
     p.lerp(hand,q*q*(3-2*q));
     p.y+=sin(q*PI)*(.027+.019*sin(q*35+t*14));
     return p;
    };
    const u=phase**.76;
    line(sample(25,q=>arc(max(0,u-.26+q*.26))),i%2?lilac:violet,.013,gain*.87);
    dot(arc(u),lilac,.1,gain*1.51,.41);
    for(let j=0;j<13;j++){
     let v=fract(phase+.042*j);const p=arc(v);
     p.x+=.02*sin(6.2*j+i);p.y+=.044*sin(1.97*j+i);
     dot(p,violet,.024+.04*d,gain*1.24*sin(PI*v));
    }
   }
   if(release>.001){
    const p=V(0,.083,0);
    for(let j=0;j<6;j++){
     const points=sample(24,u=>hand.clone().lerp(p,u).addScaledVector(V(sin(31*u+f+j*6.7),cos(49*u+j),cos(95*u-f+j*3.1)),.076*sin(u*PI)));
     line(points,violet,.063,release*.65);line(points,lilac,.014,release*1.48);
    }
    dot(p,pink,1.28,release*1.62,-1);
   }
 }

 function discharge(s,air,emit,f,front,w,after){
  const {t}=s,h=air?1.32:.74;
  if(!after)return;
  for(const {points,width,init,len} of cracks){
   const n=min(points.length,1+Math.floor(17*(front-init)/len));
   if(n<2)continue;
   const current=points.slice(0,n);
   const pulse=bell((front-init-len*.5)/.34);
   const light=after*(.49+.95*pulse);
   line(current,violet,width*2.8,light*.64,.19);
   line(current,pink,width,light,.19);
   if(pulse>.42)line(current,lilac,width*.42,light*.83,.18);
  }
  // Progressive outward dust fans. Their trajectories are independent of the ring after release.
  for(let j=0;j<514;j++){
   const [a,b,c,d,x,y,z]=seeds[300+j],angle=edge+(.02+.96*a)*span;
   const radius=.14+1.82*b,dt=(f-emit-radius/step)/60;
   if(dt<0||dt>.55)continue;
   const drift=dt*(1.08+c*1.37),life=(.21+.31*d);
   const height=.068+.21*x+dt*(1.5+y*1.86)-4.905*dt*dt;
   if(dt>=life||height<.012)continue;
   const p=P(angle,radius+drift,height);
   const alpha=pow(1-dt/life,1.6)*after;
   if(j%4===0)dot(P(angle,radius+.63*drift,height*.42),[.38,.25,.63],(.29+.42*z)*(.5+dt),alpha*.73,-1);
   else {
    dot(p,j%2?lilac:pink,.02+.047*z,1.62*alpha,.23);
    if(j%6===1)line([p,P(angle,radius+drift-.063,height-.023)],lilac,.007,alpha*.92,0);
   }
  }
  if(!w)return;
  for(let k=0;k<21;k++){
   const [a,b,c,d,y,z]=seeds[35+k],age=fract(t*(3.68+b*1.8)+d),alpha=sin(PI*age);
   const start=(k+.16)/21;
   const top=0.073+.74*c+.072*sin(21*t+22*d);
   const jag=(u,k1)=>sin(114*u+21*t+k*.43+k1)*.009+sin(57*u+23.22*t+k1)*.028+sin(17*u+k*3+11*t+k1)*.046;
   const get=(q)=>{
    const ratio=min(1,start+q*(.035+.05*y));
    const r=max(.037,front-.084*top+.03+sin(73*q+23*t)*.011+jag(q,14)*.43);
    return along(ratio,r,max(.035,h*(top+.151*sin(5*q+z*14+f*.31)+jag(q,0))));
   };
   const path=sample(30,get);
   line(path,violet,.039,alpha*.86*w);line(path,lilac,.012,alpha*1.64*w);line(path,white,.005,alpha*.91*w);
   if(k%2){
    const pt=path[17];
    line(sample(12,q=>pt.clone().lerp(get(.87-.26*q),q).add(V(q*jag(q,3),.127*q,jag(q,17)*q))),pink,.012,w*alpha*1.06);
   }
  }
  // Concentrated leading edge and ion spray, each clipped to the emitted sector.
  for(let j=0;j<311;j++){
   const [a,b,c,d,x,y,z]=seeds[205+j],age=fract(t*(1.8+1.74*d)+x);
   const k=sin(PI*age);
   let p=along(.002+.996*a,max(.045,front+.016-.21*age),.034+h*(b*.95+age*.17));
   dot(p,j%6?lilac:white,.025+.056*y,w*k*(.59+1.3*c),z>.91?.81:.04);
   if(j%21===0)dot(p,violet,.44,w*k*.76,-1);
  }
 }
 function update(s){
  root.visible=s.skill===1;if(!root.visible)return;
  const {f,t,clip}=s;
  const air=clip.endsWith('_Air')?1:0,skip=clip.endsWith('_Cancel');
  const open=air?54:30,lock=air?78:48,emit=air?150:124,clear=skip?84:emit+54;
  const alive=f>=open&&f<(skip?clear+50:clear+52);
  wall.visible=skip;floor.visible=wave.visible=chips.visible=false;
  begin(s.camera.userData.pxH||900);
  if(!alive){finish();return}
  const warn=ease(open-1,open+8,f)*(1-ease(clear-(skip?6:4),clear,f));
  const front=skip?0:max(0,(f-emit)*step);
  const impulse=skip?0:bell((f-emit-2)/4);
  const w=skip?0:ease(emit,emit+4,f)*(1-ease(clear-4,clear,f));
  const charge=ease(open,lock+13,f)*(1-ease(skip?clear-8:emit-4,skip?clear:emit+9,f));
  const after=skip?0:ease(emit,emit+3,f)*(1-ease(clear-6,clear+31,f));
  floor.visible=warn+after>.001;wave.visible=w>.001;
  mainU.rT.value=t;mainU.rCharge.value=charge;mainU.rWave.value=w;mainU.rFront.value=front;
  mainU.rWarning.value=warn;mainU.rLock.value=ease(lock-6,lock,f);mainU.rReach.value=.36+1.73*ease(open,lock,f);
  mainU.rHigh.value=air;mainU.rLight.value=after;mainU.rCancel.value=skip?1:0;
  guide(f,t,air,skip,open,lock,clear,warn,front,w);
  prepare(s,charge,impulse);
  discharge(s,air,emit,f,front,w,after);
  rubble(f,open,lock,emit,air,skip);
  finish();
 }
 return {update};
};



// Phase III / seam. All paths are sampled from local clip time. Local +Z
// traverses the strip, local +X is the single surviving way out on Side.
window.makeSeam = function(T,scene){
 'use strict';
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{PI,min,max,sin,cos,exp,pow}=Math,TAU=2*PI;
 const sat=x=>min(1,max(0,x)),frac=x=>x-Math.floor(x);
 const smooth=(a,b,f)=>{const k=sat((f-a)/(b-a));return k*k*(3-2*k)};
 const bell=(v,w)=>exp(-(v*v)/(w*w));
 const start=V(.34,0,.52),end=V(1.05,0,2.57),span=end.distanceTo(start);
 const U=end.clone().sub(start).normalize(),X=V(U.z,0,-U.x),angle=Math.atan2(U.x,U.z);
 const at=(x,y,z)=>start.clone().addScaledVector(X,x).addScaledVector(U,z).setY(y);
 const lane=new T.Group();
 lane.name='虚空缝合 | 两端裂隙与缝线';lane.position.copy(start);lane.rotation.y=angle;scene.add(lane);
 const {dot,line,begin,finish}=window.makeStreams(T,scene),curve=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 const blue=[.033,.386,1],aqua=[.045,.76,1],edge=[.52,.89,1],white=[.87,.98,1],mint=[.22,1,.76],amber=[1,.443,.105];
 let seed=935709;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const noise=new T.DataTexture(Uint8Array.from({length:65536},()=>rand()*256),256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
 const rng=Array.from({length:760},()=>Array.from({length:7},rand));
 const u=value=>({value}),clock=u(0),flare=u(0),grain=u(noise);
 function shader(uniforms,vert,frag){
  return new T.ShaderMaterial({uniforms,vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,toneMapped:false,
   premultipliedAlpha:true,side:T.DoubleSide,forceSinglePass:true});
 }
 const common=`
  uniform sampler2D grain;
  uniform float seconds,flash;
  float bell(float d){return exp(-d*d);}
  float n2(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
  float mist(vec2 p){
   mat2 rot=mat2(1.72,1.31,-1.31,1.72);
   float a=.518*n2(p);p=rot*p+19.416;
   a+=.262*n2(p);p=rot*p+24.586;
   a+=.143*n2(p);p=rot*p+19.434;
   return a+.077*n2(p);
  }
 `;
 function mesh(group,geo,material,order){
  const m=new T.Mesh(geo,material);m.frustumCulled=false;m.renderOrder=order;group.add(m);return m;
 }
 // A concave, volumetric light well, with a parallax star field, refractive
 // folds and individually animated plasma lips. Premultiplied rim radiance
 // is independent of the optical density inside the rift.
 const cutVert=`
  varying vec3 eye;varying vec2 p;
  uniform float seconds,mark;
  void main(){
   p=position.xy;
   vec3 pos=position;
   pos.z=.023*sin(4.32*p.y+seconds+mark)+.042*(.35-abs(p.x))-.059*p.x*p.x;
   vec4 q=modelViewMatrix*vec4(pos,1.);
   eye=-q.xyz*mat3(modelViewMatrix);
   gl_Position=projectionMatrix*q;
  }
 `;
 const cutFrag=common+`
  varying vec3 eye;varying vec2 p;
  uniform float mark,breadth,gain,mask,slice;
  float stars(vec2 q){
   vec2 id=floor(q);
   vec2 cell=fract(q)-.15-.70*vec2(n2(id+16.),n2(id-35.));
   float s=n2(id+66.),d=length(cell);
   float r=.054+.061*s;
   return smoothstep(.62,1.,s)*(bell(d/r)+.16*bell(4.*d));
  }
  void main(){
   float t=seconds+mark*2.39,y=p.y,h=abs(y);
   float tilt=.082*y+.052*sin(y*5.+t)+.147*(n2(vec2(6.*y,4.15+t*.37))-.5)
                  +.056*(n2(vec2(18.5*y,17.2-t*.69))-.5);
   float x=p.x-tilt*(.58+.42*breadth);
   float side=sign(x);
   float w=pow(max(0.,1.-h*h),1.01)*breadth;
   w*=1.+.078*sin(8.4*y+t*2.3+side*3.2)+.23*(mist(vec2(8.*y+21.*side,.81*t+22.))-.5);
   float d=abs(x)-w;
   float outside=length(vec2(max(0.,d),max(0.,h-1.)));
   if(outside>.52) discard;
   float vertical=1.-smoothstep(.965,1.027,h);
   vec2 q=vec2(d*10.,11.*y+2.5*t*side);
   float smoke=mist(q+1.4*mist(.69*q-t));
   float curl=mist(q*vec2(4.,2.)+3.26*smoke-1.05*t);
   float v=d+.027*(curl-.5)+.012*(n2(vec2(y*79.,t*6.1))-.5);
   float aa=clamp(.58*fwidth(v),.0025,.023);
   float cut=(1.-smoothstep(-aa,aa,v))*vertical;
   vec3 rgb=vec3(0.);
   if(cut>.001){
    vec2 uv=vec2(x,y)+normalize(eye).xy*.13;
    float rim=exp(-max(0.,-v)*9.);
    vec2 st=uv+vec2(.04*sin(9.*y+t),-.086*y)*rim;
    float cloud=mist(st*vec2(6.82,5.71)+vec2(-.091*t,-.23*t));
    float dust=bell((st.x-.39*st.y+.06*sin(y*4.+.59*t)+.227*(cloud-.5))*5.3);
    float gap=mist(st*17.+vec2(.53*cloud,-.2*t));
    float galaxy=pow(cloud,2.)*(.12+dust+.32*gap);
    float star=stars(st*16.-.13*t)+.44*stars(st*28.+vec2(.27,.16*t));
    rgb+=cut*(vec3(.012,.031,.107)+galaxy*mix(vec3(.128,.124,.57),vec3(.035,.53,.96),dust)*1.59
            +star*vec3(.69,.86,1.));
    float wave=fract(v*9.+1.37*t+.23*smoke+.24*y);
    rgb+=vec3(.067,.36,.94)*bell((wave-.5)*14.)*cut*rim;
   }
   float vein=v-(smoke-.42)*.18;
   float band=bell(vein*53.)*smoothstep(.42,.78,curl);
   float fire=(bell(v*14.)*.32+.39*bell(vein*27.)+.46*band)*vertical;
   float inner=bell(v/(.008+aa))*vertical;
   float pinch=bell((v-.031-.027*curl)*106.)*smoothstep(.34,.78,smoke)*vertical;
   float tip=bell(15.*(h-1.))*bell(28.*x);
   float k=(.51+.73*smoke+.63*curl);
   rgb+=vec3(.007,.149,.75)*(.42+.83*smoke)*exp(-outside*8.-max(0.,-v)*11.)*(1.-smoothstep(.2,.48,outside));
   rgb+=vec3(.063,.48,1.)*(fire+.54*pinch)*k;
   rgb+=vec3(.61,.96,1.)*k*(inner+.88*tip);
   float split=smoothstep(slice-.07,slice+.025,y);
   gl_FragColor=vec4(rgb*gain*split*(1.+flash*.62),cut*mask*gain*split);
  }
 `;
 const portalGeo=new T.PlaneGeometry(2.36,2.52,24,48);
 const gates=[0,1].map(i=>{
  const us={seconds:clock,flash:flare,grain,mark:u(i),breadth:u(.44),gain:u(0),mask:u(1),slice:u(-1)};
  const p=mesh(lane,portalGeo,shader(us,cutVert,cutFrag),9+i);
  p.name=i?'出口 | 星云':'入口 | 横断面';
  return {p,us};
 });
 // A projected footprint for the threat. Its original half-width is .50 m.
 // Enhancement starts on the reveal frame, never during the hidden interval.
 const groundUniforms={seconds:clock,flash:flare,grain,light:u(0),lock:u(0),collapse:u(0),along:u(span),release:u(0)};
 const ground=mesh(lane,new T.PlaneGeometry(3.23,span+2.64),shader(groundUniforms,`
  varying vec2 p;
  void main(){p=position.xy*vec2(1.,-1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,common+`
  varying vec2 p;
  uniform float lock,light,collapse,along,release;
  void main(){
   float t=seconds,halfZ=.5*along,a=abs(p.x),b=abs(p.y);
   float w=.5*(1.-collapse);
   float fade=1.-smoothstep(halfZ-.012,halfZ+.012,b);
   vec2 px=p*vec2(9.,8.);
   float sand=mist(px+vec2(0.,-.54*t));
   float wave=mist(px*vec2(1.,4.1)+sand+.34*t);
   float scuff=.64+.76*wave;
   float fill=(1.-smoothstep(w-.004,w+.004,a))*fade;
   float spine=exp(-abs(a-w)*20.)+.55*exp(-abs(a-w)*68.);
   float sparks=bell((a-w)*156.);
   float lev=fract((b-t*.2)*4.32);
   float slits=smoothstep(.38,.55,lev)*(1.-smoothstep(.84,.975,lev));
   float pulse=fract(2.45*a+t);
   vec3 col=fill*vec3(.019,.225,.72)*scuff*(.32+.25*lock+.18*bell((pulse-.5)*7.));
   col+=vec3(.034,.211,.64)*spine*scuff*fade*(.69+.42*lock);
   col+=vec3(.42,.91,1.)*(sparks+.72*slits*bell((a-w-.049)*183.))*fade;
   col+=vec3(.001,.18,.43)*exp(-abs(a-w)*6.)*fade*wave;
   float dist=length(vec2(p.x,(b-halfZ)*1.38));
   float pool=bell(dist*1.91)+.48*bell((dist-.416)*27.);
   col+=pool*vec3(.018,.236,.687)*scuff*(.62+.27*lock);
   col+=bell(a*10.)*vec3(.17,.69,1.)*fade*flash*2.;
   float d=length(vec2(a,max(0.,b-halfZ)));
   float ring=bell(38.*(d-.035-1.18*release-.017*wave));
   col+=vec3(.095,.59,1.)*ring*scuff*(1.15-.68*release)*smoothstep(.0,.05,release);
   gl_FragColor=vec4(col*light,light*fill*.13);
  }
 `),3);
 ground.rotation.x=-PI/2;ground.position.set(0,.017,span/2);
 const railUniforms={seconds:clock,flash:flare,grain,light:u(0),lock:u(0),crush:u(0)};
 const railMat=shader(railUniforms,`
  varying vec2 p;
  void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,common+`
  varying vec2 p;
  uniform float light,lock,crush;
  void main(){
   float a=p.x-.5,y=p.y;
   float m=mist(vec2(a*22.,y*2.-seconds*3.));
   float fog=(1.-smoothstep(.0,1.,y));
   float needle=pow(m,3.)*bell(4.*y);
   float thread=bell((1.-y)*121.);
   float line=bell((fract(p.x*16.+.002)-.5)*16.)*bell((y-.975)*26.);
   vec3 rgb=vec3(.027,.341,1.)*(.163*fog+.43*needle+.48*thread+.55*line);
   rgb+=vec3(.04,.08,.212)*bell((y-.91)*22.)*m;
   float warp=mist(vec2(a*2.+3.*seconds,y*14.+m*.53));
   float core=bell(22.*(y-.44-.14*warp));
   rgb+=crush*(vec3(.018,.23,.78)*warp*warp*1.57+vec3(.18,.43,1.)*core);
   gl_FragColor=vec4(rgb*light*(.56+.6*lock+.51*flash),.076*light*fog);
  }
 `);
 const rails=[-1,1].map(()=>{const m=mesh(lane,new T.PlaneGeometry(span,.75),railMat,4);m.rotation.y=PI/2;return m});
 const chunks=420;
 const crystalMat=shader({gain:u(0),flash:flare},`
  varying vec3 eye;
  void main(){vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);eye=-q.xyz;gl_Position=projectionMatrix*q;}
 `,`
  varying vec3 eye;uniform float gain,flash;
  void main(){
    vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
    vec3 v=normalize(eye),r=reflect(-v,n);
    float rim=1.-abs(dot(n,v));
    float g=exp(-pow(abs(r.y-.45)*7.,2.))+.52*exp(-pow(abs(r.x+.61)*11.,2.));
    vec3 c=vec3(.024,.396,1.)*(.46+.51*abs(r.x))+(g+.46*rim+flash*.49)*vec3(.52,.94,1.);
    gl_FragColor=vec4(gain*c,gain*.75);
  }
 `);
 const shard=new T.InstancedMesh(new T.OctahedronGeometry(1,0),crystalMat,chunks);
 shard.frustumCulled=false;shard.renderOrder=11;lane.add(shard);
 const stub=new T.Object3D();
 const clip=new T.Plane(),clipList=[clip];
 const cut=new Map();
 scene.userData.endCast=()=>crop(null,false);
 function crop(s,active,back){
  // Keep a single plane allocated. Restore any caller-owned clipping when
  // leaving this branch or disabling skill FX.
  if(!active){
    for(const [m,old] of cut){
     m.clippingPlanes=old.planes;m.onBeforeCompile=old.compile;m.customProgramCacheKey=old.key;m.needsUpdate=true;
    }
    cut.clear();
    return;
  }
  const {f,skin}=s;
  if(!skin)return;
  for(const m of [].concat(skin.material)){
    if(!cut.has(m)){
     const compile=m.onBeforeCompile,key=m.customProgramCacheKey,stamp=key.call(m);
     cut.set(m,{planes:m.clippingPlanes,compile,key});
     // Light the exposed silhouette precisely at the moving clip plane.
     m.onBeforeCompile=function(shader,...args){
      compile.call(this,shader,...args);
      const anchor='#include <colorspace_fragment>';
      shader.fragmentShader=shader.fragmentShader.replace(anchor,anchor+`
       #if NUM_CLIPPING_PLANES > 0
        float edgeDistance=abs(dot(vClipPosition,clippingPlanes[0].xyz)-clippingPlanes[0].w);
        gl_FragColor.rgb+=vec3(.037,.51,1.)*exp(-edgeDistance*44.)+vec3(.46,.79,1.)*exp(-edgeDistance*161.);
       #endif
      `);
     };
     m.customProgramCacheKey=()=>stamp+'|seam-crossing';
     m.needsUpdate=true;
    }
    m.clippingPlanes=clipList;
  }
  const enter=f<114,home=enter||back;
  const normal=U.clone().negate();
  normal.y=enter?-.116:.289;
  const p=(home?start:end).clone().setY(1.);
  const q=enter?.014-.347*smooth(101,113,f):(back?-.254:-.325)+1.067*smooth(116,144,f);
  clip.set(normal,q-normal.dot(p)).normalize().applyMatrix4(scene.matrixWorld);
 }
 function blocker(){
  const g=new T.Group(),stone=new T.MeshStandardMaterial({color:0x303643,metalness:.26,roughness:.69});
  const caution=new T.MeshStandardMaterial({color:0xe49227,emissive:0xe75c0a,emissiveIntensity:.63});
  lane.add(g);
  const cube=new T.BoxGeometry(1,1,1);
  function block(m,x,y,z,w,h,d){const b=mesh(g,cube,m,0);b.position.set(x,y,z);b.scale.set(w,h,d);return b}
  block(stone,0,.118,0,1.46,.236,.125);block(stone,0,.033,0,1.54,.065,.24);
  block(caution,0,.239,0,1.44,.009,.088);
  for(let k=-3;k<=3;k++)block(caution,k*.195,.157,0,.059,.138,.13).rotation.z=-.52;
  return g;
 }
 const blocks=[blocker(),blocker()];
 function update(s){
  const {skill,clip:clipName,hand,t,f,camera}=s;
  const active=skill===2,side=/_Side$/.test(clipName),back=/_Back$/.test(clipName),shift=/_Shift$/.test(clipName),abort=/_Abort$/.test(clipName);
  const attack=!back&&!shift&&!abort;
  const clear=abort?102:attack?234:168;
  crop(s,active&&!abort&&f>=90&&f<144,back);
  lane.visible=active&&f>=30&&f<clear;
  begin(camera?.userData?.pxH||900);
  if(!lane.visible){finish();return}
  clock.value=t;
  const compress=attack?smooth(210,219,f):0,impact=attack?bell(f-215,5):0,travel=smooth(94,109,f)*(1-smooth(121,139,f));
  flare.value=impact+.39*travel;
  const dim=1-smooth(attack?217:clear-24,clear,f),focus=smooth(128,144,f),pale=back?1-smooth(113,134,f):1;
  const fade=abort?0:smooth(66,84,f)*dim*pale;
  const w=.5*(1-compress);
  // The trial locks the centre to clamp(player.y + .26, .5, 1.9).
  const height=(s.bandY??.5)+.5;
  const right=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion);
  const guards=[0,0];
  if(side||shift)guards[0]=smooth(side?76:126,side?84:138,f);
  if(shift)guards[1]=guards[0];
  if(abort||back)guards[0]=smooth(abort?57:101,abort?65:113,f);
  blocks.forEach((g,k)=>{
   const value=guards[k]*(1-smooth(clear-15,clear,f));
   g.visible=value>.001;
   if(!g.visible)return;
   const exit=abort||back;
   g.position.set(exit?0:k?.574:-.574,0,exit?span:span/2);
   g.rotation.y=exit?0:PI/2;g.scale.set(exit?.84:1,value*(exit?1.69:1),1);
   if(exit){
    const c=at(0,.719,span);
    for(const d of [-1,1]){
     const arm=right.clone().multiplyScalar(.156*d).addScaledVector(up,.156);
     const pair=[c.clone().sub(arm),c.clone().add(arm)];
     line(pair,amber,.123,value*.31,0);line(pair,amber,.056,value*1.89,0);
    }
   }
  });
  ground.visible=fade>.001;groundUniforms.light.value=fade*(.58+.42*focus);
  groundUniforms.lock.value=focus;groundUniforms.collapse.value=compress;
  groundUniforms.release.value=attack?smooth(215,233,f):0;
  railUniforms.light.value=fade*(.45+.55*focus)*(1-smooth(215,226,f));railUniforms.lock.value=focus;
  railUniforms.crush.value=attack?smooth(207,216,f):0;
  const curtain=height*(1-.98*(attack?smooth(215,224,f):0));
  rails.forEach((m,j)=>{m.visible=railUniforms.light.value>.001;m.scale.y=curtain/.75;m.position.set((j?1:-1)*w,.5*curtain+.32*height*(1-curtain/height),span/2)});
  crystalMat.uniforms.gain.value=dim;
  shard.count=0;
  const bolt=(a,b,c,d,gain,width=.011)=>{
    const path=new T.CubicBezierCurve3(a,b,c,d),dots=curve(43,k=>path.getPoint(k));
    line(dots,blue,width*2.8,gain*.46,.19);line(dots,aqua,width,gain*1.27,.18);
  };
  if(f<91){
   const q=smooth(30,40,f)*(1-smooth(70,91,f)),finger=s.rig?.getObjectByName('Index3L')?.getWorldPosition(V())||hand;
   const tip=at(-.053,1.51-.49*smooth(36,70,f),0);
   bolt(finger,finger.clone().addScaledVector(U,.08),tip.clone().addScaledVector(X,-.05),tip,q,.014);
   dot(finger,blue,.285,q,-1);dot(finger,white,.15,q,2.6);
  }
  // Both anchors stay put while the GLB performs its hidden root step.
  for(let i=0;i<2;i++){
   const {p,us}=gates[i],on=i?66:36;
   const appear=smooth(on,on+12,f),expand=smooth(on+8,on+30,f);
   const shut=abort?(1-smooth(78,99,f)):i&&back?(1-smooth(109,127,f)):attack?(1-smooth(210,222,f)):(1-smooth(144,165,f));
   const q=appear*shut;
   p.visible=q>.001&&!(i&&abort);
   if(!p.visible)continue;
   const z=i?span:0;
   const size=i?1-smooth(118,148,f):smooth(61,89,f)*(1-smooth(118,150,f));
   const breadth=(.016+expand*(.18+.286*size))*(1-.85*compress)*shut;
   p.position.set(0,.993,z);
   p.rotation.y=-.355;
   p.scale.set(1,.952,1);
   const hide=i?1-smooth(116,136,f):1;
   const cover=i?.8*hide+.17:.34+.57*size;
   us.breadth.value=breadth;us.gain.value=q*(.68+.32*hide);us.mask.value=cover;
   us.slice.value=i?-1.27:1.08-2.3*smooth(36,64,f);
   // Project the true escape axis into the camera plane. A side view of
   // the portal can never turn the arrow into an unreadable sliver.
   if(i){
    const axis=right.clone().multiplyScalar(X.dot(right)).addScaledVector(up,X.dot(up)).normalize();
    const across=right.clone().multiplyScalar(-axis.dot(up)).addScaledVector(up,axis.dot(right));
    const home=at(0,2.112+.012*sin(t*6),z);
    for(const dir of [-1,1]){
     const blocked=back?guards[0]:guards[dir<0?0:1];
     const power=q*(1-blocked)*(1-compress);
     const tip=home.clone().addScaledVector(axis,dir*(.168+.015*sin(t*7)));
     const pts=[-1,0,1].map(k=>tip.clone().addScaledVector(across,.085*k).addScaledVector(axis,-dir*.106*Math.abs(k)));
     line(pts,mint,.102,power*.32,0);line(pts,mint,.042,power*1.6,0);
    }
   }
   const ry=i?.52:.46;
   const floor=curve(83,k=>at(ry*sin(k*TAU),.025,z+.29*cos(k*TAU)));
   line(floor,blue,.035,.8*q,0);line(floor,edge,.008,q,0);
   for(let d=0;d<3;d++){
    const th=t*1.71+d*TAU/3;
    line(curve(24,k=>at((ry+.032)*sin(th+k),.025,z+.32*cos(th+k))),aqua,.014,1.26*q);
   }
   for(let j=0;j<197;j++){
    const [a,b,c,d,e,g,h]=rng[i*215+j],sign=j%2?1:-1;
    const age=frac(a+t*(.41+.54*c)),v=(d-.5)*1.88+.13*sin(age*PI+TAU*e);
    const amp=sin(PI*age)*q*smooth(on,on+24,f);
    const radius=(breadth*(1-v*v)+.036+age*g*.268);
    const x=sign*radius+.082*v+.052*sin(v*5.+t+2.39*i);
    const point=V(x,.993+.952*v,.058*cos(age*TAU+e*TAU)+.257*(c-.5)*age).applyAxisAngle(V(0,1,0),-.355);point.z+=z;
    const spot=at(point.x,point.y,point.z);
    if(j%4===0){
     const size=(.005+.039*pow(b,3))*amp;
     stub.position.copy(point);stub.rotation.set(d*TAU+t*3,h*TAU+2*t,b*TAU+t*2.8);
     stub.scale.set(size*.63,size*(1.3+.67*e),size*.38);stub.updateMatrix();shard.setMatrixAt(shard.count++,stub.matrix);
    }else{
     dot(spot,j%3?blue:edge,.012+.064*h,amp*(1.09+.81*g),j%17?.22:1.25);
     if(j%7===0)line([spot,spot.clone().addScaledVector(U,.064*(g-.5)).add(V(.04*sign,.063*h,0))],aqua,.005,.71*amp,0);
    }
   }
  }
  if(f>=100&&f<134){
   // A short parallax trail carries the star field from the first mouth
   // to the second. It folds back on itself if the landing is obstructed.
   const alive=smooth(100,108,f)*(1-smooth(119,133,f));
   const travelAt=v=>back?.76*smooth(100,114,v)*(1-smooth(113,128,v)):smooth(103,123,v);
   for(let j=0;j<104;j++){
    const [a,b,c,d,e,g,h]=rng[310+j],epoch=f+7.5*(a-.5);
    const place=v=>{
     const u=travelAt(v),theta=TAU*c+u*4.55,r=(.04+.36*d)*(.45+.56*sin(u*PI));
     return at(r*cos(theta),1.094+.113*sin(u*PI)+r*sin(theta),span*u);
    };
    const head=place(epoch),tail=place(epoch-1.43*b);
    const shine=alive*(.22+.72*h);
    if(head.distanceToSquared(tail)>.00001)line([tail,head],j%4?blue:edge,.007+.011*e,.89*shine,0);
    dot(head,j%5?blue:white,.014+.079*g,shine,.37);
   }
   const pulse=at(0,1.12,span*travelAt(f));
   dot(pulse,blue,1.19,1.19*alive,-1);dot(pulse,aqua,.38,.83*alive,1.31);
   if(!back&&f>=113){
    const k=smooth(113,118,f)*(1-smooth(126,134,f)),touch=s.elbow||hand;
    bolt(at(.16,1.29,span),at(.13,1.18,span-.057),touch,hand,.87*k,.017);
    dot(touch,blue,.54,k*1.98,-1);dot(touch,edge,.158,k,1.12);
   }
  }
  if(fade>.001){
   // World-space crossing cues. The side barrier prevents a misleading
   // "exit" on the left, but never slides the locked border itself.
   for(const k of [-1,1]){
    if(k<0&&side&&f>=78)continue;
    const light=fade*(1-compress)*(.53+.56*focus)*(1-guards[k<0?0:1]);
    if(light<.002)continue;
    for(let j=0;j<3;j++){
     const x=k*(.583+.117*j),y=.032,z=span/2;
     const a=light*(.81+.27*sin(6*t-j*1.29));
     const pts=[at(x-.065*k,y,z-.095),at(x+.037*k,y,z),at(x-.065*k,y,z+.095)];
     line(pts,mint,.042,a*1.69,0);line(pts,mint,.087,a*.34,0);
    }
   }
   const intens=fade*(.48+.64*focus);
   for(let k=0;k<93;k++){
    const [a,b,c,d,e,g]=rng[453+k],age=frac(a+t*(.48+.61*d)),h=pow(age,1.6);
    const point=at((k%2?1:-1)*(w+.08*(c-.5)),.042+.37*h*(.51+e),b*span);
    dot(point,a>.7?edge:blue,.017+.033*g,1.17*intens*sin(PI*age),.23);
   }
   if(f>=144&&attack&&f<210){
    const k=frac(t*1.86)*.25;
    for(const d of [-1,1]){
     const x=d*w;
     const p=at(x,.055,k),q=at(x,.055,span-k);
     line([p,q],edge,.012,1.48,0);dot(p,white,.092,1.44,1);dot(q,white,.092,1.44,1);
    }
    const q=at(0,1.14,span);
    if(f>190)bolt(hand,hand.clone().addScaledVector(U,-.09),q.clone().addScaledVector(X,-.203),q,smooth(190,204,f),.017);
   }
  }
  if(attack&&f>=210){
   const pinch=compress;
   for(let l=0;l<13;l++){
    const [a,b,c,d,e]=rng[561+l],y=.06+.96*a,dir=l%2?1:-1;
    const arc=curve(45,q=>at(dir*(w+.024*sin(q*34+TAU*b+26*t)+.057*(1-pinch)*sin(q*12+TAU*a)),.33+(y-.33)*(1-smooth(215,224,f))+.034*cos(q*22+TAU*d+t*15),span*q));
    line(arc,blue,.046,dim*(.36+.84*impact));line(arc,edge,.009,dim*(.94+impact));
   }
   line([at(0,.34,0),at(0,.34,span)],white,.046,impact*1.84,0);
   for(let k=0;k<181;k++){
    const [a,b,c,d,e,g,h]=rng[572+k],dir=k%2?1:-1;
    const life=smooth(210+5*a,232+2*b,f),amp=sin(life*PI)*dim;
    const point=V(dir*life*(.12+.94*b),.24+.57*h+.52*life*c-.53*life*life,span*d);
    const p=at(point.x,point.y,point.z);
    dot(p,c<.6?blue:edge,.029+.078*g,amp*1.59,.61);
    if(k%3===1){
      const size=(.007+.033*pow(g,2))*amp;
      stub.position.copy(point);stub.rotation.set(d*TAU+t*13,h*TAU+6*t,b*TAU+t*12.8);
      stub.scale.set(size*.67,size*(1.33+.67*e),size*.45);stub.updateMatrix();shard.setMatrixAt(shard.count++,stub.matrix);
    }
   }
  }
  shard.visible=shard.count>0;shard.instanceMatrix.needsUpdate=true;
  finish();
 }
 return {update};
};

// Reality stone, P3-03. The street surface stays intact under a hinged, two-sided relief.
// All landmarks use the trial's world coordinates, including both actual cut-throughs.
window.makeStreet=function(T,scene){
 'use strict';
 const {sin,cos,PI,max,min,abs,pow,sqrt}=Math,tau=2*PI;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const sat=x=>max(0,min(1,x)),fract=x=>x-Math.floor(x),soft=(a,b,v)=>{let t=sat((v-a)/(b-a));return t*t*(3-2*t)};
 const seed=i=>fract(16348.18345*sin(4.123+i*53.612));
 const root=new T.Group();root.name='P3-03 | 倒悬街景';scene.add(root);root.visible=false;
 const stream=window.makeStreams(T,root),{dot,line}=stream;
 const U={};for(const name of ['frame','rise','tilt','origin','dissolve','charge','blocked','sweep','lock','damage','hint'])U[name]={value:0};
 U.face={value:0};U.observer={value:camera.position};
 const common=`
 uniform float frame,rise,tilt,origin,dissolve,charge,blocked,sweep,lock,damage,hint;
 float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
 float noise2(vec2 p){vec2 k=floor(p),t=fract(p);t=t*t*(3.-2.*t);return mix(mix(hash(k),hash(k+vec2(1.,0.)),t.x),mix(hash(k+vec2(0.,1.)),hash(k+1.),t.x),t.y);}
 float b(float x){return exp(-x*x);}
 float sat(float x){return clamp(x,0.,1.);}
 vec3 red=vec3(.67,.015,.058),hot=vec3(1.,.49,.22),ice=vec3(.28,.92,1.);
 float hole(vec2 p){return min(length(vec2(p.x+.92,max(0.,p.y-.81)))-.51,max(abs(p.x-.85)-.49,abs(p.y-1.695)-.535));}
 `;
 function piece(name,g,v,f,order,add=false){
  const mat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:true,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,
    blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:common+v,fragmentShader:common+f});
  const m=new T.Mesh(g,mat);m.name='P3-03 | '+name;m.renderOrder=order;m.frustumCulled=false;root.add(m);return m;
 }
 // A single masonry mesh with two distinct openings, stone arches, parapets and cornices.
 const bevel=new T.Shape();bevel.moveTo(-2.1,0);bevel.lineTo(-1.43,0);bevel.lineTo(-1.43,.81);
 for(let j=1;j<=36;j++){const q=j*PI/36;bevel.lineTo(-.92-.51*cos(q),.81+.51*sin(q))}
 bevel.lineTo(-.41,0);bevel.lineTo(2.1,0);bevel.lineTo(2.1,2.46);bevel.lineTo(-2.1,2.46);bevel.closePath();
 const aperture=new T.Path();aperture.moveTo(.36,1.16);aperture.lineTo(.36,2.23);aperture.lineTo(1.34,2.23);aperture.lineTo(1.34,1.16);aperture.closePath();bevel.holes.push(aperture);
 // One painted enamel face on each side, with the native BoxGeometry UV orientation.
 const plate=document.createElement('canvas');plate.width=320;plate.height=1280;
 const pen=plate.getContext('2d');
 pen.font='bold 270px Georgia,"Times New Roman",serif';
 pen.fillStyle='#fff';pen.textAlign='center';pen.textBaseline='alphabetic';
 for(const [i,ch] of [...'XHYQ'].entries()){
   const m=pen.measureText(ch),h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent;
   pen.fillText(ch,160,192+294*i-h/2+m.actualBoundingBoxAscent,237);
 }
 U.letters={value:new T.CanvasTexture(plate)};U.letters.value.anisotropy=4;
 const P=[],N=[],K=[],UV=[];
 function merge(g,k){
  const {position,normal,uv}=g.attributes,nn=g.index?.count||position.count;
  for(let j=0;j<nn;j++){
   const l=g.index?g.index.getX(j):j;
   P.push(position.getX(l),position.getY(l),position.getZ(l));N.push(normal.getX(l),normal.getY(l),normal.getZ(l));K.push(k);UV.push(uv.getX(l),uv.getY(l));
  }g.dispose();
 }
 // 0 brick, 1 dressed stone, 2 iron, 3 brass, 4 enamel, 5 louver,
 // 6 recessed ember, 7 sill, 8 dark reveal, 9 corrugated door, 10 corner blocks.
 merge(new T.ExtrudeGeometry(bevel,{depth:.312,bevelEnabled:false}).translate(0,0,-.156),0);
 function box(x,y,z,w,h,d,k){merge(new T.BoxGeometry(w,h,d).translate(x,y,z),k)}
 function course(a,b,y,h,n,d,k=1){
  const w=(b-a)/n;
  for(let j=0;j<n;j++)box(a+(j+.5)*w,y,0,w-.006,h,d+.006*seed(237+j),k);
 }
 course(-2.1,-1.57,.135,.27,2,.388);
 course(-.27,2.1,.135,.27,8,.388);
 course(-2.13,2.13,2.443,.108,12,.43);
 course(-2.15,2.15,2.495,.045,12,.48,7);
 for(let j=0;j<6;j++){
   const x=-1.918+j*.768;
   box(x,2.506,0,.33,.105,.47,1);
   box(x,2.563,0,.358,.04,.494,7);
   box(x,2.39,0,.167,.178,.465,1);
   box(x,2.318,0,.12,.087,.42,1);
 }
 for(const s of [-1,1]){
  for(let j=0;j<8;j++)box(s*2.093,.158+j*.298,0,.045,.292,.32,j%2===0?10:1);
  box(s*1.23,2.361,0,1.75,.014,.324,6);
  // The rows of voussoirs continue through the entire depth of the arch.
  const x=-.92+s*.58;
  for(let j=0;j<4;j++)box(x,.10125+j*.2025,0,.14,.197,.386,1);
  box(x+s*.017,.146,0,.174,.29,.43,1);
  box(x+s*.008,.297,0,.156,.022,.432,7);
 }
 const count=15;
 for(let j=0;j<count;j++){
  const keystone=j===7,r=keystone?.713:.664+.006*seed(904+j);
  const a=j*PI/count+.004,b=(j+1)*PI/count-.004;
  const profile=new T.Shape();
  profile.moveTo(-.92-.51*cos(a),.81+.51*sin(a));
  for(const [q,d] of [[a,r],[b,r],[b,.51],[(a+b)*.5,.51]])profile.lineTo(-.92-d*cos(q),.81+d*sin(q));
  profile.closePath();
  const depth=keystone?.44:.393+.014*seed(178+j);
  merge(new T.ExtrudeGeometry(profile,{depth,bevelEnabled:false}).translate(0,0,-depth/2),1);
 }
 for(const x of [.308,1.392])for(let j=0;j<5;j++)box(x,1.267+.214*j,0,.104,.212,.37,1);
 course(.254,1.446,1.111,.098,6,.41);
 course(.254,1.446,2.284,.108,6,.389);
 // Reversible street dressing. Both scenes use the same drilled openings.
 for(const s of [-1,1]){
   const slab=(x,y,z,w,h,d,k)=>box(x,y,s*z,w,h,d,k);
   const cable=(path,r=.011)=>{
    const pts=path.map(([x,y])=>V(x,y,.188*s));
    const curve=new T.CurvePath();
    let prev=pts[0];
    for(let j=1;j<pts.length-1;j++){
     const o=pts[j],a=o.clone().lerp(pts[j-1],min(.45,.051/o.distanceTo(pts[j-1]))),
       b=o.clone().lerp(pts[j+1],min(.45,.051/o.distanceTo(pts[j+1])));
     curve.add(new T.LineCurve3(prev,a));curve.add(new T.QuadraticBezierCurve3(a,o,b));prev=b;
    }
    curve.add(new T.LineCurve3(prev,pts.at(-1)));
    merge(new T.TubeGeometry(curve,max(10,pts.length*6),r,7,false),2);
   };
   for(const n of [0,.037]){
    cable([[-2.06,2.27+n],[-1.528+n,2.27+n],[-1.528+n,1.505+n],[-.237-n,1.505+n],[-.237-n,2.27+n],[.18,2.27+n]]);
    cable([[-.41,1.505+n],[-.022+n,1.505+n],[-.022+n,.984+n],[1.47+n,.984+n],[1.47+n,1.18+n],[1.94,1.18+n]]);
    cable([[1.966,1.27+n],[1.521+n,1.27+n],[1.521+n,2.081-n],[1.839+n,2.081-n],[1.839+n,2.263-n],[2.057,2.263-n]]);
   }
   cable([[-.021,1.105],[-.021,.03]],.015);
   cable([[1.872,2.1],[1.872,1.425],[1.677,1.425],[1.677,1.894]]);
   for(const [x,y] of [[-1.349,1.485],[-.126,1.426],[1.798,1.749]]){
    slab(x,y,.198,.131,.175,.081,2);slab(x,y,.244,.111,.146,.015,10);
    slab(x,y+.04,.254,.053,.021,.01,3);
   }
   for(const [x,y] of [[-1.51,1.811],[-.258,1.849],[.002,1.208],[1.54,1.729],[-.02,.42]])slab(x,y,.197,.094,.019,.032,3);
   for(const [l,r,h,ht,grille] of [[-1.435,-.92,1.717,.442,false],[-.828,-.336,1.717,.442,false],[-.19,.171,1.683,.471,true],[1.533,1.959,.306,.748,true]]){
    const w=r-l,c=(l+r)/2,m=h+ht/2;
    slab(c,m,.165,w,ht,.018,8);
    for(const x of [l,r,c])slab(x,m,.181,.023,ht,.048,2);
    for(const y of [h,h+ht])slab(c,y,.189,w+.068,.059,.094,1);
    slab(c,h+.032,.205,w+.087,.014,.105,7);
    if(grille){
     for(let j=1;j<8;j++)slab(l+j*w/8,m,.184,.011,ht-.043,.021,2);
     for(let j=1;j<6;j++)slab(c,h+ht*j/6,.183,w,.012,.015,2);
    }else for(let j=0;j<12;j++)
     merge(new T.BoxGeometry(w-.026,.026,.025).rotateX(-s*.51).translate(c,h+.051+j*.031,s*.179),5);
   }
   // Rolled shop door beneath the upper aperture.
   slab(.813,.45,.202,1.108,.9,.033,9);
   for(const x of [.238,1.389]){
    slab(x,.45,.214,.055,.90,.066,2);
    for(const y of [.056,.786])slab(x,y,.225,.069,.084,.081,10);
   }
   slab(.813,.911,.207,1.236,.111,.12,2);
   slab(.813,.967,.224,1.274,.026,.153,7);
   slab(.813,.859,.21,1.145,.009,.04,6);
   // Aged enamel placard on two offset brackets, rim stock and brass rivets.
   const cx=-1.812,cy=1.321,w=.407,h=1.642;
   for(const x of [cx-.111,cx+.111])slab(x,cy,.193,.039,h+.137,.058,2);
   slab(cx,cy,.228,w,h,.062,4);
   for(const side of [-1,1]){
    slab(cx+side*(w*.5-.009),cy,.263,.021,h,.046,3);
    slab(cx,cy+side*(h*.5-.009),.26,w+.026,.026,.063,3);
    for(const y of [cy-.719,cy,cy+.719])merge(new T.SphereGeometry(.013,9,6).translate(cx+side*(w*.5-.009),y,.286*s),7);
   }
 }
 const geo=new T.BufferGeometry();
 for(const [name,a,n] of [['position',P,3],['normal',N,3],['kind',K,1],['uv',UV,2]])geo.setAttribute(name,new T.Float32BufferAttribute(a,n));
 const wall=piece('老街砖墙 · XHYQ',geo,`
  attribute float kind;varying float code;varying vec3 rest,nrm,wp;varying vec2 detail;
  void main(){
   code=kind;rest=position;detail=uv;
   float a=tilt;
   float z=position.z*(.032+.968*rise);
   vec3 p=vec3(position.x,position.y*cos(a)-z*sin(a)+.024*(1.-rise),position.y*sin(a)+z*cos(a)+origin);
   nrm=vec3(normal.x,normal.y*cos(a)-normal.z*sin(a),normal.y*sin(a)+normal.z*cos(a));
   wp=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`,`
  varying float code;varying vec3 rest,nrm,wp;varying vec2 detail;
  uniform sampler2D letters;
  uniform float face;uniform vec3 observer;
  float rect(vec2 p,vec2 c,vec2 h){vec2 d=abs(p-c)-h;return max(d.x,d.y);}
  void main(){
   if(dot(observer-wp,nrm)<0.)discard;
   vec2 p=rest.xy;
   float t=frame/60.;
   float r=hole(p);
   // A continuous soft front erases incoming masonry, fixtures and the sign together.
   float turbulence=noise2(vec2(p.x*3.6+.6*t,p.y*3.9-1.3*t));
   float tongue=noise2(10.*p+vec2(-1.,-3.)*t+2.1*turbulence);
   float edge=2.92-3.57*dissolve-.226*p.x+.12*sin(4.7*p.x+2.43*t)+.34*(turbulence-.5)+.14*(tongue-.5);
   float dist=mix(1.,edge-p.y,smoothstep(0.,.14,dissolve));
   float alpha=face*smoothstep(-.105,.082,dist);
   if(alpha<.006)discard;
   vec3 nn=normalize(nrm);
   vec2 q=p+rest.z*vec2(abs(nn.x),abs(nn.y));
   float fine=noise2(q*198.3),salt=noise2(q*84.6),fleck=noise2(q*39.4);
   float crag=.35*salt+.26*fine+.39*fleck;
   float stain=noise2(q*vec2(14.,2.65)+.67*crag);
   float grain=clamp(.58+.61*crag+.23*stain+.22*(fine-.5),.51,1.37);
   float bevel=1.-smoothstep(.004,.049,min(min(detail.x,1.-detail.x),min(detail.y,1.-detail.y)));
   float lit=.83+.59*max(0.,nn.y)+.19*max(0.,-nn.x)-.52*max(0.,-nn.y)-.19*max(0.,nn.x);
   vec3 c;
   vec3 clay=vec3(.8,.075,.049),mortar=vec3(.117,.043,.054);
   if(code<.5){
    // Staggered handmade brick, pencil-thin mortar with a cool lower shadow.
    vec2 bricks=q*vec2(6.5,15.51)+.075*(crag-.5);
    bricks.x+=.5*mod(floor(bricks.y),2.);
    vec2 u=fract(bricks);
    float rand=hash(floor(bricks));
    vec2 dv=min(u,1.-u)*vec2(2.35,1.);
    float a=min(dv.x,dv.y);
    float aa=max(.014,min(.081,.35*fwidth(bricks.y)));
    float seam=smoothstep(.048-aa,.048+aa,a);
    float ridge=b((u.y-.908)*19.)+.38*b((u.x-.959)*37.);
    float worn=noise2(vec2(2.76,3.8)*p+vec2(.36*crag));
    float band=.38+.56*rand+.50*worn;
    float trim=min(min(rect(p,vec2(-.882,1.95),vec2(.56,.29)),rect(p,vec2(.0,1.91),vec2(.21,.281))),
       min(rect(p,vec2(-1.812,1.32),vec2(.22,.83)),rect(p,vec2(.8,.427),vec2(.646,.555))));
    float shadow=min(min(trim,2.39-p.y),min(r-.092,p.y-.249));
    float ao=.47+.53*smoothstep(-.015,.076,shadow);
    c=mix(mortar,vec3(.45,.097,.091)*band+vec3(.10,.029,.028)*ridge,seam)*grain*ao;
    c+=vec3(.24,.023,.02)*(1.-smoothstep(.03,.19,worn));
    float vein=max(b((p.y-2.329)*25.),max(.64*b((p.y-.32)*28.),.82*b((p.y-1.099)*22.)));
    c+=vec3(1.,.018,.022)*vein*(.26+.92*(1.-seam))*(.42+.37*sin(4.*p.x+t)+.26*crag);
    if(abs(rest.z)<.155)c=mix(c*.64,vec3(.28,.195,.175)*grain,.69);
   }else if(code<1.5||code>9.5||abs(code-7.)<.5){
    float block=hash(floor(p*vec2(4.49,4.1)));
    vec3 stone=mix(vec3(.24,.157,.164),vec3(.68,.465,.359),crag+.19*(stain-.5));
    c=stone*grain*(.68+.19*block+.30*bevel);
    if(code>9.5)c*=vec3(.68,.49,.48);
    if(abs(code-7.)<.5)c+=vec3(.12,.084,.054);
    if(code<1.5&&min(r,.31-p.y)<.22&&p.x<-.26){
      vec2 v=p-vec2(-.92,.81);
      float faceEdge=abs(length(v)-.654);
      if(p.y>.81)c+=vec3(.111,.079,.054)*b(faceEdge*80.);
      c*=.85+.34*hash(vec2(floor((atan(v.y,v.x)+.001)*15./3.141593),floor(min(p.y,.81)*4.94)));
    }
   }else if(code<2.5){
    c=(vec3(.166,.125,.135)+.16*bevel+vec3(.11,.04,.024)*stain)*grain;
   }else if(code<3.5){
    c=vec3(.59,.337,.162)*grain*(.69+.28*bevel)+.12*max(0.,nn.y);
   }else if(code<4.5){
    float ink=texture2D(letters,detail).a*step(.8,abs(nn.z));
    float scuff=smoothstep(.76,.89,.66*fine+.34*crag);
    vec3 paint=vec3(.37,.053,.041)*grain+vec3(.064,.016,.023)*stain;
    c=mix(paint,vec3(1.22,.958,.674)*(.932+.15*crag-.45*scuff),ink);
    c+=vec3(.38,.23,.13)*scuff*(1.-ink);
   }else if(code<5.5)c=vec3(.185,.146,.15)*grain;
   else if(code<6.5)c=vec3(.99,.035,.041)*(.42+.42*fleck+.26*sin(p.x*12.-t));
   else if(code<8.5)c=vec3(.062,.039,.056)*grain;
   else{
    float u=fract((p.y+.002*crag)*28.6),ridge=.59+.52*u+.12*sin(6.28*u);
    c=mix(vec3(.221,.154,.156),vec3(.395,.346,.333),stain)*grain*ridge*(.35+.65*smoothstep(.045,.174,u));
    c+=vec3(.2,.031,.024)*b((p.y-.37)*6.)*stain;
   }
   c*=lit;
   c+=vec3(.046,.057,.09)*max(0.,nn.y)+vec3(.032,.039,.064)*max(0.,-nn.x);
   c+=vec3(.001,.075,.142)*b(r*25.);
   c+=vec3(.43,.013,.025)*(b((abs(p.x)-2.069)*17.)*.4+b((p.y-.04)*7.)*.53+.23*damage*stain);
   // Markings remain on the street while it is still horizontal.
   float center=step(abs(abs(p.x)-.059),.014)+step(abs(abs(p.x)-1.74),.019);
   float dash=step(abs(abs(p.x)-.813),.024)*step(.46,fract(p.y*2.33));
   float crossing=step(abs(p.y-2.14),.169)*step(.35,fract(p.x*6.02));
   vec3 road=vec3(.215,.026,.054)*grain+vec3(.86,.154,.15)*(center+crossing+dash);
   c=mix(road,c,smoothstep(.083,.735,rise));
   c=mix(c,vec3(.41,.008,.054)+vec3(.47,.029,.017)*tongue,1.-smoothstep(-.05,.19,dist));
   gl_FragColor=vec4(c,alpha);
  }`,6);
 wall.material.depthWrite=true;
 // Red cast light and route projection. Surface illumination is world-locked.
 const pavement=piece('地面投影',new T.PlaneGeometry(6.8,5.8).rotateX(-PI*.5).translate(0,.015,1.76),`
  varying vec2 xz;void main(){xz=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,`
  varying vec2 xz;
  void main(){
   vec2 p=xz;float t=frame*.01666667,dz=p.y-origin;
   float x=abs(p.x),e=1.-smoothstep(2.04,2.62,x);
   float a=noise2(vec2(p.x*46.,p.y*210.));
   float bldg=hash(floor(vec2(p.x*12.+.29*a,dz*4.)));
   float foot=b(dz*9.4)*.45+b(dz*2.83)*(.25+.43*a);
   vec3 light=red*e*mix(.13,1.,smoothstep(.39,.53,abs(p.x+.92)))*(foot+.23*b(dz*.91)*bldg)+red*e*.14*b(dz*1.34);
   float trail=smoothstep(-.08,.16,dz)*(1.-smoothstep(2.82,3.18,p.y));
   float lo=abs(p.x+.92),hi=abs(p.x-.85);
   float band=(1.-smoothstep(.42,.49,lo));
   float upper=b(hi*3.1);
   float arrow=fract(p.y*1.63+.77*lo-.99*t);
   float chevron=b((arrow-.5)*12.)*(1.-smoothstep(.19,.25,lo));
   vec3 guide=mix(ice,vec3(1.,.42,.05),blocked);
   float rim=b((lo-.495)*59.)+b((x-2.116)*67.);
   light+=hint*trail*(guide*(band*(.069+.082*a)+.83*rim+.49*chevron+.17*upper)+red*.1*e*(1.-band));
   float k=step(.6,fract(p.y*2.46-1.37*t));
   light+=hint*trail*red*e*step(.54,lo)*k*b((hi-.478)*47.)*.42;
   light*=.82+.18*a;
   light+=vec3(.32,.009,.025)*e*smoothstep(.394,.54,abs(p.x+.92))*b(dz*12.)*(.62+.32*a);
   gl_FragColor=vec4(light,charge);
  }`,3,true);

 const inside=(x,y)=>Math.hypot(x+.92,max(0,y-.81))<.534||abs(x-.85)<.508&&abs(y-1.695)<.55;
 // Temporary amber barriers replace the route lights if the passage is obstructed.
 const pos=[],idx=[];
 function block(x,y,w,h){
  const g=new T.BoxGeometry(w,h,.114).translate(x,y,1.58);
  const first=pos.length/3;pos.push(...g.attributes.position.array);
  for(const n of g.index.array)idx.push(n+first);
  g.dispose()
 }
 for(let j=-6;j<=6;j++){
  const x=j*.428,h=x>.28&&x<1.55?2.25:.58+.31*seed(491+j);
  block(x,h/2,.398,h);

 }
 const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setIndex(idx);
 const barriers=piece('断路路障',bg,`
 varying vec3 p;
 void main(){p=position;p.y*=blocked;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}
 `,`
 varying vec3 p;
 void main(){
  float stripe=step(.5,fract((p.x+p.y*.69)*6.1));
  float band=step(.355,p.y)*step(p.y,.546)+step(1.64,p.y)*step(p.y,1.92);
  vec3 c=vec3(.15,.145,.173)+vec3(.11,.13,.14)*noise2(p.xy*49.)+hot*.14;
  c=mix(c,mix(vec3(.04),vec3(1.,.61,.071),stripe),band);
  c+=vec3(1.,.58,.17)*(b((p.y-.554)*184.)+b((p.y-1.924)*184.));
  gl_FragColor=vec4(c,.87*blocked);
 }`,9);
 const red=[.81,.009,.051],bright=[.94,.154,.09],teal=[.18,.89,1],amber=[1,.47,.03];
 const strip=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 function update(s){
  const {f,t}=s,abort=/Cancel/.test(s.clip),lo=abort?204:318,hi=lo+54;
  root.visible=s.skill===3&&f>=31&&f<hi;
  if(!root.visible)return;
  const frac=sat((f-lo)/50),lock=soft(124,150,f),fold=soft(56,150,f);
  const onset=soft(32,59,f),charge=onset*(1-soft(lo,lo+26,f)),hint=lock*(1-soft(lo-2,lo+1,f));
  const sweep=abort?0:sat((f-258)/60);
  const z=.86+sweep*(s.barrier?(s.barrier.z-.86)*60/32:2.26);
  // The lower arch crosses the highlighted escape lane on frame 290.
  const flip=s.barrier?.x>0?-1:1;
  root.scale.x=flip;
  root.position.x=s.barrier?(s.barrier.x+.92*flip)*soft(150,190,f):0;
  U.observer.value=s.camera.position.clone().sub(root.position).multiply(root.scale);
  const damage=abort?0:soft(244,258,f)*(1-soft(314,318,f));
  const blocked=abort?soft(168,198,f)*(1-soft(216,228,f)):0;
  const tilt=PI*.5*(1-fold),cs=cos(tilt),sn=sin(tilt);
  const section=(x,y,d=0)=>V(x,cs*y-sn*d+.024*(1-fold),z+sn*y+cs*d);
  Object.entries({frame:f,rise:fold,tilt,origin:z,dissolve:frac,charge,blocked,sweep,lock,damage,hint}).forEach(([key,v])=>U[key].value=v);
  U.face.value=onset;
  wall.visible=frac<1&&onset>0;pavement.visible=charge>.001;barriers.visible=blocked>.005;
  stream.begin(s.camera.userData.pxH||900);
  const guide=blocked>.43?amber:teal;
  function light(ps,c,w,k,tip=0){if(k<.002)return;line(ps,c,w,k,tip);line(ps,c,w*4.8,k*.205,tip)}
  // The slab outline lags the fold for a fraction of a second when it is still flat.
  const d=.158*fold+.009;
  const gate=(x,y,sign)=>section(x,y,d*sign);
  for(const side of [-1,1]){
   const point=(x,y)=>gate(x,y,side);
   light([point(-2.1,.02),point(-2.1,2.46),point(2.1,2.46),point(2.1,.02)],red,.026,charge*(1.-.96*fold));
   light([point(-2.1,.017),point(-1.43,.017)],red,.034,charge*.43);
   light([point(-.41,.017),point(2.1,.017)],red,.034,charge*.43);
   const arch=[point(-1.43,.008),...strip(28,u=>point(-.92-.51*cos(u*PI),.81+.51*sin(u*PI))),point(-.41,.008)];
   const windowPath=[point(.36,1.16),point(1.34,1.16),point(1.34,2.23),point(.36,2.23),point(.36,1.16)];
   for(const ps of [arch,windowPath]){
    light(ps,lock>.6?guide:bright,.015,charge*(.48+.4*fold+.39*lock)*(1-soft(lo,lo+7,f)));
   }

  }
  // A moving hinge and four strands growing from the reality stone.
  const long=2.1*soft(31,58,f);
  if(f<lo){
   for(let j=0;j<4;j++){
    const spread=j%2===0?-1:1,y=j<2?.021:2.447,go=soft(31,61,f);
    const end=section(spread*long,y,.013),start=s.gem||s.hand;
    const weight=go*(1-.79*soft(142,183,f))*(1-soft(abort?180:256,abort?204:279,f));
    if(weight>.002){
     const stroke=u=>start.clone().lerp(end,u).addScaledVector(V(.053*sin(21*u+4*t+j),.3+.049*sin(11*u+5*t+j),.067*cos(17*u+t)),sin(PI*u));
     light(strip(47,stroke),red,.018,weight*.81,.19);
     for(let h=0;h<24;h++){
      const q=fract(h*.711+j*.27+t*1.23);
      dot(stroke(q),bright,.028+.023*sin(q*PI),weight*1.4*sin(q*PI),.27);
     }
    }
    dot(end,red,.52,.87*charge*(1-fold),-1);
   }
   // Feed in a disturbed, bright crease first. Fine red threads recede at lock.
   for(let j=0;j<4;j++){
    const glow=onset*(1-soft(112,172,f));
    const stripPts=strip(89,u=>section((u-.5)*2*long,j?.059+.028*j+.048*sin(u*44+j+5*t)+.023*cos(u*95+t*9):.01,.009*fold));
    light(stripPts,red,.033,.93*glow,.05)
   }
   for(let j=0;j<10;j++){
    const weight=onset*(1-soft(133,159,f));
    const u=fract(j*.288+.481*t);
    if(weight>.001){
     const xp=(seed(j+29)*2-1)*2.07;
     const path=q=>section(xp+.145*sin(q*6+j+t)+.037*sin(29*q+j+4*t),2.46*(.85*u+.15*q),.053+.054*fold);
     line(strip(25,path),red,.025,weight*sin(PI*u),.28);dot(path(.96),bright,.12,weight,.48);
    }
   }
  }
  // World-space escape rails and distinct direction chevrons. The upper pair sits at flying height.
  if(hint>.002){
   for(const x of [-1.43,-.41,-2.116,2.116]){
    light([V(x,.028,z),V(x,.028,3.25)],guide,.015,.68*hint);
   }
   for(const x of [.36,1.34]){
    for(let j=0;j<9;j++){
     const dz=j*.274+.07;
     if(dz+z<3.2)line([V(x,1.16,z+dz),V(x,1.16,min(3.24,z+dz+.16))],guide,.017,.81*hint,0);
    }
   }
   for(const x of [-1.83,-.07,1.726])for(let j=0;j<3;j++){
    const dz=1.09+.72*j+fract(.985*t)*.36;
    if(dz<z+.19)continue;
    light([V(x-.084,.029,dz-.063),V(x,.029,dz+.023),V(x+.084,.029,dz-.063)],bright,.028,hint*.94);
   }
   if(blocked>.01)for(const [x,y,r] of [[-.92,.61,.21],[.85,1.69,.24]]){
    for(const sign of [-1,1])light([V(x-r,(y-r*sign)*blocked,1.654),V(x+r,(y+r*sign)*blocked,1.654)],amber,.035,blocked*1.37)
   }
  }
  for(let j=229;j<514&&f<lo+1;j++){
   const x=seed(293+j)*4.31-2.155,r=seed(2146+j),k=seed(4563+j),v=seed(6453+j),m=seed(9352+j);
   const age=fract(t*(.58+.41*v)+k),amp=sin(age*PI);
   const p=section(x+.071*cos(7*age+j),age*(j<320?2.58:.16+.23*r)+.017,.16*sin(7*t+j)*k);
   if(j<320&&inside(p.x,p.y))continue;
   if(j>=320){
    p.y+=age*(.18+.51*damage)*m;
    p.z+=.19*(r-.5)-damage*age*(.61+.44*k);
   }
   if(p.y>.009){
    dot(p,j%4?red:bright,.015+.069*v*v,charge*amp*(.24+k*.33)*(1-soft(lo-15,lo,f)),v>.95?.66:0);
    if(j%8===0&&f<lo-10)line([p,p.clone().add(V(.012*sin(t+j),.026+.069*k,-damage*.19))],red,.008,amp*.78*charge,0)
   }
   if(j>=320&&p.y<.51&&j%7===0)dot(p,red,.29+.43*m,.13*charge*amp,-1);
  }
  // The pressure wave draws a turbulent trail on the two outside edges and at street level.
  if(damage>.001){
   const momentum=damage*soft(258,268,f);
   for(let j=0;j<32;j++){
    const a=seed(j+873),b=seed(j+923),q=seed(j+3745),phase=t*6.45+j;
    const u=fract(q+t*1.34);
    const wake=x=>{
     const h=x*u;
     const z0=.036-(.4+b*.51)*h;
     const offset=.052*sin(phase-8*h)+.015*cos(17*h+j+t);
     return j<16?V((j%2===0?-1:1)*(2.087+.13*h+offset),.16+2.21*a+.08*sin(5*h+phase),z+z0):
      V(4*a-2+.064*sin(phase+4*h),.05+.14*h+.078*h*sin(6*h+phase),z+z0);
    };
    const k=momentum*sin(PI*u);
    light(strip(16,wake),red,.015,k*.69,.28);
    dot(wake(.87),bright,.098,k*.87,.17);
    for(let l=0;l<5;l++){
     const v=fract(phase*.33+.31*l);
     dot(wake(v),red,.29+q*.33,.104*k*sin(v*PI),-1);
    }
   }
  }
  stream.finish();
 }
 return {update};
};

// Advect the haze from the foot of the wall into a rising crimson wake.
(()=>{
'use strict';
const makeBaseStreet=window.makeStreet;
const {abs,sin,cos,PI,pow,max,min,floor,exp}=Math;
const sat=x=>max(0,min(1,x)),step=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const seed=i=>{const x=sin(237.37+i*154.919)*8419.31;return x-floor(x)};
// A bounded, deterministic plume simulation. Each new parcel has a fixed birth
// position at the hinge or moving outer corner and retains some forward inertia.
// The density field follows a world-space flow, so the reverse side and the road
// reflection are sampled from the same 3D noise under camera movement and scrubbing.
function smoke(T,scene){
 const N=48,texels=new Uint8Array(N*N*N*4);
 let k=930833;
 for(let i=0;i<texels.length;i++){k=(Math.imul(k,1664525)+1013904223)>>>0;texels[i]=k>>>24}
 const noise=new T.Data3DTexture(texels,N,N,N);
 noise.format=T.RGBAFormat;noise.type=T.UnsignedByteType;
 noise.minFilter=noise.magFilter=T.LinearFilter;noise.wrapS=noise.wrapT=noise.wrapR=T.RepeatWrapping;noise.needsUpdate=true;
 const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(2,2);
 g.setAttribute('position',base.attributes.position);g.setIndex(base.index);
 const attr=key=>{const a=new T.InstancedBufferAttribute(new Float32Array(480*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute(key,a);return a};
 const location=attr('centerRadius'),vital=attr('traits');
 const U={observer:{value:camera.position},noiseTex:{value:noise},time:{value:0},origin:{value:0},opacity:{value:0},phase:{value:0},target:{value:new T.Vector3()}};
 const mat=new T.ShaderMaterial({
   uniforms:U,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
   vertexShader:`
   attribute vec4 centerRadius,traits;
   varying vec3 wp;
   varying vec2 q;
   varying vec4 data;
   void main(){
    q=position.xy;data=traits;
    vec3 ar=normalize(vec3(modelViewMatrix[0].x,modelViewMatrix[1].x,modelViewMatrix[2].x));
    vec3 au=normalize(vec3(modelViewMatrix[0].y,modelViewMatrix[1].y,modelViewMatrix[2].y));
    wp=centerRadius.xyz+(ar*q.x+au*q.y*traits.z)*centerRadius.w;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(wp,1.);
   }`,
   fragmentShader:`
   uniform highp sampler3D noiseTex;
   uniform float time,origin,opacity,phase;
   uniform vec3 target,observer;
   varying vec3 wp;
   varying vec2 q;
   varying vec4 data;
   vec4 field(vec3 p){
     vec3 u=floor(p),f=fract(p);
     return texture(noiseTex,(u+f*f*(3.-2.*f)+.5)/48.);
   }
   float fog(vec3 p){
     vec4 n=field(p);
     p+=.94*(n.gba-.5);
     vec4 m=field(p*2.19);
     p+=(m.bga-.5)*.37;
     return .39*n.r+.29*m.r+.175*field(p*4.47).g+.096*field(p*9.35).r+.05*field(p*18.4).b;
   }
   void main(){
    float rr=dot(q,q);
    if(rr>=1. || wp.y<0.002)discard;
    float x=wp.x,y=wp.y,dz=wp.z-origin;
    // Feather at skin, road and both openings, even on the frame of contact.
    float arch=length(vec2(x+.92,max(0.,y-.81)))-.51;
    float upper=max(abs(x-.85)-.49,abs(y-1.695)-.535);
    float keep=mix(1.,smoothstep(-.12,.118,min(arch,upper)),phase);
    vec3 ray=normalize(wp-observer);
    vec3 toTarget=target-wp;
    vec3 nearTarget=toTarget-ray*max(0.,dot(toTarget,ray));
    float mask=.12+.88*smoothstep(.069,.26,length(nearTarget*vec3(1.,.52,1.)));
    if(keep<.008||mask<.008)discard;
    float lift=step(7.5,data.w);
    vec3 p=wp*vec3(2.92,3.35,3.24);
    p+=vec3(.39*sin(y*3.+time*.83)+.43*sin(2.7*dz-1.6*time),-.81*time,time*.37);
    p-=lift*vec3(3.11*time,2.2*time,-.54*time);
    p+=vec3(.13,-.19,.12)*data.w;
    vec4 curl=field(p*.82+vec3(.13*time,-.23*time,.15*time));
    float n=fog(p*(1.70-.58*lift)+(2.10+.32*lift)*(curl.gba-.5));
    float body=(1.-rr)*.28+n-.507;
    float density=smoothstep(-.021,.284,body)*(1.-smoothstep(.48,1.,rr));
    float thickness=opacity*data.x*density*keep*mask*smoothstep(.001,.078,y);
    if(thickness<.002)discard;
    float heat=clamp(data.y+.21*curl.r-(.16-.083*lift)*y-.13*abs(dz),0.,1.);
    float ember=1.-smoothstep(.075,.33,abs(body-.046));
    float ridges=clamp(1.9*(n-.4)+.64*curl.a-.27,0.,1.);
    vec3 soot=mix(vec3(.064,.007,.035),vec3(.226,.007,.052),ridges);
    vec3 color=mix(soot,vec3(.68,.011,.062),heat*(.22+.52*ember+.31*ridges));
    color+=vec3(.29,.023,.039)*pow(curl.r,3.)*(.35+heat);
    float tuft=1.-smoothstep(.0,.096,abs(n-.53));
    color+=lift*vec3(.28,.061,.085)*tuft*(.45+.55*curl.a)*heat;
    gl_FragColor=vec4(color,1.-exp(-thickness));
   }`
 });
 const mesh=new T.Mesh(g,mat);mesh.name='街区倒悬 · 贴地薄烟与回卷红烟';mesh.renderOrder=7;
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);

 // Parametric strips keep the finest veils continuous as the plume thins.
 const wisps=new T.PlaneGeometry(1,1,88,10);
 const trails=new T.InstancedBufferGeometry();
 trails.setAttribute('position',wisps.attributes.position);trails.setIndex(wisps.index);
 trails.setAttribute('uv',wisps.attributes.uv);trails.instanceCount=11;
 const plumeU={...U,clock:{value:0}};
 const silk=new T.Mesh(trails,new T.ShaderMaterial({
   uniforms:plumeU,transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
   vertexShader:`
    uniform float time,origin,clock;
    varying vec3 p;
    varying vec3 v;
    varying float seed;
    void main(){
     float j=float(gl_InstanceID),u=uv.x;
     seed=fract(sin(j*59.86+7.7)*4523.);
     float lane=j*3.94+3.35*time;
     float age=clock+2.-u*(20.+13.*seed);
     float sx=-2.+.393*j+.11*seed;
     float sy=2.92-.226*sx+.12*sin(4.7*sx+2.43*time)-age*.0714;
     // The trailing tail bends up and out, while the root tracks the cornice.
     vec3 center=vec3(sx+u*(2.68+1.16*seed)+.126*sin(10.*u+lane)+.055*cos(lane*1.56+24.*u),
       min(sy,2.49)+u*(.87+.53*seed)+.089*sin(12.*u+lane)-.052*sin(21.*u+lane*1.11),
       origin+.25-.32*u+.12*cos(13.*u+lane));
     vec3 axis=normalize(vec3(-.665,1.,.38*sin(6.*u+lane)));
     float size=(.49-.19*u)*(.97+.21*cos(12.*u+lane));
     p=center+axis*size*(uv.y*2.-1.);
     v=vec3(uv,age);
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
   fragmentShader:`
    uniform highp sampler3D noiseTex;
    uniform float time,opacity;
    varying vec3 p,v;
    varying float seed;
    void main(){
     vec3 shift=vec3(-time*1.43,-time*1.26,.25*time);
     vec3 q=(p+shift)*vec3(2.1,3.3,4.2)+seed*18.;
     vec4 n=texture(noiseTex,q/48.);
     vec4 m=texture(noiseTex,(q*2.54+2.*n.bag)/48.);
     vec4 warp=texture(noiseTex,(q*6.44+3.91*m.abr)/48.);
     float curl=v.y+.63*(n.r-.5)+.48*(m.g-.5)+.218*(warp.b-.5);
     float shape=smoothstep(.0,.25,v.y)*(1.-smoothstep(.75,1.,v.y));
     float ribbon=exp(-25.*(curl-.5)*(curl-.5));
     float dust=.5+.22*sin(35.*curl+m.r*6.)+.14*sin(56.*curl-n.b*9.)+.14*(warp.g-.5);
     float life=smoothstep(0.,8.,v.z)*(1.-smoothstep(37.,52.,v.z))*(1.-smoothstep(.24,1.,v.x));
     vec3 dye=mix(vec3(.29,.019,.047),vec3(.95,.117,.168),dust);
     gl_FragColor=vec4(dye,opacity*shape*life*ribbon*(.15+.30*dust)*(.34+.72*m.g)*(.53+.61*seed));
    }`
 }));
 silk.name='街区倒悬 · 顺风烟丝';silk.visible=false;silk.frustumCulled=false;silk.renderOrder=8;scene.add(silk);
 return function update(s,amount){
  const {f,camera,t}=s,stop=s.take.c===10?204:318;
  mesh.visible=amount>.001&&f>34&&f<stop+112;
  silk.visible=mesh.visible&&f>stop-2&&f<stop+95;
  plumeU.clock.value=f-stop;
  if(!mesh.visible)return;
  const travel=frame=>stop===204?.86:.86+(s.barrier?(s.barrier.z-.86)*60/32:2.26)*sat((frame-258)/60);
  const z=travel(f),sweep=stop===204?0:step(250,274,f);
  const folding=step(56,150,f);
  U.time.value=t;U.phase.value=step(90,146,f)*(1-step(stop+3,stop+27,f));
  U.opacity.value=amount*.63*step(34,64,f)*(1-step(stop+71,stop+112,f));
  U.origin.value=z;U.target.value.copy(s.player);U.target.value.y+=.26;
  const view=camera.matrixWorldInverse.elements,items=[];
  const add=(x,y,d,r,alpha,heat,stretch,id)=>{
   if(alpha>.003)items.push([x,y,d,r,alpha,heat,stretch,id,view[2]*x+view[6]*y+view[10]*d]);
  };
  // The slow undercurrent vents from broken asphalt, then lags behind the push.
  const fade=1-step(stop+2,stop+56,f);
  for(let j=0;j<76;j++){
   const a=seed(j+3),b=seed(j+153),c=seed(411+j),d=seed(503+j);
   const life=58+47*d,u=(f/life+c)%1,k=sin(PI*u);
   const side=j%2?1:-1;
   let x=4.12*(a-.5)*step(31,58,f)+.21*sin(u*4+j)+Math.sign(a-.5)*.17*u;
   const baseZ=travel(f-32*u),zz=baseZ*.69+z*.31+side*(.016+.24*b+.205*u)+.055*sin(u*6+j);
   const radius=(.236+.32*b+.18*u)*(.79+.23*folding+.32*sweep);
   add(x,.034+u*(.18+.23*d)+.036*sin(t*2+j),zz,radius, (.25+.25*c)*k*fade, .91-.38*u+.18*sweep,.54+.32*d, c*7);
  }
  // Two broken vortices climb the outside returns. Keep the centre line clear.
  for(let j=0;j<46;j++){
   const a=seed(j+1902),b=seed(j+1800),c=seed(j+2223),d=seed(j+2400);
   const u=(f/(92+48*c)+a)%1,k=sin(PI*u);
   const side=j%2?1:-1,v=step(51,118,f),height=u*(1.09+1.56*b)*v*step(55,130,f);
   const x=side*(2.032+.15*b+.27*u+.142*cos(7*u+j)+.038*sin(3*t+j));
   const zz=travel(f-32*u)+.13*sin(11*u+j)+.19*(d-.5)+.29*(1.-folding);
   add(x,.055+height,zz,(.27+.28*d+.185*u)*(.91+.29*sweep),(.219+.21*b)*k*fade*v,.87-.25*u+.18*sweep,.94+.41*c,7*d);
  }
  // Broken roofline. Sparse curls, strongest during the palm turn.
  for(let j=0;j<22;j++){
   const a=seed(j+5201),b=seed(j+4214),c=seed(j+502);
   const u=(f/(58+54*b)+a)%1,k=sin(PI*u),height=2.456*sin(folding*PI*.5);
   const x=(b-.5)*4.18+.17*cos(u*4+j);
   add(x,height+.39*u,travel(f-24*u)+2.46*cos(folding*PI*.5)+.25*(c-.5),.18+.28*c+.17*u,(.115+.19*sweep)*k*fade*step(70,134,f),.88-.4*u,.76+.29*c,6*b);
  }
  // The whole elevation gives way to one continuous moving smoke front.
  // Parcels start at different heights on both wall faces. The late currents
  // curl and travel farther to the right as they lose opacity and rise.
  if(f>stop-3){
   for(let j=0;j<312;j++){
    const i=j%26,layer=floor(j/26),a=seed(j+508),b=seed(j+1748),c=seed(j+2811),d=seed(j+3934);
    const sx=(i+.18+.64*c)/26*4.24-2.12;
    const sy=2.63-.235*layer+.145*(b-.5);
    const when=stop+(2.92-.226*sx-sy+.11*sin(4.7*sx+2.43*t))*14.01-4.8;
    const age=f-when;
    if(age<0)continue;
    const u=sat(age/(39+31*b)),drift=pow(u,1.32);
    const warm=step(0,4,age)*(1-step(.17,1.,u));
    const width=.223+.161*c+.094*u;
    const lean=sin(sx*4.1+sy*2.56);
    const x=sx+(1.32+1.52*a)*drift+u*(.21*sin(u*8+sy*3.2)+.16*lean);
    const y=sy+(.75+.92*d)*u+.16*u*cos(u*9+sx*3.3);
    const zz=z+(j%2?-1:1)*(.198+.12*d+u*.42*b)-.42*drift+.07*sin(6*u+sx*5.);
    const opening=Math.hypot(sx+.92,max(0,sy-.81))<.45||abs(sx-.85)<.445&&abs(sy-1.695)<.492;
    add(x,y,zz,width,warm*(opening?.15:.69)*(.63+.56*c)*(.078+.922*(1-step(.07,.49,u))),1.0-.69*u+.14*a,.92+.44*d,8+2.3*d);
   }
  }
  items.sort((a,b)=>a[8]-b[8]);
  for(let i=0;i<items.length;i++){
   const [x,y,d,r,alpha,heat,w,j]=items[i];
   location.setXYZW(i,x,y,d,r);vital.setXYZW(i,alpha,heat,w,j);
  }
  g.instanceCount=items.length;location.needsUpdate=vital.needsUpdate=true;
 };
}

window.makeStreet=(T,scene)=>{
 const base=makeBaseStreet(T,scene);
 const mist=smoke(T,scene);
 return {update(s){
   base.update(s);
   mist(s,s.skill===3?1:0);
 }};
};
})();

// 预览器会同时创建整套场景。实战仅装载当前招式，也让退场的烟雾退出矩阵遍历。
const skills=[];
let active;
scene.userData.endCast=()=>active?.group.userData.endCast?.();
function selectSkill(id){
 if(active&&active===skills[id])return active;
 if(active){
   active.group.userData.endCast?.();
   active.group.removeFromParent();
 }
 if(!skills[id]){
   const group=new T.Group();
   const build=[null,window.makeRing,window.makeSeam,window.makeStreet][id];
   skills[id]={group,main:build(THREE,group,skin),lens:id===3?window.makeRefraction(THREE,group,skin):null};
 }
 active=skills[id];
 scene.add(active.group);
 active.group.updateWorldMatrix(true,false);
 return active;
}
return (move,player)=>{
 const {clip,frame}=move;

 const take=takes.find(v=>v.clip===clip);
 if(!take)return null;
 const f=min(take.end,max(frame,take.start));
 sample(clip,f);

 const s={...state(take,f),...pose(take,f),camera,field:true,linked:true,rig,skin,player:player(),showPlayer:false,life:1};
 if(move.window)s.barrier=scene.worldToLocal(move.window.clone());
 s.tint=colors[s.index].clone();s.link=s.energy;
 const skill=selectSkill(s.skill);
 skill.main.update(s);
 skill.lens?.update({...s,index:2,energy:s.link*.66});
 return s;
};
}
