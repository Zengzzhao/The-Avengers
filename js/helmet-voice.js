// 问候取自用户提供的英文片段。战斗台词由本地中文语音包组合，缺失时回退到系统朗读。
function createHelmetVoice(audio, preview) {
  const greeting=window.Audio ? new window.Audio('./assets/helmet/at-your-service.wav') : null;
  const welcome='随时为您效劳，先生。';
  preview.title='试听贾维斯 · At your service, sir.';
  let bank=null, cues=null, padding=0;
  async function prepareBank() {
    // 只解码一次，保留原采样率和单声道，避免按设备输出采样率扩大内存。
    const decoder=new window.OfflineAudioContext(1,1,24000);
    const [map,buffer]=await Promise.all([
      fetch('./assets/helmet/zh.json').then(r=>r.json()),
      fetch('./assets/helmet/zh.m4a').then(r=>r.arrayBuffer()).then(data=>decoder.decodeAudioData(data))
    ]);
    // 部分解码器保留了 AAC 编码器的前置静音，片段时间基于未压缩的原始采样。
    const end=Math.max(...Object.values(map).map(([start,duration])=>start+duration))+.12;
    padding=buffer.duration-end>.07 ? 2112/24000 : 0;
    cues=map;
    bank=buffer;
  }
  if(window.OfflineAudioContext) prepareBank().catch(()=>{});
  const synth=window.speechSynthesis;
  const available=!!(synth && window.SpeechSynthesisUtterance);
  const ranked=[
    /Yunyang|Yunze|Yunfeng|Yunhao|Yunjian|云扬|云泽|云枫|云皓|云健/i,
    /Yunxi|Kangkang|L[ií][ -]?m[uù]|Lisheng|云希|康康|李沐|李牧|立声/i,
    /\bReed\b/i, /\bEddy\b/i, /\bRocko\b/i
  ];
  let voices=[], current=null, deadline;
  function refresh() {
    // 先选本机普通话男声，再尝试其他普通话音色。避免把粤语当成普通话。
    const score=v=>{
      const rank=ranked.findIndex(re=>re.test(v.name));
      return (rank<0 ? 30 : rank)+(v.localService?0:10);
    };
    voices=synth.getVoices().filter(v=>/^(zh[-_](CN|Hans)|cmn\b)/i.test(v.lang))
      .sort((a,b)=>score(a)-score(b));
  }
  if(available) {
    refresh();
    synth.addEventListener?.('voiceschanged',refresh);
  } else if(!greeting) preview.hidden=true;

  // 将实时距离、目标数量和装甲百分比按中文数值读出，字幕仍保留阿拉伯数字。
  const digits='零一二三四五六七八九';
  function number(text) {
    const n=Number(text);
    if(n<10) return digits[n];
    if(n<100) return (n>=20?digits[Math.floor(n/10)]:'')+'十'+(n%10?digits[n%10]:'');
    if(n<110) return '一百'+(n>100?'零'+digits[n-100]:'');
    return text;
  }
  function stop() {
    const playing=current;
    current=null;
    clearTimeout(deadline);
    if(playing) {
      if(playing===greeting) {
        greeting.onended=greeting.onerror=null;
        greeting.pause();
        greeting.currentTime=0;
      } else if(Array.isArray(playing)) {
        for(const node of playing) {
          node.onended=null;
          node.stop();
          node.disconnect();
        }
      } else synth.cancel();
    }
    audio.dialogue(false);
    preview.textContent='▶ 试听';
  }
  function playBank(keys) {
    const ctx=audio.context;
    if(!ctx || !bank || !keys?.length || !keys.every(key=>cues[key])) return false;
    const nodes=[];
    current=nodes;
    let when=ctx.currentTime;
    audio.dialogue(true);
    try {
      for(const key of keys) {
        const [offset,duration]=cues[key];
        const node=ctx.createBufferSource();
        node.buffer=bank;
        node.connect(ctx.destination);
        node.start(when,offset+padding,duration);
        nodes.push(node);
        // 报数的尾音已留出短暂的头盔反射，距离紧接上一句。
        when+=duration+(key.startsWith('contact-') ? .055 : .085);
      }
      nodes[nodes.length-1].onended=()=>{if(current===nodes) finish();};
      deadline=setTimeout(stop,(when-ctx.currentTime+2)*1000);
      return true;
    } catch {stop();return false;}
  }
  function speak(text,style='normal',keys) {
    stop();
    if(audio.muted) return;
    if(text===welcome && greeting) {
      // 预览和首次进头盔都使用同一段剪好的原音。停止时使旧回调失效。
      const clip=greeting;
      current=clip;
      preview.textContent='■ 停止';
      audio.dialogue(true);
      clip.onended=()=>{if(current===clip) finish();};
      const fallback=()=>{
        if(current!==clip || clip.onerror!==fallback) return;
        stop();
        read(text,style);
      };
      clip.onerror=fallback;
      deadline=setTimeout(fallback,4000);
      clip.play().catch(fallback);
      return;
    }
    if(!playBank(keys)) read(text,style);
  }
  function read(text,style) {
    if(!available) return;
    if(!voices.length) refresh();
    const alert=style==='alert';
    const words=text.replace(/^发现2个/,'发现两个').replace(/\d+/g,number);
    function start(index) {
      const u=new SpeechSynthesisUtterance(words);
      const selected=voices[index];
      if(selected) u.voice=selected;
      u.lang='zh-CN';
      const male=selected && ranked.some(re=>re.test(selected.name));
      u.pitch=(male ? .91 : .81)+(alert ? .045 : 0);
      u.rate=alert ? 1.06 : style==='report' ? .98 : .92;
      u.volume=.93;
      current=u;
      if(text===welcome) preview.textContent='■ 停止';
      u.onstart=()=>{if(current===u) audio.dialogue(true);};
      u.onend=()=>{if(current===u) finish();};
      u.onerror=event=>{
        if(current!==u) return;
        if(index===0 && voices.length>1 && !['canceled','interrupted','not-allowed'].includes(event.error)) {
          start(1);
        } else finish();
      };
      try {synth.speak(u);} catch {finish();}
    }
    // 有的系统语音服务停止响应时不触发结束事件，不能一直压低战斗音效。
    deadline=setTimeout(stop,Math.max(7000,words.length*460));
    start(0);
  }
  function finish() {
    current=null;
    stop();
  }
  preview.onclick=()=>{
    if(current) stop();
    else speak(welcome);
  };
  return {speak,stop,welcome,get busy(){return !!current;}};
}
