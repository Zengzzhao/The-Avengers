// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function* titanSnap(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
// Clocks use 60 simulation ticks per second. Resolve contacts before each deadline.
(function(root){
 const range=(n,a,d)=>Array.from({length:n},(_,j)=>a+j*d);
 const shot=(at,kind='hand',zone=kind==='strike'?'palm':'glove',source='player',amt=kind==='beam'?100:kind==='missile'?80:25)=>({at,kind,zone,source,amt});
 const fire=(n,a,d,kind)=>range(n,a,d).map(at=>shot(at,kind));
 const fire15=fire(15,102,30);
 const branches=[
  ['P3-10','六石觉醒',456,'从清场到六石齐亮，星尘全数收进手套。中指敲到掌根，发声与扣甲在同一帧。',[]],
  ['skyline','半城寂灭',694,'冲击波先到，随后十二栋可毁建筑中六栋分批灰化、失去支撑并坍塌。',[]],
  ['fingers','指尖特写',548,'看拇指与中指先压紧、再滑脱。碰到掌根才释放，预压阶段没有伤害。',[]],
  ['ranged','远程打断',500,'十六发手心炮只瞄准发光的手套，最后一发命中后立即松指。',fire(16,110,26)],
  ['palm','近击掌印',450,'进到两米内，每隔 0.30 秒近击一次。掌印把十六次有效命中逐一传到手套。',fire(16,180,18,'strike')],
  ['mixed','远近合击',488,'先打手套八次，再近击掌印八次。两处共用进度，同一击只计一次。',[...fire(8,108,24),...fire(8,362,18,'strike')]],
  ['early','提前反噬',302,'胸口炮 100 点，随后十二发手心炮各 25 点。第三颗宝石亮起后即被打断，未亮的宝石不再点亮。',[shot(96,'beam'),...fire(12,112,16)]],
  ['last','末帧打断',554,'最后一发恰在归零帧抵达，375 变成 400。两指松开，六石熄灭，城市完好。',[...fire15,shot(552)]],
  ['edge399','差一点',550,'边界测试专用。用一次 24 点测试命中把进度推到 399，仍然释放响指。',[...fire15,shot(552,'hand','glove','player',24)]],
  ['invalid','无效攻击',394,'蓝色脉冲击中躯干，金色队友火力击中手套。两者都不累计打断进度。',range(12,102,36).map((at,i)=>i%2?shot(at,'hand','glove','ally'):shot(at,'hand','body'))],
  ['survive','残甲幸存',633,'手套累计 300 点。响指扣去 90 点装甲，剩下 10 点。停攻五秒，场景损毁保留。',fire(12,102,30)],
  ['revive','原地复活',676,'装甲从 60 降至零。有一次原地复活机会，复活后保护三秒。已毁建筑不复原，响指不会重放。',fire(8,108,44)]
 ];
 root.stoneColors=['#be7aff','#45b9ff','#ff435e','#ffe26c','#54ecad','#ff9244'];
 root.stones=['力量','空间','现实','心灵','时间','灵魂'];
 root.judgment=(take,frame)=>{
   const age=frame-take.impact,broken=take.broken&&age>=0,snap=!take.broken&&age>=0;
   const points=Math.min(400,take.hits.reduce((x,h)=>x+(h.valid&&h.at<=frame?h.amt:0),0));
   const revived=snap&&take.revive&&age>=90;
   return {age,frame,points,broken,snap,revived,armor:!snap?take.armor:revived?100:Math.max(0,take.armor-90),
    invulnerable:revived&&age<270,fallen:snap?[30,48,66,84,102,120].filter(x=>x<=age).length:0,
    counter:broken&&age>=69?Math.max(0,369-age)/60:snap&&!take.revive?Math.max(0,300-age)/60:0,
    countdown:Math.max(0,Math.min(480,552-frame))/60};
 };
 root.makeSnapTake=(key,title,peak,note,hits,i,armor=100,revive=false)=>{
   let total=0,impact=552;
   hits=hits.map((h,j)=>{
     let valid=h.source==='player'&&h.zone===(h.kind==='strike'?'palm':'glove')&&h.at<=552&&h.at>=72&&total<400;
     if(valid){total+=h.amt;if(total>=400)impact=h.at}
     return {...h,id:j+1,valid,points:Math.min(total,400)};
   });
   const broken=total>=400,clip=broken?'P3_10_Snap_Break':'P3_10_Snap';
   const end=broken?impact+369:851;
   const events=[[0,'清场'],[72,'开始计时'],...root.stones.map((n,j)=>[132+60*j,n]),[492,'汇聚'],[522,'心跳']].filter(v=>v[0]<impact);
   if(broken)events.push([impact,'松指'],[impact+3,'熄灭'],[impact+14,'反噬'],[impact+69,'虚弱 5 秒']);
   else events.push([548,'滑脱'],[552,'击掌'],[570,'冲击波'],[582,'坍塌'],...(revive?[[642,'复活'],[822,'保护结束']]:[[672,'余波']]));
   return {key,title,peak,note,hits,i,name:'无限响指',skill:10,ids:[0,1,2,3,4,5],start:0,end,impact,broken,clip,events,armor,revive};
 };
 root.takes=branches.map((row,i)=>root.makeSnapTake(...row,i,i===11?60:100,i===11));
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
function state(take,frame){
 const j=judgment(take,frame),{age,snap,broken}=j;
 const f=broken?552+age:frame,chargeFrame=min(frame,take.impact),t=frame/60;
 const index=max(0,min(5,Math.floor((chargeFrame-132)/60))),peak=132+60*index;
 const off=1-smooth(0,broken?3:15,age),pulse=chargeFrame<132?0:bell(chargeFrame-peak-4,7)*off;
 const gems=colors.map((c,i)=>chargeFrame<132+i*60?0:off*sat(.64+.078*sin(t*6+i)+.31*bell(chargeFrame-136-i*60,8)+.36*smooth(478,524,chargeFrame)));
 const dim=smooth(522,550,chargeFrame)*(1-smooth(0,broken?23:31,age));
 const hit=take.hits.reduce((v,k)=>max(v,k.zone!=='miss'&&k.at<=frame?bell(frame-k.at,4):0),0);
 const energy=max(...gems),attack=broken?bell(age-15,6):snap?bell(age,6):.31*pulse;
 return {...j,take,skill:10,index,pulse,attack,hit,dim,gems,energy,weak:broken||snap,f,chargeFrame,t,impact:take.impact,clip:take.clip,snapping:!take.broken};
}
function pose(take,f){
 const rocks=gemIds.map(read),norm=normals(),palm=pos('HandL'),elbow=pos('ForearmL'),chest=pos('Chest'),head=pos('Head'),hip=pos('Hips');
 const hand=palm.clone().lerp(pos('Middle1L'),.57),joint=pos('Thumb3L').lerp(pos('Middle3L'),.5);
 const hub=hip.clone().lerp(chest,.226);
 return {rocks,norm,wrist:palm,palm:V(-.48,.022,.67),elbow,chest,head,hip,hand,joint,hub};
}
// P3-10 | Eclipse. Distances are metres, and all clocks are seekable.
// The sky has one scatter pass. The surface itself is a depth-writing sphere,
// so that orbiting dust can disappear behind the limb and cross its face.
window.makeSky=(T,scene)=>{
 'use strict';
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI,min,max,exp,pow}=Math,tau=2*PI;
 const sat=n=>min(1,max(0,n)),smooth=(a,b,x)=>{let r=sat((x-a)/(b-a));return r*r*(3-2*r)};
 let seed=1245477;
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const N=256,grain=new T.DataTexture(titanNoiseBytes(N*N,rnd),N,N,T.RedFormat);
 grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.minFilter=grain.magFilter=T.LinearFilter;grain.needsUpdate=true;
 const group=new T.Group();group.name='宇宙寂灭 · 星蚀与六条星轨';scene.add(group);
 const u=value=>({value}),U={clock:u(0),glory:u(0),radius:u(0),wash:u(0),night:u(1),burst:u(0),
   devour:u(0),ice:u(0),grain:u(grain),age:u(-1),failure:u(0),flare:u(0),pxH:u(720),
   observer:u(V()),center:u(V(0,2.98,-6.4)),target:u(V()),levels:u(new Float32Array(6)),charge:u(0)};
 const common=`
 uniform float clock,glory,radius,wash,night,burst,devour,ice,age,failure,flare,pxH,levels[6],charge;
 uniform vec3 center,target,observer;
 uniform sampler2D grain;
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float bell(float x){return exp(-x*x);}
 float h(vec2 q){vec3 p=fract(q.xyx*vec3(.131,.113,.153));p+=dot(p,p.yzx+13.7);return fract((p.x+p.y)*p.z);}
 float n(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
 float fb(vec2 p){
   mat2 m=mat2(1.765,1.021,-1.021,1.765);
   float a=n(p)*.53;p=m*p+7.;a+=n(p)*.269;p=m*p+13.;a+=n(p)*.135;p=m*p;a+=n(p)*.066;return a;
 }
 vec3 mute(vec3 col){return mix(col,vec3(dot(col,vec3(.245,.632,.123)))*vec3(.94,.98,1.),wash);}
 vec3 compress(vec3 v){return 1.-exp(-max(vec3(0.),v));}
 `;
 const coords=`uniform vec3 offsetSky;uniform float skyScale;varying vec3 world;void main(){world=position*skyScale+offsetSky;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
 const dome=new T.Mesh(new T.SphereGeometry(43,64,36),new T.ShaderMaterial({
   uniforms:{...U,offsetSky:u(V()),skyScale:u(43)},depthWrite:false,side:T.BackSide,toneMapped:false,
   vertexShader:coords,fragmentShader:common+`
   varying vec3 world;
   float stars(vec2 p,float r){
     vec2 i=floor(p);float k=h(i);vec2 q=fract(p)-.21-.58*vec2(h(i-.411),h(i+.813));
     float z=dot(q,q);
     return smoothstep(r,1.,k)*(.65+.35*sin(2.5*clock+k*270.))*(.66*exp(-629.*z)+.19*exp(-103.*z));
   }
   void main(){
     vec3 d=normalize(world-observer),heaven=normalize(world);
     vec2 v=vec2(atan(heaven.x,-heaven.z),asin(clamp(heaven.y,-1.,1.)));
     vec3 axis=center-observer;
     float dist=length(axis);axis/=dist;
     vec3 u=normalize(cross(axis,vec3(.001,1.,.0001))),up=cross(u,axis);
     vec2 q=vec2(dot(d,u),dot(d,up))*dist/max(.18,radius);
     float rr=length(q);
     float limb=rr-1.;
     float face=step(0.,dot(d,axis))*glory;
     // Background light bends radially near the occulter.
     vec2 normal=q/max(.001,rr);
     v+=.047*normal*face*exp(-3.*abs(limb));
     float a=fb(6.7*v+vec2(.013*clock,9.5));
     float b=fb(17.*v+2.3*a+vec2(.02*clock,-.06*clock));
     float c=fb(34.*v+3.*b+a);
     float neb=pow(sat((a*.37+.48*b+.15*c-.31)*2.04),1.62);
     float lane=exp(-abs(v.y-.23*v.x-.23-.27*(a-.5))*7.);
     vec3 purple=mix(vec3(.102,.162,.366),vec3(.386,.102,.446),sat(.58+.74*v.x+.22*b));
     vec3 tint=vec3(.022,.026,.067)+(.4+.83*lane)*neb*purple+vec3(.111,.112,.195)*exp(-max(0.,heaven.y)*8.3);
     tint+=stars(v*98.,.91)*vec3(.84,.895,1.)+stars(v*223.+.8,.976)*vec3(.53,.67,1.);
     vec3 col=tint*mix(.058,1.,night);
     col+=vec3(.016,.019,.045);
     if(face>.001&&rr<4.2){
       vec2 pp=vec2(atan(q.y,q.x),limb);
       // Use the normalized 2D radius to avoid a seam at -pi.
       vec2 w=normal*vec2(23.,19.)+vec2(.29,-.22)*clock;
       float lanes=.69*fb(w)+.31*n(w*5.-clock*.12);
       float cells=fb(w*3.1+normal*limb*13.-clock*.26);
       float jets=fb(w*.27+vec2(clock*.081,limb*.21));
       float waves=limb+.038*(cells-.43)+.017*(lanes-.5);
       float heat=max(.0,.18+.63*lanes+.53*cells);
       float rays=exp(-max(0.,limb)*(2.5+8.6*(1.-jets)));
       float crown=pow(sat(1.6*lanes-.27),2.)*rays*(.71+cells*1.34);
       vec3 amber=vec3(1.,.445,.117),sun=vec3(1.,.804,.459);
       vec3 plasma=amber*(.55*rays+(1.2+charge*.74)*crown+2.25*bell(waves*(16.-5.*jets))*heat);
       plasma+=sun*(3.44*bell(waves*66.)+3.8*bell(limb*154.));
       plasma+=vec3(.42,.146,.493)*exp(-2.95*abs(limb))*(.2+.8*neb);
       plasma+=vec3(.65,.42,.21)*exp(-abs(q.y+.05*q.x)*47.)*exp(-abs(abs(q.x)-1.)*.94)*(1.-smoothstep(2.65,3.98,abs(q.x)));
       col+=compress(plasma*(.8+flare))*face*(1.-failure)*smoothstep(-.032,.004,limb);
     }
     // Blue fault lines open behind the corona as Space lights up.
     if(ice>.002){
       vec2 p=v*vec2(1.,1.11);
       float ravine=p.y-.22+.31*abs(p.x)-.055*sin(10.*p.x)-.139*(fb(vec2(28.*p.x,5.))-.5);
       float j=abs(ravine);
       float edge=exp(-2.4*max(0.,abs(p.x)-.35));
       float vein=.07*(fb(vec2(p.x*15.,.06*clock+8.))-.31);
       vec3 bolt=vec3(.124,.363,1.)*exp(-24.*j)*(.41+b)+vec3(.44,.76,1.)*bell(ravine*527.);
       bolt+=vec3(.016,.135,.24)*smoothstep(.04,.06,b)*bell((ravine-.45*vein)/max(.001,vein))*(a+b);
       bolt+=vec3(.08,.31,.57)*bell((ravine-vein)*464.)*sat(50.*vein);
       bolt+=vec3(.27,.55,1.)*bell((ravine-.077+.134*fb(vec2(p.x*48.,11.)))*608.);
       col+=bolt*edge*ice;
     }
     col+=vec3(1.,.695,.36)*burst*.35;
     gl_FragColor=vec4(mute(col)+.007*(h(gl_FragCoord.xy)-.5),1.);
   }`}));
 dome.renderOrder=8;dome.name='深空 · 暗金日冕';group.add(dome);
 U.offsetSky=U.center;U.skyScale=U.radius;
 const black=new T.Mesh(new T.SphereGeometry(1,96,60),new T.ShaderMaterial({
   uniforms:U,toneMapped:false,vertexShader:coords,fragmentShader:common+`
   varying vec3 world;
   void main(){
     vec3 N=normalize(world-center),eye=normalize(observer-world);
     float facing=max(.0,dot(N,eye));
     vec2 w=N.xy*15.+vec2(.154,-.085)*clock;
     float l=fb(w+fb(w*1.7)*3.);
     float hot=pow(1.-facing,6.);
     vec3 col=vec3(.014,.008,.023)+vec3(.047,.018,.085)*l*(.53+.47*sin(N.y*7.+N.x*2.-clock*.48));
     col+=vec3(.77,.24,.045)*hot*(.22+.63*l)+vec3(1.,.89,.72)*exp(-31.*facing);
     col+=vec3(.72,.25,.078)*pow(1.-facing,2.)*max(0.,l-.59);
     if(failure>.001){
       float w=fb(14.*N.xy+8.*fb(N.xy*4.));
       if(w<failure*1.1)discard;
       col+=vec3(.79,.46,.21)*bell((w-failure*1.1)*20.);
     }
     gl_FragColor=vec4(mute(col)*glory,1.);
   }`}));
 black.name='星蚀 · 暗面';black.renderOrder=-7;group.add(black);
 const orbital=common+`
 const float tau=6.2831853;
 vec3 orbit(float j,float p,float d,float z){
   float b=sin(j*8.27)*.119+.12+.013*j;
   float a=.28+.082*sin(4.51*j)+.044*sin(clock*.28+j);
   float r=2.37+.222*j+d;
   float x=cos(p)*r,y=sin(p)*r;
   float Y=y*sin(b)+z*cos(b),Z=y*cos(b)-z*sin(b);
   return center+vec3(cos(a)*x-sin(a)*Y,sin(a)*x+cos(a)*Y,Z)*(.83+.17*glory);
 }
 vec3 pigment(float j){
   if(j<.5)return vec3(.726,.297,1.);
   if(j<1.5)return vec3(.194,.61,1.);
   if(j<2.5)return vec3(1.,.148,.152);
   if(j<3.5)return vec3(1.,.79,.13);
   if(j<4.5)return vec3(.12,.91,.58);
   if(j<5.5)return vec3(1.,.379,.052);
   return vec3(1.,.668,.344);
 }
 `;
 const opt={uniforms:U,transparent:true,toneMapped:false,blending:T.AdditiveBlending,depthWrite:false,depthTest:true};
 const bands=new T.BufferGeometry(),verts=[],sides=[],indices=[];
 for(let k=0;k<6;k++)for(let m=0;m<3;m++){
   const base=verts.length/3;
   for(let i=0;i<=240;i++){
     const p=i/240*tau;
     for(let side of [-1,1]){
       verts.push(k,p,m);sides.push(side);
     }
     if(i<240){
       const j=base+2*i;indices.push(j,j+1,j+2,j+1,j+3,j+2);
     }
   }
 }
 bands.setAttribute('position',new T.Float32BufferAttribute(verts,3));
 bands.setAttribute('flank',new T.Float32BufferAttribute(sides,1));bands.setIndex(indices);
 const rings=new T.Mesh(bands,new T.ShaderMaterial({...opt,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:orbital+`
   attribute float flank;varying vec3 H;varying vec3 A;
   void main(){
     float j=position.x,p=position.y,m=position.z;
     float power=levels[int(j)];
     float d=(m-1.)*.068+.018*sin(11.*p+clock+j*2.8)+.014*sin(23.*p-clock*2.+j);
     vec3 x=orbit(j,p,d,.006*m);
     vec4 v=modelViewMatrix*vec4(x,1.);
     vec3 dir=mat3(modelViewMatrix)*(orbit(j,p+.012,d,.006*m)-x);
     vec2 t=dir.xy-v.xy*dir.z/min(-.001,v.z);
     v.xy+=normalize(vec2(-t.y,t.x))*flank*(m==1.?.085:.044);
     gl_Position=projectionMatrix*v;
     H=mute(mix(vec3(1.,.607,.236),pigment(j),.89));
     A=vec3(flank,p,glory*power*mix(.32,1.,1.-abs(m-1.))*(1.-.75*devour)*(1.-failure));
     A.z*=.21+.79*pow(.5+.5*cos(3.*p-clock*(.81+.24*j)+j*7.),2.);
   }`,
   fragmentShader:`varying vec3 H;varying vec3 A;
   void main(){float e=A.x*A.x;
    vec3 c=H*(.18*exp(-5.*e)+.63*exp(-54.*e))+vec3(.48)*exp(-144.*e);
    gl_FragColor=vec4(c,A.z);
   }`}));
 rings.frustumCulled=false;rings.name='六石 · 倾斜星轨';rings.renderOrder=1;group.add(rings);
 const stars=new T.BufferGeometry(),vec=[];
 for(let i=0;i<17700;i++)vec.push(rnd(),rnd(),rnd());
 stars.setAttribute('position',new T.Float32BufferAttribute(vec,3));
 const dust=new T.Points(stars,new T.ShaderMaterial({...opt,vertexShader:orbital+`
   varying vec3 H;varying vec2 A;
   void main(){
     float j=floor(position.x*9.),k=min(j,5.),seed=fract(9.*position.x);
     float rate=position.z;
     float d=fract(41.133*rate);
     float m=fract(seed*28.331);
     float p=position.y*tau+clock*(.25+.1*m+.067*k)+j;
     float w=seed*2.-1.;
     vec3 source;
     float mask,size;
     if(j<6.){
       float spread=.055+.109*d;
       source=orbit(j,p,w*spread,(m-.5)*d*d*.34);
       float path=smoothstep(.02+.32*m,.76+.32*m,devour);
       vec3 x=mix(source,target,path);
       x+=sin(path*3.141593)*(vec3(.37+.36*w,.66+.45*rate,.35)*vec3(cos(p+path*5.),sin(p+path*5.),w));
       source=x;
       // Preserve a clean silhouette around the two contacting fingers.
       mask=glory*levels[int(j)]*sq(1.-path)*(1.-smoothstep(.63,.93,path));
       mask*=1.-failure;
       H=pigment(j);
       size=(.064+.23*pow(rate,6.))*(1.-.77*path);
     }else{
       float phi=position.y*tau+.038*clock;
       vec3 s=vec3(cos(phi),sin(phi),.06*sin(6.*phi+clock));
       source=center+s*(radius+.018+.146*pow(m,3.)+.055*sin(3.*phi+clock*.9));
       mask=glory*(1.-.46*devour);
       H=mix(vec3(1.,.492,.17),vec3(1.,.836,.634),seed);
       size=.061+.26*pow(rate,6.);
     }
     if(failure>0.){
       float a=max(age,0.)/60.;
       vec3 dir=normalize(source-center+vec3(.54*w,.44*seed,m-.5));
       source+=dir*a*(.82+5.18*d);
       source.y-=a*a*(1.54+2.1*rate);
       mask=mask*(.38+.42*seed)*(1.-smoothstep(.21+.342*m,1.15+seed*.47,a));
       size*=1.24;
     }
     vec4 mv=modelViewMatrix*vec4(source,1.);
     float pixels=size*pxH*.5*projectionMatrix[1][1]/max(.01,-mv.z);
     gl_PointSize=clamp(pixels,2.,64.);
     gl_Position=projectionMatrix*mv;
     H=mute(H);A=vec2(mask*min(1.,pixels*.32)*(.41+.59*sq(sin(clock*3.+d*23.))),rate);
   }`,fragmentShader:`
   varying vec3 H;varying vec2 A;void main(){
     vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
     float star=.8*exp(-68.*r)+.25*exp(-21.*r)+.056*exp(-5.*r);
     gl_FragColor=vec4(star*(H+.36),A.x);
   }`}));
 dust.frustumCulled=false;dust.renderOrder=2;dust.name='吸积星流';group.add(dust);
 const flocks=new T.BufferGeometry(),sv=[];
 for(let j=0;j<3500;j++){
   const theta=rnd()*tau,elevation=1.47*rnd(),r=17+19*rnd();
   sv.push(r*sin(theta)*cos(elevation),r*sin(elevation),r*cos(theta)*cos(elevation))
 }
 flocks.setAttribute('position',new T.Float32BufferAttribute(sv,3));
 const field=new T.Points(flocks,new T.ShaderMaterial({...opt,
   vertexShader:common+`
   varying vec3 light;
   void main(){
     float j=h(position.xz);
     vec4 mv=modelViewMatrix*vec4(position,1.);
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(pxH*.5*projectionMatrix[1][1]/max(.001,-mv.z)*(.05+.72*pow(j,8.)),2.,29.);
     light=mute(mix(vec3(.5,.66,1.),vec3(1.,.78,.51),h(position.yx))*night*(.53+.47*sq(cos(56.*j+clock*2.))));
   }`,fragmentShader:`
   varying vec3 light;void main(){
     vec2 p=gl_PointCoord*2.-1.;float d=dot(p,p);
     float cross=exp(-abs(p.x)*7.-abs(p.y)*123.)+exp(-abs(p.y)*9.-abs(p.x)*123.);
     gl_FragColor=vec4(light*(1.13*exp(-44.*d)+.13*exp(-5.*d)+.45*cross),1.);
   }`}));
 field.frustumCulled=false;field.renderOrder=1;field.name='远景 · 星海';group.add(field);
 const times=[132,192,252,312,372,432];
 return {update(s){
   const f=s.chargeFrame??min(s.frame,s.take.impact),age=s.age,done=age>=0,broken=s.broken,enabled=s.linked!==false;
   const recovery=broken?smooth(26,128,age):smooth(179,307,age);
   const night=broken?1:done?.015+.34*recovery:1;
   const fade=done?(broken?1-smooth(27,103,age):0):1;
   const lights=enabled?smooth(21,113,f):0;
   const pull=smooth(492,552,f);
   const snap=!!s.snap;
   U.observer.value.copy(s.camera.position);U.clock.value=s.t;U.glory.value=lights*fade;U.charge.value=smooth(132,498,f);
   U.radius.value=max(.01,2.05*(.48+.52*lights)*(1-.13*pull));
   U.wash.value=s.dim??(smooth(522,550,f)*(1-smooth(0,60,age)));
   U.night.value=enabled?night:1;
   U.burst.value=snap?1-smooth(0,21,age):0;
   U.devour.value=pull;U.ice.value=enabled?smooth(191,212,f)*(1-.64*smooth(229,287,f))*(1-smooth(421,505,f))*fade:0;
   U.age.value=age;U.failure.value=broken?smooth(0,27,age):0;U.target.value.copy(s.hand);
   U.pxH.value=s.camera.userData.pxH||720;
   U.flare.value=smooth(419,522,f)*.18;
   for(let j=0;j<6;j++){
     const k=smooth(times[j]-2,times[j]+9,f);
     U.levels.value[j]=k;
     U.flare.value+=.76*exp(-(((f-times[j]-2)/5.8)**2));
   }
   black.position.copy(U.center.value);black.scale.setScalar(U.radius.value);
   black.visible=lights>.14&&fade>.001&&U.failure.value<.999;
   rings.visible=dust.visible=lights*fade>.002;
 }};
};

// Six stone channels converge on the skinned gauntlet. All motion uses absolute ticks.
window.makeNova=function(T,scene){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),{sin,cos,PI,min,max,pow,exp}=Math,TAU=PI*2;
 const {line,dot,begin,finish}=makeStreams(T,scene);
 const S=(a,b,f)=>{let u=max(0,min(1,(f-a)/(b-a)));return u*u*(3-2*u)},rand=i=>{let p=Math.sin(i*78.233+194.12)*43758.545;return p-Math.floor(p)};
 const colors=[[.67,.24,1],[.16,.63,1],[1,.08,.14],[1,.77,.14],[.14,1,.54],[1,.32,.046]],amber=[1,.54,.19],frost=[.6,.84,1],sun=[1,.92,.69];
 const sparks=Array.from({length:940},(_,i)=>{let a=TAU*rand(10*i),y=2*rand(10*i+1)-1,r=Math.sqrt(1-y*y);return {a,v:V(cos(a)*r,y,sin(a)*r),p:rand(10*i+2),q:rand(10*i+3),k:rand(10*i+4)}});
 const veil=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,
 uniforms:{flash:{value:0},eclipse:{value:0},origin:{value:new T.Vector2()},aspect:{value:1},hurt:{value:0}},
 vertexShader:'varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`varying vec2 uvp;
 uniform float flash,eclipse,aspect,hurt;uniform vec2 origin;
 void main(){vec2 xy=uvp-.5;vec2 d=(uvp-origin)*vec2(aspect,1.);float r=length(d);
 float cut=smoothstep(.09,.5,dot(xy,xy));
 float burst=flash*(.26+.57*exp(-3.5*r)+.35*exp(-45.*abs(d.y)-4.*abs(d.x)));
 float dmg=cut*hurt;
 float dark=.15*cut+eclipse*(.36*cut+.063);
 vec3 c=vec3(.009,.009,.052)*dark+vec3(.62,.12,.05)*dmg+vec3(1.,.958,.873)*burst;
 float a=dark+dmg+burst;
 gl_FragColor=vec4(c/max(.001,a),min(.936,a));
 }`}));
 veil.frustumCulled=false;veil.renderOrder=6000;veil.name='瞬闪 · 余晖';scene.add(veil);
 function loop(o,r,y,t,hue,width,gain,twist=0){
  if(gain<.003||r<=0)return;
  let ring=[];for(let i=0;i<=112;i++){let a=i*TAU/112,d=r*(1+twist*.011*sin(6*a+t));ring.push(V(o.x+cos(a)*d,y+twist*.069*sin(t+3*a),o.z+sin(a)*d))}
  line(ring,hue,width,gain,0);
 }
 function lightning(a,b,seed,width,hue,gain,side){
   let seg=[];for(let j=0;j<18;j++){
    let u=j/17,r=sin(PI*u),k=seed*83+j;
    seg.push(a.clone().lerp(b,u).addScaledVector(sparks[k%900].v,r*side*.44).add(V(.28,.065,.65).multiplyScalar(side*r)));
   }
   line(seg,hue,width,gain,.09);
 }
 function update(s){
   const {age:a,hand,elbow,head,hub,frame:f,macro,chargeFrame:n,t,energy,rocks,norm,dim}=s;
   begin(s.camera.userData.pxH);veil.visible=s.linked;
   if(!s.linked){finish();return}
   const u=veil.material.uniforms,src=s.joint.clone().project(s.camera);
   u.aspect.value=s.camera.aspect;u.origin.value.set(src.x*.5+.5,src.y*.5+.5);
   u.flash.value=s.snap?1-S(-1,6,a):0;u.eclipse.value=dim*(1-u.flash.value);u.hurt.value=s.broken?.33*(1-S(2,22,a)):0;
   let gather=S(488,524,n)*(1-S(0,5,a)),quiet=1-.74*S(514,540,n);
   const center=hand.clone().lerp(s.joint,.75);
   for(let i=0;i<6;i++){
     const l=s.gems[i];if(!l)continue;
     let hue=colors[i],origin=rocks[i].clone().addScaledVector(norm[i],.006);
     let flash=s.index===i?s.pulse:0,k=l*(.51+.49*quiet);
     dot(origin,hue,(.062+.033*flash)*(macro?.72:1.74),k*.86,.63);
     dot(origin,sun,.012,k,.28);
     if(!macro){
       const q=rocks[i].clone().lerp(elbow,.63).add(V(.07,.032,.037));
       lightning(origin,q,Math.floor(f/4)+i,.0055,hue,k*(.38+.39*flash),.056);
       if(s.index===i&&flash>.28)lightning(q,s.chest.clone().add(V(.02,.1,.177)),f,.014,hue,.76*flash,.16);
     }
   }
   if(gather>.008){
     const gain=gather*(macro?.31:1);
     dot(center,sun,macro?.091:.254,.87*gain,.46);
     for(let j=0;j<6;j++){
       const dest=rocks[j].clone().addScaledVector(norm[j],.012);
       lightning(dest,center,Math.floor(f/3)+j,.004,colors[j],gain*.57,.019);
     }
   }
   if(s.field&&n>=468&&n<528&&a<0&&!macro){
    let p=S(468,526,n);
    for(let i=0;i<640;i++){
      let {v,k,q}=sparks[i],x=S(.33*q,.73+.27*q,p),r=.86*(1-x),w=6*x+q;
      let pt=hub.clone().lerp(hand,x).add(V(v.x*cos(w)-v.z*sin(w),v.y,v.z*cos(w)+v.x*sin(w)).multiplyScalar(r));
      dot(pt,colors[i%6],.024+.043*k,S(0,.21,p)*(1-S(.79,1,x))*(.31+.47*k),.18)
    }
   }
   if(n>=432&&a<16&&!macro){
    const lift=S(432,478,n)*(1-S(486,525,n));
    for(let i=0;i<219;i++){
     let {a:b,k,q,p}=sparks[i],r=1.58+4.2*q,dt=(f-432)*.015*(.71+.69*k);
     let pt=V(cos(b+dt*.3)*r,(.1+3.8*p)*dt,-2.2+sin(b+dt*.3)*r);
     dot(pt,amber,.064+.15*k,lift*(.35+.6*k),.2);
     line([pt,pt.clone().add(V(0,-.13*p,0))],amber,.011,.37*lift,0)
    }
   }
   if(s.snap){
    if(a<22){
     dot(center,sun,.36*(1+a*.14),1-S(0,17,a),.99);
     for(let i=0;i<125;i++){
       const {v,p,q,k}=sparks[i],r=(a+.3)*(.003+.033*q*q);
       let pt=center.clone().addScaledVector(v,r);
       dot(pt,i%3?sun:colors[i%6],.014+.042*p,(1-S(0,9+13*k,a))*.84,.44);
       if(a<9)line([pt.clone().addScaledVector(v,-.16*r),pt],sun,.0035,.63*(1-S(0,9,a)),0);
     }
    }
    const time=a-17,source=V(.22,1.566,-.065);
    if(time>0&&time<116&&!macro){
      let life=S(0,5,time)*(1-S(31,92,time)),r=.174*time+.055*Math.sqrt(time);
      for(let j=0;j<5;j++)loop(source,r*(1-.036*j),j===0?1.38:.053+.067*j,t,j%2?amber:sun,.135+.052*j,(j===0?.41:.96/j)*life,1);
      for(let i=0;i<800;i++){
        const {v,p,k,q}=sparks[i],rad=r*(.74+.33*q);
        const pt=source.clone().addScaledVector(v,rad);pt.y=Math.max(.03,pt.y);
        dot(pt,i%5?amber:frost,.061+.23*p,life*(.27+.58*k),.26);
        if(i%5===0)line([pt,pt.clone().addScaledVector(v,-.074*rad)],sun,.029,life*k*.66,0);
      }
    }
    if(a>44&&!macro){
     let diss=S(44,107,a)*(1-S(223,308,a));
     for(let i=0;i<526;i++){
       const {p,q,k}=sparks[i],x=.013*a*(.26+q);
       let pt=V((p-.5)*9+sin(x+p*58)*.67,(k*5.2-x+7)%6,-9+q*12-x);
       dot(pt,i%19?frost:amber,.032+.058*q,(.17+.42*k)*diss,.045);
     }
    }
   }else if(s.broken){
     const impact=s.chest.clone().add(V(0,.118,.17)),h=elbow.clone().add(V(.062,.079,.022)),p=hand.clone().lerp(h,S(0,11,a)).lerp(impact,S(11,20,a));
     if(a<36){
      for(let i=0;i<6;i++){
       const hue=n>=132+60*i?colors[i]:amber;
       lightning(rocks[i],h,i*6+f,.009,hue,.84*(1-S(4,16,a)),.081);
       lightning(h,impact,f+i,.014,hue,.68*S(6,12,a)*(1-S(16,30,a)),.26);
      }
      dot(p,amber,.42,.96*(1-S(16,30,a)),.49);
      dot(impact,sun,.78,S(9,16,a)*(1-S(16,31,a)),.57)
     }
     for(let i=0;i<261&&a<89;i++){
       const {p:q,v,k}=sparks[i],dt=a-14*q;if(dt<0)continue;
       const pt=(i%2?impact:hand).clone().addScaledVector(v,.022*dt*(.23+k));
       pt.y-=.00036*dt*dt;
       dot(pt,i%3?amber:frost,.019+.063*k,.85*(1-S(2,24+60*q,dt)),.21)
     }
   }
   finish();
 }
 return {update};
};
const skills=[];
for(const build of [window.makeSky,window.makeNova]){
 skills.push(build(THREE,scene,skin));
 yield;
}
return (move,player)=>{
 const {clip,frame}=move;

 const take={...takes.find(v=>v.clip===clip),impact:552,hits:[],end:move.end};
 const f=Math.floor(min(frame,take.end));
 sample(clip,f);

 const s={...state(take,f),...pose(take,f),camera,field:true,linked:true,rig,skin,player:player(),showPlayer:false,life:1};
 s.tint=colors[s.index].clone();s.link=s.energy;
 s.macro=false;s.dim=max(s.dim,.64*smooth(32,132,f)*(1-smooth(0,s.broken?55:150,s.age)));s.shock=0;s.tint.lerp(new T.Color(0xfff6dc),smooth(491,524,s.chargeFrame)*.88);
 for(const skill of skills)skill.update(s);
 return s;
};
}
