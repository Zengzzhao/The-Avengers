// 复用战甲漆面、环境反射和静态合批。武器局部 -Z 指向炮口或剑尖，原点在腕部。
function buildNanoArsenal({T,scene,group,mesh,glow,bake,shell,plate,paint,red,scarlet,darkRed,
  gold,champagne,alloy,graphite,white,cyan}) {
  const root=group(scene), blade=group(root), gun=group(root), shield=group(root);
  root.name='NanoArmament';
  blade.name='NanoBlade';
  gun.name='NanoCannon';
  shield.name='NanoShield';
  const silver=paint(0xc6e8fa,.19,.84);
  silver.emissive.setHex(0x264254);
  const edge=new T.MeshBasicMaterial({color:0x42caff,toneMapped:false});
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

  // 双侧弧刃围出中空的菱形，内侧是红金承力梁，外缘各有独立的发光刃线。
  const hilt=group(blade), forks=group(blade);
  cuff(hilt);
  rail(forks,darkRed,[[0,.093,.099],[.17,.117,.102],[.28,.08,.06],[.49,.008,.008]]);
  rail(forks,scarlet,[[.02,.064,.025,.093],[.2,.085,.027,.081],[.38,.038,.024,.037],[.62,.002,.003,.008]]);
  for(const s of sides) {
    const profile=[[.075,.068,.03],[.225,.154,.075],[.29,.181,.068],[.58,.162,.058],
      [.91,.117,.047],[1.22,.058,.033],[1.45,.004,.004]];
    const strip=(m,offset,width,depth,y=0)=>rail(forks,m,profile.map(([z,x,w])=>
      [z,width*w,depth*w,y*w,s*(x+w*offset)]));
    strip(silver,0,1,.38);
    strip(edge,.95,.155,.25);
    strip(white,.77,.078,.295);
    strip(arc,-.89,.08,.16);
    for(const face of sides) {
      rail(forks,red,[[.04,.037,.033,.07*face,s*.06],[.24,.059,.041,.035*face,s*.139],
        [.43,.041,.027,.024*face,s*.142],[.91,.032,.02,.018*face,s*.091],
        [1.04,.026,.014,.016*face,s*.068],[1.2,.001,.001,.012*face,s*.054]]);
      rail(forks,champagne,[[.24,.002,.003,.074*face,s*.123],[.34,.011,.006,.065*face,s*.133],
        [.63,.007,.004,.047*face,s*.12],[.82,.001,.001,.041*face,s*.103]]);
    }
  }
  // 银蓝外沿的渐隐辉光紧贴轮廓，两个视角都参与深度测试。
  const aura=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying float f;
      void main(){f=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying float f;
      void main(){gl_FragColor=vec4(.14,.74,1.,.8*f*f*f);}`
  });
  bake(forks);
  for(const s of sides){
    const contour=[[.2,.225],[.29,.246],[.58,.219],[.91,.163],[1.22,.091],[1.45,0]];
    const g=new T.PlaneGeometry(1,1,contour.length-1,1);
    contour.forEach(([z,w],j)=>{
      g.attributes.position.setXYZ(j,s*w,.003,-z);
      g.attributes.position.setXYZ(j+contour.length,s*(w+.086),.003,-z);
    });
    mesh(forks,g,aura);
  }
  const bladeTip=glow(forks,0x64deff,0,0,-1.41,.21,.21,.65);

  // 炮体套住拳头。两片磁轨和独立散热鳍在充能时张开，击发后回弹。
  const barrel=group(gun), rails=[];
  cuff(group(gun));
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

  // 盾面由中心龙骨向两边折展，正反均有独立倒角护板。
  const boss=group(shield,0,0,-.17), wings=[];
  const spine=group(boss);
  shell(spine,darkRed,[[-1.08,.015,.011],[-.65,.114,.065],[.06,.155,.11],[.71,.126,.063],[.94,.074,.032]],.65,12);
  for(const f of sides) {
    for(const s of sides) {
      plate(spine,gold,[[0,.91,.046],[.08,.9,.046],[.135,.37,.087],[.132,-.25,.098],[0,-1.06,.026]],s,f);
      plate(spine,red,[[0,.68,.082],[.099,.55,.085],[.12,.18,.122],[.109,-.24,.11],[0,-.87,.05]],s,f);
      plate(spine,silver,[[0,.912,.052],[.064,.904,.052],[.08,.68,.077],[0,.55,.098]],s,f);
    }
    ring(spine,graphite,f*.117,.137,.026);
    ring(spine,gold,f*.137,.121,.012);
    ring(spine,cyan,f*.147,.099,.007);
    for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      const bar=mesh(spine,new T.BoxGeometry(.116,.013,.011),white,.034*Math.sin(a),.034*Math.cos(a),f*.151);
      bar.rotation.z=-a;
    }
  }
  bake(spine);
  for(const s of sides) {
    const wing=group(boss);
    wings.push(wing);
    for(const f of sides) {
      const panel=(m,points,bevel=.05)=>plate(wing,m,points,s,f,bevel,.026);
      panel(gold,[[.011,.915,.025],[.235,.878,.038],[.484,.593,.058],[.545,.208,.073],
        [.452,-.244,.049],[.194,-.862,.029],[.009,-1.08,.015]]);
      panel(red,[[.059,.882,.04],[.231,.839,.056],[.452,.575,.071],[.512,.22,.085],
        [.411,-.235,.069],[.183,-.78,.049],[.047,-.94,.033],[.13,-.21,.085],[.13,.305,.08]]);
      panel(darkRed,[[.095,.757,.058],[.332,.514,.084],[.398,.186,.099],[.269,-.246,.086],
        [.115,-.66,.055],[.139,-.03,.097]]);
      panel(scarlet,[[.111,.693,.075],[.301,.48,.096],[.352,.172,.111],[.15,-.371,.092],[.125,.032,.109]]);
      panel(champagne,[[.126,.659,.087],[.29,.447,.104],[.307,.342,.115],[.137,.528,.101]]);
      panel(cyan,[[.14,.495,.107],[.304,.292,.119],[.294,.265,.119],[.14,.463,.109]],.01);
      panel(white,[[.462,.512,.083],[.497,.24,.096],[.478,.107,.095],[.469,.25,.094]],.01);
      panel(alloy,[[.181,-.687,.058],[.366,-.225,.081],[.351,-.193,.082],[.149,-.58,.068]]);
    }
    bake(wing);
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
  root.traverse(o=>{o.layers.set(1);o.castShadow=false;});
  root.visible=false;

  function update(kind,deploy,charge,kick,block) {
    root.visible=deploy>.002;
    if(!root.visible)return;
    blade.visible=kind===1;
    gun.visible=kind===2;
    shield.visible=kind===3;
    const seal=smoothstep(deploy,0,.48), length=smoothstep(deploy,.18,1);
    root.scale.setScalar(Math.max(.001,seal));
    assemble(kind,deploy);
    sweep.visible=deploy<.99;
    sweep.position.z=kind===3?-.17:-length*(kind===1?1.4:1);
    sweep.scale.setScalar(kind===3?1+length*3:1.1+.5*Math.sin(Math.PI*length));
    bloom.scale.setScalar(.71*(1-length));
    if(kind===1) {
      forks.scale.set(.22+.78*length,1,.001+.999*length);
      bladeTip.scale.setScalar(.18+.32*(1-length));
    } else if(kind===2) {
      barrel.scale.z=.05+.95*length;
      for(let i=0;i<2;i++){
        const part=rails[i], slide=smoothstep(deploy,.22+i*.07,1);
        part.scale.z=.04+slide*(.96-.13*kick);
        part.position.y=sides[i]*(.044*charge+.023*kick-.057*(1-slide));
      }
      muzzle.visible=length>.9;
      flare.scale.setScalar(.26+.53*charge+.49*kick);
      core.scale.setScalar(.1+.16*charge+.19*kick);
      focus.scale.setScalar(.96-.58*charge+kick);
    } else {
      boss.scale.y=.13+.87*smoothstep(deploy,.06,.83);
      for(let i=0;i<2;i++) {
        const open=smoothstep(deploy,.24+i*.06,1);
        wings[i].scale.x=.07+.93*open;
        wings[i].rotation.y=sides[i]*(-.25-.96*(1-open)-.09*block);
      }
      ripple.visible=block>.04;
      ripple.scale.setScalar(1+1.75*(1-block));
      reflection.scale.setScalar(.31+1.44*block);
    }
  }
  return {root,muzzle,update};
}
