// 可实时切换的曼哈顿氛围预设（晴朗午后 / 落日黄昏 / 雨夜霓虹 / 黎明蓝调）
// 含定制天空球 Shader、湿滑路面动态调控、霓虹看板、井盖蒸汽、雨丝粒子与零依赖半分辨率辉光（Bloom）。
function createAtmosphere({ T, renderer, scene, sceneRoot, camera, sun, fill, hemi, street, blocks, texture, glowMap, cloudNoise }) {
  const { sin, cos, max, min, abs, floor } = Math;

  const PRESETS = {
    sunset: {
      id: 'sunset',
      label: '落日黄昏',
      sunDir: new T.Vector3(0.28, 0.22, -0.93).normalize(),
      daylight: new T.Vector3(0.32, 0.42, -0.85).normalize(),
      sunColor: 0xffc387, sunIntensity: 4.1,
      fillColor: 0x8ea9dc, fillIntensity: 0.62,
      hemiSky: 0xdca58d, hemiGround: 0x3b3556, hemiIntensity: 0.88,
      fogColor: 0xc28a74, fogDensity: 0.0038,
      exposure: 1.06,
      horizon: [0.98, 0.62, 0.42],
      horizonSun: [1.18, 0.72, 0.36],
      midSky: [0.46, 0.38, 0.56],
      zenith: [0.11, 0.14, 0.30],
      groundHaze: [0.52, 0.36, 0.34],
      cloudTint: [1.05, 0.72, 0.50],
      cloudShade: [0.30, 0.24, 0.38],
      sunHaloColor: [1.0, 0.48, 0.16],
      sunDiskColor: [1.0, 0.88, 0.62],
      sunDiskAmt: 1.0,
      starAmt: 0.0,
      streetRough: 0.62,
      streetMetal: 0.22,
      streetEnv: 0.68,
      neonIntensity: 0.65,
      steamOpacity: 0.22,
      rainAmt: 0.0,
      bloomThreshold: 1.02,
      bloomStrength: 0.18,
      windowMood: 0.48,
      forcePuddles: false
    },
    rain: {
      id: 'rain',
      label: '雨夜霓虹',
      sunDir: new T.Vector3(-0.32, 0.36, -0.88).normalize(),
      daylight: new T.Vector3(-0.24, 0.58, -0.78).normalize(),
      sunColor: 0x7cb8ff, sunIntensity: 1.75,
      fillColor: 0xff5a8a, fillIntensity: 0.55,
      hemiSky: 0x2f4d86, hemiGround: 0x1a1529, hemiIntensity: 0.78,
      fogColor: 0x131d36, fogDensity: 0.0054,
      exposure: 1.18,
      horizon: [0.14, 0.16, 0.30],
      horizonSun: [0.34, 0.20, 0.44],
      midSky: [0.06, 0.09, 0.20],
      zenith: [0.015, 0.025, 0.07],
      groundHaze: [0.09, 0.11, 0.22],
      cloudTint: [0.24, 0.28, 0.46],
      cloudShade: [0.05, 0.07, 0.15],
      sunHaloColor: [0.42, 0.62, 1.0],
      sunDiskColor: [0.85, 0.92, 1.0],
      sunDiskAmt: 0.22,
      starAmt: 0.0,
      streetRough: 0.22,
      streetMetal: 0.42,
      streetEnv: 1.32,
      neonIntensity: 1.48,
      steamOpacity: 0.46,
      rainAmt: 1.0,
      bloomThreshold: 0.85,
      bloomStrength: 0.34,
      windowMood: 1.0,
      forcePuddles: true
    },
    dawn: {
      id: 'dawn',
      label: '黎明蓝调',
      sunDir: new T.Vector3(-0.42, 0.16, -0.89).normalize(),
      daylight: new T.Vector3(-0.34, 0.48, -0.81).normalize(),
      sunColor: 0xffe4c4, sunIntensity: 2.85,
      fillColor: 0x8ab8ff, fillIntensity: 0.72,
      hemiSky: 0x7d9fd1, hemiGround: 0x262d42, hemiIntensity: 0.96,
      fogColor: 0x5c7599, fogDensity: 0.0044,
      exposure: 1.08,
      horizon: [0.58, 0.66, 0.80],
      horizonSun: [0.95, 0.76, 0.66],
      midSky: [0.24, 0.34, 0.58],
      zenith: [0.06, 0.11, 0.26],
      groundHaze: [0.24, 0.31, 0.44],
      cloudTint: [0.76, 0.78, 0.88],
      cloudShade: [0.16, 0.22, 0.38],
      sunHaloColor: [0.95, 0.72, 0.56],
      sunDiskColor: [1.0, 0.95, 0.86],
      sunDiskAmt: 0.68,
      starAmt: 0.42,
      streetRough: 0.44,
      streetMetal: 0.26,
      streetEnv: 0.88,
      neonIntensity: 0.88,
      steamOpacity: 0.34,
      rainAmt: 0.0,
      bloomThreshold: 0.95,
      bloomStrength: 0.22,
      windowMood: 0.65,
      forcePuddles: false
    }
  };
  PRESETS.day = {
    ...PRESETS.sunset,id:'day',label:'晴朗午后',
    daylight:new T.Vector3(-.46,.81,.38).normalize(),
    sunDir:new T.Vector3(-.46,.81,.38).normalize(),
    sunColor:0xffedd4,sunIntensity:3.58,fillColor:0xd6e7ff,fillIntensity:.94,
    hemiSky:0xc8ddff,hemiGround:0x948374,hemiIntensity:1.34,
    fogColor:0xb3ccdf,fogDensity:.0031,exposure:1.1,
    horizon:[.78,.86,.96],horizonSun:[1.,.91,.79],midSky:[.22,.48,.86],zenith:[.063,.19,.47],
    groundHaze:[.48,.55,.65],cloudTint:[1.,.98,.94],cloudShade:[.61,.7,.84],
    sunHaloColor:[1.,.93,.82],sunDiskColor:[1.,1.,.97],windowMood:.27,
    steamOpacity:.08,streetRough:.53,streetEnv:.84,bloomStrength:.13
  };
  PRESETS.titan = {
    ...PRESETS.sunset,id:'titan',label:'泰坦余烬',
    daylight:new T.Vector3(-.6,.83,.28).normalize(),
    sunDir:new T.Vector3(.39,.295,-1).normalize(),
    sunColor:0xffd39c,sunIntensity:3.95,fillColor:0xbe9aff,fillIntensity:.92,
    hemiSky:0xe6ccff,hemiGround:0x6c426a,hemiIntensity:1.24,
    horizon:[.79,.29,.16],horizonSun:[1.15,.6,.24],midSky:[.21,.066,.32],
    zenith:[.024,.008,.084],cloudTint:[.62,.24,.48],cloudShade:[.125,.043,.22],
    groundHaze:[.52,.19,.31],sunHaloColor:[1.,.46,.14],sunDiskAmt:0,starAmt:1.25,
    fogColor:0x925277,fogDensity:.00172,bloomStrength:.24
  };
  const ORDER = ['day','sunset', 'rain', 'dawn'];

  let currentId = 'day';
  let targetId = 'day';
  let blend = 1;
  let fromState = cloneState(PRESETS.day);
  const liveState = cloneState(PRESETS.day);

  function cloneState(p) {
    return {
      sunDir: p.sunDir.clone(),
      daylight: p.daylight.clone(),
      sunColor: new T.Color(p.sunColor),
      fillColor: new T.Color(p.fillColor),
      hemiSky: new T.Color(p.hemiSky),
      hemiGround: new T.Color(p.hemiGround),
      fogColor: new T.Color(p.fogColor),
      sunIntensity: p.sunIntensity,
      fillIntensity: p.fillIntensity,
      hemiIntensity: p.hemiIntensity,
      fogDensity: p.fogDensity,
      exposure: p.exposure,
      horizon: new T.Vector3(...p.horizon),
      horizonSun: new T.Vector3(...p.horizonSun),
      midSky: new T.Vector3(...p.midSky),
      zenith: new T.Vector3(...p.zenith),
      groundHaze: new T.Vector3(...p.groundHaze),
      cloudTint: new T.Vector3(...p.cloudTint),
      cloudShade: new T.Vector3(...p.cloudShade),
      sunHaloColor: new T.Vector3(...p.sunHaloColor),
      sunDiskColor: new T.Vector3(...p.sunDiskColor),
      sunDiskAmt: p.sunDiskAmt,
      starAmt: p.starAmt,
      streetRough: p.streetRough,
      streetMetal: p.streetMetal,
      streetEnv: p.streetEnv,
      neonIntensity: p.neonIntensity,
      steamOpacity: p.steamOpacity,
      rainAmt: p.rainAmt,
      bloomThreshold: p.bloomThreshold,
      bloomStrength: p.bloomStrength,
      forcePuddles: p.forcePuddles
    };
  }

  // 定制动态天空球 Shader（支持三套预设丝滑过渡）
  const skyUniforms = {
    sunDir: { value: liveState.sunDir.clone() },
    field: { value: cloudNoise },
    time: { value: 0 },
    horizon: { value: liveState.horizon.clone() },
    horizonSun: { value: liveState.horizonSun.clone() },
    midSky: { value: liveState.midSky.clone() },
    zenith: { value: liveState.zenith.clone() },
    groundHaze: { value: liveState.groundHaze.clone() },
    cloudTint: { value: liveState.cloudTint.clone() },
    cloudShade: { value: liveState.cloudShade.clone() },
    sunHaloColor: { value: liveState.sunHaloColor.clone() },
    sunDiskColor: { value: liveState.sunDiskColor.clone() },
    sunDiskAmt: { value: liveState.sunDiskAmt },
    starAmt: { value: liveState.starAmt }
  };

  const sky = new T.Mesh(new T.SphereGeometry(1200, 48, 24), new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      uniform vec3 sunDir, horizon, horizonSun, midSky, zenith, groundHaze;
      uniform vec3 cloudTint, cloudShade, sunHaloColor, sunDiskColor;
      uniform float time, sunDiskAmt, starAmt;
      uniform sampler2D field;
      varying vec3 ray;
      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      void main() {
        vec3 v = normalize(ray);
        float h = max(0., v.y);
        float d = length(v - sunDir);
        float toward = exp(-2.3 * d);
        vec3 baseH = mix(horizon, horizonSun, min(1., toward * 1.45));
        vec3 c = mix(baseH, midSky, 1. - exp(-4.8 * h));
        c = mix(c, zenith, smoothstep(0.24, 0.96, h));

        // 黎明隐约星点
        if (starAmt > 0.01 && h > 0.14) {
          vec2 sp = floor(v.xz / (h + 0.15) * 180.0);
          float st = step(0.9965, hash(sp)) * smoothstep(0.14, 0.55, h);
          c += vec3(0.82, 0.90, 1.0) * st * starAmt * (0.65 + 0.35 * sin(time * 2.5 + sp.x));
        }

        // 缓慢漂移的分形云层
        vec2 drift = vec2(time * 0.0022, time * 0.0009);
        vec2 uv = v.xz / (h + 0.095) * vec2(0.22, 0.24) + drift;
        float n = texture2D(field, uv).r * 0.72 + texture2D(field, uv * 2.6 - drift * 1.4).r * 0.28;
        float clouds = smoothstep(0.36, 0.60, n) * smoothstep(0.004, 0.12, h);
        vec3 litCloud = mix(cloudTint, sunHaloColor * 1.15, toward * 0.65);
        vec3 shade = mix(litCloud, cloudShade, smoothstep(0.45, 0.66, n));
        c = mix(c, shade, clouds * 0.84);

        // 太阳/月晕与柔和光环
        c += sunHaloColor * (0.28 * exp(-5.6 * d) + 0.42 * exp(-18.0 * d)) * (0.45 + 0.55 * sunDiskAmt);
        c += sunDiskColor * (0.55 * exp(-54.0 * d) + 0.98 * (1.0 - smoothstep(0.011, 0.015, d))) * sunDiskAmt;

        if(sunDiskAmt<.01){
          float rim=abs(d-.102);
          vec2 radial=v.xy-sunDir.xy;
          float angle=atan(radial.y,radial.x);
          float corona=.6+.2*sin(angle*31.+time*.37)+.19*cos(angle*13.-time*.28);
          c=mix(vec3(.019,.006,.042)+vec3(.14,.04,.11)*smoothstep(.04,.102,d),c,smoothstep(.10,.104,d));
          c+=vec3(1.,.33,.075)*corona*exp(-rim*76.)*(.69+.31*cos(87.*angle));
          c+=vec3(1.,.48,.13)*(.54*exp(-42.*rim)+2.*exp(-530.*rim));
        }
        c = mix(groundHaze, c, smoothstep(-0.08, 0.04, v.y));
        gl_FragColor = vec4(c, 1.);
      }`
  }));
  sky.renderOrder = 100;
  scene.add(sky);

  // 街景霓虹看板（原创曼哈顿风味发光招牌，雨夜模式格外醒目）
  const neonGroup = new T.Group();
  sceneRoot.add(neonGroup);
  const neonMeshes = [];
  const signDefs = [
    { text: 'DAILY BUGLE', sub: 'NEW YORK EDITION', bg: '#19060d', edge: '#ff3b5c', fg: '#fff1f4' },
    { text: 'OSCORP', sub: 'BIOTECH TOWER', bg: '#051a17', edge: '#2effb8', fg: '#d6fff0' },
    { text: 'MIDTOWN 42', sub: 'SUBWAY EXPRESS', bg: '#071329', edge: '#44c8ff', fg: '#e5f7ff' },
    { text: 'QUEENS DINER', sub: 'OPEN 24 HRS', bg: '#210e04', edge: '#ffaa33', fg: '#fff2d1' },
    { text: 'BROADWAY', sub: 'TONIGHT LIVE', bg: '#1d0524', edge: '#e056ff', fg: '#fae6ff' },
    { text: 'AVENGERS', sub: 'STARK SECTOR', bg: '#091529', edge: '#ffd166', fg: '#fff6da' }
  ];
  const signMats = signDefs.map((d, idx) => {
    const map = texture(256, 80, (ctx, w, h) => {
      ctx.fillStyle = d.bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = d.edge;
      ctx.lineWidth = 4;
      ctx.shadowColor = d.edge;
      ctx.shadowBlur = 11;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = d.fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 27px "Arial Black", Arial, sans-serif';
      ctx.fillText(d.text, w / 2, h * 0.44, w - 24);
      ctx.shadowBlur = 5;
      ctx.fillStyle = d.edge;
      ctx.font = 'bold 11px monospace';
      ctx.fillText(d.sub, w / 2, h * 0.76, w - 30);
    });
    const mat = new T.MeshBasicMaterial({ map, color: 0xffffff, toneMapped: false, transparent: true, opacity: 0.94 });
    return { mat, baseColor: new T.Color(d.edge), phase: idx * 1.7 };
  });

  const neonGlowSprites = [];
  const neonPlane = new T.PlaneGeometry(1, 1);

  let sSeed = 202612;
  const sRand = () => {
    sSeed = (Math.imul(sSeed, 1664525) + 1013904223) >>> 0;
    return sSeed / 4294967296;
  };

  function populateCityProps() {
    // 筛选街区周边真实楼体立面，挂载霓虹巨幕（不遮挡出生点主街视线）
    const tall = blocks.filter(b => b.h >= 24 && b.w >= 4 && b.d >= 4 && Math.hypot(b.x, b.z) > 18 && Math.hypot(b.x, b.z) < 165);
    const usedPos = [];
    for (const b of tall) {
      // 霓虹看板（限制数量，疏密有致）
      if (neonMeshes.length >= 22 || sRand() > 0.56) continue;
      if (usedPos.some(u => Math.hypot(u.x - b.x, u.z - b.z) < 26)) continue;
      usedPos.push({ x: b.x, z: b.z });
      const defIdx = neonMeshes.length % signMats.length;
      const sm = signMats[defIdx];
      // 朝向原点/主街的外立面
      const towardX = -b.x, towardZ = -b.z;
      const onX = abs(towardX) > abs(towardZ);
      const sx = onX ? b.x + Math.sign(towardX) * (b.w + 0.14) : b.x;
      const sz = !onX ? b.z + Math.sign(towardZ) * (b.d + 0.14) : b.z;
      const sy = min(b.h - 4.5, 9.5 + sRand() * 14);
      const signW = min(onX ? b.d * 1.4 : b.w * 1.4, 11.5);
      const signH = signW * 0.31;
      const m = new T.Mesh(neonPlane, sm.mat);
      m.position.set(sx, sy, sz);
      if (onX) m.rotation.y = towardX > 0 ? Math.PI / 2 : -Math.PI / 2;
      else m.rotation.y = towardZ > 0 ? 0 : Math.PI;
      m.scale.set(signW, signH, 1);
      neonGroup.add(m);
      neonMeshes.push({ mesh: m, matIndex: defIdx });
      // 柔光光晕精灵
      const gsp = new T.Sprite(new T.SpriteMaterial({
        map: glowMap, color: sm.baseColor.getHex(), transparent: true, opacity: 0.25,
        depthWrite: false, blending: T.AdditiveBlending, toneMapped: false
      }));
      gsp.position.set(sx + (onX ? Math.sign(towardX) * 0.6 : 0), sy, sz + (!onX ? Math.sign(towardZ) * 0.6 : 0));
      gsp.scale.set(signW * 1.9, signH * 3.2, 1);
      neonGroup.add(gsp);
      (b.owner.lights??=[]).push(m,gsp);
      neonGlowSprites.push({ sp: gsp, ph: sm.phase });
    }
  }
  populateCityProps();

  // 街道井盖上升白蒸汽粒子
  const steamSpots = [
    [-4, -14], [5, -32], [-9, -50], [11, 12], [-6, 26], [38, -10], [-36, -12], [22, -46]
  ];
  const steamMatBase = new T.SpriteMaterial({
    map: glowMap, color: 0xe8f2ff, transparent: true, opacity: 0.22,
    depthWrite: false, fog: true
  });
  const steamPuffs = [];
  for (const [sx, sz] of steamSpots) {
    for (let k = 0; k < 4; k++) {
      const sp = new T.Sprite(steamMatBase);
      sp.position.set(sx, 0.4 + k * 1.1, sz);
      neonGroup.add(sp);
      steamPuffs.push({
        sp, sx, sz,
        life: k / 4,
        speed: 0.22 + sRand() * 0.14,
        driftX: (sRand() - 0.5) * 1.1,
        driftZ: (sRand() - 0.5) * 1.1
      });
    }
  }

  // 天气粒子 1：斜飞雨丝（使用 LineSegments，零贴图采样开销，视效锐利）
  const maxRain = 750;
  const rainPos = new Float32Array(maxRain * 2 * 3);
  const rainSeeds = Array.from({ length: maxRain }, () => ({
    x: (Math.random() - 0.5) * 76,
    y: Math.random() * 44,
    z: (Math.random() - 0.5) * 76,
    sp: 34 + Math.random() * 14,
    len: 1.15 + Math.random() * 0.75
  }));
  const rainGeo = new T.BufferGeometry();
  const rainAttr = new T.BufferAttribute(rainPos, 3);
  rainAttr.setUsage(T.DynamicDrawUsage);
  rainGeo.setAttribute('position', rainAttr);
  const rainMat = new T.LineBasicMaterial({
    color: 0xaad4ff, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending, fog: false
  });
  const rainLines = new T.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  scene.add(rainLines);

  // 零依赖半分辨率辉光（Bloom）后处理管线：提取高亮 → 水平/垂直模糊 → 柔光叠加
  const useFloat = renderer.extensions.has('EXT_color_buffer_float');
  const rtType = useFloat ? T.HalfFloatType : T.UnsignedByteType;
  let bloomW = 2, bloomH = 2;
  const mainRT = new T.WebGLRenderTarget(4, 4, { type: rtType, samples: 0 });
  mainRT.depthTexture=new T.DepthTexture(4,4);
  const previousVP=new T.Matrix4(),vp=new T.Matrix4();
  let history=false,closeUp=false;
  const brightRT = new T.WebGLRenderTarget(2, 2, { type: rtType, depthBuffer:false });
  const blurRT = new T.WebGLRenderTarget(2, 2, { type: rtType, depthBuffer:false });

  const quadGeo = new T.PlaneGeometry(2, 2);
  const quadCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  // The blade pressure map and the depth-limited funnel share a reduced-size target.
  const airRT=new T.WebGLRenderTarget(2,2,{type:rtType,depthBuffer:false});
  const airQuad=new T.Mesh(quadGeo);
  airQuad.frustumCulled=false;
  const brightMat = new T.ShaderMaterial({
    uniforms: { tScene: { value: mainRT.texture }, threshold: { value: liveState.bloomThreshold } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D tScene; uniform float threshold; varying vec2 vUv;
      void main() {
        vec3 col = texture2D(tScene, vUv).rgb;
        float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
        float soft = smoothstep(threshold - 0.14, threshold + 0.28, lum);
        gl_FragColor = vec4(col * soft, 1.);
      }`,
    depthTest: false, depthWrite: false
  });
  const blurMat = new T.ShaderMaterial({
    uniforms: { tInput: { value: null }, dir: { value: new T.Vector2(1 / 256, 0) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D tInput; uniform vec2 dir; varying vec2 vUv;
      void main() {
        vec3 s = texture2D(tInput, vUv).rgb * 0.227027;
        s += texture2D(tInput, vUv + dir * 1.384615).rgb * 0.316216;
        s += texture2D(tInput, vUv - dir * 1.384615).rgb * 0.316216;
        s += texture2D(tInput, vUv + dir * 3.230769).rgb * 0.070270;
        s += texture2D(tInput, vUv - dir * 3.230769).rgb * 0.070270;
        gl_FragColor = vec4(s, 1.);
      }`,
    depthTest: false, depthWrite: false
  });
  const compMat = new T.ShaderMaterial({
    uniforms: {
      tScene: { value: mainRT.texture },
      tBloom: { value: brightRT.texture },
      depthMap:{value:mainRT.depthTexture}, heat:{value:new T.Vector4()},
      ash:{value:0},dustField:{value:cloudNoise},eye:{value:camera.position},inverseVP:{value:new T.Matrix4()},
      reprojection:{value:new T.Matrix4()}, detail:{value:true},
      titan:{value:new T.Vector4()}, titanWarp:{value:new T.Vector4()},
      portals:{value:Array.from({length:4},()=>new T.Vector4())},
      axes:{value:Array.from({length:4},()=>new T.Vector4())},
      airMap:{value:airRT.texture},airMode:{value:0},
      strength: { value: liveState.bloomStrength }
    },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      uniform sampler2D tScene, tBloom,depthMap; uniform float strength;
      uniform float ash; uniform vec3 eye; uniform sampler2D dustField; uniform mat4 inverseVP; uniform mat4 reprojection; uniform bool detail;
      uniform vec4 heat,titan,titanWarp,portals[4],axes[4];
      uniform int airMode;
      uniform sampler2D airMap;
      float bell(float x){return exp(-x*x);}
      vec2 portalOffset(vec2 v){
        vec2 d=v-titanWarp.xy;
        vec2 aspect=vec2(float(textureSize(tScene,0).x)/float(textureSize(tScene,0).y),1.);
        vec2 shift=normalize(d+.000001)*titanWarp.w*bell((length(d*aspect)-titanWarp.z)*33.)/aspect;
        for(int i=0;i<4;i++){
          vec4 h=portals[i];
          if(h.w<=.0001)continue;
          vec2 a=axes[i].xy,b=axes[i].zw,off=v-h.xy;
          float det=a.x*b.y-a.y*b.x;
          if(abs(det)<.00001)continue;
          vec2 p=vec2(b.y*off.x-b.x*off.y,a.x*off.y-a.y*off.x)/det;
          float r=length(p);
          if(r>1.55||r<.41)continue;
          float angle=atan(p.y,p.x),time=titan.z;
          float noise=sin(9.*angle+21.*r-6.*time)+sin(angle*15.-time*7.3);
          vec2 q=p*(.036+.014*noise)+vec2(-p.y,p.x)*(.04+.036*sin(time*4.+r*19.));
          shift+=(q.x*a+q.y*b)*h.w*bell((r-1.03)*4.3);
        }
        return clamp(shift,vec2(-.025),vec2(.025));
      }
      float linearDepth(float z){return .09/(1.-z*(1.-.09/1550.));} varying vec2 vUv;
      void main() {
        vec2 uv=vUv;
        vec4 air=vec4(0.);
        if(airMode>0)air=texture2D(airMap,uv);
        if(airMode==1)uv+=clamp(air.xy,vec2(-.018),vec2(.018));
        if(titan.w>0.)uv+=portalOffset(uv);
        vec2 delta=uv-heat.xy;
        float r=length(delta);
        if(heat.w>.01 && r<heat.z){
          uv+=delta*.008*heat.w*sin(210.*r-heat.w*16.)*(1.-smoothstep(0.,heat.z,r));
        }
        vec3 base=texture2D(tScene,uv).rgb;
        float z=texture2D(depthMap,uv).r;
        float depth=linearDepth(z);
        // Reconstruct opaque depth for the native-resolution player pass.
        gl_FragDepth=z;
        if(detail && depth<85.){
          // Short screen-space horizon samples emphasize contact under debris.
          float occlusion=0.;
          for(int i=0;i<4;i++){
            float phi=2.4*float(i);
            vec2 off=vec2(cos(phi)*.57,sin(phi))*(.023+.028*float(i))/max(3.,depth);
            float dz=depth-linearDepth(texture2D(depthMap,uv+off).r);
            occlusion+=smoothstep(.035,.18,dz)*(1.-smoothstep(.25,1.1,dz));
          }
          base*=1.-.085*occlusion;
          vec4 old=reprojection*vec4(uv*2.-1.,z*2.-1.,1.);
          vec2 motion=clamp(old.xy/old.w*.5+.5-uv,vec2(-.014),vec2(.014));
          if(length(motion)>.001){
            base=.76*base+.12*(texture2D(tScene,uv+motion*.22).rgb+texture2D(tScene,uv-motion*.22).rgb);
          }
        }
        vec3 glow = strength>0. ? texture2D(tBloom, vUv).rgb : vec3(0.);
        if(airMode==1)base=base*(1.+.35*air.a)+vec3(.064,.098,.12)*air.z+vec3(.078,.123,.159)*air.a;
        if(airMode==2)base=base*(1.-.73*air.a)+air.rgb;
        if(titan.x+titan.y>0.){
          float edge=dot(vUv-.5,vUv-.5);
          float luminous=smoothstep(.85,2.5,max(base.r,max(base.g,base.b)));
          base*=1.-(1.-luminous)*min(.85,titan.x*(.16+.56*edge)+titan.y*.66);
        }
        base+=glow*strength;
        if(ash>0.){
          vec4 q=inverseVP*vec4(uv*2.-1.,z*2.-1.,1.);
          vec3 p=q.xyz/q.w;
          // 沿视线与地面的交点采样尘云。已灰化的区域不再保留原建筑的轮廓。
          vec2 ground=eye.xz+(p.xz-eye.xz)*eye.y/max(.01,eye.y-p.y);
          float radius=length(ground);
          float cloud=texture2D(dustField,ground*.005+ash*.08).r;
          float detailNoise=texture2D(dustField,ground*.028-ash*.21).r;
          float noise=cloud*.74+detailNoise*.26;
          float front=ash*480.-length(p.xz)+p.y*.22+(noise-.5)*42.-20.;
          float dust=smoothstep(-9.,18.,front)*(1.-step(.99999,z));
          vec3 veil=mix(vec3(.04,.008,.09),vec3(.61,.21,.48),smoothstep(.25,.75,noise));
          float wave=abs(radius-ash*394.);
          veil+=vec3(1.,.48,.19)*(1.55*exp(-.33*wave)+noise*exp(-.04*wave));
          base=mix(base,veil,dust);
          base+=vec3(1.5,.68,.14)*exp(-.09*abs(front));
          base=mix(base,vec3(1.55,.88,1.45),smoothstep(.8,1.,ash));
        }else if(ash<0.)base=mix(base,vec3(1.55,.88,1.45),-ash);
        gl_FragColor = vec4(base,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: true, depthWrite: true, depthFunc:T.AlwaysDepth
  });
  const brightScene = new T.Scene(); brightScene.add(new T.Mesh(quadGeo, brightMat));
  const blurScene = new T.Scene(); blurScene.add(new T.Mesh(quadGeo, blurMat));
  const compScene = new T.Scene(); compScene.add(new T.Mesh(quadGeo, compMat));

  function resize(w, h, pixelRatio) {
    const rw = max(4, floor(w * pixelRatio));
    const rh = max(4, floor(h * pixelRatio));
    history=false;
    mainRT.setSize(rw, rh);
    bloomW = max(2, floor(rw * 0.20));
    bloomH = max(2, floor(rh * 0.20));
    brightRT.setSize(bloomW, bloomH);
    blurRT.setSize(bloomW, bloomH);
  }

  function applyLiveToScene() {
    sun.color.copy(liveState.sunColor);
    fill.color.copy(liveState.fillColor);
    hemi.color.copy(liveState.hemiSky);
    hemi.groundColor.copy(liveState.hemiGround);
    hemi.intensity = liveState.hemiIntensity;
    scene.fog.color.copy(liveState.fogColor);
    scene.fog.density = liveState.fogDensity;
    renderer.toneMappingExposure = liveState.exposure;

    street.roughness = liveState.streetRough;
    street.metalness = liveState.streetMetal;
    street.envMapIntensity = liveState.streetEnv;

    skyUniforms.sunDir.value.copy(liveState.sunDir);
    skyUniforms.horizon.value.copy(liveState.horizon);
    skyUniforms.horizonSun.value.copy(liveState.horizonSun);
    skyUniforms.midSky.value.copy(liveState.midSky);
    skyUniforms.zenith.value.copy(liveState.zenith);
    skyUniforms.groundHaze.value.copy(liveState.groundHaze);
    skyUniforms.cloudTint.value.copy(liveState.cloudTint);
    skyUniforms.cloudShade.value.copy(liveState.cloudShade);
    skyUniforms.sunHaloColor.value.copy(liveState.sunHaloColor);
    skyUniforms.sunDiskColor.value.copy(liveState.sunDiskColor);
    skyUniforms.sunDiskAmt.value = liveState.sunDiskAmt;
    skyUniforms.starAmt.value = liveState.starAmt;

    brightMat.uniforms.threshold.value = liveState.bloomThreshold;
    compMat.uniforms.strength.value = liveState.bloomStrength;
    if (typeof cityWindowMood !== 'undefined') cityWindowMood.value = PRESETS[targetId].windowMood ?? 0.55;
    steamMatBase.opacity = liveState.steamOpacity;
  }

  function setPreset(id, instant = false) {
    if (!PRESETS[id]) return;
    targetId = id;
    currentId = id;
    if (instant) {
      fromState = cloneState(PRESETS[id]);
      Object.assign(liveState, cloneState(PRESETS[id]));
      blend = 1;
      applyLiveToScene();
    } else {
      fromState = cloneState({
        sunDir: liveState.sunDir, daylight: liveState.daylight,
        sunColor: liveState.sunColor.getHex(), fillColor: liveState.fillColor.getHex(),
        hemiSky: liveState.hemiSky.getHex(), hemiGround: liveState.hemiGround.getHex(),
        fogColor: liveState.fogColor.getHex(),
        sunIntensity: liveState.sunIntensity, fillIntensity: liveState.fillIntensity,
        hemiIntensity: liveState.hemiIntensity, fogDensity: liveState.fogDensity,
        exposure: liveState.exposure,
        horizon: liveState.horizon.toArray(), horizonSun: liveState.horizonSun.toArray(),
        midSky: liveState.midSky.toArray(), zenith: liveState.zenith.toArray(),
        groundHaze: liveState.groundHaze.toArray(), cloudTint: liveState.cloudTint.toArray(),
        cloudShade: liveState.cloudShade.toArray(), sunHaloColor: liveState.sunHaloColor.toArray(),
        sunDiskColor: liveState.sunDiskColor.toArray(),
        sunDiskAmt: liveState.sunDiskAmt, starAmt: liveState.starAmt,
        streetRough: liveState.streetRough, streetMetal: liveState.streetMetal,
        streetEnv: liveState.streetEnv, neonIntensity: liveState.neonIntensity,
        steamOpacity: liveState.steamOpacity, rainAmt: liveState.rainAmt,
        bloomThreshold: liveState.bloomThreshold, bloomStrength: liveState.bloomStrength,
        forcePuddles: PRESETS[id].forcePuddles
      });
      blend = 0;
    }
  }

  function cyclePreset() {
    const next = ORDER[(ORDER.indexOf(currentId) + 1) % ORDER.length];
    setPreset(next, false);
    return PRESETS[next];
  }

  function lerpNum(a, b, t) { return a + (b - a) * t; }

  function update(dt, time, high, menu) {
    skyUniforms.time.value = time;
    sky.position.copy(camera.position);

    if (blend < 1) {
      blend = min(1, blend + dt * 1.45);
      const t = blend * blend * (3 - 2 * blend);
      const dst = PRESETS[targetId];
      liveState.sunDir.lerpVectors(fromState.sunDir, dst.sunDir, t).normalize();
      liveState.daylight.lerpVectors(fromState.daylight, dst.daylight, t).normalize();
      liveState.sunColor.copy(fromState.sunColor).lerp(new T.Color(dst.sunColor), t);
      liveState.fillColor.copy(fromState.fillColor).lerp(new T.Color(dst.fillColor), t);
      liveState.hemiSky.copy(fromState.hemiSky).lerp(new T.Color(dst.hemiSky), t);
      liveState.hemiGround.copy(fromState.hemiGround).lerp(new T.Color(dst.hemiGround), t);
      liveState.fogColor.copy(fromState.fogColor).lerp(new T.Color(dst.fogColor), t);
      liveState.sunIntensity = lerpNum(fromState.sunIntensity, dst.sunIntensity, t);
      liveState.fillIntensity = lerpNum(fromState.fillIntensity, dst.fillIntensity, t);
      liveState.hemiIntensity = lerpNum(fromState.hemiIntensity, dst.hemiIntensity, t);
      liveState.fogDensity = lerpNum(fromState.fogDensity, dst.fogDensity, t);
      liveState.exposure = lerpNum(fromState.exposure, dst.exposure, t);
      for (const k of ['horizon', 'horizonSun', 'midSky', 'zenith', 'groundHaze', 'cloudTint', 'cloudShade', 'sunHaloColor', 'sunDiskColor']) {
        liveState[k].lerpVectors(fromState[k], new T.Vector3(...dst[k]), t);
      }
      liveState.sunDiskAmt = lerpNum(fromState.sunDiskAmt, dst.sunDiskAmt, t);
      liveState.starAmt = lerpNum(fromState.starAmt, dst.starAmt, t);
      liveState.streetRough = lerpNum(fromState.streetRough, dst.streetRough, t);
      liveState.streetMetal = lerpNum(fromState.streetMetal, dst.streetMetal, t);
      liveState.streetEnv = lerpNum(fromState.streetEnv, dst.streetEnv, t);
      liveState.neonIntensity = lerpNum(fromState.neonIntensity, dst.neonIntensity, t);
      liveState.steamOpacity = lerpNum(fromState.steamOpacity, dst.steamOpacity, t);
      liveState.rainAmt = lerpNum(fromState.rainAmt, dst.rainAmt, t);
      liveState.bloomThreshold = lerpNum(fromState.bloomThreshold, dst.bloomThreshold, t);
      liveState.bloomStrength = lerpNum(fromState.bloomStrength, dst.bloomStrength, t);
      liveState.forcePuddles = dst.forcePuddles;
      applyLiveToScene();
    }

    if(targetId==='titan'){rainLines.visible=false;return}
    // 霓虹看板闪烁
    const nMul = liveState.neonIntensity;
    for (const sm of signMats) {
      const flick = 0.92 + 0.08 * sin(time * 3.1 + sm.phase) * (sin(time * 19 + sm.phase * 3) > 0.92 ? 0.55 : 1);
      sm.mat.opacity = clampOpacity(0.55 + nMul * 0.34) * flick;
    }
    for (const g of neonGlowSprites) {
      g.sp.material.opacity = (0.14 + 0.24 * nMul) * (0.88 + 0.12 * sin(time * 2.4 + g.ph));
    }
    // 井盖白蒸汽
    for (const sf of steamPuffs) {
      sf.life = (sf.life + dt * sf.speed) % 1;
      const k = sf.life;
      sf.sp.position.set(sf.sx + sf.driftX * k * 2.2, 0.3 + k * 5.6, sf.sz + sf.driftZ * k * 2.2);
      sf.sp.scale.setScalar(1.8 + k * 5.8);
      sf.sp.visible = !menu;
    }

    // 雨丝粒子（围绕镜头循环，任何高空/街头都密集自然）
    const showRain = liveState.rainAmt > 0.02;
    rainLines.visible = showRain;
    if (showRain) {
      rainMat.opacity = 0.36 * liveState.rainAmt;
      const count = high ? maxRain : 320;
      rainGeo.setDrawRange(0, count * 2);
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
      const windX = 5.4, windZ = 1.6;
      for (let i = 0; i < count; i++) {
        const r = rainSeeds[i];
        r.y -= r.sp * dt;
        r.x += windX * dt;
        r.z += windZ * dt;
        if (r.y < cy - 18) r.y = cy + 26 + Math.random() * 6;
        if (r.y > cy + 32) r.y = cy - 12;
        if (r.x < cx - 38) r.x += 76;
        if (r.x > cx + 38) r.x -= 76;
        if (r.z < cz - 38) r.z += 76;
        if (r.z > cz + 38) r.z -= 76;
        const o = i * 6;
        rainPos[o] = r.x; rainPos[o + 1] = r.y; rainPos[o + 2] = r.z;
        rainPos[o + 3] = r.x - windX * 0.045;
        rainPos[o + 4] = r.y - r.len;
        rainPos[o + 5] = r.z - windZ * 0.045;
      }
      rainAttr.needsUpdate = true;
    }

  }

  function clampOpacity(v) { return min(1, max(0, v)); }

  // Three r170 filters shadow casters using the colour camera's layers.
  // Include the foreground only during the built-in shadow traversal.
  const shadows=renderer.shadowMap;
  const drawShadows=shadows.render.bind(shadows);
  shadows.render=(lights,root,view)=>{
    if(!shadows.enabled || (!shadows.autoUpdate && !shadows.needsUpdate)) return;
    const mask=view.layers.mask;
    if(root===scene) view.layers.enable(1);
    try { drawShadows(lights,root,view); }
    finally { view.layers.mask=mask; }
  };
  // 两个渲染目标的色彩空间不同。按实战目标预编译，不能把角色加入城市来预热。
  async function warmArena(stage,actors){
    const saved=renderer.getRenderTarget(),mask=camera.layers.mask;
    const programs=[],textures=new Set(),prior=new Set(renderer.info.programs);
    function compile(root){
      programs.push(renderer.compileAsync(root,camera,scene));
      root.traverse(o=>{
        const mat=o.material;
        if(!mat)return;
        for(const key of ['map','normalMap','metalnessMap','roughnessMap','aoMap','emissiveMap']){
          const map=mat[key];
          if(map?.image&&map.version)textures.add(map);
        }
      });
    }
    try{
      renderer.setRenderTarget(mainRT);
      camera.layers.set(0);
      compile(stage);
      renderer.setRenderTarget(null);
      camera.layers.set(1);
      for(const actor of actors)compile(actor);
    }finally{
      renderer.setRenderTarget(saved);
      camera.layers.mask=mask;
    }
    const added=renderer.info.programs.filter(p=>!prior.has(p));
    // 首次贴图上传会触发解码。把大贴图分帧提交，避免挤在恢复操作的首帧。
    await new Promise(requestAnimationFrame);
    let start=performance.now();
    for(const map of textures){
      renderer.initTexture(map);
      if(performance.now()-start>5){
        await new Promise(requestAnimationFrame);
        start=performance.now();
      }
    }
    // 编译和缓冲区上传可以重叠，等离屏绘制后再检查链接状态。
    // compileAsync 只准备程序。用离屏深度绘制触发顶点缓冲和形变纹理的首次上传。
    // 仅借用几何体，角色本身始终留在场外，不改动主场景、骨架或镜头。
    const scratch=new T.WebGLRenderTarget(4,4);
    const depth=new T.MeshDepthMaterial();
    const probe=new T.Mesh(undefined,depth);
    probe.frustumCulled=false;
    const view=new T.PerspectiveCamera();
    const geometries=new Set();
    for(const actor of actors)actor.traverse(o=>{if(o.isMesh)geometries.add(o.geometry)});
    try{
      for(const geometry of geometries){
        const target=renderer.getRenderTarget();
        try{
          renderer.setRenderTarget(scratch);
          probe.geometry=geometry;
          probe.updateMorphTargets();
          renderer.render(probe,view);
        }finally{renderer.setRenderTarget(target)}
        if(performance.now()-start>5){
          await new Promise(requestAnimationFrame);
          start=performance.now();
        }
      }
    }finally{
      depth.dispose();
      scratch.dispose();
    }
    await Promise.all(programs);
    // r170 首次使用时才查询 uniform 和 attribute 的位置。仅处理本次新增的程序。
    for(const program of added){
      program.getUniforms?.();
      program.getAttributes?.();
    }
  }
  // 只登记已构造的技能部件。每个材质、噪声图和大型顶点缓冲只排一次队。
  const queued=new WeakSet(),jobs=[],linking=[];
  const bufferProbe=new T.Mesh(undefined,new T.MeshBasicMaterial({visible:false}));
  bufferProbe.frustumCulled=false;
  function warmSkill(root,layer=0){
    root.traverse(o=>{
      const m=o.material,g=o.geometry;
      if(!m||!g||Array.isArray(m)||queued.has(m))return;
      queued.add(m);
      if(m.transparent&&m.side===T.DoubleSide&&m.blending===T.AdditiveBlending)m.forceSinglePass=true;
      if(layer||o.isInstancedMesh||m.isShaderMaterial||m.isMeshStandardMaterial||m.onBeforeCompile!==T.Material.prototype.onBeforeCompile){
        jobs.push({object:o,layer});
      }
      if(m.map?.isCanvasTexture&&!queued.has(m.map)){
        queued.add(m.map);
        jobs.push({map:m.map});
      }
      for(const u of Object.values(m.uniforms||{})){
        const map=u.value;
        if(!map?.isTexture||!map.image||!map.version||map.isRenderTargetTexture||queued.has(map))continue;
        queued.add(map);
        jobs.push({map});
      }
      if(!o.isSkinnedMesh&&!queued.has(g)&&g.attributes.position?.count>=12000){
        queued.add(g);
        jobs.push({geometry:g});
      }
    });
  }
  function pumpSkills(){
    if(!jobs.length&&!linking.length)return;
    const start=performance.now(),saved=renderer.getRenderTarget(),mask=camera.layers.mask,clear=renderer.autoClear;
    try{
      // r170 在首次绘制时才查询变量位置。并行链接完成后每帧最多解析一个新程序。
      const program=linking[0];
      if(program?.isReady()){
        linking.shift();
        program.getUniforms();
        program.getAttributes();
      }
      for(let i=0;i<3&&jobs.length&&performance.now()-start<1;i++){
        const {object,layer,map,geometry}=jobs.shift();
        if(map){renderer.initTexture(map);break}
        if(geometry){
          // r170 在检查材质可见性前上传属性。关闭清屏，保持原有绘制范围和缓冲内容。
          renderer.setRenderTarget(mainRT);
          camera.layers.set(0);
          renderer.autoClear=false;
          bufferProbe.geometry=geometry;
          renderer.render(bufferProbe,camera);
          break;
        }
        camera.layers.set(layer);
        renderer.setRenderTarget(layer?null:mainRT);
        const count=renderer.info.programs.length;
        renderer.compile(object,camera,scene);
        for(let j=count;j<renderer.info.programs.length;j++)linking.push(renderer.info.programs[j]);
      }
    }finally{
      renderer.autoClear=clear;
      renderer.setRenderTarget(saved);
      camera.layers.mask=mask;
    }
  }
  function renderFrame(useBloom,heat,motion,detail,fx,tier=0) {
    const mask=camera.layers.mask, clear=renderer.autoClear;
    const updateMatrices=scene.matrixWorldAutoUpdate, cityVisible=sceneRoot.visible;
    try {
      camera.layers.set(0);
      drawWorld(useBloom,heat,motion,detail,fx,tier);
      scene.matrixWorldAutoUpdate=false;
      sceneRoot.visible=false;
      camera.layers.set(1);
      // 在手套特写中遮掉可能堆在路中央的废墟，战斗中始终保留场景深度。
      if(closeUp)renderer.clearDepth();
      renderer.autoClear=false;
      renderer.render(scene,camera);
    } finally {
      renderer.autoClear=clear;
      sceneRoot.visible=cityVisible;
      camera.layers.mask=mask;
      scene.matrixWorldAutoUpdate=updateMatrices;
    }
    if(targetId==='titan')pumpSkills();
  }
  function drawWorld(useBloom,heat,motion,detail,fx,tier) {
    renderer.setRenderTarget(mainRT);
    renderer.render(scene, camera);

    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    const u=compMat.uniforms
    if(u.ash.value>0)u.inverseVP.value.copy(vp).invert()
    if(detail&&history&&motion)u.reprojection.value.copy(vp).invert().premultiply(previousVP)
    else u.reprojection.value.identity()
    previousVP.copy(vp);history=true
    const q=u.heat.value.set(heat.x,heat.y,heat.z,1).applyMatrix4(vp)
    if(q.w>0)q.set(q.x/q.w*.5+.5,q.y/q.w*.5+.5,min(.4,6/q.w),heat.w)
    else q.w=0
    u.detail.value=detail;
    const power=min(1,max(0,fx?.charge||0,fx?.attack||0));
    // 没有活动传送门时跳过每像素的四次投影和扭曲运算。
    const post=motion&&tier<2&&fx?.post;
    const warp=post&&(Math.abs(post.warpAt.value.w)>.0001||post.portalsV.value.some(p=>p.w>.0001));
    u.titan.value.set(power,fx?.dim||0,fx?.clock||0,warp?1:0);
    if(warp){
      u.titanWarp.value.copy(post.warpAt.value);
      for(let i=0;i<4;i++){
        u.portals.value[i].copy(post.portalsV.value[i]);
        u.axes.value[i].copy(post.ringV.value[i]);
      }
    }
    const air=fx?.air;
    u.airMode.value=air&&(air.mode===2||motion&&useFloat)?air.mode:0;
    if(u.airMode.value){
      // 体积风暴沿每条视线步进数十次，限制采样像素并保持固定尺寸。
      const scale=min([1.5,1,.85,.7][tier],480/bloomH,800/bloomW);
      airRT.setSize(max(2,floor(bloomW*scale)),max(2,floor(bloomH*scale)));
      airQuad.material=air.material;
      if(air.mode===2)air.material.uniforms.rawZ.value=mainRT.depthTexture;
      renderer.setRenderTarget(airRT);
      renderer.render(airQuad,quadCam);
    }
    u.strength.value=useBloom ? liveState.bloomStrength+.17*power : 0;
    if(useBloom) {
      // 提取高亮
      renderer.setRenderTarget(brightRT);
      renderer.render(brightScene, quadCam);

      // 可分离高斯模糊（水平 + 垂直两趟）
      blurMat.uniforms.tInput.value = brightRT.texture;
      blurMat.uniforms.dir.value.set(1.45 / bloomW, 0);
      renderer.setRenderTarget(blurRT);
      renderer.render(blurScene, quadCam);

      blurMat.uniforms.tInput.value = blurRT.texture;
      blurMat.uniforms.dir.value.set(0, 1.45 / bloomH);
      renderer.setRenderTarget(brightRT);
      renderer.render(blurScene, quadCam);
    }

    // 柔光叠加回主屏
    compMat.uniforms.tBloom.value = brightRT.texture;
    renderer.setRenderTarget(null);
    renderer.render(compScene, quadCam);
  }

  // 初始化默认黄昏 Preset
  setPreset('day', true);

  return {
    presets: ORDER.map(id => ({ id, label: PRESETS[id].label })),
    getCurrent: () => PRESETS[targetId],
    getLightState: () => liveState,
    setPreset,
    closeUp(value){closeUp=value},
    dissolve(value){compMat.uniforms.ash.value=value},
    cyclePreset,
    resize,
    update,
    renderFrame,warmArena,warmSkill,
    isRain: () => targetId === 'rain'
  };
}
