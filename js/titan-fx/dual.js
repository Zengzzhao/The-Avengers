// Titan Clean 02 / JonnyMANSON, CC BY 4.0. Adapted for live play. See README.md.
// 第二阶段的 2.6 MB 动作表只展开一次，避免在突袭第一帧构造整张表。
let dualTimeline;
function prepareDualTimeline(){
 if(!dualTimeline){
   const data={};
   titanTiming(data);
   dualTimeline=data;
 }
 return dualTimeline;
}
function createTitanDualFX(THREE,world,cam,{model,mixer,actions,skin,glove},blade){
const window={};
'use strict';
const T=THREE,V=T.Vector3,Q=T.Quaternion,M=T.Matrix4,PI=Math.PI,TAU=2*PI, sin=Math.sin,cos=Math.cos,exp=Math.exp,pow=Math.pow,abs=Math.abs;
const vec=(x=0,y=0,z=0)=>new V(x,y,z),Y=vec(0,1,0),Z=vec(0,0,1),X=vec(1,0,0);
const mix=(a,b,p)=>a+(b-a)*p,sat=x=>Math.max(0,Math.min(1,x)),ss=x=>x*x*(3-2*x),s=(a,b,x)=>ss(sat((x-a)/(b-a))),g=(x,w=1)=>exp(-(x*x)/(w*w)),fract=x=>x-Math.floor(x),rn=(x)=>fract(sin(15.475*x+23.213)*43847.54231);
// 相同的加色碎片共用一次绘制。只提交可见实例，双面加色不需要排序两遍。
function instances(parent,geometry,material,capacity,order){
 const mesh=new T.InstancedMesh(geometry,material,capacity);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 mesh.renderOrder=order;mesh.frustumCulled=false;mesh.count=0;
 if(material.blending===T.AdditiveBlending)material.forceSinglePass=true;
 parent.add(mesh);
 return mesh;
}
const cinema=!!window.FILM,W=1920,H=1080;
const add=o=>{world.add(o);return o};
function canvas(w,h){let c=document.createElement('canvas');c.width=w;c.height=h;return c}
const un=value=>({value});
const U={gradeV:un(1),craterV:un(new T.Vector4()),impulseV:un(new T.Vector2()),tm:glove.clockG,energy:un(0),flash:un(0),wave:un(-10),lift:un(0),pole:un(vec()),rightTip:un(vec()),leftTip:un(vec()),epic:un(vec()),throwLight:un(0),motion:un(0),violet:un(0),purple:un(0),phaseF:un(-1),axe:un(vec()),spaceMix:un(0)};
const lamps=Array.from({length:5},()=>new T.PointLight());
const lookup=k=>model.getObjectByName(k),grip=lookup('Blade'),head=lookup('Head'),hand=lookup('HandL');
const placed=['FootL','FootR','ToeL','ToeR','Hips','Chest','Head'].map(lookup);
const noise=`
float hash(vec2 p){vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));a+=dot(a,a.yzx+19.19);return fract((a.x+a.y)*a.z);}
float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float sat(float x){return clamp(x,0.,1.);}
float sq(float x){return x*x;}
float bell(float x){return exp(-x*x);}
float fb(vec2 p){const mat2 m=mat2(1.65,1.26,-1.26,1.65);float a=.5*n(p);p=m*p;a+=.25*n(p);p=m*p;a+=.125*n(p);p=m*p;a+=.0625*n(p);return a;}
uniform float gradeV;uniform vec4 craterV;uniform float tm,energy,flash,wave,lift,throwLight,motion,violet,spaceMix;
uniform vec3 pole,rightTip,leftTip,epic;
`;
const flowCode=`uniform float violet,phaseF,purple,spaceMix;
float purpleAt(float d){
 if(phaseF<0.){
  if(purple>.0001&&purple<.9999)return 1.-smoothstep(.75*purple-.023,.75*purple+.023,abs(d));
  return purple;
 }
 float hot=smoothstep(52.,55.,phaseF);
 float track=mix(.30,0.,smoothstep(54.,70.,phaseF));
 float travelled=.752*smoothstep(70.,84.,phaseF);
 float line=hot*smoothstep(track-.032,track+.018,d)*(1.-smoothstep(.30,.332,d));
 float fuse=smoothstep(66.,70.5,phaseF)*(1.-smoothstep(travelled-.037,travelled+.018,abs(d)));
 return max(line,fuse);
}

`;
// Master reel runs once per authored interval. The viewer also exposes each end pose.
window.SKILLS=[
 {id:'P2-01',name:'撞墙卡剑',clip:'P2_01_Siege_Wall',frames:390,description:'蓄能锁线后冲刺。剑尖击穿墙面，第一次试拔受阻，第二次抽剑脱离。',cues:[[39,'紫电入刃'],[68,'双锋蓄满'],[129,'锁线'],[187,'冲刺'],[222,'破墙'],[230,'卡剑'],[318,'拔出']]},
 {id:'ground',name:'地面命中',clip:'P2_01_Siege_GroundHit',frames:306,description:'压低右肩沿锁定方向前冲，前刃斜切目标，落脚卸力。',cues:[[38,'注能'],[129,'锁定'],[168,'蹬地'],[195,'气浪'],[213,'命中'],[242,'制动']]},
 {id:'over',name:'地面冲空',clip:'P2_01_Siege_GroundMiss',frames:318,description:'目标提前离开冲锋带。剑锋掠过原位，脚下滑行扬尘，冲空后露出侧背。',cues:[[39,'注能'],[129,'锁线'],[168,'起步'],[201,'冲刺'],[213,'冲空'],[232,'滑停'],[280,'回架']]},
 {id:'airhit',name:'空中命中',clip:'P2_01_Siege_AirHit',frames:324,description:'双轨标出截击高度。蹬地斜冲，空中单次下切，落地只有尘浪。',cues:[[40,'注能'],[129,'锁高'],[168,'起跳'],[188,'斜冲'],[201,'截击'],[228,'落地']]},
 {id:'airmiss',name:'空中冲空',clip:'P2_01_Siege_AirMiss',frames:354,description:'剑锋错过目标后收光，借下切惯性翻身一周，双脚落地卸力。',cues:[[40,'注能'],[129,'锁高'],[168,'起跳'],[201,'冲空'],[228,'空翻'],[260,'落地']]},
 {id:'P2-02',name:'地面瞬斩',clip:'P2_02_Rift_Hit',frames:114,description:'蓝门先亮斜线。门内完成蓄力，出门时双手已经挥下，刀尖沿锁定斜线切过。',cues:[[13,'展门'],[18,'锁斜线'],[35,'复握'],[44,'蓄满'],[53,'门内起斩'],[54,'出门'],[59,'命中'],[65,'留痕']]},
 {id:'riftmiss',name:'地面劈空',clip:'P2_02_Rift_Miss',frames:142,description:'蓝线锁定后目标横移。大剑斜切原位，低位压身制动，保留反击空当。',cues:[[18,'锁定'],[35,'复握'],[53,'门内挥下'],[54,'出门'],[59,'劈空'],[76,'压身'],[106,'回架']]},
 {id:'abort',name:'受阻撤招',clip:'P2_02_Rift_Cancel',frames:66,description:'出口受阻，左掌回收。蓝色裂隙在原位收拢，人剑留在入口一侧。',cues:[[9,'翻腕'],[17,'入口'],[18,'受阻'],[26,'撤门'],[49,'回收']]},
 {id:'sky',name:'空中瞬斩',clip:'P2_02_AirRift_Hit',frames:174,description:'从地面进入，出现在高空蓝门内。斜劈后自然下坠，左脚先落，左手撑地卸力。',cues:[[18,'锁高'],[27,'进门'],[44,'蓄满'],[54,'出门'],[59,'截击'],[78,'下坠'],[96,'触地'],[104,'支撑']]},
 {id:'drop',name:'空中劈空',clip:'P2_02_AirRift_Miss',frames:174,description:'目标退出斜切面。剑路固定，劈空后收刀下坠，落地不追加伤害。',cues:[[18,'锁高'],[27,'进门'],[44,'门内'],[54,'出门'],[59,'落空'],[78,'收刀'],[96,'落地'],[104,'支撑']]}
];
window.SKILLS.forEach((item,i)=>{item.code=i<5?'P2-01':'P2-02';item.skill=i<5?'破城突袭':'破空瞬斩';item.key=String(i%5+1).padStart(2,'0')});

window.SKILLS.forEach((v,i)=>{v.num=i<5?1:2;v.gem=i<5?'力量':'空间';v.preview=v.cues[3]?.[0]||18});
window.SKILLS.push(...[
 {
  "id": "P2-03",
  "num": 3,
  "code": "P2-03",
  "skill": "裂星三震",
  "gem": "力量",
  "key": "01",
  "name": "完整三震",
  "description": "跟着暗区走，两震之间瞄准护手紫核。",
  "cues": [
   [
    42,
    "触地"
   ],
   [
    65,
    "暗区显现"
   ],
   [
    128,
    "第一震"
   ],
   [
    154,
    "换向"
   ],
   [
    187,
    "确认缺口"
   ],
   [
    218,
    "第二震"
   ],
   [
    277,
    "确认缺口"
   ],
   [
    308,
    "第三震"
   ],
   [
    357,
    "沿轴拔剑"
   ]
  ],
  "frames": 414,
  "clip": "P2_03_Quake_Full",
  "branch": "Full",
  "route": "Full",
  "returning": false,
  "airborne": false,
  "shot": "Full",
  "preview": 128
 },
 {
  "id": "P2-03-Break1",
  "num": 3,
  "code": "P2-03",
  "skill": "裂星三震",
  "gem": "力量",
  "key": "02",
  "name": "首震破核",
  "description": "第一震已经放出，打碎紫核可取消后两震。",
  "cues": [
   [
    42,
    "触地"
   ],
   [
    65,
    "暗区显现"
   ],
   [
    128,
    "第一震"
   ],
   [
    164,
    "紫核击破"
   ],
   [
    185,
    "撑剑失衡"
   ],
   [
    210,
    "恢复重心"
   ],
   [
    254,
    "沿轴拔剑"
   ]
  ],
  "frames": 320,
  "clip": "P2_03_Quake_Break1",
  "branch": "Break1",
  "route": "Break1",
  "returning": false,
  "airborne": false,
  "shot": "Break1",
  "preview": 164
 },
 {
  "id": "P2-03-Break2",
  "num": 3,
  "code": "P2-03",
  "skill": "裂星三震",
  "gem": "力量",
  "key": "03",
  "name": "二震破核",
  "description": "两震之后击破紫核，第三震随即取消。",
  "cues": [
   [
    42,
    "触地"
   ],
   [
    128,
    "第一震"
   ],
   [
    187,
    "确认缺口"
   ],
   [
    218,
    "第二震"
   ],
   [
    260,
    "紫核击破"
   ],
   [
    281,
    "撑剑失衡"
   ],
   [
    306,
    "恢复重心"
   ],
   [
    350,
    "沿轴拔剑"
   ]
  ],
  "frames": 416,
  "clip": "P2_03_Quake_Break2",
  "branch": "Break2",
  "route": "Break2",
  "returning": false,
  "airborne": false,
  "shot": "Break2",
  "preview": 260
 },
 {
  "id": "P2-04",
  "num": 4,
  "code": "P2-04",
  "skill": "折空飞刃",
  "gem": "空间",
  "key": "01",
  "name": "左侧回切",
  "description": "避开去程，再垂直穿出侧门剑路。",
  "cues": [
   [
    36,
    "锁定去程"
   ],
   [
    64,
    "放剑"
   ],
   [
    87,
    "掠过目标"
   ],
   [
    106,
    "锁定出口"
   ],
   [
    124,
    "门内改轨"
   ],
   [
    155,
    "左侧回切"
   ],
   [
    196,
    "飞刃停转"
   ],
   [
    210,
    "柄心入掌"
   ]
  ],
  "frames": 270,
  "clip": "P2_04_Fold_Left",
  "branch": "Left",
  "route": "Left",
  "returning": false,
  "airborne": false,
  "shot": "Left",
  "preview": 155
 },
 {
  "id": "P2-04-Right",
  "num": 4,
  "code": "P2-04",
  "skill": "折空飞刃",
  "gem": "空间",
  "key": "02",
  "name": "右侧回切",
  "description": "先让出去程，再避开右侧回切。",
  "cues": [
   [
    36,
    "锁定去程"
   ],
   [
    64,
    "放剑"
   ],
   [
    87,
    "掠过目标"
   ],
   [
    106,
    "锁定出口"
   ],
   [
    124,
    "门内改轨"
   ],
   [
    155,
    "右侧回切"
   ],
   [
    196,
    "飞刃停转"
   ],
   [
    210,
    "柄心入掌"
   ]
  ],
  "frames": 270,
  "clip": "P2_04_Fold_Right",
  "branch": "Right",
  "route": "Right",
  "returning": false,
  "airborne": false,
  "shot": "Right",
  "preview": 155
 },
 {
  "id": "P2-04-High",
  "num": 4,
  "code": "P2-04",
  "skill": "折空飞刃",
  "gem": "空间",
  "key": "03",
  "name": "高空回切",
  "description": "抬头确认回切高度，再离开斜向刀路。",
  "cues": [
   [
    36,
    "锁定去程"
   ],
   [
    64,
    "放剑"
   ],
   [
    87,
    "掠过目标"
   ],
   [
    106,
    "锁定出口"
   ],
   [
    124,
    "门内改轨"
   ],
   [
    155,
    "高空回切"
   ],
   [
    196,
    "飞刃停转"
   ],
   [
    210,
    "柄心入掌"
   ]
  ],
  "frames": 270,
  "clip": "P2_04_Fold_High",
  "branch": "High",
  "route": "High",
  "returning": false,
  "airborne": false,
  "shot": "High",
  "preview": 155
 },
 {
  "id": "P2-04-Normal",
  "num": 4,
  "code": "P2-04",
  "skill": "折空飞刃",
  "gem": "空间",
  "key": "04",
  "name": "普通召回",
  "description": "没有侧门也会原路召回，别回到剑路上。",
  "cues": [
   [
    36,
    "锁定去程"
   ],
   [
    64,
    "放剑"
   ],
   [
    87,
    "掠过目标"
   ],
   [
    106,
    "锁侧弧"
   ],
   [
    124,
    "外绕回旋"
   ],
   [
    155,
    "普通召回"
   ],
   [
    196,
    "飞刃停转"
   ],
   [
    210,
    "柄心入掌"
   ]
  ],
  "frames": 270,
  "clip": "P2_04_Fold_Normal",
  "branch": "Normal",
  "route": "Normal",
  "returning": false,
  "airborne": false,
  "shot": "Normal",
  "preview": 123
 },
 {
  "id": "P2-05",
  "num": 5,
  "code": "P2-05",
  "skill": "擒星三连斩",
  "gem": "空间",
  "key": "01",
  "name": "牵引劈空",
  "description": "牵引断开就斜向加速，留意后续上挑。",
  "cues": [
   [
    49,
    "横扫"
   ],
   [
    94,
    "掌心预警"
   ],
   [
    130,
    "捕获"
   ],
   [
    162,
    "断线放行"
   ],
   [
    239,
    "换端上挑"
   ],
   [
    296,
    "落点锁定"
   ],
   [
    318,
    "劈空压低"
   ],
   [
    374,
    "提剑恢复"
   ]
  ],
  "frames": 438,
  "clip": "P2_05_Snare_Miss",
  "branch": "Miss",
  "route": "Miss",
  "returning": false,
  "airborne": false,
  "shot": "Miss",
  "preview": 318
 },
 {
  "id": "P2-05-Hit",
  "num": 5,
  "code": "P2-05",
  "skill": "擒星三连斩",
  "gem": "空间",
  "key": "02",
  "name": "牵引命中",
  "description": "左手放开剑柄，掌心亮蓝后准备脱身。",
  "cues": [
   [
    49,
    "横扫"
   ],
   [
    94,
    "掌心预警"
   ],
   [
    130,
    "捕获"
   ],
   [
    162,
    "断线放行"
   ],
   [
    239,
    "换端上挑"
   ],
   [
    296,
    "落点锁定"
   ],
   [
    318,
    "命中制动"
   ],
   [
    338,
    "提剑恢复"
   ]
  ],
  "frames": 404,
  "clip": "P2_05_Snare_Hit",
  "branch": "Hit",
  "route": "Hit",
  "returning": false,
  "airborne": false,
  "shot": "Hit",
  "preview": 148
 },
 {
  "id": "P2-05-Near",
  "num": 5,
  "code": "P2-05",
  "skill": "擒星三连斩",
  "gem": "空间",
  "key": "03",
  "name": "抓空续斩",
  "description": "抓空仍在近身范围，留意上挑和重劈。",
  "cues": [
   [
    49,
    "横扫"
   ],
   [
    94,
    "掌心预警"
   ],
   [
    130,
    "抓空"
   ],
   [
    181,
    "复握"
   ],
   [
    222,
    "换端上挑"
   ],
   [
    279,
    "落点锁定"
   ],
   [
    301,
    "劈空压低"
   ],
   [
    357,
    "提剑恢复"
   ]
  ],
  "frames": 421,
  "clip": "P2_05_Snare_Near",
  "branch": "Near",
  "route": "Near",
  "returning": false,
  "airborne": false,
  "shot": "Near",
  "preview": 222
 },
 {
  "id": "P2-05-Cancel",
  "num": 5,
  "code": "P2-05",
  "skill": "擒星三连斩",
  "gem": "空间",
  "key": "04",
  "name": "抓空收招",
  "description": "拉空且目标已远离，收手回到戒备。",
  "cues": [
   [
    49,
    "横扫"
   ],
   [
    94,
    "掌心预警"
   ],
   [
    130,
    "抓空"
   ],
   [
    150,
    "翻腕撤掌"
   ],
   [
    172,
    "收肩"
   ]
  ],
  "frames": 212,
  "clip": "P2_05_Snare_Cancel",
  "branch": "Cancel",
  "route": "Cancel",
  "returning": false,
  "airborne": false,
  "shot": "Cancel",
  "preview": 130
 },
 {
  "id": "P2-06",
  "num": 6,
  "code": "P2-06",
  "skill": "天陨震爆",
  "gem": "力量",
  "key": "01",
  "name": "地面贯剑",
  "description": "下切之后继续离开紫纹，等左拳合拢。",
  "cues": [
   [
    54,
    "起跳"
   ],
   [
    82,
    "右腕抛剑"
   ],
   [
    130,
    "双手反握"
   ],
   [
    134,
    "锁定路线"
   ],
   [
    164,
    "贯入留纹"
   ],
   [
    216,
    "下刃出土"
   ],
   [
    246,
    "引爆裂纹"
   ],
   [
    318,
    "反击结束"
   ]
  ],
  "frames": 342,
  "clip": "P2_06_Burst_Ground",
  "branch": "Ground",
  "route": "Ground",
  "returning": false,
  "airborne": false,
  "shot": "Ground",
  "preview": 164
 },
 {
  "id": "P2-06-Air",
  "num": 6,
  "code": "P2-06",
  "skill": "天陨震爆",
  "gem": "力量",
  "key": "02",
  "name": "高空下切",
  "description": "下切后远离空中刀痕，高空爆炸只结算一次。",
  "cues": [
   [
    54,
    "起跳"
   ],
   [
    82,
    "右腕抛剑"
   ],
   [
    130,
    "双手反握"
   ],
   [
    134,
    "锁定路线"
   ],
   [
    146,
    "越身留痕"
   ],
   [
    162,
    "落地"
   ],
   [
    206,
    "引爆刀痕"
   ],
   [
    278,
    "反击结束"
   ]
  ],
  "frames": 302,
  "clip": "P2_06_Burst_Air",
  "branch": "Air",
  "route": "Air",
  "returning": false,
  "airborne": false,
  "shot": "Air",
  "preview": 146
 },
 {
  "id": "P2-06-Ground_Return",
  "num": 6,
  "code": "P2-06",
  "skill": "天陨震爆",
  "gem": "力量",
  "key": "03",
  "name": "地面折返",
  "description": "刀纹留在原处，折返踏入仍会被炸中。",
  "cues": [
   [
    54,
    "起跳"
   ],
   [
    82,
    "右腕抛剑"
   ],
   [
    130,
    "双手反握"
   ],
   [
    134,
    "锁定路线"
   ],
   [
    164,
    "贯入留纹"
   ],
   [
    216,
    "下刃出土"
   ],
   [
    246,
    "引爆裂纹"
   ],
   [
    318,
    "反击结束"
   ]
  ],
  "frames": 342,
  "clip": "P2_06_Burst_Ground",
  "branch": "Ground",
  "route": "Ground",
  "returning": true,
  "airborne": false,
  "shot": "Ground_Return",
  "preview": 246
 },
 {
  "id": "P2-06-Air_Return",
  "num": 6,
  "code": "P2-06",
  "skill": "天陨震爆",
  "gem": "力量",
  "key": "04",
  "name": "高空折返",
  "description": "离开刀路后别急着返回，等空中残光消退。",
  "cues": [
   [
    54,
    "起跳"
   ],
   [
    82,
    "右腕抛剑"
   ],
   [
    130,
    "双手反握"
   ],
   [
    134,
    "锁定路线"
   ],
   [
    146,
    "越身留痕"
   ],
   [
    162,
    "落地"
   ],
   [
    206,
    "引爆刀痕"
   ],
   [
    278,
    "反击结束"
   ]
  ],
  "frames": 302,
  "clip": "P2_06_Burst_Air",
  "branch": "Air",
  "route": "Air",
  "returning": true,
  "airborne": false,
  "shot": "Air_Return",
  "preview": 206
 },
 {
  "id": "P2-07",
  "num": 7,
  "code": "P2-07",
  "skill": "剑挡掌炮",
  "gem": "力量",
  "key": "01",
  "name": "蓄能后横移",
  "description": "等左掌方向固定，向炮线外横移。",
  "cues": [
   [
    42,
    "正面格挡"
   ],
   [
    70,
    "拦弹 · 一"
   ],
   [
    182,
    "拦弹 · 三"
   ],
   [
    222,
    "关闭格挡"
   ],
   [
    258,
    "重新握紧"
   ],
   [
    302,
    "掌心锁定"
   ],
   [
    338,
    "单发掌炮"
   ],
   [
    358,
    "过身"
   ]
  ],
  "frames": 418,
  "clip": "P2_07_Riposte_Fire",
  "branch": "RiposteFire",
  "route": "dodge",
  "returning": false,
  "airborne": false,
  "shot": "RiposteFire_dodge",
  "preview": 338
 },
 {
  "id": "P2-07-RiposteQuiet_hold",
  "num": 7,
  "code": "P2-07",
  "skill": "剑挡掌炮",
  "gem": "力量",
  "key": "02",
  "name": "停火绕侧",
  "description": "队友攻击不供能，绕过剑盘再开火。",
  "cues": [
   [
    0,
    "单手提剑"
   ],
   [
    12,
    "松指托轴"
   ],
   [
    42,
    "正面格挡"
   ],
   [
    222,
    "关闭格挡"
   ],
   [
    242,
    "停转"
   ],
   [
    258,
    "重新握紧"
   ]
  ],
  "frames": 270,
  "clip": "P2_07_Riposte_Quiet",
  "branch": "RiposteQuiet",
  "route": "hold",
  "returning": false,
  "airborne": false,
  "shot": "RiposteQuiet_hold",
  "preview": 100
 },
 {
  "id": "P2-07-RiposteFire_hit",
  "num": 7,
  "code": "P2-07",
  "skill": "剑挡掌炮",
  "gem": "力量",
  "key": "03",
  "name": "锁线后停留",
  "description": "储能仍在，剑停下后还有一炮。",
  "cues": [
   [
    42,
    "正面格挡"
   ],
   [
    70,
    "拦弹 · 一"
   ],
   [
    182,
    "拦弹 · 三"
   ],
   [
    222,
    "关闭格挡"
   ],
   [
    258,
    "重新握紧"
   ],
   [
    302,
    "掌心锁定"
   ],
   [
    338,
    "单发掌炮"
   ],
   [
    358,
    "过身"
   ]
  ],
  "frames": 418,
  "clip": "P2_07_Riposte_Fire",
  "branch": "RiposteFire",
  "route": "hit",
  "returning": false,
  "airborne": false,
  "shot": "RiposteFire_hit",
  "preview": 358
 },
 {
  "id": "P2-07-RiposteBreak_break",
  "num": 7,
  "code": "P2-07",
  "skill": "剑挡掌炮",
  "gem": "力量",
  "key": "04",
  "name": "满能破防",
  "description": "最后一轮打破耐久，储能随即清零。",
  "cues": [
   [
    42,
    "正面格挡"
   ],
   [
    182,
    "拦弹 · 三"
   ],
   [
    221,
    "耗尽耐久"
   ],
   [
    222,
    "清空储能"
   ],
   [
    258,
    "接回双握"
   ],
   [
    274,
    "退步撑剑"
   ],
   [
    342,
    "失衡恢复"
   ],
   [
    402,
    "离地"
   ]
  ],
  "frames": 438,
  "clip": "P2_07_Riposte_Break",
  "branch": "RiposteBreak",
  "route": "break",
  "returning": false,
  "airborne": false,
  "shot": "RiposteBreak_break",
  "preview": 274
 },
 {
  "id": "P2-08",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "01",
  "name": "三圈后侧闪",
  "description": "让出口先转定，再横移出炮线。",
  "cues": [
   [
    110,
    "相向开门"
   ],
   [
    144,
    "第一圈露核"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    228,
    "剑身注能"
   ],
   [
    288,
    "剑身注能"
   ],
   [
    312,
    "弱点关闭"
   ],
   [
    336,
    "出口转定"
   ],
   [
    387,
    "单发重炮"
   ],
   [
    409,
    "过身"
   ]
  ],
  "frames": 463,
  "clip": "P2_08_Relay_Fire",
  "branch": "RelayFire",
  "route": "dodge",
  "returning": false,
  "airborne": false,
  "shot": "RelayFire_dodge",
  "preview": 228
 },
 {
  "id": "P2-08-RelayFire_hit",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "02",
  "name": "留在原位",
  "description": "门框不是弱点，球出门后已无法击破。",
  "cues": [
   [
    110,
    "相向开门"
   ],
   [
    144,
    "第一圈露核"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    228,
    "剑身注能"
   ],
   [
    288,
    "剑身注能"
   ],
   [
    312,
    "弱点关闭"
   ],
   [
    336,
    "出口转定"
   ],
   [
    387,
    "单发重炮"
   ],
   [
    409,
    "过身"
   ]
  ],
  "frames": 463,
  "clip": "P2_08_Relay_Fire",
  "branch": "RelayFire",
  "route": "hit",
  "returning": false,
  "airborne": false,
  "shot": "RelayFire_hit",
  "preview": 409
 },
 {
  "id": "P2-08-RelayFire_wall",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "03",
  "name": "建筑拦截",
  "description": "先撞墙就从墙面爆开，远离撞击位置。",
  "cues": [
   [
    110,
    "相向开门"
   ],
   [
    144,
    "第一圈露核"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    228,
    "剑身注能"
   ],
   [
    288,
    "剑身注能"
   ],
   [
    336,
    "出口转定"
   ],
   [
    387,
    "单发重炮"
   ],
   [
    402,
    "击中墙面"
   ]
  ],
  "frames": 463,
  "clip": "P2_08_Relay_Fire",
  "branch": "RelayFire",
  "route": "wall",
  "returning": false,
  "airborne": false,
  "shot": "RelayFire_wall",
  "preview": 402
 },
 {
  "id": "P2-08-RelayCrack1_first",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "04",
  "name": "首圈破球",
  "description": "胸口炮直击球心，第一圈就能打断。",
  "cues": [
   [
    73,
    "推开第一扇门"
   ],
   [
    110,
    "相向开门"
   ],
   [
    144,
    "第一圈露核"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    174,
    "球心破裂"
   ],
   [
    201,
    "屈膝失衡"
   ],
   [
    246,
    "撤掌"
   ]
  ],
  "frames": 294,
  "clip": "P2_08_Relay_Crack1",
  "branch": "RelayCrack1",
  "route": "first",
  "returning": false,
  "airborne": false,
  "shot": "RelayCrack1_first",
  "preview": 174
 },
 {
  "id": "P2-08-RelayCrack2_second",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "05",
  "name": "次圈破球",
  "description": "手心炮进度保留，第二圈补足四发。",
  "cues": [
   [
    110,
    "相向开门"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    204,
    "第二圈露核"
   ],
   [
    228,
    "剑身注能"
   ],
   [
    234,
    "球心破裂"
   ],
   [
    261,
    "屈膝失衡"
   ],
   [
    306,
    "撤掌"
   ]
  ],
  "frames": 354,
  "clip": "P2_08_Relay_Crack2",
  "branch": "RelayCrack2",
  "route": "second",
  "returning": false,
  "airborne": false,
  "shot": "RelayCrack2_second",
  "preview": 234
 },
 {
  "id": "P2-08-RelayCrack3_last",
  "num": 8,
  "code": "P2-08",
  "skill": "环门重炮",
  "gem": "双石",
  "key": "06",
  "name": "转门前击破",
  "description": "最后一次露核，在转门前完成击破。",
  "cues": [
   [
    110,
    "相向开门"
   ],
   [
    168,
    "剑身注能"
   ],
   [
    228,
    "剑身注能"
   ],
   [
    264,
    "第三圈露核"
   ],
   [
    288,
    "剑身注能"
   ],
   [
    306,
    "球心破裂"
   ],
   [
    333,
    "屈膝失衡"
   ],
   [
    378,
    "撤掌"
   ]
  ],
  "frames": 426,
  "clip": "P2_08_Relay_Crack3",
  "branch": "RelayCrack3",
  "route": "last",
  "returning": false,
  "airborne": false,
  "shot": "RelayCrack3_last",
  "preview": 306
 },
 {
  "id": "P2-09",
  "num": 9,
  "code": "P2-09",
  "skill": "天地合刃",
  "gem": "双石",
  "key": "01",
  "name": "从圆心横移",
  "description": "两圈对齐就向侧方加速，越过边缘。",
  "cues": [
   [
    72,
    "稳定剑盘"
   ],
   [
    112,
    "右手上抛"
   ],
   [
    124,
    "整剑入门"
   ],
   [
    146,
    "高位现刃"
   ],
   [
    192,
    "对齐并锁定"
   ],
   [
    234,
    "开始合拢"
   ],
   [
    252,
    "夹击一次"
   ],
   [
    336,
    "合指握稳"
   ]
  ],
  "frames": 388,
  "clip": "P2_09_Pincer_Seal",
  "branch": "PincerSeal",
  "route": "run",
  "returning": false,
  "airborne": false,
  "shot": "PincerSeal_run",
  "preview": 252
 },
 {
  "id": "P2-09-PincerSeal_up",
  "num": 9,
  "code": "P2-09",
  "skill": "天地合刃",
  "gem": "双石",
  "key": "02",
  "name": "只升高",
  "description": "上下共用同一个圆，升高仍在圈里。",
  "cues": [
   [
    72,
    "稳定剑盘"
   ],
   [
    112,
    "右手上抛"
   ],
   [
    124,
    "整剑入门"
   ],
   [
    146,
    "高位现刃"
   ],
   [
    192,
    "对齐并锁定"
   ],
   [
    234,
    "开始合拢"
   ],
   [
    252,
    "夹击一次"
   ],
   [
    336,
    "合指握稳"
   ]
  ],
  "frames": 388,
  "clip": "P2_09_Pincer_Seal",
  "branch": "PincerSeal",
  "route": "up",
  "returning": false,
  "airborne": false,
  "shot": "PincerSeal_up",
  "preview": 252
 },
 {
  "id": "P2-09-PincerSeal_down",
  "num": 9,
  "code": "P2-09",
  "skill": "天地合刃",
  "gem": "双石",
  "key": "03",
  "name": "只快降",
  "description": "落地仍在圈里，应该先取消快降再横移。",
  "cues": [
   [
    72,
    "稳定剑盘"
   ],
   [
    112,
    "右手上抛"
   ],
   [
    124,
    "整剑入门"
   ],
   [
    146,
    "高位现刃"
   ],
   [
    192,
    "对齐并锁定"
   ],
   [
    234,
    "开始合拢"
   ],
   [
    252,
    "夹击一次"
   ],
   [
    336,
    "合指握稳"
   ]
  ],
  "frames": 388,
  "clip": "P2_09_Pincer_Seal",
  "branch": "PincerSeal",
  "route": "down",
  "returning": false,
  "airborne": false,
  "shot": "PincerSeal_down",
  "preview": 252
 },
 {
  "id": "P2-09-PincerCancel_cancel",
  "num": 9,
  "code": "P2-09",
  "skill": "天地合刃",
  "gem": "双石",
  "key": "04",
  "name": "无出口撤圈",
  "description": "查不到可通行的圆边，取消夹击，直接召回。",
  "cues": [
   [
    72,
    "稳定剑盘"
   ],
   [
    112,
    "右手上抛"
   ],
   [
    124,
    "整剑入门"
   ],
   [
    146,
    "高位现刃"
   ],
   [
    192,
    "退路受阻 · 撤圈"
   ],
   [
    215,
    "回旋减速"
   ],
   [
    268,
    "右手入柄"
   ],
   [
    276,
    "合指握稳"
   ]
  ],
  "frames": 328,
  "clip": "P2_09_Pincer_Cancel",
  "branch": "PincerCancel",
  "route": "cancel",
  "returning": false,
  "airborne": false,
  "shot": "PincerCancel_cancel",
  "preview": 192
 },
 {
  "id": "P2-10",
  "num": 10,
  "code": "P2-10",
  "skill": "泰坦处决",
  "gem": "双石",
  "key": "01",
  "name": "左闪后集火",
  "description": "冲过近侧边线，等剑气消失再集火。",
  "cues": [
   [
    73,
    "竖直巨门"
   ],
   [
    180,
    "两端蓄满"
   ],
   [
    252,
    "双手扣实"
   ],
   [
    370,
    "巨门转正 · 锁线"
   ],
   [
    440,
    "剑举过头"
   ],
   [
    460,
    "一刀落地"
   ],
   [
    493,
    "巨刃消散"
   ],
   [
    633,
    "喘息放缓"
   ],
   [
    722,
    "提剑离地"
   ]
  ],
  "frames": 853,
  "clip": "P2_10_Verdict_Fall",
  "branch": "VerdictFall",
  "route": "left",
  "returning": false,
  "airborne": false,
  "shot": "VerdictFall_left",
  "preview": 460
 },
 {
  "id": "P2-10-VerdictFall_right",
  "num": 10,
  "code": "P2-10",
  "skill": "泰坦处决",
  "gem": "双石",
  "key": "02",
  "name": "右闪后修复",
  "description": "越线后停火，四秒无伤后开始修复。",
  "cues": [
   [
    73,
    "竖直巨门"
   ],
   [
    180,
    "两端蓄满"
   ],
   [
    252,
    "双手扣实"
   ],
   [
    370,
    "巨门转正 · 锁线"
   ],
   [
    440,
    "剑举过头"
   ],
   [
    460,
    "一刀落地"
   ],
   [
    493,
    "巨刃消散"
   ],
   [
    722,
    "提剑离地"
   ],
   [
    733,
    "修复开始"
   ]
  ],
  "frames": 853,
  "clip": "P2_10_Verdict_Fall",
  "branch": "VerdictFall",
  "route": "right",
  "returning": false,
  "airborne": false,
  "shot": "VerdictFall_right",
  "preview": 460
 },
 {
  "id": "P2-10-VerdictFall_up",
  "num": 10,
  "code": "P2-10",
  "skill": "泰坦处决",
  "gem": "双石",
  "key": "03",
  "name": "只升高",
  "description": "竖门剑气贯通高低空，只升高仍会被击中。",
  "cues": [
   [
    73,
    "竖直巨门"
   ],
   [
    180,
    "两端蓄满"
   ],
   [
    252,
    "双手扣实"
   ],
   [
    370,
    "巨门转正 · 锁线"
   ],
   [
    440,
    "剑举过头"
   ],
   [
    460,
    "一刀落地"
   ],
   [
    468,
    "剑气贯街"
   ],
   [
    493,
    "巨刃消散"
   ],
   [
    722,
    "提剑离地"
   ]
  ],
  "frames": 853,
  "clip": "P2_10_Verdict_Fall",
  "branch": "VerdictFall",
  "route": "up",
  "returning": false,
  "airborne": false,
  "shot": "VerdictFall_up",
  "preview": 460
 },
 {
  "id": "P2-10-VerdictDefer_defer",
  "num": 10,
  "code": "P2-10",
  "skill": "泰坦处决",
  "gem": "双石",
  "key": "04",
  "name": "无路暂缓",
  "description": "两侧均被堵住，此时不消耗绝招。",
  "cues": [
   [
    0,
    "观察街道"
   ],
   [
    22,
    "检查一侧"
   ],
   [
    47,
    "回看另一侧"
   ],
   [
    58,
    "收起左手"
   ]
  ],
  "frames": 96,
  "clip": "P2_10_Verdict_Defer",
  "branch": "VerdictDefer",
  "route": "defer",
  "returning": false,
  "airborne": false,
  "shot": "VerdictDefer_defer",
  "preview": 47
 }
]);

// The most legible comparison pose for each authored outcome.
const reviewMarks=[
 [237,'撞墙碎石'],[191,'冲锋气浪'],[217,'滑行刃痕'],[194,'空中电弧'],[265,'落地扬尘'],
 [64,'空间裂口'],[67,'劈空残痕'],[23,'入口收拢'],[63,'高空斩痕'],[65,'空中裂口'],
 [343,'第三震扩散'],[168,'首震破核'],[258,'二震破核'],
 [143,'出门光盘'],[111,'入门裁切'],[145,'高空回切'],[97,'飞刃旋光'],
 [142,'吸附尘流'],[314,'终斩火花'],[306,'重劈落地'],[122,'牵引落空'],
 [254,'岩块迸发'],[211,'悬空引爆'],[255,'紫纹爆裂'],[210,'刀痕爆裂'],
 [348,'螺旋掌炮'],[121,'停火绕侧'],[187,'剑身导能'],[225,'破防散能'],
 [289,'末圈注能'],[231,'双门循环'],[405,'撞墙爆发'],[178,'首圈反噬'],[238,'次圈反噬'],[311,'末圈反噬'],
 [260,'合刃冲击波'],[249,'上方剑盘'],[256,'双环聚爆'],[188,'撤圈前一刻'],
 [477,'巨刃贯街'],[506,'沿街余烬'],[469,'高空剑气'],[53,'退路受阻']
];
if(reviewMarks.length!==window.SKILLS.length)throw Error('Review index mismatch');
window.SKILLS.forEach((item,i)=>{item.spotlight=reviewMarks[i]});

const clips=window.SKILLS,tip=.7125,slag=vec();
let action,cut=-1,fxOn=true;
const vectors=()=>un(Array.from({length:4},()=>new T.Vector4()));
const finish={uniforms:{warpAt:un(new T.Vector4()),portalsV:vectors(),ringV:vectors()}},beauty={width:W,height:H};
Object.assign(window,prepareDualTimeline());
const {SiegeTiming,QuakeTiming,FoldTiming,SnareTiming,BurstTiming,FinaleTiming}=window;
'use strict';
const flow={etchV:un(0),spaceMix:U.spaceMix,phaseF:U.phaseF,purple:U.purple,violet:U.violet,timeV:U.tm,level:un(0),reach:un(0),edgePhase:un(0),boost:un(0)};
function electrify(obj){
 const mat=obj.material, name=mat.name, mode=/Inlaid palladium/.test(name)?1:/Mirror land|Honed silver/.test(name)?2:/Polished rims/.test(name)?3:4;
 if(!mode||mat.userData.charged)return;
 mat.userData.charged=true;
 mat.customProgramCacheKey=()=>'silver'+mode;
 mat.onBeforeCompile=p=>{
   Object.assign(p.uniforms,flow);
   p.vertexShader='varying vec3 forgePos;\n'+p.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n forgePos=position;');
   p.fragmentShader=flowCode+'varying vec3 forgePos;uniform float timeV,level,reach,edgePhase,boost,etchV;\n'+p.fragmentShader.replace('#include <emissivemap_fragment>', `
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
    float am=purpleAt(uF.x+lagF*.44);
    float crown=phaseF<0.?0.:exp(-pow(abs((dF-.735*smoothstep(70.,84.,phaseF))/.048),2.))*smoothstep(69.,73.,phaseF)*(1.-smoothstep(84.,87.,phaseF));
    vec3 warmF=mix(vec3(1.0,.485,.071),mix(vec3(.323,.006,1.49),vec3(.009,.34,1.66),spaceMix),am);
    vec3 lightF=mix(vec3(1.,.816,.516),mix(vec3(.91,.51,2.53),vec3(.33,1.09,2.53),spaceMix),am);
    totalEmissiveRadiance+=crown*warmF*(.34+streamF);
    // Etched current follows blade-local metal on both edges, even during a roll.
    if(etchV>.001){
      float bar=abs(uF.y),h=fract((dF-.183)*9.3);
      float groove=abs(bar-.017-.66*abs(h-.5)*.091);
      float ins=abs(abs(bar-.026)-.013);
      float lines=exp(-groove*610.)+.36*exp(-ins*420.);
      float blaze=.38+.62*pow(.5+.5*cos(dF*44.-timeV*19.+sideF),3.);
      float border=smoothstep(.181,.213,dF)*(1.-smoothstep(.603,.693,dF));
      totalEmissiveRadiance+=(lightF*lines*blaze*1.84+warmF*lines*.68)*border*etchV;
    }
    #if ${mode} == 1
     float panelF=clamp(1.-(abs(uF.y)-.032)*18.,.48,1.);
     float beatF=.9+.13*sin(48.*dF-10.*timeV+uF.y*80.);
     vec3 ampF=warmF*(1.7+.84*streamF)+lightF*(.68*peakF+glintF*3.85);
     totalEmissiveRadiance+=ampF*maskF*level*panelF*beatF+lightF*(leadF*4.1+boost*1.4);
    #elif ${mode} == 2
     float polishF=.23+.77*(1.-smoothstep(.001,.011,abs(uF.z)));
     vec3 ampF=warmF*(.34+.65*streamF)+lightF*(.32*peakF+.7*glintF);
     totalEmissiveRadiance+=ampF*maskF*level*polishF+warmF*(.64*leadF+.35*boost);
    #elif ${mode} == 3
     float pivotF=1.-smoothstep(.025,.034,dF);
     totalEmissiveRadiance+=warmF*(level*(.15+.54*peakF+.46*pivotF)+leadF*.78+boost*.3)*maskF;
    #else
     float fill=am*maskF*smoothstep(.111,.21,dF);
     totalEmissiveRadiance+=warmF*level*fill*(.052+.092*streamF+.14*peakF);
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
  filament(ps,.00156,.46*lvl,.01,0,t*18);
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
function conduit(m){
 const {t,f,p,q,at,gem,palm,hit,E}=m;
 let ignite=s(27,43,f)*s(96,88,f),feed=s(41.8,47,f)*s(96,89,f),contact=s(52,54,f)*s(97,88,f);
 let flash=g(f-54,1.23),fill=s(70,84,f),surge=g(f-70,1.31);
 const forward=cam.getWorldDirection(vec()).negate();
 let center=palm.clone().lerp(hit,s(42,54,f)),axis=hit.clone().sub(palm).normalize(),u=vec().crossVectors(axis,forward).normalize(),v=vec().crossVectors(u,axis).normalize();
 flare(palm,.03,.024,ignite*.89,5);flare(palm,.078,.067,.112*ignite,6);
 if(f>=40&&f<96){
  for(let i=0;i<6;i++){
   let k=i*TAU/5,life=t*(3.26+i*.23)+i*3.13,a=fract(life),offset=i===0?0:.46+.57*rn(i*274);
   let strength=feed*(i===0?.76:.18+.26*sin(i*28+t*13)**2);
   let ps=path(i*17+Math.floor(life),37,i===0?.003:.005,t*11,d=>{
    let angle=k+d*5.19-t*6.35,L=(.0045+.008*sin(d*PI))*(1+.22*sin(24*d+17*t))*offset;
    return palm.clone().lerp(center,d).addScaledVector(u,L*cos(angle)).addScaledVector(v,L*sin(angle));
   });
   filament(ps,i===0?.00225:.00077,strength,.05,-1,i+t*22);
   if(i>0)flare(ps[Math.floor(36*a)],.006,.004,strength,5);
  }
  flare(center,.015,.013,feed*.45,5);
 }
 const socket=hit.clone().addScaledVector(forward,.003);
 flare(socket,.044,.026,.54*contact+flash,5);
 flare(socket,.129,.094,contact*.184+.44*flash,6);
 flare(socket,.185,.0056,flash*1.17,6);
 let slide=.30*(1-s(54,70,f)),ax=U.axe.value;
 if(f>53&&f<88){
   const head=s(53,56,f)*s(73,68,f);
   for(let j of [-1,1]){
    let strip=path(j*78,76,.004,t*11,x=>at(mix(.301,slide,x),.016+.005*sin(x*7+t*17),j*.031));
    filament(strip,.002,head*.67,0,-1,t*32);
    flare(strip[strip.length-1],.057,.031,head*.96,5);
   }
   flare(at(slide,.018,.044),.155,.048,head*.36,6,ax);
 }
 if(f>51&&f<96){
   for(let j=0;j<72;j++){
    let a=fract(t*1.84+rn(j*41)),ang=rn(j+78)*TAU;
    let vel=vec(cos(ang),sin(ang),sin(27*j)).normalize().multiplyScalar(.031+rn(j*18)*.116);
    let here=hit.clone().addScaledVector(vel,a);here.y-=a*a*.051;
    let dir=vel.clone();dir.y-=.102*a;
    let r=(.66+rn(j*212))*(1-a);
    flare(here,.0046*r,.00071*r,contact*r*(.43+1.2*flash),j%6===0?11:6,dir);
   }
 }
 if(f>=65){
  const lead=.718*fill,progress=s(67,72,f)*s(89,83,f);
  let core=at(0,0,.049);flare(core,.12,.116,surge+.32*progress,5);
  flare(core,.32,.009,surge*1.6,6);
  for(let side of [-1,1]){
    const end=at(side*lead,0,.043);
    flare(end,.112,.088,progress*1.1,5);
    flare(end,.198,.129,progress*.25,6);
    for(let j=0;j<3&&progress>.005;j++){
      const curve=path(side*131+j*41,67,.019,t*18,u=>{
        let l=mix(Math.max(0,lead-.38),lead,u),w=Math.min(1,l*6)*sin(PI*u);
        return at(l*side,w*(j-1)*.093,.05+w*.033*cos(u*6+j*87));
      });
      filament(curve,j===1?.00262:.00163,progress*.62,0,-1,t*8);
    }
    if(f>77&&f<95){
      let w=g(f-84,2.25),a=at(.713*side);
      flare(a,.144,.089,w*1.15,5);flare(a,.311,.009,w*1.1,6);
    }
  }
 }
 if(f>=78){
    sparkBlade({...m,t:8+(f-78)/14,k:.64,E:.46+.33*g(f-84,4)});
 }else if(f<18||f>58){
    sparkBlade({...m,t:(t*.78)%4,k:.66,E:.139});
 }
}
function lastingGold(m,strength){
 const {t,E}=m;
 if(strength<.005)return;
 for(let j of [-1,1]){
   for(let band of [0,1]){
    let ph=t*3.84+j*.45+band*5.353, frac=fract(ph),b=Math.floor(ph)*137.92+j*107+57*band;
    let rate=band?.29:.59,h=s(.0,.18,frac)*s(1,.54,frac);
    let start=.204+.234*rn(b+32),end=Math.min(.695,start+.146+.197*rn(b+121));
    let arr=path(b,56,.017+.019*rn(b+4),16*t,z=>{
      let d=mix(start,end,z),r=(.038+.043*sin(z*PI))*(1-s(.57,.711,d));
      return m.at(j*d,r*j*(band?-1:1),.033+.041*sin(PI*z));
    },s(-.097,.22,frac));
    filament(arr,.00168+rate*.00044,rate*h*strength,.22,2,.7,1);
    flare(arr[arr.length-1],.039,.017,.65*h*strength,10);
    let a=arr[21],q=a.clone().add(vec(.065*j,.047*j*(band?-1:1),.03));
    filament(path(b,13,.016,t*13,z=>a.clone().lerp(q,z)),.00101,rate*h*strength*.71,.91,2,t,1);
   }
 }
}


// Indexed camera-facing filaments, with a separate hot core and ion sheath.
const rad=x=>x*PI/180;
function strip(cap,frag,order=10){
 let a=new Float32Array(cap*3),b=new Float32Array(cap*4),idx=new Uint32Array(cap*3);
 const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage),uv=new T.BufferAttribute(b,4).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('params',uv);
 for(let i=0,k=0;i<cap-2;i+=2,k+=6){
   idx[k]=i;idx[k+1]=idx[k+4]=i+1;idx[k+2]=idx[k+3]=i+2;idx[k+5]=i+3;
 }
 geo.setIndex(new T.BufferAttribute(idx,1));
 const mat=new T.ShaderMaterial({vertexShader:flowCode+'uniform vec3 pole,axe;attribute vec4 params;varying vec4 par;varying float ion;void main(){par=params;ion=purpleAt(dot(position-pole,axe));gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float spaceMix;varying float ion;varying vec4 par;'+frag,uniforms:U,transparent:true,side:T.DoubleSide,depthTest:true,depthWrite:false,blending:T.AdditiveBlending});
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
  geo.setDrawRange(0,Math.max(n-2,0)*3);titanUpload(pos,n);titanUpload(uv,n);mesh.visible=n>2;
 }};
}
const wires=strip(240000,`
void main(){
 float l=par.x*par.x, a=par.z;
 vec3 core=vec3(17.,14.,9.)*exp(-l*110.);
 vec3 aura=vec3(3.4,1.65,.36)*exp(-l*23.)+vec3(.64,.236,.038)*exp(-l*4.4);
 vec3 c=(core+aura)*a;
 float chroma=par.w<-.5?1.:ion;
 if(par.w>.5){c*=vec3(1.,.63,.21);chroma*=par.w>1.5?0.:.85;}
 vec3 flashV=vec3(13.,7.65,27.)*exp(-l*143.);
 vec3 auraV=vec3(2.09,.063,9.)*exp(-l*29.)+vec3(.302,.004,1.61)*exp(-l*4.2);
 vec3 ice=vec3(6.,18.,29.)*exp(-l*131.)+vec3(.015,2.23,8.65)*exp(-l*26.)+vec3(.002,.34,1.73)*exp(-l*4.55);
 c=mix(c,a*mix(flashV+auraV,ice,par.w<-1.5?1.:par.w<-.5?0.:spaceMix),chroma);
 gl_FragColor=vec4(c,1.);
}`,15);
const flares=strip(42000,`
void main(){
 vec2 q=par.xy;float rr=dot(q,q);float k=mod(par.w,5.);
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
 vec3 violetV=v.r*vec3(.325,.006,1.61)+pow(v.g,vec3(1.45).r)*vec3(.195,.205,.45);
 if(k>2.1&&k<2.5)violetV=v;
 if(k>3.5)violetV=v.r*vec3(.65,.26,1.36);
 vec3 blueV=v.r*vec3(.003,.342,1.56)+pow(v.g,1.42)*vec3(.096,.32,.41);
 v=par.w>14.5?blueV:par.w>9.5?v:par.w>4.5?violetV:mix(v,mix(violetV,blueV,spaceMix),ion);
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
 const tx=arr.length-1,stride=tx>14?1+cam.userData.fxTier:1;
 for(let i=0;;i=Math.min(tx,i+stride)){
  const v=i/tx,A=arr[i];
  n1.subVectors(arr[Math.min(tx,i+1)],arr[Math.max(0,i-1)]);
  orr.subVectors(cam.position,A).cross(n1).normalize();
  const gain=(1-taper*v**1.44)*(1-.28*fadeIn*(1-v))*(.92+.08*sin(26*v+ripple)+.05*sin(83*v+ripple));
  let w=width*3.9*(.49+.51*gain);
  w=Math.max(.00044,w);
  let k=en*gain*Math.min(1,width*3.9/w);
  if(fadeIn>0)k*=s(0,.09,v)*s(1,.89,v);
  wires.pair(pl.copy(A).addScaledVector(orr,w),pr.copy(A).addScaledVector(orr,-w),1,-1,v,k,amber);
  if(i===tx)break;
 }
 wires.close();
}
const path=titanArcPath(cam);
function fork(p,end,j,w,en,time,detail=0){
 const len=p.distanceTo(end),tm=time*18;
 if(en<.012||len<.005||cam.userData.fxTier>=2)return;
 if(cam.userData.fxTier)detail=0;
 const pts=path(j,detail?30:19,len*.138,tm,v=>p.clone().lerp(end,v));
 filament(pts,w,en,.99,rn(j*117)<.23?2:0,j,.05);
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
 filament(pts,w*(1+.366*U.purple.value),en,.18,0,j,fade);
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
function metal(m,sign,d,y=0,z=.024){return m.at(sign*d,y,z)}
function sparkBlade(m){
 const {t,k,E}=m, idle=t<4, loading=t>=4&&t<8;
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
    strength*= (idle?1:[.42,.31,.34,.27][j])*f*(.77+.35*rn(h))*(idle?(.64+.36*sin(side*2+t*6)):.83+.17*sin(h+age*13));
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
    let w=(.0015+.00131*action)*scale*(.83+.24*rn(h+56));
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

'use strict';
function basis(axis){
 const u=vec().crossVectors(axis,abs(axis.y)>.91?X:Y).normalize(),v=vec().crossVectors(axis,u).normalize();return [u,v];
}
function curve(n,fn){return Array.from({length:n+1},(_,i)=>fn(i/n))}
const ringPoint=(p,uv,r,a)=>p.clone().addScaledVector(uv[0],r*cos(a)).addScaledVector(uv[1],r*sin(a));
function orbit(p,axis,r,en,t,mode,detail=1){
 if(en<.004||r<.002)return;
 const uv=basis(axis),spin=t*(mode===-2?-2.76:3.05);
 const turn=(u,scale,off=0)=>ringPoint(p,uv,r*scale,TAU*u+spin+off);
 const kind=mode===-2?15:5;
 filament(curve(98,x=>turn(x,1)),.0092*r,en*.41,0,mode,t);
 for(let j=0;j<3;j++){
  let u=j/3+spin*.031;
  let v=curve(33,x=>turn(u+.277*x,1.051+.021*sin(x*7+t*5+j)));
  filament(v,.021*r,en*(j===2?.43:.68),.78,mode,j+t,.3);
  flare(v[6],r*.189,r*.105,en*.51,kind);
 }
 if(!detail)return;
 for(let j=0;j<16;j++){
  const off=j/16-spin*.213,x=j%4===0;
  filament(curve(7,u=>turn(off+u*(x?.015:.046),1.124)),r*.014,en*.33,0,mode,j);
  if(x)filament([turn(off,1.062),turn(off,1.176)],r*.022,en*.62,.3,mode);
 }
 for(let j=0;j<3;j++){
  let phase=j*2.09-t*4;
  const ps=path(75+j,54,.033*r,t*6,x=>turn(x*.49,.93+.05*sin(x*4+phase),phase));
  filament(ps,r*.0086,en*.44,.82,mode,t,.44);
 }
}
function starburst(p,k,en,t,r,kind,count=38){
 if(en<=.005||k<0||k>=1)return;
 for(let j=0;j<count;j++){
   let h=rn(734+j*18)*TAU,w=2*rn(j*51)-1,u=Math.sqrt(1-w*w);
   let dir=vec(cos(h)*u,sin(h)*u,w),distance=r*(.1+rn(j*99)*.97);
   let a=k*(.69+.62*rn(j*61));if(a>1)continue;
   let point=p.clone().addScaledVector(dir,distance*(.03+1.67*a-.7*a*a));
   point.y-=r*.21*a*a;dir.y-=.42*a;
   let size=r*(.011+.041*rn(j+31))*(1-a*.57);
   flare(point,size,size*(.16+.41*rn(j)),en*(1-a)**1.3,kind+1,dir);
 }
}
function gemFx(m){
 const {i,j,t,f,gem,blue,P,B,n,axis,wrist,fingers,palm}=m;
 const closeToBlade=i===4||i===5, quiet=closeToBlade?.58:1;
 const gaze=cam.getWorldDirection(vec()).negate();
 for(let h of [0,1]){
   let on=h?B:P,v=h?m.b:m.p,kind=h?15:5,mode=h?-2:-1;
   if(v<.001)continue;
   const stone=h?blue:gem;
   const marker=stone.clone().addScaledVector(gaze,.0033);
   flare(marker,.021,.021,v*.54,kind);flare(marker,.065,.051,v*.148,kind+1);
   flare(marker,.081,.0018,(.153+.23*on)*v,kind+1);
   const lamp=lamps[h];lamp.color.set(h?0x197aff:0x9c32ff);lamp.position.copy(stone).addScaledVector(n,.025);lamp.intensity=.0016*v+.0039*on+.0025*on*m.shock;
   if(i===0)starburst(stone,(f-(h?246:204))/33,1,t,.145,kind);
   if(on<.003&&i!==8)continue;
   let a=on*quiet;
   for(let k=0;k<31;k++){
     let life=fract(t*(.59+.73*rn(k))+rn(k+19));
     let z=rn(k*21+h)*TAU+life*1.6;
     let delta=vec(cos(z),sin(z+29*k),sin(z)).normalize();
     let dis=.011+(.081+.036*rn(k+72))*(1-life)**1.7;
     let q=marker.clone().addScaledVector(delta,dis);
     flare(q,.0016+.0036*(1-life),.00049+rn(k+81)*.00081,s(0,.17,life)*s(1,.9,life)*a*.96,kind+1,delta);
   }
   let cr=i===8?.56*s(74,0,j):a;
   let d=closeToBlade?.8:1;
   for(let k=0;k<(h?2:4);k++){
     const time=t*(4.23+k*.66)+k*.23;
     let seed=Math.floor(time)+k*8131,age=fract(time);
     let active=s(0,.136,age)*s(1,.54,age);
     let finger=fingers[(k+(h?2:0))%5][k%2?1:2];
     let end=finger.clone().addScaledVector(n,.018);
     let line=path(seed,39,h?.0038:.0097,t*23,u=>stone.clone().lerp(end,u).addScaledVector(n,(.017+.022*rn(seed))*sin(u*PI)),s(0,.21,age));
     filament(line,(h?.00067:.00108)*d,cr*active*(h?.54:.84),.37,mode,t);
     if(k%2===0){
       let a=line[17],dest=a.clone().add(vec(rn(seed)-.5,rn(seed+24)-.5,rn(seed+62)-.5).setLength(.041));
       filament(path(seed,18,.0056,t*16,u=>a.clone().lerp(dest,u)),.0006*d,active*.32*cr,.93,mode,t);
     }
     flare(line.at(-1),.018,.013,cr*active*.65,kind);
   }
   if(cr>.013){
     const hub=wrist.clone().addScaledVector(axis,h?-.07:-.019);
     let r=(h?.097:.084)*(.82+.18*on);
     const drift=axis.clone().addScaledVector(n,.055*sin(t*4)).normalize();
     orbit(hub,drift,r,cr*.75,t,mode,0);
     if(P*B<.3)orbit(wrist.clone().addScaledVector(axis,h?-.028:-.069),drift,r*(h?.855:1.142),.48*cr,t*.68,mode,0);
     if(i===8)starburst(hub,j/90,.74,t,.214,kind,22);
   }
 }
 if(i===2&&j>=158){
   starburst(gem,(j-215)/46,1.6,t,.261,5,72);
   const c=m.back.clone().addScaledVector(n,.025);
   for(let k=0;k<5;k++){
     let dt=t*(2.64+.53*k)+k*.72,h=Math.floor(dt)+574*k,life=fract(dt);
     let dir=vec(rn(h+2)-.5,rn(h+71)-.5,rn(h+39)-.5).normalize();
     let end=c.clone().addScaledVector(dir,.071+.091*rn(h+13));
     let pts=path(h,42,.022,dt*6,u=>gem.clone().lerp(end,u).addScaledVector(axis,sin(u*PI)*.034),s(0,.26,life));
     let en=(.72+.39*m.shock)*s(0,.12,life)*s(1,.41,life)*s(158,216,j);
     filament(pts,.0017,en,.88,-1,t);
     let branch=pts[21].clone().addScaledVector(n,.041).addScaledVector(dir,.017);
     filament(path(h,22,.0065,t*9,u=>pts[21].clone().lerp(branch,u)),.00085,en*.66,.99,-1);
   }
 }
 if(i===3&&j>66){
   let k=s(66,153,j)*s(257,219,j);
   let axis=vec(.42,.44,.74).normalize(),point=palm.clone().addScaledVector(axis,.078+k*.087);
   spaceGate(point,axis,(.044+.081*k+.015*m.shock),k,t);
   tether(palm,point,t,k,-2,.022);lampAt(2,point,0x198aff,.043*k);
 }
}
function lampAt(i,p,color,power){let l=lamps[i];l.position.copy(p);l.color.set(color);l.intensity=power}
function tether(p,q,t,en,mode,w){
 const uv=basis(q.clone().sub(p).normalize());
 for(let i=0;i<3;i++){
  let line=curve(42,u=>ringPoint(p.clone().lerp(q,u),uv,w*(.29+sin(u*PI)),i*2.094+u*5.8-t*4.1));
  filament(line,w*.048,en*.69,.47,mode,t+i);
  flare(line[Math.floor(fract(t*2+i*.333)*42)],w*.42,w*.32,en,mode===-2?15:5);
 }
}


(function(){
'use strict';
// P2–01. All animation is analytic in seconds or driven by authored GLB samples.
// The clip evaluator, TitanInfusionFX and TitanGemFX are bound outside this group.
window.createSiegeFX=function(T,scene,model,timing,{viewer=false}={}){
 const pi=Math.PI,tau=pi*2,V=(...v)=>new T.Vector3(...v);
 let r=1733991;
 const random=()=>((r=Math.imul(r,1664525)+1013904223>>>0)/4294967296);
 const clamp=x=>Math.max(0,Math.min(1,x)),S=(f,a,b)=>{const x=clamp((f-a)/(b-a));return x*x*(3-2*x)};
 const group=(p,name)=>{const o=new T.Group();o.name=name;p.add(o);return o};
 const mesh=(p,g,m,order=0)=>{const o=new T.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;p.add(o);return o};
 const unit=new T.BoxGeometry(),quad=new T.PlaneGeometry(),yAxis=V(0,1,0),zAxis=V(0,0,1);
 const cube=(p,m,x,y,z,a,b,c)=>{const o=mesh(p,unit,m);o.scale.set(a,b,c);o.position.set(x,y,z);return o};
 const physical=(color,roughness=.85,metalness=.14,opts={})=>new T.MeshStandardMaterial({color,roughness,metalness,...opts});
 const direct=(color,opacity=1,opts={})=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,side:2,toneMapped:false,blending:viewer?1:2,opacity,...opts});
 const root=group(scene,'P2–01 · siege cues'),wall=group(root,'Breakable concrete'),burst=group(root,'Concrete spall'),effects=group(root,'Warnings');
 const branches=timing.branches;
 const byName=Object.fromEntries(Object.entries(branches).map(([k,v])=>[v.name,k]));
 const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d')};
 const tex=(g,color=false)=>{const o=new T.CanvasTexture(g.canvas);if(color)o.colorSpace='srgb';o.anisotropy=4;return o};
 const spot=canvas(256,256),gradient=spot.createRadialGradient(128,128,0,128,128,128);
 for(const [t,a]of [[0,1],[.07,.8],[.21,.41],[.42,.17],[.71,.04],[1,0]])gradient.addColorStop(t,'rgba(255,255,255,'+a+')');
 spot.fillStyle=gradient;spot.fillRect(0,0,256,256);
 const glow=tex(spot);
 function flare(p,color){
   const mat=direct(color,1,{map:glow});
   mat.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
    'vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.); mvPosition.xy+=position.xy*length(modelMatrix[0].xyz); mvPosition.z+=0.002; gl_Position=projectionMatrix*mvPosition;')};
   const m=mesh(p,quad,mat,15);
   return (point,r,level)=>{m.visible=level>.001;if(!m.visible)return;m.position.copy(point);m.scale.setScalar(r);m.material.opacity=level};
 }
 // Wall façade. A volume of chipped concrete replaces the intact panel at first contact.
 // Shape coordinates are relative to the measured approach plane, with a recessed rear panel.
 const W=branches.Wall,zone=W.wall;
 const h=2.62,w=4.1;
 const [cx,cy]=zone.point,plane=zone.z;
 wall.position.set(0,0,plane);
 // 泰坦空场没有建筑。只有实际撞墙的分支才生成混凝土贴图及碎块。
 const wallLight=new T.PointLight(0xb455ff,0,1.75,1.5);
 let collide;
 function buildWall(){
 const face=canvas(2048,1308);
 face.fillStyle='#7f8894';face.fillRect(0,0,2048,1308);
 for(let i=0;i<17500;i++){
   face.fillStyle=random()<.55?'#35425508':'#f4f3ec09';
   const x=random()*2048,y=random()*1308;
   face.fillRect(x,y,.9+random()*19,3+random()*random()*118);
 }
 const pic=face.getImageData(0,0,2048,1308),pix=pic.data;
 for(let i=0;i<pix.length;i+=4){
   const t=13*(random()+random()-1)+(random()<.014?-32:0);
   pix[i]+=t;pix[i+1]+=t;pix[i+2]+=t;
 }
 face.putImageData(pic,0,0);
 for(let i=0;i<4;i++)for(let j=0;j<3;j++){
   let a=i*512,b=j*436;
   face.fillStyle=random()<.55?'#170f100a':'#f7f6ec0e';face.fillRect(a,b,512,436);
   face.fillStyle='#444e5a';face.fillRect(a,b,512,5);face.fillRect(a,b,5,436);
   face.fillStyle='#a4adba';face.fillRect(a,b+5,512,2);face.fillRect(a+5,b,2,436);
   for(let x of [62,451])for(let y of [53,383]){
     face.fillStyle='#adbac6';face.beginPath();face.arc(a+x,b+y+2,7,0,tau);face.fill();
     face.fillStyle='#364150';face.beginPath();face.arc(a+x,b+y,7,0,tau);face.fill();
     face.fillStyle='#657285';face.beginPath();face.arc(a+x,b+y+1,4,0,tau);face.fill();
   }
 }
 face.fillStyle='#2b37499e';face.fillRect(0,1176,2048,39);
 for(let i=0;i<35;i++){
   face.fillStyle='#dac083bf';face.beginPath();
   face.moveTo(i*60,1180);face.lineTo(i*60+25,1180);face.lineTo(i*60+9,1211);face.lineTo(i*60-16,1211);face.fill();
 }
 const fresh=canvas(2048,1308);fresh.drawImage(face.canvas,0,0);
 const intact=mesh(wall,quad,physical(0xffffff,.94,.05,{map:tex(fresh,true),side:2}));intact.position.y=h/2;
 intact.scale.set(w,h,1);intact.rotation.y=pi;
 const steel=physical(0x2b3443,.59,.6),ridge=physical(0x6f7b88,.38,.73),inset=physical(0x141722,.97,.05);
 const strips=new T.MeshBasicMaterial({color:0xffb867,toneMapped:false});
 for(const sign of [-1,1]){
   const x=(w/2+.047)*sign;
   cube(wall,steel,x,h/2,.23,.144,h,.54);
   cube(wall,ridge,x,h/2,-.047,.074,h,.013);
   for(let i=0;i<3;i++)cube(wall,strips,x,.20+i*.13,-.055,.03,.076,.003);
 }
 cube(wall,steel,0,h+.024,.237,w+.218,.075,.516);
 cube(wall,inset,0,h/2,.453,w,h,.096);
 cube(wall,steel,0,.041,.182,w,.082,.42);
 const broken=group(wall,'Exposed aggregate');
 const mouth=group(broken,'Blade seat'),widened=group(broken,'Extraction scar');
 function triangleBuilder(){
   const pts=[],colors=[],uv=[];
   const add=(a,b,c,color=1)=>{for(const p of [a,b,c]){pts.push(...p);colors.push(color,color,color);uv.push(.5-p[0]/w,p[1]/h)}};
   return {add,finish:(p,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
     g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
     g.computeVertexNormals();return mesh(p,g,m)}}
 }
 function aperture(parent,draw){
 const cx=zone.point[0]+(draw?.082:0),cy=zone.point[1]-(draw?.082:0);
 const aggregate=physical(0xb2a898,.995,.01,{side:2,vertexColors:true,flatShading:true});
 const outer=[],inner=[],back=[],corners=[];
 for(let i=0;i<35;i++)corners.push(tau*(i+.61*random())/35);
 for(const x of [-w/2,w/2])for(const y of [0,h])corners.push((tau+Math.atan2(y-cy,x-cx))%tau);
 corners.sort((a,b)=>a-b);
 const map=(x,y)=>[1024-x/w*2048,1308-y/h*1308];
 for(let i=0;i<corners.length;i++){
   const a=corners[i],x=Math.cos(a),y=Math.sin(a),u=.95+random()*.35;
   const radius=draw?1/Math.hypot((x-y)*.707/.315,(x+y)*.707/.213):.172;
   const ox=radius*x*u,oy=radius*y*u;
   const d=Math.min(x>0?(w/2-cx)/x:(-w/2-cx)/x,y>0?(h-cy)/y:-cy/y);
   const p=[cx+x*d,cy+y*d,0];
   outer.push(p);inner.push([cx+ox,cy+oy,0]);
   back.push([cx+ox*.89,cy+oy*.89,.044+random()*.052]);
   if(i%2===0&&(!draw||x-y>.58)){
     let A=cx+ox*.88,B=cy+oy*.88;
     face.beginPath();face.moveTo(...map(A,B));
     const n=2+Math.round(random()*6);
     for(let j=0;j<n;j++){
       const v=random()*.06+.026,s=random()*.069-.034;
       A+=v*x+s*y;B+=v*y-s*x;face.lineTo(...map(A,B));
     }
     face.strokeStyle='#131f2c86';face.lineWidth=1.6+random()*3.9;face.stroke();
   }
 }
 const top=triangleBuilder(),crust=triangleBuilder();
 for(let i=0;i<inner.length;i++){
   const j=(i+1)%inner.length;
   top.add(outer[j],outer[i],inner[i]);top.add(inner[i],inner[j],outer[j]);
   crust.add(inner[i],back[i],back[j],.22+.73*random());crust.add(back[j],inner[j],inner[i],.26+.61*random());
   const deep=k=>[back[k][0],back[k][1],.14];
   crust.add(deep(i),[cx,cy,.144],deep(j),.042+random()*.053);
   crust.add(back[i],deep(i),deep(j),.13);crust.add(deep(j),back[j],back[i],.19);
 }
 const cf=canvas(2048,1308);cf.drawImage(face.canvas,0,0);
 top.finish(parent,physical(0xffffff,.94,.05,{map:tex(cf,true),side:2}));crust.finish(parent,aggregate);
 }
 aperture(mouth,false);aperture(widened,true);
 // A seeded ballistic burst of fragments moves away from the cavity.
 const rocks=[],sparks=[],dust=[],stone=physical(0x939291,.98,.04,{flatShading:true,side:2}),violet=direct(0xdabeff),amber=direct(0xffca8a);
 function shard(){
   const a=triangleBuilder(),p=[[.49,.46,.32],[.26,-.39,.44],[-.33,-.27,.56],[-.48,.25,.25],[.23,.31,-.43],[.38,-.28,-.30],[-.39,-.59,-.40],[-.51,.51,-.28]];
   for(let k=0;k<4;k++){
     const j=(k+1)%4;
     a.add(p[k],p[j],p[k+4]);a.add(p[k+4],p[j],p[j+4]);
   }
   a.add(p[0],p[2],p[1]);a.add(p[0],p[3],p[2]);a.add(p[4],p[5],p[6]);a.add(p[4],p[6],p[7]);
   return a.finish(burst,stone);
 }
 for(let i=0;i<38;i++){
   const a=random()*tau,x=Math.cos(a),y=Math.sin(a),o=shard();
   const pull=i>=25,d=(.016+random()**3*.082)*(pull?.66:1);
   o.scale.set(d,d*(.45+random()*.79),d*(.38+random()*.58));
   const side=pull?1:(x>=0?1:-1),sx=side*(.09+.065*Math.abs(x))+(pull?.167:0);
   rocks.push({o,d,pull,p:V(cx+sx,cy+y*.127-(pull?.15:0),plane-.67*d),v:V(side*(.98+Math.abs(x)*1.74+random()*.59),y*1.54+.71+random(),-.21-random()*.41),spin:1+random()*24,delay:random()*.044});
 }
 for(let i=0;i<54;i++){
   const a=random()*tau,o=mesh(burst,unit,i%4===0?violet:amber,17);
   sparks.push({o,p:V(cx+.025*Math.cos(a),cy+.024*Math.sin(a),plane-.014),v:V(Math.cos(a)*(3.7+random()*2.1),Math.sin(a)*(3.3+random()*2.9),-random()*3.2-.78),delay:random()*.07,life:.029+random()*.21});
 }
 for(let i=0;i<14;i++){
   const angle=tau*random(),x=Math.cos(angle),y=Math.sin(angle);
   dust.push([flare(burst,0x9d9084),V(cx+x*.17,cy+y*.17,plane-.024),V(x*.64,y*.76+.024,-random()*.54-.19),.3+random()*.43])
 }
 const flash=flare(burst,0xffc887),pulse=flare(burst,0xda98ff);
 wallLight.position.set(cx,cy,plane-.19);burst.add(wallLight);
 return function collision(f){
   const elapsed=(f-zone.impact)/60;
   intact.visible=elapsed<0;broken.visible=burst.visible=elapsed>=0;
   if(elapsed<0)return;
   widened.visible=f>=zone.release+2;mouth.visible=!widened.visible;
   for(const b of rocks){
     const {o,d,p,v,spin}=b,t=elapsed-b.delay-(b.pull?(zone.release+2-zone.impact)/60:0);
     o.visible=t>=0;if(!o.visible)continue;
     const first=(v.y+Math.sqrt(v.y**2+19.62*Math.max(p.y-.57*d,0)))/9.81;
     const j=clamp((t-first)*8),dt=Math.min(t,first),dy=Math.min(Math.max(0,t-first),.12+.04*d);
     const travel=dt+.4*dy;
     o.position.copy(p).addScaledVector(v,travel);
     o.position.y=Math.max(.57*d,p.y+dt*v.y-4.905*dt*dt+.031*Math.sin(pi*j));
     o.rotation.set(spin*travel,spin*(travel*.76+.21),travel*(spin-12));
   }
   for(const s of sparks){
     const t=elapsed-s.delay,{p,v,o,life}=s;
     o.visible=t>=0&&t<life;
     if(!o.visible)continue;
     const k=1-t/life,w=.0038*(.4+.6*k);
     o.position.copy(p).addScaledVector(v,t);o.position.y-=4.905*t*t;
     o.visible=o.position.y>0;
     o.quaternion.setFromUnitVectors(zAxis,V(v.x,v.y-9.81*t,v.z).normalize());
     o.scale.set(w,w,.012+.08*k);
   }
   for(const [m,p,v,life]of dust){
     const t=clamp(elapsed/life);m(p.clone().addScaledVector(v,t),.37+.824*t,.17*(1-t)**1.6)
   }
   const u=Math.exp(-elapsed*15),e=S(f,zone.clear-12,zone.clear-4)*(1-S(f,zone.clear,zone.clear+12));
   const p=V(cx,cy,plane-.13);
   flash(p,.31+.67*u,.86*u);pulse(p,.87,.38*u+.16*e);
   wallLight.intensity=.046*u+.007*e;
 }
 }
 // Direction warning. The edge pair narrows to a fixed width and flashes on lock.
 const path=group(effects,'Locked route'),guide=group(path,'Ground strip'),sky=group(path,'Aerial rails');
 const lineMat=direct(0xd192ff),wickMat=direct(0xfbecff),haloMat=direct(0x8a3cd4),fillMat=direct(0x8528df);
 const plank=cube(guide,fillMat,0,0,0,1,.001,1);
 const shaft=[];
 for(const sign of [-1,1]){
   for(const p of [guide,sky]){
     const list=[];
     for(const mat of [haloMat,lineMat,wickMat])list.push(cube(p,mat,0,0,0,1,1,1));
     shaft.push({list,sign,p});
   }
 }
 const arrows=[];
 for(let i=0;i<12;i++)for(const sign of [-1,1]){
   const o=cube(guide,lineMat,0,0,0,.019,.002,.218);
   o.rotation.y=-.91*sign;
   arrows.push({o,i,sign})
 }
 function warning(d,f){
   const a=d.lock-21,k=S(f,a,d.lock),hot=Math.exp(-(((f-d.lock)/4)**2)),u=S(f,a,a+8)*(1-S(f,d.launch+3,d.impact+1));
   path.visible=u>.001;if(!path.visible)return;
   const length=d.wall?.z||d.target[2]+(d.air?.26:.98),e=.12+.88*S(f,a,d.lock-4);
   const init=V(0,d.air?.62:.0055,0),end=d.air?V(0,d.target[1],d.target[2]):V(0,.0055,length);
   const axis=end.clone().sub(init).normalize(),len=(d.air?end.distanceTo(init)+.52:length)*e;
   path.position.copy(init);path.quaternion.setFromUnitVectors(zAxis,axis);
   guide.visible=!d.air;sky.visible=d.air;
   const wide=d.air?.42:.466,pad=wide+.18*(1-k);
   plank.position.z=.5*len;plank.scale.set(2*pad,.001,len);
   for(const {list,sign,p} of shaft){
     if(!p.visible)continue;
     for(let j=0;j<3;j++){
       list[j].position.set(sign*pad,.0005*j,len*.5);
       const width=[.075,.023,.007][j]*(.79+.21*k+.41*hot);
       list[j].scale.set(width,d.air?width:.001,len);
     }
   }
   for(const {o,i,sign}of arrows){
     const z=.42+.58*i+.225*k;
     o.position.set(sign*.082,.002,z);
     o.visible=z+.08<len;
   }
   lineMat.opacity=u*(.35+.18*k+.11*hot);wickMat.opacity=u*(.21+.54*k+.25*hot);
   fillMat.opacity=u*(.074+.078*k+.14*hot);haloMat.opacity=u*(.12+.12*hot);
 }
 // The training target anticipates the lane and sidesteps only after lock.
 const reticle=group(effects,'Player proxy'),sun=direct(0xffce88),gold=direct(0xffe7c0);
 const rings=[];
 for(let j=0;j<3;j++){
   const o=mesh(reticle,new T.RingGeometry(.136,.142,48),j?sun:gold,14);
   if(j===1)o.rotation.y=pi*.5;if(j===2)o.rotation.x=pi*.5;rings.push(o);
 }
 const core=mesh(reticle,new T.SphereGeometry(.026,10,8),gold,15);
 const marker=mesh(effects,new T.RingGeometry(.153,.163,38),sun,13);marker.rotation.x=-pi/2;
 const pole=cube(effects,sun,0,0,0,.004,1,.004);
 const hit=flare(effects,0xffdd99),tiny=flare(effects,0xed9aff);
 const landing=group(effects,'Contact ripple');
 const ripple=mesh(landing,new T.RingGeometry(.91,1,64),direct(0xbba3a2),10);
 ripple.rotation.x=-pi/2;

 const hips=model.getObjectByName('Hips');
 const dustPower=direct(0xfbd99c);
 const grains=Array.from({length:28},(_,i)=>{
   const a=(i+.5)*2.4,rad=.31+random()*.61;
   return {o:mesh(landing,unit,dustPower,11),x:Math.cos(a)*rad,z:Math.sin(a)*rad,life:.57+random()*.42,u:.38+random()*.62};
 });
 function target(d,f,key){
   const miss=!key.endsWith('Hit'),air=d.air;
   const dodge=miss?S(f,d.lock+9,d.launch+11):0;
   const mark=V(...d.target),p=mark.clone();
   if(miss){
     p.x+=dodge*(air?.76:1.19);if(air)p.y+=.68*dodge;
   }
   const first=d.impact,v=miss?0:S(f,first-1,first+2)*(1-S(f,first+2,first+12));
   const dim=S(f,d.lock-26,d.lock-17)*(1-S(f,first+(miss?4:0),first+(miss?22:8)));
   reticle.visible=dim>.001;pole.visible=marker.visible=false;
   reticle.position.copy(p);marker.position.set(p.x,.003,p.z);
   pole.scale.y=p.y-.15;pole.position.set(p.x,pole.scale.y*.5,p.z);
   sun.opacity=.27*dim*(1-v*.65);gold.opacity=.59*dim*(1-v*.75);
   hit(mark,.82+.44*v,.96*v);tiny(mark,.67,v*.57);
   const brake=key==='GroundMiss'&&f>=210;
   const start=brake?214:d.land>0&&air?d.land:d.launch;
   const t=clamp((f-start)/26);
   landing.visible=t>0&&t<1;
   if(landing.visible){
     const point=hips.getWorldPosition(V());
     const z=d.hip?.[Math.floor(brake?Math.min(f,232):start)]?.[2]??point.z;
     landing.position.set(0,.0055,z-(air?.17:.36));
     const size=.29+.9*t*(2-t);ripple.scale.setScalar(size);ripple.material.opacity=(brake?.035:.21)*(1-t)**2;
     for(const {o,x,z,life,u} of grains){
       const q=clamp(t/life);o.visible=q<1;
       if(!o.visible)continue;
       const k=.24+q*(2-q);
       o.position.set(x*k*(brake?.42:1),Math.sin(pi*q)*u*(brake?.118:.24),z*k-(brake?.51*t:0));
       o.scale.set(.011,.007,.037*u);o.rotation.y=Math.atan2(x,z);
     }
     dustPower.opacity=(1-t)*.46;
   }
 }
 // All dynamic streaks share one set of instanced quads. Each draw rebuilds the
 // billboards from the active view matrix so mirror and main camera agree.
 const count=3880, lines=new T.InstancedBufferGeometry();
 const base=new T.PlaneGeometry(2,2);
 lines.index=base.index;lines.setAttribute('position',base.attributes.position);
 const channel=(name,n)=>{const v=new T.InstancedBufferAttribute(new Float32Array(count*n),n);
  v.setUsage(T.DynamicDrawUsage);lines.setAttribute(name,v);return v};
 const start=channel('p0',4),end=channel('p1',4),colour=channel('hdr',3);
 const lineMaterial=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
  attribute vec4 p0,p1;
  attribute vec3 hdr;
  varying vec3 tint;
  varying vec2 uvBeam;
  varying float level;
  void main(){
   vec4 a=modelViewMatrix*vec4(p0.xyz,1.),b=modelViewMatrix*vec4(p1.xyz,1.);
   float u=position.x*.5+.5, width=mix(p0.w,p1.w,u);
   vec2 v=b.xy*(-a.z)-a.xy*(-b.z);
   vec2 dir=normalize(v+vec2(.0000001));
   vec4 view=mix(a,b,u);
   view.xy+=(vec2(-dir.y,dir.x)*position.y+dir*position.x*.084)*width;
   gl_Position=projectionMatrix*view;
   uvBeam=position.xy;tint=hdr;level=mix(p0.y,p1.y,u);
  }`,
  fragmentShader:`
   varying vec3 tint;
   varying vec2 uvBeam;
   varying float level;
   void main(){
    if(level<-.002)discard;
    float x=uvBeam.y*uvBeam.y;
    float soft=exp(-x*25.)+.17*exp(-x*4.);
    gl_FragColor=vec4(tint*soft,1.);
   }`
 });
 const filaments=mesh(effects,lines,lineMaterial,18);
 let nLines=0;
 function line(p,q,width,c,weight=1,w2=width){
  if(weight<.0001||nLines>=count)return;
  start.setXYZW(nLines,p.x,p.y,p.z,width);end.setXYZW(nLines,q.x,q.y,q.z,w2);
  colour.setXYZ(nLines,c[0]*weight,c[1]*weight,c[2]*weight);nLines++;
 }
 const amethyst=[.64,.049,2.42],haze=[.39,.073,.92],ice=[1.42,.73,2.4],white=[2.3,1.52,2.7],warm=[1.82,.62,.19];
 const seed=i=>{let x=Math.sin(i*193.336+61.23)*46276;return x-Math.floor(x)};
 const bell=(u,w)=>Math.exp(-u*u/(w*w));
 const sample=(d,t)=>{const x=Math.max(0,Math.min(d.length-1,t));return V(...d[Math.floor(x)]).lerp(V(...d[Math.ceil(x)]),x%1)};
 const windowAt=(x,s,a,b,e)=>S(x,s,a)*(1-S(x,b,e));
 function circle(c,r,f,pow,angle,tilt,width,palette,spread=tau,segments=65){
  let last;
  for(let j=0;j<=segments;j++){
   const u=j/segments,t=angle+u*spread,s=Math.sin(t),b=Math.cos(t);
   const z=r*(1.+.018*Math.cos(t*8+f*.33)+.008*Math.sin(t*15-f*.12));
   const q=c.clone().add(V(z*b,z*s*Math.cos(tilt),z*s*Math.sin(tilt)));
   if(j)line(last,q,width,palette,pow*(spread===tau?1:Math.sin(pi*u)));
   last=q;
  }
 }
 function spray(p,t,count,k,width,power=1,wall=false){
  if(t<0||t>42||power<.001)return;
  for(let i=0;i<count;i++){
   const u=(t-seed(4*i+5)*4)/(8+seed(21*i+5)*19);
   if(u<=0||u>=1)continue;
   const a=tau*seed(6*i+39),c=Math.cos(a),s=Math.sin(a);
   const r=(.21+.95*seed(i+11))*k,spread=wall?-.07-.75*seed(i+61):2*seed(i+22)-1;
   const dest=x=>p.clone().add(V(c*r*x,r*(s*x+.22*x-.39*x*x),spread*r*x));
   const v=1-Math.pow(1-u,1.8);
   const q=dest(v),b=dest(Math.max(0,v-(.028+.11*seed(i+28))*(1-u)));
   line(b,q,width*(.4+.64*seed(27*i+11)),i%8===1?warm:i%3?amethyst:white,(1-u)*power,width*.19);
  }
 }
 // The shell follows the pelvis velocity, not the sword. Ripples fade before
 // intercept so the sword and the point of contact stay readable.
 const windMat=new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:{value:0},power:{value:0}},
  vertexShader:`
  varying vec2 q;varying float ht;
  uniform float time;
  void main(){
   q=uv;float a=6.2831853*uv.x,t=uv.y;
   float r=.285+.803*pow(t,.73);
   r+=.028*t*sin(a*5.+t*4.-time*7.)+.019*t*cos(a*11.-t*2.+time*9.);
   vec3 xyz=vec3(r*cos(a),r*sin(a),.39-2.12*t);
   vec4 wp=modelMatrix*vec4(xyz,1.);
   ht=wp.y;gl_Position=projectionMatrix*viewMatrix*wp;
  }`,
  fragmentShader:`
   varying vec2 q;varying float ht;
   uniform float time,power;
   float g(float x){return exp(-x*x);}
   void main(){
    if(ht<.0)discard;
    float a=q.x*6.2831853,x=q.y;
    float bare=smoothstep(.01,.14,x)*(1.-smoothstep(.37,.98,x));
    float ripple=sin(a*7.+4.*x+time*12.);
    float band=fract(x*2.8-time*4.7+.015*ripple);
    float ridge=g((band-.41)*34.)+.23*g((band-.41)*9.);
    float speed=pow(.5+.5*sin(29.*a+x*2.+sin(17.*a-time*1.95)),9.);
    float strips=pow(.5+.5*sin(77.*a+x+sin(13.*a-time*1.92)),14.);
    float w=.52+.48*cos(4.*a-time*4.+sin(9.*a+time*4.));
    vec3 flow=vec3(.46,.113,1.27)*(.014+.19*speed+.21*strips)+vec3(.71,.37,.99)*ridge*.52;
    gl_FragColor=vec4(flow*bare*power*w*smoothstep(.01,.12,ht),1.);
   }`
 });
 const wind=mesh(effects,new T.PlaneGeometry(1,1,112,32),windMat,13);
 function dash(d,f,key){
  const t=f-d.launch,air=d.air;
  const finish=d.impact+(key==='GroundMiss'?5:0);
  const power=windowAt(f,d.launch,d.launch+9,finish-6,finish+3);
  wind.visible=power>.003;
  if(wind.visible){
   const p=sample(d.hip,f);p.y+=.235;
   const dir=sample(d.hip,f+1).sub(sample(d.hip,f-3));
   dir.x=0;if(!air)dir.y=0;dir.z=Math.max(.05,dir.z);
   wind.position.copy(p);wind.quaternion.setFromUnitVectors(zAxis,dir.normalize());
   windMat.uniforms.time.value=f/60;windMat.uniforms.power.value=power;
   // Curved leading lines converge near the shoulder plane.
   for(let k=0;k<56;k++){
    const a=2.39996*k+1.34;
    const phase=(seed(k+26)+t*(.038+.033*seed(k+49)))%1;
    const u0=.03+phase*.76,len=(.21+.48*seed(k+65))*Math.sin(pi*phase);
    const mag=.8+.44*seed(k+10),fade=Math.sin(pi*phase)*power;
    let last;
    for(let j=0;j<=5;j++){
     const s=j/5,u=u0+s*len,r=(.29+.66*Math.pow(u,.67))*mag;
     const ang=a+.094*u;
     const q=V(Math.cos(ang)*r,Math.sin(ang)*r,.33-2.15*u).applyQuaternion(wind.quaternion).add(p);
     if(j)line(last,q,(.004+.017*seed(k+44))*(1.2-.8*s),k%5?amethyst:ice,(1.-s*.97)*fade*(k%4?.56:.95));
     last=q;
    }
   }
  }
  if(t>=0&&t<20){
   const c=sample(d.hip,d.launch);c.y+=.185;
   circle(c,.24+.9*(1-(1-t/20)**2),f,(1-t/20)**2*.55,0,air?-.3:0,.062,ice);
   circle(c,.19+.85*(1-(1-t/20)**2),f,(1-t/20)**2*.89,0,air?-.3:0,.019,amethyst);
  }
  if(air&&key==='AirMiss'&&f>205&&f<251){
   // Follow the actual tumbling centre, retaining a fine non-damaging wake.
   const mag=windowAt(f,205,211,237,251);
   for(let k=0;k<12;k++){
    let prev;const side=k%2?1:-1;
    for(let j=0;j<28;j++){
     const u=j/27,g=f-u*(16+seed(k+8)*10),a=6.283*(g-204)/40+k*.147;
     const p=sample(d.hip,g);p.x+=side*(.28+.15*seed(k+6));
     p.y+=.54*Math.cos(a);p.z+=.54*Math.sin(a);
     if(j)line(prev,p,.014*(1-u*.8),k%3?haze:ice,mag*(1-u)*.37);
     prev=p;
    }
   }
  }
 }
 // Coarse stone chips and flecks share a ballistic clock. Stone movement is
 // sampled by launch position so it remains fixed in world space after emission.
 const chips=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),physical(0x736f7b,.92,.03,{flatShading:true}),340);
 chips.frustumCulled=false;chips.instanceMatrix.setUsage(T.DynamicDrawUsage);effects.add(chips);
 const tmp=new T.Object3D();let chipsN=0;
 function rock(p,size,t,i){
   if(size<.0003||chipsN===340)return;
   tmp.position.copy(p);tmp.scale.set(size,size*(.26+.63*seed(4*i+12)),size*.68);
   tmp.rotation.set(t*.31+i,.21*t+2*i,-.15*t+3*i);tmp.updateMatrix();
   chips.setMatrixAt(chipsN++,tmp.matrix);
 }
 const clouds=Array.from({length:57},(_,i)=>flare(effects,i%4?0xcbbbaf:0x9477b8));
 function debris(d,f,key){
  const miss=key==='GroundMiss';
  const contact=d.air?d.land:key==='Wall'?224:miss?214:d.land;
  for(let i=0;i<240;i++){
   const mode=i<45?0:i<155?1:2;
   if(mode===1&&d.air)continue;
   const b=seed(2*i+10),s=seed(i*14+96),a=tau*seed(i+44),sign=i%2?1:-1;
   const tag=mode===0?d.launch+5*b:mode===1?d.launch+4+(d.impact-d.launch-5)*b:contact+(miss?17:5)*b;
   const t=f-tag,life=15+26*s;
   if(t<0||t>=life)continue;
   const p=sample(d.hip,tag),time=t/60;
   p.x+=sign*(.085+.283*seed(i+68));p.z+=mode===0?-.30:mode===2?.14:-.19;
   const speed=(mode===2&&d.air?2.45:1.53)*(.3+seed(i+39));
   p.x+=sign*(.6+Math.cos(a)*.48)*speed*time;
   p.z+=(Math.sin(a)*speed-(mode===0?2.25:mode===1||miss?1.28:.16))*time;
   const lift=(.37+seed(5*i+83)*1.925)*(d.air&&mode===2?1.3:1);
   const size=(.003+.018*seed(17*i+9)**3)*(1.-S(t,life*.76,life))*(mode===2?1.2:1);
   p.y=.005+size+Math.max(0,lift*time-4.905*time*time);
   rock(p,size,t,i);
   if(i%3===0&&t<life*.57)line(p.clone().add(V(-.018*sign,-.009,.08)),p,.006,i%2?warm:ice,.73*(1.-t/life));
  }
  for(let i=0;i<clouds.length;i++){
   const bk=i<16?0:i<37?1:2,sign=i%2?-1:1;
   const emit=bk===0?d.launch+i*.49:bk===1?d.launch+9+(i-16)*1.68:contact+(i-37)*(miss?.92:.42);
   const t=(f-emit)/(22+seed(i+24)*17);
   if(t<0||t>=1||bk===1&&d.air){clouds[i](V(),0,0);continue}
   const p=sample(d.hip,emit),z=(bk===0?-.36:bk===1?-.17:.07);
   p.y=.023+t*(.08+.19*seed(i+22));p.x+=sign*(.1+(.4+.59*seed(i+58))*t);
   p.z+=z+t*(bk===2&&!miss?Math.sin(i*2.4)*.68:-.97);
   clouds[i](p,(.3+t*.73)*(.73+.56*seed(i+41)),(.10+.14*seed(9*i+21))*Math.sin(Math.PI*t)*(1-t));
  }
  const landingDt=f-contact;
  if(d.air&&landingDt>=0&&landingDt<18){
   const point=sample(d.hip,contact);point.y=.012;
   circle(point,.17+1.17*(1-(1-landingDt/18)**2),f,.46*(1-landingDt/18)**2,0,pi*.5,.043,[.81,.66,.56]);
  }
 }
 // Fractures radiate from the actual wall seat. A dark fixed branching scar is
 // progressively uncovered by the purple front, staying after the blade comes free.
 const scars=[];
 const scarPos=[],scarIdx=[];
 function vein(p,a,len,level,offset){
   for(let k=0;k<len;k++){
    const b=a+(random()-.5)*(level?.95:.79);
    const dist=(.027+.06*random())*(level?.67:1.);
    let q=p.clone().add(V(Math.cos(b)*dist,Math.sin(b)*dist,0));
    if(q.y<.006||q.y>h-.015||Math.abs(q.x)>w*.5-.02)break;
    const width=(.005+.013*(1-k/len))*(level?.56:1.);
    const delta=V(-Math.sin(b)*width*.48,Math.cos(b)*width*.48,0);
    let idx=scarPos.length/3;
    for(const e of [p,q])for(const sgn of [1,-1])scarPos.push(...e.clone().addScaledVector(delta,sgn).toArray());
    scarIdx.push(idx,idx+1,idx+2,idx+1,idx+2,idx+3);
    scars.push({p,q,width,delay:offset+k*(level?.28:.24),level});
    if(!level&&k>2&&random()<.17)vein(q,b+(random()<.5?1:-1)*(.33+.91*random()),Math.ceil(3+random()*8),1,offset+k*.24);
    p=q;
   }
 }
 for(let i=0;i<21;i++){
  const a=tau*(i+random()*.66)/21;
  vein(V(cx+.167*Math.cos(a),cy+.167*Math.sin(a),plane-.004),a,Math.ceil(6+17*random()),0,random()*2);
 }
 const scarG=new T.BufferGeometry();scarG.setAttribute('position',new T.Float32BufferAttribute(scarPos,3));scarG.setIndex(scarIdx);
 const scar=mesh(burst,scarG,new T.MeshBasicMaterial({side:T.DoubleSide,color:0x160e20,transparent:true,depthWrite:false}),9);
 const wallCentre=V(cx,cy,plane-.04);
 function damage(f){
   const dt=f-zone.impact;
   if(dt<0)return;
   scar.material.opacity=S(dt,1,7)*.89;
   const flash=(1-S(dt,3,22)),flare=.16*bell(f-268,7)+.34*bell(f-312,6);
   wallLight.intensity=.51*flash+.026*flare;
   for(const {p,q,width,delay,level} of scars){
    const t=dt-delay;if(t<0)continue;
    const k=S(t,0,.86)*(1.-S(t,2,14)+.21*(1-S(t,7,59))+flare);
    const end=t>=.86?q:p.clone().lerp(q,S(t,0,.86));
    line(p,end,width*3.85,amethyst,k*.77,width*2.78);
    line(p,end,width*1.27,level?amethyst:ice,k*1.7,width*.75);
   }
   if(dt<18){
    const dist=1.53*(1-(1-dt/18)**2);
    for(let i=0;i<8;i++){
      const a=i*2.39996;
      circle(wallCentre,dist*(.81+.037*i),f,.81*(1-dt/18),a,0,.025,i%2?amethyst:ice,1.03,18);
    }
   }
   spray(wallCentre,dt,141,1.84,.013,1.53,true);
   spray(wallCentre,f-zone.release-2,26,.54,.009,.64,true);
   for(let i=0;i<97;i++){
    const t=dt-3.1*seed(i+2);
    if(t<0||t>=66)continue;
    const a=2.39996*i,r=.184+.19*seed(i+29),rad=r+(.97+2.11*seed(i+54))*Math.min(t/60,.43);
    const k=.009+.038*seed(i+73)**2;
    const p=wallCentre.clone().add(V(rad*Math.cos(a),rad*Math.sin(a)+.026*t-4.905*(t/60)**2,-.02-(.22+1.12*seed(i+30))*Math.min(.6,t/60)));
    p.y=Math.max(k*.84,p.y);
    rock(p,k*(1-S(t,47,66)),t,i);
   }
 }
 function enhanced(d,f,key){
   nLines=0;chipsN=0;
   dash(d,f,key);debris(d,f,key);
   if(d.wall)damage(f);
   const delta=f-d.impact;
   if(key.endsWith('Hit')&&delta>=0&&delta<34){
    const c=V(...d.target);
    spray(c,delta,103,1.02,.012,1.18);
    const power=1-S(delta,1,17);
    for(let i=0;i<6;i++)circle(c,.086+.7*S(delta,0,18)*(.7+.43*seed(i+6)),f,power*.86,i*1.93,.04+i*.21,.023,i%2===0?ice:amethyst,1.89,29);
   }
   filaments.visible=!!nLines;lines.instanceCount=nLines;
   for(const attr of [start,end,colour])titanUpload(attr,nLines);
   chips.count=chipsN;chips.visible=!!chipsN;titanUpload(chips.instanceMatrix,chipsN);
 }
 function hide(){root.visible=wall.visible=burst.visible=false;wallLight.intensity=0}
 function update(tag,f){
   const key=byName[tag]||tag,d=branches[key];if(!d){hide();return}
   f=Math.max(0,Math.min(d.end,f));
   root.visible=true;wall.visible=key==='Wall';burst.visible=false;
   wallLight.intensity=0;
   if(wall.visible){collide??=buildWall();collide(f)}
   warning(d,f);target(d,f,key);enhanced(d,f,key);
 }
 hide();return {update,hide,root,wall,burst,reticle};
};
})();

// P2-02 | All times use the action's local 60 Hz clock, including slow motion.
(function(){
'use strict';
window.TitanRiftFX=function({THREE:T,scene,model,studio=false}){
 const pi=Math.PI, tau=2*pi, sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x)),S=(x,a,b)=>smooth((x-a)/(b-a));
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const group=p=>{const g=new T.Group();p.add(g);return g};
 const root=group(scene);root.name='Rift | local time';
 const add=(p,geo,mat)=>{const o=new T.Mesh(geo,mat);p.add(o);return o};
 const pure=(color,opacity=1,extra={})=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,...extra});
 const surf=(color,roughness=.42,metalness=.36)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const frag=`
 varying vec2 vUv;uniform float ticks, layer, power, flash, cue;
 float hash(vec2 p){vec3 d=fract(p.xyx*vec3(.133,.115,.0973));d+=dot(d,d.zyx+31.37);return fract((d.x+d.y)*d.z);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fb(vec2 p){return .54*noise(p)+.30*noise(p*2.15+17.9)+.16*noise(p*5.17-12.);}
 void main(){
 vec2 p=(vUv-.5)*2.6;
 float r=length(p),a=atan(p.y,p.x),t=ticks*.065;
 if(r>1.28)discard;
 vec2 u=p/max(r,.001);
 float twist=fb(u*4.+vec2(t,0.)+r*.24)-.5;
 float d=r-.936-twist*.053;
 float arc=fb(u*11.+vec2(t*1.5,-t*.4));
 float plasma=fb(vec2(a*7.+t*1.1+r*6.,d*45.-t*4.+twist*3.));
 float mainEdge=abs(d+(.5-arc)*.021);
 if(layer<.5){
    float fog=fb(vec2(a*3.-r*2.7+t*.6,r*5.+t+twist*1.5));
    float tunnel=pow(.5+.5*sin(37.*r+fog*5.+t*4.+a*2.),7.);
    float dash=pow(noise(vec2(172.*a,r*12.-t*7.)),13.);
    vec3 ink=vec3(.012,.040,.105)+vec3(.010,.079,.21)*fog;
    ink+=vec3(.018,.32,.86)*pow(r,2.4)*(.21+fog*.28+tunnel*.32)+vec3(.13,.63,1.)*dash;
    float alpha=(1.-smoothstep(.84,.96,r))*(.84-.25*flash)*power;
    gl_FragColor=vec4(ink*(.77+.34*power),alpha);return;
 }
 float pulse=pow(max(0.,1.-abs(d*7.5)),2.)*(.14+.97*plasma);
 float lace=exp(-abs(d+.052+.028*sin(a*6.-t*2.)+twist*.06)*160.)*arc;
 float line=exp(-mainEdge*135.);
 float halo=exp(-abs(d)*12.);
 float field=(line*2.3+halo*.65+lace*1.7+pulse*.85);
 float seam=exp(-abs(p.x*.73+p.y*.69-.035)*125.)*(1.-smoothstep(.71,.89,r));
 float dust=pow(noise(vec2(95.*a+t*5.,r*12.+t)),9.)*smoothstep(.4,.93,r)*(1.-smoothstep(.94,1.16,r));
 vec3 col=vec3(.012,.23,.86)*field+vec3(.33,.82,1.)*(line*1.6+lace*.9+pow(plasma,4.)*halo*2.+dust);
 col+=cue*(seam*vec3(.85,1.5,2.)+.23*vec3(.05,.35,1.)*exp(-abs(p.x*.73+p.y*.69-.035)*22.));
 col+=flash*vec3(.12,.45,1.)*(halo+line+smoothstep(.18,.78,r)*exp(-abs(d)*3.)*arc);
 gl_FragColor=vec4(power*(.11*col+cue*seam*vec3(.74,1.65,2.73)),1.);
 }`;
 function sheet(parent,layer){
   const uniforms=Object.fromEntries(Object.entries({ticks:0,layer,power:1,flash:0,cue:0}).map(([k,value])=>[k,{value}]));
   const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:frag,blending:layer?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,transparent:true,depthWrite:false});
   const mesh=add(parent,new T.PlaneGeometry(2.6,2.6),m);mesh.renderOrder=layer?21:12;
   return (f,z,x,y,strength,flash,cue=0)=>{
     mesh.visible=strength>.003;
     mesh.position.set(0,.754,z);mesh.scale.set(x,y,1);
     for(const [k,v] of Object.entries({ticks:f,power:strength,flash,cue}))uniforms[k].value=v;
   };
 }
 const near=sheet(root,1),rear=sheet(root,0),far=sheet(root,1),farCore=sheet(root,0);
 // A curved wall connects the two projected planes, so even a side camera can see the pocket.
 const wall=add(root,new T.CylinderGeometry(.928,.936,1,112,1,true),
  new T.ShaderMaterial({vertexShader,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{phase:{value:0},alpha:{value:0}},
    fragmentShader:`
    varying vec2 vUv; uniform float phase, alpha;
    float h(float n){return fract(sin(n*429.1)*17315.371);}
    void main(){
      float a=vUv.x*6.2831853,v=vUv.y;
      float flow=sin(8.*a+phase-3.*v)+.5*sin(11.*a-1.5*phase+v*5.);
      float z=v*11.+.37*flow-phase;
      float thread=pow(.5+.5*cos(z*2.1+a*2.),13.);
      float k=floor(vUv.x*460.);
      float stream=pow(h(k),9.)*pow(.5+.5*cos(15.*v-phase*7.+k),6.);
      float lit=.03*flow+.11*thread+.42*stream+.27*pow(v,5.);
      vec3 c=vec3(.016,.092,.238)+lit*vec3(.21,.62,1.);
      gl_FragColor=vec4(c,alpha*(gl_FrontFacing?.34:.88));
    }`}));
 wall.rotation.x=pi/2;wall.renderOrder=13;
 const blueLight=new T.PointLight(0x248eff,0,2.25,2),ice=new T.PointLight(0x54cfff,0,1.67,2);
 root.add(blueLight,ice);
 const floorShape=new T.PlaneGeometry(2,2);
 const spot=(parent,r,g,b)=>{
   const m=new T.ShaderMaterial({uniforms:{k:{value:1}},vertexShader,fragmentShader:'varying vec2 vUv;uniform float k;void main(){float r=length(2.*vUv-1.);float s=max(0.,1.-r);gl_FragColor=vec4(vec3('+[r,g,b].map(i=>i.toFixed(4)).join(',')+')*(s*s*k),1.);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
   let o=add(parent,floorShape,m);o.rotation.x=-pi/2;o.renderOrder=14;
   return (x,z,w,d,v)=>{o.position.set(x,.004,z);o.scale.set(w,d,1);m.uniforms.k.value=v;o.visible=v>.003}
 };
 const shine=spot(root,.015,.42,1),shineFar=spot(root,.015,.34,.98);
 const seed=i=>{let t=Math.sin(i*564.9+35.13)*2418.033;return t-Math.floor(t)};
 const shardGeo=new T.BoxGeometry(1,1,1), spark=group(root);
 const matA=pure(0x58cbff,.8,{blending:T.AdditiveBlending}),matB=pure(0x127dff,.55,{blending:T.AdditiveBlending});
 const streaks=Array.from({length:124},(_,i)=>{let o=add(spark,shardGeo,i%3?matA:matB);o.renderOrder=22;return o});
 function particles(f,z,rx,ry,level,flash){
   spark.visible=level>.015;if(!spark.visible)return;
   for(let i=0;i<streaks.length;i++){
     const o=streaks[i],v=seed(i+400),a=tau*seed(i)+f*(.017+.04*v),c=Math.cos(a),s=Math.sin(a);
     const age=(seed(i+5)+f*(.031+v*.04))%1,taper=Math.sin(pi*age),r=.924+(age-.34)*(.09+v*.15)+flash*v*.22;
     o.position.set(c*r*rx,.754+s*r*ry,z+(v-.5)*.19+age*flash*.46);
     const l=(.004+.034*seed(i+70))*taper*level;
     o.rotation.set(.25*v,flash*1.16,a+1.42+v*.18);
     o.scale.set(l*(1+flash*2.7),.0016+.002*taper,.0021);
   }
 }
 // Articulated training target. Feet are scheduled separately to make the sidestep legible.
 const bot=group(root),body=group(bot);
 const shadow=add(bot,floorShape,new T.ShaderMaterial({vertexShader,transparent:true,depthWrite:false,fragmentShader:
   'varying vec2 vUv;void main(){float k=length(vUv*2.-1.);gl_FragColor=vec4(.004,.009,.018,.66*(1.-smoothstep(.05,1.,k)));}'}));
 shadow.position.y=.003;shadow.rotation.x=-pi/2;shadow.scale.set(.32,.21,1);
 const alloy=surf(0xaeb7be,.34,.57),dark=surf(0x192333,.39,.52),amber=surf(0xc77627,.46,.65),lit=pure(0xffbe58);
 function box(parent,x,y,z,w,h,d,m){const a=add(parent,shardGeo,m);a.position.set(x,y,z);a.scale.set(w,h,d);return a}
 const globe=new T.SphereGeometry(1,18,14);
 function oval(parent,x,y,z,w,h,d,m){const a=add(parent,globe,m);a.position.set(x,y,z);a.scale.set(w,h,d);return a}
 const tube=(p,a,b,r,m,taper=1)=>{
   const o=add(p,new T.CylinderGeometry(r*taper,r,1,10),m);
   const set=(a,b)=>{let d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};set(a,b);return set;
 };
 const head=group(body);head.position.y=.337;
 oval(head,0,0,0,.066,.075,.065,alloy);oval(head,0,-.014,-.034,.059,.05,.044,dark);
 box(head,0,.004,-.075,.082,.009,.006,lit);
 box(head,0,-.009,.065,.062,.012,.003,lit);
 tube(body,V(0,.219,0),V(0,.298,0),.042,dark,.82);
 oval(body,0,.124,0,.085,.115,.064,dark);
 tube(body,V(0,.12,0),V(0,.238,0),.078,alloy,1.43);
 oval(body,0,.22,0,.125,.065,.088,alloy);
 oval(body,0,.03,.003,.091,.053,.064,dark);
 box(body,0,.218,.085,.074,.027,.008,amber);
 box(body,0,.218,.091,.039,.007,.003,lit);
 const legs=[],hands=[];
 for(let s of [-1,1]){
   let shoulder=group(body);shoulder.position.set(.125*s,.214,0);
   oval(shoulder,0,0,0,.048,.047,.047,amber);
   const elbow=V(.027*s,-.122,-.053),w=V(-.011*s,-.096,-.184);
   tube(shoulder,V(),elbow,.035,dark,.9);oval(shoulder,...elbow.toArray(),.031,.032,.032,dark);
   tube(shoulder,elbow,w,.039,alloy,.68);oval(shoulder,...w.toArray(),.034,.04,.038,dark);hands.push(shoulder);
   legs.push({s,upper:tube(bot,V(),V(0,1,0),.053,dark,.74),lower:tube(bot,V(),V(0,1,0),.043,alloy,.61),
      knee:oval(bot,0,0,0,.042,.042,.048,amber),foot:box(bot,0,0,0,.083,.057,.135,dark)});
 }
 function target(f,mode,show){
   bot.visible=show;if(!show)return;
   const hit=mode==='hit',miss=mode==='miss',t=miss?S(f,23,55):0;
   const j=hit?S(f,59,69):0,stagger=hit?S(f,59,64)-S(f,75,113):0;
   const x=.025-.975*t+.071*j,z=.888+.311*j;
   bot.position.set(x,0,z);
   body.position.set(0,.406-.062*stagger-.064*Math.sin(pi*t),0);
   body.rotation.set(stagger*.53,Math.sin(pi*t)*.53-stagger*.45,.28*Math.sin(pi*t)-.24*stagger);
   head.rotation.set(-.11+stagger*.37,.63*t,0);
   for(let i=0;i<2;i++){
     let {s,knee,upper,lower,foot}=legs[i];
     hands[i].rotation.set(.24*Math.sin(f*.14+i)+.55*stagger,0,s*(.11+stagger*.65+Math.sin(pi*t)*.54));
     const d=miss?S(f,20+i*8,50+i*8):0,step=hit?S(f,59+4*i,70+4*i):0;
     const ankle=V(.093*s+.975*(t-d),.061+.086*Math.sin(pi*d)+.051*Math.sin(pi*step),.067*s+.311*(step-j));
     const hip=V(.055*s,body.position.y+.015,0),mid=hip.clone().lerp(ankle,.52);
     mid.z-=Math.sqrt(Math.max(.0009,.197*.197-.25*hip.distanceToSquared(ankle)));
     knee.position.copy(mid);foot.position.copy(ankle).add(V(0,-.031,-.025));upper(hip,mid);lower(mid,ankle)
   }
 }
 const lock=add(root,new T.RingGeometry(.138,.145,64),pure(0xffc47e,.82,{side:T.DoubleSide}));lock.rotation.x=-pi/2;lock.position.set(.025,.006,.888);
 const marks=group(root),line=pure(0xffda90,.94,{blending:T.AdditiveBlending});
 let contactLight=new T.PointLight(0xffa957,0,1.2);root.add(contactLight);
 const embers=Array.from({length:36},(_,i)=>{let e=add(marks,shardGeo,line);e.renderOrder=31;return e});
 function impact(f,on){
   const t=(f-59)/12;marks.visible=on&&t>=0&&t<1;contactLight.intensity=0;if(!marks.visible)return;
   contactLight.position.set(.025,.741,.818);contactLight.intensity=.45*(1-sat(t*2.5))**2;
   line.opacity=(1-t)**1.3;
   embers.forEach((o,i)=>{
     const a=tau*seed(i+55),r=(.07+seed(i+3)*.42)*Math.sqrt(t+.064),dz=seed(i+661)-.46;
     o.position.set(.025+Math.cos(a)*r,.76+Math.sin(a)*r-.17*t*t,.814+dz*r);
     o.rotation.set(0,-dz,a);o.scale.set((.085-.056*t)*(.16+seed(i+3)),.0024,.0023)
   });
 }
 // Sampling is time-based. Never draw a triangle between the two different spaces.
 const PATH=[[-0.628,1.466,-0.3,-0.363,0.983,0.151],[-0.639,1.461,-0.274,-0.355,0.98,0.169],[-0.654,1.453,-0.232,-0.342,0.976,0.195],[-0.672,1.442,-0.17,-0.323,0.969,0.232],[-0.692,1.423,-0.081,-0.291,0.958,0.281],[-0.697,1.383,0.064,-0.223,0.937,0.355],[-0.683,1.328,0.222,-0.138,0.909,0.41],[-0.649,1.256,0.382,-0.048,0.877,0.437],[-0.586,1.175,0.544,0.038,0.844,0.451],[-0.518,1.109,0.665,0.098,0.82,0.453],[-0.419,1.036,0.785,0.157,0.797,0.439],[-0.276,0.951,0.89,0.216,0.773,0.407],[-0.121,0.861,0.954,0.269,0.75,0.368],[-0.006,0.776,0.971,0.305,0.726,0.333],[0.068,0.689,0.961,0.331,0.698,0.299],[0.137,0.597,0.937,0.355,0.668,0.262],[0.196,0.509,0.905,0.375,0.638,0.228],[0.236,0.437,0.876,0.388,0.613,0.203],[0.253,0.388,0.859,0.395,0.596,0.193],[0.254,0.362,0.854,0.396,0.588,0.193],[0.252,0.339,0.848,0.396,0.581,0.194],[0.249,0.319,0.842,0.397,0.575,0.194]];
 const geo=new T.BufferGeometry(),segments=20,coord=new T.Float32BufferAttribute(new Float32Array((segments+1)*6),3);
 geo.setAttribute('position',coord);const indices=[],uv=[];
 for(let i=0;i<=segments;i++){let k=i*2;uv.push(i/segments,0,i/segments,1);if(i<segments)indices.push(k,k+1,k+2,k+1,k+3,k+2)}
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 const wake=add(root,geo,new T.ShaderMaterial({vertexShader,fragmentShader:`
 varying vec2 vUv; uniform float opacity;
 void main(){float rim=pow(vUv.y,12.);float q=pow(vUv.x,1.6)*opacity;
 gl_FragColor=vec4((vec3(.22,.57,.81)*vUv.y*.57+vec3(.86,.96,1.)*rim*.74)*q,1.);}`,
 uniforms:{opacity:{value:0}},depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending}));
 wake.frustumCulled=false;wake.renderOrder=26;
 function trail(f,z,active){
   wake.visible=active&&f>=48&&f<67;if(!wake.visible)return;
   wake.material.uniforms.opacity.value=S(f,48,53)*(1-S(f,62,67));
   for(let i=0;i<=segments;i++){
     let t=Math.max(f>=54?54:46,f-(1-i/segments)*3.7)-46,j=Math.floor(t),l=t-j;
     const r=PATH[j].map((v,n)=>v+(PATH[j+1][n]-v)*l);
     const tip=V(...r.slice(0,3)),base=V(...r.slice(3,6)).lerp(tip,.32);
     coord.setXYZ(i*2,base.x,base.y,base.z+z);coord.setXYZ(i*2+1,tip.x,tip.y,tip.z+z);
   }
   coord.needsUpdate=true
 }
 function update(f,variant='hit',active=true,playerView=false){
   root.visible=active;if(!active){if(!studio)model.position.z=0;return}
   const stop=variant==='cancel',farZ=studio?0:-3.35;
   const z=studio?0:(stop||f<27?-3.35:f<54?-.49:0);
   if(!studio){model.position.z=z;model.updateMatrixWorld(true)}
   const dx=studio&&f>=27&&f<54?.49:0;
   let s=S(f,7,17)*(1-S(f,stop?18:25,stop?33:30)),entry=farZ+.47-(stop?0:1.24*S(f,15,27));
   if(studio&&!stop&&f>=27)s=0;
   const out=stop?0:S(f,12,22)*(1-S(f,57,74))*(studio?S(f,25,29):1);
   const pulse=Math.exp(-((f-54)**2)*.095);
   const rz=.25+dx-.976*S(f,53,62),radius=.976*(.035+.965*S(out,0,.98))+.087*pulse;
   far(f,entry,.98*(.06+.94*s),.838*(.28+.72*s),s,0,studio?S(f,16,18):0);
   farCore(f,entry-.018,.98*(.06+.94*s),.838*(.28+.72*s),s*.38,0);
   const bz=(-.966+dx)-.14*S(f,54,62);
   const ry=.838*(.3+.7*out)+pulse*.068;
   rear(f,bz,radius,ry,out,pulse);
   wall.visible=out>.02;wall.position.set(0,.754,(rz+bz)*.5);
   wall.scale.set(radius,rz-bz,ry);
   wall.material.uniforms.phase.value=f*.097;wall.material.uniforms.alpha.value=out;
   near(f,rz,radius,.838*(.3+.7*out)+pulse*.068,out,pulse,S(f,17,18)*(1-S(f,32,54))*(.73+.69*(1-S(f,20,25))));
   particles(f,rz,radius,.835*out,out,pulse);
   const amp=out*(.73+.48*pulse);
   shine(0,rz,1.3,.62,1.7*amp);shineFar(0,entry,1.17,.61,1.65*s);
   blueLight.position.set(-.49,.85,rz-.2);blueLight.intensity=.26*amp;
   ice.position.set(.49,.74,s>out?entry:rz-.44);ice.intensity=.24*Math.max(s,amp);
   const visible=!studio&&!playerView;
   target(f,variant,visible&&!stop);lock.visible=visible&&!stop&&f>=18&&f<72;
   lock.material.opacity=.62*(1-S(f,58,72));
   impact(f,!studio&&variant==='hit');trail(f,z,false);
 }
 return {update,root,bot,target};
};
})();

// P2-02 | All times use the action's local 60 Hz clock, including slow motion.
(function(){
'use strict';
window.TitanAirRiftFX=function({THREE:T,scene,model,studio=false}){
 const pi=Math.PI, tau=2*pi, sat=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=sat(x),x*x*(3-2*x)),S=(x,a,b)=>smooth((x-a)/(b-a));
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
 const group=p=>{const g=new T.Group();p.add(g);return g};
 const H=2.64845,root=group(scene);root.position.y=H;root.name='Rift | airborne';
 const add=(p,geo,mat)=>{const o=new T.Mesh(geo,mat);p.add(o);return o};
 const pure=(color,opacity=1,extra={})=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1,...extra});
 const surf=(color,roughness=.42,metalness=.36)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const vertexShader='varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 const frag=`
 varying vec2 vUv;uniform float ticks, layer, power, flash, cue;
 float hash(vec2 p){vec3 d=fract(p.xyx*vec3(.133,.115,.0973));d+=dot(d,d.zyx+31.37);return fract((d.x+d.y)*d.z);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fb(vec2 p){return .54*noise(p)+.30*noise(p*2.15+17.9)+.16*noise(p*5.17-12.);}
 void main(){
 vec2 p=(vUv-.5)*2.6;
 float r=length(p),a=atan(p.y,p.x),t=ticks*.065;
 if(r>1.28)discard;
 vec2 u=p/max(r,.001);
 float twist=fb(u*4.+vec2(t,0.)+r*.24)-.5;
 float d=r-.936-twist*.053;
 float arc=fb(u*11.+vec2(t*1.5,-t*.4));
 float plasma=fb(vec2(a*7.+t*1.1+r*6.,d*45.-t*4.+twist*3.));
 float mainEdge=abs(d+(.5-arc)*.021);
 if(layer<.5){
    float fog=fb(vec2(a*3.-r*2.7+t*.6,r*5.+t+twist*1.5));
    float tunnel=pow(.5+.5*sin(37.*r+fog*5.+t*4.+a*2.),7.);
    float dash=pow(noise(vec2(172.*a,r*12.-t*7.)),13.);
    vec3 ink=vec3(.012,.040,.105)+vec3(.010,.079,.21)*fog;
    ink+=vec3(.018,.32,.86)*pow(r,2.4)*(.21+fog*.28+tunnel*.32)+vec3(.13,.63,1.)*dash;
    float alpha=(1.-smoothstep(.84,.96,r))*(.84-.25*flash)*power;
    gl_FragColor=vec4(ink*(.77+.34*power),alpha);return;
 }
 float pulse=pow(max(0.,1.-abs(d*7.5)),2.)*(.14+.97*plasma);
 float lace=exp(-abs(d+.052+.028*sin(a*6.-t*2.)+twist*.06)*160.)*arc;
 float line=exp(-mainEdge*135.);
 float halo=exp(-abs(d)*12.);
 float field=(line*2.3+halo*.65+lace*1.7+pulse*.85);
 float seam=exp(-abs(p.x*.73+p.y*.69-.035)*125.)*(1.-smoothstep(.71,.89,r));
 float dust=pow(noise(vec2(95.*a+t*5.,r*12.+t)),9.)*smoothstep(.4,.93,r)*(1.-smoothstep(.94,1.16,r));
 vec3 col=vec3(.012,.23,.86)*field+vec3(.33,.82,1.)*(line*1.6+lace*.9+pow(plasma,4.)*halo*2.+dust);
 col+=cue*(seam*vec3(.85,1.5,2.)+.23*vec3(.05,.35,1.)*exp(-abs(p.x*.73+p.y*.69-.035)*22.));
 col+=flash*vec3(.12,.45,1.)*(halo+line+smoothstep(.18,.78,r)*exp(-abs(d)*3.)*arc);
 gl_FragColor=vec4(power*(.11*col+cue*seam*vec3(.74,1.65,2.73)),1.);
 }`;
 function sheet(parent,layer){
   const uniforms=Object.fromEntries(Object.entries({ticks:0,layer,power:1,flash:0,cue:0}).map(([k,value])=>[k,{value}]));
   const m=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:frag,blending:layer?T.AdditiveBlending:T.NormalBlending,side:T.DoubleSide,transparent:true,depthWrite:false});
   const mesh=add(parent,new T.PlaneGeometry(2.6,2.6),m);mesh.renderOrder=layer?21:12;
   return (f,z,x,y,strength,flash,cue=0,dy=0)=>{
     mesh.visible=strength>.003;
     mesh.position.set(0,.754+dy,z);mesh.scale.set(x,y,1);
     for(const [k,v] of Object.entries({ticks:f,power:strength,flash,cue}))uniforms[k].value=v;
   };
 }
 const near=sheet(root,1),rear=sheet(root,0),far=sheet(root,1),farCore=sheet(root,0);
 // A curved wall connects the two projected planes, so even a side camera can see the pocket.
 const wall=add(root,new T.CylinderGeometry(.928,.936,1,112,1,true),
  new T.ShaderMaterial({vertexShader,transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{phase:{value:0},alpha:{value:0}},
    fragmentShader:`
    varying vec2 vUv; uniform float phase, alpha;
    float h(float n){return fract(sin(n*429.1)*17315.371);}
    void main(){
      float a=vUv.x*6.2831853,v=vUv.y;
      float flow=sin(8.*a+phase-3.*v)+.5*sin(11.*a-1.5*phase+v*5.);
      float z=v*11.+.37*flow-phase;
      float thread=pow(.5+.5*cos(z*2.1+a*2.),13.);
      float k=floor(vUv.x*460.);
      float stream=pow(h(k),9.)*pow(.5+.5*cos(15.*v-phase*7.+k),6.);
      float lit=.03*flow+.11*thread+.42*stream+.27*pow(v,5.);
      vec3 c=vec3(.016,.092,.238)+lit*vec3(.21,.62,1.);
      gl_FragColor=vec4(c,alpha*(gl_FrontFacing?.34:.88));
    }`}));
 wall.rotation.x=pi/2;wall.renderOrder=13;
 const blueLight=new T.PointLight(0x248eff,0,2.25,2),ice=new T.PointLight(0x54cfff,0,1.67,2);
 root.add(blueLight,ice);
 const floorShape=new T.PlaneGeometry(2,2);
 const spot=(parent,r,g,b)=>{
   const m=new T.ShaderMaterial({uniforms:{k:{value:1}},vertexShader,fragmentShader:'varying vec2 vUv;uniform float k;void main(){float r=length(2.*vUv-1.);float s=max(0.,1.-r);gl_FragColor=vec4(vec3('+[r,g,b].map(i=>i.toFixed(4)).join(',')+')*(s*s*k),1.);}',transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});
   let o=add(parent,floorShape,m);o.rotation.x=-pi/2;o.renderOrder=14;
   return (x,z,w,d,v,dy=0)=>{o.position.set(x,.004+dy,z);o.scale.set(w,d,1);m.uniforms.k.value=v;o.visible=v>.003}
 };
 const shine=spot(root,.015,.42,1),shineFar=spot(root,.015,.34,.98);
 const seed=i=>{let t=Math.sin(i*564.9+35.13)*2418.033;return t-Math.floor(t)};
 const shardGeo=new T.BoxGeometry(1,1,1), spark=group(root);
 const matA=pure(0x58cbff,.8,{blending:T.AdditiveBlending}),matB=pure(0x127dff,.55,{blending:T.AdditiveBlending});
 const streaks=Array.from({length:124},(_,i)=>{let o=add(spark,shardGeo,i%3?matA:matB);o.renderOrder=22;return o});
 function particles(f,z,rx,ry,level,flash){
   spark.visible=level>.015;if(!spark.visible)return;
   for(let i=0;i<streaks.length;i++){
     const o=streaks[i],v=seed(i+400),a=tau*seed(i)+f*(.017+.04*v),c=Math.cos(a),s=Math.sin(a);
     const age=(seed(i+5)+f*(.031+v*.04))%1,taper=Math.sin(pi*age),r=.924+(age-.34)*(.09+v*.15)+flash*v*.22;
     o.position.set(c*r*rx,.754+s*r*ry,z+(v-.5)*.19+age*flash*.46);
     const l=(.004+.034*seed(i+70))*taper*level;
     o.rotation.set(.25*v,flash*1.16,a+1.42+v*.18);
     o.scale.set(l*(1+flash*2.7),.0016+.002*taper,.0021);
   }
 }
 // Articulated training target. Feet are scheduled separately to make the sidestep legible.
 const bot=group(root),body=group(bot);
 const shadow=add(bot,floorShape,new T.ShaderMaterial({vertexShader,transparent:true,depthWrite:false,fragmentShader:
   'varying vec2 vUv;void main(){float k=length(vUv*2.-1.);gl_FragColor=vec4(.004,.009,.018,.66*(1.-smoothstep(.05,1.,k)));}'}));
 shadow.visible=false;shadow.position.y=.003;shadow.rotation.x=-pi/2;shadow.scale.set(.32,.21,1);
 const alloy=surf(0xaeb7be,.34,.57),dark=surf(0x192333,.39,.52),amber=surf(0xc77627,.46,.65),lit=pure(0xffbe58);
 function box(parent,x,y,z,w,h,d,m){const a=add(parent,shardGeo,m);a.position.set(x,y,z);a.scale.set(w,h,d);return a}
 const globe=new T.SphereGeometry(1,18,14);
 function oval(parent,x,y,z,w,h,d,m){const a=add(parent,globe,m);a.position.set(x,y,z);a.scale.set(w,h,d);return a}
 const tube=(p,a,b,r,m,taper=1)=>{
   const o=add(p,new T.CylinderGeometry(r*taper,r,1,10),m);
   const set=(a,b)=>{let d=b.clone().sub(a);o.position.copy(a).lerp(b,.5);o.scale.y=d.length();o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())};set(a,b);return set;
 };
 const head=group(body);head.position.y=.337;
 oval(head,0,0,0,.066,.075,.065,alloy);oval(head,0,-.014,-.034,.059,.05,.044,dark);
 box(head,0,.004,-.075,.082,.009,.006,lit);
 box(head,0,-.009,.065,.062,.012,.003,lit);
 tube(body,V(0,.219,0),V(0,.298,0),.042,dark,.82);
 oval(body,0,.124,0,.085,.115,.064,dark);
 tube(body,V(0,.12,0),V(0,.238,0),.078,alloy,1.43);
 oval(body,0,.22,0,.125,.065,.088,alloy);
 oval(body,0,.03,.003,.091,.053,.064,dark);
 box(body,0,.218,.085,.074,.027,.008,amber);
 box(body,0,.218,.091,.039,.007,.003,lit);
 const legs=[],hands=[];
 for(let s of [-1,1]){
   let shoulder=group(body);shoulder.position.set(.125*s,.214,0);
   oval(shoulder,0,0,0,.048,.047,.047,amber);
   const elbow=V(.027*s,-.122,-.053),w=V(-.011*s,-.096,-.184);
   tube(shoulder,V(),elbow,.035,dark,.9);oval(shoulder,...elbow.toArray(),.031,.032,.032,dark);
   tube(shoulder,elbow,w,.039,alloy,.68);oval(shoulder,...w.toArray(),.034,.04,.038,dark);hands.push(shoulder);
   legs.push({s,upper:tube(bot,V(),V(0,1,0),.053,dark,.74),lower:tube(bot,V(),V(0,1,0),.043,alloy,.61),
      knee:oval(bot,0,0,0,.042,.042,.048,amber),foot:box(bot,0,0,0,.083,.057,.135,dark)});
 }
 function target(f,mode,show){
   bot.visible=show;if(!show)return;
   const hit=mode==='hit',miss=mode==='miss',t=miss?S(f,23,55):0;
   const j=hit?S(f,59,69):0,stagger=hit?S(f,59,64)-S(f,75,113):0;
   const x=.025-.975*t+.101*j,z=.963+.406*j;
   bot.position.set(x,-.045+.012*Math.sin((f-59)*.12)-.111*j,z);
   jets.forEach((jet,i)=>jet.scale.y=(1+.19*Math.sin(f*.61+i)+.73*Math.sin(pi*t)+.45*stagger)/.057);
   bot.rotation.z=.18*Math.sin(pi*t)-.13*stagger;
   bot.rotation.x=-.05+.035*Math.sin(.15*f);
   body.position.set(0,.406-.062*stagger-.064*Math.sin(pi*t),0);
   body.rotation.set(stagger*.53,Math.sin(pi*t)*.53-stagger*.45,.28*Math.sin(pi*t)-.24*stagger);
   head.rotation.set(-.11+stagger*.37,.63*t,0);
   for(let i=0;i<2;i++){
     let {s,knee,upper,lower,foot}=legs[i];
     hands[i].rotation.set(.24*Math.sin(f*.14+i)+.55*stagger,0,s*(.11+stagger*.65+Math.sin(pi*t)*.54));
     const d=miss?S(f,20+i*8,50+i*8):0,step=hit?S(f,59+4*i,70+4*i):0;
     const ankle=V(.093*s+.975*(t-d),.108+.034*s+.048*Math.sin(pi*d)+.051*Math.sin(pi*step),.062*s+.078+.406*(step-j));
     const hip=V(.055*s,body.position.y+.015,0),mid=hip.clone().lerp(ankle,.52);
     mid.z-=Math.sqrt(Math.max(.0009,.197*.197-.25*hip.distanceToSquared(ankle)));
     knee.position.copy(mid);foot.position.copy(ankle).add(V(0,-.031,-.025));upper(hip,mid);lower(mid,ankle)
   }
 }
 const lock=add(root,new T.RingGeometry(.138,.145,64),pure(0xffc47e,.82,{side:T.DoubleSide}));lock.rotation.x=-pi/2;lock.position.set(.025,-.129,.963);
 const marks=group(root),line=pure(0xffda90,.94,{blending:T.AdditiveBlending});
 let contactLight=new T.PointLight(0xffa957,0,1.2);root.add(contactLight);
 const embers=Array.from({length:36},(_,i)=>{let e=add(marks,shardGeo,line);e.renderOrder=31;return e});
 function impact(f,on){
   const t=(f-59)/12;marks.visible=on&&t>=0&&t<1;contactLight.intensity=0;if(!marks.visible)return;
   contactLight.position.set(.025,.688,.893);contactLight.intensity=.45*(1-sat(t*2.5))**2;
   line.opacity=(1-t)**1.3;
   embers.forEach((o,i)=>{
     const a=tau*seed(i+55),r=(.07+seed(i+3)*.42)*Math.sqrt(t+.064),dz=seed(i+661)-.46;
     o.position.set(.025+Math.cos(a)*r,.704+Math.sin(a)*r-.17*t*t,.889+dz*r);
     o.rotation.set(0,-dz,a);o.scale.set((.085-.056*t)*(.16+seed(i+3)),.0024,.0023)
   });
 }
 // Sampling is time-based. Never draw a triangle between the two different spaces.
 const PATH=[[-0.628,1.4655,-0.3,-0.363,0.9825,0.151],[-0.639,1.4606,-0.274,-0.355,0.9806,0.169],[-0.654,1.4536,-0.232,-0.342,0.9756,0.195],[-0.672,1.4415,-0.17,-0.323,0.9695,0.232],[-0.692,1.4236,-0.081,-0.291,0.9586,0.281],[-0.697,1.3825,0.064,-0.223,0.9365,0.355],[-0.683,1.3276,0.222,-0.138,0.9085,0.41],[-0.649,1.2565,0.382,-0.048,0.8765,0.437],[-0.586,1.1745,0.544,0.038,0.8436,0.451],[-0.518,1.1025,0.68,0.098,0.8125,0.468],[-0.419,1.0185,0.815,0.157,0.7795,0.469],[-0.276,0.9205,0.935,0.216,0.7435,0.452],[-0.121,0.8165,1.014,0.269,0.7046,0.428],[-0.006,0.7126,1.046,0.305,0.6625,0.408],[0.068,0.6046,1.051,0.331,0.6145,0.389],[0.137,0.4886,1.042,0.355,0.5606,0.367],[0.196,0.3756,1.025,0.375,0.5036,0.348],[0.236,0.2736,1.011,0.388,0.4495,0.338],[0.253,0.1936,1.009,0.395,0.4015,0.343],[0.252,0.1136,1.014,0.396,0.3535,0.359],[0.244,0.0305,1.015,0.397,0.3026,0.374],[0.231,-0.0394,1.018,0.396,0.2536,0.39]];
 const geo=new T.BufferGeometry(),segments=20,coord=new T.Float32BufferAttribute(new Float32Array((segments+1)*6),3);
 geo.setAttribute('position',coord);const indices=[],uv=[];
 for(let i=0;i<=segments;i++){let k=i*2;uv.push(i/segments,0,i/segments,1);if(i<segments)indices.push(k,k+1,k+2,k+1,k+3,k+2)}
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
 const wake=add(root,geo,new T.ShaderMaterial({vertexShader,fragmentShader:`
 varying vec2 vUv; uniform float opacity;
 void main(){float rim=pow(vUv.y,12.);float q=pow(vUv.x,1.6)*opacity;
 gl_FragColor=vec4((vec3(.22,.57,.81)*vUv.y*.57+vec3(.86,.96,1.)*rim*.74)*q,1.);}`,
 uniforms:{opacity:{value:0}},depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending}));
 wake.frustumCulled=false;wake.renderOrder=26;
 function trail(f,z,active){
   wake.visible=active&&f>=48&&f<67;if(!wake.visible)return;
   wake.material.uniforms.opacity.value=S(f,48,53)*(1-S(f,62,67));
   for(let i=0;i<=segments;i++){
     let t=Math.max(f>=54?54:46,f-(1-i/segments)*3.7)-46,j=Math.floor(t),l=t-j;
     const r=PATH[j].map((v,n)=>v+(PATH[j+1][n]-v)*l);
     const tip=V(...r.slice(0,3)),base=V(...r.slice(3,6)).lerp(tip,.32);
     coord.setXYZ(i*2,base.x,base.y,base.z+z);coord.setXYZ(i*2+1,tip.x,tip.y,tip.z+z);
   }
   coord.needsUpdate=true
 }
  // Floating test target. Warm thrusters distinguish it from the portal.
 const jets=legs.map(({foot},i)=>{
    const mount=group(foot);
    mount.scale.set(1/.083,1/.057,1/.135);mount.position.y=-.48;
    const core=add(mount,new T.CylinderGeometry(.027,.012,.057,12),pure(0xffdb95,.98,{blending:T.AdditiveBlending}));
    const plume=add(mount,new T.CylinderGeometry(.029,.004,.113,12),pure(0xff9235,.46,{blending:T.AdditiveBlending}));
    core.position.y=-.023;plume.position.y=-.054;return mount;
 });
 // Small airborne fragments and a broad, low puff of concrete dust. Clock starts at impact.
 const impactRoot=group(root);
 impactRoot.position.set(.06,-H,.69);
 const dustMaterials=[],puffs=[],chips=[];
 const dustV=`
 varying vec2 vUv;
 uniform vec2 extent;
 void main(){
   vUv=uv;
   vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.);
   p.xy+=position.xy*extent;
   gl_Position=projectionMatrix*p;
 }`;
 const dustF=`
 varying vec2 vUv;uniform float k,phase;
 float hash(vec2 x){vec3 p=fract(x.xyx*vec3(.141,.087,.129));p+=dot(p.zxy,p.yzx+28.267);return fract((p.z+p.x)*p.y);}
 float noise(vec2 p){vec2 i=floor(p);vec2 u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),u.x),u.y);}
 void main(){
   vec2 p=2.*vUv-1.,u=p*3.+phase;
   float n=.5*noise(u)+.27*noise(2.07*u)+.16*noise(5.1*u)+.07*noise(10.3*u);
   float d=length(p)+(n-.5)*.57;
   float a=(1.-smoothstep(.13,1.,d))*smoothstep(.0,.16,vUv.y);
   vec3 c=mix(vec3(.245,.247,.266),vec3(.82,.76,.654),.34*n+.57*vUv.y);
   gl_FragColor=vec4(c,k*a*(.57+.52*n));
 }`;
 // Shader billboards keep their shape in both the overhead and lateral camera.
 for(let j=0;j<8;j++){
    const mat=new T.ShaderMaterial({vertexShader:dustV,fragmentShader:dustF,uniforms:{phase:{value:1},k:{value:0},extent:{value:[.1,.1]}},transparent:true,side:T.DoubleSide,depthWrite:false});
    dustMaterials.push(mat);
 }
 for(let i=0;i<60;i++){
   const p=add(impactRoot,floorShape,dustMaterials[i%8]);p.renderOrder=16;p.frustumCulled=false;puffs.push(p);
 }
 const chipMat=[surf(0x514e4e,.92,.1),surf(0x918276,.85,.2),surf(0x363644,.67,.25)];
 for(let i=0;i<58;i++)chips.push(add(impactRoot,shardGeo,chipMat[i%3]));
 function landing(f){
    const t=(f-96)/60;
    impactRoot.visible=t>=0&&t<1.18;
    if(!impactRoot.visible)return;
    const x=Math.max(0,t),u=1-Math.exp(-x*3.7);
    for(let i=0;i<8;i++){
       const m=dustMaterials[i].uniforms,scale=.62+.56*seed(93+i);
       const a=Math.max(0,x-(i===0?0:seed(33+i)*.076));
       m.phase.value=i*13.26+a*.48;
       m.extent.value=[(.065+u*.26+x*.09)*scale,(.037+u*.126+x*.042)*scale];
       m.k.value=.45*S(a,0,.062)*(1-S(a,.08,.78+i*.041));
    }
    puffs.forEach((o,i)=>{
       const an=i*2.39996+.39*seed(i)*x,r=.04+u*(.12+.98*seed(i+274))+.22*x;
       o.position.set(Math.cos(an)*r,.013+.036*u+(.08+.106*x)*seed(774+i)*u,Math.sin(an)*r);
    });
    chips.forEach((o,i)=>{
       const dt=x-.092*seed(i+78),v=.4+seed(522+i)*1.78,w=.42+seed(i+288)*1.94;
       const a=i*2.399+.11,life=v/4.905;
       o.visible=dt>=0&&dt<=life*1.25;
       if(!o.visible)return;
       let t=dt<life?dt:dt-life, h=(dt<life?v:v*.25)*t-4.905*t*t;
       const r=.075+w*(dt<life?dt:life+.56*t);
       o.position.set(r*Math.cos(a),h+.006,r*Math.sin(a));
       o.rotation.set(i+dt*13.5,i*.22+t*9.4,i*.4+dt*7);
       let b=(.004+.017*seed(i+19))*(1-S(dt,life,life*1.25));
       o.scale.set(b*1.59,b*.72,b);
    });
 }

 function update(f,variant='hit',active=true,playerView=false){
   root.visible=active;if(!active){if(!studio){model.position.y=0;model.position.z=0};return}
   const stop=variant==='cancel',farZ=studio?0:-3.35;
   const z=studio?0:(stop||f<27?-3.35:f<54?-.49:0);
   const low=studio?0:-H;
   if(!studio){model.position.y=f<27?low:0;model.position.z=z;model.updateMatrixWorld(true)}
   const dx=studio&&f>=27&&f<54?.49:0;
   let s=S(f,7,17)*(1-S(f,stop?18:25,stop?33:30)),entry=farZ+.47-(stop?0:1.24*S(f,15,27));
   if(studio&&!stop&&f>=27)s=0;
   const out=stop?0:S(f,12,22)*(1-S(f,57,74))*(studio?S(f,25,29):1);
   const pulse=Math.exp(-((f-54)**2)*.095);
   const rz=.25+dx-.976*S(f,53,62),radius=.976*(.035+.965*S(out,0,.98))+.087*pulse;
   far(f,entry,.98*(.06+.94*s),.838*(.28+.72*s),s,0,studio?S(f,16,18):0,low);
   farCore(f,entry-.018,.98*(.06+.94*s),.838*(.28+.72*s),s*.38,0,0,low);
   const bz=(-.966+dx)-.14*S(f,54,62);
   const ry=.838*(.3+.7*out)+pulse*.068;
   rear(f,bz,radius,ry,out,pulse);
   wall.visible=out>.02;wall.position.set(0,.754,(rz+bz)*.5);
   wall.scale.set(radius,rz-bz,ry);
   wall.material.uniforms.phase.value=f*.097;wall.material.uniforms.alpha.value=out;
   near(f,rz,radius,.838*(.3+.7*out)+pulse*.068,out,pulse,S(f,17,18)*(1-S(f,32,54))*(.73+.69*(1-S(f,20,25))));
   particles(f,rz,radius,.835*out,out,pulse);
   const amp=out*(.73+.48*pulse);
   shine(0,rz,1.4,.67,.43*amp,-H);shineFar(0,entry,1.17,.61,1.65*s,low);
   blueLight.position.set(-.49,.85,rz-.2);blueLight.intensity=.26*amp;
   ice.position.set(.49,.74+(s>out?low:0),s>out?entry:rz-.44);ice.intensity=.24*Math.max(s,amp);
   const visible=!studio&&!playerView;
   target(f,variant,visible&&!stop);lock.visible=visible&&!stop&&f>=18&&f<72;
   lock.material.opacity=.62*(1-S(f,58,72));
   impact(f,!studio&&variant==='hit');trail(f,z,false);landing(f);
 }
 return {update,root,bot,target};
};
})();

// One portal and its off-axis camera. The other portal provides the destination transform.
window.pocketRim=function(T,scene,shared,feed,backdrop,sign){
 const u=value=>({value}),V=(...x)=>new T.Vector3(...x),pi=Math.PI,group=new T.Group();
 scene.add(group);
 const root=new T.Group();group.add(root);
 const lens={...shared,image:u(feed.texture),ground:u(backdrop.texture),viewport:u(new T.Vector2(1,1)),
   rx:u(0),ry:u(0),amount:u(0),spark:u(0),snap:u(0),hit:u(0),side:u(sign),shock:u(0),reflected:u(0),transmit:u(1)};
 const view=new T.PerspectiveCamera(),flip=new T.Matrix4().makeRotationY(pi);
 const material=new T.ShaderMaterial({uniforms:lens,side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 p;
   uniform sampler2D image,grain,ground;
   uniform vec2 viewport;
   uniform float time,rx,ry,spark,side,hit,snap,amount,shock,reflected,transmit;
   float sq(float v){return v*v;}
   float glow(float v){return exp(-v*v);}
   float noise(vec2 v){return texture2D(grain,(v+.5)/256.).g;}
   float fb(vec2 v){
    mat2 R=mat2(1.67,1.25,-1.25,1.67);
    float s=noise(v)*.52;v=R*v+11.;s+=.265*noise(v);v=R*v;s+=.14*noise(v);return s+.075*noise(R*v);
   }
   mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
   void main(){
    vec2 sz=max(vec2(rx,ry),vec2(.034));
    vec2 q=p/sz;
    float rl=length(q),radius=length(p);
    vec2 dir=q/max(.001,rl);
    float tk=time*(.9+.1*side)+12.*side;
    float ratio=length(dir*sz);
    float d=(rl-1.)*clamp(ratio,.14,1.75);
    float dist=abs(d);
    float flash=spark+snap;
    float wave=glow((radius-shock)*13.)*smoothstep(.2,.45,shock)*(1.-smoothstep(2.5,3.48,shock));
    float flare=glow(p.y*27.)*glow(p.x*.65)*flash+glow(p.y*9.)*glow(p.x*.78)*.21*flash;
    if(dist>1.0&&rl>1.&&wave<.003&&flare<.002)discard;
    // The polar field uses rotated Cartesian coordinates, avoiding a seam at +/- pi.
    vec2 swirl=rot(tk*.64+side*d*.73)*dir;
    float w=fb(swirl*4.+d*2.+tk*.43);
    vec2 f=rot(.28*tk+side*(.93*d+.27*w))*dir;
    float ed=fb(f*17.+vec2(tk,-tk*.6));
    float torn=fb(rot(-tk*1.03)*dir*52.+tk);
    float v=d-(w-.5)*.122-(ed-.5)*.091-(torn-.5)*.052;
    float a=abs(v);
    float fwidthA=clamp(fwidth(v),.0005,.026);
    float contact=1.+.61*hit+.48*flash;
    float local=clamp(.82+1.39*(ed-.5)+.78*(w-.5),.19,1.68);
    vec2 uv=gl_FragCoord.xy/viewport;
    vec2 nor=normalize(vec2(dFdx(d),dFdy(d))+.00001);
    float warp=(.017*glow(v*4.6)+.038*wave+.018*hit*glow(v*3.1))*(1.+.42*(torn-.5));
    vec2 dst=clamp(uv+warp*nor*vec2(viewport.y/viewport.x,1.),.002,.998);
    vec3 base=texture2D(ground,dst).rgb;
    if(reflected>.5&&v>.045)discard;
    float inner=(1.-smoothstep(-.018,.013,v))*smoothstep(.045,.33,rx);
    float tunnel=smoothstep(.16,1.13,rl);
    vec2 coord=uv-(uv-.5)*.009*tunnel+nor*warp*.78;
    coord+=.0028*vec2(ed-.5,torn-.5)*smoothstep(.25,1.,rl);
    vec2 delta=nor*vec2(.0018,.0031)*(.3+tunnel);
    vec3 view=texture2D(image,coord).rgb;
    view.r=texture2D(image,coord+delta).r;
    view.b=texture2D(image,coord-delta).b;
    view=view*vec3(.52,.66,.92)*.78+vec3(.0,.002,.008);
    float veil=fb(rot(tk*.1)*q*4.3+vec2(.17,.06)*tk);
    view=mix(vec3(.006,.025,.092)*(.45+veil),view,transmit);
    view*=1.-tunnel*.91;
    float mist=fb(rot(tk*.21+rl*.41)*q*8.+vec2(0.,.43)*tk);
    float land=glow((rl-.86+mist*.22)*5.5);
    view+=vec3(.001,.027,.136)*land*pow(veil*1.96,2.6);
    float stars=pow(noise(139.*rot(tk*.028)*q+vec2(45.,20.)),32.);
    view+=stars*vec3(.58,1.14,1.4)*smoothstep(.3,.8,rl);
    view+=vec3(.003,.043,.20)*pow(veil,3.)*(1.+.75*tunnel);
    vec3 color=mix(base,view,inner);
    // Shear the wisps along their orbit. Hot ridges, fine filaments, and cool blue vapour.
    float drift=fb(f*(6.+d*3.3)+vec2(w*1.28,tk*.56));
    vec2 smokeP=rot(.62*tk+d*side*.61+w*.17)*dir*(14.+v*8.2+drift*1.93);
    float stream=fb(smokeP+vec2(tk*.76,-tk));
    float pulse=fb(smokeP*2.3+vec2(-tk*1.7,tk*.5));
    float vein=(stream-.5)*.195+(pulse-.5)*.084;
    float fire=glow((v-vein)*11.)*1.38+glow((v-vein)*4.4)*.27;
    float tendril=glow((v-(drift-.45)*.76+vein)*29.)*smoothstep(.34,.74,stream);
    float jets=glow((v-(w-.32)*.88+vein)*16.)*smoothstep(.49,.77,pulse);
    vec3 frost=vec3(.006,.126,1.36);
    vec3 light=frost*(fire*.76+glow(v*5.8)*.57+tendril*1.47+jets*.78);
    float edge=glow(v/(.014+fwidthA*.55));
    light+=vec3(.84,2.62,5.2)*edge*1.72;
    light+=vec3(.044,.8,2.83)*glow((v+vein*.38)*26.);
    light+=vec3(.006,.048,.57)*glow(v*2.6)*pow(stream*1.8,3.);
    for(int i=0;i<3;i++){
      float j=float(i),h=dot(rot(tk*(1.34-j*.24)+j*2.094)*dir,vec2(.0,1.));
      float off=(.10+.064*j+.11*(w-.5))*(i==1?-1.:1.);
      float thread=glow((v-off+.38*vein)/(.005+.56*fwidthA));
      light+=vec3(.18,.92,2.6)*thread*smoothstep(.27,.96,h+stream-.47);
    }
    light*=amount*contact*local;
    float contactRad=length(p-vec2(0.,.12));
    float backwash=glow((contactRad-.54-.28*(ed-.5))/.087);
    light+=vec3(.023,.39,1.97)*hit*(.67*backwash+glow(contactRad*2.43)*(.68+.42*veil));
    light+=vec3(.43,.95,1.62)*hit*glow((p.y-.12)*35.)*glow(p.x*1.85);
    light+=wave*vec3(.035,.20,.51)*(.39+ed);
    light+=vec3(.26,1.,2.3)*flare*3.;
    light+=vec3(.43,1.48,4.)*glow(radius*4.)*flash;
    color+=light;
    gl_FragColor=vec4(.77*light,1.);
   }`});
 const pane=new T.Mesh(new T.PlaneGeometry(7.4,7.4),material);pane.renderOrder=23;root.add(pane);
 // Billboards stretch tangentially in world space. Positions are analytic for frame stepping.
 let seed=7071+sign*165;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const attr=[],geom=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(2,2);
 geom.index=base.index;geom.setAttribute('position',base.attributes.position);
 for(let i=0;i<2750;i++)attr.push(rand(),rand(),rand(),rand());
 geom.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(attr),4));
 const embers=new T.Mesh(geom,new T.ShaderMaterial({uniforms:lens,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
 vertexShader:`
 attribute vec4 seed;varying vec2 local;varying vec3 energy;
 uniform float time,rx,ry,side,amount,spark,hit,snap,shock;
 void main(){
  float k=fract(seed.x+time*(.39+seed.y*.58));
  float dust=step(.81,seed.z);float spit=step(.93,seed.z);
  float speed=(.99+seed.y*1.53);float signum=side;
  float a=seed.w*6.283185-time*speed*signum*(.97-dust*.63)+k*.27;
  vec2 d=vec2(cos(a),sin(a));
  float offset=(seed.y-.48)*.35+.12*sin(7.*a+time*4.);
  float inrush=pow(1.-k,2.)*(.44+seed.x*1.23);float outflow=k*k*(.28+seed.w*.75);
  float far=mix(inrush,outflow,spit);
  float z=(seed.x-.45)*(.50+far*.94)+.133;
  vec2 v=d*(vec2(rx,ry)+offset*(.45+seed.x)+mix(.12*inrush,far,dust));
  float life=smoothstep(0.,.1,k)*(1.-smoothstep(.67,1.,k));
  float brightness=(.31+seed.w*1.92)*(1.+spark+snap+hit*.6);
  energy=mix(vec3(.011,.32,1.8),vec3(1.,2.12,3.7),pow(seed.y,4.))*brightness*life*amount;
  vec2 t=vec2(-d.y,d.x);t=normalize(t+d*(spit*1.3-dust*.56));
  float width=(.0026+.0055*seed.x)*(.77+seed.w*.46);
  float extension=1.35+pow(seed.y,4.)*(4.+4.*dust);
  vec2 quad=width*(t*position.x*extension+vec2(t.y,-t.x)*position.y);
  local=position.xy;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(v+quad,z,1.);
 }`,fragmentShader:`varying vec2 local;varying vec3 energy;void main(){gl_FragColor=vec4(energy*exp(-3.5*dot(local,local)),1.);}`}));
 embers.frustumCulled=false;embers.renderOrder=40;root.add(embers);
 // Narrow streams curve over and behind the rim. Each changes height and depth over its orbit.
 const tube=new T.BufferGeometry(),uv=[],p=[],ix=[];
 for(let k=0;k<17;k++){
  for(let j=0;j<=112;j++){
   let b=p.length/3;
   for(let m of [-1,1]){p.push(j/112,m,k);uv.push(j/112,m)}
   if(j)ix.push(b-2,b-1,b,b,b-1,b+1);
  }
 }
 tube.setAttribute('position',new T.Float32BufferAttribute(p,3));tube.setAttribute('uv',new T.Float32BufferAttribute(uv,2));tube.setIndex(ix);
 const thread=new T.Mesh(tube,new T.ShaderMaterial({uniforms:lens,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false,transparent:true,
   vertexShader:`uniform float time,side,rx,ry,amount,hit,spark,snap;varying vec2 st;varying float br;
   void main(){
    st=uv;float j=position.z;float b=fract(j*.618+side*.11);
    float hd=j*2.4-time*(1.1+b*.8)*side;
    float k=uv.x;
    float a=hd+side*k*(.52+b*1.85);
    vec2 d=vec2(cos(a),sin(a));
    float wobble=sin(5.*a-time*side+j)*.024+.011*sin(a*8.3+j);
    float dr=.02+.053*sin(hd+j*.21)+(.06+b*.4)*k*k+wobble;
    float wiggle=(.09+.11*b)*sin(3.*a+j+time*side*.7);
    float width=(.006+.017*b)*sin(k*3.14159);
    vec3 xyz=vec3((vec2(rx,ry)+dr+uv.y*width)*d,.151+wiggle+.19*k);
    float l=.48+.34*sin(j+time*2.);
    br=l*amount*(1.+hit+spark+snap)*smoothstep(.16,.87,rx);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(xyz,1.);
   }`,
   fragmentShader:`varying vec2 st;varying float br;void main(){
    float alpha=sin(3.14159*st.x)*(1.-abs(st.y));
    gl_FragColor=vec4(vec3(.15,1.29,2.96)*br*alpha,1.);
   }`}));
 thread.frustumCulled=false;thread.renderOrder=35;root.add(thread);
 const lamp=new T.PointLight(0x1886ff,0,7,1.5);lamp.position.set(0,.28,.52);group.add(lamp);
return {group,root,lens,lamp};
};

'use strict';
// P2-03. The film and offline viewer evaluate cues from clip time, even when scrubbed backwards.
window.createQuakeFX=function(T,scene,model,timing,{viewer=false}={}){
 const pi=Math.PI,tau=2*pi,rad=pi/180,V=(...p)=>new T.Vector3(...p);
 const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),S=(f,a,b)=>smooth((f-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
 let seed=74593;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const group=(scene,n)=>{const o=new T.Group();scene.add(o);o.name=n;return o};
 const mesh=(g,geometry,mat,order=0)=>{const o=new T.Mesh(geometry,mat);o.renderOrder=order;o.frustumCulled=false;g.add(o);return o};
 const glowBlend=viewer?1:2;
 const direct=(color,opts={})=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,side:2,blending:glowBlend,...opts});
 const cube=new T.BoxGeometry(),square=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,36,20);
 const root=group(scene,'P2–03 · aftershocks'),guide=group(root,'Safe sector'),reticle=group(root,'Player and counter'),handle=group(root,'Guard charges');
 const sphere=new T.SphereGeometry(1,168,78),blade=model.getObjectByName('Blade');
 const spot=document.createElement('canvas');spot.width=spot.height=160;
 const pen=spot.getContext('2d'),gradient=pen.createRadialGradient(80,80,0,80,80,80);
 for(const [k,v] of [[0,1],[.055,.85],[.16,.47],[.38,.16],[.76,.026],[1,0]])gradient.addColorStop(k,'rgba(255,255,255,'+v+')');
 pen.fillStyle=gradient;pen.fillRect(0,0,160,160);
 const spark=new T.CanvasTexture(spot);
 function glint(parent,color){
   const mat=direct(color,{map:spark});
   mat.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>',
    'vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*length(modelMatrix[0].xyz);mvPosition.z+=0.002;gl_Position=projectionMatrix*mvPosition;');
   const m=mesh(parent,square,mat,17);
   return (p,r,v)=>{m.visible=v>.001;if(m.visible){m.position.copy(p);m.scale.setScalar(r);mat.opacity=v}};
 }
 function cord(parent,mat,order=12){
   const o=mesh(parent,cube,mat,order);
   const axis=V(0,1,0);
   return (a,b,r)=>{o.position.copy(a).lerp(b,.5);const d=b.clone().sub(a);o.scale.set(r,Math.max(d.length(),1e-6),r);o.quaternion.setFromUnitVectors(axis,d.normalize())};
 }
 function custom(values,source,opts={}){
   const uniforms=Object.fromEntries(Object.entries(values).map(([n,value])=>[n,{value}]));
   return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:glowBlend,side:2,toneMapped:false,
     vertexShader:'varying vec3 obj;varying vec3 eye;void main(){obj=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=(vec4(-p.xyz,0.)*modelViewMatrix).xyz;gl_Position=projectionMatrix*p;}',
     fragmentShader:'varying vec3 obj;varying vec3 eye;\n'+Object.keys(uniforms).map(n=>'uniform float '+n+';').join('\n')+'\n'+source,...opts});
 }
 const set=(obj,values)=>{for(const [n,v] of Object.entries(values))obj.material.uniforms[n].value=v};
 const glyph=mesh(guide,square,custom({yaw:0,oldYaw:0,passed:0,span:0,power:0,pulse:0,t:0},`
  float stripe(float x,float w){return 1.-smoothstep(w,w+max(.001,.75*fwidth(x)),abs(x));}
  void main(){
    vec2 p=vec2(obj.x,-obj.y)*2.;float r=length(p);if(r>1.)discard;
    float edgeR=r-passed;
    float dir=edgeR>0.?oldYaw:yaw;
    float a=atan(p.x,p.y)-dir;float d=abs(atan(sin(a),cos(a)))-span;
    float edge=abs(d)*r;
    float nearGate=smoothstep(.048,.13,r)*(1.-smoothstep(.83,1.,r));
    float pegs=stripe(fract((r-.015*t)*15.)-.5,.25);
    float contour=stripe(edge,.0024)*(.76+.24*pegs)+.35*exp(-edge*105.);
    float arrow=stripe(fract(r*5.-t*.073+.2*abs(a))-.5,.029)*stripe(a,.099);
    float r0=stripe(r-.789,.0024);
    float line=step(0.,d)*(.14+(.6+.4*pulse)*r0+.54*stripe(r-.767,.0006)*step(.5,fract(a*26.))+pulse*.28*exp(-abs(r-.789)*18.));
    vec3 c=mix(vec3(.023,.045,.097),vec3(.62,.32,1.),step(0.,d));
    c=mix(c,vec3(.54,.89,1.),min(contour*2.+arrow,1.));
    float opacity=nearGate*(line+step(d,0.)*.48+contour*.82+arrow*.75)*smoothstep(.003,.033,abs(edgeR));
    gl_FragColor=vec4(c,min(.95,opacity*power));
  }`,{blending:1}),3);
 glyph.rotation.x=-pi/2;
 const column=mesh(guide,new T.CylinderGeometry(1,1,1,112,1,true),custom({yaw:0,span:0,power:0},`
 void main(){
  vec2 d=obj.xz;
  float a=atan(d.x,d.y)-yaw;float arc=abs(abs(atan(sin(a),cos(a)))-span);
  float f=(.5-obj.y);
  gl_FragColor=vec4(.51,.78,1.,power*f*f*(exp(-arc*930.)*.74+exp(-arc*90.)*.19));
 }`),4);
 // The shell has an actual empty angular interval at every elevation. The pulse retains
 // the normal it had on impact. No subsequent rotation or interruption can bend its path.
 function wave(i){
   const sheet=mesh(root,sphere,custom({power:0,t:0,span:0,horizon:0},`
   float hash(vec3 v){v=fract(v*.1031);v+=dot(v,v.yzx+33.33);return fract((v.x+v.y)*v.z);}
   float noise(vec3 p){
    vec3 i=floor(p),v=fract(p);v=v*v*(3.-2.*v);
    vec2 s=vec2(0.,1.);
    return mix(mix(mix(hash(i),hash(i+s.yxx),v.x),mix(hash(i+s.xyx),hash(i+s.yyx),v.x),v.y),
       mix(mix(hash(i+s.xxy),hash(i+s.yxy),v.x),mix(hash(i+s.xyy),hash(i+s.yyy),v.x),v.y),v.z);
   }
   void main(){
    vec3 n=normalize(obj);
    float a=abs(atan(n.x,n.z))-span;float edge=max(0.,a)*length(n.xz);
    if(a<0.||n.y<horizon)discard;
    float facing=abs(dot(n,normalize(eye)));
    float rim=pow(max(0.,1.-facing),3.);
    float ray=noise(n*9.+vec3(.06*t,0.,t*.014));
    float turbulence=noise(n*27.+vec3(t*.032,ray*1.31,t*.008));
    float lat=n.y+.045*ray+.018*turbulence;
    float fork=abs(fract(4.4*lat+.007*t)-.5);
    float crack=exp(-fork*98.)*.42+exp(-fork*25.)*.23;
    float edgeGlow=exp(-edge*240.)+.5*exp(-edge*43.);
    float inner=.04+ray*ray*.16+crack*(.12+.55*ray);
    float u=power*(edgeGlow+.17*exp(-abs(n.y)*230.)+rim*(.59+.36*ray)+inner);
    vec3 col=mix(vec3(.49,.17,1.),vec3(.89,.64,1.),rim);
    col=mix(col,vec3(.73,.9,1.),min(1.,edgeGlow));
    gl_FragColor=vec4(col,min(u,.94));
   }`),6+i);
   const ring=mesh(root,square,custom({power:0,span:0,scale:0,t:0},`
   void main(){
    vec2 p=vec2(obj.x,-obj.y)*2.12;float r=length(p);
    float a=abs(atan(p.x,p.y))-span;
    if(a<0.||r>1.06||r<.5)discard;
    float d=(r-1.)*scale;
    float split=abs(d-.0032*sin(92.*a+t*.43));
    float aa=.6*fwidth(d);
    float front=1.-smoothstep(.008,.015+aa,split);
    float tail=exp(-abs(d+.024)*13.)*step(r,1.);
    float wire=exp(-abs(d+.095)*179.)*.52;
    float edge=exp(-abs(a)*scale*27.);
    float value=power*(front+.61*exp(-abs(d)*40.)+tail*.45+wire+.65*edge*tail);
    gl_FragColor=vec4(mix(vec3(.54,.12,1.),vec3(1.,.76,1.),front),min(1.,value));
   }`),5);
   ring.rotation.x=-pi/2;ring.rotation.order='YXZ';
   const drop=mesh(root,new T.RingGeometry(.96,1,76),direct(0xd09aff),10);drop.rotation.x=-pi/2;
   const material=direct(0xe1aaff),batch=instances(root,cube,material,32,13),o=new T.Object3D();
   const bits=Array.from({length:32},(_,i)=>{
    return {angle:(i+random())/32,alt:random()*1.32-.31,w:.42+random()*.56};
   });
   return (src,age,angle,half,speed,life)=>{
    const active=age>=0&&age<life;
    sheet.visible=active;
    if(!active){ring.visible=drop.visible=batch.visible=false;return}
    const radius=Math.max(.0012,age*speed),heat=(1-S(age,life*.74,life));
    sheet.position.copy(src);sheet.scale.setScalar(radius);sheet.rotation.y=angle;
    set(sheet,{power:heat,t:age,span:half,horizon:-src.y/radius});
    const rr=Math.sqrt(Math.max(0,radius*radius-src.y*src.y));
    ring.visible=rr>.018;
    if(ring.visible){
      ring.position.set(src.x,.004+i*.0007,src.z);ring.scale.setScalar(2.12*rr);ring.rotation.y=angle;
      set(ring,{power:heat,span:half,scale:rr,t:age});
    }
    drop.visible=false;
    material.opacity=heat*S(age,1,9)*.65;
    batch.count=0;
    for(const {angle:t,alt,w} of bits){
      const a=angle+half+t*(tau-2*half);
      const b=alt+Math.sin(.125*age+a)*.037;
      const v=V(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b));
      o.position.copy(src).addScaledVector(v,radius*(.98+w*.026));
      if(o.position.y<=.028)continue;
      o.quaternion.setFromUnitVectors(V(0,0,1),v);
      o.scale.set(.005,.005,.014+w*.028);
      o.updateMatrix();batch.setMatrixAt(batch.count++,o.matrix);
    }
    batch.visible=batch.count>0;
    if(batch.visible)titanUpload(batch.instanceMatrix,batch.count);
   }
 }
 const pulses=[wave(0),wave(1),wave(2)];
 // Tracking and charge cues follow the true blade matrix. Circular ornaments lie just proud of the broad side of the upper guard.
 const charge=group(handle,'Three grip sigils');
 const violet=glint(handle,0xb14cff),sear=glint(root,0xf8baff),sparkle=glint(root,0xfff8e1);
 const core=mesh(handle,orb,direct(0xf3ceff,{blending:1}),15);
 core.scale.setScalar(.014);
 const retainer=mesh(handle,new T.RingGeometry(.021,.0235,64),direct(0xffefef),15);
 const rings=Array.from({length:3},(_,i)=>{
   const petals=group(charge,'Ring '+(i+1));
   const a=Math.PI*.5+i*tau/3;
   const disk=mesh(petals,new T.RingGeometry(.030,.042,36,1,a-.948,1.896),direct(0xbe66ff),13);
   const trim=mesh(petals,new T.RingGeometry(.044,.0465,36,1,a-.935,1.87),direct(0xfad1ff),13);
   const seat=mesh(petals,new T.RingGeometry(.027,.049,36,1,a-1,2),direct(0x291939,{blending:1}),12);
   return {disk,trim,seat};
 });
 const splits=Array.from({length:24},(_,i)=>{
  const m=direct(i%3===0?0xfed7ff:i%3===1?0x9944ff:0xdd8fff,{blending:1});
  const o=mesh(root,cube,m,12),th=random()*tau,ph=random()*1.7-.37;
  const radial=V(Math.cos(th)*Math.cos(ph),Math.sin(ph),Math.sin(th)*Math.cos(ph));
  return {o,m,radial,spin:random()*6,w:random()*.5+.5}
 });
 const glints=Array.from({length:18},(_,i)=>{
  const m=direct(i%2?0xfff5ff:0xff9adc);
  const o=mesh(root,cube,m,14),th=random()*tau,ph=random()*1.29-.14;
  const radial=V(Math.cos(th)*Math.cos(ph),Math.sin(ph),Math.sin(th)*Math.cos(ph));
  return {o,m,radial,w:random()*.45+.55}
 });
 const sun=direct(0xffcb6a),gold=direct(0xffebbd),sparkshot=direct(0xffefc3),hotshot=direct(0xffaf43);
 const handleShot=cord(reticle,hotshot,13),centerShot=cord(reticle,sparkshot,15);
 const bore=group(reticle,'Repulsor'),aim=glint(reticle,0xffb252),firing=glint(reticle,0xfff4c1),hit=glint(reticle,0xffb849);
 const tail=mesh(reticle,cube,sun,12),pad=mesh(reticle,new T.RingGeometry(.154,.162,64),sun,12);
 pad.rotation.x=-pi/2;
 const pad2=mesh(reticle,new T.RingGeometry(.229,.232,64),gold,12);pad2.rotation.x=-pi/2;
 for(let i=0;i<3;i++){
    const ring=mesh(bore,new T.RingGeometry(.106,.114,64),i===1?gold:sun,12);
    if(i===0)ring.rotation.x=pi/2;
    if(i===1)ring.rotation.y=pi/2;
 }
 mesh(bore,orb,gold,14).scale.setScalar(.026);
 const shards=Array.from({length:18},(_,i)=>{
    const a=(random()+i)*tau/18;
    return {o:mesh(root,cube,direct(i%2?0x98806e:0xb0adc3,{blending:1}),9),x:Math.sin(a),z:Math.cos(a),w:.4+random()*.6}
 });
 const hole=mesh(root,square,custom({power:0,heat:0},`
 void main(){
   vec2 uv=obj.xy*2.;float r=length(uv),a=atan(uv.x,uv.y);
   float u=sin(a*7.+r*6.)*.129+sin(a*17.+r*5.)*.1;
   float pit=(1.-smoothstep(.27+u,.33+u,r))*.99;
   float crack=(1.-smoothstep(.0,.05,abs(sin(a*7. + u ))))*(1.-smoothstep(.59,.92,r));
   float fire=exp(-abs(r-.33-u)*18.)+crack;
   gl_FragColor=vec4(mix(vec3(.039,.032,.058),vec3(.68,.3,1.),heat*fire),power*min(1.,pit+.92*crack+heat*fire));
 }`,{blending:1}),9);
 hole.rotation.x=-pi/2;hole.scale.setScalar(.61);
 const jaw=glint(root,0xefd7ff);
 const mark=mesh(root,new T.RingGeometry(.093,.098,48),direct(0xdb98ff),5);mark.rotation.x=-pi/2;
 const mark2=mesh(root,new T.RingGeometry(.057,.059,48),direct(0xe9bcff),5);mark2.rotation.x=-pi/2;
 const bladeLight=new T.PointLight(0xc24aff,0,1.16,1.85);root.add(bladeLight);
 const sample=(arr,f)=>{const t=Math.max(0,Math.min(arr.length-1,f)),j=Math.floor(t);return V(...arr[j]).lerp(V(...arr[Math.ceil(t)]),t-j)};
 const scalar=(arr,f)=>{const t=Math.max(0,Math.min(arr.length-1,f)),j=Math.floor(t);return lerp(arr[j],arr[Math.ceil(t)],t-j)};
 const data=timing.branches;
 const map=Object.fromEntries(Object.entries(data).map(([k,d])=>[d.name,k]));
 function target(d,f,airborne=false){
    const p=d.waves[0].origin,r=2.45,height=airborne?1.75:.565;
    let yaw=d.waves[0].yaw;
    const q=Math.sqrt(r*r+(height-p[1])**2),lag=q/(d.waves[0].speed/60);
    for(let j=1;j<d.waves.length;j++){
      const a=d.waves[j-1].frame;
      const b=d.waves[j].frame;
      yaw=lerp(yaw,d.waves[j].yaw,S(f,a+lag+2,b+lag-15))
    }
    return V(p[0]+Math.sin(rad*yaw)*r,height,p[2]+Math.cos(rad*yaw)*r)
 }
 function counter(d,f,airborne,player){
    const last=d.waves.at(-1).frame;
    const cue=S(f,65,82)*(1-S(f,last+89,last+116));
    reticle.visible=cue>.0001;
    const A=target(d,f,airborne);
    if(player)A.copy(player);
    bore.position.copy(A);tail.position.set(A.x,(A.y-.108)/2,A.z);tail.scale.set(.004,A.y-.108,.004);
    pad.position.set(A.x,.006,A.z);pad2.position.set(A.x,.006,A.z);
    sun.opacity=cue*.72;gold.opacity=cue*.94;
    const shot=d.shots.find(x=>f>=x-13&&f<=x+9);
    const strong=d.shots.length===1;
    const t=f-shot;
    const shotLength=strong?8:6;
    const on=shot!=null&&t>=-shotLength&&t<=(strong?3:1);
    const b=on?sample(d.core,shot):A;
    let start=V().copy(A),end=b.clone();
    if(!strong&&on){
       start.lerp(b,clamp((t+2.7+shotLength)/(shotLength+1)));
       end.lerp(A,1-clamp((t+shotLength)/shotLength));
       const dist=clamp((t+shotLength)/shotLength);
       start.copy(A).lerp(b,Math.max(0,dist-.31+Math.max(t,0)*.31));
    }
    const visible=cue*S(t,-shotLength,-shotLength+1)*(1-S(t,0,strong?4:1));
    hotshot.opacity=on?.27*visible:0;sparkshot.opacity=on?visible:0;
    handleShot(start,end,strong?.051:.02);
    centerShot(start,end,strong?.022:.009);
    aim(A,.52,shot!=null?.22+.58*S(t,-13,-9)*(1-S(t,-5,1)):.22);
    firing(on?end:A,strong?.29:.17,on?visible*.58:0);
    hit(sample(d.core,f),strong?.49:.35,shot!=null&&t>=0?.89*(1-S(t,0,9)):0);
 }
 function hide(){root.visible=false;bladeLight.intensity=0}
 function update(tag,f,options={}){
    const key=map[tag]||tag,d=data[key];if(!d){hide();return}
    root.visible=true;
    const split=d.breakAt==null?Infinity:d.breakAt,last=d.waves.at(-1).frame;
    const end=d.breakAt??last+7,rise=S(f,d.plant,d.plant+16);
    const seat=rise*(1-S(f,end,end+7)),time=f-split;
    const now=d.waves.filter(w=>w.frame<=f).at(-1);
    const age=now?f-now.frame:Infinity;
    const count=d.waves.filter(w=>f>=w.frame).length;
    const burst=1-S(age,0,11),shatter=time>=0?1-S(time,0,24):0;
    const point=sample(d.core,f),anchor=V(...d.waves[0].origin),guard=sample(d.contact,f);
    handle.position.copy(point);handle.quaternion.copy(blade.getWorldQuaternion(new T.Quaternion()));
    const open=now&&count<=2&&age<60&&time<0;
    const unseal=open?S(age,0,4)*(1-S(age,55,60)):0;
    const wave=1+.12*Math.sin(f*.39);
    for(const [j,o]of rings.entries()){
       const q=seat*(j<3-count?1:0)*S(f,d.plant+7+7*j,d.plant+10+7*j);
       o.disk.material.opacity=.83*q;
       o.trim.material.opacity=.99*q;
       o.seat.material.opacity=.83*seat;
    }
    core.visible=retainer.visible=open;
    core.material.opacity=unseal;
    core.scale.setScalar(.016*wave*unseal);
    retainer.material.opacity=unseal;retainer.scale.setScalar(1+.14*Math.sin(f*.21));
    violet(V(),.25,.74*unseal*wave+.22*seat);
    sear(guard,.48,burst*.84);
    sparkle(guard,.186,burst);
    const crack=S(f,d.plant-1,d.plant+1);
    const plantF=f-d.plant,pullF=f-d.clear;
    hole.visible=crack>0;hole.position.set(anchor.x,.003,anchor.z);
    const pin=V(...d.center[d.plant]);pin.y=.008;
    hole.position.copy(pin);
    mark.position.copy(pin);mark2.position.copy(pin);mark.scale.setScalar(1.35-.52*S(f,6,44));
    mark.material.opacity=mark2.material.opacity=.78*S(f,0,14)*(1-S(f,40,d.plant));
    const spat=plantF>=0?1-S(plantF,0,9):0;
    set(hole,{power:crack*(1-S(f,d.clear,d.end)),heat:Math.max(spat,burst*.34)});
    jaw(pin,.385,spat*.65);
    for(const {o,m,radial,w} of glints){
      const u=clamp(age/(w*16));o.visible=u<1;
      if(!o.visible)continue;
      o.position.copy(sample(d.contact,now.frame)).addScaledVector(radial,.32*u*w);
      o.position.y-=u*u*.112;
      o.quaternion.setFromUnitVectors(V(0,0,1),radial);
      o.scale.set(.0027,.0027,(1-u)*.034*w);
      m.opacity=.97*(1-S(u,.35,1))
    }
    for(const {o,m,radial,w,spin} of splits){
      const u=clamp(time/(w*42));o.visible=u<1&&u>0;
      if(!o.visible)continue;
      o.position.copy(sample(d.core,split)).addScaledVector(radial,.49*u*w);
      o.position.y+=u*.17-u*u*.47;
      o.rotation.set(spin+12*u,spin*4-7*u,u*14);
      o.scale.set(.0061*w,.047*w*(1-u),.012*w);
      m.opacity=.97*(1-S(u,.35,1))
    }
    if(shatter)sear(sample(d.core,split),.54,shatter*.65);
    for(const {o,x,z,w} of shards){
      const t=pullF>=0?pullF:plantF,u=clamp(t/(w*22));
      o.visible=u<1&&u>0;if(!o.visible)continue;
      o.position.copy(pin).addScaledVector(V(x,0,z),.055+.26*w*u);
      o.position.y+=.45*u*(1-u)*w;
      o.rotation.set(x+12*u,z+4*u,11*u);
      o.scale.set(.017*w,.012*w,.028*w);
      o.material.opacity=.93*(1-S(u,.68,1))
    }
    const strength=seat*.039+unseal*.027+burst*.185+shatter*.205;
    bladeLight.position.copy(point).addScaledVector(V(0,0,1).applyQuaternion(handle.quaternion),.137);
    bladeLight.intensity=viewer?strength*.52:strength;
    const angle=(f>last?d.waves.at(-1).yaw:scalar(d.gapYaw,f))*rad;
    const half=d.waves[0].width*.5*rad;
    const line=S(f,65,76)*(1-S(f,last+76,last+94));
    guide.visible=line>.001;
    glyph.position.set(anchor.x,.0025,anchor.z);glyph.scale.setScalar(6.2);
    // The current lane ahead of the moving shell keeps its launch bearing.
    // The next bearing is painted only on deck that the old wave has already passed.
    const old=now?now.yaw*rad:angle;
    const passed=now&&Math.abs(angle-old)>.00001?Math.sqrt(Math.max(0,(age*now.speed/60)**2-now.origin[1]**2))/3.1:1.4;
    set(glyph,{yaw:angle,oldYaw:old,passed,span:half,power:line,pulse:.5+.5*Math.sin(f*.19),t:f});
    column.position.set(anchor.x,.755,anchor.z);column.scale.set(2.45,1.51,2.45);
    set(column,{yaw:passed<2.45/3.1?old:angle,span:half,power:line});
    for(const [i,updatePulse] of pulses.entries()){
       const w=d.waves[i]||d.waves[0];
       updatePulse(V(...w.origin),d.waves[i]?f-w.frame:-1,w.yaw*rad,w.width*.5*rad,w.speed/60,w.life);
    }
    counter(d,f,!!options.airborne,options.player)
 }
 hide();
 return {update,hide,root,guide,reticle,handle,target};
};

'use strict';
// Shared by the r180 offline catalog and the r170 stage renderer.
// Positions are absolute GLB world metres. set() has no previous-frame dependency.
window.makeFoldFX=function({T,scene,model,timing}){
 const PI=Math.PI,TAU=2*PI,V=(...v)=>new T.Vector3(...v),zero=V(),front=V(0,0,1),up=V(0,1,0);
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x)),S=(v,a,b)=>smooth((v-a)/(b-a));
 const blend=(a,b,k)=>a+k*(b-a),bump=(t,w)=>Math.exp(-t*t/(w*w));
 const seed=i=>{const k=Math.sin(22.7*i+31.2)*8162.7;return k-Math.floor(k)};
 const group=(p,name)=>{const g=new T.Group();g.name=name;p.add(g);return g};
 const root=group(scene,'P2-04 · Folded blade'),target=group(root,'Fixed aim point');
 const mesh=(p,geo,mat,order)=>{const m=new T.Mesh(geo,mat);m.frustumCulled=false;m.renderOrder=order;p.add(m);return m};
 const free=(c,opacity,add=true)=>new T.MeshBasicMaterial({color:c,toneMapped:false,depthWrite:false,transparent:true,opacity,blending:add?2:1,side:2});
 const quad=new T.PlaneGeometry(2,2),unit=new T.BoxGeometry(1,1,1);
 const basicVertex='varying vec2 uv0; void main(){uv0=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
 function plane(p,body,values={},order=20,add=true){
   const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]));
   const mat=new T.ShaderMaterial({uniforms,vertexShader:basicVertex,fragmentShader:body,side:2,transparent:true,blending:add?2:1,depthWrite:false});
   const m=mesh(p,quad,mat,order);m.userData.params=uniforms;return m;
 }
 const clock=(o,values)=>{for(const k in values)o.userData.params[k].value=values[k]};
 // Material-local clipping prevents the actual projectile (including its handle)
 // from being visible on the far side of a gate. Nothing is clipped on the actor.
 const sword=model.getObjectByName('Blade');
 if(!sword)throw Error('Blade node not found');
 const clipping={point:{value:V()},dir:{value:V()},active:{value:0}},slots=[];
 const cache=new Map();
 function bladeShader(base){
   if(cache.has(base))return cache.get(base);
   const b=base.clone(),bind=base.onBeforeCompile;
   b.onBeforeCompile=function(sh,...rest){
     bind.call(this,sh,...rest);
     sh.uniforms.foldP=clipping.point;sh.uniforms.foldN=clipping.dir;sh.uniforms.foldOn=clipping.active;
     sh.vertexShader='varying vec3 foldCoord;\n'+sh.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nfoldCoord=(modelMatrix*vec4(transformed,1.)).xyz;');
     sh.fragmentShader='varying vec3 foldCoord; uniform vec3 foldP; uniform vec3 foldN; uniform float foldOn;\n'+
       sh.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat signedFold=dot(foldCoord-foldP,foldN);if(foldOn>.5&&signedFold<0.)discard;')
       .replace('#include <opaque_fragment>','outgoingLight+=vec3(.25,2.,4.)*exp(-abs(signedFold)*77.)*foldOn;\n#include <opaque_fragment>');
   };
   b.customProgramCacheKey=()=> 'fold-'+base.customProgramCacheKey();
   cache.set(base,b);return b;
 }
 sword.traverse(o=>{if(o.isMesh)slots.push([o,o.material,Array.isArray(o.material)?o.material.map(bladeShader):bladeShader(o.material)])});
 let mounted=false;
 const showMaterials=state=>{if(mounted===state)return;mounted=state;for(const [o,base,mat]of slots)o.material=state?mat:base};
 const portalBody=`
 varying vec2 uv0;
 uniform float level,steps,peak,isExit;
 float hash(vec2 p){vec3 h=fract(p.xyx*vec3(.1485,.167,.147));h+=dot(h,h.zyx+31.7);return fract((h.x+h.y)*h.z);}
 float n(vec2 p){vec2 s=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(hash(s),hash(s+vec2(1.,0.)),f.x),mix(hash(s+vec2(0.,1.)),hash(s+1.),f.x),f.y);}
 void main(){
   vec2 p=(uv0-.5)*2.7;
   float r=length(p);if(r>1.06)discard;
   vec2 dir=p/max(.0001,r);float a=atan(p.y,p.x), t=steps*.079;
   float twist=n(dir*7.+t*.64)*.52+.3*n(dir*16.-t*.34);
   float core=n(vec2(r*7.-t*1.3,a*6.+r*3.)); float v=1.-r;
   float edge=.993+.019*(twist-.43);
   float threads=pow(.5+.5*cos(r*53.-t*8.+core*5.+a*2.),7.);
   float streak=pow(n(vec2(126.*a+twist*1.6,8.*r-t*5.)),8.);
   vec3 ink=vec3(.008,.024,.073)+vec3(.015,.055,.158)*(core+.25*n(p*6.+t));
   ink+=vec3(.025,.21,.61)*r*r*(.24+twist*.5+threads*.57);
   ink+=vec3(.3,.78,1.)*streak*(.25+r*.76);
   ink+=peak*vec3(.023,.134,.295)*(.23+core*.68);
   ink+=vec3(.014,.12,.29)*exp(-abs(a+.39)*12.)*r;
   float alpha=level*(.56+.41*r)*(1.-smoothstep(edge-.05,edge+.002,r));
   gl_FragColor=vec4(ink,alpha);
 }`;
 const portalEdge=`
 varying vec2 uv0;
 uniform float level,steps,peak,isExit;
 float hash(vec2 p){vec3 d=fract(p.xyx*vec3(.113,.137,.119));d+=dot(d,d.yzx+31.37);return fract((d.x+d.z)*d.y);}
 float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);}
 float fb(vec2 p){return .59*noise(p)+.25*noise(p*2.1+4.2)+.15*noise(p*5.1-7.3);}
 void main(){
   vec2 p=(uv0-.5)*2.7;
   float r=length(p);if(r>1.34)discard;
   float a=atan(p.y,p.x),t=steps*.056;vec2 dir=p/max(.001,r);
   float arc=fb(dir*7.8+t*.8);
   float d=r-1.+(arc-.45)*.048;
   float plasma=fb(vec2(a*8.-t*2.7,d*42.+t*5.4+arc*1.5));
   float grain=noise(dir*39.+t*4.);
   float halo=exp(-abs(d)*13.);
   float inner=exp(-abs(d+.075+.037*cos(a*5.+t*2.)+.031*arc)*132.);
   float outer=exp(-abs(d-.041+.024*sin(a*8.-t)+.04*arc)*139.);
   float wire=exp(-abs(d+.011*(grain-.55))*113.);
   float k=max(.0,1.-abs(d)*10.);
   float glow=wire*1.9+halo*(.65+plasma*.61)+k*k*(.19+plasma);
   float jet=pow(max(.0,.5+.5*sin(a*3.+t*2.3)),12.)*.49;
   vec3 col=vec3(.009,.177,.891)*glow+vec3(.48,.94,1.)*(wire*.97+inner*arc*.85+outer*grain*.84+pow(plasma,3.)*k);
   col+=vec3(.25,.62,.75)*(jet+peak*.32)*halo;
   float dash=exp(-abs(p.y)*160.)*(1.-smoothstep(.38,.63,abs(p.x)));
   float chips=pow(noise(vec2(a*132.+t*6.,r*12.+t)),11.)*smoothstep(.65,.99,r)*(1.-smoothstep(1.03,1.27,r));
   col+=vec3(.38,.79,1.)*(chips*.71+dash*isExit*(1.-smoothstep(125.,136.,steps))*.96);
   gl_FragColor=vec4(col*level,1.);
 }`;
 const splash=`varying vec2 uv0; uniform float intensity;
   void main(){float q=length(2.*uv0-1.);gl_FragColor=vec4(vec3(.017,.29,.91)*intensity*pow(max(0.,1.-q),2.),1.);}`;
 const portal=(name,isExit)=>{
   const o=group(root,name);
   const params={level:0,steps:0,peak:0,isExit:isExit?1:0};
   const core=plane(o,portalBody,params,11,false),rim=plane(o,portalEdge,params,22);
   const spill=plane(root,splash,{intensity:0},8);spill.rotation.x=-PI/2;
   const rimLight=new T.PointLight(0x288bff,0,2.8,1.9);o.add(rimLight);
   const mat=free(0x50cfff,.8),low=free(0x257bff,.54);
   const bright=instances(o,unit,mat,60,23),dim=instances(o,unit,low,31,23),item=new T.Object3D();
   return (gate,f)=>{
     if(!gate||f<=gate.open||f>=gate.end){o.visible=false;spill.visible=false;return}
     o.visible=true;
     const a=S(f,gate.open,gate.full),z=1-S(f,gate.close,gate.end),level=a*z;
     const peak=.62*bump(f-gate.cross,3.7)+.41*bump(f-gate.full,3.1);
     const radius=gate.radius*Math.sqrt(level);
     const P=V(...gate.center),N=V(...gate.normal).normalize();
     o.position.copy(P);o.quaternion.setFromUnitVectors(front,N);
     for(const obj of [core,rim]){
       obj.scale.setScalar(radius*1.35);
       clock(obj,{level:Math.min(1,1.65*level),steps:f,peak});
     }
     const side=V(0,1,0).applyQuaternion(o.quaternion.clone().invert());
     const top=Math.atan2(side.y,side.x)-PI*.5;
     core.rotation.z=top;rim.rotation.z=top;
     rimLight.intensity=level*(.31+.45*peak);rimLight.position.z=.29;
     spill.position.set(P.x,.002,P.z);spill.visible=P.y<2.4;spill.scale.set(1.8,1.5,1);
     clock(spill,{intensity:level*(1.1+peak)/Math.max(P.y,1)});
     mat.opacity=clamp(.73*level+.35*peak);low.opacity=.57*level;
     bright.count=dim.count=0;
     for(let i=0;i<91;i++){
       const r=seed(i+111),age=(seed(i+11)+f*(.019+.028*r))%1,m=Math.sin(age*PI);
       const t=TAU*seed(i)+f*(.021+r*.069)*(isExit?1:-1);
       const off=radius*(.97+(.1+.22*peak)*age+.09*(seed(i+23)-.5));
       item.position.set(Math.cos(t)*off,Math.sin(t)*off,(seed(i+3)-.5)*.09+age*.25*peak);
       item.rotation.set(0,peak*(seed(i)-.5),t+PI/2-r*.29);
       item.scale.set((.016+r*.068)*m,.0015+.002*seed(i+18),.0031);
       const batch=i%3?bright:dim;
       item.updateMatrix();batch.setMatrixAt(batch.count++,item.matrix);
     }
     bright.instanceMatrix.needsUpdate=dim.instanceMatrix.needsUpdate=true;
   };
 };
 const from=portal('Entry',false),to=portal('Exit',true);
 // Fixed holographic aim mark, without adding a second playable character.
 const mark=plane(root,`varying vec2 uv0;uniform float hot,fade;
  void main(){vec2 p=2.*uv0-1.;float r=length(p),a=atan(p.y,p.x);
  float q=exp(-abs(r-.83)*88.)*(.41+.59*step(0.,sin(9.*a)));
  float f=exp(-abs(r-.68)*110.)*.51+q+exp(-abs(r-.27)*45.)*.38;
  float h=exp(-abs(r-.72)*7.)*.46+exp(-r*4.)*.65;
  gl_FragColor=vec4(vec3(.97,.505,.12)*(f+h*hot)*fade,1.);}`,{hot:0,fade:0},9);
 mark.rotation.x=-PI*.5;mark.scale.setScalar(.352);
 const hoop=mesh(target,new T.RingGeometry(.112,.121,64),free(0xffbd63,.83),15);
 const mid=mesh(target,new T.SphereGeometry(.028,14,9),free(0xffbb63,.88),15);
 const ticks=Array.from({length:4},(_,i)=>{const o=mesh(target,unit,hoop.material,15);o.rotation.z=i*PI/2;o.position.set(.15*Math.cos(i*PI/2),.15*Math.sin(i*PI/2),0);o.scale.set(.039,.009,.008);return o});
 // The target is billboarded separately for each camera. The portal centres stay fixed.
 const hook=group(target,'Reticle');for(const obj of [hoop,mid,...ticks])hook.add(obj);
 const bill=hook.children;
 for(const obj of bill){
   const rot=obj.quaternion.clone(),pos=obj.position.clone();
   // Set the outer group's orientation in a renderer callback before projection via
   // a scene hook, or accept camera from caller through face(camera).
   obj.userData.basis=rot;obj.userData.start=pos;
 }
 const face=camera=>{if(camera)camera.getWorldQuaternion(hook.quaternion)};
 const markerColumn=mesh(root,new T.CylinderGeometry(.003,.003,1,6),free(0xf3ac57,.39),10);
 const guide=group(root,'Exit cue');
 const matte=free(0x5fc8ff,.8),soft=free(0x1084fc,.42);
 const ray=mesh(guide,unit,matte,18),blur=mesh(guide,unit,soft,18);
 const arrows=Array.from({length:3},()=>Array.from({length:2},()=>mesh(guide,unit,matte,18)));
 function cue(gate,f){
   guide.visible=!!gate&&f>101&&f<142;
   if(!guide.visible)return;
   const dir=V(...gate.normal).normalize();
   const q=S(f,101,107)*(1-S(f,131,142)),l=.96;
   guide.quaternion.setFromUnitVectors(front,dir);guide.position.set(...gate.center);
   matte.opacity=.88*q;soft.opacity=.22*q;
   ray.position.z=l/2;ray.scale.set(.011,.011,l);
   blur.position.z=l/2;blur.scale.set(.033,.033,l);
   arrows.forEach((pair,i)=>{
     for(let j=0;j<2;j++){
       const s=j===0?1:-1,o=pair[j];
       o.position.set(0,.053*s,.38+.24*i+.145*((f*.078)%1));
       o.rotation.x=.69*s;o.scale.set(.009,.009,.164);
     }
   })
 }
 // Analytic ribbon strips are reconstructed from the two GLB tips at any frame.
 // Discard both tips and history in the hidden interval, including random seeks.
 const n=23;
 const ribbon=(side)=>{
   const geometry=new T.BufferGeometry(),pts=new T.Float32BufferAttribute(new Float32Array(n*6),3),uv=[],idx=[];
   for(let i=0;i<n;i++){uv.push(0,i/(n-1),1,i/(n-1));if(i)idx.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)}
   geometry.setAttribute('position',pts);geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(idx);
   const material=new T.ShaderMaterial({vertexShader:basicVertex,fragmentShader:`
      varying vec2 uv0;uniform vec3 tint;uniform float energy;uniform vec3 gateOrigin;uniform vec3 gateNorm;uniform float cut;
      varying vec3 pos;
      void main(){if(cut>.5&&dot(pos-gateOrigin,gateNorm)<0.)discard;
      float u=uv0.x,v=uv0.y;float light=pow(max(1.-v,0.),1.6)*(pow(u,2.)*.48+.57*exp(-abs(u-.89)*42.)+.39*exp(-abs(u-.64)*190.));
      gl_FragColor=vec4(energy*tint*light,1.);}`,
      uniforms:{tint:{value:V()},energy:{value:0},gateOrigin:clipping.point,gateNorm:clipping.dir,cut:clipping.active},
      blending:2,side:2,transparent:true,depthWrite:false});
   material.vertexShader='varying vec3 pos;'+basicVertex.replace('uv0=uv;','uv0=uv;pos=position;');
   const o=mesh(root,geometry,material,19);
   return (s,f)=>{
     const portal=!!s.entry,second=portal&&f>=s.hidden[1];
     o.visible=f>64&&f<200&&!(portal&&f>=s.hidden[0]&&!second);
     if(!o.visible)return;
     if(!s.center||!s[side]){o.visible=false;return}
     const sample=(list,t)=>{
       const i=Math.floor(t),m=t-i;
       return V(...list[i]).lerp(V(...list[i+1]),m)
     };
     const len=5.8,lo=second?s.hidden[1]+1:64;
     for(let i=0;i<n;i++){
       const at=Math.max(lo,f-len*i/(n-1)),a=sample(s.center,at),b=sample(s[side],at);
       const tip=a.clone().lerp(b,.99),base=a.lerp(b,.59);
       pts.setXYZ(2*i,base.x,base.y,base.z);pts.setXYZ(2*i+1,tip.x,tip.y,tip.z)
     }
     pts.needsUpdate=true;
     const cool=portal&&second?1:0;
     material.uniforms.tint.value.set(...(cool?[.34,.77,1.1]:[1.18,.63,.27]));
     material.uniforms.energy.value=.96*S(f,64,71)*(1-S(f,175,197));
   }
 };
 const trails=[ribbon('tipL'),ribbon('tipR')];
 function hide(){root.visible=false;showMaterials(false);clipping.active.value=0}
 const byName=Object.fromEntries(Object.values(timing.branches).map(a=>[a.name,a]));
 function set(clip,f,camera){
   const s=byName[clip];
   if(!s){hide();return}
   showMaterials(true);root.visible=true;
   from(s.entry,f);to(s.exit,f);cue(s.exit,f);
   const gate=s.entry&&f>=s.entry.open&&f<=s.hidden[0]?s.entry:s.exit&&f>=s.hidden[1]&&f<=s.exit.end?s.exit:null;
   clipping.active.value=gate?1:0;
   if(gate){clipping.point.value.set(...gate.center);clipping.dir.value.set(...gate.normal)}
   target.position.set(...s.target);mark.position.set(s.target[0],.001,s.target[2]);
   const hot=bump(f-86,5.5)+bump(f-155,5.5),faint=.93-.66*hot;
   clock(mark,{hot,fade:.78+.18*hot});
   hoop.material.opacity=faint*.86;mid.material.opacity=faint;
   markerColumn.scale.y=s.target[1]-.14;
   markerColumn.position.set(s.target[0],markerColumn.scale.y*.5,s.target[2]);
   markerColumn.material.opacity=.27*faint;
   for(const update of trails)update(s,f);
   face(camera);
 }
 hide();
 return {set,hide,root,target,face};
};

// Reference marker path shared by film, browser and Blender. Metres; Y up, +Z forward.
// The player sphere is a guide only. It is independent of the attack-hit volumes.
(function (host) {
  'use strict';
  const clamp=x=>Math.max(0,Math.min(1,x));
  const s=(f,a,b)=>{const t=clamp((f-a)/(b-a));return t*t*(3-2*t)};
  const mix=(a,b,x)=>a+(b-a)*x;
  const kind=d=>typeof d==='string'?d:(d.variant||d.name.split('_').at(-1));
  const stop=[-.104,.709,.945], radius=.110;
  function get(d,f,air=false) {
    const id=kind(d), slip=id==='Near'||id==='Cancel';
    const step=s(f,12,47),x=mix(-.063,stop[0],step);
    const y=air?1.284:stop[1];
    if(slip) {
      if(id==='Near') {
        const az=mix(-.074,.744,s(f,24,114)),r=.997+.163*s(f,13,44)-.141*s(f,65,114);
        return [Math.sin(az)*r,y,Math.cos(az)*r];
      }
      const az=mix(-.066,-1.487,s(f,29,128)),r=.997+.22*s(f,14,48)+.219*s(f,66,127);
      return [Math.sin(az)*r,y,Math.cos(az)*r];
    }
    const retreat=.997+.219*step+.797*s(f,39,124);
    const pull=s(f,130,162);
    const slide=id==='Miss'?(air?s(f,162,204):s(f,296,319)):0;
    const airStop=air && id==='Miss'?.926:stop[1];
    return [x-slide*(air?.912:.735),mix(y,airStop,pull),mix(retreat,stop[2],pull)+slide*(air?.12:.11)];
  }
  function hits(d,air=false) {
    const id=kind(d);
    if(id==='Hit')return [null,238,313];
    if(id==='Miss'&&!air)return [null,238,null];
    return [null,null,null];
  }
  host.TitanSnarePath={get,hits,radius,stop};
  if(typeof module!=='undefined'&&module.exports)module.exports=host.TitanSnarePath;
})(typeof window!=='undefined'?window:globalThis);

'use strict';
// P2-05. The film and offline viewer evaluate cues from clip time, even when scrubbed backwards.
window.createSnareFX=function(T,scene,model,timing,{viewer=false}={}){
 const pi=Math.PI,tau=2*pi,rad=pi/180,V=(...p)=>new T.Vector3(...p);
 const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),S=(f,a,b)=>smooth((f-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
 let seed=74593;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const group=(scene,n)=>{const o=new T.Group();scene.add(o);o.name=n;return o};
 const mesh=(g,geometry,mat,order=0)=>{const o=new T.Mesh(geometry,mat);o.renderOrder=order;o.frustumCulled=false;g.add(o);return o};
 const glowBlend=viewer?1:2;
 const direct=(color,opts={})=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,side:2,blending:glowBlend,...opts});
 const cube=new T.BoxGeometry(),square=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,36,20);
 const root=group(scene,'P2–05 · spatial snare'),guide=group(root,'Pull cone and cleave'),reticle=group(root,'Player marker'),lines=group(root,'Palm strands'),wake=group(root,'Active blade wake');
 const spot=document.createElement('canvas');spot.width=spot.height=160;
 const pen=spot.getContext('2d'),gradient=pen.createRadialGradient(80,80,0,80,80,80);
 for(const [k,v] of [[0,1],[.055,.85],[.16,.47],[.38,.16],[.76,.026],[1,0]])gradient.addColorStop(k,'rgba(255,255,255,'+v+')');
 pen.fillStyle=gradient;pen.fillRect(0,0,160,160);
 const spark=new T.CanvasTexture(spot);
 function glint(parent,color){
   const mat=direct(color,{map:spark});
   mat.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>',
    'vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*length(modelMatrix[0].xyz);mvPosition.z+=0.002;gl_Position=projectionMatrix*mvPosition;');
   const m=mesh(parent,square,mat,17);
   return (p,r,v)=>{m.visible=v>.001;if(m.visible){m.position.copy(p);m.scale.setScalar(r);mat.opacity=v}};
 }
 const tube=new T.CylinderGeometry(.5,.5,1,40,1,true);
 function cord(parent,mat,order=12){
   const o=mesh(parent,tube,mat,order);
   const axis=V(0,1,0);
   return (a,b,r)=>{o.position.copy(a).lerp(b,.5);const d=b.clone().sub(a);o.scale.set(r,Math.max(d.length(),1e-6),r);o.quaternion.setFromUnitVectors(axis,d.normalize())};
 }
 function custom(values,source,opts={}){
   const uniforms=Object.fromEntries(Object.entries(values).map(([n,value])=>[n,{value}]));
   return new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:glowBlend,side:2,toneMapped:false,
     vertexShader:'varying vec3 obj;varying vec3 eye;void main(){obj=position;vec4 p=modelViewMatrix*vec4(position,1.);eye=(vec4(-p.xyz,0.)*modelViewMatrix).xyz;gl_Position=projectionMatrix*p;}',
     fragmentShader:'varying vec3 obj;varying vec3 eye;\n'+Object.keys(uniforms).map(n=>'uniform float '+n+';').join('\n')+'\n'+source,...opts});
 }
 const set=(obj,values)=>{for(const [n,v] of Object.entries(values))obj.material.uniforms[n].value=v};
 // Ground fan and elevation edges use the same literal cutoffs as the timing sheet.
 const config={near:.48,far:2.4,half:27*rad,low:.3,high:1.55};
 const fan=mesh(guide,square,custom({power:0,t:0,h:config.half,nearR:config.near,farR:config.far},`
  float stripe(float x,float w){return 1.-smoothstep(w,w+max(.001,.68*fwidth(x)),abs(x));}
  void main(){
    vec2 p=vec2(obj.x,-obj.y)*vec2(2.38,2.5)+vec2(0,1.25);
    float r=length(p),a=abs(atan(p.x,p.y)),edge=r*(h-a);
    float d=min(edge,min(r-nearR,farR-r));
    if(d<-.057)discard;
    float rim=stripe(d,.004)*.72+exp(-abs(d)*70.)*.43;
    float grid=step(.71,fract((a+.025)*33.))*stripe(r-farR+.044,.015);
    float scan=1.-smoothstep(.002,.12,abs(fract((r-.045*t)*.64)-.5));
    float chevron=(.96+.04*cos(t))*stripe(fract(r/.43+t*.044-abs(p.x)*2.8)-.46,.026)*(1.-smoothstep(.044,.109,abs(p.x)));
    vec3 c=mix(vec3(.07,.28,.84),vec3(.38,.87,1.),min(1.,rim+chevron+grid));
    float alpha=power*(rim+step(0.,d)*(.16+.11*scan+.62*chevron+.45*grid));
    gl_FragColor=vec4(c,min(1.,alpha));
  }`,{blending:1}),3);
 fan.rotation.x=-pi/2;fan.position.set(0,.004,1.25);fan.scale.set(2.38,2.5,1);
 const gates=group(guide,'Vertical gates');
 for(const sign of [-1,1]){
   const gate=mesh(gates,square,custom({power:0},`
    void main(){
      vec2 p=2.*abs(obj.xy); float u=.35+1.7*abs(obj.y);
      float rim=p.x>.98?.54:0.;
      float a=(.66+.34*step(.055,fract(obj.x*27.)))*(exp(-(1.-p.y)*180.)+.25*exp(-(1.-p.y)*18.));
      gl_FragColor=vec4(.21,.64,1.,power*(a*(.36+.12*u)+rim*.31+.028));
    }`),4);
   const yaw=config.half*sign,r=(config.near+config.far)*.5;
   gate.position.set(Math.sin(yaw)*r,(config.low+config.high)*.5,Math.cos(yaw)*r);
   gate.scale.set(config.far-config.near,config.high-config.low,1);gate.rotation.y=yaw-pi/2;
 }
 const strike=mesh(guide,square,custom({power:0,t:0},`
   void main(){
     vec2 p=vec2(obj.x,-obj.y)*vec2(.64,1.20);
     float d=min(.166-abs(p.x),.495-abs(p.y));
     float outline=1.-smoothstep(.005,.008+fwidth(d),abs(d));
     float lines=step(.56,fract((p.x-p.y)*18.));
     float glint=exp(-abs(p.x)*155.);
     float fill=step(0.,d)*(.16+.08*lines+.08*max(0.,sin(t*.57))+.45*glint);
     vec3 c=mix(vec3(1.,.24,.053),vec3(1.,.84,.55),min(1.,outline+.4*glint));
     gl_FragColor=vec4(c,power*min(1.,fill+.86*outline+.49*exp(-abs(d)*47.)));
   }`,{blending:1}),4);
 strike.position.set(-.052,.006,.83);strike.scale.set(.64,1.20,1);strike.rotation.x=-pi/2;
 const sample=(arr,f)=>{const t=Math.max(0,Math.min(arr.length-1,f)),j=Math.floor(t);return V(...arr[j]).lerp(V(...arr[Math.ceil(t)]),t-j)};
 // A treatment for the powered palm separate from the mark on the blue stone.
 const blue=glint(root,0x278cff),white=glint(root,0xceffff),flash=glint(root,0xccf7ff);
 const shine=new T.PointLight(0x4087ff,0,.66,1.8);root.add(shine);
 const knots=group(root,'Palm seals');
 const coils=[];
 for(let j=0;j<2;j++) for(let i=0;i<3;i++){
   const q=mesh(knots,new T.RingGeometry(.076+.016*j,.080+.014*j,33,1,i*tau/3,1.69),
     direct(j?0x74dfff:0xc6f5ff),13);coils.push(q);
 }
 const xyz=V(0,0,1);
 // Each filament has a physical core and a soft edge; inward ticks move toward the hand.
 function strand(i){
   const o=group(lines,'Filament '+i);
   const core=direct(i===1?0xeaffff:0x71eaff);
   // Integrate four superposed radial profiles in one pass through a tube. The
   // profile is evaluated perpendicular to the tube axis to stay soft at oblique angles.
   const glow=custom({amp:0},`
     void main(){
       float d=abs(2.*(obj.x*eye.z-obj.z*eye.x))/max(1.e-6,length(eye.xz));
       float fade=smoothstep(0.,.036,.5-abs(obj.y));
       float a=.36*exp(-d*d*3.)+.29*exp(-d*d*6.)+.23*exp(-d*d*12.)+.12*exp(-d*d*24.);
       gl_FragColor=vec4(.096,.437,1.,amp*fade*a*(1.-smoothstep(.74,1.,d)));
     }`);
   glow.vertexShader=glow.vertexShader.replace('vec4(-p.xyz,0.)','vec4(projectionMatrix[2][3]==0.?vec3(0.,0.,1.):-p.xyz,0.)');
   const rod=cord(o,core,13),bloom=cord(o,glow,12);
   const beads=Array.from({length:5},(_,j)=>cord(o,direct(0xb4faff),15));
   const tip=glint(o,0x3a94ff);
   return (a,b,t,power,w)=>{
    o.visible=power>0;
    if(!o.visible)return;
    core.opacity=power;glow.uniforms.amp.value=power*.63;
    rod(a,b,w);bloom(a,b,w*4.5);
    tip(b,.28,power*.54);
    for(const [j,line] of beads.entries()){
      const k=(j*.2-.026*t+31+i*.083)%1;
      line(a.clone().lerp(b,k),a.clone().lerp(b,Math.min(1,k+.034)),.009*w/.0054);
    }
   }
 }
 const rays=[0,1,2].map(strand);
 const shards=Array.from({length:36},(_,i)=>{
   const o=mesh(root,cube,direct([0x63ccff,0xe6ffff,0x3896ff][i%3]),12);
   const a=random()*tau,t=random()*1.32-.66;
   return {o,i,v:V(Math.cos(a),t,Math.sin(a)).normalize(),w:.57+.43*random()};
 });
 const gold=direct(0xffeabd,{blending:1}),sun=direct(0xffbc53,{blending:1}),hot=glint(reticle,0xffb836);
 const player=group(reticle,'Target sphere'),radius=window.TitanSnarePath.radius;
 const pad=mesh(reticle,new T.RingGeometry(.146,.155,64),sun,10);pad.rotation.x=-pi/2;
 const pad2=mesh(reticle,new T.RingGeometry(.17,.173,64),gold,11);pad2.rotation.x=-pi/2;
 const stem=mesh(reticle,cube,sun,10),center=mesh(player,orb,gold,14);center.scale.setScalar(.021);
 for (let j=0;j<3;j++){
   const g=mesh(player,new T.RingGeometry(radius-.006,radius,56),j===0?gold:sun,12);
   if(j===1)g.rotation.x=pi/2;
   if(j===2)g.rotation.y=pi/2;
 }
 const bind=group(reticle,'Snared');
 const chain=Array.from({length:2},(_,j)=>mesh(bind,new T.RingGeometry(.122,.128,52,1,j*pi,2.65),direct(0x76cfff),14));
 const win=mesh(reticle,new T.RingGeometry(.122,.126,56),direct(0xe5ffff),14);
 const burst=glint(root,0xffcf75),rim=glint(root,0xfff6ec);
 // Reconstruct an actual ruled surface in world coordinates from the active sword end.
 const steps=26,geom=new T.PlaneGeometry(1,1,1,steps),pos=geom.getAttribute('position');
 const trailMat=new T.ShaderMaterial({uniforms:{strength:{value:0}},side:2,blending:glowBlend,transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
     varying vec2 p;uniform float strength;
     void main(){
       float u=p.x,v=p.y;
       float blade=pow(u,3.)*.48+exp(-abs(u-.973)*95.)*.81+.55*exp(-abs(u-.79)*130.);
       float stroke=pow(v,1.18)*smoothstep(.0,.19,u);
       vec3 c=mix(vec3(.75,.49,.24),vec3(1.,.937,.83),smoothstep(.34,1.,u));
       gl_FragColor=vec4(c,min(1.,strength*stroke*(blade+.046)));
     }`});
 const sail=mesh(wake,geom,trailMat,9);
 const sparks=Array.from({length:24},(_,j)=>{
   const o=mesh(wake,cube,direct(j%2?0xfff7e5:0xffb349),15);
   const a=random()*tau,w=.47+.53*random();
   return {o,v:V(Math.cos(a),random()*1.12-.16,Math.sin(a)).normalize(),w}
 });
 const data=timing.branches;
 const map=Object.fromEntries(Object.entries(data).map(([k,d])=>[d.name,k]));
 function target(d,f,airborne=false){return V(...window.TitanSnarePath.get(d,f,airborne))}
 function attack(d,f,airborne){
   const index=d.windows.findIndex(([s,e])=>f>=s-4&&f<e+9);
   sail.visible=index>=0;
   if(sail.visible){
     const [lo,hi]=d.windows[index];
     const side=index===1?d.tipL:d.tipR,edge=Math.min(f,hi+2);
     const factor=S(f,lo-4,lo)*(1-S(f,hi,hi+9));
     for(let j=0;j<=steps;j++){
       const a=Math.max(lo-4,lerp(edge,edge-7,j/steps)),b=sample(side,a),c=sample(d.center,a);
       c.lerp(b,.31);pos.setXYZ(j*2,c.x,c.y,c.z);pos.setXYZ(j*2+1,b.x,b.y,b.z);
     }
     pos.needsUpdate=true;trailMat.uniforms.strength.value=factor*.78;
   }
   const activeHits=window.TitanSnarePath.hits(d,airborne);
   const hit=activeHits.find(x=>Number.isFinite(x)&&x<=f&&f<x+14);
   const slam=d.windows[2]?.[1]-1,ground=Number.isFinite(slam)&&!Number.isFinite(activeHits[2])&&hit==null&&f>=slam&&f<slam+14;
   const t=ground?f-slam:f-hit,active=ground||hit!=null;
   const dst=ground?sample(d.tipR,slam):hit!=null?target(d,hit,airborne):V();
   if(ground)dst.y=Math.max(.014,dst.y);
   const energy=active?1-S(t,0,8):0;
   burst(dst,.75,energy*.84);rim(dst,.29,energy);
   for(const {o,v,w} of sparks){
     const u=clamp(t/(w*14));
     o.visible=active&&u<1;
     if(!o.visible)continue;
     o.position.copy(dst).addScaledVector(v,.395*w*u);
     o.position.y-=u*u*.092;
     o.visible=o.position.y>.008;
     o.quaternion.setFromUnitVectors(xyz,v);
     o.scale.set(.004,.004,.06*w*(1-u));
     o.material.opacity=1-S(u,.23,1);
   }
 }
 function hide(){root.visible=false;shine.intensity=0}
 function update(tag,f,options={}){
   const key=map[tag]||tag,d=data[key];if(!d){hide();return}
   root.visible=true;
   const air=!!options.airborne,A=target(d,f,air),P=sample(d.palm,f);
   const grabbed=Number.isFinite(d.release),cut=grabbed?d.release:130;
   const wakePower=S(f,94,108),locked=grabbed&&f>=130&&f<cut;
   const heat=f<cut?wakePower:0,age=f-cut,breaking=age>=0?1-S(age,0,14):0;
   const cone=f>=130?0:wakePower;
   fan.visible=gates.visible=cone>0;guide.visible=reticle.visible=true;
   set(fan,{power:cone,t:f});for(const wall of gates.children)set(wall,{power:cone});
   const lock=Number.isFinite(d.lock)&&f>=d.lock&&f<d.windows[2][1]+8;
   strike.visible=lock;
   if(lock)set(strike,{t:f-d.lock,power:1-S(f,d.windows[2][1],d.windows[2][1]+8)});
   player.position.copy(A);stem.position.set(A.x,(A.y-radius)/2,A.z);stem.scale.set(.004,Math.max(0,A.y-radius),.004);
   pad.position.set(A.x,.006,A.z);pad2.position.set(A.x,.0065,A.z);
   const cue=S(f,-1,9)*(1-S(f,d.end-18,d.end));
   gold.opacity=cue*.98;sun.opacity=cue*.84;
   hot(A,.48,cue*.26);
   bind.visible=locked;bind.position.copy(A);bind.rotation.set(f*.058,.19,f*-.047);
   win.visible=grabbed&&age>=0&&age<12;
   if(win.visible){win.position.copy(A);win.scale.setScalar(1+age*.165);win.material.opacity=breaking}
   const emit=P.clone().add(V(0,0,.012));
   blue(emit,.49,heat*.86+breaking*.39);white(emit,.16,heat*.91);
   flash(grabbed?A:emit,.44,breaking*.78);
   shine.position.copy(emit).add(V(0,0,.089));shine.intensity=.04*heat+.027*breaking;
   knots.visible=heat>.001;knots.position.copy(emit);
   knots.quaternion.setFromUnitVectors(xyz,(locked?A:V(0,.735,2.013)).clone().sub(emit).normalize());
   knots.scale.setScalar(.58+.46*wakePower+.073*Math.sin(f*.29));
   for(const [j,o]of coils.entries()){o.material.opacity=heat*(j<3?.87:.51);o.rotation.z=f*(j<3?.067:-.052)}
   lines.visible=heat>.001;
   if(lines.visible){
     const D=V(.0,P.y,2.26);
     const width=locked?.045:.87*wakePower;
     for(const [i,line]of rays.entries()){
       const j=i-1,head=emit.clone().add(V(j*.018,j*.012,.022));
       const end=locked?A.clone().add(V(j*width,-j*.054,0)):head.clone().lerp(D.clone().add(V(j*width,0,-Math.abs(j)*.23)),wakePower);
       const power=heat*(locked?(i===1?1:.76):(i===1?.46:.59));
       line(head,end,f,power,locked?(i===1?.012:.0048):.0031);
     }
   }
   // After the release frame no geometry bridges the two endpoints.
   for(const {o,i,v,w} of shards){
     const u=clamp(age/(19*w));
     o.visible=u<1&&age>=0;
     if(!o.visible)continue;
     o.position.copy(grabbed&&i%2===1?target(d,cut,air):sample(d.palm,cut)).addScaledVector(v,w*(.074+u*.315));
     o.position.y-=u*u*.135;
     o.quaternion.setFromUnitVectors(xyz,v);o.scale.set(.004,.006,.054*w*(1-u));o.material.opacity=(1-S(u,.12,1))*.93;
   }
   attack(d,f,air);
 }
 hide();
 return {update,hide,root,guide,reticle,target,lines,wake,fan,strike,player,bind};
};

// P2-06. Gold marker trajectories in metres; distinguish knockback from steering.
(function(host){
 'use strict';
 const clamp=x=>Math.max(0,Math.min(1,x));
 const smooth=(f,a,b)=>{const t=clamp((f-a)/(b-a));return t*t*(3-2*t)};
 const n=Math.hypot(.56,.83),radius=.110;
 const kind=d=>typeof d==='string'?d:(d.variant||d.name.split('_').at(-1));
 const zones={
  Ground:{origin:[-.142,0,2.894],u:[1,0,0],v:[0,0,-1],w:[0,1,0],radius:.72,halfLength:.72,halfWidth:.72,halfDepth:.15},
  Air:{origin:[-.080,1.480,2.350],u:[0,-.56/n,.83/n],v:[0,-.83/n,-.56/n],w:[1,0,0],radius:.32,halfLength:.78,halfWidth:.32,halfDepth:.390}
 };
 const zone=d=>zones[kind(d)];
 const hits=(d,returning=false)=>{const air=kind(d)==='Air';return returning?[null,d.detonate||(air?206:246)]:[d.impact||(air?146:160),null]};
 function get(d,f,returning=false) {
   const s=(a,b)=>smooth(f,a,b);
   if(kind(d)==='Ground'){
     if(returning){
       const out=s(134,160),back=s(196,234),recoil=s(246,257);
       return [-.048+.77*out-.58*back+.236*recoil,.176+.105*Math.sin(recoil*Math.PI),3.012+.29*out+.04*back+.198*recoil]
     }
     const kick=s(160,170),exit=s(180,228);
     return [-.048+.105*kick+.637*exit,.176+.117*Math.sin(kick*Math.PI),3.012+.152*kick+.28*exit]
   }
   if(returning){
     const out=s(134,147),back=s(163,197),recoil=s(206,217);
     return [-.013+.686*out-.712*back+.411*recoil,1.480+.028*out+.17*back+.121*recoil,2.427+.045*out-.313*back+.069*recoil]
   }
   const kick=1-(1-clamp((f-146)/6))**2,exit=s(165,194);
   return [-.013+.367*kick+.508*exit,1.48+.04*kick+.052*exit,2.427+.067*kick+.07*exit]
 }
 host.BurstPath=host.TitanBurstPath={get,hits,zone,kind,radius};
 if(typeof module!=='undefined'&&module.exports)module.exports=host.BurstPath;
})(typeof window!=='undefined'?window:globalThis);



'use strict';
// P2-06. The film and offline viewer evaluate cues from clip time, even when scrubbed backwards.
window.createBurstFX=function(T,scene,model,timing,{viewer=false}={}){
 const pi=Math.PI,tau=2*pi,rad=pi/180,V=(...p)=>new T.Vector3(...p);
 const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>(t=clamp(t),t*t*(3-2*t)),S=(f,a,b)=>smooth((f-a)/(b-a)),lerp=(a,b,t)=>a+(b-a)*t;
 let seed=74593;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const group=(scene,n)=>{const o=new T.Group();scene.add(o);o.name=n;return o};
 const mesh=(g,geometry,mat,order=0)=>{const o=new T.Mesh(geometry,mat);o.renderOrder=order;o.frustumCulled=false;g.add(o);return o};
 const glowBlend=viewer?1:2;
 const direct=(color,opts={})=>new T.MeshBasicMaterial({color,toneMapped:false,transparent:true,depthWrite:false,side:2,blending:glowBlend,...opts});
 const cube=new T.BoxGeometry(),square=new T.PlaneGeometry(),orb=new T.SphereGeometry(1,36,20);
 const root=group(scene,'P2–06 · delayed meteor'),guide=group(root,'Fixed location'),reticle=group(root,'Player marker'),wake=group(root,'Blade trail');
 const spot=document.createElement('canvas');spot.width=spot.height=160;
 const pen=spot.getContext('2d'),gradient=pen.createRadialGradient(80,80,0,80,80,80);
 for(const [k,v] of [[0,1],[.055,.85],[.16,.47],[.38,.16],[.76,.026],[1,0]])gradient.addColorStop(k,'rgba(255,255,255,'+v+')');
 pen.fillStyle=gradient;pen.fillRect(0,0,160,160);
 const spark=new T.CanvasTexture(spot);
 function glint(parent,color){
   const mat=direct(color,{map:spark});
   mat.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>',
    'vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*length(modelMatrix[0].xyz);mvPosition.z+=0.002;gl_Position=projectionMatrix*mvPosition;');
   const m=mesh(parent,square,mat,17);
   return (p,r,v)=>{m.visible=v>.001;if(m.visible){m.position.copy(p);m.scale.setScalar(r);mat.opacity=v}};
 }
 const tube=new T.CylinderGeometry(.5,.5,1,40,1,true);
 function cord(parent,mat,order=12){
   const o=mesh(parent,tube,mat,order);
   const axis=V(0,1,0);
   return (a,b,r)=>{o.position.copy(a).lerp(b,.5);const d=b.clone().sub(a);o.scale.set(r,Math.max(d.length(),1e-6),r);o.quaternion.setFromUnitVectors(axis,d.normalize())};
 }
 const sample=(arr,f)=>{const t=Math.max(0,Math.min(arr.length-1,f)),j=Math.floor(t);return V(...arr[j]).lerp(V(...arr[Math.ceil(t)]),t-j)};

 const xyz=V(0,0,1);
 const path=window.BurstPath;
 const target=(d,f,returning=false)=>V(...path.get(d,f,returning));
 const gold=direct(0xffeabd,{blending:1}),sun=direct(0xffbc53,{blending:1}),hot=glint(reticle,0xffb836);
 const player=group(reticle,'Target sphere'),radius=path.radius;
 const pad=mesh(reticle,new T.RingGeometry(.146,.155,64),sun,10);pad.rotation.x=-pi/2;
 const pad2=mesh(reticle,new T.RingGeometry(.17,.173,64),gold,11);pad2.rotation.x=-pi/2;
 const stem=mesh(reticle,cube,sun,10),center=mesh(player,orb,gold,14);center.scale.setScalar(.021);
 for (let j=0;j<3;j++){
   const g=mesh(player,new T.RingGeometry(radius-.006,radius,56),j===0?gold:sun,12);
   if(j===1)g.rotation.x=pi/2;
   if(j===2)g.rotation.y=pi/2;
 }
 const burst=glint(root,0xffcf75),rim=glint(root,0xfff6ec);
 // Reconstruct an actual ruled surface in world coordinates from the active sword end.
 const steps=26,geom=new T.PlaneGeometry(1,1,1,steps),pos=geom.getAttribute('position');
 const trailMat=new T.ShaderMaterial({uniforms:{strength:{value:0}},side:2,blending:glowBlend,transparent:true,depthWrite:false,toneMapped:false,
   vertexShader:'varying vec2 p; void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
     varying vec2 p;uniform float strength;
     void main(){
       float u=p.x,v=p.y;
       float blade=pow(u,3.)*.48+exp(-abs(u-.973)*95.)*.81+.55*exp(-abs(u-.79)*130.);
       float stroke=pow(v,1.18)*smoothstep(.0,.19,u);
       vec3 c=mix(vec3(.62,.145,1.),vec3(1.,.87,1.),smoothstep(.34,1.,u));
       gl_FragColor=vec4(c,min(1.,strength*stroke*(blade+.046)));
     }`});
 const sail=mesh(wake,geom,trailMat,9);
 const sparks=Array.from({length:24},(_,j)=>{
   const o=mesh(wake,cube,direct(j%2?0xfff7e5:0xffb349),15);
   const a=random()*tau,w=.47+.53*random();
   return {o,v:V(Math.cos(a),random()*1.12-.16,Math.sin(a)).normalize(),w}
 });
 const data=timing.branches;
 const map=Object.fromEntries(Object.entries(data).map(([k,d])=>[d.name,k]));

 // A single, immutable fissure network per contact surface. The shader only varies
 // the visible reach, not the shape or location, so the cue stays reliable on seeks.
 function fractureMap(air){
   const a=document.createElement('canvas');a.width=a.height=1024;
   const g=a.getContext('2d');g.translate(512,512);g.scale(1,-1);g.lineJoin='round';g.lineCap='round';
   g.fillStyle='black';g.fillRect(-512,-512,1024,1024);
   function stroke(p,q,width){
     g.beginPath();g.moveTo(...p);g.lineTo(...q);
     for(const [scale,light] of [[12,.05],[7,.11],[3,.27],[1.26,.72],[.55,.99]]){
       g.strokeStyle='rgba(255,255,255,'+light+')';g.lineWidth=Math.max(.82,width*scale);g.stroke();
     }
   }
   function arm(p,end,n,thick,disorder,depth){
     let last=p;
     const dx=(end[0]-p[0])/n,dy=(end[1]-p[1])/n;
     for(let k=1;k<=n;k++){
       const t=k/n,j=k===n?0:(random()-.5)*disorder;
       const q=[p[0]+dx*k-dy*j,p[1]+dy*k+dx*j];
       stroke(last,q,thick*(1-.72*t));
       if(depth>0&&k>1&&k<n-1&&random()<.23){
         const spin=(.54+random()*.55)*(random()<.5?1:-1),length=1.5+random()*(n-k)*.82;
         arm(q,[q[0]+length*(dx*Math.cos(spin)-dy*Math.sin(spin)),q[1]+length*(dy*Math.cos(spin)+dx*Math.sin(spin))],Math.ceil(length*1.6),thick*.42,1,depth-1);
       }
       last=q;
     }
   }
   if(air){
     for(let side of [-1,1]){
       arm([0,0],[side*500,0],18,14,.85,1);
       for(let j=0;j<7;j++)arm([(j-3)*128+random()*61,0],[(j-3)*128+random()*200-100,side*(110+370*random())],8+Math.floor(random()*8),2+random()*5,1.1,1);
     }
   }else{
     for(let j=0;j<14;j++){
       const phi=(j+random()*.68)*tau/14,q=[Math.cos(phi),Math.sin(phi)],len=j%3?449+random()*59:245+random()*162;
       arm([0,0],q.map(v=>v*len),Math.ceil(len/41),5+random()*7,1.14,2);
     }
   }
   const texture=new T.CanvasTexture(a);
   texture.anisotropy=4;return texture;
 }
 const maps=[fractureMap(false),fractureMap(true)];
 function plate(){
   const plateMat=new T.ShaderMaterial({
     uniforms:{crack:{value:maps[0]},air:{value:0},age:{value:0},warning:{value:0},after:{value:0},charge:{value:0},burn:{value:0}},
     transparent:true,depthWrite:false,blending:glowBlend,side:2,toneMapped:false,
     vertexShader:'varying vec2 xy;void main(){xy=(uv*2.-1.)*1.10;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
     fragmentShader:`
       uniform sampler2D crack;
       varying vec2 xy;
       uniform float age,air,warning,after,charge,burn;
       float line(float x,float h){
         float w=clamp(fwidth(x)*.64,.0015,.07);
         return 1.-smoothstep(h,h+w,abs(x));
       }
       void main(){
         float u=abs(xy.x),v=abs(xy.y),d=mix(length(xy),max(u,v),air);
         if(d>1.075)discard;
         float inside=1.-smoothstep(.986,1.,d);
         float s=texture2D(crack,xy*.5+.5).r*inside;
         float r=mix(d,u*.44+v*.57,air);
         float a=atan(xy.y,xy.x);
         float spokes=mix(smoothstep(.1,.18,cos(6.*a)),step(.3,cos(12.*xy.x)),air);
         float boundary=line(d-.994,.0055)+.41*spokes*line(d-.945,.006);
         float aim=mix(line(d-.19,.006),line(v,.015)*(1.-smoothstep(.81,.96,u)),air);
         float spread=mix(d,u*.39+v*.52,air);
         float front=clamp((age+1.)/11.,0.,1.);
         float revealed=(1.-warning)*(1.-smoothstep(front,front+.19,spread));
         float web=s*revealed;
         float pulse=.6+.4*sin(charge*13.-r*7.);
         float rush=exp(-abs(r-1.+charge)*12.)*smoothstep(.0,.12,charge);
         float echo=after<0.?0.:max(0.,1.-after/17.);
         float crest=after<0.?0.:exp(-abs(r-min(1.,after*.14))*17.)*echo;
         vec3 low=vec3(.39,.05,.97),violet=vec3(.78,.32,1.),lilac=vec3(.96,.74,1.);
         vec3 pre=vec3(.81,.57,1.);
         vec3 lamp=mix(low,lilac,clamp(web*.86+burn*.7,0.,1.));
         float wash=warning*(.074*inside+.51*boundary+.78*aim);
         vec3 color=pre*wash;
         color+=violet*(.08+.028*pulse+.11*rush)*inside*(1.-warning);
         color+=mix(violet,lilac,charge)*boundary*(1.-warning)*(.56+.35*charge);
         color+=lamp*web*(.74+.28*pulse+.43*rush+burn*.92);
         color+=low*revealed*inside*(.27*rush+.45*burn);
         color+=lilac*(.35*crest+.54*burn*(1.-smoothstep(.05,.96,r)))*inside;
         color+=lilac*mix(0.,line(v,.012),air)*inside*revealed*(.8+.53*burn);
         float alpha=max(max(color.r,color.g),color.b);
         float fade=after<0.?1.:1.-smoothstep(1.,17.,after);
         gl_FragColor=vec4(clamp(color/max(.001,alpha),0.,1.),min(1.,alpha)*fade);
       }`
   });
   return mesh(guide,square,plateMat,8);
 }
 const scar=plate(),edges=group(guide,'Blade volume'),boxMat=direct(0xba82fa,{blending:1});
 const strips=Array.from({length:12},()=>cord(edges,boxMat,9));
 const blast=group(guide,'Release at original mark');
 const point=new T.PointLight(0xa531ff,0,1.9,1.8);blast.add(point);
 const violet=glint(blast,0x952dff),kernel=glint(blast,0xf9eaff),fist=glint(root,0xb948ff),fistCore=glint(root,0xffeeff);
 const jets=Array.from({length:76},(_,i)=>{
   const o=mesh(blast,cube,direct([0x7f36ff,0xb57aff,0xe6bcff,0xfdf2ff][i%4]),13);
   const angle=tau*(i+random())/76;
   return {o,a:Math.cos(angle),b:Math.sin(angle),rad:.22+.76*random(),speed:.46+random()*.5,off:random()>.5?-1:1,size:random()};
 });
 const rings=Array.from({length:3},(_,i)=>mesh(blast,new T.RingGeometry(.982,.999,96),direct([0xefdeff,0xc675ff,0x922bff][i]),12));
 function plane(d,f,air){
    const a=path.zone(d),O=V(...a.origin),U=V(...a.u),W=V(...a.w),V2=V(...a.v);
    const r=air?a.halfLength:a.radius,h=air?a.halfWidth:a.radius;
    const impact=d.impact,mark=d.mark,age=f-mark,after=f-d.detonate;
    const progress=clamp(age/(d.detonate-mark)),warn=f<mark?1:0;
    const burn=after<0?0:1-S(after,0,9);
    const place=O.clone().addScaledVector(W,air?0:.009);
    const factor=after<0?1:1-S(after,1,17);
    scar.visible=f>=d.lock&&after<17;
    const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(U,V2,W));
    if(scar.visible){
      scar.position.copy(place);scar.quaternion.copy(q);scar.scale.set(r*2.20,h*2.20,1);
      const u=scar.material.uniforms;
      for(const [k,v] of Object.entries({age,warning:warn,charge:progress,burn,after,air:+air,crack:maps[+air]}))u[k].value=v;
    }
    edges.visible=air&&scar.visible;
    if(edges.visible){
      const pt=(x,y,z)=>O.clone().addScaledVector(U,r*x).addScaledVector(V2,h*y).addScaledVector(W,a.halfDepth*z);
      let n=0;
      for(let j of [-1,1])for(let k of [-1,1]){
        strips[n++](pt(-1,j,k),pt(1,j,k),.0055);
        strips[n++](pt(j,-1,k),pt(j,1,k),.005);
        strips[n++](pt(j,k,-1),pt(j,k,1),.005);
      }
      boxMat.opacity=(.22+.09*progress)*factor;
    }
    blast.visible=after>=0&&after<26;
    point.intensity=burn*.33;
    if(!blast.visible)return;
    point.position.copy(O).addScaledVector(W,.20);
    violet(place,air?1.08:1.65,burn*.88);
    kernel(place,air?.47:.65,burn*.92);
    for(let i=0;i<3;i++){
      const rr=rings[i],t=clamp((after-i*1.85)/13);
      rr.visible=!air&&t>0&&t<1;
      if(rr.visible){
       rr.position.copy(place).addScaledVector(W,.025+.083*(i+1)*t);
       rr.scale.setScalar(r*(.35+.65*(1-(1-t)**3)));
       rr.quaternion.copy(q);rr.material.opacity=.82*(1-t*t);
      }
    }
    for(const {o,a:x,b:y,rad,speed,off,size} of jets){
      const t=clamp(after/(24*speed));
      o.visible=t<1;
      if(!o.visible)continue;
      const x0=air?x*rad*.92:x*rad*.46,y0=air?y*rad*.44:y*rad*.46;
      const j=air?off*(.08+t*.154):.01+(t-.84*t*t)*speed*1.72;
      const dir=U.clone().multiplyScalar(x*(air?.16:.64)).addScaledVector(V2,y*(air?.48:.64)).addScaledVector(W,air?off*.59:(1.-1.68*t)*1.35);
      o.position.copy(place).addScaledVector(U,(x0+t*x*(air?.08:.49))*r).addScaledVector(V2,(y0+t*y*(air?.44:.49))*h).addScaledVector(W,j);
      o.quaternion.setFromUnitVectors(xyz,dir.normalize());
      o.scale.set(.006+size*.012,.004+size*.004,(1-t)*(.055+.23*size)*speed);
      o.material.opacity=(1-S(t,.3,.97))*(.6+size*.38);
    }
 }
 function sword(d,f,returning){
   const spin=f>=82&&f<126,[begin,finish]=d.windows[0];
   const start=spin?82:begin-5,stop=spin?122:finish,extent=spin?8:5;
   sail.visible=f>=start&&f<stop+5;
   if(sail.visible){
     const edge=Math.min(f,stop+2);
     for(let j=0;j<=steps;j++){
       const a=Math.max(start,edge-extent*j/steps),b=sample(d.tipR,a),c=sample(d.center,a);
       c.lerp(b,.32);pos.setXYZ(j*2,c.x,c.y,c.z);pos.setXYZ(j*2+1,b.x,b.y,b.z);
     }
     pos.needsUpdate=true;
     trailMat.uniforms.strength.value=(1-S(f,stop-1,stop+5))*(spin?.58:.82);
   }
   const frame=path.hits(d,returning).find(n=>n!=null&&f>=n&&f<n+12),hit=frame!=null;
   const t=hit?f-frame:f-d.impact,dst=hit?target(d,frame,returning):V(...path.zone(d).origin);
   dst.y=Math.max(.01,dst.y);
   const energy=t<0||!hit?0:1-S(t,0,8);
   burst(dst,.78,energy*.92);rim(dst,.34,energy);
   for(const {o,v,w} of sparks){
     const u=clamp(t/(w*14));
     o.visible=hit&&t>=0&&u<1;
     if(!o.visible)continue;
     o.position.copy(dst).addScaledVector(v,.47*w*u);o.position.y-=u*u*.12;
     o.visible=o.position.y>.008;o.quaternion.setFromUnitVectors(xyz,v);
     o.scale.set(.005,.005,.08*w*(1-u));o.material.opacity=1-S(u,.23,1);
   }
 }
 function hide(){root.visible=false;point.intensity=0}
 function update(tag,f,opts={}){
   const k=map[tag]||tag,d=data[k];if(!d){hide();return}
   const returning=!!opts.returning,air=k==='Air';
   root.visible=guide.visible=reticle.visible=true;
   const A=target(d,f,returning),P=sample(d.palm,f);
   const cue=S(f,-1,9)*(1-S(f,d.end-18,d.end));
   player.position.copy(A);stem.position.set(A.x,(A.y-radius)/2,A.z);stem.scale.set(.004,Math.max(.001,A.y-radius),.004);
   pad.position.set(A.x,.006,A.z);pad2.position.set(A.x,.0065,A.z);gold.opacity=cue*.98;sun.opacity=cue*.84;
   hot(A,.48,cue*.26);
   const heat=S(f,d.detonate-20,d.detonate)*(1-S(f,d.detonate,d.detonate+9));
   fist(P,.43,.64*heat);fistCore(P,.17,.69*heat);
   plane(d,f,air);sword(d,f,returning);
 }
 hide();
 return {update,hide,root,guide,reticle,scar,blast,wake,player,target,edges};
};

'use strict';
// Same deterministic cues for frame stepping, video and animation-event checks.
(function(root){
const clamp=x=>Math.max(0,Math.min(1,x)),S=(f,a,b)=>{let x=clamp((f-a)/(b-a));return x*x*(3-2*x)};
const lerp=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
const point=(xs,f)=>{f=Math.max(0,Math.min(xs.length-1,f));return lerp(xs[Math.floor(f)],xs[Math.ceil(f)],f%1)};
const table=[
 ['RiposteQuiet','hold','收剑','停火绕侧','队友攻击不供能，绕过剑盘再开火。'],
 ['RiposteFire','dodge','出炮','蓄能后横移','等左掌方向固定，向炮线外横移。'],
 ['RiposteFire','hit','吃炮','锁线后停留','储能仍在，剑停下后还有一炮。'],
 ['RiposteBreak','break','破防','满能破防','最后一轮打破耐久，储能随即清零。'],
 ['RelayFire','dodge','横移','三圈后侧闪','让出口先转定，再横移出炮线。'],
 ['RelayFire','hit','正中','留在原位','门框不是弱点，球出门后已无法击破。'],
 ['RelayFire','wall','撞墙','建筑拦截','先撞墙就从墙面爆开，远离撞击位置。'],
 ['RelayCrack1','first','首圈','首圈破球','胸口炮直击球心，第一圈就能打断。'],
 ['RelayCrack2','second','次圈','次圈破球','手心炮进度保留，第二圈补足四发。'],
 ['RelayCrack3','last','末圈','转门前击破','最后一次露核，在转门前完成击破。'],
 ['PincerSeal','run','横移','从圆心横移','两圈对齐就向侧方加速，越过边缘。'],
 ['PincerSeal','up','升高','只升高','上下共用同一个圆，升高仍在圈里。'],
 ['PincerSeal','down','快降','只快降','落地仍在圈里，应该先取消快降再横移。'],
 ['PincerCancel','cancel','撤圈','无出口撤圈','查不到可通行的圆边，取消夹击，直接召回。'],
 ['VerdictFall','left','集火','左闪后集火','冲过近侧边线，等剑气消失再集火。'],
 ['VerdictFall','right','修复','右闪后修复','越线后停火，四秒无伤后开始修复。'],
 ['VerdictFall','up','高空','只升高','竖门剑气贯通高低空，只升高仍会被击中。'],
 ['VerdictDefer','defer','暂缓','无路暂缓','两侧均被堵住，此时不消耗绝招。']
];
const routes=table.map(([code,id,short,label,tip])=>({code,id,short,label,tip,file:code+'_'+id}));
function options(d){return routes.filter(r=>r.code===d.code)}
function choose(d,id){const r=options(d);return r.find(x=>x.id===id)||r[0]}
const rad=.11;
function player(d,f,id){
 const {group:g,code:c}=d;
 if(g===7){
  if(id==='hold')return lerp([0,.84,2.28],[1.23,.805,.25],S(f,50,123));
  let x=id==='dodge'?.907*S(f,306,337):0;
  return [x,.86,2.65+(id==='hit'?.31*S(f,357,370):0)]
 }
 if(g===8)return [.09+(id==='dodge'?1.03*S(f,344,383):0),.87,3.33+(id==='hit'?.34*S(f,408,425):0)];
 if(g===9){
  let x=id==='run'?2.03*S(f,198,249):id==='cancel'?-.14:0;
  // At F252 the lower face of the solid centre grip is y=0.859271.
  // The sphere rises from ground level until its upper surface meets the grip.
  let y=id==='run'?.118:id==='up'?.118+.631265*S(f,198,250):id==='down'?1.38-1.26*S(f,196,243):.79;
  let a=(id==='up'||id==='down')?S(f,252,265):0;
  return [x,y-.18*a*(id==='up'),2.85+.24*a]
 }
 const dir=id==='left'?-1:id==='right'?1:0;
 return [-.045+dir*(.195+2.07*S(f,383,445)),.84+(id==='up'?1.99*S(f,378,446):0),4.15+(id==='up'?.38*S(f,468,489):0)]
}
function hitTime(d,id){
 if(d.group===7&&id==='hit')return 358;
 if(d.group===8&&id==='hit')return 409;
 if(d.group===9&&['up','down'].includes(id))return 252;
 if(d.group===10&&id==='up')return 468;
 return null
}
function ball(t,d,f){
 const a=t.tuning.relay;
 if(d.group!==8||f<144||d.break&&f>=d.break)return null;
 const u=(f-144)%60;
 if(u>=48||f>=312)return null;
 return [a.hub[0]+a.wide*(u/24-1),a.hub[1],a.hub[2]]
}
function ray(t,d,id){
 if(d.code==='RiposteFire')return {a:d.palm[338],b:player(d,302,id),launch:338,arrive:358,r:.066,wall:null};
 if(d.code==='RelayFire'){
  let v=t.tuning.relay;
  const a=[v.hub[0]-v.wide,v.hub[1],v.hub[2]];
  return {a,b:player(d,336,id),launch:387,arrive:409,r:.146,wall:id==='wall'?402:null}
 }
 return null
}
const along=(q,f)=>lerp(q.a,q.b,(f-q.launch)/(q.arrive-q.launch));
function bolts(d){
 if(d.group===8)return ({RelayCrack1:[174],RelayCrack2:[162,174,222,234],RelayCrack3:[174,234,294,306]})[d.code]||[];
 if(d.code==='RiposteQuiet')return [70,126];
 if(d.group===7)return d.hits.concat(d.break?[221]:[]);
 return []
}
function prompt(t,d,f,id){
 const k=d.code,m=d.group,b=d.break,a=d.opening[0],end=d.opening[1],q=ray(t,d,id),hit=hitTime(d,id);
 let title=d.keyframes.filter(x=>x[0]<=f).at(-1)[1],clock='',note=choose(d,id).tip;
 const left=(x)=>((Math.max(0,x-f)/60).toFixed(2))+' 秒';
 let charge=0;
 if(m===7){
  if(f>=42&&f<222&&!(b&&f>=b)){
   const n=d.hits.filter(x=>x<=f).length;title=n?'正面格挡　储能 '+n+' / 3':'正面格挡　未储能';
   if(id==='hold'&&f>=70)title='队友攻击　未储能';
   if(id==='hold'&&f>=124)title='绕至侧面　未储能';
  }
  if(k==='RiposteFire'&&f>=222&&f<302)title=f<272?'停止格挡　保留储能':'右臂让剑　左掌瞄准';
 }
 if(m===8){
  const n=d.hits.filter(x=>x<=f).length;
  charge=n;
  if(f>=144&&f<312&&(!b||f<b)){
   const i=Math.floor((f-144)/60)+1;
   const total=(k==='RelayCrack1'?4:1)*bolts(d).filter(v=>v<=f).length;
   title=ball(t,d,f)?'第 '+i+' 圈　'+(total?'破球 '+total+' / 4':'球心可击破'):'门内　弱点关闭';
  }
  if(b&&f>=b)title=f<b+36?'球心破裂　反噬':'中断恢复';
 }
 if(q&&f>=d.lock&&f<q.launch){title=m===7?'掌心锁定':'出口转定';clock='距开火 '+left(q.launch)}
 if(q&&f>=q.launch)title=q.wall&&f>=q.wall?'击中建筑':f<q.arrive?'沿原线发射':id==='hit'?'命中玩家':'已经避开';
 if(m===9&&d.lock!==null&&f>=d.lock&&f<252){title=f<234?'上下对齐':'双面合拢';clock='距夹击 '+left(252)}
 if(m===9&&d.lock!==null&&f>=252&&f<276)title=id==='run'?'已越过圆边':'夹击命中一次';
 if(m===10&&d.lock!==null){
  if(f>=370&&f<460){title='双边线锁定';clock='距落刀 '+left(460)}
  if(f>=460&&f<493)title=f<468?'巨刃出门':id==='up'?'高空仍在刃内':'已越过边线';
  if(f>=493)title=id==='right'?(f<733?'停火等待　'+left(733):'修复装甲　+'+Math.min(40,Math.floor((f+1-733)/3))):id==='left'?'侧向集火':'撑剑喘息';
 }
 if(a>=0&&f>=a&&f<end)clock='反击窗口 '+left(end);
 if(f>=d.end){title=k==='VerdictDefer'?'保留绝招':'恢复戒备';clock=''}
 return {title,clock,note,charge,hit,open:a>=0&&f>=a&&f<end};
}
const api={routes,options,choose,lerp,point,rad,player,hitTime,ball,ray,along,bolts,prompt,S};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FinalePath=api;
})(typeof window==='undefined'?globalThis:window);

'use strict';
// Shared real-time effect rig. All geometry is rebuilt from the sampled blade and frame, never from a previous render.
window.createFinaleFX=function(T,scene,model,timing,{viewer=false}={}){
 const clamp=x=>Math.max(0,Math.min(1,x));
 const path=window.FinalePath,S=path.S,pi=Math.PI,tau=2*pi,V=(...a)=>new T.Vector3(...a),Z=V(0,0,1),Y=V(0,1,0),X=V(1,0,0);
 const ice=0x36a5ff,cyan=0x87e9ff,plum=0x983aff,purple=0xc875ff,hot=0xffecff,gold=0xffbc53,cream=0xffedbd,safe=0x64f9d0;
 const wave=(f,a,b,c,d)=>S(f,a,b)*(1-S(f,c,d)),mix=(a,b,u)=>a+(b-a)*u,sample=(a,f)=>V(...path.point(a,f));
 const group=(p,n)=>{let o=new T.Group();o.name=n;p.add(o);return o};
 const root=group(scene,'第二阶段 · 剑与双石'),guide=group(root,'判定位置'),reticle=group(root,'玩家路线'),steel=group(root,'刀光');
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,28,16),disc=new T.PlaneGeometry(2,2),shaft=new T.CylinderGeometry(1,1,1,8,1,true);
 const rings=new Map(),pool=new Map();
 const dotcan=document.createElement('canvas');dotcan.width=dotcan.height=160;
 let pen=dotcan.getContext('2d'),gr=pen.createRadialGradient(80,80,0,80,80,80);
 for(let [k,v] of [[0,1],[.058,.91],[.18,.46],[.35,.148],[.68,.034],[1,0]])gr.addColorStop(k,'rgba(255,255,255,'+v+')');
 pen.fillStyle=gr;pen.fillRect(0,0,160,160);
 const sparkle=new T.CanvasTexture(dotcan);
 function use(parent,key,geometry,color,a,blend=true,order=10,bill=false){
  const id=parent.name+key+(blend?'A':'N');let list=pool.get(id);
  if(!list){list=[];list.cursor=0;pool.set(id,list)}
  let o=list[list.cursor++];
  if(!o){
   const material=new T.MeshBasicMaterial({color,side:2,toneMapped:false,blending:blend&&!viewer?2:1,transparent:true,depthWrite:false,map:bill?sparkle:null});
   material.forceSinglePass=bill||material.blending===T.AdditiveBlending;
   if(bill)material.onBeforeCompile=s=>s.vertexShader=s.vertexShader.replace('#include <project_vertex>','vec4 mvPosition=modelViewMatrix*vec4(0.,0.,0.,1.);mvPosition.xy+=position.xy*length(modelMatrix[0].xyz);mvPosition.z+=.001;gl_Position=projectionMatrix*mvPosition;');
   o=new T.Mesh(geometry,material);o.frustumCulled=false;parent.add(o);list.push(o)
  }
  o.renderOrder=order;o.visible=a>.001;o.material.color.setHex(color);o.material.opacity=Math.min(1,a);o.quaternion.identity();
  return o
 }
 const flash=(p,r,c,a,parent=guide)=>{if(a>.001){let o=use(parent,'glint',disc,c,a,true,17,true);o.position.copy(p);o.scale.setScalar(r)}};
 // 每条电弧仍用八面柱和独立 RGBA。分组按需扩展，普通透明路线仍单独排序。
 const rays=new Map(),transform=new T.Object3D(),rayColor=new T.Color();
 function rayBatch(parent){
  const size=128;
  let list=rays.get(parent);
  if(!list){list=[];rays.set(parent,list)}
  let batch=list.find(o=>o.count<size);
  if(!batch){
   const geo=shaft.clone();
   geo.setAttribute('color',new T.InstancedBufferAttribute(new Float32Array(size*4),4).setUsage(T.DynamicDrawUsage));
   batch=instances(parent,geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,
    transparent:true,toneMapped:false,depthWrite:false,blending:T.AdditiveBlending}),size,11);
   list.push(batch);
  }
  return batch;
 }
 function beam(p,q,r,c,a,parent=guide,blend=true){
  if(a<.001||r<1e-6)return;
  const dir=q.clone().sub(p),len=dir.length();if(len<.00001)return;
  const batch=blend&&!viewer?rayBatch(parent):null;
  const o=batch?transform:use(parent,'ray',shaft,c,a,blend,11);
  o.position.copy(p).lerp(q,.5);o.scale.set(r,len,r);o.quaternion.setFromUnitVectors(Y,dir.normalize());
  if(batch){
   rayColor.setHex(c);o.updateMatrix();
   batch.geometry.attributes.color.setXYZW(batch.count,rayColor.r,rayColor.g,rayColor.b,Math.min(1,a));
   batch.setMatrixAt(batch.count++,o.matrix);
  }
 }
 function bloom(p,r,c,a,parent=guide){
  if(a<.001)return;
  const o=use(parent,'sphere',sphere,c,a,true,13);o.position.copy(p);o.scale.setScalar(r)
 }
 function rim(p,n,r,c,a,dr=.018,parent=guide,plain=false){
  if(a<.001||r<.001)return;
  const k=Math.round(dr*1000);
  if(!rings.has(k))rings.set(k,new T.RingGeometry(Math.max(0,1-dr),1,92));
  const o=use(parent,'ring'+k,rings.get(k),c,a,!plain,10);o.position.copy(p);o.scale.setScalar(r);o.quaternion.setFromUnitVectors(Z,n)
 }
 function box(p,scale,c,a,parent=guide,blend=false){
  let o=use(parent,'block',cube,c,a,blend,5);o.position.copy(p);o.scale.copy(scale);return o
 }
 const gates=[];
 const portal=(p,n,r,a,clock,power=0,tier=0,cold=false)=>{
  if(a<=.001)return;
  let o=gates[gates.cursor++];
  if(!o){
   const m=new T.ShaderMaterial({transparent:true,toneMapped:false,depthWrite:false,blending:viewer?1:2,side:2,
    uniforms:{phase:{value:0},alpha:{value:1},tier:{value:0},power:{value:0},bare:{value:0}},
    vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`
     varying vec2 q;uniform float phase,alpha,tier,power,bare;
     float hash(vec2 p){return fract(sin(dot(p,vec2(83.4,125.8)))*43758.5453);}
     float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
       return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
     float rim(float x,float s){return exp(-s*abs(x));}
     void main(){
       vec2 v=q*1.17;float r=length(v),h=atan(v.y,v.x),tau=6.283185307;
       float u=fract(h/tau+.5);float t=phase*.043;
       float z=noise(v*4.+vec2(t,-t))*.6+noise(v*12.+vec2(-t,t*.6))*.4;
       float w=sin(8.*h+t+32.*r+6.*z)*.017;
       float pin=rim(r-1.,190.)+rim(r-.916,292.)*.65+rim(r-.819-w,155.)*.32;
       float fog=rim(r-.93-w,15.)*(.42+.6*z)+.085*smoothstep(.4,1.,r)*step(r,1.);
       float dust=pow(max(0.,sin(h*69.-t*3.+z*9.)),8.)*rim(r-.962,37.);
       float whirl=pow(max(0.,sin(5.*h+32.*r+t*2.+z*6.)),2.)*rim(r-.75,6.)*.25;
       float index=fract(u*3.+.75);
       float ticks=step(.71,fract(84.*u+t*.25))*rim(r-1.055,54.);
       float meter=step(mod(floor(3.*u+.75),3.)+.1,tier)*step(.04,index)*step(index,.96)*rim(r-1.104,81.);
       vec3 a=mix(vec3(.065,.46,1.),vec3(.69,.14,1.),power);
       vec3 col=mix(a,vec3(.84,.96,1.),min(1.,.75*pin+dust*.55));
       float fill=(.08+.18*z+.11*sin(49.*r-t+z*7.))*step(r,1.)*(1.-bare);
       float b=alpha*(pin+fog+dust+whirl+ticks*.56+fill);
       col=mix(col,vec3(1.,.77,.98),meter);gl_FragColor=vec4(col,min(1.,b+alpha*meter*1.5));
     }`});
   o=new T.Mesh(disc,m);o.frustumCulled=false;o.renderOrder=9;guide.add(o);gates.push(o);
  }
  const v=o.material.uniforms;v.phase.value=clock;v.power.value=power;v.tier.value=tier;v.alpha.value=a;v.bare.value=cold?1:0;
  o.visible=true;o.position.copy(p);o.quaternion.setFromUnitVectors(Z,n);o.scale.setScalar(1.17*r);
 };
 function crack(p,q,time,c,amount,a,segments=10,parent=guide){
  let last=p,dir=q.clone().sub(p);
  for(let i=1;i<=segments;i++){
   const s=i/segments,ph=i*541.33+time*.33,pt=p.clone().addScaledVector(dir,s);
   pt.addScaledVector(V(Math.sin(ph*1.7),Math.cos(ph*1.27),Math.sin(ph*.89)),Math.sin(s*pi)*amount*(.77+.22*Math.sin(ph)));
   beam(last,pt,Math.max(.002,amount*.098),c,a,parent);last=pt
  }
 }
 function burst(p,dt,c,rad=1,n=Y){
  if(dt<0||dt>22)return;
  let a=1-S(dt,0,21),t=1-(1-dt/22)**2;
  flash(p,.94*rad,c,a*.76);flash(p,.32*rad,hot,a*.56);bloom(p,(.046+.093*t)*rad,c,.21*a);
  rim(p,n,(.028+.57*t)*rad,c,a*.78,.024);
  for(let i=0;i<21;i++){
   let v=V(Math.cos(i*13.93),Math.cos(i*8.31+.32),Math.sin(i*13.93)).normalize().multiplyScalar(rad*(.25+.27*Math.sin(8.7*i)**2));
   const at=x=>{let h=p.clone().addScaledVector(v,x);h.y=Math.max(.008,h.y-.18*x*x*rad);return h};
   beam(at(Math.max(0,t-.145)),at(t),.0033*rad,i%4===1?hot:c,a*.97)
  }
 }
 // 四个固定方向的瞄准点共用一张贴图、一个程序和一次绘制。
 const pins=T.mergeGeometries([[1,0],[0,1],[-1,0],[0,-1]].map(([x,y])=>
   disc.clone().scale(.23,.23,1).translate(x*.91,y*.91,0)));
 use(reticle,'pin',pins,cream,0,false,29,true);
 use(reticle,'glint',disc,gold,0,true,17,true);
 rayBatch(guide);
 function actor(p,d,f,id){
  let a=wave(f,-1,10,d.end-12,d.end),h=path.hitTime(d,id),hit=h!==null&&f>=h?1-S(f,h+6,h+21):0;
  let c=hit>.3?0xff7043:gold;
  for(const n of [X,Y,Z])rim(p,n,path.rad,c,a*.86,.046,reticle,true);
  bloom(p,.032,cream,a,reticle);flash(p,.29,c,.8*a,reticle);
  if(a>.01){
   const n=use(reticle,'marker',disc,c,a*.91,false,28,true);n.position.copy(p);n.scale.setScalar(.178);n.material.depthTest=false;
   const h=use(reticle,'pin',pins,cream,a*.941,false,29,true);
   h.position.copy(p);h.scale.setScalar(.152);h.material.depthTest=false;
  }
  rim(V(p.x,.008,p.z),Y,.159,c,.79*a,.046,reticle,true);
  beam(V(p.x,.006,p.z),V(p.x,p.y-.106,p.z),.0026,c,a*.54,reticle,false);
  if(h!==null)burst(p,f-h,0xff8d3a,.68);
 }
 function wall(p,width,height,depth,alpha=1){
  const a=alpha*.76;box(p,V(width,height,depth),0x162638,a);
  for(let i=0;i<=4;i++)box(V(p.x,p.y+height*(i/4-.5),p.z),V(width+.002,.009,depth+.002),0x95acbc,.71*a);
  for(let x of [-1,1])for(let z of [-1,1])box(V(p.x+x*width/2,p.y,p.z+z*depth/2),V(.014,height,.014),0xacc3d1,a)
 }
 function bolt(a,b,t,c,charged=false){
  if(t<-14||t>10)return;
  let x=clamp((14+t)/14),w=1-S(t,0,4),r=charged?.013:.005;
  const p=a.clone().lerp(b,x);
  beam(a.clone().lerp(b,Math.max(0,x-(charged?.91:.18))),p,r,c,w);
  flash(p,charged?.24:.12,cream,w);
  if(t>=0)burst(b,t,charged?cream:c,charged?.56:.33)
 }
 function arrow(p,sign,s,a,c=safe){
  const l=p.clone().addScaledVector(X,sign*s);
  beam(p,l,s*.024,c,a,guide,false);
  for(let k of [-1,1])beam(l,l.clone().add(V(-.27*sign*s,0,.23*k*s)),.032*s,c,a,guide,false)
 }
 function streak(d,f,start,end,scale,c){
  if(f<start||f>end+4)return;
  for(let k of ['tipL','tipR']){
   const p=sample(d[k],Math.min(f,end));
   flash(p,.105,c,.59,steel);
   let last=p;
   for(let i=1;i<=13;i++){
    const u=Math.max(start,f-i*.33),r=sample(d[k],u),a=(1-i/14)*(1-S(f,end,end+4));
    beam(last,r,.009*scale,c,.53*a,steel);last=r
   }
  }
 }
 function gun(d,f,id){
  const q=path.ray(timing,d,id);if(!q)return;
  const a=V(...q.a),b=V(...q.b),n=b.clone().sub(a).normalize(),orb=d.group===8;
  const to=t=>V(...path.along(q,t));
  let lock=wave(f,d.lock-4,d.lock,q.launch,q.launch+5),warm=wave(f,d.lock-16,q.launch,q.launch+1,q.launch+5);
  let end=q.wall||q.arrive+(id==='hit'?0:14),target=to(q.wall||q.arrive+6);
  if(lock>0){
   beam(a,target,.0045,purple,.94*lock);
   for(let side of [-1,1]){
    let cross=n.clone().cross(Y).normalize().multiplyScalar(q.r*side);
    beam(a.clone().add(cross),target.clone().add(cross),.002,hot,.48*lock)
   }
  }
  const muzzle=orb?a:sample(d.palm,f);
  flash(muzzle,.51,purple,warm,steel);flash(muzzle,.225,hot,warm,steel);
  rim(muzzle,n,.107+warm*.094,plum,warm*.89,.038,steel);
  if(f>=q.launch&&f<end){
   const p=to(f),h=to(Math.max(q.launch,f-3.2));
   beam(h,p,q.r*.34,purple,.87);beam(h,p,q.r*.09,hot,.95);
   bloom(p,q.r,plum,.76);bloom(p,q.r*.51,hot,.96);flash(p,q.r*4,purple,1);rim(p,n,q.r*1.1,hot,.9,.044)
  }
  if(id==='hit'||q.wall)burst(to(end),f-end,purple,orb?1.08:.78,n);
  if(q.wall){
   const p=to(q.wall);wall(V(p.x,.66,p.z+.095+q.r),1.02,1.32,.19,wave(f,0,12,q.wall+10,q.wall+34))
  }
 }
 function guardFx(d,f,id){
  const on=wave(f,41,43,220,222),center=sample(d.center,f);
  const n=V(0,0,1).applyQuaternion(new T.Quaternion().fromArray(d.bladeQ[Math.min(d.end,Math.floor(f))])).normalize();
  if(on>.001){
   rim(center,n,.706,purple,.62*on,.009,steel);rim(center,n,.701,plum,.054*on,1,steel);
   rim(center,n,.63,0xece1ff,.19*on,.005,steel);
  }
  streak(d,f,23,240,1.25,purple);
  const hand=sample(d.palm,f);
  const amount=d.hits.filter(h=>h<=f).length/3*(1-S(f,d.break||270,(d.break||270)+4));
  flash(hand,.39,purple,amount*.83,steel);
  for(let [i,t] of path.bolts(d).entries()){
   const m=sample(d.center,t).lerp(sample(i%2?d.tipL:d.tipR,t),.56);
   const p=id==='hold'?V(-.71,.58,2.52):V(...path.player(d,t-14,id));
   bolt(p,m,f-t,id==='hold'?cyan:gold,t===221);
   if(id!=='hold'&&f>=t&&f<t+14&&t!==221){
    const alpha=1-S(f,t+6,t+14);crack(m,hand,f,purple,.021,alpha,11,steel);flash(hand,.31,hot,alpha*.91,steel)
   }
  }
  if(id==='hold')for(let t of [143,163,184])bolt(V(...path.player(d,t-14,id)),sample(d.chest,t),f-t,gold);
  if(d.break)burst(sample(d.center,d.break),f-d.break,purple,.86,Z);
  gun(d,f,id)
 }

function relayFx(d,f,id){
   const s=timing.tuning.relay,c=V(...s.hub),a=c.clone().addScaledVector(X,-s.wide),b=c.clone().addScaledVector(X,s.wide);
   const tier=d.hits.filter(h=>h<=f).length,alive=d.break??400;
   const off=1-S(f,alive,alive+20),fa=wave(f,55,78,alive,alive+20),fb=wave(f,97,120,Math.min(312,alive),Math.min(336,alive+20));
   const n=X.clone();
   if(!d.break)n.applyQuaternion(new T.Quaternion().setFromUnitVectors(X,V(...path.ray(timing,d,id).b).sub(a).normalize()).slerp(new T.Quaternion(),1-S(f,312,336)));
   portal(a,n,.302*Math.min(1,fa*1.9),fa,f,0,tier);
   portal(b,X,.302*Math.min(1,fb*1.9),fb,-f,0,tier);
   const palm=sample(d.palm,f);
   let guideTo=f<92?a:f<310?b:a;
   if(f<alive){
    const g=wave(f,54,69,117,152)+wave(f,310,325,352,380);
    if(g>.01){beam(palm,guideTo,.0045,ice,.6*g,steel);crack(palm,guideTo,f,cyan,.027,g*.73,10,steel);flash(palm,.31,ice,g,steel)}
   }
   const v=path.ball(timing,d,f);
   const loft=wave(f,136,144,302,312)*off;
   if(loft>0)beam(a,b,.0015,cyan,.65*loft);
   if(v){
    const p=V(...v),e=wave((f-144)%60,-1,2,46,49);
    bloom(p,s.radius,plum,.37*e);bloom(p,s.radius*.46,hot,.69*e);
    flash(p,.273+tier*.022,purple,.62*e);
    rim(p,Z,s.radius,hot,.91*e,.051);rim(p,Y,s.radius*1.09,cyan,.91*e,.032);
    let last=p.clone();last.x=Math.max(a.x,last.x-.271);
    beam(last,p,.023,plum,.5*e);
   }
   for(let t of d.hits){
    let dt=f-t;
    if(dt>=-10&&dt<=12&&f<alive){
     const tip=sample(d.tipR,f),handle=sample(d.center,f),w=wave(dt,-10,-2,3,12);
     beam(handle,tip,.012,purple,w*.9,steel);
     crack(handle,tip,f,purple,.026,w*.96,11,steel);
     if(dt>=0)burst(c,dt,hot,.245,Z);
    }
   }
   for(let t of path.bolts(d)){
    const hit=path.ball(timing,{...d,break:null},t);
    if(!hit)continue;
    bolt(V(...path.player(d,t-14,id)),V(...hit),f-t,gold,id==='first')
   }
   if(d.break!==null){
    const t=d.break,p=V(...path.ball(timing,{...d,break:null},t));
    if(f>=t&&f<t+18){
     burst(p,f-t,purple,.95,Z);
     crack(p,palm,f,hot,.064,1-S(f,t+1,t+17),14);
     flash(palm,.45,plum,1-S(f,t+3,t+16))
    }
   }else{
    const flashIn=wave(f,312,336,386,389);
    if(flashIn>.001){bloom(a,.134,plum,.77*flashIn);flash(a,.73,purple,.82*flashIn)}
    gun(d,f,id)
   }
 }
 function pincerFx(d,f,id){
   const s=timing.tuning.pincer,r=s.radius,locked=d.lock!==null,seal=d.fire,off=locked?252:192;
   const c=sample(d.center,f),a=V(-.08,2.04,.161),b=V(0,2.265,2.85);
   const f1=wave(f,96,112,126,142),f2=wave(f,133,145,153,176);
   portal(a,Y,.87*f1,f1,f,0,0);portal(b,Y,.91*f2,f2,-f,0,0);
   // Hide the single blade only while it is between the two gate planes.
   if(f>=124&&f<146)hideBlade(true);
   const main=wave(f,144,165,off,off+12),close=locked?S(f,234,252):0;
   const ground=wave(f,158,188,off,off+(locked?8:14));
   const elevation=locked?mix(.029,.91,close):.029;
   const bottom=V(.45*(1-S(f,158,192)),.013,2.85+.34*(1-S(f,158,192)));
   if(ground>.001){
    const size=r*(.78+.22*S(f,158,192));
    portal(bottom,Y,size*.869,ground*.95,-f,0,0,true);
    rim(bottom,Y,size,hot,.86*ground,.008);
    rim(bottom,Y,size-.027,purple,.62*ground,.014);
    rim(bottom,Y,size,plum,.103*ground,1);
    if(locked){
     const p=V(0,elevation,2.85);
     if(close>.001){
       // Converge the outer cylinder first. A flat wave through its centre
       // would visibly hit the descending target before the common event.
       rim(p,Y,r,purple,.69*ground,.029);
       rim(p,Y,r*.913,plum,.38*ground,.05);
      for(let i=0;i<18;i++){
       const theta=i*tau/18,h=r*(.78+.17*Math.sin(i*41)**2);
       const pt=V(h*Math.cos(theta),.012,2.85+h*Math.sin(theta));
       const top=pt.clone();top.y=elevation;
       beam(pt,top,.009,purple,.5*ground);
       crack(pt,top,f+i,plum,.037,.72*ground,7)
      }
       if(f>=seal)portal(p,Y,r*.913,ground,f,1,0,true);
     }
     let a=wave(f,172,186,244,252);
     for(const sign of [-1,1]){
      arrow(V(sign*1.184,.023,2.85),sign,.768,a);
      arrow(V(sign*1.19,1.02,2.85),sign,.75,a*.8)
     }
    }
   }
   if(main>.001){
    const q=V(0,c.y,2.85);
    const radius=r*(.756+.244*S(f,158,192));
    rim(q,Y,radius,cyan,.924*main,.009);rim(q,Y,radius-.041,ice,.5*main,.014);
    rim(q,Y,radius,ice,main*.093,1);
    for(let sgn of [-1,1]){
     let edge=sample(sgn<0?d.tipL:d.tipR,f);
     let outer=q.clone().addScaledVector(edge.clone().sub(q).normalize(),radius);
     beam(edge,outer,.019,cyan,.78*main);flash(edge,.16,cyan,main)
    }
    if(locked&&f>=192)for(let j=0;j<8;j++){
     let angle=(j+.5)*pi/4;
     const p=V(r*Math.cos(angle),.012,2.85+r*Math.sin(angle)),high=p.clone();high.y=c.y;
     beam(p,high,.0025,ice,main*.41)
    }
   }
   let hand=sample(d.palm,f),power=wave(f,201,234,250,264);
   if(!locked)power=0;
   flash(hand,.4,plum,power,steel);
   if(power>0)crack(hand,V(.1,elevation,2.85-r*.94),f,purple,.038,power*.58,15);
   if(locked){
    burst(V(0,.91,2.85),f-seal,purple,1.77,Y);
    if(f>=seal&&f<seal+9){
     let a=1-S(f,seal,seal+9);
     rim(V(0,.91,2.85),Y,r,purple,a*.16,1);
     for(let i=0;i<9;i++)crack(V(0,.91,2.85),V(r*Math.cos(i*4.6),.91,2.85+r*Math.sin(i*4.6)),f,purple,.059,.69*a,20)
    }
   }else if(f>130&&f<235){
    let a=wave(f,130,154,203,235);
    for(let k of [-1,1]){
     wall(V(k*1.486,.35,2.85),.21,.70,3.15,.74*a);
     wall(V(0,.35,2.85+k*1.486),2.87,.70,.21,.74*a);
    }
   }
   streak(d,f,55,122,1,cyan);
   streak(d,f,146,d.r+53,1.3,cyan);
   const u=wave(f,d.r+9,d.r+27,d.r+50,d.r+69);
   if(u>.01){beam(sample(d.right,f),c,.003,ice,u*.64);flash(c,.33,cyan,u)}
 }

function verdictFx(d,f,id){
  const s=timing.tuning.verdict,r=s.halfWidth,x=s.centreX,ctr=V(x,s.gateY,s.gateZ);
  if(d.lock===null){
   const a=wave(f,0,12,71,94);
   for(const k of [-1,1])wall(V(k*1.55,.775,4.15),.46,1.55,3.65,a);
   return
  }
  const open=wave(f,55,130,470,493),turn=S(f,296,370),ang=.48*(1-turn);
  const n=V(Math.sin(ang),0,Math.cos(ang));
  const p=sample(d.palm,f),c=sample(d.center,f),l=sample(d.tipL,f),u=sample(d.tipR,f);
  const fill=wave(f,138,156,180,197),charge=wave(f,142,180,460,485);
  if(fill>.001){
   let pt=c.clone().lerp(u,.18);
   crack(p,pt,f,hot,.017,fill,9,steel);
   beam(p,pt,.012,plum,fill*.82,steel);flash(pt,.203,hot,fill,steel)
  }
  if(charge>.001){
   const len=S(f,157,180);
   for(const pt of [l,u]){
    let z=c.clone().lerp(pt,len);
    const intensity=charge*(.63+.16*Math.sin(.18*f)+.21*turn);
    beam(c,z,.026,plum,intensity*.5,steel);
    beam(c,z,.004,hot,intensity*.95,steel);
    crack(c,z,f,purple,.019,intensity,14,steel);flash(z,.23,purple,intensity,steel)
   }
   flash(c,.39,purple,.55*charge,steel)
  }
  if(open>.001){
   const a=open;
   const z=S(f,55,129);
   portal(ctr,n,r*z,a,f*.59,0,0,true);
   rim(ctr,n,r*z,cyan,a*.78,.007);rim(ctr,n,r*z*.968,ice,a*.12,1);
   if(f<113)crack(p,ctr,f,ice,.042,wave(f,54,68,84,110),13,steel)
  }
  const width=wave(f,307,369,485,493),paneV=window.version2?1-.84*S(f,388,439):1;
  if(width>.001){
   const start=.26,length=s.depth-start;
   const reach=mix(2.1,length,S(f,310,370));
   const off=.48*(1-turn);
   for(let k of [-1,1]){
    const x0=x+k*r;
    const lower=V(x0,.017,start),end=V(x0+off*reach,.017,start+reach);
    beam(lower,end,.022,plum,width);
    beam(lower,end,.007,hot,width);
    for(let i=0;i<=6;i++){
     const foot=lower.clone().lerp(end,i/6),top=foot.clone();top.y=4.26;
     beam(foot,top,.006,cyan,.58*width*paneV);
     flash(foot,.24,purple,.74*width);
     if(i%2)beam(foot,foot.clone().addScaledVector(Y,.43),.009,hot,.6*width);
    }
    const high=lower.clone(),far=end.clone();high.y=far.y=4.26;
    beam(high,far,.008,ice,.73*width*paneV);
    const mid=V(x0,.017,start+reach*.5);
    if(turn>.98)box(V(mid.x,2.13,mid.z),V(.006,4.24,reach),ice,width*.056*paneV,guide,true);
    let motor=wave(f,355,371,448,462);
    for(let i of [2.56,4.15,6.4])arrow(V(x0-k*.39,.025,i),k,.92,motor)
   }
   if(turn>.98)box(V(x,.007,start+reach/2),V(r*2,.006,reach),plum,width*.096,guide,true)
  }
  streak(d,f,445,460,2.1,purple);
  const impact=f-460;
  if(impact>=0&&impact<33){
   const front=impact<17?mix(s.gateZ,s.depth,impact/17):s.depth;
   const alpha=1-S(f,479,493),travel=front-s.gateZ;
   const h=4.19,x0=x;
   burst(V(...d.tipR[460]),impact,purple,1.07);
   if(travel>.001){
    let root=V(x0,.017,s.gateZ),mid=V(x0,h*.5,s.gateZ+travel*.5);
    // A moving vertical bevel and its paired luminous edges. The physical blade never changes size.
    box(mid,V(.05,h,travel),plum,.095*alpha,guide,true);
    box(V(x0,.028,mid.z),V(2*r,.021,travel),plum,.12*alpha,guide,true);
    const tip=V(x0,h*.55,front),heel=V(x0,.026,Math.max(s.gateZ,front-1.24)),crest=V(x0,h,Math.max(s.gateZ,front-.59));
    for(let k of [-1,1]){
     const outer=V(x0+k*r,.023,front);
     beam(outer,outer.clone().addScaledVector(Y,h),.019,hot,.84*alpha);
     const peak=tip.clone().addScaledVector(X,k*.11);
     for(let p of [heel,crest]){
      beam(peak,p,.079,plum,alpha*.78);beam(peak,p,.023,hot,alpha);
      crack(p,peak,f+k,hot,.19,.9*alpha,14)
     }
     beam(peak,outer,.034,purple,alpha*.71);
     for(let i=0;i<6;i++){
      let a=V(x0,.082+i*.723,s.gateZ);
      let b=V(x0+k*(i%2?.15:.034),a.y,front);
      crack(a,b,f*k+i,purple,.051,.43*alpha,14)
     }
    }
    for(let i=0;i<20;i++){
     let along=i/20;
     let at=V(x0,.037,s.gateZ+travel*along);
     let end=at.clone().add(V((i%2?1:-1)*r*(.3+.69*Math.sin(i*23)**2),.015,.31*Math.cos(i*139)));
     crack(at,end,i*11,purple,.046,.89*alpha,13)
    }
    flash(tip,2.05,purple,alpha);flash(heel,1.2,hot,alpha);
    beam(heel,root,.03,hot,alpha);beam(crest,V(x0,h,s.gateZ),.028,hot,alpha)
   }
  }
  if(id==='left'&&f>=493)for(let t of [528,557,577,597,621,642,663,690,712,741,774,811]){
   bolt(V(...path.player(d,t-14,id)),sample(d.chest,t),f-t,t===528?cyan:gold,t===528)
  }
  if(id==='right'&&f>=733){
   const p=V(...path.player(d,f,id));flash(p,.42,safe,.56);
   for(let i=0;i<3;i++){
    let a=((f-733)/40+i/3)%1;
    rim(p.clone().addScaledVector(Y,a*.29-.14),Y,.142,safe,Math.sin(pi*a),.051,reticle)
   }
  }
 }
 const blade=model.getObjectByName('Blade');let hidden=false;
 function hideBlade(v){if(!blade||v===hidden)return;blade.visible=!v;hidden=v}
 const lookup=Object.fromEntries(Object.values(timing.branches).map(x=>[x.name,x]));
 function hide(){root.visible=false;hideBlade(false)}
 function update(name,f,{id,detail=false}={}){
   const d=lookup[name]||timing.branches[name];if(!d)return hide();
   hideBlade(false);root.visible=true;reticle.visible=guide.visible=!detail;
   for(const list of rays.values())for(const batch of list)batch.count=0;
   for(const list of pool.values()){list.cursor=0;for(const o of list)o.visible=false}
   for(const o of gates)o.visible=false;gates.cursor=0;
   const route=path.choose(d,id);id=route.id;f=Math.min(d.end,Math.max(0,f));
   const pp=V(...path.player(d,f,id));actor(pp,d,f,id);
   if(d.group===7)guardFx(d,f,id);
   if(d.group===8)relayFx(d,f,id);
   if(d.group===9)pincerFx(d,f,id);
   if(d.group===10)verdictFx(d,f,id);
   for(const list of rays.values())for(const batch of list){
     batch.visible=batch.count>0;
     if(batch.visible){
       titanUpload(batch.instanceMatrix,batch.count);
       titanUpload(batch.geometry.attributes.color,batch.count);
     }
   }
   return path.prompt(timing,d,f,id)
 }
 hide();
 return {update,hide,root,guide,reticle,steel};
};

'use strict';
// Additional real-time lighting, particles and edge strokes. All samples are in
// world metres, evaluated independently on each seek. No delta-time integration.
(()=>{
 const sample=(data,f)=>{const k=Math.min(data.length-1,Math.max(0,f)),i=Math.floor(k);return vec(...data[i]).lerp(vec(...(data[i+1]||data[i])),k-i)};
 const sw=(a,b,c,d,f)=>s(a,b,f)*s(d,c,f);
 const axes=n=>{const x=vec().crossVectors(Math.abs(n.y)<.91?vec(0,1,0):vec(1,0,0),n).normalize();return [x,vec().crossVectors(n,x).normalize()]};
 const circle=(p,x,y,r,a)=>p.clone().addScaledVector(x,r*cos(a)).addScaledVector(y,r*sin(a));
 function ripples(p,x,y,age,duration,radius,en,mode=-1){
   if(age<0||age>=duration)return;
   for(let j=0;j<3;j++){
     const u=(age-j*1.9)/duration;
     if(u<=0)continue;
     let r=radius*(1-(1-u)**3)*(.98-.061*j);
     const ring=curve(94,a=>circle(p,x,y,r*(1+.009*sin(a*25.133+age)),a*TAU));
     filament(ring,.0055*(1-.18*j),en*(1-u)**2*(j===0?.68:.36),0,mode,age);
   }
 }
 // Lift radiating grit under gravity. A short streak tapers into a diffuse mote.
 function grit(p,age,r,size,heat,mode=5,n=70){
   if(age<0||age>43)return;
   for(let i=1;i<=n;i++){
     let u=(age-3*rn(i*33))/(14+24*rn(i*7));if(u<=0||u>=1)continue;
     const a=i*2.39996,w=.19+.73*rn(i*5),r0=(.08+1.15*u-.32*u*u)*r*w,b=(.27+rn(i+84))*size;
     const q=p.clone().add(vec(r0*sin(a),.011+u*b-u*u*(.18+size*1.1),r0*cos(a)));
     if(q.y<.002)continue;
     const dir=vec(r*w*sin(a),b-2*u*(.18+size*1.1),r*w*cos(a)).normalize();
     const pow=heat*(1-u)**1.5;
     flare(q,(.013+.031*rn(i+7))*(1-.46*u),.0021+.0027*rn(i+56),pow,i%6===0?11:mode+1,dir);
     if(i%3===0)flare(q,.065+.12*u,.047+.1*u,.064*pow,mode+4);
   }
 }
 function quake(m,kit){
   const {d,f,t,palm}=m,p=sample(d.core,f),pin=sample(d.center,d.plant);pin.y=.018;
   const x=vec(1,0,0),z=vec(0,0,1);
   grit(pin,f-d.plant,.54,.87,1.13,10);grit(pin,f-d.clear,.42,.59,.89,10);
   ripples(pin,x,z,f-d.plant,17,.52,.74,2);
   const end=d.breakAt??d.waves.at(-1).frame+6;
   const active=sw(d.plant,d.plant+14,end-2,end+1,f);
   if(active>.001){
     const charge=d.waves.filter(a=>a.frame>f)[0],power=charge?s(charge.frame-29,charge.frame,f):0;
     const axis=m.at(.7).sub(m.p).normalize(),[u,v]=axes(axis);
     for(let j=0;j<3;j++){
       const base=t*4.5+j*2.094;
       const trace=curve(38,k=>circle(p,u,v,.067-.016*power+.017*sin(k*PI),base+k*1.7).addScaledVector(axis,.105*(k-.5)));
       filament(trace,.00122,active*(.25+.45*power),.82,-1,t,1);
     }
     if(power>0){
       for(let j=0;j<4;j++){
         const th=TAU*j/4+t*6.7;
         const pts=path(j,31,.014,t*28,k=>circle(palm.clone().lerp(m.gem,k),u,v,.066*sin(k*PI),th+k*3));
         filament(pts,.00177,.83*power,.56,-1,t);
       }
       flare(palm,.127,.105,.86*power,5);kit.light(palm,0x9a45ff,power*.048);
     }
     flare(p,.084,.064,.47*active,5);
   }
   for(const shot of d.shots){
     const u=f-shot;
     if(u<0||u>34)continue;
     const pos=sample(d.core,shot),shatter=shot===d.breakAt;
     starburst(pos,u/(shatter?32:16),shatter?2.14:1.15,t,shatter?.67:.26,shatter?5:10,shatter?124:38);
     flare(pos,.49,.021,g(u,4),shatter?5:10);
     if(shatter)kit.warp(pos,.038+.24*s(0,17,u),.008*g(u-4,6));
   }
   for(const w of d.waves){
     const j=f-w.frame;if(j<0||j>=w.life)continue;
     const c=vec(...w.origin),r=j*w.speed/60,phi=w.yaw*PI/180,half=w.width*PI/360;
     const shot=g(j,4),fade=s(w.life,w.life*.74,j)*s(0,7,j);
     flare(c,.49,.27,1.18*shot,5);flare(c,.68,.017,1.3*shot,6);
     if(j<18){kit.light(c,0xaf56ff,.27*shot);kit.warp(c,.04+.34*s(0,18,j),.008*g(j-4,5))}
     if(fade<.001)continue;
     // Build directly in polar coordinates, excluding the safe interval at ALL heights.
     const at=(a,b,distance=r)=>c.clone().add(vec(sin(a)*cos(b),sin(b),cos(a)*cos(b)).multiplyScalar(distance));
     const start=phi+half,span=TAU-2*half,bottom=-Math.asin(Math.min(.999,(c.y-.008)/r));
     for(let side of [start,start+span]){
       const pts=curve(50,u=>at(side,bottom+(PI*.5-bottom)*u));
       filament(pts,.0035+.0016*r,.4*fade,0,-1,t);
       flare(pts[0],.113,.035,.44*fade,5);
     }
     // Electric arcs follow the spherical front, never swimming through the dark lane.
     for(let i=0;i<17;i++){
       const phase=fract(t*1.74+rn(341+i)),a=start+span*rn(i+439)*.916;
       const b=.01+rn(i*15+24)*1.24;
       const gate=sin(PI*phase)*fade;
       const pts=curve(39,u=>at(a+u*.42,b+sin(u*4+i)*.068+(rn(i*991+u)-.5)*.034,r*(1+.008*sin(u*6+t*6))));
       filament(pts,.0019+.0013*r,.41*gate,.87,-1,t,1);
       flare(pts[24],.065,.017,.46*gate,5);
     }
     for(let i=0;i<114;i++){
       const a=start+span*(.006+.988*rn(i+82)),b=.02+rn(i+34)*1.38;
       const v=fract(t*2.75+rn(i+23)),pt=at(a,b,r*(1-.066*v));
       flare(pt,.014+.05*(1-v),.0021,.91*(1-v)*fade,6,pt.clone().sub(c));
     }
     if(r>c.y){
       const ring=curve(172,u=>at(start+span*u,bottom));
       filament(ring,.0055,.47*fade,0,-1,t);
       for(let i=0;i<47;i++){
         const a=start+span*(.009+.982*rn(i+18)),k=fract(t*3+rn(i+41)),v=at(a,bottom,r*(1-.04*k));
         v.y=.018+.081*sin(PI*k);
         flare(v,.036,.003,fade*(1-k),i%7===0?11:6,vec(sin(a),.58-1.16*k,cos(a)));
       }
     }
   }
 }
 function fold(m,kit){
   const {d,f,t,blue,palm}=m;
   for(const h of [d.entry,d.exit]){
     if(!h||f<=h.open||f>=h.end)continue;
     const level=sw(h.open,h.full,h.close,h.end,f),r=h.radius*Math.sqrt(level),c=vec(...h.center),n=vec(...h.normal).normalize(),[u,v]=axes(n);
     const impulse=g(f-h.cross,4.5),peak=impulse+.48*g(f-h.full,3);
     kit.portal(c,n,r,r,.64*level,peak*.66);
     if(impulse>.18)kit.warp(c,.18+.115*s(h.cross-5,h.cross+7,f),.007*impulse);
     if(h===d.exit&&f>=106&&f<138){
       const b=c.clone().addScaledVector(n,.028),energy=s(137,125,f);
       filament([b.clone().addScaledVector(u,-.55),b.clone().addScaledVector(u,.55)],.0035,.66*energy,0,-2,t);
       for(let j of [-1,1])flare(b.clone().addScaledVector(u,.54*j),.072,.057,energy,15);
     }
     if(peak>.02)for(let k=0;k<63;k++){
       const a=TAU*rn(k+113),phase=fract(t*2+rn(k+57));
       const dir=n.clone().multiplyScalar(h===d.entry?-1:1);
       const p=circle(c,u,v,r*(.15+.78*rn(137+k)),a).addScaledVector(n,.81*(h===d.entry?1-phase:phase));
       flare(p,.089,.003,peak*sin(phase*PI)*.83,16,dir);
     }
   }
   if(d.entry){
     const k=sw(74,101,114,133,f);
     if(k>0){
       const n=vec(...d.entry.center).sub(palm).normalize(),[x,y]=axes(n);
       const c=palm.clone().addScaledVector(n,.057);
       for(let j=0;j<3;j++){
         const ring=curve(45,u=>circle(c,x,y,.067+.033*j+sin(t*8+j)*.006,t*5+j*2.094+u*4));
         filament(ring,.00188,k*.73,.82,-2,t);
       }
       flare(blue,.096,.061,k*.48,15);
     }
   }
   const p=sample(d.center,f);
   if(f>=d.catch&&f<d.catch+15)starburst(p,(f-d.catch)/15,.73,t,.185,10,24);
   const en=sw(63,72,180,199,f);
   if(en<.001||d.hidden&&f>=d.hidden[0]&&f<d.hidden[1])return;
   const post=d.hidden&&f>=d.hidden[1],mode=post?-2:2;
   const gate=!d.entry?null:post?d.exit:d.entry;
   // Follow each spinning tip independently, clipping at the physical door plane.
   const origin=gate&&vec(...gate.center),dir=gate&&vec(...gate.normal);
   for(const side of ['tipL','tipR']){
     const pt=sample(d[side],f);
     if(!gate||pt.clone().sub(origin).dot(dir)>.012)flare(pt,.12,.075,en*.49,post?15:10);
     for(let j=0;j<4;j++){
       let pts=[];
       for(let k=0;k<=33;k++){
         let frame=Math.max(post?d.hidden[1]+1:64,f-k*.158);
         let v=sample(d.center,frame).lerp(sample(d[side],frame),1-.034*j);
         if(gate&&v.clone().sub(origin).dot(dir)<.003){
           if(pts.length)break;
           continue;
         }
         pts.push(v);
       }
       filament(pts,j===0?.0038:.0022,en*(j===0?.63:.26),.94,mode,t);
     }
   }
 }
 function snare(m,kit){
   const {d,f,t,airborne}=m,route=window.TitanSnarePath;
   const at=x=>vec(...route.get(d,x,airborne)),p=sample(d.palm,f),grabbed=d.release!=null;
   const cut=d.release??130,light=sw(86,114,cut,cut+8,f);
   if(light>.001){
     const a=grabbed&&f>=130?at(f):vec(.003,p.y,2.19),n=a.clone().sub(p).normalize(),[x,y]=axes(n);
     const c=p.clone().addScaledVector(n,.045);
     for(let j=0;j<3;j++){
       const start=t*(j===0?-4:6)+j*2.1;
       const ring=curve(44,u=>circle(c,x,y,.067+j*.038+.014*sin(u*PI*2+j),start+u*4.2));
       filament(ring,.00199,light*.68,.74,-2,t,1);
     }
     // Helical filaments are pulled inwards. They end exactly at release.
     if(f>=130&&f<cut){
       const take=s(129,134,f),kp=s(161,155,f);
       for(let j=0;j<5;j++){
         let carrier=u=>circle(c.clone().lerp(a,u),x,y,.017+.083*u+.046*sin(PI*u),u*7+t*8+j*TAU/5);
         const trace=curve(43,carrier);
         filament(trace,.0018+.00092*(j%2),take*.59,.07,-2,t,1);
         for(let k=0;k<9;k++){
           const u=1-fract(t*(1.81+rn(j+45+k)*.74)+rn(k*146+j)),pt=carrier(u);
           flare(pt,.03,.0029,.86*sin(PI*u),16,n);
         }
       }
       for(let j=0;j<4;j++){
         const u=1-fract((f-130)/21+j*.25),q=c.clone().lerp(a,u);
         const ring=curve(50,v=>circle(q,x,y,.093+.086*u,TAU*v));
         filament(ring,.00235,.46*kp*sin(PI*u),0,-2,t);
       }
       for(let j=0;j<3;j++){
         const partial=curve(44,u=>circle(a,x,y,.143+j*.019,t*8+j*2.094+u*4.31));
         filament(partial,.00245,.58*take,.86,-2,t);
       }
       kit.light(a,0x298aff,.046);
     }
     flare(p,.114,.09,light*.39,15);
   }
   if(f>=cut&&f<cut+21){
     starburst(sample(d.palm,cut),(f-cut)/21,.95,t,.27,15,27);
     if(grabbed){
       const dst=at(cut),age=f-cut;
       starburst(dst,age/21,1.27,t,.43,15,72);
       const [x,y]=axes(dst.clone().sub(p).normalize());
       ripples(dst,x,y,age,16,.44,.78,-2);
       kit.warp(dst,.02+.16*s(0,15,age),.004*g(age-2,4));
     }
   }
   const hits=route.hits(d,airborne);
   for(const h of hits){
     if(h==null||f<h||f>h+19)continue;
     const q=at(h),age=f-h;
     flare(q,.6,.012,1.12*g(age,2.3),10);
     starburst(q,age/19,1.8,t,.51,10,84);
     kit.light(q,0xffb875,.083*g(age,3));
   }
   if(!hits[2]&&d.windows[2]){
     const h=d.windows[2][1]-1;
     const pin=sample(d.tipR,h);pin.y=.01;
     grit(pin,f-h,.33,.57,.78,10,44);
   }
 }
 function burst(m,kit){
   const {d,f,t}=m,route=window.TitanBurstPath,layout=route.zone(d);
   const air=d.variant==='Air',p=vec(...layout.origin),x=vec(...layout.u),y=vec(...layout.v),normal=vec(...layout.w);
   const hit=f-d.impact,age=f-d.mark,after=f-d.detonate;
   const power=s(d.release-5,d.detonate,f)*s(14,0,after),burn=after<0?0:g(after,6);
   const place=p.clone().addScaledVector(normal,air?0:.012);
   const point=(a,b,h=0)=>place.clone().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(normal,h);
   if(f>=54&&f<93){
     const q=sample(d.center,54);q.y=.01;
     grit(q,f-54,.64,.68,.57,10,48);
   }
   if(f>124&&f<d.impact+3){
     const en=sw(124,135,d.impact-1,d.impact+3,f);
     for(let j=0;j<5;j++){
       const pts=path(j+9,38,.042,t*21,u=>m.at(.706*u,.034*sin(u*6+t*11+j),.053*cos(u*11-j+t*11)));
       filament(pts,.0021,.64*en,.63,-1,t);
     }
   }
   if(!air){
     grit(place,hit,.82,1.12,1.35,10,108);
     grit(place,f-d.clear,.39,.56,.75,10,53);
     ripples(place,x,y,hit,18,.96,.68);
   }
   if(air&&age>=0&&after<26){
     const en=sw(0,4,d.detonate-d.mark,d.detonate-d.mark+20,age);
     // The delayed cut is suspended along U. No ground ring is emitted.
     for(let j=-4;j<=4;j++){
       const strand=curve(61,u=>{
         const l=sin(u*PI),a=t*4.13+j*.79+u*3.82;
         return point((u-.5)*1.56,l*(.023*j+.048*sin(a)),l*(.04+.023*power)*cos(a));
       });
       filament(strand,j===0?.0058:.0018,en*(j===0?.89:.29)*(.69+power),.41,-1,t,1);
     }
     const core=path(38,58,.051,t*8,u=>point((u-.5)*1.56,0));
     filament(core,.0029,en*.92,.1,-1,t,1);
   }
   if(age>=0&&after<26){
     const en=s(0,9,age)*s(26,1,after);
     if(!air){
       // Deterministic branching scars remain fixed as the fist charges.
       for(let i=0;i<13;i++){
         const a=TAU*(i+.56*rn(i+21))/13,r=(.47+.24*rn(i+13))*s(i*.47,14+i*.31,age);
         if(r<.014)continue;
         const arm=curve(20,u=>{
           const phi=a+.29*(rn(17*i+u)-.5);
           return point(cos(phi)*r*u,sin(phi)*r*u);
         });
         const br=.19+.36*power+.46*burn+.08*cos(f*.28+i);
         filament(arm,.0037,en*br,.66,-1,t);
         for(let j=0;j<2;j++){
           const k=6+j*6,pt=arm[k],b=a+(j===0?-.62:.61);
           const branch=curve(13,u=>{
             const l=r*u*.36,v=b+.31*(rn(i*87+u)-.5);
             return pt.clone().addScaledVector(x,l*cos(v)).addScaledVector(y,l*sin(v));
           });
           filament(branch,.0024,br*en*.69,.88,-1,t);
         }
       }
     }
     for(let j=0;j<85;j++){
       const phase=fract(t*(.58+.79*rn(j))+rn(j+77)),k=j*2.39996;
       let u=air?.743*(rn(j+83)*2-1):.683*cos(k)*Math.sqrt(rn(19+j));
       let v=air?.22*sin(k):.683*sin(k)*Math.sqrt(rn(19+j));
       let h=(air&&j%2===0?-1:1)*(.024+phase*(.22+.16*rn(j+23)));
       flare(point(u,v,h),.011+.035*phase,.002,(.33+.76*power)*sin(phase*PI)*en,j%7===0?11:6,normal);
     }
   }
   if(power>.001){
     const palm=sample(d.palm,f);
     for(let j=0;j<4;j++){
       const a=t*7+j*1.57;
       const track=path(91+j,30,.012,18*t,k=>circle(palm,x,y,(.056+.023*j)*(1-.28*power),a+k*3.39).addScaledVector(normal,.04*sin(k*6)));
       filament(track,.00172,power*.93,.67,-1,t,1);
     }
     flare(palm,.132,.107,.82*power,5);
     kit.light(palm,0xa844ff,.041*power);
   }
   if(after>=0&&after<45){
     if(!air)grit(place,after,1.12,1.9,1.68,5,164);
     flare(place,.89,.042,1.91*burn,5);
     kit.light(place.clone().addScaledVector(normal,.17),0xc26bff,.37*burn);
     kit.warp(place,.06+.31*s(0,17,after),.011*g(after-4,6));
     for(let j=1;j<=29;j++){
       const k=(after-rn(18+j)*3)/(13+12*rn(j+21));if(k<=0||k>=1)continue;
       const a=j*2.39996,l=rn(j+68);
       const q=air?point((rn(j+7)-.5)*1.46,0):point(cos(a)*.511*l,sin(a)*.511*l);
       const dir=normal.clone().multiplyScalar((air&&j%2?-1:1)*(.4+.62*rn(j+39))).addScaledVector(x,cos(a)*(air?.074:.29)).addScaledVector(y,sin(a)*(air?.61:.29));
       const blast=path(j,24,.047,t*11,u=>q.clone().addScaledVector(dir,(1-(1-k)**3)*(1-u*.81)+k*.36));
       filament(blast,.004*(1-k),.96*(1-k)**1.3,.92,-1,t);
       flare(blast[0],.063,.017,.84*(1-k),6,dir);
     }
   }
   for(const shot of route.hits(d,!!m.returning)){
     if(shot==null||f<shot||f>=shot+18)continue;
     const contact=vec(...route.get(d,shot,!!m.returning));
     starburst(contact,(f-shot)/18,1.48,t,.54,10,71);
   }
 }
 window.earlyFX=(m,kit)=>{
   switch(m.num){
     case 3: return quake(m,kit);
     case 4: return fold(m,kit);
     case 5: return snare(m,kit);
     case 6: return burst(m,kit);
   }
 };
})();


// Phase II 07–10. Read-only, frame-addressed overlays in the same space as FinalePath.
(()=>{
'use strict';
const xyz=a=>vec(...a),sample=(rows,f)=>xyz(window.FinalePath.point(rows,f));
const val=(f,a,b,c,d)=>s(a,b,f)*s(d,c,f);
const pair=[-1,1],ice=-2,power=-1,gold=2;
function axes(n){
 const u=vec().crossVectors(Math.abs(n.y)<.98?Y:Z,n).normalize();
 return [u,vec().crossVectors(n,u).normalize()];
}
const around=(o,[u,v],r,a)=>o.clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
function spark(a,b,seed,t,en,width=.0018,k=power,bend=.024){
 if(en<.015)return;
 const ps=path(seed,31,bend,t*20,q=>a.clone().lerp(b,q));
 filament(ps,width,en,.38,k,seed+t*11);
 const p=ps[17],q=p.clone().lerp(b,.34).add(vec(cos(seed),sin(seed),sin(2*seed)).multiplyScalar(bend*1.14));
 filament(path(13*seed,11,bend*.52,t*17,u=>p.clone().lerp(q,u)),width*.61,en*.73,1,k);
}
function ribbons(p,n,r,en,t,k,thick=.0022,count=7){
 if(en<.003||r<.003)return;
 const basis=axes(n);
 for(let j=0;j<count;j++){
   const a=j*TAU/count+t*(2.2+rn(j+3)*1.9),z=r*(.95+.088*rn(j));
   const line=curve(31,u=>around(p,basis,z*(1-u*.053),a-(.47+1.18*rn(j+28))*u).addScaledVector(n,.029*r*sin(j*11+t*4+6*u)));
   filament(line,thick*(.56+.7*rn(j)),en*(.57+.4*rn(j+1)),.97,k,t);
   flare(line[0],thick*19,thick*10,.55*en,k===ice?16:6);
 }
}
function blast(p,n,dt,r,kit){
 if(dt<0||dt>=31)return;
 const a=dt/31,e=(1-a)**2,q=1-e;
 starburst(p,a,2.17,e,r*1.05,5,124);
 starburst(p,a*1.35,1.66,e,r*.87,10,50);
 ribbons(p,n,r*(.07+q*.97),e*1.4,a*1.16,power,.007*r,13);
 flare(p,.98*r,.27*r,e*.82,5);flare(p,r*1.3,.018*r,e*.94,6);
 if(dt<15){kit.light(p,0xad49ff,r*.43*e);kit.warp(p,.058+.54*q,.012*e)}
}
function core(p,r,f,en,kit){
 if(en<.01)return;
 const t=f/60;
 // Three skewed paths share one centre. The smallest circulates the fastest.
 for(let j=0;j<3;j++){
   let n=vec(sin(t*6+j*4),cos(t*5+j*7),.68*sin(j*14-t*4)).normalize();
   let a=axes(n),phase=j*2+t*(13+j*5);
   const orbit=curve(51,u=>around(p,a,r*(.88+j*.101+.027*sin(11*u+t*9)),phase-u*5.7));
   filament(orbit,r*(j===0?.028:.016),.91*en,.89,j===2?ice:power,phase);
   flare(orbit[0],r*.38,r*.24,.7*en,5);
   spark(p,orbit[17],j+17,t,en*.55,.011*r,power,.39*r);
 }
 for(let j=0;j<40;j++){
   const a=fract(rn(j+57)+t*(.81+rn(j))),b=TAU*rn(j*11)+1.7*a;
   const radial=vec(cos(b),sin(b),rn(j+9)-.5).normalize();
   const w=p.clone().addScaledVector(radial,r*(1+1.27*(1-a)**2));
   flare(w,.081*r,.021*r,en*sin(a*PI),j%8?6:16,radial);
 }
 flare(p,2.41*r,2.41*r,.51*en,6);flare(p,2.2*r,2.2*r,.33*en,5);
 flare(p,3.41*r,.09*r,.46*en,6);kit.light(p,0xa639ff,.38*r*en);
}
function shot(m,kit,timing){
 const {d,f,t,route}=m,q=window.FinalePath.ray(timing,d,route);
 if(!q)return;
 const st=q.launch,stop=q.wall||q.arrive+(route==='hit'?0:14);
 if(f<d.lock-10||f>stop+31)return;
 const at=k=>xyz(window.FinalePath.along(q,k));
 const dir=xyz(q.b).sub(xyz(q.a)).normalize(),uv=axes(dir),r=q.r;
 const a=xyz(q.a),prime=val(f,d.lock-10,st-3,st,st+3);
 if(prime>.001){
   core(a,r*(.56+.45*prime),f,prime*.98,kit);
   ribbons(a,dir,r*(2.22-.86*prime),prime,t*2.31,power,.00245,6);
   for(let i=0;i<5;i++){
    const progress=fract(t*2.1+i*.2),p=a.clone().addScaledVector(dir,r*progress*4.25);
    ribbons(p,dir,r*(1.24-progress*.57),prime*progress*(1-progress)*1.34,t+i,power,.0015,3);
   }
 }
 const dt=f-st;
 if(dt>=0&&dt<19){
   const h=dt/19;
   ribbons(a.clone().addScaledVector(dir,.34*h),dir,r*(1.35+2.95*h),1-h,h,power,.004,13);
   starburst(a,h,1.15,t,r*3.2,5,67);
 }
 if(f>=st&&f<stop){
   const p=at(f),tail=at(Math.max(st,f-7.2)),alpha=s(-1,3,dt);
   core(p,r,f,1,kit);
   for(let j=0;j<15;j++){
     const angle=TAU*j/15+f*.11;
     const pts=curve(24,u=>around(p.clone().lerp(tail,u),uv,r*(.39+.56*rn(j))*(1-u*.82),angle+u*4.1));
     filament(pts,r*(j%4===0?.047:.019),alpha*(.19+.43*rn(j+8)),1,j%6===0?ice:power,t);
   }
   for(let j=0;j<3;j++)spark(p,tail,j*31,t,.36*alpha,.0026,power,r*.71);
   flare(p.clone().lerp(tail,.45),p.distanceTo(tail)*.65,r*.79,.71,6,dir);
 }
 if(route==='hit'||q.wall)blast(at(stop),dir,f-stop,m.num===8?.91:.67,kit);
}
function guard(m,kit,timing){
 const {d,t,f,palm,route}=m;
 const quiet=route==='hold',spin=val(f,26,44,220,239);
 const centre=sample(d.center,f),normal=Z.clone().applyQuaternion(m.q);
 if(spin>.002){
   ribbons(centre,normal,.704,spin*.52,t*2.1,quiet?gold:power,.00245,12);
   for(const edge of [d.tipR,d.tipL]){
     const ps=curve(32,u=>sample(edge,Math.max(23,f-u*7.2)));
     filament(ps,.00315,.81*spin,1,gold,t);
   }
 }
 const times=window.FinalePath.bolts(d);
 for(let j=0;j<times.length;j++){
   const k=times[j],dt=f-k;
   if(dt< -15||dt>23)continue;
   const contact=sample(d.center,k).lerp(sample(j%2?d.tipL:d.tipR,k),.56);
   const origin=quiet?vec(-.71,.58,2.52):xyz(window.FinalePath.player(d,k-14,route));
   if(dt<=0){
     const p=origin.clone().lerp(contact,sat(1+dt/14));
     const a=origin.clone().lerp(contact,sat(.81+dt/14));
     filament([p,a],.0048,1.44,1,quiet?ice:gold);flare(p,.12,.04,.91,quiet?15:10);
   }
   starburst(contact,dt/17,1.7,t,.41,quiet?15:10,59);
   if(!quiet&&k!==d.break){
    const strength=val(dt,-1,2,7,16);
    for(let i=0;i<4;i++){
     const p=contact.clone().lerp(palm,s(0,7,dt));
     spark(contact,p,i*93+j,t,strength*.8,.0026,power,.049);
    }
    flare(contact,.27,.097,strength,5);
   }
 }
 const energy=d.hits.reduce((v,k)=>v+s(k,k+6,f),0)/3*s((d.break||d.fire||0)+2,d.break||d.fire||0,f);
 if(energy>.001){
   const pos=palm.clone().lerp(m.back,.45);
   ribbons(pos,m.axis,.089+energy*.023,energy*.86,t*2,power,.00169,7);
   flare(pos,.23,.19,.52*energy,6);
   kit.light(pos,0x933dff,.032*energy);
 }
 if(d.break!==null)blast(sample(d.center,d.break),Z,f-d.break,.82,kit);
 shot(m,kit,timing);
}
function relay(m,kit,timing){
 const {d,t,f,palm,route}=m,track=window.FinalePath,data=timing.tuning.relay;
 const a=xyz(data.hub).addScaledVector(X,-data.wide),b=xyz(data.hub).addScaledVector(X,data.wide);
 const alive=d.break??400,la=val(f,55,78,alive,alive+20),lb=val(f,97,120,Math.min(312,alive),Math.min(336,alive+20));
 const normal=X.clone();
 if(!d.break){
   const goal=xyz(track.ray(timing,d,route).b).sub(a).normalize();
   normal.applyQuaternion(new Q().slerp(new Q().setFromUnitVectors(X,goal),s(312,336,f)));
 }
 const flow=f<alive&&f>=136&&f<315;
 for(let j=0;j<2;j++){
   const k=j?lb:la,r=.302*Math.min(1,k*1.9);
   if(k<.003)continue;
   const p=j?b:a,n=j?X:normal;
   const pulse=flow?g(((f-144+(j?12:0)+90)%60)-30,3.2):0;
   kit.portal(p,n,r,r,.73*k,pulse+(d.fire&&!j?g(f-d.fire,4):0));
   ribbons(p,n,r*1.1,k*.83,t*(j?-2:2),ice,.0018,6);
 }
 const channel=f<alive?val(f,54,69,117,152)+val(f,310,325,352,380):0;
 if(channel>.01)for(let k=0;k<2;k++)spark(palm,f<92||f>=310?a:b,k*93,t,.55*channel,.0015,ice,.032);
 const pos=track.ball(timing,d,f);
 if(pos){
   let p=xyz(pos),age=(f-144)%60,tier=d.hits.filter(x=>x<=f).length,amp=.67+tier*.165;
   core(p,data.radius,f,amp,kit);
   const tail=Math.min(.51,p.x-a.x);
   for(let j=0;j<7;j++){
     const line=curve(22,u=>around(p.clone().addScaledVector(X,-tail*u),[Y,Z],.071*(1-.78*u),u*5+j*1.83+t*16));
     filament(line,.0021,.54*amp,1,j===0?ice:power,t);
   }
   const strike=val(age,14,23,26,36);
   if(strike>.003){
    const from=sample(d.center,f).lerp(sample(d.tipR,f),.8);
    for(let j=0;j<3;j++)spark(from,p,j*77,t,.77*strike,.0021,power,.023);
    starburst(xyz(data.hub),(age-24)/15,1.15,t,.31,5,51);
   }
 }
 if(d.break){
   const dt=f-d.break;
   if(dt>=0&&dt<31){
     const p=xyz(track.ball(timing,{...d,break:null},d.break));
     blast(p,Z,dt,.84,kit);
     for(let j=0;j<7;j++)spark(p,j%2?palm:sample(d.chest,f),j*119,t,.62*s(19,3,dt),.00225,power,.076);
     starburst(palm,(dt-5)/18,1.32,t,.31,5);
   }
 }else shot(m,kit,timing);
}
function pincer(m,kit,timing){
 const {d,f,t,palm}=m,r=timing.tuning.pincer.radius,seal=d.lock!==null;
 const root=sample(d.center,f),end=seal?252:192;
 const upper=val(f,144,165,end,end+12),lower=val(f,158,188,end,end+(seal?8:14));
 const aligned=s(158,192,f),close=seal?s(234,252,f):0;
 const bottom=vec(.45*(1-aligned),.017,2.85+.34*(1-aligned));
 for(const [p,a,w,k] of [[vec(-.08,2.04,.161),val(f,96,112,126,142),.87,124],[vec(0,2.265,2.85),val(f,133,145,153,176),.91,146]]){
   if(a>.002)kit.portal(p,Y,w*a,w*a,.78*a,g(f-k,3));
 }
 if(upper>.002){
   const hub=vec(0,root.y,2.85),span=r*(.756+.244*aligned);
   ribbons(hub,Y,span,upper*.91,3*t,ice,.0048,11);
   if(f>=146)for(let side of pair){
     const endPt=u=>{
        const key=side<0?d.tipL:d.tipR,at=Math.max(146,f-u*5.4);
        const tip=sample(key,at),axis=tip.clone().sub(sample(d.center,at)).normalize();
        return hub.clone().addScaledVector(axis,span*(1-.37*u));
     };
     for(let k=0;k<12;k++){
       const points=curve(32,u=>endPt(u).lerp(hub,k*.041));
       filament(points,k?.010:.006,upper*(k?.064:.69),1,k===3?gold:ice,t);
     }
     spark(sample(side<0?d.tipL:d.tipR,f),endPt(0),22+side,t,upper*.82,.0035,ice,.043);
   }
 }
 if(lower>.002){
   const width=r*(.78+.22*aligned);
   kit.portal(bottom,Y,width*.869,width*.869,lower*.51,seal?g(f-192,3)*.34:0);
   ribbons(bottom,Y,width,lower*.8,-t*1.23,power,.0045,11);
   if(!seal)return;
   const head=vec(0,.029+.881*close,2.85),lock=s(188,195,f)*lower;
   if(lock>.003){
     for(let k=0;k<64;k++){
       const a=k*2.39996+t*.38,h=fract(rn(k)+t*(1.6+2.1*rn(k*7)));
       const p=around(bottom,[X,Z],r*(.79+.19*rn(k+13)),a);
       p.y+=h*(.18+.76*close);
       flare(p,.038+.12*close,.0042,lock*.72*sin(h*PI),6,Y);
     }
     if(close>.001){
       for(let k=0;k<16;k++){
         const a=k*PI/8+.47*close,z=r*(.82+.17*rn(k));
         const low=around(bottom,[X,Z],z,a),high=around(head,[X,Z],z,a+.28);
         spark(low,high,k*76,t,close*.86*lower,.0039,power,.064);
       }
       ribbons(head,Y,r*.93,lower*close,t*2.31,power,.0085,14);
       if(f>=252){
        // The centre stays empty until the single simultaneous seal.
        for(let k=0;k<27;k++){
          const a=k*TAU/27;
          spark(head,around(head,[X,Z],r,a),k*29,t,lower*.85,.006,power,.089);
        }
       }
     }
   }
   if(f>213)for(let j=0;j<2;j++)spark(palm,vec(0,head.y,2.85-r),j*77,t,.53*val(f,213,231,250,261),.0025,power,.05);
 }
 if(seal)blast(vec(0,.91,2.85),Y,f-252,1.61,kit);
 const call=val(f,d.r+9,d.r+27,d.r+50,d.r+69);
 if(call>.004)for(let k=0;k<2;k++)spark(sample(d.right,f),root,k*75,t,call*.49,.0021,ice,.044);
}
function verdict(m,kit,timing){
 const {f,d,t,palm}=m;
 if(d.lock===null)return;
 const {halfWidth:r,centreX:x,depth,gateZ:z,gateY:y}=timing.tuning.verdict;
 const gate=vec(x,y,z),turn=s(296,370,f),angle=.48*(1-turn),normal=vec(sin(angle),0,cos(angle));
 const open=val(f,55,130,470,493),fill=val(f,138,156,180,197),powerUp=val(f,142,180,460,484);
 const root=sample(d.center,f);
 if(open>.002){
   const w=r*s(55,129,f);
   kit.portal(gate,normal,w,w,open*.76,.38*g(f-370,4)+g(f-460,3));
   ribbons(gate,normal,w*1.085,.55*open,t*.69,ice,.0048,12);
   if(f<115)for(let j=0;j<4;j++)spark(palm,gate,j*47,t,val(f,54,68,84,110)*.7,.002,ice,.039);
 }
 if(fill>.001){
   const p=root.clone().lerp(sample(d.tipR,f),.18);
   for(let j=0;j<6;j++)spark(palm,p,j*32,t,fill*.68,.00215,power,.034);
   flare(p,.35,.031,fill*.72,5);
 }
 if(powerUp>.003){
   const count=s(157,180,f),overdrive=s(362,451,f);
   for(const tip of [sample(d.tipL,f),sample(d.tipR,f)]){
     const pos=root.clone().lerp(tip,count);
     for(let j=0;j<3;j++)spark(root,pos,j*71,t,.49*powerUp,.0019,power,.041+.018*overdrive);
     flare(pos,.19,.16,powerUp*(.22+overdrive*.39),6);
     starburst(pos,(f-178)/18,1.13,t,.35,5);
   }
 }
 if(f>=370&&f<461){
   // Draw particles into the edges from inside the locked corridor.
   const amount=val(f,370,388,452,461);
   for(let k=0;k<120;k++){
    const u=fract(rn(k)+t*(.39+.48*rn(k+21))),side=k%2?-1:1;
    const p=vec(x+side*r*(.91+.09*u),.026+.57*(1-u)**2,z+(depth-z)*rn(174+k));
    flare(p,.054,.005,amount*sin(PI*u),k%9?6:16,vec(side*.31,u-1,0));
   }
 }
 const dt=f-460;
 if(dt<0||dt>53)return;
 const alpha=s(493,479,f),front=mix(z,depth,sat(dt/17));
 const nose=vec(x,2.28,front),heel=vec(x,.036,Math.max(z,front-1.24)),crest=vec(x,4.19,Math.max(z,front-.59));
 if(alpha>.001){
   // The luminous bevel exists in world-space, so the blade can be reviewed from either edge.
   for(const point of [heel,crest]){
     for(let k=0;k<25;k++){
       let j=(k-12)/12;
       const line=curve(39,u=>{
          const p=nose.clone().lerp(point,u);
          const a=sin(u*PI);
          p.z=Math.max(z,p.z-j*j*.54-a*.037*sin(t*31+u*16));
          p.x+=j*(.09+.16*a);
          return p;
       });
       filament(line,.021,alpha*(k===12?.87:.086),0,power,t,1);
     }
     for(let j=0;j<4;j++)spark(nose,point,j*21,t,.69*alpha,.009,power,.109);
   }
   for(let j=0;j<31;j++){
     const h=rn(j+213)*4.06+.065,b=vec(x+(rn(j)-.5)*.3,h,front);
     const edge=h>2.28?crest:heel;
     b.z=mix(front,edge.z,Math.abs((h-2.28)/(edge.y-2.28)));
     const a=vec(x+(rn(41*j)-.5)*.13,h,z);
     const line=curve(25,u=>b.clone().lerp(a,u).addScaledVector(Y,sin(15*u+t*7+j*5)*.037));
     filament(line,.004+.008*rn(j*17),alpha*(.16+.21*rn(7*j)),1,j%9?power:ice,t);
   }
   for(let j=0;j<17;j++){
     const q=j/16,col=vec(x,.046+q*4.07,front);
     for(let side of pair){
       const target=col.clone().addScaledVector(X,side*r);
       target.z=Math.max(z,target.z-.36*rn(17+j));
       spark(col,target,side*j+72,t,alpha*.37,.0062,power,.103);
     }
   }
   flare(nose,1.8,.91,.71*alpha,5);
   kit.light(nose,0xac46ff,1.51*alpha);
   kit.warp(nose,.15+.19*s(460,476,f),alpha*.009);
 }
 for(let j=0;j<20;j++){
   const u=j/20,k=dt-u*17;
   if(k<0||k>31)continue;
   const side=j%2?-1:1;
   const c=vec(x,.027,mix(z,depth,u)),dest=c.clone().add(vec(side*r*(.51+.39*rn(j*21)),0,.26*sin(j*7)));
   const pts=path(j*101,31,.098,0,v=>c.clone().lerp(dest,v),s(-.6,5,k));
   for(const a of pts)a.y=.027;
   filament(pts,.009,s(31,5,k),.82,power,t);
   starburst(pts[19],k/23,1.4,t,.62,j%3?5:10,21);
 }
 starburst(sample(d.tipR,460),dt/25,1.85,t,1.15,5,138);
 if(m.route==='up')starburst(xyz(window.FinalePath.player(d,468,m.route)),(f-468)/19,1.7,t,.83,10,76);
}
const handlers={7:guard,8:relay,9:pincer,10:verdict};
window.lateFX=function(m,kit){handlers[m.num](m,kit,window.FinaleTiming)};
})();

const {TitanSnarePath,TitanBurstPath,FinalePath}=window;
'use strict';
// Same timebase as the repaired rig. A jump to a frame reconstructs the full shot.
const phaseBase={}, bladeHistory=new Map();
let road={visible:false}, gateSlot,lightSlot,currentBase,prop;
function phaseEffect(n){
 if(phaseBase[n])return phaseBase[n];
 const build={
   3:()=>window.createQuakeFX(T,world,model,QuakeTiming),
   4:()=>window.makeFoldFX({T,scene:world,model,timing:FoldTiming}),
   5:()=>window.createSnareFX(T,world,model,SnareTiming),
   6:()=>window.createBurstFX(T,world,model,BurstTiming),
   7:()=>window.createFinaleFX(T,world,model,FinaleTiming)
 };
 const effect=build[n]();
 effect.hide();
 return phaseBase[n]=effect;
}
function resetPhase(){
 if(currentBase){currentBase.hide();currentBase=null}
 if(prop){prop.bot.rotation.set(0,0,0);prop.root.add(prop.bot);prop=null}
 road.visible=false;gateSlot=0;lightSlot=2;
 for(const rim of rims)rim.group.quaternion.identity();
}
const kit={
 portal(p,n,x,y,a,pulse=0){
   if(!(a>.005))return;
   const obj=rims[gateSlot++];
   if(!obj)throw Error('Too many simultaneous gates');
   glowGate(obj,p.y,p.z,x,y,a,pulse);
   obj.group.position.copy(p);obj.group.quaternion.setFromUnitVectors(Z,n.clone().normalize());
 },
 light(p,color,energy){
   if(energy<=.00001)return;
   const k=lightSlot>4?4:lightSlot++;
   if(lamps[k].intensity<energy)lampAt(k,p,color,energy);
 },
 warp:(p,radius,strength)=>distort(p,radius,strength)
};
function powerAt(m){
 const {num:n,f,d,branch:b,route}=m;
 const env=(a,c,e,h)=>s(a,c,f)*s(h,e,f),beat=(x,w=3.6)=>x==null?0:g(f-x,w);
 let P=0,B=0,C=0,space=0,pop=0,trail=0,weak=0,off=false;
 switch(n){
 case 3:{
   const last=d.breakAt??308;
   pop=Math.max(beat(d.plant),beat(d.breakAt),...d.waves.map(w=>beat(w.frame,4)));
   P=env(33,88,last,last+15);C=env(38,73,last,last+23);weak=d.breakAt?env(last,last+10,d.pull-25,d.pull):0;
   trail=.63*env(15,32,45,52);break}
 case 4:{
   B=d.entry?env(73,99,152,182):0;
   C=d.entry?env(88,112,175,204):0;space=1;
   off=!!d.entry&&f>=d.hidden[0]&&f<d.hidden[1];
   pop=Math.max(beat(64),d.entry?beat(112):0,d.entry?beat(139):0,beat(198));
   trail=env(45,62,188,202)*.82;break}
 case 5:{
   B=env(71,109,d.release??129,(d.release??129)+24);
   C=.46*B;space=1;
   for(const [a,z] of d.windows)trail=Math.max(trail,env(a-16,a-3,z+2,z+14));
   for(const h of TitanSnarePath.hits(d,false))if(h)pop=Math.max(pop,beat(h));
   pop=Math.max(pop,beat(d.release,2.7)*.59);break}
 case 6:{
   P=env(24,106,d.detonate,d.detonate+22);
   C=env(28,119,d.release-8,d.release+11);
   pop=Math.max(beat(d.impact),beat(d.detonate,4.8));
   trail=env(33,54,102,123)*.62+env(123,137,d.impact,d.impact+14);break}
 case 7:{
   let end=d.break??d.fire??222;
   for(const k of d.hits||[]){P+=.334*s(k-1,k+7,f);pop=Math.max(pop,beat(k))}
   P*=s(end+12,end,f); C=P*.38;
   trail=.84*env(26,44,221,242);
   pop=Math.max(pop,beat(d.fire),beat(d.break));weak=d.break?env(221,232,319,351):0;break}
 case 8:{
   const last=d.break??d.fire;
   B=env(9,60,last,last+14);P=env(81,145,last,last+20);
   C=P*.69;
   for(let h of d.hits)if(h<last)pop=Math.max(pop,beat(h));
   pop=Math.max(pop,beat(d.fire),beat(d.break));
   weak=d.break?env(last,last+9,last+68,last+107):0;break}
 case 9:{
   const cancelled=b==='PincerCancel';
   B=env(16,78,d.r,d.catch);P=cancelled?0:env(139,225,252,272);
   C=env(50,90,d.r,d.catch);space=1-s(164,228,f);
   pop=Math.max(beat(d.fire),beat(d.catch),beat(116)*.6);
   off=f>=124&&f<146;trail=env(61,91,d.r+13,d.catch)*.89;break}
 case 10:{
   if(b==='VerdictDefer'){B=.36*env(0,21,42,81);break}
   B=env(8,63,470,500);P=env(94,179,459,483);
   C=env(115,187,461,475);weak=env(493,510,721,823);
   pop=Math.max(beat(186),beat(370)*.52,beat(460,5));trail=env(424,449,466,484);break}
 }
 return {P:sat(P),B:sat(B),C,space,pop,trail,weak,off};
}
// Only the required half-frame interval is sampled. Histories are independent of playback direction.
function rememberSword(i,f,k){
 if(!k||k.trail<.001||k.off)return null;
 const a=clips[i],key=a.clip;
 if(!bladeHistory.has(key))bladeHistory.set(key,[]);
 let cache=bladeHistory.get(key),start=Math.max(0,f-6.7);
 if(a.num===4&&a.branch!=='Normal'&&f>=131)start=Math.max(start,FoldTiming.branches[a.branch].hidden[1]);
 if(a.num===9&&f>=146)start=Math.max(start,146);
 for(let t=Math.floor(2*start);t<=Math.ceil(2*f);t++)if(!cache[t]){
   selectPose(i,t*.5);cache[t]={p:grip.getWorldPosition(vec()),q:bladeWorldRotation()};
 }
 poses[i]=cache;return start;
}
function trailPass(m,k,start){
 if(start==null||start>=m.f-.05)return;
 const {i,f,t,num:n}=m;
 let mode=k.C<.35?2:k.space>.52?-2:-1;
 for(let sign of [-1,1]){
   const tipAt=(a,x)=>trackSword(i,mix(f,start,a),sign*x);
   const size=s(.055,.67,tipAt(0,tip).distanceTo(tipAt(.86,tip)));
   if(size<.01)continue;
   for(let j=0;j<20;j++){
     const u=j/19,edge=j===19||j===17,inner=j===0;
     const pts=curve(22,r=>tipAt(r,.234+.478*u));
     const en=size*k.trail*(n===7?.59:n===4?.51:.84)*(.31+.69*u);
     filament(pts,edge?.0038:inner?.0022:.028,en*(edge?.92:inner?.48:.024),1,j===17?2:mode,t);
   }
 }
}
function renderExtended(i,j,enabled){
 cut=i;fxOn=enabled;
 const item=clips[i],f=Math.min(item.frames-1,Math.max(0,j)),num=item.num;
 let data=[null,null,null,QuakeTiming,FoldTiming,SnareTiming,BurstTiming][num]||FinaleTiming;
 const d=data.branches[item.branch],prm={...item,i,j:f,f,d},k=powerAt(prm);
 const start=enabled?rememberSword(i,f,k):null;
 const m=Object.assign(prm,poseAt(i,f)),aim=vec();
 const {t,p,q}=m;
 road.visible=num===10;
 siegeFX.hide();riftGround.root.visible=riftSky.root.visible=false;
 for(const rim of rims)rim.group.visible=false;
 lamps.forEach(l=>l.intensity=0);finish.uniforms.warpAt.value.set(0,0,0,0);
 const P=enabled?k.P:0,B=enabled?k.B:0,E=enabled&&!k.off?k.C:0,shock=enabled?k.pop:0;
 m.E=E;
 U.tm.value=t;U.pole.value.copy(p);U.axe.value.copy(X).applyQuaternion(q);
 U.leftTip.value.copy(m.at(-tip));U.rightTip.value.copy(m.at(tip));U.epic.value.copy(p);
 U.energy.value=E;U.flash.value=shock*.39;U.purple.value=E;U.spaceMix.value=k.space;U.violet.value=1;
 flow.level.value=enabled&&!k.off?.58+.49*E+.27*shock:0;flow.reach.value=enabled&&!k.off?.83:-1;
 flow.edgePhase.value=t*.91;flow.boost.value=.19*shock;
 const a=enabled?.145+P:0,b=enabled?.13+1.03*B:0;
 glove.gPower.value=a;glove.gSpace.value=b;glove.pulseP.value=P;glove.pulseB.value=B;glove.dark.value=enabled?1:0;

 cx.setFromMatrixColumn(cam.matrixWorld,0);cy.setFromMatrixColumn(cam.matrixWorld,1);
 wires.start();flares.start();
 if(enabled){
   const base=currentBase=phaseEffect(Math.min(7,num));
   if(num===4)base.set(item.clip,f,cam);
   else base.update(item.clip,f,{id:item.route,airborne:item.airborne,returning:item.returning});

   gemFx({...m,i:4,p:a,b,P,B,shock});
   if(!k.off&&!(window.version2&&num===4&&d.entry&&f>=106&&f<=145)){
     bladeEdge(m);lastingGold(m,.23*(1-E));trailPass(m,k,start);
   }
   if(num<7)window.earlyFX(m,kit);else window.lateFX(m,kit);
   if(E>.04&&lightSlot<=4)kit.light(m.at(.27,.04,.061),k.space>.5?0x268aff:0xa045ff,.033*E);
 }
 if(enabled&&window.version2)revision(Object.assign(m,{P,B,shock,hidden:k.off}),aim);
 wires.flush();flares.flush();
 return {attack:shock,charge:m.E,gems:[P,B],clock:t,post:finish.uniforms,grade:U.gradeV.value};
}
'use strict';
// One timeline, shared by real-time scrubbing and the movie. All distances in rig coordinates.
let siegeFX, riftGround, riftSky, rims;
const skyRise=2.64845, poses=[];
function* setupCombat(){
 siegeFX=window.createSiegeFX(T,world,model,window.SiegeTiming);
 yield;
 riftGround=window.TitanRiftFX({THREE:T,scene:world,model});
 yield;
 riftSky=window.TitanAirRiftFX({THREE:T,scene:world,model});
 yield;
 const data=new Uint8Array(256*256*4);
 // 这是平铺的随机噪声，不必为每个通道求一次三角函数。
 let seed=422;
 for(let i=0;i<data.length;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   data[i]=seed>>>24;
 }
 const noise=new T.DataTexture(data,256,256);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;
 noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true;
 rims=[1,-1,1,-1].map(sign=>window.pocketRim(T,world,{time:U.tm,grain:un(noise)},{texture:noise},{texture:noise},sign));
}
function selectPose(i,f){
 const src=clips[i].clip;
 if(action!==actions[src]){
    if(action)action.stop();
    action=actions[src];action.reset().setLoop(T.LoopOnce,1).play();action.paused=true;action.clampWhenFinished=true;
 }
 if(i>=10)model.position.set(0,0,0);else model.position.set(0,i>=8&&f<27?-skyRise:0,i<5?0:i===7||f<27?-3.35:f<54?-.49:0);
 action.time=f/60;mixer.update(0);model.updateMatrixWorld(true);
}
// The portal temporarily scales the blade to zero. Its transform cannot be
// decomposed in those frames, but the parent and local rotations remain valid.
function bladeWorldRotation(){
 const q=new Q();
 if(grip.scale.x&&grip.scale.y&&grip.scale.z)return grip.getWorldQuaternion(q);
 return grip.parent.getWorldQuaternion(q).multiply(grip.quaternion).normalize();
}
function poseAt(i,f){
 selectPose(i,f);skin.skeleton.update();
 const pt=k=>model.getObjectByName(k).getWorldPosition(vec());
 const q=bladeWorldRotation(),p=grip.getWorldPosition(vec()),at=(x,y=0,z=0)=>vec(x,y,z).applyQuaternion(q).add(p);
 function vt(id){let v=vec();titanRead(skin,id,v);return v.applyMatrix4(skin.matrixWorld)}
 const palm=vt(642035),gem=vt(670879),blue=vt(691502),back=gem.clone().lerp(blue,.5);
 const wrist=pt('HandL'),elbow=pt('ForearmL'),fingers=['Index','Middle','Ring','Pinky','Thumb'].map(b=>[1,2,3].map(k=>pt(b+k+'L')));
 const n=back.clone().sub(palm).normalize(),axis=wrist.clone().sub(elbow).normalize();
 return {i,f,j:f,t:f/60,p,q,at,palm,gem,blue,back,n,axis,fingers,wrist,elbow,hit:at(.30,.016,-.016),face:pt('Head'),hips:pt('Hips')};
}
// Cache true half-frame blade transforms. Break the history at both spatial jumps.
function prepareTrail(i,f){
 // 破城突袭只读最近 5.35 帧，裂隙还要回读固定的 54–64 帧。
 if(i===7)return;
 const cache=poses[i]??=[];
 const start=i<5?Math.max(154,f-6):40,end=i<5?Math.min(f,286):83;
 for(let k=Math.floor(start*2);k<=Math.ceil(end*2);k++){
   if(cache[k])continue;
   selectPose(i,k*.5);
   cache[k]={p:grip.getWorldPosition(vec()),q:bladeWorldRotation()};
 }
}
function trackSword(i,f,d){
 const k=Math.floor(2*f),a=poses[i][k],b=poses[i][k+1]||a,u=2*f-k;
 return vec(d,0,0).applyQuaternion(a.q.clone().slerp(b.q,u)).add(a.p.clone().lerp(b.p,u));
}
function ribbons(m,en){
 if(en<.012)return;
 const {i,f,t}=m,gate=i>=5,start=gate?(f<54?40:54):154;
 const last=Math.max(start,f-(gate?7.5:5.35));
 if(f-last<.1)return;
 for(let h of [-1,1]){
   const point=(x,d)=>trackSword(i,mix(f,last,x),h*d);
   let speed=s(.021,.58,point(1,tip).distanceTo(point(0,tip)));
   if(speed<.003)continue;
   for(let a=0;a<=29;a++){
     const z=a/29,bright=a===29||a===27||a===2;
     const ps=curve(27,u=>point(u,.245+z*.4675));
     filament(ps,bright?.0047:.028,en*speed*(gate&&h===1?.21:.79)*(bright?.79:.026)*(.17+z*.83),1,a===27?2:gate?-2:-1,0,0);
   }
   for(let j=0;j<6;j++){
     let d=.49+.212*rn(j+14);
     const line=path(57*j+h,32,.022,t*9,u=>point(u,d).addScaledVector(Y,u*(j-2.5)*.012));
     filament(line,.00135,.34*en*speed,1,gate?-2:-1,t);
   }
 }
}
function glowGate(gate,y,z,xr,yr,open,pulse){
 gate.group.visible=open>.005;if(!gate.group.visible)return;
 const l=gate.lens;
 gate.group.position.set(0,y,z);gate.group.scale.set(xr/1.62,yr/1.62,.53);
 l.rx.value=l.ry.value=1.62;l.viewport.value.set(beauty.width,beauty.height);
 l.amount.value=.75*open;l.hit.value=.22*pulse;l.spark.value=.008*open+.014*pulse;
 l.snap.value=.021*pulse;l.shock.value=.38*pulse;gate.lamp.intensity=.052*open;
}
function distort(p,radius,strength){
 if(!strength)return;
 const ndc=p.clone().project(cam);
 finish.uniforms.warpAt.value.set(.5+.5*ndc.x,.5+.5*ndc.y,radius,strength);
}
function riftPass(m){
 const {i,f,t}=m,air=i>=8,stop=i===7,hit=i===5||i===8,off=air?skyRise:0;
 (air?riftSky:riftGround).update(f,stop?'cancel':hit?'hit':'miss',true,false);
 let a=s(7,17,f)*s(stop?33:30,stop?18:25,f);
 let b=stop?0:s(12,22,f)*s(74,57,f),pop=g(f-54,3.22);
 const from=-2.88-(stop?0:1.24*s(15,27,f)),to=.25-.976*s(53,62,f);
 glowGate(rims[0],.754,from,.98*(.06+.94*a),.838*(.28+.72*a),a,g(f-17,3));
 glowGate(rims[1],.754+off,to,.976*(.035+.965*s(0,.98,b))+.087*pop,.838*(.3+.7*b)+.068*pop,b,pop);
 if(stop){
   starburst(vec(0,.77,from),(f-18)/21,.87,t,.73,15,78);return;
 }
 if(f<27)distort(vec(0,.76,from),.38,.005*g(f-17,5));
 else if(f<69)distort(vec(0,.75+off,to),.29+.28*s(51,65,f),.012*pop);
 // A fading slit floats in the swept plane, following the actual striking tip.
 let cut=s(54,60,f)*s(79,62,f);
 if(cut>.003){
   const end=Math.min(64,f),point=u=>trackSword(i,mix(54,end,u),-tip);
   for(let j=-2;j<=2;j++){
     const line=curve(34,u=>point(u).addScaledVector(Y,j*.013*sin(u*PI)));
     filament(line,j===0?.006:.002,cut*(j===0?1.62:.53),.81,j===0?2:-2,t,1);
   }
   for(let k=0;k<68;k++){
      const u=rn(k+278),age=s(53+u*10,78+u*5,f);
      const dir=vec(rn(k)-.59,.5-rn(k+28),rn(k+371)).normalize();
      const p=point(u).addScaledVector(dir,age*(.077+.4*rn(54*k)));
      flare(p,.017*(1-age),.0021,cut*.78,k%7===0?11:16,dir);
   }
 }
 if(hit){
   const p=trackSword(i,59,-tip);
   starburst(p,(f-59)/18,2.1,t,.69,15,91);
   starburst(p,(f-59)/14,1.55,t,.47,10,45);
   flare(p,.79,.019,1.05*g(f-59,1.94),15);
   lampAt(4,p,0x67ceff,.29*g(f-59,2.5));
 }
}
function siegePass(m){
 const {i,f,t,at,palm}=m;
 siegeFX.update(clips[i].clip,f);
 siegeFX.reticle.visible=false;
 const power=s(25,37,f)*s(62,44,f);
 if(power>.01){
  const end=at(.29*(1-s(34,52,f)),.021,.034);
  for(let k=0;k<6;k++){
    const arc=path(k*49,39,.032,t*26,u=>palm.clone().lerp(end,u).addScaledVector(Y,.029*(k-1.8)*sin(u*PI)),s(24,36,f));
    filament(arc,k>1?.0016:.0032,power*(k>1?.61:1.51),.37,-1,t*14);
    const p=arc[21],q=p.clone().add(vec((rn(k)-.5)*.12,.034*(k-3),.031));
    filament(path(k*51,15,.016,t*21,u=>p.clone().lerp(q,u)),.00122,.7*power,1,-1);
  }
  lampAt(4,end,0x9f4bff,.047*power);
  starburst(end,(f-37)/21,1.12,t,.26,5);
  flare(end,.33,.014,power*1.48,6);flare(end,.13,.12,power*.89,5);
 }
 const hit=[222,213,213,201,201][i],glide=s(153,169,f)*s(hit+6,hit-2,f);
 let fill=s(40,68,f),en=m.E;
 if(en>.006)for(let sign of [-1,1]){
    const front=.707*fill,point=at(sign*front,.01,.02);
    for(let k=0;k<5;k++){
      const seed=sign*170+k*127+Math.floor(t*13),phase=t*7+k*.2;
      const h=k%2?1:-1;
      const line=path(seed,50,.029+glide*.017,t*17,u=>{
       let x=u*front,d=.025+.061*sin(PI*u);
       return at(sign*x,h*d*(.79+cos(phase+u*7)*.47),.029+.042*sin(u*8+phase));
      });
      filament(line,.00145+glide*.00036,en*(.29+.39*rn(seed+1))*(1-.42*glide),.24,-1,t*3);
      let q=line[19].clone().add(vec(.085*h,.114*cos(phase),-.11*glide));
      filament(path(seed,16,.02,t*13,u=>line[19].clone().lerp(q,u)),.0011,en*.52,.95,-1);
    }
    flare(point,.186,.14,.36*en+.88*g(f-66,4),5);
    flare(point,.242,.009,.72*en,6);
    starburst(point,(f-65)/15,.92,t,.22,5);
    if(glide>.002)for(let j=0;j<8;j++){
      const u=fract(t*3.1+rn(j*17));
      const trail=path(j,38,.046,t*14,a=>at(sign*(.325+.38*rn(j+11)),(j-4)*.021,.012).add(vec(.1*a*sin(j*4),-(i>=3?.44:.12)*a,-1.52*a*(.44+u))));
      filament(trail,.00145+.002*rn(j),glide*.57*(1-u),1,j%6===0?2:-1,t);
    }
 }
 if(i===0||i===1||i===3){
   const p=i===0?vec(-.031,.585,6.72):i===1?vec(0,.76,5.265):vec(0,1.92,4.24);
   distort(p,.053+.43*s(hit,hit+17,f),.009*g(f-hit-4,6));
 }
}
function renderSkill(i,j,active=true){
 resetPhase();
 beginRevision(active);
 if(i>=10)return renderExtended(i,j,active);
 cut=i;fxOn=active;
 const f=Math.max(0,Math.min(clips[i].frames-1,j)),rift=i>=5,stop=i===7;
 prepareTrail(i,f);
 const m=poseAt(i,f),aim=vec(),t=m.t;
 if(window.debugPose){const fmt=v=>v.toArray().map(x=>Math.round(x*1000)).join(',');console.log(i+' '+f,...[m.hips,m.face,m.at(-tip),m.at(tip),m.palm].map(fmt))}
 const impact=[222,213,213,201,201,59,59,18,59,59][i];
 const landed=[0,1,3,5,8].includes(i),flash=active&&landed?g(f-impact,2.1):0;
 const charge=active?(rift?(stop?0:s(24,47,f)*s(81,62,f)):s(38,67,f)*s(impact+18,impact-1,f)):0;
 const on=active?(rift?s(1,13,f)*s(stop?34:72,stop?18:52,f):s(14,34,f)*s(impact+6,impact-10,f)):0;
 const P=rift?0:on,B=rift?on:0,p=active?.18+.97*P:0,b=active?.13+1.18*B:0;
 const shock=flash+(active?(rift?stop?0:g(f-54,3):g(f-39,3)+.65*g(f-66,4)+.72*g(f-168,4)):0);
 m.E=charge;U.tm.value=t;U.pole.value.copy(m.p);U.axe.value.copy(X).applyQuaternion(m.q);
 U.leftTip.value.copy(m.at(-tip));U.rightTip.value.copy(m.at(tip));
 U.epic.value.copy(m.p);U.energy.value=charge;U.flash.value=.62*flash;
 U.violet.value=1;U.purple.value=charge;U.spaceMix.value=rift?1:0;
 flow.level.value=active?.56+.57*charge+.3*shock:0;flow.reach.value=active?.83:-1;
 flow.edgePhase.value=t*.88;flow.boost.value=.21*shock;
 glove.gPower.value=p;glove.gSpace.value=b;glove.pulseP.value=P;glove.pulseB.value=B;glove.dark.value=active?1:0;

 cx.setFromMatrixColumn(cam.matrixWorld,0);cy.setFromMatrixColumn(cam.matrixWorld,1);
 wires.start();flares.start();lamps.forEach(l=>l.intensity=0);
 finish.uniforms.warpAt.value.set(0,0,0,0);
 siegeFX.hide();riftGround.root.visible=riftSky.root.visible=false;rims.forEach(k=>k.group.visible=false);
 for(const v of [riftGround,riftSky]){
    if(v.bot.parent!==v.root)v.root.add(v.bot);
 }
 if(active){
   gemFx({...m,i:rift?5:4,p,b,P,B,shock});
   bladeEdge(m);lastingGold(m,.31*(1-charge));
   const tint=rift?0x2284ff:0x993cff;
   lampAt(2,m.at(.44,.03,.12),tint,.041*charge+.033*shock);
   lampAt(3,m.at(-.44,.04,.12),tint,.035*charge+.017*shock);
   if(rift)riftPass(m);else siegePass(m);
   if(!stop)ribbons(m,rift?s(48,54,f)*s(75,63,f):s(163,175,f)*s(impact+13,impact,f));
 }
 if(active&&window.version2)revision({...clips[i],...m,P,B,shock},aim);
 wires.flush();flares.flush();return {attack:shock,charge:m.E,gems:[P,B],clock:t,post:finish.uniforms,grade:U.gradeV.value};
}
'use strict';
// Each fragment has a birth frame, a release velocity, and an analytic floor contact.
// Every draw list is rebuilt from local time, including when scrubbing backwards.
function makeAftermath(){
 const root=add(new T.Group());root.name='Fracture, rubble and pressure dust';
 const matrix=new T.Object3D(),color=new T.Color(),up=vec(0,1,0);
 const cap=1250,stoneGeo=new T.DodecahedronGeometry(1,0);
 const pos=stoneGeo.attributes.position;
 for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),k=.73+.35*rn(Math.round(260*x+61*y+33*z));
   pos.setXYZ(i,k*(x+.19*z),y*k,z*k);
 }
 stoneGeo.computeVertexNormals();
 const rubble=new T.InstancedMesh(stoneGeo,new T.MeshStandardMaterial({roughness:.89,flatShading:true,metalness:.12}),cap);
 const blob=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   transparent:true,depthWrite:false,vertexShader:'varying vec2 c;void main(){c=position.xy;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 c;void main(){gl_FragColor=vec4(.001,.001,.005,.69*exp(-3.*dot(c,c)));}'
 }),cap);
 const node=(o,order)=>{o.frustumCulled=false;o.renderOrder=order;root.add(o);return o};
 node(rubble,1);node(blob,-28);
 const bill=()=>{const q=new T.InstancedBufferGeometry(),v=new T.PlaneGeometry(2,2);
   q.setIndex(v.index);q.setAttribute('position',v.attributes.position);return q};
 const fogG=bill();
 const channel=(name)=>{const b=new T.InstancedBufferAttribute(new Float32Array(460*4),4);b.setUsage(T.DynamicDrawUsage);fogG.setAttribute(name,b);return b};
 const puffs=channel('body'),params=channel('attr');
 const mist=node(new T.Mesh(fogG,new T.ShaderMaterial({depthWrite:false,transparent:true,
  vertexShader:`attribute vec4 body,attr;varying vec2 st;varying vec4 k;
   void main(){st=position.xy;k=attr;
   vec4 pt=modelViewMatrix*vec4(body.xyz,1.);pt.xy+=vec2(st.x,st.y*attr.z)*body.w;
   gl_Position=projectionMatrix*pt;}`,
  fragmentShader:`varying vec2 st;varying vec4 k;`+noise+`
   void main(){
    float r=dot(st,st);if(r>1.)discard;
    vec2 q=st*1.78+k.w;
    float d=fb(q+fb(q*1.51)*1.41);
    float a=(1.-smoothstep(.11,1.,r))*smoothstep(.12,.86,d)*k.x;
    vec3 c=mix(vec3(.096,.084,.078),vec3(.22,.124,.41),max(0.,k.y));
    if(k.y<-.1)c=vec3(.061,.181,.38);
    gl_FragColor=vec4(c*(.55+1.25*d),a);
   }` })),14);
 const marks=[],roughSurface=new T.PlaneGeometry(2,2);
 for(let i=0;i<5;i++){
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{state:un(new T.Vector4()),ink:un(vec()),gap:un(100)},
    vertexShader:'varying vec2 v;void main(){v=vec2(position.x,-position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 v;uniform vec4 state;uniform vec3 ink;uniform float gap;`+noise+`
    void main(){
      vec2 q=v;float grow=state.x,heat=state.y;
      if(gap<10.&&cos(atan(q.x,q.y)-gap)>.961)discard;
      bool cut=state.z>.5;
      if(cut&&(v.y*.5+.5>grow))discard;
      float gr=fb(q*vec2(8.,cut?36.:8.)+state.w);
      float line=n(q*vec2(56.,cut?96.:51.));
      float r=length(q)+.11*(gr-.5);
      float edge=1.-smoothstep(.63,1.,r);
      float mask=1.-smoothstep(grow-.045,grow+.035,r);
      float vein=abs(fract(atan(q.x,q.y)*2.388+.34*gr+fb(q*15.)*.54)-.5)*r;
      float a=abs(fract(atan(q.x,q.y)*5.093+.98*gr+r*1.78)-.5)*r;
      vein=min(vein,.008+a);
      float life=1.-smoothstep(.08,.84,r);
      if(cut){
        r=abs(q.x+.35*(gr-.49)+.041*(line-.48));mask=1.-smoothstep(.92,1.,abs(q.y));edge=1.-smoothstep(.16,.87,r);
        vein=min(r*.23,abs(fract((q.y+abs(q.x)*.13)*12.+gr*1.14)-.5)*.28+.17*r*r);
        life=1.-smoothstep(.02,.56,r);
      }
      if(edge*mask<.005)discard;
      float core=bell(vein/.0072),border=bell(vein/.019);
      vec3 light=ink*(.23*life+2.59*core+border*.47)*(gr+.17)*heat*(cut?.52+.73*line:1.);
      vec3 c=mix(vec3(.004,.006,.009),vec3(.069,.05,.042)*line,life*(1.-border))+light;
      gl_FragColor=vec4(c,edge*mask*min(.98,.18+.54*life+.79*border));
    }`});
   mat.forceSinglePass=true;
   const o=node(new T.Mesh(roughSurface,mat),-12+i);o.rotation.x=-PI/2;marks.push(o);
 }
 // A recessed triangular bowl replaces the floor inside the impact radius.
 const coords=[],inks=[],steps=48;
 function basinPoint(k,l){
   const a=TAU*k/steps,d=[.001,.36,.71,1.05,1.23][l],rr=d*(1+.055*rn(89*(k%steps)));
   return [sin(a)*rr,[-.368,-.325,-.18,.008,-.043][l]+(rn(k%steps+61*l)-.51)*.065,cos(a)*rr];
 }
 for(let j=0;j<4;j++)for(let k=0;k<steps;k++){
   const a=basinPoint(k,j),b=basinPoint(k+1,j),c=basinPoint(k,j+1),d=basinPoint(k+1,j+1);
   coords.push(...a,...c,...b,...b,...c,...d);
   let l=.016+.044*rn(21*k+j);
   for(let t=0;t<6;t++)inks.push(l*.76,l*.65,l*1.48);
 }
 const bowlG=new T.BufferGeometry();bowlG.setAttribute('position',new T.Float32BufferAttribute(coords,3));bowlG.setAttribute('color',new T.Float32BufferAttribute(inks,3));bowlG.computeVertexNormals();
 const bowl=node(new T.Mesh(bowlG,new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide})),1);
 let n,sh,fog,scars;
 const start=()=>{
   n=sh=fog=scars=0;root.visible=true;bowl.visible=false;
   marks.forEach(o=>o.visible=false);
 };
 function draw(x,y,z,w,h,l,a,b,c,ink=0x666973,shade=true){
   if(w<.00065||n>=cap)return;
   matrix.position.set(x,y,z);matrix.rotation.set(a,b,c);matrix.scale.set(w,h,l);matrix.updateMatrix();
   rubble.setMatrixAt(n,matrix.matrix);rubble.setColorAt(n++,color.set(ink).multiplyScalar(.51));
   if(shade&&y<.41){
     matrix.position.set(x,.005,z);matrix.rotation.set(-PI/2,0,b);
     matrix.scale.set(w*1.8+h,.97*l*1.95+h,1);matrix.updateMatrix();blob.setMatrixAt(sh++,matrix.matrix);
   }
 }
 function dust(p,r,life,level,tint,seed,aspect=.74){
   if(level<.005||r<=0||fog>=460)return;
   puffs.setXYZW(fog,p.x,p.y,p.z,r);params.setXYZW(fog,level,tint,aspect,seed+.52*life);fog++;
 }
 function dart(p,v,age,size,seed,ink,ttl=87){
   if(age<0||age>ttl)return;
   const t=age/60,drop=Math.max(0,p.y-.42*size);
   const first=(v.y+Math.sqrt(v.y*v.y+19.62*drop))/9.81;
   const post=Math.max(t-first,0),hop=Math.max(0,.24*(9.81*first-v.y)*post-4.905*post*post);
   const fly=Math.min(t,first),travel=fly+.39*Math.min(.23,post)+.063*(1-exp(-8*post));
   let q=p.clone().addScaledVector(v,travel);q.y=Math.max(size*.36,p.y+v.y*fly-4.905*fly*fly)+hop;
   const w=size*s(ttl,ttl-14,age),spin=travel*(6+13*rn(seed*5));
   draw(q.x,q.y,q.z,w,w*(.39+.5*rn(seed)),w*(.51+.58*rn(seed+5)),spin+seed,seed-spin*.77,spin*.57,ink);
   if(t<first&&seed%4===0)flare(q,w*1.96,w*.44,.26*s(.53,0,t),11,v);
 }
 function stamp(p,w,h,grow,heat,kind=0,seed=1,tint=0,gap=100){
   if(grow<=0||scars===marks.length)return;
   const o=marks[scars++];o.visible=true;o.position.set(p.x,.0037+.0004*scars,p.z);
   o.scale.set(w,h,1);const u=o.material.uniforms;
   u.state.value.set(grow,heat,kind,seed);u.gap.value=gap;
   u.ink.value.set(...(tint===1?[1.62,.31,.035]:tint===2?[.036,.53,1.74]:[.62,.048,1.75]));
 }
 function crater(p,r,lift,heat){
   if(r<.005)return;
   U.craterV.value.set(p.x,p.z,r*.99,1);
   bowl.position.set(p.x,0,p.z);bowl.scale.set(r,r,r);bowl.visible=true;
   bowl.material.emissive.setRGB(.106*heat,.016*heat,.34*heat);
   for(let j=0;j<68;j++){
     const a=TAU*j/68,x=sin(a),z=cos(a),rr=r*(.985+.141*rn(j+24));
     let w=r*(.064+.073*rn(j*17));
     draw(p.x+x*rr,w*(.22+lift*rn(j+77)),p.z+z*rr,w,.65*w,w*1.86,.52*rn(j)+lift*.19,a,.21*rn(j),j%3?0x504553:0x786450);
     if(j%3===0)flare(vec(p.x+x*rr,w*.78,p.z+z*rr),w*.91,w*.54,.46*heat,j%2?11:6);
   }
 }
 function floaters(p,amount,clock,r,side=0,count=60){
   if(amount<.008)return;
   for(let j=0;j<count;j++){
     const id=914+j*49,az=rn(id)*TAU+clock*(.17+.13*rn(id+73));
     let radial=r*(.48+.59*rn(id+11))*(1-.14*amount);
     let y=(.041+(.47+.44*r)*rn(id+3))*(.82+.16*sin(5*clock+id))*amount;
     const w=(.008+.027*rn(67+j)**2)*Math.sqrt(r)*s(0,.24,amount);
     const x=p.x+sin(az)*radial,z=p.z+cos(az)*radial;
     draw(x,y+w*.43,z,w,w*.74,w*1.18,clock*2+id,j*.37,clock,side?0x677787:0x82737c);
     if(j%4===0)flare(vec(x,y+w*.75,z),w*1.4,w*.53,.34*amount,side?16:6);
   }
 }
 function shock(p,age,range,speed,size,count,seed,skip=null,tint=.26){
   if(age<0)return;
   for(let i=0;i<count;i++){
     const h=seed+i*21,z=rn(h)*TAU,x=sin(z),y=cos(z);
     if(skip&&skip(z))continue;
     const d=range*pow(rn(h+21.6),.65),k=age-d*60/speed-rn(h+17)*2.3;
     if(k<0||k>95)continue;
     const from=vec(p.x+x*d,.026,p.z+y*d),mag=(.68+rn(h+311)*1.1)*(1-.28*d/range);
     const width=size*(.14+.89*rn(h*16)**2);
     dart(from,vec(x*mag,mag*(.51+1.17*rn(h+12)),y*mag),k,width,h,i%4?0x716c76:0x9f927c);
     if(i%3===0){
       const v=sat(k/39);
       dust(from.add(vec(x*v*.57,.056+v*.17,y*v*.57)),(.073+.32*v)*mag,v,.61*s(0,4,k)*s(39,9,k),tint,h,.55);
     }
   }
 }
 function flush(){
   rubble.count=n;blob.count=sh;fogG.instanceCount=fog;
   for(const o of [rubble,blob]){o.visible=!!o.count;titanUpload(o.instanceMatrix,o.count)}
   if(n)titanUpload(rubble.instanceColor,n);
   mist.visible=!!fog;
   titanUpload(puffs,fog);titanUpload(params,fog);
 }
 return {start,flush,hide(){root.visible=false},draw,dart,dust,stamp,crater,floaters,shock};
}

'use strict';
// V2: transient fronts are evaluated at absolute clip time, including at fractional frames.
// Every phase and position below is derived from the same event data as the motion.
(() => {
 let root,fronts,fog,attrib,count;
 const common=`
 uniform sampler2D grain;
 float noise2(vec2 xy){return texture2D(grain,(xy+.5)/128.).g;}
 float eddies(vec2 uv){
    mat2 turn=mat2(1.57,1.55,-1.55,1.57);
    float h=.54*noise2(uv);uv=turn*uv+3.1;
    h+=.27*noise2(uv);uv=turn*uv+14.57;
    return h+.13*noise2(uv)+.06*noise2(turn*uv);
 }
 `;
 function build(){
   root=new T.Group();root.name='V2 | pressure fronts';world.add(root);
   const bytes=new Uint8Array(128*128*4);
   for(let j=0;j<bytes.length;j++)bytes[j]=rn(167+j)*256;
   const tex=new T.DataTexture(bytes,128,128);tex.wrapT=tex.wrapS=T.RepeatWrapping;
   tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true;
   const ball=new T.SphereGeometry(1,72,44);
   fronts=Array.from({length:3},()=>{
     const mat=new T.ShaderMaterial({
       transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
       uniforms:{grain:{value:tex},phase:{value:0},energy:{value:0},cut:{value:0},frost:{value:0}},
       vertexShader:`varying vec3 d,eye;varying float height;
       void main(){
         d=position;vec4 w=modelMatrix*vec4(position,1.);
         eye=cameraPosition-w.xyz;height=w.y;
         gl_Position=projectionMatrix*viewMatrix*w;
       }`,
       fragmentShader:common+`
       uniform float cut,phase,energy,frost;
       varying vec3 d,eye; varying float height;
       void main(){
         vec3 n=normalize(d);
         float lane=abs(atan(n.x,n.z))-cut;
         if((cut>0.&&lane<0.)||height<.005)discard;
         vec2 p=vec2(n.x+.81*n.z,n.y-.27*n.z);
         float a=eddies(p*6.+vec2(phase*.7,phase));
         float b=eddies(p*14.+vec2(4.*a,phase*2.1));
         float ring=abs(n.y+.138*(a-.5)+.082*(b-.5));
         float fibre=abs(.49-b+.18*(a-.5));
         float shimmer=exp(-fibre*60.)*smoothstep(.31,.68,a);
         float crest=exp(-ring*46.)*.33+exp(-ring*14.)*.042;
         vec3 N=normalize(cross(dFdx(eye),dFdy(eye)));
         float rim=pow(max(0.,1.-abs(dot(N,normalize(eye)))),3.);
         vec3 heat=mix(vec3(.74,.074,2.8),vec3(.16,1.42,3.1),frost);
         vec3 border=mix(vec3(1.04,.34,1.63),vec3(.53,1.34,2.),frost);
         float seam=cut>.0?exp(-max(lane,0.)*39.)*length(n.xz):.0;
         vec3 col=heat*(shimmer*.48+.075*b*b+crest)+border*(rim*(.28+shimmer)+seam*.68);
         gl_FragColor=vec4(col*energy*(gl_FrontFacing?1.:.44),1.);
       }`
     });
     mat.forceSinglePass=true;
     const obj=new T.Mesh(ball,mat);obj.renderOrder=13;root.add(obj);return obj;
   });
   // Small normal-blended puffs leave a cool, dark wake behind the hot additive front.
   const tile=new T.PlaneGeometry(2,2),geo=new T.InstancedBufferGeometry();
   geo.index=tile.index;geo.setAttribute('position',tile.attributes.position);
   attrib=['centreSize','ageSeed'].map(key=>{
      const channel=new T.InstancedBufferAttribute(new Float32Array(4*192),4);
      channel.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,channel);return channel;
   });
   fog=new T.Mesh(geo,new T.ShaderMaterial({
     transparent:true,depthWrite:false,uniforms:{grain:{value:tex}},
     vertexShader:`attribute vec4 centreSize,ageSeed;varying vec2 uv2d;varying vec4 data;
       void main(){data=ageSeed;uv2d=position.xy;
         vec4 p=modelViewMatrix*vec4(centreSize.xyz,1.);
         p.xy+=position.xy*centreSize.w*vec2(1.12,.83);
         gl_Position=projectionMatrix*p;
       }`,
     fragmentShader:common+`
       varying vec2 uv2d; varying vec4 data;
       void main(){
          float a=data.x,b=data.y;vec2 q=uv2d;
          float angle=a*(1.+fract(b*.78)*2.)+b*4.;
          float c=cos(angle),s=sin(angle);
          vec2 spin=mat2(c,s,-s,c)*q;
          float n=eddies(3.12*spin+vec2(b*11.5,-a*1.7));
          float detail=eddies(7.*spin+vec2(b*.42,2.6*n));
          float alpha=1.-smoothstep(.04,.99,length(q)+.62*(.53-n));
          float edge=smoothstep(.27,.84,n*.6+detail*.4);
          vec3 body=mix(vec3(.028,.026,.051),vec3(.31,.26,.36),edge);
          vec3 ember=mix(vec3(.77,.15,1.12),vec3(.26,.67,1.2),data.w);
          body+=ember*max(.0,.75-a)*(.28+.86*edge);
          gl_FragColor=vec4(body,alpha*data.z*(.24+edge*.9));
       }`
   }));
   fog.frustumCulled=false;fog.renderOrder=11;root.add(fog);
 }
 function shell(i,p,yaw,r,h,energy,phase,cut=0,frost=0){
   if(r<.015||h<.015||energy<.004)return;
   const mesh=fronts[i],u=mesh.material.uniforms;
   mesh.visible=true;mesh.position.copy(p);mesh.scale.set(r,h,r);mesh.rotation.y=yaw;
   u.phase.value=phase;u.energy.value=energy;u.cut.value=cut;u.frost.value=frost;
 }
 function mist(p,k,r,opacity,j,blue=0){
   if(k<=0||k>=1||opacity<=.003)return;
   attrib[0].setXYZW(count,p.x,p.y,p.z,r*(.28+.99*Math.sqrt(k)));
   attrib[1].setXYZW(count,k,j,opacity*s(0,.16,k)*s(1,.37,k),blue);count++;
 }
 function ray(p,a,r,h=0){return vec(p.x+sin(a)*r,p.y+h,p.z+cos(a)*r)}
 function shock(p,age,maxR,duration,stretch,seed){
   if(age<0||age>duration)return;
   let u=age/duration,fade=s(0,.09,u)*s(1,.36,u),r=maxR*(1-(1-u)**2.18);
   for(let side of [-1,1]){
     const a0=side===1?.4:3.53;
     const pts=curve(72,k=>ray(p,a0+3.1416*k,r,.017*stretch*sin(k*9+u*8)));
     filament(pts,.009*stretch,fade*.29,.06,-1,age);
     for(let j=0;j<12;j++){
       const b=seed+side*167+j*117,a=a0+j*.2618+.18*rn(b),len=.13+.23*rn(b+92);
       const edge=r*(.935+.1*rn(b+112));
       const arc=curve(32,k=>ray(p,a+k*len,edge*(1-.026*sin(k*4+age*.34)),stretch*.047*sin(5*k+b+u*8)));
       filament(arc,.0038*stretch,fade*(.31+.39*rn(b+7)),.93,j%4===1?-2:-1,b,1);
       flare(arc[6],.053,.013,fade*.41,j%4===1?16:6);
     }
   }
 }
 function quake(m){
   const {d,f,t}=m;
   d.waves.forEach((w,i)=>{
     const age=f-w.frame;
     if(age<=0||age>=w.life)return;
     const force=[.47,.76,1.12][i],r=age*w.speed/60;
     const fade=s(0,11,age)*s(w.life,.77*w.life,age)*force;
     const p=vec(...w.origin),yaw=w.yaw*PI/180,half=w.width*PI/360;
     const arc=TAU-2*half,start=yaw+half;
     shell(i,p,yaw,r,r,fade*.72,age*.035+i,half);
     const low=-Math.asin(Math.min(.9999,(p.y-.015)/r));
     const point=(angle,beta,depth=0)=>ray(p,angle,(r+depth)*cos(beta),(r+depth)*sin(beta));
     // Meridian streamers stay on the outside of the gap, even near the pole.
     for(let side of [-1,1]){
       for(let k=0;k<3+i;k++){
         const u=fract(age*.016+rn(67*k+side)),a=yaw+side*(half+.012+.026*k);
         const strand=curve(28,q=>{
           const b=mix(low,PI*.5,sat(u*1.28-.28*q));
           return point(a+side*.008*sin(q*12+f*.113),b,.014*sin(q*5));
         });
         if(u>.24)filament(strand,.0034+.0013*r,fade*.71,1,k===0?-2:-1,t);
       }
     }
     if(r<p.y)return;
     const leg=Math.sqrt(r*r-p.y*p.y);
     const plume=15+12*i;
     for(let j=0;j<plume;j++){
       const b=j*73+i*429,u=fract((age-p.y*60/w.speed)/29+rn(b+11));
       const a=start+.091+(arc-.182)*(j+rn(b)) / plume;
       const q=ray(p,a,Math.max(.035,leg-u*(.14+.41*rn(b+9))));
       q.y=.027+(.08+.29*rn(b+13))*u;
       mist(q,u,.19+.21*rn(b+21),.61*fade,b);
       const edge=ray(q,a,.07+.15*rn(b+6),.019+.14*u);
       flare(edge,.046,.0045,fade*(1-u),j%7===0?11:6,vec(sin(a),.5,cos(a)));
     }
     for(let j=0;j<8+i*6;j++){
       const a=start+arc*j/(8+i*6),b=arc/(8+i*6),life=fract(age*.044+rn(j*17+i));
       const stream=curve(30,u=>{
         let x=u*(.83+.17*rn(j+7));
         const q=ray(p,a+b*x,leg*(1-.048*life)+.018*sin(12*u+f*.19));
         q.y=.014+.041*(1+sin(8*u+age*.26+j));return q;
       });
       filament(stream,.004+.003*i,fade*.74*sin(life*PI),.83,-1,t,1);
     }
   });
 }
 function burst(m){
   const {d,f,t}=m,layout=TitanBurstPath.zone(d),air=d.variant==='Air';
   const p=vec(...layout.origin),u=vec(...layout.u),v=vec(...layout.v),n=vec(...layout.w);
   const hit=f-d.impact,age=f-d.detonate;
   const loc=(x,y,z)=>p.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(n,z);
   if(hit<0)return;
   const life=s(0,9,hit)*s(17,0,age);
   if(air){
     // The air wound opens along its original oblique cut. Nothing appears at the feet.
     if(age>48)return;
     for(let i=0;i<49;i++){
       const k=fract(rn(i+97)+t*(.55+.8*rn(i+139)));
       const q=loc((rn(i+219)-.5)*1.44,(k-.5)*.46,.081*sin(t*4+i));
       flare(q,.016+.027*rn(i),.003,life*.71*sin(PI*k),i%4===0?11:6,v);
     }
     if(age<0)return;
     const h=1-(1-sat(age/26))**2;
     for(let j=0;j<5;j++){
       const a=j*1.26+.43*t;
       const line=curve(62,w=>{
         const y=.067+.57*h*sin(w*PI),x=(w-.5)*(1.65+.46*h);
         return loc(x,y*sin(a+w*.56),y*cos(a+w*.56));
       });
       filament(line,.0043,life*.71,.28,j===0?2:-1,t,1);
     }
     for(let j=0;j<68;j++){
       const k=(age-rn(j+61)*8)/(25+17*rn(j+27)),side=j%2?1:-1;
       if(k<=0||k>=1)continue;
       const q=loc(1.44*(rn(j+36)-.5),side*.44*k,.89*(rn(17*j+4)-.5)*k);
       mist(q,k,.13+.16*rn(j+52),.44,j+17,.18);
     }
     return;
   }
   const core=p.clone().addScaledVector(Y,.06);
   if(hit<34)for(let i=0;i<52;i++){
     const k=(hit-4*rn(i+7))/(19+11*rn(i+37)),a=2.39996*i;
     mist(ray(core,a,.15+.63*k,.17*k),k,.22,.57,i);
   }
   if(age<0){
     const hot=s(-22,-1,age);
     for(let j=0;j<41;j++){
       const a=2.39996*j,k=fract(rn(j+147)+t*1.9);
       const point=ray(core,a,.15+.52*rn(j+26),.016+(.19+.19*hot)*k);
       flare(point,.019,.0022,life*(.26+.7*hot)*sin(k*PI),j%4===0?11:6,Y);
     }
     return;
   }
   const k=sat(age/31);
   shell(0,core,0,.11+1.05*(1-(1-k)**2),.06+1.22*(1-(1-k)**1.93),.89*s(29,6,age),age*.094);
   shock(core,age,1.74,31,.81,1);
   for(let j=0;j<109;j++){
     const a=2.39996*j,b=rn(j+22),k=(age-2.4-9*rn(43*j+24))/(31+28*rn(j+37));
     if(k<=0||k>=1)continue;
     const rise=j%3===0;
     const rad=(rise?.28+.32*b:.33+.95*b)*(1-(1-k)**3);
     const q=ray(core,a,rad,(rise?.48+.6*b:.18+.32*b)*k+.082*sin(PI*k));
     mist(q,k,.21+.33*rn(j+63),rise?.59:.76,j+14);
     if(j%2===0)flare(q,.082,.0041,(1-k)**2*.72,11,vec(sin(a),.57,cos(a)));
   }
 }
 function seal(m){
   const {f,d,t}=m;
   if(d.lock==null||f<192||f>309)return;
   const p=vec(0,.91,2.85),age=f-252,r=FinaleTiming.tuning.pincer.radius;
   const close=s(234,252,f),power=s(192,236,f)*s(3,-2,age);
   if(power>0)for(let i=0;i<18;i++){
      const a=i*2.39996+close*.72;
      const k=fract(rn(167*i)+t*2.8);
      // Both incoming currents narrow onto the rim, with no centre hit before F252.
      const points=curve(27,q=>{
        const b=a+(1-q)*.31;
        const v=(i%2===0?1:-1)*(.11+.96*(1-close))*(.74+.21*sin(i+k*PI));
        return ray(p,b,r*(.998+.03*sin(q*3+k*TAU)),v*(1-q*.63));
      });
      filament(points,.0038,power*(.32+.43*sin(k*PI)),.88,i%2===0?-2:-1,t,1);
   }
   if(age<0)return;
   const h=1-(1-sat(age/32))**2;
   shell(0,p,0,.17+1.41*h,.17+1.25*h,.88*s(36,11,age),age*.061,0,.27);
   shell(1,p,0,.11+1.17*h,.11+1.38*h,.66*s(27,9,age),-age*.078,0,.77);
   shock(p,age-4,2.69,35,1.17,29);
   for(let j=0;j<92;j++){
     const k=(age-4*rn(j+65))/(27+21*rn(j+141));
     if(k<=0||k>=1)continue;
     const a=2.39996*j,distance=(.59+rn(j*17+4)*1.66)*(1-(1-k)**3);
     const q=ray(p,a,distance,(rn(j+91)-.5)*k*.59);
     mist(q,k,.267+.12*rn(j),.38,j,j%2===0?.93:.12);
     flare(q,.11*(1-k),.005,1.08*(1-k)**1.4,j%2===0?16:6,vec(sin(a),0,cos(a)));
   }
 }
 window.prepareDetonation=()=>{if(!root){build();root.visible=false}};
 window.hideDetonationV2=()=>{if(root)root.visible=false};
 window.detonationV2=(m,kit)=>{
   if(!root)build();
   root.visible=true;count=0;fronts.forEach(o=>o.visible=false);
   if(m.num===3)quake(m);
   else if(m.num===6)burst(m);
   else if(m.num===9)seal(m);
   fog.visible=count>0;fog.geometry.instanceCount=count;
   for(const a of attrib)titanUpload(a,count);
 };
})();

// Secondary motion tied to authored blade, hand and projectile tracks.
// All particles are reconstructed on demand. No previous-frame simulation.
(()=>{
'use strict';
const ice=-2,violet=-1,gold=2,pair=[-1,1],fp=window.FinalePath;
const at=(rows,f)=>vec(...fp.point(rows,f));
const env=(x,a,b,c,d)=>s(a,b,x)*s(d,c,x);
function tangent(n){
 const u=vec().crossVectors(Math.abs(n.y)>.9?Z:Y,n).normalize();
 return [u,vec().crossVectors(n,u).normalize()];
}
const polar=(p,[a,b],r,h)=>p.clone().addScaledVector(a,r*cos(h)).addScaledVector(b,r*sin(h));
let facets;
function crystalBatch(){
 const geo=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(6400*3),3),rgba=new T.BufferAttribute(new Float32Array(6400*4),4);
 geo.setAttribute('position',xyz.setUsage(T.DynamicDrawUsage));geo.setAttribute('tint',rgba.setUsage(T.DynamicDrawUsage));
 const mat=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:'attribute vec4 tint;varying vec4 col;void main(){col=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec4 col;void main(){gl_FragColor=col;}'});
 mat.forceSinglePass=true;
 const obj=new T.Mesh(geo,mat);world.add(obj);obj.frustumCulled=false;obj.renderOrder=28;
 let n=0;
 return {
  reset(){n=0;obj.visible=false},
  tri(a,b,c,color,alpha){
    if(alpha<.003)return;
    for(const p of [a,b,c]){xyz.setXYZ(n,p.x,p.y,p.z);rgba.setXYZW(n++,color[0],color[1],color[2],alpha)}
  },
  draw(){if(n>xyz.count)throw Error('crystal overflow');obj.visible=n>0;if(n){geo.setDrawRange(0,n);titanUpload(xyz,n);titanUpload(rgba,n)}}
 };
}
function shard(p,axis,phase,size,en,hot=false){
 if(en<.02||size<=0)return;
 const uv=tangent(axis),u=polar(vec(),uv,1,phase),v=polar(vec(),uv,1,phase+PI*.5);
 const a=p.clone().addScaledVector(axis,size),b=p.clone().addScaledVector(axis,-size*.63);
 const c=p.clone().addScaledVector(u,.37*size),d=p.clone().addScaledVector(u,-.27*size).addScaledVector(v,.23*size);
 const e=p.clone().addScaledVector(v,-.24*size);
 const light=.25+.75*Math.abs(cos(phase+1.3));
 facets.tri(a,c,d,hot?[.65,.09,1.48]:[.018,.37,1.04],en*.91);
 facets.tri(a,c,e,hot?[1.76,.73,3.29]:[.7,2.34,3.1],en*light);
 facets.tri(a,e,d,hot?[.25,.01,.63]:[.012,.066,.23],.84*en);
 facets.tri(b,c,d,hot?[.55,.18,1.51]:[.023,.66,1.71],en*.87);
 facets.tri(b,e,d,[.76,1.52,2.51],.6*en*light);
 flare(c,.018,.009,.56*light*en,hot?6:16);
}
function rip(m){
 const {i,f,t}=m;
 if(i===7||f<54||f>92)return;
 // Both lips of the breach follow the negative tip's world-space sweep.
 const cut=u=>trackSword(i,54+10*u,-tip);
 const gv=vec(.72,.86,.07).normalize(),age=f-54;
 for(const side of pair){
   const inner=[],outer=[];
   for(let k=0;k<=27;k++){
     let u=Math.min(k/27,age/10),dt=age-u*10;
     const life=env(dt,0,4,10,24)*sin(PI*u);
     const p=cut(u).addScaledVector(Z,.018);
     let edge=p.clone().addScaledVector(gv,side*life*(.035+.048*rn(k*23+side)));
     inner.push(p);outer.push(edge);
     if(k){
       const col=side===1?[.002,.017,.081]:[.011,.102,.215];
       facets.tri(inner[k-1],outer[k-1],p,col,life*.83);
       facets.tri(outer[k-1],p,edge,col,life*.83);
     }
     if(k%3===1&&life>.05){
       const q=edge.clone().addScaledVector(gv,side*life*(.11+.17*rn(k*41))).addScaledVector(Y,.035*sin(k));
       const ps=path(k*13,14,.032,.013*t,v=>edge.clone().lerp(q,v));
       filament(ps,.0024,life*.91,1,ice,t);
       const branch=ps[6].clone().addScaledVector(X,side*.065*life);
       filament([ps[4],branch],.0014,life*.68,1,ice);
     }
     if(u>=age/10)break;
   }
   filament(outer,.0032,env(age,0,5,16,30)*.86,.23,ice,t,1);
 }
 for(let j=0;j<65;j++){
   const u=rn(j+351),dt=f-(54+10*u);
   const k=dt/(14+13*rn(j*11));
   if(k<0||k>1)continue;
   const dir=gv.clone().multiplyScalar(j%2?1:-1).add(vec(.71*rn(j)-.35,.71*rn(j+98)-.35,rn(j*3)-.21)).normalize();
   const p=cut(u).addScaledVector(dir,(.13+.56*rn(j+47))*k*(2-k));p.y-=.22*k*k;
   shard(p,dir,j*.7+k*(5+12*rn(j+516)),.009+.047*rn(j+117),env(k,0,.08,.49,1));
 }
}
function disc(m){
 const {d,f,t}=m;
 // Water rings stay on their own portal even when the sword is wholly occluded.
 for(const plane of [d.entry,d.exit]){
   if(!plane||f<plane.cross-6||f>=plane.end)continue;
   const axis=vec(...plane.normal).normalize(),uv=tangent(axis),p=vec(...plane.center).addScaledVector(axis,.017);
   for(let j=0;j<3;j++){
     const u=(f-plane.cross+6-3.1*j)/14;
     if(u<0||u>1)continue;
     const k=sin(PI*u)*s(plane.end,plane.close,f),r=(.03+.93*u)*plane.radius;
     const line=curve(71,a=>polar(p,uv,r+.011*sin(8*TAU*a+t*24),TAU*a));
     filament(line,.0039,k*.72,0,ice,t);
   }
 }
 if(f<64||f>=197||d.hidden&&f>=d.hidden[0]&&f<d.hidden[1]+1)return;
 const post=d.hidden&&f>d.hidden[1],gate=d.entry&&(post?d.exit:d.entry),origin=gate&&vec(...gate.center),dir=gate&&vec(...gate.normal);
 const mode=post?ice:gold,hub=at(d.center,f),u=at(d.tipR,f).sub(hub);
 // Use adjacent, translated-out samples to find the true spin plane.
 const near=f+(post&&f<=d.hidden[1]+2?1:-1);
 const v=at(d.tipR,near).sub(at(d.center,near)),normal=u.clone().cross(v);
 if(normal.lengthSq()<1e-7||u.length()<.22)return;
 const rad=Math.min(.726,u.length()*1.04);u.normalize();normal.normalize();
 const uv=[u,vec().crossVectors(normal,u).normalize()];
 const gain=env(f,64,75,179,196),distance=p=>gate?p.clone().sub(origin).dot(dir)-.008:10;
 function arc(r,a,span,en,width){
   const count=Math.ceil(Math.abs(span)*10)+3;
   let points=[],last,prev;
   for(let k=0;k<=count;k++){
     const p=polar(hub,uv,r,a+span*k/count),q=distance(p);
     if(k&&((q<0)!==(prev<0))){
       points.push(last.clone().lerp(p,prev/(prev-q)));
       if(q<0){filament(points,width,gain*en,0,mode,t);points=[]}
     }
     if(q>=0)points.push(p);
     prev=q;last=p;
   }
   filament(points,width,gain*en,0,mode,t);
 }
 arc(rad,0,TAU,.45,.0046);arc(rad*.944,0,TAU,.27,.0021);
 for(let j=0;j<2;j++){
   for(let k=0;k<9;k++)arc(rad*(.99-.061*k),PI*j+.04,2.77-.18*k,.084-.005*k,.019);
   for(let k=0;k<9;k++)arc(rad*(.61+.4*rn(k*31+45)),PI*j+.08+.81*rn(k+12),.41+1.58*rn(k+39),.37,.0016);
   const tip=polar(hub,uv,rad,PI*j);
   if(distance(tip)>.01)flare(tip,.19,.032,.41*gain,post?16:11,uv[1]);
 }
}
function pull(m){
 const {d,t,f}=m;
 if(d.release&&f>=130&&f<d.release){
   const origin=m.palm,target=vec(...TitanSnarePath.get(d,f,m.airborne));
   const axis=target.clone().sub(origin).normalize(),uv=tangent(axis),level=env(f,130,134,d.release-5,d.release);
   for(let j=0;j<3;j++){
     const o=TAU*j/3-t*22;
     const pos=u=>polar(origin.clone().lerp(target,u),uv,.034+.092*u+.157*u*u,o-u*6.3);
     for(let k=0;k<3;k++){
       const a=fract(k/3+t*1.28),p=pos(1-a);
       const trace=curve(23,v=>pos(Math.min(1,1-a+v*.23)));
       filament(trace,.0043,.69*level*sin(a*PI),1,ice,t);flare(p,.025,.011,.61*level,16,trace[2].clone().sub(p));
     }
     const claw=curve(22,u=>polar(target.clone().addScaledVector(Y,.153*cos(PI*u)),uv,.15+.052*sin(PI*u),o*.61-u*1.72+j*.86));
     filament(claw,.0025,.61*level,.77,ice,t);
   }
 }
 const h=TitanSnarePath.hits(d,m.airborne)[2];
 if(!h||f<h||f>=h+22)return;
 const p=vec(...TitanSnarePath.get(d,h,m.airborne));
 const q=(f-h)/22,k=(1-q)**2;
 for(let j=0;j<15;j++){
   const a=TAU*j/15;
   const dir=vec(cos(a),sin(a),.6*rn(13*j)-.3).normalize();
   const reach=(1-k)*(.31+.37*rn(j*28));
   const start=p.clone().addScaledVector(dir,reach*.55);
   const end=p.clone().addScaledVector(dir,reach);
   filament([end,start],.0039,k*.79,.98,gold);
 }
 flare(p,.88,.042,k*.98,10,vec(.47,.87,.11));flare(p,.22,.19,k*.68,11);
}
function beam(m){
 const {d,f,t,route}=m,q=fp.ray(window.FinaleTiming,d,route);
 if(!q||f<q.launch||f>=(q.wall||q.arrive+(route==='hit'?0:14)))return;
 const axis=vec(...q.b).sub(vec(...q.a)).normalize(),uv=tangent(axis);
 const dt=f-q.launch,len=Math.min(dt,m.num===7?12:11);
 for(let j=0;j<3;j++){
   const phase=j*TAU/3-t*31.2;
   for(let b=0;b<2;b++){
     const pos=u=>polar(vec(...fp.along(q,f-u*len)),uv,q.r*(1.7+.48*b-.92*u)*(.35+.65*s(0,3,dt)),phase+u*len*1.18+b*.23);
     const path=curve(63,pos);
     filament(path,b?.00163:.0047,b?.4:.6,.9,j===1?ice:violet,t*3);
     for(let k=0;k<7;k++)flare(path[1+8*k],.027,.003,.55*(1-k/7),j===1?16:6,path[1+8*k].clone().sub(path[3+8*k]));
   }
 }
}
function guard(m){
 const {d,f,t}=m;
 if(m.route==='hold')return;
 fp.bolts(d).forEach((k,j)=>{
   const age=f-k;
   if(age<0||age>24)return;
   const pt=at(d.center,k).lerp(at(j%2?d.tipL:d.tipR,k),.56);
   const a=age/24;
   for(let l=0;l<74;l++){
     const az=(j%2?1:-1)*1.1+TAU*rn(l+115),speed=.26+.68*rn(l*11+98);
     const dt=a*(.96+rn(l*41));if(dt>1)continue;
     const dir=vec(cos(az),sin(az),(.63+rn(l*49))*.73).normalize();
     const p=pt.clone().addScaledVector(dir,speed*dt*(1.63-.66*dt));
     p.y-=.42*dt*dt;dir.y-=1.1*dt;
     if(p.y>.009)flare(p,.012+.041*(1-dt)*rn(l*78),.0016,1.74*(1-dt)**1.7,11,dir);
   }
   if(k===d.break||d.break&&f>=d.break)return;
   const p=m.back,mid=m.p.clone().lerp(p,.35).addScaledVector(Z,.12),end=at(d.center,f);
   const transfer=u=>u<.34?pt.clone().lerp(end,u/.34):curvePoint((u-.34)/.66);
   function curvePoint(u){return end.clone().lerp(mid,u).lerp(mid.clone().lerp(p,u),u)}
   const begin=s(3,16,age),finish=s(0,12,age);
   if(finish<=begin)return;
   for(let b=0;b<3;b++){
     const line=curve(44,u=>{const q=mix(finish,begin,u),phase=t*23+b*TAU/3+q*10;return transfer(q).addScaledVector(vec(0,cos(phase),sin(phase)),.034*sin(q*PI))});
     const gain=env(age,0,3,11,16);
     filament(line,b?.0018:.0036,gain*.81,.8,b?violet:gold,t);
     flare(line[0],.087,.044,gain*.78,b?6:11);
   }
 });
 beam(m);
}
function relay(m){
 const {d,f,t}=m,timing=window.FinaleTiming,a=timing.tuning.relay;
 const pos=fp.ball(timing,d,f);
 if(pos){
   const p=vec(...pos),phase=(f-144)%60;
   const tier=d.hits.reduce((v,x)=>v+s(x-1,x+5,f),0);
   const level=env(phase,-1,3,44,48);
   // Only the shell grows. The original vulnerable centre and shot times stay fixed.
   const r=a.radius*(1.04+.356*tier+.047*tier*sin(t*41));
   for(let j=0;j<5;j++){
     const theta=t*8+j*TAU/5,side=j%2?-1:1;
     const points=curve(47,u=>{
       const h=(u-.5)*PI,angle=theta+side*(h*1.78+t*12);
       return polar(p.clone().addScaledVector(X,sin(h)*r),[Y,Z],r*cos(h),angle);
     });
     filament(points,.00283+.00048*tier,level*(.53+.11*tier),.21,j%2?ice:violet,t,1);
     if(tier>1.05){
       const v=points[15],u=points[33];
       const line=path(j+71,25,.084,t*12,k=>v.clone().lerp(u,k).addScaledVector(v.clone().sub(p),sin(k*PI)*.72));
       filament(line,.00172,.54*level*s(1,2.88,tier),.21,violet,t);
     }
   }
   for(let k=0;k<68;k++){
     const life=fract(t*(.84+rn(31*k))+rn(k+87)),alpha=rn(k*68)*TAU+life*3.9;
     const w=polar(p,[Y,Z],r*(.91+.34*sin(life*PI)),alpha);
     w.x-=r*(.16+life*1.47);
     flare(w,.013,.0029,level*(.36+.21*tier)*sin(life*PI),k%4===0?16:6,X);
   }
 }
 if(d.break){
   const dt=f-d.break;
   if(dt<0||dt>=27)return;
   const p=vec(...fp.ball(timing,{...d,break:null},d.break));
   for(let k=0;k<57;k++){
     const age=dt/(14+13*rn(k*35));if(age>=1)continue;
     const q=p.clone().lerp(m.back,s(0,1,age)),ang=TAU*rn(k*134)+age*4;
     const h=polar(q,[X,Y],sin(PI*age)*(.16+.4*rn(k*45)),ang);
     shard(h,vec(cos(ang),sin(ang),.32).normalize(),ang+age*7,.019+.035*rn(k*61),sin(PI*age),!!(k%3));
   }
 }else beam(m);
}
const passes={2:rip,4:disc,5:pull,7:guard,8:relay};
window.hideCascadeV2=()=>facets?.reset();
window.cascadeV2=function(m,kit){
 if(!passes[m.num])return;
 if(!facets)facets=crystalBatch();
 facets.reset();passes[m.num](m,kit);facets.draw();
};
})();

'use strict';
// Physical lengths use the source rig's world units. All destruction is an analytic
// function of the current clip tick. Scrubbing to before the cut restores the facade.
(()=>{
 let city;
 const op=(f,a,b,c,d)=>s(a,b,f)*s(d,c,f);
 const pos=(a,i)=>vec(...a[Math.min(a.length-1,Math.max(0,Math.floor(i)))]);
 function surfaceGroup(group,geo,mat,capacity){
   const mesh=new T.InstancedMesh(geo,mat,capacity);
   mesh.frustumCulled=false;group.add(mesh);
   const origin=vec(),scale=vec(),q=new T.Quaternion(),m=new T.Matrix4(),rot=new T.Euler(),color=new T.Color();
   let count=0;
   return {
    start(){count=0},
    push(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,brightness=1){
      q.setFromEuler(rot.set(rx,ry,rz));
      mesh.setMatrixAt(count,m.compose(origin.set(x,y,z),q,scale.set(w,h,d)));
      mesh.setColorAt(count++,color.setHex(c).multiplyScalar(brightness));
    },
    flush(){mesh.count=count;titanUpload(mesh.instanceMatrix,count);if(count)titanUpload(mesh.instanceColor,count)}
   };
 }
 function smokePlane(parent){
   const geo=new T.InstancedBufferGeometry(),flat=new T.PlaneGeometry(2,2);
   geo.setAttribute('position',flat.attributes.position);geo.index=flat.index;
   const list=[];
   for(let j=0;j<180;j++)list.push(rn(j+471),rn(j+391),rn(j+119),rn(j+78));
   geo.setAttribute('choice',new T.InstancedBufferAttribute(new Float32Array(list),4));geo.instanceCount=180;
   const tick={value:0};
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{tick},
   vertexShader:`
     attribute vec4 choice;uniform float tick;varying vec2 uv0;varying vec3 seed;
     void main(){
       float z=.12+choice.x*9.2;
       float t=clamp((tick-462.-z*2.05-choice.y*12.)*.01667,0.,3.);
       float a=smoothstep(0.,.11,t)*(1.-smoothstep(.52,2.38,t));
       vec3 p=vec3(-3.58+t*(.13+.88*choice.w),.21+choice.z*1.9+t*.58,z+(choice.y-.5)*1.55*t);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       mv.xy+=position.xy*(.17+.69*choice.y)*(.29+1.21*t)*a;
       gl_Position=projectionMatrix*mv;
       uv0=position.xy;seed=vec3(choice.z*73.,t,a);
     }`,
   fragmentShader:`
    varying vec2 uv0;varying vec3 seed;
    float hash(vec2 v){return fract(sin(dot(v,vec2(34.31,75.99)))*8404.2);}
    float noise(vec2 p){
     vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
     return mix(mix(hash(i),hash(i+vec2(1,0)),q.x),mix(hash(i+vec2(0,1)),hash(i+1.),q.x),q.y);
    }
    void main(){
     vec2 uv=uv0*2.9+seed.x+vec2(0.,-.75*seed.y);
     float cloud=.62*noise(uv)+.28*noise(uv*2.1)+.1*noise(uv*5.);
     float a=(1.-smoothstep(.07,1.,dot(uv0,uv0)))*cloud*seed.z;
     vec3 rgb=mix(vec3(.029,.037,.059),vec3(.16,.12,.22),cloud);
     rgb+=vec3(.33,.058,.43)*exp(-seed.y*4.);
     gl_FragColor=vec4(rgb,a*.49);
    }`});
   const o=new T.Mesh(geo,mat);o.renderOrder=5;o.frustumCulled=false;parent.add(o);
   return f=>{o.visible=f>462&&f<639;tick.value=f};
 }
 // A travelling bevel with a curved interior shear. All translucent sheets
 // originate from the same gate and stop at the moving sword face.
 function edgeShear(parent){
   const R=window.FinaleTiming.tuning.verdict;
   const geometry=new T.PlaneGeometry(1,1,24,54),tick={value:0};
   const mat=new T.ShaderMaterial({
     transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
     uniforms:{tick,src:{value:vec(R.centreX,R.gateZ,R.depth)}},
     vertexShader:`
      varying vec2 st;
      uniform vec3 src;
      uniform float tick;
      void main(){
       st=uv;
       float h=uv.y*4.16+.03;
       float z=mix(src.y,src.z,min(1.,tick/17.));
       float lag=h>2.28?(h-2.28)*.31:(2.28-h)*.55;
       float forward=max(src.y,z-lag);
       float w=sin(3.14159*uv.x);
       float x=src.x+.044*sin(uv.x*18.+tick*.36+h*1.84)*w;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(x,h,mix(src.y,forward,uv.x),1.);
      }`,
     fragmentShader:`
      varying vec2 st;
      uniform float tick;
      float glow(float a){return exp(-a*a);}
      void main(){
       float u=1.-st.x,h=st.y;
       float v=h+.021*sin(h*11.+u*9.+tick*.25)+.03*sin(h*3.6+u*14.-tick*.45);
       float fibres=pow(.5+.5*sin(146.*v+sin(h*37.-u*5.)*4.+u*4.),7.);
       float falloff=(1.-smoothstep(19.,33.,tick))*smoothstep(0.,2.,tick);
       float seam=.11+.13*pow(abs(v-.48),.53)+.026*sin(h*9.-tick*.46);
       float fade=smoothstep(.0,.17,st.x)*(.35+.65*smoothstep(.07,.43,st.x));
       vec3 col=vec3(.22,.005,.49)*(.12+fibres*.77)*exp(-5.*u);
       col+=vec3(.05,.48,1.6)*glow((u-seam)*63.)*(.56+.44*fibres);
       col+=vec3(.024,.095,.73)*glow((u-seam)*21.)*.66;
       col+=vec3(1.54,.43,2.21)*glow(u*14.)*(.83+.17*fibres);
       col+=vec3(.65,1.7,2.5)*glow((u-.026)*147.);
       gl_FragColor=vec4(col*falloff*fade,1.);
      }`
   });
   mat.forceSinglePass=true;
   const o=new T.Mesh(geometry,mat);o.frustumCulled=false;o.renderOrder=12;parent.add(o);
   return f=>{tick.value=f-460;o.visible=f>460&&f<493};
 }
 window.cityV2=function(){
  if(city)return city;
  city=add(new T.Group());city.name='Verdict • boulevard';city.visible=false;
  const facadeTime={value:0};
  const facades=new T.ShaderMaterial({uniforms:{tick:facadeTime},
    vertexShader:`varying vec3 wp;varying vec3 n;
      void main(){
       vec4 q=modelMatrix*instanceMatrix*vec4(position,1.);
       wp=q.xyz;n=normal;gl_Position=projectionMatrix*viewMatrix*q;
      }`,
    fragmentShader:`
     uniform float tick;varying vec3 wp,n;
     float hash(vec2 p){return fract(sin(dot(p,vec2(12.89,67.9)))*32721.9);}
     float sq(float x){return x*x;}
     void main(){
       float sid=abs(n.x),h=mix(wp.x,wp.z,sid);
       float band=floor((h+12.)/2.9),id=hash(vec2(band,13.));
       vec2 v=vec2(h*(3.9+id),wp.y*(2.03+.53*id)),cell=floor(v),pane=fract(v);
       float chance=hash(cell),floorN=hash(vec2(cell.y,band));
       float light=step(.72+.15*id,chance*.63+floorN*.46);
       float shade=step(.083,pane.x)*step(pane.x,.94)*step(.18,pane.y)*step(pane.y,.91)*(1.-.72*step(.77,pane.y));
       vec3 hue=mix(vec3(.127,.368,.55),vec3(.9,.49,.16),step(.70,hash(cell+36.)));
       vec3 rgb=vec3(.009,.017,.036)+vec3(.021,.028,.043)*(.19+.34*id+shade*(.4+.32*chance));
       float time=tick-463.-wp.z*2.04;
       float affected=step(wp.x,-3.)*step(-.7,wp.z)*step(wp.z,10.)*(1.-smoothstep(0.,5.,wp.y));
       float dim=1.-.73*smoothstep(80.,361.,tick)*(1.-smoothstep(495.,630.,tick));
       float breakage=smoothstep(0.,3.,time)*affected*step(.21,chance);
       rgb+=hue*light*shade*dim*mix(.16,.71,chance)*(1.-breakage);
       rgb+=vec3(.015,.046,.073)*step(.93,pane.x);
       rgb+=vec3(.18,.037,.33)*exp(-sq(time*.15))*affected*(.07+shade*.8);
       rgb+=vec3(.023,.035,.066)*exp(-sq((wp.y-5.)*.14))*.39;
       gl_FragColor=vec4(rgb*(1.-abs(n.y)*.85),1.);
     }`});
  const unit=new T.BoxGeometry();
  const staticPanels=surfaceGroup(city,unit,facades,125);
  const detail=surfaceGroup(city,unit,new T.MeshBasicMaterial(),1200);
  const box=(...args)=>detail.push(...args);
  for(let i=0;i<14;i++){
   const z=-12+i*2.9,ht=3.73+rn(i+316)*5.4;
   const shell=-5.39-.25*rn(i+93);
   staticPanels.push(shell,ht*.5,z,2.74,ht,2.79,0xffffff);
   const x=shell+1.37;
   box(x,.82,z,.28,1.64,2.82,0x11192a);
   box(x+.11,1.716,z,.41,.093,2.85,0x313f57);
   box(x+.21,1.65,z,.058,.024,2.76,0x9d7d54);
   for(const j of [-1,1]){
     box(x+.055,ht*.5,z+j*1.36,.16,ht+.13,.067,0x29394f);
     box(x+.098,ht+.017,z,.16,.057,2.82,0x2b5062);
   }
   for(let k=0;k<7;k++){
     const dz=z-1.21+.401*k;
     box(x+.16,.816,dz,.045,1.54,.376,0x0b111e);
     box(x+.2,.795,dz-.194,.055,1.52,.026,0x495771);
   }
  }
  for(let i=0;i<32;i++){
   const h=4.5+rn(i+1025)*10.65;
   staticPanels.push(-8.3-rn(i+282)*3,h*.5,-15+1.55*i,1.65,h,1.48,0xffffff);
   if(i<19)staticPanels.push(-12+i*1.52,h*.38,16+rn(i+69)*2,1.48,h*.76,1.66,0xffffff);
  }
  for(let sign of [-1,1]){
   box(3.61*sign,.024,4,.87,.045,21,0x2b3446);
   box(3.177*sign,.047,4,.024,.054,21,0x65748c);
   box(2.9*sign,.003,4,.021,.004,21,0xb5c3d6);
   box(.042*sign,.0026,4,.019,.0038,21,0xba8037);
   for(let i=0;i<24;i++){
    box(sign*1.48,.004,-6+.91*i,.024,.004,.452,0x637695);
    box(sign*3.61,.047,-6+.91*i,.86,.004,.007,0x19202d);
   }
   for(let i=0;i<10;i++)box(sign*(.19+i*.274),.003,9.17,.128,.004,.93,0x8d9ba5);
  }
  staticPanels.flush();detail.flush();
  const wall=surfaceGroup(city,unit,new T.MeshBasicMaterial(),600);
  const chips=surfaceGroup(city,new T.TetrahedronGeometry(1),new T.MeshBasicMaterial({side:T.DoubleSide}),1400);
  const dust=smokePlane(city),shear=edgeShear(city);
  city.userData.play=(f,d,on)=>{
    facadeTime.value=f;dust(f);shear(f);wall.start();chips.start();
    for(let i=0;i<14;i++){
      const z=-12+i*2.9,x=-3.79-.25*rn(i+93);
      for(let j=0;j<7;j++)for(let k=0;k<2;k++){
        const seed=i*14+j*2+k;
        const z0=z-1.21+j*.401;
        const dt=z0<-.73||z0>10.4?-1:(f-464-2.02*z0-4*rn(seed))*.01667;
        if(dt<0){
          wall.push(x,.449+.733*k,z0,.052,.71,.357,k&&rn(seed+91)>.9?0xa68058:rn(seed+11)>.69?0x395677:0x253956);
        }else{
          // Inertial facade panels fly off their brackets then come to rest on the kerb.
          let a=rn(39+seed*31),b=rn(199+seed),spin=rn(seed+48);
          const flight=Math.min(dt,.5+.25*b),u=Math.min(1,dt/(.5+.25*b));
          const y=.076+(.37+.73*k)*(1-u)+(.42+.57*a)*4*u*(1-u);
          wall.push(x+.2+flight*(.64+1.26*b),y,z0+(a-.5)*flight*1.9,.044,.32,.23,0x45546b,spin*4*(1-u),u*spin*7,u*PI*.5);
          if(dt<.4){
            flare(vec(x+.06,y,z0),.27,.16,.53*s(.4,0,dt),j%2?10:5);
          }
        }
      }
    }
    for(let i=0;i<9;i++){
      const z=-3.1+i*1.93,dt=z>.1&&z<10.1?f-465-2.13*z:-1;
      const bend=(i%2?1:-1)*s(0,26,dt)*1.49;
      let y=.057+.635*cos(bend),xx=-3.302-.635*sin(bend);
      wall.push(xx,y,z,.038,1.27,.042,0x506477,0,0,bend);
      wall.push(-3.302-1.26*sin(bend),.063+1.26*cos(bend),z,.14,.055,.095,dt<0?0xffcf87:0x625747,0,0,bend,dt<0?1.56:1);
    }
    if(on){
      const R=window.FinaleTiming.tuning.verdict;
      vortex({f,t:f/60},chips,vec(R.centreX,R.gateY,R.gateZ),R.halfWidth*s(55,129,f),.48*(1-s(296,370,f)));
      debris(f,d,chips);
      glass(f,chips);
    }
    wall.flush();chips.flush();
  };
  return city;
 };
 function glass(f,o){
  if(f<468||f>571)return;
  const R=window.FinaleTiming.tuning.verdict;
  for(let i=0;i<395;i++){
    const a=rn(i+491)*TAU,vel=rn(i+572),v=rn(i+263);
    const dt=(f-469-14*v)*.01667;if(dt<0)continue;
    const r=R.halfWidth*(.94+.101*rn(i+102))+(.65+1.34*vel)*dt;
    const phase=a+dt*(.32+.61*v);
    const x=R.centreX+cos(phase)*r,y=R.gateY+sin(phase)*r+dt*(.41+v)-2.25*dt*dt;
    const z=R.gateZ+dt*(rn(i+375)-.44)*3.62;
    if(y<.016)continue;
    let q=s(1.26,.31,dt)*(.024+.101*rn(i+189));
    if(q<.001)continue;
    const spin=i*1.73+toss(i)*dt;
    o.push(x,y,z,q*.31,q,q*.085,i%7===0?0xbdf8ff:0x48abff,spin,spin*2,a+dt*3,1.69+sin(spin*2));
    if(i%3===0)flare(vec(x,y,z),q*2.1,q,.51*s(1,.2,dt),16);
  }
 }
 const toss=i=>rn(i+258)*14-7;
 function debris(f,d,o){
   for(let i=0;i<715;i++){
     const v=rn(175+i),z=.24+rn(i+891)*9.4,dt=(f-463-z*2.06-9*v)*.01667;
     if(dt<0||dt>1.86)continue;
     const a=rn(i+391),b=rn(i+71),radius=(.012+.086*rn(i+633))*s(1.86,.76,dt);
     const y=.25+1.77*rn(i+262)+dt*(.52+v*3.28)-4.2*dt*dt;
     if(y<0)continue;
     const p=vec(-3.86+dt*(1.12+2.5*b),y,z+(a-.32)*dt*2.38);
     const isWarm=i%9===0;
     o.push(p.x,p.y,p.z,radius*.63,radius,radius*.46,isWarm?0xffb261:i%3===0?0xb196d6:0x627288,a+dt*toss(i),dt*12,b*9,isWarm?1.86:.91);
     if(isWarm)flare(p,.21,.047,1.07*s(.91,.19,dt),10,vec(1.37,2.2-8.4*dt,a-.32));
   }
 }
 function vortex(m,o,c,r,a){
   const {f,t}=m;
   const amp=op(f,53,113,444,462);
   if(!amp)return;
   for(let i=0;i<196;i++){
     const u=fract(rn(531+i)+t*(.28+.32*rn(421+i)));
     const n=rn(i+735),angle=i*2.39996+u*.74;
     const reach=r*(1.01+.65*(1-u)*n);
     const x=c.x+cos(a)*reach*cos(angle),z=c.z-sin(a)*reach*cos(angle);
     const y=Math.max(.012,c.y+reach*sin(angle));
     const p=vec(x,mix(.014,y,s(0,.86,u)),z+(.05+(1-u)**2*2.18)*(.61+.91*n));
     const b=amp*sin(u*PI);
     const q=b*(.007+.032*rn(i+85));
     if(i%3===0)o.push(p.x,p.y,p.z,q,q*1.32,q*.85,0x7186a3,t*5+i,u*7,n*4,.89);
     else flare(p,q*1.8,q*.36,b*.68,i%6===1?11:16,vec(-sin(angle),y,-2*(1-u)));
   }
 }
 function bolts(m,d,c,r,a){
   const {f,t}=m;
   const boost=op(f,120,145,183,201);
   if(boost>.002){
    const p=m.gem,hub=m.p.clone().lerp(m.at(.25),.62);
    for(let j=0;j<4;j++){
      const point=j===3?m.blue:p;
      const ps=path(j*59,31,.013,t*19,w=>point.clone().lerp(hub,w).addScaledVector(Y,.035*(j-1)*sin(w*PI)));
      filament(ps,j===3?.0014:.0021,boost*.83,.21,j===3?-2:-1,t);
    }
    starburst(hub,(f-156)/28,.83,t,.19,5,36);
    flare(hub,.25,.009,boost*.97,5);
   }
   const energy=op(f,292,375,452,461);
   if(!energy)return;
   for(let side=0;side<2;side++){
    const base=m.at(side?-.705:.705);
    for(let j=0;j<3;j++){
      const k=j+side*3,cycle=t*3.15+rn(k+366),seed=Math.floor(cycle)+k*49,u=fract(cycle);
      const theta=(side?1.79:-1.03)+(rn(seed)-.5)*2.02;
      const hit=vec(c.x+cos(a)*cos(theta)*r,c.y+sin(theta)*r,c.z-sin(a)*cos(theta)*r);
      const en=energy*(.18+sin(PI*u)*.84);
      const wire=path(seed,69,.087,t*17,w=>base.clone().lerp(hit,w).addScaledVector(X,(side?-1:1)*.15*sin(PI*w)));
      filament(wire,.0045,en*.8,.14,-1,t);
      const pop=wire[Math.floor(u*67)];
      flare(pop,.13,.076,en*.66,5);
      flare(hit,.26,.24,en*.68,15);
      const branch=wire[29].clone().add(vec(.29*(rn(31+seed)-.5),.21*cos(seed),.19));
      filament(path(seed,24,.046,t*19,w=>wire[29].clone().lerp(branch,w)),.0027,.55*en,.93,-1);
    }
   }
 }
 function shock(m,C){
   const {f,t}=m;
   for(let j=0;j<23;j++){
     const z=.82+.376*j,dt=f-460-(z-.82)*2.06;
     if(dt<0||dt>104)continue;
     const reach=s(0,15,dt)*3.86,alpha=s(17,5,dt),p=vec(-3.62,.19+1.06*rn(j+713),z+.18*(rn(j+75)-.5));
     if(alpha>0)for(const sign of [-1,1]){
       const c=vec(C.x+sign*reach,.057,z);
       flare(c,.44,.13,alpha*.64,6,Z);
       if(j%3===1)starburst(c,dt/17,.89,t,.54,5,21);
     }
     if(dt>4&&j%2===1){
       starburst(p,(dt-4)/39,1.13,t,.94,10,35);
       const warm=s(89,7,dt);
       for(let k=0;k<3;k++){
         const end=vec(-3.7,.13+rn(j+k*52)*1.5,z+rn(j+k)*.52-.26);
         filament(path(j*31+k,38,.066,0,u=>p.clone().lerp(end,u)),.0058,warm*.58,.63,2,t);
       }
       flare(p,.44,.55,.38*warm,10);
     }
   }
 }
 window.ultimateV2=function(m,kit){
    const o=city||window.cityV2(),d=m.d,on=d.lock!=null;
    road.visible=false;o.visible=true;
    const f=m.f,R=window.FinaleTiming.tuning.verdict,c=vec(R.centreX,R.gateY,R.gateZ),a=.48*(1-s(296,370,f));
    o.userData.play(f,d,on);
    if(!on)return;
    bolts(m,d,c,R.halfWidth,a);
    shock(m,c);
 };
 window.hideUltimateV2=function(){if(city)city.visible=false};
})();

'use strict';
window.version2=true;
let fallout,atten;
function beginRevision(enabled){
  if(!fallout){
    fallout=makeAftermath();
    atten=world.children.filter(x=>x.isDirectionalLight||x.isHemisphereLight).map(x=>[x,x.intensity]);
  }
  for(let [obj,i] of atten)obj.intensity=i;
  window.hideUltimateV2();window.hideCascadeV2();window.hideDetonationV2();
  fallout.hide();
  U.gradeV.value=1;U.craterV.value.set(0,0,0,0);
  U.impulseV.value.set(0,0);
  finish.uniforms.portalsV.value.forEach(v=>v.w=0);
  flow.etchV.value=enabled&&window.version2?1:0;
}
function jolt(age,strength,life=14){
 if(age<0||age>life)return;
 let damping=strength*(1-age/life)**2;
 U.impulseV.value.x+=.0032*damping*sin(age*2.14+1.1);
 U.impulseV.value.y+=.0064*damping*sin(age*1.45-1.93);
}
function refractGates(){
  for(let i=0;i<rims.length;i++){
   const {group,lens}=rims[i];if(!group.visible)continue;
   group.updateMatrix();
   const uv=(x,y)=>vec(1.62*x,1.62*y,0).applyMatrix4(group.matrix).project(cam).multiplyScalar(.5).addScalar(.5);
   const p=uv(0,0),a=uv(1,0).sub(uv(-1,0)).multiplyScalar(.5),b=uv(0,1).sub(uv(0,-1)).multiplyScalar(.5);
   if(p.z>1||p.z<0||abs(a.x*b.y-b.x*a.y)<.0005||a.length()>1.32||b.length()>1.32)continue;
   finish.uniforms.portalsV.value[i].set(p.x,p.y,0,.68*lens.amount.value+.23*lens.hit.value);
   finish.uniforms.ringV.value[i].set(a.x,a.y,b.x,b.y);
  }
}
function slashWind(m,amount,palette){
 if(amount<.025)return;
 const {q,p,at,t}=m;
 const axis=X.clone().applyQuaternion(q);
 for(let h of [-1,1]){
   for(let k=0;k<4;k++){
     const seed=12*k+h*16;
     let a=fract(t*(1.88+.95*rn(seed))+k*.25),z=rn(seed)*TAU;
     const pts=curve(31,u=>{
       let d=(.18+.53*u)*h,ang=6.1*u+z+t*5.3*h,r=.036+.053*sin(PI*u)+.025*a;
       return at(d,cos(ang)*r,sin(ang)*r);
     });
     filament(pts,.0015,amount*sin(a*PI)*.51,.48,palette,t,1);
   }
   for(let k=0;k<17;k++){
     let h0=31*k+h*8,tt=t*(1.93+rn(h0))+.031*k,alpha=fract(tt);
     const d=h*(.215+.5*rn(h0+22)),z=rn(h0+11)*TAU,rr=.045+(.03+rn(h0+47)*.11)*alpha;
     const v=at(d,cos(z)*rr,sin(z)*rr);
     flare(v,.009+.019*rn(h0),.0011,sin(alpha*PI)*amount*.79,k%5===0?11:palette===-2?16:6,axis);
   }
 }
}
function siegeV2(m){
 const {i,f,t,hips}=m,wall=i===0,fly=i>2,hit=[222,213,213,201,201][i];
 const ready=s(22,70,f)*s(178,159,f),dash=s(162,174,f)*s(hit+4,hit-1,f);
 const base=vec(0,0,0),k=f-hit;
 fallout.floaters(base,ready,t,.94,0,65);
 fallout.shock(base,f-168,1.27,5.5,.045,92,100);
 if(f>=167){
   const len=fly?1.1:Math.min(5.98,Math.max(0,hips.z+.15));
   const d=window.SiegeTiming.branches[['Wall','GroundHit','GroundMiss','AirHit','AirMiss'][i]];
   let l=fly?1.16:Math.min(6.12,d.hip[hit][2]+.2);
   if(!fly)for(let h of [-1,1])fallout.stamp(vec(h*.237,0,l*.5),.295,l*.5+.1,Math.min(1,len/l),.34*s(hit+58,hit,f),1,h*81);
   for(let j=0;j<(fly?50:214);j++){
     const seed=j+1823,a=rn(seed),dir=j%2?1:-1;
     const z=fly?a*l:d.hip[Math.floor(168+a*(hit-168))][2],age=f-168-a*(fly?11:hit-168);
     if(age<0)continue;
     const w=rn(seed+314);
     fallout.dart(vec(dir*(.19+.061*w),.024,z),vec(dir*(.24+.95*rn(seed+831)),.48+w*.97,-.35-w),age,.012+.034*rn(seed+16),seed,0x746d72,120);
     if(j%3===0&&age<33){
       const u=age/33;
       fallout.dust(vec(dir*(.26+u*.52),.061+u*.15,z-u*.46),.13+.26*u,u,.63*s(0,5,age)*s(33,9,age),.13,seed);
     }
   }
   if(dash>.01){
    const c=hips.clone().add(vec(0,.23,.55)),dir=vec(0,fly?.37:0,1).normalize(),v=vec().crossVectors(dir,X);
    for(let j=0;j<12;j++){
     let seed=j+113,life=fract(f*.033+rn(seed)),a=TAU*rn(seed*27),r=.35+.79*life;
     const ps=curve(30,u=>{
        let z=a+(u-.5)*(.68+rn(seed+32)),rr=r*(1+.04*sin(5*z+t*9));
        return c.clone().addScaledVector(X,rr*cos(z)).addScaledVector(v,rr*sin(z)).addScaledVector(dir,-1.64*life);
     });
     filament(ps,.0057,dash*.22*sin(PI*life),.25,j%4===1?2:-1,t,1);
    }
   }
 }
 if(wall&&k>=0){
    const seat=vec(-.031,.585,6.72);
    jolt(k,1.48,20);jolt(f-313,.63,10);
    fallout.stamp(vec(0,0,6.51),1.33,1.06,s(0,13,k),.8*s(74,6,k));
    for(let a=0;a<230;a++){
      const seed=a*53+1109,p=rn(seed+337)*TAU;
      const r=.13+.38*rn(seed);
      const age=k-rn(seed+71)*(a<108?6:34)-(a>194?88:0);
      if(age<0)continue;
      const size=.014+.108*rn(seed+49)**3;
      let source=seat.clone().add(vec(r*cos(p),r*sin(p),-.033));
      const vel=vec(cos(p)*(.49+rn(seed+71)*1.13),.28+sin(p)*.94+rn(seed+176)*1.76,-.24-1.83*rn(seed+99));
      fallout.dart(source,vel,age,size,seed,a%5?0x96929b:0x584354,190);
      if(a%4===0&&age<46){
        let u=age/46;
        fallout.dust(source.addScaledVector(vel,.42*u),.135+.51*u,u,.61*s(0,5,age)*s(44,6,age),0,seed);
      }
    }
    if(k<36)for(let h=0;h<22;h++){
      const z=TAU*rn(h+291),len=.32+rn(34+h)*1.29;
      const line=path(h,42,.042,t*2,u=>seat.clone().add(vec(cos(z)*u*len,sin(z)*u*len,-.015)),s(-.5,9,k));
      filament(line,.0026,s(33,5,k)*.5,.58,h%6===3?2:-1,t);
    }
 }else if(i===1||i===3){
   jolt(k,.83);
   const p=fly?vec(0,1.92,4.24):vec(0,.76,5.265);
   starburst(p,k/24,.95,t,.77,10,76);
 }
 if(fly){
   let land=i===3?228:260;
   const d=window.SiegeTiming.branches[i===3?'AirHit':'AirMiss'];
   fallout.shock(vec(...d.hip[land]),f-land,.77,5.3,.027,62,2184,null,0);
   jolt(f-land,.24,9);
 }
}
function quakeGround(m){
 const {d,f,t}=m,a=vec(-.361,0,.238);
 const stop=d.breakAt??d.waves.at(-1).frame;
 let k=f-d.plant;
 fallout.floaters(a,s(54,108,f)*s(stop+15,stop,f),t,1.17,0,52);
 fallout.shock(a,k,.48,4,.042,65,731);
 jolt(k,.48);
 fallout.stamp(a,.75,.75,s(0,12,k),.33*s(stop+43,stop,f));
 d.waves.forEach((wave,j)=>{
   let z=f-wave.frame;if(z<0)return;
   jolt(z,.65+.38*j,14+3*j);
   let c=vec(...wave.origin);
   const safe=z=>cos(z-rad(wave.yaw))>cos(rad(wave.width*.57));
   const reach=Math.min(4.49,wave.life*wave.speed/60);
   // Use the sphere's intersection with the floor, not a constant-speed disc.
   for(let i=0;i<292+89*j;i++){
      const seed=31460*j+117*i+93,az=TAU*rn(seed);
      if(safe(az))continue;
      const distance=.18+(reach-.19)*Math.sqrt(rn(seed+26));
      const front=Math.hypot(distance,c.y)*60/wave.speed,age=z-front;
      if(age<0||age>78)continue;
      const x=sin(az),y=cos(az),origin=vec(c.x+x*distance,.026,c.z+y*distance);
      const v=.68+.23*j+.79*rn(seed+77);
      fallout.dart(origin,vec(v*x,v*(.4+.69*rn(seed+3)),v*y),age,.012+(.06+.016*j)*rn(seed+14)**2,seed,0x7e7680,78);
      if(i%4===0&&age<29){
         const u=age/29;
         fallout.dust(origin.add(vec(x*u*.51,.02+u*.19,y*u*.51)),.22+.32*u,u,.48*s(0,4,age)*s(29,1,age),.32,seed,.5);
      }
   }
   if(j===2){
      const grow=Math.sqrt(Math.max(0,(z*wave.speed/60)**2-c.y*c.y))/3.02;
      fallout.stamp(a,3.02,3.02,Math.min(1,grow),.75*s(106,54,z),0,41,0,rad(wave.yaw));
   }
 });
 if(d.breakAt!=null)jolt(f-d.breakAt,.85);
}
function meteorGround(m){
 const {d,f,t}=m,a=vec(...d.originImpact),air=m.branch==='Air';
 const land=f-d.land,contact=f-d.impact,burst=f-d.detonate;
 jolt(f-d.impact,.68);jolt(burst,air?.84:1.36,17);
 fallout.shock(vec(0,0,air?3.42:2.43),land,.83,6.3,.041,93,618,null,.06);
 if(air)return;
 const k=s(-1,7,contact),p=s(0,7,burst);
 let heat=(.36+.28*s(170,239,f)+.58*g(burst-4,9))*s(78,16,burst);
 fallout.crater(a,k*(.34+.135*p),.51*g(land-4,5)+g(burst-5,5),heat);
 fallout.stamp(a,1.38,1.38,.69*s(-1,21,contact)+.31*s(-1,11,burst),heat);
 fallout.shock(a,contact,.79,5.91,.071,113,916);
 fallout.shock(a,burst,1.04,7.55,.093,182,3174);
 fallout.floaters(a,s(198,233,f)*s(252,246,f),t,.69,0,59);
 for(let j=0;j<64&&burst>=0;j++){
   const seed=39*j+85,az=TAU*rn(seed),r=.21+.29*rn(seed+7);
   fallout.dart(a.clone().add(vec(r*sin(az),.032,r*cos(az))),vec(1.21*sin(az),1.35+rn(seed+22)*2.47,1.21*cos(az)),burst-rn(seed+96)*4,.018+.086*rn(seed+6)**2,seed,j%4?0x584b61:0xc47f5b);
 }
}
function snareGround(m){
 const {f,d,t}=m;
 if(f>=99&&f<190){
    const tgt=vec(...TitanSnarePath.get(d,129,false));
    const caught=d.release!=null,end=caught?162:130;
    for(let j=0;j<133;j++){
      const h=3317+21*j,a=rn(h)*TAU,time=f-(caught?121:105)-rn(h+17)*19;
      if(time<0||time>29)continue;
      const x=s(0,29,time),v=s(end+8,end-3,f);
      const point=tgt.clone().add(vec(.79*cos(a),0,.62*sin(a)));point.y=.014;
      point.lerp(vec(0,.45,.49),x*(caught?.86:.33));point.y+=.15*sin(x*PI);
      if(j%3===0)fallout.dust(point,.075+.162*x,x,.51*sin(PI*x)*v,-1,h,.64);
      else{
        const size=(.007+.015*rn(h+831))*sin(PI*x)*v;
        fallout.draw(point.x,point.y,point.z,size,size*.56,size*1.49,h,x*9,t*6,0x80a2bc);
      }
    }
 }
 if(d.lock==null)return;
 const age=f-d.windows[2][1],p=vec(-.054,0,.89);
 if(m.branch==='Hit'){jolt(age+6,.84,12);return}
 jolt(age,.59,12);
 fallout.stamp(p,.19,.67,s(0,6,age),s(41,5,age)*.9,1,23,1);
 fallout.shock(p,age,.39,3.6,.03,56,181,null,0);
}
function streetGround(m){
 const {f,d,t}=m;if(d.lock==null)return;
 const p=vec(-.045,0,1.06),age=f-460;
 const level=s(29,105,f)*s(530,480,f);
 const blackout=level*(.21+.37*s(153,366,f)+.13*s(400,451,f))*(1-.74*s(456,461,f));
 U.gradeV.value=1-blackout;
 for(let [o,i]of atten)o.intensity=i*(1-blackout*.58);
 fallout.floaters(p,level*s(471,451,f),t,1.76,1,125);
 if(age<0)return;
 jolt(age,1.88,26);jolt(age-12,.61,16);
 const front=sat(age/17);
 fallout.stamp(vec(-.045,0,5.08),1.71,4.05,front,s(335,39,age)*1.52,1,4);
 fallout.stamp(vec(-.045,0,5.08),.49,4.05,front,s(235,14,age)*1.5,1,7,1);
 for(let j=0;j<502;j++){
   const seed=j*47+249,x=rn(seed+5),h=j%2?1:-1,z=1.065+8.035*x,k=age-x*17;
   if(k<0)continue;
   const width=.029+.084*rn(seed+49)**2,from=vec(-.045+h*(.08+rn(seed+9)*.17),.04,z);
   fallout.dart(from,vec(h*(.6+rn(seed+21)*2.38),.97+rn(seed+14)*3.25,.31+rn(seed+66)),k-rn(seed)*3,width,seed,j%4?0x6e625d:0xbc7055,330);
   if(j%5===0&&k<83){
     const u=k/83;
     fallout.dust(from.add(vec(h*u*.53,u*.68,.12*u)),.095+.59*u,u,.57*s(0,7,k)*s(83,17,k),.31,seed);
   }
   if(j%5===0&&k<176){
     const direction=vec(.2*h,.5+rn(seed),.11),life=fract((k+seed)/63);
     flare(from.addScaledVector(direction,life),.026,.006,.83*sin(life*PI)*s(176,24,k),11,direction);
   }
 }
}
function revision(m,aim){
 const {num:n,f,d,branch,t,i}=m;
 fallout.start();
 flow.etchV.value=m.hidden?0:.42+.93*m.E+.46*m.shock;
 if(!m.hidden&&n!==4&&!(n===2&&i===7))slashWind(m,.68*m.E+.24*m.shock,U.spaceMix.value>.51?-2:-1);
 if(n===1)siegeV2(m);
 if(n===2||n===4||n===5||n===7||n===8)window.cascadeV2(m,kit);
 if(n===3||n===6||n===9)window.detonationV2(m,kit);
 if(n===3)quakeGround(m);
 if(n===5)snareGround(m);
 if(n===6)meteorGround(m);
 if(n===7||n===8){
    const stop=d.break??d.fire??212;
    fallout.floaters(vec(0,0,.11),Math.min(1,m.P)*s(stop+2,stop-4,f),t,n===7?.78:1.09,n===8?1:0,n===7?32:55);
    if(d.break!=null){jolt(f-d.break,1.07);fallout.shock(vec(0,0,.28),f-d.break,.64,4.7,.033,60,154)}
    if(d.fire!=null){
       jolt(f-d.fire,n===7?.64:.84);
       if(m.route==='hit')jolt(f-(n===7?358:409),.92);
       if(m.route==='wall')jolt(f-402,.85);
    }
 }
 if(n===2&&i!==7){jolt(f-54,.33,7);if(i===5||i===8)jolt(f-59,.53,9)}
 if(n===9&&branch==='PincerSeal'){
    const p=vec(0,0,2.85),k=f-252;
    fallout.floaters(p,s(170,232,f)*s(256,244,f),t,1.33,1,84);
    fallout.shock(p,k,1.85,7.63,.069,215,833);
    fallout.stamp(p,1.78,1.78,s(-1,15,k),.81*s(80,4,k));jolt(k,1.44,18);
 }
 if(n===10){window.ultimateV2(m,kit);streetGround(m)}
 refractGates();fallout.flush();
}


const startup=setupCombat();
function* prepare(){
 while(!rims){
   startup.next();
   yield {root:world};
 }
 if(!fallout)beginRevision(false);
 yield {root:world};
 for(let n=3;n<=7;n++){
   yield {index:n-1};
   phaseEffect(n);
   yield {root:world};
   if(n===3){
     window.prepareDetonation();
     yield {root:world};
   }
 }
 yield {index:9};
 yield {root:window.cityV2()};
}

blade.children.filter(o=>o.isMesh&&!o.userData.conductor).forEach(electrify);
const routes=new Map(clips.map((c,i)=>[c.clip,i]));
// The individual rift clips are contiguous slices of the combined takes.
for(const [key,i,f] of [
 ['Rift_Open',5,0],['Rift_Load',5,18],['Rift_Drive',5,44],['Rift_Slash',5,54],
 ['Rift_Brace',5,64],['Rift_Over',6,64],['Rift_Abort',7,18],['AirRift_Open',8,0],
 ['AirRift_Load',8,27],['AirRift_Slash',8,54],['AirRift_Dive',8,64],['AirRift_Over',9,64],
 ['AirRift_Land',8,96],['AirRift_Rise',8,119]
])routes.set('P2_02_'+key,[i,f]);
return {flow,glove,prepare,update(s){
 while(!rims)startup.next();
 const route=routes.get(s.clip);
 const [i,offset]=Array.isArray(route)?route:[route,0];
 if(i==null)return {};
 const result=renderSkill(i,s.frame+offset);
 riftGround.bot.visible=riftSky.bot.visible=false;
 return result;
}};
}

// Values of P and B are drives. p and b are absolute intensities including the idle floor.
function titanDualSurface(mat){
const un=value=>({value});
const glove={gPower:un(0),gSpace:un(0),pulseP:un(0),pulseB:un(0),clockG:un(0),dark:un(0)};

 const key=mat.customProgramCacheKey();
 mat.customProgramCacheKey=()=>key+'|dual-gauntlet';
 const before=mat.onBeforeCompile;mat.onBeforeCompile=(h,...args)=>{before.call(mat,h,...args);
  Object.assign(h.uniforms,glove);
  h.vertexShader='varying vec3 bindG;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n bindG=position;');
  h.fragmentShader='varying vec3 bindG;uniform float gPower,gSpace,pulseP,pulseB,clockG,dark;\n'+h.fragmentShader.replace('#include <emissivemap_fragment>',`
  #include <emissivemap_fragment>
  if(dark>0. && bindG.x>.199 && bindG.y>.44 && bindG.y<.758 && bindG.z>-.05){
   vec3 vP=bindG-vec3(.330942,.548636,.112976);
   vec3 vS=bindG-vec3(.332209,.537220,.081377);
   float rP=length(vP),rS=length(vS);
   float cold=min(min(length(bindG-vec3(.310884,.560677,.143165)),length(bindG-vec3(.324633,.581865,.094574))),min(length(bindG-vec3(.301906,.720366,.023075)),length(bindG-vec3(.272593,.715525,.06424))));
   float passG=smoothstep(.009,.016,cold);
   diffuseColor.rgb*=mix(1.,mix(.24,1.,passG),dark);
   vec3 purpleGem=vec3(.563,.005,2.73),blueGem=vec3(.002,.507,2.53);
   vec3 lightG=vec3(0.);
   for(int ii=0;ii<2;ii++){
     bool purpleG=ii==0;
     vec3 d=(purpleG?vP:vS)*119.;
     float h=length(d),az=atan(d.y+.00001,d.z),rate=clockG*(purpleG?2.4:-2.9);
     float intensity=purpleG?gPower:gSpace;
     vec3 hue=purpleG?purpleGem:blueGem;
     float lines=pow(max(0.,cos(h*20.+sin(az*3.+rate)*1.4+rate*2.)),6.);
     float facet=.76+.23*sin(az*6.+.7*rate+h*3.);
     vec3 u=abs(fract(d*4.+vec3(.0,rate*.072,.0))-.5);
     float stars=exp(-dot(u,u)*92.);
     float glowG=(1.-smoothstep(.56,1.21,h))*(facet+lines*.31);
     lightG+=intensity*(hue*(glowG*1.97+.37*exp(-h*h*.43))+(hue+vec3(1.5,1.15,1.89))*(1.27*exp(-h*h*5.8)+stars*glowG*3.4));
   }
   float stripY=bindG.y-.548;
   float along=(bindG.z-.097+stripY*.235)+.008*clamp((stripY-.027)*132.,0.,1.);
   float plating=smoothstep(.245,.286,bindG.x)*smoothstep(.457,.505,bindG.y)*(1.-smoothstep(.696,.74,bindG.y))*(1.-smoothstep(.043,.065,abs(along)));
   for(int k=0;k<2;k++){
     float side=k==0?1.:-1.;
     float line=along*side-.0158-.011*smoothstep(.025,.039,stripY)-.006*smoothstep(.06,.071,stripY);
     float q=min(abs(line),abs(line+.0051));
     float engrave=1.-smoothstep(.00017,.00098,q);
     float lightPulse=pow(.5+.5*sin(abs(stripY)*73.-clockG*8.+side*2.),4.);
     lightG+=plating*(k==0?pulseP*purpleGem:pulseB*blueGem)*((.24+lightPulse*1.24)*engrave+.16*exp(-abs(line)*145.));
   }
   totalEmissiveRadiance+=passG*lightG;
  }
  `);
 };
 mat.needsUpdate=true;
 return glove;
}
