// Distant blocks are cutouts in a single atlas. World-space anchors keep
// parallax during flight without adding rooms, roof meshes or shadow casters.
function skyline(T, random) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const c = canvas.getContext('2d');
  let seed = 473;
  const noise = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 16; i++) {
    c.save();
    c.translate(i * 128, 0);
    const landmark = i >= 14, glass = i % 3 === 0;
    const palette = ['#8197ab','#ae9984','#959aa0','#937d72','#beb5a8'];
    const rim = 0.18 + noise() * 0.22;
    const tiers = landmark ? [0,204,300,390,432,462] : i<5 ? [0] : [0,370,435];
    const roof = landmark ? 470 : 494;
    for (let j=0; j<tiers.length; j++) {
      const w = 118 * Math.pow(landmark ? .7 : .81,j);
      const left = 64-w/2, y = 512-(tiers[j+1] || roof), h = 512-y-tiers[j];
      c.fillStyle = palette[i%5];
      c.fillRect(left,y,w,h);
      const count = Math.max(2,Math.round(w/(glass ? 7 : 10)));
      const step = w/count;
      const pitch = landmark ? 10 : i<5 ? 21 : 16;
      for (let v=y+6; v<y+h-pitch*.6; v+=pitch) {
        for (let k=0;k<count;k++) {
          const b = noise();
          c.fillStyle = b<.055 ? '#f4dba3' : b<.42 ? '#374255' : b<.8 ? '#536375' : '#8795a4';
          c.fillRect(left+k*step+1,v,step*(glass ? .84 : .61),pitch*(glass ? .85 : .62));
        }
      }
      c.fillStyle='#14213566';
      c.fillRect(left+w*(1-rim),y,w*rim,h);
      c.fillRect(left,y+2,w,4);
      c.fillStyle='#d1c3ad';
      c.fillRect(left-1,y,w+2,2);
    }
    c.fillStyle='#706f71';
    c.fillRect(58,512-roof-7,14,7);
    c.fillRect(63,landmark ? 2 : 7,2,512-roof);
    c.restore();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const points=[], uv=[], indices=[];
  function block(x,z,w,h,tile) {
    const n = points.length/3;
    // Face the playable district. Keep all four vertices at fixed positions
    // so the silhouette never rotates when the camera passes a corner.
    const half=w*.62/Math.hypot(x,z), dx=-z*half, dz=x*half;
    points.push(x-dx,-1,z-dz,x+dx,-1,z+dz,x+dx,h,z+dz,x-dx,h,z-dz);
    const u=(tile+.015)/16, v=(tile+.985)/16;
    uv.push(u,0,v,0,v,1,u,1);
    indices.push(n,n+1,n+2,n,n+2,n+3);
  }
  for (let i=0; i<245; i++) {
    const a=random()*Math.PI*2, r=304+random()*275;
    const x=Math.sin(a)*r, z=Math.cos(a)*r;
    if ((Math.abs(x)<297 && Math.abs(z)<297) || (z<0 && Math.abs(x)<40)) continue;
    const w=18+random()*20,d=18+random()*23,h=12+random()**2*63,style=Math.floor(random()*5);
    const tiered=i%3!==1;
    block(x,z,(w+d)/2,h+(tiered?21:0),tiered ? 5+(style+i)%9 : style);
  }
  for (let i=-18;i<=18;i++) block(i*31,-620+38*Math.sin(i),33,45+17*(1+Math.sin(9.97*i)),2);
  block(-24,-365,45,193,14);
  block(235,357,45,201,15);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(points,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  const material=new T.MeshBasicMaterial({map,alphaTest:.44,side:T.DoubleSide});
  const group=new T.Mesh(g,material);
  group.name='Skyline';
  group.renderOrder=50;
  return group;
}
