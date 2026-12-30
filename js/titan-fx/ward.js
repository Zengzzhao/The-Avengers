// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function* titanWard(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
// All frame numbers are zero-based in the original 60 Hz animation.
(function(root){
 const clips=['P3_07_Ward','P3_07_Ward_Empty','P3_07_Ward_One','P3_07_Ward_Two','P3_07_Ward_BreakL','P3_07_Ward_BreakR','P3_07_Ward_Heavy','P3_08_Trace','P3_08_Trace_Point','P3_08_Trace_Back','P3_08_Trace_Wall','P3_08_Trace_Abort'];
 const lengths=[498,366,396,396,510,510,366,654,486,642,534,378];
 const rows=[
 ['P3-07',0,'满格侧闪',309,'正面三次射击填满三格。扇面锁定后有 1.2 秒横移，越过外侧边线，挥回后可反击 1.6 秒。'],
 ['wardHit',0,'反弹命中',344,'停在扇面内会被击退。三束反弹共享一次受击，不能再反弹。',342],
 ['wardEmpty',1,'停火撤屏',204,'看到蓝屏便停火。三格都为空，收盾后有 1.3 秒绕背反击。'],
 ['wardOne',2,'单格粉碎',260,'只射一发。单格储弹被握碎，紫尘没有伤害。'],
 ['wardTwo',3,'双格粉碎',265,'两次射击只点亮两格。握拳粉碎储弹，收盾后可反击 1.3 秒。'],
 ['wardBreakL',4,'左缝破盾',344,'绕向左侧，朝露出的白缝发射脉冲。出手同帧破盾优先，储弹清空，可反击 2.5 秒。'],
 ['wardBreakR',5,'右缝破盾',344,'绕向右侧击穿白缝，取消三束反弹。等对方失衡后进攻。'],
 ['wardHeavy',6,'重击压肩',184,'胸炮只压低肩背，三格仍为空，蓝屏按原定时间收回。'],
 ['wardAlly',1,'队友回收',191,'青金飞环从队友处出发，触屏后折返。只让队友开火，三格保持空白。'],
 ['wardEarly',1,'在途与回弹',200,'第一发在亮屏前已出膛，第二发已被反射过。两者都不点亮储弹格。'],
 ['wardVolley',2,'齐射一格',175,'同一次开火的三发齐射合并记一格，只会握碎，不会反射。'],
 ['wardRear',1,'绕背直击',227,'从无蓝膜的侧后方直击背部。真身受击，白缝完好，蓝屏照常收回。'],
 ['wardLift',0,'升空避让',346,'弹头转定后垂直升出扇面高度。三束沿原方向挥回，训练靶在上方安全通过。'],
 ['wardMelee',4,'贴身破缝',343,'三格蓄满后绕到左侧，近身普攻击中白缝。和挥回同帧时破盾优先，失衡 2.5 秒。'],
 ['P3-08',7,'沿原路逆行',407,'橙线只记录 3 秒。箭头反转后横向离开，魂影逆行至起点自然散去，随后可反击 1.5 秒。'],
 ['traceHit',7,'魂影追上',456,'折回已记录的路径，魂影碰到训练靶后立即消失，只结算一次。',456],
 ['tracePoint',8,'单圈避开',337,'移动过短会改成一个小圈。利用 1.3 秒预告离开原位，避开一次冲击。'],
 ['tracePointHit',8,'单圈命中',368,'留在短路径的落点内，单圈只触发一次，不再生成逆行魂影。',366],
 ['traceBack',9,'撞环反噬',438,'记录时让路线穿过绿环，出现绿色扣环后离开。魂影逆行撞环，施法者失衡 3 秒。'],
 ['traceWall',10,'新墙截断',427,'回放途中出现实体墙。魂影触墙即散，后续路径随之清除。'],
 ['traceAbort',11,'无路撤招',283,'横向没有安全退路时，记录会被清空，不会回放或触发单圈。'],
 ['traceLine',7,'直线横移',398,'沿直线移动，看到箭头掉头后垂直离开橙线。魂影沿直线退回，不会追着横移。'],
 ['traceCross',7,'自交单魂',380,'足迹两度经过同一个交点。回放按记录顺序倒走，始终只有一具魂影。'],
 ['traceLift',7,'悬空离轨',387,'飞行时悬空箭头标出记录高度。向上离开原来的轨迹，避开逆行魂影。'],
 ['traceGround',9,'地面穿环',408,'沿地面穿过绿色环缘，看见扣环后离开。魂影先撞扣环，施法者在空中失衡 3 秒。'],
 ['tracePriority',9,'撞环优先',438,'魂影触环的同一帧，训练靶也进入命中范围。绿环先判定，只有施法者受反噬。'],
 ['traceStill',8,'原地定点',368,'记录的 3 秒内完全静止。反转时只亮一个小圈，预告结束命中一次。',366]
 ];
 function events(c,hit){
  if(c<7){
   const seq=[[18,'空间'],[42,'力量'],[156,'立屏']],n=[3,0,1,2,3,3,0][c];
   seq.push(...[[174,'一格'],[199,'两格'],[224,'满格']].slice(0,n));
   if(c===6)seq.push([182,'重击']);
   seq.push([246,'停止截弹']);
   if(n===3)seq.push([270,'扇面锁定'],...(c===0?[[342,hit?'反弹命中':'挥回'],[378,'反击']]:[[342,c===4?'左缝击破':'右缝击破'],[372,'失衡']]));
   else if(n)seq.push([280,'握碎'],[300,'反击']);
   else seq.push([270,'撤屏']);
   return seq;
  }
  const seq=[[22,'时间'],[42,'灵魂'],[108,'记录足迹']];
  if(c===11)return [...seq,[288,'取消回放'],[306,'清场']];
  if(c===8)return [...seq,[288,'单圈锁定'],[366,hit?'单圈命中':'单圈消散'],[378,'反击']];
  return [...seq,[288,'箭头反转'],[366,'魂影逆行'],c===9?[438,'撞环反噬']:c===10?[426,'触墙消散']:hit?[hit,'魂影命中']:[546,'起点消散']];
 }
 function timeline(key,c,hit){
  const more={
    wardAlly:[[164,'队友出手'],[190,'不计格'],[221,'飞环归还']],
    wardEarly:[[153,'提前开火'],[159,'在途弹不计'],[199,'回弹不计']],
    wardVolley:[[168,'三发齐射'],[174,'只记一格']],
    wardRear:[[100,'移向侧后'],[220,'绕背开火'],[226,'打背未破盾']],
    wardLift:[[278,'垂直上升'],[332,'越过上界'],[342,'扇下挥回']],
    wardMelee:[[322,'接近白缝'],[334,'挥拳'],[342,'近身破盾']],
    traceLine:[[298,'垂直离线']],traceCross:[[243,'足迹自交'],[411,'首次过交点'],[501,'再过交点']],
    traceLift:[[299,'升空离轨']],traceGround:[[216,'穿环留扣']],tracePriority:[[216,'穿环留扣'],[438,'同帧优先反噬']],
    traceStill:[[108,'原地记录']]
  }[key]||[];
  const all=new Map(events(c,hit));
  for(const [f,label] of more)all.set(f,label);
  return [...all].sort((a,b)=>a[0]-b[0]);
 }
 root.stoneColors=['#bd78ff','#52c2ff','#ff5a68','#ffdf68','#49edac','#ff903e','#77beff','#58efaf'];
 root.takes=rows.map(([key,c,title,peak,note,hit],i)=>{
  const skill=c<7?7:8;
  return {key,i,c,skill,clip:clips[c],start:0,end:lengths[c]-1,ids:skill===7?[1,0]:[4,5],title,peak,note,hit,extra:(i>=8&&i<14)||i>=21,events:timeline(key,c,hit),name:skill===7?'万炮奉还':'逆时追魂'};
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
 const {skill,c,start,end,clip,key,ids:[id,next]}=row,t=f/60,u=sat((f-start)/(end-start)),gems=[0,0,0,0,0,0];
 const pulse=(a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f));
 let attack,off,fill;
 if(skill===7){
   const n=[3,0,1,2,3,3,0][c],impact=[174,199,224].slice(0,n);
   off=[378,270,300,300,362,362,270][c];
   fill=impact.reduce((out,x)=>out+smooth(x-1,x+6,f)/3,0);
   attack=.41*bell(f-156,6)+impact.reduce((out,x)=>out+.52*bell(f-x,3.1),0);
   if(key==='wardEarly')attack+=.22*bell(f-159,3)+.21*bell(f-199,3);
   if(key==='wardAlly')attack+=.21*bell(f-190,4);
   if(key==='wardRear')attack+=.33*bell(f-226,4);
   if(c===6)attack+=.62*bell(f-182,4);
   if(n===3)attack+=(c===0?1:.78)*bell(f-342,c===0?5:3.6);
   if(n===1||n===2)attack+=.46*bell(f-280,5);
 }else{
   const event=row.hit||[546,366,438,426,288][c-7];
   off=event+(c===11?18:21);
   fill=smooth(108,288,f);
   attack=.35*bell(f-108,5)+(c===11?0:.29*bell(f-288,6)+.42*bell(f-366,4));
   if(c===9||c===10||row.hit)attack+=(c===9?.94:.44)*bell(f-event,5);
 }
 const lift=skill===7?18:22;
 gems[id]=sat(pulse(lift-2,lift+20,off-17,off)*(.59+.06*sin(t*6)+.19*bell(f-66,11)+.12*fill+.39*attack));
 gems[next]=sat(pulse(41,62,off-23,off)*(.42+.06*sin(t*6+1.6)+.23*bell(f-64,9)+.32*fill+.51*attack));
 return {take:row,skill,clip,route:key,f,t,u,gems,attack,shock:0,energy:max(...gems),index:id,transit:0,hidden:false};
}
function pose(take,f){
 const rocks=gemIds.map(read),norm=normals(),palm=pos('HandL'),elbow=pos('ForearmL'),chest=pos('Chest'),head=pos('Head'),hip=pos('Hips');
 const hand=rocks[0].clone().lerp(rocks[1],.5).lerp(rocks[3],.29);
 const gem=rocks[take.ids[0]??0],hub=hip.clone().lerp(chest,.226);
 const center=hand.clone().add(V(.09,.04,.04));
 return {rocks,norm,palm,elbow,chest,head,hip,hand,gem,hub,center};
}
// P3-07. All events use the original 60 Hz clock, including the six-frame
// flight time of a pulse. No mutable capture history is needed when seeking.
(function(root){
'use strict';
const {abs,max,min,sin,cos,pow,exp,PI}=Math,tau=2*PI,half=PI/6,range=3.5;
const frac=x=>x-Math.floor(x),sat=x=>min(1,max(0,x)),bell=(u,r)=>exp(-u*u/(r*r));
const ease=(a,b,f)=>{const u=sat((f-a)/(b-a));return u*u*(3-2*u)};
const catches=[174,199,224],rounds=[3,0,1,2,3,3,0];
root.wardPath=function(T,take,f){
 const {c,key}=take,q=(a,b)=>ease(a,b,f);
 if(key==='wardAlly'||key==='wardEarly')return new T.Vector3(0,0,2.28);
 if(key==='wardRear'){
  const a=q(100,214);
  return new T.Vector3(-1.04*a-.88*sin(PI*a),0,2.28-2.95*a);
 }
 if(key==='wardLift')return new T.Vector3(0,1.28*(q(278,332)-q(375,428)),2.28);
 if(key==='wardMelee'){
  const a=q(274,332),b=q(352,401);
  return new T.Vector3(-.91*a-.54*sin(PI*a)-.49*b,.58*(q(298,332)-b),2.28-1.93*a+.9*b);
 }
 if(c===4||c===5){
  const side=c===4?-1:1;
  return new T.Vector3(side*1.53*q(274,329),0,2.28-1.26*q(280,329));
 }
 if(c===0)return key==='wardHit'?new T.Vector3(0,0,2.28+.68*q(342,363)):new T.Vector3(-1.65*q(278,334),0,2.28-.39*q(286,333));
 const retreat=q(rounds[c]?256:211,rounds[c]?332:291);
 return new T.Vector3(-1.15*retreat,0,2.28-1.47*retreat*retreat);
};
root.makeWard=function(T,scene){
 const V=(...v)=>new T.Vector3(...v),Y=V(0,1,0);
 const group=new T.Group();group.name='万炮奉还 | 截存与反射';scene.add(group);
 const {begin,finish,line,dot}=root.makeStreams(T,group);
 const curve=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n));
 const blue=[.032,.294,1],ice=[.29,.84,1],white=[.931,.965,1],violet=[.57,.067,1],lilac=[.877,.586,1],hot=[1,.265,.055];
 let seed=735971;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const noise=new T.DataTexture(titanNoiseBytes(65536,rand),256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
 const rng=Array.from({length:860},()=>Array.from({length:7},rand));
 const u=value=>({value});
 const uni={time:u(0),grain:u(noise),strength:u(0),turn:u(0),ignite:u(0),ready:u(0),burst:u(0),fan:u(0),
  pulse:u(-1),origin:u(new T.Vector2()),side:u(0)};
 const common=`
 uniform float time,strength,turn,ignite,ready,burst,fan,pulse,side;
 uniform vec2 origin;uniform sampler2D grain;
 const vec3 ice=vec3(.19,.76,1.),blue=vec3(.012,.217,.89),violet=vec3(.56,.07,1.),white=vec3(.91,.98,1.);
 float bell(float x){return exp(-x*x);}
 float n(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
 float haze(vec2 p){
  mat2 m=mat2(1.65,-1.24,1.24,1.65);
  float s=n(p)*.514;p=m*p+7.91;
  s+=.257*n(p);p=m*p+3.82;
  return s+.151*n(p)+.078*n(m*p);
 }
 `;
 function fx(geometry,vertex,fragment,order,count){
  const material=new T.ShaderMaterial({uniforms:uni,transparent:true,premultipliedAlpha:true,depthWrite:false,
   side:T.DoubleSide,toneMapped:false,forceSinglePass:true,vertexShader:common+vertex,fragmentShader:common+fragment});
  const m=count?new T.InstancedMesh(geometry,material,count):new T.Mesh(geometry,material);
  group.add(m);m.renderOrder=order;m.frustumCulled=false;return m;
 }
 // Double-curved glass. The contact ripple travels on the same surface
 // coordinates as the stored rounds and the two white, destructible seams.
 const shield=fx(new T.PlaneGeometry(2.51,2.58,76,68),`
  varying vec2 p;varying vec3 eye;
  void main(){
   p=position.xy;
   float a=p.x*.795;
   float d=length(p-origin);
   float recoil=exp(-abs(d-pulse)*9.)*sin((d-pulse)*31.)*.032;
   vec3 q=vec3(.98*sin(a),.715*p.y*(1.-.08*p.x*p.x),.98*cos(a)-.98-recoil-.058*p.y*p.y);
   vec4 v=modelViewMatrix*vec4(q,1.);eye=-v.xyz*mat3(modelViewMatrix);
   gl_Position=projectionMatrix*v;
  }`,`
 varying vec2 p;varying vec3 eye;
 float stars(vec2 p){
  vec2 id=floor(p);
  vec2 q=fract(p)-.16-.68*vec2(n(id-2.),n(id+79.));
  float glow=n(id+26.);
  return smoothstep(.64,.99,glow)*(bell(length(q)/(.063+.05*glow))+.19*bell(4.*length(q)));
 }
 float cell(vec2 v){
  vec2 h=vec2(1.,1.73205);
  vec2 a=mod(v,h)-.5*h,b=mod(v-.5*h,h)-.5*h;
  vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
  return max(dot(q,vec2(.5,.866025)),q.x);
 }
 void main(){
  float t=time;vec2 a=abs(p);
  vec2 d=a-vec2(.885);
  float border=min(max(d.x,d.y),0.)+length(max(d,0.))-.115;
  if(border>.212)discard;
  float inside=1.-smoothstep(-.004,.005,border);
  vec2 st=p+.096*normalize(eye).xy;
  float arc=haze(vec2(st.x*4.+t*.3,st.y*5.-t*.21));
  float plasma=haze(st*vec2(8.,12.)+arc*2.3-t*.23);
  float swath=bell((st.y-.39*st.x+.16*sin(st.x*3.+t)+.56*(arc-.5))*3.9);
  float speck=stars(st*14.3+.09*t)+.45*stars(st*27.1-.16*t);
  float hex=cell(p*5.66);
  float vein=bell((hex-.482)*48.);
  float hitD=length(p-origin);
  float wave=pulse<0.?0.:exp(-pulse*1.03)*bell((pulse-hitD)*12.);
  float flow=bell((fract(border*3.1+t*.66+.12*plasma)-.5)*12.);
  float lip=bell(border*116.);
  float rim=exp(-abs(border)*10.);
  float tips=bell((a.x-.994)*71.)*(1.-smoothstep(.836,.943,a.y));
  float ripple=bell((border+.059+.013*plasma)*147.);
  float caustic=bell((border+.15+.045*sin(7.*p.x-t*3.+p.y)+.09*(plasma-.5))*65.);
  vec3 tone=mix(blue,vec3(.32,.067,.88),.32*turn+.17*arc);
  vec3 col=inside*(tone*(.062+.24*swath*plasma+.36*arc*arc*arc+.075*vein+.16*flow*rim)
    +ice*vein*(.033+wave*.43)+speck*vec3(.49,.79,1.)+.22*violet*caustic);
  col+=rim*tone*(.48+.48*plasma);
  col+=ice*(.84*lip+.47*ripple+.41*caustic*arc);
  col+=vec3(.86,.97,1.)*tips*(.35+.89*ready);
  col+=wave*inside*(ice*(.61+.38*arc)+.41*white*vein);
  float edgeFlare=bell((p.x-side)*9.)*abs(side);
  col+=ice*edgeFlare*burst*1.1;
  col+=inside*(blue*.34+violet*.25)*ignite;
  gl_FragColor=vec4(col*strength,inside*strength*(.112+.22*arc+.17*swath));
 }`,6);
 // A world-space fan of radius 3.5 m. Its angle comes from the F270
 // sample, never from the player's later lateral position.
 const floor=fx(new T.PlaneGeometry(4.17,3.97),`
 varying vec2 p;
 void main(){p=vec2(position.x,1.79-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
 `,`
 varying vec2 p;
 void main(){
  float r=length(p),a=atan(abs(p.x),p.y);
  float d=max((a-.5235988)*r,r-3.5);
  if(d>.22||p.y<.0)discard;
  float fill=1.-smoothstep(-.005,.005,d);
  float fog=haze(p*vec2(6.,7.)-time*.52);
  float wave=fract(r*1.26-time*1.66);
  float band=bell((wave-.5)*6.);
  float lane=bell(min(a,abs(a-.35))*r*11.);
  float dash=bell((fract(a*27.+.25)-.5)*8.)*bell((r-3.416)*22.);
  vec3 rgb=fill*(vec3(.176,.024,.365)*(.47+.61*fog+.245*band)+violet*(.18*band+.14)*lane);
  rgb+=violet*(.61*exp(-abs(d)*17.)+dash*.79)+vec3(.84,.63,1.)*bell(d*145.);
  rgb+=violet*fill*ignite*(.33*lane+.17);
  gl_FragColor=vec4(rgb*fan,fan*fill*.192);
 }`,3);
 floor.rotation.x=-PI/2;floor.position.set(0,.014,1.79);
 const glass=fx(new T.OctahedronGeometry(1,0),`
 varying vec3 v;varying float azure;
 void main(){
  vec4 q=modelViewMatrix*instanceMatrix*vec4(position,1.);v=-q.xyz;
  azure=instanceColor.r;gl_Position=projectionMatrix*q;
 }`,`
 varying vec3 v;varying float azure;
 void main(){
  vec3 nrm=normalize(cross(dFdx(v),dFdy(v))),r=reflect(-normalize(v),nrm);
  float g=.62*bell((r.x+.34)*7.)+.67*bell((r.y-.76)*11.);
  vec3 c=mix(violet,blue,azure);
  gl_FragColor=vec4(c*(.53+.37*abs(r.z))+white*g,.77);
 }`,10,468);
 glass.setColorAt(0,new T.Color(1,1,1));
 const cyanShard=new T.Color(1,0,0),purpleShard=new T.Color(0,0,1);
 const dummy=new T.Object3D();
 const gun=[-1,0,1].map(k=>{
  const dart=new T.Group();group.add(dart);
  const core=new T.MeshBasicMaterial({color:0xf6daff,toneMapped:false});
  const fin=new T.MeshStandardMaterial({color:0xad48ff,metalness:.69,roughness:.19,emissive:0x841ad2,emissiveIntensity:.49,flatShading:true});
  const part=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);dart.add(o);o.position.set(x,y,z);return o};
  part(new T.ConeGeometry(.041,.145,7),core,0,.052,0);
  part(new T.CylinderGeometry(.041,.023,.101,7),fin,0,-.069,0);
  for(let i=0;i<4;i++){
   const a=PI*.5*i;
   const m=part(new T.OctahedronGeometry(1),fin,.038*cos(a),-.053,.038*sin(a));
   m.scale.set(.014,.077,.014);
  }
  const socket=new T.Group();group.add(socket);
  const plate=new T.Mesh(new T.OctahedronGeometry(.088),new T.MeshBasicMaterial({color:0x122541,toneMapped:false}));
  plate.scale.set(1,.74,.31);socket.add(plate);
  return {dart,fin,core,socket,plate};
 });
 const polar=(theta,r,y)=>V(r*sin(theta),y,r*cos(theta));
 const mount=(x,y)=>V(.98*sin(.795*x),.715*y*(1-.08*x*x),.98*cos(.795*x)-.98-.058*y*y);
 const impactY=-.182;
 const position=(k)=>mount(k*.48,impactY).add(V(0,1.003,.585));
 const purple=new T.Color(0xb12bff),cyan=new T.Color(0x2adfff);
 function update(s){
  const {camera,take,gem,hand,palm,rocks,f,t}=s;
  const c=take.c,count=rounds[c],full=count===3,low=count===1||count===2,heavy=c===6;
  const broken=c===4||c===5,side=c===4?-1:c===5?1:0,hit=take.key==='wardHit';
  const ally=take.key==='wardAlly',early=take.key==='wardEarly',rear=take.key==='wardRear';
  const melee=take.key==='wardMelee',lift=take.key==='wardLift',volley=take.key==='wardVolley';
  const aqua=[.036,1,.69],gold=[1,.618,.068];
  const end=broken?372:full?378:low?300:270;
  group.visible=s.skill===7&&f>=18&&f<end;
  if(!group.visible)return;
  begin(camera.userData.pxH||900);glass.count=0;
  const up=(a,b)=>ease(a,b,f),pulse=(n,w)=>bell(f-n,w);
  const turn=full?up(246,270):0,fall=full?up(342,broken?349:354):low?up(248,280):up(246,270);
  const grow=up(70,156),weight=up(70,97)*(1-fall);
  const guard=up(146,156);
  const flare=full&&!broken&&f>=342?1-up(346,376):0;
  const snap=broken&&f>=342?1-up(342,355):0;
  const crush=low?up(246,280):0,back=heavy?pulse(188,7):0;
  const fan=full&&f>=270?(broken?(f<342?1:0):1-up(351,378)):0;
  const handoff=full?up(342,366):low?up(280,300):up(246,270);
  const wrist=hand.clone().lerp(palm,.58);
  const link=up(42,78)*(1-handoff),spark=up(18,39)*(1-handoff);
  const cPos=V(0,1.003,.585-back*.046);
  let idx=-1,age=999;
  for(let j=0;j<count;j++)if(f>=catches[j]){idx=j;age=f-catches[j]}
  if(heavy&&f>=182){idx=1;age=f-182}
  if(ally&&f>=190){idx=0;age=f-190}
  if(early&&f>=159){idx=f<199?0:2;age=f-(idx===0?159:199)}
  const ripple=age<21?age*.092:-1,shock=pulse(156,5)*.78+(idx>=0?bell(age,4.2):0)+.51*pulse(270,6)*turn;
  uni.time.value=t;uni.strength.value=weight;uni.ready.value=guard;
  uni.turn.value=turn;uni.fan.value=fan;uni.ignite.value=shock+.84*flare;
  uni.pulse.value=ripple;uni.origin.value.set((idx-1)*.48,impactY);uni.burst.value=snap;uni.side.value=side;
  shield.visible=weight>.001;
  shield.position.copy(wrist).lerp(cPos,up(68,112)*(1-crush));
  const width=(.016+.984*grow)*(1-(full?.04:.963)*fall);
  shield.scale.set(width,(.126+.874*up(71,130))*(1-.162*back)*(1-(full?.22:.97)*fall),width);
  const surf=(x,y)=>mount(x,y).multiply(shield.scale).add(shield.position);
  floor.visible=fan>0;
  function streak(points,hue,width,light,taper=.13){
   line(points,hue,width*2.83,light*.25,taper);line(points,hue,width,light,taper);
  }
  function shard(p,size,rot,azure){
   if(size<.00045||p.y<0)return;
   dummy.position.copy(p);dummy.rotation.set(rot,rot*.7+.35,rot*1.77);
   dummy.scale.set(.57*size,1.61*size,.41*size);dummy.updateMatrix();
   glass.setMatrixAt(glass.count,dummy.matrix);glass.setColorAt(glass.count++,azure?cyanShard:purpleShard);
  }
  function explode(center,on,span,n,radius,hue,azure){
   const age=f-on;if(age<0||age>=span)return;
   const u=sat(age/span),glow=1-u*u,fly=1-(1-u)**2;
   dot(center,hue,1.25*radius,glow*(1-u)*2.26,-1);dot(center,white,.79*radius,glow*(1-u)*2.81,2.1);
   for(let i=0;i<n;i++){
    const [a,b,c,d,e,g,h]=rng[i+342],theta=tau*c,v=2*b-1;
    const delta=V(cos(theta),v,sin(theta)).normalize().multiplyScalar(radius*(.16+.86*d));
    const p=center.clone().addScaledVector(delta,fly);
    p.y+=u*.19-g*u*u*.39;
    if(p.y<.009)continue;
    dot(p,i%5?hue:white,(.019+.081*h)*glow,glow*1.6,.51);
    if(i%3===0)shard(p,(.009+.057*pow(e,2))*glow,a*17+t*17,azure);
    else if(i%4===1)line([p,p.clone().addScaledVector(delta,-.16*(1-u))],hue,.015,glow,0);
   }
  }
  // Space raises the membrane first. Separate blue and violet streams
  // spiral from their actual glove stones into the centre of the glass.
  for(let j=0;j<2;j++){
   const stone=j?rocks[0]:gem,hue=j?violet:blue,alpha=j?link:spark;
   dot(stone,hue,.263,1.64*alpha,-1);dot(stone,white,.077,alpha,1.37);
   if(alpha<.01)continue;
   const join=wrist.clone().add(V(.063,.039,.09)).lerp(surf(0,.025),up(67,126));
   for(let k=0;k<3;k++){
    const wire=v=>{
     const angle=k*tau/3+v*6.8+5.7*t+j*PI;
     return stone.clone().lerp(join,v).addScaledVector(V(cos(angle),sin(angle),sin(angle*.71)),(.033+.016*k+.039*(1-grow))*sin(PI*v));
    };
    const a=alpha*(1-.54*grow);
    streak(curve(29,wire),hue,.009,a);
    for(let i=0;i<12;i++)dot(wire(frac((i+.43*k)/12+t*1.26)),hue,.046,a,.3);
   }
  }
  if(weight>.001){
   for(const sign of [-1,1]){
    const exposed=side===sign?up(287,316):0;
    const seam=curve(58,v=>surf(sign,(v-.5)*1.811));
    streak(seam,blue,.094,weight*(.51+.54*guard),.043);
    streak(seam,white,.034+exposed*.021,weight*(.44+1.35*guard),.027);
    for(const edge of [-1,1]){
     const q=surf(sign,edge*.882);
     dot(q,ice,.254,weight,1.31);dot(q,white,.143,weight*1.3,2.1);
     const points=curve(37,u=>surf((2*u-1)*.963,edge));
     if(sign===1)streak(points,ice,.022,weight*(.68+.61*guard));
    }
    if(exposed){
     const p=surf(sign,0);
     dot(p,ice,.59,exposed*weight,-1);
     for(const k of [-1,1]){
      const y=k*(.16+.072*sin(8.4*t));
      line([p.clone().add(V(-.078,y+k*.085,.024)),p.clone().add(V(0,y,.064)),p.clone().add(V(.078,y+k*.085,.024))],white,.028,weight*exposed*1.73,0);
     }
    }
   }
   for(let i=0;i<171;i++){
    const [a,b,c,d,e,h]=rng[i],life=frac(t*(.29+b*.58)+a),glint=weight*sin(life*PI);
    const p=surf((i%2?1:-1)*(1+.29*life*e),(c-.51)*1.92+.28*life);
    p.z+=(h-.51)*life*.31;
    if(i%5===0)shard(p,(.004+.018*d)*glint,a*22+t*4,true);
    else dot(p,i%3?blue:ice,.015+.054*h,glint*1.48,.41);
   }
   // Moving cross-sections show where the shield bends away from the hand.
   for(let j=0;j<3;j++){
    const q=frac(t*.41+j/3);
    line(curve(50,u=>surf(2*u-1,2*q-1)),blue,.012,weight*sin(q*PI)*.75,.31);
   }
  }
  // Fire from the android's launch pose, retaining the original position
  // during flight. A chest attack reaches the guard on the firing frame.
  function incoming(at,to,chest=false){
   const birth=chest?at:at-6,head=f-birth;
   if(head<-(chest?13:0)||f>at+(chest?11:6))return;
   const from=root.wardPath(T,take,birth);
   const muzzle=chest?V(0,.364,.075):V(.109,.409,.136);
   from.add(muzzle.applyAxisAngle(Y,Math.atan2(-from.x,-from.z)));
   const q=chest?1:sat(head/6);
   const p=from.clone().lerp(to,q);
   const intensity=(chest?up(at-13,at):1)*(1-up(at,at+(chest?11:4)));
   const hue=chest?hot:ice;
   dot(from,hue,chest?.61:.289,intensity*1.77,-1);
   dot(from,white,chest?.277:.154,intensity*1.76,1.82);
   if(head<0)return;
   const thick=chest?.104:.044;
   streak([from,p],hue,thick,intensity*1.68,0);
   line([from,p],white,thick*.36,intensity*1.83,0);
   dot(p,hue,chest?.776:.366,intensity*1.97,-1);dot(p,white,.211,intensity*1.6,1.3);
   if(chest){
    for(let j=0;j<5;j++){
     const a=j*tau/5+t*23;
     const path=curve(19,v=>from.clone().lerp(to,v).addScaledVector(V(cos(a+v*7),sin(a+v*7),0),sin(PI*v)*.066));
     line(path,hot,.022,intensity);
    }
   }
  }
  if(heavy){
   incoming(182,position(0),true);
   explode(position(0),182,17,97,.419,hot,true);
  }
  // Other sources ripple across the membrane without adding a socket.
  if(ally&&f>108&&f<253){
   const base=V(-1.24,.894,1.83),nose=V(-.106,.018,-.068).add(base);
   const ready=up(108,129)*(1-up(231,253)),goal=position(-1);
   const arc=(p,r,phase=0,span=tau)=>curve(48,u=>{
    const a=phase+u*span;return p.clone().add(V(cos(a)*r,-.53*r*sin(a),.848*r*sin(a)));
   });
   // A non-player launcher has two stabilisers and a teal rotor.
   for(const side of [-1,1]){
    const end=base.clone().add(V(.18*side,0,0));
    streak([base,end],gold,.06,ready);
    streak(arc(end,.08,side*t*6,5.2),aqua,.031,ready*1.22);
    dot(end,aqua,.212,ready*1.29,.94);
    for(let j=0;j<13;j++)dot(end.clone().add(V(0,-frac(j/13+t*3)*.153,0)),aqua,.027,ready*.27);
   }
   streak(arc(base,.099),gold,.073,ready*1.31);
   dot(base,aqua,.366,ready*1.79,1.14);dot(base,white,.126,ready*1.75,1.62);
   const path=x=>{
    const going=x<190,u=going?sat((x-164)/26):sat((x-190)/31);
    const v=sin(PI*u);
    return nose.clone().lerp(goal,going?u:1-u).add(V((going?.24:-.28)*v,(going?.51:-.27)*v,0));
   };
   const a=up(148,164)*(1-up(221,227)),p=path(f);
   if(a){
    for(const sign of [-1,1]){
     streak(arc(p,.156,t*21+(sign>0?PI:0),2.59),aqua,.033,a*1.27);
     streak(arc(p,.109,t*21+(sign>0?PI:0),2.77),gold,.029,a*1.46);
    }
    dot(p,gold,.221,a*.83,.14);
    for(let j=-1;j<=1;j++)streak(curve(32,u=>path(f-11*u).add(V(.064*j,.035*j,0))),j?gold:aqua,.026,a,.02);
   }
   explode(goal,190,19,93,.347,aqua,true);explode(base,221,15,44,.21,gold,false);
  }
  if(early){
   incoming(159,position(-1));explode(position(-1),159,16,87,.314,ice,true);
   // The previously bounced projectile loops back from the side.
   if(f>=171&&f<207){
    const p=position(1),a=up(171,175)*(1-up(199,207));
    const at=x=>{const q=sat((x-171)/28),v=sin(q*PI);return V(1.35,.45,2.29).lerp(p,q).add(V(.18*v,.76*v,-.18*v))};
    for(let j=0;j<4;j++){
     const tr=curve(29,u=>{const q=f-13*u,r=t*15+j*PI/2-7*u;return at(q).add(V(.063*sin(r),.063*cos(r),0))});
     streak(tr,j%2?lilac:violet,.036,a*1.3,.02);
    }
    dot(at(f),violet,.481,a*1.82,1);dot(at(f),white,.143,a*1.6,2);
   }
   explode(position(1),199,18,86,.377,lilac,true);
  }
  if(volley){
   for(const k of [0,1]){
    const p=position(k);incoming(174,p);
    if(f>=174&&f<190){
     const q=up(174,190);
     // All three pellets feed one captured charge.
     const point=u=>p.clone().lerp(position(-1),u).add(V(0,.27*sin(PI*u),.16*sin(PI*u)));
     streak(curve(19,u=>point(q*u)),ice,.036,1-q);
     dot(point(q),aqua,.28,1.48*(1-q),1.11);
    }
   }
  }
  if(rear){
   const p=s.chest.clone().add(V(-.116,.021,-.157));
   incoming(226,p);explode(p,226,20,125,.441,hot,false);
   const q=up(226,246),r=.095+.269*q;
   if(q>0&&q<1)streak(curve(42,u=>p.clone().add(V(.71*cos(tau*u),sin(tau*u),-.71*cos(tau*u)).multiplyScalar(r))),gold,.041,1-q);
  }
  if(melee&&f>=328&&f<356){
   const q=up(329,342),end=V(-.70,1.003,.29),w=up(328,336)*(1-up(342,356));
   const cut=u=>V(-1.158,.695,.533).lerp(end,u).add(V(-.097*sin(u*PI),.135*sin(u*PI),.119*sin(u*PI)));
   for(let j=0;j<9;j++){
    const v=j/8;
    streak(curve(23,u=>cut(q*u).add(V(-.106*v*(1-u),.097*v*(1-u),0))),j===0?white:gold,j===0?.047:.021,w*(1-.63*v),.01);
   }
   dot(cut(q),gold,.377,w*2,.59);dot(cut(q),white,.154,w*1.87,1.45);
   explode(end,342,10,65,.429,gold,false);
  }else if(broken&&!melee)incoming(342,V(.70*side,1.003,.29));
  // Each suspended dart has its own local axis. It turns tip first during
  // F246–270, exactly as the three outgoing directions are fixed.
  for(let j=0;j<3;j++){
   const k=j-1,{dart,socket,plate,fin,core}=gun[j],at=catches[j];
   const captured=j<count&&f>=at;
   socket.visible=guard*weight>.002&&f<342;
   if(socket.visible){
    const hold=shield.position.clone().add(V(.245*k,shield.scale.y*.844,.047));
    const fill=captured?up(at-.9,at+3):0,opacity=weight*guard;
    socket.position.copy(hold);socket.rotation.y=k*.29;socket.scale.setScalar(opacity);
    plate.material.color.setHex(captured?0x9121ff:0x12314f);
    const slot=curve(4,v=>hold.clone().add(V(.101*sin(v*tau),.075*cos(v*tau),.007)));
    streak(slot,fill?lilac:ice,.019,opacity*(.76+fill),0);
    dot(hold,fill?violet:blue,.281,opacity*(.65+fill),-1);
    if(fill)dot(hold.clone().add(V(0,0,.031)),white,.146,opacity*fill,1.22);
   }
   dart.visible=captured&&f<(low?280:342);
   if(j>=count)continue;
   const base=position(k);
   incoming(at,base);explode(base,at,14,61,.263,ice,true);
   if(!dart.visible)continue;
   const point=base.clone().add(V(0,.024*sin(j*1.7+t*5.7),.123+.026*sin(t*4.21+j)));
   if(full)point.lerp(polar(k*.35,.85,.684+.031*cos(t*6+j)),turn);
   if(low)point.lerp(wrist,crush);
   dart.position.copy(point);
   const tilt=(1-turn)*.237-turn*.11;
   const angle=PI*(1-turn)+k*.35*turn;
   const direction=polar(angle,cos(tilt),sin(tilt));
   dart.quaternion.setFromUnitVectors(Y,direction);dart.rotateY(6*t+j);
   const level=up(at-1,at+3)*(1-crush*.62);
   dart.scale.setScalar(level);
   const change=up(at,at+11);
   fin.color.copy(cyan).lerp(purple,change);fin.emissive.copy(fin.color);
   core.color.setHex(0xc9ffff).lerp(new T.Color(0xfaddff),change);
   dot(point,change>.31?violet:ice,.43,level*1.96,-1);
   dot(point.clone().addScaledVector(direction,.106),white,.116,level*1.66,1.39);
   for(let h=0;h<2;h++){
    const arc=curve(34,v=>{
     const a=v*4.77+t*4.11+h*PI;
     return V(.085*cos(a),.131*(v-.5),.085*sin(a)).applyQuaternion(dart.quaternion).add(point);
    });
    line(arc,h?lilac:violet,.015,level*1.43);
   }
  }
  if(low)explode(wrist,280,20,198,.562,violet,false);
  if(fan){
   if(lift){
    // Feet can clear the upper plane by rising above lock height + .53 m.
    const clear=up(300,311),h=.53;
    for(const y of [.024,h]){
     streak(curve(82,u=>polar(half*(2*u-1),range,y)),lilac,.022,.965*fan);
     for(const a of [-half,half])streak([polar(a,.84,y),polar(a,range,y)],lilac,.019,.87*fan);
    }
    const p=root.wardPath(T,take,f);
    for(let i=0;i<7;i++){
     const a=half*(i-3)/3;
     line([polar(a,range,.023),polar(a,range,h)],lilac,.016,fan*.76,0);
    }
    if(clear){
     const point=p.clone().add(V(0,-.013,0));
     streak(curve(36,u=>point.clone().add(V(.189*sin(tau*u),0,.189*cos(tau*u)))),aqua,.028,fan*clear*1.36);
     for(const sign of [-1,1]){
      const here=point.clone().add(V(sign*.252,0,0));
      streak([here,V(here.x,h,here.z)],aqua,.015,fan*.67*clear);
      streak([here.clone().add(V(-.063,-.092,0)),here,here.clone().add(V(.063,-.092,0))],aqua,.038,fan*clear*1.34,0);
     }
    }
   }
   for(const sign of [-1,1]){
    const a=sign*half;
    const base=polar(a,range,.029),top=polar(a,range,lift?.53:1.05);
    streak([polar(a,.12,.029),base],lilac,.027,fan*1.42,0);
    line([polar(a,.73,top.y),top],violet,.012,fan*.68,0);
    line([base,top],lilac,.017,fan*.84,0);
    dot(base,lilac,.19,fan,1.16);
    for(let j=0;j<16;j++){
     const k=frac(j/16+t*.19),x=.75+2.75*k;
     line([polar(a,x,.028),polar(a,x,.13)],lilac,.009,.77*fan,0);
    }
   }
   for(const k of [-1,0,1]){
    const a=k*.35;
    const normal=V(cos(a),0,-sin(a));
    for(let j=0;j<4;j++){
     const r=1.124+j*.466+.079*sin(4*t+j*.2),strength=fan*(.87+.33*cos(6*t-j*1.27));
     const points=[-1,0,1].map(i=>polar(a,r-.135*abs(i),.035).addScaledVector(normal,.093*i));
     streak(points,lilac,.038,1.74*strength,0);
    }
    if(flare){
     const start=polar(a,.85,.684+.031*cos(34.2+k+1)),finish=polar(a,3.49,.239);
     const ray=v=>start.clone().lerp(finish,v);
     const mag=flare*(1.17-up(345,367)*.73);
     streak([start,finish],violet,.162,1.67*mag,0);
     streak([start,finish],lilac,.067,1.78*mag,0);
     line([start,finish],white,.034,mag*1.98,0);
     const erode=up(342,361);
     for(let j=0;j<9;j++){
      const bolt=curve(48,v=>{
       const phase=6.4*v+j*2.399+sin(26*v+j*3.3+14*t)*.36-t*18;
       const r=(.063+.074*erode+.038*sin(31*v-j*6))*sin(PI*v);
       return ray(v).addScaledVector(normal,r*cos(phase)).addScaledVector(Y,r*sin(phase));
      });
      line(bolt,j%2?lilac:violet,.014+.014*(j%3),mag,.063);
     }
     dot(start,violet,.91,mag*2.31,-1);dot(start,white,.41,mag*2.81,2.91);
     dot(finish,violet,1.15,mag*2.03,-1);dot(finish,white,.38,mag*1.84,1.19);
     for(let j=0;j<69;j++){
      const [a,b,c,d,e,h]=rng[j+72*(k+1)],q=frac(a+t*(.87+b));
      const p=ray(q).addScaledVector(normal,(c-.5)*(.22+.37*erode)).addScaledVector(Y,(d-.5)*.31);
      dot(p,j%4?violet:lilac,.037+.077*e,mag*sin(PI*q),.43);
      if(j%6===0)shard(p,mag*.024*h,21*t+a*2,false);
     }
    }
   }
   if(flare&&hit)explode(V(0,.31,2.28),342,20,157,.558,lilac,false);
  }
  if(broken&&f>=342){
   const target=V(.70*side,1.003,.29),u=up(342,372),age=f-342;
   explode(target,342,27,157,.73,ice,true);
   for(let j=0;j<199;j++){
    const [a,b,c,d,e,h,g]=rng[j+576],q=1-a*2;
    const p=mount(q,2*b-1).add(cPos);
    const progress=sat((age-3*(1-q*side))/24);
    const travel=1-(1-progress)**2;
    const vec=V((q*.43+.67*(h-.5))-.14*side,(b-.32)*.95,(g-.29)*1.07).multiplyScalar(travel);
    p.add(vec);p.y-=progress*progress*.69;
    const size=(.016+.082*e*e)*(1-progress*progress);
    shard(p,size,d*tau+age*.14+c*progress*9,j%6!==1);
    if(p.y>0)dot(p,j%5?blue:white,.079,1-progress,.61);
   }
   for(let j=0;j<18;j++){
    const [a,b,c,d,e,h,g]=rng[j+115];
    const crack=curve(11,v=>{
     const q=side*(1-2*v*a);
     return mount(q,v*(2*b-1)+sin(21*v+11*c)*.093*v).add(cPos).add(V(0,0,.019+.41*u));
    });
    line(crack,j%2?ice:white,.022,snap*1.31);
   }
  }
  glass.visible=glass.count>0;glass.instanceMatrix.needsUpdate=true;glass.instanceColor.needsUpdate=true;
  finish();
 }
 return {update};
};
})(window);


// P3-08. Match the trial’s 181 world-space positions, including both ends of the trace.
(()=>{
 'use strict';
 const {min,max,PI,sin,cos,abs,sqrt,exp,floor}=Math,tau=2*PI;
 const sat=x=>max(0,min(1,x)),fract=x=>x-floor(x),rnd=i=>fract(sin(i*23.165+3.7)*7812.13);
 const rise=(a,b,f)=>{const u=sat((f-a)/(b-a));return u*u*(3-2*u)};
 const strip=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 function route(T,c,u,key){
  if(key==='traceStill')return new T.Vector3(0,0,1.83);
  if(key==='traceLine')return new T.Vector3(-1.48+2.96*u,0,1.72);
  if(key==='traceCross'){
   const angle=tau*(u-.25);
   return new T.Vector3(1.31*sin(angle),0,1.79+.476*sin(2*angle));
  }
  if(key==='traceLift')return new T.Vector3(-1.52+3.04*u,.32+.457*sin(PI*u)+.07*u,1.77+.137*sin(tau*u));
  if(key==='traceGround'||key==='tracePriority'){
    const v=u-.6,w=max(0,v)**2;
    return new T.Vector3(1.2*v+2.9*w,0,.91+.88*v+2.2*w);
  }
  if(c===8)return new T.Vector3(.467+.064*u,0,1.83);
  if(c===9){
   const v=u-.6,phi=1.95*v,r=.91+1.14*v+1.68*v*v+2.1*max(0,v)**2;
   return new T.Vector3(r*sin(phi),.47,r*cos(phi));
  }
  return new T.Vector3(-1.53+3.06*u,0,1.78+.405*sin(tau*u));
 }
 window.tracePath=(T,take,f)=>{
  const {key,c}=take,u=sat((f-108)/180),p=route(T,c,u,key);
  if(f<=288||c===11)return p;
  if(key==='traceLine')p.z+=.87*rise(298,348,f);
  else if(key==='traceLift')p.y+=.95*rise(299,352,f);
  else if(key==='traceCross')p.z+=.80*rise(297,352,f);
  else if(key==='tracePriority'){
   // At F437.5 the moving soul is still east of the trigger. At F438
   // it touches the target and green edge together; the edge takes priority.
   p.lerp(new T.Vector3(-.22,0,1.66),rise(289,348,f));
   p.z-=.75*rise(351,414,f);
   if(f>=414)p.set(-.22,0,.91);
   p.x-=.61*rise(462,518,f);
  }else if(c===8){
   if(key==='tracePoint')p.x-=1.07*rise(295,345,f);
   else p.z+=.285*rise(366,382,f);
  }else if(key==='traceHit'){
   p.z+=.789*rise(298,348,f);
   p.lerp(new T.Vector3(-.2199999,0,1.78),rise(352,432,f));
   p.z+=.337*rise(456,477,f);
  }else p.lerp(new T.Vector3(1.22,p.y,2.63),rise(297,357,f));
  return p;
 };
 window.makeTrace=(T,scene)=>{
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const group=new T.Group();group.name='P3-08 | 逆时追魂';group.visible=false;scene.add(group);
  const st=window.makeStreams(T,group),{line,dot}=st;
  const gold=[1,.405,.058],fire=[1,.177,.015],honey=[1,.684,.204],white=[1,.92,.71],ice=[.24,.88,1];
  // Anatomical volumes use one shader and one draw, with a flowing current in local space.
  const vertices=[],normals=[],limbs=[];
  let limb=0;
  function oval(a,b,xr,zr=xr){
    const d=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());
    const m=a.clone().lerp(b,.5),g=new T.SphereGeometry(1,20,15).scale(xr,d.length()*.5,zr).applyQuaternion(q).translate(m.x,m.y,m.z);
    const {position:p,normal:n}=g.attributes;
    for(const i of g.index.array){vertices.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i));limbs.push(limb)}
    g.dispose();
  }
  oval(V(0,.46,.046),V(0,.581,.086),.052,.055);
  oval(V(0,.412,.036),V(0,.489,.059),.031);
  oval(V(0,.293,-.008),V(0,.455,.034),.077,.054);
  oval(V(0,.231,-.012),V(0,.374,.009),.053,.041);
  oval(V(0,.211,-.018),V(0,.298,-.01),.066,.048);
  for(const side of [-1,1]){
    limb=side;
    const v=(x,y,z)=>V(x*side,y,z);
    const elbow=v(.137,.319,-.047),wrist=v(.194,.256,-.119);
    oval(v(.024,.401,.024),v(.108,.403,.006),.033);
    oval(v(.072,.43,.023),elbow.clone().add(v(.007,-.018,-.005)),.027);
    oval(elbow.clone().add(v(-.01,.011,.011)),wrist,.022);
    oval(v(.179,.277,-.104),v(.213,.237,-.148),.016,.021);
    for(let j=-1;j<=1;j++)oval(v(.206+.009*j,.249,-.137),v(.222+.012*j,.215+.008*abs(j),-.161),.005);
    const leg=side*.02;
    limb=side*2;
    oval(v(.033,.275,-.017),v(.062,.12,.008+leg),.038,.041);
    limb=side*3;
    oval(v(.06,.163,.013+leg),v(.074,.012,-.066+leg),.028,.029);
    oval(v(.073,.061,-.052+leg),v(.088,.004,-.015+leg),.017,.031);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  geo.setAttribute('limb',new T.Float32BufferAttribute(limbs,1));
  const uniforms={tick:{value:0},alpha:{value:0},running:{value:0}};
  const spirit=new T.Mesh(geo,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,toneMapped:false,side:T.FrontSide,
   vertexShader:`
    varying vec3 p,n,v;uniform float tick,running;attribute float limb;
    mat2 flex(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
     p=position;
     vec3 norm=normal;
     float side=sign(limb),phase=10.3*tick+side*1.5707963;
     float gait=sin(phase)*running;
     if(abs(limb)>1.5){
      if(abs(limb)>2.5){
       vec2 knee=vec2(.142,.011+side*.02);
       mat2 hinge=flex(.83*running*max(0.,cos(phase)));
       p.yz=knee+hinge*(p.yz-knee);norm.yz=hinge*norm.yz;
      }
      vec2 hip=vec2(.251,-.009);
      mat2 thigh=flex(.52*gait-.19*running);
      p.yz=hip+thigh*(p.yz-hip);norm.yz=thigh*norm.yz;
     }else if(abs(limb)>.5){
      vec2 shoulder=vec2(.415,.016);
      mat2 armSwing=flex(-.67*gait-.42*running);
      p.yz=shoulder+armSwing*(p.yz-shoulder);norm.yz=armSwing*norm.yz;
     }
     float d=.005*sin(27.*p.y+tick*5.)+.004*sin(53.*p.y-tick*3.);
     p.x+=d;p.z+=.013*cos(p.y*10.+tick*4.);
     float arm=smoothstep(.084,.213,abs(p.x));
     p.y+=.032*arm*sin(6.*tick+p.x*7.);
     p.z+=.019*arm*cos(4.5*tick);
     vec4 mv=modelViewMatrix*vec4(p,1.);
     n=normalMatrix*norm;v=-mv.xyz;
     gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`
    varying vec3 p,n,v;uniform float tick,alpha;
    float h(vec2 q){vec3 r=fract(q.xyx*.1031);r+=dot(r,r.yxz+33.33);return fract((r.x+r.y)*r.z);}
    float noise(vec2 q){
     vec2 f=fract(q),i=floor(q);f=f*f*(3.-2.*f);
     return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
    }
    void main(){
     float rim=pow(1.-abs(dot(normalize(n),normalize(v))),1.4);
     vec2 q=vec2(p.x+.78*p.z+.024*sin(p.y*32.-tick*3.),p.y-.33*tick);
     float wisps=noise(q*vec2(47.,12.));
     float flow=noise(q*vec2(127.,31.)+wisps*1.6);
     float l=pow(1.-abs(flow-.58),9.);
     float core=exp(-length((p-vec3(0,.38,.05))*vec3(21.,14.,12.)));
     vec3 c=mix(vec3(.66,.074,.004),vec3(1.13,.49,.057),wisps);
     c+=vec3(.65,.33,.073)*l+vec3(1.16,.86,.43)*rim+vec3(1.,.97,.64)*core;
     float eyes=exp(-length((p-vec3(.026,.523,.114))*vec3(35.,207.,39.)))+
                exp(-length((p-vec3(-.026,.523,.114))*vec3(35.,207.,39.)));
     c+=vec3(1.,.97,.68)*eyes;
     gl_FragColor=vec4(c,alpha*min(1.,.57+rim+.23*flow));
    }`
  }));
  spirit.name='逆行 | 时间残像';spirit.renderOrder=8;group.add(spirit);
  const jade=[.028,1,.416],mint=[.37,1,.683],teal=[.034,.58,.38],red=[1,.09,.018];
  const U={time:{value:0},green:{value:0},flow:{value:0},replay:{value:0},flash:{value:0}};
  const common=`
   uniform float time,green,flow,replay,flash;
   const float tau=6.283185307;
   float saw(float x){return abs(fract(x+.5)-.5);}
   float bell(float x){return exp(-x*x);}
   float line(float d,float thick){return 1.-smoothstep(thick*.55,thick+.65*fwidth(d),abs(d));}
   float h(vec2 q){vec3 r=fract(q.xyx*.1031);r+=dot(r,r.yxz+33.33);return fract((r.x+r.y)*r.z);}
   float noise(vec2 p){vec2 k=floor(p),w=fract(p);w=w*w*(3.-2.*w);return mix(mix(h(k),h(k+vec2(1.,0.)),w.x),mix(h(k+vec2(0.,1.)),h(k+1.),w.x),w.y);}
   vec3 emerald=vec3(.035,.98,.382),pear=vec3(.61,1.,.74),ember=vec3(1.,.23,.015);
  `;
  function magic(name,g,v,frag,order=4,add=true){
   const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:!add,depthTest:true,toneMapped:false,
    side:T.DoubleSide,forceSinglePass:true,blending:add?T.AdditiveBlending:T.NormalBlending,vertexShader:v,fragmentShader:common+frag}));
   m.name='逆行 | '+name;m.frustumCulled=false;m.renderOrder=order;group.add(m);return m;
  }
  const vertex=`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  // The working edge lies at r=.91, independent of the camera. The hour, minute and inner
  // escapement rings reverse together while the footprint chevrons flip in sequence.
  const wheel=magic('时间法阵',new T.PlaneGeometry(2.67,2.67).rotateX(-PI/2),vertex,`
   varying vec3 p;
   void main(){
    vec2 q=p.xz;
    float a=atan(q.x,q.y)/tau,r=length(q);
    float sp=a+.038*flow;
    float fine=step(.79,r)*step(r,.893)*line(saw(120.*sp),.071);
    float hour=saw(sp*12.);
    float minor=saw(60.*sp);
    float ticks=line(minor,.044)*step(.834,r)*step(r,.889)+line(hour,.031)*step(.78,r)*step(r,.909);
    float border=1.01*line(r-.91,.0052)+.73*line(r-.882,.003)+.54*line(r-.802,.004)+.34*line(r-.773,.0024);
    float b=a-.018*flow;
    float sect=saw(b*12.);
    float ornament=abs((r-.682)/.067)+sect*2.75;
    float diamonds=line(ornament-1.,.056)+.75*line(ornament-.46,.087);
    float rays=line(sect,.012)*step(.273,r)*step(r,.701);
    float zenith=saw(6.*(a+.026*flow));
    float star=r*cos((.5-zenith)*tau/6.);
    float star2=r*cos(zenith*tau/6.);
    float mandala=.58*(line(star-.517,.0027)+line(star2-.517,.0027));
    mandala+=.34*line(r-.581,.003)+.54*line(r-.394,.004)+.32*line(r-.325,.004);
    float ladder=step(.418,r)*step(r,.472)*line(saw(72.*(a+.069*flow)),.083);
    float tip=line(saw(6.*b),.013)*smoothstep(.4,.8,r)*(1.-smoothstep(.91,1.083,r));
    float ink=border+.59*fine+.78*ticks+.64*diamonds+.24*rays+mandala+.38*ladder+.82*tip;
    float glimmer=.6+.42*sin(b*37.6991+time*2.7)+.18*noise(q*27.-time*.18);
    float glow=.28*bell((r-.89)*11.)+.1*bell((r-.636)*15.)+.09*bell(r*1.7);
    float slash=bell(42.*saw(a-.128*flow))*step(.28,r)*step(r,.91);
    vec3 col=emerald*(ink*(.67+.35*glimmer)+glow*(1.2+.45*glimmer)+slash*.23);
    col+=pear*(.63*line(r-.91,.0031)+tip*.32+ink*.52*slash);
    col+=emerald*flash*(1.73*bell((r-.88)*13.)+.4*ink);
    gl_FragColor=vec4(col,green);
   }`);
  wheel.position.y=.018;
  const curtain=magic('悬空环缘',new T.CylinderGeometry(.91,.91,1,128,1,true),vertex,`
   varying vec3 p;
   void main(){
    float a=atan(p.x,p.z)/tau,y=p.y+.5;
    float n=noise(vec2(a*137.,y*1.54-time*.98));
    float current=.52*noise(vec2(a*68.+.7*n,y*2.-time*1.8))+.48*n;
    float span=.26+.66*current;
    float rays=pow(current,3.2)*(1.-smoothstep(.0,span,y));
    float edge=bell(44.*(y-.979));
    float spikes=step(.003,y)*line(saw((a+.038*flow)*72.),.074)*(1.-smoothstep(.06,.26,y));
    gl_FragColor=vec4(emerald*(rays*.91+.32*spikes+edge*.53+.32*exp(-y*9.)),green);
   }`);
  // One joined amber ribbon follows the points emitted so far. Only recorded samples
  // participate in the reverse scan. At subframes the head interpolates its neighbours.
  const roadGeo=new T.BufferGeometry(),pathPos=new T.BufferAttribute(new Float32Array(362*3),3);
  const uv=new T.BufferAttribute(new Float32Array(362*2),2),indices=[];
  for(let i=0;i<180;i++){const a=2*i;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
  roadGeo.setAttribute('position',pathPos);roadGeo.setAttribute('uv',uv);roadGeo.setIndex(indices);
  const road=magic('魂迹',roadGeo,`
   varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
   `,`varying vec2 st;
   void main(){
    float x=st.x,y=st.y;
    float grain=noise(vec2(x*57.-flow*3.,y*5.));
    float edge=abs(y+.02*sin(x*36.-flow*4.));
    float fire=noise(vec2(x*24.-flow*3.,y*3.)+grain*.34);
    float waves=bell((edge-.46-.11*fire)*17.);
    float emberCore=.16*bell(y*6.)+.66*waves+.14*bell((edge-.42)*6.);
    float surge=bell(5.*sin((x*5.-flow*.8)*3.14159));
    vec3 c=ember*(emberCore+.26*fire+.14*grain+.12*surge)+vec3(1.,.53,.11)*waves*surge;
    gl_FragColor=vec4(c*(1.-smoothstep(.51,1.,edge)),replay);
   }`,5);
  // Local ground glow stays flat under oblique cameras.
  const pool=magic('单圈脉动',new T.PlaneGeometry(1.29,1.29).rotateX(-PI/2),vertex,`
    varying vec3 p;
    void main(){
     float r=length(p.xz);
     float wave=sin(27.*r-time*9.);
     float n=noise(p.xz*8.+time*.21);
     vec3 col=ember*(.128+.18*n+.071*wave+.27*bell((r-.399)*23.));
     gl_FragColor=vec4(col*replay,1.-smoothstep(.413,.57,r));
    }`,5);
  // Raised work-zone barriers separate a blocked replay from its voluntary cancellation.
  U.block={value:0};
  const barriers=[0,1].map(()=>magic('实体隔挡',new T.BoxGeometry(1.08,.81,.114),vertex,`
   varying vec3 p;uniform float block;
   void main(){
    float u=abs(p.x),v=p.y;
    float coarse=noise(p.xy*118.);
    float panel=step(.026,saw((p.x+.5)*4.))*step(abs(v),.36);
    vec3 c=mix(vec3(.045,.079,.105),vec3(.19,.241,.277),panel)+.087*coarse;
    c+=.17*step(.51,u)+.064*step(.31,abs(v));
    float hazard=step(.163,abs(v))*step(abs(v),.29);
    c=mix(c,mix(vec3(.036),vec3(1.,.344,.035),step(.5,fract((u+.69*v)*8.))),hazard);
    c+=vec3(.98,.137,.045)*line(abs(v)-.376,.009);
    c+=vec3(.99,.151,.036)*step(u,.105)*line(u-abs(v),.021);
    gl_FragColor=vec4(c,block);
   }`,3,false));
  const strand=(pts,color,width,gain,tip=.09,fade=.22)=>{
   line(pts,color,width,gain,tip);line(pts,color,width*4.2,fade*gain,tip);
  };
  const halo=(p,col,r,w,k=.71)=>{dot(p,col,r,w,-1);dot(p,col,r*.56,w,k)};
  function ring(center,r,c,w,b,start=0,arc=tau){
   const pts=strip(64,u=>center.clone().add(V(sin(start+arc*u)*r,0,cos(start+arc*u)*r)));
   strand(pts,c,w,b,arc===tau?0:.078);
  }
  const tracePoints=new Map();
  function update(s){
   const {f,t,take,gem,player}=s,c=take.c;
   const point=c===8,back=c===9,wall=c===10,abort=c===11;
   const end=take.hit||[546,366,438,426,288][c-7],rest=back?68:abort?19:point?12:wall?31:take.hit?20:1;
   group.visible=s.skill===8&&f>=22&&f<end+rest;
   if(!group.visible)return;
   st.begin(s.camera.userData.pxH||900);
   const E=(a,b)=>rise(a,b,f),pulse=(a,w)=>exp(-((f-a)**2)/(w*w)),orbit=r=>V(.91*sin(r),.026,.91*cos(r));
   const flow=t-2*max(0,t-5.28);
   const ringPower=E(22,66)*(1-E(end-(back?0:abort?0:12),end+(back?17:abort?15:point?9:0)));
   const active=E(108,121)*(1-E(end-(abort?0:wall||take.hit||back?1:12),end+(abort?16:point?11:wall?9:take.hit?4:back?6:0)));
   const wave=back?E(435,438)*(1-E(438,452)):0;
   U.time.value=t;U.green.value=ringPower;U.flow.value=flow;U.flash.value=wave;U.replay.value=active;
   wheel.scale.setScalar(.21+.79*E(22,62));
   const flying=take.key==='traceLift';
   const h=(flying?.17+player.y:take.key==='traceBack'?.68:.245)*(.26+.74*E(45,94));
   curtain.scale.set(wheel.scale.x,h,wheel.scale.x);curtain.position.y=h*.5+.01;
   const key=take.key;
   if(!tracePoints.has(key))tracePoints.set(key,strip(180,u=>route(T,c,u,key)));
   const track=tracePoints.get(key);
   function at(u){
    u=min(180,max(0,u));const j=floor(u);
    return track[j].clone().lerp(track[min(j+1,180)],u-j);
   }
   const tangent=i=>at(i+.5).sub(at(i-.5)).normalize();
   const pathEnd=track[180],len=min(180,max(0,f-108),max(0,546-min(f,end)));
   const ghost=at(len),dir=tangent(len),trail=E(286,302)*(1-E(end-(take.hit||wall||back?0:15),end+(take.hit?2:back?1:wall?3:0)));
   const gemO=s.rocks[5];
   function eject(p,when,duration,radius,color,count,fall=1){
    const u=sat((f-when)/duration);
    if(u<=0||u>=1)return;
    halo(p,color,radius*1.56,1.87*exp(-u*5),1);
    for(let j=0;j<count;j++){
     const a=tau*rnd(j+143),d=rnd(j+7834)*2-1,w=sqrt(1-d*d);
     const v=V(w*sin(a),d+.28,w*cos(a)).multiplyScalar(radius*(.36+.74*rnd(j+418)));
     const fly=q=>p.clone().addScaledVector(v,q*(1.62-.62*q)).add(V(0,.17*q-.42*fall*q*q,0));
     const x=fly(u),gain=1-rise(.2,.97,u);
     if(x.y<.01)continue;
     dot(x,j%7?color:white,.027+.063*rnd(j+139),gain*1.45,.68);
     if(j%2)line([fly(.862*u),x],color,.008+.009*rnd(j+5),gain*1.5,0);
    }
   }
   // Time opens the wheel, the orange gem writes only the new segment.
   for(let k=0;k<3;k++){
    const level=E(23,53)*(1-E(78,111));
    if(level>.002){
     const endPoint=orbit(t*2.12+tau*k/3).multiplyScalar(wheel.scale.x);
     const thread=u=>gem.clone().lerp(endPoint,u).addScaledVector(V(.137*sin(t*4+u*7+k),.137,.096*cos(t*5+u*8)),sin(PI*u));
     strand(strip(53,thread),jade,.016,level);
     halo(endPoint,mint,.38,level);
    }
   }
   const writing=E(74,108)*(1-E(285,303));
   if(writing>.001){
    const tip=ghost.clone().add(V(0,.105,0));
    for(let k=0;k<3;k++){
     const curve=q=>gemO.clone().lerp(tip,q).addScaledVector(V(.044*sin(8*q+t*4+k*2),.074+.058*sin(q*11+k*2-t*3),.048*cos(q*9+k*2-t*5)),sin(q*PI));
     strand(strip(60,curve),k?fire:honey,k?.012:.015,writing*(k?.55:.75));
     for(let i=0;i<29;i++){
      const u=fract(i*.71+.97*t);
      dot(curve(u),gold,.015+.045*rnd(i*2+k),sin(u*PI)*writing*1.26,.14);
     }
    }
    halo(tip,gold,.31,writing);
   }
   if(ringPower>.001){
    for(let j=0;j<6;j++){
     const a=flow*.63+j*tau/6;
     const lamp=orbit(a);lamp.y=.041;
     halo(lamp,mint,.28,.72*ringPower);
     ring(V(0,.028,0),.932,j%2?jade:teal,.015,ringPower,a,.53);
    }
    for(let j=0;j<243;j++){
     const u=fract(rnd(j)+t*(.63+.54*rnd(j+46))),a=rnd(j*7+515)*tau+.35*flow;
     const loc=orbit(a).multiplyScalar((.97+.076*rnd(86+j)+.09*u*u)*wheel.scale.x);
     loc.y+=u*h*(.4+1.63*rnd(j+500));
     dot(loc,j%5?jade:mint,.024+.067*rnd(j+41),ringPower*sin(PI*u)*1.06,.28);
    }
   }
   const pathOn=!point&&active>.001&&len>0;
   road.visible=pathOn;
   if(pathOn){
    const n=Math.ceil(len);
    for(let j=0;j<=n;j++){
     const u=min(j,len),v=tangent(u),a=at(u);
     for(let b=0;b<2;b++){
      const x=.168*(2*b-1);
      pathPos.setXYZ(2*j+b,a.x+v.z*x,a.y+.028,a.z-v.x*x);
      uv.setXY(2*j+b,u/180,b*2-1);
     }
    }
    pathPos.needsUpdate=true;uv.needsUpdate=true;roadGeo.setDrawRange(0,n*6);
    for(let side of [-1,1]){
     const pts=strip(90,u=>{
      const v=tangent(len*u),p=at(len*u),w=.071*side;
      p.x+=v.z*w;p.z-=v.x*w;p.y+=.039;
      return p;
     });
     strand(pts,fire,.014,active*.99,.011);
    }
    const count=key==='traceCross'?28:16;
    for(let j=0;j<count;j++){
     const i=(j+.5)*180/count;
     if(i>len)break;
     const p=at(i);p.y+=.057;
     const v=tangent(i),start=288+55*(1-j/(count-1)),turn=E(start,start+13);
     const side=V(v.z,0,-v.x).normalize(),axis=v.clone().cross(side).normalize();
     const d=v.clone().applyAxisAngle(axis,turn*PI);
     side.applyAxisAngle(axis,turn*PI);
     const a=active*(1.17+.23*cos(1.7*j-5.2*flow));
     const arrows=[-1,0,1].map(k=>p.clone().addScaledVector(d,k?-.043:.053).addScaledVector(side,.053*k));
     strand(arrows,turn>.5?white:honey,.026,a,0,.17);
     if(turn>0&&turn<1)halo(p,white,.244,sin(turn*PI)*.94);
     if(flying&&j%3===1){
      const ground=V(p.x,.025,p.z);
      ring(ground,.047,gold,.012,.7*active);
      for(let k=0;k<5;k++){
       const a=ground.clone().lerp(p,k/5),b=ground.clone().lerp(p,(k+.52)/5);
       line([a,b],honey,.009,.66*active,0);
      }
     }
    }
    for(let j=0;j<320;j++){
     const u=fract(t*(.7+.48*rnd(j+247))+rnd(j)),p=at(len*rnd(j+1384));
     p.x+=.204*(rnd(j+17)-.5);p.z+=.184*(rnd(j+328)-.5);p.y+=.032+u*u*(.11+.19*rnd(j+49));
     dot(p,j%5?gold:honey,.016+.034*rnd(j+129),active*sin(PI*u),.21);
    }
   }
   // Only the newest crossing glows. A pair of linked cuffs is normal to the recorded track.
   if(back&&f>=216&&f<449){
    const u=E(215,225)*(1-E(438,449));
    const atRim=track[108].clone().add(V(0,.141,0));
    const normal=tangent(108),side=V(normal.z,0,-normal.x);
    for(const k of [-1,1]){
     const cuff=strip(56,q=>{
      const a=tau*q,r=.158+.028*wave;
      return atRim.clone().addScaledVector(normal,k*(.064+.032*sin(a*2+t*4))).addScaledVector(side,r*cos(a)).add(V(0,r*sin(a),0));
     });
     strand(cuff,mint,.039,1.44*u,0,.37);
    }
    for(const k of [-1,1]){
     const post=atRim.clone().addScaledVector(side,k*.176);
     post.y=.044;
     strand([post,post.clone().add(V(0,.54,0))],jade,.014,u*.81,.06);
    }
    const top=atRim.clone().add(V(0,.19,0));
    halo(top,jade,.48,1.53*u,.94);
    ring(V(0,.034,.91),.202,mint,.022,1.26*u);
   }
   pool.visible=point&&f>108;
   if(pool.visible){
    const pos=(f<288?player:pathEnd).clone();pos.y+=.025;
    const radius=.134+.286*E(281,308);
    const a=E(108,119)*(1-E(366,378));
    const surge=(.5+.5*sin(t*9))*E(288,314);
    ring(pos,radius,fire,.038,a*1.36);
    ring(pos,radius-.033,honey,.014,a*1.22);
    ring(pos,radius*.76,gold,.022,a*(.38+surge),2.8*t,4.23);
    for(let j=0;j<12;j++){
     const p=V(sin(j*tau/12),0,cos(j*tau/12));
     const mark=u=>pos.clone().addScaledVector(p,u*radius);
     line([mark(.78),mark(1.06)],honey,.017,a,0);
    }
    pool.position.copy(pos);pool.position.y=.014;pool.scale.setScalar(radius/.42);
    for(let j=0;j<63;j++){
     const age=fract(1.31*t+rnd(j*5)),angle=tau*rnd(j+17)+t;
     const p=pos.clone().add(V(sin(angle)*radius,.011+age*(.057+.19*rnd(j+97)),cos(angle)*radius));
     dot(p,gold,.035+.039*rnd(j),sin(PI*age)*a*(.64+.68*surge),.26);
    }
    if(f>=366)halo(pos.clone().add(V(0,.198,0)),gold,.47,pulse(366,3.8)*1.62);
    if(f>=349){
     const r=1-E(349,366);
     ring(pos,.414*r,honey,.065,a*1.67);
     eject(pos.clone().add(V(0,.105,0)),365.8,12,.39,gold,146,.56);
    }
   }
   const warn=!abort&&!point?E(286,296)*(1-E(365,380)):0;
   if(warn>.001){
    const p=pathEnd.clone().add(V(0,.024,0));
    ring(p,.22,gold,.031,warn*1.44);
    ring(p,.193,honey,.013,warn,t*3.2,4.07);
    ring(p,.252+.042*sin(7*t),fire,.017,warn*.87);
    halo(p,fire,.63,warn*.57);
   }
   const vis=point||abort?0:trail*(.54+.46*E(348,367));
   spirit.visible=vis>.002;
   if(spirit.visible){
    const foot=ghost.clone();foot.y+=.047+.015*sin(10*t);
    uniforms.running.value=E(365,376);
    spirit.position.copy(foot);spirit.scale.setScalar(1.035);
    spirit.rotation.set(-.12+.04*cos(t*8),Math.atan2(dir.x,dir.z),.103*sin(t*8));
    uniforms.alpha.value=vis;uniforms.tick.value=t;
    const center=foot.clone().add(V(0,.344,0));
    halo(center,gold,.47,vis*.78,.21);
    const side=V(dir.z,0,-dir.x);
    for(let j=0;j<23;j++){
     const q=rnd(592+j),r=rnd(j+216),w=rnd(807+j);
     const v=u=>{
      const a=t*4.5+u*5.6+j*2.4;
      const x=foot.clone().addScaledVector(dir,u*(.24+.385*q));
      x.y+=.067+.426*w+.08*u+.047*cos(a);
      return x.addScaledVector(side,(.062+.083*u)*sin(a));
     };
     line(strip(32,v),j%4?fire:gold,.009+r*.021,vis*(.29+.33*q),.42);
     for(let i=0;i<9;i++){
      const u=fract(i*.514+t*1.28+q);
      dot(v(u),gold,.019+.032*rnd(j*15+i),vis*(.23+.85*sin(u*PI)),.17);
     }
    }
    if(f>=366){
     ring(ghost.clone().add(V(0,.018,0)),.22,gold,.031,vis,2*t,4.86);
     for(let j=0;j<11;j++){
      const x=at(len+1.64*j);
      x.y+=.34+.046*sin(t*8+j*.44);
      dot(x,fire,.411,vis*(1-j/11)*.41,-1);
     }
    }
   }
   // A successful backlash travels up the edge to the gauntlet and shoulder.
   if(back&&f>=438){
    const lock=track[108].clone().add(V(0,.231,0)),sweep=E(438,449),flash=E(437,439)*(1-E(451,469));
    eject(lock,437.88,33,.72,jade,214);
    eject(lock,437.86,26,.52,gold,116);
    const shoulder=s.hub.clone().lerp(s.head,.55).add(V(.16,0,0));
    for(let j=0;j<11;j++){
     const flow=u=>{
      const a=1.7*j+u*8+t*6.22;
      return lock.clone().lerp(gem,u).addScaledVector(V(.113*cos(a),.16+.223*sin(a),.09*cos(a+1.2)),sin(u*PI));
     };
     const d=max(0,sweep-.51);
     strand(strip(37,u=>flow(d+(sweep-d)*u)),j%3?jade:honey,.019,flash,.15);
     halo(flow(sweep),mint,.27,flash*.71);
    }
    const recoil=E(442,448)*(1-E(453,472));
    strand([gem,shoulder,s.hub],mint,.049,recoil);
    eject(shoulder,445,41,.68,jade,152);
    halo(shoulder,mint,.87,1.65*recoil);
    for(let j=0;j<36;j++){
     const b=rnd(j*3+241),a=tau*rnd(j+9982),u=E(439,488);
     const v=V(sin(a),b*.93,cos(a));
     const arc=q=>V(0,.19,0).addScaledVector(v,.27+1.15*u+.18*q);
     line([arc(0),arc(1)],jade,.02,1.1*(1-u)*E(438,443),0);
    }
   }
   const block=wall?E(389,414)*(1-E(440,457)):abort?E(248,277)*(1-E(288,306)):0;
   U.block.value=block;
   for(const [i,m] of barriers.entries()){
    m.visible=block>.002&&(abort||i===0);if(!m.visible)continue;
    const tangentDir=V(sin(1.03),0,cos(1.03));
    const p=wall?track[120].clone().addScaledVector(tangentDir,-.057):V(1.49+(i?1:-1)*.492,0,1.76);
    m.position.set(p.x,.405*block,p.z);m.rotation.y=wall?Math.atan2(tangentDir.x,tangentDir.z):1.31;
    m.scale.y=block;
    const h=V(cos(m.rotation.y),0,-sin(m.rotation.y));
    const lineTop=a=>m.position.clone().addScaledVector(h,a).add(V(0,.411*block,0));
    strand([lineTop(-.51),lineTop(.51)],red,.024,block,0);
    for(let k of [-1,1])halo(lineTop(.473*k),red,.208,block*.79);
   }
   if(wall&&f>=426){
    const p=track[120].clone().add(V(.042,.304,.064));
    eject(p,425.8,28,.53,gold,164);
    halo(p,gold,.68,pulse(427,3.84)*1.58);
   }
   st.finish();
  }
  return {update};
 };
})();
const skills=[];
for(const build of [window.makeWard,window.makeTrace]){
 skills.push(build(THREE,scene,skin));
 yield;
}
return (move,player)=>{
 const {clip,frame}=move;

 const take=takes.find(v=>v.clip===clip);
 if(!take)return null;
 const f=min(take.end,max(frame,take.start));
 sample(clip,f);

 const s={...state(take,f),...pose(take,f),camera,field:true,linked:true,rig,skin,player:player(),showPlayer:false,life:1};
 s.tint=colors[s.index].clone();s.link=s.energy;
 s.tint.lerp(colors[take.ids[1]],s.gems[take.ids[1]]/(.001+s.gems[s.index]+s.gems[take.ids[1]]));
 for(const skill of skills)skill.update(s);
 return s;
};
}
