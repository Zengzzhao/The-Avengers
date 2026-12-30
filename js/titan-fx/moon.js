// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
// 月壳只依赖种子。让同一份脚本在 Worker 中生成数据，主线程只绑定缓冲区。
function titanMoonShape(){
 const {sin,cos,PI}=Math,TAU=2*PI;
const az=[-.254,1.68,3.87,TAU-.254];
function edge(j,r){
 const q=j%3*7.57;
 const teeth=.046*sin(31*r+q)+.026*sin(66*r-q)+.015*sin(139*r+q)+.007*cos(258*r+q);
 return az[j]+.18*sin(6.63*r+q)+teeth*(1.09-.62*r);
}
 return {az,edge};
}
function buildTitanMoon(W,N,M){
const {sin,cos,PI,pow,sqrt,abs,min,max,floor,exp,hypot}=Math,TAU=2*PI;
const {az,edge}=titanMoonShape();
const sat=x=>max(0,min(x,1)),E=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t)};
const sq=x=>x*x,bell=x=>exp(-x*x),lerp=(a,b,t)=>a+(b-a)*t;
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
function surface(){
 const S=W*W,rand=random(104127),field=new Float32Array(S),albedo=new Float32Array(S),raw=new Uint8Array(S*4);
 for(let layer=0;layer<(W>=512?9:6);layer++){
   const g=(4<<layer),n=g+2,base=new Float32Array(n*n);
   for(let i=0;i<base.length;i++)base[i]=rand()-.5;
   const amp=.055*pow(.55,layer),value=.48*pow(.86,layer);
   for(let v=0;v<W;v++){
    const yy=v*g/W,j=floor(yy),fy=yy-j,l=fy*fy*(3-2*fy);
    for(let u=0;u<W;u++){
     const xx=u*g/W,i=floor(xx),fx=xx-i,t=fx*fx*(3-2*fx);
     const k=i+j*n,q=lerp(lerp(base[k],base[k+1],t),lerp(base[k+n],base[k+n+1],t),l);
     const idx=u+W*v;field[idx]+=q*amp;albedo[idx]+=q*value;
    }
   }
 }
 function crater(x,y,r,depth){
   const rho=hypot(x,y),theta=Math.atan2(y,x),a=cos(theta),b=sin(theta);
   const cx=(x*.47+.5)*W,cy=(y*.47+.5)*W,R=r*.47*W;
   const aspect=max(.46,sqrt(max(0,1-sq(rho))));
   const l=floor(R*1.63)+2,grain=rand()*25;
   for(let j=max(0,floor(cy-l));j<=min(W-1,cy+l);j++)for(let i=max(0,floor(cx-l));i<=min(W-1,cx+l);i++){
    const px=(i-cx)/R,py=(j-cy)/R,dx=(px*a+py*b)/aspect,dy=-px*b+py*a;
    const s=sqrt(dx*dx+dy*dy);if(s>1.52)continue;
    const k=j*W+i,d=s*(1+.049*albedo[k]+.03*sin(dy*10+grain)*cos(dx*8-grain));
    const basin=1-E(.62,.994,d),rim=bell((d-1.014)/.145),peak=r>.095?.145*bell(d*6.3):0,apron=bell((d-1.13)/.25);
    const ray=apron*(.6+.4*cos(16*Math.atan2(dx,dy)+grain));
    field[k]=field[k]*(1-.78*basin)+r*depth*(.066*rim-.177*basin+peak+.037*ray);
    albedo[k]=albedo[k]*(1-.52*basin)+.27*rim+.15*ray-.24*basin+peak;
   }
 }
 for(const [x,y,r] of [[-.41,.39,.204],[.36,.48,.158],[.51,-.24,.21],[-.19,-.65,.144],[-.7,-.267,.093],[.03,.815,.095],[.59,.03,.076],[.79,.43,.108],[-.206,.13,.082],[.18,-.055,.065],[-.39,.38,.054],[-.667,.541,.122],[-.32,-.33,.085]])crater(x,y,r,1);
 for(let i=0;i<(W>=512?5900:480);i++){
  const a=rand()*TAU,d=sqrt(rand())*1.01;
  const r=.0024+pow(rand(),4.6)*(i<152?.064:.015);
  crater(cos(a)*d,sin(a)*d,r,.64+rand()*.52)
 }
 for(let p=0;p<S;p++){
  const k=4*p,dx=(field[min(S-1,p+1)]-field[max(0,p-1)])*W*.256,dy=(field[min(S-1,p+W)]-field[max(0,p-W)])*W*.256;
  raw[k]=255*sat(.5-.33*dx);raw[k+1]=255*sat(.5-.33*dy);
  raw[k+2]=255*sat(.48+albedo[p]*.63+.083*(rand()-.5));raw[k+3]=255*sat(.54+field[p]*5.4);
 }
 return {raw,field,height:(x,y)=>field[floor((x*.47+.5)*W)+W*floor((y*.47+.5)*W)]};
}
function section(j,relief){
 const pos=[],norm=[],face=[],cells=[],uv=[],flags=[];
 const cols=M+1;
 const add=(x,y,z,nx,ny,nz,u,v,s,t,side)=>{
   pos.push(x,y,z);norm.push(nx,ny,nz);uv.push(u,v);flags.push(s,t,side);return pos.length/3-1
 };
 function point(a,b,front){
   const r=sin(a*PI*.5),h=cos(a*PI*.5),begin=edge(j,r),end=edge(j+1,r),phi=lerp(begin,end,b);
   const x=cos(phi)*r,y=sin(phi)*r,L=relief.height(x,y),d=1+.87*L;
   const z=front?h*(.797+L)+.79*L:h*(-.487-L)+L*.79;
   const f=.15+.85*r*r*r;
   return [x*(1+(d-1)*f),y*(1+(d-1)*f),z,.798*x,.798*y,front?h:-h*1.4,x*.47+.5,y*.47+.5,min(b,1-b)*(end-begin)*r,r,0]
 }
 for(let front of [true,false]){
  const k=pos.length/3;
  for(let i=0;i<=N;i++)for(let m=0;m<=M;m++){
   const id=add(...point(i/N,m/M,front));
   if(i*m){
     let a=id-cols-1,b=id-1,c=id,d=id-cols;
     if(front)face.push(a,b,c,a,c,d);else face.push(a,c,b,a,d,c)
   }
  }
 }
 for(const b of [0,1]){
  const depth=W>=512?20:6;
  for(let n=0;n<=N;n++)for(let k=0;k<=depth;k++){
   const u=n/N,v=k/depth,p=point(u,b,true),q=point(u,b,false);
   const ang=edge(j+b,p[9]),sign=b?1:-1,d=sin(v*PI)*(.041*sin(p[9]*20.17+v*6+j)+.018*sin(p[9]*108-v*22));
   const idx=add(p[0]-sin(ang)*d,p[1]+cos(ang)*d,lerp(p[2],q[2],v),-sin(ang)*sign,cos(ang)*sign,0,p[9]*.847+.065,v*.81+.09,0,p[9],1+v);
   if(k*n){let a=idx-depth-2;face.push(a,idx-1,idx,a,idx,a+1)}
  }
 }
 // 在生成端完成中心化，主线程直接绑定传来的数组。
 const position=new Float32Array(pos),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<position.length;i++){
   const k=i%3;
   lo[k]=Math.min(lo[k],position[i]);hi[k]=Math.max(hi[k],position[i]);
 }
 const center=lo.map((v,k)=>(v+hi[k])*.5);
 for(let i=0;i<position.length;i++)position[i]-=center[i%3];
 return {position,center,normal:new Float32Array(norm),uv:new Float32Array(uv),
   vein:new Float32Array(flags),index:new Uint16Array(face)};
}
const relief=surface();
return {W,field:relief.field,raw:relief.raw,sections:[0,1,2].map(j=>section(j,relief))};
}

const titanMoonTerrain=(()=>{
 if(typeof document==='undefined'){
   self.onmessage=({data:compact})=>{
     const data=compact?buildTitanMoon(512,78,65):buildTitanMoon(1024,156,130);
     const buffers=data.sections.flatMap(part=>Object.values(part).filter(ArrayBuffer.isView).map(a=>a.buffer));
     self.postMessage(data,[data.field.buffer,data.raw.buffer,...buffers]);
     self.close();
   };
   return;
 }
 const url=document.currentScript?.src;
 let worker,ready,used=false;
 function prepare(compact){
   if(!url||worker||ready||used||typeof Worker==='undefined')return;
   try{
     worker=new Worker(url);
     worker.onmessage=e=>{ready=e.data;worker=null};
     worker.onerror=()=>{worker=null};
     worker.postMessage(compact);
   }catch{worker?.terminate();worker=null}
 }
 function take(){
   used=true;
   worker?.terminate();worker=null;
   // 禁用 Worker 或离线直接打开时仍有完整的三段落石。
   const data=ready||buildTitanMoon(128,28,24);
   ready=null;
   return data;
 }
 return {prepare,take};
})();

function* titanMoon(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
// 60 Hz. World-space bounds and the projected ruby are the original orbit trial's values.
(function(root){
 'use strict';
 const zones=[[-.18,2.84,1.2,3.05],[-2.84,-.96,-1.45,3.05],[-.18,2.84,-1.45,1.2]];
 const core=[1.34,1.30,2.125],drops=[384,432,480];
 const names=['P3_09_Moon','P3_09_Moon_Crack','F06_Hover'];
 const rows=[
  ['P3-09','走廊避让',0,242,'锁区后先找贯通街区的空带。走进两条浅蓝边线之间，等过三次冲击，趁手套失力反击。',{bodyShots:[648,682,714]}],
  ['moonCore','两击破心',1,322,'两发手心炮先后打中红色裂心。第一片阴影退去后可走近路，第二、三块仍按原定时间下落。',{shots:[276,318],crack:318}],
  ['moonAir','空中横移',0,304,'飞行时看同高度的投影。横移进入与地面相同的走廊，三块月岩都不会击中训练靶。',{air:true}],
  ['moonRise','升空受击',0,385,'只升高，不横移。第一落仍在训练靶正上方。落区沿高度贯通，单纯升空无法躲避。',{air:true,hit:384}],
  ['moonLeft','第二落受击',0,435,'左侧有两道亮边。第一块落在另一侧，只有第二块在自己的落区内造成一次受击。',{hit:432}],
  ['moonLast','第三落受击',0,482,'三道亮边对应最后一落。前两次冲击时训练靶仍然安全，第三块才会命中。',{hit:480}],
  ['moonLate','末刻失手',0,381,'第一发打出裂痕。第二发到达时首块已落地，无法再取消本次冲击。训练靶留在原走廊。',{shots:[276,384]}],
  ['moonWall','路障撤岩',0,407,'首落后北段被路障封住。左侧第二块撤去，绕行缺口随即打开，第三块的落点保持不变。',{wall:396}],
  ['moonCut','跨线清场',1,414,'击破首块后，手心炮命中本体使生命降至 1,500。未落月岩与危险投影同时清除，演示到响指准备段为止。',{shots:[276,318],crack:318,stop:414,end:491}],
  ['moonAbort','无路不起手',2,98,'开场就没有贯通走廊时，继续悬停。不开门、不落岩，保留本战施放机会。',{abort:true,end:179}]
 ];
 function events(t){
  if(t.abort)return [[0,'检查退路'],[56,'无贯通走廊'],[96,'保留机会']];
  const a=[[18,'空间'],[44,'现实'],[74,'力量'],[126,'半月出门'],[204,'三影同锁']];
  if(t.shots.length)a.push([276,'首击开裂']);
  if(t.crack)a.push([t.crack,'裂心击破']);
  if(t.key==='moonAir')a.push([328,'同高避让']);
  if(t.key==='moonRise')a.push([329,'垂直升高']);
  a.push([384,t.crack?'首落取消':t.key==='moonLate'?'落地后无效':t.hit===384?'第一落命中':'第一落']);
  if(t.stop)return [...a,[414,'余岩清除'],[446,'进入终局准备']];
  if(t.wall)a.push([396,'断路撤岩']);
  a.push([432,t.wall?'第二落取消':t.hit===432?'第二落命中':'第二落'],[480,t.hit===480?'第三落命中':'第三落'],[504,'卸力'],[564,'反击 5 秒'],[864,'回稳']);
  if(t.bodyShots)a.push([t.bodyShots[0],'手心炮反击']);
  if(t.hit)a.push([804,'脱战修复']);
  return a.sort((x,y)=>x[0]-y[0]);
 }
 root.stoneColors=['#b684ff','#56c6ff','#ff5368','#ffc761','#43efac','#fe913d'];
 root.takes=rows.map(([key,title,c,peak,note,other],i)=>{
  const t={key,i,title,c,peak,note,clip:names[c],start:0,end:923,skill:9,ids:[1,2,0],name:'碎月天倾',shots:[],...other};
  t.events=events(t);return t;
 });
 const glow=[[[0,0.04,0.24,0,0,0,0],[9,0,0,0,0,0,0],[18,0,0.78,0,0,0,0],[34,0,0.87,0,0,0,0],[44,0,0.84,0.59,0,0,0],[62,0,0.81,0.89,0,0,0],[74,0.61,0.78,0.9,0,0,0],[108,0.94,0.92,0.91,0,0,0],[126,0.68,0.75,0.72,0,0,0],[158,0.8,0.77,0.74,0,0,0],[184,0.82,0.86,0.84,0,0,0],[204,0.72,0.8,0.78,0,0,0],[299,0.87,0.91,0.84,0,0,0],[368,0.92,0.9,0.88,0,0,0],[384,1,1,1,0,0,0],[412,0.68,0.69,0.65,0,0,0],[432,1,0.97,0.94,0,0,0],[459,0.67,0.64,0.61,0,0,0],[480,1,0.98,0.96,0,0,0],[504,0.31,0.28,0.21,0,0,0],[512,0.77,0.68,0.59,0,0,0],[518,0.25,0.17,0.11,0,0,0],[522,0.3,0.2,0.14,0,0,0],[528,0,0,0,0,0,0],[564,0,0,0,0,0,0],[864,0,0,0,0,0,0],[895,0,0,0,0,0,0],[906,0,0,0,0,0,0],[924,0.04,0.24,0,0,0,0]],[[0,0.04,0.24,0,0,0,0],[9,0,0,0,0,0,0],[18,0,0.78,0,0,0,0],[34,0,0.87,0,0,0,0],[44,0,0.84,0.59,0,0,0],[62,0,0.81,0.89,0,0,0],[74,0.61,0.78,0.9,0,0,0],[108,0.94,0.92,0.91,0,0,0],[126,0.68,0.75,0.72,0,0,0],[158,0.8,0.77,0.74,0,0,0],[184,0.82,0.86,0.84,0,0,0],[204,0.72,0.8,0.78,0,0,0],[299,0.87,0.91,0.84,0,0,0],[318,0.72,0.76,0.42,0,0,0],[368,0.92,0.9,0.88,0,0,0],[384,0.54,0.51,0.39,0,0,0],[412,0.68,0.69,0.65,0,0,0],[432,1,0.97,0.94,0,0,0],[459,0.67,0.64,0.61,0,0,0],[480,1,0.98,0.96,0,0,0],[504,0.31,0.28,0.21,0,0,0],[512,0.77,0.68,0.59,0,0,0],[518,0.25,0.17,0.11,0,0,0],[522,0.3,0.2,0.14,0,0,0],[528,0,0,0,0,0,0],[564,0,0,0,0,0,0],[864,0,0,0,0,0,0],[895,0,0,0,0,0,0],[906,0,0,0,0,0,0],[924,0.04,0.24,0,0,0,0]]];
 const sat=x=>Math.max(0,Math.min(1,x)),smooth=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
 function gems(t,f){
  if(t.abort||t.stop&&f>=t.stop)return [0,0,0,0,0,0];
  const points=glow[t.crack&&f>=t.crack?1:0],g=f;
  let j=1;while(j<points.length-1&&g>points[j][0])j++;
  const a=points[j-1],b=points[j],u=smooth(a[0],b[0],g);
  return a.slice(1).map((v,i)=>v+(b[i+1]-v)*u);
 }
 function path(T,t,f){
  if(t.live&&t.at)return t.at(f);
  const e=(a,b)=>smooth(a,b,f),V=(x,y,z)=>new T.Vector3(x,y,z),k=t.key,ret=e(566,673);
  if(t.abort)return V(-.58-.16*e(15,77),0,2.28-.73*e(10,97));
  if(k==='moonCore'||k==='moonCut')return V(-.56+1.12*e(325,407),0,2.62-.61*e(330,437));
  if(k==='moonAir')return V(-2.12+1.56*e(209,332),.71+.065*Math.sin(f*.031),1.86-.64*e(228,343));
  if(k==='moonRise')return V(.85-1.39*e(453,566),.69+.70*e(240,330)-.81*e(384,414),2.14+.17*e(384,405));
  if(k==='moonLeft')return V(-1.9+.54*e(433,465)+.79*e(491,584),0,1.48+.12*e(432,454));
  if(k==='moonLast')return V(1.55+.32*e(480,505)-1.11*ret,0,.62+.28*e(480,506)+.82*ret);
  if(k==='moonLate')return V(-.57,0,2.41-.24*e(179,252));
  if(k==='moonWall')return V(-.56-.79*e(399,462),0,1.97-1.98*e(287,459));
  return V(.78-1.35*e(229,337),0,2.39-.86*e(253,370)-.68*ret);
 }
 root.MoonPlan={zones,core,drops,gems,path,smooth,sat};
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
 const {start,end,clip,key,skill}=row,t=f/60,u=sat((f-start)/(end-start));
 const gems=MoonPlan.gems(row,f),energy=max(...gems);
 const active=!row.abort&&!(row.stop&&f>=row.stop);
 const falls=MoonPlan.drops.map((a,i)=>active&&!(i===0&&row.crack&&f>=row.crack)&&!(i===1&&row.wall&&f>=row.wall));
 const shock=falls.reduce((v,on,j)=>v+(on&&f>=MoonPlan.drops[j]?Math.exp(-(f-MoonPlan.drops[j])*.092):0),0);
 const attack=active?.26*bell(f-124,15)+.31*bell(f-204,6)+.44*bell(f-(row.crack||-88),6)+.88*shock:0;
 return {take:row,skill,clip,route:key,f,t,u,gems,attack,shock,energy,index:1,hidden:false,transit:0,active,falls,
   gate:active?smooth(36,108,f)*(1-smooth(453,506,f)):0,weak:active&&f>=564&&f<864};
}
function pose(take,f){
 const rocks=gemIds.map(read),norm=normals(),palm=pos('HandL'),elbow=pos('ForearmL'),chest=pos('Chest'),head=pos('Head'),hip=pos('Hips');
 const hand=rocks[0].clone().lerp(rocks[1],.5).lerp(rocks[3],.29);
 const gem=rocks[take.ids[0]??0],hub=hip.clone().lerp(chest,.226);
 const center=hand.clone().add(V(.09,.04,.04));
 return {rocks,norm,palm,elbow,chest,head,hip,hand,gem,hub,center};
}
// Relief is seeded once. Every frame deforms three rigid crusts, never a flat lunar sprite.
(function(root){
'use strict';
const {PI,sin,cos,pow,sqrt,abs,min,max,floor,exp,hypot}=Math,TAU=2*PI;
const {zones,drops,core,smooth:E,sat}=MoonPlan;
const sq=x=>x*x,bell=x=>exp(-x*x),lerp=(a,b,t)=>a+(b-a)*t;
function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
const {az,edge}=titanMoonShape();
function surface(T){
 const {W,field,raw,sections}=titanMoonTerrain.take();
 const tex=new T.DataTexture(raw,W,W,T.RGBAFormat);
 tex.needsUpdate=true;tex.generateMipmaps=true;tex.minFilter=T.LinearMipMapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;
 return {tex,sections,height:(x,y)=>field[floor((x*.47+.5)*W)+W*floor((y*.47+.5)*W)]};
}
function section(T,j,relief){
 const {index,center,...attributes}=relief.sections[j];
 const geo=new T.BufferGeometry();
 for(const [name,data] of Object.entries(attributes))geo.setAttribute(name,new T.BufferAttribute(data,name==='uv'?2:3));
 geo.setIndex(new T.BufferAttribute(index,1));
 return {geo,center:new T.Vector3(...center)};
}
const terrainVert=`
 uniform mat4 localMesh;attribute vec3 vein;
 varying vec3 N,W,F,P,localPoint;
 varying vec2 st;
 void main(){
  st=uv;F=vein;
  W=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(modelMatrix)*normal);
  localPoint=(localMesh*vec4(position,1.)).xyz;P=position;
  gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);
 }`;
const terrainFrag=`
 uniform sampler2D lunar;
 uniform float spread,glow,press,clock,burn,brittle,emerge,apertureR;
 varying vec3 N,W,F,P,localPoint;varying vec2 st;
 float sq(float x){return x*x;}
 float belt(float x){return exp(-x*x);}
 float h(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 void main(){
  if(emerge<.999){
    float aperture=length(localPoint.xy-vec2(0.,3.13));
    if(aperture>apertureR)discard;
  }
  vec4 z=texture2D(lunar,st);
  float rough=n(st*38.)*.47+n(st*87.)*.27+n(st*203.)*.16+n(st*427.)*.1;
  float ash=n(st*12.+13.)*.52+rough*.48;
  if(burn>0.&&ash+.14*(z.b-.5)<burn)discard;
  vec3 view=normalize(cameraPosition-W);
  vec3 normal=normalize(N+(vec3(z.rg-.5,0.)*2.48)*(.79+.19*z.b));
  vec3 l=normalize(vec3(-.74,.81,.335));
  float lambert=max(0.,dot(normal,l));
  float grazing=1.-clamp(dot(view,normal),0.,1.);
  float ridge=clamp(.35+z.a*.61+(rough-.56)*.38,.1,1.);
  float terra=smoothstep(.35,.57,z.b+.17*(ash-.55));
  vec3 rock=mix(vec3(.215,.234,.291),vec3(.64,.661,.72),terra);
  rock*=.52+.71*z.b+.3*(rough-.52);
  vec3 c=rock*(vec3(.126,.145,.218)+vec3(.91,.97,1.09)*lambert*(.58+.76*ridge));
  c+=vec3(.31,.61,1.)*pow(grazing,3.)*(.55+z.b)*(.61+glow*.39);
  float front=smoothstep(-.13,.03,spread-F.y);
  float w=(.66+1.17*rough)*(.64+.36*glow);
  float edge=F.x;
  float flare=(.64+.36*sin(F.y*24.-clock*3.4))*glow;
  float fp=fwidth(edge);
  float thread=1.-smoothstep(.002,.007*w+fp,edge);
  float heat=exp(-edge*28.)*(.54+rough+flare*.36);
  float vein=0.;
  for(int i=0;i<3;i++){
    float o=float(i)*.323;
    float off=F.y-o-.065;
    float branch=abs(off-.51*edge-.05*sin(edge*12.+o*15.)+.048*(rough-.52));
    vein+=belt(branch*260.)*exp(-edge*6.3);
  }
  float cracks=(thread+vein*.88)*front;
  c=mix(c,c*.32,front*exp(-edge*51.));
  vec3 lava=vec3(1.,.048,.028);
  if(F.z>.5){
   float dist=F.z-1.;
   float fold=sin(38.*dist+rough*7.+3.*st.x);
   float split=(.54+z.b*.48)*(.73+.41*fold);
   c=vec3(.102,.022,.041)*(.27+rough)+lava*front*split*(.26+.19*glow)*(.16+.91*smoothstep(.32,.62,rough));
   c+=front*vec3(.95,.345,.081)*smoothstep(.645,.90,rough)*split;
   c+=vec3(.05,.01,.014)*front;
  }else{
   c+=heat*front*vec3(.73,.009,.022);
   c+=cracks*(lava*.92+vec3(.38,.218,.109)*w);
   c+=vec3(.9,.06,.016)*brittle*(.24+1.8*belt((ash-.48)*66.));
  }
  c+=vec3(.46,.059,.89)*press*(.078+(F.z>.5?.21:.6)*pow(grazing,1.72)+.116*smoothstep(.57,.69,rough));
  if(burn>0.)c+=vec3(1.,.31,.08)*(.3+1.4*belt((ash-burn)*22.))*min(1.,burn*4.);
  gl_FragColor=vec4(c,1.);
 }`;
const skyFrag=`
 varying vec2 pos;
 uniform float clock,load,tear;
 float h(vec2 p){vec3 x=fract(p.xyx*vec3(.1031,.11369,.13787));x+=dot(x,x.yzx+19.19);return fract((x.x+x.y)*x.z);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){mat2 m=mat2(1.56,1.45,-1.45,1.56);float a=.5*n(p);p=m*p;a+=.25*n(p);p=m*p;a+=.13*n(p);p=m*p;a+=.081*n(p);p=m*p;a+=.04*n(p);return a;}
 float belt(float x){return exp(-x*x);}
 mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
 void main(){
   vec2 p=pos*1.58;float r=length(p);if(r>1.56)discard;
   vec2 t=p/max(.001,r);
   vec2 q=spin(1.43*r-.44*clock)*p;
   float a=fb(spin(.18*clock)*q*4.+1.2);
   float b=fb(q*9.+a*2.2+vec2(.54,.89)*clock);
   float sw=fb(spin(3.*r+clock*.32)*p*12.+b*1.6);
   float curl=fb(t*13.+clock*.69);
   float edge=r-1.+.017*(curl-.5)+.068*(b-.5)+.022*(sw-.5);
   float ring=belt(edge*103.)+.62*belt((edge+.039+.022*(a-.5))*166.);
   float streak=.22+.78*smoothstep(.27,.79,sw);
   float flow=(1.-smoothstep(.115,.464,abs(edge)))*(.26+smoothstep(.28,.74,b)*.8);
   float pulse=.82+.18*cos(12.*r-clock*3.);
   float ray=pow(smoothstep(.19,.92,curl),2.)*exp(-abs(edge)*6.3);
   vec3 navy=vec3(.012,.027,.083);
   vec3 blue=vec3(.047,.331,.98),aqua=vec3(.22,.79,1.);
   vec3 c=navy+blue*(.061*b+flow*streak+.19*pow(a,3.));
   c+=blue*(.58*exp(-abs(edge)*15.)+ray*1.24)+aqua*(.42*exp(-abs(edge)*46.));
   c+=mix(aqua,vec3(1.),.59)*ring*(.65+streak)*pulse;
   c+=vec3(.21,.08,.415)*flow*belt((edge+.12)*9.)*tear;
   vec2 g=q*72.;float starSeed=h(floor(g));
   c+=vec3(.69,.92,1.)*smoothstep(.91,.999,starSeed)*belt(length(fract(g)-.5)*9.)*(.74+.26*cos(clock*4.+starSeed*219.));
   float alpha=(1.-smoothstep(1.01,1.52,r))*(1.-.73*smoothstep(.06,.22,edge)*(1.-sw));
   gl_FragColor=vec4(c,alpha*load);
 }`;
root.makeMoon=(T,scene)=>{
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),main=new T.Group();
 main.name='碎月天倾 / 蓝门与裂月';scene.add(main);
 const st=makeStreams(T,main),{line,dot}=st,off=V(0,3.13,-2.73),R=1.797;
 const ice=[.37,.792,1],blue=[.044,.358,1],violet=[.584,.131,1],pink=[1,.066,.064],ember=[1,.264,.088];
 const surfaceMap=surface(T),randomNext=random(778813),seed=Array.from({length:1590},()=>Array.from({length:8},randomNext));
 const u=value=>({value}),gateU={clock:u(0),load:u(0),tear:u(0)};
 const vortex=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:gateU,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
  vertexShader:'varying vec2 pos;void main(){pos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyFrag
 }));
 vortex.name='空间 / 涡环';vortex.renderOrder=-36;main.add(vortex);
 const parts=[0,1,2].map(j=>{
   const {geo,center}=section(T,j,surfaceMap),uniforms={lunar:u(surfaceMap.tex),glow:u(0),spread:u(-1),press:u(0),clock:u(0),burn:u(0),brittle:u(0),emerge:u(0),apertureR:u(0)};
   const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:terrainVert,fragmentShader:terrainFrag,side:T.DoubleSide,toneMapped:false}));
   mesh.name='月壳 / '+(j+1);main.add(mesh);
   const [x0,x1,z0,z1]=zones[j],goal=V((x0+x1)*.5,.5,(z0+z1)*.5);
   const a=(az[j]+az[j+1])*.5;
   uniforms.localMesh={value:mesh.matrix};
   return {j,mesh,uniforms,center,goal,rad:V(cos(a),sin(a),0),ax:V(-sin(a),cos(a),0)};
 });
 const pellet=new T.DodecahedronGeometry(1,0);
 const drifts=new T.InstancedMesh(pellet,new T.MeshStandardMaterial({roughness:.92,color:0x8993ab,metalness:.17}),330);
 const dummy=new T.Object3D();drifts.frustumCulled=false;drifts.name='月岩 / 悬浮岩屑';main.add(drifts);
 for(let i=0;i<330;i++)drifts.setColorAt(i,new T.Color([0x584d61,0x928492,0xaeafb9,0x586679,0xc2c8d1][i%5]));
 const strip=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const ring=(a,r,z=0)=>off.clone().add(V(cos(a)*r,sin(a)*r,z));
 function sky(s){
   const {t,f,gate:g}=s;
   const radius=2.286*(.14+.86*E(36,107,f))*(1-.97*E(463,506,f))*(1+.018*sin(2.82*t));
   const z=off.z-.44;
   gateU.clock.value=t;gateU.load.value=g;gateU.tear.value=E(117,187,f);
   vortex.visible=g>.002;
   if(!vortex.visible)return;
   vortex.position.set(off.x,off.y,z);vortex.scale.setScalar(1.58*radius);
   for(let j=0;j<8;j++){
     const wh=j%2?1:-1,dir=j%3===0?-1:1,phase=j*.829+dir*t*.41;
     const p=x=>{
       const a=phase+wh*x*(1.63+.44*(j%4));
       const r=radius*(1+.014*sin(x*16+t*4)+.008*cos(x*71+j*3+t)+.035*cos(x*3+j*3.7+t*2)+.032*(j%3));
       return ring(a,r,-.38+.024*cos(a*17+t*3.7));
     };
     const pts=strip(127,p);
     line(pts,j%2?ice:blue,.005+.00145*(j%4),g*(.64+.24*sin(t*2+j)),.27);
     line(pts,blue,.041,.18*g,.29);
     dot(p(.65),ice,.146,.93*g,.33)
   }
   for(let i=0;i<424;i++){
     const [a,b,c,d,e,h,m,k]=seed[i],r=(.56+.8*h),u=(m+t*(.21+k*.21))%1;
     const p=rad=>ring(TAU*a+.28*t+.15*rad,radius*(r+.14*rad),-.3+.52*c+.36*rad);
     const A=sin(PI*u)*g;
     if(i%4===0)line([p(u-.084),p(u)],blue,.004,A*.9,0);
     dot(p(u),i%3?ice:blue,.01+.028*b,A*(.34+.91*d),i%15?0:.53);
   }
   const bridge=E(43,88,f)*(1-E(158,206,f));
   if(bridge>.002){
     for(let i=0;i<6;i++){
       const side=i%2?1:-1,w=i*TAU/6,col=i<2?blue:i<4?pink:violet;
       const tip=ring(-PI*.5+side*(.56+.25*sin(.77*t+w)),radius*.947,-.28);
       const fn=x=>{
        const v=s.rocks[[1,2,0][i>>1]].clone().lerp(tip,x),a=.13*sin(x*PI);
        return v.add(V(a*(2.45*side+sin(w+x*10-t*4)),a*(2+cos(w+x*13-t*4)),a*.64*cos(x*15+w)));
       };
       const load=bridge*s.gems[[1,2,0][i>>1]];
       line(strip(52,fn),col,.006,load*.89,.15);line(strip(52,fn),col,.024,load*.22);
       const v=(t*1.1+i*.173)%1;dot(fn(v),col,.091,load*2*sin(v*PI),.18)
     }
   }
 }
 function update(s){
   const {f,t,take}=s,open=E(62,148,f),split=E(134,201,f),fan=E(174,256,f);
   main.visible=s.linked&&s.active&&f>=36&&f<506;
   if(!main.visible)return;
   st.begin(s.camera.userData.pxH);
   if(!s.map)sky(s);else vortex.visible=false;
   const global=new T.Quaternion().setFromEuler(new T.Euler(-.113+.045*cos(.71*t),.147*open-.208,.22*(1-open)+.035*sin(.83*t)));
   let instances=0;
   const sphereCenter=off.clone().add(V(.04,-3.30*pow(1-open,1.45)+.042*sin(1.66*t),-1.01+1.37*open));
   const triggers=take.crack?[take.crack,null,null]:[null,null,null];if(take.wall)triggers[1]=take.wall;
   s.crust=[];
   for(const o of parts){
    const {j,center,mesh,uniforms:U,rad,goal,ax}=o;
    const due=drops[j],age=f-due,cut=triggers[j],burn=cut?E(cut-1,cut+18,f):0;
    const fall=E(due-59,due,f),flight=sat((f-due+59)/59),curb=E(due-27,due,f);
    const impact=E(due,due+6,f),rise=sq(sin(PI*flight));
    const start=R*(.96+.04*open),scale=lerp(start,[1.078,.90,1.124][j],fall);
    const held=center.clone().multiplyScalar(start).applyQuaternion(global).add(sphereCenter)
      .addScaledVector(rad,.106*split+.102*fan+.037*sin(t*1.8+j)*fan);
    held.z+=fan*(.122+.18*cos(j*2));
    if(s.targets)goal.copy(s.targets[j].p).setY(.50);
    const pos=held.clone().lerp(goal,fall);
    pos.y=lerp(held.y,goal.y,flight**3.6)+.53*rise-.81*impact;
    pos.x+=rise*(j===0?.34:j===1?-.18:.52);
    if(j===2)pos.z+=.32*rise;
    s.crust[j]=pos.clone();mesh.visible=open>.001&&age<6&&burn<.999&&(!s.map||flight>.69);
    if(!mesh.visible)continue;
    mesh.quaternion.copy(global);
    mesh.rotateOnAxis(ax,-.067*split+fall*[.64,-.49,.47][j]);
    mesh.rotateZ(.041*fan*sin(t+j*1.71)+fall*[1.133,-1.61,.768][j]);
    mesh.position.copy(pos);mesh.scale.setScalar(scale*(1-.28*burn));
    if(impact>0)mesh.scale.y*=1-.95*impact;
    mesh.updateMatrixWorld();
    const rush=E(due-74,due-22,f),brk=cut&&f>=cut?1-burn:0;
    U.apertureR.value=2.223*(.14+.86*E(36,107,f))*(1+.018*sin(2.82*t));U.emerge.value=open;U.clock.value=t;U.spread.value=E(114,170,f)*1.34-.18;
    U.glow.value=.58+.22*sin(4.1*t)+.23*fan;
    U.press.value=rush+.12*bell((f-204)/8);
    U.burn.value=max(burn,impact*.84);U.brittle.value=brk;
    if(split>.005&&flight<.99){
     for(let side=0;side<2;side++){
       const pts=strip(120,q=>{
         const a=PI*.5*q,r=sin(a),e=edge(j+side,r),x=r*cos(e),y=r*sin(e),l=surfaceMap.height(x,y);
         return mesh.localToWorld(V(x*(1+l),y*(1+l),cos(a)*(.797+l)+.79*l+.012).sub(center))
       });
       const a=split*(1-burn)*(.83+.17*sin(t*5+j));
       line(pts,pink,.043,a*.3);line(pts,ember,.007,a*.96);
       for(let k=0;k<11;k++)dot(pts[(k*11+floor(t*8))%119],pink,.172,.35*a,-1)
     }
    }
    if(rush>.01){
     for(let k=0;k<48;k++){
      const [a,b,c,d,e,g,h]=seed[701+j*53+k],u=(a+t*1.42)%1;
      const fn=v=>pos.clone().add(V((.74+.34*d)*cos(b*TAU)*scale,.31+(1.8+e)*v*v,(.52+.2*c)*sin(b*TAU)*scale-.26*v));
      const A=rush*(1-burn)*sin(PI*u)*(.51+.7*h);
      line(strip(8,q=>fn(u*.7+q*(.16+.37*d))),k%4?violet:ice,.003+.009*g,A,.32);
      dot(fn(u*.7),violet,.05+.12*c,A*.59)
     }
    }
    for(let k=0;k<83;k++){
      const [a,b,c,d,e,g,h,l]=seed[865+j*92+k],ang=az[j]+(az[j+1]-az[j])*(a*.98+.01);
      const p=V(cos(ang),sin(ang),.74*(b-.44)).multiplyScalar(1.029+.29*c+.11*sin(1.9*t+d*14));
      const location=mesh.localToWorld(p.sub(center));location.y+=.68*flight*h;
      const r=(.009+.042*e**3)*split*(1-burn)*(.34+.66*scale);
      if(r>.001){
        dummy.position.copy(location);dummy.rotation.set(h*TAU+t*.7,l*TAU-t*.49,c*TAU+g*t);
        dummy.scale.set(r*(.55+b),r,r*(.41+h));dummy.updateMatrix();
        drifts.setMatrixAt(instances++,dummy.matrix);
        if(k%3===0)dot(location,k%2?pink:ice,.034,.92*split*(1-burn))
      }
    }
   }
   drifts.count=instances;drifts.visible=instances>0;drifts.instanceMatrix.needsUpdate=true;
   st.finish();
 }
 return {update};
};
})(window);

// P3-09 projected hazard planes. The street coordinates below are shared with the damage checks.
(function(root){
 'use strict';
 const {PI,sin,cos,sqrt,exp,max,min,abs}=Math,TAU=2*PI;
 const {zones,drops,core,smooth:E,sat}=MoonPlan;
 const fract=x=>x-Math.floor(x),rnd=i=>fract(sin(7.749*i+3.822)*43752.373);
 const tileVert=`
 varying vec2 raw;varying vec3 at;
 void main(){
   vec4 w=modelMatrix*vec4(position,1.);
   at=w.xyz;raw=uv;gl_Position=projectionMatrix*viewMatrix*w;
 }`;
 const tileFrag=`
 varying vec2 raw;varying vec3 at;
 uniform vec2 dims;
 uniform float index,frame,eta,show,opening,lift,ash,hot;
 float sat(float n){return clamp(n,0.,1.);}
 float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1067,.0931,.0847));q+=dot(q,q.yzx+16.73);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
 float fb(vec2 p){mat2 m=mat2(1.75,1.19,-1.19,1.75);return .52*n(p)+.271*n(m*p)+.142*n(m*m*p)+.069*n(m*m*m*p);}
 float band(float g,float w){return 1.-smoothstep(w,w+max(.002,.84*fwidth(g)),abs(g));}
 float belt(float x){return exp(-x*x);}
 void main(){
   vec2 q=(raw-.5)*dims;
   vec2 halfSize=dims*.5;
   vec2 d=halfSize-abs(q);
   float nearEdge=min(d.x,d.y);
   float along=d.x<d.y?q.y:q.x;
   float grain=fb(at.xz*vec2(3.42,4.33));
   float fleck=h(floor(at.xz*154.));
   float pulse=.54+.46*cos(frame*.095+index*1.37);
   vec3 cool=vec3(.33,.90,1.);
   if(index<0.){
     float dist=d.x;
     float tip=fract(raw.y*6.8-frame*.0018);
     float mark=band(tip-.55+abs(q.x)*1.21,.02)*(1.-smoothstep(.052,.119,abs(q.x)));
     float rails=band(dist-.048,.005)+.52*band(dist-.072,.002)*step(.89,fract(q.y*3.1));
     float glow=.235*exp(-dist*10.);
     vec3 c=cool*(.54+.33*glow)+vec3(.07,.083,.09);
     float a=sat(rails*.96+glow+.44*mark+.08*(1.-lift));
     gl_FragColor=vec4(c,a*show*(1.-.37*lift));return;
   }
   float heat=1.-smoothstep(0.,58.,eta);
   float collapse=1.-smoothstep(.01,.22,abs(eta)/58.);
   float l0=band(nearEdge-.021,.012);
   float l1=index>.5?band(nearEdge-.079,.01):0.;
   float l2=index>1.5?band(nearEdge-.137,.01):0.;
   float stripe=sat(l0+l1+l2);
   float edgeWidth=.02+.058*index;
   float corners=1.-smoothstep(.114,.30,max(d.x,d.y));
   float tick=band(fract(along*4.)-.50,.041)*step(nearEdge,.086);
   float rim=exp(-nearEdge*8.);
   vec2 local=2.*raw-1.;
   float radius=length(local);
   float r=length(q);
   float wrinkle=grain-.50;
   float a=atan(q.y,q.x);
   float warp=abs(sin(a*(6.+index)+wrinkle*3.+r*2.8));
   float fissure=belt(warp*14.)*(.32+.68*grain);
   float aim=smoothstep(.14,.33,r)*belt((r-.531)*4.8);
   float lat=1.-smoothstep(.46,.85,radius+.14*wrinkle);
   float rocky=fb((at.xz+.031*vec2(frame*.03,0.))*9.8);
   float under=sat(.38+.2*grain+.059*fleck+.24*lat+.29*rim);
   float warn=1.-smoothstep(12.,88.,eta);
   float fault=fissure*lat*warn;
   vec3 purple=mix(vec3(.506,.352,.822),vec3(.882,.425,1.),heat);
   vec3 flash=mix(vec3(.78,.654,1.),vec3(1.,.89,1.),heat);
   vec3 burnt=vec3(.067,.034,.116)*(.4+1.4*rocky);
   vec3 c=burnt*(1.-.48*lat)+purple*((.1+.14*pulse+.38*heat)*rim+.11*fault);
   c+=purple*(.43*heat*lat+.098*pulse*lat)+.12*purple*belt((nearEdge-edgeWidth-0.081)*15.);
   c+=flash*(.13*corners+.28*tick+.68*stripe)*(.9+.4*heat);
   float aFill=sat(under+.15*warn+stripe+tick);
   // Repeat the border count just inside the near edge, readable at reduced scale.
   float rune=0.;
   for(int j=0;j<3;j++){
      if(float(j)>index+.01)break;
      vec2 p=vec2(q.x-.198*(float(j)-.5*index),d.y-.293-.05*index);
      rune=max(rune,band(p.x+.54*p.y,.046)*(1.-smoothstep(.101,.12,abs(p.y))));
   }
   c+=vec3(.975,.74,.98)*rune*(.83+.27*heat);
   aFill=max(aFill,rune);
   float ring=band(r-(.34+.38*sat(eta/180.)),.007)*(.3+.7*smoothstep(-.66,.41,sin(a*3.+frame*.022)));
   float bolt=band(nearEdge-edgeWidth-.072-.14*fract(eta/43.),.006)*(1.-fract(eta/43.));
   c+=purple*(.27*ring+.19*bolt);
   if(eta<=0.){
     float impact=exp(eta*.111);
     float wave=belt((r+.2*wrinkle+eta*.11)*9.);
     c=mix(vec3(.043,.022,.076),vec3(.107,.084,.106),grain);
     c+=purple*(.265*rocky*(.26+hot)+.38*fault*hot+impact*(.092+1.14*exp(-1.3*r*r))+.71*wave*hot);
     c+=vec3(.991,.59,.238)*ash*fissure*.78;
     c+=flash*impact*(.82*stripe+.067);
     aFill=sat(.34+.28*grain+.64*impact)*smoothstep(0.,.09,nearEdge)+.7*stripe*impact;
   }
   if(lift>.0){
     c=purple*.48+flash*(.54*stripe+.27*tick+.65*rune);
     aFill=clamp(.036+.047*rim+stripe*.81+tick*.39+.64*rune,.0,1.);
     if(eta<=0.)aFill*=exp(.31*eta);
   }
   if(opening>0.){
     float sweep=radius+.21*wrinkle-1.75*opening;
     float lip=belt((sweep-.05)*8.);
     c+=vec3(.91,.285,.152)*lip;
     aFill*=smoothstep(-.07,.045,sweep);
   }
   gl_FragColor=vec4(c,sat(aFill)*show);
 }`;
 function planes(T,scene){
  const mk=value=>({value}),panels=[],shape=new T.PlaneGeometry(1,1).rotateX(-PI/2);
  const group=new T.Group();group.name='三落 / 地面及同高危险投影';scene.add(group);
  for(const lift of [0,1])for(const [j,[x0,x1,z0,z1]] of [...zones,[-.96,-.18,-1.45,3.05]].entries()){
    const U={index:mk(j===3?-1:j),lift:mk(lift),dims:mk(new T.Vector2(x1-x0,z1-z0)),frame:mk(0),eta:mk(0),show:mk(1),opening:mk(0),hot:mk(0),ash:mk(0)};
    const m=new T.Mesh(shape,new T.ShaderMaterial({uniforms:U,vertexShader:tileVert,fragmentShader:tileFrag,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,toneMapped:false}));
    m.position.set((x0+x1)*.5,.013,(z0+z1)*.5);m.scale.set(x1-x0,1,z1-z0);
    m.name=(lift?'空中':'地面')+' / '+(j===3?'走廊':(j+1)+' 道亮边');
    m.renderOrder=lift?1:-5;group.add(m);panels.push({m,U,j,lift});
  }
  return (s,st)=>{
   const {f,take,player}=s;
   const air=E(.08,.46,player.y),show=s.active&&f>=204&&s.linked;
   group.visible=!!show;if(!show)return;
   for(const {m,U,j,lift} of panels){
    if(s.targets){
      const corridor=j===3,pt=corridor?s.corridor:s.targets[j].p;
      const w=corridor?1.48:s.targets[j].r*2,d=corridor?11.54:w;
      m.position.x=pt.x;m.position.z=pt.z;m.scale.set(w,1,d);U.dims.value.set(w,d);
    }
    const a=f-drops[j],cut=j===0?take.crack:j===1?take.wall:null;
    const opening=cut?E(cut,cut+14,f):0;
    const strength=j===3?1-E(486,510,f):1-E(drops[j]+18,drops[j]+95,f);
    const live=(lift?air:1)*strength*(.72+.28*E(204,213,f));
    m.visible=live>.001&&opening<1;
    if(!m.visible)continue;
    m.position.y=lift?player.y+.01:.0123;
    U.show.value=live;U.frame.value=f;
    U.eta.value=j===3?0:-a;U.opening.value=opening;
    U.hot.value=1-E(4,38,a);U.ash.value=1-E(14,74,a);
   }
   if(!s.targets&&air>.01&&f<506){
    for(const x of [-2.84,-.96,-.18,2.84])for(const z of [-1.45,1.20,3.05]){
      const j=x<-.39?1:z<1?2:0;
      if(!s.falls[j]||f>=drops[j])continue;
      for(let k=0;k<8;k++){
       const y=player.y*k/8;
       st.line([new T.Vector3(x,y,z),new T.Vector3(x,y+player.y*.044,z)],[.633,.563,1],.005,air*.43,0)
      }
    }
   }
  }
 }
 function barricade(T,scene){
   const root=new T.Group(),shape=new T.BoxGeometry(1,1,1);
   root.name='街道 / 断路与封锁';scene.add(root);
   const steel=new T.MeshStandardMaterial({color:0x38405a,roughness:.49,metalness:.54});
   const cement=new T.MeshStandardMaterial({color:0x939096,roughness:.93});
   const warn=new T.MeshBasicMaterial({color:0xff853c,toneMapped:false});
   const dark=new T.MeshStandardMaterial({color:0x211e2b,roughness:.69});
   function box(x,y,z,w,h,d,m,roll=0){
    const mesh=new T.Mesh(shape,m);mesh.scale.set(w,h,d);mesh.position.set(x,y,z);mesh.rotation.z=roll;root.add(mesh)
   }
   for(const x of [-.35,.35]){
    box(x,.08,0,.12,.14,.53,steel);box(x,.49,0,.082,.88,.08,steel);box(x,.932,.0,.073,.069,.078,warn);
   }
   box(0,.25,0,.82,.32,.26,cement);
   for(const y of [.42,.74]){
    box(0,y,0,.94,.145,.075,dark);
    for(let j=-3;j<=3;j++)box(j*.123,y,.039,.072,.155,.006,warn,-.41);
   }
   for(let i=0;i<14;i++){
    const s=.048+.15*rnd(i+81);box((rnd(i)*2-1)*.47,.03,rnd(i+5)*.54,s,.091,s*.75,cement,(rnd(i+21)-.5)*1.04);
   }
   return s=>{
    const {take,f}=s,g=take.abort?1:take.wall&&s.active?E(take.wall-14,take.wall+1,f)*(1-E(501,536,f)):0;
    root.visible=!!g&&s.linked;
    if(root.visible){root.position.set(-.57,0,take.abort?.87:-.39);root.scale.y=max(.008,g)}
   }
 }
 root.makeLanding=(T,scene)=>{
   const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),emit=makeStreams(T,scene);
   const {dot,line}=emit,red=[1,.027,.036],amber=[1,.477,.13],white=[1,.867,.637],aqua=[.32,.867,1],sky=[.056,.476,1];
   const showPlanes=planes(T,scene),obstacle=barricade(T,scene),heart=new T.Group();scene.add(heart);heart.name='第一落 / 投影裂心';
   const shade=new T.MeshStandardMaterial({metalness:.38,roughness:.24,color:0xb21330,emissive:0xff1533,emissiveIntensity:.51,flatShading:true});
   const center=new T.Mesh(new T.OctahedronGeometry(.108),shade);
   const cage=new T.LineSegments(new T.EdgesGeometry(new T.OctahedronGeometry(.131)),new T.LineBasicMaterial({color:0xffb8a1,toneMapped:false}));
   heart.add(center,cage);
   const ruby=V(...core);
   const arc=(p,r,k,a,b,N=50)=>Array.from({length:N+1},(_,j)=>p.clone().add(V(r*cos(a+(b-a)*j/N),r*sin(a+(b-a)*j/N)*k,0)));
   const ground=(p,r,a,b,N=48)=>Array.from({length:N+1},(_,j)=>p.clone().add(V(r*cos(a+(b-a)*j/N),0,r*sin(a+(b-a)*j/N))));
   const seg=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
   function heartFX(s){
    const {t,f,take}=s,cut=take.crack||384,near=f-cut,first=take.shots[0]??8000;
    const fade=(.58+.42*E(204,217,f))*(1-E(cut-1,cut+4,f));
    const stress=f>=first?1-E(first+3,first+12,f):0;
    if(s.ruby)ruby.copy(s.ruby);
    heart.visible=s.active&&s.linked&&f>=204&&f<cut;
    if(heart.visible){
     const energy=.83+.11*sin(10*t)+stress*.92;
     const pulse=E(309,367,f)*.11*(1+sin(f*.49));
     heart.position.copy(ruby);heart.scale.set(1.06,1.48,1.06).multiplyScalar(.81+.19*fade+.2*stress+pulse);
     heart.rotation.y=t*1.83;
     shade.emissiveIntensity=.36+.25*energy;
     const foot=ruby.clone();foot.y=.029;
     for(const side of [-1,1]){
       const alive=side>0||f<first;
       const bracket=arc(ruby,.224,1.13,side*PI/2+.198,side*PI/2+PI-.198);
       line(bracket,alive?red:[.45,.18,.15],.014,(alive?1.6:.48)*fade,0);
       if(alive)line(bracket,red,.048,.37*fade,0);
       const p=ruby.clone().add(V(.274*side,0,0));
       line([p.clone().add(V(.033*side,.046,0)),p,p.clone().add(V(.033*side,-.046,0))],white,.008,fade,.026);
     }
     if(f>=first){
       const pts=[[.038,.118],[.003,.037],[.042,.018],[-.055,-.024],[-.019,-.072],[-.044,-.126]].map(([x,y])=>ruby.clone().add(V(x,y,.13)));
       line(pts,white,.007,1.11,.16);
     }
     dot(ruby,red,.82,.94*energy,-1);dot(ruby.clone().add(V(0,0,.101)),red,.207,1.29,.13);
     for(let j=0;j<4;j++){
       const r=.174+.044*j;
       line(ground(foot,r,1.57*j+t,1.57*j+t+3.27),red,.011,.99*fade);
     }
     const a=ruby.clone().add(V(0,-.18,0));
     line([a,foot],red,.008,1.23*fade,0);line([a,foot],red,.034,.44*fade,0);
     dot(foot,red,.45,1.13,.34);
     for(let j=0;j<24;j++){
       const u=fract(j*.319-.62*t);
       const x=a.clone().lerp(foot,u).add(V(.051*sin(j*82+t),0,.051*cos(j*82+t)));
       dot(x,amber,.009+.019*rnd(j*16),sin(u*PI)*.85*fade)
     }
     // A thin projection from the first piece collapses before the stone comes down.
     if(s.crust?.[0]&&f<345){
       const x=s.crust[0].clone().add(V(.26,-.09,.74));
       const link=u=>ruby.clone().lerp(x,u).add(V(.51,.02,.14).multiplyScalar(sin(u*PI)));
       const amp=fade*(1-E(311,345,f));
       line(seg(40,link),red,.0044,.62*amp);line(seg(40,link),red,.017,.15*amp);
       for(let j=0;j<15;j++){
        const u=fract(j*.142+.48*t);dot(link(u),red,.041,.74*amp*sin(PI*u));
       }
     }
    }
    if(!s.active||!s.linked)return;
    // A broken core is consumed in the air. Its fragments get no contact with the street.
    if(take.crack&&near>=0&&near<=48){
     const env=1-E(4,42,near),k=1-Math.exp(-.071*near);
     dot(ruby,red,1.12,1.49*env,.81);dot(ruby,white,.67,1.48*Math.exp(-near*.24),.92);
     line(arc(ruby,.18+k*.53,1,-.12,TAU-.12),red,.013,.94*env);
     for(let i=0;i<155;i++){
       const a=TAU*rnd(4*i),r=.16+.66*rnd(i*17+4);
       const fn=u=>ruby.clone().add(V(r*cos(a)*u,(r*sin(a)+.13)*u-.24*u*u,(rnd(i+27)-.5)*u*.56));
       const x=fn(k);line([fn(max(0,k-.065)),x],i%5?red:white,.004+.004*rnd(i+91),env*1.17,0);dot(x,red,.034,.79*env)
     }
    }
   }
   function shot(s,frame,target,active=true,coreShot=false){
     const f=s.f,g=f-frame;if(g< -8||g>=19)return;
     if(!s.showPlayer)return;
     const a=s.muzzle,b=target.clone(),k=sat((g+6)/6);
     const flash=E(-8,-6,g)*(1-E(-6,-1,g));
     if(flash>.01){dot(a,sky,.49,.91*flash,.51);dot(a,white,.15,1.31*flash,.82)}
     if(g<3){
       const u=max(0,(g+4.8)/7.8),p=a.clone().lerp(b,u),q=a.clone().lerp(b,k);
       const heat=E(-7,-5,g)*(1-E(0,3,g));
       line([p,q],white,.007,1.64*heat,0);line([p,q],sky,.046,.73*heat,0);dot(q,aqua,.182,heat*1.43,.48)
     }
     if(g>=0&&active){
       const w=1-E(1,17,g);
       dot(b,aqua,.45,.94*w,.5);dot(b,white,.165,w*1.35,.64);
       for(let i=0;i<48;i++){
         const h=g/17,r=.2+.28*rnd(i*3.56),v=i*7.79;
         const p=q=>b.clone().add(V(q*r*sin(v),q*r*cos(v)-q*q*.12,q*r*rnd(i+.18)));
         line([p(max(h-.175,0)),p(h)],i%2&&coreShot?red:aqua,.0063,.85*w,0)
       }
     }
   }
   function counter(s){
     if(!s.weak||!s.showPlayer)return;
     const {take,f,t,player:p}=s;
     if(take.hit&&f>=804&&take.repair!==false){
       const a=E(803,812,f)*(1-E(852,864,f)),b=p.clone().add(V(0,.039,0));
       for(let j=0;j<3;j++){
         const k=fract(j*.333+1.11*t),q=b.clone().add(V(0,.482*k,0));
         line(ground(q,.155,0,TAU),[.12,1,.638],.008,a*sin(PI*k)*1.15);
       }
       dot(b.clone().add(V(0,.23,0)),[.12,1,.514],.62,.46*a,-1)
     }
   }
   return {update(s){
     emit.begin(s.camera.userData.pxH);
     showPlanes(s,emit);obstacle(s);heartFX(s);
     if(s.linked&&s.active){
       for(const q of s.take.shots)shot(s,q,ruby,q<384,true);
       for(const q of (s.take.bodyShots||[]))shot(s,q,s.chest.clone().add(V(.022,.042,.11)));
       if(s.take.stop&&s.f<s.take.stop)shot(s,s.take.stop,s.chest);
       counter(s)
     }
     emit.finish()
   }};
 };
})(window);

// Deterministic ballistic ejecta, local shock fronts, dust and glove smoke.
// All velocities are in metres per second and all impulses use the unretimed clock.
(function(root){
'use strict';
const {sin,cos,PI,sqrt,exp,abs,max,min,floor,pow}=Math,tau=2*PI;
const {drops,zones,smooth:E,sat}=MoonPlan;
const pulse=(x,w)=>exp(-((x/w)**2)),fract=x=>x-floor(x);
function cloudSystem(T,parent){
 const geo=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1);
 geo.index=base.index;geo.setAttribute('position',base.getAttribute('position'));geo.setAttribute('uv',base.getAttribute('uv'));
 function attr(key,size){
  const a=new T.InstancedBufferAttribute(new Float32Array(size*520),size);
  a.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,a);return a;
 }
 const center=attr('pivot',3),size=attr('wh',3),color=attr('ink',4),state=attr('data',3);
 const dust=new T.Mesh(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,toneMapped:false,
  vertexShader:`
    attribute vec3 pivot,wh,data;attribute vec4 ink;varying vec2 q;varying vec4 tone;varying vec3 cfg;varying float worldX;
    void main(){
      q=position.xy*2.;tone=ink;cfg=data;
      float a=wh.z;vec2 ofs=mat2(cos(a),sin(a),-sin(a),cos(a))*(position.xy*wh.xy);
      vec4 p=modelViewMatrix*vec4(pivot,1.);p.xy+=ofs;
      worldX=pivot.x+dot(ofs,viewMatrix[0].xy);
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`
    varying vec2 q;varying vec4 tone;varying vec3 cfg;varying float worldX;
    float hash(vec2 p){vec3 b=fract(p.xyx*vec3(.1067,.0831,.1971));b+=dot(b,b.yxz+18.19);return fract((b.x+b.y)*b.z);}
    float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
    float fb(vec2 p){mat2 m=mat2(1.72,1.16,-1.16,1.72);float a=.524*n(p);p=m*p;a+=.263*n(p);p=m*p;a+=.134*n(p);p=m*p;a+=.079*n(p);return a;}
    void main(){
      float d=length(q);if(d>1.)discard;
      float t=cfg.y;
      vec2 w=q*2.55+vec2(cfg.x*13.019,-t*1.61);
      float l=fb(w);w+=vec2(.29,-.87)*l;
      float g=fb(2.5*w+cfg.x*.65);
      float m=(1.-smoothstep(.18,.985,d+.37*(g-.52)))*(1.-smoothstep(.89,1.,d));
      float occlusion=cfg.z>0.?smoothstep(.268,.483,abs(worldX+.57)):1.;
      float a=m*mix(.23,.93,smoothstep(.25,.77,l*.45+g*.55))*tone.a*occlusion;
      vec3 col=tone.rgb*(.64+.55*l+.21*g+.14*q.y);
      gl_FragColor=vec4(col,a);
    }`
 }));
 dust.name='体积尘羽 / 烟丝';dust.renderOrder=5;dust.frustumCulled=false;parent.add(dust);
 let count=0;
 return {
  begin(){count=0},
  puff(v,w,h,a,col,intensity,seed,age,clipped=1){
   if(intensity<.002||w<.001)return;
   if(count>=520)throw Error('Smoke instance capacity');
   center.setXYZ(count,v.x,v.y,v.z);size.setXYZ(count,w,h,a);color.setXYZW(count,col[0],col[1],col[2],intensity);state.setXYZ(count,seed,age,clipped);count++
  },
  end(){for(const b of [center,size,color,state]){b.clearUpdateRanges();if(count)b.addUpdateRange(0,count*b.itemSize);b.needsUpdate=true}geo.instanceCount=count;dust.visible=count>0}
 }
}
root.makeAftermath=(T,scene)=>{
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),group=new T.Group();group.name='三落 / 冲击、飞石、烟雾';scene.add(group);
 let seed=9418;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const samples=Array.from({length:2800},()=>Array.from({length:10},rand));
 const clouds=cloudSystem(T,group),{puff}=clouds;
 const st=makeStreams(T,group),{line,dot}=st;
 const white=[1,.949,.883],purple=[.624,.219,1],ice=[.25,.706,1],blush=[.911,.51,1],gold=[1,.583,.228],red=[1,.117,.043];
 const block=new T.IcosahedronGeometry(1,0),coords=block.attributes.position;
 for(let i=0;i<coords.count;i++){
   const x=coords.getX(i),y=coords.getY(i),z=coords.getZ(i);
   const r=1+.26*sin(x*21.33+y*15.71+z*6.18);
   coords.setXYZ(i,x*r+.17*y,y*r,z*r)
 }
 block.computeVertexNormals();
 const rock=new T.InstancedMesh(block,new T.MeshStandardMaterial({color:0xffffff,metalness:.16,roughness:.92,flatShading:true}),792);
 const dummy=new T.Object3D(),tone=new T.Color();
 rock.name='三落 / 惯性碎块';rock.instanceMatrix.setUsage(T.DynamicDrawUsage);rock.frustumCulled=false;group.add(rock);rock.setColorAt(0,tone);
 let id=0;
 function shard(v,r,x,y,z,u,a,b,col,lum){
   if(!(r>.0015))return;
   if(id>=rock.instanceMatrix.count)throw Error('Ejecta capacity');
   dummy.position.copy(v);dummy.rotation.set(x,y,z);dummy.scale.set(r*u,r*a,r*b);
   dummy.updateMatrix();rock.setMatrixAt(id,dummy.matrix);
   tone.setHex(col).multiplyScalar(lum);rock.setColorAt(id++,tone)
 }
 function blast(s,j){
   const F=s.f-drops[j],sec=F/60;
   if(!s.falls[j]||F< -10||F>129)return;
   const [x0,x1,z0,z1]=(s.zones||zones)[j],cx=(x0+x1)*.5,cz=(z0+z1)*.5;
   const g=V(cx,.04,cz),safe=(x,z)=>min(x-x0,x1-x,z-z0,z1-z),limit=(x,z,r)=>min(r,max(0,safe(x,z)*.76));
   const flash=E(-8,0,F)*(1-E(1,19,F)),tail=1-E(4,53,F);
   dot(g.clone().add(V(0,.32,.23)),purple,2.83,flash*.98,-1);
   if(F<0)return;
   const hit=s.take.hit===drops[j];
   const centre=hit?MoonPlan.path(T,s.take,drops[j]):null;
   const near=(x,z)=>centre?E(.1,.46,Math.hypot(x-centre.x,z-centre.z)):1;
   const p=(x,y,z)=>V(cx+x,y,cz+z);
   const impulse=exp(-.112*F);
   dot(p(0,.18,.026),white,1.91,.93*impulse,.31);dot(p(0,.44,.22),blush,1.05,impulse*1.34,.22);
   // Sheared oblique jets disintegrate around the contact point, with no extra footprint.
   if(F<31)for(let i=0;i<64;i++){
     const [a,b,c,d,e,h]=samples[395+i+734*j],theta=a*tau;
     const u=E(-1,26,F),dist=.1+(.54+1.25*c)*u;
     const lim=min(dist,(x1-x0)*.481/max(.01,abs(cos(theta))),(z1-z0)*.481/max(.01,abs(sin(theta))));
     const vx=cos(theta)*lim,vz=sin(theta)*lim,peak=u*(1.-u)*4;
     const y=.13+(.18+.96*d)*peak;
     const q=p(vx,y,vz),intensity=near(q.x,q.z)*(1-E(2,29,F));
     const c0=i%6===0?gold:i%2?purple:blush;
     line([p(.53*vx,y*.38,vz*.53),q],c0,(.004+.018*h)*(1.24-u),intensity*.87,0);
     if(i%2===0)line([p(.18*vx,y*.21,vz*.18),q],purple,.051*(1-u),intensity*.46,0);
     dot(q,c0,.024+.049*b,intensity,.14)
   }
   const ripple=(age,flat)=>{
    if(age<0||age>33)return;
    const w=(1-E(6,30,age)),r=.12+2.53*(1-exp(-age*.078));
    for(let n=0;n<16;n++){
     const pts=[];
     for(let m=0;m<=12;m++){
       const a=(n+m/12)*tau/16,t=.05*sin(9*a+.13*F);
       const x=cos(a)*(r+t),z=sin(a)*(r+t),l=min(1,(x1-x0)*.493/max(.001,abs(x)),(z1-z0)*.493/max(.001,abs(z)));
       pts.push(p(x*l,.031+flat*pow(w,2)*(.8+.11*sin(13*a+.21*F)),z*l))
     }
     line(pts,flat?purple:blush,.019+.011*w,w*(flat?.72:1.07),.003);
     line(pts,purple,.077,w*.36,.01)
    }
   };
   ripple(F,0);ripple(F-2,.23);ripple(F-6,0);
   // Recessed radial faults are kept inside the solid projection.
   for(let i=0;i<27;i++){
     const [a,b,c,d,e]=samples[j*734+i+175],base=a*tau,steps=12,n=min(steps,2+floor(F*1.4)),pts=[];
     for(let k=0;k<=n;k++){
       const r=.044+(.78+1.36*b)*k/steps,ang=base+.14*sin(k*13.61+a*46)+.097*sin(d*4.4+k*.53);
       const x=r*cos(ang),z=r*sin(ang);if(safe(x+cx,z+cz)<.037)break;
       pts.push(p(x,.031,z))
     }
     const show=(1-E(14,78,F))*(.67+.33*c);
     line(pts,i%4?purple:gold,.006+.004*e,show*.94);line(pts,purple,.023,.31*show);
   }
   if(F<50){
    for(let i=0;i<153;i++){
     const [a,b,c,d,e,h,r]=samples[248+i+j*734],t=sec+.017*e,ang=tau*a,gain=.86+2.61*c;
     const xyz=v=>p(cos(ang)*(.073+v*gain),.031+v*(.89+3.17*b)-6.2*v*v,sin(ang)*(.073+v*gain));
     const tip=xyz(t),d1=safe(tip.x,tip.z);
     if(tip.y<=0||d1<.044)continue;
     const w=E(0,.19,d1)*(1-E(.243,.797,t)),hue=i%5===0?gold:i%2===0?purple:blush;
     line([xyz(max(0,t-.052-.033*h)),tip],hue,.003+.006*r,w*1.1,0);
     dot(tip,hue,.016+.026*d,w*1.22,.079);
    }
   }
   for(let i=0;i<171;i++){
     const [a,b,c,d,e,h,r,w,x,l]=samples[j*734+i];
     const phi=a*tau,start=.17+.38*b,speed=.32+1.95*c,vert=.56+3.27*d,delay=pow(x,2)*.091,t=sec-delay;
     if(t<0)continue;
     const radius=.016+.093*pow(e,2.1),height=.06+.39*r;
     const G=9.86,until=(vert+sqrt(vert*vert+2*G*height))/G,bounce=(G*until-vert)*.29;
     const after=max(0,t-until),trav=min(t,until)+after*.18;
     const dx=(start+speed*trav)*cos(phi),dz=(start+speed*trav)*sin(phi);
     const y=radius*.593+(after>0?max(0,bounce*after-.5*G*after**2):height+t*vert-.5*G*t*t);
     const at=p(dx,y,dz),active=(1-E(1.05,1.31+.82*l,t))*near(at.x,at.z);
     const size=limit(at.x,at.z,radius)*active;
     shard(at,size,h*18+trav*6.43,a*9-trav*(6+5*l),10.83*r+trav*5.27,.62+.61*h,.57+.54*c,.68+.5*d,
      [0x3a3a5b,0x927589,0x63586c,0x67607a,0x31273e][i%5],.67+.48*w+flash*.81);
     if(i%6===0)dot(at,red,size*1.48,.48*tail,-1);
   }
   if(F<97)for(let i=0;i<66;i++){
     const [a,b,c,d,e,h,r,w,l,x]=samples[422+i+734*j],age=sec-.205*x;if(age<0)continue;
     const life=sat(age/(.61+.97*b)),a1=tau*a,dist=.22+(.49+1.09*c)*(1-exp(-age*3.81));
     const dx=dist*cos(a1),dz=dist*sin(a1);
     const k=min(1,(x1-x0)*.454/max(.01,abs(dx)),(z1-z0)*.433/max(.01,abs(dz)));
     const y=.015+(.29+1.02*r)*pow(life,.54);
     const u=p(dx*k,y,dz*k);
     const alpha=(.74+.25*h)*E(0,.043,age)*(1-E(.15,1,life))*(.29+.71*near(u.x,u.z));
     const size=(.31+(.95+1.12*l)*pow(life,.461));
     const temp=(1-E(0,.41,age))*(.47+.53*w);
     puff(u,size,size*(.61+.41*h),2.1*d-1.+.78*age,[.17+.121*e+.24*temp,.175+.09*e+.068*temp,.246+.11*e+.39*temp],alpha,i+1.07,age)
   }
   if(hit&&F>=0&&F<=37&&s.showPlayer){
     const t=s.player.clone().add(V(0,.48,0)),progress=E(0,21,F),w=1-E(7,35,F);
     t.z+=.182;
     for(let i=0;i<14;i++){
       const a=tau*i/14,k=V(cos(a),sin(a),0),h=.122+.33*progress;
       const at=t.clone().addScaledVector(k,h);
       line([at,at.clone().addScaledVector(k,.054+.064*(i%2))],i%2?gold:red,.009,w,0)
     }
     dot(t,gold,.76,w*.78,.51)
   }
 }
 function cancel(s,j,when){
   const F=s.f-when;if(!when||F<0||F>49||s.map)return;
   const t=F/60,p=s.crust?.[j];if(!p)return;
   const w=1-E(10,47,F),cold=j===1,shade=cold?ice:red;
   const x=cold?-1.27:1.05;
   // Use the sector position before its scheduled fall. No debris reaches its damage plane.
   const center=cold?V(x,3.46,-2.02):V(x,3.78,-2.1);
   for(let i=0;i<162;i++){
     const [a,b,c,d,e,h,r,k]=samples[2214+i],theta=tau*b,z=.05+.37*e,vel=.62+1.1*c;
     const flight=d=>center.clone().add(V((.37+vel*d)*cos(theta),(.44+vel*d)*sin(theta)-.62*d, z+(.9-2.48*a)*d));
     const q=flight(t);
     const R=(.018+.063*h*h)*E(-1,8,F)*w;
     if(i%3)shard(q,R,angle(h)+t*7,angle(e)-t*5,angle(k),1.33,.86,.68,cold?0x68a9f9:0xb6605a,.58+w*.65);
     if(i%2===0)line([flight(max(0,t-.137)),q],shade,.007,w*.92,0);
     dot(q,i%3?shade:white,.028+.04*r,w*(.47+.59*k),.19)
   }
   dot(center,shade,2.12,1.05*w,-1);
   function angle(u){return tau*u}
 }
 function fatigue(s){
   const {f,t}=s;if(f<499||f>888)return;
   const start=E(498,527,f),gain=start*(1-E(710,865,f));
   // Smoke follows the old socket positions, including when seeking backwards.
   for(let i=0;i<71;i++){
     const [a,b,c,d,e,h,r,x]=samples[2498+i],age=fract(.78*t+i*.382+(i%2)*.2);
     const past=age*(.84+.51*d);
     if(f-past*60<502)continue;
     const o=s.emitter(past*60),phase=age*6.75+1.14*sin(3*h+2*t)+.79*(i%3);
     const lin=sin(phase),w=.012+.121*age;
     const pos=o.add(V(.099*age+w*lin+.047*(b-.5),(.47+.19*r)*age+.027+.034*(c-.5),.069*age+.68*w*cos(phase)+.026*(d-.5)));
     const alpha=gain*pow(1-age,.86)*(.162+.136*e)*E(0,.075,age),size=(.059+.191*sqrt(age))*(.76+.87*x);
     const heat=1-E(505,572,f),level=.286+.27*e;
     puff(pos,.68*size,size*(.96+.57*b),-.51*lin-.32*age,[level+.18*heat,level+.018,level+.092+.12*heat],alpha,4.72+i*1.48,age,0);
   }
   const blink=pulse(f-512,3)+.68*pulse(f-523,2);
   for(let j=0;j<4;j++){
     const ix=j%3;
     dot(s.rocks[ix],ix===0?purple:ix===1?ice:red,.177,.82*blink,-1)
   }
   for(let j=0;j<63;j++){
     const [a,b,c,d,e,h,r]=samples[2398+j],age=(f-(502+153*a*a))/60;
     if(age<0||age>.46)continue;
     const q=s.emitter(60*age);
     const fn=k=>q.clone().add(V(.022*(e-.5)+(b-.4)*.83*k,(-.08+.4*r)*k-3.93*k*k,(c-.5)*.89*k));
     const l=fn(age),a1=E(0,.06,l.y)*(1-E(.13,.42,age))*(1-.54*a);
     if(l.y<=0)continue;
     line([fn(max(0,age-.033)),l],j%5?gold:purple,.0026,.88*a1,0);dot(l,gold,.023,.92*a1)
   }
 }
 function hand(s){
   const {f,t}=s;
   if(f<253||f>=492)return;
   for(let j=0;j<3;j++){
    const q=drops[j],phase=sat((f-q+64)/64),age=f-q;
    if(!s.falls[j]||age< -62||age>8)continue;
    const energy=E(-62,-25,age)*(1-E(-6,8,age)),gem=s.rocks[0].clone(),p=s.crust?.[j];
    if(!p)continue;
    const sign=j===1?-1:1;
    for(let k=0;k<4;k++){
      const fn=v=>gem.clone().lerp(p,v).add(V(sign*(.28+.081*sin(v*8+t*4+k*1.75)),.213+.083*cos(v*12+2.3*k+t*6),.168*sin(3.*v+1.13*t+k)).multiplyScalar(sin(v*PI)));
      const path=Array.from({length:37},(_,i)=>fn(i/36));
      line(path,purple,.0048,.79*energy,.21);
      const v=fract(t*1.83+k*.32);dot(fn(v),blush,.079,sin(v*PI)*energy);
    }
    dot(gem,purple,.39,energy*.86,.15)
   }
 }
 function update(s){
   group.visible=s.linked&&s.active&&s.f>=228;
   if(!group.visible)return;
   id=0;clouds.begin();st.begin(s.camera.userData.pxH);
   hand(s);
   for(let j=0;j<3;j++)blast(s,j);
   cancel(s,0,s.take.crack);cancel(s,1,s.take.wall);fatigue(s);
   rock.count=id;rock.visible=id>0;rock.instanceMatrix.needsUpdate=rock.instanceColor.needsUpdate=true;
   st.finish();clouds.end()
 }
 return {update}
};
})(window);

const handCache=[];
for(const t of takes.slice(0,2)){
 const frames=[];
 handCache.push(frames);
 for(let i=0;i<159;i++){
   sample(t.clip,450+3*i);
   frames.push(read(gemIds[0]).lerp(read(gemIds[1]),.5).lerp(read(gemIds[3]),.29));
   if(i%12===11)yield;
 }
}
const skills=[];
for(const build of [window.makeMoon,window.makeLanding,window.makeAftermath]){
 skills.push(build(THREE,scene,skin));
 yield;
}
return (move,player)=>{
 const {clip,frame}=move;

 let take=takes.find(v=>v.clip===clip);
 if(take&&move.crackFrame)take={...take,crack:move.crackFrame,shots:[]};
 if(!take)return null;
 const f=min(take.end,max(frame,take.start));
 sample(clip,f);

 const s={...state(take,f),...pose(take,f),camera,field:true,linked:true,rig,skin,player:player(),showPlayer:false,life:1};
 s.tint=colors[s.index].clone();s.link=s.energy;
 if(move.moons){
   const local=p=>scene.worldToLocal(p.clone());
   s.targets=move.moons.map(m=>({p:local(m.p),r:m.r/scene.getWorldScale(V()).x}));
   s.corridor=local(move.safe);
   s.ruby=move.core?local(move.core.position):local(move.ruby);
   s.zones=s.targets.map(({p,r})=>[p.x-r,p.x+r,p.z-r,p.z+r]);
 }
 s.emitter=delay=>{
    if(f<452||take.abort||take.stop)return s.hand.clone();
    const frames=handCache[take.crack?1:0],u=max(0,min((f-delay-450)/3,frames.length-1.001)),i=Math.floor(u);
    return frames[i].clone().lerp(frames[i+1],u-i);
 };
 for(const skill of skills)skill.update(s);
 return s;
};
}
