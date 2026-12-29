// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function createTitanBladeFX(THREE,world,cam,{model,mixer,actions},blade){
const window={};
'use strict';
const T=THREE,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,PI=Math.PI,TAU=2*PI, sin=Math.sin,cos=Math.cos,exp=Math.exp,pow=Math.pow,abs=Math.abs;
const vec=(x=0,y=0,z=0)=>new V(x,y,z),Y=vec(0,1,0),Z=vec(0,0,1),X=vec(1,0,0);
const mix=(a,b,p)=>a+(b-a)*p,sat=x=>Math.max(0,Math.min(1,x)),ss=x=>x*x*(3-2*x),s=(a,b,x)=>ss(sat((x-a)/(b-a))),g=(x,w=1)=>exp(-(x*x)/(w*w)),fract=x=>x-Math.floor(x),rn=(x)=>fract(sin(15.475*x+23.213)*43847.54231);
const cinema=!!window.FILM,W=1920,H=1080;
const add=o=>{world.add(o);return o};
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const un=value=>({value});
const U={tm:un(0),energy:un(0),flash:un(0),wave:un(-10),lift:un(0),pole:un(vec()),rightTip:un(vec()),leftTip:un(vec()),epic:un(vec()),throwLight:un(0),motion:un(0)};
const lamps=Array.from({length:5},()=>new T.PointLight());
const lookup=k=>model.getObjectByName(k),grip=lookup('Blade'),head=lookup('Head'),hand=lookup('HandL');
const placed=['FootL','FootR','ToeL','ToeR','Hips','Chest','Head'].map(lookup);
Object.assign(U,{shield:un(0),outline:un(null),res:un(new T.Vector2(W,H))});
Object.assign(U,{cyclone:un(new T.Vector4(0,0,0,0)),boltXZ:un(new T.Vector2()),stormMode:un(0),dualCut:un(0)});
Object.assign(U,{scorch:un(new T.Vector4(0,0,0,0)),scarAge:un(0),scarScale:un(1),fan:un(new T.Vector3())});
Object.assign(U,{rushMark:un(vec()),fault:un(new T.Vector2())});
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float fb(vec2 p){const mat2 m=mat2(1.65,1.26,-1.26,1.65);float a=.5*n(p);p=m*p;a+=.25*n(p);p=m*p;a+=.125*n(p);p=m*p;a+=.0625*n(p);return a;}
uniform float tm,energy,flash,wave,lift,throwLight,motion;
uniform vec3 pole,rightTip,leftTip,epic;
`;
// Local event frames are zero-based, sampled at 60 Hz from the project's motion library.
window.SKILLS = [
 {id:'01',name:'雷霆突袭',clip:'Thunder_Rush_Ground_Hit',frames:270,
  description:'双刃蓄雷，破空疾进。命中向前震开，落空只留尾流。',
  cues:[[45,'沉身'],[87,'聚雷'],[110,'破空'],[132,'突进'],[156,'命中'],[168,'制动']]},
 {id:'02',name:'雷神刃暴',clip:'BStorm_Seven_Cuts',frames:684,
  description:'七刀各发一道月牙，随斩即发。第三刀起分叉，第五刀起增强折射，终击刃长增至 1.6 倍。',
  cues:[[84,'悬剑'],[132,'横扫'],[198,'竖切'],[264,'斜切分叉'],[330,'反斜'],[396,'反扫折射'],[462,'竖压'],[528,'终击雷裂'],[624,'接剑']],
  casts:[132,198,264,330,396,462,528],angles:[0,90,45,-35,0,-90,-60]},
 {id:'03',name:'死亡回旋',clip:'Charge_Death_Whirl',frames:234,
  description:'双刃七圈交替掠地，沿刃尖轨迹留下切痕。制动后，两道余光向前甩出。',
  cues:[[40,'起转'],[65,'侧甩'],[105,'掠地'],[145,'再切'],[180,'制动'],[190,'残光前甩'],[200,'停剑']]},
 {id:'04',name:'回旋飞刃',clip:'BReturn_Whirling_Blade',frames:234,
  description:'雷电飞轮沿弧线切出，折返震出光环，接剑前收拢。',
  cues:[[64,'离掌'],[86,'去程'],[106,'折返'],[140,'回程'],[174,'接剑']]},
 {id:'05',name:'泰坦三连斩',clip:'B15_B18_B21_Combo',frames:302,
  description:'横斩蓄雷，换端上挑卷起碎石。重劈触地 0.15 秒后，七道雷裂向前呈扇形展开。',
  cues:[[49,'横斩蓄雷'],[103,'换端上挑'],[167,'双刃聚雷'],[182,'触地'],[191,'扇形雷裂'],[238,'拔剑']]},
 {id:'06',name:'天陨重斩',clip:'M06_Single_Ground',frames:282,
  description:'旋剑引下天雷，反握贯地。落雷沿地裂放射，拔剑后熄灭。',
  cues:[[54,'起跳'],[83,'旋剑'],[102,'引雷'],[134,'下压'],[160,'触地'],[169,'雷爆'],[216,'出土']]},
 {id:'07',name:'剑刃格挡',clip:'Brace_Spin',frames:270,
  description:'十二段护环承受四次冲击，重击时内凹。低架格挡可接破防。',
  cues:[[22,'托轴'],[42,'成环'],[63,'首击'],[101,'重击'],[161,'震荡'],[194,'回弹'],[222,'减速'],[242,'停稳']]},
 {id:'08',name:'十字裂空斩',clip:'B20_B19_Cross',frames:164,
  description:'首刀留痕，两道月牙交叉蓄雷。停留 0.3 秒后十字高速射出，双翼掠地。',
  cues:[[22,'锁向'],[47,'第一刀'],[82,'换肩'],[109,'十字锁定'],[122,'聚雷'],[127,'发射'],[136,'双轨切地'],[150,'余烬']]},
 {id:'09',name:'剑刃风暴',clip:'S09_Storm_Step',frames:414,
  description:'风墙随短步推进，30 道月牙随机外射。停剑后再向四周爆散 8 道低位月牙。',
  cues:[[34,'起势'],[52,'起旋'],[66,'外射'],[94,'落雷'],[132,'加速'],[164,'雷暴'],[192,'制动'],[212,'停剑'],[218,'八刃爆散'],[226,'外射'],[258,'卸力'],[294,'喘息']]}
];

// Source time is always local to the chosen 270-frame take.
window.rushRoutes=[
 ['01','地面命中','Ground_Hit'],['01-ground-miss','地面落空','Ground_Miss'],
 ['01-air-hit','空中命中','Air_Hit'],['01-air-miss','空中落空','Air_Miss']
].map(([hash,label,key])=>{
 const air=key.startsWith('Air'),hit=key.endsWith('Hit'),strike=air?144:156;
 return {hash,label,air,hit,strike,clip:'Thunder_Rush_'+key,
  cues:[[45,'沉身'],[87,'聚雷'],[110,'破空'],[air?127:132,air?'腾空':'突进'],[strike,hit?'命中':'落空'],[air?177:168,'制动']]};
});
window.rushRoute=window.rushRoutes[0];

let rushRoute=window.rushRoute;
const tip=.7125, slag=vec(), clips=window.SKILLS;
const tracks=[];let action,cut=-1,baseT=0,track,impactFrame,impactSide,fxOn=true,showTitles=cinema;
function sample(f){
 action.time=f/60;
 mixer.update(0);
 model.updateMatrixWorld(true);
}
function selectClip(i){
 const route=i===0?window.rushRoute:null;
 if(i===cut&&(!route||action===actions[route.clip]))return;
 if(route&&clips[0].clip!==route.clip){
   clips[0].clip=route.clip;tracks[0]=null;
 }
 cut=i;
 if(action)action.stop();
 const skill=clips[i];
 action=actions[skill.clip];
 action.reset().setLoop(T.LoopOnce,1).play();
 action.paused=true;action.clampWhenFinished=true;
 impactFrame=[Infinity,Infinity,Infinity,Infinity,182,160,Infinity,Infinity,Infinity][i];
 baseT=isFinite(impactFrame)?17.4-impactFrame/60:7.51;
 if(!tracks[i]){
   // Half-frame poses preserve the high angular speed of the spinning blade.
   track=[];
   for(let j=0;j<=2*skill.frames;j++){
     sample(j*.5);
     track.push({p:grip.getWorldPosition(vec()),q:grip.getWorldQuaternion(new Q()),
       l:hand.getWorldPosition(vec()),h:head.getWorldPosition(vec()),body:placed[4].getWorldPosition(vec()),
       feet:[placed[0].getWorldPosition(vec()),placed[1].getWorldPosition(vec())]});
   }
   tracks[i]=track;
 }else track=tracks[i];
 impactSide=1;slag.set(0,.001,0);
 if(Number.isFinite(impactFrame)){
   const at=pick(impactFrame).at;
   impactSide=at(tip).y<at(-tip).y?1:-1;
   slag.copy(at(impactSide*tip));

   slag.y=.001;
 }
 prepareSlashes();

}

function gate(f,in0,in1,out0,out1){return s(in0,in1,f)*s(out1,out0,f)}
function peakAt(f,keys,width){let p=0;for(const x of keys)p=Math.max(p,g(f-x,width));return p}
function guardPeak(f){
 return clips[6].clip==='Brace_Spin_Collapse'?g(f-222,4.3):peakAt(f,[63,101,161,194],4.5);
}
function burstLevel(t){
 const f=(t-baseT)*60;
 switch(cut){
  case 0:return .53*gate(f,101,114,rushRoute.strike-7,rushRoute.strike+9)+(rushRoute.hit?.63:.202)*g(f-rushRoute.strike,5.6);
  case 1:return .32*peakAt(f,clips[1].casts,7)+.54*gate(f,545,563,597,615);
  case 2:return .73*gate(f,37,58,179,202);
  case 3:return .72*gate(f,48,66,150,164);
  case 4:return Math.max(g(f-49,7.2)*.94,g(f-103,7.1),g(f-179,6.55)*s(192,182,f));
  case 5:return .63*gate(f,77,87,119,127)+.99*gate(f,132,150,158,163);
  case 6:return .29*gate(f,23,43,218,242)+.39*guardPeak(f);
  case 7:return peakAt(f,[47,109],7.3);
  case 8:return .69*gate(f,46,71,190,211);
 }
}
function energy(f){
 switch(cut){
  case 0:return .086+.59*gate(f,40,98,rushRoute.strike,188)+(rushRoute.hit?.35:.08)*g(f-rushRoute.strike,8);
  case 1:return .091+.39*gate(f,5,55,607,635)+.349*peakAt(f,clips[1].casts,13)+.187*g(f-528,17)+.19*g(f-621,4);
  case 2:return .104+.53*gate(f,12,51,180,208)+.164*peakAt(f,[90,150,178],10);
  case 3:return .076+.519*gate(f,13,60,160,185)+.224*peakAt(f,[86,141,172],10);
  case 4:return .103+.367*s(4,34,f)+.205*g(f-49,7.9)-.166*g(f-64,10)+.149*s(75,95,f)+.203*g(f-103,7)-.176*g(f-120,12)+.392*s(127,165,f)-.352*s(185,202,f)-.56*s(198,257,f)+.05*g(f-239,5);
  case 5:return .093+.43*gate(f,4,54,163,198)+.195*gate(f,81,98,154,171)+.319*g(f-156,15)+.25*g(f-215,8);
  case 6:return .106+.312*gate(f,4,41,220,245)+.47*guardPeak(f);
  case 7:return .082+.38*gate(f,3,34,110,147)+.343*peakAt(f,[47,109],8)+.18*g(f-109,13);
  case 8:return .096+.583*gate(f,11,71,188,231)+.255*g(f-183,19)-.052*gate(f,211,242,329,401);
 }
}
function pose(t){
 const f=Math.max(0,Math.min(clips[cut].frames,(t-baseT)*60)),u=f*2,i=Math.min(track.length-2,Math.floor(u)),a=track[i],b=track[i+1];
 const q=a.q.clone().slerp(b.q,u-i),p=a.p.clone().lerp(b.p,u-i);
 return {t,f,p,q,k:burstLevel(t),E:energy(f),at:(x=0,y=0,z=0)=>vec(x,y,z).applyQuaternion(q).add(p)};
}
function updateCharge(m){
 const {f,t,E,k}=m;
 flow.level.value=fxOn?.94*E:0;
 flow.boost.value=fxOn?.26*k+.78*g(f-impactFrame-9,4.2):0;
 flow.reach.value=fxOn?.961*s(.055,.364,E):-.22;
 flow.edgePhase.value=1.39*t+.084*sin(t*7)+(Number.isFinite(impactFrame)?.51*s(impactFrame-45,impactFrame-8,f):0);
}
function renderSkill(i,f,active=true){
 selectClip(i);fxOn=active;
 f=Math.max(0,Math.min(clips[i].frames-1,f));
 const t=baseT+f/60+1e-9;
 sample(f);const m=pose(t);m.f=f;

 const d=f-impactFrame;
 const first=fxOn&&d>=0?exp(-d*.33):0;
 const second=fxOn&&d>=9?exp(-(d-9)*.112):0;
 const flash=first*.66+second*.99;
 U.tm.value=t;U.energy.value=fxOn?m.E:0;U.flash.value=flash;U.pole.value.copy(m.p);
 U.leftTip.value.copy(m.at(-tip));U.rightTip.value.copy(m.at(tip));U.epic.value.copy(slag);
 U.wave.value=fxOn&&cut!==4&&d>=0?d/60:-8;U.throwLight.value=.47*first+(fxOn&&d>=9?exp(-(d-9)*.045):0);
 for(let j=0;j<4;j++){
   const side=j&1?1:-1,b=j>=2?.604:.249,L=lamps[j];
   L.position.copy(m.at(side*(b+.029*sin(t*14+j)),j>=2?.034:-.037,.104+.028*sin(t*14+j)));
   L.intensity=fxOn?.001+(.021+.006*sin(t*41+j*11)*cos(t*18+j))*pow(m.E,1.27):0;
 }
 lamps[4].position.copy(slag).y=.186;lamps[4].intensity=flash*.58+U.throwLight.value*.077;
 updateCharge(m);drawFX(m);

 return {charge:m.E,attack:Math.max(m.k,flash),air:cameraPressure(t)};
}
'use strict';
const flow={timeV:U.tm,level:un(0),reach:un(0),edgePhase:un(0),boost:un(0)};
function electrify(obj){
 const mat=obj.material, name=mat.name, mode=/Inlaid palladium/.test(name)?1:/Mirror land|Honed silver/.test(name)?2:/Polished rims/.test(name)?3:0;
 if(!mode||mat.userData.charged)return;
 mat.userData.charged=true;
 mat.customProgramCacheKey=()=>'silver'+mode;
 mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,flow);
   p.vertexShader='varying vec3 forgePos;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n forgePos=position;');
   p.fragmentShader='varying vec3 forgePos;uniform float timeV,level,reach,edgePhase,boost;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>', `
    #include <emissivemap_fragment>
    vec3 uF=forgePos;
    float sideF=sign(uF.x);
    float dF=abs(uF.x);
    float codeF=floor((uF.y+.06)*360.);
    float lagF=.016*sin(codeF*128.+sideF*13.)+.013*sideF;
    float maskF=1.-smoothstep(reach-.033,reach+.021,dF+lagF);
    float leadF=exp(-pow(abs((dF+lagF-reach+.01)/.025),2.));
    float phF=fract((dF-.185)*1.72-edgePhase+sideF*.079+.04*sign(uF.y));
    float peakF=exp(-pow(abs((phF-.69)*8.3),2.));
    float streamF=exp(-pow(abs((phF-.68)*2.9),2.));
    float glintF=peakF*peakF*peakF;
    vec3 warmF=vec3(1.0,.485,.071);
    vec3 lightF=vec3(1.,.816,.516);
    #if ${mode} == 1
     float panelF=clamp(1.-(abs(uF.y)-.032)*18.,.48,1.);
     float beatF=.87+.13*sin(48.*dF-10.*timeV+uF.y*80.);
     vec3 ampF=warmF*(1.7+.84*streamF)+lightF*(.68*peakF+glintF*3.85);
     totalEmissiveRadiance+=ampF*maskF*level*panelF*beatF+lightF*(leadF*4.1+boost*1.4);
    #elif ${mode} == 2
     float polishF=.23+.77*(1.-smoothstep(.001,.011,abs(uF.z)));
     vec3 ampF=warmF*(.34+.65*streamF)+lightF*(.32*peakF+.7*glintF);
     totalEmissiveRadiance+=ampF*maskF*level*polishF+warmF*(.64*leadF+.35*boost);
    #elif ${mode} == 3
     float pivotF=1.-smoothstep(.025,.034,dF);
     totalEmissiveRadiance+=warmF*(level*(.15+.54*peakF+.46*pivotF)+leadF*.78+boost*.3)*maskF;
    #endif
   `);
 };

}
const topEdge=[[191.6,72.6],[303,71.3],[392.6,71.3],[569.4,65.6],[574.1,66.5],[579.6,70.6],[587.2,77.8],[712.5,0]];
const lowEdge=[[191.6,-65.6],[209.9,-66],[236.5,-73.5],[240.5,-91.8],[248.9,-89.8],[265,-84.8],[280.1,-81.3],[297.3,-79.3],[313.1,-78.3],[392.6,-74.8],[569.4,-66],[574.1,-67.1],[579.6,-71.5],[587.2,-79.1],[712.5,0]];
function edgeY(nodes,x){
 let n=1;while(n<nodes.length-1&&nodes[n][0]<x*1000)n++;
 let [a,b]=nodes[n-1],[c,d]=nodes[n];
 return mix(b,d,sat((1000*x-a)/(c-a)))/1e3;
}
function bladeEdge(m){
 const {t}=m, reach=flow.reach.value, lvl=flow.level.value,phase=flow.edgePhase.value;
 if(reach<.142)return;
 for(let h of [-1,1])for(let up of [-1,1]){
  const arr=up>0?topEdge:lowEdge;
  const end=Math.min(.7125,reach+.008),start=.198;
  if(end<=start)continue;
  let pt=x=>m.at(h*x,edgeY(arr,x)+.00067*up,.00138);
  const xs=[...arr.map(p=>p[0]*.001).filter(p=>p>start&&p<end),start,end];
  for(let x=start;x<end;x+=.008)xs.push(x);
  const ps=xs.sort((a,b)=>a-b).map(pt);
  filament(ps,.0016,.34*lvl,.01,1,t*18);
  for(let period=-1;period<=1;period++){
    let x=(fract(phase+.69-.079*h-.04*up)+period)/1.72+.185;
    if(x<start-.008||x>end+.14)continue;
    let a=Math.max(start,x-.134),b=Math.min(end,x+.011);
    if(a>=b)continue;
    let strip=[];
    for(let j=0;j<=36;j++)strip.push(pt(mix(b,a,j/36)));
    filament(strip,.00193,lvl*.97*s(0,.037,b-a),.99,0,t,.25);
    let f=s(start-.007,start+.025,x)*s(end+.025,end-.018,x)*lvl;
    if(f>.04){
     let q=pt(Math.min(x,end));flare(q,.047,.021,f*.88);
     flare(q,.101,.005,f*.24,1);
    }
  }
  if(reach>start&&reach<.713)flare(pt(end),.049,.029,.84,0);
 }
}
function coil(m){
 const {t,E}=m;
 if(m.E<.142)return;
 let gain=E*(.19+.46*E)*s(.142,.49,E)*s(67,35,m.f-impactFrame);
 if(m.f>impactFrame)gain*=.52;
 if(gain<.005)return;
 const growth=s(.09,.41,E),inv=1;
 for(let side of [-1,1]){
   let end=.174+.533*growth*inv;
   let length=end-.174;
   const phase=-t*5.31+.46*sin(2.71*t)+.61*side;
   let helix=(x,offset=0)=>{
    let angle=phase+x*12.5*growth+.137*sin(x*12-t*6)+offset;
    let r=(.105+.014*sin(t*4+side)+.018*sin(PI*x))*(.29+.71*s(-.052,.116,x))*s(1.026,.822,x);
    let z=r*.893*cos(angle),y=r*sin(angle);
    return m.at(side*(.174+x*length),y,z+.008);
   };
   let ps=[];
   for(let i=0;i<=160;i++){
    const u=i/160,base=helix(u);
    let seed=Math.floor(i/4)+27*side;
    let p=.0046*sin(t*25+i*2+sin(81*i))+.013*(rn(seed*13)-.5)*sin(t*19+seed);
    let q=.012*sin(t*15+seed*132)*sin(i*19.2);
    let vol=s(.01,.08,u)*s(1,.926,u);
    base.addScaledVector(cy,p*vol).addScaledVector(cx,.73*q*vol);
    ps.push(base);
   }
   filament(ps,.00296,gain,.13,0,phase,.12);
   for(let i=0;i<5;i++){
    let z=i+side*77,a=fract(t*1.71+rn(z)),dist=.13+.1*rn(3*z);if(a+dist>1)a=1-a;
    let f=gain*(.35+.4*cos(t*7.843+z)**2)*s(0,.081,a)*s(1,.88,a+dist);
    let pc=path(z,33,.012,14*t,v=>helix(a+dist*v,.23*sin(v*PI)*sin(z*23+t*4)));
    filament(pc,.00158,f,.56,0,phase,1);
   }
   for(let i=0;i<7;i++){
    let k=t*3.85+i*.78,h=rn(Math.floor(k)+side*31+i*13),u=.095+h*.79;
    let f=gain*s(0,.23,fract(k))*s(1,.48,fract(k));
    let start=helix(u),dest=m.at(side*(.172+length*u+.049*(rn(h*37)-.5)),.046*sin(h*38+t*2),.014);
    let ps=path(161*h,35,.019,t*11,v=>start.clone().lerp(dest,v));
    filament(ps,.00123,f*.75,.69,0,t*13);
    if(f>.25)flare(dest,.032,.022,f*.66);
   }
   let lead=helix(fract(.755*t+.24*side));
   flare(lead,.057,.027,gain*.75);
 }
}


// Indexed camera-facing filaments, with a separate hot core and ion sheath.
const rad=x=>x*PI/180;
function strip(cap,frag,order=10,opaqueEdge=false){
 let a=new Float32Array(cap*3),b=new Float32Array(cap*4),idx=new Uint32Array(cap*3);
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage),uv=new T.BufferAttribute(b,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('params',uv);
 for(let i=0;i<cap-2;i+=2)idx.set([i,i+1,i+2,i+2,i+1,i+3],i*3);
 geo.setIndex(new T.BufferAttribute(idx,1));
 const mat=new T.ShaderMaterial({vertexShader:'attribute vec4 params;varying vec4 par;void main(){par=params;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 par;uniform sampler2D outline;uniform float shield;uniform vec2 res;'+frag.replace(/void\s+main\s*\(\s*\)/, 'void renderStreak()')+`
 void main(){
  renderStreak();
  if(shield>.001){
    float mask=texture2D(outline,gl_FragCoord.xy/res).r;
    gl_FragColor*=1.-.994*shield*smoothstep(.009,.479,mask);
  }
 }`,uniforms:U,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,blending:T.AdditiveBlending});
 if(opaqueEdge){
    mat.blending=T.CustomBlending;
    mat.blendSrc=T.OneFactor;
    mat.blendDst=T.OneMinusSrcAlphaFactor;
 }
 mat.forceSinglePass=true;
 const mesh=add(new T.Mesh(geo,mat));mesh.renderOrder=order;mesh.frustumCulled=false;
 let n=0;
 const put=(p,v,w,z,mode)=>{let j=n*3,k=n*4;a[j]=p.x;a[j+1]=p.y;a[j+2]=p.z;b[k]=v;b[k+1]=w;b[k+2]=z;b[k+3]=mode;n++};
 let isStart=true;
 return {start(){n=0;isStart=true},close(){isStart=true},
 pair(p1,p2,v1,v2,u,f,mode=0){
    if(isStart&&n>0){
     let j=(n-1)*3;a[n*3]=a[j];a[n*3+1]=a[j+1];a[n*3+2]=a[j+2];b[n*4+2]=0;n++;
     put(p1,v1,u,0,mode);
    }
    isStart=false;put(p1,v1,u,f,mode);put(p2,v2,u,f,mode);
 },
 flush(){
  if(n>=cap)throw Error('capacity '+order+' '+n);
  geo.setDrawRange(0,Math.max(n-2,0)*3);pos.clearUpdateRanges();uv.clearUpdateRanges();pos.addUpdateRange(0,n*3);uv.addUpdateRange(0,n*4);pos.needsUpdate=uv.needsUpdate=true;mesh.visible=n>2;
 }};
}
const wires=strip(258000,`
void main(){
 float l=par.x*par.x, a=par.z;
 vec3 core=vec3(17.,14.,9.)*exp(-l*110.);
 vec3 aura=vec3(3.4,1.65,.36)*exp(-l*23.)+vec3(.64,.236,.038)*exp(-l*4.4);
 vec3 c=(core+aura)*a;
 if(par.w>.5)c*=vec3(1.,.64,.21);
 if(par.w<-.5)c=a*(vec3(24.,22.,16.)*exp(-l*139.)+vec3(4.6,2.02,.28)*exp(-l*31.)+vec3(.96,.337,.031)*exp(-l*5.9));
 gl_FragColor=vec4(c,1.);
}`,15);
const flares=strip(42000,`
void main(){
 vec2 q=par.xy;float rr=dot(q,q);float k=par.w;
 vec3 v=vec3(0.);
 if(k<.5){
  v=vec3(15.,11.,5.)*exp(-rr*180.)+vec3(3.4,1.3,.23)*exp(-rr*22.)+vec3(.45,.151,.026)*exp(-rr*5.);
  v+=vec3(1.9,1.,.23)*exp(-abs(q.y)*74.)*exp(-abs(q.x)*3.6);
 }else if(k<1.5){
  v=vec3(1.,.49,.115)*exp(-rr*3.6)+vec3(1.,.81,.39)*exp(-rr*13.);
 }else if(k<2.5){
  v=mix(vec3(1.,.56,.14),vec3(.45,.7,1.),step(2.1,k))*exp(-rr*3.5);
 }else if(k<3.5){
  v=vec3(1.,.42,.09)*pow(clamp(1.-rr,0.,1.),.4);
 }else{
  v=vec3(.69,.53,.325)*exp(-rr*4.);
 }
 gl_FragColor=vec4(v*par.z*(1.-smoothstep(.69,1.,rr)),1.);
}`,17);
const cx=vec(),cy=vec(),unitv=vec(),co=vec(),wc=vec(),cp=vec();
function flare(p,w,h,f,kind=0,direction=null){
 if(f<.0005||w<=0||h<=0)return;
 let a=cx,b=cy;
 if(direction){a=unitv.copy(direction).normalize();b=co.crossVectors(cam.getWorldDirection(cp),a).normalize()}
 let aa=p.clone().addScaledVector(a,-w),bb=p.clone().addScaledVector(a,w);
 flares.pair(wc.copy(aa).addScaledVector(b,-h),aa.addScaledVector(b,h),-1,1,-1,f,kind);
 flares.pair(wc.copy(bb).addScaledVector(b,-h),bb.addScaledVector(b,h),-1,1,1,f,kind);
 flares.close();
}
const n1=vec(),orr=vec(),pl=vec(),pr=vec();
function filament(arr,width,en,taper=0,amber=0,ripple=0,fadeIn=0){
 if(en<.001||arr.length<2)return;
 const tx=arr.length-1;
 for(let i=0;i<=tx;i++){
  const v=i/tx,A=arr[i];
  n1.subVectors(arr[Math.min(tx,i+1)],arr[Math.max(0,i-1)]);
  orr.subVectors(cam.position,A).cross(n1).normalize();
  const gain=(1-taper*v**1.44)*(1-.28*fadeIn*(1-v))*(.92+.08*sin(26*v+ripple)+.05*sin(83*v+ripple));
  let w=width*3.9*(.49+.51*gain);
  w=Math.max(.00265,w);
  let k=en*gain*Math.min(1,width*3.9/w);
  if(fadeIn>0)k*=s(0,.09,v)*s(1,.89,v);
  wires.pair(pl.copy(A).addScaledVector(orr,w),pr.copy(A).addScaledVector(orr,-w),1,-1,v,k,amber);
 }
 wires.close();
}
// Stable midpoint scales are shared by neighbouring samples. Shorter scales move faster.
function path(j,steps,amp,phase,curve,grow=1){
 const pts=[];
 for(let i=0;i<=steps;i++){
  const u=i/steps*grow,p=curve(u),a=amp*Math.min(1,s(0,.13,u)*s(1,.87,u)+.035);
  let dx=0,dy=0,dz=0;
  for(let k=0;k<6;k++){
   const x=u*(3<<k),m=Math.floor(x),z=x-m,seed=j*18.735+k*191.112+m*1.667;
   const wobble=phase*(.8+k*.38);
   const mixn=o=>mix(rn(seed+o)+.162*sin(wobble+seed*13+o),rn(seed+o+1.667)+.162*sin(wobble+seed*13+o+21.671),z)-.5;
   let h=1.95*pow(.569,k);
   dx+=h*mixn(8);dy+=h*mixn(32);dz+=h*mixn(83);
  }
  p.x+=a*dx*.75;p.y+=a*dy;p.z+=a*dz*.69;pts.push(p);
 }
 return pts;
}
function fork(p,end,j,w,en,time,detail=0){
 const len=p.distanceTo(end),tm=time*18;
 if(en<.012||len<.005)return;
 const pts=path(j,detail?30:19,len*.138,tm,v=>p.clone().lerp(end,v));
 filament(pts,w,en,.99,0,j,.05);
 if(detail){
  for(let i=0;i<2;i++){
   const ix=8+Math.floor(rn(j+14*i)*16),a=pts[ix],s=j+5*i,dir=vec(rn(s+344)-.5,rn(s+181)-.5,rn(s+192)-.5).setLength(len*(.17+.3*rn(s+6)));
   dir.addScaledVector(end.clone().sub(p),.19);
   fork(a,a.clone().add(dir),s+71,w*.61,en*.46,time,0);
  }
 }
}
function arc(pts,j,w,en,branches,time,lean=0,fade=0){
 if(en<.005)return;
 filament(pts,w,en,.18,0,j,fade);
 let length=pts[0].distanceTo(pts[pts.length-1]);length=Math.max(length,pts[0].distanceTo(pts[pts.length>>1])*1.36);
 for(let b=0;b<branches;b++){
   const h=j*13.18+b*151.017,u=rn(h+.871)*.68+.14,ix=Math.floor((pts.length-1)*u);
   const base=pts[ix],fwd=pts[Math.min(pts.length-1,ix+3)].clone().sub(pts[Math.max(0,ix-3)]).normalize();
   const spread=vec(rn(h+1)-.5,rn(h+2)-.5+lean,rn(h+3)-.5).normalize();
   let v=spread.addScaledVector(fwd,.74).setLength(length*(.082+.254*rn(h+4)));
   let end=base.clone().add(v);end.y=Math.max(.012,end.y);
   fork(base,end,h,w*(.3+.28*rn(h+5)),en*(.38+.43*rn(h+6)),time,+(b%3===0));
 }
}
function metal(m,sign,d,y=0,z=.024){return m.at(sign*d,y,z)}
function sparkBlade(m){
 const {t,k,E}=m, idle=E<.265, loading=false;
 for(let side of [-1,1]){
  let edge=side==1?1:-1;
  let growth=loading?s(4.24+side*.1,6.29,t):1;
  let action=idle?s(.03,.8,k):s(.08,.81,E);
  let nb=idle?2:3;
  for(let j=0;j<nb;j++){
   let scale=[1,.69,.51,.68][j], ydir=(j===0||j===3?edge:-edge);
   const rate=[4.67,5.27,7.36,4.23][j], clock=t*rate+side*.24+1.91*j;
   for(let l=0;l<2;l++){
    let age=fract(clock)+l,h=Math.floor(clock)-l+side*23237+j*612.25;
    const f=s(.0,.27,age)*s(1.64,.69,age);
    if(f<.015)continue;
    let strength=idle?(j===0?.18+.61*action:.49*action):[.89,.69,.64,.62][j]*(.4+.78*action);
    strength*= (idle?.68:[.69,.43,.36,.32][j])*f*(.3+.67*E)*(.77+.35*rn(h))*(idle?(.64+.36*sin(side*2+t*6)):.83+.17*sin(h+age*13));
    if(j===1)strength*=s(.18,.41,E)+.09;
    if(j===2)strength*=s(.31,.76,E);
    if(j===3)strength*=s(.48,.96,E);
    if(strength<.034)continue;
    let start=.193+.076*rn(h+1),end=.505+.2*rn(h+2),height=.051+.023*rn(h+6);
    if(idle||E<.22){start=.223+.327*rn(h+1);end=Math.min(.709,start+.076+(.081+.103*action)*rn(h+2));height=.028+.052*rn(h+5)}
    if(j===0&&!(idle||E<.22))end=.708;
    if(j===2){start=.097;end=.37+.285*rn(h+91);height=.002}
    if(j===3){start=.331+.126*rn(h+77);end=.696;height=.04}
    if(loading){end=Math.min(end,.218+growth*.525);start=Math.min(start,.149+growth*.4)}
    if(end-start<.021)continue;
    let degree=(end-start)*(.046+.041*action+.016*rn(h+21)),arcH=(j===3?.093+.068*rn(h+18):.007+.052*rn(h+85)*action);
    let pt=path(h,Math.max(22,Math.floor((end-start)*157)),degree,age*6.32,u=>{
     let x=mix(start,end,u),rad=sin(PI*u),edg=s(.72,.596,x);
     let y=ydir*(height*edg+rad*(arcH+.016*sin(u*TAU*1.2+h)));
     let z=.022+rad*(.013+.032*sin(u*6.32+age*1.85+h));
     if(j===2){y=.059*sin(u*7.6+h+.94*age)*rad;z=.021+.067*cos(u*8.52+h+age)*rad}
     return metal(m,side,x,y,z)
    },s(.0,.23,age));
    let w=(.0018+.00224*action)*scale*(.83+.24*rn(h+56));
    arc(pt,h,w,strength,j===0?4:3,t,0);
    if(j===0||j===2){
     let p=pt[pt.length-1],q=pt[0],heat=strength*(.65+.8*action);
     flare(p,.047,.023,heat*.93);flare(q,.034,.027,heat*.77);
     if(heat>.37)flare(p,.156,.006,heat*.25,1);
    }
   }
  }
  if(!idle&&E>.31){
    let z=(E-.31)*1.55;
    let p=m.at(.195*side,0,.046);
    flare(p,.123,.072,z*.093,1);
    flare(m.at(.69*side,0,.016),.13,.11,z*.106,1);
    if(loading){
      let d=.176+.532*growth,h=sin(growth*PI);
      flare(m.at(side*d,.06*edge,.053),.121,.055,h);
    }
  }
 }
}
function drawFX(m){
 cx.setFromMatrixColumn(cam.matrixWorld,0);cy.setFromMatrixColumn(cam.matrixWorld,1);
 wires.start();flares.start();sails.start();
 guardFX.clear();flywheelFX.clear();liveFX.clear();whirlFX.clear();
 // The 03/07 motion comparator omits the two single-player modules.
 if(typeof comboFX!=='undefined')comboFX.clear();
 if(typeof clearStorm==='function')clearStorm();
 if(typeof crossFX!=='undefined')crossFX.clearCross();
 if(typeof clearCyclone==='function')clearCyclone();
 U.rushMark.value.set(0,0,0);U.fault.value.set(0,0);
 lamps[4].distance=2;
 gravel.visible=false;
 for(const mesh of fragmentGroups){mesh.visible=false;mesh.count=0;}
 if(fxOn){
   moteCloud(m);sparkBlade(m);coil(m);bladeEdge(m);
   if(cut!==8){traceBlade(m);ionSparks(m)}
   if(cut===4)groundStrike(m);
   else if(Number.isFinite(impactFrame)){blast(m);groundStrike(m);stones(m);}
   signature(m);
 }
 sails.flush();
 wires.flush();flares.flush();
}


// Swept blade volumes are sampled in world space, independently at each end.
const sails=strip(8200,`
void main(){
 float u=par.x,t=par.y;float k=par.z*pow(max(0.,1.-t),1.42);
 float w=.004*sin(59.*u+4.*t)+.003*sin(112.*u+7.*t);
 float grain=.7+.2*sin(116.*u+w*115.+t*8.)+.1*sin(253.*u+w*104.+t*7.);
 float head=exp(-u*16.);

 vec3 glow=vec3(.33,.145,.041)*grain*exp(-u*3.8);
 glow+=vec3(.25,.1,.014)*grain*grain*exp(-u*7.);
 glow+=vec3(1.9,.94,.18)*exp(-u*37.)*.64;
 glow+=vec3(.37,.23,.048)*exp(-abs(u-.16)*67.);
 gl_FragColor=vec4(k*glow,1.);
}`,7);
function moteCloud(m){
 let t=m.t;
 for(let i=0;i<410;i++){
  let a=i+617,w=rn(a*73),x=4.7*(rn(a*7)-.5)+.122*sin(t*.409+a*881.35),y=2.5*fract(rn(a*879)+t*(.007+rn(a)*.023)),z=rn(a*521)*3.12-1.94;
  let p=vec(x,y,z);let size=(.0008+.0036*rn(a*28))*(1+1.68*z*z);
  let col=w<.45?2.25:2,bright=(.2+.8*pow(.5+.5*sin(t*2.29+a*1.45),2));
  let f=bright*(.04+.24*rn(a+170))*(.4+m.E*.66)/(1+.76*z*z);
  if(z>.88){size*=1.76;f*=.25}
  if(w>.964){col=3;f*=.67;size*=1.6}
  flare(p,size,size*.92,f,col);
 }
}
const gravel=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshStandardMaterial({color:0x74665b,roughness:.83,metalness:.18,flatShading:true}),144);
gravel.frustumCulled=false;add(gravel);
const debris=new T.Object3D();
function blast(m){
 let {t}=m,a=(m.f-impactFrame-9)/60;
 if(a<0||a>3.49)return;
 const echo=.226*g(a-.125,.062)+.081*g(a-.326,.084);
 let p=slag.clone();p.y+=.004;
 const intensity=exp(-a*3.91)+echo;
 const high=exp(-a*9.5)+echo*.66;
 const reach=s(-.025,.105,a);
 let view=p.clone().addScaledVector(Y,.04);
 flare(view,1.37,.053,high*1.66,1);
 flare(view,.5,.41,intensity*1.49);
 flare(view,.94,.49,intensity*.49,1);
 for(let i=0;i<13;i++){
  let key=i*111.512,angle=TAU*(i+rn(key)*.67)/13,len=.54+rn(key+77)*1.025;
  let birth=.003+rn(key+419)*.051,u=s(birth-.023,birth+.14,a);
  let end=.54+.82*rn(key+44);
  if(u<=0||a>end)continue;
  let fade=s(end,end*.24,a),ph=(1-.34*s(.08,.43,a))*(.815+.185*sin(34*a+i));
  let c=cos(angle),d=sin(angle);
  let ps=path(key,133,.134,a*13.1,r=>{
    let l=r*len;
    return p.clone().add(vec(c*l,.007+.07*sin(r*PI)*(1-s(.13,.62,a)),d*l));
  },u);
  for(let pos of ps)pos.y=.006+abs(pos.y)*(.29+.58*exp(-a*4.4));
  let last=ps[ps.length-1];
  arc(ps,key,.0052*fade+.00072,fade*ph*1.0,6,t,.15);
  flare(last,.146,.034,fade*.46,0);
  if(u<.9)flare(last,.122,.039,1);
 }
 for(let i=0;i<7;i++){
   let k=17431.87+i*322.331,life=.37+rn(k+300)*.46;
   if(a>life)continue;
   let u=s(-.025,.067+rn(k+203)*.056,a),f=s(life,.06,a)*(.6+.4*pow(sin(a*27+i),2));
   let theta=i*TAU/7+rn(k)*.22,outer=.72+rn(k+351)*.70;
   let dest=vec(p.x+cos(theta)*outer,.024,p.z+sin(theta)*outer*.78);
   let top=(.265+.484*rn(k+58))*s(life+.15,.15,a);
   let ps=path(k,132,.148,14*a,r=>{
     let q=p.clone().lerp(dest,r);
     q.y+=top*pow(sin(PI*r),.82)*(.69+.31*r);
     return q;
   },u);
   for(let pt of ps)pt.y=Math.max(.002,pt.y);
   arc(ps,k,.0034+.00178*rn(k+55),f*.79,6,t,.17);
   flare(ps[ps.length-1],.166,.068,f*1.3);
 }
 if(a<.76){
   let q=m.at(impactSide*.337,0,.022);
   for(let i=0;i<3;i++){
     let dest=p.clone().add(vec((i%2==0?-1:1)*(.63+rn(143+i)*.73),0,.08+rn(i*73+100)*.77));
     let f=s(.58+i*.048,.06,a)*(.62+.38*sin(a*24+24*i));
     let ps=path(317+i*23,144,.184,a*17,r=>{
       let b=q.clone().lerp(dest,r);b.x+=(i%2==0?-1:1)*sin(PI*r)*.28;b.y+=sin(PI*r)*.22;return b;
     },s(-.006,.085,a));
     arc(ps,11+34*i,.0041,f,8,t,0);
     flare(q,.205,.128,f);
   }
 }
 // Short radial pulse skims the floor under the forks.
 if(a<.84){
  const r=.029+2.57*a;
  for(let i=0;i<10;i++){
   let f=s(.81,.06,a)*(.61+.39*rn(i+401));
   let ps=path(i*33,46,.018,a*15,u=>{
    let w=(i+u*1.02)*TAU/10;
    return p.clone().add(vec(r*cos(w),.012+sin(23*u+19*i)*.0024,r*sin(w)));
   });
   filament(ps,.0037,1.03*f,.03,1,0);
  }
 }
 // Tendrils keep grounding on the stone while the blade is planted.
 for(let i=0;i<6;i++){
   const ph=a*5.53+i*.23,seed=91.117*i+Math.floor(ph)*38,age=fract(ph),fx=s(1.79,.39,a)*s(.02,.21,age)*s(.97,.32,age);
   if(fx<.038)continue;
   let at=m.at(impactSide*(.51+.172*rn(seed)),0,.019),b=p.clone().add(vec((rn(seed+18)-.5)*1.26,0,(rn(seed+44)-.5)*.65));
   let ps=path(seed,64,.053,a*16,r=>at.clone().lerp(b,r).addScaledVector(Y,.116*sin(r*PI)));
   arc(ps,seed,.00244,fx,4,t);flare(b,.068,.036,fx);
 }
 gravel.visible=true;let count=0;
 for(let i=0;i<565;i++){
  let j=34341.54+i*388.731,isStone=i<144,birth=.096*rn(j+377),dt=a-birth;
  if(dt<0)continue;
  let angle=rn(j+1)*TAU,v=pow(rn(j+58),.65)*(isStone?2.62:4.83)+.19,dy=pow(rn(j+90),1.38)*(isStone?3.4:4.49)+.42;
  let ttl=isStone?3.95:(.25+1.31*rn(j+12)),power=s(ttl,.22*ttl,dt);
  if(power<.001)continue;
  let dist=(isStone?1:.57)*v*(1-exp(-dt*(isStone?1.18:2.55)));
  let y=dy*dt-4.67*dt*dt,vy=dy-9.34*dt;
  for(let k=0;k<3&&y<0;k++){
    dt-=dy/4.67;dy*=.34;y=dy*dt-4.67*dt*dt;vy=dy-9.34*dt;
  }
  let size=(.0026+.019*pow(rn(j+32),2))*power;
  let pos=vec(p.x+dist*cos(angle),Math.max(y,0)+size*.58,p.z+dist*sin(angle));
  if(isStone){
    let roll=Math.min(a-birth,.1+.295*(.42+pow(rn(j+90),1.38)*3.4));
    debris.position.copy(pos);debris.rotation.set(i+roll*14,j+roll*21,roll*16);
    debris.scale.set(size*1.16,size*.64,size*(.53+rn(j+93)));debris.updateMatrix();gravel.setMatrixAt(count++,debris.matrix);
  }else if(y>0){
    let vel=vec(cos(angle)*v,vy,sin(angle)*v);
    let w=.0015+.00298*rn(j+49);
    flare(pos,w+.006*vel.length(),w,(1+8.5*rn(j+826))*power,1,vel);
  }
 }
 gravel.count=count;gravel.instanceMatrix.needsUpdate=true;
 for(let i=0;i<88;i++){
   let j=i*131.11,ang=rn(j)*TAU,l=(.35+rn(j+78)*1.06)*(1-exp(-2.47*a));
   let pos=p.clone().add(vec(cos(ang)*l,.014+(.053+.19*rn(j+82))*a,sin(ang)*l));
   let f=s(1.54+.61*rn(j+6),.06,a)*.026;
   let w=(.211+.27*rn(j+93))*(.1+1.5*a);
   flare(pos,w,w*.59,f*(.6+.4*rn(j+73)),4);
 }
}



const fragmentGroups=Array.from({length:5},(_,i)=>{
 const geo=i===4?new T.OctahedronGeometry(1,0):new T.IcosahedronGeometry(1,2);
 const attr=geo.getAttribute('position');
 for(let j=0;j<attr.count;j++){
  const a=attr.getX(j),b=attr.getY(j),c=attr.getZ(j);
  const plane=Math.max(.91,1.04*Math.abs(.97*b+.23*a),1.22*Math.abs(.78*a-.38*b+.49*c),1.59*Math.abs(-.225*a+.74*b+.626*c),1.37*Math.abs(.18*a+.48*b-.85*c));
  const k=(.91+.14*rn(i*122+a*188+b*226+c*123)+.08*sin(a*8+b*6+i*4.31))/plane;
  attr.setXYZ(j,(a+.28*b)*k,b*k*(i===4?.28:.9),c*k);
 }
 geo.computeVertexNormals();
 const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({color:[0x484c52,0x65615a,0x42454e,0x363335,0xab976e][i],roughness:i===4?.269:.75,metalness:i===4?.83:.14,flatShading:true}),112);
 if(i!==4){
  mesh.material.onBeforeCompile=sh=>{
   sh.vertexShader='varying vec3 rockP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rockP=position;');
   sh.fragmentShader=`varying vec3 rockP;
    float granular(vec3 p){
     vec3 s=fract(p*.170837);s+=dot(s,s.yzx+17.162);return fract((s.x+s.y)*s.z);
    }
    float strata(vec3 p){
     vec3 k=floor(p),h=fract(p);h=h*h*(3.-h*2.);
     return mix(mix(mix(granular(k),granular(k+vec3(1,0,0)),h.x),mix(granular(k+vec3(0,1,0)),granular(k+vec3(1,1,0)),h.x),h.y),mix(mix(granular(k+vec3(0,0,1)),granular(k+vec3(1,0,1)),h.x),mix(granular(k+vec3(0,1,1)),granular(k+vec3(1)),h.x),h.y),h.z);
    }\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 vein=rockP*vec3(4.,7.,3.);
     float nodules=strata(vein);
     float chip=strata(vein*3.1+nodules);
     float grainR=strata(rockP*31.);
     float rockValue=.18+.85*nodules*nodules+.52*chip+.5*grainR;
     float fissure=abs(fract((rockP.y+.5*rockP.x)*2.4+.239*nodules+.123*grainR)-.5);
     rockValue*=1.-.74*exp(-fissure*24.);
     diffuseColor.rgb*=pow(rockValue,2.)*.59;
    `);
  };
 }
 mesh.frustumCulled=false;add(mesh);return mesh;
});
function groundStrike(m){
 let d=(m.f-impactFrame)/60;
 if(d<-.075||d>.9)return;
 const focus=slag.clone().add(vec(0,.021,.016));
 if(d<0){
   let gain=s(-.075,0,d);
   let p=m.at(impactSide*tip);
   for(let i=0;i<3;i++){
    const q=focus.clone().add(vec(.27*(rn(i+3)-.5),0,.13*(rn(i+71)-.5)));
    filament(path(i+234,28,.023,d*18,r=>p.clone().lerp(q,r)),.00157,gain*.55,.5,0,i);
   }
   return;
 }
 const shock=exp(-d*21);
 flare(focus,.477,.146,1.72*shock);
 flare(focus,.966,.029,1.75*shock,1);
 for(let i=0;i<72;i++){
   let h=965+i*271.61,dt=d-.032*rn(h+445);
   if(dt<0)continue;
   let theta=TAU*rn(h),v=1.5+rn(h+323)*5.2;
   const vel=vec(cos(theta),rn(h+43)*.91+.038,sin(theta)*.72).multiplyScalar(v);
   const p=focus.clone().addScaledVector(vel,(1-exp(-3.47*dt))/3.47);
   p.y-=dt*dt*3.78;vel.y-=7.56*dt;
   if(p.y<.001)continue;
   let f=s(.29+rn(h+743)*.39,.02,dt);
   flare(p,.058*exp(-4*dt)+.003, .0016+.0023*rn(h+3), f*(.46+5.38*rn(h+37)),1,vel);
 }
 if(d<.15){
   let power=s(.042,.15,d);
   const pt=m.at(mix(-tip,tip,s(0,.15,d)),0,.043);
   flare(pt,.154,.071,power*.82);
   for(let i=0;i<4;i++){
    const tx=i*1.56+4*d,la=power*.4;
    const ps=path(141+i*84,42,.026,27*d,r=>{
     return focus.clone().add(vec(.17*cos(tx)*r,.044*sin(PI*r),.162*sin(tx)*r));
    });
    filament(ps,.0016,.38+la,.92,0,i);
   }
 }
}


// A separate undistorted back plate lets the air bend the stonework without
// softening either the blade's silhouette or its glowing engraving.


// Each sweep owns a blade end and its lifetime. Leave regrips empty.
let slashes=[];
function prepareSlashes(){
 const cuts=[
  [[1,143,155,157,11,1.24],[-1,144,155,157,9,.48]],
  [[1,28,46,66,9,.47],[-1,28,46,66,9,.47]],
  [],[[1,50,61,65,10,.78]],
  [[1,36,49,54,14,.63],[-1,87,103,109,15,.81],[1,167,179,182,11,1.22]],
  [[1,134,157,160,10,1.33]],
  [],[[-1,32,47,52,11,.94],[-1,91,109,114,12,1.06]], []
 ];
 if(cut===0){
   const d=rushRoute.strike-156;
   for(let row of cuts[0])for(let j=1;j<=3;j++)row[j]+=d;
 }
 slashes=cuts[cut].map(([side,from,peak,to,life,w])=>({side,from,peak,to,life,w}));
}
function pick(f){return pose(baseT+f/60)}
function traceBlade(m){
 const {f,t}=m;
 for(let index=0;index<slashes.length;index++){
  const h=slashes[index],sg=h.side;
  if(f<=h.from||f>h.to+26)continue;
  let start=Math.max(h.from,f-h.life),end=Math.min(h.to,f);
  if(end>start){
   let strength=h.w*s(h.from,h.peak-5,f)*s(h.to+h.life,h.to,f);
   const control=[];
   for(let j=0;j<=50;j++){
    let z=mix(end,start,j/50),a=pick(z),u=(f-z)/h.life;
    let tipNow=a.at(sg*tip),back=a.at(sg*.229);
    let tail=strength*s(h.from,h.from+3,z)*s(1.,.85,u);
    sails.pair(tipNow,back,0,1,u,tail);
    control.push({a,u,z,pt:tipNow});
   }
   sails.close();
   filament(control.map(z=>z.pt),.00381,strength*.74,.97,0,5,1);
   for(let j=0;j<7;j++){
    const bands=control.map(({a,u,z})=>a.at(sg*(.7-.0471*j+.0131*sin(z*.52+j)),.035*cos(u*4+j*.61),.003));
    filament(bands,.00134,strength*(.55-.06*j),.94,1,j,1);
   }
   for(let j=0;j<3;j++){
    const key=21*index+5131*j+Math.floor(t*6);
    let pts=path(key,98,.024+.014*j,t*16,r=>{
      let a=pick(mix(end,start,r));
      return a.at(sg*(tip-.062*j+.062*sin(r*PI)),.033*(j-1),.017*sin(r*TAU));
    });
    arc(pts,key,.00313-.00058*j,strength*(.94-.205*j),4,t,0,1);
   }
   let away=m.at(sg*tip,0,.021);
   if(f<=h.to)flare(away,.164,.086,.91*strength,0);
   // Faint traces on the back edge respond to the current blade direction.
   let rev=control.map(({a})=>a.at(-sg*.696));
   if(f<47)filament(rev,.00131,strength*.114,.98,1,32,1);
  }
  for(let j=0;j<10;j++){
   let seed=j*19+132*index+517;
   let a=mix(h.from+1,h.to-2,(j+.34*rn(seed))*.098),b=Math.min(f-2,h.to,a+3.63+1.1*rn(seed+13));
   let duration=17+9*rn(seed+43);
   let strength=s(2,7,f-a)*s(duration,9,f-a)*(.72+.28*cos(t*39+j))*h.w;
   if(b<=a||strength<.031)continue;
   let pts=path(seed,44,.025+.021*rn(j),t*24,u=>{
    let z=mix(a,b,u),dt=f-z,pt=pick(z).at(sg*(.678+.0046*dt+.044*sin(j*4.56+u*.72)),.05*(rn(77*j)-.5),0);
    pt.y+=dt*dt*.00026;pt.y=Math.max(.006,pt.y);return pt;
   });
   arc(pts,seed,.00228,strength*.77,3,t,.13,1);
   flare(pts[pts.length-1],.030,.017,.45*strength);
  }
 }
}
function ionSparks(m){
 let {f,t}=m;
 for(let i=Math.floor(f*2.2);i>f*2.2-69;i--){
  let b=i/2.2,dt=(f-b)/60,rand=77457.49+i*233.14;
  if(b<0||b>impactFrame+55)continue;
  const h=slashes.find(x=>b>=x.from&&b<x.to);
  if(!h&&rn(rand+12)>energy(b)*.36)continue;
  const sg=h?h.side:rn(rand+1)>.5?1:-1,dist=sg*(.302+.406*rn(rand+4)),y=.057*(rn(rand+5)>.5?1:-1);
  let p=pick(b).at(dist,y,.018);
  let vel=vec((rn(rand+6)-.5)*1.19,rn(rand+7)*1.43-.47,rn(rand+8)-.44);
  if(h)vel.addScaledVector(p.clone().sub(pick(b-.72).at(dist,y,.018)),21+24*rn(rand+9));
  const end=.17+.311*rn(rand+81),fade=s(end,.25*end,dt);
  if(fade<.02)continue;
  p.addScaledVector(vel,(1-exp(-dt*3.88))/3.88);
  p.y-=1.92*dt*dt;vel.multiplyScalar(exp(-dt*3.88));vel.y-=3.84*dt;
  if(p.y<.007)continue;
  const thick=.0016+.0026*rn(rand+26),l=(h?.0107:.0058)*vel.length();
  flare(p,Math.max(thick,l),thick,fade*(.67+4.51*rn(rand+514))*(h?1.18:.63),1,vel);
 }
}
// Ground debris lifts into the field; only the landing and the returning stroke
// propel it. During the long hold the contact point stays fixed.
function stones(m){
 let {t}=m,f=m.f-impactFrame+182;
 for(let group of fragmentGroups){group.visible=false;group.count=0}
 if(f<105||f>278)return;
 const d=Math.max(0,(f-191)/60);
 for(let i=0;i<108;i++){
  const h=5334+i*1451.341;
  const t0=109+rn(h+1)*29;
  if(f<t0)continue;
  let radius=.25+rn(h+13)*.787,angle=rn(h+4)*TAU;
  let k=s(t0,158+rn(h+177)*14,f);
  let dist=radius*(1-.175*k);
  let z=Math.min(f,191)-139;angle+=k*.35+.003*z;
  const x=cos(angle),y=sin(angle);
  let size=(.006+.022*pow(rn(h+8),1.9))*s(t0,t0+17,f)*s(275,239,f);
  if(size<.0004)continue;
  let at=vec(slag.x+x*dist,.008,slag.z+y*dist*.73);
  if(at.z<.367&&Math.abs(at.x)<.51)at.x+=(at.x>0?.46:-.46);
  let height=(.079+.563*rn(h+37)**1.31+.029*sin(t*6+h))*k;
  let lift=s(182,187,f)*(.052+.093*rn(h+328));
  height+=lift;
  const speed=1.34+rn(h+83)*1.57;
  let v=.4+rn(h+89)*1.65;
  if(d>0){
    let u=(1-exp(-2.33*d))/2.33;
    at.x+=x*u*speed;at.z+=y*u*speed;
    let drop=(v+Math.sqrt(v*v+19.62*height))/9.81;
    if(d<drop)height+=v*d-4.905*d*d;
    else{let bounce=d-drop;height=Math.max(0,bounce*(drop*9.81-v)*.37-4.905*bounce*bounce)}
  }
  at.y=size*.64+Math.max(0,height);
  let turn=(t+i)*(.86+rn(h+25))+Math.min(d,.68)*8;
  debris.position.copy(at);debris.rotation.set(h+turn,h*.786+turn*1.72,h+turn*1.83);
  debris.scale.set(size*1.4,size*.71,size*(.56+.47*rn(h+48)));debris.updateMatrix();
  let mesh=fragmentGroups[i%5];mesh.setMatrixAt(mesh.count++,debris.matrix);mesh.visible=true;
  if(i%9===0&&f>161&&f<191&&k>.7){
    let life=fract(t*4.31+i*.519),to=m.at(impactSide*tip);
    if(to.distanceTo(at)>.81)continue;
    let f0=s(.05,.19,life)*s(.86,.34,life);
    if(f0<.04)continue;
    let qs=path(h,49,.030,t*18,u=>to.clone().lerp(at,u));
    filament(qs,.00201,f0*.75,.66,0,h);flare(at,.053,.025,.54*f0);
  }
 }
 for(const g of fragmentGroups)g.instanceMatrix.needsUpdate=true;
}

// Rounded, layered wavefront with a white rim and a thin tail of ionized air.
// The two arcs follow the original cast plane in world space.
function wavefront(center,axis,normal,length,bow,reach,power,key,t,head=1){
 if(power<.005||head<.01)return;
 const attr=(u,r=0)=>{
   const z=1-u*u;
   return center.clone().addScaledVector(axis,u*length).addScaledVector(Z,-u*u*bow-reach*r*(.37+.63*z))
     .addScaledVector(normal,.009*sin(u*13+t*19)*z+.04*r*sin(5*u+t*11));
 };
 const leading=[];
 for(let j=0;j<=80;j++){
   const u=2*head*j/80-1,q=attr(u),h=pow(Math.max(0,1-u*u),.42);
   sails.pair(q,attr(u,1),0,1,j/80*.16,power*h);
   leading.push(q);
 }
 sails.close();
 filament(leading,.0052,power,.07,0,t*43,1);
 for(let i=0;i<3;i++){
   let pts=path(key+341*i+Math.floor(t*6.3),102,.022+.011*i,t*15,u=>{
     let v=u*2*head-1;
     return attr(v,i*.154).addScaledVector(normal,.027*sin(u*12+t*18+i*.6)*i);
   });
   arc(pts,key+i,.0032-.00059*i,power*(.94-i*.19),4,t,0,1);
 }
 const p=attr(head-1);
 flare(p,.19,.048,power*.66,0,axis);
}
function hotSparks(p,dt,key,v,n=54,scale=1){
 if(dt<0||dt>.59)return;
 for(let i=0;i<n;i++){
   let k=i*71.67+key,d=dt-.04*rn(k+3),life=.167+.356*rn(k+14);
   if(d<0||d>=life)continue;
   let vel=vec(rn(k+1)-.5,rn(k+7)-.32,rn(k+85)-.5).normalize().multiplyScalar(.54+rn(k+9)*2.23).addScaledVector(v,.69+rn(k+10)*1.13);
   let at=p.clone().addScaledVector(vel,(1-exp(-d*3.03))*.33);at.y-=2.43*d*d;
   if(at.y<.004)continue;
   vel.multiplyScalar(exp(-d*3.03));vel.y-=4.86*d;
   let w=.00163+.00355*rn(k+112);
   flare(at,w+.013*vel.length(),w,scale*(1.24+rn(k+18)*7.25)*s(life,life*.23,d),1,vel);
 }
}
function spinVolume(m,from,to,gain,span){
 const {t,f}=m,h=gate(f,from,from+12,to-8,to)*gain;
 if(h<.001)return;
 for(const sign of [-1,1]){
   const at=(u,x=tip,y=0)=>pick(Math.max(from,f-span*u)).at(sign*x,y,.004);
   const pts=[];
   for(let j=0;j<=56;j++){
     const u=j/56,p=at(u);
     sails.pair(p,at(u,.203),0,1,u,h);
     pts.push(p);
   }
   sails.close();filament(pts,.00379,h,.97,0,t,1);
   for(let j=1;j<=6;j++){
     let path0=[];
     for(let l=0;l<=46;l++)path0.push(at(l/46,.695-j*.056-.009*cos(t*35+j+l*.14),.032*sin(l*.14+j*8)));
     filament(path0,.00125,h*(.57-j*.055),.98,j%2,t,1);
   }
   for(let j=0;j<3;j++){
     const key=313*sign+34*j+Math.floor(t*6);
     const seq=path(key,83,.023+.01*j,t*19,x=>at(x,.713-.071*j+.033*sin(6*x),.032*cos(x*5+t)));
     arc(seq,key,.00292-.00032*j,h*(.91-.18*j),3,t,0,1);
   }
 }
}
function barrage(m){
 buildEdges();
 const {f,t}=m,skill=clips[cut];
 spinVolume(m,545,612,.72,9);
 for(const [i,fr] of skill.casts.entries()){
   const age=f-fr;
   if(age< -24||age>57)continue;
   const palm=track[Math.round(f*2)].l;
   const heat=gate(age,-24,-6,-1,8),key=34+i*127;
   // Amber reflection near the steering hand. The six gem surfaces stay unlit.
   if(heat>.004){
     const q=palm.clone().addScaledVector(Z,.082);
     flare(q,.073,.052,.68*heat);
     let target=m.p.clone().addScaledVector(Y,-.04);
     for(let j=0;j<2;j++){
       const pts=path(18*j+key,89,.021,t*21,u=>q.clone().lerp(target,u).addScaledVector(X,(.21+j*.096)*sin(u*PI)),s(-24,-13,age));
       filament(pts,.00158,heat*.45,.54,1,t,1);
     }
   }
   if(age<0)continue;
   if(age<FLY_FRAMES)shootCrescent(m,i,age);
   if(age<53)groundTrail(i,age);
 }
 const p=pick(624).p;
 flare(p,.126,.095,g(f-624,3)*.84);
}
function signature(m){
 switch(cut){
  case 0:liveFX.rush(m);break;
  case 1:barrage(m);break;
  case 2:whirlFX.draw(m);break;
  case 3:flywheelFX.draw(m);break;
  case 4:comboFX.draw(m);break;
  case 5:spinVolume(m,81,124,.74,15);liveFX.meteor(m);break;
  case 6:guardFX.draw(m);break;
  case 7:crossFX.drawCross(m);break;
  case 8:tornado(m);break;
 }
}

'use strict';
// 07. The same shield is used for both entries, the hold loop and the break.
// All displacements and fracture ages are evaluated from the source frame.
const guardFX=(()=>{
 const R=.752, step=TAU/12;
 // Source frames and relative loads match the four recoil curves in brace.cjs.
 const hits=[
   {frame:63, load:.45, x:-.49,y: .174},
   {frame:101,load:.83, x: .46,y: .323},
   {frame:161,load:1,   x:-.41,y:-.293},
   {frame:194,load:.57, x: .54,y:-.103}
 ];
 const panel=strip(12000,noise+`
 void main(){
   float r=par.y,u=par.x;
   float edge=min(u,1.-u);
   float glint=.48+.52*cos(22.*u+7.*r-5.*tm);
   float ribs=bell((r-.835)*83.)+.46*bell((r-.863)*140.);
   float sweep=n(vec2(u*2.5-1.8*tm,24.*r+tm));
   float body=(.008+.036*r*r+.051*smoothstep(.835,.91,r))*(.63+.52*sweep);
   float trim=.19*ribs+.23*bell(edge*33.)+.77*bell((r-.988)*68.);
   vec3 c=vec3(1.,.43,.069)*body+vec3(1.2,.775,.293)*trim*(.61+.39*glint);
   c*=smoothstep(.075,.45,r)*smoothstep(.0,.016,edge);
   if(par.w>.5){
     // Thin amber glass with bright fracture edges, tumbling independently.
     c=vec3(.39,.146,.03)+vec3(1.9,1.37,.67)*(.23*glint+bell(edge*9.)+bell(r*18.));
   }
   gl_FragColor=vec4(c*par.z,1.);
 }`,11);
 function clear(){panel.start();panel.flush()}
 function polar(a,r){return [cos(a)*r,sin(a)*r]}

 // Ripple fronts stop at the rim. Split the line whenever it passes outside
 // so a long chord never crosses the character on its way back into view.
 function ripple(hit,point,power){
   const {x,y,age,load}=hit;
   for(const delay of [0,3.15]){
     const dt=age-delay;
     if(dt<0||dt>22)continue;
     const radius=.021+dt*.061,light=load*power*s(22,7,dt)*(delay?.37:1.06);
     let arcLine=[];
     for(let j=0;j<=104;j++){
       const a=j*TAU/104,b=radius+.004*sin(a*9+age*.35);
       const q=x+cos(a)*b,r=y+sin(a)*b;
       if(q*q+r*r<.719*.719)arcLine.push(point(q,r,.004));
       else if(arcLine.length){filament(arcLine,.0035,light,.13,delay?1:0,age);arcLine=[]}
     }
     filament(arcLine,.0035,light,.13,delay?1:0,age);
   }
 }
 // Fractures grow out of the impact and persist across subsequent strikes.
 // Clip them to the shield and retain their random shape while scrubbing.
 function fractures(hit,point,power,breaking){
   const {x,y,age,load,frame}=hit;
   const growth=s(0,5,age),light=load*power*(.218+.74*exp(-age*.14)+breaking*.56);
   if(growth<.001||light<.004)return;
   for(let i=0;i<5;i++){
     const key=frame*13+67*i,a=i*TAU/5+rn(key)*.73;
     const length=(.19+.23*rn(key+1))*load*growth;
     const line=[];
     for(let j=0;j<=8;j++){
       const d=j*length/8,w=(rn(key+j*4)-.5)*length*.19*s(0,2,j);
       const q=x+cos(a)*d-sin(a)*w,r=y+sin(a)*d+cos(a)*w;
       if(q*q+r*r>.72*.72)break;
       line.push(point(q,r,.003));
     }
     filament(line,.00186,light,.82,i%2,frame,0);
     if(line.length>5){
       const b=line[4],a2=a+(i%2?.71:-.51);
       const end=b.clone().add(vec(.31*length*cos(a2),.31*length*sin(a2),.003));
       fork(b,end,key,.00126,light*.8,0);
     }
   }
 }
 function shatter(origin,age,t,phase){
   if(age<0||age>47)return;
   const hot=exp(-age*.32);
   const focus=origin.clone().add(vec(.329,.267,.128));
   flare(focus,.39,.246,hot*1.43);
   flare(focus,.74,.019,hot*.86,1);
   hotSparks(focus,age/60,551,Z,93,1);
   lamps[4].position.copy(focus);lamps[4].intensity=.21*hot;
   for(let j=0;j<12;j++){
     const a=phase+(j+.5)*step;
     const rim=origin.clone().add(vec(.713*cos(a),.713*sin(a),.087));
     const live=s(11,1,age);
     if(live>.01){
       const line=path(499+j,57,.041,t*17,u=>focus.clone().lerp(rim,u),s(-.5,3.5,age));
       arc(line,j*71,.0042,live*.84,3,t,0,1);
     }
     for(let k=0;k<5;k++){
       const seed=127*j+59*k+317;
       const d=(age-1.6*rn(seed))/60;
       if(d<=0)continue;
       const gain=s(.38+.38*rn(seed+1),.091,d)*s(0,.037,d);
       if(gain<.002)continue;
       const start=k===0?.694:.29+.34*rn(seed+2);
       const th=a+(rn(seed+3)-.5)*step;
       const radial=vec(cos(th),sin(th),0),axis=vec(-sin(th),cos(th),0);
       const speed=1.62+2.35*rn(seed+4);
       const velocity=radial.clone().multiplyScalar(speed).add(vec(0,.62+rn(seed+5),.26+1.59*rn(seed+6)));
       const p=origin.clone().addScaledVector(radial,start).addScaledVector(velocity,(1-exp(-1.77*d))/1.77);
       p.z+=.096;p.y-=4.905*d*d;
       const sz=(k===0?.123:.033+.061*rn(seed+7))*(.53+.47*gain);
       if(p.y<sz)continue;
       const roll=new Q().setFromAxisAngle(vec(.27+rn(seed+8),rn(seed+9)-.5,rn(seed+10)-.5).normalize(),d*(6+14*rn(seed+11)));
       radial.applyQuaternion(roll);axis.applyQuaternion(roll);
       const left=p.clone().addScaledVector(axis,-sz).addScaledVector(radial,sz*rn(seed+14)*.37);
       const right=p.clone().addScaledVector(axis,sz*(.4+.67*rn(seed+15)));
       const lead=p.clone().addScaledVector(radial,-sz*(.69+1.18*rn(seed+16))).addScaledVector(axis,-sz*rn(seed+12));
       const tail=k%3===1?lead:p.clone().addScaledVector(radial,-sz*(.36+.32*rn(seed+17))).addScaledVector(axis,sz*(.26+.48*rn(seed+18)));
       const light=gain*(.38+.63*rn(seed+13));
       panel.pair(left,right,0,1,0,light,1);panel.pair(lead,tail,0,1,1,light,1);panel.close();
       filament(tail===lead?[left,right,lead,left]:[left,right,tail,lead,left],.00182,light,.29,k%2,t);
       if(k<2&&d<.27){
         const trail=p.clone().addScaledVector(velocity,-.06);
         fork(p,trail,seed,.0023,light*s(.27,.04,d),t,1);
       }
     }
   }
 }
 function draw(m){
   const broken=clips[cut].clip==='Brace_Spin_Collapse';
   // The collapse adapter starts its braking motion at V2 frame 222.
   // Keep the shield geometry from the real handoff at main guard F122.
   const age=broken?m.f-222:-1;
   const f=broken?122:m.f,t=baseT+f/60;
   spinVolume(m,22,242,broken?.31*s(15,0,age):.31,5.2);
   const strength=gate(f,24,42,222,240)*(broken?s(6,.24,age):1);
   if((strength<.001&&!broken)||age>47)return;
   const origin=(broken?pick(222).p:m.p).clone();
   const phase=step*3*(f-42)/180;
   if(broken)shatter(origin,age,m.t,phase);
   if(strength<.001){panel.flush();return}
   const dents=hits.filter(h=>f>=h.frame).map(h=>({...h,age:f-h.frame}));
   const impact=dents.at(-1);
   const live=impact&&impact.age<24;
   const wave=live?.027+.061*impact.age:0;
   const force=live?impact.load*(g(impact.age-4,3.65)-.19*g(impact.age-11,3.1)):0;
   const point=(x,y,extra=0)=>{
     let z=.077+.092*(1-(x*x+y*y)/(R*R));
     if(live){
       const dist=Math.hypot(x-impact.x,y-impact.y);
       z-=.127*force*g(dist,.197);
       z+=.027*impact.load*s(22,4,impact.age)*g(dist-wave,.068);
     }
     return origin.clone().add(vec(x,y,z+extra));
   };
   for(let i=0;i<12;i++){
     const a=phase+step*(i+.5);
     const around=(r,u)=>{
       const angle=(u-.5)*(step-.023);
       const [x,y]=polar(a+angle,r*R*cos(step*.5)/cos(angle));
       return point(x,y);
     };
     let previous=null;
     const lip=around(1,.5);
     const gap=live?Math.hypot(lip.x-origin.x-impact.x,lip.y-origin.y-impact.y):0;
     const pulse=live?impact.load*g(gap-wave,.143)*s(22,4,impact.age):0;
     const glow=strength*(.76+1.64*pulse);
     for(let j=0;j<=16;j++){
       const u=j/16,current=[];
       for(let n=0;n<=18;n++){
         const r=n/18,p=around(r,u);
         current.push(p);
         if(previous){
           const echo=live?g(Math.hypot(p.x-origin.x-impact.x,p.y-origin.y-impact.y)-wave,.109)*impact.load*s(22,4,impact.age):0;
           panel.pair(previous[n],p,u-1/16,u,r,strength*(.87+1.31*echo));
         }
       }
       if(previous)panel.close();
       if(j===0||j===16)filament(current.slice(14),.0027,glow*.72,.22,1,t);
       previous=current;
     }
     const rim=[],inset=[];
     for(let j=0;j<=24;j++){
       rim.push(around(1,j/24));inset.push(around(.833,j/24));
     }
     filament(rim,.0045,glow,.08,0,t);
     filament(inset,.0019,glow*.65,.13,1,t);
     flare(rim[1],.052,.048,glow*.76);
     if(pulse>.04||cos(i*step*3-t*3.7)>.72){
       const current=path(53*i+Math.floor(t*6),42,.016,t*19,u=>around(.934,u));
       arc(current,72*i,.00235,glow*(.51+pulse),2,t,0,1);
     }
   }
   for(const h of dents)fractures(h,point,strength*s(222,209,f),broken?1:0);
   if(live){
     const h=impact,p=point(h.x,h.y,.018);
     const gain=exp(-h.age*.214)*h.load*strength;
     flare(p,.241,.193,gain*2.5);flare(p,.381,.020,gain,1);
     ripple(h,point,strength);
     if(!broken){
       lamps[4].position.copy(p);lamps[4].intensity=.147*gain;
     }
   }
   if(impact&&impact.age<=32){
     const at=impact.frame+(broken?100:0);
     const p=pick(at).p.clone().add(vec(impact.x,impact.y,.113));
     hotSparks(p,(impact.age+Math.max(0,age))/60,impact.frame,Z,61,impact.load*strength);
   }
   panel.flush();
 }
 return {draw,clear};
})();

// 04 回旋飞刃. All points are sampled from the sword's source-frame motion.
// The two blade ends sweep their own sectors. The hub stays open.
const flywheelFX=(()=>{
 const ribbon=strip(1536,noise+`
 void main(){
   float r=par.x,u=par.y,gain=par.z;
   float grain=n(vec2(42.*r,14.*u+tm*8.));
   float line=bell(57.*(r-.27-.038*(grain-.5)));
   float bevel=exp(-r*6.4)+.19*bell(10.*(r-.57));
   vec3 gold=vec3(1.57,.538,.057)*(.48+.76*grain);
   vec3 white=vec3(5.5,4.77,3.01)*bell(r*16.);
   vec3 color=white+gold*(bevel+.62*line);
   if(par.w>.5)color=vec3(.78,.61,.39)*(.42+.71*grain)*exp(-r*3.2);
   gl_FragColor=vec4(color*gain*(1.-smoothstep(.54,1.,r)),1.);
 }`,12);
 function clear(){ribbon.start();ribbon.flush()}

 // The blade rolls about its shaft at the far turn. Derive the spin plane
 // from the sweep of the tips, independently of this axial roll.
 function plane(m){
   const x=X.clone().applyQuaternion(m.q);
   const d=X.clone().applyQuaternion(pick(m.f+.55).q)
           .sub(X.clone().applyQuaternion(pick(m.f-.55).q));
   const n=vec().crossVectors(x,d);
   const speed=n.length()/1.1;
   if(speed<.01)n.copy(Y);
   n.normalize();
   const y=vec().crossVectors(n,x).normalize();
   const at=(a,r,h=0)=>m.p.clone()
     .addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a)).addScaledVector(n,h);
   return {x,y,n,speed,at};
 }

 function wheel(m,profile,light,home){
   const {t,f}=m,{at,speed}=profile;
   const open=s(.023,.286,speed);
   const sweep=PI*(.12+.88*open);
   for(let k=0;k<2;k++){
     const angle=PI*k;
     const point=(u,offset=0,h=0)=>{
       const a=angle-u*sweep;
       const width=sin(PI*u)*open;
       const r=tip+(.086+.034*home)*width+.017*width*sin(13*u);
       return at(a,r-offset,h);
     };
     const rim=[],groove=[];
     for(let j=0;j<=88;j++){
       const u=j/88,bulge=sin(PI*u);
       const p=point(u);
       const intensity=light*(.31+.69*(1-u))*(.56+.44*bulge);
       ribbon.pair(p,point(u,.031+.174*bulge,.014*bulge),0,1,u,intensity);
       rim.push(p);groove.push(point(u,.019+.066*bulge,-.014*bulge));
     }
     ribbon.close();
     filament(rim,.0055,light*.82,.63,0,t*13,1);
     filament(groove,.0025,light*.53,.81,1,t*19,1);
     // Lightning jumps tangentially between the two cutting edges.
     for(let j=0;j<3;j++){
       const key=k*131+j*73+Math.floor(f/5)*17;
       const u0=j*.317;
       const pts=path(key,59,.027+.013*home,t*29,u=>{
         const mid=sin(PI*u);
         return point(u0+u*.346,-(.044+.024*home)*mid,.036*sin(TAU*u+key)*mid);
       });
       arc(pts,key,.0038,light*(.69-.13*j),3,t,0,1);
     }
     flare(point(0),.135,.048,light*.83,0,profile.y);
   }
 }

 // A double helix follows the curved passage in world space.
 // Take the lateral from the velocity at each past frame, not the current blade.
 function wake(m,light,home){
   const {t,f}=m;
   const span=Math.min(f-64,16+4*home);
   if(span<=.5)return;
   const samples=[];
   for(let j=0;j<=60;j++){
     const u=j/60,z=f-span*u,p=pick(z).p;
     const d=pick(z+.35).p.sub(pick(z-.35).p).normalize();
     const side=vec().crossVectors(Y,d).normalize();
     const up=vec().crossVectors(d,side);
     samples.push({u,z,p,side,up});
   }
   for(const sign of [-1,1]){
     const edge=[],spiral=[];
     for(const {u,z,p,side,up} of samples){
       const taper=1-u;
       const angle=.186*(z-64)-u*4.7+(sign<0?PI:0);
       const radius=sign*(.168+.481*taper);
       const q=p.clone().addScaledVector(side,radius)
         .addScaledVector(up,.057*sin(9*u+sign*2.5)*taper);
       const inner=q.clone().addScaledVector(side,-sign*(.04+.1*taper))
          .addScaledVector(up,.026*sign);
       ribbon.pair(q,inner,0,1,u,.86*light*taper*taper,1);
       edge.push(q);
       const swirl=.112+.136*taper;
       spiral.push(p.clone().addScaledVector(side,swirl*cos(angle)).addScaledVector(up,swirl*sin(angle)));
     }
     ribbon.close();
     filament(edge,.0033,light*.48,1,1,t*4,1);
     filament(spiral,.0032,light*.54,1,0,sign*t*5,1);
     for(let i=0;i<spiral.length;i++){
       const u=samples[i].u;
       ribbon.pair(spiral[i],spiral[i].clone().lerp(samples[i].p,.52),0,1,u,
         .83*light*s(0,.26,u)*s(1,.45,u),1);
     }
     ribbon.close();
     for(let k=0;k<19;k++){
       const h=sign*911+k*132.48;
       const u=fract(.069*f+rn(h)),i=Math.floor(u*59);
       const d=spiral[i+1].clone().sub(spiral[i]);
       const q=spiral[i].clone().lerp(spiral[i+1],u*59-i);
       q.y+=u*.124*(rn(h+1)-.5);
       flare(q,.014+.046*rn(h+3),.0026,light*(1-u)*1.77,1,d);
     }
   }
 }

 // Pressure sheet at release, normal to travel. The second, larger discharge
 // expands in the measured spin plane, entrained by the returning vortex.
 function impulse(m,frame,turn){
   const dt=m.f-frame;
   if(dt<0||dt>(turn?21:14))return;
   const src=pick(frame),profile=plane(src);
   const dir=pick(frame+3).p.sub(src.p).normalize();
   const x=turn?profile.x:vec().crossVectors(Y,dir).normalize();
   const y=turn?profile.y:vec().crossVectors(dir,x);
   const axis=turn?profile.n:dir;
   const time=dt/(turn?21:14);
   const fade=s(1,.035,time)*(turn?.94:.63);
   const radius=turn?.603+.563*(1-exp(-dt*.15)):.088+.577*(1-exp(-dt*.159));
   const center=turn?src.p.clone().lerp(m.p,.66):src.p;
   const point=(a,inset=0)=>center.clone()
     .addScaledVector(x,(radius-inset)*cos(a)).addScaledVector(y,(radius-inset)*sin(a))
     .addScaledVector(axis,.015*sin(5*a+dt*.3)-inset*.45);
   const front=[];
   for(let j=0;j<=132;j++){
     const u=j/132,a=TAU*u,p=point(a);
     ribbon.pair(p,point(a,.068+.094*time),0,1,u,.62*fade,turn?0:1);
     front.push(p);
   }
   ribbon.close();
   filament(front,turn?.0048:.0032,.68*fade,.03,turn?0:1,m.t*9);
   if(turn)for(let k=0;k<5;k++){
     const seed=481*k+Math.floor(dt*.21),a=k*TAU/5;
     const edge=path(seed,55,.056,m.t*23,u=>point(a+1.16*u,-.034*sin(PI*u)));
     arc(edge,seed,.0036,.68*fade,3,m.t,0,1);
   }
   if(!turn)flare(src.p,.217,.114,.82*exp(-dt*.47),0,x);
 }

 // Each cutting pass leaves a brief, flattened arc at its own location.
 function cutWake(m,at,power){
   const age=m.f-at;
   if(age< -3||age>15)return;
   const src=pick(at),normal=plane(src).n;
   const forward=pick(at+1).p.sub(pick(at-1).p).normalize();
   const side=vec().crossVectors(normal,forward).normalize();
   const gain=power*gate(age,-3,.5,2,15);
   const dist=.85+.019*age,extent=.91+.018*age;
   const line=[];
   for(let j=0;j<=80;j++){
     const u=j/80,v=u*2-1,w=1-v*v;
     const p=src.p.clone().addScaledVector(side,v*extent).addScaledVector(forward,dist-.40*v*v);
     ribbon.pair(p,p.clone().addScaledVector(forward,-.154*w),0,1,u,gain*w);
     line.push(p);
   }
   ribbon.close();
   filament(line,.0045,.84*gain,.07,0,age,1);
   for(const sign of [-1,1]){
     const p=src.p.clone().addScaledVector(side,.72*sign).addScaledVector(forward,.597);
     hotSparks(p,age/60,at+sign*41,side.clone().multiplyScalar(sign*.76),19,power*.81);
   }
 }
 function draw(m){
   const {f}=m;
   if(f<61||f>210)return;
   const home=s(106,121,f);
   const pass=gate(f,64,76,147,160);
   const power=pass*(.88+.23*home+.29*g(f-86,5)+.32*g(f-140,5)+.31*g(f-108,5));
   if(power>.001){
     const profile=plane(m);
     wheel(m,profile,power,home);
     wake(m,power,home);
     const lamp=lamps[4];
     lamp.position.copy(m.p).addScaledVector(Y,-.12);
     lamp.intensity=.105*power;
   }
   impulse(m,64,false);impulse(m,106,true);
   cutWake(m,86,.81);cutWake(m,140,1.05);
   for(const at of [64,174]){
     const p=pick(at).p;
     if(at===174)flare(p,.121,.068,.71*g(f-at,3.6));
     hotSparks(p,(f-at)/60,at,Y,28,.59);
   }
   ribbon.flush();
 }
 return {draw,clear};
})();

'use strict';
// Local-space lightning follows the sampled blade. Rings, scars and impact
// cones stay in world space from the instant the corresponding event occurs.
const liveFX=(()=>{
 const band=strip(24000,noise+`
 void main(){
   float d=par.x,u=par.y;
   float grain=n(vec2(21.*u+tm,19.*d-4.*tm));
   vec3 edge=vec3(2.31,1.86,1.09)*bell(10.*(d-.073));
   vec3 veil=vec3(.86,.353,.056)*exp(-3.73*d)*(.39+.72*grain);
   vec3 hue=par.w<.5?edge+veil:vec3(.376,.299,.206)*(.43+.82*grain)*bell(1.65*d);
   gl_FragColor=vec4(hue*par.z*(1.-smoothstep(.72,1.,d)),1.);
 }`,12);
 function clear(){band.start();band.flush()}
 function ring(center,forward,rad,force,thick,seed,t,dust=false){
   if(force<.003||rad<.01)return;
   const side=vec().crossVectors(abs(forward.y)>.94?Z:Y,forward).normalize();
   const lift=vec().crossVectors(forward,side).normalize();
   for(let j=0;j<6;j++){
     const theta=(j+.01)*TAU/6+seed,arc=TAU/6-(dust?.08:.012);
     const pts=[];
     for(let n=0;n<=25;n++){
       let v=n/25,a=theta+v*arc;
       const dir=side.clone().multiplyScalar(cos(a)).addScaledVector(lift,sin(a));
       const p=center.clone().addScaledVector(dir,rad*(1+.013*sin(12*a+seed)+.007*sin(17*a-t*14)));
       const fade=sin(PI*v)**.46*s(-.06,.065,p.y);
       p.y=Math.max(.007,p.y);
       const q=p.clone().addScaledVector(dir,-thick*(.77+.23*sin(16*a+seed)));
       q.y=Math.max(.007,q.y);
       band.pair(p,q,0,1,v,force*fade,dust?1:0);pts.push(p);
     }
     band.close();
     if(!dust)filament(pts,.0031,force*.74,.43,1,t*14,1);
   }
 }
 function flashAt(p,intensity,radius){
   lamps[4].position.copy(p);lamps[4].position.y=Math.max(.12,p.y);
   lamps[4].intensity=Math.max(lamps[4].intensity,intensity);lamps[4].distance=radius;
 }
 function rush(m){
   const {t,f}=m,{hit,air,strike}=rushRoute;
   const gather=gate(f,50,88,107,116),power=gate(f,106,118,strike-5,strike+9);
   // Charge flows from the guard out to both edges before the first step.
   for(const sign of [-1,1]){
     if(gather>.005){
       for(let j=0;j<4;j++){
         const q=fract((f-50)*.056+j*.25);
         const p=m.at(sign*(.167+.53*q),.026*sin(8*q+j),.028);
         flare(p,.075,.035,gather*sin(PI*q)*.89,0,X.clone().applyQuaternion(m.q));
       }
       const from=m.at(.221*sign),end=m.at(tip*sign);
       arc(path(35*sign+Math.floor(f/6),63,.043,t*19,u=>from.clone().lerp(end,u)),32*sign,.0034,gather*.79,3,t);
       flare(end,.154,.089,gather*(.37+.69*g(f-104,4)));
     }
     if(power>.004){
       const tail=Math.min(26,Math.max(0,f-105));
       const tipTrace=[];
       for(let j=0;j<=55;j++){
         const u=j/55,h=pick(f-u*tail),p=h.at(sign*tip);
         tipTrace.push(p);
         band.pair(p,h.at(sign*(tip-.097-.036*u),.016*sin(11*u+t*7)),0,1,u,power*1.12*(1-u)**1.55);
       }
       band.close();filament(tipTrace,.0043,power*.86,.98,0,t*12);
       for(let j=0;j<3;j++){
         const span=tail*(.94-.21*j);
         const trail=path(39*j+sign*81+Math.floor(f/6),86,.044+.013*j,t*18,
           u=>pick(f-u*span).at(sign*(tip-.045*j),.072*sin(u*4.6+2*j)*u));
         arc(trail,54*j+sign*21,.0037-j*.0007,power*(.71-.19*j),4,t,0,1);
       }
     }
   }
   const step=f-110;
   if(step>=0&&step<23){
     const center=track[220].body.clone().add(vec(0,.171,-.069)),k=s(23,4,step);
     const radius=.164+.82*(1-exp(-step*.142));
     ring(center,Z,radius,k*.94,.094,144,t);
     ring(center,Z,radius+.024,k*.61,.209,144,t,true);
     flare(center,.74,.071,.77*exp(-step*.23),1);
   }
   // The scuff grows behind the feet. No ground scar under an airborne pass.
   if(f>109&&f<219){
     for(let i=0;i<92;i++){
       const key=41*i+55,side=i%2?1:-1;
       const at=110+rn(key)*((air?116:153)-110),dt=(f-at)/60;
       if(dt<0||dt>.61)continue;
       const p=track[Math.round(at*2)].body.clone();
       p.x+=side*(.108+rn(key+14)*.096+dt*(.22+rn(key+31)));
       p.z-=.077+dt*(.66+rn(key+9));p.y=.022+.185*dt;
       flare(p,.101+.213*dt,.054+.172*dt,.082*s(.61,0,dt),4);
       p.y+=Math.max(0,dt*(1.15+1.22*rn(key+6)-4.91*dt));
       flare(p,.042,.002,.67*s(.42,.04,dt),1,Z);
     }
     U.rushMark.value.set(air?0:1,track[Math.round(Math.min(154,f)*2)].body.z,s(214,152,f)*s(109,120,f));
   }
   const age=f-strike;
   if(age>=0&&age<37){
     const p=pick(strike).at(tip);
     if(hit){
       const t0=age/60,k=exp(-age*.232),fall=s(19,3,age);
       flashAt(p,.94*k,2.1);
       flare(p,.334,.22,1.62*k);flare(p,.74,.034,1.27*k,1);
       hotSparks(p,t0,202,Z,87);
       const radius=.046+.046*age,dist=.111*age;
       const center=p.clone().addScaledVector(Z,dist);
       ring(center,Z,radius,.787*fall,.093,11,t);
       for(let i=0;i<11;i++){
         const a=TAU*i/11,reach=.7+.43*rn(i*127+43);
         const ray=path(i*8,50,.047,t*17,u=>{
           const r=radius*u*reach,q=p.clone().add(vec(r*cos(a),r*sin(a),dist*reach*u));
           q.y=Math.max(q.y,.011);return q;
         });
         for(let q of ray)q.y=Math.max(q.y,.007);
         filament(ray,.0034,.813*fall,.81,i%2,i,1);
       }
     }else{
       const fall=s(22,0,age);
       for(let j=0;j<5;j++){
         const root=pick(strike).at((j-2)*.32);
         const trail=path(31*j,38,.008,t*6,u=>root.clone().add(vec(.06*sin(u*3+j),.068*sin(5*u+j),.069*age-.54*u)));
         filament(trail,.0024,.202*fall,.98,1,j,1);
       }
     }
   }
   band.flush();
 }


 function skyStrike(end,key,strength,width,t,advance=1){
   if(strength<.009)return;
   const start=end.clone().add(vec(.42+.46*rn(key),3.93,-.47));
   const pts=path(key,193,.193,t*14,v=>{
     const q=start.clone().lerp(end,v);
     q.x+=.242*sin(13*v+key)*sin(PI*v);
     return q;
   },advance);
   if(advance>=1)pts[pts.length-1].copy(end);
   arc(pts,key,width,strength,12,t,-.06);
   filament(pts,width*3,.102*strength,.17,1,t);
   for(let j=0;j<3;j++){
     const at=pts[127+19*j],side=j===1?-1:1;
     const dest=at.clone().add(vec(side*(.34+.49*rn(key+j)),-.332,.35*(rn(key+83*j)-.5)));
     fork(at,dest,key+17.2*j,.005,.72*strength,t,1);
   }
   flare(pts.at(-1),.345,.223,.77*strength);
 }
 function meteor(m){
   const {t,f}=m;
   const takeoff=f-54;
   if(takeoff>=0&&takeoff<29){
     const center=track[108].body.clone().setY(.014);
     const speed=1-exp(-takeoff*.102),rad=.16+.98*speed;
     ring(center,Y,rad,s(29,1,takeoff)*.96,.104,805,t);
     for(let i=0;i<20;i++){
       const v=i*TAU/20;
       const p=center.clone().add(vec(cos(v)*rad,.047*speed,sin(v)*rad));
       flare(p,.196,.096,.205*s(26,0,takeoff),4);
     }
   }
   // Hold the upper end while the weapon turns. Once it levels out the
   // attached streamers cut off and both ends feed the descending tip.
   const gather=gate(f,73,94,112,134);
   if(gather>.005){
     for(let j=0;j<7;j++){
       const life=fract(t*(1.28+.39*rn(j))+j*.385);
       const sign=j%2===0?1:-1,theta=j*2.41-t*4.1;
       const from=m.p.clone().add(vec(cos(theta)*1.38,.46+.79*rn(j+8),sin(theta)*1.16));
       const end=m.at(tip*sign);
       const pts=path(432+j,79,.066,17*t,u=>{
         const a=theta+u*1.97;
         return from.clone().lerp(end,u).addScaledVector(vec(cos(a),.32,sin(a)),sin(PI*u)*.31);
       },s(0,.54,life));
       const gain=gather*s(0,.23,life)*s(1,.43,life);
       arc(pts,j+711,.0039,gain*.69,3,t,0,1);
     }
   }
   if(f>=93&&f<116){
     const anchor=m.at(tip);
     const light=gate(f,93,99,104,116)*(.54+.589*g(f-101,2.14)+.244*g(f-109,2));
     skyStrike(anchor,f<106?124:622,light,.016,t,s(93,99,f));
     flashAt(anchor,.74*light,2.6);
   }
   const plunge=gate(f,126,143,155,161);
   if(plunge>.005){
     // Striated wake following the trajectory of the sword, not the camera.
     for(let j=0;j<11;j++){
       const theta=TAU*j/11+t*.93,mag=.167+.161*rn(24*j);
       const ribbon=[],len=9+10*rn(7*j);
       for(let i=0;i<=28;i++){
         const u=i/28,ph=theta+.83*u;
         const prev=pick(f-u*len);
         const spread=mag*(.156+u*1.19)+.048*sin(13*u+theta+t*16)*u;
         const point=prev.at(tip*(.82-.97*u)).addScaledVector(vec(cos(ph),.057,sin(ph)),spread);
         point.y+=u*.344;
         ribbon.push(point);
         const inner=point.clone().lerp(prev.p,.57);
         band.pair(point,inner,0,1,u,plunge*(.38+.28*rn(j+61))*sin(PI*u));
       }
       band.close();
       filament(ribbon,.0036,plunge*.64,1,j%2,t*16,1);
       for(let i=0;i<6;i++){
         const u=fract(rn(14*i+182*j)+t*2.4),k=Math.floor(27*u),v=ribbon[k+1].clone().sub(ribbon[k]).normalize();
         const pos=ribbon[k].clone().lerp(ribbon[k+1],fract(27*u));
         pos.addScaledVector(vec(cos(theta),.3,sin(theta)),.17*u);
         flare(pos,.047+.046*rn(j+31*i),.0035,plunge*(1-u)*1.26,1,v);
       }
     }
     if(f>144)skyStrike(m.at(-tip),241,.53*plunge,.0101,t,s(144,149,f));
   }
   const d=f-impactFrame;
   if(d>=0&&d<83){
     const strike=exp(-.323*d)+.94*g(d-9.6,2.18)+.23*g(d-15,2);
     const upper=m.at(-tip);
     // Connect at the exposed pommel and run down either side of the blade.
     skyStrike(upper,d<7?241:588,strike*1.26,.021,t);
     if(strike>.027){
       for(const side of [-1,1]){
         const bolt=path(616+side,103,.103,t*17,u=>upper.clone().lerp(slag,u).addScaledVector(X,side*.156*sin(PI*u)));
         arc(bolt,911+side,.0091,strike,6,t);
       }
     }
     const kick=d-9;
     U.fault.value.set(s(0,11,d)*s(81,53,d),s(0,9,d)*s(63,14,d));
     if(kick>=0&&kick<48){
       const gain=s(48,3,kick);
       const radius=.17+2.13*(1-exp(-.095*kick));
       const center=slag.clone().setY(.023);
       ring(center,Y,radius,.85*gain,.14,419,t);
       for(let j=0;j<45;j++){
         const phase=TAU*(j+rn(513*j)*.86)/45,rad=radius*(.74+rn(j*93)*.31);
         const p=center.clone().add(vec(cos(phase)*rad,.032+rn(13*j+21)*.218,sin(phase)*rad));
         flare(p,.34,.206,.13*gain*s(0,5,kick),4);
       }
     }
     if(f>=211&&f<234){
       for(let j=0;j<6;j++){
         const theta=j*TAU/6;
         const root=slag.clone().add(vec(.28*cos(theta),.017,.28*sin(theta)));
         const end=m.at(tip);
         const lead=path(124+j,57,.037,t*23,u=>root.clone().lerp(end,u));
         filament(lead,.0032,gate(f,211,216,220,234)*.73,.44,j%2,t,1);
       }
     }
   }
   band.flush();
 }
 return {rush,meteor,clear};
})();

'use strict';
// 03: both edges leave their own helical path in world space. A short-lived
// transfer of current to the ground marks each near pass, not a sword collision.
const whirlFX=(()=>{
 const ribbon=strip(1280,noise+`
 void main(){
   float d=par.x,u=par.y;
   float hair=n(vec2(85.*d,11.*u-7.*tm));
   float filament=bell((d-.28-.042*hair)*52.);
   float shimmer=.58+.42*n(vec2(15.*d,38.*u+tm*9.));
   vec3 white=vec3(3.92,3.56,2.82);
   vec3 amber=vec3(3.95,2.21,.43);
   vec3 edge=mix(white,amber,par.w)*bell(d*12.3);
   vec3 inner=mix(vec3(1.01,.616,.216),vec3(1.09,.39,.048),par.w);
   vec3 foil=inner*(.13+.37*hair+.51*shimmer)*exp(-d*3.12);
   vec3 tint=edge+foil+inner*(filament*.46+.17*bell((d-.71)*97.));
   gl_FragColor=vec4(tint*par.z*(1.-smoothstep(.68,1.,d)),1.);
 }`,13);
 const feet=[60,80,100,120,140,160],release=190;
 const lows=new WeakMap();
 function clear(){ribbon.start();ribbon.flush()}
 function lobe(m,sign){
   const {f,t}=m;
   const strength=gate(f,40,56,182,199);
   if(strength<.001)return;
   // A complete turn takes 20 frames. Body translation separates the
   // two edges by half a stride in depth; the short old take has less room.
   const span=Math.min(f-40,clips[2].clip==='Charge_Death_Whirl'?26:15);
   const crest=[],inside=[],fine=[],curved=[];
   for(let j=0;j<=96;j++){
     const u=j/96,at=pick(f-u*span);
     const outer=at.at(sign*tip),w=.278*(1-.72*u);
     const under=at.at(sign*(tip-w),.012*sin(t*11+13*u),.004);
     const fade=(1-u)**1.28*strength;
     ribbon.pair(outer,under,0,1,u,fade*(sign===1?.95:.85),sign===1?0:1);
     crest.push(outer);
     inside.push(under);
     fine.push(at.at(sign*(tip-.51*w),.026*sin(t*13+u*12),.015));
     curved.push(at.at(sign*(tip+.031*sin(PI*u)),.016*cos(22*u+sign),-.028));
   }
   ribbon.close();
   filament(crest,.0046,strength*.96,1,sign>0?0:1,t);
   filament(inside,.0019,strength*.44,1,1,t*16,1);
   filament(fine,.0014,strength*.33,1,0,t*3,1);
   filament(curved,.0012,strength*.49,1,1,t*11,1);
   const key=71*sign+Math.floor(f/6);
   const branch=path(key,107,.032,t*19,u=>{
     const x=f-u*Math.min(span,10.5);
     return pick(x).at(sign*(tip-.046+.036*sin(17*u)),.027*cos(7*u+t));
   });
   arc(branch,key,.0036,strength*.85,4,t,.02,1);
   const p=m.at(sign*tip);
   flare(p,.115,.073,strength*.71);
 }
 function swipe(m,frame,side){
   const d=m.f-frame;
   if(d<0||d>17)return;
   const root=pick(frame),sign=root.at(tip).x>root.p.x?side:-side;
   const start=root.at(sign*tip),u=s(0,15,d),light=gate(d,-.35,2,5,17);
   const shift=(1-exp(-.082*d))*.684;
   const line=[];
   for(let i=0;i<=42;i++){
     const v=i/42,h=2*v-1,w=1-h*h;
     const p=start.clone().add(vec(side*(shift-.206*h*h),
       h*(.192+.236*u)-side*(.061+.018*d),d*.023+side*h*.134));
     p.y=Math.max(.02,p.y);
     const q=p.clone().add(vec(-side*.106*w,.032*side*w,-.042*w));
     q.y=Math.max(.014,q.y);
     ribbon.pair(p,q,0,1,v,w*light*.81,1);
     line.push(p);
   }
   ribbon.close();
   filament(line,.0042,light,.19,0,m.t,1);
   const spark=path(frame,51,.023,m.t*16,v=>line[Math.round(v*42)].clone());
   arc(spark,frame,.0024,.54*light,3,m.t,.07,1);
   flare(line[20],.122,.034,light*.49,0,Y);
 }
 function closest(){
   if(lows.has(track))return lows.get(track);
   const keys=[];
   for(const sign of [-1,1]){
     let prev=pick(40).at(sign*tip),now=pick(40.5).at(sign*tip);
     for(let f=40.5;f<=195;f+=.5){
       const next=pick(f+.5).at(sign*tip);
       if(now.y<.26&&prev.y>now.y&&next.y>=now.y){
         const velocity=next.clone().sub(prev).setY(0).normalize();
         const mark=[];
         // Ground line follows the projected tip sweep around the low point.
         for(let i=0;i<=32;i++){
           const p=pick(f+(i/32-.5)*2.35).at(sign*tip).setY(.006);
           p.z+=.0105*(rn(71*f+i)-.5);
           mark.push(p);
         }
         keys.push({f,sign,mark,velocity,k:.52+.48*s(.255,.146,now.y)});
       }
       prev=now;now=next;
     }
   }
   lows.set(track,keys);
   return keys;
 }
 function skim(m,key){
   const {f,sign,mark,velocity,k}=key,d=m.f-f;
   if(d< -1.12||d>24)return;
   const index=Math.round(s(-1.12,1.12,d)*32);
   const strength=k*s(24,1,d);
   if(index>0){
     const cut=mark.slice(0,index+1);
     filament(cut,.0064,.18*strength,.24,1,m.t,1);
     filament(cut,.0022,.73*strength,.08,0,m.t,1);
   }
   if(d<2.4){
     const p=m.at(sign*tip),contact=mark[index],h=s(-1.12,-.21,d)*s(2.4,.15,d);
     const bolt=path(f,27,.018,m.t*24,u=>p.clone().lerp(contact,u));
     filament(bolt,.0027,.85*k*h,.4,0,m.t,1);
     flare(contact,.197,.045,.94*k*h,1,velocity);
     lamps[4].position.copy(contact).setY(.079);
     lamps[4].intensity=.102*h*k;
   }
   if(d>=0){
     const v=velocity.clone().multiplyScalar(.92).addScaledVector(Y,.51);
     hotSparks(mark[16],d/60,71*f,v,26,.61*k);
   }
 }
 // The last half turn sheds two fragments; they carry forward independently
 // as the grip slows. No updates depend on the previous rendered frame.
 function brake(m,sign){
   const d=m.f-release;
   if(d<0||d>=25)return;
   const ahead=1.17*(1-exp(-d*.063)),k=s(25,2,d);
   const pts=[];
   for(let j=0;j<=60;j++){
     const u=j/60,w=sin(PI*u)**.6;
     const at=pick(release-7.3*u),offset=sign*(tip+.036*ahead);
     const edge=at.at(offset).addScaledVector(Z,ahead*(.81+.19*w));
     const under=edge.clone().lerp(at.p.clone().addScaledVector(Z,ahead*.59),.21*w);
     ribbon.pair(edge,under,0,1,u,k*w,sign===1?0:1);
     pts.push(edge);
   }
   ribbon.close();
   filament(pts,.0047,k,.31,0,m.t,1);
   const arcPath=path(513*sign,62,.025,m.t*16,u=>pts[Math.round(60*u)].clone());
   arc(arcPath,166*sign,.0025,k*.76,4,m.t,.05,1);
 }
 function draw(m){
   if(m.f<40||m.f>215)return;
   for(const side of [-1,1]){lobe(m,side);brake(m,side)}
   for(let i=0;i<feet.length;i++)swipe(m,feet[i],i%2?1:-1);
   for(const key of closest())skim(m,key);
   ribbon.flush();
 }
 return {draw,clear};
})();

'use strict';
// 05. Source frames F49, F103, F182. All wakes derive from the current
// animation, so a jump to the planted sword needs no simulation warm-up.
const comboFX=(()=>{
 const cloth=strip(28000,noise+`
 void main(){
  float u=par.x,v=par.y;
  float grain=n(vec2(u*37.+v*6.,v*14.-tm*4.5));
  float fine=n(vec2(91.*u-3.*v,28.*v+tm*4.));
  vec3 white=vec3(3.03,2.69,1.87),amber=vec3(1.,.421,.059);
  vec3 c;float cover=0.;
  if(par.w<1.5){
    float core=bell((u-.084)*16.)+.26*bell((u-.33-.035*grain)*41.);
    float wisps=.55+.38*grain+.47*fine;
    c=white*core+amber*(.32+.54*grain)*wisps*exp(-2.25*u);
    c*=1.-smoothstep(.63,1.,u);
    if(par.w>.5)c*=vec3(1.12,1.09,1.24);
  }else{
    float d=abs(u);
    float lip=bell((d-.39+grain*.08)*9.);
    float a=1.-smoothstep(.4,.92,d);
    cover=a*min(1.,par.z*2.)*.92;
    c=(vec3(1.,.31,.023)*(.63*lip+.28*a*grain)+vec3(2.76,2.03,.81)*bell(d*5.))*a;
  }
  gl_FragColor=vec4(c*par.z,cover);
 }`,9,true);
 const halfAngle=.916;
 const advance=d=>1-Math.exp(-Math.max(0,d)*.123);
 const length=a=>2.47-.72*a*a;
 const polar=(theta,d,y=.009)=>slag.clone().add(vec(sin(theta)*d,y,cos(theta)*d));
 function clear(){cloth.start();cloth.flush();U.fan.value.set(0,0,0)}
 // The broad horizontal stroke stays in the plane of its measured edge.
 // The rising stroke uses the other end and opens into a narrower hot ridge.
 function edge(m,second){
   const start=second?87:35,stop=second?111:54,side=second?-1:1;
   const {f,t}=m;
   if(f<=start||f>=stop+19)return;
   const power=gate(f,start,start+9,stop,stop+19)*(second?1.02:.84);
   const end=Math.min(f,stop),leading=[],inner=[];
   for(let j=0;j<=76;j++){
     const v=j/76,z=mix(start,end,v),x=pick(z);
     const bow=sin(PI*v),thin=pow(Math.max(.001,bow),.54);
     const tipPos=x.at(tip*side),radial=tipPos.clone().sub(x.p).normalize();
     const velocity=pick(z+.33).at(tip*side).sub(pick(z-.33).at(tip*side)).normalize();
     const lift=vel=>vel.addScaledVector(velocity,.011*Math.min(10,f-z));
     const out=lift(tipPos.clone()).addScaledVector(radial,thin*(second?.16:.214));
     const back=out.clone().addScaledVector(radial,-thin*(second?.264:.352));
     out.y+=thin*(second?.014*(f-z):.016*cos(t*17+5*v));
     leading.push(out);inner.push(back);
     cloth.pair(out,back,0,1,v,power*thin*(.38+.62*s(26,3,f-z)),+second);
   }
   cloth.close();
   filament(leading,.0046,power,.06,0,t*8,1);
   filament(inner,.0019,power*.46,.15,1,t*9,1);
   if(f>stop){
     const glow=s(stop+17,stop,f);
     for(let j=0;j<4;j++){
       const seed=373*j+stop*5,offset=rn(seed)*.71;
       const trail=path(seed,33,.021,13*t,u=>{
         const v=(offset+.21*u)*76,k=Math.floor(v);
         return leading[k].clone().lerp(leading[k+1],fract(v));
       });
       filament(trail,.0021,glow*.66,.72,0,t*8,1);
     }
   }
 }
 // Light peels from one stroke, runs down the metal and emerges on the
 // opposite blade, well clear of the regrip.
 function relay(m){
   const {f,t}=m;
   for(const [from,to,side] of [[49,85,1],[103,160,-1]]){
     if(f<from||f>to+8)continue;
     const state=s(from,to,f),e=gate(f,from,from+4,to,to+8);
     for(const d of [-1,1]){
       const rail=[];
       for(let j=0;j<=30;j++){
         const v=j/30,a=sat(1.23*state-.19*v-.037*(d+1));
         const turn=side*(1-2*a);
         const h=.093+.034*sin(PI*a);
         rail.push(m.at(turn*.692,d*h*cos(a*TAU*1.47),d*h*sin(a*TAU*1.47)));
       }
       filament(rail,.0042,e*.91,1,0,t);
       flare(rail[0],.104,.053,e*.66,0);
     }
   }
   const k=gate(f,123,160,178,183);
   if(k<=.002)return;
   const axis=X.clone().applyQuaternion(m.q);
   const compression=s(145,181,f);
   for(const side of [-1,1]){
     for(let j=0;j<3;j++){
       const route=path(557+j+34*side,78,.024,t*21,u=>{
         const p=side>0?u:2*u-1;
         const phi=side*(t*11-5.23*u)+TAU*j/3;
         const r=(.048+.097*sin(PI*u))*(1-.53*compression);
         return m.at(.683*p,r*cos(phi),r*sin(phi));
       });
       filament(route,.0029,k*(.28+.33*compression),.21,j%2,t*17,1);
       const phase=fract(.037*(f-123)+j/3);
       flare(route[Math.floor(phase*77)],.068,.023,k*sin(PI*phase),0,axis);
     }
   }
   const h=m.at(tip);
   flare(h,.294,.13,k*(.54+compression),0,axis);
   if(f>155&&f<180){
     const gather=gate(f,155,164,172,180);
     for(let i=0;i<27;i++){
       const seed=93*i+.181,u=fract((f-158)*.061+rn(seed)),a=rn(seed+22)*TAU;
       const dir=vec(cos(a),sin(a),rn(seed+32)*2-1).normalize();
       flare(h.clone().addScaledVector(dir,.063+.512*(1-u)**2),.042,.002,gather*sin(PI*u),1,dir);
     }
   }
 }
 // Loose material is picked up below the reverse end. Stones follow
 // ballistic paths independently of the sword once airborne.
 function updraft(m){
   const {f,t}=m;if(f<88||f>150)return;
   const base=pick(94).at(-tip).setY(.009);
   const gain=gate(f,88,98,105,119);
   for(let j=0;j<4&&gain>.007;j++){
     const i=j*53,k=rn(i+3)-.5;
     const from=base.clone().add(vec(.36*k,0,.11*j));
     const to=pick(Math.min(f,110)).at(-tip);
     const branch=path(420+17*j,69,.046,t*17,u=>{
       const p=from.clone().lerp(to,u);
       p.z+=.17*sin(PI*u);p.x+=.15*k*sin(PI*u);p.y-=.083*sin(PI*u);
       return p;
     });
     arc(branch,i+596,.0038,gain*(.58+j*.076),3,t,.51,1);
   }
   for(let j=0;j<58;j++){
     const seed=79*j+.46,start=89+rn(seed)*10,dt=(f-start)/60;
     if(dt<0||dt>.72)continue;
     const a=rn(seed+1)*TAU,d=.047+.212*rn(seed+31);
     const size=.006+.020*rn(seed+72)**2;
     const p=base.clone().add(vec(cos(a)*d,.005,sin(a)*d+.28*rn(seed+8)));
     if(j%3===0)flare(p,.18+.43*dt,.051+.21*dt,.081*s(.46,0,dt),4);
     const lift=1.22+2.03*rn(seed+9);
     p.y+=lift*dt-4.905*dt*dt;
     if(p.y<0)continue;
     p.y+=size;p.x+=(.34+.51*cos(a))*dt;p.z+=(.85+.39*sin(a))*dt;
     debris.position.copy(p);debris.rotation.set(seed+10*dt,dt*16+seed,dt*5);
     debris.scale.set(size*1.55,size*.69,size);debris.updateMatrix();
     const mesh=fragmentGroups[j%4];mesh.setMatrixAt(mesh.count++,debris.matrix);mesh.visible=true;
     if(j%2)flare(p,.033,.0017,.53*s(.48,.06,dt),1,vec(.39,lift-9.81*dt,.99));
   }
 }

 // One-sided fracture network. Sample an unchanging seam and reveal its
 // length progressively, so the stones and hot edges never slide around.
 function channel(a,len,seed,reach,age,root=slag,branch=false){
   if(reach<.002)return;
   const tangent=vec(cos(a),0,-sin(a)),dir=vec(sin(a),0,cos(a));
   const fade=s(88,48,age);
   const t=Math.max(0,age)/60;
   const ridge=[],sides=[];
   const count=branch?26:74;
   const shell=branch?.55:1;
   function shift(u){
     let wobble=0;
     for(let h=0;h<4;h++){
       const x=u*(6<<h),i=Math.floor(x),z=seed+h*453.21;
       wobble+=(mix(rn(z+i),rn(z+i+1),fract(x))-.5)*.17/(1<<h);
     }
     return shell*wobble*s(0,.11,u);
   }
   for(let j=0;j<=count;j++){
     const x=j/count,u=x*reach;
     const c=root.clone().addScaledVector(dir,u*len).addScaledVector(tangent,shift(u));
     c.y=.006+.0014*shell;
     const width=(.029+.036*(1-u)+.009*rn(seed+Math.floor(u*31)))*shell;
     const k=fade*(.211+.74*exp(-.051*age)+.23*g(age-17,9))*(1-.69*u)*s(1,.86,x);
     const L=c.clone().addScaledVector(tangent,-width),R=c.clone().addScaledVector(tangent,width);
     cloth.pair(L,R,-1,1,u,k,2);ridge.push(c);sides.push(R);
   }
   cloth.close();
   const en=fade*(.86*exp(-t*4.1)+.42*g(age-14,6)+.113);
   filament(ridge,shell*.0041,en,.82,0,seed);
   filament(sides,shell*.00164,en*.61,.57,1,seed,1);
   if(branch)return;
   for(let j=0;j<3;j++){
     const fork=.165+.246*j+.063*rn(seed+j+211);
     const side=(j+Math.floor(seed))%2?1:-1;
     const swing=a+side*(.32+.48*rn(seed+j+2));
     if(reach<=fork)continue;
     const start=root.clone().addScaledVector(dir,fork*len).addScaledVector(tangent,shift(fork));
     channel(swing,(.254+.392*rn(seed+j+522))*(1.2-fork),seed+118+j,s(fork,fork+.246,reach),age,start,true);
   }
   const head=ridge.at(-1);
   if(age<26){
     const punch=s(26,5,age);
     flare(head,.152,.104,.66*punch);
     const arcPts=path(seed+24,93,.077,t*23,u=>{
       const pt=root.clone().lerp(head,u);
       pt.y+=sin(PI*u)*(.18+.53*rn(seed+3))*exp(-t*4.08);
       return pt;
     });
     for(const p of arcPts)p.y=Math.max(.008,p.y);
     arc(arcPts,seed,.0057,punch*.87,4,t,.18,1);
   }
 }
 function discharge(m){
   const {f,t}=m,d=f-impactFrame,age=d-9;
   if(d<0||age>=89)return;
   if(age<0){
     // After contact the upper charge traverses the weapon during the nine
     // source frames leading up to the delayed secondary discharge.
     for(let j=0;j<2;j++){
       const c=s(0,9,d),v=m.at(mix(-tip,tip,c),0,j?-.049:.049);
       flare(v,.134,.038,.84,0,Y);
     }
     return;
   }
   const fade=s(40,4,age),radius=advance(age+.36);
   U.fan.value.set(radius,fade,s(88,48,age));
   const strength=exp(-age*.176);
   flare(slag.clone().addScaledVector(Y,.046),.653,.096,1.69*strength,1);
   flare(slag.clone().addScaledVector(Y,.087),.45,.346,1.13*strength);
   for(let n=0;n<7;n++){
     const seed=981+n*117.971,theta=(n-3)*halfAngle/3;
     const range=length(theta)*(.874+.126*rn(seed+11));
     const start=abs(n-3)*.37;
     channel(theta,range,seed,advance(age+.26-start),age);
   }
   if(fade>.003){
     for(let j=0;j<6;j++){
       const front=[];
       for(let i=0;i<=39;i++){
         const u=i/39,a=(2*(j+u)/6-1)*halfAngle;
         const r=length(a)*radius*(1+.019*sin(a*27+3));
         const p=polar(a,r,.026+.016*sin(u*PI));
         const q=polar(a,Math.max(.004,r-.223*radius),.012);
         cloth.pair(p,q,0,1,u,.69*fade*(.36+.62*sin(PI*u)),1);front.push(p);
       }
       cloth.close();filament(front,.0038,.69*fade,.38,1,t,1);
     }
   }
   for(let j=0;j<112;j++){
     const seed=831+j*177.337,a=(rn(seed)*2-1)*halfAngle;
     const birth=.11+rn(seed+1)*12,dt=(age-birth)/60;
     if(dt<0||dt>.82)continue;
     const r=length(a)*advance(birth)*(.71+.29*rn(seed+14));
     const speed=.53+1.24*rn(seed+73),lift=.79+2.72*rn(seed+82);
     const p=polar(a,r+(1-exp(-2.6*dt))*speed/2.6,.008);
     if(j%2===0)flare(p,.11+.48*dt,.076+.253*dt,s(.59,.08,dt)*.089,4);
     const size=(.008+.029*rn(seed+41)**1.68)*s(.82,.52,dt);
     const end=lift/4.905;
     const height=dt<end?dt*(lift-4.905*dt):Math.max(0,(dt-end)*(.31*lift-4.905*(dt-end)));
     p.y+=height+size*.63;
     const spin=seed+Math.min(dt,end)*11.8;
     debris.position.copy(p);debris.rotation.set(spin,spin*.42,spin*1.72);
     debris.scale.set(size*1.59,size*.79,size);debris.updateMatrix();
     const mesh=fragmentGroups[j%4];mesh.setMatrixAt(mesh.count++,debris.matrix);mesh.visible=true;
     if(dt<end)flare(p,.039,.0023,1.22*s(.42,.06,dt),1,vec(sin(a)*speed,lift-9.81*dt,cos(a)*speed));
   }
 }
 function draw(m){
   edge(m,false);edge(m,true);relay(m);updraft(m);discharge(m);
   cloth.flush();
   for(const group of fragmentGroups)if(group.count)group.instanceMatrix.needsUpdate=true;
 }
 return {clear,draw};
})();
'use strict';
// Derive exactly one launch from each original sword transform. Frames are local to BStorm_Seven_Cuts.
const SPEED=.241, FLY_FRAMES=21, edges=[],rubble=new T.Object3D();
// Scale is measured across the blade, not along its arc or via a screen-space zoom.
const stormScales=[1,1,1.15,1.15,1.30,1.30,1.60];
let pressureShape=null;
function buildEdges(){
 if(edges.length)return;
 const info=clips[cut];
 info.casts.forEach((fr,i)=>{
   const sword=pick(fr),axis=X.clone().applyQuaternion(sword.q);
   const normal=vec(-axis.y,axis.x,0).normalize();
   edges.push({fr,axis,normal,origin:sword.p.clone(),bend:[.36,.371,.285,-.261,-.421,-.373,-.172][i],
     scale:stormScales[i],reach:1.16*stormScales[i]});
 });
}
function projectile(i,dt){
 const {fr,axis,origin,bend,reach,scale}=edges[i];
 const flight=s(0,3.7,dt);
 // Linear travel from the exact time of the cut. The opening affects width only.
 const center=origin.clone().addScaledVector(Z,SPEED*dt);
 center.y-=(i===6?1.064:1.029)*s(0,16.8,dt);
 return {index:i,f:fr+dt,dt,origin,center,axis,flight,span:mix(tip,reach,flight),
   scale,bow:.03+(.58+.29*(scale-1))*flight,curve:bend*flight*scale,
   refraction:1+flight*(i===6?.68:i>=4?.375:0),opacity:s(FLY_FRAMES,15.8,dt)};
}
function swordPoint(state,i,u,w=0,depth=0){
 const {center,span,bow,curve}=state,{axis,normal}=edges[i];
 return center.clone().addScaledVector(axis,span*u).addScaledVector(Z,-bow*u*u-depth)
   .addScaledVector(normal,curve*u*u+w);
}
// The form is fixed in sword space at launch. Camera work never steers a wave.
const bladeFaces=strip(30000,noise+`
void main(){
 float r=par.x,u=par.y,e=par.z,kind=par.w;
 float a=abs(u);
 float micro=n(vec2(r*53.+u*4.,u*11.-tm*4.));
 float fine=n(vec2(r*131.+u*7.,u*17.+tm*9.));
 float field=fb(vec2(r*8.-tm*2.,u*6.+tm*.98));
 float vein=sin(6.*u+tm*15.+2.15*field);
 float gleam=bell((fract(1.43*a-tm*2.2+.071*field)-.5)*8.);
 float taper=1.-smoothstep(.905,1.003,a);
 vec3 amber=vec3(1.,.405,.045),ivory=vec3(1.,.866,.598),cold=vec3(.47,.65,1.);
 vec3 c=vec3(0.);
 if(kind<1.5){
   float lip=bell(r/.138);
   float steel=bell((r-.175)/.023)+.48*bell((r-.24)/.021);
   float pulse=bell((r-.378+.03*vein)/.048);
   float trailing=bell((r-.915+.055*vein)/.033);
   float base=(.42+.65*micro+.43*fine)*(.67+.65*field);
   c=ivory*(lip*3.32+.67*steel+.021)+amber*(1.77*exp(-r*3.1)+.68*pulse+.54*trailing+.318);
   c*=base*(1.-.38*r)*(.82+.59*gleam);
   c+=vec3(.5,.354,.18)*(.27+.53*micro)*bell((r-.13)*4.);
   c*=1.-smoothstep(.95,1.,r);
 }else if(kind<2.5){
   c=(vec3(.63,.235,.015)*(.46+.61*fine)+ivory*.197*bell((r-.5)*4.))*(.21+field);
 }else{
   float smoke=fb(vec2(8.*r-tm*5.,19.*u+6.*field));
   float fade=1.-smoothstep(.04,.94,r+.22*(field-.5));
   float whorl=bell((r-.34+.063*vein)*38.);
   c=(amber*(.133+.43*smoke*smoke+.14*whorl)+cold*(.069+.25*whorl))*fade*fade*(.45+fine);
 }
 gl_FragColor=vec4(e*c*taper,1.);
}`,9);
function clearStorm(){
 pressureShape=null;bladeFaces.start();bladeFaces.flush();
 U.scorch.value.set(-1,-1,0,0);U.scarScale.value=1;U.scarAge.value=0;
}
function castEdge(state,i,strength,upto,t){
 if(strength<=.003||upto<=.002)return;
 const {f,flight}=state,seed=177+i*307;
 const leading=[],sides=[[],[]],backs=[[],[]],endZ=[];
 const n=128,wd=.047+flight*(.076+.07*(state.scale-1));
 for(let j=0;j<=n;j++){
   const u=2*upto*j/n-1;
   const h=pow(Math.max(0,1-u*u),.67);
   const ridge=swordPoint(state,i,u),thick=h*wd*(.93+.07*cos(u*7));
   leading.push(ridge);
   const trailing=h*(.089+(.426+.238*(state.scale-1))*flight);
   for(let b=0;b<2;b++){
     const sign=b?1:-1;
     sides[b].push(swordPoint(state,i,u,sign*thick+h*state.curve*.127,trailing*(b?.82:1.04)));
     backs[b].push(swordPoint(state,i,u,sign*thick*.34+h*state.curve*.32,trailing*(1.36+b*.18)));
   }
   endZ.push(swordPoint(state,i,u,h*(.053*sin(u*9+t*13)+state.curve*.47),h*(.19+flight*1.316)*(.89+.17*sin(11*u+23*t))));
 }
 for(let j=0;j<2;j++){
   for(let k=0;k<=n;k++)bladeFaces.pair(leading[k],sides[j][k],0,1,2*upto*k/n-1,strength*(j?.85:1.),j);
   bladeFaces.close();
   for(let k=0;k<=n;k++)bladeFaces.pair(sides[j][k],backs[j][k],0,1,2*upto*k/n-1,strength*.65,2);
   bladeFaces.close();
   for(let k=0;k<=n;k++)bladeFaces.pair(sides[j][k],endZ[k],0,1,2*upto*k/n-1,strength*(.48+.731*flight),3);
   bladeFaces.close();
   filament(sides[j],.00307,strength*.37,0,1,t,1);
 }
 filament(leading,.0102*(1+.46*(state.scale-1)),strength*.97,.045,0,t*19,1);
 for(let b=0;b<4;b++){
   const active=b===0?1:b===1?.91:.58,sign=b%2?1:-1;
   const clock=t*(5.8+b*.337)+b*.346;
   for(let gen=0;gen<2;gen++){
    const age=fract(clock)+gen,en=s(0,.27,age)*s(1.32,.7,age)*strength*active;
    if(en<.01)continue;
    const id=seed+153*b+Math.floor(clock)-gen;
    const pts=path(id,139,.035+b*.008,age*4,u=>{
      let a=u*2*upto-1,amp=1-a*a;
      return swordPoint(state,i,a,sign*amp*((b<2?.126:.184)+.037*sin(a*12+4*t+b)),amp*(b<2?.113:.225+.186*flight));
    });
    arc(pts,id,.0048-b*.00054,en*(b<2?.833:.62),i<2?0:5,t,0,1);
   }
 }
 for(let b=0;b<4;b++){
   let q=fract(t*1.76+b*.25),u=(b%2?1:-1)*q;
   if((u+1)*.5>upto)continue;
   const p=swordPoint(state,i,u),amp=.74*strength*s(0,.1,q)*s(1,.82,q);
   flare(p,.112,.059,amp,0,edges[i].axis);flare(p,.186,.008,amp*.48,1,edges[i].normal);
 }
 // Secondary leaders first appear on the third cut. They follow the
 // curved ridge and split toward the wake, never creating another wave.
 if(i>=2&&flight>.01){
   const count=i===6?10:i>=4?7:5;
   for(let j=0;j<count;j++){
     const clock=t*5.26+j*.341;
     const id=seed+41*j+291*Math.floor(clock),age=fract(clock);
     const at=-.89+1.78*(j+.25+.5*rn(id+17))/count;
     const q=rn(id+82)<.5?-1:1;
     const span=(.18+.231*rn(id+27))*state.scale;
     const start=swordPoint(state,i,at);
     const end=swordPoint(state,i,at*.66,q*span,.196+.46*state.scale*rn(id+24));
     const gain=s(0,.137,age)*s(1,.42,age)*strength*flight;
     if(gain<.012||start.y<0)continue;
     end.y=Math.max(.009,end.y);
     const line=path(id,61,.053*state.scale,t*12,u=>start.clone().lerp(end,u),s(0,.21,age));
     arc(line,id,.0044,.84*gain,5,t,-.15,1);
     fork(line[27],end.clone().addScaledVector(edges[i].axis,q*span*.46),id+94,.0023,.89*gain,t,1);
   }
 }
 if(flight>.01){
   for(let j=0;j<11;j++){
     let v=(j+.56)/11*2-1;
     let pts=Array.from({length:56},(_,k)=>{
       const a=k/55,u=v*(1-.068*a),h=1-u*u;
       return swordPoint(state,i,u,h*.087*sin(9*v+4*a+t*11),h*(.17+a*(.59+rn(seed+j)*1.15)));
     });
     filament(pts,.00127+.00169*rn(seed+j+76),.36*strength*flight,.978,j%3===0?1:0,t,1);
   }
 }
}



// Short light and charge loss at the original release point. No lingering duplicate blade.
function shootCrescent(m,i,dt){
 const state=projectile(i,dt),{t}=m,{origin,axis,normal}=edges[i];
 pressureShape=state;
 const kick=exp(-dt*.399),gain=state.opacity*(.94+(state.scale-1)*.44);
 castEdge(state,i,gain,1,t);bladeFaces.flush();
 flare(origin,.226,.144,1.45*kick,0);
 flare(origin,.703,.019,kick*1.33,1,axis);
 hotSparks(origin,dt/60,517+i*227,Z,68,.959);
 const uv=state.center;
 flare(uv,.167,.061,gain*(.431+kick),0,axis);
 flare(uv,.088,.028,gain*.31,1,normal);
 for(let n=0;n<114;n++){
   const seed=i*19+n*317.4,a=fract(t*3.87+rn(seed+9)),v=rn(seed+47)*2-1;
   const pt=swordPoint(state,i,v,(rn(seed+92)-.5)*.258,.15+1.67*a);
   pt.y+=a*.144*sin(74*n+1);
   flare(pt,.016+.069*rn(seed+27),.00154+.00253*rn(seed+56),gain*state.flight*(1-a)*2.76,1,Z);
 }
 // Two fading ribbons trail the same wave, pulled off the outside tips.
 for(let side of [-1,1]){
   let pts=[];
   for(let n=0;n<=36;n++){
    let a=n/36,age=Math.max(0,dt-5.3*a),past=projectile(i,age);
    pts.push(swordPoint(past,i,side*(.958-.048*a),.053*a*sin(n*.18+t*13),.012*a));
   }
   if(dt>.12)filament(pts,.00342,.65*state.flight*gain,.99,0,t*11,1);
   const p=swordPoint(state,i,.962*side);
   flare(p,.091,.044,.631*gain);
 }
}
function footPoint(i,dt){
 const st=projectile(i,dt);
 const side=st.axis.y<0?1:-1;
 if(swordPoint(st,i,side).y>0)return null;
 let lo=0,hi=1;
 for(let n=0;n<15;n++){
   const m=(lo+hi)*.5;
   if(swordPoint(st,i,side*m).y>0)lo=m;else hi=m;
 }
 return swordPoint(st,i,side*hi);
}
function firstContact(i){
 const edge=edges[i];
 if(edge.touch!==undefined)return edge.touch;
 if(!footPoint(i,17))return edge.touch=Infinity;
 let lo=0,hi=17;
 for(let j=0;j<20;j++){
   let k=(lo+hi)*.5;
   if(footPoint(i,k))hi=k;else lo=k;
 }
 return edge.touch=hi;
}
function groundTrail(i,dt){
 const first=firstContact(i);
 if(dt<=first)return;
 const a=footPoint(i,first),b=footPoint(i,Math.min(19.7,dt));
 if(!b)return;
 const age=dt-first,emit=s(0,.65,age)*s(20.7,16.56,dt);
 U.scorch.value.set(a.x,b.x,a.z,b.z);U.scarAge.value=age;
 const scale=i===6?1.86:i===5?1.27:1;
 U.scarScale.value=scale;
 if(i===6){
   // Follow the actual moving ground contact with two short serrated lips.
   const fade=s(0,1.4,age)*s(46,19,dt);
   const span=Math.min(19.7,dt)-first;
   for(const side of [-1,1]){
     const line=[];
     for(let j=0;j<=42;j++){
       const q=first+span*j/42;
       const point=footPoint(i,q);
       if(!point)continue;
       point.x+=side*(.084+.026*sin(17*q)+.012*sin(29*q));
       point.y=.016+.019*sin(PI*j/42);
       line.push(point);
     }
     filament(line.reverse(),.0056,.93*fade,.93,1,dt*.21,1);
   }
   if(emit>.004){
     const lamp=lamps[4];lamp.position.copy(b);lamp.position.y=.21;
     lamp.intensity=.328*emit;
     for(let j=0;j<5;j++){
       const key=319+j*102+Math.floor(age*.434),q=j%2?1:-1;
       const p=b.clone().add(vec(q*(.17+rn(key)*.46),.005,.08-.64*rn(key+4)));
       const line=path(key,38,.023,dt*.21,u=>b.clone().lerp(p,u));
       for(const point of line)point.y=.01+abs(point.y);
       arc(line,key,.0037,emit*.78,3,dt/60);
     }
   }
 }
 if(emit>.001){
   flare(b,.389,.152,1.37*emit);flare(b,.48,.176,.61*emit,1);
   for(let n=0;n<Math.round(73*scale);n++){
     let seed=n*43+512*i,life=fract(dt*.094+rn(seed+19));
     if(life*6>age)continue;
     let v=vec(.53*scale*(rn(seed+67)-.5),.048+.211*scale*rn(seed+78),-.247-.628*rn(seed+11));
     let point=b.clone().addScaledVector(v,life);
     point.y+=.015-.077*life*life;
     v.y-=.149*life;
     flare(point,.016+.034*rn(seed),.0028+.0012*rn(seed+31),emit*(1-life)*(2.1+rn(seed+12)*4),1,v);
   }
 }
 for(let k=0;k<Math.round(100*scale);k++){
   const seed=179.1*k+181*i,start=first+(19-first)*rn(seed);
   if(dt<=start)continue;
   const pos=footPoint(i,start);if(!pos)continue;
   const d=(dt-start)/60,sz=(.007+.024*rn(seed+6)**2)*Math.sqrt(scale)*s(53,41,dt);
   const lift=.51+2.36*Math.sqrt(scale)*rn(seed+5),age=Math.min(d,lift/6.3);
   pos.x+=(rn(seed+76)-.5)*(.053+1.58*age);
   pos.z+=age*(.811+rn(seed+33)*1.14);
   pos.y=sz*.56+Math.max(0,lift*age-6.3*age*age);
   rubble.position.copy(pos);rubble.scale.set(sz,sz*(.53+.61*rn(seed+8)),sz*1.22);
   rubble.rotation.set(seed+17*age,rn(seed+47)+age*29,seed*.3-14*age);
   rubble.updateMatrix();
   const mesh=fragmentGroups[k%4];mesh.setMatrixAt(mesh.count++,rubble.matrix);
 }
 for(const mesh of fragmentGroups){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true}
}
'use strict';
const crossFX=(()=>{
// Distances in model space. All geometry and particle ages can be queried in any order.
const JOIN=109,HOLD=18,LAUNCH=JOIN+HOLD,SPEED=.241,END=148;
const origin08=vec(),edges=[],rubble=new T.Object3D();
let geometryReady=false,pressureShape=null;
let landFrame,landZ;
function buildEdges(){
 if(geometryReady)return;
 origin08.copy(pick(47).at(-tip)).lerp(pick(JOIN).at(-tip),.5);
 for(let mark of [47,JOIN]){
  const axis=pick(mark+3).at(-tip).sub(pick(mark-3).at(-tip));
  axis.z=0;axis.normalize();
  const normal=vec(-axis.y,axis.x,0);
  edges.push({axis,normal,span:(origin08.y-.023)/-axis.y});
 }
 geometryReady=true;
 // The lower tips start 23 mm above the floor. Only the opened wings can
 // cut it. Solve once in source time, including the initial change of bow.
 let lo=LAUNCH,hi=LAUNCH+2.4;
 for(let k=0;k<25;k++){
   const mid=(lo+hi)/2;
   if(swordPoint(waveState(mid),0,1).y>0)lo=mid;else hi=mid;
 }
 landFrame=hi;
 landZ=contact(waveState(hi),0).z;
}
function waveState(f){
 buildEdges();
 const dt=Math.max(0,f-LAUNCH),flight=s(0,2.4,dt);
 const center=origin08.clone().addScaledVector(Z,dt*SPEED);
 return {center,f,dt,flight,bow:.297+.204*flight,scale:1+.081*flight,opacity:s(END,141,f)};
}
function swordPoint(state,i,u,w=0,depth=0){
 const {center,bow,scale}=state,{axis,normal,span}=edges[i];
 return center.clone().addScaledVector(axis,span*u*scale).addScaledVector(Z,-bow*u*u-depth).addScaledVector(normal,w);
}
// Contact with y=0 uses the same bowed edge equation as the visible mesh.
function contact(state,i){
 return swordPoint(state,i,origin08.y/((origin08.y-.023)*state.scale));
}
const blades08=strip(30000,noise+`
void main(){
 float r=par.x,u=par.y,e=par.z,kind=par.w;
 float a=abs(u);
 float micro=n(vec2(r*53.+u*4.,u*11.-tm*4.));
 float fine=n(vec2(r*131.+u*7.,u*17.+tm*9.));
 float field=fb(vec2(r*8.-tm*2.,u*6.+tm*.98));
 float vein=sin(6.*u+tm*15.+2.15*field);
 float gleam=bell((fract(1.43*a-tm*2.2+.071*field)-.5)*8.);
 float taper=1.-smoothstep(.905,1.003,a);
 vec3 amber=vec3(1.,.405,.045),ivory=vec3(1.,.866,.598),cold=vec3(.47,.65,1.);
 vec3 c=vec3(0.);
 if(kind<1.5){
   float lip=bell(r/.138);
   float steel=bell((r-.175)/.023)+.48*bell((r-.24)/.021);
   float pulse=bell((r-.378+.03*vein)/.048);
   float trailing=bell((r-.915+.055*vein)/.033);
   float base=(.42+.65*micro+.43*fine)*(.67+.65*field);
   c=ivory*(lip*3.32+.67*steel+.021)+amber*(1.77*exp(-r*3.1)+.68*pulse+.54*trailing+.318);
   c*=base*(1.-.38*r)*(.82+.59*gleam);
   c+=vec3(.5,.354,.18)*(.27+.53*micro)*bell((r-.13)*4.);
   c*=1.-smoothstep(.95,1.,r);
 }else if(kind<2.5){
   c=(vec3(.63,.235,.015)*(.46+.61*fine)+ivory*.197*bell((r-.5)*4.))*(.21+field);
 }else if(kind<3.5){
   float smoke=fb(vec2(8.*r-tm*5.,19.*u+6.*field));
   float fade=1.-smoothstep(.04,.94,r+.22*(field-.5));
   float whorl=bell((r-.34+.063*vein)*38.);
   c=(amber*(.127+.37*smoke*smoke+.14*whorl)+cold*(.069+.25*whorl))*fade*fade*(.45+fine);
 }else if(kind<4.5){
   // A narrow, cool fracture lip outside the darker split.
   float stria=.64+.36*micro+.33*field;
   c=(ivory*1.37*bell(r*9.)+cold*.43*bell((r-.23)*7.)+amber*.57*exp(-r*2.8))*stria*(1.-r);
 }else{
   // A translucent ribbon of compressed air, swept backwards off the rim.
   float lines=bell((r-.14+.09*vein)*28.)+.53*bell((r-.39+.13*vein)*39.);
   c=(ivory*.73*bell(r*12.)+mix(cold,amber,field)*(.21+.32*lines))*(.17+micro*field)*(1.-r);
 }
 gl_FragColor=vec4(e*c*taper,1.);
}`,9);
function clearCross(){
 pressureShape=null;blades08.start();blades08.flush();
 U.scorch.value.set(-1,-1,0,0);U.scarAge.value=0;
}
function castEdge(state,i,strength,upto,t){
 if(strength<=.003||upto<=.002)return;
 const {f,flight}=state,seed=177+i*307;
 const leading=[],sides=[[],[]],backs=[[],[]],endZ=[];
 const n=128,wd=.062+flight*.025;
 for(let j=0;j<=n;j++){
   const u=2*upto*j/n-1;
   const h=pow(Math.max(0,1-u*u),.67);
   const ridge=swordPoint(state,i,u),thick=h*wd*(.93+.07*cos(u*7));
   leading.push(ridge);
   const trailing=h*(.166+.303*flight);
   for(let b=0;b<2;b++){
     const sign=b?1:-1;
     sides[b].push(swordPoint(state,i,u,sign*thick,trailing*(b?.82:1.04)));
     backs[b].push(swordPoint(state,i,u,sign*thick*.34,trailing*(1.36+b*.18)));
   }
   endZ.push(swordPoint(state,i,u,h*.053*sin(u*9+t*13),h*(.39+flight*1.026)*(.89+.17*sin(11*u+23*t))));
 }
 for(let j=0;j<2;j++){
   for(let k=0;k<=n;k++)blades08.pair(leading[k],sides[j][k],0,1,2*upto*k/n-1,strength*(j?.85:1.),j);
   blades08.close();
   for(let k=0;k<=n;k++)blades08.pair(sides[j][k],backs[j][k],0,1,2*upto*k/n-1,strength*.65,2);
   blades08.close();
   for(let k=0;k<=n;k++)blades08.pair(sides[j][k],endZ[k],0,1,2*upto*k/n-1,strength*(.57+.81*flight),3);
   blades08.close();
   filament(sides[j],.00307,strength*.37,0,1,t,1);
 }
 filament(leading,.0102,strength*.97,.045,0,t*19,1);
 for(let b=0;b<4;b++){
   const active=b===0?1:b===1?.91:.58,sign=b%2?1:-1;
   const clock=t*(5.8+b*.337)+b*.346;
   for(let gen=0;gen<2;gen++){
    const age=fract(clock)+gen,en=s(0,.27,age)*s(1.32,.7,age)*strength*active;
    if(en<.01)continue;
    const id=seed+153*b+Math.floor(clock)-gen;
    const pts=path(id,139,.029+b*.007,age*4,u=>{
      let a=u*2*upto-1,amp=1-a*a;
      return swordPoint(state,i,a,sign*amp*((b<2?.089:.142)+.037*sin(a*12+4*t+b)),amp*(b<2?.113:.225+.186*flight));
    });
    arc(pts,id,.00432-b*.00052,en*(b<2?.72:.47),flight>.01?5:3,t,0,1);
   }
 }
 for(let b=0;b<4;b++){
   let q=fract(t*1.76+b*.25),u=(b%2?1:-1)*q;
   if(f>=JOIN&&f<LAUNCH)continue;
   if((u+1)*.5>upto)continue;
   const p=swordPoint(state,i,u),amp=.74*strength*s(0,.1,q)*s(1,.82,q);
   flare(p,.112,.059,amp,0,edges[i].axis);flare(p,.186,.008,amp*.48,1,edges[i].normal);
 }
 if(flight>.01){
   for(let j=0;j<11;j++){
     let v=(j+.56)/11*2-1;
     let pts=Array.from({length:56},(_,k)=>{
       const a=k/55,u=v*(1-.068*a),h=1-u*u;
       return swordPoint(state,i,u,h*.087*sin(9*v+4*a+t*11),h*(.17+a*(.59+rn(seed+j)*1.15)));
     });
     filament(pts,.00127+.00169*rn(seed+j+76),.36*strength*flight,.978,j%3===0?1:0,t,1);
   }
 }
}


// The first cut splits into a pair of broken, stationary lips. Their end
// points never move. A pair of sparks runs from the ends into the next cut.
function splitSeam(st,t){
 const f=st.f,k=gate(f,45,55,104,110);
 if(k<.002)return;
 const open=s(46,61,f)*s(110,98,f),end=s(39,54,f)*2-1;
 const rearm=s(89,107,f);
 function lip(u,d,v=0){
   const grain=.5+.5*sin(31*u+cos(17*u)*1.7);
   const w=Math.max(0,1-u*u);
   const width=.007+(.017+.008*grain)*open+.004*sin(42*u+t*3);
   return swordPoint(st,0,u,d*(width+v)*w,.014+.022*w);
 }
 for(const d of [-1,1]){
   const edge=[],spark=[];
   for(let j=0;j<=100;j++){
     const u=mix(-1,end,j/100),p=lip(u,d),v=lip(u,d,.073);
     const beat=g(abs(u)-(.94-.92*rearm),.14);
     const e=k*(.49+.09*cos(u*10-t*8)+1.42*beat*rearm);
     blades08.pair(p,v,0,1,u,e,4);edge.push(p);
   }
   blades08.close();
   filament(edge,.0039,k*(.42+.21*rearm),.08,+(d<0),t*7,1);
   for(let j=0;j<4;j++){
     const id=714+149*j+123*d;
     const u=-.813+.412*j+rn(id+31)*.17;
     if(u>end-.14)continue;
     const z=lip(u,d),v=rn(id+11)*.24+.09;
     const branch=path(id,38,.029,t*4,x=>{
       const at=lip(u+x*.139,d,x*v*(.74+.25*sin(4*x)));
       at.z+=sin(PI*x)*.026;return at;
     });
     const en=k*(.18+.55*g(f-55-rn(id)*41,4.8)+.51*rearm);
     filament(branch,.0027,en,.98,0,t,1);
     if(en>.42)fork(branch[19],z.clone().lerp(branch[38],.75).addScaledVector(Z,.094),id,.0019,en*.65,t);
   }
   if(rearm>.004){
     for(let j=0;j<=40;j++)spark.push(lip(d*Math.min(1,.96-.948*rearm+.26*j/40),d,.006));
     filament(spark,.0078,k*rearm,.97,0,17*t);
     flare(spark[0],.13,.045,k*rearm*1.73,0,edges[0].axis);
   }
 }
}
// Track the original oblique axes, drawing all four current pulses toward
// the centre. Only charge travels during the 18-frame lock.
function converge(st,t){
 const {f}=st,a=(f-JOIN)/HOLD;
 if(a<0||a>=1)return;
 const k=gate(a,0,.12,.92,1);
 const load=a*(.64+.36*a);
 for(let i=0;i<2;i++)for(const d of [-1,1]){
   const seed=380+i*733+d*41;
   const front=.944-.926*load;
   const head=swordPoint(st,i,d*front,0,-.038);
   const line=path(seed,76,.018,23*t,x=>{
     const h=front+Math.min(.33+.23*a,1-front)*x;
     return swordPoint(st,i,h*d,d*(1-h*h)*.045*sin(PI*x),-.054*sin(PI*x));
   });
   const e=k*(.71+.52*a);
   filament(line,.0079,e,.94,0,t*12);
   flare(head,.223,.052,1.33*e,0,edges[i].axis);
   flare(head,.126,.008,e,1,edges[i].normal);
   for(let j=0;j<2;j++){
     const side=j===1?-1:1,id=seed+j*317;
     const stream=path(id,59,.023,t*24,x=>{
       const u=front+Math.min(.32+.37*a,1-front)*x;
       const spread=(.115+.056*rn(id)-.053*a)*sin(PI*x);
       return swordPoint(st,i,u*d,spread*side,-.062*sin(PI*x));
     });
     filament(stream,.0033,e*.86,.74,j,t,1);
   }
 }
}
// Air peels off the release point in short conical sheets. A thin remnant
// of each broken wing stays at the origin, never a second projectile.
function aftershock(st,t){
 const {dt}=st;
 if(dt<=0||dt>15)return;
 const fade=s(15,3,dt)*s(0,1,dt);
 const locked=waveState(JOIN);
 for(let i=0;i<2;i++)for(const d of [-1,1]){
   const start=.024+.32*s(1,11,dt),end=.97-.39*s(4,11,dt);
   const echo=s(11,2,dt)*s(0,1.2,dt);
   if(echo>.005){
     const trail=path(71+d*381+i*99,56,.014+.002*dt,t*7,x=>{
       const u=d*mix(start,end,x);
       return swordPoint(locked,i,u,.005*dt*u,-.008*dt);
     });
     filament(trail,.0042,.61*echo,.67,1,t,1);
   }
   const arcPoints=[];
   for(let j=0;j<=57;j++){
     const u=j/57,theta=(d<0?PI:0)+i*PI*.5+u*1.46+.04*dt;
     const ray=vec(cos(theta),sin(theta),0);
     const r=.073+.103*dt+.026*sin(7*theta+dt*.49);
     const p=origin08.clone().addScaledVector(ray,r).addScaledVector(Z,.047*dt);
     const q=p.clone().addScaledVector(Z,-.049*dt).addScaledVector(ray,-.022*dt);
     const e=fade*sin(PI*u)*(.48+.19*cos(theta*9+t*5));
     blades08.pair(p,q,0,1,2*u-1,e,5);
     arcPoints.push(p);
   }
   blades08.close();
   filament(arcPoints,.0031,.41*fade,.24,0,t*8,1);
 }
}
// A shock front remains at the point of release. Converging flecks end at F127.
function lockLight(state,t){
 const {f,center:p,dt,opacity}=state;
 if(f<105)return;
 const form=g(f-JOIN,1.83),hold=gate(f,107,111,126.9,127.4),build=s(109,127,f)*s(128,127,f);
 const shot=f>=LAUNCH?exp(-dt*.516):0;
 const gain=.22*opacity+1.25*form+1.92*shot+.76*build;
 const core=1.-.31*build;
 flare(p,.203*core,.198*core,gain);flare(p,.41*core+.26*shot,.011,gain*1.11,1);
 flare(p,.33,.213,.108*gain,1);
 flare(p,.012,.267*core,gain*.54,1);
 if(hold>.01){
  for(let j=0;j<134;j++){
    let a=fract(t*1.89+rn(j*176)),ang=rn(j*117)*TAU;
    let dist=.034+(.33+.48*rn(j*47))*(1-a)**1.8;
    const dir=vec(cos(ang),sin(ang),.41*sin(j*47)).normalize();
    let at=p.clone().addScaledVector(dir,dist);
    flare(at,.006+.02*(1-a),.0013+.00155*rn(j+71),1.62*hold*s(0,.24,a)*s(1,.71,a),1,dir);
  }
  for(let k=0;k<4;k++){
   let a=(f-JOIN)/HOLD;
   let arcPts=Array.from({length:49},(_,j)=>{
    let u=j/48,ang=k*1.57+3.17*a+.966*u;
    let r=(.479-.411*a)*(.91+.17*u);
    return p.clone().add(vec(cos(ang)*r,sin(ang)*r,.048*sin(ang*3)));
   });
   filament(arcPts,.0044,.65*hold,.74,k%2,t,1);
  }
 }
 hotSparks(origin08,(f-JOIN)/60,941,Z,84,.87);
 if(f<LAUNCH)return;
 hotSparks(origin08,dt/60,391,Z,139,1.19);
 for(let k=0;k<144;k++){
  let a=fract(t*4.2+rn(k*41)),v=rn(k*83)*2-1;
  const pos=swordPoint(state,k%2,v,.255*(rn(k*215)-.5),.146+1.58*a);
  pos.y+=.063*a*sin(k);
  const size=.011+.055*rn(k*251);
  flare(pos,size,.0018+.0011*rn(k+412),opacity*state.flight*(1-a)*2.72,1,Z);
 }
}
// Distances are anchored to the ground. Only the revealed length changes
// between samples, which also makes reverse seeking deterministic.
function splitRail(point,side,t,state){
 const {f,dt,opacity}=state;
 const travel=point.z-landZ,fade=s(36,22,dt);
 if(travel<.005||fade<.001)return;
 const amp=opacity*s(landFrame,landFrame+1.5,f);
 const reach=Math.min(.96,travel);
 if(amp>.006){
   const strike=path(391+side,67,.05,t*23,x=>{
     const p=point.clone().addScaledVector(Z,-x*reach);
     p.x+=side*.126*sin(x*PI);
     p.y=.014+.094*sin(PI*x);return p;
   });
   for(const p of strike)p.y=Math.max(.009,p.y);
   arc(strike,181+side,.0056,.98*amp,4,t,.58,1);
 }
 for(let j=0;j<12;j++){
   const id=3874+j*127+side*264;
   const offset=.117+.354*j+.072*rn(id);
   const delta=travel-offset;
   if(delta<=0)break;
   const root=vec(point.x,.008,landZ+offset);
   const size=.121+rn(id+27)*.218;
   const branch=path(id,28,.046,0,x=>{
     const u=x*Math.min(1,delta/.218);
     return root.clone().add(vec(side*(j%3===1?-.64:1)*size*u,0,-u*(.11+.174*rn(id+8))));
   });
   for(const p of branch)p.y=.009;
   const age=Math.max(0,dt-(offset/SPEED+landFrame-LAUNCH));
   const k=fade*(.74*exp(-.17*age)+.17)*s(0,.068,delta);
   filament(branch,.0038,k,.87,1,id,1);
   flare(root,.084,.028,k,0,Z);
   if(age<15){
     const chip=branch[19].clone().addScaledVector(Y,Math.max(0,.023*age-.00154*age*age));
     chip.x+=.009*side*age;
     flare(chip,.021,.004,k*2.4,1,vec(.54*side,1.42-.19*age,-.21));
   }
 }
}
function scrape(state,t){
 const {dt,f,opacity}=state;
 if(f<=landFrame||dt>=36)return;
 const end=waveState(Math.min(f,147));
 const p=contact(end,0),q=contact(end,1);
 U.scorch.value.set(Math.min(p.x,q.x),Math.max(p.x,q.x),landZ,p.z);
 U.scarAge.value=dt;
 for(let i=0;i<2;i++){
   const point=i?p:q;
   splitRail(point,Math.sign(point.x),t,state);
   const en=s(landFrame,landFrame+1.3,f)*opacity;
   flare(point,.393,.144,1.31*en);
   flare(point,.446,.191,.62*en,1);
   if(en>.013){
    for(let k=0;k<84;k++){
      let seed=k*87.6+i*5051,time=fract(t*5.2+rn(seed+101));
      let d=dt/60;if(time*.12>d)continue;
      const pos=point.clone();
      const vel=vec((rn(seed+76)-.5)*.49,.025+.214*rn(seed),-.35-.59*rn(seed+99));
      pos.addScaledVector(vel,time);pos.y+=.012-.061*time*time;
      vel.y-=.122*time;
      let sz=.0017+.0021*rn(seed+77);
      flare(pos,.014+.036*rn(seed+33),sz,(1-time)*en*(3.8+rn(seed+98)*5.4),1,vel);
    }
   }
   for(let k=0;k<90;k++){
     const h=171.21*k+1519*i,startAt=landFrame-LAUNCH+16*rn(h);
     const d=(dt-startAt)/60;if(d<=0)continue;
     const pos=contact(waveState(LAUNCH+startAt),1-i);pos.y=.007;
     const sz=(.004+.024*rn(h+65)**2)*s(36,25,dt);
     pos.x+=(rn(h+19)-.5)*(.098+1.53*d);pos.z+=d*(.71+rn(h+98)*1.49);
     let height=(.44+rn(h+83)*2.09)*d-5.96*d*d;
     pos.y=Math.max(0,height)+sz*.49;
     const a=height>0?d:Math.min(d,(.44+rn(h+83)*2.09)/5.96);
     rubble.position.copy(pos);rubble.scale.set(sz,sz*(.53+.61*rn(h+7)),sz*1.26);
     rubble.rotation.set(h+17*a,rn(h+41)+a*29,h*.3-14*a);
     rubble.updateMatrix();
     const mesh=fragmentGroups[k%4];
     mesh.setMatrixAt(mesh.count++,rubble.matrix);
   }
 }
 for(let mesh of fragmentGroups){mesh.visible=mesh.count>0;mesh.instanceMatrix.needsUpdate=true}
}
function drawCross(m){
 let {f,t}=m;if(f<38)return;
 const st=waveState(f);
 pressureShape=st;
 if(f<END){
   const lit=.447+.224*g(f-JOIN,2.1)+.484*g(f-LAUNCH,1.83)+.126*st.flight;
   const retain=.53*g(f-48,6.1)+.031+.146*s(93,105,f);
   const power=st.opacity*mix(retain,lit,s(102,109,f));
   splitSeam(st,t);
   castEdge(st,0,power,s(39,54,f),t);
   castEdge(st,1,lit*st.opacity*s(99,108,f),s(99,109,f),t);
   converge(st,t);aftershock(st,t);
   blades08.flush();
   lockLight(st,t);
 }
 scrape(st,t);
}
return {buildEdges,waveState,swordPoint,contact,clearCross,drawCross,edges,origin08,JOIN,HOLD,LAUNCH,SPEED,END,get pressureShape(){return pressureShape}};
})();
'use strict';
// All effects use the original source frame. Pausing, reversing and jumping to a
// camera produce the same vortex, discharges and debris trajectories.
const bolts=[94,125,146,164,184,209].map((at,i)=>({at,angle:rad([162,12,202,29,148,333][i]),reach:[1.23,1.1,1.47,1.6,1.45,1.41][i],i}));
const waveClock=f=>Math.max(0,f-218)/60;
const hitPower=(f,b)=>f<b.at?0:(exp(-(f-b.at)*.465)+.58*g(f-b.at-3.43,.88));
function params(f){
 const w=gate(f,39,83,202,239),power=s(119,155,f)*s(225,194,f);
 const tipHeight=.61+1.78*s(42,94,f)+.755*s(119,162,f);
 const height=tipHeight*(1-.765*s(197,244,f));
 const width=.68+.354*s(40,103,f)+.094*power-.36*s(197,220,f)+.336*s(220,247,f);
 const k=Math.max(0,Math.min(424,f*2));
 const body=track[Math.floor(k)].body.clone().lerp(track[Math.ceil(k)].body,fract(k));
 const eye=vec(body.x*.44,.001,body.z+.008);
 const spin=-.084*(f-39)-1.69*s(122,188,f)-.49*s(192,222,f)-.805*s(212,239,f);
 let shock=waveClock(f),out=s(218,222,f)*s(258,223,f);
 return {f,eye,power,w,height,width,spin,shock,out};
}
function stormCover(){
 return Math.max(s(0,.14,U.cyclone.value.x),s(.005,.24,fogU.pulse.value.z));
}
function clearCyclone(){
 clearV4();fogU.charged.value=0;crescent.start();crescent.flush();U.cyclone.value.set(0,0,0,0);
 fogU.shape.value.set(0,0,0,0);fogU.pulse.value.set(0,0,0,0);
}
function tornado(m){
 const {f,t}=m,a=params(f);
 const {eye,power,w,height,width,spin,out,shock}=a;
 if(m.solo){
   for(let L of lamps)L.intensity=0;
   U.energy.value=0;U.leftTip.value.set(0,3,0);U.rightTip.value.set(0,3,0);
 }
 if(f<34||f>294)return;
 const strike=bolts.reduce((p,b)=>hitPower(f,b)>hitPower(f,p)?b:p,bolts[0]);
 let flash=hitPower(f,strike);
 if(!window.oldWave)flash*=.84;
 const contact=eye.clone().add(vec(cos(strike.angle)*strike.reach,.009,sin(strike.angle)*strike.reach));
 U.epic.value.copy(eye);U.wave.value=shock>0?shock:-8;
 U.flash.value=flash*.29+out*.48;U.throwLight.value=.16*w;
 lamps[4].position.copy(contact);lamps[4].position.y=.27;lamps[4].intensity=.36*flash;
 fogU.charged.value=window.oldWave?0:1;
 fogU.shape.value.set(height,width,power,w);fogU.pulse.value.set(w,flash,out,shock);
 fogU.hotPoint.value.copy(contact).sub(eye);fogU.solo.value=m.solo?1:0;
 fogU.swirl.value=-spin;fogU.liftClock.value=(f-42)/60;
 if(!m.solo)spinVolume(m,42,213,.88,10.3);
 U.cyclone.value.set(w,power,spin,flash);U.boltXZ.value.set(contact.x,contact.z);
 spiralFields(m,a);conduct(m,a);lightning(m,a);windFX(m,a);crescent.flush();
 if(!window.oldWave)stormV4(m,a);
}

// Coplanar crescent edges follow short sections of the wind, with a hot
// leading edge, a translucent wake and thinner, differently phased striations.
const crescent=strip(76000,noise+`
 void main(){
  float r=par.x,u=par.y;
  float silk=n(vec2(r*49.+u*4.,u*18.-tm*3.));
  float fibre=n(vec2(r*153.+u*11.,u*29.-tm*8.));
  float g=bell((r-.21+.028*(silk-.5))/.022);
  float thin=bell((r-.69-.03*(silk-.5))/.024);
  float grain=(.51+.49*silk+.16*fibre);
  vec3 edge=vec3(3.22,2.37,1.02)*exp(-r*12.)+vec3(.79,.351,.069)*g;
  vec3 c=(vec3(.685,.277,.039)*(.17+exp(-r*3.64))+vec3(.471,.22,.084)*thin)*grain+edge;
  c*=par.z*pow(max(0.,sin(u*3.14159)),.61)*(1.-smoothstep(.78,1.,r));
  gl_FragColor=vec4(c,1.);
 }`,10);
function funnel(a,h,theta,offset=0){
 const {height:H,eye,width,spin}=a;
 const flex=.032*sin(17*h+theta*3-spin*1.7)+.021*sin(31*h+theta*2-spin*2.33);
 const x=h*h*(.155*sin(h*5.9-spin*.162)+.124),z=h*h*.116*cos(h*6.8-spin*.17);
 const r=width*(.387+.36*h+1.024*h*h*h+.079*exp(-h*19))+offset+flex;
 return vec(eye.x+x+r*cos(theta),H*h,eye.z+z+r*sin(theta));
}
function facing(a,angle,h,solo){
 const d=cam.position.clone().sub(a.eye).normalize();
 const side=d.x*cos(angle)+d.z*sin(angle);
 return (.48+.52*s(-.84,.09,side))*(1-(solo?.05:.84)*s(.11,.84,side)*s(window.oldWave?1.53:2.03,window.oldWave?.64:1.09,h*a.height));
}
function spiralFields(m,a){
 const {t,f,solo}=m,{w,spin,power}=a;
 if(w<.002)return;
 for(let j=0;j<26;j++){
   const seed=j*23.13+42,heavy=j<9;
   const u=fract(rn(seed+33)+t*(.318+.097*rn(seed+8))),drift=heavy?.228:.164;
   const h0=-drift+(.999+drift*1.18)*u;
   const phase=spin*(.87+.22*rn(seed)) + rn(seed+11)*TAU;
   const span=(heavy?3.96:1.93)+rn(seed+26)*1.15,thick=(heavy?.109:.049)*(.69+.82*rn(seed+25));
   const offset=(heavy?.114:.23)+rn(seed+33)*.105;
   const steps=heavy?84:51;
   const pts=[],base=w*(heavy?.47:.242)*(.55+.44*rn(seed+21))*(.74+.39*power);
   for(let k=0;k<=steps;k++){
     const v=k/steps,h=h0+v*drift+.0126*sin(7*v+seed+t*5.5);
     const theta=phase-9.17*h0-span*v;
     const sh=s(0,.14,h)*s(1.032,.883,h);
     const scale=sin(PI*v)*sh;
     const strength=base*facing(a,theta,h,solo);
     const p=funnel(a,h,theta,offset);
     const q=funnel(a,h+.012*scale,theta+.04,offset-thick*scale*.39);
     q.y+=thick*scale;
     if(h>.008&&h<1.009)pts.push(p);
     crescent.pair(p,q,0,1,v,sh*strength);
   }
   crescent.close();
   if(pts.length>=9){
     const val=facing(a,phase-9.17*h0-span*.5,h0+.1,solo);
     filament(pts,(heavy?.005:.0022),base*val*.89,.72,j%3?1:0,t*14,1);
   }
 }
 // Keep the old orbit-only crescents solely for the V3 comparison.
 if(!window.oldWave)return;
 for(let j=0;j<8;j++){
   const seed=j*13+71,life=fract(.19*j+t*(.54+.15*rn(seed)));
   let burst=(j<4?1:power)*s(0,.189,life)*s(1,.806,life)*w;
   if(burst<.005)continue;
   const ht=.076+.699*life,phase=spin*(1.252+rn(seed)*.32)+j*2.4;
   let points=[],spine=[],glow=burst*(1.26+.341*power);
   for(let k=0;k<=58;k++){
     const u=k/58,r=sin(u*PI),theta=phase+u*(1.163+.801*rn(seed+1));
     let h=ht+.112*(1-u)+.037*r,base=.241+.111*r+.103*rn(seed+13);
     const p=funnel(a,h,theta,base),q=funnel(a,h-.051*r,theta+.092*r,base-.197*r);
     const v=facing(a,theta,h,solo);
     crescent.pair(p,q,0,1,u,glow*v);
     points.push(p);spine.push(q);
   }
   crescent.close();
   let en=glow*facing(a,phase+.72,ht+.056,solo);
   filament(points,.0085,en*.84,.69,0,t*19,1);filament(spine,.0023,en*.58,.12,1,t*14,1);
   flare(points[10],.147,.051,en*.326);
 }
}
function conduct(m,a){
 const {t,f,solo}=m,{w,spin,power,eye}=a;
 if(w<.001)return;
 for(let j=0;j<9;j++){
   let phase=j*1.483+spin*(.74+.154*rn(j*8));
   const clock=t*(2.644+.66*rn(j*17))+j*.78;
   const age=fract(clock),seed=j*92+Math.floor(clock)*11;
   const len=.167+.318*rn(seed+143),h0=.028+(.968-len)*rn(seed+12);
   const begin=phase-h0*8;
   const glow=w*(j<5?1:power)*s(0,.12,age)*s(1,.51,age)*(.56+.71*rn(seed+17));
   if(glow<.017)continue;
   const en=glow*facing(a,begin-len*3.6,h0+len*.5,solo);
   const ps=path(seed,103,.064+.056*rn(seed+54),t*9,u=>{
     let h=h0+u*len;
     return funnel(a,h,begin-u*len*7.1,.14+.041*sin(14*u+seed+t*9));
   },s(0,.201,age));
   arc(ps,seed,.0057+.0046*rn(seed+8),.734*en,6,t,-.27,1);
   flare(ps[68],.123,.098,en*.42);
 }
 if(!solo&&f>=55&&f<213){
   for(let sign of [-1,1]){
     let source=m.at(sign*tip),angle=Math.atan2(source.z-eye.z,source.x-eye.x);
     let idx=25+sign*172+Math.floor(f/5);
     const go=s(54,90,f)*s(212,191,f);
     const to=funnel(a,.69+.105*sin(t*6.1),angle-.962,.105);
     let pts=path(idx,78,.073,t*17,u=>source.clone().lerp(to,u).addScaledVector(vec(cos(angle),0,sin(angle)),sin(PI*u)*.248));
     arc(pts,idx,.0056,go*(.45+.26*sin(t*17+sign)**2),4,t,0,1);
     flare(source,.149,.092,.77*go);
   }
 }
}
function lightning(m,a){
 const {f,t}=m;
 for(const b of bolts){
   const dt=f-b.at;if(dt< -3.65||dt>26)continue;
   const seed=71+b.i*147,at=params(b.at),R=b.reach,angle=b.angle;
   const goal=at.eye.clone().add(vec(R*cos(angle),.008,R*sin(angle)));
   const grow=s(-3.65,.02,dt),en=dt<0?.32*grow:hitPower(f,b);
   if(en>.005){
     const side=b.i%2?1:-1;
     const make=u=>{
       let h=.889*(1-u);
       let th=angle+side*(1.136-1.054*u+.127*sin(u*7));
       const p=funnel(at,h,th,.091+.298*sin(u*PI));
       p.lerp(goal,s(.346,1,u));p.y=at.height*h+.009;
       return p;
     };
     let k=dt>2.88?seed+711:seed;
     const ps=path(k,184,.196,t*5.91,make,grow);
     for(let pt of ps)pt.y=Math.max(.01,pt.y);
     arc(ps,k,.018,en*1.35,10,t,-.753);
     filament(ps,.041,.187*en,.53,0,t*15);
     flare(ps[0],.452,.274,en*.87);
     flare(ps[84],.335,.196,en*.542);
     if(dt>=0){
       flare(goal,.629,.143,1.31*en);
       flare(goal,.32,.332,1.45*en);
       for(let j=0;j<5;j++){
         const s1=seed+16*j;
         const p=goal.clone().add(vec(.54*cos(s1),0,.54*sin(s1)));
         filament(path(s1,29,.055,t*9,u=>goal.clone().lerp(p,u)),.006,en*.81,1,1,t);
       }
     }
   }
   hotSparks(goal,dt/60,seed,vec(cos(angle),.4,sin(angle)),66,1.074);
 }
}



// Debris spirals inwards before taking off. At release each piece keeps its
// own tangent and vertical speed, then has a ballistic fall and two short bounces.
function loft(m,a){
 const {f,t}=m;
 if(f<35||f>293)return;
 const release=params(218);
 for(let i=0;i<248;i++){
   const seed=i*91.76+38,onset=35+rn(seed+87)*92,drop=211+rn(seed+142)*14.5;
   if(f<=onset)continue;
   const age=Math.min(f,drop)-onset,born=s(0,19,age);
   const type=rn(seed+17),peak=.128+2.25*type*type,sz=(.005+.033*rn(seed+27)**3)*born*s(293,269,f);
   const theta=TAU*rn(seed+44),v=.049+.049*rn(seed+25);
   const phi=theta-v*age;
   const radius=.407+(.352+peak*.298)*rn(seed+32)+.33*peak+(.519+.559*rn(seed+9))*s(47,2,age);
   const lift=peak*s(7,86+58*rn(seed+94),age),dt=Math.max(0,(f-drop)/60),up=.18+rn(seed+81)*.94;
   let y=lift+up*dt-4.905*dt*dt;
   const land=(up+Math.sqrt(up*up+19.62*lift))/9.81;
   if(dt>=land){
     let bounceTime=dt-land,jump=(9.81*land-up)*.279;
     for(let n=0;n<2&&bounceTime>2*jump/9.81;n++){bounceTime-=2*jump/9.81;jump*=.281}
     y=Math.max(0,jump*bounceTime-4.905*bounceTime*bounceTime);
     if(dt-land<.084){
       const e=(1-exp(-2.9*land))*.328;
       const px=release.eye.x+cos(phi)*radius+e*(sin(phi)*radius*v*60+cos(phi)*2.13);
       const pz=release.eye.z+sin(phi)*radius+e*(-cos(phi)*radius*v*60+sin(phi)*2.13);
       flare(vec(px,.012,pz),sz*3,sz*2,.169*s(.084,0,dt-land),4);
     }
   }
   const angle=phi;
   const move=(1-exp(-2.9*Math.min(dt,land+.125)))*.328;
   const p=(f<drop?a.eye:release.eye).clone().add(vec(cos(angle)*radius,sz+y,sin(angle)*radius));
   p.x+=move*(sin(angle)*radius*v*60+cos(angle)*2.13);p.z+=move*(-cos(angle)*radius*v*60+sin(angle)*2.13);
   const clock=(age/60+Math.min(dt,land+.15))*(3+6*rn(seed+11));
   debris.position.copy(p);debris.scale.set(sz*1.25,sz*.72,sz*(.6+rn(seed+43)));
   debris.rotation.set(.9*clock+seed,1.93*clock,seed-1.26*clock);debris.updateMatrix();
   const mesh=fragmentGroups[i%4];mesh.setMatrixAt(mesh.count++,debris.matrix);mesh.visible=true;
   if(i%4===0)flare(p,.076,.055,.051*born*s(274,214,f),4);
 }
 for(const mesh of fragmentGroups)mesh.instanceMatrix.needsUpdate=true;
}
function grit(m,a){
 const {t,f}=m,{w,spin,out,power,eye}=a;
 if(w<.008&&out<.003)return;
 for(let j=0;j<670;j++){
   const seed=j*7.31,h=fract(rn(seed+1)+(t-7.51)*(.24+.57*rn(seed+4)));
   const phase=TAU*rn(seed+3)+spin*(.68+.53*rn(seed))-h*4.1;
   const isDust=j%5===0,offset=rn(seed+42)*.539-.037;
   let p=funnel(a,h,phase,offset),force=w*s(0,.1,h)*s(1,.84,h);
   const vel=vec(sin(phase),.15+.372*rn(seed+24),-cos(phase));
   let sz=.0026+.0051*rn(seed+65)**2;
   if(isDust){
     p.y*=.31;
     flare(p,.109,.061,.059*force,4);
   }else{
     const l=rn(seed+71);
     flare(p,sz*(1.4+5*l),sz*.73,force*(.137+1.58*l**2)*(1+.33*power),1,vel);
   }
 }
 for(let j=0;j<9;j++){
   let rad=.403+.815*rn(j+61),age=fract(t*.93+j*.43),ph=j*.91+spin;
   const en=w*(.14+.27*power)*s(0,.13,age)*s(1,.33,age);
   const arr=path(71*j,51,.033,t*14,u=>{
     let an=ph+u*1.87,r=rad+.074*sin(u*8+ph);
     return eye.clone().add(vec(cos(an)*r,.012+.016*sin(PI*u),sin(an)*r));
   });
   filament(arr,.0039,en,.929,1,ph,1);
 }
 // Burst of loose dirt under each planted foot, following the source clip.
 for(const [b,side] of [[102,1],[162,0]]){
   const dt=(f-b)/60;if(dt<0||dt>.39)continue;
   const base=track[b*2].feet[side];
   for(let j=0;j<43;j++){
     const ang=rn(j+128)*TAU,dist=dt*(.533+1.39*rn(j+16));
     const at=vec(base.x+dist*cos(ang),.031+.223*sin(PI*dt/.4)*rn(13*j),base.z+dist*sin(ang));
     flare(at,.125,.077,.069*s(.39,0,dt),4);
   }
 }
}
// The ground shock is delayed six frames after the weapon has come to rest.
function scatter(m,a){
 const {f,t}=m,{eye}=a,dt=f-218;
 if(dt<0||dt>53)return;
 const front=.47+dt*.089;
 const kick=exp(-dt*.284),gain=s(44,4,dt);
 flare(eye.clone().addScaledVector(Y,.121),1.28,.118,kick*1.41,1);
 for(let j=0;j<11;j++){
   let key=123+j*13,R=front*(.829+.191*rn(key+134)),theta=j*TAU/11-dt*.043;
   let arcpath=path(key,49,.032+.039*rn(key),t*11,u=>{
     const angle=theta+u*.713,r=R+.092*sin(u*3.4+key);
     return eye.clone().add(vec(r*cos(angle),.043+.121*sin(u*PI)*rn(key+14),r*sin(angle)));
   });
   for(const p of arcpath)p.y=Math.max(.012,p.y);
   filament(arcpath,.011,gain*.93,.862,j%2,t,1);
   for(let k=0;k<18;k++){
     let a=theta+k*.032,seed=key+k*42,dx=cos(a),dz=sin(a);
     let r=front*(.68+.592*rn(seed+9)),h=(.33+.668*rn(seed+61))*Math.max(0,dt*.058-dt*dt*.00186);
     let p=eye.clone().add(vec(r*dx,.018+h,r*dz));
     flare(p,.084,.0042,gain*(.28+rn(seed)*1.67),1,vec(dx,.43-.032*dt,dz));
     if(k%3===0)flare(p,.163,.123,.079*gain,4);
   }
 }
}
function windFX(m,a){loft(m,a);grit(m,a);scatter(m,a)}

const moonFaces=strip(28000,noise+`
void main(){
 float r=par.x,u=par.y,h=max(0.,sin(3.1415926*u));
 float jitter=n(vec2(u*12.,73.*r+tm*6.));
 float grain=n(vec2(r*19.,u*6.-tm*4.));
 float l=bell((r-.21-.028*grain)*42.);
 float flow=.45+.55*pow(max(.0,sin(u*4.3+tm*14.)),3.);
 vec3 hot=vec3(7.8,7.65,6.92)*bell(r*5.2)+vec3(2.96,2.23,1.29)*l;
 vec3 tint=vec3(1.87,.542,.038)*(exp(-r*2.81)+.041);
 vec3 c=hot+tint*(.55+.54*jitter+.31*flow);
 if(par.w>1.5)c=vec3(.673,.282,.041)*(.58+.87*grain)*exp(-r*4.9);
 float w=par.z*pow(h,.47)*(1.-smoothstep(.74,1.,r));
 float cover=par.w<.5?min(.89,w*1.34)*smoothstep(.08,.42,r):0.;
 gl_FragColor=vec4(c*w,cover);
}`,16,true);
const streams=[];
function clearV4(){
 streams.length=0;
 moonFaces.start();moonFaces.flush();
}
// Launch times are in source frames. Staggered releases keep the eye clear.
// Each shot locks onto the world-space rim at release, independent of camera
// and of the continuing advance or collapse of the tornado.
const shotFrames=[66,74,82,90,98,106,114,122,128,133,138,
                  142,146,150,154,158,162,166,170,174,178,182,186,190,
                  194,198,202,206,210,214];
const windup=8, flight=20;
const lastBurst=218, fanBlades=8;
// The stopping sword breaks the compressed foot of the funnel into eight
// low blades. Jitter within sectors keeps a gap between neighbouring arcs.
function burstBlade(i){
 const center=params(lastBurst).eye;
 const group=window.bladeSeed||0,seed=group*.04389+902.13*i+1382.183;
 const u=k=>rn(seed+k*11.95);
 const az=TAU*(rn(894.734+group*.012)+(i+.35*(u(0)-.5))/fanBlades);
 const pitch=.002+.046*u(1),speed=.231+.047*u(2);
 const dir=vec(cos(az),pitch,sin(az)).normalize();
 const origin=center.clone().addScaledVector(dir,.55+.063*u(3));
 origin.y=.424+.109*u(4);
 const turn=u(5)<.5?-1:1;
 return {at:lastBurst,origin,center,dir,speed,turn,pitch,spin:0,id:seed,
  bank:turn*(1.15+.325*u(6)),roll:turn*(.15+.19*u(7)),
  scale:1.067+.239*u(8),offset:1.06+.105*u(9),burst:true};
}
function bladeShot(index){
 if(index>=shotFrames.length)return burstBlade(index-shotFrames.length);
 const at=shotFrames[index],storm=params(at);
 const group=window.bladeSeed||0,seed=group*.01319+173.219*index+52.47;
 const u=k=>rn(seed+k*17.51);
 // Distribute successive shots around the circle with a random angular
 // offset per shot. A new seed rotates the entire spread as well.
 const angle=TAU*(rn(13.57+group*.47)+index*.38196601125+.141*(u(0)-.5));
 const level=Math.min(.76,Math.max(.60/storm.height,.167+.513*u(1)));
 const origin=funnel(storm,level,angle,.208+.113*u(2));
 const radius=origin.clone().sub(storm.eye).setY(0);
 const turn=u(3)>.5?1:-1;
 const bearing=Math.atan2(radius.z,radius.x)+turn*(.047+.135*u(4));
 const speed=.227+.087*u(5);
 const pitch=Math.max((.42-origin.y)/(speed*flight),u(6)*.208-.097);
 const dir=vec(cos(bearing),pitch,sin(bearing)).normalize();
 return {at,origin,center:storm.eye,dir,speed,turn,spin:.197+.1*u(7),
         bank:(u(8)-.5)*2.55,roll:turn*(.18+.48*u(9)),pitch,
         scale:.84+.37*u(10),offset:.88+.24*u(11),id:seed};
}
function shotAt(c,dt){
 // Short curved lead-in. Its tangential velocity reaches zero at release,
 // leaving just the outward velocity. No homing or wraparound after launch.
 if(dt<0){
    const phase=c.turn*c.spin*dt*dt/(2.1-dt);
    const q=c.origin.clone().sub(c.center);
    const dr=.21*(exp(dt/2)-1);
    q.addScaledVector(c.dir,dr).applyAxisAngle(Y,phase);
    q.y-=.095*s(0,-windup,dt);
    return q.add(c.center);
 }
 // Integral of a smooth speed ramp from .105 m/frame to cruise.
 const d=c.speed*dt-(c.speed-.105)*2.1*(1-exp(-dt/2.1));
 return c.origin.clone().addScaledVector(c.dir,d);
}
function moonBasis(c,dt){
 const p=shotAt(c,dt);
 const dir=dt>=0?c.dir:shotAt(c,dt+.045).sub(shotAt(c,dt-.045)).normalize();
 const side=vec().crossVectors(Y,dir).normalize();
 const up=vec().crossVectors(dir,side).normalize();
 const bank=c.bank+c.roll*(s(-windup,flight,dt)-.5);
 const wing=up.multiplyScalar(cos(bank)).addScaledVector(side,sin(bank)).normalize();
 const normal=vec().crossVectors(dir,wing).normalize();
 const reach=Math.min(c.scale*(c.burst?.145+.351*s(-1,6,dt):.317+.236*s(-4,5,dt)),(p.y-.04)/(.18+abs(wing.y)+.87*abs(dir.y)));
 const point=(u,depth=0,edge=0)=>p.clone().addScaledVector(wing,u*reach)
   .addScaledVector(dir,-reach*(.818*u*u+depth*(1-u*u)))
   .addScaledVector(normal,reach*(.118*(1-u*u)+edge*(1-u*u)));
 return {point,p,dir,wing,reach};
}
function freeCrescents(m,a){
 const {f,t}=m;
 for(let i=0;i<shotFrames.length+fanBlades;i++){
   const burst=i>=shotFrames.length;
   const dt=f-(burst?lastBurst:shotFrames[i]);
   if(burst&&dt<0)continue;
   if(dt<=-windup||dt>=flight)continue;
   const c=bladeShot(i);
   const {point,p,dir,wing,reach}=moonBasis(c,dt);
   const side=cam.position.clone().sub(a.eye).normalize().dot(p.clone().sub(a.eye).setY(0).normalize());
   const visible=.76+.24*s(-.82,.36,side);
   const fade=s(-windup,-2,dt)*s(flight,14,dt);
   const grow=burst?s(-.15,3.8,dt):1;
   const en=fade*(.72+.28*s(-3,1,dt))*c.offset*visible*grow;
   const hot=burst||i%5===2;
   streams.push({index:i,burst,dt,speed:c.speed,tilt:c.bank,pitch:c.pitch,brightness:en,position:p});
   if(en<.004)continue;
   if(dt>=0&&dt<6){
     const kick=exp(-dt*.53)*en;
     flare(c.origin,.21,.084,kick,0,dir);
     hotSparks(c.origin,dt/60,c.id,c.dir.clone(),10,.42);
   }
   const crest=[],back=[];
   const count=54;
   for(let j=0;j<=count;j++){
      const v=j/count,x=v*2-1;
      const lead=point(x),inner=point(x,.422+.036*sin(8*v+t*7.1),.056);
      crest.push(lead);back.push(inner);
      moonFaces.pair(lead,inner,0,1,v,en*.89,0);
   }
   moonFaces.close();
   for(let j=0;j<=count;j++){
      let v=j/count,x=v*2-1;
      moonFaces.pair(crest[j],point(x,.307,-.103),0,1,v,.57*en,1);
   }
   moonFaces.close();
   filament(crest,.0092*c.scale,en,.061,-1,t*12,1);
   filament(back,.0029,.614*en,.147,1,t*13,1);
   const flicker=path(c.id+Math.floor(dt*.24),54,.018,t*24,v=>point(v*2-1,.189,.067));
   filament(flicker,.0028,.544*en,.21,-1,t,1);
   flare(p,.139,.042,en*.69,0,wing);
   const caps=[[],[]];
   for(let n=0;n<=18;n++){
     const v=n/18;
     const hist=moonBasis(c,Math.max(burst?0:-windup,dt-(2.6+4.2*s(-1,6,dt))*v));
     let left=hist.point(-.83+.47*v,.062),right=hist.point(.83-.47*v,.062);
     moonFaces.pair(left,right,.0,1.,.5,en*.286*(1-v)**1.6,2);
     caps[0].push(left);caps[1].push(right);
   }
   moonFaces.close();
   for(const line of caps)filament(line,.0041,en*.43,1,1,t,1);
   // A leader races over the convex side. Two short broken streams cling to
   // the tips, staying behind the moving edge even during the bank.
   if(dt>=0){
     const power=en*s(0,3,dt)*(hot?.94:.62);
     for(let j=0;j<2;j++){
       const wingtip=crest[j?count:0];
       const tail=caps[j].at(-1);
       const key=c.id+719*j+Math.floor(dt*.31);
       const rip=path(key,43,.037+.024*(+hot),t*18,u=>{
          const q=wingtip.clone().lerp(tail,u);
          q.addScaledVector(wing,(j?1:-1)*reach*sin(u*PI)*.233);
          q.y=Math.max(.025,q.y);
          return q;
       });
       filament(rip,hot?.0049:.0036,power,.85,0,t*8,1);
       if(hot)flare(wingtip,.093,.027,power*.55,0,dir);
     }
     if(burst)skimBurst(c,dt,p,en);
   }
   for(let k=0;k<12;k++){
     let ratio=fract(t*3.83+rn(c.id+39*k)),v=rn(c.id+k*173)*1.86-.93;
     let q=point(v,.26).addScaledVector(dir,-ratio*reach*(1.32+1.38*s(-1,6,dt)));
     q.y+=.069*sin(13*v+dt*.2)*ratio;
     flare(q,.017+.049*ratio,.0024,en*(1-ratio)*1.056,1,dir);
   }
 }
 moonFaces.flush();
}
// Current crawls around the rim and down the flanks between the six heavy
// strikes. Several branches share one leader for a few frames before fading.
function goldBranch(line,seed,thick,light,time,count=6){
 if(light<.013)return;
 filament(line,thick,light,.23,-1,time*13,1);
 filament(line,thick*2.75,.102*light,.29,1,time,1);
 const length=line[0].distanceTo(line.at(-1));
 for(let i=0;i<count;i++){
   const k=seed+i*158.17,at=2+Math.floor((line.length-6)*(.05+.84*rn(k+7)));
   const p=line[at],along=line[at+2].clone().sub(line[at-2]).normalize();
   const q=vec(rn(k+19)-.5,rn(k+14)-.65,rn(k+91)-.5).normalize().addScaledVector(along,.457);
   let to=p.clone().addScaledVector(q,Math.min(.57,length*(.11+.28*rn(k+13))));
   to.y=Math.max(.02,to.y);
   fork(p,to,k,thick*(.31+.22*rn(k+2)),light*.73,time,+(i<3));
 }
}
function ionStorm(m,a){
 const {f,t}=m,{w,power,spin}=a;
 if(w<.004)return;
 // A winding discharge in the upper cloud. Independent arc lifetimes
 // keep dark gaps around the wall even as the charge builds.
 for(let j=0;j<8;j++){
   const clock=(f-47)*(.060+.031*rn(j+31))+rn(j+53);
   const frac=fract(clock),seed=j*71+Math.floor(clock)*274.91;
   const gain=w*(j<5?.84:power)*s(0,.107,frac)*s(.985,.24,frac)*(.72+.34*rn(seed+92));
   if(gain<.015)continue;
   const crown=j%2===0;
   const start=crown?(.70+.187*rn(seed+11)):(.18+.247*rn(seed+9));
   const span=crown?.049+.082*rn(seed+18):.297+.218*rn(seed+88);
   const base=spin*.82+rn(seed+21)*TAU;
   const angle=crown?1.37+.96*rn(seed+113):.52+1.053*rn(seed+54);
   const winding=rn(seed+66)<.55?-1:1;
   const discharge=path(seed,101,crown?.091:.121,t*10.6,v=>{
      const h=start+span*v+.028*sin(9*v+seed);
      return funnel(a,h,base+winding*angle*v,.134+.081*sin(PI*v));
   },s(0,.135,frac));
   const head=discharge.at(-1);
   const attenuation=crown?1.10:.49+.51*facing(a,base+angle*winding*.46,start+.17,m.solo);
   goldBranch(discharge,seed,crown?.0102:.0113,gain*attenuation,t,5);
   flare(head,.124,.095,.57*gain);
 }
 for(let b of bolts){
   const age=f-b.at;
   if(age< -2.5||age>12)continue;
   const at=params(b.at);
   for(let j=0;j<3;j++){
     let side=(b.i%2?-1:1)*(j===1?-1:1);
     const key=716+b.i*61+j*314,delta=age-j*.91;
     let glow=delta<0?.182*s(-2.5,0,delta):exp(-delta*.27)+.311*g(delta-4,1.14);
     if(glow<.023)continue;
     const factor=j===0?.87:j===1?.635:.541;
     const high=j===0?.923:.721+rn(key+23)*.139;
     let th=b.angle+side*(j===0?2.94:.584+.411*rn(key+31));
     const extent=(j===0?1.19:.83+.38*rn(key+45))*b.reach;
     const landing=at.eye.clone().add(vec(cos(th)*extent,.017,sin(th)*extent));
     const pts=path(key+(delta>3.28?233:0),151,.15+.062*rn(key),t*9,u=>{
       let angle=th+side*(1-u)*.73+.056*sin(u*10+key);
       let top=funnel(at,high*(1-u),angle,.073+.21*sin(PI*u));
       top.lerp(landing,s(.19,1,u));top.y=.014+at.height*high*(1-u);
       return top;
     },s(-2.5,0,delta));
     for(let p of pts)p.y=Math.max(p.y,.011);
     goldBranch(pts,key,.0127*factor,glow*factor,t,8);
     if(delta>=0){
       flare(landing,.34,.132,glow*factor*1.16);
       hotSparks(landing,delta/60,key,vec(cos(th),.54,sin(th)),36,.627);
     }
   }
 }
}
function stormV4(m,a){
 groundLeaders(m,a);
 vortexBreak(m,a);
 freeCrescents(m,a);
 ionStorm(m,a);
}

// Strike scars stay on the floor, independently of the advancing eye.
// Their outer branches burn down while the next column is forming.
function groundLeaders(m,a){
 const {t,f}=m;
 for(const bolt of bolts){
   const d=f-bolt.at;
   if(d<0||d>=44)continue;
   const start=params(bolt.at).eye.clone();
   const radial=vec(cos(bolt.angle),0,sin(bolt.angle));
   start.addScaledVector(radial,bolt.reach);start.y=.013;
   const cool=s(44,13,d),w=exp(-d*.132)+.48*g(d-4.3,1.7)+.14;
   for(const i of [-1,0,1]){
     const seed=421+173*bolt.i+i*83.2;
     const bend=i*(.81+.36*rn(seed+7)),reach=(i===0?.83:.55)+.32*rn(seed);
     const p=path(seed,62,.083,0,u=>{
       const r=radial.clone().applyAxisAngle(Y,bend+.31*u*(i||1));
       return start.clone().addScaledVector(r,u*reach);
     },s(0,4.3,d));
     for(const q of p)q.y=.008;
     const split=p[25].clone().addScaledVector(radial.clone().applyAxisAngle(Y,bend-.96),.32);
     const side=path(seed+77,23,.033,0,u=>p[25].clone().lerp(split,u),s(2,6,d));
     for(const q of side)q.y=.007;
     filament(p,.0058,w*cool,.81,0,t*9);
     filament(p,.022,w*cool*.137,.76,1,t*9);
     filament(side,.0029,w*cool*.74,.86,1,t);
     flare(p.at(-1),.094,.029,s(11,4,d)*.83);
   }
 }
}
// A thin, broken band at the base gathers as the sword brakes. Above it
// the remaining helical strands drain down from the crown into the ring.
function vortexBreak(m,a){
 const {t,f,solo}=m;
 if(f<193||f>237)return;
 const k=gate(f,193,210,217,225),shrink=s(197,217,f);
 const base=params(212).eye;
 const center=base.clone().lerp(a.eye,1-shrink);
 for(let i=0;i<fanBlades;i++){
   const c=burstBlade(i),seed=c.id;
   const az=Math.atan2(c.dir.z,c.dir.x);
   const anchor=az+1.36*(1-shrink);
   const radius=mix(1.35,.567,shrink);
   const ring=path(seed+778,61,.023,t*5,u=>{
     const angle=anchor+u*.67;
     const r=radius+.129*sin(u*PI)+.018*sin(26*u+seed);
     const p=center.clone().add(vec(r*cos(angle),.031+.106*(1-u),r*sin(angle)));
     return p;
   });
   for(const p of ring)p.y=Math.max(p.y,.012);
   filament(ring,.0065,k,.92,0,t*13);
   const feed=k*s(221,216,f);
   if(feed>.001&&i%2===0){
     const line=path(seed,97,.073,t*10,u=>{
       const h=(1-u)*(.64+.282*rn(seed))*(1-.88*s(211,219,f));
       const top=funnel(a,h,anchor-h*3.8,.114);
       return top.lerp(ring[0],s(.52,1,u));
     });
     for(const p of line)p.y=Math.max(.014,p.y);
     goldBranch(line,seed,.008,feed*(.35+.45*facing(a,anchor,.32,solo)),t,3);
   }
   const d=f-lastBurst;
   if(d<0)continue;
   // Shock moves out in separate curved tongues, along the chosen bearings.
   const head=.54+.124*d,light=.72*s(19,5,d);
   const stripPts=path(seed+412,59,.033,t*8,u=>{
     const rad=head*(1-.127*(2*u-1)**2);
     const angle=az+(u-.5)*.64;
     return center.clone().add(vec(cos(angle)*rad,.042+.082*sin(PI*u),sin(angle)*rad));
   });
   filament(stripPts,.008,light*.82,.27,1,t,1);
   if(d<8){
     const jolt=path(seed+87,55,.038,t*9,u=>ring[0].clone().lerp(shotAt(c,d),u));
     filament(jolt,.0058,exp(-d*.28),.38,0,t,1);
   }
 }
}
// A ground wake projected along the launch bearing. Streaks and sparks
// remain attached to the moving air cushion, never to the camera.
function skimBurst(c,dt,p,en){
 const dir=c.dir;
 const left=vec(-dir.z,0,dir.x);
 const lip=p.clone().setY(.012);
 const trail=shotAt(c,Math.max(0,dt-6)).setY(.01);
 const k=.73*en*s(0,4,dt)*s(19,11,dt);
 if(k<.001)return;
 for(const sign of [-1,1]){
   const stroke=path(c.id+55*sign,43,.023,0,u=>{
     const q=lip.clone().lerp(trail,u);
     return q.addScaledVector(left,sign*(.015+.19*u));
   });
   for(const q of stroke)q.y=.009;
   filament(stroke,.004,k*.76,.88,1,0,1);
 }
 flare(lip,.312,.068,k*.482,4);
 for(let i=0;i<24;i++){
   const seed=i*37+c.id*9;
   const phase=fract(dt*.118+rn(seed)),side=rn(seed+1)-.5;
   const q=lip.clone().lerp(trail,phase);
   q.addScaledVector(left,side*(.16+.49*phase));
   q.y+=.21*rn(seed+4)*sin(PI*phase);
   flare(q,.058,.0021,1.24*k*(1-phase),1,dir);
   if(i%5===0)flare(q,.189,.074,.067*k*(1-phase),4);
 }
}

function post(fragment,uniforms){
 return new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:'varying vec2 v;\n'+fragment});
}
const windTex=(()=>{
 const n=64,data=new Uint8Array(n**3);
 for(let i=0;i<data.length;i++)data[i]=Math.floor(256*rn(117.6+i*.81));
 const tex=new T.Data3DTexture(data,n,n,n);
 tex.format=T.RedFormat;tex.magFilter=tex.minFilter=T.LinearFilter;
 tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;tex.unpackAlignment=1;tex.needsUpdate=true;return tex;
})();
const fogU={...U,posCam:un(vec()),invVP:un(new M()),shape:un(new T.Vector4()),pulse:un(new T.Vector4()),windTex:un(windTex),
 rawZ:un(null),charged:un(0),solo:un(0),swirl:un(0),liftClock:un(0),hotPoint:un(vec())};
const windVolume=post(noise+`
uniform sampler2D rawZ;
uniform highp sampler3D windTex;
uniform mat4 invVP;
uniform vec3 posCam,hotPoint;
uniform float charged,solo,swirl,liftClock;
uniform vec4 shape,pulse;
float grain3(vec3 q){return texture(windTex,q*.015625).r;}
float turb(vec3 p){
 float f=.545*grain3(p);
 f+=.274*grain3(p*2.04+2.6);
 f+=.131*grain3(p*4.17-1.9);
 f+=.05*grain3(p*9.33+4.4);
 return f;
}
vec2 rot2(vec2 v,float a){return vec2(v.x*cos(a)-v.y*sin(a),v.x*sin(a)+v.y*cos(a));}
void main(){
 float groundZ=texture2D(rawZ,v).x;
 vec4 p=invVP*vec4(v*2.-1.,groundZ*2.-1.,1.);
 vec3 span=p.xyz/p.w-posCam;
 vec3 dir=normalize(span),camP=posCam-epic;
 float H=shape.x,wide=shape.y,power=shape.z,fade=shape.w;
 vec3 dim=vec3(2.42+1.15*pulse.w,H*.58,2.42+1.15*pulse.w);
 vec3 start=camP-vec3(0.,dim.y,0.);
 vec3 a=(-dim-start)/dir,b=(dim-start)/dir;
 vec3 lo=min(a,b),hi=max(a,b);
 float from=max(max(max(lo.x,lo.y),lo.z),.0),to=min(min(min(hi.x,hi.y),hi.z),length(span));
 if(to<=from){gl_FragColor=vec4(0.);return;}
 const int STEPS=${cinema?62:44};
 float ds=(to-from)/float(STEPS);
 float t=from+ds*hash(gl_FragCoord.xy);
 vec3 rgb=vec3(0.);
 float transmission=1.;
 vec2 front=normalize(camP.xz+vec2(.00001));
 for(int i=0;i<STEPS;i++){
  vec3 q=camP+dir*t;t+=ds;
  float h=q.y/H;
  vec2 c=vec2(.155*sin(5.9*h+swirl*.162)+.124,.116*cos(6.8*h+swirl*.17))*h*h;
  vec2 x=q.xz-c;
  float r=length(x);
  float base=wide*(.387+.36*h+1.024*h*h*h+.079*exp(-h*19.));
  if(h>1.105||r>base+.74+.86*exp(-10.*h)+1.85*pulse.w)continue;
  vec2 unit=x/(r+.001);
  float frontFace=smoothstep(-.1,.62,dot(front,unit))*(1.-solo);
  float vent=1.-frontFace*.959*(1.-smoothstep(1.054,1.54,q.y));
  float turn=swirl*.56+h*4.12;
  vec2 xy=rot2(x,turn);
  float textureY=q.y*3.7-liftClock*1.42;
  float eddy=grain3(vec3(xy*2.7,textureY*.62));
  vec2 whirl=rot2(unit,swirl+h*8.44+1.68*(eddy-.5));
  float air=turb(vec3(xy*3.74+eddy*2.4,textureY*1.23+1.37*eddy));
  float stream=whirl.x*whirl.y*1.36+.36*whirl.y;
  float tube=base+(.14+.21*h)*(eddy-.5)+.078*stream;
  float dist=r-tube;
  float sheets=sin(26.*h+2.17*swirl+4.*air+atan(x.y,x.x)*3.);
  float rippled=abs(dist+.061*sheets+(.54+.23*h)*(air-.5));
  float skirt=bell(rippled/(.133+.138*h));
  float guide=smoothstep(.19,.6,air+.072*stream);
  float spine=bell((dist+.17*(eddy-.54))/(.057+.081*h))*smoothstep(.0,.98,stream);
  float top=smoothstep(.59,.91,h);
  float peak=1.-smoothstep(.88,1.044,h+.187*(air-.51)+.036*whirl.y);
  float mass=(skirt*(.83+.23*top)+.21*spine)*peak*(.17+1.28*guide);
  float capR=(r-wide*1.21)*2.16;
  float crown=1.-smoothstep(.23,.74,abs(capR)*.39+abs(h-.868)*3.35+(air-.47)*1.59);
  crown*=smoothstep(.57,.79,h)*peak;
  float foot=bell(q.y/.145)*bell((r-.664*wide)/.443)*smoothstep(.23,.74,air);
  float spray=bell((r-pulse.w*3.27-.31)/.324)*bell(q.y/.223)*pulse.z*air;
  float density=(mass*2.16+crown*1.52+foot*4.2)*fade*vent+spray*4.;
  if(density<.008)continue;
  float arc=bell((r-base)*6.5)*pow(max(.0,.64+.36*sheets),6.);
  float charge=.039*spine+.087*arc+.096*max(.0,stream)*skirt;
  float lightning=pulse.y*bell(length(q.xz-hotPoint.xz)*1.19);
  float detail=grain3(vec3(xy*16.,textureY*5.3)+eddy);
  float scatter=max(0.,(1.-air)*1.9-.541+.382*(detail-.5));
  vec3 smoke=mix(vec3(.018,.012,.009),vec3(.439,.183,.032),scatter*scatter);
  smoke+=vec3(.37,.16,.029)*crown*scatter;
  smoke+=vec3(1.,.427,.057)*charge*(.73+1.22*power);
  smoke+=vec3(1.,.71,.31)*(.128*pulse.y+1.36*lightning)*(.167+scatter);
  smoke+=vec3(.58,.324,.117)*spray;
  if(charged>.5){
   // Cut gaps between the outer wind sheets. The foreground remains thin
   // up to the moving sword, while the unlit rear wall holds its silhouette.
   float vane=.5+.5*sin(33.*h+2.22*swirl+atan(x.y,x.x)*3.+air*3.1+eddy);
   float gap=smoothstep(.23,.85,vane);
   float wall=smoothstep(.12,.43,h)*(1.-smoothstep(.86,1.,h));
   density*=mix(1.,.31+.93*gap,wall)*mix(1.,.47,frontFace*(1.-smoothstep(1.39,2.25,q.y)));
   float cut=bell((vane-.865)*12.)*skirt*wall;
   smoke*=vec3(.83,.76,.68)+vec3(.21,.19,.16)*gap;
   smoke+=vec3(.64,.257,.04)*cut*(.35+power);
   smoke+=vec3(.044,.044,.047)*peak*skirt*(1.-gap);
  }
  float da=1.-exp(-density*ds);
  rgb+=transmission*da*smoke;
  transmission*=1.-da;
  if(transmission<.021)break;
 }
 gl_FragColor=vec4(rgb,1.-transmission);
}`,fogU);
const stream=Array.from({length:30},()=>new T.Vector4());
const windU={...U,isBlade:un(0),pathUV:un(stream),push:un(new T.Vector2()),phaseAir:un(0)};
const pressure=post(noise+`
uniform int isBlade;uniform vec4 pathUV[30];uniform vec2 push; uniform float phaseAir;
const vec2 ar=vec2(1.7777778,1.);
void main(){
 vec2 coord=v*ar;
 float f=100.,a=0.,side=1.;
 vec2 norm=vec2(0.);
 for(int i=0;i<29;i++){
  if(isBlade==1&&i>=14)break;
  if(i==14)continue;
  vec4 p=pathUV[i],q=pathUV[i+1];
  vec2 A=p.xy*ar,B=q.xy*ar,ab=B-A;
  float h=sat(dot(coord-A,ab)/max(dot(ab,ab),.0000001));
  vec2 rel=coord-A-h*ab;
  float len=dot(rel,rel);
  if(len<f){
   f=len;a=(float(i<15?i:i-15)+h)*.07142857;
   norm=normalize(mix(p.zw,q.zw,h)+vec2(1.e-5));
   side=sign(dot(rel,norm));
  }
 }
 float m=sqrt(f)*side;
 float strength=motion*(isBlade>0?(.79+.21*sin(a*3.14))*(1.-smoothstep(.36,.53,abs(a-.5))):(1.-smoothstep(.15,1.,a)));
 float front=isBlade>0?abs(m)-.043:m-(.036+.075*a);
 float envelope=exp(-sq(((isBlade>0?abs(m):m)-.038)*6.9));
 vec2 offset=vec2(0.);float mist=0.,rim=0.;
 if(strength>.0&&envelope>.003){
  float turb=fb(coord*vec2(9.,12.)+tm*1.76);
  float fine=n(coord*77.+vec2(2.,1.)*tm*5.);
  float d=front+(turb-.45)*.057;
  float waveA=bell(d/.021)-.48*bell((d-.028)/.027);
  float waveB=bell((d-.038)/.003);
  offset=norm*(isBlade>0?side:1.)*strength*((.015+(fine-.5)*.007)*waveA+.011*waveB+.0075*envelope*(turb-.32));
  mist=strength*(.23+turb)*(.67*bell((d+.014)/.026)+.47*bell((d-.03)/.012));
  rim=strength*bell(d/.0042)*turb;
 }
 if(phaseAir>0.&&phaseAir<1.){
  vec2 x=coord-push*ar;
  float dist=length(x);
  float weight=1.-smoothstep(.065,isBlade>0?.345:.58,phaseAir);
  float diff=dist-(.036+phaseAir*1.76);
  offset+=normalize(x+.00001)*weight*.039*(bell(diff/.036)-.47*bell((diff+.043)/.04));
  rim+=weight*(isBlade>0?.31:.48)*bell(diff/.009);mist+=(isBlade>0?.24:.4)*bell(diff/.044)*weight;
 }
 gl_FragColor=vec4(offset/ar,mist,rim);
}`,windU);
function cameraPressure(t){
 if(cut===8)return cyclonePressure(t);
 const cross=cut===7?crossFX.pressureShape:null;
 const dual=cross&&cross.f>=crossFX.JOIN&&cross.f<crossFX.END;
 const shape=dual?cross:cut===1?pressureShape:null;
 const wave=shape?shape.dt/60:U.wave.value-.15;
 let active=fxOn&&(!!shape||burstLevel(t)>.03||wave>0&&wave<.65);
 if(!active)return;
 windU.isBlade.value=dual?2:+!!shape;
 U.motion.value=shape?(.53+.89*shape.flight)*shape.opacity*(dual?1:shape.refraction):burstLevel(t)*.76;
 const origin=(dual?crossFX.origin08:shape?shape.origin:slag).clone().project(cam);
 windU.push.value.set(.5+.5*origin.x,.5+.5*origin.y);
 windU.phaseAir.value=wave;
 for(let i=0;i<15;i++){
   let k=i/14,p=pose(t-k*.154);
   let center=p.p.clone().project(cam);
   for(let j=0;j<2;j++){
     if(shape){
       if(!dual&&j>0)continue;
       const u=2*k-1,pt=dual?crossFX.swordPoint(shape,j,u):swordPoint(shape,shape.index,u);
       const a=pt.clone().project(cam),b=pt.clone().addScaledVector(dual?crossFX.edges[j].normal:edges[shape.index].normal,.09).project(cam);
       stream[j*15+i].set(.5+.5*a.x,.5+.5*a.y,(b.x-a.x)*W/H,b.y-a.y);
       continue;
     }
     let v=p.at((j?1:-1)*.7125).project(cam);
     stream[j*15+i].set(v.x*.5+.5,v.y*.5+.5,(v.x-center.x)*W/H,v.y-center.y);
   }
 }

 return {material:pressure,mode:1};
}
function cyclonePressure(){
 if(fogU.shape.value.w<.0005&&fogU.pulse.value.z<.001)return;
 fogU.posCam.value.copy(cam.position);
 fogU.invVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);
 return {material:windVolume,mode:2};
}


blade.children.filter(o=>o.isMesh&&!o.userData.conductor).forEach(electrify);
return {flow,update(s){
 rushRoute=window.rushRoute=window.rushRoutes.find(r=>r.clip===s.clip)||window.rushRoutes[0];
 return renderSkill(s.index,s.clip==='Brace_Spin_Collapse'?222+s.frame:s.frame);
}};
}
