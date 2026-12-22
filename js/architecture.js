// 所有细部都通过 place 注册到所属建筑，破坏时可和对应楼层一起运动。
function createDistrict({T,place,tower,addBlock,fixture,trim,lit,pole,plane,texture,reflection}) {
  const stone=0xb9aa94, highlight=0xe4d4b8, brass=0xa4865b, iron=0x393939;
  const glass=new T.MeshStandardMaterial({
    color:0x27343b,metalness:.66,roughness:.17,envMap:reflection,envMapIntensity:1.14
  });
  const steel=new T.MeshStandardMaterial({
    metalness:.67,roughness:.32,envMap:reflection,envMapIntensity:.82
  });
  const disc=new T.CylinderGeometry(1,1,1,64);
  const pi=Math.PI;
  const label=(w,h,draw)=>new T.MeshBasicMaterial({
    map:texture(w,h,draw),transparent:true,alphaTest:.3,depthWrite:true,toneMapped:false
  });
  // 先旋转单位几何体再由实例矩阵确定世界位置，避免倾斜时拉伸。
  function girder(x,y,z,w,h,d,rz,color) {
    const entry=place(steel,x,y,z,w,h,d,color);
    entry[0].makeRotationZ(rz).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    entry[2].copy(entry[0]);
  }
  const lettering=label(1024,192,c=>{
    c.font='italic 900 154px Arial';c.textAlign='center';
    c.shadowColor='#111';c.shadowBlur=9;c.shadowOffsetY=8;
    c.fillStyle='#efece1';c.fillText('S T A R K',512,151,985);
  });
  const helipad=label(512,512,c=>{
    c.translate(256,256);
    c.fillStyle='#383d40';c.beginPath();c.arc(0,0,255,0,pi*2);c.fill();
    for(const r of [248,224,136]) {
      c.strokeStyle=r>160?'#ede3cc':'#dbad4d';c.lineWidth=r>160?5:11;
      c.beginPath();c.arc(0,0,r,0,pi*2);c.stroke();
    }
    c.font='bold 221px Arial';c.textAlign='center';c.fillStyle='#e8dbba';c.fillText('H',0,79);
    for(let i=0;i<24;i++){c.rotate(pi/12);c.fillRect(-3,185,6,22)}
  });
  const padPlane=new T.PlaneGeometry().rotateX(-pi/2);
  function headquarters(o) {
    const {x,z}=o;
    tower(x,z,28,28,0,9,1,0xa79b89);
    const step=tower(x,z,23,23,9,84,2,0xc1b8ab);
    tower(x,z,16,17,93,20,0,0xbba991);
    addBlock(o,14,14,9);addBlock(o,11.5,11.5,93);addBlock(o,8,8.5,113);
    for(const s of [-1,1]){
      for(let j=-5;j<=5;j++){
        place(steel,x+2.14*j,51,z+11.62*s,.37,84,.52,0x897867);
        place(steel,x+11.62*s,51,z+2.14*j,.52,84,.37,0x897867);
      }
      for(let y=9+step;y<93-.01;y+=step) {
        place(trim,x,y,z+s*11.62,23,.21,.36,iron);
        place(trim,x+s*11.62,y,z,.36,.21,23,iron);
      }
    }
    // 两条斜撑汇入台座，幕墙向上延伸成偏心冠部。
    girder(x+3,50,z+12.3,2.05,83,1.85,.168,brass);
    girder(x-11.95,51,z+4,1.32,84,3.6,-.032,0xb0a18a);
    girder(x+.2,105.6,z+9.3,12.5,33,1.45,.255,0x27333a);
    for(const s of [-1,1])girder(x+.2+s*6,105.6+s*1.55,z+9.7,1.27,34,2.32,.255,0xb09770);
    for(let i=-4;i<=4;i++)girder(x+.2-i*.83,105.6+i*3.18,z+10.1,11,.27,.4,.255,iron);
    fixture('roof',x-4,113,z-4,10.5,7.35,11.4,
      place(glass,x-4,116.5,z-4,10,7,11),
      place(steel,x-4,120,z-4,10.5,.7,11.4,brass));
    place(steel,x,91,z+5,14.7,1.6,12,iron,disc);
    place(steel,x,91.9,z+5,14.85,.25,12.25,brass,disc);
    const padStart=o.parts.length;
    place(steel,x-7,91.8,z+12,9.4,1.32,9.4,0x686866,disc);
    place(helipad,x-7,92.49,z+12,18.6,1,18.6,0xffffff,padPlane);
    for(let i=0;i<16;i++) {
      const a=i*pi/8;
      place(lit,x-7+9.1*Math.cos(a),92.6,z+12+9.1*Math.sin(a),.21,.16,.21,0xffcb78);
    }
    fixture('ledge',x-7,91.14,z+12,16.4,1.35,16.4,...o.parts.slice(padStart));
    place(lettering,x+1,89.8,z+17.15,18.5,3.52,1,0xffffff,plane);
    place(lettering,x-14.91,89.8,z+3,16,3.15,1,0xffffff,plane,-pi/2);

  }

  const arch=label(256,512,c=>{
    c.fillStyle='#262a2c';c.beginPath();c.arc(128,132,115,pi,2*pi);
    c.lineTo(243,512);c.lineTo(13,512);c.closePath();c.fill();
    c.strokeStyle='#928676';c.lineWidth=14;c.stroke();c.clip();
    for(let i=24;i<245;i+=11){
      c.fillStyle='#696457';c.fillRect(i,16,3,496);
      c.fillStyle='#131719';c.fillRect(i-2,16,2,496);
    }
    for(const y of [135,294,388,470]){c.fillStyle='#857969';c.fillRect(0,y,256,6)}
    for(let x=22;x<225;x+=40){c.fillStyle='#c9a063';c.fillRect(x,409,33,55)}
  });
  const clock=label(256,256,c=>{
    c.translate(128,128);c.fillStyle='#1e262b';c.strokeStyle='#d9b36b';c.lineWidth=11;
    c.beginPath();c.arc(0,0,119,0,pi*2);c.fill();c.stroke();
    c.fillStyle='#f0cf89';
    for(let i=0;i<12;i++){c.rotate(pi/6);c.fillRect(-3,-106,6,18)}
    c.rotate(-.7);c.fillRect(-4,-67,8,74);c.rotate(2.23);c.fillRect(-3,-89,6,92);
  });
  const dome=new T.CylinderGeometry(1,1,1,32,1,false,0,pi).rotateX(pi/2).rotateZ(pi/2);
  function terminal(o) {
    const {x,z}=o;
    tower(x,z,26,30,0,17,1,0xd5c7b4);
    addBlock(o,13,15,17);
    fixture('roof',x,17,z,20,6.11,24,
      place(trim,x,18.775,z,20,3.55,24,0x918677),
      place(trim,x,20.55,z,10.4,2.56,23,0x63746a,dome));
    for(const s of [-1,1]) {
      for(const [h,r] of [[.55,.87],[2,.28],[13,.44],[14.4,.73],[16.65,1.12]]){
        place(trim,x+s*13,h,z,2.28,r,31.5,h<3?0x948876:stone);
      }
      place(trim,x+s*13.24,8,z,.56,11,29.96,stone);
      for(const dz of [-9,0,9]) {
        place(arch,x+s*13.61,7.15,z+dz,6.48,11.83,1,0xffffff,plane,s*pi/2);
      }
      for(const dz of [-13.4,-4.5,4.5,13.4]){
        const px=x+s*14.02;
        place(trim,px,7.45,z+dz,.69,11.6,.69,highlight,pole);
        for(const y of [1.32,2,12.69,13.21])
          place(trim,px,y,z+dz,1.81,.42,1.81,stone);
      }
      for(let i=-7;i<=7;i++)place(trim,x+s*14.01,15.66,z+i*2,.65,.93,1.12,highlight);
      place(steel,x+s*14,17.85,z,.7,2.22,2.22,brass,disc,0);
      place(clock,x+s*14.81,17.99,z,3.45,3.45,1,0xffffff,plane,s*pi/2);
      for(let j=0;j<5;j++)place(trim,x+s*14,17.42+j*.38,z,.85,.44,13-j*2,stone);
      if(s>0) for(const dz of [-12,-9,-6,-3,0,3,6,9,12]){
        place(trim,x+dz,7,z+15,.81,12.7,1.18,stone);
      }
    }
    place(trim,x,14,z+15.25,27,1.21,1.44,highlight);
    for(const dx of [-8,0,8])place(arch,x+dx,6.7,z+15.71,5.46,11.38,1,0xffffff,plane);
    place(clock,x,16.69,z+15.96,3.37,3.37,1,0xffffff,plane);
  }
  return {headquarters,terminal};
}

// Three independently breakable bays per frontage. Shared canvas signs
// and a striped fabric texture keep the number of materials independent of block count.
function streetFronts({T,place,fixture,texture,plane,lit,trim,reflection,shopHeight}){
  const brass=new T.MeshStandardMaterial({color:0xffcf83,metalness:.72,roughness:.24,envMap:reflection,envMapIntensity:1.42})
  const fabric=new T.MeshStandardMaterial({map:texture(512,128,c=>{
    c.fillStyle='#fff4dc';c.fillRect(0,0,512,128)
    c.fillStyle='#bc2921'
    for(let i=0;i<512;i+=32)c.fillRect(i,0,16,128)
    const g=c.createLinearGradient(0,0,0,128)
    g.addColorStop(0,'#3d180a88');g.addColorStop(.78,'#ffffff00');g.addColorStop(1,'#53221144')
    c.fillStyle=g;c.fillRect(0,0,512,128)
  }),roughness:.86})
  const shops=[
    ['MADISON   BANK','#203044','#f9df9c'],
    ['WEST   END   BOOKS','#35282b','#f0dca8'],
    ['HUDSON   HOTEL','#07534d','#ffdf94'],
    ['UNION   COFFEE','#25221e','#fff2d0'],
    ['LEXINGTON','#154044','#f9e2b7']
  ].map(([label,base,ink])=>new T.MeshBasicMaterial({toneMapped:false,map:texture(1024,128,(c,w,h)=>{
    c.fillStyle=base;c.fillRect(0,0,w,h)
    const gloss=c.createLinearGradient(0,0,0,h)
    gloss.addColorStop(0,'#08090c77');gloss.addColorStop(.42,'#ffffff15');gloss.addColorStop(1,'#06040b66')
    c.fillStyle=gloss;c.fillRect(0,0,w,h)
    c.fillStyle=ink;c.strokeStyle=ink;c.lineWidth=2
    for(const y of [10,116])c.fillRect(16,y,w-32,2)
    for(const x of [91,w-91]){
      c.fillRect(x-55,63,110,2)
      c.save();c.translate(x,64);c.rotate(Math.PI/4);c.fillRect(-9,-9,18,18);c.restore()
    }
    c.font=label.includes('COFFEE')?'bold 67px Arial':'72px Georgia, serif'
    c.textAlign='center';c.textBaseline='middle';c.shadowOffsetY=4;c.shadowBlur=5;c.shadowColor='#000'
    c.fillText(label,512,68,660)
  })}))
  return function frontage(x,z,width,depth,style){
    const cafe=style===3,grand=style===2||style===4
    for(let face=0;face<4;face++){
      const angle=face*Math.PI/2,s=Math.round(Math.sin(angle)),c=Math.round(Math.cos(angle))
      const span=(s?depth:width)/3,edge=(s?width:depth)/2
      for(let i=-1;i<=1;i++){
        const cx=x+c*i*span+s*edge,cz=z-s*i*span+c*edge
        const length=grand&&!i?1.96:cafe?1.34:.82
        const items=[]
        function at(m,u,y,v,w,h,d,color=0xffffff,g){
          const e=place(m,cx+c*u+s*v,y,cz-s*u+c*v,w,h,d,color,g,angle)
          items.push(e)
          return e
        }
        const dark=grand?0x154643:0x322d2d
        const signY=shopHeight-.43
        at(trim,0,signY,.19,span,.73,.44,dark)
        if(!i)at(shops[style],0,signY,grand?length+.025:.421,Math.min(7,span-.22),.78,1,0xffffff,plane)
        if(grand&&!i)at(trim,0,signY-.01,length/2,span,.82,length,dark)
        if(cafe){
          const e=at(fabric,0,shopHeight-1.16,length/2,1,1,1)
          e[0].multiply(new T.Matrix4().makeRotationX(.43)).scale(new T.Vector3(span,.09,1.5))
          e[2].copy(e[0])
          at(fabric,0,shopHeight-1.57,length,span,.24,.08)
        }else{
          at(trim,0,shopHeight-.94,length/2,span,.18,length,0x232426)
          at(brass,0,shopHeight-.86,length,span,.06,.095)
          if(grand&&!i)at(brass,0,shopHeight-.03,length,span,.06,.12)
          for(let j=-2;j<=2;j++)at(lit,j*span*.19,shopHeight-1.05,length*.69,.35,.056,.31,0xffd18b)
        }
        const bottom=shopHeight-(cafe?1.69:1.08)
        if(s)fixture('steel',cx+s*length/2,bottom,cz,length,shopHeight-bottom,span,...items)
        else fixture('steel',cx,bottom,cz+c*length/2,span,shopHeight-bottom,length,...items)
      }
    }
  }
}
