// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function* titanEye(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
// 60 Hz source timeline. Eye prediction uses two target paths on one source action.
(function(root){
 const clips=['P3_04_Eye','P3_04_Eye_Hold','P3_04_Eye_Edge','P3_04_Eye_Abort','P3_05_Soul','P3_05_Soul_Cut','P3_05_Soul_Knot','P3_05_Soul_Free','P3_06_Rewind','P3_06_Rewind_Stay','P3_06_Rewind_Break','P3_06_Rewind_Last'];
 const lengths=[306,306,306,186,354,306,336,228,504,504,450,522];
 const rows=[
 ['P3-04',0,'闭眼后折返',104,'先匀速横移，黄眼闭合后立刻折返。光束只击中固定眼标内的目标，射空后可反击 1.5 秒。'],
 ['eyeHit',0,'直行命中',188,'保持原速度会走入预判位置。光束只结算一次，命中后有 1.2 秒反击机会。',186],
 ['eyeHold',1,'悬停后下落',109,'悬停时黄影定在空中，直到眼睛闭合。此时降低高度，避开空中的落点。'],
 ['eyeEdge',2,'墙前截点',119,'预判位置遇墙会停在墙前。等眼标锁住，再向开阔一侧折返。'],
 ['eyeAbort',3,'失去视野',111,'视线在锁定前被挡住，黄影与眼标撤回，本次不会射出光束。'],
 ['P3-05',4,'收魂扣掌',153,'魂影沿橙色足印被牵向手套。拇指扣合时才会受击，收魂后可反击 1.4 秒。',240],
 ['soulCut',5,'弧线截回',149,'贴身时魂影绕弧线移动，迎面碰到它就能截回。对方悬空失衡 2 秒。'],
 ['soulKnot',6,'空中断结',198,'来不及追赶时，用普通脉冲打碎近端绳结。魂影归体后可反击 2 秒。'],
 ['soulFree',7,'断路归体',148,'路障封住足印且绳结不可用时，牵引中止，魂影自动归体。'],
 ['P3-06',8,'回到旧位',239,'空心绿影标出 4 秒前的位置。引导 3 秒内伤害不足 150 点，真身回到旧位，最多恢复 450 点。'],
 ['rewindStay',9,'占位阻回',326,'抢占绿色旧位，只阻止位移。真身在原处悬空恢复，随后可反击 1.5 秒。'],
 ['rewindBreak',10,'中途打断',273,'攻击实心真身。引导期间累计伤害达到 150 点，刻度崩开，停止回血和位移，可反击 3 秒。'],
 ['rewindLast',11,'末刻打断',343,'最后一击与引导结束同帧时，先判断打断。旧影立即熄灭，真身失衡 3 秒。']
 ];
 function events(c,hit){
  if(c<4)return [[20,'并指'],[54,'睁眼读向'],...(c===2?[[101,'墙前截点']]:[]),...(c===3?[[114,'撤招'],[126,'反击']]:[[126,'闭眼锁点'],[186,hit?'命中':'射空'],[198,'反击']])];
  if(c<8)return [[32,'勾指'],[60,'分离魂影'],[96,'牵引'],...[
   [[240,'扣掌命中'],[252,'反击']],[[168,'截回 · 失衡']],[[198,'断结 · 失衡']],[[144,'撤招'],[168,'魂影归体']]
  ][c-4]];
  return [[24,'观察手背'],[66,'标记旧位'],[162,'逆时引导'],[222,'真身受击'],...(c===10?[[270,'打断'],[297,'失衡']]:[[270,'继续引导'],...(c===11?[[342,'末刻打断'],[369,'失衡']]:[[342,c===9?'旧位被占':'引导完成'],[400,c===9?'原地恢复':'回到旧位']])])];
 }
 root.stoneColors=['#bd78ff','#52c2ff','#ff5a68','#ffdf68','#ff903e','#49edac'];
 root.takes=rows.map(([key,c,title,peak,note,hit],i)=>{
   const skill=4+Math.floor(c/4);
   return {key,i,skill,c,clip:clips[c],start:0,end:lengths[c]-1,ids:[[3,5,4][skill-4]],title,peak,note,hit,events:events(c,hit),name:['先知之瞳','离魂牵引','昨日之躯'][skill-4]};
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
 const off=[198,198,198,126,252,168,198,168,438,438,273,345][c],id=row.ids[0];
 if(skill===4){
   energy=pulse(10,54,c===3?114:185,off)*(.68+.25*bell(f-126,13)+.29*bell(f-180,13)+.072*sin(t*6));
   attack=c===3?0:bell(f-187,4);
 }else if(skill===5){
   energy=pulse(9,65,off-(c===4?12:8),off+6)*(.80+.20*bell(f-62,9)+.14*sin(t*6));
   attack=.47*bell(f-60,7)+(c===4?1:.55)*bell(f-(c===7?144:c===4?240:off),6);
 }else{
   energy=pulse(21,86,c>9?off-3:400,off)*(.64+.16*bell(f-165,18)+.21*smooth(162,342,f)+.082*sin(t*5));
   attack=(c>9?.56*bell(f-off,5):bell(f-400,9))+.17*bell(f-66,11);
 }
 gems[id]=sat(energy);
 return {take:row,skill,clip,route:key,f,t,u,gems,attack,shock:0,energy:gems[id],index:id,transit,hidden};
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
// P3-04. World-space prediction at one second, sampled by clip time so
// seeking across lock/fire never changes the outcome.
(function(root){
'use strict';
const {min,max,sin,cos,PI,exp,abs,pow}=Math,tau=PI*2;
const clamp=x=>max(0,min(1,x)),ease=(a,b,f)=>{const v=clamp((f-a)/(b-a));return v*v*(3-2*v)};
const bell=(x,d)=>exp(-x*x/(d*d)),fract=x=>x-Math.floor(x);
function path(T,take,f){
 const c=take.c,hit=take.key==='eyeHit';
 if(c===1)return new T.Vector3(.62,.79*(1-ease(137,176,f)),2.06);
 // Exactly .96 m/s walking speed from F40 through the read window.
 const walk=.016*(f<40?12*(clamp((f-16)/24)**2-1):min(f,134)-40);
 let x=c===2?1.136-walk:-1.276+walk;
 if(hit)x=-1.276+.016*(min(186,f)-40);
 else if(c===2)x+=.908*ease(134,184,f);
 else if(c===3)x-=.28*ease(136,192,f);
 else x-=.958*ease(134,184,f);
 return new T.Vector3(x,0,2.06+(hit?.44*ease(186,206,f):0));
}
root.eyePath=path;
root.makeEye=function(T,scene){
 const V=(...a)=>new T.Vector3(...a),{begin,finish,line,dot}=root.makeStreams(T,scene);
 const group=new T.Group();group.name='先知之瞳 | 读向与定点';scene.add(group);
 const gold=[1,.53,.067],light=[1,.895,.43],warm=[1,.225,.024],white=[1,.974,.826];
 let seed=10163;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const rng=Array.from({length:411},()=>Array.from({length:6},rand));
 const u=value=>({value}),uni={time:u(0),power:u(0),blink:u(0),lock:u(0),hit:u(0),clock:u(0),look:u(0),flash:u(0),drift:u(0)};
 const common=`
 uniform float time,power,blink,lock,hit,clock,look,flash,drift;
 float bell(float x){return exp(-x*x);}
 float rand1(float x){return fract(sin(x*73.511)*4173.362);}
 float fb(float x){float i=floor(x);return mix(rand1(i),rand1(i+1.),smoothstep(.0,1.,fract(x)));}
 float spoke(float x,float n){return abs(fract(x*n+.5)-.5);}
 const vec3 gold=vec3(1.,.53,.045),hot=vec3(1.,.86,.37),ember=vec3(.82,.144,.007);
 const float tau=6.2831853;
 `;
 function fx(geometry,fragment,order,vertex,instanced=0){
  const mat=new T.ShaderMaterial({uniforms:uni,transparent:true,depthWrite:false,premultipliedAlpha:true,toneMapped:false,
   side:T.DoubleSide,forceSinglePass:true,vertexShader:vertex||`
   varying vec2 p;
   void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:common+fragment});
  const o=instanced?new T.InstancedMesh(geometry,mat,instanced):new T.Mesh(geometry,mat);
  group.add(o);o.renderOrder=order;o.frustumCulled=false;return o;
 }
 const eye=fx(new T.PlaneGeometry(3.32,2.47,40,18),`
  varying vec2 p;
  void main(){
   vec2 q=p;float x=q.x,y=q.y,t=time;
   float h=max(0.,1.-x*x);
   float curve=.213*h*(1.-blink)+.027*x*x;
   float d=abs(y+curve)-.47*blink*h;
   float a=1.-smoothstep(.97,1.08,abs(x));
   float edge=length(vec2(max(abs(x)-1.,0.),d));
   float lid=bell(d*53.)*a;
   vec2 v=q-vec2(.129*look,-.02);
   float r=length(v),theta=atan(v.y,v.x)/tau+.5;
   float spokeA=fb(theta*93.+.66*sin(r*13.+t)+.31*t);
   float spokeB=fb(theta*219.+.86*spokeA+.32*t);
   float pupil=.135+.019*sin(t*3.)-.038*flash;
   float disc=1.-smoothstep(.435,.456,r);
   float mask=(1.-smoothstep(-.005,.007,d))*a;
   float veins=(spokeA*.77+spokeB*.44)*(.71+.29*sin(theta*88.+r*17.-t*3.));
   float rings=.5+.5*sin(r*67.+veins*3.-3.*t);
   vec3 iris=vec3(.15,.047,.003)+gold*veins*(.86+.33*rings)+ember*bell((r-.235)*16.);
   iris+=hot*(.8*bell((r-.426)*110.)+.61*bell((r-.388)*96.)+.42*bell((r-.315)*168.));
   iris+=hot*bell((r-.352)*47.)*bell(spoke(theta+t*.028,46.)*8.);
   iris*=smoothstep(pupil-.003,pupil+.018,r);
   iris+=hot*bell((r-pupil)*84.)*1.24;
   iris+=vec3(1.)*(bell(length(v-vec2(-.062,.079))*29.)+.68*bell(length(v-vec2(.015,.096))*65.));
   vec3 color=mask*mix(vec3(.068,.018,.011)+ember*.23*spokeA,iris,disc);
   color+=vec3(.86,.24,.009)*(.53*bell(edge*7.)+.51*bell(edge*24.));
   color+=hot*lid*1.48;
   color+=gold*bell((d-.067)*93.)*a*.76;
   float arc=abs(length(q)-.596);
   float corona=bell(arc*91.)+bell((arc-.052)*116.)*.58;
   float tick=bell(spoke(theta+.04*t,64.)*8.)*bell((length(q)-.68)*24.);
   float beams=pow(spokeA,4.)*bell((length(q)-.73)*5.);
   color+=(gold*(.59*corona+.66*tick+.56*beams)+ember*.26*bell(arc*6.))*blink*(1.-mask);
   float lash=bell(spoke((x+.1*y)*.5,14.)*12.)*bell((y+curve+.157)*11.)*a;
   color+=gold*(1.-blink)*(.63*bell(abs(x)*2.)*bell((y+.21)*15.)+.68*lash);
   color+=gold*bell((abs(x)-1.)*11.)*bell(y*26.);
   gl_FragColor=vec4(color*power*(.96+.44*flash)*(1.-.77*hit),mask*.94*power);
  }`,10,`
  varying vec2 p;
  void main(){p=position.xy;vec3 q=position;q.z=.16*(1.-dot(p,p));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`);
 const seal=fx(new T.PlaneGeometry(2.16,2.16),`
  varying vec2 p;
  void main(){
   float r=length(p),theta=.5+atan(p.y,p.x)/tau;
   float z=theta+time*.069;
   float g=.5+.5*sin(tau*(z*9.+.74*sin(theta*31.)));
   float ring=bell((r-.48)*147.)+bell((r-.404)*227.)*.57;
   float etch=bell((r-.446)*46.)*bell(spoke(z,62.)*7.)+.59*bell((r-.55)*126.)*smoothstep(.12,.17,spoke(z,6.));
   float tick=bell(spoke(theta,12.)*18.)*bell((r-.503)*18.);
   float light=bell((r-.48)*17.)*(.54+.22*g)+.44*bell(r*2.4);
   float timer=1.-smoothstep(clock-.004,clock+.004,theta);
   vec3 color=gold*light+hot*(ring+tick+etch)+ember*.58*bell(r*4.);
   color+=hot*bell((r-.355)*125.)*timer*lock;
   color+=gold*hit*(1.04*bell(r*3.7)+bell((r-.46*hit)*49.));
   gl_FragColor=vec4(color*power*(.21+.79*lock+flash*.64),.15*power*bell(r*2.16));
  }`,4);
 seal.rotation.x=-PI/2;
 const wall=fx(new T.CylinderGeometry(.48,.48,.76,96,2,true),`
  varying vec2 p;
  void main(){
   float x=p.x,y=p.y;
   float w=fb(93.*x+.4*sin(y*4.+time));
   float plasma=bell(y*3.9)*(.1+.56*w*w);
   float bars=bell(spoke(x,48.)*9.)*bell(y*7.);
   float thread=bell((y-.02)*93.)+.28*bell((y-.982)*120.);
   vec3 rgb=gold*(plasma+bars*.67)+hot*thread+.071*ember;
   gl_FragColor=vec4(rgb*power*lock*(.69+.94*hit),.053*power*lock);
  }`,6,`varying vec2 p;void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`);
 const shade=fx(new T.SphereGeometry(1,14,11),`
  varying vec3 n;varying float h;
  void main(){
   float rim=pow(1.-abs(normalize(n).z),2.);
   float weave=bell(fract(h*48.-time*2.6)-.5);
   float beam=bell((fract(time*.85)-h)*16.);
   vec3 glow=.45*gold+.11*ember+hot*(.76*rim+.22*weave+.47*beam);
   gl_FragColor=vec4(glow*power*(1.-hit)*drift, .6*power*(1.-hit)*drift);
  }`,8,`
  varying vec3 n;varying float h;void main(){
   vec4 p=instanceMatrix*vec4(position,1.);h=p.y;
   n=normalMatrix*mat3(instanceMatrix)*normal;
   gl_Position=projectionMatrix*modelViewMatrix*p;}`,24);
 shade.material.side=T.FrontSide;
 const dummy=new T.Object3D(),Y=V(0,1,0);
 function phantom(mark,cycle,air,direction){
  shade.position.copy(mark);shade.rotation.y=Math.PI-.36*direction;shade.count=0;
  function oval(p,r,h,d,orientation){
   dummy.position.copy(p);dummy.scale.set(r,h,d);
   dummy.quaternion.identity();if(orientation)dummy.quaternion.setFromUnitVectors(Y,orientation);
   dummy.updateMatrix();shade.setMatrixAt(shade.count++,dummy.matrix);
  }
  function limb(a,b,r){oval(a.clone().lerp(b,.5),r,a.distanceTo(b)*.61,r,b.clone().sub(a).normalize())}
  oval(V(0,.458,.011),.061,.065,.058);oval(V(0,.348,0),.089,.08,.058);
  oval(V(0,.267,0),.064,.079,.049);oval(V(0,.222,0),.071,.046,.047);
  for(const k of [-1,1]){
   const j=k*Math.sin(cycle)*(air?.23:1);
   const hip=V(k*.04,.225,0),knee=V(k*.056,.131,.028+j*.054),foot=V(k*.064,.032,j*.084-.018);
   const bicep=V(k*.088,.36,0),elbow=V(k*.108,.28,-.027-j*.051),fist=V(k*.114,.231+.023*j,.024-j*.08);
   limb(hip,knee,.039);limb(knee,foot,.032);oval(foot,.033,.028,.052);
   oval(bicep,.039,.041,.044);limb(bicep,elbow,.027);limb(elbow,fist,.026);oval(fist,.026,.031,.026);
  }
  shade.instanceMatrix.needsUpdate=true;
 }
 const block=new T.Group();group.add(block);
 const cube=new T.BoxGeometry(),steel=new T.MeshStandardMaterial({color:0x202934,metalness:.46,roughness:.5});
 const rim=new T.MeshStandardMaterial({color:0x687077,metalness:.4,roughness:.31});
 const warn=new T.MeshStandardMaterial({color:0xff5825,emissive:0xe52f02,emissiveIntensity:.81});
 function bar(x,y,z,w,h,d,m){
  const a=new T.Mesh(cube,m);a.position.set(x,y,z);a.scale.set(w,h,d);block.add(a);return a;
 }
 bar(0,.5,0,1.37,1,.113,steel);bar(0,.06,0,1.52,.12,.25,rim);bar(0,1.016,0,1.4,.033,.129,warn);
 for(let i=-3;i<=3;i++){
  bar(.195*i,.889,0,.048,.115,.135,warn).rotation.z=-.48;
  bar(.195*i,.441,0,.019,.687,.141,rim);
 }
 for(const d of [-1,1])bar(.676*d,.51,0,.047,.996,.163,rim);
 function update(s){
  const {camera,take,f,t,hand,gem,player}=s;
  begin(camera.userData.pxH||900);
  const edge=take.c===2,abort=take.c===3,air=take.c===1;
  const clear=abort?126:198;
  group.visible=s.skill===4&&f>=28&&f<clear;
  if(!group.visible){finish();return}
  const read=min(abort?114:126,f),mark=path(T,take,read);
  const velocity=mark.clone().sub(path(T,take,read-1)).multiplyScalar(60);
  mark.add(velocity);
  if(edge&&read>=101)mark.x=max(-.8,mark.x);
  const lock=abort?0:ease(122,127,f),gain=ease(51,62,f)*(1-ease(clear-10,clear,f));
  const blink=ease(52,66,f)*(1-ease(abort?107:116,abort?116:126,f));
  const flash=abort?0:bell(f-126,3),impact=abort||f<186?0:bell(f-186,6);
  const dir=edge?-1:1,charge=ease(28,54,f)*(1-ease(abort?105:180,clear,f));
  const axis=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion);
  const center=mark.clone().add(V(0,1.067,0)),target=mark.clone().add(V(0,.287,0));
  const point=(x,y,z)=>mark.clone().add(V(x,y,z));
  const ring=(rad,y,a=0,b=tau,n=68)=>Array.from({length:n+1},(_,i)=>{
   const angle=a+(b-a)*i/n;return point(cos(angle)*rad,y,sin(angle)*rad);
  });
  uni.time.value=t;uni.power.value=gain;uni.blink.value=blink;uni.lock.value=lock;uni.hit.value=impact;
  uni.flash.value=flash;uni.clock.value=clamp((186-f)/60);
  uni.look.value=air?.19*sin(t*4.):dir*(.59+.29*sin(t*4.1));
  uni.drift.value=.29+.49*ease(.05,.28,player.distanceTo(mark));
  const after=abort?0:ease(185,190,f);
  eye.visible=after<1;
  eye.position.copy(center).lerp(target,after);eye.quaternion.copy(camera.quaternion);
  if(edge)eye.position.addScaledVector(V(0,0,1).applyQuaternion(camera.quaternion),.74);
  eye.scale.setScalar((.64-.12*lock)*(.66+.34*ease(49,63,f))*(1-.58*impact));
  seal.position.copy(point(0,.014,0));wall.position.copy(point(0,.278,0));
  wall.visible=lock>.001;
  shade.visible=f<186;phantom(mark,read*.194,air,dir);
  const finger=s.rig?.getObjectByName('Index3L')?.getWorldPosition(V())||hand;
  dot(gem,gold,.25,charge,-1);dot(finger,light,.087,charge,1.7);
  for(let j=0;j<36;j++){
   const [a,b,c,d]=rng[j],u=fract(a+t*.79),y=(u-.5)*.31;
   const p=gem.clone().lerp(finger,u).addScaledVector(axis,.18*c*sin(PI*u)*cos(t*3+d*tau)).addScaledVector(up,y*b);
   dot(p,j%4?gold:white,.024+.051*c,charge*sin(PI*u),.52);
  }
  block.visible=edge||abort;
  if(block.visible){
   block.rotation.y=edge?PI/2:0;
   block.position.set(edge?-1.027:.55,0,edge?2.04:1.33);
   block.scale.set(edge?1.18:1,Math.max(.001,(edge?1.21:1.05*ease(85,114,f))*(1-ease(clear-9,clear,f))),1);
  }
  if(gain>.002){
   const tether=lock?finger:gem,beam=lock?target:center;
   if(!abort&&f>=186){
    const alpha=(1-ease(187,197,f));
    line([finger,target],gold,.118,1.26*alpha,0);line([finger,target],white,.028,2.11*alpha,0);
    dot(finger,gold,.53,alpha,-1);dot(finger,white,.38,alpha*2.01,2.9);
   }else{
    const amp=gain*(.31+.29*lock+.54*ease(171,186,f));
    const bend=abort?mark.clone().lerp(gem,.365).setZ(1.4):beam;
    line([tether,abort&&f>109?bend:beam],gold,.009,amp,0);
   }
   const sparks=abort?bell(f-113,5):edge?bell(f-103,5):0;
   for(let j=0;j<123;j++){
    const [a,b,c,d,e,h]=rng[j+56],u=fract(a+t*(.49+.93*c));
    const theta=d*tau+.91*t,y=.015+u*.864,r=(.09+.45*e)*(.9-.36*u);
    const p=point(cos(theta)*r,y,sin(theta)*r);
    const strength=gain*sin(PI*u)*(.42+.83*h);
    dot(p,j%3?gold:white,.022+.066*b,strength,.64);
    if(j%8===0)line([p,p.clone().add(V(0,.087*b,0))],light,.008,strength*.78,0);
    if(sparks>.01){
     const q=V(edge?-.96:.55,.78,edge?2.05:1.42).add(V((a-.5)*.39,(b-.5)*.67,(c-.5)*.31));
     dot(q,warm,.044+.11*e,sparks,1);
    }
   }
   if(!air&&lock<1){
    for(let j=0;j<42;j++){
     const [a,b,c,d]=rng[225+j],u=fract(a+1.65*t);
     const p=player.clone().lerp(mark,u).add(V(0,.12+.21*b+.055*sin(u*PI),.136*(c-.5)));
     dot(p,gold,.022+.071*d,gain*(1-lock)*sin(PI*u),.44);
    }
   }
   dot(center,gold,1.18,gain*(.31+flash)*(1-after),-1);
   if(!abort){
    for(let i=0;i<4;i++){
     const a=PI*.5*i+.055;
     line(ring(.48,.044,a,a+1.46,24),gold,.029,lock*gain*1.34,.035);
     const p=point(.48*cos(a),.043,.48*sin(a));
     line([p,p.clone().add(V(0,.17+.45*flash,0))],light,.017,lock*gain,0);
     dot(p,light,.092,gain*lock,1);
    }
    if(f>=186){
     const k=clamp((f-186)/12);
     dot(target,light,1.51,2.51*impact,-1);dot(target,white,1.26,2.94*impact,2.78);
     for(let j=0;j<8;j++){
      const a=tau*j/8,arm=axis.clone().multiplyScalar(cos(a)).addScaledVector(up,sin(a));
      const ray=Array.from({length:8},(_,i)=>target.clone().addScaledVector(arm,(.38+.29*rng[169+j][1])*(.52+k)*i/7));
      line(ray,gold,.026,impact*1.03,.41);
     }
     line(ring(.115+.66*k,.047),gold,.052,gain*1.69,0);
     for(let j=0;j<120;j++){
      const [a,b,c,d,e,h]=rng[276+j],theta=tau*c,r=(.024+.773*k)*a;
      const p=point(cos(theta)*r,.27+k*(b*1.08-.34),sin(theta)*r),q=target.clone().lerp(p,.72+.24*h);
      dot(p,j%4?gold:white,.04+.096*d,gain*1.64,.91);
      if(j%3===1)line([q,p],light,.014,gain*1.23,0);
     }
    }
   }
  }
  finish();
 }
 return {update};
};
})(window);


// The immutable split point, rescue test and knot follow the orbit trial in metres.
(()=>{
 'use strict';
 const {min,max,PI,sin,cos,abs,sqrt,exp,floor}=Math,tau=2*PI;
 const sat=x=>max(0,min(1,x)),fract=x=>x-floor(x),rnd=i=>fract(sin(i*23.165+3.7)*7812.13);
 const rise=(a,b,f)=>{const u=sat((f-a)/(b-a));return u*u*(3-2*u)};
 const strip=(n,fn)=>Array.from({length:n+1},(_,j)=>fn(j/n));
 window.soulPath=(T,take,f)=>{
   if(take.c===5){const u=rise(107,168,f);return new T.Vector3(-.1+.95*u,0,.78-.12*u)}
   const recoil=take.c===4?rise(240,259,f):0;
   return new T.Vector3(-.09*recoil,take.c===6?.69:0,2.22+.24*recoil);
 };
 window.makeSoul=(T,scene)=>{
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const group=new T.Group();group.name='P3-05 | 离魂牵引';group.visible=false;scene.add(group);
  const st=window.makeStreams(T,group),{line,dot}=st;
  const gold=[1,.405,.058],fire=[1,.177,.015],honey=[1,.684,.204],white=[1,.92,.71],ice=[.24,.88,1];
  // Anatomical volumes use one shader and one draw, with a flowing current in local space.
  const vertices=[],normals=[];
  function oval(a,b,xr,zr=xr){
    const d=b.clone().sub(a),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());
    const m=a.clone().lerp(b,.5),g=new T.SphereGeometry(1,20,15).scale(xr,d.length()*.5,zr).applyQuaternion(q).translate(m.x,m.y,m.z);
    const {position:p,normal:n}=g.attributes;
    for(const i of g.index.array){vertices.push(p.getX(i),p.getY(i),p.getZ(i));normals.push(n.getX(i),n.getY(i),n.getZ(i))}
    g.dispose();
  }
  oval(V(0,.46,.046),V(0,.581,.086),.052,.055);
  oval(V(0,.412,.036),V(0,.489,.059),.031);
  oval(V(0,.293,-.008),V(0,.455,.034),.077,.054);
  oval(V(0,.231,-.012),V(0,.374,.009),.053,.041);
  oval(V(0,.211,-.018),V(0,.298,-.01),.066,.048);
  for(const side of [-1,1]){
    const v=(x,y,z)=>V(x*side,y,z);
    const elbow=v(.137,.319,-.047),wrist=v(.194,.256,-.119);
    oval(v(.024,.401,.024),v(.108,.403,.006),.033);
    oval(v(.072,.43,.023),elbow.clone().add(v(.007,-.018,-.005)),.027);
    oval(elbow.clone().add(v(-.01,.011,.011)),wrist,.022);
    oval(v(.179,.277,-.104),v(.213,.237,-.148),.016,.021);
    for(let j=-1;j<=1;j++)oval(v(.206+.009*j,.249,-.137),v(.222+.012*j,.215+.008*abs(j),-.161),.005);
    const leg=side*.042;
    oval(v(.033,.275,-.017),v(.062,.12,.008+leg),.038,.041);
    oval(v(.06,.163,.013+leg),v(.074,.012,-.066+leg),.028,.029);
    oval(v(.073,.061,-.052+leg),v(.088,.004,-.015+leg),.017,.031);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const uniforms={tick:{value:0},alpha:{value:0}};
  const spirit=new T.Mesh(geo,new T.ShaderMaterial({
   uniforms,transparent:true,depthWrite:false,toneMapped:false,side:T.FrontSide,
   vertexShader:`
    varying vec3 p,n,v;uniform float tick;
    void main(){
     p=position;
     float d=.005*sin(27.*p.y+tick*5.)+.004*sin(53.*p.y-tick*3.);
     p.x+=d;p.z+=.013*cos(p.y*10.+tick*4.);
     float arm=smoothstep(.084,.213,abs(p.x));
     p.y+=.032*arm*sin(6.*tick+p.x*7.);
     p.z+=.041*arm*cos(4.5*tick)+.03*sign(p.x)*(1.-smoothstep(.04,.226,p.y))*sin(tick*5.3);
     vec4 mv=modelViewMatrix*vec4(p,1.);
     n=normalMatrix*normal;v=-mv.xyz;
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
  spirit.name='离魂 | 金色魂影';spirit.renderOrder=8;group.add(spirit);
  const knot=new T.Mesh(new T.OctahedronGeometry(1),new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,uniforms:{opacity:{value:1}},
    vertexShader:`varying vec3 pos,n;void main(){pos=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 pos,n;uniform float opacity;void main(){
      float face=dot(normalize(n),normalize(vec3(.72,.51,.29)));
      float rim=1.-smoothstep(.012,.08,min(min(abs(pos.x),abs(pos.y)),abs(pos.z)));
      vec3 c=mix(vec3(.95,.109,.013),vec3(1.,.865,.256),.47+.5*face)+rim*vec3(1.,.62,.28);
      gl_FragColor=vec4(c,opacity);
    }`
  }));
  knot.name='离魂 | 实心橙结';knot.renderOrder=9;group.add(knot);
  const obstacle=new T.Mesh(new T.BoxGeometry(1.04,.54,.12),new T.ShaderMaterial({
   transparent:true,toneMapped:false,uniforms:{opacity:{value:1}},
   vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
   fragmentShader:`varying vec3 p;uniform float opacity;void main(){
    float band=step(.102,p.y)*step(p.y,.22);
    float rail=step(.48,abs(p.x))+step(.25,p.y);
    vec3 c=mix(vec3(.133,.175,.216),mix(vec3(.09),vec3(.91,.23,.062),step(.5,fract(p.x*6.-p.y*5.))),band);
    gl_FragColor=vec4(c+.22*rail,opacity);
   }`
  }));
  obstacle.name='离魂 | 断路';obstacle.renderOrder=4;group.add(obstacle);
  // Sheared smoke follows the moving rope. Local billboards are computed per view
  // so the same current also appears in the wet pavement reflection.
  const hazeShape=new T.PlaneGeometry(1,1,36,1);
  function plume(width){
   const u={observer:{value:camera.position},tick:uniforms.tick,a:{value:V()},b:{value:V()},power:{value:0},width:{value:width},sag:{value:0}};
   const mesh=new T.Mesh(hazeShape,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
     uniform vec3 a,b,observer;uniform float tick,width,sag;varying vec2 q;
     void main(){
       float f=uv.x,k=sin(3.14159*f);
       vec3 pos=mix(a,b,f);pos.y-=sag*k;
       vec3 ray=normalize((b-a)+vec3(.00001,-sag*3.14159*cos(3.14159*f),0.));
       vec3 side=normalize(cross(ray,observer-pos)+vec3(.00001));
       pos+=side*width*(uv.y*2.-1.)*(.32+.68*k);
       q=vec2(f,uv.y*2.-1.);
       gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
     }`,
    fragmentShader:`
     uniform float tick,power;varying vec2 q;
     float h(vec2 p){vec3 v=fract(p.xyx*.1031);v+=dot(v,v.yxz+33.33);return fract((v.x+v.y)*v.z);}
     float n(vec2 p){
       vec2 k=floor(p),w=fract(p);w=w*w*(3.-2.*w);
       return mix(mix(h(k),h(k+vec2(1,0)),w.x),mix(h(k+vec2(0,1)),h(k+1.),w.x),w.y);
     }
     void main(){
       vec2 u=q*vec2(4.5,2.4)-vec2(tick*2.8,tick*.22);
       float a=n(u),b=n(u*2.7+2.*a),c=n(u*vec2(4.4,6.8)-2.*a+b*2.);
       float y=q.y+.24*(a-.5)+.22*(b-.5);
       float flicker=(.51+.73*b)*(.29+.94*c);
       float wave=exp(-6.*y*y)*flicker;
       float ridge=exp(-abs(y+.13*cos(u.x*3.+4.*a))*14.)*flicker;
       float tail=(1.-smoothstep(.61,1.,abs(q.y)))*smoothstep(.0,.12,min(q.x,1.-q.x));
       gl_FragColor=vec4(vec3(.62,.125,.013)*wave+vec3(.78,.31,.036)*ridge,power*tail);
     }`
   }));
   mesh.name='离魂 | 烟流';mesh.renderOrder=7;mesh.frustumCulled=false;group.add(mesh);
   return (a,b,power,sag)=>{mesh.visible=power>.002;u.a.value.copy(a);u.b.value.copy(b);u.power.value=power;u.sag.value=sag};
  }
  const mainFlow=plume(.229),tieFlow=plume(.125),spiritFlow=plume(.22);
  function update(s){
   const {f,t,take,player,gem}=s;
   const close=take.c===5,air=take.c===6,free=take.c===7,catchSoul=take.c===4;
   const end=close?168:air?198:free?144:240;
   group.visible=s.skill===5&&f>24&&f<end+(free?45:catchSoul?12:41);
   if(!group.visible)return;
   st.begin(s.camera.userData.pxH||900);
   const up=(a,b)=>rise(a,b,f),trail=up(59.5,67)*(1-up(end,end+7)),pull=up(96,240);
   const split=window.soulPath(T,take,60);
   const p0=close?V(.36,0,.70):V(0,split.y,1.8),p1=V(.36,split.y,.34);
   const path=u=>p0.clone().lerp(p1,u).add(close?V(.75*sin(PI*u),0,.14*sin(PI*u)):V());
   const aim=V(-split.x,0,-split.z).normalize();
   const node=split.clone().add(V(.34*aim.x-.28*aim.z,.37,.34*aim.z+.28*aim.x));
   const chest=player.clone().add(V(0,.332,0));
   const returning=catchSoul?0:up(end,end+(close?10:free?20:19));
   const final=catchSoul?up(216,240):0;
   const floorP=path(rise(96,240,min(f,end)));
   const root=floorP.clone().lerp(player,returning);
   const opacity=up(59,64)*(1-(catchSoul?up(236,241):up(end+5,end+(close?12:21))));
   root.y+=.035+.012*sin(6.3*t)+.009*sin(13.1*t)+.107*sin(PI*returning);
   const size=(1-final*.96)*(1-.51*returning);
   root.lerp(gem,final).add(V(0,-final*size*.34,0));
   const core=root.clone().add(V(0,.367*size,0));
   spirit.visible=opacity>.001;spirit.position.copy(root);spirit.scale.setScalar(size);
   spirit.rotation.set(-.08+.046*sin(5*t),close?1.34+1.21*pull:PI-.42+.1*sin(3*t),.078*cos(7*t));
   uniforms.tick.value=t;uniforms.alpha.value=opacity;
   const halo=(p,r,q,a,c=gold)=>{dot(p,c,r,q,-1);dot(p,c,r*.57,q*.81,a)};
   function stroke(points,c,w,k,bloom=.18,tip=.06){line(points,c,w,k,tip);line(points,c,w*4.1,bloom*k,tip)}
   function circle(center,r,c,w,a,ph=0,len=tau){
    stroke(strip(55,u=>center.clone().add(V(cos(ph+u*len)*r,0,sin(ph+u*len)*r))),c,w,a,.24,len<tau?.13:0);
   }
   const e=up(30,60)*(1-up(60,74));
   if(e>.001){
    const lead=up(34,59);
    for(let j=0;j<4;j++){
     const ps=strip(56,u=>{const q=u*lead,a=q*6+t*8+j*1.57;
      return gem.clone().lerp(chest,q).addScaledVector(V(.082*cos(a),.13*sin(a),0),sin(PI*q))});
     stroke(ps,fire,.012,e*.83);
    }
    halo(chest,.61,e,1);
   }
   function rope(a,b,width,power,sag,count){
    if(power<.002)return;
    const chord=b.clone().sub(a),axis=chord.clone().normalize(),X=V(0,1,0).cross(axis).normalize(),Y=axis.clone().cross(X);
    const spine=(u,j)=>{
      const w=sin(PI*u),angle=u*(9.6+sin(j)*3)-t*4.1+j*2.4;
      const r=width*(.28+j*.33)*(1+.18*cos(14*u-t*11))*w;
      return a.clone().addScaledVector(chord,u).addScaledVector(X,r*cos(angle)).addScaledVector(Y,r*sin(angle)).add(V(0,-sag*w,0));
    };
    for(let j=0;j<count;j++){
     const ps=strip(70,u=>spine(u,j));
     stroke(ps,j===0?honey:fire,j===0?.017:.011,power*(j===0?1.25:.8),.23);
     for(let k=0;k<34;k++){
      const u=fract(k*.618+t*(.73+.42*rnd(k+j*50)));
      const p=spine(u,j);
      dot(p,k%4?gold:white,.013+.038*rnd(k+j*44),power*sin(u*PI)*1.45,.1);
      if(k%6===0)dot(p,gold,.16+.08*rnd(j+k),.23*power,-1);
     }
    }
   }
   if(opacity>.002){
    halo(core,.47*size,opacity*.59,.46);
    for(let j=0;j<27;j++){
     const a=j*2.4,b=rnd(j*19),d=rnd(j+321);
     const wisp=u=>{
      const angle=a+4*u+1.6*sin(t*2.5+j+u*3.9);
      const r=.066+.041*b+u*.148;
      return root.clone().addScaledVector(V(r*cos(angle),.18+.28*d+u*(.11+.14*b)+.036*sin(u*7+t*5+j),.065*sin(angle)+u*(.13+.14*d)),size);
     };
     line(strip(23,wisp),j%2?gold:fire,.009+.021*b,opacity*(.12+.32*b),.41);
    }
    for(let j=0;j<224;j++){
     const u=fract(t*(.57+.4*rnd(j+432))+rnd(j+311)),a=j*43+u*3,r=.051+.05*rnd(j+120)+u*u*.132;
     const p=root.clone().addScaledVector(V(r*cos(a),.03+.43*rnd(j)+u*.32,r*sin(a)+.21*u),size);
     dot(p,j%4?gold:honey,.015+.042*rnd(j+220),opacity*sin(u*PI),.18);
    }
   }
   const active=trail*(1-up(end-1,end+2));
   const sag=.027+.066*(1-pull);
   mainFlow(core,gem,active*.67,sag);
   tieFlow(node,core,active*.45,.059);
   const plumeEnd=core.clone().add(V(-.035,.23+.06*sin(3*t),.43+.06*cos(5*t)).multiplyScalar(size));
   spiritFlow(core,plumeEnd,.9*opacity,-.026);
   if(active>.001){
    rope(core,gem,.064,active,sag,6);
    rope(node,core,.037,active*.9,.059,4);
    rope(chest,node,.021,active*.72,.024,2);
   }
   const knotAlpha=up(59,65)*(1-up(end-(free?8:1),end+(free?0:2)));
   knot.visible=knotAlpha>.001;knot.position.copy(node);knot.rotation.y=t*3.8;
   knot.material.uniforms.opacity.value=knotAlpha;
   knot.scale.set(.071,.115,.071).multiplyScalar(.94+.1*sin(9*t));
   if(knot.visible){
    halo(node,.435,.84*knotAlpha,.38,fire);
    const ring=strip(48,u=>{const a=tau*u;return node.clone().add(V(.102*cos(a),.036*cos(2*a+t*3),.102*sin(a)))});
    stroke(ring,honey,.009,knotAlpha,.16,0);
   }
   if(trail>.001){
    const plane=floorP.clone();plane.y+=.014;
    circle(plane,.26,gold,.014,trail*.98);
    circle(plane,.226,honey,.009,trail,t*2,4.76);
    dot(plane,gold,.73,trail*.43,-1);
    for(let i=0;i<15;i++){
     const q=(i+.22)/15,pt=path(q),dir=path(min(1,q+.01)).sub(pt).normalize();
     const side=V(dir.z,0,-dir.x),k=rise(q-.095,q+.03,up(59,72))*trail*(.44+.72*exp(-((q-pull-.13)**2)*87));
     pt.y+=.015;pt.addScaledVector(side,i%2===0?-.043:.043);
     const pad=(x,z)=>pt.clone().addScaledVector(dir,z).addScaledVector(side,x);
     line([pad(0,-.031),pad(0,-.011)],gold,.043,k*1.6,0);
     line([pad(0,.004),pad(0,.044)],honey,.055,k*1.48,0);
     dot(pt,gold,.151,k*.52,-1);
    }
   }
   const burst=(p,q,duration,color,density,span)=>{
    const phase=sat((f-q)/duration);if(phase<=0||phase>=1)return;
    halo(p,span*1.4,1.28*exp(-phase*4),1,color);
    for(let j=0;j<density;j++){
     const a=j*2.4,b=rnd(j+3203)*2-1,r=sqrt(1-b*b);
     const dir=V(r*cos(a),b,r*sin(a)).multiplyScalar(span*(.21+.8*rnd(j+203)));
     const fly=u=>p.clone().addScaledVector(dir,u*(1.7-.75*u)).add(V(0,.11*u-.17*u*u,0));
     const amp=1-rise(.13,.96,phase),x=fly(phase);
     if(x.y<.007)continue;
     line([fly(phase*.88),x],color,.006+.009*rnd(j+222),amp*1.12,0);
     dot(x,j%4?color:white,.023+.041*rnd(j+71),amp*1.6,.35);
    }
   };
   burst(split.clone().add(V(0,.316,0)),59,23,gold,112,.42);
   if(air&&s.showPlayer!==false&&f>=189&&f<=198){
    const a=player.clone().add(V(-.116,.351,-.182)),b=a.clone().lerp(node,up(192,198));
    stroke([a,b],ice,.018,1.28,.25,0);halo(b,.22,1.33,.86,ice);
   }
   if(air){
    burst(node,197.8,21,ice,105,.395);
    if(f>=198&&f<218)for(let j=0;j<23;j++){
     const u=sat((f-198)/20),speed=.19+.28*rnd(j+161);
     const ray=V(sin(j*3.87),.85*cos(j*2.4),sin(j*2.4)).multiplyScalar(speed);
     const base=node.clone().addScaledVector(ray,u).add(V(0,-u*u*.173,0));
     const head=base.clone().addScaledVector(ray,.147*(1-u));
     stroke([base,head],gold,.025,1.38*(1-u),.23,0);
    }
   }
   if(!catchSoul){
    if(returning>0&&returning<1){
     const back=path(rise(96,240,end)).add(V(0,.358,0));
     rope(back,core,.039,sin(returning*PI),-.084,5);
    }
    burst(chest,end+(close?5:16),20,honey,105,.441);
   }else burst(gem,239.8,12,honey,156,.38);
   const wall=free?up(128,144)*(1-up(164,186)):0;
   obstacle.visible=wall>.002;
   if(obstacle.visible){
    obstacle.position.set(.16,.27*wall,1.2);obstacle.scale.y=wall;obstacle.material.uniforms.opacity.value=wall;
    stroke([V(-.36,.548*wall,1.2),V(.68,.548*wall,1.2)],fire,.016,wall,.26,0);
    for(const sign of [-1,1])stroke([V(.16-sign*.065,.184*wall,1.27),V(.16+sign*.065,.312*wall,1.27)],fire,.022,wall*1.1,.21,0);
   }
   st.finish();
  }
  return {update};
 };
})();

// P3-06. Sample the user's own return pose once and pin the image to its
// historical transform. The live skeleton keeps its authored STEP at frame 400.
window.makeRewind=function(T,scene,skin){
 'use strict';
 const {sin,cos,abs,floor,max,min,PI,exp}=Math,tau=2*PI;
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const sat=x=>max(0,min(1,x)),smooth=(a,b,x)=>{let u=sat((x-a)/(b-a));return u*u*(3-2*u)};
 const fract=x=>x-floor(x),rnd=k=>fract(sin(19.781*k+.4)*39467.28);
 const seq=(len,fn)=>Array.from({length:len+1},(_,i)=>fn(i/len));
 const root=new T.Group();root.name='昨日之躯 · 逆时星盘';scene.add(root);
 const stream=makeStreams(T,root),{line,dot}=stream;
 const jade=[.035,.92,.329],mint=[.47,1,.788],blue=[.24,.79,1],gold=[1,.554,.152],ivory=[1,.882,.67];
 const old=V(-1.05,1,.28),origin=V(0,1,0);
 const U={alpha:{value:0},time:{value:0},fill:{value:0},seal:{value:0},scan:{value:0}};
 const echoMat=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,toneMapped:false,
  vertexShader:`
   #include <common>
   #include <skinning_pars_vertex>
   varying vec3 wp;
   varying float rim;
   void main(){
    #include <beginnormal_vertex>
    #include <skinbase_vertex>
    #include <skinnormal_vertex>
    #include <begin_vertex>
    #include <skinning_vertex>
    vec4 w=modelMatrix*vec4(transformed,1.);
    wp=w.xyz;
    rim=pow(1.-abs(dot(normalize(normalMatrix*objectNormal),normalize(mat3(viewMatrix)*(cameraPosition-wp)))),2.27);
    gl_Position=projectionMatrix*viewMatrix*w;
   }
  `,fragmentShader:`
    uniform float alpha,time,fill,seal,scan;
    varying vec3 wp;
    varying float rim;
    void main(){
     float flicker=.5+.5*sin(wp.y*352.-4.2*time+sin(wp.x*54.));
     float cut=1.-smoothstep(scan-.076,scan,wp.y);if(cut<.01)discard;
     float glow=exp(-22.*abs(scan-wp.y));
     float beam=exp(-63.*abs(fract(wp.y*.63+time*.59)-.5));
     vec3 c=mix(vec3(.032,.89,.329),vec3(1.,.407,.092),seal);
     c=c*(.077+.57*rim+.035*flicker+.5*glow+.24*beam+.38*fill)
       +vec3(.50,1.,.68)*pow(rim,4.)*.42;
     gl_FragColor=vec4(c,alpha*cut);
    }`});
 const echo=new T.SkinnedMesh(skin.geometry,echoMat);
 // Duplicate the joint matrices only. The mesh and the GLB buffer stay shared.
 const bones=skin.skeleton.bones.map(b=>{const o=new T.Bone();o.matrixWorld.copy(b.matrixWorld);return o});
 echo.bind(new T.Skeleton(bones,skin.skeleton.boneInverses.map(m=>m.clone())),skin.bindMatrix);
 echo.bindMode=T.DetachedBindMode;echo.bindMatrixInverse.copy(skin.bindMatrixInverse);
 echo.matrixAutoUpdate=false;echo.matrix.copy(skin.matrixWorld);echo.frustumCulled=false;echo.renderOrder=3;
 echo.boundingSphere=new T.Box3().setFromBufferAttribute(skin.geometry.attributes.position).getBoundingSphere(new T.Sphere());
 echo.name='4 秒前的空心旧影';root.add(echo);
 const badge=document.createElement('canvas');badge.width=640;badge.height=148;
 const ctx=badge.getContext('2d'),tex=new T.CanvasTexture(badge);
 tex.colorSpace=T.SRGBColorSpace;
 const plate=new T.Sprite(new T.SpriteMaterial({map:tex,depthWrite:false,depthTest:false,transparent:true,toneMapped:false}));
 plate.name='真身打断进度';plate.scale.set(1.035,.239,1);plate.renderOrder=65;root.add(plate);
 let last='';
 function indicator(mode,value){
  const k=mode+'_'+value;if(last===k)return;last=k;
  ctx.clearRect(0,0,640,148);
  const color=mode===2?'#ffd38d':mode===1?'#8effc0':'#edf8ff';
  const body=ctx.createLinearGradient(0,0,640,0);
  for(const [at,c] of [[0,'#030d1900'],[.18,'#03151ff0'],[.82,'#03151ff0'],[1,'#030d1900']])body.addColorStop(at,c);
  ctx.fillStyle=body;ctx.fillRect(0,6,640,130);
  ctx.font='600 56px "Microsoft YaHei",sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';ctx.fillStyle=color;
  const label=mode===1?'恢复  +450':mode===2?'打断  150 / 150':'真身  '+value+' / 150';
  ctx.fillText(label,320,60);
  for(let i=0;i<6;i++){
    ctx.fillStyle=i<value/25?mode===1?'#55ffba':'#ffbb62':'#596a75';
    ctx.fillRect(112+i*70,107,64,10);
  }
  tex.needsUpdate=true;
 }
 // Concentric etched dial with three independent sectors, counter-rotating
 // teeth, a moving hand and long glows. Built directly in object space.
 const DU={clock:{value:0},phase:{value:0},life:{value:0},lash:{value:0}};
 const disc=new T.Mesh(new T.PlaneGeometry(2.28,2.28),new T.ShaderMaterial({
  uniforms:DU,transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
  vertexShader:`
    varying vec2 coord;
    void main(){coord=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,fragmentShader:`
    varying vec2 coord;uniform float clock,phase,life,lash;
    float bell(float d,float w){return exp(-abs(d)*w);}
    float lineAt(float x,float w){float d=abs(x);return 1.-smoothstep(w,w+max(.001,fwidth(x)),d);}
    float radial(float r,float a,float b){return smoothstep(a-.003,a,r)*(1.-smoothstep(b,b+.003,r));}
    const float PI=3.14159265;
    void main(){
     float r=length(coord);if(r>1.13||r<.025)discard;
     float a=atan(coord.x,coord.y)/(PI*2.)+.5;
     float u=fract(a+.5),k=fract(u+phase);
     float teeth=abs(fract(120.*k+.5)-.5);
     float major=abs(fract(12.*k+.5)-.5);
     float window=step(.018,fract(u*3.))*step(fract(u*3.),.982);
     float left=1.-smoothstep(.999-phase,1.001-phase,u);
     float base=.49*lineAt(r-.86,.0015)+.63*lineAt(r-.92,.002)+.46*lineAt(r-.708,.002)+.45*lineAt(r-.647,.0015);
     float outer=(.17+.81*left)*window*radial(r,.884,.907);
     float lit=bell(r-.895,37.)*(.083+.32*left*window);
     float tick=lineAt(teeth,.082)*radial(r,.787,.842)*(.21+.53*left);
     tick+=lineAt(major,.029)*radial(r,.735,.845)*.91;
     float unit=abs(fract(k*12.+.5)-.5);
     float gems=lineAt(.081-abs(r-.922)*1.48-unit,.010)*radial(r,.848,1.02);
     float braid=bell((r-.593)+.038*sin(k*37.699+clock*.87),144.)+.51*bell((r-.591)-.039*sin(k*37.699+clock*.87),135.);
     float orbit=bell(r-.496,130.)*step(.39,fract(u*24.-clock*.86));
     float hand=bell(min(k,1.-k)*r,380.)*radial(r,.23,.967);
     float head=bell(length(coord-vec2(-sin(phase*6.283185),cos(phase*6.283185))*.89),15.);
     float haze=bell(r-.814,6.7)*(.091+.03*cos(13.*coord.x-8.*coord.y+clock));
     vec3 tint=vec3(.052,1.,.336)*(base+outer+lit+tick+.36*gems+.46*braid+.36*orbit+.8*hand+haze+.53*head);
     tint+=vec3(.48,.997,.624)*(.46*head+.32*hand+.31*outer+.4*lit+.51*gems)+vec3(.27,.76,.82)*lash*bell(r-.84,8.);
     gl_FragColor=vec4(tint,life);
    }`}));
 disc.renderOrder=3;disc.name='三段逆旋刻度';root.add(disc);
 // The next animation sample, never a previous draw, determines every trail.
 function update(s){
  const {f,t,take,hub,hand,gem,player,camera}=s;
  root.visible=s.skill===6&&f>=38&&f<461;
  if(!root.visible)return;
  const c=take.c,stay=c===9,br=c>=10,cut=c===10?270:342;
  const ramp=(a,b)=>smooth(a,b,f),bell=(a,d)=>exp(-(((f-a)/d)**2));
  const prog=sat((f-162)/180),broken=br?ramp(cut,cut+3):0;
  const power=ramp(66,98)*(br?1-broken:1-ramp(344,400));
  const shadow=ramp(66,95)*(1-(br?ramp(cut,cut+4):stay?ramp(342,368):ramp(396,401)));
  const occupied=stay?ramp(282,315):0;
  const release=br?0:bell(400,11);
  echo.visible=shadow>.001;
  U.alpha.value=shadow;U.fill.value=!br&&!stay?ramp(364,399):0;U.seal.value=occupied;
  U.scan.value=.31+1.39*ramp(66,104);U.time.value=t;
  disc.position.set(.014,1.06,-.22);disc.rotation.set(-.103,.02,.0);
  disc.scale.setScalar((.56+.393*ramp(66,125))*(1-.55*(br?0:ramp(352,406))));
  disc.visible=power>.001;
  DU.clock.value=t;DU.life.value=power;DU.phase.value=prog;DU.lash.value=.91*(bell(162,6)+bell(222,5)+bell(282,6)+bell(342,5));
  stream.begin(camera.userData.pxH||900);
  const flare=(points,col,width,w,tip=.12)=>{
   line(points,col,width,w,tip);line(points,col,width*4,w*.22,tip);
  };
  const horizontal=(p,r,a,h)=>V(p.x+r*cos(a),h,p.z+r*sin(a));
  // Ring of returning dust beneath the old position. Turning amber indicates occupancy.
  const hue=occupied>.55?gold:jade;
  if(shadow>.001){
   for(let n=0;n<3;n++){
    const r=[.386,.437,.452][n];
    line(seq(96,u=>horizontal(old,r,tau*u,.018)),hue,n===0?.019:.009,shadow*(n===2?.66:1.03),0);
   }
   for(let i=0;i<48;i++){
    const a=tau*i/48-.12*t;
    line([horizontal(old,.399,a,.021),horizontal(old,i%4===0?.47:.425,a,.021)],i%4?hue:mint,.011,shadow,0);
   }
   for(let i=0;i<214;i++){
    const u=fract(rnd(i)+t*(.19+.18*rnd(i+942))),a=tau*rnd(i+876)-u*2.45,r=.21+.21*rnd(i+318);
    const p=horizontal(old,r,a,.035+u*1.68);
    dot(p,hue,.012+.026*rnd(i+81),shadow*sin(u*PI)*.95,.36);
    if(i%4===0)line([p,p.clone().add(V(0,.04+.061*rnd(i),0))],hue,.005,shadow*sin(u*PI)*.61,0);
   }
   if(occupied>.02)for(const sign of [-1,1])
    flare([V(-1.05-.123,1.75+.103*sign,.28),V(-1.05+.123,1.75-.103*sign,.28)],gold,.023,occupied*shadow*1.45,0);
  }
  // Filaments reconnect the glove and the lower ring. Particles flow in reverse.
  const join=ramp(49,77)*(br?1-broken:1-ramp(stay?325:388,stay?342:400));
  if(join>.001)for(let j=0;j<4;j++){
   const connection=u=>{
    const a=6.28*u+2*t+j*1.57;
    const p=gem.clone().lerp(old,u);
    return p.add(V(.052*sin(8*u+t+j),.39*sin(PI*u)+.113*cos(a)*u,.11*sin(a)*u+.15*sin(u*PI)));
   };
   const trail=u=>connection(u*ramp(49,74));
   flare(seq(61,trail),jade,.007,join*(.34+.16*cos(j+t)),.19);
   for(let i=0;i<26;i++){
    const q=fract(i/26+j*.193-t*(.35+.10*j)),p=trail(q);
    dot(p,i%3?jade:mint,.02+.022*rnd(i+j),join*.92*sin(PI*q),.23);
   }
  }
  if(power>.001){
   const ctr=V(.014,1.06,-.215),r=disc.scale.x;
   for(let j=0;j<3;j++){
    const col=j===1?mint:jade;
    const a=-tau*prog+j*tau/3,q=u=>ctr.clone().add(V(r*sin(a-u)*.99,r*cos(a-u)*.99,-.091*r*cos(a-u)));
    flare(seq(44,u=>q(u*1.21)),col,.015,power*.77,.26);
    dot(q(0),col,.126,power*1.24,.77);
   }
   // A reversible dust path. No state to leak across cuts or frame seeking.
   for(let j=0;j<436;j++){
    const a=rnd(j+632)*tau,t0=rnd(j+53),u=fract(t*.34+t0),z=rnd(j+24);
    const ring=w=>{
     const angle=a-1.65*w-.66*t,rr=(1.4-w*.79)*(.76+.42*z);
     return V(sin(angle)*rr,1.03+cos(angle)*rr*.865,(-.17+.52*sin(a*5))*w);
    };
    const p=ring(u),opacity=power*sin(PI*u);
    if(p.y<.03)continue;
    dot(p,j%3===0?mint:jade,.009+.044*z*z,opacity*1.12,.2);
    if(j%4===0)line([ring(u-.038),p],jade,.008,opacity*.96,0);
   }
  }
  const hits=c===10?[[210,25],[222,25],[270,100]]:c===11?[[222,25],[270,25],[342,100]]:[[222,25],[270,25]];
  const total=hits.reduce((sum,[k,n])=>sum+(k<=f?n:0),0);
  const mode=br&&f>=cut?2:!br&&f>=400?1:0;
  const shown=ramp(152,162)*(1-(br?ramp(cut+37,cut+55):ramp(437,459)));
  plate.visible=shown>.002&&camera.position.distanceTo(s.hub)>3.25;
  if(plate.visible){
    indicator(mode,mode===1?150:total);
    plate.material.opacity=shown;
    plate.position.copy(s.head);plate.position.y=max(s.head.y+.385,1.73);
    plate.position.x+=.011;
  }
  for(const [k,n] of hits){
   const heavy=n===100,age=f-k;if(age< -9||age>27)continue;
   const from=player.clone().add(V(-.124,.359,-.093)),to=hub.clone().add(V(.016,.112,.103));
   const q=sat(1+age/6);
   if(age<3&&s.showPlayer){
     const e=1-smooth(0,3,age);
     const b=from.clone().lerp(to,q);
     flare([heavy?from:from.clone().lerp(to,max(0,q-.277)),b],blue,heavy?.039:.02,1.67*e,0);
     dot(b,mint,heavy?.31:.159,1.87*e,.7);
     dot(from,blue,.27,e*.91,.58);
   }
   if(age>=0){
    dot(to,ivory,heavy?.81:.48,1.92*exp(-age*.24),.72);
    for(let j=0;j<(heavy?111:43);j++){
      const u=age/27,v=rnd(j+24),a=rnd(j)*tau;
      const p=h=>to.clone().addScaledVector(V(cos(a),sin(a)-.66*h,rnd(j+61)),(.13+.48*v)*h);
      line([p(max(u-.102,0)),p(u)],j%4?gold:blue,.012,1.19*(1-u),0);
    }
   }
  }
  // Eject individual scale marks when a pulse wins the last-frame tie.
  if(br&&f>=cut&&f<cut+47){
    const age=(f-cut)/47;
    for(let j=0;j<190;j++){
     const v=rnd(j+983),a=j/190*tau,rad=.69+.18*rnd(j+597),r=rad+age*(.24+.92*v);
     const pt=V(r*sin(a),1.06+r*cos(a)+.45*age-1.23*age*age,-.19+.88*(rnd(j+24)-.34)*age);
     if(pt.y<.02)continue;
     const theta=a+age*(v*36-18),w=(1-age)**1.5;
     line([pt,pt.clone().addScaledVector(V(sin(theta),cos(theta),v-.5),.036+.063*v)],j%4?jade:mint,.01+.017*v,1.55*w,0);
     dot(pt,j%4?jade:mint,.053,w,.36);
    }
  }
  if(!br&&f>=343&&f<450){
    const u=ramp(343,403),e=ramp(342,367)*(1-ramp(407,450));
    const destination=stay?origin:old;
    for(let j=0;j<6;j++){
      const wind=q=>{
       const a=tau*j/6-2.24*t+q*5;
       const radius=.21+.45*(1-u)+.21*sin(PI*q)+.42*ramp(399,437);
       return horizontal(destination,radius,a,.148+q*1.62);
      };
      flare(seq(72,wind),j%2?jade:mint,.014,.78*e,.31);
      for(let i=0;i<55;i++){
       const q=fract(i/55+t*.58),p=wind(q);
       dot(p.add(V(.043*sin(i),0,.043*cos(i))),jade,.011+.048*rnd(i),e*sin(PI*q),.26);
      }
    }
    if(!stay){
      for(let j=0;j<120;j++){
       const v=rnd(j),a=rnd(j+879)*tau,q=fract(v+t*1.45);
       const pt=l=>origin.clone().lerp(old,l).add(V(0,.48*sin(a),.185*cos(a)));
       line([pt(q),pt(max(0,q-.2*v))],jade,.013,release*.98,0);
      }
    }
    dot(destination.clone().add(V(0,.08,.215)),mint,1.2,.97*release,.73);
    line(seq(96,u=>horizontal(destination,.27+.77*ramp(392,435),u*tau,.026)),jade,.038,1.42*e,0);
  }
  stream.finish();
 }
 return {update};
};

const skills=[];
for(const build of [window.makeEye,window.makeSoul,window.makeRewind]){
 if(build===window.makeRewind)sample('P3_06_Rewind',400);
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
 for(const skill of skills)skill.update(s);
 return s;
};
}
