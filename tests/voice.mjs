import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source=readFileSync(new URL('../js/helmet-voice.js',import.meta.url),'utf8');
function setup() {
  let update;
  const voices=[], lines=[], mix=[];
  const audio={muted:false,dialogue:on=>mix.push(on)};
  const synth={
    getVoices:()=>voices,
    addEventListener(name,fn){if(name==='voiceschanged') update=fn;},
    cancel(){lines.at(-1)?.onerror({error:'canceled'});},
    speak(u){lines.push(u);u.onstart();}
  };
  class Utterance {constructor(text){this.text=text;}}
  const window={speechSynthesis:synth,SpeechSynthesisUtterance:Utterance};
  const create=runInNewContext(source+'\ncreateHelmetVoice',{window,SpeechSynthesisUtterance:Utterance,setTimeout,clearTimeout});
  const button={};
  const voice=create(audio,button);
  for(const name of ['婷婷','Eddy','Reed (中文（中国大陆）)']) voices.push({name,lang:'zh-CN',localService:true});
  update();
  return {voice,button,audio,lines,mix};
}

test('Late voice list, Mandarin selection, preview and mute',()=>{
  const {voice,button,audio,lines,mix}=setup();
  button.onclick();
  assert.equal(lines[0].text,voice.welcome);
  assert.match(lines[0].voice.name,/Reed/);
  assert.equal(lines[0].lang,'zh-CN');
  button.onclick();
  assert.equal(voice.busy,false);
  assert.equal(mix.at(-1),false);
  audio.muted=true;
  voice.speak('静音');
  assert.equal(lines.length,1);
});

test('Alert preemption, spoken numbers, delayed callbacks and effects mix',()=>{
  const {voice,lines,mix}=setup();
  voice.speak('发现2个目标。最近的距您102米。','report');
  voice.speak('装甲只剩百分之18。','alert');
  assert.equal(lines[0].text,'发现两个目标。最近的距您一百零二米。');
  assert.equal(lines[1].text,'装甲只剩百分之十八。');
  assert(lines[1].rate>lines[0].rate);
  lines[0].onend();
  assert.equal(mix.at(-1),true);
  lines[1].onend();
  assert.equal(mix.at(-1),false);
  assert.equal(voice.busy,false);
});

test('One fallback voice on synthesis failure, then release the audio mix',()=>{
  const {voice,lines,mix}=setup();
  voice.speak('测试');
  lines[0].onerror({error:'voice-unavailable'});
  assert.equal(lines[1].voice.name,'Eddy');
  lines[1].onerror({error:'synthesis-failed'});
  assert.equal(lines.length,2);
  assert.equal(mix.at(-1),false);
});
