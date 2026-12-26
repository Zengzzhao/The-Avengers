// 与雷达共用透明画布和 DPR。刻度跟随航向、俯仰与实际飞行数据。
function drawHelmet(ctx,w,h,yaw,{pitch,blend,speed,altitude,power,charge,damage,locked,auto}) {
  const {PI,cos,sin,round,min,max}=Math;
  const cyan='#a2f4ff', amber='#ffca79', line='#84eaff99', white='#f0ffff';
  const size=min(1.35,max(.72,h/810),w/900), cx=w/2, cy=h/2;
  const stroke=(x,y,endX,endY,color=line,width=1)=>{
    ctx.strokeStyle=color; ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
  };
  function arc(x,y,r,a,b,color,width=1) {
    ctx.lineWidth=width; ctx.strokeStyle=color;
    ctx.beginPath();ctx.arc(x,y,r,a,b);ctx.stroke();
  }
  function label(text,x,y,color=cyan,px=11) {
    ctx.font='600 '+max(9,round(px*size))+'px monospace';
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  ctx.save();
  ctx.globalAlpha=blend;
  ctx.textAlign='center';ctx.textBaseline='middle';
  // 航向带，正北对应出生点朝向。
  const deg=-yaw*180/PI, y0=max(23,h*.047), span=min(w*.165,245*size);
  const heading=((round(deg)%360)+360)%360;
  ctx.fillStyle='#001c2c8c';
  ctx.beginPath();ctx.roundRect(cx-span,y0-16,span*2,34,15);ctx.fill();
  const cardinals=['N','NE','E','SE','S','SW','W','NW'];
  for(let n=Math.ceil((deg-45)/5);n*5<=deg+45;n++) {
    const x=cx+(n*5-deg)/45*span, value=((n*5%360)+360)%360;
    if(Math.abs(x-cx)<31) continue;
    stroke(x,y0+12,x,y0+(n%3?7:3),cyan);
    if(!(n%3)) label(cardinals[value/45]||value,x,y0-5,white);
  }
  stroke(cx-26,y0+13,cx+26,y0+13,amber,2);
  label(String(heading).padStart(3,'0')+'°',cx,y0,amber,16);
  // 两侧弧形速度表和高度表，显示当前速度和海拔附近的刻度。
  const R=min(w*.27,h*.46);
  for(const side of [-1,1]) {
    ctx.save();
    ctx.translate(side<0 ? 0 : w,cy);
    ctx.scale(-side,1);
    const x=R+10;
    arc(x,0,R,PI-.59,PI+.59,'#00223573',16);
    arc(x,0,R-9,PI-.57,PI+.57,line);
    arc(x,0,R-13,PI-.43,PI+.43,line);
    const ratio=side<0 ? min(1,speed/180) : altitude/200;
    arc(x,0,R,PI-.55,PI-.55+1.1*ratio,auto?amber:cyan,3);
    for(let i=-24;i<=24;i++){
      const a=PI+i*.023;
      const r=R+(i%4?3:7);
      stroke(x+cos(a)*(R-5),sin(a)*(R-5),x+cos(a)*r,sin(a)*r,i%4?line:white);
    }
    ctx.restore();
  }
  // 小型姿态指示器。准星留空，避免挡住远处目标。
  const angle=pitch*180/PI;
  for(const side of [-1,1]){
    const a=side<0 ? PI : 0, r=64*size;
    arc(cx,cy,r,a-.48,a+.48,'#00203388',3);
    arc(cx,cy,r,a-.48,a+.48,locked?amber:line);
    arc(cx,cy,r-4,a-.48,a-.48+.96*charge,amber,3);
    stroke(cx+side*(r-4),cy,cx+side*(r+9),cy,locked?amber:cyan,1.5);
    if(w<740) continue;
    for(let i=Math.ceil((angle-16)/5);i*5<angle+16;i++){
      const y=cy+(angle-i*5)*h*.008;
      const x=cx+side*w*.182;
      stroke(x,y,x+side*(i%2?9:24)*size,y,i===0?cyan:line);
      if(!(i%2)) label(i*5,x+side*38*size,y,white,10);
    }
  }
  // 反应堆充能弧，中心留给武器状态和能量值。
  const radius=min(w*.113,h*.174), py=h+radius*.18;
  arc(cx,py,radius,-2.74,-.4,'#06243991',10);
  arc(cx,py,radius+7,-2.74,-.4,line);
  arc(cx,py,radius,-2.74,-2.74+2.34*power,power<.3?amber:cyan,2.5);
  for(let i=0;i<=48;i++){
    const a=-2.74+i*2.34/48, r=radius+(i%4?2:5);
    stroke(cx+cos(a)*(radius-4),py+sin(a)*(radius-4),cx+cos(a)*r,py+sin(a)*r,i/48<power?cyan:line);
  }
  if(damage>.03) {
    ctx.globalAlpha=damage;
    arc(cx,cy,84*size,-2.22,-.92,'#ff724c',3);
  }
  ctx.restore();
}
