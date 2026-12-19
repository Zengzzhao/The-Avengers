// 依照提供的步兵、双翼战车和巨兽图，分别制作可合批的装甲和可活动的脊节。
function buildInvaders({T,paint,panels,group,shell,plate,oval,strut,glow,mirror,bake,purple,unlit}) {
  const metal=paint(0x9c9184), edge=paint(0xe7d7be), bone=paint(0xbaa16b);
  const muscle=paint(0x3e384a), dark=paint(0x211e2d), plasma=unlit(0xc765ff);
  for(const m of [metal,edge,bone,muscle,dark]) panels.add(m);
  function soldier(air) {
    const g=new T.Group(), body=group(g,0,air ? .48 : 0,air?-.38:0);
    shell(body,muscle,[[.78,.23,.16],[1.1,.25,.18],[1.5,.45,.26],[1.67,.27,.17]],.82,12);
    shell(body,dark,[[1.59,.12,.14],[1.83,.225,.214],[2.05,.19,.187],[2.2,.046,.081,-.105]],.78,12);
    plate(body,metal,mirror([[0,2.22,-.01],[.15,2.085,.14],[.13,1.97,.227],[0,1.902,.27]]));
    for (const s of [-1,1]) {
      // 眼窝、外翻颧骨与面罩上的竖向呼吸孔
      plate(body,edge,[[.05,1.91,.255],[.23,2.055,.14],[.205,1.785,.176],[.065,1.675,.24],[.12,1.819,.235]],s);
      plate(body,plasma,[[.024,1.898,.262],[.17,1.957,.228],[.11,1.889,.25],[.046,1.87,.267]],s);
      strut(body,bone,[s*.19,1.91,.08],[s*.34,1.52,-.05],.044);
      for(let i=0;i<3;i++) strut(body,metal,[s*(.02+i*.034),1.844,.251],[s*(.02+i*.023),1.7,.24],.009);
      plate(body,edge,[[.012,1.54,.273],[.41,1.65,.167],[.388,1.376,.222],[.135,1.28,.265],[.018,1.407,.295]],s);
      plate(body,metal,[[.268,1.624,.238],[.429,1.827,.16],[.677,1.648,.062],[.524,1.416,.16]],s);
      strut(body,bone,[s*.31,1.65,.19],[s*.44,1.806,.17],.035);
      for(let i=0;i<4;i++) {
        const y=1.26-i*.098;
        strut(body,i%2?metal:bone,[s*.024,y-.065,.205],[s*.256,y+.05,.119],.042);
      }
      const z=s>0 ? .45 : .04;
      oval(body,metal,s*.46,1.557,.012,.198,.188,.208);
      oval(body,dark,s*.492,1.531,.148,.113,.119,.089);
      for(let i=0;i<4;i++) {
        const y=1.596-i*.045;
        strut(body,i%2?metal:plasma,[s*.441,y,.23],[s*.539,y+.02,.22],.01);
      }
      strut(body,muscle,[s*.445,1.545,0],[s*.53,1.196,.08],.13);
      strut(body,metal,[s*.53,1.196,.08],[s*.46,.94,z],.142);
      oval(body,dark,s*.46,.96,z,.099,.122,.113);
      for(let i=0;i<3;i++) {
        const y=.94+i*.068;
        strut(body,bone,[s*.37,y,z+.068-i*z*.214],[s*.54,y-.016,z+.083-i*z*.22],.021);
      }
      const leg=group(g,s*.14,body.position.y+.938,body.position.z);
      leg.name=s>0?'right':'left';
      strut(leg,muscle,[0,0,0],[s*.077,-.478,.059],.142);
      plate(leg,metal,[[.063,-.052,.146],[.255,-.101,.124],[.273,-.374,.184],[.14,-.473,.161]],s).position.x=-s*.14;
      strut(leg,dark,[s*.077,-.458,.059],[s*.11,-.858,0],.114);
      oval(leg,bone,s*.089,-.483,.126,.111,.144,.074);
      plate(leg,metal,[[.021,-.56,.19],[.203,-.52,.161],[.171,-.854,.13],[.087,-.816,.144]],s);
      oval(leg,dark,s*.115,-.837,.078,.147,.105,.243);
      bake(leg);
    }
    strut(body,dark,[.46,.99,.22],[.46,1.18,1.01],.118);
    for(const s of [-1,1]) strut(body,bone,[.46+s*.1,.97,.31],[.46+s*.08,1.21,1.14],.046);
    for(let i=0;i<6;i++) {
      const y=1.01+i*.034,z=.38+i*.126;
      strut(body,i%2?metal:plasma,[.46,y,z],[.46,y+.022,z+.068],.136-i*.006);
    }
    oval(body,purple,.46,1.18,1.04,.08,.08,.17);
    glow(body,0xa432ff,.46,1.18,1.07,1.1,.86);
    glow(body,0xa636ff,0,1.9,.29,.74,.33);
    bake(body);
    if(air) {
      const hull=group(g);
      hull.name='hull';
      shell(hull,dark,[[-.38,.29,1.19],[.05,.91,1.67],[.47,.61,1.24]],.8,12);
      for(const s of [-1,1]) {
        const wing=oval(hull,metal,s*1.02,.16,.13,.48,.38,1.99);
        wing.rotation.y=-s*.26;
        strut(hull,edge,[s*1.66,.32,-1.62],[s*.67,.34,1.84],.103);
        plate(hull,bone,[[.075,.56,1.65],[.76,1.16,.22],[1.67,.75,-.54],[1.28,.02,.82],[.24,-.18,1.87]],s);
        for(let i=0;i<4;i++) oval(hull,plasma,s*(.45+i*.237),.46+i*.119,1.47-i*.359,.109,.069,.21);
        strut(hull,dark,[s*.48,-.15,.3],[s*.41,-.23,2.37],.125);
        oval(hull,purple,s*.41,-.23,2.37,.095,.09,.12);
        glow(hull,0xa337ff,s*.41,-.23,2.4,1.65);
        glow(hull,0xb94aff,s*1.42,.09,-1.68,2.8,1.56);
      }
      bake(hull);
    }
    return g;
  }

  function leviathan() {
    const g=new T.Group();
    const head=group(g);
    oval(head,muscle,0,.45,.16,2.93,2.39,3.34);
    shell(head,metal,[[.28,2.85,2.94,.4],[1.6,3.17,3.21,.16],[2.68,2.71,2.56,-.2],[3.36,.46,1.14,-.77]],.65,12);
    oval(head,dark,0,-.61,2.67,2.26,1.44,1.15);
    plate(head,bone,mirror([[0,3.47,-1],[2.47,2.23,.72],[3.05,.164,1.54],[1.52,.32,3.84],[0,.79,4.52]]));
    for(const s of [-1,1]) {
      plate(head,bone,[[0,3.51,1.08],[1.93,2.95,1.83],[2.73,1.54,2.72],[1.71,.73,3.97],[.26,1.19,4.51]],s);
      plate(head,dark,[[.31,2.97,2.32],[1.6,2.59,2.48],[1.83,1.61,3.58],[.97,1.82,3.66]],s);
      plate(head,edge,[[.06,3.63,1.21],[.57,3.2,2.13],[.82,1.93,3.73],[0,.65,4.78]],s);
      plate(head,metal,[[2.61,2.51,1.99],[3.71,3.44,-1.36],[3.15,.26,1.36],[2.14,-.57,3.28]],s);
      for(let j=0;j<3;j++) {
        strut(head,bone,[s*(2.57+.19*j),1.05-j*.45,1.93],[s*(3.64+.13*j),1.47-j*.49,-1.67],.192);
        strut(head,metal,[s*(1.67+.37*j),2.93-j*.17,.75],[s*(2.21+j*.41),4.26-j*.38,-1.21],.157);
      }
      strut(head,edge,[s*.21,3.17,1.64],[s*1.34,.58,4.02],.13);
      strut(head,bone,[s*2.61,.46,1.74],[s*1.65,-2.27,3.8],.314);
      strut(head,metal,[s*1.66,-2.1,3.61],[s*.02,-1.92,3.98],.233);
      oval(head,plasma,s*1.88,.43,3.4,.39,.14,.33);
      glow(head,0xb57aff,s*1.88,.43,3.65,2.63);
      for(let i=0;i<8;i++) {
        const x=s*(.11+i*.193), z=4.13-i*.058;
        strut(head,edge,[x,.86,z],[x*.94,-.21-i%2*.37,z-.17],.076);
        strut(head,metal,[x,-1.97,z-.06],[x,-1.31+i%2*.25,z-.18],.061);
      }
    }
    bake(head);
    const joints=[];
    for(let i=0;i<12;i++) {
      const seg=group(g,0,0,-2.38*(i+1)), size=1-i*.061;
      joints.push(seg);
      oval(seg,muscle,0,0,0,2.48,2.38,2.04);
      oval(seg,metal,0,1.36,0,2.68,1.39,1.82);
      for (const s of [-1,1]) {
        strut(seg,bone,[0,2.88,.5],[s*2.69,1.22,.59],.31);
        strut(seg,edge,[s*2.69,1.22,.59],[s*2.03,-1.64,-.06],.18);
        strut(seg,bone,[s*2.03,-1.64,-.06],[s*.52,-2.83,-.63],.14);
        strut(seg,plasma,[s*2.49,.83,-.34],[s*2.29,-.39,-.48],.077);
        const span=i<3?7.6-i*.54:4.45;
        plate(seg,bone,[[1.6,1.42,.53],[span,.34,-2.88],[span*.65,-.42,-1.2],[1.89,-.86,.22]],s);
        strut(seg,edge,[s*1.91,1.39,.51],[s*span,.34,-2.88],.091);
        strut(seg,dark,[s*2.15,1.05,.3],[s*span*.73,.24,-1.47],.102);
        strut(seg,bone,[s*2.2,-.11,-.37],[s*span*.7,-1.35,-1.83],.099);
        strut(seg,metal,[s*1.21,1.98,-.18],[s*1.59,3.84,-1.47],.204);
      }
      bake(seg);
      seg.scale.setScalar(size);
    }
    return {g,joints};
  }
  return {foot:soldier(false),chariot:soldier(true),beast:leviathan()};
}
