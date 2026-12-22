import { V } from './building.js?v=2';
const T = window.THREE;
// Ballistics, turbulent advection, emissive cooling and optical depth on GPU.
export function effects(scene, camera, cfg) {
  const count = 2048,
    g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry());
  g.instanceCount = count;
  const streams = ['originTime', 'velocityLife', 'params'].map((name) => {
    const a = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4);
    a.setUsage(T.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  });
  const noise = new T.DataTexture(
    Uint8Array.from({ length: 65536 }, () => Math.random() * 256),
    256,
    256,
    T.RedFormat,
  );
  noise.wrapS = noise.wrapT = T.RepeatWrapping;
  noise.minFilter = noise.magFilter = T.LinearFilter;
  noise.needsUpdate = true;
  const clock = { value: 0 };
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { clock, grain: { value: noise } },
    vertexShader: `
 attribute vec4 originTime, velocityLife, params;
 uniform float clock;
 varying vec2 st;
 varying vec4 data;
 void main(){
 float age=clock-originTime.w,life=velocityLife.w;
 if(life<=age||age<0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 float t=age/life,k=params.y,seed=params.z;
 bool chip=k>2.5&&k<6.5;
 vec3 p=originTime.xyz+velocityLife.xyz*(chip?age:(1.-exp(-age*1.8))*.55);
 if(chip){p.y-=4.905*age*age;if(p.y<.12){gl_Position=vec4(2.,2.,2.,1.);return;}}
 else if(k>6.5){p.y+=age*params.w;p.x+=age*(k==8.?.52:.09);}
 else if(k<1.5){p.y+=age*params.w;p.x+=age*.74+sin(seed+age)*age*.42;}
 vec4 pos=viewMatrix*vec4(p,1.);
 if(!chip&&-pos.z<2.5){gl_Position=vec4(2.,2.,2.,1.);return;}
 float a=seed+age*(chip?6.:.32);
 vec2 offset=mat2(cos(a),-sin(a),sin(a),cos(a))*position.xy;
 float size=params.x*(chip?1.:k>1.5?sqrt(t):.27+1.36*sqrt(t));
 if(k==4.)offset.y*=.13;
 if(k==6.){
   vec2 flow=(mat3(viewMatrix)*(velocityLife.xyz-vec3(0.,9.81*age,0.))).xy;
   vec2 along=flow/max(.001,length(flow));
   offset=mat2(along.y,-along.x,along.x,along.y)*vec2(position.x,position.y*(1.+.54*length(flow)));
   size*=1.+.46*t;
 }
 if(k>=7.)size=params.x*(.43+sqrt(t));
 if(k==9.)offset=position.xy*vec2(1.,1.72);
 pos.xy+=offset*size;
 gl_Position=projectionMatrix*pos;
 st=uv*2.-1.;data=vec4(t,k,seed,k>=6.?smoothstep(.55,2.8,-pos.z):smoothstep(2.5,10.,-pos.z));
 }`,
    fragmentShader: `
 varying vec2 st;
 varying vec4 data;
 uniform sampler2D grain;
 float n(vec2 p){return texture2D(grain,p/256.).r;}
 float cloud(vec2 p){
 float v=.49*n(p);p=p*2.13+17.;
 v+=.26*n(p);p=p*2.09+35.;v+=.15*n(p)+.1*n(p*2.21);
 return v;
 }
 void main(){
 float t=data.x,k=data.y,f=1.-t;
 vec3 col;float alpha;
 if(k==6.){
 float r=dot(st,st);
 if(r>1.)discard;
 float glow=(1.-r)*(.66+.34*sin(data.z));
 col=mix(vec3(.21,.53,.73),vec3(1.5,2.,2.4),glow);
 alpha=(1.-r)*.76;
 }else if(k>6.5){
 float r=length(st);
 if(r>1.)discard;
 float w=cloud(st*3.2+vec2(data.z,-t*3.8));
 float d=1.-r+(w-.52)*1.15;
 alpha=smoothstep(.03,.6,d)*f;
 if(k==9.){
 float flame=clamp(d+.28-.57*t-.23*st.y,0.,1.);
 col=mix(vec3(1.24,.044,.002),vec3(6.,1.01,.027),flame);
 col+=vec3(2.,3.4,1.16)*pow(flame,5.);
 alpha*=1.26;
 }else{
 col=k==7.?vec3(.54,.82,1.08):vec3(.053,.043,.042)*(.5+w);
 alpha*=k==7.?.4:.61;
 }
 }else if(k>2.5){
 if(st.x+.42*st.y>.63||st.y-.46*st.x>.52||st.x+st.y<-.93)discard;
 col=k==4.?vec3(6.,1.7,.24)*f:k==5.?vec3(.56,.85,1.2):vec3(.13,.105,.086);
 alpha=min(1.,f*3.);
 }else{
 float r=length(st);
 if(r>1.)discard;
 vec2 p=st*2.55+data.z;
 float v=cloud(p+vec2(0.,-t*2.));
 float d=1.-r+.93*(v-.53);
 if(k>1.5){
 alpha=exp(-abs(r-.84+.06*v)*32.)*f*f*.72;col=vec3(2.,1.44,.88);
 }else{
 float light=clamp(.48+st.y*.24+st.x*.16+2.6*(v-cloud(p+vec2(.13,.23)-vec2(0.,t*2.))),.0,1.);
 col=mix(vec3(.075,.067,.064),vec3(.72,.61,.49),light)*(.78+.32*v);
 alpha=smoothstep(.0,.52,d)*f*min(1.,f*3.)*.46;
 if(k>.5){
 float heat=smoothstep(.14,.86,d-.49*t)*f*f;
 col=mix(col*.25,vec3(9.,1.55,.095)+vec3(5.,7.,3.)*heat*heat,heat);
 alpha=min(1.,alpha*1.58);
 }
 }
 }
 gl_FragColor=vec4(col,alpha*data.w);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  const mesh = new T.Mesh(g, shader);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  scene.add(mesh);
  const light = new T.PointLight(0xffad61, 0, 26);
  scene.add(light);
  const heat = new T.Vector4(),
    ends = new Float32Array(count);
  let cursor = 0,
    dirty = false,
    plumes = 0;
  const random = Math.random;
  function emit(p, v, life, size, kind, lift, age = 0) {
    const i = cursor++ % count;
    streams[0].setXYZW(i, p.x, p.y, p.z, clock.value - age);
    streams[1].setXYZW(i, v.x, v.y, v.z, life);
    streams[2].setXYZW(i, size, kind, random() * 200, lift);
    ends[i] = clock.value + life - age;
    dirty = true;
  }
  const haze = new T.Vector4();
  // A bounded list of emitters shares the impact ring buffer. Velocity and
  // gravity run in the vertex shader even when simulation steps are skipped.
  const fires = [],
    jets = [],
    source = V(),
    velocity = V();
  function sustain(dt) {
    let nearest = Infinity;
    for (const list of [jets, fires])
      for (let i = list.length - 1; i >= 0; i--) {
        const e = list[i],
          water = list === jets;
        e.left -= dt;
        if (e.left <= 0) {
          list.splice(i, 1);
          continue;
        }
        if (e.anchor) {
          if (e.anchor.col || e.anchor.group) e.p.copy(e.anchor.p).add(e.offset);
          else {
            e.anchor = null;
            e.p.y = 0.22;
          }
        }
        const d = e.p.distanceToSquared(camera.position);
        if (d > 160 * 160) continue;
        const fade = Math.min(1, e.left / 2);
        if (!water && d < nearest && light.intensity < 94) {
          nearest = d;
          light.position.copy(e.p);
          light.position.y += 0.64;
          light.color.setHex(0xff7827);
          light.intensity = (65 + 22 * Math.sin(clock.value * 23)) * fade;
        }
        const rate = (water ? 86 : 23) * (d > 3600 ? 0.42 : 1) * Math.min(1, api.scale * 1.4);
        e.pending += dt * rate;
        while (e.pending >= 1) {
          const lag = --e.pending / rate;
          const a = random() * 6.283,
            r = random();
          source.copy(e.p);
          if (water) {
            const speed = (10.8 + random() * 1.75) * Math.sqrt(fade);
            const spread = 0.07 + 0.38 * r;
            velocity.set(Math.cos(a) * spread, speed, Math.sin(a) * spread);
            emit(source, velocity, (2 * speed) / 9.81 + 0.02, 0.105 + 0.09 * r, 6, 0, lag);
            if (r < 0.6) {
              velocity.multiplyScalar(0.55).setY(speed * (0.5 + 0.52 * r));
              velocity.x += Math.cos(a) * 1.23;
              velocity.z += Math.sin(a) * 1.23;
              emit(source, velocity, 2.55, 0.041, 6, 0, lag);
            }
            if (r < 0.22)
              emit(source, velocity.set(Math.cos(a) * 2, 0, Math.sin(a) * 2), 1.4, 1.58, 7, 0.74, lag);
          } else {
            const size = e.scale * fade;
            source.x += Math.cos(a) * r * size * 0.72;
            source.z += Math.sin(a) * r * size * 0.72;
            velocity.set(0.32 * Math.cos(a), 0, 0.32 * Math.sin(a));
            emit(source, velocity, 0.63 + r * 0.42, size * (0.9 + random() * 0.6), 9, 2.56 * size, lag);
            if (r < 0.36) {
              source.y += size * 1.36;
              emit(source, velocity, 3.1, 2.7 * size, 8, 1.8, lag);
              emit(source, velocity.set(Math.cos(a), 6 + random() * 3, Math.sin(a)), 1.12, 0.093, 4, 0, lag);
            }
          }
        }
      }
  }
  const api = {
    fires,
    jets,
    jet(p) {
      if (jets.length >= 4) jets.shift();
      jets.push({ p, left: 18, pending: 1 });
    },
    ignite(p, scale, anchor) {
      const old = fires.find((e) => e.p.distanceToSquared(p) < 3);
      if (old) {
        old.left = 12;
        return;
      }
      if (fires.length >= 9) fires.shift();
      fires.push({
        p: p.clone(),
        anchor,
        offset: anchor ? p.clone().sub(anchor.p) : null,
        left: 12,
        scale,
        pending: 1,
      });
    },
    heat,
    haze,
    particles: 0,
    scale: 1,
    burst(p, dir, energy, kind = 'blast') {
      const power = Math.min(2.4, Math.sqrt(energy / 170)),
        blast = kind === 'blast' || kind === 'beam',
        low = p.y < 3;
      if (!power || camera.position.distanceTo(p) > 210) return;
      const distance = camera.position.distanceTo(p);
      const amount = power * api.scale * cfg.quality * 0.5;
      if (!blast && distance > 100) return;
      const opacityBudget = blast ? 1 : Math.max(0.12, 1 - api.particles / 1200);
      // Many contacts in one step would otherwise stack dozens of full-screen clouds.
      const quota = Math.max(0, Math.round(22 * cfg.quality * api.scale) - plumes);
      const dust = Math.min(blast ? Infinity : quota, amount * cfg.dust * (blast ? 10 : 6) * opacityBudget);
      if (!blast && random() > opacityBudget) return;
      if (dust > 0 && power > haze.w * 0.7) haze.set(p.x, p.y, p.z, power);
      if (blast) {
        light.color.set(kind === 'beam' ? 0x9aefff : 0xffab5b);
        light.position.copy(p).addScaledVector(dir, -1.8);
        light.intensity = 1050 * power;
        heat.set(p.x, p.y, p.z, 1);
        emit(p, V(), 0.45, 13 * power, 2, 0);
      }
      plumes += Math.ceil(dust);
      for (let i = 0; i < Math.ceil(dust); i++) {
        const angle = i * 2.4 + random(),
          r = (low ? 17 : 9) * power * random();
        const v = V(Math.cos(angle) * r, random() * (low ? 3 : 6), Math.sin(angle) * r).addScaledVector(
          dir,
          blast ? -3 : 1,
        );
        const fire = blast && i % 3 === 0;
        emit(
          p,
          v,
          fire ? 0.53 + random() * 0.55 : 2.6 + random() * 3,
          power * (fire ? 4 : 4 + random() * 5),
          fire ? 1 : 0,
          low ? 0.26 : 0.95,
        );
      }
      for (let i = 0; i < amount * (blast ? 64 : 25); i++) {
        const v = V(random() - 0.5, random() - 0.28, random() - 0.5)
          .multiplyScalar(18 * power)
          .addScaledVector(dir, (i % 3 ? 1 : -1) * power * 7);
        emit(
          p,
          v,
          0.6 + random() * 1.4,
          (0.055 + random() * 0.19) * power,
          blast && i % 3 === 0 ? 4 : i % 4 ? 3 : 5,
          0,
        );
      }
    },
    update(dt) {
      clock.value += dt;
      light.intensity *= Math.exp(-dt * 12);
      sustain(dt);
      heat.w *= Math.exp(-dt * 5);
      haze.w *= Math.exp(-dt * 0.94);
      api.particles = 0;
      plumes = 0;
      g.instanceCount = Math.min(count, cursor);
      for (let i = 0; i < g.instanceCount; i++) if (ends[i] > clock.value) api.particles++;
      if (!api.particles) cursor = 0;
      mesh.visible = api.particles > 0;
      if (dirty) for (const a of streams) a.needsUpdate = true;
      dirty = false;
    },
    reset() {
      fires.length = jets.length = 0;
      cursor = plumes = 0;
      ends.fill(0);
      streams[1].array.fill(0);
      dirty = true;
      api.particles = light.intensity = heat.w = haze.w = 0;
      mesh.visible = false;
    },
  };
  return api;
}
