// 复用战甲漆面、环境反射和静态合批。武器局部 -Z 指向炮口或剑尖，原点在腕部。
function buildNanoArsenal({T,scene,bladeModel,group,mesh,glow,bake,shell,plate,paint,red,scarlet,darkRed,
  gold,champagne,alloy,graphite,white,cyan}) {
  const root=group(scene), blade=group(root), gun=group(root), shield=group(scene);
  root.name='NanoArmament';
  blade.name='NanoBlade';
  gun.name='NanoCannon';
  shield.name='NanoShield';
  const arc=new T.MeshBasicMaterial({color:0xa3f6ff,toneMapped:false});
  const {smoothstep,lerp}=T.MathUtils;
  const sides=[-1,1];
  function rail(parent,m,rings,power=.6) {
    const part=shell(parent,m,rings,power,12);
    part.rotation.x=-Math.PI/2;
    return part;
  }
  function ring(parent,m,z,radius,wire) {
    return mesh(parent,new T.TorusGeometry(radius,wire,6,36),m,0,0,z);
  }
  function cuff(parent) {
    rail(parent,graphite,[[-.2,.084,.084],[-.08,.105,.11],[.065,.106,.109],[.18,.081,.083]]);
    rail(parent,red,[[-.205,.086,.089],[-.15,.109,.105],[-.04,.12,.12],[.024,.113,.12],[.08,.098,.1]]);
    ring(parent,gold,.122,.111,.009);
    ring(parent,cyan,.095,.114,.003);
    bake(parent);
  }

  // GLB 的场景原点在横握杆中心。保留 Connector_Origin 自带的位移，
  // 将原模型的 XY 平面转至武器的 XZ 平面，并使长刃尖与挥砍轨迹对齐。
  const forks=group(blade);
  bladeModel.quaternion.set(-.5,-.5,-.5,.5);
  bladeModel.rotateOnWorldAxis(new T.Vector3(0,1,0),-.44);
  bladeModel.scale.setScalar(1.1);
  forks.add(bladeModel);
  // RedArmor 横杆两端的圆心差，转换到武器局部坐标。横杆与双刃并不垂直。
  const handleAxis=new T.Vector3(.036,.408,0).normalize().applyQuaternion(bladeModel.quaternion);
  const edgeLight=bladeModel.getObjectByName('EnergyBlade').material;
  bladeModel.getObjectByName('GlowHalo').material.depthWrite=false;
  const bladeTip=glow(forks,0x64deff,0,0,-1.45,.21,.21,.65);

  // 仅在第三人称重炮变形时展开腕甲，头盔视角保留原始手套。
  function gauntlet(hand){
    const mount=group(hand);
    mount.name='RightWristPlates';
    mount.visible=false;
    const plates=[];
    for(const s of sides){
      const back=group(mount),casing=group(mount);
      back.name='Metacarpal'+s;
      casing.name='Bracer'+s;
      shell(back,red,[[-.142,.008,.017,s*.03,-.043],[-.11,.016,.034,s*.032,-.044],
        [-.037,.013,.032,s*.031,-.043],[-.009,.008,.019,s*.022,-.045]],.56,10);
      shell(back,champagne,[[-.116,.003,.004,s*.041,-.06],[-.066,.003,.008,s*.043,-.057],
        [-.023,.002,.002,s*.034,-.056]],.6,8);
      shell(casing,scarlet,[[.004,.045,.014,s*.052],[.075,.062,.02,s*.069],
        [.181,.064,.021,s*.083],[.247,.034,.012,s*.082]],.62,12);
      shell(casing,gold,[[.05,.024,.003,s*.087],[.124,.029,.006,s*.098],[.208,.011,.004,s*.103]],.55,8);
      bake(back);bake(casing);plates.push({back,casing,s});
    }
    return t=>{
      mount.visible=t>.001;
      const lift=Math.sin(Math.PI*t);
      for(const {back,casing,s} of plates){
        back.position.set(-.12*lift,-.19*t,s*(.064*t+.082*lift));
        back.rotation.set(-s*.56*lift,s*t*1.32,-.71*lift);
        back.scale.set(1+t,1+.43*t,1+.24*t);
        casing.position.set(-.061*lift,-.15*t,s*(.057*t+.105*lift));
        casing.rotation.set(s*.63*lift,s*.46*t,.13*lift);
      }
    };
  }
  const barrel=group(gun), rails=[];
  // 22–26：四片指背甲先脱离拳面，再沿独立螺线移至炮膛两侧。
  const digits=[], iris=[];
  for(let i=0;i<4;i++){
    const finger=group(gun);
    finger.name='KnuckleRail'+i;
    rail(finger,red,[[-.115,.013,.012],[-.045,.029,.024],[.068,.026,.021],[.11,.015,.012]]);
    rail(finger,gold,[[.004,.022,.006,.022],[.04,.026,.007,.018],[.078,.013,.003,.016]]);
    bake(finger);
    digits.push(finger);
  }
  for(let i=0;i<8;i++){
    const leaf=group(gun);
    leaf.name='Iris'+i;
    rail(leaf,i%2?alloy:gold,[[0,.023,.012],[.085,.041,.021],[.168,.027,.011]]);
    rail(leaf,white,[[.087,.004,.008,-.021],[.17,.012,.004,-.012]]);
    bake(leaf);
    iris.push(leaf);
  }
  const sleeve=group(gun);
  cuff(sleeve);
  sleeve.name='WristLock';
  const plasma=mesh(gun,new T.SphereGeometry(1,24,14),arc,0,0,-.844);
  plasma.name='PlasmaCore';
  rail(barrel,graphite,[[-.14,.115,.115],[.07,.175,.17],[.27,.173,.168],[.5,.134,.134],[.7,.105,.106]]);
  rail(barrel,red,[[-.155,.101,.098],[-.05,.162,.155],[.12,.19,.174],[.22,.181,.16]]);
  // 后膛分段护甲与能量导轨在头盔内也能看到。
  ring(barrel,graphite,.075,.143,.013);
  ring(barrel,gold,.06,.15,.007);
  for(const s of sides) {
    rail(barrel,darkRed,[[-.159,.01,.008,.057,s*.09],[-.035,.04,.033,.091,s*.134],
      [.068,.046,.037,.099,s*.149],[.214,.034,.029,.082,s*.152]]);
    rail(barrel,gold,[[-.125,.005,.007,.086,s*.078],[.004,.019,.014,.132,s*.115],
      [.11,.02,.012,.141,s*.127],[.195,.001,.003,.132,s*.13]]);
    rail(barrel,graphite,[[-.096,.007,.012,.065,s*.116],[.022,.017,.019,.083,s*.17],[.207,.01,.012,.078,s*.173]]);
    rail(barrel,cyan,[[-.066,.005,.006,.072,s*.142],[.024,.006,.008,.089,s*.185],[.15,.004,.006,.083,s*.184]]);
    for(let j=0;j<4;j++){
      const z=-.08+j*.055;
      rail(barrel,alloy,[[z,.006,.012,-.046,s*.154],[z+.022,.012,.034,-.02,s*.175],[z+.049,.006,.016,.025,s*.175]]);
    }
  }
  for(let j=0;j<7;j++) {
    const r=.172-j*.007;
    ring(barrel,j%3===0?gold:alloy,-.22-j*.056,r,.018);
    ring(barrel,cyan,-.245-j*.056,r-.008,.008);
  }
  rail(barrel,cyan,[[.59,.105,.105],[.81,.077,.077]],1);
  ring(barrel,white,-.8,.077,.009);
  bake(barrel);
  for(const s of sides) {
    const jaw=group(gun);
    rails.push(jaw);
    jaw.name=s===1?'UpperJaw':'LowerJaw';
    for(let j=-2;j<=2;j++){
      const tooth=mesh(jaw,new T.CylinderGeometry(.021,.006,.073,5),champagne,j*.042,s*.081,-.932+.018*Math.abs(j));
      tooth.rotation.z=s===1?0:Math.PI;
      tooth.rotation.x=-s*.4;
    }
    for(const side of sides) for(let j=0;j<6;j++){
      const sink=mesh(jaw,new T.BoxGeometry(.032,.062,.028),gold,side*.177,s*.115,-.145-j*.034);
      sink.rotation.x=-s*.51;
    }
    rail(jaw,darkRed,[[-.12,.08,.035,s*.088],[.14,.174,.07,s*.14],[.45,.156,.066,s*.15],
      [.79,.126,.051,s*.133],[1.05,.066,.03,s*.109]]);
    rail(jaw,scarlet,[[-.105,.041,.013,s*.123],[.11,.138,.049,s*.187],[.41,.128,.04,s*.202],
      [.65,.095,.032,s*.19],[.94,.066,.019,s*.161],[1.052,.013,.006,s*.139]]);
    for(const side of sides) {
      rail(jaw,gold,[[.035,.012,.014,s*.12,side*.13],[.19,.021,.029,s*.121,side*.16],
        [.34,.013,.019,s*.13,side*.149],[.58,.004,.004,s*.145,side*.143]]);
      rail(jaw,cyan,[[.21,.008,.009,s*.082,side*.158],[.47,.012,.012,s*.085,side*.148],
        [.78,.011,.009,s*.085,side*.111],[1.037,.004,.004,s*.085,side*.062]]);
      for(let n=0;n<5;n++) {
        const z=.28+n*.066, x=side*(.173-n*.0045);
        rail(jaw,alloy,[[z,.008,.014,s*.026,x],[z+.037,.013,.043,s*.061,x],[z+.065,.006,.011,s*.109,x]]);
      }
    }
    for(const side of sides) {
      rail(jaw,graphite,[[.01,.01,.008,s*.192,side*.09],[.16,.03,.013,s*.227,side*.084],
        [.47,.027,.014,s*.231,side*.077],[.85,.006,.004,s*.187,side*.048]]);
      rail(jaw,cyan,[[.09,.003,.005,s*.229,side*.08],[.21,.007,.008,s*.244,side*.08],
        [.43,.005,.008,s*.243,side*.076],[.77,.001,.001,s*.2,side*.055]]);
    }
    for(let n=0;n<4;n++){
      const z=.42+n*.056;
      rail(jaw,graphite,[[z,.054,.008,s*(.244-n*.004)],[z+.026,.073,.009,s*(.242-n*.004)]]);
    }
    rail(jaw,white,[[.008,.008,.007,s*.214],[.13,.019,.008,s*.237],[.355,.006,.006,s*.243]]);
    bake(jaw);
  }
  const muzzle=group(gun,0,0,-1.065);
  muzzle.name='NanoEmitter';
  const flare=glow(muzzle,0x29bfff,0,0,.055,.34,.34,1);
  const core=glow(muzzle,0xe6ffff,0,0,.05,.15,.15,1);
  const focus=ring(muzzle,cyan,.06,.09,.006);

  // 12–16：正面金色龙骨、下端双叉，背面握杆通过双支座连接。盾心在握点前方。
  const boss=group(shield,0,0,-.27), wings=[];
  const grip=group(shield);
  grip.name='ShieldHandle';
  mesh(grip,new T.CylinderGeometry(.025,.025,.37,14),graphite);
  for(const s of sides){
    rail(grip,alloy,[[-.03,.029,.026,s*.154],[.05,.038,.033,s*.154],[.215,.06,.048,s*.2]]);
    mesh(grip,new T.CylinderGeometry(.031,.031,.035,14),gold,0,s*.119);
  }
  bake(grip);
  const spine=group(boss);
  spine.name='Keel';
  shell(spine,darkRed,[[-.85,.061,.043],[-.68,.134,.081],[.07,.164,.138],[.69,.126,.074],[.99,.079,.033]],.68,14);
  for(const s of sides){
    plate(spine,gold,[[0,.31,.157],[.141,.36,.125],[.109,-.38,.139],[.062,-.65,.093],[0,-.66,.093]],s,-1);
    plate(spine,red,[[0,.82,.089],[.105,.76,.077],[.154,.36,.136],[0,.24,.178]],s,-1);
    plate(spine,champagne,[[0,.99,.046],[.092,.95,.043],[.074,.654,.11],[0,.554,.129]],s,-1);
    plate(spine,white,[[0,.968,.052],[.079,.94,.052],[.039,.779,.101],[0,.766,.104]],s,-1);
    plate(spine,red,[[0,.86,.056],[.105,.69,.081],[.153,.13,.145],[.109,-.53,.094],[0,-.813,.069]],s,1);
  }
  for(const f of sides){
    ring(spine,graphite,f*.154,.098,.019);
    ring(spine,gold,f*.162,.086,.011);
    ring(spine,cyan,f*.169,.073,.006);
  }
  bake(spine);
  const crystal=mesh(boss,new T.IcosahedronGeometry(.074,2),arc);
  crystal.scale.set(1,1,2.45);
  const field=new T.MeshStandardMaterial({color:0x339acf,metalness:.38,roughness:.16,
    emissive:0x086088,transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide});
  const fissure=new T.LineBasicMaterial({color:0xb2f9ff,transparent:true,depthWrite:false});
  for(const s of sides){
    for(let tier=0;tier<3;tier++){
      const wing=group(boss);
      wing.name='ShieldPanel'+wings.length;
      wings.push(wing);
      const contours=[
        [[.05,.988],[.182,.93],[.36,.62],[.425,.245],[.307,.177],[.12,.245]],
        [[.118,.232],[.308,.166],[.427,.232],[.389,-.204],[.302,-.38],[.112,-.495]],
        [[.111,-.507],[.304,-.39],[.365,-.315],[.284,-.888],[.166,-1.08],[.077,-.79]]
      ];
      const outline=contours[tier];
      for(const f of sides){
        const panel=(mat,path,depth,bevel=.06)=>plate(wing,mat,path.map(([x,y])=>[x,y,depth-.088*x-.033*y*y]),s,f,bevel,.028);
        panel(tier===1?field:darkRed,outline,.067);
        if(tier===0){
          panel(red,[[.068,.975],[.17,.91],[.332,.629],[.407,.279],[.305,.205],[.135,.267]],.094);
          panel(scarlet,[[.095,.927],[.199,.774],[.278,.384],[.15,.281]],.11);
          panel(gold,[[.128,.325],[.3,.241],[.408,.303],[.42,.25],[.31,.19],[.124,.255]],.108);
        } else if(tier===1){
          panel(red,[[.112,.227],[.259,.16],[.242,-.271],[.106,-.484]],.106);
          panel(champagne,[[.39,.205],[.426,.228],[.39,-.198],[.31,-.36],[.301,-.297],[.349,-.149]],.094);
          panel(cyan,[[.28,.148],[.293,.146],[.27,-.246],[.245,-.292]],.089,.014);
        } else {
          panel(red,[[.118,-.518],[.354,-.354],[.259,-.837],[.159,-1.037],[.094,-.786]],.09);
          panel(gold,[[.31,-.423],[.358,-.339],[.28,-.882],[.167,-1.06],[.176,-.904]],.108);
        }
      }
      bake(wing);
      const y=[.48,-.077,-.68][tier];
      const crack=new T.Line(new T.BufferGeometry().setFromPoints([[.13,.1],[.2,.02],[.182,-.013],[.262,-.08],[.25,-.146]]
        .map(([x,dy])=>new T.Vector3(s*x,y+dy,.105))),fissure);
      crack.name='Fracture';wing.add(crack);
    }
  }
  const ripple=ring(boss,arc,.17,.18,.009);
  const reflection=glow(boss,0x57ecff,0,0,.183,.3,.3,.94);
  const sweep=ring(root,cyan,0,.112,.006);
  const bloom=glow(sweep,0x54dfff,0,0,0,.61,.61,.86);
  // 用一批复用的碎片沿组装前缘汇聚，收回时反向播放。
  const motes=new T.InstancedMesh(new T.OctahedronGeometry(1),arc,52);
  const cell=new T.Object3D();
  motes.frustumCulled=false;
  motes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(motes);
  function assemble(kind,phase) {
    motes.visible=phase<.998;
    if(!motes.visible)return;
    for(let i=0;i<motes.count;i++) {
      const a=i*2.4, t=(i*.618+phase*2)%1;
      const r=.12+.12*t;
      if(kind===3)cell.position.set((i%2?1:-1)*(.57*phase+.22*t),.85*Math.cos(a),-.19+.07*t);
      else cell.position.set(r*Math.cos(a),r*Math.sin(a),-(kind===1?1.38:1)*phase-.24*t);
      cell.rotation.set(a,a*.35,phase*4);
      const k=.018*(1-t)*Math.sin(phase*Math.PI);
      cell.scale.set(k,k*.67,k*2.9);
      cell.updateMatrix();
      motes.setMatrixAt(i,cell.matrix);
    }
    motes.instanceMatrix.needsUpdate=true;
  }
  for(const base of [root,shield])base.traverse(o=>{o.layers.set(1);o.castShadow=false;});
  root.visible=shield.visible=false;

  function update(kind,deploy,charge,kick,block) {
    root.visible=deploy>.002;
    if(!root.visible)return;
    blade.visible=kind===1;
    gun.visible=kind===2;

    const seal=smoothstep(deploy,0,.48), length=smoothstep(deploy,.18,1);
    root.scale.setScalar(Math.max(.001,seal));
    assemble(kind,deploy);
    sweep.visible=deploy<.99;
    sweep.position.z=kind===3?-.17:-length*(kind===1?1.4:1);
    sweep.scale.setScalar(kind===3?1+length*3:1.1+.5*Math.sin(Math.PI*length));
    bloom.scale.setScalar(.71*(1-length));
    if(kind===1) {
      edgeLight.emissiveIntensity=1.1+.35*Math.sin(performance.now()*.008)+charge;
      forks.scale.set(.22+.78*length,1,.001+.999*length);
      bladeTip.scale.setScalar(.18+.32*(1-length));
    } else if(kind===2) {
      const plug=smoothstep(deploy,.3,.82);
      barrel.scale.set(.46+.54*plug,.46+.54*plug,.08+.92*plug);
      sleeve.position.z=.13*plug;
      sleeve.rotation.z=plug*.85;
      digits.forEach((part,i)=>{
        const t=smoothstep(deploy,.028*i,.71+.04*i),lift=Math.sin(t*Math.PI);
        const a=(i<2?1:-1)*(.99+.62*(i%2))*t;
        const r=.068+.125*t+.114*lift;
        part.position.set(Math.sin(a)*r+(i-1.5)*.039*(1-t),Math.cos(a)*r,-.083-.3*t+.06*kick);
        part.rotation.set(-.64*lift,Math.sin(a)*.43*lift,-a);
        part.scale.z=.51+1.15*t;
      });
      iris.forEach((part,i)=>{
        const t=smoothstep(deploy,.36+i*.023,.86+i*.019);
        const a=i*Math.PI/4+.86*(1-t)+charge*.35;
        const r=.08+.028*t+.109*Math.sin(t*Math.PI)+.017*charge;
        part.position.set(-Math.sin(a)*r,Math.cos(a)*r,-.13-.55*t+.08*kick);
        part.rotation.set(.64*(1-t),0,a,'ZXY');
        part.scale.setScalar(.24+.76*t);
      });
      plasma.scale.setScalar(smoothstep(deploy,.71,1)*(.072+.047*charge));
      plasma.position.z=-.844+.08*kick;
      muzzle.position.z=-1.065+.12*kick;
      for(let i=0;i<2;i++){
        const part=rails[i], slide=smoothstep(deploy,.22+i*.07,1);
        part.scale.z=.04+slide*(.96-.13*kick);
        part.rotation.x=sides[i]*(.73*Math.sin(Math.PI*slide)+.042*charge);
        part.rotation.z=sides[i]*.86*(1-slide);
        part.position.y=sides[i]*(.044*charge+.023*kick-.057*(1-slide));
      }
      muzzle.visible=length>.9;
      flare.scale.setScalar(.26+.53*charge+.49*kick);
      core.scale.setScalar(.1+.16*charge+.19*kick);
      focus.scale.setScalar(.96-.58*charge+kick);
    }
  }
  function guard(deploy,block,hp,repair,time){
    shield.visible=deploy>.001;
    if(!shield.visible)return;
    const spread=repair>0?smoothstep(repair,.02,.22)*(1-smoothstep(repair,.7,1)):0;
    shield.scale.setScalar(smoothstep(deploy,0,.37));
    boss.scale.y=.11+.89*smoothstep(deploy,.04,.8);
    wings.forEach((part,i)=>{
      const s=i<3?-1:1, tier=i%3;
      const t=smoothstep(deploy,.14+.08*tier,.82+.09*tier);
      part.scale.x=.04+.96*t;
      part.position.set(s*spread*(.24+tier*.077),spread*(1-tier)*.36,spread*(-.18-.05*i));
      part.rotation.set(spread*(tier-1)*.57,s*(-.23-1.15*(1-t)-.09*block+spread*1.3),spread*s*(1-tier)*.64);
      part.getObjectByName('Fracture').visible=hp<.7-.09*i && repair<.76;
    });
    fissure.opacity=.52+.38*Math.sin(time*47);
    field.opacity=(.51+.26*block+(hp<.4?.19*Math.sin(time*39):0))*(1-spread);
    crystal.scale.set(1,1,2.45).multiplyScalar((1-spread)*(1+.15*block));
    ripple.visible=block>.04;
    ripple.scale.setScalar(1+1.75*(1-block));
    reflection.scale.setScalar((.31+1.44*block)*(1-spread));
  }
  return {root,muzzle,shield,blade,handleAxis,gun,update,guard,gauntlet};
}
