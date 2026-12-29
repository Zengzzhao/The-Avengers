// 声音在用户启动游戏后创建：优先播放离线 CC0 采样（assets/sfx/*.wav，来自 plinkfx CC0），
// 缺失或未解码完时无缝回退 Web Audio 合成声部；全部经压缩器混合避免削波。
function createCombatAudio() {
  let ctx, master, buffer, engine, turbine, muted = false, playing = false;
  const last = new Map();
  const samples = new Map();
  let loadingStarted = false, talking = false;

  const sfxFiles = [
    'whip', 'whoosh', 'swing', 'dash', 'kick',
    'hit', 'hit-light', 'hit-heavy', 'crit', 'punch',
    'land', 'land-heavy', 'wall-jump', 'jump-double',
    'radar-ping', 'powerup', 'net-swish', 'thud'
  ];

  // 游戏事件 → CC0 采样分层映射：[文件名, 音量, 基准播放速率, 延迟秒]
  const sampleMap = {
    swing: [['swing',.46,1.18,0],['whoosh',.21,.83,.022]],
    shot: [['whip',.31,1.46,0],['thud',.29,1.28,.01]],
    beam: [['hit-heavy',.43,.71,0],['whoosh',.4,.62,.048]],
    nanoFire: [['crit',.42,.8,0],['land-heavy',.34,.76,.022]],
    slice: [['whip',.34,.93,.05]],
    missile: [['kick',.44,.92,0],['whoosh',.4,.65,.028]],
    plasma: [['hit-light',.32,1.3,0]],
    shieldThrow: [['swing',.49,.87,0]],
    hammerThrow: [['whoosh',.53,.66,0],['thud',.31,.77,.025]],
    catchWeapon: [['crit',.29,1.46,0]],
    boom: [['land-heavy',.52,.73,.01],['hit',.35,.84,.045]],
    collapse: [['crit',.38,.83,0],['land-heavy',.63,.58,.09]],
    punch: [['hit-heavy',.61,.84,0],['punch',.47,1.08,.018]],
    thwip: [['whip', 0.42, 1.28, 0], ['net-swish', 0.24, 1.15, 0.015]],
    webSwing: [['swing', 0.44, 0.92, 0], ['whoosh', 0.32, 0.95, 0.02]],
    spiderSense: [['radar-ping', 0.28, 1.38, 0]],
    dodge: [['dash', 0.48, 1.04, 0], ['whoosh', 0.22, 1.25, 0]],
    pointLaunch: [['dash', 0.42, 1.12, 0], ['whoosh', 0.36, 1.05, 0.02]],
    webStrike: [['kick', 0.52, 1.0, 0], ['whip', 0.26, 1.18, 0]],
    webBlossom: [['net-swish', 0.56, 0.85, 0], ['whoosh', 0.34, 0.78, 0.02]],
    overdrive: [['powerup', 0.48, 0.96, 0], ['hit-heavy', 0.28, 0.9, 0.02]],
    hit: [['hit-light', .47, 1.18, 0], ['punch', .42, .88, .012]],
    hurt: [['thud', 0.24, 0.92, 0]],
    land: [['land', 0.38, 1.0, 0]],
    slam: [['land-heavy', 0.58, 0.92, 0], ['hit-heavy', 0.35, 0.85, 0]],
    jump: [['jump-double', 0.34, 1.0, 0]],
    switchHero: [['powerup', 0.22, 1.35, 0]]
  };

  function preloadSamples() {
    if (loadingStarted || !ctx) return;
    loadingStarted = true;
    for (const name of sfxFiles) {
      fetch('./assets/sfx/' + name + '.wav')
        .then(r => r.ok ? r.arrayBuffer() : null)
        .then(ab => ab ? ctx.decodeAudioData(ab) : null)
        .then(buf => { if (buf) samples.set(name, buf); })
        .catch(() => {});
    }
  }

  function playSampleLayer(file, level, rate, delay, distance) {
    const buf = samples.get(file);
    if (!buf || !ctx || !master) return false;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    // 轻微随机音高 (0.94 - 1.06)，避免连击听起来机械重复
    src.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
    const g = ctx.createGain();
    g.gain.value = level / (1 + distance * 0.04);
    src.connect(g).connect(master);
    src.start(t);
    return true;
  }

  function volume() {
    if (!master) return;
    const level=playing && !muted ? (talking ? .21 : .5) : 0;
    master.gain.setTargetAtTime(level,ctx.currentTime,level===.5 ? .12 : .025);
  }
  function start() {
    playing = true;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0;
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -14;
        limit.ratio.value = 6;
        limit.knee.value = 12;
        limit.attack.value = .004;
        limit.release.value = .15;
        master.connect(limit).connect(ctx.destination);
        buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        const wind = ctx.createBufferSource();
        wind.buffer = buffer;
        wind.loop = true;
        turbine = ctx.createBiquadFilter();
        turbine.type = 'bandpass';
        turbine.Q.value = .8;
        engine = ctx.createGain();
        engine.gain.value = 0;
        wind.connect(turbine).connect(engine).connect(master);
        wind.start();
        preloadSamples();
      }
      ctx.resume().catch(() => {});
      volume();
    } catch (err) {
      console.warn('音频不可用', err);
      master = ctx = null;
    }
  }
  function voice(type, from, to, duration, level, delay = 0) {
    const t = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + .007);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    gain.connect(master);
    const noise = type === 'noise';
    const source = noise ? ctx.createBufferSource() : ctx.createOscillator();
    const node = noise ? ctx.createBiquadFilter() : source;
    if (noise) {
      source.buffer = buffer;
      source.loop = true;
      source.connect(node);
      source.start(t, Math.random());
    } else {
      source.type = type;
      source.start(t);
    }
    node.connect(gain);
    node.frequency.setValueAtTime(from, t);
    node.frequency.exponentialRampToValueAtTime(to, t + duration);
    source.stop(t + duration + .01);
  }
  const sounds = {
    assemble: [['noise',470,5200,.3,.18],['sine',280,1350,.28,.064],['noise',4900,940,.08,.25,.24]],
    retract: [['noise',4700,340,.23,.2],['sine',1100,290,.19,.06]],
    slice: [['noise',340,5200,.24,.42,.05],['triangle',810,180,.27,.13,.12],['noise',3600,210,.26,.32,.18]],
    nanoCharge: [['sine',120,1320,.38,.19],['noise',320,4600,.34,.2]],
    nanoFire: [['sine',188,29,.55,.68],['sawtooth',1160,85,.32,.13],['noise',4300,180,.49,.44]],
    deflect: [['noise',5400,620,.17,.34],['sine',1270,480,.29,.14],['triangle',240,60,.23,.28]],
    jarvis: [['noise',1800,510,.12,.028],['sine',430,970,.105,.042],['sine',1320,1180,.14,.024,.04]],
    suitAlert: [['sine',850,540,.14,.09],['sine',850,540,.14,.065,.115]],
    capacitor: [['sine',430,2190,.18,.12],['triangle',210,890,.14,.08]],
    shot: [['sine',198,46,.24,.43],['sawtooth',1850,215,.13,.07],['noise',6400,640,.16,.24],['triangle',960,82,.19,.14,.015]],
    beam: [['sine',171,36,.7,.61],['sawtooth',146,62,.87,.18],['triangle',1480,170,.56,.15],['noise',4100,200,.92,.52]],
    scan: [['sine',680,940,.075,.09]],
    acquired: [['sine',1130,1130,.09,.085],['sine',1590,1590,.11,.08,.09]],
    missile: [['sine',165,46,.34,.46],['noise',400,3500,.67,.4],['triangle',180,520,.46,.13]],
    plasma: [['triangle',740,87,.32,.31],['noise',3200,380,.24,.26],['sine',157,50,.21,.31,.018]],
    punch: [['sine',186,41,.28,.54],['noise',2900,240,.11,.27],['triangle',410,90,.13,.14,.019]],
    swing: [['noise',540,3250,.16,.32],['noise',2300,230,.2,.21,.066]],
    boom: [['noise',1400,60,1,.7],['sine',120,30,.72,.5]],
    collapse: [['noise',420,36,1.9,1],['noise',2600,90,1.6,.6,.44],['sine',76,25,1.7,.55,.65]],
    hit: [['sine',198,61,.17,.31],['noise',3500,400,.12,.23]],
    hurt: [['sawtooth',135,52,.18,.12],['noise',900,180,.16,.16]],
    jump: [['noise',300,1500,.3,.2]],
    dive: [['noise',3100,280,.58,.35],['triangle',640,112,.42,.11]],
    slam: [['sine',124,28,.52,.46],['noise',2000,120,.42,.48],['triangle',270,64,.17,.15]],
    land: [['noise',500,80,.28,.4],['sine',90,40,.22,.28]],
    ready: [['sine',320,820,.38,.12],['sine',620,1240,.36,.11,.1]],
    stone0: [['sine',164,740,.75,.19],['noise',350,3800,.65,.13]],
    stone1: [['sine',620,880,.98,.15],['sine',626,887,.98,.12]],
    stone2: [['sawtooth',190,60,.94,.12],['triangle',580,120,.74,.11,.12]],
    stone3: [['triangle',72,480,1.12,.24],['noise',250,4500,1,.18]],
    stone4: [0,.34,.68,1.02].map(t => ['triangle',960,280,.13,.23,t]),
    stone5: [['sine',115,325,.92,.21],['sine',510,325,.92,.16]],
    freeze: [['noise',6100,190,1,.27],['sine',870,68,1,.22]],
    shieldThrow: [['noise',850,4800,.25,.18],['sine',1280,820,.28,.12]],
    hammerThrow: [['noise',220,3100,.37,.3],['triangle',230,64,.42,.21]],
    catchWeapon: [['noise',3800,440,.13,.2],['sine',1580,980,.24,.1],['sine',680,560,.18,.09]],
    thwip: [['noise',4600,1400,.085,.34],['triangle',1120,420,.09,.16]],
    webSwing: [['noise',900,2600,.34,.22],['sine',260,510,.26,.09]],
    spiderSense: [['sine',1380,1760,.14,.16],['triangle',1840,1240,.16,.12,.06]],
    dodge: [['noise',2600,620,.22,.28],['sine',680,310,.2,.14]],
    pointLaunch: [['noise',600,4200,.28,.32],['sine',340,980,.22,.16]],
    webStrike: [['noise',3200,900,.19,.3],['sawtooth',520,160,.18,.14]],
    webBlossom: [['noise',2800,900,.42,.38],['triangle',720,260,.36,.18]],
    overdrive: [['sawtooth',160,640,.55,.2],['sine',480,1180,.5,.16,.12]],
    switchHero: [['sine',440,880,.18,.15],['triangle',660,1320,.16,.1,.08]],
    win: [523,659,784,1047].map((f, i) => ['triangle',f,f,.65,.2,i*.14])
  };
  // 攻击声的瞬态由采样提供，合成层保留低频、金属尾音和能量扫频。
  const layered=new Set(['swing','punch','shot','beam','nanoFire','slice','missile','plasma',
    'shieldThrow','hammerThrow','catchWeapon','boom','collapse','slam','hit','thwip','webStrike','webBlossom']);
  const spacing={hit:.072,plasma:.085,boom:.095,slam:.11,collapse:.36};
  function play(name, distance = 0) {
    if (!ctx || !playing || muted || ctx.currentTime - (last.get(name) ?? -1) < (spacing[name] ?? .055)) return;
    last.set(name, ctx.currentTime);
    const layers = sampleMap[name];
    const blend=layered.has(name);
    if(blend)distance*=.72;
    if (layers) {
      let played = false;
      for (const [file, lvl, rate, delay] of layers) {
        if (playSampleLayer(file, lvl, rate, delay, distance)) played = true;
      }
      if (played && !blend) return;
    }
    if (!sounds[name]) return;
    const detune=blend?.96+Math.random()*.08:1;
    for (const [type, a, b, d, g, t] of sounds[name]) voice(type, a*detune, b*detune, d, g / (1 + distance * .04), t);
  }
  return {
    start, play,
    dialogue(on) { if(talking!==on) {talking=on; volume();} },
    get context(){return ctx;},
    get muted(){return muted;},
    pause() { playing = false; volume(); },
    toggle() { muted = !muted; volume(); return muted; },
    thrust(flying, boost) {
      if (!ctx) return;
      engine.gain.setTargetAtTime(flying ? (boost ? .32 : .15) : 0, ctx.currentTime, .09);
      turbine.frequency.setTargetAtTime(boost ? 870 : 380, ctx.currentTime, .12);
    },
    wind(active, speed = 0) {
      if (!ctx) return;
      const lvl = active ? Math.min(.24, .06 + speed * .0036) : 0;
      engine.gain.setTargetAtTime(lvl, ctx.currentTime, .12);
      turbine.frequency.setTargetAtTime(active ? Math.min(1800, 420 + speed * 24) : 380, ctx.currentTime, .14);
    }
  };
}
