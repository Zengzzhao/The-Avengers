// 声音只在用户启动装甲后创建。所有声部经压缩器混合，避免连锁爆炸时削波。
function createCombatAudio() {
  let ctx, master, buffer, engine, turbine, muted = false, playing = false;
  const last = new Map();
  function volume() {
    if (!master) return;
    master.gain.setTargetAtTime(playing && !muted ? .46 : 0, ctx.currentTime, .025);
  }
  function start() {
    playing = true;
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0;
        const limit = ctx.createDynamicsCompressor();
        limit.threshold.value = -15;
        limit.ratio.value = 5;
        master.connect(limit).connect(ctx.destination);
        buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i=0; i<data.length; i++) data[i] = Math.random()*2-1;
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
      }
      ctx.resume().catch(()=>{});
      volume();
    } catch (err) {
      console.warn('音频不可用', err);
      master = ctx = null;
    }
  }
  function voice(type, from, to, duration, level, delay=0) {
    const t = ctx.currentTime + delay;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t+.007);
    gain.gain.exponentialRampToValueAtTime(.0001, t+duration);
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
    node.frequency.setValueAtTime(from,t);
    node.frequency.exponentialRampToValueAtTime(to,t+duration);
    source.stop(t+duration+.01);
  }
  const sounds = {
    shot: [['sawtooth',1500,260,.13,.10],['noise',5000,900,.09,.14]],
    beam: [['sawtooth',110,55,.8,.26],['square',880,220,.52,.08],['noise',3000,200,.85,.4]],
    missile: [['noise',400,3500,.67,.4],['triangle',180,520,.46,.13]],
    plasma: [['triangle',620,152,.28,.15]],
    boom: [['noise',1400,60,1,.7],['sine',120,30,.72,.5]],
    collapse: [['noise',420,36,1.9,1],['noise',2600,90,1.6,.6,.44],['sine',76,25,1.7,.55,.65]],
    hit: [['square',320,120,.09,.09],['noise',2900,500,.12,.2]],
    hurt: [['sawtooth',160,50,.32,.25],['noise',1050,120,.32,.4]],
    jump: [['noise',300,1500,.3,.2]],
    dive: [['noise',3100,280,.58,.35],['triangle',640,112,.42,.11]],
    slam: [['sine',124,28,.52,.46],['noise',2000,120,.42,.48],['triangle',270,64,.17,.15]],
    land: [['noise',500,80,.28,.4],['sine',90,40,.22,.28]],
    ready: [['sine',320,820,.38,.12],['sine',620,1240,.36,.11,.1]],
    // 依次为空间、心灵、现实、力量、时间和灵魂的蓄力音。
    stone0: [['sine',164,740,.75,.19],['noise',350,3800,.65,.13]],
    stone1: [['sine',620,880,.98,.15],['sine',626,887,.98,.12]],
    stone2: [['sawtooth',190,60,.94,.12],['triangle',580,120,.74,.11,.12]],
    stone3: [['triangle',72,480,1.12,.24],['noise',250,4500,1,.18]],
    stone4: [0,.34,.68,1.02].map(t=>['triangle',960,280,.13,.23,t]),
    stone5: [['sine',115,325,.92,.21],['sine',510,325,.92,.16]],
    freeze: [['noise',6100,190,1,.27],['sine',870,68,1,.22]],
    shieldThrow: [['noise',850,4800,.25,.18],['sine',1280,820,.28,.12]],
    hammerThrow: [['noise',220,3100,.37,.3],['triangle',230,64,.42,.21]],
    catchWeapon: [['noise',3800,440,.13,.2],['sine',1580,980,.24,.1],['sine',680,560,.18,.09]],
    win: [523,659,784,1047].map((f,i)=>['triangle',f,f,.65,.2,i*.14])
  };
  function play(name, distance=0) {
    if (!ctx || !playing || muted || ctx.currentTime-(last.get(name)??-1)<.06) return;
    last.set(name,ctx.currentTime);
    for (const [type,a,b,d,g,t] of sounds[name]) voice(type,a,b,d,g/(1+distance*.04),t);
  }
  return {
    start, play,
    pause() { playing=false; volume(); },
    toggle() { muted=!muted; volume(); return muted; },
    thrust(flying,boost) {
      if (!ctx) return;
      engine.gain.setTargetAtTime(flying ? (boost ? .32 : .15) : 0,ctx.currentTime,.09);
      turbine.frequency.setTargetAtTime(boost?870:380,ctx.currentTime,.12);
    }
  };
}
