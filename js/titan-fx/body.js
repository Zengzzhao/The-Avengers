// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
const titanVertices={"30277": 832, "32232": 9152, "39119": 9666, "45678": 10637, "94148": 18937, "97421": 20803, "97673": 21206, "100915": 21818, "107464": 25346, "113928": 22000, "114755": 23433, "117725": 22787, "117738": 23177, "117742": 23186, "117744": 23186, "117759": 23202, "122642": 29200, "122673": 28955, "130605": 28621, "138189": 28194, "138875": 27541, "140691": 27280, "145158": 31257, "161320": 20953, "251442": 51023, "302206": 58801, "303502": 60991, "381906": 77777, "410583": 85763, "410587": 85763, "410592": 85474, "411681": 85002, "411683": 85002, "411696": 85002, "471212": 97683, "471538": 95691, "491078": 102088, "493641": 102273, "621032": 128451, "624558": 127452, "642035": 125046, "647334": 133773, "649384": 133383, "649385": 135279, "649389": 135268, "649394": 135279, "649397": 133383, "658410": 133853, "658413": 133853, "658414": 134107, "658418": 133853, "658419": 134107, "670879": 140530, "670881": 140525, "670885": 140527, "670891": 141302, "670894": 140530, "671798": 141787, "671805": 141909, "671806": 141909, "671811": 141909, "671816": 141909, "674519": 140495, "674520": 140489, "674521": 140484, "674532": 140484, "674534": 140484, "682862": 137071, "690554": 139137, "690561": 138727, "690918": 138726, "691370": 140035, "691502": 139999};
/* Titan global character FX. The only input clock is the clip's local time (seconds).
 * Body and grip stay in bind space. No changes to playback, damage, blade, stone or trail emitters.
 */
(function (global) {
'use strict';
if (global.TitanBodyFX && global.TitanBodyFX.version === '1.8') return;
const num=(v,def=0)=>Number.isFinite(Number(v))?Number(v):def;
const sat=x=>Math.max(0,Math.min(1,x));
const frac=x=>x-Math.floor(x);
const bell=(x,d)=>Math.exp(-((x/d)**2));
function smooth(a,b,x){const k=sat((x-a)/(b-a));return k*k*(3-2*k)}
function phaseOf(name,seconds=0) {
 const n=String(name||''),f=60*Math.max(0,num(seconds))+1e-5;
 if(/^P[123][_-]/i.test(n))return +n.charAt(1);
 if(n==='H07_08_Phases')return f>=1056?3:f>=204?2:1;
 if(n.startsWith('H07_')){
   if(n==='H07_Ready'||n==='H07_Pull')return 2;
   const cut={H07_Two_Stones:42,H07_Plant_Flow:126,H07_Phase_Flow:204}[n];
   return f>=cut?2:1;
 }
 if(n.startsWith('H08_')){
   if(n==='H08_Phase_Flow')return f>=456?3:2;
   if(n==='H08_Knee_Flow')return f>=348?3:2;
   return /^H08_(Raise|Six|Lift)/.test(n)?3:2;
 }
 if(/^(F\d\d|H1[012]|H09_(10|12)|H09_.*_Air|D.*_(Free|Air)(_|$)|D14_Gauntlet|G1[678]_.*Free)/.test(n))return 3;
 if(/^(D[\d_E]|E\d|B(30|31)_)/.test(n))return 2;
 return 1;
}
// Transform clips reference the same 60 Hz performance, including the
// two holds at frames 420 and 1440. Never infer a phase from playback history.
const crossingStart=Object.freeze({
 H07_08_Phases:0,H07_Phase_Flow:0,H07_Plant_Flow:78,H07_Impact:0,H07_Plant:78,
 H07_Two_Stones:162,H07_Pull:282,H07_Ready:372,
 H08_Phase_Flow:600,H08_Knee_Flow:708,H08_Six_Flow:1056,H08_Shock:600,H08_Knee:642,
 H08_Breathe:708,H08_Brace_Rise:792,H08_Discard:894,H08_Empty:990,H08_Raise:1056,
 H08_Six:1140,H08_Lift:1290
});
// Unwrapped pulse cycles. Change speed between cues, never restart a
// moving crest. The idle sections use E01 and F06's exact cycle rates.
const transferBeats=[[0,.091],[144,1.091],[204,2.06122],[246,3.06122],[330,4.091],
 [420,5.091],[600,7.091],[730,8.091],[820,9.06122],[956,10.06122],
 [1074,11.06122],[1170,12.06122],[1280,13.091],[1440,15.091],[1680,18.091]];
function transferCycle(f){
 let i=1;
 while(i<transferBeats.length-1&&f>transferBeats[i][0])i++;
 const [a,x]=transferBeats[i-1],[b,y]=transferBeats[i];
 return x+(y-x)*(f-a)/(b-a);
}
function transitionState(c,t,frame){
 const f=Math.round(frame*1e4)/1e4,at=(a,b)=>smooth(a,b,f),pulse=(n,w)=>bell(f-n,w);
 const gems=c.gems||[],p=sat(num(gems[0])),b=sat(num(gems[1]));
 let gem=Math.max(p,b);
 for(let j=2;j<6;j++)gem=Math.max(gem,sat(num(gems[j])));
 const enabled=c.enabled!==false,level=f<204?1:f<1056?2:3;
 const two=at(202,275),six=at(1062,1186),tier=1+two+six;
 // The clocks meet E01 and F06 at zero. Rebase only while fully extinguished.
 const clock=(f<650?f-420:f-1440)/60;
 const impact=Math.max(pulse(2,6),pulse(602,6),.34*pulse(677,6));
 const brace=pulse(124,9)+.67*pulse(821,9);
 const extraction=pulse(306,10)+pulse(951,11);
 const pair=pulse(212,13)+pulse(253,13);
 const peak=pulse(1182,16);
 const surge=Math.max(pulse(1074,8),pulse(1090,8),pulse(1108,8),pulse(1146,7),pulse(1158,7),pulse(1170,7));
 const rest=at(611,641)-.20*at(655,718)-.41*at(763,828)-.28*at(882,943)-.11*at(987,1043);
 const life=enabled?sat(num(c.life,1)*(1-.965*sat(num(c.weak)))*(1-.54*(at(3,20)-at(42,116))-rest)):0;
 const hit=enabled?sat(impact+.42*brace+.12*extraction):0;
 const charge=.38*brace+.24*extraction+.46*pair+.23*at(164,205)*(1-at(260,301))+
   .39*(at(1000,1102)-at(1183,1254))+.30*surge+.58*peak+.25*pulse(1326,23);
 const flare=Math.min(1.4,.25*gem+charge);
 const gold=.207+.26*(.5-.5*Math.cos(clock*Math.PI/2))+.28*flare;
 const breath=.5-.5*((1-two+six)*Math.cos(Math.PI*clock/2)+(two-six)*Math.cos(2*Math.PI*clock/3));
 const gain=.73+.15*two+.16*six+.25*breath+.40*flare;
 const wave=1.47*frac(transferCycle(f))-.09;
 const iris=bell(wave-.618,.124);
 const look2=.17+.78*iris+.79*flare;
 const look3=.89+.18*breath+.46*bell(wave-.617,.129)+.86*flare;
 const eye=life*Math.min(2.2,gold*(1-two)+look2*(two-six)+look3*six+.43*pair+.37*peak);
 const transition={frame:f,clock,tier,two,six,arm:1-at(950,992),blade:1-at(967,1002),
   halo:1-at(1063,1108),seed:at(1032,1088)*(1-at(1088,1110)),
   brace,extraction,pair,surge,peak,launch:pulse(1326,20)};
 return {enabled,level,life,gain,wave,echo:wave-.212,hit,eye,
   bias:sat(.53+.55*(b-p))*at(238,260),flare,returning:0,gauntlet:1,time:t,transition};
}
// Death is a single performance with 17 entry points. Local frame numbers
// index the same 60 Hz pose and FX tracks even when a cut is opened cold.
const deathStarts=Object.freeze({
 H09_10_Last_Flow:0,H09_12_End_Flow:0,H10_Fall_Kneel_Flow:198,
 H10_Knee:258,H10_Kneel_Flow:258,H10_12_End_Flow:258,H10_Sink:348,H10_Faint:444,
 H11_Afterglow:564,H11_Fade_Flow:564,H11_12_End_Flow:564,H11_Six_Fade:624,H11_Release:750,
 H12_Death_Flow:804,H12_Last_Breath:804,H12_Settle:870,H12_Still:972
});
const stoneOut=[636,658,680,702,724,750];
function deathState(c,t,frame){
 const f=Math.round(frame*1e4)/1e4,at=(a,b)=>smooth(a,b,f),pulse=(n,w)=>bell(f-n,w);
 const enabled=c.enabled!==false,active=enabled?sat(num(c.life,1))*(1-.965*sat(num(c.weak))):0;
 const strain=.32*at(6,58)+.18*at(189,240)+.17*at(292,332)+.14*at(379,455);
 const gasp=.92*pulse(76,14)+.6*pulse(133,10)+.49*pulse(168,9)+.55*pulse(376,18)+.34*pulse(486,17);
 const hit=active*(.45*pulse(237,6)+.56*pulse(306,6)+.26*pulse(318,4));
 const recoil=pulse(241,12)+.85*pulse(311,11),last=at(564,612);
 const lanes=stoneOut.map(end=>1-at(end-23,end));
 const remaining=lanes.reduce((a,b)=>a+b,0)/6;
 // Decelerating clock for the orbit. Use actual elapsed time for loose
 // particles so they keep drifting after the last orbit has stopped.
 const coast=(from,to)=>{const x=Math.max(0,f-from),w=to-from;return x<w?x*x/(2*w):x-w/2};
 const clock=(f-.48*coast(0,315)-.24*coast(345,557)+.14*coast(568,612)-.34*coast(615,803))/60;
 const wave=1.47*frac(clock*.75+.091)-.09;
 const finish=1-at(870,949);
 const resting=1-strain+.084*gasp;
 const life=active*sat(resting+.407*last-(.19+.407)*at(609,797)+.032*at(757,801))*finish;
 const flare=(.17*gasp+.15*hit+.245*pulse(612,16))*(1-at(690,777));
 const gain=(1.071+.15*Math.sin(1.57*clock)**2+.24*flare)*(1-.42*at(620,787));
 const eye=active*finish*((1-strain+.134*gasp)*(.93+.25*bell(wave-.617,.129))*(1-at(610,784))+
   .413*pulse(612,34)+.051*at(709,757)+.036*pulse(852,21));
 // Field energy remains independent from gem emission. The original
 // performance sets all six gem lights to black during the fall.
 const ring=active*(1-.86*strain+.092*gasp-.135*recoil+.648*last)*(1-.24*at(627,750))*(1-at(735,750));
 const field=active*(1-.79*strain+.1*gasp-.08*recoil+.509*last)*(1-at(662,804));
 const erosion=.092*at(201,312)+.065*at(380,505)+.843*at(591,817);
 const ash=active*at(573,628)*(1-at(791,949));
 const radius=(1-.134*strain-.041*recoil+.063*last)*(1-.227*at(637,837));
 const death={frame:f,clock,ring,field,erosion,ash,lanes,radius,
   orbit:1-.09*strain+.109*last-.254*at(622,750),remaining};
 return {enabled,level:3,life,gain,wave,echo:wave-.212,hit,eye,bias:.53,flare,returning:0,gauntlet:1,time:t,death};
}
// The five entrance views share the 60 Hz opening performance. The long
// cut continues on its original phase-I idle clock after the sword settles.
const entranceStart=Object.freeze({
 H01_04_Opening_Flow:0,H01_Entrance_Flow:0,H01_Arrive:0,H01_Advance:42,H01_Set:234
});
function entranceState(c,t,frame){
 const f=Math.round(frame*1e4)/1e4,clock=f/60;
 const at=(a,b)=>smooth(a,b,f),pulse=(n,w)=>bell(f-n,w);
 const enabled=c.enabled!==false,active=enabled?sat(num(c.life,1))*(1-.965*sat(num(c.weak))):0;
 // F29 focus, F78/138/198 foot plants, F234 braking, F300 ready.
 const arm=.50*at(12,37)+.37*at(34,80)+.13*at(71,146),guard=at(42,76);
 const blade=.56*at(70,96)+.30*at(89,151)+.14*at(136,195);
 const reach=.119*at(70,83)+.406*at(84,144)+.475*at(137,204);
 const focus=pulse(29,9),step=.67*pulse(78,9)+.86*pulse(138,10)+pulse(198,11);
 const stop=pulse(234,9),settle=1-at(249,278);
 const surge=(.47*focus+.51*pulse(58,13)+step+.81*stop)*settle;
 // A second, narrower reflection runs over the fully charged bevels.
 const echo=at(220,256),sweep=at(70,84)*(1-at(201,217));
 const flash=at(216,230)*(1-at(254,273));
 const entrance={frame:f,clock,arm,guard,blade,reach,surge,sweep,echo,flash,
   bracer:at(12,52),front:.14+.59*reach,settle};
 const life=active*(.10+.90*at(10,90));
 const wave=1.47*frac(f/120+.091)-.09,breathe=.5-.5*Math.cos(6.283185*clock/4);
 const flare=.36*surge+.10*at(36,78)*(1-at(227,273));
 const gain=.73+.25*breathe+.40*flare;
 const eye=active*(.207+.26*breathe+.28*flare+.22*focus)*at(11,31);
 return {enabled,level:1,life,gain,wave,echo:wave-.212,hit:0,eye,bias:.53,flare,
   returning:0,gauntlet:1,time:t,entrance};
}
function state(input={}) {
 const n=String(input.name||''),t=Math.max(0,num(input.time)),f=t*60,len=Math.max(1,num(input.duration,2)*60),u=sat(f/len);
 const fixed=Number(input.phase),level=[1,2,3].includes(fixed)?fixed:phaseOf(n,t);
 if(level===1&&Object.hasOwn(entranceStart,n))return entranceState({...input,enabled:input.enabled!==false&&fixed!==-1},t,entranceStart[n]+f);
 if(level===3&&Object.hasOwn(deathStarts,n))return deathState({...input,enabled:input.enabled!==false&&fixed!==-1},t,deathStarts[n]+f);
 if(crossingStart[n]!==undefined&&(!fixed||fixed===-1))return transitionState({...input,enabled:input.enabled!==false&&fixed!==-1},t,crossingStart[n]+f);
 const enabled=input.enabled!==false && fixed!==-1;
 const g=input.gems||[],power=sat(num(g[0])),space=sat(num(g[1]));
 let gem=0;for(let j=0;j<6;j++)gem=Math.max(gem,sat(num(g[j])));
 const air=level===3,dual=level===2;
 const running=/Walk|Track|Sprint|Run|Advance|Strafe|Left|Right|Glide|Fly|Turn|Rush|Dash/.test(n);
 const casting=/^(?:P[23][_-]|E0[56]|D1[1-9]|D2[012]|F[123]\d)|Channel|Cast|Load|Raise|Charge|Intimidate|Roar|High|Power|Stone|Hold|Awake/.test(n);
 const attacking=/^(?:P[123][_-]|B(?:1[5-9]|2[0-4])_|M06_|S09_)|Slash|Hit_|Storm|Spin|Strike|Thrust|Attack|Whirl|Slam|Counter|Rush|Throw|Cleave|Death_Whirl/.test(n);
 const move=sat(num(input.move,running?1:0));
 // Shared clips can keep the wrist, blade and pulse on one clock across cuts.
 // Pose events and damage windows always use local time.
 const shared=input.shared===true&&(level===1||level===2);
 const pulseTime=shared?num(input.fxTime,t):t;
 const breathe=.5-.5*Math.cos(6.283185*pulseTime/(dual?3:4));
 const envelope=smooth(0,.29,u)*(1-smooth(.69,.98,u));
 let charge=sat(num(input.charge,casting?envelope:0)),attack=sat(num(input.attack,attacking?bell(u-.445,.16):0));
 let life=sat(num(input.life,1))*(1-.965*sat(num(input.weak))),hit=sat(num(input.hit)),returning=0;
 let ignite=-1,restore=-1,spent=-1,interrupt=-1,fall=-1;
 let support=0;
 const events=Array.isArray(input.events)?input.events:[];
 for(const ev of events){
   if(!ev)continue;
   const frame=num(ev[0]??ev.frame),d=f-frame,key=ev[1]??ev.name;
   if(d<-.0001)continue;
   switch(key){
    case 'plant_left':case 'plant_right':case 'step':case 'land':case 'plantFoot':
      support=Math.max(support,bell(d,7));break;
    case 'strike':case 'release':case 'power_release':case 'powerSurge':case 'sixOn':case 'sixPeak':case 'send':case 'push':case 'palm_hit':case 'first':case 'second':case 'third':
      attack=Math.max(attack,bell(d,14));ignite=frame;break;
    case 'hit_keep_cast':case 'rebound':case 'recoil':case 'phaseBreak':case 'absorb':
      hit=Math.max(hit,bell(d-2,7));break;
    case 'interrupt':case 'extinguished':case 'dim':
      if(key==='interrupt'||interrupt<0)interrupt=frame;break;
    case 'weak':case 'exhaust':case 'punish_start':spent=frame;break;
    case 'regain':case 'reacquire':case 'counterEnd':case 'punish_end':case 'return_ready':case 'ready':
      restore=frame;break;
    case 'fadeComplete':case 'deathComplete':case 'breathStops':fall=frame;break;
   }
 }
 const pulse=move*bell(frac(t*2.46+.06)-.14,.148);
 if(/^(?:Flinch|Heavy_Hit|G0[1-9]_|G1[0-6]_|Guard_(?:Break|Collapse)|F38_|F30_(?:Heavy|Light)|H07_Impact|H08_Shock|D22_Break|F39_Fall)/.test(n)){
    hit=Math.max(hit,bell(f-3,6));
    life*=1-.63*smooth(2,13,f)*(1-smooth(.39,.93,u));
 }
 if(/^(G1[45678]|H09|F30|F39|S09_Brake)/.test(n)){
   if(/(?:Weak_Hold|Down_Hold|Knee_Hold|Exposed|Fatigue|Breathe|Breaths|Stagger|_Sink|Weaken)/.test(n))life*=.11;
   else if(/Rise|Recover|Regain|Ready|To_Guard/.test(n))life*=.13+.87*smooth(.07,.84,u);
   else if(/Wounded/.test(n))life*=1-.87*smooth(.02,.23,u)*(1-smooth(.76,.993,u));
 }
 if(interrupt>=0){
   hit=Math.max(hit,bell(f-interrupt,6));
   const r=restore>interrupt?restore:Math.max(interrupt+22,len-25);
   life*=1-smooth(interrupt,interrupt+4,f)+smooth(r,r+19,f);
 }
 if(spent>=0){const r=restore>spent?restore:Math.max(spent+20,len-28);
   life*=1-.88*smooth(spent,spent+7,f)*(1-smooth(r,r+24,f));}
 let period=air?80:dual?90:120;
 if(running||attacking)period=air?61:dual?69:74;
 let wave=1.47*frac(f/period+.091)-.09;
 if(ignite>=0&&f-ignite<=53)wave=(f-ignite)*.026;
 if(n==='Heavy_Hit'||/^G15_Slide_Rise/.test(n)){
   const heavy=n!=='Heavy_Hit',h=heavy?172:28,e=heavy?239:71;
   hit=Math.max(hit,bell(f-3,6)+.32*bell(f-14,3)+(heavy?.25*bell(f-72,4):0));
   life=sat(1-smooth(4,21,f)+.11*bell(f-26,3)+.051*breathe+smooth(h,e,f));
   wave=f<h?.55-f*.024:(f-h)/(e-h)*.814;
 }
 let bias=sat(.53+.55*(space-power)),eyeGate=1,gauntlet=1;
 const twoAt={H07_Two_Stones:42,H07_Plant_Flow:126,H07_Phase_Flow:204,H07_08_Phases:204}[n];
 if(twoAt!==undefined&&f>=twoAt&&f<twoAt+133&&dual){
   const d=f-twoAt;wave=(d>=42?d-42:d)/55;bias*=smooth(41,51,d);eyeGate=smooth(15,29,d);charge=Math.max(charge,bell(d-26,13),bell(d-72,18));
 }
 let h8={H08_Phase_Flow:456,H08_Knee_Flow:348,H07_08_Phases:1056,H08_Raise:0,H08_Six_Flow:0,H08_Six:-84}[n];
 if(h8!==undefined&&f>h8-456&&f<h8+250){
   const d=f-h8;
   if(d<0)life*=1-.86*smooth(-450,-400,d)*(1-smooth(-47,0,d));
   else if(air){wave=frac(d/89)*1.47;charge=Math.max(charge,bell(d-124,44));eyeGate=smooth(20,112,d);}
 }
 if(n==='E06_Hit_Flow'&&f>=282){
   life=sat(1-smooth(282,285,f)+.14*bell(f-292,1.65)+smooth(337,351,f));
   hit=bell(f-283,3.2)+.21*bell(f-293,2.6);wave=(f-337)/33;eyeGate=smooth(351,359,f);
 }
 if(/^H1[012]|^H09_(?:10|12)/.test(n)){
   if(/^H12_/.test(n)||fall>=0)life=0;
   else if(/^H11_Release/.test(n))life*=.08*(1-u);
   else if(n==='H11_Six_Fade')life*=1-smooth(0,.93,u);
   else if(/H11_|_12_End/.test(n)){
     const origin=n==='H09_12_End_Flow'?564:n==='H10_12_End_Flow'?len-480:0;
     life*=(origin>0?.13+.87*smooth(origin-8,origin+38,f):1)*(1-smooth(origin+50,origin+214,f));
   }else life*=.33*(1-smooth(.14,.94,u));
 }
 if(n==='F30_Heavy_Flow_Air'||n==='F30_Heavy'||n==='F30_Regain'||n==='F30_Regain_Air'){
   const x=f+(/Regain/.test(n)?240:0);
   hit=bell(x-9,6)+.29*bell(x-17,2);
   life=sat(1-smooth(9,24,x)+.09*bell(x-29,2.6)+smooth(261,283,x));
   returning=smooth(230,249,x)*(1-smooth(291,300,x));
   wave=x<240?.55-x*.021:.552-(x-269)/53;
   gauntlet=x<240?1:smooth(277,299,x);
 }
 if(shared){
   life=sat(num(input.life,life));hit=sat(num(input.hit,hit));
   wave=1.47*frac(pulseTime/(dual?1.5:2)+.091)-.09;
 }
 const flare=Math.min(1.4,.71*charge+.49*attack+.25*gem+.11*move);
 const gain=(air?1.04:dual?.88:.73)+.25*breathe+.40*flare+.19*Math.max(support,pulse);
 let eye=eyeGate*life*(air?.89+.18*breathe+.46*bell(wave-.617,.129)+flare*.86:dual?.17+.78*bell(wave-.618,.124)+flare*.79:.207+.26*breathe+.28*flare);
 if(returning){const x=f+(/Regain/.test(n)?240:0);eye=Math.max(eye,smooth(247,258,x)*(1-smooth(276,300,x))*(1+.52*bell(x-262,8)))}
 if(!enabled){life=0;hit=0;eye=0}
 return {enabled,level,life:sat(life),gain,wave,echo:wave+(returning>.5?.17:-.212),hit:sat(hit),eye:Math.min(2.2,eye),bias,flare,returning,gauntlet,time:t};
}
const fragment=`
// Skin-space distances in mm keep the inlay attached when the armour bends.
varying vec3 titan_bodyRest;
uniform float titan_bodyGlow[6];
uniform vec4 titan_flowCue,titan_lensCue,titan_bodyCue,titan_contact;
uniform vec3 titan_impactColor;
float titan_glint(float v){return exp(-v*v);}
float titan_fillet(vec2 p,vec2 a,vec2 b){
 vec2 edge=b-a,delta=p-a;
 vec2 n=delta-edge*clamp(dot(delta,edge)/dot(edge,edge),0.,1.);
 return dot(n,n);
}
float titan_traceWidth(float d){
 return .82*exp(-d*.594)+.34*exp(-d*.058)+.066*exp(-d*.007);
}
float titan_currentAt(float route){
 float f=titan_flowCue.x-route,e=titan_flowCue.y-route;
 return titan_glint(f*12.)+.28*titan_glint(f*6.)+.44*titan_glint(e*17.);
}
vec3 titan_lightChannels(vec3 orig,vec3 q,float facing,float metal,float clk){
 float x=abs(q.x),y=q.y,z=q.z;
 float tier=titan_bodyCue.x,life=titan_bodyCue.y,rebound=titan_bodyCue.w;
 float jolt=titan_flowCue.w,hot=titan_flowCue.z,look=titan_lensCue.x,flare=titan_lensCue.y;
 vec3 honey=vec3(1.,.476,.099),ivory=vec3(1.,.878,.57),plasma=vec3(.49,.042,1.),ice=vec3(.033,.463,1.);
 float dual=clamp(tier-1.,0.,1.),six=clamp(tier-2.,0.,1.);
 vec3 cold=mix(plasma,ice,titan_lensCue.z),lit=mix(mix(honey,cold,dual),vec3(1.,.539,.105),six);
 vec3 col=orig;
 if(y>1012.&&x<56.&&z>33.){
   float dx=x-20.9,dy=y-1052.1-.17*dx,dz=z-65.93+.183*dx+.028*dx*dx-.166*dy;
   vec3 sclera=vec3(dx/5.85,dy/1.85,dz/2.04),iris=vec3(dx/2.,dy/1.54,dz/1.73);
   float opening=exp(-dot(sclera,sclera)),pupil=exp(-dot(iris,iris));
   float cavity=exp(-dot(sclera,sclera)*.082);
   float star=titan_glint((dx+.53*sign(q.x))/.77)*titan_glint((dy-.51)/.621)*titan_glint(dz/2.45);
   vec3 iridescence=mix(lit,vec3(1.,.961,.837),mix(.127,.177+.39*clamp(flare,0.,1.),six));
   col*=1.-mix(.39*opening,.25*cavity,dual)*min(1.,2.-titan_bodyCue.z);
   col+=(1.-dual)*ivory*(.058*opening+2.29*star)*look*smoothstep(.2,.81,facing);
   col+=dual*look*(lit*(.275*cavity+2.81*opening)+iridescence*(5.19*pupil+star*7.));
   col+=dual*lit*.071*look*titan_glint((y-1048.)/5.)*titan_glint(dx/11.)*titan_glint(dz/8.);
 }
 if(y>972.)return col;
 vec2 P=vec2(x,y);
 float metalMask=.65+.35*smoothstep(.12,.52,metal);
 float source=mix(smoothstep(-18.,18.,-q.x),smoothstep(-18.,18.,q.x),dual);
 float path=.55,filament=0.,extra=0.,bed=0.,trim=0.,node=0.;
 float tt=clk*3.83;
 if(x<196.&&y>780.){
   // Sampled borders of the pauldron and the two overlapping plates.
   float d=min(titan_fillet(P,vec2(0.,798.),vec2(24.,817.)),titan_fillet(P,vec2(24.,817.),vec2(45.,843.)));
   d=min(d,titan_fillet(P,vec2(45.,843.),vec2(85.,867.)));
   d=min(d,titan_fillet(P,vec2(85.,867.),vec2(152.,897.)));
   d=min(d,titan_fillet(P,vec2(152.,897.),vec2(176.,931.)));
   float e=min(titan_fillet(P,vec2(40.,856.),vec2(126.,904.)),titan_fillet(P,vec2(126.,904.),vec2(148.,909.)));
   float h=min(titan_fillet(P,vec2(0.,821.),vec2(15.,830.)),titan_fillet(P,vec2(15.,830.),vec2(31.,853.)));
   float front=smoothstep(82.-.43*x,104.-.43*x,z);
   filament=front*titan_traceWidth(d);
   extra=front*(titan_traceWidth(e)*.69+.46*titan_traceWidth(h));
   node=front*(titan_glint(x*.109)*titan_glint((y-800.)*.117)+titan_glint((x-154.)*.095)*titan_glint((y-899.)*.086));
   bed=front*exp(-min(d,e)*.0015);
   path=.55+mix(1.,-1.,source)*x*.001127;
   trim=.19*metal*front*titan_glint((y-831.-x*.52)/37.);
 }
 if(x>139.&&y>495.){
   // A central conductor, two fine twisting veins and a wider reflected band.
   float axis=clamp((931.-y)/382.,0.,1.);
   float cx=175.+.284*(931.-y)+.125*max(808.-y,0.)+.042*max(649.-y,0.);
   float az=atan(x-cx,z-(y<745.?(745.-y)*.31:0.));
   float reach=smoothstep(141.,178.,x)*(1.-smoothstep(926.,960.,y))*smoothstep(505.,582.,y);
   float u=axis*11.9+1.3*sin(axis*8.)+.18*sin(y*.16);
   float noise=1.8*sin(y*.28+.33*tt)+1.41*sin(y*.74)+.65*sin(y*1.08+tt);
   float r0=x-cx+10.*sin(u)+noise,r1=sin(az*1.83+u*.91+.035*noise);
   float d=min(r0*r0,2176.*r1*r1);
   float e=sin(az*2.7-.84*u+.088*noise+.21*sin(tt+az));
   float ribbon=reach*titan_traceWidth(d);
   filament=max(filament,ribbon);
   extra+=.53*reach*titan_traceWidth(1946.*e*e);
   bed=max(bed,reach*(.34+.66*exp(-d*.0037)));
   if(reach>.1)path=.55+mix(1.,-1.,source)*(.195+.36*axis);
 }
 if(y<813.&&x<147.){
   float b=min(titan_fillet(P,vec2(0.,798.),vec2(47.,776.)),titan_fillet(P,vec2(47.,776.),vec2(32.,687.)));
   b=min(b,titan_fillet(P,vec2(32.,687.),vec2(36.,650.)));
   b=min(b,titan_fillet(P,vec2(36.,650.),vec2(8.,613.)));
   float e=min(titan_fillet(P,vec2(109.,735.),vec2(60.,655.)),titan_fillet(P,vec2(60.,655.),vec2(36.,650.)));
   float front=smoothstep(86.,104.,z);
   filament=max(filament,titan_traceWidth(b)*front);
   extra+=titan_traceWidth(e)*smoothstep(23.,41.,z)*.61;
   bed=max(bed,front*exp(-b*.0022));
   if(y<798.)path=.55+(798.-y)*.00108;
 }
 if(six>0.&&y<499.){
   float b=min(titan_fillet(P,vec2(88.,340.),vec2(115.,238.)),titan_fillet(P,vec2(115.,238.),vec2(127.,126.)));
   b=min(b,titan_fillet(P,vec2(127.,126.),vec2(143.,81.)));
   float front=smoothstep(-4.,10.,z);
   filament=mix(filament,titan_traceWidth(b)*front,six);
   extra=mix(extra,.46*titan_traceWidth(titan_fillet(P,vec2(87.,254.),vec2(113.,122.)))*front,six);
   bed=mix(bed,front*exp(-b*.0024),six);
   path=.76+(553.-y)*.00098;
 }
 // Carry the shoulder pulse across the rear chevrons, visible in gauntlet close-ups.
 if(z<-32.&&x<191.&&y>566.){
   float rear=1.-smoothstep(-89.,-44.,z);
   float backA=min(titan_fillet(P,vec2(169.,930.),vec2(73.,881.)),titan_fillet(P,vec2(73.,881.),vec2(29.,801.)));
   backA=min(backA,titan_fillet(P,vec2(29.,801.),vec2(0.,785.)));
   float backB=min(titan_fillet(P,vec2(139.,896.),vec2(90.,862.)),titan_fillet(P,vec2(90.,862.),vec2(42.,783.)));
   float spine=min(titan_fillet(P,vec2(0.,785.),vec2(34.,753.)),titan_fillet(P,vec2(34.,753.),vec2(23.,671.)));
   spine=min(spine,titan_fillet(P,vec2(23.,671.),vec2(47.,636.)));
   filament=max(filament,rear*titan_traceWidth(min(backA,spine)));
   extra+=rear*.68*titan_traceWidth(backB);
   bed=max(bed,rear*exp(-min(backA,spine)*.0021));
   if(x<160.)path=y>787.?.55+mix(1.,-1.,source)*x*.001127:.55+(787.-y)*.00112;
 }
 float ripple=mix(titan_currentAt(path),titan_currentAt(.55-abs(path-.55)),rebound);
 float charge=mix(mix(.22+.78*source,.39+.61*source,dual),1.,six);
 if(x<60.||y<492.)charge=1.;
 if(y<790.&&x<141.)charge*=mix(mix(.21,.56,dual),1.,six);
 vec3 channel=mix(plasma,ice,clamp(.53+.45*sin(17.*path-tt)*.73+.83*(titan_lensCue.z-.5),0.,1.));
 vec3 strand=mix(mix(ivory,channel,dual),mix(honey,ivory,.38),six);
 vec3 accent=mix(mix(honey,mix(ice,plasma,.78),dual),mix(vec3(.36,.147,1.),ice,.32),six);
 float base=mix(mix(.264,.438,dual),.572,six);
 float k=charge*life*hot*(1.-smoothstep(942.,972.,y));
 // Leave the fine metal engraving visible beneath the phase-II pulse.
 if(dual>six&&q.x>185.){
   float cuff=(dual-six)*smoothstep(199.,259.,q.x)*(1.-smoothstep(688.,800.,y));
   k*=1.-.57*cuff;
   col+=life*cuff*(.037+.083*(1.-clamp(facing,0.,1.)))*mix(vec3(.27,.06,.61),vec3(.047,.27,.53),titan_lensCue.z);
 }
 float outline=pow(1.-clamp(facing,0.,1.),2.43);
 float flash=titan_glint((path-.55)*3.25)*jolt*(1.-smoothstep(939.,972.,y));
 float gate=1.-rebound*smoothstep(.032,.164,abs(path-.55)-(.55-titan_flowCue.x));
 float current=base+2.72*ripple+.493*flare;
 col+=gate*k*metalMask*(strand*(filament+node*.624)*current+accent*extra*(base+1.64*titan_currentAt(path+.051)+.36*flare));
 col+=gate*k*lit*(trim*.47+bed*(.035+.313*ripple)+outline*(.048+.267*ripple+.101*flare));
 col+=flash*(.051+filament*1.9+outline*1.27+bed*.647)*vec3(1.,.795,.678);
 if(q.x>215.&&y<756.){
   vec3 p=q-vec3(6.35,0.,0.);
   {float d=distance(p,vec3(330.942,548.636,112.976));col+=titan_bodyGlow[0]*vec3(0.54,0.036,1.)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
   {float d=distance(p,vec3(332.209,537.22,81.377));col+=titan_bodyGlow[1]*vec3(.012,.325,1.)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
   {float d=distance(p,vec3(310.884,560.677,143.165));col+=titan_bodyGlow[2]*vec3(1.,.016,.038)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
   {float d=distance(p,vec3(324.633,581.865,94.574));col+=titan_bodyGlow[3]*vec3(1.,.618,.045)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
   {float d=distance(p,vec3(301.906,720.366,23.075));col+=titan_bodyGlow[4]*vec3(.014,1.,.277)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
   {float d=distance(p,vec3(272.593,715.525,64.24));col+=titan_bodyGlow[5]*vec3(1.,.173,.008)*(3.1*titan_glint(d/8.)+.43*titan_glint(d/17.));}
 }
 return col;
}
`;
// One extra transparent draw call on the full rig. Anchors are evaluated after the
// skeleton has its final pose, including corrective morph targets and inset cameras.
function makeMantle(T,skin){
 const vertices=skin.geometry.attributes.position.count,trial=vertices===146247;
 if(!skin.isSkinnedMesh||(!trial&&vertices!==142997)||!skin.getVertexPosition||
    !T.ShaderMaterial||!T.BufferGeometry||!T.Float32BufferAttribute||!T.Mesh||!T.Vector3)return null;
 const geo=new T.BufferGeometry(),pos=[],tex=[],index=[];
 const count=92;
 for(let i=0;i<count;i++){
   const a=i*4;
   for(let k=0;k<4;k++){pos.push(0,0,0);tex.push(k===1||k===2?1:-1,k>=2?1:-1)}
   index.push(a,a+1,a+2,a,a+2,a+3);
 }
 const stream=new T.Float32BufferAttribute(pos,3),size=new T.Float32BufferAttribute(new Float32Array(count*4*3),3);
 geo.setAttribute('position',stream);geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
 geo.setAttribute('spark',size);geo.setIndex(index);
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
   uniforms:{mantleTint:{value:new Float32Array(3)}},
   vertexShader:`attribute vec3 spark; varying vec2 spot; varying float strength;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      p.xy+=uv*spark.xy*length(modelViewMatrix[0].xyz);
      strength=spark.z;spot=uv;
      gl_Position=projectionMatrix*p;
    }`,
   fragmentShader:`varying vec2 spot;varying float strength;uniform vec3 mantleTint;
    void main(){
      float r=dot(spot,spot);
      float halo=exp(-4.3*r),core=exp(-19.*r);
      gl_FragColor=vec4(mix(mantleTint,vec3(1.),core*.51),strength*(.33*halo+.81*core)*(1.-smoothstep(.64,1.,r)));
    }`
 });
 const cloud=new T.Mesh(geo,mat);cloud.name='Titan | local luminance';cloud.visible=false;
 cloud.frustumCulled=false;cloud.renderOrder=7;cloud.raycast=()=>{};skin.add(cloud);
 // All three trial rigs share the same decimated rest mesh. Eye centres use
 // barycentric coordinates on its own eyelids, never high-res indices.
 const points=trial
   ?[117744,117759,130605,107464,97421,94148,122642,138875,145158,140691,122673,97673,100915,113928,138189]
   :[411696,410587,30277,32232,251442,302206,303502,381906,471538,471212,491078,621032,624558,647334,682862];
 const lids=trial
   ?[[.375013,117742,.463448,117725,.161539],[.190332,117738,.612695,114755,.196973]]
   :[[.4809,411683,.1965,411681,.3226],[.0862,410592,.5658,410583,.348]];
 const paths=[0,0,0,.14,.234,.31,.387,.46,.55,.64,.713,.79,.866,.96,1.1];
 const local=points.map(()=>new T.Vector3());
 const eye=new T.Vector3(),tmp=new T.Vector3();
 function stamp(i,x,y,z,w,h,v){
   for(let j=i*4;j<i*4+4;j++){stream.setXYZ(j,x,y,z);size.setXYZ(j,w,h,v);}
 }
 // Updating before traversal lets Three upload dynamic geometry on this same frame.
 return {update(s){
    cloud.visible=s.enabled&&(s.life>.02||s.eye>.015||s.hit>.02);
    if(!cloud.visible)return;
    const {level,eye:look,life,flare,wave,gain,bias,time:t}=s;
    const tint=mat.uniforms.mantleTint.value;
    const dual=s.transition?s.transition.two-s.transition.six:Number(level===2);
    const air=s.transition?s.transition.six:Number(level===3);
    const first=1-dual-air;
    tint.set([1-dual*(.30+.43*bias),(.71+flare*.092)*(1-dual)+dual*(.33+.44*bias),(.295+flare*.168)*(1-dual)+dual]);
    for(let i=0;i<points.length;i++)titanRead(skin,points[i],local[i]);
    for(let i=0;i<2;i++){
      const p=local[i];
      const [wa,b,wb,c,wc]=lids[i];
      p.multiplyScalar(wa).addScaledVector(titanRead(skin,b,eye),wb).addScaledVector(titanRead(skin,c,tmp),wc);
      stamp(i,p.x,p.y,p.z,.022+flare*.009,.008+flare*.003,(1-first)*.39*look);
    }
    for(let i=2;i<points.length;i++){
      const p=local[i],route=first*paths[i]+(1-first)*(1.1-paths[i]);
      const pulse=bell(route-wave,.09)+.36*bell(route-s.echo,.066);
      const weight=route>.56?.34+.66*air:1;
      const v=life*gain*weight*(.085+.53*pulse)+s.hit*.43*bell(route-.55,.14);
      const width=i===8?.057:.042;
      stamp(i,p.x,p.y,p.z,width,width*.67,i>=12?v*(1-.45*dual):v);
    }
    // Narrow wrist sparks at rest. In flight the outer band travels up and away.
    for(let i=points.length;i<count;i++){
      const slot=i-points.length,k=slot%13,base=local[2+k],side=k<6?-1:1;
      const age=frac(i*.618034+t*(.46+.24*frac(i*.371))),a=i*45.137+1.6*age;
      const spread=(.071+.066*air)*age;
      const dist=(.016+spread)*(.56+.43*frac(i*.5527));
      const mask=air+first*(k<5&&slot<45?.83:0)+dual*(k>7?.92:0);
      const alpha=life*mask*(.42+.35*flare)*Math.sin(age*Math.PI)*(.4+.6*frac(i*.327));
      const radius=.0032+.0065*frac(i*.277);
      stamp(i,base.x+side*(dist+.012*Math.sin(a)),base.y+age*spread+.026*Math.sin(a),base.z+dist*Math.cos(a),radius,radius*(.97+age),alpha);
    }
    stream.needsUpdate=size.needsUpdate=true;
   },dispose(){skin.remove(cloud);geo.dispose();mat.dispose()}};
}
// Stage I: a shared pulse runs down the right bracer, across the knuckles
// and into the crossguards. Skill players own their blade and impact clocks.
function readArc(s,input){
 const t=s.time,data=input.bladeCue;
 let edge=t*.49+.038*Math.sin(t*1.63);
 const rest=.17+.55*(.5+.5*Math.cos(edge*2*Math.PI-1.7))**3+.28*(.5+.5*Math.sin(t*6.86+.32))**4;
 const cycle=frac(t*.83+.048);
 const arc=Math.max(rest,.97*bell(cycle-.135,.104));
 if(data)edge=num(data.phase,edge);
 const power=sat(data?num(data.level)+.21*s.flare:s.flare*.84+.34*sat(s.gain-.89));
 const shock=sat(Math.max(s.hit,num(data?.boost),num(input.attack)*.77));
 const reach=data?smooth(.01,.25,num(data.reach,1)):1;
 const beat=data?(.43*arc+.57*bell(frac(edge+.69)-.49,.215)):arc;
 if(s.entrance){
   const q=s.entrance;
   return {power:sat(power+.47*q.surge),shock:.37*q.surge,reach,edge,
     beat:beat+(.51+.26*q.surge-beat)*.65*q.settle,cycle};
 }
 if(s.level!==2&&!s.transition)return {power,shock,reach,edge,beat,cycle};
 // The gauntlet starts the travelling pulse. At a strike the hand, blade
 // and rings respond on the same frame. Seek and reverse use the same path.
 const stone=Math.max(sat(num(input.gems?.[0])),sat(num(input.gems?.[1])));
 const charge=sat(.66*s.flare+.22*stone+.18*power);
 const launch=bell(s.wave-.056,.146);
 const arrival=bell(s.wave-.336,.162);
 const flowIn=(.32+.68*charge)*arrival;
 const relay=sat(.78*shock+.37*charge+.22*beat+.49*launch);
 const transfer=sat(.59*beat+.22*charge+.53*flowIn+.18*shock);
 const mix=s.transition?.two??1;
 return {power:sat(power*(1-.16*mix)+mix*(.165*charge+.115*flowIn)),shock,reach,edge,
   beat:beat+(transfer-beat)*mix,cycle,relay};
}
function makeArc(T,skin,owner){
 if(!skin.skeleton||!T.Group||!T.ShaderMaterial||!T.BufferGeometry||!T.Float32BufferAttribute)return null;
 const bone=n=>skin.skeleton.bones.find(b=>b.name===n||b.name.replace(/[.]/g,'')===n);
 const hand=bone('HandR'),elbow=bone('ForearmR'),middle=bone('Middle1R'),index=bone('Index1R'),little=bone('Pinky1R');
 if(!hand||!elbow||!middle||!index||!little)return null;
 const sword=hand.getObjectByName('Blade')||owner.getObjectByName('Blade');
 const v=()=>new T.Vector3(),batch=new T.Group();
 batch.name='Titan | phase I current';batch.visible=false;skin.add(batch);
 const u={},data=batch.userData;
 for(const key of ['forearm','knuckle','normalR','binormalR','rail','edgeX','edgeY','edgeZ','fingers','backR'])u[key]={value:v()};
 for(const key of ['timeR','powerR','loadR','flashR','travelR','gripR','phaseR'])u[key]={value:0};
 u.ignitionR={value:1};u.bridgeR={value:1};
 const {forearm:{value:arm},knuckle:{value:tip},normalR:{value:out},binormalR:{value:side},
   rail:{value:pivot},edgeX:{value:ex},edgeY:{value:ey},edgeZ:{value:ez},fingers:{value:breadth},backR:{value:dorsal}}=u;
 const tmp=v(),aux=v(),bladeDelta=v(),unit=v();
 const vs=`
 uniform float timeR,powerR,loadR,flashR,travelR,gripR,phaseR;
 uniform float ignitionR,bridgeR;
 uniform vec3 forearm,knuckle,normalR,binormalR,rail,edgeX,edgeY,edgeZ,fingers,backR;
 const float tau=6.28318530718;
 float hash(float p){return fract(sin(p*31.47+11.79)*4158.17);}
 float lumin(float x){return exp(-x*x);}
 float lineNoise(float p){
   return mix(hash(floor(p)),hash(floor(p)+1.),fract(p))-.5;
 }
 // Crossfade two jagged paths instead of re-seeding every video frame.
 float shockNoise(float l,float j,float age){
   float a=floor(age),s=smoothstep(.28,.92,fract(age));
   float z=l*13.+j*71.;
   float r=mix(lineNoise(z+29.*a),lineNoise(z+29.*(a+1.)),s);
   return r+.57*lineNoise(z*2.54+age)+.34*lineNoise(z*5.1-age*.57);
 }
 vec3 cuff(float lane,float l){
   float t=timeR;
   float q=lane*2.094+.76+.37*sin(4.1*l+lane+t*2.9)+.83*l+.153*sin(t*4.+lane);
   vec3 r=normalR*cos(q)+binormalR*sin(q);
   vec3 n=binormalR*cos(q)-normalR*sin(q);
   float f=smoothstep(.61,1.,l);
   float radius=.052+.025*(1.-smoothstep(.08,.775,l))+.006*sin(4.1*l+.4);
   vec3 bracer=forearm*(.958-1.41*l)+r*radius;
   vec3 nail=knuckle+fingers*(.029*cos(lane*2.16+.31))+
     backR*(.012+.023*(1.-smoothstep(.78,1.,l)))+r*.008;
   vec3 p=mix(bracer,nail,f);
   float j=timeR*7.7+lane;
   return p+(.51+.49*sin(l*3.14159))*(r*.011*shockNoise(l,lane,j)+n*.017*shockNoise(l,lane+4.,j));
 }
 vec3 guard(float handSide,float l){
   float h=handSide<.5?-1.:1.;
   float offset=.041*sin(3.14159*l);
   vec3 base=cuff(handSide,1.);
   vec3 terminal=rail+h*(edgeX*.197+edgeY*.066)+edgeZ*.016;
   vec3 p=mix(base,terminal,l);
   p+=(normalR*.58+backR*.6)*offset;
   p+=sin(3.14159*l)*(edgeY*(.017*shockNoise(l,handSide+8.,timeR*9.))+
      edgeZ*(.021*shockNoise(l,handSide+13.,timeR*8.1)));
   return p;
 }
 vec3 path(float lane,float x){
   if(lane<2.5)return cuff(lane,x);
   if(lane<5.5){
     float j=lane-3.;
     float k=.17+.21*j+.061*sin(3.8*timeR+lane);
     vec3 p=cuff(j,k+x*.226);
     p+=(binormalR*sin(1.73*lane)+normalR*cos(1.73*lane))*
       (.028*x+.017*x*shockNoise(x,j+17.,timeR*7.));
     return p+forearm*.041*sin(3.14159*x);
   }
   if(lane<7.5)return guard(lane-6.,x);
   // A short, broken discharge crossing the metal seam at the wrist.
   float q=1.63+3.92*x+1.28*sin(3.*timeR);
   vec3 r=normalR*cos(q)+binormalR*sin(q);
   return forearm*(.162+.088*sin(q+timeR)+.038*shockNoise(x,21.,timeR*8.))+
     r*(.061+.009*shockNoise(x,24.,timeR*5.));
 }
 // Grow the first current from the forearm down to the knuckles. Only
 // then close the two bridges to the crossguards, in sword-local space.
 float wakeR(float x,float phase){
   if(phase>=1.)return 1.;
   float d=1.21*phase-.08-x;
   return smoothstep(-.071,.122,d)*(1.+1.46*lumin((d-.08)*11.)*(1.-smoothstep(.82,1.,phase)));
 }
 float weight(float j,float x){
   float t=timeR;
   float f=fract(travelR*2.+j*.347);
   float gate=.25+.70*smoothstep(.01,.31,f)*(1.-smoothstep(.44,.95,f));
   float heat=.29+.77*lumin((x-(1.68*f-.32))*4.2);
   float ends=smoothstep(0.,.058,x)*(1.-smoothstep(.934,1.,x));
   float gain=gate*(heat+.24+.21*loadR);
   if(j<2.5)gain*=j<.5?1.2:.94;
   else if(j<5.5)gain*=.74*pow(1.-x,.4);
   else if(j<7.5){
     float h=j<6.5?-1.:1.;
     float hot=lumin((fract(phaseR+.69-.079*h)-.118)*8.);
     gain=gripR*(.28+.41*gate+.52*heat+.55*hot+.21*loadR);
   }else gain*=.68;
   if(ignitionR<1.){
     float along=j<2.5?x:j<5.5?.17+.21*(j-3.)+.226*x:.82;
     gain*=wakeR(along,ignitionR);
   }
   if(j>=5.5&&j<7.5)gain*=wakeR(x,bridgeR);
   return ends*powerR*gain;
 }
 float span(){return length(modelViewMatrix[0].xyz);}
 float depth(vec3 p){return projectionMatrix[3][3]>.5?1.:max(.01,-p.z);}
 `;
 const fs=`
 varying float intensity;
 vec4 light(vec3 rgb){return vec4(rgb,min(1.,max(rgb.r,max(rgb.g,rgb.b))));}
 const vec3 sun=vec3(1.,.952,.82),gold=vec3(1.,.596,.176);
 `;
 function create(name,pos,uv,indices,vertex,frag){
   const geometry=new T.BufferGeometry();
   geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);
   const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,depthTest:true,
     toneMapped:false,side:T.DoubleSide,blending:T.CustomBlending,
     blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
     vertexShader:vs+vertex,fragmentShader:fs+frag});
   m.forceSinglePass=true;
   const o=new T.Mesh(geometry,m);o.name='Titan | '+name;
   o.renderOrder=8;o.frustumCulled=false;o.raycast=()=>{};
   if(o.layers&&skin.layers)o.layers.mask=skin.layers.mask;
   batch.add(o);
 }
 {
   const pos=[],uv=[],idx=[];
   for(let j=0;j<9;j++){
     const n=j<3?91:j<6?39:69;
     for(let i=0;i<=n;i++){
       const k=pos.length/3;
       for(const h of [-1,1]){pos.push(j,i/n,h);uv.push(i/n,h)}
       if(i<n)idx.push(k,k+1,k+2,k+1,k+2,k+3);
     }
   }
   create('platinum arcs',pos,uv,idx,`
    varying float lateral,intensity,core;
    void main(){
      float j=position.x,f=position.y;
      vec3 p=(modelViewMatrix*vec4(path(j,f),1.)).xyz;
      vec3 d=mat3(modelViewMatrix)*(path(j,min(1.,f+.006))-path(j,max(0.,f-.006)));
      vec2 a=d.xy;
      if(projectionMatrix[3][3]<.5)a+=d.z*p.xy/max(-p.z,.01);
      float width=(.0084+.0014*loadR+.002*flashR)*span()+.0046*depth(p)/projectionMatrix[1][1];
      lateral=position.z;
      p.xy+=vec2(-a.y,a.x)/max(length(a),.000001)*lateral*width;
      intensity=weight(j,f);
      core=(j>=3.&&j<6.)?.067:.098;
      gl_Position=projectionMatrix*vec4(p,1.);
    }`,`
    varying float lateral,core;
    void main(){
      float r=lateral*lateral,w=max(core*.78,fwidth(lateral)*.46);
      float sharp=exp(-r/(w*w))*min(1.31,core*1.54/w);
      float skirt=.43*exp(-r*17.)+.12*exp(-r*3.98);
      gl_FragColor=light((sun*sharp+gold*skirt)*intensity*(1.-r));
    }`);
 }
 {
   const pos=[],uv=[],idx=[];
   for(let i=0;i<44;i++){
     const k=i*4;
     for(let j=0;j<4;j++){
       pos.push(i,frac(i*.7549+.241),frac(i*.618+.5));uv.push(j===1||j===2?1:-1,j<2?-1:1);
     }
     idx.push(k,k+1,k+2,k,k+2,k+3);
   }
   create('grip sparks',pos,uv,idx,`
     varying float intensity,broad;
     varying vec2 pointUV;
     void main(){
       float i=position.x,h=position.y,q=position.z;
       float lane=mod(i,3.);
       float f=fract(h+timeR*(1.42+q*.71));
       vec3 pt;
       float size;
       broad=step(i,5.5);
       if(i<6.){
         float x=i<3.?(.38+.51*travelR):.87;
         pt=i<3.?cuff(lane,x):i<5.?guard(i-3.,.928):cuff(1.,.984);
         size=i==5.?.073:.039;
         intensity=i==5.?powerR*.42:i<3.?weight(lane,x)*.51:gripR*powerR*(.29+loadR*.34);
         if(i>=3.)intensity*=i==5.?wakeR(.93,ignitionR):wakeR(.928,bridgeR);
       }else{
         pt=cuff(lane,.24+.74*q);
         pt+=normalR*(.015+.042*h)*f+binormalR*((q-.5)*.083*f)+forearm*(.19*f);
         size=.005+.008*q;
         intensity=powerR*(.25+.89*h)*sin(f*3.14159)*(.59+.53*loadR);
         intensity*=wakeR(.24+.74*q,ignitionR);
       }
       vec3 p=(modelViewMatrix*vec4(pt,1.)).xyz;
       p.xy+=uv*max(size*span(),.005*depth(p)/projectionMatrix[1][1]);pointUV=uv;
       gl_Position=projectionMatrix*vec4(p,1.);
     }`,`
     varying float broad;
     varying vec2 pointUV;
     void main(){
       vec2 p=pointUV;
       float r=dot(p,p);
       float core=exp(-(36.+151.*broad)*r);
       float flare=.67*exp(-5.*abs(p.x)-63.*abs(p.y))+.19*exp(-7.*abs(p.y)-72.*abs(p.x));
       vec3 glow=sun*(1.28*core+flare)+gold*exp(-r*6.9)*.54;
       gl_FragColor=light(glow*intensity);
     }`);
 }
 const point=(joint,target)=>skin.worldToLocal(joint.getWorldPosition(target)).sub(batch.position);
 function sampleSword(){
   // A released blade can still be parented to the wrist. Test distance
   // against its finite grip, not against the bone's parent or a clip name.
   if(!sword)return 0;
   for(let p=sword;p&&p!==owner;p=p.parent)if(!p.visible||p.scale.lengthSq()<1e-7)return 0;
   point(sword,pivot);
   if(pivot.lengthSq()>.068)return 0;
   const axis=(q,i)=>skin.worldToLocal(sword.localToWorld(q.set(0,0,0).setComponent(i,1))).sub(batch.position).sub(pivot);
   axis(ex,0);axis(ey,1);axis(ez,2);
   const scale=Math.min(ex.length(),ey.length(),ez.length());
   if(scale<.12)return 0;
   const projection=tmp.subVectors(tip,pivot).dot(ex)/Math.max(1e-6,ex.lengthSq());
   bladeDelta.copy(tmp).addScaledVector(ex,-Math.min(.16,Math.max(-.16,projection)));
   return (1-smooth(.094,.13,bladeDelta.length()/scale))*smooth(.12,.8,scale);
 }
 return {
   update(s,clip){
     batch.visible=false;data.contact=0;data.pulse=0;
     if(!s.enabled||!s.platinum||clip.arc===false||s.life<.024||s.transition?.arm===0||s.entrance?.arm===0)return;
     skin.worldToLocal(hand.getWorldPosition(batch.position));
     point(elbow,arm);point(middle,tip);
     point(index,breadth).sub(point(little,tmp)).normalize();
     dorsal.crossVectors(tip,breadth).normalize();
     // Portal shots can mask the edge before scaling the physical blade away.
     const held=s.level===2&&s.platinum.reach===0?0:sampleSword();
     if(held>0){
       if(dorsal.dot(bladeDelta)<0)dorsal.negate();
     }else{
       pivot.set(0,0,0);ex.set(0,0,0);ey.set(0,0,0);ez.set(0,0,0);
     }
     unit.copy(arm).normalize();
     out.copy(dorsal).addScaledVector(unit,-unit.dot(dorsal));
     if(out.lengthSq()<.005)out.crossVectors(breadth,unit);
     out.normalize();side.crossVectors(unit,out).normalize();
     const k=s.platinum;
     const q=s.entrance;
     const weight=s.transition?s.transition.arm*(1-.06*s.transition.two):s.level===2?.94:1;
     const strength=q?q.arm*(1+.16*q.settle):smooth(.015,.87,s.life);
     const amount=(.73+.62*k.beat+.43*k.power+.33*k.shock)*strength*weight;
     data.contact=held;data.pulse=amount*(.74+.26*held);
     u.timeR.value=s.time;u.powerR.value=data.pulse;
     u.flashR.value=k.shock;u.loadR.value=k.power;
     u.ignitionR.value=q?.bracer??1;u.bridgeR.value=q?.guard??1;
     u.gripR.value=held*(.52+.48*k.reach)*u.bridgeR.value;
     u.travelR.value=k.cycle;u.phaseR.value=k.edge;
     batch.visible=true;batch.updateMatrixWorld(true);
   },
   dispose(){
     skin.remove(batch);
     for(const m of batch.children){m.geometry.dispose();m.material.dispose()}
   }
 };
}
// Phase II. All distances below are measured in the skinned rig's own space.
// Two batches serve the main camera and the detail cameras. They use the
// clip clock and current pose only, so seeks never inherit stale trail data.
function makeHalo(T,skin){
 if(!T.Group||!T.ShaderMaterial||!T.BufferGeometry||!T.Float32BufferAttribute||!skin.skeleton)return null;
 const bone=n=>skin.skeleton.bones.find(b=>b.name.replace(/[._]/g,'')===n);
 const wrist=bone('HandL'),elbow=bone('ForearmL'),mid=bone('Middle1L');
 if(!wrist||!elbow||!mid)return null;
 const v=()=>new T.Vector3(),root=new T.Group();
 root.name='Titan | phase II halo';root.visible=false;skin.add(root);
 const z=v(),x=v(),y=v(),a=v(),b=v(),na=v(),nb=v(),tmp=v(),tmp2=v(),finger=v();
 const high=skin.geometry.attributes.position.count===142997&&!!skin.getVertexPosition;
 const values={along:z,outward:x,across:y,powerAt:a,spaceAt:b,powerN:na,spaceN:nb};
 const u=Object.fromEntries(Object.entries(values).map(([key,value])=>[key,{value}]));
 for(const key of ['cycleTime','violet','cyan','heat','tremor'])u[key]={value:0};
 const vs=`
 uniform vec3 along,outward,across,powerAt,spaceAt,powerN,spaceN;
 uniform float cycleTime,violet,cyan,heat,tremor;
 const float tau=6.28318530718;
 const vec3 blue=vec3(.16,.711,1.),purp=vec3(.69,.204,1.);
 float bell(float x){return exp(-x*x);}
 float rigScale(){return length(modelViewMatrix[0].xyz);}
 float depth(vec3 p){return projectionMatrix[3][3]>.5?1.:max(.01,-p.z);}
 vec3 eye(vec3 p){return projectionMatrix[3][3]>.5?vec3(0.,0.,1.):normalize(-p);}
 vec3 coil(float rad,float angle,float dist){
   return (outward*cos(angle)+across*sin(angle))*rad+along*dist;
 }
 // Three open, slightly inclined orbits and a loose violet spiral.
 vec3 ring(float j,float f){
   float t=cycleTime;
   float phi=t+j*2.37+.37*sin(t+j)+f*(j<.5?6.04:5.16);
   float roll=.11*sin(t+2.1*j);
   float r=(.132-.0091*j+.0045*sin(phi*2.+t+j)+.003*sin(t+j*1.72))*(1.+.113*heat-.17*tremor);
   float offset=.003-.020*j+.022*cos(phi+j*2.+roll)+.008*sin(phi*2.-t);
   return coil(r,phi,offset+.009*(f-.5));
 }
 // Forks originate at the power facet and roll up the cuff toward the elbow.
 vec3 spark(float lane,float f){
   float t=cycleTime,h=lane-4.;
   float q=fract(t/tau*(h<.5?3.:4.)+.277*h);
   float l=mix(smoothstep(.56,.99,q),smoothstep(0.,.39,q),f);
   float bend=.56*sin(t*2.+h*3.)+.82*(h-1.)+.224*sin(6.*l+t*3.+h);
   float jitter=.0036*sin(52.*l+3.*t+h)+.0019*sin(134.*l-8.*t+h*2.)+.0008*sin(221.*l+11.*t);
   float fork=step(2.5,h);
   vec3 rail=coil(.064+.009*sin(3.1*l)+.005*sin(7.*l+h),bend,.024-.192*l);
   vec3 p=mix(powerAt+.002*powerN,rail,smoothstep(0.,.37,l));
   vec3 noise=(outward*jitter+across*(.0034*sin(42.*l+3.*t)+.0017*sin(93.*l-6.*t)+.001*sin(214.*l)))+along*(.003*sin(69.*l+2.*t));
   return p+noise*sin(3.14159*l)+fork*across*.012*l;
 }
 vec3 path(float j,float f){return j<3.5?ring(j,f):spark(j,f);}
 `;
 const fs=`
 varying vec4 ink;
 float bell(float x){return exp(-x*x);}
 // Custom premultiplied light on both transparent and opaque WebGL canvases.
 vec4 light(vec3 rgb){return vec4(rgb,min(1.,max(rgb.r,max(rgb.g,rgb.b))));}
 `;
 function add(name,data,st,tri,vertex,fragment,order){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(data,3));
   g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(tri);
   const m=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,
     side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
     blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
     uniforms:u,vertexShader:vs+vertex,fragmentShader:fs+fragment,toneMapped:false});
   m.forceSinglePass=true;
   const batch=new T.Mesh(g,m);batch.name='Titan | '+name;batch.renderOrder=order;
   batch.frustumCulled=false;batch.raycast=()=>{};root.add(batch);
 }
 {
   const pos=[],st=[],faces=[],segments=112;
   for(let j=0;j<8;j++)for(let k=0;k<=segments;k++){
     const i=pos.length/3;
     for(const side of [-1,1]){pos.push(j,k/segments,side);st.push(k/segments,side)}
     if(k<segments)faces.push(i,i+1,i+2,i+2,i+1,i+3);
   }
   add('wrist currents',pos,st,faces,`
    varying float lateral,bolt;
    varying vec4 ink;
    void main(){
      float j=position.x,f=position.y,t=cycleTime;
      vec3 pt=path(j,f),dir=path(j,f+.003)-path(j,f-.003);
      vec3 p=(modelViewMatrix*vec4(pt,1.)).xyz;
      vec3 tangent=mat3(modelViewMatrix)*dir;
      vec3 perp=normalize(cross(tangent,eye(p))+vec3(.00000001));
      bolt=step(3.5,j);
      float width=mix(.0072,.0068,bolt)*rigScale()+.0044*depth(p)/projectionMatrix[1][1];
      p+=perp*position.z*width;
      float ends=smoothstep(.0,.093,f)*(1.-smoothstep(.875,1.,f));
      float head=bell((f-.795)*14.);
      if(j<3.5){
        float pulse=.53+.36*sin(f*8.+t+j*1.9)+.16*cos(29.*f-t*3.+j);
        float dash=.13+.87*smoothstep(-.03,.81,pulse);
        float pattern=j<.5?1.:j<1.5?.76:j<2.5?.51:.61;
        float blend=clamp(.105+.21*sin(f*5.+j+t)+.44*step(1.5,j)+.45*step(2.5,j),0.,1.);
        float facing=dot(normalize(mat3(modelViewMatrix)*pt),eye(p));
        float gain=pattern*mix(cyan,violet,blend)*(.16+.65*dash+.37*head);
        ink=vec4(mix(blue,purp,blend),gain*ends*(1.-.54*smoothstep(.36,.89,facing)));
      }else{
        float h=j-4.;
        float phase=fract(t/tau*(h<.5?3.:4.)+.277*h);
        float burst=pow(max(0.,sin(3.14159*phase)),1.46)*(.36+.18*heat);
        ink=vec4(mix(purp,vec3(.949,.61,1.),.105+.21*head),violet*burst*ends*(j>6.5?.38:1.));
      }
      lateral=position.z;gl_Position=projectionMatrix*vec4(p,1.);
    }`,`
    varying float lateral,bolt;
    void main(){
      float w=max(.070+.018*bolt,.46*fwidth(lateral));
      float fine=bell(lateral/w)*min(1.12,(.122+.009*bolt)/w);
      float flare=.159*bell(lateral*3.6)+.058*bell(lateral*1.69);
      vec3 tint=mix(ink.rgb,vec3(.94,.941,1.),.23+.08*bolt);
      gl_FragColor=light((fine*tint+flare*ink.rgb)*ink.a);
    }`,8);
 }
 {
   const pos=[],st=[],faces=[];
   for(let i=0;i<104;i++){
     const k=pos.length/3;
     for(let j=0;j<4;j++){
       pos.push(i,frac(.61803399*i+.371),frac(.7534923*i+.51));st.push(j===1||j===2?1:-1,j>=2?1:-1)
     }
     faces.push(k,k+1,k+2,k,k+2,k+3);
   }
   add('twin gem light',pos,st,faces,`
    varying vec2 uvSpot;
    varying vec4 ink;
    varying float facet;
    void main(){
      float i=position.x,h=position.y,v=position.z,t=cycleTime;
      vec3 at;
      float size;
      facet=1.-step(1.5,i);
      if(i<1.5){
        vec3 normal=i<.5?powerN:spaceN;
        at=(i<.5?powerAt:spaceAt)+normal*.002;
        vec3 p=(modelViewMatrix*vec4(at,1.)).xyz;
        float face=smoothstep(-.18,.53,dot(eye(p),normalize(mat3(modelViewMatrix)*normal)));
        size=.051+.01*heat;
        ink=vec4(i<.5?vec3(.766,.11,1.):vec3(.025,.62,1.),(i<.5?violet:cyan)*face*.87);
      }else{
        float j=mod(i,4.);
        float f=fract(h+t/tau*(v>.58?2.:1.));
        float life=sin(3.14159*f);
        at=ring(j,i<6.?.816:f);
        if(i>=32.){
          at*=.88+v*.32;
          at+=along*(.07*sin(h*35.)-.056*f)+outward*.024*sin(63.*h+t);
        }
        float fade=.48+.51*sin(t*3.+h*67.);
        size=i<6.?.014:.004+.007*v*v;
        float tone=step(2.5,j);
        ink=vec4(mix(blue,purp,tone),mix(cyan,violet,tone)*(i<6.?.96:(i<32.?1.12:.72)*life*fade));
      }
      vec3 p=(modelViewMatrix*vec4(at,1.)).xyz;
      p.xy+=uv*max(size*rigScale(),.006*depth(p)/projectionMatrix[1][1]);
      uvSpot=uv;gl_Position=projectionMatrix*vec4(p,1.);
    }`,`
    varying float facet;
    varying vec2 uvSpot;
    void main(){
      vec2 p=uvSpot;float r=dot(p,p);
      float core=exp(-r*(29.+24.*facet));
      float bloom=exp(-r*6.);
      float ray=exp(-abs(p.y)*63.-abs(p.x)*5.);
      vec3 tint=mix(ink.rgb,vec3(.94,.88,1.),.53*core);
      vec3 rgb=tint*(core*(1.19+.35*facet)+.48*ray)+ink.rgb*bloom*(.38+.15*facet);
      gl_FragColor=light(rgb*ink.a*(1.-smoothstep(.71,1.,r)));
    }`,9);
 }
 function vertex(i,target){return titanRead(skin,i,target)}
 function facet(normal,i,j,k,l){
   vertex(i,normal).sub(vertex(j,tmp));
   normal.cross(vertex(k,tmp).sub(vertex(l,tmp2))).normalize();
 }
 const two={H07_Phase_Flow:204,H07_08_Phases:204,H07_Two_Stones:42,H07_Plant_Flow:126};
 const six={H08_Phase_Flow:456,H07_08_Phases:1056,H08_Knee_Flow:348};
 return {
   update(s,clip){
     root.visible=false;
     if(!s.enabled||clip.halo===false||s.life<.035)return;
     if(s.level!==2&&!(s.transition&&s.level===3&&s.transition.halo>0))return;
     const name=clip.name||'',f=s.time*60;
     const elapsed=s.transition?s.transition.frame-204:two[name]===undefined?200:f-two[name];
     const release=s.transition?s.transition.halo:six[name]===undefined?1:1-smooth(-21,0,f-six[name]);
     const active=smooth(.02,.82,s.life)*release;
     if(active<.008||elapsed<.01)return;
     const center=root.position;
     skin.worldToLocal(wrist.getWorldPosition(center));
     skin.worldToLocal(elbow.getWorldPosition(tmp));
     z.copy(center).sub(tmp).normalize();
     if(high){
       vertex(670879,a).sub(center);vertex(691502,b).sub(center);
       facet(na,670881,670894,670891,670885);
       facet(nb,690918,691370,690554,690561);
       x.copy(na).add(nb);
     }else{
       skin.worldToLocal(mid.getWorldPosition(finger)).sub(center);
       x.set(1,0,0).applyQuaternion(wrist.getWorldQuaternion(new T.Quaternion()));
       na.copy(x);nb.copy(x);a.copy(finger).multiplyScalar(.7);b.copy(a);
     }
     x.addScaledVector(z,-x.dot(z));
     if(x.lengthSq()<.0001){
       x.set(0,1,0);if(Math.abs(z.y)>.91)x.set(1,0,0);
       x.addScaledVector(z,-x.dot(z));
     }
     x.normalize();y.crossVectors(z,x).normalize();
     if(!high){
       a.addScaledVector(x,.035).addScaledVector(y,-.016);
       b.addScaledVector(x,.035).addScaledVector(y,.016);
     }
     const k=s.platinum,t=2*Math.PI*s.time/3,fl=sat(s.flare*.72+.32*k.relay+.08*bell(s.wave,.13));
     const power=sat(num(clip.gems?.[0])),space=sat(num(clip.gems?.[1]));
     const glow=active*(.956+.205*k.relay);
     u.cycleTime.value=t;u.heat.value=fl;u.tremor.value=Math.max(s.hit,.35*k.shock);
     u.violet.value=glow*smooth(0,9,elapsed)*(.78+.35*power+.27*fl+.055*Math.cos(2*t));
     u.cyan.value=glow*smooth(40,55,elapsed)*(.86+.37*space+.23*fl+.064*Math.sin(t));
     root.scale.setScalar(s.transition?1-.31*s.transition.seed:1);
     // Only the orbit contracts. Pin the luminous cores to the glove.
     if(root.scale.x!==1){a.divideScalar(root.scale.x);b.divideScalar(root.scale.x)}
     root.visible=true;root.updateMatrixWorld(true);
   },
   dispose(){
     skin.remove(root);
     for(const o of root.children){o.geometry.dispose();o.material.dispose()}
   }
 };
}
// Phase III: the radius is in the skinned model's local units. The shell,
// filaments and stardust share the clip clock; seeking never leaves a trail.
// Phase III. Both the six stone orbits and the small field use this clock.
// A pulse starts at the gauntlet, then spreads along the facing side of the shell.
const sixCuts={H08_Phase_Flow:456,H08_Knee_Flow:348,H07_08_Phases:1056,H08_Raise:0,H08_Six_Flow:0,H08_Six:-84};
const sixPalette=[[.70,.16,1],[.056,.58,1],[1,.056,.098],[1,.813,.081],[.042,1,.407],[1,.329,.025]];
function sixState(s,c){
 const name=c.name||'',f=s.time*60;
 const d=s.transition?s.transition.frame-1056:sixCuts[name]===undefined?500:f-sixCuts[name];
 const phase=s.time/(name==='F06_Hover'?Math.max(.1,num(c.duration,4)):4);
 const turn=phase*2*Math.PI;
 const snap=/^P3_10_Snap/.test(name),fading=/^H11_|^H(09|10)_12_End/.test(name);
 const glows=c.gems||[],start=[18,34,52,90,102,114];
 const weights=[],rgb=[0,0,0];
 let peak=0,sum=0,visible=0;
 const beat=frac(2*phase+.091);
 const pulse=bell(beat-.193,.089);
 const strike=sat(Math.max(s.hit,num(c.attack),snap?bell(f-552,7):0));
 const rise=sat(.55*s.flare+.18*sat(s.gain-1)+.54*strike);
 for(let j=0;j<6;j++){
   const v=sat(num(glows[j]));
   const lit=s.death?s.death.lanes[j]:fading?smooth(.002,.131,v):smooth(start[j]-12,start[j]+4,d);
   const h=.5+.5*Math.cos(turn*2.-j*1.04719755);
   weights[j]=lit*(.724+.39*v+.24*h*h+.146*rise);
   const power=lit*(.04+Math.pow(h,8)+1.21*v*v);
   for(let i=0;i<3;i++)rgb[i]+=sixPalette[j][i]*power;
   peak=Math.max(peak,v);sum+=power;visible+=lit;
 }
 const heat=sat(.598*rise+.19*peak+.26*pulse+.31*strike);
 const collapse=snap?1-smooth(545,554,f)*(1-smooth(num(c.duration)*60-54,num(c.duration)*60-4,f)):1;
 const bright=s.death?s.death.ring:smooth(.055,.83,s.life)*s.gauntlet*collapse;
 const power=bright*(.91+.15*heat+.13*strike);
 return {turn,beat,heat,weights,power,visible,strike,
   tint:rgb.map(x=>Math.min(1,x/Math.max(.015,sum)*1.27)),
   response:sat(visible*.285)*bright*(.45+.28*rise+.59*bell(beat-.35,.143)+.34*strike)};
}
function makeSpectrum(T,skin){
 if(!T.Group||!T.ShaderMaterial||!T.BufferGeometry||!T.Float32BufferAttribute||!skin.skeleton)return null;
 const joint=n=>skin.skeleton.bones.find(b=>b.name.replace(/[._]/g,'')===n);
 const wrist=joint('HandL'),elbow=joint('ForearmL'),mid=joint('Middle1L');
 if(!wrist||!elbow||!mid)return null;
 const v=()=>new T.Vector3(),root=new T.Group();
 root.name='Titan | phase III spectrum';root.visible=false;skin.add(root);
 const ids=[670879,691502,671806,674521,649385,658410];
 const high=skin.geometry.attributes.position.count===142997&&!!skin.getVertexPosition;
 const x=v(),y=v(),z=v(),tmp=v(),arm=v(),finger=v(),back=v();
 const points=ids.map(v),palette=sixPalette.map(c=>new T.Vector3(...c));
 const u={sixX:{value:x},sixY:{value:y},sixZ:{value:z},sixPoints:{value:points},sixHue:{value:palette},
   sixGain:{value:new Float32Array(6)},sixTime:{value:0},sixHeat:{value:0},sixPower:{value:0},sixShock:{value:0},
   sixUnwind:{value:new Float32Array(6)}};
 const vs=`
   uniform vec3 sixX,sixY,sixZ,sixPoints[6],sixHue[6];
   uniform float sixTime,sixGain[6],sixHeat,sixPower,sixShock,sixUnwind[6];
   const float tau=6.28318530718;
   float bell(float x){return exp(-x*x);}
   float scaleInView(){return length(modelViewMatrix[0].xyz);}
   float depth(vec3 v){return projectionMatrix[3][3]>.5?1.:max(.001,-v.z);}
   vec3 eye(vec3 p){return projectionMatrix[3][3]>.5?vec3(0.,0.,1.):normalize(-p);}
   // The leading tips and their trails use the exact same orbit in rig space.
   vec3 path(float lane,float f,float trail){
     float t=sixTime;
     float loose=sixUnwind[int(lane+.01)];
     f=mix(f,.924,loose*.88);
     float head=t+.097*sin(t*2.)+lane*tau/6.;
     float a=head+(f-.935)*(trail<.5?1.055:1.106)+.061*trail;
     float radius=(.149+.004*sin(3.*a-t)+.006*cos(2.*a+t))*(1.+.167*sixHeat-.18*sixShock);
     float h=.013*cos(a*3.+t)+.022*sin(2.*a-t);
     radius+=trail*(.012*cos(1.5*t*2.+2.*a)-.007);
     h+=trail*(.053*cos(a+t)-.008);
     radius+=loose*(.022+.006*trail);
     h+=loose*loose*.032;
     return (sixX*cos(a)+sixY*sin(a))*radius+sixZ*h;
   }
   varying vec4 ink;
 `;
 const fs=`
   varying vec4 ink;
   float bell(float x){return exp(-x*x);}
   vec4 light(vec3 rgb){return vec4(rgb,min(1.,max(rgb.r,max(rgb.g,rgb.b))));}
 `;
 function batch(label,xyz,st,faces,vert,frag,order){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));geo.setIndex(faces);
   const mat=new T.ShaderMaterial({transparent:true,depthTest:true,depthWrite:false,side:T.DoubleSide,
     blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
     blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,toneMapped:false,
     vertexShader:vs+vert,fragmentShader:fs+frag,uniforms:u});
   mat.forceSinglePass=true;
   const obj=new T.Mesh(geo,mat);obj.name='Titan | '+label;obj.frustumCulled=false;
   obj.raycast=()=>{};obj.renderOrder=order;root.add(obj);
 }
 {
   const p=[],uv=[],idx=[],n=54;
   for(let j=0;j<18;j++)for(let i=0;i<=n;i++){
     const k=p.length/3;
     for(const side of [-1,1]){p.push(j,i/n,side);uv.push(i/n,side)}
     if(i<n)idx.push(k,k+1,k+2,k+2,k+1,k+3);
   }
   batch('six orbital arcs',p,uv,idx,`
    varying float lateral,head;
    void main(){
      float j=mod(position.x,6.),f=position.y,trail=floor(position.x/6.);
      int id=int(j+.01);
      vec3 pt=path(j,f,trail);
      vec3 v=(modelViewMatrix*vec4(pt,1.)).xyz;
      vec3 tangent=mat3(modelViewMatrix)*(path(j,f+.005,trail)-path(j,f-.005,trail));
      vec3 dir=normalize(cross(tangent,eye(v))+vec3(.0000001));
      float lip=bell((f-.884)*9.);
      float wide=(.0108+.0032*lip)*scaleInView()+.0055*depth(v)/projectionMatrix[1][1];
      v+=dir*position.z*wide*(trail<.5?1.:.67);
      float gate=smoothstep(0.,.106,f)*(1.-smoothstep(.939,1.,f));
      float shine=trail<.5?.515+.53*f+.53*lip:(trail<1.5?.54:.28)*(.59+.41*sin(f*6.+j+sixTime));
      ink=vec4(sixHue[id],sixPower*sixGain[id]*gate*shine);
      head=lip;lateral=position.z;gl_Position=projectionMatrix*vec4(v,1.);
    }`,`
    varying float lateral,head;
    void main(){
      float width=max(.091+.027*head,.47*fwidth(lateral));
      float core=bell(lateral/width)*min(1.,.127/width);
      vec3 rgb=mix(ink.rgb,vec3(1.),.12+.15*head)*core;
      rgb+=ink.rgb*(.235*bell(lateral*3.89)+.079*bell(lateral*1.77));
      gl_FragColor=light(rgb*ink.a*(1.-smoothstep(.78,1.,abs(lateral))));
    }`,9);
 }
 {
   const p=[],uv=[],idx=[];
   for(let i=0;i<102;i++){
     const k=p.length/3;
     for(const [x,y] of [[-1,-1],[1,-1],[-1,1],[1,1]]){p.push(i,x,y);uv.push(x,y)}
     idx.push(k,k+1,k+2,k+2,k+1,k+3);
   }
   batch('six stone flares',p,uv,idx,`
    varying vec2 plane;
    varying float star;
    void main(){
      float i=position.x,j=mod(i,6.),t=sixTime;
      int id=int(j+.01);
      float seed=fract(i*.618034);
      float age=fract(t/tau*(1.+mod(i,3.))+i*.31777);
      float glint=.65+.35*cos(t*4.+i*1.117);
      vec3 pt;float gain,size;
      if(i<6.){
        pt=path(j,.924,0.);star=1.;size=.032+.009*glint+.009*sixHeat;gain=1.1+.19*glint;
      }else if(i<12.){
        pt=sixPoints[id];star=.23;size=.027;gain=.67;
      }else{
        pt=path(j,.94-.91*age,mod(i,2.5));
        float angle=seed*tau;
        pt+=(sixX*sin(angle)+sixY*cos(angle)+sixZ*(seed-.5))*(.009+.043*age);
        star=.28*glint;size=.0025+.008*seed;gain=sin(age*3.141593)*(.35+.64*glint);
      }
      vec3 v=(modelViewMatrix*vec4(pt,1.)).xyz;
      v.xy+=position.yz*(size*scaleInView()+(i<6.?.01:.003)*depth(v)/projectionMatrix[1][1]);
      plane=position.yz;ink=vec4(sixHue[id],gain*sixGain[id]*sixPower);
      gl_Position=projectionMatrix*vec4(v,1.);
    }`,`
    varying vec2 plane;
    varying float star;
    void main(){
      vec2 p=abs(plane);float r=dot(p,p);
      float ray=(exp(-p.x*6.-p.y*77.)+.52*exp(-p.y*7.-p.x*58.))*star;
      float lightness=exp(-100.*r)+.28*exp(-19.*r)+.136*exp(-4.7*r);
      vec3 c=ink.rgb*(lightness+ray)+vec3(.72,.78,1.)*star*(exp(-284.*r)+.24*ray);
      gl_FragColor=light(c*ink.a*(1.-smoothstep(.64,1.,r)));
    }`,10);
 }
 function point(j,target){return skin.worldToLocal(j.getWorldPosition(target)).sub(root.position)}
 return {root,axes:{x,y,z},update(s,c){
   root.visible=false;
   const k=s.spectrum;
   if(!s.enabled||!k||c.spectrum===false)return;
   const glowing=k.power>=.009&&k.visible>=.008;
   if(!glowing&&!(s.death&&s.death.frame>=613&&s.death.frame<804))return;
   skin.worldToLocal(wrist.getWorldPosition(root.position));
   point(elbow,arm).normalize().negate();point(mid,finger);
   if(high)for(let i=0;i<6;i++)titanRead(skin,ids[i],points[i]).sub(root.position);
   else for(const p of points)p.copy(finger).multiplyScalar(.65);
   // Incline the orbit toward the forearm but keep its pole stable during
   // the finger snap and when the wrist passes through a fully bent pose.
   if(high)back.copy(points[3]).addScaledVector(finger,-.7).normalize();else back.set(0,0,1);
   z.set(0,.056,1).addScaledVector(arm,.64).addScaledVector(back,.18).normalize();
   x.crossVectors(tmp.set(0,1,0),z).normalize();y.crossVectors(z,x).normalize();
   for(let i=0;i<6;i++){
     u.sixGain.value[i]=k.weights[i];
     u.sixUnwind.value[i]=s.death?1-s.death.lanes[i]:0;
   }
   u.sixHeat.value=k.heat;u.sixPower.value=k.power;u.sixShock.value=k.strike;u.sixTime.value=k.turn;
   root.scale.setScalar(s.death?s.death.orbit:s.transition?.seed?1-.29*s.transition.seed:1);
   if(root.scale.x!==1)for(const point of points)point.divideScalar(root.scale.x);
   root.visible=glowing;root.updateMatrixWorld(true);
 },dispose(){skin.remove(root);for(const o of root.children){o.geometry.dispose();o.material.dispose()}}};
}
// The same erosion boundary marks the rim, threads and separating motes.
// A broken contour advances from the lower hemisphere up both sides.
const peelGLSL=`
 float peelAt(vec3 d){
   float tear=.103*sin(11.*d.x+7.*d.y+2.9*d.z)+.077*sin(17.*d.y-8.*d.z+2.*d.x);
   tear+=.033*cos(43.*d.x+27.*d.y+8.*d.z)+.019*sin(77.*d.y+83.*d.z);
   return clamp(.525+.277*d.y-.074*d.x+tear,.12,.934);
 }
`;
function makeField(T,skin){
 if(!T.Group||!T.ShaderMaterial||!T.Float32BufferAttribute||!skin.skeleton)return null;
 const joint=re=>skin.skeleton.bones.find(b=>re.test(b.name));
 const hips=joint(/^Hips$/i),chest=joint(/^Chest$/i);
 if(!hips||!chest)return null;
 const field=new T.Group(),a=new T.Vector3(),b=new T.Vector3();
 field.name='Titan | phase III field';
 field.visible=false;skin.add(field);
 const clock={value:0},energy={value:0},heat={value:0},impact={value:0};
 const link={value:0},source={value:new T.Vector3()},tint={value:new T.Vector3()};
 const tear={value:0},base={value:-2},support=joint(/^Hand[._]?R$/i);
 const uniforms={orbTime:clock,orbLight:energy,orbHeat:heat,orbImpulse:impact,orbLink:link,orbSource:source,orbTint:tint,orbTear:tear,orbBase:base};
 const common=peelGLSL+`
   uniform float orbTime,orbLight,orbHeat,orbImpulse,orbTear,orbBase;
   float remains(vec3 d){
     if(orbTear<=0.)return 1.;
     return smoothstep(-.042,.042,peelAt(normalize(d))-orbTear)*smoothstep(orbBase,orbBase+.16,d.y);
   }
   const float TAU=6.28318530718;
   float bell(float x){return exp(-x*x);}
   float sqr(float x){return x*x;}
   vec3 spectral(float x){
     return mix(vec3(.25,.55,1.),vec3(.73,.36,1.),.5+.5*x);
   }
 `;
 // Camera-dependent attenuation only softens the field in hand/eye insets.
 // None of the meshes are screen overlays. Depth testing hides the rear shell
 // behind the chest, face, raised gauntlet and foreground skill objects.
 const vertex=common+`
   float scaleInView(){return length(modelViewMatrix[0].xyz);}
   float projectionDepth(vec3 pt){return projectionMatrix[3][3]>.5?1.:max(.01,-pt.z);}
   float visibleScale(vec3 pt){
     float h=scaleInView()*projectionMatrix[1][1]/projectionDepth(pt);
     return (1.-smoothstep(1.48,2.72,h))*smoothstep(.003,.06,h);
   }
   vec3 warp(vec3 p){
     float t=orbTime;
     float f=sin(dot(p,vec3(4.6,2.3,2.8))+t)+.52*sin(dot(p,vec3(-6.,5.,3.))-t);
     return p*(1.+.009*f+.007*sin(8.*p.y+2.*t)+.022*orbImpulse*f);
   }
 `;
 function mesh(name,xyz,st,indices,v,f,order){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));
   geo.setIndex(indices);
   const mat=new T.ShaderMaterial({uniforms,transparent:true,depthTest:true,depthWrite:false,
     toneMapped:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
     blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
     vertexShader:vertex+v,fragmentShader:common+`
       // Preserve the transparent canvas behind the effect. Coverage follows
       // radiance, including the valleys between the fine luminous filaments.
       vec4 luminous(vec3 tint,float amount){
         vec3 c=tint*amount;
         return vec4(c,min(1.,max(c.x,max(c.y,c.z))));
       }
     `+f});
   const obj=new T.Mesh(geo,mat);obj.name='Titan | '+name;
   obj.frustumCulled=false;obj.raycast=()=>{};obj.renderOrder=order;field.add(obj);
   return obj;
 }
 // The triangles face inwards. The far hemisphere supplies a soft refractive
 // edge without a second opaque front face or a copy of the framebuffer.
 {
   const xyz=[],st=[],idx=[],cols=112,rows=60;
   for(let j=0;j<=rows;j++){
     const y=Math.cos(j*Math.PI/rows),r=Math.sin(j*Math.PI/rows);
     for(let i=0;i<=cols;i++){
       const q=i*2*Math.PI/cols,k=i+j*(cols+1);
       xyz.push(r*Math.cos(q),y,r*Math.sin(q));st.push(i/cols,j/rows);
       if(i<cols&&j<rows)idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
     }
   }
   mesh('violet horizon',xyz,st,idx,`
    varying vec3 localDir,rel,viewDir,wristDir;
    uniform vec3 orbSource;
    varying float fade;
    void main(){
      vec3 center=modelViewMatrix[3].xyz;
      localDir=position;rel=mat3(modelViewMatrix)*warp(position)*1.41;
      wristDir=mat3(modelViewMatrix)*orbSource;
      vec3 v=center+rel;
      viewDir=projectionMatrix[3][3]>.5?vec3(0.,0.,1.):-v;
      fade=visibleScale(center);
      gl_Position=projectionMatrix*vec4(v,1.);
    }`,`
    varying vec3 localDir,rel,viewDir,wristDir;
    uniform float orbLink;
    uniform vec3 orbTint;
    varying float fade;
    float hash(vec3 p){
      p=fract(p*.1031);
      p+=dot(p,p.yzx+33.33);
      return fract((p.x+p.y)*p.z);
    }
    float n3(vec3 v){
      vec3 p=floor(v),u=fract(v);
      u=u*u*(3.-2.*u);
      vec2 f=mix(vec2(hash(p),hash(p+vec3(0,0,1))),vec2(hash(p+vec3(1,0,0)),hash(p+vec3(1,0,1))),u.x);
      vec2 g=mix(vec2(hash(p+vec3(0,1,0)),hash(p+vec3(0,1,1))),vec2(hash(p+vec3(1,1,0)),hash(p+vec3(1))),u.x);
      return mix(mix(f.x,g.x,u.y),mix(f.y,g.y,u.y),u.z);
    }
    void main(){
      float t=orbTime;
      vec3 p=normalize(localDir),v=normalize(rel),ray=normalize(viewDir);
      float r=length(cross(v,ray))*1.41;
      float width=max(fwidth(r),.001);
      if(r<.28||r>1.365||fade<.005||(r>1.08&&p.y<.08))discard;
      float pieces=sin(p.x*6.+p.y*3.+t)*.44+.48*sin(4.1*p.y+p.z*5.3-t)+.29*sin(10.*p.x+7.*p.z+2.*t);
      vec3 drift=vec3(cos(t),sin(t),cos(t+1.3));
      float slow=n3(p*4.1+drift*.77);
      float swirl=n3(p*11.8+vec3(.39,.18,.66)*tanh(1.6*pieces)+drift*.81);
      float grit=n3(p*47.+1.4*drift);
      float turbulence=(slow-.5)*.028+(swirl-.5)*.014+(grit-.5)*.006;
      float d=r-.91-turbulence-.007*pieces;
      float a=.093+.87*smoothstep(-.48,.83,pieces);
      float b=.1+.9*smoothstep(.19,.87,slow-.29*pieces);
      float fine=max(.0036,width*.89);
      float rim=bell(d/fine)*(.0043/fine)*(.063+.255*a);
      float fringe=bell((d+.012+.019*pieces-.013*swirl)/max(.002,width))*.109*b;
      float light=bell(d*49.)*(.029+.092*a)+bell(d*14.)*(.029+.057*b);
      float thread=bell((d-.052+.015*sin(7.*p.y+3.*p.x+t))/max(width,.0023))*.133*b;
      vec3 violet=spectral(sin(p.x*2.96-p.z*1.68+.52*cos(t)+.48*pieces));
      vec3 cool=mix(violet,vec3(.91,.87,1.),.23);
      // Curl the mist up on either side, behind the head and out past the rim.
      // Its domain is fixed to the 3-D shell even when the camera orbits.
      float smoke=0.;
      if(p.y>.055){
        vec3 q=p*1.41;
        float curl=q.y-.661-.40*q.x*q.x-.065*q.x*q.z+.066*sin(3.8*q.x+.77*sin(t));
        vec3 w=vec3(q.x*3.08,13.*curl,q.z*3.)+drift*.79;
        w.y+=1.77*(slow-.5)+.78*(swirl-.5);
        float folds=n3(w);
        float silk=n3(w*2.7+folds+drift);
        float dust=n3(w*6.+vec3(silk,folds,swirl)*1.33+drift*1.31);
        float plume=curl+.10*(slow-.5)+.064*(swirl-.5)+.057*(folds-.5)+.023*(silk-.5);
        float lace=n3(w*13.+vec3(1.97*dust,1.92*silk,swirl)+drift*1.47);
        float ink=smoothstep(.27,.86,.39*folds+.32*silk+.23*dust+.1*grit+.09*lace);
        float threads=bell(plume*16.)+.61*bell((plume-.128+.09*swirl)*23.);
        smoke=(.054*bell(plume*4.1)+.125*threads+.052*bell((plume+.023*(dust-.5))*58.))*(.19+1.95*ink)*(.68+.62*lace);
        smoke*=smoothstep(.06,.25,p.y)*smoothstep(.28,.67,r)*(.49+.65*smoothstep(.14,.81,abs(q.x)));
      }
      float wake=orbImpulse*bell((r-.864-.046*orbImpulse)*53.)*.34;
      vec3 rgb=cool*(rim+fringe+thread)+violet*(light+smoke)+vec3(.78,.77,1.)*wake;
      rgb+=vec3(.44,.43,.96)*bell((r-.765)*15.)*.033*b;
      if(orbLink>.001){
        // A pair of crest lines travels out from the wrist side of the shell.
        // All vectors are relative to its centre, also in orthographic views.
        vec3 polar=normalize(cross(ray,v)+vec3(.000001));
        vec3 origin=normalize(cross(ray,wristDir)+vec3(.000001));
        float arc=length(origin-polar);
        float passTime=fract(t/TAU*2.+.091);
        float aperture=bell(arc*1.93);
        float go=bell((arc-(passTime-.15)*1.49)*5.4)*smoothstep(.09,.27,passTime)*(1.-smoothstep(.72,1.,passTime));
        float line=bell((d+.024+.026*cos(arc*5.-t*2.))/max(.0052,width*1.3));
        float sheen=bell(d*16.)*(.52*aperture+.27*go);
        vec3 signal=mix(orbTint,vec3(.93,.83,1.),.20);
        rgb+=signal*orbLink*(line*(.21*aperture+.32*go)+.29*sheen+(rim+thread+smoke)*(.55*aperture+go));
      }
      float edge=1.-smoothstep(1.11,1.361,r);
      if(orbTear>0.){
        float boundary=peelAt(p)-orbTear;
        float flecks=smoothstep(.38,.71,grit)*bell(boundary*15.);
        rgb*=smoothstep(-.052,.052,boundary+.047*(grit-.5));
        rgb+=mix(violet,vec3(1.,.86,.78),.47)*flecks*(rim*2.4+bell(d*56.)*.35+smoke);
        rgb*=smoothstep(orbBase,orbBase+.16,1.41*p.y);
      }
      gl_FragColor=luminous(rgb,orbLight*fade*edge*(.88+.19*orbHeat));
    }`,3);
 }
 // Four inclined great-circle paths, shared by the filaments and their beads.
 const orbit=`
   vec3 path(float lane,float a){
     float t=orbTime;
     float tilt=.28+lane*.52+.097*sin(t+lane)-.37*step(2.5,lane)-.26*bell((lane-2.)*4.);
     float twist=lane*1.54+.08*cos(t+lane*.53)-.43*step(2.5,lane)+.24*bell((lane-2.)*4.);
     float radius=.725+.05*lane+.013*sin(a*3.+2.*t+lane);
     vec3 p=vec3(cos(a),sin(a)*cos(tilt),sin(a)*sin(tilt));
     p.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*p.xy;
     return warp(p)*radius;
   }
   float backWeight(vec3 rel,vec3 eyeDir){
     float z=dot(normalize(rel),eyeDir);
     return mix(1.,.012,smoothstep(-.09,.46,z));
   }
   vec3 viewVector(vec3 center){return projectionMatrix[3][3]>.5?vec3(0.,0.,1.):normalize(-center);}
 `;
 {
   const xyz=[],st=[],idx=[],count=188;
   for(let l=0;l<4;l++)for(let i=0;i<=count;i++){
      const a=i/count*2*Math.PI,k=xyz.length/3;
      for(const side of [-1,1]){xyz.push(l,a,side);st.push(i/count,side);}
      if(i<count)idx.push(k,k+1,k+2,k+2,k+1,k+3);
   }
   const ribbon=mesh('inclined orbits',xyz,st,idx,orbit+`
   varying vec4 ink;
   varying float lateral;
   void main(){
     float lane=position.x,a=position.y,t=orbTime;
     vec3 center=modelViewMatrix[3].xyz;
     vec3 rel=mat3(modelViewMatrix)*path(lane,a);
     vec3 ahead=mat3(modelViewMatrix)*path(lane,a+.002);
     vec3 axis=normalize(cross(ahead-rel,viewVector(center))+.0000001);
     vec3 p=center+rel;
     float scale=scaleInView();
     p+=axis*position.z*(.006*scale+.0015*projectionDepth(p)/projectionMatrix[1][1]);
     float gap=smoothstep(-.27,.8,sin(3.*a+t+lane*2.2)+.28*cos(a*11.-2.*t));
     float beat=pow(max(0.,cos(a*2.-t+lane*1.7)),16.);
     float gain=backWeight(rel,viewVector(center))*visibleScale(center)*(.095+.905*gap);
     if(orbTear>0.)gain*=remains(path(lane,a));
     ink=vec4(mix(spectral(cos(a+lane*4.+.3*sin(t))),vec3(.91,.85,1.),.47),gain*(.35+.69*beat));
     lateral=position.z;
     gl_Position=projectionMatrix*vec4(p,1.);
   }`,`
   varying vec4 ink;
   varying float lateral;
   void main(){
     float w=max(.13,fwidth(lateral)*.52);
     float core=bell(lateral/w)*(.144/w);
     gl_FragColor=luminous(ink.rgb,orbLight*ink.a*(.82+orbHeat*.15)*(core+.088*bell(lateral*1.95)));
   }`,4);
   ribbon.material.side=T.DoubleSide;ribbon.material.forceSinglePass=true;
 }
 {
   let seed=39119;
   const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
   const xyz=[],st=[],idx=[];
   for(let i=0;i<512;i++){
     const f=rand(),h=rand(),kind=i<120?i%4:4+rand(),k=4*i;
     for(let j=0;j<4;j++){
       xyz.push(kind,f,h);st.push(j===1||j===2?1:-1,j>=2?1:-1);
     }
     idx.push(k,k+1,k+2,k,k+2,k+3);
   }
   mesh('stellar grains',xyz,st,idx,orbit+`
    varying vec2 pointUV;
    varying vec4 ink;
    varying float needle;
    void main(){
     float lane=position.x,f=position.y,h=position.z,t=orbTime;
     float q=TAU*f,rad=TAU*h;
     vec3 center=modelViewMatrix[3].xyz;
     vec3 pt;
     if(lane<4.){
       pt=path(lane,q+.106*sin(t+rad)+.075*cos(t+lane))*(.996+.008*h);
     }else{
       float z=2.*h-1.,r=sqrt(max(0.,1.-z*z)),u=q+.162*sin(t+rad)+.035*sin(2.*t+q);
       pt=vec3(r*cos(u),z,r*sin(u))*(.58+.66*fract(lane)+.033*cos(t+q));
       pt.y+=.029*cos(q+2.*t);
     }
     vec3 rel=mat3(modelViewMatrix)*pt;
     vec3 p=center+rel;
     float side=backWeight(rel,viewVector(center));
     float twinkle=.52+.48*cos(t*(1.+floor(3.*f))+q*17.+rad*3.);
     float mark=fract(h*42.73+f*51.38);
     needle=smoothstep(.944,.999,mark);
     float size=(.0047+.0051*mark+.023*needle)*(.83+.32*twinkle);
     float sizeRef=projectionDepth(p)/projectionMatrix[1][1];
     float d=max(size*scaleInView(),sizeRef*.0046);
     p.xy+=uv*d;
     float gain=(.22+.83*twinkle)*(.53+.82*mark+needle*.24);
     float attenuation=visibleScale(center)*side*(lane<4.?.94:.89-.56*smoothstep(.92,1.21,length(pt)));
     if(orbTear>0.)attenuation*=remains(pt);
     vec3 tint=mix(vec3(.56,.75,1.),vec3(.87,.69,1.),f);
     if(mark>.912&&h>.49)tint=vec3(1.,.809,.552);
     ink=vec4(tint,attenuation*gain*(.78+.28*orbHeat));
     pointUV=uv;
     gl_Position=projectionMatrix*vec4(p,1.);
    }`,`
    varying vec2 pointUV;
    varying vec4 ink;
    varying float needle;
    void main(){
      vec2 p=pointUV;float r=dot(p,p);
      float light=exp(-r*(21.+139.*needle))+.37*exp(-6.1*r);
      light+=needle*(.47*exp(-abs(p.y)*47.-abs(p.x)*4.1)+.28*exp(-abs(p.x)*47.-abs(p.y)*6.1));
      gl_FragColor=luminous(ink.rgb,light*ink.a*orbLight*1.21);
    }`,5);
 }
 const cuts=sixCuts;
 return {
   root:field,
   update(s,clip,ring){
     field.visible=false;
     const death=s.death;
     if(!s.enabled||s.level!==3||clip.field===false||(death?death.field<.006:s.life<.055))return;
     const name=clip.name||'',f=s.time*60;
     const enter=s.transition?smooth(1074,1182,s.transition.frame):cuts[name]===undefined?1:smooth(0,86,f-cuts[name]);
     if(enter<.005)return;
     // Bone matrices have already been evaluated by the host's animation mixer.
     skin.worldToLocal(hips.getWorldPosition(a));
     skin.worldToLocal(chest.getWorldPosition(b));
     field.position.copy(a).lerp(b,.226);
     if(death)field.position.y+=.061*smooth(271,356,death.frame);
     const k=s.spectrum,phase=k.turn;
     link.value=ring?.visible?k.response:0;
     if(link.value>0){
       source.value.copy(ring.position).sub(field.position);
       tint.value.fromArray(k.tint);
     }
     let intensity=sat(.24*s.flare+.25*sat(s.eye-.85)+.13*sat(s.gain-1.03));
     if(name==='F28_Awake_Flow_Air')intensity=sat(intensity+.44*smooth(231,249,f)*(1-smooth(274,321,f)));
     const alive=death?death.field:smooth(.055,.93,s.life)*enter;
     const birth=s.transition ? .34+.66*enter+.091*bell(s.transition.frame-1190,23)+.044*s.transition.launch : 1;
     const radius=(.641+.062*intensity+.008*Math.sin(phase-.62)+.019*s.hit+.014*link.value)*(.79+.21*alive)*birth;
     field.scale.setScalar(death ? .649*death.radius : radius);
     tear.value=death?.erosion??0;
     // The planted palm is a floor reference even in a translated clip.
     if(death&&support&&death.frame>280){
       const y=skin.worldToLocal(support.getWorldPosition(a)).y-.048;
       base.value=-1.45+smooth(280,319,death.frame)*(1.45+Math.min(-.41,(y-field.position.y)/field.scale.x));
     }else base.value=-2;
     clock.value=phase;heat.value=intensity;impact.value=s.hit;
     energy.value=alive*(.88+.28*intensity+.14*s.hit+.12*link.value);
     if(death)energy.value*=1+.42*smooth(183,350,death.frame);
     field.visible=true;field.updateMatrixWorld(true);
   },
   dispose(){skin.remove(field);for(const obj of field.children){obj.geometry.dispose();obj.material.dispose()}}
 };
}
// The short cross-body currents belong only to the two library transitions.
// Skin anchors run from the sword grip over the gorget to the gauntlet.
// All filaments and their star tips share one draw and a bounded buffer.
function makeTransfer(T,skin){
 if(!T.ShaderMaterial||!T.Float32BufferAttribute||!skin.skeleton||
    !skin.getVertexPosition||skin.geometry.attributes.position.count!==142997)return null;
 const joint=n=>skin.skeleton.bones.find(b=>b.name.replace(/[._]/g,'')===n);
 const hand=joint('HandL');
 if(!hand)return null;
 const v=()=>new T.Vector3(),pi=Math.PI,tau=2*pi;
 const anchors=[30277,32232,251442,302206,303502,381906,471538,471212,491078,621032,624558,647334,682862];
 const path=anchors.map(v);
 // The offline viewer exposes a small three.js subset. Interpolate a
 // uniform Catmull-Rom spline directly, with clamped end tangents.
 function sample(x,p){
   const last=path.length-1,t=x*last,i=Math.min(last-1,Math.floor(t));
   const u=t-i,u2=u*u,m=.43*u*(1-u),h=u2*(3-2*u);
   p.copy(path[i]).multiplyScalar(1-h+m*u).addScaledVector(path[i+1],h+m*(1-u))
    .addScaledVector(path[Math.max(0,i-1)],-m*(1-u)).addScaledVector(path[Math.min(last,i+2)],-m*u);
 }
 const geo=new T.BufferGeometry(),cap=2048;
 function stream(name,n){
   const a=new T.Float32BufferAttribute(new Float32Array(cap*n),n);
   geo.setAttribute(name,a);return a;
 }
 const pos=stream('position',3),dir=stream('drift',3),ink=stream('pigment',4),uv=stream('stroke',3);
 geo.setIndex(new Array(cap*3).fill(0));
 const index=geo.index,indices=index.array;
 const mat=new T.ShaderMaterial({
   transparent:true,depthWrite:false,depthTest:true,toneMapped:false,side:T.DoubleSide,
   blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
   vertexShader:`
   attribute vec4 pigment;
   attribute vec3 drift,stroke;
   varying vec4 colorGain;
   varying vec3 coord;
   void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);
     vec3 d=mat3(modelViewMatrix)*drift;
     float scale=length(modelViewMatrix[0].xyz);
     float dist=projectionMatrix[3][3]>.5?1.:max(.001,-p.z);
     float star=step(.5,abs(stroke.y));
     vec2 side=normalize(vec2(-d.y,d.x)+vec2(.0000001))*stroke.x;
     float w=max(stroke.z*scale,.0065*dist/projectionMatrix[1][1]);
     p.xy+=mix(side,stroke.xy,star)*w;
     gl_Position=projectionMatrix*p;
     colorGain=pigment;coord=vec3(stroke.xy,star);
   }`,
   fragmentShader:`
   varying vec4 colorGain;
   varying vec3 coord;
   void main(){
     vec2 p=abs(coord.xy);float r=dot(p,p);
     float core=exp(-r*53.),mist=.32*exp(-r*5.6);
     if(coord.z>.5){
       core=exp(-200.*r);
       mist=.32*exp(-11.*r)+.42*exp(-p.x*4.-p.y*74.)+.23*exp(-p.y*5.-p.x*64.);
     }
     vec3 c=(colorGain.rgb*(core+mist)+vec3(.36,.34,.32)*core)*colorGain.a;
     gl_FragColor=vec4(c,min(1.,max(c.r,max(c.g,c.b))));
   }`
 });
 mat.forceSinglePass=true;
 const fx=new T.Mesh(geo,mat);fx.name='Titan | phase transfer';
 fx.frustumCulled=false;fx.raycast=()=>{};fx.renderOrder=9;fx.visible=false;skin.add(fx);
 const steps=40,pts=Array.from({length:steps+1},v),tangent=v(),wrist=v(),center=v();
 let count=0,n=0;
 function push(p,x,y,r,c,a){
   pos.setXYZ(n,p.x,p.y,p.z);dir.setXYZ(n,tangent.x,tangent.y,tangent.z);
   uv.setXYZ(n,x,y,r);ink.setXYZW(n++,c[0],c[1],c[2],a);
 }
 function join(){
   indices[count++]=n-4;indices[count++]=n-3;indices[count++]=n-2;
   indices[count++]=n-2;indices[count++]=n-3;indices[count++]=n-1;
 }
 function star(p,r,c,a){
   if(a<=.001)return;
   tangent.set(1,0,0);
   push(p,-1,-1,r,c,a);push(p,1,-1,r,c,a);push(p,-1,1,r,c,a);push(p,1,1,r,c,a);join();
 }
 function ribbon(c,r,a,shape,fade){
   if(a<=.001)return;
   for(let i=0;i<=steps;i++)shape(pts[i],i/steps);
   for(let i=0;i<=steps;i++){
     tangent.subVectors(pts[Math.min(steps,i+1)],pts[Math.max(0,i-1)]).normalize();
     const light=a*fade(i/steps);
     push(pts[i],-1,0,r,c,light);push(pts[i],1,0,r,c,light);
     if(i)join();
   }
 }
 const whiteGold=[1,.78,.40],lilac=[.7,.46,1],cyan=[.19,.74,1];
 function conduit(f,from,to,back,life){
   if(f<=from||f>=to+24)return;
   for(let i=0;i<anchors.length;i++)titanRead(skin,anchors[i],path[i]);
   for(let j=0;j<3;j++){
     const u=(f-from-j*3)/(to-from),c=back?[cyan,lilac,whiteGold][j]:[whiteGold,lilac,cyan][j];
     const a=life*smooth(0,.09,u)*(1-smooth(.99,1.16,u))*(j===0?1.04:.53);
     if(a<.001)continue;
     const tip=sat(u),tail=Math.max(0,tip-.34+.042*j);
     ribbon(c,j?.009:.013,a,(p,k)=>{
       const x=tail+(tip-tail)*k,ang=x*23-f*.114+tau*j/3;
       sample(back?1-x:x,p);
       p.x+=.007*Math.cos(ang);p.y+=.013*Math.sin(ang);p.z+=.016+.009*Math.cos(ang);
     },k=>k*k*(.83+.17*Math.sin(k*19+f*.18)));
     star(pts[steps],j?.041:.075,c,a*1.48);
     star(pts[steps-9],.026,c,a*.67);
   }
 }
 function quiver(age,c,spin,life){
   const t=age/47;
   if(t<=0||t>=1)return;
   const r=.037+.201*(1-(1-t)**2),a=life*smooth(0,.13,t)*(1-smooth(.19,1,t));
   star(wrist,.134,c,a*1.24);
   for(let j=0;j<2;j++){
     ribbon(c,.008,a*.82,(p,k)=>{
       const h=(j+.12)*pi+spin*(t*2.1+2.91*k);
       p.set(r*Math.cos(h),r*.82*Math.sin(h),r*.57*Math.sin(h)).add(wrist);
     },k=>Math.sin(pi*k)**2);
     star(pts[23],.041,c,a);
   }
 }
 // Gradually hand six arcs off to the moving shell. The front and back
 // of the arcs are depth tested, including when the hand crosses the face.
 function release(f,j,life,radius){
   const t=(f-[1090,1104,1120,1150,1162,1174][j])/66;
   const a=life*.90*smooth(0,.17,t)*(1-smooth(.89,1.43,t));
   if(a<.001)return;
   const c=sixPalette[j],tip=sat(t),tail=sat(t-.64),angle=tau*j/6+.47+.006*(f-1182);
   ribbon(c,.011,a,(p,k)=>{
     const u=tail+(tip-tail)*k,h=angle+(1-u)*1.26;
     const z=.36*Math.sin(2*h+.74),r=radius*Math.sqrt(1-z*z);
     p.set(r*Math.cos(h),r*Math.sin(h),radius*z).add(center).lerp(wrist,1-u);
     const twist=.118*(1-u);
     p.x+=twist*Math.cos(h);p.y+=twist*Math.sin(h);
     // Route the far half of the fan over and behind the head, keeping
     // the change in the eyes readable while the gauntlet rises.
     if(j>=1&&j<=3){
       p.y+=(j===2?.184:j===1?.072:0)*Math.sin(pi*sat((u+.06)*1.74));
       p.z-=.25*Math.sin(pi*Math.sqrt(u));
     }else p.z+=.16*Math.sin(pi*u);
   },k=>k*(.64+.36*Math.sin(k*pi)));
   star(pts[steps],.066,c,a*1.44);
   star(pts[steps-7],.031,c,a*.8);
 }
 return {update(s,c,shell){
   fx.visible=false;const q=s.transition;
   if(!q||!s.enabled||s.life<.01)return;
   const f=q.frame;
   if(f<120||f>342&&f<946||f>1270)return;
   n=count=0;
   skin.worldToLocal(hand.getWorldPosition(wrist));
   if(f<600){
     if(c.arc!==false)conduit(f,122,204,false,s.life);
     if(c.halo!==false){
       quiver(f-204,lilac,1,s.life);quiver(f-246,cyan,-1,s.life);
       conduit(f,245,310,true,.78*s.life);
     }
   }else{
     if(c.arc!==false)conduit(f,950,1074,false,.77*s.life);
     if(c.spectrum!==false&&c.field!==false&&shell?.visible){
       center.copy(shell.position);
       for(let j=0;j<6;j++)release(f,j,s.life,shell.scale.x);
     }
   }
   if(!count)return;
   for(const a of [pos,dir,ink,uv])titanUpload(a,n);
   titanUpload(index,count);
   geo.setDrawRange(0,count);fx.visible=true;fx.updateMatrixWorld(true);
 },dispose(){skin.remove(fx);geo.dispose();mat.dispose()}};
}
// The shell and gauntlet shed their own colours in one depth-tested draw.
// A seed describes a particle's point of departure and lifetime. Its entire
// trajectory is evaluated from the source frame, including on a backward seek.
function makeDeathDust(T,skin){
 if(!T.Mesh||!T.ShaderMaterial||!T.Float32BufferAttribute||!skin.skeleton)return null;
 const bones=skin.skeleton.bones,hips=bones.find(b=>b.name==='Hips'),chest=bones.find(b=>b.name==='Chest');
 if(!hips||!chest)return null;
 const support=bones.find(b=>/^Hand[._]?R$/.test(b.name));
 const geo=new T.BufferGeometry(),xyz=[],st=[],idx=[],count=1256;
 let seed=4535;
 const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<count;i++){
   const lane=i<288?i%6:6+rand(),u=rand(),v=rand(),k=4*i;
   for(let j=0;j<4;j++){
     xyz.push(lane,u,v);st.push(j===1||j===2?1:-1,j>=2?1:-1);
   }
   idx.push(k,k+1,k+2,k,k+2,k+3);
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(st,2));geo.setIndex(idx);
 const v=()=>new T.Vector3(),tmp=v(),origin=v(),palm=v();
 const u={centre:{value:origin},groundY:{value:-2},palm:{value:palm},axisX:{value:v()},axisY:{value:v()},axisZ:{value:v()},
   hues:{value:sixPalette.map(c=>v().fromArray(c))},outAt:{value:new Float32Array(stoneOut)},
   moment:{value:0},dust:{value:0},wristDust:{value:0},fieldDust:{value:0},turn:{value:0},reach:{value:0},peel:{value:0}};
 const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthTest:true,depthWrite:false,toneMapped:false,
   side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneMinusSrcAlphaFactor,
   vertexShader:peelGLSL+`
    uniform vec3 centre,palm,axisX,axisY,axisZ,hues[6];
    uniform float outAt[6],moment,dust,wristDust,fieldDust,turn,reach,peel,groundY;
    varying vec4 ember;
    varying vec2 plane;
    varying float glint;
    const float tau=6.2831853;
    void main(){
      float lane=position.x,h=position.y,r=position.z;
      float n=fract(h*43.121+r*17.547),z=fract(h*37.7+n*9.7);
      float a=6.2831853*h,age,power;
      vec3 p,tint;
      if(lane<6.){
        int id=int(lane+.01);
        float released=outAt[id]-23.+h*21.;
        age=clamp((moment-released)/(26.+38.*z),0.,1.);
        float angle=turn+.097*sin(turn*2.)+lane*tau/6.-.91*(1.-h)+.081*(n-.5);
        vec3 arm=axisX*cos(angle)+axisY*sin(angle);
        vec3 spin=axisY*cos(angle)-axisX*sin(angle);
        float radius=(.145+.018*r)*reach;
        p=palm+arm*(radius+age*(.023+r*.086))+spin*(.102+.067*n)*age;
        p+=axisZ*((n-.5)*.061+.024*age);
        p.y+=age*(.031+.137*r);
        p.x+=sin(age*3.6+a)*age*.041;
        tint=mix(hues[id],vec3(1.,.81,.57),.26*age);
        power=wristDust*1.29;
      }else{
        // Small curled fragments peel off the receding luminous boundary.
        float az=tau*r;
        float dz=mix(-.83,.65,fract(lane)*fract(lane)),xy=sqrt(1.-dz*dz);
        vec3 d=vec3(cos(az)*xy,sin(az)*xy,dz);
        float sky=peelAt(d);
        float birth=604.+183.*sky+39.*n;
        age=clamp((moment-birth)/(84.+81.*z),0.,1.);
        float radius=(.57+.062*(h-.5))*(1.-.21*smoothstep(633.,828.,birth));
        vec3 radial=vec3(cos(az),sin(az),dz*.8);
        p=centre+radial*radius;
        p+=age*(-.098+.272*z)*radial;
        p.y+=age*(.065+.26*h)+age*age*.04;
        p.x+=(.113*sin(a+2.5*age)+.045)*age;
        p.z+=.11*cos(3.*age+az)*age;
        tint=mix(vec3(.18,.50,1.),vec3(.68,.32,1.),h);
        if(z>.8)tint=vec3(1.,.66,.27);
        tint=mix(tint,vec3(.84,.82,.96),.64*smoothstep(729.,905.,moment));
        power=fieldDust*(.52+.56*n)*(.42+.58*smoothstep(-.19,.08,peel-sky));
        power*=smoothstep(groundY,groundY+.061,p.y);
      }
      float flutter=.78+.22*cos(a*7.+age*(9.+r*4.));
      float edge=smoothstep(0.,.14,age)*(1.-smoothstep(.22,1.,age));
      float scale=length(modelViewMatrix[0].xyz);
      vec4 pt=modelViewMatrix*vec4(p,1.);
      float depth=projectionMatrix[3][3]>.5?1.:max(.001,-pt.z);
      glint=smoothstep(.878,.997,n);
      float width=(.006+.013*z+.017*glint)*(.74+.26*flutter)*scale;
      width=max(width,.006*depth/projectionMatrix[1][1]);
      float phi=.46*sin(a+age*3.)+age*.31;
      vec2 q=uv*vec2(.82,1.19+.73*r);
      pt.xy+=mat2(cos(phi),sin(phi),-sin(phi),cos(phi))*q*width;
      plane=uv;ember=vec4(tint,power*dust*edge*flutter);
      gl_Position=projectionMatrix*pt;
    }`,
   fragmentShader:`
     varying vec4 ember;varying vec2 plane;varying float glint;
     void main(){
       vec2 p=abs(plane);float r=dot(p,p);
       float core=exp(-r*(33.+63.*glint));
       float falloff=.32*exp(-7.*r)+.09*exp(-3.7*r);
       float star=glint*(.53*exp(-7.*p.x-48.*p.y)+.29*exp(-59.*p.x-6.*p.y));
       vec3 c=(ember.rgb*(core+falloff+star)+vec3(.44,.41,.31)*core*glint)*ember.a;
       gl_FragColor=vec4(c,min(1.,max(c.r,max(c.g,c.b))));
     }`});
 mat.forceSinglePass=true;
 const mesh=new T.Mesh(geo,mat);mesh.visible=false;mesh.name='Titan | dying stardust';
 mesh.frustumCulled=false;mesh.renderOrder=8;mesh.raycast=()=>{};skin.add(mesh);
 return {update(s,c,ring,field){
   mesh.visible=false;const d=s.death;
   if(!s.enabled||!d||d.ash<.001)return;
   const fromHand=ring&&c.spectrum!==false&&d.frame>613&&d.frame<804;
   const fromField=field&&c.field!==false&&d.frame>625;
   if(!fromHand&&!fromField)return;
   if(fromHand){
     const {x,y,z}=ring.axes;
     palm.copy(ring.root.position);u.axisX.value.copy(x);u.axisY.value.copy(y);u.axisZ.value.copy(z);
   }
   if(fromField){
     skin.worldToLocal(hips.getWorldPosition(origin));
     skin.worldToLocal(chest.getWorldPosition(tmp));
     origin.lerp(tmp,.226);origin.y+=.061;
     if(support)u.groundY.value=skin.worldToLocal(support.getWorldPosition(tmp)).y-.048;
   }
   u.wristDust.value=fromHand?1-smooth(755,804,d.frame):0;
   u.fieldDust.value=fromField?1:0;
   u.peel.value=d.erosion;u.moment.value=d.frame;u.dust.value=d.ash;
   u.reach.value=d.orbit;u.turn.value=s.spectrum.turn;
   mesh.visible=true;mesh.updateMatrixWorld(true);
 },dispose(){skin.remove(mesh);geo.dispose();mat.dispose()}};
}
const installed=new WeakMap();
function attach(T,root,options={}){
 if(!root)throw new TypeError('TitanBodyFX requires the loaded character root');
 let mesh=options.mesh,best=0;
 if(!mesh)root.traverse(o=>{
    if(!o.isMesh||!o.geometry||!o.material)return;
    const n=o.geometry.attributes?.position?.count||0;
    if(n>best&&(o.isSkinnedMesh||n===142997)){mesh=o;best=n;}
 });
 if(!mesh)throw new Error('Titan body mesh missing: '+root.name);
 if(installed.has(mesh))return installed.get(mesh);
 const refs=[],u={
  titan_contact:{value:new T.Vector4(0,0,0,0)},titan_impactColor:{value:new T.Color()},
  titan_flowCue:{value:new Float32Array(4)},titan_lensCue:{value:new Float32Array(4)},
  titan_bodyCue:{value:new Float32Array(4)},titan_bodyGlow:{value:new Float32Array(6)}
 };
 for(const m of new Set(Array.isArray(mesh.material)?mesh.material:[mesh.material])){
   const original=m.onBeforeCompile,key=m.customProgramCacheKey;
   const stamp=key.call(m);
   function hook(s,...args){
     original.call(this,s,...args);
     Object.assign(s.uniforms,u);
     const vs='#include <begin_vertex>',fs=['#include <opaque_fragment>','#include <output_fragment>','#include <tonemapping_fragment>'].find(tag=>s.fragmentShader.includes(tag));
     if(!s.vertexShader.includes(vs)||!fs)throw new Error('Missing Three.js body shader anchor: '+m.name);
     s.vertexShader='varying vec3 titan_bodyRest;\n'+s.vertexShader.replace(vs,vs+'\ntitan_bodyRest=(position+vec3(.00635,0.,0.))*1000.;');
     const target=fs.includes('tonemapping')?'gl_FragColor.rgb':'outgoingLight';
     const metal=m.isMeshStandardMaterial||m.isMeshPhysicalMaterial?'metalnessFactor':'.64';
     const ndv=m.isMeshBasicMaterial?'1.':'abs(dot(normalize(vViewPosition),normal))';
     // 用片元到碰撞点的距离做局部受光，避免添加动态灯和额外阴影遍历。
     const flash=metal==='.64'?'':`
       if(titan_contact.w>0.){
         vec3 delta=vViewPosition+(viewMatrix*vec4(titan_contact.xyz,1.)).xyz;
         float light=titan_contact.w*exp(-1.56*dot(delta,delta));
         ${target}+=titan_impactColor*light*(.48+1.76*(1.-abs(dot(normalize(vViewPosition),normal))));
       }`;
     s.fragmentShader=fragment+s.fragmentShader.replace(fs,
      'if(titan_bodyCue.z>.5){'+target+'=titan_lightChannels('+target+',titan_bodyRest,'+ndv+','+metal+',titan_lensCue.w);}\n'+flash+'\n'+fs);
   }
   const keyed=()=>stamp+'|titan-body-1.0';
   m.onBeforeCompile=hook;m.customProgramCacheKey=keyed;m.needsUpdate=true;
   refs.push({m,original,key,hook,keyed});
 }
 const mantle=options.mesh||options.mantle===false?null:makeMantle(T,mesh);
 let arc=null,halo=null,field=null,spectrum=null,transfer=null,dust=null,latest=null;
 const api={mesh,get current(){return latest},
   prepareSpectrum(){spectrum??=makeSpectrum(T,mesh);return spectrum?.root},
   prepareField(){field??=makeField(T,mesh);return field?.root},
   contact(p,color,strength){
     u.titan_contact.value.set(p.x,p.y,p.z,strength);
     u.titan_impactColor.value.set(color);
   },
   fade(dt){
     const p=u.titan_contact.value;
     p.w=Math.max(0,p.w-dt*8);
   },
   update(data={}){
   const raw=latest=state(data),level=raw.level;
   const sequence=raw.transition||raw.death||raw.entrance;
   const s=sequence?{...raw,time:sequence.clock}:data.shared?{...raw,time:num(data.fxTime,raw.time)}:raw;
   u.titan_flowCue.value.set([s.wave,s.echo,s.gain,s.hit]);
   u.titan_lensCue.value.set([s.eye,s.flare,s.bias,s.time]);
   const lit=s.enabled&&(!s.death||s.life>0||s.eye>0);
   const shadow=s.death?smooth(850,949,s.death.frame):0;
   u.titan_bodyCue.value.set([s.transition?.tier??level,s.life,lit?1+shadow:0,s.returning]);
   const stars=u.titan_bodyGlow.value,values=data.gems;
   for(let j=0;j<6;j++){
    const v=values!=null?num(values[j]):.36+.11*Math.cos(s.time*2+j*.8);
    stars[j]=options.skipStones||level===1||level===2&&j>1?0:sat(v)*s.life*s.gauntlet;
   }
   if(mantle)mantle.update(s);
   if(level===1||level===2||s.transition?.halo>0)raw.platinum=s.platinum=readArc(s,data);
   if(!arc&&s.enabled&&s.platinum&&!options.mesh&&options.arc!==false)arc=makeArc(T,mesh,root);
   if(arc)arc.update(s,data);
   if(!halo&&s.enabled&&(level===2||s.transition?.halo>0&&level===3)&&!options.mesh&&options.halo!==false)halo=makeHalo(T,mesh);
   if(halo)halo.update(s,data);
   if(level===3)raw.spectrum=s.spectrum=sixState(s,data);
   if(!spectrum&&s.enabled&&level===3&&!options.mesh&&options.spectrum!==false)spectrum=makeSpectrum(T,mesh);
   if(spectrum)spectrum.update(s,data);
   if(!field&&s.enabled&&level===3&&!options.mesh&&options.field!==false)field=makeField(T,mesh);
   if(field)field.update(s,data,spectrum?.root);
   if(!transfer&&s.transition&&s.enabled&&!options.mesh)transfer=makeTransfer(T,mesh);
   if(transfer)transfer.update(s,data,field?.root);
   if(!dust&&s.death&&s.enabled&&!options.mesh)dust=makeDeathDust(T,mesh);
   if(dust)dust.update(s,data,spectrum,field);
   return raw;
 },dispose(){
    if(installed.get(mesh)!==api)return;
    installed.delete(mesh);if(mantle)mantle.dispose();if(field)field.dispose();if(spectrum)spectrum.dispose();if(halo)halo.dispose();if(arc)arc.dispose();
    if(transfer)transfer.dispose();
    if(dust)dust.dispose();
    for(const {m,original,key,hook,keyed} of refs){
      if(m.onBeforeCompile===hook)m.onBeforeCompile=original;
      if(m.customProgramCacheKey===keyed)m.customProgramCacheKey=key;
      m.needsUpdate=true;
    }
 }};
 installed.set(mesh,api);return api;
}
global.TitanBodyFX=Object.freeze({attach,phaseOf,state,version:'1.8'});
})(typeof window==='object'?window:globalThis);
