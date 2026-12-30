// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
function* titanGemCast(THREE,scene,camera,{model:rig,skin,sample},makeStreams,shared){
const window={...shared};
// Frame numbers in the source GLB, not in the sampled movie.
window.takes = [
  ['power','力量','雷弧压缩','P3_01_Ring',0,204,112,[0],[[30,'紫石蓄能'],[76,'雷弧聚拢'],[124,'扣拳释放'],[178,'余电消退']]],
  ['space','空间','星空裂隙','P3_02_Seam',0,108,70,[1],[[12,'指尖引光'],[36,'划开空间'],[66,'裂口展开'],[90,'收束']]],
  ['reality','现实','绯红重构','P3_03_Street',0,333,177,[2],[[32,'托起红流'],[56,'晶片生成'],[150,'流体环绕'],[258,'翻掌解构'],[318,'消散']]],
  ['mind','心灵','预知之瞳','P3_04_Eye',0,207,106,[3],[[20,'并指'],[54,'睁眼读向'],[126,'锁定'],[186,'脉冲']]],
  ['soul','灵魂','魂火牵引','P3_05_Soul',0,266,140,[5],[[28,'掌心点火'],[60,'魂影分离'],[96,'牵丝回收'],[240,'扣掌']]],
  ['time','时间','逆行星盘','P3_06_Rewind',54,367,241,[4],[[66,'绿石苏醒'],[162,'逆时引导'],[270,'回流'],[342,'复原']]],
  ['pair','空间 × 力量','双轨合流','F25_Space_Power_Air',0,95,71,[1,0],[[18,'空间先亮'],[42,'力量接入'],[64,'双轨合流']]],
  ['echo','时间 × 灵魂','逆向交织','F25_Time_Soul_Air',0,107,72,[4,5],[[22,'时间先亮'],[42,'灵魂接入'],[69,'双轨交织']]],
  ['triple','空间 × 现实 × 力量','三石展开','F25_Triple_Air',0,125,109,[1,2,0],[[18,'空间'],[44,'现实'],[74,'力量'],[108,'三石联动']]],
  ['six','六石共鸣','星轨汇聚','F28_Awake_Flow_Air',0,353,254,[0,1,2,3,4,5],[[30,'抬肘聚力'],[84,'举起手套'],[144,'蓄能'],[222,'短暂熄光'],[234,'六石齐亮'],[246,'星轨汇聚'],[282,'能量回落']]],
  ['break','反噬与恢复','力场失稳','F30_Heavy_Flow_Air',0,299,15,[0,1,2,3,4,5],[[0,'能量倒灌'],[9,'弧光反冲'],[24,'力场崩散'],[60,'悬空失力'],[240,'回稳'],[258,'双眼复亮'],[281,'星尘归位']]],
  ['idle','悬浮待机','星尘呼吸','F06_Hover',0,239,87,[],[[0,'平稳悬浮'],[120,'力场起伏']]]
].map(([key,title,sub,clip,start,end,peak,ids,events],i)=>({key,title,sub,clip,start,end,peak,ids,events,i}));
window.stoneColors=['#b460ff','#42acff','#ff425e','#ffcf52','#3deda0','#ff8836'];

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
function state(take,f){
 const {i,start,end,ids}=take,t=f/60,u=sat((f-start)/(end-start)),gems=[0,0,0,0,0,0],pulse=(a,b,c,d)=>smooth(a,b,f)*(1-smooth(c,d,f));
 let attack=0,shock=0;
 if(i<6){
  const [a,b,c,d,r]=[[6,78,124,166,124],[6,51,80,106,66],[8,89,263,318,273],[13,64,170,200,186],[16,74,228,257,240],[64,153,330,361,342]][i];
  attack=bell(f-r,7);
  gems[ids[0]]=min(1,pulse(a,b,c,d)*(.874+.064*sin(t*5)+.14*attack+.065*bell(f-take.peak,18)));
 }else if(i<9){
  ids.forEach((id,k)=>{const at=take.events[k][0];gems[id]=smooth(at-3,at+13,f)*(1-.28*smooth(end-10,end,f))*(.91+.09*sin(4*t+k))});
  attack=bell(f-take.peak,9)
 }else if(i===9){
  for(let k=0;k<6;k++)gems[k]=max(k===0?pulse(1,118,204,233)*(.74+.24*bell(f-144,24)):0, f>=234?(.68+.32*smooth(234,246,f))*(1-smooth(282,321,f)):0);
  attack=bell(f-246,8)
 }else if(i===10){
  shock=bell(f-10,6);for(let k=0;k<6;k++)gems[k]=(.69+.31*shock)*(1-smooth(9,24,f));
 }
 return {take,f,t,u,gems,attack,shock,energy:max(...gems),index:i<6?ids[0]:-1};
}
function pose(take,f){
 const rocks=gemIds.map(read),norm=normals(),palm=pos('HandL'),elbow=pos('ForearmL'),chest=pos('Chest'),head=pos('Head'),hip=pos('Hips');
 const hand=rocks[0].clone().lerp(rocks[1],.5).lerp(rocks[3],.29);
 const gem=rocks[take.ids[0]??0],hub=hip.clone().lerp(chest,.226);
 // Keep the little manifestations on the free, outward side of the hand.
 const shift=[[.069,.035,.03],[.182,.018,.04],[.121,.119,.064],[.281,.041,.045],[.246,-.017,.078],[.026,.018,.03]][take.i]||[.05,.05,0];
 const center=hand.clone().add(V(...shift));
 return {rocks,norm,palm,elbow,chest,head,hip,hand,gem,hub,center};
}
const skills=[];
for(const build of [window.makeRefraction,window.makeSpirit]){
 skills.push(build(THREE,scene,skin));
 yield;
}
return (move,player)=>{
 const {clip,frame}=move;

 const take=takes[[1,3,2,0,5,4][move.id]];
 const f=take.start+(take.end-take.start)*sat(move.progress);
 sample(clip,frame);

 const s={...state(take,f),...pose(take,f),camera,field:true,linked:true,rig,skin,player:player(),showPlayer:false,life:1};
 s.tint=colors[s.index].clone();s.link=s.energy;
 for(const skill of skills)skill.update(s);
 return s;
};
}
